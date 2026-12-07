import { describe, expect, it } from "vitest"
import type { move } from "./stockfish"
import { createOriginalTree } from "./variations"
import type { BranchVariationNode, OriginalVariationNode, VariationKind } from "./variations"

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
