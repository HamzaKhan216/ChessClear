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
                className="input-base px-3 py-[13px] text-xl font-bold placeholder:font-normal"
            />
            <button type="submit" disabled={props.disabled} className="btn-primary w-full h-14 text-xl">
                Analyze
            </button>
        </form>
    )
}

export function GameLinkStatus(props: { message: string, onCancel: () => void }) {
    return (
        <div className="input-base w-[85%] flex flex-row items-center justify-between gap-3 px-3 py-[13px]">
            <span className="text-lg font-bold">{props.message}</span>
            <button type="button" onClick={props.onCancel} className="btn-secondary h-9 px-3 text-sm shrink-0">
                Cancel
            </button>
        </div>
    )
}
