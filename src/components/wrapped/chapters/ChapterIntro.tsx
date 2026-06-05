'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import type { WrappedMetrics, Platform } from '@/lib/wrapped/types';
import { fetchUserProfile } from '@/lib/wrapped/fetcher';
import type { UserProfile } from '@/lib/wrapped/fetcher';

interface Props {
  metrics: WrappedMetrics;
  username: string;
  platform: Platform | 'both';
}

const QUOTES = [
  "A true ancient. You remember when chess was black and white.",
  "A calculated machine. Every move is a step toward inevitable victory.",
  "A chaotic force. The board is just a playground for your whims.",
  "A silent assassin. You strike when the opponent feels safest.",
  "A romantic. You play for the beauty of the game, not just the win.",
  "A tactical wizard. You see patterns where others see chaos.",
  "A relentless grinder. You will fight for a draw until the end of time.",
];

export default function ChapterIntro({ metrics, username, platform }: Props) {
  const [visible, setVisible] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [quote, setQuote] = useState('');

  useEffect(() => {
    setTimeout(() => setVisible(true), 200);
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    
    const profilePlatform = platform === 'both' ? 'chess.com' : platform;
    fetchUserProfile(username, profilePlatform).then(setProfile);
  }, [username, platform]);

  return (
    <div className="relative flex flex-col items-center justify-center h-full w-full overflow-hidden px-6 py-10 text-center">
      {/* Background Rings (Golden) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="absolute w-[300px] h-[300px] rounded-full border animate-spin-slow" style={{ borderColor: 'rgba(212,168,67,0.08)' }} />
        <div className="absolute w-[600px] h-[600px] rounded-full border animate-spin-slow-reverse" style={{ borderColor: 'rgba(212,168,67,0.05)' }} />
        <div className="absolute w-[900px] h-[900px] rounded-full border" style={{ borderColor: 'rgba(212,168,67,0.03)' }} />
      </div>

      {/* Decorative Chess Pieces (Golden, Floating) */}
      <div className="absolute left-4 sm:left-10 top-1/2 -translate-y-1/2 text-6xl sm:text-9xl pointer-events-none select-none animate-float-drift" style={{ color: 'rgba(212,168,67,0.2)' }}>
        ♚
      </div>
      <div className="absolute right-4 sm:right-10 top-1/2 -translate-y-1/2 text-6xl sm:text-9xl pointer-events-none select-none animate-float-drift" style={{ color: 'rgba(212,168,67,0.2)', animationDelay: '-6s' }}>
        ♝
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Top Text */}
        <h2 
          className="font-display text-3xl sm:text-4xl font-bold text-foreground leading-tight max-w-md"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(-20px)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          Let&apos;s see who we&apos;re dealing with.
        </h2>

        {/* Profile Picture Area */}
        <div 
          className="relative flex flex-col items-center gap-4"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'scale(1)' : 'scale(0.9)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s',
          }}
        >
          {/* Pulsing Glow Ring */}
          <div className="absolute rounded-full animate-glow-pulse" style={{ width: 160, height: 160 }} />
          <div className="relative w-36 sm:w-48 h-36 sm:h-48 rounded-full overflow-hidden ring-2 ring-accent/40 shadow-2xl shadow-accent/10">
            {profile?.avatarUrl ? (
              <Image src={profile.avatarUrl} alt={profile.username} fill sizes="(max-width: 640px) 144px, 192px" className="object-cover" unoptimized />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl text-accent/40">
                ♟
              </div>
            )}
          </div>
        </div>

        {/* Subtext */}
        <div 
          className="flex flex-col gap-1"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(20px)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s',
          }}
        >
          <p className="text-foregroundGrey/80 text-lg font-medium">
            {profile?.title ? `The ${profile.title} from the board...` : "A mysterious contender emerges..."}
          </p>
          <p className="text-foregroundGrey/60 text-sm font-bold uppercase tracking-widest">
            {profile?.country || profile?.location || (profile ? 'Unknown' : '...')}
          </p>
        </div>

        {/* Username */}
        <h1 
          className="font-display text-5xl sm:text-6xl md:text-8xl font-extrabold leading-none lowercase tracking-tighter max-w-[90vw] truncate"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'scale(1)' : 'scale(0.95)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.4s',
          }}
        >
          <span className="gradient-gold-text">{username}</span>
        </h1>

        {/* Start Year Badge */}
        <div 
          className="px-4 py-2 rounded-full glass-card text-foregroundGrey text-sm font-medium"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(10px)',
            transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.5s',
          }}
        >
          It all started in <span className="text-foreground font-bold">{profile?.joined ? new Date(profile.joined * 1000).getFullYear() : metrics.firstGameYear}</span>
        </div>

        {/* Bottom Quote */}
        <p 
          className="text-foregroundGrey/50 text-sm italic max-w-xs"
          style={{
            opacity: visible ? 1 : 0,
            transition: 'opacity 1s ease 0.7s',
          }}
        >
          &ldquo;{quote}&rdquo;
        </p>
      </div>
    </div>
  );
}
