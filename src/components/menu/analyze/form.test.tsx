import { describe, it, expect } from "vitest"
import { FORMATS, isLinkFormat } from "./form"

describe("FORMATS", () => {
  it("appends Game Link at index 4 so saved format indices do not shift", () => {
    expect(FORMATS.map(f => f[0])).toEqual(["Chess.com", "Lichess.org", "PGN", "FEN", "Game Link"])
  })

  it("marks Game Link as the link kind", () => {
    expect(FORMATS[4][2]).toBe("link")
    expect(isLinkFormat(4)).toBe(true)
    expect(isLinkFormat(2)).toBe(false)
  })
})
