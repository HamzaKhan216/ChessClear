'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

const HOUR_LABELS = ['12a','1a','2a','3a','4a','5a','6a','7a','8a','9a','10a','11a',
  '12p','1p','2p','3p','4p','5p','6p','7p','8p','9p','10p','11p'];

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function ChapterNightOwl({ metrics }: Props) {
  const { nightOwlIndex, gamesByHour, gamesByMonth, busiestHour, busiestMonth } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 100); return () => clearTimeout(t); }, []);

  const nightPct = Math.round(nightOwlIndex * 100);
  const isNightOwl = nightOwlIndex > 0.25;
  const maxHour = Math.max(...gamesByHour, 1);
  const maxMonth = Math.max(...gamesByMonth, 1);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey/80 text-xs font-bold uppercase tracking-[0.2em]">When You Play</span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
          {isNightOwl ? (
            <><span className="gradient-gold-text">Night Owl</span> 🦉</>
          ) : (
            <>Peak at <span className="gradient-gold-text">{HOUR_LABELS[busiestHour]}</span></>
          )}
        </h1>
      </div>

      {/* Night owl gauge */}
      <div
        className="glass-card rounded-[14px] px-7 py-5 flex items-center gap-5"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(10px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Circular gauge */}
        <div className="relative w-20 h-20 shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.5"
              fill="none"
              stroke="#D4A843"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${nightPct} ${100 - nightPct}`}
              strokeDashoffset="25"
              style={{ transition: 'stroke-dasharray 1.5s ease 0.3s' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-foreground font-bold text-sm font-mono">{nightPct}%</span>
          </div>
        </div>
        <div className="text-left">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em] block">Night Owl Index</span>
          <span className="text-foreground text-sm">
            {nightPct}% of games played midnight–5am
          </span>
        </div>
      </div>

      {/* Hour heatmap */}
      <div
        className="w-full max-w-md"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.7s ease 0.15s',
        }}
      >
        <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em] block mb-2 text-left">
          Games by Hour
        </span>
        <div className="flex items-end gap-[1px] h-24 w-full">
          {gamesByHour.map((count, h) => {
            const heightPct = maxHour > 0 ? (count / maxHour) * 100 : 0;
            const isNight = h >= 0 && h < 5;
            const isBusiest = h === busiestHour;

            // Opacity gradient: darker at night
            const opacity = isBusiest ? 1 : isNight ? 0.5 + (count / maxHour) * 0.3 : 0.2 + (count / maxHour) * 0.4;

            return (
              <div key={h} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                <div
                  className="w-full rounded-sm transition-all duration-700 ease-out"
                  style={{
                    height: visible ? `${heightPct}%` : '0%',
                    backgroundColor: isBusiest ? '#D4A843' : isNight ? '#5c8bb0' : '#484F58',
                    opacity,
                    transitionDelay: `${h * 15}ms`,
                  }}
                />
                <div className="absolute bottom-full mb-1 hidden group-hover:block bg-background/90 border border-border/50 rounded px-1.5 py-0.5 text-[11px] text-foreground font-mono whitespace-nowrap z-10 backdrop-blur-sm">
                  {HOUR_LABELS[h]}: {count}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-foregroundGrey/50 text-[9px] mt-1 font-mono">
          <span>12a</span>
          <span>6a</span>
          <span>12p</span>
          <span>6p</span>
          <span>11p</span>
        </div>
      </div>

      {/* Month chart */}
      <div
        className="w-full max-w-md"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.7s ease 0.3s',
        }}
      >
        <div className="flex justify-between items-center mb-2">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Monthly Activity</span>
          <span className="text-accent/60 text-[11px] font-bold">{MONTH_NAMES[busiestMonth]} was your busiest</span>
        </div>
        <div className="flex items-end gap-[2px] h-16 w-full">
          {gamesByMonth.map((count, m) => {
            const heightPct = maxMonth > 0 ? (count / maxMonth) * 100 : 0;
            const isBusiest = m === busiestMonth;
            return (
              <div key={m} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                <div
                  className="w-full rounded-sm transition-all duration-700 ease-out"
                  style={{
                    height: visible ? `${heightPct}%` : '0%',
                    backgroundColor: isBusiest ? '#D4A843' : '#484F58',
                    opacity: isBusiest ? 1 : 0.25,
                    transitionDelay: `${m * 25 + 400}ms`,
                  }}
                />
                <div className="absolute -top-5 hidden group-hover:block text-[10px] text-foregroundGrey font-mono whitespace-nowrap">
                  {count}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-foregroundGrey/40 text-[8px] mt-1 font-mono">
          {MONTH_NAMES.map(m => <span key={m}>{m[0]}</span>)}
        </div>
      </div>
    </div>
  );
}
