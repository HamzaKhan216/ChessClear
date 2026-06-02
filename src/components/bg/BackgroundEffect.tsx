'use client'

import { useEffect } from 'react'
import type { BgEffect } from '@/lib/themes'

interface Props {
  effect: BgEffect
  intensity: number
  color: string
  size: number
}

const BG_BODY_CLASSES = [
  'bg-pattern-synapse', 'bg-pattern-dots', 'bg-pattern-constellations',
  'bg-pattern-embers', 'bg-pattern-sparkles', 'bg-pattern-rain',
  'bg-pattern-perlin-flow', 'bg-pattern-petals',
]
const CANVAS_IDS = [
  'synapse-canvas', 'constellations-canvas', 'embers-canvas',
  'sparkles-canvas', 'rain-canvas', 'perlin-flow-canvas', 'petals-canvas',
]

function getEffectColor(): string {
  const s = getComputedStyle(document.documentElement)
  return s.getPropertyValue('--bg-effect-color').trim() || s.getPropertyValue('--accent').trim() || '#D4A843'
}

function getEffectSize(): number {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bg-effect-size'))
  return isNaN(v) ? 1 : v
}

function makeCanvas(id: string): [HTMLCanvasElement, CanvasRenderingContext2D, number] {
  const canvas = document.createElement('canvas')
  canvas.id = id
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:0;'
  document.body.prepend(canvas)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const ctx = canvas.getContext('2d')!
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return [canvas, ctx, dpr]
}

function onResize(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, dpr: number, signal: AbortSignal, cb: (W: number, H: number) => void) {
  function resize() {
    const W = window.innerWidth, H = window.innerHeight
    canvas.width = W * dpr; canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    cb(W, H)
  }
  window.addEventListener('resize', resize)
  signal.addEventListener('abort', () => window.removeEventListener('resize', resize))
}

// ── Constellations ──
function initConstellations(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('constellations-canvas')
  let W = window.innerWidth, H = window.innerHeight
  const STAR_COUNT = 50, CONNECT_DIST = 120
  type Star = { x: number; y: number; vx: number; vy: number; r: number; phase: number }
  let stars: Star[] = []

  function initStars() {
    stars = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
      r: 0.8 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2,
    }))
  }
  initStars()

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH; initStars() })

  let t = 0
  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    t += 0.01
    ctx.clearRect(0, 0, W, H)
    const c = getEffectColor()
    for (const s of stars) {
      s.x += s.vx; s.y += s.vy
      if (s.x < 0) s.x = W; if (s.x > W) s.x = 0
      if (s.y < 0) s.y = H; if (s.y > H) s.y = 0
    }
    ctx.strokeStyle = c; ctx.lineWidth = 0.5
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x, dy = stars[i].y - stars[j].y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < CONNECT_DIST) {
          ctx.globalAlpha = (1 - dist / CONNECT_DIST) * 0.15
          ctx.beginPath(); ctx.moveTo(stars[i].x, stars[i].y); ctx.lineTo(stars[j].x, stars[j].y); ctx.stroke()
        }
      }
    }
    ctx.fillStyle = c
    for (const s of stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(t * 2 + s.phase)
      ctx.globalAlpha = 0.15 + twinkle * 0.25
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  draw()
}

// ── Embers ──
function initEmbers(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('embers-canvas')
  let W = window.innerWidth, H = window.innerHeight

  type Ember = { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; wobble: number; spark: boolean }
  const embers: Ember[] = []

  function makeEmber(): Ember {
    return { x: Math.random() * W, y: H + Math.random() * 40, vx: (Math.random() - 0.5) * 0.3, vy: -0.3 - Math.random() * 0.8, r: 0.3 + Math.random() * 0.6, life: 0, maxLife: 220 + Math.random() * 220, wobble: Math.random() * Math.PI * 2, spark: false }
  }

  for (let i = 0; i < 60; i++) { const e = makeEmber(); e.y = Math.random() * H; e.life = Math.random() * e.maxLife; embers.push(e) }

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH })

  function hexToRgba(hex: string, a: number): string {
    const h = hex.replace('#', '').padEnd(6, '0')
    const n = parseInt(h, 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  }

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'lighter'
    const color = getEffectColor()
    const sz = getEffectSize()
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i]
      e.wobble += 0.03; e.x += e.vx + Math.sin(e.wobble) * 0.5; e.y += e.vy; e.life++
      if (e.life > e.maxLife || e.y < -20) { embers.splice(i, 1); if (embers.length < 70) embers.push(makeEmber()); continue }
      if (!e.spark && Math.random() < 0.003) e.spark = true
      const lifeRatio = e.life / e.maxLife
      const fade = Math.min(1, Math.min(lifeRatio * 4, (1 - lifeRatio) * 3))
      const r = e.r * (e.spark ? 2.4 : 1) * sz
      const a = (e.spark ? 0.9 : 0.55) * fade
      const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 4)
      g.addColorStop(0, hexToRgba(color, a)); g.addColorStop(0.4, hexToRgba(color, a * 0.3)); g.addColorStop(1, hexToRgba(color, 0))
      ctx.fillStyle = g; ctx.fillRect(e.x - r * 4, e.y - r * 4, r * 8, r * 8)
      ctx.fillStyle = `rgba(255,255,255,${a * 0.6})`; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.5, 0, Math.PI * 2); ctx.fill()
      e.spark = false
    }
    if (Math.random() < 0.015) {
      const bx = Math.random() * W
      for (let i = 0; i < 5; i++) { const e = makeEmber(); e.x = bx + (Math.random() - 0.5) * 40; e.y = H - 10; e.vy *= 1.5; embers.push(e) }
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  draw()
}

// ── Sparkles ──
function initSparkles(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('sparkles-canvas')
  let W = window.innerWidth, H = window.innerHeight
  type Spark = { x: number; y: number; size: number; phase: number; speed: number; life: number }
  const sparkles: Spark[] = []

  function makeSpark(): Spark {
    return { x: Math.random() * W, y: Math.random() * H, size: 2 + Math.random() * 5, phase: Math.random() * Math.PI * 2, speed: 0.015 + Math.random() * 0.03, life: 0.5 + Math.random() * 0.5 }
  }
  for (let i = 0; i < 35; i++) sparkles.push(makeSpark())

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH })

  function drawStar(x: number, y: number, r: number, c: string, alpha: number) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.15, -r * 0.15, r, 0)
    ctx.quadraticCurveTo(r * 0.15, r * 0.15, 0, r)
    ctx.quadraticCurveTo(-r * 0.15, r * 0.15, -r, 0)
    ctx.quadraticCurveTo(-r * 0.15, -r * 0.15, 0, -r)
    ctx.fill(); ctx.restore()
  }

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.clearRect(0, 0, W, H)
    const c = getEffectColor(); const sz = getEffectSize()
    for (const s of sparkles) {
      s.phase += s.speed
      const twinkle = Math.sin(s.phase)
      const alpha = Math.max(0, twinkle) * 0.25 * s.life
      const scale = 0.5 + Math.max(0, twinkle) * 0.5
      if (alpha > 0.01) drawStar(s.x, s.y, s.size * scale * sz, c, alpha)
      if (s.phase > Math.PI * 6) Object.assign(s, makeSpark())
    }
    ctx.globalAlpha = 1
  }
  draw()
}

// ── Synapse ──
function initSynapse(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('synapse-canvas')
  let W = window.innerWidth, H = window.innerHeight, cols = 0, rows = 0
  const GRID = 24, MAX_PULSES = 20, SPEED_MIN = 2, SPEED_MAX = 22, TRAIL_LEN = 12
  type Pulse = { x: number; y: number; dx: number; dy: number }
  const pulses: Pulse[] = []

  function updateDims(nW: number, nH: number) { W = nW; H = nH; cols = Math.ceil(W / GRID); rows = Math.ceil(H / GRID) }
  updateDims(W, H)
  onResize(canvas, ctx, dpr, signal, (nW, nH) => updateDims(nW, nH))

  function spawnPulse() {
    const speed = SPEED_MIN + Math.random() * (SPEED_MAX - SPEED_MIN)
    if (Math.random() > 0.5) pulses.push({ x: -TRAIL_LEN, y: Math.floor(Math.random() * (rows + 1)) * GRID, dx: speed, dy: 0 })
    else pulses.push({ x: Math.floor(Math.random() * (cols + 1)) * GRID, y: -TRAIL_LEN, dx: 0, dy: speed })
  }

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.clearRect(0, 0, W, H)
    const c = getEffectColor()
    if (pulses.length < MAX_PULSES && Math.random() < 0.12) spawnPulse()
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.x += p.dx; p.y += p.dy
      if (p.x > W + TRAIL_LEN || p.y > H + TRAIL_LEN) { pulses.splice(i, 1); continue }
      const tx = p.x - (p.dx > 0 ? TRAIL_LEN : 0), ty = p.y - (p.dy > 0 ? TRAIL_LEN : 0)
      const grad = ctx.createLinearGradient(tx, ty, p.x, p.y)
      grad.addColorStop(0, 'transparent'); grad.addColorStop(1, c)
      ctx.strokeStyle = grad; ctx.globalAlpha = 0.35; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y); ctx.stroke()
      ctx.globalAlpha = 0.55; ctx.fillStyle = c
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  draw()
}

// ── Rain ──
function initRain(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('rain-canvas')
  let W = window.innerWidth, H = window.innerHeight
  type Drop = { x: number; y: number; len: number; speed: number; alpha: number }
  const drops: Drop[] = []
  const MAX_DROPS = 130

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH })

  function spawn() {
    drops.push({ x: Math.random() * W, y: -(20 + Math.random() * 40), len: 20 + Math.random() * 40, speed: 4 + Math.random() * 8, alpha: 0.32 + Math.random() * 0.28 })
  }

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.clearRect(0, 0, W, H)
    const c = getEffectColor()
    const intenCss = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bg-effect-intensity'))
    const inten = isNaN(intenCss) ? 1 : intenCss
    const speedMult = 0.35 + inten * 0.65
    const sz = getEffectSize()
    if (drops.length < MAX_DROPS * inten && Math.random() < 0.6 * inten) spawn()
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.y += d.speed * speedMult
      if (d.y > H + d.len * sz) { drops.splice(i, 1); continue }
      const effLen = d.len * sz
      const grad = ctx.createLinearGradient(d.x, d.y - effLen, d.x, d.y)
      grad.addColorStop(0, 'transparent'); grad.addColorStop(1, c)
      ctx.strokeStyle = grad; ctx.globalAlpha = d.alpha; ctx.lineWidth = 1.3 * Math.min(2, Math.max(0.6, sz))
      ctx.beginPath(); ctx.moveTo(d.x, d.y - effLen); ctx.lineTo(d.x, d.y); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  draw()
}

// ── Perlin Flow ──
function bgNoise2d(x: number, y: number): number { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n) }
function bgSmoothNoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const a = bgNoise2d(ix, iy), b = bgNoise2d(ix + 1, iy), c = bgNoise2d(ix, iy + 1), d = bgNoise2d(ix + 1, iy + 1)
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function initPerlinFlow(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('perlin-flow-canvas')
  let W = window.innerWidth, H = window.innerHeight, t = 0
  type Particle = { x: number; y: number; life: number }
  const particles: Particle[] = Array.from({ length: 200 }, () => ({ x: Math.random() * W, y: Math.random() * H, life: Math.random() }))

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH })

  let cachedBg = '', fadeStyle = ''
  function getFade(): string {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0D1117'
    if (bg !== cachedBg) {
      cachedBg = bg
      const h = bg.replace('#', '').padEnd(6, '0')
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16)
      fadeStyle = `rgba(${r},${g},${b},0.02)`
    }
    return fadeStyle
  }

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.fillStyle = getFade(); ctx.fillRect(0, 0, W, H)
    const c = getEffectColor()
    for (const p of particles) {
      const n = bgSmoothNoise(p.x * 0.004 + t * 0.0008, p.y * 0.004 + 100)
      const angle = n * Math.PI * 6
      const speed = 1 + bgSmoothNoise(p.x * 0.003, p.y * 0.003 + 50) * 1.5
      p.x += Math.cos(angle) * speed; p.y += Math.sin(angle) * speed; p.life -= 0.001
      if (p.life <= 0 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = Math.random() * W; p.y = Math.random() * H; p.life = 1 }
      ctx.beginPath(); ctx.arc(p.x, p.y, 1, 0, Math.PI * 2)
      ctx.fillStyle = c; ctx.globalAlpha = p.life * 0.15; ctx.fill()
    }
    ctx.globalAlpha = 1; t++
  }
  draw()
}

// ── Petals ──
function initPetals(signal: AbortSignal) {
  const [canvas, ctx, dpr] = makeCanvas('petals-canvas')
  let W = window.innerWidth, H = window.innerHeight
  type Petal = { x: number; y: number; size: number; rot: number; vr: number; vy: number; drift: number; driftSpeed: number; wobble: number }

  function makePetal(): Petal {
    return { x: Math.random() * W, y: -10 - Math.random() * 40, size: 3 + Math.random() * 5, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.03, vy: 0.3 + Math.random() * 0.6, drift: Math.random() * Math.PI * 2, driftSpeed: 0.008 + Math.random() * 0.012, wobble: 0.3 + Math.random() * 0.8 }
  }
  const petals: Petal[] = Array.from({ length: 30 }, () => { const p = makePetal(); p.y = Math.random() * H; return p })

  onResize(canvas, ctx, dpr, signal, (nW, nH) => { W = nW; H = nH })

  function draw() {
    if (signal.aborted) { canvas.remove(); return }
    requestAnimationFrame(draw)
    ctx.clearRect(0, 0, W, H)
    const c = getEffectColor(); const sz = getEffectSize()
    for (const p of petals) {
      p.y += p.vy; p.rot += p.vr; p.drift += p.driftSpeed; p.x += Math.sin(p.drift) * p.wobble
      if (p.y > H + 15) Object.assign(p, makePetal())
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = c
      ctx.globalAlpha = 0.2; ctx.beginPath(); ctx.ellipse(-p.size * 0.2 * sz, 0, p.size * 0.6 * sz, p.size * 0.3 * sz, 0.3, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = 0.15; ctx.beginPath(); ctx.ellipse(p.size * 0.2 * sz, 0, p.size * 0.6 * sz, p.size * 0.3 * sz, -0.3, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  draw()
}

// ── React component ──

export default function BackgroundEffect({ effect, intensity, color, size }: Props) {
  // Update CSS vars whenever intensity/color/size change
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--bg-effect-intensity', String(intensity))
    root.style.setProperty('--bg-effect-size', String(size))
    if (color) root.style.setProperty('--bg-effect-color', color)
    else root.style.removeProperty('--bg-effect-color')
  }, [intensity, color, size])

  // Mount/unmount canvas based on effect type
  useEffect(() => {
    document.body.classList.remove(...BG_BODY_CLASSES)
    CANVAS_IDS.forEach(id => document.getElementById(id)?.remove())

    if (effect === 'none') return

    const controller = new AbortController()
    const { signal } = controller

    if (effect === 'synapse') {
      document.body.classList.add('bg-pattern-synapse')
      initSynapse(signal)
    } else if (effect === 'dots') {
      document.body.classList.add('bg-pattern-dots')
    } else if (effect === 'constellations') {
      initConstellations(signal)
    } else if (effect === 'embers') {
      initEmbers(signal)
    } else if (effect === 'sparkles') {
      initSparkles(signal)
    } else if (effect === 'rain') {
      initRain(signal)
    } else if (effect === 'perlin-flow') {
      initPerlinFlow(signal)
    } else if (effect === 'petals') {
      initPetals(signal)
    }

    return () => {
      controller.abort()
      document.body.classList.remove(...BG_BODY_CLASSES)
      CANVAS_IDS.forEach(id => document.getElementById(id)?.remove())
    }
  }, [effect])

  return null
}
