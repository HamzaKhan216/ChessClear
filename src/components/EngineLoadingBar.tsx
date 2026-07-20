'use client';

import { useEnginePreload } from '@/hooks/useEnginePreload';

export default function EngineLoadingBar() {
    const { progress, loading, done } = useEnginePreload();

    if (!loading || done) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-3 px-4 py-2.5 bg-[#0c0f16]/90 backdrop-blur-md border-t border-white/[0.06]">
            <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-mono font-semibold text-accent/80 tracking-wider uppercase shrink-0">
                    Engine
                </span>
                <span className="text-[10px] font-mono text-white/40 tabular-nums shrink-0">
                    {progress}%
                </span>
            </div>
            <div className="flex-1 h-[3px] rounded-full bg-white/[0.06] overflow-hidden">
                <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-[#b5892b] transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
}
