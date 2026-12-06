import type { move, moveRating } from "./stockfish"

const ACCURACY_BY_RATING: Partial<Record<moveRating, number>> = {
    brilliant: 100,
    great: 100,
    best: 100,
    book: 100,
    excellent: 90,
    good: 70,
    inaccuracy: 30,
    miss: 30,
    mistake: 20,
    blunder: 0,
}

export function moveAccuracy(rating: moveRating | undefined): number | null {
    if (!rating) return null

    const accuracy = ACCURACY_BY_RATING[rating]

    return accuracy === undefined ? null : accuracy
}

export function averageAccuracy(values: number[]): number | null {
    if (values.length === 0) return null

    return values.reduce((total, value) => total + value, 0) / values.length
}

export function formatAccuracy(value: number | null): string {
    return value === null ? "—" : value.toFixed(1)
}

export function calculatePlayerAccuracy(moves: move[]): { w: number | null; b: number | null } {
    const values: { w: number[]; b: number[] } = { w: [], b: [] }

    for (const playedMove of moves.slice(1)) {
        const accuracy = moveAccuracy(playedMove.moveRating)
        if (accuracy === null) continue

        const mover = playedMove.color === "w" ? "b" : "w"
        values[mover].push(accuracy)
    }

    return { w: averageAccuracy(values.w), b: averageAccuracy(values.b) }
}
