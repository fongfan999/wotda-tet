import type { Sprite } from '../art/sprites.ts'
import type { Rgb } from '../light.ts'

const canvas = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w))
  c.height = Math.max(1, Math.ceil(h))
  return c
}
/** Coarse steps, so that a print is not dyed anew for every breath of dusk. */
const step = (c: Rgb, by: number): string => `rgb(${c.map((v) => Math.min(255, Math.round(v / by) * by)).join(' ')})`

/** Centimetres of paper a carver leaves uncut round a figure. */
const MARGIN = 1.6

/**
 * What the light of a place does to the bike and to everybody on the road. They are printed over once more with one thin colour, a little
 * brighter than the night round them, and lie on a margin of paper so that they stand out from whatever is behind.
 */
export class Coat {
  private dye = 'rgb(255 255 255)'
  private paper = 'rgb(255 255 255)'
  private readonly dyed = new WeakMap<Sprite, { colour: string; sprite: Sprite }>()
  private readonly cut = new WeakMap<Sprite, { colour: string; sprite: Sprite }>()
  /** How strongly the margin shows. */
  edge = 1

  wear(coat: Rgb, paper: Rgb, dark: number): void {
    this.dye = step(coat, 12)
    this.paper = step(paper, 16)
    this.edge = 1 - dark * 0.7
  }

  /** The print as it looks in this light. */
  of(s: Sprite): Sprite {
    if (this.dye === 'rgb(255 255 255)') return s
    const old = this.dyed.get(s)
    if (old?.colour === this.dye) return old.sprite
    const { width: w, height: h } = s.image
    const image = old?.sprite.image ?? canvas(w, h)
    const g = image.getContext('2d')!
    g.globalCompositeOperation = 'copy'
    g.drawImage(s.image, 0, 0)
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = this.dye
    g.fillRect(0, 0, w, h)
    // The dye has filled the paper as well: cut the figure out again.
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(s.image, 0, 0)
    const sprite = old?.sprite ?? { ...s, image }
    this.dyed.set(s, { colour: this.dye, sprite })
    return sprite
  }

  /** The paper under it. */
  under(s: Sprite): Sprite {
    const old = this.cut.get(s)
    if (old?.colour === this.paper) return old.sprite
    const m = MARGIN * s.px
    const [w, h] = [s.image.width + m * 2, s.image.height + m * 2]
    const image = old?.sprite.image ?? canvas(w, h)
    const g = image.getContext('2d')!
    if (!old) for (let i = 0; i < 12; i++) g.drawImage(s.image, m + Math.cos((i * Math.PI) / 6) * m, m + Math.sin((i * Math.PI) / 6) * m)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = this.paper
    g.fillRect(0, 0, w, h)
    const sprite = old?.sprite ?? { image, ox: s.ox + MARGIN, oy: s.oy + MARGIN, px: s.px }
    this.cut.set(s, { colour: this.paper, sprite })
    return sprite
  }
}
