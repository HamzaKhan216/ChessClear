import { ConfigContext } from "@/context/config";
import { useContext } from "react";
import ToggleSwitch from "./ToggleSwitch";

function SegmentControl({
    options,
    value,
    onChange,
}: {
    options: { key: string; label: string }[]
    value: string
    onChange: (key: string) => void
}) {
    return (
        <div className="flex flex-row gap-1 bg-backgroundBoxDarker p-1 rounded-lg border border-neutral-800">
            {options.map(opt => (
                <button
                    key={opt.key}
                    type="button"
                    onClick={() => onChange(opt.key)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all duration-150 ease-out active:scale-95
                        ${value === opt.key
                            ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker shadow-sm"
                            : "text-foregroundGrey hover:text-foreground hover:bg-white/[0.05]"
                        }`}
                >
                    {opt.label}
                </button>
            ))}
        </div>
    )
}

export default function AISettings() {
    const {
        groqApiKey:    [groqKey,    setGroqKey],
        geminiApiKey:  [geminiKey,  setGeminiKey],
        aiProvider:    [provider,   setProvider],
        aiMode:        [aiMode,     setAiMode],
        autoAiReview:  [autoReview, setAutoReview],
    } = useContext(ConfigContext);

    return (
        <div className="bg-backgroundBox rounded-lg border border-neutral-800 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-800 bg-backgroundBoxDarker">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-foregroundGrey">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
                </svg>
                <span className="text-xs font-bold text-foregroundGrey uppercase tracking-widest">AI Coach</span>
            </div>

            <div className="p-4 flex flex-col gap-4">
                {/* Provider */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-foregroundGrey uppercase tracking-wider">Provider</label>
                    <SegmentControl
                        options={[
                            { key: "groq",   label: "Groq" },
                            { key: "gemini", label: "Gemini" },
                        ]}
                        value={provider}
                        onChange={(k) => setProvider(k as "groq" | "gemini")}
                    />
                </div>

                {/* Coaching Mode */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-foregroundGrey uppercase tracking-wider">Coaching Mode</label>
                    <SegmentControl
                        options={[
                            { key: "beginner",  label: "Beginner" },
                            { key: "advanced",  label: "Advanced" },
                        ]}
                        value={aiMode}
                        onChange={(k) => setAiMode(k as "beginner" | "advanced")}
                    />
                </div>

                {/* API Key */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-foregroundGrey uppercase tracking-wider">
                        {provider === "groq" ? "Groq API Key" : "Gemini API Key"}
                    </label>
                    <input
                        type="password"
                        value={provider === "groq" ? groqKey : geminiKey}
                        onChange={(e) => provider === "groq" ? setGroqKey(e.target.value) : setGeminiKey(e.target.value)}
                        placeholder={provider === "groq" ? "gsk_..." : "AIza..."}
                        className="bg-backgroundBoxDarker text-foreground placeholder:text-foregroundGrey/40 px-3 py-2.5 rounded-lg text-sm outline-none border border-neutral-800 focus:border-backgroundBoxBoxHighlighted/60 transition-colors w-full"
                    />
                </div>

                {/* Auto AI Review row */}
                <div className="flex items-center justify-between py-1">
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-bold text-foreground">Auto AI Review</span>
                        <span className="text-[11px] text-foregroundGrey">Automatically analyze after each game</span>
                    </div>
                    <ToggleSwitch enabled={autoReview} onToggle={() => setAutoReview(!autoReview)} id="toggle-auto-review" />
                </div>

                {/* Footnote */}
                <p className="text-[11px] text-foregroundGrey/60 leading-relaxed">
                    Your API key is stored locally in your browser and never sent to our servers.
                </p>
            </div>
        </div>
    );
}
