'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics, TimeControl } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

const TC_LABELS: Record<TimeControl, string> = {
  bullet: '⚡ Bullet',
  blitz: '🔥 Blitz',
  rapid: '🕐 Rapid',
  classical: '♟️ Classical',
  correspondence: '📬 Correspondence',
  unknown: '? Unknown',
};

const TC_DESC: Record<TimeControl, string> = {
  bullet: 'Under 3 minutes. Barely time to think.',
  blitz: '3–10 minutes. Sweet spot of chaos.',
  rapid: '10–30 minutes. You actually think.',
  classical: '30+ minutes. You are a philosopher.',
  correspondence: 'Days per move. Patience is your superpower.',
  unknown: 'Mysterious format.',
};

const TC_COLORS: Partial<Record<TimeControl, string>> = {
  bullet: 'text-highlightMiss',
  blitz: 'text-foregroundHighlighted',
  rapid: 'text-highlightBest',
  classical: 'text-highlightGreat',
  correspondence: 'text-highlightBook',
};

const TC_BAR: Partial<Record<TimeControl, string>> = {
  bullet: 'bg-highlightMiss',
  blitz: 'bg-backgroundBoxBoxHighlighted',
  rapid: 'bg-highlightBest',
  classical: 'bg-highlightGreat',
  correspondence: 'bg-highlightBook',
};

export default function ChapterTimeControl({ metrics }: Props) {
  const { timeControlBreakdown, favoriteTimeControl, totalGames } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, []);

  const maxCount = timeControlBreakdown[0]?.count ?? 1;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">How You Like It</span>
        <h1 className="font-display text-4xl vertical:text-6xl font-bold text-foreground leading-tight">
          You live in{' '}
          <span className={TC_COLORS[favoriteTimeControl] ?? 'text-foregroundHighlighted'}>
            {TC_LABELS[favoriteTimeControl]}
          </span>
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs mx-auto">
          {TC_DESC[favoriteTimeControl]}
        </p>
      </div>

      <div className="w-full max-w-md flex flex-col gap-5">
        {timeControlBreakdown.slice(0, 5).map((tc, i) => {
          const pct = (tc.count / maxCount) * 100;
          const winPct = tc.count > 0 ? Math.round((tc.wins / tc.count) * 100) : 0;
          const gamePct = Math.round((tc.count / Math.max(totalGames, 1)) * 100);
          const barClass = TC_BAR[tc.control] ?? 'bg-foregroundGrey';
          const textClass = TC_COLORS[tc.control] ?? 'text-foregroundGrey';

          return (
            <div
              key={tc.control}
              className={`flex flex-col gap-2 transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className="flex justify-between items-center">
                <span className={`font-bold text-sm ${textClass}`}>{TC_LABELS[tc.control]}</span>
                <div className="flex gap-3 text-xs font-bold">
                  <span className="text-foregroundGrey">{gamePct}% of games</span>
                  <span className="text-winGreen">{winPct}% wins</span>
                </div>
              </div>
              <div className="h-2 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
                <div
                  className={`h-full ${barClass} rounded-full transition-all duration-1000 ease-out`}
                  style={{ width: visible ? `${pct}%` : '0%', transitionDelay: `${i * 100 + 300}ms` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
