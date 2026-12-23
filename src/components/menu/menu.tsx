"use client"

import { useContext, useEffect, useRef, useState } from "react"
import { AnalyzeContext } from "@/context/analyze"

import Lens from "../svg/lens"
import Form from "./analyze/form"
import Loading from "./loading/loading"
import GameButtons from "./analysis/gameButtons"
import Pawn from "../svg/pawn"
import SelectChessComGame from "./analyze/selectChessCom"
import Star from "../svg/star"
import BoardIcon from "../svg/boardIcon"
import Summary from "./analysis/summary/summary"
import Moves from "./analysis/moves/moves"
import AnalysisActions from "./analysis/analysisActions"
import { getStructuredOverallGameComment, OverallGameComment } from "./analysis/moves/overallGameComment"
import SelectLichessOrgGame from "./analyze/selectLichessOrg"
import PlayBots from "./play/playBots"
import BoardMenu from "../boardMenu/boardMenu"


export type platform = "chessCom" | "lichessOrg"

export default function Menu() {

    const [username, setUsername] = useState<{platform: platform, username: string}>({platform: "chessCom", username: ""})

    const [selected, select] = useState(0)

    const [overallGameComment, setOverallGameComment] = useState<OverallGameComment>([])

    const analyzeContext = useContext(AnalyzeContext)

    const [tab, setTab] = analyzeContext.tab
    const [pageState] = analyzeContext.pageState
    const [data, setData] = analyzeContext.data
    const [game, setGame] = analyzeContext.game
    const [players, setPlayers] = analyzeContext.players
    const [result, setResult] = analyzeContext.result
    const [analyzeController] = analyzeContext.analyzeController
    const [analyzingMove] = analyzeContext.analyzingMove
    const setAnimation = analyzeContext.animation[1]
    const setForward = analyzeContext.forward[1]
    const [, setCustomLine] = analyzeContext.customLine
    const [depth, setDepth] = analyzeContext.depth
    const { activePath, activeMoves, activeNodeId, selectNode } = analyzeContext

    const menuRef = useRef<HTMLDivElement>(null)
    const moveTabStateRef = useRef({ pageState, nodeId: activeNodeId })

    useEffect(() => {
        switch (pageState) {
            case 'default':
                if (tab !== 'analyze' && tab !== 'selectGame') setTab('analyze')
                break
            case 'loading':
                // allow users to switch to the moves graph while PGN analysis is in progress
                break
            case 'analyze':
                setTab('summary')
                break
            case 'analyzeCustom':
                setTab('moves')
                break
            case 'playBots':
                if (tab !== 'playBots' && tab !== 'moves' && tab !== 'summary') setTab('playBots')
                break
        }
    }, [pageState])

    useEffect(() => {
        if (pageState !== "default") return
        if (username.username) {
            setTab('selectGame')
        } else {
            setTab('analyze')
        }
    }, [username])

    const { format } = data

    useEffect(() => {
        const previous = moveTabStateRef.current
        moveTabStateRef.current = { pageState, nodeId: activeNodeId }

        if (pageState !== 'analyze' || previous.pageState !== 'analyze') return
        if (previous.nodeId === activeNodeId) return

        setTab('moves')
    }, [activeNodeId, pageState])

    useEffect(() => {
        const playerNames = players.map(player => player.name) as [ string, string ]
        setOverallGameComment(getStructuredOverallGameComment(playerNames, result))
    }, [players, result])

    function stopSelecting() {
        setUsername({platform: 'chessCom', username: ''})
    }

    interface Tab {
        label: string,
        state: typeof tab,
        icon: (className: string) => React.ReactNode,
        show: boolean,
        onClick: () => void
    }

    function resetForNewBot() {
        setGame([])
        setCustomLine({ moveNumber: -1, moves: [], arrows: {} })
        setPlayers([{ name: 'White', elo: '?' }, { name: 'Black', elo: '?' }])
        setResult('')
    }

    const tabs: Tab[] = [
        { label: `Analyze${pageState === 'analyze' || pageState === 'analyzeCustom' ? ' new' : ''} Game`, state: "analyze", icon: (className: string) => <Lens class={className} size={20} />, show: pageState !== 'playBots', onClick: () => { if (pageState === 'analyze' || pageState === 'analyzeCustom') setData({ format: "fen", string: "" }); if (tab === 'selectGame') stopSelecting() } },
        { label: "Play Bots", state: "playBots", icon: (className: string) => <Pawn class={className} size={20} />, show: pageState === 'playBots', onClick: resetForNewBot },
        { label: "Choose Game", state: "selectGame", icon: (className: string) => <Pawn class={className} size={20} />, show: tab === 'selectGame', onClick: () => { } },
        { label: "Summary", state: "summary", icon: (className: string) => <Star class={className} size={20} />, show: pageState === 'analyze' || pageState === 'playBots', onClick: () => { } },
        { label: "Moves", state: 'moves', icon: (className: string) => <BoardIcon class={className} size={20} />, show: pageState === 'analyze' || pageState === 'analyzeCustom' || pageState === 'playBots' || pageState === 'loading', onClick: () => { } }
    ]

    return (
        <div ref={menuRef} className="vertical:h-full w-full max-w-[500px] pb-8 vertical:pb-0 vertical:min-h-0 min-h-[600px] select-text bg-backgroundBox rounded-borderRoundness flex-grow vertical:max-w-[500px] vertical:min-w-[400px] flex flex-col gap-2 overflow-hidden">
            <menu className="flex flex-row relative shrink-0 select-none border-b border-border p-1.5 gap-1">
                {tabs.map((t, i) => {
                    if (!t.show) return

                    const isSelected = tab === t.state
                    return <button role="tab" aria-selected={isSelected} key={i} onClick={() => { setTab(t.state); t.onClick() }} className="segment w-full flex-col gap-1 py-2 text-sm outline-none">{t.icon(isSelected ? "fill-foreground" : "fill-foregroundGrey transition-colors group-hover:fill-foreground")}{t.label}</button>
                })}
            </menu>
            <div className="w-full shrink-0">
                <BoardMenu />
            </div>
            {(pageState === 'analyze' || pageState === 'analyzeCustom') && tab !== 'moves' && (
                <div className="w-[85%] mx-auto shrink-0">
                    <AnalysisActions />
                </div>
            )}
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
                {pageState === 'default' && tab === 'analyze' ? <Form setData={setData} selectGame={(username: string, platform: platform) => { setUsername({platform, username}) }} depth={[depth, setDepth]} selected={[selected, select]} /> : ''}
                {pageState === 'default' && tab === 'selectGame' && username.platform === "chessCom" && username.username ? <SelectChessComGame stopSelecting={stopSelecting} username={username.username} depth={depth} /> : ''}
                {pageState === 'default' && tab === 'selectGame' && username.platform === "lichessOrg" && username.username ? <SelectLichessOrgGame stopSelecting={stopSelecting} username={username.username} depth={depth} /> : ''}

                {pageState === 'loading' && tab === 'analyze' ? <Loading format={format} analyzeController={analyzeController} /> : ''}
                {pageState === 'loading' && tab === 'moves' ? <Moves container={menuRef.current as HTMLElement} activePath={activePath} activeMoves={activeMoves} activeNodeId={activeNodeId} selectNode={selectNode} overallGameComment={overallGameComment} analyzingMove={analyzingMove} setAnimation={setAnimation} setForward={setForward} /> : ''}

                {(pageState === 'analyze' || pageState === 'playBots') && tab === 'summary' ? <Summary setAnimation={setAnimation} setForward={setForward} activePath={activePath} activeMoves={activeMoves} activeNodeId={activeNodeId} players={players} moves={game} container={menuRef.current as HTMLElement} /> : ''}
                {(pageState === 'analyze' || pageState === 'playBots') && tab === 'moves' ? <Moves container={menuRef.current as HTMLElement} activePath={activePath} activeMoves={activeMoves} activeNodeId={activeNodeId} selectNode={selectNode} overallGameComment={overallGameComment} analyzingMove={analyzingMove} setAnimation={setAnimation} setForward={setForward} /> : ''}

                {tab === 'playBots' ? <PlayBots /> : ''}

                {pageState === 'analyzeCustom' && tab === 'moves' ? <Moves container={menuRef.current as HTMLElement} activePath={activePath} activeMoves={activeMoves} activeNodeId={activeNodeId} selectNode={selectNode} overallGameComment={overallGameComment} analyzingMove={analyzingMove} setAnimation={setAnimation} setForward={setForward} /> : ''}
            </div>
            {pageState === 'analyze' || pageState === 'analyzeCustom' || pageState === 'playBots' ? (
                <div className="flex-col gap-1 pb-1 items-center hidden vertical:flex shrink-0">
                    <hr className="border-neutral-600 w-[85%]" />
                    <GameButtons showPlayPause={pageState !== 'playBots'} />
                </div>
            ) : ''}
        </div>
    )
}