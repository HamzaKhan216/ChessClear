import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8")

describe("global focus baseline", () => {
    it("defines a visible accent focus outline after the utility layer", () => {
        const utilities = css.indexOf("@tailwind utilities")
        const focusRule = css.search(/:focus-visible\s*\{/)

        expect(utilities).toBeGreaterThan(-1)
        expect(focusRule).toBeGreaterThan(utilities)
        expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--accent\)[^}]*outline-offset:\s*2px/)
    })
})

describe("global reduced-motion baseline", () => {
    it("collapses animations, transitions, and smooth scrolling", () => {
        const match = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\}\s*$/)

        expect(match).not.toBeNull()
        const block = match?.[1] ?? ""

        expect(block).toContain("animation-duration: 0.01ms !important")
        expect(block).toContain("animation-iteration-count: 1 !important")
        expect(block).toContain("transition-duration: 0.01ms !important")
        expect(block).toContain("scroll-behavior: auto !important")
    })
})
