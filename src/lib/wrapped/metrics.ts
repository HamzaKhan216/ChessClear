import type {
  Game,
  WrappedMetrics,
  OpeningStats,
  TimeControlStats,
  TimeControl,
  Platform,
} from './types';

interface Accumulator {
  wins: number;
  draws: number;
  losses: number;
  totalTimeSeconds: number;

  // Openings: eco → stats
  openings: Map<string, { name: string; wins: number; draws: number; losses: number }>;

  // Time controls
  timeControls: Map<TimeControl, { wins: number; draws: number; losses: number }>;

  // Streak tracking
  currentWinStreak: number;
  currentLossStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;

  // Rating
  peakRating: number;
  peakRatingDate: Date | null;
  startRating: number | null;
  endRating: number;
  startDate: Date | null;
  latestDate: Date | null;

  // Best win
  bestWinOpponentRating: number;
  bestWinUrl: string;
  bestWinDate: Date | null;

  // Timing
  gamesByHour: number[];
  gamesByMonth: number[];
  gamesByDayOfWeek: number[];
  nightGamesCount: number;
  totalGamesWithTime: number;

  // Monthly rating (sum + count for averaging)
  ratingByMonthSum: number[];
  ratingByMonthCount: number[];
}

function makeAccumulator(): Accumulator {
  return {
    wins: 0,
    draws: 0,
    losses: 0,
    totalTimeSeconds: 0,
    openings: new Map(),
    timeControls: new Map(),
    currentWinStreak: 0,
    currentLossStreak: 0,
    longestWinStreak: 0,
    longestLossStreak: 0,
    peakRating: 0,
    peakRatingDate: null,
    startRating: null,
    endRating: 0,
    startDate: null,
    latestDate: null,
    bestWinOpponentRating: 0,
    bestWinUrl: '',
    bestWinDate: null,
    gamesByHour: new Array(24).fill(0),
    gamesByMonth: new Array(12).fill(0),
    gamesByDayOfWeek: new Array(7).fill(0),
    nightGamesCount: 0,
    totalGamesWithTime: 0,
    ratingByMonthSum: new Array(12).fill(0),
    ratingByMonthCount: new Array(12).fill(0),
  };
}

export function computeWrappedMetrics(
  games: Game[],
  year: number,
  isPartial: boolean,
  fetchedFrom: Platform[]
): WrappedMetrics {
  if (games.length === 0) {
    return emptyMetrics(year, isPartial, fetchedFrom);
  }

  // Sort chronologically for accurate streak and start/end rating tracking
  const sorted = [...games].sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime());

  // ─── Single O(n) pass ──────────────────────────────────────────────────────
  const acc = sorted.reduce((a: Accumulator, g: Game) => {
    // Results
    if (g.result === 'win') {
      a.wins++;
      a.currentWinStreak++;
      a.currentLossStreak = 0;
      if (a.currentWinStreak > a.longestWinStreak) a.longestWinStreak = a.currentWinStreak;
    } else if (g.result === 'loss') {
      a.losses++;
      a.currentLossStreak++;
      a.currentWinStreak = 0;
      if (a.currentLossStreak > a.longestLossStreak) a.longestLossStreak = a.currentLossStreak;
    } else {
      a.draws++;
      a.currentWinStreak = 0;
      a.currentLossStreak = 0;
    }

    // Time
    a.totalTimeSeconds += g.durationSeconds;

    // Openings - use the name from the fetcher, only fix if truly invalid
    const openingName = (g.openingName && !g.openingName.toLowerCase().includes('unknown') && g.openingName.length > 2) 
      ? g.openingName 
      : 'Standard Opening';
    
    const existing = a.openings.get(g.openingEco);
    if (existing) {
      existing.wins += g.result === 'win' ? 1 : 0;
      existing.draws += g.result === 'draw' ? 1 : 0;
      existing.losses += g.result === 'loss' ? 1 : 0;
    } else {
      a.openings.set(g.openingEco, {
        name: openingName,
        wins: g.result === 'win' ? 1 : 0,
        draws: g.result === 'draw' ? 1 : 0,
        losses: g.result === 'loss' ? 1 : 0,
      });
    }

    // Time controls
    const tc = a.timeControls.get(g.timeControl) ?? { wins: 0, draws: 0, losses: 0 };
    tc.wins += g.result === 'win' ? 1 : 0;
    tc.draws += g.result === 'draw' ? 1 : 0;
    tc.losses += g.result === 'loss' ? 1 : 0;
    a.timeControls.set(g.timeControl, tc);

    // Rating tracking
    if (a.startRating === null) {
      a.startRating = g.playerRating;
      a.startDate = g.playedAt;
    }
    a.endRating = g.playerRating;
    a.latestDate = g.playedAt;

    if (g.playerRating > a.peakRating) {
      a.peakRating = g.playerRating;
      a.peakRatingDate = g.playedAt;
    }

    // Best win
    if (g.result === 'win' && g.opponentRating > a.bestWinOpponentRating) {
      a.bestWinOpponentRating = g.opponentRating;
      a.bestWinUrl = g.url;
      a.bestWinDate = g.playedAt;
    }

    // Timing
    const hour = g.playedAt.getUTCHours();
    const month = g.playedAt.getUTCMonth(); // 0–11
    const dow = g.playedAt.getUTCDay();    // 0=Sun

    a.gamesByHour[hour]++;
    a.gamesByMonth[month]++;
    a.gamesByDayOfWeek[dow]++;

    // Night owl: midnight to 5 AM
    if (hour >= 0 && hour < 5) a.nightGamesCount++;
    a.totalGamesWithTime++;

    // Monthly rating
    a.ratingByMonthSum[month] += g.playerRating;
    a.ratingByMonthCount[month]++;

    return a;
  }, makeAccumulator());

  // ─── Derive final metrics ──────────────────────────────────────────────────
  const totalGames = sorted.length;
  const winRate = totalGames > 0 ? acc.wins / totalGames : 0;

  // Top openings (sorted by count, top 5)
  const topOpenings: OpeningStats[] = Array.from(acc.openings.entries())
    .map(([eco, s]) => ({
      eco,
      name: s.name,
      count: s.wins + s.draws + s.losses,
      wins: s.wins,
      draws: s.draws,
      losses: s.losses,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Time control breakdown
  const timeControlBreakdown: TimeControlStats[] = Array.from(acc.timeControls.entries())
    .map(([control, s]) => ({
      control,
      count: s.wins + s.draws + s.losses,
      wins: s.wins,
      draws: s.draws,
      losses: s.losses,
    }))
    .sort((a, b) => b.count - a.count);

  const favoriteTimeControl: TimeControl =
    timeControlBreakdown[0]?.control ?? 'blitz';

  // Current streak (positive = wins, negative = losses)
  const currentStreak =
    acc.currentWinStreak > 0
      ? acc.currentWinStreak
      : acc.currentLossStreak > 0
      ? -acc.currentLossStreak
      : 0;

  // Night owl index
  const nightOwlIndex =
    acc.totalGamesWithTime > 0 ? acc.nightGamesCount / acc.totalGamesWithTime : 0;

  // Busiest month / hour
  const busiestMonth = acc.gamesByMonth.indexOf(Math.max(...acc.gamesByMonth));
  const busiestHour = acc.gamesByHour.indexOf(Math.max(...acc.gamesByHour));

  // Monthly average rating
  const ratingByMonth: (number | null)[] = acc.ratingByMonthSum.map((sum, i) =>
    acc.ratingByMonthCount[i] > 0 ? Math.round(sum / acc.ratingByMonthCount[i]) : null
  );

  return {
    year,
    firstGameYear: acc.startDate ? acc.startDate.getFullYear() : year,
    totalGames,
    wins: acc.wins,
    draws: acc.draws,
    losses: acc.losses,
    winRate,
    totalTimeSeconds: acc.totalTimeSeconds,
    topOpenings,
    timeControlBreakdown,
    favoriteTimeControl,
    longestWinStreak: acc.longestWinStreak,
    longestLossStreak: acc.longestLossStreak,
    currentStreak,
    peakRating: acc.peakRating,
    peakRatingDate: acc.peakRatingDate?.toISOString() ?? '',
    startRating: acc.startRating ?? 0,
    endRating: acc.endRating,
    ratingChange: (acc.startRating !== null ? acc.endRating - acc.startRating : 0),
    bestWinOpponentRating: acc.bestWinOpponentRating,
    bestWinUrl: acc.bestWinUrl,
    bestWinDate: acc.bestWinDate?.toISOString() ?? '',
    nightOwlIndex,
    gamesByHour: acc.gamesByHour,
    gamesByMonth: acc.gamesByMonth,
    gamesByDayOfWeek: acc.gamesByDayOfWeek,
    busiestMonth,
    busiestHour,
    ratingByMonth,
    isPartial,
    fetchedFrom,
  };
}

function emptyMetrics(year: number, isPartial: boolean, fetchedFrom: Platform[]): WrappedMetrics {
  return {
    year,
    firstGameYear: year,
    totalGames: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    winRate: 0,
    totalTimeSeconds: 0,
    topOpenings: [],
    timeControlBreakdown: [],
    favoriteTimeControl: 'blitz',
    longestWinStreak: 0,
    longestLossStreak: 0,
    currentStreak: 0,
    peakRating: 0,
    peakRatingDate: '',
    startRating: 0,
    endRating: 0,
    ratingChange: 0,
    bestWinOpponentRating: 0,
    bestWinUrl: '',
    bestWinDate: '',
    nightOwlIndex: 0,
    gamesByHour: new Array(24).fill(0),
    gamesByMonth: new Array(12).fill(0),
    gamesByDayOfWeek: new Array(7).fill(0),
    busiestMonth: 0,
    busiestHour: 0,
    ratingByMonth: new Array(12).fill(null),
    isPartial,
    fetchedFrom,
  };
}
