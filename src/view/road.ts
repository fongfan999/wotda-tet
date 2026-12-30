import { C } from '../art/ink.ts'
import { put, type Sprite, type Sprites } from '../art/sprites.ts'
import type { Post } from '../scene.ts'
import type { Hazard, Road } from '../sim/road.ts'
import { LAMB, type Trip } from '../sim/trip.ts'
import type { Coat } from './coat.ts'
import { clamp, hash, mix, type Stage } from './stage.ts'
import type { Weather } from './weather.ts'

/** How far the far edge of the tarmac lies above the near one in the picture, in metres. We look down on it, but only just. */
export const FAR_EDGE = 0.17
/** How far below the planks of a bridge its posts stand in the water, in centimetres. */
export const STANDS = 72
/** The last bridge in view, with whoever is on it: what the water under it shows. `wide` and `high` in metres, from the water up. */
export const bridge: { sheet?: HTMLCanvasElement; at: number; wide: number; high: number; time: number } = { at: 0, wide: 9.2, high: 0, time: -9 }

/** The tarmac, what is wrong with it, and what walks across. */
export class RoadPainter {
  private readonly stage: Stage
  private readonly sprites: Sprites
  private readonly coat: Coat

  constructor(stage: Stage, sprites: Sprites, coat: Coat) {
    this.stage = stage
    this.sprites = sprites
    this.coat = coat
  }

  /** The surface between two places, for `lineTo`. */
  private along(road: Road, from: number, to: number, dy = 0, back = false): void {
    const { g } = this.stage
    const points = road.tarmac
    const start = points[0]![0]
    const a = clamp(Math.floor((from - start) / 0.2), 0, points.length - 1)
    const b = clamp(Math.ceil((to - start) / 0.2), 0, points.length - 1)
    if (back) for (let i = b; i >= a; i--) g.lineTo(points[i]![0] * 100, -points[i]![1] * 100 + dy)
    else for (let i = a; i <= b; i++) g.lineTo(points[i]![0] * 100, -points[i]![1] * 100 + dy)
  }

  /** The tarmac with its painted line, the cut edge of it, then the black line between the two. `verge` paints what stands in front of all that. */
  surface(road: Road, { tar = '#a59c8a', edge = '#7d7465', line = '#efe6cf', verge }: { tar?: string; edge?: string; line?: string; verge?: () => void } = {}): void {
    const { g } = this.stage
    const [left, right] = this.stage.span(0.5)
    const far = -FAR_EDGE * 100
    g.fillStyle = tar
    g.beginPath()
    this.along(road, left, right, far)
    this.along(road, left, right, 3, true)
    g.fill()
    g.strokeStyle = C.black
    g.lineWidth = 1.6
    g.beginPath()
    this.along(road, left, right, far)
    g.stroke()
    g.strokeStyle = line
    g.lineWidth = 2.6
    g.beginPath()
    for (let x = Math.floor(left / 2.6) * 2.6; x < right; x += 2.6) {
      g.moveTo(x * 100, -road.y(x) * 100 + far * 0.52)
      g.lineTo((x + 1.1) * 100, -road.y(x + 1.1) * 100 + far * 0.52)
    }
    g.stroke()
    g.fillStyle = edge
    g.beginPath()
    this.along(road, left, right, 3)
    this.along(road, left, right, 17, true)
    g.fill()
    g.lineWidth = 1.8
    g.strokeStyle = C.black
    g.beginPath()
    this.along(road, left, right, 17)
    g.stroke()
    g.fillStyle = C.black
    g.beginPath()
    this.along(road, left, right, 1.6)
    const points = road.tarmac
    const start = points[0]![0]
    const i0 = clamp(Math.floor((left - start) / 0.2), 0, points.length - 1)
    const i1 = clamp(Math.ceil((right - start) / 0.2), 0, points.length - 1)
    for (let i = i1; i >= i0; i--) {
      const [x, y] = points[i]!
      g.lineTo(x * 100, -y * 100 + 5 + Math.sin(x * 2.3) * 0.9 + Math.sin(x * 5.9) * 0.5)
    }
    g.fill()
    verge?.()
  }

  /**
   * Kilometre stones, and signs that wait at the edge of the picture until their own place comes into view. `over`: those that you still
   * have to read, which nobody may hide.
   */
  posts(posts: readonly Post[], trip: Trip, over: boolean, eaten: Post | undefined): void {
    const { stage, sprites } = this
    const { g, cam, w } = stage
    const [left, right] = stage.span(0.6)
    for (const p of posts) {
      if (p.x < left || p.x > right + 14) continue
      if (p.km && !over) put(g, sprites.stone(p.km, p.road), p.x * 100, -trip.road.y(p.x) * 100 - FAR_EDGE * 100 + 4, 0, 1.05)
      if (!p.sign || trip.phase !== 'ride') continue
      const edge = cam.x + (w - cam.fx - 40) / cam.scale
      const ahead = p.x - trip.x
      if (ahead > 13.5 || (p.x > edge && ahead > edge - trip.x + 5) || ahead > 2.2 !== over) continue
      const at = Math.min(p.x, edge)
      put(g, p === eaten ? sprites.props.stump : sprites.signs[p.sign], at * 100, -trip.road.y(at) * 100 - FAR_EDGE * 100 + 6, 0, 0.98)
    }
  }

  hazards(road: Road, splat: ReadonlySet<Hazard>): void {
    const [left, right] = this.stage.span(6)
    for (const z of road.hazards) if (z.x > left && z.x < right) z.kind === 'melons' ? this.melons(z, road, splat.has(z)) : this.hazard(z, road)
  }

  /** They were on somebody's motorbike a minute ago. */
  private melons(z: Hazard, road: Road, splat: boolean): void {
    const { g } = this.stage
    const melon = this.sprites.gifts.melon
    // For the wheels the road is higher where they lie. They themselves lie on what it is without them.
    const foot = (x: number): number => road.y(z.x - 1.6) + ((road.y(z.x + 1.6) - road.y(z.x - 1.6)) * (x - z.x + 1.6)) / 3.2
    for (const [i, [dx, up, turn]] of ([[-0.42, 0.06, 0.4], [0.42, 0.07, -0.5], [0.02, 0.12, 1.2], [-0.05, -0.09, -0.2]] as const).entries()) {
      const x = z.x + dx
      if (!splat || i === 2) {
        put(g, melon, x * 100, -(foot(x) + 0.19 + up) * 100, turn, 0.98)
        continue
      }
      // A half, with its red side up, and what has run out of it.
      const y = -(foot(x) + 0.05 + Math.max(0, up)) * 100
      g.fillStyle = '#d8453a'
      g.beginPath()
      g.ellipse(x * 100, y + 5, 30, 6, 0, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = C.black
      g.lineWidth = 2
      g.fillStyle = C.green
      g.beginPath()
      g.arc(x * 100, y - 8, 17, 0.1, Math.PI - 0.1)
      g.closePath()
      g.fill()
      g.stroke()
      g.fillStyle = '#e8574a'
      g.beginPath()
      g.ellipse(x * 100, y - 7, 16, 5.4, turn * 0.2, 0, Math.PI * 2)
      g.fill()
      g.stroke()
      g.fillStyle = C.black
      for (const k of [-8, -2, 4, 9]) g.fillRect(x * 100 + k, y - 8 + Math.abs(k) * 0.12, 2, 3)
    }
  }

  private hazard(z: Hazard, road: Road): void {
    const { g } = this.stage
    const y = (x: number): number => -road.y(x) * 100
    // Something laid across the road: its top, seen from a little above, and the edge of it.
    const slab = (a: number, b: number, colour: string, deep: number, line = 1.8): void => {
      const far = -FAR_EDGE * 100
      g.fillStyle = colour
      g.strokeStyle = C.black
      g.lineWidth = line
      for (const [top, foot] of [[far, 3], [3, deep]] as const) {
        g.beginPath()
        g.moveTo(a * 100, y(a) + top)
        g.lineTo(b * 100, y(b) + top)
        g.lineTo(b * 100, y(b) + foot)
        g.lineTo(a * 100, y(a) + foot)
        g.closePath()
        g.fill()
        g.stroke()
      }
    }
    if (z.kind === 'bump') for (let i = -5; i < 5; i++) slab(z.x + i * 0.3, z.x + (i + 1) * 0.3, i % 2 ? C.yellow : C.dark, 18)
    if (z.kind === 'planks') {
      // The water under it belongs to the landscape. These are the posts it stands on, and the beam they carry.
      const deck = y(z.x)
      const { time } = this.stage
      const foot = deck + STANDS
      for (const d of [-2.5, -0.85, 0.85, 2.5]) {
        const x = (z.x + d) * 100
        const top = y(z.x + d) + 12
        // Each stands in rings of its own, small ones that stay and one that goes out.
        g.strokeStyle = 'rgb(255 250 235)'
        g.lineWidth = 1.7
        const t = (time * 0.24 + hash(z.x + d)) % 1
        for (const [r, a] of [[11 + t * 24, 0.7 * (1 - t) * Math.min(1, t * 6)], [10.5, 0.8]] as const) {
          g.globalAlpha = a
          g.beginPath()
          g.ellipse(x + 0.5, foot, r, r * 0.26, 0, -0.35, Math.PI + 0.35)
          g.stroke()
        }
        g.globalAlpha = 1
        for (const [from, wide, a, b, colour] of [[-6, 12, 0, 1, '#7a4a2a'], [2, 4, 0, 1, '#5d3520'], [-4.4, 1.7, 0.2, 0.74, '#b27a45'], [-6, 12, 0, 0.2, '#4a2a1a'], [-6, 12, 0.8, 1, '#4d3021']] as const) {
          g.fillStyle = colour
          g.fillRect(x + from, mix(top, foot, a), wide, (foot - top) * (b - a))
        }
        g.strokeStyle = C.black
        g.lineWidth = 1.8
        g.beginPath()
        g.moveTo(x - 6, top)
        g.lineTo(x - 6, foot)
        g.quadraticCurveTo(x, foot + 3, x + 6, foot)
        g.lineTo(x + 6, top)
        g.stroke()
      }
      g.lineWidth = 1.8
      g.fillStyle = '#54301d'
      g.strokeStyle = C.black
      g.beginPath()
      for (let d = -4.1; d < 4.15; d += 0.2) g.lineTo((z.x + d) * 100, y(z.x + d) + 12)
      for (let d = 4.1; d > -4.15; d -= 0.2) g.lineTo((z.x + d) * 100, y(z.x + d) + 21)
      g.closePath()
      g.fill()
      g.stroke()
      for (let i = -14; i < 14; i++) slab(z.x + i * 0.3 + 0.01, z.x + (i + 1) * 0.3 - 0.01, hash(i) < 0.5 ? C.ochre : C.brown, 13)
    }
  }

  /** Keeps what stands on a bridge just now, and what is behind it, for the water in the next picture. */
  private keep(at: number, deck: number): void {
    const { cam, canvas, w, h, dpr, time } = this.stage
    const { wide } = bridge
    const level = cam.fy - (deck - STANDS / 100 - cam.y) * cam.scale
    const x = cam.fx + (at - wide / 2 - cam.x) * cam.scale
    if (level > h || x > w || x + wide * cam.scale < 0) return
    // As much as finds room in the water, twice over. Not as fine as the page: nobody shall be able to read in it.
    const high = Math.min(level, (h - level) * 1.75)
    const fine = Math.min(1, dpr / 2.2)
    const [cw, ch] = [Math.ceil(wide * cam.scale * fine), Math.ceil(high * fine)]
    if (cw < 2 || ch < 2) return
    const sheet = (bridge.sheet ??= document.createElement('canvas'))
    if (sheet.width !== cw || sheet.height !== ch) [sheet.width, sheet.height] = [cw, ch]
    const q = sheet.getContext('2d')!
    q.globalCompositeOperation = 'copy'
    q.drawImage(canvas, x * dpr, (level - high) * dpr, wide * cam.scale * dpr, high * dpr, 0, 0, cw, ch)
    // It runs out softly at both ends, and of what is higher than a rider only the bike's own load is seen well.
    q.globalCompositeOperation = 'destination-out'
    const [bike, metre, low] = [(cam.fx - x) * fine, cam.scale * fine, ch - 2.6 * cam.scale * fine]
    for (const [from, to, much, foot] of [[0.07 * cw, 0.24 * cw, 1, ch], [0.93 * cw, 0.76 * cw, 1, ch], [bike - 1.9 * metre, bike - 1.2 * metre, 0.86, low], [bike + 1.1 * metre, bike + 0.4 * metre, 0.86, low], [(w - x) * fine, (w - x) * fine - 0.7 * metre, 1, ch]] as const) {
      // The last of these is the edge of the page: in the next picture there will be a little more of the bridge.
      if (foot <= 0) continue
      const brush = q.createLinearGradient(from, 0, to, 0)
      brush.addColorStop(0, `rgb(0 0 0 / ${much})`)
      brush.addColorStop(1, 'rgb(0 0 0 / 0)')
      q.fillStyle = brush
      q.fillRect(0, 0, cw, foot)
    }
    Object.assign(bridge, { at, high: high / cam.scale, time })
  }

  /** Potholes hold last night's rain. They are drawn over the wheels, so the bike splashes through. */
  puddles(trip: Trip, weather: Weather): void {
    const { g, time } = this.stage
    const { road } = trip
    const [left, right] = this.stage.span(2)
    for (const z of road.hazards) {
      if (z.kind === 'planks' && z.x > left - 3 && z.x < right + 3) this.keep(z.x, road.y(z.x))
      if (z.kind !== 'hole' || z.x < left || z.x > right) continue
      const level = Math.min(road.y(z.x - 1.9), road.y(z.x + 1.9)) - 0.12
      g.beginPath()
      let a = Infinity
      let b = -Infinity
      for (let x = z.x - 1.9; x <= z.x + 1.9; x += 0.1) {
        if (road.y(x) >= level) continue
        g.lineTo(x * 100, -road.y(x) * 100)
        a = Math.min(a, x)
        b = Math.max(b, x)
      }
      if (b < a) continue
      g.closePath()
      g.globalAlpha = 0.86
      g.fillStyle = C.sky
      g.fill()
      g.globalAlpha = 1
      g.strokeStyle = C.black
      g.lineWidth = 1.8
      g.beginPath()
      g.moveTo(a * 100, -level * 100)
      g.lineTo(b * 100, -level * 100)
      g.stroke()
      for (const wheel of [trip.rear, trip.front]) {
        const x = wheel.getPosition().x
        if (x > a && x < b && trip.speed > 1.5 && hash(time * 60) < 0.8)
          for (let i = 0; i < 2; i++) weather.puff(x, level, (hash(time * 91 + i) - 0.4) * 3, 1.6 + trip.speed * 0.32 * hash(time * 53 + i), 0.5, 5, C.sky)
      }
    }
  }

  /** Whoever walks across: first those on the near side of the bike, or those beyond it. */
  animals(trip: Trip, near: boolean, sheep: (step: number, at: { x: number; y: number; size: number }) => boolean): void {
    const { stage, sprites } = this
    const { g, time } = stage
    const [left, right] = stage.span(2)
    for (const { hazard, progress } of trip.crossings) {
      if (hazard.x < left || hazard.x > right) continue
      const moving = progress > 0 && progress < 1
      const cross = (q: number, x: number, low: number, high: number, s: Sprite, big: number, small: number, hop: number, flock = 0, walks = moving && q > 0 && q < 1): void => {
        if (q < 0.55 !== near) return
        const y = trip.road.y(x) + mix(low, high, q) + (walks ? Math.abs(Math.sin(time * hop + x * 9)) * 0.05 : 0)
        if (flock && sheep(walks ? Math.floor(time * (flock > 7 ? 11 : 7) + flock) % 2 : 0, { x, y, size: mix(big, small, q) })) return
        put(g, this.coat.of(s), x * 100, -y * 100, 0, mix(big, small, q))
      }
      if (hazard.kind === 'buffalo') cross(progress, hazard.x - 0.3 + progress * 0.7, -1.15, 0.1, sprites.props.buffalo, 1.08, 0.86, 7)
      else {
        const flock = hazard.kind === 'sheep'
        const p = flock ? Math.min(1, (progress * LAMB.all) / LAMB.flock) : progress
        for (let k = 0; k < (flock ? 7 : 5); k++) cross(clamp(p * 1.28 - k * 0.07, 0, 1), hazard.x + 0.8 - k * 0.46 + p * 0.5, -0.8 - (k % 2) * 0.12, 0.1 + (k % 2) * 0.05, sprites.props.duck, 1.15, 0.92, 15, flock ? k + 1 : 0)
        if (!flock) continue
        const late = progress * LAMB.all - LAMB.comes
        const half = 0.5 * clamp(late / LAMB.runs, 0, 1)
        const rest = 0.5 * clamp((late - LAMB.runs - LAMB.looks) / LAMB.runs, 0, 1)
        cross(half + rest, hazard.x - 1.1 + (half + rest) * 0.5, -0.86, 0.12, sprites.props.duck, 0.74, 0.62, 21, 8, (half > 0 && half < 0.5) || (rest > 0 && rest < 0.5))
      }
    }
  }
}
