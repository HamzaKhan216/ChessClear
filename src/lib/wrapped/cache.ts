import type { WrappedSession } from './types';

const CACHE_PREFIX = 'chess_wrapped_v1_';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface CacheEntry {
  session: WrappedSession;
  cachedAt: number; // epoch ms
}

function cacheKey(username: string, platform: string, year: number): string {
  return `${CACHE_PREFIX}${platform}_${username.toLowerCase()}_${year}`;
}

export function getCachedSession(
  username: string,
  platform: string,
  year: number
): WrappedSession | null {
  try {
    const raw = localStorage.getItem(cacheKey(username, platform, year));
    if (!raw) return null;

    const entry: CacheEntry = JSON.parse(raw);
    const age = Date.now() - entry.cachedAt;
    if (age > CACHE_TTL_MS) {
      localStorage.removeItem(cacheKey(username, platform, year));
      return null;
    }
    return entry.session;
  } catch {
    return null;
  }
}

export function setCachedSession(
  username: string,
  platform: string,
  year: number,
  session: WrappedSession
): void {
  try {
    const entry: CacheEntry = { session, cachedAt: Date.now() };
    localStorage.setItem(cacheKey(username, platform, year), JSON.stringify(entry));
  } catch {
    // localStorage quota exceeded — silently ignore
  }
}

export function clearCachedSession(
  username: string,
  platform: string,
  year: number
): void {
  try {
    localStorage.removeItem(cacheKey(username, platform, year));
  } catch {
    // ignore
  }
}
