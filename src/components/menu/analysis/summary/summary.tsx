import { useEffect, useRef, useState, useCallback } from "react";
import { players } from "@/context/analyze";
import RatingCount from "./ratingCount";
import PlayersAccuracy from "./playersAccuracy";
import GameRating from "./gameRating";
import { accuracyPhases } from "./playersAccuracy";
import { move } from "@/engine/stockfish";
import type { VariationNode } from "@/engine/variations";
import GameChart from "../gameChart";
import { reduceSummary } from "../../../../../tailwind.config";
import { getAIExplanations, AIExplanationRequest } from "@/engine/aiCoach";
import { ConfigContext } from "@/context/config";
import { AnalyzeContext } from "@/context/analyze";

import { useContext } from "react";
import { createAIReviewController, AIReviewStatus } from "./aiReviewController";

const SIGNIFICANT_RATINGS = ['brilliant', 'great', 'blunder', 'mistake', 'miss', 'inaccuracy']
const CAPTURED_PIECES: Record<string, string> = { 'p': 'Pawn', 'n': 'Knight', 'b': 'Bishop', 'r': 'Rook', 'q': 'Queen' }

export default function Summary(props: { moves: move[], activePath: VariationNode[], activeMoves: move[], activeNodeId: string, container: HTMLElement, players: players, setAnimation: (animation: boolean) => void, setForward: (forward: boolean) => void }) {
    const { moves, activePath, activeMoves, activeNodeId, container, players, setAnimation, setForward } = props

    const selectedIndex = activePath.findIndex(node => node.id === activeNodeId) - 1
    const showingWholeGame = activeMoves.length <= 1
    const displayedMoves = showingWholeGame ? moves : activeMoves

    const [reducedSummary, setReducedSummary] = useState(false)
    const [showPerspectiveModal, setShowPerspectiveModal] = useState(false)

    const componentRef = useRef<HTMLDivElement>(null)

    const [accuracy, setAccuracy] = useState<{ w: number | null, b: number | null }>({ w: null, b: null })
    const [accuracyPhases, setAccuracyPhases] = useState<accuracyPhases>({ opening: { w: [], b: [] }, middlegame: { w: [], b: [] }, endgame: { w: [], b: [] } })

    const {
        groqApiKey: [groqKey],
        geminiApiKey: [geminiKey],
        aiProvider: [provider],
        aiMode: [aiMode, setAiMode],
        aiModel: [aiModel]
    } = useContext(ConfigContext);
    const { game: [, setGame], tab: [, setTab], replaceNodeMove, selectPathIndex, selectNode } = useContext(AnalyzeContext);

    const controllerRef = useRef<ReturnType<typeof createAIReviewController> | null>(null)
    const activeRequestIdRef = useRef<number | null>(null)
    const [aiReviewState, setAIReviewState] = useState<{ status: AIReviewStatus; error?: string }>({ status: "idle" })

    if (!controllerRef.current) {
        controllerRef.current = createAIReviewController(setAIReviewState)
    }

    const handleAIReview = useCallback(async (perspective: 'w' | 'b') => {
        setShowPerspectiveModal(false)
        const ctrl = controllerRef.current
        if (!ctrl) return
        const apiKey = provider === "groq" ? groqKey : geminiKey;
        if (!apiKey) {
            alert(`Please set your ${provider === "groq" ? "Groq" : "Gemini"} API Key in Settings first!`);
            return;
        }

        const targets = showingWholeGame
            ? moves.flatMap((nodeMove, moveIndex) => {
                if (moveIndex === 0) return []
                if (!SIGNIFICANT_RATINGS.includes(nodeMove.moveRating ?? '')) return []

                return [{ node: null, move: nodeMove, requestKey: moveIndex + 1, gameIndex: moveIndex }]
            })
            : activePath.flatMap((node, pathIndex) => {
                if (node.parentId === null) return []

                const nodeMove = activeMoves[pathIndex - 1]
                if (!nodeMove) return []
                if (!SIGNIFICANT_RATINGS.includes(nodeMove.moveRating ?? '')) return []

                return [{ node, move: nodeMove, requestKey: pathIndex, gameIndex: node.kind === 'original' ? node.moveIndex : null }]
            })

        const movesToReview: AIExplanationRequest[] = targets.map(({ move: nodeMove, requestKey }) => {
            const colorWhoPlayed = nodeMove.color === 'w' ? 'b' : 'w';
            const isUser = colorWhoPlayed === perspective;

            return {
                moveIndex: requestKey,
                san: nodeMove.san || '',
                rating: nodeMove.moveRating || '',
                evalBefore: nodeMove.previousStaticEvals?.[1]?.[1] || '0',
                evalAfter: nodeMove.previousStaticEvals?.[0]?.[1] || '0',
                bestMove: displayedMoves[requestKey - 2]?.bestMoveSan,
                fen: nodeMove.fen,
                playedBy: isUser ? "User" : "Opponent",
                capturedPiece: nodeMove.capture ? CAPTURED_PIECES[nodeMove.capture.toLowerCase()] : undefined
            };
        });

        if (movesToReview.length === 0) {
            alert("No significant moves found to review.");
            return;
        }

        const request = ctrl.start()
        activeRequestIdRef.current = request.id

        try {
            const rawExplanations = await getAIExplanations(apiKey, movesToReview, {
                provider,
                aiMode,
                model: aiModel[provider] || undefined,
                signal: request.signal,
            });

            const explanations = ((rawExplanations as unknown as Record<string, unknown>)?.explanations
                || (rawExplanations as unknown as Record<string, unknown>)?.moves
                || rawExplanations) as Record<string | number, string>;

            const gameComments = new Map<number, string>()
            const branchComments: { nodeId: string, nodeMove: move, aiComment: string }[] = []

            targets.forEach(({ node, move: nodeMove, requestKey, gameIndex }) => {
                const explanation = explanations[requestKey] ?? explanations[String(requestKey)]
                if (!explanation) return

                if (gameIndex !== null) {
                    gameComments.set(gameIndex, explanation)
                } else if (node !== null) {
                    branchComments.push({ nodeId: node.id, nodeMove, aiComment: explanation })
                }
            })

            if (gameComments.size > 0) {
                setGame(prev => prev.map((gameMove, index) => gameComments.has(index) ? { ...gameMove, aiComment: gameComments.get(index) } : gameMove))
            }

            branchComments.forEach(({ nodeId, nodeMove, aiComment }) => {
                replaceNodeMove(nodeId, { ...nodeMove, aiComment })
            })

            ctrl.succeed(request.id)
            ctrl.scheduleTabSwitch(() => setTab('moves'), 1500)
        } catch (error) {
            if (error instanceof Error && error.name === "AIRequestError") {
                if ((error as any).code === "aborted") {
                    ctrl.cancel(request.id)
                } else if ((error as any).code === "timeout") {
                    ctrl.fail(request.id, new Error("AI request timed out"))
                } else {
                    ctrl.fail(request.id, error)
                }
            } else {
                ctrl.fail(request.id, error)
            }
        }
    }, [activePath, activeMoves, showingWholeGame, displayedMoves, provider, groqKey, geminiKey, aiMode, aiModel, setGame, replaceNodeMove, setTab])

    const handleCancel = useCallback(() => {
        const ctrl = controllerRef.current
        const id = activeRequestIdRef.current
        if (ctrl && id !== null) {
            ctrl.cancel(id)
        }
    }, [])

    useEffect(() => {
        const ctrl = controllerRef.current
        return () => {
            ctrl?.dispose()
            controllerRef.current = null
        }
    }, [])

    useEffect(() => {
        const observer = new ResizeObserver(entries => {
            entries.forEach(() => {
                setReducedSummary(window.innerWidth < reduceSummary)
            })
        })

        const component = componentRef.current

        if (!component) return

        observer.observe(component)
    }, [])

    return (
        <div ref={componentRef} className="flex flex-col gap-3 items-center">
            <GameChart setMoveNumber={showingWholeGame ? (index => selectNode(`original-${index + 1}`)) : (index => selectPathIndex(index + 1))} moves={displayedMoves} container={container} moveNumber={selectedIndex} setAnimation={setAnimation} setForward={setForward} />
            <PlayersAccuracy reducedSummary={reducedSummary} setAccuracyPhases={setAccuracyPhases} accuracy={[accuracy, setAccuracy]} players={players} moves={moves} />
            <hr className="border-neutral-600 w-[85%]" />
            <RatingCount moves={moves} />
            <hr className="border-neutral-600 w-[85%]" />
            <GameRating reducedSummary={reducedSummary} accuracyPhases={accuracyPhases} />

            <div className="w-[85%] flex flex-col gap-2 mt-2">
                <div className="flex flex-row gap-2 bg-backgroundProfileBlack p-1 rounded-lg border border-transparent">
                    <button
                        onClick={() => setAiMode("beginner")}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all duration-150 ease-out active:scale-95 ${
                            aiMode === "beginner"
                            ? "bg-backgroundBoxBoxHighlighted shadow-md"
                            : "text-foregroundGrey hover:text-white hover:bg-white/[0.04]"
                        }`}
                    >
                        BEGINNER
                    </button>
                    <button
                        onClick={() => setAiMode("advanced")}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all duration-150 ease-out active:scale-95 ${
                            aiMode === "advanced"
                            ? "bg-backgroundBoxBoxHighlighted shadow-md"
                            : "text-foregroundGrey hover:text-white hover:bg-white/[0.04]"
                        }`}
                    >
                        ADVANCED
                    </button>
                </div>

                {aiReviewState.status === "loading" ? (
                    <div className="flex flex-row gap-2">
                        <button
                            type="button"
                            disabled={true}
                            className="btn-primary w-full py-3 px-4 mb-4"
                        >
                            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                            Get AI Insights
                        </button>
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="btn-secondary w-full py-3 px-4 mb-4"
                        >
                            Cancel insights
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowPerspectiveModal(true)}
                        className="btn-primary w-full py-3 px-4 mb-4"
                    >
                        Get AI Insights
                    </button>
                )}

                {aiReviewState.status === "success" && (
                    <div className="text-sm text-highlightBrilliant font-medium">AI insights generated.</div>
                )}

                {aiReviewState.status === "canceled" && (
                    <div className="text-sm text-foregroundGrey font-medium">AI insights canceled.</div>
                )}

                {aiReviewState.status === "error" && (
                    <div className="text-sm text-error font-medium">AI insights failed: {aiReviewState.error}</div>
                )}

                {showPerspectiveModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                        <div className="bg-backgroundProfileBlack border border-neutral-700 p-6 rounded-lg shadow-xl w-80 text-center">
                            <h3 className="text-white font-bold mb-4">Analyze from whose perspective?</h3>
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => handleAIReview('w')}
                                    className="bg-white text-black py-2 rounded-md font-bold hover:bg-gray-200"
                                >
                                    Play as White ({players[0].name})
                                </button>
                                <button
                                    onClick={() => handleAIReview('b')}
                                    className="bg-neutral-800 text-white py-2 rounded-md font-bold border border-neutral-600 hover:bg-neutral-700"
                                >
                                    Play as Black ({players[1].name})
                                </button>
                                <button
                                    onClick={() => setShowPerspectiveModal(false)}
                                    className="mt-2 text-foregroundGrey hover:text-white text-sm"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}