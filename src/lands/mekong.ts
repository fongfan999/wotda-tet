import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { billows, type Fleece, type Head } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'
import { arm, bough, bunch, dress, facing, hand, leafHat, person, pole, shoe, side, stool, tube } from './mai.ts'

/** Sa Đéc, nine in the morning: the flowers for everybody's Tết stand on stilts in the water, as far as the bridge, and are watered from boats. */

const HAZE = '#f7efcd'
const KEY = '#2b4a3c'
const BAMBOO = '#cfae66'
const MARIGOLD = { deep: '#b8660f', full: '#f7a81b', light: '#ffc933', spark: '#ffe67a' }
const CRIMSON = { deep: '#7d1f33', full: '#c93145', light: '#e4566a', spark: '#f58f97' }
const ROSE = { deep: '#a2487c', full: '#e27fae', light: '#f3a3c6', spark: '#fdd0e0' }
const FLAME = { deep: '#a8420f', full: '#ec6f1e', light: '#fa9434', spark: '#ffbf66' }
export type Bloom = typeof MARIGOLD
export const BLOOMS = { gold: MARIGOLD, crimson: CRIMSON, rose: ROSE, flame: FLAME } as const
export type Kind = keyof typeof BLOOMS
const LEAF = { dark: '#2c5a37', full: '#4b8646', lit: '#8db653' }

/** The same number between 0 and 1 for the same n, whenever you ask. */
export const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}

// Flowers ----------------------------------------------------------------------------------------

/** One chrysanthemum the way they are grown here: a round tray of rice, only in flower. Middle, half its width, half its height. */
export function dome(p: Print, x: number, y: number, rx: number, ry: number, { deep, full, light, spark }: Bloom, seed = 1, line = 0): void {
  p.fill(LEAF.dark, curve([[x - rx * 1.02, y + ry * 0.3], [x - rx * 0.86, y + ry * 0.86], [x, y + ry * 1.1], [x + rx * 0.86, y + ry * 0.86], [x + rx * 1.02, y + ry * 0.3]], true, 5), 0)
  p.fill(deep, oval(x, y, rx, ry), 0)
  const n = Math.round((rx * ry) / (rx > 26 ? 9 : 6))
  const size = Math.max(1.6, rx * 0.105)
  const spots = Array.from({ length: n }, (_, i) => {
    const [a, q] = [i * 2.39996 + seed, Math.sqrt((i + 0.5) / n)]
    return { u: Math.cos(a) * q, v: Math.sin(a) * q, k: 0.8 + speck(i + seed * 7) * 0.5 }
  })
  const some = (keep: (u: number, v: number, i: number) => boolean, dx: number, dy: number, k: number): Path[] =>
    spots.filter((s, i) => keep(s.u, s.v, i)).map((s) => oval(x + s.u * rx * 0.97 + dx, y + s.v * ry * 0.96 + dy, size * s.k * k, size * s.k * k * 0.84))
  p.fill(full, bunch(some((u, v) => u * 0.7 + v < 0.66, 0, 0, 1)), 0)
  p.fill(light, bunch(some((u, v, i) => u * 0.8 + v < 0.1 && i % 5 > 0, -size * 0.14, -size * 0.2, 0.78)), 0)
  p.fill(spark, bunch(some((u, v, i) => u * 0.9 + v < -0.32 && i % 3 === 0, -size * 0.2, -size * 0.3, 0.5)), 0)
  if (line) p.line(oval(x, y, rx, ry), line, C.black, true)
}

/** The basket it grows in, on y = 0. */
export function basket(p: Print, x: number, y: number, w: number, h: number, line = 1.6): void {
  const side2: Path = [[x - w * 0.42, y - h], [x + w * 0.42, y - h], [x + w * 0.34, y], [x - w * 0.34, y]]
  p.fill('#a9793f', side2, 0).fill('#7d5528', [[x + w * 0.12, y - h], [x + w * 0.42, y - h], [x + w * 0.34, y], [x + w * 0.1, y]], 0)
  p.lines([[[x - w * 0.39, y - h * 0.62], [x + w * 0.39, y - h * 0.62]], [[x - w * 0.36, y - h * 0.28], [x + w * 0.36, y - h * 0.28]]], 0.9, '#5f3f1c')
  if (line) p.line(side2, line, C.black, true)
}

/** A flower in its basket, standing on y. */
export function potted(p: Print, x: number, y: number, w: number, kind: Kind, seed = 1, line = 1.7): void {
  basket(p, x, y, w * 0.72, w * 0.32, line)
  dome(p, x, y - w * 0.52, w * 0.5, w * 0.36, BLOOMS[kind], seed, line)
}

// The beds ---------------------------------------------------------------------------------------

/** Metres from one bed to the next, how many flowers stand side by side on it, and how far from each other. */
const [STEP, WIDE, GAP] = [3.4, 3, 0.74]
const ORDER: readonly Kind[] = ['gold', 'rose', 'gold', 'crimson', 'flame']
/** We look at them from a little higher up than at the rest of the world, or there would be nothing to see: in metres of the picture. */
const RAISE = 0.6
/** How much higher something stands because of that. */
const lift = (depth: number): number => RAISE * (1 - depth)
/** Here the beds end, on our side. */
const FRONT = 0.85
/** From the first of these on, one sees that every flower is made of many: there a row is a drawing, not a line of dots. */
const ROWS = [0.33, 0.372, 0.42, 0.475, 0.535, 0.6, 0.675, 0.76, FRONT] as const

/** Those far away, painted anew for every picture, each flower in its place: they run away from the road to the horizon, and swing round it as you ride. */
function beds(f: Field): void {
  const { g, w } = f
  const pic = Math.min(f.top / 4.4, w / 5)
  const Y = (d: number, up = 0): number => f.y(d) - RAISE * pic * (1 - d) - up * f.m(d)
  const X = (at: number, d: number): number => f.x(at, d)
  // The water, higher up than the rest of the world has it.
  const top = Y(0)
  const water = g.createLinearGradient(0, top, 0, f.foot)
  for (const [q, c] of [[0, '#dfe3a4'], [0.16, '#c3d6b4'], [0.5, '#a5cfd0'], [1, '#6fabb6']] as const) water.addColorStop(q, c)
  g.fillStyle = water
  g.fillRect(0, top, w, f.foot - top)
  const reach = Math.ceil(w / f.m(1) / 2 / 0.13 / STEP)
  const mid = Math.round(f.at / STEP)
  const strip = (colour: string, from: number, to: number, a: number, b: number, up: number, keep: (n: number) => boolean = () => true, low = up): void => {
    g.fillStyle = colour
    g.beginPath()
    for (let n = mid - reach; n <= mid + reach; n++) {
      if (!keep(((n % 5) + 5) % 5)) continue
      g.moveTo(X(n * STEP + a, from), Y(from, up))
      g.lineTo(X(n * STEP + b, from), Y(from, low))
      g.lineTo(X(n * STEP + b, to), Y(to, low))
      g.lineTo(X(n * STEP + a, to), Y(to, up))
      g.closePath()
    }
    g.fill()
  }
  const half = (WIDE * GAP) / 2
  // Clouds lie in the lanes; under the beds it is dark.
  strip('#d9ebe0', 0.16, FRONT, -STEP / 2 - 0.2, -STEP / 2 + 0.16, 0)
  strip('#3f7f78', 0.05, FRONT + 0.012, -half + 0.02, half + 0.02, 0)
  // Posts on both sides, and the edge of the bamboo they carry.
  g.strokeStyle = '#8f7a44'
  g.lineCap = 'butt'
  for (const d of [0.24, 0.29]) {
    g.lineWidth = 0.055 * f.m(d)
    g.beginPath()
    for (let n = mid - 9; n <= mid + 9; n++) for (const s of [-1, 1]) {
      const x = X(n * STEP + s * half * 0.96, d)
      if (x < -9 || x > w + 9) continue
      g.moveTo(x, Y(d, 0.32))
      g.lineTo(x, Y(d, -0.03))
    }
    g.stroke()
  }
  // Far away there are only stripes.
  for (const kind of ['gold', 'rose', 'crimson', 'flame'] as const) strip(blend(BLOOMS[kind].full, HAZE, 0.22), 0.012, 0.17, -half, half, 0.42, (n) => ORDER[n] === kind)
  g.save()
  g.scale(1, 0.72)
  g.lineCap = 'round'
  const first = (kind: Kind): number[] => ORDER.flatMap((k, i) => (k === kind ? Array.from({ length: WIDE }, (_, j) => i * STEP + (j - (WIDE - 1) / 2) * GAP) : []))
  const all = ORDER.flatMap((_, i) => Array.from({ length: WIDE }, (_, j) => i * STEP + (j - (WIDE - 1) / 2) * GAP))
  const row = (d: number, spots: readonly number[], colour: string, size: number, up: number, dx = 0): void => {
    const m = f.m(d)
    const long = ORDER.length * STEP * m
    g.setLineDash(spots.flatMap((s, i) => [0.01, ((i + 1 < spots.length ? spots[i + 1]! : spots[0]! + ORDER.length * STEP) - s) * m - 0.01]))
    const from = -m
    g.lineDashOffset = (((from - X(spots[0]! + dx, d)) % long) + long) % long
    g.strokeStyle = colour
    g.lineWidth = size * m
    const y = Y(d, up) / 0.72
    g.beginPath()
    g.moveTo(from, y)
    g.lineTo(w + m, y)
    g.stroke()
  }
  for (let d = 0.16; d < ROWS[0]! - 0.02; d *= 1.13) {
    const away = Math.max(0, 0.34 - d) * 0.9
    row(d, all, blend(LEAF.dark, HAZE, away), 0.8, 0.34)
    for (const kind of ['gold', 'rose', 'crimson', 'flame'] as const) {
      const [spots, bloom] = [first(kind), BLOOMS[kind]]
      row(d, spots, blend(bloom.full, HAZE, away), 0.7, 0.47)
      row(d, spots, blend(bloom.light, HAZE, away), 0.4, 0.55, -0.07)
    }
  }
  g.restore()
  // The strip of earth between the water and the road.
  g.fillStyle = '#8fb458'
  g.beginPath()
  g.moveTo(-9, f.foot + 60)
  for (let x = -9; x <= w + 30; x += 24) {
    const at = f.at + (x - w / 2) / f.m(0.93)
    g.lineTo(x, Y(0.93) + (Math.sin(at * 1.7) + Math.sin(at * 3.9)) * 0.02 * f.m(1))
  }
  g.lineTo(w + 30, f.foot + 60)
  g.fill()
}

/** The end of a bed, where one sees what it stands on. */
const end = (kind: Kind, seed: number): Cut => ({
  w: 264, h: 104, under: 14,
  draw(p) {
    const r = rng(seed)
    // It stands in water, and the water shows it.
    p.fill('#37716c', [[-112, -4], [112, -4], [118, 11], [-108, 11]], 0)
    for (const x of [-96, -32, 34, 98]) p.fill('#7b6636', bough([[x + 5, -34], [x + 5, 0]], 5, 5), 0)
    for (const x of [-104, -36, 32, 102]) {
      p.fill(KEY, bough([[x, -36], [x, 6]], 8.6, 8), 0).fill(BAMBOO, bough([[x, -36], [x, 5]], 6, 5.6), 0).fill('#a4823f', bough([[x + 1.7, -36], [x + 1.7, 5]], 2.4, 2.2), 0)
      p.lens(x, 6, 34, 2, '#cfe8e0', 0.85)
    }
    p.lines([[[-104, -4], [-36, -30]], [[102, -4], [32, -30]]], 2.6, '#9c7c3e')
    for (const [i, x] of [-76, 0, 76].entries()) dome(p, x + 22 * (i - 1) * 0.1, -76, 38, 24, BLOOMS[kind], seed + i + 9)
    p.fill(KEY, bough([[-120, -34], [120, -35]], 8.4, 8.4), 0).fill(BAMBOO, bough([[-119, -34.6], [119, -35.6]], 5.6, 5.6), 0)
    p.lines([-90, -50, -12, 26, 70, 106].map((x): Path => [[x, -38], [x + 1, -31]]), 1.1, '#7b6636')
    for (const [i, x] of [-77, 0, 77].entries()) {
      basket(p, x, -37, 58, 14, 0)
      dome(p, x, -60 + r() * 3, 41, 26, BLOOMS[kind], seed + i)
    }
    // Leaves hang out of it here and there.
    p.fill(LEAF.full, bunch(Array.from({ length: 16 }, (_, i): Path => {
      const [x, y, a] = [-112 + i * 15 + r() * 6, -44 + r() * 6, 0.6 + r() * 1.9]
      return [[x - 2, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 8], [x + 2.4, y + 1]]
    })), 0)
  },
})

// The bridge -------------------------------------------------------------------------------------

/** How high its towers are in the picture, how high the road on it, and where on the horizon it would end. */
const [TOWER, ROADWAY, VANISH] = [296, 104, -560]
/** A point of the road over the river: `k` is how large things are there, 1 at the near tower. Then so far down the road on the other side it curves away into the orchards. */
const along = (k: number): readonly [x: number, y: number, k: number] => {
  const rise = k > 1.357 ? 0 : 7 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.44) / 0.9)))
  return [VANISH * (1 - k), -(ROADWAY - 5) * k * Math.min(1, Math.max(0, (k - 0.34) / 0.2)) ** 0.7 - rise, k]
}
const NEARER: readonly Pt[] = curve([along(1.3).slice(0, 2) as unknown as Pt, along(1.357).slice(0, 2) as unknown as Pt, [252, -136], [320, -126], [404, -100], [492, -64], [580, -26]], false, 4).slice(5)
const DECK: readonly (readonly [x: number, y: number, k: number])[] = [...Array.from({ length: 34 }, (_, i) => along(0.35 + (i / 33) * 1.007)), ...NEARER.map(([x, y], i) => [x, y, 1.355 - i * 0.013] as const)]
const FAR_TOWER = 0.62

function mythuan(p: Print): void {
  const [lit, shade, dim] = ['#f0ead6', '#a9bfc0', '#8aa8ae']
  const rod = (a: Pt, b: Pt, w: number): Path => bough([a, b], w, w)
  // Piers of the road on land, most of it hidden by the trees.
  for (const [x, y, k] of [[262, -134, 1.36], [332, -120, 1.3], [404, -98, 1.26], [472, -73, 1.2]] as const) {
    p.fill(shade, [[x - 7 * k, y], [x + 9 * k, y], [x + 7 * k, 4], [x - 5 * k, 4]], 0).fill(lit, [[x - 7 * k, y], [x, y], [x - 1, 4], [x - 5 * k, 4]], 0)
  }
  for (const k of [0.4, 0.45, 0.5]) { const [x, y] = along(k); p.fill(dim, rect(x - 2, y, 4, -y + 4, 0), 0) }
  const edge = (dx: number, dy: number): Pt[] => DECK.map(([x, y, k]): Pt => [x + dx * k, y + dy * k])
  const band = (dx: number, a: number, b: number, colour: string): void => void p.fill(colour, [...edge(dx, a), ...edge(dx, b).reverse()], 0)
  /** One side of one tower: a leg, and its two fans. */
  const fans = (k: number, dx: number, colour: string, w: number): void => {
    const x = VANISH * (1 - k)
    const cables: Path[] = []
    for (let i = 1; i <= 15; i++) for (const way of [-1, 1]) {
      const z = 1 / k + (way * i * 0.272) / 15
      const [ax, ay, ak] = along(1 / z)
      cables.push(rod([x + dx * k, -TOWER * k * (0.6 + 0.36 * (i / 15))], [ax + dx * ak, ay], w))
    }
    p.fill(colour, bunch(cables), 0)
  }
  const leg = (k: number, dx: number, foot: number, front: boolean): void => {
    const [x, h] = [VANISH * (1 - k) + dx * k, TOWER * k]
    const w = (t: number): number => (9.4 - 3.4 * t) * k
    const lean = (t: number): number => x + Math.sign(-dx) * t * 3 * k
    const hull: Path = [[lean(0) - w(0) * 1.2, foot], [lean(0.34) - w(0.34), -h * 0.34], [lean(1) - w(1), -h], [lean(1) + w(1), -h], [lean(0.34) + w(0.34), -h * 0.34], [lean(0) + w(0) * 1.2, foot]]
    p.fill(front ? shade : dim, hull, 0)
    p.fill(front ? lit : '#c9d4cb', [[lean(0) - w(0) * 1.2, foot], [lean(0.34) - w(0.34), -h * 0.34], [lean(1) - w(1), -h], [lean(1) + w(1) * 0.1, -h], [lean(0.34) + w(0.34) * 0.24, -h * 0.34], [lean(0) + w(0) * 0.2, foot]], 0)
    p.fill(dim, rect(lean(1) - w(1) * 0.7, -h - 2.6 * k, w(1) * 1.4, 3 * k, 0), 0)
  }
  /** The bars of the H. */
  const bar = (k: number, at: number, thick: number): void => {
    const [x, h] = [VANISH * (1 - k), TOWER * k]
    p.fill(shade, [[x - 16 * k, -h * at], [x + 19 * k, -h * at - 1.6 * k], [x + 19 * k, -h * at + thick * k], [x - 16 * k, -h * at + thick * k + 2 * k]], 0)
    p.fill(lit, [[x - 16 * k, -h * at], [x + 19 * k, -h * at - 1.6 * k], [x + 19 * k, -h * at + thick * 0.34 * k], [x - 16 * k, -h * at + thick * 0.42 * k]], 0)
  }
  for (const k of [FAR_TOWER, 1]) {
    leg(k, 21, -4 * k, false)
    fans(k, 21, '#d3e2dd', k < 1 ? 0.8 : 1)
    bar(k, 0.7, 13)
    bar(k, 0.3, 14)
  }
  band(17, -1, 8, dim)
  band(-17, -4, 4.4, lit)
  band(-17, 4.4, 9.4, shade)
  p.fill(blend(shade, KEY, 0.25), [...edge(-17, -4.6), ...edge(-17, -3.4).reverse()], 0)
  // Lamps along the road.
  p.fill('#7f9aa0', bunch(DECK.filter((_, i) => i % 3 === 1).map(([x, y, k]) => rod([x - 17 * k, y - 4 * k], [x - 17 * k, y - 15 * k], 0.9))), 0)
  for (const k of [FAR_TOWER, 1]) {
    leg(k, -19, 5 * k, true)
    fans(k, -19, '#fffdf2', k < 1 ? 0.9 : 1.25)
  }
  // She has a very good view from up there.
  p.at(5, -TOWER * 0.7 - 0.6, () => hooded(p), 0, 0.15)
}

/** Everybody who goes home over it, tiny and without end. */
function traffic({ g, time }: Live): void {
  const cars = [[0, 9, 4.6, '#e2553c'], [0.11, 3, 2.4, '#33515c'], [0.16, 3, 2.4, '#7a4a7d'], [0.24, 11, 5.2, '#f3b93a'], [0.4, 6, 3.4, '#fffaf0'], [0.47, 3, 2.4, '#33515c'], [0.56, 11, 5.2, '#4f93b5'],
    [0.7, 3, 2.4, '#c8402a'], [0.75, 3, 2.4, '#33515c'], [0.86, 8, 4.4, '#7fae5c']] as const
  for (const [at, w, h, colour] of cars) {
    const t = ((at + time * 0.013) % 1) * (DECK.length - 1)
    const i = Math.floor(t)
    const [[x0, y0, k0], [x1, y1]] = [DECK[i]!, DECK[Math.min(DECK.length - 1, i + 1)]!]
    const [x, y] = [x0 + (x1 - x0) * (t - i) - 8 * k0, y0 + (y1 - y0) * (t - i) - 4 * k0]
    g.fillStyle = colour
    g.fillRect(x, y - h * k0, w * k0, h * k0)
    if (w < 5) continue
    g.fillStyle = '#e8f3ee'
    g.fillRect(x + k0, y - h * 0.78 * k0, (w - 2) * k0, h * 0.3 * k0)
  }
}

// The country between ----------------------------------------------------------------------------

/** A coconut palm in two flat colours. */
export function coco(p: Print, x: number, h: number, lean: number, dark: string, light: string, seed: number): void {
  const r = rng(seed)
  const [tx, ty, s] = [x + lean, -h, h * 0.36 + 7]
  p.fill(dark, bough(curve([[x, 2], [x + lean * 0.22, -h * 0.46], [tx, ty]], false, 5), Math.max(2, h * 0.045), Math.max(1.4, h * 0.028)), 0)
  const fronds = [-0.1, 0.05, 0.17, 0.3, 0.42, 0.55, 0.68, 0.82, 0.94, 1.1].map((q) => {
    const a = -Math.PI * q + (r() - 0.5) * 0.16
    const [out, up] = [Math.cos(a), Math.sin(a)]
    const long = s * (0.92 + r() * 0.22)
    const rib = curve([[tx, ty], [tx + out * long * 0.5, ty + up * long * 0.66 - s * 0.06], [tx + out * long * 0.92 + Math.sign(out) * s * 0.12, ty + up * long * 0.72 + s * (0.1 + 0.26 * Math.abs(out))]], false, 9)
    const comb = rib.slice(2).flatMap(([px, py], k): Path[] => {
      const [qx, qy] = rib[k + 1]!
      const turn = Math.atan2(py - qy, px - qx)
      const drop = s * 0.27 * (1 - (k / rib.length) * 0.5)
      return [-1, 1].map((d) => [[qx, qy - 0.5], [px + Math.cos(turn + d * 0.9) * drop, py + Math.sin(turn + d * 0.9) * drop + drop * 0.45], [px, py + 0.6]])
    })
    return { a, leaf: [bough(rib, 2, 0.9), ...comb] }
  })
  p.fill(dark, bunch(fronds.flatMap((f) => f.leaf)), 0)
  p.fill(light, bunch(fronds.filter((f) => Math.cos(f.a) < 0.5).flatMap((f) => f.leaf.map((q) => q.map(([m, n]): Pt => [m - 0.8, n - 1.2])))), 0)
  p.fill(dark, bunch([[-2.4, 3], [2.6, 3.4], [0, 5.4]].map(([m, n]) => oval(tx + m! * h * 0.012, ty + n! * h * 0.012, h * 0.02 + 0.8))), 0)
}

/** Nipa: no trunk at all, only fronds that shoot up out of the water. */
export function nipa(p: Print, x: number, h: number, colour: string, light: string, seed: number, line = 0): void {
  const r = rng(seed)
  for (const [i, a] of [-0.62, 0.6, -0.36, 0.38, -0.1, 0.14].entries()) {
    const [dx, up] = [a * h * 1.3, h * (0.84 + r() * 0.16) * (1 - Math.abs(a) * 0.5)]
    const rib = curve([[x + a * h * 0.1, 0], [x + dx * 0.3, -up * 0.66], [x + dx, -up * (0.98 - Math.abs(a) * 0.3)]], false, 14)
    const leaves = rib.flatMap(([px, py], k): Path[] => {
      if (k < 6 || k % 2) return []
      const [qx, qy] = rib[k - 1]!
      const q = Math.atan2(py - qy, px - qx)
      const long = h * 0.33 * Math.sin((0.36 + 0.5 * (k / rib.length)) * Math.PI)
      return [-1, 1].map((d) => {
        const [c1, s1] = [Math.cos(q + d * 0.72), Math.sin(q + d * 0.72)]
        const w = h * 0.017 + 0.6
        return curve([[px, py], [px + c1 * long * 0.45 + s1 * w, py + s1 * long * 0.45 - c1 * w], [px + c1 * long, py + s1 * long + long * 0.16], [px + c1 * long * 0.45 - s1 * w, py + s1 * long * 0.45 + c1 * w]], true, 2)
      })
    })
    const mine = i % 2 ? colour : light
    if (line) for (const l of leaves) p.line(l, line, C.black, true)
    if (line) p.line(rib, line + 3)
    p.fill(mine, bunch(leaves), 0).line(rib, Math.max(1, h * 0.018), blend(mine, '#e6dc8a', 0.45))
  }
}

/** Orchards, and palms that look over them. */
const grove = (seed: number): Cut => ({
  w: 900, h: 138, under: 6,
  draw(p) {
    const r = rng(seed)
    const [far, mid, near] = [blend('#7fb08a', HAZE, 0.42), blend('#5d9a6c', HAZE, 0.2), '#4f8d5b']
    for (let i = 0; i < 9; i++) coco(p, -410 + i * 96 + r() * 46, 66 + r() * 40, (r() - 0.5) * 24, far, blend(far, HAZE, 0.3), seed * 9 + i)
    const crowns = (colour: string, light: string, high: number, step: number): void => {
      const trees = Array.from({ length: Math.round(900 / step) }, (_, i) => ({ x: -440 + i * step + r() * 14, y: high * (0.55 + r() * 0.6), s: step * (0.62 + r() * 0.4) }))
      const tufts = (dx: number, dy: number, k: number, n: number, keep: (a: number) => boolean): Path[] => trees.flatMap(({ x, y, s }, t) => Array.from({ length: n }, (_, i): [number, Path] => {
        const a = (i / n) * Math.PI * 2 + t
        const q = s * k * (0.72 + speck(i + t * 11) * 0.4)
        return [Math.sin(a) + Math.cos(a) * 0.5, oval(x + dx * s + Math.cos(a) * s * 0.62, -y + dy * s + Math.sin(a) * s * 0.44, q, q * 0.8)]
      }).filter(([a]) => keep(a)).map(([, o]) => o))
      p.fill(blend(colour, KEY, 0.2), bunch([...trees.map(({ x, y, s }) => oval(x, -y, s, s * 0.7)), ...tufts(0, 0, 0.4, 8, () => true), [[-446, 4], [-446, -high * 0.5], [446, -high * 0.5], [446, 4]]]), 0)
      p.fill(colour, bunch(tufts(-0.08, -0.1, 0.36, 9, (a) => a < 0.75)), 0)
      p.fill(light, bunch(tufts(-0.2, -0.2, 0.22, 11, (a) => a < 0.1)), 0)
      if (step < 30) for (const { x, y, s } of trees.filter((_, i) => i % 4 === 1)) for (let i = 0; i < 5; i++) p.dot(x + (speck(x + i) - 0.5) * s * 1.3, -y + (speck(x + i * 3) - 0.5) * s * 0.9, 1.7, '#f2a23a')
    }
    crowns(mid, blend('#93bf78', HAZE, 0.24), 34, 34)
    for (let i = 0; i < 5; i++) coco(p, -360 + i * 170 + r() * 70, 76 + r() * 34, (r() - 0.5) * 30, '#3f7d58', '#7fae5f', seed * 5 + i)
    crowns(near, '#83b25c', 14, 27)
    // A few roofs, and washing that dries in an hour.
    for (const x of [-300 + r() * 60, 40 + r() * 60, 280 + r() * 50]) {
      p.fill('#fbf1d8', rect(x - 16, -17, 32, 17, 0), 0).fill('#d2744f', [[x - 21, -16], [x - 13, -28], [x + 15, -28], [x + 21, -16]], 0).fill('#a9543a', [[x + 4, -28], [x + 15, -28], [x + 21, -16], [x + 6, -16]], 0)
      p.fill('#3f6a5c', rect(x - 4, -12, 7, 12, 0), 0)
    }
    p.wash([[0, '#e6e09a00'], [1, '#e6e09a']], [[-450, -14], [450, -14], [450, 5], [-450, 5]], undefined, undefined, 0)
  },
})

/** A church by the river, as in every second town here. */
function church(p: Print): void {
  const [wall, dim, roof, low] = ['#fbf0d4', '#cfc3a4', '#d2744f', '#a9543a']
  for (const [x, h, lean, seed] of [[-92, 84, -12, 3], [-70, 62, 9, 5], [104, 92, 13, 8]] as const) coco(p, x, h, lean, '#5d9a6c', '#93bf78', seed)
  p.fill(wall, [[-34, 0], [-34, -54], [78, -54], [78, 0]], 0).fill(roof, [[-38, -52], [-24, -76], [72, -76], [84, -52]], 0).fill(low, [[36, -76], [72, -76], [84, -52], [42, -52]], 0)
  for (const x of [2, 22, 42, 62]) p.fill('#5f8f98', curve([[x - 4, -14], [x - 4, -34], [x, -41], [x + 4, -34], [x + 4, -14]], false, 4), 0)
  p.fill(wall, rect(-50, -108, 32, 108, 0), 0).fill(dim, rect(-28, -108, 10, 108, 0), 0)
  for (const y of [-108, -80, -48]) p.fill(dim, rect(-53, y, 38, 3, 0), 0)
  p.fill('#5f8f98', curve([[-41, -84], [-41, -96], [-36, -102], [-31, -96], [-31, -84]], false, 4), 0).fill('#8a5540', curve([[-42, 0], [-42, -22], [-35, -30], [-28, -22], [-28, 0]], false, 4), 0)
  p.fill('#5f8f98', oval(-35.5, -64, 5.4, 5.4), 0).fill(wall, oval(-35.5, -64, 2.2, 2.2), 0)
  p.fill(roof, [[-52, -108], [-34, -164], [-16, -108]], 0).fill(low, [[-34, -164], [-16, -108], [-29, -108]], 0)
  p.fill('#8a5540', rect(-34.7, -177, 1.6, 14, 0), 0).fill('#8a5540', rect(-38, -173, 8, 1.6, 0), 0)
  p.fill('#5d9a6c', bunch([oval(-66, -9, 22, 13), oval(-14, -4, 26, 9), oval(48, -5, 34, 10), oval(92, -10, 22, 15)]), 0).fill('#93bf78', bunch([oval(-70, -13, 12, 6), oval(40, -8, 16, 5), oval(87, -15, 11, 6)]), 0)
}

/** The kilns of Sa Đéc: bottles of brick, as high as a house. The potters are in flower as well this month, but two are still burning. */
function kilns(p: Print): void {
  const kiln = (x: number, h: number, w: number, hot: boolean): void => {
    const half: Path = [[0.5, 0], [0.525, 0.2], [0.48, 0.42], [0.36, 0.6], [0.2, 0.72], [0.11, 0.8], [0.11, 1]]
    const s = (way: number, inn = 1): Pt[] => curve(half.map(([a, b]): Pt => [x + way * a * w * inn, -b * h]), false, 5)
    p.fill('#c9694a', [...s(-1), ...s(1).reverse()], 0)
    p.fill('#96452f', [...s(0.26).map(([a, b], i): Pt => [a + Math.sin(i * 0.5) * w * 0.03, b]), ...s(1).reverse()], 0)
    p.lines([0.14, 0.3, 0.46, 0.62, 0.78].map((t) => curve([[x - w * 0.46 * (1.05 - t * 0.9), -h * t], [x, -h * t + 2.4], [x + w * 0.46 * (1.05 - t * 0.9), -h * t]], false, 4)), 1, '#7d3826')
    p.fill('#4d2a22', curve([[x - w * 0.26, 0], [x - w * 0.26, -h * 0.13], [x - w * 0.13, -h * 0.22], [x, -h * 0.13], [x, 0]], false, 4), 0)
    if (hot) p.fill('#ffb347', curve([[x - w * 0.22, 0], [x - w * 0.21, -h * 0.08], [x - w * 0.13, -h * 0.15], [x - w * 0.05, -h * 0.08], [x - w * 0.04, 0]], false, 4), 0)
    p.fill('#7d3826', rect(x - w * 0.14, -h - 3, w * 0.28, 4, 1), 0)
  }
  coco(p, -112, 92, -12, '#5d9a6c', '#93bf78', 4)
  coco(p, 128, 78, 11, '#5d9a6c', '#93bf78', 7)
  kiln(20, 118, 94, true)
  kiln(-62, 100, 82, false)
  kiln(98, 88, 74, true)
  // Bricks, stacked, and somebody who counts them.
  for (const [x, w, h] of [[-96, 40, 17], [-14, 34, 12], [58, 30, 14]] as const) {
    p.fill('#d98a62', rect(x - w / 2, -h, w, h, 0), 0).fill('#a9543a', rect(x + w * 0.22, -h, w * 0.28, h, 0), 0)
    p.lines([0.33, 0.66].map((t): Path => [[x - w / 2, -h * t], [x + w / 2, -h * t]]), 0.7, '#a9543a')
  }
  p.fill('#3c4a50', [[-70, 0], [-69, -8], [-63, -8], [-62, 0]], 0).fill('#4f7fa0', rect(-70, -17, 8, 10, 2), 0).fill(C.skin, oval(-66, -20, 3), 0).fill('#ecd9a4', [[-73, -20], [-66, -26], [-59, -20]], 0)
  p.fill('#5d9a6c', bunch([oval(-122, -8, 24, 12), oval(126, -7, 24, 11)]), 0).fill('#93bf78', bunch([oval(-128, -12, 12, 6), oval(120, -11, 12, 5)]), 0)
}
/** What comes out of them, straight up, because there is no wind before ten. */
function smoke({ g, time }: Live): void {
  for (const [x, y, n] of [[20, -120, 0], [98, -90, 3]] as const) for (let i = 0; i < 6; i++) {
    const t = (time * 0.05 + i / 6 + n * 0.1) % 1
    g.globalAlpha = 0.42 * Math.sin(Math.min(1, t * 1.4) * Math.PI) ** 0.6 * (1 - t * 0.5)
    g.fillStyle = '#f4efe4'
    g.beginPath()
    g.ellipse(x + Math.sin(t * 4 + n) * 5 + t * 16, y - t * 74, 5 + t * 13, 4 + t * 9, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

const FLEECE: Fleece = { light: '#fffdf4', foot: '#dce8e6', shade: '#b3cfdb', line: '#a5c4d2' }
/** Fat and white, and flat underneath, as if they stood on a sheet of glass. */
const cumulus = (w: number, h: number, heads: readonly Head[]): Cut => ({
  w, h, sharp: 0.6, under: 8,
  draw(p) {
    p.inside([[-w / 2, -h], [w / 2, -h], ...curve([[w / 2, -6], [w * 0.36, 2], [w * 0.12, -2], [-w * 0.14, 3], [-w * 0.36, -1], [-w / 2, -7]], false, 6)], () => {
      billows(p, heads, FLEECE)
      p.wash([[0, '#a9c9d600'], [1, '#a9c9d6c0']], [[-w / 2, -h * 0.26], [w / 2, -h * 0.26], [w / 2, 8], [-w / 2, 8]], undefined, undefined, 0)
    })
  },
})

// Between the beds -------------------------------------------------------------------------------

/** A boat no wider than a door, seen from its bow. */
function bow(p: Print, dark = '#6b4329', lit = '#9c6a40'): void {
  p.lens(0, 1, 118, 6, '#2f6763', 0.6)
  p.fill(dark, curve([[-36, -27], [-20, -31], [0, -33], [20, -31], [36, -27], [27, -5], [12, 2], [-12, 2], [-27, -5]], true, 4), 0)
  p.fill(lit, curve([[-36, -27], [-18, -22], [-4, -24], [-3, 1], [-12, 2], [-27, -5]], true, 4), 0)
  p.line(curve([[-36, -27], [-20, -31], [0, -33], [20, -31], [36, -27], [27, -5], [12, 2], [-12, 2], [-27, -5]], true, 4), 1.6, KEY, true).line([[0, -32], [0, 0]], 1.4, KEY)
}
/** Water for four thousand pots, twice a day. The pump stands between his feet. */
const waterer: Cut = {
  w: 170, h: 196, under: 8,
  draw(p) {
    p.at(0, -16, () => {
      person(p, { top: '#7a5a9a', legs: '#2f3b40', far: [[26, -108], [44, -118]] })
      p.at(1, -121, () => { side(p, { hair: C.black }); leafHat(p, '#c8402a') })
      p.line(curve([[-14, -14], [-24, -60], [4, -92], [30, -106], [66, -128]]), 5, KEY).line(curve([[-14, -14], [-24, -60], [4, -92], [30, -106], [66, -128]]), 2.6, '#4f9ab0')
      arm(p, '#7a5a9a', [-1, -113], [[14, -92], [32, -106]])
    })
    bow(p)
  },
}
/** The rose of his hose: rain that he makes himself, and every rainy morning has its rainbow. */
function spray({ g, time }: Live): void {
  g.lineWidth = 7
  for (const [i, c] of ['#f0604a', '#ffa63a', '#ffe85a', '#6fd06a', '#4fa8e0', '#9a7ad0'].entries()) {
    g.globalAlpha = 0.5 + 0.1 * Math.sin(time * 0.8)
    g.strokeStyle = c
    g.beginPath()
    g.arc(150, -70, 116 - i * 6.4, Math.PI * 1.06, Math.PI * 1.94)
    g.stroke()
  }
  g.globalAlpha = 0.9
  g.fillStyle = '#ffffff'
  g.beginPath()
  for (let i = 0; i < 60; i++) {
    const t = (time * 0.9 + speck(i)) % 1
    const [out, up] = [90 + speck(i + 60) * 76, 26 + speck(i + 120) * 44]
    const [x, y] = [66 + out * t, -146 - up * 4 * t * (1 - t) * 0.8 + t * t * 92]
    g.moveTo(x + 2.2, y)
    g.ellipse(x, y, 2.2, 3.4, -0.5, 0, 7)
  }
  g.fill()
  g.globalAlpha = 1
}
/** The harvest: so many that he can only guess where he is going. */
const harvest: Cut = {
  w: 150, h: 176, under: 8,
  draw(p) {
    p.at(4, -34, () => {
      dress(p, '#3f7a8c', curve([[-15, -40], [-17, -72], [-9, -86], [9, -86], [17, -72], [15, -40]], true, 4), 4, 1.8)
      p.at(0, -84, () => { facing(p, { mouth: 'smile' }); leafHat(p, undefined) })
      p.line([[-15, -74], [-44, -60]], 8, KEY).line([[-15, -74], [-44, -60]], 5, '#3f7a8c')
    })
    p.line([[-46, -128], [-34, 6]], 5, KEY).line([[-46, -128], [-34, 6]], 2.8, BAMBOO)
    for (const [x, y, k] of [[-26, -52, 3], [26, -53, 4], [0, -60, 5]] as const) dome(p, x, y, 21, 15, ROSE, k)
    for (const [x, y, k] of [[-28, -34, 6], [28, -34, 7], [0, -38, 8]] as const) dome(p, x, y, 22, 15, x ? MARIGOLD : CRIMSON, k)
    bow(p, '#55402e', '#86603c')
  },
}
/** Two who carry on the wall between the beds: one at each end of the same pole, and the pole has its own opinion. */
const carriers: Cut = {
  w: 330, h: 190,
  draw(p) {
    p.at(-96, 0, () => { person(p, { top: '#d9694f', legs: '#37474f', step: 11, near: [[14, -98], [20, -117]] }); p.at(1, -121, () => { side(p); leafHat(p, C.red) }) })
    p.at(100, 0, () => { person(p, { top: '#efe3c2', legs: '#5b4a3a', step: 9, short: true, near: [[14, -98], [18, -117]] }); p.at(1, -121, () => side(p, { mouth: 'sigh' })) })
    p.line(curve([[-108, -121], [0, -111], [114, -121]]), 7).line(curve([[-108, -121], [0, -111], [114, -121]]), 4, BAMBOO)
    for (const [x, k] of [[-40, 1], [40, 2]] as const) {
      p.lines([[[x, -113], [x - 24, -56]], [[x, -113], [x + 24, -56]]], 1.7)
      potted(p, x, -30, 62, k > 1 ? 'crimson' : 'gold', k, 1.4)
    }
  },
}

// Along the road ---------------------------------------------------------------------------------

/** Black and white checks: a towel, a hat, a hammock for a baby, a filter for the river. Everybody here has one, usually round the neck. */
export function khanRan(p: Print, x: number, y: number, tail = 34): void {
  const wrap = curve([[x - 12, y - 2], [x - 4, y + 5], [x + 6, y + 4], [x + 13, y - 3], [x + 12, y + 5], [x + 4, y + 11], [x - 6, y + 11], [x - 13, y + 5]], true, 4)
  const end2: Path = [[x + 1, y + 6], [x + 11, y + 6], [x + 13, y + tail], [x + 2, y + tail + 1]]
  for (const shape of [end2, wrap]) {
    p.fill('#fbf6e6', shape, 0)
    p.inside(shape, () => {
      for (let i = -4; i < 5; i++) p.fill('#3a3436', rect(x + i * 6, y - 10, 2.4, tail + 20, 0), 0)
      for (let i = -2; i < tail / 5; i++) p.fill('#3a3436', rect(x - 20, y + i * 6, 40, 2.2, 0), 0)
    })
    p.line(shape, 1.8, C.black, true)
  }
}
/** What makes a blouse an áo bà ba: buttons down the front, a slit at each side, two pockets for lottery tickets. */
export function babaMarks(p: Print): void {
  p.line([[7, -118], [10, -74]], 1.1)
  for (const y of [-110, -101, -92, -83]) p.dot(6.4 + (y + 118) * 0.07, y, 1.2)
  p.line(curve([[-8, -87], [-1, -86], [4, -87]]), 1.4).line([[-8, -87], [-8, -76]], 1).line([[4, -87], [5, -76]], 1)
}

/** Everything must be in Saigon by noon: shelves of flowers, and on the side of it says where they come from. */
function truck(p: Print): void {
  const bed = -86
  const colour = '#3a8f87'
  p.shape('#2a2622', rect(-196, bed + 28, 380, 12, 1), 2)
  p.shape('#2b6560', rect(-206, bed - 6, 318, 9, 1), 1.8)
  for (const x of [-200, 98]) p.shape('#2b6560', rect(x, -262, 7, 262 + bed, 1), 1.8)
  const kinds: readonly Kind[] = ['gold', 'crimson', 'gold', 'rose', 'gold']
  for (const [level, y] of [-6, -88].entries()) {
    if (level) p.shape(BAMBOO, rect(-202, bed + y + 1, 306, 6, 1), 1.7)
    for (let i = level ? 0 : 1; i < 5; i++) potted(p, -170 + i * 60, bed + y, 62, kinds[(i + level * 2) % 5]!, i + level * 5 + 2, 1.8)
  }
  p.shape(BAMBOO, rect(-206, -262, 316, 6, 1), 1.8)
  // Two sleep up there. The hats are down already.
  for (const x of [-46, -102, 14] as const) p.line([[x, -262], [x, bed]], 2.2, '#8f7237')
  // The side of the bed, and what is written on it.
  dress(p, colour, rect(-210, bed, 324, 36, 2), 5, 2.4)
  p.shape('#ffd447', rect(-93, bed - 3, 200, 34, 1), 2).text('HOA TẾT SA ĐÉC', 7, bed + 14.6, 25, '#c02f26')
  for (const x of [-93, 107]) p.dot(x + (x < 0 ? 5 : -5), bed + 3, 1.7).dot(x + (x < 0 ? 5 : -5), bed + 26, 1.7)
  // The cab. The driver has his feet up and the radio on.
  dress(p, colour, curve([[118, -40], [118, -168], [126, -177], [182, -177], [198, -164], [216, -112], [234, -104], [240, -90], [240, -42], [234, -38]], true, 3), 6, 2.5)
  const glass = curve([[134, -164], [174, -164], [183, -157], [198, -114], [194, -110], [134, -110]], true, 3)
  p.shape('#cfe6e2', glass, 2.1)
  p.inside(glass, () => {
    p.shape('#d9774a', curve([[136, -104], [138, -122], [150, -128], [162, -121], [164, -104]], true), 1.8)
    p.at(150, -124, () => side(p, { mouth: 'smile', eyes: 'shut' }), 0.05, 0.86)
  })
  p.shape('#fbf0d4', rect(118, -98, 114, 9, 1), 1.8).line([[130, -86], [130, -46]], 1.4).line([[200, -86], [200, -46]], 1.4).line([[138, -78], [148, -78]], 2.6)
  p.shape('#ffe9a0', oval(233, -78, 6, 8), 1.9).shape(C.grey, rect(208, -44, 40, 10, 2), 2)
  // An apricot twig behind the mirror: it is New Year for trucks as well.
  p.line(curve([[196, -120], [206, -140], [212, -158]]), 2.2, '#5e3f2e')
  for (const [x, y] of [[205, -138], [212, -150], [213, -160], [203, -148]] as const) p.dot(x, y, 4.2, '#b8660f').dot(x, y, 3.3, '#ffd23a')
  for (const x of [-140, 172]) {
    p.shape('#2a2622', curve([[x - 42, -36], [x - 34, -60], [x, -74], [x + 34, -60], [x + 42, -36]], true, 4), 1.8)
    p.shape('#3a352f', oval(x, -34, 34), 2.4).shape('#d8d2be', oval(x, -34, 20), 1.9).shape(C.red, oval(x, -34, 6), 1.7)
    for (let i = 0; i < 6; i++) p.dot(x + Math.cos(i * 1.047) * 13, -34 + Math.sin(i * 1.047) * 13, 3, '#6b665a')
  }
}
/** One lifts, one takes. Then a goat comes past, and for a moment nobody is holding anything. */
function loaders(p: Print, seen: boolean): void {
  // Up on the bed.
  p.at(58, -92, () => {
    p.shape('#4a5560', curve([[-14, -2], [-16, -22], [6, -36], [16, -30], [14, -2]], true, 4), 2.1)
    dress(p, '#e3b04b', curve([[-13, -26], [-15, -56], [-6, -70], [8, -70], [14, -54], [13, -26]], true, 4), 4, 2.3)
    p.at(0, -68, () => { (seen ? facing : side)(p, seen ? { mouth: 'wow', look: -1.6 } : { mouth: 'smile' }); leafHat(p, C.red) }, 0, seen ? 1 : -1, 1)
    arm(p, '#e3b04b', [-6, -60], seen ? [[-26, -48], [-38, -64]] : [[-22, -46], [-40, -44]])
  })
  p.at(-46, 0, () => {
    const bare = '#c25b3d'
    person(p, { top: bare, legs: '#35464f', short: true, step: 9, far: [[24, -110], [38, -124]] })
    babaMarks(p)
    khanRan(p, 0, -120, 26)
    p.at(1, -121, () => (seen ? facing(p, { mouth: 'wow', look: 2.4 }) : side(p, { mouth: 'flat' })), seen ? 0.06 : -0.1)
    p.at(seen ? 46 : 42, seen ? -104 : -116, () => potted(p, 0, 0, 60, 'gold', 4, 1.9), seen ? 0.34 : 0)
    arm(p, bare, [-1, -113], seen ? [[14, -92], [30, -106]] : [[14, -96], [32, -114]], true)
  })
  for (const [x, k] of [[-132, 'crimson'], [-92, 'gold']] as const) potted(p, x, 0, 52, k, x + 200, 1.9)
}

/** He has sold two hundred since four in the morning. Whoever wants the others may wake him. */
function sleeper(p: Print): void {
  for (const [x, k, s] of [[-142, 'rose', 54], [-96, 'gold', 50], [118, 'gold', 52], [160, 'crimson', 54]] as const) potted(p, x, -2, s, k, s, 1.9)
  p.shape('#d8b46a', [[-70, -3], [88, -3], [96, 4], [-78, 4]], 1.8).lines([[[-40, -2], [-44, 3]], [[-4, -2], [-5, 3]], [[34, -2], [36, 3]]], 0.9, '#9b7a3a')
  // Knees up, one foot on the other, and the hat where the sun is.
  p.shape('#37474f', tube([[34, -12, 10], [56, -40, 8.4], [70, -8, 6]]), 2.1)
  p.shape('#445862', tube([[30, -11, 10], [48, -42, 8.8], [80, -34, 5.8]]), 2.2)
  p.shape(C.skin, curve([[78, -38], [88, -46], [93, -43], [90, -33], [82, -29]], true, 4), 1.8).shape(C.skin, curve([[66, -8], [80, -7], [84, -2], [68, 0]], true, 4), 1.7)
  dress(p, '#6f8fa8', curve([[-26, -4], [-28, -18], [-10, -25], [22, -23], [38, -14], [36, -3]], true, 4), 4, 2.3)
  p.shape(C.skin, oval(-38, -14, 13, 11.6), 2).shape(C.black, curve([[-51, -12], [-50, -23], [-42, -27], [-40, -20], [-44, -8]], true, 4), 1.5)
  p.at(-28, -14, () => leafHat(p, undefined), -1.16, 0.72)
  p.shape('#6f8fa8', tube([[-12, -18, 6], [2, -26, 5.6], [14, -21, 4.6]]), 2)
  hand(p, 17, -20)
  // Cardboard, and a ballpoint pen that gave up halfway.
  p.line([[-62, 2], [-60, -34]], 3.4).line([[-62, 2], [-60, -34]], 1.4, BAMBOO)
  p.at(-58, -45, () => p.shape('#d9b581', [[-45, -17], [44, -19], [46, 15], [-44, 17]], 2).text('MUA BÔNG', 0, -7.4, 13.6, C.black).text('KÊU LỚN NGHEN!', 0.4, 7, 9.8, '#a5341f'), -0.05)
}

/** Pink mandarins from Lai Vung, sour sausage in leaves from the same place, and bananas on charcoal. */
function stall(p: Print): void {
  for (const x of [-122, 104]) pole(p, [x, 0], [x * 0.98, -204], 5)
  const thatch: Path = [[-146, -186], [-120, -222], [102, -226], [132, -188], ...curve([[132, -188], [100, -179], [70, -186], [38, -178], [6, -185], [-30, -178], [-64, -186], [-104, -178], [-146, -186]], false, 3)]
  dress(p, '#cda55c', thatch, 7, 2.4)
  p.lines(Array.from({ length: 15 }, (_, i): Path => [[-124 + i * 17, -218], [-136 + i * 18.6, -188]]), 1, '#8f7237')
  // Nem, tied up in bunches like keys.
  p.line([[-116, -170], [100, -172]], 1.6)
  for (const [i, x] of [-96, -70, -44].entries()) {
    p.line([[x, -171], [x, -156]], 1.3)
    for (const [dx, dy] of [[-6, 4], [6, 5], [-7, 16], [6, 17], [0, 27], [0, 10]] as const) p.shape(i % 2 ? '#5a9450' : '#6fa65a', rect(x + dx - 5.4, -158 + dy, 11, 10, 1), 1.4).line([[x + dx - 5, -153 + dy], [x + dx + 5, -153 + dy]], 0.9, '#d9c07a')
  }
  p.shape('#fff3d6', rect(-26, -167, 124, 34, 2), 2.1).text('QUÝT HỒNG', 36, -155, 15.4, '#d0402a').text('LAI VUNG', 36, -141, 12.4, '#3f7a4a')
  p.line([[-14, -172], [-14, -167]], 1.3).line([[86, -172], [86, -167]], 1.3)
  // The mandarins, in a heap that grows smaller toward the top, like everybody's.
  p.shape('#8d5a34', rect(-112, -62, 118, 8, 1), 2.1)
  for (const x of [-102, -8]) p.line([[x, -54], [x + (x < -50 ? -4 : 4), 0]], 5).line([[x, -54], [x + (x < -50 ? -4 : 4), 0]], 2.4, '#a9793f')
  for (const [n, y] of [[8, 0], [7, 1], [5, 2], [3, 3]] as const) for (let i = 0; i < n; i++) {
    const [x, yy] = [-53 + (i - (n - 1) / 2) * 13.2, -69 - y * 11]
    p.shape('#f2703a', oval(x, yy, 7.2, 6.8), 1.6).fill('#ffa060', oval(x - 2.2, yy - 2.2, 2.6, 2), 0)
    if ((i + y) % 3 === 0) p.shape('#5a9450', curve([[x, yy - 6], [x + 5, yy - 12], [x + 10, yy - 9], [x + 5, yy - 5]], true, 3), 1.2)
  }
}
/** The fan never stops: this is the last charcoal of the year. */
function griller(p: Print, down: boolean): void {
  stool(p, 42, 0, '#d9694f')
  p.at(42, -30, () => {
    p.at(0, 0, () => {
      p.shape('#2c2a30', tube([[2, -6, 11], [-20, -12, 9.6], [-30, 2, 7.4], [-28, 26, 5.6]]), 2.2)
      shoe(p, -28, 30, '#c9583a', -1)
      dress(p, '#8d5a86', curve([[-12, -52], [-4, -60], [8, -58], [14, -44], [15, -2], [-12, 0], [-13, -30]], true), 4, 2.4)
      khanRan(p, -1, -57, 24)
      p.at(-1, -57, () => { side(p, { bun: true, mouth: 'smile', hair: '#59524e' }); leafHat(p, undefined) }, 0, -1, 1)
      arm(p, '#8d5a86', [0, -48], [[-16, -30], [-36, down ? -22 : -34]])
      p.at(-42, down ? -20 : -36, () => p.shape('#e2c27a', curve([[4, 0], [-4, -12], [-20, -13], [-26, -2], [-20, 9], [-5, 7]], true, 4), 1.9).lines([[[3, 0], [-22, -8]], [[3, 0], [-24, 0]], [[3, 0], [-20, 6]]], 0.9, '#8f7237'), down ? 0.3 : -0.2)
    })
  })
  // A tin with holes in it, a grid, and bananas in a coat of sticky rice.
  p.shape('#8a8f8c', [[-54, -34], [2, -34], [-4, -4], [-48, -4]], 2.1).line([[-46, -4], [-50, 0]], 3).line([[-6, -4], [-2, 0]], 3)
  for (const x of [-42, -30, -18, -8]) p.fill('#ff9a3c', oval(x, -16, 3.4, 4), 0)
  p.line([[-58, -36], [6, -36]], 3)
  for (const x of [-46, -30, -14] as const) p.shape('#e8c06a', oval(x, -41, 8.6, 5), 1.7).lines([[[x - 5, -42], [x + 5, -43]], [[x - 4, -39], [x + 5, -40]]], 1.2, '#8a4f22')
}
/** Smoke that is worth stopping for. */
export function reek({ g, time }: Live): void {
  g.fillStyle = '#fffaf0'
  for (let i = 0; i < 7; i++) {
    const t = (time * 0.3 + i / 7) % 1
    g.globalAlpha = 0.5 * Math.sin(t * Math.PI)
    g.beginPath()
    g.ellipse(Math.sin(t * 5 + i) * 9 - t * 26, -t * 92, 6 + t * 15, 4 + t * 10, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** A monkey bridge: one trunk to walk on, one cane to hold on to. It is called that because of what one looks like on it. */
function monkey(p: Print): void {
  const deck = curve([[-216, -40], [-140, -74], [0, -84], [140, -74], [216, -40]], false, 8)
  const rail = curve([[-196, -96], [-130, -132], [0, -142], [130, -132], [196, -96]], false, 8)
  p.line(rail, 6.4).line(rail, 3.6, BAMBOO)
  for (const [x, h] of [[-140, 134], [-48, 146], [48, 146], [140, 134]] as const) {
    pole(p, [x - 24, 10], [x + 16, -h], 5)
    pole(p, [x + 24, 10], [x - 16, -h], 5)
    p.line([[x - 6, -h * 0.55 - 4], [x + 6, -h * 0.55 + 4]], 3.2, '#8f6a34').line([[x - 6, -h * 0.55 + 4], [x + 6, -h * 0.55 - 4]], 3.2, '#8f6a34')
    for (const s of [-24, 24]) p.lens(x + s, 9, 30, 2, '#dff0e6', 0.9)
  }
  p.line(deck, 13).line(deck, 9.6, '#a9793f').line(deck.map(([x, y]): Pt => [x, y - 2]), 2.6, '#d3a566')
  p.lines([-170, -96, -20, 56, 120, 176].map((x): Path => [[x, -Math.abs(66 - Math.abs(x) * 0.13) - 14], [x + 2, -Math.abs(66 - Math.abs(x) * 0.13) - 6]]), 1.2, '#6b4a24')
}
/** Seven years old, two metres above the water, with Grandmother's flowers on the head. No hands. */
function child(p: Print, step: 0 | 1, looks: boolean): void {
  p.at(0, 0, () => {
    person(p, { top: '#f2c33c', legs: '#3f6f9c', step: step ? 12 : 3, short: true, shoes: C.skin, far: step ? [[20, -112], [38, -118]] : [[20, -106], [38, -104]], near: step ? [[-18, -108], [-36, -104]] : [[-18, -112], [-36, -120]] })
    // Seven years old, and most of that is head.
    p.at(1, -119, () => {
      p.at(0, 0, () => (looks ? facing(p, { bun: false, mouth: 'wow', look: 1.6 }) : side(p, { eyes: 'up', mouth: 'flat', bun: true })), step ? 0.04 : -0.04, 1.36)
      p.at(0, -55, () => potted(p, 0, 0, 74, 'rose', 5, 2.4), step ? 0.07 : -0.07)
    })
  }, 0, 0.62)
}

/** What grows where nobody has put a flower yet. */
function reeds(p: Print): void {
  const r = rng(6)
  const blade = (x: number, h: number, lean: number, w: number): Path => {
    const mid = curve([[x, 2], [x + lean * 0.3, -h * 0.6], [x + lean, -h]], false, 5)
    return [...mid.map(([a, b], i): Pt => [a - w * (1 - i / mid.length), b]), ...mid.map(([a, b], i): Pt => [a + w * (1 - i / mid.length), b]).reverse()]
  }
  const back = Array.from({ length: 12 }, (_, i) => blade(-54 + i * 10 + r() * 5, 26 + r() * 18, (r() - 0.5) * 36, 2.8))
  const front = Array.from({ length: 10 }, (_, i) => blade(-48 + i * 11 + r() * 5, 13 + r() * 14, (r() - 0.5) * 30, 2.8))
  p.fill(LEAF.full, curve([[-64, 2], [0, -6], [64, 2], [0, 5]], true, 4), 0)
  for (const b of back) p.shape('#5c9448', b, 1.3)
  for (const b of front) p.shape('#9fc55a', b, 1.4)
}

// On the canal, on our side ----------------------------------------------------------------------

/** A dog on a boat is not a passenger. */
function captain(p: Print, sees: boolean): void {
  p.shape('#c98f4e', curve([[-19, -4], [-22, -24], [-12, -34], [6, -36], [14, -28], [15, -4]], true, 4), 2.1)
  for (const x of [-13, 9]) p.shape('#c98f4e', curve([[x - 5, -14], [x + 5, -14], [x + 5, 0], [x - 4, 0]], true, 3), 1.8)
  p.line(curve([[-19, -26], [-31, -34], [-28, -46]]), 7).line(curve([[-19, -26], [-31, -34], [-28, -46]]), 4, '#c98f4e')
  p.shape('#f6e6c8', curve([[4, -34], [14, -30], [14, -14], [6, -16]], true, 4), 1.4)
  khanRan(p, 7, -38, 15)
  p.at(8, -40, () => {
    p.shape('#c98f4e', curve([[-11, 0], [-13, -14], [-4, -22], [8, -21], [13, -14], [26, -9], [25, -2], [10, 3]], true, 4), 2.1)
    p.shape('#8a5a2c', curve([[-9, -17], [-17, -12], [-15, 0], [-8, -4]], true, 4), 1.7).dot(25, -7.4, 3).dot(8, -12, 2)
    if (sees) p.shape('#e58a8a', curve([[14, 1], [22, 0], [20, 10], [15, 9]], true, 4), 1.4)
    // His cap: he found it in the bilge.
    p.shape('#fbf6e6', curve([[-10, -17], [-9, -28], [3, -31], [13, -26], [12, -18]], true, 4), 1.9).shape('#27394f', curve([[-9, -20], [2, -18], [20, -17], [18, -13], [-8, -15]], true, 4), 1.7).dot(3, -23, 2.4, '#e3b04b')
  }, sees ? -0.42 : 0)
}
/** The rower sits, the dog stands, and between them there is room for a hundred flowers and no more. */
function ark(p: Print, beat: 0 | 1, sees: boolean): void {
  p.lens(0, 6, 470, 12, '#24564f', 0.5)
  for (let row = 0; row < 2; row++) for (let i = 0; i < 8 - row; i++) dome(p, -78 + i * 28 + row * 14, -48 - (1 - row) * 17, 18.5, 14.5, (i + row) % 5 === 2 ? FLAME : MARIGOLD, i + row * 9, 1.5)
  for (let i = 0; i < 8; i++) dome(p, -84 + i * 29, -34, 18.5, 14, MARIGOLD, i + 30, 1.5)
  // She has rowed since she could stand, and looks where she wants to go.
  p.at(-152, -20, () => {
    p.shape('#2c2a30', tube([[-4, -8, 11], [18, -13, 9.4], [32, -4, 7.6]]), 2.2)
    dress(p, '#3f8f8a', curve([[-12, 0], [-14, -34], [-5, -46], [7, -45], [14, -32], [13, -1]], true, 4), 4, 2.4)
    khanRan(p, 0, -43, 18)
    p.at(1, -43, () => { side(p, { bun: true }); leafHat(p, C.red) }, 0.03, 0.94)
    arm(p, '#3f8f8a', [0, -36], beat ? [[20, -20], [36, -26]] : [[18, -18], [28, -16]])
  })
  const oar: Path = beat ? [[-126, -64], [-96, 2]] : [[-130, -50], [-118, 4]]
  p.line(oar, 6).line(oar, 3.4, BAMBOO)
  const rim = curve([[-214, -34], [-170, -25], [-60, -20], [80, -20], [170, -28], [222, -46]], false, 6)
  const hull: Path = [...rim, ...curve([[222, -46], [204, -20], [166, -2], [80, 7], [-90, 7], [-178, 0], [-206, -16], [-214, -34]], false, 5)]
  p.shape('#7a4a2a', hull, 2.5)
  p.inside(hull, () => p.fill('#5a3420', curve([[-220, -10], [-80, -2], [80, -2], [226, -28], [226, 14], [-220, 14]], true, 5), 0).lines([curve([[-206, -22], [-60, -9], [80, -9], [204, -30]])], 1.3, '#b8824c'))
  p.line(rim, 5.4).line(rim, 2.6, '#c79a5a')
  p.at(188, -31, () => captain(p, sees), -0.12)
  p.lens(-104, 6, 50, 2.6, '#f4fbee', 0.9).lens(20, 12, 120, 2.4, '#f4fbee', 0.6).lens(210, 2, 40, 2.4, '#f4fbee', 0.9)
}

/** The tub is for the washing. The paddles are for the feet. */
function tub(p: Print, beat: 0 | 1): void {
  p.lens(0, 5, 190, 9, '#24564f', 0.5)
  const kid = (x: number, shirt: string, look: 1 | -1, hair: boolean): void => p.at(x, -20, () => {
    dress(p, shirt, curve([[-12, 2], [-13, -20], [-5, -30], [6, -30], [13, -20], [12, 2]], true, 4), 3, 2.1)
    p.at(0, -28, () => side(p, { mouth: hair ? 'wow' : 'smile', bun: hair }), 0, 0.88 * look, 0.88)
    arm(p, shirt, [0, -24], beat ? [[look * 18, -16], [look * 34, -6]] : [[look * 20, -20], [look * 36, -20]], true)
    p.at(look * (beat ? 40 : 42), beat ? 2 : -17, () => p.shape(hair ? '#4fa0c0' : '#e0573a', oval(0, 0, 6.4, 14), 1.8).line(curve([[-4, -2], [0, -7], [4, -2]]), 1.6, C.white), look * (beat ? 0.9 : 0.4))
  }) as unknown as void
  kid(-22, '#e86f8c', -1, true)
  kid(24, '#5fa3c4', 1, false)
  const rim = oval(0, -20, 62, 9)
  const bowl = curve([[-62, -20], [-54, -2], [-38, 8], [38, 8], [54, -2], [62, -20], [30, -12], [-30, -12]], true, 5)
  p.shape('#c3ccc9', bowl, 2.3)
  p.inside(bowl, () => p.fill('#8f9c9c', [[20, -20], [70, -20], [70, 10], [26, 10]], 0).fill('#eef3ee', [[-46, -20], [-34, -20], [-28, 10], [-40, 10]], 0))
  p.line(rim.filter(([, y]) => y > -20.4), 2.2)
  p.lens(-58, 8, 60, 2.6, '#f4fbee', 0.9).lens(62, 9, 50, 2.4, '#f4fbee', 0.9)
}

/** Lục bình: it floats down every river of the delta and has never been in a hurry. */
export function hyacinth(p: Print): void {
  const leaf = (x: number, y: number, r: number, lean: number, flat: number, k = 1): Pt[] => curve([[0, 0.86], [-0.74, 0.5], [-1, -0.1], [-0.6, -0.8], [0, -1], [0.6, -0.8], [1, -0.1], [0.74, 0.5]].map(([a, b]): Pt => {
    const [u, v] = [a! * r * k, b! * r * k * flat]
    return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)]
  }), true, 3)
  p.faint(0.5, () => p.fill('#24564f', curve([[-104, 2], [-46, -4], [30, -4], [104, 2], [30, 9], [-60, 9]], true, 6), 0))
  for (const [x, y, r, lean] of [[-84, -17, 11, -0.3], [-50, -22, 12, 0.24], [-14, -20, 12, -0.22], [38, -23, 13, 0.26], [66, -17, 10, -0.2], [90, -14, 9.5, 0.34]] as const) {
    p.line([[x - lean * 14, -2], [x, y + r * 0.6]], 6.4).line([[x - lean * 14, -2], [x, y + r * 0.6]], 3.6, '#b5cf72')
    p.shape('#4f9048', leaf(x, y, r, lean, 1), 1.7).fill('#93bf58', leaf(x - 1.6, y - 1.6, r, lean, 1, 0.6), 0)
  }
  for (const [x, h] of [[-66, 42], [12, 56], [74, 40]] as const) {
    p.line([[x, -4], [x + 1, -h * 0.6]], 4).line([[x, -4], [x + 1, -h * 0.6]], 2, '#8fb558')
    const buds: Pt[] = [[-0.13, 0.56], [0.14, 0.6], [-0.02, 0.68], [-0.14, 0.76], [0.13, 0.8], [0, 0.88], [-0.06, 0.98]]
    const f = (q: number): Pt[] => bunch(buds.map(([a, b]) => oval(x + a * h, -b * h, h * q, h * q * 0.9)))
    p.fill('#4d3a70', f(0.165), 0).fill('#a98ad6', f(0.128), 0).fill('#d9c8f0', f(0.062), 0)
  }
  for (const [x, y, r, lean] of [[-90, 1, 14, 0.1], [90, 1, 15, -0.12], [-60, -3, 17, -0.08], [60, -3, 17, 0.1], [-28, 0, 18, 0.06], [28, -1, 19, -0.06], [0, 3, 17, 0.03]] as const)
    p.shape('#3f7f45', leaf(x, y, r, lean, 0.42), 1.7).fill('#7fb052', leaf(x - 1.5, y - 1.2, r, lean, 0.42, 0.62), 0)
}

/** Lotus: the flower on every postcard of Đồng Tháp. One of its leaves is being used as an umbrella. */
function lotus(p: Print): void {
  const pad = (x: number, y: number, r: number, cut: number, colour: string, lit: string): void => {
    const rim = oval(x, y, r, r * 0.34, cut + 0.1, cut + Math.PI * 2 - 0.1)
    p.fill('#24564f', rim.map(([a, b]): Pt => [a + 2, b + 3]), 0).shape(colour, rim, 2).fill(lit, oval(x - r * 0.24, y - r * 0.07, r * 0.5, r * 0.15), 0)
    p.lines([0.4, 1.3, 2.2, 3.1, 4, 4.9].map((a): Path => [[x, y], [x + Math.cos(cut + a) * r * 0.84, y + Math.sin(cut + a) * r * 0.28]]), 0.9, '#2f6a45')
  }
  const flower = (x: number, y: number, h: number): void => {
    p.line(curve([[x + 4, 0], [x + 1, y * 0.5], [x, y]]), 5.4).line(curve([[x + 4, 0], [x + 1, y * 0.5], [x, y]]), 2.8, '#7fa84e')
    const petal = (a: number, long: number, wide: number, colour: string): void => p.at(x, y, () => p.shape(colour, curve([[0, 2], [-wide, -long * 0.45], [0, -long], [wide, -long * 0.45]], true, 5), 1.7), a) as unknown as void
    for (const a of [-1.15, 1.15]) petal(a, h * 0.86, h * 0.22, '#d9639a')
    for (const a of [-0.7, 0.7]) petal(a, h, h * 0.25, '#ee8fb8')
    for (const a of [-0.3, 0.3]) petal(a, h * 1.06, h * 0.26, '#f7b3cf')
    petal(0, h, h * 0.28, '#fbd0e0')
  }
  pad(-78, -4, 44, 0.6, '#4c9152', '#86bb62')
  pad(70, -2, 50, 2.6, '#4c9152', '#86bb62')
  flower(-22, -46, 27)
  flower(40, -30, 17)
  pad(-6, 2, 38, 4.6, '#5a9f58', '#98c86c')
  // Rain is not the only thing one can sit under.
  const stem = curve([[104, 0], [100, -28], [98, -50]])
  p.line(stem, 5.4).line(stem, 2.8, '#7fa84e').shape('#5a9f58', curve([[66, -46], [80, -58], [98, -61], [118, -57], [132, -45], [116, -49], [98, -46], [82, -49]], true, 4), 2).lines([[[98, -60], [98, -47]], [[98, -60], [82, -50]], [[98, -60], [116, -50]]], 0.9, '#2f6a45')
  p.shape('#8fbf4c', curve([[74, -10], [72, -20], [80, -26], [92, -25], [97, -16], [94, -8]], true, 4), 1.9).shape('#8fbf4c', oval(78, -28, 4), 1.5).shape('#8fbf4c', oval(90, -28, 4), 1.5).dot(78, -28.6, 1.7).dot(90, -28.6, 1.7).line(curve([[77, -18], [84, -15], [92, -18]]), 1.4)
}

/** Whoever has stopped looking sees it: a snakehead as long as an arm, out of the water and in again. */
function fish({ g, time }: Live): void {
  const t = (time * 0.32) % 1
  if (t < 0.24) {
    const q = t / 0.24
    g.save()
    g.beginPath()
    g.rect(-120, -140, 260, 141)
    g.clip()
    g.translate(-44 + q * 92, 14 - Math.sin(q * Math.PI) * 74)
    g.rotate(-0.95 + q * 1.95)
    g.beginPath()
    g.moveTo(-28, 0)
    g.bezierCurveTo(-12, -13, 14, -11, 27, -1)
    g.bezierCurveTo(14, 9, -12, 10, -28, 0)
    g.lineTo(-41, -10)
    g.lineTo(-37, 1)
    g.lineTo(-41, 10)
    g.closePath()
    g.fillStyle = '#6f7f4a'
    g.fill()
    g.lineWidth = 2.2
    g.strokeStyle = C.black
    g.stroke()
    g.fillStyle = C.black
    g.beginPath()
    g.arc(18, -2, 1.9, 0, 7)
    g.fill()
    g.restore()
  }
  g.strokeStyle = '#f4fbee'
  g.lineWidth = 2
  for (const [x, from] of [[-44, 0], [48, 0.22]] as const) for (const late of [0, 0.09]) {
    const q = (t - from - late) / 0.42
    if (q < 0 || q > 1) continue
    g.globalAlpha = 0.9 * (1 - q)
    g.beginPath()
    g.ellipse(x, 2, 8 + q * 46, 2 + q * 9, 0, 0, 7)
    g.stroke()
  }
  g.globalAlpha = 1
}

const nipaFoot: Cut = { w: 190, h: 112, draw: (p) => nipa(p, 0, 104, '#3f7f45', '#79ab4d', 3, 1.7) }

// ------------------------------------------------------------------------------------------------

/** Those between the beds have to be as large as the beds are there, on a small page and on a large one. */
const SIZED: { look: Look; depth: number; big: number }[] = []
const real = (depth: number, look: Look = {}, big = 1): Look => {
  const own: Look = { up: lift(depth), size: depth * 1.21 * big, ...look }
  SIZED.push({ look: own, depth, big })
  return own
}
/** A lane between two beds, counted from the first. */
const lane = (n: number): number => (n + 0.5) * STEP

const BRIDGE: Look = { across: 0.17, up: lift(0.03) - 0.02 }

const land: Land = {
  light: {
    sky: [[0, '#1d6aa8'], [0.26, '#3f92c6'], [0.55, '#85c3da'], [0.78, '#cfe5d8'], [1, HAZE]],
    haze: HAZE,
    tint: '#ffffff',
    dark: 0,
  },
  cuts: {
    fat: cumulus(620, 176, [[-70, -112, 58, 1], [22, -98, 50], [-150, -76, 46], [104, -70, 48], [-24, -58, 66], [-112, -40, 58], [66, -36, 62], [-206, -32, 40], [168, -32, 44],
      [-160, -4, 56], [-60, 0, 70], [40, 0, 70], [126, 0, 58], [-240, 0, 36], [212, 0, 40], [262, 4, 24], [-280, 4, 20]]),
    slim: cumulus(520, 100, [[60, -46, 40, -1], [-20, -42, 38], [126, -30, 34], [-90, -30, 38], [18, -18, 48], [-150, -12, 34], [94, -8, 44], [-60, -4, 46], [176, -4, 32], [-200, 0, 26], [226, 2, 18]]),
    grove: grove(3),
    bridge: { w: 1180, h: 312, under: 10, draw: mythuan },
    church: { w: 260, h: 182, draw: church },
    kilns: { w: 320, h: 134, draw: kilns },
    gold: end('gold', 3),
    rose: end('rose', 11),
    crimson: end('crimson', 19),
    flame: end('flame', 27),
    waterer,
    harvest,
    carriers,
    truck: { w: 470, h: 270, draw: truck },
    loaders: { w: 330, h: 208, draw: (p) => loaders(p, false) },
    loadersB: { w: 330, h: 208, draw: (p) => loaders(p, true) },
    sleeper: { w: 390, h: 70, draw: sleeper },
    stall: { w: 296, h: 234, draw: stall },
    griller: { w: 170, h: 146, draw: (p) => griller(p, false) },
    grillerB: { w: 170, h: 146, draw: (p) => griller(p, true) },
    monkey: { w: 450, h: 156, under: 14, draw: monkey },
    child: { w: 100, h: 158, draw: (p) => child(p, 0, false) },
    childB: { w: 100, h: 158, draw: (p) => child(p, 1, false) },
    childC: { w: 100, h: 158, draw: (p) => child(p, 0, true) },
    reeds: { w: 134, h: 50, draw: reeds },
    ark: { w: 480, h: 122, under: 18, draw: (p) => ark(p, 0, false) },
    arkB: { w: 480, h: 122, under: 18, draw: (p) => ark(p, 1, false) },
    arkC: { w: 480, h: 122, under: 18, draw: (p) => ark(p, 0, true) },
    tub: { w: 210, h: 96, under: 14, draw: (p) => tub(p, 0) },
    tubB: { w: 210, h: 96, under: 14, draw: (p) => tub(p, 1) },
    hyacinth: { w: 226, h: 66, under: 14, draw: hyacinth },
    lotus: { w: 270, h: 86, under: 18, draw: lotus },
    nipaFoot,
  },
  plain: { wash: [[0, '#cfd8a8'], [1, '#8fb458']], marks: 'none', ink: '#6fa583', paint: beds },
  bank: { deep: 28, wash: [[0, '#8fb458'], [1, '#6a8f45']], marks: 'grass', ink: '#4a7a3a', shine: '#c9d96c' },
  near: { wash: [[0, '#b9dcd6'], [0.36, '#7fb9b4'], [1, '#2f7f86']], marks: 'lens', ink: '#6aa9a8', shine: '#d9efe4', mirror: 0.4, level: true },
  road: { tar: '#a8a294', edge: '#7f7a6c', line: '#fbf3dc' },
  lay({ put, live }) {
    SIZED.length = 0
    live(31, 0.001, ({ g }) => {
      const wide = g.canvas.width / 100 / g.getTransform().a
      const k = wide / (wide > 7 ? 12.5 : 8.2)
      for (const s of SIZED) s.look.size = k * s.depth * s.big
    })
    put('fat', 31, 0.006, { dx: -4.6, up: 1.5, moves: 'drift', pace: 0.5 })
    put('fat', 31, 0.008, { dx: 6.4, up: 1.9, flip: true, size: 0.9, moves: 'drift', pace: 0.5 })
    put('slim', 31, 0.005, { dx: 0.3, up: 1.05, size: 0.8, moves: 'drift', pace: 0.6 })
    put('slim', 31, 0.004, { dx: -8, up: 0.95, flip: true, size: 0.8 })
    put('bridge', 31, 0.03, BRIDGE)
    live(31, 0.0301, traffic, BRIDGE)
    for (const [dx, flip] of [[-8.9, false], [-0.1, true], [8.7, false]] as const) put('grove', 31, 0.036, { dx, flip, up: lift(0.036) - 0.03 })
    put('church', 31, 0.0365, { dx: -5.3, up: lift(0.036) - 0.03 })
    put('kilns', 31, 0.0365, { dx: 6.2, up: lift(0.036) - 0.03 })
    live(31, 0.0366, smoke, { dx: 6.2, up: lift(0.036) - 0.03 })

    // The beds end at the road, one after another.
    for (const depth of ROWS) {
      const reach = Math.ceil(7.6 / depth / STEP)
      for (let n = -reach; n <= 18 + reach; n++) put(ORDER[((n % 5) + 5) % 5]!, n * STEP, depth, real(depth))
    }
    for (const [n, depth, flip] of [[3, 0.44, false], [11, 0.36, true], [15, 0.5, false]] as const) {
      put('waterer', lane(n), depth, real(depth, { flip, moves: 'float', pace: 0.5 }, 1.12))
      live(lane(n), depth + 0.0001, spray, real(depth, { flip }, 1.12))
    }
    put('harvest', lane(6), 0.6, real(0.6, { moves: 'float', pace: 0.6 }, 1.1))
    put('harvest', lane(8), 0.34, real(0.34, { flip: true, moves: 'float', pace: 0.6 }, 1.2))
    put('harvest', lane(13), 0.66, real(0.66, { flip: true, moves: 'float', pace: 0.6 }, 1.1))
    put('harvest', lane(1), 0.4, real(0.4, { moves: 'float', pace: 0.6 }, 1.2))

    // Along the road.
    put('loaders', 17.1, 0.94, { when: [-99, -1.2] })
    put('loadersB', 17.1, 0.94, { when: [-1.2, 99] })
    put('truck', 19.9, 0.935)
    put('sleeper', 24, 0.93)
    put('stall', 37.7, 0.92)
    put('griller', 38.6, 0.93, { turns: ['grillerB'], every: 0.28 })
    live(38.3, 0.931, reek, { up: 0.44 })
    put('carriers', 44.5, 0.93, { rides: 0.1 })
    put('monkey', 48.6, 0.9)
    put('child', 48.4, 0.901, { up: 0.86, rides: 0.14, turns: ['childB'], every: 0.36, when: [-99, 0.6] })
    put('childC', 48.4, 0.901, { up: 0.86, rides: 0.14, when: [0.6, 99] })
    for (const [at, flip] of [[2, false], [15.4, true], [27.6, false], [30.6, true], [32.6, false], [41.2, true], [52, true], [55.6, false], [59, true]] as const)
      put('reeds', at, 0.93, { flip, moves: 'sway' })

    // And down on the canal.
    put('ark', 21, 1.83, { rides: 0.42, moves: 'float', pace: 0.7, turns: ['arkB'], every: 0.9, mirror: 0.25, when: [-99, -1] })
    put('arkC', 21, 1.83, { rides: 0.42, moves: 'float', pace: 0.7, mirror: 0.25, when: [-1, 99] })
    put('tub', 41, 1.72, { rides: 0.24, moves: 'float', turns: ['tubB'], every: 0.42, mirror: 0.25 })
    for (const [cut, at, depth, flip] of [
      ['lotus', 4.4, 1.62, false], ['hyacinth', 29.6, 1.55, true], ['lotus', 34.4, 1.68, true], ['hyacinth', 48.6, 1.58, false], ['lotus', 54, 1.66, false],
      ['hyacinth', 18, 2.5, false], ['lotus', 27, 2.4, false], ['hyacinth', 38, 2.6, true], ['lotus', 47, 2.5, true], ['hyacinth', 58, 2.4, false],
    ] as const) put(cut, at, depth, { flip, ...(cut === 'hyacinth' && { moves: 'float', rides: 0.1, pace: 0.6 }), mirror: 0.2 })
    live(51.4, 1.75, fish)
    live(31.8, 1.8, fish)
    for (const [at, flip] of [[1.4, false], [13.2, true], [36.4, false], [45.4, true], [57.4, false]] as const) put('nipaFoot', at, 2, { foot: true, flip, moves: 'sway' })
  },
}

export { land }
