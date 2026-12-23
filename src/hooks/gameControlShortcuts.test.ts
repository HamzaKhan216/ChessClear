import { describe, expect, it } from "vitest"
import { resolveGameShortcut } from "./gameControlShortcuts"
import type { GameShortcut, GameShortcutEvent } from "./gameControlShortcuts"

function makeEvent(overrides: Partial<GameShortcutEvent> & { key: string }): GameShortcutEvent {
    return {
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        repeat: false,
        target: { tagName: "DIV", isContentEditable: false },
        ...overrides,
    }
}

describe("resolveGameShortcut", () => {
    it("never intercepts Tab", () => {
        expect(resolveGameShortcut(makeEvent({ key: "Tab" }))).toBeNull()
    })

    it.each(["altKey", "ctrlKey", "metaKey", "shiftKey", "repeat"] as const)("ignores modifiers and repeats: %s", modifier => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft", [modifier]: true }))).toBeNull()
    })

    it.each(["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"])("leaves %s targets to native behavior", tagName => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft", target: { tagName, isContentEditable: false } }))).toBeNull()
        expect(resolveGameShortcut(makeEvent({ key: " ", target: { tagName, isContentEditable: false } }))).toBeNull()
    })

    it("leaves contenteditable targets alone", () => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowRight", target: { tagName: "DIV", isContentEditable: true } }))).toBeNull()
    })

    it.each(["button", "link", "textbox", "checkbox", "radio", "combobox", "listbox", "slider", "spinbutton", "switch", "tab", "menuitem", "option", "searchbox", "treeitem", "gridcell"])("leaves role=%s targets alone", role => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowRight", target: { tagName: "DIV", role, isContentEditable: false } }))).toBeNull()
    })

    it("acts globally when not on interactive elements", () => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft" }))).toBe("back")
        expect(resolveGameShortcut(makeEvent({ key: " " }))).toBe("togglePlay")
    })

    it.each<[string, GameShortcut]>([
        ["ArrowLeft", "back"],
        ["ArrowRight", "forward"],
        ["ArrowUp", "first"],
        ["ArrowDown", "last"],
        [" ", "togglePlay"],
        ["f", "flip"],
        ["F", "flip"],
    ])("maps %s globally to %s", (key, shortcut) => {
        expect(resolveGameShortcut(makeEvent({ key }))).toBe(shortcut)
    })

    it("ignores unrelated keys", () => {
        expect(resolveGameShortcut(makeEvent({ key: "a" }))).toBeNull()
    })
})
