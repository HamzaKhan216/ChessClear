import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AIRequestError } from "./aiDeadline"
import { getModelCatalog, resolveModelChain } from "./models"

const CACHE_KEY = "chessclear-ai-models-v1:groq"

function seedCache() {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
        fetchedAt: Date.now(),
        models: [{ id: "cached-model", label: "cached-model", free: true }],
    }))
}

function pendingFetch() {
    return vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
    }))
}

beforeEach(() => {
    localStorage.clear()
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe("getModelCatalog", () => {
    it("passes the composed deadline signal to the catalog fetch", async () => {
        const fetchMock = pendingFetch()
        vi.stubGlobal("fetch", fetchMock)
        const parent = new AbortController()

        const promise = getModelCatalog("groq", "key", { signal: parent.signal })

        const init = fetchMock.mock.calls[0][1] as RequestInit
        expect(init.signal).toBeInstanceOf(AbortSignal)
        expect(init.signal?.aborted).toBe(false)

        parent.abort()

        await expect(promise).rejects.toMatchObject({ code: "aborted" })
        expect(init.signal?.aborted).toBe(true)
    })

    it("rejects an already aborted caller before returning a cached catalog", async () => {
        seedCache()
        const fetchMock = vi.fn()
        vi.stubGlobal("fetch", fetchMock)
        const parent = new AbortController()
        parent.abort()

        const promise = getModelCatalog("groq", "key", { signal: parent.signal })

        await expect(promise).rejects.toBeInstanceOf(AIRequestError)
        await expect(promise).rejects.toMatchObject({
            code: "aborted",
            message: "AI model catalog request aborted",
        })
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it("rejects with a timeout when the deadline expires", async () => {
        vi.useFakeTimers()
        seedCache()
        vi.stubGlobal("fetch", pendingFetch())

        const promise = getModelCatalog("groq", "key", { force: true, timeoutMs: 1000 })
        const assertion = expect(promise).rejects.toMatchObject({
            code: "timeout",
            message: "AI model catalog request timed out",
        })

        await vi.advanceTimersByTimeAsync(1000)

        await assertion
    })

    it("rejects with an aborted code when the caller aborts", async () => {
        seedCache()
        vi.stubGlobal("fetch", pendingFetch())
        const parent = new AbortController()

        const promise = getModelCatalog("groq", "key", { force: true, signal: parent.signal })
        const assertion = expect(promise).rejects.toMatchObject({
            code: "aborted",
            message: "AI model catalog request aborted",
        })

        parent.abort()

        await assertion
    })

    it("falls back to the cached catalog on a plain fetch failure", async () => {
        seedCache()
        vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down") }))

        await expect(getModelCatalog("groq", "key")).resolves.toEqual([
            { id: "cached-model", label: "cached-model", free: true },
        ])
    })

    it("does not fall back to the cached catalog on a timeout", async () => {
        vi.useFakeTimers()
        seedCache()
        vi.stubGlobal("fetch", pendingFetch())

        const promise = getModelCatalog("groq", "key", { force: true, timeoutMs: 500 })
        const assertion = expect(promise).rejects.toMatchObject({ code: "timeout" })

        await vi.advanceTimersByTimeAsync(500)

        await assertion
    })
})

describe("resolveModelChain", () => {
    it("passes its options through to the catalog request", async () => {
        const fetchMock = pendingFetch()
        vi.stubGlobal("fetch", fetchMock)
        const parent = new AbortController()

        const promise = resolveModelChain("groq", "key", undefined, { signal: parent.signal })

        const init = fetchMock.mock.calls[0][1] as RequestInit
        parent.abort()

        await expect(promise).rejects.toMatchObject({ code: "aborted" })
        expect(init.signal?.aborted).toBe(true)
    })
})
