import { beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import ConfigContextProvider from "@/context/config"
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
    localStorage.clear()
})

const FORK_FEN = "7k/3r1b2/8/4N3/8/8/8/K7 w - - 0 1"
const PIN_FEN = "k3r3/8/8/8/3p4/8/4N3/4K3 w - - 0 1"
const CHECK_FEN = "4k3/8/8/8/8/8/4r3/4K3 w - - 0 1"

function boardElement(fen: string, selectedSquare = "", overrides: { showTactics?: boolean, showPins?: boolean, showThreats?: boolean } = {}) {
    return (
        <Board
            cleanArrows={vi.fn()}
            boardSize={400}
            fen={fen}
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
            drag={{ is: false, id: selectedSquare }}
            setDrag={vi.fn()}
            setPlaying={vi.fn()}
            {...overrides}
        />
    )
}

function renderBoard(fen: string, selectedSquare = "", overrides: { showTactics?: boolean, showPins?: boolean, showThreats?: boolean } = {}) {
    return render(boardElement(fen, selectedSquare, overrides))
}

function renderBoardWithConfig(fen: string, selectedSquare = "", options: { threats?: boolean } = {}) {
    localStorage.setItem("showThreats", options.threats ? "1" : "0")
    return render(<ConfigContextProvider>{boardElement(fen, selectedSquare)}</ConfigContextProvider>)
}

function renderMove() {
    return renderBoard("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1")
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

describe("Board tactics overlays", () => {
    it("shows target arrows and fork markers for the selected piece", () => {
        const { container, getByRole } = renderBoard(FORK_FEN, "e5")

        const forkTargets = Array.from(container.querySelectorAll('[data-tactic="fork"]')).map(element => element.getAttribute("data-square"))

        expect(forkTargets.sort()).toEqual(["d7", "f7"])
        expect(getByRole("status").textContent).toContain("Knight on e5 forks Rook on d7 and Bishop on f7")
    })

    it("marks pinned pieces and draws a pin line for the selected piece", () => {
        const { container, getByRole } = renderBoard(PIN_FEN, "e2")

        expect(container.querySelector('[data-square="e2"]')?.getAttribute("data-pinned")).toBe("true")
        expect(container.querySelector('[data-pin-ring="e2"]')).toBeTruthy()
        expect(container.querySelectorAll("svg").length).toBeGreaterThan(0)
        expect(getByRole("status").textContent).toContain("pinned to the King by Rook on e8")
    })

    it("marks a king in check even when threats are hidden", () => {
        const { container, getByRole } = renderBoardWithConfig(CHECK_FEN, "", { threats: false })

        expect(container.querySelector('[data-square="e1"]')?.getAttribute("data-check")).toBe("true")
        expect(container.querySelector('[data-check-ring="true"]')).toBeTruthy()
        expect(container.querySelector('[data-threat-arrow]')).toBeNull()
        expect(getByRole("status").textContent).toContain("King in check")
    })

    it("draws opponent threat arrows when threats are enabled", () => {
        const { container, getByRole } = renderBoardWithConfig(CHECK_FEN, "", { threats: true })

        expect(container.querySelector('[data-threat-arrow="e2-e1"]')).toBeTruthy()
        expect(container.querySelectorAll("svg").length).toBeGreaterThan(0)
        expect(getByRole("status").textContent).toContain("1 threat")
        expect(getByRole("status").textContent).toContain("King in check")
    })

    it("hides tactic, pin, and threat overlays when disabled by board props", () => {
        localStorage.setItem("showThreats", "1")
        const allOff = { showTactics: false, showPins: false, showThreats: false }

        const fork = render(<ConfigContextProvider>{boardElement(FORK_FEN, "e5", allOff)}</ConfigContextProvider>)
        expect(fork.container.querySelector('[data-tactic]')).toBeNull()
        expect(fork.queryByRole("status")).toBeNull()
        fork.unmount()

        const pin = render(<ConfigContextProvider>{boardElement(PIN_FEN, "e2", allOff)}</ConfigContextProvider>)
        expect(pin.container.querySelector('[data-pinned="true"]')).toBeNull()
        expect(pin.container.querySelector('[data-pin-ring]')).toBeNull()
        expect(pin.queryByRole("status")).toBeNull()
        pin.unmount()

        const check = render(<ConfigContextProvider>{boardElement(CHECK_FEN, "", allOff)}</ConfigContextProvider>)
        expect(check.container.querySelector('[data-threat-arrow]')).toBeNull()
        expect(check.container.querySelector('[data-check-ring="true"]')).toBeTruthy()
    })
})
