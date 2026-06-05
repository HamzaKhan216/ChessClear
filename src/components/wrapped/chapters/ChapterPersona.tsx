'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import type { WrappedPersona, WrappedMetrics } from '@/lib/wrapped/types';

const PERSONA_GM_IMAGE: Record<string, string> = {
  grinder:        '/images/gm_pictures/magnus_carlsen.png',
  gambiteer:      '/images/gm_pictures/mikhail_tal.png',
  bullet_king:    '/images/gm_pictures/hikaru_nakamura.png',
  scholar:        '/images/gm_pictures/ding_liren.png',
  night_owl:      '/images/gm_pictures/vishy_anand.png',
  comeback_kid:   '/images/gm_pictures/garry_kasparov.png',
  perfectionist:  '/images/gm_pictures/bobby_fischer.png',
  chaos_agent:    '/images/gm_pictures/levon_aronian.png',
  marathoner:     '/images/gm_pictures/fabiano_caruana.png',
  tactician:      '/images/gm_pictures/judit_polgar.png',
  eternal_optimist: '/images/gm_pictures/vishy_anand.png',
};

interface Props {
  persona: WrappedPersona;
  confidence: number;
  metrics: WrappedMetrics;
}

export default function ChapterPersona({ persona, confidence, metrics }: Props) {
  const [flipped, setFlipped] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const t1 = setTimeout(() => setFlipped(true), 600);
    const t2 = setTimeout(() => setShowDetails(true), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const confidencePct = Math.round(confidence * 100);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-6 px-6 py-10 text-center">
      {/* Header */}
      <div
        className="flex flex-col gap-2"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span className="text-foregroundGrey/80 text-xs font-bold uppercase tracking-[0.2em]">Your Chess Persona</span>
        <p className="text-foregroundGrey/70 text-sm">
          Based on {metrics.totalGames.toLocaleString()} games this year
        </p>
      </div>

      {/* Flip card */}
      <div
        className="perspective-1000 w-64 h-80 cursor-pointer"
        onClick={() => setFlipped(f => !f)}
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'scale(1)' : 'scale(0.9)',
          transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
        }}
      >
        <div
          className="relative w-full h-full transition-transform duration-700 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(0deg)' : 'rotateY(180deg)',
          }}
        >
          {/* Front - Persona Card */}
          <div
            className="absolute inset-0 rounded-[16px] flex flex-col items-center justify-center gap-5 p-7 overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              background: `linear-gradient(145deg, ${persona.gradient[0]}, ${persona.gradient[1]})`,
              border: '2px solid rgba(212, 168, 67, 0.4)',
              boxShadow: '0 0 30px rgba(212,168,67,0.15)',
            }}
          >
            {/* Shine overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/20 pointer-events-none" />

            {/* Foil shimmer */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
                backgroundSize: '200% 100%',
                animation: 'foil-shimmer 4s linear infinite',
              }}
            />

            {/* Portrait */}
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-white/30 shadow-lg bg-black/20 flex items-center justify-center">
              <Image
                src={PERSONA_GM_IMAGE[persona.id] ?? '/images/personas/default.png'}
                alt={persona.name}
                fill
                sizes="96px"
                className="object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fb = e.currentTarget.parentElement?.querySelector<HTMLSpanElement>('.persona-emoji-fallback');
                  if (fb) fb.style.display = 'flex';
                }}
              />
              <span className="persona-emoji-fallback text-5xl hidden drop-shadow-lg">{persona.emoji}</span>
            </div>

            <div className="flex flex-col gap-1 relative z-10">
              <span className="text-white/50 text-[11px] font-bold uppercase tracking-[0.15em]">You are</span>
              <h2 className="font-display text-3xl font-bold text-white">{persona.name}</h2>
              <p className="text-white/60 text-base italic">&ldquo;{persona.tagline}&rdquo;</p>
            </div>

            <div className="absolute bottom-3 right-3">
              <span className="text-white/20 text-[11px]">tap to flip</span>
            </div>
          </div>

          {/* Back - Card Back */}
          <div
            className="absolute inset-0 rounded-[16px] flex items-center justify-center glass-card-strong border-2 border-border/50"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="flex flex-col items-center gap-3">
              <span className="text-6xl opacity-20 select-none">♛</span>
              <span className="text-foregroundGrey/20 text-xs font-mono tracking-[0.3em] uppercase">ChessClear</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description + confidence */}
      <div
        className="max-w-sm flex flex-col gap-4 w-full"
        style={{
          opacity: showDetails ? 1 : 0,
          transform: showDetails ? 'translateY(0)' : 'translateY(12px)',
          transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <p className="text-foreground/90 text-base leading-relaxed font-medium">{persona.description}</p>

        {/* Confidence meter */}
        <div className="glass-card rounded-[12px] p-5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-foregroundGrey/70 text-[11px] font-bold uppercase tracking-[0.15em]">Match Confidence</span>
            <span className="text-accent font-bold text-base font-mono">{confidencePct}%</span>
          </div>
          <div className="h-3 w-full bg-background/30 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1200 ease-out relative overflow-hidden"
              style={{
                width: showDetails ? `${confidencePct}%` : '0%',
                background: `linear-gradient(90deg, ${persona.gradient[0]}, ${persona.gradient[1]})`,
                boxShadow: `0 0 8px ${persona.gradient[0]}60`,
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer-sweep 2s linear infinite',
                }}
              />
            </div>
          </div>
          {confidencePct < 60 && (
            <p className="text-foregroundGrey/40 text-xs mt-2">
              You were also close to being <em>The Chaos Agent</em>. Just saying.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
