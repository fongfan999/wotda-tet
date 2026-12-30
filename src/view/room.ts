import { cut, type Sprite } from '../art/sprites.ts'
import { PAPERS } from '../cast/index.ts'
import { brightness, css, type Air, type Rgb } from '../light.ts'
import type { Stage } from './stage.ts'
import { smooth } from './stage.ts'

/** The rented room where it starts, at night, and the same room at dawn. It fills the page, whatever its shape. */
export class RoomPainter {
  private readonly stage: Stage
  private readonly sheets = new Map<string, Sprite>()
  private dawn = -1

  constructor(stage: Stage) {
    this.stage = stage
  }

  private sheet(name: string): Sprite {
    const { w, h, dpr } = this.stage
    const { w: cw, h: ch, under = 8, draw } = PAPERS.room.cuts[name]!
    const px = Math.min(Math.max(w / cw, h / ch) * dpr, 4096 / Math.max(cw, ch))
    const old = this.sheets.get(name)
    if (old && Math.abs(old.px / px - 1) < 0.2) return old
    const s = cut(px, cw, ch + under, cw / 2, ch, 1, draw)
    this.sheets.set(name, s)
    return s
  }

  /** It is getting light. */
  wake(): void {
    this.dawn = this.stage.time
  }

  /** Print the other picture while there is time. */
  ready(): void {
    this.sheet(this.shape + 'Dawn')
  }

  clear(): void {
    // Safari holds on to a canvas until it is made small.
    for (const s of this.sheets.values()) s.image.width = s.image.height = 0
    this.sheets.clear()
    this.dawn = -1
  }

  /** The colour behind the title, and that along the top of the page. */
  get air(): Air {
    const s = this.sheet(this.dawn < 0 ? this.shape : `${this.shape}Dawn`)
    if (this.tone?.of !== s) {
      const { image } = s
      const paper = image.getContext('2d')!
      const at = (x: number, y: number): Rgb => [...paper.getImageData(Math.round(image.width * x), Math.round(image.height * y), 1, 1).data].slice(0, 3) as unknown as Rgb
      const sky = at(this.shape === 'wide' ? 0.75 : 0.3, 0.16)
      this.tone = { of: s, sky: css(sky), bright: brightness(sky), top: css(at(0.5, 0.02)) }
    }
    const { sky, bright, top } = this.tone
    return { dark: this.dawn < 0 ? 1 : 0, sky, bright, top }
  }
  private tone: (Omit<Air, 'dark'> & { of: Sprite }) | undefined

  private get shape(): 'tall' | 'wide' {
    return this.stage.w > this.stage.h * 1.1 ? 'wide' : 'tall'
  }

  draw(): void {
    const { stage, shape, dawn } = this
    const { g, w, h } = stage
    stage.page()
    const { w: cw, h: ch } = PAPERS.room.cuts[shape]!
    const k = Math.max(w / cw, h / ch)
    const place = (name: string, alpha: number): void => {
      const s = this.sheet(name)
      g.globalAlpha = alpha
      // What does not fit goes, a little more of it at the foot: the title needs the top.
      g.drawImage(s.image, (w - cw * k) / 2, (h - ch * k) * 0.4, (s.image.width / s.px) * k, (s.image.height / s.px) * k)
    }
    const light = dawn < 0 ? 0 : smooth((stage.time - dawn) / 0.7)
    if (light < 1) place(shape, 1)
    if (light > 0) place(`${shape}Dawn`, light)
    g.globalAlpha = 1
  }
}
