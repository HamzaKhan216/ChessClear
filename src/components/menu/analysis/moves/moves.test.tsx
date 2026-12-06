import { describe, expect, it } from "vitest"
import { getRating } from "./moves"
import type { moveRating } from "@/engine/stockfish"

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
