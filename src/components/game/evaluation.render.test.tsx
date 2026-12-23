import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import Evaluation from "./evaluation"

const helpers = vi.hoisted(() => ({
    getEvaluationPercent: vi.fn(),
    formatEvaluation: vi.fn(),
    describeEvaluation: vi.fn(),
}))

vi.mock("@/engine/evaluation", () => helpers)

describe("Evaluation rendering", () => {
    it("uses the shared evaluation helpers", () => {
        helpers.getEvaluationPercent.mockReturnValue(75)
        helpers.formatEvaluation.mockReturnValue("1.5")
        helpers.describeEvaluation.mockReturnValue("Evaluation: +1.5 (White is better)")

        const { container } = render(
            <Evaluation size={400} white={true} advantage={["cp", "150"]} whiteMoving={true} navTop={false} />
        )

        expect(helpers.getEvaluationPercent).toHaveBeenCalledWith(["cp", "150"], true)
        expect(helpers.formatEvaluation).toHaveBeenCalledWith(["cp", "150"], true)
        expect(helpers.describeEvaluation).toHaveBeenCalledWith(["cp", "150"], true)
        expect(container.querySelector("[data-evaluation]")?.getAttribute("data-evaluation")).toBe("1.5")
    })
})
