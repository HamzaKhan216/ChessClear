import { describe, expect, it } from "vitest"
import { calculatePlayerAccuracy, averageAccuracy, formatAccuracy, moveAccuracy } from "./accuracy"
import type { move, moveRating } from "./stockfish"

function makeMove(color: "w" | "b", moveRating?: moveRating): move {
    return { fen: "8/8/8/8/8/8/8/8 w - - 0 1", color, moveRating }
}

describe("moveAccuracy", () => {
    it.each<[moveRating, number]>([
        ["brilliant", 100],
        ["great", 100],
        ["best", 100],
        ["book", 100],
        ["excellent", 90],
        ["good", 70],
        ["inaccuracy", 30],
        ["miss", 30],
        ["mistake", 20],
        ["blunder", 0],
    ])("maps %s to %d", (rating, expected) => {
        expect(moveAccuracy(rating)).toBe(expected)
    })

    it("returns null for forced and unknown ratings", () => {
        expect(moveAccuracy("forced")).toBeNull()
        expect(moveAccuracy(undefined)).toBeNull()
    })
})

describe("averageAccuracy", () => {
    it("returns null for an empty list", () => {
        expect(averageAccuracy([])).toBeNull()
    })

    it("averages values", () => {
        expect(averageAccuracy([100, 0])).toBe(50)
    })
})

describe("formatAccuracy", () => {
    it("uses a stable placeholder for unavailable values", () => {
        expect(formatAccuracy(null)).toBe("—")
    })

    it("renders one decimal place", () => {
        expect(formatAccuracy(83.333)).toBe("83.3")
        expect(formatAccuracy(100)).toBe("100.0")
    })
})

describe("calculatePlayerAccuracy", () => {
    it("returns null for an empty or forced-only move list", () => {
        expect(calculatePlayerAccuracy([])).toEqual({ w: null, b: null })
        expect(calculatePlayerAccuracy([makeMove("b"), makeMove("b", "forced")])).toEqual({ w: null, b: null })
    })

    it("excludes the root position and attributes rated moves by mover color", () => {
        const accuracy = calculatePlayerAccuracy([
            makeMove("b"),
            makeMove("b", "best"),
            makeMove("w", "blunder"),
        ])

        expect(accuracy).toEqual({ w: 100, b: 0 })
    })

    it("follows the mover color in a black-first list", () => {
        const accuracy = calculatePlayerAccuracy([
            makeMove("w"),
            makeMove("w", "good"),
            makeMove("b", "best"),
        ])

        expect(accuracy).toEqual({ w: 100, b: 70 })
    })
})
