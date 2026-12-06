import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import GameRating from "./gameRating"

const extremePhases = {
    opening: { w: [100, 100, 100], b: [0, 0, 0] },
    middlegame: { w: [100, 100, 100], b: [0, 0, 0] },
    endgame: { w: [100, 100, 100], b: [0, 0, 0] },
}

describe("GameRating", () => {
    it("does not render a performance rating row", () => {
        const { container } = render(<GameRating reducedSummary={false} accuracyPhases={extremePhases} />)

        expect(container.textContent).not.toContain("Game Rating")
        expect(container.textContent).not.toContain("1100")
        expect(container.textContent).not.toContain("350")
        expect(container.textContent).not.toContain("4350")
        expect(container.textContent).not.toContain("3000+")
    })

    it("keeps all three phase ratings", () => {
        const { container } = render(<GameRating reducedSummary={false} accuracyPhases={extremePhases} />)

        expect(container.textContent).toContain("Opening")
        expect(container.textContent).toContain("Middlegame")
        expect(container.textContent).toContain("Endgame")
    })

    it("shows a dash when a phase has fewer than three samples", () => {
        const { container } = render(<GameRating reducedSummary={false} accuracyPhases={{ opening: { w: [100, 100], b: [] }, middlegame: { w: [], b: [] }, endgame: { w: [], b: [] } }} />)

        expect(container.textContent?.match(/-/g)?.length).toBeGreaterThanOrEqual(6)
    })
})
