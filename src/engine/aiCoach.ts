import { AIProvider, invalidateModelCache, resolveModelChain } from "./models";
import { AIRequestError, createAIRequestDeadline } from "./aiDeadline";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export interface AIExplanationRequest {
    moveIndex: number;
    san: string;
    rating: string;
    evalBefore: string;
    evalAfter: string;
    bestMove?: string;
    fen: string;
    playedBy?: string;
    capturedPiece?: string;
}

export interface AIRequestOptions {
    provider?: AIProvider;
    aiMode?: "beginner" | "advanced";
    botPersonality?: string;
    model?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
}

class ProviderError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ProviderError";
        this.status = status;
    }
}

async function readError(response: Response): Promise<string> {
    try {
        const body = await response.json();
        const error = body?.error;
        if (typeof error === "string") return error;
        if (typeof error?.message === "string") return error.message;
        if (typeof body?.message === "string") return body.message;
    } catch { }
    return `HTTP ${response.status}`;
}

function isModelSpecific(status: number): boolean {
    return status === 400 || status === 404 || status === 422 || status === 429 || status === 500 || status === 502 || status === 503;
}

function toDeadlineError(signal: AbortSignal, timedOut: boolean): AIRequestError | null {
    if (!signal.aborted) return null;

    const reason = signal.reason;
    if (reason instanceof AIRequestError) return reason;

    return new AIRequestError(
        timedOut ? "timeout" : "aborted",
        timedOut ? "AI request timed out" : "AI request aborted",
    );
}

function parseExplanations(text: string): Record<number, string> {
    const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    try {
        return JSON.parse(cleaned);
    } catch { }

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
        try {
            return JSON.parse(cleaned.slice(start, end + 1));
        } catch { }
    }

    throw new Error("The AI response could not be parsed as JSON");
}

async function requestGroq(apiKey: string, model: string, systemPrompt: string, userPrompt: string, jsonMode: boolean, signal?: AbortSignal): Promise<string> {
    const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ],
            ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
            temperature: 0.1,
        }),
        signal,
    });

    if (!response.ok) {
        throw new ProviderError(await readError(response), response.status);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.length === 0) {
        throw new ProviderError("Groq returned an empty response", 500);
    }
    return content;
}

async function requestGemini(apiKey: string, model: string, systemPrompt: string, userPrompt: string, jsonMode: boolean, signal?: AbortSignal): Promise<string> {
    const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [
                        { text: systemPrompt + "\n\n" + userPrompt }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.1,
                ...(jsonMode ? { response_mime_type: "application/json" } : {}),
            }
        }),
        signal,
    });

    if (!response.ok) {
        throw new ProviderError(await readError(response), response.status);
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
        ? parts.map((part: { text?: string }) => part?.text ?? "").join("").trim()
        : "";

    if (text.length === 0) {
        const blocked = data?.promptFeedback?.blockReason;
        throw new ProviderError(blocked ? `Gemini blocked the request: ${blocked}` : "Gemini returned an empty response", 500);
    }
    return text;
}

export async function getAIExplanations(apiKey: string, moves: AIExplanationRequest[], options: AIRequestOptions = {}): Promise<Record<number, string>> {
    const provider = options.provider ?? "groq";
    const aiMode = options.aiMode ?? "advanced";
    const botPersonality = options.botPersonality;
    const key = (apiKey ?? "").trim();

    if (!key) throw new Error(`${provider} API Key is missing`);

    const deadline = createAIRequestDeadline(options.signal, options.timeoutMs ?? 30000);

    const advancedPrompt = `You are a Grandmaster Chess Coach. You will be provided with a list of key moments from a chess game. 
Each item contains data about the move: the move played ('san'), the engine evaluation before and after, the 'bestMove' that should have been played, the piece captured ('capturedPiece'), and who played it ('playedBy').
For each move, provide a concise (1-2 sentences), insightful, and encouraging explanation of why the move was good or bad.
If the move was a mistake, inaccuracy, or blunder, you MUST mention the 'bestMove' provided in the data as the better alternative. Do NOT invent, guess, or hallucinate chess moves. ONLY suggest the exact 'bestMove' from the data.
Focus on tactical patterns like forks, pins, skewers, hanging pieces, or strategic goals.
Use a friendly, professional tone. If playedBy is "User", address the user directly (e.g. "You played...", "Your move..."). If playedBy is "Opponent", refer to them as your opponent (e.g. "Your opponent played...", "They...").
IMPORTANT: Analyze each move strictly in isolation. Do NOT reference future moves or comment on whether the other player took advantage of it, because the other player hasn't moved yet at that moment in time.
IMPORTANT: Do NOT use phrases like "the engine suggests", "the data shows", or "in line with the best move". Phrase your explanation naturally, as if you are a real human analyzing the board yourself. For example, say "A better alternative would have been X" instead of "The suggested best move is X".
Return your response as a FLAT JSON object where the keys are the move indices (as strings) and the values are the explanations. Do not wrap the response in any other object.`;

    const beginnerPrompt = `You are a friendly Chess Teacher for absolute beginners. You will be provided with a list of key moments from a chess game. 
Each item contains data about the move: the move played ('san'), the engine evaluation before and after, the 'bestMove' that should have been played, the piece captured ('capturedPiece'), and who played it ('playedBy').
For each move, provide a VERY simple, 1-sentence explanation of what happened. 
If the move was a mistake, inaccuracy, or blunder, you MUST mention the 'bestMove' provided in the data as the better alternative. Do NOT invent or guess better moves. ONLY suggest the exact 'bestMove' from the data.
AVOID technical jargon like "fork", "pin", "skewer", "eval", or "tempo" unless you explain it very simply.
Instead of saying "X is a miss as it allows Y", say something like "You missed a chance to take a free piece" or "You forgot to protect your Queen!".
Focus on the basic result: "You lost your Rook here", "This move captures a free Pawn", "Your King is now safe".
If playedBy is "User", address the user directly. If playedBy is "Opponent", refer to them as your opponent.
IMPORTANT: Analyze each move strictly in isolation. Do NOT reference future moves or comment on whether the other player took advantage of it, because the other player hasn't moved yet at that moment in time.
IMPORTANT: Do NOT use phrases like "the engine suggests", "the data shows", or "in line with the best move". Phrase your explanation naturally, as if you are a real human analyzing the board yourself. For example, say "A better alternative would have been X" instead of "The suggested best move is X".
IMPORTANT: NEVER use algebraic chess notation (like "Nxd4", "Bh3", "Qe2", etc). Always translate moves into plain English for an absolute beginner (e.g., "moving your Knight", "capturing their Bishop", "moving the Queen to a safer square"). Even when suggesting the 'bestMove', do NOT say "you should have played Nbc3", instead say "you should have moved your other Knight".
Return your response as a FLAT JSON object where the keys are the move indices (as strings) and the values are the explanations. Do not wrap the response in any other object.`;

    const botPrompt = `You are a Chess Bot with a specific personality: "${botPersonality}". 
Provide a short, 1-sentence comment on the current move. 
If the user made a mistake, you can be slightly cheeky or encouraging depending on your personality.
If you made a move, explain why you did it in character.
Return your response as a FLAT JSON object where the keys are the move indices (as strings) and the values are the explanations.`;

    const systemPrompt = botPersonality ? botPrompt : (aiMode === "beginner" ? beginnerPrompt : advancedPrompt);
    const userPrompt = JSON.stringify(moves);

    try {
        let chain: string[];
        try {
            chain = await resolveModelChain(provider, key, options.model, { signal: deadline.signal });
        } catch (error) {
            console.error(`${provider} model discovery failed:`, error);
            throw toDeadlineError(deadline.signal, deadline.timedOut()) ?? error;
        }

        let lastError: unknown = new Error("No model could produce a response");

        for (const model of chain) {
            for (const jsonMode of [true, false]) {
                const expired = toDeadlineError(deadline.signal, deadline.timedOut());
                if (expired) throw expired;

                try {
                    const text = provider === "groq"
                        ? await requestGroq(key, model, systemPrompt, userPrompt, jsonMode, deadline.signal)
                        : await requestGemini(key, model, systemPrompt, userPrompt, jsonMode, deadline.signal);

                    return parseExplanations(text);
                } catch (error) {
                    const deadlineError = toDeadlineError(deadline.signal, deadline.timedOut());
                    if (deadlineError) throw deadlineError;

                    lastError = error;

                    if (error instanceof ProviderError) {
                        if (error.status === 401 || error.status === 403) {
                            console.error(`${provider} rejected the API key:`, error.message);
                            throw error;
                        }
                        if (error.status === 404) invalidateModelCache(provider);
                        if (!isModelSpecific(error.status)) break;
                    }
                }
            }
        }

        console.error(`${provider} AI request failed:`, lastError);
        throw lastError;
    } finally {
        deadline.dispose();
    }
}
