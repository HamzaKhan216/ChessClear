import { Chess } from "chess.js"

const CLOCK_REGEX = /\{\s*\[%clk\s+(\d+):(\d{2}):(\d{2})(?:\.\d+)?\]\s*\}/g

export function parseClockTimes(rawPgn: string): number[] {
    const times: number[] = []

    for (const match of rawPgn.matchAll(CLOCK_REGEX)) {
        const hours = parseInt(match[1], 10)
        const minutes = parseInt(match[2], 10)
        const seconds = parseInt(match[3], 10)
        times.push(hours * 3600 + minutes * 60 + seconds)
    }

    return times
}

type ClockSource =
    | { platform: "chesscom"; gameId: string; username?: string; year: string; month: string }
    | { platform: "lichess"; gameId: string }

function getHeader(pgn: string, name: string): string | undefined {
    const match = pgn.match(new RegExp(`^\\[${name} "([^"]*)"\\]`, "m"))
    return match?.[1]
}

function getChessComUsername(link: string): string | undefined {
    try {
        return new URL(link).searchParams.get("username") ?? undefined
    } catch {
        return undefined
    }
}

export function findClockSource(pgn: string): ClockSource | null {
    const link = getHeader(pgn, "Link") ?? getHeader(pgn, "Site")
    if (!link) return null

    const chessComGame = link.match(/chess\.com\/game\/(?:live|daily)\/(\d+)/i)
    if (chessComGame) {
        const date = getHeader(pgn, "UTCDate") ?? getHeader(pgn, "EndDate") ?? getHeader(pgn, "Date")
        const dateParts = date?.match(/^(\d{4})[.\-/](\d{1,2})[.\-/]\d{1,2}/)
        if (!dateParts) return null

        return {
            platform: "chesscom",
            gameId: chessComGame[1],
            username: getChessComUsername(link),
            year: dateParts[1],
            month: dateParts[2].padStart(2, "0"),
        }
    }

    const lichessGame = getHeader(pgn, "GameId") ?? link.match(/lichess\.org\/(?:game\/)?([a-zA-Z0-9]{8,12})/i)?.[1]
    if (lichessGame) return { platform: "lichess", gameId: lichessGame }

    return null
}

function sameMainline(first: string, second: string): boolean {
    try {
        const firstGame = new Chess()
        firstGame.loadPgn(first)
        const secondGame = new Chess()
        secondGame.loadPgn(second)
        return firstGame.history().join(" ") === secondGame.history().join(" ")
    } catch {
        return false
    }
}

async function fetchChessComPgn(pgn: string, source: Extract<ClockSource, { platform: "chesscom" }>, signal?: AbortSignal): Promise<string | null> {
    const candidates = [source.username, getHeader(pgn, "White"), getHeader(pgn, "Black")]
        .filter((name): name is string => Boolean(name))
        .filter((name, index, all) => all.findIndex(other => other.toLowerCase() === name.toLowerCase()) === index)

    for (const username of candidates) {
        const url = `https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}/games/${source.year}/${source.month}`
        const response = await fetch(url, { signal })
        if (!response.ok) continue

        const data: { games?: { url?: string; pgn?: string }[] } = await response.json()
        const game = data.games?.find(candidate => candidate.url?.endsWith(`/${source.gameId}`) || candidate.url?.endsWith(`/${source.gameId}/`))
        if (game?.pgn) return game.pgn
    }

    return null
}

async function fetchLichessPgn(source: Extract<ClockSource, { platform: "lichess" }>, signal?: AbortSignal): Promise<string | null> {
    const response = await fetch(`https://lichess.org/game/export/${encodeURIComponent(source.gameId)}?clocks=true`, {
        headers: { Accept: "application/x-chess-pgn" },
        signal,
    })
    if (!response.ok) return null
    return response.text()
}

export async function fetchClockTimesForPgn(rawPgn: string, signal?: AbortSignal): Promise<number[] | null> {
    if (parseClockTimes(rawPgn).length > 0) return null

    const source = findClockSource(rawPgn)
    if (!source) return null

    try {
        const clockedPgn = source.platform === "chesscom"
            ? await fetchChessComPgn(rawPgn, source, signal)
            : await fetchLichessPgn(source, signal)

        if (!clockedPgn) return null
        if (!sameMainline(rawPgn, clockedPgn)) return null

        const clockTimes = parseClockTimes(clockedPgn)
        return clockTimes.length > 0 ? clockTimes : null
    } catch {
        return null
    }
}
