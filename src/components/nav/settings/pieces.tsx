import { ConfigContext, PieceTheme } from "@/context/config"
import { useContext, useEffect } from "react"

interface PieceThemeOption {
    key: PieceTheme
    label: string
    description: string
}

const pieceThemes: PieceThemeOption[] = [
    { key: "cburnett", label: "Cburnett",  description: "Lichess default — clean & modern" },
    { key: "merida",   label: "Merida",    description: "Classic tournament style" },
    { key: "alpha",    label: "Alpha",     description: "Minimalist & elegant" },
    { key: "cardinal", label: "Cardinal",  description: "Bold contemporary design" },
]

// Show king + queen + pawn as preview pieces
const PREVIEW_PIECES = ["wK", "wQ", "wP", "bK", "bQ", "bP"] as const

export default function Pieces() {
    const configContext = useContext(ConfigContext)
    const [pieceTheme, setPieceTheme] = configContext.pieceTheme

    useEffect(() => {
        const stored = localStorage.getItem("pieceTheme") as PieceTheme
        if (["cburnett", "merida", "alpha", "cardinal"].includes(stored)) {
            setPieceTheme(stored)
        } else {
            localStorage.setItem("pieceTheme", "cburnett")
            setPieceTheme("cburnett")
        }
    }, [])

    function changePieceTheme(theme: PieceTheme) {
        setPieceTheme(theme)
        localStorage.setItem("pieceTheme", theme)
    }

    return (
        <div className="grid grid-cols-1 gap-3 p-4">
            {pieceThemes.map((theme) => {
                const isSelected = pieceTheme === theme.key
                return (
                    <button
                        onClick={() => changePieceTheme(theme.key)}
                        type="button"
                        key={theme.key}
                        className={`group relative flex flex-row items-center gap-3 p-3 rounded-lg border text-left transition-all duration-200 cursor-pointer
                            ${isSelected
                                ? 'border-accent bg-accent/5 shadow-[0_0_12px_rgba(212,168,67,0.12)]'
                                : 'border-neutral-800 bg-backgroundBoxDarker hover:border-neutral-600 hover:bg-backgroundBoxBox'
                            } hover:scale-[1.02] active:scale-[0.98]`}
                    >
                        {/* Piece preview strip */}
                        <div className={`flex items-center justify-center rounded-md border h-12 w-[88px] shrink-0 gap-0.5 px-1.5 overflow-hidden
                            ${isSelected ? 'border-accent/30 bg-backgroundBoxBox' : 'border-neutral-700 bg-backgroundBoxBox'}`}>
                            {PREVIEW_PIECES.map((p) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    key={p}
                                    src={`/pieces/${theme.key}/${p}.svg`}
                                    width={20}
                                    height={20}
                                    alt={p}
                                    draggable={false}
                                    className="pointer-events-none"
                                />
                            ))}
                        </div>

                        {/* Label & description */}
                        <div className="flex flex-col gap-0.5 min-w-0">
                            <span className={`font-bold text-sm leading-tight transition-colors
                                ${isSelected ? 'text-accent' : 'text-foreground group-hover:text-foregroundHighlighted'}`}>
                                {theme.label}
                            </span>
                            <span className="text-foregroundGrey text-[11px] leading-tight">{theme.description}</span>
                        </div>

                        {/* Selected dot */}
                        {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-accent absolute top-2.5 right-2.5" />
                        )}
                    </button>
                )
            })}
        </div>
    )
}
