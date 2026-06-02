import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about ChessClear — a free, open-source chess improvement platform powered by Stockfish.',
}

export default function AboutPage() {
  return (
    <main className="flex-1 min-h-0 w-full overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <div className="flex items-center gap-4 mb-10">
          <Image
            draggable={false}
            height={48}
            width={48}
            alt="ChessClear"
            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`}
          />
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground">About Us</h1>
        </div>

        <div className="space-y-8 text-foregroundGrey leading-relaxed">
          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">What Is ChessClear?</h2>
            <p>
              ChessClear is a free, open-source chess improvement platform built for players of all skill levels. Our mission is simple: give every chess player access to professional-grade analysis tools, tactical training, and game insights — without a subscription, without ads, and without compromise.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Our Tools</h2>
            <ul className="space-y-3">
              {[
                ['♛ Game Analysis', 'Analyze any game from Chess.com, Lichess, or PGN with Stockfish — the world\'s strongest open-source chess engine. Every move is classified and explained.'],
                ['♝ Tactical Puzzles', 'Thousands of curated puzzles rated by difficulty. A dynamic rating system ensures puzzles match your current level. Puzzle Rush mode adds a time challenge.'],
                ['♞ Play vs Bots', 'Challenge AI opponents ranging from beginner to grandmaster strength. Every bot game can be instantly analyzed afterward.'],
                ['♚ Chess Wrapped', 'A personalized year-in-review for your chess activity. Shareable stats, memorable moments, and your unique chess story.'],
              ].map(([title, desc]) => (
                <li key={title} className="bg-backgroundBox border border-border rounded-borderRoundness p-4">
                  <div className="font-bold text-foreground mb-1">{title}</div>
                  <div className="text-sm">{desc}</div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Our Principles</h2>
            <div className="space-y-2">
              {[
                ['Free Forever', 'No paywalls. Every feature is available to every player at no cost.'],
                ['No Account Required', 'Start using the tools immediately. No sign-up, no email, no tracking.'],
                ['Privacy-First', 'Your data stays in your browser. We do not store your game history on our servers.'],
                ['Open Source', 'Our codebase is open and transparent. Community contributions are welcome.'],
              ].map(([title, desc]) => (
                <div key={title} className="flex gap-3">
                  <span className="text-accent mt-0.5 shrink-0">✓</span>
                  <span><strong className="text-foreground">{title}:</strong> {desc}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Built With Open Source</h2>
            <p>
              ChessClear stands on the shoulders of excellent open-source projects. Our analysis is powered by{' '}
              <a href="https://stockfishchess.org" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Stockfish</a>,
              chess pieces are by{' '}
              <a href="https://en.wikipedia.org/wiki/User:Cburnett" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Cburnett</a>,
              and board sounds come from{' '}
              <a href="https://lichess.org" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Lichess</a>.
              See the full{' '}
              <Link href="/attributions" className="text-accent hover:underline">attributions page</Link> for details.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Get In Touch</h2>
            <p>
              Have a question, found a bug, or want to contribute? Head to our{' '}
              <Link href="/contact" className="text-accent hover:underline">contact page</Link> or open an issue on GitHub. We would love to hear from you.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-wrap gap-4 text-xs text-foregroundGrey">
          <Link href="/" className="hover:text-foregroundHighlighted transition-colors">← Home</Link>
          <Link href="/contact" className="hover:text-foregroundHighlighted transition-colors">Contact</Link>
          <Link href="/privacy-policy" className="hover:text-foregroundHighlighted transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-foregroundHighlighted transition-colors">Terms &amp; Conditions</Link>
        </div>
      </div>
    </main>
  )
}
