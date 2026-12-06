import { describe, expect, it } from "vitest"
import { useState } from "react"
import { render, screen, waitFor } from "@testing-library/react"
import PlayersAccuracy from "./playersAccuracy"
import type { accuracyPhases } from "./playersAccuracy"
import type { move } from "@/engine/stockfish"

function Harness(props: { moves: move[] }) {
    const [accuracy, setAccuracy] = useState<{ w: number | null; b: number | null }>({ w: null, b: null })
    const [, setPhases] = useState<accuracyPhases>({ opening: { w: [], b: [] }, middlegame: { w: [], b: [] }, endgame: { w: [], b: [] } })

    return <PlayersAccuracy reducedSummary={false} players={[{ name: "White", elo: "?" }, { name: "Black", elo: "?" }]} moves={props.moves} accuracy={[accuracy, setAccuracy]} setAccuracyPhases={setPhases} />
}

describe("PlayersAccuracy", () => {
    it("renders a placeholder instead of NaN when accuracy is unavailable", async () => {
        const { container } = render(<Harness moves={[{ fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "b" }, { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "b", moveRating: "forced" }]} />)

        await waitFor(() => expect(container.textContent).not.toContain("NaN"))
        expect(container.textContent).toContain("—")
        expect(screen.getAllByText("—").length).toBe(2)
    })

    it("keeps numeric accuracy for a rated game", async () => {
        const { container } = render(<Harness moves={[
            { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "b" },
            { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "b", moveRating: "best" },
            { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", color: "w", moveRating: "blunder" },
        ]} />)

        await waitFor(() => expect(container.textContent).toContain("100.0"))
        expect(container.textContent).toContain("0.0")
        expect(container.textContent).not.toContain("NaN")
    })
})
