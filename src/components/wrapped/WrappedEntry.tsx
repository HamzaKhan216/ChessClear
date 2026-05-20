'use client';

import React, { useState } from 'react';
import type { Platform } from '@/lib/wrapped/types';

interface Props {
  onSubmit: (username: string, platform: Platform | 'both', year: number) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i);

export default function WrappedEntry({ onSubmit }: Props) {
  const [username, setUsername] = useState('');
  const [platform, setPlatform] = useState<Platform | 'both'>('chess.com');
  const [year, setYear] = useState(CURRENT_YEAR - 1);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError('Please enter a username.');
      return;
    }
    setError('');
    onSubmit(trimmed, platform, year);
  };

  const platforms: { value: Platform | 'both'; label: string; emoji: string }[] = [
    { value: 'chess.com', label: 'Chess.com', emoji: '♟️' },
    { value: 'lichess', label: 'Lichess', emoji: '♜' },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full w-full px-6 py-12 gap-10">

      {/* Hero */}
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative">
          <span className="text-7xl select-none">♛</span>
          <div className="absolute inset-0 bg-backgroundBoxBoxHighlighted/20 blur-2xl rounded-full scale-150 pointer-events-none" />
        </div>
        <h1 className="font-display text-5xl vertical:text-6xl font-bold text-foreground leading-tight">
          Chess<span className="text-foregroundHighlighted"> Wrapped</span>
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs">
          Your year in chess. Every game, every streak, every brilliant move — relived.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 w-full max-w-sm">

        {/* Platform selector */}
        <div className="flex flex-col gap-2">
          <label className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Platform</label>
          <div className="flex flex-row gap-2 bg-backgroundProfileBlack p-1 rounded-lg border border-transparent">
            {platforms.map(p => (
              <button
                key={p.value}
                type="button"
                id={`platform-${p.value}`}
                onClick={() => setPlatform(p.value)}
                className={`flex-1 py-2 text-sm font-bold rounded-md transition-all duration-150 ease-out active:scale-95 flex items-center justify-center gap-1.5 ${
                  platform === p.value
                    ? 'bg-backgroundBoxBoxHighlighted shadow-md text-foreground'
                    : 'text-foregroundGrey hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>{p.emoji}</span>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Username */}
        <div className="flex flex-col gap-2">
          <label htmlFor="wrapped-username" className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">
            Username
          </label>
          <input
            id="wrapped-username"
            type="text"
            value={username}
            onChange={e => { setUsername(e.target.value); setError(''); }}
            placeholder={platform === 'lichess' ? 'Your Lichess username' : 'Your Chess.com username'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full px-4 py-3 text-base font-bold rounded-borderRoundness border-border hover:border-borderHighlighted focus:border-borderHighlighted border-solid border-[1px] bg-backgroundBoxBox outline-none placeholder:text-foregroundBlack placeholder:font-normal transition-colors text-foreground"
          />
          {error && <span className="text-lossRed text-xs font-bold">{error}</span>}
        </div>

        {/* Year selector */}
        <div className="flex flex-col gap-2">
          <label htmlFor="wrapped-year" className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Year</label>
          <div className="flex gap-2 flex-wrap">
            {YEARS.map(y => (
              <button
                key={y}
                type="button"
                id={`year-${y}`}
                onClick={() => setYear(y)}
                className={`flex-1 min-w-[60px] py-2.5 text-sm font-bold rounded-borderRoundness transition-all duration-150 ease-out active:scale-95 border ${
                  year === y
                    ? 'bg-backgroundBoxBoxHighlighted border-transparent text-foreground shadow-md'
                    : 'bg-backgroundBoxBox border-border text-foregroundGrey hover:border-borderHighlighted hover:text-foreground'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <button
          id="wrapped-submit"
          type="submit"
          className="w-full h-14 cursor-pointer rounded-borderExtraRoundness text-xl bg-backgroundBoxBoxHighlighted hover:bg-backgroundBoxBoxHighlightedHover transition-all font-extrabold hover:shadow-shadowBoxBoxHighlighted active:scale-[0.98] mt-2"
        >
          See My {year} Wrapped
        </button>

        <p className="text-foregroundGrey text-xs text-center">
          Your games are fetched directly from public APIs. Nothing is stored on our servers.
        </p>
      </form>
    </div>
  );
}
