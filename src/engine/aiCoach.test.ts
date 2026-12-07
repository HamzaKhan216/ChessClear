import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AIRequestError } from "./aiDeadline"
import { getAIExplanations } from "./aiCoach"
import type { AIExplanationRequest } from "./aiCoach"

const modelMocks = vi.hoisted(() => ({
    resolveModelChain: vi.fn(),
    invalidateModelCache: vi.fn(),
}))

vi.mock("./models", () => ({
    resolveModelChain: modelMocks.resolveModelChain,
    invalidateModelCache: modelMocks.invalidateModelCache,
}))

const MOVES: AIExplanationRequest[] = [{
    moveIndex: 0,
    san: "e4",
    rating: "best",
    evalBefore: "0.2",
    evalAfter: "0.3",
    bestMove: "e4",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    playedBy: "User",
}]

function groqResponse(content: string) {
    return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content } }] }),
    }
}

function providerErrorResponse(status: number, message: string) {
    return {
        ok: false,
        status,
        json: async () => ({ error: { message } }),
    }
}

function requestedModel(init: RequestInit | undefined): string {
    const body = JSON.parse(String(init?.body))
    return body.model
}

beforeEach(() => {
    vi.useFakeTimers()
    modelMocks.resolveModelChain.mockReset()
    modelMocks.invalidateModelCache.mockReset()
    modelMocks.resolveModelChain.mockResolvedValue(["model-a"])
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe("getAIExplanations", () => {
    it("returns the parsed explanations for a successful request", async () => {
        const fetchMock = vi.fn(async () => groqResponse(JSON.stringify({ "0": "You opened the center." })))
        vi.stubGlobal("fetch", fetchMock)

        await expect(getAIExplanations("key", MOVES)).resolves.toEqual({ 0: "You opened the center." })

        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(vi.getTimerCount()).toBe(0)
    })

    it("passes the deadline signal to model discovery and to the provider request", async () => {
        let capturedUrl = ""
        let capturedInit: RequestInit | undefined
        vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
            capturedUrl = url
            capturedInit = init
            return Promise.resolve(groqResponse(JSON.stringify({ "0": "Good." })))
        })

        await getAIExplanations("key", MOVES, { timeoutMs: 5000 })

        expect(capturedUrl).toBe("https://api.groq.com/openai/v1/chat/completions")

        const discoveryOptions = modelMocks.resolveModelChain.mock.calls[0][3] as { signal?: AbortSignal }
        expect(discoveryOptions.signal).toBeInstanceOf(AbortSignal)
        expect(discoveryOptions.signal?.aborted).toBe(false)

        expect(capturedInit?.signal).toBeInstanceOf(AbortSignal)
        expect(capturedInit?.signal).toBe(discoveryOptions.signal)
    })

    it("rejects with an aborted error when the caller aborts", async () => {
        const fetchMock = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
        }))
        vi.stubGlobal("fetch", fetchMock)

        const parent = new AbortController()
        const promise = getAIExplanations("key", MOVES, { signal: parent.signal })

        await Promise.resolve()
        expect(fetchMock).toHaveBeenCalledTimes(1)

        parent.abort()

        await expect(promise).rejects.toBeInstanceOf(AIRequestError)
        await expect(promise).rejects.toMatchObject({
            code: "aborted",
            message: "AI request aborted",
        })
        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(vi.getTimerCount()).toBe(0)
    })

    it("rejects with a timeout error when the deadline expires", async () => {
        const fetchMock = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
        }))
        vi.stubGlobal("fetch", fetchMock)

        const promise = getAIExplanations("key", MOVES, { timeoutMs: 1000 })
        const assertion = expect(promise).rejects.toMatchObject({
            code: "timeout",
            message: "AI request timed out",
        })

        await vi.advanceTimersByTimeAsync(1000)

        await assertion
        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(vi.getTimerCount()).toBe(0)
    })

    it("does not attempt another model after an abort", async () => {
        modelMocks.resolveModelChain.mockResolvedValue(["model-a", "model-b"])

        const fetchMock = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
        }))
        vi.stubGlobal("fetch", fetchMock)

        const parent = new AbortController()
        const promise = getAIExplanations("key", MOVES, { signal: parent.signal })

        await Promise.resolve()
        expect(fetchMock).toHaveBeenCalledTimes(1)

        parent.abort()

        await expect(promise).rejects.toMatchObject({ code: "aborted" })
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it("fails fast on an authentication error", async () => {
        const fetchMock = vi.fn(async () => providerErrorResponse(401, "Invalid API key"))
        vi.stubGlobal("fetch", fetchMock)

        await expect(getAIExplanations("key", MOVES)).rejects.toMatchObject({
            message: "Invalid API key",
        })
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it("falls back to the next model on a retryable provider error", async () => {
        modelMocks.resolveModelChain.mockResolvedValue(["model-a", "model-b"])

        const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
            if (requestedModel(init) === "model-a") return providerErrorResponse(429, "Rate limited")
            return groqResponse(JSON.stringify({ "0": "Recovered." }))
        })
        vi.stubGlobal("fetch", fetchMock)

        await expect(getAIExplanations("key", MOVES)).resolves.toEqual({ 0: "Recovered." })
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it("keeps one deadline for the whole operation instead of restarting it per model", async () => {
        modelMocks.resolveModelChain.mockResolvedValue(["model-a", "model-b"])

        const fetchMock = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
        }))
        vi.stubGlobal("fetch", fetchMock)

        const promise = getAIExplanations("key", MOVES, { timeoutMs: 1000 })
        const assertion = expect(promise).rejects.toMatchObject({ code: "timeout" })

        await vi.advanceTimersByTimeAsync(1000)

        await assertion
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })
})
