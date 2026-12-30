import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { MIST } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Field, Lamp, Land, Live, Look } from './land.ts'
import { arm, bunch, dress, facing, leafHat, person, pole, shoe, side, stool, tube } from './mai.ts'
import { babaMarks, coco, hyacinth, khanRan, nipa, potted, reek, speck } from './mekong.ts'

/** Cái Răng, six in the morning: a market where the shops have eyes, and whatever hangs on the pole is what the boat sells. */

const HAZE = '#ffdfa8'
const VIOLET = '#8c6688'
const [WOOD, RED, TEAL, CREAM] = ['#96582f', '#c93a2b', '#2f7f86', '#fff3d6']
const BAMBOO = '#d3b06a'
/** Towards the morning: 0 is close by, 1 is gone. */
const far = (colour: string, t: number): string => blend(blend(colour, VIOLET, t * 0.6), HAZE, t * 0.62)

// What is sold ------------------------------------------------------------------------------------

type Goods = 'pineapple' | 'melon' | 'pumpkin' | 'cabbage' | 'potato' | 'coconut' | 'flowers' | 'leaf'

/** One of them, its middle at (x, y), about `s` centimetres large. */
function goods(p: Print, what: Goods, x: number, y: number, s: number, { t = 0, line = 1.6, seed = 1 }: { t?: number; line?: number; seed?: number } = {}): void {
  const ink = far(C.black, t)
  const c = (colour: string): string => (t ? far(colour, t) : colour)
  const drawn = (colour: string, shape: Path): void => { p.fill(c(colour), shape, 0); if (line) p.line(shape, line, ink, true) }
  if (what === 'pineapple') {
    const crown = bunch([-0.75, -0.4, 0, 0.4, 0.75].map((a): Path => {
      const [cx, cy] = [x + a * s * 0.16, y - s * 0.3]
      const [tx, ty] = [x + Math.sin(a) * s * 0.46, y - s * 0.34 - Math.cos(a) * s * 0.42]
      return [[cx - s * 0.075, cy], [(cx + tx) / 2 - s * 0.06, (cy + ty) / 2], [tx, ty], [(cx + tx) / 2 + s * 0.06, (cy + ty) / 2], [cx + s * 0.075, cy]]
    }))
    if (line) p.line(crown, line * 1.7, ink, true)
    p.fill(c('#5c9a4c'), crown, 0)
    const body = oval(x, y, s * 0.29, s * 0.38)
    p.fill(c('#b4631d'), body, 0)
    p.inside(body, () => {
      p.fill(c('#eea231'), oval(x - s * 0.05, y - s * 0.04, s * 0.27, s * 0.36), 0)
      const net: Pt[][] = [-2, -1, 0, 1, 2].flatMap((i): Pt[][] => [[[x + i * s * 0.16 - s * 0.3, y - s * 0.4], [x + i * s * 0.16 + s * 0.3, y + s * 0.4]], [[x + i * s * 0.16 + s * 0.3, y - s * 0.4], [x + i * s * 0.16 - s * 0.3, y + s * 0.4]]])
      p.lines(net, Math.max(0.7, s * 0.028), c('#a9571a'))
    })
    if (line) p.line(body, line, ink, true)
  } else if (what === 'melon') {
    const [rx, ry] = [s * 0.46, s * 0.38]
    const skin = oval(x, y, rx, ry)
    p.fill(c('#2c5c39'), skin, 0)
    p.inside(skin, () => {
      p.fill(c('#4c8b4c'), oval(x - s * 0.05, y - s * 0.06, rx * 0.94, ry * 0.9), 0)
      p.lines([-0.6, -0.2, 0.2, 0.6].map((a) => curve([[x + a * rx * 0.5, y - ry], [x + a * rx * 1.24, y], [x + a * rx * 0.5, y + ry]], false, 4)), s * 0.075, c('#2f653c'))
      p.fill(c('#9cc672'), oval(x - rx * 0.42, y - ry * 0.52, s * 0.09, s * 0.05), 0)
    })
    if (line) p.line(skin, line, ink, true)
  } else if (what === 'pumpkin') {
    const [rx, ry] = [s * 0.48, s * 0.34]
    const skin = curve([[x - rx, y], [x - rx * 0.8, y - ry * 0.8], [x - rx * 0.3, y - ry], [x, y - ry * 0.84], [x + rx * 0.3, y - ry], [x + rx * 0.8, y - ry * 0.8], [x + rx, y], [x + rx * 0.72, y + ry * 0.9], [x, y + ry], [x - rx * 0.72, y + ry * 0.9]], true, 4)
    p.fill(c('#b7551c'), skin, 0)
    p.inside(skin, () => {
      p.fill(c('#ee8a2c'), oval(x - s * 0.06, y - s * 0.06, rx * 0.95, ry * 0.92), 0)
      p.lines([-0.62, -0.22, 0.22, 0.62].map((a) => curve([[x + a * rx * 0.4, y - ry], [x + a * rx * 1.3, y], [x + a * rx * 0.5, y + ry]], false, 4)), s * 0.03, c('#b2561f'))
    })
    p.line([[x, y - ry * 0.8], [x + s * 0.05, y - ry * 1.3]], s * 0.1, c('#6d7a3a'))
    if (line) p.line(skin, line, ink, true)
  } else if (what === 'cabbage') {
    drawn('#9cc06a', oval(x, y, s * 0.42, s * 0.36))
    p.lines([curve([[x - s * 0.36, y + s * 0.08], [x - s * 0.1, y - s * 0.2], [x + s * 0.16, y - s * 0.32]]), curve([[x - s * 0.1, y + s * 0.34], [x + s * 0.1, y], [x + s * 0.34, y - s * 0.12]])], s * 0.04, c('#e3efb4'))
  } else if (what === 'potato') {
    for (const [a, b, q] of [[-0.24, 0.04, -0.5], [0.22, 0.08, 0.5], [0, 0.18, 0.05], [-0.08, -0.16, 0.2]] as const) p.at(x + a * s, y + b * s, () => drawn('#b25a62', oval(0, 0, s * 0.15, s * 0.29)), q)
  } else if (what === 'coconut') {
    for (const [a, b] of [[-0.22, 0.06], [0.24, 0.02], [0.02, 0.26], [0, -0.14]] as const) drawn('#7fa84e', oval(x + a * s, y + b * s, s * 0.24, s * 0.25))
  } else if (what === 'flowers') potted(p, x, y + s * 0.44, s, seed % 3 === 2 ? 'crimson' : 'gold', seed, line)
  else {
    // A frond on the pole: the boat itself is for sale.
    const rib = curve([[x, y - s * 0.5], [x + s * 0.16, y], [x + s * 0.02, y + s * 0.6]], false, 9)
    const blades = bunch(rib.slice(1).flatMap(([a, b], i): Path[] => [-1, 1].map((d) => [[a, b - s * 0.05], [a + d * s * 0.34 * Math.sin((i + 1.6) / 3.4), b + s * 0.2], [a, b + s * 0.05]])))
    if (line) p.line(blades, line * 1.6, ink, true)
    p.fill(c('#8fae52'), blades, 0).line(rib, s * 0.04, c('#d9d08a'))
  }
}

/** Heaped up on deck: rows from the back to the front, `n` in the lowest. */
function heap(p: Print, what: Goods, x: number, y: number, n: number, rows: number, s: number, look: { t?: number; line?: number } = {}): void {
  const [dx, dy] = what === 'pineapple' ? [0.56, 0.5] : what === 'flowers' ? [0.8, 0.52] : [0.84, 0.54]
  for (let row = rows - 1; row >= 0; row--) {
    const many = n - row
    for (let i = 0; i < many; i++) goods(p, what, x + (i - (many - 1) / 2) * s * dx + (speck(i * 3 + row * 17) - 0.5) * s * 0.1, y - s * 0.3 - row * s * dy + (speck(i + row * 29) - 0.5) * s * 0.08, s, { ...look, seed: i + row * 5 })
  }
}

/** Cây bẹo: a pole at the bow, and on it what there is to buy. */
function beo(p: Print, [x, y]: Pt, [tx, ty]: Pt, hung: readonly (readonly [what: Goods, down: number, size: number, side: 1 | -1])[], { t = 0, line = 1.6, width = 5 }: { t?: number; line?: number; width?: number } = {}): void {
  const ink = far(C.black, t)
  const stick = curve([[x, y], [(x + tx) / 2 + (tx - x) * 0.1, (y + ty) / 2], [tx, ty]], false, 6)
  if (line) p.line(stick, width + line * 1.5, ink)
  p.line(stick, width, t ? far(BAMBOO, t) : BAMBOO)
  const long = ty - y
  p.lines([0.16, 0.33, 0.5, 0.66, 0.82].map((q): Pt[] => { const [a, b] = [x + (tx - x) * (q + 0.02), y + long * q]; return [[a - width * 0.5, b], [a + width * 0.5, b]] }), Math.max(1, line * 0.8), far('#8a6a34', t))
  for (const [what, down, size, way] of hung) {
    const q = 1 - down / Math.abs(long)
    const [a, b] = [x + (tx - x) * (q + 0.02), y + long * q]
    p.line([[a, b - size * 0.42], [a + way * size * 0.42, b - size * 0.16]], Math.max(1, line * 0.8), ink)
    goods(p, what, a + way * size * 0.42, b + size * 0.2, size, { t, line, seed: Math.round(down) })
  }
}

// The boats ---------------------------------------------------------------------------------------

/** Wide open, as in all the south as far as Rạch Giá: white, on red. The pupils of the large one are alive. */
function eye(p: Print, x: number, y: number, rx: number, ry: number, line: number, ink: string, white: string, look?: Pt): void {
  p.shape('#ffc94a', oval(x, y, rx + 3.2, ry + 3.2), line * 0.7).fill(white, oval(x, y, rx, ry), 0).line(oval(x, y, rx, ry), line, ink, true)
  if (look) p.fill(ink, oval(x + look[0], y + look[1], ry * 0.56, ry * 0.6), 0).fill(white, oval(x + look[0] - ry * 0.18, y + look[1] - ry * 0.22, ry * 0.16), 0)
}

interface Trade {
  w: number
  /** How far away in the morning. */
  t: number
  hull: string
  paint: string
  cabin: string
  roof: string
  load: Goods
  hung: readonly (readonly [Goods, number, number, 1 | -1])[]
  tall: number
  more?: (p: Print) => void
  lit?: boolean
}
/** A trading boat seen from the side, its bow to the right. */
function ghe(p: Print, { w, t, hull, paint, cabin, roof, load, hung, tall, more, lit }: Trade): void {
  const c = (colour: string): string => far(colour, t)
  const ink = c(C.black)
  const line = 2.1 - t * 0.9
  const rim = curve([[-w * 0.5, -46], [-w * 0.32, -37], [w * 0.1, -37], [w * 0.34, -50], [w * 0.5, -78]], false, 6)
  const body: Path = [...rim, ...curve([[w * 0.5, -78], [w * 0.47, -36], [w * 0.385, -1], [0, 5], [-w * 0.42, 2], [-w * 0.485, -20], [-w * 0.5, -46]], false, 5)]
  for (const [x, y, l, s] of [[-w * 0.1, 11, w * 0.86, 0.5], [w * 0.06, 21, w * 0.6, 0.34], [-w * 0.16, 31, w * 0.36, 0.22]] as const) p.lens(x, y, l, 5, c('#5e3438'), s)
  beo(p, [w * 0.25, -42], [w * 0.29, -tall], hung, { t, line: line * 0.8, width: 4.2 })
  // The house, and what is in front of it.
  heap(p, load, w * 0.06, -36, load === 'pineapple' ? 7 : 5, 3, load === 'pineapple' ? 30 : 33, { t, line: line * 0.72 })
  const [a, b] = [-w * 0.45, -w * 0.13]
  p.fill(c(cabin), rect(a, -92, b - a, 58, 1), 0).line(rect(a, -92, b - a, 58, 1), line, ink, true)
  p.lines(Array.from({ length: 5 }, (_, i): Pt[] => [[a, -84 + i * 10], [b, -84 + i * 10]]), 0.8, c(blend(cabin, C.black, 0.3)))
  for (const x of [a + 14, b - 32]) p.fill(lit ? '#ffd98a' : c('#5a3a44'), rect(x, -80, 18, 19, 1), 0).line(rect(x, -80, 18, 19, 1), line * 0.8, ink, true)
  const top = curve([[a - 9, -88], [(a + b) / 2, -112], [b + 12, -88]], false, 8)
  p.fill(c(roof), [...top, [b + 12, -83], [a - 9, -83]], 0).line([...top, [b + 12, -83], [a - 9, -83]], line, ink, true)
  more?.(p)
  p.fill(c(hull), body, 0)
  p.inside(body, () => {
    p.fill(c(blend(hull, C.black, 0.34)), [[-w * 0.52, -13], [w * 0.5, -13], [w * 0.5, 10], [-w * 0.52, 10]], 0)
    p.lines([curve([[-w * 0.5, -31], [0, -24], [w * 0.3, -30], [w * 0.5, -54]]), curve([[-w * 0.5, -20], [0, -14], [w * 0.34, -18], [w * 0.5, -36]])], 0.9, c(blend(hull, C.black, 0.4)))
    const bow = (dx: number): Path => [...curve([[w * 0.2 + dx, -80], [w * 0.245 + dx, -36], [w * 0.33 + dx, 10]], false, 5), [w * 0.6, 10], [w * 0.6, -90]]
    p.fill(c(CREAM), bow(-9), 0).fill(c(paint), bow(-5), 0).fill(c(RED), bow(4), 0)
  })
  eye(p, w * 0.375, -35, w * 0.047, w * 0.036, line * 0.8, ink, c('#fffaf0'), [w * 0.008, 0])
  p.line(body, line, ink, true).line(rim, line + 2.6, ink).line(rim, line + 0.4, c(paint))
}

/** Cần Thơ, in the haze: here the towers stand with their legs apart. */
function cantho(p: Print): void {
  const [near, faint] = [blend('#94668f', HAZE, 0.16), blend('#94668f', HAZE, 0.42)]
  const deck = (x: number): number => -46 + (x / 400) ** 2 * 30
  for (const at of [-150, 150]) {
    p.lines(Array.from({ length: 13 }, (_, i) => i + 1).flatMap((i): Pt[][] => [-1, 1].map((s) => [[at, -196 + i * 4.6], [at + s * i * 11, deck(at + s * i * 11)]])), 0.8, faint)
    for (const s of [-1, 1]) p.wash([[0, near], [0.7, near], [1, blend(near, HAZE, 0.6)]], [[at - 2.6, -206], [at + 2.6, -206], [at + 3, -136], [at + s * 14 + 3, -44], [at + s * 9 + 3, 0], [at + s * 9 - 3, 0], [at + s * 14 - 3, -44], [at - 3, -136]], undefined, undefined, 0)
  }
  const line = Array.from({ length: 33 }, (_, i): Pt => [-400 + i * 25, deck(-400 + i * 25)])
  p.fill(near, [...line, ...line.map(([x, y]): Pt => [x, y + 5]).reverse()], 0)
  for (const x of [-372, -330, -286, -242, 242, 286, 330, 372]) p.wash([[0, near], [1, blend(near, HAZE, 0.75)]], rect(x - 3, deck(x) + 4, 6, -deck(x) - 4, 0), undefined, undefined, 0)
}

/** The other bank: palms, roofs, and more boats than you can count. */
function shore(p: Print): void {
  const r = rng(12)
  const [back, front] = [blend('#a5789a', HAZE, 0.42), blend('#94687f', HAZE, 0.2)]
  for (const [colour, high, step] of [[back, 38, 30], [front, 25, 23]] as const) {
    const tufts = Array.from({ length: Math.ceil(980 / step) }, (_, i): Path => oval(-480 + i * step + r() * 12, -high * (0.42 + r() * 0.3), step * (0.62 + r() * 0.3), high * (0.4 + r() * 0.22)))
    p.fill(colour, bunch([...tufts, [[-490, 4], [-490, -high * 0.5], [490, -high * 0.5], [490, 4]]]), 0)
  }
  for (const [x, h, lean] of [[-420, 96, 14], [-392, 78, -8], [-238, 88, -14], [-96, 72, 10], [-76, 92, 12], [92, 84, -12], [212, 98, 10], [236, 74, 12], [372, 90, -12], [448, 78, 8]] as const) coco(p, x, h, lean, blend('#8a5f80', HAZE, 0.24), blend('#b98a94', HAZE, 0.3), h)
  for (const [x, w, h, c] of [[-340, 44, 22, '#c98a80'], [-292, 32, 18, '#b59aa0'], [-164, 40, 20, '#cf9a7a'], [-20, 46, 22, '#b88a98'], [30, 32, 18, '#d8a184'], [152, 40, 20, '#c08a90'], [300, 46, 23, '#cf957c']] as const) {
    p.fill(blend(c, HAZE, 0.25), rect(x - w / 2, -h, w, h, 0), 0).fill(blend('#7a4f70', HAZE, 0.15), [[x - w * 0.6, -h + 2], [x - w * 0.42, -h - 9], [x + w * 0.42, -h - 9], [x + w * 0.6, -h + 2]], 0)
    p.fill('#fff0b8', rect(x - w * 0.18, -h + 7, 6, 7, 0), 0)
  }
}

/** Boats far out, only as many colours as the morning has given them. */
function fleet(p: Print): void {
  const r = rng(31)
  for (const [x, k, way] of [[-316, 0.8, 1], [-236, 0.62, -1], [-150, 0.94, 1], [-64, 0.66, 1], [14, 0.84, -1], [108, 0.7, 1], [190, 1, -1], [282, 0.74, 1], [340, 0.6, -1]] as const) {
    const c = blend(['#8a4a50', '#7b4f74', '#94604a'][Math.floor(r() * 3)]!, HAZE, 0.3 - k * 0.1)
    p.at(x, (k - 0.6) * 26, () => {
      p.lens(0, 5, 92, 3, c, 0.4)
      p.line([[20, -14], [23, -74 - r() * 22]], 2, c)
      for (let i = 0; i < 4; i++) p.fill(blend(['#e2873a', '#6f8f4e', '#f0b040', '#c8505a'][i]!, HAZE, 0.22), oval(24 + (i % 2 ? 4 : -4), -76 + i * 9, 4.4), 0)
      p.fill(blend(['#e9a63c', '#6f9a58', '#d9703a'][Math.floor(r() * 3)]!, HAZE, 0.22), curve([[-8, -10], [0, -26], [12, -28], [22, -12]], true, 4), 0)
      p.fill(blend(c, C.black, 0.1), [[-38, -10], [-36, -27], [-22, -33], [-6, -27], [-5, -10]], 0).fill('#ffe6a0', rect(-28, -22, 7, 7, 0), 0)
      p.fill(c, curve([[-46, -16], [0, -10], [34, -14], [47, -27], [38, 0], [0, 3], [-42, 1]], true, 4), 0).fill('#d2503c', [[32, -15], [45, -25], [37, -1], [28, 1]], 0).dot(37, -12, 2.4, '#fff6dc')
    }, 0, way * k, k)
  }
}

/** Houses with their feet in the river. Everybody lives at the front here. */
function stilts(p: Print): void {
  const c = (colour: string): string => far(colour, 0.24)
  const ink = far(C.black, 0.3)
  const box = (colour: string, shape: Path, line = 1.7): void => void p.fill(c(colour), shape, 0).line(shape, line, ink, true)
  coco(p, -128, 216, -26, c('#4b5f4a'), c('#7d9458'), 4)
  coco(p, 108, 196, 24, c('#4b5f4a'), c('#7d9458'), 9)
  coco(p, -20, 178, 12, c('#54664c'), c('#86985a'), 14)
  // Posts, and what they carry.
  for (let i = 0; i < 13; i++) p.line([[-170 + i * 27, -44], [-172 + i * 27, 6 + (i % 3) * 2]], i % 3 ? 3 : 4.4, ink)
  p.lines([[[-166, -36], [-118, 4]], [[-62, 4], [-8, -36]], [[72, -36], [124, 4]]], 2, ink)
  const homes = [[-166, 96, 64, '#5d9a98', '#9a8a92'], [-62, 104, 74, '#d08a68', '#b0584a'], [50, 92, 60, '#d9b46a', '#8f949c']] as const
  for (const [x, w, h, wall, roof] of homes) {
    box(wall, rect(x, -44 - h, w, h, 1))
    p.lines(Array.from({ length: Math.floor(w / 9) }, (_, i): Pt[] => [[x + 6 + i * 9, -42 - h], [x + 6 + i * 9, -45]]), 0.8, c(blend(wall, C.black, 0.22)))
    box('#6e4a42', rect(x + w * 0.12, -92, 22, 48, 1))
    p.fill('#ffdc92', rect(x + w * 0.52, -88, 26, 24, 1), 0).line(rect(x + w * 0.52, -88, 26, 24, 1), 1.6, ink, true).lines([[[x + w * 0.52 + 13, -88], [x + w * 0.52 + 13, -64]], [[x + w * 0.52, -76], [x + w * 0.52 + 26, -76]]], 1.1, ink)
    box(roof, [[x - 10, -40 - h], [x + 4, -64 - h], [x + w - 4, -64 - h], [x + w + 10, -40 - h]])
    p.lines(Array.from({ length: 7 }, (_, i): Pt[] => [[x + 8 + ((w - 16) * i) / 6, -63 - h], [x - 3 + ((w + 6) * i) / 6, -42 - h]]), 0.8, c(blend(roof, C.black, 0.3)))
  }
  box('#a9713f', rect(-180, -48, 336, 7, 1))
  // Red paper on both sides of the door: somebody is ready for the year.
  for (const x of [-60, -23]) p.fill(c('#d2392c'), rect(x, -90, 7, 34, 0), 0)
  for (const [x, y] of [[-72, -52], [36, -52], [148, -50]] as const) box('#a3563c', oval(x, y - 8, 10, 12))
  potted(p, -90, -47, 26, 'gold', 3, 1.3)
  potted(p, 24, -47, 26, 'gold', 5, 1.3)
  // The washing. Shirts on a line are not for sale.
  p.line(curve([[-60, -106], [-6, -98], [46, -106]]), 1.2, ink)
  for (const [x, colour] of [[-46, '#f4efe0'], [-22, '#d9694f'], [4, '#5f9cc0'], [28, '#f2c25a']] as const) box(colour, [[x - 7, -103], [x + 7, -102], [x + 11, -95], [x + 6, -92], [x + 6, -80], [x - 6, -80], [x - 6, -92], [x - 11, -96]], 1.2)
  // A lift net on four bent poles, up until the tide turns.
  p.line([[156, -30], [262, -132]], 4.6, ink).line([[156, -30], [262, -132]], 2.4, c(BAMBOO)).line([[262, -132], [262, -112]], 1.4, ink)
  const corner: readonly Pt[] = [[206, -62], [234, -48], [318, -62], [290, -76]]
  p.faint(0.5, () => p.fill(c('#dfe5d8'), curve([[206, -62], [234, -48], [318, -62], [290, -76], [262, -34]], true, 3), 0))
  for (const [x, y] of corner) p.line(curve([[262, -112], [(262 + x) / 2 + (x - 262) * 0.16, (y - 112) / 2 - 12], [x, y]]), 2, ink).line([[x, y], [262, -26]], 0.9, ink)
  p.line([...corner, corner[0]!], 1, ink)
  for (let i = 1; i < 4; i++) p.lines([[[206 + (28 * i) / 4, -62 + (14 * i) / 4], [290 + (28 * i) / 4, -76 + (14 * i) / 4]], [[206 + 21 * i, -62 - 3.5 * i], [234 + 21 * i, -48 - 3.5 * i]]], 0.7, ink)
  for (const [x, y, l] of [[-40, 12, 280], [60, 22, 190], [250, 14, 90]] as const) p.lens(x, y, l, 4, c('#6b4048'), 0.45)
}

// The great one -----------------------------------------------------------------------------------

const EYES: readonly (readonly [x: number, y: number, rx: number, ry: number])[] = [[92, -70, 27, 20], [193, -72, 15, 20]]
function great(p: Print): void {
  for (const [x, y, l, s] of [[-10, 14, 500, 0.62], [20, 27, 380, 0.46], [-30, 41, 300, 0.32], [40, 55, 200, 0.2]] as const) p.lens(x, y, l, 7, '#5a2c30', s)
  for (const [x, y, l] of [[150, 18, 110], [120, 34, 90], [160, 48, 60]] as const) p.lens(x, y, l, 4, '#d2503c', 0.5)
  // What there is today.
  beo(p, [36, -92], [22, -318], [['cabbage', 12, 40, -1], ['potato', 48, 44, 1], ['coconut', 88, 44, -1]], { line: 2, width: 6 })
  beo(p, [104, -108], [128, -396], [['pineapple', 14, 58, 1], ['pineapple', 40, 58, -1], ['pumpkin', 88, 50, 1], ['melon', 122, 50, -1]], { line: 2.2, width: 7 })
  // The house at the back. Nobody moves out for Tết: the house comes along.
  p.shape('#4d7f86', rect(-248, -176, 132, 104, 2), 2.2)
  p.lines(Array.from({ length: 8 }, (_, i): Pt[] => [[-247, -164 + i * 12], [-117, -164 + i * 12]]), 1, '#386169')
  for (const x of [-234, -176]) p.shape('#ffd58a', rect(x, -152, 40, 34, 1), 2).lines([[[x + 20, -152], [x + 20, -118]], [[x, -135], [x + 40, -135]]], 1.6)
  p.fill('#7a3a3a', curve([[-168, -118], [-168, -132], [-160, -139], [-150, -132], [-148, -118]], true, 3), 0).fill('#3a2a2c', oval(-159, -140, 6.4, 7), 0)
  const roof: Path = [...curve([[-266, -168], [-184, -202], [-96, -168]], false, 9), [-96, -160], [-266, -160]]
  p.shape('#c65b3c', roof, 2.3).lines(Array.from({ length: 9 }, (_, i): Pt[] => [[-248 + i * 17, -176 - Math.sin((i + 1) * 0.31) * 20], [-250 + i * 17, -161]]), 1.1, '#8e3a26')
  for (const [i, x] of [-232, -204, -176, -148].entries()) potted(p, x, -186 - Math.sin((i + 1) * 0.62) * 9, 33, i === 2 ? 'crimson' : 'gold', i + 3, 1.7)
  // It is he who opens the market.
  p.at(-116, -176, () => cockerel(p), 0, 0.92)
  heap(p, 'pineapple', -28, -82, 11, 4, 41, { line: 1.6 })
  heap(p, 'pumpkin', 62, -96, 3, 2, 34, { line: 1.7 })
  // The hull: a long side toward us, and round the corner a short one.
  const rim = curve([[-268, -98], [-190, -84], [-60, -82], [60, -96], [156, -132]], false, 7)
  const long: Path = [...rim, ...curve([[156, -132], [150, -60], [132, 2]], false, 5), [0, 7], [-230, 5], ...curve([[-250, 0], [-264, -48], [-268, -98]], false, 4)]
  const front = curve([[156, -132], [206, -126], [240, -104]], false, 5)
  const short: Path = [...front, ...curve([[240, -104], [229, -54], [196, 0]], false, 5), [132, 2], ...curve([[132, 2], [150, -60], [156, -132]], false, 5)]
  p.fill('#9c2a22', short, 0)
  p.inside(short, () => p.fill('#6f2822', [[120, -18], [250, -20], [250, 10], [120, 10]], 0).fill('#e8b23c', [[150, -122], [206, -116], [246, -94], [246, -86], [206, -108], [150, -114]], 0))
  p.fill(WOOD, long, 0)
  p.inside(long, () => {
    p.fill('#c07a42', curve([[-272, -96], [-60, -80], [60, -94], [40, -74], [-60, -62], [-272, -76]], true, 5), 0)
    p.fill('#57302a', [[-280, -20], [160, -20], [160, 12], [-280, 12]], 0)
    p.lines([-62, -46, -31].map((y) => curve([[-266, y - 10], [-60, y], [60, y - 6], [150, y - 26]])), 1.4, '#6a3a22')
    const bow = (dx: number): Path => [...curve([[16 + dx, -112], [28 + dx, -62], [58 + dx, 12]], false, 6), [180, 12], [180, -140]]
    p.fill(CREAM, bow(-20), 0).fill(TEAL, bow(-13), 0).fill('#ffc94a', bow(-2), 0).fill('#b5301f', bow(4), 0).fill('#dc4433', bow(4).map(([x, y]): Pt => [x, y - 24]), 0)
    p.fill('#7c211b', [[20, -16], [160, -16], [160, 12], [20, 12]], 0)
  })
  for (const [x, y, rx, ry] of EYES) eye(p, x, y, rx, ry, 2.3, C.black, '#fffaf0')
  p.line(long, 2.7, C.black, true).line(short, 2.7, C.black, true)
  for (const edge of [rim, front]) p.line(edge, 8.6).line(edge, 5, '#f0b63e')
  // Old tyres, so that nobody gets hurt in the crowd.
  for (const [x, y] of [[-206, -46], [-96, -38]] as const) p.line([[x, y - 42], [x, y - 14]], 1.8).line(oval(x, y, 15), 10.5, C.black, true).line(oval(x, y, 15), 6.4, '#4a4348', true)
  p.line([[156, -132], [158, -152]], 6.4).line([[156, -132], [158, -152]], 3.4, '#e8b23c')
}

/** He believes the sun comes up because he says so. */
function cockerel(p: Print): void {
  p.shape('#2f5f5c', curve([[-16, -20], [-36, -30], [-42, -48], [-28, -46], [-20, -56], [-12, -40], [-6, -26]], true, 5), 1.9)
  p.line([[-2, -10], [-4, 0]], 2.4, '#8a5a1e').line([[5, -10], [6, 0]], 2.4, '#8a5a1e')
  p.shape('#d2572e', curve([[-18, -22], [-4, -30], [6, -44], [14, -52], [20, -44], [18, -26], [8, -10], [-8, -10]], true, 5), 1.9)
  p.fill('#f2b23c', curve([[2, -34], [8, -46], [15, -51], [19, -42], [15, -28], [6, -26]], true, 4), 0)
  p.shape('#d9302a', curve([[8, -52], [8, -62], [13, -57], [17, -64], [19, -55]], true, 3), 1.5)
  p.shape('#f0a030', [[20, -50], [31, -57], [22, -46]], 1.4).shape('#f0a030', [[20, -46], [30, -44], [20, -42]], 1.3).dot(16, -48, 1.8)
}

/** The boat keeps an eye on the goat. The other one too. */
function glance({ g, time, past }: Live): void {
  const beat = time % 6.4
  const shut = beat < 0.14 || (beat > 0.34 && beat < 0.46)
  const way = Math.max(-1, Math.min(1, -0.35 + past * 0.03 + Math.sin(time * 0.5) * 0.12))
  for (const [x, y, rx, ry] of EYES) {
    if (shut) {
      g.fillStyle = '#c93a2b'
      g.beginPath()
      g.ellipse(x, y, rx, ry, 0, 0, 7)
      g.fill()
      g.strokeStyle = C.black
      g.lineWidth = 2.6
      g.beginPath()
      g.ellipse(x, y - 1, rx * 0.86, ry * 0.5, 0, 0.1, Math.PI - 0.1)
      g.stroke()
      continue
    }
    const [px, py] = [x - 5 * (rx / 27) + way * rx * 0.36, y + 4]
    g.fillStyle = C.black
    g.beginPath()
    g.ellipse(px, py, rx * 0.46, ry * 0.62, 0, 0, 7)
    g.fill()
    g.fillStyle = '#fffaf0'
    g.beginPath()
    g.ellipse(px - rx * 0.14, py - ry * 0.24, rx * 0.13, ry * 0.18, 0, 0, 7)
    g.fill()
  }
}

/** The one the boat belongs to, on its nose, one hand on the pole. */
function skipper(p: Print, sees: boolean): void {
  p.at(0, 0, () => {
    person(p, { top: '#4f6f9c', legs: '#2f2c34', step: 7, short: true, shoes: C.skin, far: sees ? [[22, -132], [30, -156]] : [[20, -104], [30, -92]] })
    babaMarks(p)
    khanRan(p, 0, -120, 28)
    p.at(1, -121, () => (sees ? facing(p, { mouth: 'wow', look: -1.8 }) : side(p, { mouth: 'smile' })), sees ? -0.05 : 0.03)
    arm(p, '#4f6f9c', [-1, -113], [[-20, -100], [-28, -122]], true)
  }, 0, 0.6)
}
/** On the 28th every boat gets a new coat, and its eyes are painted last. */
function painter(p: Print, down: boolean): void {
  p.lens(0, 6, 150, 6, '#5a2c30', 0.5)
  p.at(-8, -6, () => {
    person(p, { top: '#f0ead8', legs: '#4a5a78', step: 7, short: true, shoes: C.skin })
    p.at(1, -121, () => { side(p, { eyes: 'up', mouth: 'flat' }); leafHat(p, C.red) }, -0.14)
    p.line(down ? [[52, -118], [66, -122]] : [[54, -128], [68, -134]], 5).line(down ? [[52, -118], [66, -122]] : [[54, -128], [68, -134]], 2.4, BAMBOO)
    p.fill('#ffc94a', oval(down ? 68 : 70, down ? -123 : -135, 4.6, 3.6), 0)
    arm(p, '#f0ead8', [-1, -113], down ? [[24, -106], [46, -116]] : [[24, -110], [48, -126]], true)
  }, 0, 0.6)
  p.shape('#d8dcd2', rect(26, -26, 15, 15, 1), 1.7).fill('#ffc94a', rect(27.4, -26, 12, 5, 0), 0)
  const hull = curve([[-74, -20], [-40, -13], [36, -13], [76, -25], [54, 2], [0, 6], [-56, 3]], true, 5)
  p.shape('#8a5a38', hull, 2.1).line(curve([[-72, -18], [-40, -11], [36, -11], [74, -22]]), 1.3, '#c9945a')
}

/** Standing, crossed oars, her whole weight on them: how everybody's grandmother went to market. */
function rower(p: Print, back: boolean, kind: 0 | 1): void {
  p.lens(0, 8, 300, 9, '#5a2c30', 0.5)
  const colour = kind ? '#4f8f8a' : '#a85a86'
  if (kind) heap(p, 'cabbage', 26, -14, 5, 2, 30, { line: 1.7 })
  else for (const [i, x] of [-22, 14, 50, 84].entries()) potted(p, x, -8, 38, i === 1 ? 'crimson' : i === 3 ? 'rose' : 'gold', i + 4, 1.8)
  const lean = back ? -0.06 : 0.12
  const oar = (dx: number): void => {
    const to: Path = back ? [[-62 + dx, -104], [-126 + dx, 8]] : [[-46 + dx, -92], [-146 + dx, 6]]
    p.line(to, 6.4).line(to, 3.6, BAMBOO)
    const [a, b] = to as readonly [Pt, Pt]
    p.shape('#a9713f', [[a[0] + (b[0] - a[0]) * 0.72 - 3, a[1] + (b[1] - a[1]) * 0.72], [a[0] + (b[0] - a[0]) * 0.72 + 5, a[1] + (b[1] - a[1]) * 0.72 + 3], [b[0] + 6, b[1] + 4], [b[0] - 5, b[1]]], 1.6)
  }
  oar(9)
  p.at(-92, -12, () => {
    person(p, { top: colour, legs: '#2f2c34', step: 11, shoes: C.skin, far: back ? [[14, -96], [32, -106]] : [[24, -100], [46, -98]] })
    babaMarks(p)
    khanRan(p, 0, -120, 28)
    p.at(1, -121, () => { side(p, { bun: true, mouth: 'smile' }); leafHat(p, C.red) }, -lean * 0.8)
    arm(p, colour, [-1, -113], back ? [[10, -92], [26, -102]] : [[20, -98], [42, -94]])
  }, lean, 0.8)
  oar(0)
  const rim = curve([[-156, -24], [-110, -15], [70, -14], [128, -22], [162, -38]], false, 6)
  const hull: Path = [...rim, ...curve([[162, -38], [128, -4], [70, 6], [-90, 6], [-140, -2], [-156, -24]], false, 5)]
  p.shape(kind ? '#7a4a2a' : '#5f6f5a', hull, 2.3)
  p.line(rim, 4.8).line(rim, 2.2, '#d9a865')
}

/** Egrets, going to work. */
function egrets({ g, time }: Live): void {
  g.strokeStyle = '#fffaf0'
  g.lineCap = 'round'
  g.lineWidth = 2.6
  g.beginPath()
  for (let i = 0; i < 9; i++) {
    const [x, y] = [-(i % 2 ? i : -i) * 9 - i * 3, i * 5.4 + Math.sin(time + i) * 2]
    const beat = Math.sin(time * 5.2 + i * 0.9) * 6
    g.moveTo(x - 9, y - beat)
    g.quadraticCurveTo(x - 4, y - 3 - beat * 0.3, x, y)
    g.quadraticCurveTo(x + 4, y - 3 - beat * 0.3, x + 9, y - beat)
  }
  g.stroke()
}

// Along the road ----------------------------------------------------------------------------------

/** Somebody sitting cross-legged on whatever is at y = 0. */
function sat(p: Print, top: string, legs: string, head: () => void, { marks = true, scarf = false }: { marks?: boolean; scarf?: boolean } = {}): void {
  p.shape(legs, curve([[-34, -3], [-27, -15], [-4, -20], [24, -16], [35, -4], [24, 2], [-24, 2]], true, 5), 2.2).line(curve([[-22, -4], [2, -11], [24, -4]]), 1.5)
  p.shape(C.skin, oval(28, -1, 9, 4.6), 1.7)
  dress(p, top, curve([[-12, -12], [-15, -46], [-6, -60], [8, -60], [15, -46], [14, -12]], true, 4), 4, 2.4)
  if (marks) p.line([[6, -58], [8, -14]], 1.1)
  if (scarf) khanRan(p, 0, -57, 24)
  p.at(1, -58, head)
}
/** Đờn ca tài tử: two on the bed with strings, one who sings with closed eyes. They have been at it since last night. */
function trio(p: Print, goat: boolean): void {
  // The bed they carried outside for it.
  for (const x of [-148, -52, 52, 148]) p.shape('#7a4a2a', rect(x - 5, -36, 10, 37, 1), 2)
  p.shape('#a9713f', rect(-166, -45, 332, 11, 2), 2.3).fill('#d9b46a', rect(-156, -48, 312, 5, 1), 0).line([[-156, -48], [156, -48]], 1.6)
  p.at(-104, -46, () => {
    sat(p, '#5a4b63', '#2f2c34', () => (goat ? facing(p, { hair: C.grey, bald: true, mouth: 'wow', look: -1.8 }) : side(p, { hair: C.grey, bald: true, eyes: 'shut', mouth: 'smile' })))
    // Đờn kìm: a full moon with a long neck.
    p.at(4, -24, () => {
      p.shape('#5e3420', rect(14, -3.4, 66, 6.8, 1), 1.8).shape('#5e3420', curve([[78, -5], [94, -8], [92, 5], [78, 5]], true, 3), 1.8)
      for (const x of [26, 38, 50, 62]) p.shape(CREAM, rect(x, -8, 3, 6, 0), 1)
      p.shape('#d99a4a', oval(0, 0, 21), 2.3).line(oval(0, 0, 16), 1, '#9a5f24', true).lines([[[-12, -2], [84, -2]], [[-12, 2], [84, 2]]], 0.8, CREAM)
    }, -0.62)
    arm(p, '#5a4b63', [10, -50], [[30, -40], [44, -58]])
    arm(p, '#5a4b63', [-9, -50], [[-16, -30], [2, -24]])
  })
  p.at(4, -46, () => {
    sat(p, '#c9486a', '#f4e6d2', () => side(p, { bun: true, eyes: 'shut', mouth: 'wow' }))
    khanRan(p, 0, -57, 26)
    arm(p, '#c9486a', [9, -50], [[30, -48], [44, -68]])
    arm(p, '#c9486a', [-9, -50], [[-16, -28], [2, -20]])
    p.shape('#3c4a5c', rect(0, -21, 21, 13, 1), 1.6)
  })
  p.at(108, -46, () => {
    sat(p, '#3f7f7a', '#4a5a78', () => (goat ? facing(p, { mouth: 'flat', eyes: 'one', look: -2 }) : side(p, { eyes: 'shut', mouth: 'flat' })))
    p.at(2, -24, () => {
      p.shape('#3a2a26', rect(16, -4, 58, 8, 1), 1.8).shape('#3a2a26', rect(72, -6, 15, 12, 1), 1.7)
      p.shape('#c8702c', curve([[-26, -15], [-10, -17], [2, -11], [12, -14], [22, -9], [23, 9], [12, 14], [2, 11], [-10, 17], [-26, 15], [-30, 0]], true, 5), 2.3).shape('#3a2420', oval(2, 0, 6), 1.6).lines([[[-18, -2], [80, -2]], [[-18, 2], [80, 2]]], 0.8, CREAM)
    }, -0.3)
    arm(p, '#3f7f7a', [10, -50], [[32, -34], [50, -42]])
    arm(p, '#3f7f7a', [-9, -50], [[-20, -32], [0, -24]])
  }, 0, -1, 1)
  // Tea, for the throat.
  p.shape('#f4ead2', curve([[48, -50], [47, -62], [56, -68], [65, -62], [64, -50]], true, 4), 1.8).line(curve([[64, -58], [72, -62], [73, -66]]), 2.4).shape('#f4ead2', rect(-58, -56, 9, 7, 1), 1.5).shape('#f4ead2', rect(34, -56, 9, 7, 1), 1.5)
}

/** One bánh tét: rice, beans and pork in banana leaves, tied so often that nobody opens it before the New Year. */
function tet(p: Print, x: number, y: number, long = 46, turn = 0): void {
  p.at(x, y, () => {
    const log = rect(-long / 2, -8.6, long, 17.2, 6)
    p.shape('#4d8a48', log, 1.9).inside(log, () => p.fill('#7bb05a', rect(-long / 2, -8, long, 7, 3), 0).lines(Array.from({ length: Math.floor(long / 7) }, (_, i): Pt[] => [[-long / 2 + 5 + i * 7, -9], [-long / 2 + 5 + i * 7, 9]]), 1.7, '#f0dca0'))
    p.line([[-long / 2 + 3, -1], [long / 2 - 3, -1]], 1.4, '#f0dca0')
  }, turn)
}
function cakes(p: Print, goat: boolean): void {
  // A frame with the ones that are done, in pairs, as they are given away.
  for (const x of [66, 196]) pole(p, [x, 0], [x + 2, -196], 6)
  pole(p, [54, -174], [210, -176], 6)
  for (const [i, x] of [84, 108, 156, 180].entries()) {
    p.line([[x, -174], [x, -150]], 1.6)
    tet(p, x - 0, -128 + (i % 2) * 3, 42, Math.PI / 2)
  }
  p.shape(CREAM, rect(78, -104, 108, 34, 2), 2.2).text('BÁNH TÉT', 132, -86.6, 21, '#c02f26').line([[88, -174], [88, -104]], 1.4).line([[176, -174], [176, -104]], 1.4)
  // The table: leaves, rice, beans.
  p.shape('#a9713f', rect(62, -48, 142, 8, 1), 2.1)
  for (const x of [72, 194]) p.shape('#7a4a2a', rect(x - 4, -40, 8, 41, 1), 1.8)
  for (const [i, x] of [84, 100, 92].entries()) tet(p, x + 8, -57 - (i === 2 ? 16 : 0), 40)
  p.shape('#d8dcd2', curve([[134, -62], [172, -62], [164, -49], [142, -49]], true, 3), 1.9).fill('#fffaf0', oval(153, -62, 18, 7), 0).line(oval(153, -62, 18, 7), 1.5, C.black, true)
  p.shape('#4d8a48', curve([[176, -50], [184, -66], [204, -60], [200, -50]], true, 4), 1.7)
  // Who ties them. One end of the string is in the teeth.
  stool(p, 18, 0, '#4f93b5')
  p.at(18, -30, () => {
    p.shape('#2c2a30', tube([[2, -6, 11], [20, -12, 9.6], [30, 2, 7.4], [28, 26, 5.6]]), 2.2)
    shoe(p, 28, 30, '#c9583a')
    dress(p, '#7f9a4a', curve([[-14, -2], [-13, -44], [-5, -60], [8, -60], [14, -46], [13, 0]], true, 4), 4, 2.4)
    khanRan(p, 0, -57, 22)
    p.at(1, -58, () => (goat ? facing(p, { bun: true, hair: C.grey, mouth: 'wow', look: -2 }) : side(p, { bun: true, hair: C.grey, mouth: 'flat' })), goat ? 0 : 0.14)
    tet(p, 30, -26, 40, -0.2)
    if (!goat) p.line(curve([[14, -68], [28, -52], [30, -34]]), 1.3, '#f6e6b0')
    arm(p, '#7f9a4a', [2, -50], [[14, -28], [28, -34]])
  })
  // Ten hours over the fire, and somebody has to stay awake with it.
  for (const x of [-138, -100, -62]) p.shape('#a3482e', rect(x - 12, -22, 24, 23, 1), 2)
  p.shape('#8f979a', [[-142, -96], [-58, -96], [-62, -22], [-138, -22]], 2.4).fill('#b9c0c0', [[-136, -94], [-116, -94], [-117, -24], [-132, -24]], 0)
  p.lines([[[-141, -78], [-59, -78]], [[-139, -40], [-61, -40]]], 1.5).fill('#4a4448', [[-139, -36], [-61, -36], [-62, -22], [-138, -22]], 0)
  p.shape('#a9b1b2', curve([[-148, -96], [-140, -106], [-100, -112], [-60, -106], [-52, -96]], true, 4), 2.2).shape('#4a4448', rect(-108, -120, 16, 8, 2), 1.8)
  p.line([[-168, -4], [-112, -8]], 9).line([[-168, -4], [-112, -8]], 5.6, '#8a5a34').line([[-26, -3], [-84, -8]], 9).line([[-26, -3], [-84, -8]], 5.6, '#7a4a2a')
  // The cat has the warmest place in the south.
  p.at(-186, 0, () => {
    p.shape('#e09a4a', curve([[-24, 0], [-26, -13], [-10, -21], [10, -18], [22, -8], [22, 0]], true, 5), 2.1)
    p.shape('#e09a4a', curve([[4, -4], [2, -18], [6, -25], [12, -20], [20, -20], [26, -25], [28, -14], [24, -3], [14, 0]], true, 4), 2)
    if (goat) p.dot(12, -12, 1.8).dot(21, -12, 1.8)
    else p.lines([curve([[9, -12], [12, -10], [15, -12]]), curve([[18, -12], [21, -10], [24, -12]])], 1.4)
    p.line([[16, -8], [18, -8]], 2, C.pink).line(curve([[-22, -4], [-34, -4], [-36, -14]]), 5.4).line(curve([[-22, -4], [-34, -4], [-36, -14]]), 2.6, '#e09a4a')
  })
}
/** Under the pot. */
function fire({ g, time }: Live): void {
  for (const [colour, k] of [['#e2562a', 1], ['#ff9f36', 0.68], ['#ffe58a', 0.36]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 4; i++) {
      const [x, h] = [-32 + i * 21, (24 + 9 * Math.sin(time * 9 + i * 2.1) + 5 * Math.sin(time * 17 + i)) * k]
      g.moveTo(x - 11 * k, 0)
      g.quadraticCurveTo(x - 9 * k, -h * 0.6, x + Math.sin(time * 7 + i) * 4, -h)
      g.quadraticCurveTo(x + 10 * k, -h * 0.5, x + 11 * k, 0)
    }
    g.fill()
  }
}

/** Tonight at a quarter past four somebody will be rich. She has the ticket right here. */
function granny(p: Print, goat: boolean): void {
  stool(p, 0, 0, '#d9694f')
  p.at(0, -30, () => {
    p.shape('#2c2a30', tube([[-2, -6, 11], [-19, -11, 9.4], [-28, 3, 7.2], [-26, 26, 5.4]]), 2.2)
    shoe(p, -27, 30, '#4a6a9c', -1)
    dress(p, '#a98ab0', curve([[-13, -2], [-14, -44], [-8, -58], [6, -60], [13, -46], [14, 0]], true, 4), 4, 2.4)
    for (const [x, y] of [[-6, -40], [4, -30], [-8, -20], [6, -48], [2, -12]] as const) p.dot(x, y, 1.7, '#f6e6f4')
    const fan = (x: number, y: number, turn: number): void => void p.at(x, y, () => {
      for (let i = 0; i < 6; i++) p.at(0, 0, () => void p.shape(['#f6d9c0', '#cfe3d4', '#f4e3a4'][i % 3]!, rect(-7, -34, 14, 30, 1), 1.4).line([[-4, -26], [4, -26]], 2, '#c94a3c').line([[-4, -18], [4, -18]], 1, '#7a6a5a'), (i - 2.5) * 0.24)
    }, turn)
    p.at(0, -57, () => {
      if (goat) facing(p, { hair: C.white, bun: true, mouth: 'smile', look: -2 })
      else side(p, { hair: C.white, bun: true, mouth: 'smile' })
      leafHat(p, undefined)
    }, goat ? -0.06 : 0, goat ? 1 : -1, 1)
    if (goat) fan(-50, -48, -0.5)
    else fan(-36, -30, -0.3)
    arm(p, '#a98ab0', [-4, -48], goat ? [[-24, -42], [-46, -50]] : [[-16, -28], [-34, -30]])
  })
  // The board, and on it the numbers that did not win yesterday.
  p.shape('#f4ead2', [[28, 0], [34, -58], [80, -58], [86, 0]], 2.1).text('VÉ SỐ', 57, -46, 14, '#c02f26')
  for (let i = 0; i < 9; i++) p.fill(['#f0b7a4', '#a9cdb8', '#f2d684'][i % 3]!, rect(38 + (i % 3) * 13, -34 + Math.floor(i / 3) * 10, 11, 7, 0), 0).line([[40 + (i % 3) * 13, -30.4 + Math.floor(i / 3) * 10], [47 + (i % 3) * 13, -30.4 + Math.floor(i / 3) * 10]], 1, '#6a5448')
}

/** A kitchen on wheels. */
function noodles(p: Print, goat: boolean): void {
  for (const x of [-120, -8]) p.shape('#3a352f', oval(x, -20, 20), 2.3).dot(x, -20, 7, '#d8d2be')
  for (const x of [-140, 10]) p.shape('#8f5a34', rect(x - 3, -196, 6, 116, 1), 1.8)
  p.shape('#c93a2b', rect(-148, -92, 168, 62, 2), 2.4).shape('#b9c0c0', rect(-154, -100, 180, 10, 2), 2.1)
  // Glass pictures of brave people from old novels, as on every cart like this.
  for (const [i, x] of [-138, -98, -58, -18].entries()) {
    p.shape('#f4e2ae', rect(x, -84, 32, 44, 1), 1.8)
    p.fill(['#3f7f7a', '#d9694f', '#5f7ab0', '#8a9a4a'][i]!, curve([[x + 6, -41], [x + 8, -60], [x + 16, -66], [x + 25, -60], [x + 27, -41]], true, 4), 0).fill(C.skin, oval(x + 16, -70, 5.4, 6), 0).fill(C.black, curve([[x + 10, -72], [x + 12, -80], [x + 20, -80], [x + 22, -72]], true, 3), 0)
  }
  // The roof with its sign.
  p.shape('#d9a23c', [[-166, -196], [-150, -214], [24, -214], [40, -196]], 2.3)
  p.shape(CREAM, rect(-150, -198, 172, 38, 2), 2.3).text('HỦ TIẾU', -64, -178.6, 27, '#c02f26')
  for (const x of [-134, -112, -90]) p.line([[x, -160], [x, -150]], 1.4).shape('#d98a5a', curve([[x - 6, -150], [x + 6, -150], [x + 7, -128], [x, -122], [x - 7, -128]], true, 3), 1.7)
  p.shape('#b9c0c0', [[-62, -130], [-6, -130], [-10, -100], [-58, -100]], 2.1).fill('#e2e6e2', [[-56, -128], [-44, -128], [-46, -102], [-54, -102]], 0)
  for (const x of [-132, -116, -100]) p.shape(CREAM, curve([[x - 9, -108], [x + 9, -108], [x + 5, -100], [x - 5, -100]], true, 3), 1.5)
  p.shape(CREAM, curve([[-125, -117], [-107, -117], [-111, -109], [-121, -109]], true, 3), 1.5)
  // The cook, ladle in hand.
  p.at(34, 0, () => {
    person(p, { top: '#e9e2cc', legs: '#4a5a78', step: 6, short: true, far: [[24, -98], [44, -106]] })
    p.shape('#4f93b5', curve([[-10, -98], [12, -100], [15, -52], [-9, -50]], true, 4), 2)
    p.at(1, -121, () => (goat ? facing(p, { mouth: 'wow', look: 2 }) : side(p, { mouth: 'smile' })), goat ? 0 : 0.1)
    p.line([[42, -108], [58, -128]], 4.4).line([[42, -108], [58, -128]], 2, '#d8d2be')
    arm(p, '#e9e2cc', [-1, -113], [[18, -96], [42, -110]], true)
  }, 0, -1, 1)
  // Two who could not go past it.
  p.shape('#b9c0c0', rect(86, -56, 92, 6, 1), 2).line([[96, -50], [90, 0]], 3.4).line([[168, -50], [174, 0]], 3.4)
  const eater = (x: number, way: 1 | -1, colour: string, boy: boolean): void => {
    stool(p, x, 0, way > 0 ? '#4f93b5' : '#d9694f')
    p.at(x, -30, () => {
      p.shape('#4a5a78', tube([[-2, -6, 11], [20, -11, 9.4], [28, 3, 7.2], [26, 26, 5.4]]), 2.2)
      shoe(p, 27, 30, C.dark)
      dress(p, colour, curve([[-13, -2], [-12, -44], [-2, -59], [10, -58], [15, -44], [13, 0]], true, 4), 4, 2.4)
      p.at(6, -56, () => {
        if (goat && boy) facing(p, { mouth: 'wow', look: -2 * way })
        else side(p, { bun: !boy, mouth: 'wow', eyes: boy ? 'shut' : 'open' })
        // It stays where it is until the goat has gone by.
        if (boy) p.lines([-2, 1, 4].map((q) => curve([[(goat ? 0 : 12) + q * 0.8, -10], [(goat ? 1 : 16) + q, 4], [(goat ? 5 : 20) + q, 24]])), 1.7, '#fff6dc')
      }, goat ? 0 : 0.12)
      p.line([[24, -44], [38, -22]], 3).line([[24, -44], [38, -22]], 1.4, BAMBOO)
      arm(p, colour, [2, -48], [[12, -26], [26, -40]], true)
    }, 0, way, 1)
    p.shape(CREAM, curve([[x + way * 22 - 12, -68], [x + way * 22 + 12, -68], [x + way * 22 + 6, -57], [x + way * 22 - 6, -57]], true, 3), 1.8).fill('#5c9a4c', oval(x + way * 22, -69, 8, 2.4), 0)
  }
  eater(86, 1, '#d98a94', true)
  eater(180, -1, '#6f8f5a', false)
}

// Melons for the whole province, from hand to hand.
const [SIZE, BEAT] = [34, 1.15]
/** The boat they come from. */
function melons(p: Print): void {
  p.lens(0, 8, 330, 10, '#5a2c30', 0.5)
  heap(p, 'melon', -10, -44, 9, 4, SIZE, { line: 1.9 })
  const rim = curve([[-176, -56], [-120, -44], [60, -44], [124, -58], [170, -92]], false, 6)
  const hull: Path = [...rim, ...curve([[170, -92], [160, -40], [126, 4], [-140, 6], [-170, -20], [-176, -56]], false, 5)]
  p.fill(WOOD, hull, 0)
  p.inside(hull, () => {
    p.lines([curve([[-176, -36], [0, -22], [110, -30], [170, -66]]), curve([[-172, -20], [0, -6], [120, -12], [160, -40]])], 1.5, '#6a3a22')
    const bow = (dx: number): Path => [...curve([[80 + dx, -100], [90 + dx, -40], [110 + dx, 12]], false, 5), [190, 12], [190, -110]]
    p.fill(CREAM, bow(-13), 0).fill(TEAL, bow(-7), 0).fill('#dc4433', bow(2), 0)
  })
  eye(p, 130, -40, 17, 13, 2, C.black, '#fffaf0', [-4, 1])
  p.line(hull, 2.5, C.black, true).line(rim, 7.4).line(rim, 4.2, '#f0b63e')
}
function thrower(p: Print, goat: boolean): void {
  person(p, { top: '#d9694f', legs: '#3f5a7a', step: 14, short: true, shoes: C.skin, far: goat ? [[20, -100], [16, -80]] : [[26, -118], [48, -132]] })
  p.at(1, -121, () => { goat ? facing(p, { mouth: 'wow', look: -2 }) : side(p, { mouth: 'smile' }); leafHat(p, C.red) }, goat ? -0.06 : 0)
  arm(p, '#d9694f', [-1, -113], goat ? [[-20, -94], [-10, -76]] : [[22, -108], [46, -124]], true)
}
/** He has caught four thousand this week. One he has not. */
function catcher(p: Print, goat: boolean): void {
  person(p, { top: '#f2e7c4', legs: '#4a5a4a', step: 13, short: true, far: goat ? [[24, -96], [40, -84]] : [[-30, -108], [-44, -124]] })
  if (goat) {
    p.at(1, -121, () => {
      facing(p, { mouth: 'flat', eyes: 'up', look: -1 })
      // It fits, and it is the same model the goat has.
      const shell = curve([[-23, -28], [-21, -46], [-8, -58], [10, -58], [22, -46], [24, -28], [12, -31], [0, -28], [-12, -31]], true, 5)
      p.shape('#3f7d44', shell, 2.3)
      p.inside(shell, () => p.lines([-0.7, -0.25, 0.25, 0.7].map((a) => curve([[a * 10, -60], [a * 26, -44], [a * 30, -24]])), 3.4, '#275032').fill('#9cc672', oval(-10, -50, 5, 3), 0))
      p.line(curve([[-22, -27], [-12, -30], [0, -27], [12, -30], [23, -27]]), 4.2, '#e2504a').line(curve([[-22, -29], [-12, -32], [0, -29], [12, -32], [23, -29]]), 1.8, '#f6efd0')
      p.fill('#e2504a', curve([[-14, -26], [-11, -26], [-11, -12], [-13.6, -10]], true, 3), 0).fill('#e2504a', oval(13, -14, 1.8, 3), 0)
    })
    arm(p, '#f2e7c4', [-1, -113], [[-22, -96], [-38, -86]], true)
    for (const [x, y] of [[-26, -104], [22, -92], [-2, -92]] as const) p.fill('#e2504a', oval(x, y, 2.4, 3.4), 0)
  } else {
    p.at(1, -121, () => side(p, { mouth: 'flat', eyes: 'up' }), 0.05, -1, 1)
    arm(p, '#f2e7c4', [-1, -113], [[-26, -98], [-44, -112]], true)
  }
}
function lorry(p: Print): void {
  const bed = -82
  p.shape('#2a2622', rect(-240, bed + 26, 440, 12, 1), 2)
  heap(p, 'melon', -86, bed - 26, 9, 4, SIZE + 2, { line: 1.9 })
  for (const x of [-246, -166, -86, -6, 72]) p.shape('#2c5d74', rect(x - 4, bed - 62, 8, 64, 1), 1.8)
  for (const y of [-58, -34]) p.shape('#3f7f9a', rect(-254, bed + y, 334, 9, 1), 1.9)
  dress(p, '#3f7f9a', rect(-254, bed - 4, 334, 34, 2), 5, 2.4)
  p.shape('#ffd447', rect(-190, bed - 2, 208, 29, 1), 2).text('DƯA HẤU TẾT', -86, bed + 13, 22, '#2c5c39')
  dress(p, '#3f7f9a', curve([[86, -40], [86, -170], [94, -179], [150, -179], [166, -166], [184, -114], [214, -106], [222, -90], [222, -42], [214, -38]], true, 3), 6, 2.5)
  const glass = curve([[102, -166], [144, -166], [152, -158], [166, -116], [162, -112], [102, -112]], true, 3)
  p.shape('#f4d9b8', glass, 2.1).inside(glass, () => void p.fill('#fbeccf', [[112, -170], [128, -170], [116, -108], [100, -108]], 0))
  p.shape(CREAM, rect(86, -98, 130, 9, 1), 1.8).line([[96, -86], [96, -46]], 1.4).line([[172, -86], [172, -46]], 1.4).line([[104, -78], [116, -78]], 2.6)
  p.shape('#ffe9a0', oval(215, -78, 6, 8), 1.9).shape(C.grey, rect(192, -44, 38, 10, 2), 2)
  // A small mai tree rides in front.
  potted(p, 128, -108, 26, 'gold', 3, 1.4)
  for (const x of [-190, 150]) {
    p.shape('#2a2622', curve([[x - 42, -36], [x - 34, -60], [x, -74], [x + 34, -60], [x + 42, -36]], true, 4), 1.8)
    p.shape('#3a352f', oval(x, -34, 34), 2.4).shape('#d8d2be', oval(x, -34, 20), 1.9).shape(C.red, oval(x, -34, 6), 1.7)
    for (let i = 0; i < 6; i++) p.dot(x + Math.cos(i * 1.047) * 13, -34 + Math.sin(i * 1.047) * 13, 3, '#6b665a')
  }
}
/** Two of them in the air at a time, until something with horns rides by. The origin is where the one who catches stands. */
function flight({ g, time, past }: Live): void {
  if (past > -1.2) return
  const ball = (x: number, y: number, turn: number): void => {
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    g.fillStyle = '#4c8b4c'
    g.beginPath()
    g.ellipse(0, 0, SIZE * 0.46, SIZE * 0.38, 0, 0, 7)
    g.fill()
    g.strokeStyle = '#2c5c39'
    g.lineWidth = 2.6
    for (const a of [-0.5, 0, 0.5]) {
      g.beginPath()
      g.ellipse(a * 14, 0, 3 + Math.abs(a) * 4, SIZE * 0.37, 0, 0, 7)
      g.stroke()
    }
    g.strokeStyle = C.black
    g.lineWidth = 2.1
    g.beginPath()
    g.ellipse(0, 0, SIZE * 0.46, SIZE * 0.38, 0, 0, 7)
    g.stroke()
    g.restore()
  }
  const t = (time / BEAT) % 1
  if (t < 0.62) { const q = t / 0.62; ball(-150 + q * 98, -196 + q * 58 - Math.sin(q * Math.PI) * 62, q * 5) } else ball(-52, -138 + (t - 0.62) * 30, 5)
  const s = (time / BEAT + 0.42) % 1
  if (s < 0.6) { const q = s / 0.6; ball(-30 + q * 150, -140 - q * 34 - Math.sin(q * Math.PI) * 58, 2 + q * 5) }
}

// On the near side --------------------------------------------------------------------------------

const slim = (p: Print, w: number, colour: string, edge: string): void => {
  const rim = curve([[-w * 0.5, -36], [-w * 0.38, -25], [w * 0.3, -24], [w * 0.42, -31], [w * 0.5, -48]], false, 6)
  const hull: Path = [...rim, ...curve([[w * 0.5, -48], [w * 0.45, -18], [w * 0.36, 2], [0, 7], [-w * 0.38, 4], [-w * 0.47, -14], [-w * 0.5, -36]], false, 5)]
  p.shape(colour, hull, 2.5)
  p.inside(hull, () => p.fill(blend(colour, C.black, 0.3), [[-w, -7], [w, -7], [w, 12], [-w, 12]], 0).line(curve([[-w * 0.5, -20], [0, -10], [w * 0.4, -14], [w * 0.5, -32]]), 1.3, blend(colour, C.black, 0.35)))
  p.line(rim, 6).line(rim, 3.2, edge)
}
/** Breakfast comes to you, and holds on to your boat while you eat. */
function soup(p: Print, goat: boolean): void {
  p.lens(0, 8, 460, 12, '#3c2a34', 0.5)
  // Everything a kitchen needs, in one arm's reach.
  p.shape('#a3563c', [[-6, -44], [52, -44], [46, -16], [0, -16]], 2).fill('#ff9a3c', oval(22, -26, 13, 7), 0).line(oval(22, -26, 13, 7), 1.6, C.black, true)
  p.shape('#c3cac8', [[-8, -78], [54, -78], [49, -44], [-3, -44]], 2.3).fill('#e8ece8', [[-2, -76], [10, -76], [9, -46], [1, -46]], 0).shape('#8f6a3c', oval(23, -78, 31, 6), 1.9)
  p.shape('#c98f52', curve([[70, -46], [132, -46], [122, -20], [80, -20]], true, 3), 2)
  for (const [x, y, r] of [[80, -50, 9], [96, -55, 11], [114, -51, 10], [126, -47, 7]] as const) p.shape('#6fa850', oval(x, y, r, r * 0.8), 1.6)
  p.shape('#e2503c', oval(104, -58, 3.4), 1.2).shape('#e2503c', oval(88, -56, 3), 1.2)
  for (let i = 0; i < 4; i++) p.shape(CREAM, curve([[142 + (i % 2), -34 - i * 7], [172 + (i % 2), -34 - i * 7], [165, -25 - i * 7], [149, -25 - i * 7]], true, 3), 1.7)
  p.shape('#c8402a', rect(-30, -54, 9, 26, 3), 1.7).shape('#c8402a', rect(-28.4, -60, 6, 7, 1), 1.4).shape('#e8b23c', rect(-42, -50, 9, 24, 3), 1.7)
  // The cook of the boat.
  p.at(-74, -18, () => {
    p.shape('#2c2a30', tube([[-4, -6, 11], [18, -11, 9.4], [32, -3, 7.6]]), 2.2)
    dress(p, '#d98a3c', curve([[-13, 0], [-14, -36], [-5, -48], [7, -47], [14, -34], [13, -1]], true, 4), 4, 2.4)
    khanRan(p, 0, -45, 18)
    p.at(1, -45, () => { goat ? facing(p, { bun: true, mouth: 'wow', look: 2.2 }) : side(p, { bun: true }); leafHat(p, C.red) }, goat ? -0.06 : 0.06, 0.94)
    const [x, y]: Pt = goat ? [70, -56] : [76, -72]
    p.line([[34, -40], [x, y]], 4.4).line([[34, -40], [x, y]], 2, '#d8dcd2').shape('#c3cac8', oval(x + 3, y + 2, 8, 5.4), 1.7)
    if (goat) p.lines([[[74, -50], [76, -38]], [[80, -50], [83, -40]]], 2.2, '#f2d9a0')
    arm(p, '#d98a3c', [0, -38], [[16, -24], [32, -36]])
  })
  // The guest, in no hurry at all.
  p.at(-164, -20, () => {
    p.shape('#4a5a78', tube([[-4, -6, 11], [16, -13, 9.4], [30, -4, 7.6]]), 2.2)
    dress(p, '#5f8fa8', curve([[-13, 0], [-14, -36], [-5, -48], [7, -47], [14, -34], [13, -1]], true, 4), 4, 2.4)
    p.at(1, -45, () => side(p, { eyes: 'shut', mouth: 'sigh' }), 0.1, 0.94)
    p.shape(CREAM, curve([[17, -44], [41, -44], [35, -33], [23, -33]], true, 3), 1.8)
    arm(p, '#5f8fa8', [0, -38], [[12, -20], [24, -32]])
  })
  slim(p, 470, '#7a4a2a', '#e8b23c')
  p.shape('#d8dcd2', oval(210, -52, 0.1), 0.1)
  // The lamp from before it got light.
  p.line([[196, -36], [196, -82]], 4.4).line([[196, -36], [196, -82]], 2, BAMBOO).line([[196, -82], [208, -82]], 2.4).shape('#fff0b8', oval(208, -72, 7, 9), 1.8).shape('#c8402a', rect(202, -84, 12, 5, 1), 1.5)
  p.lens(-120, 8, 60, 2.6, '#ffe6bc', 0.8).lens(60, 13, 130, 2.4, '#ffe6bc', 0.55)
}
/** Black, with ice or without, from boat to boat. */
function coffee(p: Print, beat: boolean): void {
  p.lens(0, 8, 300, 10, '#3c2a34', 0.5)
  p.at(-70, -18, () => {
    p.shape('#2c2a30', tube([[-4, -6, 11], [18, -11, 9.4], [32, -3, 7.6]]), 2.2)
    dress(p, '#6f8f5a', curve([[-13, 0], [-14, -36], [-5, -48], [7, -47], [14, -34], [13, -1]], true, 4), 4, 2.4)
    p.at(1, -45, () => { side(p, { mouth: 'smile', eyes: beat ? 'open' : 'up' }); p.shape('#d9a23c', curve([[-17, -28], [-14, -44], [2, -50], [15, -44], [18, -32], [30, -28], [16, -27]], true, 4), 2) }, 0.03, 0.94)
    // From as high as the arm is long: then it foams.
    const high = beat ? -66 : -58
    p.line([[50, high + 8], [50, -34]], 2.4, '#5a3020')
    p.at(42, high, () => void p.shape('#b9c0c0', curve([[-9, -8], [6, -8], [9, 6], [-9, 8]], true, 3), 1.9).line([[7, -4], [14, 6]], 3.6).line([[7, -4], [14, 6]], 1.6, '#b9c0c0').line(curve([[-9, -4], [-17, 0], [-9, 6]]), 2), 0.5)
    arm(p, '#6f8f5a', [0, -38], [[16, -44], [28, high + 2]])
  })
  p.shape('#a9713f', rect(-34, -36, 92, 14, 1), 2)
  for (const [i, x] of [-22, -4, 32, 48].entries()) p.shape(i === 1 ? '#f2e2c4' : '#6a3a24', [[x - 6, -52], [x + 6, -52], [x + 4.6, -36], [x - 4.6, -36]], 1.7).fill(i % 2 ? '#c98f52' : '#e9d7b4', rect(x - 5, -51.4, 10, 4.4, 0), 0)
  p.shape('#d9b98a', [[72, -66], [138, -70], [140, -44], [74, -40]], 2).at(106, -54.6, () => void p.text('CÀ PHÊ', 0, 0, 17, '#5a2f1e'), -0.05).line([[106, -42], [106, -24]], 3)
  slim(p, 310, '#4f6f7a', '#f0b63e')
  p.lens(-50, 9, 60, 2.6, '#ffe6bc', 0.8).lens(50, 14, 90, 2.2, '#ffe6bc', 0.55)
}
/** Rái cá: breakfast in bed. */
function otter(p: Print, up: boolean): void {
  p.lens(0, 4, 150, 9, '#3c2a34', 0.5)
  p.shape('#6a4630', curve([[-66, -2], [-56, -8], [-34, -6], [-30, 4], [-52, 4]], true, 4), 2)
  p.shape('#7f553a', curve([[-44, 2], [-30, -13], [6, -17], [36, -12], [44, 2]], true, 5), 2.3).fill('#d9b48c', curve([[-26, 0], [-14, -12], [10, -14], [30, -8], [34, 1]], true, 5), 0)
  p.shape('#6a4630', oval(-40, -10, 9, 6), 1.9).shape('#6a4630', oval(-28, -13, 8, 5.6), 1.9)
  p.at(46, -8, () => {
    p.shape('#7f553a', curve([[-15, 4], [-15, -12], [-4, -21], [10, -19], [17, -8], [15, 4], [2, 9]], true, 5), 2.2)
    p.shape('#7f553a', oval(-11, -17, 4.6), 1.7).fill('#e9cba4', oval(5, 0, 9.6, 7), 0).fill(C.black, oval(6, -5, 3.6, 2.6), 0)
    if (up) p.dot(-3, -9, 2.2).dot(13, -9, 2.2).fill('#e9cba4', oval(5, 3, 2.6, 3.2), 0).line(oval(5, 3, 2.6, 3.2), 1.4, C.black, true)
    else p.lines([curve([[-6, -9], [-3, -7], [0, -9]]), curve([[10, -9], [13, -7], [16, -9]])], 1.6).line(curve([[1, 0], [5, 3], [9, 0]]), 1.5)
    p.lines([[[14, 0], [25, -2]], [[14, 2], [24, 4]], [[-4, 0], [-14, -2]]], 1, '#fff3d6')
  }, 0.12)
  p.at(8, up ? -26 : -22, () => void p.shape('#c9d3cc', curve([[-20, 0], [-8, -7], [10, -6], [18, 0], [27, -7], [26, 7], [18, 1], [8, 6], [-8, 6]], true, 4), 1.9).dot(-12, -1, 1.6), up ? -0.5 : -0.1)
  p.shape('#6a4630', tube([[22, -12, 5.4], [16, -20, 4.6], [12, up ? -25 : -21, 4]]), 1.8).shape('#6a4630', tube([[-8, -14, 5.4], [-6, -20, 4.6], [-2, up ? -23 : -21, 4]]), 1.8)
}
/** Six of them, in order of size. The last has found a boat of its own. */
function brood(p: Print): void {
  const duck = (x: number, k: number, body: string, bill = '#ee9a2c', mark?: string): void => void p.at(x, 0, () => {
    p.lens(0, 3, 60, 5, '#3c2a34', 0.5)
    p.shape(body, curve([[-27, -14], [-20, -9], [0, -16], [12, -12], [18, -4], [10, 4], [-14, 4], [-24, -4]], true, 5), 2.2 / k ** 0.5)
    p.shape(mark ?? body, curve([[8, -8], [7, -24], [12, -34], [22, -34], [26, -26], [22, -18], [19, -6]], true, 5), 2.2 / k ** 0.5)
    p.shape(bill, curve([[24, -28], [36, -25], [35, -21], [23, -21]], true, 3), 1.7 / k ** 0.5).dot(18.4, -28, 2)
    p.line(curve([[-14, -6], [-4, -10], [6, -5]]), 1.7 / k ** 0.5)
  }, 0, k)
  duck(86, 1.05, '#f7efdc')
  for (const [i, x] of [38, 4, -28, -58].entries()) duck(x, 0.6 - i * 0.025, '#ffd45a')
  p.at(-94, -4, () => {
    p.at(2, -5, () => duck(0, 0.5, '#ffd45a'))
    p.shape('#3f7d44', curve([[-19, -9], [19, -9], [15, 3], [0, 8], [-15, 3]], true, 4), 2).line([[-18, -9], [18, -9]], 3.6, '#e2504a').lines([[[-8, -5], [-7, 6]], [[6, -5], [5, 6]]], 2, '#275032')
  })
}

// The river ---------------------------------------------------------------------------------------

/** Brown and gold, with the wakes of those who are already on their way, and on our side a strip of grass to stand on. */
function river(f: Field): void {
  const { g, w, time } = f
  const streak = (colour: string, alpha: number, seed: number, many: number, from: number, to: number): void => {
    g.fillStyle = colour
    g.globalAlpha = alpha
    g.beginPath()
    for (let i = 0; i < many; i++) {
      const d = from + (to - from) * ((i + 0.5) / many) ** 1.4
      const span = w * 1.3
      const x = ((((speck(i + seed) * span - f.at * f.m(d) * 0.4 + Math.sin(time * 0.4 + i) * 6) % span) + span) % span) - w * 0.15
      const [long, y] = [(40 + speck(i * 3 + seed) * 120) * (0.35 + d), f.y(d)]
      const h = 0.7 + d * 2.2
      g.moveTo(x - long, y)
      g.quadraticCurveTo(x, y - h, x + long, y)
      g.quadraticCurveTo(x, y + h, x - long, y)
    }
    g.fill()
    g.globalAlpha = 1
  }
  streak('#8a5450', 0.3, 3, 24, 0.03, 0.86)
  streak('#fff0c8', 0.75, 40, 30, 0.02, 0.86)
  // The grass at the road, and the boards of a landing.
  const m = f.m(1)
  const edge = (x: number): number => f.y(0.905) + (Math.sin((x / m + f.at) * 1.3) + Math.sin((x / m + f.at) * 3.1) * 0.5) * m * 0.02
  for (const [colour, dy] of [['#5b3a34', 0.075], ['#6f7a42', 0], ['#92a052', -0.05]] as const) {
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-4, f.foot + 4)
    for (let x = -4; x <= w + 12; x += 12) g.lineTo(x, edge(x) + (dy < 0 ? 5 : 0) - (dy > 0 ? -dy * m * 0.7 : 0))
    g.lineTo(w + 8, f.foot + 4)
    g.fill()
  }
}

// ------------------------------------------------------------------------------------------------

const lamp = (x: number, y: number, r: number, strength = 0.8): Lamp => ({ x, y, r, strength, colour: '#ffcf80' })
/** The great boat and everybody on it. On a narrow page it is a little smaller, or one would not see that there are others. */
const CREW: { look: Look; x: number; y: number }[] = []
const aboard = (x = 0, y = 0, more: Look = {}): Look => {
  const look: Look = { across: 0.17, rides: 0.86, ...more }
  CREW.push({ look, x, y })
  return look
}
function board({ g }: Live): void {
  const narrow = g.canvas.width / 100 / g.getTransform().a < 7
  const [k, dx] = narrow ? [0.8, -0.34] : [1, -0.55]
  for (const { look, x, y } of CREW) Object.assign(look, { size: k, dx: dx + (x / 100) * k, up: (y / 100) * k })
}

const land: Land = {
  light: {
    sky: [[0, '#44578f'], [0.22, '#7a72ad'], [0.44, '#cb8aa8'], [0.64, '#f4a690'], [0.83, '#ffcc90'], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.2, y: 0.78, r: 42, colour: '#fff1c4', glow: '#ffcf7ad0', climbs: 0.14 },
    tint: '#fff0e4',
    coat: '#fff6ee',
    dark: 0.35,
  },
  cuts: {
    cantho: { w: 830, h: 214, sharp: 0.7, draw: cantho },
    shore: { w: 980, h: 148, sharp: 0.7, draw: shore },
    fleet: { w: 780, h: 104, under: 24, sharp: 0.85, draw: fleet },
    stilts: { w: 660, h: 292, under: 26, sharp: 0.85, draw: stilts, lamps: [lamp(-103, -76, 60, 0.6), lamp(5, -76, 60, 0.7), lamp(111, -76, 60, 0.6)] },
    great: { w: 560, h: 420, under: 64, draw: great, lamps: [lamp(-214, -134, 92, 0.8), lamp(-156, -134, 92, 0.8)] },
    skipper: { w: 90, h: 112, draw: (p) => skipper(p, false) },
    skipperB: { w: 90, h: 112, draw: (p) => skipper(p, true) },
    painter: { w: 170, h: 116, under: 14, draw: (p) => painter(p, false) },
    painterB: { w: 170, h: 116, under: 14, draw: (p) => painter(p, true) },
    melonBoat: { w: 330, h: 250, under: 38, lamps: [lamp(-112, -70, 60, 0.7)], draw: (p) => ghe(p, { w: 310, t: 0.16, hull: '#7f5a3a', paint: TEAL, cabin: '#c98f52', roof: '#7d8a8c', load: 'melon', tall: 238, lit: true, hung: [['melon', 14, 36, 1], ['melon', 44, 36, -1], ['cabbage', 78, 30, 1]] }) },
    pumpkinBoat: { w: 330, h: 262, under: 38, lamps: [lamp(-112, -70, 60, 0.7)], draw: (p) => ghe(p, { w: 310, t: 0.22, hull: '#5f6a70', paint: '#e8b23c', cabin: '#5f9a90', roof: '#b0584a', load: 'pumpkin', tall: 250, lit: true, hung: [['pumpkin', 14, 38, -1], ['potato', 44, 36, 1], ['pumpkin', 78, 34, -1], ['coconut', 108, 32, 1]] }) },
    flowerBoat: {
      w: 330, h: 240, under: 38,
      draw: (p) => ghe(p, { w: 310, t: 0.3, hull: '#8a4a34', paint: '#4f8f5a', cabin: '#d9a86a', roof: '#6f7a86', load: 'flowers', tall: 226, hung: [['flowers', 16, 34, 1], ['flowers', 50, 32, -1]], more: (q) => {
        // Every morning she is somewhere else.
        q.at(-88, -106, () => hooded(q), 0, 0.31)
        potted(q, -128, -98, 24, 'gold', 6, 1)
        potted(q, -50, -98, 24, 'gold', 8, 1)
      } }),
    },
    leafBoat: { w: 330, h: 220, under: 38, draw: (p) => ghe(p, { w: 310, t: 0.34, hull: '#6a5a4a', paint: '#d9a23c', cabin: '#b98a78', roof: '#8a7a7a', load: 'pineapple', tall: 206, hung: [['leaf', 24, 62, 1]] }) },
    rowA: { w: 340, h: 162, under: 16, draw: (p) => rower(p, false, 0) },
    rowB: { w: 340, h: 162, under: 16, draw: (p) => rower(p, true, 0) },
    greensA: { w: 340, h: 162, under: 16, draw: (p) => rower(p, false, 1) },
    greensB: { w: 340, h: 162, under: 16, draw: (p) => rower(p, true, 1) },
    mist: MIST,
    trio: { w: 350, h: 162, draw: (p) => trio(p, false) },
    trioB: { w: 350, h: 162, draw: (p) => trio(p, true) },
    cakes: { w: 450, h: 206, draw: (p) => cakes(p, false), lamps: [{ x: -100, y: -12, r: 130, strength: 0.8, colour: '#ffa04a', flicker: true }] },
    cakesB: { w: 450, h: 206, draw: (p) => cakes(p, true), lamps: [{ x: -100, y: -12, r: 130, strength: 0.8, colour: '#ffa04a', flicker: true }] },
    granny: { w: 190, h: 148, draw: (p) => granny(p, false) },
    grannyB: { w: 190, h: 148, draw: (p) => granny(p, true) },
    noodles: { w: 440, h: 222, draw: (p) => noodles(p, false), lamps: [lamp(-34, -146, 80, 0.7)] },
    noodlesB: { w: 440, h: 222, draw: (p) => noodles(p, true), lamps: [lamp(-34, -146, 80, 0.7)] },
    melons: { w: 370, h: 130, under: 14, draw: melons },
    thrower: { w: 150, h: 186, draw: (p) => thrower(p, false) },
    throwerB: { w: 150, h: 186, draw: (p) => thrower(p, true) },
    catcher: { w: 140, h: 190, draw: (p) => catcher(p, false) },
    catcherB: { w: 140, h: 190, draw: (p) => catcher(p, true) },
    lorry: { w: 516, h: 190, draw: lorry },
    soup: { w: 490, h: 118, under: 18, draw: (p) => soup(p, false), lamps: [lamp(208, -72, 70, 0.8)] },
    soupB: { w: 490, h: 118, under: 18, draw: (p) => soup(p, true), lamps: [lamp(208, -72, 70, 0.8)] },
    coffee: { w: 330, h: 118, under: 18, draw: (p) => coffee(p, false) },
    coffeeB: { w: 330, h: 118, under: 18, draw: (p) => coffee(p, true) },
    otter: { w: 160, h: 52, under: 12, draw: (p) => otter(p, false) },
    otterB: { w: 160, h: 52, under: 12, draw: (p) => otter(p, true) },
    brood: { w: 270, h: 44, under: 12, draw: brood },
    lilac: { w: 226, h: 66, under: 14, draw: hyacinth },
    nipaFoot: { w: 190, h: 112, draw: (p) => nipa(p, 0, 104, '#4a6a48', '#86964e', 3, 1.7) },
  },
  plain: { wash: [[0, '#ffe2b0'], [0.2, '#f6c48c'], [0.55, '#cf9870'], [1, '#a5745e']], marks: 'none', ink: '#d9a174', glitter: 0.9, paint: river },
  bank: { deep: 28, wash: [[0, '#92a052'], [1, '#5f6a3f']], marks: 'grass', ink: '#4a5a34', shine: '#d2c46c' },
  near: { wash: [[0, '#eebb8a'], [0.36, '#ab7866'], [1, '#574250']], marks: 'lens', ink: '#c48e70', shine: '#ffe4b4', mirror: 0.42, glitter: 0.95, level: true },
  road: { tar: '#a69a90', edge: '#7d7068', line: '#fdf0d6' },
  lay({ put, live }) {
    put('cantho', 30, 0.01, { dx: -3.45, size: 1.08 })
    live(30, 0.02, egrets, { dx: -0.4, up: 3.1, moves: 'fly', pace: 0.5 })
    for (const [dx, flip] of [[-9.4, false], [0, true], [9.4, false]] as const) put('shore', 30, 0.03, { dx, flip })
    for (const [dx, flip] of [[-6.4, false], [1.1, true], [8.6, false]] as const) put('fleet', 30, 0.055, { dx, flip, rides: 0.2 })
    for (const [i, dx] of [-7.6, -2.6, 2.4, 7.6].entries()) put('mist', 30, 0.07 + i * 0.001, { dx, alpha: 0.75, moves: 'drift', flip: i % 2 > 0, up: -0.04 })
    put('flowerBoat', 30, 0.1, { dx: -1.75, size: 0.62, rides: 0.5, moves: 'float', pace: 0.5 })
    put('leafBoat', 30, 0.11, { dx: 4.7, size: 0.6, flip: true, rides: 0.5, moves: 'float', pace: 0.5 })
    put('stilts', 30, 0.13, { dx: -7.4, size: 0.92, rides: 0.5 })
    put('stilts', 30, 0.13, { dx: 7.7, size: 0.92, flip: true, rides: 0.5 })
    put('melonBoat', 30, 0.17, { dx: -4.2, size: 0.86, rides: 0.6, moves: 'float', pace: 0.6 })
    put('pumpkinBoat', 30, 0.18, { dx: 5.6, size: 0.88, rides: 0.6, moves: 'float', pace: 0.6 })
    for (const [i, dx] of [-6.2, -1.6, 2.6, 6.8].entries()) put('mist', 30, 0.2 + i * 0.001, { dx, alpha: 0.62, size: 1.25, moves: 'drift', flip: i % 2 > 0, pace: 1.4 })
    CREW.length = 0
    live(30, 0.001, board)
    put('great', 30, 0.3, aboard())
    live(30, 0.3001, glance, aboard())
    put('skipper', 30, 0.3002, aboard(134, 122, { when: [-99, -9] }))
    put('skipperB', 30, 0.3002, aboard(134, 122, { when: [-9, 99] }))
    put('painter', 30, 0.3003, aboard(28, -8, { turns: ['painterB'], every: 0.7 }))
    for (const [cut, at, depth, flip] of [['row', 7, 0.5, false], ['greens', 24, 0.27, true], ['row', 43, 0.5, false], ['greens', 52, 0.28, true]] as const)
      put(`${cut}A`, at, depth, { size: 0.86 - (0.5 - depth) * 1.1, rides: flip ? -0.4 : 0, flip, moves: 'float', turns: [`${cut}B`], every: 0.75 })

    // Along the road.
    put('trio', 6, 0.92, { when: [-99, -1.4] })
    put('trioB', 6, 0.92, { when: [-1.4, 99] })
    live(17.9, 0.9195, fire, { up: 0.01 })
    put('cakes', 18.9, 0.92, { when: [-99, -1.4] })
    put('cakesB', 18.9, 0.92, { when: [-1.4, 99] })
    live(17.9, 0.921, reek, { up: 1.14, size: 1.3 })
    put('granny', 22.6, 0.93, { when: [-99, -1.2] })
    put('grannyB', 22.6, 0.93, { when: [-1.2, 99] })
    put('noodles', 38.2, 0.92, { when: [-99, -1.4] })
    put('noodlesB', 38.2, 0.92, { when: [-1.4, 99] })
    live(37.85, 0.9195, reek, { up: 1.3, size: 1.1 })
    put('melons', 46.7, 0.875)
    put('thrower', 47.1, 0.876, { up: 0.62, when: [-99, -2.2] })
    put('throwerB', 47.1, 0.876, { up: 0.62, when: [-2.2, 99] })
    put('lorry', 52.6, 0.92)
    live(49, 0.9205, flight)
    put('catcher', 49, 0.93, { when: [-99, -1.2] })
    put('catcherB', 49, 0.93, { when: [-1.2, 99] })

    // And down on the water.
    put('soup', 16.6, 1.81, { rides: 0.36, moves: 'float', pace: 0.6, mirror: 0.25, when: [-99, -1] })
    put('soupB', 16.6, 1.81, { rides: 0.36, moves: 'float', pace: 0.6, mirror: 0.25, when: [-1, 99] })
    live(16.6, 1.8101, reek, { up: 0.8, dx: 0.23, rides: 0.36 })
    put('coffee', 39, 1.81, { rides: 0.3, moves: 'float', pace: 0.7, turns: ['coffeeB'], every: 0.8, mirror: 0.25 })
    put('otter', 29.5, 1.6, { moves: 'float', rides: 0.2, when: [-99, 0], mirror: 0.2 })
    put('otterB', 29.5, 1.6, { moves: 'float', rides: 0.2, when: [0, 99], mirror: 0.2 })
    put('brood', 50, 1.6, { moves: 'float', rides: 0.3, mirror: 0.25 })
    for (const [at, depth, flip] of [[5, 1.62, false], [24.6, 1.56, true], [33.6, 1.7, false], [45, 1.55, true], [56.4, 1.64, false], [10, 2.5, true], [22, 2.4, false], [31, 2.6, false], [44, 2.45, true], [54, 2.55, false]] as const) put('lilac', at, depth, { flip, moves: 'float', rides: 0.1, pace: 0.6, mirror: 0.2 })
    for (const [at, flip] of [[2, false], [11.6, true], [26.8, false], [42.2, true], [54.6, false]] as const) put('nipaFoot', at, 2, { foot: true, flip, moves: 'sway' })
  },
}

export { land }
