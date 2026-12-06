import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AIRequestError, createAIRequestDeadline } from "./aiDeadline"

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe("createAIRequestDeadline", () => {
    it("aborts with a timeout error when the deadline expires", async () => {
        const deadline = createAIRequestDeadline(undefined, 1000)

        expect(deadline.signal.aborted).toBe(false)

        await vi.advanceTimersByTimeAsync(1000)

        expect(deadline.signal.aborted).toBe(true)
        expect(deadline.signal.reason).toBeInstanceOf(AIRequestError)
        expect((deadline.signal.reason as AIRequestError).code).toBe("timeout")
        expect((deadline.signal.reason as AIRequestError).message).toBe("AI request timed out")
        expect(deadline.timedOut()).toBe(true)
    })

    it("aborts with an aborted error when the parent aborts", async () => {
        const parent = new AbortController()
        const deadline = createAIRequestDeadline(parent.signal, 1000)

        parent.abort()

        expect(deadline.signal.aborted).toBe(true)
        expect((deadline.signal.reason as AIRequestError).code).toBe("aborted")
        expect((deadline.signal.reason as AIRequestError).message).toBe("AI request aborted")
        expect(deadline.timedOut()).toBe(false)
    })

    it("starts aborted when the parent is already aborted", () => {
        const parent = new AbortController()
        parent.abort()

        const deadline = createAIRequestDeadline(parent.signal, 1000)

        expect(deadline.signal.aborted).toBe(true)
        expect((deadline.signal.reason as AIRequestError).code).toBe("aborted")
        expect(deadline.timedOut()).toBe(false)
    })

    it("clears the timer and the parent listener on dispose", async () => {
        const parent = new AbortController()
        const deadline = createAIRequestDeadline(parent.signal, 1000)

        deadline.dispose()

        await vi.advanceTimersByTimeAsync(5000)
        expect(deadline.signal.aborted).toBe(false)

        parent.abort()
        expect(deadline.signal.aborted).toBe(false)
    })

    it("defaults to a 30000 ms timeout", async () => {
        const deadline = createAIRequestDeadline(undefined)

        await vi.advanceTimersByTimeAsync(29999)
        expect(deadline.signal.aborted).toBe(false)

        await vi.advanceTimersByTimeAsync(1)
        expect(deadline.signal.aborted).toBe(true)
        expect(deadline.timedOut()).toBe(true)
    })

    it("does not report a timeout for an already aborted parent", async () => {
        const parent = new AbortController()
        parent.abort()

        const deadline = createAIRequestDeadline(parent.signal, 1000)

        await vi.advanceTimersByTimeAsync(5000)

        expect(deadline.timedOut()).toBe(false)
    })
})
