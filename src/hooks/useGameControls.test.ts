import { describe, expect, it, vi } from "vitest"
import { createElement, useRef } from "react"
import { fireEvent, render } from "@testing-library/react"
import { useGameControls } from "./useGameControls"

function Harness(props: { onBack: () => void; onForward: () => void; onTogglePlay: () => void; onFlip?: () => void; canControl?: boolean }) {
    const regionRef = useRef<HTMLDivElement>(null)

    useGameControls({
        onBack: props.onBack,
        onForward: props.onForward,
        onFirst: vi.fn(),
        onLast: vi.fn(),
        onTogglePlay: props.onTogglePlay,
        onFlip: props.onFlip,
        canControl: props.canControl ?? true,
    })

    return createElement(
        "div",
        { ref: regionRef, "data-testid": "region", tabIndex: 0, "data-game-region": "true", "aria-label": "Chess game" },
        createElement("button", { type: "button" }, "Inner control")
    )
}

describe("useGameControls", () => {
    it("runs shortcuts globally (not limited to game region)", () => {
        const onBack = vi.fn()
        const { getByTestId } = render(createElement(Harness, { onBack, onForward: vi.fn(), onTogglePlay: vi.fn() }))
        const region = getByTestId("region")

        fireEvent.keyDown(document.body, { key: "ArrowLeft" })
        expect(onBack).toHaveBeenCalledTimes(1)

        fireEvent.keyDown(region, { key: "ArrowRight" })
        expect(onBack).toHaveBeenCalledTimes(1)
    })

    it("never prevents Tab", () => {
        const { getByTestId } = render(createElement(Harness, { onBack: vi.fn(), onForward: vi.fn(), onTogglePlay: vi.fn() }))

        expect(fireEvent.keyDown(getByTestId("region"), { key: "Tab" })).toBe(true)
    })

    it("leaves focused interactive descendants to native behavior", () => {
        const onTogglePlay = vi.fn()
        const { getByRole } = render(createElement(Harness, { onBack: vi.fn(), onForward: vi.fn(), onTogglePlay }))

        expect(fireEvent.keyDown(getByRole("button"), { key: " " })).toBe(true)
        expect(onTogglePlay).not.toHaveBeenCalled()
    })

    it("does not act while control is disabled", () => {
        const onBack = vi.fn()
        const { getByTestId } = render(createElement(Harness, { onBack, onForward: vi.fn(), onTogglePlay: vi.fn(), canControl: false }))

        fireEvent.keyDown(getByTestId("region"), { key: "ArrowLeft" })
        expect(onBack).not.toHaveBeenCalled()
    })

    it("flips the board on f and prevents the default action", () => {
        const onFlip = vi.fn()
        const { getByTestId } = render(createElement(Harness, { onBack: vi.fn(), onForward: vi.fn(), onTogglePlay: vi.fn(), onFlip }))

        expect(fireEvent.keyDown(getByTestId("region"), { key: "f" })).toBe(false)
        expect(onFlip).toHaveBeenCalledTimes(1)
    })

    it("does not flip the board when focused on an interactive element", () => {
        const onFlip = vi.fn()
        const { getByRole } = render(createElement(Harness, { onBack: vi.fn(), onForward: vi.fn(), onTogglePlay: vi.fn(), onFlip }))

        expect(fireEvent.keyDown(getByRole("button"), { key: "f" })).toBe(true)
        expect(onFlip).not.toHaveBeenCalled()
    })
})
