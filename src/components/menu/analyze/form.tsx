"use client"

import { useContext, useEffect, useRef, useState } from "react"
import Arrow from "../../svg/arrow"
import Image from "next/image"
import { Chess } from "chess.js"
import { Data } from "@/context/analyze"
import { ErrorsContext } from "@/context/errors"
import { pushPageError, pushPageWarning } from "@/components/errors/pageErrors"
import { platform } from "../menu"
import { parseGameLink, type ChessComGameType } from "@/lib/gameLink"
import { fetchLichessPgn, resolveChessComGame } from "@/lib/gameLinkFetch"
import {
    INVALID_LINK_ERROR,
    GAME_NOT_FOUND_ERROR,
    USER_NOT_FOUND_ERROR,
    NETWORK_ERROR,
    RATE_LIMITED_ERROR,
    INVALID_PGN_ERROR,
} from "@/lib/gameLinkErrors"
import { GameLinkStatus, GameLinkUsernamePrompt } from "./gameLinkForm"

type format = [string, string, string]

export const FORMATS: format[] = [
    ["Chess.com", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/chesscom.svg`, "platform"],
    ["Lichess.org", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/lichess.svg`, "platform"],
    ["PGN", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/pgn.svg`, "format"],
    ["FEN", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/json.svg`, "format"],
    ["Game Link", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/link.svg`, "link"],
]

type type = [string, string, number]

export const TYPES: type[] = [
    ["Quick", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/quick.svg`, 15],
    ["Basic", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/standard.svg`, 18],
    ["Deep", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/deep.svg`, 21],
]

export function isLinkFormat(i: number): boolean {
    return FORMATS[i][2] === "link"
}

function isLoadablePgn(pgn: string): boolean {
    try {
        new Chess().loadPgn(pgn)
        return true
    } catch {
        return false
    }
}

export default function Form(props: { setData: (data: Data) => void, selectGame: (username: string, platform: platform ) => void, depth: [number, (depth: number) => void], selected: [number, (selected: number) => void] }) {
    const { setData, selectGame } = props
    const errorsContext = useContext(ErrorsContext)
    const setErrors = errorsContext.errors[1]

    const [isSelecting, setSelecting] = useState(false)
    const [value, setValue] = useState("")
    const [selected, select] = props.selected
    const [depth, setDepth] = props.depth
    const [pendingUsername, setPendingUsername] = useState<{ gameId: string, gameType: ChessComGameType } | null>(null)
    const [resolving, setResolving] = useState(false)
    const [statusMessage, setStatusMessage] = useState("")
    const abortRef = useRef<AbortController | null>(null)

    const formRef = useRef<HTMLFormElement>(null)
    const inputRef = useRef<HTMLTextAreaElement>(null)

    const shiftPressed = useRef(false)

    useEffect(() => {
        const previousDepth = localStorage.getItem('depth')
        if (!previousDepth) return

        const previousDepthNumber = Number(previousDepth)

        if (TYPES.some(type => type[2] === previousDepthNumber)) {
            setDepth(previousDepthNumber)
        } else {
            setDepth(15)
            localStorage.setItem('depth', String(15))
        }
    }, [])

    useEffect(() => {
        const previousSelected = localStorage.getItem('format')
        if (!previousSelected) return

        const previousSelectedNumber = Number(previousSelected)

        if (FORMATS[previousSelectedNumber] != null) {
            select(previousSelectedNumber)
        } else {
            select(0)
            localStorage.setItem('format', String(0))
        }
    }, [])
    
    useEffect(() => {
        setValue("")
        setSelecting(false)
    }, [])

    useEffect(() => {
        switch (FORMATS[selected][0]) {
            case "Chess.com":
                const previousChesscomUserName = localStorage.getItem('chesscom') ?? ''
                setValue(previousChesscomUserName)
                break
            case "Lichess.org":
                const previousLichessorgUserName = localStorage.getItem('lichessorg') ?? ''
                setValue(previousLichessorgUserName)
                break
            default:
                setValue("")
        }
    }, [selected])

    async function analyze(e: React.FormEvent) {
        e.preventDefault()

        if (resolving) return

        const trimmed = value.trim()

        switch (FORMATS[selected][0]) {
            case "Chess.com":
                localStorage.setItem("chesscom", trimmed)
                selectGame(trimmed, "chessCom")
                break
            case "Lichess.org":
                localStorage.setItem("lichessorg", trimmed)
                selectGame(trimmed, "lichessOrg")
                break
            case "PGN":
                setData({ format: "pgn", string: value })
                break
            case "FEN":
                setData({ format: "fen", string: value })
                break
            case "Game Link":
                await analyzeLink(value)
                break
        }
    }

    async function runResolve<T>(label: string, work: (controller: AbortController) => Promise<T>): Promise<{ aborted: boolean, value: T | null }> {
        const controller = new AbortController()
        abortRef.current = controller
        setResolving(true)
        setStatusMessage(label)
        try {
            return { aborted: false, value: await work(controller) }
        } catch {
            return { aborted: controller.signal.aborted, value: null }
        } finally {
            setResolving(false)
            abortRef.current = null
            setStatusMessage("")
        }
    }

    async function analyzeLink(raw: string) {
        const parsed = parseGameLink(raw.trim())

        if (parsed === null) {
            await pushPageError(setErrors, INVALID_LINK_ERROR[0], INVALID_LINK_ERROR[1])
            return
        }

        if (parsed.platform === "lichess") {
            const outcome = await runResolve("Finding that game…", (controller) => fetchLichessPgn(parsed.gameId, controller.signal))
            if (outcome.aborted) return
            if (outcome.value === null) {
                await pushPageError(setErrors, GAME_NOT_FOUND_ERROR[0], GAME_NOT_FOUND_ERROR[1])
                return
            }
            if (!isLoadablePgn(outcome.value)) {
                await pushPageError(setErrors, INVALID_PGN_ERROR[0], INVALID_PGN_ERROR[1])
                return
            }
            setData({ format: "pgn", string: outcome.value })
            return
        }

        if (parsed.username === null) {
            setPendingUsername({ gameId: parsed.gameId, gameType: parsed.gameType })
            return
        }

        await resolveChessCom(parsed.username, parsed.gameId, parsed.gameType)
    }

    async function resolveChessCom(username: string, gameId: string, gameType: ChessComGameType) {
        const outcome = await runResolve("Finding that game…", (controller) =>
            resolveChessComGame(username, gameId, gameType, controller.signal, setStatusMessage))

        if (outcome.aborted || outcome.value === null) return

        const result = outcome.value

        if (!result.ok) {
            if (result.reason === "aborted") return
            if (result.reason === "rate-limited") {
                await pushPageWarning(setErrors, RATE_LIMITED_ERROR[0], RATE_LIMITED_ERROR[1])
            } else if (result.reason === "not-found") {
                await pushPageError(setErrors, GAME_NOT_FOUND_ERROR[0], GAME_NOT_FOUND_ERROR[1])
            } else if (result.reason === "user-not-found") {
                await pushPageError(setErrors, USER_NOT_FOUND_ERROR[0], USER_NOT_FOUND_ERROR[1])
            } else {
                await pushPageError(setErrors, NETWORK_ERROR[0], NETWORK_ERROR[1])
            }
            return
        }

        if (!isLoadablePgn(result.pgn)) {
            await pushPageError(setErrors, INVALID_PGN_ERROR[0], INVALID_PGN_ERROR[1])
            return
        }

        setData({ format: "pgn", string: result.pgn, username })
    }

    function changeSelected(i: number) {
        select(i)
        setSelecting(false)

        localStorage.setItem('format', String(i))

        const input = inputRef.current
        input?.focus()
    }

    function changeDepth(depth: number) {
        setDepth(depth)

        localStorage.setItem('depth', String(depth))
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === 'Enter' && !shiftPressed.current) {
            e.preventDefault()
            formRef.current?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        }
        if (e.key === 'Shift') {
            shiftPressed.current = true
        }
    }

    function handleKeyUp(e: React.KeyboardEvent) {
        if (e.key === 'Shift') {
            shiftPressed.current = false
        }
    }

    function isAPlatform(i: number) {
        return FORMATS[i][2] === "platform"
    }

    const inputPlaceholder = isAPlatform(selected) ?
        `Enter your ${FORMATS[selected][0]} user here` :
        isLinkFormat(selected) ?
            "Paste a game link (Chess.com or Lichess)" :
            `Paste your ${FORMATS[selected][0]} code here`

    const analyzeValue = isAPlatform(selected) ?
        "List games" :
        "Analyze"

    return (
        <form ref={formRef} onSubmit={analyze} className="flex flex-col items-center gap-4">
            <textarea spellCheck={false} rows={1} value={value} onKeyDown={handleKeyDown} onKeyUp={handleKeyUp} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setValue(e?.currentTarget.value)} ref={inputRef} placeholder={inputPlaceholder} className="w-[85%] px-2 py-[13px] flex items-center transition-colors text-xl font-bold rounded-borderRoundness border-border hover:border-borderHighlighted focus:border-borderHighlighted border-solid border-[1px] bg-backgroundBoxBox outline-none placeholder:text-placeholder placeholder:font-normal resize-none" />
            {pendingUsername !== null && (
                <GameLinkUsernamePrompt
                    onSubmit={(username) => {
                        const pending = pendingUsername
                        setPendingUsername(null)
                        void resolveChessCom(username, pending.gameId, pending.gameType)
                    }}
                />
            )}
            <div className="w-[85%] flex flex-col gap-2">
                <button type="button" className="flex flex-row gap-1 items-center justify-center w-full h-14 rounded-borderRoundness text-xl bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover hover:text-foregroundHighlighted transition-colors font-bold relative" onClick={e => { e.preventDefault(); setSelecting(isSelecting => !isSelecting) }}>
                    <Image draggable={false} alt="icon" src={FORMATS[selected][1]} width={28} height={28} />
                    {FORMATS[selected][0]}
                    <div className={`absolute h-full right-6 top-0 flex flex-row items-center ${isSelecting ? "" : "rotate-180"}`}><Arrow class="fill-foregroundGrey" /></div>
                </button>
                <div className="flex flex-col gap-2" style={{ display: isSelecting ? "" : "none" }}>
                    <h6 className="mt-2 font-bold flex flex-row gap-1"><Image alt="depth" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/formats.svg`} width={18} height={18} />Game Formats</h6>
                    <ul className="grid grid-cols-2 gap-3">
                        {FORMATS.map((format, i) => {
                            return (
                                <li key={i}>
                                    <button type="button" onClick={() => changeSelected(i)} style={{ gap: i !== 0 ? '.4rem' : '0' }} className="flex flex-row items-center justify-center h-12 w-full hover:text-foregroundHighlighted rounded-borderRoundness text-md bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover transition-colors font-bold">
                                        <Image draggable={false} alt="format" src={format[1]} width={150} height={0} className="h-6 w-fit" priority />
                                        {format[0]}
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                    <h6 className="mt-2 font-bold flex flex-row gap-2"><Image priority alt="depth" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/type.svg`} width={20} height={0} />Analysis Type</h6>
                    <ul className="grid grid-cols-3 gap-3">
                        {TYPES.map((type, i) => {
                            return (
                                <li key={i}>
                                    <button title={`Depth: ${type[2]}`} type="button" onClick={() => changeDepth(type[2])} style={{ gap: i !== 0 ? '.4rem' : '0' }} className={`flex flex-row items-center justify-center h-10 w-full hover:text-foregroundHighlighted rounded-borderRoundness text-md bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover transition-colors font-bold border-backgroundBoxBoxHighlighted ${depth === type[2] ? "border-[2px]" : ""}`}>
                                        <Image draggable={false} alt="format" src={type[1]} width={150} height={0} className="h-5 w-fit" priority />
                                        {type[0]}
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            </div>
            {resolving ? (
                <GameLinkStatus message={statusMessage} onCancel={() => abortRef.current?.abort()} />
            ) : (
                <input type="submit" className="btn-primary w-[85%] h-16 text-2xl" value={analyzeValue} />
            )}
        </form>
    )
}