'use client';

import React, { useRef, useState, useEffect } from 'react';
import type { WrappedSession } from '@/lib/wrapped/types';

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
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const winPct = Math.round(metrics.winRate * 100);
  const nightPct = Math.round(metrics.nightOwlIndex * 100);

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

  if (!mounted) return null;

  return (
    <div className="flex flex-col items-center gap-6 px-6 py-8 w-full">
      {/* Header */}
      <div className="flex flex-col gap-1 text-center">
        <span className="text-foregroundGrey/50 text-[10px] font-bold uppercase tracking-[0.2em]">Share Your Wrapped</span>
        <h2 className="font-display text-4xl font-bold">
          <span className="gradient-gold-text">That&apos;s a wrap! 🎉</span>
        </h2>
        <p className="text-foregroundGrey/50 text-sm">Show the world what kind of chess player you are.</p>
      </div>

      {/* ── PREMIUM SHARE CARD ── */}
      <div
        ref={cardRef}
        className="relative w-full max-w-sm rounded-[16px] overflow-hidden shadow-2xl transition-all duration-500"
        style={{
          background: `linear-gradient(145deg, #0D1117 0%, ${persona.gradient[0]} 50%, ${persona.gradient[1]} 100%)`,
          border: '1px solid rgba(212, 168, 67, 0.2)',
        }}
      >
        {/* Foil shimmer overlay */}
        <div
          className="absolute inset-0 pointer-events-none animate-foil-shimmer"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(212,168,67,0.06) 30%, rgba(212,168,67,0.1) 50%, rgba(212,168,67,0.06) 70%, transparent 100%)',
            backgroundSize: '200% 100%',
          }}
        />

        {/* Top accent glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(212,168,67,0.12) 0%, transparent 60%)' }}
        />

        <div className="relative z-10 flex flex-col gap-4 p-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-white/40 text-[8px] font-bold uppercase tracking-[0.2em]">The Chess Room</span>
              <span className="text-white font-display text-lg font-bold">{year} Wrapped</span>
            </div>
            {/* GM Portrait */}
            <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-accent/50 shadow-lg flex items-center justify-center bg-black/20 flex-shrink-0">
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
              <span className="share-emoji-fallback text-2xl hidden items-center justify-center">
                {persona.emoji}
              </span>
            </div>
          </div>

          {/* Username */}
          <div className="flex flex-col gap-0.5">
            <span className="text-white/40 text-[8px] font-bold uppercase tracking-[0.15em]">Player</span>
            <span className="text-white text-2xl font-extrabold font-display">{username}</span>
          </div>

          {/* Divider */}
          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Games', value: metrics.totalGames.toLocaleString(), textClass: 'text-white' },
              { label: 'Win Rate', value: `${winPct}%`, textClass: 'text-winGreen' },
              { label: 'Peak', value: metrics.peakRating.toString(), textClass: 'text-accent' },
              { label: 'Win Streak', value: `${metrics.longestWinStreak}🔥`, textClass: 'text-white' },
              { label: 'Night Owl', value: `${nightPct}%`, textClass: 'text-highlightGreat' },
              { label: 'Best Win', value: `${metrics.bestWinOpponentRating || '—'}`, textClass: 'text-white' },
            ].map(stat => (
              <div key={stat.label} className="flex flex-col gap-0.5 bg-black/20 rounded-[8px] p-2 backdrop-blur-sm">
                <span className="text-white/30 text-[7px] font-bold uppercase tracking-[0.12em] leading-tight">{stat.label}</span>
                <span className={`text-sm font-extrabold font-mono ${stat.textClass}`}>{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Persona */}
          <div className="flex flex-col gap-1 bg-black/30 rounded-[10px] p-3">
            <span className="text-white/30 text-[7px] font-bold uppercase tracking-[0.15em]">Your Persona</span>
            <span className="text-white text-base font-display font-bold">{persona.name}</span>
            <span className="text-white/50 text-[11px] italic">&ldquo;{persona.tagline}&rdquo;</span>
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center">
            <span className="text-white/20 text-[8px] font-mono">the-chess-room.vercel.app</span>
            <span className="text-white/20 text-[8px] font-mono">{Math.round(confidence * 100)}% match</span>
          </div>
        </div>
      </div>

      {/* ── Action Buttons ── */}
      <div className="flex flex-col gap-2.5 w-full max-w-sm">
        <button
          id="wrapped-share-btn"
          onClick={handleShare}
          disabled={sharing}
          className="relative w-full h-13 cursor-pointer rounded-[12px] text-base font-extrabold bg-accent text-background hover:bg-accent-hover transition-all duration-300 active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2 overflow-hidden group"
        >
          <span className="relative z-10 flex items-center gap-2">
            {sharing ? (
              <><span className="animate-spin h-4 w-4 border-2 border-background border-t-transparent rounded-full" /> Sharing…</>
            ) : (
              <>📤 Share My Wrapped</>
            )}
          </span>
          {!sharing && (
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer-sweep 2s linear infinite',
              }}
            />
          )}
        </button>

        <div className="flex gap-2.5">
          <button
            id="wrapped-copy-btn"
            onClick={handleCopy}
            className="flex-1 h-11 cursor-pointer rounded-[10px] text-sm bg-[#161B22] hover:bg-[#1C2333] transition-all font-bold active:scale-[0.97] text-foreground"
          >
            {copied ? '✅ Copied!' : '📋 Copy Stats'}
          </button>

          <button
            id="wrapped-restart-btn"
            onClick={onReset}
            className="flex-1 h-11 cursor-pointer rounded-[10px] text-sm bg-transparent hover:bg-[#161B22] transition-all font-bold text-foregroundGrey hover:text-foreground active:scale-[0.97]"
          >
            ↩ Start Over
          </button>
        </div>
      </div>

      {/* Footer note */}
      <p className="text-foregroundGrey/30 text-[10px] text-center max-w-xs">
        Your Wrapped is cached for 7 days. Come back anytime to see it instantly.
      </p>
    </div>
  );
}
