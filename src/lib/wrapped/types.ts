// ─── Chess Wrapped — Type Definitions ────────────────────────────────────────

export type Platform = 'chess.com' | 'lichess';
export type TimeControl = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence' | 'unknown';
export type GameResult = 'win' | 'draw' | 'loss';

export interface Game {
  id: string;
  platform: Platform;
  playedAt: Date;           // UTC timestamp of game start
  timeControl: TimeControl;
  result: GameResult;       // from the perspective of the tracked player
  playerRating: number;
  opponentRating: number;
  playerColor: 'white' | 'black';
  openingEco: string;       // ECO code e.g. "B20"
  openingName: string;      // Human-readable name e.g. "Sicilian Defense"
  durationSeconds: number;  // total clock time used (both sides)
  url: string;
}

export interface OpeningStats {
  eco: string;
  name: string;
  count: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface TimeControlStats {
  control: TimeControl;
  count: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface WrappedMetrics {
  year: number;
  totalGames: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;          // 0–1
  totalTimeSeconds: number;

  // Openings
  topOpenings: OpeningStats[];

  // Time controls
  timeControlBreakdown: TimeControlStats[];
  favoriteTimeControl: TimeControl;

  // Streaks & rating
  longestWinStreak: number;
  longestLossStreak: number;
  currentStreak: number;    // positive = win streak, negative = loss streak
  peakRating: number;
  peakRatingDate: string;   // ISO date string
  startRating: number;
  endRating: number;
  ratingChange: number;     // endRating - startRating

  // Best win
  bestWinOpponentRating: number;
  bestWinUrl: string;
  bestWinDate: string;

  // Timing habits
  nightOwlIndex: number;    // 0–1, proportion of games midnight–5 AM
  gamesByHour: number[];    // [24] index = hour (0–23)
  gamesByMonth: number[];   // [12] index = month (0=Jan)
  gamesByDayOfWeek: number[]; // [7] index = 0=Sun
  busiestMonth: number;     // 0–11
  busiestHour: number;      // 0–23

  // Monthly rating trend
  ratingByMonth: (number | null)[]; // [12] null if no games that month
  
  firstGameYear: number; // The year the user's first game was played
  
  // Partial flag
  isPartial: boolean;
  fetchedFrom: Platform[];
}

export type PersonaId =
  | 'grinder'
  | 'gambiteer'
  | 'bullet_king'
  | 'scholar'
  | 'night_owl'
  | 'comeback_kid'
  | 'perfectionist'
  | 'chaos_agent'
  | 'marathoner'
  | 'tactician'
  | 'eternal_optimist';

export interface WrappedPersona {
  id: PersonaId;
  name: string;
  tagline: string;
  description: string;
  emoji: string;
  gradient: [string, string]; // CSS gradient colors
}

export interface WrappedSession {
  username: string;
  platform: Platform | 'both';
  year: number;
  status: 'ready' | 'partial' | 'error';
  metrics: WrappedMetrics;
  persona: WrappedPersona;
  confidence: number; // 0–1
  generatedAt: string; // ISO timestamp
  avatarUrl?: string;
}
