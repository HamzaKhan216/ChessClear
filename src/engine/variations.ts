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

function requireNode(tree: VariationTree, nodeId: string): VariationNode {
    const node = tree.nodes[nodeId]
    if (!node) throw new Error("Unknown variation node: " + nodeId)
    return node
}

export function appendChild(
    tree: VariationTree,
    parentId: string,
    childMove: move,
    kind: "engine" | "user",
): { tree: VariationTree; nodeId: string } {
    const parent = requireNode(tree, parentId)
    const childIndex = parent.childIds.length
    const nodeId = `${parentId}:child:${childIndex}`

    const child: BranchVariationNode = {
        id: nodeId,
        parentId,
        childIds: [],
        activeChildId: null,
        arrows: [],
        kind,
        move: childMove,
    }

    const nodes: Record<string, VariationNode> = {
        ...tree.nodes,
        [parentId]: {
            ...parent,
            childIds: [...parent.childIds, nodeId],
            activeChildId: nodeId,
        },
        [nodeId]: child,
    }

    return { tree: { rootId: tree.rootId, nodes }, nodeId }
}

export function applyBestChild(
    tree: VariationTree,
    parentId: string,
    childMove: move,
): { tree: VariationTree; nodeId: string } {
    const parent = requireNode(tree, parentId)

    const existing = parent.childIds
        .map(childId => tree.nodes[childId])
        .find(node => node.kind === "engine" && node.move.san === childMove.san)

    if (existing) {
        const nodes: Record<string, VariationNode> = {
            ...tree.nodes,
            [parentId]: { ...parent, activeChildId: existing.id },
        }
        return { tree: { rootId: tree.rootId, nodes }, nodeId: existing.id }
    }

    return appendChild(tree, parentId, childMove, "engine")
}
