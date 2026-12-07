import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createElement } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { useStockfish } from "./useStockfish"

class FakeWorker {
    static instances: FakeWorker[] = []
    static autoReady = true

    autoReady = true
    terminated = false
    posted: string[] = []
    onerror: ((event: unknown) => void) | null = null

    private messageListeners: ((event: MessageEvent) => void)[] = []
    private errorListeners: ((event: Event) => void)[] = []

    constructor(public url: string) {
        this.autoReady = FakeWorker.autoReady
        FakeWorker.instances.push(this)
    }

    postMessage(message: string) {
        this.posted.push(message)
        if (message === "isready" && this.autoReady) this.emit("readyok")
    }

    terminate() {
        this.terminated = true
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
        if (this.onerror) this.onerror(new Event("error"))
    }
}

const setErrors = vi.fn()

function Harness() {
    const engine = useStockfish(setErrors)

    return createElement(
        "div",
        null,
        createElement("span", { "data-testid": "status" }, engine.status),
        createElement("span", { "data-testid": "has-worker" }, engine.workerRef.current ? "yes" : "no"),
        createElement("button", { type: "button", onClick: engine.retry }, "Retry engine")
    )
}

beforeEach(() => {
    FakeWorker.instances = []
    FakeWorker.autoReady = true
    setErrors.mockClear()
    Object.defineProperty(window, "Worker", { value: FakeWorker, writable: true, configurable: true })
})

afterEach(() => {
    vi.useRealTimers()
})

describe("useStockfish", () => {
    it("becomes ready when preparation succeeds", async () => {
        const { getByTestId } = render(createElement(Harness))

        await waitFor(() => expect(getByTestId("status").textContent).toBe("ready"))
        expect(getByTestId("has-worker").textContent).toBe("yes")
        expect(FakeWorker.instances).toHaveLength(1)
    })

    it("becomes an error when the worker fails", async () => {
        const { getByTestId } = render(createElement(Harness))

        await waitFor(() => expect(getByTestId("status").textContent).toBe("ready"))

        act(() => FakeWorker.instances[0].fail())

        await waitFor(() => expect(getByTestId("status").textContent).toBe("error"))
        expect(setErrors).toHaveBeenCalledWith("Engine Error", expect.any(String))
    })

    it("becomes an error when preparation is rejected", async () => {
        vi.useFakeTimers()
        FakeWorker.autoReady = false

        const { getByTestId } = render(createElement(Harness))

        await act(async () => {
            await vi.advanceTimersByTimeAsync(30000)
        })

        expect(getByTestId("status").textContent).toBe("error")
    })

    it("retries with exactly one fresh worker", async () => {
        const { getByTestId } = render(createElement(Harness))

        await waitFor(() => expect(getByTestId("status").textContent).toBe("ready"))

        act(() => FakeWorker.instances[0].fail())
        await waitFor(() => expect(getByTestId("status").textContent).toBe("error"))

        const firstWorker = FakeWorker.instances[0]

        act(() => { getByTestId("status").parentElement?.querySelector("button")?.click() })

        await waitFor(() => expect(getByTestId("status").textContent).toBe("ready"))
        expect(FakeWorker.instances).toHaveLength(2)
        expect(firstWorker.terminated).toBe(true)
    })

    it("terminates the worker on cleanup", async () => {
        const { unmount } = render(createElement(Harness))

        await waitFor(() => expect(FakeWorker.instances).toHaveLength(1))

        const worker = FakeWorker.instances[0]
        unmount()

        expect(worker.terminated).toBe(true)
    })

    it("does not report an error when unmounted during preparation", async () => {
        FakeWorker.autoReady = false
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})

        const { unmount } = render(createElement(Harness))

        await waitFor(() => expect(FakeWorker.instances).toHaveLength(1))

        unmount()

        await act(async () => {
            await Promise.resolve()
        })

        expect(consoleError).not.toHaveBeenCalled()
        expect(setErrors.mock.calls).toEqual([])

        consoleError.mockRestore()
    })

    it("becomes an error when the worker cannot be created", async () => {
        Object.defineProperty(window, "Worker", {
            value: class {
                constructor() {
                    throw new Error("no worker")
                }
            },
            writable: true,
            configurable: true,
        })

        const { getByTestId } = render(createElement(Harness))

        await waitFor(() => expect(getByTestId("status").textContent).toBe("error"))
        expect(getByTestId("has-worker").textContent).toBe("no")
    })
})
