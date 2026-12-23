"use client"

import React, { useEffect, useMemo, useState, useRef, useContext } from "react"

import Board, { drag, gameStartSound } from "./board"
import Clock from "./clock"
import Name from "./name"
import Evaluation from "./evaluation"
import { AnalyzeContext, CustomLine } from "@/context/analyze"
import { analyze, deformatSquare, formatSquare, getCastle, getPieceCount, getBotThinkTime, invertColor, move, parseMove, parsePGN, parsePosition, result, square } from "@/engine/stockfish"
import { fetchClockTimesForPgn } from "@/engine/pgnClocks"
import { createOpeningCatalogLoader, createOpeningLookup } from "@/engine/openingLookup"
import type { OpeningLookup } from "@/engine/openingLookup"
import { Chess, PieceSymbol, WHITE } from "chess.js"
import { getNodeMove } from "@/engine/variations"
import { getBestMoveInput } from "@/engine/analysisBoard"
import { wasmSupported, wasmThreadsSupported } from "@/engine/wasmChecks"
import { pushPageWarning, pushPageError } from "@/components/errors/pageErrors"
import { ErrorsContext } from "@/context/errors"
import { Button } from "@/components/ui/Button"
import { maxVertical, navTop } from "../../../tailwind.config"
import { ConfigContext } from "@/context/config"
import GameButtons from "../menu/analysis/gameButtons"
import { useStockfish } from "@/hooks/useStockfish"
import { useGameTTS } from "@/hooks/useGameTTS"
import { useGameControls } from "@/hooks/useGameControls"
import { getBotCommentary } from "@/config/bots"
import { EngineJobError } from "@/engine/stockfishJob"

// const NOT_SUPPORTED_WASM_THREADS_WARNING = ['WebAssembly threads not supported', 'The app may run slower. Try updating your browser for better performance.']
const NOT_SUPPORTED_WASM_WARNING = ['WebAssembly not supported', 'The app may run very slow. Try updating your browser for better performance.']

const ENGINE_NOT_READY_ERROR = ['Engine Error', 'The chess engine is not ready. Retry the engine, then submit the analysis again.']
const ENGINE_FAILED_ERROR = ['Engine Error', 'The chess engine could not complete the analysis. Retry the engine and try again.']

export type arrow = square[]
export interface AllGameArrows { [key: number]: arrow[] }

export function getMoves(game: move[], moveNumber: number, customLine: CustomLine, returnedToNormalGame: square[] | null) {
    const previousMove = (() => {
        if (customLine.moveNumber === 0) {
            return game[moveNumber]
        }
        if (customLine.moveNumber > 0) {
            return customLine.moves[customLine.moveNumber - 1]
        }
        return game[moveNumber - 1]
    })()

    const move = (() => {
        if (customLine.moveNumber >= 0) {
            return customLine.moves[customLine.moveNumber]
        }
        return game[moveNumber]
    })()

    const nextMove = (() => {
        if (customLine.moveNumber >= 0) {
            return customLine.moves[customLine.moveNumber + 1]
        }
        if (returnedToNormalGame) {
            return { ...game[moveNumber], movement: returnedToNormalGame }
        }
        return game[moveNumber + 1]
    })()

    return { previousMove, move, nextMove }
}

function getCustomResult(move?: move): result {
    if (!move) return ""

    const chess = new Chess(move.fen)
    const color = move.color

    if (chess.isCheckmate()) return color === WHITE ? "0-1" : "1-0"
    if (chess.isDraw()) return "1/2-1/2"
    return ""
}

export default function Game() {
    const [boardSize, setBoardSize] = useState(750)
    const [gameHeight, setGameHeight] = useState(850)
    const [arrows, setArrows] = useState<AllGameArrows>({0: []})
    const [gap, setGap] = useState(10)
    const [openings, setOpenings] = useState<OpeningLookup>(() => createOpeningLookup({}))
    const [drag, setDrag] = useState<drag>({is: false, id: ''})
    const [isNavTop, setIsNavTop] = useState(false)

    const analyzeContext = useContext(AnalyzeContext)
    const errorsContext = useContext(ErrorsContext)
    const configContext = useContext(ConfigContext)

    const [players, setPlayers] = analyzeContext.players
    const [time, setTime] = analyzeContext.time
    const [moveNumber, setMoveNumber] = analyzeContext.moveNumber
    const [game, setGame] = analyzeContext.game
    const [data] = analyzeContext.data
    const [pageState, setPageState] = analyzeContext.pageState
    const [forward, setForward] = analyzeContext.forward
    const [animation, setAnimation] = analyzeContext.animation
    const [white, setWhite] = analyzeContext.white
    const [playing, setPlaying] = analyzeContext.playing
    const [materialAdvantage] = analyzeContext.materialAdvantage
    const [result, setResult] = analyzeContext.result
    const setProgress = analyzeContext.progress[1]
    const [, setTab] = analyzeContext.tab
    const [analyzeController, setAnalyzeController] = analyzeContext.analyzeController
    const [customLine, setCustomLine] = analyzeContext.customLine
    const [analyzingMove, setAnalyzingMove] = analyzeContext.analyzingMove
    const [depth] = analyzeContext.depth
    const setMaterialAdvantage = analyzeContext.materialAdvantage[1]

    const gameController = analyzeContext.gameController
    const resetVariationTree = analyzeContext.resetVariationTree
    const syncOriginalTree = analyzeContext.syncOriginalTree
    const selectNode = analyzeContext.selectNode
    const variationTree = analyzeContext.variationTree
    const activePath = analyzeContext.activePath
    const activeMoves = analyzeContext.activeMoves
    const activeNodeId = analyzeContext.activeNodeId
    const updateNodeArrows = analyzeContext.updateNodeArrows
    const addVariationChild = analyzeContext.addVariationChild
    const appendOriginalMove = analyzeContext.appendOriginalMove
    const returnToOriginalGame = analyzeContext.returnToOriginalGame
    const setGameActions = analyzeContext.gameActions[1]
    const setPositionStatus = analyzeContext.positionStatus[1]

    const setErrors = errorsContext.errors[1]

    const [boardSounds] = configContext.boardSounds

    const componentRef = useRef<HTMLDivElement>(null)
    const gameRef = useRef<HTMLDivElement>(null)


    const dragRef = useRef(drag)

    const playBestMoveRef = useRef<() => void>(() => { })
    const continueGameRef = useRef<() => void>(() => { })

    const analyzingMoveRef = useRef<boolean>(analyzingMove)

    const openingCatalogRef = useRef<(() => Promise<OpeningLookup>) | null>(null)
    if (openingCatalogRef.current === null) {
        openingCatalogRef.current = createOpeningCatalogLoader(async () => {
            const openingsRes = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/openings/openings.json`)
            return openingsRes.json()
        })
    }
    const loadOpeningCatalog = openingCatalogRef.current

    const isPlayBots = pageState === 'playBots'
    const activeNode = activePath[activePath.length - 1]
    const activeChildId = activeNode?.activeChildId ?? null
    const treeNextMove = !isPlayBots && activeChildId ? getNodeMove(variationTree, activeChildId, game) : undefined
    const botMoves = isPlayBots ? { previousMove: game[moveNumber - 1], move: game[moveNumber], nextMove: game[moveNumber + 1] } : null
    const previousMove = botMoves ? botMoves.previousMove : activeMoves[activeMoves.length - 2]
    const move = botMoves ? botMoves.move : activeMoves[activeMoves.length - 1]
    const nextMove = botMoves ? botMoves.nextMove : treeNextMove

    const isBranchNode = activeNode?.kind === "engine" || activeNode?.kind === "user"
    const isOriginalTerminal = !isPlayBots && activeNode?.kind === "original" && game.length > 0 && activeNode.moveIndex === game.length - 1
    const branchResult = isBranchNode ? getCustomResult(move) : ""
    const shownResult = isPlayBots ? result : isBranchNode ? branchResult : (isOriginalTerminal ? result : "")
    const gameEnded = isPlayBots ? moveNumber === game.length - 1 : isBranchNode ? Boolean(branchResult) : isOriginalTerminal
    const displayedFen = move?.fen ?? game[0]?.fen
    const isPlayedMove = Boolean(move?.san || move?.movement?.length)
    const bestMovePosition = isPlayedMove ? (previousMove ?? game[0]) : (move ?? game[0])
    const bestMoveFen = bestMovePosition?.fen
    const bestMoveParentId = isPlayedMove ? (activeNode?.parentId ?? activeNodeId) : activeNodeId
    const bestMoveInput = useMemo(
        () => bestMoveFen ? getBestMoveInput(bestMoveFen, bestMovePosition?.bestMove, bestMovePosition?.bestMoveSan) : null,
        [bestMoveFen, bestMovePosition?.bestMove, bestMovePosition?.bestMoveSan]
    )
    const movingColor = move?.color ?? game[0]?.color
    const boardArrows = isPlayBots ? arrows[moveNumber] || [] : activeNode?.arrows ?? []
    const hasClockData = useMemo(() => game.some(pathMove => pathMove.clockTime !== undefined), [game])

    const captured = useMemo(() => {
        const newCaptured: { white: PieceSymbol[], black: PieceSymbol[] } = { white: [], black: [] }
        const pathMoves = isPlayBots ? game.slice(0, moveNumber + 1) : activeMoves
        for (const pathMove of pathMoves) {
            if (pathMove.capture) newCaptured[pathMove.color === 'w' ? 'black' : 'white'].push(pathMove.capture)
        }
        return newCaptured
    }, [isPlayBots, moveNumber, game, activeMoves])

    useEffect(() => {
        analyzingMoveRef.current = analyzingMove
    }, [analyzingMove])

    useEffect(() => {
        dragRef.current = drag
    }, [drag])

    useEffect(() => {
        let active = true
        loadOpeningCatalog().then(lookup => {
            if (active) setOpenings(lookup)
        })
        return () => {
            active = false
        }
    }, [loadOpeningCatalog])

    const { status: engineStatus, postMessage, workerRef: engineWorkerRef, retry: retryEngine } = useStockfish(
        (title, msg) => pushPageError(setErrors, title, msg)
    )

    const engineReady = engineStatus === "ready"
    const canPlayBestMove = Boolean(bestMoveInput) && engineReady && !analyzingMove && pageState !== 'loading' && !isPlayBots

    useEffect(() => {
        if (pageState === 'playBots' && game.length === 1 && engineReady) {
            postMessage("ucinewgame")
            postMessage("isready")
        }
    }, [pageState, game.length, engineReady])

    useEffect(() => {
        setAnimation(false)
    }, [moveNumber, customLine.moveNumber])

    const [botDifficulty] = analyzeContext.botDifficulty

    useEffect(() => {
        if (pageState !== 'playBots') return
        if (analyzingMove) return
        
        const lastMove = game[moveNumber]
        if (!lastMove) return

        const chess = new Chess(lastMove.fen)
        if (chess.isGameOver()) return

        const isBotTurn = chess.turn() === (white ? 'b' : 'w')
        
        if (isBotTurn && engineReady) {
            const timer = setTimeout(async () => {
                postMessage(`setoption name Skill Level value ${botDifficulty}`)

                const signal = analyzeController.signal
                const pieceCount = getPieceCount(lastMove.fen)
                const thinkTime = getBotThinkTime(pieceCount, botDifficulty)

                try {
                    const { bestMove, bestMoveCoronation } = await analyze(engineWorkerRef.current!, lastMove.fen, 18, signal, thinkTime)

                    if (bestMove) {
                        const from = deformatSquare(bestMove[0])
                        const to = deformatSquare(bestMove[1])

                        postMessage(`setoption name Skill Level value 20`)
                        analyzeMove(lastMove.fen, { from, to, promotion: bestMoveCoronation }, lastMove.sacrifice ?? false, lastMove.previousStaticEvals ?? [], true, lastMove.bestMoveSan)
                    }
                } catch (e: any) {
                    if (e instanceof EngineJobError) {
                        if (e.code === 'timeout' || e.code === 'worker-error') {
                            pushPageError(setErrors, ENGINE_FAILED_ERROR[0], ENGINE_FAILED_ERROR[1])
                            setPageState('default')
                        }
                        return
                    }
                    if (e?.message === 'cancelled' || e?.message === 'canceled') return
                    console.error('Bot analysis failed', e)
                }
            }, 1000)

            return () => clearTimeout(timer)
        }
    }, [game.length, moveNumber, pageState, analyzingMove, white, botDifficulty, engineReady])

    const requestedAiMoves = useRef<Set<number>>(new Set())

    // Clear requestedAiMoves when starting a new game
    useEffect(() => {
        if (pageState !== 'playBots') {
            requestedAiMoves.current.clear()
        }
    }, [pageState])

    useEffect(() => {
        if (pageState !== 'playBots' || analyzingMove || moveNumber === 0) return
        
        const lastMove = game[moveNumber]
        if (!lastMove || lastMove.aiComment) return

        if (requestedAiMoves.current.has(moveNumber)) return
        requestedAiMoves.current.add(moveNumber)

        const botName = players.find(p => p.name !== "You")?.name || players[1].name
        const botColor = players[0].name !== "You" ? 'w' : 'b'
        const isBotMove = lastMove.color !== botColor

        const hardcodedComment = getBotCommentary(botName, lastMove.moveRating, isBotMove, lastMove.comment || '')

        // Only update if aiComment actually changed to avoid unnecessary re-renders
        if (game[moveNumber].aiComment !== hardcodedComment) {
            setGame(prev => {
                const newGame = [...prev]
                newGame[moveNumber] = { ...newGame[moveNumber], aiComment: hardcodedComment }
                return newGame
            })
        }

    }, [game, moveNumber, pageState, analyzingMove, players])

    const ttsEnabledRef = useRef(configContext.ttsEnabled[0])
    const ttsSpeakingRef = useRef(configContext.ttsSpeaking[0])

    useEffect(() => {
        ttsEnabledRef.current = configContext.ttsEnabled[0]
        ttsSpeakingRef.current = configContext.ttsSpeaking[0]
    }, [configContext.ttsEnabled[0], configContext.ttsSpeaking[0]])

    useGameTTS({
        enabled: configContext.ttsEnabled[0],
        playing,
        moveNumber,
        game,
        players,
        pageState,
        onSpeakingChange: configContext.ttsSpeaking[1],
        onForward: gameController.forward
    })

    function createArrowsObject(length: number) {
        const newArrows: AllGameArrows = {}
        Array.from({ length }).forEach((_, i) => {
            newArrows[i] = []
        })

        return newArrows
    }

    function cleanArrows() {
        setArrows({ 0: [] })
    }

    function cleanCurrentArrows() {
        if (isPlayBots) {
            setArrows(prev => {return {...prev, [moveNumber]: []}})
            return
        }
        updateNodeArrows(activeNodeId, [])
    }

    function pushArrow(currentArrow: arrow) {
        const currentArrows = isPlayBots ? arrows[moveNumber] || [] : activeNode?.arrows ?? []
        const repeatedIndex = currentArrows.findIndex(arrow => JSON.stringify(arrow) === JSON.stringify(currentArrow))
        const isRepeated = repeatedIndex !== -1

        const newArrows = [...currentArrows]

        if (isRepeated) {
            newArrows.splice(repeatedIndex, 1)
        } else {
            newArrows.push(currentArrow)
        }

        if (isPlayBots) {
            setArrows(prev => {return {...prev, [moveNumber]: newArrows}})
            return
        }
        updateNodeArrows(activeNodeId, newArrows)
    }

    useGameControls({
        onBack: gameController.back,
        onForward: gameController.forward,
        onFirst: gameController.first,
        onLast: gameController.last,
        onTogglePlay: gameController.togglePlay,
        onFlip: () => {
            setAnimation(false)
            setWhite(prev => !prev)
        },
        canControl: !drag.is && !analyzingMove && pageState !== 'loading'
    })

    async function handlePGN(pgn: string, depth: number) {
        const PGN_ERROR = ['Error reading PGN', 'Please, provide a valid PGN.']

        if (engineStatus !== 'ready') {
            pushPageError(setErrors, ENGINE_NOT_READY_ERROR[0], ENGINE_NOT_READY_ERROR[1])
            setPageState('default')
            return
        }

        setPageState('loading')
        setTab('moves')
        resetVariationTree(1)
        setGame([])
        setCustomLine({ moveNumber: -1, moves: [], arrows: {} })

        if (!pgn) {
            pushPageError(setErrors, PGN_ERROR[0], PGN_ERROR[1])
            setPageState('default')
            return
        }

        if (!wasmThreadsSupported()) {
            if (!wasmSupported()) {
                pushPageWarning(setErrors, NOT_SUPPORTED_WASM_WARNING[0], NOT_SUPPORTED_WASM_WARNING[1])
            }
        }

        const stockfish = engineWorkerRef.current
        if (!stockfish) return

        const catalog = await loadOpeningCatalog()

        try {
            const clockTimes = await fetchClockTimesForPgn(pgn, analyzeController.signal)
            if (analyzeController.signal.aborted) throw new Error('canceled')

            const { metadata, moves } = await parsePGN(stockfish, pgn, depth, catalog, setProgress, analyzeController.signal, (partialMoves) => {
                setGame(partialMoves)
            }, clockTimes ?? undefined)

            setTime(metadata.time)
            setPlayers(metadata.players)
            if (data.username) {
                const userIsBlack = data.username.toLowerCase() === metadata.players[1].name.toLowerCase()
                setWhite(!userIsBlack)
            } else {
                setWhite(true)
            }
            setGame(moves)
            setResult(metadata.result)
            syncOriginalTree(moves.length)
            if (moves.length > 0) selectNode("original-1")
            setAnimation(false)
            setArrows(createArrowsObject(moves.length))
            setCustomLine({ moveNumber: -1, moves: [], arrows: {} })
            setAnalyzingMove(false)

            if (boardSounds) setTimeout(() => gameStartSound.play(), 100)
            setPageState('analyze')
        } catch (e: any) {
            if (e instanceof EngineJobError) {
                if (e.code === 'timeout' || e.code === 'worker-error') {
                    pushPageError(setErrors, ENGINE_FAILED_ERROR[0], ENGINE_FAILED_ERROR[1])
                } else {
                    setAnalyzeController(new AbortController())
                }

                setPageState('default')
                return
            }

            switch (e.message) {
                case 'pgn':
                    pushPageError(setErrors, PGN_ERROR[0], PGN_ERROR[1])
                    break
                case 'canceled':
                    setAnalyzeController(new AbortController())
                    break
            }

            setPageState('default')
        }

        setProgress(0)
        setMoveNumber(0)
    }

    async function handleFEN(fen: string) {
        // Don't process FEN changes when in Play Bots mode — the bot game
        // manages its own state and the initial empty FEN from AnalyzeContext
        // would otherwise reset pageState from 'playBots' → 'loading' → 'default',
        // causing the menu to switch the tab away from 'playBots'.
        if (pageState === 'playBots') return

        if (fen && engineStatus !== 'ready') {
            pushPageError(setErrors, ENGINE_NOT_READY_ERROR[0], ENGINE_NOT_READY_ERROR[1])
            setPageState('default')
            return
        }

        const FEN_ERROR = ['Error reading FEN', 'Please, provide a valid FEN.']

        let move
        try {
            move = await new Promise<move>(async (resolve, reject) => {
                setPageState('loading')

                setTime(0)
                setPlayers([{ name: 'White', elo: '?' }, { name: 'Black', elo: '?' }])
                setWhite(true)
                setPlaying(false)
                setMoveNumber(0)
                resetVariationTree(1)
                setResult("")
                setProgress(0)
                setCustomLine({ moveNumber: -1, moves: [], arrows: {} })
                setAnalyzingMove(false)
                cleanArrows()

                if (!fen) {
                    const chess = new Chess()
                    const fen = chess.fen()
                    const bestMove = chess.move({ from: "e2", to: "e4" })

                    const move: move = {
                        fen,
                        color: chess.turn(),
                        bestMove: [formatSquare(bestMove.from), formatSquare(bestMove.to)],
                        bestMoveSan: bestMove.san,
                        previousStaticEvals: [["cp", "-30"]]
                    }

                    setGame([move])
                    syncOriginalTree(1)
                    selectNode("original-1")
                    setPageState('default')
                    return
                }

                const stockfish = engineWorkerRef.current
                if (!stockfish) return

                let chess
                try {
                    chess = new Chess(fen)
                } catch {
                    reject(new Error("fen"))
                    return
                }
                const signal = analyzeController.signal

                function handleAbort() {
                    reject(new Error('canceled'))
                    signal.removeEventListener('abort', handleAbort)
                }

                const move = await parsePosition(stockfish, chess, depth, signal, handleAbort)

                resolve(move)
            })
        } catch (e: any) {
            if (e instanceof EngineJobError) {
                if (e.code === 'timeout' || e.code === 'worker-error') {
                    pushPageError(setErrors, ENGINE_FAILED_ERROR[0], ENGINE_FAILED_ERROR[1])
                } else {
                    setAnalyzeController(new AbortController())
                }

                setPageState('default')
                return
            }

            switch (e.message) {
                case 'fen':
                    pushPageError(setErrors, FEN_ERROR[0], FEN_ERROR[1])
                    break
                case 'canceled':
                    setAnalyzeController(new AbortController())
                    break
            }

            setPageState('default')
            return
        }

        setGame([move])
        syncOriginalTree(1)
        selectNode("original-1")
        setPageState('analyzeCustom')
    }

    useEffect(() => {
        const { format, string } = data
        switch (format) {
            case "pgn":
                handlePGN(string, depth)
                break
            case "fen":
                handleFEN(string)
                break
        }
    }, [data])

    useEffect(() => {
        function updateBoardSize() {
            const newGap = window.innerWidth < maxVertical ? 6 : 10
            setGap(newGap)

            const component = componentRef.current
            const statusBar = component?.getElementsByTagName('div')[0]

            const componentHeight = component?.offsetHeight ?? 0
            const statusBarHeight = statusBar?.offsetHeight ?? 0
            const gapHeight = newGap

            const nav = document.getElementsByTagName("nav")[0]
            const navWidth = nav?.offsetWidth ?? 0
            const navHeight = nav?.offsetHeight ?? 0
            const evalWidth = 36
            const menuWidth = 400
            const gapWidth = 8
            const paddingWidth = 16

            const isNavTop = window.innerWidth < navTop
            setIsNavTop(isNavTop)

            if (isNavTop) {
                const paddingWidth = 0
                const gameButtonsHeight = 40

                const boardHeight = window.innerHeight - (navHeight + paddingWidth + evalWidth + gapWidth + statusBarHeight + gapWidth + gapWidth + statusBarHeight + gapHeight + gameButtonsHeight + gapHeight + paddingWidth + gapHeight)
                const maxWidth = window.innerWidth - (paddingWidth + paddingWidth)

                const newBoardSize = roundBoardSize(Math.min(boardHeight, maxWidth))

                setBoardSize(newBoardSize)
                setGameHeight(newBoardSize)

                return
            }

            const isVertical = window.innerWidth < maxVertical
            
            if (isVertical) {
                const paddingWidth = 8
                const evalWidth = 28
                const gameButtonsHeight = 69

                const boardHeight = window.innerHeight - ((statusBarHeight * 2) + (gapHeight * 3) + (paddingWidth * 2) + gameButtonsHeight + gapHeight)
                const maxWidth = window.innerWidth - (navWidth + paddingWidth + evalWidth + gapHeight + paddingWidth)

                const newBoardSize = roundBoardSize(Math.min(boardHeight, maxWidth))

                setBoardSize(newBoardSize)
                setGameHeight(newBoardSize + (statusBarHeight * 2) + (gapHeight * 2))

                return
            }

            const boardHeight = componentHeight - ((statusBarHeight * 2) + (gapHeight * 2))
            const maxWidth = window.innerWidth - (navWidth + paddingWidth + evalWidth + gapHeight + gapWidth + menuWidth + paddingWidth)

            const newBoardSize = roundBoardSize(Math.min(boardHeight, maxWidth))

            setBoardSize(newBoardSize)
            setGameHeight(newBoardSize + (statusBarHeight * 2) + (gapHeight * 2))
        }

        updateBoardSize()

        window.addEventListener('resize', updateBoardSize)

        return () => window.removeEventListener('resize', updateBoardSize)
    }, [])

    function roundBoardSize(boardSize: number) {
        return Math.round(boardSize / 8) * 8
    }

    function sliceCustomArrows(arrows: AllGameArrows, moveNumber: number) {
        const newArrows: AllGameArrows = {}
        for (let i = 0; i <= moveNumber; i++) {
            if (!arrows[i]) newArrows[i] = []
            else newArrows[i] = arrows[i]
        }

        return newArrows
    }

    async function analyzeMove(previousFen: string, movement: { from: string, to: string, promotion?: PieceSymbol }, previousSacrifice: boolean, previousStaticEvals: string[][], animation: boolean, previousBestMoveSan?: string, branchParentId?: string) {
        if (engineStatus !== 'ready') {
            pushPageError(setErrors, ENGINE_NOT_READY_ERROR[0], ENGINE_NOT_READY_ERROR[1])
            setPageState('default')
            return
        }

        const chess = new Chess(previousFen)
        const unanalyzedMoveObj = chess.move(movement)

        const unanalyzedMove: move = {
            fen: unanalyzedMoveObj.after,
            movement: [formatSquare(movement.from), formatSquare(movement.to)],
            color: invertColor(unanalyzedMoveObj.color),
            capture: unanalyzedMoveObj.captured,
            castle: getCastle(unanalyzedMoveObj.san),
            san: unanalyzedMoveObj.san,
        }

        setAnimation(animation)
        setForward(true)
        if (isPlayBots) setCustomLine(prev => ({ moveNumber: prev.moveNumber + 1, moves: [...prev.moves.slice(0, prev.moveNumber + 1), unanalyzedMove], arrows: sliceCustomArrows(prev.arrows, prev.moveNumber + 1) }))
        setAnalyzingMove(true)

        if (data.format === "fen") {
            if (pageState !== 'playBots') setPageState("analyzeCustom")
        }

        try {
            const move = await new Promise<move>((resolve, reject) => {
                const signal = analyzeController.signal

                function handleAbort() {
                    reject(new Error('canceled'))
                    signal.removeEventListener('abort', handleAbort)
                }

                const stockfish = engineWorkerRef.current
                if (!stockfish) return

                const chess = new Chess(previousFen)
                const move = chess.move(movement)

                parseMove(stockfish, depth, move, chess, previousStaticEvals, previousBestMoveSan, previousSacrifice, openings, handleAbort, signal).then(resolve, reject)
            })

            setAnimation(false)
            if (pageState === 'playBots') {
                appendOriginalMove(move)
            } else {
                addVariationChild(branchParentId ?? activeNodeId, move, "user")
            }
        } catch (e) {
            if (e instanceof EngineJobError) {
                if (e.code === 'timeout' || e.code === 'worker-error') {
                    pushPageError(setErrors, ENGINE_FAILED_ERROR[0], ENGINE_FAILED_ERROR[1])
                    setPageState('default')
                } else {
                    setAnalyzeController(new AbortController())
                }
            } else {
                console.error("Analyze move error:", e)
            }
        } finally {
            setAnalyzingMove(false)
        }
    }

    function formatTime(seconds: number): string {
        const noTime = '--:--'

        const toTwoDigits = (num: number) => {
            return String(num).padStart(2, '0')
        }

        const getMinutes = (seconds: number) => {
            return [Math.floor(seconds / 60), seconds % 60]
        }

        const getHours = (minutes: number) => {
            return Math.ceil(minutes / 60)
        }

        const getDays = (hours: number) => {
            return Math.ceil(hours / 24)
        }

        const [minutes, restSeconds] = getMinutes(seconds)

        if (minutes) {
            const hours = getHours(minutes)
            if (hours > 2) {
                const days = getDays(hours)
                if (days > 2) {
                    return `${days} days`
                }
                return `${hours} ${hours > 1 ? 'hours' : 'hour'}`
            }
            return `${toTwoDigits(minutes)}:${toTwoDigits(restSeconds)}`
        }
        if (restSeconds) return `${toTwoDigits(minutes)}:${toTwoDigits(restSeconds)}`
        return noTime
    }

    function getPlayerClock(isWhite: boolean): number | undefined {
        const moveColor = isWhite ? 'b' : 'w'
        const pathMoves = isPlayBots ? game.slice(0, moveNumber + 1) : activeMoves
        for (let i = pathMoves.length - 1; i >= 0; i--) {
            const m = pathMoves[i]
            if (m?.color === moveColor && m?.clockTime !== undefined) {
                return m.clockTime
            }
        }
        return undefined
    }

    function getClockText(isWhite: boolean): string {
        const clock = getPlayerClock(isWhite)
        if (clock !== undefined) return formatTime(clock)

        const atStart = isPlayBots ? moveNumber <= 0 : activeMoves.length <= 1
        if (!hasClockData && !atStart) return '--:--'

        return formatTime(time)
    }

    function handlePlayBestMove() {
        if (!canPlayBestMove || !bestMoveInput || !bestMoveFen || !bestMovePosition) return

        setPlaying(false)
        analyzeMove(bestMoveFen, bestMoveInput, bestMovePosition.sacrifice ?? false, bestMovePosition.previousStaticEvals ?? [], true, bestMovePosition.bestMoveSan, bestMoveParentId)
    }

    function handleContinueGame() {
        if (!isBranchNode) return
        returnToOriginalGame()
    }

    playBestMoveRef.current = handlePlayBestMove
    continueGameRef.current = handleContinueGame

    const registeredBestMoveSan = bestMovePosition?.bestMoveSan

    useEffect(() => {
        setGameActions({
            playBestMove: () => playBestMoveRef.current(),
            canPlayBestMove,
            bestMoveSan: registeredBestMoveSan,
            continueGame: isBranchNode ? () => continueGameRef.current() : null,
        })
    }, [setGameActions, canPlayBestMove, registeredBestMoveSan, isBranchNode])

    return (
    <div className="flex flex-col gap-[6px]">
        {engineStatus === "error" && (
            <div role="alert" className="w-full rounded-borderRoundness bg-backgroundBox border border-error p-4 flex flex-col items-start gap-3">
                <h2 className="text-xl font-extrabold text-error">Engine Error</h2>
                <p className="text-foreground">The chess engine could not be started. Retry the engine to continue the analysis.</p>
                <Button variant="danger" size="sm" onClick={retryEngine} className="px-4 py-2 font-bold">
                  Retry engine
                </Button>
            </div>
        )}
        <div ref={gameRef} tabIndex={0} data-game-region="true" aria-label="Chess game" style={{ gap: gap }} className="h-full flex navTop:flex-row flex-col outline-none">
            <div style={{ [isNavTop ? "width" : "height"]: gameHeight }} className="flex navTop:flex-row flex-col items-center">
                <Evaluation size={boardSize} navTop={isNavTop} white={white} advantage={analyzingMove ? previousMove?.previousStaticEvals?.[0] ?? ["cp", "0"] : move?.previousStaticEvals?.[0] ?? ['cp', "0"]} whiteMoving={(analyzingMove ? previousMove?.color ?? WHITE : move?.color ?? WHITE) === WHITE} />
            </div>
            <div ref={componentRef} style={{ gap: gap }} className="h-full flex flex-col justify-start">
                <div style={{ width: boardSize }} className="flex flex-row justify-between">
                    <Name materialAdvantage={materialAdvantage} captured={captured[white ? 'black' : 'white']} white={!white}>{`${players[white ? 1 : 0].name} ${players[white ? 1 : 0].elo !== 'NOELO' ? `(${players[white ? 1 : 0].elo})` : ''}`}</Name>
                    <Clock white={!white} colorMoving={movingColor}>{getClockText(!white)}</Clock>
                </div>
                <Board
                    setPlaying={setPlaying}
                    cleanArrows={cleanCurrentArrows}
                    arrows={boardArrows}
                    sacrifice={move?.sacrifice}
                    forward={forward}
                    moveRating={move?.moveRating}
                    bestMove={move?.bestMove}
                    previousBestMove={previousMove?.bestMove}
                    move={move?.movement}
                    nextMove={nextMove?.movement}
                    fen={displayedFen}
                    nextFen={nextMove?.fen}
                    boardSize={boardSize}
                    white={white}
                    animation={animation}
                    gameEnded={gameEnded}
                    capture={move?.capture}
                    nextCapture={nextMove?.capture}
                    castle={move?.castle}
                    nextCastle={nextMove?.castle}
                    setAnimation={setAnimation}
                    result={shownResult}
                    pushArrow={pushArrow}
                    analyzeMove={analyzeMove}
                    previousStaticEvals={move?.previousStaticEvals}
                    analyzingMove={analyzingMove}
                    setMaterialAdvantage={setMaterialAdvantage}
                    drag={drag}
                    setDrag={setDrag}
                    bestMoveSan={move?.bestMoveSan}
                    playBots={pageState === 'playBots'}
                    onStatusChange={setPositionStatus}
                />
                <div style={{ width: boardSize }} className="flex flex-row justify-between">
                    <Name materialAdvantage={materialAdvantage} captured={captured[white ? 'white' : 'black']} white={white}>{`${players[white ? 0 : 1].name} ${players[white ? 0 : 1].elo !== 'NOELO' ? `(${players[white ? 0 : 1].elo})` : ''}`}</Name>
                    <Clock white={white} colorMoving={movingColor}>{getClockText(white)}</Clock>
                </div>
            </div>
        </div>
        <div className="bg-backgroundBox flex-row justify-center rounded-borderRoundness vertical:hidden w-full navTop:flex hidden">
            <div className="max-w-[500px] w-full flex flex-row justify-center">
                <GameButtons />
            </div>
        </div>
    </div>
    )
}