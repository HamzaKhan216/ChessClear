import { ConfigContext, PieceTheme } from "@/context/config"
import { useContext, useEffect } from "react"

interface PieceThemeOption {
    key: PieceTheme
    label: string
    description: string
}

const pieceThemes: PieceThemeOption[] = [
    { key: "cburnett", label: "Cburnett", description: "Lichess default — clean & modern" },
    { key: "merida", label: "Merida", description: "Classic tournament style" },
    { key: "alpha", label: "Alpha", description: "Minimalist & elegant" },
    { key: "cardinal", label: "Cardinal", description: "Bold contemporary design" },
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
        <section className="border-b border-border pb-2">
            <h2 className="block bg-backgroundBoxBox font-bold text-nowrap p-3 text-foreground">Piece Style</h2>
            {pieceThemes.map((theme) => {
                const isSelected = pieceTheme === theme.key
                return (
                    <button
                        onClick={() => changePieceTheme(theme.key)}
                        type="button"
                        key={theme.key}
                        className="flex flex-row gap-3 items-center hover:bg-black/30 transition-colors hover:text-foregroundHighlighted w-full relative p-2 px-3"
                    >
                        {/* Piece preview strip */}
                        <div className="flex items-center justify-center bg-backgroundBoxDarker rounded border border-border h-10 w-28 overflow-hidden shrink-0 gap-0.5 px-1">
                            {PREVIEW_PIECES.map((p) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    key={p}
                                    src={`/pieces/${theme.key}/${p}.svg`}
                                    width={18}
                                    height={18}
                                    alt={p}
                                    draggable={false}
                                    className="pointer-events-none"
                                />
                            ))}
                        </div>

                        {/* Label */}
                        <div className="flex flex-col items-start gap-0.5 text-left">
                            <span className="font-bold text-base leading-tight">{theme.label}</span>
                            <span className="text-foregroundGrey text-xs leading-tight">{theme.description}</span>
                        </div>

                        {/* Selected dot */}
                        {isSelected && (
                            <div className="w-3 h-3 rounded-full absolute right-4 bg-backgroundBoxBoxHighlighted" />
                        )}
                    </button>
                )
            })}
        </section>
    )
}
