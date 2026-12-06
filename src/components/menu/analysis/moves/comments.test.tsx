import { describe, expect, it } from "vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import Comments from "./comments"
import { getStructuredOverallGameComment } from "./overallGameComment"

const HOSTILE = `</span><img src=x onerror=alert(1)>`

describe("Comments overall game comment", () => {
    it("escapes hostile player names on the server", () => {
        const parts = getStructuredOverallGameComment([HOSTILE, "Black"], "1-0", () => 0)
        const html = renderToStaticMarkup(createElement(Comments, { overallGameComment: parts, evaluation: ["cp", "0"], white: true }))

        expect(html).toContain("&lt;img")
        expect(html).not.toContain("<img")
    })

    it("renders player parts with the emphasis treatment", () => {
        const parts = getStructuredOverallGameComment(["White", "Black"], "1-0", () => 0)
        const html = renderToStaticMarkup(createElement(Comments, { overallGameComment: parts, evaluation: ["cp", "0"], white: true }))

        expect(html).toContain(`class="font-extrabold"`)
        expect(html).toContain("color:var(--foregroundBlackDark)")
    })

    it("shows the game started placeholder for an empty structured comment", () => {
        const html = renderToStaticMarkup(createElement(Comments, { overallGameComment: [], evaluation: ["cp", "0"], white: true }))

        expect(html).toContain("Game Started")
    })
})
