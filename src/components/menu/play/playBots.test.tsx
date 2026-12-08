import { describe, expect, it } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { useContext } from "react"
import AnalyzeContextProvider, { AnalyzeContext } from "@/context/analyze"
import type { move } from "@/engine/stockfish"
import PlayBots from "./playBots"

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

const BRANCH_MOVE: move = { fen: START_FEN, color: "w", san: "e4" }

function renderPlayBots() {
    const api: { ctx: React.ContextType<typeof AnalyzeContext> | null } = { ctx: null }

    function Harness() {
        api.ctx = useContext(AnalyzeContext)
        return null
    }

    render(
        <AnalyzeContextProvider initialPageState="playBots" initialTab="playBots">
            <Harness />
            <PlayBots />
        </AnalyzeContextProvider>
    )

    return api
}

describe("PlayBots", () => {
    it("resets the variation tree when a bot game starts", () => {
        const api = renderPlayBots()

        act(() => {
            api.ctx!.addVariationChild("original-0", BRANCH_MOVE, "engine")
        })
        act(() => {
            api.ctx!.updateNodeArrows(api.ctx!.activeNodeId, [[{ row: 4, col: 4 }, { row: 3, col: 3 }]])
        })

        expect(Object.keys(api.ctx!.variationTree.nodes)).toHaveLength(2)
        expect(api.ctx!.activeNodeId).not.toBe("original-0")

        fireEvent.click(screen.getByText("Jimmy (Casual)"))

        expect(api.ctx!.activeNodeId).toBe("original-0")
        expect(Object.keys(api.ctx!.variationTree.nodes)).toEqual(["original-0"])
        expect(api.ctx!.variationTree.nodes["original-0"].arrows).toEqual([])
        expect(api.ctx!.activePath).toHaveLength(1)

        expect(api.ctx!.game[0]).toHaveLength(1)
        expect(api.ctx!.game[0][0].fen).toBe(START_FEN)
        expect(api.ctx!.players[0].map(player => player.name)).toEqual(["You", "Jimmy (Casual)"])
    })
})
