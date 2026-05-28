'use client';

import React, { useState, useCallback } from 'react';
import type { Platform, WrappedSession } from '@/lib/wrapped/types';
import { fetchAllGames } from '@/lib/wrapped/fetcher';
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
      audioObj.volume = 0.3; // Set target volume directly

      const playPromise = audioObj.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.warn('[Wrapped Audio] Initial play failed inside gesture tick:', err);
        });
      }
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

      const newSession: WrappedSession = {
        username,
        platform,
        year,
        status: isPartial ? 'partial' : 'ready',
        metrics,
        persona,
        confidence,
        generatedAt: new Date().toISOString(),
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
    <main className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      {/* Entry screen */}
      {pageState === 'entry' && (
        <div className="flex-1 overflow-y-auto">
          <WrappedEntry onSubmit={handleGenerate} />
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
            className="w-full max-w-xs h-14 cursor-pointer rounded-borderExtraRoundness text-lg bg-backgroundBoxBoxHighlighted hover:bg-backgroundBoxBoxHighlightedHover transition-all font-extrabold hover:shadow-shadowBoxBoxHighlighted active:scale-[0.98]"
          >
            Try Again
          </button>
        </div>
      )}
    </main>
  );
}

