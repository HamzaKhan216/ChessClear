import type { Game, Platform, TimeControl, GameResult } from './types';

// ─── PGN header parser ────────────────────────────────────────────────────────
function parsePgnHeaders(pgn: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const lines = pgn.split('\n');
  for (const line of lines) {
    const m = line.match(/^\[(\w+)\s+"([^"]*)"\]/);
    if (m) headers[m[1]] = m[2];
  }
  return headers;
}

// ─── ECO Opening Mapper ───────────────────────────────────────────────────────
// Maps ECO prefix codes to human-friendly opening names.
// Used when Chess.com omits the Opening PGN header (very common).
const ECO_MAP: Array<[RegExp, string]> = [
  // A: Flank / irregular openings
  [/^A00$/, "Irregular Opening"],
  [/^A0[1-9]/, "Nimzo-Larsen Attack"],
  [/^A1[0-9]/, "English Opening"],
  [/^A2[0-9]/, "English Opening"],
  [/^A3[0-9]/, "English / Symmetrical"],
  [/^A4[0-9]/, "Queen's Indian / Modern"],
  [/^A5[0-9]/, "Benoni Defense"],
  [/^A6[0-9]/, "Benoni Defense"],
  [/^A7[0-9]/, "Benoni / Dutch Defense"],
  [/^A8[0-9]/, "Dutch Defense"],
  [/^A9[0-9]/, "Dutch Defense"],
  // B: Semi-open games (1.e4, not 1...e5)
  [/^B0[0-9]/, "Scandinavian / Alekhine's Defense"],
  [/^B1[0-9]/, "Caro-Kann Defense"],
  [/^B2[0-9]/, "Sicilian Defense"],
  [/^B3[0-9]/, "Sicilian Defense"],
  [/^B4[0-9]/, "Sicilian Defense"],
  [/^B5[0-9]/, "Sicilian Defense"],
  [/^B6[0-9]/, "Sicilian Defense"],
  [/^B7[0-9]/, "Sicilian Dragon"],
  [/^B8[0-9]/, "Sicilian Scheveningen"],
  [/^B9[0-9]/, "Sicilian Najdorf"],
  // C: Open games (1.e4 e5)
  [/^C0[0-9]/, "French Defense"],
  [/^C1[0-9]/, "French Defense"],
  [/^C2[0-9]/, "King's Pawn / Bishop's Opening"],
  [/^C3[0-9]/, "King's Gambit"],
  [/^C4[0-9]/, "King's Knight Opening"],
  [/^C5[0-9]/, "Italian / Two Knights"],
  [/^C6[0-9]/, "Ruy López"],
  [/^C7[0-9]/, "Ruy López"],
  [/^C8[0-9]/, "Ruy López"],
  [/^C9[0-9]/, "Ruy López"],
  // D: Closed / Semi-closed (1.d4 d5)
  [/^D0[0-9]/, "Queen's Pawn Game"],
  [/^D1[0-9]/, "Slav Defense"],
  [/^D2[0-9]/, "Queen's Gambit Accepted"],
  [/^D3[0-9]/, "Queen's Gambit Declined"],
  [/^D4[0-9]/, "Queen's Gambit Declined / Semi-Slav"],
  [/^D5[0-9]/, "Queen's Gambit Declined"],
  [/^D6[0-9]/, "Queen's Gambit Declined"],
  [/^D7[0-9]/, "Grünfeld Defense"],
  [/^D8[0-9]/, "Grünfeld Defense"],
  [/^D9[0-9]/, "Grünfeld Defense"],
  // E: Indian defenses (1.d4 Nf6)
  [/^E0[0-9]/, "Catalan Opening"],
  [/^E1[0-9]/, "Queen's Indian Defense"],
  [/^E2[0-9]/, "Nimzo-Indian Defense"],
  [/^E3[0-9]/, "Nimzo-Indian Defense"],
  [/^E4[0-9]/, "Nimzo-Indian Defense"],
  [/^E5[0-9]/, "King's Indian Defense"],
  [/^E6[0-9]/, "King's Indian Defense"],
  [/^E7[0-9]/, "King's Indian Defense"],
  [/^E8[0-9]/, "King's Indian Defense"],
  [/^E9[0-9]/, "King's Indian Defense"],
];

function getOpeningName(eco: string, pgnOpening?: string): string {
  // Use PGN Opening if available and valid
  if (pgnOpening && pgnOpening.trim()) {
    const pgn = pgnOpening.trim();
    const pgnLower = pgn.toLowerCase();
    if (!pgnLower.includes('unknown') && pgn.length > 3) {
      return pgn;
    }
  }
  
  // Clean and extract ECO prefix
  const cleanEco = (eco || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (!cleanEco || cleanEco.length < 2) {
    return 'Standard Opening';
  }
  
  // Use first 2 characters for prefix lookup
  const prefix = cleanEco.substring(0, 2);
  
  const prefixMap: Record<string, string> = {
    'A0': 'Nimzo-Larsen Attack',
    'A1': 'English Opening',
    'A2': 'English Opening',
    'A3': 'English / Symmetrical',
    'A4': "Queen's Indian / Modern",
    'A5': 'Benoni Defense',
    'A6': 'Benoni Defense',
    'A7': 'Benoni / Dutch Defense',
    'A8': 'Dutch Defense',
    'A9': 'Dutch Defense',
    'B0': 'Scandinavian / Alekhine',
    'B1': 'Caro-Kann Defense',
    'B2': 'Sicilian Defense',
    'B3': 'Sicilian Defense',
    'B4': 'Sicilian Defense',
    'B5': 'Sicilian Defense',
    'B6': 'Sicilian Defense',
    'B7': 'Sicilian Dragon',
    'B8': 'Sicilian Scheveningen',
    'B9': 'Sicilian Najdorf',
    'C0': 'French Defense',
    'C1': 'French Defense',
    'C2': "King's Pawn Opening",
    'C3': "King's Gambit",
    'C4': "King's Knight Opening",
    'C5': 'Italian Game',
    'C6': 'Ruy López',
    'C7': 'Ruy López',
    'C8': 'Ruy López',
    'C9': 'Ruy López',
    'D0': "Queen's Pawn Game",
    'D1': 'Slav Defense',
    'D2': "Queen's Gambit Accepted",
    'D3': "Queen's Gambit Declined",
    'D4': "Queen's Gambit Declined",
    'D5': "Queen's Gambit Declined",
    'D6': "Queen's Gambit Declined",
    'D7': 'Grünfeld Defense',
    'D8': 'Grünfeld Defense',
    'D9': 'Grünfeld Defense',
    'E0': 'Catalan Opening',
    'E1': "Queen's Indian Defense",
    'E2': 'Nimzo-Indian Defense',
    'E3': 'Nimzo-Indian Defense',
    'E4': "King's Indian Defense",
    'E5': "King's Indian Defense",
    'E6': "King's Indian Defense",
    'E7': "King's Indian Defense",
    'E8': "King's Indian Defense",
    'E9': "King's Indian Defense",
  };
  
  return prefixMap[prefix] || `Standard Opening`;
}

function classifyTimeControl(tc: string): TimeControl {
  if (!tc || tc === '-') return 'unknown';
  // Formats: "600+5", "180", "1/86400", "300+0"
  const parts = tc.split('+');
  const base = parseInt(parts[0] ?? '0', 10);
  const increment = parseInt(parts[1] ?? '0', 10);
  const estimated = base + increment * 40; // estimated game length in seconds
  if (estimated < 180) return 'bullet';
  if (estimated < 600) return 'blitz';
  if (estimated < 1800) return 'rapid';
  if (tc.includes('/')) return 'correspondence';
  return 'classical';
}

function parseResult(resultStr: string, playedWhite: boolean): GameResult {
  if (resultStr === '1/2-1/2') return 'draw';
  if (resultStr === '1-0') return playedWhite ? 'win' : 'loss';
  if (resultStr === '0-1') return playedWhite ? 'loss' : 'win';
  return 'draw';
}

// ─── Chess.com Fetcher ────────────────────────────────────────────────────────
async function fetchChessComMonth(
  username: string,
  year: number,
  month: number,
  signal: AbortSignal
): Promise<Game[]> {
  const mm = String(month).padStart(2, '0');
  const url = `https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/${year}/${mm}`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const data = await res.json() as { games?: unknown[] };
    if (!data.games) return [];

    return (data.games as Array<Record<string, unknown>>).map((g, idx) => {
      const pgn = (g.pgn as string) ?? '';
      const headers = parsePgnHeaders(pgn);
      const whiteUsername = (g.white as Record<string, string>)?.username?.toLowerCase() ?? '';
      const playedWhite = whiteUsername === username.toLowerCase();
      const tc = (g.time_control as string) ?? '';
      const dateStr = headers['Date'] ?? `${year}.${mm}.01`;
      const dateNorm = dateStr.replace(/\./g, '-');
      const endTime = (g.end_time as number) ?? 0;
      const playedAt = endTime ? new Date(endTime * 1000) : new Date(dateNorm);

      const whiteRating = parseInt(String((g.white as Record<string, unknown>)?.rating ?? 1200), 10);
      const blackRating = parseInt(String((g.black as Record<string, unknown>)?.rating ?? 1200), 10);
      const playerRating = playedWhite ? whiteRating : blackRating;
      const opponentRating = playedWhite ? blackRating : whiteRating;

      const resultStr = (g.pgn as string)?.match(/\[Result "([^"]+)"\]/)?.[1] ?? '*';
      const result = parseResult(resultStr, playedWhite);

      const openingEco = headers['ECO'] ?? 'A00';
      const openingName = getOpeningName(openingEco, headers['Opening']);

      const url_str = (g.url as string) ?? '';

      return {
        id: `chesscom_${year}_${mm}_${idx}`,
        platform: 'chess.com' as Platform,
        playedAt,
        timeControl: classifyTimeControl(tc),
        result,
        playerRating,
        opponentRating,
        playerColor: playedWhite ? 'white' : 'black',
        openingEco,
        openingName,
        durationSeconds: 0, // Chess.com PGN doesn't always have clock data
        url: url_str,
      } satisfies Game;
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    return [];
  }
}

export async function fetchChessComGames(
  username: string,
  year: number,
  signal: AbortSignal,
  onProgress?: (pct: number) => void
): Promise<Game[]> {
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const results = await Promise.allSettled(
    months.map((m, i) =>
      fetchChessComMonth(username, year, m, signal).then(games => {
        onProgress?.(((i + 1) / 12) * 50); // first 50% of progress
        return games;
      })
    )
  );
  return results.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
}

// ─── Lichess Fetcher ──────────────────────────────────────────────────────────
export async function fetchLichessGames(
  username: string,
  year: number,
  signal: AbortSignal,
  onProgress?: (count: number) => void
): Promise<Game[]> {
  const since = new Date(`${year}-01-01T00:00:00Z`).getTime();
  const until = new Date(`${year}-12-31T23:59:59Z`).getTime();

  const url =
    `https://lichess.org/api/games/user/${encodeURIComponent(username)}` +
    `?since=${since}&until=${until}&pgnInJson=true&opening=true&clocks=true`;

  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/x-ndjson' },
  });

  if (!res.ok || !res.body) return [];

  const games: Game[] = [];
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let count = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const g = JSON.parse(trimmed) as Record<string, unknown>;
          const players = g.players as Record<string, Record<string, unknown>> | undefined;
          if (!players) continue;

          const isWhite = (players.white?.user as Record<string, string>)?.name?.toLowerCase() === username.toLowerCase();
          const tc = (g.speed as string) ?? 'blitz';
          const playedAt = new Date((g.createdAt as number) ?? Date.now());
          const status = (g.status as string) ?? 'draw';
          const winner = (g.winner as string | undefined);

          let result: GameResult = 'draw';
          if (winner === 'white') result = isWhite ? 'win' : 'loss';
          else if (winner === 'black') result = isWhite ? 'loss' : 'win';
          else if (status === 'stalemate' || status === 'draw') result = 'draw';

          const playerRating = parseInt(String(isWhite ? players.white?.rating : players.black?.rating) ?? '1200', 10);
          const opponentRating = parseInt(String(isWhite ? players.black?.rating : players.white?.rating) ?? '1200', 10);

          const opening = g.opening as Record<string, string> | undefined;
          const openingEco = opening?.eco ?? 'A00';
          const openingName = getOpeningName(openingEco, opening?.name);

          const timeControlMap: Record<string, TimeControl> = {
            ultraBullet: 'bullet',
            bullet: 'bullet',
            blitz: 'blitz',
            rapid: 'rapid',
            classical: 'classical',
            correspondence: 'correspondence',
          };

          games.push({
            id: (g.id as string) ?? `lichess_${count}`,
            platform: 'lichess',
            playedAt,
            timeControl: timeControlMap[tc] ?? 'blitz',
            result,
            playerRating,
            opponentRating,
            playerColor: isWhite ? 'white' : 'black',
            openingEco,
            openingName,
            durationSeconds: 0,
            url: `https://lichess.org/${g.id}`,
          });

          count++;
          if (count % 50 === 0) onProgress?.(count);
        } catch {
          // skip malformed lines
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return games;
}

// ─── Combined Fetcher ─────────────────────────────────────────────────────────
export async function fetchAllGames(
  username: string,
  platform: 'chess.com' | 'lichess' | 'both',
  year: number,
  onProgress?: (pct: number) => void
): Promise<{ games: Game[]; isPartial: boolean; fetchedFrom: Platform[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  const fetchedFrom: Platform[] = [];
  let isPartial = false;

  try {
    let games: Game[] = [];

    if (platform === 'chess.com') {
      const g = await fetchChessComGames(username, year, controller.signal, onProgress);
      games = g;
      fetchedFrom.push('chess.com');
    } else if (platform === 'lichess') {
      const g = await fetchLichessGames(username, year, controller.signal, (count) => {
        onProgress?.(Math.min(90, count / 10));
      });
      games = g;
      fetchedFrom.push('lichess');
    } else {
      // Both
      const [chessComResult, lichessResult] = await Promise.allSettled([
        fetchChessComGames(username, year, controller.signal, (p) => onProgress?.(p * 0.5)),
        fetchLichessGames(username, year, controller.signal, (count) => {
          onProgress?.(50 + Math.min(45, count / 10));
        }),
      ]);
      if (chessComResult.status === 'fulfilled') {
        games.push(...chessComResult.value);
        fetchedFrom.push('chess.com');
      } else {
        isPartial = true;
      }
      if (lichessResult.status === 'fulfilled') {
        games.push(...lichessResult.value);
        fetchedFrom.push('lichess');
      } else {
        isPartial = true;
      }
    }

    onProgress?.(100);
    return { games, isPartial, fetchedFrom };
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      isPartial = true;
    }
    return { games: [], isPartial, fetchedFrom };
  } finally {
    clearTimeout(timeout);
  }
}
