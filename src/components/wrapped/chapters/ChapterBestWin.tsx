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

  useEffect(() => { const t = setTimeout(() => setVisible(true), 100); return () => clearTimeout(t); }, []);

  const date = bestWinDate ? new Date(bestWinDate) : null;
  const hasBestWin = bestWinOpponentRating > 0;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey/80 text-xs font-bold uppercase tracking-[0.2em]">Your Finest Hour</span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
          {hasBestWin ? (
            <>You beat a{' '}
              <span className="gradient-gold-text"><AnimatedNumber target={bestWinOpponentRating} /></span>
              {' '}rated player
            </>
          ) : (
            <>You won <span className="gradient-gold-text"><AnimatedNumber target={wins} /></span> games</>
          )}
        </h1>
      </div>

      {/* Trophy card */}
      {hasBestWin && (
        <div
          className="glass-card-strong rounded-[16px] px-9 py-8 flex flex-col items-center gap-5 max-w-sm mx-auto relative overflow-hidden"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'scale(1)' : 'scale(0.9)',
            transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
            border: '1px solid rgba(212, 168, 67, 0.25)',
          }}
        >
          {/* Trophy glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.12) 0%, transparent 60%)' }}
          />

          {/* Trophy icon */}
          <div className="relative" style={{ animation: 'trophy-wobble 4s ease-in-out infinite' }}>
            <span className="text-6xl">🏆</span>
          </div>

          <div className="flex flex-col items-center gap-1 relative">
            <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Best Win — Opponent Rating</span>
            <span className="text-6xl font-extrabold gradient-gold-text font-mono">
              {bestWinOpponentRating}
            </span>
          </div>

          {date && (
            <span className="text-foregroundGrey/80 text-sm">
              {MONTH_NAMES[date.getUTCMonth()]} {date.getUTCDate()}, {date.getUTCFullYear()}
            </span>
          )}

          {bestWinUrl && (
            <a
              href={bestWinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:text-accent-hover text-sm font-bold transition-colors flex items-center gap-1.5 group mt-1"
            >
              <span>View this game</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </a>
          )}

          {/* Decorative bottom line */}
          <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
        </div>
      )}

      {/* Secondary stats */}
      <div
        className="flex gap-4 flex-wrap justify-center"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'all 0.6s ease 0.3s',
        }}
      >
        <div className="glass-card rounded-[12px] px-5 py-4 flex flex-col items-center min-w-[110px]">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Peak Rating</span>
          <span className="text-2xl font-extrabold gradient-gold-text font-mono">{peakRating}</span>
        </div>
        <div className="glass-card rounded-[12px] px-5 py-4 flex flex-col items-center min-w-[110px]">
          <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Total Wins</span>
          <span className="text-2xl font-extrabold text-winGreen font-mono">{wins.toLocaleString()}</span>
        </div>
      </div>

      {/* Flavor text */}
      <p
        className="text-foregroundGrey/50 text-sm italic max-w-sm"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.6s ease 0.4s',
        }}
      >
        {hasBestWin
          ? `On ${date ? `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}` : 'a special day'}, you pulled off the win of your year.`
          : 'Every game you won was a victory worth celebrating.'}
      </p>
    </div>
  );
}
