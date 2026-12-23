"use client"

import { createContext, useCallback, useEffect, useState, Dispatch, SetStateAction, useRef } from 'react'
import type { BgEffect } from '@/lib/themes'
import type { AIProvider } from '@/engine/models'

export type { BgEffect }

export type AIModelChoice = Record<AIProvider, string>

function readStored<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback
    try {
        const raw = localStorage.getItem(key)
        return raw === null ? fallback : JSON.parse(raw) as T
    } catch {
        return fallback
    }
}

function usePersistedSetting<T>(key: string, fallback: T): [T, Dispatch<SetStateAction<T>>] {
    const [value, setValue] = useState<T>(fallback)
    const fallbackRef = useRef(fallback)

    useEffect(() => {
        setValue(readStored(key, fallbackRef.current))
    }, [key])

    const setSetting = useCallback<Dispatch<SetStateAction<T>>>((next) => {
        setValue(prev => {
            const resolved = typeof next === 'function' ? (next as (current: T) => T)(prev) : next
            try {
                localStorage.setItem(key, JSON.stringify(resolved))
            } catch { }
            return resolved
        })
    }, [key])

    return [value, setSetting]
}

export type menu = "settings" | "puzzles" | null

export type PieceTheme = "cburnett" | "merida" | "alpha" | "cardinal"

export interface usedRatings {
    brilliant: boolean,
    great: boolean,
    best: boolean,
    excellent: boolean,
    good: boolean,
    book: boolean,
    inaccuracy: boolean,
    mistake: boolean,
    miss: boolean,
    blunder: boolean,
    forced: boolean,
}

export const defaultUsedRatings: usedRatings = {
    brilliant: true,
    great: true,
    best: true,
    excellent: true,
    good: true,
    book: true,
    inaccuracy: true,
    mistake: true,
    miss: true,
    blunder: true,
    forced: true,
}

export const ConfigContext = createContext<{
    openedMenu: [menu, Dispatch<SetStateAction<menu>>],
    boardTheme: [number, Dispatch<SetStateAction<number>>],
    pieceTheme: [PieceTheme, Dispatch<SetStateAction<PieceTheme>>],
    usedRatings: [usedRatings, Dispatch<SetStateAction<usedRatings>>],
    highlightByRating: [boolean, Dispatch<SetStateAction<boolean>>],
    showArrows: [boolean, Dispatch<SetStateAction<boolean>>],
    arrowAfterMove: [boolean, Dispatch<SetStateAction<boolean>>],
    showLegalMoves: [boolean, Dispatch<SetStateAction<boolean>>],
    showTactics: [boolean, Dispatch<SetStateAction<boolean>>],
    showPins: [boolean, Dispatch<SetStateAction<boolean>>],
    showThreats: [boolean, Dispatch<SetStateAction<boolean>>],
    animateMoves: [boolean, Dispatch<SetStateAction<boolean>>],
    boardSounds: [boolean, Dispatch<SetStateAction<boolean>>],
    groqApiKey: [string, Dispatch<SetStateAction<string>>],
    geminiApiKey: [string, Dispatch<SetStateAction<string>>],
    aiProvider: [AIProvider, Dispatch<SetStateAction<AIProvider>>],
    aiModel: [AIModelChoice, Dispatch<SetStateAction<AIModelChoice>>],
    autoAiReview: [boolean, Dispatch<SetStateAction<boolean>>],
    ttsEnabled: [boolean, Dispatch<SetStateAction<boolean>>],
    ttsSpeaking: [boolean, Dispatch<SetStateAction<boolean>>],
    aiMode: ["beginner" | "advanced", Dispatch<SetStateAction<"beginner" | "advanced">>],

    themeId: [string, Dispatch<SetStateAction<string>>],
    bgEffect: [BgEffect, Dispatch<SetStateAction<BgEffect>>],
    bgEffectIntensity: [number, Dispatch<SetStateAction<number>>],
    bgEffectColor: [string, Dispatch<SetStateAction<string>>],
    bgEffectSize: [number, Dispatch<SetStateAction<number>>],

    boardMenuSettingsRef: React.MutableRefObject<HTMLButtonElement | null>,
}>({
    openedMenu: [null, () => { }],
    boardTheme: [0, () => { }],
    pieceTheme: ["cburnett", () => { }],
    usedRatings: [defaultUsedRatings, () => { }],
    highlightByRating: [true, () => { }],
    showArrows: [true, () => { }],
    arrowAfterMove: [true, () => { }],
    showLegalMoves: [true, () => { }],
    showTactics: [true, () => { }],
    showPins: [true, () => { }],
    showThreats: [false, () => { }],
    animateMoves: [true, () => { }],
    boardSounds: [true, () => { }],
    groqApiKey: ["", () => { }],
    geminiApiKey: ["", () => { }],
    aiProvider: ["groq", () => { }],
    aiModel: [{ groq: "", gemini: "" }, () => { }],
    autoAiReview: [false, () => { }],
    ttsEnabled: [true, () => { }],
    ttsSpeaking: [false, () => { }],
    aiMode: ["advanced", () => { }],

    themeId: ['knight', () => { }],
    bgEffect: ['constellations', () => { }],
    bgEffectIntensity: [0.6, () => { }],
    bgEffectColor: ['', () => { }],
    bgEffectSize: [1, () => { }],

    boardMenuSettingsRef: { current: null },
})

export default function ConfigContextProvider(props: { children: React.ReactNode }) {
    const [openedMenu, setOpenedMenu] = useState<menu>(null)
    const [boardTheme, setBoardTheme] = useState<number>(0)
    const [pieceTheme, setPieceTheme] = useState<PieceTheme>("cburnett")
    const [usedRatings, setUsedRatings] = useState<usedRatings>(defaultUsedRatings)
    const [highlightByRating, setHighlightByRating] = useState<boolean>(true)
    const [showArrows, setShowArrows] = useState<boolean>(true)
    const [arrowAfterMove, setArrowAfterMove] = useState<boolean>(true)
    const [showLegalMoves, setShowLegalMoves] = useState<boolean>(true)
    const [showTactics, setShowTacticsState] = useState<boolean>(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('showTactics') !== '0'
        return true
    })
    const [showPins, setShowPinsState] = useState<boolean>(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('showPins') !== '0'
        return true
    })
    const setShowTactics = useCallback<Dispatch<SetStateAction<boolean>>>((next) => {
        setShowTacticsState(prev => {
            const resolved = typeof next === 'function' ? (next as (current: boolean) => boolean)(prev) : next
            try { localStorage.setItem('showTactics', String(Number(resolved))) } catch { }
            return resolved
        })
    }, [])
    const setShowPins = useCallback<Dispatch<SetStateAction<boolean>>>((next) => {
        setShowPinsState(prev => {
            const resolved = typeof next === 'function' ? (next as (current: boolean) => boolean)(prev) : next
            try { localStorage.setItem('showPins', String(Number(resolved))) } catch { }
            return resolved
        })
    }, [])
    const [showThreats, setShowThreatsState] = useState<boolean>(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('showThreats') === '1'
        return false
    })
    const setShowThreats = useCallback<Dispatch<SetStateAction<boolean>>>((next) => {
        setShowThreatsState(prev => {
            const resolved = typeof next === 'function' ? (next as (current: boolean) => boolean)(prev) : next
            try { localStorage.setItem('showThreats', String(Number(resolved))) } catch { }
            return resolved
        })
    }, [])
    const [animateMoves, setAnimateMoves] = useState<boolean>(true)
    const [boardSounds, setBoardSounds] = useState<boolean>(true)
    const [groqApiKey, setGroqApiKey] = usePersistedSetting<string>("chessclear-groq-api-key", "")
    const [geminiApiKey, setGeminiApiKey] = usePersistedSetting<string>("chessclear-gemini-api-key", "")
    const [aiProvider, setAiProvider] = usePersistedSetting<AIProvider>("chessclear-ai-provider", "groq")
    const [aiModel, setAiModel] = usePersistedSetting<AIModelChoice>("chessclear-ai-model", { groq: "", gemini: "" })
    const [autoAiReview, setAutoAiReview] = useState<boolean>(false)
    const [ttsEnabled, setTtsEnabled] = useState<boolean>(true)
    const [ttsSpeaking, setTtsSpeaking] = useState<boolean>(false)
    const [aiMode, setAiMode] = useState<"beginner" | "advanced">("advanced")

    const [themeId, setThemeId] = useState<string>(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('chessclear-theme-id') || 'knight'
        return 'knight'
    })
    const [bgEffect, setBgEffect] = useState<BgEffect>(() => {
        if (typeof window !== 'undefined') return (localStorage.getItem('chessclear-bg-effect') as BgEffect) || 'constellations'
        return 'constellations'
    })
    const [bgEffectIntensity, setBgEffectIntensity] = useState<number>(() => {
        if (typeof window !== 'undefined') { const v = parseFloat(localStorage.getItem('chessclear-bg-intensity') || ''); return isNaN(v) ? 0.6 : v }
        return 0.6
    })
    const [bgEffectColor, setBgEffectColor] = useState<string>(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('chessclear-bg-color') || ''
        return ''
    })
    const [bgEffectSize, setBgEffectSize] = useState<number>(() => {
        if (typeof window !== 'undefined') { const v = parseFloat(localStorage.getItem('chessclear-bg-size') || ''); return isNaN(v) ? 1 : v }
        return 1
    })

    const boardMenuSettingsRef = useRef<HTMLButtonElement>(null)

    return (
        <ConfigContext.Provider value={{ boardTheme: [boardTheme, setBoardTheme], pieceTheme: [pieceTheme, setPieceTheme], openedMenu: [openedMenu, setOpenedMenu], usedRatings: [usedRatings, setUsedRatings], highlightByRating: [highlightByRating, setHighlightByRating], showArrows: [showArrows, setShowArrows], arrowAfterMove: [arrowAfterMove, setArrowAfterMove], showLegalMoves: [showLegalMoves, setShowLegalMoves], showTactics: [showTactics, setShowTactics], showPins: [showPins, setShowPins], showThreats: [showThreats, setShowThreats], animateMoves: [animateMoves, setAnimateMoves], boardSounds: [boardSounds, setBoardSounds], groqApiKey: [groqApiKey, setGroqApiKey], geminiApiKey: [geminiApiKey, setGeminiApiKey], aiProvider: [aiProvider, setAiProvider], aiModel: [aiModel, setAiModel], autoAiReview: [autoAiReview, setAutoAiReview], ttsEnabled: [ttsEnabled, setTtsEnabled], ttsSpeaking: [ttsSpeaking, setTtsSpeaking], aiMode: [aiMode, setAiMode], themeId: [themeId, setThemeId], bgEffect: [bgEffect, setBgEffect], bgEffectIntensity: [bgEffectIntensity, setBgEffectIntensity], bgEffectColor: [bgEffectColor, setBgEffectColor], bgEffectSize: [bgEffectSize, setBgEffectSize], boardMenuSettingsRef: boardMenuSettingsRef }}>
            {props.children}
        </ConfigContext.Provider>
    )
}