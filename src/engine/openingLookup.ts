import type { openings } from "./stockfish"

export type OpeningLookup = {
    exact: Map<string, string>
    normalized: Map<string, string | null>
}

export function normalizeOpeningFen(fen: string): string | null {
    const trimmed = fen.trim()
    const fields = trimmed.split(/\s+/)
    if (fields.length !== 6) return null

    const placement = fields[0]
    const ranks = placement.split("/")
    if (ranks.length !== 8) return null

    const validChars = /^[prnbqkPRNBQK12345678-]+$/
    for (const rank of ranks) {
        if (!validChars.test(rank)) return null
    }

    const side = fields[1]
    if (side !== "w" && side !== "b") return null

    const castling = fields[2]
    if (castling !== "-" && !/^[KQkq]+$/.test(castling)) return null

    const enpassant = fields[3]
    if (enpassant !== "-" && !/^[a-h][1-8]$/.test(enpassant)) return null

    const halfmove = parseInt(fields[4], 10)
    if (isNaN(halfmove) || halfmove < 0) return null

    const fullmove = parseInt(fields[5], 10)
    if (isNaN(fullmove) || fullmove <= 0) return null

    return [placement, side, castling, enpassant].join(" ")
}

export function createOpeningLookup(openings: openings): OpeningLookup {
    const exact = new Map<string, string>()
    const normalizedGroups = new Map<string, Set<string>>()

    for (const [fullFen, name] of Object.entries(openings)) {
        exact.set(fullFen, name)

        const normalized = normalizeOpeningFen(fullFen)
        if (normalized) {
            const group = normalizedGroups.get(normalized) ?? new Set()
            group.add(name)
            normalizedGroups.set(normalized, group)
        }
    }

    const normalized = new Map<string, string | null>()
    for (const [key, names] of normalizedGroups.entries()) {
        normalized.set(key, names.size === 1 ? names.values().next().value! : null)
    }

    return { exact, normalized }
}

export function getOpeningName(lookup: OpeningLookup, fen: string): string | undefined {
    if (lookup.exact.has(fen)) return lookup.exact.get(fen)

    const normalized = normalizeOpeningFen(fen)
    if (!normalized) return undefined

    return lookup.normalized.get(normalized) ?? undefined
}

export function createOpeningCatalogLoader(load: () => Promise<openings>): () => Promise<OpeningLookup> {
    let promise: Promise<OpeningLookup> | null = null

    return () => {
        if (!promise) {
            promise = load()
                .then(createOpeningLookup)
                .catch(() => createOpeningLookup({}))
        }
        return promise
    }
}