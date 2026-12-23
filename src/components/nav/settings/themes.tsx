import { ConfigContext } from "@/context/config"
import { useContext, useEffect } from "react"

type boardThemeLabel = "Knight's Court" | "Green" | "Brown" | "Gray" | "Red" | "Purple" | "Orange"

interface boardTheme {
    label: boardThemeLabel,
    black: string,
    white: string,
    highlight: string,
}

export const boardThemes: boardTheme[] = [
    { label: "Knight's Court", black: "#4A6FA5", white: "#E8DCC8", highlight: "#D4A843" },
    { label: "Green",          black: "#769656", white: "#eeeed2", highlight: "#ffff33" },
    { label: "Brown",          black: "#b58863", white: "#f0d9b5", highlight: "#ffff33" },
    { label: "Gray",           black: "#4f4f4f", white: "#e3e3e3", highlight: "#ffff33" },
    { label: "Red",            black: "#ba5546", white: "#f0d8bf", highlight: "#f8f893" },
    { label: "Purple",         black: "#8877b7", white: "#efefef", highlight: "#7dacc9" },
    { label: "Orange",         black: "#d08b18", white: "#fce4b2", highlight: "#ffff33" },
]

export default function Themes() {
    const configContext = useContext(ConfigContext)
    const [boardTheme, setBoardTheme] = configContext.boardTheme

    useEffect(() => {
        const stored = Number(localStorage.getItem('boardTheme'))
        if (boardThemes[stored] != null) {
            setBoardTheme(stored)
        } else {
            localStorage.setItem('boardTheme', '0')
            setBoardTheme(0)
        }
    }, [])

    function changeBoardTheme(i: number) {
        setBoardTheme(i)
        localStorage.setItem('boardTheme', String(i))
    }

    return (
        <div className="grid grid-cols-2 gap-2.5 p-4">
            {boardThemes.map((theme, i) => {
                const isSelected = boardTheme === i
                return (
                    <button
                        onClick={() => changeBoardTheme(i)}
                        type="button"
                        key={i}
                        className={`group relative flex flex-col items-center gap-2.5 p-3 rounded-lg border transition-all duration-200 cursor-pointer
                            ${isSelected
                                ? 'border-accent bg-accent/5 shadow-[0_0_16px_rgba(212,168,67,0.2)]'
                                : 'border-border bg-backgroundBoxDarker hover:border-foregroundGrey/60 hover:bg-backgroundBoxBox'
                            } hover:scale-[1.02] active:scale-[0.98]`}
                    >
                        {/* 4-square chess board swatch */}
                        <div className="grid grid-cols-2 rounded overflow-hidden shadow-md shrink-0 w-11 h-11">
                            {Array.from({ length: 4 }).map((_, si) => {
                                const col = si % 2
                                const row = Math.floor(si / 2)
                                const isLight = (col + row) % 2 === 0
                                return (
                                    <div
                                        key={si}
                                        style={{ backgroundColor: isLight ? theme.white : theme.black }}
                                    />
                                )
                            })}
                        </div>

                        {/* Label */}
                        <span className={`text-[11px] font-bold text-center leading-tight transition-colors
                            ${isSelected ? 'text-accent' : 'text-foregroundGrey group-hover:text-foreground'}`}>
                            {theme.label}
                        </span>

                        {/* Selected indicator */}
                        {isSelected && (
                            <div
                                className="absolute top-2 right-2 w-2 h-2 rounded-full"
                                style={{ backgroundColor: theme.black }}
                            />
                        )}
                    </button>
                )
            })}
        </div>
    )
}