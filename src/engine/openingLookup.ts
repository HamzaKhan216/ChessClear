export type OpeningLookup = {
    exact: Map<string, string>
    normalized: Map<string, string | null>
}

const PLACEMENT_CHARACTERS = /^[prnbqkPRNBQK12345678-]+$/
const CASTLING_RIGHTS = /^[KQkq]{1,4}$/
const EN_PASSANT_SQUARE = /^[a-h][1-8]$/

function isValidPlacement(placement: string): boolean {
    const ranks = placement.split("/")
    if (ranks.length !== 8) return false
    return ranks.every(rank => PLACEMENT_CHARACTERS.test(rank))
}

function isValidCastling(castling: string): boolean {
    if (castling === "-") return true
    if (!CASTLING_RIGHTS.test(castling)) return false
    return new Set(castling).size === castling.length
}

export function normalizeOpeningFen(fen: string): string | null {
    const fields = fen.trim().split(/\s+/)
    if (fields.length !== 6) return null

    const [placement, sideToMove, castling, enPassant, halfmove, fullmove] = fields

    if (!isValidPlacement(placement)) return null
    if (sideToMove !== "w" && sideToMove !== "b") return null
    if (!isValidCastling(castling)) return null
    if (enPassant !== "-" && !EN_PASSANT_SQUARE.test(enPassant)) return null
    if (!/^\d+$/.test(halfmove)) return null
    if (!/^\d+$/.test(fullmove) || Number(fullmove) <= 0) return null

    return [placement, sideToMove, castling, enPassant].join(" ")
}

export function createOpeningLookup(openings: Record<string, string>): OpeningLookup {
    const exact = new Map<string, string>()
    const normalized = new Map<string, string | null>()

    for (const [fen, name] of Object.entries(openings)) {
        exact.set(fen, name)

        const key = normalizeOpeningFen(fen)
        if (key === null) continue

        if (!normalized.has(key)) {
            normalized.set(key, name)
        } else if (normalized.get(key) !== name) {
            normalized.set(key, null)
        }
    }

    return { exact, normalized }
}

export function getOpeningName(lookup: OpeningLookup, fen: string): string | undefined {
    const exactName = lookup.exact.get(fen)
    if (exactName !== undefined) return exactName

    const key = normalizeOpeningFen(fen)
    if (key === null) return undefined

    return lookup.normalized.get(key) ?? undefined
}

export function createOpeningCatalogLoader(
    load: () => Promise<Record<string, string>>,
): () => Promise<OpeningLookup> {
    let catalog: Promise<OpeningLookup> | null = null

    return () => {
        if (catalog === null) {
            catalog = load()
                .then(createOpeningLookup)
                .catch(() => createOpeningLookup({}))
        }
        return catalog
    }
}
