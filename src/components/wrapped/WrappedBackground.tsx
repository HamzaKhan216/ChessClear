'use client';

import React, { useEffect, useState, useMemo } from 'react';

interface Props {
  current: number;
}

export default function WrappedBackground({ current }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Particle configs – useMemo to keep stable across re-renders
  const slide0Particles = useMemo(() =>
    Array.from({ length: 35 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 6}s`,
      duration: `${4 + Math.random() * 5}s`,
      size: `${6 + Math.random() * 10}px`,
      color: ['#D4A843', '#E8C060', '#A07830', '#FFFFFF', '#1C2333'][Math.floor(Math.random() * 5)],
    })), []);

  const slide2Particles = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: '50%',
      delay: `${Math.random() * 3}s`,
      duration: `${1.5 + Math.random() * 2.5}s`,
      size: `${2 + Math.random() * 5}px`,
      angle: `${Math.random() * 360}deg`,
    })), []);

  const slide3Particles = useMemo(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 120 - 10}%`,
      delay: `${Math.random() * 2.5}s`,
      duration: `${0.7 + Math.random() * 0.8}s`,
      size: `${1 + Math.random() * 2}px`,
    })), []);

  const slide4Particles = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: `${Math.random() * 5}s`,
      duration: `${1.5 + Math.random() * 3.5}s`,
      size: `${1.5 + Math.random() * 3}px`,
      angle: `${10 + Math.random() * 80}%`,
    })), []);

  const slide5Particles = useMemo(() =>
    Array.from({ length: 35 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 4}s`,
      duration: `${2.5 + Math.random() * 3}s`,
      size: `${3 + Math.random() * 7}px`,
      color: ['#D4A843', '#E8C060', '#FFD700', '#FFF8DC'][Math.floor(Math.random() * 4)],
    })), []);

  if (!mounted) {
    return <div className="absolute inset-0 bg-background z-0 pointer-events-none" />;
  }

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-background">

      {/* ═══════ Slide 0: Year in Numbers ═══════ */}
      {current === 0 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #0A0D14 0%, #0F131E 30%, #141A28 70%, #0A0D14 100%)' }}>
          {/* Spinning golden rays */}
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

          {/* Confetti — hidden until animation starts via keyframe */}
          {slide0Particles.map(p => (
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

          {/* Glow core */}
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(212,168,67,0.07) 0%, transparent 60%)',
            }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 70%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 1: Chess DNA / Openings ═══════ */}
      {current === 1 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #080B12 0%, #111827 40%, #1C2538 70%, #0F1722 100%)' }}>
          {/* Cyber grid */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(rgba(212, 168, 67, 0.06) 1px, transparent 1px),
                                linear-gradient(90deg, rgba(212, 168, 67, 0.06) 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
              animation: 'grid-pan 15s linear infinite',
              opacity: 0.5,
            }}
          />

          {/* Corner accents */}
          <div className="absolute top-0 left-0 w-48 h-48"
            style={{ background: 'radial-gradient(circle at top left, rgba(212,168,67,0.06), transparent 60%)' }}
          />
          <div className="absolute bottom-0 right-0 w-48 h-48"
            style={{ background: 'radial-gradient(circle at bottom right, rgba(212,168,67,0.06), transparent 60%)' }}
          />

          {/* Floating pieces */}
          <div className="absolute top-[15%] left-[8%] text-6xl opacity-[0.05] animate-float-drift select-none" style={{ color: '#D4A843' }}>♞</div>
          <div className="absolute bottom-[25%] right-[10%] text-7xl opacity-[0.05] select-none" style={{ color: '#D4A843', animation: 'float-drift 16s ease-in-out 2s infinite' }}>♛</div>
          <div className="absolute top-[55%] left-[75%] text-5xl opacity-[0.04] select-none" style={{ color: '#D4A843', animation: 'float-drift 14s ease-in-out 4s infinite' }}>♟</div>
          <div className="absolute bottom-[15%] left-[30%] text-6xl opacity-[0.04] select-none" style={{ color: '#D4A843', animation: 'float-drift 18s ease-in-out 1s infinite' }}>♜</div>

          {/* Subtle line art */}
          <div className="absolute top-[30%] right-[5%] w-32 h-[1px] bg-gradient-to-r from-transparent via-accent/10 to-transparent" />
          <div className="absolute bottom-[40%] left-[5%] w-24 h-[1px] bg-gradient-to-r from-transparent via-accent/10 to-transparent" />
        </div>
      )}

      {/* ═══════ Slide 2: Time Control ═══════ */}
      {current === 2 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #05070A 0%, #0A0E17 50%, #070A0F 100%)' }}>
          {/* Vignette */}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at center, transparent 25%, #05070A 95%)', zIndex: 1 }} />

          {/* Warp stars */}
          {slide2Particles.map(p => (
            <div
              key={p.id}
              className="absolute top-1/2 left-1/2 rounded-full"
              style={{
                width: p.size,
                height: p.size,
                background: 'linear-gradient(to right, #FFFFFF, #D4A843)',
                transformOrigin: '0 0',
                animation: `warp-speed ${p.duration} cubic-bezier(0.1, 0.6, 0.2, 1) ${p.delay} infinite`,
                transform: `rotate(${p.angle})`,
                boxShadow: '0 0 4px rgba(212,168,67,0.3)',
              }}
            />
          ))}

          {/* Scanlines */}
          <div
            className="absolute inset-0 z-[1]"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(212,168,67,0.015) 2px, rgba(212,168,67,0.015) 4px)',
            }}
          />

          {/* Central glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full animate-pulse z-[1]"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, transparent 60%)' }}
          />

          {/* Time rings — subtle glow, no visible borders */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 z-[1] pointer-events-none"
            style={{
              background: 'radial-gradient(circle, transparent 47%, rgba(212,168,67,0.03) 48%, transparent 50%)',
              animation: 'spin-slow 30s linear infinite',
            }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 z-[1] pointer-events-none"
            style={{
              background: 'radial-gradient(circle, transparent 48%, rgba(212,168,67,0.02) 49%, transparent 51%)',
              animation: 'spin-slow-reverse 40s linear infinite',
            }}
          />
        </div>
      )}

      {/* ═══════ Slide 3: Highs & Lows ═══════ */}
      {current === 3 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #06080E 0%, #0C101C 40%, #111827 70%, #0A0D14 100%)' }}>
          {/* Subtle atmospheric glow — no hard edges */}
          <div className="absolute top-[15%] left-[25%] w-48 h-32 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse, rgba(212,168,67,0.03) 0%, transparent 60%)' }}
          />

          {/* Cloud layers */}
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

          {/* Rain — hidden until animation kicks in */}
          {slide3Particles.map(p => (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: p.left,
                top: '-40px',
                width: p.size,
                height: '35px',
                background: 'linear-gradient(to bottom, transparent, rgba(212,168,67,0.2))',
                animation: `rain-fall ${p.duration} linear ${p.delay} infinite`,
                opacity: 0,
                transform: 'translateY(-30px)',
              }}
            />
          ))}

          {/* Bottom gradient */}
          <div className="absolute bottom-0 inset-x-0 h-24" style={{ background: 'linear-gradient(to top, #0A0D14, transparent)' }} />

          {/* Side light */}
          <div className="absolute top-[40%] right-0 w-32 h-64"
            style={{ background: 'radial-gradient(ellipse at right, rgba(212,168,67,0.04), transparent)', transform: 'translateX(50%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 4: Night Owl ═══════ */}
      {current === 4 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #030509 0%, #070B14 30%, #0C1422 60%, #0F1A2D 100%)' }}>
          {/* Moon glow */}
          <div className="absolute top-[8%] right-[12%] w-48 h-48 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.06) 0%, transparent 60%)' }}
          />
          <div className="absolute top-[10%] right-[14%] w-28 h-28 rounded-full border border-accent/10"
            style={{ boxShadow: '0 0 30px rgba(212,168,67,0.08)' }}
          />

          {/* Stars */}
          {slide4Particles.map(p => (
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
                boxShadow: `0 0 ${parseFloat(p.size) * 2}px rgba(212,168,67,0.3)`,
                opacity: 0.6,
              }}
            />
          ))}

          {/* Horizon glow */}
          <div className="absolute bottom-0 inset-x-0 h-32"
            style={{ background: 'linear-gradient(to top, #0F1A2D, transparent)' }}
          />

          {/* Silhouette mountains */}
          <div className="absolute bottom-0 inset-x-0 h-16"
            style={{ background: 'linear-gradient(to top, rgba(3,5,9,0.8), transparent)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 5: Best Win ═══════ */}
      {current === 5 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #0C101C 0%, #141A28 30%, #1C2538 60%, #141A28 100%)' }}>
          {/* Shockwave rings */}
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

          {/* Rising sparks */}
          {slide5Particles.map(p => (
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

          {/* Central trophy halo */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, transparent 60%)' }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full animate-glow-pulse"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 70%)' }}
          />

          {/* Subtle corner rays */}
          <div className="absolute top-[20%] left-[15%] w-24 h-[1px] bg-gradient-to-r from-transparent via-accent/15 to-transparent" />
          <div className="absolute top-[20%] right-[15%] w-24 h-[1px] bg-gradient-to-r from-transparent via-accent/15 to-transparent" />
        </div>
      )}

      {/* ═══════ Slide 6: Persona ═══════ */}
      {current === 6 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #080A12 0%, #111827 40%, #1A2340 70%, #0D1117 100%)' }}>
          {/* Soft radial glow — no conic lines, no hard mask edges */}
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

          {/* Core glow — smooth, no pulse ring */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent 50%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 7: Soulmate ═══════ */}
      {current === 7 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(150deg, #080B14 0%, #121A2E 40%, #1A2540 70%, #0F1722 100%)' }}>
          {/* Constellation dots */}
          <div className="absolute top-[15%] left-[20%] w-2 h-2 rounded-full bg-accent/10 animate-pulse" style={{ animationDelay: '0s', animationDuration: '3s' }} />
          <div className="absolute top-[25%] left-[35%] w-1.5 h-1.5 rounded-full bg-accent/8 animate-pulse" style={{ animationDelay: '1s', animationDuration: '4s' }} />
          <div className="absolute top-[10%] left-[55%] w-2 h-2 rounded-full bg-accent/10 animate-pulse" style={{ animationDelay: '2s', animationDuration: '3.5s' }} />
          <div className="absolute top-[30%] left-[70%] w-1 h-1 rounded-full bg-accent/8 animate-pulse" style={{ animationDelay: '0.5s', animationDuration: '4.5s' }} />
          <div className="absolute top-[20%] left-[80%] w-1.5 h-1.5 rounded-full bg-accent/10 animate-pulse" style={{ animationDelay: '1.5s', animationDuration: '3s' }} />

          {/* Connection lines */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.02]" viewBox="0 0 400 400">
            <line x1="80" y1="60" x2="140" y2="100" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="140" y1="100" x2="220" y2="40" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="220" y1="40" x2="280" y2="80" stroke="#D4A843" strokeWidth="0.5" />
            <line x1="280" y1="80" x2="320" y2="120" stroke="#D4A843" strokeWidth="0.5" />
          </svg>

          {/* Ambient glow */}
          <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 60%)' }}
          />
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.03) 0%, transparent 60%)' }}
          />
        </div>
      )}

      {/* ═══════ Slide 8: Mystery ═══════ */}
      {current === 8 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #060811 0%, #0D1117 30%, #1A1F2E 60%, #0D1117 100%)' }}>
          {/* Spinning mystery rings */}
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

          {/* Fog */}
          <div className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at center, transparent 30%, rgba(6,8,17,0.6) 100%)' }}
          />

          {/* Subtle pulsing orbs */}
          <div className="absolute top-[20%] left-[30%] w-16 h-16 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.05) 0%, transparent)', animationDelay: '0s' }}
          />
          <div className="absolute bottom-[25%] right-[25%] w-20 h-20 rounded-full animate-breath-scale"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent)', animationDelay: '2s' }}
          />
        </div>
      )}

      {/* ═══════ Slide 9: Share Card ═══════ */}
      {current === 9 && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #0A0D14 0%, #141A28 40%, #1C2A40 70%, #0D1117 100%)' }}>
          {/* Soft corner ambient lights — no rounded divs, no hard edges */}
          <div
            className="absolute top-0 right-0 w-1/2 h-1/2 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 80% 20%, rgba(212,168,67,0.05) 0%, transparent 50%)' }}
          />
          <div
            className="absolute bottom-0 left-0 w-1/2 h-1/2 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 20% 80%, rgba(212,168,67,0.03) 0%, transparent 50%)' }}
          />

          {/* Horizontal accent line — subtle, no circles */}
          <div
            className="absolute top-1/3 left-0 w-full h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 10%, rgba(212,168,67,0.04) 30%, rgba(212,168,67,0.04) 70%, transparent 90%)' }}
          />
        </div>
      )}
    </div>
  );
}
