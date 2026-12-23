import { beforeEach, describe, expect, it, vi } from "vitest"
import { useContext, useEffect, useState } from "react"
import { fireEvent, render, screen, waitFor, act } from "@testing-library/react"
import { AnalyzeContext, default as AnalyzeContextProvider } from "@/context/analyze"
import type { CustomLine } from "@/context/analyze"
import { ErrorsContext } from "@/context/errors"
import type { PageErrorProps } from "@/context/errors"
import { EngineJobError } from "@/engine/stockfishJob"
import type { move } from "@/engine/stockfish"
import type { OpeningLookup } from "@/engine/openingLookup"
import AnalysisActions from "@/components/menu/analysis/analysisActions"
import Game from "./game"

const engineMocks = vi.hoisted(() => ({
    parsePGN: vi.fn(),
    parsePosition: vi.fn(),
    parseMove: vi.fn(),
    analyze: vi.fn(),
}))

vi.mock("@/engine/stockfish", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/engine/stockfish")>()
    return { ...actual, ...engineMocks }
})

const engineHook = vi.hoisted(() => ({
    status: "loading" as "loading" | "ready" | "error",
    retry: vi.fn(),
    postMessage: vi.fn(),
    workerRef: { current: null as Worker | null },
}))

vi.mock("@/hooks/useStockfish", () => ({
    useStockfish: () => ({
        status: engineHook.status,
        workerRef: engineHook.workerRef,
        postMessage: engineHook.postMessage,
        retry: engineHook.retry,
    }),
}))

const boardMock = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }))

vi.mock("./board", async () => {
    const { createElement } = await import("react")

    return {
        default: (props: { analyzeMove: (fen: string, movement: { from: string, to: string }) => void }) => {
            boardMock.props.push(props as unknown as Record<string, unknown>)
            return createElement(
                "button",
                {
                    type: "button",
                    onClick: () => props.analyzeMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", { from: "e2", to: "e4" }),
                },
                "manual move"
            )
        },
        gameStartSound: { play: () => { } },
    }
})

const clockMock = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }))

vi.mock("./clock", async () => {
    const { createElement } = await import("react")

    return {
        default: (props: Record<string, unknown>) => {
            clockMock.props.push(props)
            return createElement("div", { "data-clock": String(props.white) })
        },
    }
})

const capturedMock = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }))

vi.mock("./capturedPieces", async () => {
    const { createElement } = await import("react")

    return {
        default: (props: Record<string, unknown>) => {
            capturedMock.props.push(props)
            return createElement("span")
        },
    }
})

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

const defaultAnalyze = (AnalyzeContext as unknown as { _currentValue: React.ContextType<typeof AnalyzeContext> })._currentValue
const setErrors = vi.fn()
const resetVariationTree = vi.fn()
const syncOriginalTree = vi.fn()

type GameState = { pageState?: string; customLine?: CustomLine; setData?: (data: { format: "pgn" | "fen"; string: string }) => void }

function toastMessages() {
    return setErrors.mock.calls.map(call => {
        const updater = call[0] as (previous: PageErrorProps[]) => PageErrorProps[]
        const next = updater([])
        return { title: next[0].title, description: next[0].description }
    })
}

function renderGame(options: { data?: { format: "pgn" | "fen"; string: string }; state: GameState }) {
    function Provider() {
        const [pageState, setPageState] = useState<"default" | "loading" | "analyze" | "analyzeCustom" | "playBots">("default")
        const [game, setGame] = useState<move[]>([])
        const [customLine, setCustomLine] = useState<CustomLine>({ moveNumber: -1, moves: [], arrows: {} })
        const [data, setData] = useState(options.data ?? { format: "fen", string: "" })

        useEffect(() => {
            options.state.pageState = pageState
            options.state.customLine = customLine
            options.state.setData = setData
        })

        const value = {
            ...defaultAnalyze,
            data: [data, setData],
            pageState: [pageState, setPageState],
            game: [game, setGame],
            customLine: [customLine, setCustomLine],
            players: [[{ name: "White", elo: "?" }, { name: "Black", elo: "?" }], vi.fn()],
            resetVariationTree,
            syncOriginalTree,
        } as React.ContextType<typeof AnalyzeContext>

        return (
            <AnalyzeContext.Provider value={value}>
                <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
                    <Game />
                </ErrorsContext.Provider>
            </AnalyzeContext.Provider>
        )
    }

    return render(<Provider />)
}

beforeEach(() => {
    engineMocks.parsePGN.mockReset()
    engineMocks.parsePosition.mockReset()
    engineMocks.parseMove.mockReset()
    engineMocks.analyze.mockReset()
    engineHook.status = "loading"
    engineHook.retry.mockReset()
    engineHook.postMessage.mockReset()
    engineHook.workerRef.current = {} as Worker
    setErrors.mockReset()
    resetVariationTree.mockReset()
    syncOriginalTree.mockReset()
    boardMock.props.length = 0
    clockMock.props.length = 0
    capturedMock.props.length = 0
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({}) })))
})

describe("Game opening catalog", () => {
    const CATALOG = { "catalog-key": "King's Pawn Opening" }

    function mockPgnSuccess() {
        engineMocks.parsePGN.mockResolvedValue({
            metadata: { time: 0, players: [{ name: "White", elo: "?" }, { name: "Black", elo: "?" }], result: "*" },
            moves: [],
        })
    }

    it("waits for the opening catalog before parsing a PGN and fetches it once", async () => {
        engineHook.status = "ready"
        mockPgnSuccess()

        let resolveCatalog!: (response: { json: () => Promise<Record<string, string>> }) => void
        const fetchMock = vi.fn(() => new Promise(resolve => {
            resolveCatalog = resolve as typeof resolveCatalog
        }))
        vi.stubGlobal("fetch", fetchMock)

        const state: { pageState?: string; customLine?: CustomLine } = {}
        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
        expect(engineMocks.parsePGN).not.toHaveBeenCalled()

        resolveCatalog({ json: async () => CATALOG })

        await waitFor(() => expect(engineMocks.parsePGN).toHaveBeenCalledTimes(1))

        const lookup = engineMocks.parsePGN.mock.calls[0][3] as OpeningLookup
        expect(lookup.exact.get("catalog-key")).toBe("King's Pawn Opening")
        expect(fetchMock).toHaveBeenCalledTimes(1)
        await waitFor(() => expect(state.pageState).toBe("analyze"))
    })

    it("still analyses a PGN when the catalog fetch fails", async () => {
        engineHook.status = "ready"
        mockPgnSuccess()
        const fetchMock = vi.fn(async () => {
            throw new Error("network down")
        })
        vi.stubGlobal("fetch", fetchMock)

        const state: { pageState?: string; customLine?: CustomLine } = {}
        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(engineMocks.parsePGN).toHaveBeenCalledTimes(1))

        const lookup = engineMocks.parsePGN.mock.calls[0][3] as OpeningLookup
        expect(lookup.exact.size).toBe(0)
        expect(lookup.normalized.size).toBe(0)
        await waitFor(() => expect(state.pageState).toBe("analyze"))
    })
})

describe("Game engine failures", () => {
    it("blocks a PGN submission while the engine is not ready", async () => {
        const state: { pageState?: string; customLine?: CustomLine } = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(toastMessages()).toContainEqual({
            title: "Engine Error",
            description: "The chess engine is not ready. Retry the engine, then submit the analysis again.",
        }))

        expect(engineMocks.parsePGN).not.toHaveBeenCalled()
        expect(state.pageState).toBe("default")
        expect(state.customLine).toEqual({ moveNumber: -1, moves: [], arrows: {} })
    })

    it("blocks a FEN submission while the engine is not ready", async () => {
        const state: { pageState?: string; customLine?: CustomLine } = {}

        renderGame({ data: { format: "fen", string: START_FEN }, state })

        await waitFor(() => expect(toastMessages()).toContainEqual({
            title: "Engine Error",
            description: "The chess engine is not ready. Retry the engine, then submit the analysis again.",
        }))

        expect(engineMocks.parsePosition).not.toHaveBeenCalled()
        expect(state.pageState).toBe("default")
    })

    it("blocks a manual move while the engine is not ready", async () => {
        const state: { pageState?: string; customLine?: CustomLine } = {}

        const { getByText } = renderGame({ state })

        fireEvent.click(getByText("manual move"))

        await waitFor(() => expect(toastMessages()).toContainEqual({
            title: "Engine Error",
            description: "The chess engine is not ready. Retry the engine, then submit the analysis again.",
        }))

        expect(engineMocks.parseMove).not.toHaveBeenCalled()
        expect(state.customLine).toEqual({ moveNumber: -1, moves: [], arrows: {} })
    })

    it("surfaces a terminal engine failure during PGN analysis", async () => {
        engineHook.status = "ready"
        engineMocks.parsePGN.mockRejectedValue(new EngineJobError("timeout", "Engine job timed out"))
        const state: { pageState?: string; customLine?: CustomLine } = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(toastMessages()).toContainEqual({
            title: "Engine Error",
            description: "The chess engine could not complete the analysis. Retry the engine and try again.",
        }))

        expect(state.pageState).toBe("default")
    })

    it("keeps a cancelled analysis silent", async () => {
        engineHook.status = "ready"
        engineMocks.parsePGN.mockRejectedValue(new EngineJobError("aborted", "Engine job aborted"))
        const state: { pageState?: string; customLine?: CustomLine } = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(state.pageState).toBe("default"))

        expect(toastMessages()).toEqual([])
    })

    it("runs a normal PGN analysis when the engine is ready", async () => {
        engineHook.status = "ready"
        engineMocks.parsePGN.mockResolvedValue({
            metadata: { time: 0, players: [{ name: "White", elo: "?" }, { name: "Black", elo: "?" }], result: "*" },
            moves: [],
        })
        const state: { pageState?: string; customLine?: CustomLine } = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(state.pageState).toBe("analyze"))
        expect(engineMocks.parsePGN).toHaveBeenCalled()
        expect(toastMessages()).toEqual([])
    })

    it("shows an engine error panel with a retry action", async () => {
        engineHook.status = "error"
        const state: { pageState?: string; customLine?: CustomLine } = {}

        const { getByText } = renderGame({ state })

        await waitFor(() => expect(getByText("Engine Error")).toBeTruthy())

        fireEvent.click(getByText("Retry engine"))

        expect(engineHook.retry).toHaveBeenCalledTimes(1)
    })
})

describe("Game variation tree boundaries", () => {
    const M0: move = { fen: START_FEN, color: "w", san: "e4" }
    const M1: move = { fen: START_FEN, color: "b", san: "e5" }

    function pgnResult(moves: move[]) {
        return {
            metadata: { time: 0, players: [{ name: "White", elo: "?" }, { name: "Black", elo: "?" }], result: "*" },
            moves,
        }
    }

    it("resets a new PGN before parsing and syncs only after the full game", async () => {
        engineHook.status = "ready"
        let resolvePgn!: (value: ReturnType<typeof pgnResult>) => void
        engineMocks.parsePGN.mockReturnValue(new Promise(resolve => {
            resolvePgn = resolve as typeof resolvePgn
        }))
        const state: GameState = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(engineMocks.parsePGN).toHaveBeenCalledTimes(1))
        expect(resetVariationTree).toHaveBeenCalledWith(1)
        expect(syncOriginalTree).not.toHaveBeenCalled()

        const onMove = engineMocks.parsePGN.mock.calls[0][6] as (moves: move[]) => void
        act(() => onMove([M0]))
        expect(resetVariationTree).toHaveBeenCalledTimes(1)
        expect(syncOriginalTree).not.toHaveBeenCalled()

        act(() => resolvePgn(pgnResult([M0, M1])))

        await waitFor(() => expect(state.pageState).toBe("analyze"))
        expect(resetVariationTree).toHaveBeenCalledTimes(1)
        expect(syncOriginalTree).toHaveBeenCalledWith(2)
    })

    it("resets again for a second PGN with the same move count", async () => {
        engineHook.status = "ready"
        engineMocks.parsePGN.mockResolvedValue(pgnResult([M0, M1]))
        const state: GameState = {}

        renderGame({ data: { format: "pgn", string: "1. e4 e5" }, state })

        await waitFor(() => expect(state.pageState).toBe("analyze"))
        expect(resetVariationTree).toHaveBeenCalledTimes(1)
        expect(syncOriginalTree).toHaveBeenCalledWith(2)

        act(() => state.setData!({ format: "pgn", string: "1. d4 d5" }))

        await waitFor(() => expect(resetVariationTree).toHaveBeenCalledTimes(2))
        await waitFor(() => expect(syncOriginalTree).toHaveBeenCalledTimes(2))
        expect(syncOriginalTree).toHaveBeenLastCalledWith(2)
    })

    it("resets the tree for a FEN analysis", async () => {
        engineHook.status = "ready"
        engineMocks.parsePosition.mockResolvedValue({ fen: START_FEN, color: "w" })
        const state: GameState = {}

        renderGame({ data: { format: "fen", string: START_FEN }, state })

        await waitFor(() => expect(resetVariationTree).toHaveBeenCalledWith(1))
    })
})

describe("Game active path state", () => {
    const POSITION_FEN = "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2"
    const BRANCH_FEN = "rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2"
    const CHECKMATE_FEN = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"

    const E4_SQUARES = [{ row: 6, col: 4 }, { row: 4, col: 4 }]
    const EXD5_SQUARES = [{ row: 4, col: 4 }, { row: 3, col: 3 }]

    const POSITION: move = {
        fen: POSITION_FEN,
        color: "w",
        bestMove: EXD5_SQUARES,
        bestMoveSan: "exd5",
        previousStaticEvals: [["cp", "25"]],
    }

    const EXD5: move = {
        fen: BRANCH_FEN,
        movement: EXD5_SQUARES,
        color: "b",
        capture: "p",
        san: "exd5",
        bestMove: [{ row: 1, col: 2 }, { row: 2, col: 2 }],
        bestMoveSan: "Nf6",
        previousStaticEvals: [["cp", "30"], ["cp", "25"]],
        moveRating: "good",
    }

    const E4: move = {
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
        movement: E4_SQUARES,
        color: "b",
        san: "e4",
        bestMove: [{ row: 1, col: 4 }, { row: 2, col: 4 }],
        bestMoveSan: "e5",
        previousStaticEvals: [["cp", "15"], ["cp", "20"]],
    }

    function renderWithProvider() {
        const api: { ctx: React.ContextType<typeof AnalyzeContext> | null } = { ctx: null }

        function Harness() {
            api.ctx = useContext(AnalyzeContext)
            return null
        }

        render(
            <AnalyzeContextProvider>
                <Harness />
                <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
                    <Game />
                    <AnalysisActions />
                </ErrorsContext.Provider>
            </AnalyzeContextProvider>
        )

        return api
    }

    function boardProps() {
        return boardMock.props[boardMock.props.length - 1] as {
            fen?: string
            bestMove?: unknown
            previousBestMove?: unknown
            previousStaticEvals?: unknown
            capture?: unknown
            result?: string
            gameEnded?: boolean
            arrows?: unknown[]
            pushArrow: (arrow: { row: number, col: number }[]) => void
            cleanArrows: () => void
            analyzeMove: (fen: string, movement: { from: string, to: string }, sacrifice: boolean, evaluations: string[][], animation: boolean) => void
        }
    }

    function clockMoving(white: boolean) {
        const matching = clockMock.props.filter(props => props.white === white)
        return matching[matching.length - 1]?.colorMoving
    }

    function capturedFor(white: boolean) {
        const matching = capturedMock.props.filter(props => props.white === white)
        return matching[matching.length - 1]?.pieces
    }

    it("shows the active path position, evaluation, captures, clock, and restores them when navigating", async () => {
        engineHook.status = "ready"
        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION]))
        act(() => api.ctx!.syncOriginalTree(1))
        act(() => api.ctx!.selectNode("original-1"))

        expect(boardProps().fen).toBe(POSITION_FEN)
        expect(boardProps().bestMove).toEqual(POSITION.bestMove)

        act(() => api.ctx!.addVariationChild("original-1", EXD5, "engine"))

        expect(boardProps().fen).toBe(BRANCH_FEN)
        expect(boardProps().bestMove).toEqual(EXD5.bestMove)
        expect(boardProps().previousBestMove).toEqual(POSITION.bestMove)
        expect(boardProps().previousStaticEvals).toEqual(EXD5.previousStaticEvals)
        expect(boardProps().capture).toBe("p")
        expect(boardProps().result).toBe("")
        expect(boardProps().gameEnded).toBe(false)
        expect(clockMoving(true)).toBe("b")
        expect(capturedFor(true)).toEqual(["p"])

        act(() => api.ctx!.customLine[1]({ moveNumber: 0, moves: [{ fen: START_FEN, color: "w" }], arrows: {} }))

        expect(boardProps().fen).toBe(BRANCH_FEN)

        act(() => api.ctx!.gameController.back())

        expect(boardProps().fen).toBe(POSITION_FEN)
        expect(boardProps().bestMove).toEqual(POSITION.bestMove)
        expect(boardProps().previousBestMove).toBeUndefined()
        expect(boardProps().capture).toBeUndefined()
        expect(clockMoving(true)).toBe("w")
        expect(capturedFor(true)).toEqual([])

        act(() => api.ctx!.gameController.forward())

        expect(boardProps().fen).toBe(BRANCH_FEN)
        expect(boardProps().capture).toBe("p")
    })

    it("uses the original result only at the original terminal node", async () => {
        engineHook.status = "ready"
        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION, E4]))
        act(() => api.ctx!.result[1]("1-0"))
        act(() => api.ctx!.syncOriginalTree(2))

        act(() => api.ctx!.selectNode("original-1"))

        expect(boardProps().result).toBe("")
        expect(boardProps().gameEnded).toBe(false)

        act(() => api.ctx!.selectNode("original-2"))

        expect(boardProps().result).toBe("1-0")
        expect(boardProps().gameEnded).toBe(true)
    })

    it("derives a branch terminal result from the branch FEN", async () => {
        engineHook.status = "ready"
        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION]))
        act(() => api.ctx!.syncOriginalTree(1))
        act(() => api.ctx!.selectNode("original-1"))

        const MATE: move = {
            fen: CHECKMATE_FEN,
            color: "w",
            san: "Qh4#",
            previousStaticEvals: [["mate", "0"]],
        }

        act(() => api.ctx!.addVariationChild("original-1", MATE, "engine"))

        expect(boardProps().result).toBe("0-1")
        expect(boardProps().gameEnded).toBe(true)
    })

    it("plays the engine's best move from the displayed position", async () => {
        engineHook.status = "ready"
        const ENGINE_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
        const NF3_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2"
        const ENGINE_POSITION: move = {
            fen: ENGINE_FEN,
            color: "w",
            bestMove: [{ row: 0, col: 6 }, { row: 2, col: 5 }],
            bestMoveSan: "Nf3",
            previousStaticEvals: [["cp", "20"]],
        }
        const NF3: move = {
            fen: NF3_FEN,
            movement: [{ row: 0, col: 6 }, { row: 2, col: 5 }],
            color: "b",
            san: "Nf3",
            previousStaticEvals: [["cp", "30"], ["cp", "20"]],
        }

        let resolveAnalysis!: (value: move) => void
        engineMocks.parseMove.mockReturnValue(new Promise(resolve => {
            resolveAnalysis = resolve as typeof resolveAnalysis
        }))

        const api = renderWithProvider()
        act(() => api.ctx!.game[1]([ENGINE_POSITION]))
        act(() => api.ctx!.syncOriginalTree(1))
        act(() => api.ctx!.selectNode("original-1"))

        const bestMoveButton = screen.getByRole("button", { name: /best move/i })
        expect(bestMoveButton.hasAttribute("disabled")).toBe(false)

        await act(async () => {
            fireEvent.click(bestMoveButton)
        })

        expect(engineMocks.parseMove).toHaveBeenCalledTimes(1)
        expect(engineMocks.parseMove.mock.calls[0][2]).toMatchObject({ from: "g1", to: "f3", san: "Nf3" })

        await act(async () => {
            resolveAnalysis(NF3)
        })

        await waitFor(() => expect(api.ctx!.activeNodeId).not.toBe("original-1"))
        expect(api.ctx!.variationTree.nodes[api.ctx!.activeNodeId].kind).toBe("user")
        expect(api.ctx!.activeMoves[api.ctx!.activeMoves.length - 1].san).toBe("Nf3")
    })

    it("uses the displayed position's best move instead of the following move's best move", async () => {
        engineHook.status = "ready"
        const INITIAL: move = {
            fen: START_FEN,
            color: "w",
            bestMove: [{ row: 1, col: 4 }, { row: 3, col: 4 }],
            bestMoveSan: "e4",
            previousStaticEvals: [["cp", "20"]],
        }
        const AFTER_E4: move = {
            fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
            movement: [{ row: 1, col: 4 }, { row: 3, col: 4 }],
            color: "b",
            san: "e4",
            bestMove: [{ row: 6, col: 4 }, { row: 4, col: 4 }],
            bestMoveSan: "e5",
            previousStaticEvals: [["cp", "30"], ["cp", "20"]],
        }

        let resolveAnalysis!: (value: move) => void
        engineMocks.parseMove.mockReturnValue(new Promise(resolve => {
            resolveAnalysis = resolve as typeof resolveAnalysis
        }))

        const api = renderWithProvider()
        act(() => api.ctx!.game[1]([INITIAL, AFTER_E4]))
        act(() => api.ctx!.syncOriginalTree(2))
        act(() => api.ctx!.selectNode("original-1"))

        const bestMoveButton = screen.getByRole("button", { name: /best move/i })
        expect(bestMoveButton.textContent).toContain("e4")
        expect(bestMoveButton.textContent).not.toContain("e5")

        await act(async () => {
            fireEvent.click(bestMoveButton)
        })

        expect(engineMocks.parseMove).toHaveBeenCalledTimes(1)
        expect(engineMocks.parseMove.mock.calls[0][2]).toMatchObject({ from: "e2", to: "e4", san: "e4" })

        await act(async () => {
            resolveAnalysis(AFTER_E4)
        })

        await waitFor(() => expect(api.ctx!.activeNodeId).not.toBe("original-1"))
        expect(api.ctx!.activeMoves[api.ctx!.activeMoves.length - 1].san).toBe("e4")
    })

    it("reverts a Black miss with Black's best move and continues the original game", async () => {
        engineHook.status = "ready"
        const AFTER_E4_FEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
        const AFTER_F6_FEN = "rnbqkbnr/ppppp1pp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
        const AFTER_E5_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"

        const START_POSITION: move = {
            fen: START_FEN,
            color: "w",
            bestMove: [{ row: 1, col: 4 }, { row: 3, col: 4 }],
            bestMoveSan: "e4",
            previousStaticEvals: [["cp", "20"]],
        }
        const WHITE_E4: move = {
            fen: AFTER_E4_FEN,
            movement: [{ row: 1, col: 4 }, { row: 3, col: 4 }],
            color: "b",
            san: "e4",
            bestMove: [{ row: 6, col: 4 }, { row: 4, col: 4 }],
            bestMoveSan: "e5",
            previousStaticEvals: [["cp", "30"], ["cp", "20"]],
        }
        const BLACK_MISS_F6: move = {
            fen: AFTER_F6_FEN,
            movement: [{ row: 6, col: 5 }, { row: 5, col: 5 }],
            color: "w",
            san: "f6",
            moveRating: "miss",
            bestMove: [{ row: 1, col: 3 }, { row: 3, col: 3 }],
            bestMoveSan: "d4",
            previousStaticEvals: [["cp", "30"], ["cp", "30"], ["cp", "20"]],
        }
        const BLACK_BEST_E5: move = {
            fen: AFTER_E5_FEN,
            movement: [{ row: 6, col: 4 }, { row: 4, col: 4 }],
            color: "w",
            san: "e5",
            previousStaticEvals: [["cp", "30"], ["cp", "30"], ["cp", "20"]],
        }

        let resolveAnalysis!: (value: move) => void
        engineMocks.parseMove.mockReturnValue(new Promise(resolve => {
            resolveAnalysis = resolve as typeof resolveAnalysis
        }))

        const api = renderWithProvider()
        act(() => api.ctx!.game[1]([START_POSITION, WHITE_E4, BLACK_MISS_F6]))
        act(() => api.ctx!.syncOriginalTree(3))
        act(() => api.ctx!.selectNode("original-3"))

        const bestMoveButton = screen.getByRole("button", { name: /best move/i })
        expect(bestMoveButton.textContent).toContain("e5")
        expect(bestMoveButton.textContent).not.toContain("d4")

        await act(async () => {
            fireEvent.click(bestMoveButton)
        })

        expect(engineMocks.parseMove).toHaveBeenCalledTimes(1)
        expect(engineMocks.parseMove.mock.calls[0][2]).toMatchObject({ from: "e7", to: "e5", san: "e5" })

        await act(async () => {
            resolveAnalysis(BLACK_BEST_E5)
        })

        await waitFor(() => expect(api.ctx!.activeNodeId).not.toBe("original-3"))
        expect(api.ctx!.variationTree.nodes[api.ctx!.activeNodeId].parentId).toBe("original-2")
        expect(api.ctx!.activeMoves[api.ctx!.activeMoves.length - 1].san).toBe("e5")

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: /^continue$/i }))
        })

        expect(api.ctx!.activeNodeId).toBe("original-3")
        expect(api.ctx!.activeMoves[api.ctx!.activeMoves.length - 1].san).toBe("f6")
    })

    it("shows Continue on a variation and returns to the original game", () => {
        engineHook.status = "ready"
        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION, E4]))
        act(() => api.ctx!.syncOriginalTree(2))
        act(() => api.ctx!.selectNode("original-1"))
        expect(screen.queryByRole("button", { name: /^continue$/i })).toBeNull()

        let branchId = ""
        act(() => {
            branchId = api.ctx!.addVariationChild("original-1", EXD5, "user")
        })
        expect(api.ctx!.activeNodeId).toBe(branchId)

        fireEvent.click(screen.getByRole("button", { name: /^continue$/i }))

        expect(api.ctx!.activeNodeId).toBe("original-2")
        expect(api.ctx!.activeMoves).toEqual([POSITION, E4])
        expect(screen.queryByRole("button", { name: /^continue$/i })).toBeNull()
    })

    it("stores arrows per node and keeps siblings separate", () => {
        engineHook.status = "ready"
        const api = renderWithProvider()
        const arrowA = [{ row: 4, col: 4 }, { row: 3, col: 3 }]
        const arrowB = [{ row: 1, col: 1 }, { row: 2, col: 2 }]

        act(() => api.ctx!.game[1]([POSITION, E4]))
        act(() => api.ctx!.syncOriginalTree(2))
        act(() => api.ctx!.selectNode("original-1"))

        act(() => boardProps().pushArrow(arrowA))
        expect(boardProps().arrows).toEqual([arrowA])

        let firstBranch = ""
        let secondBranch = ""
        act(() => { firstBranch = api.ctx!.addVariationChild("original-1", EXD5, "engine") })
        expect(firstBranch).not.toBe("")
        expect(boardProps().arrows).toEqual([])

        act(() => boardProps().pushArrow(arrowB))
        expect(boardProps().arrows).toEqual([arrowB])

        act(() => { secondBranch = api.ctx!.addVariationChild("original-1", { ...EXD5, fen: CHECKMATE_FEN, capture: undefined }, "user") })
        expect(boardProps().arrows).toEqual([])

        act(() => api.ctx!.selectNode(firstBranch))
        expect(boardProps().arrows).toEqual([arrowB])

        act(() => api.ctx!.selectNode(secondBranch))
        expect(boardProps().arrows).toEqual([])

        act(() => api.ctx!.selectNode(firstBranch))
        act(() => boardProps().cleanArrows())
        expect(boardProps().arrows).toEqual([])

        act(() => api.ctx!.selectNode("original-1"))
        expect(boardProps().arrows).toEqual([arrowA])
    })

    const USER_E4: move = {
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
        movement: E4_SQUARES,
        color: "b",
        san: "e4",
        bestMoveSan: "e5",
        previousStaticEvals: [["cp", "15"], ["cp", "20"]],
    }

    it("creates the user branch only after manual analysis succeeds", async () => {
        engineHook.status = "ready"
        let resolveAnalysis!: (value: move) => void
        engineMocks.parseMove.mockReturnValue(new Promise(resolve => {
            resolveAnalysis = resolve as typeof resolveAnalysis
        }))

        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION]))
        act(() => api.ctx!.syncOriginalTree(1))
        act(() => api.ctx!.selectNode("original-1"))

        const baselineNodes = Object.keys(api.ctx!.variationTree.nodes)
        const baselineActive = api.ctx!.activeNodeId
        const baselineGameLength = api.ctx!.game[0].length

        await act(async () => {
            boardProps().analyzeMove(START_FEN, { from: "e2", to: "e4" }, false, [], true)
        })

        expect(Object.keys(api.ctx!.variationTree.nodes)).toEqual(baselineNodes)
        expect(api.ctx!.activeNodeId).toBe(baselineActive)

        await act(async () => {
            resolveAnalysis(USER_E4)
        })

        const userNodeId = baselineActive + ":child:0"

        await waitFor(() => expect(api.ctx!.activeNodeId).toBe(userNodeId))

        const node = api.ctx!.variationTree.nodes[userNodeId]

        expect(node.kind).toBe("user")
        expect(node.kind === "user" ? node.move : undefined).toEqual(USER_E4)
        expect(api.ctx!.variationTree.nodes[baselineActive].kind).toBe("original")
        expect(api.ctx!.game[0]).toHaveLength(baselineGameLength)
    })

    it("keeps the active node and child count when manual analysis fails", async () => {
        engineHook.status = "ready"
        let rejectAnalysis!: (error: Error) => void
        engineMocks.parseMove.mockReturnValue(new Promise((_resolve, reject) => {
            rejectAnalysis = reject
        }))

        const api = renderWithProvider()

        act(() => api.ctx!.game[1]([POSITION]))
        act(() => api.ctx!.syncOriginalTree(1))
        act(() => api.ctx!.selectNode("original-1"))

        const baselineNodes = Object.keys(api.ctx!.variationTree.nodes)
        const baselineActive = api.ctx!.activeNodeId

        await act(async () => {
            boardProps().analyzeMove(START_FEN, { from: "e2", to: "e4" }, false, [], true)
        })

        await act(async () => {
            rejectAnalysis(new EngineJobError("worker-error", "boom"))
        })

        expect(Object.keys(api.ctx!.variationTree.nodes)).toEqual(baselineNodes)
        expect(api.ctx!.activeNodeId).toBe(baselineActive)
    })

    describe("bot move append", () => {
        const START: move = { fen: START_FEN, color: "w", previousStaticEvals: [["cp", "15"]] }
        const ANALYZED_E4: move = {
            fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
            movement: [{ row: 6, col: 4 }, { row: 4, col: 4 }],
            color: "b",
            san: "e4",
            bestMoveSan: "e5",
            previousStaticEvals: [["cp", "10"], ["cp", "15"]],
        }

        function renderBotGame() {
            const api: { ctx: React.ContextType<typeof AnalyzeContext> | null } = { ctx: null }

            function Harness() {
                api.ctx = useContext(AnalyzeContext)
                return null
            }

            render(
                <AnalyzeContextProvider initialPageState="playBots">
                    <Harness />
                    <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
                        <Game />
                    </ErrorsContext.Provider>
                </AnalyzeContextProvider>
            )

            return api
        }

        it("appends an analyzed bot move to the game and the original tree together", async () => {
            engineHook.status = "ready"
            let resolveAnalysis!: (value: move) => void
            engineMocks.parseMove.mockReturnValue(new Promise(resolve => {
                resolveAnalysis = resolve as typeof resolveAnalysis
            }))

            const api = renderBotGame()

            act(() => api.ctx!.game[1]([START]))

            await act(async () => {
                boardProps().analyzeMove(START_FEN, { from: "e2", to: "e4" }, false, [], true)
            })

            await act(async () => {
                resolveAnalysis(ANALYZED_E4)
            })

            expect(api.ctx!.game[0]).toHaveLength(2)
            expect(api.ctx!.game[0][1]).toMatchObject(ANALYZED_E4)
            expect(Object.keys(api.ctx!.variationTree.nodes)).toEqual(["original-0", "original-1", "original-2"])
            expect(api.ctx!.activeNodeId).toBe("original-2")
            expect(api.ctx!.moveNumber[0]).toBe(1)
            expect(api.ctx!.activeMoves).toHaveLength(2)
            expect(api.ctx!.activeMoves[0]).toEqual(START)
            expect(api.ctx!.activeMoves[1]).toMatchObject(ANALYZED_E4)
        })
    })
})
