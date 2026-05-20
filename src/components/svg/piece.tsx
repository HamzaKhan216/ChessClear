"use client"

import { Color, PieceSymbol, WHITE } from "chess.js"
import { useContext } from "react"
import { ConfigContext, PieceTheme } from "@/context/config"

export type Dataset = { [key: string]: (string|boolean|number|undefined|null|object) }

export function getPropsDataset(dataset: Dataset) {
    const propsDatasetEntries = Object.entries(dataset).map(([key, value]) => {
        return ['data-' + key, value]
    })

    return Object.fromEntries(propsDatasetEntries) as Dataset
}

// Maps chess.js PieceSymbol (lowercase) to the uppercase letter used in Lichess filenames
const PIECE_FILE_MAP: Record<PieceSymbol, string> = {
    k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P'
}

export default function PieceSVG({ piece, color, size, dataset, className, style, draggable, title, themeOverride }: { piece: PieceSymbol, color: Color, size: number, dataset?: Dataset, className?: string, style?: React.CSSProperties, draggable?: boolean, title?: string, themeOverride?: PieceTheme }) {
    const propsDataset = getPropsDataset(dataset ?? {})

    const configContext = useContext(ConfigContext)
    const [pieceTheme] = configContext.pieceTheme
    const activeTheme = themeOverride ?? pieceTheme

    const fileName = `${color}${PIECE_FILE_MAP[piece]}.svg`
    const src = `/pieces/${activeTheme}/${fileName}`

    return (
        <div title={title} draggable={draggable} {...propsDataset} className={className} style={style}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={size} height={size} alt={`${color}${piece}`} draggable={false} />
        </div>
    )
}