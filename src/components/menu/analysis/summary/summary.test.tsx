import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StrictMode, type ComponentProps, type ContextType } from "react"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { ConfigContext } from "@/context/config"
import { AnalyzeContext } from "@/context/analyze"
import type { move } from "@/engine/stockfish"
import type { VariationNode } from "@/engine/variations"
import Summary from "./summary"

const aiMocks = vi.hoisted(() => ({ getAIExplanations: vi.fn() }))
const chartMock = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }))
const accuracyMock = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }))

vi.mock("@/engine/aiCoach", () => ({ getAIExplanations: aiMocks.getAIExplanations }))

vi.mock("../gameChart", () => ({
    default: (props: Record<string, unknown>) => {
        chartMock.props = props
        return null
    },
}))
vi.mock("./ratingCount", () => ({ default: () => null }))
vi.mock("./playersAccuracy", () => ({
    default: (props: Record<string, unknown>) => {
        accuracyMock.props = props
        return null
    },
    accuracyPhases: {},
}))
vi.mock("./gameRating", () => ({ default: () => null }))

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
const BRANCH_FEN = "rnbqkb1r/pppppppp/5n2/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2"

const ORIGINAL: move[] = [
    { fen: START_FEN, color: "w", bestMoveSan: "d4", previousStaticEvals: [["cp", "20"]] },
    { fen: START_FEN, color: "b", san: "e4", moveRating: "blunder", bestMoveSan: "e5", previousStaticEvals: [["cp", "-20"], ["cp", "10"]] },
    { fen: START_FEN, color: "w", san: "e5", moveRating: "good", previousStaticEvals: [["cp", "-15"], ["cp", "-20"]] },
]

const BRANCH_MOVE: move = {
    fen: BRANCH_FEN,
    color: "w",
    san: "Nf6",
    moveRating: "mistake",
    capture: "p",
    previousStaticEvals: [["cp", "30"], ["cp", "10"]],
}

const ROOT: VariationNode = { id: "original-0", kind: "original", parentId: null, childIds: ["original-1"], activeChildId: "original-1", arrows: [], moveIndex: -1 }
const ORIGINAL_1: VariationNode = { id: "original-1", kind: "original", parentId: "original-0", childIds: ["original-2"], activeChildId: "original-2", arrows: [], moveIndex: 0 }
const ORIGINAL_2: VariationNode = { id: "original-2", kind: "original", parentId: "original-1", childIds: ["original-2:child:0"], activeChildId: "original-2:child:0", arrows: [], moveIndex: 1 }
const BRANCH: VariationNode = { id: "original-2:child:0", kind: "engine", parentId: "original-2", childIds: [], activeChildId: null, arrows: [], move: BRANCH_MOVE }

const ACTIVE_PATH = [ROOT, ORIGINAL_1, ORIGINAL_2, BRANCH]
const ACTIVE_MOVES = [ORIGINAL[0], ORIGINAL[1], BRANCH_MOVE]

const PLAYERS = [{ name: "White Player", elo: "1500" }, { name: "Black Player", elo: "1500" }]

class FakeResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
}

function renderSummary(overrides: Partial<ComponentProps<typeof Summary>> = {}, options: { strict?: boolean } = {}) {
    const setTab = vi.fn()
    const setGame = vi.fn()
    const replaceNodeMove = vi.fn()
    const selectPathIndex = vi.fn()
    const selectNode = vi.fn()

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
        replaceNodeMove,
        selectPathIndex,
        selectNode,
    } as unknown as ContextType<typeof AnalyzeContext>

    const props: ComponentProps<typeof Summary> = {
        moves: ORIGINAL,
        activePath: ACTIVE_PATH,
        activeMoves: ACTIVE_MOVES,
        activeNodeId: BRANCH.id,
        container: document.createElement("div"),
        players: PLAYERS,
        setAnimation: vi.fn(),
        setForward: vi.fn(),
        ...overrides,
    }

    const tree = (
        <ConfigContext.Provider value={configValue}>
            <AnalyzeContext.Provider value={analyzeValue}>
                <Summary {...props} />
            </AnalyzeContext.Provider>
        </ConfigContext.Provider>
    )

    const utils = render(options.strict ? <StrictMode>{tree}</StrictMode> : tree)

    return { ...utils, setTab, setGame, replaceNodeMove, selectPathIndex, selectNode }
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
    chartMock.props = null
    accuracyMock.props = null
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

    it("starts a review after the strict-mode effect cycle disposes its first controller", () => {
        aiMocks.getAIExplanations.mockReturnValue(new Promise(() => { }))

        renderSummary({}, { strict: true })
        startReview()

        expect(aiMocks.getAIExplanations).toHaveBeenCalledTimes(1)
    })
})

describe("Summary active path", () => {
    it("drives the chart from the active path while accuracy keeps the original game", () => {
        const { selectPathIndex } = renderSummary()

        expect(chartMock.props?.moves).toEqual(ACTIVE_MOVES)
        expect(chartMock.props?.moveNumber).toBe(2)
        expect(accuracyMock.props?.moves).toEqual(ORIGINAL)

        act(() => (chartMock.props?.setMoveNumber as (moveNumber: number) => void)(1))

        expect(selectPathIndex).toHaveBeenCalledWith(2)
    })

    it("shows the whole game on the chart when the path sits at the first position", () => {
        const { selectNode, selectPathIndex } = renderSummary({
            activePath: [ROOT, ORIGINAL_1],
            activeMoves: [ORIGINAL[0]],
            activeNodeId: "original-1",
        })

        expect(chartMock.props?.moves).toEqual(ORIGINAL)
        expect(chartMock.props?.moveNumber).toBe(0)

        act(() => (chartMock.props?.setMoveNumber as (moveNumber: number) => void)(1))

        expect(selectNode).toHaveBeenCalledWith("original-2")
        expect(selectPathIndex).not.toHaveBeenCalled()
    })

    it("reviews the whole game when the active path sits at the first position", () => {
        const alert = vi.spyOn(window, "alert").mockImplementation(() => { })
        aiMocks.getAIExplanations.mockReturnValue(new Promise(() => { }))

        renderSummary({ activePath: [ROOT, ORIGINAL_1], activeMoves: [ORIGINAL[0]], activeNodeId: "original-1" })
        startReview()

        expect(alert).not.toHaveBeenCalled()
        expect(aiMocks.getAIExplanations.mock.calls[0][1]).toEqual([
            {
                moveIndex: 2,
                san: "e4",
                rating: "blunder",
                evalBefore: "10",
                evalAfter: "-20",
                bestMove: "d4",
                fen: START_FEN,
                playedBy: "User",
                capturedPiece: undefined,
            },
        ])

        alert.mockRestore()
    })

    it("reviews significant active-path moves and maps each explanation to its own node", async () => {
        aiMocks.getAIExplanations.mockResolvedValue({ 2: "Original comment", 3: "Branch comment" })

        const { setGame, replaceNodeMove } = renderSummary()
        startReview()

        expect(aiMocks.getAIExplanations.mock.calls[0][1]).toEqual([
            {
                moveIndex: 2,
                san: "e4",
                rating: "blunder",
                evalBefore: "10",
                evalAfter: "-20",
                bestMove: "d4",
                fen: START_FEN,
                playedBy: "User",
                capturedPiece: undefined,
            },
            {
                moveIndex: 3,
                san: "Nf6",
                rating: "mistake",
                evalBefore: "10",
                evalAfter: "30",
                bestMove: "e5",
                fen: BRANCH_FEN,
                playedBy: "Opponent",
                capturedPiece: "Pawn",
            },
        ])

        await waitFor(() => expect(screen.getByText("AI insights generated.")).toBeTruthy())

        expect(replaceNodeMove).toHaveBeenCalledWith(BRANCH.id, { ...BRANCH_MOVE, aiComment: "Branch comment" })

        const updateGame = setGame.mock.calls[0][0] as (moves: move[]) => move[]
        const updatedGame = updateGame(ORIGINAL)

        expect(updatedGame[1].aiComment).toBe("Original comment")
        expect(updatedGame.some(move => move.aiComment === "Branch comment")).toBe(false)
    })
})

describe("Menu active-path wiring", () => {
    it("no longer writes the legacy move-number tuple", () => {
        const menuSource = readFileSync(resolve(process.cwd(), "src/components/menu/menu.tsx"), "utf8")

        expect(menuSource).not.toContain("setMoveNumber")
        expect(menuSource).not.toContain("[moveNumber, setMoveNumber]")
    })
})
