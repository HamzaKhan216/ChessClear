import { AnalyzeContext } from "@/context/analyze"
import { move, moveRating } from "@/engine/stockfish"
import type { VariationNode } from "@/engine/variations"
import { useEffect, useRef, useContext } from "react"
import Comments from "./comments"
import { WHITE } from "chess.js"
import GameChart from "../gameChart"
import AnalysisActions from "../analysisActions"
import RatingSVG from "@/components/svg/rating"
import { OverallGameComment } from "./overallGameComment"
import { prefersReducedMotion } from "@/utils/motion"
import { findAdjacentKeyMove, getKeyMoveIndices, getOpeningNameFromMoves } from "@/engine/keyMoments"

export const RATING_TEXT_COLORS = {
    forced: "",
    brilliant: "text-highlightBrilliant",
    great: "text-highlightGreat",
    best: "text-highlightBest",
    excellent: "text-highlightExcellent",
    good: "text-highlightGood",
    book: "text-highlightBook",
    inaccuracy: "text-highlightInaccuracy",
    mistake: "text-highlightMistake",
    miss: "text-highlightMiss",
    blunder: "text-highlightBlunder",
}

export function getRating(moveNumber: number, rating: moveRating | undefined, prevRating: moveRating | undefined, nextRating: moveRating | undefined, lastBookMove: number): { rating: moveRating, textClass: string } | undefined {
    if (!rating) return

    if (moveNumber === lastBookMove) return { rating, textClass: RATING_TEXT_COLORS[rating] }

    if (rating === 'best' && prevRating === 'inaccuracy') return { rating, textClass: RATING_TEXT_COLORS[rating] }

    if (rating === 'blunder' || rating === 'mistake' || rating === 'miss' || rating === 'inaccuracy' || rating === 'great' || rating === 'brilliant') return { rating, textClass: RATING_TEXT_COLORS[rating] }

    return
}

export function getLastBookMove(moves: move[]) {
    for (let i = moves.length - 1; i >= 0; i--) {
        if (moves[i].moveRating === 'book') return i
    }

    return -1
}

export default function Moves(props: { activePath: VariationNode[], activeMoves: move[], activeNodeId: string, selectNode: (nodeId: string) => void, overallGameComment: OverallGameComment, container: HTMLElement, setAnimation: (animation: boolean) => void, setForward: (forward: boolean) => void, analyzingMove: boolean }) {
    const { activePath, activeMoves, activeNodeId, selectNode, overallGameComment, container, setAnimation, setForward, analyzingMove } = props

    const analyzeContext = useContext(AnalyzeContext)
    const [pageState] = analyzeContext.pageState
    const [progress] = analyzeContext.progress
    const [game] = analyzeContext.game

    const componentRef = useRef<HTMLDivElement>(null)
    const commentsRef = useRef<HTMLDivElement>(null)
    const moveListRef = useRef<HTMLUListElement>(null)
    const gameChartRef = useRef<HTMLDivElement>(null)

    const showingWholeGame = pageState === 'loading' || activeMoves.length <= 1
    const visibleMoves = showingWholeGame ? game : activeMoves
    const firstMoveBlack = visibleMoves[1]?.color === WHITE
    const selectedIndex = pageState === 'loading' ? 0 : activePath.findIndex(node => node.id === activeNodeId) - 1

    function selectPathIndex(index: number) {
        const node = activePath[index + 1]
        if (!node) return

        setAnimation(true)
        setForward(index > selectedIndex)
        selectNode(node.id)
    }

    function getTurns() {
        const realMoves = visibleMoves.slice(1)

        const turns: [number, string | undefined, string | undefined][] = []
        let i = 0

        if (firstMoveBlack) {
            turns.push([1, undefined, realMoves[0].san ?? ''])
            i += 1
        }

        for (; i < realMoves.length; i += 2) {
            const turn = realMoves.slice(i, i + 2) as [move, move]
            const turnNumber = Math.ceil((i + 2) / 2)

            if (turn[1]) {
                turns.push([turnNumber, turn[0].san ?? '', turn[1].san ?? ''])
            } else {
                turns.push([turnNumber, turn[0].san ?? '', undefined])
            }
        }

        return turns
    }

    function scrollToCurrentMove() {
        if (!moveListRef.current) return

        const moveListRow = moveListRef.current.getElementsByTagName('li')[0]
        if (!moveListRow) return

        const turnHeight = moveListRow.offsetHeight

        const gap = 4

        moveListRef.current.scrollTo({
            behavior: selectedIndex ? (prefersReducedMotion() ? "instant" : "smooth") : "instant",
            top: (turnHeight * Math.floor((selectedIndex - 1) / 2)) + (gap * (Math.floor((selectedIndex - 1) / 2))),
        })
    }

    useEffect(scrollToCurrentMove, [selectedIndex])

    useEffect(scrollToCurrentMove, [])

    function handleMoveClick(number: number) {
        if (pageState === 'loading') return

        if (showingWholeGame) {
            selectNode(`original-${number + 1}`)
            return
        }

        const node = activePath[number + 1]
        if (!node) return

        const numberDiff = selectedIndex - number

        if (numberDiff === 1) {
            setAnimation(true)
            setForward(false)
        } else if (numberDiff === -1) {
            setAnimation(true)
            setForward(true)
        }

        selectNode(node.id)
    }

    const lastBookMove = getLastBookMove(visibleMoves)

    const isBranchPath = activePath.some(node => node.kind !== "original")
    const navigationMoves = isBranchPath && !showingWholeGame ? visibleMoves : game
    const openingName = getOpeningNameFromMoves(visibleMoves)
    const hasKeyMoves = getKeyMoveIndices(navigationMoves).length > 0
    const previousKeyMove = findAdjacentKeyMove(navigationMoves, selectedIndex, -1)
    const nextKeyMove = findAdjacentKeyMove(navigationMoves, selectedIndex, 1)

    function goToMoveIndex(index: number) {
        if (pageState === 'loading') return

        if (showingWholeGame || !isBranchPath) {
            selectNode(`original-${index + 1}`)
            return
        }

        handleMoveClick(index)
    }

    const previousMove = visibleMoves[selectedIndex - 1]
    const move = visibleMoves[selectedIndex]

    return (
        <div ref={componentRef} className="flex min-h-0 flex-1 flex-col items-center gap-2 pb-1">
            <div ref={commentsRef} className="w-[85%] shrink-0 pt-1">
                <Comments aiComment={analyzingMove ? previousMove?.aiComment : move?.aiComment} comment={analyzingMove ? previousMove?.comment : move?.comment} rating={analyzingMove ? previousMove?.moveRating : move?.moveRating} moveSan={analyzingMove ? previousMove?.san :move?.san} evaluation={analyzingMove ? previousMove?.previousStaticEvals?.[0] ?? ["cp", "0"] : move?.previousStaticEvals?.[0] ?? ["cp", "0"]} white={analyzingMove ? previousMove?.color === WHITE : move?.color === WHITE} overallGameComment={overallGameComment} moveNumber={selectedIndex} />
            </div>
            <div className="w-[85%] shrink-0">
                <AnalysisActions />
            </div>
            <div className={`w-full flex shrink-0 flex-col transition-opacity duration-300 ${analyzingMove || pageState === 'loading' ? 'opacity-100' : 'opacity-0'}`}>
                {pageState === 'loading' && (
                    <div className="w-[85%] mx-auto flex justify-end mb-1">
                        <span className="text-xl font-bold text-foregroundGrey uppercase tracking-wider">
                            {Math.round(progress)}%
                        </span>
                    </div>
                )}
                <div className="w-full h-2 bg-backgroundBoxBox overflow-hidden relative rounded-borderRoundness">
                    {pageState === 'loading' ? (
                        <div className="h-full bg-backgroundBoxBoxHighlighted absolute left-0 top-0 rounded-borderRoundness" style={{ width: `${progress}%`, transition: 'width 100ms linear' }} />
                    ) : (
                        <div className="h-full bg-backgroundBoxBoxHighlighted w-1/3 relative rounded-borderRoundness" style={{ animation: 'indeterminateSweep 1.5s infinite linear' }} />
                    )}
                    <style>
                        {`
                        @keyframes indeterminateSweep {
                            0% { left: -33%; }
                            100% { left: 100%; }
                        }
                        `}
                    </style>
                </div>
            </div>
            <div className="w-[85%] shrink-0 flex items-center justify-between gap-2 min-h-[24px]">
                {openingName ? (
                    <div data-opening-name className="min-w-0 truncate text-xs font-bold text-foregroundGrey" title={openingName}>
                        {openingName}
                    </div>
                ) : (
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-foregroundGrey">Moves</span>
                )}
                {hasKeyMoves && (
                    <div className="flex shrink-0 items-center gap-1 text-[11px] text-foregroundGrey">
                        <span className="hidden font-bold uppercase tracking-wider reduceNav:inline">Key moves</span>
                        <button
                            type="button"
                            aria-label="Previous key move"
                            title="Previous key move"
                            disabled={pageState === 'loading' || previousKeyMove === null}
                            onClick={() => { if (previousKeyMove !== null) goToMoveIndex(previousKeyMove) }}
                            className="rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2 py-0.5 outline-none hover:border-borderHighlighted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            ‹ Prev
                        </button>
                        <button
                            type="button"
                            aria-label="Next key move"
                            title="Next key move"
                            disabled={pageState === 'loading' || nextKeyMove === null}
                            onClick={() => { if (nextKeyMove !== null) goToMoveIndex(nextKeyMove) }}
                            className="rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2 py-0.5 outline-none hover:border-borderHighlighted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Next ›
                        </button>
                    </div>
                )}
            </div>
            <ul ref={moveListRef} className="flex-1 gap-y-1 overflow-y-auto overflow-x-hidden w-[85%] select-none flex flex-col min-h-0">
                {getTurns().map((turn, i) => (
                    <li key={i} className={`flex flex-row text-foregroundGrey items-center w-full rounded-borderRoundness px-1 py-0.5 ${i % 2 === 0 ? 'bg-backgroundBoxDarker/50' : 'bg-backgroundBoxHover/25'}`}>
                        <span className="font-bold w-[30px] shrink-0 text-xs tabular-nums">{turn[0]}.</span>
                        <div className="flex flex-row text-[15px] font-bold flex-grow min-w-0">
                            {turn.slice(1).map((move, j) => {
                                if (!move) return <div key={`${i}-${j}`} className="w-1/2" />

                                const currentMoveNumber = (i * 2) + j + (firstMoveBlack ? 0 : 1)

                                const isSelected = selectedIndex === currentMoveNumber

                                const rating = visibleMoves[currentMoveNumber].moveRating

                                const prevRating = visibleMoves[currentMoveNumber - 1]?.moveRating
                                const nextRating = visibleMoves[currentMoveNumber + 1]?.moveRating

                                const shownRating = getRating(currentMoveNumber, rating, prevRating, nextRating, lastBookMove)

                                const fgColorClass = shownRating ? shownRating.textClass : isSelected ? 'text-foregroundHighlighted' : ''

                                return (
                                    <div key={`${i}-${j}`} className="w-1/2 flex flex-row gap-0.5 items-center min-w-0">
                                        <button type="button" disabled={pageState === 'loading'} onClick={() => handleMoveClick(currentMoveNumber)} className="w-[22px] shrink-0 outline-none disabled:opacity-50 disabled:cursor-not-allowed">{shownRating ? <RatingSVG draggable rating={shownRating.rating} size={22} /> : null}</button>
                                        <button type="button" disabled={pageState === 'loading'} onClick={() => handleMoveClick(currentMoveNumber)} className={`rounded-borderRoundness outline-none border-b-2 text-left px-2 py-0.5 w-fit max-w-full truncate transition-colors hover:bg-backgroundBoxHover ${isSelected ? 'bg-backgroundBoxBox border-backgroundBoxBoxHover ring-1 ring-foregroundHighlighted/70' : 'border-transparent'} ${fgColorClass} disabled:opacity-50 disabled:cursor-not-allowed`}>{move}</button>
                                    </div>
                                )
                            })}
                        </div>
                    </li>
                ))}
            </ul>
            <div ref={gameChartRef} className="shrink-0 w-full flex justify-center pb-1">
                <GameChart container={container} moves={visibleMoves} moveNumber={selectedIndex} setMoveNumber={showingWholeGame ? (index => selectNode(`original-${index + 1}`)) : selectPathIndex} setAnimation={setAnimation} setForward={setForward} />
            </div>
        </div>
    )
}
