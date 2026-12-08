import { describe, expect, it, vi } from "vitest"
import { fireEvent, render } from "@testing-library/react"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { AnalyzeContext } from "@/context/analyze"
import GameButtons from "./gameButtons"

function contextValue(overrides: { playing?: boolean; pageState?: "default" | "loading" | "analyze" | "analyzeCustom" | "playBots"; moveNumber?: number; gameController?: Record<string, () => void> } = {}) {
    return {
        playing: [overrides.playing ?? false, vi.fn()],
        pageState: [overrides.pageState ?? "analyze", vi.fn()],
        moveNumber: [overrides.moveNumber ?? 0, vi.fn()],
        gameController: {
            back: vi.fn(),
            forward: vi.fn(),
            first: vi.fn(),
            last: vi.fn(),
            play: vi.fn(),
            pause: vi.fn(),
            togglePlay: vi.fn(),
            ...overrides.gameController,
        },
    } as unknown as React.ContextType<typeof AnalyzeContext>
}

function renderButtons(props: { showPlayPause?: boolean; context?: ReturnType<typeof contextValue> } = {}) {
    return render(
        <AnalyzeContext.Provider value={props.context ?? contextValue()}>
            <GameButtons showPlayPause={props.showPlayPause} />
        </AnalyzeContext.Provider>
    )
}

describe("GameButtons", () => {
    it("renders five semantic buttons with accessible names", () => {
        const { getAllByRole } = renderButtons()
        const buttons = getAllByRole("button")

        expect(buttons.map(button => button.getAttribute("aria-label"))).toEqual(["First move", "Previous move", "Play", "Next move", "Last move"])
        expect(buttons.every(button => button.getAttribute("type") === "button")).toBe(true)
    })

    it("renders four buttons when the play control is hidden", () => {
        const { getAllByRole, queryByLabelText } = renderButtons({ showPlayPause: false })

        expect(getAllByRole("button")).toHaveLength(4)
        expect(queryByLabelText("Play")).toBeNull()
        expect(queryByLabelText("Pause")).toBeNull()
    })

    it("fires the button action once when the icon is activated", () => {
        const context = contextValue()
        const { getByLabelText } = renderButtons({ context })
        const next = getByLabelText("Next move")

        fireEvent.click(next.querySelector("svg") as SVGElement)

        expect(context.gameController.forward).toHaveBeenCalledTimes(1)
    })

    it("labels the play control from the playing state", () => {
        const { getByLabelText, rerender } = renderButtons({ context: contextValue({ playing: false }) })
        expect(getByLabelText("Play")).toBeTruthy()

        rerender(
            <AnalyzeContext.Provider value={contextValue({ playing: true })}>
                <GameButtons />
            </AnalyzeContext.Provider>
        )
        expect(getByLabelText("Pause")).toBeTruthy()
    })

    it("uses the native disabled attribute while loading", () => {
        const { getAllByRole } = renderButtons({ context: contextValue({ pageState: "loading" }) })

        expect(getAllByRole("button").every(button => button.hasAttribute("disabled"))).toBe(true)
    })

    it("ignores changes to the legacy move number", () => {
        const { container, rerender, getAllByRole } = renderButtons({ context: contextValue({ moveNumber: 0 }) })
        const initialMarkup = container.innerHTML

        rerender(
            <AnalyzeContext.Provider value={contextValue({ moveNumber: 7 })}>
                <GameButtons />
            </AnalyzeContext.Provider>
        )

        expect(container.innerHTML).toBe(initialMarkup)
        expect(getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual(["First move", "Previous move", "Play", "Next move", "Last move"])
    })

    it("has no move-number dependency in its source", () => {
        const source = readFileSync(resolve(process.cwd(), "src/components/menu/analysis/gameButtons.tsx"), "utf8")

        expect(source).not.toContain("moveNumber")
    })
})
