import { ConfigContext } from "@/context/config";
import { useContext, useEffect, useState } from "react";
import { getModelCatalog, invalidateModelCache, pickBestModel, type AIModel } from "@/engine/models";
import ToggleSwitch from "./ToggleSwitch";

const VISIBLE_MODEL_LIMIT = 5;

function formatContext(tokens?: number): string {
    if (!tokens) return ""
    if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(tokens % 1_000_000 === 0 ? 0 : 1)}M context`
    return `${Math.round(tokens / 1000)}K context`
}

function modelDetail(model: AIModel): string {
    const context = formatContext(model.contextWindow)
    if (model.label === model.id) return context || "Provider default context"
    return context ? `${model.id} · ${context}` : model.id
}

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
        <div className="flex flex-row gap-1 bg-backgroundBoxDarker p-1 rounded-lg border border-border">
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

function ModelRow({
    label,
    sublabel,
    selected,
    onSelect,
}: {
    label: string
    sublabel: string
    selected: boolean
    onSelect: () => void
}) {
    return (
        <button
            type="button"
            role="option"
            aria-selected={selected}
            onClick={onSelect}
            className={`relative w-full flex flex-row items-center gap-3 pl-3.5 pr-3 py-2.5 text-left transition-colors duration-150 cursor-pointer outline-none focus-visible:bg-backgroundBoxBox
                ${selected ? "bg-accent/[0.07]" : "hover:bg-backgroundBoxBox"}`}
        >
            {selected && <span className="absolute left-0 top-0 h-full w-[2px] bg-accent" />}
            <span className="flex flex-col min-w-0 flex-1 gap-px">
                <span className={`text-[13px] font-bold leading-tight truncate transition-colors ${selected ? "text-accent" : "text-foreground"}`}>
                    {label}
                </span>
                <span className="text-[10px] font-mono text-foregroundGrey leading-tight truncate">{sublabel}</span>
            </span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                className={`w-3.5 h-3.5 shrink-0 transition-opacity ${selected ? "opacity-100 text-accent" : "opacity-0"}`}>
                <polyline points="20 6 9 17 4 12" />
            </svg>
        </button>
    )
}

function ModelGroupLabel({ label }: { label: string }) {
    return (
        <div className="px-3 py-1.5 bg-backgroundBoxDarker border-y border-border/60 text-[9px] font-bold uppercase tracking-widest text-foregroundGrey/60">
            {label}
        </div>
    )
}

export default function AISettings() {
    const {
        groqApiKey:    [groqKey,    setGroqKey],
        geminiApiKey:  [geminiKey,  setGeminiKey],
        aiProvider:    [provider,   setProvider],
        aiModel:       [modelChoice, setModelChoice],
        aiMode:        [aiMode,     setAiMode],
        autoAiReview:  [autoReview, setAutoReview],
    } = useContext(ConfigContext);

    const activeKey = (provider === "groq" ? groqKey : geminiKey).trim();
    const selectedModel = modelChoice[provider] || "";

    const [models, setModels] = useState<AIModel[]>([]);
    const [loadingModels, setLoadingModels] = useState(false);
    const [modelError, setModelError] = useState("");
    const [refreshToken, setRefreshToken] = useState(0);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [showAll, setShowAll] = useState(false);

    useEffect(() => {
        if (!activeKey) {
            setModels([]);
            setModelError("");
            setLoadingModels(false);
            return;
        }

        let cancelled = false;
        setLoadingModels(true);
        setModelError("");

        const timer = setTimeout(() => {
            getModelCatalog(provider, activeKey)
                .then(list => {
                    if (cancelled) return;
                    setModels(list);
                })
                .catch(error => {
                    if (cancelled) return;
                    setModels([]);
                    setModelError(error instanceof Error ? error.message : "Could not load models");
                })
                .finally(() => {
                    if (!cancelled) setLoadingModels(false);
                });
        }, 600);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [provider, activeKey, refreshToken]);

    useEffect(() => {
        setPickerOpen(false);
        setShowAll(false);
    }, [provider]);

    const autoModel = pickBestModel(models);
    const selectedIsAvailable = models.some(model => model.id === selectedModel);
    const activeModel = models.find(model => model.id === selectedModel);
    const pickerLabel = selectedModel ? (activeModel?.label ?? selectedModel) : "Auto";
    const pickerSublabel = selectedModel
        ? (activeModel ? modelDetail(activeModel) : "Unavailable for this key")
        : (autoModel?.id ?? "Best free model for your key");
    const freeModels = models.filter(model => model.free);
    const paidModels = models.filter(model => !model.free);
    const visibleFreeModels = showAll ? freeModels : freeModels.slice(0, VISIBLE_MODEL_LIMIT);
    const expanded = showAll || paidModels.some(model => model.id === selectedModel);
    const hiddenFree = freeModels.length - visibleFreeModels.length;
    const hiddenTotal = hiddenFree + paidModels.length;
    const canCollapse = freeModels.length > VISIBLE_MODEL_LIMIT || paidModels.length > 0;

    const chooseModel = (id: string) => {
        setModelChoice(prev => ({ ...prev, [provider]: id }));
        setPickerOpen(false);
    };

    const refreshModels = () => {
        if (!activeKey) return;
        invalidateModelCache(provider);
        setRefreshToken(token => token + 1);
    };

    return (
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
                    className="bg-backgroundBoxDarker text-foreground placeholder:text-foregroundGrey/40 px-3 py-2.5 rounded-lg text-sm outline-none border border-border hover:border-neutral-600 focus:border-accent/60 transition-colors w-full"
                />
            </div>

            {/* Model */}
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-foregroundGrey uppercase tracking-wider">Model</label>
                    <div className="flex flex-row items-center gap-2">
                        {activeKey && models.length > 0 && (
                            <span className="text-[10px] font-bold text-foregroundGrey/50 uppercase tracking-wider">
                                {models.length} available
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={refreshModels}
                            disabled={!activeKey || loadingModels}
                            aria-label="Refresh model list"
                            className="flex items-center justify-center w-6 h-6 rounded-md text-foregroundGrey hover:text-foregroundHighlighted hover:bg-backgroundBoxHover transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`w-3.5 h-3.5 ${loadingModels ? "animate-spin" : ""}`}>
                                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                                <polyline points="21 3 21 9 15 9" />
                            </svg>
                        </button>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setPickerOpen(open => !open)}
                    disabled={!activeKey}
                    aria-expanded={pickerOpen}
                    aria-haspopup="listbox"
                    aria-label="Choose model"
                    className="group w-full flex flex-row items-center gap-3 bg-backgroundBoxDarker border border-border rounded-lg px-3 py-2.5 text-left transition-colors duration-150 outline-none
                        hover:border-neutral-600 focus-visible:border-accent/60
                        disabled:opacity-50 disabled:cursor-default disabled:hover:border-border cursor-pointer"
                >
                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                        <span className={`text-sm font-bold leading-tight truncate transition-colors ${pickerOpen ? "text-accent" : "text-foreground group-hover:text-foregroundHighlighted"}`}>
                            {pickerLabel}
                        </span>
                        <span className="text-[10px] font-mono text-foregroundGrey leading-tight truncate">
                            {pickerSublabel}
                        </span>
                    </div>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${pickerOpen ? "rotate-180 text-accent" : "text-foregroundGrey group-hover:text-foregroundHighlighted"}`}>
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </button>

                {pickerOpen && (
                    <div
                        role="listbox"
                        aria-label="Available models"
                        onKeyDown={(e) => { if (e.key === "Escape") setPickerOpen(false) }}
                        className="rounded-lg border border-border bg-backgroundBoxDarker overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
                    >
                        <ModelRow
                            label="Auto"
                            sublabel={autoModel ? `Best free · ${autoModel.id}` : "No models detected yet"}
                            selected={selectedModel === ""}
                            onSelect={() => chooseModel("")}
                        />

                        {freeModels.length > 0 && (
                            <>
                                <ModelGroupLabel label="Free tier" />
                                {visibleFreeModels.map(model => (
                                    <ModelRow
                                        key={model.id}
                                        label={model.label}
                                        sublabel={modelDetail(model)}
                                        selected={selectedModel === model.id}
                                        onSelect={() => chooseModel(model.id)}
                                    />
                                ))}
                            </>
                        )}

                        {expanded && paidModels.length > 0 && (
                            <>
                                <ModelGroupLabel label="Paid tier" />
                                {paidModels.map(model => (
                                    <ModelRow
                                        key={model.id}
                                        label={model.label}
                                        sublabel={modelDetail(model)}
                                        selected={selectedModel === model.id}
                                        onSelect={() => chooseModel(model.id)}
                                    />
                                ))}
                            </>
                        )}

                        {!expanded && hiddenTotal > 0 && (
                            <button
                                type="button"
                                onClick={() => setShowAll(true)}
                                className="w-full px-3 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-foregroundGrey hover:text-foregroundHighlighted hover:bg-backgroundBoxBox border-t border-border/60 transition-colors cursor-pointer"
                            >
                                {hiddenFree > 0
                                    ? `Show ${hiddenTotal} more`
                                    : `Show ${hiddenTotal} paid model${hiddenTotal === 1 ? "" : "s"}`}
                            </button>
                        )}

                        {expanded && canCollapse && (
                            <button
                                type="button"
                                onClick={() => setShowAll(false)}
                                className="w-full px-3 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-foregroundGrey hover:text-foregroundHighlighted hover:bg-backgroundBoxBox border-t border-border/60 transition-colors cursor-pointer"
                            >
                                Show fewer
                            </button>
                        )}
                    </div>
                )}

                <p className="text-[11px] text-foregroundGrey/70 leading-relaxed">
                    {!activeKey
                        ? "Add your API key to load the models available on your account."
                        : modelError
                        ? modelError
                        : loadingModels
                        ? "Fetching the latest models..."
                        : selectedModel && !selectedIsAvailable
                        ? "That model is no longer offered — switch to Auto to use the strongest free one."
                        : selectedModel
                        ? "Pinned. Newer models will be used only if this one stops working."
                        : autoModel
                        ? `Auto selects ${autoModel.label} — the strongest free model your key can use right now.`
                        : "No usable models were returned for this key."}
                </p>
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
                Your API key is saved in this browser and never sent to our servers. The model list is refreshed automatically every 12 hours.
            </p>
        </div>
    );
}
