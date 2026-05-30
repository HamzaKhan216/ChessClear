'use client'

import { ConfigContext } from '@/context/config'
import { boardThemes } from '@/components/nav/settings/themes'
import { useContext } from 'react'

const PREVIEW_POSITION = [
    ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
    ['bP', 'bP', 'bP', null, 'bP', 'bP', 'bP', 'bP'],
    [null, null, 'bN', null, null, null, null, null],
    [null, null, null, 'wK', null, null, null, null],
    [null, null, null, 'wP', 'wN', null, null, null],
    [null, null, 'wB', null, null, 'wN', null, null],
    ['wP', 'wP', 'wP', null, null, 'wP', 'wP', 'wP'],
    ['wR', 'wN', 'wB', 'wQ', 'wK', null, null, 'wR'],
]

export default function BoardPreview() {
    const configContext = useContext(ConfigContext)
    const [boardThemeIdx] = configContext.boardTheme
    const [pieceTheme] = configContext.pieceTheme

    const theme = boardThemes[boardThemeIdx]

    return (
        <div className="flex flex-col items-center gap-3 w-full max-w-[200px] mx-auto">
            <div className="w-full aspect-square grid grid-cols-2 rounded overflow-hidden"
                style={{
                    border: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
                }}
            >
                {PREVIEW_POSITION.slice(3, 5).flatMap((row, ri) =>
                    row.slice(3, 5).map((piece, ci) => {
                        const isLight = (ri + ci) % 2 === 0
                        const bgColor = isLight ? theme.white : theme.black

                        return (
                            <div
                                key={`${ri}-${ci}`}
                                style={{ backgroundColor: bgColor }}
                                className="flex items-center justify-center"
                            >
                                {piece && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/pieces/${pieceTheme}/${piece}.svg`}
                                        alt={piece}
                                        draggable={false}
                                        className="w-[90%] h-[90%] pointer-events-none select-none"
                                    />
                                )}
                            </div>
                        )
                    })
                )}
            </div>
            <div className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-foreground tracking-wide">
                    {theme.label}
                </span>
                <span className="text-[10px] text-foregroundGrey/60 font-mono">
                    {pieceTheme.charAt(0).toUpperCase() + pieceTheme.slice(1)} pieces
                </span>
            </div>
        </div>
    )
}
