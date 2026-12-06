import { afterEach, describe, expect, it, vi } from "vitest"
import { prefersReducedMotion } from "./motion"

afterEach(() => {
    vi.unstubAllGlobals()
})

describe("prefersReducedMotion", () => {
    it("reads the live media query", () => {
        const matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList)
        vi.stubGlobal("matchMedia", matchMedia)

        expect(prefersReducedMotion()).toBe(true)
        expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)")
    })

    it("returns false when the preference does not match", () => {
        vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false }) as MediaQueryList))

        expect(prefersReducedMotion()).toBe(false)
    })

    it("returns false when matchMedia throws", () => {
        vi.stubGlobal("matchMedia", vi.fn(() => { throw new Error("unsupported") }))

        expect(prefersReducedMotion()).toBe(false)
    })

    it("is safe without a window", () => {
        vi.stubGlobal("matchMedia", undefined)

        expect(prefersReducedMotion()).toBe(false)
    })

    it("is safe during server rendering", () => {
        vi.stubGlobal("window", undefined)

        expect(prefersReducedMotion()).toBe(false)
    })
})
