import { rng, type Rng } from '../sim/rng.ts'

/**
 * Drawing in the manner of Đông Hồ folk prints: a few flat natural colours, each from its own block,
 * then one black block of hand-cut line on top, never perfectly in register.
 * Units are centimetres, y pointing down.
 */
export type Pt = readonly [number, number]
export type Path = readonly Pt[]

export const C = {
  /** Bamboo-leaf ash. */
  black: '#221a13',
  /** Red ochre from the hills. */
  red: '#c8402a',
  brick: '#a5341f',
  /** Sophora buds. */
  yellow: '#ecb13a',
  ochre: '#c98a2b',
  /** Verdigris, and its darker leaf. */
  green: '#5f8f5b',
  leaf: '#3f6d4a',
  /** Indigo. */
  blue: '#2f6483',
  sky: '#9dbfc0',
  /** Scallop shell. */
  white: '#fbf4e2',
  pink: '#e8a08a',
  skin: '#f0c08f',
  brown: '#94582f',
  grey: '#b9b09c',
  dark: '#4a3d31',
  paper: '#f3e7ca',
} as const

export const rect = (x: number, y: number, w: number, h: number, r = 2): Pt[] => {
  const k = Math.min(r, w / 2, h / 2)
  const corner = (cx: number, cy: number, a: number): Pt[] =>
    [0, 1, 2, 3].map((i) => [cx + k * Math.cos(a + (i * Math.PI) / 6), cy + k * Math.sin(a + (i * Math.PI) / 6)] as Pt)
  return [
    ...corner(x + w - k, y + k, -Math.PI / 2), ...corner(x + w - k, y + h - k, 0),
    ...corner(x + k, y + h - k, Math.PI / 2), ...corner(x + k, y + k, Math.PI),
  ]
}

export const oval = (cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2): Pt[] => {
  const full = Math.abs(to - from) > 6.28
  const n = Math.max(8, Math.ceil((Math.max(rx, ry) * Math.abs(to - from)) / 4))
  return Array.from({ length: full ? n : n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as Pt
  })
}

/** A smooth curve through the points (Catmull-Rom). */
export const curve = (pts: Path, closed = false, steps = 6): Pt[] => {
  const n = pts.length
  const at = (i: number): Pt => (closed ? pts[((i % n) + n) % n]! : pts[Math.min(n - 1, Math.max(0, i))]!)
  const out: Pt[] = []
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const f = (k: 0 | 1): number =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  if (!closed) out.push(pts[n - 1]!)
  return out
}

let grain: HTMLCanvasElement | undefined
/** Where the pigment did not quite take. */
export function grainTile(): HTMLCanvasElement {
  if (grain) return grain
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const r = rng(11)
  for (let i = 0; i < 1500; i++) {
    g.globalAlpha = 0.15 + r() * 0.6
    g.fillStyle = C.white
    const s = 0.3 + r() ** 3 * 2
    g.fillRect(r() * size, r() * size, s * (1 + r()), s)
  }
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.05 + r() * 0.09
    g.fillRect(r() * size - 40, r() * size, 30 + r() * 90, 0.8)
  }
  return (grain = c)
}

let streaks: HTMLCanvasElement | undefined
/** The rows a pine-needle brush leaves when the shell paste goes on the paper. */
export function streakTile(): HTMLCanvasElement {
  if (streaks) return streaks
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  const r = rng(5)
  for (let i = 0; i < 1500; i++) {
    const [w, x, y, h] = [30 + r() * 190, r() * 512 - 60, r() * 256, 0.5 + r() * 0.8]
    g.globalAlpha = 0.03 + r() * 0.09
    g.fillStyle = i % 3 ? '#fff8e8' : '#3a2c1c'
    for (const dx of [-512, 0, 512]) g.fillRect(x + dx, y, w, h)
  }
  return (streaks = c)
}

/** Colours along a brush, from 0 to 1. A colour may carry alpha: '#f3e7ca00'. */
export type Stops = readonly (readonly [at: number, colour: string])[]

/** The way from one colour to another. */
export const blend = (a: string, b: string, t: number): string => {
  const [x, y] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
  return '#' + x!.map((v, i) => Math.round(v + (y![i]! - v) * t).toString(16).padStart(2, '0')).join('')
}

/** What to paint so that it looks like `seen` once `tint` has been printed over it. Anything brighter than the tint cannot be had: make it a lamp. */
export const unmix = (seen: string, tint: string): string =>
  '#' + [1, 3, 5].map((i) => Math.min(255, Math.round((parseInt(seen.slice(i, i + 2), 16) * 255) / Math.max(1, parseInt(tint.slice(i, i + 2), 16)))).toString(16).padStart(2, '0')).join('')

/** A line is looked at every so many centimetres. */
const STEP = 2.4

/**
 * Round a line of changing width: out along one side, round the end, back along the other. One shape, where drawing every step by itself
 * would be hundreds of strokes.
 */
function outline(g: CanvasRenderingContext2D, X: readonly number[], Y: readonly number[], H: readonly number[]): void {
  const n = X.length
  const angle = (i: number): number => Math.atan2(Y[i + 1]! - Y[i]!, X[i + 1]! - X[i]!)
  const normal: number[] = new Array(n)
  const strip = (from: number, to: number): void => {
    const [a0, a1] = [angle(from), angle(to - 1)]
    g.moveTo(X[from]! + Math.sin(a0) * H[from]!, Y[from]! - Math.cos(a0) * H[from]!)
    for (let i = from + 1; i < to; i++) g.lineTo(X[i]! + Math.sin(normal[i]!) * H[i]!, Y[i]! - Math.cos(normal[i]!) * H[i]!)
    g.arc(X[to]!, Y[to]!, H[to]!, a1 - Math.PI / 2, a1 + Math.PI / 2)
    for (let i = to - 1; i > from; i--) g.lineTo(X[i]! - Math.sin(normal[i]!) * H[i]!, Y[i]! + Math.cos(normal[i]!) * H[i]!)
    g.arc(X[from]!, Y[from]!, H[from]!, a0 + Math.PI / 2, a0 + Math.PI * 1.5)
    g.closePath()
  }
  let from = 0
  let before = angle(0)
  for (let i = 1; i < n - 1; i++) {
    const after = angle(i)
    const turn = Math.atan2(Math.sin(after - before), Math.cos(after - before))
    const long = Math.min(Math.hypot(X[i]! - X[i - 1]!, Y[i]! - Y[i - 1]!), Math.hypot(X[i + 1]! - X[i]!, Y[i + 1]! - Y[i]!))
    // Round a sharp corner the inner side would fold over itself. So there it ends, and a new one begins.
    if (Math.abs(turn) * H[i]! > 0.8 * long) {
      strip(from, i)
      from = i
    } else normal[i] = before + turn / 2
    before = after
  }
  strip(from, n - 1)
}

export class Print {
  readonly g: CanvasRenderingContext2D
  private readonly r: Rng
  private readonly px: number
  private readonly tile: CanvasPattern
  private readonly brushed: CanvasPattern
  /** Set for printing a little at a time: what is still to be done, in order. */
  private todo: (() => void)[] | undefined

  /** `px` is how many canvas pixels one centimetre covers. */
  constructor(g: CanvasRenderingContext2D, px: number, seed = 1) {
    this.g = g
    this.px = px
    this.r = rng(seed)
    this.tile = g.createPattern(grainTile(), 'repeat')!
    this.tile.setTransform(new DOMMatrix().scale(1 / px))
    this.brushed = g.createPattern(streakTile(), 'repeat')!
    this.brushed.setTransform(new DOMMatrix().scale(1.6 / px))
  }

  /** From now on only make a list. `work` does what is on it. */
  queue(): this {
    this.todo = []
    return this
  }

  /** Print for about so many milliseconds. True once everything is done. */
  work(ms: number): boolean {
    const { todo } = this
    if (!todo) return true
    const until = performance.now() + ms
    let i = 0
    while (i < todo.length) {
      todo[i++]!()
      if (i % 4 === 0 && performance.now() > until) break
    }
    todo.splice(0, i)
    if (todo.length) return false
    this.todo = undefined
    return true
  }

  private do(what: () => void): this {
    this.todo ? this.todo.push(what) : what()
    return this
  }

  private trace(shape: Path): void {
    this.g.beginPath()
    shape.forEach(([x, y], i) => (i ? this.g.lineTo(x, y) : this.g.moveTo(x, y)))
  }

  /** One flat colour, a hair out of line with the black. */
  fill(colour: string, shape: Path, shift = 1): this {
    return this.do(() => {
      const { g } = this
      g.save()
      g.translate(0.9 * shift, 0.7 * shift)
      this.trace(shape)
      g.closePath()
      g.fillStyle = colour
      g.fill()
      g.globalAlpha *= 0.42
      g.fillStyle = this.tile
      g.fill()
      g.restore()
    })
  }

  /**
   * A colour brushed on with one side of the brush wet, the way the printers of Hàng Trống shade: from the point `from` to the
   * point `to`. Without them it runs from the top of the shape to its foot.
   */
  wash(stops: Stops, shape: Path, from?: Pt, to?: Pt, grain = 0.3): this {
    return this.do(() => {
      const { g } = this
      const ys = shape.map((q) => q[1])
      const [a, b] = from && to ? [from, to] : [[0, Math.min(...ys)] as const, [0, Math.max(...ys)] as const]
      const brush = g.createLinearGradient(a[0], a[1], b[0], b[1])
      for (const [at, colour] of stops) brush.addColorStop(at, colour)
      g.save()
      this.trace(shape)
      g.closePath()
      g.fillStyle = brush
      g.fill()
      if (grain) {
        g.globalAlpha *= grain
        g.fillStyle = this.tile
        g.fill()
      }
      g.restore()
    })
  }

  /** A large flat colour with the rows of the brush in it, for hills, walls, towers: anything big and without a line. */
  block(colour: string, shape: Path, rows = 0.45): this {
    return this.do(() => {
      const { g } = this
      g.save()
      this.trace(shape)
      g.closePath()
      g.fillStyle = colour
      g.fill()
      g.globalAlpha *= rows
      g.fillStyle = this.brushed
      g.fill()
      g.restore()
    })
  }

  /** A lens: thin at both ends. Bars of cloud, light on water, a ripple. */
  lens(x: number, y: number, w: number, h: number, colour: string, strength = 1): this {
    return this.do(() => {
      const { g } = this
      g.save()
      g.globalAlpha *= strength
      g.fillStyle = colour
      g.beginPath()
      g.moveTo(x - w / 2, y)
      g.quadraticCurveTo(x, y - h, x + w / 2, y)
      g.quadraticCurveTo(x, y + h, x - w / 2, y)
      g.fill()
      g.restore()
    })
  }

  /** A soft round light, for the sun behind haze or the air round a lamp. */
  glow(x: number, y: number, radius: number, colour: string, strength = 1): this {
    return this.do(() => {
      const { g } = this
      const light = g.createRadialGradient(x, y, 0, x, y, radius)
      light.addColorStop(0, colour)
      light.addColorStop(1, colour.slice(0, 7) + '00')
      g.save()
      g.globalAlpha *= strength
      g.fillStyle = light
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      g.restore()
    })
  }

  /** Whatever `what` prints stays inside the shape. */
  inside(shape: Path, what: () => void): this {
    this.do(() => {
      this.g.save()
      this.trace(shape)
      this.g.closePath()
      this.g.clip()
    })
    what()
    return this.do(() => this.g.restore())
  }

  /** Print `what` with its origin moved, and turned (radians) or stretched if you like. */
  at(x: number, y: number, what: () => void, angle = 0, sx = 1, sy = Math.abs(sx)): this {
    this.do(() => {
      this.g.save()
      this.g.translate(x, y)
      if (angle) this.g.rotate(angle)
      this.g.scale(sx, sy)
    })
    what()
    return this.do(() => this.g.restore())
  }

  /** Print `what` paler. Things that overlap show through each other. */
  faint(strength: number, what: () => void): this {
    this.do(() => {
      this.g.save()
      this.g.globalAlpha *= strength
    })
    what()
    return this.do(() => this.g.restore())
  }

  /** A line cut by hand: it swells, thins and wanders. */
  line(path: Path, width = 2, colour: string = C.black, closed = false): this {
    const { g, r } = this
    const [f0, f1] = [r() * 9, r() * 9, r() * 9] as const
    if (path.length < 2) return this
    return this.do(() => {
      const pts = closed ? [...path, path[0]!, path[1]!] : path
      let total = 0
      for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])
      const wave = (s: number, k: number): number => Math.sin(s * 0.13 + f0 + k) * 0.6 + Math.sin(s * 0.41 + f1 * k) * 0.4
      const step = Math.max(STEP, 2.2 / this.px)
      const wander = Math.min(0.55, width * 0.22)
      const half = (q: number): number => (width / 2) * (closed ? 1 : Math.min(1, 0.45 + Math.min(q, total - q) / (width * 2.4))) * (1 + 0.24 * wave(q * 1.3, 3))
      // The way the knife goes, and half the width of the cut at every step.
      const X: number[] = []
      const Y: number[] = []
      const H: number[] = []
      let s = 0
      let [px, py] = pts[0]!
      X.push(px + wave(0, 1) * wander)
      Y.push(py + wave(0, 2) * wander)
      H.push(half(0))
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i]!
        const d = Math.hypot(x - px, y - py)
        const n = Math.max(1, Math.round(d / step))
        for (let k = 1; k <= n; k++) {
          const q = s + (d * k) / n
          X.push(px + ((x - px) * k) / n + wave(q, 1) * wander)
          Y.push(py + ((y - py) * k) / n + wave(q, 2) * wander)
          H.push(half(q))
        }
        s += d
        px = x
        py = y
      }
      g.fillStyle = colour
      g.beginPath()
      outline(g, X, Y, H)
      g.fill()
    })
  }

  /** Colour, then its outline. */
  shape(colour: string, shape: Path, width = 2.2, ink: string = C.black): this {
    return this.fill(colour, shape).line(shape, width, ink, true)
  }

  lines(paths: readonly Path[], width = 1.4, colour: string = C.black): this {
    for (const p of paths) this.line(p, width, colour)
    return this
  }

  dot(x: number, y: number, radius: number, colour: string = C.black): this {
    return this.do(() => {
      this.g.fillStyle = colour
      this.g.beginPath()
      this.g.arc(x, y, radius, 0, Math.PI * 2)
      this.g.fill()
    })
  }

  text(words: string, x: number, y: number, size: number, colour: string = C.black, font = 'Phudu Variable', weight = 700): this {
    return this.do(() => {
      const { g } = this
      g.save()
      g.font = `${weight} ${size}px "${font}", sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = colour
      g.fillText(words, x, y)
      g.restore()
    })
  }

  /** The double swirl that Đông Hồ carvers put on a fat animal's flank. */
  swirl(x: number, y: number, r: number, colour: string = C.black, width = 1.7): this {
    // Two commas chase each other, one of them solid.
    const comma: Pt[] = []
    for (let i = 0; i <= 14; i++) comma.push([x + r * Math.sin((i / 14) * Math.PI), y - r * Math.cos((i / 14) * Math.PI)])
    for (let i = 1; i <= 8; i++) comma.push([x - (r / 2) * Math.sin((i / 8) * Math.PI), y + r / 2 + (r / 2) * Math.cos((i / 8) * Math.PI)])
    for (let i = 1; i < 8; i++) comma.push([x + (r / 2) * Math.sin((i / 8) * Math.PI), y - r / 2 + (r / 2) * Math.cos((i / 8) * Math.PI)])
    this.fill(colour, comma, 0.2)
    this.line(oval(x, y, r), width, colour, true)
    return this.dot(x, y + r * 0.5, r * 0.15, C.paper).dot(x, y - r * 0.5, r * 0.15, colour)
  }

  /** A five-petalled blossom. */
  blossom(x: number, y: number, r: number, colour: string = C.pink, turn = 0): this {
    for (let i = 0; i < 5; i++) {
      const a = turn + (i * Math.PI * 2) / 5
      this.shape(colour, oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.48), 0.9)
    }
    return this.dot(x, y, r * 0.3, C.yellow).dot(x, y, r * 0.12)
  }

  random(): number {
    return this.r()
  }
}
