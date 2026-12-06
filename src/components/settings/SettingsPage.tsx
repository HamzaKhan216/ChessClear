'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import BoardPreview from './BoardPreview'
import Themes from '@/components/nav/settings/themes'
import Pieces from '@/components/nav/settings/pieces'
import Ratings from '@/components/nav/settings/ratings'
import AISettings from '@/components/nav/settings/aiSettings'
import Moves from '@/components/nav/settings/moves'
import BestMoves from '@/components/nav/settings/bestMoves'
import ThemeSettings from '@/components/nav/settings/ThemeSettings'
import { prefersReducedMotion } from '@/utils/motion'

export function scrollSettingsToSection(container: HTMLElement, el: HTMLElement) {
    const delta = el.getBoundingClientRect().top - container.getBoundingClientRect().top
    container.scrollTo({ top: container.scrollTop + delta - 16, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

function BoardIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
        </svg>
    )
}

function PlayIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <circle cx="12" cy="12" r="9" />
            <path d="M10.2 8.6l5.3 3.4-5.3 3.4z" />
        </svg>
    )
}

function AnalysisIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <path d="M4 19V11M10 19V5M16 19v-5M22 19H2" />
        </svg>
    )
}

function AppearanceIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
    )
}

function CoachIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
            <path d="M12 3l1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" />
            <path d="M18 16l.9 2.1 2.1.9-2.1.9L18 22l-.9-2.1-2.1-.9 2.1-.9z" />
        </svg>
    )
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
    return (
        <div className="px-4 pt-4 flex flex-col gap-0.5">
            <span className="text-[11px] font-bold text-foregroundGrey uppercase tracking-wider">{label}</span>
            {hint && <span className="text-[11px] text-foregroundGrey/60 leading-snug">{hint}</span>}
        </div>
    )
}

function BoardBody() {
    return (
        <div className="grid grid-cols-1 vertical:grid-cols-2 vertical:divide-x divide-border">
            <div className="min-w-0">
                <FieldLabel label="Board colours" hint="Seven built-in palettes" />
                <Themes />
            </div>
            <div className="min-w-0 border-t vertical:border-t-0 border-border">
                <FieldLabel label="Piece set" hint="Used everywhere the board appears" />
                <Pieces />
            </div>
        </div>
    )
}

function AnalysisBody() {
    return (
        <div>
            <Ratings />
            <div className="mx-4 border-t border-border" />
            <FieldLabel label="Engine arrows" hint="What the analysis panel draws on the board" />
            <BestMoves />
        </div>
    )
}

const SECTIONS = [
    {
        id: 'board',
        label: 'Board',
        blurb: 'The colours of the squares and the look of the pieces.',
        icon: <BoardIcon />,
        content: <BoardBody />,
    },
    {
        id: 'play',
        label: 'Play',
        blurb: 'Feedback you get while moving pieces on the board.',
        icon: <PlayIcon />,
        content: <Moves />,
    },
    {
        id: 'analysis',
        label: 'Analysis',
        blurb: 'Move ratings, square highlights and engine arrows.',
        icon: <AnalysisIcon />,
        content: <AnalysisBody />,
    },
    {
        id: 'appearance',
        label: 'Appearance',
        blurb: 'The site theme, custom themes and animated backgrounds.',
        icon: <AppearanceIcon />,
        content: <ThemeSettings />,
    },
    {
        id: 'ai',
        label: 'AI Coach',
        blurb: 'Connect a model so it can explain your games in plain language.',
        icon: <CoachIcon />,
        content: <AISettings />,
    },
]

type SectionId = (typeof SECTIONS)[number]['id']

function activeFromPosition(container: HTMLElement, refs: Partial<Record<SectionId, HTMLElement | null>>): SectionId {
    const scrollable = container.scrollHeight - container.clientHeight > 4
    if (scrollable && container.scrollTop + container.clientHeight >= container.scrollHeight - 4) {
        return SECTIONS[SECTIONS.length - 1].id
    }
    const containerTop = container.getBoundingClientRect().top
    let current: SectionId = SECTIONS[0].id
    for (const section of SECTIONS) {
        const el = refs[section.id]
        if (!el) continue
        if (el.getBoundingClientRect().top - containerTop <= 120) current = section.id
    }
    return current
}

const SETTING_INDEX: { label: string; hint: string; section: SectionId }[] = [
    { label: 'Board colours', hint: "Knight's Court, Green, Brown, Gray, Red, Purple, Orange", section: 'board' },
    { label: 'Piece set', hint: 'Cburnett, Merida, Alpha, Cardinal', section: 'board' },
    { label: 'Show legal moves', hint: 'Highlight available squares when picking a piece', section: 'play' },
    { label: 'Animate moves', hint: 'Smoothly slide pieces across the board', section: 'play' },
    { label: 'Board sounds', hint: 'Play audio cues for moves and captures', section: 'play' },
    { label: 'Highlight by rating', hint: 'Colour squares based on move quality', section: 'analysis' },
    { label: 'Move ratings', hint: 'Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder, Forced', section: 'analysis' },
    { label: 'Show best move arrows', hint: 'Display engine suggestions as arrows on the board', section: 'analysis' },
    { label: 'Arrow after move', hint: 'Show the best move arrow after you play', section: 'analysis' },
    { label: 'Appearance theme', hint: "Knight's Court, Odyssey, Midnight, Light, Paper, Cyberpunk, Retrowave, Forest, Ocean, Umber, Copper, Terminal", section: 'appearance' },
    { label: 'Custom themes', hint: 'Create, import or export a theme of your own', section: 'appearance' },
    { label: 'Background effect', hint: 'Stars, embers, sparkles, grid, rain, flow, petals, dots', section: 'appearance' },
    { label: 'Background intensity and size', hint: 'How strong and how large the background effect is', section: 'appearance' },
    { label: 'AI provider', hint: 'Groq or Gemini', section: 'ai' },
    { label: 'API key', hint: 'Stored in this browser and never sent to our servers', section: 'ai' },
    { label: 'Model', hint: 'Auto picks the strongest free model your key can use', section: 'ai' },
    { label: 'Coaching mode', hint: 'Beginner or Advanced explanations', section: 'ai' },
    { label: 'Auto AI Review', hint: 'Analyze automatically after each game', section: 'ai' },
]

export default function SettingsPage() {
    const [query, setQuery] = useState('')
    const [active, setActive] = useState<SectionId>(SECTIONS[0].id)
    const scrollRef = useRef<HTMLDivElement>(null)
    const sectionRefs = useRef<Partial<Record<SectionId, HTMLElement | null>>>({})
    const navigatingRef = useRef(false)
    const settleRef = useRef<number | null>(null)
    const navTokenRef = useRef(0)
    const [navRequest, setNavRequest] = useState<{ id: SectionId; token: number } | null>(null)

    const searching = query.trim().length > 0

    const results = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return []
        return SETTING_INDEX.filter(item => `${item.label} ${item.hint}`.toLowerCase().includes(q))
    }, [query])

    const settle = useCallback((delay: number) => {
        if (settleRef.current) window.clearTimeout(settleRef.current)
        settleRef.current = window.setTimeout(() => {
            settleRef.current = null
            navigatingRef.current = false
            const container = scrollRef.current
            if (container) setActive(activeFromPosition(container, sectionRefs.current))
        }, delay)
    }, [])

    useEffect(() => {
        const container = scrollRef.current
        if (!container) return

        const onScroll = () => {
            if (query.trim()) return
            if (navigatingRef.current) {
                settle(140)
                return
            }
            setActive(activeFromPosition(container, sectionRefs.current))
        }

        onScroll()
        container.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        return () => {
            if (settleRef.current) window.clearTimeout(settleRef.current)
            container.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
        }
    }, [query, settle])

    useEffect(() => {
        if (!navRequest) return
        const container = scrollRef.current
        const el = sectionRefs.current[navRequest.id]
        if (!container || !el) return

        scrollSettingsToSection(container, el)
    }, [navRequest])

    const navigate = (id: SectionId) => {
        navigatingRef.current = true
        settle(300)
        setQuery('')
        setActive(id)
        navTokenRef.current += 1
        setNavRequest({ id, token: navTokenRef.current })
    }

    return (
        <div className="flex-grow h-full w-full overflow-hidden flex flex-col">
            <header className="shrink-0 px-6 pt-6 pb-4 border-b border-border">
                <div className="max-w-6xl mx-auto flex flex-col navTop:flex-row navTop:items-end navTop:justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-extrabold flex flex-row items-center gap-3 text-foreground">
                            <Image
                                src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/images/setting.svg`}
                                alt="" width={26} height={26}
                                draggable={false}
                            />
                            Settings
                        </h1>
                        <p className="text-xs text-foregroundGrey mt-1">Customize your experience</p>
                    </div>

                    <div className="relative w-full navTop:w-64 shrink-0">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                            className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foregroundGrey pointer-events-none">
                            <circle cx="11" cy="11" r="7" />
                            <path d="M20 20l-3.5-3.5" />
                        </svg>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Escape') setQuery('') }}
                            placeholder="Search settings"
                            aria-label="Search settings"
                            className="w-full bg-backgroundBoxDarker text-foreground placeholder:text-foregroundGrey/40 pl-9 pr-8 py-2 rounded-lg text-sm outline-none border border-border hover:border-neutral-600 focus:border-accent/60 transition-colors"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Clear search"
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded text-foregroundGrey hover:text-foregroundHighlighted hover:bg-backgroundBoxHover transition-colors cursor-pointer"
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-3 h-3">
                                    <path d="M6 6l12 12M18 6L6 18" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto">
                <div className="max-w-6xl mx-auto px-3 py-4 flex flex-col vertical:flex-row vertical:gap-6 vertical:items-start">

                    <aside className="w-full vertical:w-[264px] vertical:shrink-0 vertical:sticky vertical:top-4 flex flex-col gap-3">
                        <div className="hidden vertical:block">
                            <PreviewCard />
                        </div>

                        <nav aria-label="Settings sections" className="hidden vertical:flex flex-col gap-0.5 p-1 card-lg">
                            {SECTIONS.map(section => {
                                const isActive = !searching && active === section.id
                                return (
                                    <button
                                        key={section.id}
                                        type="button"
                                        onClick={() => navigate(section.id)}
                                        aria-current={isActive ? 'true' : undefined}
                                        className={`group relative w-full flex flex-row items-center gap-2.5 pl-3 pr-2.5 py-2 rounded-md text-left transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-accent/60
                                            ${isActive
                                                ? 'bg-accent/[0.07] text-accent'
                                                : 'text-foregroundGrey hover:bg-backgroundBoxBox hover:text-foreground'
                                            }`}
                                    >
                                        {isActive && (
                                            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2px] rounded-full bg-accent" />
                                        )}
                                        <span className="shrink-0">{section.icon}</span>
                                        <span className="text-[13px] font-bold truncate">{section.label}</span>
                                    </button>
                                )
                            })}
                        </nav>

                        <p className="hidden vertical:block px-2 text-[10px] text-foregroundGrey/50 leading-relaxed">
                            Every change saves to this browser automatically.
                        </p>
                    </aside>

                    <div className="w-full flex-1 min-w-0 flex flex-col gap-4">
                        <div className="vertical:hidden">
                            <PreviewCard compact />
                        </div>

                        <div className="vertical:hidden flex flex-row gap-1.5 overflow-x-auto pb-1">
                            {SECTIONS.map(section => {
                                const isActive = !searching && active === section.id
                                return (
                                    <button
                                        key={section.id}
                                        type="button"
                                        onClick={() => navigate(section.id)}
                                        className={`shrink-0 flex flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors cursor-pointer
                                            ${isActive
                                                ? 'border-accent text-accent bg-accent/[0.07]'
                                                : 'border-border text-foregroundGrey bg-backgroundBoxDarker'
                                            }`}
                                    >
                                        {section.icon}
                                        {section.label}
                                    </button>
                                )
                            })}
                        </div>

                        {searching ? (
                            results.length > 0 ? (
                                <div className="flex flex-col gap-2">
                                    <p className="px-1 text-[11px] text-foregroundGrey">
                                        {results.length} {results.length === 1 ? 'setting' : 'settings'} matching
                                        <span className="text-foreground"> “{query.trim()}”</span>
                                    </p>
                                    <div className="card-lg overflow-hidden divide-y divide-border">
                                        {results.map(item => {
                                            const section = SECTIONS.find(s => s.id === item.section)
                                            return (
                                                <button
                                                    key={`${item.section}-${item.label}`}
                                                    type="button"
                                                    onClick={() => navigate(item.section)}
                                                    className="group w-full flex flex-row items-center gap-3 px-4 py-3 text-left transition-colors duration-150 cursor-pointer hover:bg-backgroundBoxBox outline-none focus-visible:bg-backgroundBoxBox"
                                                >
                                                    <span className="shrink-0 text-foregroundGrey group-hover:text-accent transition-colors">
                                                        {section?.icon}
                                                    </span>
                                                    <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                                                        <span className="text-[13px] font-bold text-foreground leading-tight">
                                                            {highlight(item.label, query)}
                                                        </span>
                                                        <span className="text-[11px] text-foregroundGrey leading-tight truncate">
                                                            {highlight(item.hint, query)}
                                                        </span>
                                                    </span>
                                                    <span className="shrink-0 flex flex-row items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-foregroundGrey group-hover:text-accent transition-colors">
                                                        {section?.label}
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                                                            <polyline points="9 18 15 12 9 6" />
                                                        </svg>
                                                    </span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            ) : (
                                <div className="card-lg px-6 py-12 flex flex-col items-center text-center gap-2">
                                    <span className="text-sm font-bold text-foreground">No settings match “{query.trim()}”</span>
                                    <span className="text-xs text-foregroundGrey max-w-xs leading-relaxed">
                                        Try “sound”, “theme”, “arrow”, “rating” or “model”.
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQuery('')}
                                        className="mt-2 text-xs font-bold text-accent hover:underline cursor-pointer"
                                    >
                                        Clear search
                                    </button>
                                </div>
                            )
                        ) : (
                            SECTIONS.map(section => (
                                <section
                                    key={section.id}
                                    id={`settings-${section.id}`}
                                    ref={(el) => { sectionRefs.current[section.id] = el }}
                                    className="flex flex-col gap-2.5"
                                >
                                    <div className="flex flex-col gap-0.5 px-1">
                                        <div className="flex flex-row items-center gap-2 text-foreground">
                                            <span className="text-foregroundGrey">{section.icon}</span>
                                            <h2 className="text-[13px] font-extrabold leading-tight">{section.label}</h2>
                                        </div>
                                        <p className="text-[11px] text-foregroundGrey leading-snug">{section.blurb}</p>
                                    </div>

                                    <div className="card-lg overflow-hidden">
                                        {section.content}
                                    </div>
                                </section>
                            ))
                        )}
                    </div>

                </div>
            </div>
        </div>
    )
}

function highlight(text: string, query: string) {
    const q = query.trim()
    if (!q) return text
    const idx = text.toLowerCase().indexOf(q.toLowerCase())
    if (idx === -1) return text
    return (
        <>
            {text.slice(0, idx)}
            <span className="text-accent">{text.slice(idx, idx + q.length)}</span>
            {text.slice(idx + q.length)}
        </>
    )
}

function PreviewCard({ compact = false }: { compact?: boolean }) {
    return (
        <div className={`card-lg flex flex-col gap-3 ${compact ? 'items-start px-4 py-3' : 'items-center p-4'}`}>
            <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Live Preview</span>
            <BoardPreview compact={compact} />
        </div>
    )
}
