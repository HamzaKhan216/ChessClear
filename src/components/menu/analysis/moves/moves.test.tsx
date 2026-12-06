import { beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import Moves, { getRating } from "./moves"
import type { move, moveRating } from "@/engine/stockfish"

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

function renderMoves(moveNumber: number) {
    return render(
        <Moves
            moves={moves}
            overallGameComment={[]}
            container={document.createElement("div")}
            moveNumber={moveNumber}
            setMoveNumber={vi.fn()}
            setAnimation={vi.fn()}
            setForward={vi.fn()}
            customLine={{ moveNumber: -1, moves: [], arrows: {} }}
            returnedToNormalGame={null}
            analyzingMove={false}
        />
    )
}

describe("Moves scrolling", () => {
    it("scrolls smoothly to a non-root move when motion is allowed", () => {
        renderMoves(2)

        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }))
    })

    it("jumps instantly to a non-root move when reduced motion is preferred", () => {
        motionState.reduced = true
        renderMoves(2)

        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }))
    })

    it("keeps the root move instant", () => {
        renderMoves(0)

        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }))
    })
})
