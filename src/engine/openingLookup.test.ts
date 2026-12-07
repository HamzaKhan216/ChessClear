import { describe, expect, it, vi } from "vitest"
import {
    createOpeningCatalogLoader,
    createOpeningLookup,
    getOpeningName,
    normalizeOpeningFen,
} from "./openingLookup"

const FEN_A = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
const FEN_B = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 2 5"
const FEN_C = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
const FEN_C_LATER = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 4 9"

describe("normalizeOpeningFen", () => {
    it("trims the input and returns the first four fields", () => {
        expect(normalizeOpeningFen(`  ${FEN_A}  `)).toBe(
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -",
        )
        expect(normalizeOpeningFen("8/8/8/8/8/8/8/8 b - e3 0 1")).toBe("8/8/8/8/8/8/8/8 b - e3")
    })

    it.each([
        ["empty input", ""],
        ["five fields", "8/8/8/8/8/8/8/8 w - - 0"],
        ["seven fields", "8/8/8/8/8/8/8/8 w - - 0 1 2"],
        ["seven ranks", "8/8/8/8/8/8/8 w - - 0 1"],
        ["nine ranks", "8/8/8/8/8/8/8/8/8 w - - 0 1"],
        ["a zero digit in placement", "8/8/8/8/8/8/8/0 w - - 0 1"],
        ["an unknown placement character", "8/8/8/8/8/8/8/x7 w - - 0 1"],
        ["an invalid side to move", "8/8/8/8/8/8/8/8 x - - 0 1"],
        ["a duplicated castling right", "8/8/8/8/8/8/8/8 w KK - 0 1"],
        ["an unknown castling right", "8/8/8/8/8/8/8/8 w Kx - 0 1"],
        ["an out-of-board en passant square", "8/8/8/8/8/8/8/8 w - e9 0 1"],
        ["a malformed en passant square", "8/8/8/8/8/8/8/8 w - e 0 1"],
        ["a negative halfmove clock", "8/8/8/8/8/8/8/8 w - - -1 1"],
        ["a fractional halfmove clock", "8/8/8/8/8/8/8/8 w - - 1.5 1"],
        ["a non-numeric halfmove clock", "8/8/8/8/8/8/8/8 w - - a 1"],
        ["a zero fullmove number", "8/8/8/8/8/8/8/8 w - - 0 0"],
        ["a negative fullmove number", "8/8/8/8/8/8/8/8 w - - 0 -2"],
        ["a non-numeric fullmove number", "8/8/8/8/8/8/8/8 w - - 0 x"],
    ])("rejects %s", (_label, fen) => {
        expect(normalizeOpeningFen(fen)).toBeNull()
    })
})

describe("createOpeningLookup", () => {
    const lookup = createOpeningLookup({
        [FEN_A]: "King's Pawn Opening",
        [FEN_B]: "King's Pawn: Variation Two",
        [FEN_C]: "King's Pawn Game",
    })

    it("returns each exact full-FEN name", () => {
        expect(getOpeningName(lookup, FEN_A)).toBe("King's Pawn Opening")
        expect(getOpeningName(lookup, FEN_B)).toBe("King's Pawn: Variation Two")
    })

    it("returns a unique normalized name when only the counters differ", () => {
        expect(getOpeningName(lookup, FEN_C_LATER)).toBe("King's Pawn Game")
    })

    it("does not label a normalized position with multiple distinct names", () => {
        expect(getOpeningName(lookup, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 7 9")).toBeUndefined()
    })

    it("returns undefined for an unknown position or a malformed FEN", () => {
        expect(getOpeningName(lookup, "not a fen")).toBeUndefined()
        expect(getOpeningName(lookup, "8/8/8/8/8/8/8/8 b - - 0 1")).toBeUndefined()
    })
})

describe("createOpeningCatalogLoader", () => {
    it("calls the loader once and shares the same promise", async () => {
        const load = vi.fn(async () => ({ [FEN_C]: "King's Pawn Game" }))
        const getCatalog = createOpeningCatalogLoader(load)

        const [first, second] = await Promise.all([getCatalog(), getCatalog()])

        expect(load).toHaveBeenCalledTimes(1)
        expect(first).toBe(second)
        expect(getOpeningName(first, FEN_C)).toBe("King's Pawn Game")
    })

    it("does not reload for sequential consumers", async () => {
        const load = vi.fn(async () => ({ [FEN_C]: "King's Pawn Game" }))
        const getCatalog = createOpeningCatalogLoader(load)

        await getCatalog()
        await getCatalog()

        expect(load).toHaveBeenCalledTimes(1)
    })

    it("resolves to an empty lookup when loading fails", async () => {
        const load = vi.fn(async () => {
            throw new Error("network down")
        })

        const lookup = await createOpeningCatalogLoader(load)()

        expect(lookup.exact.size).toBe(0)
        expect(lookup.normalized.size).toBe(0)
        expect(getOpeningName(lookup, FEN_C)).toBeUndefined()
    })
})
