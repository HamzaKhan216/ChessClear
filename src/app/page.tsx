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

const FAQ = [
  {
    q: 'Is ChessClear completely free?',
    a: 'Yes — every feature is free, forever. No subscription, no hidden fees, no account required. Just open the app and start playing or analyzing.',
  },
  {
    q: 'How does the game analysis work?',
    a: 'ChessClear uses Stockfish, the world\'s strongest open-source chess engine. It evaluates every position in your game, classifying each move as Brilliant, Great, Best, Good, Inaccuracy, Mistake, or Blunder — with explanations for each.',
  },
  {
    q: 'Can I analyze games from Chess.com or Lichess?',
    a: 'Yes. Enter your username from either platform, and your recent games will be imported automatically. You can also paste any PGN directly to analyze a specific game.',
  },
  {
    q: 'Do I need to create an account?',
    a: 'No account is required. ChessClear works entirely in your browser. Your settings and preferences are saved locally on your device.',
  },
  {
    q: 'What is Chess Wrapped?',
    a: 'Chess Wrapped is a personalized year-in-review for your chess activity. Connect your Chess.com or Lichess account to see your total games, win rates, favorite openings, best wins, streaks, and more — in a beautifully designed format you can share.',
  },
  {
    q: 'How hard are the puzzles?',
    a: 'Puzzles range from beginner to grandmaster difficulty. The system tracks your rating and adjusts puzzle difficulty to your level. Puzzle Rush mode adds a time challenge for those who want an extra test.',
  },
  {
    q: 'Can I play against other humans?',
    a: 'ChessClear focuses on single-player improvement tools: analysis, puzzles, and bots. For live multiplayer games, we recommend Chess.com or Lichess — both integrate directly with our analysis tools.',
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

  return (
    <main className="flex-1 flex flex-col items-center bg-background h-full w-full overflow-y-auto relative select-none pt-12 sm:pt-16">
      {/* ── Floating Chess Pieces (client-only to avoid hydration mismatch) ── */}
      {mounted && piecePositions.map((p, i) => (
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
        style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.06) 0%, transparent 60%)' }}
      />
      <div
        className="absolute bottom-0 right-[10%] w-[400px] h-[400px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.04) 0%, transparent 60%)' }}
      />
      <div
        className="absolute top-[60%] left-[5%] w-[300px] h-[300px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(33,38,45,0.5) 0%, transparent 60%)' }}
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
        <div className="flex flex-col items-center gap-5 text-center">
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
                alt="ChessClear"
                src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`}
                className="relative select-none"
                priority
              />
            </div>
          </div>

          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl font-bold leading-tight tracking-tight">
            <span className="gradient-gold-text">ChessClear</span>
          </h1>

          <p className="text-foregroundGrey text-lg sm:text-xl max-w-lg leading-relaxed">
            A sanctuary for chess improvement. Analyze your games, solve puzzles, challenge bots, and relive your year — all free, all beautiful.
          </p>

          <div className="flex flex-row flex-wrap justify-center gap-3 mt-2">
            <Link
              href="/analyze"
              className="btn-primary h-12 sm:h-14 px-5 sm:px-8 text-base sm:text-lg"
            >
              <Lens class="fill-background shrink-0" size={20} />
              Start Analyzing
            </Link>
            <Link
              href="/puzzles"
              className="btn-secondary h-12 sm:h-14 px-5 sm:px-8 text-base sm:text-lg"
            >
              <Star class="fill-foregroundGrey shrink-0" size={18} />
              Solve Puzzles
            </Link>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-4xl">
          {FEATURES.map((feature) => (
            <Link
              key={feature.title}
              href={feature.href}
              className="card-lg-interactive group relative flex flex-col gap-3 p-6 overflow-hidden"
            >
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `linear-gradient(135deg, ${feature.gradient})` }}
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

        {/* ── About Section (SEO content) ── */}
        <section className="w-full max-w-4xl border-t border-border pt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-6">
            Your Free Chess Improvement Platform
          </h2>
          <div className="prose prose-invert max-w-none space-y-4 text-foregroundGrey leading-relaxed text-base sm:text-[0.95rem]">
            <p>
              ChessClear is a free, open-source chess analysis platform designed for players of every skill level — from beginners learning their first openings to experienced players sharpening their game for tournament play. Unlike premium services that lock essential features behind paywalls, ChessClear provides powerful, professional-grade chess tools completely free of charge, with no account required.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Powerful Game Analysis Powered by Stockfish</h3>
            <p>
              At the heart of ChessClear is its analysis engine, powered by Stockfish — the world&apos;s strongest open-source chess engine. When you analyze a game, Stockfish evaluates every position and classifies each move: Brilliant, Great, Best, Good, Inaccuracy, Mistake, or Blunder. Each annotation comes with a clear explanation so you understand not just what the best move was, but why it was better.
            </p>
            <p>
              Import games directly from Chess.com or Lichess using your username, or paste any PGN to analyze a specific game. The interactive board lets you replay moves at your own pace, compare your choices against Stockfish&apos;s top recommendations, and explore alternative lines to see how the game could have unfolded differently. The accuracy score for each player gives you a clear snapshot of overall game quality.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Tactical Puzzles to Sharpen Your Chess</h3>
            <p>
              Chess improvement is built on pattern recognition, and ChessClear&apos;s puzzle system trains exactly that. With thousands of curated tactical puzzles — pins, forks, discovered attacks, back-rank mates, and endgame studies — you&apos;ll develop the ability to spot winning combinations in your own games. The built-in rating system tracks your progress and adjusts puzzle difficulty to match your current level. Puzzle Rush mode adds a speed challenge, throwing rapid-fire puzzles at you to test accuracy under pressure.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Play Against AI Bots at Any Strength</h3>
            <p>
              Whether you want a relaxed game or an intense battle to push your limits, ChessClear&apos;s bot system has an opponent for you. AI bots range from beginner-friendly to grandmaster-level strength, each with its own personality and playing style. After your game, analyze it instantly with Stockfish to review every decision and understand where you won or lost the advantage.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Chess Wrapped: Relive Your Year in Chess</h3>
            <p>
              Chess Wrapped gives you a beautiful, personalized summary of your chess year. Connect your Chess.com or Lichess account to see your total games played, win rates, favorite openings, longest winning and losing streaks, best wins by rating difference, and your most memorable moves — all presented in a stunning, shareable slide format. Whether you played 50 games or 5,000, Wrapped turns your data into a story worth sharing.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Why Choose ChessClear?</h3>
            <ul className="list-none space-y-2 pl-0">
              {[
                ['Completely Free', 'Every feature, every analysis, every puzzle — no subscription, no hidden fees.'],
                ['No Account Required', 'Start analyzing immediately. Your settings are saved locally in your browser.'],
                ['Privacy-First', 'Your game data is processed locally. Nothing is stored on external servers.'],
                ['Open Source', 'Transparent, community-driven development built on proven open-source tools.'],
                ['Beautiful Design', 'A clean, dark interface built for long sessions and serious improvement.'],
              ].map(([title, desc]) => (
                <li key={title} className="flex gap-2">
                  <span className="text-accent mt-1 shrink-0">♟</span>
                  <span><strong className="text-foreground">{title}:</strong> {desc}</span>
                </li>
              ))}
            </ul>
            <p>
              Whether you are trying to break 1000 Elo, preparing for a club tournament, or simply enjoying chess in a beautiful environment, ChessClear is your free sanctuary for chess improvement. Start analyzing your games today and discover exactly what your moves reveal about your chess journey.
            </p>
          </div>
        </section>

        {/* ── FAQ Section ── */}
        <section className="w-full max-w-4xl border-t border-border pt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {FAQ.map((item, i) => (
              <div key={i} className="card p-5">
                <h3 className="font-bold text-foreground text-base mb-2">{item.q}</h3>
                <p className="text-foregroundGrey text-sm leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Bottom tagline ── */}
        <p className="text-foregroundGrey/50 text-xs font-mono tracking-[0.2em]">
          FREE &bull; OPEN &bull; BEAUTIFUL
        </p>

        {/* ── Footer ── */}
        <footer className="w-full max-w-4xl border-t border-border pt-8 pb-4">
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-foregroundGrey">
            <Link href="/about" className="hover:text-foregroundHighlighted transition-colors">About</Link>
            <Link href="/contact" className="hover:text-foregroundHighlighted transition-colors">Contact</Link>
            <Link href="/privacy-policy" className="hover:text-foregroundHighlighted transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foregroundHighlighted transition-colors">Terms &amp; Conditions</Link>
            <Link href="/attributions" className="hover:text-foregroundHighlighted transition-colors">Attributions</Link>
          </div>
          <p className="text-center text-xs text-foregroundGrey/40 mt-4">
            &copy; {new Date().getFullYear()} ChessClear. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  )
}
