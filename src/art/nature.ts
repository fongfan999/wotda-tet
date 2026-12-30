import type { Cut } from '../lands/land.ts'
import { rng } from '../sim/rng.ts'
import { C, curve, oval, type Path, type Print, type Pt } from './ink.ts'

/**
 * Hills, water, leaves and clouds, for every place along the road to share. All of it stands on y = 0 and is measured in
 * centimetres, y down.
 *
 * What is far has no black in it: a hill at the horizon is one colour a step darker than the sky, the next row has a thin line in a
 * dark shade of its own colour, and only what is near gets the black line, bare rock and leaves.
 */
export interface Tone {
  /** The side away from the sun, and the side that faces it. */
  shade: string
  light: string
  /** What the foot dissolves into: the colour of the air just above the horizon. */
  foot: string
  /** The colour of the line, and how thick it is. 0 for none. */
  ink: string
  width: number
  /** Bare rock, and the leaves that hold on to it. */
  rock?: string
  leaf?: string
}

/** A smooth range of hills from (-w/2, 0) to (w/2, 0). `rough` 0 is a sand dune, 1 a mountain. */
export function ridge(w: number, h: number, seed: number, peaks = 3, rough = 0.6): Pt[] {
  const r = rng(seed)
  const tops = Array.from({ length: peaks }, (_, i) => ({ at: ((i + 0.5) / peaks - 0.5 + (r() - 0.5) * 0.5 / peaks) * w * 0.8, wide: (w / peaks) * (0.42 + r() * 0.3), high: h * (0.55 + r() * 0.45) }))
  const most = Math.max(...tops.map((t) => t.high))
  const n = Math.max(24, Math.round(w / 16))
  const [a, b, c] = [r() * 9, r() * 9, r() * 9]
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = (i / n - 0.5) * w
    let y = 0
    for (const t of tops) y = Math.max(y, ((t.high * h) / most) * Math.exp(-(((x - t.at) / t.wide) ** 2)))
    y += rough * h * (0.03 * Math.sin(i * 0.9 + a) + 0.022 * Math.sin(i * 2.1 + b) + 0.014 * Math.sin(i * 4.3 + c))
    return [x, -Math.max(0, y) * Math.min(1, (0.5 - Math.abs(x / w)) * 7)]
  })
}

/** A limestone hill worn by rain: a few domes grown together, steep at the sides and round on top. */
export function karst(w: number, h: number, seed: number): Pt[] {
  const r = rng(seed)
  const domes = Array.from({ length: 2 + Math.floor(r() * 2) }, (_, i) => ({
    at: (i ? (r() - 0.5) * 0.62 : (r() - 0.5) * 0.14) * w, half: w * (i ? 0.2 + r() * 0.12 : 0.31 + r() * 0.06), high: h * (i ? 0.42 + r() * 0.36 : 1),
  }))
  const [a, b] = [r() * 6, r() * 6]
  const n = 48
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = (i / n - 0.5) * w
    let y = 0
    for (const d of domes) {
      const u = Math.abs(x - d.at) / (d.half * 1.32)
      if (u < 1) y = Math.max(y, d.high * (1 - u ** 2.6) ** 0.7)
    }
    return [x, -Math.max(0, y * (1 + 0.012 * Math.sin(i * 1.1 + a) + 0.01 * Math.sin(i * 2.3 + b))) * Math.min(1, (0.5 - Math.abs(x / w)) * 11)]
  })
}

/** The highest point of an outline. */
export const topOf = (line: Path): Pt => line.reduce((a, b) => (b[1] < a[1] ? b : a))

/**
 * Prints a hill inside its outline: the shaded colour, the lit colour cut along a crooked edge, bare rock, folds, leaves, mist at its
 * foot, and its line. `sun` is 1 with the light from the right, -1 from the left. `cuts` is how much the carver has worked on it.
 */
export function hill(p: Print, line: Path, tone: Tone, { seed = 1, sun = 1, cuts = 0, mist = 0.5 }: { seed?: number; sun?: 1 | -1; cuts?: number; mist?: number } = {}): void {
  const r = rng(seed * 31 + 7)
  const [tx, ty] = topOf(line)
  const [left, right] = [line[0]![0], line.at(-1)![0]]
  const [w, h] = [right - left, -ty]
  const height = (x: number): number => {
    const i = line.findIndex((q) => q[0] >= x)
    if (i < 1) return 0
    const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!]
    return -(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1))
  }
  p.fill(tone.shade, line, 0.5)
  p.inside(line, () => {
    // The lit side: every top has one, falling away from it in steps.
    const tops = line.filter((q, i) => i > 2 && i < line.length - 3 && q[1] < line[i - 2]![1] && q[1] <= line[i + 2]![1] && -q[1] > h * 0.3)
    for (const [x0, y0] of tops.length ? tops : [[tx, ty] as Pt]) {
      const edge: Pt[] = [[x0, y0 - 6]]
      let x = x0
      for (let k = 1; k <= 6; k++) edge.push([(x += (r() - 0.42) * sun * -h * 0.11), y0 * (1 - k / 6)])
      const reach = x0 + sun * Math.min(w, h * 0.95)
      p.fill(tone.light, [...curve(edge, false, 4), [reach + sun * h * 0.2, 0], [reach, y0 * 0.55], [x0 + sun * h * 0.34, y0 - 4]], 0)
    }
    if (tone.rock)
      for (let k = 0; k < cuts; k++) {
        // Spread over the whole face, a few large and the rest small.
        const cx = left + w * (0.14 + (0.72 * (k + 0.25 + r() * 0.5)) / cuts)
        const high = height(cx)
        if (high < h * 0.3) continue
        const big = k % 3 === 1 ? 1 : 0.55 + r() * 0.25
        cliff(p, cx, -high * (0.8 - r() * 0.26), h * 0.15 * big, high * (0.24 + r() * 0.14) * big, tone, r, sun)
      }
    // Folds fall from the edge the way a carver cuts them, a few long ones rather than many short.
    for (let k = 0; k < cuts * 1.8; k++) {
      const [x, y] = line[3 + Math.floor(r() * (line.length - 6))]!
      if (-y < h * 0.16) continue
      const drop = -y * (0.2 + r() * 0.4)
      const inn = -Math.sign(x - tx) * r() * h * 0.05
      p.line(curve([[x + inn, y + h * 0.03 + r() * h * 0.05], [x + inn * 1.7 + (r() - 0.5) * 12, y + drop * 0.5], [x + inn * 2.2 + (r() - 0.5) * 18, y + drop]]), Math.max(1, tone.width * 0.62), tone.ink)
    }
    if (tone.leaf)
      for (let k = 0; k < cuts * 9; k++) {
        const x = left + w * (0.05 + r() * 0.9)
        const y = -height(x) * (1 - r() ** 1.7 * 0.8) + 5
        const s = 5 + r() * 8
        p.line(curve([[x - s, y + s * 0.4], [x - s * 0.45, y - s * 0.45], [x + s * 0.4, y - s * 0.4], [x + s, y + s * 0.45]], false, 3), Math.max(1, tone.width * 0.6), tone.leaf)
      }
    if (mist) p.wash([[0, tone.foot + '00'], [1, tone.foot]], [[left - 9, -h * mist], [right + 9, -h * mist], [right + 9, 9], [left - 9, 9]], undefined, undefined, 0)
  })
  // Mist hides the foot of the line as well.
  if (tone.width) p.line(line.filter((q) => -q[1] > h * mist * 0.24), tone.width, tone.ink)
}

/**
 * Bare limestone where the forest has let go: a curtain of stone hanging from (cx, top), cut straight, with one side in the shade,
 * cracks from top to bottom, and a fringe of leaves over its edge.
 */
export function cliff(p: Print, cx: number, top: number, w: number, h: number, tone: Tone, r: () => number, sun: 1 | -1 = 1): void {
  const n = 5
  const edge: Pt[] = Array.from({ length: n + 1 }, (_, i): Pt => [cx + (i / n - 0.5) * w + (r() - 0.5) * w * 0.08, top + Math.abs(i / n - 0.45) * h * 0.3 + r() * h * 0.1])
  const foot: Pt[] = []
  // The foot hangs in strips of different lengths.
  for (let i = n; i > 0; i--) {
    const [x0, x1] = [edge[i]![0], edge[i - 1]![0]]
    const y = top + h * (0.5 + r() * 0.5)
    foot.push([x0 + (x1 - x0) * 0.08, y], [x0 + (x1 - x0) * 0.86, y + h * 0.05])
  }
  const face = [...edge, ...foot]
  p.fill(tone.rock!, face, 0.5)
  p.inside(face, () => {
    const s = cx - sun * w * 0.5
    p.faint(0.42, () => p.fill(tone.shade, [[s, top - 9], [s + sun * w * 0.26, top - 9], [s + sun * w * 0.2, top + h * 0.4], [s + sun * w * 0.31, top + h * 0.7], [s + sun * w * 0.22, top + h * 1.1], [s, top + h * 1.1]], 0))
  })
  const thin = Math.max(1, tone.width * 0.55)
  for (let i = 1; i < n; i++) {
    const [x, y] = edge[i]!
    const long = h * (0.34 + r() * 0.44)
    p.line([[x, y + 4], [x + (r() - 0.5) * 5, y + long * 0.45], [x + (r() - 0.5) * 7, y + long]], thin, tone.ink)
    if (r() < 0.6) p.line([[x + w * 0.02, y + long * 0.5], [x + w * 0.1, y + long * 0.56]], thin, tone.ink)
  }
  // Leaves hang over the top of it.
  if (tone.leaf)
    for (let i = 0; i < n * 2; i++) {
      const x = cx + (i / (n * 2 - 1) - 0.5) * w * 1.1
      const y = top + Math.abs(i / (n * 2 - 1) - 0.45) * h * 0.3
      const q = 7 + r() * 6
      p.fill(tone.shade, leafy(x, y, q, q * 0.72, 5), 0.3)
      p.line(curve([[x - q, y + q * 0.2], [x - q * 0.4, y - q * 0.7], [x + q * 0.5, y - q * 0.7], [x + q, y + q * 0.2]], false, 3), thin, tone.leaf)
    }
}

/** A leafy outline round a centre: tree crowns, bushes. */
export const leafy = (cx: number, cy: number, rx: number, ry: number, n = 11): Pt[] =>
  curve(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2
    const k = i % 2 ? 0.88 : 1.02
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as Pt
  }), true, 3)

/** Little cut leaves scattered over a crown. */
export function leaves(p: Print, cx: number, cy: number, rx: number, ry: number, n: number, colour: string = C.leaf, width = 1.8): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.399
    const d = Math.sqrt((i + 0.5) / n) * 0.84
    const [x, y] = [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]
    p.line(curve([[x - 7, y + 2], [x, y - 3], [x + 7, y + 1]], false, 3), width, colour)
  }
}

/** How a tree grows. */
export interface TreeLook {
  trunk?: string
  /** The dark of the crown, its colour, and where the sun falls. */
  shade?: string
  leaf?: string
  lit?: string
  ink?: string
  width?: number
  seed?: number
  /** How broad the crown is for its height: 0.6 slim, 1 round, 1.6 an umbrella. */
  broad?: number
  sun?: 1 | -1
  /** Flowers or fruit in the leaves. */
  dots?: string
}

/** A broad-leaved tree `h` tall: a trunk that forks, and a crown of clumps, each with its own light. */
export function tree(p: Print, h: number, look: TreeLook = {}): void {
  const { trunk = C.brown, shade = C.leaf, leaf = C.green, lit = '#a9ad4e', ink = C.black, width = 2.4, seed = 1, broad = 1, sun = 1, dots } = look
  const r = rng(seed * 97 + 5)
  const t = h * 0.036
  const wide = h * 0.33 * broad
  const [low, high] = [h * 0.5, h * 0.94]
  const clumps: [number, number, number][] = []
  const count = Math.round(5 + broad * 2)
  for (let i = 0; i < count; i++) {
    const q = count > 1 ? i / (count - 1) : 0.5
    const x = (q - 0.5) * 2 * wide * 0.74
    const lift = Math.sin(q * Math.PI)
    clumps.push([x + (r() - 0.5) * wide * 0.2, -low - (high - low) * (0.12 + lift * 0.42 + (i % 2) * 0.22 * lift), h * (0.115 + lift * 0.05 + r() * 0.02)])
  }
  clumps.sort((a, b) => a[1] - b[1])
  // Trunk and boughs, then the dark of the crown behind them.
  for (const [x, y, s] of clumps) p.fill(shade, leafy(x, y, s * 1.16, s, 8), 0.5)
  p.shape(trunk, curve([[-t * 1.7, 0], [-t * 0.9, -h * 0.14], [-t * 0.7, -h * 0.4], [-t * 1.3, -h * 0.56], [t * 1.3, -h * 0.56], [t * 0.7, -h * 0.4], [t * 0.9, -h * 0.14], [t * 1.9, 0]], true, 5), width, ink)
  for (const [x, y] of clumps.slice(-4)) {
    const bough = curve([[0, -h * 0.4], [x * 0.35, -h * 0.5], [x * 0.8, y + h * 0.04]], false, 5)
    p.line(bough, t * 0.8 + width * 1.6, ink).line(bough, t * 0.8, trunk)
  }
  for (const [x, y, s] of clumps) {
    const round = leafy(x, y, s * 1.12, s * 0.94, 8)
    p.fill(leaf, round, 0.5)
    p.inside(round, () => p.fill(lit, leafy(x + sun * s * 0.36, y - s * 0.42, s * 0.82, s * 0.62, 7), 0.3))
    // The line is heaviest on the side in the shade.
    p.line(round, width, ink, true)
    leaves(p, x, y + s * 0.1, s * 0.94, s * 0.72, Math.round(5 + s / 7), shade, width * 0.72)
    if (dots) for (let k = 0; k < 6; k++) p.shape(dots, oval(x + (r() - 0.5) * s * 1.5, y + (r() - 0.5) * s * 1.1, h * 0.011 + 1.5), width * 0.5, ink)
  }
}

/** A round bush on y = 0, `w` wide. */
export function bush(p: Print, w: number, { shade = C.leaf, leaf = C.green, lit = '#a9ad4e', ink = C.black, width = 2.2, seed = 1, dots }: TreeLook = {}): void {
  const r = rng(seed * 57 + 11)
  for (const [x, s] of [[-0.27, 0.2], [0.26, 0.22], [0, 0.29]] as const) {
    const [cx, cy, q] = [x * w, -s * w * 0.8, s * w]
    const round = leafy(cx, cy, q * 1.15, q * 0.9, 8)
    p.fill(leaf, round, 0.4)
    p.inside(round, () => p.fill(lit, leafy(cx + q * 0.35, cy - q * 0.42, q * 0.8, q * 0.55, 6), 0.3))
    p.line(round, width, ink, true)
    leaves(p, cx, cy, q, q * 0.7, 6, shade, width * 0.75)
    if (dots) for (let k = 0; k < 5; k++) p.shape(dots, oval(cx + (r() - 0.5) * q * 1.6, cy + (r() - 0.5) * q, 3.4), width * 0.5, ink)
  }
}

/** The little rolled clouds of temple carving and folk prints, `w` wide, standing on y = 0. */
export function cloud(p: Print, w: number, colour: string = C.white, ink: string = C.black, width = 2.4): void {
  const k = w / 2
  const outline = curve([[-k, -8], [-k * 0.86, -24], [-k * 0.5, -24], [-k * 0.36, -46], [0, -54], [k * 0.3, -40], [k * 0.52, -44], [k * 0.72, -26], [k * 0.94, -22], [k, -8], [k * 0.4, -5], [-k * 0.4, -5]], true)
  p.fill(colour, outline, 0.4)
  if (!width) return
  p.line(outline, width, ink, true)
  p.line(curve([[-k * 0.3, -18], [-k * 0.18, -34], [k * 0.02, -36], [k * 0.08, -24], [-k * 0.03, -20], [-k * 0.08, -27]]), width * 0.8, ink)
  p.line(curve([[k * 0.36, -14], [k * 0.44, -27], [k * 0.6, -26], [k * 0.6, -17], [k * 0.52, -17]]), width * 0.7, ink)
  p.line(curve([[-k * 0.8, -12], [-k * 0.72, -20], [-k * 0.58, -17]]), width * 0.7, ink)
}

/** A long bank of mist or cloud with rolled tops, flat underneath, `w` wide and about `h` high. */
export function bank(p: Print, w: number, h: number, seed: number, colour: string, ink: string = C.black, width = 2, foot = colour): void {
  const r = rng(seed)
  const tops: Pt[] = [[-w / 2, 0]]
  const rolls: [number, number, number][] = []
  for (let x = -w / 2; x < w / 2 - h * 0.4; ) {
    const s = h * (0.34 + r() * 0.3)
    const mid = 1 - Math.abs((x + s) / (w / 2)) ** 2
    const y = -h * (0.3 + 0.62 * mid * (0.6 + r() * 0.4))
    for (let k = 0; k <= 6; k++) tops.push([x + s * (1 - Math.cos((k / 6) * Math.PI)), y - Math.sin((k / 6) * Math.PI) * s * 0.7])
    rolls.push([x + s, y - s * 0.02, s * 0.42])
    x += s * 1.72
  }
  tops.push([w / 2, 0])
  p.wash([[0, colour], [0.55, colour], [1, foot]], tops, undefined, undefined, 0.2)
  if (!width) return
  p.line(tops.slice(1, -1), width, ink)
  for (const [x, y, s] of rolls) p.line(curve([[x + s, y + s * 0.5], [x + s * 0.7, y - s * 0.5], [x - s * 0.3, y - s * 0.6], [x - s * 0.7, y + s * 0.2], [x - s * 0.1, y + s * 0.6], [x + s * 0.2, y + s * 0.1]]), width * 0.8, ink)
}

/** The four colours of a cloud: where the light falls, what its foot sinks into, its side in the shade, and what is cut into it. */
export interface Fleece { light: string; foot: string; shade: string; line: string }

/** A head of cloud: its middle, half its width, and 1 or -1 if it is rolled up inside, to the right or to the left. */
export type Head = readonly [x: number, y: number, k: number, rolled?: 1 | -1]

/** A cut the way a gouge makes it: it begins thin, swells to `width` and runs out thin. */
const gouge = (pts: Path, width: number): Pt[] => {
  const [there, back]: [Pt[], Pt[]] = [[], []]
  const n = pts.length - 1
  pts.forEach(([x, y], i) => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n, i + 1)]!]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const half = (width / 2) * (0.3 + Math.sin(Math.min(1, (i / n) * 3) * 1.571) * 0.9 * (1 - (i / n) * 0.6))
    const [nx, ny] = [(-(b[1] - a[1]) / d) * half, ((b[0] - a[0]) / d) * half]
    there.push([x + nx, y + ny])
    back.unshift([x - nx, y - ny])
  })
  return [...there, ...back]
}

/**
 * Heads of cloud heaped on y = 0, the lower ones in front, the way they are carved for the sea of cloud at Hải Vân: white on top, the
 * shade a narrow moon on the right, and one cut inside, rolled up in a few of them. Under y = 0 it goes on: cut it off or let it fade.
 */
export function billows(p: Print, heads: readonly Head[], { light, foot, shade, line }: Fleece): void {
  for (const [x, y, k, rolled] of [...heads].sort((a, b) => a[1] - b[1])) {
    p.fill(shade, oval(x + k * 0.05, y + k * 0.03, k * 1.01, k * 0.72), 0)
    p.wash([[0, light], [0.34, light], [1, foot]], oval(x - k * 0.02, y + k * 0.03, k * 0.97, k * 0.7), [0, y - k * 0.68], [0, y + k * 0.32], 0.15)
    if (!rolled) {
      if (k > 24) p.fill(line, gouge(oval(x - k * 0.05, y + k * 0.06, k * 0.76, k * 0.52, -2.8, -1), Math.max(1.6, k * 0.03)), 0)
      continue
    }
    p.fill(line, gouge(Array.from({ length: 49 }, (_, i): Pt => {
      const [a, r] = [-2.6 + (i / 48) * 9.3, k * (0.72 * (1 - i / 48) ** 1.12 + 0.045)]
      return [x - k * 0.03 + rolled * Math.cos(a) * r, y - k * 0.06 + Math.sin(a) * r * 0.7]
    }), Math.max(1.8, k * 0.031)), 0)
  }
}

/** Banks of cloud put together by hand, for `billows`: one with a high top, a broad one with two, a long one of many small heads, and a low one. */
export const BANKS: Readonly<Record<'high' | 'broad' | 'long' | 'low', { w: number; h: number; heads: readonly Head[] }>> = {
  high: {
    w: 720, h: 190,
    heads: [[-96, -118, 76, 1], [22, -104, 64], [-196, -82, 58], [128, -78, 60], [-36, -66, 84], [-148, -50, 74], [84, -44, 78], [-258, -40, 50], [214, -38, 56],
      [-92, -10, 92], [30, -4, 88], [-212, -4, 70], [160, -4, 74], [-306, 2, 40], [262, 0, 50], [322, 4, 26]],
  },
  broad: {
    w: 740, h: 170,
    heads: [[110, -92, 72], [-20, -98, 58], [204, -66, 56], [-118, -72, 62, 1], [52, -50, 80], [-60, -40, 76], [160, -34, 70], [-196, -40, 54], [268, -28, 46],
      [-130, -4, 82], [-10, 0, 90], [108, -4, 84], [220, -2, 66], [-244, 0, 60], [308, 4, 38], [-320, 4, 34]],
  },
  long: {
    w: 900, h: 150,
    heads: [[-250, -78, 54], [-170, -88, 60, -1], [196, -84, 56], [-70, -66, 52], [272, -58, 46], [20, -58, 58], [112, -62, 60], [-318, -42, 46], [-120, -30, 66], [340, -26, 40],
      [-220, -28, 62], [60, -26, 68], [176, -30, 66], [266, -14, 56], [-20, -8, 70], [-300, -4, 58], [-160, 0, 74], [110, 0, 76], [212, 0, 70], [320, 2, 54], [-378, 2, 44], [390, 4, 32], [-424, 4, 24]],
  },
  low: {
    w: 660, h: 104,
    heads: [[-84, -44, 52], [40, -50, 56, -1], [140, -34, 46], [-150, -4, 56], [-30, -4, 74], [88, -2, 70], [194, -2, 50], [-236, 0, 42], [262, 3, 30], [-296, 4, 22]],
  },
}

/** Thin mist that hangs in trees and round towers: cloud heads above, and below nothing at all. Show it pale. */
export const MIST: Cut = {
  w: 560, h: 58, under: 10,
  draw: (p) => {
    const heads = [[-226, 4, 34, 13], [-178, 2, 42, 26], [-124, 2, 40, 38], [-76, 2, 38, 27], [-24, 2, 48, 46], [34, 2, 42, 33], [84, 2, 40, 41], [138, 2, 42, 27], [190, 3, 38, 19], [232, 4, 30, 10]] as const
    const top: Pt[] = []
    for (let x = -260; x <= 262; x += 2) top.push([x, Math.min(5, ...heads.map(([cx, cy, rx, ry]) => (Math.abs(x - cx) < rx ? cy - ry * Math.sqrt(1 - ((x - cx) / rx) ** 2) : 5)))])
    p.wash([[0, '#fffaf0'], [0.3, '#fcf6e8f0'], [0.62, '#faf4e48c'], [1, '#faf4e400']], [...top, [262, 8], [-260, 8]], [0, -44], [0, 7], 0.12)
    for (const [cx, cy, rx, ry] of heads) if (ry > 24) p.line(oval(cx - 2, cy + 3, rx * 0.72, ry * 0.7, -2.75, -1.15), 1.7, '#c9c4ac')
  },
}

// The mouth of a cave, from inside -------------------------------------------------------------------------

/** So far under the top of the page the arch has come down to the wall, so far it reaches out into the light, and so high is one length of the wall. */
const [DOWN, OUT, LENGTH_OF_WALL] = [300, 336, 340]
/** The dark in there. */
export const BLACK = '#050b0a'
/** The pieces are wider on the right of the wall than on the left. So much of it lies beside the middle of the paper. */
const MIDDLE = 60
/** The underside of the arch, `x` to the right of the wall. */
const arch = (x: number): number => (DOWN + 40) * (1 - (Math.max(0, x) / OUT) ** 0.556) - 40
/** One length of the wall: shelves of dripstone, each hanging out a little over what is under it. The next one fits on below. */
const SHELVES: Path = [[0, 300], [-3, 322], [2, 346], [14, 372], [27, 392], [31, 404], [26, 412], [21, 424], [17, 411], [8, 412], [4, 428], [0, 414], [-10, 424], [-17, 452], [-16, 486],
  [-8, 516], [6, 540], [17, 556], [18, 565], [12, 568], [8, 580], [4, 569], [-5, 573], [-11, 592], [-9, 616]]
const wall = curve([0, 1].flatMap((n) => SHELVES.map(([x, y]): Pt => [x, y + n * LENGTH_OF_WALL])), false, 4)

/** The edge of the arch from its outer end down to the wall, with what ten thousand years of rain have hung on it. */
const dripping = (seed: number, long: number): Pt[] => {
  const r = rng(seed)
  const teeth: { x: number; w: number; h: number }[] = []
  for (let x = 34; x < OUT + 20;) {
    const big = r() < 0.34
    const half = big ? 17 + r() * 17 : 6 + r() * 8
    teeth.push({ x: x + half, w: half, h: long * (big ? 0.5 + r() * 0.6 : 0.12 + r() * 0.36) * Math.min(1, 0.45 + x / 190) })
    x += half * (1.15 + r() * 0.9)
  }
  return Array.from({ length: Math.floor((OUT + 16) / 2.5) }, (_, i): Pt => {
    const x = OUT + 20 - i * 2.5
    return [x, arch(x) + teeth.reduce((m, t) => (Math.abs(x - t.x) < t.w ? Math.max(m, t.h * (1 - Math.abs(x - t.x) / t.w) ** 1.7) : m), 0)]
  })
}

/** The leaf of a fern in one piece, from its foot at x, y: it sets out in the direction `turn` and bends by `bend` on its way. */
export const frond = (x: number, y: number, long: number, turn: number, bend: number, wide = 0.17): Pt[] => {
  const n = Math.max(12, Math.round(long / 4.6))
  const step = long / n
  const rib: [x: number, y: number, a: number][] = [[x, y, turn]]
  for (let i = 1; i <= n; i++) {
    const [px, py] = rib[i - 1]!
    const a = turn + bend * (i / n) ** 1.4
    rib.push([px + Math.cos(a) * step, py + Math.sin(a) * step, a])
  }
  const side = (way: 1 | -1): Pt[] => rib.slice(2, n).flatMap(([px, py, a], i): Pt[] => {
    const t = (i + 2) / n
    const l = long * wide * Math.min(1, (t * 5) ** 0.7) * (1 - t ** 2.2) + 2
    const d = a + way * (1.42 - t * 0.55)
    const [ux, uy, vx, vy] = [Math.cos(d) * l, Math.sin(d) * l, Math.cos(a) * step, Math.sin(a) * step]
    return [[px - vx * 0.34, py - vy * 0.34], [px + ux * 0.62 - vx * 0.22, py + uy * 0.62 - vy * 0.22], [px + ux + vx * 0.4, py + uy + vy * 0.4], [px + ux * 0.6 + vx * 0.42, py + uy * 0.6 + vy * 0.42], [px + vx * 0.4, py + vy * 0.4]]
  })
  const [ex, ey] = rib[n]!
  return [...side(-1), [ex, ey], ...side(1).reverse()]
}

/** Ferns that hang over the edge: x, y, the direction they lean, how many leaves, how long. Those in the light first, those in the shade before them. */
type Clump = readonly [x: number, y: number, lean: number, n: number, long: number]
function ferns(p: Print, clumps: readonly Clump[], seed: number, lit: boolean): void {
  const r = rng(seed)
  for (const [x, y, lean, n, long] of clumps)
    for (let k = 0; k < n; k++) {
      const turn = lean + ((k + 0.5) / n - 0.5) * 1.5 + (r() - 0.5) * 0.3
      const colour = lit ? (r() < 0.6 ? '#b9c96a' : '#93b45c') : r() < 0.42 ? '#2f6e4a' : '#17392d'
      p.fill(colour, frond(x + (r() - 0.5) * 10 + (lit ? 5 : -5), y + (lit ? 3 : -3), long * (0.6 + r() * 0.5) * (lit ? 1.12 : 0.92), turn, (Math.PI / 2 - turn) * (0.55 + r() * 0.35)), 0)
    }
}

/** A nest fern: broad straps round a nest full of rain and fallen leaves. It holds on to every cliff from here to the north. */
function nest(p: Print, x: number, y: number): void {
  const strap = (long: number, turn: number, bend: number, wide: number): readonly [leaf: Pt[], rib: Pt[]] => {
    const n = 14
    const rib: [x: number, y: number, a: number][] = [[x, y, turn]]
    for (let i = 1; i <= n; i++) {
      const [px, py] = rib[i - 1]!
      const a = turn + bend * (i / n) ** 1.8
      rib.push([px + (Math.cos(a) * long) / n, py + (Math.sin(a) * long) / n, a])
    }
    const side = (way: 1 | -1): Pt[] => rib.map(([px, py, a], i) => {
      const half = wide * Math.sin(Math.PI * (0.07 + 0.93 * (i / n)) ** 0.75) * (1 + Math.sin(i * 1.7 + turn) * 0.09)
      return [px - Math.sin(a) * half * way, py + Math.cos(a) * half * way]
    })
    return [[...side(1), ...side(-1).reverse()], rib.slice(1, -1).map(([px, py]): Pt => [px, py])]
  }
  for (const [long, turn, bend, colour, rib] of [
    [92, -2.7, -1.5, '#2a6a48', '#5f9c5c'], [86, -0.35, 1.5, '#8fb455', '#d3dd8a'], [80, -2.15, -1.2, '#2f7450', '#6aa564'], [96, -0.75, 1.6, '#a4bf5c', '#dfe598'],
    [78, -1.72, -0.7, '#3f8653', '#83b869'], [90, -1.2, 1.35, '#5c9c55', '#b5cd78'], [52, -1.5, 0.5, '#86b05a', '#cfdc88'],
  ] as const) {
    const [leaf, line] = strap(long, turn, bend, 10.5)
    p.fill(colour, leaf, 0).line(line, 1.5, rib)
  }
}

/** It was fast asleep. Now somebody has let the day in, and it holds a wing before its eyes. */
function bat(p: Print, x: number, y: number): void {
  p.at(x, y, () => {
    const [fur, skin, lit] = ['#6b4a42', '#33262e', '#e6bf9c']
    p.lines([[[-4, -3], [-4, 6]], [[4, -3], [4, 6]]], 2.4, skin)
    // The light falls on it from the right. Its head is at the lower end, and the ears lower still.
    p.fill(lit, oval(2, 15, 9.6, 13), 0).fill(fur, oval(0, 15, 9.4, 13), 0)
    for (const s of [-1, 1]) p.fill(skin, [[s * 1.6, 37], [s * 8.4, 52], [s * 9.4, 34]], 0).fill('#c98a78', [[s * 3.8, 38], [s * 7.6, 47.5], [s * 7.8, 36]], 0)
    p.fill(lit, oval(1.8, 32.5, 9, 8.4), 0).fill(fur, oval(0, 32.5, 9, 8.2), 0)
    p.line(curve([[-3, 27.4], [0, 25.6], [3, 27.4]]), 1.5, '#f6e2cc')
    // One wing folded along its side, the other one across the eyes.
    p.fill(skin, curve([[-9, 4], [-15, 17], [-11, 33], [-5, 22], [-4, 8]], true), 0)
    p.fill(skin, curve([[8, 4], [16, 13], [16.5, 28], [9, 38], [-10, 36.5], [-8, 30.5], [5, 28.5], [7.4, 18]], true), 0)
    p.lines([[[9, 6], [14, 28]], [[14, 28], [-7, 34]], [[14, 28], [7, 21]]], 1.5, '#8d666a')
  })
}

/** What the arch and the wall are printed in, from the edge in the light to the dark inside: each block a hand further in. */
const DEEPER = [['#4f8069', 5, 2], ['#2f5c4c', 24, 13], ['#1c3f35', 56, 34], ['#0f2620', 100, 68]] as const
/** Between two heights nothing but this: the next piece goes on where this one ends, and a finger's breadth of it lies over the next. */
const between = (p: Print, top: number, foot: number, what: () => void): void => void p.inside([[-500, top], [500, top], [500, foot + 3], [-500, foot + 3]], what)
const rocks = (p: Print, edge: Path): void => {
  const foot = edge.at(-1)![1]
  const moved = (dx: number, dy: number): Pt[] => edge.map(([x, y]) => [x - dx, y - dy])
  p.fill('#eef0cf', [...edge, ...moved(16, 10).reverse()], 0)
  for (const [colour, dx, dy] of DEEPER) p.block(colour, [...moved(dx, dy), [-240, foot], [-240, -60], [OUT + 40, -60]], 0.3)
}
/** Nothing but black. */
const black = (p: Print, edge: Path): void => {
  const own = edge.map(([x, y]): Pt => [x * 0.86 - 126 - Math.sin(((y - DOWN) / LENGTH_OF_WALL) * Math.PI * 2) * 13, y - 40])
  const inner = own.map(([x, y]): Pt => [x - 5, y - 2])
  p.fill('#2a5144', [...own, ...[...inner].reverse()], 0)
  p.wash([[0, BLACK], [1, BLACK]], [...inner, [-300, inner.at(-1)![1]], [-300, -60], [OUT, -60]], undefined, undefined, 0)
}
const lower = wall.filter(([, y]) => y < DOWN + 180)

/**
 * The rim of a cave as you see it from inside, with the day behind it: hung up by the top of the page, `x` = 0 where its wall comes down.
 * `lip`, under it a length of `wall` and as many of `wall2` as it takes, then the same in black, `dark` and `deep`, for the rock that is nearer.
 */
export const MOUTH: Readonly<Record<'lip' | 'wall' | 'wall2' | 'dark' | 'deep', Cut>> = {
  lip: {
    w: 740, h: 1, under: 400, draw: (p) => void p.at(-MIDDLE, 0, () => {
      const clumps: Clump[] = [[312, -16, 1.3, 3, 78], [276, 4, 1.1, 4, 96], [226, 34, 1.2, 3, 84], [124, 98, 1.1, 4, 88], [62, 158, 0.9, 4, 104], [34, 200, 0.8, 3, 70]]
      ferns(p, clumps, 21, true)
      between(p, -20, DOWN, () => rocks(p, [...dripping(5, 124), ...lower]))
      ferns(p, clumps, 33, false)
      // A few roots have found nothing to hold on to.
      p.lines([[266, 14, 150], [270, 12, 96], [148, 82, 118], [98, 118, 92]].map(([x, y, h]) => curve([[x!, y!], [x! + 5, y! + h! * 0.4], [x! - 3, y! + h! * 0.75], [x! + 2, y! + h!]])), 1.7, '#20483a')
      bat(p, 190, 147)
    }),
  },
  wall: {
    w: 620, h: 1, under: 500, draw: (p) => void p.at(-MIDDLE, -DOWN, () => {
      const clumps: Clump[] = [[-10, 478, -0.1, 4, 74], [14, 548, -0.2, 4, 88]]
      ferns(p, clumps, 7, true)
      between(p, DOWN, DOWN + LENGTH_OF_WALL, () => rocks(p, [[4, 220], ...wall]))
      ferns(p, clumps, 12, false)
      nest(p, 20, 397)
    }),
  },
  wall2: {
    w: 620, h: 1, under: 500, draw: (p) => void p.at(-MIDDLE, -DOWN, () => {
      const clumps: Clump[] = [[24, 390, -0.4, 5, 98], [-6, 324, 0, 3, 62], [16, 552, 0.2, 3, 76]]
      ferns(p, clumps, 17, true)
      between(p, DOWN, DOWN + LENGTH_OF_WALL, () => rocks(p, [[4, 220], ...wall]))
      ferns(p, clumps, 19, false)
    }),
  },
  dark: { w: 640, h: 1, under: 266, sharp: 0.7, draw: (p) => between(p, -20, DOWN - 40, () => black(p, [...dripping(12, 176), ...lower])) },
  deep: { w: 640, h: 1, under: 346, sharp: 0.7, draw: (p) => void p.at(0, 40 - DOWN, () => between(p, DOWN - 40, DOWN + LENGTH_OF_WALL - 40, () => black(p, [[4, 220], ...wall]))) },
}
/** Where the pieces are hung: so far to the side of the wall and under the top of the page, and the next length so much lower. */
export const HOOKS = { lip: [MIDDLE, 0], wall: [MIDDLE, DOWN], wall2: [MIDDLE, DOWN], dark: [0, 0], deep: [0, DOWN - 40], next: LENGTH_OF_WALL } as const
/** A line that is safely hidden in the rock, from the top of the page down to `foot`. */
export const hidden = (foot: number): Pt[] => [...Array.from({ length: 25 }, (_, i): Pt => [OUT + 30 - i * 16, arch(OUT + 30 - i * 16) - 16]), [-32, DOWN], [-32, foot]]

// What grows at the edge -----------------------------------------------------------------------------------

/** A blade of grass from its foot: `long`, leaning by `lean`, its tip bent over by `bend`. */
const blade = (x: number, y: number, long: number, lean: number, bend: number, wide: number): Pt[] => {
  const n = 9
  const rib: [x: number, y: number, a: number][] = [[x, y, lean - Math.PI / 2]]
  for (let i = 1; i <= n; i++) {
    const [px, py] = rib[i - 1]!
    const a = lean - Math.PI / 2 + bend * (i / n) ** 2.2
    rib.push([px + (Math.cos(a) * long) / n, py + (Math.sin(a) * long) / n, a])
  }
  const side = (way: 1 | -1): Pt[] => rib.map(([px, py, a], i) => {
    const half = (wide / 2) * (1 - (i / n) ** 2.4) * (0.72 + 0.28 * Math.sin((i / n) * 3))
    return [px - Math.sin(a) * half * way, py + Math.cos(a) * half * way]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** The greens of a plant, from the shade to the light, its line, and its flower or head. */
export interface Greens { dark: string; leaf: string; lit: string; ink: string; head: string }

/** A clump of reeds, about 115 high. What stands behind is in the shade. */
export function reeds(p: Print, seed: number, { dark, leaf, lit, ink, head }: Greens, candles = false): void {
  const r = rng(seed)
  const clump = (n: number, wide: number, low: number, high: number, colour: string, line: number): void => {
    for (let i = 0; i < n; i++) {
      const u = n < 2 ? 0 : (i / (n - 1)) * 2 - 1
      const shape = blade(u * wide + (r() - 0.5) * 6, 5, low + r() * (high - low) * (1 - Math.abs(u) * 0.35), u * 0.24 + (r() - 0.5) * 0.12, (u || 0.4) * (0.7 + r() * 1.1), 7.5 + r() * 2.5)
      p.fill(colour, shape, 0)
      if (line) p.line(shape, line, ink, true)
    }
  }
  clump(7, 34, 62, 116, dark, 0)
  for (const [x, h, lean] of candles ? [[-15, 98, -0.1], [9, 118, 0.05], [26, 84, 0.16]] as const : [[-12, 104, -0.12], [16, 118, 0.14]] as const) {
    const [tx, ty] = [x + Math.sin(lean) * h, 4 - Math.cos(lean) * h]
    p.line([[x, 4], [(x + tx) / 2 + 1, (4 + ty) / 2], [tx, ty]], 2.4, dark)
    if (candles) p.at(tx, ty, () => { p.shape(head, oval(0, -4, 4, 12.5), 1.5, ink).line([[0, -16], [0.6, -25]], 1.6, ink) }, lean)
    else {
      // A plume that all the wind of the winter has combed to one side.
      for (let i = 0; i < 9; i++) p.line(curve([[tx - i * 0.5, ty + i * 3.6], [tx + 5 + i, ty - 3 + i * 3], [tx + 11 + i * 1.2, ty + 5 + i * 3.4]]), 2.3, i % 3 ? head : lit)
    }
  }
  clump(5, 26, 44, 88, leaf, 1.3)
  clump(3, 13, 30, 56, lit, 1.3)
}

// On the seam between two grounds, at the road's edge: about 80 wide and 45 high at most, foot at 0 ----------------------------

/** A pointed leaf from its foot at (x, y), turned by `a` from straight up. */
const leaflet = (x: number, y: number, long: number, wide: number, a: number): Pt[] => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return curve(([[0, 0], [-wide * 0.42, -long * 0.3], [-wide * 0.34, -long * 0.68], [0, -long], [wide * 0.34, -long * 0.68], [wide * 0.42, -long * 0.3]] as const).map(([u, v]) => [x + u * c - v * s, y + u * s + v * c] as Pt), true, 3)
}

/** A whorl from outside to inside, for a shell or a mane. */
const whorl = (x: number, y: number, r: number, from: number, turns: number): Pt[] =>
  Array.from({ length: 25 }, (_, i) => {
    const [a, q] = [from + (i / 24) * turns * Math.PI * 2, r * (1 - (i / 24) * 0.86)]
    return [x + Math.cos(a) * q, y + Math.sin(a) * q]
  })

type Tones = readonly [lit: string, body: string, shade: string]
/** A stone, lit from the upper left like everything in the country. */
const boulder = (p: Print, pts: Path, [lit, body, shade]: Tones, ink: string, round = true): void => {
  const out = round ? curve(pts, true) : [...pts]
  p.fill(shade, out)
  p.inside(out, () => {
    p.fill(body, out.map(([x, y]) => [x * 0.95 - 4, y - 5]), 0)
    p.fill(lit, out.map(([x, y]) => [x * 0.78 - 7, y * 0.8 - 11]), 0)
  })
  p.line(out, 2, ink, true)
}

/** Grass: the back row in the shade, the front ones with a line round them. */
const tussock = (p: Print, seed: number, n: number, x: number, wide: number, high: number, [lit, leaf, dark]: Tones, ink: string): void => {
  const r = rng(seed)
  for (const row of [0, 1])
    for (let i = 0; i < n; i++) {
      const u = ((i + (row ? 0.5 : 0)) / (n - 1)) * 2 - 1
      const b = blade(x + u * wide * 0.4, 4, high * (row ? 0.5 + r() * 0.35 : 0.74 + r() * 0.26) * (1 - Math.abs(u) * 0.28), u * 0.42 + (r() - 0.5) * 0.2, (u || 0.4) * (0.6 + r() * 0.9), 5.4)
      p.fill(row ? (i % 2 ? lit : leaf) : dark, b, 0)
      if (row) p.line(b, 1.3, ink, true)
    }
}

/** A plume of reed grass on its stalk, combed by the wind. */
const plume = (p: Print, x: number, h: number, lean: number, [lit, body]: readonly [string, string], stalk: string, ink: string): void => {
  const [tx, ty] = [x + Math.sin(lean) * h, -Math.cos(lean) * h]
  p.line(curve([[x, 3], [(x + tx) / 2 - 1, ty / 2], [tx, ty + 6]]), 1.9, stalk)
  p.at(tx, ty + 8, () => {
    const out = curve([[0, 2], [-3.4, -7], [-1, -19], [7, -27], [11, -26], [8, -17], [5, -6]], true, 4)
    p.fill(body, out, 0)
    p.inside(out, () => { for (let i = 0; i < 6; i++) p.line(curve([[1 - i * 0.2, -1 - i * 3.6], [4 + i * 0.6, -4 - i * 3.9], [9 + i * 0.7, -2 - i * 4]]), 1.7, lit) })
    p.line(out, 1.4, ink, true)
  }, lean)
}

const KEYLINE = '#231812'
const SEAMS: Readonly<Record<string, (p: Print) => void>> = {
  // Laterite, full of holes, and a rubber leaf of three that has just come down on it.
  rubber: (p) => {
    tussock(p, 4, 4, 24, 26, 25, ['#d9a34a', '#a8763a', '#6b3a1c'], KEYLINE)
    boulder(p, [[-30, 4], [-32, -9], [-21, -22], [-4, -27], [12, -21], [21, -8], [22, 4]], ['#d6703f', '#a94c29', '#74301a'], KEYLINE)
    for (const [x, y, r] of [[-19, -8, 2.5], [-9, -16, 2], [1, -9, 2.6], [11, -12, 1.8], [-25, -2, 1.7], [9, -2, 1.9], [-8, -3, 1.6], [-18, -17, 1.4]] as const) p.fill('#571f0f', oval(x, y, r, r * 0.8), 0)
    for (const [x, y, a, long, c] of [[-4, -25, -1.35, 19, '#f0a53a'], [-3, -26, -0.3, 21, '#ec7a2e'], [-2, -25, 0.8, 19, '#ffcf6e'], [23, 5, -1.2, 15, '#ffcf6e'], [33, 5, -1.7, 15, '#e2602a']] as const) {
      const l = leaflet(x, y, long, 9, a)
      p.shape(c, l, 1.3, KEYLINE).line([[x, y], [x + Math.sin(a) * long * 0.8, y - Math.cos(a) * long * 0.8]], 1, '#a03c18')
    }
  },
  // Dune grass, and a crab that rolls the East Sea into little balls, as in the saying.
  dunes: (p) => {
    p.fill('#f8d592', curve([[-42, 5], [-24, -4], [0, -8], [22, -3], [42, 5]], false), 0)
    tussock(p, 7, 6, -10, 44, 46, ['#e6c25e', '#c1963f', '#94692c'], '#5a3216')
    for (const [x, y] of [[33, 3], [38, 1], [35, -2.6]] as const) p.shape('#eeb662', oval(x, y, 2.6, 2.4), 1.1, '#8a4a1c')
    p.lines([[[14, 0], [10, 4]], [[16, 1], [13, 5]], [[27, 0], [31, 4]], [[25, 1], [28, 5]]], 1.7, '#7a2c14')
    p.shape('#ef7a4a', curve([[13, -1], [14, -7], [20.5, -9.6], [27, -7], [28, -1], [20.5, 1.6]], true), 1.6, '#5a1c10')
    for (const x of [17.4, 23.6]) p.line([[x, -8], [x, -13]], 1.3, '#5a1c10').dot(x, -14, 2.2, '#fff6e2').dot(x + 0.6, -14, 1.1, '#2a120c')
    p.shape('#ffa066', oval(31, -5, 4, 3), 1.4, '#5a1c10')
  },
  // Prickly pear, with its fruit, and a brick that has come down from the tower.
  cham: (p) => {
    p.shape('#c9704a', [[14, 4], [13, -7], [34, -9], [37, 2]], 1.8, KEYLINE).fill('#e39a6a', [[13, -7], [18, -11], [37, -12.6], [34, -9]], 0).line([[13, -7], [18, -11], [37, -12.6], [34, -9], [13, -7]], 1.5, KEYLINE)
    const pad = (x: number, y: number, w: number, h: number, a: number, c: string, l: string): void => void p.at(x, y, () => {
      const out = curve([[0, 1], [-w * 0.5, -h * 0.4], [-w * 0.42, -h * 0.86], [0, -h], [w * 0.42, -h * 0.86], [w * 0.5, -h * 0.4]], true)
      p.fill(c, out)
      p.inside(out, () => p.fill(l, out.map(([u, v]) => [u * 0.62 - w * 0.17, v * 0.8 - 2]), 0))
      p.line(out, 1.9, KEYLINE, true)
      for (const [u, v] of [[-0.2, -0.3], [0.16, -0.42], [-0.12, -0.62], [0.2, -0.74]] as const) p.line([[u * w - 1.3, v * h - 1.3], [u * w + 1.3, v * h + 1.3]], 1, '#fff6d0')
    }, a)
    pad(-21, -13, 15, 20, -0.85, '#5f8a45', '#86ab58')
    pad(-10, -18, 15, 22, 0.34, '#5f8a45', '#86ab58')
    pad(-14, 5, 22, 27, -0.1, '#6f9a4c', '#a3c266')
    pad(1, 5, 15, 19, 0.55, '#6f9a4c', '#a3c266')
    for (const [x, y, a] of [[-37, -25, -1], [-31, -30, -0.6], [-5, -39, 0.1], [2, -37, 0.6], [11, -11, 0.8]] as const) p.at(x, y, () => { p.shape('#d8402c', oval(0, -2, 3, 4), 1.3, KEYLINE) }, a)
  },
  // A stone to tie boats to, and what they are tied with.
  bay: (p) => {
    for (const [y, r] of [[2, 15], [-1.6, 13.6], [-5, 12]] as const) p.shape(r > 14 ? '#c99a62' : '#e6bd7e', oval(25, y, r, r * 0.34), 1.6, KEYLINE)
    p.shape('#6a4a52', oval(25, -5.4, 5.4, 1.8), 1.2, KEYLINE)
    boulder(p, [[-19, 5], [-17, -13], [-24, -18], [-24, -29], [-15, -34], [1, -34], [10, -29], [10, -18], [3, -13], [5, 5]], ['#e8dcd6', '#b7a3ac', '#77647c'], KEYLINE)
    for (const [y, c] of [[-2.6, '#c99a62'], [-6.6, '#e6bd7e'], [-10.6, '#d6aa6c']] as const) p.shape(c, curve([[-19, y - 1.6], [-7, y + 1], [6, y - 2], [6, y + 2], [-7, y + 4.8], [-19, y + 2.2]], true, 3), 1.4, KEYLINE)
    p.line(curve([[5, -3], [12, 3], [18, 0]]), 3.6, KEYLINE).line(curve([[5, -3], [12, 3], [18, 0]]), 1.6, '#e6bd7e')
  },
  // Basalt: columns that broke off at different heights, and something that grows in every crack.
  cape: (p) => {
    const column = (x: number, top: number, w: number): void => {
      p.fill('#4c4560', [[x - w, top], [x - w * 0.42, top + 5], [x - w * 0.42, 5], [x - w, 3]], 0)
      p.fill('#393349', [[x - w * 0.42, top + 5], [x + w * 0.5, top + 5], [x + w * 0.5, 5], [x - w * 0.42, 5]], 0)
      p.fill('#292436', [[x + w * 0.5, top + 5], [x + w, top], [x + w, 3], [x + w * 0.5, 5]], 0)
      const lid: Pt[] = [[x - w, top], [x - w * 0.5, top - 4.4], [x + w * 0.46, top - 4.4], [x + w, top], [x + w * 0.5, top + 5], [x - w * 0.42, top + 5]]
      p.fill('#a88fa6', lid).line(lid, 1.7, '#16121e', true)
      p.lines([[[x - w, top], [x - w, 4]], [[x - w * 0.42, top + 5], [x - w * 0.42, 5]], [[x + w * 0.5, top + 5], [x + w * 0.5, 5]], [[x + w, top], [x + w, 4]]], 1.7, '#16121e')
    }
    column(-22, -26, 11)
    column(1, -36, 12)
    tussock(p, 9, 4, 25, 22, 27, ['#a9c25a', '#6f9a4c', '#3f5f3c'], '#16121e')
    column(22, -11, 10)
    column(-10, -13, 11)
    p.fill('#7fa04c', curve([[-20, -13], [-12, -17.5], [-2, -15], [-4, -9], [-12, -7.4]], true), 0)
    p.blossom(31, -24, 5, '#f08ab0', 0.4)
  },
  // The first mai of the village has taken root beside a stone.
  mai: (p) => {
    tussock(p, 3, 5, 19, 32, 29, ['#c9da78', '#7fae58', '#4a7a4a'], '#1f3a26')
    boulder(p, [[-34, 4], [-35, -7], [-26, -16], [-13, -17], [-3, -9], [-2, 4]], ['#dcdac6', '#aeb3a0', '#76806f'], '#1f2a1e')
    p.line(curve([[2, 4], [0, -9], [6, -19], [3, -29], [9, -36]]), 3.8, '#3a241a').line(curve([[4, -14], [15, -21], [25, -24]]), 2.6, '#3a241a').line(curve([[4, -24], [-7, -28], [-14, -33]]), 2.4, '#3a241a')
    for (const [x, y, a] of [[-10, -26, -1], [15, -32, 0.8], [29, -21, 1.3], [-4, -34, -0.3]] as const) p.shape('#8fbf4e', leaflet(x, y, 11, 6.4, a), 1.1, '#1f3a26')
    for (const [x, y, r, t] of [[9, -38, 7, 0.2], [25, -26, 6.6, 0.8], [-14, -34, 6.2, 1.3], [2, -25, 5.6, 0.5], [15, -18, 4.8, 0]] as const) p.blossom(x, y, r, '#ffc92e', t)
  },
  // Paper flowers hang over every wall in Hội An.
  lantern: (p) => {
    const bush = curve([[-30, 5], [-37, 1], [-34, -7], [-39, -13], [-31, -18], [-29, -27], [-19, -26], [-13, -35], [-4, -31], [4, -37], [12, -34], [21, -40], [26, -33], [34, -30], [32, -21], [39, -14], [33, -7], [36, 1], [29, 5]], true, 4)
    p.fill('#3f5a3c', bush)
    p.inside(bush, () => { for (let i = 0; i < 16; i++) p.fill(i % 3 ? '#587a48' : '#7d9a58', leaflet(-34 + ((i * 23) % 70), 2 - ((i * 13) % 36), 12, 8, ((i * 5) % 7) - 3), 0) })
    p.line(bush, 1.8, KEYLINE, true)
    for (const [x, y, r] of [[-30, -21, 7], [-14, -31, 7.6], [4, -27, 6.6], [21, -36, 7.6], [34, -23, 7], [-36, -5, 6.4], [14, -14, 7], [-10, -13, 6.8], [30, -5, 6.6], [2, -1, 5.8], [-22, 0, 5.4]] as const) {
      for (let k = 0; k < 3; k++) p.shape(k ? '#e8488e' : '#ff7fb0', leaflet(x, y + 1, r * 1.35, r * 1.5, (k * Math.PI * 2) / 3 + x), 1.2, '#4a1030')
      p.dot(x, y, 1.3, '#fff0c0')
    }
  },
  // From the stone carvers under the Marble Mountains: a lion that would like to be a dragon as well.
  dragon: (p) => {
    const [ink, white] = ['#1c1630', '#ece6f4']
    const tones = ['#ffffff', '#ddd4e8', '#a294bd'] as const
    boulder(p, [[-27, 5], [-27, -3], [25, -3], [25, 5]], tones, ink, false)
    // A tail like a flame, a chest, a paw on a ball, and a head that is far too big.
    boulder(p, [[-15, -8], [-25, -10], [-31, -19], [-27, -31], [-25, -22], [-21, -27], [-20, -19], [-14, -17]], tones, ink)
    boulder(p, [[-18, -3], [-20, -12], [-13, -22], [-3, -27], [9, -25], [12, -14], [10, -3]], tones, ink)
    p.lines([curve([[-14, -4], [-10, -12], [-2, -12], [1, -4]]), [[5, -4], [5, -14]]], 1.6, ink)
    p.shape('#ffffff', oval(16, -7.4, 5, 4.6), 1.6, ink).line(whorl(16, -7.4, 3.4, 1, 1.1), 1, ink)
    p.line(curve([[7, -18], [12, -16], [15, -12]]), 6, ink).line(curve([[7, -18], [12, -16], [15, -12]]), 3, white)
    boulder(p, [[-9, -30], [-6, -41], [4, -46], [14, -43], [22, -39], [27, -33], [23, -27], [12, -24], [0, -24]], tones, ink)
    p.shape(white, curve([[0, -43], [-3, -51], [6, -46]], true, 3), 1.6, ink)
    for (const [x, y] of [[-8, -38], [-10, -31], [-5, -25], [1, -31]] as const) p.fill(white, oval(x, y, 4.6, 4.4), 0).line(whorl(x, y, 4.6, 2.4, -1.5), 1.4, ink)
    p.dot(13.6, -37, 2.1, ink).dot(14.3, -37.6, 0.7, '#ffffff').line(curve([[8, -40], [13, -43], [18, -40]]), 1.8, ink).dot(25.6, -33.6, 1.6, ink)
    p.line(curve([[27, -30], [21, -28.4], [13, -30.6], [11, -33]]), 1.6, ink)
  },
  // Reed grass in the cloud, and a rock that has moss on the side from which the weather comes.
  pass: (p) => {
    tussock(p, 6, 6, 8, 46, 27, ['#c6cf96', '#8fae78', '#5f8a68'], '#2f4a3e')
    for (const [x, h, a] of [[1, 31, -0.14], [13, 33, 0.2], [24, 25, 0.44]] as const) plume(p, x, h, a, ['#fffaf0', '#f2cdbc'], '#7d9468', '#6a4a48')
    boulder(p, [[-38, 5], [-39, -8], [-31, -20], [-17, -22], [-6, -12], [-3, 5]], ['#e6dccb', '#bcb6a6', '#87907f'], '#2f3a34')
    p.fill('#9ab56c', curve([[-37, -11], [-31, -20], [-19, -22], [-13, -18], [-21, -15], [-27, -9], [-33, -7]], true), 0)
  },
  // Bricks of the old wall, and somebody who likes the rain.
  river: (p) => {
    for (const [x, y, long, turn, bend] of [[-24, -6, 34, -2.5, -0.7], [-17, -10, 36, -2, -0.5], [23, -5, 36, -0.75, 0.8], [18, -10, 34, -1.15, 0.6]] as const) p.fill('#5f8f5c', frond(x, y, long, turn, bend, 0.24), 0)
    const brick = (x: number, y: number, w: number, c: Tones): void => {
      p.fill(c[1], [[x, y], [x, y - 11], [x + w, y - 11], [x + w, y]]).fill(c[0], [[x, y - 11], [x + 5, y - 15], [x + w + 5, y - 15], [x + w, y - 11]], 0).fill(c[2], [[x + w, y], [x + w, y - 11], [x + w + 5, y - 15], [x + w + 5, y - 4]], 0)
      p.line([[x, y], [x, y - 11], [x + 5, y - 15], [x + w + 5, y - 15], [x + w + 5, y - 4], [x + w, y]], 1.9, '#241a18', true).lines([[[x, y - 11], [x + w, y - 11], [x + w, y]], [[x + w, y - 11], [x + w + 5, y - 15]]], 1.5, '#241a18')
    }
    brick(-31, 5, 31, ['#cf9478', '#a9634b', '#74402f'])
    brick(1, 5, 26, ['#c68a70', '#9c5944', '#6c3b2c'])
    brick(-18, -9, 30, ['#cf9478', '#a9634b', '#74402f'])
    p.fill('#8fae5c', curve([[-20, -9], [-19, -19], [-13, -24.6], [-2, -25], [1, -21], [-7, -20], [-10, -14], [-15, -15]], true), 0).fill('#8fae5c', curve([[17, 5], [18, -5], [27, -10.6], [33, -10], [31, -3], [24, -2]], true), 0)
    p.shape('#e6d3a2', curve([[2, -24], [4, -27], [16, -27], [21, -35], [24, -33], [23, -26], [19, -23.6]], true), 1.4, '#241a18').lines([[[22, -34], [21, -39]], [[23.6, -33], [26, -37.4]]], 1.2, '#241a18')
    p.shape('#c08a4c', oval(9, -31, 7, 6.6), 1.5, '#241a18').line(whorl(9.4, -31, 6.4, 0.4, -1.8), 1.3, '#241a18')
  },
  // Limestone, sharp as cats' ears, with ferns out of every hole.
  caves: (p) => {
    for (const [x, long, turn, bend] of [[-24, 40, -2.45, -0.6], [14, 46, -1.05, 0.5], [20, 40, -0.6, 0.6]] as const) p.fill('#2f7a4a', frond(x, -2, long, turn, bend, 0.24), 0)
    const ink = '#17271f'
    boulder(p, [[-30, 5], [-31, -11], [-25, -20], [-20, -13], [-14, -31], [-7, -38], [-3, -24], [4, -28], [10, -16], [17, -19], [23, -6], [25, 5]], ['#fbf8ea', '#cfd3c4', '#8fa095'], ink, false)
    p.lines([[[-14, -24], [-16, -8]], [[-8, -30], [-7, -12]], [[3, -19], [2, -5]], [[-26, -13], [-26, -3]], [[16, -12], [17, -2]]], 1.5, '#6f8078')
    for (const [x, long, turn, bend] of [[22, 27, -0.35, 0.7], [20, 30, -0.95, 0.6], [-27, 27, -2.7, -0.7], [-22, 22, -2.1, -0.6]] as const) p.fill('#8fc65c', frond(x, 4, long, turn, bend, 0.28), 0)
  },
  // Hoa Lư has its name from the reeds. A king played at war here with their plumes for flags, when he was a boy who kept buffaloes.
  karst: (p) => {
    const ink = '#2a2a18'
    tussock(p, 5, 6, 4, 50, 27, ['#d3cc74', '#93a452', '#5c7440'], ink)
    for (const [x, h, a] of [[-12, 26, -0.32], [2, 35, 0], [13, 31, 0.26], [24, 22, 0.5]] as const) plume(p, x, h, a, ['#fffbea', '#eadcae'], '#8a9a52', '#5f5230')
    boulder(p, [[-37, 5], [-37, -6], [-29, -15], [-18, -12], [-11, 5]], ['#ece9d8', '#b9bba8', '#7f8a78'], ink)
  },
  // Water taro at the edge of the pond. A drop never stays on it for long.
  village: (p) => {
    const ink = '#0f1a16'
    const leaf = (x: number, y: number, r: number, a: number, c: string, l: string): void => {
      p.line(curve([[x * 0.3, 5], [x * 0.7, y * 0.4], [x, y]]), 3.4, ink).line(curve([[x * 0.3, 5], [x * 0.7, y * 0.4], [x, y]]), 1.6, '#6f9a68')
      p.at(x, y, () => {
        const out = curve([[0, -r * 0.24], [-r * 0.42, -r * 0.62], [-r * 0.8, -r * 0.26], [-r * 0.62, r * 0.42], [0, r * 1.12], [r * 0.62, r * 0.42], [r * 0.8, -r * 0.26], [r * 0.42, -r * 0.62]], true)
        p.fill(c, out)
        p.inside(out, () => p.fill(l, curve([[0, -r * 0.3], [-r * 0.5, -r * 0.7], [-r * 0.9, -r * 0.2], [-r * 0.6, r * 0.5], [0, r * 1.2]], true), 0))
        p.line(out, 1.7, ink, true).lines([[[0, -r * 0.2], [0, r * 0.95]], [[0, 0], [-r * 0.5, r * 0.1]], [[0, 0], [r * 0.5, r * 0.1]], [[0, r * 0.35], [-r * 0.36, r * 0.55]], [[0, r * 0.35], [r * 0.36, r * 0.55]]], 1.1, ink)
      }, a)
    }
    leaf(-25, -22, 13, 0.75, '#4a7a5a', '#6a9a6c')
    leaf(24, -25, 14, -0.7, '#4a7a5a', '#6a9a6c')
    leaf(1, -36, 15, 0.12, '#5a8f66', '#8fc07e')
    leaf(-10, -12, 11, 0.5, '#5a8f66', '#8fc07e')
    leaf(13, -9, 10, -0.6, '#5a8f66', '#8fc07e')
    p.dot(5, -33, 2.4, '#f4fbff').dot(5.8, -32.4, 1, '#9ac0d8')
  },
}

/** What stands at the edge of the road where a place begins, and reeds where there is a bridge. */
export const EDGES: Readonly<Record<string, Readonly<Record<string, Cut>>>> = {
  ...Object.fromEntries(Object.entries(SEAMS).map(([id, draw]) => [id, { seam: { w: 124, h: 58, under: 10, draw } }])),
  rubber: { seam: { w: 124, h: 58, under: 10, draw: SEAMS.rubber! }, reeds: { w: 170, h: 132, under: 10, draw: (p) => reeds(p, 3, { dark: '#4f6a30', leaf: '#7f9440', lit: '#bdbb5c', ink: '#2a1a12', head: '#7a4324' }, true) } },
  caves: { seam: { w: 124, h: 58, under: 10, draw: SEAMS.caves! }, reeds: { w: 170, h: 132, under: 10, draw: (p) => reeds(p, 4, { dark: '#2a6a44', leaf: '#4f9a58', lit: '#b4d56a', ink: '#12301f', head: '#efe3bd' }) } },
  village: { seam: { w: 124, h: 58, under: 10, draw: SEAMS.village! }, reeds: { w: 170, h: 132, under: 10, draw: (p) => reeds(p, 5, { dark: '#2f5a52', leaf: '#4f8f6a', lit: '#86b878', ink: '#0d1512', head: '#c9c4a4' }) } },
}

/** A coconut palm `h` tall, leaning a little. */
export function palm(p: Print, h: number, { trunk = C.brown, leaf = C.green, dark = C.leaf, ink = C.black, width = 2.2, nuts = true }: { trunk?: string; leaf?: string; dark?: string; ink?: string; width?: number; nuts?: boolean } = {}): void {
  p.shape(trunk, curve([[-9, 0], [-7, -h * 0.4], [2, -h], [9, -h], [3, -h * 0.4], [8, 0]], true), width, ink)
  for (let y = 18; y < h - 10; y += 17) p.line([[-7 + (y / h) * 9, -y], [6 + (y / h) * 2, -y - 3]], width * 0.6, ink)
  for (const [dx, dy, s] of [[-86, 22, 1], [-74, -26, 1], [-34, -52, 1], [28, -54, -1], [74, -28, -1], [90, 18, -1]] as const) {
    const spine = curve([[5, -h], [5 + dx * 0.5, -h + dy * 0.9 - 20], [5 + dx, -h + dy + 14]])
    const under = curve([[5 + dx, -h + dy + 14], [5 + dx * 0.52, -h + dy * 0.7 + 4], [5, -h + 7]])
    p.shape(s > 0 ? leaf : dark, [...spine, ...under], width * 0.9, ink)
    p.line(curve([[5, -h + 3], [5 + dx * 0.5, -h + dy * 0.8 - 8], [5 + dx * 0.9, -h + dy + 10]]), width * 0.55, ink)
  }
  if (nuts) for (const x of [-3, 7, 14]) p.shape(C.ochre, oval(x, -h + 9, 6.4), width * 0.7, ink)
}
