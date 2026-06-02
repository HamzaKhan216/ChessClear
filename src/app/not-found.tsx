import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center bg-background w-full px-6 text-center gap-6">
      <div className="text-7xl sm:text-8xl select-none" style={{ color: '#D4A843', textShadow: '0 0 40px rgba(212,168,67,0.2)' }}>
        ♟
      </div>
      <div>
        <h1 className="font-display text-6xl sm:text-8xl font-bold text-foreground">404</h1>
        <p className="text-foregroundGrey text-lg mt-2">This page has been captured.</p>
      </div>
      <p className="text-foregroundGrey/70 text-sm max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist or may have moved. Let&apos;s get you back in the game.
      </p>
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        <Link href="/" className="btn-primary h-11 px-6 text-sm">
          Go Home
        </Link>
        <Link href="/analyze" className="btn-secondary h-11 px-6 text-sm">
          Analyze a Game
        </Link>
      </div>
    </main>
  )
}
