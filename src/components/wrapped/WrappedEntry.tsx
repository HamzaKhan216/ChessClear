'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { Platform } from '@/lib/wrapped/types';

interface Props {
  onSubmit: (username: string, platform: Platform | 'both', year: number) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i);

const FLOATING_PIECES = ['♟', '♞', '♝', '♜', '♛', '♚'];
const SUBTITLE_TEXT = 'Your year in chess. Every game, every streak, every brilliant move — relived.';

export default function WrappedEntry({ onSubmit }: Props) {
  const [username, setUsername] = useState('');
  const [platform, setPlatform] = useState<Platform | 'both'>('chess.com');
  const [year, setYear] = useState(CURRENT_YEAR - 1);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;
    const t = setTimeout(() => setShowForm(true), 400);
    return () => clearTimeout(t);
  }, [mounted]);

  // Typewriter effect for subtitle
  useEffect(() => {
    if (subtitleIndex < SUBTITLE_TEXT.length) {
      const t = setTimeout(() => setSubtitleIndex(i => i + 1), 20);
      return () => clearTimeout(t);
    }
  }, [subtitleIndex]);

  const subtitleDisplay = SUBTITLE_TEXT.slice(0, subtitleIndex);

  // Particle positions (stable across renders)
  const particles = useMemo(() =>
    Array.from({ length: 24 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 8}s`,
      duration: `${8 + Math.random() * 8}s`,
      size: `${2 + Math.random() * 4}px`,
    })), []);

  // Floating chess piece positions
  const piecePositions = useMemo(() =>
    FLOATING_PIECES.map((piece) => ({
      piece,
      top: `${5 + Math.random() * 85}%`,
      left: `${5 + Math.random() * 85}%`,
      delay: `${Math.random() * 8}s`,
      duration: `${28 + Math.random() * 18}s`,
      size: `${3 + Math.random() * 3.5}rem`,
      opacity: 0.12 + Math.random() * 0.18,
    })), []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError('Please enter a username.');
      return;
    }
    setError('');
    onSubmit(trimmed, platform, year);
  };

  const platforms: { value: Platform | 'both'; label: string; emoji: string }[] = [
    { value: 'chess.com', label: 'Chess.com', emoji: '♟️' },
    { value: 'lichess', label: 'Lichess', emoji: '♜' },
  ];

  if (!mounted) {
    return <div className="flex flex-col items-center justify-center h-full w-full bg-background" />;
  }

  return (
    <div className="relative flex flex-col items-center justify-center h-full w-full overflow-hidden bg-background">

      {/* ── Floating Background Particles ── */}
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: p.left,
            top: '100%',
            width: p.size,
            height: p.size,
            backgroundColor: '#D4A843',
            animation: `particle-drift ${p.duration} linear ${p.delay} infinite`,
            opacity: 0,
          }}
        />
      ))}

      {/* ── Floating Chess Pieces ── */}
      {piecePositions.map((p, i) => (
        <div
          key={i}
          className="absolute pointer-events-none select-none"
          style={{
            top: p.top,
            left: p.left,
            fontSize: p.size,
            opacity: p.opacity,
            animation: `chess-piece-float ${p.duration} ease-in-out ${p.delay} infinite alternate`,
            color: '#D4A843',
            textShadow: '0 0 20px rgba(212,168,67,0.15)',
          }}
        >
          {p.piece}
        </div>
      ))}

      {/* ── Ambient Golden Glow ── */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(212,168,67,0.06) 0%, transparent 60%)',
        }}
      />
      <div
        className="absolute bottom-0 left-1/4 w-[400px] h-[300px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 60%)',
        }}
      />

      {/* ── Hero ── */}
      <div
        className="relative z-10 flex flex-col items-center gap-4 text-center mb-8"
        style={{
          opacity: showForm ? 1 : 0,
          transform: showForm ? 'translateY(0)' : 'translateY(20px)',
          transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Animated Icon */}
        <div className="relative flex items-center justify-center mb-2">
          <div
            className="absolute w-20 h-20 rounded-full animate-glow-pulse"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.15) 0%, transparent 70%)' }}
          />
          <span
            className="text-6xl select-none relative"
            style={{ animation: 'trophy-wobble 3s ease-in-out infinite' }}
          >
            ♛
          </span>
        </div>

        <h1 className="font-display text-6xl sm:text-8xl font-bold leading-tight">
          <span className="gradient-gold-text">Chess Wrapped</span>
        </h1>

        <div className="h-8 max-w-sm mx-auto">
          <p className="text-foregroundGrey/90 text-lg sm:text-xl">
            {subtitleDisplay}
            {subtitleIndex < SUBTITLE_TEXT.length && (
              <span className="inline-block w-[2px] h-[1em] ml-0.5 align-middle" style={{
                backgroundColor: '#D4A843',
                animation: 'blink-caret 0.8s step-end infinite',
              }} />
            )}
          </p>
        </div>
      </div>

      {/* ── Form (glassmorphism card) ── */}
      <div
        className="relative z-10 w-full max-w-sm"
        style={{
          opacity: showForm ? 1 : 0,
          transform: showForm ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
          transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s',
        }}
      >
        <form onSubmit={handleSubmit} className="glass-card rounded-[16px] p-7 flex flex-col gap-5">
          {/* Decorative top accent line */}
          <div className="w-12 h-[2px] bg-accent/60 mx-auto rounded-full" />

          {/* Platform selector */}
          <div className="flex flex-col gap-2">
            <label className="text-foregroundGrey/80 text-[10px] font-bold uppercase tracking-[0.15em]">
              Platform
            </label>
            <div className="flex flex-row gap-2 bg-[#161B22] p-1 rounded-[10px]">
              {platforms.map(p => (
                <button
                  key={p.value}
                  type="button"
                  id={`platform-${p.value}`}
                  onClick={() => setPlatform(p.value)}
                  className={`flex-1 py-3 text-base font-bold rounded-[8px] transition-all duration-300 ease-out active:scale-95 flex items-center justify-center gap-1.5 ${
                    platform === p.value
                      ? 'bg-accent text-background shadow-lg shadow-accent/20'
                      : 'text-foregroundGrey hover:text-foreground hover:bg-[#1C2333]'
                  }`}
                >
                  <span>{p.emoji}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Username */}
          <div className="flex flex-col gap-2">
            <label htmlFor="wrapped-username" className="text-foregroundGrey/80 text-[10px] font-bold uppercase tracking-[0.15em]">
              Username
            </label>
            <div className="relative">
              <input
                id="wrapped-username"
                type="text"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                placeholder={platform === 'lichess' ? 'Your Lichess username' : 'Your Chess.com username'}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full px-4 py-4 text-lg font-bold rounded-[10px] outline-none text-foreground transition-all duration-300 placeholder:text-foregroundBlack/50 placeholder:font-normal bg-[#161B22] focus:bg-[#1C2333] focus:shadow-[inset_0_0_0_1px_rgba(212,168,67,0.3),0_0_12px_rgba(212,168,67,0.06)]"
              />
              {username.length > 0 && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <span className="text-accent/60 text-sm">♟</span>
                </div>
              )}
            </div>
            {error && <span className="text-lossRed text-xs font-bold mt-1">{error}</span>}
          </div>

          {/* Year selector */}
          <div className="flex flex-col gap-2">
            <label htmlFor="wrapped-year" className="text-foregroundGrey/80 text-[10px] font-bold uppercase tracking-[0.15em]">
              Year
            </label>
            <div className="flex gap-2">
              {YEARS.map(y => (
                <button
                  key={y}
                  type="button"
                  id={`year-${y}`}
                  onClick={() => setYear(y)}
                  className={`flex-1 py-3 text-base font-bold rounded-[8px] transition-all duration-300 ease-out active:scale-95 ${
                    year === y
                      ? 'bg-accent text-background shadow-lg shadow-accent/20'
                      : 'bg-[#161B22] text-foregroundGrey hover:text-foreground hover:bg-[#1C2333]'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            id="wrapped-submit"
            type="submit"
            className="relative w-full h-14 cursor-pointer rounded-[10px] text-xl font-extrabold bg-accent text-background hover:bg-accent-hover transition-all duration-300 active:scale-[0.97] mt-2 overflow-hidden group"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              See My {year} Wrapped
              <span className="text-base group-hover:translate-x-1 transition-transform">→</span>
            </span>
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer-sweep 2s linear infinite',
              }}
            />
          </button>

          <p className="text-foregroundGrey/80 text-[10px] text-center leading-relaxed">
            Your games are fetched directly from public APIs. Nothing is stored on our servers.
          </p>
        </form>
      </div>

      {/* ── Bottom decorative year range ── */}
      <div
        className="absolute bottom-4 left-1/2 -translate-x-1/2 text-foregroundGrey/40 text-[10px] font-mono tracking-[0.3em] pointer-events-none"
        style={{
          opacity: showForm ? 1 : 0,
          transition: 'opacity 1s ease 0.5s',
        }}
      >
        {YEARS[YEARS.length - 1]} – {YEARS[0]}
      </div>
    </div>
  );
}
