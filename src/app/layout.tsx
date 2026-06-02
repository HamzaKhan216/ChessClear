import type { Metadata } from "next"
import "./globals.css"
import Script from "next/script"

import { DM_Sans, Playfair_Display, JetBrains_Mono } from 'next/font/google'

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-sans',
})

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-display',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-mono',
})

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://chessclear.com'
const GA_ID = process.env.NEXT_PUBLIC_GA_ID

export const metadata: Metadata = {
  title: {
    default: "ChessClear — Free Chess Analyzer & Improvement Platform",
    template: "%s | ChessClear",
  },
  description: "Analyze chess games with Stockfish engine, solve tactical puzzles, play AI bots, and explore Chess Wrapped year reviews. Free, open-source, no account needed.",
  keywords: [
    "chess", "chess analysis", "free chess analyzer", "chess.com analyzer", "lichess analyzer",
    "analyze chess for free", "chess game analysis", "brilliant move chess", "chess puzzles",
    "chess bots", "stockfish analysis", "chess improvement", "chess tactics", "the chess room",
    "chess wrapped", "free chess tools",
  ],
  authors: [{ name: 'ChessClear' }],
  applicationName: "ChessClear",
  creator: "ChessClear",
  publisher: "ChessClear",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'ChessClear',
    title: 'ChessClear — Free Chess Analyzer & Improvement Platform',
    description: 'Analyze chess games with Stockfish, solve puzzles, play AI bots, and relive your year with Chess Wrapped. Free, no account required.',
    url: SITE_URL,
    images: [{ url: '/images/og-image.png', width: 1200, height: 630, alt: 'ChessClear — Free Chess Analyzer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ChessClear — Free Chess Analyzer & Improvement Platform',
    description: 'Analyze chess games with Stockfish, solve puzzles, play AI bots, and relive your year with Chess Wrapped.',
    images: ['/images/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: { icon: "favicon.ico" },
}

import ConfigContextProvider from "@/context/config"
import ErrorsContextProvider from "@/context/errors"
import Nav from "@/components/nav/nav"
import PageErrors from "@/components/errors/pageErrors"
import BgEffectWrapper from "@/components/bg/BgEffectWrapper"

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'ChessClear',
  url: SITE_URL,
  description: 'Free chess analysis platform powered by Stockfish, with tactical puzzles, AI bots, and Chess Wrapped year reviews.',
  applicationCategory: 'GameApplication',
  operatingSystem: 'Web',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: ['Game Analysis', 'Chess Puzzles', 'Play vs Bots', 'Chess Wrapped'],
  author: { '@type': 'Organization', name: 'ChessClear', url: SITE_URL },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
        <body className={`flex navTop:flex-row flex-col navTop:items-stretch items-center justify-start h-screen w-screen overflow-x-hidden ${dmSans.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable} ${dmSans.className}`}>
          <ConfigContextProvider>
            <ErrorsContextProvider>
              <BgEffectWrapper />
              <div className="relative z-[1] flex navTop:flex-row flex-col navTop:items-stretch items-center justify-start flex-1 min-h-0 w-full">
                <PageErrors />
                <Nav />
                {children}
              </div>
            </ErrorsContextProvider>
          </ConfigContextProvider>
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  )
}
