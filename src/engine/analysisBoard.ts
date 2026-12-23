import { Chess, PieceSymbol } from "chess.js"
import { deformatSquare, square } from "./stockfish"
import type { move } from "./stockfish"

export interface MoveInput {
    from: string
    to: string
    promotion?: PieceSymbol
}

export const STANDARD_START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

export function getDisplayedFen(activeMoves: move[], game: move[], moveNumber: number, playBots: boolean): string | undefined {
    const currentMove = playBots ? game[moveNumber] : activeMoves[activeMoves.length - 1]
    return currentMove?.fen ?? game[0]?.fen
}

function isMoveEntry(entry: move): boolean {
    return Boolean(entry.san || entry.movement?.length)
}

export function buildPgn(moves: move[], headers: Record<string, string | undefined> = {}): string {
    const firstIsMove = moves.length > 0 && isMoveEntry(moves[0])
    const startFen = firstIsMove ? STANDARD_START_FEN : moves[0]?.fen ?? STANDARD_START_FEN
    const entries = firstIsMove ? moves : moves.slice(1)

    const chess = new Chess(startFen)
    const tokens: string[] = []

    for (let index = 0; index < entries.length; index += 1) {
        const entry = entries[index]
        if (!isMoveEntry(entry)) continue

        const turn = chess.turn()
        const moveNumber = chess.moveNumber()
        let applied: { san: string }

        try {
            if (entry.san) {
                applied = chess.move(entry.san)
            } else {
                const [fromSquare, toSquare] = entry.movement ?? []
                if (!fromSquare || !toSquare) break
                const from = deformatSquare(fromSquare)
                const to = deformatSquare(toSquare)
                const legal = chess.moves({ verbose: true }).filter(candidate => candidate.from === from && candidate.to === to)
                if (legal.length === 0) break
                const candidate = legal.find(move => move.promotion === "q") ?? legal[0]
                applied = chess.move({ from, to, promotion: candidate.promotion })
            }
        } catch {
            break
        }

        if (turn === "w") {
            tokens.push(`${moveNumber}.`)
        } else if (index === 0) {
            tokens.push(`${moveNumber}...`)
        }
        tokens.push(applied.san)
    }

    const result = headers.Result || "*"
    tokens.push(result)

    const headerEntries: [string, string][] = []
    if (headers.White) headerEntries.push(["White", headers.White])
    if (headers.Black) headerEntries.push(["Black", headers.Black])
    if (headers.Result) headerEntries.push(["Result", headers.Result])
    if (startFen !== STANDARD_START_FEN) {
        headerEntries.push(["SetUp", "1"])
        headerEntries.push(["FEN", startFen])
    }

    const headerText = headerEntries
        .map(([key, value]) => `[${key} "${value.replace(/"/g, '\\"')}"]`)
        .join("\n")

    return headerText ? `${headerText}\n\n${tokens.join(" ")}` : tokens.join(" ")
}

export function getBestMoveInput(fen: string, bestMove: square[] | undefined, bestMoveSan?: string): MoveInput | null {
    if (!bestMove || bestMove.length < 2) return null

    const from = deformatSquare(bestMove[0])
    const to = deformatSquare(bestMove[1])

    let chess: Chess
    try {
        chess = new Chess(fen)
    } catch {
        return null
    }

    const legal = chess.moves({ verbose: true }).filter(move => move.from === from && move.to === to)
    if (legal.length === 0) return null

    const promotionMatch = bestMoveSan?.match(/=([QRBN])/i)
    const promotion = (promotionMatch?.[1]?.toLowerCase() as PieceSymbol | undefined)
        ?? legal.find(move => move.promotion)?.promotion

    return promotion ? { from, to, promotion } : { from, to }
}
