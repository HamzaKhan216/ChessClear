import { describe, expect, it } from "vitest"
import { normalizeOpeningFen, createOpeningLookup, getOpeningName, createOpeningCatalogLoader } from "./openingLookup"

describe("normalizeOpeningFen", () => {
    it("returns four-field key for valid FEN", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe(
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -"
        )
    })

    it("rejects wrong field count", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0")).toBeNull()
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1 extra")).toBeNull()
    })

    it("rejects wrong rank count", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1")).toBeNull()
    })

    it("rejects invalid placement chars", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNRX w KQkq - 0 1")).toBeNull()
    })

    it("rejects invalid side to move", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1")).toBeNull()
    })

    it("rejects invalid castling", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w X - 0 1")).toBeNull()
    })

    it("rejects invalid en passant", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq z9 0 1")).toBeNull()
    })

    it("rejects negative halfmove", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - -1 1")).toBeNull()
    })

    it("rejects zero or negative fullmove", () => {
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 0")).toBeNull()
        expect(normalizeOpeningFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 -1")).toBeNull()
    })
})

describe("createOpeningLookup", () => {
    const fixtures: Record<string, string> = {
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1": "Starting Position",
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": "After 1.e4",
        "rnbqkbnr/pppppppp/8/8/3P4/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1": "After 1.d4",
    }

    it("exact lookup returns each original name", () => {
        const lookup = createOpeningLookup(fixtures)
        expect(lookup.exact.get("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe("Starting Position")
        expect(lookup.exact.get("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1")).toBe("After 1.e4")
    })

    it("normalized lookup returns null for ambiguous key (different placement, same first 4 fields)", () => {
        const ambiguous: Record<string, string> = {
            "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": "After 1.e4",
            "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 1 2": "Different game, same position",
        }
        const lookup = createOpeningLookup(ambiguous)
        const normKey = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3"
        expect(lookup.normalized.get(normKey)).toBeNull()
    })

    it("normalized lookup returns null for ambiguous key with different halfmove/fullmove", () => {
        const fixtures2: Record<string, string> = {
            "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": "After 1.e4",
            "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 5 2": "After 1.e4 later",
        }
        const lookup2 = createOpeningLookup(fixtures2)
        const normKey = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3"
        expect(lookup2.normalized.get(normKey)).toBeNull()
    })

    it("normalized lookup returns name for unique key", () => {
        const uniq: Record<string, string> = {
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1": "Only One",
        }
        const lookup = createOpeningLookup(uniq)
        expect(lookup.normalized.get("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -")).toBe("Only One")
    })
})

describe("getOpeningName", () => {
    const fixtures: Record<string, string> = {
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1": "Starting Position",
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": "After 1.e4",
        "rnbqkbnr/pppppppp/8/8/3P4/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1": "After 1.d4",
    }
    const lookup = createOpeningLookup(fixtures)

    it("exact match wins", () => {
        expect(getOpeningName(lookup, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe("Starting Position")
    })

    it("ambiguous normalized returns undefined", () => {
        expect(getOpeningName(lookup, "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1")).toBeUndefined()
    })

    it("malformed FEN returns undefined", () => {
        expect(getOpeningName(lookup, "not a fen")).toBeUndefined()
    })
})

describe("createOpeningCatalogLoader", () => {
    it("calls load at most once and shares promise", async () => {
        let callCount = 0
        const loader = createOpeningCatalogLoader(async () => {
            callCount++
            return { "fen1": "name1" }
        })

        const [a, b] = await Promise.all([loader(), loader()])
        expect(callCount).toBe(1)
        expect(a).toBe(b)
    })

    it("returns empty lookup on load failure", async () => {
        const loader = createOpeningCatalogLoader(async () => { throw new Error("fail") })
        const lookup = await loader()
        expect(lookup.exact.size).toBe(0)
        expect(lookup.normalized.size).toBe(0)
    })
})