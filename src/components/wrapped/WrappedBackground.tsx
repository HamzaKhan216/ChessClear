'use client';

import React, { useEffect, useState, useMemo } from 'react';

interface Props {
  current: number;
}

export default function WrappedBackground({ current }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const confettiParticles = useMemo(() =>
    Array.from({ length: 45 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 7}s`,
      duration: `${4 + Math.random() * 6}s`,
      size: `${5 + Math.random() * 12}px`,
      color: ['#D4A843', '#E8C060', '#A07830', '#FFFFFF', '#F5E6C8', '#C0A060', '#FFD700'][Math.floor(Math.random() * 7)],
    })), []);

  const rainParticles = useMemo(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 120 - 10}%`,
      delay: `${Math.random() * 2.5}s`,
      duration: `${0.7 + Math.random() * 0.8}s`,
      size: `${1 + Math.random() * 2}px`,
    })), []);

  const riseParticles = useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 120 - 10}%`,
      delay: `${Math.random() * 3}s`,
      duration: `${2 + Math.random() * 2}s`,
      height: `${20 + Math.random() * 40}px`,
    })), []);

  const starParticles = useMemo(() =>
    Array.from({ length: 80 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: `${Math.random() * 6}s`,
      duration: `${2 + Math.random() * 4}s`,
      size: `${1 + Math.random() * 2.5}px`,
      twinkle: 0.4 + Math.random() * 0.6,
    })), []);

  const sparkParticles = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 4}s`,
      duration: `${2.5 + Math.random() * 3}s`,
      size: `${3 + Math.random() * 7}px`,
      color: ['#D4A843', '#E8C060', '#FFD700', '#FFF8DC', '#FFA500'][Math.floor(Math.random() * 5)],
    })), []);

  const personaOrbs = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: `${10 + Math.random() * 80}%`,
      top: `${10 + Math.random() * 80}%`,
      delay: `${Math.random() * 5}s`,
      duration: `${3 + Math.random() * 4}s`,
      size: `${20 + Math.random() * 50}px`,
      opacity: 0.02 + Math.random() * 0.04,
    })), []);

  if (!mounted) {
    return <div className="absolute inset-0 bg-background z-0 pointer-events-none" />;
  }

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-background">

      {/* ═══════ Slide 0: Intro ═══════ */}
      {current === 0 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #0A0D14 0%, #0F131E 30%, #141A28 70%, #0A0D14 100%)' }}>
          <div className="absolute inset-0 flex items-center justify-center scale-[1.8]">
            <div
              className="w-[800px] h-[800px]"
              style={{
                backgroundImage: 'repeating-conic-gradient(from 0deg, #D4A843 0deg 12deg, transparent 12deg 24deg, #D4A843 24deg 28deg, transparent 28deg 40deg)',
                maskImage: 'radial-gradient(circle, black 25%, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 70%)',
                animation: 'spin-slow 25s linear infinite',
                opacity: 0.06,
              }}
            />
          </div>

          {confettiParticles.map(p => (
            <div
              key={p.id}
              className="absolute rounded-sm"
              style={{
                left: p.left,
                top: '-10px',
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                animation: `confetti-fall ${p.duration} linear ${p.delay} infinite`,
                opacity: 0,
                transform: 'translateY(-60px)',
              }}
            />
          ))}

          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.07) 0%, transparent 60%)' }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 70%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 1: Year in Numbers ═══════ */}
      {current === 1 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #080B12 0%, #0E1525 40%, #162035 70%, #0A0F1A 100%)' }}>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(rgba(212, 168, 67, 0.04) 1px, transparent 1px),
                                linear-gradient(90deg, rgba(212, 168, 67, 0.04) 1px, transparent 1px)`,
              backgroundSize: '60px 60px',
              animation: 'grid-pan 20s linear infinite',
              opacity: 0.4,
            }}
          />

          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 30% 40%, rgba(212,168,67,0.03) 0%, transparent 40%),
                              radial-gradient(circle at 70% 60%, rgba(212,168,67,0.02) 0%, transparent 40%)`,
          }} />

          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `repeating-conic-gradient(from 45deg, rgba(212,168,67,0.015) 0deg 90deg, transparent 90deg 180deg)`,
              backgroundSize: '40px 40px',
              opacity: 0.3,
            }}
          />

          <div className="absolute top-[5%] left-[1%] text-[120px] sm:text-[150px] select-none" style={{ color: '#E8C060', opacity: 0.2, animation: 'gold-drift 9s ease-in-out infinite', filter: 'drop-shadow(0 0 20px rgba(212,168,67,0.4))' }}>♟</div>
          <div className="absolute bottom-[5%] right-[1%] text-[140px] sm:text-[180px] select-none" style={{ color: '#E8C060', opacity: 0.18, animation: 'gold-drift 11s ease-in-out 2s infinite', filter: 'drop-shadow(0 0 25px rgba(212,168,67,0.4))' }}>♞</div>
          <div className="absolute top-[35%] right-[5%] text-[100px] sm:text-[130px] select-none" style={{ color: '#E8C060', opacity: 0.22, animation: 'gold-drift 10s ease-in-out 4s infinite', filter: 'drop-shadow(0 0 20px rgba(212,168,67,0.4))' }}>♛</div>
          <div className="absolute bottom-[30%] left-[5%] text-[110px] sm:text-[140px] select-none" style={{ color: '#E8C060', opacity: 0.16, animation: 'gold-drift 12s ease-in-out 1s infinite', filter: 'drop-shadow(0 0 25px rgba(212,168,67,0.4))' }}>♜</div>

          <div className="absolute top-0 left-0 w-48 h-48"
            style={{ background: 'radial-gradient(circle at top left, rgba(212,168,67,0.06), transparent 60%)' }}
          />
          <div className="absolute bottom-0 right-0 w-48 h-48"
            style={{ background: 'radial-gradient(circle at bottom right, rgba(212,168,67,0.06), transparent 60%)' }}
          />

          <div className="absolute top-[30%] left-[50%] w-px h-24 bg-gradient-to-b from-transparent via-accent/6 to-transparent" />
          <div className="absolute top-[55%] right-[25%] w-px h-16 bg-gradient-to-b from-transparent via-accent/5 to-transparent" />

          <div className="absolute bottom-[30%] right-[30%] w-12 h-[1px] bg-gradient-to-r from-transparent via-accent/8 to-transparent" />
          <div className="absolute top-[22%] left-[40%] w-8 h-[1px] bg-gradient-to-r from-transparent via-accent/6 to-transparent" />
        </div>
      )}

      {/* ═══════ Slide 2: Chess DNA / Openings ═══════ */}
      {current === 2 && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'linear-gradient(160deg, #060A12 0%, #0B1220 40%, #0F1A2E 70%, #080C14 100%)' }}>
          {/* Subtle grid */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(rgba(212,168,67,0.03) 1px, transparent 1px),
                                linear-gradient(90deg, rgba(212,168,67,0.03) 1px, transparent 1px)`,
              backgroundSize: '60px 60px',
              opacity: 0.3,
            }}
          />

          {/* Radar - centered via flex */}
          <div className="relative flex items-center justify-center" style={{ width: 'clamp(500px, 190vmin, 2000px)', height: 'clamp(500px, 190vmin, 2000px)' }}>
            {/* Glow behind */}
            <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 50%)' }} />

            {/* Concentric rings */}
            <div className="absolute rounded-full border" style={{ inset: '5%', borderColor: 'rgba(212,168,67,0.06)' }} />
            <div className="absolute rounded-full border" style={{ inset: '32%', borderColor: 'rgba(212,168,67,0.04)' }} />
            <div className="absolute rounded-full border" style={{ inset: '60%', borderColor: 'rgba(212,168,67,0.08)' }} />

            {/* Sweeping beam */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: 'conic-gradient(from 0deg, transparent 330deg, rgba(212,168,67,0.08) 340deg, rgba(212,168,67,0.15) 345deg, rgba(212,168,67,0.25) 350deg, transparent 360deg)',
                animation: 'spin-slow 4s linear infinite',
              }}
            />

            {/* Radial vignette to soften edges */}
            <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, transparent 60%, rgba(6,10,18,0.8) 100%)' }} />

            {/* Blips */}
            <div className="absolute w-2.5 h-2.5 rounded-full" style={{ top: '22%', left: '38%', backgroundColor: '#D4A843', boxShadow: '0 0 12px rgba(212,168,67,0.7), 0 0 30px rgba(212,168,67,0.3)', animation: 'pulse 1.5s ease-in-out infinite' }} />
            <div className="absolute w-2 h-2 rounded-full" style={{ top: '58%', left: '68%', backgroundColor: '#D4A843', boxShadow: '0 0 8px rgba(212,168,67,0.5)', animation: 'pulse 2s ease-in-out 0.5s infinite' }} />
            <div className="absolute w-1.5 h-1.5 rounded-full" style={{ top: '72%', left: '28%', backgroundColor: '#D4A843', boxShadow: '0 0 6px rgba(212,168,67,0.4)', animation: 'pulse 1.8s ease-in-out 1s infinite' }} />
            <div className="absolute w-2 h-2 rounded-full" style={{ top: '35%', left: '72%', backgroundColor: '#D4A843', boxShadow: '0 0 8px rgba(212,168,67,0.5)', animation: 'pulse 2.2s ease-in-out 1.5s infinite' }} />
            <div className="absolute w-3 h-3 rounded-full" style={{ top: '28%', left: '62%', backgroundColor: '#D4A843', boxShadow: '0 0 14px rgba(212,168,67,0.8), 0 0 35px rgba(212,168,67,0.3)', animation: 'pulse 1.2s ease-in-out 0.3s infinite' }} />
            <div className="absolute w-1.5 h-1.5 rounded-full" style={{ top: '68%', left: '52%', backgroundColor: '#D4A843', boxShadow: '0 0 6px rgba(212,168,67,0.4)', animation: 'pulse 2.5s ease-in-out 0.8s infinite' }} />
            <div className="absolute w-2 h-2 rounded-full" style={{ top: '18%', left: '52%', backgroundColor: '#D4A843', boxShadow: '0 0 8px rgba(212,168,67,0.5)', animation: 'pulse 1.7s ease-in-out 2s infinite' }} />
            <div className="absolute w-1 h-1 rounded-full" style={{ top: '78%', left: '42%', backgroundColor: '#D4A843', boxShadow: '0 0 4px rgba(212,168,67,0.4)', animation: 'pulse 2s ease-in-out 0.2s infinite' }} />
            <div className="absolute w-2 h-2 rounded-full" style={{ top: '42%', left: '20%', backgroundColor: '#D4A843', boxShadow: '0 0 8px rgba(212,168,67,0.6)', animation: 'pulse 1.4s ease-in-out 1.2s infinite' }} />
            <div className="absolute w-1.5 h-1.5 rounded-full" style={{ top: '32%', left: '82%', backgroundColor: '#D4A843', boxShadow: '0 0 6px rgba(212,168,67,0.5)', animation: 'pulse 1.9s ease-in-out 0.7s infinite' }} />
          </div>

          {/* Upward rain lines */}
          {riseParticles.map(p => (
            <div
              key={p.id}
              className="absolute"
              style={{
                left: p.left,
                bottom: '-40px',
                width: '1px',
                height: p.height,
                background: 'linear-gradient(to top, transparent, rgba(212,168,67,0.35), rgba(212,168,67,0.6), rgba(212,168,67,0.35), transparent)',
                boxShadow: '0 0 8px rgba(212,168,67,0.2), 0 0 16px rgba(212,168,67,0.08)',
                animation: `rise-straight ${p.duration} linear ${p.delay} infinite`,
                opacity: 0,
              }}
            />
          ))}

          {/* Corner glows */}
          <div className="absolute top-0 left-0 w-48 h-48 pointer-events-none"
            style={{ background: 'radial-gradient(circle at top left, rgba(212,168,67,0.04), transparent 60%)' }}
          />
          <div className="absolute bottom-0 right-0 w-48 h-48 pointer-events-none"
            style={{ background: 'radial-gradient(circle at bottom right, rgba(212,168,67,0.04), transparent 60%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 3: Time Control ═══════ */}
      {current === 3 && (
        <div className="absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg, #080B14 0%, #0C1120 40%, #0A0E1A 100%)' }}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(212,168,67,0.08) 0%, transparent 50%)' }} />

          {rainParticles.map(p => (
            <div
              key={p.id}
              className="absolute"
              style={{
                left: p.left,
                top: '-20px',
                width: '1px',
                height: `${30 + Math.random() * 50}px`,
                background: 'linear-gradient(to bottom, transparent, rgba(212,168,67,0.25), rgba(212,168,67,0.4), rgba(212,168,67,0.25), transparent)',
                boxShadow: '0 0 6px rgba(212,168,67,0.15), 0 0 12px rgba(212,168,67,0.05)',
                animation: `rain-fall ${0.8 + Math.random() * 1.2}s linear ${p.delay} infinite`,
                opacity: 0,
              }}
            />
          ))}

          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(ellipse at 50% 100%, #080B14 0%, transparent 60%)',
          }} />
        </div>
      )}

      {/* ═══════ Slide 4: Streaks / Highs & Lows ═══════ */}
      {current === 4 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #06080E 0%, #0C101C 40%, #111827 70%, #0A0D14 100%)' }}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 20%, rgba(212,168,67,0.04) 0%, transparent 50%)' }} />

          {/* Pulsing golden glow */}
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, transparent 50%)' }}
          />
          <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] rounded-full pointer-events-none animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 50%)', animationDelay: '2s' }}
          />

          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 30px, rgba(212,168,67,0.015) 30px, rgba(212,168,67,0.015) 31px),
                                repeating-linear-gradient(-45deg, transparent, transparent 30px, rgba(212,168,67,0.015) 30px, rgba(212,168,67,0.015) 31px)`,
              opacity: 0.3,
            }}
          />

          <div className="absolute top-0 inset-x-0 h-32"
            style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 100%)', opacity: 0.7 }}
          />

          <div
            className="absolute top-[-5%] left-0 w-[200%] h-40 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at top, rgba(212,168,67,0.02) 0%, transparent 60%)',
              animation: 'drift 25s linear infinite',
            }}
          />

          <div className="absolute top-[8%] left-[15%] text-5xl opacity-[0.04] select-none" style={{ color: '#D4A843', animation: 'chess-piece-float 8s ease-in-out infinite' }}>♚</div>
          <div className="absolute bottom-[20%] right-[10%] text-6xl opacity-[0.035] select-none" style={{ color: '#D4A843', animation: 'chess-piece-float 10s ease-in-out 3s infinite' }}>♔</div>
          <div className="absolute bottom-[35%] left-[8%] text-4xl opacity-[0.03] select-none" style={{ color: '#D4A843', animation: 'chess-piece-float 7s ease-in-out 5s infinite' }}>♖</div>

          {rainParticles.slice(0, 25).map(p => (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: p.left,
                top: '-40px',
                width: p.size,
                height: '25px',
                background: 'linear-gradient(to bottom, transparent, rgba(212,168,67,0.15))',
                animation: `rain-fall ${p.duration} linear ${p.delay} infinite`,
                opacity: 0,
                transform: 'translateY(-30px)',
              }}
            />
          ))}

          <div className="absolute inset-0 pointer-events-none" style={{ animation: 'thunder 7s ease-in-out infinite' }}>
            <div className="absolute inset-0" style={{ background: 'rgba(255,255,255,0.03)' }} />
          </div>

          <div className="absolute bottom-0 inset-x-0 h-24" style={{ background: 'linear-gradient(to top, #0A0D14, transparent)' }} />

          <div className="absolute top-[40%] right-0 w-32 h-64"
            style={{ background: 'radial-gradient(ellipse at right, rgba(212,168,67,0.04), transparent)', transform: 'translateX(50%)' }}
          />

          <div className="absolute top-[55%] left-[10%] w-px h-20 bg-gradient-to-b from-transparent via-accent/5 to-transparent" />
          <div className="absolute top-[35%] right-[20%] w-px h-32 bg-gradient-to-b from-transparent via-accent/4 to-transparent" />
        </div>
      )}

      {/* ═══════ Slide 5: Night Owl ═══════ */}
      {current === 5 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #020408 0%, #060B18 30%, #0C1730 60%, #0B1530 100%)' }}>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `repeating-conic-gradient(from 45deg, rgba(15,20,40,0.3) 0deg 90deg, transparent 90deg 180deg)`,
              backgroundSize: '60px 60px',
              opacity: 0.3,
            }}
          />

          <div className="absolute top-[6%] right-[10%] w-56 h-56 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, rgba(212,168,67,0.02) 30%, transparent 60%)',
              animation: 'breath-scale 5s ease-in-out infinite',
            }}
          />
          <div className="absolute top-[8%] right-[13%] w-32 h-32 rounded-full"
            style={{
              border: '1px solid rgba(212, 168, 67, 0.15)',
              boxShadow: '0 0 40px rgba(212,168,67,0.1), inset 0 0 20px rgba(212,168,67,0.03)',
            }}
          />
          <div className="absolute top-[7%] right-[12%] w-36 h-36 rounded-full"
            style={{
              background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.04) 0%, transparent 40%)',
            }}
          />

          {starParticles.map(p => (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: '#D4A843',
                animation: `pulse ${p.duration} ease-in-out ${p.delay} infinite`,
                boxShadow: `0 0 ${parseFloat(p.size) * 3}px rgba(212,168,67,${p.twinkle * 0.4})`,
                opacity: p.twinkle * 0.7,
              }}
            />
          ))}

          <svg className="absolute inset-0 w-full h-full opacity-[0.025] pointer-events-none" viewBox="0 0 400 300">
            <line x1="50" y1="30" x2="120" y2="50" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="120" y1="50" x2="180" y2="20" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="180" y1="20" x2="250" y2="60" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="250" y1="60" x2="320" y2="40" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="320" y1="40" x2="360" y2="70" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="50" y1="30" x2="180" y2="90" stroke="#D4A843" strokeWidth="0.3" opacity="0.5" />
            <line x1="180" y1="20" x2="300" y2="150" stroke="#D4A843" strokeWidth="0.3" opacity="0.4" />
          </svg>

          <div className="absolute top-[55%] left-[10%] text-5xl opacity-[0.04] select-none" style={{ color: '#D4A843', animation: 'float-slow 12s ease-in-out infinite' }}>♚</div>
          <div className="absolute top-[30%] right-[5%] text-4xl opacity-[0.03] select-none" style={{ color: '#D4A843', animation: 'float-slow 14s ease-in-out 4s infinite' }}>♛</div>
          <div className="absolute bottom-[15%] left-[40%] text-3xl opacity-[0.025] select-none" style={{ color: '#D4A843', animation: 'float-slow 10s ease-in-out 2s infinite' }}>♟</div>

          <div className="absolute bottom-0 inset-x-0 h-40"
            style={{ background: 'linear-gradient(to top, #0B1530 0%, transparent 100%)', opacity: 0.6 }}
          />

          <div className="absolute top-[55%] left-[5%] w-16 h-[1px] bg-gradient-to-r from-transparent via-accent/6 to-transparent animate-pulse" />
          <div className="absolute top-[65%] right-[8%] w-12 h-[1px] bg-gradient-to-r from-transparent via-accent/5 to-transparent animate-pulse" style={{ animationDelay: '1.5s' }} />
        </div>
      )}

      {/* ═══════ Slide 6: Best Win ═══════ (circular pulse effect here!) */}
      {current === 6 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #0C101C 0%, #141A28 30%, #1C2538 60%, #141A28 100%)' }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="absolute w-40 h-40 rounded-full border-2 border-accent/30 opacity-0"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 0s infinite' }}
            />
            <div className="absolute w-40 h-40 rounded-full border border-accent/20 opacity-0"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 1.2s infinite' }}
            />
            <div className="absolute w-40 h-40 rounded-full border border-accent/10 opacity-0"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 2.4s infinite' }}
            />
          </div>

          {sparkParticles.map(p => (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                background: `radial-gradient(circle, ${p.color}, transparent)`,
                bottom: '-20px',
                animation: `spark-rise ${p.duration} linear ${p.delay} infinite`,
                boxShadow: `0 0 ${parseFloat(p.size) * 2}px ${p.color}40`,
              }}
            />
          ))}

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, transparent 60%)' }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full animate-glow-pulse"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 70%)' }}
          />

          <div className="absolute top-[15%] left-[10%] w-24 h-[1px] bg-gradient-to-r from-transparent via-accent/15 to-transparent" />
          <div className="absolute top-[15%] right-[10%] w-24 h-[1px] bg-gradient-to-r from-transparent via-accent/15 to-transparent" />
          <div className="absolute bottom-[20%] left-[15%] w-16 h-[1px] bg-gradient-to-r from-transparent via-accent/10 to-transparent" />
          <div className="absolute bottom-[20%] right-[15%] w-16 h-[1px] bg-gradient-to-r from-transparent via-accent/10 to-transparent" />

          <div className="absolute top-[45%] left-[5%] w-px h-16 bg-gradient-to-b from-transparent via-accent/8 to-transparent" />
          <div className="absolute top-[45%] right-[5%] w-px h-16 bg-gradient-to-b from-transparent via-accent/8 to-transparent" />
        </div>
      )}

      {/* ═══════ Slide 7: Soulmate ═══════ */}
      {current === 7 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(150deg, #080B14 0%, #121A2E 40%, #1A2540 70%, #0F1722 100%)' }}>
          {starParticles.slice(0, 30).map(p => (
            <div
              key={`soul-${p.id}`}
              className="absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: '#D4A843',
                animation: `pulse ${p.duration} ease-in-out ${p.delay} infinite`,
                boxShadow: `0 0 ${parseFloat(p.size) * 3}px rgba(212,168,67,0.2)`,
                opacity: 0.3 + p.twinkle * 0.3,
              }}
            />
          ))}

          <svg className="absolute inset-0 w-full h-full opacity-[0.025]" viewBox="0 0 400 400">
            <line x1="60" y1="50" x2="130" y2="90" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="130" y1="90" x2="220" y2="35" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="220" y1="35" x2="280" y2="75" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="280" y1="75" x2="340" y2="110" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="130" y1="90" x2="200" y2="160" stroke="#D4A843" strokeWidth="0.4" />
            <line x1="220" y1="35" x2="300" y2="180" stroke="#D4A843" strokeWidth="0.4" />
            <line x1="60" y1="50" x2="180" y2="200" stroke="#D4A843" strokeWidth="0.3" opacity="0.5" />
          </svg>

          <div className="absolute top-[30%] left-[20%] w-64 h-64 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 60%)' }}
          />
          <div className="absolute bottom-[25%] right-[20%] w-48 h-48 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.03) 0%, transparent 60%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 8: Persona ═══════ */}
      {current === 8 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #080A12 0%, #111827 40%, #1A2340 70%, #0D1117 100%)' }}>
          <div className="absolute inset-0 flex items-center justify-center scale-150 pointer-events-none">
            <div
              className="w-[700px] h-[700px]"
              style={{
                background: 'radial-gradient(circle at 50% 50%, rgba(212,168,67,0.06) 0%, transparent 35%)',
                animation: 'spin-slow 50s linear infinite',
              }}
            />
            <div
              className="absolute w-[500px] h-[500px]"
              style={{
                background: 'radial-gradient(circle at 50% 50%, rgba(212,168,67,0.04) 0%, transparent 30%)',
                animation: 'spin-slow-reverse 35s linear infinite',
              }}
            />
          </div>

          <div className="absolute top-[30%] left-[15%] w-20 h-20 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent)', animationDelay: '0s' }} />
          <div className="absolute bottom-[25%] right-[20%] w-28 h-28 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.03) 0%, transparent)', animationDelay: '2s' }} />
          <div className="absolute top-[60%] left-[8%] w-16 h-16 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.02) 0%, transparent)', animationDelay: '4s' }} />

          {personaOrbs.map(p => (
            <div
              key={p.id}
              className="absolute rounded-full pointer-events-none"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                background: 'radial-gradient(circle, rgba(212,168,67,0.03) 0%, transparent)',
                animation: `float-slow ${p.duration} ease-in-out ${p.delay} infinite`,
                opacity: p.opacity,
              }}
            />
          ))}

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 50%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 9: Mystery ═══════ */}
      {current === 9 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #060811 0%, #0D1117 30%, #1A1F2E 60%, #0D1117 100%)' }}>
          <div className="absolute inset-0 flex items-center justify-center scale-150">
            <div
              className="w-[700px] h-[700px] rounded-full border border-accent/5"
              style={{ animation: 'spin-slow 20s linear infinite' }}
            />
            <div
              className="absolute w-[500px] h-[500px] rounded-full border border-accent/3"
              style={{ animation: 'spin-slow-reverse 25s linear infinite' }}
            />
            <div
              className="absolute w-[300px] h-[300px] rounded-full border border-dashed border-accent/5"
              style={{ animation: 'spin-slow 15s linear infinite' }}
            />
          </div>

          <div className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at center, transparent 30%, rgba(6,8,17,0.6) 100%)' }}
          />

          <div className="absolute top-[18%] left-[20%] text-accent/5 text-2xl select-none font-bold"
            style={{ animation: 'float-slow 7s ease-in-out infinite' }}>?</div>
          <div className="absolute bottom-[22%] right-[18%] text-accent/4 text-xl select-none font-bold"
            style={{ animation: 'float-slow 8s ease-in-out 2s infinite' }}>✦</div>
          <div className="absolute top-[60%] left-[75%] text-accent/4 text-lg select-none"
            style={{ animation: 'float-slow 6s ease-in-out 4s infinite' }}>◇</div>
          <div className="absolute top-[30%] right-[25%] text-accent/4 text-2xl select-none"
            style={{ animation: 'float-left 9s ease-in-out 1s infinite' }}>♟</div>

          <div className="absolute top-[20%] left-[30%] w-20 h-20 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent)', animationDelay: '0s' }}
          />
          <div className="absolute bottom-[25%] right-[25%] w-24 h-24 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent)', animationDelay: '2s' }}
          />
          <div className="absolute top-[45%] left-[50%] w-16 h-16 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.03) 0%, transparent)', animationDelay: '3.5s' }}
          />
        </div>
      )}

      {/* ═══════ Slide 10: Share Card ═══════ */}
      {current === 10 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #0A0D14 0%, #141A28 40%, #1C2A40 70%, #0D1117 100%)' }}>
          <div
            className="absolute top-0 right-0 w-1/2 h-1/2 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 80% 20%, rgba(212,168,67,0.05) 0%, transparent 50%)' }}
          />
          <div
            className="absolute bottom-0 left-0 w-1/2 h-1/2 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 20% 80%, rgba(212,168,67,0.03) 0%, transparent 50%)' }}
          />

          <div
            className="absolute top-1/3 left-0 w-full h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 10%, rgba(212,168,67,0.04) 30%, rgba(212,168,67,0.04) 70%, transparent 90%)' }}
          />

          <div
            className="absolute bottom-1/3 left-0 w-full h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 20%, rgba(212,168,67,0.02) 50%, transparent 80%)' }}
          />
        </div>
      )}
    </div>
  );
}
