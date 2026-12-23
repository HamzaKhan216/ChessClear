import type { move, moveRating } from "./stockfish"

export const KEY_MOVE_RATINGS: readonly moveRating[] = ["brilliant", "great", "miss", "blunder", "mistake", "inaccuracy"]

const KEY_MOVE_SET = new Set<moveRating>(KEY_MOVE_RATINGS)

export function getKeyMoveIndices(moves: move[]): number[] {
    const indices: number[] = []
    for (let index = 0; index < moves.length; index += 1) {
        const rating = moves[index]?.moveRating
        if (rating && KEY_MOVE_SET.has(rating)) indices.push(index)
    }
    return indices
}

export function findAdjacentKeyMove(moves: move[], fromIndex: number, direction: -1 | 1): number | null {
    const indices = getKeyMoveIndices(moves)

    if (direction < 0) {
        for (let index = indices.length - 1; index >= 0; index -= 1) {
            if (indices[index] < fromIndex) return indices[index]
        }
        return null
    }

    for (const index of indices) {
        if (index > fromIndex) return index
    }
    return null
}

export function getOpeningNameFromMoves(moves: move[]): string | null {
    for (let index = moves.length - 1; index >= 0; index -= 1) {
        const entry = moves[index]
        if (entry?.moveRating === "book" && entry.comment) return entry.comment
    }
    return null
}
