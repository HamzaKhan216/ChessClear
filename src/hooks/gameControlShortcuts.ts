export type GameShortcut = "back" | "forward" | "first" | "last" | "togglePlay" | null

export type GameShortcutEvent = {
    key: string
    altKey: boolean
    ctrlKey: boolean
    metaKey: boolean
    shiftKey: boolean
    repeat: boolean
    target: {
        tagName: string
        type?: string
        role?: string | null
        isContentEditable: boolean
    }
}

const INTERACTIVE_TAGS = new Set(["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"])

const INTERACTIVE_ROLES = new Set([
    "button",
    "link",
    "textbox",
    "checkbox",
    "radio",
    "combobox",
    "listbox",
    "slider",
    "spinbutton",
    "switch",
    "tab",
    "menuitem",
    "option",
    "searchbox",
    "treeitem",
    "gridcell",
])

const SHORTCUTS: Record<string, Exclude<GameShortcut, null>> = {
    ArrowLeft: "back",
    ArrowRight: "forward",
    ArrowUp: "first",
    ArrowDown: "last",
    " ": "togglePlay",
}

export function resolveGameShortcut(event: GameShortcutEvent, insideGameRegion: boolean): GameShortcut {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return null
    if (event.key === "Tab") return null

    const target = event.target
    if (INTERACTIVE_TAGS.has(target.tagName.toUpperCase())) return null
    if (target.isContentEditable) return null
    if (target.role && INTERACTIVE_ROLES.has(target.role)) return null

    if (!insideGameRegion) return null

    return SHORTCUTS[event.key] ?? null
}
