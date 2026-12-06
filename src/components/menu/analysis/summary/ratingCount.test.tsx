import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import RatingCount from "./ratingCount"
import type { move, moveRating } from "@/engine/stockfish"

function makeMove(color: "w" | "b", moveRating?: moveRating): move {
    return { fen: "8/8/8/8/8/8/8/8 w - - 0 1", color, moveRating }
}

const BLACK_FIRST: move[] = [
    makeMove("w"),
    makeMove("w", "good"),
    makeMove("b", "blunder"),
]

describe("RatingCount", () => {
    it("attributes counts by mover color in a black-first list", () => {
        const { container } = render(<RatingCount moves={BLACK_FIRST} />)
        const rows = Array.from(container.querySelectorAll("div.flex.flex-row.items-center.justify-between"))

        const good = rows.find(row => row.textContent?.startsWith("Good"))
        const blunder = rows.find(row => row.textContent?.startsWith("Blunder"))

        expect(good?.textContent).toContain("01")
        expect(blunder?.textContent).toContain("10")
    })

    it("recalculates when moves change", () => {
        const { container, rerender } = render(<RatingCount moves={BLACK_FIRST} />)
        const countText = () => container.textContent

        expect(countText()).toContain("Good0")
        rerender(<RatingCount moves={[...BLACK_FIRST, makeMove("w", "good")]} />)
        expect(countText()).toContain("Good02")
    })
})
