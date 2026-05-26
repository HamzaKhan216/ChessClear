'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

function AnimatedNumber({ target, duration = 2000 }: { target: number; duration?: number }) {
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
  const [visible, setVisible] = useState(false);
  const winPct = Math.round(winRate * 100);
  const drawPct = Math.round((draws / Math.max(totalGames, 1)) * 100);
  const lossPct = 100 - winPct - drawPct;

  useEffect(() => { const t = setTimeout(() => setVisible(true), 200); return () => clearTimeout(t); }, []);

  // SVG donut chart
  const donutSegments = [
    { pct: winPct, color: '#3FB950' },
    { pct: drawPct, color: '#8B949E' },
    { pct: lossPct, color: '#DA3633' },
  ];

  const circumference = 2 * Math.PI * 54;
  let offset = 0;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-6 px-6 py-8 text-center">
      {/* Tag */}
      <div
        className="px-3 py-1 rounded-full glass-card"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span className="text-foregroundGrey/60 text-[10px] font-bold uppercase tracking-[0.2em]">
          {year} in Review
        </span>
      </div>

      {/* Hero number */}
      <div
        className="flex flex-col items-center gap-1"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'scale(1)' : 'scale(0.9)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
        }}
      >
        <h1 className="font-display text-6xl sm:text-8xl font-bold leading-none">
          <span className="gradient-gold-text"><AnimatedNumber target={totalGames} /></span>
        </h1>
        <span className="text-foregroundGrey/50 text-sm font-bold uppercase tracking-[0.2em]">games played</span>
      </div>

      {/* Donut + message row */}
      <div
        className="flex flex-col sm:flex-row items-center gap-6 w-full max-w-sm"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(16px)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.25s',
        }}
      >
        {/* Donut chart */}
        <div className="relative w-28 h-28 shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            {donutSegments.map((seg, i) => {
              const segLen = (seg.pct / 100) * circumference;
              const dash = seg.pct > 0 ? `${segLen} ${circumference - segLen}` : `0 ${circumference}`;
              const segOffset = offset;
              offset += segLen;
              return (
                <circle
                  key={i}
                  cx="60" cy="60" r="54"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="10"
                  strokeDasharray={dash}
                  strokeDashoffset={segOffset}
                  strokeLinecap="round"
                  style={{
                    transition: 'stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)',
                    transitionDelay: `${0.3 + i * 0.15}s`,
                  }}
                />
              );
            })}
            {/* Background ring */}
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-foreground font-bold text-lg font-mono">{winPct}%</span>
          </div>
        </div>

        {/* Win breakdown */}
        <div className="flex flex-col gap-2 w-full">
          {[
            { label: 'Wins', value: wins, pct: winPct, color: 'text-winGreen', barColor: 'bg-winGreen' },
            { label: 'Draws', value: draws, pct: drawPct, color: 'text-foregroundGrey', barColor: 'bg-foregroundGrey/50' },
            { label: 'Losses', value: losses, pct: lossPct, color: 'text-lossRed', barColor: 'bg-lossRed' },
          ].map((item, i) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <div className="flex justify-between text-xs font-bold">
                <span className={item.color}>{item.label}</span>
                <span className="text-foregroundGrey font-mono">{item.value.toLocaleString()} <span className="opacity-50">({item.pct}%)</span></span>
              </div>
              <div className="h-1.5 w-full bg-background/30 rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.barColor} rounded-full transition-all duration-1000 ease-out`}
                  style={{
                    width: visible ? `${item.pct}%` : '0%',
                    transitionDelay: `${0.5 + i * 0.15}s`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stat pills */}
      <div
        className="flex gap-3 flex-wrap justify-center"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.45s',
        }}
      >
        <div className="glass-card rounded-[12px] px-5 py-3 flex flex-col items-center min-w-[120px]">
          <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.15em]">Rating Δ</span>
          <span className={`text-2xl font-extrabold font-mono ${ratingChange >= 0 ? 'text-winGreen' : 'text-lossRed'}`}>
            {ratingChange >= 0 ? '+' : ''}{ratingChange}
          </span>
        </div>
        <div className="glass-card rounded-[12px] px-5 py-3 flex flex-col items-center min-w-[120px]">
          <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.15em]">Busiest Month</span>
          <span className="text-2xl font-extrabold gradient-gold-text">{MONTH_NAMES[busiestMonth]}</span>
        </div>
      </div>

      {/* Flavor text */}
      <p
        className="text-foregroundGrey/40 text-xs max-w-xs italic"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.6s ease 0.6s',
        }}
      >
        {totalGames > 500
          ? 'You were absolutely obsessed. We love that for you.'
          : totalGames > 200
            ? 'A solid year. Dedication has a name, and it\'s yours.'
            : totalGames > 50
              ? 'Quality over quantity — a respectable year.'
              : 'You started. That\'s more than most people.'}
      </p>
    </div>
  );
}
