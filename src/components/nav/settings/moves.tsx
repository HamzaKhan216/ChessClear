import { ConfigContext } from "@/context/config"
import { useContext, useEffect, useState } from "react"
import { boardThemes } from "./themes"
import { BISHOP, ROOK, WHITE } from "chess.js"
import PieceSVG from "@/components/svg/piece"
import SoundMax from "@/components/svg/soundMax"
import SoundMute from "@/components/svg/sound-mute"
import ToggleSwitch from "./ToggleSwitch"

interface OptionRowProps {
    label: string
    description: string
    enabled: boolean
    onToggle: () => void
    preview: React.ReactNode
    id: string
}

function OptionRow({ label, description, enabled, onToggle, preview, id }: OptionRowProps) {
    return (
        <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-800/60 last:border-b-0">
            {/* Mini preview */}
            <div className="shrink-0 w-10 h-10 flex items-center justify-center rounded-md bg-backgroundBoxDarker border border-neutral-700/60">
                {preview}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-foreground leading-tight">{label}</div>
                <div className="text-[11px] text-foregroundGrey mt-0.5">{description}</div>
            </div>

            {/* Toggle */}
            <ToggleSwitch enabled={enabled} onToggle={onToggle} id={id} />
        </div>
    )
}

export default function Moves() {
    const [animateMovesMoved, setAnimateMovesMoved] = useState(false)

    const configContext = useContext(ConfigContext)
    const [boardTheme] = configContext.boardTheme
    const [showLegalMoves, setShowLegalMoves] = configContext.showLegalMoves
    const [animateMoves, setAnimateMoves]     = configContext.animateMoves
    const [boardSounds, setBoardSounds]       = configContext.boardSounds

    useEffect(() => {
        const id = setInterval(() => setAnimateMovesMoved(prev => !prev), 2000)
        return () => clearInterval(id)
    }, [])

    useEffect(() => {
        const v = localStorage.getItem('showLegalMoves')
        if (!v) return
        const n = Number(v)
        if (!isNaN(n)) setShowLegalMoves(Boolean(n))
        else { localStorage.setItem('showLegalMoves', '1'); setShowLegalMoves(true) }
    }, [])

    useEffect(() => {
        const v = localStorage.getItem('animateMoves')
        if (!v) return
        const n = Number(v)
        if (!isNaN(n)) setAnimateMoves(Boolean(n))
        else { localStorage.setItem('animateMoves', '1'); setAnimateMoves(true) }
    }, [])

    useEffect(() => {
        const v = localStorage.getItem('boardSounds')
        if (!v) return
        const n = Number(v)
        if (!isNaN(n)) setBoardSounds(Boolean(n))
        else { localStorage.setItem('boardSounds', '1'); setBoardSounds(true) }
    }, [])

    function toggleShowLegalMoves() {
        const next = !showLegalMoves
        localStorage.setItem('showLegalMoves', String(Number(next)))
        setShowLegalMoves(next)
    }

    function toggleAnimateMoves() {
        const next = !animateMoves
        localStorage.setItem('animateMoves', String(Number(next)))
        setAnimateMoves(next)
    }

    function toggleBoardSounds() {
        const next = !boardSounds
        localStorage.setItem('boardSounds', String(Number(next)))
        setBoardSounds(next)
    }

    const theme = boardThemes[boardTheme]

    return (
        <div className="flex flex-col">
            <OptionRow
                id="toggle-legal-moves"
                label="Show legal moves"
                description="Highlight available squares when picking a piece"
                enabled={showLegalMoves}
                onToggle={toggleShowLegalMoves}
                preview={
                    <div className="grid grid-cols-2 w-fit">
                        {Array.from({ length: 4 }).map((_, i) => {
                            const isEvenCol = i % 2 === 0
                            const isEvenRow = Math.floor(i / 2) % 2 === 0
                            const bg = isEvenCol
                                ? (isEvenRow ? theme.white : theme.black)
                                : (isEvenRow ? theme.black : theme.white)
                            return (
                                <div key={i} style={{ backgroundColor: bg }} className="h-4 w-4 relative">
                                    {i === 2 && (
                                        <PieceSVG className="absolute z-10 top-0 left-0" piece={BISHOP} size={16} color={WHITE} />
                                    )}
                                    {i === 1 && showLegalMoves && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="bg-black opacity-25 w-[40%] h-[40%] rounded-full" />
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                }
            />

            <OptionRow
                id="toggle-animate-moves"
                label="Animate moves"
                description="Smoothly slide pieces across the board"
                enabled={animateMoves}
                onToggle={toggleAnimateMoves}
                preview={
                    <div className="grid grid-cols-2 w-fit relative overflow-hidden">
                        {Array.from({ length: 4 }).map((_, i) => {
                            const isEvenCol = i % 2 === 0
                            const isEvenRow = Math.floor(i / 2) % 2 === 0
                            const bg = isEvenCol
                                ? (isEvenRow ? theme.white : theme.black)
                                : (isEvenRow ? theme.black : theme.white)
                            return (
                                <div key={i} style={{ backgroundColor: bg }} className="h-4 w-4 relative">
                                    {i === 2 && (
                                        <>
                                            <PieceSVG
                                                style={{
                                                    transform: animateMovesMoved ? 'translateX(16px)' : '',
                                                    transition: animateMoves ? '300ms linear' : '',
                                                }}
                                                className="absolute z-10 top-0 left-0"
                                                piece={ROOK} size={16} color={WHITE}
                                            />
                                            <div className="w-full h-full opacity-50 absolute top-0 left-0" style={{ backgroundColor: theme.highlight }} />
                                        </>
                                    )}
                                    {i === 3 && (
                                        <div className="w-full h-full opacity-50 absolute top-0 left-0" style={{ backgroundColor: theme.highlight }} />
                                    )}
                                </div>
                            )
                        })}
                    </div>
                }
            />

            <OptionRow
                id="toggle-board-sounds"
                label="Board sounds"
                description="Play audio cues for moves and captures"
                enabled={boardSounds}
                onToggle={toggleBoardSounds}
                preview={
                    <div className="flex items-center justify-center w-full h-full">
                        {boardSounds
                            ? <SoundMax display={true} size={22} />
                            : <SoundMute display={true} size={22} />
                        }
                    </div>
                }
            />
        </div>
    )
}