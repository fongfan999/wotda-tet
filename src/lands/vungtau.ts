import { GIFT_ART } from '../art/gifts.ts'
import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { ridge } from '../art/nature.ts'
import { STRANGER, bike, wheel } from '../art/people.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Vũng Tàu at ten in the morning: the first sea of the trip. On the small mountain he stands with his arms open, as if he had been waiting for
 * everybody; below him the whole of the south is in the water, fully dressed.
 */

const HAZE = '#e4f3ea'
const LEAF = { sun: '#b9cf62', lit: '#86b352', mid: '#5c9a58', shade: '#2f7560', deep: '#215c55' }
const STONE = { lit: '#ecd9b4', mid: '#c9ac88', shade: '#8f7f7c' }
/** White as it looks in the sun, and on the side where there is none. */
const WHITE = { lit: '#fffaf0', mid: '#dfe7e6', shade: '#a9bfcb', key: '#6a8596' }
const ROOF = { lit: '#d9683f', shade: '#a34636' }
const SAND = { dry: '#f6dba0', wet: '#dcb77c', dark: '#c79a5e' }
const FOAM = '#fffdf2'
const BLUE = '#2b7fb0'

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))
/** Straight from knot to knot, from left to right. */
const through = (line: Path, x: number): number => {
  const i = line.findIndex(([at]) => at >= x)
  if (i < 1) return line.at(i)![1]
  const [[a, from], [b, to]] = [line[i - 1]!, line[i]!]
  return from + ((to - from) * (x - a)) / (b - a || 1)
}

// People ----------------------------------------------------------------------------------------

/** An arm or a leg: the black line first, and the colour in it. */
const limb = (p: Print, path: Path, colour: string, width = 8, ink = 1.9): Print => p.line(path, width + ink * 2).line(path, width, colour)

type Mouth = 'smile' | 'laugh' | 'oh' | 'calm' | 'asleep'
/** A head that looks to the left (-1), at you (0) or to the right (1). */
function head(p: Print, x: number, y: number, r: number, { look = 0, hair = C.black as string, mouth = 'smile' as Mouth, back = false } = {}): void {
  const f = look * r * 0.34
  const line = Math.max(1.2, r * 0.16)
  if (back) return void p.shape(hair, oval(x, y, r * 0.98, r * 1.03), line)
  p.shape(C.skin, oval(x, y, r * 0.94, r), line)
  p.fill(hair, curve([[x - r * 1.02, y - r * 0.02], [x - r * 0.98, y - r * 0.72], [x - r * 0.3, y - r * 1.14], [x + r * 0.5, y - r * 1.06], [x + r * 1.02, y - r * 0.5],
    [x + r, y - r * 0.02], [x + r * 0.62 + f * 0.6, y - r * 0.5], [x - r * 0.5 + f * 0.6, y - r * 0.5]], true, 4), 0)
  for (const s of [-1, 1]) {
    const [ex, ey] = [x + f + s * r * 0.36, y + r * 0.06]
    if (mouth === 'asleep') p.line([[ex - r * 0.18, ey], [ex + r * 0.18, ey]], Math.max(1, r * 0.12))
    else p.dot(ex, ey, Math.max(0.9, r * (mouth === 'oh' ? 0.15 : 0.11)))
  }
  if (mouth === 'laugh') p.shape(C.red, curve([[x + f - r * 0.32, y + r * 0.34], [x + f, y + r * 0.42], [x + f + r * 0.32, y + r * 0.34], [x + f, y + r * 0.8]], true, 4), 1.1)
  else if (mouth === 'oh') p.fill(C.black, oval(x + f, y + r * 0.52, r * 0.15, r * 0.2), 0)
  else p.line(curve([[x + f - r * 0.28, y + r * 0.46], [x + f, y + r * (mouth === 'smile' ? 0.6 : 0.47)], [x + f + r * 0.28, y + r * 0.46]], false, 3), Math.max(1, r * 0.11))
}

const nonLa = (p: Print, x: number, y: number, r: number, tilt = 0): Print =>
  p.at(x, y, () => p.shape('#f0d49a', [[-r, 0], [-r * 0.1, -r * 0.84], [r * 0.1, -r * 0.84], [r, 0], [0, r * 0.2]], Math.max(1.3, r * 0.065))
    .lines([[[-r * 0.5, -r * 0.02], [0, -r * 0.8]], [[r * 0.5, -r * 0.02], [0, -r * 0.8]], [[-r * 0.62, -r * 0.3], [r * 0.62, -r * 0.3]]], Math.max(0.7, r * 0.03), '#a9793f'), tilt)

interface Body {
  x?: number
  y?: number
  /** From the soles to the top of the head. Everything else is in parts of it. */
  h: number
  coat: string
  /** Trousers, and how far down they go: 0 to the ground, 0.2 rolled up, 0.3 shorts. */
  legs?: string
  hem?: number
  dots?: string
  stripes?: string
  hair?: string
  look?: number
  mouth?: Mouth
  back?: boolean
  bun?: boolean
  long?: boolean
  bare?: boolean
  hat?: number
  /** Both arms from the elbow on, in parts of the height, from the middle of the feet, up. */
  left?: Path
  right?: Path
  /** Drawn between the body and the arms. */
  over?: () => void
}

/** Somebody who stands there. */
function body(p: Print, b: Body): void {
  const { x = 0, y = 0, h, coat, legs = C.blue, hem = 0, look = 0, back = false } = b
  const at = ([u, v]: Pt): Pt => [x + u * h, y - v * h]
  const ink = clamp(h * 0.0135, 1.2, 2.2)
  for (const s of [-1, 1]) {
    if (hem) limb(p, [at([s * 0.07, 0.3]), at([s * 0.075, 0.02])], C.skin, h * 0.055, ink)
    else p.shape(C.dark, oval(x + s * h * 0.085, y - h * 0.012, h * 0.055, h * 0.022), ink * 0.8)
    limb(p, [at([s * 0.065, 0.46]), at([s * 0.075, Math.max(0.05, hem)])], legs, h * 0.09, ink)
  }
  p.shape(legs, [at([-0.12, 0.5]), at([0.12, 0.5]), at([0.115, 0.4]), at([0, 0.38]), at([-0.115, 0.4])], ink)
  if (b.long && back) p.shape(b.hair ?? C.black, curve([at([-0.1, 0.92]), at([-0.11, 0.66]), at([0, 0.6]), at([0.11, 0.66]), at([0.1, 0.92])], true, 4), ink)
  const shirt = curve([at([-0.135, 0.44]), at([-0.14, 0.64]), at([-0.105, 0.8]), at([0, 0.82]), at([0.105, 0.8]), at([0.14, 0.64]), at([0.135, 0.44]), at([0, 0.425])], true, 5)
  p.shape(coat, shirt, ink * 1.1)
  p.inside(shirt, () => {
    if (b.stripes) for (let i = 0; i < 6; i++) p.line([at([-0.16, 0.45 + i * 0.066]), at([0.16, 0.45 + i * 0.066])], h * 0.026, b.stripes)
    if (b.dots) for (let i = 0; i < 13; i++) p.dot(x + (hash(i * 3.1 + h) - 0.5) * h * 0.26, y - (0.46 + hash(i * 5.7 + h) * 0.33) * h, h * 0.014, b.dots)
  })
  b.over?.()
  const sleeve = (path: Path, s: number): void => {
    const all = [at([s * 0.105, 0.755]), ...path.map(at)]
    limb(p, all, b.bare ? C.skin : coat, h * 0.062, ink)
    const [hx, hy] = all.at(-1)!
    p.dot(hx, hy, h * 0.037 + ink * 0.7).dot(hx, hy, h * 0.037, C.skin)
  }
  sleeve(b.left ?? [[-0.17, 0.6], [-0.16, 0.44]], -1)
  sleeve(b.right ?? [[0.17, 0.6], [0.16, 0.44]], 1)
  const r = h * 0.108
  const [hx, hy] = at([look * 0.012, 0.9])
  if (b.long && !back) p.fill(b.hair ?? C.black, curve([[hx - r * 1.02, hy - r * 0.4], [hx - r * 1.12, hy + r * 1.2], [hx, hy + r * 1.4], [hx + r * 1.12, hy + r * 1.2], [hx + r * 1.02, hy - r * 0.4]], true, 4), 0)
  head(p, hx, hy, r, { look, hair: b.hair ?? C.black, mouth: b.mouth ?? 'smile', back })
  if (b.bun) p.shape(b.hair ?? C.black, back ? oval(hx, hy + r * 0.25, r * 0.48, r * 0.44) : oval(hx - Math.sign(look || 1) * r * 0.9, hy - r * 0.5, r * 0.42), ink)
  if (b.hat) nonLa(p, hx, hy - r * 0.42, r * b.hat, look * 0.07)
}

/** Ten centimetres of somebody, a long way off. */
const tiny = (p: Print, x: number, y: number, h: number, coat: string, legs = '#4b5f74'): void => {
  p.fill(legs, [[x - h * 0.11, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.11, y]], 0)
  p.fill(coat, curve([[x - h * 0.17, y - h * 0.32], [x - h * 0.18, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.18, y - h * 0.68], [x + h * 0.17, y - h * 0.32]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.13, C.skin).dot(x, y - h * 0.95, h * 0.11, '#3b2f2a')
}
const COATS = ['#d9523f', '#f2c14e', '#fff6e4', '#3f86b5', '#e58aa0', '#6fae7c', '#f09a4c'] as const
const coatOf = (i: number): string => COATS[Math.floor(hash(i * 7.7) * COATS.length)]!

// He --------------------------------------------------------------------------------------------

/** His robe, with the wide sleeves hanging from his arms. */
const ROBE: Path = curve([[-14.5, 0], [-13.4, -22], [-11.6, -44], [-10.8, -58], [-12.4, -70], [-18, -78], [-27, -83.5], [-36, -82], [-39.4, -84.5], [-39, -97], [-34, -99.6], [-22, -100.4],
  [-11, -101.6], [-5, -105], [5, -105], [11, -101.6], [22, -100.4], [34, -99.6], [39, -97], [39.4, -84.5], [36, -82], [27, -83.5], [18, -78], [12.4, -70], [10.8, -58], [11.6, -44],
  [13.4, -22], [14.5, 0]], true, 4)

/** Christ the King on the small mountain: 32 metres, arms open, looking out to sea since 1994. Origin at the foot of his pedestal, 158 high. */
function king(p: Print): void {
  // The pedestal, with the Last Supper on it.
  p.fill(WHITE.mid, [[-34, 0], [-31, -6], [31, -6], [34, 0]], 0).fill(WHITE.shade, [[10, 0], [9, -6], [31, -6], [34, 0]], 0)
  p.fill(WHITE.lit, rect(-21, -34, 42, 28, 0), 0).fill(WHITE.shade, [[9, -34], [21, -34], [21, -6], [7, -6], [11, -20]], 0)
  p.fill('#d8cdb4', rect(-16, -27, 24, 14, 0), 0)
  for (let i = 0; i < 9; i++) p.dot(-14 + i * 2.5, -22 - (i === 4 ? 1.6 : 0), 1.1, WHITE.key).fill(WHITE.key, rect(-15 + i * 2.5, -20.6, 2, 3.4, 0.6), 0)
  p.fill(WHITE.key, rect(-15.4, -17.4, 22.6, 1.1, 0), 0)
  p.fill(WHITE.mid, rect(-23.5, -38, 47, 4.4, 0), 0).fill(WHITE.shade, rect(8, -38, 15.5, 4.4, 0), 0).fill(WHITE.lit, rect(-23.5, -38, 32, 1.5, 0), 0)
  p.at(0, -37.5, () => {
    // The glory round his head is the lightning rod as well.
    const [hx, hy] = [0, -113]
    p.line(oval(hx, hy, 9.4), 1, '#fff1bb', true)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      p.line([[hx + Math.cos(a) * 9.4, hy + Math.sin(a) * 9.4], [hx + Math.cos(a) * (i % 2 ? 12.4 : 15), hy + Math.sin(a) * (i % 2 ? 12.4 : 15)]], 1.1, '#fff1bb')
    }
    for (const s of [-1, 1]) p.fill(s < 0 ? '#fff3df' : '#cdd3d2', curve([[s * 38, -95.6], [s * 45, -97.6], [s * 50, -96.4], [s * 48, -94], [s * 44, -91.6], [s * 38, -90]], true, 4), 0)
    p.fill(WHITE.lit, ROBE, 0)
    p.inside(ROBE, () => {
      p.fill(WHITE.mid, curve([[1, -108], [5, -92], [0, -76], [5, -56], [-1, -30], [3, 4], [60, 4], [60, -108]], true, 5), 0)
      p.fill(WHITE.shade, curve([[8, -108], [10, -95], [7, -78], [9, -58], [6, -34], [9.4, -14], [7.4, 4], [60, 4], [60, -90], [30, -92], [16, -94]], true, 5), 0)
      // In the shade of his own arms.
      p.fill(WHITE.shade, curve([[-42, -80], [-38, -88], [-28, -88.6], [-18, -84], [-13, -76], [-11, -64], [-8, -64], [-11, -80], [-18, -76]], true, 4), 0)
      p.lines([curve([[-8, -56], [-9.4, -30], [-10.6, -1]], false, 4), curve([[-3.6, -56], [-4.4, -28], [-5.4, -1]], false, 4), curve([[1.4, -56], [1.6, -30], [0.8, -1]], false, 4),
        curve([[6.4, -56], [8, -28], [9, -1]], false, 4), curve([[-15, -99], [-20, -92], [-24, -85]], false, 4), curve([[-24, -99.6], [-29, -92], [-32, -84]], false, 4),
        curve([[15, -99], [20, -92], [24, -85]], false, 4), curve([[24, -99.6], [29, -92], [32, -84]], false, 4)], 1, '#8ea9b8')
      // The cloth over his shoulder, and his belt.
      p.lines([curve([[8, -103], [3, -86], [-6, -70], [-11, -60]], false, 5), curve([[4, -104], [-1, -88], [-9, -75]], false, 5)], 1.1, '#8ea9b8')
      p.line(curve([[-11.4, -57.4], [0, -55.4], [11.4, -57.4]], false, 4), 1.9, '#9ab0ba')
      // The three little windows of the staircase inside him.
      for (const y of [-74, -42, -18]) p.fill('#7f97a5', rect(-1.6, y, 3.2, 3.8, 0.6), 0)
    })
    p.fill(WHITE.mid, curve([[-6.4, -101], [-7.6, -111], [-5.4, -119.6], [0, -122], [5.4, -119.6], [7.6, -111], [6.4, -101], [0, -99]], true, 5), 0)
    p.fill('#b9c4c6', curve([[1, -122], [5.4, -119.6], [7.6, -111], [6.4, -101], [3, -100], [4.4, -110]], true, 5), 0)
    p.fill('#fff3df', oval(0, -112, 4.5, 6), 0).fill('#dcd9cf', curve([[1.6, -118], [4.5, -112], [2.6, -106], [1, -108], [2, -112]], true, 4), 0)
    p.fill('#d3cfc4', curve([[-4, -110], [-1.6, -108.6], [0, -109], [1.6, -108.6], [4, -110], [3, -104.4], [0, -102.4], [-3, -104.4]], true, 4), 0)
    p.lines([[[-3, -113.4], [-1, -113]], [[1, -113], [3, -113.4]]], 0.9, WHITE.key)
    // Up through him there are 133 steps, and at the end of them one stands on his shoulder.
    for (const s of [-1, 1]) {
      for (const [i, x] of [12.4, 16, 19.8].entries()) {
        p.fill(coatOf(i + s * 3 + 4), rect(s * x - 1.4, -105.6, 2.8, 4.6, 0.9), 0).dot(s * x, -107, 1.4, C.skin).dot(s * x, -107.8, 1.15, '#3b2f2a')
      }
      p.line([[s * 10, -102.2], [s * 22, -101.4]], 1.6, s < 0 ? WHITE.lit : '#c3d0d4')
    }
  })
}

const HILL: Path = curve([[-222, 4], [-214, -10], [-200, -19], [-184, -40], [-164, -62], [-146, -92], [-124, -122], [-100, -152], [-72, -178], [-42, -197], [-18, -206], [8, -208], [36, -205],
  [68, -194], [100, -174], [132, -158], [168, -151], [204, -146], [240, -130], [280, -100], [316, -66], [344, -36], [368, -12], [384, 4]], false, 5)
/** Where the light ends. */
const EDGE: Path = curve([[24, -214], [44, -178], [6, -140], [48, -98], [14, -58], [60, -18], [48, 8]], false, 6)
const edgeAt = (y: number): number => through(EDGE.map(([a, b]): Pt => [b, a]), y)
/** 811 steps. */
const STEPS: Path = curve([[-96, -8], [-62, -26], [-104, -52], [-46, -80], [-88, -106], [-26, -132], [-56, -156], [-8, -180], [-16, -202]], false, 7)

/** The crown of a tree among a thousand others. */
const crown = (p: Print, x: number, y: number, r: number, light: string, dark: string): void => {
  p.fill(dark, oval(x, y, r * 1.12, r * 0.86), 0).fill(light, oval(x - r * 0.2, y - r * 0.2, r * 0.8, r * 0.58), 0)
}
const wood = (p: Print, line: Path, edge: (y: number) => number, r: number, seed: number, clear: (x: number, y: number) => boolean = () => true): void => {
  const [left, right] = [line[0]![0], line.at(-1)![0]]
  const top = Math.min(...line.map(([, y]) => y))
  for (let y = top; y < -6; y += r * 0.86) for (let x = left; x < right; x += r * 1.7) {
    const [px, py] = [x + (hash(x * 1.3 + y * 3.1 + seed) - 0.5) * r * 1.6, y + (hash(x * 2.7 + y * 1.7 + seed) - 0.5) * r]
    if (py < through(line, px) + r * 0.5 || !clear(px, py)) continue
    const [sun, size] = [px < edge(py) + (hash(x + y) - 0.5) * 16, r * (0.72 + hash(px) * 0.5)]
    const tone = hash(py * 1.9 + px)
    if (tone < 0.22) continue
    crown(p, px, py, size, sun ? (tone > 0.62 ? LEAF.sun : '#9dc158') : tone > 0.6 ? '#44856a' : '#3a7c66', sun ? (tone > 0.5 ? LEAF.mid : '#6ba455') : LEAF.deep)
  }
}

/** A small house with a red roof, lit from the left. */
const villa = (p: Print, x: number, y: number, w: number, h: number, wall = '#fff3da'): void => {
  p.fill(wall, rect(x, y - h, w, h, 0), 0).fill('#c9c3b8', rect(x + w * 0.66, y - h, w * 0.34, h, 0), 0)
  for (let i = 0; i < Math.floor(w / 6); i++) p.fill('#7d8f98', rect(x + 2.4 + i * 6, y - h * 0.7, 2.4, h * 0.36, 0), 0)
  p.fill(ROOF.lit, [[x - 2.4, y - h + 0.6], [x + w * 0.16, y - h - w * 0.24], [x + w * 0.84, y - h - w * 0.24], [x + w + 2.4, y - h + 0.6]], 0)
    .fill(ROOF.shade, [[x + w * 0.62, y - h - w * 0.24], [x + w * 0.84, y - h - w * 0.24], [x + w + 2.4, y - h + 0.6], [x + w * 0.7, y - h + 0.6]], 0)
}

/** A palm of a few centimetres. */
const dwarf = (p: Print, x: number, y: number, h: number, sun = true): void => {
  p.line(curve([[x, y], [x + h * 0.03, y - h * 0.5], [x + h * 0.12, y - h]], false, 4), h * 0.07, '#8c6a4a')
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.06 + i * 0.147)
    const [dx, dy] = [Math.cos(a) * h * 0.42, Math.sin(a) * h * 0.3]
    const [cx, cy] = [x + h * 0.12, y - h]
    p.fill(i > 3 && sun ? LEAF.sun : i % 2 ? LEAF.mid : LEAF.shade, curve([[cx, cy], [cx + dx * 0.6, cy + dy - h * 0.06], [cx + dx, cy + dy * 0.6 + h * 0.14], [cx + dx * 0.55, cy + dy * 0.7 + h * 0.03]], true, 4), 0)
  }
}

const hill: Cut = {
  // Núi Nhỏ, the small mountain, with 811 steps and somebody at the top of them.
  w: 640, h: 384, under: 8,
  draw(p) {
    const onSteps = (x: number, y: number): boolean => STEPS.every(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) > 9)
    p.at(-60, 0, () => {
      for (let i = 0; i < HILL.length; i += 2) {
        const [x, y] = HILL[i]!
        if (y < -24) crown(p, x, y + 3, 6 + hash(i) * 4, x < 20 ? '#9dc158' : '#4f906a', x < 20 ? LEAF.mid : LEAF.deep)
      }
      p.block(LEAF.shade, HILL, 0.3)
      p.inside(HILL, () => {
        p.fill(LEAF.lit, [...EDGE, [-260, 8], [-260, -220]], 0)
        wood(p, HILL, edgeAt, 9.5, 3, (x, y) => onSteps(x, y) && y < -18)
        // Bare rock where it falls into the sea.
        for (let i = 0; i < 30; i++) {
          const x = -214 + i * 20 + hash(i) * 12
          const [y, r] = [-6 - hash(i * 3) * 12, 9 + hash(i * 5) * 9]
          const sun = x < 48
          p.fill(sun ? STONE.mid : STONE.shade, curve([[x - r, y + 14], [x - r * 0.9, y - r * 0.3], [x, y - r * 0.72], [x + r * 0.9, y - r * 0.2], [x + r, y + 14]], false, 4), 0)
            .fill(sun ? STONE.lit : '#a5938a', curve([[x - r * 0.9, y + 10], [x - r * 0.8, y - r * 0.24], [x, y - r * 0.66], [x + r * 0.2, y - r * 0.4], [x - r * 0.1, y + 10]], false, 4), 0)
        }
      })
      // The steps, seen from the sea as a white thread.
      p.line(STEPS, 7.4, '#5f9150').line(STEPS, 5.2, '#fff4d6')
      for (let i = 3; i < STEPS.length - 3; i += 2) {
        const [[x0, y0], [x1, y1]] = [STEPS[i]!, STEPS[i + 1]!]
        p.line([[(x0 + x1) / 2 - 2.4, (y0 + y1) / 2], [(x0 + x1) / 2 + 2.4, (y0 + y1) / 2]], 0.8, '#cbb58a')
      }
      for (const [i, at] of [5, 11, 13, 21, 31, 34, 37, 45, 50].entries()) {
        const [x, y] = STEPS[at]!
        tiny(p, x + (i % 2 ? 1.4 : -1.4), y + 0.6, 11, coatOf(i * 3 + 1))
      }
      // Everybody else has walked.
      p.at(-90, -109, () => hooded(p), 0, 0.125)
      // The road round the foot of it, with the morning traffic.
      const road = (x: number): number => -15 - 3 * Math.sin((x + 200) * 0.011)
      p.fill('#fff1cf', [...Array.from({ length: 30 }, (_, i): Pt => [-206 + i * 19.4, road(-206 + i * 19.4)]), [357, -8], [-206, -10]], 0)
      p.line(Array.from({ length: 30 }, (_, i): Pt => [-206 + i * 19.4, road(-206 + i * 19.4) + 5]), 1.3, '#b99d78')
      for (const [x, w, h, c] of [[118, 24, 15, '#fff3da'], [152, 30, 13, '#f6dfa8'], [196, 22, 18, '#fff3da'], [232, 34, 14, '#e9efe6'], [-168, 26, 13, '#f8e6b8'],
        [182, 24, 13, '#fbe6c6'], [286, 26, 13, '#fff3da']] as const) villa(p, x, x === 182 ? -44 : road(x), w, h, c)
      villa(p, 226, -58, 26, 14, '#f8e6b8')
      for (const [x, h] of [[-138, 24], [-122, 19], [100, 22], [144, 26], [222, 24], [272, 21], [318, 20], [-184, 18]] as const) dwarf(p, x, road(x) + 1, h, x < 50)
      // The gate where the steps begin.
      p.fill('#f3c95a', rect(-106, road(-100) - 13, 3.6, 13, 0), 0).fill('#c99a3a', rect(-89, road(-100) - 13, 3.6, 13, 0), 0).fill('#f3c95a', [[-109, road(-100) - 12], [-96, road(-100) - 18], [-82, road(-100) - 12]], 0)
      for (let i = 0; i < 13; i++) {
        const x = -196 + i * 43 + hash(i * 2.1) * 26
        p.fill(coatOf(i), rect(x - 1.2, road(x) - 5.4, 2.6, 4, 0.8), 0).dot(x + 0.2, road(x) - 6.4, 1.3, coatOf(i + 5)).line([[x - 3, road(x) - 0.8], [x + 3.2, road(x) - 0.8]], 1.5, '#4b5f74')
      }
      p.inside(HILL, () => p.wash([[0, HAZE + '00'], [1, HAZE + '8c']], [[-230, -58], [392, -58], [392, 8], [-230, 8]], undefined, undefined, 0))
      // Water at the foot of the rocks.
      for (let i = 0; i < 26; i++) p.lens(-206 + i * 23 + hash(i) * 14, 2 + hash(i * 3) * 3, 26 + hash(i * 7) * 26, 1.8 + hash(i * 5) * 1.6, FOAM, 0.95)
      // Two old guns that never had anything to do, and the terrace.
      for (const x of [44, 57]) p.fill('#3c4f56', [[x - 4, -203], [x - 1, -208.6], [x + 9, -212], [x + 9.6, -210], [x + 3, -203]], 0)
      p.fill(WHITE.lit, rect(-40, -209, 80, 5, 0), 0).fill(WHITE.shade, rect(14, -209, 26, 5, 0), 0)
      for (let x = -39; x < 40; x += 5.2) p.fill(x < 14 ? '#cbb890' : '#7f97a5', rect(x, -207.4, 2, 3.4, 0), 0)
      p.at(0, -207, () => king(p), 0, 1.13)
      for (const [i, x] of [-37, -31, 30, 36, -45, 63].entries()) tiny(p, x, -205 + (Math.abs(x) > 40 ? 2 : -3), 10.5, coatOf(i * 5 + 2))
    })
  },
}

const TOWER_HILL: Path = curve([[-196, 4], [-170, -30], [-140, -66], [-112, -104], [-80, -138], [-46, -160], [-14, -168], [22, -165], [58, -150], [96, -122], [130, -90], [164, -56], [196, 4]], false, 5)
const lighthouse: Cut = {
  // The old lighthouse on its own top, with a covered walk to the keeper's house so that he does not get wet.
  w: 410, h: 244, under: 4,
  draw(p) {
    const edge = (y: number): number => -6 + 26 * Math.sin(y * 0.05)
    for (let i = 0; i < TOWER_HILL.length; i += 2) {
      const [x, y] = TOWER_HILL[i]!
      crown(p, x, y + 3, 6 + hash(i) * 3, x < -10 ? '#a5c56c' : '#639c78', x < -10 ? '#74a864' : '#3c7a6a')
    }
    p.block('#437f6c', TOWER_HILL, 0.3)
    p.inside(TOWER_HILL, () => {
      p.fill('#90b965', [...Array.from({ length: 24 }, (_, i): Pt => [edge(-180 + i * 8), -180 + i * 8]), [-240, 8], [-240, -180]], 0)
      wood(p, TOWER_HILL, edge, 9, 11)
      p.wash([[0, HAZE + '3c'], [1, HAZE + 'c4']], [[-200, -170], [200, -170], [200, 6], [-200, 6]], undefined, undefined, 0)
    })
    p.at(-6, -164, () => {
      // Keeper's house and arcade.
      p.fill(WHITE.lit, rect(16, -15, 58, 17, 0), 0).fill(WHITE.shade, rect(52, -15, 22, 17, 0), 0)
      for (let i = 0; i < 6; i++) p.fill(i < 4 ? '#8fa6ae' : '#6f8b98', curve([[20 + i * 9, 2], [20 + i * 9, -7], [22.6 + i * 9, -10], [25.2 + i * 9, -7], [25.2 + i * 9, 2]], false, 3), 0)
      p.fill(ROOF.lit, [[13, -14], [18, -20], [70, -20], [77, -14]], 0).fill(ROOF.shade, [[50, -20], [70, -20], [77, -14], [54, -14]], 0)
      p.fill(WHITE.lit, [[-11, 4], [-8.6, -50], [8.6, -50], [11, 4]], 0).fill(WHITE.mid, curve([[0, 4], [2.4, -16], [-1, -34], [1.6, -50], [8.6, -50], [11, 4]], true, 4), 0)
        .fill(WHITE.shade, curve([[5, 4], [6, -18], [4, -36], [5, -50], [8.6, -50], [11, 4]], true, 4), 0)
      for (const y of [-14, -32]) p.fill('#5f7a88', rect(-3.6, y, 3, 5, 0.6), 0)
      p.fill(WHITE.key, rect(-12.6, -52.6, 25.2, 3, 0), 0)
      for (let x = -12; x <= 12; x += 3) p.fill(WHITE.key, rect(x - 0.4, -58, 0.9, 6, 0), 0)
      p.fill(WHITE.key, rect(-12.6, -58.6, 25.2, 1.1, 0), 0).fill('#c6e2e6', rect(-6, -66, 12, 13, 0), 0).fill('#8fb6c2', rect(1.6, -66, 4.4, 13, 0), 0)
      for (const x of [-6, -2, 2, 5.4]) p.fill(WHITE.key, rect(x, -66, 0.8, 13, 0), 0)
      p.fill('#55707e', curve([[-8, -65.6], [-5.4, -71], [0, -74], [5.4, -71], [8, -65.6]], false, 4), 0).fill('#55707e', rect(-0.6, -79, 1.2, 6, 0), 0)
      for (const [i, x] of [-18, -24, 84].entries()) tiny(p, x, 3, 10, coatOf(i + 9))
    })
  },
}

/** An umbrella on a beach far away, with whoever is under it. */
const dotted = (p: Print, x: number, y: number, r: number, i: number): void => {
  const [a, b] = [coatOf(i), i % 3 ? FOAM : '#f2c14e']
  p.fill(SAND.dark, oval(x + r * 0.7, y + r * 0.1, r, r * 0.26), 0).line([[x, y], [x, y - r * 1.4]], Math.max(0.7, r * 0.12), '#7d6a55')
  p.fill(a, curve([[x - r, y - r * 1.1], [x - r * 0.6, y - r * 1.75], [x, y - r * 1.95], [x + r * 0.6, y - r * 1.75], [x + r, y - r * 1.1]], false, 3), 0)
    .fill(b, curve([[x - r * 0.3, y - r * 1.1], [x - r * 0.2, y - r * 1.75], [x, y - r * 1.95], [x + r * 0.24, y - r * 1.75], [x + r * 0.34, y - r * 1.1]], false, 3), 0)
}

const town: Cut = {
  // Bãi Sau, the back beach: three kilometres of sand and an umbrella for everybody.
  w: 640, h: 118, under: 30,
  draw(p) {
    p.at(80, -6, () => void p.fill(blend('#7fb0ba', HAZE, 0.35), ridge(500, 76, 9, 3, 0.5), 0))
    for (const [i, [x, w, h]] of ([[-178, 26, 20], [-146, 22, 34], [-118, 30, 26], [-82, 20, 50], [-56, 34, 34], [-14, 24, 64], [16, 36, 40], [60, 22, 74], [88, 34, 52], [130, 28, 88], [166, 40, 60], [214, 26, 96],
      [248, 40, 66], [294, 26, 84]] as const).entries()) {
      const wall = blend(['#fff8e6', '#f6dfb2', '#dfeef0', '#fbe0d0'][i % 4]!, HAZE, 0.3)
      p.fill(wall, rect(x, -h - 12, w, h + 8, 0), 0).fill(blend(wall, '#7f9fb0', 0.45), rect(x + w * 0.64, -h - 12, w * 0.36, h + 8, 0), 0)
      for (let y = -h - 7; y < -20; y += 7) p.fill(blend(wall, '#4f7d94', 0.6), rect(x + 3, y, w * 0.56, 2.4, 0), 0).fill(blend(wall, '#3f6d84', 0.8), rect(x + w * 0.7, y, w * 0.22, 2.4, 0), 0)
      if (i % 3 === 1) p.fill(ROOF.lit, [[x - 2, -h - 11], [x + w / 2, -h - 20], [x + w + 2, -h - 11]], 0)
    }
    for (let i = 0; i < 46; i++) crown(p, -196 + i * 11.4 + hash(i) * 5, -13 - hash(i * 3) * 4, 6 + hash(i * 5) * 4, i % 3 ? '#8fb863' : '#a9c768', '#5a9468')
    for (let i = 0; i < 14; i++) dwarf(p, -150 + i * 34 + hash(i) * 14, -10, 24 + hash(i * 4) * 10)
    // The sand widens as it comes toward you.
    p.fill(SAND.dry, curve([[-300, -4], [-190, -11], [0, -12], [180, -12], [330, -12], [340, 28], [250, 25], [120, 14], [-40, 4], [-180, 0]], true, 6), 0)
    p.fill(SAND.wet, curve([[-300, -3], [-180, -2], [-40, 1], [120, 10], [250, 20], [340, 23], [340, 32], [250, 27], [120, 16], [-40, 5], [-180, 1]], true, 6), 0)
    p.line(curve([[-290, -2], [-180, 1], [-40, 5.4], [120, 16], [250, 27], [330, 32]], false, 7), 3.4, FOAM)
    for (let i = 0; i < 34; i++) {
      const u = i / 33
      const [x, y] = [-170 + u * 480, -6 + u * u * 15 + (i % 2) * (2 + u * 6) - 3 * (i % 3) * u]
      dotted(p, x + hash(i) * 6, y, 3.4 + u * 6.4, i * 3)
      if (i % 2) tiny(p, x + 9 + u * 6, y + 2 + u * 6, 5 + u * 8, coatOf(i + 20), C.skin)
    }
  },
}

const islet: Cut = {
  // Hòn Bà, and her little temple. Twice a month the sea opens a path of stones, and people walk over with their trousers rolled up.
  w: 230, h: 66, under: 12,
  draw(p) {
    p.at(-46, 0, () => {
      p.fill(STONE.shade, curve([[-58, 6], [-54, -8], [-40, -16], [-22, -22], [10, -23], [34, -17], [52, -7], [58, 6]], false, 5), 0)
        .fill(STONE.lit, curve([[-58, 6], [-54, -8], [-40, -16], [-22, -22], [2, -22], [8, -14], [-4, -8], [6, 6]], false, 5), 0)
      for (const [x, y, r] of [[-44, 2, 8], [-26, 4, 9], [-8, 3, 7], [18, 3, 9], [38, 4, 8]] as const) p.fill(x < 8 ? STONE.mid : '#776a6c', curve([[x - r, y + 3], [x - r * 0.7, y - r * 0.6], [x + r * 0.4, y - r * 0.7], [x + r, y + 3]], false, 4), 0)
      for (const [x, y, r] of [[-34, -22, 10], [-22, -30, 12], [30, -24, 11], [42, -15, 8], [18, -32, 11]] as const) crown(p, x, y, r, x < 0 ? '#9dc158' : '#4f906a', x < 0 ? LEAF.mid : LEAF.deep)
      dwarf(p, -40, -16, 34)
      // The temple: two roofs, a flight of steps, red pillars.
      p.fill('#fbe3bf', rect(-15, -38, 30, 17, 0), 0).fill('#cfa98f', rect(6, -38, 9, 17, 0), 0)
      for (const x of [-13, -5, 3, 11]) p.fill('#c8402a', rect(x, -37, 2.4, 16, 0), 0)
      p.fill('#7a3b30', rect(-3, -33, 6, 12, 0), 0)
      const roof = (y: number, w: number, h: number): void => void p.fill(ROOF.lit, curve([[-w, y - 1], [-w * 0.72, y - h * 0.5], [-w * 0.5, y - h], [w * 0.5, y - h], [w * 0.72, y - h * 0.5], [w, y - 1], [w * 0.6, y + 2], [-w * 0.6, y + 2]], true, 4), 0)
        .fill(ROOF.shade, curve([[w * 0.14, y - h], [w * 0.5, y - h], [w * 0.72, y - h * 0.5], [w, y - 1], [w * 0.6, y + 2], [w * 0.2, y + 2]], true, 4), 0)
      roof(-38, 22, 8)
      roof(-46, 13, 9)
      p.fill('#f2c14e', oval(0, -56, 2, 2.6), 0)
      p.fill('#f3e3c0', [[-4, -21], [4, -21], [8, -4], [-8, -4]], 0).lines([[[-5, -16], [5, -16]], [[-6, -11], [6, -11]]], 0.8, '#b99d78')
      tiny(p, -1, -10, 9, '#e58aa0')
    })
    // Stones all the way across.
    for (let i = 0; i < 17; i++) {
      const [x, y] = [10 + i * 6.4 + hash(i) * 3, 3 + Math.sin(i * 0.7) * 1.6]
      p.fill(STONE.mid, oval(x, y, 4.6 + hash(i * 3) * 2.4, 2.2), 0).fill(STONE.lit, oval(x - 1, y - 0.8, 3, 1.1), 0)
    }
    for (const [i, x] of [22, 31, 52, 74, 80].entries()) tiny(p, x, 2.6, 11, coatOf(i * 2 + 30), C.skin)
    for (let i = 0; i < 13; i++) p.lens(-104 + i * 17, 6 + hash(i) * 3, 22 + hash(i * 3) * 16, 1.6, FOAM, 0.95)
  },
}

const ship: Cut = {
  // Out in the roads they wait for the pilot. They bring what is in the shops after New Year.
  w: 214, h: 62, under: 5,
  draw(p) {
    const far = (c: string, t = 0.3): string => blend(c, '#cfe6e4', t)
    for (let c = 0; c < 9; c++) for (let r = 0; r < 2 + Math.floor(hash(c * 3.3) * 3); r++) {
      const [x, y, colour] = [-66 + c * 14.6, -17 - r * 6.4, far(['#d9523f', '#2f7fae', '#f0b440', '#4f9a68', '#e07a3c', '#7a8f9a'][Math.floor(hash(c * 5 + r * 11) * 6)]!)]
      p.fill(colour, rect(x, y - 6, 14, 6, 0), 0).fill(blend(colour, '#4f7387', 0.35), rect(x + 9, y - 6, 5, 6, 0), 0).fill(blend(colour, '#ffffff', 0.25), rect(x, y - 6, 14, 1, 0), 0)
    }
    p.fill(far('#fff8e6', 0.1), rect(-92, -44, 17, 29, 0), 0).fill(far('#9fb6c0'), rect(-81, -44, 6, 29, 0), 0).fill(far('#4f7387'), rect(-91, -40, 15, 2.6, 0), 0).fill(far('#d9523f'), rect(-89, -53, 8, 9, 0), 0)
    p.fill(far('#34566c'), [[-103, -16], [96, -16], [104, -22], [98, 0], [-96, 0]], 0).fill(far('#c9523f'), [[-97, -3], [99, -3], [98, 1.6], [-96, 1.6]], 0)
    p.lens(0, 2.6, 226, 1.8, FOAM, 0.9)
  },
}

const rig: Cut = {
  // They stand out there on three legs and look for what the scooters drink.
  w: 100, h: 128, under: 4,
  draw(p) {
    const [steel, dark, warm] = ['#9dbfc4', '#7fa7b2', '#dfae7c']
    for (const x of [-32, 0, 30]) {
      p.lines([[[x - 3, 2], [x - 3, -78]], [[x + 3, 2], [x + 3, -78]]], 1.1, x > 10 ? dark : steel)
      for (let y = 0; y > -76; y -= 7) p.lines([[[x - 3, y], [x + 3, y - 7]], [[x + 3, y], [x - 3, y - 7]]], 0.6, x > 10 ? dark : steel)
    }
    p.fill(warm, [[-44, -34], [42, -34], [38, -24], [-40, -24]], 0).fill('#ad7550', [[14, -34], [42, -34], [38, -24], [10, -24]], 0)
    p.fill('#f4ecd6', rect(-40, -47, 24, 13, 0), 0).fill('#b9c8c6', rect(-24, -47, 8, 13, 0), 0).fill('#f4ecd6', rect(18, -44, 16, 10, 0), 0)
    for (const y of [-43, -39]) p.fill(dark, rect(-38, y, 12, 1.6, 0), 0)
    p.lines([[[4, -34], [9.4, -92]], [[20, -34], [13.6, -92]]], 1.3, steel)
    for (let i = 0; i < 6; i++) { const [a, b] = [i / 6, (i + 1) / 6]; p.lines([[[4 + a * 5.4, -34 - a * 58], [20 - b * 6.4, -34 - b * 58]], [[20 - a * 6.4, -34 - a * 58], [4 + b * 5.4, -34 - b * 58]]], 0.7, steel) }
    p.line([[-26, -47], [-52, -70]], 1.4, dark).fill('#f4ecd6', oval(-46, -50, 9, 2), 0)
    for (const x of [-32, 0, 30]) p.lens(x, 2, 22, 1.4, FOAM, 0.9)
  },
}

/** Clouds as they stand over a warm sea in the morning, their feet in the haze. */
const heap: Cut = {
  w: 700, h: 200, under: 6, sharp: 0.6,
  draw(p) {
    const heads = [[-250, -22, 46], [-196, -46, 52], [-134, -74, 56], [-78, -112, 54], [-22, -138, 50], [30, -110, 58], [-54, -64, 66], [92, -74, 60], [150, -48, 56], [212, -30, 48], [264, -14, 36], [18, -44, 70], [-300, -8, 30], [308, -6, 24]] as const
    const all = [...heads].sort((a, b) => a[1] - b[1])
    for (const [x, y, r] of all) p.fill('#c7e0e8', oval(x + r * 0.08, y + r * 0.04, r, r * 0.8), 0)
    for (const [x, y, r] of all) p.fill('#e6f2f1', oval(x, y + r * 0.02, r * 0.93, r * 0.73), 0).fill('#fffdf4', oval(x - r * 0.14, y - r * 0.12, r * 0.72, r * 0.54), 0)
    for (const [x, y, r] of all) p.line(oval(x - r * 0.04, y + r * 0.04, r * 0.66, r * 0.5, -2.7, -1.2), Math.max(1.4, r * 0.035), '#b9d6e0')
    p.wash([[0, HAZE + '00'], [0.7, HAZE + 'e0'], [1, HAZE]], [[-352, -74], [352, -74], [352, 8], [-352, 8]], undefined, undefined, 0)
  },
}

// On the water ----------------------------------------------------------------------------------

/** Six cousins on a yellow banana behind a jet ski, and the seventh. */
const banana = (up: boolean): Cut => ({
  w: 372, h: 78, under: 12,
  draw(p) {
    p.line(curve([[62, -9], [96, -8], [124, -14]], false, 4), 1.3, C.dark)
    // The jet ski.
    p.fill(FOAM, curve([[104, 3], [88, -10], [96, -20], [110, -10], [122, 3]], true, 4), 0)
    p.shape('#f4f0e2', curve([[112, 1], [110, -11], [126, -16], [142, -17], [156, -10], [172, -2], [164, 3]], true, 5), 1.6).fill('#d9523f', curve([[114, -3], [140, -7], [168, -2], [160, 2], [116, 2]], true, 4), 0)
      .line([[146, -15], [150, -25], [144, -27]], 2.2)
    p.shape(C.blue, curve([[124, -16], [128, -26], [140, -22], [144, -10], [138, -8], [133, -16]], true, 4), 1.4).shape('#f08a3c', curve([[123, -22], [123, -38], [129, -44], [136, -38], [135, -22]], true, 4), 1.5)
    limb(p, [[132, -37], [139, -30], [146, -27]], C.skin, 3, 1.3)
    head(p, 131, -50, 6.6, { look: 0.9 })
    // The banana.
    for (const [i, x] of [-118, -88, -58, -28, 2, 32].entries()) {
      const lift = up ? hash(i * 3) * 4 : 0
      p.at(x, -14 - lift, () => {
        limb(p, [[-3, -4], [8, -3], [8, 7]], C.skin, 3.6, 1.2)
        p.shape(i % 2 ? '#f08a3c' : '#ef7b34', curve([[-7, -4], [-8, -20], [-4, -25], [4, -25], [8, -20], [7, -4]], true, 4), 1.5).line([[0, -24], [0, -5]], 1.2, '#fff6e4').line([[-7, -13], [7, -13]], 1.6, '#3d3a44')
        const wave = up || i === 2
        limb(p, wave ? [[-6, -21], [-12, -27], [-11, -37]] : [[-6, -20], [-2, -11], [6, -8]], C.skin, 2.8, 1.2)
        limb(p, wave ? [[6, -21], [12, -28], [13, -38]] : [[6, -20], [10, -12], [8, -7]], C.skin, 2.8, 1.2)
        head(p, 0, -32, 6.6, { look: i === 2 ? -0.9 : 0.6, mouth: i === 4 ? 'oh' : 'laugh', hair: i === 3 ? '#6b4a30' : C.black })
        if (i === 1) nonLa(p, 0, -35, 13, -0.12)
      })
    }
    const skin = curve([[-146, -16], [-128, -14], [-60, -12], [20, -12], [54, -15], [68, -20], [66, -8], [48, 0], [-20, 3], [-110, 2], [-140, -6]], true, 6)
    p.shape('#f7cf3e', skin, 2).inside(skin, () => p.fill('#d99a2c', curve([[-150, -5], [-60, -3], [20, -4], [70, -12], [70, 8], [-150, 8]], true, 5), 0)).line(curve([[-136, -9], [-60, -7], [20, -7], [56, -12]], false, 5), 1.2, '#a8701e')
    // The seventh.
    p.at(-164, up ? -30 : -22, () => {
      p.shape('#f08a3c', curve([[-9, 8], [-10, -6], [-3, -10], [6, -6], [8, 8]], true, 4), 1.5)
      limb(p, [[-3, -8], [-6, -20], [-14, -26]], C.blue, 4, 1.3)
      limb(p, [[3, -7], [9, -18], [6, -28]], C.blue, 4, 1.3)
      limb(p, [[-7, 6], [-16, 4], [-20, -4]], C.skin, 2.8, 1.2)
      limb(p, [[7, 6], [15, 6], [20, 0]], C.skin, 2.8, 1.2)
      p.at(0, 14, () => head(p, 0, 0, 6.6, { mouth: 'oh' }), Math.PI)
    }, up ? 0.4 : 0.1)
    for (const [x, y, w, h] of [[-164, 4, 44, 7], [-96, 5, 90, 3], [0, 5, 110, 3], [140, 5, 80, 4], [84, 3, 50, 5]] as const) p.lens(x, y, w, h, FOAM, 0.95)
    for (let i = 0; i < 9; i++) p.dot(-182 + i * 4.6 + hash(i) * 4, -6 - hash(i * 3 + (up ? 1 : 0)) * (up ? 20 : 10), 1.2 + hash(i) * 1.2, FOAM)
  },
})

// On the beach behind the road ------------------------------------------------------------------

/** Pole, cloth and fringe. The origin is where it stands in the sand. */
function parasol(p: Print, x: number, h: number, w: number, a: string, b: string, tilt = 0): void {
  p.at(x, 0, () => {
    p.shape('#e8dcc4', rect(-1.8, -h + 8, 3.6, h - 6, 1), 1.4)
    const [k, top, rim] = [w / 2, -h, -h + w * 0.34]
    const edge = (u: number): Pt => [u * k, rim + (Math.abs(((u + 1) * 4) % 1) < 0.01 ? 0 : 3)]
    const dome = [...curve([[-k, rim], [-k * 0.72, top + w * 0.13], [0, top], [k * 0.72, top + w * 0.13], [k, rim]], false, 6), ...Array.from({ length: 17 }, (_, i) => edge(1 - i / 8))]
    p.fill(a, dome, 0.4)
    p.inside(dome, () => {
      for (const u of [-0.75, -0.25, 0.25, 0.75]) p.fill(b, [...curve([[0, top], [(u - 0.125) * k * 0.86, top + w * 0.13], [(u - 0.125) * k, rim + 6]], false, 4), ...curve([[(u + 0.125) * k, rim + 6], [(u + 0.125) * k * 0.86, top + w * 0.13], [0, top]], false, 4)], 0)
      p.fill('#2b4a6a40', curve([[k * 0.2, top - 4], [k * 0.5, top + w * 0.16], [k * 0.4, rim + 8], [k * 1.1, rim + 8], [k * 1.1, top - 4]], true, 4), 0)
    })
    p.line(dome, 1.8, C.black, true).dot(0, top - 2.6, 2.6).dot(0, top - 2.6, 1.4, b)
  }, tilt)
}

/** A deck chair of blue and white cloth, seen from the side. */
function chair(p: Print, x: number, cloth: string, flip = false): void {
  p.at(x, 0, () => {
    p.lines([[[-24, 0], [14, -24]], [[22, 0], [-14, -20]]], 3.6).lines([[[-24, 0], [14, -24]], [[22, 0], [-14, -20]]], 1.8, '#c98f52')
    p.shape(cloth, curve([[-34, -42], [-27, -46], [-14, -22], [4, -16], [26, -22], [28, -17], [6, -9], [-16, -14]], true, 5), 1.8)
    p.line(curve([[-30, -43], [-16, -18], [6, -12.6], [27, -19]], false, 5), 1.6, FOAM)
  }, 0, flip ? -1 : 1, 1)
}

const shade: Cut = {
  // Father has come to see the sea.
  w: 268, h: 134, under: 10,
  draw(p) {
    p.fill('#c79a5e90', oval(10, 2, 128, 7), 0)
    parasol(p, -66, 126, 118, '#e2503f', '#ffe9b8', -0.05)
    parasol(p, 62, 112, 108, '#2f86b5', '#fff8e6', 0.06)
    chair(p, -56, '#4f9fc4')
    // He sleeps under the paper. The news of this week can wait until next year.
    p.at(-56, 0, () => {
      p.shape('#fff6e4', curve([[-22, -27], [-12, -33], [6, -25], [4, -14], [-14, -17]], true, 4), 1.6)
      limb(p, [[4, -20], [18, -28], [30, -20]], '#6a7f92', 5.6, 1.4)
      limb(p, [[32, -20], [40, -22]], C.skin, 4, 1.4)
      head(p, -27, -40, 9, { mouth: 'asleep', look: 0.4 })
      p.at(-26, -44, () => void p.shape('#f6f1e2', [[-13, 4], [-2, -8], [14, 2], [3, 12]], 1.4).lines([[[-7, 3], [2, -4]], [[-3, 6], [6, -1]], [[1, 9], [10, 2]]], 0.8, '#8c8478'))
      limb(p, [[-8, -28], [-2, -18], [6, -20]], '#fff6e4', 4, 1.4)
    })
    p.shape('#6fae6a', oval(-4, -7, 7.6, 7), 1.6).line([[-2, -12], [3, -22]], 1.6, '#e2503f')
    // Her chair is empty, and so are her sandals: she went in.
    chair(p, 66, '#f0a24c', true)
    for (const x of [18, 27]) p.shape('#d86a8c', oval(x, -1, 4, 1.9), 1.2)
    p.shape('#f0c84a', oval(104, -11, 14, 11), 1.9).shape(SAND.dry, oval(104, -11, 6, 4.6), 1.5)
    for (const a of [0.5, 2, 3.6, 5.2]) p.line([[104 + Math.cos(a) * 7, -11 + Math.sin(a) * 5.4], [104 + Math.cos(a) * 13, -11 + Math.sin(a) * 10]], 2.8, '#e2503f')
  },
}

/** Nobody was at home to look after the kumquat tree, so it came along. It has the chair and the shade; he has the sun. */
const guest = (goat: boolean): Cut => ({
  w: 236, h: 134, under: 10,
  draw(p) {
    p.fill('#c79a5e90', oval(-6, 2, 108, 7), 0)
    parasol(p, -30, 126, 126, '#3f9a78', '#fff3c8', 0.04)
    chair(p, -34, '#e2503f')
    p.at(-32, -30, () => {
      p.at(0, 0, () => GIFT_ART.kumquat(p), 0.16, 0.58)
      // It burns easily.
      p.at(2, -14, () => void p.shape('#221a13', oval(-7, 0, 5.4, 4.4), 1).shape('#221a13', oval(7, 1, 5.4, 4.4), 1).line([[-2, -0.6], [2, 0]], 1.8).dot(-9, -1.6, 1.2, '#9dbfc0').dot(5, -0.6, 1.2, '#9dbfc0'), 0.1)
    })
    p.shape('#6fae6a', oval(8, -7, 7, 6.6), 1.5).line([[8, -12], [2, -26]], 1.5, '#e2503f')
    p.at(62, 0, () => {
      // Red as a prawn, and content.
      const skin = '#e98f6a'
      limb(p, [[-2, -10], [-22, -20], [-34, -2]], skin, 5.4, 1.6)
      limb(p, [[4, -9], [-12, -24], [-22, -3]], skin, 5.4, 1.6)
      p.shape('#2f86b5', curve([[-10, -2], [-14, -13], [0, -18], [14, -12], [14, -1]], true, 4), 1.7)
      p.shape(skin, curve([[-9, -12], [-11, -34], [-5, -42], [8, -42], [13, -34], [12, -12]], true, 4), 1.8)
      limb(p, goat ? [[-8, -36], [-20, -46], [-30, -56]] : [[-8, -36], [-20, -28], [-28, -18]], skin, 4.6, 1.5)
      limb(p, [[11, -36], [21, -22], [20, -3]], skin, 4.6, 1.5)
      head(p, 1, -53, 10.4, { look: goat ? 0.2 : -0.7, mouth: goat ? 'laugh' : 'calm' })
      p.shape('#fff6e4', curve([[-12, -57], [-9, -65], [1, -68], [11, -65], [13, -57], [1, -60]], true, 4), 1.5)
    })
  },
})

/** He has worked by the sea for eight years. She is seventy, from the hills, and this is the first time she sees it. */
const mother = (turned: boolean): Cut => ({
  w: 176, h: 100, under: 14,
  draw(p) {
    for (const [x, w] of [[-20, 70], [28, 80]] as const) p.lens(x, 1, w, 4, FOAM, 0.9)
    // Their shoes stand in the dry, side by side.
    for (const [x, c] of [[-74, '#7a4a30'], [-66, '#7a4a30'], [-56, '#d86a8c'], [-49, '#d86a8c']] as const) p.shape(c, oval(x, 5, 3.2, 1.7), 1)
    const hands: Pt = [0.5, 0.42]
    body(p, { x: -22, h: 70, coat: '#8a5a9c', dots: '#f0c6dc', legs: '#2d2a33', hem: 0.18, back: !turned, bun: true, hair: '#cfc8ba', look: turned ? -0.6 : 0, mouth: 'laugh', left: turned ? [[-0.2, 0.72], [-0.12, 0.86]] : [[-0.22, 0.86], [-0.36, 1.06]],
      right: [[0.24, 0.6], [hands[0] * 0.72, hands[1]]] })
    body(p, { x: 26, h: 88, coat: '#3f86b5', legs: '#54606b', hem: 0.2, back: !turned, look: turned ? -0.8 : 0, mouth: 'smile', left: [[-0.18, 0.56], [-0.26, 0.335]], right: turned ? undefined : [[0.16, 0.6], [0.1, 0.46]],
      ...(!turned && { over: () => void p.shape('#d9a24c', curve([[15, -47], [15, -68], [26, -72], [37, -68], [37, -47], [26, -44]], true, 4), 1.6).line([[18, -57], [34, -57]], 1.3) }) })
    for (const [x, w] of [[-24, 34], [27, 40], [60, 50]] as const) p.lens(x, 2.6, w, 2.6, FOAM, 0.95)
  },
})

// Roadside --------------------------------------------------------------------------------------

/** One little cake: yellow with turmeric, crisp at the rim, a prawn on top. */
const cake = (p: Print, x: number, y: number, r: number): void => void p.shape('#f2bf3c', oval(x, y, r, r * 0.52), 1.3).fill('#fbe08a', oval(x - 0.4, y - 0.6, r * 0.6, r * 0.28), 0)
  .line(curve([[x - r * 0.45, y - 0.4], [x, y - r * 0.42], [x + r * 0.42, y - 0.2]], false, 4), 2.2, '#e8603c')

const stall = (goat: boolean): Cut => ({
  // BÁNH KHỌT. One lifts them out while they still sing.
  w: 396, h: 206, under: 8,
  draw(p) {
    for (const x of [-118, 96]) p.shape('#8a5a34', rect(x - 3.4, -188, 6.8, 188, 1), 2)
    p.shape('#fff8e6', [[-112, -200], [92, -203], [94, -164], [-110, -162]], 2.4).lines([[[-105, -195.6], [85, -198.6]], [[-103, -166.4], [87, -168.4]]], 1.6, '#c8402a')
    p.at(-9, -181.4, () => p.text('BÁNH KHỌT', 0, -0.4, 24, '#c8402a'), -0.012)
    const cloth: Pt[] = [[-134, -140], [-112, -162], [92, -162], [116, -140]]
    const hem = Array.from({ length: 41 }, (_, i): Pt => [116 - i * 6.25, -140 + 7 * Math.abs(Math.sin((i / 40) * Math.PI * 10))])
    p.fill('#f7e3b2', [...cloth, ...hem], 0.5)
    p.inside([...cloth, ...hem], () => { for (let i = 0; i < 10; i += 2) p.fill('#2f86b5', [[-112 + i * 20.4, -164], [-91.6 + i * 20.4, -164], [-109 + i * 25, -128], [-134 + i * 25, -128]], 0) })
    p.line([...cloth, ...hem], 2.2, C.black, true)
    // She behind her pans.
    p.at(-34, -26, () => {
      p.shape('#d86a8c', curve([[-21, 0], [-22, -50], [-13, -66], [13, -66], [22, -50], [21, 0]], true, 5), 2.2)
      for (let i = 0; i < 12; i++) p.dot(-16 + hash(i * 3) * 32, -10 - hash(i * 7) * 48, 2.2, '#ffe3ea')
      p.shape('#fff8e6', curve([[-14, -46], [-16, 0], [16, 0], [14, -46], [0, -42]], true, 4), 1.8)
      const [lx, ly] = goat ? [-40, -58] : [-34, -26]
      limb(p, [[-17, -54], [-32, -44], [lx, ly]], '#d86a8c', 8.4)
      limb(p, goat ? [[17, -54], [32, -40], [34, -24]] : [[17, -54], [32, -44], [40, -30]], '#d86a8c', 8.4)
      p.dot(goat ? 34 : 40, goat ? -22 : -28, 5.6).dot(goat ? 34 : 40, goat ? -22 : -28, 4, C.skin)
      // The lid goes up, and stays up.
      p.at(lx, ly - 4, () => void p.shape('#b9c4c4', curve([[-13, 2], [-10, -7], [0, -10], [10, -7], [13, 2]], false, 5).concat([[-13, 2]]), 1.8).dot(0, -11, 2.4), goat ? -0.5 : -0.1).dot(lx, ly, 5.6).dot(lx, ly, 4, C.skin)
      head(p, goat ? -1 : 1, -83, 14.6, { look: goat ? -0.4 : 0.5, mouth: goat ? 'oh' : 'smile', hair: '#2a2320' })
      p.shape('#2a2320', oval(goat ? 11 : -12, -92, 6.4), 1.6)
    })
    // The table.
    p.shape('#a56c3c', rect(-124, -48, 214, 8, 1), 2.2)
    for (const x of [-114, 78]) p.shape('#8a5a34', rect(x - 3.4, -40, 7, 40, 1), 2)
    p.shape('#f7e3b2', [[-104, -40], [68, -40], [66, -10], [-102, -10]], 2).text('TÔM TƯƠI · 27 TẾT CÒN BÁN', -18, -24.4, 12.4, '#2f6483')
    // Two cast-iron pans, and how many are left.
    for (const [x, n] of [[-72, 7], [6, 8]] as const) {
      p.shape('#3c3a40', curve([[x - 34, -56], [x - 30, -48], [x + 30, -48], [x + 34, -56], [x, -63]], true, 4), 2)
      for (let i = 0; i < n; i++) cake(p, x - 24 + (i % 4) * 16 - (i > 3 ? -8 : 0), i > 3 ? -53.4 : -59, 7)
    }
    // Leaves to wrap them in: half a field.
    for (let i = 0; i < 15; i++) {
      const [x, y] = [46 + hash(i) * 36, -52 - hash(i * 3) * 17]
      p.shape(i % 3 ? '#79ab54' : '#a8c866', curve([[x - 9, y + 4], [x - 5, y - 6], [x + 5, y - 8], [x + 10, y], [x + 2, y + 5]], true, 4), 1.4)
    }
    // Two who have eaten twenty each, and have not said a word.
    for (const [x, coat, look, h] of [[134, '#3f9a78', -1, 1], [174, '#f0a24c', -1, 0.88]] as const) p.at(x, 0, () => {
      p.shape('#d9523f', [[-13, -22], [13, -22], [16, 0], [10, 0], [8, -14], [-8, -14], [-10, 0], [-16, 0]], 1.9)
      limb(p, [[-4, -28], [-24, -30], [-22, -5]], x > 150 ? '#54606b' : C.blue, 8)
      p.shape(C.skin, oval(-26, -2.6, 7, 2.8), 1.5)
      p.shape(coat, curve([[-14, -22], [-15, -48], [-8, -62], [8, -62], [15, -48], [14, -22]], true, 5), 2.1)
      const turn = goat && x < 150
      head(p, turn ? -1 : -3, -78, 14, { look: turn ? 0.3 : look, mouth: x > 150 ? 'calm' : goat ? 'oh' : 'smile', hair: x > 150 ? '#4a3428' : C.black })
      // Cheeks full.
      if (x > 150) p.dot(-11, -72, 4, '#e8a08a')
      limb(p, [[-10, -54], [-24, -44], turn ? [-30, -48] : [-20, -64]], coat, 6.6)
      cake(p, turn ? -32 : -21, turn ? -52 : -68, 6)
    }, 0, h)
    // Their dog has hope.
    p.at(-164, 0, () => {
      p.line(curve([[-14, -8], [-24, -14], [-22, -24]], false, 4), 6).line(curve([[-14, -8], [-24, -14], [-22, -24]], false, 4), 3, '#e8c48a')
      p.shape('#e8c48a', curve([[-16, 0], [-15, -18], [-3, -30], [8, -26], [12, -10], [14, 0]], true, 5), 2)
      p.at(6, -36, () => void p.shape('#e8c48a', curve([[-10, 4], [-8, -8], [2, -10], [14, -3], [15, 3], [4, 8]], true, 4), 1.9).shape('#a5713e', curve([[-9, -6], [-14, 4], [-9, 9], [-5, 0]], true, 4), 1.5).dot(14.6, -1, 2).dot(4, -3, 1.4)
        .line([[8, 6], [13, 5]], 1.2), goat ? -0.5 : -0.2)
    })
  },
})

const HULL: Path = [...curve([[-176, -118], [-160, -78], [-138, -44], [-104, -26], [120, -26], [158, -38], [180, -92]], false, 6), ...curve([[180, -92], [120, -84], [30, -78], [-60, -84], [-124, -100], [-176, -118]], false, 6)]
const vessel: Cut = {
  // Before New Year the boat gets a new coat, like everybody in the family. It is half dressed.
  w: 392, h: 196, under: 6,
  draw(p) {
    for (const x of [-96, 0, 104]) p.lines([[[x - 16, 0], [x + 12, -34]], [[x + 16, 0], [x - 12, -34]]], 7).lines([[[x - 16, 0], [x + 12, -34]], [[x + 16, 0], [x - 12, -34]]], 4, '#a56c3c')
    p.shape('#fff3da', rect(70, -146, 74, 66, 1), 2.2).fill('#c9b89c', [[118, -145], [143, -145], [143, -82], [114, -82], [122, -112]], 0.3).shape('#e2503f', [[60, -146], [66, -156], [148, -156], [154, -146]], 2)
    for (const x of [80, 104]) p.shape('#5f94a8', rect(x, -134, 17, 18, 1), 1.7)
    p.line([[30, -80], [30, -190]], 5).line([[30, -80], [30, -190]], 2.6, '#a56c3c').line(curve([[30, -186], [-60, -138], [-168, -116]], false, 6), 1.2)
    for (let i = 1; i < 8; i++) { const [x, y] = [30 - i * 23, -186 + i * 9.6 + 9 * Math.sin((i / 8) * Math.PI)]; p.shape(['#e2503f', '#f2c14e', '#fff6e4'][i % 3]!, [[x - 6, y], [x + 6, y - 3], [x + 1, y + 11]], 1.2) }
    p.fill('#8fa9a8', HULL, 0.6)
    p.inside(HULL, () => {
      // Old and salty on the right, new on the left. The edge is as far as he has got.
      for (let i = 0; i < 16; i++) p.fill(i % 2 ? '#a9bdb6' : '#76908f', oval(30 + hash(i) * 150, -40 - hash(i * 3) * 44, 6 + hash(i * 5) * 12, 3), 0)
      p.fill('#2f86bf', curve([[-190, -130], [8, -100], [16, -76], [6, -58], [18, -40], [8, -20], [-190, -20]], true, 5), 0)
      p.fill('#1f6496', curve([[-190, -60], [-120, -54], [-40, -44], [14, -44], [8, -20], [-190, -20]], true, 5), 0)
      p.fill('#c8402a', curve([[-190, -130], [-122, -112], [-128, -80], [-116, -58], [-122, -20], [-200, -20]], true, 5), 0)
      p.line(curve([[-172, -103], [-122, -88], [-60, -73], [10, -68]], false, 6), 5, '#f7d04a')
      for (const y of [-40, -56]) p.line(curve([[176, y - 14], [120, y - 4], [0, y], [-110, y - 4], [-150, y - 14]], false, 6), 1.1)
    })
    p.line(HULL, 2.8, C.black, true).line(curve([[-178, -120], [-124, -102], [-60, -86], [30, -80], [120, -86], [182, -94]], false, 6), 7.4).line(curve([[-178, -120], [-124, -102], [-60, -86], [30, -80], [120, -86], [182, -94]], false, 6), 4.2, '#f2c14e')
    p.text('BV 28-12 TS', -52, -51, 17, '#fff6e4')
    // Down here in the south their eyes are round, on red.
    p.shape(C.white, oval(-139, -78, 14, 13), 2).dot(-135, -78, 7.4).dot(-132, -81, 2.4, C.white)
  },
}

/** Painter and dog. One of them did not keep still. */
const brush = (goat: boolean): Cut => ({
  w: 150, h: 158, under: 6,
  draw(p) {
    p.shape('#d9a24c', rect(-34, -26, 50, 26, 1), 2.1).line([[-34, -13], [16, -13]], 1.4)
    p.at(-9, -26, () => {
      body(p, { h: 122, coat: '#fff6e4', legs: '#54606b', hem: 0.17, look: goat ? 0.9 : -0.9, mouth: goat ? 'oh' : 'smile', left: goat ? [[-0.2, 0.62], [-0.3, 0.5]] : [[-0.2, 0.72], [-0.33, 0.62]], right: [[0.19, 0.6], [0.27, 0.46]],
        over: () => { for (const [x, y, r] of [[-6, -70, 4], [8, -62, 3], [2, -84, 3.4], [-10, -88, 2.4]] as const) p.dot(x, y, r, '#2f86bf') } })
      p.shape('#fff3c4', curve([[-14, -114], [-11, -124], [0, -128], [11, -124], [14, -114], [0, -118]], true, 4), 1.7).dot(5, -121, 2.6, '#2f86bf')
      const [bx, by] = goat ? [-37, -60] : [-40, -75]
      p.line([[bx, by], [bx - 14, by - (goat ? 0 : 8)]], 5).line([[bx, by], [bx - 14, by - (goat ? 0 : 8)]], 2.6, '#c98f52').shape('#2f86bf', rect(bx - 21, by - (goat ? 5 : 14), 9, 11, 1), 1.5)
      if (goat) p.shape('#2f86bf', curve([[bx - 20, by + 6], [bx - 17, by + 18], [bx - 14, by + 6]], true, 4), 1)
      p.shape('#c9ced0', [[24, -58], [44, -58], [42, -40], [26, -40]], 1.8).fill('#2f86bf', oval(34, -58, 9, 2.8), 0).line(curve([[25, -58], [34, -72], [43, -58]], false, 4), 1.3)
    })
    p.at(50, 0, () => {
      const [coat, tail] = ['#f3ead6', curve(goat ? [[16, -20], [25, -30], [22, -38]] : [[16, -20], [26, -22], [30, -30]], false, 4)]
      p.line(tail, 6).line(tail, 3, coat)
      for (const x of [-10, -4, 9, 15]) limb(p, [[x, -14], [x, -2]], coat, 4, 1.4)
      const back = curve([[-15, -12], [-16, -25], [0, -27], [16, -26], [20, -14], [2, -11]], true, 5)
      p.shape(coat, back, 2).inside(back, () => p.fill('#2f86bf', [[-1, -30], [9, -30], [11, -8], [1, -8]], 0)).line(back, 1.8, C.black, true)
      p.at(-17, -30, () => void p.shape(coat, curve([[-13, 2], [-12, -5], [-2, -9], [8, -6], [8, 4], [-2, 7]], true, 4), 1.9).shape('#b98a5a', curve([[2, -7], [9, -8], [11, 3], [5, 3]], true, 4), 1.4).dot(-12.6, -2, 2).dot(-3.4, -2.6, 1.4), goat ? 0.4 : 0)
    })
  },
})

/** An inner tube, hanging or lying. */
const ring = (p: Print, x: number, y: number, r: number, colour: string, stripe: string | undefined, squash = 1): void => {
  p.shape(colour, oval(x, y, r, r * squash), 2.1)
  if (stripe) for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4; p.line([[x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56 * squash], [x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94 * squash]], r * 0.2, stripe) }
  p.line(oval(x, y, r * 0.78, r * 0.78 * squash, 3.4, 4.6), Math.max(1.4, r * 0.07), '#ffffffa0')
}
const TUBES = [['#f2c14e', '#e2503f'], ['#e58aa0', '#fff6e4'], ['#2f86b5', '#fff6e4'], ['#4f9a68', '#f7e3b2'], ['#f08a3c', '#fff6e4']] as const

const rental: Cut = {
  // CHO THUÊ PHAO. The cat is not for hire.
  w: 268, h: 192, under: 8,
  draw(p) {
    for (const x of [-116, 34]) p.line([[x, 0], [x + 2, -142]], 8).line([[x, 0], [x + 2, -142]], 4.6, '#c98f52')
    p.line([[-128, -138], [46, -141]], 8).line([[-128, -138], [46, -141]], 4.6, '#c98f52')
    p.shape('#fff8e6', [[-104, -188], [24, -190], [26, -150], [-103, -149]], 2.3).text('CHO THUÊ', -39.6, -178, 17, '#2f6483').text('PHAO', -39.6, -160, 20, '#c8402a')
    for (const [i, [x, y, r]] of ([[-88, -104, 27], [-34, -100, 30], [16, -108, 24]] as const).entries()) {
      const [a, b] = TUBES[i]!
      p.line([[x, -138], [x, y - r]], 2.4, '#8a5a34')
      ring(p, x, y, r, a, b)
      // The hole is a hole: what is behind it is the sea.
      p.shape('#8ed6cd', oval(x, y, r * 0.5), 1.9)
    }
    // The black ones come out of lorries, and are the best.
    for (let i = 0; i < 6; i++) p.shape(i % 2 ? '#3a3940' : '#46454e', curve([[48, -14 - i * 14], [50, -3 - i * 14], [86, 0 - i * 14], [122, -3 - i * 14], [124, -14 - i * 14], [120, -17 - i * 14], [86, -20 - i * 14], [52, -17 - i * 14]], true, 4), 2)
      .line(curve([[54, -11 - i * 14], [70, -7 - i * 14], [84, -6.4 - i * 14]], false, 4), 1.4, '#8a8992')
    p.at(86, -86, () => {
      const fur = '#e8903c'
      p.shape(fur, curve([[-24, 0], [-26, -13], [-8, -22], [14, -20], [27, -10], [24, 1]], true, 5), 2)
      for (const x of [2, 10, 18]) p.line(curve([[x, -20], [x + 3, -13], [x + 1, -7]], false, 4), 2.2, '#b5602a')
      p.shape(fur, curve([[-34, -6], [-34, -16], [-31, -24], [-26, -18], [-20, -18], [-15, -24], [-12, -14], [-14, -4], [-24, 0]], true, 4), 1.9)
      p.lines([[[-31, -10], [-27, -10]], [[-20, -10], [-16, -10]], curve([[-26, -6], [-24, -4.6], [-22, -6]], false, 3)], 1.3)
      p.line(curve([[24, -4], [36, 4], [32, 20], [37, 27]], false, 5), 7).line(curve([[24, -4], [36, 4], [32, 20], [37, 27]], false, 5), 3.8, fur)
    })
    // Two boards against the rack.
    for (const [x, c] of [[-122, '#8a5a9c'], [-108, '#3f9a78']] as const) p.at(x, 0, () => p.shape(c, curve([[-9, 0], [-13, -26], [-10, -56], [0, -66], [10, -56], [13, -26], [9, 0]], true, 5), 2).line([[0, -58], [0, -6]], 2, '#fff6e4'), 0.1)
  },
}

/** He is somewhere in there. */
const walker = (step: 0 | 1): Cut => ({
  w: 156, h: 186, under: 6,
  draw(p) {
    const stride: readonly Path[] = step ? [[[-4, -56], [-20, -30], [-32, -6]], [[4, -56], [18, -32], [24, -4]]] : [[[-4, -56], [-8, -30], [-14, -5]], [[4, -56], [8, -28], [4, -4]]]
    for (const path of stride) {
      const [x, y] = path.at(-1)!
      limb(p, path, C.skin, 9)
      limb(p, path.slice(0, 2), '#54606b', 12)
      p.shape('#e2503f', curve([[x - 7, y + 4], [x - 6, y - 2], [x + 6, y - 1], [x + 13, y + 3]], true, 3), 1.5)
    }
    for (const [i, y] of [-58, -80, -102, -122].entries()) {
      const [a, b] = TUBES[(i + 1) % 5]!
      const r = 42 - i * 3.4
      const roll = curve([[-r, y], [-r * 0.94, y - 11], [0, y - 15], [r * 0.94, y - 11], [r, y], [r * 0.94, y + 9], [0, y + 13], [-r * 0.94, y + 9]], true, 5)
      p.fill(a, roll, 0.4).inside(roll, () => { for (const u of [-0.66, -0.06, 0.52]) p.fill(b, [[u * r - 5, y - 18], [u * r + 5, y - 18], [u * r * 1.05 + 6, y + 16], [u * r * 1.05 - 4, y + 16]], 0) }).line(roll, 2.2, C.black, true)
      p.line(curve([[-r * 0.9, y - 5], [-r * 0.4, y - 10], [0, y - 11]], false, 4), 1.8, '#ffffffb0')
    }
    // A pair of eyes and a hat.
    head(p, 4, -144, 13.6, { look: 0.8, mouth: 'calm' })
    p.shape(TUBES[4][0], curve([[-30, -136], [-26, -145], [4, -147], [36, -144], [40, -135], [34, -128], [4, -124], [-24, -128]], true, 5), 2.2).line(curve([[-24, -138], [0, -141.6]], false, 3), 1.8, '#ffffffb0')
    nonLa(p, 4, -151, 30, 0.06)
    // One on the head as well: the last one always fits.
    p.shape(TUBES[0][0], curve([[-24, -166], [-20, -175], [4, -178], [28, -175], [32, -166], [26, -159], [4, -156], [-18, -159]], true, 5), 2.1).fill(TUBES[0][1], [[-11, -174.4], [-4, -175.4], [-5, -158.6], [-12, -159.8]], 0).fill(TUBES[0][1], [[14, -175.4], [21, -174.4], [22, -160], [15, -158.6]], 0)
  },
})

const orchard: Cut = {
  // Six trees on one small motorbike. Somewhere in there somebody is singing.
  w: 296, h: 246, under: 4,
  draw(p) {
    p.at(0, -30, () => {
      p.at(-62, 0, () => wheel(p))
      p.at(63, 0, () => wheel(p))
      p.at(-108, -92, () => GIFT_ART.kumquat(p), -0.05, 1.05)
      p.at(-50, -88, () => GIFT_ART.kumquat(p), 0.04, 0.98)
      p.at(-84, -166, () => GIFT_ART.kumquat(p), 0.03, 0.94)
      bike(p, { ...STRANGER, jacket: '#3f9a78', helmet: '#e58aa0', trim: '#2f86b5' })
      p.line([[-118, -40], [-20, -40]], 6).line([[-118, -40], [-20, -40]], 3.4, '#a56c3c').line([[-22, -42], [-90, -128]], 2.2, '#e2503f').line([[-128, -44], [-84, -126]], 2.2, '#e2503f')
      p.at(94, -78, () => GIFT_ART.kumquat(p), 0.05, 0.7)
    })
  },
}

const wall: Cut = {
  // Beach morning glory, a crab's front door, and what the wind has left there.
  w: 206, h: 32, under: 6,
  draw(p) {
    p.lines([curve([[-98, 1], [-60, -7], [-20, -3], [20, -8]], false, 5), curve([[98, 2], [70, -5], [40, -2], [10, -6]], false, 5)], 2, '#6f8a4a')
    for (let i = 0; i < 26; i++) {
      const x = -92 + hash(i * 3.3) * 184
      const r = 5.4 + hash(i) * 4
      const y = -3 - hash(i * 5) * 16 * Math.cos((x / 98) * 1.4)
      p.at(x, y, () => p.shape(hash(i * 1.7) > 0.45 ? '#8fbf5c' : '#4f9160', curve([[0, r], [-r * 1.15, r * 0.1], [-r * 0.75, -r * 0.85], [0, -r * 0.35], [r * 0.75, -r * 0.85], [r * 1.15, r * 0.1]], true, 4), 1.5), (hash(i * 7) - 0.5) * 1.6)
    }
    for (const [x, y, s] of [[-58, -15, 1], [-10, -21, 1.15], [34, -15, 0.95], [72, -12, 0.8]] as const) p.at(x, y, () => void p.shape('#d58ad0', curve([[-7, -4], [-3, -8], [3, -8], [7, -4], [3, 2], [0, 6], [-3, 2]], true, 4), 1.5).dot(0, -3, 2, '#fff0fa'), 0, s)
  },
}

// In the sea ------------------------------------------------------------------------------------

/** Foam round whatever sits in the water. */
const wet = (p: Print, x: number, y: number, w: number): void => void p.lens(x, y, w, 4.6, FOAM, 0.95).lens(x + w * 0.1, y + 5, w * 0.6, 2.4, '#d6f4ec', 0.9)

const convoy: Cut = {
  // The road is full, so they go home by sea. The tree has a tube of its own.
  w: 520, h: 100, under: 22,
  draw(p) {
    const rope = (a: Pt, b: Pt): void => void p.line(curve([a, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 9], b], false, 5), 2.6).line(curve([a, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 9], b], false, 5), 1, '#f0d49a')
    const tube = (x: number, r: number, i: number, sit: () => void): void => {
      const [a, b] = TUBES[i]!
      p.shape(a, curve([[x - r, -8], [x - r * 0.9, -19], [x, -23], [x + r * 0.9, -19], [x + r, -8], [x, -2]], true, 5), 2)
      sit()
      const front = curve([[x - r, -9], [x - r * 0.92, -1], [x - r * 0.5, 6], [x, 8], [x + r * 0.5, 6], [x + r * 0.92, -1], [x + r, -9], [x + r * 0.5, -5], [x, -3.4], [x - r * 0.5, -5]], true, 5)
      p.shape(a, front, 2.2).inside(front, () => { for (const u of [-0.7, -0.1, 0.5]) p.line([[x + u * r, -8], [x + u * r * 1.05, 10]], r * 0.24, b) }).line(front, 2, C.black, true)
      p.line(curve([[x - r * 0.84, -3], [x - r * 0.4, 1.4], [x, 2.4]], false, 4), 1.8, '#ffffffa0')
      wet(p, x, 9, r * 2.5)
    }
    // Father pulls. In his teeth is the end of the rope, on his head the car keys.
    p.at(208, 0, () => {
      limb(p, [[-12, -8], [-26, -14], [-40, -8]], C.skin, 7)
      p.shape(C.skin, curve([[-26, -2], [-16, -15], [4, -15], [16, -4], [4, 5], [-18, 5]], true, 5), 2)
      limb(p, [[4, -9], [20, -26], [36, -12]], C.skin, 6.6)
      head(p, 12, -25, 12, { look: 0.9, mouth: 'calm' })
      p.shape('#f2c14e', curve([[2, -34], [10, -40], [22, -35], [12, -32]], true, 4), 1.4)
      wet(p, 4, 6, 88)
    })
    rope([194, -18], [146, -8])
    rope([82, -8], [34, -8])
    rope([-34, -8], [-88, -8])
    // Grandmother, as dry as at home.
    tube(114, 35, 1, () => {
      p.shape('#8a5a9c', curve([[-19, -6], [-20, -34], [-11, -46], [11, -46], [20, -34], [19, -6]].map(([x, y]): Pt => [x! + 114, y!]), true, 5), 2)
      for (let i = 0; i < 9; i++) p.dot(100 + hash(i * 3) * 28, -12 - hash(i * 7) * 28, 1.8, '#f0c6dc')
      limb(p, [[128, -38], [138, -26], [126, -18]], '#8a5a9c', 6).dot(126, -18, 4.6).dot(126, -18, 3.2, C.skin)
      limb(p, [[100, -38], [90, -28], [92, -16]], '#8a5a9c', 6).dot(92, -16, 4.6).dot(92, -16, 3.2, C.skin)
      head(p, 114, -58, 12, { look: 0.5, hair: '#d6cebd', mouth: 'smile' })
      nonLa(p, 114, -64, 28, 0.05)
    })
    // The tree, with the best tube of all.
    tube(0, 40, 0, () => { p.at(0, -39, () => GIFT_ART.kumquat(p), 0.04, 0.8) })
    tube(-122, 32, 2, () => {
      p.shape('#f2c14e', curve([[-138, -6], [-139, -28], [-131, -38], [-113, -38], [-105, -28], [-106, -6]], true, 5), 2)
      limb(p, [[-109, -32], [-98, -44], [-92, -58]], C.skin, 5.4)
      limb(p, [[-135, -32], [-146, -44], [-150, -58]], C.skin, 5.4)
      head(p, -122, -50, 12, { look: 0.3, mouth: 'laugh' })
      p.shape('#2f86b5', rect(-133, -56, 9, 7, 3), 1.5).shape('#2f86b5', rect(-121, -56, 9, 7, 3), 1.5).line([[-124, -53], [-121, -53]], 1.5)
    })
    rope([-154, -8], [-196, -10])
    // The dog did not want to be left behind either.
    p.at(-218, 0, () => {
      const fur = '#d99a5a'
      p.shape(fur, curve([[-28, 2], [-24, -8], [0, -10], [10, -4], [8, 4]], true, 4), 1.9).line(curve([[-26, -4], [-36, -10], [-38, -20]], false, 4), 6).line(curve([[-26, -4], [-36, -10], [-38, -20]], false, 4), 3, fur)
      p.shape(fur, curve([[-4, -4], [-4, -18], [6, -24], [18, -18], [27, -13], [24, -7], [10, -4]], true, 5), 2).shape('#94582f', curve([[0, -21], [-7, -14], [-5, -6], [3, -12]], true, 4), 1.6).dot(27, -13, 2.2).dot(11, -16, 1.5).line(curve([[14, -9], [20, -8], [24, -10]], false, 3), 1.3)
      wet(p, -2, 4, 74)
    })
  },
}

/** Four who jump over every wave, and one who has come to stand in the sea. */
const jumpers = (up: boolean): Cut => ({
  w: 356, h: 118, under: 16,
  draw(p) {
    const friends: readonly (readonly [number, string, string | undefined, boolean, Mouth])[] = [[-138, '#e2503f', undefined, false, 'laugh'], [-72, '#f2c14e', '#e8903c', true, 'laugh'], [74, '#3f9a78', '#fff6e4', false, 'oh'], [138, '#e58aa0', undefined, true, 'laugh']]
    for (const [i, [x, coat, stripes, long, mouth]] of friends.entries()) {
      const lift = up ? 13 + hash(i) * 6 : 0
      const arms: Pick<Body, 'left' | 'right'> = up ? { left: [[-0.25, 0.86], [-0.27, 1.02]], right: [[0.25, 0.86], [0.27, 1.02]] } : { left: [[-0.22, 0.66], [-0.31, 0.56]], right: [[0.22, 0.66], [0.31, 0.56]] }
      p.at(x, 34 - lift, () => body(p, { h: 104, coat, ...(stripes && { stripes }), legs: ['#54606b', C.blue, '#2d2a33', '#8a5a9c'][i]!, hem: 0.28, long, look: x < 0 ? 0.3 : -0.3, mouth: up ? mouth : 'smile', bare: i !== 3, ...arms }))
    }
    // She wears what she always wears. The wave can go round her.
    p.at(0, 30, () => body(p, { h: 100, coat: '#6b8f8a', legs: '#2d2a33', hair: '#d6cebd', look: 0, mouth: 'calm', hat: 2.5, left: [[-0.19, 0.62], [0.05, 0.6]], right: [[0.19, 0.6], [-0.05, 0.55]] }))
    const swell = up ? 7 : 0
    const water = [...curve([[-178, 20], [-150, 2 - swell], [-104, 6], [-60, -2 - swell], [-20, 4], [30, 2 - swell], [78, 6], [128, -1 - swell], [178, 20]], false, 6)]
    p.fill('#5cc6bd', water, 0).line(water, 5, FOAM)
    for (let i = 0; i < 12; i++) p.lens(-150 + i * 27, 10 + hash(i) * 6, 30 + hash(i * 3) * 20, 2.6, FOAM, 0.9)
    if (up) for (let i = 0; i < 20; i++) p.dot(-164 + hash(i * 3) * 328, -4 - hash(i * 7) * 24, 1.3 + hash(i) * 1.8, FOAM)
  },
})

/** Two hands, a stick and the whole beach to write on. */
const letter = (goat: boolean): Cut => ({
  w: 370, h: 78, under: 10,
  draw(p) {
    // "Mum, I am coming home!" It has to dry before the wave gets there.
    p.at(-42, -57, () => {
      p.at(1.4, 1.8, () => p.text('MẸ ƠI, CON VỀ!', 0, 0, 36, '#fff0c4'), 0, 1, 0.82)
      p.at(0, 0, () => p.text('MẸ ƠI, CON VỀ!', 0, 0, 36, '#a8743e'), 0, 1, 0.82)
    })
    p.line(curve([[88, -45], [98, -42], [108, -40]], false, 3), 4.6).line(curve([[88, -45], [98, -42], [108, -40]], false, 3), 2.4, '#c98f52')
    p.at(142, 0, () => {
      limb(p, [[-2, -10], [-20, -30], [-30, -6]], '#54606b', 7.6, 1.8)
      limb(p, [[8, -8], [-8, -32], [-15, -4]], '#54606b', 7.6, 1.8)
      for (const x of [-33, -18]) p.shape(C.skin, oval(x, -3, 6, 2.6), 1.4)
      p.shape('#e2503f', curve([[-14, -4], [-13, -34], [-6, -44], [9, -44], [17, -34], [18, -4]], true, 5), 2)
      head(p, goat ? 3 : -1, -59, 12.6, { look: goat ? 0.5 : -0.9, mouth: goat ? 'laugh' : 'smile' })
      limb(p, goat ? [[-9, -38], [-16, -24], [-8, -18]] : [[-9, -38], [-24, -40], [-34, -52]], '#e2503f', 5.8, 1.7)
      const [hx, hy] = goat ? [-8, -20] : [-35, -54]
      p.at(hx, hy, () => void p.shape('#2c2f45', rect(-4, -9, 8, 16, 1.4), 1.4).fill('#bfe6ea', rect(-2.6, -7, 5.2, 11, 0), 0), goat ? 1.2 : -0.2)
      p.dot(hx + 2, hy + 4, 4.4).dot(hx + 2, hy + 4, 3, C.skin)
      limb(p, goat ? [[14, -38], [27, -50], [30, -66]] : [[14, -38], [26, -24], [24, -5]], '#e2503f', 5.8, 1.7).dot(goat ? 30 : 24, goat ? -68 : -4, 4.4).dot(goat ? 30 : 24, goat ? -68 : -4, 3, C.skin)
      p.lens(0, 3, 90, 4, FOAM, 0.95)
    })
  },
})

/** Whoever is out there, up to the neck. Everybody has kept something on: a hat, a shirt, the good earrings. */
const bathers: Cut = {
  w: 330, h: 34, under: 8,
  draw(p) {
    for (const [i, [x, y, kind]] of ([[-146, 2, 0], [-122, 4, 1], [-84, 0, 2], [-52, 3, 1], [-34, 2, 0], [8, 1, 2], [40, 4, 0], [62, 2, 1], [104, 0, 2], [132, 4, 1], [150, 2, 0]] as const).entries()) {
      const coat = coatOf(i * 3 + 2)
      if (kind === 2) {
        p.shape(TUBES[i % 5]![0], oval(x, y - 3, 14, 5), 1.3)
        p.shape(coat, curve([[x - 6, y - 4], [x - 6, y - 14], [x, y - 17], [x + 6, y - 14], [x + 6, y - 4]], true, 4), 1.2)
        head(p, x, y - 22, 5.4, { look: hash(i) * 2 - 1, mouth: 'laugh' })
        p.line(oval(x, y - 3, 14, 5, 0.1, Math.PI - 0.1), 2.6, TUBES[i % 5]![1])
      } else {
        p.shape(coat, curve([[x - 7, y + 2], [x - 6, y - 5], [x, y - 7], [x + 6, y - 5], [x + 7, y + 2]], true, 4), 1.2)
        head(p, x, y - 11, 5.4, { look: hash(i) * 2 - 1, mouth: i % 2 ? 'laugh' : 'smile', hair: i === 4 ? '#d6cebd' : C.black })
        if (kind === 1) nonLa(p, x, y - 13.6, 11, 0.06)
      }
      p.lens(x, y + 2.6, 30, 2.4, FOAM, 0.95)
    }
  },
}

const drifter: Cut = {
  // Somebody has not noticed yet how far out he is.
  w: 118, h: 58, under: 18,
  draw(p) {
    ring(p, 0, 0, 38, '#3a3940', undefined, 0.42)
    p.shape('#3ba9b2', oval(0, 0, 18, 6.4), 1.8)
    p.shape(C.skin, curve([[-20, -4], [-14, -14], [6, -13], [20, -6], [6, 0], [-12, 1]], true, 5), 1.9).shape('#e2503f', curve([[4, -13], [22, -8], [18, 0], [2, 0]], true, 4), 1.8)
    limb(p, [[18, -5], [30, -12], [42, -2]], C.skin, 5.4)
    limb(p, [[16, -2], [28, -2], [36, 8]], C.skin, 5.4)
    limb(p, [[-12, -9], [-26, -4], [-38, 4]], C.skin, 4.8)
    head(p, -21, -17, 9.6, { mouth: 'asleep', look: 0.2 })
    p.shape('#fff6e4', curve([[-34, -20], [-24, -32], [-11, -26], [-10, -17], [-22, -22]], true, 4), 1.6)
    wet(p, 0, 14, 104)
  },
}

/** This week half the town stands on a board in its best silk to have its New Year's picture taken. */
const paddler = (dip: boolean): Cut => ({
  w: 226, h: 142, under: 18,
  draw(p) {
    const board = curve([[-104, -4], [-60, -10], [40, -10], [92, -14], [104, -12], [84, 0], [30, 5], [-60, 5], [-98, 1]], true, 6)
    p.shape('#fff6e4', board, 2.1).inside(board, () => void p.fill('#f08a3c', [[-110, -2], [110, -8], [110, 10], [-110, 10]], 0)).line(board, 2, C.black, true)
    // Everybody who paddles out this week takes a branch of mai along.
    p.shape('#2f86b5', [[52, -26], [72, -26], [69, -9], [55, -9]], 1.7)
    p.lines([curve([[62, -26], [60, -44], [70, -62]], false, 4), curve([[61, -38], [50, -50], [48, -62]], false, 4), curve([[62, -46], [78, -52], [84, -62]], false, 4)], 2.2, '#6d4a34')
    for (let i = 0; i < 17; i++) p.dot([70, 48, 84, 66][i % 4]! + (hash(i * 3) - 0.5) * 17, [-62, -60, -60, -52][i % 4]! + (hash(i * 7) - 0.5) * 15, 3 + hash(i) * 1.6, i % 5 ? '#ffd23f' : '#fff0a0')
    const silk = '#f7c93e'
    for (const x of [-6, 6]) limb(p, [[x - 14, -56], [x * 1.3 - 14, -12]], '#fffaf0', 10, 1.8)
    p.shape(silk, curve([[-24, -62], [-34, -34], [-44, -16], [-30, -14], [-18, -34], [-14, -60]], true, 5), 2)
    p.shape(silk, curve([[-27, -58], [-27, -80], [-24, -98], [-5, -98], [-2, -80], [-1, -58], [2, -30], [-14, -26], [-24, -32]], true, 5), 2.1)
    for (const [x, y] of [[-20, -66], [-10, -52], [-18, -44], [-8, -72], [-8, -36], [-20, -88]] as const) p.dot(x, y, 2.4, '#e2503f').dot(x, y, 1, '#fff6e4')
    const [hand, low]: [Pt, Pt] = dip ? [[18, -98], [30, 8]] : [[14, -104], [44, -20]]
    p.line([hand, low], 5).line([hand, low], 2.4, '#c98f52')
    if (!dip) p.shape('#e2503f', curve([[41, -26], [48, -22], [50, -8], [43, -8]], true, 4), 1.6)
    limb(p, [[-7, -92], [4, -88], [hand[0] - 1, hand[1] + 6]], silk, 6)
    limb(p, [[-22, -92], [-12, -72], [low[0] * 0.55 + hand[0] * 0.45 - 2, low[1] * 0.4 + hand[1] * 0.6]], silk, 6)
    for (const [x, y] of [[hand[0] - 1, hand[1] + 5], [low[0] * 0.55 + hand[0] * 0.45 - 2, low[1] * 0.4 + hand[1] * 0.6]] as const) p.dot(x, y, 4.4).dot(x, y, 3, C.skin)
    p.fill(C.black, curve([[-28, -112], [-32, -92], [-28, -76], [-20, -92]], true, 4), 0)
    head(p, -14, -111, 11.8, { look: 0.7, mouth: 'smile' })
    nonLa(p, -14, -117, 27, dip ? 0.1 : 0.03)
    wet(p, 0, 9, 210)
  },
})

// What moves ------------------------------------------------------------------------------------

/** Gulls, somewhere between him and the lighthouse. */
const gulls = ({ g, time }: Live): void => {
  g.strokeStyle = '#ffffff'
  g.lineCap = 'round'
  g.lineWidth = 1.9
  g.beginPath()
  for (let i = 0; i < 9; i++) {
    const t = time * (0.05 + hash(i) * 0.03) + i * 1.7
    const [x, y] = [Math.sin(t) * (150 + i * 14) - 30 + i * 9, -236 - hash(i * 3) * 70 + Math.sin(t * 2.3) * 16]
    const [s, beat] = [6 + hash(i * 5) * 4, Math.sin(time * (2.4 + hash(i)) + i * 2)]
    g.moveTo(x - s, y - beat * s * 0.5)
    g.quadraticCurveTo(x - s * 0.4, y - s * 0.45, x, y)
    g.quadraticCurveTo(x + s * 0.4, y - s * 0.45, x + s, y - beat * s * 0.5)
  }
  g.stroke()
}

/** High up the wind has drawn a few lines. */
const cirrus = ({ g }: Live): void => {
  g.fillStyle = '#f4fbf6'
  for (const [x, y, w, h, a] of [[-40, -318, 300, 4, 0.5], [60, -329, 160, 3, 0.35], [-150, -262, 240, 3.4, 0.5], [330, -300, 330, 4.4, 0.55], [420, -314, 170, 3, 0.35], [520, -256, 260, 3.6, 0.5], [-560, -292, 360, 4, 0.42],
    [-460, -304, 170, 3, 0.3], [-700, -232, 300, 3.6, 0.45]] as const) {
    g.globalAlpha = a
    g.beginPath()
    g.moveTo(x - w / 2, y)
    g.bezierCurveTo(x - w * 0.26, y - h * 0.4, x - w * 0.1, y - h * 1.5, x + w * 0.06, y - h)
    g.bezierCurveTo(x + w * 0.18, y - h * 0.6, x + w * 0.36, y - h * 0.3, x + w / 2, y)
    g.bezierCurveTo(x + w * 0.2, y + h * 0.4, x - w * 0.1, y + h * 0.8, x - w / 2, y)
    g.fill()
  }
  g.globalAlpha = 1
}

/** One flat fish, as wide as a table, going about its business. In this town it usually ends in a hotpot. */
const ray = ({ g, time }: Live): void => {
  const x = Math.sin(time * 0.21) * 60
  const flap = Math.sin(time * 1.7)
  const way = Math.cos(time * 0.21) < 0 ? -1 : 1
  g.translate(x, Math.sin(time * 0.6) * 5)
  g.scale(way, 1)
  for (const [dy, colour] of [[9, '#1c7f95'], [0, '#8a6f5e']] as const) {
    g.fillStyle = colour
    g.globalAlpha = dy ? 0.5 : 0.92
    g.beginPath()
    g.moveTo(34, dy)
    g.quadraticCurveTo(20, dy - 14, -8, dy - 24 - flap * 7)
    g.quadraticCurveTo(-14, dy - 8, -26, dy)
    g.quadraticCurveTo(-14, dy + 8, -8, dy + 22 + flap * 5)
    g.quadraticCurveTo(20, dy + 12, 34, dy)
    g.moveTo(-22, dy - 2)
    g.quadraticCurveTo(-46, dy - 5 + flap * 3, -72, dy + flap * 6)
    g.quadraticCurveTo(-46, dy + 1 + flap * 3, -22, dy + 2)
    g.fill()
  }
  g.fillStyle = '#d9c3a0'
  g.beginPath()
  for (const [a, b, r] of [[8, -7, 2.6], [-4, 5, 3], [2, -15, 2], [14, 5, 2], [-10, -6, 2.2], [-4, 14, 1.8]] as const) { g.moveTo(a + r, b); g.arc(a, b, r, 0, 7) }
  g.fill()
  g.fillStyle = C.black
  g.beginPath()
  for (const s of [-4, 4]) { g.moveTo(26, s); g.arc(24, s, 1.9, 0, 7) }
  g.fill()
  g.globalAlpha = 1
}

/** A cloud of small fish that turn all at once. */
const school = (seed: number) => ({ g, time }: Live): void => {
  const swing = time * 0.3 + seed
  const [cx, way] = [Math.sin(swing) * 90, Math.cos(swing) < 0 ? -1 : 1]
  for (const [colour, mine] of [['#17788f', 0], ['#ffd97a', 1], ['#d9f6ee', 2]] as const) {
    g.fillStyle = colour
    g.globalAlpha = mine ? 0.95 : 0.7
    g.beginPath()
    for (let i = 0; i < 24; i++) {
      if (i % 3 !== mine) continue
      const [x, y] = [cx + (hash(i * 3 + seed) - 0.5) * 150 + Math.sin(time * 0.9 + i) * 6, (hash(i * 7 + seed) - 0.5) * 58 + Math.sin(time * 1.3 + i * 2) * 3]
      const [l, tail] = [(7 + hash(i) * 5) * way, Math.sin(time * 9 + i) * 1.6]
      g.moveTo(x + l, y)
      g.quadraticCurveTo(x + l * 0.2, y - 4.4, x - l * 0.7, y)
      g.lineTo(x - l * 1.3, y - 3.4 + tail)
      g.lineTo(x - l * 1.2, y + 3.4 + tail)
      g.lineTo(x - l * 0.7, y)
      g.quadraticCurveTo(x + l * 0.2, y + 4.4, x + l, y)
    }
    g.fill()
  }
  g.globalAlpha = 1
}

/** What comes out from under a lid. */
const steam = ({ g, time }: Live): void => {
  g.lineCap = 'round'
  g.strokeStyle = '#fffdf6'
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.32 + i * 0.25) % 1
    g.globalAlpha = 0.85 * Math.sin(t * Math.PI)
    g.lineWidth = 3 + t * 5
    const [x, y] = [-10 + i * 7, -t * 66]
    g.beginPath()
    g.moveTo(x + Math.sin(time * 1.4 + i) * 3, y)
    g.bezierCurveTo(x + 9, y - 9, x - 9, y - 17, x + Math.sin(time + i * 2) * 5, y - 27)
    g.stroke()
  }
  g.globalAlpha = 1
}

/** From here to the road there is sand, and the sea comes and looks at it. */
const SHORE = 0.62
const sea = (f: Field): void => {
  const { g, w, time } = f
  const band = (d: number, swing: number, colour: string, seed: number, pace = 0): void => {
    const m = f.m(d)
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-10, f.y(d))
    for (let x = -10; x <= w + 12; x += 12) {
      const at = f.at + (x - w / 2) / m
      g.lineTo(x, f.y(d + swing * (Math.sin(at * 0.5 + seed) * 0.6 + Math.sin(at * 0.23 + seed * 2.1) + Math.sin(at * 1.3 + seed + time * 0.5) * 0.2) + pace * Math.sin(time * 0.8 + seed + at * 0.12)))
    }
    g.lineTo(w + 12, f.foot + 60)
    g.lineTo(-12, f.foot + 60)
    g.fill()
  }
  band(0.2, 0.014, '#2a97b4', 1)
  band(0.34, 0.018, '#3cb4bb', 2.2)
  band(0.47, 0.018, '#6bcdc2', 4)
  // Three rows of surf on their way in.
  for (const [i, d0] of [0.36, 0.46, 0.55].entries()) {
    const m = f.m(d0)
    const step = 2.6
    const reach = w / 2 / m + 3
    g.fillStyle = FOAM
    g.beginPath()
    for (let n = Math.floor((f.at - reach) / step); n <= (f.at + reach) / step; n++) {
      const life = (time * 0.16 + hash(n * 3.1 + i * 17)) % 1
      const swell = Math.sin(life * Math.PI)
      if (hash(n * 5.3 + i * 7) < 0.3) continue
      const [x, y, half] = [f.x((n + hash(n + i * 31) * 0.8) * step, d0), f.y(d0 + life * 0.05), m * (0.5 + hash(n * 7) * 0.6) * swell]
      const thick = (2.2 + i * 1.5) * swell * (f.m(1) / 80)
      g.moveTo(x - half, y)
      g.quadraticCurveTo(x - half * 0.3, y - thick * 2.4, x + half * 0.3, y - thick * 0.8)
      g.quadraticCurveTo(x + half * 0.7, y - thick * 1.4, x + half, y)
      g.quadraticCurveTo(x, y + thick * 0.7, x - half, y)
    }
    g.fill()
  }
  band(SHORE - 0.028, 0.012, '#a6e2d2', 5.5, 0.012)
  band(SHORE - 0.008, 0.012, FOAM, 5.6, 0.014)
  band(SHORE + 0.02, 0.012, SAND.wet, 5.6, 0.012)
  band(SHORE + 0.075, 0.012, SAND.dry, 5.8)
  // Footprints: down to the water, and back.
  g.fillStyle = '#e0b878'
  g.beginPath()
  const reach = w / 2 / f.m(0.8) + 1
  for (let i = Math.floor((f.at - reach) / 0.5); i < (f.at + reach) / 0.5; i++) {
    const at = i * 0.5
    const d = 0.8 + 0.07 * Math.sin(at * 0.35) + (i % 2 ? 0.008 : -0.008)
    if (hash(Math.floor(at / 6)) < 0.4) continue
    const [x, y, m] = [f.x(at, d), f.y(d), f.m(d)]
    g.moveTo(x + m * 0.06, y)
    g.ellipse(x, y, m * 0.06, m * 0.02, 0, 0, 7)
  }
  g.fill()
}

/** A low wall of pale granite, with sand on every ledge. */
const kerb = (f: Field): void => {
  const { g, w, top, foot } = f
  const m = f.m(1)
  const reach = w / 2 / m + 1
  const [a, b] = [Math.floor((f.at - reach) / 0.62), Math.ceil((f.at + reach) / 0.62)]
  const mid = top + (foot - top) * 0.5
  for (const [tone, colour] of [[0, '#e9d3a6'], [1, '#dcbf90'], [2, '#f3e2bd']] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = a; i <= b; i++) for (const row of [0, 1]) if (Math.floor(hash(i * 3.3 + row * 9) * 3) === tone) {
      const [x, y] = [f.x((i + row * 0.5) * 0.62, 1), row ? mid : top - 60]
      g.rect(x + 1, y + 1, m * 0.62 - 2, row ? foot - mid : mid - top + 58)
    }
    g.fill()
  }
}

/** The near sea, clear down to the sand: a strip of beach, a hem of foam, and light that wanders about on the bottom. */
const NEAR = 1.44
const surf = (f: Field): void => {
  const { g, w, foot, time } = f
  const u = f.m(1) / 100
  const edge = (d: number, x: number, seed: number, swing: number, lap: number): number => {
    const at = f.at + (x - w / 2) / f.m(d)
    // It comes in long bows, as everywhere.
    const bow = Math.abs(Math.sin(at * 0.62 + seed)) ** 0.7 + 0.5 * Math.abs(Math.sin(at * 0.27 + seed * 1.7))
    return f.y(d + swing * (0.75 - bow) + lap * Math.sin(time * 0.75 + seed * 0.3 + at * 0.16))
  }
  const layer = (d: number, colour: string, seed: number, swing: number, lap: number): void => {
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-8, foot + 9)
    for (let x = -8; x <= w + 10; x += 9) g.lineTo(x, edge(d, x, seed, swing, lap))
    g.lineTo(w + 10, foot + 9)
    g.fill()
  }
  layer(NEAR - 0.05, SAND.wet, 1, 0.07, 0.03)
  layer(NEAR - 0.012, FOAM, 1, 0.07, 0.034)
  layer(NEAR + 0.035, '#b6ead8', 1, 0.07, 0.034)
  layer(NEAR + 0.16, '#86dacb', 1.3, 0.07, 0.02)
  layer(NEAR + 0.4, '#58c5be', 2.6, 0.09, 0.012)
  layer(NEAR + 0.85, '#36aeb6', 4, 0.1, 0.01)
  layer(NEAR + 1.5, '#2394a8', 6, 0.12, 0.01)
  // The net of light on the sand.
  g.lineCap = 'round'
  for (const [first, last, colour, strength] of [[0, 3, '#e6fbee', 0.75], [3, 7, '#b9f0e2', 0.55], [7, 13, '#7fd9d4', 0.5]] as const) {
    g.strokeStyle = colour
    g.globalAlpha = strength
    g.lineWidth = 1.5 * u + 0.5
    g.beginPath()
    for (let row = first; row < last; row++) {
      const d = NEAR + 0.12 + row * 0.13 + row * row * 0.007
      const y = f.y(d)
      if (y > foot + 8) break
      const [m, step] = [f.m(d), 0.8 + row * 0.03]
      const reach = w / 2 / m + 1
      for (let i = Math.floor((f.at - reach) / step); i <= (f.at + reach) / step; i++) {
        if (hash(i * 3.1 + row * 13) < 0.28) continue
        const sway = Math.sin(time * 0.7 + i * 1.3 + row) * 0.08
        const [x, half, h] = [f.x((i + hash(i + row * 7) * 0.6 + sway) * step, d), m * (0.2 + hash(i * 5 + row) * 0.16), m * 0.035]
        g.moveTo(x - half, y)
        g.quadraticCurveTo(x - half * 0.4, y - h, x, y + h * 0.3)
        g.quadraticCurveTo(x + half * 0.5, y + h * 1.3, x + half, y - h * 0.4)
      }
    }
    g.stroke()
  }
  g.globalAlpha = 1
  // A wave that has broken, and one that is about to.
  for (const [i, d0] of [NEAR + 0.24, NEAR + 0.68, NEAR + 1.3].entries()) {
    const roll = (time * 0.09 + i * 0.37) % 1
    const d = d0 - roll * 0.14
    const m = f.m(d)
    g.fillStyle = FOAM
    g.globalAlpha = 0.92 * Math.sin(roll * Math.PI)
    g.beginPath()
    const reach = w / 2 / m + 2
    for (let n = Math.floor((f.at - reach) / 1.5); n <= (f.at + reach) / 1.5; n++) {
      if (hash(n * 3.7 + i * 19) < 0.42) continue
      const [x, half, thick] = [f.x((n + hash(n * 2.3 + i)) * 1.5, d), m * (0.42 + hash(n * 5) * 0.5), 5.4 * u + i * 1.4]
      const y = f.y(d) + Math.sin(n * 2.1) * 5 * u
      g.moveTo(x - half, y)
      g.quadraticCurveTo(x - half * 0.5, y - thick * 1.7, x, y - thick * 0.6)
      g.quadraticCurveTo(x + half * 0.5, y - thick * 1.9, x + half, y)
      g.quadraticCurveTo(x + half * 0.3, y + thick * 0.2, x, y + thick * 0.3)
      g.quadraticCurveTo(x - half * 0.4, y + thick * 0.6, x - half, y)
    }
    g.fill()
  }
  g.globalAlpha = 1
}

export const vungtau: Land = {
  light: {
    sky: [[0, '#0b4e8c'], [0.3, '#1b78b8'], [0.62, '#5cb1d6'], [0.88, '#bfe3e6'], [1, HAZE]],
    haze: HAZE,
    tint: '#ffffff',
    dark: 0,
  },
  cuts: {
    hill, lighthouse, town, islet, ship, rig, heap, banana1: banana(false), banana2: banana(true),
    shade, guest1: guest(false), guest2: guest(true), first1: mother(false), first2: mother(true),
    stall1: stall(false), stall2: stall(true), vessel, brush1: brush(false), brush2: brush(true), rental, walk1: walker(0), walk2: walker(1), orchard, wall,
    convoy, jump1: jumpers(false), jump2: jumpers(true), letter1: letter(false), letter2: letter(true), drifter, bathers, silk1: paddler(false), silk2: paddler(true),
  },
  plain: { wash: [[0, '#2380ab'], [0.2, '#2489b0'], [1, '#6bcdc2']], marks: 'none', ink: BLUE, paint: sea },
  bank: { deep: 26, wash: [[0, '#cfae7c'], [1, '#b8935f']], marks: 'none', ink: SAND.dark, line: '#a87f50', paint: kerb },
  near: { wash: [[0, SAND.dry], [0.5, SAND.dry], [1, '#36aeb6']], marks: 'none', ink: SAND.dark, paint: surf },
  lay({ put, live }) {
    const hero = { across: 0.17 }
    live(30, 0.005, cirrus, hero)
    put('heap', 30, 0.008, { ...hero, dx: -4.4, size: 1.1, moves: 'drift', pace: 0.3 })
    put('heap', 30, 0.01, { ...hero, dx: 2.9, size: 0.9, flip: true, moves: 'drift', pace: 0.25 })
    put('rig', 30, 0.012, { ...hero, dx: -6.9, size: 0.7 })
    put('ship', 30, 0.014, { ...hero, dx: -3.75, size: 0.84 })
    put('ship', 30, 0.012, { ...hero, dx: -8.9, size: 0.62, flip: true })
    put('lighthouse', 30, 0.036, { ...hero, dx: 4.05 })
    put('hill', 30, 0.04, { ...hero, dx: 0.62 })
    live(30, 0.041, gulls, hero)
    put('town', 30, 0.055, { ...hero, dx: 5.3 })
    put('islet', 30, 0.05, { ...hero, dx: -2.46 })
    put('banana1', 24, 0.26, { dx: 0.4, rides: 0.5, turns: ['banana2'], every: 0.55, moves: 'float', size: 0.8 })
    for (const [at, flip] of [[11, false], [31.5, true], [47, false]] as const) put('bathers', at, 0.5, { flip, moves: 'float', pace: 0.7 })
    // On the beach.
    put('shade', 7.6, 0.72)
    const poses = (before: string, after: string, at: number, depth: number, turn: number, size = 1): void => {
      put(before, at, depth, { size, when: [-99, turn] })
      put(after, at, depth, { size, when: [turn, 99] })
    }
    poses('first1', 'first2', 23.5, 0.64, 0.4, 1.12)
    poses('guest1', 'guest2', 40.5, 0.74, -1.4)
    put('shade', 54, 0.72, { flip: true })
    // At the roadside.
    put('orchard', 13, 1, { rides: 2.1 })
    poses('stall1', 'stall2', 15, 0.95, -1.7)
    live(14.1, 0.951, steam, { up: 0.66 })
    for (const at of [3.4, 21.3, 24.6, 28.2, 39.6, 49.6]) put('wall', at, 0.97)
    put('vessel', 34.4, 0.9)
    poses('brush1', 'brush2', 35, 0.96, -1.6)
    put('rental', 44.2, 0.94)
    put('walk1', 47, 0.93, { rides: 0.22, turns: ['walk2'], every: 0.42 })
    // In front of the road.
    for (const [at, flip] of [[4.2, true], [17.6, false], [27.6, true], [33.2, false], [43.4, true], [56, false]] as const) put('wall', at, 1.32, { flip, size: 0.95 })
    poses('letter1', 'letter2', 11, 1.67, -0.8)
    put('convoy', 23.5, 1.76, { rides: 0.16, moves: 'float', pace: 0.8 })
    put('silk1', 50, 1.96, { rides: 0.2, turns: ['silk2'], every: 0.9, moves: 'float' })
    for (const [i, at] of [11.5, 26, 41].entries()) live(at, 2.45, school(i * 2.3), { size: 1.7 })
    live(21.6, 2.75, ray, { size: 1.5 })
    live(46, 2.6, ray, { size: 1.5 })
    put('jump1', 37.5, 1.86, { turns: ['jump2'], every: 1.1 })
    for (const [at, depth, flip] of [[4, 2.7, false], [17, 3, true], [30.6, 1.72, false], [44, 1.76, true], [35, 2.9, true], [53, 2.8, false]] as const) put('drifter', at, depth, { moves: 'float', flip })
  },
}

export { vungtau as land }
