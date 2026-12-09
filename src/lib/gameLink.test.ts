import { describe, it, expect } from "vitest"
import { parseGameLink, isChessComGameId, isLichessGameId, type ParsedLink } from "./gameLink"

describe("parseGameLink", () => {
  it("parses the motivating Chess.com live link", () => {
    expect(parseGameLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan&move=0")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: "itz_hamzakhan",
    } as ParsedLink)
  })

  it("parses a Chess.com live link without a username", () => {
    expect(parseGameLink("https://www.chess.com/game/live/188843389674")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    } as ParsedLink)
  })

  it("keeps the username exactly as typed", () => {
    const result = parseGameLink("https://www.chess.com/game/live/188843389674?username=STRONG_notSMART")
    expect(result && result.platform === "chesscom" ? result.username : undefined).toBe("STRONG_notSMART")
  })

  it("parses a Chess.com daily link", () => {
    expect(parseGameLink("https://www.chess.com/game/daily/847505968?username=itz_hamzakhan")).toEqual({
      platform: "chesscom", gameId: "847505968", gameType: "daily", username: "itz_hamzakhan",
    } as ParsedLink)
  })

  it("parses a Chess.com link without the www prefix and with a trailing slash and fragment", () => {
    expect(parseGameLink("https://chess.com/game/live/188843389674/#12")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    } as ParsedLink)
  })

  it("parses a scheme-less Chess.com host", () => {
    expect(parseGameLink("chess.com/game/live/188843389674?username=itz_hamzakhan")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: "itz_hamzakhan",
    } as ParsedLink)
  })

  it("parses a Lichess link", () => {
    expect(parseGameLink("https://lichess.org/L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" } as ParsedLink)
  })

  it("parses a Lichess link with a side suffix and a ply query", () => {
    expect(parseGameLink("https://lichess.org/L07dBpjM/black?ply=12")).toEqual({ platform: "lichess", gameId: "L07dBpjM" } as ParsedLink)
  })

  it("parses a scheme-less Lichess host", () => {
    expect(parseGameLink("lichess.org/L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" } as ParsedLink)
  })

  it("parses a bare Chess.com id as live", () => {
    expect(parseGameLink("188843389674")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    } as ParsedLink)
  })

  it("parses a bare Lichess id", () => {
    expect(parseGameLink("L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" } as ParsedLink)
  })

  it.each([
    ["", "empty input"],
    ["   ", "whitespace only"],
    ["not a link", "free text"],
    ["https://www.chess.com/game/live/abc", "non-numeric Chess.com id"],
    ["https://www.chess.com/game/live/1234567", "too-short Chess.com id"],
    ["https://www.chess.com/member/itz_hamzakhan", "a profile URL"],
    ["https://example.com/game/live/188843389674", "an unrelated host"],
    ["https://lichess.org/short", "too-short Lichess id"],
    ["https://lichess.org/training", "a Lichess non-game path"],
  ])("returns null for %j (%s)", (input) => {
    expect(parseGameLink(input)).toBeNull()
  })
})

describe("isChessComGameId", () => {
  it("accepts 8 to 13 digits", () => {
    expect(isChessComGameId("847505968")).toBe(true)
    expect(isChessComGameId("188843389674")).toBe(true)
  })
  it("rejects non-digits and wrong lengths", () => {
    expect(isChessComGameId("1234567")).toBe(false)
    expect(isChessComGameId("12345678901234")).toBe(false)
    expect(isChessComGameId("L07dBpjM")).toBe(false)
  })
})

describe("isLichessGameId", () => {
  it("accepts 8 to 12 alphanumeric characters", () => {
    expect(isLichessGameId("L07dBpjM")).toBe(true)
  })
  it("rejects wrong lengths and non-alphanumerics", () => {
    expect(isLichessGameId("short")).toBe(false)
    expect(isLichessGameId("--------")).toBe(false)
  })
})
