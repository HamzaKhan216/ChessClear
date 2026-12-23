import { describe, expect, it } from "vitest"
import { getEvaluationAdvantage, getEvaluationPercent, formatEvaluation, describeEvaluation } from "./evaluation"

describe("evaluation helpers", () => {
    it("normalizes centipawns relative to the side that moved", () => {
        expect(getEvaluationAdvantage(["cp", "100"], true)).toBe(100)
        expect(getEvaluationAdvantage(["cp", "100"], false)).toBe(-100)
    })

    it("maps centipawn advantages to a clamped percentage", () => {
        expect(getEvaluationPercent(["cp", "0"], true)).toBeCloseTo(50)
        expect(getEvaluationPercent(["cp", "100"], true)).toBeCloseTo(61.25)
        expect(getEvaluationPercent(["cp", "100"], false)).toBeCloseTo(38.75)
        expect(getEvaluationPercent(["cp", "5000"], true)).toBe(95)
        expect(getEvaluationPercent(["cp", "-5000"], true)).toBe(5)
    })

    it("handles mate evaluations", () => {
        expect(getEvaluationPercent(["mate", "3"], true)).toBe(100)
        expect(getEvaluationPercent(["mate", "3"], false)).toBe(0)
        expect(getEvaluationPercent(["mate"], true)).toBe(0)
        expect(getEvaluationPercent(["mate"], false)).toBe(100)
        expect(formatEvaluation(["mate", "3"], true)).toBe("M3")
        expect(formatEvaluation(["mate"], true)).toBe("0-1")
        expect(describeEvaluation(["mate", "3"], true)).toBe("White has mate in 3")
        expect(describeEvaluation(["mate", "3"], false)).toBe("Black has mate in 3")
        expect(describeEvaluation(["mate"], true)).toBe("Checkmate")
    })

    it("formats pawn advantages and descriptions", () => {
        expect(formatEvaluation(["cp", "125"], true)).toBe("1.3")
        expect(formatEvaluation(["cp", "125"], false)).toBe("1.3")
        expect(describeEvaluation(["cp", "0"], true)).toBe("Evaluation: equal")
        expect(describeEvaluation(["cp", "125"], true)).toBe("Evaluation: +1.3 (White is better)")
        expect(describeEvaluation(["cp", "125"], false)).toBe("Evaluation: -1.3 (Black is better)")
    })
})
