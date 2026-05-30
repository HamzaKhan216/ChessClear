interface ToggleSwitchProps {
    enabled: boolean
    onToggle: () => void
    id?: string
}

export default function ToggleSwitch({ enabled, onToggle, id }: ToggleSwitchProps) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={onToggle}
            className={`relative shrink-0 inline-flex items-center w-11 h-6 rounded-full border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50
                ${enabled
                    ? 'bg-accent border-accent shadow-[0_0_8px_rgba(212,168,67,0.3)]'
                    : 'bg-neutral-800 border-neutral-700 hover:border-neutral-600'
                }`}
        >
            <span
                className={`absolute top-[3px] w-[18px] h-[18px] rounded-full bg-white shadow-sm transition-all duration-200
                    ${enabled ? 'left-[22px]' : 'left-[3px]'}`}
            />
        </button>
    )
}
