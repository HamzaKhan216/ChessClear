'use client'

import BoardPreview from './BoardPreview'
import Themes from '@/components/nav/settings/themes'
import Pieces from '@/components/nav/settings/pieces'
import Ratings from '@/components/nav/settings/ratings'
import AISettings from '@/components/nav/settings/aiSettings'
import Moves from '@/components/nav/settings/moves'
import BestMoves from '@/components/nav/settings/bestMoves'
import Image from 'next/image'

function SectionCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={`bg-backgroundBox rounded-lg border border-neutral-800 overflow-hidden ${className}`}>
            {children}
        </div>
    )
}

function SectionHeader({ label, icon }: { label: string; icon?: React.ReactNode }) {
    return (
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-800 bg-backgroundBoxDarker">
            {icon && <span className="text-foregroundGrey">{icon}</span>}
            <span className="text-xs font-bold text-foregroundGrey uppercase tracking-widest">{label}</span>
        </div>
    )
}

export { SectionHeader }

function PreviewCard() {
    return (
        <div className="bg-backgroundBox rounded-lg border border-neutral-800 p-4 flex flex-col items-center gap-3">
            <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Live Preview</span>
            <BoardPreview />
        </div>
    )
}

export default function SettingsPage() {
    return (
        <div className="flex-grow h-full w-full overflow-hidden flex flex-col bg-backgroundBoxDarker">
            {/* Page header */}
            <header className="shrink-0 px-6 pt-6 pb-4 bg-backgroundBoxDarker border-b border-neutral-800">
                <div className="max-w-5xl mx-auto">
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
            </header>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-5xl mx-auto px-3 py-4 flex flex-col vertical:flex-row vertical:gap-6 items-start">

                    {/* ── Main column (preview on mobile + settings) ── */}
                    <div className="flex-1 min-w-0 flex flex-col gap-4">
                        {/* Mobile preview */}
                        <div className="vertical:hidden">
                            <PreviewCard />
                        </div>

                        <SectionCard>
                            <SectionHeader label="Board Theme" icon={
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4v16h16V4zM4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/></svg>
                            }/>
                            <Themes />
                        </SectionCard>

                        <SectionCard>
                            <SectionHeader label="Piece Style" icon={
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>
                            }/>
                            <Pieces />
                        </SectionCard>

                        <SectionCard>
                            <SectionHeader label="Move Ratings" icon={
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>
                            }/>
                            <Ratings />
                        </SectionCard>

                        <AISettings />

                        <SectionCard>
                            <SectionHeader label="Gameplay" icon={
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/><path d="M10 8l6 4-6 4V8z"/></svg>
                            }/>
                            <Moves />
                        </SectionCard>

                        <SectionCard>
                            <SectionHeader label="Best Moves & Arrows" icon={
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                            }/>
                            <BestMoves />
                        </SectionCard>
                    </div>

                    {/* ── Desktop sticky preview ── */}
                    <div className="hidden vertical:block vertical:w-[300px] vertical:shrink-0 vertical:self-start">
                        <div className="vertical:sticky vertical:top-6">
                            <PreviewCard />
                        </div>
                    </div>

                </div>
            </div>
        </div>
    )
}
