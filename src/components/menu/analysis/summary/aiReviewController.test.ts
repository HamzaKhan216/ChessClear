import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createAIReviewController } from "./aiReviewController"
import type { AIReviewState } from "./aiReviewController"

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe("createAIReviewController", () => {
    it("idle -> loading -> success", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const req = ctrl.start()
        expect(states[states.length - 1]).toEqual({ status: "loading" })

        ctrl.succeed(req.id)
        expect(states[states.length - 1]).toEqual({ status: "success" })
    })

    it("loading -> error", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const req = ctrl.start()
        ctrl.fail(req.id, new Error("network down"))
        expect(states[states.length - 1]).toEqual({ status: "error", error: "network down" })
    })

    it("loading -> canceled", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const req = ctrl.start()
        ctrl.cancel(req.id)
        expect(states[states.length - 1]).toEqual({ status: "canceled" })
        expect(req.signal.aborted).toBe(true)
    })

    it("request A superseded by request B", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const reqA = ctrl.start()
        expect(states[states.length - 1]).toEqual({ status: "loading" })

        const reqB = ctrl.start()
        expect(reqB.id).toBeGreaterThan(reqA.id)
        expect(reqA.signal.aborted).toBe(true)
        expect(states[states.length - 1]).toEqual({ status: "loading" })

        ctrl.succeed(reqB.id)
        expect(states[states.length - 1]).toEqual({ status: "success" })
    })

    it("stale request A completion ignored after B started", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const reqA = ctrl.start()
        const reqB = ctrl.start()

        ctrl.succeed(reqA.id)
        expect(states[states.length - 1]).not.toEqual({ status: "success" })

        ctrl.succeed(reqB.id)
        expect(states[states.length - 1]).toEqual({ status: "success" })
    })

    it("disposal aborts active request and clears timer", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const req = ctrl.start()
        ctrl.scheduleTabSwitch(() => {}, 1500)

        ctrl.dispose()

        expect(req.signal.aborted).toBe(true)

        await vi.advanceTimersByTimeAsync(1500)

        expect(states.length).toBe(1)
    })

    it("later succeed/fail/cancel after disposal are no-ops", async () => {
        const states: AIReviewState[] = []
        const ctrl = createAIReviewController(s => states.push(s))

        const req = ctrl.start()
        ctrl.dispose()

        ctrl.succeed(req.id)
        ctrl.fail(req.id, new Error("x"))
        ctrl.cancel(req.id)

        expect(states.length).toBe(1)
        expect(states[0]).toEqual({ status: "loading" })
    })

    it("start after disposal throws", async () => {
        const ctrl = createAIReviewController(() => {})
        ctrl.dispose()

        expect(() => ctrl.start()).toThrow("AI review controller is disposed")
    })

    it("starting a new request clears a scheduled tab switch", async () => {
        const ctrl = createAIReviewController(() => {})
        const callback = vi.fn()

        ctrl.start()
        ctrl.scheduleTabSwitch(callback, 1500)
        ctrl.start()

        await vi.advanceTimersByTimeAsync(1500)

        expect(callback).not.toHaveBeenCalled()
    })

    it("failure clears a scheduled tab switch", async () => {
        const ctrl = createAIReviewController(() => {})
        const callback = vi.fn()

        const req = ctrl.start()
        ctrl.scheduleTabSwitch(callback, 1500)
        ctrl.fail(req.id, new Error("network down"))

        await vi.advanceTimersByTimeAsync(1500)

        expect(callback).not.toHaveBeenCalled()
    })

    it("cancellation clears a scheduled tab switch", async () => {
        const ctrl = createAIReviewController(() => {})
        const callback = vi.fn()

        const req = ctrl.start()
        ctrl.scheduleTabSwitch(callback, 1500)
        ctrl.cancel(req.id)

        await vi.advanceTimersByTimeAsync(1500)

        expect(callback).not.toHaveBeenCalled()
    })

    it("disposal prevents the scheduled callback from running", async () => {
        const ctrl = createAIReviewController(() => {})
        const callback = vi.fn()

        ctrl.start()
        ctrl.scheduleTabSwitch(callback, 1500)
        ctrl.dispose()

        await vi.advanceTimersByTimeAsync(1500)

        expect(callback).not.toHaveBeenCalled()
    })
})