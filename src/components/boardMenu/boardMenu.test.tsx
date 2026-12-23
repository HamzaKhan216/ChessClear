import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useContext } from "react"
import BoardMenu from "./boardMenu"
import AnalyzeContextProvider, { AnalyzeContext } from "@/context/analyze"
import ConfigContextProvider from "@/context/config"
import type { move } from "@/engine/stockfish"

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
const AFTER_E4_FEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
const AFTER_E5_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2"

const MOVES: move[] = [
    { fen: START_FEN, color: "w" },
    { fen: AFTER_E4_FEN, color: "b", san: "e4" },
    { fen: AFTER_E5_FEN, color: "w", san: "e5" },
]

let context!: React.ContextType<typeof AnalyzeContext>
const writeText = vi.fn(async (text: string) => {
    void text
    return undefined
})

function Probe() {
    context = useContext(AnalyzeContext)
    return null
}

function renderMenu() {
    return render(
        <ConfigContextProvider>
            <AnalyzeContextProvider>
                <Probe />
                <BoardMenu />
            </AnalyzeContextProvider>
        </ConfigContextProvider>
    )
}

beforeEach(() => {
    localStorage.clear()
    writeText.mockClear()
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
})

describe("BoardMenu", () => {
    it("copies the displayed FEN and PGN of the active line", async () => {
        renderMenu()

        act(() => {
            context.game[1](MOVES)
            context.syncOriginalTree(MOVES.length)
            context.selectNode("original-3")
            context.players[1]([{ name: "Alice", elo: "?" }, { name: "Bob", elo: "?" }])
            context.result[1]("1-0")
        })

        fireEvent.click(screen.getByRole("button", { name: "Copy FEN" }))
        await waitFor(() => expect(writeText).toHaveBeenCalledWith(AFTER_E5_FEN))
        expect((await screen.findByRole("status")).textContent).toBe("FEN copied")

        fireEvent.click(screen.getByRole("button", { name: "Copy PGN" }))
        await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0'))
        expect((await screen.findByRole("status")).textContent).toBe("PGN copied")
    })

    it("disables PGN copying when there are no moves and copies the start FEN", async () => {
        renderMenu()

        expect((screen.getByRole("button", { name: "Copy PGN" }) as HTMLButtonElement).disabled).toBe(true)

        fireEvent.click(screen.getByRole("button", { name: "Copy FEN" }))
        await waitFor(() => expect(writeText).toHaveBeenCalledWith(START_FEN))
    })

    it("toggles the threats overlay and persists the setting", () => {
        renderMenu()

        const toggle = screen.getByRole("button", { name: "Show threats" })
        expect(toggle.getAttribute("aria-pressed")).toBe("false")

        fireEvent.click(toggle)
        expect(toggle.getAttribute("aria-pressed")).toBe("true")
        expect(localStorage.getItem("showThreats")).toBe("1")

        fireEvent.click(toggle)
        expect(toggle.getAttribute("aria-pressed")).toBe("false")
        expect(localStorage.getItem("showThreats")).toBe("0")
    })

    it("flips the board orientation", () => {
        renderMenu()

        expect(context.white[0]).toBe(true)
        fireEvent.click(screen.getByRole("button", { name: "Flip board (F)" }))
        expect(context.white[0]).toBe(false)
    })
})
