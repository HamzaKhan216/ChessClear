'use client'

import { useContext, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { ConfigContext } from '@/context/config'
import BackgroundEffect from './BackgroundEffect'
import { deriveThemeVars, getThemeById, loadCustomThemes } from '@/lib/themes'

const WRAPPED_PATH = '/wrapped'

function isWrappedRoute(pathname: string | null | undefined): boolean {
  return !!pathname && (pathname === WRAPPED_PATH || pathname.startsWith(`${WRAPPED_PATH}/`))
}

export default function BgEffectWrapper() {
  const configContext = useContext(ConfigContext)
  const [themeId] = configContext.themeId
  const [bgEffect] = configContext.bgEffect
  const [bgEffectIntensity] = configContext.bgEffectIntensity
  const [bgEffectColor] = configContext.bgEffectColor
  const [bgEffectSize] = configContext.bgEffectSize

  const pathname = usePathname()
  const wrapped = isWrappedRoute(pathname)

  // Apply theme CSS variables to :root. On the Wrapped route we force the
  // Knight's Court preset so the experience stays fully isolated from the
  // user's selected custom theme (variables set on :root affect body/nav/
  // anything outside the .wrapped-isolated subtree too).
  useEffect(() => {
    const root = document.documentElement
    if (wrapped) {
      const preset = getThemeById('knight')
      if (!preset) return
      const vars = deriveThemeVars(preset.colors, preset.textOnAccent)
      for (const [key, value] of Object.entries(vars)) {
        root.style.setProperty(key, value)
      }
      root.style.setProperty('--bg-effect-intensity', String(preset.effectIntensity ?? 0.6))
      root.style.setProperty('--bg-effect-size', '1')
      if (preset.effectColor) root.style.setProperty('--bg-effect-color', preset.effectColor)
      else root.style.removeProperty('--bg-effect-color')
      return
    }

    const preset = getThemeById(themeId)
    let colors = preset?.colors
    const textOnAccent = preset?.textOnAccent

    if (!colors) {
      const custom = loadCustomThemes().find(t => t.name === themeId)
      colors = custom?.colors
    }

    if (!colors) return

    const vars = deriveThemeVars(colors, textOnAccent)
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value)
    }
  }, [themeId, wrapped])

  // Wrapped is self-contained and theme-locked: no full-screen background
  // canvas or body pattern classes that could leak custom theme colors.
  if (wrapped) return null

  return (
    <BackgroundEffect
      effect={bgEffect}
      intensity={bgEffectIntensity}
      color={bgEffectColor}
      size={bgEffectSize}
    />
  )
}
