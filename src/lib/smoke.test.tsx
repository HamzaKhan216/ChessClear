import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { pickBestModel } from "@/engine/models"

describe("smoke", () => {
    it("runs a passing test", () => {
        expect(1 + 1).toBe(2)
    })

    it("resolves the repository alias in jsdom", () => {
        expect(pickBestModel([{ id: "llama-3.3-70b", label: "Llama", free: true }])?.id).toBe("llama-3.3-70b")
    })

    it("renders a React tree in jsdom", () => {
        const { container } = render(<span>smoke</span>)
        expect(container.textContent).toBe("smoke")
    })
})
