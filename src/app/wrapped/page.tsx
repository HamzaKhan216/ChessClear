'use client';

import React, { useState, useCallback } from 'react';

const WRAPPED_FAQ = [
  {
    q: 'Which platforms does Chess Wrapped support?',
    a: 'Chess Wrapped supports Chess.com and Lichess. You can generate a Wrapped for either platform separately, or combine both to see your complete stats across all your games.',
  },
  {
    q: 'What statistics are included in my Wrapped?',
    a: 'Wrapped includes: total games, win/draw/loss breakdown, games by time control, longest win and loss streaks, most-played openings and their win rates, best wins by rating difference, biggest upsets, most accurate games, Brilliant and Blunder counts, and your chess persona.',
  },
  {
    q: 'Is my game data stored on your servers?',
    a: 'No. Chess Wrapped fetches your game history directly from Chess.com and Lichess\'s public APIs and processes everything in your browser. No game data is stored on ChessClear\'s servers. A session cache is kept locally in your browser to speed up re-generation within the same session.',
  },
  {
    q: 'Can I generate Wrapped for past years?',
    a: 'Yes. When generating your Wrapped, you can select any year to review — not just the current year. This lets you revisit previous years and track how your game has evolved over time.',
  },
  {
    q: 'My game count seems lower than expected. Why?',
    a: 'Chess.com and Lichess both have API rate limits that may cap how many games can be fetched in a single session. Very active players with thousands of games per year may see a note indicating partial data. The statistics are still representative of your overall play patterns.',
  },
  {
    q: 'Can I share my Chess Wrapped?',
    a: 'Yes. Each chapter includes a share button that exports the slide as a high-resolution image. You can save it to your device and share it anywhere — social media, messaging apps, or with chess friends.',
  },
];
import type { Platform, WrappedSession } from '@/lib/wrapped/types';
import { fetchAllGames, fetchUserProfile } from '@/lib/wrapped/fetcher';
import { computeWrappedMetrics } from '@/lib/wrapped/metrics';
import { classifyPersona } from '@/lib/wrapped/personas';
import { getCachedSession, setCachedSession } from '@/lib/wrapped/cache';
import WrappedEntry from '@/components/wrapped/WrappedEntry';
import WrappedLoader from '@/components/wrapped/WrappedLoader';
import WrappedSlideshow from '@/components/wrapped/WrappedSlideshow';

type PageState = 'entry' | 'loading' | 'slideshow' | 'error';

export default function WrappedPage() {
  const [pageState, setPageState] = useState<PageState>('entry');
  const [progress, setProgress] = useState(0);
  const [session, setSession] = useState<WrappedSession | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingMeta, setLoadingMeta] = useState({ username: '', year: 0 });
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  const handleGenerate = useCallback(async (
    username: string,
    platform: Platform | 'both',
    year: number
  ) => {
    // ── Start Audio Playback Immediately (inside user gesture tick) ────────
    try {
      const songs = [
        '/sounds/Music/DEAF KEV - Invincible [NCS Release].mp3',
        '/sounds/Music/Janji, Johnning - Heroes Tonight (feat. Johnning) [NCS Release].mp3',
      ];
      const pick = songs[Math.floor(Math.random() * songs.length)];
      const audioObj = new Audio(pick);
      audioObj.loop = true;
      audioObj.volume = 0.3;

      setAudio(audioObj);
    } catch (e) {
      console.warn('[Wrapped Audio] Construction failed:', e);
    }

    setLoadingMeta({ username, year });

    // ── Warm path: check cache ─────────────────────────────────────────────
    const cached = getCachedSession(username, platform, year);
    if (cached) {
      setSession(cached);
      setPageState('slideshow');
      return;
    }

    // ── Cold path: fetch + compute ─────────────────────────────────────────
    setProgress(0);
    setPageState('loading');
    setErrorMsg('');

    try {
      const { games, isPartial, fetchedFrom } = await fetchAllGames(
        username,
        platform,
        year,
        (pct) => setProgress(Math.round(pct))
      );

      if (games.length === 0 && !isPartial) {
        setErrorMsg(
          `No games found for "${username}" on ${platform} in ${year}. ` +
          `Check the username and make sure your profile is public.`
        );
        setPageState('error');
        return;
      }

      setProgress(85);

      // Compute metrics (single O(n) pass)
      const metrics = computeWrappedMetrics(games, year, isPartial, fetchedFrom);

      setProgress(92);

      // Classify persona
      const { persona, confidence } = classifyPersona(metrics);

      setProgress(98);

      // Fetch user profile for avatar
      let avatarUrl: string | undefined;
      try {
        const profilePlatform = platform === 'both' ? 'chess.com' : platform;
        const profile = await fetchUserProfile(username, profilePlatform);
        avatarUrl = profile?.avatarUrl ?? undefined;
      } catch {
        // Avatar fetch is non-critical
      }

      const newSession: WrappedSession = {
        username,
        platform,
        year,
        status: isPartial ? 'partial' : 'ready',
        metrics,
        persona,
        confidence,
        generatedAt: new Date().toISOString(),
        avatarUrl,
      };

      // Persist to cache
      setCachedSession(username, platform, year, newSession);

      setProgress(100);
      setSession(newSession);
      setPageState('slideshow');
    } catch (err) {
      console.error('[Wrapped] Generation failed:', err);
      setErrorMsg('Something went wrong fetching your games. Please try again.');
      setPageState('error');
    }
  }, []);

  const handleReset = useCallback(() => {
    if (audio) {
      audio.pause();
    }
    setAudio(null);
    setSession(null);
    setProgress(0);
    setErrorMsg('');
    setPageState('entry');
  }, [audio]);

  return (
    <main className="wrapped-isolated flex-1 flex flex-col h-full overflow-hidden bg-background">
      {/* Entry screen */}
      {pageState === 'entry' && (
        <div className="flex-1 overflow-y-auto">
          <WrappedEntry onSubmit={handleGenerate} />

          {/* ── SEO Content ── */}
          <div className="w-full max-w-4xl mx-auto px-6 flex flex-col gap-0 pb-12">

            {/* About Section */}
            <section className="border-t border-border pt-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-6">
                Chess Wrapped — Your Year in Chess, Beautifully Presented
              </h2>
              <div className="prose prose-invert max-w-none space-y-4 text-foregroundGrey leading-relaxed text-base sm:text-[0.95rem]">
                <p>
                  Chess Wrapped is a personalized annual review of your chess year. Enter your Chess.com or Lichess username and ChessClear transforms your game history into a stunning, chapter-by-chapter journey through your stats, streaks, best wins, biggest upsets, favorite openings, and signature playing style. No account creation needed — just your public username.
                </p>
                <h3 className="font-display text-xl font-bold text-foreground pt-2">Everything That Defined Your Chess Year</h3>
                <p>
                  Chess Wrapped surfaces the numbers and moments that mattered most. You will see your total games played across all time controls, your overall win rate, your longest winning and losing streaks, your most-played openings and how they performed, and your best wins by opponent rating. The Persona chapter uses your play style data to assign you a chess archetype — are you a Tactician, an Endgame Specialist, a Swashbuckler, or a Solid Positional Player?
                </p>
                <h3 className="font-display text-xl font-bold text-foreground pt-2">Supports Chess.com and Lichess</h3>
                <p>
                  Enter your username from Chess.com, Lichess, or both platforms combined. ChessClear fetches your game history directly from each platform&apos;s public API and analyzes your complete year of chess. No credentials or authentication are required — just your public username. Your data is processed entirely in your browser and never stored on ChessClear&apos;s servers.
                </p>
                <h3 className="font-display text-xl font-bold text-foreground pt-2">Share Your Chess Year</h3>
                <p>
                  Each chapter of your Wrapped can be saved as a high-quality image for sharing. Show off your longest winning streak, your most accurate game, or your chess persona card. The share cards are designed to look sharp on social media and in messages to your chess friends — a beautiful way to celebrate a year of improvement and unforgettable games.
                </p>
              </div>
            </section>

            {/* FAQ Section */}
            <section className="border-t border-border pt-12 mt-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-8">
                Frequently Asked Questions
              </h2>
              <div className="space-y-4">
                {WRAPPED_FAQ.map((item, i) => (
                  <div key={i} className="bg-backgroundBox border border-border rounded-borderRoundness p-5">
                    <h3 className="font-bold text-foreground text-base mb-2">{item.q}</h3>
                    <p className="text-foregroundGrey text-sm leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>

          </div>
        </div>
      )}

      {/* Loading screen */}
      {pageState === 'loading' && (
        <div className="flex-1 overflow-hidden">
          <WrappedLoader
            progress={progress}
            username={loadingMeta.username}
            year={loadingMeta.year}
          />
        </div>
      )}

      {/* Slideshow */}
      {pageState === 'slideshow' && session && (
        <div className="flex-1 overflow-hidden">
          <WrappedSlideshow session={session} onReset={handleReset} audio={audio} />
        </div>
      )}

      {/* Error screen */}
      {pageState === 'error' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center">
          <span className="text-6xl select-none">🤔</span>
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-3xl font-bold text-foreground">Hmm, something went wrong</h2>
            <p className="text-foregroundGrey text-base max-w-sm">{errorMsg}</p>
          </div>
          <button
            id="wrapped-error-retry"
            onClick={handleReset}
            className="w-full max-w-xs h-14 cursor-pointer rounded-borderExtraRoundness text-lg bg-backgroundBoxBoxHighlighted hover:bg-backgroundBoxBoxHighlightedHover text-textOnAccent transition-all font-extrabold hover:shadow-shadowBoxBoxHighlighted active:scale-[0.98]"
          >
            Try Again
          </button>
        </div>
      )}
    </main>
  );
}

