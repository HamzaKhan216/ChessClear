import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { EngineJobError, getEngineJobRunner } from "./stockfishJob"
import { analyze } from "./stockfish"

class FakeWorker {
    posted: string[] = []
    private messageListeners: ((event: MessageEvent) => void)[] = []
    private errorListeners: ((event: Event) => void)[] = []

    postMessage(message: string) {
        this.posted.push(message)
    }

    addEventListener(type: string, listener: (event: never) => void) {
        if (type === "message") this.messageListeners.push(listener as (event: MessageEvent) => void)
        else if (type === "error") this.errorListeners.push(listener as (event: Event) => void)
    }

    removeEventListener(type: string, listener: (event: never) => void) {
        if (type === "message") this.messageListeners = this.messageListeners.filter(entry => entry !== listener)
        else if (type === "error") this.errorListeners = this.errorListeners.filter(entry => entry !== listener)
    }

    emit(line: string) {
        for (const listener of [...this.messageListeners]) listener({ data: line } as MessageEvent)
    }

    fail() {
        for (const listener of [...this.errorListeners]) listener(new Event("error"))
    }

    get goCommands() {
        return this.posted.filter(message => message.startsWith("go "))
    }
}

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function suppress<T>(promise: Promise<T>): Promise<T> {
    promise.catch(() => { })
    return promise
}

let worker: FakeWorker
let runner: ReturnType<typeof getEngineJobRunner>

beforeEach(() => {
    vi.useFakeTimers()
    worker = new FakeWorker()
    runner = getEngineJobRunner(worker as unknown as Worker)
})

afterEach(() => {
    vi.useRealTimers()
})

describe("EngineJobRunner", () => {
    it("posts one search and resolves with the best move and evaluation", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ positionFen: START_FEN, goCommand: "go depth 10" }, controller.signal))

        expect(worker.posted).toContain(`position fen ${START_FEN}`)
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("info depth 10 score cp 24 nodes 100")
        worker.emit("bestmove e2e4")

        await expect(result).resolves.toEqual({
            bestMove: [{ col: 4, row: 1 }, { col: 4, row: 3 }],
            staticEval: ["cp", "24"],
        })
    })

    it("resolves a terminal empty search with an empty best move", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 1" }, controller.signal))

        worker.emit("bestmove (none)")

        await expect(result).resolves.toEqual({ bestMove: [], staticEval: ["cp", "0"] })
    })

    it("keeps the promotion from the terminal line", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 1" }, controller.signal))

        worker.emit("bestmove e7e8q")

        const resolved = await result
        expect(resolved.promotion).toBe("q")
    })

    it("uses the last score of a multi-score payload", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 1" }, controller.signal))

        worker.emit("info depth 1 score cp 50")
        worker.emit("info depth 2 score cp 12")
        worker.emit("bestmove e2e4")

        await expect(result).resolves.toMatchObject({ staticEval: ["cp", "12"] })
    })

    it("supersedes an active search and waits for both drain facts", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })
        expect(worker.posted).toContain("stop")
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("readyok")
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("bestmove e2e4")
        expect(worker.goCommands).toEqual(["go depth 10", "go depth 20"])

        worker.emit("bestmove d2d4")
        await expect(second).resolves.toMatchObject({
            bestMove: [{ col: 3, row: 1 }, { col: 3, row: 3 }],
        })
    })

    it("does not release a pending request on a terminal bestmove before readyok", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })

        worker.emit("bestmove e2e4")
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("readyok")
        expect(worker.goCommands).toEqual(["go depth 10", "go depth 20"])

        worker.emit("bestmove d2d4")
        await expect(second).resolves.toMatchObject({ bestMove: [{ col: 3, row: 1 }, { col: 3, row: 3 }] })
    })

    it("rejects the older pending request when a third request arrives while draining", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))
        const third = suppress(runner.run({ goCommand: "go depth 30" }, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })
        await expect(second).rejects.toMatchObject({ code: "superseded" })

        worker.emit("readyok")
        worker.emit("bestmove e2e4")

        expect(worker.goCommands).toEqual(["go depth 10", "go depth 30"])

        worker.emit("bestmove c2c4")
        await expect(third).resolves.toMatchObject({ bestMove: [{ col: 2, row: 1 }, { col: 2, row: 3 }] })
    })

    it("rejects an aborted active search and leaves the runner draining", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))

        controller.abort()

        await expect(first).rejects.toMatchObject({ code: "aborted" })
        expect(worker.posted).toContain("stop")

        const nextController = new AbortController()
        const second = suppress(runner.run({ goCommand: "go depth 20" }, nextController.signal))
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("bestmove e2e4")
        worker.emit("readyok")

        expect(worker.goCommands).toEqual(["go depth 10", "go depth 20"])

        worker.emit("bestmove d2d4")
        await expect(second).resolves.toMatchObject({ bestMove: [{ col: 3, row: 1 }, { col: 3, row: 3 }] })
    })

    it("rejects a timed-out active search with a timeout code", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(result).rejects.toMatchObject({ code: "timeout" })
        expect(worker.posted).toContain("stop")
    })

    it("honours a request timeout override", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 10", timeoutMs: 250 }, controller.signal))

        await vi.advanceTimersByTimeAsync(250)

        await expect(result).rejects.toMatchObject({ code: "timeout" })
    })

    it("rejects only the aborted pending request", async () => {
        const controller = new AbortController()
        const pendingController = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, pendingController.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })

        pendingController.abort()
        await expect(second).rejects.toMatchObject({ code: "aborted" })

        const third = suppress(runner.run({ goCommand: "go depth 30" }, controller.signal))
        worker.emit("readyok")
        worker.emit("bestmove e2e4")

        expect(worker.goCommands).toEqual(["go depth 10", "go depth 30"])

        worker.emit("bestmove c2c4")
        await expect(third).resolves.toMatchObject({ bestMove: [{ col: 2, row: 1 }, { col: 2, row: 3 }] })
    })

    it("rejects pending work with a timeout when the terminal bestmove never arrives", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })

        await vi.advanceTimersByTimeAsync(5000)
        await expect(second).rejects.toMatchObject({ code: "timeout" })

        const third = suppress(runner.run({ goCommand: "go depth 30" }, controller.signal))
        await vi.advanceTimersByTimeAsync(5000)

        await expect(third).rejects.toMatchObject({ code: "timeout" })
        expect(worker.goCommands).toEqual(["go depth 10"])
    })

    it("rejects active and pending work with worker-error and disposes the runner", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))

        worker.fail()

        await expect(result).rejects.toMatchObject({ code: "worker-error" })

        const later = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))
        await expect(later).rejects.toMatchObject({ code: "worker-error" })
        expect(worker.goCommands).toEqual(["go depth 10"])
    })

    it("rejects active work with aborted when disposed", async () => {
        const controller = new AbortController()
        const result = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))

        runner.dispose()

        await expect(result).rejects.toMatchObject({ code: "aborted" })
        expect(worker.posted).toContain("stop")

        worker.emit("bestmove e2e4")
        expect(worker.goCommands).toEqual(["go depth 10"])
    })

    it("rejects pending work with aborted and never starts it after disposal", async () => {
        const controller = new AbortController()
        const first = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))
        const second = suppress(runner.run({ goCommand: "go depth 20" }, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })

        runner.dispose()

        await expect(second).rejects.toMatchObject({ code: "aborted" })

        worker.emit("readyok")
        worker.emit("bestmove e2e4")

        expect(worker.goCommands).toEqual(["go depth 10"])
    })

    it("rejects an already aborted signal without starting a search", async () => {
        const controller = new AbortController()
        controller.abort()

        const result = suppress(runner.run({ goCommand: "go depth 10" }, controller.signal))

        await expect(result).rejects.toMatchObject({ code: "aborted" })
        expect(worker.goCommands).toEqual([])
    })

    it("returns one runner per worker", () => {
        const other = new FakeWorker()

        expect(getEngineJobRunner(worker as unknown as Worker)).toBe(runner)
        expect(getEngineJobRunner(other as unknown as Worker)).not.toBe(runner)
    })

    it("throws typed engine errors", () => {
        const error = new EngineJobError("timeout", "Engine job timed out")

        expect(error).toBeInstanceOf(Error)
        expect(error.code).toBe("timeout")
    })
})

describe("analyze integration", () => {
    it("routes the search through the coordinator", async () => {
        const controller = new AbortController()
        const result = suppress(analyze(worker as unknown as Worker, START_FEN, 10, controller.signal))

        expect(worker.posted).toContain(`position fen ${START_FEN}`)
        expect(worker.goCommands).toEqual(["go depth 10"])

        worker.emit("info depth 10 score cp 24")
        worker.emit("bestmove e2e4")

        await expect(result).resolves.toEqual({
            bestMove: [{ col: 4, row: 1 }, { col: 4, row: 3 }],
            staticEval: ["cp", "24"],
            bestMoveCoronation: undefined,
        })
    })

    it("uses a timed search when a time limit is given", async () => {
        const controller = new AbortController()
        const result = suppress(analyze(worker as unknown as Worker, START_FEN, 10, controller.signal, 500))

        expect(worker.goCommands).toEqual(["go movetime 500"])

        worker.emit("bestmove e2e4")

        await expect(result).resolves.toMatchObject({ bestMove: [{ col: 4, row: 1 }, { col: 4, row: 3 }] })
    })

    it("maps the coordinator promotion to the coronation field", async () => {
        const controller = new AbortController()
        const result = suppress(analyze(worker as unknown as Worker, START_FEN, 10, controller.signal))

        worker.emit("bestmove e7e8q")

        const resolved = await result
        expect(resolved.bestMoveCoronation).toBe("q")
    })

    it("rejects a coordinator timeout with the typed timeout code", async () => {
        const controller = new AbortController()
        const result = suppress(analyze(worker as unknown as Worker, START_FEN, 10, controller.signal))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(result).rejects.toMatchObject({ code: "timeout" })
        await expect(result).rejects.not.toMatchObject({ message: "cancelled" })
    })

    it("rejects an aborted analysis with the typed aborted code", async () => {
        const controller = new AbortController()
        const result = suppress(analyze(worker as unknown as Worker, START_FEN, 10, controller.signal))

        controller.abort()

        await expect(result).rejects.toMatchObject({ code: "aborted" })
    })
})
