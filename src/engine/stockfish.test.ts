import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Chess, Move } from "chess.js"
import { parseMove, parsePGN, parsePosition, prepareStockfish, waitTillReady } from "./stockfish"

class FakeWorker {
    posted: string[] = []
    autoReady = true
    private messageListeners: ((event: MessageEvent) => void)[] = []
    private errorListeners: ((event: Event) => void)[] = []

    postMessage(message: string) {
        this.posted.push(message)
        if (message === "isready" && this.autoReady) this.emit("readyok")
    }

    get messageListenerCount() {
        return this.messageListeners.length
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
}

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function suppress<T>(promise: Promise<T>): Promise<T> {
    promise.catch(() => { })
    return promise
}

function firstMove(): Move {
    const chess = new Chess()
    return chess.move("e4")
}

let worker: FakeWorker

beforeEach(() => {
    vi.useFakeTimers()
    worker = new FakeWorker()
})

afterEach(() => {
    vi.useRealTimers()
})

describe("parseMove", () => {
    it("rejects with the original timeout error", async () => {
        const controller = new AbortController()
        const handleAbort = vi.fn()
        const chess = new Chess()

        const promise = suppress(parseMove(worker as unknown as Worker, 10, firstMove(), chess, [], undefined, false, {}, handleAbort, controller.signal))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(promise).rejects.toMatchObject({ code: "timeout" })
        expect(handleAbort).not.toHaveBeenCalled()
    })

    it("rejects with the original worker error", async () => {
        const controller = new AbortController()
        const handleAbort = vi.fn()
        const chess = new Chess()

        const promise = suppress(parseMove(worker as unknown as Worker, 10, firstMove(), chess, [], undefined, false, {}, handleAbort, controller.signal))

        worker.fail()

        await expect(promise).rejects.toMatchObject({ code: "worker-error" })
    })

    it("rejects with the superseded code when a newer search starts", async () => {
        const controller = new AbortController()
        const handleAbort = vi.fn()
        const chess = new Chess()
        const otherChess = new Chess()

        const first = suppress(parseMove(worker as unknown as Worker, 10, firstMove(), chess, [], undefined, false, {}, handleAbort, controller.signal))
        const second = suppress(parseMove(worker as unknown as Worker, 10, firstMove(), otherChess, [], undefined, false, {}, handleAbort, controller.signal))

        await expect(first).rejects.toMatchObject({ code: "superseded" })

        await vi.advanceTimersByTimeAsync(5000)

        await expect(second).rejects.toMatchObject({ code: "timeout" })
    })

    it("keeps the caller abort on the cancellation path", async () => {
        const controller = new AbortController()
        const handleAbort = vi.fn()
        const chess = new Chess()

        const promise = suppress(parseMove(worker as unknown as Worker, 10, firstMove(), chess, [], undefined, false, {}, handleAbort, controller.signal))

        controller.abort()

        await expect(promise).resolves.toBeTruthy()
        expect(handleAbort).toHaveBeenCalled()
    })
})

describe("parsePosition", () => {
    it("rejects with the original timeout error", async () => {
        const controller = new AbortController()
        const handleAbort = vi.fn()

        const promise = suppress(parsePosition(worker as unknown as Worker, new Chess(START_FEN), 10, controller.signal, handleAbort))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(promise).rejects.toMatchObject({ code: "timeout" })
        expect(handleAbort).not.toHaveBeenCalled()
    })
})

describe("parsePGN", () => {
    it("rejects with the original typed error and resets progress", async () => {
        const controller = new AbortController()
        const setProgress = vi.fn()

        const promise = suppress(parsePGN(worker as unknown as Worker, "1. e4 e5 2. Nf3 Nc6 *", 10, {}, setProgress, controller.signal))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(promise).rejects.toMatchObject({ code: "timeout" })
        expect(setProgress).toHaveBeenCalledWith(0)
    })
})

describe("waitTillReady", () => {
    it("resolves when the engine reports ready", async () => {
        await expect(waitTillReady(worker as unknown as Worker)).resolves.toBe(true)
    })

    it("rejects with a timeout when the engine never becomes ready", async () => {
        worker.autoReady = false

        const promise = suppress(waitTillReady(worker as unknown as Worker))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(promise).rejects.toMatchObject({ code: "timeout" })
        expect(worker.messageListenerCount).toBe(0)
    })

    it("rejects with aborted when the caller aborts", async () => {
        worker.autoReady = false
        const controller = new AbortController()

        const promise = suppress(waitTillReady(worker as unknown as Worker, controller.signal))

        controller.abort()

        await expect(promise).rejects.toMatchObject({ code: "aborted" })
        expect(worker.messageListenerCount).toBe(0)
    })
})

describe("prepareStockfish", () => {
    it("stays compatible with the three argument call", async () => {
        await expect(prepareStockfish(worker as unknown as Worker, 1, 16)).resolves.toBeUndefined()
        expect(worker.posted).toContain("uci")
    })

    it("rejects with a timeout when the engine never becomes ready", async () => {
        worker.autoReady = false

        const promise = suppress(prepareStockfish(worker as unknown as Worker, 1, 16))

        await vi.advanceTimersByTimeAsync(30000)

        await expect(promise).rejects.toMatchObject({ code: "timeout" })
    })

    it("rejects with aborted when the caller aborts", async () => {
        worker.autoReady = false
        const controller = new AbortController()

        const promise = suppress(prepareStockfish(worker as unknown as Worker, 1, 16, controller.signal))

        controller.abort()

        await expect(promise).rejects.toMatchObject({ code: "aborted" })
    })
})
