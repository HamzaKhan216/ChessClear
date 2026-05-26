'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics, TimeControl } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

const TC_LABELS: Record<TimeControl, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  classical: 'Classical',
  correspondence: 'Correspondence',
  unknown: 'Unknown',
};

const TC_ICONS: Record<TimeControl, string> = {
  bullet: '⚡',
  blitz: '🔥',
  rapid: '🕐',
  classical: '♟️',
  correspondence: '📬',
  unknown: '❓',
};

const TC_DESC: Record<TimeControl, string> = {
  bullet: 'Under 3 minutes. Pure instinct.',
  blitz: '3–10 minutes. Sweet chaos.',
  rapid: '10–30 minutes. You actually think.',
  classical: '30+ minutes. A philosopher.',
  correspondence: 'Days per move. Ultimate patience.',
  unknown: 'Mysterious format.',
};

const TC_BAR_COLORS: Record<string, string> = {
  bullet: '#ee6b55',
  blitz: '#D4A843',
  rapid: '#96bc4b',
  classical: '#5c8bb0',
  correspondence: '#a98866',
  unknown: '#484F58',
};

export default function ChapterTimeControl({ metrics }: Props) {
  const { timeControlBreakdown, favoriteTimeControl, totalGames } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 150); return () => clearTimeout(t); }, []);

  const maxCount = timeControlBreakdown[0]?.count ?? 1;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.2em]">How You Like It</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
          You live in{' '}
          <span className="gradient-gold-text">{TC_ICONS[favoriteTimeControl]} {TC_LABELS[favoriteTimeControl]}</span>
        </h1>
        <p className="text-foregroundGrey/50 text-xs max-w-xs mx-auto">
          {TC_DESC[favoriteTimeControl]}
        </p>
      </div>

      {/* Time control breakdown */}
      <div className="w-full max-w-md flex flex-col gap-4">
        {timeControlBreakdown.slice(0, 5).map((tc, i) => {
          const pct = (tc.count / maxCount) * 100;
          const winPct = tc.count > 0 ? Math.round((tc.wins / tc.count) * 100) : 0;
          const gamePct = Math.round((tc.count / Math.max(totalGames, 1)) * 100);
          const barColor = TC_BAR_COLORS[tc.control] ?? '#484F58';
          const isFav = tc.control === favoriteTimeControl;

          return (
            <div
              key={tc.control}
              className={`glass-card rounded-[10px] p-3 transition-all duration-500 ${isFav ? 'border-accent/30' : ''}`}
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(12px)',
                transition: `all 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${i * 0.08}s`,
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="text-lg">{TC_ICONS[tc.control]}</span>
                <span className="flex-1 text-left font-bold text-sm text-foreground">
                  {TC_LABELS[tc.control]}
                  {isFav && <span className="ml-2 text-[9px] text-accent/60 uppercase tracking-widest">Favorite</span>}
                </span>
                <div className="text-right">
                  <span className="text-foreground font-mono text-sm font-bold">{gamePct}%</span>
                </div>
              </div>

              <div className="h-2 w-full bg-background/30 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: visible ? `${pct}%` : '0%',
                    backgroundColor: barColor,
                    transitionDelay: `${i * 0.08 + 0.3}s`,
                    boxShadow: isFav ? `0 0 8px ${barColor}60` : 'none',
                  }}
                />
              </div>

              <div className="flex justify-between mt-1.5 text-[10px]">
                <span className="text-foregroundGrey/40">{tc.count.toLocaleString()} games</span>
                <span className="text-winGreen font-bold">{winPct}% wins</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
