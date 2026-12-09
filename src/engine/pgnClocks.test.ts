import { afterEach, describe, expect, it, vi } from "vitest"
import { fetchClockTimesForPgn, findClockSource, parseClockTimes } from "./pgnClocks"

const CHESS_COM_PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.07"]
[White "itz_hamzakhan"]
[Black "SigmaLigma3310"]
[Result "*"]
[TimeControl "600"]
[Link "https://www.chess.com/game/live/188950939662?username=itz_hamzakhan"]

1. e4 e5 2. Nf3 Nc6 *`

const CHESS_COM_CLOCKED_PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.07"]
[White "itz_hamzakhan"]
[Black "SigmaLigma3310"]
[Result "*"]
[TimeControl "600"]

1. e4 {[%clk 0:09:55.8]} e5 {[%clk 0:09:36.1]} 2. Nf3 {[%clk 0:09:52.1]} Nc6 {[%clk 0:09:32.5]} *`

const LICHESS_PGN = `[Event "rated blitz game"]
[Site "https://lichess.org/GsKfNFHw"]
[GameId "GsKfNFHw"]
[Result "*"]

1. e4 c6 2. f4 *`

const LICHESS_CLOCKED_PGN = `[Event "rated blitz game"]
[Site "https://lichess.org/GsKfNFHw"]
[GameId "GsKfNFHw"]
[Result "*"]

1. e4 { [%clk 0:03:00] } c6 { [%clk 0:03:00] } 2. f4 { [%clk 0:03:01] } *`

function jsonResponse(body: unknown) {
    return { ok: true, json: async () => body, text: async () => JSON.stringify(body) }
}

afterEach(() => {
    vi.unstubAllGlobals()
})

describe("parseClockTimes", () => {
    it("reads Chess.com clock comments", () => {
        expect(parseClockTimes(CHESS_COM_CLOCKED_PGN)).toEqual([595, 576, 592, 572])
    })

    it("reads spaced Lichess clock comments", () => {
        expect(parseClockTimes(LICHESS_CLOCKED_PGN)).toEqual([180, 180, 181])
    })

    it("returns an empty array when a PGN has no clock comments", () => {
        expect(parseClockTimes(CHESS_COM_PGN)).toEqual([])
    })
})

describe("findClockSource", () => {
    it("finds a Chess.com game from the Link header", () => {
        expect(findClockSource(CHESS_COM_PGN)).toEqual({
            platform: "chesscom",
            gameId: "188950939662",
            username: "itz_hamzakhan",
            year: "2026",
            month: "12",
        })
    })

    it("finds a Lichess game from the GameId header", () => {
        expect(findClockSource(LICHESS_PGN)).toEqual({ platform: "lichess", gameId: "GsKfNFHw" })
    })

    it("returns null when the PGN has no game link", () => {
        expect(findClockSource("1. e4 e5 *")).toBeNull()
    })
})

describe("fetchClockTimesForPgn", () => {
    it("recovers clocks from the original Chess.com game", async () => {
        const fetchMock = vi.fn(async () => jsonResponse({
            games: [{ url: "https://www.chess.com/game/live/188950939662", pgn: CHESS_COM_CLOCKED_PGN }],
        }))
        vi.stubGlobal("fetch", fetchMock)

        await expect(fetchClockTimesForPgn(CHESS_COM_PGN)).resolves.toEqual([595, 576, 592, 572])
        expect(fetchMock).toHaveBeenCalledWith(
            "https://api.chess.com/pub/player/itz_hamzakhan/games/2026/12",
            { signal: undefined },
        )
    })

    it("recovers clocks from the Lichess export endpoint", async () => {
        const fetchMock = vi.fn(async () => ({ ok: true, text: async () => LICHESS_CLOCKED_PGN }))
        vi.stubGlobal("fetch", fetchMock)

        await expect(fetchClockTimesForPgn(LICHESS_PGN)).resolves.toEqual([180, 180, 181])
        expect(fetchMock).toHaveBeenCalledWith(
            "https://lichess.org/game/export/GsKfNFHw?clocks=true",
            { headers: { Accept: "application/x-chess-pgn" }, signal: undefined },
        )
    })

    it("does not fetch when the PGN already has clocks", async () => {
        const fetchMock = vi.fn()
        vi.stubGlobal("fetch", fetchMock)

        await expect(fetchClockTimesForPgn(CHESS_COM_CLOCKED_PGN)).resolves.toBeNull()
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it("rejects clocks when the fetched game has a different mainline", async () => {
        const fetchMock = vi.fn(async () => jsonResponse({
            games: [{ url: "https://www.chess.com/game/live/188950939662", pgn: `[Result "*"]\n\n1. d4 {[%clk 0:09:55.8]} d5 {[%clk 0:09:36.1]} 2. Nf3 {[%clk 0:09:52.1]} Nc6 {[%clk 0:09:32.5]} *` }],
        }))
        vi.stubGlobal("fetch", fetchMock)

        await expect(fetchClockTimesForPgn(CHESS_COM_PGN)).resolves.toBeNull()
    })

    it("returns null when the fetch fails", async () => {
        vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down") }))

        await expect(fetchClockTimesForPgn(CHESS_COM_PGN)).resolves.toBeNull()
    })
})
