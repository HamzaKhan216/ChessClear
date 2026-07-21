// Central theme registry, color utilities, custom theme management

export type BgEffect = 'none' | 'dots' | 'constellations' | 'embers' | 'sparkles' | 'synapse' | 'rain' | 'perlin-flow' | 'petals'

export type HarmonyType = 'complementary' | 'analogous' | 'triadic' | 'monochromatic'

export interface ThemeColors {
  bg: string
  fg: string
  panel: string
  border: string
  accent: string
}

export interface ThemePreset {
  id: string
  label: string
  colors: ThemeColors
  defaultEffect?: BgEffect
  effectColor?: string
  effectIntensity?: number
  textOnAccent?: string
}

export interface CustomTheme {
  name: string
  colors: ThemeColors
  bgPattern?: BgEffect
  bgEffectColor?: string
  bgEffectIntensity?: number
  bgEffectSize?: number
}

const LS_THEME_KEY = 'chessclear-theme-id'
const LS_CUSTOM_THEMES_KEY = 'chessclear-custom-themes'
const MAX_CUSTOM_THEMES = 8

export const THEMES: ThemePreset[] = [
  {
    id: 'knight', label: "Knight's Court",
    colors: { bg: '#0D1117', fg: '#F0F6FC', panel: '#161B22', border: '#21262D', accent: '#D4A843' },
    defaultEffect: 'constellations', effectColor: '#D4A843', effectIntensity: 0.6, textOnAccent: '#F0F6FC',
  },
  { id: 'dark', label: 'Odysseus', colors: { bg: '#282c34', fg: '#9cdef2', panel: '#111111', border: '#355a66', accent: '#e06c75' } },
  { id: 'midnight', label: 'Midnight', colors: { bg: '#0d1117', fg: '#c9d1d9', panel: '#161b22', border: '#30363d', accent: '#f85149' }, defaultEffect: 'rain', effectColor: '#ffffff', effectIntensity: 0.5 },
  { id: 'light', label: 'Light', colors: { bg: '#f0ebe3', fg: '#5a5248', panel: '#faf6f0', border: '#d4cdc2', accent: '#c47d5a' }, defaultEffect: 'dots', effectColor: '#D4A843' },
  { id: 'paper', label: 'Paper', colors: { bg: '#faf8f5', fg: '#3b3836', panel: '#ffffff', border: '#d5d0c8', accent: '#c5ac4a' }, defaultEffect: 'dots' },
  { id: 'cyberpunk', label: 'Cyberpunk', colors: { bg: '#0a0a0f', fg: '#0ff0fc', panel: '#12101a', border: '#9b30ff', accent: '#e040fb' }, defaultEffect: 'synapse' },
  { id: 'retrowave', label: 'Retrowave', colors: { bg: '#1a1a2e', fg: '#e94560', panel: '#16213e', border: '#533483', accent: '#e94560' }, defaultEffect: 'embers', effectColor: '#f85149' },
  { id: 'forest', label: 'Forest', colors: { bg: '#1b2a1b', fg: '#a8d5a2', panel: '#142414', border: '#3d6b3d', accent: '#7cb871' }, defaultEffect: 'petals', effectColor: '#50fa7b' },
  { id: 'ocean', label: 'Ocean', colors: { bg: '#0b1a2c', fg: '#64d2ff', panel: '#091422', border: '#1e5074', accent: '#4facfe' }, defaultEffect: 'constellations', effectColor: '#64d2ff' },
  { id: 'ume', label: 'Ume', colors: { bg: '#2b1b2e', fg: '#f5c2e7', panel: '#1e1420', border: '#6c4675', accent: '#f5a0c0' }, defaultEffect: 'petals', effectColor: '#f5a0c0' },
  { id: 'copper', label: 'Copper', colors: { bg: '#1c1410', fg: '#e8c39e', panel: '#140f0a', border: '#7a5533', accent: '#d4764e' } },
  { id: 'terminal', label: 'Terminal', colors: { bg: '#000000', fg: '#00ff41', panel: '#0a0a0a', border: '#003b00', accent: '#00ff41' }, defaultEffect: 'perlin-flow', effectIntensity: 0.8, effectColor: '#50fa7b' },
  { id: 'organs', label: 'Organs', colors: { bg: '#0a0406', fg: '#efe1c8', panel: '#15080a', border: '#3a1519', accent: '#c83240' }, defaultEffect: 'rain', effectColor: '#f85149', effectIntensity: 0.65 },
  { id: 'lavender', label: 'Lavender', colors: { bg: '#f3eef8', fg: '#3d3551', panel: '#faf7ff', border: '#cec3de', accent: '#9b6dcc' } },
  { id: 'gpt', label: 'GPT', colors: { bg: '#212121', fg: '#ececec', panel: '#171717', border: '#424242', accent: '#949494' } },
  { id: 'claude', label: 'Claude', colors: { bg: '#262624', fg: '#f5f4f0', panel: '#30302e', border: '#4a4a47', accent: '#c6613f' } },
  { id: 'cute', label: 'Cute', colors: { bg: '#fff0f5', fg: '#d4608a', panel: '#fff8fa', border: '#f0c0d0', accent: '#ff6b9d' }, defaultEffect: 'sparkles', effectColor: '#ff8cb8' },
  { id: 'chesscom', label: 'Chess.com', colors: { bg: '#ffffff', fg: '#2e2c29', panel: '#f7f5f0', border: '#e6e1d8', accent: '#6cb64c' }, textOnAccent: '#ffffff' },
  { id: 'chesscom-dark', label: 'Chess.com Dark', colors: { bg: '#312e2b', fg: '#f0ece8', panel: '#2b2926', border: '#403c38', accent: '#6cb64c' }, textOnAccent: '#ffffff' },
]

// ── Color utilities ──

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').padEnd(6, '0')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b]
    .map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'))
    .join('')
}

function hexToHSL(hex: string): [number, number, number] {
  const [rr, gg, bb] = hexToRgb(hex).map(v => v / 255)
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let hh = 0
  if (max === rr) hh = (gg - bb) / d + (gg < bb ? 6 : 0)
  else if (max === gg) hh = (bb - rr) / d + 2
  else hh = (rr - gg) / d + 4
  return [hh * 60, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) { r = c; g = x }
  else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x }
  else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c }
  else { r = c; b = x }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}

function lighten(hex: string, amount: number): string {
  const [h, s, l] = hexToHSL(hex)
  return hslToHex(h, s, Math.min(100, l + amount))
}

function darken(hex: string, amount: number): string {
  const [h, s, l] = hexToHSL(hex)
  return hslToHex(h, s, Math.max(0, l - amount))
}

function shiftHue(hex: string, degrees: number): string {
  const [h, s, l] = hexToHSL(hex)
  return hslToHex((h + degrees + 360) % 360, s, l)
}

export interface AccentGradientStops {
  from: string
  light: string
  dark: string
  to: string
}

export function generateAccentGradient(accentHex: string): AccentGradientStops {
  return {
    from: accentHex,
    light: lighten(accentHex, 12),
    dark: shiftHue(darken(accentHex, 22), -8),
    to: accentHex,
  }
}

export function isColorDark(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) < 128
}

// ── WCAG perceptual luminance & contrast (sRGB → linear, then weighted) ──

function srgbToLinear(v: number): number {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1)
  const l2 = relativeLuminance(hex2)
  const [light, dark] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (light + 0.05) / (dark + 0.05)
}

const LIGHT_TEXT = '#F0F6FC'
const DARK_TEXT = '#0D1117'

// Pick the text color (light or dark) that has the highest contrast against
// the given background. Uses WCAG relative luminance so vivid hues (pure
// green, cyan, hot pink) are judged by perceived brightness, not channel sum.
export function pickReadableText(bgHex: string): string {
  return contrastRatio(bgHex, LIGHT_TEXT) >= contrastRatio(bgHex, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT
}

function blendColors(hex1: string, hex2: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(hex1)
  const [r2, g2, b2] = hexToRgb(hex2)
  return rgbToHex(r1 * (1 - ratio) + r2 * ratio, g1 * (1 - ratio) + g2 * ratio, b1 * (1 - ratio) + b2 * ratio)
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r},${g},${b},${alpha})`
}

// ── CSS variable derivation ──

export function deriveThemeVars(colors: ThemeColors, textOnAccent?: string): Record<string, string> {
  const { bg, fg, panel, border, accent } = colors
  const dark = isColorDark(bg)
  const [ph, ps, pl] = hexToHSL(panel)

  const s2 = dark ? Math.min(100, pl + 5) : Math.max(0, pl - 5)
  const s3 = dark ? Math.min(100, pl + 10) : Math.max(0, pl - 10)
  const s4 = dark ? Math.min(100, pl + 15) : Math.max(0, pl - 15)

  const accentHover = lighten(accent, 12)
  // Pick text color based on whichever accent state (base or hover) has the
  // weaker contrast — that guarantees readability in both resting and hover.
  const baseC = contrastRatio(accent, DARK_TEXT)
  const hoverC = contrastRatio(accentHover, DARK_TEXT)
  const useDarkText = Math.min(baseC, hoverC) >= 4.5
  const derivedTextOnAccent = useDarkText ? DARK_TEXT : LIGHT_TEXT

  const gradient = generateAccentGradient(accent)

  // For light backgrounds, muted text should be a neutral dark gray, not a
  // blend of the (possibly colorful) fg with bg, which can wash out.
  const mutedOnLight = '#6b7280'
  const secondaryOnLight = '#4b5563'
  const mutedText = dark ? blendColors(fg, bg, 0.72) : mutedOnLight
  const secondaryText = dark ? blendColors(fg, bg, 0.45) : secondaryOnLight

  return {
    '--bg': bg,
    '--surface-0': bg,
    '--surface-1': panel,
    '--surface-2': hslToHex(ph, ps, s2),
    '--surface-3': hslToHex(ph, ps, s3),
    '--surface-4': hslToHex(ph, ps, s4),
    '--text-primary': fg,
    '--text-secondary': secondaryText,
    '--text-muted': mutedText,
    '--text-accent': accent,
    '--accent': accent,
    '--accent-hover': accentHover,
    '--accent-muted': darken(accent, 15),
    '--accent-glow': hexToRgba(accent, 0.18),
    '--accent-faint': hexToRgba(accent, 0.06),
    '--accent-faint-strong': hexToRgba(accent, 0.12),
    '--gradient-accent-from': gradient.from,
    '--gradient-accent-light': gradient.light,
    '--gradient-accent-dark': gradient.dark,
    '--gradient-accent-to': gradient.to,
    '--text-on-accent': textOnAccent || derivedTextOnAccent,
    '--border': border,
    '--border-subtle': dark ? darken(border, 4) : lighten(border, 4),

    '--background': bg,
    '--foreground': fg,
    '--foregroundHighlighted': accent,
    '--foregroundGrey': secondaryText,
    '--foregroundBlack': mutedText,
    '--foregroundBlackDark': hslToHex(ph, ps, s2),
    '--placeholder': mutedText,
    '--backgroundBox': panel,
    '--backgroundBoxDarker': bg,
    '--backgroundBoxHover': hslToHex(ph, ps, s2),
    '--backgroundBoxBox': panel,
    '--backgroundBoxBoxHover': hslToHex(ph, ps, s2),
    '--backgroundBoxBoxHighlighted': accent,
    '--backgroundBoxBoxHighlightedHover': accentHover,
    '--backgroundWhiteClock': hslToHex(ph, ps, s2),
    '--backgroundBlackClock': hslToHex(ph, ps, s3),
    '--borderHighlighted': accent,
    '--blackBoard': border,
    '--whiteBoard': bg,
    '--evaluationBarWhite': fg,
    '--evaluationBarBlack': hslToHex(ph, ps, s2),
    '--foregroundProfileWhite': fg,
    '--foregroundProfileBlack': fg,
    '--backgroundProfileWhite': panel,
    '--backgroundProfileBlack': panel,
  }
}

// ── Color harmony generator (ported from Odysseus) ──

export function generateHarmonyColors(
  accentHex: string,
  harmonyType: HarmonyType,
  mode: 'dark' | 'light'
): ThemeColors {
  const [h, s] = hexToHSL(accentHex)
  const isDark = mode === 'dark'

  let bgH: number, bgS: number, bgL: number, fgS: number, fgL: number, panelL: number
  let borderH: number, borderS: number, borderL: number

  if (harmonyType === 'complementary') {
    bgH = h; bgS = Math.max(s * 0.15, 3)
    bgL = isDark ? 13 : 95; fgL = isDark ? 85 : 15; fgS = Math.max(s * 0.2, 5)
    panelL = isDark ? 8 : 98
    borderH = h; borderS = Math.max(s * 0.25, 8); borderL = isDark ? 28 : 75
  } else if (harmonyType === 'analogous') {
    bgH = (h - 30 + 360) % 360; bgS = Math.max(s * 0.12, 3)
    bgL = isDark ? 14 : 95; fgL = isDark ? 84 : 18; fgS = Math.max(s * 0.15, 5)
    panelL = isDark ? 9 : 97
    borderH = (h + 30) % 360; borderS = Math.max(s * 0.3, 10); borderL = isDark ? 30 : 72
  } else if (harmonyType === 'triadic') {
    bgH = (h + 240) % 360; bgS = Math.max(s * 0.1, 2)
    bgL = isDark ? 13 : 96; fgL = isDark ? 86 : 14; fgS = Math.max(s * 0.18, 5)
    panelL = isDark ? 8 : 99
    borderH = (h + 120) % 360; borderS = Math.max(s * 0.2, 8); borderL = isDark ? 28 : 74
  } else {
    bgH = h; bgS = Math.max(s * 0.08, 2)
    bgL = isDark ? 12 : 96; fgL = isDark ? 87 : 13; fgS = Math.max(s * 0.15, 5)
    panelL = isDark ? 7 : 99
    borderH = h; borderS = Math.max(s * 0.2, 6); borderL = isDark ? 26 : 76
  }

  return {
    bg: hslToHex(bgH, bgS, bgL),
    fg: hslToHex(h, fgS, fgL),
    panel: hslToHex(bgH, bgS * 0.6, panelL),
    border: hslToHex(borderH, borderS, borderL),
    accent: accentHex,
  }
}

// ── Theme lookup ──

export function getThemeById(id: string): ThemePreset | undefined {
  return THEMES.find(t => t.id === id)
}

// ── localStorage helpers ──

export function loadSavedThemeId(): string {
  if (typeof window === 'undefined') return 'knight'
  return localStorage.getItem(LS_THEME_KEY) || 'knight'
}

export function saveSavedThemeId(id: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(LS_THEME_KEY, id)
}

export function loadCustomThemes(): CustomTheme[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(LS_CUSTOM_THEMES_KEY) || '[]')
  } catch {
    return []
  }
}

export function saveCustomTheme(theme: CustomTheme): 'ok' | 'limit' {
  const existing = loadCustomThemes()
  const idx = existing.findIndex(t => t.name === theme.name)
  if (idx !== -1) {
    existing[idx] = theme
    localStorage.setItem(LS_CUSTOM_THEMES_KEY, JSON.stringify(existing))
    return 'ok'
  }
  if (existing.length >= MAX_CUSTOM_THEMES) return 'limit'
  existing.push(theme)
  localStorage.setItem(LS_CUSTOM_THEMES_KEY, JSON.stringify(existing))
  return 'ok'
}

export function deleteCustomTheme(name: string): void {
  if (typeof window === 'undefined') return
  const existing = loadCustomThemes().filter(t => t.name !== name)
  localStorage.setItem(LS_CUSTOM_THEMES_KEY, JSON.stringify(existing))
}

export function exportThemeJson(theme: CustomTheme): string {
  return JSON.stringify({
    name: theme.name,
    colors: theme.colors,
    bgPattern: theme.bgPattern,
    bgEffectColor: theme.bgEffectColor,
    bgEffectIntensity: theme.bgEffectIntensity,
    bgEffectSize: theme.bgEffectSize,
  }, null, 2)
}

export function importThemeJson(json: string): CustomTheme | null {
  try {
    const obj = JSON.parse(json) as Record<string, unknown>
    const c = obj.colors as Record<string, unknown> | undefined
    if (!c) return null
    const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
    const accent = isHex(c.accent) ? c.accent : isHex((c as Record<string, unknown>).red) ? (c as Record<string, unknown>).red as string : null
    if (!isHex(c.bg) || !isHex(c.fg) || !isHex(c.panel) || !isHex(c.border) || !accent) return null
    const name = typeof obj.name === 'string' ? obj.name.trim() : 'Imported'
    const isInRange = (n: unknown): n is number => typeof n === 'number' && n >= 0 && n <= 10
    return {
      name: name || 'Imported',
      colors: { bg: c.bg, fg: c.fg, panel: c.panel, border: c.border, accent },
      bgPattern: typeof obj.bgPattern === 'string' ? obj.bgPattern as BgEffect : undefined,
      bgEffectColor: typeof obj.bgEffectColor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.bgEffectColor) ? obj.bgEffectColor : undefined,
      bgEffectIntensity: isInRange(obj.bgEffectIntensity) ? obj.bgEffectIntensity : undefined,
      bgEffectSize: isInRange(obj.bgEffectSize) ? obj.bgEffectSize : undefined,
    }
  } catch {
    return null
  }
}

export const MAX_CUSTOM = MAX_CUSTOM_THEMES
