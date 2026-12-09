# Chess.com / Lichess Game-Link Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a player paste a Chess.com or Lichess game URL into the analyze screen and load exactly that game into the analyzer, entirely from the browser.

**Architecture:** Two new pure/IO modules under `src/lib` own the link parsing and the network resolution; the existing `FORMATS` picker in `form.tsx` gains a fifth entry that routes to them. The Chess.com resolver binary-searches the player's month-archive list on per-month game-ID ranges for live games and scans newest-first for daily games; the Lichess path is a single request to the public export endpoint. No server route, no proxy, no new dependency.

**Tech Stack:** Next.js 15.1.11 App Router, React 18.3.1, TypeScript strict mode, Tailwind CSS 3.4.1, pinned `chess.js` GitHub commit `9cde04c51e6ad5f7898bf10a5c712efdf4af1488`, Vitest 5.1.2, jsdom 31.0.1, React Testing Library 16.3.3.

**Spec:** `docs/superpowers/specs/2026-12-07-game-link-import-design.md` — read it before starting; every API fact in it was measured against the live endpoints and the plan's decisions depend on them.

## Global Constraints

- Keep `chess.js` pinned to `github:jhlywa/chess.js#9cde04c51e6ad5f7898bf10a5c712efdf4af1488`; do not replace it with an npm release and do not run `npm update`.
- Keep every fetch client-side. Add **no** API route, no server component that fetches a game, and no proxy. The analyze page FAQ and the home page both promise "No data is sent to any server".
- Fetch only from `api.chess.com` and `lichess.org`. Never fetch `www.chess.com` — its callback endpoints send no `access-control-*` headers and would fail in the browser.
- Add no new dependency. No `localStorage`/`sessionStorage` key for this feature; the link is a one-shot input like a pasted PGN.
- Add no code comments unless the task explicitly requires them.
- New `src/lib` modules must not import from `src/components` — keep the library import graph free of React.
- The new platform type is `GamePlatform`, not `Platform` (`src/lib/wrapped/types.ts` already exports a different `Platform`).
- Do not reuse `GAMES_ERROR`, `USER_ERROR`, or `API_BLOCKING_ERROR` from `src/components/menu/analyze/selectChessCom.tsx`; the link flow has its own messages.
- Push exactly **one** page toast per failure. Rate limiting is a warning; everything else is an error.
- Preserve existing Tailwind/CSS tokens; do not hard-code new palette hex values in class names.
- Preserve any working-tree changes present when execution begins. Do not revert or edit unrelated files. `src/components/game/game.tsx`, `src/engine/stockfish.ts`, `src/components/menu/analyze/selectLichessOrg.tsx`, `src/engine/pgnClocks.ts` and several test files currently carry in-progress work.
- The standard task gate is `npm test`, `npm run lint`, and `npm run typecheck`.

## Review Focus

1. **A Chess.com link pasted with no `?username=`** — the player sees an inline username prompt rather than an error, and entering either player's username loads the game. **Owners:** T7, T8.
2. **A wrong username** — the message says the game is not in *this account's* public history and points at the other player's username, rather than claiming the game does not exist. **Owner:** T2, T8.
3. **The board is oriented to the viewer's side**, because `?username=` is the *viewer* and may be the opponent — accepted by decision, and the flip button is one click away. **Owners:** T8, T9.
4. **A Chess960 daily game** — `chess.js` rejects its Shredder-FEN castling rights, so the player gets "Couldn't read that game" instead of a broken board. **Owner:** T8.
5. **A daily game in a long-history account** — the scan can be 54 months and ~95 MB, so it must show progress and stay cancellable. **Owners:** T5, T7, T8.

---

## Phase A — Pure Link Parsing

### Task 1: Parse Chess.com and Lichess game links

**Files:**
- Create: `src/lib/gameLink.ts`
- Test: `src/lib/gameLink.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type GamePlatform = "chesscom" | "lichess"
  export type ChessComGameType = "live" | "daily"
  export type ParsedLink =
      | { platform: "chesscom", gameId: string, gameType: ChessComGameType, username: string | null }
      | { platform: "lichess", gameId: string }
  export function parseGameLink(input: string): ParsedLink | null
  export function isChessComGameId(id: string): boolean
  export function isLichessGameId(id: string): boolean
  ```
  `isChessComGameId` accepts 8–13 digits. `isLichessGameId` accepts 8–12 alphanumeric characters.
- Consumes: nothing.

- [ ] **Step 1: Write the failing tests**

In `src/lib/gameLink.test.ts`, import `describe`, `it`, `expect` explicitly from `vitest` (the repo does not enable globals). Cover exactly these cases:

```ts
describe("parseGameLink", () => {
  it("parses the motivating Chess.com live link", () => {
    expect(parseGameLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan&move=0")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: "itz_hamzakhan",
    })
  })

  it("parses a Chess.com live link without a username", () => {
    expect(parseGameLink("https://www.chess.com/game/live/188843389674")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    })
  })

  it("keeps the username exactly as typed", () => {
    expect(parseGameLink("https://www.chess.com/game/live/188843389674?username=STRONG_notSMART")?.username).toBe("STRONG_notSMART")
  })

  it("parses a Chess.com daily link", () => {
    expect(parseGameLink("https://www.chess.com/game/daily/847505968?username=itz_hamzakhan")).toEqual({
      platform: "chesscom", gameId: "847505968", gameType: "daily", username: "itz_hamzakhan",
    })
  })

  it("parses a Chess.com link without the www prefix and with a trailing slash and fragment", () => {
    expect(parseGameLink("https://chess.com/game/live/188843389674/#12")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    })
  })

  it("parses a scheme-less Chess.com host", () => {
    expect(parseGameLink("chess.com/game/live/188843389674?username=itz_hamzakhan")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: "itz_hamzakhan",
    })
  })

  it("parses a Lichess link", () => {
    expect(parseGameLink("https://lichess.org/L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" })
  })

  it("parses a Lichess link with a side suffix and a ply query", () => {
    expect(parseGameLink("https://lichess.org/L07dBpjM/black?ply=12")).toEqual({ platform: "lichess", gameId: "L07dBpjM" })
  })

  it("parses a scheme-less Lichess host", () => {
    expect(parseGameLink("lichess.org/L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" })
  })

  it("parses a bare Chess.com id as live", () => {
    expect(parseGameLink("188843389674")).toEqual({
      platform: "chesscom", gameId: "188843389674", gameType: "live", username: null,
    })
  })

  it("parses a bare Lichess id", () => {
    expect(parseGameLink("L07dBpjM")).toEqual({ platform: "lichess", gameId: "L07dBpjM" })
  })

  it.each([
    ["", "empty input"],
    ["   ", "whitespace only"],
    ["not a link", "free text"],
    ["https://www.chess.com/game/live/abc", "non-numeric Chess.com id"],
    ["https://www.chess.com/game/live/1234567", "too-short Chess.com id"],
    ["https://www.chess.com/member/itz_hamzakhan", "a profile URL"],
    ["https://example.com/game/live/188843389674", "an unrelated host"],
    ["https://lichess.org/short", "too-short Lichess id"],
    ["https://lichess.org/training", "a Lichess non-game path"],
  ])("returns null for %j (%s)", (input) => {
    expect(parseGameLink(input)).toBeNull()
  })
})

describe("isChessComGameId", () => {
  it("accepts 8 to 13 digits", () => {
    expect(isChessComGameId("847505968")).toBe(true)
    expect(isChessComGameId("188843389674")).toBe(true)
  })
  it("rejects non-digits and wrong lengths", () => {
    expect(isChessComGameId("1234567")).toBe(false)
    expect(isChessComGameId("12345678901234")).toBe(false)
    expect(isChessComGameId("L07dBpjM")).toBe(false)
  })
})

describe("isLichessGameId", () => {
  it("accepts 8 to 12 alphanumeric characters", () => {
    expect(isLichessGameId("L07dBpjM")).toBe(true)
  })
  it("rejects wrong lengths and non-alphanumerics", () => {
    expect(isLichessGameId("short")).toBe(false)
    expect(isLichessGameId("--------")).toBe(false)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/lib/gameLink.test.ts`
Expected: FAIL with a module-resolution error for `src/lib/gameLink`.

- [ ] **Step 3: Implement `src/lib/gameLink.ts`**

Implement exactly the rules in the spec's §5.1, in this order:

1. `const trimmed = input.trim()`. If empty, return `null`.
2. Decide "is a URL": `trimmed.includes("://")` is true, **or** `trimmed` starts with `chess.com/`, `www.chess.com/`, `lichess.org/`, or `www.lichess.org/` (case-insensitive). For the bare-host forms, prepend `https://`.
3. URL path: `const url = new URL(trimmed)`; `const host = url.hostname.toLowerCase().replace(/^www\./, "")`.
   - `host === "chess.com"`: split `url.pathname` on `/` and filter out empty segments. Require the segments to be `["game", "live" | "daily", id]` exactly. `gameType` is `segments[1]`. Require `isChessComGameId(segments[2])`; otherwise return `null`. `username` is `url.searchParams.get("username")`, or `null` when absent or the empty string. Return the Chess.com variant.
   - `host === "lichess.org"`: segments must be `["<id>"]` or `["<id>", "white" | "black"]`. Require `isLichessGameId(segments[0])`; otherwise return `null`. Return the Lichess variant.
   - Any other host: return `null`.
4. Bare ID: if `isChessComGameId(trimmed)`, return the Chess.com variant with `gameType: "live"` and `username: null`. Else if `isLichessGameId(trimmed)` **and** it contains at least one letter, return the Lichess variant. Else return `null`.
5. Wrap every `new URL(...)` in `try`/`catch` and return `null` on a throw.

Export `GamePlatform`, `ChessComGameType`, `ParsedLink`, `parseGameLink`, `isChessComGameId`, `isLichessGameId`. No `fetch`, no React, no imports at all.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/lib/gameLink.test.ts`
Expected: PASS, all cases green.

- [ ] **Step 5: Commit**

```bash
git add src/lib/gameLink.ts src/lib/gameLink.test.ts
git commit -m "feat: parse Chess.com and Lichess game links"
```

---

### Task 2: Define the link-specific error copy

**Files:**
- Create: `src/lib/gameLinkErrors.ts`
- Test: `src/lib/gameLinkErrors.test.ts`

**Interfaces:**
- Produces six `[title, detail]` string tuples, exported as `const`:
  ```ts
  export const INVALID_LINK_ERROR: [string, string]
  export const GAME_NOT_FOUND_ERROR: [string, string]
  export const USER_NOT_FOUND_ERROR: [string, string]
  export const NETWORK_ERROR: [string, string]
  export const RATE_LIMITED_ERROR: [string, string]
  export const INVALID_PGN_ERROR: [string, string]
  ```
- Consumes: nothing.

- [ ] **Step 1: Write the failing test**

In `src/lib/gameLinkErrors.test.ts`:

```ts
import { describe, it, expect } from "vitest"
import {
  INVALID_LINK_ERROR, GAME_NOT_FOUND_ERROR, USER_NOT_FOUND_ERROR,
  NETWORK_ERROR, RATE_LIMITED_ERROR, INVALID_PGN_ERROR,
} from "./gameLinkErrors"

describe("game link errors", () => {
  it.each([
    [INVALID_LINK_ERROR, "Not a game link", "Paste a Chess.com or Lichess game URL."],
    [USER_NOT_FOUND_ERROR, "Account not found", "No Chess.com account with that username."],
    [NETWORK_ERROR, "Couldn't reach Chess.com", "Check your internet connection and try again."],
    [RATE_LIMITED_ERROR, "Too many requests", "Chess.com is rate-limiting us. Wait a moment and try again."],
    [INVALID_PGN_ERROR, "Couldn't read that game", "The game data came back in a format we couldn't parse."],
  ])("has the expected title and detail", (error, title, detail) => {
    expect(error[0]).toBe(title)
    expect(error[1]).toBe(detail)
  })

  it("scopes the not-found message to the searched account", () => {
    expect(GAME_NOT_FOUND_ERROR[0]).toBe("Game not found")
    expect(GAME_NOT_FOUND_ERROR[1]).toBe("That game isn't in this account's public history. Check the username, or try the other player's username.")
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/lib/gameLinkErrors.test.ts`
Expected: FAIL with a module-resolution error for `src/lib/gameLinkErrors`.

- [ ] **Step 3: Implement `src/lib/gameLinkErrors.ts`**

Export the six constants with exactly the strings pinned in Step 1. Type each as `[string, string]`. No imports.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/lib/gameLinkErrors.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/gameLinkErrors.ts src/lib/gameLinkErrors.test.ts
git commit -m "feat: add game-link error messages"
```

---

## Phase B — Network Layer

### Task 3: Fetch and cache Chess.com archives, months, and Lichess exports

**Files:**
- Create: `src/lib/gameLinkFetch.ts`
- Test: `src/lib/gameLinkFetch.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{
      ok: boolean
      status: number
      json: () => Promise<unknown>
      text: () => Promise<string>
  }>

  export interface ChessComGame {
      url: string
      pgn: string
      end_time?: number
      time_class?: string
  }

  export type ResolveResult =
      | { ok: true, pgn: string }
      | { ok: false, reason: "not-found" | "user-not-found" | "network" | "rate-limited" | "aborted" }

  export function clearGameLinkCache(): void
  export async function fetchLichessPgn(gameId: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string | null>
  export async function fetchChessComArchives(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string[]>
  export async function fetchChessComMonth(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]>
  export async function fetchChessComMonthPgn(monthUrl: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<string>
  export async function fetchChessComCurrentGames(username: string, signal?: AbortSignal, fetchImpl?: FetchLike): Promise<ChessComGame[]>
  ```
- Consumes: nothing from earlier tasks.

- [ ] **Step 1: Write the failing tests**

In `src/lib/gameLinkFetch.test.ts`, build a small `FetchLike` stub helper and cover exactly these behaviours:

```ts
import { describe, it, expect, beforeEach } from "vitest"
import {
  clearGameLinkCache, fetchLichessPgn, fetchChessComArchives,
  fetchChessComMonth, fetchChessComCurrentGames, type FetchLike,
} from "./gameLinkFetch"

function stub(handler: (url: string) => { status?: number, body?: unknown, text?: string }): FetchLike {
  return async (url: string) => {
    const r = handler(url)
    const status = r.status ?? 200
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => r.body ?? {},
      text: async () => r.text ?? JSON.stringify(r.body ?? {}),
    }
  }
}
```

Test cases:

- `fetchChessComArchives("itz_hamzakhan")` calls exactly `https://api.chess.com/pub/player/itz_hamzakhan/games/archives` and returns the `archives` array from the JSON body.
- `fetchChessComArchives` returns `[]` for a `404` (unknown account).
- `fetchChessComArchives` returns `[]` for a `403` (Cloudflare challenge, treated as network) and the calling code surfaces it as a network error.
- `fetchChessComMonth(monthUrl)` returns the `games` array from the JSON body, each entry carrying `url` and `pgn`.
- `fetchChessComMonth` returns `[]` for a `404` (empty month, which does not happen in practice but must not crash).
- `fetchChessComCurrentGames("itz_hamzakhan")` calls exactly `https://api.chess.com/pub/player/itz_hamzakhan/games` and returns the `games` array.
- `fetchChessComCurrentGames` returns `[]` for a `404` (unknown account) **and** for accounts with no in-progress games (e.g., `hikaru` returns `{ games: [] }`).
- `fetchChessComCurrentGames` returns `[]` for a `403` (Cloudflare challenge).
- **The cache**: calling `fetchChessComMonth` twice with the same URL and the same stub fetches the URL **once** and returns equal results; calling it again after `clearGameLinkCache()` fetches it a second time. Call `clearGameLinkCache()` in `beforeEach` so tests do not leak into each other.
- **The cache key is the whole URL**, not the username: two different month URLs are fetched separately.
- A `429` response is surfaced to the caller as a thrown error whose message is `"rate-limited"` — the resolver turns it into `reason: "rate-limited"` in Task 4.
- A `403` response is surfaced as a thrown error whose message is `"network"` — it is a transient failure the player can retry, not a "not found" or "rate limited" condition.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: FAIL with a module-resolution error for `src/lib/gameLinkFetch`.

- [ ] **Step 3: Implement `src/lib/gameLinkFetch.ts`**

Create the module with:

- The `FetchLike` type above. Every exported function takes `fetchImpl?: FetchLike` as its last parameter and resolves it as `const doFetch = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)`.
- A module-level `const monthCache = new Map<string, ChessComGame[]>()`, and `export function clearGameLinkCache(): void { monthCache.clear() }`.
- `fetchChessComMonth(monthUrl, signal, fetchImpl)`: return `monthCache.get(monthUrl)` if present; otherwise `GET monthUrl`, parse `json()`, take `data.games ?? []`, store it in `monthCache` under `monthUrl`, and return it. A `404` returns `[]` **without** caching.
- `fetchChessComArchives(username, signal, fetchImpl)`: `GET https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`; a `404` returns `[]`; a `403` throws `new Error("network")`; otherwise return `data.archives ?? []`.
- `fetchChessComCurrentGames(username, signal, fetchImpl)`: `GET https://api.chess.com/pub/player/${encodeURIComponent(username)}/games`; a `404` returns `[]`; a `403` throws `new Error("network")`; otherwise return `data.games ?? []`.
- `fetchLichessPgn(gameId, signal, fetchImpl)`: `GET https://lichess.org/game/export/${encodeURIComponent(gameId)}`; a non-ok response returns `null`; otherwise return the response text.
- `fetchChessComMonthPgn(monthUrl, signal, fetchImpl)`: `GET ${monthUrl}/pgn`; a non-ok response returns `""`; otherwise return the response text.
- A shared private `request(url, signal, fetchImpl)` helper that performs the fetch with `{ signal }`, and:
  - if `status === 429`, throw `new Error("rate-limited")`;
  - if `status === 403`, throw `new Error("network")`;
  - if the fetch itself throws and the error name is `"AbortError"`, rethrow it unchanged;
  - any other throw is rethrown unchanged.
- Every request passes `signal` through to `fetch` when one is supplied.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/gameLinkFetch.ts src/lib/gameLinkFetch.test.ts
git commit -m "feat: fetch Chess.com archives and Lichess game exports"
```

---

### Task 4: Resolve a live Chess.com game by binary search

**Files:**
- Modify: `src/lib/gameLinkFetch.ts`
- Test: `src/lib/gameLinkFetch.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export async function resolveChessComGame(
      username: string,
      gameId: string,
      gameType: ChessComGameType,
      signal?: AbortSignal,
      onProgress?: (message: string) => void,
      fetchImpl?: FetchLike,
  ): Promise<ResolveResult>
  ```
  `ChessComGameType` is imported from `./gameLink`.
  For `gameType === "live"` this task implements the binary search; the `daily` branch is added in Task 5 and, until then, returns `{ ok: false, reason: "not-found" }`.
- Consumes: `fetchChessComArchives`, `fetchChessComMonth`, `clearGameLinkCache` and the `FetchLike` type from Task 3.

- [ ] **Step 1: Write the failing tests**

Add to `src/lib/gameLinkFetch.test.ts` a fixture that models a 4-month archive whose live-ID ranges are ordered by month:

```ts
const MONTH_URLS = [
  "https://api.chess.com/pub/player/testuser/games/2026/09",
  "https://api.chess.com/pub/player/testuser/games/2026/10",
  "https://api.chess.com/pub/player/testuser/games/2026/11",
  "https://api.chess.com/pub/player/testuser/games/2026/12",
]
```

Build months whose live IDs are `100..199`, `200..299`, `300..399`, `400..499` respectively, each game carrying `url: https://www.chess.com/game/live/<id>` and a `pgn` string that contains its own id.

Test cases:

- A target id inside the **last** month's range is found, and the stub records **at most 3** month fetches (the binary search must not scan all four).
- A target id inside the **first** month's range is found, with at most 3 month fetches.
- A target id that matches no game returns `{ ok: false, reason: "not-found" }`.
- An unknown account (the archives request returns `404`) returns `{ ok: false, reason: "user-not-found" }`.
- A `429` from any request returns `{ ok: false, reason: "rate-limited" }`.
- A `403` from any request returns `{ ok: false, reason: "network" }`.
- A network throw from any request returns `{ ok: false, reason: "network" }`.
- An aborted signal returns `{ ok: false, reason: "aborted" }`.
- **The neighbour-expansion branch:** a month whose live-ID range *contains* the target id but which does not contain the game must not end the search — the resolver must fetch the neighbouring month and find the game there.
- `onProgress` is called at least once with a string containing the month being checked.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: FAIL — `resolveChessComGame` is not exported.

- [ ] **Step 3: Implement `resolveChessComGame` in `src/lib/gameLinkFetch.ts`**

Implement the live branch exactly as the spec's §5.2 step 3 describes:

```
archives = await fetchChessComArchives(username, signal, fetchImpl)
if archives is empty -> return { ok: false, reason: "user-not-found" }

let lo = 0
let hi = archives.length - 1
while lo <= hi:
    mid = (lo + hi) >> 1
    onProgress?.(`Checking ${monthLabel(archives[mid])}…`)
    games = await fetchChessComMonth(archives[mid], signal, fetchImpl)
    if a game's url ends with "/live/<gameId>" -> return { ok: true, pgn: that game's pgn }
    liveIds = ids of games whose url contains "/live/"
    if liveIds is empty -> hi = mid - 1; continue
    if gameId < min(liveIds) -> hi = mid - 1; continue
    if gameId > max(liveIds) -> lo = mid + 1; continue
    // in range but absent: try neighbours before continuing
    for d of [1, 2, 3]:
        for j of [mid - d, mid + d]:
            if j < 0 or j >= archives.length: continue
            neighbourGames = await fetchChessComMonth(archives[j], signal, fetchImpl)
            if a neighbour game's url ends with "/live/<gameId>" -> return { ok: true, pgn: that game's pgn }

return { ok: false, reason: "not-found" }
```

Compare IDs numerically (`Number(gameId)`), not as strings — Chess.com IDs exceed `Number.MAX_SAFE_INTEGER` in principle but are currently 12 digits, which is inside the safe range; compare as numbers.

Add a private `monthLabel(monthUrl)` helper that turns `.../games/2026/12` into `"December 2026"` using a twelve-entry month-name array (`January`…`December`).

Wrap the whole body so that:
- a thrown error whose message is `"rate-limited"` → `{ ok: false, reason: "rate-limited" }`;
- a thrown `AbortError` (or an already-aborted signal) → `{ ok: false, reason: "aborted" }`;
- any other thrown error → `{ ok: false, reason: "network" }`.

The `gameType === "daily"` branch returns `{ ok: false, reason: "not-found" }` until Task 5 replaces it.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/gameLinkFetch.ts src/lib/gameLinkFetch.test.ts
git commit -m "feat: resolve a live Chess.com game by binary search"
```

---

### Task 5: Resolve a daily Chess.com game by newest-first scan

**Files:**
- Modify: `src/lib/gameLinkFetch.ts`
- Test: `src/lib/gameLinkFetch.test.ts`

**Interfaces:**
- Modifies: `resolveChessComGame` (same signature as Task 4) — the `gameType === "daily"` branch now performs the scan.
- Consumes: everything from Task 3 and Task 4, plus `ChessComGameType` from `./gameLink`.

- [ ] **Step 1: Write the failing tests**

Add to `src/lib/gameLinkFetch.test.ts`:

- A daily target id that is present in the **newest** month is found after exactly **one** month fetch (the current-games request is separate and is asserted separately).
- A daily target id that is present in the **oldest** month is found, and the stub shows the scan visited the months **newest-first**.
- A daily target id present only in the **current-games** response (`https://api.chess.com/pub/player/testuser/games`) is found without fetching any month at all.
- A daily target id that matches nothing returns `{ ok: false, reason: "not-found" }`.
- **The daily scan never prunes on the live-ID range:** a month whose live IDs are all `900000000000`+ and whose daily id is `847505968` (numerically far below every live id) is still searched and the daily game is found. Assert this by making the daily game live in the **second-newest** month and the live ids in that month all larger than the daily id.
- `onProgress` is called with a message matching `/Scanning month \d+ of \d+/` during a daily scan.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: FAIL — the daily branch still returns `not-found`.

- [ ] **Step 3: Implement the daily branch in `src/lib/gameLinkFetch.ts`**

Replace the daily branch of `resolveChessComGame` with exactly the spec's §5.2 step 2:

```
currentGames = await fetchChessComCurrentGames(username, signal, fetchImpl)
if a current game's url ends with "/daily/<gameId>" -> return { ok: true, pgn: that game's pgn }

archives = await fetchChessComArchives(username, signal, fetchImpl)
if archives is empty -> return { ok: false, reason: "user-not-found" }

for i = archives.length - 1 down to 0:
    onProgress?.(`Scanning month ${archives.length - i} of ${archives.length}…`)
    games = await fetchChessComMonth(archives[i], signal, fetchImpl)
    if a game's url ends with "/daily/<gameId>" -> return { ok: true, pgn: that game's pgn }

return { ok: false, reason: "not-found" }
```

The daily branch **must not** look at live ids at all, and **must not** call the binary search.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/lib/gameLinkFetch.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/gameLinkFetch.ts src/lib/gameLinkFetch.test.ts
git commit -m "feat: resolve a daily Chess.com game by newest-first scan"
```

---

## Phase C — UI

### Task 6: Add the Game Link picker entry

**Files:**
- Create: `public/images/link.svg`
- Modify: `src/components/menu/analyze/form.tsx`
- Test: `src/components/menu/analyze/form.test.tsx`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `FORMATS` gains a fifth entry, so the exported array's type stays `[string, string, string][]`:
  ```ts
  ["Game Link", `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/link.svg`, "link"]
  ```
  and `form.tsx` exports a helper `export function isLinkFormat(i: number): boolean { return FORMATS[i][2] === "link" }`.

- [ ] **Step 1: Write the failing test**

Create `src/components/menu/analyze/form.test.tsx`:

```ts
import { describe, it, expect } from "vitest"
import { FORMATS, isLinkFormat } from "./form"

describe("FORMATS", () => {
  it("appends Game Link at index 4 so saved format indices do not shift", () => {
    expect(FORMATS.map(f => f[0])).toEqual(["Chess.com", "Lichess.org", "PGN", "FEN", "Game Link"])
  })

  it("marks Game Link as the link kind", () => {
    expect(FORMATS[4][2]).toBe("link")
    expect(isLinkFormat(4)).toBe(true)
    expect(isLinkFormat(2)).toBe(false)
  })
})
```

This test only reads the exported array — it never renders — so `next/image` does
not need a mock here. (Task 8 renders `Form` and does need one.)

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/menu/analyze/form.test.tsx`
Expected: FAIL — `isLinkFormat` is not exported and `FORMATS` has four entries.

- [ ] **Step 3: Create `public/images/link.svg`**

A filled paperclip glyph in the same spirit as `public/images/pgn.svg` (which uses a hardcoded fill, not `currentColor`): a single `<svg>` with `viewBox="0 0 24 24"`, a `fill="#ffffff"` path, and no `stroke` attributes. It must be legible at 24 px on both the light and dark themes — use a solid shape, not a hairline.

- [ ] **Step 4: Modify `src/components/menu/analyze/form.tsx`**

- Append the entry to `FORMATS` **after** the existing four (never insert — the selected format is persisted as a numeric index in `localStorage` under the key `format`, so inserting would silently repoint every existing user's saved selection).
- Export `isLinkFormat(i: number): boolean`.
- Replace the `inputPlaceholder` expression with a three-way branch:
  ```ts
  const inputPlaceholder = isAPlatform(selected) ?
      `Enter your ${FORMATS[selected][0]} user here` :
      isLinkFormat(selected) ?
          "Paste a game link (Chess.com or Lichess)" :
          `Paste your ${FORMATS[selected][0]} code here`
  ```
- Leave the submit-button label expression alone — `isAPlatform(selected) ? "List games" : "Analyze"` already yields `"Analyze"` for the new kind.
- Leave the localStorage seeding effect alone — its `switch` is on the display name and the new name `"Game Link"` falls into `default:`, which clears the textarea.
- Do **not** add any `localStorage.setItem` for the link flow.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/components/menu/analyze/form.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add public/images/link.svg src/components/menu/analyze/form.tsx src/components/menu/analyze/form.test.tsx
git commit -m "feat: add a Game Link entry to the import format picker"
```

---

### Task 7: Build the username prompt and status line components

**Files:**
- Create: `src/components/menu/analyze/gameLinkForm.tsx`
- Test: `src/components/menu/analyze/gameLinkForm.test.tsx`

**Interfaces:**
- Produces:
  ```tsx
  export function GameLinkUsernamePrompt(props: { onSubmit: (username: string) => void, disabled?: boolean })
  export function GameLinkStatus(props: { message: string, onCancel: () => void })
  ```
  `GameLinkUsernamePrompt` renders a single-line `<input>` with the placeholder `"Which Chess.com account played this game?"` and a submit button labelled `"Analyze"`; pressing Enter in the input calls `onSubmit(value.trim())` and does **not** call it with an empty string. `GameLinkStatus` renders the `message` and a button labelled `"Cancel"` that calls `onCancel`.
- Consumes: nothing from earlier tasks.

- [ ] **Step 1: Write the failing test**

Create `src/components/menu/analyze/gameLinkForm.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { GameLinkUsernamePrompt, GameLinkStatus } from "./gameLinkForm"

describe("GameLinkUsernamePrompt", () => {
  it("submits the trimmed username", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    fireEvent.change(screen.getByPlaceholderText("Which Chess.com account played this game?"), { target: { value: "  itz_hamzakhan  " } })
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }))
    expect(onSubmit).toHaveBeenCalledWith("itz_hamzakhan")
  })

  it("submits on Enter", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    const input = screen.getByPlaceholderText("Which Chess.com account played this game?")
    fireEvent.change(input, { target: { value: "itz_hamzakhan" } })
    fireEvent.submit(input.closest("form") as HTMLFormElement)
    expect(onSubmit).toHaveBeenCalledWith("itz_hamzakhan")
  })

  it("does not submit an empty username", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    fireEvent.change(screen.getByPlaceholderText("Which Chess.com account played this game?"), { target: { value: "   " } })
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe("GameLinkStatus", () => {
  it("shows the message and cancels", () => {
    const onCancel = vi.fn()
    render(<GameLinkStatus message="Scanning month 34 of 156…" onCancel={onCancel} />)
    expect(screen.getByText("Scanning month 34 of 156…")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/menu/analyze/gameLinkForm.test.tsx`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Implement `src/components/menu/analyze/gameLinkForm.tsx`**

- `"use client"` at the top.
- `GameLinkUsernamePrompt` renders a `<form>` whose `onSubmit` calls `e.preventDefault()` and then `onSubmit(value.trim())` **only when the trimmed value is non-empty**. The form contains an `<input type="text">` with the pinned placeholder and a `<button type="submit">Analyze</button>`.
- `GameLinkStatus` renders `<span>{props.message}</span>` and a `<button type="button" onClick={props.onCancel}>Cancel</button>`.
- Reuse the repository's Tailwind tokens (`bg-backgroundBoxBox`, `text-foreground`, `border-border`, `rounded-borderRoundness`) rather than raw hex colours. Match the styling of the existing form controls in `src/components/menu/analyze/form.tsx`.
- No comments.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/menu/analyze/gameLinkForm.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/menu/analyze/gameLinkForm.tsx src/components/menu/analyze/gameLinkForm.test.tsx
git commit -m "feat: add game-link username prompt and status components"
```

---

### Task 8: Wire the resolver into the form

**Files:**
- Modify: `src/components/menu/analyze/form.tsx`
- Modify: `src/components/menu/analyze/form.test.tsx`

**Interfaces:**
- Consumes: `parseGameLink` and `ParsedLink` from `@/lib/gameLink` (Task 1); `fetchLichessPgn`, `resolveChessComGame`, `ResolveResult` from `@/lib/gameLinkFetch` (Tasks 3–5); the six error tuples from `@/lib/gameLinkErrors` (Task 2); `GameLinkUsernamePrompt` and `GameLinkStatus` from `./gameLinkForm` (Task 7); `pushPageError` / `pushPageWarning` from `@/components/errors/pageErrors`; `ErrorsContext` from `@/context/errors`; `Chess` from `chess.js`.
- Produces: no new exports.

- [ ] **Step 1: Write the failing tests**

Extend `src/components/menu/analyze/form.test.tsx`. Render `Form` with the props it declares today (`setData`, `selectGame`, `depth`, `selected`) wrapped in an `ErrorsContext.Provider` whose `setErrors` is a `vi.fn()`, and mock `@/lib/gameLinkFetch` with `vi.mock` so `fetchLichessPgn` and `resolveChessComGame` are controllable.

**Two requirements verified against the current code:**

1. **`next/image` must be mocked.** `form.tsx` renders `<Image>` for every picker
   entry and the picker renders five entries per format. `next/image` in jsdom
   is not usable without a stub. Add:
   ```tsx
   vi.mock("next/image", () => ({
       default: (props: { alt: string, src: string }) => <span data-testid="img" data-src={props.src} />,
   }))
   ```

2. **The `selected` prop must be driven by real state.** `Form` is fully
   controlled: `selected={[selected, select]}` comes from the parent, and
   `changeSelected` calls `select(i)`. Passing a fixed `[0, vi.fn()]` means a
   click on "Game Link" never changes the rendered format, and every test would
   silently exercise the Chess.com branch. Use a harness:
   ```tsx
   import type { Data } from "@/context/analyze"
   import type { PageErrorProps } from "@/context/errors"

   function Harness(props: { onData?: (data: Data) => void }) {
       const [selected, select] = useState(0)
       return (
           <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
               <Form
                   setData={props.onData ?? setData}
                   selectGame={selectGame}
                   depth={[15, vi.fn()]}
                   selected={[selected, select]}
               />
           </ErrorsContext.Provider>
       )
   }
   ```
   Then `fireEvent.click(screen.getByText("Game Link"))` to switch formats. The
   picker is always in the DOM (its container is hidden with `display: none`,
   not unmounted), so the button is clickable without opening the picker first.

   **Verified:** with this harness, clicking "PGN" changes the placeholder to
   `"Paste your PGN code here"` and the submit button's accessible name becomes
   `"Analyze"`. The submit control is `<input type="submit" value={analyzeValue} />`,
   so query it with `screen.getByRole("button", { name: "Analyze" })` — **not**
   `getByText("Analyze")`, which will not match an input's `value` attribute.

Test cases:

- A **malformed** link pushes exactly **one** error with title `"Not a game link"`.
- A **Lichess** link calls `fetchLichessPgn` with the game id and calls `setData` with `{ format: "pgn", string: "<the returned pgn>" }` — and with **no** `username` key.
- A **Chess.com** link with `?username=` calls `resolveChessComGame` with `("itz_hamzakhan", "188843389674", "live")` and calls `setData` with `{ format: "pgn", string: "<the returned pgn>", username: "itz_hamzakhan" }`.
- A **Chess.com** link **without** `?username=` shows the username prompt (assert `screen.getByPlaceholderText("Which Chess.com account played this game?")` is present) and does **not** call `resolveChessComGame`.
- Submitting the username prompt calls `resolveChessComGame` with the typed username and the id from the link that was already pasted.
- A resolver result of `{ ok: false, reason: "not-found" }` pushes exactly one error with title `"Game not found"`.
- A resolver result of `{ ok: false, reason: "user-not-found" }` pushes exactly one error with title `"Account not found"`.
- A resolver result of `{ ok: false, reason: "network" }` pushes exactly one error with title `"Couldn't reach Chess.com"`.
- A resolver result of `{ ok: false, reason: "rate-limited" }` pushes exactly one **warning** (assert the pushed `type` is `"warning"`), title `"Too many requests"`.
- A returned PGN that `chess.js` cannot parse pushes exactly one error with title `"Couldn't read that game"` and does **not** call `setData`.
- While a resolve is in flight the submit button is replaced by a status line; clicking Cancel aborts and restores the submit button with the pasted link still in the textarea.

**Asserting "exactly one error."** `pushPageError`/`pushPageWarning` call
`setErrors(prev => [...prev, {...}])`, so the mock receives an **updater
function**, not an array. The repo's existing pattern (`game.test.tsx`) reads it
like this:
```tsx
function toastMessages() {
    return setErrors.mock.calls.map(call => {
        const updater = call[0] as (previous: PageErrorProps[]) => PageErrorProps[]
        const next = updater([])
        return { title: next[0].title, description: next[0].description, type: next[0].type }
    })
}
```
Copy that helper into `form.test.tsx`. To assert the *type* of a warning, read
`next[0].type` — the pushed object carries `type: 'error' | 'warning' | 'success'`.

**Submitting the form.** The textarea's `handleKeyDown` dispatches a synthetic
`submit` event on Enter. In tests, click the submit control
(`screen.getByRole("button", { name: "Analyze" })`) rather than pressing Enter,
so the test does not depend on that dispatch path.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/menu/analyze/form.test.tsx`
Expected: FAIL — no link branch exists in `analyze()`.

- [ ] **Step 3: Implement the link branch in `src/components/menu/analyze/form.tsx`**

- Add `"use client"` if it is not already the first line.
- Read the errors context: `const errorsContext = useContext(ErrorsContext)` and `const setErrors = errorsContext.errors[1]`.
- Add state:
  ```ts
  const [pendingUsername, setPendingUsername] = useState<{ gameId: string, gameType: ChessComGameType } | null>(null)
  const [resolving, setResolving] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const abortRef = useRef<AbortController | null>(null)
  ```
- Make `analyze` `async`. At its top, `if (resolving) return` — this is the double-submit guard, needed because `handleKeyDown` dispatches a synthetic submit event and an Enter keypress can race a click.
- Add a `case "Game Link":` to the existing `switch (FORMATS[selected][0])` that calls `await analyzeLink(value)`.
- Implement `analyzeLink(raw: string)`:
  ```
  const parsed = parseGameLink(raw.trim())
  if (parsed === null) { await pushPageError(setErrors, INVALID_LINK_ERROR[0], INVALID_LINK_ERROR[1]); return }
  if (parsed.platform === "lichess") {
      await runResolve({ label: "Finding that game…", work: async (controller) => {
          const pgn = await fetchLichessPgn(parsed.gameId, controller.signal)
          return pgn === null ? null : pgn
      } })
      return
  }
  if (parsed.username === null) {
      setPendingUsername({ gameId: parsed.gameId, gameType: parsed.gameType })
      return
  }
  await resolveChessCom(parsed.username, parsed.gameId, parsed.gameType)
  ```
- Implement `resolveChessCom(username: string, gameId: string, gameType: ChessComGameType)`:
  ```
  const result = await runResolve({ label: "Finding that game…", work: (controller) =>
      resolveChessComGame(username, gameId, gameType, controller.signal, setStatusMessage) })
  if (result === null) return
  if (!result.ok) { push the message for result.reason; return }
  if (!isLoadablePgn(result.pgn)) { await pushPageError(setErrors, INVALID_PGN_ERROR[0], INVALID_PGN_ERROR[1]); return }
  setData({ format: "pgn", string: result.pgn, username })
  ```
  The reason→message mapping is: `"not-found"` → `GAME_NOT_FOUND_ERROR` via `pushPageError`; `"user-not-found"` → `USER_NOT_FOUND_ERROR` via `pushPageError`; `"network"` → `NETWORK_ERROR` via `pushPageError`; `"rate-limited"` → `RATE_LIMITED_ERROR` via `pushPageWarning`; `"aborted"` → **no** toast (the player cancelled deliberately).
- Implement `runResolve` as a shared helper that: creates an `AbortController`, stores it in `abortRef`, sets `resolving` to `true`, sets the status message, awaits `work(controller)`, and in a `finally` clears `resolving`, clears `abortRef`, and restores the status message to `""`.
- Implement `isLoadablePgn(pgn: string): boolean` as a module-private helper:
  ```ts
  function isLoadablePgn(pgn: string) {
      try { new Chess().loadPgn(pgn); return true } catch { return false }
  }
  ```
- Render, below the `<textarea>` and above the submit button:
  - the `<GameLinkUsernamePrompt>` when `pendingUsername !== null`, with `onSubmit` that calls `resolveChessCom(typed, pendingUsername.gameId, pendingUsername.gameType)` and then `setPendingUsername(null)`;
  - the `<GameLinkStatus>` when `resolving`, with `message={statusMessage}` and `onCancel` that calls `abortRef.current?.abort()`.
- Hide the submit `<input type="submit">` while `resolving` is true, and render the status line in its place.
- When `pendingUsername` is set, the link stays in the textarea untouched. Cancelling a resolve leaves the pasted link in the textarea.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/components/menu/analyze/form.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the whole gate**

Run: `npm test && npm run lint && npm run typecheck`
Expected: all three exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/menu/analyze/form.tsx src/components/menu/analyze/form.test.tsx
git commit -m "feat: load a Chess.com or Lichess game from a pasted link"
```

---

## Phase D — Correctness and Copy

### Task 9: Reset the board orientation when a game loads without a username

**Files:**
- Modify: `src/components/game/game.tsx`
- Modify: `src/components/game/game.test.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: no new exports.

- [ ] **Step 1: Write the failing test**

Extend `src/components/game/game.test.tsx`. The test must prove that loading a PGN **without** a username leaves the board white-at-bottom even when the previous game was played from black.

**The verified seam.** `game.test.tsx` already mocks `./board` and records every
rendered prop in `boardMock.props`. The `Board` receives `white={white}`, so the
orientation is observable as `boardMock.props[boardMock.props.length - 1].white`.
This was confirmed by running a probe against the current code: after a game
whose `data.username` names the black player, the last recorded `white` prop is
`false`, and it **stays** `false` when a second game with no username loads —
which is the bug this task fixes.

**The harness constraint.** The file's existing `renderGame` helper builds its
context value by spreading `defaultAnalyze` (the context's `_currentValue`), so
`white` comes from the context default `[true, () => { }]` — a **no-op setter**.
A test that drives `setWhite` through that harness observes nothing.

So the new test needs its own provider that owns real state for `white`, `data`,
`players`, `game`, and `pageState`, exactly as the probe did:

```tsx
function Harness() {
    const [data, setData] = useState<{ format: "pgn" | "fen"; string: string; username?: string }>(
        { format: "pgn", string: "1. e4 e5", username: "Bob" }
    )
    const [white, setWhite] = useState(true)
    const [pageState, setPageState] = useState<"default" | "loading" | "analyze" | "analyzeCustom" | "playBots">("default")
    const [game, setGame] = useState<move[]>([])
    const [players, setPlayers] = useState<{ name: string; elo: string }[]>([{ name: "Alice", elo: "?" }, { name: "Bob", elo: "?" }])

    useEffect(() => {
        const id = setTimeout(() => setData({ format: "pgn", string: "1. d4 d5" }), 300)
        return () => clearTimeout(id)
    }, [])

    const value = {
        ...defaultAnalyze,
        data: [data, setData],
        white: [white, setWhite],
        pageState: [pageState, setPageState],
        game: [game, setGame],
        players: [players, setPlayers],
    } as React.ContextType<typeof AnalyzeContext>

    return (
        <AnalyzeContext.Provider value={value}>
            <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
                <Game />
            </ErrorsContext.Provider>
        </AnalyzeContext.Provider>
    )
}
```

The assertions:

```tsx
await waitFor(() => expect(boardMock.props.length).toBeGreaterThan(0))
await waitFor(() => expect(boardMock.props[boardMock.props.length - 1].white).toBe(false))
await waitFor(() => expect(boardMock.props[boardMock.props.length - 1].white).toBe(true))
```

The middle assertion proves the first game oriented the board to black (the
player was black). The last assertion is the one that fails before the fix.

**Mock requirements.** The file's existing `vi.mock("./board", …)` already
supplies `gameStartSound`, and it already mocks `./clock` and
`./capturedPieces`. Reuse the file's existing mocks; do not add new ones.

**Engine requirements.** `engineHook.status` must be `"ready"`,
`engineHook.workerRef.current` must be set, and `engineMocks.parsePGN` must
resolve with metadata whose players are `[{ name: "Alice" }, { name: "Bob" }]`
so the black-player comparison resolves. The mock must be re-armed in
`beforeEach`, because the file's `restoreMocks`/`clearMocks` settings reset it.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/game/game.test.tsx`
Expected: FAIL on the last assertion — the board keeps the previous (black) orientation.

- [ ] **Step 3: Implement the reset in `src/components/game/game.tsx`**

In `handlePGN`, the orientation is only assigned inside the `if (data.username)`
branch:

```ts
if (data.username) {
    const userIsBlack = data.username.toLowerCase() === metadata.players[1].name.toLowerCase()
    setWhite(!userIsBlack)
}
```

Add an `else` that resets it:

```ts
if (data.username) {
    const userIsBlack = data.username.toLowerCase() === metadata.players[1].name.toLowerCase()
    setWhite(!userIsBlack)
} else {
    setWhite(true)
}
```

This matches the FEN path (`handleFEN`), which already calls `setWhite(true)`. It
matters because the Lichess path never sets a username, so without this every
Lichess game inherits the previous game's orientation.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/game/game.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the whole gate**

Run: `npm test && npm run lint && npm run typecheck`
Expected: all three exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/game/game.tsx src/components/game/game.test.tsx
git commit -m "fix: reset board orientation for games loaded without a username"
```

---

### Task 10: Update the import copy on the analyze and home pages

**Files:**
- Modify: `src/app/analyze/page.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/app/analyze/page.test.tsx`

**Interfaces:**
- Produces: `export const FAQ` in `src/app/analyze/page.tsx` and `export const FAQ` in `src/app/page.tsx` (both arrays already exist at module scope and are currently unexported).

- [ ] **Step 1: Write the failing test**

Create `src/app/analyze/page.test.tsx`:

```ts
import { describe, it, expect } from "vitest"
import { FAQ } from "./page"

describe("analyze page FAQ", () => {
  it("tells the player they can paste a game link", () => {
    const importEntry = FAQ.find(entry => entry.q.includes("import"))
    expect(importEntry?.a).toMatch(/game link/i)
  })

  it("still promises that no data is sent to a server", () => {
    const engineEntry = FAQ.find(entry => entry.q.includes("analysis work"))
    expect(engineEntry?.a).toMatch(/No data is sent to any server/)
  })
})
```

**Verified:** importing `./page` from a test works. `src/app/analyze/page.tsx`
renders `<Game />`, `<BoardMenu />` and `<Menu />` but is a server component whose
module-level code only *references* those components — importing the module does
not mount them, so no Stockfish worker or `window` access happens at import
time. The home page (`src/app/page.tsx`) is `"use client"` and imports cleanly
too.

**The `FAQ` entries are objects with `q` and `a` keys** (`{ q: '…', a: '…' }`),
so `FAQ.find(entry => entry.q.includes("import"))` returns the import entry and
`entry.a` is the answer string.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/app/analyze/page.test.tsx`
Expected: FAIL — `FAQ` is not exported, and the import answer does not mention a game link.

- [ ] **Step 3: Update the copy**

- In `src/app/analyze/page.tsx`, export the existing `FAQ` array (`export const FAQ = [...]`). Change the answer so it mentions pasting a game link, for example: *"Click the import option in the menu panel, select your platform (Chess.com or Lichess), and enter your username. Your recent games will be fetched from the platform's public API and loaded instantly. You can also paste any PGN directly, or paste a Chess.com or Lichess game link, to analyze a specific game."*
- In `src/app/analyze/page.tsx`, update the feature prose (the "Import from Chess.com, Lichess, or Any PGN" section) to mention pasting a game link.
- In `src/app/page.tsx`, export the existing `FAQ` array and update the import answer to mention pasting a game link; update the feature prose to match.
- Do **not** change the "No data is sent to any server" sentences — the feature stays entirely client-side, and that promise must remain true.
- Do **not** change `src/app/privacy-policy/page.tsx`; its import paragraph already covers this feature's disclosure (a username and public game data fetched directly from the platform).

**The test only covers the analyze page.** The home page's copy is not
separately tested — that is a deliberate choice, not an oversight: the two FAQ
arrays are hand-maintained duplicates with no shared source, and a second test
file would only re-assert the same sentence in a different module. If the
reviewer wants the home page pinned too, add `src/app/page.test.tsx` with the
same two assertions against the home `FAQ` — it needs no extra setup.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/app/analyze/page.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the whole gate**

Run: `npm test && npm run lint && npm run typecheck`
Expected: all three exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/app/analyze/page.tsx src/app/analyze/page.test.tsx src/app/page.tsx
git commit -m "docs: mention game-link import in the analyze and home copy"
```

---

## Final Verification

After Task 10, run the full gate and a manual click-through:

- [ ] `npm test && npm run lint && npm run typecheck` all exit 0.
- [ ] `npm run build` exits 0.
- [ ] With the dev server running, paste `https://www.chess.com/game/live/188843389674?username=itz_hamzakhan&move=0` into the "Game Link" input and press Analyze. The game `STRONG_notSMART` vs `itz_hamzakhan` loads with the board oriented to black (the player was black).
- [ ] Paste `https://lichess.org/L07dBpjM`. The game loads with the board white-at-bottom.
- [ ] Paste `https://www.chess.com/game/live/188843389674`. The username prompt appears; entering `itz_hamzakhan` loads the game.
- [ ] Paste `https://www.chess.com/game/daily/847505968?username=itz_hamzakhan`. The game loads; the clock reads `0`, which is expected for a daily game.
- [ ] Paste a malformed URL. One toast reads "Not a game link".
- [ ] Paste a valid link with a wrong username. One toast reads "Game not found".
- [ ] Cancel a resolve mid-scan. The request stops, the link stays in the textarea, and the submit button returns.
- [ ] In DevTools, confirm the network tab shows requests only to `api.chess.com` and `lichess.org` — never to `www.chess.com`.
