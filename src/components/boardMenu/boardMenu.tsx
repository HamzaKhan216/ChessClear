"use client"

import { AnalyzeContext } from '@/context/analyze'
import { ConfigContext } from '@/context/config'
import { ErrorsContext } from '@/context/errors'
import { buildPgn, getDisplayedFen, STANDARD_START_FEN } from '@/engine/analysisBoard'
import { copyText } from '@/lib/clipboard'
import { pushPageSuccess } from '@/components/errors/pageErrors'
import Image from 'next/image'
import Link from 'next/link'
import { useContext, useEffect, useRef, useState } from 'react'

export default function BoardMenu() {
    const analyzeContext = useContext(AnalyzeContext)
    const configContext = useContext(ConfigContext)
    const errorsContext = useContext(ErrorsContext)

    const setWhite = analyzeContext.white[1]
    const setAnimation = analyzeContext.animation[1]
    const [pageState] = analyzeContext.pageState
    const [game] = analyzeContext.game
    const activeMoves = analyzeContext.activeMoves
    const activePath = analyzeContext.activePath
    const [moveNumber] = analyzeContext.moveNumber
    const [players] = analyzeContext.players
    const [result] = analyzeContext.result

    const [, setErrors] = errorsContext.errors

    const showThreats = configContext.showThreats?.[0] ?? false
    const setShowThreats = configContext.showThreats?.[1]

    const [copied, setCopied] = useState<"fen" | "pgn" | null>(null)
    const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => () => {
        if (copiedTimer.current) clearTimeout(copiedTimer.current)
    }, [])

    const isPlayBots = pageState === 'playBots'
    const isBranch = activePath.some(node => node.kind !== 'original')
    const displayedFen = getDisplayedFen(activeMoves, game, moveNumber, isPlayBots) ?? game[0]?.fen ?? STANDARD_START_FEN
    const pgnMoves = isPlayBots
        ? game.slice(0, moveNumber + 1)
        : isBranch
            ? activeMoves
            : game
    const canCopyPgn = pgnMoves.length > 1

    function flipBoard() {
        setAnimation(false)
        setWhite(prev => !prev)
    }

    function toggleThreats() {
        if (!setShowThreats) return
        setShowThreats(!showThreats)
    }

    async function handleCopy(kind: "fen" | "pgn") {
        const text = kind === "fen"
            ? displayedFen
            : buildPgn(pgnMoves, {
                White: players[0]?.name,
                Black: players[1]?.name,
                Result: result || undefined,
            })

        const success = await copyText(text)
        if (!success) return

        pushPageSuccess(setErrors, `${kind.toUpperCase()} copied`)
        setCopied(kind)
        if (copiedTimer.current) clearTimeout(copiedTimer.current)
        copiedTimer.current = setTimeout(() => setCopied(null), 2000)
    }

    const toolClass = "icon-btn h-7 px-1.5 gap-1 text-[11px] font-bold leading-none disabled:opacity-40"

    return (
        <div className="flex w-[85%] mx-auto flex-row items-center justify-between gap-1">
            <div className="flex flex-1 flex-row items-center justify-center gap-0.5">
                <button className={toolClass} onClick={flipBoard} type='button' title="Flip board (F)" aria-label="Flip board (F)">
                    <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/flip.svg`} title='Flip Board' alt="" width={15} height={15} className='min-w-[15px]' />
                    <span className="hidden reduceNav:inline">Flip</span>
                </button>
                <button
                    className={`${toolClass} ${showThreats ? 'bg-highlightMistake/10 text-highlightMistake hover:text-highlightMistake' : ''}`}
                    onClick={toggleThreats}
                    type='button'
                    aria-label="Show threats"
                    aria-pressed={showThreats}
                    title={showThreats ? "Hide threats" : "Show threats"}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width={15} height={15} aria-hidden="true">
                        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                        <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span>Threats</span>
                </button>
                <button
                    className={`${toolClass} ${copied === 'fen' ? 'text-highlightBest' : ''}`}
                    onClick={() => handleCopy("fen")}
                    type='button'
                    aria-label="Copy FEN"
                    title="Copy FEN"
                >
                    {copied === 'fen' ? '✓ FEN' : 'FEN'}
                </button>
                <button
                    className={`${toolClass} ${copied === 'pgn' ? 'text-highlightBest' : ''}`}
                    onClick={() => handleCopy("pgn")}
                    type='button'
                    aria-label="Copy PGN"
                    title="Copy PGN"
                    disabled={!canCopyPgn}
                >
                    {copied === 'pgn' ? '✓ PGN' : 'PGN'}
                </button>
            </div>
            <Link href="/settings" className='icon-btn h-7 w-7 shrink-0' type='button' aria-label="Settings" title="Settings">
                <Image className='min-w-[17px]' src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/settings.svg`} title='Settings' alt="Settings" width={17} height={17} />
            </Link>
            <span role="status" className="sr-only">{copied ? `${copied.toUpperCase()} copied` : ""}</span>
        </div>
    )
}
