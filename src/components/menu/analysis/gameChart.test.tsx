import { describe, expect, it, vi } from "vitest"
import { fireEvent, render } from "@testing-library/react"
import GameChart, { getEvaluationPercent, isImportantMove } from "./gameChart"
import type { move, moveRating } from "@/engine/stockfish"

function makeMove(color: "w" | "b", previousStaticEvals?: string[][]): move {
    return { fen: "8/8/8/8/8/8/8/8 w - - 0 1", color, previousStaticEvals }
}

describe("getEvaluationPercent", () => {
    it("derives perspective from the stored position color", () => {
        const evaluation = [["cp", "100"]]
        const whiteToMove = getEvaluationPercent(makeMove("w", evaluation))
        const blackToMove = getEvaluationPercent(makeMove("b", evaluation))

        expect(whiteToMove).toBeGreaterThan(0.5)
        expect(blackToMove).toBeLessThan(0.5)
        expect(whiteToMove).toBeCloseTo(1 - blackToMove)
    })

    it("keeps the clamped centipawn range", () => {
        expect(getEvaluationPercent(makeMove("w", [["cp", "5000"]]))).toBe(0.925)
        expect(getEvaluationPercent(makeMove("b", [["cp", "5000"]]))).toBe(0.075)
    })

    it("keeps mate handling", () => {
        expect(getEvaluationPercent(makeMove("w", [["mate", "3"]]))).toBe(1)
        expect(getEvaluationPercent(makeMove("b", [["mate", "3"]]))).toBe(0)
        expect(getEvaluationPercent(makeMove("w", [["mate", ""]]))).toBe(0)
        expect(getEvaluationPercent(makeMove("b", [["mate", ""]]))).toBe(1)
    })
})

describe("isImportantMove", () => {
    it("marks an inaccuracy", () => {
        expect(isImportantMove(4, "inaccuracy", "good", "good", -1)).toBe("highlightInaccuracy")
    })

    it.each<[moveRating, string]>([
        ["brilliant", "highlightBrilliant"],
        ["great", "highlightGreat"],
        ["mistake", "highlightMistake"],
        ["miss", "highlightMiss"],
        ["blunder", "highlightBlunder"],
    ])("keeps the %s marker", (rating, expected) => {
        expect(isImportantMove(4, rating, "good", "good", -1)).toBe(expected)
    })

    it("keeps the book and best-recovery markers", () => {
        expect(isImportantMove(4, "book", undefined, undefined, 4)).toBe("highlightBook")
        expect(isImportantMove(4, "best", "inaccuracy", undefined, -1)).toBe("highlightBest")
    })

    it("does not mark ordinary moves", () => {
        expect(isImportantMove(4, "good", "good", "good", -1)).toBeUndefined()
        expect(isImportantMove(4, undefined, "good", "good", -1)).toBeUndefined()
    })
})

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function pathMove(san: string | undefined, evaluation: string): move {
    return { fen: START_FEN, color: "b", san, previousStaticEvals: [["cp", evaluation]] }
}

const PATH: move[] = [
    { fen: START_FEN, color: "w", previousStaticEvals: [["cp", "20"]] },
    pathMove("e4", "40"),
    pathMove("d5", "15"),
    pathMove("exd5", "60"),
]

function renderChart(moves: move[], moveNumber: number) {
    const container = document.createElement("div")
    Object.defineProperty(container, "offsetWidth", { value: 400, configurable: true })

    const setMoveNumber = vi.fn()

    const { container: root } = render(
        <GameChart
            moves={moves}
            container={container}
            moveNumber={moveNumber}
            setMoveNumber={setMoveNumber}
            setAnimation={vi.fn()}
            setForward={vi.fn()}
        />
    )

    const svg = root.querySelector("svg") as SVGSVGElement
    const path = root.querySelector("path") as SVGPathElement

    return { svg, path, setMoveNumber, width: Number(svg.getAttribute("width")) }
}

describe("GameChart active path", () => {
    it("plots exactly the supplied move path", () => {
        const { svg, path, width } = renderChart(PATH, 3)

        expect(path.getAttribute("d")?.match(/L/g)).toHaveLength(PATH.length + 2)

        const selectedLine = svg.querySelectorAll("line")[1]

        expect(selectedLine.getAttribute("x1")).toBe(String(width))
    })

    it("does not emit NaN geometry for a single supplied move", () => {
        const { path } = renderChart([PATH[0]], 0)

        expect(path.getAttribute("d")).not.toContain("NaN")
    })

    it("keeps hover passive and selects the clicked active-path index", () => {
        const { svg, setMoveNumber } = renderChart(PATH, 3)

        fireEvent.mouseMove(svg, { clientX: 226 })
        expect(setMoveNumber).not.toHaveBeenCalled()

        fireEvent.click(svg)
        expect(setMoveNumber).toHaveBeenCalledTimes(1)
        expect(setMoveNumber).toHaveBeenCalledWith(2)
    })
})
