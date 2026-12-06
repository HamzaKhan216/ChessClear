import type { move, moveRating } from "./stockfish"

export type RatingCounts = {
    w: Record<moveRating, number>
    b: Record<moveRating, number>
}

const RATINGS: moveRating[] = [
    "forced",
    "brilliant",
    "great",
    "best",
    "excellent",
    "good",
    "book",
    "inaccuracy",
    "mistake",
    "miss",
    "blunder",
]

function emptyCounts(): Record<moveRating, number> {
    return RATINGS.reduce((counts, rating) => {
        counts[rating] = 0
        return counts
    }, {} as Record<moveRating, number>)
}

export function calculateRatingCounts(moves: move[]): RatingCounts {
    const counts: RatingCounts = { w: emptyCounts(), b: emptyCounts() }

    for (const playedMove of moves.slice(1)) {
        const rating = playedMove.moveRating
        if (!rating || rating === "forced") continue

        const mover = playedMove.color === "w" ? "b" : "w"
        counts[mover][rating] += 1
    }

    return counts
}
