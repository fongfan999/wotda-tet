import { C, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { WEAR } from '../art/hooded.ts'
import { leafy } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Land, Live, Look } from './land.ts'

/**
 * Đèo Ngang. Two hundred years ago a woman came over this pass on her way south, stopped at the gate, and was homesick. She wrote eight
 * lines about it, and every child in the country knows them. So here nobody says anything. There is grass, a gate, and a great deal of sky.
 */

const HAZE = '#f3efd0'
const SAGE = '#9db49f'
/** The thin yellow line down the left side of all things. It is the only gold in the picture. */
const EDGE = '#ffe28e'
const STONE = { face: '#a8a18d', dark: '#857f6f', lit: '#f1e4b4', lichen: '#8f9c7a', rust: '#a07c5c' }

const flat = (p: Print, colour: string, shape: Path): Print => (shape.length ? p.wash([[0, colour], [1, colour]], shape, undefined, undefined, 0) : p)

/** Many small shapes as one, so that a hillside of grass costs no more than a leaf. */
const many = (shapes: readonly Path[]): Pt[] => {
  const out: Pt[] = []
  for (const s of shapes) out.push(...s, s[0]!)
  for (let i = shapes.length; i--;) out.push(shapes[i]![0]!)
  return out
}

/** One blade: thin, and bent to the right like all the others. The wind comes from the south today and wants you home. */
const blade = (x: number, y: number, h: number, lean: number, w: number): Pt[] =>
  [[x - w, y], [x - w * 0.7 + lean * 0.16, y - h * 0.45], [x - w * 0.2 + lean * 0.5, y - h * 0.82], [x + lean, y - h], [x + w * 0.5 + lean * 0.56, y - h * 0.74],
    [x + w * 0.8 + lean * 0.24, y - h * 0.42], [x + w, y]]

/** The head of a stalk of silver grass, streaming to the right from (x, y). `part` is all of it, its lit back, or the hair underneath. */
function plume(x: number, y: number, s: number, droop: number, part: 'all' | 'back' | 'hair'): Pt[] {
  const at = ([a, b]: Pt): Pt => [x + a * s, y + (b + droop * (a / 62) ** 2 * 26) * s]
  const spine = curve([[0, 2], [5, -13], [15, -27], [30, -36], [47, -39], [66, -37]], false, 3)
  if (part === 'back') return [...spine, ...curve([[48, -35.4], [31, -32], [17, -23.4], [8, -11], [2, 2]], false, 3)].map(at)
  const strands: Pt[] = [[58, -30], [55, -33], [49, -23], [45, -28], [38, -15], [35, -21], [27, -8], [24, -15], [16, -1], [14, -8], [7, 6]]
  return (part === 'all' ? [...spine, ...strands] : [[66, -37] as Pt, ...strands, [3, 0] as Pt, [12, -14] as Pt, [27, -26] as Pt, [45, -31] as Pt]).map(at)
}

/** Somewhere to stand for a stalk: its foot, how high, how far it bends, the size of its head. */
interface Stalk { x: number; high: number; lean: number; s: number; droop: number }

/** A clump of it, `w` wide and up to `h` high. */
function clump(p: Print, w: number, h: number, stalks: number, seed: number, big = 1): void {
  const r = rng(seed)
  const leaves = (n: number, high: number, wide: number, colour: string, foot = 5): void => {
    flat(p, colour, many(Array.from({ length: Math.round(n) }, () => {
      const x = (r() + r() - 1) * w * 0.5
      const tall = high * (0.45 + r() * 0.55) * (1 - Math.abs(x / w) * 0.7)
      return blade(x, foot, tall, tall * (0.35 + r() * 0.6), wide * (0.6 + r() * 0.6))
    })))
  }
  const heads: Stalk[] = Array.from({ length: stalks }, (_, i) => {
    const x = ((i + 0.5) / stalks - 0.55) * w * 0.66 + (r() - 0.5) * 12
    const high = h * (0.5 + 0.28 * r()) * (1 - Math.abs(x / w) * 0.5)
    return { x, high, lean: high * (0.14 + r() * 0.12), s: (0.62 + r() * 0.34) * big, droop: 0.2 + r() * 0.9 }
  }).sort((a, b) => b.high - a.high)
  const stem = (q: Stalk): Pt[] => [[q.x - 1.3, 4], [q.x + q.lean * 0.3 - 1.1, -q.high * 0.55], [q.x + q.lean - 0.7, -q.high - 2], [q.x + q.lean + 1.1, -q.high - 2],
    [q.x + q.lean * 0.3 + 1.1, -q.high * 0.55], [q.x + 1.5, 4]]
  const back = heads.filter((_, i) => i % 3 === 0)
  leaves(w / 5, h * 0.58, 2.7, '#8fa389')
  flat(p, '#b5ae84', many(heads.map(stem)))
  flat(p, '#dbd6b8', many(back.map((q) => plume(q.x + q.lean, -q.high, q.s, q.droop, 'all'))))
  leaves(w / 5, h * 0.52, 2.4, '#bdb682')
  const front = heads.filter((_, i) => i % 3)
  flat(p, '#f6f0dc', many(front.map((q) => plume(q.x + q.lean, -q.high, q.s, q.droop, 'all'))))
  flat(p, '#d3cda9', many(front.map((q) => plume(q.x + q.lean, -q.high, q.s, q.droop, 'hair'))))
  flat(p, EDGE, many(heads.map((q) => plume(q.x + q.lean, -q.high, q.s, q.droop, 'back'))))
  leaves(w / 6, h * 0.42, 2.2, '#ddd29a')
  leaves(w / 14, h * 0.44, 1.5, '#fbeeb6')
  leaves(w / 7, h * 0.26, 2.4, '#a3ac84', 7)
}

/** The long hill, with the gate at x = 0: it comes up from the left, and on the right it goes down to the sea in three steps. */
const RIDGE = curve([
  [-1010, -20], [-900, -44], [-800, -50], [-700, -46], [-600, -58], [-500, -78], [-410, -88], [-330, -104], [-250, -130], [-180, -154], [-120, -171], [-70, -182], [0, -186],
  [52, -183], [90, -169], [116, -138], [148, -121], [190, -113], [220, -92], [248, -68], [298, -60], [342, -53], [372, -32], [412, -17], [480, -9], [600, 20],
], false, 5)
const ridgeAt = (x: number): number => {
  const i = Math.max(1, RIDGE.findIndex((q) => q[0] >= x))
  const [[x0, y0], [x1, y1]] = [RIDGE[i - 1]!, RIDGE[i]!]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}

function crest(p: Print): void {
  const r = rng(8)
  p.wash([[0, '#ddd6a4'], [0.35, '#d9d8b0'], [0.72, '#e6e6c8'], [1, HAZE + '00']], [...RIDGE, [600, 60], [-1010, 60]], [0, -186], [0, 24])
  p.inside([...RIDGE, [600, 60], [-1010, 60]], () => {
    // The side away from the sun, cut along a crooked edge.
    p.wash([[0, '#86a79c'], [0.5, '#a5c0b0'], [1, '#dfe6cd00']], [...curve([[30, -200], [44, -172], [22, -140], [52, -112], [30, -80], [74, -48], [60, -14], [100, 40]], false, 5),
      [640, 60], [640, -200]], [0, -186], [0, 22])
    for (const [x, y, w, h] of [[-560, -64, 110, 60], [-300, -110, 100, 90], [-190, -146, 76, 100], [-84, -178, 60, 120]] as const)
      p.wash([[0, '#a9bfa6'], [1, '#d5dcc000']], curve([[x, y], [x + w * 0.34, y + h * 0.3], [x + w * 0.2, y + h * 0.6], [x + w * 0.62, y + h], [x + w * 1.2, y + h],
        [x + w * 0.66, y + h * 0.55], [x + w * 0.62, y + h * 0.2]], true, 5), [0, y], [0, y + h])
    // Grass, combed by the wind.
    const strokes = (n: number, colour: string, lo: number, hi: number, s: number): void => {
      flat(p, colour, many(Array.from({ length: n }, () => {
        const x = lo + r() * (hi - lo)
        const y = ridgeAt(x) * (1 - r() ** 1.3 * 0.58) + 5
        return blade(x, y, (5 + r() * 6) * s, (9 + r() * 7) * s, 0.9 * s)
      })))
    }
    strokes(200, '#b9bf93', -980, 40, 1)
    strokes(190, '#f4eab8', -980, 30, 1)
    strokes(60, '#7f9f95', 46, 260, 1)
    strokes(50, '#bfd2c0', 50, 260, 1)
    // Rough steps, hundreds of them, all the way down to the river.
    const way: Pt[] = [[16, -146], [58, -139], [40, -119], [82, -103], [62, -83], [104, -66], [88, -46], [128, -29], [118, -14], [150, 2]]
    for (let i = 1; i < way.length; i++) {
      const [[x0, y0], [x1, y1]] = [way[i - 1]!, way[i]!]
      const w = 2.6 - i * 0.14
      p.faint(0.9 - i * 0.05, () => flat(p, '#dfe6cb', [[x0, y0 - w], [x1, y1 - w], [x1, y1 + w * 0.6], [x0, y0 + w * 0.6]]))
      flat(p, '#8fae9f', many(Array.from({ length: 7 }, (_, k): Path => {
        const [x, y] = [x0 + ((x1 - x0) * (k + 0.5)) / 7, y0 + ((y1 - y0) * (k + 0.5)) / 7]
        return [[x - 0.5, y - w], [x + 0.5, y - w], [x + 0.5, y + w * 0.6], [x - 0.5, y + w * 0.6]]
      })))
    }
  })
  // Along the top it stands against the sky.
  const tops = Array.from({ length: 150 }, (_, i): [number, number] => [-1000 + i * 9.6 + (r() - 0.5) * 7, 0.13 + r() * 0.13]).filter(([x]) => x < 440)
  flat(p, '#c2bd8c', many(tops.map(([x, s]) => blade(x, ridgeAt(x) + 3, 48 * s, 15 * s, 5 * s))))
  flat(p, '#f3ecca', many(tops.map(([x, s]) => plume(x + 15 * s, ridgeAt(x) + 5 - 48 * s, s, 0.3, 'all'))))
  flat(p, EDGE, many(tops.map(([x, s]) => plume(x + 15 * s, ridgeAt(x) + 5 - 48 * s, s, 0.3, 'back'))))
}

/** The gate of 1833: a block of rough stone nearly as deep as it is wide, one arch, three steps of brick on top. There is nothing in it but sky. */
function gate(p: Print): void {
  const r = rng(3)
  // What is left of the wall that ran along the whole ridge. Grass has the rest.
  for (const [x0, x1, high, end] of [[-96, -60, 21, 12], [-150, -112, 9, 14], [-212, -178, 12, 5], [58, 92, 17, 9], [112, 134, 9, 5]] as const) {
    const at = (q: number, up: number): Pt => { const x = x0 + (x1 - x0) * q; return [x, ridgeAt(x) + 186 - up] }
    const top: Pt[] = [at(0, high * 0.72), at(0.1, high), at(0.3, high * 0.96), at(0.36, high * 0.7), at(0.56, high * 0.74), at(0.62, (high + end) / 2), at(0.84, end),
      at(1, end * 0.6)]
    p.block(x0 < 0 ? '#b9b197' : '#8f8976', [...top, at(1, -7), at(0, -7)], 0.4)
    p.line(top, 1.5, x0 < 0 ? EDGE : '#d9d0aa')
    for (let i = 0; i < 5; i++) { const [x, y] = at(0.12 + i * 0.19, 2 + (i % 2) * 5); p.line([[x - 3, y], [x + 3, y]], 0.9, '#6f6a5a') }
  }
  // The side that looks at the sun, and the front.
  p.block(STONE.lit, [[-62, 3], [-60, -96], [-40, -100], [-40, 5]], 0.4)
  p.block(STONE.face, [[-41, 5], [-41, -100], [59, -100], [61, 6]], 0.5)
  p.inside([[-41, 6], [-41, -100], [59, -100], [61, 6]], () => {
    p.block(STONE.dark, [...curve([[44, -104], [36, -84], [48, -62], [42, -40], [52, -18], [47, 10]], false, 5), [70, 10], [70, -104]], 0.4)
    for (const [x, y, w, h, c] of [[-28, -86, 26, 9, STONE.lichen], [20, -94, 30, 7, STONE.lichen], [-33, -22, 15, 20, STONE.lichen], [50, -30, 18, 26, '#74806a'],
      [-24, -58, 12, 8, STONE.rust], [44, -74, 14, 9, STONE.rust], [-34, -44, 9, 12, '#b9b096']] as const)
      p.faint(0.75, () => p.block(c, leafy(x, y, w * 0.6, h * 0.62, 6), 0.3))
    // Rough courses, no two stones alike.
    for (let y = -92; y < 4; y += 9 + r() * 3) for (let x = -41 + r() * 12; x < 60; x += 12 + r() * 14)
      if (r() < 0.62) p.line([[x, y + (r() - 0.5) * 2], [x + 5 + r() * 8, y + (r() - 0.5) * 2]], 1, '#6f6a5a')
    for (let i = 0; i < 26; i++) { const [x, y] = [-38 + r() * 94, -94 + r() * 92]; p.line([[x, y], [x + (r() - 0.5) * 2, y + 5 + r() * 3]], 0.9, '#6f6a5a') }
  })
  // The arch: a ring of brick, the inside of the vault with the sun on it, and the sky.
  const arch = (cx: number, half: number, up: number, foot: number): Pt[] => [[cx - half, foot], ...oval(cx, -up, half, half * 1.02, Math.PI, Math.PI * 2), [cx + half, foot]]
  p.block('#ae9077', [...arch(9, 34, 42, 6)], 0.4)
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (1 + i / 14)
    p.line([[9 + Math.cos(a) * 27.5, -42 + Math.sin(a) * 28], [9 + Math.cos(a) * 34, -42 + Math.sin(a) * 34.5]], 1, '#7d5c44')
  }
  flat(p, '#f0d68c', arch(9, 27, 42, 8))
  flat(p, '#c9ab6c', [[31, 8], [31, -40], [27, -54], [34, -46], [36, -40], [36, 8]])
  p.inside(arch(9, 27, 42, 8), () => p.wash([[0, '#dfe6c8'], [1, '#fff3c4']], arch(1, 25, 41, 8), undefined, undefined, 0))
  // Three steps of brick.
  const course = (x0: number, x1: number, y: number, h: number): void => {
    p.block(STONE.lit, [[x0 - 14, y + 1], [x0 - 13, y - h], [x0, y - h - 1], [x0, y + 1]], 0.3)
    p.block('#a4917a', [[x0, y + 1], [x0, y - h - 1], [x1, y - h], [x1 + 0.6, y + 1]], 0.45)
    p.block('#7e7060', [[x1 - (x1 - x0) * 0.2, y + 1], [x1 - (x1 - x0) * 0.24, y - h], [x1, y - h], [x1 + 0.6, y + 1]], 0.4)
    p.line([[x0 - 13, y - h], [x0, y - h - 1], [x1, y - h]], 1.8, EDGE)
    for (let x = x0 + 6; x < x1 - 3; x += 9 + r() * 5) p.line([[x, y - h * 0.8], [x, y - h * 0.2]], 0.9, '#6b5c4b')
  }
  course(-46, 64, -98, 7)
  course(-26, 45, -106, 12)
  course(-6, 25, -119, 13)
  p.line([[-41, -98], [-41, 3]], 1.6, EDGE)
  // Grass on the ledges, and a young tree that nobody planted.
  const tufts = [[-52, -104, 0.16], [-36, -106, 0.13], [50, -106, 0.17], [58, -105, 0.12], [34, -119, 0.13], [-14, -119, 0.12], [20, -133, 0.12]] as const
  flat(p, '#8f9a72', many(tufts.flatMap(([x, y, s]) => [blade(x, y + 1, 62 * s, 20 * s, 7 * s), blade(x + 3, y + 1, 48 * s, 28 * s, 6 * s),
    blade(x - 3, y + 1, 44 * s, 10 * s, 6 * s)])))
  flat(p, '#f6eecb', many(tufts.map(([x, y, s]) => plume(x + 20 * s, y + 1 - 62 * s, s, 0.3, 'all'))))
  // A few steps come down out of the arch and are lost in the grass.
  for (const [i, [x, w]] of ([[7, 25], [8, 26], [8, 24], [12, 25], [15, 21], [20, 18]] as const).entries()) {
    const y = 5 + i * 5.4
    p.block(i % 2 ? '#cfc7aa' : '#c5bc9d', [[x - w, y + 4.6], [x - w + 2, y + 0.6], [x - w * 0.3, y], [x + w * 0.4, y + 0.5], [x + w, y - 0.3], [x + w + 1.5, y + 4.4]], 0.3)
    p.block('#8c8874', [[x - w, y + 4.4], [x - w * 0.2, y + 4], [x + w + 1.5, y + 4.2], [x + w, y + 6], [x - w + 2, y + 6.2]], 0.3)
  }
  const sides = [[-20, 8, 0.24], [-24, 17, 0.27], [-18, 27, 0.25], [-12, 36, 0.27], [2, 40, 0.24], [36, 14, 0.24], [38, 24, 0.27], [40, 33, 0.24], [30, 40, 0.26]] as const
  flat(p, '#b4b588', many(sides.flatMap(([x, y, s]) => [blade(x - 3, y, 46 * s, 20 * s, 6 * s), blade(x, y, 56 * s, 26 * s, 6 * s), blade(x + 4, y, 40 * s, 28 * s, 6 * s)])))
  const foot = Array.from({ length: 40 }, (_, i): [number, number, number] => {
    const x = -250 + i * 11.4 + (r() - 0.5) * 8
    return [x, ridgeAt(x) + 192 + r() * 5, 0.16 + r() * 0.13]
  }).filter(([x]) => (x < -24 || x > 44) && x < 200)
  flat(p, '#a9ac80', many(foot.flatMap(([x, y, s]) => [blade(x, y, 52 * s, 18 * s, 6 * s), blade(x + 4, y, 40 * s, 24 * s, 6 * s)])))
  flat(p, '#f3ecca', many(foot.map(([x, y, s]) => plume(x + 18 * s, y - 52 * s, s, 0.3, 'all'))))
  flat(p, EDGE, many(foot.map(([x, y, s]) => plume(x + 18 * s, y - 52 * s, s, 0.3, 'back'))))
}

/** Far below, a river that has nearly got to the sea: six roofs, two boats, one kitchen where somebody is cooking already. */
function mouth(p: Print): void {
  // Strips of field, one behind the other, that thin out into the haze.
  const strip = (colour: string, x: number, y: number, w: number, h: number): Print => {
    const edge: Path = [[x - w / 2, y], [x - w * 0.2, y - h * 0.5], [x + w * 0.16, y - h * 0.42], [x + w / 2, y + h * 0.1], [x + w * 0.2, y + h * 0.5], [x - w * 0.24, y + h * 0.36]]
    return flat(p, colour, curve(edge, true, 5))
  }
  strip('#d9dfbd', -50, 9, 330, 9)
  strip('#ccd6b3', 60, 20, 380, 18)
  strip('#bccaa3', 0, 28, 290, 17)
  strip('#ccd6b3', -70, 40, 260, 8)
  strip('#afc09a', 30, 35, 190, 9)
  strip('#ccd6b3', 90, 47, 200, 6)
  p.wash([[0, '#f6f9ec00'], [0.14, '#f6f9ec'], [0.86, '#fbfcee'], [1, '#fffde900']],
    curve([[-230, 9], [-120, 13], [-40, 21], [30, 19], [92, 12], [160, 6], [236, 2], [236, 9], [160, 14], [104, 20], [34, 25], [-44, 26], [-124, 18], [-230, 12]], true, 5),
    [-230, 0], [236, 0], 0)
  flat(p, '#d9e8dc', curve([[-100, 17], [-40, 22.6], [30, 21], [90, 15], [90, 17], [30, 23.6], [-44, 24.6]], true, 5))
  const r = rng(6)
  for (const [x, y, s] of [[-64, 21, 8], [-44, 24, 6], [6, 28, 7], [40, 27, 9], [70, 25, 6], [-24, 30, 6], [54, 32, 5], [-84, 26, 5]] as const) {
    flat(p, '#7f9f86', leafy(x, y - s * 0.7, s, s * 0.8, 6))
    flat(p, '#b9c78e', leafy(x - s * 0.24, y - s * 0.95, s * 0.6, s * 0.44, 5))
  }
  for (const [x, y, w] of [[-50, 29, 13], [-31, 33, 15], [-12, 31, 12], [14, 36, 16], [33, 34, 12], [60, 35, 14]] as const) {
    flat(p, '#f8efd3', rect(x - w * 0.42, y - 5.5, w * 0.84, 5.5, 0))
    flat(p, '#7b6a58', rect(x - 1 + r() * 2, y - 3.6, 1.7, 3.6, 0))
    flat(p, '#b06f55', [[x - w * 0.56, y - 5], [x - w * 0.38, y - 10], [x + w * 0.4, y - 10], [x + w * 0.56, y - 5]])
    flat(p, '#d59c74', [[x - w * 0.56, y - 5], [x - w * 0.38, y - 10], [x - w * 0.02, y - 10], [x - w * 0.1, y - 5]])
  }
  for (const [x, y] of [[104, 17], [146, 11]] as const) flat(p, '#64796f', curve([[x - 6, y - 1.6], [x, y], [x + 6, y - 1.8], [x + 3, y + 1.2], [x - 3, y + 1.2]], true, 3))
}

/** Two people carrying firewood down, bent over, no larger than commas. They were in the poem already. */
function carriers({ g, time }: Live): void {
  for (const [i, late] of [0, 11].entries()) {
    const q = Math.min(1, ((time * 0.8 + 34 - late) % 90) / 60)
    const [x, y] = [92 + q * 62, -74 + q * 76]
    const step = Math.sin(time * 3.2 + i * 2)
    g.save()
    g.translate(x, y)
    g.scale(0.8, 0.8)
    g.lineCap = 'round'
    g.strokeStyle = '#3f5650'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(-1, -6)
    g.lineTo(-1 + step * 2, 0)
    g.moveTo(-1, -6)
    g.lineTo(-1 - step * 2, 0)
    g.moveTo(4, -7)
    g.lineTo(6.4, 0)
    g.stroke()
    // Bent double, the wood along the back, and the hat out in front.
    g.lineWidth = 4.4
    g.strokeStyle = i ? '#7d5a66' : '#3f5f66'
    g.beginPath()
    g.moveTo(-1, -6.4)
    g.quadraticCurveTo(1, -9.6, 4.6, -9.4)
    g.stroke()
    g.strokeStyle = '#8f6c40'
    g.lineWidth = 1.5
    g.beginPath()
    for (const [a, b, c, d] of [[-8.4, -8, 6, -14.6], [-8, -9.8, 5.4, -16], [-7.4, -11.4, 4, -16.6], [-7, -6.8, 4.4, -12.4]] as const) { g.moveTo(a, b); g.lineTo(c, d) }
    g.stroke()
    g.fillStyle = '#f7ecc0'
    g.beginPath()
    g.moveTo(4, -9)
    g.lineTo(8.4, -13)
    g.lineTo(11, -7.4)
    g.fill()
    g.restore()
  }
}

/** Smoke or steam: it goes straight up as long as it can, then it meets the wind. */
function wisp({ g, time }: Live, x: number, y: number, high: number, wide: number, lean: number, strong: number): void {
  const soft = g.createLinearGradient(0, y, 0, y - high)
  for (const [q, a] of [[0, strong], [0.5, strong * 0.7], [1, 0]] as const) soft.addColorStop(q, `rgba(255,253,240,${a})`)
  g.fillStyle = soft
  const at = (q: number): Pt => [x + Math.sin(q * 7 - time * 0.6 + x) * high * 0.02 * q + lean * q ** 4, y - high * q]
  g.beginPath()
  for (let i = 0; i <= 20; i++) { const [u, v] = at(i / 20); g.lineTo(u - wide * (0.25 + i / 26), v) }
  for (let i = 20; i >= 0; i--) { const [u, v] = at(i / 20); g.lineTo(u + wide * (0.25 + i / 26), v) }
  g.fill()
}

/** A shoulder of grass on this side of the valley, `w` wide and `h` high, that ends in nothing but light. */
const brae = (w: number, h: number, seed: number, line: Path): Cut => ({
  w: w + 60, h: h + 26, under: 60,
  draw(p) {
    const r = rng(seed)
    const top = curve(line.map(([x, y]): Pt => [x * w, -y * h]), false, 6)
    const yAt = (x: number): number => {
      const i = Math.max(1, top.findIndex((q) => q[0] >= x))
      const [[x0, y0], [x1, y1]] = [top[i - 1]!, top[i]!]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
    }
    const body: Path = [...top, [w / 2, 58], [-w / 2, 58]]
    p.wash([[0, '#dcd398'], [0.4, '#dcd9ac'], [1, '#e2e0ba00']], body, [0, -h], [0, 50])
    p.inside(body, () => {
      for (const [x, k] of [[-0.24, 1], [0.12, 0.8], [0.34, 0.7]] as const) {
        const y = yAt(x * w)
        p.wash([[0, '#a3b796'], [1, '#c9d2ae00']], curve([[x * w, y], [x * w + 40 * k, y + 22], [x * w + 22 * k, y + 44], [x * w + 80 * k, y + 80], [x * w + 180 * k, y + 80],
          [x * w + 120 * k, y + 40], [x * w + 96 * k, y + 14]], true, 5), [0, y], [0, y + 64])
      }
    })
    const some = Array.from({ length: Math.round(w / 9) }, (): [number, number, number] => {
      const x = (r() - 0.5) * w * 0.96
      return [x, yAt(x) + 3 + r() ** 2 * 26, 0.2 + r() * 0.16]
    }).sort((a, b) => a[1] - b[1])
    flat(p, '#aab58c', many(some.flatMap(([x, y, s]) => [blade(x - 4, y, 40 * s, 20 * s, 5 * s), blade(x, y, 58 * s, 18 * s, 4 * s), blade(x + 5, y, 44 * s, 30 * s, 5 * s)])))
    flat(p, '#f7f1da', many(some.map(([x, y, s]) => plume(x + 18 * s, y - 56 * s, s, 0.4, 'all'))))
    flat(p, EDGE, many(some.map(([x, y, s]) => plume(x + 18 * s, y - 56 * s, s, 0.4, 'back'))))
  },
})

/** She has got off, for once. Not a hand's breadth of her can be seen, and the end of her scarf leans the same way as the grass. */
function her(p: Print): void {
  const blue = '#4f67a6'
  // The scooter waits behind her: a tail, a shield, one mirror.
  flat(p, C.dark, oval(-46, -18, 18)).line([[-66, -96], [-74, -118]], 3, '#5f7f74')
  flat(p, '#5f7f74', oval(-76, -121, 7, 6))
  flat(p, WEAR.scooter, curve([[-150, -46], [-140, -64], [-100, -66], [-92, -34], [-78, -34], [-72, -92], [-56, -100], [-44, -60], [-30, -40], [-60, -14], [-130, -14]], true, 4))
  flat(p, WEAR.skirt, [[-24, 0], [-22, -62], [24, -62], [34, 0]])
  flat(p, blue, curve([[-26, -52], [-28, -96], [-18, -122], [4, -126], [20, -112], [27, -82], [46, -56], [26, -58]], true, 4))
  flat(p, '#3a4d88', curve([[8, -124], [20, -112], [27, -82], [46, -56], [26, -58], [16, -84]], true, 4))
  flat(p, WEAR.peach, oval(-14, -88, 6)).fill(WEAR.peach, oval(2, -68, 5.4), 0).fill(WEAR.peach, oval(0, -106, 4.6), 0)
  // Hood, helmet, glasses, mask.
  flat(p, blue, curve([[-24, -134], [-12, -166], [16, -168], [28, -150], [22, -120], [24, -104], [-20, -106]], true, 4))
  flat(p, WEAR.peach, curve([[4, -118], [24, -115], [44, -123], [64, -116], [88, -124], [84, -114], [64, -106], [44, -113], [24, -104], [0, -108]], true, 4))
  flat(p, WEAR.cream, [[8, -140], [30, -139], [26, -122], [10, -118]])
  flat(p, C.black, [[2, -152], [31, -150], [30, -139], [8, -138]])
  flat(p, WEAR.helmet, curve([[-25, -146], [-19, -170], [4, -179], [25, -168], [38, -152], [12, -156]], true, 4))
  flat(p, EDGE, curve([[-26, -146], [-20, -171], [0, -180], [-13, -167], [-18, -147]], true, 4))
  p.line([[-29, -62], [-30, -96], [-21, -121]], 3, EDGE)
}

/** A boulder with the sun on its shoulder, and what flowers in December in its lee. */
function boulder(p: Print, w: number, h: number, seed: number, flowers: string): void {
  const r = rng(seed)
  const at = ([x, y]: Pt): Pt => [x * w, -y * h]
  const line = ([[-0.52, -0.08], [-0.5, 0.36], [-0.36, 0.62], [-0.2, 0.7], [-0.1, 0.94], [0.1, 1], [0.24, 0.84], [0.3, 0.6], [0.46, 0.5], [0.55, 0.2], [0.53, -0.08]] as const).map(at)
  p.fill('#aea690', line, 0.4)
  p.inside(line, () => {
    p.fill('#f5e8b9', ([[-0.6, 0.3], [-0.38, 0.44], [-0.24, 0.56], [-0.12, 0.76], [0.06, 0.84], [0.12, 1.1], [-0.6, 1.1]] as const).map(at), 0)
    p.fill('#7f7a6a', ([[0.12, 1.1], [0.06, 0.84], [0.14, 0.62], [0.08, 0.4], [0.18, 0.2], [0.14, -0.1], [0.7, -0.1], [0.7, 1.1]] as const).map(at), 0)
    p.fill('#a39c86', ([[0.3, 0.6], [0.46, 0.5], [0.6, 0.44], [0.4, 0.4], [0.24, 0.46]] as const).map(at), 0)
    p.fill('#8f9c7a', leafy(-w * 0.2, -h * 0.24, w * 0.12, h * 0.1, 6), 0)
  })
  p.line(line, 2.1, C.black).lines([([[-0.24, 0.56], [-0.28, 0.34], [-0.22, 0.2]] as const).map(at), ([[0.14, 0.62], [0.08, 0.4], [0.18, 0.2]] as const).map(at)], 1.3)
  for (const [n, high, colour] of [[14, 30, '#8fa389'], [12, 25, '#d3ca92'], [6, 22, '#fbeeb6']] as const)
    flat(p, colour, many(Array.from({ length: n }, () => {
      const [x, tall] = [-w * 0.7 + r() * w * 1.4, high * (0.5 + r() * 0.5)]
      return blade(x, 7, tall, tall * (0.4 + r() * 0.6), 2)
    })))
  for (let i = 0; i < 6; i++) {
    const [x, y] = [-w * 0.5 + i * w * 0.2 + r() * 7, -7 - r() * 13]
    p.line([[x - 3, 6], [x, y]], 1.2, '#6f8662').dot(x, y, 2.9, flowers).dot(x, y, 1.1, C.yellow)
  }
}

/** Where the hill goes over the edge: leaves that hang down in the shade. In short pieces, because the edge goes up and down with the road. */
function fringe(p: Print, seed: number): void {
  const r = rng(seed)
  const hang = (n: number, lo: number, hi: number, w: number): Path => many(Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n - 0.5) * 116 + (r() - 0.5) * 6
    const h = (lo + r() * (hi - lo)) * (1 - (x / 66) ** 4)
    return blade(x, -5, -h, h * (0.3 + r() * 0.45), w)
  }))
  p.wash([[0, '#9bb39a'], [0.55, '#a5c0ae'], [1, '#bcd3c800']], hang(19, 44, 72, 5.6), [0, 8], [0, 68], 0)
  flat(p, '#a9b88f', curve([[-62, -6], [62, -6], [56, 20], [38, 31], [20, 26], [2, 33], [-16, 27], [-36, 32], [-56, 21]], true, 4))
  flat(p, '#a9b88f', hang(20, 34, 48, 4.8))
  flat(p, '#b6b680', curve([[-60, -6], [60, -6], [54, 8], [30, 15], [12, 11], [-8, 17], [-30, 12], [-52, 9]], true, 4))
  flat(p, '#bdb984', hang(21, 14, 27, 4.4))
}

/** And on the edge itself what still has the sun: leaves that go up, think again and hang over, and a few heads above them. */
function verge(p: Print, heads: number, seed: number): void {
  const r = rng(seed)
  const bow = (x: number, reach: number, rise: number, drop: number, w: number): Pt[] => {
    const at = (q: number): Pt => [x + reach * q, 4 - rise * 4 * q * (1 - q) + drop * q * q]
    const side = (way: 1 | -1) => (q: number): Pt => [at(q)[0], at(q)[1] + way * w * (1 - q * q)]
    return [...[0, 0.2, 0.4, 0.6, 0.8].map(side(-1)), at(1), ...[0.8, 0.6, 0.4, 0.2, 0].map(side(1))]
  }
  const leaves = (n: number, far: number, w: number): Path => many(Array.from({ length: n },
    () => bow((r() + r() - 1.2) * 26, (0.4 + r() * 0.6) * far * (r() < 0.24 ? -0.6 : 1), 6 + r() * 10, 6 + r() * 22, w)))
  flat(p, '#8eaa97', leaves(9, 40, 2.4))
  flat(p, '#b9bb86', leaves(9, 36, 2.1))
  const tops = Array.from({ length: heads }, (_, i): [number, number, number] => [(i / heads) * 40 - 22 + r() * 9, -9 - r() * 7, 0.3 + r() * 0.1])
  flat(p, '#b5ae84', many(tops.map(([x, y]) => blade(x - 5, 4, 4 - y, 5, 1.1))))
  flat(p, '#f6f0dc', many(tops.map(([x, y, s]) => plume(x, y, s, 0.7, 'all'))))
  flat(p, EDGE, many(tops.map(([x, y, s]) => plume(x, y, s, 0.7, 'back'))))
  flat(p, '#ded294', leaves(7, 32, 1.7))
  flat(p, '#fbeeb6', leaves(3, 34, 1.2))
}

/** One small island, a long way down, and itself again underneath. */
function isle(p: Print): void {
  const top = curve([[-88, 0], [-76, -5], [-62, -8], [-50, -16], [-36, -21], [-24, -30], [-8, -34], [6, -30], [16, -22], [30, -20], [42, -20], [52, -12], [66, -7], [90, 0]],
    false, 5).map(([x, y], i): Pt => [x, y - Math.abs(Math.sin(i * 1.15)) * 1.7 * Math.min(1, -y / 9)])
  const body: Path = [...top, [84, 2], [-84, 2]]
  p.wash([[0, '#6f958cc0'], [1, '#8fb3a900']], top.map(([x, y]): Pt => [x, 2 - y * 0.8]), [0, 2], [0, 28], 0)
  p.block('#86a591', body, 0.3)
  p.inside(body, () => {
    p.block('#bcc798', curve([[-92, 4], [-88, -12], [-40, -40], [0, -40], [2, -28], [-8, -20], [6, -12], [-4, -4], [8, 6]], true, 5), 0.3)
    p.block('#bcc798', curve([[24, -14], [28, -26], [42, -24], [40, -14], [48, -8], [42, 2], [30, 2]], true, 5), 0.3)
  })
  const lit = top.filter(([x]) => x < 0)
  flat(p, EDGE, [...lit, ...[...lit].reverse().map(([x, y]): Pt => [x + 0.7, y + 1.3])])
  flat(p, '#f3e8bd', curve([[-90, 0.6], [-50, -1.6], [0, -0.8], [40, -1.8], [92, 0.8], [40, 2.6], [-40, 2.8]], true, 4))
  p.lens(-8, 9, 180, 0.9, '#f8faec', 0.8).lens(22, 15, 110, 0.8, '#f8faec', 0.5)
}

// The two at the fire. Their daughter is on duty this year, a long way south.

const VEST = '#a4525c'
/** An army jacket that has been washed for forty years. */
const COAT = { full: '#7f8f6c', lit: '#a3b18a', shade: '#66755b', seam: '#47553f', patch: '#8a744e' }
const JEANS = { near: '#4b5c72', far: '#39475a', lit: '#7f90a3' }
const SLACKS = { near: '#3f3a49', far: '#322e3b', lit: '#7b748a' }
const SLEEVE = '#8fb0a6'
const SCARF = '#47707f'

/** Honeycomb sandals over winter socks. There is no other kind. */
function sandal(p: Print, x: number): void {
  p.shape('#9ba29a', curve([[x - 12, -8], [x + 1, -9], [x + 11, -5], [x + 13, -1], [x - 12, -1]], true, 3), 1.7)
  p.shape('#f1e4b8', curve([[x - 3, -9.6], [x + 6, -8], [x + 9, -1], [x - 4, -1]], true, 3), 1.6).shape('#f1e4b8', rect(x - 14, -2.4, 29, 3.6, 1.6), 1.6)
  for (const [dx, y] of [[0, -6.4], [3.6, -5.4], [1, -3.6], [5, -3]] as const) p.dot(x + dx, y, 0.9, '#8c7a4a')
}

/** The last sun of the day runs down the left side of everything. */
const rim = (p: Print, path: Path, w = 1.7): Print => p.line(curve(path, false, 4), w, EDGE)
const limb = (p: Print, path: Path, w: number, colour: string): Print => p.line(path, w + 3.7, C.black).line(path, w, colour)
const fist = (p: Print, x: number, y: number): Print => p.shape(C.skin, oval(x, y, 5.4, 4.8), 1.7)
/** What they sit on, too low for both of them. */
const low = (p: Print): Print => p.line([[-14, -22], [-17, 0]], 4.6).line([[13, -22], [15, 0]], 4.6).shape(C.brown, rect(-20, -27, 37, 6, 1.5), 2)

/** His face from the side, looking right: a felt beret, white at the temples, a beard he is rather proud of. */
function hisSide(p: Print, open: boolean): void {
  p.shape(C.white, curve([[2, 10], [9, 9], [11, 15], [6, 23], [1, 17]], true, 4), 1.5)
  p.shape(C.skin, curve([[-14, -9], [10, -12], [14, -4], [17, 1], [12.5, 4], [10, 11], [-1, 14.5], [-12, 7]], true), 2)
  p.fill(C.white, curve([[-14, -9], [-15, 1], [-12, 6], [-8, 3], [-7, -6], [-2, -10]], true, 4), 0).shape(C.skin, oval(-5, 1, 3.2, 4.4), 1.3)
  p.fill(C.pink, oval(3.5, 4, 3.4, 2.6), 0)
  if (open) p.dot(9, -4, 1.7).line(curve([[5, -9.4], [9, -11], [13, -8.8]], false, 4), 1.9, C.white)
  else p.line(curve([[5.4, -4.4], [8.6, -2.6], [12, -4]], false, 4), 1.6).line(curve([[5, -8.4], [9, -9], [13, -7]], false, 4), 1.9, C.white)
  p.lines([[[1.6, -3], [-0.6, -4.4]], [[1.4, -0.8], [-1, -0.4]]], 0.9)
  p.line(curve([[6, 7.6], [10, 8], [13, 5.4]], false, 4), 2.6, C.white).line(curve([[7, 10], [9.4, 9.8], [11, 8.4]], false, 3), 1.2)
  p.shape('#7a523c', curve([[-17, -7], [-20, -16], [-9, -24], [8, -23], [18, -14], [15, -9], [0, -12]], true), 2.1).line([[-1, -23], [0, -26.5]], 2.2)
    .line(curve([[-15, -14], [-6, -18], [6, -18]], false, 4), 1.1, '#a67a58')
}

/** And turned round to the road, over his shoulder: there was something. */
function hisTurn(p: Print, says: boolean): void {
  p.shape(C.white, curve([[-10, 10], [-5, 12], [2, 11], [0, 19], [-5, 25], [-9, 19]], true, 4), 1.5)
  p.shape(C.skin, oval(12.4, 0.6, 3, 4.4), 1.4)
  const face = curve([[-11.6, -10], [-13.6, -4], [-13.2, 3], [-10.6, 9], [-4, 14.4], [5, 13], [11, 6], [12.6, -3], [10, -11], [0, -14]], true)
  p.shape(C.skin, face, 2)
  p.inside(face, () => p.fill(C.white, curve([[16, -12], [16, 5], [10.4, 8], [8.6, 2], [9, -6], [6, -12]], true, 4), 0).fill(C.pink, oval(2, 5, 3.6, 2.7), 0).fill(C.pink, oval(-12, 4.6, 2.4, 2.4), 0))
  p.dot(-9.6, -2, 1.6).dot(0, -2, 1.8).line(curve([[-13, -7], [-10, -9.4], [-7.4, -7.8]], false, 3), 2, C.white).line(curve([[-3.2, -7.8], [0.6, -9.8], [4.4, -7.4]], false, 3), 2, C.white)
  p.shape(C.skin, curve([[-6, -1.4], [-9.4, 1.4], [-12, 4], [-9, 5.6], [-5.6, 4.6]], true, 3), 1.3).fill(C.skin, oval(-5.4, 1.6, 2, 3), 0)
  p.line(curve([[-12.6, 9], [-9.6, 6.8], [-6.4, 7.6], [-3, 7], [0.6, 9]], false, 3), 2.6, C.white)
  if (says) p.shape('#8a4b3c', oval(-6, 11, 2.4, 2), 1)
  p.lines([[[5, -3], [7.4, -4.4]], [[5.2, -0.6], [7.6, -0.4]]], 0.9)
  p.shape('#7a523c', curve([[-16, -8], [-17, -15], [-7, -23], [8, -24], [19, -17], [18, -8], [12, -9], [0, -12]], true), 2.1).line([[1, -23.6], [2, -27]], 2.2)
    .line(curve([[-12, -14], [-3, -18.6], [9, -18]], false, 4), 1.1, '#a67a58')
}

/** The jacket from the side, its hem at the origin: a strap on the shoulder with nothing on it any more, one pocket, one row of buttons. */
function jacket(p: Print): void {
  const body = curve([[-15, 2], [-18, -20], [-13, -44], [-3, -57], [12, -59], [23, -51], [26, -34], [22, -16], [16, 3]], true, 5)
  p.shape(COAT.full, body, 2.4)
  p.inside(body, () => {
    p.fill(COAT.lit, curve([[-24, 6], [-24, -42], [-12, -64], [1, -64], [-7, -46], [-3, -34], [-9, -20], [-6, 6]], true, 4), 0)
    p.fill(COAT.shade, curve([[34, 6], [34, -64], [21, -64], [15, -48], [20, -36], [12, -22], [15, -8], [9, 6]], true, 4), 0)
  })
  p.lines([curve([[-17.4, -9], [0, -5.4], [20, -9]], false, 4), curve([[17, -55], [19.4, -38], [15, -18], [13, -7]], false, 4)], 1.2, COAT.seam)
  for (const [x, y] of [[21.6, -42], [19.4, -28], [16.6, -15]] as const) p.dot(x, y, 1.3, COAT.seam)
  p.line([[4.4, -43], [14.6, -43.6], [15, -33], [5.6, -32], [4.4, -43]], 1.2, COAT.seam).line([[4.6, -39.4], [9.8, -37.4], [14.8, -40]], 1.1, COAT.seam)
  rim(p, [[-12.6, -2], [-15.4, -20], [-11, -42], [-3.6, -53]])
}

/** The scarf she knitted, and his head on top of it. */
function neck(p: Print, x: number, y: number, head: () => void, turn: number, back = 0): void {
  const wool = curve([[x - 17 + back, y + 13], [x - 6, y + 8], [x + 8, y + 9], [x + 14, y + 15], [x + 8, y + 23], [x - 8, y + 24], [x - 17 + back, y + 20]], true, 4)
  p.shape('#dcbf82', wool, 2).inside(wool, () => p.lines([-13, -8, -3, 2, 7, 12].map((d): Path => [[x + d, y + 6], [x + d - 3, y + 26]]), 1, '#b1905a'))
  p.at(x, y, head, turn)
}

/** An old sleeve. She has put a patch on it where the elbow used to come through. */
const sleeve = (p: Print, path: Path, turn = 0): Print => limb(p, path, 10, COAT.full)
  .at(...path[1]!, () => p.shape(COAT.patch, rect(-4.4, -4.6, 8.8, 9.2, 2), 0.9, COAT.seam), turn)

type His = 'busy' | 'hears' | 'asks' | 'turns' | 'looks' | 'after'
/** He sits on a stool too low for him and feeds the fire. */
function father(p: Print, pose: His): void {
  low(p)
  if (pose === 'asks' || pose === 'turns' || pose === 'looks') {
    // Half up: one hand on his knee, the other on his back, where it always hurts.
    p.shape(JEANS.far, curve([[-2, -44], [12, -60], [36, -58], [46, -48], [45, -30], [43, -5], [32, -5], [33, -28], [31, -40], [14, -38]], true, 4), 2)
    limb(p, [[30, -86], [47, -76], [45, -58]], 9.4, COAT.shade)
    fist(p, 45, -54)
    p.at(-5, -43, () => jacket(p), 0.48)
    p.shape(JEANS.near, curve([[-17, -36], [-20, -51], [-9, -61], [14, -64], [32, -58], [36, -43], [33, -24], [33, -6], [20, -6], [19, -26], [20, -40], [8, -41], [-5, -33]], true, 4), 2.2)
      .line(curve([[0, -56], [15, -59], [27, -54]], false, 4), 1.2, JEANS.lit)
    sandal(p, 43)
    sandal(p, 31)
    if (pose === 'turns') neck(p, 32, -109, () => hisSide(p, true), -0.26)
    else neck(p, 25, -112, () => hisTurn(p, pose === 'asks'), pose === 'asks' ? -0.1 : -0.02)
    sleeve(p, [[15, -86], [-14, -90], [-13, -63]], 0.3)
    fist(p, -11, -59)
    return
  }
  p.shape(JEANS.far, curve([[-8, -28], [6, -42], [28, -49], [41, -44], [45, -26], [47, -5], [36, -5], [33, -26], [28, -35], [8, -26]], true, 4), 2)
  p.at(-6, -28, () => jacket(p), { busy: 0.22, hears: 0.12, after: 0 }[pose])
  p.shape(JEANS.near, curve([[-19, -25], [-17, -41], [2, -49], [22, -55], [34, -49], [36, -30], [37, -6], [24, -6], [23, -28], [19, -37], [4, -29], [-6, -24]], true, 4), 2.2)
    .line(curve([[2, -44], [16, -49], [27, -50]], false, 4), 1.2, JEANS.lit)
  sandal(p, 46)
  sandal(p, 35)
  if (pose === 'busy') neck(p, 18, -97, () => hisSide(p, false), 0.32)
  else if (pose === 'hears') neck(p, 13, -101, () => hisSide(p, true), -0.1)
  else neck(p, 9, -102, () => hisSide(p, true), -0.14)
  if (pose === 'after') {
    sleeve(p, [[0, -76], [3, -52], [25, -56]], 0.6)
    fist(p, 30, -56)
    return
  }
  // One more log. It has stopped half way.
  const up = pose === 'busy' ? 0 : -3
  limb(p, [[42, -30 + up], [84, -11 + up]], 7, C.brown)
  sleeve(p, [[6, -76], [16, -52], [44, -36 + up]], 0.8)
  p.shape(C.skin, oval(48, -34 + up, 5.4, 5), 1.7).line([[46, -31 + up], [51, -32 + up]], 1.1)
}

/** Wool in checks, cream over blue with a thread of red, wound round a head at (x, y). */
function checked(p: Print, wool: Path, x: number, y: number): void {
  p.shape(SCARF, wool, 2)
  p.inside(wool, () => {
    for (let i = 0; i < 12; i++) {
      const a = 0.26 + (i * Math.PI) / 6
      const to = (r: number): Pt => [x + Math.cos(a) * r, y + Math.sin(a) * r]
      p.line([to(6), to(32)], i % 2 ? 1 : 2.3, i % 2 ? '#d2786a' : C.paper)
    }
    p.line(oval(x, y, 15.4, 17.4), 1.7, C.paper, true)
  })
  p.line(wool, 2, C.black, true)
}

/** Her scarf leaves only the middle of her face to the wind. She looks right. */
function herSide(p: Print, look: 'down' | 'open' | 'far'): void {
  p.shape(C.skin, curve([[-12, -9], [9, -12], [13, -4], [15.6, 1], [11.5, 4], [9, 11], [-1, 14], [-10, 7]], true), 2)
  p.fill('#d8d4c8', curve([[-6, -12], [2, -13], [10, -11], [6, -7.4], [-1, -5]], true, 3), 0)
  p.fill(C.pink, oval(3, 4.4, 3.6, 2.8), 0)
  if (look === 'down') p.line(curve([[4.6, -3.6], [7.8, -1.8], [11, -3.4]], false, 4), 1.6)
  else p.dot(8.2, -3.4, 1.7).line(curve([[4, -7.4], [7.6, -9.6], [11, -8.4]], false, 3), 1.1)
  p.lines([[[1.2, -2.4], [-1, -3.8]], [[1.2, -0.4], [-1, 0.2]]], 0.9)
  if (look === 'open') p.shape('#8a4b3c', oval(9, 7.4, 1.5, 1.4), 0.9)
  else p.line(curve(look === 'down' ? [[5, 7.8], [8, 8.4], [11, 7]] : [[6, 7.4], [8.4, 7.2], [10.8, 7.4]], false, 4), 1.4)
  checked(p, curve([[5, -15], [-6, -18], [-16, -11], [-18, 2], [-13, 13], [-4, 19], [6, 17], [3, 12], [-6, 8], [-8.6, -2], [-4, -9], [6, -11.6], [11, -13]], true), 2, 0)
}

/** And turned a little to the left, to the road. */
function herTurn(p: Print, says: boolean): void {
  checked(p, curve([[-15, -10], [-7, -18], [7, -18], [15.6, -10], [17.4, 4], [12, 15], [0, 20], [-11, 15], [-16, 4]], true), -3, 0.6)
  p.shape(C.skin, oval(-3, 0.6, 11.2, 13), 1.8)
  p.fill('#d8d4c8', curve([[-12.6, -6], [-9, -11.4], [-4, -12.4], [2, -11.4], [7, -6], [-4, -9]], true, 3), 0).line([[-5, -12], [-5.4, -9.4]], 0.9)
  p.fill(C.pink, oval(-11, 5, 2.4, 2.4), 0).fill(C.pink, oval(2.6, 5.2, 3.4, 2.6), 0)
  p.dot(-9.2, -1.2, 1.6).dot(0, -1.2, 1.7)
  // The inner ends of her brows are the higher ones.
  p.lines([curve([[-12.4, -4.6], [-10, -6.4], [-7.4, -7.2]], false, 3), curve([[-2.6, -7.2], [0.4, -6.4], [3.4, -4.4]], false, 3)], 1.2)
  p.line(curve([[-5.6, -0.6], [-8.2, 3], [-5.6, 3.8]], false, 3), 1.1)
  if (says) p.shape('#8a4b3c', oval(-5.4, 8, 2.2, 1.8), 1)
  else p.line(curve([[-8, 8.2], [-5.4, 8], [-2.8, 8.2]], false, 3), 1.3)
  // The knot under her chin.
  p.shape(SCARF, curve([[-6, 15], [2, 15], [4, 24], [-1, 20], [-7, 25], [-8, 19]], true, 3), 1.6)
}

/** `turned`: she is drawn the other way round, and the sun is not. */
const flowered = (p: Print, body: Path, spots: readonly Pt[], turned = false): void => {
  p.shape(VEST, body, 2.4)
  p.inside(body, () => p.fill('#84414f', curve(turned ? [[-4, 6], [-9, -14], [-4, -30], [-10, -44], [-6, -62], [-40, -64], [-40, 6]] : [[14, 4], [10, -20], [18, -40], [12, -64],
    [40, -64], [40, 4]], true, 4), 0))
  for (const [x, y] of spots) p.dot(x, y, 2.5, '#f3d9a6').dot(x, y, 1, VEST)
}

type Hers = 'pours' | 'busy' | 'hears' | 'looks'
/** She sits on the other side of it and faces left, so she is drawn looking right and then turned over, sun and all. */
function mother(p: Print, pose: Hers): void {
  low(p)
  p.shape(SLACKS.far, curve([[-8, -28], [6, -41], [26, -47], [38, -42], [42, -26], [43, -5], [33, -5], [30, -26], [26, -33], [8, -26]], true, 4), 2)
  p.at(-6, -28, () => flowered(p, curve([[-14, 2], [-17, -18], [-13, -40], [-4, -52], [10, -53], [20, -46], [23, -30], [20, -14], [15, 3]], true, 5),
    [[-9, -10], [-2, -26], [-9, -34], [7, -12], [12, -36], [14, -22], [3, -44]], true), { pours: 0.16, busy: 0.22, hears: 0.1, looks: 0.2 }[pose])
  p.shape(SLACKS.near, curve([[-18, -25], [-16, -40], [2, -47], [20, -52], [31, -46], [33, -28], [34, -6], [22, -6], [21, -27], [17, -35], [4, -28], [-6, -24]], true, 4), 2.2)
    .line(curve([[2, -42], [14, -46], [24, -47]], false, 4), 1.2, SLACKS.lit)
  sandal(p, 42)
  sandal(p, 32)
  if (pose === 'pours') {
    p.at(13, -91, () => herSide(p, 'down'), 0.26)
    limb(p, [[4, -72], [30, -66], [54, -94]], 9.4, SLEEVE).shape(C.skin, oval(58, -98, 5.2, 5), 1.7)
  } else if (pose === 'looks') {
    p.at(17, -92, () => herTurn(p, false), 0.12, -1, 1)
    limb(p, [[4, -70], [8, -48], [27, -53]], 9.4, SLEEVE)
    fist(p, 32, -54)
  } else {
    // Hands out to the warm side of the pot.
    const [up, x] = pose === 'busy' ? [0, 15] : [3, 11]
    p.shape(C.skin, curve([[50, -70 - up], [60, -77 - up], [63, -75 - up], [58, -66 - up], [52, -63 - up]], true, 3), 1.6)
    p.at(x, pose === 'busy' ? -90 : -94, () => herSide(p, pose === 'busy' ? 'down' : 'open'), pose === 'busy' ? 0.3 : -0.06)
    limb(p, [[4, -71], [22, -54 - up], [46, -61 - up]], 9.4, SLEEVE)
    p.shape(C.skin, curve([[45, -65 - up], [55, -71 - up], [59, -69 - up], [54, -60 - up], [47, -56 - up]], true, 3), 1.6)
  }
}

/** Pouring: the pot must never boil dry. */
function pouring(p: Print): void {
  p.at(-46, -67, () => kettle(p, true), -0.55, -1, 1)
  const water = curve([[-88, -76], [-97, -76], [-101, -66]], false, 4)
  p.line(water, 4.4, '#7fa6a4').line(water, 2.6, '#eef6ee').at(0, 0, () => mother(p, 'pours'), 0, -1)
}

/** A hand held out, seen from its edge, and not meant for anybody yet. */
const held = (p: Print, x: number, y: number, way: 1 | -1): Print => p.at(x, y, () => p.shape(C.skin, curve([[-4.4, 1], [-5, -7], [-3, -14], [2, -20], [7, -24], [10, -23], [9.2, -19], [7, -14],
  [9.6, -13], [10.4, -10.4], [7.6, -6.4], [4.6, -3.6], [4.2, 1.4]], true, 4), 1.7).lines([curve([[0, -13], [5.4, -19.4]], false, 2), curve([[3, -10.6], [6.8, -14]], false, 2)], 0.9), 0, way, 1)

type Up = 'says' | 'still' | 'after'
/** On her feet, before she knows whose steps it could be. One hand is over her eyes against the sun; and later one is still up there somewhere. */
function risen(p: Print, pose: Up): void {
  low(p)
  const gone = pose === 'after'
  p.at(-2, 0, () => { sandal(p, -8); sandal(p, 10) }, 0, gone ? 1 : -1, 1)
  const slacks = curve([[-19, -64], [13, -64], [17, -38], [16, -6], [1, -6], [-1, -40], [-4, -6], [-18, -6], [-20, -38]], true, 4)
  p.shape(SLACKS.near, slacks, 2.3)
  p.inside(slacks, () => p.fill(SLACKS.far, curve([[10, -66], [6, -44], [12, -24], [8, -4], [24, -4], [24, -66]], true, 4), 0))
  const body = curve([[-20, 2], [-22, -22], [-19, -44], [-10, -55], [6, -56], [16, -47], [19, -24], [18, 2]], true, 5)
  const front = gone ? 5 : -4
  p.at(-2, -58, () => {
    flowered(p, body, [[-14, -10], [gone ? -6 : -9, -26], [-15, -36], [front + 6, -8], [front + 9, -40], [10, -22], [front - 5, -46]])
    p.line([[front, -54], [front, 0]], 1.4)
    rim(p, [[-17.6, 0], [-19.4, -20], [-16.6, -40]])
  }, pose === 'says' ? -0.09 : gone ? 0.03 : -0.05)
  if (gone) {
    // The other hand has hold of the vest. It is not warm.
    limb(p, [[-16, -101], [-27, -80], [-2, -83]], 9.4, SLEEVE)
    fist(p, 3, -84)
    p.at(1, -131, () => herSide(p, 'far'), -0.05)
    limb(p, [[13, -100], [23, -78], [36, -94]], 9.4, SLEEVE)
    held(p, 37, -97, 1)
    return
  }
  limb(p, [[13, -100], [21, -80], [1, -84]], 9.4, SLEEVE)
  fist(p, -4, -86)
  if (pose === 'still') {
    p.at(-7, -131, () => herTurn(p, false), -0.04)
    limb(p, [[-18, -101], [-29, -78], [-41, -94]], 9.4, SLEEVE)
    held(p, -42, -97, -1)
    return
  }
  p.at(-9, -131, () => herTurn(p, true), -0.1)
  p.at(-3, 0, () => {
    limb(p, [[-18, -102], [-41, -112], [-28, -134]], 9.4, SLEEVE)
    p.shape(C.skin, curve([[-31, -138], [-25, -143], [-12, -145.6], [1, -144], [2.4, -141], [-6, -139.4], [-18, -138.6], [-24, -133], [-31, -133]], true, 3), 1.7).line([[-20, -142], [-4, -142.4]], 1)
  })
}

/** The old kettle, standing on its own feet or in somebody's hand. */
function kettle(p: Print, pouring = false): void {
  p.line(curve([[-12, -20], [-8, -36], [8, -36], [12, -20]], false, 5), 3.2)
  p.shape('#a9b8b4', curve([[14, -14], [24, -22], [30, -30], [33, -27], [27, -14], [16, -5]], true, 3), 1.9)
  p.shape('#b9c5bf', curve([[-16, -2], [-18, -14], [-10, -23], [10, -23], [18, -14], [16, -2], [0, 0]], true, 4), 2.1)
  p.fill('#e9ecdf', curve([[-13, -5], [-14, -14], [-7, -19], [-6, -10], [-8, -4]], true, 3), 0).shape('#8a9a98', oval(0, -23.4, 9, 2.6), 1.6).dot(0, -27, 2.4)
  if (pouring) return
  p.fill('#5d5750', curve([[-16, -2], [-12, -6], [12, -6], [16, -2], [0, 0.6]], true, 3), 0)
}

/** Bricks, logs, and the big pot that has been on since this morning. The cakes have to boil until the middle of the night. */
function hearth(p: Print): void {
  p.fill('#a59c86', curve([[-70, 3], [-40, -4], [40, -4], [72, 2], [40, 7], [-40, 7]], true, 4), 0)
  for (const x of [-37, 23]) p.shape('#a9634b', rect(x, -16, 14, 17, 1), 2).line([[x + 1, -8], [x + 13, -8]], 1.1)
  limb(p, [[70, -3], [16, -10]], 7, '#8a5a38').shape('#d9b27c', oval(72, -3, 3.4, 4.4), 1.5)
  limb(p, [[-52, 1], [-8, -7]], 6.4, '#8a5a38')
  const body: Path = [...curve([[-36, -68], [-36, -30], [-32, -18], [-20, -14], [20, -14], [32, -18], [36, -30], [36, -68]], false, 4)]
  p.line(curve([[-36, -56], [-46, -54], [-46, -44], [-36, -44]], false, 4), 3.6).line(curve([[36, -56], [46, -54], [46, -44], [36, -44]], false, 4), 3.6)
  p.shape('#c3c0b0', body, 2.4)
  p.inside(body, () => {
    p.fill('#565049', curve([[-40, -44], [-26, -38], [-14, -46], [0, -36], [16, -42], [28, -34], [42, -44], [42, -10], [-42, -10]], true, 4), 0)
    p.fill('#f2ecd2', curve([[-40, -70], [-28, -70], [-30, -46], [-40, -44]], true, 3), 0)
    p.line([[-34, -64], [-34, -28]], 2, EDGE)
  })
  p.shape('#6e6a5c', oval(0, -68, 36, 7.6), 2.2)
  // Squares of green leaf, tied with bamboo.
  for (const [x, y, a] of [[-17, -72, -0.12], [16, -73, 0.14], [-1, -70, 0.03]] as const)
    p.at(x, y, () => {
      p.shape('#6f9a56', rect(-13, -12, 26, 18, 2), 1.9)
      p.line([[-4, -12], [-4, 6]], 1.6, '#efe0a0').line([[5, -12], [5, 6]], 1.6, '#efe0a0').line([[-13, -3], [13, -3]], 1.6, '#efe0a0')
    }, a)
  const lip = oval(0, -68, 36, 7.6, 0, Math.PI)
  p.fill('#c3c0b0', [...lip, [-36, -60], [-20, -56], [20, -56], [36, -60]], 0).line(lip, 2.2)
}

/** The fire under it, and the steam on top. */
function fire(l: Live): void {
  const { g, time } = l
  for (const [colour, wide, high] of [['#d9632f', 9, 25], ['#f2a33c', 6, 17], ['#fff0a6', 3.4, 9]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [i, x] of [-17, -6, 6, 17].entries()) {
      const up = high * (0.72 + 0.2 * Math.sin(time * 9 + i * 2.3) + 0.12 * Math.sin(time * 17 + i))
      g.moveTo(x - wide, 0)
      g.quadraticCurveTo(x - wide * 1.1, -up * 0.5, x + 3 + Math.sin(time * 7 + i) * 2, -up)
      g.quadraticCurveTo(x + wide * 1.1, -up * 0.4, x + wide, 0)
    }
    g.fill()
  }
  for (const [x, high, lean] of [[-20, 74, 34], [2, 104, 52], [20, 66, 40]] as const) wisp(l, x, -80, high, 5, lean, 0.62)
}

/** Three stools were carried out. */
function stool(p: Print): void {
  p.line([[-14, -20], [-18, 0]], 4.8).line([[14, -20], [18, 0]], 4.8).line([[-15, -8], [15, -8]], 3)
  p.shape('#b9803f', curve([[-21, -26], [0, -30], [21, -26], [20, -20], [0, -18], [-20, -20]], true, 4), 2.1)
    .fill('#f3dca0', curve([[-17, -26], [-4, -28], [2, -27], [-8, -24]], true, 3), 0)
}

/** Asleep by the fire. A goat on a refrigerator is worth opening one eye for. */
function hound(p: Print, awake: boolean): void {
  const [fur, dark] = ['#dccba6', '#6a5747']
  const body = curve([[-34, 2], [-38, -10], [-28, -22], [-6, -25], [14, -22], [28, -12], [30, 2]], true, 5)
  p.line(curve([[-34, -1], [-46, -4], [-50, -13]], false, 4), 6.4).line(curve([[-34, -1], [-46, -4], [-50, -13]], false, 4), 3, fur)
  if (awake) p.shape(fur, curve([[2, -14], [10, -28], [16, -36], [30, -32], [28, -18], [30, -4]], true, 5), 2.1)
  p.shape(fur, body, 2.2)
  if (awake) p.fill(fur, curve([[4, -14], [12, -27], [18, -32], [28, -28], [26, -16], [22, -6], [10, -6]], true, 5), 0)
  p.fill(dark, curve([[-30, -20], [-12, -24], [-1, -22], [-5, -13], [-18, -10], [-32, -12]], true, 4), 0).line(curve([[6, -2], [13, -10], [22, -10]], false, 4), 1.4)
  p.shape(fur, curve([[12, -3], [30, -5], [40, -1], [39, 3], [12, 3]], true, 3), 1.9)
  if (awake) rim(p, [[26.6, -7], [27.6, -16], [26.4, -24]], 1.5)
  else rim(p, [[1, -23], [14, -20.4], [25, -11]], 1.4)
  p.at(awake ? 26 : 30, awake ? -34 : -8, () => {
    if (awake) p.shape(dark, curve([[-2, -10], [1, -21], [7, -8]], true, 3), 1.6)
    p.shape(fur, curve([[-14, 2], [-12, -9], [-2, -13], [8, -9], [20, -4], [21, 1], [8, 5], [-6, 7]], true, 4), 2.1)
    p.dot(20, -3, 2.2)
    if (awake) p.fill(fur, curve([[-12, 0], [-4, 2], [6, 3], [2, 9], [-12, 9]], true, 3), 0).shape(dark, curve([[-13, -5], [-13, -19], [-3, -10]], true, 3), 1.6).dot(6, -4, 1.7)
    else p.shape(dark, curve([[-10, -9], [-16, -2], [-10, 4], [-4, -6]], true, 3), 1.6).line(curve([[3, -3], [6, -1.6], [9, -3]], false, 3), 1.5)
  }, awake ? -0.3 : 0.12)
}

/** The first peach blossom of the journey. South of here it was all yellow. */
function peach(p: Print): void {
  const r = rng(17)
  const bough = (pts: Path, w: number): void => { p.line(curve(pts, false, 4), w + 2.6).line(curve(pts, false, 4), w, '#7a5a48') }
  const twigs: Path[] = [[[0, -40], [-3, -78], [6, -112], [2, -150]], [[-2, -76], [-24, -104], [-30, -132]], [[3, -98], [26, -120], [34, -146]],
    [[4, -112], [-14, -140], [-12, -160]], [[14, -109], [36, -112], [46, -126]], [[-18, -96], [-38, -106], [-46, -120]]]
  twigs.forEach((t, i) => bough(t, i ? 1.8 : 3.6))
  for (const t of twigs) for (const [i, [x, y]] of curve(t, false, 5).entries()) {
    if (y > -84 || i % 2) continue
    const [bx, by, s] = [x + (r() - 0.5) * 15, y + (r() - 0.5) * 11, 3.4 + r() * 2.2]
    if (r() < 0.3) {
      p.fill('#d9718a', oval(bx, by, s * 0.5, s * 0.62), 0)
      continue
    }
    for (let k = 0; k < 5; k++) p.fill(k % 2 ? '#f0a3b0' : '#f7bcc4', oval(bx + Math.cos(k * 1.257 + i) * s * 0.62, by + Math.sin(k * 1.257 + i) * s * 0.62, s * 0.56), 0)
    p.dot(bx, by, 1.1, '#b5445f')
  }
  p.shape('#7f6a58', curve([[-14, -46], [-20, -34], [-19, -14], [-12, 0], [12, 0], [19, -14], [20, -34], [14, -46]], true, 5), 2.2)
  p.inside(curve([[-14, -46], [-20, -34], [-19, -14], [-12, 0], [12, 0], [19, -14], [20, -34], [14, -46]], true, 5),
    () => p.fill('#a98f74', curve([[-24, -50], [-8, -50], [-11, -24], [-6, 2], [-24, 2]], true, 4), 0))
  p.line([[-14, -45], [14, -45]], 4.6).line([[-19, -28], [19, -28]], 1.4)
}

/** Low, against the storms, and older than the road. */
function house(p: Print): void {
  const r = rng(27)
  const wall = rect(-186, -180, 372, 180, 0)
  p.fill('#efe5bf', wall, 0)
  p.inside(wall, () => {
    // Shade under the eaves, cut crooked, and years of rain at the foot.
    flat(p, '#c5bc98', curve([[-200, -190], [-200, -140], [-150, -146], [-100, -136], [-40, -142], [40, -130], [92, -132], [128, -108], [150, -104], [176, -76], [200, -70],
      [200, -190]], true, 4))
    flat(p, '#d6cda5', curve([[-200, 8], [-200, -14], [-150, -20], [-110, -10], [-60, -17], [20, -12], [80, -24], [130, -16], [170, -34], [200, -30], [200, 8]], true, 4))
    flat(p, '#b1b592', curve([[-200, 8], [-200, -5], [-150, -9], [-110, -3], [-60, -8], [20, -4], [80, -11], [130, -6], [170, -17], [200, -13], [200, 8]], true, 4))
  })
  p.line([[-186, 0], [-186, -176]], 2.2).line([[186, 0], [186, -176]], 2.2)
  // The middle door stands open all day at this time of the year.
  const door = rect(-42, -146, 84, 146, 0)
  p.shape('#4a3a30', door, 2.4)
  p.inside(door, () => {
    flat(p, '#6d5340', rect(-42, -146, 84, 52, 0))
    flat(p, '#5c4636', rect(-42, -26, 84, 26, 0))
    // The altar in the dark with one small light on it, and on the wall a picture, in uniform. They look at it more than they would say.
    p.glow(12, -88, 30, '#ffd27a', 0.9)
    p.shape('#94482f', rect(-10, -74, 46, 8, 0), 1.6).line([[-6, -66], [-6, -26]], 2.8, '#94482f').line([[32, -66], [32, -26]], 2.8, '#94482f')
    flat(p, '#d9a83a', oval(13, -78, 7, 4)).line([[11, -82], [10, -95]], 1.2, C.red).line([[15, -82], [16, -94]], 1.2, C.red)
    for (const x of [1, 25]) p.line([[x, -81], [x, -74]], 3, C.red).dot(x, -84, 2.7, '#fff0b0')
    p.shape('#eadcb2', rect(-38, -122, 23, 29, 0), 1.9)
    flat(p, '#a9c8c4', rect(-35.6, -119.6, 18.2, 24.2, 0)).fill('#cfae72', curve([[-35, -95.6], [-33, -102.6], [-26.5, -105.4], [-20, -102.6], [-18, -95.6]], true, 4), 0)
      .fill(C.skin, oval(-26.5, -108.6, 4.2, 4.8), 0)
    p.fill('#cfae72', curve([[-32.6, -111], [-31.4, -115.4], [-26.5, -116.8], [-21.6, -115.4], [-20.4, -111]], true, 3), 0).line([[-31.8, -111.6], [-21.2, -111.6]], 1.8, C.red)
      .dot(-28, -108.6, 0.7).dot(-25, -108.6, 0.7)
  })
  // The leaves of the door, folded back.
  for (const x of [-66, 42]) {
    p.shape('#97694a', rect(x, -146, 24, 146, 0), 2).line([[x + 12, -144], [x + 12, -2]], 1.3)
    for (const y of [-139, -68]) for (const dx of [3, 14.6]) p.line(rect(x + dx, y, 6.6, 58, 1), 1, '#6b4631', true)
  }
  // A window with bars.
  p.shape('#5a4638', rect(92, -132, 68, 66, 0), 2.2)
  for (let x = 100; x < 158; x += 9.4) p.line([[x, -130], [x, -68]], 4.2, '#b18a63').line([[x + 1.8, -130], [x + 1.8, -68]], 1)
  p.shape('#97694a', rect(85, -138, 82, 6, 0), 1.8).shape('#97694a', rect(85, -66, 82, 6, 0), 1.8)
  // The veranda: a step, and four posts that somebody's hands have polished.
  p.shape('#d2caab', rect(-198, -7, 396, 13, 0), 2.1)
  for (const x of [-180, -72, 72, 180]) p.shape('#97694a', rect(x - 6, -172, 12, 166, 1), 2).line([[x - 3, -168], [x - 3, -10]], 1.8, '#e0b981')
    .shape('#bdb59b', rect(x - 9, -8, 18, 8, 1), 1.8)
  // The corn for next year.
  for (const [x, y] of [[152, -152], [165, -150]] as const) {
    p.line([[x, y - 18], [x, y]], 1.4)
    for (const [dx, dy, a] of [[-5, 10, 0.24], [5, 10, -0.24], [0, 14, 0]] as const) p.at(x + dx, y + dy, () => p.shape('#e8b84c', oval(0, 0, 4.4, 11), 1.5)
      .line([[0, -9], [0, 9]], 0.9, '#b8873a'), a)
  }
  // The roof: a hundred and fifty years of the same tile, and moss for the last hundred.
  const roof: Path = [[-234, -163], [-228, -174], [-193, -238], [-183, -262], [183, -262], [193, -238], [228, -174], [234, -163]]
  p.fill('#c4a083', roof, 0)
  p.inside(roof, () => {
    flat(p, '#9d8270', curve([[66, -272], [92, -246], [64, -224], [104, -198], [82, -150], [260, -150], [260, -280]], true, 4))
    for (const [x, y, w, h, c] of [[-120, -190, 58, 9, '#a5ad86'], [24, -238, 50, 8, '#a5ad86'], [146, -194, 50, 11, '#84917a'], [-164, -228, 26, 7, '#a5ad86'],
      [-34, -174, 40, 7, '#a5ad86'], [118, -240, 34, 7, '#84917a']] as const) flat(p, c, leafy(x, y, w, h, 9))
    const tiles = (chance: number, right: number, make: (x: number, y: number) => Path): Path => many(Array.from({ length: 280 }, (_, k) => k).flatMap((k) => {
      const [x, y] = [-240 + (k % 35) * 14 + (Math.floor(k / 35) % 2) * 7, -250 + Math.floor(k / 35) * 12]
      return r() < chance && x < right ? [make(x, y)] : []
    }))
    flat(p, '#d6b698', tiles(0.16, 70, (x, y) => [[x, y], [x, y - 7.8], [x + 3.6, y - 9], [x + 7, y - 12], [x + 10.4, y - 9], [x + 14, y - 7.8], [x + 14, y], [x + 10.6, y + 3],
      [x + 7, y + 4.2], [x + 3.4, y + 3]]))
    flat(p, '#8a6f5d', tiles(0.8, 300, (x, y) => [[x - 0.6, y - 0.6], [x + 3.4, y + 3], [x + 7, y + 4.2], [x + 10.6, y + 3], [x + 14.6, y - 0.6], [x + 11, y + 1.6],
      [x + 7, y + 2.6], [x + 3, y + 1.6]]))
  })
  p.line(roof, 2.6, C.black, true)
  p.shape('#e6dcbd', curve([[-190, -256], [-199, -271], [-184, -268], [0, -267], [184, -268], [199, -271], [190, -256], [0, -258]], true, 4), 2.2)
  p.line([[-224, -174], [-190, -238]], 2, EDGE).line([[-190, -266], [70, -265.4]], 1.6, EDGE)
  p.at(154, -2, () => tray(p)).at(100, 3, () => peach(p))
}

/** What a new year needs: nine square cakes on a tray, still warm. */
function tray(p: Print): void {
  p.shape('#c9a05c', oval(0, -5, 44, 8), 2).line(oval(0, -6, 37, 5.4), 1.1, '#8a6434', true)
  for (const [x, y] of [[-20, -8], [4, -10], [25, -7], [-9, -20], [14, -21]] as const) p.shape('#5f8f5b', rect(x - 11, y - 12, 22, 13, 1.5), 1.8)
    .line([[x, y - 12], [x, y + 1]], 1.5, '#d9563c').line([[x - 11, y - 5.6], [x + 11, y - 5.6]], 1.5, '#d9563c')
}

/** The last sign for a while. Peanuts in molasses between two rice crackers: every stall on this road sells the real one. */
function sign(p: Print): void {
  p.line([[-62, 4], [-58, -196]], 7.4).line([[60, 4], [57, -196]], 7.4).line([[-62, 4], [-58, -196]], 3.8, '#c9a66a').line([[60, 4], [57, -196]], 3.8, '#c9a66a')
  p.shape('#f6ecca', [[-86, -204], [86, -209], [87, -104], [-84, -100]], 2.8)
  p.line([[-79, -197], [79, -202], [80, -110], [-78, -106], [-79, -197]], 1.6, C.brick).line([[-82, -103], [-83.4, -201.4], [84, -206]], 1.5, EDGE)
  p.at(1, -168, () => p.text('CU ĐƠ', 0, 0, 47, C.brick, undefined, 900), -0.02).at(1, -127, () => p.text('GỐC THẬT', 0, 0, 25, '#2f5f58'), -0.02)
  p.shape('#dcd0a6', [[-52, -84], [50, -86], [51, -58], [-51, -56]], 2.2).text('CHÈ XANH', 0, -70.6, 17, '#3f6d4a')
  // The thing itself, on a stool, in case somebody asks.
  p.line([[-24, -24], [-28, 2]], 4).line([[24, -24], [28, 2]], 4).shape(C.brown, rect(-32, -30, 64, 7, 1), 2)
  for (let i = 0; i < 3; i++) p.shape('#e9cf95', oval(-9, -33 - i * 6, 19, 3.4), 1.6).line([[-26, -36 - i * 6], [8, -36 - i * 6]], 2.8, '#6e3f22')
  p.shape('#7fa3a0', rect(16, -52, 12, 22, 3), 1.8)
}

/** Here the north begins, and with it the dust rain of the new year. It hardly falls, it hangs in the sun, and nobody goes in for it. */
const DUST = Array.from({ length: 96 }, ((r) => () => [r(), r(), 0.45 + r() * 0.55] as const)(rng(61)))
function dust({ g, time, past }: Live): void {
  const wide = g.canvas.width / g.getTransform().a + 60
  const here = Math.min(1, (past + 20) / 6, (18 - past) / 6)
  g.strokeStyle = '#fffdf0'
  g.lineCap = 'round'
  for (const [from, to, w] of [[0, 56, 0.9], [56, 96, 1.3]] as const) {
    g.globalAlpha = w * 0.5 * here
    g.lineWidth = w
    g.beginPath()
    for (const [a, b, near] of DUST.slice(from, to)) {
      const fall = (b + time * 0.11 * near) % 1
      const x = ((((a * wide + fall * 90 - past * 100 * near) % wide) + wide) % wide) - wide / 2
      const y = -350 * (1 - fall)
      g.moveTo(x, y)
      g.lineTo(x + 2.4 * near, y + 8 * near)
    }
    g.stroke()
  }
}

/** Every province begins with this sign, and every sign is glad to see you. */
function border(p: Print): void {
  const [blue, lit, shade] = ['#2b61a0', '#3b77b8', '#204d86']
  for (const x of [-84, 84]) p.shape('#aab0a8', rect(x - 5, -262, 10, 268, 1), 2).fill('#e4e6d6', rect(x - 3.8, -258, 3, 258, 0), 0)
  const board = rect(-128, -258, 256, 122, 5)
  p.shape(blue, board, 2.8)
  p.inside(board, () => p.fill(lit, curve([[-132, -262], [-20, -262], [-46, -226], [-32, -196], [-78, -164], [-66, -132], [-132, -132]], true, 4), 0)
    .fill(shade, curve([[98, -262], [90, -230], [106, -200], [94, -168], [104, -132], [132, -132], [132, -262]], true, 4), 0))
  p.line(board, 2.8, C.black, true).line(rect(-121, -251, 242, 108, 3), 2.6, C.white, true).line([[-126, -139], [-126.4, -254], [122, -256.6]], 1.6, EDGE)
  p.text('HÀ TĨNH', 0, -204, 56, C.white, undefined, 900).text('KÍNH CHÀO QUÝ KHÁCH', 0, -159, 19.5, C.white, undefined, 800)
}

export const ngang: Land = {
  light: {
    sky: [[0, '#6a99a2'], [0.28, '#94bab6'], [0.6, '#cdddcb'], [0.84, '#efedcc'], [1, '#fbf0c8']],
    haze: HAZE,
    sun: { x: 0.13, y: 0.6, r: 26, colour: '#fffbe6', glow: '#fff6cfd0' },
    tint: '#fffaf0',
    dark: 0,
  },
  cuts: {
    crest: { w: 2020, h: 200, under: 60, sharp: 0.8, draw: crest },
    gate: { w: 500, h: 150, under: 60, draw: gate },
    mouth: { w: 540, h: 30, under: 56, draw: mouth },
    brae1: brae(800, 74, 31, [[-0.5, -0.6], [-0.36, 0.5], [-0.2, 0.98], [-0.04, 0.9], [0.14, 0.62], [0.3, 0.34], [0.5, -0.2]]),
    brae2: brae(820, 46, 32, [[-0.5, -0.9], [-0.34, 0.3], [-0.16, 0.76], [0.04, 0.96], [0.2, 0.84], [0.36, 0.4], [0.5, -0.9]]),
    stone: { w: 150, h: 64, under: 10, draw: (p) => boulder(p, 96, 56, 12, '#fbf4e2') },
    her: { w: 52, h: 42, under: 6, draw: (p) => { p.at(9, 0, () => her(p), 0, 0.22) } },
    fringe1: { w: 176, h: 2, under: 68, draw: (p) => fringe(p, 51) },
    fringe2: { w: 176, h: 2, under: 68, draw: (p) => fringe(p, 52) },
    verge1: { w: 124, h: 32, under: 34, draw: (p) => verge(p, 4, 55) },
    verge2: { w: 124, h: 32, under: 34, draw: (p) => verge(p, 2, 58) },
    isle: { w: 210, h: 38, under: 30, draw: isle },
    house: { w: 484, h: 276, under: 10, draw: house },
    sign: { w: 190, h: 216, under: 8, draw: sign },
    border: { w: 268, h: 270, under: 8, draw: border },
    hound1: { w: 116, h: 40, under: 8, draw: (p) => p.at(0, 0, () => hound(p, false), 0, -1) }, hound2: { w: 116, h: 60, under: 8, draw: (p) => p.at(0, 0, () => hound(p, true), 0, -1) },
    hearth: { w: 160, h: 90, under: 12, draw: hearth },
    pa1: { w: 184, h: 128, under: 6, draw: (p) => father(p, 'busy') }, pa2: { w: 184, h: 130, under: 6, draw: (p) => father(p, 'hears') },
      pa3: { w: 124, h: 144, under: 6, draw: (p) => father(p, 'asks') }, pa4: { w: 124, h: 142, under: 6, draw: (p) => father(p, 'turns') },
      pa5: { w: 124, h: 144, under: 6, draw: (p) => father(p, 'looks') }, pa6: { w: 116, h: 132, under: 6, draw: (p) => father(p, 'after') },
    ma1: { w: 214, h: 118, under: 6, draw: pouring }, ma2: { w: 176, h: 116, under: 6, draw: (p) => p.at(-68, 0, () => kettle(p)).at(0, 0, () => mother(p, 'busy'), 0, -1) },
      ma3: { w: 136, h: 118, under: 6, draw: (p) => p.at(0, 0, () => mother(p, 'hears'), 0, -1) }, ma4: { w: 116, h: 118, under: 6, draw: (p) => p.at(0, 0, () => mother(p, 'looks'), 0, -1) },
      ma5: { w: 100, h: 156, under: 6, draw: (p) => risen(p, 'says') }, ma6: { w: 112, h: 156, under: 6, draw: (p) => risen(p, 'still') },
      ma7: { w: 112, h: 156, under: 6, draw: (p) => risen(p, 'after') },
    kettle: { w: 76, h: 40, under: 4, draw: (p) => kettle(p) },
    stool: { w: 56, h: 34, draw: stool },
    low: { w: 170, h: 62, under: 10, draw: (p) => clump(p, 130, 56, 3, 41, 0.6) },
    lau1: { w: 210, h: 150, under: 8, draw: (p) => clump(p, 150, 150, 7, 21) },
    lau2: { w: 190, h: 120, under: 8, draw: (p) => clump(p, 130, 118, 5, 22) },
  },
  plain: { wash: [[0, HAZE], [0.3, '#e9ebd0'], [0.62, '#d7d8ae'], [1, '#c6c08a']], marks: 'none', ink: SAGE },
  bank: { deep: 20, wash: [[0, '#bbb47c'], [1, '#b6b680']], marks: 'none', ink: SAGE, line: 'none' },
  near: { wash: [[0, '#e0ead8'], [0.45, '#bcd5cb'], [1, '#86aca8']], marks: 'none', ink: SAGE, mirror: 0.24, glitter: 0.5 },
  lay({ put, live, long }) {
    // On a wide page the roof of the house would come up to the gate and hide it in a low window. So there the pass goes by a little faster, and when you
    // stop, the gate stands by itself, between the bike and the house.
    const pass: Look[] = [{}, { up: 1.86, size: 0.92 }, {}, { dx: 1.02 }, { dx: 0.88, up: -0.24 }]
    live(24, 0.069, ({ g }) => {
      const wide = g.canvas.width / g.getTransform().a > 1000
      for (const look of pass) Object.assign(look, wide ? { across: -0.027, rides: -1.7 } : { across: 0.16, rides: 0 })
    }, { rides: 1 })
    put('crest', 24, 0.07, pass[0])
    put('gate', 24, 0.07, pass[1])
    live(24, 0.07, carriers, pass[2])
    put('mouth', 24, 0.075, pass[3])
    live(24, 0.075, (l) => wisp(l, 0, 0, 128, 1.7, 30, 1), pass[4])
    put('brae1', 6, 0.4)
    // Behind the shoulder somebody has stopped as well, to look at the water. It is a place for that.
    put('her', 15, 0.549, { dx: 0.62, up: 0.3 })
    put('brae2', 15, 0.55)
    put('brae2', 47, 0.5)
    // Grass, and now and then a stone. At the top there is less of it, and nothing else.
    for (const [cut, at, depth, size] of [
      ['low', 0.3, 0.97, 1.1], ['low', 1.9, 0.98, 0.9], ['lau1', 3, 0.93, 1.1], ['low', 5.3, 0.97, 0.8], ['low', 7.4, 0.98, 1], ['stone', 8.9, 0.95, 1],
      ['lau2', 10.2, 0.92, 1.05], ['lau1', 11.4, 0.95, 0.95], ['low', 12.9, 0.97, 1.1], ['low', 14.3, 0.98, 0.8], ['lau2', 15.8, 0.95, 0.8], ['stone', 17.6, 0.96, 0.66],
      ['low', 19, 0.98, 0.9], ['low', 21.6, 0.95, 0.72], ['low', 24.4, 0.97, 0.8], ['lau2', 35.4, 0.93, 1], ['low', 36.6, 0.97, 0.9], ['low', 40.2, 0.98, 1], ['lau1', 41.6, 0.93, 1],
    ] as const) put(cut, at, depth, { size, ...(cut !== 'stone' && { moves: 'sway' as const }) })
    put('border', 6.4, 0.94)
    // Down on the other side a low house, and two people who are expecting nobody. You stop at 25.6, so all of it is to the right of that.
    const home = 24
    put('house', home, 0.9, { dx: 6.46 })
    put('stool', home, 0.94, { dx: 6.28 })
    const [quiet, late] = [['', 'quiet'], ['who', 'someone', 'gone']]
    // The dog hears it first. Then their eyes come up.
    const [busy, eyes]: Look[][] = [[{ dx: 3.35 }, { dx: 5.68, turns: ['ma1'], every: 3.4 }], [{ dx: 3.35 }, { dx: 5.68 }]]
    for (const look of busy) look.during = [...quiet, 'heard']
    for (const look of eyes) look.during = ['heard']
    let since = -1
    const up = (yes: boolean): void => {
      for (const look of busy) look.alpha = yes ? 0 : 1
      for (const look of eyes) look.alpha = yes ? 1 : 0
    }
    live(home, 0.9, () => { since = -1; up(false) }, { dx: 3.35, during: quiet })
    live(home, 0.9, ({ time }) => { since = since < 0 ? time : since; up(time - since > 0.45) }, { dx: 3.35, during: ['heard'] })
    put('hound1', home, 0.95, { dx: 7.3, during: quiet })
    put('hound2', home, 0.95, { dx: 7.3, during: ['heard', ...late] })
    put('hearth', home, 0.98, { dx: 4.5 })
    live(home, 0.982, fire, { dx: 4.5 })
    put('kettle', home, 0.984, { dx: 5, during: ['heard', ...late] })
    put('pa1', home, 0.985, busy[0])
    put('pa2', home, 0.985, eyes[0])
    put('ma2', home, 0.985, busy[1])
    put('ma3', home, 0.985, eyes[1])
    // He asks who that was, and she has got up to see. When you have gone by, he sits down again. She does not.
    for (const [cut, dx, beat, from, to] of [['pa3', 3.35, 'who', -99, 99], ['pa4', 3.35, 'someone', -99, 99], ['pa5', 3.35, 'gone', -99, 5], ['pa6', 3.35, 'gone', 5, 99],
      ['ma4', 5.68, 'who', -99, 99], ['ma5', 5.68, 'someone', -99, 99], ['ma6', 5.68, 'gone', -99, 7.3], ['ma7', 5.68, 'gone', 7.3, 99]] as const)
      put(cut, home, 0.985, { dx, during: [beat], when: [from, to] })
    put('sign', 38.2, 0.95, { size: 0.84 })
    live(home, 0.99, dust, { rides: 1, when: [-20, 18] })
    // The other side of the road goes down to a bay where nothing happens at all.
    for (let i = 0, at = -0.3; at < long - 0.3; i++, at += 0.66) put(i % 2 ? 'fringe1' : 'fringe2', at, 1.12)
    for (let i = 0, at = 1; at < long - 0.4; i++, at += 0.7 + ((i * 0.618) % 1) * 2.3)
      put(i % 3 ? 'verge2' : 'verge1', at, 1.3, { size: 0.84 + ((i * 0.381) % 1) * 0.2, moves: 'sway' })
    for (const [at, size] of [[4, 1.6], [17.4, 1.8], [32, 1.7]] as const) put('verge1', at, 1.5, { size, moves: 'sway' })
    put('isle', 27, 1.66, { rides: 0.8, across: -0.05 })
    for (const [cut, at, size] of [['lau1', 3, 0.72], ['lau2', 12.5, 0.9], ['lau1', 33, 0.7], ['lau2', 42, 0.9]] as const) put(cut, at, 2, { foot: true, size, moves: 'sway' })
  },
}

export { ngang as land }
