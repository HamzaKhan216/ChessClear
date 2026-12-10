'use client'

import { useContext, useState, useCallback } from 'react'
import { ConfigContext } from '@/context/config'
import BgEffectIcon from '@/components/svg/bgEffectIcons'
import {
  THEMES, generateHarmonyColors, saveCustomTheme, deleteCustomTheme,
  loadCustomThemes, exportThemeJson, importThemeJson, saveSavedThemeId,
  getThemeById, isColorDark,
  type BgEffect, type ThemeColors, type HarmonyType, type CustomTheme,
} from '@/lib/themes'

// ── Effect metadata ──
const EFFECTS: { id: BgEffect; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'constellations', label: 'Stars' },
  { id: 'embers', label: 'Embers' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'synapse', label: 'Grid' },
  { id: 'rain', label: 'Rain' },
  { id: 'perlin-flow', label: 'Flow' },
  { id: 'petals', label: 'Petals' },
  { id: 'dots', label: 'Dots' },
]

const EFFECT_COLORS = [
  { label: 'Accent', value: '' },
  { label: 'White', value: '#ffffff' },
  { label: 'Cyan', value: '#64d2ff' },
  { label: 'Gold', value: '#D4A843' },
  { label: 'Rose', value: '#f85149' },
  { label: 'Green', value: '#50fa7b' },
]

// ── Small helpers ──
function SliderRow({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-foregroundGrey w-16 shrink-0">{label}</span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="flex-1 accent-accent h-1 cursor-pointer"
      />
      <span className="text-xs text-foregroundGrey w-8 text-right">{Math.round(value * (max === 1 ? 100 : 1))}{max === 1 ? '%' : '×'}</span>
    </div>
  )
}

// ── Theme Swatch ──
function ThemeSwatch({ preset, active, onClick }: { preset: { id: string; label: string; colors: ThemeColors }; active: boolean; onClick: () => void }) {
  const { bg, panel, fg, accent } = preset.colors
  return (
    <button
      onClick={onClick}
      title={preset.label}
      className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-all cursor-pointer ${active ? 'border-accent bg-backgroundBoxHover' : 'border-border hover:border-foregroundGrey'}`}
    >
      <div className="flex gap-0.5">
        {[bg, panel, fg, accent].map((c, i) => <span key={i} className="w-3.5 h-3.5 rounded-sm" style={{ background: c }} />)}
      </div>
      <span className="text-[9px] text-foregroundGrey leading-none truncate w-full text-center">{preset.label}</span>
    </button>
  )
}

// ── Color picker row ──
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-foregroundGrey w-14 shrink-0">{label}</span>
      <input
        type="color" value={value}
        onChange={e => onChange(e.target.value)}
        className="w-8 h-6 rounded cursor-pointer border border-border bg-transparent"
      />
      <input
        type="text" value={value} maxLength={7}
        onChange={e => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) onChange(e.target.value) }}
        className="flex-1 bg-backgroundBox border border-border rounded px-2 py-1 text-xs font-mono text-foreground"
      />
    </div>
  )
}

// ── Custom theme form (collapsible) ──
function CustomThemeCreator({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [colors, setColors] = useState<ThemeColors>({ bg: '#0D1117', fg: '#F0F6FC', panel: '#161B22', border: '#21262D', accent: '#D4A843' })
  const [harmony, setHarmony] = useState<HarmonyType>('monochromatic')
  const [mode, setMode] = useState<'dark' | 'light'>('dark')
  const [name, setName] = useState('')
  const [status, setStatus] = useState('')
  const [importText, setImportText] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [importedBg, setImportedBg] = useState<{ bgPattern?: BgEffect; bgEffectColor?: string } | null>(null)

  const setColor = useCallback((key: keyof ThemeColors, val: string) => {
    setColors(prev => ({ ...prev, [key]: val }))
  }, [])

  function applyHarmony() {
    setColors(generateHarmonyColors(colors.accent, harmony, mode))
  }

  function handleSave() {
    const n = name.trim()
    if (!n) { setStatus('Enter a name'); return }
    const theme: CustomTheme = importedBg
      ? { name: n, colors, bgPattern: importedBg.bgPattern, bgEffectColor: importedBg.bgEffectColor }
      : { name: n, colors }
    const result = saveCustomTheme(theme)
    if (result === 'limit') { setStatus('Max 8 custom themes'); return }
    setStatus('Saved!'); onSaved()
    setTimeout(() => setStatus(''), 2000)
  }

  function handleImport() {
    const theme = importThemeJson(importText)
    if (!theme) { setStatus('Invalid JSON'); return }
    setColors(theme.colors); setName(theme.name)
    setImportedBg({ bgPattern: theme.bgPattern, bgEffectColor: theme.bgEffectColor })
    setShowImport(false); setImportText(''); setStatus('Imported — save to keep it')
  }

  function handleExport() {
    const n = name.trim() || 'untitled'
    const theme: CustomTheme = importedBg
      ? { name: n, colors, bgPattern: importedBg.bgPattern, bgEffectColor: importedBg.bgEffectColor }
      : { name: n, colors }
    const json = exportThemeJson(theme)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chessclear_${n}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setStatus('Downloaded'); setTimeout(() => setStatus(''), 2000)
  }

  const preview = [colors.bg, colors.panel, colors.fg, colors.accent]

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(p => !p)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-backgroundBoxHover transition-colors text-left"
      >
        <span className="text-xs font-bold text-foregroundGrey uppercase tracking-widest">Create Custom Theme</span>
        <svg className={`w-4 h-4 fill-foregroundGrey transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z" /></svg>
      </button>

      {open && (
        <div className="px-4 pb-4 flex flex-col gap-3 border-t border-border">
          {/* Preview */}
          <div className="flex items-center gap-3 pt-3">
            <div className="flex gap-1">
              {preview.map((c, i) => <span key={i} className="w-5 h-8 rounded" style={{ background: c }} />)}
            </div>
            <span className="text-xs text-foregroundGrey">Preview</span>
          </div>

          {/* Harmony generator */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Harmony from Accent</span>
            <div className="flex gap-1.5 flex-wrap">
              {(['complementary', 'analogous', 'triadic', 'monochromatic'] as HarmonyType[]).map(h => (
                <button key={h} onClick={() => setHarmony(h)} className={`px-2 py-1 text-xs rounded border transition-colors capitalize ${harmony === h ? 'border-accent text-accent' : 'border-border text-foregroundGrey hover:border-foregroundGrey'}`}>{h}</button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <button onClick={() => setMode('dark')} className={`px-2 py-1 text-xs rounded border transition-colors ${mode === 'dark' ? 'border-accent text-accent' : 'border-border text-foregroundGrey'}`}>Dark</button>
              <button onClick={() => setMode('light')} className={`px-2 py-1 text-xs rounded border transition-colors ${mode === 'light' ? 'border-accent text-accent' : 'border-border text-foregroundGrey'}`}>Light</button>
              <button onClick={applyHarmony} className="btn-primary px-3 py-1 text-xs">Generate</button>
            </div>
          </div>

          {/* Color pickers */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Fine-tune Colors</span>
            {(Object.keys(colors) as (keyof ThemeColors)[]).map(key => (
              <ColorField key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} value={colors[key]} onChange={v => setColor(key, v)} />
            ))}
          </div>

          {/* Name + save */}
          <div className="flex gap-2 items-center">
            <input
              type="text" value={name} placeholder="Theme name…" maxLength={32}
              onChange={e => setName(e.target.value)}
              className="flex-1 bg-backgroundBox border border-border rounded px-2 py-1.5 text-xs text-foreground placeholder:text-foregroundGrey"
            />
            <button onClick={handleSave} className="btn-primary px-3 py-1.5 text-xs shrink-0">Save</button>
          </div>

          {/* Import/Export */}
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setShowImport(p => !p)} className="text-xs text-foregroundGrey hover:text-foreground transition-colors underline">
              {showImport ? 'Cancel import' : 'Import JSON'}
            </button>
            <button onClick={handleExport} className="text-xs text-foregroundGrey hover:text-foreground transition-colors underline">
              Export JSON
            </button>
          </div>
          {showImport && (
            <div className="flex flex-col gap-2">
              <textarea
                value={importText} onChange={e => setImportText(e.target.value)} rows={4} placeholder='{"name":"…","colors":{…}}'
                className="bg-backgroundBox border border-border rounded px-2 py-1.5 text-xs font-mono text-foreground resize-none"
              />
              <button onClick={handleImport} className="btn-primary self-start px-3 py-1 text-xs">Import</button>
            </div>
          )}

          {status && <p className="text-xs text-accent">{status}</p>}
        </div>
      )}
    </div>
  )
}

// ── Saved custom themes list ──
function CustomThemeList({ themes, activeId, onApply, onRefresh }: { themes: CustomTheme[]; activeId: string; onApply: (t: CustomTheme) => void; onRefresh: () => void }) {
  if (themes.length === 0) return null
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest px-1">My Themes</span>
      {themes.map(t => (
        <div key={t.name} className={`flex items-center gap-2 px-3 py-2 rounded border transition-colors ${t.name === activeId ? 'border-accent' : 'border-border hover:border-foregroundGrey'}`}>
          <div className="flex gap-0.5">
            {[t.colors.bg, t.colors.panel, t.colors.fg, t.colors.accent].map((c, i) => <span key={i} className="w-3 h-3 rounded-sm" style={{ background: c }} />)}
          </div>
          <span className="flex-1 text-xs text-foreground truncate">{t.name}</span>
          <button onClick={() => onApply(t)} className="text-[10px] text-accent hover:underline shrink-0">Apply</button>
          <button
            onClick={() => {
              const json = exportThemeJson(t)
              navigator.clipboard?.writeText(json).catch(() => {})
            }}
            className="text-[10px] text-foregroundGrey hover:text-foreground shrink-0"
            title="Copy JSON"
          >
            Copy
          </button>
          <button
            onClick={() => { deleteCustomTheme(t.name); onRefresh() }}
            className="text-[10px] text-error hover:underline shrink-0"
          >
            Del
          </button>
        </div>
      ))}
    </div>
  )
}

// ── Main ThemeSettings component ──
export default function ThemeSettings() {
  const configContext = useContext(ConfigContext)
  const [themeId, setThemeIdState] = configContext.themeId
  const [bgEffect, setBgEffectState] = configContext.bgEffect
  const [bgEffectIntensity, setBgEffectIntensityState] = configContext.bgEffectIntensity
  const [bgEffectColor, setBgEffectColorState] = configContext.bgEffectColor
  const [bgEffectSize, setBgEffectSizeState] = configContext.bgEffectSize

  const [customThemes, setCustomThemes] = useState<CustomTheme[]>(() => {
    if (typeof window !== 'undefined') return loadCustomThemes()
    return []
  })
  const [customColorInput, setCustomColorInput] = useState('')

  function refreshCustom() {
    setCustomThemes(loadCustomThemes())
  }

  function applyPreset(id: string) {
    setThemeIdState(id)
    saveSavedThemeId(id)
    localStorage.setItem('chessclear-theme-id', id)
    const preset = getThemeById(id)
    if (preset?.defaultEffect) {
      setBgEffectState(preset.defaultEffect)
      localStorage.setItem('chessclear-bg-effect', preset.defaultEffect)
    }
    if (preset?.effectColor !== undefined) {
      setBgEffectColorState(preset.effectColor ?? '')
      localStorage.setItem('chessclear-bg-color', preset.effectColor ?? '')
    } else if (preset?.defaultEffect) {
      setBgEffectColorState('')
      localStorage.setItem('chessclear-bg-color', '')
    }
    if (preset?.effectIntensity !== undefined) {
      setBgEffectIntensityState(preset.effectIntensity)
      localStorage.setItem('chessclear-bg-intensity', String(preset.effectIntensity))
    }
  }

  function applyCustom(t: CustomTheme) {
    setThemeIdState(t.name)
    saveSavedThemeId(t.name)
    localStorage.setItem('chessclear-theme-id', t.name)
    if (t.bgPattern) {
      setBgEffectState(t.bgPattern)
      localStorage.setItem('chessclear-bg-effect', t.bgPattern)
    }
  }

  function setEffect(e: BgEffect) {
    setBgEffectState(e)
    localStorage.setItem('chessclear-bg-effect', e)
  }

  function setIntensity(v: number) {
    setBgEffectIntensityState(v)
    localStorage.setItem('chessclear-bg-intensity', String(v))
  }

  function setColor(c: string) {
    setBgEffectColorState(c)
    localStorage.setItem('chessclear-bg-color', c)
  }

  function setSize(v: number) {
    setBgEffectSizeState(v)
    localStorage.setItem('chessclear-bg-size', String(v))
  }

  const isDark = isColorDark(getThemeById(themeId)?.colors.bg || customThemes.find(t => t.name === themeId)?.colors.bg || '#0D1117')

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* ── Appearance Themes ── */}
      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Appearance Theme</span>
        <div className="grid grid-cols-4 gap-1.5">
          {THEMES.map(preset => (
            <ThemeSwatch
              key={preset.id}
              preset={preset}
              active={themeId === preset.id}
              onClick={() => applyPreset(preset.id)}
            />
          ))}
        </div>
      </div>

      {/* ── Custom themes list ── */}
      <CustomThemeList
        themes={customThemes}
        activeId={themeId}
        onApply={applyCustom}
        onRefresh={refreshCustom}
      />

      {/* ── Background Effect ── */}
      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Background Effect</span>
        <div className="grid grid-cols-3 gap-1">
          {EFFECTS.map(e => {
            const active = bgEffect === e.id
            return (
              <button
                key={e.id}
                onClick={() => setEffect(e.id)}
                aria-pressed={active}
                className={`group flex flex-col items-center gap-1.5 py-2.5 px-1 rounded border text-center transition-all cursor-pointer ${active ? 'border-accent bg-backgroundBoxHover' : 'border-border hover:border-foregroundGrey'}`}
              >
                <BgEffectIcon
                  effect={e.id}
                  size={20}
                  className={`transition-colors duration-150 ${active ? 'text-accent' : 'text-foregroundGrey group-hover:text-foreground'}`}
                />
                <span className={`text-[10px] leading-none transition-colors duration-150 ${active ? 'text-foreground' : 'text-foregroundGrey group-hover:text-foreground'}`}>{e.label}</span>
              </button>
            )
          })}
        </div>

        {bgEffect !== 'none' && (
          <div className="flex flex-col gap-2 pt-1">
            <SliderRow label="Intensity" value={bgEffectIntensity} min={0} max={1} step={0.05} onChange={setIntensity} />
            <SliderRow label="Size" value={bgEffectSize} min={0.5} max={2} step={0.1} onChange={setSize} />

            {/* Effect color */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] text-foregroundGrey">Color</span>
              <div className="flex gap-1.5 flex-wrap items-center">
                {EFFECT_COLORS.map(c => (
                  <button
                    key={c.label}
                    onClick={() => setColor(c.value)}
                    title={c.label}
                    className={`w-6 h-6 rounded-full border-2 transition-all ${bgEffectColor === c.value ? 'border-accent scale-110' : 'border-transparent hover:border-foregroundGrey'}`}
                    style={{ background: c.value || (isDark ? '#D4A843' : '#c47d5a') }}
                  />
                ))}
                <div className="flex items-center gap-1.5 flex-1 min-w-[100px]">
                  <input type="color" value={bgEffectColor || '#D4A843'} onChange={e => setColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border border-border bg-transparent shrink-0" />
                  <input
                    type="text" placeholder="Custom hex" value={customColorInput} maxLength={7}
                    onChange={e => { setCustomColorInput(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) setColor(e.target.value) }}
                    className="flex-1 bg-backgroundBox border border-border rounded px-2 py-1 text-[10px] font-mono text-foreground placeholder:text-foregroundGrey"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Custom theme creator ── */}
      <CustomThemeCreator onSaved={refreshCustom} />
    </div>
  )
}
