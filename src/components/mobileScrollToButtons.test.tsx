import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, render } from "@testing-library/react"
import MobileScrollToButtons from "./mobileScrollToButtons"
import { scrollSettingsToSection } from "./settings/SettingsPage"

const motionState = vi.hoisted(() => ({ reduced: false }))

vi.mock("@/utils/motion", () => ({
    prefersReducedMotion: () => motionState.reduced,
}))

const scrollIntoView = vi.fn()

beforeEach(() => {
    motionState.reduced = false
    scrollIntoView.mockReset()
    Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView
    Object.defineProperty(window, "matchMedia", {
        value: vi.fn(() => ({ matches: true })),
        writable: true,
        configurable: true,
    })
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe("MobileScrollToButtons", () => {
    it("scrolls smoothly by default", () => {
        const target = document.createElement("div")
        target.id = "mobile-game-buttons"
        document.body.appendChild(target)

        render(<MobileScrollToButtons />)
        act(() => vi.advanceTimersByTime(300))

        expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" })
        target.remove()
    })

    it("scrolls immediately when reduced motion is preferred", () => {
        motionState.reduced = true
        const target = document.createElement("div")
        target.id = "mobile-game-buttons"
        document.body.appendChild(target)

        render(<MobileScrollToButtons />)
        act(() => vi.advanceTimersByTime(300))

        expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "center" })
        target.remove()
    })
})

describe("scrollSettingsToSection", () => {
    function setup() {
        const container = document.createElement("div")
        const target = document.createElement("div")
        const scrollTo = vi.fn()

        Object.defineProperty(container, "scrollTop", { value: 100, writable: true })
        container.scrollTo = scrollTo as unknown as typeof container.scrollTo
        container.getBoundingClientRect = () => ({ top: 10 } as DOMRect)
        target.getBoundingClientRect = () => ({ top: 60 } as DOMRect)

        return { container, target, scrollTo }
    }

    it("keeps the offset calculation and scrolls smoothly", () => {
        const { container, target, scrollTo } = setup()

        scrollSettingsToSection(container, target)

        expect(scrollTo).toHaveBeenCalledWith({ top: 100 + 60 - 10 - 16, behavior: "smooth" })
    })

    it("keeps the offset calculation and jumps under reduced motion", () => {
        motionState.reduced = true
        const { container, target, scrollTo } = setup()

        scrollSettingsToSection(container, target)

        expect(scrollTo).toHaveBeenCalledWith({ top: 100 + 60 - 10 - 16, behavior: "auto" })
    })
})
