import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import Evaluation from "./evaluation"

describe("Evaluation", () => {
    it("exposes the evaluation through accessible text and data attributes", () => {
        const { container } = render(
            <Evaluation size={400} white={true} advantage={["cp", "100"]} whiteMoving={true} navTop={false} />
        )

        const bar = screen.getByRole("img", { name: "Evaluation: +1.0 (White is better)" })
        expect(bar.getAttribute("title")).toBe("Evaluation: +1.0 (White is better)")
        expect(bar.querySelector("[data-evaluation]")?.getAttribute("data-evaluation")).toBe("1.0")
        expect(container.textContent).toContain("1.0")
    })

    it("renders full mate bars and mate labels", () => {
        const { container } = render(
            <Evaluation size={400} white={true} advantage={["mate", "3"]} whiteMoving={true} navTop={false} />
        )

        const bar = screen.getByRole("img", { name: "White has mate in 3" })
        expect(bar.querySelector("[data-evaluation]")?.getAttribute("data-evaluation")).toBe("M3")
        expect(container.textContent).toContain("M3")
    })

    it("reports a black advantage from the mover's perspective", () => {
        render(
            <Evaluation size={400} white={true} advantage={["cp", "150"]} whiteMoving={false} navTop={false} />
        )

        expect(screen.getByRole("img", { name: "Evaluation: -1.5 (Black is better)" })).toBeTruthy()
    })

    it("renders checkmate without a mate distance", () => {
        const { container } = render(
            <Evaluation size={400} white={true} advantage={["mate"]} whiteMoving={true} navTop={false} />
        )

        expect(screen.getByRole("img", { name: "Checkmate" })).toBeTruthy()
        expect(container.textContent).toContain("0-1")
    })
})
