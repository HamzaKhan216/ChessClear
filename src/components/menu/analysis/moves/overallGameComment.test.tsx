import { describe, expect, it } from "vitest"
import getOverallGameComment, { getStructuredOverallGameComment } from "./overallGameComment"

const HOSTILE = `</span><img src=x onerror=alert(1)>`

function valuesForRandom(sequence: number[]) {
    let index = 0
    return () => sequence[Math.min(index++, sequence.length - 1)]
}

describe("getStructuredOverallGameComment", () => {
    it("keeps hostile player names as exact player parts", () => {
        const parts = getStructuredOverallGameComment([HOSTILE, "Black"], "1-0", valuesForRandom([0, 0]))

        const playerParts = parts.filter(part => part.type === "player")

        expect([...new Set(playerParts.map(part => part.value))].sort()).toEqual([HOSTILE, "Black"].sort())
        expect(playerParts.every(part => part.value === HOSTILE || part.value === "Black")).toBe(true)
        expect(parts.every(part => part.type === "text" || part.type === "player")).toBe(true)
        expect(parts.filter(part => part.type === "text").every(part => !/<[^>]+>/.test(part.value))).toBe(true)
        expect(parts.some(part => part.value.includes("<span"))).toBe(false)
    })

    it("splits all remaining prose into text parts", () => {
        const parts = getStructuredOverallGameComment(["White", "Black"], "0-1", valuesForRandom([0, 0]))

        expect([...new Set(parts.filter(part => part.type === "player").map(part => part.value))].sort()).toEqual(["Black", "White"])
        expect(parts.filter(part => part.type === "text").map(part => part.value).join("")).toContain("claimed victory")
    })

    it("is deterministic for a supplied random sequence", () => {
        const first = getStructuredOverallGameComment(["White", "Black"], "1/2-1/2", valuesForRandom([0.9, 0.2]))
        const second = getStructuredOverallGameComment(["White", "Black"], "1/2-1/2", valuesForRandom([0.9, 0.2]))

        expect(first).toEqual(second)
        expect([...new Set(first.filter(part => part.type === "player").map(part => part.value))].sort()).toEqual(["Black", "White"])
    })

    it("still exposes the legacy string builder", () => {
        expect(typeof getOverallGameComment(["White", "Black"], "1-0")).toBe("string")
    })
})
