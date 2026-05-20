'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

function AnimatedNumber({ target, duration = 1800 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return <>{value.toLocaleString()}</>;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ChapterYearNumbers({ metrics }: Props) {
  const { totalGames, wins, draws, losses, year, ratingChange, busiestMonth, winRate } = metrics;
  const winPct = Math.round(winRate * 100);
  const drawPct = Math.round((draws / Math.max(totalGames, 1)) * 100);
  const lossPct = 100 - winPct - drawPct;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Headline */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Your {year} in Chess</span>
        <h1 className="font-display text-5xl vertical:text-7xl font-bold text-foreground leading-tight">
          <AnimatedNumber target={totalGames} /> <span className="text-foregroundHighlighted">games</span>
        </h1>
        <p className="text-foregroundGrey text-lg max-w-xs mx-auto">
          {totalGames > 500
            ? 'You were absolutely obsessed. We love that for you.'
            : totalGames > 200
            ? 'A solid year. Dedication has a name, and it\'s yours.'
            : totalGames > 50
            ? 'Quality over quantity — a respectable year.'
            : 'You started. That\'s more than most people.'}
        </p>
      </div>

      {/* Donut-style result bars */}
      <div className="w-full max-w-sm flex flex-col gap-4">
        {/* Win */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm font-bold">
            <span className="text-winGreen">Wins</span>
            <span className="text-winGreen font-mono">{wins.toLocaleString()} <span className="text-foregroundGrey">({winPct}%)</span></span>
          </div>
          <div className="h-3 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
            <div
              className="h-full bg-winGreen rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${winPct}%` }}
            />
          </div>
        </div>
        {/* Draw */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm font-bold">
            <span className="text-foregroundGrey">Draws</span>
            <span className="text-foregroundGrey font-mono">{draws.toLocaleString()} <span className="opacity-60">({drawPct}%)</span></span>
          </div>
          <div className="h-3 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
            <div
              className="h-full bg-foregroundGrey rounded-full transition-all duration-1000 ease-out delay-150"
              style={{ width: `${drawPct}%` }}
            />
          </div>
        </div>
        {/* Loss */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm font-bold">
            <span className="text-lossRed">Losses</span>
            <span className="text-lossRed font-mono">{losses.toLocaleString()} <span className="text-foregroundGrey">({lossPct}%)</span></span>
          </div>
          <div className="h-3 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
            <div
              className="h-full bg-lossRed rounded-full transition-all duration-1000 ease-out delay-300"
              style={{ width: `${lossPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stat pills */}
      <div className="flex flex-row gap-3 flex-wrap justify-center">
        <div className="flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-5 py-3">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Rating Change</span>
          <span className={`text-2xl font-extrabold font-mono ${ratingChange >= 0 ? 'text-winGreen' : 'text-lossRed'}`}>
            {ratingChange >= 0 ? '+' : ''}{ratingChange}
          </span>
        </div>
        <div className="flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-5 py-3">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Busiest Month</span>
          <span className="text-2xl font-extrabold text-foregroundHighlighted">{MONTH_NAMES[busiestMonth]}</span>
        </div>
      </div>
    </div>
  );
}
