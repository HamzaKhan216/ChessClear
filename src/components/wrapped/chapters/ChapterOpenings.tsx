'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

const RANK_ICONS = ['🥇', '🥈', '🥉'];

export default function ChapterOpenings({ metrics }: Props) {
  const { topOpenings } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 200); return () => clearTimeout(t); }, []);

  const top3 = topOpenings.slice(0, 3);
  const maxCount = top3[0]?.count ?? 1;

  if (top3.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-foregroundGrey text-lg">Not enough game data for openings.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.2em]">Your Chess DNA</span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
          Your Go-To <span className="gradient-gold-text">Openings</span>
        </h1>
        <p className="text-foregroundGrey/50 text-xs max-w-xs mx-auto">
          The openings that defined your year.
        </p>
      </div>

      {/* Opening bars */}
      <div className="w-full max-w-md flex flex-col gap-5">
        {top3.map((opening, i) => {
          const pct = (opening.count / maxCount) * 100;
          const winPct = Math.round((opening.wins / opening.count) * 100);
          return (
            <div
              key={opening.eco}
              className="glass-card rounded-[12px] p-4 flex flex-col gap-2"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateX(0)' : 'translateX(-20px)',
                transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                transitionDelay: `${i * 0.15}s`,
              }}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{RANK_ICONS[i]}</span>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-baseline gap-2">
                    <span className="text-foreground font-bold text-sm truncate">{opening.name}</span>
                    <span className="text-foregroundGrey/40 text-[10px] font-mono shrink-0">{opening.eco}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-foreground font-mono text-sm font-bold">{opening.count}</span>
                  <span className="text-foregroundGrey/40 text-[10px] ml-1">games</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full bg-background/30 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
                  style={{
                    width: visible ? `${pct}%` : '0%',
                    transitionDelay: `${i * 0.15 + 0.3}s`,
                    background: i === 0
                      ? 'linear-gradient(90deg, #D4A843, #E8C060)'
                      : i === 1
                        ? 'linear-gradient(90deg, #8B949E, #B0B8C1)'
                        : 'linear-gradient(90deg, #484F58, #6B7280)',
                  }}
                >
                  {i === 0 && (
                    <div className="absolute inset-0" style={{
                      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                      backgroundSize: '200% 100%',
                      animation: 'shimmer-sweep 2s linear infinite',
                    }} />
                  )}
                </div>
              </div>

              {/* Win rate */}
              <div className="flex justify-between text-xs">
                <span className="text-winGreen font-bold">{winPct}% win rate</span>
                <span className="text-foregroundGrey/40">{opening.wins}W / {opening.draws}D / {opening.losses}L</span>
              </div>
            </div>
          );
        })}
      </div>

      {topOpenings.length > 3 && (
        <p className="text-foregroundGrey/40 text-xs">
          +{topOpenings.length - 3} more openings played this year
        </p>
      )}
    </div>
  );
}
