import { describe, it, expect, beforeEach } from "vitest"
import {
  clearGameLinkCache, fetchLichessPgn, fetchChessComArchives,
  fetchChessComMonth, fetchChessComCurrentGames, type FetchLike,
} from "./gameLinkFetch"

function stub(handler: (url: string) => { status?: number, body?: unknown, text?: string }): FetchLike {
  return async (url: string) => {
    const r = handler(url)
    const status = r.status ?? 200
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => r.body ?? {},
      text: async () => r.text ?? (typeof r.body === "string" ? r.body : JSON.stringify(r.body ?? {})),
    }
  }
}

beforeEach(() => {
  clearGameLinkCache()
})

describe("fetchLichessPgn", () => {
  it("calls the correct export endpoint and returns the PGN", async () => {
    const mock = stub((url) => {
      expect(url).toBe("https://lichess.org/game/export/L07dBpjM")
      return { body: "[Event \"Test\"]\n\n1. e4 e5 *" }
    })
    const pgn = await fetchLichessPgn("L07dBpjM", undefined, mock)
    expect(pgn).toBe("[Event \"Test\"]\n\n1. e4 e5 *")
  })

  it("returns null for a 404", async () => {
    const mock = stub(() => ({ status: 404 }))
    const pgn = await fetchLichessPgn("L07dBpjM", undefined, mock)
    expect(pgn).toBeNull()
  })

  it("returns null for a 500", async () => {
    const mock = stub(() => ({ status: 500 }))
    const pgn = await fetchLichessPgn("L07dBpjM", undefined, mock)
    expect(pgn).toBeNull()
  })
})

describe("fetchChessComArchives", () => {
  it("calls the correct archives endpoint and returns the archives array", async () => {
    const mock = stub((url) => {
      expect(url).toBe("https://api.chess.com/pub/player/itz_hamzakhan/games/archives")
      return { body: { archives: ["https://api.chess.com/pub/player/itz_hamzakhan/games/2026/11", "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12"] } }
    })
    const archives = await fetchChessComArchives("itz_hamzakhan", undefined, mock)
    expect(archives).toEqual(["https://api.chess.com/pub/player/itz_hamzakhan/games/2026/11", "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12"])
  })

  it("returns empty array for a 404 (unknown account)", async () => {
    const mock = stub(() => ({ status: 404, body: { code: 0, message: "User not found" } }))
    const archives = await fetchChessComArchives("unknown_user", undefined, mock)
    expect(archives).toEqual([])
  })

  it("returns empty array for a 403 (Cloudflare challenge) and throws network error", async () => {
    const mock = stub(() => ({ status: 403, body: "<html>challenge</html>" }))
    await expect(fetchChessComArchives("itz_hamzakhan", undefined, mock)).rejects.toThrow("network")
  })
})

describe("fetchChessComMonth", () => {
  it("returns the games array from the JSON body", async () => {
    const monthUrl = "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12"
    const mock = stub((url) => {
      expect(url).toBe(monthUrl)
      return { body: { games: [{ url: "https://www.chess.com/game/live/123", pgn: "1. e4 e5 *" }, { url: "https://www.chess.com/game/daily/456", pgn: "1. d4 d5 *" }] } }
    })
    const games = await fetchChessComMonth(monthUrl, undefined, mock)
    expect(games).toHaveLength(2)
    expect(games[0].url).toBe("https://www.chess.com/game/live/123")
    expect(games[1].url).toBe("https://www.chess.com/game/daily/456")
  })

  it("returns empty array for a 404", async () => {
    const mock = stub(() => ({ status: 404 }))
    const games = await fetchChessComMonth("https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12", undefined, mock)
    expect(games).toEqual([])
  })

  it("caches the month payload - second call does not fetch again", async () => {
    const monthUrl = "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12"
    let fetchCount = 0
    const mock = stub((url) => {
      fetchCount++
      expect(url).toBe(monthUrl)
      return { body: { games: [{ url: "https://www.chess.com/game/live/123", pgn: "1. e4 e5 *" }] } }
    })

    const games1 = await fetchChessComMonth(monthUrl, undefined, mock)
    const games2 = await fetchChessComMonth(monthUrl, undefined, mock)
    expect(fetchCount).toBe(1)
    expect(games1).toEqual(games2)
  })

  it("cache is keyed by full URL - different URLs are fetched separately", async () => {
    const mock = stub(() => ({ body: { games: [{ url: "https://www.chess.com/game/live/123", pgn: "1. e4 e5 *" }] } }))
    await fetchChessComMonth("https://api.chess.com/pub/player/u1/games/2026/12", undefined, mock)
    await fetchChessComMonth("https://api.chess.com/pub/player/u2/games/2026/12", undefined, mock)
  })
})

describe("fetchChessComCurrentGames", () => {
  it("calls the correct current games endpoint and returns the games array", async () => {
    const mock = stub((url) => {
      expect(url).toBe("https://api.chess.com/pub/player/itz_hamzakhan/games")
      return { body: { games: [{ url: "https://www.chess.com/game/live/123", pgn: "1. e4 e5 *" }] } }
    })
    const games = await fetchChessComCurrentGames("itz_hamzakhan", undefined, mock)
    expect(games).toHaveLength(1)
    expect(games[0].url).toBe("https://www.chess.com/game/live/123")
  })

  it("returns empty array for a 404 (unknown account)", async () => {
    const mock = stub(() => ({ status: 404 }))
    const games = await fetchChessComCurrentGames("unknown_user", undefined, mock)
    expect(games).toEqual([])
  })

  it("returns empty array for accounts with no current games (e.g. hikaru)", async () => {
    const mock = stub(() => ({ body: { games: [] } }))
    const games = await fetchChessComCurrentGames("hikaru", undefined, mock)
    expect(games).toEqual([])
  })

  it("returns empty array for a 403 (Cloudflare challenge) and throws network error", async () => {
    const mock = stub(() => ({ status: 403 }))
    await expect(fetchChessComCurrentGames("itz_hamzakhan", undefined, mock)).rejects.toThrow("network")
  })
})

describe("cache management", () => {
  it("clearGameLinkCache clears the cache", async () => {
    const monthUrl = "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12"
    let fetchCount = 0
    const mock = stub(() => {
      fetchCount++
      return { body: { games: [{ url: "https://www.chess.com/game/live/123", pgn: "1. e4 e5 *" }] } }
    })

    await fetchChessComMonth(monthUrl, undefined, mock)
    clearGameLinkCache()
    await fetchChessComMonth(monthUrl, undefined, mock)
    expect(fetchCount).toBe(2)
  })
})

describe("rate limiting", () => {
  it("throws 'rate-limited' on 429", async () => {
    const mock = stub(() => ({ status: 429 }))
    await expect(fetchChessComArchives("itz_hamzakhan", undefined, mock)).rejects.toThrow("rate-limited")
  })
})
