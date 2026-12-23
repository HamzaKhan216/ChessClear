import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import ConfigContextProvider from "@/context/config"
import BestMoves from "./bestMoves"

vi.mock("howler", () => ({
    Howl: class {
        play() { }
    },
}))

beforeEach(() => {
    localStorage.clear()
})

describe("BestMoves settings", () => {
    it("shows and persists the threats toggle", () => {
        const { container } = render(
            <ConfigContextProvider>
                <BestMoves />
            </ConfigContextProvider>
        )

        const toggle = container.querySelector("#toggle-show-threats") as HTMLButtonElement
        expect(toggle.getAttribute("aria-checked")).toBe("false")
        expect(screen.getByText("Show threats")).toBeTruthy()

        fireEvent.click(toggle)
        expect(toggle.getAttribute("aria-checked")).toBe("true")
        expect(localStorage.getItem("showThreats")).toBe("1")

        fireEvent.click(toggle)
        expect(toggle.getAttribute("aria-checked")).toBe("false")
        expect(localStorage.getItem("showThreats")).toBe("0")
    })

    it("restores the threats toggle from localStorage", () => {
        localStorage.setItem("showThreats", "1")

        const { container } = render(
            <ConfigContextProvider>
                <BestMoves />
            </ConfigContextProvider>
        )

        expect(container.querySelector("#toggle-show-threats")?.getAttribute("aria-checked")).toBe("true")
    })
})
