'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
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

const CHAPTER_SUBTITLES = [
  'Your year quantified',
  'The openings that defined you',
  'How you like to play',
  'The streaks and rating journey',
  'When the board calls',
  'Your crown jewel victory',
  'Who you share a chess soul with',
  'The algorithm knows you',
  'One last surprise',
];

const TOTAL_CHAPTERS = CHAPTER_TITLES.length + 1;

export default function WrappedSlideshow({ session, onReset, audio }: Props) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [animating, setAnimating] = useState(false);
  const [visible, setVisible] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const slideRef = useRef<HTMLDivElement>(null);

  // Hide "tap to continue" hint after a few seconds
  useEffect(() => {
    if (current === 0) {
      const t = setTimeout(() => setShowHint(false), 5000);
      return () => clearTimeout(t);
    }
    setShowHint(false);
  }, [current]);

  // Play audio on mount with a recovery mechanism for browser autoplay block / hot-reload
  useEffect(() => {
    if (!audio) return;

    let isPlayRequested = true;

    const startPlayback = () => {
      if (!isPlayRequested || audio.muted) return;
      
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.log('[Wrapped Slideshow] Playback blocked, waiting for user interaction:', err);
          
          // One-time listeners to resume playback on user interaction
          const resumeAudio = () => {
            if (isPlayRequested && !audio.muted) {
              audio.play()
                .then(() => cleanupListeners())
                .catch(e => console.log('[Wrapped Slideshow] Resume failed:', e));
            }
          };
          
          const cleanupListeners = () => {
            window.removeEventListener('click', resumeAudio);
            window.removeEventListener('touchstart', resumeAudio);
            window.removeEventListener('keydown', resumeAudio);
          };

          window.addEventListener('click', resumeAudio, { once: true });
          window.addEventListener('touchstart', resumeAudio, { once: true });
          window.addEventListener('keydown', resumeAudio, { once: true });
        });
      }
    };

    startPlayback();

    // Do NOT pause the audio in cleanup! This allows the music to keep playing
    // across slideshow hot-reloads/development edits without being blocked by browser.
    // The parent WrappedPage will pause the audio when the user exits the slideshow.
    return () => {
      isPlayRequested = false;
    };
  }, [audio]);

  // Sync mute state without restarting playback
  useEffect(() => {
    if (!audio) return;
    audio.muted = isMuted;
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
      setTimeout(() => setAnimating(false), 500);
    }, 350);
  }, [animating]);

  const next = useCallback(() => goTo(current + 1, 'forward'), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1, 'back'), [current, goTo]);

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      if (e.key === 'm' || e.key === 'M') toggleMute();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [next, prev, toggleMute]);

  // Swipe
  useEffect(() => {
    let startX = 0;
    const onTouchStart = (e: TouchEvent) => { startX = e.touches[0]?.clientX ?? 0; };
    const onTouchEnd = (e: TouchEvent) => {
      const endX = e.changedTouches[0]?.clientX ?? 0;
      const delta = startX - endX;
      if (Math.abs(delta) > 50) { if (delta > 0) next(); else prev(); }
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
  const isChapter = !isShareScreen;

  const slideTransform = visible
    ? 'translate-y-0 opacity-100 scale-100'
    : direction === 'forward'
      ? 'translate-y-6 opacity-0 scale-[0.97]'
      : '-translate-y-6 opacity-0 scale-[0.97]';

  return (
    <div className="relative flex flex-col h-full w-full bg-background overflow-hidden select-none">

      {/* ── Dynamic Slide Background ── */}
      <WrappedBackground current={current} />

      {/* ── Top Bar ── */}
      <div className="relative z-20 flex items-center gap-3 px-4 sm:px-6 pt-4 pb-2 shrink-0">
        {/* Progress dots */}
        <div className="flex-1 flex gap-1.5 items-center">
          {Array.from({ length: TOTAL_CHAPTERS }, (_, i) => {
            const isActive = i === current;
            const isPast = i < current;
            return (
              <button
                key={i}
                onClick={() => goTo(i, i > current ? 'forward' : 'back')}
                className="relative group flex-1"
                aria-label={`Go to chapter ${i + 1}`}
              >
                <div
                  className={`h-1 rounded-full transition-all duration-500 ${
                    isActive
                      ? 'bg-accent shadow-[0_0_6px_rgba(212,168,67,0.5)]'
                      : isPast
                        ? 'bg-accent/40'
                        : 'bg-backgroundBox/40'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Chapter indicator */}
        {isChapter && (
          <div className="text-foregroundGrey/70 text-[10px] font-mono tracking-wider mx-2 shrink-0">
            {String(current + 1).padStart(2, '0')}/{String(TOTAL_CHAPTERS - 1).padStart(2, '0')}
          </div>
        )}

        {/* Close */}
        <button
          onClick={onReset}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-backgroundBox/40 backdrop-blur-sm border border-border/40 text-foregroundGrey hover:text-foreground hover:border-accent/40 transition-all text-sm shrink-0"
          aria-label="Exit Wrapped"
        >
          ✕
        </button>
      </div>

      {/* ── Chapter Label ── */}
      {isChapter && (
        <div
          className="relative z-20 px-6 pb-2 shrink-0"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(-8px)',
            transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s',
          }}
        >
          <span className="text-foregroundGrey/80 text-[11px] font-bold uppercase tracking-[0.2em]">
            {CHAPTER_SUBTITLES[current]}
          </span>
        </div>
      )}

      {/* ── Partial data warning ── */}
      {metrics.isPartial && current === 0 && (
        <div className="relative z-20 mx-4 mb-2 px-3 py-2 bg-warning/10 border border-warning/30 rounded-[8px]">
          <p className="text-warning text-xs font-bold">
            ⚠️ We couldn&apos;t load all your games — stats may be incomplete.
          </p>
        </div>
      )}

      {/* ── Slide Content ── */}
      <div
        ref={slideRef}
        className={`flex-1 overflow-y-auto transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) relative z-10 ${slideTransform}`}
        onClick={() => !isShareScreen && next()}
        style={{ cursor: isShareScreen ? 'default' : 'pointer' }}
      >
        {/* Decorative large chapter number */}
        {isChapter && (
          <div
            className="absolute top-4 right-6 text-[120px] sm:text-[180px] font-display font-bold pointer-events-none select-none"
            style={{
              color: 'rgba(212, 168, 67, 0.03)',
              lineHeight: 0.8,
              transition: 'all 0.5s ease',
            }}
          >
            {String(current + 1).padStart(2, '0')}
          </div>
        )}

        {current === 0 && <ChapterYearNumbers key="ch0" metrics={metrics} />}
        {current === 1 && <ChapterOpenings key="ch1" metrics={metrics} />}
        {current === 2 && <ChapterTimeControl key="ch2" metrics={metrics} />}
        {current === 3 && <ChapterStreaks key="ch3" metrics={metrics} />}
        {current === 4 && <ChapterNightOwl key="ch4" metrics={metrics} />}
        {current === 5 && <ChapterBestWin key="ch5" metrics={metrics} />}
        {current === 6 && <ChapterSoulmate key="ch6" metrics={metrics} />}
        {current === 7 && <ChapterPersona key="ch7" persona={persona} confidence={confidence} metrics={metrics} />}
        {current === 8 && <ChapterMystery key="ch8" metrics={metrics} />}
        {isShareScreen && <WrappedShareCard key="share" session={session} onReset={onReset} />}
      </div>

      {/* ── Mute Button ── */}
      {audio && (
        <button
          onClick={(e) => { e.stopPropagation(); toggleMute(); }}
          className="absolute bottom-20 sm:bottom-24 right-4 sm:right-6 z-30 w-10 h-10 flex items-center justify-center rounded-full glass-card text-foregroundGrey hover:text-accent hover:border-accent/50 transition-all group"
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? (
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
            </svg>
          ) : (
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
            </svg>
          )}
        </button>
      )}

      {/* ── Bottom navigation ── */}
      {!isShareScreen && (
        <div
          className="relative z-20 flex items-center justify-between px-4 sm:px-6 py-3 shrink-0"
          style={{
            opacity: visible ? 1 : 0,
            transition: 'opacity 0.4s ease 0.15s',
          }}
        >
          <button
            onClick={(e) => { e.stopPropagation(); prev(); }}
            disabled={current === 0}
            className="flex items-center gap-1.5 text-foregroundGrey/60 hover:text-foreground transition-colors font-bold text-xs disabled:opacity-20 disabled:cursor-not-allowed group"
            aria-label="Previous chapter"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
            <span className="hidden sm:inline">Prev</span>
          </button>

          {/* "Tap to continue" hint */}
          <div className="flex flex-col items-center">
            <span           className="text-foregroundGrey/60 text-[9px] font-mono tracking-widest uppercase">
              {showHint ? 'tap anywhere' : `${current + 1} / ${TOTAL_CHAPTERS - 1}`}
            </span>
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="flex items-center gap-1.5 text-accent/80 hover:text-accent transition-colors font-bold text-xs group"
            aria-label="Next chapter"
          >
            <span className="hidden sm:inline">{current === TOTAL_CHAPTERS - 2 ? 'Share' : 'Next'}</span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </button>
        </div>
      )}

      {/* ── Keyboard hint overlay (shown once briefly) ── */}
      {current === 0 && showHint && (
        <div
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full glass-card pointer-events-none"
          style={{
            opacity: showHint ? 1 : 0,
            transition: 'opacity 0.8s ease',
          }}
        >
          <span className="text-foregroundGrey/70 text-[9px] font-mono tracking-wider">
            ←  space  →
          </span>
        </div>
      )}
    </div>
  );
}
