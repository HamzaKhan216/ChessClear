export type GamePlatform = "chesscom" | "lichess"

export type ChessComGameType = "live" | "daily"

export type ParsedLink =
    | { platform: "chesscom", gameId: string, gameType: ChessComGameType, username: string | null }
    | { platform: "lichess", gameId: string }

export function parseGameLink(input: string): ParsedLink | null {
    const trimmed = input.trim()
    if (!trimmed) return null

    const isUrl = trimmed.includes("://") ||
        trimmed.startsWith("chess.com/") ||
        trimmed.startsWith("www.chess.com/") ||
        trimmed.startsWith("lichess.org/") ||
        trimmed.startsWith("www.lichess.org/")

    let url: URL
    try {
        if (isUrl) {
            const prefixed = trimmed.includes("://") ? trimmed : "https://" + trimmed
            url = new URL(prefixed)
        } else {
            throw new Error("not a url")
        }
    } catch {
        if (isChessComGameId(trimmed)) {
            return { platform: "chesscom", gameId: trimmed, gameType: "live", username: null }
        }
        if (isLichessGameId(trimmed) && /[A-Za-z]/.test(trimmed)) {
            return { platform: "lichess", gameId: trimmed }
        }
        return null
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, "")

    if (host === "chess.com") {
        const segments = url.pathname.split("/").filter(Boolean)
        if (segments.length !== 3 || segments[0] !== "game" || (segments[1] !== "live" && segments[1] !== "daily")) {
            return null
        }
        const gameId = segments[2]
        if (!isChessComGameId(gameId)) return null
        const username = url.searchParams.get("username")
        const gameType: ChessComGameType = segments[1] as ChessComGameType
        return { platform: "chesscom", gameId, gameType, username: username ?? null }
    }

    if (host === "lichess.org") {
        const segments = url.pathname.split("/").filter(Boolean)
        if (segments.length === 0 || segments.length > 2) return null
        const gameId = segments[0]
        if (!isLichessGameId(gameId)) return null
        if (isKnownLichessNonGamePath(gameId)) return null
        if (segments.length === 2 && segments[1] !== "white" && segments[1] !== "black") return null
        return { platform: "lichess", gameId }
    }

    return null
}

export function isChessComGameId(id: string): boolean {
    return /^\d{8,13}$/.test(id)
}

export function isLichessGameId(id: string): boolean {
    return /^[A-Za-z0-9]{8,12}$/.test(id)
}

const KNOWN_LICHESS_NON_GAME_PATHS = new Set([
    "training",
    "tournament",
    "setup",
    "editor",
    "analysis",
    "study",
    "team",
    "swiss",
    "simul",
    "practice",
    "learn",
    "coach",
    "tv",
    "api",
    "oauth",
    "auth",
    "notification",
    "preference",
    "player",
    "profile",
    "activity",
    "export",
    "import",
    "archive",
    "cloud",
    "mail",
    "chat",
    "forum",
    "blog",
    "help",
    "faq",
    "contact",
    "about",
    "terms",
    "privacy",
    "donate",
    "patron",
    "shop",
    "mobile",
    "app",
    "download",
])

function isKnownLichessNonGamePath(path: string): boolean {
    return KNOWN_LICHESS_NON_GAME_PATHS.has(path.toLowerCase())
}
