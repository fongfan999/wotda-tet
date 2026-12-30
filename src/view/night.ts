import { css, type Moment } from '../light.ts'
import type { Shine } from './landscape.ts'
import { TAU, type Stage } from './stage.ts'

/** Night is one more block, printed over everything, with holes cut in it for the lights. */
export class Night {
  private readonly lamp = document.createElement('canvas')
  private readonly l = this.lamp.getContext('2d')!
  private readonly halos = new Map<string, HTMLCanvasElement>()
  private readonly stage: Stage

  constructor(stage: Stage) {
    this.stage = stage
  }

  /** A soft round light of one colour, kept so that thirty of them cost next to nothing. */
  private halo(colour: string): HTMLCanvasElement {
    let c = this.halos.get(colour)
    if (c) return c
    c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const light = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    light.addColorStop(0, colour)
    light.addColorStop(0.35, colour + '99')
    light.addColorStop(1, colour + '00')
    g.fillStyle = light
    g.arc(64, 64, 64, 0, TAU)
    g.fill()
    // Two flat rings on the soft light: that is how a printer would do it.
    g.fillStyle = colour
    for (const [r, a] of [[0.62, 0.06], [0.3, 0.14]] as const) {
      g.globalAlpha = a
      g.beginPath()
      g.arc(64, 64, 64 * r, 0, TAU)
      g.fill()
    }
    this.halos.set(colour, c)
    return c
  }

  /** `more` may shine further light, in centimetres of the world, straight onto the night. */
  draw(m: Moment, shines: readonly Shine[], more?: (l: CanvasRenderingContext2D) => void): void {
    const { lamp, l, stage } = this
    const { g, w, h } = stage
    const plain = m.tint.every((v) => v > 254)
    if (plain && m.dark < 0.02) return
    const [lw, lh] = [Math.ceil(w / 5), Math.ceil(h / 5)]
    if (lamp.width !== lw || lamp.height !== lh) [lamp.width, lamp.height] = [lw, lh]
    l.setTransform(1, 0, 0, 1, 0, 0)
    l.globalCompositeOperation = 'source-over'
    l.globalAlpha = 1
    l.fillStyle = css(m.tint)
    l.fillRect(0, 0, lw, lh)
    if (m.dark > 0.02) {
      l.globalCompositeOperation = 'lighter'
      l.scale(lw / w, lh / h)
      for (const s of shines) {
        l.globalAlpha = Math.min(1, s.strength * m.dark)
        const tall = s.tall ?? s.r
        l.drawImage(this.halo(s.colour), s.x - s.r, s.y - tall, s.r * 2, tall * 2)
      }
      l.globalAlpha = 1
      if (more) {
        stage.world(l, lw / w)
        more(l)
      }
    }
    g.save()
    stage.page()
    g.globalCompositeOperation = 'multiply'
    g.imageSmoothingEnabled = true
    g.drawImage(lamp, 0, 0, w, h)
    // The air round a lamp shines too.
    if (m.dark > 0.02) {
      g.globalCompositeOperation = 'lighter'
      for (const s of shines) {
        if (s.tall) continue
        g.globalAlpha = 0.34 * s.strength * m.dark
        g.drawImage(this.halo(s.colour), s.x - s.r * 0.5, s.y - s.r * 0.5, s.r, s.r)
      }
    }
    g.restore()
  }
}
