import { capitalizeFirst } from "@/components/menu/analyze/selectChessCom"
import { ConfigContext, defaultUsedRatings, usedRatings } from "@/context/config"
import { useContext, useEffect } from "react"
import { moveRating } from "@/engine/stockfish"
import RatingSVG from "@/components/svg/rating"
import ToggleSwitch from "./ToggleSwitch"

const ratings: moveRating[] = [
    "brilliant",
    "great",
    "best",
    "excellent",
    "good",
    "book",
    "inaccuracy",
    "mistake",
    "miss",
    "blunder",
    "forced",
]

function serializeRatings(usedRatings: usedRatings) {
    const serializedRatings: (0|1)[] = []
    for (const rating of ratings) {
        if (usedRatings[rating as keyof typeof usedRatings]) serializedRatings.push(1)
        else serializedRatings.push(0)
    }
    return serializedRatings.join('')
}

function unserializeRatings(serializedUsedRatings: string) {
    const unserializedRatings: usedRatings = {...defaultUsedRatings}
    const serializedRatings = serializedUsedRatings.split('').map(Number)
    if (serializedRatings.length !== ratings.length) throw new Error('Invalid serialized ratings')

    for (const [i, rating] of ratings.entries()) {
        if (isNaN(serializedRatings[i])) throw new Error('Invalid serialized ratings')
        if (serializedRatings[i]) unserializedRatings[rating as keyof typeof unserializedRatings] = true
        else unserializedRatings[rating as keyof typeof unserializedRatings] = false
    }
    return unserializedRatings
}

export default function Ratings() {
    const configContext = useContext(ConfigContext)

    const [usedRatings, setUsedRatings] = configContext.usedRatings
    const [highlightByRating, setHighlightByRating] = configContext.highlightByRating

    useEffect(() => {
        const serializedUsedRatings = localStorage.getItem('usedRatings')
        if (!serializedUsedRatings) return
        try {
            const r = unserializeRatings(serializedUsedRatings)
            setUsedRatings(r)
        } catch {
            localStorage.setItem('usedRatings', serializeRatings(defaultUsedRatings))
            setUsedRatings(defaultUsedRatings)
        }
    }, [])

    useEffect(() => {
        const stored = localStorage.getItem('highlightByRating')
        if (!stored) return
        const n = Number(stored)
        if (!isNaN(n)) setHighlightByRating(Boolean(n))
        else { localStorage.setItem('highlightByRating', '1'); setHighlightByRating(true) }
    }, [])

    function toggleHighlightByRating() {
        const next = !highlightByRating
        localStorage.setItem('highlightByRating', String(Number(next)))
        setHighlightByRating(next)
    }

    function toggleRating(rating: moveRating) {
        const next = { ...usedRatings, [rating]: !usedRatings[rating as keyof typeof usedRatings] }
        setUsedRatings(next)
        localStorage.setItem('usedRatings', serializeRatings(next))
    }

    return (
        <div className="flex flex-col">
            {/* Global highlight toggle */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-foreground">Highlight by rating</span>
                    <span className="text-[11px] text-foregroundGrey">Color squares based on move quality</span>
                </div>
                <ToggleSwitch enabled={highlightByRating} onToggle={toggleHighlightByRating} />
            </div>

            {/* Rating toggle grid */}
            <div className="grid grid-cols-2 gap-2 p-4">
                {ratings.map((rating) => {
                    const isOn = usedRatings[rating as keyof typeof usedRatings]
                    const color = rating === 'forced' ? 'var(--highlightGood)' : `var(--highlight${capitalizeFirst(rating)})`

                    return (
                            <button
                                key={rating}
                                onClick={() => toggleRating(rating)}
                                type="button"
                                className={`group relative flex items-center gap-2.5 p-2.5 rounded-lg transition-all duration-150 cursor-pointer text-left
                                    ${isOn
                                        ? 'bg-backgroundBoxBox'
                                        : 'bg-backgroundBoxDarker opacity-50 hover:opacity-75'
                                    }`}
                                style={isOn ? { boxShadow: '0 0 0 1px color-mix(in srgb, var(--accent) 50%, transparent)' } : undefined}
                            >
                                <RatingSVG rating={rating} size={28} className="shrink-0 w-7 h-7 flex items-center justify-center" />
                                <div className="flex flex-col gap-0.5 min-w-0">
                                    <span className="text-xs font-bold text-foreground leading-none truncate">
                                        {capitalizeFirst(rating)}
                                    </span>
                                </div>
                                {/* Active color dot */}
                                <div
                                    className="absolute top-2 right-2 w-2 h-2 rounded-full transition-opacity"
                                    style={{ backgroundColor: color, opacity: isOn ? 1 : 0.2 }}
                                />
                            </button>
                    )
                })}
            </div>
        </div>
    )
}