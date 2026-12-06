# AGENTS.md

Short, high-signal facts for working in this repo. See `CLAUDE.md` for the longer design-system / project-structure reference.

## Identity (read this first)

- The product is branded **ChessClear** (package name, README, and homepage all aligned now). Domain in production: `chessclear.com` (driven by `NEXT_PUBLIC_SITE_URL`).
- Domain in production: `chessclear.com` (driven by `NEXT_PUBLIC_SITE_URL`).

## Commands

```bash
npm run dev      # Next 15 + Turbopack, localhost:3000
npm run build    # Production build (also runs as `predeploy`)
npm run start    # Start production server
npm run lint     # next lint (eslint)
npm run deploy   # gh-pages -d dist -t  (legacy GitHub Pages flow; not the Vercel flow)
```

There is **no** `test` and **no** `typecheck` script. To typecheck: `npx tsc --noEmit`. The project has zero automated tests; verification is dev-server + `npm run lint` + manual click-through.

No CI workflows exist (`.github/` is absent). Lint is the only static gate.

## Environment variables

`.env.example` only documents build-time `NEXT_PUBLIC_*` vars, but the app also reads these at runtime and they are **not** in `.env.example`:

- `TURSO_DATABASE_URL` — used by `src/lib/turso.ts` for `/api/puzzle*` routes
- `TURSO_AUTH_TOKEN` — same

Without these, the puzzle browser, puzzle API, and blitz mode will fail. The OpenRouter/Groq/Gemini API keys are **user-supplied in the browser** via Settings (see `src/context/config.tsx`), not env vars — do not add them to `.env.example`.

Local `.env` is gitignored; never commit it. If you see one on disk, treat its contents as secret and do not paste them into code, commits, or chat.

## Stack quirks

- **`chess.js` is pinned to a GitHub commit**, not npm: `github:jhlywa/chess.js#9cde04c51e6ad5f7898bf10a5c712efdf4af1488`. Do not run `npm update` blindly — it will pull the latest from npm and break things.
- **Stockfish runs in-browser** via the `stockfish` npm package, wrapped in a worker (`src/engine/stockfish.ts`). No server-side chess computation. The COOP/COEP headers required for `SharedArrayBuffer` are set in **three** places that must stay in sync: `next.config.ts`, `vercel.json`, and `public/_headers`. `/engine/*` is also set to long-cache immutable in the first two.
- **Path alias**: `@/*` → `./src/*` (see `tsconfig.json`).
- **Base path**: `NEXT_PUBLIC_BASE_PATH` is wired into `next.config.ts` (`basePath` + `assetPrefix`). Image assets under `public/images/` are referenced with this prefix; keep the prefix pattern when adding new static assets.
- **Tailwind custom breakpoints** are exported as constants from `tailwind.config.ts` (`navTop=516`, `vertical=1100`, `reduceSummary=1669`, `reduceNav=1280`). Use them in `tailwind.config.ts` rather than hardcoding pixels. Colors/radii are CSS variables (`var(--accent)`, `var(--borderRoundness)`, etc.) — prefer tokens over hex.
- **All app state is client-side**. `ConfigContextProvider` (`src/context/config.tsx`) is a `'use client'` provider that wraps the whole app, persists theme/board/AI settings to `localStorage` (keys prefixed `chessclear-`), and exposes state via a giant context object. Add new settings there. No backend storage of user data.
- **External chess data** (Chess.com, Lichess) is fetched **directly from the browser** — no proxy. CORS is handled by those APIs.

## Scripts (`scripts/`)

- `scripts/import-puzzles.mjs` — one-off CSV → Turso import. Run with `node --env-file=.env scripts/import-puzzles.mjs`. The CSV path is **hardcoded** to a Windows absolute path (`D:\\Hamza\\Programs\\Anti Gravity\\Chess analyzer\\Turso\\...`). Edit that constant before running on another machine. Lichess puzzle DB CSV.
- `scripts/decompress.py`, `scripts/dns-test.mjs`, `scripts/inspect_db.js`, `scripts/check_counts.ts`, `scripts/check_explain.ts`, `scripts/check_schema.ts` — one-off database/ops utilities.
- `docs/chess-design.md`, `docs/chess_wrapped_prompt.md`, `docs/research-...txt`, `docs/errors.md`, `docs/implementation_plan.md`, `docs/optimize.md` — gitignored scratch artifacts. **Do not treat as docs.** If you need ground truth, read the source.
- `docs/design.md`, `docs/puzzle_setup.md` — tracked project documentation (design system reference, Turso puzzle DB setup).

## Repo layout

```
src/          Application code (app router, components, context, engine, hooks, lib, utils)
public/       Static assets served at the site root
scripts/      One-off database/ops utilities (not part of the build)
docs/         Documentation and design references
tmp/          Transient output (gitignored)
```

## OpenCode config

`opencode.json` sets `edit: ask` and `bash: ask` for everything except `ls` (allowed). Be prepared for permission prompts on each command. The plugin `@mohak34/opencode-notifier@latest` is installed; do not remove it without checking with the user.

## Working tree

There are uncommitted modifications under `src/app/analyze/page.tsx`, `src/app/play/page.tsx`, `src/app/puzzles/page.tsx`, and several `src/components/wrapped/chapters/*` files, plus an untracked `lint-output.txt`. Run `git status` before changing files in those areas so you do not clobber in-progress work.

## Conventions worth preserving

- Pages under `app/` that use hooks or browser APIs must be `'use client'`. Server components are only used for static / metadata-only routes.
- Page metadata follows the `%s | ChessClear` template set in `src/app/layout.tsx`; export `metadata` or `generateMetadata` per page.
- `public/_headers` exists alongside `next.config.ts` and `vercel.json` for the COOP/COEP + engine cache headers — keep all three in sync.
- No comments in code unless asked (project rule).
