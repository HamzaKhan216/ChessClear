import { beforeEach, describe, expect, it, vi } from "vitest"
import { useContext } from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"
import Moves, { getRating } from "./moves"
import { AnalyzeContext, default as AnalyzeContextProvider } from "@/context/analyze"
import type { move, moveRating } from "@/engine/stockfish"
import { createOriginalTree, getActiveMoves, getActivePath } from "@/engine/variations"

const motionState = vi.hoisted(() => ({ reduced: false }))

vi.mock("@/utils/motion", () => ({
    prefersReducedMotion: () => motionState.reduced,
}))

describe("getRating", () => {
    it("marks an inaccuracy with the inaccuracy token", () => {
        expect(getRating(4, "inaccuracy", "good", "good", -1)).toEqual({ rating: "inaccuracy", textClass: "text-highlightInaccuracy" })
    })

    it.each<[moveRating, string]>([
        ["brilliant", "text-highlightBrilliant"],
        ["great", "text-highlightGreat"],
        ["mistake", "text-highlightMistake"],
        ["miss", "text-highlightMiss"],
        ["blunder", "text-highlightBlunder"],
    ])("keeps the %s badge", (rating, textClass) => {
        expect(getRating(4, rating, "good", "good", -1)).toEqual({ rating, textClass })
    })

    it("keeps book at the last book move and best after an inaccuracy", () => {
        expect(getRating(4, "book", undefined, undefined, 4)).toEqual({ rating: "book", textClass: "text-highlightBook" })
        expect(getRating(4, "best", "inaccuracy", undefined, -1)).toEqual({ rating: "best", textClass: "text-highlightBest" })
    })

    it("does not badge ordinary or unrated moves", () => {
        expect(getRating(4, "good", "good", "good", -1)).toBeUndefined()
        expect(getRating(4, undefined, "good", "good", -1)).toBeUndefined()
    })
})

const scrollTo = vi.fn()

beforeEach(() => {
    motionState.reduced = false
    scrollTo.mockClear()
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { value: scrollTo, writable: true, configurable: true })
    Element.prototype.animate = vi.fn(() => ({ cancel: vi.fn(), finished: Promise.resolve(), oncancel: null })) as unknown as typeof Element.prototype.animate
    Object.defineProperty(window, "speechSynthesis", { value: { cancel: vi.fn(), speak: vi.fn(), getVoices: () => [] }, writable: true, configurable: true })
})

const moves: move[] = [
    { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "w" },
    { fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1", color: "b", san: "e4", moveRating: "best" },
    { fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2", color: "w", san: "e5", moveRating: "good" },
]

function renderMoves(nodeId: string) {
    const tree = createOriginalTree(4)

    return render(
        <Moves
            activePath={getActivePath(tree, nodeId)}
            activeMoves={getActiveMoves(tree, nodeId, moves)}
            activeNodeId={nodeId}
            selectNode={vi.fn()}
            overallGameComment={[]}
            container={document.createElement("div")}
            setAnimation={vi.fn()}
            setForward={vi.fn()}
            analyzingMove={false}
        />
    )
}

describe("Moves scrolling", () => {
    it("scrolls smoothly to a non-root move when motion is allowed", () => {
        renderMoves("original-3")

        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }))
    })

    it("jumps instantly to a non-root move when reduced motion is preferred", () => {
        motionState.reduced = true
        renderMoves("original-3")

        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }))
    })

    it("does not scroll when the active path has no moves", () => {
        renderMoves("original-0")

        expect(scrollTo).not.toHaveBeenCalled()
        expect(screen.queryByText("e4")).toBeNull()
    })
})

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

const INITIAL: move = { fen: START_FEN, color: "w", previousStaticEvals: [["cp", "20"]] }
const E4: move = { fen: START_FEN, color: "b", san: "e4", previousStaticEvals: [["cp", "15"], ["cp", "20"]] }
const C5: move = { fen: START_FEN, color: "w", san: "c5", previousStaticEvals: [["cp", "10"], ["cp", "15"]] }
const D5: move = { fen: START_FEN, color: "w", san: "d5", previousStaticEvals: [["cp", "12"], ["cp", "15"]] }

function renderMovesWithProvider() {
    const api: { ctx: React.ContextType<typeof AnalyzeContext> | null } = { ctx: null }

    function Harness() {
        api.ctx = useContext(AnalyzeContext)
        return null
    }

    function Bridge() {
        const ctx = useContext(AnalyzeContext)

        return (
            <Moves
                activePath={ctx.activePath}
                activeMoves={ctx.activeMoves}
                activeNodeId={ctx.activeNodeId}
                selectNode={ctx.selectNode}
                overallGameComment={[]}
                container={document.createElement("div")}
                setAnimation={vi.fn()}
                setForward={vi.fn()}
                analyzingMove={false}
            />
        )
    }

    render(
        <AnalyzeContextProvider>
            <Harness />
            <Bridge />
        </AnalyzeContextProvider>
    )

    return api
}

describe("Moves during PGN loading", () => {
    it("shows the moves that have streamed in so far", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1](moves))
        act(() => api.ctx!.pageState[1]("loading"))

        expect(screen.getByText("e4")).toBeTruthy()
        expect(screen.getByText("e5")).toBeTruthy()
    })

    it("shows the whole game when the loaded game sits at its first position", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1](moves))
        act(() => api.ctx!.syncOriginalTree(3))
        act(() => api.ctx!.selectNode("original-1"))

        expect(screen.getByText("e4")).toBeTruthy()
        expect(screen.getByText("e5")).toBeTruthy()
    })

    it("navigates to the clicked original move while the whole game is shown", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1](moves))
        act(() => api.ctx!.syncOriginalTree(3))
        act(() => api.ctx!.selectNode("original-1"))

        act(() => { fireEvent.click(screen.getByText("e5")) })

        expect(api.ctx!.activeNodeId).toBe("original-3")
    })
})

describe("Moves active-path selection", () => {
    it("selects the node that produced a clicked move without rejoining the original line", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1]([INITIAL, E4, C5]))
        act(() => api.ctx!.syncOriginalTree(3))
        act(() => api.ctx!.selectNode("original-3"))

        expect(screen.getByText("e4")).toBeTruthy()
        expect(screen.getByText("c5")).toBeTruthy()
        expect(scrollTo).toHaveBeenCalled()

        let branch = ""
        act(() => { branch = api.ctx!.addVariationChild("original-2", D5, "engine") })

        expect(api.ctx!.activeNodeId).toBe(branch)
        expect(screen.getByText("e4")).toBeTruthy()
        expect(screen.getByText("d5")).toBeTruthy()
        expect(screen.queryByText("c5")).toBeNull()
        expect(screen.getByText("d5").className).toContain("bg-backgroundBoxBox")
        expect(screen.getByText("e4").className).not.toContain("bg-backgroundBoxBox")

        act(() => { fireEvent.click(screen.getByText("e4")) })

        expect(api.ctx!.activeNodeId).toBe("original-2")
        expect(screen.getByText("e4").className).toContain("bg-backgroundBoxBox")
        expect(screen.queryByText("c5")).toBeNull()
        expect(screen.queryByText("d5")).toBeNull()
    })
})

describe("Moves opening name and key-moment navigation", () => {
    const KEY_MOVES: move[] = [
        INITIAL,
        { ...E4, moveRating: "book", comment: "King's Pawn Opening" },
        { ...C5, san: "e5", moveRating: "best" },
        { ...D5, san: "Nf3", moveRating: "inaccuracy" },
        { ...C5, san: "Nc6", moveRating: "good" },
        { ...D5, san: "Bb5", moveRating: "blunder" },
    ]

    it("shows the deepest opening name from book moves", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1](KEY_MOVES))
        act(() => api.ctx!.syncOriginalTree(KEY_MOVES.length))
        act(() => api.ctx!.selectNode("original-6"))

        expect(screen.getByText("King's Pawn Opening")).toBeTruthy()
    })

    it("jumps between key moments in both directions", () => {
        const api = renderMovesWithProvider()

        act(() => api.ctx!.game[1](KEY_MOVES))
        act(() => api.ctx!.syncOriginalTree(KEY_MOVES.length))
        act(() => api.ctx!.selectNode("original-6"))

        const previous = screen.getByRole("button", { name: "Previous key move" }) as HTMLButtonElement
        const next = screen.getByRole("button", { name: "Next key move" }) as HTMLButtonElement

        expect(previous.disabled).toBe(false)
        expect(next.disabled).toBe(true)

        act(() => { fireEvent.click(previous) })
        expect(api.ctx!.activeNodeId).toBe("original-4")

        const nextAfterJump = screen.getByRole("button", { name: "Next key move" }) as HTMLButtonElement
        expect(nextAfterJump.disabled).toBe(false)

        act(() => { fireEvent.click(nextAfterJump) })
        expect(api.ctx!.activeNodeId).toBe("original-6")
    })
})
