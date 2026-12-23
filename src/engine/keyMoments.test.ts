import { describe, expect, it } from "vitest"
import type { move } from "./stockfish"
import { findAdjacentKeyMove, getKeyMoveIndices, getOpeningNameFromMoves } from "./keyMoments"

const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function rated(san: string, moveRating: move["moveRating"], comment?: string): move {
    return { fen: FEN, color: "w", san, moveRating, comment }
}

const MOVES: move[] = [
    { fen: FEN, color: "w" },
    rated("e4", "book", "King's Pawn Opening"),
    rated("e5", "best"),
    rated("Nf3", "inaccuracy"),
    rated("Nc6", "good"),
    rated("Bb5", "blunder"),
    rated("a6", "book", "Morphy Defense"),
    rated("Ba4", "great"),
]

describe("key move helpers", () => {
    it("collects only significant ratings", () => {
        expect(getKeyMoveIndices(MOVES)).toEqual([3, 5, 7])
    })

    it("finds adjacent key moves in both directions", () => {
        expect(findAdjacentKeyMove(MOVES, 4, -1)).toBe(3)
        expect(findAdjacentKeyMove(MOVES, 4, 1)).toBe(5)
        expect(findAdjacentKeyMove(MOVES, 3, -1)).toBeNull()
        expect(findAdjacentKeyMove(MOVES, 7, 1)).toBeNull()
    })

    it("returns the deepest opening name from book moves", () => {
        expect(getOpeningNameFromMoves(MOVES)).toBe("Morphy Defense")
        expect(getOpeningNameFromMoves(MOVES.slice(0, 2))).toBe("King's Pawn Opening")
        expect(getOpeningNameFromMoves(MOVES.slice(0, 1))).toBeNull()
    })
})
