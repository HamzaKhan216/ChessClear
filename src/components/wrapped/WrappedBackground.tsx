'use client';

import React, { useEffect, useState } from 'react';

interface Props {
  current: number;
}

interface Particle {
  id: number;
  left: string;
  delay: string;
  duration: string;
  size: string;
  color?: string;
  angle?: string;
}

export default function WrappedBackground({ current }: Props) {
  const [mounted, setMounted] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Generate particles on mount and when slide changes to prevent Next.js hydration mismatch
  useEffect(() => {
    if (!mounted) return;

    // Reset particles
    setParticles([]);

    // Generate specific particles based on current slide
    if (current === 0) {
      // Confetti
      const list: Particle[] = Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 5}s`,
        duration: `${3 + Math.random() * 4}s`,
        size: `${6 + Math.random() * 10}px`,
        color: ['#D4A843', '#E8C060', '#A07830', '#FFFFFF', '#1C2333'][Math.floor(Math.random() * 5)],
      }));
      setParticles(list);
    } else if (current === 2) {
      // Warp speed stars
      const list: Particle[] = Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: '50%',
        delay: `${Math.random() * 3}s`,
        duration: `${1.5 + Math.random() * 2}s`,
        size: `${2 + Math.random() * 4}px`,
        angle: `${Math.random() * 360}deg`,
      }));
      setParticles(list);
    } else if (current === 3) {
      // Rain streams
      const list: Particle[] = Array.from({ length: 40 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 120 - 10}%`,
        delay: `${Math.random() * 2}s`,
        duration: `${0.8 + Math.random() * 0.7}s`,
        size: `${Math.random() * 2 + 1}px`,
      }));
      setParticles(list);
    } else if (current === 4) {
      // Twinkling stars
      const list: Particle[] = Array.from({ length: 45 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 4}s`,
        duration: `${1.5 + Math.random() * 3}s`,
        size: `${1.5 + Math.random() * 2.5}px`,
        angle: `${10 + Math.random() * 80}%`, // repurposed as top property
      }));
      setParticles(list);
    } else if (current === 5) {
      // Spark sparkles rising
      const list: Particle[] = Array.from({ length: 25 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 3}s`,
        duration: `${2.5 + Math.random() * 2.5}s`,
        size: `${3 + Math.random() * 6}px`,
      }));
      setParticles(list);
    }
  }, [current, mounted]);

  if (!mounted) {
    return <div className="absolute inset-0 bg-background z-0 pointer-events-none" />;
  }

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-background">
      {/* Slide 0: Year in Numbers -> Spinning Gold Rays & Falling Gold Confetti */}
      {current === 0 && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D1117] to-[#121822]">
          {/* Spinning radial ray overlay */}
          <div className="absolute inset-0 flex items-center justify-center scale-150">
            <div 
              className="w-[800px] h-[800px] opacity-[0.08] animate-spin-slow"
              style={{
                backgroundImage: 'repeating-conic-gradient(from 0deg, var(--accent) 0deg 15deg, transparent 15deg 30deg)',
                maskImage: 'radial-gradient(circle, black 30%, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(circle, black 30%, transparent 70%)',
              }}
            />
          </div>

          {/* Falling Confetti */}
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute top-0 rounded-sm"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                animation: `confetti-fall ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}

          {/* Centered slow breathing aura */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        </div>
      )}

      {/* Slide 1: Chess DNA / Openings -> Cyber Grid & Floating Gold Chess Vectors */}
      {current === 1 && (
        <div className="absolute inset-0 bg-gradient-to-tr from-[#0D1117] via-[#161B22] to-[#1C2333]">
          {/* Cyber Panning Grid */}
          <div 
            className="absolute inset-0 opacity-[0.05] animate-grid-pan"
            style={{
              backgroundImage: `linear-gradient(rgba(212, 168, 67, 0.15) 1px, transparent 1px), 
                                linear-gradient(90deg, rgba(212, 168, 67, 0.15) 1px, transparent 1px)`,
              backgroundSize: '45px 45px',
            }}
          />

          {/* Golden Ambient Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-accent/[0.04] via-transparent to-transparent" />

          {/* Floating chess pieces */}
          <div className="absolute top-[20%] left-[10%] text-6xl text-accent/[0.04] animate-float-left select-none">♞</div>
          <div className="absolute bottom-[30%] right-[12%] text-7xl text-accent/[0.04] animate-float-right select-none">♛</div>
          <div className="absolute top-[60%] left-[80%] text-5xl text-accent/[0.03] animate-float-slow select-none">♟</div>
          <div className="absolute bottom-[10%] left-[25%] text-6xl text-accent/[0.03] animate-float-slow select-none">♜</div>
        </div>
      )}

      {/* Slide 2: Time Control / Your Format -> Warp Speed space & Retro Gold Scanlines */}
      {current === 2 && (
        <div className="absolute inset-0 bg-[#070A0F]">
          {/* Outer glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_30%,_#070A0F_95%)] z-10" />

          {/* Warp Star Particles */}
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute top-1/2 left-1/2 w-[3px] h-[3px] rounded-full bg-gradient-to-r from-white to-accent"
              style={{
                transformOrigin: '0 0',
                animation: `warp-speed ${p.duration} cubic-bezier(0.1, 0.6, 0.2, 1) ${p.delay} infinite`,
                transform: `rotate(${p.angle}) translate3d(0, 0, 0)`,
              }}
            />
          ))}

          {/* Scanning gold overlays */}
          <div 
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, var(--accent), var(--accent) 2px, transparent 2px, transparent 4px)',
            }}
          />

          {/* Glowing central warp core */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-accent/[0.06] rounded-full blur-2xl animate-pulse" />
        </div>
      )}

      {/* Slide 3: Highs & Lows / Streaks -> Rain Storm & Sudden Soft Gold Lightning Flashes */}
      {current === 3 && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#080B11] to-[#121620]">
          {/* Thunder Light Overlay */}
          <div className="absolute inset-0 bg-accent/25 z-10 pointer-events-none opacity-0 animate-thunder" />

          {/* Drifting Clouds */}
          <div className="absolute top-0 inset-x-0 h-44 bg-gradient-to-b from-black/40 via-transparent to-transparent opacity-60" />
          <div 
            className="absolute top-[-10%] left-0 w-[200%] h-48 opacity-[0.04] mix-blend-screen"
            style={{
              backgroundImage: 'radial-gradient(ellipse at top, var(--accent) 0%, transparent 60%)',
              animation: 'drift 28s linear infinite',
            }}
          />

          {/* Streaming Diagonal Gold Rain Drops */}
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute bg-gradient-to-b from-transparent to-accent/30 rounded-full"
              style={{
                left: p.left,
                width: p.size,
                height: '40px',
                animation: `rain-fall ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}

          {/* Bottom shadow gradient */}
          <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-background to-transparent" />
        </div>
      )}

      {/* Slide 4: Night Owl -> Twinkling Gold Stars & Navy Glowing Moon Core */}
      {current === 4 && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070A] via-[#090D16] to-[#101524]">
          {/* Glowing crescent core in top-right */}
          <div className="absolute top-[10%] right-[10%] w-36 h-36 rounded-full bg-accent/[0.04] blur-xl animate-pulse" />
          <div className="absolute top-[12%] right-[12%] w-24 h-24 rounded-full border border-accent/10 opacity-30 shadow-[0_0_20px_rgba(212,168,67,0.1)]" />

          {/* Twinkling Gold Stars */}
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute rounded-full bg-accent/80"
              style={{
                left: p.left,
                top: p.angle, // using angle as randomized top offset
                width: p.size,
                height: p.size,
                animation: `pulse ${p.duration} ease-in-out ${p.delay} infinite`,
                boxShadow: '0 0 6px rgba(212, 168, 67, 0.4)',
              }}
            />
          ))}

          {/* Floating silhouette silhouettes */}
          <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-[#05070A] to-transparent opacity-90" />
        </div>
      )}

      {/* Slide 5: Finest Hour / Best Win -> Gold Shockwaves & Rising Sparks */}
      {current === 5 && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F131C] to-[#0D1117]">
          {/* Shockwave Rings */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div 
              className="absolute w-40 h-40 border-[2px] border-accent/40 rounded-full opacity-0 pointer-events-none"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 0s infinite' }}
            />
            <div 
              className="absolute w-40 h-40 border-[1.5px] border-accent/30 rounded-full opacity-0 pointer-events-none"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 1.2s infinite' }}
            />
            <div 
              className="absolute w-40 h-40 border-[1px] border-accent/20 rounded-full opacity-0 pointer-events-none"
              style={{ animation: 'shockwave-out 3.5s cubic-bezier(0.1, 0.8, 0.3, 1) 2.4s infinite' }}
            />
          </div>

          {/* Rising Sparks — use spark-rise keyframe (upward motion) instead of mixing animationDirection */}
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute rounded-full bg-gradient-to-t from-accent to-[#E8C060]"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                bottom: '-20px',
                animation: `spark-rise ${p.duration} linear ${p.delay} infinite`,
                boxShadow: '0 0 6px rgba(212, 168, 67, 0.5)',
              }}
            />
          ))}

          {/* Central trophy halo */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-accent/[0.07] rounded-full blur-3xl" />
        </div>
      )}

      {/* Slide 6: Your Persona -> Cosmic Helix Ray Swirl */}
      {current === 6 && (
        <div className="absolute inset-0 bg-gradient-to-tr from-[#0B0D13] via-[#161B22] to-[#1C2333]">
          {/* Swirling space ray galaxy */}
          <div className="absolute inset-0 flex items-center justify-center scale-[1.3]">
            {/* Outer ring — spins clockwise using spin-slow */}
            <div 
              className="w-[900px] h-[900px] opacity-[0.07]"
              style={{
                backgroundImage: 'repeating-conic-gradient(from 0deg, var(--accent) 0deg 8deg, transparent 8deg 24deg)',
                maskImage: 'radial-gradient(circle, black 25%, transparent 65%)',
                WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 65%)',
                animation: 'spin-slow 32s linear 0s infinite',
              }}
            />
            {/* Inner ring — spins counter-clockwise using spin-slow-reverse */}
            <div 
              className="absolute w-[600px] h-[600px] opacity-[0.04]"
              style={{
                backgroundImage: 'repeating-conic-gradient(from 45deg, var(--accent) 0deg 12deg, transparent 12deg 28deg)',
                maskImage: 'radial-gradient(circle, black 15%, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(circle, black 15%, transparent 70%)',
                animation: 'spin-slow-reverse 24s linear 0s infinite',
              }}
            />
          </div>

          {/* Stellar gold dust core */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-accent/[0.05] rounded-full blur-3xl animate-pulse" />
        </div>
      )}

      {/* Slide 7: Share Card / Final -> Ambient Golden Vignette Mesh */}
      {current === 7 && (
        <div className="absolute inset-0 bg-gradient-to-tr from-[#0D1117] via-[#161B22] to-[#243048]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--accent-glow),_transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_rgba(212,168,67,0.06),_transparent_45%)]" />
          
          {/* Subtle slow floating particle mesh */}
          <div className="absolute top-[25%] left-[20%] w-4 h-4 bg-accent/[0.04] rounded-full animate-ping pointer-events-none" style={{ animationDuration: '4s' }} />
          <div className="absolute bottom-[25%] right-[20%] w-6 h-6 bg-accent/[0.03] rounded-full animate-ping pointer-events-none" style={{ animationDuration: '6s' }} />
        </div>
      )}
    </div>
  );
}
