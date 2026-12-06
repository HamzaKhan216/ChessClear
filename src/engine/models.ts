import { AIRequestError, createAIRequestDeadline } from "./aiDeadline"

export type AIProvider = "groq" | "gemini"

export interface AIModel {
    id: string
    label: string
    free: boolean
    contextWindow?: number
}

const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"
const GEMINI_MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models"
const CACHE_PREFIX = "chessclear-ai-models-v1:"
const CACHE_TTL = 12 * 60 * 60 * 1000
const MAX_ATTEMPTS = 3

const GROQ_EXCLUDE = /whisper|tts|guard|embed|moderation|distil|compound|safeguard|playai|orpheus/i

const GROQ_TIERS: [RegExp, number][] = [
    [/gpt-oss-120b/i, 100],
    [/llama-3\.3-70b/i, 94],
    [/kimi-k2/i, 90],
    [/llama-4-maverick/i, 86],
    [/llama-4-scout/i, 82],
    [/qwen3?-32b/i, 80],
    [/gpt-oss-20b/i, 76],
    [/llama-3\.1-70b/i, 72],
    [/qwen[^/]*?(72|70)b/i, 70],
    [/llama-?3\.?1?-70b/i, 66],
    [/llama[^/]*?70b/i, 62],
    [/qwen[^/]*?14b/i, 52],
    [/llama[^/]*?8b/i, 34],
    [/8b/i, 28],
]

const GEMINI_EXCLUDE = /embedding|aqa|imagen|veo|lyria|tts|live|native-audio|image|computer-use|robotics|deep-research|antigravity/i

const GEMINI_TIERS: [RegExp, number][] = [
    [/-(flash-lite)\b/i, 88],
    [/-flash\b/i, 100],
    [/gemma[^/]*?(27b|12b|9b)/i, 74],
    [/gemma/i, 62],
    [/-pro\b/i, 40],
]

interface ModelCache {
    fetchedAt: number
    models: AIModel[]
}

interface GeminiModel {
    name?: string
    displayName?: string
    inputTokenLimit?: number
    supportedGenerationMethods?: string[]
}

function readCache(provider: AIProvider): ModelCache | null {
    if (typeof window === "undefined") return null
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + provider)
        if (!raw) return null
        const parsed = JSON.parse(raw) as ModelCache
        if (!parsed || !Array.isArray(parsed.models) || typeof parsed.fetchedAt !== "number") return null
        return parsed
    } catch {
        return null
    }
}

function writeCache(provider: AIProvider, models: AIModel[]) {
    if (typeof window === "undefined") return
    try {
        localStorage.setItem(CACHE_PREFIX + provider, JSON.stringify({ fetchedAt: Date.now(), models }))
    } catch { }
}

export function invalidateModelCache(provider?: AIProvider) {
    if (typeof window === "undefined") return
    try {
        if (provider) localStorage.removeItem(CACHE_PREFIX + provider)
        else {
            localStorage.removeItem(CACHE_PREFIX + "groq")
            localStorage.removeItem(CACHE_PREFIX + "gemini")
        }
    } catch { }
}

function geminiVersion(id: string): number {
    const match = /gemini-(\d+)(?:\.(\d+))?/i.exec(id)
    if (!match) return 0
    return parseFloat(match[1] + "." + (match[2] ?? "0"))
}

function scoreModel(provider: AIProvider, id: string): number {
    if (provider === "groq") {
        for (const [pattern, weight] of GROQ_TIERS) {
            if (pattern.test(id)) return weight
        }
        const params = /(\d+(?:\.\d+)?)\s*b(?![a-z0-9])/i.exec(id)
        return params ? 40 + Math.min(parseFloat(params[1]), 70) * 0.3 : 36
    }

    const penalty = /preview|-exp\b/i.test(id) ? 6 : 0
    for (const [pattern, weight] of GEMINI_TIERS) {
        if (pattern.test(id)) return weight + geminiVersion(id) * 3 - penalty
    }
    return geminiVersion(id) * 3
}

function rankModels(provider: AIProvider, models: AIModel[]): AIModel[] {
    return [...models].sort((a, b) => {
        const diff = scoreModel(provider, b.id) - scoreModel(provider, a.id)
        return diff !== 0 ? diff : a.id.localeCompare(b.id)
    })
}

function describeError(body: unknown, fallback: string): string {
    if (body && typeof body === "object") {
        const record = body as Record<string, unknown>
        const error = record.error as Record<string, unknown> | string | undefined
        if (typeof error === "string") return error
        if (error && typeof error === "object" && typeof error.message === "string") return error.message
        if (typeof record.message === "string") return record.message
    }
    return fallback
}

async function readJson(response: Response): Promise<unknown> {
    try {
        return await response.json()
    } catch {
        return null
    }
}

async function fetchGroqModels(apiKey: string, signal?: AbortSignal): Promise<AIModel[]> {
    const response = await fetch(GROQ_MODELS_URL, {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
        signal,
    })

    const body = await readJson(response)
    if (!response.ok) {
        throw new Error(describeError(body, `Groq rejected the API key (HTTP ${response.status})`))
    }

    const data = (body as { data?: Array<{ id?: string; active?: boolean; context_window?: number }> }).data ?? []

    return data
        .filter(model => typeof model.id === "string" && model.active !== false && !GROQ_EXCLUDE.test(model.id))
        .map(model => ({
            id: model.id as string,
            label: model.id as string,
            free: true,
            contextWindow: model.context_window,
        }))
}

async function fetchGeminiModels(apiKey: string, signal?: AbortSignal): Promise<AIModel[]> {
    const response = await fetch(`${GEMINI_MODELS_URL}?key=${encodeURIComponent(apiKey)}&pageSize=1000`, {
        cache: "no-store",
        signal,
    })

    const body = await readJson(response)
    if (!response.ok) {
        throw new Error(describeError(body, `Gemini rejected the API key (HTTP ${response.status})`))
    }

    const data = (body as { models?: GeminiModel[] }).models ?? []

    return data
        .filter(model => model.supportedGenerationMethods?.includes("generateContent"))
        .map(model => {
            const id = (model.name ?? "").replace(/^models\//, "")
            return {
                id,
                label: model.displayName || id,
                free: !/-pro\b/i.test(id),
                contextWindow: model.inputTokenLimit,
            }
        })
        .filter(model => model.id.length > 0 && !GEMINI_EXCLUDE.test(model.id))
}

export async function getModelCatalog(
    provider: AIProvider,
    apiKey: string,
    options?: { force?: boolean; signal?: AbortSignal; timeoutMs?: number },
): Promise<AIModel[]> {
    const key = (apiKey ?? "").trim()
    const hasDeadline = options?.signal !== undefined || options?.timeoutMs !== undefined
    const deadline = createAIRequestDeadline(options?.signal, options?.timeoutMs ?? 30000)

    try {
        if (!key) return []

        if (options?.signal?.aborted) {
            throw new AIRequestError("aborted", "AI model catalog request aborted")
        }

        const cached = readCache(provider)
        if (!hasDeadline && cached && !options?.force && Date.now() - cached.fetchedAt < CACHE_TTL) {
            return cached.models
        }

        try {
            const raw = provider === "groq"
                ? await fetchGroqModels(key, deadline.signal)
                : await fetchGeminiModels(key, deadline.signal)
            const ranked = rankModels(provider, raw)
            if (ranked.length > 0) writeCache(provider, ranked)
            return ranked
        } catch (error) {
            if (deadline.signal.aborted) {
                const reason = deadline.signal.reason
                const code = reason instanceof AIRequestError ? reason.code : deadline.timedOut() ? "timeout" : "aborted"
                throw new AIRequestError(
                    code,
                    code === "timeout" ? "AI model catalog request timed out" : "AI model catalog request aborted",
                )
            }

            if (cached) return cached.models
            throw error
        }
    } finally {
        deadline.dispose()
    }
}

export function pickBestModel(models: AIModel[]): AIModel | null {
    return models.find(model => model.free) ?? models[0] ?? null
}

export async function resolveModelChain(
    provider: AIProvider,
    apiKey: string,
    preferred?: string,
    options?: { force?: boolean; signal?: AbortSignal; timeoutMs?: number },
): Promise<string[]> {
    const models = await getModelCatalog(provider, apiKey, options)
    if (models.length === 0) {
        throw new Error(`No usable ${provider} models are available for this key`)
    }

    const best = pickBestModel(models)
    const chain: string[] = []
    const chosen = (preferred ?? "").trim()

    if (chosen) chain.push(chosen)
    if (best) chain.push(best.id)
    for (const model of models) {
        if (model.free) chain.push(model.id)
    }

    return Array.from(new Set(chain)).slice(0, MAX_ATTEMPTS)
}
