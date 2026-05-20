'use client';

import React, { useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

export default function ChapterMystery({ metrics }: Props) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const stats = [
    { title: 'Favorite Opening', value: metrics.topOpenings[0]?.name || 'Unknown', id: 'opening' },
    { title: 'Favorite Time Control', value: metrics.favoriteTimeControl.toUpperCase(), id: 'tc' },
    { title: 'Highest Rated Win', value: `${metrics.bestWinOpponentRating} rating`, id: 'win' },
    { title: 'Win Rate', value: `${Math.round(metrics.winRate * 100)}%`, id: 'winrate' },
  ];

  const toggleReveal = (id: string) => {
    setRevealed(prev => ({ ...prev, [id]: true }));
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8 px-6 py-10 text-center">
      <h1 className="font-display text-4xl font-bold text-foreground">
        <span className="text-foregroundHighlighted">Mystery</span> Feature
      </h1>
      <p className="text-foregroundGrey">Tap a card to reveal your hidden stat!</p>
      
      <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
        {stats.map((stat) => (
          <button
            key={stat.id}
            onClick={(e) => {
              e.stopPropagation();
              toggleReveal(stat.id);
            }}
            className={`h-32 rounded-xl flex flex-col items-center justify-center p-4 transition-all duration-500 transform ${
              revealed[stat.id] 
                ? 'bg-backgroundBoxBoxHighlighted rotate-y-180' 
                : 'bg-backgroundBoxBox hover:scale-105'
            }`}
          >
            {revealed[stat.id] ? (
              <span className="text-foreground font-bold text-lg rotate-y-180">{stat.value}</span>
            ) : (
              <span className="text-foregroundGrey font-bold text-sm">{stat.title}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
