import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { ridge } from '../art/nature.ts'
import { STRANGER, bike, duck, wheel } from '../art/people.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'

/** An Nhơn, ten in the morning under a thin white cloud: for weeks before Tết the road is a flower shop many kilometres long. */

const HAZE = '#f7f1d8'
const GOLD = { spark: '#fff2a8', light: '#ffdd4a', full: '#fdbf1d', shade: '#dd8d17', deep: '#a9620f', heart: '#e0701a' }
const WOOD = { lit: '#8d6146', full: '#5e3f2e', dark: '#3b271c' }
const BUD = ['#dcd24a', '#a9bd3f'] as const
const LEAF = { haze: '#bcd8bf', far: '#9cc5ac', mid: '#74ab90', full: '#4c8c73', dark: '#2f6a58' }
const POT = { brick: '#b9512f', green: '#3d7a62', block: '#f3ecd8', dim: '#cdd2bd' }
const BAMBOO = '#c9a85f'

// People at the roadside -------------------------------------------------------------------------

type Joint = readonly [x: number, y: number, r: number]

/** As thick as it says at every joint: a trunk, an arm, a trouser leg. */
export function tube(joints: readonly Joint[], steps = 5): Pt[] {
  const mid = curve(joints.map(([x, y]): Pt => [x, y]), false, steps)
  const thick = curve(joints.map(([, , r], i): Pt => [i * 10, r]), false, steps)
  const edge = (s: 1 | -1): Pt[] => mid.map(([x, y], i): Pt => {
    const [a, b] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const k = (s * thick[i]![1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)
    return [x + (b[1] - a[1]) * k, y - (b[0] - a[0]) * k]
  })
  return [...edge(1), ...edge(-1).reverse()]
}

/** A colour with a little of its own shade down the right side, then the line. */
export function dress(p: Print, colour: string, shape: Path, by = 4, width = 2.3): void {
  p.fill(blend(colour, C.black, 0.23), shape)
  p.inside(shape, () => p.fill(colour, shape.map(([x, y]): Pt => [x - by, y - by * 0.3]), 0))
  p.line(shape, width, C.black, true)
}

interface Face {
  hair?: string
  /** Hair tied at the back of the neck. */
  bun?: boolean
  bald?: boolean
  eyes?: 'open' | 'shut' | 'up' | 'one'
  mouth?: 'smile' | 'flat' | 'sigh' | 'wow'
  skin?: string
  /** From the front: how far the eyes go to one side. */
  look?: number
}

const neck = (p: Print, skin: string): void => void p.shape(skin, [[-6, 5], [-6.4, -10], [6, -10], [6.4, 5]], 1.7)

/** A head from the side, looking right. Its origin is where the neck leaves the shoulders. */
export function side(p: Print, { hair = C.black, bun = false, bald = false, eyes = 'open', mouth = 'smile', skin = C.skin }: Face = {}): void {
  neck(p, skin)
  if (bun) p.shape(hair, oval(-17, -18, 7.4, 6.8), 1.7)
  p.shape(skin, curve([[-12, -24], [-9, -36], [3, -40.5], [12, -37], [15, -29], [15, -25], [20, -20], [16, -16.6], [16, -12], [12, -6], [3, -3.6], [-8, -9]], true), 2.1)
  p.fill(C.pink, oval(6, -15.6, 3.6, 2.7), 0)
  if (eyes === 'open' || eyes === 'one') p.dot(10.6, -24.2, 1.8).line(curve([[5.6, -29], [9.6, -30.8], [13.6, -29]]), 1.5)
  else if (eyes === 'up') p.dot(11.4, -26.6, 1.8).line(curve([[5.6, -30.6], [9.6, -33], [13.6, -31.4]]), 1.5)
  else p.line(curve([[7, -24.4], [10, -22.6], [13.2, -24]]), 1.7).line(curve([[5.6, -29], [9.6, -30.4], [13.6, -28.6]]), 1.4)
  if (mouth === 'smile') p.line(curve([[7.4, -12.8], [11.4, -10.2], [15, -13]]), 1.7)
  else if (mouth === 'flat') p.line([[9, -11], [15, -11.6]], 1.7)
  else p.shape(C.brick, mouth === 'sigh' ? oval(13.8, -11, 2.1, 1.7) : oval(12.4, -11, 3.2, 3.6), 1.5)
  const cut: Path = bald
    ? [[-6, -13], [-11, -13], [-16, -22], [-15, -32], [-10, -33], [-6, -25]]
    : bun
      ? [[-4, -14], [-10, -11], [-15, -17], [-16.4, -30], [-9, -41.6], [3, -44], [12, -40.4], [15.4, -32], [8, -35.4], [2, -30], [-0.4, -21]]
      : [[-7, -12], [-12, -11], [-16, -21], [-14.6, -35], [-4, -43.6], [9, -42.6], [16.4, -35], [15, -31], [6, -34], [-0.6, -31.6], [-2, -25], [-6, -22]]
  p.shape(hair, curve(cut, true), 1.8).shape(skin, oval(-3.4, -20, 3.3, 4.6), 1.6)
}

/** Looking you in the face. */
export function facing(p: Print, { hair = C.black, bun = false, bald = false, eyes = 'open', mouth = 'smile', skin = C.skin, look = 0 }: Face = {}): void {
  neck(p, skin)
  for (const s of [-1, 1]) p.shape(skin, oval(s * 13.6, -20.6, 3, 4.4), 1.6)
  p.shape(skin, oval(0, -21.6, 13.8, 15.4), 2.1)
  for (const s of [-1, 1]) p.fill(C.pink, oval(s * 8, -15.6, 3.2, 2.5), 0)
  const eye = (x: number, how: typeof eyes): void => {
    if (how === 'shut') p.line(curve([[x - 3, -23.6], [x, -21.8], [x + 3, -23.6]]), 1.7)
    else p.dot(x + look, how === 'up' ? -25.4 : -22.8, 1.8)
    p.line(curve([[x - 3.6, -28.4], [x, -30.2], [x + 3.6, -28.4]]), 1.4)
  }
  eye(-5.6, eyes === 'one' ? 'shut' : eyes)
  eye(5.6, eyes === 'one' ? 'open' : eyes)
  if (mouth === 'smile') p.line(curve([[-5, -13.6], [0, -10.4], [5, -13.6]]), 1.7)
  else if (mouth === 'flat') p.line([[-3.6, -12], [3.6, -12]], 1.7)
  else p.shape(C.brick, mouth === 'sigh' ? oval(0, -11.6, 2.2, 1.8) : oval(0, -11.4, 3.2, 3.8), 1.5)
  if (bald) for (const s of [-1, 1]) p.shape(hair, curve([[s * 14, -18], [s * 15.4, -28], [s * 11, -34], [s * 10.6, -26]], true, 4), 1.6)
  else p.shape(hair, curve([[-14.6, -22], [-15, -33], [-7, -42.4], [6, -43], [14.4, -34], [14.6, -22], [10.6, -31], [2, -33.6], [-9, -32]], true), 1.8)
  if (bun) p.shape(hair, oval(1, -44, 6.4, 5.4), 1.7)
}

/** From behind. */
function nape(p: Print, { hair = C.black, bald = false, skin = C.skin }: Face = {}): void {
  neck(p, skin)
  for (const s of [-1, 1]) p.shape(skin, oval(s * 13.8, -20, 3.2, 4.6), 1.6)
  p.shape(bald ? skin : hair, oval(0, -22, 13.8, 15.6), 2.1)
  if (bald) p.shape(hair, curve([[-14, -26], [-13.4, -14], [-6, -7.6], [6, -7.6], [13.4, -14], [14, -26], [8, -19], [0, -17.6], [-8, -19]], true), 1.7)
  else p.lines([curve([[-5, -34], [-6, -24], [-4, -13]]), curve([[5, -34], [6, -24], [4, -13]])], 1.1, '#5a4a3a')
}

/** The leaf hat, from any side. */
export function leafHat(p: Print, strap: string | undefined = C.red, colour = '#ecd9a4'): void {
  if (strap) p.line(curve([[-12, -26], [-7, -9], [4, -3], [13, -9], [14, -26]]), 2, strap)
  dress(p, colour, [[-33, -27], [-16, -41], [-1, -54], [2, -54], [17, -41], [33, -27], ...curve([[33, -27], [16, -22.6], [0, -21.6], [-16, -22.6], [-33, -27]], false, 4)], 7, 2.2)
  p.lines([curve([[-22, -36], [0, -32], [22, -36]]), curve([[-11.6, -45], [0, -42.6], [12, -45]]), [[-3, -51], [-13, -24]], [[3, -51], [13, -24]]], 0.9, '#9b7a3a')
}

/** A cap with a peak, looking right. */
function cap(p: Print, colour: string): void {
  p.shape(colour, curve([[-15, -26], [-15.6, -37], [-6, -46], [8, -45.4], [16, -36], [15.6, -30.6], [0, -30]], true), 2.1)
  p.shape(colour, curve([[11, -34], [25, -34.6], [30, -31], [27, -29], [12, -29.6]], true, 4), 1.9).dot(0.4, -46, 1.6)
}

/** A hand, closed round something or just hanging. */
export const hand = (p: Print, x: number, y: number, r = 4.8, skin: string = C.skin): void => void p.shape(skin, oval(x, y, r, r * 0.9), 1.6)

/** A hand with its fingers out, pointing up. The origin is the wrist. */
export function palm(p: Print, x: number, y: number, turn = 0, size = 1, skin: string = C.skin): void {
  p.at(x, y, () => {
    const fingers: Path[] = [[[-2.6, -5], [-5.6, -13]], [[-0.8, -6], [-1.6, -15]], [[1.2, -6], [2.4, -14.6]], [[3, -5], [6, -12.4]], [[-3, -3], [-8.4, -6]]]
    for (const f of fingers) p.line(f, 5.4)
    p.shape(skin, oval(0, -3.6, 4.8, 5.2), 1.7)
    for (const f of fingers) p.line(f, 2.9, skin)
    p.fill(skin, oval(0, -4, 3.8, 4), 0)
  }, turn, size)
}

export const shoe = (p: Print, x: number, y = 0, colour: string = C.dark, turn: 1 | -1 = 1): void =>
  void p.shape(colour, curve([[x - 6 * turn, y - 8], [x + 1 * turn, y - 9], [x + 7 * turn, y - 6], [x + 14 * turn, y - 3], [x + 13 * turn, y], [x - 6 * turn, y]], true, 4), 1.9)

type Arm = readonly [elbow: Pt, wrist: Pt]
export interface Body {
  top: string
  legs: string
  /** The arm on our side, and the other one. */
  near?: Arm
  far?: Arm
  /** Bare from the elbow down. */
  short?: boolean
  belly?: number
  shoes?: string
  /** How far the feet are from the middle. */
  step?: number
  skin?: string
  /** What is in the arms: in front of the body, behind the arm on our side. */
  holds?: () => void
}

/** An arm in its sleeve, with a hand at the end of it. */
export function arm(p: Print, colour: string, [sx, sy]: Pt, [[ex, ey], [wx, wy]]: Arm, short = false, skin: string = C.skin): void {
  // An elbow is round.
  const bent = (a: number, b: number, c: number): Joint[] => {
    const to = (x: number, y: number, t: number, r: number): Joint => [ex + (x - ex) * t, ey + (y - ey) * t, r]
    const [mx, my] = [(sx + wx) / 2, (sy + wy) / 2]
    return [[sx, sy, a], to(sx, sy, 0.3, b * 1.04), to(mx, my, 0.12, b), to(wx, wy, 0.3, b * 0.96), [wx, wy, c]]
  }
  if (short) {
    p.shape(skin, tube(bent(5.6, 5, 4), 4), 2)
    p.shape(colour, tube([[sx, sy, 8], [(sx + ex) / 2, (sy + ey) / 2, 7.6], [sx * 0.24 + ex * 0.76, sy * 0.24 + ey * 0.76, 7.4]], 3), 2)
  } else p.shape(colour, tube(bent(7.6, 6.6, 5.2), 4), 2.1)
  hand(p, wx + (wx - ex) * 0.16, wy + (wy - ey) * 0.16, 4.8, skin)
}

/** Somebody of 163 centimetres, standing and looking right. The head goes on (1, -121). */
export function person(p: Print, { top, legs, near, far, short = false, belly = 0, shoes = C.dark, step = 6, skin = C.skin, holds }: Body): void {
  if (far) arm(p, blend(top, C.black, 0.2), [2, -113], far, short, skin)
  p.shape(blend(legs, C.black, 0.24), tube([[2, -78, 10], [step, -42, 7.8], [step + 1, -8, 6]]), 2.1)
  shoe(p, step + 1, 0, shoes)
  p.shape(legs, tube([[-1, -78, 11], [-step * 0.4, -42, 8.4], [-step, -8, 6.2]]), 2.2)
  shoe(p, -step, 0, shoes)
  dress(p, top, curve([[-9, -120], [3, -123], [10, -115], [13 + belly, -95], [12 + belly * 0.8, -76], [10, -71], [-11, -71], [-13, -90], [-13.6, -109]], true), 4, 2.4)
  holds?.()
  if (near) arm(p, top, [-1, -113], near, short, skin)
}

// Mai --------------------------------------------------------------------------------------------

/** A bough as one flat shape, thick where it begins and thin where it ends. */
export const bough = (path: Path, from: number, to: number): Pt[] => tube(path.map(([x, y], i): Joint => [x, y, (from + ((to - from) * i) / (path.length - 1)) / 2]), 1)

/**
 * Many small shapes of one colour, cut into one block: a hundred leaves for the price of one. The way from each to the next is cut forth and back
 * and leaves nothing, and all of them go round the same way, or two that overlap would make a hole.
 */
export function bunch(shapes: readonly Path[]): Pt[] {
  const all = shapes.map((s) => s.reduce((sum, [x, y], i) => sum + x * s[(i + 1) % s.length]![1] - y * s[(i + 1) % s.length]![0], 0) < 0 ? [...s].reverse() : s)
  return [...all.flatMap((s) => [...s, s[0]!]), ...all.map((s) => s[0]!).reverse()]
}

/** Five round petals round a tuft of stamens. */
const flower = (p: Print, x: number, y: number, r: number, turn = 0, petal: string = GOLD.full, rim: string = GOLD.deep): void => {
  const star = (k: number): Pt[] => Array.from({ length: 30 }, (_, i): Pt => {
    const a = (i / 30) * Math.PI * 2
    const q = k * (0.58 + 0.42 * Math.abs(Math.cos(2.5 * a)) ** 0.62)
    return [x + Math.cos(a + turn) * q, y + Math.sin(a + turn) * q]
  })
  p.fill(rim, star(r + 1), 0).fill(petal, star(r), 0).dot(x, y, r * 0.27, GOLD.heart)
}

/** The cushions of the great tree, from the lowest up: middle, half the width, height, and how it is tipped. Left and right take turns, and no two are alike. */
const CUSHIONS: readonly (readonly [x: number, y: number, half: number, thick: number, tilt: number])[] = [
  [-86, -54, 58, 34, -0.07], [90, -72, 64, 37, 0.06], [-66, -108, 47, 33, -0.1], [66, -125, 45, 31, 0.09], [-50, -156, 39, 28, -0.04], [38, -168, 29, 24, 0.13], [-24, -192, 36, 31, -0.16],
]
/** Three more on the far side, in the shade of the others. */
const BEHIND: typeof CUSHIONS = [[34, -100, 28, 21, 0.05], [-26, -132, 24, 19, -0.05], [4, -172, 24, 20, 0]]
/** Its trunk goes one way and comes back, twice. Thirty years of somebody's patience, and every bend of it was meant. */
const TRUNK: readonly Joint[] = [
  [-2, 3, 27], [0, -8, 22], [9, -22, 18], [22, -36, 18], [28, -50, 15.6], [20, -66, 12.6], [3, -80, 13], [-11, -95, 12.4], [-16, -110, 9], [-6, -126, 9.4], [8, -140, 7.6], [11, -154, 5.6],
  [2, -168, 5], [-10, -180, 4], [-18, -192, 2.6],
]
/** Its roots have no more room in there. */
const ROOTS: readonly (readonly [path: Path, from: number])[] = [
  [[[-12, -14], [-30, -7], [-44, -4], [-53, 3], [-55, 15]], 15], [[[12, -12], [30, -6], [42, -4], [51, 3], [52, 19]], 15], [[[-8, -6], [-20, -1], [-28, 4], [-30, 14], [-27, 23]], 11],
  [[[8, -6], [17, 0], [24, 5], [25, 16]], 10], [[[-2, -4], [-3, 3], [-7, 9], [-6, 17]], 9],
]
const RED = '#cf4a2c'

/** One cushion of blossom: puffs side by side on a foot that is almost flat, lit from the upper left, with single flowers and red buds round its rim. */
function cushion(p: Print, half: number, thick: number, r: () => number, dim = false): void {
  const many = Math.round(half / 9) + 2
  const puffs = Array.from({ length: many }, (_, i) => {
    const u = -1 + (2 * i) / (many - 1) + (i % (many - 1) ? (r() - 0.5) * 0.18 : 0)
    const high = Math.max(0, 1 - u * u) ** 0.55
    return { x: u * half * 0.84, y: -thick * (0.28 + 0.24 * high + r() * 0.13), rx: half * (1.4 / many) * (0.84 + r() * 0.5) + 3.4, ry: thick * (0.26 + 0.24 * high + r() * 0.12) }
  })
  const all = (dx: number, dy: number, k: number, pick: (x: number) => boolean = () => true): Pt[] =>
    bunch(puffs.filter((q) => pick(q.x)).map((q) => oval(q.x + dx, q.y + dy, q.rx * k, q.ry * k)))
  const tone = dim ? { base: '#8a4f16', foot: '#6f3f14', full: GOLD.shade, light: '#e8a023', spark: GOLD.full, rim: '#8a4f16', dark: '#6f3f14' }
    : { base: GOLD.shade, foot: GOLD.deep, full: GOLD.full, light: GOLD.light, spark: GOLD.spark, rim: GOLD.shade, dark: GOLD.deep }
  // Twigs under it and out at both ends, with a bud on every one.
  const some = dim ? 5 : 8 + Math.round(half / 9)
  const twigs = Array.from({ length: some }, (_, k): readonly [Pt, Pt, Pt] => {
    const u = -1.02 + (2.04 * (k + r() * 0.9)) / some
    const down = r() < 0.36
    const [x, y] = [u * half * 0.92, -thick * (down ? 0.16 : 0.5 + 0.3 * Math.max(0, 1 - u * u))]
    const a = down ? Math.PI / 2 - u * 0.9 : -Math.PI / 2 + u * 1.2 + (r() - 0.5) * 0.6
    const long = (down ? 6 : 8) + r() * 8 + (down ? 0 : thick * 0.16)
    return [[x, y], [x + Math.cos(a) * long * 0.5 + (r() - 0.5) * 4, y + Math.sin(a) * long * 0.5], [x + Math.cos(a) * long, y + Math.sin(a) * long]]
  })
  p.fill(WOOD.dark, bunch(twigs.map((t) => bough(curve(t, false, 3), 2, 1.1))), 0)
  p.fill(tone.foot, all(1.5, 3.6, 1), 0).fill(tone.base, all(0, 0, 1), 0)
  p.fill(tone.full, all(-1.8, -2.4, 0.86, (x) => x < half * 0.62), 0).fill(tone.light, all(-3.4, -4.6, 0.62, (x) => x < half * 0.24), 0)
  // Flower beside flower. Where the light does not get they are a tone darker.
  const n = Math.round((half * thick) / 38)
  for (let k = 0; k < n; k++) {
    const u = -1 + (2 * (k + 0.5)) / n
    const row = (k * 0.618) % 1
    const [x, y] = [(u + (r() - 0.5) * 0.08) * half * 1.02, -thick * (0.06 + (0.24 + 0.68 * (1 - u * u) ** 0.5) * (0.05 + row))]
    const lit = u * 0.62 - row * 0.55 + r() * 0.24 < 0.02
    flower(p, x, y, (r() < 0.16 ? 6.8 : 4.2) + r() * 2.2, r() * 6, lit ? (r() < 0.36 ? tone.spark : tone.light) : tone.full, lit ? tone.rim : tone.dark)
  }
  for (const [k, [, [mx, my], [x, y]]] of twigs.entries()) {
    if (k % 3 === 1 && !dim) flower(p, x, y, 4.8 + r() * 1.4, k, x < half * 0.2 ? GOLD.light : GOLD.full, GOLD.deep)
    else p.fill(k % 4 ? RED : BUD[0], oval(x, y, 2.1, 2.8), 0).fill(k % 4 ? BUD[0] : RED, oval((x + mx) / 2 + 2, (y + my) / 2, 1.5, 1.9), 0)
  }
}

/** One tree in thirty is worth more than a motorbike, and this is the one they talk about as far as Quy Nhơn. Its origin is the middle of the rim of the pot. */
function great(p: Print): void {
  const r = rng(12)
  const at = (i: number): Pt => [TRUNK[i]![0], TRUNK[i]![1]]
  const pad = ([x, y, half, thick, tilt]: (typeof CUSHIONS)[number], dim = false): void => void p.at(x, y, () => cushion(p, half, thick, r, dim), tilt)
  for (const q of BEHIND) pad(q, true)
  // A bough for every cushion, from where the trunk turns.
  const boughs = CUSHIONS.map(([x, y], i) => {
    const [a, b] = at([3, 4, 7, 6, 8, 10, 12][i]!)
    return curve([[a, b], [a + (x - a) * 0.3, b + (y - b) * 0.1 - 4], [a + (x - a) * 0.56, y + 5], [x, y - 2], [x + (x - a) * 0.34, y - 7]], false, 5)
  })
  p.fill(WOOD.dark, bunch(boughs.map((b, i) => bough(b, 10 - i, 2))), 0)
  p.fill(WOOD.lit, bunch(boughs.map((b, i) => bough(b.slice(1, 15).map(([x, y]): Pt => [x - 0.6, y - 1.7]), 3.8 - i * 0.35, 0.8))), 0)
  pad(CUSHIONS[5]!)
  pad(CUSHIONS[6]!)
  // Knots where boughs were taken off, long ago.
  const burls = [oval(42, -44, 7, 9), oval(-24, -101, 6, 8), oval(-19, -13, 9, 8), oval(15, -146, 5, 6)]
  const wood = bunch([tube(TRUNK, 5), ...burls, ...ROOTS.map(([path, w]) => bough(curve(path, false, 4), w, 3.4))])
  p.fill(WOOD.full, wood, 0)
  p.inside(wood, () => {
    const beside = (off: number, wide: number, to = TRUNK.length): Pt[] => tube(TRUNK.slice(0, to).map(([x, y, w], i): Joint => [x + w * (off + (i % 2 ? 0.1 : -0.1)), y, w * wide]), 5)
    p.fill(WOOD.dark, beside(0.88, 0.6), 0).fill(WOOD.lit, beside(-0.52, 0.34), 0).fill('#b08462', beside(-0.72, 0.13, 13), 0)
    for (const [path, w] of ROOTS) p.fill(WOOD.lit, bough(curve(path, false, 4).map(([x, y]): Pt => [x - 0.8, y - w * 0.16]), w * 0.4, 1), 0)
    p.fill('#b08462', oval(39, -47, 3.4, 5), 0).fill('#b08462', oval(-26, -103, 3, 4.6), 0).fill('#b08462', oval(-22, -15, 4, 4.4), 0)
    // The bark is cut along the way it has grown.
    for (let k = 0; k < 74; k++) {
      const t = r() * (TRUNK.length - 2)
      const [[x0, y0, w0], [x1, y1]] = [TRUNK[Math.floor(t)]!, TRUNK[Math.floor(t) + 1]!]
      const [q, off] = [t % 1, (r() * 1.8 - 0.9) * w0]
      const [x, y, a, long] = [x0 + (x1 - x0) * q + off, y0 + (y1 - y0) * q, Math.atan2(y1 - y0, x1 - x0) + (r() - 0.5) * 0.3, 3 + r() * w0 * 0.6]
      p.fill(off > w0 * 0.3 ? WOOD.full : off < -w0 * 0.3 && r() < 0.4 ? '#b08462' : WOOD.dark, bough([[x, y], [x + Math.cos(a) * long, y + Math.sin(a) * long]], 1.5, 0.7), 0)
    }
    p.fill(WOOD.dark, oval(18, -58, 4.6, 6.8), 0).fill('#c39a74', oval(17, -58.6, 2.7, 4.6), 0)
  })
  // She has been looking for the way out for a while. This is a cul-de-sac.
  p.at(-17, -44.5, () => hooded(p), 0.16, 0.15)
  for (const i of [4, 3, 2, 1, 0]) pad(CUSHIONS[i]!)
}

/** Deep blue glaze, a white rim, and a flower in a white field. The rim is `w` wide and on y = 0. */
function glazed(p: Print, w: number, h: number): void {
  const [blue, lit, shade, white] = ['#2f6b93', '#5e9cbd', '#1f4b6d', '#fffaec']
  const stand: Path = [[-0.4, 0.96], [0.4, 0.96], [0.45, 1.3], [0.36, 1.3], [0.3, 1.12], [-0.3, 1.12], [-0.36, 1.3], [-0.45, 1.3]]
  p.fill(WOOD.dark, curve(stand.map(([x, y]): Pt => [x * w, y * h]), true, 3), 0)
  const belly = [...curve([[-0.47, 0.1], [-0.488, 0.34], [-0.44, 0.68], [-0.35, 1.02]].map(([x, y]): Pt => [x! * w, y! * h]), false, 5),
    ...curve([[0.35, 1.02], [0.44, 0.68], [0.488, 0.34], [0.47, 0.1]].map(([x, y]): Pt => [x! * w, y! * h]), false, 5)]
  p.fill(blue, belly, 0)
  p.inside(belly, () => {
    p.fill(shade, [...curve([[w * 0.22, 0], [w * 0.29, h * 0.36], [w * 0.2, h * 0.72], [w * 0.22, h * 1.1]], false, 5), [w * 0.6, h * 1.1], [w * 0.6, 0]], 0)
    p.fill(lit, curve([[-w * 0.43, h * 0.2], [-w * 0.385, h * 0.22], [-w * 0.35, h * 0.6], [-w * 0.29, h * 0.94], [-w * 0.33, h * 0.92], [-w * 0.41, h * 0.56]], true, 4), 0)
    p.fill(white, curve([[-w * 0.24, h * 0.56], [-w * 0.15, h * 0.36], [w * 0.13, h * 0.36], [w * 0.22, h * 0.56], [w * 0.13, h * 0.86], [-w * 0.15, h * 0.86]], true, 5), 0)
    for (const [x, q] of [[-w * 0.01, 6.6], [-w * 0.13, 3.4], [w * 0.11, 3.4]] as const) for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2
      p.dot(x + Math.cos(a) * q * 0.62, h * 0.61 + Math.sin(a) * q * 0.62, q * 0.42, blue)
    }
  })
  // Moss, and the rim round it.
  p.fill('#6f8f4a', curve([[-w * 0.46, 1], [-w * 0.3, -h * 0.13], [0, -h * 0.2], [w * 0.3, -h * 0.13], [w * 0.46, 1]], true, 5), 0)
  p.fill(white, rect(-w * 0.515, -h * 0.05, w * 1.03, h * 0.22, 3), 0).fill('#cfcab4', rect(w * 0.22, -h * 0.05, w * 0.295, h * 0.22, 3), 0)
}

/** One petal, lying however it has fallen. */
const lock = (x: number, y: number, turn: number, long: number): Pt[] => oval(0, 0, long, long * 0.56).map(([a, b]): Pt => [x + a * Math.cos(turn) - b * Math.sin(turn), y + (a * Math.sin(turn) + b * Math.cos(turn)) * 0.8])

/** People seen from very far off: they are there to make the tree big. */
type Mite = { x: number; y: number; shirt: string; legs?: string; hat?: string; up?: boolean; tall?: number }
const mite = (p: Print, { x, y, shirt, legs = '#3c4a50', hat, up, tall = 17 }: Mite): void => void p.at(x, y, () => {
  p.fill(legs, [[-2.6, 0], [-2.2, -8], [2.4, -8], [2.8, 0], [0.9, 0], [0.2, -5], [-0.9, 0]], 0)
  p.fill(shirt, curve([[-2.9, -7], [-3.1, -12.4], [0, -13.6], [3.1, -12.4], [2.9, -7]], true, 3), 0)
  if (up) p.fill(shirt, bough([[2, -12], [5.4, -14.6], [6.4, -18.4]], 2.1, 1.7), 0)
  p.dot(0, -15.4, 2.2, C.skin)
  if (hat) p.fill(hat, [[-4.4, -15.8], [0, -19.6], [4.4, -15.8]], 0)
  else p.fill(C.black, oval(0, -16.4, 2.4, 1.7), 0)
}, 0, tall / 17)

/** One in a rank, too far off for petals: a pot on its block, a trunk with a bend in it, a haze of buds, sparks of gold. */
function little(p: Print, x: number, h: number, r: () => number, pale: number): void {
  const tone = (c: string): string => blend(c, LEAF.haze, pale)
  const [lean, w] = [r() < 0.5 ? -1 : 1, h * 0.46]
  const [block, pot] = [h * 0.13, h * 0.15]
  p.fill(tone(POT.block), [[x - w * 0.36, 0], [x - w * 0.36, -block], [x + w * 0.36, -block], [x + w * 0.36, 0]], 0)
  p.fill(tone(POT.dim), [[x + w * 0.1, 0], [x + w * 0.1, -block], [x + w * 0.36, -block], [x + w * 0.36, 0]], 0)
  const [y, clay] = [-block - pot, r() < 0.26 ? POT.green : POT.brick]
  const trunk = curve([[x, y + 1], [x + lean * w * 0.28, y - h * 0.13], [x - lean * w * 0.16, y - h * 0.3], [x + lean * w * 0.06, y - h * 0.52], [x, y - h * 0.68]], false, 4)
  const pads: readonly (readonly [number, number, number])[] = [[-0.58, 0.28, 0.58], [0.56, 0.36, 0.58], [-0.4, 0.5, 0.5], [0.36, 0.58, 0.46], [0, 0.71, 0.38]]
  for (const [dx, up, s] of pads) {
    const cloud = oval(x + dx * w, y - up * h, s * w, h * 0.075).filter((_, i) => i % 2 === 0).map(([a, b], i): Pt => (i % 2 ? [a, b + h * 0.012] : [a + h * 0.02, b - h * 0.018]))
    p.faint(0.72, () => p.fill(tone('#ecc62f'), curve(cloud, true, 3), 0))
  }
  p.fill(tone(WOOD.dark), bough(trunk, Math.max(1.8, h * 0.065), 1), 0)
  p.fill(tone(clay), [[x - w * 0.46, y], [x + w * 0.46, y], [x + w * 0.28, -block], [x - w * 0.28, -block]], 0)
  p.fill(tone(blend(clay, C.black, 0.25)), [[x + w * 0.14, y], [x + w * 0.46, y], [x + w * 0.28, -block], [x + w * 0.08, -block]], 0)
  const limbs = pads.map(([dx, up]) => curve([[x, y - up * h * 0.82], [x + dx * w * 0.6, y - (up - 0.02) * h], [x + dx * w * 1.5, y - up * h]], false, 3))
  p.fill(tone(WOOD.dark), bunch(limbs.map((l) => bough(l, Math.max(1, h * 0.022), 0.7))), 0)
  for (const [dx, up, s] of pads) {
    const n = Math.round(4 + h / 9)
    for (let k = 0; k < n; k++) {
      const [bx, by] = [x + dx * w + (-1 + (2 * (k + r())) / n) * s * w, y - up * h - (r() - 0.35) * h * 0.1]
      const gold = r() < 0.6
      const size = Math.max(1, h * (gold ? 0.027 : 0.014))
      p.dot(bx, by, size, gold ? tone(r() < 0.5 ? GOLD.full : GOLD.light) : tone(BUD[k % 2]!))
      if (gold && h > 60) p.dot(bx, by, size * 0.34, GOLD.heart)
    }
  }
}

/** So many of them side by side, `d` deep in the picture. Every row is spaced by the same rule, so that the lanes between them all run to one point. */
const LANE = 250
const rank = (d: number, many: number, seed: number, bulbs = false): Cut => {
  const [gap, h] = [LANE * d, 162 * d + 4]
  const [pole, half] = [h * 1.42, (gap * many) / 2]
  return {
    w: gap * many, h: Math.max(h * 1.12, bulbs ? pole : 0) + 2, under: 3,
    draw(p) {
      const r = rng(seed)
      const pale = Math.max(0, 0.56 - d * 1.35)
      if (bulbs) for (let x = -half; x <= half; x += gap * 2) p.fill(blend('#8c8a72', LEAF.haze, pale), rect(x - 1, -pole, 2, pole, 0), 0)
      for (let i = 0; i < many; i++) little(p, (i + 0.5 - many / 2) * gap, h * (0.88 + r() * 0.24), r, pale)
      // At night they are guarded by light bulbs.
      if (bulbs) for (let x = -half; x < half; x += gap * 2) {
        const wire = curve([[x, -pole], [x + gap, -pole * 0.86], [x + gap * 2, -pole]], false, 6)
        p.fill(blend('#6d6f5e', LEAF.haze, pale), bough(wire, 1, 1), 0)
        for (const q of [2, 6, 10]) p.fill('#fffbe6', oval(wire[q]![0], wire[q]![1] + 3.2, 2, 2.8), 0)
      }
    },
  }
}
/** Which drawing stands how deep, drawn for which depth, and how many trees it has. */
const RANKS = [
  ['ranks', 0.13, 0.2, 16, 0.7], ['ranks', 0.18, 0.2, 16, 0.9], ['ranksB', 0.25, 0.3, 10, 1], ['ranksB', 0.35, 0.3, 10, 1], ['ranksC', 0.48, 0.6, 6, 1], ['ranksC', 0.67, 0.6, 6, 1],
] as const

/**
 * A mai as they raise it here: a trunk that leans one way and comes back, bare twigs in flat layers, every leaf picked off weeks ago so that
 * it flowers on the day. Fat buds, and here and there a flower that could not wait. It stands on its block of cement.
 */
function mai(p: Print, h: number, w: number, seed: number, { clay = POT.brick, block = 26, bloom = 0.13 }: { clay?: string; block?: number; bloom?: number } = {}): void {
  const r = rng(seed)
  const lean = r() < 0.5 ? -1 : 1
  if (block) p.shape(POT.block, rect(-24, -block, 48, block, 1), 1.9).fill(POT.dim, rect(9, -block + 2, 13, block - 3, 1), 0)
  const y = -block - 20
  p.shape(clay, curve([[-29, y], [-27, y + 9], [-17, y + 20], [17, y + 20], [27, y + 9], [29, y]], false, 4), 2.1)
  p.fill(blend(clay, C.black, 0.24), curve([[12, y + 4], [26, y + 4], [23, y + 11], [16, y + 18], [6, y + 18]], true, 4), 0)
  const s = h - block - 24
  const bends: Path = [[0, 0], [0.18, 0.15], [0.05, 0.32], [-0.13, 0.48], [-0.02, 0.7], [0.05, 0.93]]
  const spine = curve(bends.map(([a, b]): Pt => [lean * w * a, y - (b ? s * b : 3)]))
  const on = (t: number): Pt => spine[Math.min(spine.length - 1, Math.round(t * (spine.length - 1)))]!
  const tips: [number, number, number][] = []
  const bare: Pt[][] = []
  const boughs = 8
  for (let i = 0; i < boughs; i++) {
    const t = 0.36 + (0.6 * i) / (boughs - 1)
    const to = (i % 2 ? -1 : 1) * lean
    const [x0, y0] = on(t)
    const reach = (w / 2) * (1.12 - 0.72 * ((t - 0.36) / 0.6)) * (0.86 + r() * 0.26)
    const [x1, y1] = [to * reach, y0 - 6 - r() * 9]
    const limb = curve([[x0, y0], [x0 + (x1 - x0) * 0.3, y0 - 9], [x0 + (x1 - x0) * 0.66, y1 - 3], [x1, y1]], false, 5)
    bare.push(bough(limb, 4.6 - t * 1.4, 1.5))
    const n = 5 + Math.round(reach / 14)
    for (let k = 0; k < n; k++) {
      const [bx, by] = limb[Math.min(limb.length - 1, Math.round((0.26 + (0.74 * (k + r() * 0.6)) / n) * (limb.length - 1)))]!
      const a = -Math.PI / 2 + to * (0.25 + r() * 0.75) * (k % 3 ? 1 : -0.8)
      const long = 8 + r() * 11 * (1.1 - t * 0.5)
      const tip: Pt = [bx + Math.cos(a) * long, by + Math.sin(a) * long * 0.86]
      bare.push(bough(curve([[bx, by], [bx + Math.cos(a) * long * 0.5 + (r() - 0.5) * 3, by + Math.sin(a) * long * 0.4], tip], false, 3), 2, 1))
      tips.push([tip[0], tip[1], r()])
      if (r() < 0.6) tips.push([bx + (r() - 0.5) * 5, by - 2 - r() * 3, 0.5 + r() * 0.5])
    }
  }
  tips.push([on(1)[0], on(1)[1] - 2, 0.01])
  p.fill(WOOD.dark, bunch(bare), 0)
  p.shape(WOOD.full, bough(spine, 12, 2.6), 1.7).fill(WOOD.lit, bough(spine.slice(0, 20).map(([x, q]): Pt => [x - 2, q]), 3.4, 1), 0)
  p.shape(blend(clay, C.white, 0.18), rect(-31, y - 5, 62, 7, 2), 1.9)
  for (const [bx, by, q] of tips) if (q >= bloom) {
    p.dot(bx, by, 2.9, WOOD.dark).dot(bx - 0.4, by - 0.5, 2.1, BUD[q < 0.5 ? 0 : 1]).dot(bx + 3.6, by + 1.6, 2, WOOD.dark).dot(bx + 3.4, by + 1.2, 1.4, BUD[0])
  }
  for (const [bx, by, q] of tips) if (q < bloom) flower(p, bx, by, 6.4 + q * 12, q * 40, q < bloom / 2 ? GOLD.light : GOLD.full)
}

// The country round it ---------------------------------------------------------------------------

/** Two flat tones and a foot that is gone in the haze. The edge between light and shade is never straight. */
function mound(p: Print, line: Path, lit: string, shade: string, foot: string, edge: Path, mist = 0.5): void {
  const [left, right] = [line[0]![0], line.at(-1)![0]]
  const top = Math.min(...line.map((q) => q[1]))
  p.block(lit, line, 0.3)
  p.inside(line, () => {
    p.block(shade, [...curve(edge, false, 6), [right + 20, 9], [right + 20, top - 20]], 0.3)
    p.wash([[0, foot + '00'], [1, foot]], [[left - 9, top * mist], [right + 9, top * mist], [right + 9, 9], [left - 9, 9]], undefined, undefined, 0)
  })
}

/** Coconut palms and bamboo between the fields, each of one flat colour. */
function coconut(p: Print, x: number, h: number, lean: number, colour: string, seed: number): void {
  const r = rng(seed)
  const [tx, ty, s] = [x + lean, -h, h * 0.4]
  p.fill(colour, bough(curve([[x, 0], [x + lean * 0.25, -h * 0.45], [tx, ty]], false, 5), Math.max(1.6, h * 0.05), Math.max(1.1, h * 0.03)), 0)
  p.fill(colour, bunch(Array.from({ length: 9 }, (_, i): Pt[] => {
    const a = -Math.PI * (0.02 + (0.96 * i) / 8) + (r() - 0.5) * 0.16
    const [ex, ey] = [tx + Math.cos(a) * s, ty + Math.sin(a) * s * 0.62 + s * (0.34 + 0.2 * Math.abs(Math.cos(a)))]
    const top: Pt = [tx + Math.cos(a) * s * 0.56, ty + Math.sin(a) * s * 0.74 - s * 0.05]
    return [...curve([[tx, ty], top, [ex, ey]], false, 5), ...curve([[ex, ey], [top[0] * 0.98 + tx * 0.02, top[1] + s * 0.24], [tx, ty + s * 0.07]], false, 5)]
  })), 0)
}
function bamboo(p: Print, x: number, h: number, n: number, colour: string, seed: number): void {
  const r = rng(seed)
  const green: Pt[][] = []
  for (let c = 0; c < n; c++) {
    const [a, long] = [(c - (n - 1) / 2) * (0.9 / n) + (r() - 0.5) * 0.1, h * (0.76 + r() * 0.3)]
    const lean = Math.sin(a) * long
    const cane = curve([[x + c * 1.2, 0], [x + lean * 0.4, -long * 0.6], [x + lean * 0.9, -long * 0.95], [x + lean * 1.4 + Math.sign(a) * h * 0.06, -long * 0.84]], false, 6)
    green.push(bough(cane, 1.8, 0.8))
    for (let k = 6; k < cane.length; k += 2) for (const dir of [-1, 1]) {
      const [px, py] = cane[k]!
      const [b, leaf] = [0.55 + r() * 0.9, h * (0.16 + r() * 0.12)]
      const [ex, ey] = [px + Math.cos(b) * leaf * dir, py + Math.sin(b) * leaf]
      green.push([[px, py], [(px + ex) / 2 + 2, (py + ey) / 2 - 1.4], [ex, ey], [(px + ex) / 2 - 2, (py + ey) / 2 + 1.4]])
    }
  }
  p.fill(colour, bunch(green), 0)
}
/** A house of one storey under old tiles. */
function house(p: Print, x: number, w: number, roof: string, wall: string): void {
  const h = w * 0.2
  p.fill(wall, rect(x - w * 0.42, -h, w * 0.84, h, 0), 0).fill(blend(wall, LEAF.mid, 0.5), rect(x + w * 0.14, -h, w * 0.28, h, 0), 0)
  p.fill(LEAF.mid, rect(x - w * 0.09, -h * 0.72, w * 0.15, h * 0.72, 0), 0)
  p.fill(roof, [[x - w * 0.5, -h], [x - w * 0.38, -h - w * 0.2], [x + w * 0.38, -h - w * 0.2], [x + w * 0.5, -h]], 0)
  p.fill(blend(roof, LEAF.mid, 0.4), [[x + w * 0.1, -h], [x + w * 0.2, -h - w * 0.2], [x + w * 0.38, -h - w * 0.2], [x + w * 0.5, -h]], 0)
}

/** A Cham tower as one sees it from the main road: steps of brick, each smaller than the one below. */
function tower(p: Print, x: number, y: number, w: number, h: number, steps = 3): void {
  const [lit, dim] = ['#dc9f80', '#b87c70']
  const course = (cy: number, cw: number, ch: number): void => {
    p.fill(lit, [[x - cw / 2, cy], [x - cw / 2, cy - ch], [x + cw / 2, cy - ch], [x + cw / 2, cy]], 0)
    p.fill(dim, curve([[x + cw * 0.12, cy], [x + cw * 0.2, cy - ch * 0.5], [x + cw * 0.08, cy - ch], [x + cw / 2, cy - ch], [x + cw / 2, cy]], true, 3), 0)
  }
  course(y, w, h * 0.5)
  course(y - h * 0.47, w * 1.12, h * 0.05)
  let [top, wide] = [y - h * 0.5, w * 0.84]
  for (let i = 0; i < steps; i++) {
    const ch = (h * 0.5) / (steps + 0.4)
    course(top, wide, ch)
    course(top - ch * 0.8, wide * 1.12, ch * 0.2)
    top -= ch
    wide *= 0.7
  }
  p.fill(lit, [[x - wide / 2, top], [x, top - h * 0.09], [x + wide / 2, top]], 0)
}

/** Lanes between the ranks, trodden pale, all running to one point. */
const lanes = (f: Field): void => {
  const { g } = f
  const step = ((LANE / 100) * Math.min(f.top / 4.4, f.w / 5)) / f.m(1)
  const reach = f.w / f.m(1) / 2 / 0.1
  g.fillStyle = '#dcebca'
  g.beginPath()
  for (let k = Math.floor((f.at - reach - 24) / step); k <= (f.at + reach - 24) / step; k++) {
    const at = 24 + k * step
    g.moveTo(f.x(at - step * 0.13, 0.1), f.y(0.1))
    g.lineTo(f.x(at + step * 0.13, 0.1), f.y(0.1))
    g.lineTo(f.x(at + step * 0.16, 1), f.y(1))
    g.lineTo(f.x(at - step * 0.16, 1), f.y(1))
  }
  g.fill()
}

// Along the road ---------------------------------------------------------------------------------

export const pole = (p: Print, from: Pt, to: Pt, width = 5): void => {
  p.fill(C.black, bough([from, to], width + 3.2, width + 2.6), 0).fill(BAMBOO, bough([from, to], width, width * 0.86), 0)
  for (const t of [0.24, 0.5, 0.76]) {
    const [x, y] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const [nx, ny] = [-(to[1] - from[1]), to[0] - from[0]]
    const n = Math.hypot(nx, ny) || 1
    p.line([[x - (nx / n) * width * 0.6, y - (ny / n) * width * 0.6], [x + (nx / n) * width * 0.6, y + (ny / n) * width * 0.6]], 1.3)
  }
}

/** Red plastic, 28 centimetres high. The whole country sits on it. */
export function stool(p: Print, x: number, y = 0, colour: string = C.red): void {
  for (const [a, b] of [[-11, -15], [11, 15]] as const) p.shape(blend(colour, C.black, 0.15), [[x + a - 3, y - 24], [x + a + 3, y - 24], [x + b + 2, y], [x + b - 3, y]], 1.7)
  p.shape(blend(colour, C.black, 0.28), rect(x - 12, y - 15, 24, 4, 1), 1.4).shape(colour, rect(x - 14, y - 28, 28, 6, 2), 1.9)
}

function banner(p: Print): void {
  pole(p, [-128, 0], [-126, -246], 6)
  pole(p, [128, 0], [127, -240], 6)
  const cloth = [...curve([[-126, -238], [-60, -231], [40, -229], [126, -233]], false, 6), ...curve([[126, -178], [40, -173], [-60, -176], [-126, -184]], false, 6)]
  dress(p, POT.brick, cloth, 5, 2.4)
  p.text('MAI VÀNG AN NHƠN', 0, -211, 27, C.white).text('BÁN MAI TẾT, SỈ VÀ LẺ', 0, -187, 13.5, '#ffdf7a')
  for (const [x, y] of [[-126, -236], [-126, -187], [126, -231], [126, -181]] as const) p.line([[x - 5, y - 3], [x + 5, y + 3]], 1.6).line([[x - 5, y + 3], [x + 5, y - 3]], 1.6)
}

/** Two or three weeks they live out here, until the last tree is sold. The staff is for whoever comes at two in the morning. */
function tent(p: Print): void {
  p.fill('#4a5b52', [[-104, -4], [-100, -150], [96, -172], [100, -4]], 0)
  // What there is in it: a camp bed, a jacket on a nail, the kettle.
  p.shape('#8fb3a6', rect(-92, -42, 120, 9, 2), 1.8).shape(C.white, curve([[-90, -43], [-88, -56], [-62, -56], [-58, -43]], true, 4), 1.7)
  p.lines([[[-84, -33], [-84, -4]], [[20, -33], [20, -4]]], 3)
  p.shape('#d9a441', curve([[-50, -43], [-46, -52], [-10, -53], [24, -48], [26, -42]], true, 4), 1.8).line(curve([[-30, -52], [-26, -44]]), 1.2)
  p.line(curve([[-4, -53], [-2, -44]]), 1.2)
  p.shape(C.blue, [[-52, -116], [-42, -126], [-36, -122], [-30, -126], [-20, -116], [-25, -106], [-28, -110], [-27, -84], [-45, -84], [-44, -110], [-47, -106]], 1.7)
  p.line([[-36, -122], [-36, -86]], 1.1).line(curve([[-40, -125], [-36, -132], [-32, -125]]), 1.3)
  pole(p, [-104, 0], [-101, -156], 5)
  pole(p, [100, 0], [97, -180], 5)
  const roof: Path = [[-122, -140], [-101, -160], [97, -184], [124, -164], ...curve([[124, -164], [60, -152], [-10, -150], [-122, -140]], false, 5)]
  p.fill('#5f97a5', roof, 0)
  p.inside(roof, () => {
    for (let x = -132; x < 130; x += 38) p.fill('#f3ecd8', [[x + 26, -200], [x + 45, -200], [x + 31, -130], [x + 9, -130]], 0)
    p.faint(0.42, () => p.fill('#1d3a3e', curve([[30, -190], [22, -168], [34, -140], [140, -140], [140, -200]], false, 4), 0))
  })
  p.line(roof, 2.4, C.black, true)
  // Kettle on three bricks.
  for (const x of [46, 58, 70]) p.shape(POT.brick, rect(x - 5, -9, 10, 9, 1), 1.5)
  p.shape('#d9862f', curve([[50, -9], [54, -17], [58, -11], [62, -18], [66, -9]], true, 3), 1.2)
  p.shape(C.grey, curve([[44, -20], [47, -34], [58, -38], [69, -34], [72, -20], [58, -17]], true), 2).line(curve([[46, -34], [58, -52], [70, -34]]), 2.2)
  p.shape(C.grey, curve([[70, -28], [80, -36], [83, -33], [72, -22]], true, 4), 1.6).dot(58, -39, 2.2)
  // Two metres of hardwood, oiled by her grandmother's hands and her own.
  p.shape('#a8713c', bough([[128, 1], [84, -222]], 6, 5), 1.9)
  for (const t of [0.42, 0.47, 0.52]) p.shape(C.red, bough([[128 - 44 * (t - 0.017), 1 - 223 * (t - 0.017)], [128 - 44 * (t + 0.017), 1 - 223 * (t + 0.017)]], 7.4, 7.4), 1.2)
}

/** A soft hat with a cape, sewn from the rest of a pair of pyjamas. */
function flowered(p: Print): void {
  const hat = curve([[24, -30], [15, -34], [12, -45], [0, -49], [-12, -45], [-16, -33], [-19, -14], [-23, 3], [-8, 6], [-2, -4], [-1, -16], [0, -27], [10, -29]], true)
  dress(p, '#e98c78', hat, 3, 2.2)
  p.inside(hat, () => {
    for (const [x, y, r] of [[-8, -40, 5], [4, -43, 4], [-13, -27, 4.6], [-5, -18, 3.6], [-15, -7, 4.6], [7, -33, 3.6], [-7, -2, 3.8], [18, -31, 3]] as const) {
      for (let i = 0; i < 5; i++) p.fill(C.white, oval(x + Math.cos(i * 1.257) * r * 0.62, y + Math.sin(i * 1.257) * r * 0.62, r * 0.46), 0)
      p.dot(x, y, r * 0.3, C.yellow)
    }
  })
  p.line(hat, 2.2, C.black, true).line(curve([[-13, -34], [0, -31], [15, -34]]), 1.4).line(curve([[0, -10], [5, -4], [9, -5]]), 2, C.white)
}

/** Four leaves are left on that tree, and she sees them all. */
function aunt(p: Print, reaching: boolean): void {
  const leaf = (x: number, y: number, turn = 0): void => void p.at(x, y, () => p.shape('#6fa04c', curve([[0, 0], [-6, -5], [-14, -4], [-8, 2]], true, 4), 1.2), turn)
  for (const [x, y, turn] of [[38, -1, 0], [52, 0, 2.6], [22, 1, 0.4], [-44, 0, 3]] as const) leaf(x, y, turn)
  stool(p, -8)
  p.at(-8, -28, () => {
    person(p, {
      top: '#7d9fb8', legs: '#3f3a4e', step: 4, shoes: '#c9583a',
      near: reaching ? [[21, -118], [40, -110]] : [[8, -90], [27, -82]], far: reaching ? [[16, -106], [36, -118]] : [[20, -104], [38, -104]],
    })
    p.at(1, -121, () => {
      side(p, { eyes: reaching ? 'open' : 'shut' })
      flowered(p)
    }, reaching ? 0.06 : 0.16)
  })
  if (reaching) leaf(50, -138, 0.4)
  else leaf(30, -88, -0.6)
}

/** So much for the price. */
const sigh = (p: Print, x: number, y: number, turn: 1 | -1): void => void p.at(x, y, () => {
  p.shape(C.white, curve([[0, 0], [8, -7], [18, -6], [24, -12], [34, -8], [33, 1], [24, 5], [14, 3], [6, 5]], true, 5), 1.5)
  p.line(curve([[16, -1], [22, -5], [27, -2], [23, 1]], false, 4), 1.2)
}, 0, turn, 1)

/** One looks at the tree and sighs, the other looks at the sky and sighs. This is how one bargains here. */
function haggle(p: Print, his: boolean): void {
  p.at(-82, 0, () => {
    person(p, { top: '#e9dfc4', legs: '#51626d', belly: 6, short: true, near: [[15, -97], [13, -121]], far: [[-14, -94], [2, -86]] })
    p.at(1, -121, () => side(p, { mouth: his ? 'sigh' : 'flat', eyes: his ? 'shut' : 'open' }), 0.08)
    hand(p, 13, -128, 5)
  })
  p.at(84, 0, () => {
    person(p, { top: '#a85a72', legs: '#39414a', near: [[-19, -96], [-9, -77]], far: [[14, -97], [9, -78]] })
    p.at(1, -121, () => {
      side(p, { bun: true, eyes: his ? 'up' : 'shut', mouth: his ? 'flat' : 'sigh' })
      leafHat(p, '#4a8a7a')
    }, -0.3)
  }, 0, -1, 1)
  if (his) sigh(p, -58, -138, 1)
  else sigh(p, 62, -148, -1)
}

// The committee. One of them knows about trees, and the others know about him.
type Man = { x: number; tall: number; wide: number; shirt: string; legs: string; skin?: string; short?: boolean; bare?: boolean; head: Face; hat?: 'cap' | 'leaf' }
const MEN: readonly Man[] = [
  { x: -100, tall: 0.97, wide: 1.02, shirt: '#f3ead2', legs: '#6b6a5a', short: true, head: { hair: C.grey, bald: true } },
  { x: -36, tall: 1.06, wide: 0.88, shirt: '#4d8593', legs: '#4a3d31', head: { hair: C.black }, hat: 'cap' },
  { x: 32, tall: 0.95, wide: 1.26, shirt: '#d9a24a', legs: '#4c5f78', short: true, bare: true, head: { hair: C.black } },
  { x: 100, tall: 0.91, wide: 0.96, shirt: '#8a6a86', legs: '#3f4a42', head: { hair: C.grey }, hat: 'leaf' },
]
function men(p: Print): void {
  for (const { x, tall, wide, shirt, legs, short, bare } of MEN) p.at(x, 0, () => {
    for (const s of [-1, 1]) {
      if (bare) {
        p.shape(C.skin, tube([[s * 8, -50, 7], [s * 8.4, -26, 6.4], [s * 8.4, -7, 4.8]]), 2)
        p.shape(legs, tube([[s * 7.6, -78, 10.4], [s * 8.6, -60, 10], [s * 9, -40, 9.4]], 4), 2.1)
      } else p.shape(legs, tube([[s * 7.6, -78, 10], [s * 8.4, -42, 8.6], [s * 8.6, -7, 7]]), 2.1)
      p.shape(C.dark, curve([[s * 3, -5], [s * 9, -8], [s * 16, -5], [s * 17, 0], [s * 2, 0]], true, 4), 1.8)
    }
    const back = curve([[-10, -122], [-19, -117], [-21, -100], [-18.6, -84], [-19, -69], [19, -69], [18.6, -84], [21, -100], [19, -117], [10, -122], [0, -120]], true)
    dress(p, shirt, back, 5, 2.4)
    p.line(curve([[0, -116], [-1, -98], [0, -88]]), 1.2).line(curve([[-8, -72], [0, -74], [9, -72]]), 1.1)
    // Behind the back, one hand holds the other so that it cannot buy anything.
    for (const s of [1, -1]) arm(p, shirt, [s * 18, -112], [[s * 28, -94], [s * 7, -81]], short)
    p.shape(C.skin, oval(0, -80, 6.6, 5.2), 1.7).lines([[[-3, -83], [-4, -77.6]], [[0.4, -84], [0, -77.4]], [[3.6, -83], [4, -77.6]]], 1)
  }, 0, wide * tall, tall)
}
/** Their heads, apart from the rest of them, because a goat is coming by. Origin a metre above the ground. */
const heads = (p: Print, look: -1 | 0 | 1): void => {
  for (const { x, tall, head, hat } of MEN) p.at(x, 100 - 120 * tall, () => {
    if (look) p.at(0, 0, () => side(p, { ...head, mouth: 'flat' }), 0, look, 1)
    else nape(p, head)
    if (hat === 'leaf') leafHat(p, look ? '#4a8a7a' : undefined)
    if (hat !== 'cap') return
    if (look) p.at(0, 0, () => cap(p, C.brick), 0, look, 1)
    else p.shape(C.brick, curve([[-15, -26], [-14.6, -38], [0, -46], [14.6, -38], [15, -26], [0, -23.6]], true), 2.1).line(curve([[-5, -26], [0, -31], [5, -26]]), 1.6)
  }, look ? 0 : x * 0.0006, 1, 1)
}

/** He has no room left on his bike, on his wife's lap or in his purse. But look at that one. */
function rider(p: Print): void {
  p.at(2, -28, () => {
    p.line([[-14, 10], [-22, 27]], 4)
    for (const x of [-62, 63]) p.at(x, 0, () => wheel(p))
    // On the rack: two pots, a mat, sweets for forty people.
    p.at(-52, -60, () => mai(p, 112, 88, 52, { block: 0, clay: POT.green, bloom: 0.16 }))
    p.shape('#d8c08a', rect(-104, -80, 36, 19, 1), 2).line([[-104, -71], [-68, -71]], 1.4, C.red).line([[-86, -80], [-86, -61]], 1.4, C.red)
    for (const [y, c] of [[-92, '#c9583a'], [-103, '#e2a63c']] as const) {
      p.shape(c, rect(-106, y, 40, 11, 3), 1.8).shape(C.white, oval(-106, y + 5.5, 3, 5), 1.4).dot(-106, y + 5.5, 1.2)
    }
    bike(p, { ...STRANGER, jacket: '#5b7f9c', helmet: '#f3ead2', trim: '#3f8a7c' })
    // Two bags on the handlebar.
    for (const [x, y, c] of [[70, -56, '#e2a63c'], [58, -60, '#f3ecd8']] as const) {
      p.line([[x - 5, y - 12], [x, y - 19], [x + 6, y - 12]], 1.6)
      p.shape(c, curve([[x - 8, y - 13], [x + 9, y - 13], [x + 12, y + 8], [x + 8, y + 14], [x - 8, y + 14], [x - 11, y + 8]], true, 4), 1.9)
      p.line([[x - 9, y - 3], [x + 10, y - 3]], 2, C.brick).line([[x - 10, y + 3], [x + 11, y + 3]], 2, C.brick)
    }
  })
}

const HAT = '#efdcae'
/** Hard as a board, three layers of leaf sewn with patterns, a silver knob on top. Horsemen used to wear them. */
function horseHat(p: Print, s = 1): void {
  p.at(0, 0, () => {
    const brim = curve([[34, 0], [16, 5], [0, 6], [-16, 5], [-34, 0]], false, 4)
    dress(p, HAT, [[-34, 0], [-20, -13], [-5, -24], [5, -24], [20, -13], [34, 0], ...brim], 6, 2.1)
    p.lines([curve([[-27, -6], [0, 0], [27, -6]]), curve([[-14, -17], [0, -13], [14, -17]])], 1, '#a67f3c')
    for (const x of [-15, -5, 5, 15]) p.dot(x, -7 + Math.abs(x) * -0.1, 1.7, '#b0543a')
    p.shape('#cfd6d2', curve([[-6, -23], [-3, -31], [0, -34], [3, -31], [6, -23], [0, -21]], true, 4), 1.6)
  }, 0, s)
}

function rack(p: Print): void {
  for (const x of [-85, 85]) pole(p, [x, 0], [x * 0.92, -196], 5)
  for (const y of [-172, -118, -64]) pole(p, [-84, y], [83, y], 3.6)
  for (const [i, y] of [-138, -84, -30].entries()) for (let k = 0; k < 3; k++) p.at(-54 + k * 54, y, () => horseHat(p, 0.74), (i + k) % 2 ? 0.03 : -0.03)
  dress(p, '#2f6a58', rect(-93, -226, 186, 36, 2), 4, 2.3)
  p.text('NÓN NGỰA GÒ GĂNG', 0, -207, 19, '#ffdf7a')
}

/** Three measures of hat for men, one for ladies, and, since a minute ago, one with two holes. */
function hatter(p: Print, showing: boolean): void {
  stool(p, showing ? 24 : 14, 0, '#4a8fa0')
  if (!showing) {
    p.at(18, 0, () => {
      p.shape('#5a4a5e', tube([[-4, -34, 11], [14, -42, 9.6], [25, -37, 8.4], [24, -20, 7], [22, -7, 5.8]]), 2.2)
      shoe(p, 22, 0, '#c9583a')
      dress(p, '#e3b04b', curve([[-9, -88], [3, -91], [11, -82], [12, -62], [10, -36], [-14, -32], [-15, -58], [-14, -78]], true), 4, 2.4)
      p.at(29, -52, () => horseHat(p, 0.8), 0.2)
      arm(p, '#e3b04b', [-1, -80], [[6, -58], [24, -62]])
      p.at(1, -88, () => side(p, { bun: true, eyes: 'shut', hair: C.grey }), 0.14)
    }, 0, -1, 1)
    return
  }
  p.at(24, -28, () => {
    arm(p, blend('#e3b04b', C.black, 0.2), [4, -113], [[34, -114], [58, -134]])
    person(p, { top: '#e3b04b', legs: '#5a4a5e', shoes: '#c9583a', step: 5 })
    p.at(1, -121, () => side(p, { bun: true, hair: C.grey, mouth: 'wow', eyes: 'up' }), -0.12)
    p.at(60, -150, () => {
      horseHat(p, 1.06)
      for (const s of [-1, 1]) p.shape(C.dark, oval(s * 13, -11, 5, 6.6), 2.2, C.red)
      p.line(curve([[-28, 4], [-16, 24], [-2, 29], [14, 22], [29, 4]]), 2, C.red)
    }, 0.1)
    arm(p, '#e3b04b', [-3, -112], [[20, -104], [44, -135]])
  }, 0, -1, 1)
}

/** A crown in a net, like a big fish. */
function netted(p: Print, crown: Path, gold: () => void, x: number, y: number): void {
  p.fill('#46795c', crown)
  p.inside(crown, () => {
    p.fill('#5f9a72', crown.map(([a, b]): Pt => [a - 9, b - 3]), 0)
    gold()
    for (const rise of [-46, 46]) {
      p.fill('#2f6a58', bunch(Array.from({ length: 14 }, (_, k) => bough([[x - 50, y + 19 - k * 18.2 - rise / 2], [x + 50, y + 19 - k * 18.2 + rise / 2]], 1.1, 1.1))), 0)
    }
  })
  p.line(crown, 2.1, C.black, true)
}

/** Going north, seven trees and a man. He has had his arm round this one since they loaded it. */
function truck(p: Print): void {
  const bed = -92
  // The far side of the bed, then everything that stands in it.
  p.shape('#35606e', rect(-262, bed - 6, 382, 8, 1), 1.8)
  const trees: readonly (readonly [number, number, number])[] = [[-232, 170, 3], [-178, 184, 5], [-132, 168, 8], [-10, 176, 9], [40, 186, 14], [90, 164, 16]]
  for (const [x, h, seed] of trees) {
    const r = rng(seed)
    const y = bed - 20
    p.shape(seed % 2 ? POT.brick : POT.green, curve([[x - 24, y - 4], [x - 21, bed - 2], [x + 21, bed - 2], [x + 24, y - 4]], false, 4), 2)
    const s = seed % 2 ? 1 : -1
    p.shape(WOOD.full, bough(curve([[x, y - 2], [x + s * 13, y - h * 0.16], [x - s * 9, y - h * 0.34], [x + s * 4, y - h * 0.6]]), 10, 4), 1.7)
    const round: Path = [[-22, 0.24], [-33, 0.5], [-24, 0.82], [-3, 1], [19, 0.84], [32, 0.52], [22, 0.25], [0, 0.18]]
    const crown = curve(round.map(([a, b]): Pt => [x + a, y - h * b]), true)
    netted(p, crown, () => {
      for (let k = 0; k < 26; k++) {
        const [fx, fy] = [x + (r() - 0.5) * 60, y - h * (0.2 + r() * 0.78)]
        p.dot(fx, fy, 3.2 + r() * 2.6, r() < 0.5 ? GOLD.light : GOLD.full)
      }
    }, x, y - h * 0.1)
  }
  // Him, and the trunk of the one that cost the most.
  const [tx, ty] = [-70, bed - 20]
  const high: Path = [[-26, 112], [-34, 138], [-22, 176], [2, 196], [24, 176], [33, 138], [24, 110], [0, 104]]
  const best = curve(high.map(([a, b]): Pt => [tx + a, ty - b]), true)
  netted(p, best, () => {
    for (let k = 0; k < 22; k++) p.dot(tx + Math.sin(k * 7.3) * 31, ty - 108 - ((k * 37) % 84), 3.4 + (k % 3), k % 2 ? GOLD.light : GOLD.full)
  }, tx, ty - 80)
  p.shape(POT.brick, curve([[tx - 26, ty - 4], [tx - 22, bed - 2], [tx + 22, bed - 2], [tx + 26, ty - 4]], false, 4), 2)
  p.at(tx - 14, bed + 30, () => {
    dress(p, '#e3b04b', curve([[-10, -120], [3, -123], [11, -115], [13, -92], [12, -30], [-12, -30], [-13, -92], [-14, -109]], true), 4, 2.4)
  })
  p.shape(WOOD.full, bough(curve([[tx + 1, ty - 2], [tx + 7, ty - 34], [tx - 2, ty - 70], [tx + 1, ty - 112]]), 14, 9), 1.8)
  p.fill(WOOD.lit, bough(curve([[tx - 2, ty - 6], [tx + 3, ty - 34], [tx - 5, ty - 70], [tx - 2, ty - 108]]), 3.6, 2), 0)
  p.at(tx - 15, bed - 89, () => { side(p, { eyes: 'shut' }); cap(p, '#4d8593') }, 0.2)
  hand(p, tx + 11, ty - 30, 5)
  arm(p, '#e3b04b', [tx - 15, bed - 80], [[tx - 10, ty - 36], [tx + 12, ty - 45]])
  // The side of the bed, with ropes over it.
  dress(p, '#3f7a8c', rect(-266, bed, 388, 38, 2), 5, 2.4)
  for (let x = -250; x < 110; x += 45) p.line([[x, bed + 4], [x, bed + 34]], 1.4)
  p.line([[-262, bed + 19], [118, bed + 19]], 1.2)
  for (const x of [-232, -140, -14, 86]) p.line(curve([[x - 30, bed + 2], [x - 8, bed - 14], [x + 26, bed - 10], [x + 34, bed + 4]]), 1.9, '#d8c08a')
  p.shape(C.dark, rect(-266, bed + 38, 500, 12, 1), 2)
  // The cab, and a driver who has just seen your goat.
  dress(p, '#3f7a8c', curve([[126, -44], [126, -170], [134, -178], [196, -178], [212, -166], [232, -112], [250, -104], [256, -90], [256, -46], [250, -42]], true, 3), 6, 2.5)
  p.shape('#d9ece4', curve([[144, -164], [186, -164], [196, -158], [212, -114], [208, -110], [144, -110]], true, 3), 2.2)
  p.at(168, 4, () => {
    p.inside([[-24, -166], [28, -166], [42, -114], [-24, -114]], () => {
      p.shape('#d9774a', curve([[-14, -108], [-13, -126], [0, -131], [13, -124], [15, -108]], true), 2)
      p.at(0, -124, () => side(p, { mouth: 'wow' }), 0, -0.9, 0.9)
    })
  })
  p.shape('#f3ecd8', rect(126, -100, 122, 10, 1), 1.8).line([[140, -86], [140, -48]], 1.4).line([[214, -86], [214, -48]], 1.4).line([[150, -78], [160, -78]], 2.6)
  p.shape('#ffe9a0', oval(249, -78, 6, 8), 1.9).shape(C.grey, rect(222, -46, 42, 10, 2), 2).shape(C.white, rect(-262, -64, 26, 13, 1), 1.5).text('TẾT', -249, -57, 9)
  for (const x of WHEELS) p.shape('#2c2822', curve([[x - 42, -38], [x - 34, -62], [x, -76], [x + 34, -62], [x + 42, -38]], true, 4), 1.8)
}
const WHEELS = [-196, -118, 192] as const
const tyre = (p: Print): void => {
  p.shape('#3a352f', oval(0, 0, 35), 2.4).shape('#d8d2be', oval(0, 0, 21), 1.9)
  for (let i = 0; i < 6; i++) p.dot(Math.cos(i * 1.047) * 13.4, Math.sin(i * 1.047) * 13.4, 3.4, '#6b665a')
  p.shape(C.red, oval(0, 0, 6.4), 1.7)
}

/** A black cake in a pyramid of banana leaf. The towers on the hill over there are named after it, or the other way round. */
function cakes(p: Print): void {
  for (const x of [-52, 50]) p.line([[x, -44], [x + 4, 0]], 3.4).line([[x, -44], [x + 4, 0]], 1.2, BAMBOO)
  dress(p, '#cfa25a', rect(-66, -50, 130, 9, 2), 4, 2.2)
  const cake = (x: number, y: number): void => {
    p.fill(C.black, [[x - 10.4, y + 0.6], [x, y - 17], [x + 10.4, y + 0.6]], 0)
    p.fill('#4f8a55', [[x - 8, y - 0.8], [x, y - 14.4], [x + 8, y - 0.8]], 0).fill('#7fb069', [[x - 8, y - 0.8], [x, y - 14.4], [x - 1.4, y - 0.8]], 0)
  }
  const heap = (left: number, many: number): void => { for (let row = 0; row < many; row++) for (let i = 0; i < many - row; i++) cake(left + row * 9 + i * 18, -50 - row * 15) }
  heap(-46, 4)
  heap(34, 2)
  p.shape(BAMBOO, bough([[-74, 1], [-66, -136]], 4.4, 4), 1.6)
  dress(p, C.white, [[-108, -158], [-22, -162], [-21, -126], [-107, -122]], 3, 2.1)
  p.at(-64.6, -142, () => p.text('BÁNH ÍT', 0, -7, 14.5, '#2f6a58').text('LÁ GAI', 0, 8.6, 12.5, C.brick), -0.045)
}

// The near side ----------------------------------------------------------------------------------

/** Forty nights he has slept with one hand on the torch, and at ten in the morning nobody steals a tree. */
function camp(p: Print): void {
  p.fill('#86ac68', curve([[-150, 4], [-120, -7], [-40, -10], [60, -9], [130, -6], [152, 4], [100, 9], [-100, 9]], true), 0)
  p.line(curve([[-146, 2], [-118, -6], [-40, -9], [60, -8], [126, -5], [148, 2]]), 1.6)
  p.fill('#4a5b52', [[-104, -6], [-92, -112], [96, -112], [108, -6]], 0)
  pole(p, [-108, -2], [-90, -128], 5)
  pole(p, [110, -2], [94, -128], 5)
  // The hammock, with him in it.
  p.shape('#7a9f5c', curve([[-94, -92], [-60, -62], [0, -44], [58, -60], [96, -92], [62, -48], [4, -27], [-62, -48]], true), 2)
  p.shape('#4c5f78', tube([[8, -46, 9], [36, -54, 8.4], [62, -70, 7], [76, -82, 5]]), 2.1)
  p.shape(C.skin, curve([[72, -82], [78, -90], [86, -96], [90, -92], [84, -82], [77, -76]], true, 4), 1.7)
  p.shape('#e9dfc4', curve([[-44, -66], [-20, -62], [12, -56], [14, -40], [-10, -34], [-40, -46]], true), 2.2)
  p.at(-44, -58, () => {
    side(p, { eyes: 'shut', mouth: 'sigh' })
    leafHat(p, undefined)
  }, -1.18, 1, 1)
  arm(p, '#e9dfc4', [-22, -50], [[-20, -30], [-10, -18]], true)
  p.shape('#3f5560', bough([[-12, -10], [6, -16]], 6, 6), 1.6).shape('#cfd6d2', bough([[6, -16], [13, -18.6]], 9, 11), 1.6)
  p.lines([[[-60, -48], [-52, -56]], [[40, -52], [48, -44]], [[56, -58], [62, -50]]], 1.1)
  // The roof hangs down low on our side.
  const roof: Path = [[-124, -98], [-92, -134], [92, -134], [126, -98], ...curve([[126, -98], [60, -104], [0, -102], [-64, -105], [-124, -98]], false, 5)]
  p.fill('#5f97a5', roof, 0)
  p.inside(roof, () => {
    for (let x = -138; x < 150; x += 38) p.fill('#f3ecd8', [[x + 10, -140], [x + 28, -140], [x + 26, -90], [x + 2, -90]], 0)
    p.faint(0.42, () => p.fill('#1d3a3e', curve([[48, -140], [40, -122], [54, -92], [140, -90], [140, -140]], false, 4), 0))
  })
  p.line(roof, 2.3, C.black, true)
  p.shape(C.dark, oval(-62, -5, 8, 2.8), 1.5).shape(C.dark, oval(-40, -3, 8, 2.8), 1.5)
  // Tea for whoever comes to talk about trees.
  stool(p, 74, 2)
  p.shape(C.brick, curve([[62, -27], [61, -38], [68, -44], [78, -44], [85, -38], [84, -27]], true), 1.8)
  p.shape(C.brick, curve([[84, -36], [92, -42], [95, -39], [86, -30]], true, 4), 1.5).dot(73, -46, 2.2).line(curve([[63, -40], [53, -40], [55, -30], [62, -30]]), 1.8)
}

/** His dog does the watching. */
function dog(p: Print, up: boolean): void {
  const coat = '#d59a4e'
  p.shape(coat, curve([[-34, -4], [-37, -18], [-24, -26], [0, -25], [20, -22], [27, -10], [24, 0], [-28, 0]], true), 2.1)
  p.fill(C.white, curve([[4, -3], [22, -8], [22, -1], [4, -1]], true, 4), 0)
  p.line(curve([[-34, -8], [-46, -9], [-52, -17]]), 5).line(curve([[-34, -8], [-46, -9], [-52, -17]]), 2.6, coat)
  p.shape(coat, curve([[10, -2], [26, -6], [44, -5], [45, 0], [12, 0]], true, 4), 1.8).line(curve([[-26, -2], [-20, -14], [-8, -13]]), 1.5)
  p.at(up ? 22 : 33, up ? -24 : -9, () => {
    p.shape(coat, curve([[-12, 6], [-12, -8], [-4, -16], [8, -15], [14, -8], [25, -5], [26, 1], [16, 5], [2, 9]], true), 2)
    p.fill(C.white, curve([[12, -3], [24, -4], [25, 1], [14, 4], [6, 5]], true, 4), 0).dot(25, -4, 2.4)
    if (up) p.dot(9, -7, 1.7)
    else p.line(curve([[6, -7], [9, -5.4], [12, -6.6]]), 1.5)
    p.shape(C.brown, up ? curve([[-8, -13], [-9, -26], [0, -16]], true, 4) : curve([[-8, -13], [-14, -6], [-9, 3], [-3, -8]], true, 4), 1.7)
  }, up ? -0.3 : 0.1)
}

/** The girls of this country are praised in an old verse for the way they fight with the staff. Three ducks are learning it from her. */
function pupil(p: Print, saluting: boolean): void {
  const [suit, dim] = ['#41434f', '#2c2d36']
  for (const [x, s] of [[34, 0.8], [66, 0.74], [95, 0.68]] as const) p.at(x, -5 * s, () => duck(p), saluting ? -0.06 : 0, -s, s)
  p.at(-42, 0, () => {
    const staff = (from: Pt, to: Pt): void => void p.fill(C.black, bough([from, to], 8.4, 8), 0).fill('#b57b40', bough([from, to], 5, 4.6), 0)
    if (!saluting) {
      for (const s of [-1, 1]) {
        p.shape(C.skin, curve([[s * 28, -8], [s * 38, -9], [s * 46, -4], [s * 45, 0], [s * 27, 0]], true, 4), 1.9)
        p.shape(s < 0 ? suit : dim, tube([[s * 7, -64, 12], [s * 33, -52, 11.4], [s * 37, -30, 9.4], [s * 35, -8, 9]]), 2.3)
      }
      dress(p, suit, curve([[-17, -111], [-8, -116], [8, -116], [17, -111], [18, -90], [15, -62], [-15, -62], [-18, -90]], true), 5, 2.4)
      p.line([[-8, -115], [1, -94], [8, -115]], 2.6, C.white)
      p.shape('#e2a63c', rect(-16, -74, 32, 7, 1), 1.8).line([[4, -68], [9, -50]], 5).line([[4, -68], [9, -50]], 2.4, '#e2a63c')
      staff([-88, -58], [86, -128])
      arm(p, suit, [-15, -105], [[-33, -92], [-22, -86]])
      arm(p, dim, [15, -105], [[37, -98], [32, -107]])
      p.at(0, -113, () => pigtails(p, () => facing(p, { mouth: 'flat' })))
      return
    }
    for (const s of [-1, 1]) {
      p.shape(C.skin, curve([[s * 3, -8], [s * 12, -9], [s * 19, -4], [s * 18, 0], [s * 3, 0]], true, 4), 1.9)
      p.shape(s < 0 ? suit : dim, tube([[s * 7, -76, 11], [s * 9, -42, 10], [s * 9.4, -8, 9]]), 2.3)
    }
    staff([-34, 0], [-31, -168])
    dress(p, suit, curve([[-17, -119], [-8, -124], [8, -124], [17, -119], [18, -98], [15, -68], [-15, -68], [-18, -98]], true), 5, 2.4)
    p.line([[-8, -123], [1, -102], [8, -123]], 2.6, C.white)
    p.shape('#e2a63c', rect(-16, -82, 32, 7, 1), 1.8).line([[4, -76], [9, -58]], 5).line([[4, -76], [9, -58]], 2.4, '#e2a63c')
    arm(p, suit, [-15, -113], [[-28, -96], [-31, -84]])
    arm(p, dim, [15, -113], [[26, -98], [8, -96]])
    p.at(0, -121, () => pigtails(p, () => facing(p, { mouth: 'wow', eyes: 'up' })), -0.1)
  }, 0, 0.76)
}
const pigtails = (p: Print, head: () => void): void => {
  for (const s of [-1, 1]) p.shape(C.black, curve([[s * 11, -34], [s * 22, -38], [s * 28, -28], [s * 25, -16], [s * 20, -24], [s * 12, -27]], true), 1.8)
  head()
  for (const s of [-1, 1]) p.dot(s * 13.4, -33, 3.2, C.red)
}

/** It stands in the young rice and waits for something to move. */
function egret(p: Print): void {
  p.line([[-4, -26], [-5, 0]], 1.8).line(curve([[3, -26], [8, -14], [2, 0]]), 1.8)
  p.shape(C.white, tube([[2, -34, 7], [13, -40, 4.6], [14, -49, 3], [9, -57, 2.7], [12, -65, 3], [19, -68, 4], [24, -67, 3]], 5), 1.8)
  p.shape(C.white, curve([[-31, -20], [-16, -36], [2, -41], [12, -37], [9, -28], [-6, -23], [-20, -21]], true), 1.9)
  p.fill(C.white, curve([[2, -39], [12, -42], [13, -36], [6, -31]], true, 4), 0).shape('#e2a63c', [[25, -69], [41, -63.6], [25, -64.4]], 1.4).dot(20.6, -68, 1.3)
  p.line(curve([[-25, -22], [-9, -31], [4, -33]]), 1.2).line(curve([[-22, -20], [-8, -26], [5, -28]]), 1)
}

/** Three of them on their way to another field. */
const flock = (p: Print): void => {
  for (const [x, y, s] of [[-46, -34, 0.9], [-2, -50, 1], [40, -28, 0.8]] as const) p.at(x, y, () => {
    p.fill('#ffffff', curve([[-24, -4], [-4, -3], [10, -5], [22, -7], [10, -1], [-4, 3], [-16, 0]], true, 4), 0)
    p.fill('#ffffff', curve([[-6, -3], [-16, -22], [-30, -30], [-8, -26], [6, -5]], true, 5), 0)
    p.fill('#d3e6da', curve([[0, -3], [6, -18], [-2, -30], [16, -18], [10, -4]], true, 5), 0)
    p.fill('#e2a63c', [[21, -8], [29, -6.6], [21, -5]], 0)
  }, 0, s)
}

/** Between one flooded field and the next runs a dyke. That is where the last pots stand. */
const dykes = (f: Field): void => {
  const { g, w } = f
  for (const [d, high] of [[1.93, 0.13], [2.9, 0.16]] as const) {
    const [y, tall] = [f.y(d), high * f.m(1)]
    const edge = (lift: number): void => {
      for (let x = -10; x <= w + 20; x += 24) g.lineTo(x, y + lift + Math.sin((x - f.x(0, d)) / f.m(1) * 2.1) * tall * 0.13)
    }
    g.fillStyle = '#86ac68'
    g.beginPath()
    g.moveTo(-10, y + tall)
    edge(-tall * 0.8)
    g.lineTo(w + 20, y + tall)
    g.fill()
    g.fillStyle = '#5d8a57'
    g.fillRect(-10, y + tall * 0.55, w + 30, tall * 0.55)
    g.strokeStyle = C.black
    g.lineWidth = Math.max(1, f.m(1) * 0.016)
    g.beginPath()
    edge(-tall * 0.8)
    g.stroke()
  }
}

/** On a wide page the great tree is so much larger. On a phone the name of the place stands over it and needs the room. */
const WIDE = 1.17
/** Now and then a petal, and it takes its time. */
const falling = ({ g, time }: Live): void => {
  for (let i = 0; i < 9; i++) {
    const t = (time * (0.05 + (i % 3) * 0.008) + i * 0.618) % 1
    const [x, y] = [(((i * 0.618) % 1) - 0.5) * 210 + t * 34 + Math.sin(time * 0.9 + i * 2) * 9, -250 + ((i * 0.37) % 1) * 90 + t * 210]
    if (y > -26) continue
    g.save()
    g.translate(x, y)
    g.rotate(Math.sin(time * 1.1 + i) * 1.1)
    g.scale(1, 0.35 + 0.5 * Math.abs(Math.sin(time * 1.4 + i * 1.7)))
    g.globalAlpha = Math.min(1, t * 6, (-26 - y) / 18)
    g.fillStyle = i % 2 ? GOLD.light : GOLD.full
    g.beginPath()
    g.ellipse(0, 0, 3.6, 2.8, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
}

const land: Land = {
  light: {
    sky: [[0, '#37857d'], [0.28, '#6fb3a0'], [0.6, '#c0ddc0'], [1, '#fdf5dc']],
    haze: HAZE,
    tint: '#ffffff',
    dark: 0,
  },
  cuts: {
    far: {
      w: 900, h: 130, sharp: 0.5,
      draw(p) {
        p.block('#d9e8d0', ridge(900, 118, 12, 4, 0.5), 0.3).block('#c4dcc6', ridge(900, 66, 31, 6, 0.5), 0.3)
        p.wash([[0, HAZE + '00'], [1, HAZE]], [[-450, -56], [450, -56], [450, 6], [-450, 6]], undefined, undefined, 0)
      },
    },
    thap: {
      w: 260, h: 100, under: 4,
      draw(p) {
        const hill = curve([[-128, 3], [-92, -16], [-48, -42], [-8, -54], [30, -50], [74, -28], [128, 3]], false, 6)
        mound(p, hill, '#b3d3ad', '#93c0a0', '#dfe9cc', [[34, -70], [16, -44], [40, -26], [22, 6]], 0.6)
        tower(p, 4, -51, 13, 42)
        tower(p, -15, -49, 13, 15, 1)
        tower(p, 26, -35, 8, 20, 2)
        tower(p, -50, -37, 7, 18, 2)
        for (const [x, y, s] of [[-30, -44, 4], [40, -42, 5], [58, -30, 6], [-70, -24, 6], [14, -28, 5], [-24, -22, 6]] as const) p.fill('#93c0a0', oval(x, y, s * 1.4, s), 0)
      },
    },
    village: {
      w: 600, h: 128, under: 4,
      draw(p) {
        const [far, mid] = ['#b3d2ba', '#8fbfa3']
        for (const [x, h, lean, seed] of [[-236, 62, 9, 1], [-218, 78, -7, 2], [-204, 56, 8, 3], [44, 70, -9, 5], [62, 86, 10, 6], [90, 58, 7, 7]] as const) coconut(p, x, h, lean, far, seed)
        for (const [x, h, n, seed] of [[-150, 52, 7, 11], [-118, 42, 6, 12], [150, 56, 8, 14], [186, 44, 6, 15], [270, 48, 7, 13]] as const) bamboo(p, x, h, n, mid, seed)
        for (const [x, h, lean, seed] of [[-60, 50, 6, 8], [236, 56, -7, 9]] as const) coconut(p, x, h, lean, mid, seed)
        const hedge: Path = [[-250, -17], [-196, -10], [-140, -20], [-92, -11], [-30, -15], [20, -9], [70, -18], [130, -11], [180, -20], [240, -11]]
        p.fill(mid, curve([[-300, 3], [-300, -8], ...hedge, [300, -12], [300, 3]], false, 5), 0)
        for (const [x, w] of [[-182, 40], [-84, 34], [-20, 46], [106, 38], [214, 42]] as const) house(p, x, w, w < 40 ? '#d6a690' : '#dfb096', '#f6eed4')
        p.wash([[0, '#dfe9cc00'], [1, '#dfe9cc']], [[-300, -14], [300, -14], [300, 4], [-300, 4]], undefined, undefined, 0)
      },
    },
    hero: {
      w: 470, h: 322, under: 6,
      draw(p) {
        const knoll = curve([[-232, 4], [-170, -13], [-104, -27], [-40, -36], [44, -37], [110, -28], [172, -12], [232, 4]], false, 6)
        // The haze behind it is full of its colour.
        p.glow(-4, -186, 142, '#fff1ae', 0.62)
        mound(p, knoll, '#a5cd9d', '#7fb48b', '#d3e4c6', [[74, -60], [60, -34], [88, -20], [62, 6]], 0.45)
        // A path up to it, trodden by people who only want to look.
        p.fill('#e9ecce', curve([[-34, 5], [-46, -10], [-22, -22], [-16, -34], [14, -34], [6, -22], [-14, -10], [16, 5]], true, 5), 0)
        p.at(0, -80, () => glazed(p, 118, 36))
        p.at(0, -80, () => great(p))
        // The first ones have come down already. Nobody sweeps them up: gold on the ground before Tết is luck.
        const r = rng(4)
        for (let i = 0; i < 46; i++) {
          const x = (r() + r() - 1) * 132
          const y = -37 + (x / 132) ** 2 * 12 + r() ** 1.6 * 16
          p.fill(i % 3 ? GOLD.full : GOLD.light, lock(x, y, r() * 3, 2.2 + r() * 1.4), 0)
        }
        for (const m of MITES) mite(p, m)
      },
    },
    ranks: rank(0.2, 16, 3),
    ranksB: rank(0.3, 10, 8, true),
    ranksC: rank(0.6, 6, 21),
    maiA: { w: 136, h: 172, draw: (p) => mai(p, 164, 116, 3) },
    maiB: { w: 130, h: 156, draw: (p) => mai(p, 148, 108, 11, { clay: POT.green }) },
    maiC: { w: 120, h: 140, draw: (p) => mai(p, 132, 96, 19) },
    banner: { w: 276, h: 256, draw: banner },
    tent: { w: 268, h: 230, draw: tent },
    aunt: { w: 130, h: 212, draw: (p) => aunt(p, true) },
    auntB: { w: 130, h: 212, draw: (p) => aunt(p, false) },
    haggle: { w: 250, h: 184, draw: (p) => haggle(p, true) },
    haggleB: { w: 250, h: 184, draw: (p) => haggle(p, false) },
    men: { w: 270, h: 140, draw: men },
    away: { w: 270, h: 96, draw: (p) => heads(p, 0) },
    left: { w: 270, h: 96, draw: (p) => heads(p, -1) },
    right: { w: 270, h: 96, draw: (p) => heads(p, 1) },
    rider: { w: 220, h: 206, draw: rider },
    rack: { w: 196, h: 234, draw: rack },
    hatter: { w: 120, h: 146, draw: (p) => hatter(p, false) },
    hatterB: { w: 152, h: 224, draw: (p) => hatter(p, true) },
    truck: { w: 540, h: 312, draw: truck },
    tyre: { w: 80, h: 40, under: 40, draw: tyre },
    cakes: { w: 230, h: 170, draw: cakes },
    camp: { w: 310, h: 140, under: 12, draw: camp },
    dog: { w: 112, h: 56, draw: (p) => dog(p, false) },
    dogUp: { w: 112, h: 60, draw: (p) => dog(p, true) },
    pupil: { w: 220, h: 126, draw: (p) => pupil(p, false) },
    pupilB: { w: 220, h: 134, draw: (p) => pupil(p, true) },
    egret: { w: 90, h: 76, draw: egret },
    flock: { w: 170, h: 90, draw: flock },
    veil: {
      w: 700, h: 74, sharp: 0.5,
      draw(p) {
        const bars = [[-120, -52, 420, 9, 0.5], [60, -38, 520, 11, 0.42], [-210, -26, 260, 7, 0.5], [170, -14, 330, 8, 0.45], [-40, -8, 260, 5, 0.5]] as const
        for (const [x, y, w, h, k] of bars) p.lens(x, y, w, h, '#fffdf0', k)
      },
    },
  },
  plain: { wash: [[0, '#eef0d8'], [0.3, '#cfe2c1'], [1, '#93bf99']], marks: 'none', ink: '#6fa583', paint: lanes },
  bank: { deep: 26, wash: [[0, '#7fa866'], [1, '#5c8a56']], marks: 'grass', ink: '#3c6a45', shine: '#bcd06a' },
  near: { wash: [[0, '#cfe7d3'], [0.4, '#8cc4b0'], [1, '#3f8a7c']], marks: 'paddy', ink: '#7fb83c', shine: '#c3df5c', mirror: 0.42, level: true, paint: dykes },
  road: { tar: '#9aa297', edge: '#737b70', line: '#f3ecd4' },
  lay({ put, live, row }) {
    put('far', 24, 0.02, { dx: -4.6 })
    put('far', 24, 0.02, { dx: 4.2, flip: true })
    put('veil', 24, 0.012, { across: 0.12, up: 2.5, moves: 'drift' })
    put('veil', 24, 0.014, { dx: -4.4, up: 1.55, flip: true, moves: 'drift', pace: 0.7 })
    put('thap', 24, 0.035, { across: -0.4 })
    for (const [dx, flip] of [[-6.9, false], [-1.5, true], [3.9, false], [9.2, true]] as const) put('village', 24, 0.045, { dx, flip })
    const [tree, petals]: Look[] = [{ across: 0.18, size: WIDE }, { across: 0.18, size: WIDE }]
    live(24, 0.01, ({ g }) => {
      const wide = g.canvas.width / 200 / g.getTransform().a > 3.6
      for (const look of [tree!, petals!]) Object.assign(look, { across: wide ? 0.18 : 0.1, size: wide ? WIDE : 1 })
    })
    put('hero', 24, 0.055, tree)
    live(24, 0.056, falling, petals)
    for (const [i, [cut, d, drawn, many, alpha]] of RANKS.entries()) {
      const wide = (LANE * d * many) / 100
      const reach = Math.ceil((7.6 + 24 * d * 1.25) / wide)
      for (let k = -reach; k <= reach; k++) put(cut, 24, d, { dx: k * wide, size: d / drawn, alpha, flip: (k + i) % 2 === 0 })
    }
    put('flock', 10, 0.05, { dx: 0.4, up: 1.35, moves: 'fly', pace: 0.35 })

    // Both sides of the road, as far as the eye of a man on a motorbike goes.
    for (const [cut, at, depth, flip] of [
      ['maiB', -3, 0.95, false], ['maiA', -1.2, 0.96, true], ['maiC', 0.6, 0.95, false], ['maiA', 2.4, 0.96, false], ['maiB', 4.2, 0.95, true], ['maiC', 6, 0.95, false],
      ['maiC', 10.9, 0.95, true], ['maiA', 16.2, 0.96, false], ['maiB', 19.4, 0.96, false], ['maiC', 22.2, 0.95, false], ['maiC', 29.6, 0.96, true],
      ['maiA', 31.6, 0.95, false], ['maiB', 40.6, 0.95, true], ['maiA', 42.4, 0.96, false], ['maiC', 44.2, 0.95, false], ['maiA', 46, 0.96, true], ['maiB', 48, 0.95, false],
      ['maiC', 50, 0.95, true],
    ] as const) put(cut, at, depth, { flip })
    put('banner', 9, 0.93)
    put('tent', 13, 0.92)
    put('aunt', 15.3, 0.961, { turns: ['auntB'], every: 1.5 })
    put('haggle', 19.4, 0.962, { turns: ['haggleB'], every: 2.2 })
    put('men', 24.8, 0.965)
    for (const [cut, from, to] of [['away', -99, -1.4], ['left', -1.4, 0.7], ['right', 0.7, 3.2], ['away', 3.2, 99]] as const) put(cut, 24.8, 0.966, { up: 1, when: [from, to] })
    put('rider', 28.4, 0.961)
    put('cakes', 34, 0.955)
    put('rack', 38, 0.95)
    put('hatter', 36.6, 0.96, { when: [-99, -1.3] })
    put('hatterB', 36.6, 0.96, { when: [-1.3, 99] })
    put('truck', 41, 1, { rides: 2.6 })
    for (const x of WHEELS) put('tyre', 41, 1, { rides: 2.6, dx: x / 100, up: 0.36, moves: 'spin', pace: 14 })

    // The near side: the last pots stand on the dykes, and between them is young rice.
    put('camp', 15.4, 1.93)
    put('dog', 18, 1.95, { when: [-99, -1.2] })
    put('dogUp', 18, 1.95, { when: [-1.2, 99] })
    put('pupil', 33, 1.95, { when: [-99, -0.6] })
    put('pupilB', 33, 1.95, { when: [-0.6, 99] })
    for (const [i, at] of [4.4, 23, 37.4, 43, 3, 9.6, 24.4, 25.8, 38.8].entries()) put('maiC', at, 1.95, { flip: i < 4, size: 0.9 })
    row(-2, 50, 1.5, 3.2, (at) => put(at % 2 < 1 ? 'maiA' : 'maiB', at, 2.9, { flip: at % 3 < 1.4 }))
    for (const [at, depth, size, flip] of [[20.8, 1.56, 0.86, false], [28.2, 1.52, 0.8, true], [29.4, 1.6, 0.95, false]] as const) put('egret', at, depth, { size, flip })
    // The nearest rank of all: we look over the tops of it.
    const tops = [['maiA', -1.72], ['maiC', -1.24], ['maiB', -1.42]] as const
    for (let i = 0, at = -5; at < 54; at += [1.15, 1.3, 1.05, 2.6][i % 4]!, i++) {
      const [cut, up] = tops[i % 3]!
      // None in front of the hammock, or of the lesson.
      if (Math.abs(at - 16.4) > 1.5 && Math.abs(at - 33) > 1.2) put(cut, at, 2, { foot: true, size: 1.35, up, flip: i % 2 === 0 })
    }
  },
}

const MITES: readonly Mite[] = [
  { x: -84, y: -26, shirt: '#c8573f', hat: '#f2e2b4' }, { x: -76, y: -27, shirt: '#e9e1c8', tall: 12, up: true }, { x: -52, y: -31, shirt: '#3f7a8c' },
  { x: 58, y: -31, shirt: '#e9e1c8' }, { x: 66, y: -31, shirt: '#8a5a94', hat: '#f2e2b4' }, { x: 104, y: -24, shirt: '#c8573f', up: true },
  { x: -20, y: -8, shirt: '#e2a63c' }, { x: -10, y: -7, shirt: '#3c5f55', hat: '#f2e2b4' },
]

export { land }
