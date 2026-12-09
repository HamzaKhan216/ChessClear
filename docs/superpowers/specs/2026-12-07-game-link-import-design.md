# Chess.com / Lichess Game-Link Import — Design

**Date:** 2026-12-07 (revised 2026-12-09)
**Status:** All product decisions resolved (§9). Ready to plan.
**Scope:** Analyze page — paste a public game URL, load that game into the analyzer.

---

## 1. Intent

A player finishes a game on Chess.com or Lichess and wants to know where they went
wrong. Today ChessClear makes them re-find the game by hand: type a username, open
the month, scroll the list, click the row. That works, but it costs several steps and
fails entirely for a game that was never in the obvious place (a friend's game, a
tournament game, a game from a year ago).

The feature: **paste the game's URL, get the same analysis you would get from clicking
the row.** The URL is the thing the player already has in their clipboard — it is what
they paste into a chat window to share the game.

**Why now:** the analyze screen already has a "paste PGN" path and a "paste username"
path. A link sits naturally between them: same input box, same loading state, same
error surface, but it names exactly one game instead of a haystack.

**Success:** a pasted URL produces a loaded board, with the player's own side
oriented correctly, in one action and under ~2 seconds of network time.

> **Qualification:** ~2 seconds holds for the **live** path (1 request for Lichess,
> ~5 for a casual Chess.com account, ~8 for a 156-month account) and for a daily
> game found in the first few months scanned. It does **not** hold for a *finished*
> daily game in a long-history account: that path is a linear scan costing up to
> 276 MB (§5.2). The UI must show progress and allow Cancel for that case, and the
> design does not claim otherwise.
---

## 2. Goals / non-goals / anti-goals

### Goals

1. Accept a Chess.com game URL of the form
   `https://www.chess.com/game/live/<gameId>?username=<user>&move=0`, with query
   parameters optional and varying.
2. Accept the equivalent Lichess game URL (`https://lichess.org/<gameId>`), including
   `/white` and `/black` path suffixes and `?ply=` query strings.
3. Land the game in the existing analyzer with no new engine, no new board, and no
   new analysis code — only a new way to obtain the PGN.
4. Set the player's perspective so the board faces them (white at the bottom when they
   played white, flipped when they played black).
5. Stay entirely client-side. No server route, no proxy, no new deployment surface.
6. Stay inside the existing input surface: a new entry in the existing format picker.

### Non-goals

- Not a Chess.com account feature. No login, no OAuth, no API keys.
- Not a bulk importer. One link, one game.
- Not a replacement for the username → month browser, which stays as-is.
- Not a game review engine. The analyzer's existing accuracy/blunder classification
  is what the player gets; Chess.com's own accuracy numbers are not surfaced.
- Not a scrape of the Chess.com game page HTML. The page is a client-rendered app and
  contains no PGN.

### Anti-goals

- **Do not add a server-side proxy.** ChessClear advertises "No data is sent to any
  server" in the analyze page FAQ and the home page. A proxy route that fetches
  `www.chess.com` would break that promise and add a server dependency that must be
  kept alive and uncensored.
- **Do not depend on undocumented, non-CORS endpoints.** See §4.
- **Do not guess.** If a link cannot be resolved, say so plainly and say what to do
  next. Never load a different game than the one the player asked for.
- **Do not hammer Chess.com.** Requests are serialized with a small delay, and the
  resolver makes a bounded number of calls.

---

## 3. Constraints (verified against the live APIs on 2026-12-07)

Every fact below was measured, not assumed.

| Fact | Evidence |
|---|---|
| No single-game endpoint exists on `api.chess.com` | 13 URL shapes probed, all `404 Data provider not found for key ...` |
| `www.chess.com/callback/live/game/<id>` returns 200 but has **no CORS headers** | Probed with `Origin`, `X-Requested-With`, `Accept: application/json`, and an `OPTIONS` preflight — zero `access-control-*` headers in every response |
| That callback payload contains **no PGN anywhere** | Recursive search of all 31 `game` keys plus `players` for a `pgn` key or any string containing movetext (`1. e4`): **no hits**. It has `pgnHeaders` (metadata only, no movetext) and `moveList` (a 126-char opaque blob, the same `tcn` value the archive API returns — not SAN) |
| `www.chess.com/game/live/<id>.pgn` is not a PGN source | 302-redirects to `/play/online` |
| The game page HTML contains no PGN | 109 KB response, no `[Event`, no `pgn`, no `__NEXT_DATA__`, no `moves` |
| `api.chess.com/pub/player/<user>/games/<YYYY>/<MM>` **does** work from a browser | `200`, `Access-Control-Allow-Origin: *`, each game carries a full `pgn` string |
| `api.chess.com/pub/player/<user>/games/<YYYY>/<MM>/pgn` **also** works | `200`, `Access-Control-Allow-Origin: *`, `application/vnd.chess-pgn`, multi-game PGN text |
| `api.chess.com/pub/player/<user>/games/archives` works | `200`, `ACAO: *`; 9 months for a casual user, 156 for `hikaru`, 8.7 KB payload |
| `lichess.org/game/export/<id>` works from a browser | `200`, `ACAO: *`, `application/x-chess-pgn`, full PGN. (The `/api/game/export/...` path is `404` — the working path has no `/api/`.) |
| Lichess game IDs are case-sensitive | `L07dBpjM` → 200, `l07dbpjm` → 404 |
| Lichess export ignores the `Accept` header | Identical 3758-byte response with no header, `application/x-chess-pgn`, and `text/plain` |
| Chess.com accepts any username casing, via a **301 redirect** | `STRONG_notSMART` → `301` + `Location: .../strong_notsmart/...` + `Access-Control-Allow-Origin: *`; the final `200` also carries `ACAO: *`. A browser `fetch` follows the redirect and succeeds. The redirect response is flagged `X-Chesscom-Matched: pubapi_player_games_archives_UrlNotCanonical` |
| Chess.com game IDs are **not** globally time-ordered | Two interleaved ID series exist. Fitting `id → time` across 5824 `hikaru` games gives max residual **430 days** — useless for date inference |
| Chess.com game **UUIDs** are v1 and encode exact start time | `8a979960-f129-11f1-87cf-51212801000f` → `2026-12-06T04:00:14.634Z`, matching the game's actual start; the archive's `end_time` is 14 minutes later, consistent with a 14-minute game |
| Chess.com tolerates serial requests | 12 rapid sequential calls to the same endpoint: all `200` |
| The **bulk** `/pgn` endpoint **is** searchable by game ID | Each game's PGN in the bulk text ends with `[Link "https://www.chess.com/game/live/<id>"]` (or `/daily/<id>`). Measured: `hikaru` 2026/12 bulk text contains **196 `[Link]` headers for 196 JSON games**; `847505968` is found in `itz_hamzakhan` 2025/08's bulk text |
| The bulk `/pgn` endpoint is ~26% smaller than the JSON one | `hikaru` 2026/12: **611 KB** bulk vs **826 KB** JSON |
| A month's `games` array is in ascending `end_time` order | 0 violations across 4 samples, including a 478-game month (`hikaru` 2024/03). Matches Chess.com's published-data documentation |
| The archives list is ordered oldest→newest | `itz_hamzakhan`: 9 entries, first `…/2024/10`, last `…/2026/12`; `strong_notsmart`: 10 entries, first `…/2021/07` |
| The daily callback endpoint has the same defects as the live one | `www.chess.com/callback/daily/game/<id>` → 200 JSON, **no `access-control-*` headers**, and **no PGN** — only `pgnHeaders` (metadata, no movetext) and an opaque `moveList` (e.g. `"lBZJ"`) |
| Some daily games start from a non-initial position | 5 of 191 sampled daily games. The archive PGN carries the matching `[SetUp "1"]` + `[FEN]`, and `chess.js` loads those correctly — **except** Chess960 starts, whose Shredder-FEN castling rights (`GBgb`) `chess.js` rejects outright |
| The full monthly history of a heavy account is expensive | `hikaru`'s 156 months = **276 MB** of JSON (avg 1.77 MB/month) |
| Parallel fetching does not speed up the scan | 12 concurrent requests for one 826 KB `hikaru` month took **24.1 s** — the bottleneck is bandwidth, not round-trip latency |

### The one hard problem

A pasted URL contains a **game ID** and a **username**, but the browser-safe Chess.com
API is indexed by **username + month**. The link does not contain the month, and the
game ID cannot be converted to a date (§3, "not globally time-ordered").

Resolution: **binary search the archives list by per-month game-ID range.** The
archives list is ordered oldest→newest; each month archive contains its games' IDs;
those ID ranges are near-monotonic in month order.

Measured violations of that monotonicity are rare and small — 1–2 out of 9–156 months
per player — and come from long games that straddle a month boundary (a game that
*started* in October but *ended* in November appears in November with an October-sized
ID). The resolver therefore uses the range as a **hint**, not a proof, and falls back to
neighbouring months when a range says "in range" but the game is absent.

**Verified end-to-end against the live API** (`188843389674`, the game in the request):

- `itz_hamzakhan` → found in `2026/12`, **5 requests**
- `strong_notsmart` → found in `2026/12`, **5 requests**
- `hikaru` (not a player in that game) → correctly **not found**
- Four older games across `2021/07`–`2025/07` → all found, **2–4 requests each**

Request count scales as O(log₂ months): ~8 calls for a 156-month account, ~4 for a
casual one.

---

## 4. Why the callback endpoint is not used

The most commonly suggested approach for this problem is to fetch
`https://www.chess.com/callback/live/game/<id>` — it is the endpoint Chess.com's own
game page uses, it returns the game in one request, and it works fine from a script.

It does not work here, for two independent reasons, both verified above:

1. **It is not fetchable from a browser.** No `Access-Control-Allow-Origin` header is
   sent under any request shape tried. A `fetch()` from `chessclear.com` fails with
   `TypeError: Failed to fetch`. It works in Python or curl because those do not
   enforce CORS.
2. **It does not contain the PGN.** The response has `pgnHeaders` (the header block
   only) and an opaque `moveList`. The `moveList` is Chess.com's internal `tcn`
   encoding — the same blob the archive API returns alongside a real PGN — so decoding
   it would mean reimplementing a private, undocumented format.

A same-origin Next.js proxy route would sidestep CORS, but it would (a) break the
"no data sent to any server" promise that appears twice in the analyze page copy and
once on the home page, (b) require a deployment target that makes outbound requests,
and (c) still leave us needing to decode `tcn` or re-derive the month. It buys
nothing over the archive API. **Rejected.**

**The daily variant has the same two defects.** `www.chess.com/callback/daily/game/<id>`
is the natural-looking shortcut for a daily link — one request, the game ID already
in hand. Measured: 200 JSON, **no `access-control-*` headers**, and **no PGN
anywhere** — only `pgnHeaders` (metadata, no movetext) and an opaque `moveList`
(`"lBZJ"`, `"nD0KmC5Qgv!TDKTCdm1L"`). Same rejection, same reasons.

---

## 5. Design

### 5.1 New module: `src/lib/gameLink.ts`

A pure, dependency-free module with no React and no `fetch` at import time. It owns
all the knowledge that was expensive to discover, so it can be unit-tested without a
network.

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

> **`GamePlatform`, not `Platform`.** `src/lib/wrapped/types.ts` already exports a
> `Platform` type (`'chess.com' | 'lichess'`) with different string values. Two
> same-named types with different values in one directory is a trap.
>
> **One username field is enough.** The orientation comparison in `game.tsx`
> lowercases both sides, so there is no need to carry a raw and a lowercased
> username separately.
>
> **The Lichess variant has no username field at all.** §9.3 decided Lichess games
> get no orientation, so there is no username to carry.

**`parseGameLink`** accepts a full URL or a bare ID, and is deliberately forgiving:

- The input is trimmed. Empty input returns `null`.
- A string that contains `://`, or that starts with `chess.com/`, `www.chess.com/`,
  `lichess.org/`, or `www.lichess.org/`, is treated as a URL (the bare-host forms
  get `https://` prepended). Anything else is treated as a bare ID.
- The host is matched case-insensitively with an optional `www.` prefix.
- Chess.com live: `https://www.chess.com/game/live/<id>` → `gameType: "live"`.
- Chess.com daily: `https://www.chess.com/game/daily/<id>` → `gameType: "daily"`.
- A Chess.com game ID is **8–13 digits**. Anything else under `/game/` returns
  `null`.
- The `username` query parameter is read if present and kept **exactly as typed**
  (no case transformation): Chess.com accepts any casing — a mixed-case name gets
  a `301` to the canonical lowercase URL, and that redirect carries `ACAO: *` so
  the browser follows it fine — and the orientation comparison in `game.tsx`
  lowercases both sides anyway. **Absence is not an error**: it means "ask later"
  (§5.4).
- Any other query parameter (`move=0`, `ply=12`, `token=…`) is ignored.
- Trailing slashes and fragments are tolerated.
- Lichess: `https://lichess.org/<id>`, with optional `/white` or `/black` suffix
  and optional `?ply=` query. The game ID is **8–12 alphanumeric characters**,
  case-sensitive. (A 202-game sample across five accounts produced only
  8-character IDs; longer IDs exist for imported games. The endpoint itself is
  the authority — a well-formed but unknown ID returns `404`, which is a normal
  "not found", not a parse failure.) A Lichess link carries **no username**:
  §9.3 decided Lichess games get no orientation, so there is nothing to read.
- A bare token of 8+ digits is a Chess.com game ID, treated as `"live"`. A bare
  token of 8–12 alphanumeric characters containing at least one letter is a
  Lichess game ID. A bare all-digit token cannot be a Lichess ID in practice
  (Lichess IDs are base62 and a sampled 202-game corpus was all 8 chars), so the
  all-digit case is unambiguous. A bare Chess.com ID has no `/live/` or `/daily/`
  in it, so it is resolved on the live path; the daily path is reachable only from
  a real `/game/daily/<id>` URL.
- Anything else returns `null` → the UI shows "That doesn't look like a game link."

### 5.2 New module: `src/lib/gameLinkFetch.ts`

Network access, isolated so the resolver can be tested against a fake.

The types and the pure parser belong to `src/lib/gameLink.ts` (§5.1); the
network-facing surface is:

```ts
export type ResolveResult =
    | { ok: true, pgn: string }
    | { ok: false, reason: "not-found" | "user-not-found" | "network" | "rate-limited" | "aborted" }

export async function fetchLichessPgn(gameId: string): Promise<string | null>
export async function fetchChessComArchives(username: string): Promise<string[]>
export async function fetchChessComMonth(monthUrl: string): Promise<ChessComGame[]>
export async function fetchChessComMonthPgn(monthUrl: string): Promise<string>
export async function fetchChessComCurrentGames(username: string): Promise<{ url: string, pgn: string }[]>
export async function resolveChessComGame(username: string, gameId: string, gameType: "live" | "daily", signal: AbortSignal, onProgress?: (message: string) => void): Promise<ResolveResult>
```

Every one of these takes an optional `fetchImpl` (defaulting to the global
`fetch`) as its last argument, so the tests can inject a stub without touching
globals.

**How Chess.com signals "no such account".** A `404` from any of the three
player endpoints (`/games`, `/games/archives`, `/games/<YYYY>/<MM>`) carries a
JSON body: `{"code":0,"message":"User \"<name>\" not found."}`. So the
`404` → "account not found" mapping is reliable, not a guess. The archives
endpoint is what distinguishes it, so the resolver checks the **archives**
request for a `404` (and an empty archive list) to decide `user-not-found`.

**Mixed-case usernames redirect rather than fail.** `…/pub/player/ITZ_HamzaKhan/…`
answers `301 Moved Permanently` with `Location: …/itz_hamzakhan/…` — and the
`301` itself carries `Access-Control-Allow-Origin: *`, so the browser follows it
cross-origin without a CORS failure. The redirect target is the canonical
lowercase URL. (An earlier note in this document said a mixed-case name got a
`404`; that was wrong and is corrected here.)

**A `403` from Chess.com is a Cloudflare challenge, not a rate limit.**
Observed once: `api.chess.com` returned a `403` with an HTML "Just a moment…"
interstitial instead of JSON. A real browser request is not fingerprinted the
way a Node `fetch` is, so this is a probe artefact rather than a browser
failure — but the resolver must not mistake it for "no games found". Treat a
`403` as `network` (a transient failure the player can retry), **not** as
`not-found`.

**Month payload cache.** `gameLinkFetch.ts` owns a module-level
`Map<string, ChessComGame[]>` keyed by the month URL. `fetchChessComMonth` checks
the cache before hitting the network and populates it on a miss. The cache lives
in the module (not in a component) so it survives across link pastes, and it is
the mitigation that makes the daily scan's worst case a one-off rather than a
per-link cost (§5.2).

> **Call:** cache in memory only. A `localStorage`/`sessionStorage` cache of
> multi-hundred-KB payloads would blow the storage quota and would leave game
> data on disk — which the privacy policy does not promise. In-memory only: it
> lasts for the session and disappears on reload.

> **The resolver returns a discriminated result, not `string | null`.** A bare `null`
> cannot distinguish "the account doesn't exist" from "the game isn't in this
> account's history" from "the network dropped mid-search" from "Chess.com
> rate-limited us" — and those need four different messages. A failed search must
> never be reported as "not found" when it was actually a 429.

> **Naming.** `GamePlatform`, not `Platform` — `src/lib/wrapped/types.ts` already
> exports a `Platform` type (`'chess.com' | 'lichess'`) with different string values,
> and two same-named types with different values in one directory is a trap.
>
> **Relationship to `src/lib/wrapped/fetcher.ts`.** That file already has a
> `fetchChessComMonth(username, year, month, signal)` hitting the same JSON endpoint
> (`fetcher.ts:160`). It is **not** reused: it belongs to the "Chess Wrapped"
> annual-review feature, returns a different shape (a normalised `Game` with
> opening/result fields, no raw PGN), fetches all 12 months of a year in parallel,
> and lives under `src/lib/wrapped/`. The new resolver needs the raw `pgn` and the
> raw `url`, and fetches candidate months serially. Two separate functions is
> correct; the shared knowledge is "the endpoint is
> `api.chess.com/pub/player/<user>/games/<YYYY>/<MM>`", which is now documented in
> one place in this document.

**`fetchLichessPgn`** — one request:
`GET https://lichess.org/game/export/<gameId>` → body is the PGN. `404` → `null`.

**`fetchChessComArchives`** — one request:
`GET https://api.chess.com/pub/player/<username>/games/archives` → JSON
`{ archives: string[] }`, a list of **absolute month URLs**, oldest first.

> **Verified:** `itz_hamzakhan` → 9 entries, first `…/games/2024/10`, last
> `…/games/2026/12`. `strong_notsmart` → 10 entries, first `…/games/2021/07`.
> The list is oldest→newest, which is what the binary search needs.
>
> The returned URLs are **canonical** — they carry the account's canonical casing,
> so every month fetch made from this list is already correctly addressed and no
> redirect is involved. This is exactly what the existing flow does
> (`selectChessCom.tsx:296` fetches the archives list, then `selectChessCom.tsx:330`
> hands the URL straight to `Games`, which fetches it verbatim at line 222).
> **Follow that pattern**: take the month URL from the archives list rather than
> reconstructing it from the username and a year/month.

**`fetchChessComMonth`** — one request:
`GET <month URL from the archives list>` → JSON object `{ games: ChessComGame[] }`,
where `ChessComGame` carries at least `url` and `pgn` (plus `end_time`,
`time_class`, `white`, `black`, `accuracies`).

**`fetchChessComMonthPgn`** — one request (fallback only):
`GET <month URL>/pgn` → multi-game PGN text with `Content-Type:
application/vnd.chess-pgn`.

> **Correction to an earlier assumption in this document:** the bulk `/pgn`
> endpoint **can** be searched by game ID. Each game's PGN in the bulk text ends
> with a `[Link "https://www.chess.com/game/live/<id>"]` (or `/daily/<id>`)
> header. Measured on `hikaru` 2026/12: **196 `[Link]` headers for 196 JSON
> games**, and `847505968` is found in `itz_hamzakhan` 2025/08's bulk text.
>
> That makes the bulk endpoint a viable alternative to the JSON endpoint, and it
> is **26% smaller** (611 KB vs 826 KB for a `hikaru` month). But the JSON
> endpoint is still the primary: the game ID is an exact field match on
> `games[i].url` rather than a text search, and the PGN comes back already split
> per game instead of needing the text split on blank lines. The bulk endpoint is
> the fallback if the JSON shape ever changes.

> **Decision — which month payload to use.** The bulk `/pgn` endpoint returns text
> without per-game metadata; the `/games/<YYYY>/<MM>` JSON endpoint returns the same
> PGNs *plus* `url`, `end_time`, `time_class`, `white`/`black` ratings and
> `accuracies`. The resolver uses the **JSON** endpoint, for the reasons above.
>
> Note on `accuracies`: the `Game` interface in `selectChessCom.tsx:20` declares an
> `accuracies` field, but **nothing in the codebase reads it** — the accuracy the
> summary shows is computed by Stockfish in `playersAccuracy.tsx`. So `accuracies` is
> not a reason to prefer the JSON endpoint.
>
> Its payload is large for heavy accounts (826 KB for one `hikaru` month), so only
> candidate months are fetched, never the whole archive.

**`resolveChessComGame`** — the core algorithm:

```
1. archives = await fetchChessComArchives(username)        // 1 request
   if the request 404s        -> { ok: false, reason: "user-not-found" }
   if archives is empty       -> { ok: false, reason: "user-not-found" }
   (archives are absolute month URLs, oldest first)

2. If gameType === "daily":
     a. Try current games first:
        GET /pub/player/<user>/games -> match url ending in /daily/<gameId>
        (This is the ONLY place an unfinished daily game appears: the monthly
        archive of `itz_hamzakhan` holds the finished daily game 847505968 but
        not the in-progress one 1081099342, which only the current-games
        endpoint returns.)
     b. Daily IDs use a separate, small numeric space (e.g. 847505968, 1081099342)
        that is NOT time-ordered (7 min / 6 max monotonicity violations across 18
        months), and the bands for adjacent months overlap heavily (2014/01 and
        2014/02 share the 82.58M-82.60M band). A binary search over daily IDs
        would assume an ordering the API does not provide, so the daily path is a
        LINEAR scan over the archives list.
     c. Scan NEWEST-FIRST and stop at the first hit. Daily games are rare and
        usually recent, so the scan is short in practice.
     d. Note a daily game is filed under the month it ENDED, not the month it
        started: game 847505968 has a PGN Date of 2025.08.06 but an end_time of
        2025-08-11 and is filed in the 2025/08 archive. A daily game can therefore
        sit in a month whose other games are all live games with far larger IDs —
        the live-ID range check is meaningless for daily IDs and must not be used
        to prune the scan.

   **The daily scan's cost, measured.** Fetching all 156 months of `hikaru`'s
   history costs **276 MB** (average 1.77 MB per month). For a casual account
   (9–12 months) it is ~10–20 MB. Three mitigations, all required:

     - **Cache month payloads in memory**, keyed by the month URL. A second link
       for the same account reuses everything already fetched — and a live link
       pasted after a daily scan is instant. This is the single biggest win, and
       it is why the cache lives in the module, not in a component.
     - **Scan newest-first**, so the common case (a recent daily game) touches
       1–3 months.
     - **Report progress and allow Cancel.** The inline status line shows
       "Scanning month 34 of 156…" and the Cancel button aborts the scan. A
       276 MB download the player cannot stop is not acceptable.

   **How deep does the newest-first scan actually go?** Measured against
   `hikaru`, whose 156-month history spans 2014/01–2026/12 and contains daily
   games in 18 of those months, the most recent being **2022/07**:

   | Account | Months in history | Most recent daily game | Newest-first scan depth |
   |---|---|---|---|
   | `itz_hamzakhan` | 9 | 2025/08 | ~5 month fetches |
   | `hikaru` | 156 | 2022/07 | ~54 month fetches (~95 MB) |

   So the daily path is cheap for ordinary accounts and genuinely expensive for
   one with a decade of history — which is exactly why the scan needs progress,
   a working Cancel, and the cache. It is *not* a path that can promise the
   ~2 second target of §1.

   **Parallelising the scan does not help.** Measured: 12 concurrent requests for
   the same 826 KB `hikaru` month completed in 24.1 s — the bottleneck is
   **bandwidth**, not round-trip latency, so concurrency buys nothing while
   raising the rate-limit risk. The scan therefore stays serial, and the win
   comes from caching and early exit, not from parallelism.

3. If gameType === "live":
     Binary search over `archives` (oldest -> newest), maintaining [lo, hi]:
       mid = (lo + hi) / 2
       games = GET the month URL at mid
       if a game's url ends with /live/<gameId> -> return its pgn
       liveIds = IDs of non-daily games in that month
       if liveIds is empty -> hi = mid - 1
       else if gameId < min(liveIds) -> hi = mid - 1
       else if gameId > max(liveIds) -> lo = mid + 1
       else -> in range but absent: the month boundary straddles a long game.
               Record mid as a candidate and try its neighbours (mid-1, mid+1)
               before continuing the search.

   **What the binary search actually assumes.** Not that live IDs are globally
   time-ordered — they are not (two interleaved ID series exist; a global
   `id → time` fit across 5824 `hikaru` games leaves a max residual of **430
   days**). It assumes only that the **per-month ID ranges are ordered by
   month**, which is what the month archive itself exposes. That is a much
   weaker assumption, and it is measured: 1–2 violations out of 9–156 months per
   account, all caused by long games that straddle a month boundary (a game that
   *started* in October but *ended* in November appears in November with an
   October-sized ID). The in-range-but-absent branch scans neighbours to cover
   exactly that case.

4. Not found after the search -> { ok: false, reason: "not-found" }
5. Any fetch that throws (other than AbortError) -> { ok: false, reason: "network" }
   Any 429 response                -> { ok: false, reason: "rate-limited" }
   An aborted signal               -> { ok: false, reason: "aborted" }
```

> **Note on the daily branch.** Daily links are supported (§9.2), so this branch
> stays. If it were ever dropped, step 2 is deleted entirely, `gameType` leaves the
> `ParsedLink` type, and the resolver has exactly one code path.

**Request policy.** All requests are issued **one at a time** (awaited, never
`Promise.all`) — Chess.com's guidance is that serial traffic is effectively
unlimited while parallel traffic can trip rate limiting, and the existing codebase
already has an `API_BLOCKING_ERROR` for this.

There is **no artificial delay between requests by default**. The requests are
naturally paced by the network, and an unconditional sleep would push a 5-request
resolve past the 2-second target for no benefit. Instead:

- A `429` response is treated as `rate-limited` and surfaced immediately (no
  retry loop) — retrying silently would make the player wait longer for a message
  they can act on.
- An `AbortSignal` is threaded through every fetch so the Cancel button stops
  the chain immediately rather than letting orphaned requests continue.

The delay policy is therefore **reactive** (honour a `429`, don't sleep between
successes) rather than a fixed inter-request sleep. A fixed sleep would also make
the unit tests slow, so this keeps the resolver testable without a fake timer.

**Why binary search rather than a linear scan (live games only):** a 156-month
account would need 156 requests to scan linearly — **276 MB** of JSON, measured.
Binary search needs ~8. The measured accuracy is 6/6 games found, including two
accounts whose month ranges straddle a month boundary.

### 5.3 The Lichess path

Simpler by a wide margin: the game ID is in the URL and the export endpoint serves the
PGN directly. **One request, no search, no username needed.** A Lichess link works
even with no username in it.

**Orientation: left at the default (white at the bottom)** — decided in §9.3. The
board stays white-at-bottom and the player uses the flip button if they were black.
`Data.username` is therefore **not** set for Lichess, which means the
`if (data.username)` branch in `game.tsx` is skipped — and because `handlePGN`
never resets `white`, the board inherits the previous game's orientation. That is
exactly the stale-orientation bug in §5.5, and the one-line fix there covers it.

### 5.4 Missing username on a Chess.com link

Decision (confirmed by the user): **ask for the username.**

`https://www.chess.com/game/live/<id>` without `?username=` cannot be resolved
client-side — the archives API is keyed by username, and there is no CORS-safe way to
learn a player's username from a game ID alone. Rather than hide this behind a server
proxy (§4), the UI asks.

Flow: the link is parsed, the username is found missing, and an inline field appears
asking "Which Chess.com account played this game?" The player types their username,
and the resolver runs as normal. Both players in the game are valid answers — the
game appears in *both* players' archives (verified for `itz_hamzakhan` and
`strong_notsmart` on the same game).

The username is also used for **board orientation**, so it is worth having even when
the link does not supply it.

> **Note:** the answer typed here is used for the **search** and, per §9.1, for the
> board orientation too.

> **Known limit:** when the `?username=` names an account that has since been
> renamed or deleted, resolution fails even though the game is public, and the
> error copy tells the player to try the other player's username. There is no way
> to discover the opponent's username *before* finding the game, so this cannot be
> fixed automatically.

### 5.5 Perspective: which side is the player on?

The analyzer already supports this. `Data.username` is read in
`src/components/game/game.tsx`, inside `handlePGN`:

```ts
if (data.username) {
    const userIsBlack = data.username.toLowerCase() === metadata.players[1].name.toLowerCase()
    setWhite(!userIsBlack)
}
```

`metadata.players[1].name` comes from the PGN's `[Black "..."]` header, and the
comparison lowercases both sides — so `Data.username` may safely be the
**lowercased** username, and the original casing is not needed anywhere. (The
existing game-list flow passes the username exactly as the player typed it and it
works, because the comparison is case-insensitive on both sides.) `white === true`
means white is at the bottom, so `setWhite(false)` is what flips the board for a
player who was black.

**Important detail — this branch does not leave the board alone.** If
`data.username` is set but matches *neither* PGN header, `userIsBlack` is `false`
and the board is forced to **white**, not left at its previous orientation. That
case is reachable: the PGN header is the account's *display* casing, but a player
who renamed, or a PGN whose header says `Player`/`Opponent`, will not match.
There is no "unknown player" fallback in the existing code.

So the feature must populate `Data.username` with the player's own Chess.com/Lichess
username, and the existing code flips the board correctly.

- **Chess.com:** the `?username=` query parameter is exactly this — the account the
  player was browsing as. Use it **as typed** (no case transformation; the
  comparison in `game.tsx` is case-insensitive on both sides, and Chess.com
  accepts any casing via a `301`). **Decided in §9.1: trust it.**
- **Chess.com without `?username=`:** the username the player types in §5.4.
- **Lichess:** no username is set, so no orientation is inferred. **Decided in
  §9.3: white-at-bottom.**

> **Stale-orientation bug to be aware of.** `handlePGN` in `game.tsx` never
> resets `white` to `true` before parsing — it only assigns it inside the
> `if (data.username)` branch. The FEN path does reset it (`handleFEN` calls
> `setWhite(true)`). So if a
> player analyses a game as black and then loads a game **without** a username, the
> board keeps the previous orientation. This is pre-existing behaviour, not something
> this feature introduces, but it becomes more reachable once a link can arrive
> without a username — and the Lichess path (§5.3) hits it on **every** Lichess game.
>
> **Call:** fix it. One line in `game.tsx`: reset `setWhite(true)` in `handlePGN`
> when `data.username` is absent, and remove it from the §6 "explicitly unchanged"
> list. The Lichess path (§5.3) sets no username, so it inherits this bug directly.

> **Decided (§9.1):** `?username=` **is** trusted for orientation. It is the
> viewer, which may be the opponent; the flip button is one click away.

### 5.6 UI: a new entry in the existing format picker

`src/components/menu/analyze/form.tsx` already has a `FORMATS` array that drives a
picker of import types. The new option is appended:

```
["Game Link", <icon>, "link"]
```

> **Append, never insert.** `form.tsx` persists the selected format as a **numeric
> index** in `localStorage` under the key `format` (lines 51–63 and 108–116). The
> current order is Chess.com=0, Lichess.org=1, PGN=2, FEN=3. Inserting "Game Link" at
> index 0 would silently repoint every existing user's saved selection at a different
> format — a PGN user would silently become a "Game Link" user. "Game Link" must go
> in at index 4.

The third tuple element distinguishes picker kinds. In practice **only
`"platform"` is ever read** — `isAPlatform()` (`form.tsx:140–142`) compares
`FORMATS[i][2] === "platform"`, and everything else falls through to the
format/PGN/FEN branch. The `"format"` value on the PGN and FEN entries is a label
nobody reads. The new kind `"link"` means "a URL, detected automatically", and
the placeholder logic (§5.6) gains a branch for it.

Behaviour changes in `form.tsx`:

- `inputPlaceholder` for `"link"` → `"Paste a game link (Chess.com or Lichess)"`.
  The current expression is
  `isAPlatform(selected) ? \`Enter your ${FORMATS[selected][0]} user here\` : \`Paste your ${FORMATS[selected][0]} code here\``,
  which would produce "Paste your Game Link code here" — wrong, so the placeholder
  needs its own branch for the `"link"` kind.
- The submit button reads `"Analyze"` as it does for PGN/FEN. The current expression
  is `isAPlatform(selected) ? "List games" : "Analyze"`, which already yields
  "Analyze" for the new kind — no change needed.
- The `useEffect` that seeds the textarea from `localStorage` (lines 70–83) must
  **not** seed a stale username for this option. Its `switch` is on the **display
  name** (`FORMATS[selected][0]`), with cases for `"Chess.com"` and `"Lichess.org"`
  and a `default:` that calls `setValue("")` — a new entry named `"Game Link"`
  therefore lands in `default:` and clears, which is correct.
- `analyze()` gains a `case "Game Link":` branch that calls the resolver. Its
  `switch` is exhaustive over the four current format names, so the new name must be
  added explicitly or the branch silently does nothing.
- **The link flow persists nothing.** It writes to no `localStorage` key — not
  `chesscom`, not `lichessorg`, not a new one. The link is a one-shot input, like a
  pasted PGN, and the PGN/FEN path persists nothing either. (Note that the existing
  `chesscom` / `lichessorg` keys are *not* prefixed `chessclear-`; the
  `src/context/config.tsx` settings keys are. Either way, this feature adds no key.)
- The picker grid is `grid-cols-2` (`form.tsx:163`); a fifth entry simply makes the
  last row half-width, which is acceptable.

A dedicated `link` third-element is preferred over overloading `"format"`, because
the placeholder and the submit-button label both differ, and because a pasted link
must not be written into the `chesscom` / `lichessorg` localStorage keys that the
username flow uses.

**The icon.** `public/images/` has `chesscom.svg`, `lichess.svg`, `pgn.svg`,
`json.svg` — but no link/paperclip icon. A new asset is needed.
`public/images/link.svg` is the obvious name.

> **The existing icons are not a style to copy.** `chesscom.svg` and `lichess.svg`
> are brand logos; `pgn.svg` is a filled glyph with a hardcoded `fill="#ffffff"`;
> `json.svg` likewise. None of them are stroke-based or `currentColor`-driven, and
> `next/image` will not pass the button's text colour through to an SVG's strokes
> anyway. So the instruction is not "match the existing style" but "be legible at
> 24 px on both the light and dark themes". A **filled** icon in the same spirit as
> `pgn.svg` is the lowest-risk choice; a `currentColor` stroke icon would need the
> component switched from `next/image` to an inline `<svg>` to pick up the colour,
> which is a larger change than this feature warrants.
> The reference in `form.tsx` must use the `NEXT_PUBLIC_BASE_PATH` prefix like
> every other image in that file.

**Architecture.** The shared `<textarea>` in `form.tsx` stays; the link flow is a
new branch of `analyze()` inside that component. It is **not** a sibling screen
like `SelectChessComGame`, because the link flow never needs the `selectGame` tab
and a sibling screen would require `menu.tsx` to own another panel state.

`src/components/menu/analyze/gameLinkForm.tsx` therefore holds only the
link-specific **sub-UI**: the inline username prompt and the inline status/error
line. It does not own the main input, the format picker, or the `value` state.

**The username prompt interaction.** When a Chess.com link arrives without
`?username=`:

- The main textarea keeps the pasted link.
- A second, single-line `<input>` appears **below** it, labelled "Which
  Chess.com account played this game?".
- Pressing Enter in that field (or clicking "Analyze") resolves immediately —
  there is no separate "continue" step and no second click on the main form's
  submit button.
- The link is kept in component state (`pendingLink`), so the resolver does not
  re-parse the textarea on the username submit.

**`case "Game Link":` in `form.tsx`'s `analyze()`:**

```
1. parsed = parseGameLink(value.trim())
   if parsed === null -> push INVALID_LINK_ERROR; return
2. If parsed.platform === "lichess":
     pgn = await fetchLichessPgn(parsed.gameId)
     if pgn === null -> push GAME_NOT_FOUND_ERROR; return
     if !validPgn(pgn) -> push INVALID_PGN_ERROR; return
     setData({ format: "pgn", string: pgn })     // no username: opponent's link
     return
3. Chess.com:
     username = parsed.username
     if username === null:
         -> switch the form into "ask for username" mode (§5.4) and return
     result = await resolveChessComGame(username, parsed.gameId, parsed.gameType, signal)
     if !result.ok -> push the error for result.reason; return
     if !validPgn(result.pgn) -> push INVALID_PGN_ERROR; return
     setData({ format: "pgn", string: result.pgn, username })
```

`setData` is the existing handoff into the analyzer (`Data` in
`src/context/analyze.tsx`), already used by `selectChessCom.tsx` for the exact same
purpose (`selectChessCom.tsx:180`). `Data.username` is what drives board
orientation (§5.5).

`setData` replaces the whole `Data` object, so a username left over from a previous
game is cleared by the Lichess path automatically.

**`form.tsx` needs `ErrorsContext`.** `Form` currently reads only `Data` and the
props it is given; it does not use the errors context. The link branch needs it, so
`form.tsx` gains `const errorsContext = useContext(ErrorsContext)` and
`errorsContext.errors[1]`, matching `selectChessCom.tsx:212–216`. No change to
`menu.tsx` is needed for this.

**`analyze()` becomes async.** It is currently synchronous, and `handleKeyDown`
(`form.tsx:124–132`) dispatches a synthetic `submit` event to trigger it. An
`async` handler works with a dispatched submit event, but the handler must guard
against a double submit (Enter key + click) while a resolve is in flight — a
`resolving` ref or state flag, checked at the top of `analyze()`.

**Validation before handoff.** `selectChessCom.tsx` guards every game with
`new Chess(); chess.loadPgn(pgn)` and **filters out** the ones that fail
(lines 247–258) — it is a filter, not an error path, and there is no error
message for a dropped game. The link path is different: there is exactly one game,
so a game that fails to parse is an **error the player must see**, not a row to
silently skip. So the link path shows `INVALID_PGN_ERROR` instead of dropping it.

Note that `chess.js`'s `loadPgn` is the *only* validation the codebase applies — the
engine's own `parsePGN` (`src/engine/stockfish.ts:733`) does its own thing and has
its own `PGN_ERROR` path. Validating with `loadPgn` first matches what the existing
game-list flow does and avoids a confusing engine-side failure.

**A PGN from either source is directly loadable.** Both carry the headers the engine
reads (`src/engine/stockfish.ts:173–196` reads `White`, `Black`, `WhiteElo`,
`BlackElo`, `TimeControl`, `Result`):

- Chess.com archive PGN: has all of them, plus `[CurrentPosition]`, `[ECO]`,
  `[UTCDate]`, `[UTCTime]`, `[Termination]`, `[StartTime]`, `[EndTime]`, and a
  `[Link]` header pointing back at the game.
- Lichess export PGN: has all of them, plus `[GameId]`, `[Variant]`, `[Opening]`,
  `[WhiteTitle]`/`[BlackTitle]`, and rating diffs.

Neither carries `[SetUp "1"]` / `[FEN]`, so `loadPgn` starts from the initial
position — correct for both of these standard-start games.

### 5.8 Error states

`src/components/errors/pageErrors.tsx` provides `pushPageError`, `pushPageWarning`
and `pushPageSuccess`; all are `async` and take `(setErrors, title, description?)`.
The error card renders in a corner and auto-dismisses after `TIME_IN_SCREEN = 7500`
ms.

**Where the new constants live.** The existing `GAMES_ERROR`, `USER_ERROR` and
`API_BLOCKING_ERROR` live in `selectChessCom.tsx:9–12` — a **component** file that
the Lichess flow imports. The new constants must **not** live there: a
`src/lib/*` module importing a `.tsx` component would drag React and the whole
component tree into the library's import graph, and would make
`src/lib/gameLink.test.ts` import components just to read a string.

> **Call:** the new constants live in a new `src/lib/gameLinkErrors.ts`, alongside
> the other link-specific code, exported as `[title, detail]` tuples to match the
> existing shape. The link flow does **not** reuse `GAMES_ERROR` /
> `USER_ERROR` / `API_BLOCKING_ERROR`; it has its own, more specific messages.
> `selectChessCom.tsx` is left alone.

| Constant | Title | Detail | When |
|---|---|---|---|
| `INVALID_LINK_ERROR` | `Not a game link` | `Paste a Chess.com or Lichess game URL.` | `parseGameLink` returned `null` |
| `GAME_NOT_FOUND_ERROR` | `Game not found` | `That game isn't in this account's public history. Check the username, or try the other player's username.` | `reason: "not-found"` || `USER_NOT_FOUND_ERROR` | `Account not found` | `No Chess.com account with that username.` | `reason: "user-not-found"` |
| `NETWORK_ERROR` | `Couldn't reach Chess.com` | `Check your internet connection and try again.` | `reason: "network"` |
| `RATE_LIMITED_ERROR` | `Too many requests` | `Chess.com is rate-limiting us. Wait a moment and try again.` | `reason: "rate-limited"` |
| `INVALID_PGN_ERROR` | `Couldn't read that game` | `The game data came back in a format we couldn't parse.` | the fetched PGN fails `loadPgn` |

**One message per failure.** The existing flows sometimes stack two toasts
(`selectLichessOrg.tsx:110–111` pushes both `GAMES_ERROR` and `API_BLOCKING_ERROR`
for any failure). The link flow pushes exactly **one** message per failure —
stacking two toasts for one problem is noise.

**The "not found" copy is account-scoped, not link-scoped.** The message says the
game "isn't in this account's public history", because that is exactly what was
checked — the resolver searched one account's archives and did not find it. It
does **not** claim the game doesn't exist. This matters for the daily path, where
a miss can also mean the game is older than the account's archive or is still in
the 12–24 h archive lag.

**Error vs warning.** `API_BLOCKING_ERROR` is used as a *warning*
(`pushPageWarning`) in the Lichess flow. The link flow follows that convention for
the rate-limited case (`pushPageWarning` — the player did nothing wrong, and the
action is "wait and retry"), and uses `pushPageError` for the rest.

**The "ask for username" state (§5.4) is not an error.** It is an inline prompt
rendered under the input. `pageErrors.tsx` provides `pushPageError` /
`pushPageWarning`; the inline prompt is a local component state, not a page error.

### 5.9 Loading state

**The loading indicator is inline, inside the form.** The existing `Loading`
component in `selectChessCom.tsx:71–108` is *not* reused: it is a panel-level
layout (`flex flex-col flex-grow`, a centred `w-70%` card with `gap-14` padding, a
pulsing `Files` icon, and the hardcoded string "Fetching api…"), built to occupy
the whole `selectGame` tab. Dropping it under a textarea would blow out the form
layout.

> **Call:** use an **inline** status line inside the form — a short
> "Finding that game…" line plus a Cancel button — rendered in place of the
> submit button while a resolve is in flight. `SimpleLoading`
> (`selectChessCom.tsx:110–138`) is the existing inline precedent: a pulsing
> one-line text element. The Cancel button calls `AbortController.abort()` on the
> signal threaded through the resolver, so the in-flight fetch chain stops
> immediately instead of letting orphaned requests finish.

The resolve takes 1–8 requests for the live path, so it can take a second or two.
The inline indicator must therefore replace the submit button (so the player
cannot submit twice) and the Cancel button must restore it.

> **Call:** cancelling returns the player to the form with the pasted link still
> in the textarea. Losing the pasted link would be the wrong default — the player
> cancelled the *network wait*, not their input.

**Progress during the daily scan.** The daily path can be a long linear scan
(§5.2), so the status line reports progress rather than an indeterminate spinner:
"Scanning month 34 of 156…". The resolver therefore takes an optional
`onProgress` callback (the `fetcher.ts` in this repo already uses that shape for
the Chess Wrapped flow). The live path fires it too — "Checking December 2026…" —
so the player always knows which month is being fetched.

### 5.10 What the player sees on success

Identical to clicking a game row today: the board loads, the analyzer runs, the move
list fills in, the summary shows both players and their accuracies. The only
difference is how the game was obtained.

---

## 6. Files touched

| File | Change |
|---|---|
| `src/lib/gameLink.ts` | **New.** Link parsing + ID shape helpers. Pure, no I/O, no React. |
| `src/lib/gameLinkFetch.ts` | **New.** All `fetch` calls + the Chess.com resolver algorithm. |
| `src/lib/gameLinkErrors.ts` | **New.** The link-specific `[title, detail]` error tuples. |
| `src/lib/gameLink.test.ts` | **New.** Unit tests for the pure parsing. |
| `src/lib/gameLinkFetch.test.ts` | **New.** Unit tests for the resolver, against a fake `fetch`. |
| `src/components/menu/analyze/form.tsx` | New `FORMATS` entry (appended at index 4), `"link"` picker kind, placeholder branch, async `analyze()` branch, `ErrorsContext` wiring, inline loading state, double-submit guard. |
| `src/components/menu/analyze/gameLinkForm.tsx` | **New.** The link-specific sub-UI: the inline username prompt and the inline status/error line. Does **not** own the main textarea or the format picker. |
| `public/images/link.svg` | **New.** Icon for the picker entry. |
| `src/app/analyze/page.tsx` | Update the import FAQ (lines 14–16) **and** the feature prose (lines 71–74) to mention pasting a game link. |
| `src/app/page.tsx` | Optionally: the home-page FAQ (line 53) and feature prose (line 226) mention only "username or paste any PGN" and should mention game links for consistency. |
| `src/app/privacy-policy/page.tsx` | **No change needed.** Its import paragraph (line 60) already says requests go to "those platforms' public APIs" and that nothing is stored on the servers. A pasted game link discloses exactly the same categories (a username and public game data), fetched directly from the platform by the browser — no new kind of data leaves the device. |
| `src/components/game/game.tsx` | **One line:** reset `setWhite(true)` in `handlePGN` when `data.username` is absent, so a game loaded without a username does not inherit the previous game's orientation (§5.5, §10). |

**Explicitly unchanged:**

- `src/context/analyze.tsx` — the `Data` shape (`{format, string, username?}`)
  already carries `username`, and `setData` already triggers `handlePGN` via the
  `useEffect` on `data` in `game.tsx`.
- `src/components/menu/menu.tsx` — no change required. The `Form` component is
  rendered unconditionally for the `analyze` tab and owns the format picker; the
  link flow never needs the `selectGame` tab, and the loading state is inline
  inside `Form` rather than a panel swap (§5.9).
- `src/components/menu/analyze/selectChessCom.tsx` — no change required. Its
  error constants are *not* reused (§5.8).
- `src/engine/stockfish.ts` — no change.
- `src/lib/wrapped/fetcher.ts` — no change. See the note in §5.2 on why its
  `fetchChessComMonth` is not reused.
- `next.config.ts`, `vercel.json`, `public/_headers` — no change (no new routes, no
  new cross-origin asset requirements).
- No new dependencies. No new API routes. No server code.

---

## 7. Testing

The repo has a working Vitest harness (`vitest.config.ts`, jsdom, **34** existing
test files under `src/`) even though `AGENTS.md` says otherwise — `AGENTS.md` is out
of date on this point and should be corrected separately. `npm run test`,
`npm run typecheck` and `npm run lint` all exist and are the gates.
`vitest.config.ts` includes `["src/**/*.test.{ts,tsx}"]` with `environment: "jsdom"`,
`setupFiles: ["src/test/setup.ts"]`, `restoreMocks: true`, `clearMocks: true`.
`src/test/setup.ts` contains only a `cleanup()` after each test — there is no
global `fetch` mock and no `jest-dom` matchers.

**Two test files**, matching the two modules:

`src/lib/gameLink.test.ts` — the pure parsing:

- Parses the exact URL from the request, with and without `?username=`.
- Parses `/game/daily/`, Lichess `/white` and `/black` suffixes, `?ply=` queries,
  bare IDs, and rejects non-links.
- Keeps the username's original casing and lowercases it only for comparison.

`src/lib/gameLinkFetch.test.ts` — the resolver, against a fake `fetch`:

- **The fake is injected as a parameter**, not via `vi.stubGlobal`. `gameLinkFetch.ts`
  takes its fetcher from an optional `fetchImpl` argument defaulting to the global
  `fetch`; the tests pass a stub. This keeps the module free of globals, makes the
  fake trivially per-test, and avoids `vi.stubGlobal` leaking across test files.
- Resolver finds a game by binary search when the month range brackets it.
- Resolver still finds the game when a month boundary straddles a long game (the
  "in range but absent" branch).
- Resolver returns `not-found` for a game that does not belong to the account, and
  `user-not-found` for an unknown account — the two are distinguishable.
- Resolver returns `network` when a fetch throws, and `rate-limited` on a `429` —
  neither is reported as "not found".
- Resolver uses the linear newest-first scan for `daily` game IDs, and checks the
  current-games endpoint before scanning.
- The daily scan **never** prunes on the live-ID range (daily IDs live in a
  different numeric space) — a test where the target daily ID is numerically
  *below* every live ID in its month still finds it.
- The month cache is used: resolving two games in the same month fetches that
  month **once**.
- An aborted signal stops the chain.
- `parseGameLink` returns `gameType: "daily"` for `/game/daily/<id>` URLs and
  `gameType: "live"` for a bare ID, so the resolver takes the right branch.

**Manual verification (no browser automation in this repo):**

- `npm run test`, `npm run typecheck`, `npm run lint` all pass.
- Dev server: paste the real link `https://www.chess.com/game/live/188843389674?username=itz_hamzakhan&move=0`
  → the game `STRONG_notSMART` vs `itz_hamzakhan` loads, board oriented to black
  (the player was black).
- Paste a Lichess link → loads, board white-at-bottom.
- Paste a Chess.com link with no `?username=` → inline username prompt appears;
  entering either player's username loads the game.
- Paste a malformed URL → "Not a game link."
- Paste a valid link with a wrong username → "Game not found."
- Paste an unknown Lichess ID → "Game not found."
- Paste a **daily** link (`https://www.chess.com/game/daily/847505968?username=itz_hamzakhan`)
  → loads; the clock reads `0` (§10), which is expected.
- Paste a **Chess960** daily link → "Couldn't read that game" (§10).
- Cancel mid-resolve → the request stops, the link stays in the textarea, the
  submit button comes back.
- Paste two different links for the same account in a row → the second one is
  instant (the month cache).
- Confirm no request is made to `www.chess.com` (it would fail in the console) and
  that the DevTools network tab shows only `api.chess.com` and `lichess.org`.

---

## 8. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Chess.com changes the archives API shape | Low | The JSON shape is documented and stable; the bulk `/pgn` endpoint is a fallback. Failures degrade to a "network" message, not a crash. |
| Chess.com rate-limits the resolver | Low–Medium | All requests serial; bounded request count (≈8 max for a 156-month account on the live path); a `429` is surfaced immediately as a warning rather than retried. |
| The month-range heuristic misses a game | Low | Measured 6/6 hits across two accounts and four historical games. The in-range-but-absent branch scans neighbours. A miss surfaces as "Game not found" with a hint to try the other player's username, never as a wrong game. |
| **The daily scan is slow and heavy for long-history accounts** | **High for accounts with many months** | Worst case measured at 276 MB for `hikaru`'s 156 months; ~95 MB to reach its most recent daily game. Mitigated by newest-first scan, an in-memory month cache, a progress line and a working Cancel button. The common case (a casual account, or a recent daily game) is 1–5 months. |
| A very recent game is missing from the archives (Chess.com refreshes its archive on a delay) | Medium | This is Chess.com's behaviour, not ours. The error copy says the game may not be in the public history yet. The daily-game path checks the current-games endpoint first, which *does* include in-progress games. |
| The month payload is slow on mobile | Medium | Only candidate months are fetched, never the whole archive. Worst case ≈8 fetches for a 156-month account; typical case ≤5. |
| The picked username is the wrong one | Low | Both players' accounts contain the game; the error copy tells the player to try the other username. |
| **The board is oriented to the wrong side** | Medium | The link's `?username=` is the *viewer*, which may be the opponent (§9.1). Accepted by decision. The manual flip button (`boardMenu.tsx:23`) is one click away. |
| **A Chess960 daily game cannot be loaded at all** | Low (5 of 191 sampled daily games had a non-standard start; 1 of those was Chess960) | Accepted, documented in §10. The `loadPgn` validation turns it into a clear message instead of a broken board. |

---

## 9. Decisions taken

These were put to the human partner and answered. They are recorded here so the
builder knows they are settled, not open.

### 9.1 Board orientation — **trust `?username=`**

The `?username=` in a Chess.com game URL is the *viewer*. It is usually the
player, but it is the opponent if the link was copied from their profile. It is
always a *valid* account to search (the game is in both players' archives), and
it is the only orientation lever in the codebase.

**Decision:** use `?username=` for **both** the search and the board orientation.
One paste, no extra prompt. The cost when the link came from the opponent's side
is a wrong-facing board, and the flip button is right there in the board menu
(`boardMenu.tsx:23`).

The motivating link is `…/188843389674?username=itz_hamzakhan&move=0`, where the
player *is* `itz_hamzakhan` — so this is correct for the case that motivated the
feature.

### 9.2 Chess.com **daily** links — **supported**

Daily game IDs live in a separate numeric space that is **not** time-ordered
(verified: 7 minimum and 6 maximum monotonicity violations across 18 months, and
the bands for adjacent months overlap heavily — e.g. 2014/01 and 2014/02 share the
`82.58M–82.60M` band). A binary search over daily IDs therefore assumes an
ordering the API does not provide.

**Decision:** support daily links, resolved by a **linear scan of the monthly
archives** for the matching daily game ID/URL — never a binary search on daily
IDs. See §5.2 for the scan's cost and the mitigations.

> The unofficial `https://www.chess.com/callback/daily/game/<id>` endpoint was
> suggested as a one-request shortcut. **It was measured and rejected** — it has
> the same two defects as the live callback endpoint (§4): no `access-control-*`
> headers under any request shape, so a browser `fetch` cannot read it; and no
> PGN anywhere in the payload — only `pgnHeaders` (metadata, no movetext) and an
> opaque `moveList` (e.g. `"lBZJ"`, `"nD0KmC5Qgv!TDKTCdm1L"`). It is Chess.com's
> internal `tcn` encoding, the same blob the archive API returns alongside a real
> PGN.

### 9.3 Lichess orientation — **leave it white-at-bottom**

A Lichess link carries no username at all (`https://lichess.org/<id>`), and even
when one is present it is the opponent's or the viewer's, not reliably the
player's.

**Decision:** leave the board at the default (white at the bottom), with the flip
button available. No extra prompt on a Lichess game.

---

## 10. Known limitations

These are properties of the source data and the current engine, not of the
implementation. They are listed so they are not mistaken for bugs.

| Limitation | Detail | What the player sees |
|---|---|---|
| **Chess960 daily games cannot be loaded** | A daily game with `[Variant "Chess960"]` starts from a Shredder-FEN position whose castling rights are `GBgb`. The repo's pinned `chess.js` **rejects** it: `Invalid FEN: castling availability is invalid`. Measured on game `87191830`. | The `loadPgn` validation (§5.7) catches it and shows "Couldn't read that game". The game loads into Chess.com but not into ChessClear. |
| **Some daily games start mid-game** | 5 of 191 sampled daily games start from a non-initial position (a Chess960 start, or a puzzle position). The archive PGN carries the matching `[SetUp "1"]` + `[FEN]`, and `chess.js` loads those correctly — verified: game `86709136` loads with 37 halfmoves. | These work. Only the Chess960 subset fails. |
| **Daily games show no clock** | `getTime` (`stockfish.ts:187`) does `Number(headers.TimeControl.split('+')[0])`. A daily game's `TimeControl` is `"1/259200"`, so `Number("1/259200")` is `NaN` and the game time is `0`. | The clock display reads `0` for daily games. Live games are unaffected. |
| **A very recent game may not be in the archive yet** | Chess.com's own docs note the published archive can lag by 12–24 h. | "Game not found", with copy saying the game may not be in the public history yet. The daily path checks the current-games endpoint first, which *does* include in-progress games. |
