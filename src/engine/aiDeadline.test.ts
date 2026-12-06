import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createAIRequestDeadline, AIRequestError } from "./aiDeadline"

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe("createAIRequestDeadline", () => {
    it("aborts on timeout with timeout code", async () => {
        const deadline = createAIRequestDeadline(undefined, 30000)

        expect(deadline.signal.aborted).toBe(false)

        await vi.advanceTimersByTimeAsync(30000)

        expect(deadline.signal.aborted).toBe(true)
        expect(deadline.timedOut()).toBe(true)
        expect(deadline.signal.reason).toBeInstanceOf(AIRequestError)
        expect((deadline.signal.reason as AIRequestError).code).toBe("timeout")
        expect((deadline.signal.reason as AIRequestError).message).toBe("AI request timed out")

        deadline.dispose()
    })

    it("aborts on parent abort with aborted code", async () => {
        const parent = new AbortController()
        const deadline = createAIRequestDeadline(parent.signal, 30000)

        parent.abort()

        await vi.advanceTimersByTimeAsync(0)

        expect(deadline.signal.aborted).toBe(true)
        expect(deadline.timedOut()).toBe(false)
        expect(deadline.signal.reason).toBeInstanceOf(AIRequestError)
        expect((deadline.signal.reason as AIRequestError).code).toBe("aborted")
        expect((deadline.signal.reason as AIRequestError).message).toBe("AI request aborted")

        deadline.dispose()
    })

    it("returns already-aborted signal when parent is already aborted", () => {
        const parent = new AbortController()
        parent.abort()

        const deadline = createAIRequestDeadline(parent.signal, 30000)

        expect(deadline.signal.aborted).toBe(true)
        expect(deadline.signal.reason).toBeInstanceOf(AIRequestError)
        expect((deadline.signal.reason as AIRequestError).code).toBe("aborted")

        deadline.dispose()
    })

    it("disposes timer and parent listener", () => {
        const parent = new AbortController()
        const deadline = createAIRequestDeadline(parent.signal, 30000)

        deadline.dispose()

        parent.abort()
        expect(deadline.signal.aborted).toBe(false)

        vi.advanceTimersByTime(30000)
        expect(deadline.signal.aborted).toBe(false)
    })

    it("timedOut is true only for timer expiry", async () => {
        const deadline = createAIRequestDeadline(undefined, 30000)

        expect(deadline.timedOut()).toBe(false)

        await vi.advanceTimersByTimeAsync(30000)

        expect(deadline.timedOut()).toBe(true)

        deadline.dispose()
    })

    it("uses default 30000ms timeout when not specified", async () => {
        const deadline = createAIRequestDeadline(undefined)

        await vi.advanceTimersByTimeAsync(29999)
        expect(deadline.signal.aborted).toBe(false)

        await vi.advanceTimersByTimeAsync(1)
        expect(deadline.signal.aborted).toBe(true)

        deadline.dispose()
    })
})