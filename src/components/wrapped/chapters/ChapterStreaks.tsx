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

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ChapterStreaks({ metrics }: Props) {
  const { longestWinStreak, longestLossStreak, peakRating, peakRatingDate, startRating, endRating, ratingChange, ratingByMonth } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const peakDate = peakRatingDate ? new Date(peakRatingDate) : null;
  const validRatings = ratingByMonth.filter((r): r is number => r !== null);
  const maxRating = Math.max(...validRatings, endRating, 1);
  const minRating = Math.min(...validRatings, endRating);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Highs & Lows</span>
        <h1 className="font-display text-4xl vertical:text-6xl font-bold text-foreground leading-tight">
          Your Longest Streak:{' '}
          <span className="text-winGreen">
            <AnimatedNumber target={longestWinStreak} /> wins
          </span>
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs mx-auto">
          {longestWinStreak >= 10
            ? 'Ten in a row. You were absolutely unstoppable.'
            : longestWinStreak >= 5
            ? 'Five straight wins — someone was on fire.'
            : 'Every streak starts somewhere. Keep climbing.'}
        </p>
      </div>

      {/* Streak cards */}
      <div className="flex gap-4 flex-wrap justify-center">
        <div className={`flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-6 py-4 transition-all duration-700 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Best Win Streak</span>
          <span className="text-4xl font-extrabold text-winGreen font-mono">{longestWinStreak}</span>
          <span className="text-foregroundGrey text-xs">games in a row</span>
        </div>
        <div className={`flex flex-col items-center bg-backgroundBoxBox border border-border rounded-borderExtraRoundness px-6 py-4 transition-all duration-700 delay-100 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Worst Loss Streak</span>
          <span className="text-4xl font-extrabold text-lossRed font-mono">{longestLossStreak}</span>
          <span className="text-foregroundGrey text-xs">games in a row</span>
        </div>
        <div className={`flex flex-col items-center bg-backgroundBoxBox border border-borderHighlighted rounded-borderExtraRoundness px-6 py-4 transition-all duration-700 delay-200 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Peak Rating</span>
          <span className="text-4xl font-extrabold text-foregroundHighlighted font-mono">{peakRating}</span>
          {peakDate && (
            <span className="text-foregroundGrey text-xs">{MONTH_NAMES[peakDate.getUTCMonth()]} {peakDate.getUTCFullYear()}</span>
          )}
        </div>
      </div>

      {/* Mini rating chart */}
      {validRatings.length > 2 && (
        <div className={`w-full max-w-md transition-all duration-700 delay-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Rating Journey</span>
            <span className={`text-xs font-bold ${ratingChange >= 0 ? 'text-winGreen' : 'text-lossRed'}`}>
              {ratingChange >= 0 ? '+' : ''}{ratingChange} this year
            </span>
          </div>
          <svg viewBox="0 0 300 80" className="w-full h-20" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ratingGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D4A843" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#D4A843" stopOpacity="0" />
              </linearGradient>
            </defs>
            {(() => {
              const range = maxRating - minRating || 1;
              const points = ratingByMonth
                .map((r, i) => r !== null ? { x: (i / 11) * 300, y: 80 - ((r - minRating) / range) * 70 } : null)
                .filter((p): p is { x: number; y: number } => p !== null);

              if (points.length < 2) return null;
              const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
              const areaD = `${pathD} L ${points[points.length - 1]!.x} 80 L ${points[0]!.x} 80 Z`;

              return (
                <>
                  <path d={areaD} fill="url(#ratingGrad)" />
                  <path d={pathD} fill="none" stroke="#D4A843" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="3" fill="#D4A843" />
                  ))}
                </>
              );
            })()}
          </svg>
          <div className="flex justify-between text-foregroundGrey text-[10px]">
            <span>{startRating}</span>
            <span>{endRating}</span>
          </div>
        </div>
      )}
    </div>
  );
}
