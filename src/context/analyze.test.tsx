import { act, render } from "@testing-library/react"
import { useContext } from "react"
import { describe, expect, it } from "vitest"
import type { move } from "@/engine/stockfish"
import AnalyzeContextProvider, { AnalyzeContext } from "./analyze"

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

function makeMove(san: string): move {
    return { fen: START_FEN, color: "w", san }
}

const M0 = makeMove("e4")
const M1 = makeMove("e5")
const M2 = makeMove("Nf3")
const M3 = makeMove("Nc6")
const M4 = makeMove("Bc4")

let context!: React.ContextType<typeof AnalyzeContext>

function Probe() {
    context = useContext(AnalyzeContext)
    return null
}

function setup() {
    render(
        <AnalyzeContextProvider>
            <Probe />
        </AnalyzeContextProvider>
    )
}

function ids(nodes: { id: string }[]) {
    return nodes.map(node => node.id)
}

function loadGame(moves: move[]) {
    act(() => {
        context.game[1](moves)
        context.syncOriginalTree(moves.length)
    })
}

describe("AnalyzeContext variation tree", () => {
    it("starts at the original root with no active moves", () => {
        setup()

        expect(context.activeNodeId).toBe("original-0")
        expect(ids(context.activePath)).toEqual(["original-0"])
        expect(context.activeMoves).toEqual([])
    })

    it("derives activePath and activeMoves from the tree, active node, and game", () => {
        setup()
        loadGame([M0, M1])

        act(() => context.selectNode("original-2"))

        expect(ids(context.activePath)).toEqual(["original-0", "original-1", "original-2"])
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "e5"])
        expect(context.moveNumber[0]).toBe(1)
    })

    it("keeps activeMoves empty while the game is empty", () => {
        setup()
        act(() => context.syncOriginalTree(1))

        act(() => context.selectNode("original-1"))

        expect(context.activeMoves).toEqual([])
        expect(ids(context.activePath)).toEqual(["original-0", "original-1"])
    })

    it("resets to a fresh original tree at original-0", () => {
        setup()
        loadGame([M0, M1])
        act(() => {
            context.addVariationChild("original-1", M2, "user")
        })

        act(() => context.resetVariationTree(1))

        expect(context.activeNodeId).toBe("original-0")
        expect(Object.keys(context.variationTree.nodes)).toEqual(["original-0"])
        expect(context.moveNumber[0]).toBe(0)
    })

    it("extends the original tree without erasing branches or moving the active node", () => {
        setup()
        loadGame([M0, M1])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M2, "engine")
        })
        expect(context.activeNodeId).toBe(branchId)

        act(() => context.syncOriginalTree(4))

        expect(context.variationTree.nodes[branchId]).toBeTruthy()
        expect(context.activeNodeId).toBe(branchId)
        expect(ids(context.activePath)).toEqual(["original-0", "original-1", branchId])
        expect(context.variationTree.nodes["original-4"]).toBeTruthy()
    })

    it("appends a bot move to the game and the original tree together", () => {
        setup()

        let nodeId = ""
        act(() => {
            nodeId = context.appendOriginalMove(M0)
        })

        expect(nodeId).toBe("original-1")
        expect(context.game[0]).toHaveLength(1)
        expect(context.activeNodeId).toBe("original-1")
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4"])
        expect(context.moveNumber[0]).toBe(0)
    })

    it("applies a best child from a non-active sibling path and updates every ancestor", () => {
        setup()
        loadGame([M0, M1, M2])
        act(() => context.selectNode("original-3"))
        const originalTwo = context.variationTree.nodes["original-2"]

        let nodeId = ""
        act(() => {
            nodeId = context.applyBestChild("original-1", M4)
        })

        expect(nodeId).toBe("original-1:child:1")
        expect(context.activeNodeId).toBe(nodeId)
        expect(ids(context.activePath)).toEqual(["original-0", "original-1", nodeId])
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "Bc4"])
        expect(context.variationTree.nodes["original-0"].activeChildId).toBe("original-1")
        expect(context.variationTree.nodes["original-1"].activeChildId).toBe(nodeId)
        expect(context.variationTree.nodes["original-2"]).toEqual(originalTwo)
    })

    it("keeps both children when two branch actions run in one event", () => {
        setup()
        loadGame([M0, M1])

        let first = ""
        let second = ""
        act(() => {
            first = context.addVariationChild("original-1", M2, "user")
            second = context.addVariationChild("original-1", M3, "user")
        })

        expect(first).toBe("original-1:child:1")
        expect(second).toBe("original-1:child:2")
        expect(context.variationTree.nodes["original-1"].childIds).toEqual(["original-2", first, second])
        expect(context.activeNodeId).toBe(second)
    })

    it("selects a clamped active-path index", () => {
        setup()
        loadGame([M0, M1])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M2, "user")
        })

        act(() => context.selectPathIndex(99))
        expect(context.activeNodeId).toBe(branchId)
        expect(context.moveNumber[0]).toBe(1)

        act(() => context.selectPathIndex(1))
        expect(context.activeNodeId).toBe("original-1")
        expect(context.moveNumber[0]).toBe(0)

        act(() => context.selectPathIndex(-1))
        expect(context.activeNodeId).toBe("original-0")
        expect(context.moveNumber[0]).toBe(0)
    })

    it("returns from a variation branch to the original game continuation", () => {
        setup()
        loadGame([M0, M1, M2])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M3, "user")
        })
        expect(context.activeNodeId).toBe(branchId)
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "Nc6"])

        act(() => context.returnToOriginalGame())

        expect(context.activeNodeId).toBe("original-2")
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "e5"])
        expect(context.moveNumber[0]).toBe(1)
    })

    it("keeps the original position when continue is triggered outside a branch", () => {
        setup()
        loadGame([M0, M1])
        act(() => context.selectNode("original-2"))

        act(() => context.returnToOriginalGame())

        expect(context.activeNodeId).toBe("original-2")
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "e5"])
    })

    it("updates node arrows and branch moves through the context", () => {
        setup()
        loadGame([M0, M1])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M2, "engine")
        })

        act(() => context.updateNodeArrows(branchId, [[{ row: 0, col: 0 }, { row: 1, col: 1 }]]))
        expect(context.variationTree.nodes[branchId].arrows).toEqual([[{ row: 0, col: 0 }, { row: 1, col: 1 }]])

        act(() => context.replaceNodeMove(branchId, M4))
        expect(context.activeMoves.map(move => move.san)).toEqual(["e4", "Bc4"])
    })
})

describe("AnalyzeContext tree navigation", () => {
    it("navigates back, forward, first and last through the selected continuation", () => {
        setup()
        loadGame([M0, M1, M2])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M3, "user")
        })

        act(() => context.gameController.back())
        expect(context.activeNodeId).toBe("original-1")
        expect(context.moveNumber[0]).toBe(0)

        act(() => context.gameController.forward())
        expect(context.activeNodeId).toBe(branchId)
        expect(context.moveNumber[0]).toBe(1)

        act(() => context.gameController.first())
        expect(context.activeNodeId).toBe("original-0")
        expect(context.moveNumber[0]).toBe(0)

        act(() => context.gameController.last())
        expect(context.activeNodeId).toBe(branchId)
        expect(context.moveNumber[0]).toBe(1)
    })

    it("last follows the root continuation instead of stopping at the root", () => {
        setup()
        loadGame([M0, M1, M2])

        act(() => context.gameController.first())
        act(() => context.gameController.last())

        expect(context.activeNodeId).toBe("original-3")
        expect(context.moveNumber[0]).toBe(2)
    })

    it("keeps the branch reachable and never rebuilds the tree while navigating", () => {
        setup()
        loadGame([M0, M1])

        let branchId = ""
        act(() => {
            branchId = context.addVariationChild("original-1", M2, "user")
        })

        act(() => context.gameController.first())
        act(() => context.gameController.last())
        expect(context.activeNodeId).toBe(branchId)
        expect(context.variationTree.nodes[branchId]).toBeTruthy()

        act(() => context.gameController.back())
        expect(context.activeNodeId).toBe("original-1")
        act(() => context.gameController.forward())
        expect(context.activeNodeId).toBe(branchId)
    })

    it("stays put at the boundaries", () => {
        setup()
        loadGame([M0, M1])

        act(() => context.gameController.first())
        act(() => context.gameController.back())
        expect(context.activeNodeId).toBe("original-0")

        act(() => context.gameController.last())
        act(() => context.gameController.forward())
        expect(context.activeNodeId).toBe("original-2")
    })
})
