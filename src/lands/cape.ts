import { hooded } from '../art/hooded.ts'
import { C, blend, curve, grainTile, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { ridge } from '../art/nature.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * The coast of Phú Yên at six in the morning. The road doubles back here, so that once, and only once, the sea lies behind it and the sun
 * comes up inside the picture: first past the lighthouse, then past the stone plates.
 */

const TINT = '#ffe6d0'
/** A colour as it is to be seen in this light. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#ffd982')
/** The sun: its size in picture centimetres, and how much of the sky it climbs on the way. */
const SUN = 52
const CLIMB = 0.26
const SKY = [[0, q('#174670')], [0.28, q('#326892')], [0.62, q('#eba089')], [1, HAZE]] as const
const GLOW = '#fff0b8a8'
/** The sea where it is furthest away. */
const WATER = q('#ffc27c')
const KEY = q('#15121e')
const ROCK = { lit: q('#8a6470'), mid: q('#54445a'), shade: q('#33304a'), rim: q('#f0a274') }
const SKIN = q('#f0c08f')

const alpha = (v: number): string => Math.round(Math.min(1, Math.max(0, v || 0)) * 255).toString(16).padStart(2, '0')
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

/** A ribbon along a path, thin at both ends. */
const ribbon = (path: Path, width: number): Pt[] => {
  const mid = curve(path, false, 5)
  const side = (s: number): Pt[] => mid.map(([x, y], i) => {
    const [[x0, y0], [x1, y1]] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const [dx, dy, k] = [x1 - x0, y1 - y0, (s * width * Math.sin((i / (mid.length - 1)) * Math.PI) ** 0.8) / 2]
    const d = Math.hypot(dx, dy) || 1
    return [x - (dy / d) * k, y + (dx / d) * k]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** An arm or a leg: the dark line first, and the colour in it. */
const limb = (p: Print, path: Path, colour: string, width = 8, ink: string = C.black): Print => p.line(path, width + 3.6, ink).line(path, width, colour)

type Mouth = 'smile' | 'laugh' | 'oh' | 'asleep'
/** A head that looks to the left (-1), at you (0) or to the right (1). */
function head(p: Print, x: number, y: number, r: number, look = 0, mouth: Mouth = 'smile', hair: string = C.black, ink: string = C.black): void {
  const f = look * r * 0.34
  p.shape(C.skin, oval(x, y, r * 0.94, r), Math.max(1.3, r * 0.17), ink)
  p.fill(hair, curve([[x - r * 1.02, y - r * 0.02], [x - r * 0.98, y - r * 0.72], [x - r * 0.3, y - r * 1.14], [x + r * 0.5, y - r * 1.06], [x + r * 1.02, y - r * 0.5],
    [x + r * 1, y - r * 0.02], [x + r * 0.62 + f * 0.6, y - r * 0.5], [x - r * 0.5 + f * 0.6, y - r * 0.5]], true, 4), 0)
  for (const s of [-1, 1]) {
    const [ex, ey] = [x + f + s * r * 0.36, y + r * 0.06]
    if (mouth === 'asleep') p.line([[ex - r * 0.17, ey], [ex + r * 0.17, ey]], Math.max(1, r * 0.13), ink)
    else p.dot(ex, ey, Math.max(0.9, r * (mouth === 'oh' ? 0.15 : 0.11)), ink)
  }
  if (mouth === 'laugh') p.shape(C.red, curve([[x + f - r * 0.32, y + r * 0.34], [x + f, y + r * 0.42], [x + f + r * 0.32, y + r * 0.34], [x + f, y + r * 0.8]], true, 4), 1.1, ink)
  else if (mouth === 'oh') p.fill(ink, oval(x + f, y + r * 0.52, r * 0.15, r * 0.2), 0)
  else p.line(curve([[x + f - r * 0.28, y + r * 0.46], [x + f, y + r * (mouth === 'asleep' ? 0.46 : 0.6)], [x + f + r * 0.28, y + r * 0.46]], false, 3), Math.max(1, r * 0.11), ink)
}

const nonLa = (p: Print, x: number, y: number, r: number, tilt = 0): Print =>
  p.at(x, y, () => p.shape('#f0d49a', [[-r, 0], [-r * 0.1, -r * 0.88], [r * 0.1, -r * 0.88], [r, 0], [0, r * 0.2]], 2)
    .lines([[[-r * 0.5, -r * 0.04], [0, -r * 0.84]], [[r * 0.5, -r * 0.04], [0, -r * 0.84]]], 1), tilt)

// The first cape --------------------------------------------------------------------------------

/** The tower stands at 0, the drawing round +80. Heights above the water. */
const HEADLAND: Path = curve(([
  [-106, 0], [-102, 18], [-92, 32], [-84, 40], [-77, 66], [-64, 80], [-55, 110], [-40, 134], [-29, 162], [-12, 182], [10, 188], [60, 190], [104, 184], [136, 168], [160, 142],
    [182, 124], [204, 118],
  [226, 98], [244, 66], [262, 48], [282, 34], [298, 0],
] as const).map(([x, h]): Pt => [x - 80, -h]), false, 5)

/** From where to where it reaches at a height. */
const HILLSIDE = (up: number): readonly [number, number] | undefined => {
  const wide = HEADLAND.filter(([, y]) => -y >= up).map(([x]) => x)
  return wide.length > 1 ? [Math.min(...wide), Math.max(...wide)] : undefined
}
/** The same shape, a hair larger on every side. */
const grow = (path: Path, by: number): Pt[] => {
  const n = path.length
  const turns = Math.sign(path.reduce((sum, [x, y], i) => sum + x * path[(i + 1) % n]![1] - path[(i + 1) % n]![0] * y, 0))
  return path.map(([x, y], i) => {
    const [[a, b], [c, d]] = [path[(i + n - 1) % n]!, path[(i + 1) % n]!]
    const long = Math.hypot(c - a, d - b) || 1
    return [x + ((d - b) / long) * by * turns, y - ((c - a) / long) * by * turns]
  })
}
/** The hill, the tower, the house and the early risers. */
const OUTLINE: readonly Path[] = ([
  HEADLAND, [[-92, -183], [-89.5, -297.6], [-94.4, -297.6], [-94.4, -311], [-88, -311], [-88.5, -318], [-85, -324], [-81.4, -327], [-81.4, -334], [-78.8, -334], [-78.8, -327],
    [-75, -324], [-71.5, -318], [-72, -311], [-65.6, -311], [-65.6, -297.6], [-70.5, -297.6], [-68, -183]],
  [[-59, -186], [-59, -212], [-64, -212], [-54.5, -224], [20.5, -224], [30, -212], [25, -212], [25, -186]], rect(-117, -197, 24, 34, 0), rect(27, -203, 50, 26, 0),
] as Path[]).map((shape) => grow(shape, 0.7))

const tiny = (p: Print, x: number, y: number, h: number, coat: string, top: string = KEY): void => {
  p.fill(KEY, [[x - h * 0.11, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.11, y]], 0)
  p.fill(coat, curve([[x - h * 0.17, y - h * 0.32], [x - h * 0.18, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.18, y - h * 0.68], [x + h * 0.17, y - h * 0.32]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.115, SKIN).dot(x, y - h * 0.94, h * 0.1, top)
}

const headland: Cut = {
  // Mũi Điện: a plain round tower on a hill full of pale boulders, and a long yellow house with arches.
  w: 440, h: 336, under: 4,
  draw(p) {
    p.block(ROCK.shade, HEADLAND, 0.35)
    p.inside(HEADLAND, () => {
      p.fill(ROCK.mid, curve([[-70, -200], [-74, -168], [-92, -140], [-78, -108], [-104, -84], [-92, -52], [-118, -26], [-104, 6], [-240, 6], [-230, -200]], true, 6), 0)
      p.fill(ROCK.lit, curve([[-78, -200], [-88, -172], [-108, -142], [-102, -112], [-130, -86], [-122, -58], [-150, -34], [-142, 6], [-240, 6], [-230, -200]], true, 6), 0)
      // Grass on top, still wet.
      p.fill(q('#6f7a5a'), curve([[-94, -196], [-60, -192], [0, -192], [40, -180], [66, -156], [82, -134], [104, -122], [128, -114], [112, -108], [84, -118], [58, -138], [24, -162],
        [-20, -172], [-60, -173], [-90, -178]], true, 6), 0)
      for (const [x, y, s] of [[-116, -118, 9], [-130, -88, 10], [-104, -152, 6], [-146, -58, 9], [-134, -34, 8], [-92, -132, 6], [-162, -22, 11], [-60, -150, 8], [-32, -140, 10],
        [6, -152, 7], [40, -128, 11], [76, -106, 8], [-70, -112, 7], [18, -100, 9], [112, -84, 9], [138, -58, 8]] as const) {
        const shady = x > -90
        p.fill(q(shady ? '#6b5a72' : '#c99a90'), curve([[x - s, y], [x - s * 0.8, y - s * 0.7], [x, y - s * 0.95], [x + s * 0.9, y - s * 0.5], [x + s, y]], true, 4), 0)
        p.fill(q(shady ? '#4a4260' : '#8d6a78'), curve([[x + s * 0.1, y], [x + s * 0.2, y - s * 0.5], [x + s * 0.5, y - s * 0.8], [x + s * 0.9, y - s * 0.5], [x + s, y]], true, 4),
          0)
      }
      p.wash([[0, HAZE + '00'], [0.5, HAZE + '40'], [1, HAZE + 'd8']], [[-230, -96], [230, -96], [230, 6], [-230, 6]], undefined, undefined, 0)
    })
    // The house, long and low.
    p.fill(q('#e9b45a'), rect(-58, -214, 82, 25, 0), 0).fill(q('#a97648'), rect(2, -214, 22, 25, 0), 0).fill(q('#a5543f'), [[-63, -213], [-54, -223], [20, -223], [29, -213]], 0)
      .fill(q('#7a4048'), [[2, -223], [20, -223], [29, -213], [5, -213]], 0)
    for (let i = 0; i < 7; i++) p.fill(q('#5a3a40'), curve([[-54 + i * 11, -189], [-54 + i * 11, -200], [-50.4 + i * 11, -205], [-46.8 + i * 11, -200], [-46.8 + i * 11, -189]],
      false, 3), 0)
    // The tower, 26 metres of nothing but tower.
    p.fill(q('#ddd0c4'), [[-91, -184], [-88.6, -299], [-71.4, -299], [-69, -184]], 0)
      .fill(q('#9a90a0'), [...curve([[-79, -184], [-76, -222], [-80, -258], [-77, -299]], false, 5), [-71.4, -299], [-69, -184]], 0)
      .fill(q('#ffe9b8'), [[-91, -184], [-88.6, -299], [-86.4, -299], [-88.4, -184]], 0)
    for (const y of [-206, -238, -270]) p.fill(KEY, rect(-82, y, 3, 6, 1), 0)
    p.fill(KEY, rect(-93, -303, 26, 3.6, 0), 0)
    for (let x = -92; x <= -67; x += 4.1) p.fill(KEY, rect(x, -309, 0.9, 6, 0), 0)
    p.fill(KEY, rect(-93, -310, 26, 1.1, 0), 0).fill(q('#8f97a0'), rect(-86, -317, 12, 14, 0), 0)
    for (const x of [-86, -80.6, -75]) p.fill(KEY, rect(x, -317, 1.1, 14, 0), 0)
    p.fill(q('#5a5468'), curve([[-88, -316], [-85, -323], [-80, -326], [-75, -323], [-72, -316]], false, 4), 0).fill(KEY, rect(-80.6, -333, 1.2, 8, 0), 0)
    // They climbed up here in the dark, in their hotel blankets.
    for (const [x, y, c] of [[-102, -180, '#f3dcc0'], [-112, -172, '#c9604a'], [30, -188, '#8fb0b8'], [38, -188, '#f3dcc0'], [48, -187, '#d9a04a'], [57, -186, '#c9604a'],
      [72, -182, '#f3dcc0']] as const) tiny(p, x, y, 13, q(c))
  },
}

/** Its lamp is lit. */
const lamp: Cut = {
  w: 60, h: 30, under: 30, lamps: [{ x: 0, y: 0, r: 60, strength: 1, colour: '#ffd070' }],
  draw: (p) => void p.glow(0, 0, 28, '#fff0b0', 0.9).fill('#fff6cf', rect(-6, -7, 12, 14, 0), 0),
}

const far: Cut = {
  w: 760, h: 110, sharp: 0.5,
  draw(p) {
    const line = ridge(760, 100, 5, 3, 0.6)
    p.block(q(blend('#ffd982', '#c58f8f', 0.55)), line, 0.3)
    p.inside(line, () => p.wash([[0, HAZE + '00'], [1, HAZE + 'e0']], [[-380, -70], [380, -70], [380, 4], [-380, 4]], undefined, undefined, 0))
  },
}

/** Where the mountain puts a foot in the sea, and the line goes through it. */
const SPURS = [[-92, 66, 26], [30, 78, 34], [152, 60, 24], [262, 96, 36]] as const
const MOUNTAIN: Path = curve([[-138, 0], [-122, -15], [-100, -26], [-76, -58], [-52, -94], [-28, -132], [-8, -152], [14, -152], [44, -130], [86, -108], [130, -116], [176, -102],
  [226, -68], [280, -52], [330, -26], [380, 0]], false, 5)
const MOUNTAIN_LIT: Path = curve([[-138, 0], [-122, -15], [-100, -26], [-76, -58], [-52, -94], [-28, -132], [-8, -152], [-14, -122], [4, -92], [-26, -60], [-14, -30], [-40, 0]],
  false, 5)
const THUMB: Path = curve([[-6, -146], [-7, -160], [-4, -175], [1, -180], [6, -177], [7, -166], [10, -158], [9, -146]], true, 4)

// Gành Đá Đĩa ------------------------------------------------------------------------------------

/** Straight from knot to knot. */
const through = (knots: Path, x: number): number => {
  const i = knots.findIndex(([at]) => at >= x)
  if (i < 1) return knots.at(i)![1]
  const [[a, from], [b, to]] = [knots[i - 1]!, knots[i]!]
  return from + ((to - from) * (x - a)) / (b - a)
}

/** One stone column: the middle of its top, how wide it is, how much of it is seen below that, how far it leans, how far open its top lies to the eye and to the sun. */
interface Pile { x: number; y: number; w: number; seen: number; lean: number; open: number; sun: number; seed: number }

/** Columns that are cracked across again and again, so that each is a pile of plates and no two piles agree. `far` 0 at the back, 1 at the water. */
function piles(p: Print, row: readonly Pile[], far: number): void {
  const [side, warm, dark, crack]: [Pt[][], Pt[][], Pt[][], Pt[][]] = [[], [], [], []]
  const tops: [Pt[][], Pt[][], Pt[][]] = [[], [], []]
  for (const c of row) {
    const h = (i: number): number => hash(c.seed + i * 7.3)
    const k = c.w / 2
    const front = k * c.open
    // Where the edges between its sides are: no column shows three equal ones.
    const [e, f] = [k * (-0.62 + h(1) * 0.5), k * (0.18 + h(2) * 0.55)]
    const at = (down: number): number => c.x - c.lean * down * (1 - Math.min(down, 150) * 0.0026)
    let down = 0
    for (let n = 0; down < c.seen; n++) {
      const next = Math.min(c.seen, down + 6.5 + hash(c.seed + n * 3.1) * 6.5)
      const off = n ? (hash(c.seed * 1.7 + n) - 0.5) * 3 : 0
      const [a, b] = [at(down) + off, at(next) + off]
      const [y0, y1] = [c.y + down, c.y + next]
      side.push([[a - k, y0], [b - k + 1.5, y1], [b + e, y1 + front], [b + f, y1 + front], [b + k - 1.5, y1], [a + k, y0]])
      warm.push([[a - k, y0], [b - k + 1.5, y1], [b + e, y1 + front], [a + e, y0 + front]])
      dark.push([[a + f, y0 + front], [b + f, y1 + front], [b + k - 1.5, y1], [a + k, y0]])
      if (n) crack.push([[a - k - 0.4, y0 - 0.7], [a + e, y0 + front - 0.6], [a + f, y0 + front - 0.6], [a + k + 0.4, y0 - 0.7], [a + f, y0 + front + 1.1],
        [a + e, y0 + front + 1.1]])
      down = next
    }
    const [x, y] = [c.x, c.y]
    const tilt = (dx: number): number => dx * c.lean * 0.5
    const back = h(3) < 0.45 ? [[x + k * (h(4) - 0.5), y - front * 1.25]] as const : [[x - k * (0.3 + h(4) * 0.4), y - front * (0.8 + h(5) * 0.4)],
      [x + k * (0.3 + h(6) * 0.4), y - front * (0.8 + h(7) * 0.4)]] as const
    tops[h(8) < c.sun ? 0 : h(9) < 0.3 + c.sun ? 1 : 2].push([[x - k, y - tilt(k)], ...back, [x + k, y + tilt(k)], [x + f, y + front], [x + e, y + front]])
  }
  // Many small shapes in one go: the pen comes back to the same point after each. Grain only where it is seen, for this is the dearest drawing of all.
  const all = (paths: Pt[][], colour: string, grain = 0.42): void => void (paths.length && p.wash([[0, colour], [1, colour]],
    paths.flatMap((s) => [[0, 0] as Pt, ...s, s[0]!, [0, 0] as Pt]), undefined, undefined, grain))
  all(side, q(blend('#443d54', '#2a2636', far)), 0.3)
  all(warm, q(blend('#8a5e68', '#4f3e4e', far)))
  all(dark, q('#1b1824'), 0)
  all(crack, q('#14121b'), 0)
  all(tops[0], q(blend('#ffc48c', '#f0a27a', far)), 0)
  all(tops[1], q(blend('#d08a78', '#a56e6c', far)), 0)
  all(tops[2], q(blend('#8f6673', '#6c4f62', far)))
}

/** Up out of the surf in steps, level where the grass grows, and down again on the far side. */
const CREST: Path = [[-390, 4], [-335, 16], [-280, 36], [-226, 58], [-176, 88], [-128, 128], [-84, 172], [-40, 208], [20, 230], [100, 234], [176, 222], [236, 196], [286, 150],
  [326, 92], [358, 40], [390, 8]]
/** The back of the stone lies this much higher on the page than its foot. */
const DEEP = 62

/** Where the top of the stone is on the page at `x`, `z` of the way from the back to the water. Five big steps, none of them straight. */
const stone = (x: number, z: number): number => {
  const t = Math.min(0.999, Math.max(0, z + 0.07 * Math.sin(x * 0.023 + 2) + 0.05 * Math.sin(x * 0.061))) * 5
  return -DEEP * (1 - z) - through(CREST, x) * (1 - (Math.floor(t) + 0.14 * (t % 1)) * 0.225) - 4 * Math.sin(x * 0.09 + z * 9)
}
/** From above it is a tongue in the sea and not a wall: `z` begins further forward toward its ends. */
const back = (x: number): number => Math.max(0, 0.7 - 0.72 * Math.sqrt(Math.max(0, 1 - (x / 390) ** 2)))

/** Where stone and water meet: it curves back at both ends, and the surf keeps to it. */
const shore = (half: number, rise: number) => (x: number): number => -rise * (x / half) ** 6
const PLATES = shore(390, DEEP * 0.4)
const SHELF = shore(146, 14)
/** All that is above water. */
const dry = (half: number, high: number, foot: (x: number) => number): Path => [[half, -high], [-half, -high],
  ...Array.from({ length: 49 }, (_, i): Pt => { const x = half * (i / 24 - 1); return [x, foot(x) + 6 + Math.sin(i * 2.1)] })]

/** A casuarina, the pine of these beaches: all hair, and combed by the wind. */
function filao(p: Print, x: number, y: number, h: number, seed: number): void {
  p.line(curve([[x, y], [x - h * 0.03, y - h * 0.4], [x + h * 0.05, y - h * 0.94]], false, 4), h * 0.03 + 0.8, KEY)
  const wisps = Array.from({ length: 18 }, (_, i): Pt[] => {
    const t = i / 17
    const s = i % 2 ? 1 : -1
    const long = h * (0.36 - 0.24 * t) * (0.7 + hash(seed + i) * 0.55)
    const [x0, y0] = [x + (t - 0.4) * h * 0.06, y - h * (0.26 + 0.72 * t)]
    return ribbon([[x0, y0], [x0 + s * long * 0.45 + h * 0.03, y0 - long * 0.34], [x0 + s * long * 0.9 + h * 0.05, y0 + long * 0.02],
      [x0 + s * long * 1.04 + h * 0.06, y0 + long * 0.34]], h * 0.085)
  })
  for (const [side, colour] of [[1, '#3d4a48'], [0, '#6d7056']] as const) wisps.forEach((w, i) => i % 2 === side && p.fill(q(colour), w, 0))
}

/** What one does with one's arms on top of such a thing. */
const ARMS: readonly (readonly Path[])[] = [[[[2, -8], [5, -5]]], [[[-2, -9], [-7, -12]], [[2, -9], [4, -5]]], [[[-2, -9.6], [-8, -10.6]], [[2, -9.6], [8, -10.6]]],
  [[[-2, -10], [-5, -16]], [[2, -10], [5, -16]]]]

const plates: Cut = {
  // Gành Đá Đĩa. Lava met the sea here and cracked into columns, and the columns cracked into plates: a giant's washing-up, never collected.
  w: 784, h: 392, under: 12,
  draw(p) {
    const top = (x: number): number => stone(x, back(x))
    filao(p, 146, top(146) + 2, 88, 279)
    // The road does not come up here, nor does the path. And yet.
    p.at(114, top(114) + 1, () => hooded(p), 0, -0.2, 0.2)
    for (const [x, h, s] of [[134, 72, 3], [160, 58, 5]] as const) filao(p, x, top(x) + 2, h, s * 31)
    // Grass, as far down as the salt lets it.
    const turf = Array.from({ length: 21 }, (_, i): Pt => [-88 + i * 13.6, top(-88 + i * 13.6) - (4 + hash(i) * 7) * Math.sin(((i + 0.2) / 20.4) * Math.PI) ** 0.4])
    p.fill(q('#56603f'), [...curve(turf, false, 3), ...turf.map(([x]): Pt => [x, top(x) + 16]).reverse()], 0)
    p.fill(q('#a3985a'), [...curve(turf, false, 3), ...turf.map(([x, y], i): Pt => [x, y + 4 + hash(i + 5) * 5]).reverse()], 0)
    p.lines(Array.from({ length: 30 }, (_, i): Path => { const x = -72 + i * 8.4 + hash(i) * 6; return [[x, top(x) - 6],
      [x + (hash(i + 9) - 0.3) * 7, top(x) - 15 - hash(i + 3) * 9]] }), 1.1, q('#7d7a4a'))
    // It is dark between them.
    const all = Array.from({ length: 48 }, (_, i) => -370 + i * 15.7)
    const sea = dry(394, 392, PLATES)
    p.inside(sea, () => p.fill(q('#1b1824'), [...all.map((x): Pt => [x, top(x) + (x > 200 ? 58 : 14)]), ...all.map((x): Pt => [x, Math.min(4, stone(x, 1) + 8)]).reverse()], 0))
    const rows = 14
    for (let r = 0; r < rows; r++) {
      const z = r / (rows - 1)
      const row: Pile[] = []
      for (let left = -380 + (r % 2) * 8, i = 0; left < 380; i++) {
        const seed = i * 13.7 + r * 101
        const w = 15 + hash(seed) * 11
        const x = left + w / 2
        left += w - 1.4
        if (z < back(x) || z > 1.4 - back(x)) continue
        const broken = hash(seed + 1)
        const y = stone(x, z) + (hash(seed + 2) - 0.5) * 8 + (broken < 0.08 ? 12 + hash(seed + 3) * 12 : broken > 0.95 ? -11 : 0)
        const covered = Math.min(stone(x, Math.min(1, z + 1 / rows)), stone(x, Math.min(1, z + 2 / rows)))
        const last = z + 1 / rows > Math.min(1, 1.4 - back(x))
        const lean = Math.max(0, x - 60) * 0.0021 * (0.75 + hash(seed + 4) * 0.5)
        // The sun stands behind it and to the left.
        const sun = 0.56 - (x + 380) * 0.00066 + 0.26 * Math.sin(x * 0.024 + z * 5.3) + 0.12 * Math.sin(x * 0.07 - z * 11)
        row.push({ x, y, w, seen: last ? 5 - y : Math.max(14, covered - y + 26), lean, open: 0.18 + 0.24 * Math.min(1, Math.max(0, (y + 250) / 250)), sun, seed })
      }
      p.inside(sea, () => piles(p, row, z))
    }
    // Shoes in one hand, telephone in the other.
    for (const [x, z, coat, pose] of [[-96, 0.3, '#f3dcc0', 0], [-83, 0.3, '#c9604a', 1], [6, 0.02, '#e0a24c', 2], [22, 0.02, '#8fb0b8', 0], [58, 0.05, '#d9668a', 3],
      [70, 0.05, '#f3dcc0', 0], [236, 0.42, '#5f8f9a', 1], [252, 0.42, '#d9a04a', 0]] as const) {
      const y = stone(x, Math.max(back(x), z)) - 1
      tiny(p, x, y, x === 70 ? 10 : 15, q(coat))
      p.at(x, y, () => p.lines(ARMS[pose]!, 1.5, SKIN))
    }
  },
}

const shelf: Cut = {
  // A lower shelf of the same stone, on the other side of a narrow inlet.
  w: 290, h: 72, under: 12,
  draw(p) {
    const sea = dry(150, 72, SHELF)
    const rows = 6
    for (let r = 0; r < rows; r++) {
      const z = r / (rows - 1)
      const row: Pile[] = []
      for (let left = -140 + (r % 2) * 8, i = 0; left < 132; i++) {
        const seed = i * 17.3 + r * 71 + 500
        const w = 17 + hash(seed) * 13
        const x = left + w / 2
        left += w - 1.4
        const inside = 1 - (x / 142) ** 2
        const reach = 0.62 * Math.sqrt(Math.max(0, inside))
        if (Math.abs(z - 0.6) > reach) continue
        const y = -34 * (1 - z) - 5 - 24 * inside * (1 - Math.floor((z + 0.1 * Math.sin(x * 0.05)) * 3) / 3) + (hash(seed + 2) - 0.5) * 8
        row.push({ x, y, w, seen: z + 0.2 > Math.min(1, 0.6 + reach) ? 5 - y : 30, lean: 0, open: 0.44, sun: 0.26 - x * 0.0016 + 0.2 * Math.sin(x * 0.06 + z * 4), seed })
      }
      p.inside(sea, () => piles(p, row, 0.45 + z * 0.55))
    }
  },
}

// People, and what they are up to ----------------------------------------------------------------

/** Somebody out of bed far too early: `side` is the arm with the telephone. */
interface Riser { x: number; y: number; h: number; cloth: string; print: string; side: -1 | 1; hood?: boolean; hair?: string; long?: boolean; asleep?: boolean; child?: boolean }

const RISERS: readonly Riser[] = [
  { x: -124, y: -21, h: 74, cloth: '#f3ead8', print: '#c97a86', side: -1 },
  { x: -44, y: -24, h: 82, cloth: '#7d5a8c', print: '#e8b7a0', side: 1, hood: true },
  { x: 38, y: -24, h: 79, cloth: '#d9a05a', print: '#8c5030', side: -1, long: true },
  { x: 118, y: -20, h: 82, cloth: '#5f8f9a', print: '#dfe6d0', side: 1 },
  { x: -86, y: -17, h: 83, cloth: '#b5554a', print: '#f0c08a', side: 1, child: true },
  { x: -4, y: -16, h: 70, cloth: '#e8b8a8', print: '#a8506a', side: -1, asleep: true, hair: '#d8d0c4' },
  { x: 78, y: -16, h: 78, cloth: '#6b7f52', print: '#e6d28a', side: 1, long: true },
]

function riser(p: Print, r: Riser, goat: boolean): void {
  const { x, y, h, side } = r
  const [cloth, print] = [q(r.cloth), q(r.print)]
  const at = (dx: number, up: number): Pt => [x + dx * h, y - up * h]
  // Pyjamas, and the sandals that stand at every hotel door.
  for (const s of [-1, 1]) p.shape(q('#8f86a0'), [at(s * 0.1 - 0.055, 0.24), at(s * 0.1 + 0.055, 0.24), at(s * 0.1 + 0.05, 0.03), at(s * 0.1 - 0.05, 0.03)], 1.2, KEY)
    .fill(q('#e8c65a'), rect(x + (s * 0.1 - 0.07) * h, y - h * 0.04, h * 0.14, h * 0.045, 1), 0)
  if (r.child) {
    // One blanket, two heads.
    head(p, x - 0.02 * h, y - 1.13 * h, h * 0.095, goat ? -0.8 : 0.3, goat ? 'oh' : 'laugh', C.black, KEY)
  }
  if (r.long) p.fill(KEY, curve([at(-0.15, 0.95), at(-0.19, 0.74), at(-0.12, 0.6), at(0.12, 0.6), at(0.19, 0.74), at(0.15, 0.95)], true, 4), 0)
  const wrap = curve([at(-0.1, 0.78), at(-0.22, 0.68), at(-0.27, 0.44), at(-0.25, 0.2), at(-0.08, 0.16), at(0.08, 0.18), at(0.24, 0.15), at(0.27, 0.42), at(0.22, 0.68),
    at(0.1, 0.78)], true, 5)
  if (r.hood) p.shape(cloth, curve([at(-0.17, 0.7), at(-0.18, 0.95), at(0, 1.1), at(0.18, 0.95), at(0.17, 0.7)], true, 5), 1.5, KEY)
  p.shape(cloth, wrap, 1.5, KEY)
  p.inside(wrap, () => {
    // Every hotel between here and China has the same three blankets: roses, stripes and more roses.
    if (r.x % 3 === 0) for (let i = 0; i < 4; i++) p.line([at(-0.3, 0.3 + i * 0.12), at(0.3, 0.26 + i * 0.12)], h * 0.035, print)
    else for (let i = 0; i < 9; i++) p.dot(x + (hash(i + r.x) - 0.5) * h * 0.5, y - (0.22 + hash(i * 3 + r.x) * 0.5) * h, h * 0.035, print)
    p.fill(q('#3d3350') + '55', curve([at(0.08, 0.8), at(0.03, 0.55), at(0.1, 0.3), at(0.04, 0.1), at(0.4, 0.1), at(0.4, 0.8)], true, 4), 0)
  })
  p.line(curve([at(0.01, 0.76), at(-0.03, 0.5), at(0.02, 0.2)], false, 4), 1.2, KEY)
  const ry = h * 0.135
  const [hx, hy] = [x + (r.asleep ? -0.05 * h : 0), y - (r.asleep ? 0.84 : 0.9) * h]
  head(p, hx, hy, ry, r.asleep ? -0.5 : goat ? -0.9 : side * 0.7, r.asleep ? 'asleep' : goat ? (r.x % 4 ? 'laugh' : 'oh') : 'laugh', r.hair ?? C.black, KEY)
  // Slept on that side.
  if (!r.hood) p.lines([[[hx - ry * 0.3, hy - ry * 1.05], [hx - ry * 0.7, hy - ry * 1.5]], [[hx + ry * 0.2, hy - ry * 1.1], [hx + ry * 0.35, hy - ry * 1.55]]], 1.6,
    r.hair ?? C.black)
  if (r.asleep) return
  const [px, py] = goat ? at(side * 0.13 - 0.12, 0.7) : at(side * 0.4, 1.16)
  limb(p, goat ? [at(side * 0.17, 0.6), at(side * 0.2 - 0.04, 0.55), [px + side * h * 0.05, py + h * 0.02]] : [at(side * 0.17, 0.66), at(side * 0.33, 0.84), [px, py + h * 0.05]],
    SKIN, h * 0.055, KEY)
  p.at(px, py, () => {
    p.shape(q('#2c2f45'), rect(-h * 0.055, -h * 0.1, h * 0.11, h * 0.2, 1.4), 1.2, KEY)
    if (goat) p.dot(-h * 0.02, -h * 0.06, h * 0.018, '#fff6dc')
    else p.fill('#fff0d0', rect(-h * 0.036, -h * 0.08, h * 0.072, h * 0.15, 0), 0)
  }, goat ? Math.PI / 2 : side * 0.3)
}

/** They got up at three and climbed a hill in the dark to see the sun rise. Now they all stand with their backs to it. */
const crowd = (goat: boolean): Cut => ({
  w: 346, h: 132, under: 14,
  draw(p) {
    // Granite here, round and pale, piled up like loaves.
    const loaves = ([[-128, 40, 24, 0.1], [128, 44, 26, -0.05], [-66, 52, 30, 0], [66, 50, 29, 0.04], [0, 56, 31, 0]] as const).map(([x, w, h, lean]) =>
      curve([[x - w, 9], [x - w * 1.02, -h * 0.35], [x - w * (0.7 - lean), -h * 0.86], [x, -h], [x + w * (0.72 + lean), -h * 0.84], [x + w * 1.04, -h * 0.3], [x + w, 9]], false, 5))
    for (const loaf of loaves) {
      p.fill(q('#4a3f55'), loaf, 0)
      const [x0, x1] = [loaf[0]![0], loaf.at(-1)![0]]
      p.inside(loaf, () => p.fill(q('#8a6876'), curve([[x0 - 4, -36], [x1, -40], [x1 - 14, -26], [(x0 + x1) / 2 + 6, -19], [(x0 + x1) / 2 - 10, -6], [(x0 + x1) / 2 - 18, 10],
        [x0 - 4, 10]], true, 5), 0)
        .fill(q('#c08a80'), curve([[x0 - 4, -36], [x1, -40], [x1 - 20, -28], [(x0 + x1) / 2, -25], [x0 + 16, -14], [x0 + 6, 10], [x0 - 4, 10]], true, 5), 0))
      p.line(loaf, 1.3, KEY)
    }
    for (const r of RISERS) riser(p, r, goat)
  },
})

/** One corner of the floating village in the bay: a grid of timber on blue barrels, a hut, washing, breakfast. */
const raft = (brush: -1 | 1, goat: boolean): Cut => ({
  w: 296, h: 104, under: 14,
  draw(p) {
    const at = (x: number, z: number): Pt => [x + z * 22, -z * 26]
    const beam = (a: Pt, b: Pt, w: number): void => void p.line([a, b], w + 1.6, KEY).line([a, b], w, q('#b98468'))
    p.fill(q('#b9786c'), [at(-134, 0), at(114, 0), at(114, 1), at(-134, 1)], 0)
    for (let x = -120; x < 112; x += 34) p.shape(q('#4f88b4'), rect(x, -2, 19, 10, 4), 1.2, KEY).fill(q('#8fc0d0'), rect(x + 2.5, -1, 13, 2.4, 1), 0)
    for (const z of [1, 0.66, 0.33]) beam(at(-134, z), at(114, z), 2.4)
    for (let x = -132; x <= 114; x += 41) beam(at(x, 0), at(x, 1), 2.4)
    beam(at(-138, 0), at(118, 0), 3.6)
    // The hut, a sheet of tin over a sheet of blue plastic.
    p.shape(q('#5c93a8'), [[22, -13], [22, -54], [92, -54], [92, -13]], 1.4, KEY).fill(q('#3f6680'), [[62, -53], [91, -53], [91, -14], [58, -14], [66, -34]], 0)
    p.shape(q('#3a3040'), rect(34, -44, 17, 31, 0), 1.2, KEY).fill('#ffd98a', rect(36, -42, 13, 14, 0), 0)
    p.shape(q('#b7a3ac'), [[12, -53], [20, -69], [98, -72], [106, -55]], 1.4, KEY).fill(q('#7d6c82'), [[70, -71], [98, -72], [106, -55], [64, -54], [72, -62]], 0)
    for (let i = 0; i < 9; i++) p.line([[22 + i * 9.4, -69 - i * 0.3], [15 + i * 10.6, -54]], 0.7, KEY)
    // Up there he tells the whole bay what time it is.
    p.at(80, -72, () => {
      p.fill(q('#b0472f'), curve([[-9, -5], [-5, -10], [2, -9], [5, -17], [9, -18], [9, -9], [5, -2], [-3, 0]], true, 4), 0)
        .fill(KEY, curve([[-7, -6], [-14, -13], [-15, -5], [-8, -2]], true, 4), 0)
      p.fill('#e8402a', curve([[5, -17], [6, -22], [9, -20], [11, -21], [11, -17]], true, 3), 0).fill('#f0b040', [[10, -16], [15, -18], [10, -13.6]], 0)
        .lines([[[-1, 0], [-1, 3]], [[3, -1], [3, 3]]], 1, KEY)
    })
    // Washing, and the New Year's lantern.
    p.line([[-86, -20], [-86, -62]], 2, KEY).line(curve([[-86, -60], [-34, -53], [20, -60]], false, 5), 0.8, KEY)
    for (const [x, c, w, h] of [[-72, '#f3e6d0', 14, 13], [-52, '#d9694f', 12, 11], [6, '#8fb0a0', 12, 12]] as const) p.shape(q(c),
      [[x - w / 2, -57], [x + w / 2, -56], [x + w * 0.36, -56 + h], [x - w * 0.4, -56 + h]], 1, KEY)
    p.shape('#e2503f', oval(27, -46, 4.4, 5), 1, KEY)
    // He is brushing his teeth, in the finest bathroom in the country.
    p.at(-20, -12, () => {
      for (const s of [-1, 1]) p.line([[s * 3, -14], [s * 3.6, 0]], 4.4, KEY).line([[s * 3, -12], [s * 3.6, 0]], 2.4, SKIN)
      p.shape(q('#4a6f9a'), [[-6.6, -20], [6.6, -20], [7.4, -9], [0.6, -9], [0, -12], [-0.6, -9], [-7.4, -9]], 1.2, KEY)
      p.shape(SKIN, curve([[-6, -19], [-7.4, -32], [-3, -36], [3, -36], [7.4, -32], [6, -19]], true, 4), 1.2, KEY)
      p.line([[-5, -35], [-6.4, -24]], 3, q('#f3ead8'))
      limb(p, [[7, -32], [11, -25], [6, -23]], SKIN, 2.6, KEY).fill(q('#e86a5a'), rect(3, -26, 5, 5, 0.6), 0)
      head(p, 0, -41, 5.8, goat ? -1 : 0, goat ? 'oh' : 'smile', C.black, KEY)
      p.dot(goat ? -2.4 : 0, -37.6, 1.7, C.white)
      if (goat) limb(p, [[-7, -32], [-12, -26], [-12, -18]], SKIN, 2.6, KEY).line([[-12, -18], [-17, -14]], 1.2, C.white)
      else limb(p, [[-7, -32], [-12, -35], [-5 + brush * 1.6, -37.4]], SKIN, 2.6, KEY).line([[-6 + brush * 1.6, -37.4], [2 + brush * 1.6, -38]], 1.2, C.white)
    })
    // The dog has the watch.
    p.at(-104, -5, () => {
      const coat = q('#e0a050')
      p.line(curve(goat ? [[13, -10], [20, -18], [17, -23]] : [[12, -6], [19, -8], [22, -15]], false, 4), 3.4, KEY)
        .line(curve(goat ? [[13, -10], [20, -18], [17, -23]] : [[12, -6], [19, -8], [22, -15]], false, 4), 1.6, coat)
      if (goat) for (const x of [-8, -4, 7, 11]) p.line([[x, -8], [x, 0]], 3.6, KEY).line([[x, -8], [x, 0]], 1.8, coat)
      p.shape(coat, goat ? curve([[-11, -8], [-10, -16], [4, -16], [14, -14], [13, -7], [0, -6]], true, 4) : curve([[-9, 0], [-9, -14], [-2, -17], [8, -10], [13, 0]], true, 4), 1.2,
        KEY)
      p.at(-9, -19, () => p.shape(coat, curve([[-10, 1], [-5, -5], [4, -6], [6, 2], [0, 5], [-5, 5]], true, 4), 1.2, KEY).fill(q('#7a4a30'), [[1, -6], [7, -8], [6, 1]], 0)
        .dot(-9.6, 0, 1.3, KEY).dot(-3, -2, 0.9, KEY)
        .line(goat ? [[-9, 4], [-4, 7], [-2, 4]] : [[-8, 3.4], [-4, 3.6]], 1, KEY), goat ? 0.5 : 0)
      if (goat) p.lines([[[-24, -26], [-29, -29]], [[-25, -21], [-31, -21]], [[-24, -16], [-29, -13]]], 1.1, KEY)
    })
    // Two guests from the village next door: their boat is tied on at the corner.
    p.line(curve([[114, -2], [124, 3], [131, 0]], false, 3), 0.9, KEY)
    const bowl = curve([[121, -5], [123, 6], [131, 9], [139, 6], [142, -5], [131, -3]], true, 4)
    p.shape(q('#c08a4c'), bowl, 1.2, KEY).lines([[[126, -3], [128, 8]], [[132, -3], [132, 9]], [[137, -4], [135, 8]]], 0.7, KEY)
  },
})

const village: Cut = {
  // The other two hundred of them, further out.
  w: 330, h: 26, under: 5,
  draw(p) {
    const [wood, wall, tin] = [q('#a8767a'), q('#8d8094'), q('#c8a59a')]
    for (const [i, [x, y, w]] of ([[-128, -3, 58], [-62, 0, 74], [14, -4, 48], [74, -1, 66], [136, -4, 44]] as const).entries()) {
      p.fill(wood, [[x - w / 2, y], [x - w / 2 + 6, y - 3.4], [x + w / 2 + 6, y - 3.4], [x + w / 2, y]], 0).fill(q('#7f98a8'), rect(x - w / 2 + 2, y, w - 5, 1.6, 0), 0)
      const [hx, hw] = [x + (hash(i * 3) - 0.5) * w * 0.4, 13 + hash(i) * 6]
      p.fill(i % 2 ? wall : q('#6f93a0'), rect(hx - hw / 2, y - 12, hw, 9, 0), 0)
        .fill(tin, [[hx - hw / 2 - 2.4, y - 11.4], [hx - hw / 2 + 1, y - 16], [hx + hw / 2 - 1, y - 16.6], [hx + hw / 2 + 2.4, y - 11.4]], 0)
      p.fill('#ffe9a8', rect(hx - 1.4, y - 9.6, 2.8, 3.4, 0), 0)
      for (const s of [-0.34, 0.36]) p.line([[x + s * w, y - 3], [x + s * w, y - 9 - hash(i + s) * 5]], 0.8, wood)
    }
    p.at(-84, -4, () => void tiny(p, 0, 0, 7.6, q('#c9604a'), wood)).at(98, -4, () => void tiny(p, 0, 0, 7.6, q('#f3dcc0'), wood))
  },
}

/** Breakfast for the whole raft, in a bucket. She rows with one oar, now on this side, now on that. */
const rower = (side: 1 | -1): Cut => ({
  w: 108, h: 74, under: 19,
  draw(p) {
    const oar: Path = [[side * 7, -39], [side * 22, -18], [side * 38, 8]]
    p.shape(q('#d9668a'), curve([[-12, -8], [-12, -28], [-7, -36], [7, -36], [12, -28], [12, -8]], true, 4), 1.5, KEY)
    for (const [x, y] of [[-6, -16], [2, -22], [7, -13], [-3, -29], [-8, -23]] as const) p.dot(x, y, 1.4, q('#ffe3a0'))
    head(p, 0, -43, 6.6, side * 0.4, 'smile', C.black, KEY)
    p.fill(q('#8fb0a8'), curve([[-8, -37], [0, -35], [8, -37], [8, -32], [0, -29], [-8, -32]], true, 3), 0)
    p.at(0, -47.5, () => p.shape(q('#f0d49a'), [[-16, 1], [-1.6, -13], [1.6, -13], [16, 1], [0, 4]], 1.4, KEY).lines([[[-8, 0], [0, -12]], [[8, 0], [0, -12]]], 0.7, KEY),
      side * 0.07)
    p.line(oar, 3.4, KEY).line(oar, 1.6, q('#d9a05a')).at(side * 39, 9, () => p.fill(q('#d9a05a'), oval(0, 0, 3, 6), 0), -side * 0.4)
    limb(p, [[side * -9, -30], [side * -5, -22], [side * 5, -26], [side * 9, -36]], q('#d9668a'), 3.4, KEY).dot(side * 9, -36, 2.4, SKIN)
    limb(p, [[side * 9, -30], [side * 19, -27], [side * 20, -20]], q('#d9668a'), 3.4, KEY).dot(side * 20.4, -19.6, 2.4, SKIN)
    p.shape(q('#4f88b4'), [[-25, -19], [-13, -19], [-14, -6], [-23, -6]], 1.2, KEY).fill(q('#b9908a'), oval(-19, -19, 5.4, 1.8), 0)
    const bowl = curve([[-34, -12], [-29, 3], [-13, 9], [13, 9], [29, 3], [34, -12], [18, -7], [0, -6], [-18, -7]], true, 5)
    p.shape(q('#b9844c'), bowl, 1.5, KEY)
    p.inside(bowl, () => p.fill(q('#7d5548'), curve([[8, -10], [3, 0], [12, 12], [40, 6], [38, -14]], true, 4), 0))
    for (let i = -4; i <= 4; i++) p.line([[i * 7, -7 - Math.abs(i) * 0.5], [i * 5, 8]], 0.7, KEY)
    p.lens(0, 10, 86, 2, q('#ffe4b4'), 0.8)
  },
})

/** The last one home. He has a relative in every village, too, and packs like it: somebody out there has exactly our problem. */
const latecomer = (puff: 0 | 1): Cut => ({
  w: 206, h: 132, under: 14,
  draw(p) {
    // The engine says what it thinks: tạch, tạch, tạch.
    for (const [i, [x, y, r]] of ([[-74, -46, 4], [-84, -58, 6], [-93, -73, 8.4]] as const).entries()) p.faint(0.85 - i * 0.2,
      () => p.shape(q('#efd6cc'), oval(x - puff * 5, y - puff * 6, r + puff * 1.2, r * 0.86 + puff), 1.1, KEY))
    p.line([[-70, -18], [-71, -40]], 5, KEY).line([[-70, -18], [-71, -39]], 2.6, q('#7d6c82'))
    // From the bottom to the top: rice, a wardrobe, a tree and, because she would not stay at home, the duck.
    for (const [x, y] of [[-8, -20], [18, -21], [5, -32]] as const) p.shape(q('#f3e6d0'),
      curve([[x - 14, y + 6], [x - 13, y - 5], [x, y - 8], [x + 13, y - 5], [x + 14, y + 6], [x, y + 8]], true, 4), 1.4, KEY)
      .line([[x - 5, y - 6], [x - 5, y + 6]], 1.6, q('#c9604a'))
    p.shape(q('#8fb8a4'), [[-13, -40], [-14, -86], [24, -87], [24, -40]], 1.6, KEY).fill(q('#5f8a84'), [[14, -86], [23, -86], [23, -41], [15, -41]], 0)
    p.lines([[[4, -86], [4.6, -41]], [[-1, -65], [-1, -60]], [[9, -65], [9, -60]]], 1.3, KEY)
    p.line(curve([[-15, -50], [5, -47], [25, -51]], false, 4), 1.4, q('#c9604a')).line(curve([[-15, -76], [5, -73], [25, -77]], false, 4), 1.4, q('#c9604a'))
    p.at(-32, -22, () => {
      p.shape(q('#b5554a'), [[-7, -11], [7, -11], [5, 2], [-5, 2]], 1.3, KEY)
      p.lines([curve([[0, -11], [-3, -24], [2, -40]], false, 4), curve([[-1, -20], [-10, -30], [-13, -38]], false, 4), curve([[0, -24], [9, -32], [12, -41]], false, 4),
        curve([[0, -32], [-6, -42], [-5, -49]], false, 4)], 1.6, q('#4a3540'))
      for (let i = 0; i < 24; i++) {
        const [a, r] = [i * 2.4, 4 + hash(i) * 15]
        p.dot(Math.cos(a) * r, -36 + Math.sin(a) * r * 0.8, 2.1, q(i % 5 ? '#ffd84a' : '#a8a050'))
      }
    })
    p.at(6, -88, () => {
      const white = q('#fff6e4')
      p.lines([[[-2, 0], [-2, 2]], [[2, 0], [2, 2]]], 1.4, q('#e8903a'))
      p.shape(white, curve([[-15, -10], [-9, -7], [-2, -9], [5, -8], [9, -3], [4, 1], [-6, 1], [-12, -3]], true, 4), 1.4, KEY)
        .shape(white, curve([[2, -6], [4, -15], [8, -21], [13, -19], [12, -13], [10, -4]], true, 4), 1.4, KEY)
      p.fill(white, oval(4, -5, 5, 3.4), 0).dot(9.6, -17.4, 1, KEY).line(curve([[-7, -5], [-2, -2.6], [3, -4.6]], false, 3), 1, KEY)
      if (puff) p.shape(q('#f0a03c'), curve([[12.4, -18.4], [18, -20], [22.6, -21.6], [22.4, -19], [13, -15.6]], true, 3), 1, KEY)
        .shape(q('#f0a03c'), curve([[12.6, -15.4], [18, -13.6], [21.6, -12.4], [19, -11], [12, -13]], true, 3), 1, KEY)
      else p.shape(q('#f0a03c'), curve([[12.6, -18.4], [18, -17], [23, -17], [23, -14.6], [17, -14], [12.4, -13.6]], true, 3), 1, KEY)
    })
    // He steers with one foot. He has done so since 1987.
    p.at(-52, -20, () => {
      limb(p, [[2, -10], [-9, -12], [-20, -6]], SKIN, 3.6, KEY)
      p.line([[-30, 4], [-14, -9]], 3.4, KEY).line([[-30, 4], [-14, -9]], 1.6, q('#b9844c'))
      p.shape(q('#4a6f9a'), [[-6, -14], [7, -14], [8, -1], [-6, -1]], 1.4, KEY)
        .shape(q('#f3ead8'), curve([[-6, -12], [-7, -27], [-2, -32], [4, -32], [8, -27], [7, -12]], true, 4), 1.4, KEY)
      limb(p, [[4, -27], [12, -23], [15, -30]], SKIN, 3, KEY).shape(q('#fff6e4'), rect(12.6, -36, 5.4, 6, 1), 1.1, KEY)
      head(p, 1, -39, 7, 0.8, 'smile', C.black, KEY)
      p.shape(q('#e8dcc4'), curve([[-9, -42], [-5, -45], [1, -48], [7, -45], [11, -41], [1, -43]], true, 4), 1.3, KEY)
    })
    const hull: Path = [...curve([[-92, -20], [-88, -6], [-78, 5], [-40, 8], [30, 8], [66, 3], [88, -14], [97, -32]], false, 5),
      ...curve([[97, -32], [70, -23], [30, -17], [-20, -15], [-60, -17], [-92, -20]], false, 5)]
    p.shape(q('#4f8fae'), hull, 1.8, KEY)
    p.inside(hull, () => p.fill(q('#33617f'), curve([[-100, -6], [-40, 0], [20, 0], [66, -7], [100, -26], [100, 14], [-100, 14]], true, 5), 0)
      .line(curve([[-94, -12], [-50, -8], [20, -8], [68, -15], [100, -31]], false, 6), 2.2, q('#f3dcb0'))
      .fill(q('#a5463c'), curve([[-100, 3], [30, 5], [70, -2], [80, 14], [-100, 14]], true, 4), 0))
    p.shape(C.white, curve([[58, -11], [68, -18], [79, -20], [73, -12], [63, -9]], true, 4), 1.2, KEY).dot(69, -14.4, 2.7, KEY)
    p.text('PY 27-12', 25, -3.2, 9, q('#f3ead8'))
    p.lens(4, 9, 176, 2.6, q('#ffe9c0'), 0.8).lens(82, 6, 40, 2.4, q('#fff2d4'), 0.9)
  },
})

// Roadside --------------------------------------------------------------------------------------

const BAMBOO = '#d9a860'
/** A sheet of rice paper: round, thin, and with the morning in it. */
const sheet = (p: Print, x: number, y: number, r: number, seed: number, squash = 0.62): void => {
  const rim = curve(Array.from({ length: 10 }, (_, i): Pt => {
    const k = 0.97 + hash(seed + i) * 0.06
    return [x + Math.cos(i * 0.628) * r * k, y + Math.sin(i * 0.628) * r * squash * k]
  }), true, 4)
  p.faint(0.88, () => p.fill('#fffaf0', rim, 0)).line(rim, 1.2, '#96653f', true)
  p.line(curve([[x + r * 0.66, y - r * squash * 0.4], [x + r * 0.76, y], [x + r * 0.6, y + r * squash * 0.5]], false, 4), 1.1, '#e3b98c')
}

const rack: Cut = {
  // Hòa Đa dries its rice paper beside the main road: hundreds of white plates, an hour before the black ones.
  w: 250, h: 116, under: 6,
  draw(p) {
    const at = (u: number, v: number): Pt => [-112 + u * 212 + v * 13, -44 - v * 62]
    for (const [u, v] of [[0.06, 1], [0.94, 1]] as const) p.line([at(u, v), [at(u, v)[0] + 6, 0]], 5).line([at(u, v), [at(u, v)[0] + 6, 0]], 2.4, '#a87840')
    p.fill('#b87f49', [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], 0)
    for (let i = 0; i <= 26; i++) p.line([at(i / 26, 0), at(i / 26, 1)], 1.1, '#7a4f2c')
    for (let i = 1; i < 7; i++) p.line([at(0, i / 7), at(1, i / 7)], 1.2, '#d9a566')
    for (const v of [0, 1]) p.line([at(-0.02, v), at(1.02, v)], 6).line([at(-0.02, v), at(1.02, v)], 3, BAMBOO)
    for (const u of [0, 1]) p.line([at(u, -0.04), at(u, 1.04)], 5.6).line([at(u, -0.04), at(u, 1.04)], 2.8, BAMBOO)
    for (const [v, first] of [[0.75, 0.085], [0.26, 0.1]] as const) for (let i = 0; i < 6; i++) {
      const [x, y] = at(first + i * 0.162, v)
      sheet(p, x, y, 15.6 + hash(i + v * 7) * 1.4, i * 5 + v * 31)
    }
    for (const u of [0.03, 0.5, 0.97]) p.line([at(u, 0), [at(u, 0)[0] - 3, 0]], 6).line([at(u, 0), [at(u, 0)[0] - 3, 0]], 3, BAMBOO)
  },
}

/** She turns every sheet by hand, once. There are nine hundred of them. */
const turner = (goat: boolean): Cut => ({
  w: 132, h: 176, under: 6,
  draw(p) {
    const cloth = '#7a62a8'
    for (const s of [-1, 1]) p.shape(cloth, [[s * 9 - 9, -72], [s * 9 + 9, -72], [s * 9 + 7, -12], [s * 9 - 6, -12]], 2.2).shape(C.skin, rect(s * 9 - 3, -12, 7, 8, 1), 1.5)
      .shape('#4fa08a', rect(s * 9 - 8, -5, 16, 5, 2), 1.6)
    p.shape(cloth, curve([[-20, -64], [-19, -106], [-11, -124], [11, -124], [20, -106], [21, -64]], true, 5), 2.4)
    for (const [x, y] of [[-12, -76], [3, -84], [14, -72], [-9, -98], [9, -106], [-3, -114], [15, -92], [-12, -40], [10, -50], [11, -28], [-8, -24]] as const) p.dot(x, y, 2.8,
      '#f3c9d8')
    p.shape('#fbf4e2', curve([[-15, -104], [-16, -58], [0, -54], [15, -58], [14, -104], [0, -100]], true, 4), 1.9)
    head(p, goat ? -2 : 3, -139, 15, goat ? -0.7 : 0.8, goat ? 'laugh' : 'smile')
    p.shape('#8fb0a8', curve([[-13, -126], [0, -122], [13, -126], [12, -117], [0, -113], [-12, -117]], true, 4), 1.7)
    nonLa(p, goat ? -2 : 3, -147, 34, goat ? -0.13 : 0.12)
    const hands: readonly [Pt, Pt] = goat ? [[-34, -92], [8, -84]] : [[14, -96], [50, -98]]
    const [a, b] = hands
    if (goat) {
      // One can also wave with it.
      p.at(-14, -88, () => sheet(p, 0, 0, 25, 77, 0.94), -0.16)
    } else sheet(p, 33, -92, 21, 41, 0.5)
    limb(p, [[-15, -114], goat ? [-33, -108] : [-6, -92], a], cloth, 8).dot(a[0], a[1], 5.6).dot(a[0], a[1], 3.9, C.skin)
    limb(p, [[15, -114], goat ? [25, -96] : [34, -112], b], cloth, 8).dot(b[0], b[1], 5.6).dot(b[0], b[1], 3.9, C.skin)
  },
})

/** Quality control. */
const taster = (goat: boolean): Cut => ({
  w: 92, h: 118, under: 6,
  draw(p) {
    for (const s of [-1, 1]) p.shape(C.skin, rect(s * 7 - 3.4, -26, 6.8, 22, 1), 1.7).shape('#d9694f', rect(s * 7 - 6, -5, 13, 5, 2), 1.5)
    p.shape('#3a78a0', [[-13, -44], [13, -44], [15, -20], [2, -20], [0, -28], [-2, -20], [-15, -20]], 2)
    p.shape('#f0c84a', curve([[-14, -42], [-15, -66], [-8, -76], [8, -76], [15, -66], [14, -42]], true, 4), 2.2)
    if (!goat) {
      head(p, 0, -89, 14.5, 0.5, 'smile')
      // A piece is missing already.
      p.shape('#fffaf0', [...curve([[13, -96], [24, -102], [37, -97], [42, -82], [35, -67], [21, -63], [12, -69]], false, 5),
        ...curve([[12, -69], [17, -73], [14, -78], [19, -82], [15, -87], [18, -92], [13, -96]], false, 3)], 1.8)
      limb(p, [[12, -68], [26, -57], [33, -67]], C.skin, 6)
      limb(p, [[-12, -68], [-4, -56], [16, -66]], C.skin, 6)
      return
    }
    // Two bites for the eyes and one for the mouth.
    head(p, 0, -89, 14.5, -0.4, 'laugh')
    const mask = oval(-3, -88, 22, 21)
    p.shape('#fff9ec', mask, 1.9)
    for (const x of [-12, 2]) p.shape(C.skin, oval(x, -92, 5, 5.4), 1.4).dot(x - 1.2, -92, 2)
    p.shape(C.red, curve([[-13, -80], [-5, -78], [3, -80], [-5, -71]], true, 4), 1.4)
    for (const s of [-1, 1]) limb(p, [[s * 13, -68], [s * 25, -66], [s * 21 - 2, -82]], C.skin, 6)
  },
})

const signboard: Cut = {
  // BÁNH TRÁNG HÒA ĐA, sold right beside the racks.
  w: 196, h: 178, under: 6,
  draw(p) {
    for (const x of [-62, 60]) p.shape('#8a5a34', rect(x - 4, -173, 8, 173, 1), 2.1)
    p.shape('#fbf0d4', [[-88, -167], [86, -171], [88, -108], [-86, -105]], 2.5)
    p.line([[-81, -161], [79, -164.6], [81, -114.4], [-80, -111.4], [-81, -161]], 1.6, '#c8402a')
    p.at(0, -138, () => void p.text('BÁNH TRÁNG', 0, -6, 21, '#c8402a').text('HÒA ĐA', 0, 13, 17, '#2f6483'), -0.02)
    p.shape('#a56c3c', rect(-74, -46, 146, 7, 1), 2.2)
    for (const x of [-62, 58]) p.shape('#8a5a34', rect(x - 3.4, -39, 6.8, 39, 1), 2)
    // Ten sheets to a bundle, ten bundles to a relative.
    for (const [x, n] of [[-50, 4], [-16, 6], [20, 3], [52, 5]] as const) for (let i = 0; i < n; i++) p.shape(i % 2 ? '#fff9ec' : '#f3dcb8',
      oval(x + (hash(i + x) - 0.5) * 2, -50 - i * 5.4, 15.6, 4.8), 1.4)
    p.line([[-16, -83], [-16, -52]], 1.2, '#c8402a').line([[52, -77], [52, -52]], 1.2, '#c8402a')
  },
}

/** Everything that falls off a rack belongs to her. */
const hen = (down: boolean): Cut => ({
  w: 104, h: 42, under: 5,
  draw(p) {
    p.lines([[[-8, -9], [-9, 0]], [[-1, -9], [0, 0]]], 2, '#e0a03c')
    p.shape('#b5673a', curve([[-26, -30], [-15, -22], [-4, -25], [8, -20], [12, -11], [3, -5], [-12, -5], [-20, -12]], true, 5), 2.1)
      .fill('#7d4030', curve([[-13, -18], [-1, -19], [3, -11], [-7, -8]], true, 4), 0)
    p.at(9, -20, () => p.shape('#c97a44', curve([[-6, 6], [-3, -6], [3, -14], [10, -11], [9, -3], [3, 6]], true, 4), 1.9)
      .shape(C.red, curve([[2, -13], [3, -18], [7, -16], [9, -18], [10, -12]], true, 3), 1.2).shape(C.yellow, [[9.6, -9], [16, -7], [9.6, -5]], 1.2).dot(6, -9, 1.3), down ? 1.35 : 0)
    for (const [x, turn] of [[30, down ? 0 : 0.7], [42, down ? 0.7 : 0], [-36, 0.1]] as const) p.at(x, 0, () => p.lines([[[-1, -3], [-1, 0]], [[2, -3], [2, 0]]], 1.2, '#e0a03c')
      .shape('#f6d468', curve([[-7, -7], [-2, -10], [4, -8], [5, -4], [-2, -2]], true, 4), 1.5)
      .shape('#f6d468', oval(6, -10, 3.8), 1.4).dot(7, -10.6, 0.9).line([[9.6, -10], [12, -9.4]], 1.8, '#e0802c'), turn)
    p.shape('#fff9ec', curve([[16, -1], [22, -4], [28, -1], [22, 1]], true, 3), 1)
  },
})

const creeper: Cut = {
  // Beach morning glory. It holds this coast together, and opens at six.
  w: 214, h: 31, under: 7,
  draw(p) {
    p.lines([curve([[-104, 1], [-84, -7], [-50, -2], [-20, -6]], false, 5), curve([[104, 2], [86, -5], [60, -1], [30, -6]], false, 5)], 2, '#6d5a3f')
    const leaf = (x: number, y: number, r: number, turn: number, light: boolean): void => void p.at(x, y, () =>
      p.shape(light ? '#93ad6c' : '#567f58', curve([[0, r], [-r * 1.15, r * 0.1], [-r * 0.75, -r * 0.85], [0, -r * 0.35], [r * 0.75, -r * 0.85], [r * 1.15, r * 0.1]], true, 4), 1.5)
        .line([[0, r * 0.8], [0, -r * 0.3]], 0.9, light ? '#5f8a5a' : '#3a5a44'), turn)
    for (const [x, y, r] of [[-100, -2, 5], [-86, -6, 6], [-72, -3, 5], [100, -1, 5], [84, -5, 6.4], [71, -2, 5]] as const) leaf(x, y, r, hash(x) - 0.5, x < 0)
    for (let i = 0; i < 24; i++) {
      const x = -58 + hash(i * 3.3) * 116
      const tall = 17 * Math.cos((x / 64) * 1.45)
      leaf(x, -3 - (1 - i / 24) * tall, 6 + hash(i) * 4, (hash(i * 7) - 0.5) * 1.6, hash(i * 1.7) + (x + 58) / 200 < 0.6)
    }
    for (const [x, y, s] of [[-79, -13, 0.8], [-34, -19, 1.1], [-8, -14, 0.9], [17, -21, 1.15], [47, -12, 0.95], [90, -11, 0.75]] as const) p.at(x, y, () => {
      p.shape('#b765b0', curve([[-8, -1], [-6, -7], [0, -8.4], [6, -7], [8, -1], [3.4, 3], [0, 6.6], [-3.4, 3]], true, 4), 1.6)
        .fill('#e3a9da', curve([[-5, -3], [0, -7], [5, -3], [0, -1]], true, 3), 0).dot(0, -2.2, 2, '#6f2f78')
    }, hash(x) * 0.7 - 0.35, s)
  },
}

const pandan: Cut = {
  // Screw pine: sword leaves on stilts. Nobody planted it, and nobody will ever get it out again.
  w: 300, h: 262, under: 6,
  draw(p) {
    for (const path of [[[-6, 0], [2, -60], [-10, -120], [-34, -172]], [[24, 0], [12, -50], [28, -104], [60, -146]], [[-30, 0], [-14, -40], [-2, -76]],
      [[44, 0], [26, -38], [14, -70]], [[8, 0], [6, -40]]] as readonly Path[]) p.line(curve(path, false, 5), 11).line(curve(path, false, 5), 6.6, '#8a6a5a')
    for (const [cx, cy, s] of [[60, -148, 0.92], [-34, -176, 1.12], [6, -96, 0.74]] as const) {
      for (let k = 0; k < 17; k++) {
        const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.16 + Math.floor((16 - k) / 2) * 0.27)
        const long = (58 + hash(k + cx) * 22) * s
        const [dx, dy] = [Math.cos(a), Math.sin(a)]
        // They go up, think better of it, and break in the middle.
        const [mx, my, ex, ey] = [cx + dx * long * 0.62, cy + dy * long * 0.72, cx + dx * long * 1.12, cy + dy * long * 0.6 + 16 * s + Math.abs(dx) * 14 * s]
        const [nx, ny, k2] = [-dy, dx, 5.4 * s]
        p.shape(dx < -0.1 ? '#8aa06a' : dx < 0.35 ? '#5f8060' : '#46645a', [[cx - nx * k2, cy - ny * k2], [mx - nx * k2 * 0.8, my - ny * k2 * 0.8], [ex, ey],
          [mx + nx * k2 * 0.8, my + ny * k2 * 0.8], [cx + nx * k2, cy + ny * k2]], 1.7)
      }
    }
    p.shape('#d9803c', oval(26, -84, 11, 13), 2)
    for (let i = 0; i < 7; i++) p.dot(20 + (i % 3) * 6, -91 + Math.floor(i / 3) * 6.4, 1.6, '#8a4426')
  },
}

// Below the road --------------------------------------------------------------------------------

/** What lies still in a hollow of the stone, `w` wide. */
function pool(p: Print, x: number, y: number, w: number, h: number, seed: number): void {
  const edge = Array.from({ length: 11 }, (_, i): Pt => {
    const [a, k] = [(i * Math.PI * 2) / 11, 0.86 + hash(seed + i) * 0.24]
    return [x + Math.cos(a) * (w / 2) * k, y + Math.sin(a) * (h / 2) * k]
  })
  p.shape('#17151f', edge.map(([a, b]): Pt => [x + (a - x) * 1.05, y - 1.5 + (b - y) * 1.1]), 1.4)
  p.wash([[0, '#ffd89a'], [0.45, '#e8b490'], [1, '#6f9aae']], edge)
  p.line(edge.slice(5, 11), 2.2, '#f0a884')
  for (const [dx, dy, l] of [[-0.18, -0.12, 0.3], [0.16, 0.06, 0.36], [-0.06, 0.24, 0.24]] as const) p.lens(x + dx * w, y + dy * h, l * w, 1.6, '#fff6d8', 0.8)
}
const shade = (p: Print, x: number, y: number, w: number): void => void p.faint(0.55, () => p.fill('#14121b', oval(x, y, w / 2, w * 0.09), 0))

/** Where somebody stands, sits or lies down there, there has to be stone: metre, depth, and how far to both sides. */
const FIRM = {
  wedding: [9.4, 1.88, 1.5], angler: [24.4, 1.86, 1.1], alarm: [28.9, 1.56, 0.6], hunters: [33.4, 1.88, 1.1], crabs: [38.4, 1.62, 0.8], crabs2: [19.6, 2.96, 0.7],
  shells1: [4.2, 1.62, 0.7], shells2: [14.6, 2.6, 0.6], shells3: [21, 1.56, 0.7], shells4: [35.8, 2.5, 0.6], shells5: [42.4, 1.64, 0.7],
} as const
const firm = (at: number, depth: number): boolean => Object.values(FIRM).some(([m, d, half]) => Math.abs(at - m) < half + 0.3 && depth > d - 0.2 && depth < d + 0.16)

/** The picture for the wall at home. It took a make-up artist, three hundred kilometres and an alarm clock; then a goat rode past. */
const wedding = (goat: boolean): Cut => ({
  w: 344, h: 131, under: 66,
  draw(p) {
    // The sea has left them a mirror.
    const mirror = Array.from({ length: 13 }, (_, i): Pt => [56 + Math.cos(i * 0.4833) * 86 * (0.9 + hash(i) * 0.16), 42 + Math.sin(i * 0.4833) * 20 * (0.86 + hash(i + 40) * 0.24)])
    p.shape('#17151f', mirror.map(([x, y]): Pt => [56 + (x - 56) * 1.03, y - 2]), 1.4).wash([[0, '#f3bf8c'], [0.6, '#a3a49c'], [1, '#6f93a4']], mirror)
    p.inside(mirror, () => {
      p.faint(0.62, () => p.at(0, 21, () => couple(p, goat), 0, 1, -0.46))
      for (const [x, y, w] of [[20, 49, 60], [84, 40, 50], [48, 55, 40]] as const) p.lens(x, y, w, 1.8, '#fff6d8', 0.7)
    })
    p.line(mirror.slice(7, 13), 2, '#d98a70')
    shade(p, 60, 2, 128)
    shade(p, -66, 3, 92)
    couple(p, goat)
    photographer(p, goat)
  },
})

function couple(p: Print, goat: boolean): void {
  // The veil has its own ideas about where the wind comes from.
  const veil = curve([[74, -120], [94, -122], [112, -110], [130, -108], [147, -117], [165, -110], [160, -101], [167, -92], [152, -89], [136, -76], [118, -76], [104, -58], [90, -50],
    [84, -62]], true, 5)
  p.faint(0.9, () => p.fill('#fff1e2', veil, 0)).line(veil, 1.7, C.black, true)
  p.lines([curve([[90, -112], [112, -98], [134, -97], [156, -104]], false, 4), curve([[92, -98], [110, -86], [130, -86], [148, -94]], false, 4),
    curve([[92, -80], [102, -72], [112, -72]], false, 4)], 1.1, '#cfa9a0')
  p.shape('#fffaf2', curve([[66, -78], [58, -46], [44, -4], [70, 4], [104, 4], [128, -2], [108, -40], [92, -78]], true, 5), 2.3)
  p.lines([curve([[74, -64], [68, -34], [62, -4]], false, 4), curve([[84, -64], [90, -34], [96, -4]], false, 4)], 1.2, '#c9a9a4')
  p.shape('#fffaf2', curve([[66, -76], [66, -92], [72, -99], [88, -99], [92, -90], [92, -76]], true, 4), 2.2)
  // He has rolled up his trousers. The shoes are somewhere over there.
  for (const x of [28, 42]) p.shape(C.skin, rect(x - 3.6, -26, 7.2, 27, 2), 1.8).shape('#3f4a7a', [[x - 7, -56], [x + 7, -56], [x + 6, -22], [x - 6, -22]], 2)
  p.shape('#3f4a7a', curve([[20, -50], [19, -86], [27, -100], [44, -100], [52, -86], [51, -50]], true, 5), 2.4).fill('#fffaf2', [[38, -100], [46, -100], [43, -84]], 0)
    .dot(41.6, -95, 2.2, '#c8402a')
  limb(p, [[90, -92], [84, -80], [44, -84]], C.skin, 6)
  limb(p, [[26, -92], [40, -74], [74, -74]], '#3f4a7a', 7.6).dot(76, -74, 4.8).dot(76, -74, 3.2, C.skin)
  for (const [x, y, c] of [[30, -88, '#ffd23f'], [36, -94, '#f08a5a'], [38, -84, '#ffd23f'], [29, -80, '#fbf4e2']] as const) p.shape(c, oval(x, y, 5), 1.4)
  if (goat) {
    head(p, 38, -114, 12.4, -1, 'oh')
    p.fill(C.black, curve([[68, -122], [64, -104], [70, -92], [96, -94], [98, -110], [92, -124]], true, 4), 0)
    head(p, 79, -112, 11.6, -1, 'laugh')
  } else {
    p.fill(C.black, curve([[74, -122], [80, -92], [96, -92], [98, -110], [92, -124]], true, 4), 0)
    head(p, 47, -113, 12.4, 1, 'asleep')
    head(p, 70, -110, 11.6, -1, 'asleep')
  }
  for (const [x, y] of [[64, -121], [72, -124], [80, -122]] as const) p.shape('#fffaf2', oval(x + (goat ? 3 : 0), y, 3.6), 1.2)
}

function photographer(p: Print, goat: boolean): void {
  // He lives by the light, and knows a picture when he sees one.
  p.at(-66, 0, () => {
    p.shape('#6b7f52', curve([[-24, 0], [-26, -22], [-6, -30], [8, -20], [4, 0]], true, 4), 2.1)
      .shape('#6b7f52', curve([[2, 1], [6, -24], [22, -26], [26, -2], [34, 0], [32, 4], [4, 4]], true, 4), 2.1)
    p.shape('#e8dcc4', curve([[-20, -20], [-18, -52], [-8, -64], [8, -62], [15, -46], [10, -20]], true, 5), 2.3)
    p.line([[-14, -58], [8, -24]], 4.6).line([[-14, -58], [8, -24]], 2.2, '#8a5a34')
    head(p, goat ? -7 : 3, -79, 12.4, goat ? -1 : 1, goat ? 'laugh' : 'smile')
    const cap = goat ? -7 : 3
    p.shape('#4f86a8', curve([[cap - 13, -82], [cap - 11, -93], [cap, -97], [cap + 11, -93], [cap + 13, -82], [cap, -86]], true, 4), 2)
    const [cx, cy, way] = goat ? [-30, -92, -1] : [32, -76, 1]
    limb(p, [[-10, -56], [way * 10 - 4, -56], [cx - way * 6, cy + 5]], '#e8dcc4', 7)
    limb(p, [[10, -56], [way * 16, -58], [cx + way * 2, cy + 7]], '#e8dcc4', 7)
    p.at(cx, cy, () => {
      p.shape('#3a3445', rect(-9, -8, 18, 15, 2), 1.8).shape('#3a3445', rect(-5, -12, 9, 5, 1), 1.5).shape('#5a5468', [[8, -6], [24, -8], [24, 8], [8, 6]], 1.8)
        .fill('#a8d0dc', oval(24, 0, 2.6, 6.6), 0)
    }, goat ? 0.62 : 0.08, way, 1)
    if (goat) p.at(-20, -108, () => p.fill('#fffbe6', [[0, -16], [3, -5], [14, -8], [6, 0], [12, 9], [2, 5], [-4, 15], [-5, 4], [-16, 4], [-7, -2], [-12, -11], [-3, -6]], 0))
  })
  // Her sister holds up a second sun.
  p.at(-146, 0, () => {
    p.shape('#7a62a8', [[-8, -40], [8, -40], [9, 0], [-9, 0]], 2).shape('#e8829a', curve([[-12, -34], [-12, -60], [-6, -70], [7, -70], [12, -60], [12, -34]], true, 4), 2.1)
    head(p, 0, -82, 11, goat ? -0.8 : 0.6, goat ? 'oh' : 'smile')
    p.fill(C.black, curve([[-10, -90], [-14, -72], [-8, -66], [-7, -84]], true, 3), 0)
    limb(p, [[8, -62], [16, -74], [12, -92]], '#e8829a', 5.6)
    limb(p, [[-9, -62], [-16, -76], [-12, -92]], '#e8829a', 5.6)
    p.shape('#ffdf8a', oval(0, -109, 21, 20), 2.2).fill('#fff3c4', oval(-4, -112, 12, 10), 0)
  })
}

/** He has a rod, a bucket and forty years of practice. The cat has three fish. A goat goes by, and neither of them will ever know. */
const angler: Cut = {
  w: 262, h: 124, under: 30,
  draw(p) {
    pool(p, 62, 4, 122, 40, 4)
    shade(p, -58, 3, 92)
    p.shape('#4f86a8', [[-82, -24], [-46, -24], [-42, 1], [-86, 1]], 2.1)
    limb(p, [[-62, -28], [-38, -34], [-32, -3]], '#8a7a68', 10)
    p.shape('#4a3d31', rect(-38, -4, 18, 6, 2), 1.6)
    limb(p, [[-58, -26], [-28, -28], [-20, 0]], '#a08c76', 10)
    p.shape('#4a3d31', rect(-26, -2, 18, 6, 2), 1.6)
    p.shape('#e8dcc4', curve([[-86, -22], [-88, -54], [-76, -72], [-56, -70], [-46, -52], [-48, -22]], true, 5), 2.4)
    p.lines([curve([[-66, -66], [-62, -46], [-64, -26]], false, 4), [[-80, -36], [-70, -34]]], 1.2)
    head(p, -64, -86, 13.4, 0.7, 'asleep', '#e9e2d4')
    p.shape('#f3ede0', curve([[-62, -79], [-56, -77], [-50, -79], [-55, -66]], true, 3), 1.3)
    nonLa(p, -64, -93, 31, 0.3)
    const rod = curve([[-46, -44], [10, -64], [62, -68], [94, -58]], false, 6)
    p.line(rod, 3.6).line(rod, 1.6, C.ochre).line([rod.at(-1)!, [92, 2]], 0.9, '#f3e7ca')
    p.shape('#e0a03c', oval(92, 3, 3.2, 3.8), 1.2).lens(92, 7, 22, 1.8, '#fff6d8')
    limb(p, [[-74, -62], [-62, -44], [-42, -46]], '#e8dcc4', 7).dot(-41, -46, 5).dot(-41, -46, 3.4, C.skin)
    // An empty bucket.
    p.shape('#8fb0a8', [[-124, -28], [-98, -28], [-101, 0], [-121, 0]], 2.1).fill('#4f6f72', oval(-111, -28, 11.6, 3.4), 0)
      .line(curve([[-123, -28], [-111, -44], [-99, -28]], false, 4), 1.4)
    // The cat does it by hand.
    p.at(-4, 4, () => {
      const tail = curve([[-14, -6], [-26, -8], [-30, -18], [-24, -24]], false, 5)
      p.line(tail, 6.6).line(tail, 3.4, '#e08a3c')
      p.shape('#e08a3c', curve([[-16, 0], [-17, -16], [-6, -26], [6, -22], [12, -10], [10, 0]], true, 5), 2)
      for (const x of [-10, -4, 2]) p.line([[x, -22 + Math.abs(x + 4) * 0.5], [x + 1, -14]], 1.8, '#a85c26')
      p.shape('#e08a3c', curve([[4, -24], [4, -36], [10, -31], [17, -31], [23, -35], [22, -21], [13, -15]], true, 4), 1.9)
      p.line([[10, -25], [13, -24]], 1.4).line([[17, -24], [20, -25]], 1.4).dot(15, -21, 1.2)
      p.line([[8, -8], [18, -2], [24, 4]], 6.4).line([[8, -8], [18, -2], [24, 4]], 3.6, '#e08a3c')
      p.lens(26, 7, 20, 1.8, '#fff6d8')
      for (const [x, y] of [[-34, 6], [-28, 14], [-20, 21]] as const) p.shape('#c9d6da',
        curve([[x - 11, y], [x - 2, y - 4.4], [x + 6, y], [x + 11, y - 4], [x + 11, y + 4], [x + 6, y], [x - 2, y + 4]], true, 3), 1.4).dot(x - 7, y - 0.6, 1)
    })
  },
}

/** The alarm that nobody on this coast can find. */
const alarm = (buzz: -1 | 1): Cut => ({
  w: 108, h: 74, under: 22, lamps: [{ x: 0, y: -32, r: 46, strength: 0.6, colour: '#ffe6a8' }],
  draw(p) {
    p.fill('#14121b', curve([[-36, 8], [-26, -4], [0, -8], [28, -3], [38, 8], [0, 12]], true, 4), 0)
    p.at(buzz * 1.6, -30, () => {
      p.shape('#2c2f45', rect(-19, -36, 38, 70, 6), 2.4).fill('#fff3cf', rect(-15, -30, 30, 56, 2), 0)
      p.shape('#e0a03c', curve([[-7, -13], [-5, -23], [0, -26], [5, -23], [7, -13]], true, 4), 1.3).dot(0, -11, 1.8)
      p.text('5:30', 0, -1, 14, '#c8402a').text('DẬY ĐI!', 0, 12, 7.6, '#2f6483')
    }, 0.16 + buzz * 0.03)
    for (const [x, k] of [[-34, -1], [38, 1]] as const) for (const d of [0, 7]) p.line(curve([[x + k * d, -48 + d * 0.4], [x + k * (d + 4), -36], [x + k * d, -24 - d * 0.4]], false,
      4), 2, buzz * k > 0 ? '#ffe4ae' : '#b98f7c')
    p.fill('#2b2837', curve([[-42, 9], [-34, 0], [-18, -5], [-6, 2], [10, 1], [24, -4], [36, 1], [43, 8], [30, 15], [4, 18], [-24, 16]], true, 4), 0)
  },
})

/** Two hunters. The crab they are looking for has the best seat. */
const hunters = (goat: boolean): Cut => ({
  w: 226, h: 131, under: 26,
  draw: (p) => void p.at(0, 0, () => {
    pool(p, 6, 6, 132, 34, 9)
    const child = (x: number, shirt: string, hair: boolean, look: number, mouth: Mouth): void => {
      shade(p, x, 2, 46)
      for (const s of [-1, 1]) p.shape(C.skin, rect(x + s * 7 - 3.4, -28, 6.8, 29, 2), 1.8)
      p.shape('#3f5f8a', [[x - 14, -48], [x + 14, -48], [x + 15, -24], [x + 2, -24], [x, -32], [x - 2, -24], [x - 15, -24]], 2)
      p.shape(shirt, curve([[x - 15, -44], [x - 15, -70], [x - 8, -80], [x + 8, -80], [x + 15, -70], [x + 15, -44]], true, 4), 2.3)
      if (hair) for (const s of [-1, 1]) p.shape(C.black, oval(x + s * 15, -92, 5, 7), 1)
      head(p, x, -94, 14.4, look, mouth)
    }
    child(-62, '#e8829a', true, goat ? -0.9 : 0.8, goat ? 'laugh' : 'smile')
    p.shape('#4f9a86', [[-50, -34], [-26, -34], [-29, -10], [-47, -10]], 2).fill('#2f6a68', oval(-38, -34, 10.6, 3), 0)
    limb(p, [[-50, -72], [-38, -62], [-38, -46]], C.skin, 6)
    if (goat) limb(p, [[-74, -72], [-92, -84], [-104, -98]], C.skin, 6).line([[-104, -98], [-109, -104]], 3.4, C.skin)
    else limb(p, [[-74, -72], [-78, -58], [-70, -46]], C.skin, 6)
    child(66, '#f0c84a', false, goat ? -0.9 : -0.6, goat ? 'oh' : 'smile')
    // His father's cap, and on it, at last, the crab.
    p.shape('#5b8a5a', curve([[50, -96], [51, -110], [66, -116], [81, -110], [82, -96], [66, -101]], true, 4), 2)
      .shape('#5b8a5a', curve([[52, -98], [40, -94], [38, -90], [54, -93]], true, 3), 1.8)
    p.at(66, -114, () => crab(p, goat, 0.62))
    const pole: Path = goat ? [[96, -4], [84, -58], [72, -100]] : [[92, -70], [40, -30], [14, 2]]
    if (!goat) p.line(pole, 5).line(pole, 2.6, C.ochre).line(oval(4, 6, 17, 7), 3.6, C.black, true).line(oval(4, 6, 17, 7), 1.8, '#e8dcc4', true)
    limb(p, goat ? [[78, -72], [92, -66], [100, -54]] : [[78, -72], [84, -60], [74, -56]], C.skin, 6)
    limb(p, goat ? [[54, -72], [44, -64], [38, -52]] : [[54, -72], [46, -56], [54, -40]], C.skin, 6)
    if (goat) p.line([[104, -100], [98, 2]], 5).line([[104, -100], [98, 2]], 2.6, C.ochre).line(oval(98, 5, 15, 6), 3.4, C.black, true).line(oval(98, 5, 15, 6), 1.7, '#e8dcc4', true)
  }, 0, 0.94),
})

/** One crab, 40 across. Up with the claws: he has seen the goat, and is ready for it. */
function crab(p: Print, up: boolean, s = 1): void {
  const red = '#d97a3f'
  p.at(0, 0, () => {
    for (const k of [-1, 1]) {
      for (const [x, y] of [[23, -2], [25, 2.4], [21, 5]] as const) p.line([[k * 11, -7], [k * 18, y - 9], [k * x, y]], 2.6).line([[k * 11, -7], [k * 18, y - 9], [k * x, y]], 1, red)
      const claw: Pt = up ? [k * 20, -29] : [k * 20, -13]
      p.line([[k * 11, -11], [k * 19, -16], claw], 4.6).line([[k * 11, -11], [k * 19, -16], claw], 2.2, red)
      p.at(claw[0], claw[1], () => p.shape(red, curve([[-3, 3], [-5.4, -4], [-1.6, -9], [0, -3.4], [2.6, -9], [5.4, -3], [3, 3]], true, 3), 1.7), up ? k * 0.2 : k * 1.2)
    }
    p.shape(red, curve([[-14, -9], [-9, -16], [0, -18], [9, -16], [14, -9], [8, -2], [0, -0.6], [-8, -2]], true, 4), 2.1)
    for (const k of [-1, 1]) p.line([[k * 4, -16], [k * 5, -22]], 1.9).dot(k * 5, -23, 2.6, C.white).dot(k * 5 - (up ? 1 : 0), -23, 1.3)
    p.line(curve([[-3.6, -7], [0, -5.6], [3.6, -7]], false, 3), 1.2)
  }, 0, s)
}
const crabs = (up: boolean): Cut => ({
  w: 176, h: 46, under: 17,
  draw(p) {
    for (const [x, y, s] of [[-54, 0, 0.9], [2, 7, 1.12], [56, -2, 0.78]] as const) {
      shade(p, x, y + 2, 42 * s)
      p.at(x, y, () => crab(p, up || x === 56, s))
    }
  },
})

const treasure: Cut = {
  // What the tide forgot.
  w: 150, h: 26, under: 16,
  draw(p) {
    p.at(-46, 0, () => p.shape('#f0a05a', curve(Array.from({ length: 10 },
      (_, i): Pt => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 7 : 18), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 4 : 10)]), true, 3), 1.9).dot(0, 0, 1.4, '#a85c26')
      .dot(5, -2, 1.1, '#a85c26').dot(-5, 2, 1.1, '#a85c26'), 0.2)
    for (let i = 0; i < 13; i++) p.line([[8, -4], [8 + Math.cos(i * 0.483) * 17, -4 + Math.sin(i * 0.483) * 11]], 1.6)
    p.shape('#4a3a58', oval(8, -4, 9, 6.6), 1.4).dot(5, -7, 1.6, '#a892b8')
    p.shape('#f3dcc4', curve([[44, 6], [36, -3], [40, -12], [50, -14], [60, -10], [62, 0], [54, 7]], true, 4), 1.8)
      .lines([[[49, 6], [44, -10]], [[50, 6], [52, -12]], [[51, 6], [59, -6]]], 1.1, '#c98a7a')
    p.shape('#cfd8d4', curve([[-14, 12], [-8, 6], [0, 7], [-4, 13]], true, 3), 1.3)
  },
}

/** Piles of plates close up: every one on its own way down. `x` and `y` of the middle of the top, width, and how far it leans. */
function stacks(p: Print, all: readonly (readonly [x: number, y: number, w: number, lean: number, seed: number])[], foot: number): void {
  for (const [x, y, w, lean, seed] of all) {
    const k = w / 2
    const h = (i: number): number => hash(seed + i * 7.3)
    const open = k * 0.36
    const rim = (n: number): readonly Pt[] => {
      const r = (i: number): number => hash(seed + n * 11.3 + i * 3.7) - 0.5
      return [[-k * (1 + r(1) * 0.14), r(2) * open * 0.9], [-k * (0.24 + h(1) * 0.5), open * (0.9 + r(3) * 0.5)], [k * (0.1 + h(2) * 0.58), open * (1 + r(4) * 0.5)],
        [k * (1 + r(5) * 0.14), r(6) * open * 0.9]]
    }
    // From the water up, plate on plate.
    const layers: { x: number; y: number; h: number }[] = []
    for (let down = 0, n = 0; y + down < foot; n++) {
      const high = 9 + h(n + 20) * 9
      layers.push({ x: x - lean * down + (n ? (h(n + 40) - 0.5) * k * 0.16 : 0), y: y + down, h: high })
      down += high
    }
    for (const [n, l] of [...layers.entries()].reverse()) {
      const [a, b, c, d] = rim(n) as [Pt, Pt, Pt, Pt]
      const at = ([dx, dy]: Pt, down = 0): Pt => [l.x + dx, l.y + dy + down]
      const far: Pt[] = h(9) < 0.35 ? [at([k * (h(3) - 0.5), -open * 1.15])] : [at([-k * (0.16 + h(3) * 0.54), -open * (0.7 + h(4) * 0.5)]),
        at([k * (0.2 + h(5) * 0.5), -open * (0.7 + h(6) * 0.5)])]
      const top: Pt[] = [at(a), ...far, at(d), at(c), at(b)]
      p.shape(q('#2b2738'), [at(a), at(b), at(c), at(d), at(d, l.h), at(c, l.h), at(b, l.h), at(a, l.h)], 2.1, KEY)
        .fill(q('#51465a'), [at(a), at(b), at(b, l.h - 1), at(a, l.h - 1)], 0).fill(q('#1d1a27'), [at(c), at(d), at(d, l.h - 1), at(c, l.h - 1)], 0)
      p.shape(q(n ? '#5d4f64' : '#4d4458'), top, 2.1, KEY)
      if (!n) p.fill('#c98570', [at(a), ...far, at(d), ...far.map(([x, y]): Pt => [x + (l.x - x) * 0.18, y + (l.y - y) * 0.36]).reverse()], 0)
    }
  }
}

const brink: Cut = {
  // The stone we are standing on ourselves.
  w: 336, h: 104, under: 16,
  draw(p) {
    stacks(p, [[-108, -34, 74, 0.05, 3], [118, -22, 82, -0.1, 8], [44, -50, 70, -0.06, 14], [-38, -70, 78, 0.04, 21], [-4, -16, 60, 0, 33], [82, -4, 58, 0, 41],
      [-78, -6, 60, 0, 52]], 18)
    // Somebody lives here.
    p.at(-40, -70, () => crab(p, false, 0.8))
  },
}

/** Where the road's own stone has come down, and what grows over it. */
const heap: Cut = {
  w: 190, h: 32, under: 37,
  draw(p) {
    for (const s of [[-62, -13, 44, 0, 5], [-14, -20, 46, 0.1, 17], [30, -10, 40, -0.1, 29], [66, 0, 44, 0, 31]] as const) stacks(p, [s], 4 + hash(s[4]) * 5)
    const vine = curve([[-94, -26], [-70, -20], [-52, -26], [-30, -8], [-20, 4]], false, 5)
    p.line(vine, 1.8, '#6d5a3f')
    for (let i = 1; i < vine.length; i += 2) {
      const [x, y] = vine[i]!
      const r = 4.4 + hash(i + 1) * 2.4
      p.at(x + (hash(i * 3) - 0.5) * 5, y + (hash(i * 5) - 0.5) * 5, () => p.shape(i % 3 ? '#567f58' : '#8aa568',
        curve([[0, r], [-r * 1.15, r * 0.1], [-r * 0.75, -r * 0.85], [0, -r * 0.35], [r * 0.75, -r * 0.85], [r * 1.15, r * 0.1]], true, 3), 1.4), (hash(i * 7) - 0.5) * 2)
    }
    const [fx, fy] = vine[Math.floor(vine.length * 0.45)]!
    p.shape('#b765b0', curve([[fx - 6, fy - 5], [fx - 4, fy - 10], [fx, fy - 11], [fx + 4, fy - 10], [fx + 6, fy - 5], [fx, fy + 1]], true, 4), 1.4).dot(fx, fy - 6, 1.6, '#6f2f78')
  },
}

// Painted anew every time -----------------------------------------------------------------------

/** Bars of cloud, lit from below. */
const clouds = ({ g }: Live): void => {
  const stroke = (x: number, y: number, w: number, h: number, colour: string): void => {
    g.fillStyle = q(colour)
    g.beginPath()
    g.moveTo(x - w / 2, y)
    g.bezierCurveTo(x - w * 0.3, y - h * 0.5, x - w * 0.14, y - h * 1.5, x + w * 0.04, y - h)
    g.bezierCurveTo(x + w * 0.16, y - h * 0.7, x + w * 0.34, y - h * 0.3, x + w / 2, y)
    g.bezierCurveTo(x + w * 0.24, y + h * 0.3, x - w * 0.1, y + h * 0.8, x - w / 2, y)
    g.fill()
  }
  for (const [x, y, w, h, body, lip] of [[56, -352, 340, 6, '#8a8095', '#e8a39a'], [-150, -262, 420, 8, '#c78f92', '#f7b088'], [-30, -212, 290, 6, '#dfa08c', '#ffc890'],
    [610, -250, 330, 6, '#b88a96', '#f0a890'], [560, -160, 240, 5, '#d79a8e', '#ffc488'], [-600, -270, 460, 7, '#a38a98', '#f0a890'],
    [-470, -186, 300, 6, '#e0a08a', '#ffc98a']] as const) {
    stroke(x + w * 0.1, y - h * 1.7, w * 0.56, h, body)
    stroke(x - w * 0.16, y - h * 3, w * 0.26, h * 0.7, body)
    stroke(x, y, w, h, lip)
    stroke(x + w * 0.3, y + h * 1.7, w * 0.3, h * 0.5, lip)
  }
}

/** The morning star, well above the moon. `g` stands on the horizon here, so its height is known. */
const star = ({ g, time }: Live): void => {
  const { a, f } = g.getTransform()
  const [x, y] = [0, (-f / a) * 0.905]
  const s = 5 + Math.sin(time * 2.1) * 0.7
  g.fillStyle = '#fffbe8'
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const [t, r] = [(i * Math.PI) / 4, i % 2 ? s * 0.3 : s * (i % 4 ? 0.8 : 1.25)]
    g.lineTo(x + Math.sin(t) * r, y - Math.cos(t) * r)
  }
  g.fill()
}

/** The sun itself, rounder than round, with a few bars of cloud before it. */
const sun = ({ g, past }: Live): void => {
  const { a, f } = g.getTransform()
  const y = (-f / a) * CLIMB * Math.min(1, Math.max(0, (past + 25) / 50))
  g.save()
  g.beginPath()
  g.rect(-90, -400, 180, 400)
  g.clip()
  const disc = g.createLinearGradient(0, y - SUN, 0, y + SUN)
  disc.addColorStop(0, q('#ff6a30'))
  disc.addColorStop(1, q('#ff9a48'))
  g.fillStyle = disc
  g.beginPath()
  g.arc(0, y, SUN * 1.015, 0, 7)
  g.fill()
  g.fillStyle = q('#ffb066')
  for (const [x, up, w, h] of [[-16, 18, 78, 2.6], [20, 28, 60, 2.2], [6, 42, 92, 3.2], [-26, 52, 44, 2]] as const) {
    g.beginPath()
    g.moveTo(x - w / 2, -up)
    g.quadraticCurveTo(x, -up - h * 1.6, x + w / 2, -up)
    g.quadraticCurveTo(x, -up + h, x - w / 2, -up)
    g.fill()
  }
  g.restore()
}

/** Núi Đá Bia: an emperor is said to have had his border written on that stone, and the clouds have rubbed it out. The night train goes round its foot. */
const daBia = ({ g, past }: Live): void => {
  // Not before the cape has thinned out.
  const there = Math.min(1, Math.max(0, past - 0.3) / 4)
  const draw = (shape: Path, top: string): void => {
    const air = g.createLinearGradient(0, -170, 0, -4)
    air.addColorStop(0, q(top))
    air.addColorStop(1, HAZE)
    g.fillStyle = air
    g.beginPath()
    for (const [x, y] of shape) g.lineTo(x, y)
    g.fill()
  }
  g.globalAlpha = there
  draw(THUMB, '#a87f88')
  draw(MOUNTAIN, '#a87f88')
  draw(MOUNTAIN_LIT, '#c99c90')
  const spur = ([x, w, h]: readonly [number, number, number]): void => {
    g.moveTo(x - w / 2, 0)
    g.bezierCurveTo(x - w * 0.42, -h * 0.9, x - w * 0.2, -h * 1.1, x, -h)
    g.bezierCurveTo(x + w * 0.24, -h * 0.9, x + w * 0.4, -h * 0.5, x + w / 2, 0)
    g.closePath()
  }
  // Out of one tunnel and into the next, just above the surf.
  const front = 86 - (past + 1) * 22
  g.save()
  g.beginPath()
  g.rect(-140, -60, 520, 62)
  SPURS.forEach(spur)
  g.clip('evenodd')
  g.fillStyle = q('#cf9c88')
  g.fillRect(-104, -7, 472, 7)
  g.fillStyle = q('#a87a7c')
  g.fillRect(-104, -7.6, 472, 1.5)
  for (let i = 0; i < 9; i++) {
    const x = front + i * 17.4
    if (x < -108 || x > 330) continue
    g.fillStyle = q(i ? '#46587e' : '#c44c3a')
    g.beginPath()
    g.roundRect(x, -15, 16.4, 7.6, i ? 1 : 2.2)
    g.fill()
    g.fillStyle = q('#fff2c0')
    if (i) for (let k = 0; k < 4; k++) g.fillRect(x + 1.8 + k * 3.6, -13, 2.3, 2.5)
    else g.fillRect(x - 1, -11.8, 3, 2.6)
  }
  g.restore()
  for (const s of SPURS) {
    const air = g.createLinearGradient(0, -s[2], 0, 0)
    air.addColorStop(0, q('#b98a8c'))
    air.addColorStop(1, q('#e2b088'))
    g.fillStyle = air
    g.beginPath()
    spur(s)
    g.fill()
  }
  g.globalAlpha = 1
}

/** The surf at the foot of the stone, in and out of the gaps. `foot` says how high on the page the stone meets the water. */
const surf = (from: number, to: number, seed: number, foot: (x: number) => number = () => 0) => ({ g, time }: Live): void => {
  const n = Math.round((to - from) / 21)
  const swell = (i: number): number => 0.5 + 0.5 * Math.sin(time * 1.3 + i * 0.5 + seed) * Math.sin(time * 0.6 + i * 0.17)
  for (const [colour, drop, tall] of [['#d99a86', 7.5, 0.6], ['#ffe9cf', 3.5, 1]] as const) {
    g.fillStyle = q(colour)
    g.beginPath()
    for (let i = 0; i < n; i++) {
      // Long low rolls of white, a leap where the gap is deep, and no foam at all here and there.
      const [a, b] = [from + (i + (hash(i + seed) - 0.5) * 0.8) * 21 - 5, from + (i + 1 + (hash(i + 1 + seed) - 0.5) * 0.8) * 21 + 5]
      const leap = hash(i * 5 + seed)
      const up = (leap > 0.82 ? 17 * swell(i) ** 2 + 4 : 2.4 + leap * 4.6 * (0.5 + swell(i))) * tall * Math.min(1, i / 2, (n - 1 - i) / 2)
      const [y, mid] = [foot((a + b) / 2) + drop, a + (b - a) * (0.3 + hash(i * 3 + seed) * 0.4)]
      g.moveTo(a, y)
      g.bezierCurveTo(a + 3, y - up * 0.5, mid - 7, y - up, mid, y - up)
      g.bezierCurveTo(mid + 5, y - up, b - 6, y - up * 0.7, b, y)
      g.quadraticCurveTo((a + b) / 2, y + 2 + swell(i) * 2.4, a, y)
    }
    g.fill()
  }
  // What runs back lies on the water in thin leaves.
  g.beginPath()
  for (let i = 0; i < n; i++) {
    const [x, y, half] = [from + i * 21, foot(from + i * 21) + 12 + hash(i * 3 + seed) * 8, 8 + hash(i + seed * 2) * 17 + swell(i + 4) * 8]
    g.moveTo(x - half, y)
    g.quadraticCurveTo(x, y - 2.4, x + half, y)
    g.quadraticCurveTo(x, y + 2.4, x - half, y)
  }
  g.fill()
}

/** The metre at which the cape is in the middle of things. */
const HILL = 20
/** How far the haze has eaten it: nothing yet, or all of it. */
const eaten = (past: number): number => Math.min(1, Math.max(0, (past + 3) / 7))

/** The colour of the sky, `t` of the way from the top of the page to the horizon. */
const skyAt = (t: number): string => {
  const i = SKY.findIndex(([at]) => at >= t)
  if (i < 1) return SKY.at(i)![1]
  const [[a, from], [b, to]] = [SKY[i - 1]!, SKY[i]!]
  return blend(from, to, (t - a) / (b - a))
}

/**
 * Fifty-five kilometres lie between the lighthouse and the stone plates, and we have not got the paper for them. So the glare of the morning eats
 * the cape, from its foot up; the tower goes last.
 */
const glare = ({ g, past }: Live): void => {
  const t = eaten(past)
  if (!t) return
  const { a, e, f } = g.getTransform()
  // The cape stands a little this side of the horizon, on a computer a little more.
  const sea = g.canvas.width > g.canvas.height ? 4.1 : 2.1
  const [high, sx] = [f / a - sea, (g.canvas.width / 2 - e) / a]
  const air = g.createLinearGradient(0, -high - sea, 0, -sea)
  for (let i = 0; i <= 14; i++) {
    const up = (1 - i / 14) * high
    air.addColorStop(i / 14, skyAt(i / 14) + alpha((t * 1.9 - (up / 340) * 0.9) ** 1.5))
  }
  g.beginPath()
  for (const shape of OUTLINE) {
    shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  g.clip()
  g.fillStyle = air
  g.fillRect(-230, -350, 460, 350 - sea)
  g.fillStyle = WATER + alpha((t * 1.9) ** 1.5)
  g.fillRect(-230, -sea, 460, sea + 2)
  // The air round the sun is brighter, there as everywhere.
  const y = -sea - high * CLIMB * ((past + HILL) / 50)
  const light = g.createRadialGradient(sx, y, SUN * 0.6, sx, y, SUN * 6)
  light.addColorStop(0, GLOW)
  light.addColorStop(1, GLOW.slice(0, 7) + '00')
  g.globalAlpha = t ** 3
  g.fillStyle = light
  g.fillRect(-230, -350, 460, 350 - sea)
}

/** The cape in the water: rows of short dark cuts, and the tower as a pale one. */
const reflection = ({ g, time, past }: Live): void => {
  const strength = 1 - eaten(past) * 1.4
  if (strength <= 0) return
  for (const [colour, most] of [[ROCK.shade, 0.5], [q('#e8d4c4'), 0.55]] as const) {
    g.fillStyle = colour
    for (let i = 0; i < 20; i++) {
      const y = 5 + i * 7.4 + i * i * 0.05
      const up = (y - 3) / 0.52
      const tower = colour !== ROCK.shade
      const span = tower ? (up > 190 && up < 335 ? [-91, -69] as const : undefined) : HILLSIDE(up)
      if (!span) continue
      g.globalAlpha = most * strength * (1 - i / 24)
      const [from, to] = span
      const sway = Math.sin(time * 1.1 + i * 1.7) * 3
      g.beginPath()
      for (let x = from + hash(i) * 24 - 12, n = 0; x < to; n++) {
        const long = Math.min(to - x + 8, 14 + hash(i * 7 + n * 3) ** 2 * 120)
        const thick = 1.6 + hash(i * 5 + n) * 2.4
        const drop = (hash(i * 3 + n * 11) - 0.5) * 5
        g.moveTo(x + sway, y + drop)
        g.quadraticCurveTo(x + long / 2 + sway, y + drop - thick, x + long + sway, y + drop)
        g.quadraticCurveTo(x + long / 2 + sway, y + drop + thick, x + sway, y + drop)
        x += long * (0.86 + hash(i * 3 + n) * (0.2 + i * 0.05))
      }
      g.fill()
    }
  }
  // A thread of surf along its foot.
  g.fillStyle = q('#fff0d4')
  g.globalAlpha = 0.85 * strength
  g.beginPath()
  for (let x = -182, i = 0; x < 214; i++) {
    const long = 12 + hash(i * 4.1) * 38
    const y = 0.6 + Math.sin(time * 0.9 + i) * 0.5
    g.moveTo(x, y)
    g.quadraticCurveTo(x + long / 2, y - 2.4, x + long, y)
    g.quadraticCurveTo(x + long / 2, y + 2.4, x, y)
    x += long * (0.8 + hash(i * 2.3) * 0.9)
  }
  g.fill()
  g.globalAlpha = 1
}

/** Two arms of light going round. They tire as the sun comes up, and at metre sixteen somebody pulls the switch. */
const beam = ({ g, time, past }: Live): void => {
  const strength = Math.min(1, Math.max(0, (-4 - past) / 2))
  if (!strength) return
  const turn = time * 0.9
  for (const s of [0, Math.PI]) {
    const [out, near] = [Math.sin(turn + s), Math.cos(turn + s)]
    const long = 330 * out
    const light = g.createLinearGradient(0, 0, long, 0)
    light.addColorStop(0, '#fff3c8')
    light.addColorStop(1, '#fff3c800')
    g.globalAlpha = strength * (0.34 + 0.3 * Math.max(0, near)) * Math.min(1, Math.abs(out) * 3)
    g.fillStyle = light
    g.beginPath()
    g.moveTo(0, -2)
    g.lineTo(long, -10 - 16 * Math.abs(out))
    g.lineTo(long, 8 + 16 * Math.abs(out))
    g.lineTo(0, 2)
    g.fill()
  }
  g.globalAlpha = strength * (0.55 + 0.45 * Math.cos(turn) ** 8)
  g.fillStyle = '#fff8dc'
  g.beginPath()
  g.arc(0, 0, 9, 0, 7)
  g.fill()
  g.globalAlpha = 1
}

// The stone at our feet -------------------------------------------------------------------------

/** From one row of stones to the next, as far as a telephone can see. */
const ROWS: readonly number[] = Array.from({ length: 13 }).reduce<number[]>((d) => [...d, d.at(-1)! + 0.168 * (1 + (d.at(-1)! - 1) * 0.55)], [1.17])
const WIDE = 0.62
let paper: CanvasPattern | null = null

/** Gành Đá Đĩa from above: thousands of stone plates, no two alike, and last night's sea still in the hollows. */
const basalt = (f: Field): void => {
  const { g, w, top, foot, time } = f
  g.fillStyle = q('#17151f')
  g.fillRect(0, top, w, foot - top + 10)
  // Far pools hold the horizon, near ones the sky above our heads.
  const water = g.createLinearGradient(0, top, 0, foot)
  for (const [at, c] of [[0, '#ffd592'], [0.3, '#f3bf8c'], [0.62, '#a3a49c'], [1, '#4f7f9c']] as const) water.addColorStop(at, q(c))
  // A corner that three stones share: `b` counts the seams between rows, `k` half stones along the coast.
  const corner = (b: number, k: number): Pt => {
    const deep = (ROWS[Math.min(b + 1, ROWS.length - 1)]! - ROWS[Math.max(0, b - 1)]!) / 2
    const d = ROWS[b]! + ((k + b) & 1 ? 0.17 : -0.17) * deep + (hash(k * 3.3 + b * 41) - 0.5) * 0.42 * deep
    return [f.x((k / 2 + (hash(k * 7.1 + b * 19) - 0.5) * 0.34) * WIDE, d), f.y(d)]
  }
  const trace = (path: readonly Pt[]): void => {
    path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  const shrink = (path: readonly Pt[], by: number, up = 0): Pt[] => {
    const [cx, cy] = [path.reduce((s, c) => s + c[0], 0) / path.length, path.reduce((s, c) => s + c[1], 0) / path.length]
    return path.map(([x, y]) => [cx + (x - cx) * by, cy + (y - cy) * by - up])
  }
  for (let b = 0; b < ROWS.length - 1; b++) {
    const mid = (ROWS[b]! + ROWS[b + 1]!) / 2
    if (f.y(ROWS[b]!) > foot + 30) break
    const m = f.m(mid)
    const t = Math.min(1, Math.max(0, (f.y(mid) - top) / (foot - top)))
    const reach = w / 2 / m + 1
    const [from, to] = [Math.floor((f.at - reach) / WIDE) * 2, Math.ceil((f.at + reach) / WIDE) * 2]
    const stones: { tone: number; path: Pt[]; up: number; seed: number; moss: boolean }[] = []
    const pools: Pt[][] = []
    for (let k = from; k <= to; k++) {
      if ((k + b) & 1) continue
      const cell = [corner(b, k - 1), corner(b, k), corner(b, k + 1), corner(b + 1, k + 1), corner(b + 1, k), corner(b + 1, k - 1)]
      const [at, seed] = [(k * WIDE) / 2, k * 5.7 + b * 23]
      const wet = Math.sin(at * 0.62 + b * 1.15) + Math.sin(at * 0.27 - b * 0.7 + 1.9)
      const level = firm(at, mid)
      if (wet > 0.86 && !level) pools.push(cell)
      else stones.push({ tone: Math.floor(hash(seed) * 4), path: shrink(cell, 0.93),
        up: (hash(seed + 3) < 0.3 && !level ? 11 + hash(seed + 5) * 19 : hash(seed + 7) * 4) * (m / 100), seed, moss: wet > 0.5 && hash(seed + 17) < 0.6 })
    }
    const sky = blend('#ffcf8a', '#5a86a0', Math.min(1, t * 1.05))
    g.fillStyle = water
    g.beginPath()
    for (const p of pools) trace(shrink(p, 1.04))
    g.fill()
    g.fillStyle = q(blend('#fff6d8', sky, 0.25 + t * 0.35))
    g.beginPath()
    for (const p of pools) {
      const [x, y] = shrink(p, 0)[0]!
      const half = m * (0.12 + 0.05 * Math.sin(time * 1.1 + x * 0.02))
      g.moveTo(x - half, y)
      g.quadraticCurveTo(x, y - 1.6 - t * 1.4, x + half, y)
      g.quadraticCurveTo(x, y + 1.6 + t * 1.4, x - half, y)
    }
    g.fill()
    // The side of a stone that stands higher than the others.
    g.fillStyle = q('#201d2b')
    g.beginPath()
    for (const s of stones) {
      const [, , c, d, e, a] = s.path as [Pt, Pt, Pt, Pt, Pt, Pt]
      trace([[a[0], a[1] - s.up], [e[0], e[1] - s.up], [d[0], d[1] - s.up], [c[0], c[1] - s.up], c, d, e, a])
    }
    g.fill()
    // It is a pile of plates as well.
    g.strokeStyle = q('#5d4c5a')
    g.lineWidth = m * 0.013
    g.beginPath()
    for (const s of stones) for (let down = 0.074 * m; down < s.up; down += (0.062 + hash(s.seed + down) * 0.03) * m) {
      const [, , , d, e, a] = s.path as [Pt, Pt, Pt, Pt, Pt, Pt]
      for (const [i, [x, y]] of [a, e, d].entries()) (i ? g.lineTo(x, y - s.up + down) : g.moveTo(x, y - s.up + down))
    }
    g.stroke()
    for (let tone = 0; tone < 4; tone++) {
      g.fillStyle = q(blend(['#5a4d60', '#4b4354', '#403a4c', '#352f40'][tone]!, '#2b2837', t * 0.3))
      g.beginPath()
      for (const s of stones) if (s.tone === tone) trace(s.path.map(([x, y]): Pt => [x, y - s.up]))
      g.fill()
    }
    // The week before Tết is the season of the green moss.
    for (const [colour, wide] of [['#59653f', 0.6], ['#8b9150', 0.26]] as const) {
      g.fillStyle = q(blend(colour, '#3a4a48', t * 0.4))
      g.beginPath()
      for (const s of stones) if (s.moss) {
        const [, , c, d, e, a] = s.path as [Pt, Pt, Pt, Pt, Pt, Pt]
        const [cx, cy] = shrink(s.path, 0)[0]!
        const inner = ([x, y]: Pt, i: number): Pt => { const k = wide * (0.5 + hash(s.seed + i * 3) * 0.7); return [x + (cx - x) * k, y + (cy - y) * k] }
        trace([a, e, d, c, inner(c, 0), inner(d, 1), inner(e, 2), inner(a, 3)].map(([x, y]): Pt => [x, y - s.up]))
      }
      g.fill()
    }
    // The sun is low, and touches the far edges only.
    g.fillStyle = q('#e0926f')
    g.globalAlpha = 0.72 - t * 0.42
    g.beginPath()
    for (const s of stones) {
      const [a, c, e] = s.path as [Pt, Pt, Pt]
      const thick = m * 0.032
      trace([[a[0], a[1] - s.up], [c[0], c[1] - s.up], [e[0], e[1] - s.up], [c[0] + thick, c[1] - s.up + thick * 1.1], [a[0] + thick, a[1] - s.up + thick * 0.5]])
    }
    g.fill()
    g.globalAlpha = 1
    // Every plate is a little hollow. Some kept a sip.
    for (const wet of [false, true]) {
      g.fillStyle = wet ? q(sky) : q('#2b2736')
      g.globalAlpha = wet ? 1 : 0.5
      g.beginPath()
      for (const s of stones) if (wet ? hash(s.seed + 11) < 0.1 : hash(s.seed + 11) > 0.62) {
        const [x, y] = shrink(s.path, 0)[0]!
        const r = m * (0.1 + hash(s.seed + 13) * 0.06)
        g.moveTo(x + r, y - s.up)
        g.ellipse(x, y - s.up, r, r * 0.42, 0, 0, 7)
      }
      g.fill()
    }
    g.globalAlpha = 1
  }
  // Pigment that did not take, as on everything else. It goes along with the stones.
  paper ??= g.createPattern(grainTile(), 'repeat')
  if (!paper) return
  const slide = f.x(0, 1.6) % 256
  g.save()
  g.translate(slide, top)
  g.globalAlpha = 0.34
  g.fillStyle = paper
  g.fillRect(-256, 0, w + 512, foot - top)
  g.restore()
}

/** The road runs along the top of the same stone. */
const columns = (f: Field): void => {
  const { g, w, top, foot } = f
  const u = f.m(1) / 100
  const step = 0.34
  const reach = w / 2 / f.m(1) + 1
  const [from, to] = [Math.floor((f.at - reach) / step), Math.ceil((f.at + reach) / step)]
  const edge = (i: number): number => f.x((i + (hash(i * 3.7) - 0.5) * 0.8) * step, 1)
  const lean = (i: number): number => (hash(i * 5.3) - 0.5) * 9 * u
  // Some have sunk, and show the plate they end in. The others go on up, for there the road may be higher than here.
  const sunk = (i: number): number => (i % 3 && hash(i * 2.93 + 0.4) < 0.42 ? (5 + hash(i * 4.1) * 13) * u : 0)
  const head = (i: number): number => top + (sunk(i) || -110 * u)
  g.fillStyle = q('#1b1824')
  g.fillRect(0, top - 110 * u, w, foot - top + 110 * u)
  const side = (i: number, a: number, b: number): void => {
    const [l, r, y] = [edge(i), edge(i + 1), head(i)]
    const at = (t: number): number => l + (r - l) * t
    g.moveTo(at(a) + 0.8, y)
    g.lineTo(at(b) - 1.2 * u, y)
    g.lineTo(at(b) - 1.2 * u + lean(i), foot)
    g.lineTo(at(a) + 0.8 + lean(i), foot)
    g.closePath()
  }
  for (let tone = 0; tone < 3; tone++) {
    g.fillStyle = q(['#4b4354', '#3d3748', '#322d3d'][tone]!)
    g.beginPath()
    for (let i = from; i <= to; i++) if (Math.floor(hash(i * 1.9) * 3) === tone) side(i, 0, 1)
    g.fill()
  }
  // One side of each looks to the sun.
  g.fillStyle = q('#74555f')
  g.beginPath()
  for (let i = from; i <= to; i++) if (hash(i * 6.1) < 0.7) side(i, 0, 0.16 + hash(i * 8.3) * 0.3)
  g.fill()
  g.fillStyle = q('#c08070')
  g.beginPath()
  for (let i = from; i <= to; i++) if (sunk(i)) {
    const [l, r, y] = [edge(i), edge(i + 1), top + sunk(i)]
    g.moveTo(l, y)
    g.lineTo(l + (r - l) * 0.3, y - 3.4 * u)
    g.lineTo(l + (r - l) * 0.74, y - 3 * u)
    g.lineTo(r - u, y)
  }
  g.fill()
  g.strokeStyle = KEY
  g.lineWidth = 1.5 * u + 0.4
  g.beginPath()
  for (let i = from; i <= to; i++) for (let n = 0, y = head(i) + (3 + hash(i * 7) * 8) * u; y < foot; n++, y += (6 + hash(i * 7 + n) * 11) * u) {
    const slip = lean(i) * ((y - head(i)) / (foot - head(i)))
    g.moveTo(edge(i) + slip, y)
    g.lineTo(edge(i) + slip + (edge(i + 1) - edge(i)) * 0.4, y + 1.6 * u)
    g.lineTo(edge(i + 1) + slip - 1.6 * u, y + (hash(i + n * 5) - 0.5) * 3 * u)
  }
  g.stroke()
}

export const cape: Land = {
  light: {
    sky: SKY,
    haze: HAZE,
    sun: { x: 0.5, y: 1, r: SUN, colour: q('#ff7536'), glow: GLOW, climbs: CLIMB },
    moon: { x: 0.84, y: 0.225, r: 23, lit: 0.12 },
    tint: TINT, coat: '#fff0e0', dark: 0.14,
  },
  cuts: {
    headland, lamp, far, plates, shelf, village,
    selfie: crowd(false), gaze: crowd(true), brush1: raft(-1, false), brush2: raft(1, false), bark: raft(1, true),
    row1: rower(-1), row2: rower(1), late1: latecomer(0), late2: latecomer(1),
    rack, turn: turner(false), wave: turner(true), taste: taster(false), mask: taster(true), signboard, hen1: hen(false), hen2: hen(true), creeper, pandan,
    kiss: wedding(false), flash: wedding(true), nap: angler, alarm1: alarm(-1), alarm2: alarm(1), hunt: hunters(false), point: hunters(true),
    crabs1: crabs(false), crabs2: crabs(true), treasure, brink, heap,
  },
  plain: { wash: [[0, WATER], [1, q('#c97e74')]], marks: 'lens', ink: q('#dd9478'), shine: q('#ffe4ac'), glitter: 0.95 },
  bank: { deep: 30, wash: [[0, q('#3d3748')], [1, q('#2b2837')]], marks: 'none', ink: KEY, paint: columns },
  near: { wash: [[0, q('#3b3747')], [1, q('#2b2837')]], marks: 'none', ink: KEY, level: true, paint: basalt },
  lay({ put, live }) {
    live(25, 0, star, { across: 0.395 })
    live(25, 0.0001, sun)
    live(25, 0.008, clouds)
    put('far', 25, 0.012, { dx: -5.6 })
    put('village', 25, 0.045, { dx: -5.1, moves: 'float', pace: 0.4 })
    const hill = { across: 0.143, dx: 1.785 }
    live(HILL, 0.0198, reflection, hill)
    put('headland', HILL, 0.02, { ...hill, when: [-99, 4.1] })
    put('lamp', HILL, 0.0201, { ...hill, dx: hill.dx - 0.8, up: 3.1, when: [-99, -4] })
    live(HILL, 0.0202, beam, { ...hill, dx: hill.dx - 0.8, up: 3.1 })
    live(HILL, 0.0203, glare, { ...hill, when: [-3, 4.1] })
    live(HILL, 0.0204, daBia, { across: 0.316, dx: 0.21, when: [0.3, 99] })
    put('brush1', 9.5, 0.3, { turns: ['brush2'], every: 0.22, when: [-99, -3.4], moves: 'float', pace: 0.6 })
    put('bark', 9.5, 0.3, { when: [-3.4, 99], moves: 'float', pace: 0.6 })
    put('row1', 27, 0.24, { turns: ['row2'], every: 0.8, moves: 'float', size: 0.82 })
    put('late1', 46.5, 0.26, { dx: 1.1, turns: ['late2'], every: 0.4, moves: 'float' })
    put('selfie', 17.5, 0.66, { when: [-99, -3] })
    put('gaze', 17.5, 0.66, { when: [-3, 99] })
    live(17.5, 0.661, surf(-166, 168, 5, () => 4))
    for (const at of [-1.8, 51.9]) put('pandan', at, 0.98, { moves: 'sway' })
    for (const at of [21.6, 25.3, 27.9, 30.5]) put('rack', at, 0.97)
    put('turn', 23.45, 0.975, { when: [-99, -1.6] })
    put('wave', 23.45, 0.975, { when: [-1.6, 99] })
    put('taste', 28.9, 0.985, { when: [-99, -1.8] })
    put('mask', 28.9, 0.985, { when: [-1.8, 99] })
    put('hen1', 26.3, 0.99, { turns: ['hen2'], every: 0.55 })
    put('signboard', 33.1, 0.97)
    for (const [i, at] of [2.6, 6.1, 10.8, 15.2, 18.9, 35.6, 39.4, 43.8].entries()) put('creeper', at, 0.992, { flip: i % 2 === 1 })
    // On the stone below, the working day has begun as well.
    for (const [i, [at, depth]] of [FIRM.shells1, FIRM.shells2, FIRM.shells3, FIRM.shells4, FIRM.shells5].entries()) put('treasure', at, depth, { flip: i % 2 === 1 })
    const poses = (before: string, after: string, [at, depth]: readonly [number, number, number], turn: number): void => {
      put(before, at, depth, { when: [-99, turn] })
      put(after, at, depth, { when: [turn, 99] })
    }
    poses('kiss', 'flash', FIRM.wedding, -1.3)
    put('nap', FIRM.angler[0], FIRM.angler[1])
    put('alarm1', FIRM.alarm[0], FIRM.alarm[1], { turns: ['alarm2'], every: 0.13 })
    poses('hunt', 'point', FIRM.hunters, -1.2)
    poses('crabs1', 'crabs2', FIRM.crabs, -1.4)
    poses('crabs1', 'crabs2', FIRM.crabs2, -0.8)
    for (const [i, at] of [1.4, 5.8, 12.2, 17.6, 21.8, 26.9, 31.1, 34.7, 47.6].entries()) put('heap', at, 1.3, { flip: i % 3 > 0, size: 1 - (i % 4) * 0.08 })
    for (const at of [11.7, 31.2, 44.2]) put('brink', at, 2, { foot: true })
    put('plates', 38, 0.62)
    live(38, 0.621, surf(-388, 392, 3, PLATES))
    put('shelf', 30.5, 0.77)
    live(30.5, 0.771, surf(-146, 146, 8, SHELF))
  },
}

export { cape as land }
