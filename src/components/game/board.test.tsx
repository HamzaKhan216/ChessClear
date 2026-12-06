import { beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import Board from "./board"

const motionState = vi.hoisted(() => ({ reduced: false }))

vi.mock("@/utils/motion", () => ({
    prefersReducedMotion: () => motionState.reduced,
}))

vi.mock("howler", () => ({
    Howl: class {
        play() { }
    },
}))

const animate = vi.fn()

beforeEach(() => {
    motionState.reduced = false
    animate.mockReset()
    animate.mockReturnValue({ finished: Promise.resolve(), oncancel: null })
    Element.prototype.animate = animate
})

function renderMove() {
    return render(
        <Board
            cleanArrows={vi.fn()}
            boardSize={400}
            fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
            move={[{ col: 4, row: 1 }, { col: 4, row: 3 }]}
            forward={true}
            white={true}
            animation={true}
            gameEnded={false}
            setAnimation={vi.fn()}
            result="*"
            arrows={[]}
            pushArrow={vi.fn()}
            analyzeMove={vi.fn()}
            analyzingMove={false}
            setMaterialAdvantage={vi.fn()}
            drag={{ is: false, id: "" }}
            setDrag={vi.fn()}
            setPlaying={vi.fn()}
        />
    )
}

describe("Board move animation", () => {
    it("animates a move when motion is allowed", () => {
        renderMove()

        expect(animate).toHaveBeenCalled()
    })

    it("skips the Web Animations API when reduced motion is preferred", () => {
        motionState.reduced = true
        renderMove()

        expect(animate).not.toHaveBeenCalled()
    })
})
