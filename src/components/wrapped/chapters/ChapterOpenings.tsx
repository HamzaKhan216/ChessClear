'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

export default function ChapterOpenings({ metrics }: Props) {
  const { topOpenings } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 200);
    return () => clearTimeout(t);
  }, []);

  const top3 = topOpenings.slice(0, 3);
  const maxCount = top3[0]?.count ?? 1;

  const rankColors = ['text-foregroundHighlighted', 'text-foreground', 'text-foregroundGrey'];
  const barColors = ['bg-backgroundBoxBoxHighlighted', 'bg-foreground/60', 'bg-foregroundGrey/40'];

  if (top3.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-foregroundGrey text-lg">Not enough game data for openings.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Your Chess DNA</span>
        <h1 className="font-display text-4xl vertical:text-6xl font-bold text-foreground leading-tight">
          Your Go-To <span className="text-foregroundHighlighted">Openings</span>
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs mx-auto">
          The openings that defined your year. Your opponents definitely prepared for these.
        </p>
      </div>

      <div className="w-full max-w-md flex flex-col gap-6">
        {top3.map((opening, i) => {
          const pct = (opening.count / maxCount) * 100;
          const winPct = Math.round((opening.wins / opening.count) * 100);
          return (
            <div
              key={opening.eco}
              className={`flex flex-col gap-2 transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-8'}`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="flex justify-between items-baseline">
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold ${rankColors[i]}`}>#{i + 1}</span>
                  <span className="text-foreground font-bold text-base truncate max-w-[180px]">{opening.name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-foregroundGrey">
                  <span className="font-mono text-foreground">{opening.count} games</span>
                  <span className="text-winGreen">{winPct}% wins</span>
                </div>
              </div>
              <div className="h-2.5 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
                <div
                  className={`h-full ${barColors[i]} rounded-full transition-all duration-1000 ease-out`}
                  style={{ width: visible ? `${pct}%` : '0%', transitionDelay: `${i * 150 + 300}ms` }}
                />
              </div>
              <div className="flex gap-1 flex-wrap">
                <span className="bg-backgroundBoxBox text-foregroundGrey px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  {opening.eco}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {topOpenings.length > 3 && (
        <p className="text-foregroundGrey text-sm">
          +{topOpenings.length - 3} more openings played this year
        </p>
      )}
    </div>
  );
}
