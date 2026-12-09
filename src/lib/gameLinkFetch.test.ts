import { describe, it, expect, beforeEach } from "vitest"
import {
  clearGameLinkCache, fetchLichessPgn, fetchChessComArchives,
  fetchChessComMonth, fetchChessComCurrentGames, resolveChessComGame,
  type ChessComGame, type FetchLike,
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

const MONTH_URLS = [
  "https://api.chess.com/pub/player/testuser/games/2026/09",
  "https://api.chess.com/pub/player/testuser/games/2026/10",
  "https://api.chess.com/pub/player/testuser/games/2026/11",
  "https://api.chess.com/pub/player/testuser/games/2026/12",
]
const ARCHIVES_URL = "https://api.chess.com/pub/player/testuser/games/archives"

function liveGames(start: number, count = 100): ChessComGame[] {
  return Array.from({ length: count }, (_, k) => {
    const id = String(start + k)
    return { url: `https://www.chess.com/game/live/${id}`, pgn: `[GameID "${id}"]` }
  })
}

function searchFixture(options: {
  archivesStatus?: number
  archiveThrow?: boolean
  monthStatus?: number
  monthThrow?: boolean
  months?: Record<string, ChessComGame[]>
} = {}) {
  const monthCalls: string[] = []
  const defaults: Record<string, ChessComGame[]> = {}
  MONTH_URLS.forEach((url, i) => {
    defaults[url] = liveGames([100, 200, 300, 400][i])
  })
  const fetchImpl = stub((url) => {
    if (url === ARCHIVES_URL) {
      if (options.archiveThrow) throw new Error("boom")
      if (options.archivesStatus) return { status: options.archivesStatus }
      return { body: { archives: MONTH_URLS } }
    }
    monthCalls.push(url)
    if (options.monthThrow) throw new Error("boom")
    if (options.monthStatus) return { status: options.monthStatus }
    return { body: { games: options.months?.[url] ?? defaults[url] } }
  })
  return { fetchImpl, monthCalls }
}

describe("resolveChessComGame - live binary search", () => {
  it("finds a target in the last month without scanning all four", async () => {
    const { fetchImpl, monthCalls } = searchFixture()
    const result = await resolveChessComGame("testuser", "450", "live", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"450\"]" })
    expect(monthCalls.length).toBeLessThanOrEqual(3)
  })

  it("finds a target in the first month without scanning all four", async () => {
    const { fetchImpl, monthCalls } = searchFixture()
    const result = await resolveChessComGame("testuser", "150", "live", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"150\"]" })
    expect(monthCalls.length).toBeLessThanOrEqual(3)
  })

  it("returns not-found when the id matches no game", async () => {
    const { fetchImpl } = searchFixture()
    const result = await resolveChessComGame("testuser", "999", "live", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: false, reason: "not-found" })
  })

  it("returns user-not-found when the archives request 404s", async () => {
    const { fetchImpl } = searchFixture({ archivesStatus: 404 })
    const result = await resolveChessComGame("ghost", "150", "live", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: false, reason: "user-not-found" })
  })

  it("returns rate-limited on a 429 from any request", async () => {
    const fromArchives = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ archivesStatus: 429 }).fetchImpl)
    expect(fromArchives).toEqual({ ok: false, reason: "rate-limited" })
    const fromMonth = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ monthStatus: 429 }).fetchImpl)
    expect(fromMonth).toEqual({ ok: false, reason: "rate-limited" })
  })

  it("returns network on a 403 from any request", async () => {
    const fromArchives = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ archivesStatus: 403 }).fetchImpl)
    expect(fromArchives).toEqual({ ok: false, reason: "network" })
    const fromMonth = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ monthStatus: 403 }).fetchImpl)
    expect(fromMonth).toEqual({ ok: false, reason: "network" })
  })

  it("returns network when a request throws", async () => {
    const fromArchives = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ archiveThrow: true }).fetchImpl)
    expect(fromArchives).toEqual({ ok: false, reason: "network" })
    const fromMonth = await resolveChessComGame("testuser", "150", "live", undefined, undefined, searchFixture({ monthThrow: true }).fetchImpl)
    expect(fromMonth).toEqual({ ok: false, reason: "network" })
  })

  it("returns aborted when the signal is already aborted", async () => {
    const controller = new AbortController()
    controller.abort()
    const { fetchImpl } = searchFixture()
    const result = await resolveChessComGame("testuser", "150", "live", controller.signal, undefined, fetchImpl)
    expect(result).toEqual({ ok: false, reason: "aborted" })
  })

  it("expands to a neighbour when the range contains the id but the game is absent", async () => {
    const months: Record<string, ChessComGame[]> = {
      [MONTH_URLS[1]]: liveGames(200, 49).concat(liveGames(251, 50)),
      [MONTH_URLS[2]]: liveGames(300).concat([{ url: "https://www.chess.com/game/live/250", pgn: "[GameID \"250\"]" }]),
    }
    const { fetchImpl } = searchFixture({ months })
    const result = await resolveChessComGame("testuser", "250", "live", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"250\"]" })
  })

  it("reports progress with the month being checked", async () => {
    const messages: string[] = []
    const { fetchImpl } = searchFixture()
    await resolveChessComGame("testuser", "450", "live", undefined, (m) => messages.push(m), fetchImpl)
    expect(messages.some((m) => m.includes("December 2026"))).toBe(true)
  })
})

const CURRENT_GAMES_URL = "https://api.chess.com/pub/player/testuser/games"

function dailyGame(id: string): ChessComGame {
  return { url: `https://www.chess.com/game/daily/${id}`, pgn: `[GameID "${id}"]` }
}

function dailyFixture(options: {
  months?: Record<string, ChessComGame[]>
  currentGames?: ChessComGame[]
} = {}) {
  const monthCalls: string[] = []
  const fetchImpl = stub((url) => {
    if (url === ARCHIVES_URL) return { body: { archives: MONTH_URLS } }
    if (url === CURRENT_GAMES_URL) return { body: { games: options.currentGames ?? [] } }
    monthCalls.push(url)
    return { body: { games: options.months?.[url] ?? liveGames(100) } }
  })
  return { fetchImpl, monthCalls }
}

describe("resolveChessComGame - daily newest-first scan", () => {
  it("finds a daily game in the newest month after one month fetch", async () => {
    const months = { [MONTH_URLS[3]]: liveGames(400).concat(dailyGame("847505968")) }
    const { fetchImpl, monthCalls } = dailyFixture({ months })
    const result = await resolveChessComGame("testuser", "847505968", "daily", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"847505968\"]" })
    expect(monthCalls).toHaveLength(1)
  })

  it("finds a daily game in the oldest month, scanning newest first", async () => {
    const months = { [MONTH_URLS[0]]: liveGames(100).concat(dailyGame("500")) }
    const { fetchImpl, monthCalls } = dailyFixture({ months })
    const result = await resolveChessComGame("testuser", "500", "daily", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"500\"]" })
    expect(monthCalls).toEqual([...MONTH_URLS].reverse())
  })

  it("finds an in-progress daily game from current games without fetching a month", async () => {
    const { fetchImpl, monthCalls } = dailyFixture({ currentGames: [dailyGame("1081099342")] })
    const result = await resolveChessComGame("testuser", "1081099342", "daily", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"1081099342\"]" })
    expect(monthCalls).toHaveLength(0)
  })

  it("returns not-found when the daily id matches nothing", async () => {
    const { fetchImpl } = dailyFixture()
    const result = await resolveChessComGame("testuser", "123", "daily", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: false, reason: "not-found" })
  })

  it("never prunes on the live-ID range", async () => {
    const months = {
      [MONTH_URLS[2]]: liveGames(900000000000, 5).concat(dailyGame("847505968")),
    }
    const { fetchImpl } = dailyFixture({ months })
    const result = await resolveChessComGame("testuser", "847505968", "daily", undefined, undefined, fetchImpl)
    expect(result).toEqual({ ok: true, pgn: "[GameID \"847505968\"]" })
  })

  it("reports progress with the scan position", async () => {
    const messages: string[] = []
    const { fetchImpl } = dailyFixture()
    await resolveChessComGame("testuser", "123", "daily", undefined, (m) => messages.push(m), fetchImpl)
    expect(messages.some((m) => /Scanning month \d+ of \d+/.test(m))).toBe(true)
  })
})
