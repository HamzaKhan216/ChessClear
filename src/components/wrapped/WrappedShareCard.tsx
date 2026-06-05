'use client';

import React, { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import type { WrappedSession } from '@/lib/wrapped/types';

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
  session: WrappedSession;
  onReset: () => void;
}

export default function WrappedShareCard({ session, onReset }: Props) {
  const { username, year, metrics, persona, confidence } = session;
  const cardRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [downloading, setDownloading] = useState(false);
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
    `Get yours at ChessClear →`;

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

  const handleDownload = async () => {
    if (cardRef.current === null) return;
    setDownloading(true);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        style: {
          transform: 'scale(1)',
        },
      });
      const link = document.createElement('a');
      link.download = `${username}-chess-wrapped-${year}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('[Wrapped Share] Image conversion failed:', error);
    } finally {
      setDownloading(false);
    }
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col items-center gap-8 px-6 py-8 w-full select-none">
      {/* Header */}
      <div className="flex flex-col gap-2 text-center">
        <span className="text-foregroundGrey/80 text-xs font-bold uppercase tracking-[0.2em]">Share Your Wrapped</span>
        <h2 className="font-display text-5xl font-bold">
          <span className="gradient-gold-text">That&apos;s a wrap! 🎉</span>
        </h2>
        <p className="text-foregroundGrey/80 text-base">Show the world what kind of chess player you are.</p>
      </div>

      {/* ── PREMIUM SHARE CARD ── */}
      <div
        ref={cardRef}
        className="relative w-full max-w-sm rounded-[16px] overflow-hidden shadow-[0_20px_45px_-15px_rgba(0,0,0,0.8),_0_0_30px_rgba(212,168,67,0.06)] transition-all duration-500 bg-[#0A0D14]"
        style={{
          border: '1.5px solid rgba(212, 168, 67, 0.35)',
        }}
      >
        {/* Ambient glowing blobs in the background (using pure radial-gradients for cross-browser capture safety) */}
        <div 
          className="absolute -top-16 -right-16 w-56 h-56 rounded-full pointer-events-none opacity-40"
          style={{ background: `radial-gradient(circle, ${persona.gradient[0]} 0%, transparent 70%)` }}
        />
        <div 
          className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full pointer-events-none opacity-30"
          style={{ background: `radial-gradient(circle, ${persona.gradient[1]} 0%, transparent 70%)` }}
        />
        <div 
          className="absolute top-[25%] left-[25%] w-48 h-48 rounded-full pointer-events-none opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(212, 168, 67, 0.45) 0%, transparent 75%)' }}
        />

        {/* Subtle grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '16px 16px',
          }}
        />

        {/* Foil shimmer overlay */}
        <div
          className="absolute inset-0 pointer-events-none animate-foil-shimmer"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(212,168,67,0.08) 30%, rgba(212,168,67,0.15) 50%, rgba(212,168,67,0.08) 70%, transparent 100%)',
            backgroundSize: '200% 100%',
          }}
        />

        <div className="relative z-10 flex flex-col gap-5 p-7 bg-transparent">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em]">ChessClear</span>
              <span className="text-white font-display text-xl font-bold">{year} Wrapped</span>
            </div>
            {/* GM Portrait */}
            <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-accent/50 shadow-lg flex items-center justify-center bg-black/40 flex-shrink-0">
              <Image
                src={PERSONA_GM_IMAGE[persona.id] ?? '/images/personas/default.png'}
                alt={persona.name}
                fill
                sizes="56px"
                className="object-cover"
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
            <span className="text-white/40 text-[10px] font-bold uppercase tracking-[0.15em]">Player</span>
            <span className="text-white text-3xl font-extrabold font-display leading-tight">{username}</span>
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
              <div key={stat.label} className="flex flex-col gap-0.5 bg-black/40 border border-white/5 rounded-[8px] p-3 backdrop-blur-sm">
                <span className="text-white/30 text-[9px] font-bold uppercase tracking-[0.12em] leading-tight">{stat.label}</span>
                <span className={`text-base font-extrabold font-mono ${stat.textClass}`}>{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Persona */}
          <div className="flex flex-col gap-1 bg-black/40 border border-white/5 rounded-[10px] p-4">
            <span className="text-white/30 text-[9px] font-bold uppercase tracking-[0.15em]">Your Persona</span>
            <span className="text-white text-lg font-display font-bold">{persona.name}</span>
            <span className="text-white/50 text-xs italic leading-relaxed">&ldquo;{persona.tagline}&rdquo;</span>
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center">
            <span className="text-white/20 text-[10px] font-mono">chessclear.com</span>
            <span className="text-white/20 text-[10px] font-mono">{Math.round(confidence * 100)}% match</span>
          </div>
        </div>
      </div>

      {/* ── Action Buttons ── */}
      <div className="flex flex-col gap-3 w-full max-w-sm">
        {/* Share Button */}
        <button
          id="wrapped-share-btn"
          onClick={handleShare}
          disabled={sharing || downloading}
          className="relative w-full h-14 cursor-pointer rounded-full text-base font-extrabold bg-gradient-to-r from-accent to-[#b5892b] text-background hover:from-accent-hover hover:to-accent shadow-[0_4px_20px_rgba(212,168,67,0.2)] hover:shadow-[0_4px_25px_rgba(212,168,67,0.4)] transition-all duration-300 active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2 overflow-hidden group"
        >
          <span className="relative z-10 flex items-center gap-2">
            {sharing ? (
              <><span className="animate-spin h-4 w-4 border-2 border-background border-t-transparent rounded-full" /> Sharing…</>
            ) : (
              <>
                <svg className="w-5 h-5 transition-transform group-hover:-translate-y-0.5 duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline points="16 6 12 2 8 6" />
                  <line x1="12" y1="2" x2="12" y2="15" />
                </svg>
                Share My Wrapped
              </>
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

        {/* Download Image Button */}
        <button
          id="wrapped-download-btn"
          onClick={handleDownload}
          disabled={sharing || downloading}
          className="relative w-full h-14 cursor-pointer rounded-full text-sm font-extrabold bg-[#1F2937]/45 hover:bg-[#374151]/60 border-2 border-white/10 hover:border-white/20 transition-all duration-300 active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2 overflow-hidden group text-foreground"
        >
          <span className="relative z-10 flex items-center gap-2">
            {downloading ? (
              <><span className="animate-spin h-4 w-4 border-2 border-foreground border-t-transparent rounded-full" /> Generating PNG…</>
            ) : (
              <>
                <svg className="w-5 h-5 transition-transform group-hover:translate-y-0.5 duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download Card as Image
              </>
            )}
          </span>
          {!downloading && (
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer-sweep 2s linear infinite',
              }}
            />
          )}
        </button>

        {/* Secondary Buttons */}
        <div className="flex gap-2.5">
          <button
            id="wrapped-copy-btn"
            onClick={handleCopy}
            disabled={sharing || downloading}
            className="flex-1 h-12 cursor-pointer rounded-full text-sm bg-[#161B22] hover:bg-[#1C2333] border border-border/20 transition-all font-bold active:scale-[0.97] text-foreground flex items-center justify-center"
          >
            {copied ? (
              '✅ Copied!'
            ) : (
              <>
                <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Copy Stats
              </>
            )}
          </button>

          <button
            id="wrapped-restart-btn"
            onClick={onReset}
            disabled={sharing || downloading}
            className="flex-1 h-12 cursor-pointer rounded-full text-sm bg-transparent border border-white/5 hover:border-white/15 hover:bg-white/5 transition-all font-bold text-foregroundGrey hover:text-foreground active:scale-[0.97] flex items-center justify-center"
          >
            <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <polyline points="3 3 3 8 8 8" />
            </svg>
            Start Over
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
