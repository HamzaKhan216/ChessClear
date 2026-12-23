"use client"

import { useContext } from "react"
import { AnalyzeContext } from "@/context/analyze"

export default function PositionInsights() {
    const analyzeContext = useContext(AnalyzeContext)
    const [status] = analyzeContext.positionStatus

    return (
        <div data-position-insights className="mt-2.5 border-t border-black/10 pt-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <circle cx="12" cy="12" r="5" />
                    <circle cx="12" cy="12" r="1" fill="currentColor" />
                </svg>
                <span>Position insights</span>
            </div>
            <p className={`mt-0.5 text-xs leading-snug ${status ? "font-semibold text-neutral-800" : "text-neutral-400"}`}>
                {status || "Select a piece to see the squares it attacks, forks, and pins. Turn on Threats to reveal the opponent's ideas."}
            </p>
        </div>
    )
}
