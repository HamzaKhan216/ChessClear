"use client"

import { AllGameArrows } from "@/components/game/game";
import { move, result, square } from "@/engine/stockfish"
import { appendChild as appendChildToTree, applyBestChild as applyBestChildToTree, createOriginalTree, getActiveMoves, getActivePath, replaceNodeMove as replaceNodeMoveInTree, selectPathIndex as selectPathIndexInTree, selectVariationNode, syncOriginalTree as syncOriginalTreeData, updateNodeArrows as updateNodeArrowsInTree } from "@/engine/variations"
import type { VariationNode, VariationTree } from "@/engine/variations"
import { createContext, useState, Dispatch, SetStateAction, useRef, useEffect } from 'react'

export type players = {
    name: string;
    elo: string;
}[]

export interface Data {
    format: "pgn" | "fen",
    string: string,
    username?: string,
}

export interface Controller {
    back: () => void
    forward: () => void
    first: () => void
    last: () => void
    play: () => void
    pause: () => void
    togglePlay: () => void
}

export interface CustomLine {
    moveNumber: number
    moves: move[]
    arrows: AllGameArrows
}

type pageState = 'default' | 'loading' | 'analyze' | 'analyzeCustom' | 'playBots'

type tabs = 'analyze' | 'selectGame' | 'summary' | 'moves' | 'playBots'

const abortControllerInstance = new AbortController()

const initialVariationTree = createOriginalTree(1)

export const AnalyzeContext = createContext<{
    data: [Data, Dispatch<SetStateAction<Data>>],
    pageState: [pageState, Dispatch<SetStateAction<pageState>>],
    game: [move[], Dispatch<SetStateAction<move[]>>],
    players: [players, Dispatch<SetStateAction<players>>],
    moveNumber: [number, Dispatch<SetStateAction<number>>],
    forward: [boolean, Dispatch<SetStateAction<boolean>>],
    animation: [boolean, Dispatch<SetStateAction<boolean>>],
    white: [boolean, Dispatch<SetStateAction<boolean>>],
    playing: [boolean, Dispatch<SetStateAction<boolean>>],
    time: [number, Dispatch<SetStateAction<number>>],
    materialAdvantage: [number, Dispatch<SetStateAction<number>>],
    result: [result, Dispatch<SetStateAction<result>>],
    progress: [number, Dispatch<SetStateAction<number>>],
    tab: [tabs, Dispatch<SetStateAction<tabs>>],
    analyzeController: [AbortController, Dispatch<SetStateAction<AbortController>>],
    customLine: [CustomLine, Dispatch<SetStateAction<CustomLine>>],
    returnedToNormalGame: [square[]|null, Dispatch<SetStateAction<square[]|null>>]
    analyzingMove: [boolean, Dispatch<SetStateAction<boolean>>],
    depth: [number, Dispatch<SetStateAction<number>>],
    botDifficulty: [number, Dispatch<SetStateAction<number>>],
    gameController: Controller,
    variationTree: VariationTree,
    activeNodeId: string,
    activePath: VariationNode[],
    activeMoves: move[],
    selectNode: (nodeId: string) => void,
    selectPathIndex: (index: number) => void,
    resetVariationTree: (moveCount: number) => void,
    syncOriginalTree: (moveCount: number) => void,
    appendOriginalMove: (childMove: move) => string,
    addVariationChild: (parentId: string, childMove: move, kind: "engine" | "user") => string,
    applyBestChild: (parentId: string, childMove: move) => string,
    replaceNodeMove: (nodeId: string, childMove: move) => void,
    updateNodeArrows: (nodeId: string, arrows: square[][]) => void,
}>({
    data: [{format: "fen", string: ""}, () => { }],
    pageState: ["analyze", () => { }],
    game: [[], () => { }],
    players: [[], () => { }],
    moveNumber: [0, () => { }],
    forward: [true, () => { }],
    animation: [false, () => { }],
    white: [true, () => { }],
    playing: [false, () => { }],
    time: [0, () => { }],
    materialAdvantage: [0, () => { }],
    result: ['', () => { }],
    progress: [0, () => { }],
    tab: ['analyze', () => { }],
    analyzeController: [abortControllerInstance, () => { }],
    customLine: [{ moveNumber: -1, moves: [], arrows: {} }, () => { }],
    returnedToNormalGame: [null, () => { }],
    analyzingMove: [false, () => { }],
    depth: [15, () => { }],
    botDifficulty: [5, () => { }],
    gameController: { back: () => { }, forward: () => { }, last: () => { }, first: () => { }, play: () => { }, pause: () => { }, togglePlay: () => { } },
    variationTree: initialVariationTree,
    activeNodeId: "original-0",
    activePath: [initialVariationTree.nodes["original-0"]],
    activeMoves: [],
    selectNode: () => { },
    selectPathIndex: () => { },
    resetVariationTree: () => { },
    syncOriginalTree: () => { },
    appendOriginalMove: () => "",
    addVariationChild: () => "",
    applyBestChild: () => "",
    replaceNodeMove: () => { },
    updateNodeArrows: () => { },
})

export default function AnalyzeContextProvider(props: { children: React.ReactNode, initialPageState?: pageState, initialTab?: tabs }) {
    const [data, setData] = useState<Data>({format: "fen", string: ""})
    const [pageState, setPageState] = useState<pageState>(props.initialPageState || 'default')
    const [game, setGame] = useState<move[]>([])
    const [players, setPlayers] = useState<players>([{ name: 'White', elo: '?' }, { name: 'Black', elo: '?' }])
    const [moveNumber, setMoveNumber] = useState(0)
    const [forward, setForward] = useState(true)
    const [animation, setAnimation] = useState(true)
    const [white, setWhite] = useState(true)
    const [playing, setPlaying] = useState(false)
    const [time, setTime] = useState(0)
    const [materialAdvantage, setMaterialAdvantage] = useState(0)
    const [result, setResult] = useState<result>('')
    const [progress, setProgress] = useState(0)
    const [tab, setTab] = useState<tabs>(props.initialTab || 'analyze')
    const [analyzeController, setAnalyzeController] = useState<AbortController>(abortControllerInstance)
    const [customLine, setCustomLine] = useState<CustomLine>({ moveNumber: -1, moves: [], arrows: {} })
    const [returnedToNormalGame, setReturnedToNormalGame] = useState<square[]|null>(null)
    const [analyzingMove, setAnalyzingMove] = useState(false)
    const [depth, setDepth] = useState(15)
    const [botDifficulty, setBotDifficulty] = useState(5)
    const [variationTree, setVariationTree] = useState<VariationTree>(() => createOriginalTree(1))
    const [activeNodeId, setActiveNodeId] = useState("original-0")

    const moveNumberRef = useRef(moveNumber)
    const customLineRef = useRef(customLine)
    const gameLengthRef = useRef(game.length)
    const pageStateRef = useRef(pageState)
    const variationTreeRef = useRef(variationTree)
    const activeNodeIdRef = useRef(activeNodeId)
    const gameRef = useRef(game)

    useEffect(() => {
        customLineRef.current = customLine
    }, [customLine])

    useEffect(() => {
        moveNumberRef.current = moveNumber
    }, [moveNumber])

    useEffect(() => {
        gameLengthRef.current = game.length
    }, [game.length])

    useEffect(() => {
        pageStateRef.current = pageState
    }, [pageState])

    useEffect(() => {
        variationTreeRef.current = variationTree
    }, [variationTree])

    useEffect(() => {
        activeNodeIdRef.current = activeNodeId
    }, [activeNodeId])

    useEffect(() => {
        gameRef.current = game
    }, [game])

    const activePath = getActivePath(variationTree, activeNodeId)
    const activeMoves = game.length === 0 ? [] : getActiveMoves(variationTree, activeNodeId, game)

    function selectTreeNode(tree: VariationTree, nodeId: string) {
        variationTreeRef.current = tree
        activeNodeIdRef.current = nodeId
        setVariationTree(tree)
        setActiveNodeId(nodeId)

        const moves = gameRef.current.length === 0 ? [] : getActiveMoves(tree, nodeId, gameRef.current)
        setMoveNumber(moves.length === 0 ? 0 : moves.length - 1)
    }

    function selectNode(nodeId: string) {
        const selected = selectVariationNode(variationTreeRef.current, nodeId)
        selectTreeNode(selected.tree, selected.nodeId)
    }

    function selectPathIndex(index: number) {
        const selected = selectPathIndexInTree(variationTreeRef.current, activeNodeIdRef.current, index)
        selectTreeNode(selected.tree, selected.nodeId)
    }

    function resetVariationTree(moveCount: number) {
        const tree = createOriginalTree(moveCount)
        variationTreeRef.current = tree
        activeNodeIdRef.current = "original-0"
        setVariationTree(tree)
        setActiveNodeId("original-0")
        setMoveNumber(0)
    }

    function syncOriginalTree(moveCount: number) {
        const tree = syncOriginalTreeData(variationTreeRef.current, moveCount)
        variationTreeRef.current = tree
        setVariationTree(tree)
    }

    function appendOriginalMove(childMove: move) {
        const nextGame = [...gameRef.current, childMove]
        const tree = syncOriginalTreeData(variationTreeRef.current, nextGame.length)
        const nodeId = `original-${nextGame.length}`
        const selected = selectVariationNode(tree, nodeId)

        gameRef.current = nextGame
        variationTreeRef.current = selected.tree
        activeNodeIdRef.current = nodeId
        setGame(nextGame)
        setVariationTree(selected.tree)
        setActiveNodeId(nodeId)
        setMoveNumber(nextGame.length - 1)

        return nodeId
    }

    function addVariationChild(parentId: string, childMove: move, kind: "engine" | "user") {
        const added = appendChildToTree(variationTreeRef.current, parentId, childMove, kind)
        const selected = selectVariationNode(added.tree, added.nodeId)
        selectTreeNode(selected.tree, selected.nodeId)

        return selected.nodeId
    }

    function applyBestChild(parentId: string, childMove: move) {
        const applied = applyBestChildToTree(variationTreeRef.current, parentId, childMove)
        const selected = selectVariationNode(applied.tree, applied.nodeId)
        selectTreeNode(selected.tree, selected.nodeId)

        return selected.nodeId
    }

    function replaceNodeMove(nodeId: string, childMove: move) {
        const tree = replaceNodeMoveInTree(variationTreeRef.current, nodeId, childMove)
        variationTreeRef.current = tree
        setVariationTree(tree)
    }

    function updateNodeArrows(nodeId: string, arrows: square[][]) {
        const tree = updateNodeArrowsInTree(variationTreeRef.current, nodeId, arrows)
        variationTreeRef.current = tree
        setVariationTree(tree)
    }

    const gameController: Controller = {
        back: () => {
            if (pageStateRef.current === 'loading') return
            if (customLineRef.current.moveNumber > 0) {
                setForward(false)
                setAnimation(true)
                setReturnedToNormalGame(null)
                setCustomLine(prev => ({ ...prev, moveNumber: prev.moveNumber - 1 }))
            } else if (customLineRef.current.moveNumber === 0) {
                setForward(false)
                setAnimation(true)
                setReturnedToNormalGame(customLineRef.current.moves[0].movement ?? null)
                setCustomLine({ moveNumber: -1, moves: [], arrows: {} })
            } else if (moveNumberRef.current > 0) {
                setForward(false)
                setAnimation(true)
                setReturnedToNormalGame(null)
                setMoveNumber(prev => prev - 1)
            }
        },
        forward: () => {
            if (pageStateRef.current === 'loading') return
            setReturnedToNormalGame(null)
            if (customLineRef.current.moveNumber >= 0) {
                if (customLineRef.current.moveNumber < customLineRef.current.moves.length - 1) {
                    setForward(true)
                    setAnimation(true)
                    setCustomLine(prev => ({ ...prev, moveNumber: prev.moveNumber + 1 }))
                }
                return
            } else if (moveNumberRef.current < gameLengthRef.current - 1) {
                setForward(true)
                setAnimation(true)
                setMoveNumber(prev => prev + 1)
            }
        },
        first: () => {
            if (pageStateRef.current === 'loading') return
            if (customLineRef.current.moveNumber >= 0) {
                setAnimation(false)
                setReturnedToNormalGame(customLineRef.current.moves[0].movement ?? null)
                setCustomLine({ moveNumber: -1, moves: [], arrows: {} })
            } else {
                setAnimation(false)
                setReturnedToNormalGame(null)
                setMoveNumber(0)
            }
        },
        last: () => {
            if (pageStateRef.current === 'loading') return
            setReturnedToNormalGame(null)
            if (customLineRef.current.moveNumber >= 0) {
                setAnimation(false)
                setCustomLine(prev => ({ ...prev, moveNumber: prev.moves.length - 1 }))
            } else {
                setAnimation(false)
                setMoveNumber(gameLengthRef.current - 1)
            }
        },
        togglePlay: () => {
            if (pageStateRef.current === 'loading') return
            setPlaying(prev => !prev)
        },
        play: () => {
            if (pageStateRef.current === 'loading') return
            setPlaying(true)
        },
        pause: () => {
            setPlaying(false)
        }
    }

    return (
        <AnalyzeContext.Provider value={{ data: [data, setData], pageState: [pageState, setPageState], game: [game, setGame], players: [players, setPlayers], moveNumber: [moveNumber, setMoveNumber], forward: [forward, setForward], white: [white, setWhite], animation: [animation, setAnimation], playing: [playing, setPlaying], time: [time, setTime], materialAdvantage: [materialAdvantage, setMaterialAdvantage], result: [result, setResult], progress: [progress, setProgress], tab: [tab, setTab], analyzeController: [analyzeController, setAnalyzeController], customLine: [customLine, setCustomLine], returnedToNormalGame: [returnedToNormalGame, setReturnedToNormalGame], analyzingMove: [analyzingMove, setAnalyzingMove], depth: [depth, setDepth], botDifficulty: [botDifficulty, setBotDifficulty], gameController, variationTree, activeNodeId, activePath, activeMoves, selectNode, selectPathIndex, resetVariationTree, syncOriginalTree, appendOriginalMove, addVariationChild, applyBestChild, replaceNodeMove, updateNodeArrows }}>
            {props.children}
        </AnalyzeContext.Provider>
    )
}