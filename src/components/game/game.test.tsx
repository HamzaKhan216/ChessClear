import { beforeEach, describe, expect, it, vi } from "vitest"
import { useEffect, useState } from "react"
import { fireEvent, render, waitFor, act } from "@testing-library/react"
import { AnalyzeContext } from "@/context/analyze"
import type { CustomLine } from "@/context/analyze"
import { ErrorsContext } from "@/context/errors"
import type { PageErrorProps } from "@/context/errors"
import { EngineJobError } from "@/engine/stockfishJob"
import type { move } from "@/engine/stockfish"
import type { OpeningLookup } from "@/engine/openingLookup"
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

vi.mock("./board", async () => {
    const { createElement } = await import("react")

    return {
        default: (props: { analyzeMove: (fen: string, movement: { from: string, to: string }) => void }) => createElement(
            "button",
            {
                type: "button",
                onClick: () => props.analyzeMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", { from: "e2", to: "e4" }),
            },
            "manual move"
        ),
        gameStartSound: { play: () => { } },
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
