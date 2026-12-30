import { put, type Sprites } from '../art/sprites.ts'
import type { Trip } from '../sim/trip.ts'
import type { Stage } from './stage.ts'

/** Seconds from your hand into your pocket. */
const FLIES = 0.42

/** The red envelopes over the road, and those you have just caught. */
export class Treats {
  private readonly stage: Stage
  private readonly sprites: Sprites
  private flying: { x: number; y: number; t: number; turn: number }[] = []
  /** Where they are counted, on the page. */
  purse = { x: 40, y: 60 }

  constructor(stage: Stage, sprites: Sprites) {
    this.stage = stage
    this.sprites = sprites
  }

  clear(): void {
    this.flying = []
  }

  catch(x: number, y: number): void {
    const at = this.stage.toPage(x, y)
    this.flying.push({ ...at, t: 0, turn: (this.flying.length % 2 ? 1 : -1) * 0.7 })
  }

  hang(trip: Trip): void {
    const { stage, sprites } = this
    const { g, time } = stage
    const [left, right] = stage.span(0.4)
    for (const [i, e] of trip.road.envelopes.entries()) {
      if (e.x < left) continue
      if (e.x > right) break
      if (trip.caught.has(i)) continue
      const y = trip.road.bed(e.x) + e.up + Math.sin(time * 3.2 + e.x * 1.3) * 0.035
      put(g, sprites.props.envelope, e.x * 100, -y * 100, Math.sin(time * 2.3 + e.x) * 0.09, 0.86)
    }
  }

  /** On the page, over everything else in the picture. */
  fly(dt: number): void {
    if (!this.flying.length) return
    const { g, cam } = this.stage
    this.flying = this.flying.filter((f) => (f.t += dt / FLIES) < 1)
    g.save()
    this.stage.page()
    for (const { x, y, t, turn } of this.flying) {
      const k = t * t * (3 - 2 * t)
      const size = (cam.scale / 100) * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 2.4)) - 0.5 * k)
      put(g, this.sprites.props.envelope, x + (this.purse.x - x) * k, y + (this.purse.y - y) * k - Math.sin(Math.PI * k) * 26, turn * Math.sin(Math.PI * k), size)
    }
    g.restore()
  }
}
