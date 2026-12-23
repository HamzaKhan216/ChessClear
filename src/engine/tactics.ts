import { Chess, Color, PieceSymbol, Square } from "chess.js"

export const TACTIC_PIECE_VALUES: Record<PieceSymbol, number> = {
    p: 1,
    n: 3,
    b: 3,
    r: 5,
    q: 9,
    k: 0,
}

export const TACTIC_PIECE_NAMES: Record<PieceSymbol, string> = {
    p: "Pawn",
    n: "Knight",
    b: "Bishop",
    r: "Rook",
    q: "Queen",
    k: "King",
}

export interface PinInfo {
    color: Color
    king: Square
    piece: Square
    pieceType: PieceSymbol
    pinner: Square
    pinnerType: PieceSymbol
    line: Square[]
}

export interface TacticalTarget {
    square: Square
    type: PieceSymbol
    value: number
    isKing: boolean
    isDefended: boolean
}

export interface PieceTacticalInfo {
    square: Square
    type: PieceSymbol
    color: Color
    value: number
    targets: TacticalTarget[]
    forkTargets: TacticalTarget[]
    isFork: boolean
    isPinned: boolean
    pin: PinInfo | null
    pins: PinInfo[]
    attacksKing: boolean
}

export interface ThreatArrow {
    from: Square
    to: Square
    attackerType: PieceSymbol
    attackerColor: Color
    targetType: PieceSymbol
    targetValue: number
    targetDefended: boolean
    isFork: boolean
}

export interface ForkInfo {
    from: Square
    type: PieceSymbol
    color: Color
    targets: Square[]
}

export interface PositionTactics {
    fen: string
    turn: Color
    check: Square | null
    pins: PinInfo[]
    forks: ForkInfo[]
    threats: ThreatArrow[]
    pieces: Partial<Record<Square, PieceTacticalInfo>>
}

const FILES = "abcdefgh"

const DIRECTIONS = [
    { dc: 1, dr: 0, diagonal: false },
    { dc: -1, dr: 0, diagonal: false },
    { dc: 0, dr: 1, diagonal: false },
    { dc: 0, dr: -1, diagonal: false },
    { dc: 1, dr: 1, diagonal: true },
    { dc: 1, dr: -1, diagonal: true },
    { dc: -1, dr: 1, diagonal: true },
    { dc: -1, dr: -1, diagonal: true },
]

const tacticsCache = new Map<string, PositionTactics>()
const MAX_CACHED_POSITIONS = 32

function squareAt(col: number, row: number): Square | null {
    if (col < 0 || col > 7 || row < 0 || row > 7) return null
    return `${FILES[col]}${row + 1}` as Square
}

function squareCoords(square: Square) {
    return { col: square.charCodeAt(0) - 97, row: Number(square[1]) - 1 }
}

function invertColor(color: Color): Color {
    return color === "w" ? "b" : "w"
}

export function computePins(chess: Chess): PinInfo[] {
    const pins: PinInfo[] = []
    const board = chess.board()

    for (const kingColor of ["w", "b"] as Color[]) {
        let king: Square | null = null
        for (const row of board) {
            for (const cell of row) {
                if (cell?.type === "k" && cell.color === kingColor) king = cell.square
            }
        }
        if (!king) continue

        const { col, row } = squareCoords(king)
        for (const dir of DIRECTIONS) {
            let candidate: { square: Square; type: PieceSymbol } | null = null
            const line: Square[] = [king]
            let c = col + dir.dc
            let r = row + dir.dr

            while (true) {
                const current = squareAt(c, r)
                if (!current) break
                line.push(current)
                const cell = chess.get(current)
                if (cell) {
                    if (!candidate) {
                        if (cell.color !== kingColor) break
                        candidate = { square: current, type: cell.type }
                    } else {
                        if (cell.color !== kingColor) {
                            const isSlider = cell.type === "q" || (dir.diagonal ? cell.type === "b" : cell.type === "r")
                            if (isSlider) {
                                pins.push({
                                    color: kingColor,
                                    king,
                                    piece: candidate.square,
                                    pieceType: candidate.type,
                                    pinner: current,
                                    pinnerType: cell.type,
                                    line: [...line],
                                })
                            }
                        }
                        break
                    }
                }
                c += dir.dc
                r += dir.dr
            }
        }
    }

    return pins
}

export function analyzePosition(fen: string): PositionTactics {
    const cached = tacticsCache.get(fen)
    if (cached) return cached

    const chess = new Chess(fen)
    const turn = chess.turn()
    const pins = computePins(chess)

    const pinByPinned = new Map<Square, PinInfo>()
    const pinsByPinner = new Map<Square, PinInfo[]>()
    for (const pin of pins) {
        pinByPinned.set(pin.piece, pin)
        const list = pinsByPinner.get(pin.pinner) ?? []
        list.push(pin)
        pinsByPinner.set(pin.pinner, list)
    }

    const occupied: { square: Square; type: PieceSymbol; color: Color; value: number }[] = []
    for (const row of chess.board()) {
        for (const cell of row) {
            if (!cell) continue
            occupied.push({
                square: cell.square,
                type: cell.type,
                color: cell.color,
                value: TACTIC_PIECE_VALUES[cell.type],
            })
        }
    }
    const pieceAt = new Map(occupied.map(piece => [piece.square, piece]))

    const legalTo = new Map<Square, Set<Square>>()
    for (const legalMove of chess.moves({ verbose: true })) {
        let destinations = legalTo.get(legalMove.from)
        if (!destinations) {
            destinations = new Set<Square>()
            legalTo.set(legalMove.from, destinations)
        }
        destinations.add(legalMove.to)
    }

    const defenderCount = new Map<Square, number>()
    const attackerSquares = new Map<Square, Square[]>()
    for (const piece of occupied) {
        defenderCount.set(piece.square, chess.attackers(piece.square, piece.color).length)
        attackerSquares.set(piece.square, chess.attackers(piece.square, invertColor(piece.color)))
    }

    const edges = new Map<Square, Square[]>()
    const addEdge = (from: Square, to: Square) => {
        const targets = edges.get(from) ?? []
        targets.push(to)
        edges.set(from, targets)
    }

    for (const target of occupied) {
        const attackers = attackerSquares.get(target.square) ?? []
        const defended = (defenderCount.get(target.square) ?? 0) > 0

        for (const from of attackers) {
            const attacker = pieceAt.get(from)
            if (!attacker) continue

            let legal: boolean
            if (target.type === "k") {
                legal = !pinByPinned.has(from)
            } else if (attacker.type === "k") {
                legal = attacker.color === turn
                    ? (legalTo.get(from)?.has(target.square) ?? false)
                    : !defended
            } else if (attacker.color === turn) {
                legal = legalTo.get(from)?.has(target.square) ?? false
            } else {
                const pin = pinByPinned.get(from)
                legal = !pin || pin.pinner === target.square
            }

            if (legal) addEdge(from, target.square)
        }
    }

    const pieces: Partial<Record<Square, PieceTacticalInfo>> = {}
    const forks: ForkInfo[] = []
    const threats: ThreatArrow[] = []

    for (const piece of occupied) {
        const targets: TacticalTarget[] = (edges.get(piece.square) ?? []).map(targetSquare => {
            const target = pieceAt.get(targetSquare) as { square: Square; type: PieceSymbol; color: Color; value: number }
            return {
                square: target.square,
                type: target.type,
                value: target.value,
                isKing: target.type === "k",
                isDefended: (defenderCount.get(target.square) ?? 0) > 0,
            }
        }).sort((a, b) => (Number(b.isKing) - Number(a.isKing)) || b.value - a.value)

        const forkTargets = targets.filter(target => target.isKing || target.value >= piece.value || !target.isDefended)
        const isFork = forkTargets.length >= 2
        const pin = pinByPinned.get(piece.square) ?? null

        const info: PieceTacticalInfo = {
            square: piece.square,
            type: piece.type,
            color: piece.color,
            value: piece.value,
            targets,
            forkTargets,
            isFork,
            isPinned: pin !== null,
            pin,
            pins: pinsByPinner.get(piece.square) ?? [],
            attacksKing: targets.some(target => target.isKing),
        }
        pieces[piece.square] = info

        if (isFork) {
            forks.push({
                from: piece.square,
                type: piece.type,
                color: piece.color,
                targets: forkTargets.map(target => target.square),
            })
        }

        if (piece.color !== turn) {
            for (const target of targets) {
                const meaningful = target.isKing || !target.isDefended || target.value > piece.value
                if (!meaningful) continue
                threats.push({
                    from: piece.square,
                    to: target.square,
                    attackerType: piece.type,
                    attackerColor: piece.color,
                    targetType: target.type,
                    targetValue: target.value,
                    targetDefended: target.isDefended,
                    isFork,
                })
            }
        }
    }

    let check: Square | null = null
    if (chess.inCheck()) {
        const king = occupied.find(piece => piece.type === "k" && piece.color === turn)
        check = king?.square ?? null
    }

    const result: PositionTactics = {
        fen,
        turn,
        check,
        pins,
        forks,
        threats,
        pieces,
    }

    tacticsCache.set(fen, result)
    if (tacticsCache.size > MAX_CACHED_POSITIONS) {
        const oldestKey = tacticsCache.keys().next().value
        if (oldestKey !== undefined) tacticsCache.delete(oldestKey)
    }

    return result
}

export function getPieceTacticalInfo(fen: string, square: Square): PieceTacticalInfo | null {
    return analyzePosition(fen).pieces[square] ?? null
}

export function getPieceTargets(fen: string, square: Square): TacticalTarget[] {
    return getPieceTacticalInfo(fen, square)?.targets ?? []
}

function formatTarget(target: TacticalTarget) {
    return target.isKing ? "the King" : `${TACTIC_PIECE_NAMES[target.type]} on ${target.square}`
}

function formatList(items: string[]) {
    if (items.length === 0) return ""
    if (items.length === 1) return items[0]
    if (items.length === 2) return `${items[0]} and ${items[1]}`
    return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}

export function describePieceTactics(info: PieceTacticalInfo | null): string {
    if (!info) return ""

    const name = `${TACTIC_PIECE_NAMES[info.type]} on ${info.square}`
    const actions: string[] = []

    if (info.isFork) {
        actions.push(`forks ${formatList(info.forkTargets.map(formatTarget))}`)
    } else if (info.targets.length > 0) {
        actions.push(`attacks ${formatList(info.targets.map(formatTarget))}`)
    }

    if (info.pins.length > 0) {
        actions.push(info.pins
            .map(pin => `pins ${TACTIC_PIECE_NAMES[pin.pieceType]} on ${pin.piece} to the King`)
            .join(" and "))
    }

    let text = actions.length > 0 ? `${name} ${actions.join(" and ")}` : ""

    if (info.isPinned && info.pin) {
        const pinnedText = `pinned to the King by ${TACTIC_PIECE_NAMES[info.pin.pinnerType]} on ${info.pin.pinner}`
        text = text ? `${text} and is ${pinnedText}` : `${name} is ${pinnedText}`
    }

    return text
}

export function summarizeTactics(tactics: PositionTactics): string {
    const parts: string[] = []
    if (tactics.threats.length > 0) parts.push(`${tactics.threats.length} threat${tactics.threats.length === 1 ? "" : "s"}`)
    if (tactics.pins.length > 0) parts.push(`${tactics.pins.length} pin${tactics.pins.length === 1 ? "" : "s"}`)
    if (tactics.forks.length > 0) parts.push(`${tactics.forks.length} fork${tactics.forks.length === 1 ? "" : "s"}`)
    return parts.join(" · ")
}
