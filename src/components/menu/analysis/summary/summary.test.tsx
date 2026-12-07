import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ContextType } from "react"
import { ConfigContext } from "@/context/config"
import { AnalyzeContext } from "@/context/analyze"
import type { move } from "@/engine/stockfish"
import Summary from "./summary"

const aiMocks = vi.hoisted(() => ({ getAIExplanations: vi.fn() }))

vi.mock("@/engine/aiCoach", () => ({ getAIExplanations: aiMocks.getAIExplanations }))

vi.mock("../gameChart", () => ({ default: () => null }))
vi.mock("./ratingCount", () => ({ default: () => null }))
vi.mock("./playersAccuracy", () => ({ default: () => null, accuracyPhases: {} }))
vi.mock("./gameRating", () => ({ default: () => null }))

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

const MOVES: move[] = [{
    fen: START_FEN,
    color: "w",
    san: "e4",
    moveRating: "blunder",
    previousStaticEvals: [["cp", "-20"], ["cp", "10"]],
}]

const PLAYERS = [{ name: "White Player", elo: "1500" }, { name: "Black Player", elo: "1500" }]

class FakeResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
}

function renderSummary() {
    const setTab = vi.fn()
    const setGame = vi.fn()

    const configValue = {
        groqApiKey: ["test-key", vi.fn()],
        geminiApiKey: ["", vi.fn()],
        aiProvider: ["groq", vi.fn()],
        aiMode: ["advanced", vi.fn()],
        aiModel: [{ groq: "", gemini: "" }, vi.fn()],
    } as unknown as ContextType<typeof ConfigContext>

    const analyzeValue = {
        game: [[], setGame],
        tab: ["analyze", setTab],
    } as unknown as ContextType<typeof AnalyzeContext>

    const utils = render(
        <ConfigContext.Provider value={configValue}>
            <AnalyzeContext.Provider value={analyzeValue}>
                <Summary
                    moves={MOVES}
                    container={document.createElement("div")}
                    players={PLAYERS}
                    moveNumber={0}
                    setMoveNumber={vi.fn()}
                    setAnimation={vi.fn()}
                    setForward={vi.fn()}
                />
            </AnalyzeContext.Provider>
        </ConfigContext.Provider>
    )

    return { ...utils, setTab, setGame }
}

function startReview() {
    fireEvent.click(screen.getByRole("button", { name: /Get AI Insights/i }))
    fireEvent.click(screen.getByRole("button", { name: /Play as White/ }))
}

function activeSignal(): AbortSignal {
    const options = aiMocks.getAIExplanations.mock.calls[0][2] as { signal: AbortSignal }
    return options.signal
}

beforeEach(() => {
    aiMocks.getAIExplanations.mockReset()
    vi.stubGlobal("ResizeObserver", FakeResizeObserver)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe("Summary AI review", () => {
    it("disables Get AI Insights and offers Cancel insights while loading", () => {
        aiMocks.getAIExplanations.mockReturnValue(new Promise(() => { }))

        renderSummary()
        startReview()

        expect(screen.getByRole("button", { name: /Get AI Insights/i }).hasAttribute("disabled")).toBe(true)
        expect(screen.getByRole("button", { name: "Cancel insights" })).toBeTruthy()
    })

    it("cancels the active request and shows the canceled text", () => {
        aiMocks.getAIExplanations.mockReturnValue(new Promise(() => { }))

        renderSummary()
        startReview()

        const signal = activeSignal()
        expect(signal.aborted).toBe(false)

        fireEvent.click(screen.getByRole("button", { name: "Cancel insights" }))

        expect(signal.aborted).toBe(true)
        expect(screen.getByText("AI insights canceled.")).toBeTruthy()
    })

    it("shows the provider failure message inline", async () => {
        let rejectReview!: (error: Error) => void
        aiMocks.getAIExplanations.mockReturnValue(new Promise((_resolve, reject) => {
            rejectReview = reject
        }))

        renderSummary()
        startReview()

        await act(async () => {
            rejectReview(new Error("quota exceeded"))
        })

        await waitFor(() => expect(screen.getByText(/AI insights failed: quota exceeded/)).toBeTruthy())
    })

    it("shows the success text and switches to the moves tab after 1500 ms", async () => {
        aiMocks.getAIExplanations.mockResolvedValue({ 0: "Nice move." })

        const { setTab } = renderSummary()
        startReview()

        await waitFor(() => expect(screen.getByText("AI insights generated.")).toBeTruthy())
        expect(setTab).not.toHaveBeenCalled()

        await waitFor(() => expect(setTab).toHaveBeenCalledWith("moves"), { timeout: 3000 })
    })

    it("aborts the active request on unmount", () => {
        aiMocks.getAIExplanations.mockReturnValue(new Promise(() => { }))

        const { unmount } = renderSummary()
        startReview()

        const signal = activeSignal()
        unmount()

        expect(signal.aborted).toBe(true)
    })
})
