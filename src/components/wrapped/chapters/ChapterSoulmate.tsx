'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

interface SoulmateDetails {
  name: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  emoji: string;
}

export default function ChapterSoulmate({ metrics }: Props) {
  const [mounted, setMounted] = useState(false);
  const [showAlignment, setShowAlignment] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    const t1 = setTimeout(() => setVisible(true), 100);
    const t2 = setTimeout(() => setShowAlignment(true), 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const { totalGames, winRate, draws, longestWinStreak, nightOwlIndex, favoriteTimeControl, topOpenings } = metrics;

  const getSoulmate = (): SoulmateDetails => {
    const hasGambits = topOpenings.some(o => o.name.toLowerCase().includes('gambit'));
    const drawPct = draws / Math.max(totalGames, 1);

    if (favoriteTimeControl === 'bullet') {
      return {
        name: 'Hikaru Nakamura',
        title: 'The Blitz & Bullet Speedster',
        tagline: 'You literally do not care.',
        description: 'Your brain operates on instinct and raw pattern recognition.',
        image: '/images/personas/hikaru.png',
        emoji: '⚡',
      };
    }
    if (hasGambits || winRate > 0.62) {
      return {
        name: 'Mikhail Tal',
        title: 'The Magician from Riga',
        tagline: 'You take them into a deep forest...',
        description: 'You trade dry positional play for gorgeous tactical chaos.',
        image: '/images/personas/tal.png',
        emoji: '🔥',
      };
    }
    if (longestWinStreak >= 9) {
      return {
        name: 'Garry Kasparov',
        title: 'The Attacking Legend',
        tagline: 'Uncompromising energy.',
        description: 'You play with fierce intensity and massive offensive force.',
        image: '/images/personas/kasparov.png',
        emoji: '🦁',
      };
    }
    if (drawPct > 0.28) {
      return {
        name: 'Anatoly Karpov',
        title: 'The Python of Chess',
        tagline: 'Squeeze until they pop.',
        description: 'You slowly constrict your opponents, taking away their active squares.',
        image: '/images/personas/karpov.png',
        emoji: '🐍',
      };
    }
    if (nightOwlIndex > 0.35) {
      return {
        name: 'Magnus Carlsen',
        title: 'The Late-Night GOAT',
        tagline: 'Unbeatable endgame grinding.',
        description: 'Whether it is a 3 AM Titled Tuesday blitz or a 7-hour endgame squeeze, you never let go.',
        image: '/images/personas/magnus.png',
        emoji: '🐐',
      };
    }
    return {
      name: 'Bobby Fischer',
      title: 'The Lone Warrior',
      tagline: 'Fighting to the absolute end.',
      description: 'You believe in objective truth on the board. No half-measures.',
      image: '/images/personas/fischer.png',
      emoji: '👑',
    };
  };

  const getAlignment = (): { name: string; desc: string; badgeBorder: string; badgeText: string; badgeBg: string } => {
    const drawPct = draws / Math.max(totalGames, 1);
    const hasGambits = topOpenings.some(o => o.name.toLowerCase().includes('gambit'));

    if (favoriteTimeControl === 'bullet' && hasGambits) {
      return { name: 'Chaotic Attacking', desc: 'You reject safety and seek sheer double-edged violence.', badgeBorder: 'border-lossRed/30', badgeText: 'text-lossRed', badgeBg: 'bg-lossRed/10' };
    }
    if (drawPct > 0.25 && (favoriteTimeControl === 'rapid' || favoriteTimeControl === 'classical')) {
      return { name: 'Lawful Defensive', desc: 'You love rigid structures and risk-free endgame squeezes.', badgeBorder: 'border-winGreen/30', badgeText: 'text-winGreen', badgeBg: 'bg-winGreen/10' };
    }
    if (nightOwlIndex > 0.35) {
      return { name: 'Chaotic Night-Owl', desc: 'You scheme under the cover of night.', badgeBorder: 'border-highlightGreat/30', badgeText: 'text-highlightGreat', badgeBg: 'bg-highlightGreat/10' };
    }
    if (hasGambits) {
      return { name: 'Neutral Attacking', desc: 'A tactical daredevil. You happily trade material for attacking storms.', badgeBorder: 'border-warning/30', badgeText: 'text-warning', badgeBg: 'bg-warning/10' };
    }
    if (winRate > 0.55) {
      return { name: 'Lawful Tactical', desc: 'A highly disciplined attacker with precise calculation.', badgeBorder: 'border-accent/30', badgeText: 'text-accent', badgeBg: 'bg-accent/10' };
    }
    return { name: 'True Neutral', desc: 'Balanced, flexible, and completely unpredictable.', badgeBorder: 'border-foregroundGrey/30', badgeText: 'text-foregroundGrey', badgeBg: 'bg-backgroundBox' };
  };

  if (!mounted) return null;

  const soulmate = getSoulmate();
  const alignment = getAlignment();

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
        <span className="text-accent/60 text-[9px] font-bold uppercase tracking-[0.2em] animate-pulse">
          ✨ Mystery Feature unlocked ✨
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold">
          Secret <span className="gradient-gold-text">Soulmate</span>
        </h1>
        <p className="text-foregroundGrey/50 text-xs max-w-xs mx-auto">
          We crossed your tactical fingerprints with chess history.
        </p>
      </div>

      {/* Cards */}
      <div
        className="flex flex-col sm:flex-row gap-4 w-full max-w-lg items-stretch justify-center"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(16px)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
        }}
      >
        {/* GM Soulmate */}
        <div className="flex-1 glass-card rounded-[14px] p-5 flex flex-col gap-4 items-center relative overflow-hidden group hover:border-accent/30 transition-all duration-300">
          <div className="absolute inset-0 bg-gradient-to-b from-accent/[0.02] to-transparent pointer-events-none" />

          {/* Portrait */}
          <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-accent/30 bg-black/20 flex items-center justify-center">
            <img
              src={soulmate.image}
              alt={soulmate.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fb = e.currentTarget.parentElement?.querySelector('.soulmate-fallback');
                if (fb) (fb as HTMLSpanElement).style.display = 'flex';
              }}
            />
            <span className="soulmate-fallback text-4xl hidden drop-shadow-lg">{soulmate.emoji}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-foregroundGrey/40 text-[9px] font-bold uppercase tracking-[0.15em]">Your Soulmate</span>
            <h3 className="font-display text-lg font-bold text-foreground">{soulmate.name}</h3>
            <span className="text-accent/80 text-[10px] font-bold">{soulmate.title}</span>
          </div>

          <p className="text-foregroundGrey/60 text-[11px] leading-relaxed max-w-[200px]">
            &ldquo;{soulmate.tagline}&rdquo;
          </p>
        </div>

        {/* Alignment */}
        <div
          className={`flex-1 glass-card rounded-[14px] p-5 flex flex-col gap-4 items-center justify-center transition-all duration-700 ${
            showAlignment ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
          } hover:border-accent/30`}
        >
          <div className="flex flex-col gap-2 items-center">
            <span className="text-foregroundGrey/40 text-[9px] font-bold uppercase tracking-[0.15em]">Alignment</span>

            <div className={`px-3 py-1 rounded-full border text-[10px] font-extrabold tracking-widest uppercase font-mono ${alignment.badgeBorder} ${alignment.badgeText} ${alignment.badgeBg}`}>
              {alignment.name}
            </div>
          </div>

          {/* Alignment grid */}
          <div className="grid grid-cols-3 gap-1 w-28 h-28 relative">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[1px] h-full bg-border/30" />
              <div className="h-[1px] w-full bg-border/30" />
            </div>
            {Array.from({ length: 9 }).map((_, idx) => {
              const isSelected =
                (idx === 0 && alignment.name.includes('Chaotic Attacking')) ||
                (idx === 8 && alignment.name.includes('Lawful Defensive')) ||
                (idx === 6 && alignment.name.includes('Chaotic Night-Owl')) ||
                (idx === 3 && alignment.name.includes('Neutral')) ||
                (idx === 5 && alignment.name.includes('Lawful Tactical')) ||
                (idx === 4 && alignment.name.includes('True Neutral'));

              return (
                <div
                  key={idx}
                  className={`rounded-sm transition-all duration-500 ${
                    isSelected
                      ? 'bg-accent shadow-[0_0_8px_rgba(212,168,67,0.4)] scale-110 z-10'
                      : 'bg-background/20'
                  }`}
                />
              );
            })}
          </div>

          <p className="text-foregroundGrey/50 text-[10px] leading-relaxed max-w-[180px]">
            {alignment.desc}
          </p>
        </div>
      </div>
    </div>
  );
}
