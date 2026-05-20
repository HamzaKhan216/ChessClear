import type { WrappedMetrics, WrappedPersona, PersonaId } from './types';

// ─── Persona Definitions ──────────────────────────────────────────────────────
export const PERSONAS: Record<PersonaId, WrappedPersona> = {
  grinder: {
    id: 'grinder',
    name: 'The Grinder',
    tagline: 'Boring? You call it consistent.',
    description:
      "You don't need flashy tactics — you just wear them down until they crack. Your opponents check their clocks and wonder where it all went wrong. The endgame is your cathedral.",
    emoji: '⚙️',
    gradient: ['#1a3a5c', '#2d6a4f'],
  },
  gambiteer: {
    id: 'gambiteer',
    name: 'The Gambiteer',
    tagline: 'You give pieces. You take souls.',
    description:
      "Material? Overrated. You trade pawns for chaos and chaos for wins. Your opponents spend the whole game confused, and you wouldn't have it any other way.",
    emoji: '🔥',
    gradient: ['#5c1a1a', '#8b3a1a'],
  },
  bullet_king: {
    id: 'bullet_king',
    name: 'The Bullet King',
    tagline: 'Blink and you lose.',
    description:
      "One minute is an eternity to you. You play on instinct, reflex, and sheer willpower. Chess theory? You don't have time for that — you barely have time to breathe.",
    emoji: '⚡',
    gradient: ['#1a1a5c', '#3a1a8b'],
  },
  scholar: {
    id: 'scholar',
    name: 'The Scholar',
    tagline: 'Opening theory is your love language.',
    description:
      "You've memorized lines that go 20 moves deep. Your opponents deviate on move 4 and you've already won psychologically. Magnus would be nervous.",
    emoji: '📚',
    gradient: ['#1a3a1a', '#3a5c1a'],
  },
  night_owl: {
    id: 'night_owl',
    name: 'The Night Owl',
    tagline: 'Chess at 2 AM hits different.',
    description:
      "While everyone else is asleep, you're in your element — scheming, grinding, occasionally blundering your queen because you can't see straight. No regrets.",
    emoji: '🦉',
    gradient: ['#0d0d2b', '#1a1a5c'],
  },
  comeback_kid: {
    id: 'comeback_kid',
    name: 'The Comeback Kid',
    tagline: "Down bad? Not for long.",
    description:
      "You've been lost so many times you've stopped believing it. Something something fighting spirit. Your opponents never relax — and that's exactly how you like it.",
    emoji: '🔄',
    gradient: ['#1a2a5c', '#5c1a3a'],
  },
  perfectionist: {
    id: 'perfectionist',
    name: 'The Perfectionist',
    tagline: 'One blunder ruins your whole day.',
    description:
      "You play fewer games than everyone else, but every one matters. You analyze, you prep, you agonize — and most of the time, it pays off. You're built different.",
    emoji: '💎',
    gradient: ['#1a2b3c', '#2d4a6b'],
  },
  chaos_agent: {
    id: 'chaos_agent',
    name: 'The Chaos Agent',
    tagline: 'Why play safe when you can play weird?',
    description:
      "Your games look like abstract art. Engines weep. Opponents stare at the screen. You're not sure if you're a genius or just chaotic — but the results speak for themselves.",
    emoji: '🌪️',
    gradient: ['#3a1a5c', '#5c3a1a'],
  },
  marathoner: {
    id: 'marathoner',
    name: 'The Marathoner',
    tagline: "You're still playing? It's been 3 hours.",
    description:
      "Rapid and Classical are your domain. You think deeply, move slowly, and outlast everyone. Chess isn't a sprint — it's a beautiful, grueling marathon.",
    emoji: '🏃',
    gradient: ['#1a3a2a', '#2a5c3a'],
  },
  tactician: {
    id: 'tactician',
    name: 'The Tactician',
    tagline: 'Sacrifices > Plans.',
    description:
      "You see the board differently. Where others see pieces, you see combinations. That knight sacrifice on move 14? You saw it on move 8. Respect.",
    emoji: '⚔️',
    gradient: ['#3a2a1a', '#5c3a1a'],
  },
  eternal_optimist: {
    id: 'eternal_optimist',
    name: 'The Eternal Optimist',
    tagline: 'Every loss is a learning opportunity.',
    description:
      "You play more games than anyone, you keep getting better, and somehow you're still having fun. Chess is a journey, and you're in it for the long haul. Admirable.",
    emoji: '🌱',
    gradient: ['#1a3a1a', '#3a5c2a'],
  },
};

// ─── Scoring Rules ────────────────────────────────────────────────────────────
interface PersonaScore {
  id: PersonaId;
  score: number;
}

export function classifyPersona(
  metrics: WrappedMetrics
): { persona: WrappedPersona; confidence: number } {
  const scores: PersonaScore[] = Object.keys(PERSONAS).map(id => ({
    id: id as PersonaId,
    score: 0,
  }));

  const add = (id: PersonaId, points: number) => {
    const entry = scores.find(s => s.id === id);
    if (entry) entry.score += points;
  };

  const { totalGames, winRate, nightOwlIndex, favoriteTimeControl,
    longestWinStreak, longestLossStreak, ratingChange, topOpenings,
    timeControlBreakdown } = metrics;

  // ── Bullet King ──
  const bulletPct = (timeControlBreakdown.find(t => t.control === 'bullet')?.count ?? 0) / Math.max(totalGames, 1);
  add('bullet_king', bulletPct * 30);
  if (bulletPct > 0.6) add('bullet_king', 20);

  // ── Marathoner ──
  const slowPct = ((timeControlBreakdown.find(t => t.control === 'rapid')?.count ?? 0) +
    (timeControlBreakdown.find(t => t.control === 'classical')?.count ?? 0)) / Math.max(totalGames, 1);
  add('marathoner', slowPct * 30);
  if (slowPct > 0.5) add('marathoner', 15);

  // ── Night Owl ──
  add('night_owl', nightOwlIndex * 40);
  if (nightOwlIndex > 0.4) add('night_owl', 20);

  // ── Grinder ──
  if (winRate > 0.55 && (favoriteTimeControl === 'rapid' || favoriteTimeControl === 'classical')) {
    add('grinder', 25);
  }
  if (longestWinStreak >= 10) add('grinder', 15);
  add('grinder', winRate * 20);

  // ── Scholar ──
  // Scholar plays mainline openings (e.g. A00-A99 Flank, B00-B99 Semi-open, C00-D99 Open/Closed)
  const mainlineCount = topOpenings.filter(o =>
    /^[BCDE]\d{2}$/.test(o.eco)
  ).reduce((s, o) => s + o.count, 0);
  add('scholar', (mainlineCount / Math.max(totalGames, 1)) * 30);

  // ── Perfectionist ──
  if (totalGames < 200 && winRate > 0.6) add('perfectionist', 30);
  if (totalGames < 100 && winRate > 0.65) add('perfectionist', 20);

  // ── Eternal Optimist ──
  add('eternal_optimist', Math.min(totalGames / 1000, 1) * 30);
  if (ratingChange > 50) add('eternal_optimist', 20);

  // ── Chaos Agent ──
  // Unusual openings (off the beaten path)
  const unusualCount = topOpenings.filter(o => /^A[0-3]\d$/.test(o.eco)).reduce((s, o) => s + o.count, 0);
  add('chaos_agent', (unusualCount / Math.max(totalGames, 1)) * 25);
  if (longestLossStreak > 5 && longestWinStreak > 8) add('chaos_agent', 15); // wild swings

  // ── Comeback Kid ──
  if (longestLossStreak >= 5 && winRate > 0.5) add('comeback_kid', 25);
  if (ratingChange > 0 && longestLossStreak >= 5) add('comeback_kid', 15);

  // ── Gambiteer ──
  // Gambit openings typically have ECOs: A57 (Benko), B21 (Smith-Morra), C30-C45 range, D30s
  const gambitNames = topOpenings.filter(o =>
    o.name.toLowerCase().includes('gambit')
  ).reduce((s, o) => s + o.count, 0);
  add('gambiteer', (gambitNames / Math.max(totalGames, 1)) * 40);

  // ── Tactician ──
  // Proxy: high win rate in bullet (less time, more tactics)
  const bulletWinRate = (() => {
    const b = timeControlBreakdown.find(t => t.control === 'bullet');
    if (!b || b.count === 0) return 0;
    return b.wins / b.count;
  })();
  add('tactician', bulletWinRate * 20);
  if (winRate > 0.6 && totalGames > 100) add('tactician', 15);

  // ─── Find winner ───────────────────────────────────────────────────────────
  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0];
  const runnerUp = scores[1];

  const maxPossible = 60; // rough max score any persona can achieve
  const confidence = Math.min(
    1,
    (winner.score - (runnerUp?.score ?? 0)) / maxPossible + 0.3
  );

  return {
    persona: PERSONAS[winner.id],
    confidence: Math.round(confidence * 100) / 100,
  };
}
