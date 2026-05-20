'use client';

import React, { useEffect, useState } from 'react';
import type { WrappedMetrics } from '@/lib/wrapped/types';

interface Props { metrics: WrappedMetrics; }

const HOUR_LABELS = ['12am','1am','2am','3am','4am','5am','6am','7am','8am','9am','10am','11am',
  '12pm','1pm','2pm','3pm','4pm','5pm','6pm','7pm','8pm','9pm','10pm','11pm'];

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function ChapterNightOwl({ metrics }: Props) {
  const { nightOwlIndex, gamesByHour, gamesByMonth, busiestHour, busiestMonth } = metrics;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const nightPct = Math.round(nightOwlIndex * 100);
  const isNightOwl = nightOwlIndex > 0.25;
  const maxHour = Math.max(...gamesByHour, 1);
  const maxMonth = Math.max(...gamesByMonth, 1);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-6 px-6 py-10 text-center">
      <div className="flex flex-col gap-2">
        <span className="text-foregroundGrey text-sm font-bold uppercase tracking-widest">When You Play</span>
        <h1 className="font-display text-4xl vertical:text-6xl font-bold text-foreground leading-tight">
          {isNightOwl ? (
            <>You&apos;re a <span className="text-foregroundHighlighted">Night Owl</span> 🦉</>
          ) : (
            <>You play at <span className="text-foregroundHighlighted">{HOUR_LABELS[busiestHour]}</span></>
          )}
        </h1>
        <p className="text-foregroundGrey text-base max-w-xs mx-auto">
          {nightPct}% of your games were played between midnight and 5 AM.{' '}
          {isNightOwl ? "The silence of the night fuels your chess." : "A respectable schedule, honestly."}
        </p>
      </div>

      {/* Hour heatmap bar */}
      <div className={`w-full max-w-md transition-all duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Games by Hour of Day</span>
        <div className="flex items-end gap-0.5 h-16 mt-3 w-full">
          {gamesByHour.map((count, h) => {
            const heightPct = maxHour > 0 ? (count / maxHour) * 100 : 0;
            const isNight = h >= 0 && h < 5;
            const isBusiest = h === busiestHour;
            return (
              <div key={h} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                <div
                  className={`w-full rounded-sm transition-all duration-700 ease-out ${
                    isBusiest
                      ? 'bg-backgroundBoxBoxHighlighted'
                      : isNight
                      ? 'bg-highlightGreat/60'
                      : 'bg-foregroundGrey/30'
                  }`}
                  style={{ height: visible ? `${heightPct}%` : '0%', transitionDelay: `${h * 20}ms` }}
                />
                {/* Tooltip */}
                <div className="absolute bottom-full mb-1 hidden group-hover:block bg-backgroundBox border border-border rounded px-1.5 py-0.5 text-[10px] text-foreground font-bold whitespace-nowrap z-10">
                  {HOUR_LABELS[h]}: {count}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-foregroundGrey text-[10px] mt-1">
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>11pm</span>
        </div>
      </div>

      {/* Month chart */}
      <div className={`w-full max-w-md transition-all duration-700 delay-200 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex justify-between items-center mb-2">
          <span className="text-foregroundGrey text-xs font-bold uppercase tracking-wider">Games by Month</span>
          <span className="text-foregroundHighlighted text-xs font-bold">{MONTH_NAMES[busiestMonth]} was your busiest</span>
        </div>
        <div className="flex items-end gap-1 h-12 w-full">
          {gamesByMonth.map((count, m) => {
            const heightPct = maxMonth > 0 ? (count / maxMonth) * 100 : 0;
            const isBusiest = m === busiestMonth;
            return (
              <div key={m} className="flex-1 flex flex-col items-center justify-end h-full">
                <div
                  className={`w-full rounded-sm transition-all duration-700 ease-out ${isBusiest ? 'bg-backgroundBoxBoxHighlighted' : 'bg-foregroundGrey/30'}`}
                  style={{ height: visible ? `${heightPct}%` : '0%', transitionDelay: `${m * 30 + 400}ms` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-foregroundGrey text-[10px] mt-1">
          {MONTH_NAMES.map(m => <span key={m}>{m[0]}</span>)}
        </div>
      </div>
    </div>
  );
}
