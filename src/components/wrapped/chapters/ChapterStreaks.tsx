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
  const [chartVisible, setChartVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 100);
    const t2 = setTimeout(() => setChartVisible(true), 500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const peakDate = peakRatingDate ? new Date(peakRatingDate) : null;
  const validRatings = ratingByMonth.filter((r): r is number => r !== null);
  const maxRating = Math.max(...validRatings, endRating, 1);
  const minRating = Math.min(...validRatings, endRating);
  const range = maxRating - minRating || 1;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey/80 text-xs font-bold uppercase tracking-[0.2em]">Highs & Lows</span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
          Best Streak:{' '}
          <span className="gradient-gold-text"><AnimatedNumber target={longestWinStreak} /> wins</span>
        </h1>
      </div>

      {/* Streak cards */}
      <div
        className="flex gap-4 flex-wrap justify-center"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'scale(1)' : 'scale(0.95)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Win streak */}
        <div className="glass-card rounded-[14px] px-6 py-5 flex flex-col items-center min-w-[120px]">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Best Win Streak</span>
          <span className="text-4xl font-extrabold font-mono text-winGreen mt-1">
            {longestWinStreak}
          </span>
          <span className="text-foregroundGrey/60 text-[11px] mt-0.5">in a row</span>
        </div>

        {/* Loss streak */}
        <div className="glass-card rounded-[14px] px-6 py-5 flex flex-col items-center min-w-[120px]">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Worst Loss Streak</span>
          <span className="text-4xl font-extrabold font-mono text-lossRed mt-1">
            {longestLossStreak}
          </span>
          <span className="text-foregroundGrey/60 text-[11px] mt-0.5">in a row</span>
        </div>

        {/* Peak rating */}
        <div className="glass-card rounded-[14px] px-6 py-5 flex flex-col items-center min-w-[120px] border-accent/20">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Peak Rating</span>
          <span className="text-4xl font-extrabold font-mono gradient-gold-text mt-1">
            {peakRating}
          </span>
          {peakDate && (
            <span className="text-foregroundGrey/60 text-[11px] mt-0.5">
              {MONTH_NAMES[peakDate.getUTCMonth()]} {peakDate.getUTCFullYear()}
            </span>
          )}
        </div>

      </div>

      {/* Rating journey chart */}
      {validRatings.length > 2 && (
        <div
          className="w-full max-w-lg glass-card rounded-[14px] p-5"
          style={{
            opacity: visible ? 1 : 0,
            transition: 'opacity 0.6s ease 0.2s',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-foregroundGrey/80 text-[11px] font-bold uppercase tracking-[0.15em]">Rating Journey</span>
            <span className={`text-sm font-bold ${ratingChange >= 0 ? 'text-winGreen' : 'text-lossRed'}`}>
              {ratingChange >= 0 ? '↑' : '↓'} {Math.abs(ratingChange)}
            </span>
          </div>

          <svg viewBox="0 0 300 100" className="w-full h-24" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ratingChartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D4A843" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#D4A843" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {(() => {
              const points = ratingByMonth
                .map((r, i) => r !== null ? { x: (i / 11) * 300, y: 95 - ((r - minRating) / range) * 75 } : null)
                .filter((p): p is { x: number; y: number } => p !== null);

              if (points.length < 2) return null;

              const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
              const areaD = `${pathD} L ${points[points.length - 1].x} 95 L ${points[0].x} 95 Z`;

              return (
                <>
                  {/* Area fill */}
                  <path
                    d={areaD}
                    fill="url(#ratingChartGrad)"
                    style={{
                      transition: 'all 1.5s ease-out',
                      opacity: chartVisible ? 1 : 0,
                    }}
                  />
                  {/* Line */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#D4A843"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transition: 'all 1.5s ease-out',
                      strokeDasharray: chartVisible ? '1000' : '0',
                      strokeDashoffset: chartVisible ? '0' : '1000',
                    }}
                  />
                  {/* Dots */}
                  {points.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x} cy={p.y} r="3.5"
                      fill="#D4A843"
                      className="transition-all duration-500"
                      style={{
                        opacity: chartVisible ? 1 : 0,
                        transitionDelay: `${i * 60}ms`,
                      }}
                    />
                  ))}
                  {/* Start/end labels */}
                  {chartVisible && (
                    <>
                      <text x={points[0].x - 15} y={points[0].y - 8} fill="#8B949E" fontSize="8" fontFamily="monospace">
                        {startRating}
                      </text>
                      <text x={points[points.length - 1].x + 5} y={points[points.length - 1].y - 8} fill="#8B949E" fontSize="8" fontFamily="monospace">
                        {endRating}
                      </text>
                    </>
                  )}
                </>
              );
            })()}
          </svg>

          <div className="flex justify-between text-foregroundGrey/50 text-[10px] mt-1 font-mono">
            <span>Jan</span>
            <span>Jun</span>
            <span>Dec</span>
          </div>
        </div>
      )}

      {/* Flavor text */}
      <p
        className="text-foregroundGrey/50 text-sm italic max-w-sm"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.6s ease 0.4s',
        }}
      >
        {longestWinStreak >= 10
          ? 'Ten in a row. You were absolutely unstoppable.'
          : longestWinStreak >= 5
            ? 'Five straight wins — someone was on fire.'
            : 'Every streak starts somewhere. Keep climbing.'}
      </p>
    </div>
  );
}
