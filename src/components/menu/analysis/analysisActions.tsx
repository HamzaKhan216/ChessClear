"use client"

import { useContext } from "react"
import { AnalyzeContext } from "@/context/analyze"
import { Button } from "@/components/ui/Button"

export default function AnalysisActions() {
    const analyzeContext = useContext(AnalyzeContext)
    const [pageState] = analyzeContext.pageState
    const [gameActions] = analyzeContext.gameActions

    if (pageState === 'playBots') return null

    const showContinue = Boolean(gameActions.continueGame)

    return (
        <div className="flex w-full flex-row items-center gap-2">
            <Button
                variant="secondary"
                size="sm"
                onClick={gameActions.playBestMove}
                disabled={!gameActions.canPlayBestMove}
                title={gameActions.bestMoveSan ? `Play the engine's best move: ${gameActions.bestMoveSan}` : "Play the engine's best move"}
            >
                <svg viewBox="0 0 24 24" width={15} height={15} fill="currentColor" aria-hidden="true">
                    <path d="M12 2.5l2.9 6.1 6.6 .9-4.8 4.7 1.2 6.6L12 17.6 6.1 20.8l1.2-6.6L2.5 9.5l6.6-.9L12 2.5z" />
                </svg>
                <span>Best move</span>
                {gameActions.bestMoveSan && <span className="font-mono text-foregroundHighlighted">{gameActions.bestMoveSan}</span>}
            </Button>
            {showContinue && (
                <Button
                    variant="primary"
                    size="sm"
                    onClick={() => gameActions.continueGame?.()}
                    title="Continue the original game"
                >
                    Continue
                </Button>
            )}
        </div>
    )
}
