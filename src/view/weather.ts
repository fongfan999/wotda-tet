import { C } from '../art/ink.ts'
import type { Light } from '../lands/land.ts'
import type { Shine } from './landscape.ts'
import { TAU, clamp, hash, mix, type Stage } from './stage.ts'

/** Halfway to the colour of candlelight. */
const lighter = (c: string): string => `#${[1, 3, 5].map((i, k) => Math.round((parseInt(c.slice(i, i + 2), 16) + [255, 243, 207][k]!) / 2).toString(16).padStart(2, '0')).join('')}`

interface Pop { text: string; x: number; y: number; t: number }
interface Puff { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; colour: string; curls: boolean }
/** A noise, cut in wood once. `wide` is how far it reaches. */
interface Noise { image: HTMLCanvasElement; wide: number }
/** How high a noise is, room round it included, and where its foot is, in centimetres. */
const TALL = 84
const FOOT = 60
/** Seconds until the next one may take its place. */
const HEARD = 0.3
/** Something on the page, in its pixels. */
export interface Box { left: number; top: number; right: number; bottom: number }
interface Burst { x: number; y: number; t: number; colour: string; r: number; seed: number; print?: HTMLCanvasElement }
/** Cuts of gold leaf, red paper and pale silk. */
const FIRE = ['#ffc83d', '#ff5a3c', '#ffd9c0', '#ffc83d', '#8fd0ff', '#ff7fae']
/** Seconds a firework stays in the sky, and how long it takes to open. */
const GLOW = 2.3
const OPENS = 0.5

/** Dust, rain, fireworks, and the noises things make. */
export class Weather {
  private readonly stage: Stage
  private pops: Pop[] = []
  private puffs: Puff[] = []
  private bursts: Burst[] = []
  private readonly noises = new Map<string, Noise>()

  constructor(stage: Stage) {
    this.stage = stage
  }

  clear(): void {
    this.pops = []
    this.puffs = []
    this.bursts = []
  }

  /** A noise in big letters, over a place in the world. One after the other: when half the load comes down, it goes bam, bam, bam. */
  say(text: string, x: number, y: number): void {
    if (this.pops.length > 3) this.pops.splice(2, 1)
    this.pops.push({ text, x, y, t: 0 })
    this.noise(text)
  }

  /** Letters drawn anew at another size in every picture make a cheap phone stumble, just when it is funny. So each noise is printed once. */
  private noise(text: string): Noise {
    let n = this.noises.get(text)
    if (n) return n
    const image = document.createElement('canvas')
    const g = image.getContext('2d')!
    const font = '900 46px "Phudu Variable", sans-serif'
    const fine = 1.7
    g.font = font
    const wide = g.measureText(text).width
    image.width = Math.ceil((wide + 28) * fine)
    image.height = TALL * fine
    g.scale(fine, fine)
    g.font = font
    g.textAlign = 'center'
    g.lineJoin = 'round'
    g.strokeStyle = C.black
    g.lineWidth = 11
    g.strokeText(text, wide / 2 + 14, FOOT)
    g.fillStyle = C.yellow
    g.fillText(text, wide / 2 + 14, FOOT)
    n = { image, wide: wide + 28 }
    this.noises.set(text, n)
    if (this.noises.size > 24) this.noises.delete(this.noises.keys().next().value!)
    return n
  }

  /** Send up fireworks, one after another. */
  celebrate(count: number): void {
    const { w, h } = this.stage
    const size = Math.min(w * 0.3, h * 0.2)
    for (let i = 0; i < count; i++) {
      const n = Math.floor(this.stage.time * 7) + i * 3 + 1
      // Each to a part of the sky where the last one was not.
      const x = (0.16 + 0.68 * ((i * 0.618 + hash(n) * 0.2) % 1)) * 1
      this.bursts.push({ x, y: 0.12 + 0.2 * hash(n + 3), t: -i * 0.55 - hash(n + 5) * 0.25, colour: FIRE[i % FIRE.length]!, r: size * (0.62 + 0.42 * hash(n + 4)), seed: n })
    }
  }

  get celebrating(): boolean {
    return this.bursts.length > 0
  }

  /** For a photograph `w` wide: three of them in full bloom, in the part of the sky that stays free on the card. What it returns puts the real ones back. */
  bloom(w: number): () => void {
    const were = this.bursts
    this.bursts = ([[0.15, 0.19, 0.85, 0.2, 0], [0.43, 0.12, 0.7, 0.15, 5], [0.31, 0.4, 1, 0.1, 1]] as const).map(([x, y, t, r, c], i) => ({ x, y, t, r: w * r, colour: FIRE[c], seed: 40 + i }))
    return () => (this.bursts = were)
  }

  puff(x: number, y: number, vx: number, vy: number, life: number, r: number, colour: string, curls = false): void {
    if (this.puffs.length < 90) this.puffs.push({ x, y, vx, vy, t: 0, life, r, colour, curls })
  }

  dust(dt: number): void {
    const { g } = this.stage
    this.puffs = this.puffs.filter((p) => (p.t += dt) < p.life)
    g.strokeStyle = C.black
    g.lineWidth = 1.4
    for (const p of this.puffs) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.colour === C.sky) p.vy -= 9 * dt
      const k = p.t / p.life
      if (p.curls) {
        this.curl(p, k)
        continue
      }
      g.globalAlpha = 1 - k * k
      g.fillStyle = p.colour
      g.beginPath()
      g.arc(p.x * 100, -p.y * 100, p.r * (p.colour === C.sky ? 1 - k * 0.5 : 0.5 + k), 0, TAU)
      g.fill()
      g.stroke()
    }
    g.globalAlpha = 1
  }

  /** Smoke, the way it is cut in wood: one line that rolls itself up. */
  private curl({ x, y, r, life }: Puff, k: number): void {
    const { g } = this.stage
    const size = r * (0.55 + k * 1.1)
    g.beginPath()
    for (let i = 0; i <= 18; i++) {
      const turn = 0.6 - (i / 18) * 7.4
      const out = size * (0.16 + 0.84 * (1 - i / 18))
      g.lineTo(x * 100 + Math.cos(turn) * out, -y * 100 + Math.sin(turn) * out)
    }
    g.globalAlpha = Math.min(1, (1 - k) * life * 1.4) * 0.8
    g.lineCap = 'round'
    g.lineWidth = 2.6
    g.strokeStyle = '#7d7465'
    g.stroke()
    g.globalAlpha = 1
    g.lineWidth = 1.4
  }

  /** Mưa bụi, dust rain: in the north, at Tết, it hardly falls, it hangs in the air. You only see it well where there is a lamp. */
  drizzle(amount: number, dark: number, lamps: readonly Shine[]): void {
    const { stage } = this
    const { g, w, h, time, cam } = stage
    const count = Math.round(clamp((w * h) / 1300, 200, 620) * amount)
    const glow = lamps.filter((l) => l.r > 60 && !l.tall).slice(0, 6)
    g.save()
    stage.page()
    const lit = new Path2D()
    const dim = new Path2D()
    for (let i = 0; i < count; i++) {
      const near = 0.4 + hash(i + 3) * 0.6
      const fall = (hash(i + 7) + time * 0.055 * near) % 1
      const x = ((((hash(i + 900) * (w + 40) - fall * 30 - cam.x * cam.scale * 0.35 * near + Math.sin(time * 0.6 + i) * 7) % (w + 40)) + w + 40) % (w + 40)) - 20
      const y = fall * (h + 20) - 10
      const r = 0.5 + 0.6 * near
      const path = dark > 0.3 && glow.some((l) => Math.hypot(l.x - x, l.y - y) < l.r * 0.8) ? lit : dim
      path.moveTo(x + r, y)
      path.ellipse(x, y, r, r * 1.35, 0, 0, TAU)
    }
    g.fillStyle = dark > 0.3 ? '#a9bcd0' : '#ffffff'
    g.globalAlpha = dark > 0.3 ? 0.34 : 0.6
    g.fill(dim)
    g.fillStyle = '#ffe3a8'
    g.globalAlpha = 0.85
    g.fill(lit)
    g.restore()
  }

  /** Leaves and petals on their way down, some near and some further off. Sparks go up instead. */
  falling({ colours, many, size = 1, kind = 'leaf' }: NonNullable<Light['fall']>, amount: number): void {
    const { stage } = this
    const { g, w, h, time, cam } = stage
    const count = Math.round(20 * many * clamp(w / 480, 0.85, 2.3) * amount)
    if (!count) return
    g.save()
    stage.page()
    const rise = kind === 'ember'
    colours.forEach((colour, c) => {
      g.fillStyle = colour
      g.beginPath()
      for (let i = c; i < count; i += colours.length) {
        const near = 0.55 + hash(i + 11) * 0.95
        const t = (hash(i + 7) + time * (rise ? 0.11 : 0.055) * (0.6 + near * 0.6)) % 1
        const y = rise ? cam.fy * (1 - t * 0.7) : t * (h + 50) - 25
        const across = w + 90
        const x = ((((hash(i + 900) * across - t * 130 * near - cam.x * cam.scale * 0.42 * near + Math.sin(time * 1.1 * near + i) * 14) % across) + across) % across) - 45
        const spin = time * (0.7 + hash(i + 31)) * (i % 2 ? 1 : -1) + i
        const long = size * near * (rise ? 1.5 : 6.4)
        // A leaf turns over as it comes down, so now and then you see only its edge.
        const thin = rise ? long : long * (kind === 'petal' ? 0.62 : 0.42) * (0.25 + 0.75 * Math.abs(Math.cos(time * 1.9 * near + i * 1.7)))
        g.moveTo(x + Math.cos(spin) * long, y + Math.sin(spin) * long)
        g.ellipse(x, y, long, thin, spin, 0, TAU)
      }
      g.fill()
    })
    g.restore()
  }

  /** What the fireworks light up, for the night to let through. */
  get flashes(): Shine[] {
    const { w, h } = this.stage
    return this.bursts.filter((b) => b.t > 0 && b.t < 1.6).map((b) => ({ x: b.x * w, y: b.y * h, r: b.r * 2.4, strength: 0.95 * (1 - b.t / 1.6), colour: '#ffebc8' }))
  }

  /** One firework, cut once: three rings of petals, the outer ones with a point. */
  private flower({ r, colour, seed }: Burst): HTMLCanvasElement {
    const { dpr } = this.stage
    const c = document.createElement('canvas')
    const half = r * 1.25
    c.width = c.height = Math.ceil(half * 2 * dpr)
    const g = c.getContext('2d')!
    g.scale(dpr, dpr)
    g.translate(half, half)
    for (const [ring, n] of [[1, 34], [0.72, 26], [0.44, 18]] as const) {
      g.fillStyle = ring === 1 ? colour : ring > 0.6 ? lighter(colour) : '#fff6dc'
      g.beginPath()
      for (let i = 0; i < n; i++) {
        const q = hash(seed * 7 + i * 3 + ring * 50)
        const a = (i / n) * TAU + ring * 3 + (q - 0.5) * 0.08
        const far = r * ring * (0.94 + q * 0.12)
        const near = far * (0.72 - 0.1 * ring)
        const sag = r * 0.1 * ring * ring
        const [x1, y1, x2, y2] = [Math.cos(a) * near, Math.sin(a) * near + sag * 0.5, Math.cos(a) * far, Math.sin(a) * far + sag]
        const wide = Math.max(0.9, r * 0.021)
        const m = Math.hypot(x2 - x1, y2 - y1) || 1
        const [nx, ny] = [(-(y2 - y1) / m) * wide, ((x2 - x1) / m) * wide]
        g.moveTo(x1, y1)
        g.quadraticCurveTo((x1 + x2) / 2 + nx, (y1 + y2) / 2 + ny, x2, y2)
        g.quadraticCurveTo((x1 + x2) / 2 - nx, (y1 + y2) / 2 - ny, x1, y1)
        if (ring === 1) {
          g.moveTo(x2 + wide, y2)
          g.arc(x2, y2, wide * 1.05, 0, TAU)
        }
      }
      g.fill()
    }
    return c
  }

  fireworks(dt: number): void {
    if (!this.bursts.length) return
    const { stage } = this
    const { g, w, h } = stage
    this.bursts = this.bursts.filter((b) => (b.t += dt) < GLOW)
    g.save()
    stage.page()
    g.lineCap = 'round'
    for (const b of this.bursts) {
      const [x, y] = [b.x * w, b.y * h]
      if (b.t < 0) {
        if (b.t < -0.55) continue
        // Going up.
        const k = 1 + b.t / 0.55
        g.strokeStyle = b.colour
        g.globalAlpha = 0.9
        g.lineWidth = 2.2
        g.beginPath()
        g.moveTo(x - 5 * (1 - k), mix(h * 0.62, y, k) + 24)
        g.lineTo(x, mix(h * 0.62, y, k))
        g.stroke()
        continue
      }
      b.print ??= this.flower(b)
      const open = 1 - (1 - Math.min(1, b.t / OPENS)) ** 3
      const size = b.r * 2.5 * (0.18 + 0.82 * open) * (1 + b.t * 0.03)
      g.globalAlpha = clamp((GLOW - b.t) / 1.1, 0, 1)
      g.drawImage(b.print, x - size / 2, y - size / 2 + b.t * b.t * 5, size, size)
    }
    g.restore()
  }

  /** `clear` is how much of the top of the page belongs to others. */
  words(dt: number, clear = 58, bubble?: Box): void {
    const { stage } = this
    const { g, cam, w, h } = stage
    const cm = cam.scale / 100
    const line = 52 * cm
    for (const [i, p] of this.pops.entries()) {
      // Whoever is next waits until this one has been heard, and then takes its place.
      if (i && this.pops[i - 1]!.t < HEARD) break
      p.t = Math.max(p.t + dt, this.pops[i + 1] && p.t + dt >= HEARD ? 0.95 : 0)
    }
    this.pops = this.pops.filter((p) => p.t < 1.25)
    for (const p of this.pops) {
      if (!p.t) continue
      // A word keeps to the page: over whatever made the noise, below the place name, and off the words of whoever is talking.
      const { image, wide } = this.noise(p.text)
      const half = (wide / 2) * cm
      const at = stage.toPage(p.x, p.y + p.t * 0.25)
      at.x = clamp(at.x, half + 6, Math.max(half + 6, w - half - 6))
      at.y = clamp(at.y - Math.max(40, 45 * cm), Math.min(clear + line, h - 10), h - 10)
      if (bubble && at.y > bubble.top - 60 && at.y - line < bubble.bottom + 60 && at.x + half > bubble.left - 60 && at.x - half < bubble.right + 60) {
        // Beside it if there is room, else under it.
        const [left, right] = [bubble.left - 60 - half, bubble.right + 60 + half]
        if (left - half > 6 && (at.x < (bubble.left + bubble.right) / 2 || right + half > w - 6)) at.x = left
        else if (right + half < w - 6) at.x = right
        else at.y = Math.min(h - 10, bubble.bottom + 60 + line)
      }
      const k = Math.min(1, p.t / 0.13)
      const size = 0.4 + 0.6 * k + 0.25 * Math.sin(Math.min(1, p.t / 0.28) * Math.PI)
      g.save()
      g.translate(cam.x * 100 + (at.x - cam.fx) / cm, -cam.y * 100 + (at.y - cam.fy) / cm)
      g.rotate(-0.13)
      g.globalAlpha = clamp((1.25 - p.t) / 0.3, 0, 1)
      g.scale(size, size)
      g.drawImage(image, -wide / 2, -FOOT, wide, TALL)
      g.restore()
    }
  }
}
