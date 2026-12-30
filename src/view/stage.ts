/** The page, and where the camera stands. Everything that draws shares it. */
export class Stage {
  canvas: HTMLCanvasElement
  g: CanvasRenderingContext2D
  w = 0
  h = 0
  dpr = 1
  /** Seconds since the start. */
  time = 0
  /** Centre of attention in metres, where that sits on the page, and pixels per metre. */
  readonly cam = { x: 0, y: 0, lead: 0, fx: 0, fy: 0, scale: 0 }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.g = canvas.getContext('2d', { alpha: false })!
  }

  /** Draw on something else for a moment: a photograph. */
  lend(canvas: HTMLCanvasElement, g: CanvasRenderingContext2D, w: number, h: number, dpr: number): void {
    Object.assign(this, { canvas, g, w, h, dpr })
  }

  /** One unit is a pixel of the page. */
  page(g = this.g, dpr = this.dpr): void {
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  /** One unit is a centimetre of the world, y down. */
  world(g = this.g, dpr = this.dpr): void {
    const { cam } = this
    const k = (cam.scale * dpr) / 100
    g.setTransform(k, 0, 0, k, cam.fx * dpr - cam.x * 100 * k, cam.fy * dpr + cam.y * 100 * k)
  }

  /** The stretch of road in view, in metres. */
  span(margin = 0): [number, number] {
    const { cam, w } = this
    return [cam.x - cam.fx / cam.scale - margin, cam.x + (w - cam.fx) / cam.scale + margin]
  }

  /** The foot of the page, in centimetres of the world. */
  get bottom(): number {
    const { cam, h } = this
    return (-cam.y + (h - cam.fy) / cam.scale) * 100 + 10
  }

  /** The top of the page, likewise. */
  get top(): number {
    const { cam } = this
    return (-cam.y - cam.fy / cam.scale) * 100 - 10
  }

  toPage(x: number, y: number): { x: number; y: number } {
    const { cam } = this
    return { x: cam.fx + (x - cam.x) * cam.scale, y: cam.fy - (y - cam.y) * cam.scale }
  }
}

/** Pixels per metre of road while you ride. */
export const ridden = (w: number, h: number): number => Math.min(w / (w > h * 1.1 ? 12.5 : 8.2), 118)

export const TAU = Math.PI * 2
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
export const smooth = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k) }
/** The same scatter every frame, without remembering it. */
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** The furthest a wheel turns from one picture to the next, in radians. Its nine spokes are 0.7 apart. */
const FOLLOWS = 0.3
/** At full speed spokes seem to stand still, or to turn back, like the wheels of a coach in an old film. Here they never turn faster than the eye can follow. */
export class Rolls {
  private readonly all = new Map<string, { way: number; turned: number }>()

  clear(): void {
    this.all.clear()
  }

  /** How far a wheel has turned, clockwise, once it has rolled `way` times its own radius to the right. */
  turn(whose: string, way: number): number {
    const now = this.all.get(whose)
    if (!now) this.all.set(whose, { way, turned: 0 })
    else {
      now.turned += clamp(way - now.way, -FOLLOWS, FOLLOWS)
      now.way = way
    }
    return now?.turned ?? 0
  }
}
