import { describe, expect, it } from "vitest"
import type { move } from "./stockfish"
import { appendChild, applyBestChild, createOriginalTree, getActiveMoves, getActivePath, getNodeMove, getOriginalReturnNodeId, replaceNodeMove, selectChild, selectPathIndex, selectVariationNode, stepActiveNode, syncOriginalTree, updateNodeArrows } from "./variations"
import type { BranchVariationNode, OriginalVariationNode, VariationKind, VariationTree } from "./variations"

const SAMPLE_MOVE: move = {
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
    color: "w",
    san: "e4",
}

describe("createOriginalTree", () => {
    it("builds a linked chain of original positions", () => {
        const tree = createOriginalTree(3)

        expect(tree.rootId).toBe("original-0")
        expect(Object.keys(tree.nodes)).toEqual(["original-0", "original-1", "original-2"])

        const root = tree.nodes["original-0"] as OriginalVariationNode
        expect(root).toMatchObject({
            kind: "original",
            parentId: null,
            moveIndex: -1,
            childIds: ["original-1"],
            activeChildId: "original-1",
            arrows: [],
        })

        const first = tree.nodes["original-1"] as OriginalVariationNode
        expect(first).toMatchObject({
            kind: "original",
            parentId: "original-0",
            moveIndex: 0,
            childIds: ["original-2"],
            activeChildId: "original-2",
        })

        const last = tree.nodes["original-2"] as OriginalVariationNode
        expect(last).toMatchObject({
            kind: "original",
            parentId: "original-1",
            moveIndex: 1,
            childIds: [],
            activeChildId: null,
        })

        expect(first).not.toHaveProperty("move")
    })

    it("gives every original node its own empty arrow list", () => {
        const tree = createOriginalTree(2)

        expect(tree.nodes["original-0"].arrows).toEqual([])
        expect(tree.nodes["original-1"].arrows).toEqual([])
        expect(tree.nodes["original-0"].arrows).not.toBe(tree.nodes["original-1"].arrows)
    })

    it("rejects a tree without a root position", () => {
        expect(() => createOriginalTree(0)).toThrow("A variation tree requires a root position")
        expect(() => createOriginalTree(-1)).toThrow("A variation tree requires a root position")
    })

    it("stores a full move on branch nodes", () => {
        const kind: VariationKind = "engine"
        const branch: BranchVariationNode = {
            id: "original-0:child:0",
            parentId: "original-0",
            childIds: [],
            activeChildId: null,
            arrows: [],
            kind,
            move: SAMPLE_MOVE,
        }

        expect(branch.move).toBe(SAMPLE_MOVE)
    })
})

function branch(overrides: Partial<move> = {}): move {
    return { ...SAMPLE_MOVE, ...overrides }
}

describe("appendChild", () => {
    it("appends a deterministic child and activates it without mutating the input", () => {
        const tree = createOriginalTree(2)
        const snapshot = structuredClone(tree)

        const first = appendChild(tree, "original-1", branch({ san: "e4" }), "user")
        const second = appendChild(first.tree, "original-1", branch({ san: "d4" }), "user")

        expect(first.nodeId).toBe("original-1:child:0")
        expect(second.nodeId).toBe("original-1:child:1")

        const parent = second.tree.nodes["original-1"]
        expect(parent.childIds).toEqual(["original-1:child:0", "original-1:child:1"])
        expect(parent.activeChildId).toBe("original-1:child:1")

        const userChild = second.tree.nodes["original-1:child:0"] as BranchVariationNode
        expect(userChild).toMatchObject({
            kind: "user",
            parentId: "original-1",
            childIds: [],
            activeChildId: null,
            arrows: [],
        })
        expect(userChild.move.san).toBe("e4")

        expect(tree).toEqual(snapshot)
    })

    it("rejects an unknown parent", () => {
        const tree = createOriginalTree(1)

        expect(() => appendChild(tree, "missing", SAMPLE_MOVE, "user")).toThrow("Unknown variation node: missing")
    })
})

describe("applyBestChild", () => {
    it("reuses an existing engine child with the same SAN", () => {
        const tree = createOriginalTree(2)

        const first = applyBestChild(tree, "original-1", branch({ san: "Nf3" }))
        const second = applyBestChild(first.tree, "original-1", branch({ san: "Nf3", fen: "different" }))

        expect(second.nodeId).toBe(first.nodeId)
        expect(second.tree.nodes["original-1"].childIds).toEqual(["original-1:child:0"])
        expect(second.tree.nodes["original-1"].activeChildId).toBe(first.nodeId)

        const engineChild = second.tree.nodes[first.nodeId] as BranchVariationNode
        expect(engineChild.kind).toBe("engine")
        expect(engineChild.move.fen).toBe(SAMPLE_MOVE.fen)
    })

    it("appends a new engine child for a different SAN", () => {
        const tree = createOriginalTree(2)

        const first = applyBestChild(tree, "original-1", branch({ san: "Nf3" }))
        const second = applyBestChild(first.tree, "original-1", branch({ san: "Bc4" }))

        expect(second.nodeId).toBe("original-1:child:1")
        expect(second.tree.nodes["original-1"].childIds).toEqual([
            "original-1:child:0",
            "original-1:child:1",
        ])
        expect(second.tree.nodes["original-1"].activeChildId).toBe("original-1:child:1")
    })

    it("leaves the input tree, the original child, and every sibling unchanged", () => {
        const tree = createOriginalTree(3)
        const engine = appendChild(tree, "original-1", branch({ san: "Nf3" }), "engine")
        const sibling = appendChild(engine.tree, "original-1", branch({ san: "Bc4" }), "user")
        const withSibling = sibling.tree
        const snapshot = structuredClone(withSibling) as VariationTree

        const result = applyBestChild(withSibling, "original-1", branch({ san: "Nf3" }))

        expect(withSibling).toEqual(snapshot)
        expect(result.tree.nodes["original-2"]).toEqual(snapshot.nodes["original-2"])
        expect(result.tree.nodes[engine.nodeId]).toEqual(snapshot.nodes[engine.nodeId])
        expect(result.tree.nodes[sibling.nodeId]).toEqual(snapshot.nodes[sibling.nodeId])
    })

    it("numbers the first branch of a leaf zero", () => {
        const tree = createOriginalTree(2)

        expect(appendChild(tree, "original-1", SAMPLE_MOVE, "user").nodeId).toBe("original-1:child:0")
    })

    it("rejects an unknown parent", () => {
        const tree = createOriginalTree(1)

        expect(() => applyBestChild(tree, "missing", SAMPLE_MOVE)).toThrow("Unknown variation node: missing")
    })
})

function fixture() {
    const base = createOriginalTree(3)
    const engine = appendChild(base, "original-1", branch({ san: "Nf3" }), "engine")
    const user = appendChild(engine.tree, "original-1", branch({ san: "Bc4" }), "user")

    return {
        tree: user.tree,
        engineId: engine.nodeId,
        userId: user.nodeId,
    }
}

const ORIGINAL_MOVES = [branch({ san: "e4" }), branch({ san: "e5" }), branch({ san: "Nf3" })]

describe("getActivePath", () => {
    it("returns the root-to-node path inclusive", () => {
        const { tree, engineId } = fixture()

        expect(getActivePath(tree, "original-2").map(node => node.id)).toEqual([
            "original-0",
            "original-1",
            "original-2",
        ])
        expect(getActivePath(tree, engineId).map(node => node.id)).toEqual([
            "original-0",
            "original-1",
            engineId,
        ])
    })

    it("rejects an unknown node", () => {
        const { tree } = fixture()

        expect(() => getActivePath(tree, "missing")).toThrow("Unknown variation node: missing")
    })
})

describe("getActiveMoves", () => {
    it("resolves original and branch nodes", () => {
        const { tree, engineId, userId } = fixture()

        expect(getActiveMoves(tree, "original-0", ORIGINAL_MOVES)).toEqual([])
        expect(getActiveMoves(tree, "original-2", ORIGINAL_MOVES).map(move => move.san)).toEqual(["e4", "e5"])
        expect(getActiveMoves(tree, engineId, ORIGINAL_MOVES).map(move => move.san)).toEqual(["e4", "Nf3"])
        expect(getActiveMoves(tree, userId, ORIGINAL_MOVES).map(move => move.san)).toEqual(["e4", "Bc4"])
    })

    it("rejects a missing original move with its index", () => {
        const { tree } = fixture()

        expect(() => getActiveMoves(tree, "original-2", [branch()])).toThrow("Missing original move at index 1")
    })
})

describe("getNodeMove", () => {
    it("resolves original moves from the supplied list and branch moves from the node", () => {
        const { tree, engineId } = fixture()

        expect(getNodeMove(tree, "original-2", ORIGINAL_MOVES).san).toBe("e5")
        expect(getNodeMove(tree, engineId, ORIGINAL_MOVES).san).toBe("Nf3")
    })

    it("rejects an unknown node", () => {
        const { tree } = fixture()

        expect(() => getNodeMove(tree, "missing", ORIGINAL_MOVES)).toThrow("Unknown variation node: missing")
    })
})

describe("stepActiveNode", () => {
    it("walks back to the parent and forward to the active child", () => {
        const plain = createOriginalTree(3)
        const { tree, userId } = fixture()

        expect(stepActiveNode(plain, "original-2", "back")).toBe("original-1")
        expect(stepActiveNode(plain, "original-1", "forward")).toBe("original-2")
        expect(stepActiveNode(tree, "original-1", "forward")).toBe(userId)
    })

    it("stays put at the boundaries", () => {
        const { tree } = fixture()

        expect(stepActiveNode(tree, "original-0", "back")).toBe("original-0")
        expect(stepActiveNode(tree, "original-2", "forward")).toBe("original-2")
    })

    it("returns the selected sibling after backing out of it", () => {
        const { tree, userId } = fixture()
        const selected = selectVariationNode(tree, userId)

        const parent = stepActiveNode(selected.tree, selected.nodeId, "back")
        expect(parent).toBe("original-1")
        expect(stepActiveNode(selected.tree, parent, "forward")).toBe(userId)
    })
})

describe("selectVariationNode", () => {
    it("updates every ancestor link on the selected path without mutating the input", () => {
        const { tree, userId } = fixture()
        const snapshot = structuredClone(tree)

        const selected = selectVariationNode(tree, userId)

        expect(tree).toEqual(snapshot)
        expect(selected.nodeId).toBe(userId)
        expect(selected.tree.nodes["original-0"].activeChildId).toBe("original-1")
        expect(selected.tree.nodes["original-1"].activeChildId).toBe(userId)
        expect(selected.tree.nodes[userId].activeChildId).toBe(null)
    })

    it("rejects an unknown node", () => {
        const { tree } = fixture()

        expect(() => selectVariationNode(tree, "missing")).toThrow("Unknown variation node: missing")
    })
})

describe("selectPathIndex", () => {
    it("clamps to the active path and selects the matching node", () => {
        const { tree, userId } = fixture()

        expect(selectPathIndex(tree, userId, 0).nodeId).toBe("original-0")
        expect(selectPathIndex(tree, userId, 1).nodeId).toBe("original-1")
        expect(selectPathIndex(tree, userId, 2).nodeId).toBe(userId)
        expect(selectPathIndex(tree, userId, -4).nodeId).toBe("original-0")
        expect(selectPathIndex(tree, userId, 99).nodeId).toBe(userId)
    })

    it("keeps the selected sibling reachable with forward after clamping", () => {
        const { tree, userId } = fixture()
        const viaIndex = selectPathIndex(tree, userId, 99)

        const parent = stepActiveNode(viaIndex.tree, viaIndex.nodeId, "back")
        expect(stepActiveNode(viaIndex.tree, parent, "forward")).toBe(userId)
    })
})

describe("selectChild", () => {
    it("selects a child that belongs to the parent", () => {
        const { tree, userId } = fixture()

        const selected = selectChild(tree, "original-1", userId)

        expect(selected.nodeId).toBe(userId)
        expect(selected.tree.nodes["original-1"].activeChildId).toBe(userId)
    })

    it("rejects a node that is not a child of the parent", () => {
        const { tree } = fixture()

        expect(() => selectChild(tree, "original-0", "original-2")).toThrow("Unknown variation child: original-2")
    })
})

describe("syncOriginalTree", () => {
    it("extends the chain without rebuilding branches and keeps the selected continuation", () => {
        const base = createOriginalTree(2)
        const engine = appendChild(base, "original-1", branch({ san: "Nf3" }), "engine")
        const before = structuredClone(engine.tree)

        const synced = syncOriginalTree(engine.tree, 4)

        expect(engine.tree).toEqual(before)
        expect(synced.nodes[engine.nodeId]).toEqual(before.nodes[engine.nodeId])
        expect(synced.nodes["original-1"].activeChildId).toBe(engine.nodeId)
        expect(synced.nodes["original-2"].childIds).toEqual(["original-3"])
        expect(synced.nodes["original-2"].activeChildId).toBe("original-3")
        expect(synced.nodes["original-3"].childIds).toEqual(["original-4"])
        expect((synced.nodes["original-4"] as OriginalVariationNode).moveIndex).toBe(3)
        expect(synced.nodes["original-4"].activeChildId).toBe(null)
    })

    it("keeps a branch active when extending its parent", () => {
        const base = createOriginalTree(3)
        const engine = appendChild(base, "original-2", branch({ san: "Nf3" }), "engine")

        const synced = syncOriginalTree(engine.tree, 3)

        expect(synced.nodes["original-2"].activeChildId).toBe(engine.nodeId)
        expect(synced.nodes["original-2"].childIds).toEqual([engine.nodeId, "original-3"])
        expect((synced.nodes["original-3"] as OriginalVariationNode).moveIndex).toBe(2)
    })

    it("is a no-op at the current move count", () => {
        const tree = createOriginalTree(3)

        expect(syncOriginalTree(tree, 2)).toEqual(tree)
    })

    it("rejects shrinking the original chain", () => {
        const tree = createOriginalTree(3)

        expect(() => syncOriginalTree(tree, 1)).toThrow("Cannot shrink the original variation tree")
    })
})

describe("updateNodeArrows", () => {
    it("changes only the requested node and leaves the input intact", () => {
        const { tree, userId } = fixture()
        const arrows = [[{ row: 0, col: 0 }, { row: 1, col: 1 }]]

        const updated = updateNodeArrows(tree, userId, arrows)

        expect(updated.nodes[userId].arrows).toEqual(arrows)
        expect(updated.nodes["original-1"].arrows).toEqual([])
        expect(tree.nodes[userId].arrows).toEqual([])
    })

    it("rejects an unknown node", () => {
        const { tree } = fixture()

        expect(() => updateNodeArrows(tree, "missing", [])).toThrow("Unknown variation node: missing")
    })
})

describe("replaceNodeMove", () => {
    it("replaces only the named branch move", () => {
        const { tree, engineId, userId } = fixture()
        const replacement = branch({ san: "d4" })

        const updated = replaceNodeMove(tree, userId, replacement)

        expect((updated.nodes[userId] as BranchVariationNode).move).toBe(replacement)
        expect(updated.nodes[engineId]).toEqual(tree.nodes[engineId])
        expect((tree.nodes[userId] as BranchVariationNode).move.san).toBe("Bc4")
    })

    it("rejects an original node and an unknown node", () => {
        const { tree, userId } = fixture()

        expect(() => replaceNodeMove(tree, "original-1", branch({ san: "d4" }))).toThrow(
            "Cannot replace an original variation move",
        )
        expect(() => replaceNodeMove(tree, "missing", branch({ san: "d4" }))).toThrow(
            "Unknown variation node: missing",
        )
        expect((tree.nodes[userId] as BranchVariationNode).move.san).toBe("Bc4")
    })
})

describe("getOriginalReturnNodeId", () => {
    it("returns null when the active node is already in the original game", () => {
        const tree = createOriginalTree(5)

        expect(getOriginalReturnNodeId(tree, "original-0")).toBeNull()
        expect(getOriginalReturnNodeId(tree, "original-3")).toBeNull()
        expect(getOriginalReturnNodeId(tree, "original-4")).toBeNull()
    })

    it("returns to the original node at the same depth as a branch", () => {
        const tree = createOriginalTree(5)
        const added = appendChild(tree, "original-2", branch({ san: "Nf3" }), "user")

        expect(getOriginalReturnNodeId(added.tree, added.nodeId)).toBe("original-3")
    })

    it("clamps to the deepest available original node", () => {
        const tree = createOriginalTree(5)
        const added = appendChild(tree, "original-4", branch({ san: "Nf3" }), "engine")

        expect(getOriginalReturnNodeId(added.tree, added.nodeId)).toBe("original-4")
    })

    it("uses the total branch depth for nested variations", () => {
        const tree = createOriginalTree(4)
        const first = appendChild(tree, "original-1", branch({ san: "Nf3" }), "user")
        const second = appendChild(first.tree, first.nodeId, branch({ san: "Nc6" }), "user")

        expect(getOriginalReturnNodeId(second.tree, second.nodeId)).toBe("original-3")
    })

    it("returns to the root when there is no original continuation yet", () => {
        const tree = createOriginalTree(1)
        const added = appendChild(tree, "original-0", branch({ san: "e4" }), "engine")

        expect(getOriginalReturnNodeId(added.tree, added.nodeId)).toBe("original-0")
    })
})
