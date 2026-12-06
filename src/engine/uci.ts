import type { PieceSymbol } from "chess.js"
import type { square } from "./stockfish"

function toSquare(name: string): square {
    return { col: name.charCodeAt(0) - 97, row: Number(name[1]) - 1 }
}

export function parseUciBestMove(line: string): { movement: square[]; promotion?: PieceSymbol } | null {
    const bestMoveLine = line.split("\n").find(candidate => candidate.startsWith("bestmove"))
    if (!bestMoveLine) return null

    const move = bestMoveLine.split(/\s+/)[1]
    if (!move || move === "(none)") return null

    const movement = [move.slice(0, 2), move.slice(2, 4)].map(toSquare)
    const promotion = move[4] as PieceSymbol | undefined

    return promotion ? { movement, promotion } : { movement }
}

export function parseUciStaticEval(line: string): string[] | null {
    const scores = [...line.matchAll(/score (cp|mate) (-?\d+)/g)]
    const last = scores[scores.length - 1]
    if (!last) return null

    return [last[1], last[2]]
}
