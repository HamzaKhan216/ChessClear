# Plan: Unified Button Component for All Themes

## Status: COMPLETE

## What was done

1. **Created `src/components/ui/Button.tsx`** — a shared, reusable Button component with:
   - **Variants**: `primary`, `secondary`, `danger`, `outline`, `ghost`, `text`, `link`
   - **Sizes**: `sm`, `md`, `lg`, `xl`
   - **Features**: loading spinner, left/right icons, `asChild` (for wrapping `<Link>`), disabled state
   - All styling flows through theme-derived CSS variables, so every variant adapts automatically to any theme

2. **Added new button variant CSS** in `src/app/globals.css`:
   - `.btn-outline` — transparent fill with accent border
   - `.btn-ghost` — transparent fill, no border, subtle hover
   - `.btn-text` — text-only, minimal emphasis
   - `.btn-link` — inline link-style emphasis
   - These join the existing `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-gradient-base`

3. **Updated existing buttons** to use the shared `Button` component:
   - `src/app/page.tsx` — home page CTAs (Start Analyzing, Solve Puzzles)
   - `src/app/error.tsx` — Try Again / Go Home
   - `src/app/not-found.tsx` — Go Home / Analyze a Game
   - `src/components/menu/analysis/analysisActions.tsx` — Best move / Continue
   - `src/components/game/game.tsx` — Retry engine

## Theme support (preset + custom)

Buttons already supported all themes through CSS variables derived by `deriveThemeVars()` in `src/lib/themes.ts` and applied to `<html>` by `src/components/bg/BgEffectWrapper.tsx`. Variables used by buttons (`--accent`, `--accent-hover`, `--text-on-accent`, `--surface-*`, `--border`, `--borderHighlighted`, `--foregroundGrey`, `--foreground`, `--gradient-accent-*`) are all generated from each theme's colors — including custom themes created in Settings. No changes to `deriveThemeVars` were needed.

## Verification

- `npx tsc --noEmit` — passes (exit 0)
- `npx next lint` — no warnings or errors
