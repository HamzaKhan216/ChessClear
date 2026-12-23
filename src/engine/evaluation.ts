export const EVALUATION_MIN_PERCENT = 5
export const EVALUATION_MAX_PERCENT = 95
export const EVALUATION_CP_CLAMP = 400

export function getEvaluationAdvantage(advantage: string[], whiteMoving: boolean): number {
    return Number(advantage[1]) * (whiteMoving ? 1 : -1)
}

export function getEvaluationPercent(advantage: string[], whiteMoving: boolean): number {
    const advantageAmount = getEvaluationAdvantage(advantage, whiteMoving)

    if (advantage[0] === "mate") {
        if (advantage[1]) return advantageAmount >= 0 ? 100 : 0
        return whiteMoving ? 0 : 100
    }

    const rawPercent = ((advantageAmount - (-EVALUATION_CP_CLAMP)) * (EVALUATION_MAX_PERCENT - EVALUATION_MIN_PERCENT)) / (EVALUATION_CP_CLAMP * 2) + EVALUATION_MIN_PERCENT
    return Math.min(Math.max(rawPercent, EVALUATION_MIN_PERCENT), EVALUATION_MAX_PERCENT)
}

export function formatEvaluation(advantage: string[], whiteMoving: boolean): string {
    const advantageAmount = getEvaluationAdvantage(advantage, whiteMoving)

    if (advantage[0] === "mate") {
        if (advantage[1]) return "M" + Math.abs(advantageAmount)
        return whiteMoving ? "0-1" : "1-0"
    }

    const pawns = Math.abs(advantageAmount) / 100
    return pawns.toFixed(1)
}

export function describeEvaluation(advantage: string[], whiteMoving: boolean): string {
    const advantageAmount = getEvaluationAdvantage(advantage, whiteMoving)

    if (advantage[0] === "mate") {
        if (advantage[1]) {
            const winner = advantageAmount >= 0 ? "White" : "Black"
            return `${winner} has mate in ${Math.abs(advantageAmount)}`
        }
        return "Checkmate"
    }

    if (!advantage[1] || Number.isNaN(advantageAmount) || Math.abs(advantageAmount) < 20) {
        return "Evaluation: equal"
    }

    const pawns = Math.abs(advantageAmount) / 100
    return `Evaluation: ${advantageAmount > 0 ? "+" : "-"}${pawns.toFixed(1)} (${advantageAmount > 0 ? "White" : "Black"} is better)`
}
