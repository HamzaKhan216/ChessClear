import { describe, expect, it } from "vitest"
import { calculateRatingCounts } from "./ratingCounts"
import type { move, moveRating } from "./stockfish"

function makeMove(color: "w" | "b", moveRating?: moveRating): move {
    return { fen: "8/8/8/8/8/8/8/8 w - - 0 1", color, moveRating }
}

describe("calculateRatingCounts", () => {
    it("attributes moves by mover color, not index parity", () => {
        const counts = calculateRatingCounts([
            makeMove("w"),
            makeMove("w", "good"),
            makeMove("b", "blunder"),
        ])

        expect(counts.b.good).toBe(1)
        expect(counts.w.blunder).toBe(1)
        expect(counts.w.good).toBe(0)
        expect(counts.b.blunder).toBe(0)
    })

    it("excludes the root position, forced moves, and unrated moves", () => {
        const counts = calculateRatingCounts([
            makeMove("b", "blunder"),
            makeMove("b", "forced"),
            makeMove("w"),
            makeMove("b", "best"),
        ])

        expect(counts.w.blunder).toBe(0)
        expect(counts.b.forced).toBe(0)
        expect(counts.w.best).toBe(1)
    })

    it("recalculates from the supplied input", () => {
        expect(calculateRatingCounts([makeMove("b"), makeMove("b", "good")]).w.good).toBe(1)
        expect(calculateRatingCounts([makeMove("b"), makeMove("b", "good"), makeMove("b", "good")]).w.good).toBe(2)
    })
})
