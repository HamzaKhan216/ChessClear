import type { ReactNode } from 'react'
import type { BgEffect } from '@/lib/themes'

const ICONS: Record<BgEffect, ReactNode> = {
  none: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 18 18 6" />
    </>
  ),
  constellations: (
    <>
      <path d="M6 8.2 12 4.6l6.4 4.8L11 15.4 6 8.2Z" />
      <path d="M18.4 9.4 17.4 18" />
      <circle cx="6" cy="8.2" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="4.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="18.4" cy="9.4" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="11" cy="15.4" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="17.4" cy="18" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
  embers: (
    <>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5Z" />
    </>
  ),
  sparkles: (
    <>
      <path d="M9.5 3.4c.6 3 1.3 3.7 4.3 4.3-3 .6-3.7 1.3-4.3 4.3-.6-3-1.3-3.7-4.3-4.3 3-.6 3.7-1.3 4.3-4.3Z" />
      <path d="M16.8 11.9c.4 1.9.8 2.3 2.7 2.7-1.9.4-2.3.8-2.7 2.7-.4-1.9-.8-2.3-2.7-2.7 1.9-.4 2.3-.8 2.7-2.7Z" />
    </>
  ),
  synapse: (
    <>
      <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6" />
      <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6" />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.6" />
    </>
  ),
  rain: (
    <>
      <path d="M8 3.5 6.2 9.2M12 2.5 10.2 8.4M16.2 4 14.4 9.8M9.2 12.4 7.6 17.2M14 11.8 12.4 16.6" />
    </>
  ),
  'perlin-flow': (
    <>
      <path d="M3 9c2.4 0 2.4-3 4.8-3s2.4 3 4.8 3 2.4-3 4.8-3" />
      <path d="M3 15c2.4 0 2.4-3 4.8-3s2.4 3 4.8 3 2.4-3 4.8-3" />
    </>
  ),
  petals: (
    <>
      <g transform="translate(9.2 9.4) rotate(-28)">
        <path d="M0-6.2C2.4-2.6 4 0 4 2.2 4 4.3 2.2 6.1 0 6.1s-4-1.8-4-3.9C-4 0-2.4-2.6 0-6.2Z" />
        <path d="M0-4.4V5" />
      </g>
      <g transform="translate(16.4 15.2) rotate(38) scale(.78)">
        <path d="M0-6.2C2.4-2.6 4 0 4 2.2 4 4.3 2.2 6.1 0 6.1s-4-1.8-4-3.9C-4 0-2.4-2.6 0-6.2Z" />
        <path d="M0-4.4V5" />
      </g>
    </>
  ),
  dots: (
    <>
      <circle cx="6" cy="6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="18" cy="6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="6" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="6" cy="18" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="18" cy="18" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
}

export default function BgEffectIcon({ effect, size = 20, className = '' }: { effect: BgEffect; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {ICONS[effect]}
    </svg>
  )
}
