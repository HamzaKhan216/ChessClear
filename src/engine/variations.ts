import type { move, square } from "./stockfish"

export type VariationKind = "original" | "engine" | "user"

export type VariationNodeBase = {
    id: string
    parentId: string | null
    childIds: string[]
    activeChildId: string | null
    arrows: square[][]
}

export type OriginalVariationNode = VariationNodeBase & {
    kind: "original"
    moveIndex: number
}

export type BranchVariationNode = VariationNodeBase & {
    kind: "engine" | "user"
    move: move
}

export type VariationNode = OriginalVariationNode | BranchVariationNode

export type VariationTree = {
    rootId: string
    nodes: Record<string, VariationNode>
}

export function createOriginalTree(moveCount: number): VariationTree {
    if (moveCount < 1) throw new Error("A variation tree requires a root position")

    const nodes: Record<string, VariationNode> = {}

    for (let index = 0; index <= moveCount; index += 1) {
        const id = `original-${index}`
        const nextId = index < moveCount ? `original-${index + 1}` : null

        nodes[id] = {
            id,
            kind: "original",
            parentId: index === 0 ? null : `original-${index - 1}`,
            childIds: nextId === null ? [] : [nextId],
            activeChildId: nextId,
            arrows: [],
            moveIndex: index - 1,
        }
    }

    return { rootId: "original-0", nodes }
}
