'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props {
  metrics: WrappedMetrics;
}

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

  useEffect(() => {
    setMounted(true);
    const t = setTimeout(() => setShowAlignment(true), 1200);
    return () => clearTimeout(t);
  }, []);

  const { totalGames, winRate, draws, longestWinStreak, nightOwlIndex, favoriteTimeControl, topOpenings } = metrics;

  // 1. Compute grandmaster chess soulmate
  const getSoulmate = (): SoulmateDetails => {
    const hasGambits = topOpenings.some(o => o.name.toLowerCase().includes('gambit'));
    const drawPct = draws / Math.max(totalGames, 1);

    if (favoriteTimeControl === 'bullet') {
      return {
        name: 'Hikaru Nakamura',
        title: 'The Blitz & Bullet Speedster',
        tagline: 'You literally do not care.',
        description: 'Your brain operates on instinct and raw pattern recognition. Like Hikaru, you strike at warp speed, flagging opponents with glee. Pre-moves are your oxygen.',
        image: '/images/personas/hikaru.png',
        emoji: '⚡',
      };
    }
    if (hasGambits || winRate > 0.62) {
      return {
        name: 'Mikhail Tal',
        title: 'The Magician from Riga',
        tagline: 'You take them into a deep forest...',
        description: 'You trade dry positional play for gorgeous tactical chaos. Like Tal, you sac pieces first and ask questions later. If the calculation is messy, you are right at home.',
        image: '/images/personas/tal.png',
        emoji: '🔥',
      };
    }
    if (longestWinStreak >= 9) {
      return {
        name: 'Garry Kasparov',
        title: 'The Attacking Legend',
        tagline: 'Uncompromising energy.',
        description: 'You play with fierce intensity and massive offensive force. Once you get an initiative, you crush the opponent under your wheels. Pure, direct energy.',
        image: '/images/personas/kasparov.png',
        emoji: '🦁',
      };
    }
    if (drawPct > 0.28) {
      return {
        name: 'Anatoly Karpov',
        title: 'The Python of Chess',
        tagline: 'Squeeze until they pop.',
        description: 'You despise giving weaknesses. Like Karpov, you slowly constrict your opponents, taking away their active squares until they have no breathing room. Ultimate control.',
        image: '/images/personas/karpov.png',
        emoji: '🐍',
      };
    }
    if (nightOwlIndex > 0.35) {
      return {
        name: 'Magnus Carlsen',
        title: 'The Late-Night GOAT',
        tagline: 'Unbeatable endgame grinding.',
        description: 'Whether it is a 3 AM Titled Tuesday blitz session or a 7-hour endgame squeeze, you never let go. Like Magnus, you play with supreme chess intuition and endless stamina.',
        image: '/images/personas/magnus.png',
        emoji: '🐐',
      };
    }
    return {
      name: 'Bobby Fischer',
      title: 'The Lone Warrior',
      tagline: 'Fighting to the absolute end.',
      description: 'You believe in objective truth on the board. You fight with direct lines, high energy, and clinical execution. No half-measures allowed.',
      image: '/images/personas/fischer.png',
      emoji: '👑',
    };
  };

  // 2. Compute D&D-style chess alignment card
  const getAlignment = (): { name: string; desc: string; badgeColor: string } => {
    const drawPct = draws / Math.max(totalGames, 1);
    const hasGambits = topOpenings.some(o => o.name.toLowerCase().includes('gambit'));

    // Morality Axis: Positional (Lawful) vs Tactical (Chaotic)
    // Order Axis: Night Owl / Blitz (Chaotic) vs Classical / Stable (Lawful)
    if (favoriteTimeControl === 'bullet' && hasGambits) {
      return {
        name: 'Chaotic Attacking',
        desc: 'You reject safety, play at supersonic speed, and seek sheer double-edged violence.',
        badgeColor: 'border-lossRed text-lossRed bg-lossRed/10',
      };
    }
    if (drawPct > 0.25 && (favoriteTimeControl === 'rapid' || favoriteTimeControl === 'classical')) {
      return {
        name: 'Lawful Defensive',
        desc: 'You love rigid structures, strict theory, and risk-free endgame squeeze masterclasses.',
        badgeColor: 'border-winGreen text-winGreen bg-winGreen/10',
      };
    }
    if (nightOwlIndex > 0.35) {
      return {
        name: 'Chaotic Night-Owl',
        desc: 'You scheme under the cover of night, thriving in sleepy blunders and caffeine-fueled mating nets.',
        badgeColor: 'border-highlightGreat text-highlightGreat bg-highlightGreat/10',
      };
    }
    if (hasGambits) {
      return {
        name: 'Neutral Attacking',
        desc: 'A tactical daredevil. You happily trade material to unleash attacking storms.',
        badgeColor: 'border-warning text-warning bg-warning/10',
      };
    }
    if (winRate > 0.55) {
      return {
        name: 'Lawful Tactical',
        desc: 'A highly disciplined attacker. Your sacrifices are backed by precise, objective calculation.',
        badgeColor: 'border-foregroundHighlighted text-foregroundHighlighted bg-accent-glow',
      };
    }
    return {
      name: 'True Neutral All-Rounder',
      desc: 'Balanced, flexible, and completely unpredictable. You adapt to whatever style is needed.',
      badgeColor: 'border-foregroundGrey text-foregroundGrey bg-backgroundBoxBox',
    };
  };

  if (!mounted) return null;

  const soulmate = getSoulmate();
  const alignment = getAlignment();

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-8 text-center">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <span className="text-foregroundHighlighted text-xs font-bold uppercase tracking-widest animate-pulse">
          ✨ Mystery Feature unlocked ✨
        </span>
        <h1 className="font-display text-4xl vertical:text-5xl font-bold text-foreground">
          Secret <span className="text-foregroundHighlighted">Soulmate</span>
        </h1>
        <p className="text-foregroundGrey text-sm max-w-xs mx-auto">
          We crossed your tactical fingerprints with chess history to locate your perfect match.
        </p>
      </div>

      {/* Main Grid: Soulmate & Alignment */}
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-2xl items-stretch justify-center">
        
        {/* Card 1: Grandmaster Soulmate */}
        <div className="flex-1 bg-backgroundBox border border-border rounded-borderExtraRoundness p-5 flex flex-col gap-4 items-center justify-center relative overflow-hidden group hover:border-accent/40 transition-colors shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-b from-accent/[0.02] to-transparent pointer-events-none" />
          
          {/* GM Portrait Frame */}
          <div className="relative w-24 h-24 rounded-full border-2 border-accent overflow-hidden bg-backgroundBoxBox shadow-md flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={soulmate.image}
              alt={soulmate.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallbackSpan = e.currentTarget.parentElement?.querySelector('.fallback-emoji');
                if (fallbackSpan) {
                  fallbackSpan.classList.remove('hidden');
                }
              }}
            />
            <span className="fallback-emoji text-5xl hidden drop-shadow-lg">{soulmate.emoji}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-foregroundGrey text-[10px] font-bold uppercase tracking-widest">Your Soulmate is</span>
            <h3 className="font-display text-xl font-bold text-foreground">{soulmate.name}</h3>
            <span className="text-foregroundHighlighted text-xs font-bold">{soulmate.title}</span>
          </div>

          <p className="text-foregroundGrey text-xs leading-relaxed max-w-[240px]">
            &ldquo;{soulmate.tagline}&rdquo; <br/>
            <span className="mt-1.5 block text-foreground/80">{soulmate.description}</span>
          </p>
        </div>

        {/* Card 2: D&D Chess Alignment */}
        <div 
          className={`flex-1 bg-backgroundBox border border-border rounded-borderExtraRoundness p-5 flex flex-col gap-5 items-center justify-center transition-all duration-700 ${
            showAlignment ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-6'
          } hover:border-accent/40 shadow-lg`}
        >
          <div className="flex flex-col gap-1 items-center">
            <span className="text-foregroundGrey text-[10px] font-bold uppercase tracking-widest">Tactical Alignment</span>
            
            {/* D&D Badge */}
            <div className={`mt-2 border rounded-full px-4 py-1.5 text-xs font-extrabold tracking-widest uppercase font-mono shadow-sm ${alignment.badgeColor}`}>
              {alignment.name}
            </div>
          </div>

          {/* Graphical alignment chart representation */}
          <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-32 h-32 bg-backgroundBoxBox p-2.5 rounded-borderRoundness border border-border/50 relative">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[1px] h-full bg-border/40" />
              <div className="h-[1px] w-full bg-border/40" />
            </div>
            {Array.from({ length: 9 }).map((_, idx) => {
              // Map index to match alignment badge
              const isSelected = 
                (idx === 0 && alignment.name.includes('Chaotic Attacking')) ||
                (idx === 8 && alignment.name.includes('Lawful Defensive')) ||
                (idx === 6 && alignment.name.includes('Chaotic Night-Owl')) ||
                (idx === 3 && alignment.name.includes('Neutral Attacking')) ||
                (idx === 5 && alignment.name.includes('Lawful Tactical')) ||
                (idx === 4 && alignment.name.includes('True Neutral'));
              
              return (
                <div 
                  key={idx} 
                  className={`rounded-sm transition-all duration-500 ${
                    isSelected 
                      ? 'bg-backgroundBoxBoxHighlighted shadow-[0_0_8px_var(--accent)] scale-110 z-10' 
                      : 'bg-background/20'
                  }`} 
                />
              );
            })}
          </div>

          <div className="flex flex-col gap-1 max-w-[240px]">
            <span className="text-white text-sm font-bold">The Verdict</span>
            <p className="text-foregroundGrey text-xs leading-relaxed">
              {alignment.desc}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
