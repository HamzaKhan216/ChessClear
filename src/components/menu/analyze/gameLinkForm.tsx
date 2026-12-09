"use client"

import { useState } from "react"

export function GameLinkUsernamePrompt(props: { onSubmit: (username: string) => void, disabled?: boolean }) {
    const [value, setValue] = useState("")

    function submit(e: React.FormEvent) {
        e.preventDefault()
        const trimmed = value.trim()
        if (trimmed === "") return
        props.onSubmit(trimmed)
    }

    return (
        <form onSubmit={submit} className="w-[85%] flex flex-col gap-2">
            <input
                type="text"
                value={value}
                disabled={props.disabled}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setValue(e.currentTarget.value)}
                placeholder="Which Chess.com account played this game?"
                className="w-full px-2 py-[13px] text-xl font-bold rounded-borderRoundness border-border hover:border-borderHighlighted focus:border-borderHighlighted border-solid border-[1px] bg-backgroundBoxBox outline-none placeholder:text-placeholder placeholder:font-normal"
            />
            <button type="submit" disabled={props.disabled} className="btn-primary w-full h-14 text-xl">
                Analyze
            </button>
        </form>
    )
}

export function GameLinkStatus(props: { message: string, onCancel: () => void }) {
    return (
        <div className="w-[85%] flex flex-row items-center justify-between gap-3 px-2 py-[13px] rounded-borderRoundness border-border border-solid border-[1px] bg-backgroundBoxBox">
            <span className="text-lg font-bold">{props.message}</span>
            <button type="button" onClick={props.onCancel} className="text-xl font-bold text-foregroundHighlighted hover:underline">
                Cancel
            </button>
        </div>
    )
}
