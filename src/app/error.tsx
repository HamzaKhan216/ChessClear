'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex-1 flex flex-col items-center justify-center bg-background w-full px-6 text-center gap-6">
      <div className="text-7xl sm:text-8xl select-none" style={{ color: '#DA3633', textShadow: '0 0 40px rgba(218,54,51,0.2)' }}>
        ♚
      </div>
      <div>
        <h1 className="font-display text-6xl sm:text-8xl font-bold text-foreground">500</h1>
        <p className="text-foregroundGrey text-lg mt-2">Something went wrong.</p>
      </div>
      <p className="text-foregroundGrey/70 text-sm max-w-sm">
        An unexpected error occurred. This has been noted. Please try again or return to the home page.
      </p>
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        <Button variant="primary" size="md" onClick={reset}>
          Try Again
        </Button>
        <Button asChild variant="secondary" size="md">
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </main>
  )
}
