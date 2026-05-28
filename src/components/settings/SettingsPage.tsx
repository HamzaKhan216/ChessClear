'use client'

import BoardPreview from './BoardPreview'
import Themes from '@/components/nav/settings/themes'
import Pieces from '@/components/nav/settings/pieces'
import Ratings from '@/components/nav/settings/ratings'
import AISettings from '@/components/nav/settings/aiSettings'
import Moves from '@/components/nav/settings/moves'
import BestMoves from '@/components/nav/settings/bestMoves'
import Image from 'next/image'

function SectionCard({ children }: { children: React.ReactNode }) {
    return (
        <div className="bg-backgroundBox rounded-borderRoundness border border-neutral-800 overflow-hidden">
            {children}
        </div>
    )
}

export default function SettingsPage() {
    return (
        <div className="flex-grow h-full w-full overflow-hidden flex flex-col">
            <header className="shrink-0 px-6 pt-6 pb-2">
                <h1 className="text-4xl font-extrabold flex flex-row items-center gap-4">
                    <Image
                        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/setting.svg`}
                        alt="" width={35} height={35}
                        draggable={false}
                    />
                    Settings
                </h1>
            </header>
            <div className="flex flex-1 overflow-hidden px-6 pb-6 gap-6">
                <div className="flex-1 overflow-y-auto space-y-5 min-w-0">
                    <SectionCard><Themes /></SectionCard>
                    <SectionCard><Pieces /></SectionCard>
                    <SectionCard><Ratings /></SectionCard>
                    <AISettings />
                    <SectionCard><Moves /></SectionCard>
                    <SectionCard><BestMoves /></SectionCard>
                </div>
                <div className="sticky top-6 self-start shrink-0">
                    <div className="bg-backgroundBox rounded-borderRoundness border border-neutral-800 p-5 flex flex-col items-center">
                        <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-wider mb-4">Preview</span>
                        <BoardPreview />
                    </div>
                </div>
            </div>
        </div>
    )
}
