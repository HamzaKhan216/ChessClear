'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Lens from '@/components/svg/lens'
import Star from '@/components/svg/star'

const FLOATING_PIECES = ['♟', '♞', '♝', '♜', '♛', '♚']

const FEATURES = [
  {
    title: 'Analyze',
    description: 'Deep game analysis with Stockfish. Review every move, find blunders, and learn from your mistakes.',
    href: '/analyze',
    icon: '♛',
    gradient: 'from-accent/20 via-accent/5 to-transparent',
  },
  {
    title: 'Play Bots',
    description: 'Test your skills against AI opponents at any strength. From beginner to grandmaster level.',
    href: '/play',
    icon: '♞',
    gradient: 'from-highlightBrilliant/20 via-highlightBrilliant/5 to-transparent',
  },
  {
    title: 'Puzzles',
    description: 'Sharpen your tactics with curated puzzles. Train pattern recognition and climb the rating ladder.',
    href: '/puzzles',
    icon: '♝',
    gradient: 'from-highlightBest/20 via-highlightBest/5 to-transparent',
  },
  {
    title: 'Wrapped',
    description: 'Your year in chess relived. Every game, every streak, every brilliant move — beautifully presented.',
    href: '/wrapped',
    icon: '♚',
    gradient: 'from-highlightGreat/20 via-highlightGreat/5 to-transparent',
  },
]

export default function Home() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const piecePositions = useMemo(() =>
    FLOATING_PIECES.map((piece) => ({
      piece,
      top: `${5 + Math.random() * 85}%`,
      left: `${5 + Math.random() * 85}%`,
      delay: `${Math.random() * 8}s`,
      duration: `${28 + Math.random() * 18}s`,
      size: `${3 + Math.random() * 4}rem`,
      opacity: 0.06 + Math.random() * 0.1,
    })), [])

  if (!mounted) {
    return <main className="flex-1 flex flex-col items-center justify-center bg-background h-full w-full" />
  }

  return (
    <main className="flex-1 flex flex-col items-center bg-background h-full w-full overflow-y-auto relative select-none pt-12 sm:pt-16">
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
            textShadow: '0 0 30px rgba(212,168,67,0.1)',
          }}
        >
          {p.piece}
        </div>
      ))}

      {/* ── Ambient Golden Glows ── */}
      <div
        className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(212,168,67,0.06) 0%, transparent 60%)',
        }}
      />
      <div
        className="absolute bottom-0 right-[10%] w-[400px] h-[400px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 60%)',
        }}
      />
      <div
        className="absolute top-[60%] left-[5%] w-[300px] h-[300px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(33,38,45,0.5) 0%, transparent 60%)',
        }}
      />

      {/* ── Subtle Grid Pattern ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(212, 168, 67, 0.5) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(212, 168, 67, 0.5) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* ── Content ── */}
      <div className="relative z-10 flex flex-col items-center gap-12 w-full max-w-5xl px-6 py-12">
        {/* Hero */}
        <div
          className="flex flex-col items-center gap-5 text-center"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(30px)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Logo mark */}
          <div className="flex items-center justify-center mb-1">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-full animate-glow-pulse"
                style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.12) 0%, transparent 70%)' }}
              />
              <Image
                draggable={false}
                height={64}
                width={64}
                alt="The Chess Room"
                src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`}
                className="relative select-none"
                priority
              />
            </div>
          </div>

          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl font-bold leading-tight tracking-tight">
            <span className="gradient-gold-text">The Chess Room</span>
          </h1>

          <p className="text-foregroundGrey text-lg sm:text-xl max-w-lg leading-relaxed">
            A sanctuary for chess improvement. Analyze your games, solve puzzles, challenge bots, and relive your year — all free, all beautiful.
          </p>

          <div className="flex flex-row gap-3 mt-2">
            <Link
              href="/analyze"
              className="h-12 sm:h-14 px-5 sm:px-8 rounded-borderExtraRoundness text-base sm:text-lg font-extrabold whitespace-nowrap
                         bg-backgroundBoxBoxHighlighted hover:bg-backgroundBoxBoxHighlightedHover
                         transition-all duration-150 ease-out active:scale-[0.98]
                         flex items-center justify-center gap-2 shadow-lg shadow-accent/10"
            >
              <Lens class="fill-background shrink-0" size={20} />
              Start Analyzing
            </Link>
            <Link
              href="/puzzles"
              className="h-12 sm:h-14 px-5 sm:px-8 rounded-borderExtraRoundness text-base sm:text-lg font-bold whitespace-nowrap
                         border border-border hover:border-borderHighlighted
                         bg-backgroundBox hover:bg-backgroundBoxHover
                         transition-all duration-150 ease-out active:scale-[0.98]
                         flex items-center justify-center gap-2 text-foregroundGrey hover:text-foregroundHighlighted"
            >
              <Star class="fill-foregroundGrey shrink-0" size={18} />
              Solve Puzzles
            </Link>
          </div>
        </div>

        {/* Feature Cards */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-4xl"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(30px)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s',
          }}
        >
          {FEATURES.map((feature, i) => (
            <Link
              key={feature.title}
              href={feature.href}
              className="group relative flex flex-col gap-3 p-6 rounded-borderExtraRoundness
                         bg-backgroundBox border border-neutral-800
                         hover:border-borderHighlighted/30
                         transition-all duration-200 ease-out
                         hover:bg-backgroundBoxHover active:scale-[0.98]
                         overflow-hidden"
            >
              {/* Gradient overlay */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{
                  background: `linear-gradient(135deg, ${feature.gradient})`,
                }}
              />

              <div className="relative z-10 flex flex-row items-center gap-3">
                <span className="text-3xl select-none">{feature.icon}</span>
                <h2 className="font-display text-2xl font-bold text-foreground group-hover:text-foregroundHighlighted transition-colors">
                  {feature.title}
                </h2>
              </div>

              <p className="relative z-10 text-foregroundGrey text-sm leading-relaxed">
                {feature.description}
              </p>

              <div className="relative z-10 flex flex-row items-center gap-1 text-xs font-bold text-foregroundGrey group-hover:text-foregroundHighlighted transition-colors mt-1">
                <span>Explore {feature.title}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom tagline */}
        <div
          className="text-center"
          style={{
            opacity: mounted ? 1 : 0,
            transition: 'opacity 1s ease 0.6s',
          }}
        >
          <p className="text-foregroundGrey/50 text-xs font-mono tracking-[0.2em]">
            FREE &bull; OPEN &bull; BEAUTIFUL
          </p>
        </div>
      </div>
    </main>
  )
}
