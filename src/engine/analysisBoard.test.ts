import { describe, expect, it } from "vitest"
import { buildPgn, getBestMoveInput, getDisplayedFen } from "./analysisBoard"
import { formatSquare, type move } from "./stockfish"

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
const PROMOTION_FEN = "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"

describe("getBestMoveInput", () => {
    it("converts engine squares into a legal move input", () => {
        const bestMove = [formatSquare("e2"), formatSquare("e4")]

        expect(getBestMoveInput(START_FEN, bestMove, "e4")).toEqual({ from: "e2", to: "e4" })
    })

    it("returns null when the engine move is missing or illegal", () => {
        expect(getBestMoveInput(START_FEN, undefined)).toBeNull()
        expect(getBestMoveInput(START_FEN, [formatSquare("e2")])).toBeNull()
        expect(getBestMoveInput(START_FEN, [formatSquare("e2"), formatSquare("e5")], "e5")).toBeNull()
    })

    it("returns null for an invalid position", () => {
        expect(getBestMoveInput("not a fen", [formatSquare("e2"), formatSquare("e4")])).toBeNull()
    })

    it("parses promotion pieces from SAN", () => {
        const bestMove = [formatSquare("a7"), formatSquare("a8")]

        expect(getBestMoveInput(PROMOTION_FEN, bestMove, "a8=Q+")).toEqual({ from: "a7", to: "a8", promotion: "q" })
        expect(getBestMoveInput(PROMOTION_FEN, bestMove, "a8=N")).toEqual({ from: "a7", to: "a8", promotion: "n" })
    })

    it("falls back to a legal promotion when SAN is unavailable", () => {
        const result = getBestMoveInput(PROMOTION_FEN, [formatSquare("a7"), formatSquare("a8")])

        expect(result).toMatchObject({ from: "a7", to: "a8" })
        expect(["q", "r", "b", "n"]).toContain(result?.promotion)
    })
})

describe("getDisplayedFen", () => {
    const GAME: move[] = [
        { fen: START_FEN, color: "w" },
        { fen: "after-e4", color: "b", san: "e4" },
        { fen: "after-e5", color: "w", san: "e5" },
    ]

    it("uses the active variation move in analysis mode", () => {
        expect(getDisplayedFen(GAME.slice(0, 2), GAME, 1, false)).toBe("after-e4")
        expect(getDisplayedFen([], GAME, 0, false)).toBe(START_FEN)
    })

    it("uses the move number in play bots mode", () => {
        expect(getDisplayedFen(GAME, GAME, 2, true)).toBe("after-e5")
        expect(getDisplayedFen([], GAME, 5, true)).toBe(START_FEN)
    })
})

describe("buildPgn", () => {
    it("builds a complete PGN with headers and movetext", () => {
        const moves: move[] = [
            { fen: START_FEN, color: "w" },
            { fen: START_FEN, color: "b", san: "e4", movement: [formatSquare("e2"), formatSquare("e4")] },
            { fen: START_FEN, color: "w", san: "e5", movement: [formatSquare("e7"), formatSquare("e5")] },
            { fen: START_FEN, color: "b", san: "Nf3" },
        ]

        const pgn = buildPgn(moves, { White: "Alice", Black: "Bob", Result: "1-0" })

        expect(pgn).toBe('[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 1-0')
    })

    it("derives SAN from movement squares when SAN is missing", () => {
        const moves: move[] = [
            { fen: START_FEN, color: "w" },
            { fen: START_FEN, color: "b", movement: [formatSquare("e2"), formatSquare("e4")] },
        ]

        expect(buildPgn(moves)).toBe("1. e4 *")
    })

    it("adds setup headers for non-standard starting positions and handles black to move", () => {
        const customFen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1"
        const moves: move[] = [
            { fen: customFen, color: "w" },
            { fen: customFen, color: "b", san: "Nf3" },
        ]

        const pgn = buildPgn(moves)

        expect(pgn).toContain('[SetUp "1"]')
        expect(pgn).toContain(`[FEN "${customFen}"]`)
        expect(pgn.endsWith("1. Nf3 *")).toBe(true)
    })

    it("formats black-first movetext and stops at an illegal move", () => {
        const blackToMoveFen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
        const moves: move[] = [
            { fen: blackToMoveFen, color: "b" },
            { fen: blackToMoveFen, color: "w", san: "e5" },
            { fen: blackToMoveFen, color: "w", san: "Nf3" },
            { fen: blackToMoveFen, color: "w", san: "not-a-move" },
        ]

        const pgn = buildPgn(moves)

        expect(pgn.endsWith("1... e5 2. Nf3 *")).toBe(true)
    })
})
