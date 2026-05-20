'use client';

import React, { useEffect, useState } from 'react';

interface Props {
  progress: number; // 0–100
  username: string;
  year: number;
}

const MESSAGES = [
  'Shuffling through your games…',
  'Counting all your blunders (lovingly)…',
  'Finding your inner chess persona…',
  'Calculating your night owl index…',
  'Polishing your trophy…',
  'Discovering your favorite opening…',
  'Tallying your win streaks…',
  'Almost there…',
];

export default function WrappedLoader({ progress, username, year }: Props) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [dots, setDots] = useState('');

  useEffect(() => {
    const msgInterval = setInterval(() => {
      setMsgIndex(i => (i + 1) % MESSAGES.length);
    }, 2200);
    return () => clearInterval(msgInterval);
  }, []);

  useEffect(() => {
    const dotsInterval = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.');
    }, 400);
    return () => clearInterval(dotsInterval);
  }, []);

  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 text-center">
      {/* Animated chess piece */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-28 h-28 rounded-full bg-backgroundBoxBoxHighlighted/10 animate-ping" />
        <div className="absolute w-20 h-20 rounded-full bg-backgroundBoxBoxHighlighted/10 animate-pulse" />
        <span
          className="text-6xl select-none relative z-10"
          style={{ animation: 'float 2s ease-in-out infinite' }}
        >
          ♛
        </span>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
      `}</style>

      {/* Text */}
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-3xl font-bold text-foreground">
          Building {username}&apos;s {year} Wrapped
        </h2>
        <p className="text-foregroundGrey text-base whitespace-nowrap">
          {MESSAGES[msgIndex]}{dots}
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-xs flex flex-col gap-2">
        <div className="h-2 w-full bg-backgroundBoxBox rounded-full overflow-hidden">
          <div
            className="h-full bg-backgroundBoxBoxHighlighted rounded-full transition-all duration-500 ease-out"
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
        <div className="flex justify-between text-foregroundGrey text-xs font-bold">
          <span>Fetching games</span>
          <span className="text-foregroundHighlighted font-mono">{Math.round(clampedProgress)}%</span>
        </div>
      </div>

      <p className="text-foregroundGrey text-xs max-w-xs">
        This may take up to 10 seconds for players with many games. Hang tight!
      </p>
    </div>
  );
}
