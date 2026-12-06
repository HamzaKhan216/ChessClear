import { beforeEach, describe, expect, it, vi } from "vitest"
import { useState } from "react"
import { render } from "@testing-library/react"
import PageErrors from "./pageErrors"
import { ErrorsContext } from "@/context/errors"
import type { PageErrorProps } from "@/context/errors"

const motionState = vi.hoisted(() => ({ reduced: false }))

vi.mock("@/utils/motion", () => ({
    prefersReducedMotion: () => motionState.reduced,
}))

const animate = vi.fn()

beforeEach(() => {
    motionState.reduced = false
    animate.mockReset()
    animate.mockReturnValue({ cancel: vi.fn(), finished: Promise.resolve(), oncancel: null })
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate
})

const stackedErrors: PageErrorProps[] = [
    { title: "First", type: "error", errorKey: 1 },
    { title: "Second", type: "error", errorKey: 2 },
]

function Harness(props: { errors: PageErrorProps[] }) {
    const [errors] = useState(props.errors)

    return (
        <ErrorsContext.Provider value={{ errors: [errors, vi.fn()] }}>
            <PageErrors />
        </ErrorsContext.Provider>
    )
}

describe("PageErrors toast movement", () => {
    it("animates the stack when motion is allowed", () => {
        render(<Harness errors={stackedErrors} />)

        expect(animate).toHaveBeenCalledWith(expect.any(Array), { duration: 50 })
    })

    it("skips the Web Animations API when reduced motion is preferred", () => {
        motionState.reduced = true
        render(<Harness errors={stackedErrors} />)

        expect(animate).not.toHaveBeenCalled()
    })
})
