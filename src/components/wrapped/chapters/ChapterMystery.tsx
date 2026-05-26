'use client';

import React, { useState, useEffect } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

export default function ChapterMystery({ metrics }: Props) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [visible, setVisible] = useState(false);
  const [burstParticles, setBurstParticles] = useState<{ id: string; x: string; delay: string }[]>([]);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 100); return () => clearTimeout(t); }, []);

  const stats = [
    { title: 'Favorite Opening', value: metrics.topOpenings[0]?.name || 'Unknown', icon: '♟', id: 'opening' },
    { title: 'Time Control', value: metrics.favoriteTimeControl.toUpperCase(), icon: '⏱', id: 'tc' },
    { title: 'Highest Rated Win', value: `${metrics.bestWinOpponentRating} rating`, icon: '🏆', id: 'win' },
    { title: 'Win Rate', value: `${Math.round(metrics.winRate * 100)}%`, icon: '📊', id: 'winrate' },
  ];

  const extraStats = [
    { title: 'Total Time Played', value: `${Math.round(metrics.totalTimeSeconds / 3600)}h ${Math.round((metrics.totalTimeSeconds % 3600) / 60)}m`, icon: '⏳', id: 'time' },
    { title: 'Avg. Daily Games', value: `${Math.round(metrics.totalGames / 365)}`, icon: '📅', id: 'daily' },
  ];

  const allStats = metrics.totalTimeSeconds > 0 ? [...stats, ...extraStats] : stats;

  const toggleReveal = (id: string) => {
    setRevealed(prev => ({ ...prev, [id]: true }));
    // Generate burst particles
    const particles = Array.from({ length: 6 }, (_, i) => ({
      id: `${id}-${i}`,
      x: `${-20 + Math.random() * 40}px`,
      delay: `${Math.random() * 0.3}s`,
    }));
    setBurstParticles(prev => [...prev, ...particles]);
    setTimeout(() => setBurstParticles([]), 1000);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-6 px-6 py-8 text-center">
      {/* Header */}
      <div
        className="flex flex-col gap-1"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.2em]">Final Reveal</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold">
          <span className="gradient-gold-text">Mystery</span> Feature
        </h1>
        <p className="text-foregroundGrey/50 text-xs max-w-xs mx-auto">
          Tap a card to reveal your hidden stat.
        </p>
      </div>

      {/* Stat cards grid */}
      <div
        className="grid grid-cols-2 gap-3 w-full max-w-sm"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(16px)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
        }}
      >
        {allStats.map((stat, i) => (
          <button
            key={stat.id}
            onClick={(e) => {
              e.stopPropagation();
              toggleReveal(stat.id);
            }}
            className={`relative h-28 rounded-[14px] flex flex-col items-center justify-center p-4 transition-all duration-500 overflow-hidden ${
              revealed[stat.id]
                ? 'glass-card-strong border-accent/30'
                : 'glass-card hover:border-accent/20 hover:scale-[1.02] active:scale-[0.97]'
            }`}
            style={{
              transitionDelay: `${i * 0.06}s`,
            }}
          >
            {/* Burst particles on reveal */}
            {revealed[stat.id] && burstParticles
              .filter(p => p.id.startsWith(stat.id))
              .map(p => (
                <div
                  key={p.id}
                  className="absolute w-1 h-1 rounded-full bg-accent/60 pointer-events-none"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: `translate(${p.x}, ${p.x})`,
                    animation: `particle-drift 0.6s ease-out ${p.delay} forwards`,
                  }}
                />
              ))
            }

            {revealed[stat.id] ? (
              <div className="flex flex-col items-center gap-1.5 animate-scale-in">
                <span className="text-lg">{stat.icon}</span>
                <span className="text-foreground font-bold text-sm">{stat.value}</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="text-foregroundGrey/30 text-2xl">?</span>
                <span className="text-foregroundGrey/40 text-[9px] font-bold uppercase tracking-[0.15em]">{stat.title}</span>
              </div>
            )}

            {/* Corner accent */}
            {!revealed[stat.id] && (
              <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-accent/30 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {/* All revealed text */}
      {Object.keys(revealed).length === allStats.length && (
        <div
          className="animate-scale-in"
          style={{ animationDelay: '0.3s' }}
        >
          <p className="text-accent/60 text-[10px] font-bold uppercase tracking-[0.2em]">
            ✨ All stats revealed! That&apos;s a wrap. ✨
          </p>
        </div>
      )}
    </div>
  );
}
