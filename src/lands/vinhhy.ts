import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Vĩnh Hy at half past four. The mountain is made of red and golden boulders, nothing grows on it but thorns, goats and grapes, and it goes
 * straight down into the clearest water in the country. The road has been cut into it by hand, to be as near as possible.
 */

const TINT = '#fff0da'
/** A colour as it is to be seen in this light. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#ffdf9e')
const ROCK = { sun: q('#f6bd6c'), lit: q('#e39a50'), rust: q('#cc7440'), mid: q('#a9573a'), shade: q('#7f4640'), deep: q('#583642'), key: q('#4a2a30') }
const BRUSH = { sun: q('#b3b058'), lit: q('#8d9a4c'), shade: q('#56704f'), deep: q('#3d5750') }
const SEA = { far: q('#2f8f92'), mid: q('#35a796'), near: q('#66cba8'), pale: q('#a5e2be') }
const FOAM = '#fffaf0'
const DUST = { dry: q('#ecc282'), wet: q('#c08f5e') }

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
const tiny = (p: Print, x: number, y: number, h: number, coat: string, legs: string): void => {
  p.fill(legs, [[x - h * 0.11, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.11, y]], 0)
  p.fill(coat, curve([[x - h * 0.17, y - h * 0.32], [x - h * 0.18, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.18, y - h * 0.68], [x + h * 0.17, y - h * 0.32]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.13, C.skin).dot(x, y - h * 0.95, h * 0.11, '#3b2f2a')
}
const COATS = ['#d9523f', '#f2c14e', '#fff6e4', '#3f86b5', '#e58aa0', '#6fae7c', '#f09a4c'] as const

// Rock -------------------------------------------------------------------------------------------

/** A boulder of granite, round on top. `sun` 0 to 1 is how much of it the light has found. */
const boulder = (p: Print, x: number, y: number, w: number, h: number, seed: number, sun: number, line = 0): void => {
  const j = (i: number): number => (hash(seed + i * 3.7) - 0.5) * 0.16
  const [k, tone] = [w / 2, hash(seed * 1.3)]
  const out = curve([[x - k, y], [x - k * (1.02 + j(1)), y - h * 0.46], [x - k * (0.66 + j(2)), y - h * (0.9 + j(3))], [x + k * j(4), y - h * (1 + j(5))], [x + k * (0.68 + j(6)), y - h * (0.84 + j(7))],
    [x + k * (1 + j(8)), y - h * 0.4], [x + k, y]], false, 4)
  const lit = sun > 0.5
  p.fill(lit ? (tone < 0.3 ? ROCK.mid : ROCK.rust) : tone < 0.4 ? ROCK.deep : ROCK.shade, out, 0)
  p.fill(lit ? (tone > 0.62 ? ROCK.sun : ROCK.lit) : tone < 0.5 ? ROCK.shade : q('#93544a'), curve([[x - k * 0.98, y - h * 0.06], [x - k * (0.98 + j(1)), y - h * 0.46], [x - k * (0.64 + j(2)), y - h * (0.88 + j(3))],
    [x + k * j(4), y - h * (0.97 + j(5))], [x + k * 0.5, y - h * 0.86], [x + k * (0.16 + j(9)), y - h * 0.62], [x + k * (0.24 + j(10)), y - h * 0.34], [x - k * 0.1, y - h * 0.04]], true, 4), 0)
  if (line) p.line(out, line, line > 1.8 ? C.black : ROCK.key)
}

/** Thorn bushes, grey-green all year. */
const thorn = (p: Print, x: number, y: number, r: number, sun: boolean): void => {
  p.fill(sun ? BRUSH.shade : BRUSH.deep, oval(x, y, r * 1.15, r * 0.72), 0).fill(sun ? BRUSH.lit : BRUSH.shade, oval(x - r * 0.16, y - r * 0.14, r * 0.92, r * 0.54), 0)
  if (sun) p.fill(BRUSH.sun, oval(x - r * 0.36, y - r * 0.28, r * 0.46, r * 0.26), 0)
}

/** Three ridges, one before the other: the summit, the shoulder that goes into the sea, and the arm that holds the village. */
interface Ridge { line: Path; edge: Path; seed: number; stone: number }
const RIDGES: readonly Ridge[] = [
  { line: curve([[-196, 6], [-182, -70], [-160, -118], [-150, -176], [-118, -206], [-104, -262], [-70, -286], [-52, -330], [-18, -347], [16, -338], [34, -306], [66, -298], [88, -262], [124, -246], [150, -204], [196, -186], [236, -140], [286, -118], [330, -60], [346, 6]], false, 5),
    edge: curve([[-14, -352], [26, -300], [-22, -256], [40, -206], [-4, -150], [56, -96], [20, -30], [40, 10]], false, 6), seed: 3, stone: 1 },
  { line: curve([[60, 6], [84, -46], [112, -74], [130, -128], [160, -150], [184, -196], [214, -204], [244, -178], [262, -132], [296, -112], [318, -64], [346, -40], [354, 6]], false, 5),
    edge: curve([[206, -210], [226, -168], [190, -124], [232, -80], [204, -30], [220, 10]], false, 6), seed: 41, stone: 0.9 },
  { line: curve([[-256, 6], [-250, -16], [-228, -24], [-214, -52], [-190, -58], [-176, -98], [-150, -112], [-132, -150], [-100, -158], [-74, -134], [-58, -96], [-26, -82], [-8, -50], [30, -36], [52, 6]], false, 5),
    edge: curve([[-108, -164], [-82, -128], [-116, -92], [-74, -56], [-96, -20], [-80, 10]], false, 6), seed: 77, stone: 1.2 },
]
/** The road: cut into the rock on one side, held up by a wall on the other. */
const ROAD: Path = curve([[-222, -34], [-186, -46], [-150, -68], [-112, -62], [-70, -78], [-20, -72], [30, -88], [84, -80], [136, -98], [186, -92], [214, -110], [176, -128], [136, -134], [120, -152], [156, -164], [204, -158]], false, 8)

const ROOFS = ['#d8674a', '#4f8fb0', '#c9805a', '#6fa3a0', '#e0a04a'] as const
const massif: Cut = {
  // Núi Chúa, the lord of the mountains, up to his knees in the bay; the road, and the village in the crook of his arm.
  w: 616, h: 356, under: 10,
  draw(p) {
    p.at(-55, 0, () => {
      for (const { line, edge, seed, stone } of RIDGES) {
        const back = edge.map(([a, b]): Pt => [b, a])
        const low = line.reduce((a, [, y]) => Math.min(a, y), 0)
        p.block(ROCK.shade, line, 0.35)
        p.inside(line, () => {
          p.fill(ROCK.lit, [...edge, [-280, 10], [-280, -360]], 0)
          // Walls of rock, split from top to bottom.
          for (let i = 0; i < 26; i++) {
            const x = line[0]![0] + hash(seed + i) * (line.at(-1)![0] - line[0]![0])
            const top = through(line, x)
            const y = top + hash(seed + i * 3) * -top * 0.8
            const [long, wide] = [26 + hash(i * 5 + seed) * 44, 5 + hash(i * 7 + seed) * 12]
            const sun = x < through(back, y + long / 2)
            p.fill(sun ? [ROCK.rust, ROCK.sun, ROCK.mid][i % 3]! : [ROCK.deep, q('#93544a'), ROCK.deep][i % 3]!, curve([[x, y], [x + wide * 0.7, y + long * 0.3], [x + wide, y + long * 0.8], [x + wide * 0.4, y + long], [x - wide * 0.5, y + long * 0.6]], true, 4), 0)
          }
          // Boulders lie in heaps, and between the heaps there is thorn.
          for (let heap = 0; heap < (low < -300 ? 46 : 20); heap++) {
            const x = line[0]![0] + 12 + ((heap * 0.618 + hash(seed)) % 1) * (line.at(-1)![0] - line[0]![0] - 24)
            const top = through(line, x)
            const y = top * (1 - hash(heap * 3 + seed)) * 0.96
            const n = 2 + Math.floor(hash(heap * 5 + seed) * 4)
            for (let i = 0; i < n; i++) {
              const [bx, by] = [x + (i - n / 2) * 17 * stone + hash(i + heap) * 9, y + hash(i * 3 + heap) * 9]
              const size = (0.6 + hash(i * 7 + heap * 3) * 0.95) * stone * (0.8 - by / 900)
              boulder(p, bx, by, 25 * size, 21 * size, heap * 9 + i * 5 + seed, bx < through(back, by) ? 1 : 0, 0.9)
            }
            for (let i = 0; i < 4 + (heap % 3) * 2; i++) thorn(p, x - n * 9 + i * 9 + hash(i + heap) * 6, y + 6 + hash(i * 3 + heap) * 6, 4.4 + hash(i * 5 + heap) * 4.4, x - n * 9 + i * 9 < through(back, y))
          }
        })
        // The skyline is stones as well.
        for (let i = 4; i < line.length - 4; i += 3) {
          const [x, y] = line[i]!
          const sun = x < through(back, y) + 6
          if (y > -30 || hash(i + seed) < 0.3) continue
          if (hash(i + seed) < 0.55) thorn(p, x, y + 2, 4 + hash(i * 3) * 3, sun)
          else boulder(p, x, y + 9, (13 + hash(i) * 15) * stone, 12 + hash(i * 5 + seed) * 8, i * 9 + seed, sun ? 1 : 0, 0.9)
        }
        p.wash([[0, HAZE + '00'], [1, HAZE + (low < -300 ? 'b0' : '50')]], line, [0, low * 0.6], [0, 4], 0)
      }
      // The road.
      const under = ROAD.map(([x, y]): Pt => [x, y + 7])
      p.fill(q('#8a6a5a'), [...ROAD, ...under.slice().reverse()], 0)
      p.line(ROAD, 8.6, q('#6d4a42')).line(ROAD, 6, q('#fff0cf'))
      for (let i = 2; i < ROAD.length; i += 3) p.fill(FOAM, rect(ROAD[i]![0] - 0.7, ROAD[i]![1] + 0.4, 1.5, 4, 0.4), 0)
      // Vĩnh Hy, a village as wide as its harbour.
      const quay = curve([[-70, 6], [-58, -7], [0, -11], [90, -12], [190, -11], [262, -8], [286, 6]], false, 5)
      p.fill(q('#e9cf9e'), quay, 0)
      for (let i = 0; i < 25; i++) {
        const back = i % 3
        const [x, w, h] = [-46 + (i / 24) * 292 + (hash(i) - 0.5) * 8, 15 + hash(i * 3) * 12, 9 + hash(i * 5) * 7]
        const y = -10 - (2 - back) * 9 * Math.sin(((x + 60) / 340) * Math.PI)
        const [wall, roof] = [q(['#fff0d0', '#f2d9a8', '#dfe8de', '#fbdcc0'][i % 4]!), q(ROOFS[Math.floor(hash(i * 7) * 5)]!)]
        p.fill(wall, rect(x - w / 2, y - h, w, h + 3, 0), 0).fill(blend(wall, ROCK.shade, 0.4), rect(x + w * 0.16, y - h, w * 0.34, h + 3, 0), 0)
        p.fill(roof, [[x - w / 2 - 2, y - h + 0.6], [x - w * 0.3, y - h - 6], [x + w * 0.34, y - h - 6], [x + w / 2 + 2, y - h + 0.6]], 0).fill(q('#5a4a52'), rect(x - w * 0.24, y - h * 0.62, 2.6, h * 0.5, 0), 0)
        if (i % 4 === 1) p.fill(q('#5a4a52'), rect(x - w * 0.02, y - h * 0.62, 2.6, h * 0.5, 0), 0)
      }
      for (let i = 0; i < 13; i++) {
        const [x, h] = [-52 + i * 26 + hash(i) * 12, 21 + hash(i * 3) * 11]
        p.line(curve([[x, -8], [x + 1, -h * 0.6], [x + 3, -h]], false, 3), 1.5, q('#7a5a48'))
        for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.05 + k * 0.15); p.fill(k > 3 ? BRUSH.lit : BRUSH.shade, curve([[x + 3, -h], [x + 3 + Math.cos(a) * 6, -h + Math.sin(a) * 5 - 2], [x + 3 + Math.cos(a) * 11, -h + Math.sin(a) * 6 + 4], [x + 3 + Math.cos(a) * 5, -h + Math.sin(a) * 4]], true, 3), 0) }
      }
      for (const [i, x] of [-30, 14, 26, 88, 120, 176, 214].entries()) tiny(p, x, -4, 9.5, q(COATS[i % 7]!), q('#5a4a52'))
      for (let i = 0; i < 30; i++) p.lens(-226 + i * 19.6 + hash(i) * 10, 3 + hash(i * 3) * 4, 20 + hash(i * 7) * 20, 1.5 + hash(i * 5), FOAM, 0.85)
    })
  },
}

/** One cape behind the other, each a little nearer to being air. */
const capes = (way: 1 | -1): Cut => ({
  w: 720, h: 176, under: 4, sharp: 0.7,
  draw(p) {
    const cape = (path: Path, colour: string, shade: string, edges: readonly number[]): void => {
      const line = curve(path.map(([x, y]): Pt => [x * way, y]), false, 6)
      p.block(colour, line, 0.3)
      p.inside(line, () => {
        for (const x of edges) p.fill(shade, curve([[x, -200], [x + 22, -140], [x - 8, -96], [x + 26, -50], [x + 6, 8], [x + 74, 8], [x + 70, -40], [x + 96, -90], [x + 60, -150], [x + 66, -200]], true, 6), 0)
        p.wash([[0, HAZE + '00'], [1, HAZE + 'b4']], line, [0, -110], [0, 4], 0)
      })
    }
    cape([[-346, 4], [-320, -14], [-280, -22], [-244, -44], [-196, -58], [-160, -90], [-112, -112], [-70, -104], [-20, -126], [40, -118], [96, -150], [150, -166], [210, -150], [280, -164], [356, -150], [360, 4]], q('#e9bd90'), q('#d8a98e'), [-120, 60, 210, -300])
    cape([[-220, 4], [-206, -14], [-176, -20], [-150, -42], [-112, -52], [-84, -78], [-40, -92], [0, -86], [44, -112], [92, -132], [140, -124], [190, -144], [250, -132], [320, -140], [360, -120], [360, 4]], q('#dfa278'), q('#c08a80'), [-60, 110, 260, -190, -330])
    cape([[-74, 4], [-66, -12], [-36, -20], [-14, -44], [30, -58], [58, -84], [100, -96], [150, -88], [190, -110], [246, -104], [300, -116], [360, -96], [360, 4]], q('#cf8a60'), q('#a06c66'), [40, 160, 290, -120, -240])
    for (let i = 0; i < 16; i++) p.lens(way * (-60 + i * 27), 1 + hash(i) * 2, 30, 1.3, FOAM, 0.7)
  },
})

/** A fishing boat a hand long: blue, with a red line, and a lamp for the squid. */
const boatlet = (p: Print, x: number, y: number, s: number, way: 1 | -1, hull: string): void => void p.at(x, y, () => {
  p.fill(q('#fff0d0'), rect(-20, -19, 15, 12, 0), 0).fill(q('#c9a088'), rect(-10, -19, 5, 12, 0), 0).fill(q('#d8674a'), rect(-22, -21, 19, 3, 0), 0).fill(q('#4f6f80'), rect(-18, -16, 5, 4, 0), 0)
  p.line([[4, -8], [5, -33]], 1.3, ROCK.key).lines([[[5, -32], [25, -12]], [[5, -32], [-20, -19]]], 0.6, ROCK.key)
  const out = curve([[-27, -10], [-24, -2], [-14, 1.6], [14, 1.6], [23, -4], [30, -14], [16, -8], [-6, -6.6]], true, 4)
  p.fill(q(hull), out, 0).inside(out, () => void p.fill(blend(q(hull), ROCK.deep, 0.45), [[2, -20], [40, -20], [40, 6], [-2, 6]], 0).fill(q('#c8492f'), rect(-30, -1.6, 62, 4, 0), 0))
    .line(curve([[-27, -10], [-6, -6.6], [16, -8], [30, -14]], false, 4), 1.4, q('#fff0c0'))
}, 0, s * way, s)

const fleet: Cut = {
  // Nobody goes out any more this year. They have been washed, and lie side by side like shoes in front of a door.
  w: 380, h: 62, under: 8,
  draw(p) {
    for (const [i, [x, y, s]] of ([[-166, -13, 0.72], [-116, -12, 0.78], [-66, -13, 0.74], [-14, -12, 0.8], [40, -13, 0.72], [92, -12, 0.78], [142, -13, 0.7], [-140, -1, 1], [-76, 0, 1.06], [-6, -1, 1], [60, 0, 1.08], [130, -1, 1]] as const).entries()) {
      boatlet(p, x, y, s, i % 5 === 2 ? -1 : 1, ['#3f86b0', '#2f7896', '#4f9ab0'][i % 3]!)
      p.lens(x, y + 2.4, 50 * s, 1.6, FOAM, 0.8)
    }
    // Round boats between them, and somebody who brings the coffee.
    for (const x of [-108, 28, 98]) p.fill(q('#b9844c'), curve([[x - 8, 1], [x - 6, 6], [x + 6, 6], [x + 8, 1]], false, 3), 0).fill(q('#e8c48a'), oval(x, 1, 8, 2), 0)
    tiny(p, 28, 1, 13, q('#d8674a'), ROCK.key)
  },
}

// Out in the bay ---------------------------------------------------------------------------------

/** The bottom of this boat is a window. Of its guests one sees mostly the other end. */
const glass = (goat: boolean): Cut => ({
  w: 316, h: 104, under: 16,
  draw(p) {
    const KEY = ROCK.key
    for (const x of [-96, -34, 30, 92]) p.line([[x, -18], [x, -70]], 3.4, KEY).line([[x, -18], [x, -70]], 1.4, q('#fff0d0'))
    // At the wheel, and in no hurry.
    p.at(118, -16, () => {
      p.shape(q('#4f8fb0'), curve([[-8, 0], [-9, -20], [-4, -26], [5, -26], [9, -20], [8, 0]], true, 4), 1.4, KEY)
      limb(p, [[5, -22], [13, -15], [18, -18]], C.skin, 3, 1.2)
      head(p, 0, -34, 7, { look: goat ? -0.7 : 0.8 })
      p.shape(q('#fff0d0'), curve([[-8, -37], [-5, -43], [4, -43], [12, -37], [0, -39]], true, 4), 1.2, KEY)
    })
    for (const [i, x] of [-112, -80, -48, -14, 18, 52, 80].entries()) {
      const coat = q(COATS[(i * 3 + 1) % 7]!)
      const legs = q(['#54606b', '#8a5a9c', '#3f6f92', '#2d2a33'][i % 4]!)
      p.at(x, -12, () => {
        if (goat && i !== 3) {
          p.shape(coat, curve([[-8, 0], [-9, -20], [-4, -27], [4, -27], [9, -20], [8, 0]], true, 4), 1.5, KEY)
          if (i === 4) limb(p, [[-6, -22], [-15, -29], [-24, -34]], coat, 3.4, 1.3).dot(-24, -34, 2.6, C.skin)
          head(p, 0, -35, 7.2, { look: -0.8, mouth: i % 3 ? 'oh' : 'laugh', hair: i === 1 ? '#cfc8ba' : C.black })
          if (i === 5) nonLa(p, 0, -38, 14, -0.1)
        } else {
          // Bent over double.
          limb(p, [[-3, -6], [-5, -14]], legs, 5, 1.3)
          p.shape(legs, curve([[-12, -8], [-13, -20], [-5, -25], [4, -21], [4, -9]], true, 4), 1.5, KEY)
          p.shape(coat, curve([[0, -22], [9, -20], [14, -9], [9, -4], [1, -9]], true, 4), 1.5, KEY)
          p.shape(i === 1 ? '#cfc8ba' : C.black, oval(14, -4, 6, 5.6), 1.2, KEY)
        }
      }, 0, i % 2 ? -1 : 1, 1)
    }
    const hull = [...curve([[-150, -26], [-146, -8], [-132, 4], [110, 4], [138, -8], [152, -30]], false, 5), ...curve([[152, -30], [120, -18], [0, -14], [-120, -16], [-150, -26]], false, 5)]
    p.shape(q('#fff3da'), hull, 1.9, KEY).inside(hull, () => void p.fill(q('#c9a898'), curve([[60, -40], [50, -14], [66, 10], [170, 10], [170, -40]], true, 4), 0).fill(q('#2f86a8'), [[-160, -7], [160, -9], [160, 0], [-160, 0]], 0).fill(q('#c8492f'), [[-160, 0], [160, 0], [160, 8], [-160, 8]], 0)).line(hull, 1.9, KEY, true)
    p.shape(q('#4f9ab0'), [[-124, -70], [-116, -80], [108, -80], [118, -70]], 1.9, KEY)
    p.shape(q('#fff3da'), rect(-66, -100, 128, 19, 1), 1.7, KEY).text('TÀU ĐÁY KÍNH', -2, -90, 13, q('#c8492f'))
    for (const x of [-104, -20, 66]) p.shape(q('#e0703c'), oval(x, -1, 6.4, 6.4), 1.3, KEY).fill(q('#fff3da'), oval(x, -1, 2.8), 0)
    p.lens(0, 7, 320, 3, FOAM, 0.9).lens(20, 11, 180, 2, SEA.pale, 0.9)
  },
})

const TIERS: Path = curve([[-206, 8], [-202, -10], [-186, -14], [-176, -28], [-150, -33], [-128, -44], [-96, -46], [-60, -52], [-8, -50], [40, -54], [92, -48], [130, -46], [160, -34], [188, -28], [198, -12], [206, 8]], false, 4)
const rai = (goat: boolean): Cut => ({
  // Hang Rái: a reef that the sea has left behind, two storeys of it. When the tide is right the waves run over the edge, and the whole
  // country stands there with a tripod.
  w: 430, h: 104, under: 22,
  draw(p) {
    // The spikes on top.
    for (let i = 0; i < 60; i++) {
      const x = -176 + i * 6
      const y = through(TIERS, x)
      p.fill(i % 3 ? ROCK.mid : ROCK.shade, [[x - 4, y + 4], [x - 1 + hash(i) * 2, y - 3 - hash(i * 3) * 7], [x + 4, y + 4]], 0)
    }
    p.fill(ROCK.shade, TIERS, 0)
    p.inside(TIERS, () => {
      for (const [d, colour] of [[0, q('#c98f62')], [7, q('#8f9a4e')], [13, q('#a86a4a')], [24, ROCK.shade], [30, q('#c08a5e')], [36, q('#7f8f4a')], [41, q('#8f5a48')], [52, ROCK.deep]] as const)
        p.fill(colour, [...TIERS.map(([x, y], i): Pt => [x, y + d + Math.sin(x * 0.09 + d) * 2 + hash(i + d) * 2]), [220, 20], [-220, 20]], 0)
      for (let i = 0; i < 46; i++) p.fill(i % 2 ? ROCK.deep : q('#b8764e'), oval(-196 + hash(i) * 392, -30 + hash(i * 3) * 34, 2 + hash(i * 5) * 5, 1.4 + hash(i * 7) * 1.4), 0)
      p.fill(blend(ROCK.shade, ROCK.deep, 0.4) + '70', curve([[96, -70], [86, -40], [104, -20], [92, 12], [230, 12], [230, -70]], true, 5), 0)
    })
    p.line(TIERS, 1.4, ROCK.key)
    // Five friends who have never met.
    for (const [i, x] of [-96, -58, -20, 20, 62].entries()) {
      const y = through(TIERS, x) + 2
      const turned = goat && i !== 1
      p.lines([[[x + 12, y - 20], [x + 7, y]], [[x + 12, y - 20], [x + 12, y - 1]], [[x + 12, y - 20], [x + 18, y]]], 1.3, ROCK.key)
      p.shape('#2c2a33', rect(x + 7, y - 26, 9, 6.4, 1), 1, ROCK.key).fill('#2c2a33', rect(x + 15, y - 25, 6, 4.4, 1), 0)
      body(p, { x, y, h: 41, coat: q(COATS[(i * 2 + 1) % 7]!), legs: q('#54606b'), look: turned ? -0.9 : 0.8, mouth: turned ? 'oh' : 'calm', left: [[-0.16, 0.6], [-0.08, 0.5]], right: turned ? [[0.18, 0.62], [0.2, 0.5]] : [[0.16, 0.66], [0.22, 0.58]] })
    }
  },
})

// Roadside ---------------------------------------------------------------------------------------

/** A bunch of grapes, `long` centimetres. */
const GRAPES = { red: ['#9c2f52', '#d2728c'], green: ['#a8c456', '#e2ec9c'] } as const
function bunch(p: Print, x: number, y: number, long: number, kind: keyof typeof GRAPES, seed = 0): void {
  const r = long * 0.115
  const [colour, light] = GRAPES[kind]
  const balls: Pt[] = []
  for (let row = 0; row < 6; row++) {
    const n = [3, 4, 4, 3, 2, 1][row]!
    for (let i = 0; i < n; i++) balls.push([x + (i - (n - 1) / 2) * r * 1.66 + (hash(row * 7 + i + seed) - 0.5) * r * 0.5, y + r + row * r * 1.45 + (hash(row + i * 3 + seed) - 0.5) * r * 0.5])
  }
  p.line([[x, y - long * 0.14], [x, y + r]], 1.8, '#6d5a2f')
  for (const [a, b] of balls) p.dot(a, b, r + 1.5)
  for (const [a, b] of balls) p.dot(a, b, r, colour).dot(a - r * 0.3, b - r * 0.35, r * 0.34, light)
}

/** A vine leaf, five points. */
const vine = (p: Print, x: number, y: number, r: number, turn: number, light: boolean): void => void p.at(x, y, () => {
  p.shape(light ? '#a3b84e' : '#5f8a48', curve([[0, r], [-r * 0.5, r * 0.5], [-r * 1.1, r * 0.4], [-r * 0.7, -r * 0.1], [-r * 0.9, -r * 0.8], [-r * 0.2, -r * 0.55], [0, -r * 1.1], [r * 0.24, -r * 0.55], [r * 0.9, -r * 0.7], [r * 0.7, 0], [r * 1.1, r * 0.5], [r * 0.46, r * 0.5]], true, 3), 1.5)
  if (light) p.line([[0, r * 0.8], [0, -r * 0.7]], 0.9, '#5f7a3a')
}, turn)

const pergola: Cut = {
  // Giàn nho. One walks under the harvest, with one's head down.
  w: 470, h: 214, under: 6,
  draw(p) {
    // The rows behind.
    for (const x of [-170, -96, -20, 58, 134, 200]) p.line([[x, -6], [x, -150]], 4.6, '#7a5a44')
    p.fill('#6f7a40', curve([[-214, -150], [-120, -158], [0, -154], [120, -158], [214, -150], [212, -134], [100, -128], [0, -134], [-110, -128], [-212, -134]], true, 5), 0)
    for (let i = 0; i < 22; i++) bunch(p, -200 + i * 19, -136 + hash(i) * 4, 22, i % 4 === 1 ? 'green' : 'red', i)
    for (const x of [-218, -74, 74, 218]) p.shape('#b9a084', [[x - 5, 0], [x - 4, -178], [x + 4, -178], [x + 5, 0]], 2.1).line([[x + 1.6, -170], [x + 1.6, -8]], 1.6, '#8a7464')
    // Stems as thick as an arm.
    for (const x of [-60, 88]) p.line(curve([[x, 0], [x + 7, -50], [x - 5, -104], [x + 6, -170]], false, 5), 9.4).line(curve([[x, 0], [x + 7, -50], [x - 5, -104], [x + 6, -170]], false, 5), 5.6, '#7f5a3c')
    p.lines([curve([[-232, -176], [-74, -172], [74, -176], [232, -172]], false, 6)], 3)
    for (const [i, [x, y, l]] of ([[-196, -166, 42], [-158, -164, 48], [-122, -168, 40], [-94, -162, 46], [-40, -166, 44], [-8, -162, 50], [28, -168, 42], [52, -160, 44], [104, -164, 48], [138, -168, 42], [168, -162, 50], [200, -166, 42]] as const).entries())
      bunch(p, x, y, l, i % 5 === 3 ? 'green' : 'red', i * 11)
    for (let i = 0; i < 74; i++) {
      const u = hash(i * 3.3)
      vine(p, -228 + i * 6.2, -172 - Math.sin(u * 3) * 24 + (i % 3) * 5, 10 + hash(i * 5) * 5, (hash(i * 7) - 0.5) * 2.4, hash(i * 1.7) > 0.42)
    }
    for (const [x, y] of [[-150, -204], [10, -207], [160, -203]] as const) p.line(curve([[x, y + 12], [x + 6, y], [x + 14, y + 2], [x + 11, y + 7]], false, 4), 1.7, '#5f7a3a')
  },
}

/** She cuts, and he makes sure that nothing is wasted. */
const picker = (goat: boolean): Cut => ({
  w: 292, h: 168, under: 6,
  draw(p) {
    p.shape('#6a8f8a', rect(-20, -20, 38, 20, 1), 2)
    body(p, { x: -1, y: -20, h: 122, coat: '#e08a4a', dots: '#ffe6bd', legs: '#4a3f52', look: goat ? 0.8 : -0.5, mouth: goat ? 'laugh' : 'smile', hat: 2.4,
      left: goat ? [[-0.17, 0.64], [-0.27, 0.62]] : [[-0.18, 0.92], [-0.14, 1.08]], right: goat ? [[0.2, 0.9], [0.24, 1.06]] : [[0.17, 0.88], [0.02, 1.02]] })
    if (goat) bunch(p, -34, -94, 34, 'red', 5)
    // He lies under it with his mouth open. This has been going on since noon.
    p.at(70, 0, () => {
      limb(p, [[14, -8], [36, -22], [48, -3]], '#3f6f92', 8, 1.8)
      limb(p, [[16, -6], [42, -8], [62, -4]], '#3f6f92', 8, 1.8)
      for (const x of [52, 68]) p.shape(C.skin, oval(x, -5, 3.4, 5), 1.5)
      p.shape('#fff0cf', curve([[-14, -2], [-14, -15], [2, -19], [20, -14], [22, -2]], true, 5), 2)
      p.shape('#d8674a', rect(-46, -7, 22, 7, 2), 1.6)
      p.shape(C.skin, oval(-26, -15, 11.4, 11), 2)
      p.fill('#2a211c', curve([[-34, -24], [-39, -14], [-34, -5], [-28, -7], [-32, -15], [-26, -25]], true, 4), 0)
      if (goat) p.dot(-20, -20, 1.5).dot(-28, -21, 1.5).line(curve([[-22, -12], [-18, -11], [-15, -14]], false, 3), 1.4).dot(-17, -10, 3.4, '#e8a08a')
      else p.lines([[[-23, -20], [-19, -21]], [[-31, -20], [-28, -22]]], 1.4).shape(C.red, oval(-19, -25, 4, 3), 1.4).dot(-18, -52, 5.4).dot(-18, -52, 4, GRAPES.red[0]).dot(-19.4, -53.6, 1.3, GRAPES.red[1])
      limb(p, [[-4, -10], [-10, -2], [-20, -2]], C.skin, 5, 1.6)
    })
    // Two baskets of it so far.
    for (const [x, kind] of [[-84, 'red'], [-50, 'green']] as const) {
      for (let i = 0; i < 9; i++) p.dot(x - 14 + (i % 5) * 7, -26 - (i > 4 ? 5 : 0), 5).dot(x - 14 + (i % 5) * 7, -26 - (i > 4 ? 5 : 0), 3.7, GRAPES[kind][0]).dot(x - 15 + (i % 5) * 7, -28 - (i > 4 ? 5 : 0), 1.1, GRAPES[kind][1])
      p.shape('#d9a860', [[x - 19, -25], [x + 19, -25], [x + 15, 0], [x - 15, 0]], 2).lines([[[x - 17, -16], [x + 17, -16]], [[x - 16, -8], [x + 16, -8]], [[x - 7, -25], [x - 6, 0]], [[x + 7, -25], [x + 6, 0]]], 1.1, '#8a5a34')
    }
  },
})

/** Where a goat looks: at what is coming (-1), at you (0), at what has gone (1). */
type Gaze = -1 | 0 | 1
interface Kid { coat: string; dark: string; gaze: Gaze; horns?: number; mouth?: 'oh' | 'grapes'; stride?: 0 | 1; beard?: boolean }
/** One of the goats of Núi Chúa, 74 high, standing on (0, 0) and facing right. They have lived here for a hundred years and have never seen one with a helmet on. */
function local(p: Print, { coat, dark, gaze, horns = 1, mouth, stride, beard = true }: Kid): void {
  const steps = stride === undefined ? [-19, 12, -25, 19] : stride ? [-27, 20, -12, 8] : [-14, 9, -30, 24]
  const leg = (from: number, to: number, back: boolean): void => {
    limb(p, [[from, -22], [(from + to) / 2 + 1, -12], [to, -3]], back ? blend(coat, '#4a3a34', 0.35) : coat, 5.4, 1.7)
    p.shape(C.dark, [[to - 3.4, -4], [to + 3.4, -4], [to + 4, 0], [to - 3.6, 0]], 1)
  }
  leg(-19, steps[0]!, true)
  leg(14, steps[1]!, true)
  p.shape(coat, curve([[-32, -34], [-41, -45], [-38, -32], [-32, -26]], true, 4), 1.8)
  const barrel = curve([[-33, -38], [-14, -43], [8, -41], [18, -50], [25, -60], [36, -58], [34, -42], [27, -30], [22, -18], [4, -14], [-20, -15], [-33, -20], [-36, -30]], true, 5)
  p.shape(coat, barrel, 2.4)
  p.inside(barrel, () => void p.fill(dark, curve([[-44, -50], [-20, -48], [-12, -34], [-22, -24], [-26, -8], [-46, -8]], true, 5), 0))
  p.line(barrel, 2.2, C.black, true)
  leg(-25, steps[2]!, false)
  leg(19, steps[3]!, false)
  const pale = blend(coat, '#fff6e4', 0.35)
  if (gaze === 0) {
    p.at(30, -64, () => {
      for (const s of [-1, 1]) {
        if (horns) p.shape('#c9a36a', curve([[s * 3, -9], [s * 7, -18], [s * (13 * horns), -24 * horns], [s * 14 * horns, -15 * horns], [s * 9, -8]], true, 4), 1.6)
        p.shape(dark, curve([[s * 8, -5], [s * 17, -6], [s * 22, 0], [s * 16, 3], [s * 9, 1]], true, 4), 1.6)
      }
      p.shape(coat, curve([[-10, -8], [0, -12], [10, -8], [10, 2], [6, 12], [0, 16], [-6, 12], [-10, 2]], true, 5), 2)
      p.fill(pale, curve([[-4, -4], [0, -8], [4, -4], [5, 9], [0, 13.6], [-5, 9]], true, 4), 0)
      for (const s of [-1, 1]) p.shape(C.white, oval(s * 6.2, -2, 4, 4.4), 1.4).dot(s * 5.6, -1.6, 1.8)
      p.dot(-2, 8.6, 1).dot(2, 8.6, 1)
      if (mouth === 'grapes') bunch(p, 1, 10, 24, 'red', 3)
      else p.shape('#a5341f', oval(0, 13, 2.8, 2.2), 1.2)
      if (beard && mouth !== 'grapes') p.shape(pale, curve([[-3, 15], [0, 25], [3, 15]], false, 4), 1.4)
    })
    return
  }
  p.at(gaze > 0 ? 30 : 27, -62, () => {
    if (horns) p.shape('#c9a36a', curve([[0, -8], [-4, -18 * horns], [-15 * horns, -21 * horns], [-10, -13], [-6, -6]], true, 4), 1.6)
    p.shape(coat, curve([[-9, -4], [-2, -11], [8, -8], [19, 2], [20, 7], [13, 9], [3, 6], [-7, 6]], true, 5), 2)
    p.shape(dark, curve([[-5, -4], [-16, -5], [-19, 1], [-10, 3]], true, 4), 1.5)
    p.shape(C.white, oval(6, -2.4, 3.8), 1.3).dot(7.4, -2, 1.7).dot(18, 3, 1)
    if (beard) p.shape(pale, curve([[7, 8], [8, 19], [12, 9]], false, 4), 1.3)
    if (mouth === 'grapes') bunch(p, 17, 7, 24, 'red', 3)
    else p.line([[13, 6], [18, 5.4]], 1.3)
  }, gaze > 0 ? 0 : -0.06, gaze, 1)
}

/** They look at our goat. They have opinions. */
const herd = (gaze: Gaze): Cut => ({
  w: 344, h: 196, under: 8,
  draw(p) {
    for (const [i, [x, y, w, h]] of ([[-104, 4, 110, 62], [96, 4, 124, 70], [-6, 4, 130, 104], [-142, 5, 58, 30], [146, 5, 56, 34], [40, 5, 70, 40], [-62, 5, 66, 36]] as const).entries()) boulder(p, x, y, w, h, i * 5 + 3, 1, 2.2)
    // Prickly things in the cracks.
    for (const [x, y] of [[-62, -34], [66, -38], [128, -36]] as const) p.lines([-0.7, -0.3, 0.1, 0.5].map((a): Path => [[x, y + 6], [x + Math.sin(a) * 20, y - Math.cos(a) * 18]]), 2, '#8d9a4c')
    p.at(-108, -56, () => local(p, { coat: '#a5653c', dark: '#6d3f2c', gaze, horns: 0.8 }), 0, 0.92)
    // The boss.
    p.at(-8, -100, () => local(p, { coat: '#4f4344', dark: '#2f282c', gaze, horns: 1.35 }), 0, 1.06)
    p.at(104, -64, () => local(p, { coat: '#ead9bd', dark: '#b07a4c', gaze, horns: 0.9, ...(gaze === 0 && { mouth: 'grapes' as const }) }), 0, -0.94, 0.94)
    p.at(38, 0, () => local(p, { coat: '#c98a5a', dark: '#f3e2c4', gaze, horns: 0, beard: false }), 0, 0.6)
  },
})

/** One of them has made up her mind. She has never been to the north, but she likes the helmet. */
const admirer = (stride: 0 | 1): Cut => ({
  w: 120, h: 100, under: 6,
  draw(p) {
    p.at(-6, stride ? -2 : 0, () => {
      local(p, { coat: '#d9a878', dark: '#fff0d8', gaze: 1, horns: 0.6, stride, beard: false })
      // With a wreath of vine leaves, for the occasion.
      for (const [i, [x, y]] of ([[20, -72], [28, -76], [36, -74], [24, -68]] as const).entries()) vine(p, x, y, 5.4, i - 1.5, i % 2 === 0)
      bunch(p, 17, -68, 15, 'green', 2)
    })
  },
})

const cactus: Cut = {
  // Prickly pear, in flower. The only hedge that no goat has ever eaten.
  w: 190, h: 126, under: 8,
  draw(p) {
    const pad = (x: number, y: number, r: number, turn: number, light: boolean): void => void p.at(x, y, () => {
      const out = curve([[0, 0], [-r * 0.62, -r * 0.6], [-r * 0.66, -r * 1.4], [0, -r * 1.96], [r * 0.66, -r * 1.4], [r * 0.62, -r * 0.6]], true, 5)
      p.shape(light ? '#8fae5a' : '#5f8a58', out, 2).inside(out, () => p.fill('#41705090', curve([[r * 0.2, -r * 2], [r * 0.36, -r], [r * 0.1, 0], [r, 0], [r, -r * 2]], true, 4), 0))
      for (const [a, b] of [[-0.3, -0.7], [0.1, -1.1], [-0.3, -1.45], [0.34, -0.7], [0.36, -1.5]] as const) p.lines([[[a * r - 2.4, b * r - 2], [a * r + 2.4, b * r + 2]], [[a * r + 2.4, b * r - 2], [a * r - 2.4, b * r + 2]]], 1, '#fff0c8')
    }, turn)
    pad(-34, -30, 21, -0.8, false)
    pad(30, -32, 22, 0.7, false)
    pad(4, 2, 25, -0.05, true)
    pad(-14, -36, 21, -0.36, true)
    pad(18, -40, 20, 0.3, true)
    pad(-32, -70, 16, -0.5, true)
    pad(2, -74, 17, 0.1, false)
    for (const [x, y] of [[-46, -100], [4, -108], [30, -80], [62, -62]] as const) p.shape('#f2c14e', curve([[x - 7, y], [x - 4, y - 8], [x, y - 5], [x + 4, y - 9], [x + 7, y - 1], [x, y + 4]], true, 4), 1.5).dot(x, y - 2, 2, '#e0703c')
    boulder(p, -58, 5, 58, 30, 21, 1, 2)
    boulder(p, 58, 5, 66, 24, 8, 1, 2)
    p.lines([[[-84, 3], [-92, -20]], [[-82, 3], [-83, -24]], [[-80, 3], [-74, -18]], [[84, 3], [80, -16]], [[86, 3], [90, -19]]], 2.2, '#c9a24e')
  },
}

const kerbs: Cut = {
  // Red and white teeth between the road and the view.
  w: 318, h: 62, under: 5,
  draw(p) {
    for (const x of [-132, -44, 44, 132]) {
      p.shape('#fff6e4', [[x - 8, 0], [x - 6.6, -50], [x + 6.6, -50], [x + 8, 0]], 2.1).fill('#cfb49c', [[x + 2, -49], [x + 6, -49], [x + 7.4, -1], [x + 3, -1]], 0)
      p.shape('#d8492f', [[x - 7, -36], [x - 6.6, -56], [x + 6.6, -56], [x + 7, -36]], 2)
    }
    for (const x of [-92, 6, 90]) p.lines([[[x, 2], [x - 9, -20]], [[x + 2, 2], [x + 1, -26]], [[x + 4, 2], [x + 12, -18]]], 2.1, '#c9a24e')
  },
}

/** Every post on this road gets a new coat before Tết. This one is the last, and nothing can go wrong any more. */
const daub = (goat: boolean): Cut => ({
  w: 156, h: 112, under: 6,
  draw(p) {
    p.shape(goat ? '#fff6e4' : '#e6d6bd', [[-50, 0], [-48.6, -50], [-35.4, -50], [-34, 0]], 2.1)
    if (!goat) p.fill('#fff6e4', [[-48, -30], [-48, -48], [-36.4, -48], [-36, -24], [-40, -28], [-43, -20]], 0)
    p.shape('#d8492f', [[-49, -36], [-48.6, -56], [-35.4, -56], [-35, -36]], 2)
    // On his knees. In flip-flops, which were blue this morning.
    limb(p, [[24, -32], [4, -28], [6, -6]], '#54606b', 10, 2)
    limb(p, [[26, -30], [12, -6], [44, -5]], '#54606b', 10, 2)
    p.shape(goat ? '#fff6e4' : '#4f8fb0', curve([[-4, 0], [-4, -6], [8, -7], [13, 0]], true, 3), 1.6)
    p.shape('#e8a03c', curve([[12, -28], [6, -60], [14, -74], [28, -74], [37, -56], [36, -28]], true, 5), 2.2).line([[11, -48], [36, -46]], 3, '#fff6e4')
    limb(p, [[27, -66], [38, -50], [34, -36]], '#e8a03c', 7, 1.9)
    head(p, 14, -88, 13, { look: goat ? -0.2 : -0.8, mouth: goat ? 'oh' : 'smile' })
    p.shape('#fff0cf', curve([[1, -93], [4, -103], [16, -106], [27, -100], [29, -93], [14, -96]], true, 4), 1.7)
    const hand: Pt = goat ? [-10, -24] : [-22, -34]
    limb(p, [[12, -66], [0, -46], hand], '#e8a03c', 7, 1.9)
    p.dot(hand[0], hand[1], 4.8).dot(hand[0], hand[1], 3.5, C.skin)
    const tip: Pt = goat ? [0, -9] : [-34, -32]
    p.line([hand, tip], 4.6).line([hand, tip], 2.2, '#d9a860').dot(tip[0], tip[1], 4.6).dot(tip[0], tip[1], 3.3, '#fff6e4')
    p.shape('#8fa6b0', [[50, -22], [74, -22], [71, 0], [53, 0]], 2).fill('#fff6e4', oval(62, -22, 11, 2.6), 0).line(curve([[50, -22], [62, -36], [74, -22]], false, 4), 1.7)
    for (const [x, y] of [[-58, 2], [-28, 1], [44, 2]] as const) p.fill('#fff6e4', oval(x, y, 4.4, 1.5), 0)
  },
})

/** He is showing her the bay. She says he looks thin. */
const call: Cut = {
  w: 128, h: 152, under: 6,
  draw(p) {
    boulder(p, 4, 4, 92, 46, 12, 1, 2.2)
    limb(p, [[4, -46], [26, -46], [28, -8]], '#3f6f92', 10, 2)
    limb(p, [[-2, -44], [16, -38], [14, -5]], '#3f6f92', 10, 2)
    for (const x of [18, 33]) p.shape('#2d2a33', curve([[x - 7, 0], [x - 7, -7], [x + 2, -7], [x + 9, -1]], true, 3), 1.5)
    p.shape('#4f9a78', curve([[-14, -40], [-16, -76], [-8, -92], [10, -92], [17, -76], [15, -42]], true, 5), 2.2)
    p.shape('#d9a24c', curve([[-30, -46], [-30, -78], [-16, -84], [-10, -62], [-14, -44]], true, 4), 1.9)
    head(p, 2, -107, 13.6, { look: 0.9, mouth: 'laugh' })
    p.shape('#fff0cf', curve([[-13, -112], [-9, -122], [4, -124], [15, -118], [17, -112], [2, -115]], true, 4), 1.7)
    limb(p, [[-9, -82], [2, -66], [16, -60]], '#4f9a78', 7, 1.9)
    limb(p, [[13, -82], [30, -84], [43, -96]], '#4f9a78', 7, 1.9)
    p.at(48, -108, () => {
      p.shape('#2c2f45', rect(-9, -15, 18, 30, 2), 1.7).fill('#bfe6d8', rect(-6.8, -12, 13.6, 23, 0.6), 0)
      p.fill('#8a5a9c', curve([[-6, 10], [-5, 4], [0, 2], [5, 4], [6, 10]], true, 3), 0)
      p.dot(0, -2.6, 4.8, C.skin).fill('#cfc8ba', curve([[-5, -3], [-4, -8], [0, -9], [4, -8], [5, -3], [0, -5.6]], true, 3), 0).dot(-1.7, -2, 0.7).dot(1.7, -2, 0.7).line(curve([[-1.8, 0.2], [0, 1.4], [1.8, 0.2]], false, 3), 0.8)
    }, 0.12)
    p.dot(43, -95, 5).dot(43, -95, 3.6, C.skin)
  },
}

/** Rong sụn: seaweed that crunches. It has to be turned as long as the sun is there. */
const weed = (p: Print, x: number, y: number, w: number, seed: number): void => {
  for (const [ink, thick] of [[C.black, 6], ['', 3]] as const) for (let i = 0; i < 9; i++) {
    const [a, h] = [x - w / 2 + (i / 8) * w, 7 + hash(i * 3 + seed) * 9]
    p.line(curve([[a - 9, y], [a - 3, y - h], [a + 4, y - h * 0.5], [a + 10, y - h * 0.9], [a + 13, y]], false, 4), thick, ink || ['#e8c86a', '#c9b45a', '#e09a8a', '#b8c46a'][i % 4]!)
  }
}
const raker = (pull: boolean): Cut => ({
  w: 306, h: 168, under: 8,
  draw(p) {
    p.shape('#5f9ab0', [[-146, 4], [-132, -9], [140, -9], [148, 4]], 1.8)
    for (const [x, w] of [[-96, 62], [-30, 58], [96, 66]] as const) weed(p, x, 1, w, x)
    body(p, { x: 44, y: 3, h: 146, coat: '#a05a8a', dots: '#f6cfe0', legs: '#3f3a4a', hem: 0.12, look: -0.8, hat: 2.4, left: [[-0.2, 0.62], pull ? [-0.2, 0.5] : [-0.3, 0.56]], right: [[0.04, 0.6], pull ? [-0.04, 0.6] : [-0.12, 0.66]] })
    const [a, b]: [Pt, Pt] = pull ? [[52, -94], [-40, -8]] : [[42, -106], [-68, -10]]
    p.line([a, b], 5.2).line([a, b], 2.6, '#d9a860')
    p.lines([-1, 0, 1, 2].map((i): Path => [[b[0] - 6 + i * 6, b[1] - 3 + i * 2], [b[0] - 9 + i * 6, b[1] + 9]]), 2.4).line([[b[0] - 14, b[1] - 6], [b[0] + 10, b[1] + 3]], 3.4)
    for (const [x, y] of pull ? [[14, -70], [35, -90]] as const : [[1, -79], [27, -98]] as const) p.dot(x, y, 5).dot(x, y, 3.5, C.skin)
  },
})

/** NHO: the red ones, the green ones, and those in a pot for the altar. */
const stand = (goat: boolean): Cut => ({
  w: 384, h: 210, under: 8,
  draw(p) {
    for (const x of [-104, 92]) p.shape('#8a5a34', rect(x - 3.4, -190, 6.8, 190, 1), 2)
    // Palm leaves for a roof.
    const roof = [[-134, -146], [-108, -176], [98, -178], [124, -148], [60, -142], [0, -145], [-70, -141]] as const
    p.shape('#c9a05a', curve(roof, true, 4), 2.3)
    p.lines(Array.from({ length: 17 }, (_, i): Path => [[-100 + i * 12.2, -174], [-124 + i * 15, -146 + hash(i) * 6]]), 1.4, '#8a6a34')
    p.shape('#fff3da', [[-92, -207], [82, -209], [84, -172], [-91, -170]], 2.3).text('NHO THÁI AN', -4, -190, 25, '#9c2f52')
    for (const [i, x] of [-82, -56, -30, 32, 58].entries()) bunch(p, x, -146, 34 + hash(i) * 6, i % 2 ? 'green' : 'red', i * 5)
    // She lets everybody taste. The goat has understood this at once.
    p.at(2, -22, () => {
      p.shape('#6fa08a', curve([[-20, 0], [-21, -48], [-12, -64], [12, -64], [21, -48], [20, 0]], true, 5), 2.2)
      for (let i = 0; i < 10; i++) p.dot(-15 + hash(i * 3) * 30, -8 - hash(i * 7) * 48, 2.2, '#f7e3b2')
      const [hx, hy] = goat ? [38, -66] : [36, -38]
      limb(p, [[16, -54], [30, -46], [hx, hy]], '#6fa08a', 8)
      limb(p, [[-16, -54], [-30, -42], [-28, -28]], '#6fa08a', 8)
      p.dot(hx, hy, 5.4).dot(hx, hy, 3.8, C.skin)
      if (!goat) bunch(p, hx + 2, hy, 26, 'green', 8)
      head(p, goat ? 2 : 1, -81, 14.2, { look: goat ? 0.9 : 0.5, mouth: goat ? 'laugh' : 'smile' })
      nonLa(p, goat ? 2 : 1, -88, 32, goat ? 0.12 : 0.04)
    })
    p.shape('#a56c3c', rect(-118, -46, 220, 8, 1), 2.2)
    for (const x of [-108, 90]) p.shape('#8a5a34', rect(x - 3.4, -38, 7, 38, 1), 2)
    const heapOf = (x: number, kind: keyof typeof GRAPES): void => { for (let i = 0; i < 6; i++) p.at(x + [-16, 0, 16, -8, 8, 0][i]!, -47 - [0, 0, 0, 11, 11, 21][i]!, () => bunch(p, 0, -13, 22, kind, i * 3 + x), Math.PI * 0.5 * (i % 2 ? 1 : -1) * 0.5) }
    heapOf(-84, 'red')
    heapOf(-36, 'green')
    weed(p, 38, -48, 34, 4)
    for (const x of [70, 86]) p.shape('#7a2f4c', rect(x - 6, -76, 12, 30, 3), 1.8).shape('#c9a24e', rect(x - 3, -84, 6, 8, 1), 1.5).fill('#fff3da', rect(x - 5, -68, 10, 12, 0), 0)
    p.shape('#fff3da', [[-100, -37], [-6, -37], [-7, -12], [-99, -12]], 1.8).text('RONG SỤN', -53, -24.6, 15, '#2f6f6a')
    // Under the table sits the shrinkage.
    if (goat) p.at(34, 0, () => local(p, { coat: '#ead9bd', dark: '#a5653c', gaze: 1, horns: 0, beard: false, mouth: 'grapes' }), 0, 0.5)
    else p.at(34, 0, () => local(p, { coat: '#ead9bd', dark: '#a5653c', gaze: -1, horns: 0, beard: false }), 0, 0.5)
    // Vines in a pot, with the grapes on: for those who have everything.
    for (const [x, s] of [[136, 1], [-156, 0.9]] as const) p.at(x, 0, () => {
      p.shape('#3f7fa0', [[-24, -36], [24, -36], [18, 0], [-18, 0]], 2.2).shape('#4f93b4', rect(-27, -43, 54, 9, 2), 2).fill('#fff3da', oval(0, -17, 9, 9), 0).text('TẾT', 0, -16.4, 9.4, '#c8402a')
      p.line(curve([[0, -42], [-12, -66], [10, -84], [-2, -112]], false, 5), 9).line(curve([[0, -42], [-12, -66], [10, -84], [-2, -112]], false, 5), 5.4, '#7f5a3c')
      p.line(curve([[2, -78], [20, -92], [28, -106]], false, 4), 5.4).line(curve([[2, -78], [20, -92], [28, -106]], false, 4), 2.8, '#7f5a3c')
      for (const [i, [a, b]] of ([[-20, -98], [6, -104], [26, -92], [-8, -78]] as const).entries()) bunch(p, a, b, 32, i === 1 ? 'green' : 'red', i * 7)
      for (const [i, [a, b]] of ([[-26, -108], [-10, -122], [8, -124], [24, -114], [34, -100], [-16, -110], [2, -112], [16, -106], [-30, -96]] as const).entries()) vine(p, a, b, 10, i - 3, i % 3 !== 1)
      p.line(curve([[-17, -36], [0, -31], [17, -36]], false, 4), 3.4, '#d8492f')
    }, 0, s)
  },
})

// In the clear water -----------------------------------------------------------------------------

const DEEP = '#1c5a5c'
/** What lies under water has taken on a little of its colour. */
const sunk = (c: string, t = 0.26): string => blend(q(c), SEA.near, t)

const bush = (p: Print, x: number, h: number, colour: string, seed: number): void => {
  const twigs: Pt[][] = []
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.7
    const top: Pt = [x + Math.sin(a) * h * 0.8, -h * (0.62 + hash(seed + i) * 0.4)]
    twigs.push(curve([[x + (i - 3) * h * 0.05, 2], [x + Math.sin(a) * h * 0.36, -h * 0.36], top], false, 4))
    twigs.push([[x + Math.sin(a) * h * 0.4, -h * 0.4], [x + Math.sin(a) * h * 0.4 + (hash(seed + i * 3) - 0.4) * h * 0.4, -h * (0.66 + hash(i + seed * 2) * 0.16)]])
  }
  for (const t of twigs) p.line(t, h * 0.13 + 3, DEEP)
  for (const t of twigs) p.line(t, h * 0.13, colour)
}
const brain = (p: Print, x: number, r: number, colour: string): void => {
  const out = curve([[x - r, 3], [x - r * 0.96, -r * 0.4], [x - r * 0.5, -r * 0.86], [x + r * 0.2, -r * 0.92], [x + r * 0.84, -r * 0.5], [x + r, 3]], false, 5)
  p.shape(colour, out, 1.9, DEEP)
  p.inside(out, () => { for (let i = 0; i < 5; i++) p.line(curve([[x - r, -i * r * 0.2 + 2], [x - r * 0.5, -i * r * 0.2 - 4], [x, -i * r * 0.2 + 3], [x + r * 0.5, -i * r * 0.2 - 4], [x + r, -i * r * 0.2 + 2]], false, 4), 1.6, blend(colour, DEEP, 0.42)) })
}
const plate = (p: Print, x: number, y: number, r: number, colour: string): void => void p.shape(blend(colour, DEEP, 0.5), [[x - r * 0.24, y], [x + r * 0.24, y], [x + r * 0.16, 4], [x - r * 0.16, 4]], 1.6, DEEP)
  .shape(colour, curve([[x - r, y], [x - r * 0.6, y - r * 0.24], [x + r * 0.5, y - r * 0.26], [x + r, y - r * 0.04], [x + r * 0.6, y + r * 0.2], [x - r * 0.6, y + r * 0.2]], true, 5), 1.9, DEEP)
  .line(curve([[x - r * 0.6, y - r * 0.06], [x, y - r * 0.14], [x + r * 0.6, y - r * 0.08]], false, 4), 1.4, blend(colour, '#fff6dc', 0.5))
const urchin = (p: Print, x: number, y: number, r: number): void => { for (let i = 0; i < 13; i++) p.line([[x, y], [x + Math.cos(i * 0.483) * r * 2.1, y + Math.sin(i * 0.483) * r * 1.7]], 1.3, '#2a2440'); p.dot(x, y, r, '#2a2440').dot(x - r * 0.3, y - r * 0.3, r * 0.24, '#8f9ad0') }

const garden: Cut = {
  w: 250, h: 66, under: 12,
  draw(p) {
    p.fill(q('#3f8f7c') + '80', oval(0, 5, 120, 8), 0)
    bush(p, -78, 48, sunk('#e8955a'), 3)
    plate(p, 62, -30, 38, sunk('#c98ab0'))
    brain(p, -24, 30, sunk('#e0b850'))
    bush(p, 26, 34, sunk('#e58a9a'), 8)
    brain(p, 96, 17, sunk('#b0a05a'))
    urchin(p, -44, -1, 5.4)
    urchin(p, 58, 2, 4.6)
    p.at(4, 5, () => void p.shape(sunk('#e2703c', 0.12), curve(Array.from({ length: 10 }, (_, i): Pt => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 4 : 10), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 2.4 : 6)]), true, 2), 1.3, DEEP))
  },
}
const garden2: Cut = {
  w: 230, h: 60, under: 12,
  draw(p) {
    p.fill(q('#3f8f7c') + '80', oval(0, 5, 108, 8), 0)
    plate(p, -64, -26, 34, sunk('#d99a5a'))
    bush(p, -14, 46, sunk('#a57ab8'), 12)
    brain(p, 40, 26, sunk('#d98a70'))
    bush(p, 86, 32, sunk('#e8c05a'), 5)
    brain(p, -96, 14, sunk('#8fae6a'))
    // The octopus has moved into a sandal. It is dry inside, he says.
    p.at(4, 4, () => {
      p.shape(sunk('#4f86b0', 0.1), curve([[-20, 0], [-18, -8], [0, -10], [20, -8], [22, 0], [0, 4]], true, 4), 1.6, DEEP)
      p.shape(sunk('#d8674a', 0.12), curve([[-8, -7], [-10, -18], [-2, -25], [7, -20], [7, -8]], true, 4), 1.7, DEEP)
      for (const s of [-1, 1]) p.dot(-1 + s * 3.6, -13, 2.6, '#fff6dc').dot(-0.4 + s * 3.6, -13, 1.2, DEEP).line(curve([[s * 5, -7], [s * 14, -10], [s * 18, -3], [s * 24, -6]], false, 4), 3, sunk('#d8674a', 0.12))
    })
  },
}
const parked: Cut = {
  // Of course there is room to park down there.
  w: 180, h: 66, under: 12,
  draw(p) {
    p.fill(q('#3f8f7c') + '80', oval(0, 5, 84, 7), 0)
    bush(p, -58, 40, sunk('#e58a9a'), 6)
    p.at(4, 0, () => hooded(p), 0, 0.21)
    for (const [x, y, r] of [[14, -38, 1.6], [18, -46, 2.2], [13, -55, 2.8]] as const) p.line(oval(x, y, r), 1, '#f0fff6', true)
    brain(p, 40, 22, sunk('#e0b850'))
    bush(p, 70, 28, sunk('#a57ab8'), 9)
  },
}

/** Fish of all the colours that are left when the sun has painted the mountain. */
const fishes: Cut = {
  w: 220, h: 62, under: 6,
  draw(p) {
    for (const [i, [x, y, l]] of ([[-82, -40, 15], [-48, -22, 18], [-20, -46, 14], [6, -26, 17], [36, -44, 15], [58, -18, 16], [88, -34, 14], [-88, -10, 13], [22, -6, 13]] as const).entries()) {
      const [coat, band] = ([['#f2c14e', '#3f6f92'], ['#e8803c', '#fff6dc'], ['#5fa0d0', '#f2c14e'], ['#fff0c0', '#2a2440']] as const)[i % 4]!
      const out = curve([[x + l, y], [x + l * 0.3, y - l * 0.52], [x - l * 0.6, y - l * 0.1], [x - l * 1.1, y - l * 0.46], [x - l * 1.04, y + l * 0.4], [x - l * 0.6, y + l * 0.12], [x + l * 0.3, y + l * 0.5]], true, 4)
      p.shape(sunk(coat, 0.08), out, 1.6, DEEP).inside(out, () => { for (const u of [0.42, -0.12]) p.line([[x + l * u, y - l], [x + l * u, y + l]], l * 0.17, sunk(band, 0.1)) }).line(out, 1.5, DEEP, true).dot(x + l * 0.62, y - l * 0.1, 1.5, DEEP)
    }
  },
}

/** What one sees of people who are looking at fish. */
const divers = (kick: boolean): Cut => ({
  w: 300, h: 80, under: 20,
  draw(p) {
    // He floats, as if dropped there; only the pipe is at work.
    p.at(-62, 0, () => {
      const k = kick ? 6 : -4
      limb(p, [[-22, -4], [-44, -6 - k * 0.4], [-60, -4 + k]], C.skin, 7, 1.8)
      limb(p, [[-22, 0], [-42, 4 + k * 0.4], [-58, 4 - k]], C.skin, 7, 1.8)
      for (const [y, t] of [[-4 + k, 0.2], [4 - k, -0.1]] as const) p.at(-62, y, () => p.shape('#f2c14e', curve([[2, -4], [-22, -9], [-26, 0], [-22, 8], [2, 4]], true, 4), 1.8), t)
      p.shape(C.skin, curve([[-6, -11], [22, -13], [34, -6], [32, 5], [14, 8], [-8, 6]], true, 5), 2).shape('#e0703c', curve([[-28, -9], [-6, -12], [0, -4], [-6, 7], [-28, 6]], true, 5), 2)
      limb(p, [[24, -4], [40, 4], [54, 3]], C.skin, 6, 1.8)
      p.shape(C.black, oval(42, -9, 11, 10.4), 1.8).line([[33, -13], [51, -13]], 3.4, '#3f86b0')
      p.line(curve([[50, -8], [56, -16], [54, -36]], false, 4), 5.6).line(curve([[50, -8], [56, -16], [54, -36]], false, 4), 3, '#e8492f')
      for (const [x, y, r] of [[56, -44, 1.6], [50, -50, 2.2], [59, -55, 1.4]] as const) p.dot(x, y, r, '#f0fff6')
      p.lens(0, 9, 150, 4, FOAM, 0.9)
    })
    // She has come up to tell somebody. There is nobody else, so she tells the goat.
    p.at(84, 0, () => {
      p.shape('#a05a8a', curve([[-15, 6], [-15, -14], [-8, -22], [8, -22], [15, -14], [15, 6]], true, 5), 2)
      limb(p, [[-12, -15], [-26, -28], [-34, kick ? -48 : -40]], C.skin, 5.4, 1.7)
      limb(p, [[12, -15], [26, -4], [34, 2]], C.skin, 5.4, 1.7)
      head(p, 0, -35, 12.4, { look: -0.4, mouth: kick ? 'oh' : 'laugh' })
      p.shape('#bfe6d8', rect(-13, -43, 22, 11, 4), 2.2).line([[-2, -43], [-2, -32]], 1.4).dot(-7, -36.6, 1.5).dot(3, -36.6, 1.5)
      nonLa(p, 0, -44, 27, -0.08)
      p.lens(0, 7, 78, 4.6, FOAM, 0.95)
    })
  },
})

const turtle: Cut = {
  // They come ashore on these beaches in summer, as their mothers did. Nobody has to tell them to go home.
  w: 150, h: 60, under: 34,
  draw(p) {
    const skin = sunk('#8fa05a', 0.16)
    p.fill(q('#2f8478') + '66', oval(6, 26, 52, 8), 0)
    p.shape(skin, curve([[24, -16], [40, -34], [34, -48], [22, -40], [12, -18]], true, 5), 1.9, DEEP).shape(skin, curve([[20, 6], [38, 20], [30, 30], [16, 22], [8, 8]], true, 5), 1.9, DEEP)
    p.shape(skin, curve([[-34, -14], [-54, -22], [-56, -14], [-38, -6]], true, 4), 1.7, DEEP).shape(skin, curve([[-32, 2], [-50, 12], [-46, 18], [-28, 8]], true, 4), 1.7, DEEP)
    p.shape(skin, curve([[36, -10], [50, -17], [64, -12], [66, -4], [56, 1], [38, -1]], true, 5), 1.9, DEEP).dot(57, -9.4, 1.8, DEEP).line(curve([[60, -3], [64, -3.6], [66, -5]], false, 3), 1.2, DEEP)
    const shell = curve([[-40, -6], [-30, -20], [-4, -28], [24, -22], [40, -8], [30, 6], [0, 12], [-28, 6]], true, 6)
    p.shape(sunk('#b07a44', 0.14), shell, 2.1, DEEP)
    p.inside(shell, () => {
      for (const [x, y, r] of [[-20, -8, 9], [2, -9, 10], [24, -8, 9], [-9, -22, 8], [13, -21, 8], [-9, 5, 8], [13, 5, 8]] as const) p.shape(sunk('#d9a860', 0.12), Array.from({ length: 6 }, (_, i): Pt => [x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r * 0.74]), 1.5, DEEP)
    })
  },
}

// What moves -------------------------------------------------------------------------------------

/** Motorbikes on the road in the cliff, each no longer than an ant, each with too much on it. */
const LENGTHS = ROAD.reduce<number[]>((sum, [x, y], i) => [...sum, i ? sum[i - 1]! + Math.hypot(x - ROAD[i - 1]![0], y - ROAD[i - 1]![1]) : 0], [])
const ants = ({ g, time }: Live): void => {
  const long = LENGTHS.at(-1)!
  for (let i = 0; i < 7; i++) {
    const way = i % 3 === 2 ? -1 : 1
    const t = ((time * (7 + hash(i) * 4) * way + i * 97) % long + long) % long
    const n = Math.max(1, LENGTHS.findIndex((l) => l >= t))
    const [[x0, y0], [x1, y1], u] = [ROAD[n - 1]!, ROAD[n]!, (t - LENGTHS[n - 1]!) / (LENGTHS[n]! - LENGTHS[n - 1]!)]
    const [x, y] = [x0 + (x1 - x0) * u - 55, y0 + (y1 - y0) * u + 1]
    g.fillStyle = ROCK.key
    g.fillRect(x - 4, y - 2, 8, 2)
    g.fillStyle = q(COATS[(i * 3) % 7]!)
    g.fillRect(x - 1.4, y - 7, 3, 5)
    g.fillStyle = q(COATS[(i * 5 + 2) % 7]!)
    g.fillRect(x - 5 * Math.sign((x1 - x0) * way || 1) - 1.6, y - 6.4 - (i % 2) * 2.4, 4, 4.4 + (i % 2) * 2.4)
    g.fillStyle = FOAM
    g.beginPath()
    g.arc(x, y - 8.4, 1.6, 0, 7)
    g.fill()
  }
}

/** Swiftlets, coming home to their cave. */
const swifts = ({ g, time }: Live): void => {
  g.strokeStyle = q('#4a3f56')
  g.lineCap = 'round'
  g.lineWidth = 1.5
  g.beginPath()
  for (let i = 0; i < 15; i++) {
    const t = time * (0.1 + hash(i) * 0.05) + i * 0.9
    const [x, y] = [-190 + Math.sin(t) * (90 + hash(i * 3) * 80), -206 - hash(i * 5) * 80 + Math.cos(t * 1.7) * 20]
    const [s, beat] = [3.6 + hash(i * 7) * 2.6, Math.sin(time * 7 + i * 2)]
    g.moveTo(x - s, y - beat * 2)
    g.quadraticCurveTo(x - s * 0.3, y - 1.6, x, y)
    g.quadraticCurveTo(x + s * 0.3, y - 1.6, x + s, y - beat * 2)
  }
  g.stroke()
}

/** Long thin clouds that have caught fire on one side. */
const veils = ({ g }: Live): void => {
  for (const [x, y, w, h, body, lip] of [[-60, -334, 380, 5, '#8fa6b0', '#ffe2b4'], [300, -286, 420, 6, '#b5aca8', '#ffdca0'], [-420, -272, 440, 6, '#a9aaac', '#ffdca4'], [-250, -214, 300, 5, '#dcb89a', '#ffe6b0'], [560, -210, 320, 5, '#dcb89a', '#ffe6b0'],
    [-640, -196, 300, 5, '#e0bc98', '#ffe6b0']] as const) {
    for (const [dx, dy, k, colour] of [[w * 0.12, -h * 1.6, 0.6, body], [-w * 0.18, -h * 2.8, 0.3, body], [0, 0, 1, lip], [w * 0.28, h * 1.7, 0.34, lip]] as const) {
      const [cx, cy, l] = [x + dx, y + dy, w * k]
      g.fillStyle = q(colour)
      g.beginPath()
      g.moveTo(cx - l / 2, cy)
      g.bezierCurveTo(cx - l * 0.28, cy - h * 0.5, cx - l * 0.1, cy - h * 1.3, cx + l * 0.05, cy - h)
      g.bezierCurveTo(cx + l * 0.18, cy - h * 0.7, cx + l * 0.36, cy - h * 0.3, cx + l / 2, cy)
      g.bezierCurveTo(cx + l * 0.2, cy + h * 0.3, cx - l * 0.1, cy + h * 0.7, cx - l / 2, cy)
      g.fill()
    }
  }
}

/** The sea runs over the upper storey of the reef and falls down on the lower one, in curtains. */
const spill = ({ g, time }: Live): void => {
  const swell = 0.55 + 0.45 * Math.sin(time * 0.7)
  g.fillStyle = FOAM
  for (const [from, to, y0, drop] of [[-150, -100, -30, 20], [-80, 10, -36, 22], [34, 92, -36, 22], [112, 158, -30, 20], [-186, -120, -8, 14], [-96, -10, -9, 15], [20, 110, -9, 15], [128, 190, -8, 14]] as const) {
    g.globalAlpha = 0.5 + 0.4 * swell
    g.beginPath()
    for (let x = from; x < to; x += 5) {
      const h = hash(x * 1.3 + y0)
      const long = drop * (0.6 + h * 0.5)
      g.rect(x, y0 + 2 * Math.sin(x * 0.2), 1.6 + h * 2.6, long * (0.7 + 0.3 * Math.sin(time * 5 + x)))
    }
    g.fill()
    g.globalAlpha = 0.95
    g.beginPath()
    g.ellipse((from + to) / 2, y0 + 1, (to - from) / 2 + 3, 1.8 + swell, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 0.95
  g.beginPath()
  for (let i = 0; i < 20; i++) {
    const [x, half] = [-208 + i * 22 + hash(i) * 8, 10 + hash(i * 3) * 12 + 5 * Math.sin(time * 1.4 + i)]
    g.moveTo(x - half, 9)
    g.quadraticCurveTo(x, 2 - 5 * swell * hash(i * 5), x + half, 9)
    g.quadraticCurveTo(x, 13, x - half, 9)
  }
  g.fill()
  g.globalAlpha = 1
}

const SHORE = 0.66
/** Emerald as far as the rocks, then a strip of gold dust with stones in it. */
const cove = (f: Field): void => {
  const { g, w, time } = f
  const band = (d: number, swing: number, colour: string, seed: number, pace = 0): void => {
    const m = f.m(d)
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-10, f.y(d))
    for (let x = -10; x <= w + 12; x += 12) {
      const at = f.at + (x - w / 2) / m
      g.lineTo(x, f.y(d + swing * (Math.sin(at * 0.5 + seed) * 0.6 + Math.sin(at * 0.21 + seed * 2.1) + Math.sin(at * 1.7 + seed) * 0.3) + pace * Math.sin(time * 0.8 + seed + at * 0.12)))
    }
    g.lineTo(w + 12, f.foot + 80)
    g.lineTo(-12, f.foot + 80)
    g.fill()
  }
  band(0.22, 0.014, SEA.mid, 1)
  band(0.38, 0.018, q('#4bb99e'), 2.2)
  band(0.5, 0.018, SEA.near, 4)
  g.fillStyle = q('#f3f0c4')
  g.globalAlpha = 0.85
  g.beginPath()
  for (let row = 0; row < 7; row++) {
    const d = 0.07 + row * 0.075
    const step = 1.5 / (d + 0.3)
    const reach = w / 2 / f.m(d) + 1
    for (let i = Math.floor((f.at - reach) / step); i <= (f.at + reach) / step; i++) {
      if (hash(i * 3.1 + row * 17) < 0.5) continue
      const half = (5 + hash(i * 5 + row) * 13) * (0.5 + d) * (0.7 + 0.5 * Math.sin(time * 1.2 + i * 2 + row)) * (f.m(1) / 90 + 0.35)
      const [x, y, thick] = [f.x((i + hash(i + row * 3)) * step, d), f.y(d + hash(i * 7) * 0.05), 0.8 + d * 1.6]
      if (half < 2) continue
      g.moveTo(x - half, y)
      g.quadraticCurveTo(x, y - thick, x + half, y)
      g.quadraticCurveTo(x, y + thick, x - half, y)
    }
  }
  g.fill()
  g.globalAlpha = 1
  band(SHORE - 0.03, 0.016, SEA.pale, 5.5, 0.01)
  band(SHORE - 0.01, 0.016, FOAM, 5.6, 0.012)
  band(SHORE + 0.02, 0.016, DUST.wet, 5.6, 0.01)
  band(SHORE + 0.06, 0.016, DUST.dry, 5.8)
}

/** The road stands on what was blasted out of the mountain: boulders, side by side, down to the water. */
const rubble = (f: Field): void => {
  const { g, w, foot } = f
  const m = f.m(1)
  const reach = w / 2 / m + 1
  const row = m * 0.2
  // The road may climb on either side of the page, and the stones with it. What is too much is cut off by the road.
  const rows = clamp(Math.ceil((foot - f.top) / row) + 3, 4, 8)
  g.fillStyle = ROCK.deep
  g.fillRect(-10, f.top - m * 2, w + 20, foot - f.top + m * 2.2)
  // No two alike: big ones, with small ones wedged between them.
  const stones: (readonly [x: number, y: number, k: number, h: number, seed: number])[] = []
  for (let n = rows - 1; n >= 0; n--) for (let i = Math.floor((f.at - reach) / 0.62); i <= (f.at + reach) / 0.62; i++) {
    const seed = i * 3.7 + n * 19
    const big = hash(seed)
    stones.push([f.x((i + (n % 2) * 0.5 + (hash(seed + 1) - 0.5) * 0.34) * 0.62, 1), foot + m * 0.05 - n * row + (hash(seed + 2) - 0.5) * m * 0.13, m * (0.2 + big * 0.18), m * (0.15 + big * 0.15 + hash(seed + 3) * 0.05), seed])
    if (big < 0.45) stones.push([f.x((i + 0.52 + (n % 2) * 0.5) * 0.62, 1), foot + m * 0.05 - n * row, m * 0.11, m * 0.11, seed + 7])
  }
  const shape = (x: number, y: number, k: number, h: number, seed: number, s: number): void => {
    const j = (i: number): number => (hash(seed + i * 1.9) - 0.5) * 0.3
    const cx = x - (1 - s) * k * 0.7
    const [a, b] = [k * s, h * s]
    g.moveTo(cx - a, y)
    g.quadraticCurveTo(cx - a * (1.06 + j(4)), y - b * (0.7 + j(5)), cx - a * (0.55 + j(6)), y - b * (0.95 + j(7)))
    g.quadraticCurveTo(cx + a * j(8), y - b * (1.12 + j(9) * 0.5), cx + a * (0.56 + j(10)), y - b * (0.86 + j(11)))
    g.quadraticCurveTo(cx + a * (1.06 + j(12)), y - b * (0.5 + j(13)), cx + a, y)
    g.quadraticCurveTo(cx + a * 0.9, y + h * 0.34 * s, cx, y + h * 0.3 * s)
    g.quadraticCurveTo(cx - a * 0.95, y + h * 0.36 * s, cx - a, y)
    g.closePath()
  }
  for (const [tone, body, light] of [[0, ROCK.shade, q('#93544a')], [1, ROCK.mid, ROCK.rust], [2, q('#93544a'), ROCK.lit]] as const) for (const [colour, s] of [[ROCK.key, 1.07], [body, 1], [light, 0.66]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [x, y, k, h, seed] of stones) if (Math.floor(hash(seed + 5) * 3) === tone) shape(x, y, k, h, seed, s)
    g.fill()
  }
}

/** One can count the stones on the bottom, and whatever swims over them counts you. */
const reef = (f: Field): void => {
  const { g, w, top, foot, time } = f
  const u = f.m(1) / 100
  // A hem of foam under the rocks.
  g.fillStyle = FOAM
  g.beginPath()
  const near = w / 2 / f.m(1.2) + 1
  for (let i = Math.floor((f.at - near) / 0.42); i <= (f.at + near) / 0.42; i++) {
    const [x, half, lap] = [f.x((i + hash(i)) * 0.42, 1.2), (16 + hash(i * 3) * 24) * u, 3 * Math.sin(time * 1.2 + i * 0.6)]
    g.moveTo(x - half, top - 1)
    g.quadraticCurveTo(x, top + (6 + hash(i * 7) * 7 + lap) * u * 1.5, x + half, top - 1)
  }
  g.fill()
  // Meadows of weed, and paler places where there is only sand.
  for (const [colour, seed, strength] of [['#2a8f7f', 3, 0.3], ['#d8f0c0', 11, 0.26]] as const) {
    g.fillStyle = q(colour)
    g.globalAlpha = strength
    g.beginPath()
    for (let row = 0; row < 8; row++) {
      const d = 1.42 + row * 0.24
      const [y, m] = [f.y(d), f.m(d)]
      if (y > foot + 30) break
      const reach = w / 2 / m + 3
      for (let i = Math.floor((f.at - reach) / 3); i <= (f.at + reach) / 3; i++) {
        const h = hash(i * 3.3 + row * 13 + seed)
        if (h < 0.55) continue
        const [x, rx] = [f.x((i + hash(i * 5 + row)) * 3, d), m * (0.5 + h * 0.8)]
        const [ry, lean] = [m * 0.13 * (0.7 + h), (hash(i + row * 7) - 0.5) * rx]
        g.moveTo(x - rx, y)
        g.bezierCurveTo(x - rx * 0.7, y - ry * 0.4, x - rx * 0.4 + lean, y - ry * 1.5, x + lean * 0.6, y - ry * 0.7)
        g.bezierCurveTo(x + rx * 0.3, y - ry * 0.2, x + rx * 0.6, y - ry * 1.1, x + rx, y)
        g.bezierCurveTo(x + rx * 0.5, y + ry * 0.5, x + rx * 0.2 - lean, y + ry * 1.4, x - lean * 0.4, y + ry * 0.6)
        g.bezierCurveTo(x - rx * 0.4, y + ry * 0.1, x - rx * 0.7, y + ry * 0.9, x - rx, y)
      }
    }
    g.fill()
  }
  // Light that has fallen into it and cannot get out again.
  g.lineCap = 'round'
  for (const [first, last, colour, strength] of [[0, 4, '#f4ffdc', 0.75], [4, 8, '#d6f7cc', 0.5], [8, 13, '#8fdcb4', 0.45]] as const) {
    g.strokeStyle = q(colour)
    g.globalAlpha = strength
    g.lineWidth = 1.6 * u + 0.5
    g.beginPath()
    for (let row = first; row < last; row++) {
      const d = 1.34 + row * 0.13 + row * row * 0.008
      const y = f.y(d)
      if (y > foot + 8) break
      const [m, step] = [f.m(d), 0.58 + row * 0.03]
      const reach = w / 2 / m + 1
      for (let i = Math.floor((f.at - reach) / step); i <= (f.at + reach) / step; i++) {
        if (hash(i * 3.1 + row * 13) < 0.24) continue
        const x = f.x((i + hash(i + row * 7) * 0.4 + Math.sin(time * 0.8 + i * 1.3 + row) * 0.07) * step, d)
        const [half, h] = [m * (0.17 + hash(i * 5 + row) * 0.12), m * (0.045 + 0.02 * Math.sin(time + i))]
        g.moveTo(x - half, y)
        g.quadraticCurveTo(x - half * 0.4, y - h * 1.6, x, y - h * 0.2)
        g.quadraticCurveTo(x + half * 0.5, y + h * 1.4, x + half, y)
        g.moveTo(x, y - h * 0.2)
        g.quadraticCurveTo(x + half * 0.2, y - h * 1.6, x + half * 0.7, y - h * 2)
      }
    }
    g.stroke()
  }
  g.globalAlpha = 1
}

export const vinhhy: Land = {
  light: {
    sky: [[0, q('#1f4a78')], [0.26, q('#3b769c')], [0.52, q('#9dadA8')], [0.76, q('#f3c48c')], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.12, y: 0.7, r: 34, colour: q('#fff4cc'), glow: '#ffe9a8c0' },
    tint: TINT, coat: '#fff5e8', dark: 0,
  },
  cuts: {
    massif, capes1: capes(1), capes2: capes(-1), fleet, glass1: glass(false), glass2: glass(true), rai1: rai(false), rai2: rai(true), pergola, pick1: picker(false), pick2: picker(true), herd1: herd(-1), herd2: herd(0), herd3: herd(1),
    trot1: admirer(0), trot2: admirer(1), cactus, kerbs, daub1: daub(false), daub2: daub(true), call, rake1: raker(false), rake2: raker(true), stand1: stand(false), stand2: stand(true),
    garden, garden2, parked, fishes, dive1: divers(false), dive2: divers(true), turtle,
  },
  plain: { wash: [[0, q('#7fae9c')], [0.12, SEA.far], [1, SEA.near]], marks: 'none', ink: SEA.mid, glitter: 0.9, paint: cove },
  bank: { deep: 24, wash: [[0, ROCK.shade], [1, ROCK.deep]], marks: 'none', ink: ROCK.key, line: 'none', paint: rubble },
  near: { wash: [[0, q('#c4ecc0')], [0.3, SEA.near], [0.62, SEA.mid], [1, q('#20817f')]], marks: 'none', ink: SEA.mid, level: true, paint: reef },
  lay({ put, live }) {
    const hero = { across: 0.17 }
    live(30, 0.004, veils, hero)
    put('capes1', 30, 0.003, { ...hero, dx: -4.3 })
    put('capes2', 30, 0.004, { ...hero, dx: 4.9, size: 1.12 })
    put('massif', 30, 0.04, { ...hero, dx: 0.35 })
    live(30, 0.0401, ants, { ...hero, dx: 0.35 })
    live(30, 0.041, swifts, hero)
    put('fleet', 30, 0.1, { ...hero, dx: 0.5, mirror: 0.35, moves: 'float', pace: 0.5 })
    const poses = (before: string, after: string, at: number, depth: number, turn: number, look: object = {}): void => {
      put(before, at, depth, { ...look, when: [-99, turn] })
      put(after, at, depth, { ...look, when: [turn, 99] })
    }
    poses('glass1', 'glass2', 12, 0.34, -2.4, { moves: 'float', pace: 0.7 })
    poses('rai1', 'rai2', 43, 0.54, -1)
    live(43, 0.541, spill)
    // The roadside.
    for (const [at, size, flip] of [[4.4, 1, false], [22.8, 0.8, true], [35.8, 0.95, false], [55.2, 1, true]] as const) put('cactus', at, 0.93, { size, flip })
    for (const at of [8.4, 11.6, 31.6, 50.2]) put('kerbs', at, 0.985)
    put('pergola', 19.6, 0.9)
    poses('pick1', 'pick2', 19.3, 0.96, -1.4)
    put('call', 14.4, 0.96)
    poses('daub1', 'daub2', 52.8, 0.97, -1.2)
    put('herd1', 26.7, 0.93, { when: [-99, -1.6] })
    put('herd2', 26.7, 0.93, { when: [-1.6, 1] })
    put('herd3', 26.7, 0.93, { when: [1, 99] })
    put('trot1', 33.4, 0.99, { rides: 0.55, turns: ['trot2'], every: 0.22, when: [-1.4, 99] })
    put('rake1', 39, 0.95, { turns: ['rake2'], every: 0.9 })
    poses('stand1', 'stand2', 46.1, 0.95, -1.6)
    // In the water.
    for (const [cut, at, depth, flip] of [['garden', 3, 1.5, false], ['garden2', 8.4, 1.62, false], ['garden', 14.6, 1.7, true], ['garden2', 21.4, 1.52, true], ['parked', 26, 1.6, false], ['garden', 31, 1.72, false], ['garden2', 36, 1.5, false],
      ['garden', 42.2, 1.64, true], ['garden2', 47.4, 1.72, false], ['garden', 52.6, 1.54, false], ['garden', 57.6, 1.7, true], ['garden2', 5.4, 2.5, false], ['garden', 11.6, 2.9, false], ['garden', 18.6, 2.6, true], ['garden2', 24, 3, false],
      ['garden', 29, 2.7, false], ['garden2', 35, 2.95, true], ['garden', 40.6, 2.6, false], ['garden2', 46, 2.9, false], ['garden', 51, 2.6, true],
      ['garden2', 14, 2.3, true], ['garden', 22, 2.36, false], ['garden2', 32, 2.3, false], ['garden', 38, 2.2, true], ['garden2', 43.6, 2.36, true], ['garden', 49, 2.3, false], ['garden2', 56, 2.5, false]] as const) put(cut, at, depth, { flip })
    for (const [i, [at, depth]] of ([[6, 1.6], [12, 1.52], [23.8, 1.66], [33.4, 1.55], [44.8, 1.58], [50, 1.68], [30, 2.1], [8, 2.2], [15, 2.6], [19.6, 2.2], [27, 2.4], [34.6, 2.6], [41, 2.9], [47.4, 2.6], [53, 2.2]] as const).entries()) put('fishes', at, depth, { flip: i % 2 === 1, moves: 'float', rides: 0.08 + (i % 3) * 0.05 })
    put('dive1', 18, 1.62, { turns: ['dive2'], every: 0.6, moves: 'float', rides: 0.1 })
    put('turtle', 39, 1.64, { moves: 'float', rides: 0.3, pace: 0.7 })
    put('turtle', 9, 2.9, { moves: 'float', rides: 0.2, pace: 0.6, flip: true })
  },
}

export { vinhhy as land }
