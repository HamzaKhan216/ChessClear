import { describe, expect, it, vi } from "vitest"
import { copyText } from "./clipboard"

describe("copyText", () => {
    it("uses the async clipboard API when available", async () => {
        const writeText = vi.fn(async () => undefined)
        Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })

        await expect(copyText("hello")).resolves.toBe(true)
        expect(writeText).toHaveBeenCalledWith("hello")
    })

    it("falls back to execCommand when the clipboard API rejects", async () => {
        const writeText = vi.fn(async () => {
            throw new Error("denied")
        })
        Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
        const execCommand = vi.fn(() => true)
        Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true })

        await expect(copyText("fallback")).resolves.toBe(true)
        expect(execCommand).toHaveBeenCalledWith("copy")
    })

    it("reports failure when no clipboard path works", async () => {
        Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
        Object.defineProperty(document, "execCommand", { value: undefined, configurable: true })

        await expect(copyText("nope")).resolves.toBe(false)
    })
})
