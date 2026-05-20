import { BISHOP, Color, KING, KNIGHT, PAWN, PieceSymbol, QUEEN, ROOK, WHITE } from "chess.js"

const grids: { [key in PieceSymbol]: string[] } = {
    [PAWN]: [
        ". . . . . X X X X . . . . .",
        ". . . . X F F F F X . . . .",
        ". . . X F F F H H H X . . .",
        ". . . X F F H H H H X . . .",
        ". . . . X H H H H X . . . .",
        ". . . . . X X X X . . . . .",
        ". . . . . . X X . . . . . .",
        ". . . . . X F F X . . . . .",
        ". . . . X F F H H X . . . .",
        ". . . X F F F H H H X . . .",
        ". . X F F F F H H H H X . .",
        ". X F F F F F H H H H H X .",
        ". X X X X X X X X X X X X ."
    ],
    [KNIGHT]: [
        ". . . . X X X X X . . . . .",
        ". . . X F F F F F X . . . .",
        ". . X F F F X F F H X . . .",
        ". X F F X F X X F H X . . .",
        ". X F F F F X F F H X . . .",
        ". X F F F F F F H H X . . .",
        ". . X F F F F H H X . . . .",
        ". . X F F F H H H X . . . .",
        ". X F F F F H H H H X . . .",
        ". X F F F F H H H H H X . .",
        ". X F F F F H H H H H X . .",
        ". X F F F F H H H H H X . .",
        ". X X X X X X X X X X X . ."
    ],
    [BISHOP]: [
        ". . . . . . X X . . . . . .",
        ". . . . . X F F X . . . . .",
        ". . . . X F F H H X . . . .",
        ". . . . X F F X H X . . . .",
        ". . . X F F X H H H X . . .",
        ". . . X F F F H H H X . . .",
        ". . . X F F F H H H X . . .",
        ". . . . X F F H H X . . . .",
        ". . . . . X H H X . . . . .",
        ". . . . X F F H H X . . . .",
        ". . . X F F F H H H X . . .",
        ". . X F F F F H H H H X . .",
        ". . X X X X X X X X X X . ."
    ],
    [ROOK]: [
        ". . X X . X X . X X . .",
        ". . X F X X F X X H . .",
        ". . X F F F F F H H . .",
        ". . X F F F F F H H . .",
        ". . . X F F F H H X . .",
        ". . . X F F F H H X . .",
        ". . . X F F F H H X . .",
        ". . . X F F F H H X . .",
        ". . . X F F F H H X . .",
        ". . X F F F F H H H X .",
        ". . X F F F F H H H X .",
        ". . X X X X X X X X X ."
    ],
    [QUEEN]: [
        ". X . . X . . X . . X .",
        "X F X X F X X F X X H X",
        "X F F F F F F F H H H X",
        "X F F F F F F F H H H X",
        ". X F F F F F H H H X .",
        ". X F F F F F H H H X .",
        ". . X F F F H H H X . .",
        ". . X F F F H H H X . .",
        ". . X F F F H H H X . .",
        ". X F F F F H H H H H X",
        ". X F F F F H H H H H X",
        ". X X X X X X X X X X X"
    ],
    [KING]: [
        ". . . . . X X . . . . .",
        ". . . . X F H X . . . .",
        ". . . . . X X . . . . .",
        ". . X X X F H X X X . .",
        ". X F F F F F F H H X .",
        "X F F F F F F F H H H X",
        "X F F F F F F F H H H X",
        ". X F F F F F H H H X .",
        ". . X F F F H H H X . .",
        ". . X F F F H H H X . .",
        ". X F F F F H H H H H X",
        ". X F F F F H H H H H X",
        ". X X X X X X X X X X X"
    ]
}

export default function PixelPiece({ piece, color, size }: { piece: PieceSymbol, color: Color, size: number }) {
    const grid = grids[piece]
    if (!grid) return null
    const rows = grid.length
    const cols = grid[0].split(" ").length
    
    const width = cols
    const height = rows
    
    const outlineColor = "#151515"
    const fillColor = color === WHITE ? "#ffffff" : "#454545"
    const shadowColor = color === WHITE ? "#cce4f5" : "#727272"

    return (
        <svg
            width={size}
            height={size}
            viewBox={`0 0 ${width} ${height}`}
            shapeRendering="crispEdges"
            xmlns="http://www.w3.org/2000/svg"
        >
            {grid.map((rowStr, y) => {
                const cells = rowStr.split(" ")
                return cells.map((cell, x) => {
                    if (cell === ".") return null
                    let pixelColor = outlineColor
                    if (cell === "F") pixelColor = fillColor
                    if (cell === "H") pixelColor = shadowColor
                    return (
                        <rect
                            key={`${x}-${y}`}
                            x={x}
                            y={y}
                            width={1}
                            height={1}
                            fill={pixelColor}
                        />
                    )
                })
            })}
        </svg>
    )
}
