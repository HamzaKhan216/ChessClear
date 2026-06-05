'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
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
        image: '/images/gm_pictures/hikaru_nakamura.png',
        emoji: '⚡',
      };
    }
    if (hasGambits || winRate > 0.62) {
      return {
        name: 'Mikhail Tal',
        title: 'The Magician from Riga',
        tagline: 'You take them into a deep forest...',
        description: 'You trade dry positional play for gorgeous tactical chaos.',
        image: '/images/gm_pictures/mikhail_tal.png',
        emoji: '🔥',
      };
    }
    if (longestWinStreak >= 9) {
      return {
        name: 'Garry Kasparov',
        title: 'The Attacking Legend',
        tagline: 'Uncompromising energy.',
        description: 'You play with fierce intensity and massive offensive force.',
        image: '/images/gm_pictures/garry_kasparov.png',
        emoji: '🦁',
      };
    }
    if (drawPct > 0.28) {
      return {
        name: 'Anatoly Karpov',
        title: 'The Python of Chess',
        tagline: 'Squeeze until they pop.',
        description: 'You slowly constrict your opponents, taking away their active squares.',
        image: '/images/gm_pictures/vishy_anand.png',
        emoji: '🐍',
      };
    }
    if (nightOwlIndex > 0.35) {
      return {
        name: 'Magnus Carlsen',
        title: 'The Late-Night GOAT',
        tagline: 'Unbeatable endgame grinding.',
        description: 'Whether it is a 3 AM Titled Tuesday blitz or a 7-hour endgame squeeze, you never let go.',
        image: '/images/gm_pictures/magnus_carlsen.png',
        emoji: '🐐',
      };
    }
    return {
      name: 'Bobby Fischer',
      title: 'The Lone Warrior',
      tagline: 'Fighting to the absolute end.',
      description: 'You believe in objective truth on the board. No half-measures.',
      image: '/images/gm_pictures/bobby_fischer.png',
      emoji: '👑',
    };
  };

  const getAlignment = (): { name: string; desc: string; badgeBorder: string; badgeText: string; badgeBg: string; gridIndex: number } => {
    const drawPct = draws / Math.max(totalGames, 1);
    const hasGambits = topOpenings.some(o => o.name.toLowerCase().includes('gambit'));

    if (favoriteTimeControl === 'bullet' && hasGambits) {
      return { 
        name: 'Chaotic Attacking', 
        desc: 'You reject safety and seek sheer double-edged violence.', 
        badgeBorder: 'border-lossRed/30', 
        badgeText: 'text-lossRed', 
        badgeBg: 'bg-lossRed/10',
        gridIndex: 0 
      };
    }
    if (drawPct > 0.25 && (favoriteTimeControl === 'rapid' || favoriteTimeControl === 'classical')) {
      return { 
        name: 'Lawful Defensive', 
        desc: 'You love rigid structures and risk-free endgame squeezes.', 
        badgeBorder: 'border-winGreen/30', 
        badgeText: 'text-winGreen', 
        badgeBg: 'bg-winGreen/10',
        gridIndex: 8 
      };
    }
    if (nightOwlIndex > 0.35) {
      return { 
        name: 'Chaotic Night-Owl', 
        desc: 'You scheme under the cover of night.', 
        badgeBorder: 'border-highlightGreat/30', 
        badgeText: 'text-highlightGreat', 
        badgeBg: 'bg-highlightGreat/10',
        gridIndex: 6 
      };
    }
    if (hasGambits) {
      return { 
        name: 'Neutral Attacking', 
        desc: 'A tactical daredevil. You happily trade material for attacking storms.', 
        badgeBorder: 'border-warning/30', 
        badgeText: 'text-warning', 
        badgeBg: 'bg-warning/10',
        gridIndex: 1 
      };
    }
    if (winRate > 0.55) {
      return { 
        name: 'Lawful Tactical', 
        desc: 'A highly disciplined attacker with precise calculation.', 
        badgeBorder: 'border-accent/30', 
        badgeText: 'text-accent', 
        badgeBg: 'bg-accent/10',
        gridIndex: 5 
      };
    }
    return { 
      name: 'True Neutral', 
      desc: 'Balanced, flexible, and completely unpredictable.', 
      badgeBorder: 'border-foregroundGrey/30', 
      badgeText: 'text-foregroundGrey', 
      badgeBg: 'bg-backgroundBox',
      gridIndex: 4 
    };
  };

  if (!mounted) return null;

  const soulmate = getSoulmate();
  const alignment = getAlignment();

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      {/* Header */}
      <div
        className="flex flex-col gap-2"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span className="text-accent/60 text-[11px] font-bold uppercase tracking-[0.2em] animate-pulse">
          ✨ Mystery Feature unlocked ✨
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold">
          Secret <span className="gradient-gold-text">Soulmate</span>
        </h1>
        <p className="text-foregroundGrey/80 text-sm max-w-sm mx-auto">
          We crossed your tactical fingerprints with chess history.
        </p>
      </div>

      {/* Cards */}
      <div
        className="flex flex-col sm:flex-row gap-5 w-full max-w-xl items-stretch justify-center"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(16px)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
        }}
      >
        {/* GM Soulmate */}
        <div className="flex-1 glass-card rounded-[16px] p-6 flex flex-col gap-5 items-center relative overflow-hidden group hover:border-accent/30 transition-all duration-300">
          <div className="absolute inset-0 bg-gradient-to-b from-accent/[0.02] to-transparent pointer-events-none" />

          {/* Portrait */}
          <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-accent/30 bg-black/20 flex items-center justify-center">
            <Image
              src={soulmate.image}
              alt={soulmate.name}
              fill
              sizes="96px"
              className="object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fb = e.currentTarget.parentElement?.querySelector('.soulmate-fallback');
                if (fb) (fb as HTMLSpanElement).style.display = 'flex';
              }}
            />
            <span className="soulmate-fallback text-5xl hidden drop-shadow-lg">{soulmate.emoji}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Your Soulmate</span>
            <h3 className="font-display text-xl font-bold text-foreground">{soulmate.name}</h3>
            <span className="text-accent/80 text-xs font-bold">{soulmate.title}</span>
          </div>

          <p className="text-foregroundGrey/80 text-sm leading-relaxed max-w-[220px]">
            &ldquo;{soulmate.tagline}&rdquo;
          </p>
        </div>

        {/* Alignment */}
        <div
          className={`flex-1 glass-card rounded-[16px] p-6 flex flex-col gap-5 items-center justify-center transition-all duration-700 ${
            showAlignment ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
          } hover:border-accent/30`}
        >
          <div className="flex flex-col gap-2 items-center">
            <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Alignment</span>

            <div className={`px-4 py-1.5 rounded-full border text-xs font-extrabold tracking-widest uppercase font-mono ${alignment.badgeBorder} ${alignment.badgeText} ${alignment.badgeBg}`}>
              {alignment.name}
            </div>
          </div>

          {/* Alignment grid with axis labels */}
          <div className="flex flex-col items-center gap-2 select-none my-1">
            {/* Columns Labels (Chaotic - Neutral - Lawful) */}
            <div className="flex justify-between w-32 px-1 text-[8px] sm:text-[9px] font-extrabold tracking-wider text-foregroundGrey/40 uppercase">
              <span>Chaotic</span>
              <span>Neutral</span>
              <span>Lawful</span>
            </div>

            <div className="flex items-center gap-2">
              {/* Rows Labels (Attacking / Tactical / Defensive) */}
              <div className="flex flex-col justify-between h-32 py-1.5 text-[8px] sm:text-[9px] font-extrabold tracking-wider text-foregroundGrey/40 uppercase text-right w-14 sm:w-16 leading-none">
                <span>Attacking</span>
                <span>Tactical</span>
                <span>Defensive</span>
              </div>

              {/* 3x3 Grid */}
              <div className="grid grid-cols-3 gap-1.5 w-32 h-32 relative bg-black/20 p-1.5 rounded-lg border border-border/10">
                {/* Grid Gridlines */}
                <div className="absolute inset-1.5 flex items-center justify-center pointer-events-none">
                  <div className="w-[1px] h-full bg-border/20" />
                  <div className="h-[1px] w-full bg-border/20" />
                </div>
                {Array.from({ length: 9 }).map((_, idx) => {
                  const isSelected = idx === alignment.gridIndex;
                  const slotLabel = [
                    "Chaotic Attacking", "Neutral Attacking", "Lawful Attacking",
                    "Chaotic Tactical", "True Neutral", "Lawful Tactical",
                    "Chaotic Night-Owl", "Neutral Defensive", "Lawful Defensive"
                  ][idx];

                  return (
                    <div
                      key={idx}
                      className={`rounded-sm transition-all duration-500 relative group cursor-help ${
                        isSelected
                          ? 'bg-accent shadow-[0_0_12px_rgba(212,168,67,0.5)] scale-110 z-10 border border-accent/20'
                          : 'bg-background/20 hover:bg-background/40 border border-border/5'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        </div>
                      )}
                      
                      {/* Tooltip on hover */}
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 text-[9px] text-white bg-black/90 border border-border/30 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 shadow-lg font-sans font-normal tracking-normal uppercase">
                        {slotLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-foregroundGrey/80 text-xs leading-relaxed max-w-[200px]">
            {alignment.desc}
          </p>
        </div>
      </div>
    </div>
  );
}
