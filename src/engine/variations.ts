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

    for (let index = 0; index < moveCount; index += 1) {
        const id = `original-${index}`
        const nextId = index + 1 < moveCount ? `original-${index + 1}` : null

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

export function getActivePath(tree: VariationTree, activeNodeId: string): VariationNode[] {
    const node = requireNode(tree, activeNodeId)
    const path: VariationNode[] = [node]

    let parentId = node.parentId
    while (parentId !== null) {
        const parent = requireNode(tree, parentId)
        path.unshift(parent)
        parentId = parent.parentId
    }

    return path
}

export function getNodeMove(tree: VariationTree, nodeId: string, originalMoves: move[]): move {
    const node = requireNode(tree, nodeId)
    if (node.kind !== "original") return node.move

    const originalMove = originalMoves[node.moveIndex]
    if (!originalMove) throw new Error("Missing original move at index " + node.moveIndex)

    return originalMove
}

export function getActiveMoves(tree: VariationTree, activeNodeId: string, originalMoves: move[]): move[] {
    return getActivePath(tree, activeNodeId)
        .filter(node => node.parentId !== null)
        .map(node => getNodeMove(tree, node.id, originalMoves))
}

export function stepActiveNode(
    tree: VariationTree,
    activeNodeId: string,
    direction: "back" | "forward",
): string {
    const node = requireNode(tree, activeNodeId)

    if (direction === "back") return node.parentId ?? activeNodeId
    return node.activeChildId ?? activeNodeId
}

export function selectVariationNode(
    tree: VariationTree,
    nodeId: string,
): { tree: VariationTree; nodeId: string } {
    const path = getActivePath(tree, nodeId)
    const nodes: Record<string, VariationNode> = { ...tree.nodes }

    for (let index = 0; index < path.length - 1; index += 1) {
        const node = path[index]
        nodes[node.id] = { ...node, activeChildId: path[index + 1].id }
    }

    return { tree: { rootId: tree.rootId, nodes }, nodeId }
}

export function selectPathIndex(
    tree: VariationTree,
    activeNodeId: string,
    index: number,
): { tree: VariationTree; nodeId: string } {
    const path = getActivePath(tree, activeNodeId)
    const clampedIndex = Math.min(Math.max(index, 0), path.length - 1)

    return selectVariationNode(tree, path[clampedIndex].id)
}

export function selectChild(
    tree: VariationTree,
    parentId: string,
    childId: string,
): { tree: VariationTree; nodeId: string } {
    const parent = requireNode(tree, parentId)

    if (!parent.childIds.includes(childId)) {
        throw new Error("Unknown variation child: " + childId)
    }

    return selectVariationNode(tree, childId)
}

export function syncOriginalTree(tree: VariationTree, moveCount: number): VariationTree {
    const originalNodes = Object.values(tree.nodes)
        .filter((node): node is OriginalVariationNode => node.kind === "original")
        .sort((a, b) => a.moveIndex - b.moveIndex)
    const currentMoveCount = originalNodes.length - 1

    if (moveCount < currentMoveCount) throw new Error("Cannot shrink the original variation tree")
    if (moveCount === currentMoveCount) return tree

    const nodes: Record<string, VariationNode> = { ...tree.nodes }

    for (let index = currentMoveCount + 1; index <= moveCount; index += 1) {
        const id = `original-${index}`
        const parentId = `original-${index - 1}`
        const parent = nodes[parentId] as OriginalVariationNode

        nodes[parentId] = {
            ...parent,
            childIds: [...parent.childIds, id],
            activeChildId: parent.activeChildId === null ? id : parent.activeChildId,
        }

        nodes[id] = {
            id,
            kind: "original",
            parentId,
            childIds: [],
            activeChildId: null,
            arrows: [],
            moveIndex: index - 1,
        }
    }

    return { rootId: tree.rootId, nodes }
}

function originalDepth(node: OriginalVariationNode): number {
    return node.moveIndex + 1
}

export function getOriginalReturnNodeId(tree: VariationTree, activeNodeId: string): string | null {
    const path = getActivePath(tree, activeNodeId)
    let lastOriginal: OriginalVariationNode | null = null
    let branchDepth = 0

    for (const node of path) {
        if (node.kind === "original") {
            lastOriginal = node
            branchDepth = 0
        } else {
            branchDepth += 1
        }
    }

    if (!lastOriginal || branchDepth === 0) return null

    const targetDepth = originalDepth(lastOriginal) + branchDepth
    const candidates = Object.values(tree.nodes)
        .filter((node): node is OriginalVariationNode => node.kind === "original")
        .filter(node => originalDepth(node) <= targetDepth)
        .sort((a, b) => originalDepth(b) - originalDepth(a))

    return candidates[0]?.id ?? null
}

export function updateNodeArrows(
    tree: VariationTree,
    nodeId: string,
    arrows: square[][],
): VariationTree {
    const node = requireNode(tree, nodeId)

    return {
        rootId: tree.rootId,
        nodes: { ...tree.nodes, [nodeId]: { ...node, arrows } },
    }
}

export function replaceNodeMove(
    tree: VariationTree,
    nodeId: string,
    childMove: move,
): VariationTree {
    const node = requireNode(tree, nodeId)

    if (node.kind === "original") throw new Error("Cannot replace an original variation move")

    return {
        rootId: tree.rootId,
        nodes: { ...tree.nodes, [nodeId]: { ...node, move: childMove } },
    }
}
