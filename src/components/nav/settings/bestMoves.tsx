import { ConfigContext } from "@/context/config"
import { useContext, useEffect } from "react"
import { boardThemes } from "./themes"
import { Arrow } from "@/components/game/board"
import PieceSVG from "@/components/svg/piece"
import { QUEEN, WHITE } from "chess.js"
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
            <div className="shrink-0 w-10 h-10 flex items-center justify-center rounded-md bg-backgroundBoxDarker border border-neutral-700/60">
                {preview}
            </div>
            <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-foreground leading-tight">{label}</div>
                <div className="text-[11px] text-foregroundGrey mt-0.5">{description}</div>
            </div>
            <ToggleSwitch enabled={enabled} onToggle={onToggle} id={id} />
        </div>
    )
}

export default function BestMoves() {
    const configContext = useContext(ConfigContext)

    const [boardTheme]                      = configContext.boardTheme
    const [showArrows, setShowArrows]       = configContext.showArrows
    const [arrowAfterMove, setArrowAfterMove] = configContext.arrowAfterMove

    const theme = boardThemes[boardTheme]
    const themeClass = `theme-${theme.label.toLowerCase().replace("'", "").replace(" ", "-")}-board`

    useEffect(() => {
        const v = localStorage.getItem('showArrows')
        if (!v) return
        const n = Number(v)
        if (!isNaN(n)) setShowArrows(Boolean(n))
        else { localStorage.setItem('showArrows', '1'); setShowArrows(true) }
    }, [])

    useEffect(() => {
        const v = localStorage.getItem('arrowAfterMove')
        if (!v) return
        const n = Number(v)
        if (!isNaN(n)) setArrowAfterMove(Boolean(n))
        else { localStorage.setItem('arrowAfterMove', '1'); setArrowAfterMove(true) }
    }, [])

    function toggleShowArrows() {
        const next = !showArrows
        localStorage.setItem('showArrows', String(Number(next)))
        setShowArrows(next)
    }

    function toggleArrowAfterMove() {
        const next = !arrowAfterMove
        localStorage.setItem('arrowAfterMove', String(Number(next)))
        setArrowAfterMove(next)
    }

    return (
        <div className="flex flex-col">
            <OptionRow
                id="toggle-show-arrows"
                label="Show best move arrows"
                description="Display engine suggestions as arrows on the board"
                enabled={showArrows}
                onToggle={toggleShowArrows}
                preview={
                    <div className={`grid grid-cols-2 w-fit relative ${themeClass}`}>
                        {Array.from({ length: 4 }).map((_, i) => {
                            const isEvenCol = i % 2 === 0
                            const isEvenRow = Math.floor(i / 2) % 2 === 0
                            const bg = isEvenCol
                                ? (isEvenRow ? theme.white : theme.black)
                                : (isEvenRow ? theme.black : theme.white)
                            return (
                                <div key={i} style={{ backgroundColor: bg }} className="h-4 w-4 relative">
                                    {i === 2 && <PieceSVG className="absolute z-10 top-0 left-0" piece={QUEEN} size={16} color={WHITE} />}
                                </div>
                            )
                        })}
                        {showArrows && (
                            <Arrow
                                move={[{ col: 0, row: 1 }, { col: 1, row: 1 }]}
                                squareSize={16}
                                white
                                class="fill-bestArrow stroke-bestArrow"
                            />
                        )}
                    </div>
                }
            />

            <OptionRow
                id="toggle-arrow-after-move"
                label="Arrow after move"
                description="Show the best move arrow after you play"
                enabled={arrowAfterMove}
                onToggle={toggleArrowAfterMove}
                preview={
                    <div className={`grid grid-cols-2 w-fit relative ${themeClass}`}>
                        {Array.from({ length: 4 }).map((_, i) => {
                            const isEvenCol = i % 2 === 0
                            const isEvenRow = Math.floor(i / 2) % 2 === 0
                            const bg = isEvenCol
                                ? (isEvenRow ? theme.white : theme.black)
                                : (isEvenRow ? theme.black : theme.white)
                            return (
                                <div key={i} style={{ backgroundColor: bg }} className="h-4 w-4 relative">
                                    {(i === 2 || i === 3) && arrowAfterMove && (
                                        <div className="w-full h-full absolute top-0 left-0 opacity-50" style={{ backgroundColor: theme.highlight }} />
                                    )}
                                    {((i === 2 && !arrowAfterMove) || (i === 3 && arrowAfterMove)) && (
                                        <PieceSVG className="absolute z-10 top-0 left-0" piece={QUEEN} size={16} color={WHITE} />
                                    )}
                                </div>
                            )
                        })}
                        <Arrow
                            move={[{ col: 0, row: 1 }, { col: 1, row: 1 }]}
                            squareSize={16}
                            white
                            class="fill-bestArrow stroke-bestArrow"
                        />
                    </div>
                }
            />
        </div>
    )
}