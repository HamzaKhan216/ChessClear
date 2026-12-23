# Contributing to ChessClear

Thanks for wanting to contribute to ChessClear! We welcome bug reports, feature ideas, documentation improvements, and code contributions.

## How to contribute

1. **Check for existing work** — Search open issues and pull requests to avoid duplicates.
2. **Open an issue first** — Discuss bigger changes before writing code so we can align on the approach.
3. **Fork and create a branch** — `git checkout -b your-feature-name`
4. **Make your changes** — Follow the code conventions below.
5. **Verify** — Run lint and typecheck, and test manually in the dev server.
6. **Open a pull request** — Use the pull request template and describe what changed and why.

## Development setup

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # ESLint
npx tsc --noEmit   # TypeScript typecheck
npm run test       # vitest
```

### Environment variables

Copy `.env.example` to `.env` and fill in `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` if you want to work on puzzle features. The `.env` file is gitignored — never commit it. AI provider keys are entered in the browser via Settings, not in `.env`.

## Code conventions

- Pages under `app/` that use hooks or browser APIs must be `'use client'`.
- Server components are only for static / metadata-only routes.
- Page metadata follows the `%s | ChessClear` template in `layout.tsx`.
- Use Tailwind CSS tokens (`var(--accent)`, `var(--borderRoundness)`, etc.) instead of hardcoded hex values.
- Keep `next.config.ts`, `vercel.json`, and `public/_headers` in sync for COOP/COEP headers (required for Stockfish WASM).
- **Do not run `npm update` blindly** — `chess.js` is pinned to a GitHub commit and `npm update` would pull the latest from npm and break things.
- No comments in code unless asked (project rule).

## Pull requests

- Link to any related issue.
- Keep PRs focused on one change.
- Update docs (e.g. `CLAUDE.md`, `AGENTS.md`, README) if your change affects setup or conventions.
- All PRs are reviewed before merging.

## Code of conduct

Please read and follow our [Code of Conduct](.github/CODE_OF_CONDUCT.md).
