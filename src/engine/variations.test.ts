import { describe, expect, it } from "vitest"
import type { move } from "./stockfish"
import { appendChild, applyBestChild, createOriginalTree } from "./variations"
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
        expect(Object.keys(tree.nodes)).toEqual(["original-0", "original-1", "original-2", "original-3"])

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

        const last = tree.nodes["original-3"] as OriginalVariationNode
        expect(last).toMatchObject({
            kind: "original",
            parentId: "original-2",
            moveIndex: 2,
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

        expect(first.nodeId).toBe("original-1:child:1")
        expect(second.nodeId).toBe("original-1:child:2")

        const parent = second.tree.nodes["original-1"]
        expect(parent.childIds).toEqual(["original-2", "original-1:child:1", "original-1:child:2"])
        expect(parent.activeChildId).toBe("original-1:child:2")

        const userChild = second.tree.nodes["original-1:child:1"] as BranchVariationNode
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
        expect(second.tree.nodes["original-1"].childIds).toEqual(["original-2", "original-1:child:1"])
        expect(second.tree.nodes["original-1"].activeChildId).toBe(first.nodeId)

        const engineChild = second.tree.nodes[first.nodeId] as BranchVariationNode
        expect(engineChild.kind).toBe("engine")
        expect(engineChild.move.fen).toBe(SAMPLE_MOVE.fen)
    })

    it("appends a new engine child for a different SAN", () => {
        const tree = createOriginalTree(2)

        const first = applyBestChild(tree, "original-1", branch({ san: "Nf3" }))
        const second = applyBestChild(first.tree, "original-1", branch({ san: "Bc4" }))

        expect(second.nodeId).toBe("original-1:child:2")
        expect(second.tree.nodes["original-1"].childIds).toEqual([
            "original-2",
            "original-1:child:1",
            "original-1:child:2",
        ])
        expect(second.tree.nodes["original-1"].activeChildId).toBe("original-1:child:2")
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

        expect(appendChild(tree, "original-2", SAMPLE_MOVE, "user").nodeId).toBe("original-2:child:0")
    })

    it("rejects an unknown parent", () => {
        const tree = createOriginalTree(1)

        expect(() => applyBestChild(tree, "missing", SAMPLE_MOVE)).toThrow("Unknown variation node: missing")
    })
})
