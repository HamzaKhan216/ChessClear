'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedPersona, WrappedMetrics } from '@/lib/wrapped/types';

// Maps each persona id to its grandmaster portrait filename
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

  useEffect(() => {
    const t1 = setTimeout(() => setFlipped(true), 600);
    const t2 = setTimeout(() => setShowDetails(true), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const confidencePct = Math.round(confidence * 100);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-6 px-6 py-10 text-center">
      <div className="flex flex-col gap-1">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Your Chess Persona</span>
        <p className="text-foregroundGrey text-base">
          Based on {metrics.totalGames} games and one year of chess...
        </p>
      </div>

      {/* Flip card */}
      <div className="perspective-1000 w-56 h-72 cursor-pointer" onClick={() => setFlipped(f => !f)}>
        <div
          className="relative w-full h-full transition-transform duration-700 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(0deg)' : 'rotateY(180deg)',
          }}
        >
          {/* Front face (persona) */}
          <div
            className="absolute inset-0 rounded-borderExtraRoundness flex flex-col items-center justify-center gap-4 p-6 overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              background: `linear-gradient(135deg, ${persona.gradient[0]}, ${persona.gradient[1]})`,
              border: '2px solid #D4A843',
            }}
          >
            {/* Shine overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none rounded-borderExtraRoundness" />

            {/* Grandmaster Portrait */}
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-white/30 shadow-lg flex items-center justify-center bg-black/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PERSONA_GM_IMAGE[persona.id] ?? '/images/personas/default.png'}
                alt={persona.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fb = e.currentTarget.parentElement?.querySelector<HTMLSpanElement>('.persona-emoji-fallback');
                  if (fb) fb.style.display = 'flex';
                }}
              />
              <span
                className="persona-emoji-fallback text-4xl drop-shadow-lg items-center justify-center"
                style={{ display: 'none' }}
              >
                {persona.emoji}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-foregroundGrey text-[10px] font-bold uppercase tracking-widest">You are</span>
              <h2 className="font-display text-2xl font-bold text-white leading-tight">{persona.name}</h2>
              <p className="text-white/70 text-sm italic">&quot;{persona.tagline}&quot;</p>
            </div>
            <div className="absolute bottom-3 right-3">
              <span className="text-white/40 text-[10px]">tap to flip</span>
            </div>
          </div>

          {/* Back face (card back pattern) */}
          <div
            className="absolute inset-0 rounded-borderExtraRoundness flex items-center justify-center bg-backgroundBoxBox border-2 border-border"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            {/* Chess pattern */}
            <svg viewBox="0 0 100 100" className="w-24 h-24 opacity-20">
              <text x="50" y="65" textAnchor="middle" fontSize="72" fill="#D4A843">♛</text>
            </svg>
          </div>
        </div>
      </div>

      {/* Description + confidence */}
      <div
        className={`max-w-sm flex flex-col gap-4 transition-all duration-700 ease-out ${showDetails ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
      >
        <p className="text-foreground text-base leading-relaxed">{persona.description}</p>

        {/* Confidence meter */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-foregroundGrey uppercase tracking-wider">Confidence</span>
            <span className="text-foregroundHighlighted">{confidencePct}%</span>
          </div>
          <div className="h-2 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
            <div
              className="h-full bg-backgroundBoxBoxHighlighted rounded-full transition-all duration-1000 ease-out"
              style={{ width: showDetails ? `${confidencePct}%` : '0%' }}
            />
          </div>
          {confidencePct < 60 && (
            <p className="text-foregroundGrey text-xs">
              You were also close to being <em>The Chaos Agent</em>. Just saying.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
