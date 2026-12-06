"use client"

import { useEffect } from "react"
import { prefersReducedMotion } from "@/utils/motion"

export default function MobileScrollToButtons({ targetId = "mobile-game-buttons" }: { targetId?: string }) {
    useEffect(() => {
        const mql = window.matchMedia("(max-width: 516px)")
        if (!mql.matches) return

        const timer = setTimeout(() => {
            document.getElementById(targetId)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" })
        }, 300)

        return () => clearTimeout(timer)
    }, [targetId])

    return null
}
