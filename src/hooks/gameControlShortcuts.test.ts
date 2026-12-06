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
        expect(resolveGameShortcut(makeEvent({ key: "Tab" }), true)).toBeNull()
    })

    it.each(["altKey", "ctrlKey", "metaKey", "shiftKey", "repeat"] as const)("ignores modifiers and repeats: %s", modifier => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft", [modifier]: true }), true)).toBeNull()
    })

    it.each(["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"])("leaves %s targets to native behavior", tagName => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft", target: { tagName, isContentEditable: false } }), true)).toBeNull()
        expect(resolveGameShortcut(makeEvent({ key: " ", target: { tagName, isContentEditable: false } }), true)).toBeNull()
    })

    it("leaves contenteditable targets alone", () => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowRight", target: { tagName: "DIV", isContentEditable: true } }), true)).toBeNull()
    })

    it.each(["button", "link", "textbox", "checkbox", "radio", "combobox", "listbox", "slider", "spinbutton", "switch", "tab", "menuitem", "option", "searchbox", "treeitem", "gridcell"])("leaves role=%s targets alone", role => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowRight", target: { tagName: "DIV", role, isContentEditable: false } }), true)).toBeNull()
    })

    it("does not act on arrows or Space outside the game region", () => {
        expect(resolveGameShortcut(makeEvent({ key: "ArrowLeft" }), false)).toBeNull()
        expect(resolveGameShortcut(makeEvent({ key: " " }), false)).toBeNull()
    })

    it.each<[string, GameShortcut]>([
        ["ArrowLeft", "back"],
        ["ArrowRight", "forward"],
        ["ArrowUp", "first"],
        ["ArrowDown", "last"],
        [" ", "togglePlay"],
    ])("maps %s inside the region to %s", (key, shortcut) => {
        expect(resolveGameShortcut(makeEvent({ key }), true)).toBe(shortcut)
    })

    it("ignores unrelated keys", () => {
        expect(resolveGameShortcut(makeEvent({ key: "a" }), true)).toBeNull()
    })
})
