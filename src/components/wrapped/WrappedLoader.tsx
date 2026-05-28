'use client';

import React, { useEffect, useState, useMemo } from 'react';

interface Props {
  progress: number;
  username: string;
  year: number;
}

const MESSAGES = [
  'Shuffling through your games',
  'Counting all your blunders (lovingly)',
  'Finding your inner chess persona',
  'Calculating your night owl index',
  'Polishing your trophy',
  'Discovering your favorite opening',
  'Tallying your win streaks',
  'Almost there',
];

export default function WrappedLoader({ progress, username, year }: Props) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [dots, setDots] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const msgInterval = setInterval(() => {
      setMsgIndex(i => (i + 1) % MESSAGES.length);
    }, 2200);
    return () => clearInterval(msgInterval);
  }, []);

  useEffect(() => {
    const dotsInterval = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.');
    }, 400);
    return () => clearInterval(dotsInterval);
  }, []);

  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  // Stable particle positions
  const particles = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 4}s`,
      duration: `${2 + Math.random() * 3}s`,
      size: `${1.5 + Math.random() * 2.5}px`,
    })), []);

  if (!mounted) {
    return <div className="flex flex-col items-center justify-center h-full w-full bg-background" />;
  }

  return (
    <div className="relative flex flex-col items-center justify-center h-full w-full overflow-hidden bg-background">

      {/* ── Ambient Grid ── */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(212, 168, 67, 0.15) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(212, 168, 67, 0.15) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
          animation: 'grid-pan 20s linear infinite',
        }}
      />

      {/* ── Floating Particles ── */}
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: p.left,
            top: `${Math.random() * 100}%`,
            width: p.size,
            height: p.size,
            backgroundColor: '#D4A843',
            animation: `pulse ${p.duration} ease-in-out ${p.delay} infinite`,
            opacity: 0.3,
          }}
        />
      ))}

      {/* ── Golden Glow Core ── */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(212,168,67,0.06) 0%, transparent 60%)',
        }}
      />

      {/* ── Animated Chess Piece ── */}
      <div className="relative z-10 flex items-center justify-center mb-4">
        <div
          className="absolute w-32 h-32 rounded-full animate-breath-scale"
          style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.1) 0%, transparent 70%)' }}
        />
        <span
          className="text-7xl select-none relative z-10"
          style={{
            animation: 'float-drift 4s ease-in-out infinite',
            filter: 'drop-shadow(0 0 20px rgba(212,168,67,0.3))',
          }}
        >
          ♛
        </span>
      </div>

      {/* ── Loading Title ── */}
      <div className="relative z-10 flex flex-col items-center gap-2 mb-8">
        <h2 className="font-display text-4xl font-bold">
          <span className="gradient-gold-text">
            {username}&apos;s {year} Wrapped
          </span>
        </h2>
        <p className="text-foregroundGrey/90 text-lg font-medium">
          {MESSAGES[msgIndex]}{dots}
        </p>
      </div>

      {/* ── Progress Section ── */}
      <div className="relative z-10 w-full max-w-xs flex flex-col gap-2">
        {/* Progress bar with glow */}
        <div className="h-2.5 w-full bg-backgroundBox rounded-full overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
            style={{
              width: `${clampedProgress}%`,
              background: 'linear-gradient(90deg, #A07830, #D4A843, #E8C060)',
              boxShadow: '0 0 8px rgba(212,168,67,0.4)',
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer-sweep 1.5s linear infinite',
              }}
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-foregroundGrey/80 text-[10px] font-bold uppercase tracking-widest">
            Fetching games
          </span>
          <span className="text-accent font-mono text-sm font-bold tabular-nums">
            {Math.round(clampedProgress)}%
          </span>
        </div>
      </div>

      {/* ── Phase Indicator ── */}
      <div className="relative z-10 mt-6 flex items-center gap-2">
        <div
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ backgroundColor: '#D4A843' }}
        />
        <span className="text-foregroundGrey/70 text-[10px] font-mono">
          {progress < 30 ? '⬡ fetching games' :
           progress < 60 ? '⬡ computing metrics' :
           progress < 90 ? '⬡ analyzing persona' :
           '⬡ finalizing'}
        </span>
      </div>
    </div>
  );
}
