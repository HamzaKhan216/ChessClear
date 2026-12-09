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

const monthCache = new Map<string, ChessComGame[]>()

export function clearGameLinkCache(): void {
    monthCache.clear()
}

async function request(url: string, signal: AbortSignal | undefined, fetchImpl: FetchLike): Promise<FetchResponse> {
    const response = await fetchImpl(url, { signal })
    if (response.status === 429) {
        throw new Error("rate-limited")
    }
    if (response.status === 403) {
        throw new Error("network")
    }
    return response
}

export async function fetchLichessPgn(gameId: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string | null> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        const response = await request(`https://lichess.org/game/export/${encodeURIComponent(gameId)}`, signal, doFetch)
        if (!response.ok) return null
        return await response.text()
    } catch (e) {
        if (e instanceof Error && (e.name === "AbortError" || e.message === "rate-limited" || e.message === "network")) throw e
        return null
    }
}

export async function fetchChessComArchives(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string[]> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        const response = await request(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`, signal, doFetch)
        if (response.status === 404) return []
        const data = await response.json() as { archives?: string[] }
        return data.archives ?? []
    } catch (e) {
        if (e instanceof Error && (e.name === "AbortError" || e.message === "rate-limited" || e.message === "network")) throw e
        return []
    }
}

export async function fetchChessComMonth(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]> {
    const cached = monthCache.get(monthUrl)
    if (cached) return cached

    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        const response = await request(monthUrl, signal, doFetch)
        if (response.status === 404) return []
        const data = await response.json() as { games?: unknown[] }
        const games: ChessComGame[] = (data.games ?? []).map(g => ({
            url: (g as Record<string, unknown>).url as string ?? "",
            pgn: (g as Record<string, unknown>).pgn as string ?? "",
            end_time: (g as Record<string, unknown>).end_time as number,
            time_class: (g as Record<string, unknown>).time_class as string,
        })).filter(g => g.url && g.pgn)
        monthCache.set(monthUrl, games)
        return games
    } catch (e) {
        if (e instanceof Error && (e.name === "AbortError" || e.message === "rate-limited" || e.message === "network")) throw e
        return []
    }
}

export async function fetchChessComMonthPgn(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        const response = await request(`${monthUrl}/pgn`, signal, doFetch)
        if (!response.ok) return ""
        return await response.text()
    } catch (e) {
        if (e instanceof Error && (e.name === "AbortError" || e.message === "rate-limited" || e.message === "network")) throw e
        return ""
    }
}

export async function fetchChessComCurrentGames(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]> {
    const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
    try {
        const response = await request(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/games`, signal, doFetch)
        if (response.status === 404) return []
        const data = await response.json() as { games?: unknown[] }
        return (data.games ?? []).map(g => ({
            url: (g as Record<string, unknown>).url as string ?? "",
            pgn: (g as Record<string, unknown>).pgn as string ?? "",
            end_time: (g as Record<string, unknown>).end_time as number,
            time_class: (g as Record<string, unknown>).time_class as string,
        })).filter(g => g.url && g.pgn)
    } catch (e) {
        if (e instanceof Error && (e.name === "AbortError" || e.message === "rate-limited" || e.message === "network")) throw e
        return []
    }
}
