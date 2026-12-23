# ChessClear

![screenshot](docs/images/screenshot.png)

[**ChessClear**](https://chessclear.com/) is a **free, open-source** chess improvement platform. Analyze your games with Stockfish, solve tactical puzzles, play against AI bots, and review your year with Chess Wrapped — no account required.

## Features

- **Game analysis** — Import games by PGN, FEN, or Chess.com/Lichess username and get move-by-move evaluations with Stockfish 18 running entirely in your browser
- **Tactical puzzles** — Browse and solve puzzles with a rating system, plus timed Puzzle Rush (blitz) mode
- **Play vs AI** — Challenge Stockfish at different difficulty levels
- **Chess Wrapped** — Year-in-review slideshow of your games with shareable cards
- **Privacy first** — Everything runs client-side. Your games and settings stay in your browser (localStorage). Nothing is uploaded.

## Tech stack

- Next.js 15 (App Router), React 18, TypeScript
- Tailwind CSS with custom design tokens
- Stockfish 18 (WASM worker, in-browser)
- chess.js (pinned commit)
- @libsql/client + Turso (puzzle data)
- Howler.js (audio), html-to-image (share cards)
- Vercel (production), GitHub Pages (legacy flow)

## Getting started

```bash
# Clone the repo
git clone https://github.com/<your-username>/chessclear.git
cd chessclear

# Install dependencies
npm install

# Run the dev server
npm run dev
```

Open http://localhost:3000.

### Environment variables

Create a `.env` file (it's gitignored) for the puzzle API:

```
TURSO_DATABASE_URL=...
TURSO_AUTH_TOKEN=...
```

The puzzle browser, puzzle API, and blitz mode need these. Without them, those features won't work. OpenRouter/Groq/Gemini API keys are supplied in the browser via Settings — do not add them to `.env`.

Other available scripts:

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server with Turbopack at localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | TypeScript typecheck |
| `npm run test` | Run vitest test suite |
| `npm run deploy` | Deploy to GitHub Pages |

## Project structure

```
src/          Application code (app router, components, context, engine, hooks, lib, utils)
public/       Static assets
scripts/      One-off database/ops utilities
docs/         Documentation and design references
```

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for how to get started, and [CODE_OF_CONDUCT.md](.github/CODE_OF_CONDUCT.md) for our community standards.

## License

This project is licensed under the [MIT License](LICENSE).

## Security

See [SECURITY.md](.github/SECURITY.md) for our security policy and how to report vulnerabilities.
