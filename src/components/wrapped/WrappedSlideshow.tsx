'use client';

import React, { useState, useCallback, useEffect } from 'react';
import type { WrappedSession } from '@/lib/wrapped/types';
import ChapterYearNumbers from './chapters/ChapterYearNumbers';
import ChapterOpenings from './chapters/ChapterOpenings';
import ChapterTimeControl from './chapters/ChapterTimeControl';
import ChapterStreaks from './chapters/ChapterStreaks';
import ChapterNightOwl from './chapters/ChapterNightOwl';
import ChapterBestWin from './chapters/ChapterBestWin';
import ChapterPersona from './chapters/ChapterPersona';
import ChapterSoulmate from './chapters/ChapterSoulmate';
import ChapterMystery from './chapters/ChapterMystery';
import WrappedShareCard from './WrappedShareCard';
import WrappedBackground from './WrappedBackground';

interface Props {
  session: WrappedSession;
  onReset: () => void;
  audio?: HTMLAudioElement | null;
}

const CHAPTER_TITLES = [
  'Year in Numbers',
  'Chess DNA',
  'Your Format',
  'Highs & Lows',
  'Night Owl',
  'Finest Hour',
  'Secret Soulmate',
  'Your Persona',
  'Mystery Feature',
];
const TOTAL_CHAPTERS = CHAPTER_TITLES.length + 1; // +1 for share screen

export default function WrappedSlideshow({ session, onReset, audio }: Props) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [animating, setAnimating] = useState(false);
  const [visible, setVisible] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  // Play audio loop once slideshow mounts/starts
  useEffect(() => {
    if (!audio) return;
    
    // Safety check for starting playback
    audio.muted = isMuted;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        console.log('[Wrapped Slideshow] Playback failed/blocked:', err);
      });
    }

    return () => {
      audio.pause();
    };
  }, [audio, isMuted]);

  const toggleMute = useCallback(() => {
    if (!audio) return;
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    audio.muted = nextMute;
  }, [audio, isMuted]);


  const goTo = useCallback((index: number, dir: 'forward' | 'back' = 'forward') => {
    if (animating || index < 0 || index >= TOTAL_CHAPTERS) return;
    setAnimating(true);
    setDirection(dir);
    setVisible(false);
    setTimeout(() => {
      setCurrent(index);
      setVisible(true);
      setTimeout(() => setAnimating(false), 400);
    }, 300);
  }, [animating]);

  const next = useCallback(() => goTo(current + 1, 'forward'), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1, 'back'), [current, goTo]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [next, prev]);

  // Swipe support
  useEffect(() => {
    let startX = 0;
    const onTouchStart = (e: TouchEvent) => { startX = e.touches[0]?.clientX ?? 0; };
    const onTouchEnd = (e: TouchEvent) => {
      const endX = e.changedTouches[0]?.clientX ?? 0;
      const delta = startX - endX;
      if (Math.abs(delta) > 50) { if (delta > 0) { next(); } else { prev(); } }
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [next, prev]);

  const { metrics, persona, confidence } = session;
  const isShareScreen = current === TOTAL_CHAPTERS - 1;

  const slideTransform = direction === 'forward'
    ? visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
    : visible ? 'translate-x-0 opacity-100' : '-translate-x-8 opacity-0';

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">
      {/* Dynamic Slide Background */}
      <WrappedBackground current={current} />

      {/* Floating Glowing Mute/Unmute Action Button */}
      {audio && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          className="absolute bottom-20 right-6 z-50 w-11 h-11 flex items-center justify-center rounded-full bg-backgroundBox/80 backdrop-blur-md border border-accent/40 text-foregroundHighlighted hover:border-accent hover:scale-105 active:scale-95 transition-all shadow-[0_0_15px_rgba(212,168,67,0.25)] hover:shadow-[0_0_20px_rgba(212,168,67,0.45)] group cursor-pointer"
          aria-label={isMuted ? "Unmute audio" : "Mute audio"}
        >
          {isMuted ? (
            <svg className="w-5 h-5 fill-current opacity-70 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24">
              <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
            </svg>
          ) : (
            <svg className="w-5 h-5 fill-current animate-pulse group-hover:scale-105 transition-transform" viewBox="0 0 24 24">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
            </svg>
          )}
        </button>
      )}

      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-2 shrink-0 z-10 relative">
        {/* Progress dots */}
        <div className="flex-1 flex gap-1.5">
          {Array.from({ length: TOTAL_CHAPTERS }, (_, i) => (
            <button
              key={i}
              onClick={() => goTo(i, i > current ? 'forward' : 'back')}
              className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                i < current
                  ? 'bg-backgroundBoxBoxHighlighted'
                  : i === current
                  ? 'bg-foreground'
                  : 'bg-backgroundBoxBox'
              }`}
              aria-label={`Go to chapter ${i + 1}`}
            />
          ))}
        </div>
        {/* Close */}
        <button
          onClick={onReset}
          className="text-foregroundGrey hover:text-foreground transition-colors text-sm font-bold shrink-0"
          aria-label="Exit Wrapped"
        >
          ✕
        </button>
      </div>

      {/* Chapter label */}
      {!isShareScreen && (
        <div className="px-6 pb-1 shrink-0 z-10 relative">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-widest">
            {current + 1} / {TOTAL_CHAPTERS - 1} — {CHAPTER_TITLES[current]}
          </span>
        </div>
      )}

      {/* Partial data warning */}
      {metrics.isPartial && current === 0 && (
        <div className="mx-4 mb-2 px-3 py-2 bg-warning/10 border border-warning/30 rounded-borderRoundness z-10 relative">
          <p className="text-warning text-xs font-bold">
            ⚠️ We couldn&apos;t load all your games — stats may be incomplete.
          </p>
        </div>
      )}

      {/* Slide content */}
      <div
        className={`flex-1 overflow-y-auto transition-all duration-300 ease-out z-10 relative ${slideTransform}`}
        onClick={() => !isShareScreen && next()}
        style={{ cursor: isShareScreen ? 'default' : 'pointer' }}
      >
        {current === 0 && <ChapterYearNumbers metrics={metrics} />}
        {current === 1 && <ChapterOpenings metrics={metrics} />}
        {current === 2 && <ChapterTimeControl metrics={metrics} />}
        {current === 3 && <ChapterStreaks metrics={metrics} />}
        {current === 4 && <ChapterNightOwl metrics={metrics} />}
        {current === 5 && <ChapterBestWin metrics={metrics} />}
        {current === 6 && <ChapterSoulmate metrics={metrics} />}
        {current === 7 && <ChapterPersona persona={persona} confidence={confidence} metrics={metrics} />}
        {current === 8 && <ChapterMystery metrics={metrics} />}
        {isShareScreen && <WrappedShareCard session={session} onReset={onReset} />}
      </div>

      {/* Bottom nav */}
      {!isShareScreen && (
        <div className="flex items-center justify-between px-6 py-4 shrink-0 z-10 relative">
          <button
            onClick={(e) => { e.stopPropagation(); prev(); }}
            disabled={current === 0}
            className="text-foregroundGrey hover:text-foreground transition-colors font-bold text-sm disabled:opacity-20 disabled:cursor-not-allowed"
            aria-label="Previous chapter"
          >
            ← Prev
          </button>
          <span className="text-foregroundGrey text-xs">
            tap anywhere to continue
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="text-foregroundHighlighted hover:text-foreground transition-colors font-bold text-sm"
            aria-label="Next chapter"
          >
            {current === TOTAL_CHAPTERS - 2 ? 'Share →' : 'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}
