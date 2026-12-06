# ChessClear Trustworthy Baseline and Apply-Best Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Every `- [ ]` item is independently reviewable and must finish with its stated gate green.

**Goal:** Establish a truthful, safe, accessible, and recoverable analysis baseline, then deliver learning-loop Slice 1 as a branch-aware `Apply best` action that never mutates the original game path.

**Architecture:** Add a small Vitest/jsdom harness, extract pure seams for security, accuracy, shortcuts, UCI parsing, AI deadlines, openings, and variations, then wire those seams into the existing client-only React/Next.js application. The learning-loop slice introduces an addressable variation tree whose active path drives the board, move list, evaluation graph, arrows, manual continuations, and `Apply best` without changing the original game.

**Tech Stack:** Next.js 15.1.11 App Router, React 18.3.1, TypeScript strict mode, Tailwind CSS 3.4.1, Stockfish 18 in a Web Worker, pinned `chess.js` GitHub commit `9cde04c51e6ad5f7898bf10a5c712efdf4af1488`, Vitest 5.1.2, jsdom 31.0.1, and React Testing Library 16.3.3.

**Spec:** `docs/chesscom-game-review-gap-report.md` (the recovered planner prompt names this document as the source; no repository `SPEC.md` exists).

## Scope Boundary

This plan implements only:

1. The report's **P0 trustworthy baseline**.
2. The report's **P1 smaller correctness issues**.
3. **Learning-loop Slice 1 — Variation-tree foundation and `Apply best`**.

The source report says implementation should begin only after the P0 work and the first learning-loop slice are approved. Slices 2–6, loss-based metrics, opening/replay retention, and server-owned AI remain separate plans because their model, calibration, retention, and abuse-control contracts are not yet decided.

The report's `src/engine/models.ts` handoff note is already resolved: the file is tracked in the current repository, so no ownership task is required.

## Global Constraints

- Keep `chess.js` pinned to `github:jhlywa/chess.js#9cde04c51e6ad5f7898bf10a5c712efdf4af1488`; do not replace it with an npm release.
- Keep Stockfish analysis in the browser; do not add a server engine, account system, or backend user-data store in this plan.
- Keep COOP/COEP and engine-cache headers unchanged and synchronized in `next.config.ts`, `vercel.json`, and `public/_headers`.
- Never render PGN-derived player names or comments through `dangerouslySetInnerHTML`.
- Never log, commit, or expose browser-supplied AI API keys.
- Preserve existing Tailwind/CSS tokens; do not hard-code new palette hex values in class names.
- Preserve existing client-side `localStorage` settings behavior.
- Add no code comments unless the task explicitly requires them.
- Each task touches at most three files and implements one behavior.
- New engine helper modules use `import type` for shared types from `src/engine/stockfish.ts` so runtime imports cannot create a circular dependency.
- The standard task gate is `npm test`, `npm run lint`, and `npm run typecheck`. Phase checkpoints also run `npm run build`.
- Do not add a browser-runner npm dependency; runtime-only focus, reduced-motion, and keyboard checks are performed at Checkpoint C through Chrome DevTools MCP.
- Preserve any working-tree changes present when execution begins. Do not revert or edit unrelated files.

## Review Focus and Owning Tests

1. A hostile PGN player name such as `</span><img src=x onerror=alert(1)>` renders as text and never executes markup. **Owners:** T3–T5.
2. A game containing only forced or otherwise unrated moves never displays `NaN`; unavailable accuracy uses a stable non-numeric placeholder. **Owners:** T6–T8.
3. Keyboard users can reach and activate controls with `Tab`, `Enter`, and `Space`; arrow shortcuts do not leak out of the game region. **Owners:** T14–T16 and T18.
4. A hung Stockfish worker or AI provider request ends in cancellation, timeout, or a visible terminal error instead of an indefinite loading state. **Owners:** T24–T35.
5. `Apply best` creates or selects an engine branch from the parent position while preserving the original path and every sibling branch. **Owners:** T39–T42 and T55–T60.

---

## Phase A — Test Harness

- [ ] T1: Add a non-interactive Vitest and React Testing Library harness
  - Files: `package.json`, `package-lock.json`, `src/lib/smoke.test.tsx`
  - Interfaces: Adds exact dev dependencies `vitest@5.1.2`, `jsdom@31.0.1`, `@testing-library/react@16.3.3`, and `@testing-library/dom@10.4.2`; adds scripts `npm test` → `vitest run`, `npm run test:watch` → `vitest`, and `npm run typecheck` → `tsc --noEmit`.
  - AC: `npm test` runs once and exits; `src/lib/smoke.test.tsx` contains one passing Vitest test; the `chess.js` GitHub pin is unchanged; no existing script or dependency is replaced.
  - Test idea: Run `npm test`; expect one passing test and a zero exit code. Mutation killed: changing `npm test` to watch mode or removing the smoke test fails the gate.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T2: Configure Vitest for jsdom, TypeScript/TSX tests, and the repository alias
  - Files: `vitest.config.ts`, `src/test/setup.ts`, `src/lib/smoke.test.tsx`
  - Interfaces: Configures `environment: "jsdom"`, test include `src/**/*.test.{ts,tsx}`, `@` → `<repo>/src`, `restoreMocks: true`, and `clearMocks: true`; `src/test/setup.ts` calls React Testing Library `cleanup` after each test.
  - AC: A `.test.tsx` file under `src` is discovered and rendered in jsdom; a runtime import through `@/engine/models` resolves; the existing `tsconfig.json` path mapping is not edited; tests do not rely on globals and therefore import `describe`, `it`, and `expect` explicitly.
  - Test idea: Import `pickBestModel` through `@/engine/models` in the smoke test and render a one-element React fragment in a TSX assertion. Mutation killed: removing the alias or jsdom environment makes one assertion fail to collect or resolve.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase B — Copy-Safe Overall Comment

- [ ] T3: Model the overall game comment as structured React-safe parts
  - Files: `src/components/menu/analysis/moves/overallGameComment.tsx`, `src/components/menu/analysis/moves/overallGameComment.test.tsx`
  - Interfaces: Produces `OverallGameCommentPart = { type: "text"; value: string } | { type: "player"; value: string }`, `OverallGameComment = OverallGameCommentPart[]`, and `getStructuredOverallGameComment(playerNames: [string, string], result: result, random?: () => number): OverallGameComment`; the existing default `getOverallGameComment` export and its string return type remain temporarily so current consumers stay type-compatible until T4 switches them and T5 removes the legacy export.
  - AC: The named structured builder returns no HTML markup; each player name is exactly one `player` part whose `value` is the original text; all remaining prose is `text` parts; the optional `random` argument makes template and winner-order selection deterministic in tests; the legacy default export is unchanged by this task.
  - Test idea: Call `getStructuredOverallGameComment` with `</span><img src=x onerror=alert(1)>` and assert it appears only as the exact `player` part value; assert every part has type `text` or `player` and no part contains an HTML tag. Mutation killed: reintroducing `<span>` markup into a part fails the union-and-value assertions.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T4: Render the overall game comment without raw HTML injection
  - Files: `src/components/menu/analysis/moves/comments.tsx`, `src/components/menu/menu.tsx`, `src/components/menu/analysis/moves/overallGameComment.test.tsx`
  - Interfaces: `Comments` accepts `overallGameComment: OverallGameComment`; `Menu` calls `getStructuredOverallGameComment` and stores that type; `player` parts render as `<span className="font-extrabold" style={{ color: "var(--foregroundBlackDark)" }}>{value}</span>` and `text` parts render as React text; no consumer imports the legacy default builder after this task.
  - AC: The overall-comment path contains no `dangerouslySetInnerHTML`; hostile names are escaped in server-rendered markup; all other move comments remain unchanged; the legacy default builder is unused but is removed by T5.
  - Test idea: Render the structured comment with `react-dom/server`; assert the output contains the HTML entity for `<` before `img src=x` and does not contain a literal `<img` element. Mutation killed: reintroducing raw HTML makes the assertion fail.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T5: Remove the legacy raw-HTML overall-comment builder
  - Files: `src/components/menu/analysis/moves/overallGameComment.tsx`, `src/components/menu/analysis/moves/overallGameComment.test.tsx`
  - Interfaces: Removes the legacy default `getOverallGameComment` export and every raw-HTML template/helper it owns; `getStructuredOverallGameComment`, `OverallGameCommentPart`, and `OverallGameComment` remain the only comment-builder public surface.
  - AC: No source file imports or calls the removed default export; the helper module contains no raw player-name interpolation or HTML-tag construction; the structured builder and its types remain unchanged; the build has no unused-export compatibility path.
  - Test idea: Run a source-contract assertion that the helper module contains no default export, no `dangerouslySetInnerHTML`, and no player-name HTML interpolation, then run the structured-builder tests. Mutation killed: restoring the legacy raw-HTML export or template fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase C — Trustworthy Metrics and Correctness

- [ ] T6: Extract nullable accuracy calculations into a pure helper
  - Files: `src/engine/accuracy.ts`, `src/engine/accuracy.test.ts`
  - Interfaces: Produces `moveAccuracy(rating: moveRating | undefined): number | null`, `averageAccuracy(values: number[]): number | null`, `formatAccuracy(value: number | null): string`, and `calculatePlayerAccuracy(moves: move[]): { w: number | null; b: number | null }`.
  - AC: `moveAccuracy` preserves the existing mapping (`brilliant|great|best|book` = 100, `excellent` = 90, `good` = 70, `inaccuracy|miss` = 30, `mistake` = 20, `blunder` = 0); `forced` and unknown ratings return `null`; `averageAccuracy([])` returns `null`; `formatAccuracy(null)` returns `—`; other values use one decimal place; `calculatePlayerAccuracy` excludes the root position and assigns each rated move to the mover, which is `invertColor(move.color)`.
  - Test idea: Table-test every rating, an empty list, a forced-only list, a mixed list, and a Black-first list. Mutation killed: returning `NaN`, treating `forced` as rated, assigning by index parity, or formatting `null` as `NaN` fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T7: Render unavailable player accuracy without `NaN`
  - Files: `src/components/menu/analysis/summary/playersAccuracy.tsx`, `src/components/menu/analysis/summary/summary.tsx`, `src/components/menu/analysis/summary/playersAccuracy.test.tsx`
  - Interfaces: Accuracy state becomes `{ w: number | null; b: number | null }`; `PlayersAccuracy` consumes T6's `calculatePlayerAccuracy` and `formatAccuracy`.
  - AC: Initial and forced-only accuracy state is `null`, not `NaN`; the summary renders `—` when a player's accuracy is unavailable; rated games retain their current numeric values; no nullable value is passed to the numeric-only phase-rating component.
  - Test idea: Render `PlayersAccuracy` with `{ w: null, b: null }` and a forced-only `moves` array; assert the output contains `—` and not `NaN` after effects settle. Mutation killed: restoring `toFixed` on `null` or initializing with `NaN` fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T8: Remove the misleading Game Rating metric while preserving phase ratings
  - Files: `src/components/menu/analysis/summary/gameRating.tsx`, `src/components/menu/analysis/summary/summary.tsx`, `src/components/menu/analysis/summary/gameRating.test.tsx`
  - Interfaces: The component becomes phase-rating-only and accepts no overall accuracy value; the numeric `getRating`/`topElo` curve and the visible `Game Rating` label are removed.
  - AC: The summary never shows `Game Rating`, `1100`, `350`, `4350`, or `3000+` as a performance rating; Opening, Middlegame, and Endgame phase ratings remain visible; phase labels still show `-` when there are fewer than three samples.
  - Test idea: Render the phase-rating component with extreme accuracy values and assert `Game Rating` is absent while all three phase labels remain. Mutation killed: restoring the removed row fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T9: Calculate rating counts from authoritative mover color
  - Files: `src/engine/ratingCounts.ts`, `src/engine/ratingCounts.test.ts`
  - Interfaces: Produces `RatingCounts = { w: Record<moveRating, number>; b: Record<moveRating, number> }` and `calculateRatingCounts(moves: move[]): RatingCounts`.
  - AC: Counts recalculate whenever the input changes; White/Black counts do not depend on White moving first; the root position is not counted as a played move; the mover is `invertColor(move.color)`; unrated and `forced` moves are excluded.
  - Test idea: Build a Black-first move list and assert White/Black counts follow `move.color`, not index parity. Mutation killed: restoring `i % 2` or counting the root fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T10: Render authoritative rating counts
  - Files: `src/components/menu/analysis/summary/ratingCount.tsx`, `src/components/menu/analysis/summary/ratingCount.test.tsx`
  - Interfaces: `RatingCount` consumes `calculateRatingCounts(moves)` from T9 and recalculates whenever `moves` changes.
  - AC: Existing rating rows and labels remain unchanged; counts update after the `moves` prop changes; White-first and Black-first games produce the same player attribution.
  - Test idea: Render with a Black-first list, rerender with changed ratings, and assert both the attribution and recalculation. Mutation killed: restoring the empty dependency array fails the rerender assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T11: Derive graph evaluation perspective from stored position color
  - Files: `src/components/menu/analysis/gameChart.tsx`, `src/components/menu/analysis/gameChart.test.tsx`
  - Interfaces: Exports `getEvaluationPercent(move: move): number`; `GameChart` uses it instead of index parity.
  - AC: Evaluation perspective uses the stored position's `move.color === "w"` test rather than `moveNumber % 2`; the existing `0.075`–`0.925` centipawn range and mate handling remain unchanged.
  - Test idea: Test the exported helper with Black-first path entries and assert its sign/selection follows `move.color`. Mutation killed: restoring `% 2` fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T12: Surface Inaccuracy in the evaluation graph
  - Files: `src/components/menu/analysis/gameChart.tsx`, `src/components/menu/analysis/gameChart.test.tsx`
  - Interfaces: Exports `isImportantMove(moveNumber: number, rating: moveRating | undefined, prevRating: moveRating | undefined, nextRating: moveRating | undefined, lastBookMove: number): string | undefined`; it returns the existing `highlightInaccuracy` token for `inaccuracy` ratings.
  - AC: An Inaccuracy move receives an Inaccuracy marker in the graph; existing Brilliant/Great/Book/Mistake/Miss/Blunder markers are unchanged.
  - Test idea: Table-test the exported `isImportantMove` function with `inaccuracy` and neighboring ratings. Mutation killed: removing the Inaccuracy case fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T13: Surface Inaccuracy in the move list
  - Files: `src/components/menu/analysis/moves/moves.tsx`, `src/components/menu/analysis/moves/moves.test.tsx`
  - Interfaces: Exports `getRating(moveNumber: number, rating: moveRating | undefined, prevRating: moveRating | undefined, nextRating: moveRating | undefined, lastBookMove: number): { rating: moveRating; textClass: string } | undefined`; it returns the existing `text-highlightInaccuracy` and `highlightInaccuracy` tokens for `inaccuracy` ratings.
  - AC: An Inaccuracy move receives an Inaccuracy badge in the move list; existing Brilliant/Great/Book/Mistake/Miss/Blunder badges are unchanged.
  - Test idea: Table-test the exported `getRating` function with `inaccuracy` and neighboring ratings. Mutation killed: removing the Inaccuracy case fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase D — Accessible Keyboard, Focus, and Motion Baseline

- [ ] T14: Resolve game shortcuts without hijacking native keyboard behavior
  - Files: `src/hooks/gameControlShortcuts.ts`, `src/hooks/gameControlShortcuts.test.ts`
  - Interfaces: Produces `GameShortcut = "back" | "forward" | "first" | "last" | "togglePlay" | null` and `resolveGameShortcut(event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "repeat"> & { target: { tagName: string; type?: string; role?: string | null; isContentEditable: boolean } }, insideGameRegion: boolean): GameShortcut`.
  - AC: `Tab` always resolves to `null`; any event with `altKey`, `ctrlKey`, `metaKey`, `shiftKey`, or `repeat` resolves to `null`; targets that are `BUTTON`, `A`, `INPUT`, `SELECT`, `TEXTAREA`, `SUMMARY`, `contenteditable`, or roles `button`, `link`, `textbox`, `checkbox`, `radio`, `combobox`, `listbox`, `slider`, `spinbutton`, `switch`, `tab`, `menuitem`, `option`, `searchbox`, `treeitem`, or `gridcell` retain native behavior; arrows and Space resolve only when `insideGameRegion` is true.
  - Test idea: Table-test `Tab`, each interactive target type and role, arrows outside/inside the region, Space on a button, and every modifier plus `repeat`. Mutation killed: reintroducing the `Tab` case or exempting only text inputs fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T15: Scope game shortcuts to an explicit game region
  - Files: `src/hooks/useGameControls.ts`, `src/components/game/game.tsx`, `src/hooks/useGameControls.test.ts`
  - Interfaces: `useGameControls` accepts `regionRef: RefObject<HTMLElement | null>` and installs `keydown` on that element rather than `document`; `Game` marks its board region with `data-game-region="true"` and `aria-label="Chess game"`.
  - AC: Arrow and Space shortcuts never run while focus is outside the game region; `Tab` is never prevented; focused interactive descendants retain native behavior; the old `onTabSwitch` interception is removed; the region remains keyboard focusable with `tabIndex={0}`.
  - Test idea: Dispatch key events on the region and on `document.body`; assert only the in-region unmodified event triggers an action and that `Tab.defaultPrevented` remains false. Mutation killed: moving the listener back to `document` fails the outside-region assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T16: Make game navigation controls semantic buttons
  - Files: `src/components/menu/analysis/gameButtons.tsx`, `src/components/menu/analysis/gameButtons.test.tsx`
  - Interfaces: Renders native `<button type="button">` controls with accessible names `First move`, `Previous move`, `Play` or `Pause`, `Next move`, and `Last move`; the Play/Pause control is one button whose label follows `playing`.
  - AC: First, Previous, Play/Pause, Next, and Last are semantic buttons; the SVG receives no click handler and icon activation fires the button action exactly once; disabled controls use the native `disabled` attribute while loading; `showPlayPause={false}` renders the other four buttons without a hidden fifth button.
  - Test idea: Render `GameButtons` and assert five buttons when Play/Pause is shown, four when hidden, the exact accessible names, and one action call after activating an icon. Mutation killed: removing a button wrapper, accessible name, or `type="button"` fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T17: Add a reusable reduced-motion preference helper
  - Files: `src/utils/motion.ts`, `src/utils/motion.test.ts`
  - Interfaces: Produces `prefersReducedMotion(): boolean`, returning `false` when `window` is undefined, `window.matchMedia` is unavailable, or the query throws.
  - AC: The helper reads the live `(prefers-reduced-motion: reduce)` query on every call; it is safe during server rendering and browser rendering; it does not cache a stale value.
  - Test idea: Mock `window.matchMedia` to match, not match, and throw; assert `true`, `false`, and `false`; remove `window` in the server-rendering case and assert `false` without throwing. Mutation killed: always returning `false` or `true`, or reading `window` unguarded, fails one case.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T18: Add a global visible keyboard-focus baseline
  - Files: `src/app/globals.css`, `src/app/globals.test.ts`
  - Interfaces: Adds the global rule `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
  - AC: The global stylesheet provides a visible accent outline and offset for keyboard-focused controls even when a component currently uses `outline-none`; pointer focus is not forced to show the outline; no new hard-coded palette hex is introduced; Checkpoint C confirms the runtime computed style in Chrome.
  - Test idea: Source-contract test asserts the stylesheet contains a `:focus-visible` rule using `var(--accent)` and an outline offset after the Tailwind utility layer. Mutation killed: removing the rule, changing its color token, or moving it before the utility layer fails the contract; the Checkpoint C browser check confirms the computed runtime outline.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T19: Add a global reduced-motion CSS baseline
  - Files: `src/app/globals.css`, `src/app/globals.test.ts`
  - Interfaces: Adds `@media (prefers-reduced-motion: reduce)` with `animation-duration: 0.01ms !important`, `animation-iteration-count: 1 !important`, `transition-duration: 0.01ms !important`, and `scroll-behavior: auto !important` for `*`, `*::before`, and `*::after`.
  - AC: The global stylesheet collapses finite CSS animations, runs infinite CSS animations once, collapses transition durations, and disables CSS smooth scrolling under the preference; Checkpoint C confirms the runtime media-query behavior in Chrome.
  - Test idea: Source-contract test asserts the reduced-motion media query contains all four exact declarations. Mutation killed: deleting the query or any declaration fails the contract; the Checkpoint C browser check confirms the computed runtime behavior under emulated `prefers-reduced-motion: reduce`.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T20: Respect reduced motion in board animation
  - Files: `src/components/game/board.tsx`, `src/components/game/board.test.tsx`
  - Interfaces: Board move animation consults `prefersReducedMotion()` before calling `Element.animate`.
  - AC: With reduced motion enabled, a board move does not call the Web Animations API and the piece is positioned immediately; normal motion behavior is unchanged.
  - Test idea: Mock the preference and `Element.animate`; assert the reduced-motion move does not call `animate` and the normal move does. Mutation killed: removing the preference check fails the reduced-motion assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T21: Respect reduced motion in move-list scrolling
  - Files: `src/components/menu/analysis/moves/moves.tsx`, `src/components/menu/analysis/moves/moves.test.tsx`
  - Interfaces: Move-list `scrollTo` uses `behavior: "instant"` when `prefersReducedMotion()` is true and `"smooth"` otherwise for non-root moves.
  - AC: Reduced-motion users jump immediately to the selected move; normal users retain smooth scrolling; the selected path index remains correct.
  - Test idea: Mock `scrollTo` and the preference; assert the exact behavior value in both cases. Mutation killed: removing the preference check fails the reduced-motion assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T22: Respect reduced motion in error-toast movement
  - Files: `src/components/errors/pageErrors.tsx`, `src/components/errors/pageErrors.test.tsx`
  - Interfaces: The toast's Web Animations API call is skipped when `prefersReducedMotion()` is true.
  - AC: Reduced-motion users receive the toast immediately without a sliding animation; normal users retain the existing 50 ms movement.
  - Test idea: Mock the preference and `Element.animate`; assert no call under reduced motion and one call otherwise. Mutation killed: removing the preference check fails the reduced-motion assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T23: Respect reduced motion in remaining smooth-scroll sites
  - Files: `src/components/mobileScrollToButtons.tsx`, `src/components/settings/SettingsPage.tsx`, `src/components/mobileScrollToButtons.test.tsx`
  - Interfaces: Both programmatic `scrollIntoView` and `scrollTo` calls choose `"auto"` under `prefersReducedMotion()` and `"smooth"` otherwise.
  - AC: No remaining analyzer/settings smooth-scroll call ignores the preference; scroll destination and offset calculations remain unchanged.
  - Test idea: Mock the preference and both scrolling APIs; assert `"auto"` under reduced motion and `"smooth"` otherwise. Mutation killed: removing either preference check fails its assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase E — Bounded Engine and AI Work

- [ ] T24: Extract deterministic UCI best-move and evaluation parsing
  - Files: `src/engine/uci.ts`, `src/engine/uci.test.ts`
  - Interfaces: Produces `parseUciBestMove(line: string): { movement: square[]; promotion?: PieceSymbol } | null` and `parseUciStaticEval(line: string): string[] | null`.
  - AC: `bestmove e2e4` yields squares for `e2` and `e4`; promotion suffixes are retained; `bestmove (none)` yields `null`; `score cp` and `score mate` map to the existing evaluation tuples; when one payload contains multiple scores, the last matching score wins; unrelated lines yield `null`.
  - Test idea: Table-test normal moves, captures are not inferred by the parser, promotion, `(none)`, centipawn score, mate score, unrelated UCI lines, and a multi-score payload whose last score must win. Mutation killed: dropping promotion or selecting the first score in a multi-line payload fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T25: Add a single-owner Stockfish job coordinator
  - Files: `src/engine/stockfishJob.ts`, `src/engine/stockfishJob.test.ts`
  - Interfaces: Produces `EngineJobErrorCode = "aborted" | "timeout" | "superseded" | "worker-error"`, `class EngineJobError extends Error { readonly code: EngineJobErrorCode }`, `EngineJobRequest = { positionFen?: string; goCommand: string; timeoutMs?: number }`, `EngineJobResult = { bestMove: square[]; promotion?: PieceSymbol; staticEval: string[] }`, `EngineJobRunner.run(request: EngineJobRequest, signal: AbortSignal): Promise<EngineJobResult>`, `EngineJobRunner.dispose(): void`, and `getEngineJobRunner(worker: Worker): EngineJobRunner` backed by a `WeakMap<Worker, EngineJobRunner>`; the runner owns the private states `idle`, `searching`, `draining`, and `disposed`.
  - AC: The runner is the only code that posts a search `go` command and at most one search is active; a terminal `bestmove (none)` resolves with `bestMove: []`; `staticEval` is the last parsed `["cp", value]` or `["mate", value]` tuple, or `["cp", "0"]` when the search emitted no score; the per-job timeout defaults to 30000 ms. Starting a newer job while `searching` sends `stop`, rejects the active promise with `superseded`, retains only the newest pending request, and enters `draining`; starting another request while `draining` rejects the older pending request with `superseded` and replaces it with the newest. Entering `draining` sends `isready` immediately and requires two independent facts before starting the pending request: the superseded search's terminal `bestmove` line, including `bestmove (none)`, has been consumed, and a `readyok` for that drain cycle has been consumed. A `readyok` received while the old search is still running does not release the pending request, and a terminal `bestmove` received before `readyok` does not release it either. Only after both facts are true does the runner post the pending request's `positionFen` and `goCommand`. Abort or timeout of the active search sends `stop`, rejects with the matching typed code, and leaves the runner `draining`; abort or timeout of a pending request rejects and removes only that pending request. If the expected terminal `bestmove` does not arrive within 5000 ms, pending work rejects with `timeout` and the runner remains `draining` rather than risking attribution of a later stale move. Worker errors reject active and pending work with `worker-error`, mark the runner `disposed`, and reject any later `run` call with `worker-error`; timers and listeners are removed on every terminal outcome; `dispose` rejects active and pending work with `aborted`, sends `stop`, marks the runner `disposed`, and removes the permanent message listener so no later drain callback can start a job.
  - Test idea: Use a fake `Worker` to simulate an immediate `bestmove`, `readyok` arriving before the superseded search's terminal `bestmove`, the terminal `bestmove` arriving before `readyok`, `bestmove (none)`, a third request during draining, abort, timeout, a missing terminal marker, and worker error. Assert the replacement `go` is not posted until both the terminal `bestmove` and `readyok` have arrived, the oldest pending request rejects as `superseded`, no stale move resolves the replacement, and a disposed runner never starts pending work. Mutation killed: treating `readyok` alone as a drain barrier, posting the second `go` before the stale terminal `bestmove`, omitting `stop`, or leaving a superseded promise pending fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T26: Route Stockfish analysis through the job coordinator
  - Files: `src/engine/stockfish.ts`, `src/engine/stockfishJob.test.ts`
  - Interfaces: `analyze` keeps `(program, fen, depth, signal, time?)` and returns the existing `{ bestMove, staticEval, bestMoveCoronation? }` shape; it delegates to `getEngineJobRunner(program).run({ positionFen: fen, goCommand: time ? "go movetime " + time : "go depth " + depth }, signal)` and maps the coordinator result's `promotion` to `bestMoveCoronation`.
  - AC: Every search is bounded by the coordinator deadline; abort remains distinguishable from timeout and unexpected worker failure; the existing returned shape remains unchanged; the returned `bestMoveCoronation` equals the coordinator result's `promotion` exactly.
  - Test idea: Extend the fake-worker integration to call `analyze` and assert a coordinator timeout rejects with `EngineJobError.code === "timeout"`, not `"cancelled"`. Mutation killed: catching all coordinator errors as cancellation fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T27: Preserve typed Stockfish failures through analysis parsing
  - Files: `src/engine/stockfish.ts`, `src/engine/stockfish.test.ts`
  - Interfaces: `parseMove`, `parsePosition`, and `parsePGN` preserve every `EngineJobError` code; code `aborted` invokes the existing cancellation path, while `timeout`, `worker-error`, and `superseded` reject with the original `EngineJobError` unchanged.
  - AC: An unexpected engine failure after a search starts is not rewritten to `cancelled`; caller abort still cancels cleanly; PGN parsing rejects with the original typed error and resets progress; no `EngineJobError` code is converted to a generic cancellation error.
  - Test idea: Force the fake worker to fail after the search starts and assert `parseMove` rejects with the original error code rather than `"canceled"`; table-test `timeout`, `worker-error`, and `superseded` rejection codes. Mutation killed: restoring a catch-all conversion fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T28: Make Stockfish preparation abortable and bounded
  - Files: `src/engine/stockfish.ts`, `src/engine/stockfish.test.ts`
  - Interfaces: `prepareStockfish(stockfish, threads, hash, signal?: AbortSignal, timeoutMs = 30000)` and exported `waitTillReady(engine, signal?: AbortSignal, timeoutMs = 30000)` reject with `EngineJobError` code `aborted` or `timeout`.
  - AC: A worker that never emits `readyok` rejects after the deadline; abort rejects with `aborted`; listeners and timers are removed on every outcome; `readyok` still resolves normally; existing three-argument callers remain source-compatible until T29 supplies a signal.
  - Test idea: Fake-worker tests cover ready, abort, and never-ready timeout cases. Mutation killed: omitting the timeout or failing to clean up the listener fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T29: Expose a retryable terminal Stockfish lifecycle state
  - Files: `src/hooks/useStockfish.ts`, `src/components/game/game.tsx`, `src/hooks/useStockfish.test.ts`
  - Interfaces: `useStockfish` returns `status: "loading" | "ready" | "error"`, `workerRef`, `postMessage`, and `retry(): void`; `Game` renders an `Engine Error` panel with a `Retry engine` button when status is `error`.
  - AC: Preparation success sets `ready`; preparation rejection or worker error sets `error`; cleanup aborts preparation, clears its timer, and terminates the worker; `retry` terminates the failed worker and starts one fresh preparation attempt; a missing worker settles the page state and shows the error panel rather than leaving an unresolved promise; the hook exposes `status` so callers can enforce the T30 not-ready policy instead of starting hidden work.
  - Test idea: Fake-worker integration covers ready, rejected preparation, missing worker, error, and retry; assert the retry creates exactly one new worker and reaches `ready`. Mutation killed: treating `loading` as usable, omitting the observable status, or leaving the null-worker promise unresolved fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T30: Surface terminal engine failures in analysis flows
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: PGN, FEN, manual, and bot analysis catches `EngineJobError`; `timeout` and `worker-error` push an `Engine Error` toast with title `Engine Error` and message `The chess engine could not complete the analysis. Retry the engine and try again.` and return `pageState` to `default`; `aborted` and `superseded` retain cancellation behavior without an error toast. At the start of `handlePGN` and `handleFEN`, and before manual analysis, `Game` checks T29's engine `status`; if it is not `ready`, it pushes the same `Engine Error` title with message `The chess engine is not ready. Retry the engine, then submit the analysis again.`, sets `pageState` to `default`, returns without starting or queuing work, and leaves the variation tree unchanged; the bot effect waits for `ready` and does not use this guard.
  - AC: A post-ready engine failure never leaves the page in `loading`; a PGN or FEN submitted while the engine is loading or in error terminates visibly and creates no hidden pending job; after `Retry engine` reaches `ready`, the user resubmits and analysis starts normally; a manual move submitted while not ready leaves the active node and child count unchanged; the user sees a terminal error and can retry the engine; error text does not expose stack traces or API keys.
  - Test idea: Trigger a fake-worker failure during PGN analysis and assert the error toast, `default` page state, and settled loading indicator; submit PGN, FEN, and a manual move while status is `loading` and assert each returns to `default`, starts no analysis, and leaves the tree unchanged; then set status to `ready` and assert a normal PGN reaches `analyze`. Mutation killed: leaving `pageState === "loading"`, queuing a not-ready request, or mutating the tree before the readiness guard fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T31: Add one reusable AI request deadline
  - Files: `src/engine/aiDeadline.ts`, `src/engine/aiDeadline.test.ts`
  - Interfaces: Produces `AIRequestErrorCode = "aborted" | "timeout"`, `class AIRequestError extends Error { readonly code: AIRequestErrorCode }`, `AIRequestDeadline = { signal: AbortSignal; timedOut(): boolean; dispose(): void }`, and `createAIRequestDeadline(parentSignal: AbortSignal | undefined, timeoutMs = 30000): AIRequestDeadline`; timer expiry aborts with `new AIRequestError("timeout", "AI request timed out")` and parent abort aborts with `new AIRequestError("aborted", "AI request aborted")`.
  - AC: The deadline starts when created; its signal aborts on the timer or parent abort and `signal.reason` is the matching `AIRequestError`; an already-aborted parent produces an already-aborted signal with code `aborted`; `timedOut()` is true only for the timer; `dispose()` clears the timer and parent listener; the default timeout is 30000 ms.
  - Test idea: Use fake timers and a captured parent signal to cover timeout, parent abort, an already-aborted parent, `signal.reason`, and disposal. Mutation killed: resetting the timer for each model attempt, using an untyped abort reason, ignoring an already-aborted parent, or failing to remove the parent listener fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T32: Add cancellation and deadlines to AI model discovery
  - Files: `src/engine/models.ts`, `src/engine/models.test.ts`
  - Interfaces: `getModelCatalog(provider, apiKey, options?: { force?: boolean; signal?: AbortSignal; timeoutMs?: number })`; `resolveModelChain(provider, apiKey, preferred?, options?: { force?: boolean; signal?: AbortSignal; timeoutMs?: number })`; catalog discovery imports `AIRequestError` and `createAIRequestDeadline` from `./aiDeadline` and passes `deadline.signal` as the single fetch signal.
  - AC: `getModelCatalog` creates `createAIRequestDeadline(options?.signal, options?.timeoutMs ?? 30000)` before reading the cache and disposes that deadline on every return or rejection; an already-aborted caller rejects with `AIRequestError` code `aborted` before a cached catalog can be returned; catalog fetches receive `deadline.signal`; caller abort and deadline expiry cancel the fetch and reject with `AIRequestError` codes `aborted` and `timeout` respectively, using messages `AI model catalog request aborted` and `AI model catalog request timed out`; neither abort nor timeout may fall back to cached models; only a non-abort/non-timeout fetch failure may fall back to an existing cached catalog; `resolveModelChain` passes its options unchanged to `getModelCatalog`.
  - Test idea: Mock `fetch` to remain pending, then assert abort and timeout both reject with the expected `AIRequestError.code` and that the composed deadline signal reaches `fetch`; seed a valid cache and repeat the pending-fetch abort and timeout cases, asserting both reject rather than returning the cache; force a non-abort network failure and assert the cache is returned. Mutation killed: omitting `signal`, the timeout, the abort-before-cache check, or timeout precedence over cache fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T33: Add cancellation and one absolute deadline to AI generation
  - Files: `src/engine/aiCoach.ts`, `src/engine/aiCoach.test.ts`
  - Interfaces: `AIRequestOptions` gains `signal?: AbortSignal` and `timeoutMs?: number`; `getAIExplanations` creates one `createAIRequestDeadline(options.signal, options.timeoutMs ?? 30000)` at entry and passes `deadline.signal` to model discovery and generation; `requestGroq(apiKey: string, model: string, systemPrompt: string, userPrompt: string, jsonMode: boolean, signal?: AbortSignal): Promise<string>` and `requestGemini(apiKey: string, model: string, systemPrompt: string, userPrompt: string, jsonMode: boolean, signal?: AbortSignal): Promise<string>` pass that signal to `fetch`; model discovery is called as `resolveModelChain(provider, key, options.model, { signal: deadline.signal })`; `getAIExplanations` imports and preserves `AIRequestError` from `./aiDeadline`.
  - AC: `AIRequestOptions.timeoutMs` defaults to 30000 ms; caller abort cancels in-flight discovery/generation; one deadline created at `getAIExplanations` entry bounds the complete operation rather than restarting per model attempt and is disposed on every return or rejection; provider failures still follow the existing model-chain fallback; authentication failures still fail fast; aborted or timed-out requests do not fall through to another model; when the deadline signal aborts, `getAIExplanations` rejects with `deadline.signal.reason` when it is an `AIRequestError`, preserving code `aborted` or `timeout` and the exact messages `AI request aborted` or `AI request timed out`.
  - Test idea: Mock `fetch` and fake timers to cover success, caller abort, deadline, 401, and retryable 429; assert abort and timeout reject with the expected `AIRequestError.code` and message and that no later model is attempted. Mutation killed: ignoring the signal, converting a typed timeout into a generic provider error, retrying after abort, restarting the deadline per model attempt, or leaking the deadline timer fails a test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T34: Model AI review request ownership and terminal transitions
  - Files: `src/components/menu/analysis/summary/aiReviewController.ts`, `src/components/menu/analysis/summary/aiReviewController.test.ts`
  - Interfaces: Produces `AIReviewStatus = "idle" | "loading" | "success" | "error" | "canceled"`, `AIReviewState = { status: AIReviewStatus; error?: string }`, `AIReviewRequest = { id: number; signal: AbortSignal }`, and `createAIReviewController(notify: (state: AIReviewState) => void)` with `start(): AIReviewRequest`, `succeed(id: number): void`, `fail(id: number, error: unknown): void`, `cancel(id: number): void`, `scheduleTabSwitch(callback: () => void, delayMs: number): void`, and `dispose(): void`.
  - AC: `start` creates an internal `AbortController`, aborts and supersedes any previous request before returning a new ID and signal, and publishes `loading`; `succeed`, `fail`, and `cancel` publish exactly one terminal state and ignore calls for an inactive ID; `cancel` aborts its request; `scheduleTabSwitch` owns and clears its timer on failure, cancellation, a newer request, or disposal. `dispose` aborts the active request's internal controller, marks the controller disposed, clears the tab-switch timer, makes every later `succeed`, `fail`, or `cancel` a no-op that publishes no state, and makes a later `start` throw `Error("AI review controller is disposed")`; a timer callback after disposal does not run its callback.
  - Test idea: Use fake timers and captured signals to cover idle→loading→success, loading→error, loading→canceled, request A superseded by request B, stale A completion ignored, and disposal. After disposal, assert the captured signal is aborted, the timer callback does not run, later terminal calls publish no state, and a later `start` throws the exact disposed-controller error. Mutation killed: allowing request A to terminate request B, publishing two terminal states, or leaving the active request alive after disposal fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T35: Give AI review explicit terminal UI states and cancellation
  - Files: `src/components/menu/analysis/summary/summary.tsx`, `src/components/menu/analysis/summary/summary.test.tsx`
  - Interfaces: `Summary` consumes T34's controller; `getAIExplanations` receives the active request's exact `signal`; while loading, the UI renders both `Get AI Insights` disabled and a visible `Cancel insights` button; the inline terminal text is exactly `AI insights generated.` for success, `AI insights canceled.` for cancellation, and `AI insights failed: <message>` for failure; the success tab switch is scheduled for exactly 1500 ms.
  - AC: Failures render a visible inline error message instead of only `alert`; success renders `AI insights generated.`; cancellation renders `AI insights canceled.` and aborts the provider request; unmount disposes the controller, which aborts the active request and clears the delayed tab-switch timer; a superseded request cannot overwrite the current request's state; no provider failure text contains a stack trace or API key.
  - Test idea: Mock `getAIExplanations` with a pending promise, click Cancel, and assert the signal aborts and `AI insights canceled.` appears; separately reject the newest request and assert `AI insights failed: <message>` appears; resolve a request and assert `AI insights generated.` appears and the tab switch occurs after 1500 ms; unmount and assert the request signal is aborted. Mutation killed: omitting `signal` from the request, ignoring the request ID, or failing to abort on unmount fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase F — Trustworthy Opening Lookup

- [ ] T36: Build a collision-safe opening lookup
  - Files: `src/engine/openingLookup.ts`, `src/engine/openingLookup.test.ts`
  - Interfaces: Produces `OpeningLookup = { exact: Map<string, string>; normalized: Map<string, string | null> }`, `normalizeOpeningFen(fen: string): string | null`, `createOpeningLookup(openings: Record<string, string>): OpeningLookup`, `getOpeningName(lookup: OpeningLookup, fen: string): string | undefined`, and `createOpeningCatalogLoader(load: () => Promise<Record<string, string>>): () => Promise<OpeningLookup>`.
  - AC: Exact full-FEN lookup wins first; `normalizeOpeningFen` trims the input, requires exactly six whitespace-separated fields, requires eight `/`-separated placement ranks whose characters are limited to `prnbqkPRNBQK12345678-`, requires side-to-move `w` or `b`, requires castling to be `-` or a non-empty subset of `KQkq`, requires en-passant to be `-` or a square matching `[a-h][1-8]`, requires a non-negative integer halfmove field and a positive integer fullmove field, and returns the first four fields joined by single spaces; any rejected input returns `null`. Normalized lookup uses only that four-field key; a normalized key with multiple distinct names maps to `null` and never produces a name, while a key with one distinct name produces that name; the catalog loader calls `load` at most once, shares the same promise, and resolves to an empty lookup if loading fails.
  - Test idea: Include a fixture with two full FENs that share four fields but have different names; assert exact lookup returns each original name while normalized lookup returns `undefined`; assert one fetch call across two loader consumers; table-test malformed field counts, placement characters/rank count, side-to-move, castling, en-passant, halfmove, and fullmove values. Mutation killed: using a plain `Map<string, string>` for normalized keys, accepting a malformed FEN, or reloading the catalog fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T37: Use the collision-safe opening lookup in Stockfish analysis
  - Files: `src/engine/stockfish.ts`, `src/components/game/game.tsx`, `src/engine/stockfish.test.ts`
  - Interfaces: `parseMove` and `parsePGN` accept `openings: OpeningLookup`; `getMoveRating` calls `getOpeningName(openings, fen)`; `Game` owns an `OpeningLookup` built from the fetched catalog.
  - AC: Book classification uses exact lookup before normalized lookup; ambiguous normalized positions are not labeled; the existing `openings` JSON asset and classification behavior for unambiguous positions remain unchanged.
  - Test idea: Parse a move with a lookup containing an exact key, a unique normalized key, and an ambiguous normalized key; assert the expected name or no name. Mutation killed: normalizing before exact lookup or labeling an ambiguous key fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T38: Wait for the opening catalog before classifying a PGN
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `Game` creates one `createOpeningCatalogLoader` per mounted instance; `handlePGN` awaits its shared promise before calling `parsePGN`.
  - AC: A PGN submitted before the catalog fetch resolves is still classified with opening names; the catalog is fetched at most once per mounted game; a failed catalog fetch degrades to no opening matches and does not fail the whole PGN analysis.
  - Test idea: Use a deferred fetch and submit a PGN before it resolves; assert classification appears after resolution and the fetch count is one. Mutation killed: passing the initial empty lookup fails the classification assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase G — Pure Variation-Tree Foundation

- [ ] T39: Define the complete variation-tree data model
  - Files: `src/engine/variations.ts`, `src/engine/variations.test.ts`
  - Interfaces: Produces `VariationKind = "original" | "engine" | "user"`, `VariationNodeBase = { id: string; parentId: string | null; childIds: string[]; activeChildId: string | null; arrows: square[][] }`, `OriginalVariationNode = VariationNodeBase & { kind: "original"; moveIndex: number }`, `BranchVariationNode = VariationNodeBase & { kind: "engine" | "user"; move: move }`, `VariationNode = OriginalVariationNode | BranchVariationNode`, `VariationTree = { rootId: string; nodes: Record<string, VariationNode> }`, and `createOriginalTree(moveCount: number): VariationTree`.
  - AC: Original IDs are `original-0`, `original-1`, …; original-0 is the root with `parentId: null`; each original node stores its `moveIndex` rather than a copied move; each original parent initially points to the next original node through `activeChildId`; branch nodes store a full `move`; node arrows are stored per node; `createOriginalTree(0)` throws `Error("A variation tree requires a root position")`.
  - Test idea: Assert original IDs, parent links, active child links, empty arrows, and the empty-input error. Mutation killed: copying moves into original nodes or linking parents to the wrong child fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T40: Add immutable branch creation and idempotent engine-branch selection
  - Files: `src/engine/variations.ts`, `src/engine/variations.test.ts`
  - Interfaces: Produces `appendChild(tree, parentId, childMove, kind: "engine" | "user"): { tree: VariationTree; nodeId: string }` and `applyBestChild(tree, parentId, childMove): { tree: VariationTree; nodeId: string }`.
  - AC: Neither function mutates its input; an unknown parent throws `Error("Unknown variation node: " + parentId)`; child IDs are deterministic `${parentId}:child:${childIndex}` where `childIndex` is the zero-based count of existing children; `appendChild` adds the child to `childIds` and makes it `activeChildId`; `applyBestChild` reuses an existing engine child with the same SAN, makes that reused child `activeChildId`, and otherwise appends an engine child; the original child and all siblings remain unchanged.
  - Test idea: Apply the same best move twice and assert one engine child; append a user sibling and assert both children remain addressable; snapshot the complete input tree and assert it is unchanged; deep-compare every pre-existing engine and user sibling node, including each sibling's move, arrows, child IDs, and `activeChildId`, before and after applying the best child. Mutation killed: mutating the input tree, always creating a duplicate, or altering a sibling's move/arrows/links fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T41: Add pure active-path and navigation operations
  - Files: `src/engine/variations.ts`, `src/engine/variations.test.ts`
  - Interfaces: Produces `getActivePath(tree, activeNodeId): VariationNode[]`, `getActiveMoves(tree, activeNodeId, originalMoves: move[]): move[]`, `getNodeMove(tree, nodeId, originalMoves: move[]): move`, `stepActiveNode(tree, activeNodeId, direction: "back" | "forward"): string`, `selectVariationNode(tree, nodeId): { tree: VariationTree; nodeId: string }`, `selectPathIndex(tree, activeNodeId, index: number): { tree: VariationTree; nodeId: string }`, and `selectChild(tree, parentId, childId): { tree: VariationTree; nodeId: string }`.
  - AC: `getActivePath` returns root-to-node inclusive and throws `Error("Unknown variation node: " + id)` for an unknown ID; `getActiveMoves` resolves original nodes from current `originalMoves[moveIndex]` and branch nodes from their stored move, and throws `Error("Missing original move at index " + moveIndex)` when an original move is unavailable; `getNodeMove` throws `Error("Unknown variation node: " + nodeId)` for an unknown ID; back follows `parentId`; forward follows the current node's `activeChildId`; boundary navigation returns the current ID. `selectVariationNode` returns an immutable tree in which every ancestor on the root-to-selected path has its `activeChildId` set to the next node on that path; it does not change the selected node's own `activeChildId`. `selectPathIndex` clamps the requested index to the inclusive range 0 through active-path length minus 1 and delegates to `selectVariationNode`; `selectChild` throws `Error("Unknown variation child: " + childId)` unless `childId` is in the parent's `childIds`, then delegates to `selectVariationNode`.
  - Test idea: Build original plus engine/user branches, then test root-to-node paths, resolved moves, back/forward, clamped selection, valid sibling selection, and rejection of a non-child sibling. Select sibling B, navigate back to its parent, then navigate forward and assert B is selected again; repeat the assertion after `selectPathIndex` selects B. Mutation killed: using index parity, excluding the root, accepting a non-child sibling, or failing to update ancestor `activeChildId` links fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T42: Add pure tree synchronization, arrow, and branch-move updates
  - Files: `src/engine/variations.ts`, `src/engine/variations.test.ts`
  - Interfaces: Produces `syncOriginalTree(tree, moveCount): VariationTree`, `updateNodeArrows(tree, nodeId, arrows: square[][]): VariationTree`, and `replaceNodeMove(tree, nodeId, childMove: move): VariationTree`.
  - AC: `syncOriginalTree` extends the original chain to `moveCount` without rebuilding or removing existing branch nodes, does not change the active node, and throws `Error("Cannot shrink the original variation tree")` when `moveCount` is smaller than the original-node count; `updateNodeArrows` throws `Error("Unknown variation node: " + nodeId)` for an unknown ID and affects only the requested node; `replaceNodeMove` throws `Error("Unknown variation node: " + nodeId)` for an unknown ID and `Error("Cannot replace an original variation move")` for an original node, and otherwise replaces only the named branch node's stored move.
  - Test idea: Extend an original tree with an existing engine branch, assert the branch survives and the active node is unchanged; update sibling arrows and replace a branch move while rejecting unknown IDs, replacement of an original node, and tree shrinkage. Mutation killed: rebuilding the tree, mutating sibling arrows, or replacing an original node fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase H — Variation-Tree Wiring

- [ ] T43: Add tree state to AnalyzeContext while retaining legacy state temporarily
  - Files: `src/context/analyze.tsx`, `src/context/analyze.test.tsx`
  - Interfaces: Adds `variationTree: VariationTree`, `activeNodeId: string`, `activePath: VariationNode[]`, `activeMoves: move[]`, `selectNode(nodeId: string): void`, `selectPathIndex(index: number): void`, `resetVariationTree(moveCount: number): void`, `syncOriginalTree(moveCount: number): void`, `appendOriginalMove(childMove: move): string`, `addVariationChild(parentId: string, childMove: move, kind: "engine" | "user"): string`, `applyBestChild(parentId: string, childMove: move): string`, `replaceNodeMove(nodeId: string, childMove: move): void`, and `updateNodeArrows(nodeId: string, arrows: square[][]): void`; the provider and context default initialize `variationTree` with `createOriginalTree(1)`, `activeNodeId` with `"original-0"`, and `activePath` with that root node; legacy `customLine` and writable `moveNumber` remain until T55.
  - AC: `activePath` and `activeMoves` derive from `variationTree`, `activeNodeId`, and current `game`; `activeMoves` is `[]` while `game` is empty so the initial tree placeholder never throws; `resetVariationTree` replaces the tree and selects `original-0`; `syncOriginalTree` extends without erasing branches; tree actions use current refs so rapid calls do not overwrite one another. `appendOriginalMove` is the single owner of a bot-path append: it computes the next game array and the original tree extended to that new game length from the same current refs, updates both through React state setters in the same event so the next render observes both, selects the new original node, mirrors the legacy index, and returns the new original node ID. `addVariationChild` and `applyBestChild` compute the next ID from the current tree, update the tree, then pass the returned node ID through `selectVariationNode` so every ancestor's `activeChildId` points along the newly selected path, set `activeNodeId` to that returned ID, mirror the legacy index, and return the ID; context `selectNode` delegates to T41's `selectVariationNode`, stores the returned tree, sets `activeNodeId`, and mirrors the legacy index; `selectPathIndex` delegates to T41's clamped `selectPathIndex` operation and stores its returned tree and node ID.
  - Test idea: Exercise context transitions through original, engine, and sibling nodes; assert the derived path index always equals `activeMoves.length - 1`, a branch survives `syncOriginalTree`, and `selectPathIndex` selects the corresponding active-path node; select sibling B, navigate back to its parent, then forward and assert B is selected again; call `applyBestChild` from a non-active sibling path and assert every ancestor now points to the selected path; call `appendOriginalMove` and assert the game and tree are observed together with the new original node selected and no missing-original-move error. Mutation killed: storing `activePath` independently, rebuilding on sync, failing to persist ancestor `activeChildId` updates, or updating game and tree in separate observable renders fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T44: Reset and synchronize the original tree at explicit game boundaries
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `handlePGN` calls `resetVariationTree(1)` when a new PGN starts and `syncOriginalTree(moves.length)` only after the complete game is established; `handleFEN` calls `resetVariationTree(1)`; bot-game reset ownership belongs to T52 so the bot boundary has one reset path.
  - AC: A new game resets the tree even when it has the same move count as the prior game; partial PGN callbacks do not erase an established tree; original-node moves resolve from current `game` values without copying stale moves; game identity updates do not implicitly replace the tree.
  - Test idea: Load two same-length games and assert the second resets all branches; call the partial-move callback and assert no branch reset occurs. Mutation killed: rebuilding on every `game` identity change fails the branch-preservation assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T45: Navigate the active tree from AnalyzeContext
  - Files: `src/context/analyze.tsx`, `src/context/analyze.test.tsx`
  - Interfaces: `gameController.back`, `forward`, `first`, and `last` call T41's pure tree operations; `back` and `forward` use `stepActiveNode`, `first` selects the root with `selectVariationNode`, `last` repeatedly follows `activeChildId` from the current node until no active child remains and then selects that terminal node with `selectVariationNode`, and the others preserve the existing no-op-at-boundary behavior.
  - AC: Back follows the parent; forward follows the active child; first returns to the root; last returns to the end of the currently selected continuation, so `last` from the root follows the root's active child chain rather than treating the one-node root path as the end; navigating never clears or rebuilds the tree; the legacy `moveNumber` mirrors the selected path index until T55; after selecting sibling B, navigating back to its parent and then forward selects B.
  - Test idea: Navigate from the root into an engine child, select a sibling, back, forward, first, and last; assert IDs and legacy index after each operation, including that forward returns the previously selected sibling and that `last` from the root reaches the terminal node of the root's selected continuation. Mutation killed: clearing the tree on back, using index parity, treating the root path as the continuation end, or losing the selected sibling's active-child link fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T46: Drive the board, clock, captured pieces, and result from the active path
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `Game` consumes `activePath` and `activeMoves`; the active node's move supplies board FEN, evaluation, best-move arrow, captured pieces, clock side, and terminal result; the next move is resolved through the active node's `activeChildId`.
  - AC: The board FEN, evaluation, best-move arrow, captured pieces, clock side, and terminal result all come from the selected active path; the original result is used only at the original game's terminal node, while a branch terminal result is derived from the branch FEN with `Chess`; stepping back or forward restores the corresponding branch position; no code path in `Game` reads `CustomLine` for board state.
  - Test idea: Navigate from the original path into an engine child and back, asserting board position, evaluation, captured state, and terminal state at each node. Mutation killed: reading the original `game` array after a branch is selected fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T47: Store board arrows on variation nodes
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `pushArrow` and `cleanCurrentArrows` call `updateNodeArrows(activeNodeId, arrows)`; the Board receives the active node's arrows.
  - AC: Arrow annotations are per node; changing the active node shows that node's arrows and preserves sibling arrows; clearing arrows affects only the active node; the legacy global `arrows` state is no longer the source of truth.
  - Test idea: Add an arrow on one node, select a sibling, add another arrow, and return; assert both nodes retain only their own arrows. Mutation killed: storing arrows in a global map keyed only by move number fails the sibling assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T48: Drive the move list from active-path nodes
  - Files: `src/components/menu/analysis/moves/moves.tsx`, `src/components/menu/menu.tsx`, `src/components/menu/analysis/moves/moves.test.tsx`
  - Interfaces: `Moves` receives `activePath`, `activeMoves`, `activeNodeId`, and `selectNode` and no longer accepts writable `moveNumber`/`setMoveNumber` props or reconstructs a move array; each displayed move retains the node ID that produced it; the embedded `GameChart` receives `activeMoves`, the selected active-path index, and `selectPathIndex`; `Menu` passes context tree state rather than `customLine` and `returnedToNormalGame`.
  - AC: Clicking a move selects the corresponding active-path node; the selected index derives from `activePath` and `activeNodeId`; the move list no longer reconstructs `[game[0], ...customLine.moves]`; navigation after a branch does not silently rejoin the original continuation; displayed SAN values match the active path.
  - Test idea: Integration-test selection in an engine branch and assert the selected node ID and path index stay synchronized. Mutation killed: restoring the custom-array reconstruction fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T49: Drive the evaluation graph from the supplied active path
  - Files: `src/components/menu/analysis/gameChart.tsx`, `src/components/menu/analysis/gameChart.test.tsx`
  - Interfaces: `GameChart` retains its prop shape `{ moves: move[]; container: HTMLElement; moveNumber: number; setMoveNumber: (moveNumber: number) => void; setAnimation: (animation: boolean) => void; setForward: (forward: boolean) => void }`; callers supply `activeMoves`, the selected active-path index, and `selectPathIndex` through those existing props.
  - AC: The graph plots exactly the supplied move path, including an engine branch; click calls `setMoveNumber` with the clicked active-path index; hover does not navigate; the component does not read `CustomLine` or the original game array.
  - Test idea: Render the chart with an engine-branch move array and selected index, then assert the plotted point count and selected index follow that branch; assert hover alone leaves `setMoveNumber` uncalled. Mutation killed: selecting on hover, plotting a different array, or retaining a `CustomLine` dependency fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T50: Drive the summary graph and review data from the active path
  - Files: `src/components/menu/analysis/summary/summary.tsx`, `src/components/menu/menu.tsx`, `src/components/menu/analysis/summary/summary.test.tsx`
  - Interfaces: `Summary` receives `activePath`, `activeMoves`, and `activeNodeId` for its chart and AI-review context and no longer accepts writable `moveNumber`/`setMoveNumber` props, while retaining the original game array for whole-game accuracy and rating counts; its embedded `GameChart` receives `activeMoves`, the selected active-path index, and `selectPathIndex`. The AI request set is every non-root active-path node whose resolved `moveRating` is one of `brilliant`, `great`, `blunder`, `mistake`, `miss`, or `inaccuracy`; each `AIExplanationRequest` uses the active-path index, the node's SAN and rating, `previousStaticEvals[1]` as evaluation before, `previousStaticEvals[0]` as evaluation after, the parent node's `bestMoveSan`, the node's FEN, `User`/`Opponent` derived from the mover and selected perspective, and the node's captured-piece name. The response is mapped back through the captured active path: an original node writes `aiComment` at its `moveIndex` in the original `game`, while a branch node calls `replaceNodeMove(nodeId, { ...storedMove, aiComment })`.
  - AC: The summary graph and move-list graph use the same active path; after `Summary` no longer needs the legacy tuple, `Menu` no longer destructures the writable context `moveNumber`; AI Insights reviews exactly the significant moves on the currently active path and cannot overwrite an original-game move with an explanation for a branch node; whole-game accuracy and rating counts remain based on the original game; no branch selection changes the original summary metrics.
  - Test idea: Select an engine branch and assert the chart follows it while the accuracy values remain those of the original game; mock an AI response for a branch node and assert the explanation is written to that branch node's stored move while the original sibling's `aiComment` remains unchanged; assert `Menu` no longer reads the legacy writable `moveNumber` tuple. Mutation killed: using the branch for whole-game accuracy, writing a branch explanation into the original game, or retaining the legacy tuple fails the assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T51: Remove the legacy move-number dependency from GameButtons
  - Files: `src/components/menu/analysis/gameButtons.tsx`, `src/components/menu/analysis/gameButtons.test.tsx`
  - Interfaces: `GameButtons` uses only `gameController`, `playing`, and `pageState`; it no longer reads or mirrors context `moveNumber`.
  - AC: Navigation buttons keep their accessible names and enabled/disabled behavior; the component has no `moveNumber` dependency; the T16 semantic-button contract remains unchanged.
  - Test idea: Render with a context whose legacy `moveNumber` changes and assert no control behavior or rendered output changes. Mutation killed: retaining the legacy dependency fails the source-contract assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T52: Reset the tree when a bot game starts
  - Files: `src/components/menu/play/playBots.tsx`, `src/components/menu/play/playBots.test.tsx`
  - Interfaces: `selectBot` calls `resetVariationTree(1)` instead of setting the legacy `moveNumber` tuple directly; T43's reset selects `original-0` and mirrors legacy index 0 during migration.
  - AC: A new bot game starts from the original root with no branches or arrows from the prior game; the root FEN and player selection remain unchanged.
  - Test idea: Start a bot after creating a branch and assert the active node is `original-0` and the new tree contains only the original root. Mutation killed: omitting the reset fails the stale-branch assertion.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T53: Classify a successful manual continuation as a user branch
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: In normal analysis, `analyzeMove` constructs the provisional legal move, awaits `parseMove`, and only after successful analysis calls `addVariationChild(activeNodeId, analyzedMove, "user")`; the context action selects the returned user node.
  - AC: A successful manual continuation is an immutable user child of the current active node and contains the analyzed move, evaluation, and recommendation; the original path is unchanged; no provisional child exists while analysis is pending; failed manual analysis adds no child, leaves the active node and child count unchanged, and surfaces the terminal error from T30.
  - Test idea: Make a manual move from an original node, hold the analysis promise pending and assert no user child exists yet, resolve it and assert one analyzed user child is selected while the original child remains unchanged; reject it and assert the child count and active node are unchanged. Mutation killed: creating a provisional child before analysis, writing the manual move into the original `game` array, or retaining a failed child fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T54: Append bot moves to the game and original tree together
  - Files: `src/context/analyze.tsx`, `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `Game` handles a successful `playBots` analysis by calling T43's `appendOriginalMove(analyzedMove)`; no bot path calls `addVariationChild`, `syncOriginalTree`, or a separate game setter directly.
  - AC: A bot move extends the original game by exactly one analyzed move, extends the original tree to the same new length, selects the new original node, and renders that node's move without `Missing original move at index ...`; bot games remain linear original paths with no user or engine branch; the game and tree are observed together in the next render.
  - Test idea: Start from a one-node bot tree, append one analyzed bot move, and assert the game has two entries, the tree has `original-0` and `original-1`, `original-1` is selected, and `activeMoves` resolves both entries without throwing. Mutation killed: updating only the game, updating only the tree, selecting before the game contains the move, or creating a branch in bot mode fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T55: Remove CustomLine and writable move-number state
  - Files: `src/context/analyze.tsx`, `src/context/analyze.test.tsx`, `src/components/game/game.tsx`
  - Interfaces: `AnalyzeContext` exposes derived `moveNumber: number` (`activeMoves.length === 0 ? 0 : activeMoves.length - 1`) instead of `[number, Dispatch<SetStateAction<number>>]`; `CustomLine`, `customLine`, and `returnedToNormalGame` are removed; `Game` exports no `getMoves` or `AllGameArrows` compatibility surface.
  - AC: No source file contains `CustomLine`, `customLine`, or `returnedToNormalGame`; no consumer can write `moveNumber` independently of the active path; original and branch moves remain navigable after removal; the context default remains type-correct before a game loads.
  - Test idea: Render the provider, navigate to an engine child, and assert `moveNumber` equals `activeMoves.length - 1`; run a source search that finds no legacy identifiers. Mutation killed: retaining a writable move-number tuple or a legacy identifier fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase I — Accessible `Apply best`

- [ ] T56: Retain the promotion piece for engine recommendations
  - Files: `src/engine/stockfish.ts`, `src/engine/stockfish.test.ts`
  - Interfaces: `move` gains `bestMoveCoronation?: PieceSymbol`; parsed positions and moves retain the existing recommendation promotion.
  - AC: A promoted engine recommendation stores its promotion piece; non-promoted recommendations store `undefined`; existing `bestMove` and `bestMoveSan` values remain unchanged.
  - Test idea: Parse `bestmove e7e8q` and assert the stored recommendation retains `q`. Mutation killed: dropping the fifth UCI character fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T57: Build a complete engine child move from a parent recommendation
  - Files: `src/engine/variations.ts`, `src/engine/variations.test.ts`
  - Interfaces: Produces `createEngineChildMove(parent: move): move | null`; it uses `parent.bestMove`, `parent.bestMoveSan`, `parent.bestMoveCoronation`, and `parent.fen` to produce a legal child move with the resulting FEN, movement, SAN, side-to-move color, capture, and castle data.
  - AC: A valid recommendation produces the position after the recommended move; an illegal recommendation, missing squares, or missing SAN returns `null` without throwing; the parent's move is not mutated; promotion is preserved.
  - Test idea: Build a parent with a normal recommendation and one with `bestMoveCoronation: "q"`; assert the child FEN, SAN, and promotion. Mutation killed: branching from the already-played child or dropping promotion fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T58: Add a target-specific Apply-best request contract
  - Files: `src/context/analyze.tsx`, `src/context/analyze.test.tsx`
  - Interfaces: Adds `ApplyBestRequest = { id: number; reviewedNodeId: string }`, `applyBestRequest: ApplyBestRequest | null`, `requestApplyBest(reviewedNodeId: string): void`, and `clearApplyBestRequest(): void`.
  - AC: Each request has a unique increasing ID and the exact reviewed node ID; the initial value is `null`; requesting does not itself mutate the tree; clearing prevents reprocessing the same request; a newer request supersedes an older one without changing the older target.
  - Test idea: Request branches for two different node IDs and assert both IDs and targets are preserved in sequence. Mutation killed: using a counter without a target or applying the request in the context fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T59: Add an accessible Apply-best action to each recommendation
  - Files: `src/components/menu/analysis/moves/moves.tsx`, `src/components/menu/analysis/moves/moves.test.tsx`
  - Interfaces: For each active-path move after the root, the previous node's recommendation renders a real `<button type="button">Apply best</button>` whose `aria-label` is `Apply ${bestMoveSan}`; activation calls `requestApplyBest(reviewedNodeId)` with that move's node ID.
  - AC: The button is absent when no recommendation exists, disabled while analysis is active, disabled when the recommendation equals the reviewed move's SAN, and labelled with the recommended SAN; the arrow and “X is best” annotation remain informational; the request preserves the reviewed node rather than whichever node is active later.
  - Test idea: Render recommendation states and assert the button exists, has `aria-label="Apply <recommended SAN>"`, is disabled in the specified states, and requests the reviewed node ID. Mutation killed: rendering a non-button `div`, omitting `disabled`, comparing against the wrong move, or sending no node ID fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T60: Apply the engine recommendation as a sibling branch
  - Files: `src/components/game/game.tsx`, `src/components/game/game.test.tsx`
  - Interfaces: `Game` observes `applyBestRequest.id`; for a request, it resolves the reviewed node's parent, resolves that parent's move with `getNodeMove`, builds the child with `createEngineChildMove`, calls `applyBestChild(parentId, childMove)`, and clears the request; T43's `applyBestChild` selects the returned node.
  - AC: The branch is created from the position before the reviewed move; the recommendation's SAN, squares, and promotion are applied; an existing engine child with the same SAN is selected without duplication; the initial `null` request causes no branch. A removed or parentless reviewed node produces `Engine Error` with message `The reviewed move is no longer available and could not be applied.` and no mutation. A `null` result from `createEngineChildMove` produces `Engine Error` with message `The recommended move is invalid and could not be applied.` and no mutation. Every terminal path clears only the request with the same ID that was processed, so a newer request is not cleared. After success, the original node and every sibling node remain deep-equal to its pre-application snapshot, including moves, arrows, child IDs, and `activeChildId` values other than the parent link intentionally changed to select the applied child.
  - Test idea: Provider integration test selects a mistake, activates `Apply best`, and asserts the board shows the recommended position, the reviewed original sibling still exists, and applying the same recommendation again creates no duplicate; snapshot every pre-existing engine and user sibling and deep-compare their complete nodes after the operation; repeat with an illegal recommendation and with a removed reviewed node, asserting the exact error message, unchanged active node/tree, and cleared request. Mutation killed: branching from the already-played node, mutating a sibling's move/arrows/links, silently ignoring an invalid recommendation, or clearing a newer request fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase J — Truthful Public Copy

- [ ] T61: Correct analyzer capability and privacy claims
  - Files: `src/app/analyze/page.tsx`, `src/content/analyzeCopy.test.ts`
  - Interfaces: Replaces the heading `Evaluation Bar, Accuracy Scores, and Alternative Lines` with `Evaluation Bar, Accuracy Scores, and Engine Recommendations`; replaces the six FAQ answers and affected marketing paragraphs with these exact answers: "ChessClear runs Stockfish 18 locally in your browser as WebAssembly. It evaluates each position, reduces the requested depth in some low-material positions, classifies the reviewed move, and shows one engine recommendation. Core analysis runs on your device."; "You can enter a Chess.com or Lichess username or paste a PGN. ChessClear requests public game data directly from the platform you select and loads it in your browser."; "Annotations describe how a reviewed move compares with the engine recommendation: Book, Brilliant, Great, Best, Excellent, Good, Inaccuracy, Miss, Mistake, or Blunder. Forced positions are labeled separately."; "Accuracy is a categorical average for rated moves: Book, Brilliant, Great, and Best count as 100; Excellent 90; Good 70; Inaccuracy and Miss 30; Mistake 20; and Blunder 0. It is not comparable to Chess.com's calibrated accuracy score."; "The analyzer shows one engine recommendation for a selected position. You can apply that recommendation as a separate branch and continue manually from it; ChessClear does not currently rank multiple alternatives or display a full predicted continuation."; "Core engine analysis runs in your browser, and ChessClear does not store your game history. Imports are fetched directly from Chess.com or Lichess. If you choose AI Insights, a list of significant move contexts from the currently reviewed path is sent to your configured Groq or Google Gemini provider."
  - AC: Remove the fixed-depth, top-alternatives, every-move-is-best, full-variation, never-shared, and never-transmitted claims; use these exact body sentences: "ChessClear's game analysis tool runs Stockfish 18 locally in your browser. It evaluates each position, classifies reviewed moves with categorical annotations, and shows one engine recommendation for a selected position."; "Move annotations use the scale Book, Brilliant, Great, Best, Excellent, Good, Inaccuracy, Miss, Mistake, and Blunder; forced positions are labeled separately."; "You can enter a Chess.com or Lichess username or paste a PGN. Your browser requests public game data directly from the selected platform."; "The evaluation bar shows how advantage changed after each move. Accuracy is a categorical average for rated moves and is not comparable to Chess.com's calibrated score. Apply best creates a separate branch from the selected position; ranked alternatives and full predicted continuations are not currently available."; and the exact core-analysis/privacy sentence from the Interfaces block, including the plural list of significant move contexts.
  - Test idea: Source-contract test rejects each obsolete absolute phrase, requires each exact replacement sentence, requires the exact new heading, and rejects the old `Alternative Lines` heading. Mutation killed: restoring any obsolete phrase or the old heading fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T62: Correct homepage capability and privacy claims
  - Files: `src/app/page.tsx`, `src/content/homeCopy.test.ts`
  - Interfaces: Replaces the Analyze feature description with "Review local Stockfish analysis, move classifications, and one best-move alternative."; replaces the analysis FAQ with "Stockfish runs locally in your browser and classifies reviewed moves. The analyzer shows one engine recommendation and local annotations; it does not provide ranked alternatives or a full predicted continuation."; replaces the no-account FAQ with "No account is required. Core analysis runs in your browser, your settings are stored locally, and direct imports and optional AI Insights contact the selected external service."; replaces the import body paragraph with "Import games by entering a Chess.com or Lichess username or by pasting a PGN. Your browser requests public game data directly from the selected platform. You can review local classifications and one engine recommendation per selected position."
  - AC: Remove "works entirely in your browser", "nothing is stored on external servers", and the alternative-lines claim without qualification; use this exact privacy-bullet sentence: "Core analysis runs in your browser, your settings are stored locally, and direct imports and optional AI Insights contact the selected external service."; do not describe alternative lines elsewhere on the page.
  - Test idea: Source-contract test rejects the obsolete absolute phrases and requires the exact qualified local/external-service distinction. Mutation killed: restoring an absolute privacy claim fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T63: Correct About-page analysis, tracking, and privacy claims
  - Files: `src/app/about/page.tsx`, `src/content/aboutCopy.test.ts`
  - Interfaces: Replaces the Game Analysis, No Account Required, and Privacy-First entries with these exact values: "Analyze games with local move classifications, annotations, and one engine recommendation per selected position."; "No sign-up, no email. Aggregate site analytics are used when enabled."; "Core analysis and settings stay in your browser; direct imports and optional AI Insights contact the selected external service, and ChessClear does not store your game history."
  - AC: Remove "Every move is classified and explained", "no tracking", and "Your data stays in your browser" without qualification; retain the existing links, headings, and unrelated About-page copy unchanged.
  - Test idea: Source-contract test rejects the three obsolete claims and requires the exact qualified statements. Mutation killed: restoring any absolute claim fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

- [ ] T64: Disclose AI-provider data transfer and correct import/storage wording
  - Files: `src/app/privacy-policy/page.tsx`, `src/content/privacyCopy.test.ts`
  - Interfaces: Updates the policy date to December 6, 2026 and adds an `AI Insights` section using the exact field list and provider wording below.
  - AC: Use these exact paragraphs: "When you select Get AI Insights and provide your own Groq or Google Gemini API key, ChessClear sends a list of significant move contexts from the currently reviewed path to the provider you choose. Each entry contains move index, SAN, rating, evaluation before and after the move, optional best move, FEN, optional player perspective, and optional captured piece. The request is used to generate the requested explanations."; "Your API key is stored in your browser's local storage and is sent to the selected provider for authentication."; "Provider retention is governed by the selected provider's privacy and retention policies, and ChessClear does not control provider retention."; "When you import games from Chess.com or Lichess, your browser sends the username and API requests directly to that platform. ChessClear does not proxy or store your imported username or game history on its servers."; "Your settings and preferences are saved in your browser's local storage. If you enter an AI provider API key, it is also stored locally and is sent to that provider when you request AI Insights."; remove any statement that all local settings never leave the device without qualification.
  - Test idea: Source-contract test requires the plural list of significant move contexts, each transmitted field, both provider names, the retention caveat, the local-key wording, the corrected direct-import wording, and the date; it rejects claims that settings never leave the device without qualification. Mutation killed: omitting any field or provider, or reducing the disclosure to one selected move, fails the test.
  - Done when: the standard gate is green: `npm test`, `npm run lint`, and `npm run typecheck` all exit 0.

---

## Phase Checkpoints

- [ ] Checkpoint A — Foundation: T1–T5
  - [ ] `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` are green.
  - [ ] A hostile PGN name is rendered as text, not markup.

- [ ] Checkpoint B — Trustworthy baseline: T6–T38
  - [ ] No `NaN` accuracy, no visible misleading Game Rating, no globally hijacked `Tab`/Space.
  - [ ] Stockfish and AI requests have cancellation, deadlines, and terminal outcomes.
  - [ ] The opening catalog is awaited and ambiguous normalized names are not guessed.
  - [ ] `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` are green.

- [ ] Checkpoint C — Learning-loop Slice 1: T39–T60
  - [ ] Original, engine, and user branches are addressable; manual continuations are user branches.
  - [ ] `Apply best` creates an engine child from the parent position and preserves original/sibling branches.
  - [ ] Keyboard verification: reach and activate First, Previous, Play/Pause, Next, Last, and Apply best with Tab/Enter/Space; arrow shortcuts do not act outside the game region.
  - [ ] Chrome DevTools verification with no new npm dependency: tab to a control that uses `outline-none` and confirm its computed `:focus-visible` outline is the 2 px accent outline with 2 px offset; emulate `prefers-reduced-motion: reduce` and confirm the computed animation/transition durations collapse and CSS smooth scrolling is disabled.
  - [ ] `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` are green.

- [ ] Checkpoint D — Public truth: T61–T64
  - [ ] Analyzer, homepage, About, and privacy copy match the implemented behavior.
  - [ ] `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` are green.
  - [ ] Human product owner signs off on the public wording before merge.

## Deferred Work

- Slice 2 — Single-PV parsing and `Show line`.
- Slice 3 — Retry state machine.
- Slice 4 — Key-moment navigation.
- Slice 5 — Coach context.
- Slice 6 — MultiPV alternatives.
- P2 — Loss-based accuracy, recalibrated classifications, per-player phases, and a defensible performance model.
- P3 — Opening/ECO panel, annotated recap export, saved studies, corrected-line bot play, and optional cloud analysis.
- P4 — Server-owned AI with authentication, quotas, rate limits, request limits, upstream deadlines, redaction, retention disclosure, and exhausted-quota handling.
- CI configuration and browser-runner expansion — separate infrastructure plan after the unit/component harness is stable.

Each deferred item requires its own approved plan before implementation.
