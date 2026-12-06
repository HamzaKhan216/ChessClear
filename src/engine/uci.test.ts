import { describe, expect, it } from "vitest"
import { parseUciBestMove, parseUciStaticEval } from "./uci"

describe("parseUciBestMove", () => {
    it("parses a normal move without inferring captures", () => {
        expect(parseUciBestMove("bestmove e2e4")).toEqual({
            movement: [{ col: 4, row: 1 }, { col: 4, row: 3 }],
        })
    })

    it("keeps the promotion suffix", () => {
        expect(parseUciBestMove("bestmove e7e8q")).toEqual({
            movement: [{ col: 4, row: 6 }, { col: 4, row: 7 }],
            promotion: "q",
        })
    })

    it("returns null for a terminal empty search", () => {
        expect(parseUciBestMove("bestmove (none)")).toBeNull()
    })

    it("returns null for unrelated lines", () => {
        expect(parseUciBestMove("info depth 10 score cp 24")).toBeNull()
        expect(parseUciBestMove("")).toBeNull()
    })

    it("finds the bestmove line inside a multi-line payload", () => {
        expect(parseUciBestMove("info depth 12 score cp 30\nbestmove g1f3 ponder e7e5")).toEqual({
            movement: [{ col: 6, row: 0 }, { col: 5, row: 2 }],
        })
    })
})

describe("parseUciStaticEval", () => {
    it("maps centipawn scores", () => {
        expect(parseUciStaticEval("info depth 10 score cp 24 nodes 100")).toEqual(["cp", "24"])
    })

    it("maps mate scores", () => {
        expect(parseUciStaticEval("info depth 10 score mate -3")).toEqual(["mate", "-3"])
    })

    it("takes the last score in a multi-score payload", () => {
        expect(parseUciStaticEval("info depth 1 score cp 50\ninfo depth 2 score cp 12")).toEqual(["cp", "12"])
        expect(parseUciStaticEval("info depth 1 score cp 50\ninfo depth 2 score mate 4")).toEqual(["mate", "4"])
        expect(parseUciStaticEval("info depth 1 score mate 4\ninfo depth 2 score cp -9")).toEqual(["cp", "-9"])
    })

    it("returns null for unrelated lines", () => {
        expect(parseUciStaticEval("info depth 10 nodes 100 pv e2e4")).toBeNull()
    })
})
