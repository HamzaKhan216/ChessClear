'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

function AnimatedNumber({ target, duration = 1400 }: { target: number; duration?: number }) {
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
  return <>{value}</>;
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function ChapterBestWin({ metrics }: Props) {
  const { bestWinOpponentRating, bestWinUrl, bestWinDate, peakRating, wins } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const date = bestWinDate ? new Date(bestWinDate) : null;
  const hasBestWin = bestWinOpponentRating > 0;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Your Finest Hour</span>
        <h1 className="font-display text-4xl vertical:text-6xl font-bold text-foreground leading-tight">
          {hasBestWin ? (
            <>You beat a{' '}
              <span className="text-foregroundHighlighted">
                <AnimatedNumber target={bestWinOpponentRating} />
              </span>
              {' '}rated player
            </>
          ) : (
            <>You won <span className="text-foregroundHighlighted"><AnimatedNumber target={wins} /></span> games</>
          )}
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs mx-auto">
          {hasBestWin
            ? `On ${date ? `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}` : 'a special day'}, you pulled off the win of your year. They never saw it coming.`
            : "Every game you won was a victory worth celebrating."}
        </p>
      </div>

      {/* Trophy card */}
      {hasBestWin && (
        <div className={`transition-all duration-700 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
          <div className="relative bg-backgroundBoxBox border border-borderHighlighted rounded-borderExtraRoundness px-10 py-8 flex flex-col items-center gap-3 max-w-xs mx-auto shadow-lg">
            {/* Gold glow */}
            <div className="absolute inset-0 rounded-borderExtraRoundness bg-backgroundBoxBoxHighlighted/5 pointer-events-none" />
            <span className="text-5xl">🏆</span>
            <div className="flex flex-col items-center gap-1">
              <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Best Win — Opponent Rating</span>
              <span className="text-5xl font-extrabold text-foregroundHighlighted font-mono">
                {bestWinOpponentRating}
              </span>
            </div>
            {date && (
              <span className="text-foregroundGrey text-sm">
                {MONTH_NAMES[date.getUTCMonth()]} {date.getUTCDate()}, {date.getUTCFullYear()}
              </span>
            )}
            {bestWinUrl && (
              <a
                href={bestWinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foregroundHighlighted text-sm font-bold hover:underline transition-colors"
              >
                View this game →
              </a>
            )}
          </div>
        </div>
      )}

      {/* Peak rating context */}
      <div className={`flex gap-4 flex-wrap justify-center transition-all duration-700 delay-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-5 py-3">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Peak Rating</span>
          <span className="text-2xl font-extrabold text-foregroundHighlighted font-mono">{peakRating}</span>
        </div>
        <div className="flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-5 py-3">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Total Wins</span>
          <span className="text-2xl font-extrabold text-winGreen font-mono">{wins}</span>
        </div>
      </div>
    </div>
  );
}
