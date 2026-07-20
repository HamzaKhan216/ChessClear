"use client"

import { useContext, useEffect, useRef, useState } from "react";
import NextMove from "../../svg/nextMove";
import Play from "../../svg/play";
import SkipGame from "../../svg/skipGame";
import Pause from "../../svg/pause";
import { AnalyzeContext } from "@/context/analyze";

export default function GameButtons({ showPlayPause = true }: { showPlayPause?: boolean }) {
    const [playPauseHover, setPlayPauseHover] = useState(false)

    const analyzeContext = useContext(AnalyzeContext)

    const [playing] = analyzeContext.playing
    const [moveNumber] = analyzeContext.moveNumber
    const [pageState] = analyzeContext.pageState
    const gameController = analyzeContext.gameController

    const moveNumberRef = useRef(moveNumber)

    useEffect(() => {
        moveNumberRef.current = moveNumber
    }, [moveNumber])

    const disabled = pageState === 'loading'

    function previousMove() {
        if (disabled) return
        gameController.back()
    }

    function nextMove() {
        if (disabled) return
        gameController.forward()
    }

    function firstMove() {
        if (disabled) return
        gameController.first()
    }

    function lastMove() {
        if (disabled) return
        gameController.last()
    }

    function play() {
        if (disabled) return
        gameController.play()
    }

    function pause() {
        gameController.pause()
    }

    return (
        <div className="w-[85%] rounded-borderRoundness p-3 flex flex-row justify-around items-center">
            <SkipGame click={firstMove} class={`h-[45px] rotate-180 fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            <NextMove click={previousMove} class={`h-[25px] rotate-180 fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            {showPlayPause && (
                <div onMouseEnter={() => setPlayPauseHover(true)} onMouseLeave={() => setPlayPauseHover(false)}>
                    <Play click={play} class={`h-[25px] transition-colors pl-1 ${playPauseHover ? 'fill-foregroundHighlighted' : 'fill-foregroundGrey'} ${playing ? 'hidden' : ''}`} />
                    <Pause click={pause} class={`h-[25px] transition-colors pr-1 ${playPauseHover ? 'fill-foregroundHighlighted' : 'fill-foregroundGrey'} ${!playing ? 'hidden' : ''}`} />
                </div>
            )}
            <NextMove click={nextMove} class={`h-[25px] fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            <SkipGame click={lastMove} class={`h-[45px] fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
        </div>
    )
}