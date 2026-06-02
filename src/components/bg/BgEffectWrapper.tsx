'use client'

import { useContext, useEffect } from 'react'
import { ConfigContext } from '@/context/config'
import BackgroundEffect from './BackgroundEffect'
import { deriveThemeVars, getThemeById, loadCustomThemes } from '@/lib/themes'

export default function BgEffectWrapper() {
  const configContext = useContext(ConfigContext)
  const [themeId] = configContext.themeId
  const [bgEffect] = configContext.bgEffect
  const [bgEffectIntensity] = configContext.bgEffectIntensity
  const [bgEffectColor] = configContext.bgEffectColor
  const [bgEffectSize] = configContext.bgEffectSize

  // Apply theme CSS variables whenever themeId changes
  useEffect(() => {
    const preset = getThemeById(themeId)
    let colors = preset?.colors
    const textOnAccent = preset?.textOnAccent

    if (!colors) {
      const custom = loadCustomThemes().find(t => t.name === themeId)
      colors = custom?.colors
    }

    if (!colors) return

    const vars = deriveThemeVars(colors, textOnAccent)
    const root = document.documentElement
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value)
    }
  }, [themeId])

  return (
    <BackgroundEffect
      effect={bgEffect}
      intensity={bgEffectIntensity}
      color={bgEffectColor}
      size={bgEffectSize}
    />
  )
}
