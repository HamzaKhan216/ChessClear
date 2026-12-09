import type { ChessComGameType } from "./gameLink"

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<FetchResponse>

export interface FetchResponse {
    ok: boolean
    status: number
    json: () => Promise<unknown>
    text: () => Promise<string>
}

export interface ChessComGame {
    url: string
    pgn: string
    end_time?: number
    time_class?: string
}

export type ResolveResult =
    | { ok: true, pgn: string }
    | { ok: false, reason: "not-found" | "user-not-found" | "network" | "rate-limited" | "aborted" }

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]

const monthCache = new Map<string, ChessComGame[]>()

export function clearGameLinkCache(): void {
    monthCache.clear()
}

function abortError(): Error {
    const error = new Error("aborted")
    error.name = "AbortError"
    return error
}

async function request(url: string, signal: AbortSignal | undefined, fetchImpl: FetchLike): Promise<FetchResponse> {
    if (signal?.aborted) throw abortError()
    const response = await fetchImpl(url, { signal })
    if (response.status === 429) {
        throw new Error("rate-limited")
    }
    if (response.status === 403) {
        throw new Error("network")
    }
    return response
}

function toGames(raw: unknown[]): ChessComGame[] {
    return raw.map((entry) => {
        const game = entry as Record<string, unknown>
        return {
            url: (game.url as string) ?? "",
            pgn: (game.pgn as string) ?? "",
            end_time: game.end_time as number,
            time_class: game.time_class as string,
        }
    }).filter((game) => game.url && game.pgn)
}

function monthLabel(monthUrl: string): string {
    const segments = monthUrl.split("/").filter(Boolean)
    const month = Number(segments[segments.length - 1])
    const year = Number(segments[segments.length - 2])
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
        return monthUrl
    }
    return `${MONTH_NAMES[month - 1]} ${year}`
}

function urlHasGame(url: string, gameType: ChessComGameType, gameId: string): boolean {
    return url.endsWith(`/${gameType}/${gameId}`)
}

function idFromUrl(url: string): number {
    const segments = url.split("/").filter(Boolean)
    return Number(segments[segments.length - 1])
}

export async function fetchLichessPgn(gameId: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string | null> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    const response = await request(`https://lichess.org/game/export/${encodeURIComponent(gameId)}`, signal, doFetch)
    if (!response.ok) return null
    return await response.text()
}

export async function fetchChessComArchives(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string[]> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    const response = await request(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`, signal, doFetch)
    if (response.status === 404) return []
    const data = await response.json() as { archives?: string[] }
    return data.archives ?? []
}

export async function fetchChessComMonth(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]> {
    const cached = monthCache.get(monthUrl)
    if (cached) return cached

    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    const response = await request(monthUrl, signal, doFetch)
    if (response.status === 404) return []
    const data = await response.json() as { games?: unknown[] }
    const games = toGames(data.games ?? [])
    monthCache.set(monthUrl, games)
    return games
}

export async function fetchChessComMonthPgn(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    const response = await request(`${monthUrl}/pgn`, signal, doFetch)
    if (!response.ok) return ""
    return await response.text()
}

export async function fetchChessComCurrentGames(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    const response = await request(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/games`, signal, doFetch)
    if (response.status === 404) return []
    const data = await response.json() as { games?: unknown[] }
    return toGames(data.games ?? [])
}

export async function resolveChessComGame(
    username: string,
    gameId: string,
    gameType: ChessComGameType,
    signal?: AbortSignal,
    onProgress?: (message: string) => void,
    fetchImpl?: FetchLike,
): Promise<ResolveResult> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        if (signal?.aborted) throw abortError()
        if (gameType === "daily") {
            const currentGames = await fetchChessComCurrentGames(username, signal, doFetch)
            const current = currentGames.find((game) => urlHasGame(game.url, "daily", gameId))
            if (current) return { ok: true, pgn: current.pgn }

            const archives = await fetchChessComArchives(username, signal, doFetch)
            if (archives.length === 0) return { ok: false, reason: "user-not-found" }

            for (let i = archives.length - 1; i >= 0; i--) {
                if (signal?.aborted) throw abortError()
                onProgress?.(`Scanning month ${archives.length - i} of ${archives.length}…`)
                const games = await fetchChessComMonth(archives[i], signal, doFetch)
                const found = games.find((game) => urlHasGame(game.url, "daily", gameId))
                if (found) return { ok: true, pgn: found.pgn }
            }
            return { ok: false, reason: "not-found" }
        }

        const archives = await fetchChessComArchives(username, signal, doFetch)
        if (archives.length === 0) return { ok: false, reason: "user-not-found" }

        const target = Number(gameId)
        let lo = 0
        let hi = archives.length - 1
        while (lo <= hi) {
            if (signal?.aborted) throw abortError()
            const mid = (lo + hi) >> 1
            onProgress?.(`Checking ${monthLabel(archives[mid])}…`)
            const games = await fetchChessComMonth(archives[mid], signal, doFetch)
            const exact = games.find((game) => urlHasGame(game.url, "live", gameId))
            if (exact) return { ok: true, pgn: exact.pgn }

            const liveIds = games
                .filter((game) => game.url.includes("/live/"))
                .map((game) => idFromUrl(game.url))
            if (liveIds.length === 0) {
                hi = mid - 1
                continue
            }
            if (target < Math.min(...liveIds)) {
                hi = mid - 1
                continue
            }
            if (target > Math.max(...liveIds)) {
                lo = mid + 1
                continue
            }

            for (const distance of [1, 2, 3]) {
                for (const neighbour of [mid - distance, mid + distance]) {
                    if (neighbour < 0 || neighbour >= archives.length) continue
                    const neighbourGames = await fetchChessComMonth(archives[neighbour], signal, doFetch)
                    const found = neighbourGames.find((game) => urlHasGame(game.url, "live", gameId))
                    if (found) return { ok: true, pgn: found.pgn }
                }
            }
            return { ok: false, reason: "not-found" }
        }

        return { ok: false, reason: "not-found" }
    } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return { ok: false, reason: "aborted" }
        if (error instanceof Error && error.message === "rate-limited") return { ok: false, reason: "rate-limited" }
        return { ok: false, reason: "network" }
    }
}
