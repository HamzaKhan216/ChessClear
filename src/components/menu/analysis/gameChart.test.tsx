import { describe, expect, it } from "vitest"
import { getEvaluationPercent, isImportantMove } from "./gameChart"
import type { move, moveRating } from "@/engine/stockfish"

function makeMove(color: "w" | "b", previousStaticEvals?: string[][]): move {
    return { fen: "8/8/8/8/8/8/8/8 w - - 0 1", color, previousStaticEvals }
}

describe("getEvaluationPercent", () => {
    it("derives perspective from the stored position color", () => {
        const evaluation = [["cp", "100"]]
        const whiteToMove = getEvaluationPercent(makeMove("w", evaluation))
        const blackToMove = getEvaluationPercent(makeMove("b", evaluation))

        expect(whiteToMove).toBeGreaterThan(0.5)
        expect(blackToMove).toBeLessThan(0.5)
        expect(whiteToMove).toBeCloseTo(1 - blackToMove)
    })

    it("keeps the clamped centipawn range", () => {
        expect(getEvaluationPercent(makeMove("w", [["cp", "5000"]]))).toBe(0.925)
        expect(getEvaluationPercent(makeMove("b", [["cp", "5000"]]))).toBe(0.075)
    })

    it("keeps mate handling", () => {
        expect(getEvaluationPercent(makeMove("w", [["mate", "3"]]))).toBe(1)
        expect(getEvaluationPercent(makeMove("b", [["mate", "3"]]))).toBe(0)
        expect(getEvaluationPercent(makeMove("w", [["mate", ""]]))).toBe(0)
        expect(getEvaluationPercent(makeMove("b", [["mate", ""]]))).toBe(1)
    })
})

describe("isImportantMove", () => {
    it("marks an inaccuracy", () => {
        expect(isImportantMove(4, "inaccuracy", "good", "good", -1)).toBe("highlightInaccuracy")
    })

    it.each<[moveRating, string]>([
        ["brilliant", "highlightBrilliant"],
        ["great", "highlightGreat"],
        ["mistake", "highlightMistake"],
        ["miss", "highlightMiss"],
        ["blunder", "highlightBlunder"],
    ])("keeps the %s marker", (rating, expected) => {
        expect(isImportantMove(4, rating, "good", "good", -1)).toBe(expected)
    })

    it("keeps the book and best-recovery markers", () => {
        expect(isImportantMove(4, "book", undefined, undefined, 4)).toBe("highlightBook")
        expect(isImportantMove(4, "best", "inaccuracy", undefined, -1)).toBe("highlightBest")
    })

    it("does not mark ordinary moves", () => {
        expect(isImportantMove(4, "good", "good", "good", -1)).toBeUndefined()
        expect(isImportantMove(4, undefined, "good", "good", -1)).toBeUndefined()
    })
})
