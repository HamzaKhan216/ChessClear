import { describe, expect, it } from "vitest"
import { analyzePosition, computePins, describePieceTactics, getPieceTargets, getPieceTacticalInfo, summarizeTactics } from "./tactics"
import { Chess } from "chess.js"

const FORK_FEN = "7k/3r1b2/8/4N3/8/8/8/K7 w - - 0 1"
const PIN_WHITE_FEN = "k3r3/8/8/8/3p4/8/4N3/4K3 w - - 0 1"
const PIN_BLACK_FEN = "4k3/8/2n5/1B6/3P4/8/8/4K3 b - - 0 1"
const DEFENDED_FEN = "3k4/3r4/5N2/8/8/8/8/4K3 w - - 0 1"
const CHECK_FEN = "4k3/8/8/8/8/8/4r3/4K3 w - - 0 1"

describe("tactics: legal targets and forks", () => {
    it("finds every piece a selected piece attacks and flags forks", () => {
        const info = getPieceTacticalInfo(FORK_FEN, "e5")

        expect(info).not.toBeNull()
        expect(info?.targets.map(target => target.square)).toEqual(["d7", "f7"])
        expect(info?.isFork).toBe(true)
        expect(info?.forkTargets.map(target => target.square)).toEqual(["d7", "f7"])
        expect(info?.targets[0]).toMatchObject({ type: "r", value: 5, isDefended: false })
        expect(describePieceTactics(info)).toBe("Knight on e5 forks Rook on d7 and Bishop on f7")
    })

    it("lists forks found in the position", () => {
        const tactics = analyzePosition(FORK_FEN)

        expect(tactics.turn).toBe("w")
        expect(tactics.forks).toContainEqual({
            from: "e5",
            type: "n",
            color: "w",
            targets: ["d7", "f7"],
        })
        expect(summarizeTactics(tactics)).toBe("1 fork")
    })

    it("marks defended targets and does not call a single attack a fork", () => {
        const info = getPieceTacticalInfo(DEFENDED_FEN, "f6")

        expect(info?.targets).toHaveLength(1)
        expect(info?.targets[0]).toMatchObject({ square: "d7", type: "r", isDefended: true })
        expect(info?.isFork).toBe(false)
        expect(describePieceTactics(info)).toBe("Knight on f6 attacks Rook on d7")
    })

    it("returns target square strings and handles missing pieces", () => {
        expect(getPieceTargets(FORK_FEN, "e5").map(target => target.square)).toEqual(["d7", "f7"])
        expect(getPieceTacticalInfo(FORK_FEN, "a8")).toBeNull()
        expect(describePieceTactics(null)).toBe("")
    })
})

describe("tactics: pins to the king", () => {
    it("detects a white piece pinned by a rook", () => {
        const chess = new Chess(PIN_WHITE_FEN)
        const pins = computePins(chess)

        expect(pins).toHaveLength(1)
        expect(pins[0]).toMatchObject({
            color: "w",
            king: "e1",
            piece: "e2",
            pieceType: "n",
            pinner: "e8",
            pinnerType: "r",
        })
        expect(pins[0].line[0]).toBe("e1")
        expect(pins[0].line[pins[0].line.length - 1]).toBe("e8")
    })

    it("detects a black piece pinned by a bishop", () => {
        const tactics = analyzePosition(PIN_BLACK_FEN)

        expect(tactics.pins).toHaveLength(1)
        expect(tactics.pins[0]).toMatchObject({
            color: "b",
            king: "e8",
            piece: "c6",
            pieceType: "n",
            pinner: "b5",
            pinnerType: "b",
        })
    })

    it("reports a pinned piece and excludes illegal targets off the pin line", () => {
        const info = getPieceTacticalInfo(PIN_WHITE_FEN, "e2")

        expect(info?.isPinned).toBe(true)
        expect(info?.targets).toEqual([])
        expect(describePieceTactics(info)).toBe("Knight on e2 is pinned to the King by Rook on e8")
    })

    it("reports pins created by the selected piece", () => {
        const pinnedKnight = getPieceTacticalInfo(PIN_BLACK_FEN, "c6")
        expect(pinnedKnight?.isPinned).toBe(true)
        expect(pinnedKnight?.targets).toEqual([])
        expect(describePieceTactics(pinnedKnight)).toBe("Knight on c6 is pinned to the King by Bishop on b5")

        const bishop = getPieceTacticalInfo(PIN_BLACK_FEN, "b5")
        expect(bishop?.pins).toHaveLength(1)
        expect(describePieceTactics(bishop)).toBe("Bishop on b5 attacks Knight on c6 and pins Knight on c6 to the King")
    })
})

describe("tactics: checks and threats", () => {
    it("detects check and the opponent's threat against the king", () => {
        const tactics = analyzePosition(CHECK_FEN)

        expect(tactics.check).toBe("e1")
        expect(tactics.threats).toContainEqual({
            from: "e2",
            to: "e1",
            attackerType: "r",
            attackerColor: "b",
            targetType: "k",
            targetValue: 0,
            targetDefended: false,
            isFork: false,
        })
        expect(summarizeTactics(tactics)).toBe("1 threat")
    })

    it("describes a piece that can capture the checking attacker", () => {
        const info = getPieceTacticalInfo(CHECK_FEN, "e1")

        expect(info?.attacksKing).toBe(false)
        expect(info?.targets.map(target => target.square)).toEqual(["e2"])
        expect(describePieceTactics(info)).toBe("King on e1 attacks Rook on e2")
    })

    it("caches analyzed positions by FEN", () => {
        expect(analyzePosition(DEFENDED_FEN)).toBe(analyzePosition(DEFENDED_FEN))
    })
})
