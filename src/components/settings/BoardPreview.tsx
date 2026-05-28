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

const BOARD_SIZE = 280
const SQ = BOARD_SIZE / 2

export default function BoardPreview() {
    const configContext = useContext(ConfigContext)
    const [boardThemeIdx] = configContext.boardTheme
    const [pieceTheme] = configContext.pieceTheme

    const theme = boardThemes[boardThemeIdx]

    return (
        <div className="flex flex-col items-center gap-4">
            <div
                style={{
                    width: BOARD_SIZE,
                    height: BOARD_SIZE,
                    display: 'grid',
                    gridTemplateColumns: `repeat(2, ${SQ}px)`,
                    gridTemplateRows: `repeat(2, ${SQ}px)`,
                    borderRadius: '4px',
                    overflow: 'hidden',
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
                                style={{
                                    backgroundColor: bgColor,
                                    width: SQ,
                                    height: SQ,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    position: 'relative',
                                }}
                            >
                                {piece && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/pieces/${pieceTheme}/${piece}.svg`}
                                        alt={piece}
                                        draggable={false}
                                        style={{
                                            width: SQ - 8,
                                            height: SQ - 8,
                                            pointerEvents: 'none',
                                            userSelect: 'none',
                                        }}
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
