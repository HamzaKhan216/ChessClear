'use client';

import React, { useRef, useState } from 'react';
import type { WrappedSession } from '@/lib/wrapped/types';

// Maps persona id to grandmaster portrait path
const PERSONA_GM_IMAGE: Record<string, string> = {
  grinder:          '/images/personas/karpov.png',
  gambiteer:        '/images/personas/tal.png',
  bullet_king:      '/images/personas/hikaru.png',
  scholar:          '/images/personas/magnus.png',
  night_owl:        '/images/personas/ding.png',
  comeback_kid:     '/images/personas/kasparov.png',
  perfectionist:    '/images/personas/fischer.png',
  chaos_agent:      '/images/personas/ivanchuk.png',
  marathoner:       '/images/personas/caruana.png',
  tactician:        '/images/personas/polgar.png',
  eternal_optimist: '/images/personas/anand.png',
};

interface Props {
  session: WrappedSession;
  onReset: () => void;
}



export default function WrappedShareCard({ session, onReset }: Props) {
  const { username, year, metrics, persona, confidence } = session;
  const cardRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const winPct = Math.round(metrics.winRate * 100);
  const nightPct = Math.round(metrics.nightOwlIndex * 100);

  // Generate shareable text
  const shareText =
    `My ${year} Chess Wrapped 🎉\n` +
    `♟️ ${metrics.totalGames} games played\n` +
    `✅ ${winPct}% win rate\n` +
    `🏆 Best win: ${metrics.bestWinOpponentRating} rated\n` +
    `⚡ ${metrics.longestWinStreak} game win streak\n` +
    `${persona.emoji} Persona: ${persona.name}\n\n` +
    `Get yours at The Chess Room →`;

  const handleShare = async () => {
    setSharing(true);
    try {
      if (navigator.share) {
        await navigator.share({ title: `${username}'s ${year} Chess Wrapped`, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // user dismissed
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* ignore */ }
  };

  return (
    <div className="flex flex-col items-center gap-8 px-6 py-10 w-full">
      <div className="flex flex-col gap-1 text-center">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">Share Your Wrapped</span>
        <h2 className="font-display text-4xl font-bold text-foreground">You&apos;re done! 🎉</h2>
        <p className="text-foregroundGrey text-base">Show the world what kind of chess player you really are.</p>
      </div>

      {/* The shareable card */}
      <div
        ref={cardRef}
        className="relative w-full max-w-sm rounded-borderExtraRoundness overflow-hidden shadow-2xl border border-borderHighlighted"
        style={{
          background: `linear-gradient(135deg, #0D1117 0%, ${persona.gradient[0]} 50%, ${persona.gradient[1]} 100%)`,
        }}
      >
        {/* Shine overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-5 p-7">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-white/60 text-[10px] font-bold uppercase tracking-widest">The Chess Room</span>
              <span className="text-white font-display text-xl font-bold">{year} Wrapped</span>
            </div>
            {/* GM Portrait in share card header */}
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-accent/60 shadow-md flex items-center justify-center bg-black/20 flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PERSONA_GM_IMAGE[persona.id] ?? '/images/personas/default.png'}
                alt={persona.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fb = e.currentTarget.parentElement?.querySelector<HTMLSpanElement>('.share-emoji-fallback');
                  if (fb) fb.style.display = 'flex';
                }}
              />
              <span className="share-emoji-fallback text-2xl items-center justify-center" style={{ display: 'none' }}>
                {persona.emoji}
              </span>
            </div>
          </div>

          {/* Username */}
          <div className="flex flex-col gap-0.5">
            <span className="text-white/50 text-xs font-bold uppercase tracking-wider">Player</span>
            <span className="text-white text-2xl font-extrabold font-display">{username}</span>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Games', value: metrics.totalGames.toLocaleString(), color: 'text-white' },
              { label: 'Win Rate', value: `${winPct}%`, color: 'text-winGreen' },
              { label: 'Peak Rating', value: metrics.peakRating.toString(), color: 'text-foregroundHighlighted' },
              { label: 'Win Streak', value: `${metrics.longestWinStreak}🔥`, color: 'text-white' },
              { label: 'Night Owl', value: `${nightPct}%`, color: 'text-highlightGreat' },
              { label: 'Best Win', value: `${metrics.bestWinOpponentRating || '—'}`, color: 'text-white' },
            ].map(stat => (
              <div key={stat.label} className="flex flex-col gap-0.5 bg-black/20 rounded-borderRoundness p-2.5">
                <span className="text-white/50 text-[9px] font-bold uppercase tracking-wider leading-tight">{stat.label}</span>
                <span className={`text-base font-extrabold font-mono ${stat.color}`}>{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Persona */}
          <div className="flex flex-col gap-1 bg-black/20 rounded-borderRoundness p-3 border border-white/10">
            <span className="text-white/50 text-[9px] font-bold uppercase tracking-wider">Your Persona</span>
            <span className="text-white text-lg font-display font-bold">{persona.name}</span>
            <span className="text-white/70 text-xs italic">&ldquo;{persona.tagline}&rdquo;</span>
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center">
            <span className="text-white/30 text-[10px]">the-chess-room.vercel.app</span>
            <span className="text-white/30 text-[10px]">{Math.round(confidence * 100)}% match</span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-3 w-full max-w-sm">
        <button
          id="wrapped-share-btn"
          onClick={handleShare}
          disabled={sharing}
          className="w-full h-14 cursor-pointer rounded-borderExtraRoundness text-lg bg-backgroundBoxBoxHighlighted hover:bg-backgroundBoxBoxHighlightedHover transition-all font-extrabold hover:shadow-shadowBoxBoxHighlighted active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {sharing ? (
            <><span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> Sharing…</>
          ) : (
            <>📤 Share My Wrapped</>
          )}
        </button>

        <button
          id="wrapped-copy-btn"
          onClick={handleCopy}
          className="w-full h-11 cursor-pointer rounded-borderRoundness text-sm bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover border border-border hover:border-borderHighlighted transition-all font-bold active:scale-[0.98] text-foreground"
        >
          {copied ? '✅ Copied to clipboard!' : '📋 Copy Stats as Text'}
        </button>

        <button
          id="wrapped-restart-btn"
          onClick={onReset}
          className="w-full h-11 cursor-pointer rounded-borderRoundness text-sm bg-transparent hover:bg-backgroundBoxHover transition-all font-bold text-foregroundGrey hover:text-foreground active:scale-[0.98]"
        >
          ↩ Start Over
        </button>
      </div>

      {/* Replay note */}
      <p className="text-foregroundGrey text-xs text-center max-w-xs">
        Your Wrapped is cached for 7 days. Come back anytime to see it instantly.
      </p>
    </div>
  );
}
