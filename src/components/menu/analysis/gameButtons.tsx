"use client"

import { useContext, useState } from "react";
import NextMove from "../../svg/nextMove";
import Play from "../../svg/play";
import SkipGame from "../../svg/skipGame";
import Pause from "../../svg/pause";
import { AnalyzeContext } from "@/context/analyze";

const BUTTON_CLASS = "flex items-center justify-center p-1 rounded-borderRoundness disabled:opacity-50 disabled:cursor-not-allowed"

export default function GameButtons({ showPlayPause = true }: { showPlayPause?: boolean }) {
    const [playPauseHover, setPlayPauseHover] = useState(false)

    const analyzeContext = useContext(AnalyzeContext)

    const [playing] = analyzeContext.playing
    const [pageState] = analyzeContext.pageState
    const gameController = analyzeContext.gameController

    const disabled = pageState === 'loading'

    function run(action: () => void) {
        if (disabled) return
        action()
    }

    return (
        <div className="w-[85%] rounded-borderRoundness p-3 flex flex-row justify-around items-center">
            <button type="button" aria-label="First move" className={BUTTON_CLASS} disabled={disabled} onClick={() => run(gameController.first)}>
                <SkipGame class={`h-[45px] rotate-180 fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            </button>
            <button type="button" aria-label="Previous move" className={BUTTON_CLASS} disabled={disabled} onClick={() => run(gameController.back)}>
                <NextMove class={`h-[25px] rotate-180 fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            </button>
            {showPlayPause && (
                <button
                    type="button"
                    aria-label={playing ? "Pause" : "Play"}
                    className={BUTTON_CLASS}
                    disabled={disabled}
                    onMouseEnter={() => setPlayPauseHover(true)}
                    onMouseLeave={() => setPlayPauseHover(false)}
                    onClick={() => run(playing ? gameController.pause : gameController.play)}
                >
                    {playing
                        ? <Pause class={`h-[25px] transition-colors pr-1 ${playPauseHover ? 'fill-foregroundHighlighted' : 'fill-foregroundGrey'}`} />
                        : <Play class={`h-[25px] transition-colors pl-1 ${playPauseHover ? 'fill-foregroundHighlighted' : 'fill-foregroundGrey'}`} />}
                </button>
            )}
            <button type="button" aria-label="Next move" className={BUTTON_CLASS} disabled={disabled} onClick={() => run(gameController.forward)}>
                <NextMove class={`h-[25px] fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            </button>
            <button type="button" aria-label="Last move" className={BUTTON_CLASS} disabled={disabled} onClick={() => run(gameController.last)}>
                <SkipGame class={`h-[45px] fill-foregroundGrey transition-colors ${disabled ? '' : 'hover:fill-foregroundHighlighted'}`} />
            </button>
        </div>
    )
}
