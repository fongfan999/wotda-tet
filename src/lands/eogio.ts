import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { ridge } from '../art/nature.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Eo Gió, the waist of the wind, at eight in the morning. Two arms of rock hold half a moon of sea, a path runs along both of them, and
 * everything that is not tied on goes the same way: scarves, washing, clouds, smoke, and the hat of somebody who let go of it for a moment.
 * The wind comes from the left. It would like you to be home sooner as well.
 */

const HAZE = '#eef0da'
const SKY = [[0, '#144a86'], [0.3, '#2b7fb8'], [0.64, '#8ecbd8'], [1, '#f6f1d4']] as const
/** The sea, from the horizon to where one can stand in it. */
const SEA = { far: '#3f97bf', deep: '#16609c', blue: '#1f7fb0', shoal: '#4fbcc0', pale: '#a6e4d2', foam: '#fffaf0' }
const ROCK = { lit: '#eebd7c', warm: '#d2935a', mid: '#a86f52', shade: '#6f5468', deep: '#4a3f5a' }
const GRASS = { lit: '#c3cf6c', leaf: '#8db057', mid: '#5f8f56', shade: '#3c6d5c', deep: '#2f5558' }
const SAND = { lit: '#fbe7b8', mid: '#efd097', shade: '#cfa878' }
const TAR = '#3a2620'
const BASKET = { lit: '#dba55c', mid: '#b97c3e', shade: '#8a5530' }
const KEY = '#2b3048'

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

// Shapes ----------------------------------------------------------------------------------------

/** A ribbon along a path, thin at both ends, or only where it ends. */
const ribbon = (path: Path, width: number, tail = false): Pt[] => {
  const mid = curve(path, false, 5)
  const side = (s: number): Pt[] => mid.map(([x, y], i) => {
    const [[x0, y0], [x1, y1]] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const t = i / (mid.length - 1)
    const [dx, dy, k] = [x1 - x0, y1 - y0, (s * width * (tail ? 1 - t ** 2.4 : Math.sin(t * Math.PI) ** 0.8)) / 2]
    const d = Math.hypot(dx, dy) || 1
    return [x - (dy / d) * k, y + (dx / d) * k]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** Whatever hangs on something and is blown away from it to the right: from (x, y), so long, waving, and sinking by `drop`. */
const blown = (x: number, y: number, long: number, wave = 0, drop = 0, high = 5): Pt[] =>
  Array.from({ length: 7 }, (_, i): Pt => [x + (long * i) / 6, y + (drop * i) / 6 + Math.sin(i * 1.15 + wave) * high * (i / 6) ** 0.7])

/** Between two heights on the page along a line that goes up. */
const heightAt = (line: Path, x: number): number => {
  const i = line.findIndex(([a]) => a >= x)
  if (i < 1) return line.at(i)![1]
  const [[a, from], [b, to]] = [line[i - 1]!, line[i]!]
  return from + ((to - from) * (x - a)) / (b - a || 1)
}

// People ----------------------------------------------------------------------------------------

type Mouth = 'smile' | 'laugh' | 'oh' | 'tight'
/** A head that looks to the left (-1), at you (0) or to the right (1). */
function head(p: Print, x: number, y: number, r: number, look = 0, mouth: Mouth = 'smile', hair: string = C.black): void {
  const f = look * r * 0.34
  p.shape(C.skin, oval(x, y, r * 0.94, r), Math.max(1.3, r * 0.16))
  p.fill(hair, curve([[x - r * 1.02, y - r * 0.02], [x - r * 0.98, y - r * 0.72], [x - r * 0.3, y - r * 1.14], [x + r * 0.5, y - r * 1.06], [x + r * 1.02, y - r * 0.5],
    [x + r, y - r * 0.02], [x + r * 0.62 + f * 0.6, y - r * 0.5], [x - r * 0.5 + f * 0.6, y - r * 0.5]], true, 4), 0)
  for (const s of [-1, 1]) {
    const [ex, ey] = [x + f + s * r * 0.36, y + r * 0.06]
    if (mouth === 'tight') p.line(curve([[ex - r * 0.17, ey], [ex, ey + r * 0.09], [ex + r * 0.17, ey]], false, 3), Math.max(1, r * 0.12))
    else p.dot(ex, ey, Math.max(0.9, r * (mouth === 'oh' ? 0.14 : 0.11)))
  }
  if (mouth === 'laugh') p.shape(C.red, curve([[x + f - r * 0.32, y + r * 0.36], [x + f, y + r * 0.44], [x + f + r * 0.32, y + r * 0.36], [x + f, y + r * 0.82]], true, 4), 1.1)
  else if (mouth === 'oh') p.fill(C.black, oval(x + f, y + r * 0.52, r * 0.15, r * 0.2), 0)
  else p.line(curve([[x + f - r * 0.28, y + r * 0.46], [x + f, y + r * (mouth === 'tight' ? 0.5 : 0.6)], [x + f + r * 0.28, y + r * 0.46]], false, 3), Math.max(1, r * 0.11))
}

const nonLa = (p: Print, x: number, y: number, r: number, tilt = 0): Print =>
  p.at(x, y, () => p.shape('#f3d9a0', [[-r, 0], [-r * 0.1, -r * 0.88], [r * 0.1, -r * 0.88], [r, 0], [0, r * 0.2]], 2)
    .fill('#d3a968', [[r * 0.12, -r * 0.8], [r * 0.94, -1], [r * 0.3, r * 0.1]], 0)
    .lines([[[-r * 0.5, -r * 0.04], [0, -r * 0.84]], [[r * 0.5, -r * 0.04], [0, -r * 0.84]]], 1), tilt)

/** An arm or a leg: the black line first, and the colour in it. */
const limb = (p: Print, path: Path, colour: string, width = 8): Print => p.line(path, width + 3.8).line(path, width, colour)
/** An arm in its sleeve, and the hand at the end of it. */
const arm = (p: Print, path: Path, cloth: string, width = 8): Print => {
  const [x, y] = path.at(-1)!
  return limb(p, path, cloth, width).dot(x, y, width * 0.72).dot(x, y, width * 0.5, C.skin)
}

interface Folk {
  coat: string
  legs: string
  shoes?: string
  dots?: string
  look?: number
  mouth?: Mouth
  hair?: string
  /** Long hair, streaming. */
  long?: boolean
  scarf?: string
  /** On a low stool, with the knees to this side. */
  sits?: 1 | -1
  /** Which moment of the gust it is. */
  wave?: number
  behind?: Path
  before?: Path
  bare?: boolean
}
/** Somebody 154 high, or 110 on a stool, whose coat and hair the wind has got hold of. */
function folk(p: Print, o: Folk): void {
  const { coat, legs, look = 0, mouth = 'smile', hair = C.black, wave = 0, sits } = o
  const up = sits ? -44 : 0
  const Y = (y: number): number => y - up
  const sleeve = o.bare ? C.skin : coat
  if (o.long) p.fill(hair, ribbon(blown(6, Y(-146), 52, wave, -4, 5), 17, true), 0)
  if (o.behind) arm(p, o.behind, sleeve, 8)
  // The tail of the coat flies out behind.
  p.shape(coat, curve([[8, Y(-88)], [30, Y(-84 + Math.sin(wave) * 4)], [42, Y(-74 + Math.sin(wave + 1) * 6)], [27, Y(-68)], [12, Y(-62)]], true, 5), 2)
  if (sits) {
    const s = sits
    p.shape(legs, curve([[-s * 15, -16], [-s * 15, -30], [s * 10, -36], [s * 34, -34], [s * 36, -24], [s * 33, -8], [s * 22, -8], [s * 21, -20], [s * 2, -17]], true, 4), 2.2)
      .shape(o.shoes ?? '#c9604a', rect(s * 29 - 9, -8, 19, 6, 2), 1.6)
  } else for (const s of [-1, 1]) p.shape(legs, curve([[s * 9 - 9, -72], [s * 9 + 9, -72], [s * 9 + 11, -40], [s * 9 + 12, -12], [s * 9 - 5, -12], [s * 9 - 7, -40]], true, 3), 2.2)
    .shape(C.skin, rect(s * 9 - 2, -12, 7, 8, 1), 1.5).shape(o.shoes ?? '#c9604a', rect(s * 9 - 6, -5, 16, 5, 2), 1.6)
  p.shape(coat, curve([[-19, Y(-64)], [-19, Y(-106)], [-11, Y(-124)], [11, Y(-124)], [19, Y(-106)], [20, Y(-64)]], true, 5), 2.4)
  if (o.dots) for (const [x, y] of [[-12, -76], [3, -84], [13, -72], [-9, -98], [9, -106], [-3, -114], [14, -92], [31, -77]] as const) p.dot(x, Y(y), 2.6, o.dots)
  head(p, look * 2, Y(-139), 15, look, mouth, hair)
  if (o.scarf) p.shape(o.scarf, ribbon(blown(6, Y(-122), 58, wave + 0.6, -5, 6), 12, true), 1.8)
    .shape(o.scarf, curve([[-13, Y(-127)], [0, Y(-122)], [13, Y(-127)], [12, Y(-118)], [0, Y(-114)], [-12, Y(-118)]], true, 4), 1.7)
  if (o.before) arm(p, o.before, sleeve, 8)
}

/** Somebody far away: 14 high, with a scarf or a hat that has had enough of standing still. */
function tiny(p: Print, x: number, y: number, h: number, coat: string, flag?: string, seed = 0): void {
  p.fill(KEY, [[x - h * 0.12, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.12, y]], 0)
  p.fill(coat, curve([[x - h * 0.17, y - h * 0.3], [x - h * 0.18, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.18, y - h * 0.68], [x + h * 0.36, y - h * 0.34]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.125, C.skin).dot(x + h * 0.02, y - h * 0.95, h * 0.11, '#2a2230')
  if (flag) p.fill(flag, ribbon(blown(x, y - h * 0.74, h * 0.8, seed, -h * 0.12, h * 0.09), h * 0.17, true), 0)
}

// The waist of the wind ----------------------------------------------------------------------------

const up = (points: readonly (readonly [number, number])[]): Pt[] => points.map(([x, h]): Pt => [x, -h])
const CREST_LEFT = curve(up([[-376, -4], [-362, 26], [-342, 58], [-322, 78], [-306, 112], [-284, 140], [-266, 184], [-246, 208], [-222, 222], [-196, 218], [-176, 200], [-160, 170], [-140, 150]]),
  false, 5)
const ARM_LEFT: Path = [...CREST_LEFT, ...curve(up([[-140, 150], [-120, 124], [-126, 100], [-112, 74], [-122, 46], [-108, 22], [-116, -6]]), false, 4), [-250, 6]]
const CREST_RIGHT = curve(up([[-22, 146], [-4, 178], [8, 214], [16, 252], [30, 290], [44, 322], [64, 344], [90, 354], [120, 350], [146, 328], [166, 294], [192, 264], [218, 248], [240, 214], [262, 182],
  [284, 134], [310, 104], [332, 62], [354, 30], [372, -4]]), false, 5)
const ARM_RIGHT: Path = [...CREST_RIGHT, [230, 8], [120, 6], ...curve(up([[70, -4], [54, 14], [62, 34], [40, 56], [44, 80], [20, 100], [10, 122], [-22, 146]]), false, 4)]
const BACK: Path = [...curve(up([[-180, 176], [-150, 160], [-118, 150], [-88, 142], [-58, 140], [-30, 146], [10, 160]]), false, 5), [90, -20], [90, 8], [-190, 8], [-190, -120]]
/** Half a moon: from the middle of the sea wall one sees it lying down. The sand is broader on the right, where the morning gets in. */
const moon = (rx: number, ry: number, dx = 0, dy = 6): Pt[] => oval(-36 + dx, dy, rx, ry, Math.PI, Math.PI * 2)
const BEACH: Path = moon(142, 72, 7)
const COVE: Path = moon(132, 54, -5)

/**
 * Bare rock: columns that lean on one another from the crest to the surf, each with a side in the sun and one away from it. `dusk` is
 * where the hill turns away from the morning altogether.
 */
function crag(p: Print, area: Path, spines: readonly (readonly [spine: Path, sun: number, shade: number])[], dusk: Path, seed: number): void {
  p.block(ROCK.warm, area, 0.3)
  p.inside(area, () => {
    p.fill(ROCK.shade, dusk, 0)
    const n = 18
    for (const [k, [knots, sun, shade]] of spines.entries()) {
      const fine = curve(knots, false, 7).map(([x, y], i): Pt => [x + (hash(i * 3.1 + k * 17 + seed) - 0.5) * 8, y])
      const wide = (w: number, s: number, i: number): number => s * w * (0.42 + 0.58 * Math.min(1, (i / fine.length) * 2.2)) * (0.72 + hash(Math.floor(i / 2.4) * 5.3 + k * 11 + seed + s) * 0.6)
      const right = fine.map(([x, y], i): Pt => [x + wide(shade, 1, i), y + 4])
      const left = fine.map(([x, y], i): Pt => [x - wide(sun, 1, i + 3), y + 2])
      const mid = fine.reduce((s, [x]) => s + x, 0) / fine.length
      const away = mid > dusk[0]![0] + 26
      p.fill(away ? ROCK.deep : ROCK.mid, [...fine, ...right.reverse()], 0)
      p.fill(away ? blend(ROCK.shade, ROCK.mid, 0.55) : ROCK.lit, [...fine, ...left.reverse()], 0)
      // Cracks across it, every one leaning the same way: that is how this coast was folded.
      for (let i = 2; i < n; i++) {
        const [x, y] = fine[Math.floor((i / n) * (fine.length - 1))]!
        const long = sun * (0.3 + hash(i * 7 + k * 3 + seed) * 0.7)
        if (hash(i + k * 9 + seed) < 0.38) continue
        p.fill(away ? ROCK.deep : hash(i * 2 + k) < 0.5 ? ROCK.warm : ROCK.mid, [[x, y], [x - long, y + long * 0.22 - 2], [x - long * 0.86, y + long * 0.22 + 1.4], [x + 1, y + 3 + hash(i) * 3]], 0)
      }
    }
  })
}

/** Grass over the top of it, as far down as the salt lets it, and all of it combed one way. */
function turf(p: Print, crest: Path, area: Path, deep: number, dusk: number, seed: number): void {
  const [from, to] = [crest[0]![0], crest.at(-1)![0]]
  const n = Math.round((to - from) / 13)
  const edge = (share: number, wild: number): Pt[] => curve(Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = from + ((to - from) * i) / n
    const y = heightAt(crest, x)
    const tongue = 0.55 + 0.45 * Math.sin(x * 0.061 + seed) * Math.sin(x * 0.023 + seed * 2) + (hash(i + seed * 7) - 0.5) * wild
    return [x + 3, y + 5 + Math.min(deep, -y * 0.62) * share * Math.max(0.12, tongue)]
  }), false, 3)
  p.inside(area, () => {
    const all = [...crest, ...edge(1, 0.55).reverse()]
    p.fill(GRASS.deep, all.map(([x, y], i): Pt => (i < crest.length ? [x, y] : [x + 2, y + 5])), 0)
    p.fill(GRASS.mid, all, 0)
    p.fill(GRASS.leaf, [...crest, ...edge(0.72, 0.7).reverse()].filter(([x]) => x < dusk + 26), 0)
    p.fill(GRASS.lit, [...crest, ...edge(0.36, 0.9).reverse()].filter(([x]) => x < dusk), 0)
    p.fill(GRASS.shade, [[dusk + 30, heightAt(crest, dusk + 30)], ...crest.filter(([x]) => x > dusk + 30), ...edge(0.6, 0.8).filter(([x]) => x > dusk + 18).reverse()], 0)
    const blades = (many: number, colour: string, a: number, b: number): void => void p.lines(Array.from({ length: many }, (_, i): Path => {
      const x = a + (b - a) * hash(i * 3.7 + seed)
      const y = heightAt(crest, x) + 8 + hash(i * 1.9 + seed) * Math.min(deep, -heightAt(crest, x) * 0.6) * 0.62
      return [[x, y], [x + 5, y - 4], [x + 12, y - 4.6]]
    }), 1.1, colour)
    blades(Math.round((dusk - from) / 5), '#dfe08c', from + 14, dusk)
    blades(Math.round((dusk - from) / 7), GRASS.mid, from + 14, dusk + 20)
    blades(Math.round((to - dusk) / 9), GRASS.leaf, dusk + 30, to - 26)
  })
}

/** The way along the cliff: halfway up, from one arm to the other, and up to the lookout. In brick red and white, like all of its photographs. */
const WALK: Path = up([[-300, 70], [-276, 92], [-250, 104], [-226, 126], [-198, 132], [-172, 122], [-146, 110], [-122, 104], [-96, 108], [-66, 112], [-36, 108], [-8, 112], [18, 128], [48, 132], [80, 122],
  [112, 128], [142, 120], [172, 100], [204, 96], [236, 80], [268, 70], [296, 54]])
const STAIRS: readonly Path[] = [up([[48, 132], [74, 156], [104, 172], [128, 190]]), up([[128, 190], [98, 210], [66, 220], [50, 236]]), up([[50, 236], [74, 258], [104, 268], [124, 286]]),
  up([[124, 286], [102, 304], [84, 312], [78, 330]]), up([[-198, 132], [-216, 152], [-206, 172], [-222, 190], [-214, 210]])]

function walk(p: Print): void {
  const way = curve(WALK, false, 7)
  // The wall under it, then the way itself, then a rail.
  p.fill('#8a4f45', [...way.map(([x, y]): Pt => [x, y - 1]), ...way.map(([x, y], i): Pt => [x, y + 7 + hash(i * 3) * 3]).reverse()], 0)
  p.fill('#d9785a', [...way.map(([x, y]): Pt => [x, y - 4]), ...way.map(([x, y]): Pt => [x, y + 2]).reverse()], 0)
  p.fill('#fbe9cf', [...way.map(([x, y]): Pt => [x, y + 1]), ...way.map(([x, y]): Pt => [x, y + 2.6]).reverse()], 0)
  for (const flight of STAIRS) {
    const steps = curve(flight, false, 8)
    p.fill('#8a4f45', [...steps.map(([x, y]): Pt => [x - 1, y - 2]), ...steps.map(([x, y]): Pt => [x + 1, y + 6]).reverse()], 0)
    p.fill('#e59a74', [...steps.map(([x, y]): Pt => [x, y - 4]), ...steps.map(([x, y]): Pt => [x, y + 2.6]).reverse()], 0)
    p.lines(steps.map(([x, y]): Path => [[x, y - 4], [x + 0.6, y + 2.6]]), 0.9, '#a9543f')
  }
}
function rails(p: Print): void {
  for (const [i, path] of [WALK, ...STAIRS].entries()) {
    const line = curve(path, false, 8)
    const posts: Pt[] = []
    let gone = 99
    line.forEach(([x, y], k) => {
      if (k) gone += Math.hypot(x - line[k - 1]![0], y - line[k - 1]![1])
      if (gone > 8) { posts.push([x, y + 2]); gone = 0 }
    })
    for (const [x, y] of posts) p.fill('#fff6e2', rect(x - 0.7, y - 8.6, 1.5, 8.6, 0), 0)
    p.line(line.map(([x, y]): Pt => [x, y - 6.6]), 1.7, i ? '#fff6e2' : '#d2452f').line(line.map(([x, y]): Pt => [x, y - 3.4]), 0.9, '#fff6e2')
  }
}

/** Blocks that have come down, in the order in which they did. */
const BLOCKS = [[-352, 2, 15], [-318, 6, 20], [-282, 4, 14], [-240, 8, 22], [-196, 6, 16], [-160, 8, 21], [-128, 6, 13], [58, 2, 14], [76, 8, 23], [112, 6, 15], [146, 10, 24], [186, 6, 16],
  [218, 9, 20], [258, 5, 15], [292, 8, 22], [330, 4, 16], [360, 5, 12]] as const

const cove: Cut = {
  w: 768, h: 372, under: 16,
  draw(p) {
    // The hollow behind the beach, with the light on its right.
    p.block(GRASS.leaf, BACK, 0.3)
    p.inside(BACK, () => {
      p.fill(GRASS.mid, curve(up([[-190, 190], [-120, 160], [-92, 132], [-104, 104], [-76, 82], [-84, 60], [-190, 40]]), true, 5), 0)
      p.fill(GRASS.lit, curve(up([[-52, 150], [-20, 150], [16, 164], [14, 124], [-10, 114], [-24, 130], [-44, 128]]), true, 5), 0)
      // Gullies, and the rock that looks out between them.
      for (const [x, h, w, tall] of [[-104, 104, 30, 44], [-66, 98, 22, 34], [-34, 104, 30, 46], [6, 100, 26, 44], [30, 92, 24, 40]] as const) {
        const face = curve(up([[x - w * 0.5, h - tall], [x - w * 0.56, h - tall * 0.5], [x - w * 0.2, h], [x + w * 0.24, h - tall * 0.1], [x + w * 0.5, h - tall * 0.5], [x + w * 0.62, h - tall]]), true, 4)
        p.fill(ROCK.mid, face, 0).inside(face, () => p.fill(ROCK.lit, curve(up([[x - w, h - tall], [x - w * 0.6, h + 4], [x + w * 0.02, h + 4], [x + w * 0.12, h - tall * 0.5], [x, h - tall]]), true, 4), 0))
      }
      p.lines(Array.from({ length: 26 }, (_, i): Path => { const [x, y] = [-112 + i * 4.8, -124 - hash(i) * 26]; return [[x, y], [x + 5, y - 4], [x + 12, y - 4]] }), 1.1, '#dfe08c')
    })
    p.wash([[0, SAND.shade], [0.2, SAND.lit], [1, SAND.mid]], BEACH, [0, -68], [0, 0], 0.15)
    p.wash([[0, SEA.pale], [0.2, SEA.shoal], [0.56, SEA.blue], [1, SEA.deep]], [...COVE, [92, 12], [-172, 12]], [-46, -48], [-30, 4], 0.15)
    p.inside(COVE, () => {
      for (const [k, w, a] of [[0.97, 3.4, 1], [0.84, 1.9, 0.75], [0.68, 1.4, 0.5]] as const) p.faint(a, () => p.fill(SEA.foam, ribbon(moon(132 * k, 54 * k, -5).filter((_, i) => i % 6 === 0)
        .map(([x, y], i): Pt => [x, y + Math.sin(i * 2.1) * 1.2]), w), 0))
      for (let i = 0; i < 16; i++) p.lens(-120 + hash(i * 3) * 170, -34 + hash(i * 5) * 36, 12 + hash(i) * 16, 1.4, i % 3 ? '#7fd0d0' : SEA.foam, 0.6)
    })
    // Baskets, pulled up as far as they will go.
    for (const [x, y, r] of [[-74, -56, 6], [-62, -58, 6], [2, -58, 6.4], [16, -54, 6.6], [27, -49, 6.8]] as const) p.fill('#7a4a30', oval(x, y - 1, r, r * 0.62, Math.PI, Math.PI * 2), 0).fill(BASKET.lit, oval(x - r * 0.2, y - 1.6, r * 0.66, r * 0.44, Math.PI, Math.PI * 2), 0)
    for (const [i, [x, y, c]] of ([[-44, -59, '#d2452f'], [-38, -59, '#f4ead2'], [-12, -60, '#3f6fa8']] as const).entries()) tiny(p, x, y + 3, 9, c, i ? undefined : '#f0c04a', i)
    crag(p, ARM_LEFT, [
      [up([[-300, 116], [-306, 80], [-318, 40], [-320, -6]]), 20, 17], [up([[-262, 186], [-268, 140], [-256, 96], [-276, 44], [-272, -6]]), 25, 18],
      [up([[-224, 220], [-216, 170], [-230, 120], [-216, 60], [-228, -6]]), 25, 20], [up([[-184, 206], [-174, 160], [-186, 108], [-170, 54], [-178, -6]]), 20, 18],
      [up([[-146, 154], [-138, 116], [-148, 74], [-134, 36], [-138, -6]]), 17, 20],
    ], [[-196, -230], ...curve(up([[-196, 222], [-186, 180], [-204, 130], [-184, 80], [-198, 30], [-190, -10]]), false, 5), [-90, 10], [-90, -230]], 3)
    turf(p, CREST_LEFT, ARM_LEFT, 92, -200, 2)
    crag(p, ARM_RIGHT, [
      [up([[4, 200], [14, 150], [2, 116], [30, 74], [40, 40], [58, -6]]), 15, 12], [up([[34, 296], [24, 240], [40, 180], [30, 130], [58, 80], [60, 40], [82, -6]]), 22, 17],
      [up([[70, 344], [62, 280], [78, 220], [68, 160], [92, 100], [90, 50], [112, -6]]), 25, 19], [up([[112, 350], [122, 290], [108, 226], [130, 160], [122, 100], [142, 50], [148, -6]]), 25, 19],
      [up([[160, 300], [168, 240], [156, 180], [178, 120], [172, 60], [186, -6]]), 24, 22], [up([[208, 250], [202, 200], [218, 150], [208, 90], [226, 40], [224, -6]]), 24, 22],
      [up([[250, 196], [246, 150], [262, 100], [256, 50], [268, -6]]), 22, 20], [up([[296, 112], [292, 76], [306, 40], [304, -6]]), 20, 18], [up([[338, 50], [336, 24], [344, -6]]), 16, 14],
    ], [[146, -330], ...curve(up([[146, 330], [156, 276], [136, 214], [160, 150], [142, 92], [168, 40], [162, -10]]), false, 5), [390, 10], [390, -330]], 9)
    turf(p, CREST_RIGHT, ARM_RIGHT, 126, 138, 5)
    // The sun gets hold of the edge that faces it.
    p.fill('#fff0c0', ribbon(CREST_RIGHT.slice(4, 42).filter((_, i) => i % 4 === 0), 3), 0).fill('#fff0c0', ribbon(CREST_LEFT.slice(8, 44).filter((_, i) => i % 4 === 0), 2.6), 0)
    walk(p)
    // A lookout with a floor of planks.
    p.fill('#8a4f45', [[58, -334], [112, -334], [106, -326], [66, -326]], 0).fill('#e59a74', rect(56, -339, 58, 6, 0), 0)
    p.lines([[[66, -330], [62, -318]], [[104, -330], [110, -318]]], 2, '#8a4f45')
    for (const [x, h, r] of BLOCKS) {
      const shape = curve([[x - r, h], [x - r * 0.9, h - r * 0.5], [x - r * 0.3, h - r * 0.95], [x + r * 0.5, h - r * 0.8], [x + r, h - r * 0.2], [x + r * 0.94, h]], true, 3)
      p.fill(ROCK.shade, shape, 0).inside(shape, () => p.fill(x > 150 ? ROCK.mid : ROCK.lit, curve([[x - r * 1.1, h], [x - r, h - r], [x + r * 0.2, h - r * 1.1], [x + r * 0.05, h - r * 0.5], [x - r * 0.3, h]], true, 3), 0))
    }
    // They have come for one photograph with everybody's hair in place. There is no such photograph.
    for (const [i, [x, y, coat, flag]] of ([[-282, 86, '#f4ead2', '#d2452f'], [-236, 118, '#e8b23a', undefined], [-210, 132, '#c94a5c', '#fff3d6'], [-134, 106, '#3f6fa8', '#f0c04a'],
      [-84, 109, '#f4ead2', '#e0557a'], [-72, 111, '#d2452f', undefined], [-22, 110, '#e8b23a', '#3f9aa8'], [36, 131, '#f4ead2', '#d2452f'], [94, 124, '#c94a5c', '#f4ead2'],
      [104, 126, '#3f6fa8', undefined], [186, 98, '#f4ead2', '#e8b23a'], [246, 76, '#d2452f', '#fff3d6'], [88, 163, '#e8b23a', '#d2452f'], [84, 214, '#f4ead2', '#3f6fa8'], [92, 263, '#d2452f', '#f0c04a'],
      [-213, 160, '#f4ead2', '#d2452f']] as const).entries()) tiny(p, x, -y, 15, coat, flag, i * 1.3)
    for (const [i, [x, coat, flag]] of ([[66, '#d2452f', '#fff3d6'], [77, '#f4ead2', '#e8b23a'], [90, '#3f6fa8', '#e0557a'], [103, '#e8b23a', '#fff3d6']] as const).entries()) tiny(p, x, -339, 16, coat, flag, i * 2)
    rails(p)
    for (let x = 57; x <= 113; x += 8) p.fill('#fff6e2', rect(x, -348, 1.5, 9, 0), 0)
    p.line([[56, -348], [115, -348]], 1.8, '#d2452f')
  },
}

/** The surf at the feet of both arms, and one line of it that runs up the sand. */
const surf = ({ g, time }: Live): void => {
  g.fillStyle = SEA.foam
  for (const [from, to, seed] of [[-366, -112, 3], [56, 366, 8]] as const) {
    const n = Math.round((to - from) / 17)
    g.beginPath()
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + i * 17 - 5, from + (i + 1) * 17 + 6 + hash(i + seed) * 8]
      const swell = 0.5 + 0.5 * Math.sin(time * 1.4 + i * 0.7 + seed) * Math.sin(time * 0.5 + i * 0.21)
      const tall = (hash(i * 5 + seed) > 0.74 ? 5 + 15 * swell ** 2 : 3 + 3.4 * swell) * Math.min(1, (i + 0.4) / 2, (n - 0.6 - i) / 2)
      const y = 10 + Math.sin(i * 1.9 + seed) * 2.4
      // It leaps up on the left, where it comes from, and is blown over to the right.
      g.moveTo(a, y)
      g.bezierCurveTo(a + 2, y - tall, a + 9, y - tall * 1.5, a + 15 + tall * 0.6, y - tall * 0.9)
      g.quadraticCurveTo(b - 6, y - tall * 0.4, b, y)
      g.quadraticCurveTo((a + b) / 2, y + 3, a, y)
    }
    g.fill()
  }
  g.lineWidth = 2.4
  g.strokeStyle = SEA.foam
  g.lineCap = 'round'
  const lap = 0.5 + 0.5 * Math.sin(time * 0.8)
  g.globalAlpha = 0.5 + lap * 0.4
  g.beginPath()
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * (0.69 - (i / 24) * 0.38)
    const [x, y] = [-41 + Math.cos(a) * (128 + lap * 5), 6 - Math.sin(a) * (51 + lap * 6) + Math.sin(i * 1.3 + time) * 1.1]
    i ? g.lineTo(x, y) : g.moveTo(x, y)
  }
  g.stroke()
  g.globalAlpha = 1
}

// Far away ------------------------------------------------------------------------------------------

/** One of the windmills on the dunes of Nhơn Hội. This is the easiest job they could have found. */
const windmill = (high: number, seed: number, haze: number) => ({ g, time }: Live): void => {
  const [light, dark] = [blend('#fffdf4', '#a9cfd6', haze), blend('#a9bfcc', '#a9cfd6', haze)]
  g.fillStyle = light
  g.beginPath()
  g.moveTo(-3, 0)
  g.lineTo(-1.5, -high)
  g.lineTo(1.5, -high)
  g.lineTo(3.4, 0)
  g.fill()
  g.fillStyle = dark
  g.beginPath()
  g.moveTo(0.6, 0)
  g.lineTo(0.5, -high)
  g.lineTo(1.5, -high)
  g.lineTo(3.4, 0)
  g.fill()
  const long = high * 0.37
  g.translate(0, -high)
  g.fillStyle = light
  for (let i = 0; i < 3; i++) {
    const a = time * 1.15 + seed + (i * Math.PI * 2) / 3
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const at = (u: number, v: number): readonly [number, number] => [u * c - v * s, u * s + v * c]
    g.beginPath()
    for (const [u, v] of [[0, -1.4], [long * 0.2, -3], [long, -0.5], [long, 0.5], [long * 0.2, 1.4], [0, 1.4]] as const) g.lineTo(...at(u, v))
    g.fill()
  }
  g.beginPath()
  g.arc(0, 0, 3.2, 0, 7)
  g.fill()
}

const dunes: Cut = {
  // What the windmills stand on.
  w: 900, h: 92, sharp: 0.5,
  draw(p) {
    for (const [seed, h, colour] of [[4, 84, '#a9cdc4'], [9, 54, '#c3d6b4']] as const) {
      const line = ridge(900, h, seed, 4, 0.25)
      p.block(colour, line, 0.3)
      p.inside(line, () => p.wash([[0, HAZE + '00'], [1, HAZE + 'e8']], [[-450, -h * 0.7], [450, -h * 0.7], [450, 4], [-450, 4]], undefined, undefined, 0))
    }
  },
}

const buddha: Cut = {
  // He sits on the mountain at Ông Núi, sixty-nine metres high without his lotus, looks out over the sea, and is the only one here whose robe does not move.
  w: 360, h: 232, sharp: 0.78,
  draw(p) {
    const hill = curve(up([[-180, 0], [-146, 26], [-112, 56], [-84, 84], [-52, 102], [-30, 108], [34, 108], [60, 94], [88, 64], [118, 42], [150, 18], [180, 0]]), false, 5)
    p.block('#7fae9f', hill, 0.3)
    p.inside(hill, () => {
      p.fill('#a5c8a0', curve(up([[-190, 0], [-110, 66], [-46, 118], [-6, 114], [-22, 86], [2, 62], [-18, 36], [0, -6]]), true, 5), 0)
      // More than six hundred steps, in four flights.
      p.line(curve(up([[0, 108], [-4, 92], [6, 76], [-4, 58], [4, 40], [-6, 26]]), false, 6), 2, '#d3e2c4')
      p.wash([[0, HAZE + '00'], [1, HAZE + 'f0']], [[-184, -74], [184, -74], [184, 4], [-184, 4]], undefined, undefined, 0)
    })
    const [light, shade, line] = ['#fffcf2', '#b4cdd2', '#8fb0ba']
    p.at(2, -106, () => {
      p.fill(shade, rect(-40, -10, 80, 12, 0), 0).fill(light, rect(-40, -10, 48, 12, 0), 0)
      // The lotus, then the knees, then all the rest of him.
      for (let i = -4; i <= 4; i++) p.fill(i > 0 ? shade : light, curve([[i * 9 - 7, -9], [i * 9.4 - 7, -17], [i * 9.8, -23], [i * 9.4 + 7, -17], [i * 9 + 7, -9]], true, 4), 0).line(curve([[i * 9 - 6, -10], [i * 9.8, -22], [i * 9 + 6, -10]], false, 4), 0.8, line)
      const knees = curve([[-40, -20], [-41, -29], [-30, -36], [-10, -37], [10, -37], [30, -36], [41, -29], [40, -20], [0, -16]], true, 5)
      const body = curve([[-24, -30], [-25, -52], [-19, -68], [-8, -75], [8, -75], [19, -68], [25, -52], [24, -30]], true, 5)
      for (const part of [body, knees]) p.fill(light, part, 0).inside(part, () => p.fill(shade, curve([[12, -80], [7, -62], [15, -48], [8, -36], [16, -26], [10, -14], [50, -14], [50, -80]], true, 5), 0))
      p.lines([curve([[-17, -66], [-2, -52], [2, -38]], false, 4), curve([[-24, -40], [-10, -34], [10, -34], [24, -40]], false, 4), curve([[-36, -25], [-6, -27], [20, -21]], false, 4), curve([[-7, -36], [0, -33], [8, -36]], false, 3)], 1.2, line)
      p.fill(light, rect(-5, -80, 10, 8, 2), 0).fill(light, oval(0, -87, 10, 11.4), 0).fill(shade, curve([[3, -98], [6, -88], [3, -76], [8, -79], [10.6, -88], [8, -95]], true, 4), 0)
      p.fill(line, curve([[-10, -88], [-8.6, -97], [0, -101], [8.6, -97], [10, -88], [6, -94], [-6, -94]], true, 4), 0).fill(line, oval(0, -101, 4.4, 4.4), 0)
    })
  },
}

const kyco: Cut = {
  // Kỳ Co, round the corner: the sea in two blues, and a beach that is wasted on people who only have five minutes.
  w: 380, h: 146, under: 16, sharp: 0.76,
  draw(p) {
    const cliff = curve(up([[-190, 0], [-176, 30], [-150, 52], [-120, 88], [-88, 116], [-50, 128], [-10, 116], [26, 122], [62, 104], [96, 76], [130, 66], [160, 34], [190, 0]]), false, 5)
    p.block('#79a87a', cliff, 0.3)
    p.inside(cliff, () => {
      p.fill('#a9c47a', curve(up([[-190, 0], [-150, 60], [-90, 124], [-46, 134], [-58, 100], [-36, 74], [-60, 40], [-40, -4]]), true, 5), 0).fill('#b8cc80', curve(up([[0, 116], [30, 128], [66, 106], [52, 78],
        [70, 50], [30, 60]]), true, 5), 0)
      for (const [x, w, h] of [[-150, 30, 44], [-112, 34, 62], [-70, 32, 50], [-28, 36, 66], [20, 34, 54], [66, 36, 60], [110, 34, 44], [150, 26, 30]] as const) {
        const face = curve(up([[x - w * 0.6, -4], [x - w * 0.5, h * 0.6], [x - w * 0.1, h], [x + w * 0.4, h * 0.78], [x + w * 0.6, h * 0.3], [x + w * 0.6, -4]]), true, 4)
        p.fill('#a57a72', face, 0).inside(face, () => p.fill(blend(ROCK.lit, HAZE, 0.2), curve(up([[x - w, -4], [x - w * 0.6, h * 1.1], [x + w * 0.05, h * 1.1], [x - w * 0.02, h * 0.6], [x + w * 0.12, h * 0.3], [x, -4]]), true, 4), 0))
      }
      p.wash([[0, HAZE + '00'], [1, HAZE + '90']], [[-190, -90], [190, -90], [190, 4], [-190, 4]], undefined, undefined, 0)
    })
    p.wash([[0, SAND.lit], [1, '#fff3cf']], curve([[-176, 3], [-150, -9], [-90, -14], [-20, -15], [60, -13], [130, -9], [172, 3], [100, 5], [0, 4], [-100, 5]], true, 5), undefined, undefined, 0.1)
    p.wash([[0, '#b9efd9'], [0.5, '#5fd0c8'], [1, '#5fd0c800']], curve([[-186, 5], [-100, 1], [0, -1], [100, 1], [186, 5], [150, 15], [0, 16], [-150, 15]], true, 5), undefined, undefined, 0)
    p.lens(-20, 3, 300, 1.4, SEA.foam, 0.9).lens(40, 8, 160, 1, SEA.foam, 0.7)
    for (const [i, [x, y, c]] of ([[-96, -4, '#d2452f'], [-84, -3, '#f4ead2'], [-30, -5, '#3f6fa8'], [18, -4, '#e8b23a'], [27, -3, '#d2452f'], [88, -4, '#f4ead2']] as const).entries()) tiny(p, x, y, 11, c, i % 2 ? '#f0c04a' : undefined, i)
    for (const [x, y] of [[-60, 8], [66, 10]] as const) p.fill('#fffdf4', [[x - 14, y - 4], [x + 13, y - 5], [x + 8, y], [x - 11, y]], 0).fill('#2f6fa8', rect(x - 5, y - 8, 9, 4, 0), 0)
  },
}

/** Clouds that have been to the hairdresser: long strands, and a curl where each of them turns over. */
const strands = (seed: number, w: number, h: number): Cut => ({
  w: w + 40, h: h + 20, under: 20, sharp: 0.6,
  draw(p) {
    const locks: readonly (readonly [x: number, y: number, long: number, r: number])[] = [[-0.5, 0.1, 0.62, 0.3], [-0.4, 0.42, 0.7, 0.42], [-0.28, 0.76, 0.52, 0.26], [0.02, 0.24, 0.42, 0.24], [0.06, 0.62, 0.34, 0.2]]
    for (const [i, [u, v, long, r]] of locks.entries()) {
      const [x, y, l, c] = [u * w, -v * h, long * w, r * h * (0.85 + hash(i + seed) * 0.4)]
      const line: Pt[] = [...Array.from({ length: 8 }, (_, k): Pt => [x + (l * k) / 8, y - Math.sin((k / 8) * 2.6 + seed + i) * h * 0.09]),
        ...Array.from({ length: 12 }, (_, k): Pt => { const a = Math.PI / 2 - (k / 11) * 5.2; const q = c * (1 - k / 15); return [x + l + Math.cos(a) * q * 1.25, y - c + Math.sin(a) * q] })]
      p.faint(0.5, () => p.fill('#cfe8ea', ribbon(line.map(([a, b]): Pt => [a + 3, b + h * 0.05]), h * 0.17), 0)).fill('#fffdf2', ribbon(line, h * 0.1), 0)
    }
  },
})

/** Gulls that stand still in the air, because they are flying as fast as they can. */
const gulls = ({ g, time }: Live): void => {
  g.strokeStyle = '#fffdf4'
  g.lineCap = 'round'
  g.lineWidth = 2.2
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const [x, y] = [(hash(i * 3.3) - 0.5) * 250 + Math.sin(time * 0.5 + i * 2) * 16, (hash(i * 5.1) - 0.5) * 100 + Math.sin(time * 0.8 + i) * 8]
    const [s, flap] = [7 + hash(i) * 5, Math.sin(time * (i % 3 ? 2 : 7) + i) * 3]
    g.moveTo(x - s, y - 2 + flap)
    g.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y)
    g.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - 2 + flap)
  }
  g.stroke()
}

// On the water --------------------------------------------------------------------------------------

/** Everything afloat has its nose in the wind. */
const trawler: Cut = {
  w: 250, h: 104, under: 14,
  draw(p) {
    const hull = [...curve([[-96, -40], [-60, -24], [0, -17], [60, -18], [92, -26]], false, 5), ...curve([[92, -26], [88, 2], [70, 9], [-52, 9], [-76, -6], [-96, -40]], false, 5)]
    p.line([[-20, -20], [-18, -90]], 2.6, KEY).line([[-18, -86], [-66, -34]], 1, KEY).line([[-18, -86], [60, -52]], 1, KEY)
    p.shape('#f7ecd2', rect(12, -58, 56, 38, 1), 1.5, KEY).fill('#b9b4ae', rect(48, -57, 19, 36, 0), 0).shape('#d2452f', rect(6, -64, 68, 7, 1), 1.4, KEY)
    for (const x of [18, 32]) p.shape('#8fc4cf', rect(x, -52, 10, 11, 1), 1.1, KEY)
    p.shape('#2f7fb8', hull, 1.7, KEY).inside(hull, () => p.fill('#1f5a8c', curve([[20, -24], [10, -8], [24, 12], [100, 12], [100, -30]], true, 4), 0).fill('#c9432f', [[-110, 1], [100, 1], [100, 12], [-110, 12]], 0)
      .line(curve([[-94, -35], [-60, -18], [0, -11], [60, -12], [92, -20]], false, 5), 2.6, '#fff3d6'))
    p.dot(-70, -15, 4.6, '#fffaf0').dot(-71, -15, 2.4, KEY).text('BĐ 3012 TS', 38, -4, 9.6, '#fff3d6')
    // Flags of the cooperative of the wind: a towel, a shirt and somebody's best trousers.
    for (const [x, c, w] of [[-14, '#e8b23a', 0.4], [-2, '#f4ead2', 2]] as const) p.shape(c, ribbon(blown(x, -76 + x * 0.4, 34, w, 2, 4), 10, true), 1.2, KEY)
    p.line(curve([[92, -22], [104, -8], [110, -6]], false, 3), 1, KEY)
    p.shape(BASKET.mid, curve([[102, -9], [104, 3], [112, 7], [120, 3], [123, -9], [112, -6]], true, 4), 1.3, KEY)
    p.lens(0, 11, 210, 2.4, SEA.foam, 0.9)
  },
}

const stowaway: Cut = {
  // How did she get the scooter in there?
  w: 64, h: 46, under: 12,
  draw(p) {
    p.at(1, -5, () => hooded(p), 0, 0.22)
    const bowl = curve([[-23, -9], [-19, 5], [-8, 9], [8, 9], [19, 5], [23, -9], [0, -5]], true, 5)
    p.shape(BASKET.mid, bowl, 1.5, KEY).lines([[[-12, -7], [-9, 7]], [[0, -5], [0, 9]], [[12, -7], [9, 7]]], 0.8, KEY).lens(0, 9, 58, 1.8, SEA.foam, 0.9)
  },
}

/** A round boat of woven bamboo: its middle at (0, 0), where it meets the water at `y` = 0. `r` is half its width. */
function basket(p: Print, r: number, back = true): Path {
  const rim = oval(0, -r * 0.34, r, r * 0.25)
  if (back) p.shape(BASKET.shade, rim, 2.4).fill('#6d4028', oval(r * 0.06, -r * 0.31, r * 0.86, r * 0.18), 0)
  return curve([[-r, -r * 0.34], [-r * 0.9, -r * 0.02], [-r * 0.56, r * 0.2], [0, r * 0.26], [r * 0.56, r * 0.2], [r * 0.9, -r * 0.02], [r, -r * 0.34], [r * 0.5, -r * 0.13], [0, -r * 0.09], [-r * 0.5, -r * 0.13]], true, 5)
}
/** Its side toward us, over whoever sits in it. */
function side(p: Print, r: number, turn = 0): void {
  const front = basket(p, r, false)
  p.fill(BASKET.mid, front, 0.5).inside(front, () => {
    p.fill(BASKET.lit, curve([[-r * 1.1, -r * 0.4], [-r * 0.2, -r * 0.2], [-r * 0.34, r * 0.04], [-r * 0.2, r * 0.3], [-r * 1.1, r * 0.3]], true, 4), 0)
    const bend = (x: number): number => Math.sqrt(Math.max(0, 1 - (x / r) ** 2))
    for (let i = -6; i <= 6; i++) {
      const x = Math.sin((i + turn) * 0.24) * r
      p.line([[x, -r * 0.34 + bend(x) * r * 0.25], [x * 0.7, r * 0.27]], 1.2, '#6b3f26')
    }
    for (const v of [0.02, 0.14]) p.line(Array.from({ length: 9 }, (_, i): Pt => { const x = (i / 4 - 1) * r * 0.98; return [x, -r * 0.2 + v * r + bend(x) * r * 0.24] }), 1.2, '#6b3f26')
  }).line(front, 2.4, C.black, true)
}
const rings = (p: Print, y: number, r: number): void => {
  for (const [w, dy, a] of [[2.5, 0, 0.9], [3.1, 6, 0.55]] as const) p.lens(0, y + dy, r * w, 2.6, SEA.foam, a)
}

/** The world champion of turning round in a basket boat, from all four sides. */
const whirl = (turn: 0 | 1 | 2 | 3): Cut => ({
  w: 176, h: 82, under: 30,
  draw(p) {
    // The water goes round with it.
    p.faint(0.8, () => p.lines([0, 1, 2].map((i): Path => oval(0, 10, 58 + i * 11, 13 + i * 3.4, i * 2 + turn * 1.57, i * 2 + turn * 1.57 + 2.6)), 2.6, SEA.foam))
    basket(p, 44)
    const [look, face] = [[0, 1, 0, -1][turn]!, turn !== 2]
    limb(p, [[-9, -34], [-26, -43], [-42 + turn * 2, -52]], C.skin, 5.4)
    limb(p, [[9, -34], [27, -46], [42, -44 - turn * 3]], C.skin, 5.4)
    for (const [x, y] of [[-42 + turn * 2, -52], [42, -44 - turn * 3]] as const) p.dot(x, y, 5).dot(x, y, 3.4, C.skin)
    p.shape('#e8a22f', curve([[-12, -6], [-13, -28], [-7, -40], [7, -40], [13, -28], [12, -6]], true, 4), 2.2)
    p.fill('#fff6e2', rect(-12.4, -27, 25, 5, 0), 0).line([[-12, -27], [12, -27]], 1).line([[-12, -22], [12, -22]], 1)
    if (face) head(p, look * 2, -53, 12, look, 'laugh')
    else {
      p.shape(C.skin, oval(0, -53, 11.4, 12), 2).fill(C.black, curve([[-12, -50], [-12, -60], [-4, -67], [5, -66], [12, -59], [12, -50], [6, -44], [-6, -44]], true, 4), 0)
      p.dot(0, -57, 1.6, C.skin)
    }
    p.fill(C.black, ribbon(blown(2, -64, 16, turn, -6, 2), 6, true), 0)
    side(p, 44, turn * 0.5)
    rings(p, 12, 42)
  },
})

/** The tree goes to the island by boat, like every year. It has been told to hold on. */
const ferryman = (pull: 0 | 1): Cut => ({
  w: 180, h: 80, under: 28,
  draw(p) {
    basket(p, 52)
    // Yellow apricot for Grandmother, tied in with a scarf.
    p.shape('#b5502c', [[16, -30], [40, -30], [37, -8], [19, -8]], 1.8)
    p.lines([curve([[28, -30], [30, -46], [42, -62]], false, 4), curve([[29, -40], [44, -48], [56, -50]], false, 4), curve([[28, -36], [24, -52], [32, -68]], false, 4)], 2.4)
    for (let i = 0; i < 20; i++) {
      const [a, d] = [i * 2.4, Math.sqrt((i + 0.5) / 20) * 21]
      p.dot(40 + Math.cos(a) * d * 1.15, -56 + Math.sin(a) * d * 0.7, 3.6, C.black).dot(40 + Math.cos(a) * d * 1.15, -56 + Math.sin(a) * d * 0.7, 2.7, i % 4 ? '#ffd23f' : '#fff0a0')
    }
    const oar: Path = pull ? [[-24, -38], [-48, -16], [-66, 14]] : [[-20, -44], [-46, -26], [-74, 4]]
    p.line(oar, 5.6).line(oar, 3, '#dba55c').at(oar[2]![0], oar[2]![1], () => p.shape('#dba55c', oval(-2, 4, 6, 10), 1.8), 0.7)
    p.shape('#3f8f86', curve([[-26, -10], [-27, -30], [-19, -41], [-5, -41], [3, -30], [2, -10]], true, 4), 2.2)
    arm(p, [[-21, -34], [-32, -28], [oar[0]![0] - 6, oar[0]![1] + 8]], '#3f8f86', 6)
    arm(p, [[-4, -35], [-6, -24], [oar[0]![0] + 2, oar[0]![1] + 2]], '#3f8f86', 6)
    head(p, -13, -51, 10.4, pull ? -0.6 : -0.9)
    // The strap is the most important part of a hat.
    p.line(curve([[-22, -55], [-19, -40], [-5, -42], [-3, -55]], false, 4), 1.6, '#d2452f')
    nonLa(p, -13, -57, 22, 0.1)
    side(p, 52, pull * 0.3)
    rings(p, 14, 50)
  },
})

const moored: Cut = {
  // Two of them asleep on one rope, with the cat that guards them, also asleep.
  w: 250, h: 50, under: 30,
  draw(p) {
    p.line(curve([[-22, -10], [0, 2], [22, -11]], false, 4), 2.2).line(curve([[-22, -10], [0, 2], [22, -11]], false, 4), 1, '#f0d49a')
    p.at(-62, 0, () => {
      basket(p, 46)
      p.shape('#e8963a', curve([[-24, -8], [-26, -22], [-12, -30], [10, -28], [24, -20], [24, -8]], true, 5), 2.1).lines([[[-8, -29], [-6, -22]], [[1, -30], [2, -23]], [[10, -28], [9, -21]]], 1.8, '#a5532a')
      p.shape('#e8963a', oval(-19, -20, 9.4, 8), 1.9).shape('#e8963a', [[-27, -25], [-27, -33], [-20, -28]], 1.5).shape('#e8963a', [[-17, -28], [-11, -32], [-11, -24]], 1.5)
        .lines([[[-24, -20], [-21, -19]], [[-17, -19], [-14, -20]]], 1.3)
      side(p, 46, 0.4)
      rings(p, 13, 44)
    })
    p.at(64, 2, () => {
      basket(p, 44)
      p.line([[-34, -34], [30, -10]], 6).line([[-34, -34], [30, -10]], 3.4, '#dba55c').at(-38, -36, () => p.shape('#dba55c', oval(0, 0, 6, 11), 1.8), 1.2)
      side(p, 44, 0.8)
      rings(p, 13, 42)
    })
  },
}

/** He throws his net, and for a moment there is a flower on the sea. This village is known for it. */
const caster = (open: boolean): Cut => ({
  w: 300, h: 104, under: 34, sharp: 0.9,
  draw(p) {
    p.at(-86, 0, () => {
      basket(p, 48)
      for (const s of [-1, 1]) limb(p, [[s * 7, -4], [s * 9, -20], [s * 7, -34]], C.skin, 7)
      p.shape('#3f5f8a', [[-14, -46], [14, -46], [15, -24], [2, -26], [0, -32], [-2, -26], [-15, -24]], 2)
      p.at(0, -44, () => {
        p.shape('#f4ead2', curve([[-13, 2], [-14, -20], [-8, -31], [8, -31], [14, -20], [13, 2]], true, 4), 2.1)
        head(p, open ? 3 : -2, -43, 11.4, open ? 1 : -0.6, open ? 'laugh' : 'smile')
        p.shape('#d2452f', curve([[-9, -46], [-8, -55], [4, -57], [14, -51], [20, -47], [8, -46]], true, 4), 1.7)
        for (const path of open ? [[[11, -26], [24, -30], [36, -34]], [[8, -24], [22, -20], [35, -22]]] as const : [[[-11, -26], [-26, -22], [-36, -10]], [[10, -26], [-4, -14], [-28, -8]]] as const) arm(p, path, '#f4ead2', 5.4)
      }, open ? 0.12 : -0.14)
      side(p, 48, 0.2)
      rings(p, 13, 46)
    })
    if (!open) return void p.shape('#e8f4ea', curve([[-128, -50], [-120, -56], [-112, -46], [-112, -20], [-120, -8], [-130, -16], [-134, -34]], true, 4), 1.9).lines([[[-122, -52], [-126, -14]], [[-116, -48], [-118, -12]], [[-131, -36], [-112, -30]]], 1)
    // It opens in the air like a skirt, with lead all round its hem.
    const [cx, cy] = [54, -57]
    const petals = Array.from({ length: 48 }, (_, i): Pt => { const a = (i / 48) * Math.PI * 2; const q = 1 + 0.07 * Math.cos(i * 1.31); return [cx + Math.cos(a) * 80 * q, cy + Math.sin(a) * 33 * q + Math.cos(a) * 6] })
    p.line(curve([[-44, -80], [-18, -88], [cx - 20, cy - 10]], false, 5), 1.8)
    p.faint(0.3, () => p.fill('#fffdf2', petals, 0))
    p.lines(Array.from({ length: 16 }, (_, i): Path => { const [x, y] = petals[i * 3]!; return curve([[cx - 14, cy - 8], [(cx + x) / 2 - 2, (cy + y) / 2 - 7], [x, y]], false, 4) }), 1, '#fffdf2')
    for (const k of [0.34, 0.58, 0.8]) p.line(petals.map(([x, y]): Pt => [cx - 14 * (1 - k) + (x - cx) * k, cy - 8 * (1 - k) + (y - cy) * k]), 0.9, '#fffdf2', true)
    p.line(petals, 2, C.black, true)
    for (let i = 0; i < 24; i++) p.dot(petals[i * 2]![0], petals[i * 2]![1] + 1.6, 2, C.black)
  },
})

const flyer: Cut = {
  // Kites are easy here. Coming down again is the difficult part.
  w: 74, h: 84, under: 6,
  draw: (p) => void p.at(-6, 0, () => folk(p, { coat: '#d2452f', legs: '#3f5f8a', look: 1, mouth: 'laugh', wave: 1, bare: true, behind: [[13, -114], [36, -112], [52, -124]], before: [[-10, -112], [14, -98], [42, -112]] }), 0, 0.48),
}
/** The kite itself, on its string, from the hand of the boy. */
const kite = ({ g, time }: Live): void => {
  const [x, y] = [176 + Math.sin(time * 0.7) * 16, -236 + Math.sin(time * 1.1 + 1) * 14]
  g.strokeStyle = '#fffaf0'
  g.lineWidth = 1.3
  g.beginPath()
  g.moveTo(18, -58)
  g.quadraticCurveTo(x * 0.62, y * 0.24, x, y)
  g.stroke()
  g.translate(x, y)
  g.rotate(-0.42 + Math.sin(time * 1.7) * 0.12)
  // Two tails first.
  for (const [s, colour] of [[-1, '#ffd23f'], [1, '#fffaf0']] as const) {
    g.strokeStyle = colour
    g.lineWidth = 4
    g.lineCap = 'round'
    g.beginPath()
    for (let i = 0; i <= 11; i++) g.lineTo(s * 3 + i * 9, 26 + i * (5 + s) + Math.sin(i * 0.8 - time * 5 + s) * i * 0.9)
    g.stroke()
  }
  for (const [colour, path] of [['#d2352a', [[0, -34], [25, -4], [0, 26], [-25, -4]]], ['#ffd23f', [[0, -34], [0, 26], [-25, -4]]], ['#fff6e2', [[0, -14], [9, -4], [0, 7], [-9, -4]]]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [a, b] of path) g.lineTo(a, b)
    g.fill()
  }
  g.strokeStyle = C.black
  g.lineWidth = 1.8
  g.beginPath()
  for (const [a, b] of [[0, -34], [25, -4], [0, 26], [-25, -4]] as const) g.lineTo(a, b)
  g.closePath()
  g.moveTo(0, -34)
  g.lineTo(0, 26)
  g.moveTo(-25, -4)
  g.lineTo(25, -4)
  g.stroke()
}

/** Rock like that of the two arms, with the tide round it, and sometimes somebody at home. */
const reef = (home: boolean): Cut => ({
  w: 210, h: 46, under: 26,
  draw(p) {
    for (const [x, y, r, h] of [[-52, 4, 40, 38], [40, 8, 50, 30], [-6, 14, 34, 24]] as const) {
      const shape = curve([[x - r, y + 6], [x - r * 0.94, y - h * 0.4], [x - r * 0.4, y - h], [x + r * 0.3, y - h * 0.86], [x + r * 0.8, y - h * 0.5], [x + r, y + 6]], true, 3)
      p.fill(ROCK.shade, shape, 0.5).inside(shape, () => {
        p.fill(ROCK.mid, curve([[x - r, y + 9], [x - r, y - h], [x + r * 0.5, y - h * 1.1], [x + r * 0.3, y - h * 0.4], [x + r * 0.5, y + 9]], true, 4), 0)
        p.fill(ROCK.lit, curve([[x - r, y + 9], [x - r, y - h], [x + r * 0.2, y - h * 1.1], [x - r * 0.1, y - h * 0.5], [x - r * 0.24, y + 9]], true, 4), 0)
        p.fill('#4f7a5a', [[x - r, y + 9], [x - r, y - 3], [x, y + 1], [x + r, y - 3], [x + r, y + 9]], 0)
      }).line(shape, 2.2, C.black, true)
      p.line([[x - r * 0.3, y - h * 0.7], [x - r * 0.16, y - h * 0.3], [x - r * 0.3, y - 2]], 1.4)
    }
    if (home) p.at(40, -21, () => p.shape('#d9694a', curve([[-10, 0], [-9, -7], [0, -10], [9, -7], [10, 0], [0, 3]], true, 4), 1.7).lines([[[-9, -2], [-16, 2]], [[-9, 0], [-15, 6]], [[9, -2], [16, 2]], [[9, 0], [15, 6]]], 1.8)
      .line([[-3, -9], [-4, -14]], 1.4).line([[3, -9], [4, -14]], 1.4).dot(-4, -15, 1.8).dot(4, -15, 1.8))
    p.lens(-20, 13, 200, 3, SEA.foam, 0.9).lens(30, 19, 150, 2.4, SEA.foam, 0.6)
  },
})

// At the roadside -----------------------------------------------------------------------------------

/** She has held on to it since the bus stop. It is a matter of who gives up first. */
const holder = (goat: boolean): Cut => ({
  w: 150, h: 186, under: 6,
  draw(p) {
    p.at(-14, 0, () => {
      folk(p, { coat: '#9a5f9c', dots: '#f6d8e6', legs: '#2f3350', shoes: '#e8b23a', look: goat ? -1 : 0.3, mouth: goat ? 'oh' : 'tight', long: true, scarf: '#e8b23a', wave: goat ? 2.2 : 0.4,
        behind: [[14, -114], [30, -132], [24, -156]] })
      nonLa(p, goat ? -1 : 2, -147, 35, goat ? 0.1 : 0.34)
      p.line(curve([[-14, -150], [-10, -124], [10, -124], [17, -146]], false, 4), 1.7, '#d2452f')
      arm(p, goat ? [[-15, -114], [-30, -100], [-26, -82]] : [[-15, -114], [-34, -126], [-26, -152]], '#9a5f9c')
      // Her shopping has already left, all but the handle.
      if (goat) p.shape('#fff6e2', curve([[-34, -80], [-20, -80], [-6, -70], [16, -72], [20, -56], [-8, -50], [-28, -58]], true, 5), 1.9).fill('#d2452f', [[-8, -70], [10, -69], [12, -60], [-6, -57]], 0)
      else p.shape('#5f8f5b', curve([[-40, -4], [-42, -28], [-24, -30], [-20, -4]], true, 3), 2).lines([[[-38, -29], [-34, -42], [-26, -30]]], 1.8)
    })
  },
})

/** From the shop to here the tree has lost two hundred kumquats and gained in lightness. */
const kumquat = (goat: boolean): Cut => ({
  w: 330, h: 190, under: 10, sharp: 0.94,
  draw(p) {
    p.at(-96, 0, () => {
      folk(p, { coat: '#4f86a8', legs: '#6b5544', look: goat ? -1 : 0.6, mouth: 'oh', wave: 1, hair: '#6f6660' })
      p.shape('#efe6cf', curve([[-13, -146], [-11, -157], [4, -160], [15, -151], [26, -146], [14, -143]], true, 4), 1.9)
      p.at(34, -76, () => {
        p.lines([curve([[0, -26], [3, -60], [14, -96]], false, 4), curve([[1, -48], [18, -68], [34, -72]], false, 4), curve([[2, -56], [-8, -78], [-3, -96]], false, 4), curve([[4, -70], [26, -88], [42, -90]], false, 4),
          curve([[1, -40], [-12, -52], [-18, -66]], false, 4)], 3, '#5a3a26')
        // What leaves there are all point to the right.
        for (const [x, y] of [[14, -96], [20, -100], [34, -72], [30, -78], [40, -90], [-3, -96], [2, -90], [-18, -66], [18, -68], [8, -80], [24, -88], [-8, -78]] as const) p.shape(hash(x) < 0.5 ? '#6f9f4a' : '#8fbb58',
          curve([[x, y], [x + 7, y - 6], [x + 17, y - 3], [x + 8, y + 2]], true, 3), 1.4)
        // The last one.
        p.shape('#f0922c', oval(33, -61, 6), 1.8)
        p.shape('#c9543f', [[-20, -28], [22, -28], [17, 6], [-15, 6]], 2.3).shape('#e07a52', rect(-23, -33, 48, 8, 1), 2).fill('#9a3a34', [[8, -24], [20, -24], [16, 5], [6, 5]], 0).text('LỘC', -1, -11, 14, '#ffe9a8')
      })
      arm(p, [[-14, -112], [-4, -84], [18, -76]], '#4f86a8').dot(56, -80, 5.6).dot(56, -80, 3.9, C.skin)
    })
    // It was a very good year for kumquats.
    for (const [x, y, r] of [[-22, -4, 6], [2, -5, 6], [22, -3, 5.6], [14, -46, 6], [40, -92, 6], [52, -30, 5.6], [70, -70, 5.8], [46, -4, 6], [72, -5, 6], [92, -118, 5.6], [150, -4, 6]] as const)
      p.shape('#f0922c', oval(x, y, r), 1.8).dot(x - 1.6, y - 2, 1.5, '#ffe08a')
    p.lines([[[6, -48], [-10, -50]], [[32, -94], [14, -97]], [[62, -72], [46, -75]], [[84, -120], [64, -122]], [[44, -32], [30, -33]]], 1.5, '#fffaf0')
    p.at(118, 0, () => {
      // And the boy next door has brought his hat.
      p.at(0, 0, () => folk(p, { coat: '#f0c84a', legs: '#3f6fa8', look: goat ? -0.9 : -0.5, mouth: 'laugh', wave: 2, bare: true, behind: [[14, -114], [24, -88], [4, -74]] }), 0, 0.72)
      p.at(-20, -58, () => {
        p.shape('#f3d9a0', [[-24, -8], [24, -8], [3, 24], [-3, 24]], 2).lines([[[-12, -8], [-1, 22]], [[12, -8], [1, 22]]], 1)
        for (const [x, y] of [[-12, -11], [0, -13], [12, -11], [-6, -19], [7, -19]] as const) p.shape('#f0922c', oval(x, y, 6), 1.6)
      })
      arm(p, [[-10, -82], [-32, -76], [-42, -62]], C.skin, 6)
    })
  },
})

/** One piece of washing: pinned to the line with one side, and the rest of it on its way to Quảng Ngãi. */
const pinned = (p: Print, x: number, y: number, high: number, long: number, colour: string, wave: number, more?: (at: (u: number, v: number) => Pt) => void): void => {
  const at = (u: number, v: number): Pt => [x + long * u, y + v * high * (1 - u * 0.12) + long * 0.12 * u + Math.sin(u * 4.4 - wave) * 8 * u]
  const edge = (v: number): Pt[] => Array.from({ length: 9 }, (_, i) => at(i / 8, v))
  p.shape(colour, [...edge(0), ...edge(1).reverse()], 2.1)
  p.inside([...edge(0), ...edge(1).reverse()], () => more?.(at))
  p.line([...edge(0), ...edge(1).reverse()], 2.1, C.black, true)
  p.shape('#e8b23a', rect(x - 2.4, y - 5, 5, 9, 1), 1.2)
}
const washing = (wave: 0 | 1): Cut => ({
  w: 400, h: 208, under: 6, sharp: 0.82,
  draw(p) {
    const w = wave * 2.1
    for (const [x, h] of [[-176, 200], [150, 186]] as const) p.line([[x, 4], [x + 6, -h]], 8.6).line([[x, 4], [x + 6, -h]], 5, '#c9a05a').lines([40, 90, 140].map((y): Path => [[x - 2 + y * 0.03, -y], [x + 4 + y * 0.03, -y - 1]]), 1.4)
    const line = (x: number): number => -192 + ((x + 170) / 320) * 12 + Math.sin(((x + 170) / 320) * Math.PI) * 16
    p.line(Array.from({ length: 13 }, (_, i): Pt => { const x = -170 + i * 27; return [x, line(x)] }), 2)
    // Bed sheet, vest, Grandfather's pyjamas.
    pinned(p, -164, line(-164), 62, 76, '#8fc4cf', w, (at) => { for (const v of [0.2, 0.5, 0.8]) p.line([at(-0.1, v), at(0.3, v), at(0.7, v), at(1.1, v)], 5, '#fff6e2') })
    pinned(p, -78, line(-78), 40, 54, '#fff6e2', w + 1, (at) => { p.line([at(0.2, 0), at(0.3, 0.3), at(0.2, 0.62)], 2, '#cfc4ae') })
    pinned(p, -16, line(-16), 46, 58, '#d2452f', w + 2, (at) => { for (let i = 0; i < 9; i++) p.dot(...at(0.1 + (i % 3) * 0.32, 0.18 + Math.floor(i / 3) * 0.32), 3.4, '#ffe08a') })
    // The largest trousers of the village, and her grandson, who only wanted to help.
    const y = line(52)
    const leg = (dy: number, k: number): Pt[] => Array.from({ length: 9 }, (_, i): Pt => [52 + i * 11.5, y + dy + Math.sin(i * 0.62 - w - k) * i * 0.9 + i * 1.6])
    for (const [dy, k] of [[3, 0.7], [33, 0]] as const) {
      const shape = [...leg(dy, k), ...leg(dy + 23, k).reverse()]
      p.shape('#7a5aa0', shape, 2.2).inside(shape, () => { for (let i = 0; i < 12; i++) p.dot(58 + i * 8.4, y + dy + 6 + (i % 3) * 8 + i * 1.4, 3, i % 2 ? '#f6d8e6' : '#ffe08a') }).line(shape, 2.2, C.black, true)
    }
    p.shape('#7a5aa0', [[46, y], [82, y + 5], [82, y + 29], [74, y + 31], [82, y + 34], [84, y + 60], [48, y + 56]], 2).fill('#5d4585', [[47, y + 1], [54, y + 2], [56, y + 56], [49, y + 55]], 0)
    for (const dy of [3, 50]) p.shape('#e8b23a', rect(45, y + dy - 5, 5, 9, 1), 1.2)
    const [hx, hy] = leg(42, 0)[8]!
    p.at(hx + 12, hy + 28, () => {
      const kick = Math.sin(w) * 5
      limb(p, [[-2, 26], [10, 42], [26, 46 + kick]], C.skin, 6).shape('#3f6fa8', rect(22, 42 + kick, 14, 6, 2), 1.5)
      limb(p, [[4, 26], [18, 34], [34, 32 - kick]], C.skin, 6).shape('#3f6fa8', rect(31, 28 - kick, 14, 6, 2), 1.5)
      p.shape('#3f6fa8', curve([[-9, 16], [10, 14], [16, 30], [-4, 32]], true, 3), 2).shape('#f0c84a', curve([[-11, 18], [-12, -4], [2, -8], [11, 0], [12, 18]], true, 4), 2.1)
      for (const x of [-10, 1]) limb(p, [[x * 0.6 + 2, 0], [x - 2, -14], [x - 6, -26]], C.skin, 5)
      head(p, 5, -16, 10, -0.8, 'laugh')
    })
  },
})

/** A shrimp that has read the sign. */
const shrimp = (p: Print, x: number, y: number, turn: number): Print => p.at(x, y, () => {
  p.shape('#f08a5a', curve([[-10, 3], [-11, -5], [-3, -11], [7, -8], [11, 1], [6, 3], [3, -3], [-3, -3], [-5, 2]], true, 4), 1.6)
  p.lines([[[-4, -10], [-2, -4]], [[2, -10], [2, -4]], [[7, -8], [4, -2]]], 1).lines([curve([[-10, -2], [-19, -8], [-22, -17]], false, 3), curve([[-10, 0], [-20, 0], [-27, -6]], false, 3)], 1.1).dot(-8, -4, 1.4)
}, turn)

/** Bánh xèo with jumping shrimps, five minutes from where they jumped. In this wind one eats quickly, or one's neighbour does. */
const kitchen = (goat: boolean): Cut => ({
  w: 440, h: 146, under: 8,
  draw(p) {
    p.at(14, 0, () => {
    // The cook on her stool, before two small pans.
    p.shape('#3f8fb0', rect(-172, -24, 40, 6, 1), 2).lines([[[-168, -18], [-171, 0]], [[-136, -18], [-133, 0]]], 4)
    p.at(-152, 0, () => {
      folk(p, { coat: '#d9668a', dots: '#ffe3b8', legs: '#3a3350', sits: 1, look: goat ? -1 : 0.9, mouth: goat ? 'laugh' : 'smile', wave: goat ? 2 : 0.5, scarf: '#fff3d6' })
      p.line(curve([[-12, -99], [-9, -78], [9, -78], [15, -99]], false, 4), 1.6, '#d2452f')
      nonLa(p, 1, -103, 32, 0.2)
      const hand: Pt = goat ? [30, -96] : [50, -62]
      p.line([hand, goat ? [44, -126] : [78, -48]], 4).line([hand, goat ? [44, -126] : [78, -48]], 1.8, '#c9c4b4').at(goat ? 45 : 82, goat ? -130 : -46, () => p.shape('#c9c4b4', rect(-9, -4, 18, 8, 2), 1.5), goat ? -1.2 : 0.3)
      arm(p, [[13, -72], goat ? [30, -72] : [30, -58], hand], '#d9668a')
    })
    for (const [x, h] of [[-84, 0], [-34, 1]] as const) {
      p.shape('#b5532f', [[x - 19, 0], [x - 23, -30], [x + 23, -30], [x + 19, 0]], 2.2).shape('#2a1c18', rect(x - 9, -17, 18, 13, 5), 1.6).fill('#ffb03a', curve([[x - 6, -5], [x - 3, -14], [x + 1, -9], [x + 5, -13], [x + 7, -5]], true, 4), 0)
      p.line([[x + 22, -37], [x + 40, -41]], 5.4).shape('#3d3438', curve([[x - 25, -40], [x - 20, -30], [x + 20, -30], [x + 25, -40]], true, 3), 2).shape('#f2b83a', oval(x, -40, 22, 5), 1.8)
      for (const dx of [-9, 1, 10]) p.fill('#e86a4a', oval(x + dx, -40.6, 3.4, 1.7), 0)
      // Smoke goes sideways here.
      p.faint(0.8, () => p.fill('#fffaf0', ribbon(blown(x + 8, -52 - h * 7, 96, goat ? 2 : 0, -16, 7), 11), 0).fill('#fffaf0', ribbon(blown(x + 2, -64 - h * 6, 70, goat ? 3.4 : 1.2, -13, 6), 7), 0))
    }
    shrimp(p, -96, goat ? -86 : -66, goat ? -0.9 : -0.2)
    shrimp(p, -40, goat ? -70 : -96, goat ? 0.4 : 1)
    shrimp(p, 8, goat ? -112 : -82, goat ? 1.8 : 0.6)
    // The guests. The rice paper has found somebody of its own accord.
    p.shape('#e0603f', rect(66, -44, 78, 7, 1), 2.1).lines([[[72, -37], [68, 0]], [[138, -37], [142, 0]]], 4.4)
    p.shape('#7fae58', curve([[78, -45], [82, -56], [94, -52], [104, -58], [112, -45]], true, 3), 1.7).shape('#fff6e2', [[118, -52], [138, -52], [134, -44], [122, -44]], 1.7)
    for (const [x, c] of [[52, '#e8b23a'], [172, '#3f8fb0']] as const) p.shape(c, rect(x - 17, -24, 34, 6, 1), 2).lines([[[x - 13, -18], [x - 16, 0]], [[x + 13, -18], [x + 16, 0]]], 3.8)
    p.at(52, 0, () => folk(p, { coat: '#5f9a6a', legs: '#4a4560', sits: 1, look: goat ? -1 : 0.8, mouth: goat ? 'oh' : 'laugh', wave: 1, bare: true, before: goat ? [[14, -72], [30, -56], [40, -50]] : [[13, -72], [32, -70], [44, -84]] }))
    p.at(172, 0, () => {
      folk(p, { coat: '#d9583f', dots: '#ffe3a8', legs: '#2f6483', sits: -1, look: -0.5, wave: 2.4, bare: true, behind: [[13, -72], [28, -86], [20, -104]] })
      p.at(-3, -96, () => {
        const sheet = curve([[-20, 0], [-16, -9], [-4, -11], [10, -8], [21, -1], [18, 14], [3, 20], [-13, 16]], true, 4)
        p.shape('#fff9e6', sheet, 2).lines([curve([[-9, -4], [-6, -7], [-3, -4]], false, 3), curve([[5, -4], [8, -7], [11, -4]], false, 3), curve([[-6, 8], [1, 11], [8, 8]], false, 3), curve([[15, -5], [12, 4], [16, 12]], false, 4)], 1.5)
      })
      arm(p, [[-13, -72], [-30, -84], [-24, -100]], C.skin)
    })
    })
  },
})

const board: Cut = {
  w: 190, h: 230, under: 8,
  draw(p) {
    for (const x of [-75, 75]) p.line([[x, 2], [x, -214]], 8).line([[x, 2], [x, -214]], 4.6, '#c9a05a')
    p.shape('#fff3d6', rect(-86, -222, 172, 64, 2), 2.6).line(rect(-80, -216, 160, 52, 1), 1.6, '#d2452f', true).text('BÁNH XÈO', 0, -202, 27, '#d2452f').text('TÔM NHẢY', 0, -175, 20, '#1f5a8c')
  },
}

/** Nets have to be whole before the year is over, like everything else. */
const mender: Cut = {
  w: 260, h: 92, under: 6, sharp: 0.9,
  draw(p) {
    for (const x of [-116, -44, 30]) p.line([[x, 3], [x + 2, -66]], 5).line([[x, 3], [x + 2, -66]], 2.8, '#c9a05a')
    p.line([[-122, -63], [38, -60]], 5).line([[-122, -63], [38, -60]], 2.8, '#c9a05a')
    // Two nets over the pole, blown out like skirts, and the end of one of them on somebody's knees.
    const sail = (x: number, w: number, colour: string, dim: string, long: readonly Pt[]): void => {
      const net = [[x, -64], [x + w, -63], ...long] as Pt[]
      p.shape(colour, net, 1.9).inside(net, () => {
        p.lines(Array.from({ length: 26 }, (_, i): Path => [[x - 40 + i * 9, -68], [x - 70 + i * 9, 6]]), 0.9, dim).lines(Array.from({ length: 26 }, (_, i): Path => [[x - 80 + i * 9, -68], [x - 34 + i * 9, 6]]), 0.9, dim)
      }).line(net, 1.9, C.black, true)
      for (let i = 0; i < 6; i++) p.dot(x + 4 + (i / 5) * (w - 8), -66, 3.4, C.black).dot(x + 4 + (i / 5) * (w - 8), -66, 2.2, '#f0922c')
    }
    sail(-108, 60, '#3f9a8c', '#d3efd8', curve([[-38, -40], [-28, -14], [-52, -8], [-78, -12], [-100, -6], [-106, -34]], false, 4))
    sail(-34, 58, '#4f86c0', '#d9ecf4', curve([[40, -46], [62, -36], [84, -22], [92, -6], [60, 2], [20, -3], [-10, -4], [-32, -14]], false, 4))
    p.at(92, 0, () => {
      p.shape('#d2452f', rect(-17, -17, 34, 5, 1), 1.6).lines([[[-13, -12], [-15, 0]], [[13, -12], [15, 0]]], 3)
      folk(p, { coat: '#f0c84a', legs: '#5a4a6a', sits: -1, look: -0.7, wave: 1.4, hair: '#8f8a80', before: [[-12, -72], [-30, -58], [-44, -66]] })
      nonLa(p, -1, -102, 28, 0.1)
    }, 0, 0.66)
  },
}

/** A basket boat on its way to the beach on foot. When the goat comes by, somebody lives in it. */
const tortoise = (step: 0 | 1 | 2): Cut => ({
  w: 200, h: step === 2 ? 212 : 172, under: 6,
  draw(p) {
    const out = step === 2
    const legs: readonly Path[] = out ? [[[-12, -66], [-14, -34], [-14, -6]], [[12, -66], [14, -34], [14, -6]]] : step ? [[[-6, -66], [-22, -38], [-30, -8]], [[6, -66], [24, -40], [22, -6]]]
      : [[[-6, -66], [2, -36], [-8, -6]], [[6, -66], [12, -40], [2, -7]]]
    for (const leg of legs) {
      const [x, y] = leg[2]!
      limb(p, leg, C.skin, 9).shape('#3f6fa8', rect(x - 8, y - 1, 20, 6, 2), 1.7)
    }
    p.shape('#4a5f7a', [[-19, -84], [19, -84], [22, -54], [2, -56], [0, -64], [-3, -56], [-22, -54]], 2.2)
    p.shape('#f4ead2', curve([[-18, -80], [-18, -104], [18, -104], [18, -80]], true, 3), 2.2)
    if (out) head(p, -4, -115, 14, -1, 'laugh')
    p.at(0, out ? -141 : -84, () => {
      // Upside down, tarred last night.
      const dome = [...curve([[-84, 0], [-80, -26], [-58, -52], [-24, -65], [24, -65], [58, -52], [80, -26], [84, 0]], false, 5), ...curve([[84, 0], [40, 12], [-40, 12], [-84, 0]], false, 4)]
      p.shape(BASKET.mid, dome, 2.8).inside(dome, () => {
        p.fill(BASKET.lit, curve([[-90, 14], [-86, -40], [-30, -72], [8, -70], [-20, -44], [-26, -14], [-14, 14]], true, 5), 0).fill(BASKET.shade, curve([[44, -66], [58, -40], [50, -10], [60, 16], [96, 14], [90, -40]], true, 5), 0)
        for (let i = -6; i <= 6; i++) p.line(curve([[i * 13.6, 10 - Math.abs(i) * 1.4], [i * 11.4, -28], [i * 4, -64]], false, 5), 1.5, '#6b3f26')
        for (const [v, w] of [[-14, 82], [-32, 72], [-49, 54]] as const) p.line(curve([[-w, v + 4], [-w * 0.4, v + 11], [w * 0.4, v + 11], [w, v + 4]], false, 5), 1.5, '#6b3f26')
      }).line(dome, 2.8, C.black, true).line(curve([[-84, 0], [-40, 12], [40, 12], [84, 0]], false, 5), 7).line(curve([[-84, 0], [-40, 12], [40, 12], [84, 0]], false, 5), 3.6, BASKET.lit)
    }, out ? 0.12 : step * 0.03)
    for (const s of [-1, 1]) arm(p, out ? [[s * 14, -98], [s * 34, -112], [s * 40, -136 + s * 7]] : [[s * 14, -96], [s * 30, -84], [s * 42, -80]], C.skin, 7)
  },
})

/** New tar for the New Year. The sign has been there since eight o'clock; the gentleman in the light trousers since ten past. */
const boatyard = (goat: boolean): Cut => ({
  w: 460, h: 172, under: 8, sharp: 0.94,
  draw(p) {
    const shell = (x: number, y: number, r: number, wet: boolean): void => void p.at(x, y, () => {
      const [lit, mid, dark, vein] = wet ? ['#7a4a36', '#4d2f28', TAR, '#241612'] : [BASKET.lit, BASKET.mid, BASKET.shade, '#6b3f26']
      const dome = [...curve([[-r, 0], [-r * 0.93, -r * 0.26], [-r * 0.6, -r * 0.5], [0, -r * 0.6], [r * 0.6, -r * 0.5], [r * 0.93, -r * 0.26], [r, 0]], false, 5), [r * 0.4, r * 0.09] as Pt, [-r * 0.4, r * 0.09] as Pt]
      p.shape(mid, dome, 2.4).inside(dome, () => {
        p.fill(lit, curve([[-r * 1.1, r * 0.1], [-r, -r * 0.5], [-r * 0.2, -r * 0.7], [-r * 0.3, -r * 0.3], [-r * 0.44, r * 0.1]], true, 4), 0).fill(dark, curve([[r * 0.5, -r * 0.6], [r * 0.62, -r * 0.2], [r * 0.5, r * 0.1], [r * 1.1, r * 0.1], [r, -r * 0.6]], true, 4), 0)
        for (let i = -4; i <= 4; i++) p.line(curve([[i * r * 0.23, r * 0.1], [i * r * 0.2, -r * 0.24], [i * r * 0.06, -r * 0.6]], false, 4), 1.3, vein)
        for (const v of [0.12, 0.32]) p.line(curve([[-r, -r * v], [0, -r * v + r * 0.1], [r, -r * v]], false, 4), 1.3, vein)
        if (wet) p.line(curve([[-r * 0.72, -r * 0.24], [-r * 0.44, -r * 0.44], [-r * 0.1, -r * 0.5]], false, 4), 4, '#d9b8a0')
      }).line(dome, 2.4, C.black, true).line(curve([[-r, 0], [-r * 0.4, r * 0.09], [r * 0.4, r * 0.09], [r, 0]], false, 4), 5).line(curve([[-r, 0], [-r * 0.4, r * 0.09], [r * 0.4, r * 0.09], [r, 0]], false, 4), 2.4, lit)
    })
    // A tower of them, and one that is still wet.
    for (const [i, x] of [-158, -152, -160, -155].entries()) shell(x, -4 - i * 28, 66, false)
    shell(14, -5, 70, true)
    p.at(-60, 0, () => {
      folk(p, { coat: '#e8dcc4', legs: '#5a6a4a', look: goat ? -1 : 1, mouth: goat ? 'laugh' : 'smile', wave: goat ? 1 : 0, bare: true, hair: '#8f8a80', behind: [[-13, -112], [-24, -90], [-20, -66]] })
      p.shape('#3f3a40', [[-32, -64], [-10, -64], [-13, -40], [-29, -40]], 2).fill(TAR, oval(-21, -64, 10.6, 3), 0)
      const hand: Pt = goat ? [38, -90] : [44, -62]
      p.line([hand, [hand[0] + 16, hand[1] + 12]], 5).at(hand[0] + 20, hand[1] + 15, () => p.shape(TAR, rect(-6, -5, 15, 10, 2), 1.7), 0.6)
      arm(p, [[14, -112], [30, -92], hand], C.skin)
    })
    p.at(96, 0, () => {
      p.line([[0, 3], [2, -74]], 6.4).line([[0, 3], [2, -74]], 3.4, '#c9a05a')
      p.at(2, -82, () => p.shape('#fff3d6', rect(-42, -24, 86, 45, 1), 2.2).text('MỚI TRÉT DẦU', 1, -11, 11.4, '#d2452f').text('ĐỪNG NGỒI', 1, 7, 14.6, KEY), -0.05)
    })
    // He has sat. He knows it, his wife knows it, and in a moment the goat will.
    p.at(188, 0, () => {
      for (const s of [-1, 1]) p.shape('#efe2c4', curve([[s * 9 - 9, -72], [s * 9 + 9, -72], [s * 9 + 10, -40], [s * 9 + 9, -11], [s * 9 - 6, -11], [s * 9 - 7, -40]], true, 3), 2.2).shape('#6b4a3a', rect(s * 9 - 8, -8, 18, 8, 2), 1.7)
      p.shape('#efe2c4', curve([[-18, -62], [-19, -80], [19, -80], [18, -62], [0, -56]], true, 3), 2)
      for (const q of [-1, 1]) p.fill(TAR, curve([[q * 1.6, -74], [q * 9, -78], [q * 16, -71], [q * 14, -61], [q * 7, -57], [q * 1.8, -62]], true, 4), 0).lines([[[q * 4, -75], [q * 4, -59]], [[q * 10, -77], [q * 10, -58]], [[q * 2, -67], [q * 16, -67]]], 1, '#a07a5e')
      p.shape('#3f8fb0', curve([[-19, -78], [-20, -108], [-11, -124], [11, -124], [20, -108], [19, -78]], true, 5), 2.4)
      // From behind, looking over his own shoulder.
      const s = goat ? -1 : 1
      p.shape(C.skin, oval(0, -139, 14, 15), 2.2).fill(C.black, curve([[s * 11, -149], [s * 2, -155], [-s * 9, -153], [-s * 14.6, -143], [-s * 13, -131], [-s * 5, -128], [s * 1, -138], [s * 5, -146]], true, 4), 0).shape(C.skin, oval(-s * 0, -137, 3, 4), 1.3)
      p.dot(s * 9, -140, 1.8).line([[s * 6, -146], [s * 12, -144]], 1.6).line(curve([[s * 6, -130], [s * 9, -132], [s * 12, -130]], false, 3), 1.6)
      arm(p, [[-16, -114], [-32, -96], [-22, -72]], '#3f8fb0')
      arm(p, [[16, -114], [32, -96], [24, -74]], '#3f8fb0')
    })
  },
})

const keeper: Cut = {
  // Parking for motorbikes, and for what one had on one's head.
  w: 170, h: 214, under: 6,
  draw(p) {
    for (const x of [-52, 56]) p.line([[x, 3], [x + 1, -200]], 7).line([[x, 3], [x + 1, -200]], 3.8, '#c9a05a')
    p.shape('#2f7fb8', rect(-72, -200, 148, 66, 2), 2.6).line(rect(-67, -195, 138, 56, 1), 1.4, '#fff3d6', true).text('EO GIÓ', 2, -178, 26, '#fff3d6').text('GIỮ XE · GIỮ NÓN', 2, -152, 15.6, '#ffe08a')
    p.line([[-52, -100], [57, -104]], 3)
    for (const [i, [x, y]] of ([[-34, -96], [0, -98], [34, -100]] as const).entries()) p.at(x, y, () => {
      if (i === 1) p.shape('#efe6cf', curve([[-17, 4], [-10, -4], [-8, -14], [8, -14], [11, -4], [18, 3], [0, 8]], true, 4), 1.9).line(curve([[-10, -4], [0, -1], [11, -4]], false, 3), 2.4, '#d2452f')
      else nonLa(p, 0, 6, 20, 0.14)
    }, 0.5 + i * 0.06)
    // A stone in each of them, to be on the safe side.
    p.shape('#a99c94', curve([[-22, 2], [-24, -14], [-8, -24], [12, -20], [20, -6], [18, 2]], true, 4), 2.2).fill('#d8cdbf', curve([[-19, -4], [-18, -14], [-7, -20], [2, -18], [-6, -12], [-10, -3]], true, 4), 0)
  },
}

const bluff: Cut = {
  // What grows at the edge, in the only direction it knows.
  w: 190, h: 62, under: 8,
  draw(p) {
    p.at(-20, 0, () => {
    p.shape(ROCK.mid, curve([[-46, 6], [-48, -9], [-34, -20], [-14, -17], [-6, 6]], true, 4), 2).fill(ROCK.lit, curve([[-44, 1], [-45, -9], [-33, -17], [-23, -15], [-32, -8], [-34, 1]], true, 4), 0)
    for (const [row, colour] of [[0, GRASS.mid], [1, GRASS.leaf], [2, GRASS.lit]] as const) for (let i = 0; i < 9; i++) {
      const x = -30 + i * 8.4 + row * 3
      const h = (30 + hash(i * 3 + row) * 26) * (1 - row * 0.2)
      const b = ribbon([[x, 5], [x + h * 0.14, -h * 0.5], [x + h * 0.6, -h * 0.86], [x + h * 1.05, -h * 0.8]], 7.4, true)
      row ? p.shape(colour, b, 1.4) : p.fill(colour, b, 0)
    }
    })
  },
}

const hat: Cut = {
  // Somebody's. It has seen a good deal of the coast by now.
  w: 60, h: 34, under: 34, draw: (p) => void p.at(0, 0, () => nonLa(p, 0, 8, 24).line(curve([[20, 8], [30, 14], [27, 22]], false, 4), 1.8, '#d2452f'), 0.4),
}

/** The village of Nhơn Lý: walls with pictures on them, tin that is tied down with stones and sandbags, and somebody on a ladder. */
const village: Cut = {
  w: 700, h: 184, under: 6, sharp: 0.82,
  draw(p) {
    const house = (x: number, w: number, h: number, wall: string, roof: string, kind: 'gable' | 'flat' | 'lean'): void => {
      const dark = blend(wall, '#4a4a6a', 0.34)
      p.shape(wall, rect(x, -h, w, h + 4, 0), 1.6, KEY).fill(dark, curve([[x + w * 0.8, -h], [x + w * 0.76, -h * 0.6], [x + w * 0.84, -h * 0.3], [x + w * 0.78, 2]], false, 4).concat([[x + w - 1, 2], [x + w - 1, -h]]), 0)
      const [lit, dim] = [roof, blend(roof, '#3a3450', 0.3)]
      const top: Path = kind === 'gable' ? [[x - 9, -h + 2], [x + w * 0.14, -h - 36], [x + w * 0.9, -h - 36], [x + w + 9, -h + 2]] : kind === 'lean' ? [[x - 8, -h + 3], [x - 2, -h - 22], [x + w + 4, -h - 14], [x + w + 9, -h + 3]]
        : [[x - 5, -h], [x - 5, -h - 9], [x + w + 5, -h - 9], [x + w + 5, -h]]
      p.shape(lit, top, 1.6, KEY)
      if (kind !== 'flat') {
        p.inside(top, () => p.fill(dim, [[x + w * 0.7, -h + 4], [x + w * 0.74, -h - 40], [x + w + 12, -h - 40], [x + w + 12, -h + 4]], 0).lines(Array.from({ length: Math.floor(w / 9) }, (_, i): Path => [[x + 4 + i * 9.4 + 4, -h - 38], [x + i * 9.8, -h + 4]]), 0.9, KEY))
        for (const t of [0.26, 0.6]) p.shape('#cfc4ae', curve([[x + w * t - 9, -h - 14], [x + w * t - 6, -h - 22], [x + w * t + 7, -h - 22], [x + w * t + 10, -h - 13]], true, 3), 1.2, KEY)
      }
    }
    const door = (x: number, w: number, h: number, colour: string): void => void p.shape('#3a3350', rect(x, -h, w, h, 0), 1.3, KEY).shape(colour, rect(x - 7, -h, 8, h, 0), 1.2, KEY).shape(colour, rect(x + w - 1, -h, 8, h, 0), 1.2, KEY)
      .fill('#ffd98a', rect(x + w * 0.3, -h * 0.72, w * 0.4, 8, 0), 0)
    const window = (x: number, y: number, colour: string): void => void p.shape('#2f3a58', rect(x, y, 22, 22, 0), 1.2, KEY).shape(colour, rect(x - 9, y - 1, 10, 24, 0), 1.1, KEY).shape(colour, rect(x + 21, y - 1, 10, 24, 0), 1.1, KEY)
    const mai = (x: number, h: number): void => {
      p.lines([curve([[x, -14], [x + 2, -h * 0.6], [x + 12, -h]], false, 3), curve([[x, -h * 0.4], [x + 14, -h * 0.66], [x + 24, -h * 0.7]], false, 3)], 1.8, KEY).shape('#c9543f', [[x - 10, -16], [x + 10, -16], [x + 7, 0], [x - 7, 0]], 1.3, KEY)
      for (let i = 0; i < 16; i++) p.dot(x + 12 + Math.cos(i * 2.4) * Math.sqrt(i) * 4.4, -h * 0.78 + Math.sin(i * 2.4) * Math.sqrt(i) * 3.6, 3, i % 4 ? '#ffd23f' : '#fff0a0')
    }
    house(-338, 124, 100, '#f2dfa8', '#c9604a', 'gable'); door(-300, 34, 66, '#3f8f86'); window(-242, -72, '#3f8f86')
    house(-204, 150, 124, '#7fc4c0', '#e8e0cc', 'flat')
    // A whale for luck, as long as the wall.
    p.inside(rect(-200, -118, 142, 118, 0), () => {
      p.fill('#2f7fb0', [[-204, -38], ...curve([[-204, -38], [-176, -46], [-150, -36], [-122, -46], [-96, -36], [-70, -46], [-50, -38]], false, 4), [-50, 4], [-204, 4]], 0)
      const whale = curve([[-186, -54], [-180, -82], [-150, -98], [-116, -92], [-92, -70], [-78, -76], [-68, -92], [-58, -84], [-62, -66], [-76, -54], [-104, -42], [-150, -38]], true, 5)
      p.shape('#2a4f80', whale, 1.5, KEY).inside(whale, () => p.fill('#e8f0e4', curve([[-190, -56], [-160, -58], [-130, -46], [-100, -36], [-190, -30]], true, 4), 0)).dot(-168, -72, 2.6, '#fffaf0').line(curve([[-184, -62], [-170, -60], [-160, -66]], false, 3), 1.3, KEY)
      p.lines([curve([[-150, -100], [-152, -112], [-162, -114]], false, 3), curve([[-149, -100], [-146, -112], [-136, -113]], false, 3)], 2.4, '#fffaf0')
      p.fill('#f0c84a', oval(-82, -102, 9, 9), 0)
    })
    house(-44, 116, 92, '#f0a98a', '#4f86a8', 'lean'); door(-6, 32, 62, '#7a4a3a'); window(44, -66, '#7a4a3a')
    house(82, 118, 134, '#fbf0d2', '#d98a4a', 'gable'); door(120, 34, 70, '#2f6483'); window(98, -118, '#2f6483'); window(160, -118, '#2f6483')
    house(212, 128, 96, '#a9cf9a', '#c9604a', 'gable')
    // Half of this wall is this year's colour already.
    p.fill('#e4738c', [[213, -95], [272, -95], [268, -74], [277, -50], [266, -26], [272, 2], [213, 2]], 0)
    window(296, -70, '#8a5530')
    p.lines([[[256, 2], [262, -92]], [[272, 2], [272, -92]]], 2.2, KEY).lines(Array.from({ length: 8 }, (_, i): Path => [[256.6 + i * 0.7, -8 - i * 11], [272, -8 - i * 11]]), 1.5, KEY)
    p.at(264, -34, () => p.at(0, 0, () => { folk(p, { coat: '#f4ead2', legs: '#3f5f8a', look: 0.9, wave: 1, bare: true, before: [[12, -112], [30, -122], [42, -132]] }); p.shape('#e4738c', rect(40, -146, 22, 11, 3), 2) }, 0, 0.4))
    mai(-318, 58); mai(26, 52); mai(172, 60)
    // Paper lanterns pull at their strings.
    for (const [x, y] of [[-262, -92], [110, -128], [150, -126]] as const) p.line([[x, y], [x + 9, y + 12]], 1, KEY).shape('#e2482f', oval(x + 12, y + 18, 7, 8), 1.2, KEY).line(blown(x + 14, y + 25, 13, 1, 2, 2), 1.4, '#f0c04a')
  },
}

// Sea, sand and the wall of the road ------------------------------------------------------------------

/** Where the sand of the village begins: how far off, so many metres into the place. */
const strand = (at: number): number => 0.62 + 0.05 * Math.sin(at * 0.31 + 1) + 0.03 * Math.sin(at * 0.83)

const bay = (f: Field): void => {
  const { g, w, top, foot, time } = f
  // Dark streaks where the gusts come down, all of them long and lying the same way.
  for (const [colour, seed, a] of [['#0f4f8c', 2, 0.34], ['#8fd6dc', 7, 0.4]] as const) {
    g.fillStyle = colour
    g.globalAlpha = a
    g.beginPath()
    for (let i = 0; i < 26; i++) {
      const d = 0.03 + 0.55 * hash(i * 3.1 + seed) ** 1.3
      const span = w + 500
      const x = ((((hash(i * 7.7 + seed) * 4000 + f.x(0, d) + time * 26 * (0.3 + d)) % span) + span) % span) - 250
      const [y, long, thick] = [f.y(d), 40 + 170 * d * (0.5 + hash(i)), 1 + d * 4.6]
      g.moveTo(x - long, y)
      g.quadraticCurveTo(x, y - thick, x + long, y)
      g.quadraticCurveTo(x, y + thick, x - long, y)
    }
    g.fill()
  }
  g.globalAlpha = 0.85
  g.fillStyle = SEA.foam
  g.beginPath()
  for (let i = 0; i < 24; i++) {
    const d = 0.05 + 0.44 * hash(i * 4.3 + 1)
    const life = Math.sin(time * 0.9 + i * 2.6)
    if (life < 0) continue
    const span = w + 200
    const [x, y, l] = [((((hash(i * 9.1) * 3000 + f.x(0, d) + time * 20 * (0.3 + d)) % span) + span) % span) - 100, f.y(d), (5 + 26 * d) * life]
    g.moveTo(x - l, y)
    g.quadraticCurveTo(x - l * 0.2, y - l * 0.46, x + l, y)
    g.quadraticCurveTo(x, y - l * 0.1, x - l, y)
  }
  g.fill()
  g.globalAlpha = 1
  const edge = (add: number): void => {
    const far = 0.7
    const reach = w / 2 / f.m(far) + 1
    for (let at = Math.floor(f.at - reach); at <= f.at + reach; at += 1) g.lineTo(f.x(at, far), f.y(strand(at) + add))
  }
  const lap = Math.sin(time * 0.9) * 0.012
  for (const [add, colour] of [[-0.11, SEA.shoal + '90'], [-0.05, SEA.pale + 'c8'], [-0.016 + lap, SEA.foam], [0.012 + lap, SAND.shade], [0.034, SAND.lit]] as const) {
    g.fillStyle = colour
    g.beginPath()
    edge(add)
    g.lineTo(w + 60, foot + 60)
    g.lineTo(-60, foot + 60)
    g.fill()
  }
  // Small dunes, and the sand that runs over them.
  g.strokeStyle = SAND.shade
  g.lineCap = 'round'
  g.lineWidth = Math.max(1, f.m(1) * 0.014)
  g.globalAlpha = 0.6
  g.beginPath()
  for (let i = -4; i < 64; i++) {
    const d = 0.74 + hash(i * 1.7) * 0.24
    const [x, y, l] = [f.x(i + hash(i) * 0.8, d), f.y(d), f.m(d) * (0.2 + hash(i * 3) * 0.3)]
    if (x < -80 || x > w + 80) continue
    g.moveTo(x - l, y)
    g.quadraticCurveTo(x, y - l * 0.18, x + l, y)
  }
  g.stroke()
  g.globalAlpha = 1
  void top
}

const WALL = '#5a4550'
/**
 * A wall is a lot of stones, and none of them ever moves: so a stretch of it is printed once, `long` metres of it, and laid end to end. What
 * is drawn on it must begin again after that length.
 */
const printed = (long: number, paint: (f: Field) => void): ((f: Field) => void) => {
  const TALL = 2.4
  let strip: { image: HTMLCanvasElement; key: string } | undefined
  return (f) => {
    const { g, w, top, foot } = f
    const m = f.m(1)
    const px = Math.min(1.5, g.getTransform().a)
    const key = `${m.toFixed(3)} ${px}`
    if (strip?.key !== key) {
      const image = document.createElement('canvas')
      image.width = Math.ceil(long * m * px) + 2
      image.height = Math.ceil(TALL * m * px)
      const c = image.getContext('2d')
      if (!c) return
      c.scale(px, px)
      paint({ ...f, g: c, w: image.width / px, top: 1.6 * m, foot: TALL * m, at: long / 2, x: (at) => at * m, y: () => 0, m: () => m })
      strip = { image, key }
    }
    const { image } = strip
    // Higher up there is only what the road hides.
    if (foot - TALL * m > top - 1.7 * m) {
      g.fillStyle = WALL
      g.fillRect(0, top - 1.7 * m, w, foot - top - (TALL - 1.7) * m + 1)
    }
    for (let k = Math.floor((f.at - w / 2 / m) / long); k * long < f.at + w / 2 / m; k++) g.drawImage(image, f.x(k * long, 1), foot - TALL * m, image.width / px, image.height / px)
  }
}

/** Eight stones, and the seams over them, before it all begins again. */
const [STONES, WIDE] = [8, 0.56] as const
const round = (n: number): number => ((n % STONES) + STONES) % STONES
/** The sea wall: what came down from the cliffs, fitted together by people who had time. */
const wall = printed(STONES * WIDE, (f) => {
  const { g, w, top, foot } = f
  const u = f.m(1) / 100
  const [wide, high] = [WIDE, 28 * u]
  const wave = (Math.PI * 2) / (STONES * WIDE)
  g.fillStyle = WALL
  g.fillRect(0, top - 170 * u, w, foot - top + 170 * u)
  const reach = w / 2 / f.m(1) + 1
  /** The seams between two rows go up and down a little, and no seam between two stones is quite upright. */
  const seam = (at: number, row: number): number => foot - (row + (row ? 0.17 * Math.sin(at * wave * 2 + row * 2.3) + 0.12 * Math.sin(at * wave * 4 + row) : 0)) * high
  const stone = (i: number, row: number): Pt[] => {
    const at = (n: number, lean: number): number => (n + (row % 2) * 0.5 + (hash(round(n) * 3.1 + row * 17) - 0.5) * 0.56 + (hash(round(n) * 7.7 + row * 5) - 0.5) * lean) * wide
    const pts = ([[at(i, -0.3), row], [at(i + 1, -0.3), row], [at(i + 1, 0.3), row + 1], [at(i, 0.3), row + 1]] as const).map(([x, r]): Pt => [f.x(x, 1), seam(x, r)])
    const [cx, cy] = [pts.reduce((s, q) => s + q[0], 0) / 4, pts.reduce((s, q) => s + q[1], 0) / 4]
    return pts.map(([x, y]): Pt => [cx + (x - cx) * 0.94, cy + (y - cy) * 0.9])
  }
  /** A quadrangle with its corners worn off. */
  const worn = (q: readonly Pt[], k: number, dx = 0, dy = 0): void => {
    const [cx, cy] = [q.reduce((s, c) => s + c[0], 0) / 4, q.reduce((s, c) => s + c[1], 0) / 4]
    const at = ([x, y]: Pt): Pt => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy]
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = [at(q[(i + 3) % 4]!), at(q[i]!), at(q[(i + 1) % 4]!)]
      const [p0, p1] = [[(a[0] + b[0] * 3) / 4, (a[1] + b[1] * 3) / 4], [(c[0] + b[0] * 3) / 4, (c[1] + b[1] * 3) / 4]] as const
      i ? g.lineTo(p0[0], p0[1]) : g.moveTo(p0[0], p0[1])
      g.quadraticCurveTo(b[0], b[1], p1[0], p1[1])
    }
    g.closePath()
  }
  const rows = Math.ceil((foot - top) / high) + 6
  const stones: { q: Pt[]; tone: number }[] = []
  for (let row = 0; row < rows; row++) {
    if (foot - (row + 1) * high < top - 160 * u) break
    for (let i = Math.floor((f.at - reach) / wide); i < (f.at + reach) / wide; i++) stones.push({ q: stone(i, row), tone: Math.floor(hash(round(i) * 3.3 + row * 17) * 3) })
  }
  for (let tone = 0; tone < 3; tone++) for (const [colours, k, dx, dy] of [[['#8f6a5f', '#a8785e', '#7a5f66'], 1, 0, 0], [['#d9a878', '#e8bd86', '#b98a72'], 0.86, -1.6 * u, -1.8 * u]] as const) {
    g.fillStyle = colours[tone]!
    g.beginPath()
    for (const s of stones) if (s.tone === tone) worn(s.q, k, dx, dy)
    g.fill()
  }
  g.fillStyle = '#3f5f4f'
  g.globalAlpha = 0.6
  g.beginPath()
  g.moveTo(0, foot + 2)
  for (let x = 0; x <= w + 20; x += 12 * u) g.lineTo(x, foot - (6 + 3 * Math.sin((x / u / 100) * wave * 2) + 2 * Math.sin((x / u / 100) * wave * 5)) * u)
  g.lineTo(w, foot + 2)
  g.fill()
  g.globalAlpha = 1
})

/** The other beach of the village, where the baskets live: a metre and a half of green glass over sand and dark weed, and the wind on it. */
const shallows = (f: Field): void => {
  const { g, w, top, foot, time } = f
  const u = f.m(1) / 100
  const each = (gap: number, from: number, to: number, seed: number, what: (x: number, y: number, m: number, i: number) => void): void => {
    const reach = w / f.m(from) / 2 + 2
    for (let i = Math.floor((f.at - reach) / gap); i < (f.at + reach) / gap; i++) {
      const d = from + hash(i * 5.7 + seed) * (to - from)
      const [x, y] = [f.x((i + hash(i * 3.1 + seed)) * gap, d), f.y(d)]
      if (x > -160 && x < w + 160 && y > top && y < foot + 30) what(x, y, f.m(d), i + seed * 31)
    }
  }
  /** Something flat without a corner in it: a bank of sand, a meadow of weed. */
  const patch = (x: number, y: number, r: number, i: number): void => {
    const at = (k: number): Pt => { const a = (k / 8) * Math.PI * 2; const q = r * (0.78 + 0.26 * Math.sin(k * 2.4 + i)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.2] }
    const mid = (k: number): Pt => { const [[a, b], [c, d]] = [at(k % 8), at((k + 1) % 8)]; return [(a + c) / 2, (b + d) / 2] }
    g.moveTo(...mid(0))
    for (let k = 1; k <= 8; k++) g.quadraticCurveTo(...at(k % 8), ...mid(k % 8))
  }
  for (const [colour, a, gap, from, to, seed, big] of [['#d9f2cf', 0.42, 1.7, 1.24, 1.9, 1, 1.1], ['#f6efc6', 0.3, 2.6, 1.3, 2.4, 2, 0.8], ['#0c5a78', 0.26, 2.1, 1.5, 3.2, 3, 0.9]] as const) {
    g.fillStyle = colour
    g.globalAlpha = a
    g.beginPath()
    each(gap, from, to, seed, (x, y, m, i) => patch(x, y, m * big * (0.5 + hash(i) * 0.7), i))
    g.fill()
  }
  g.lineCap = 'round'
  // A net of light on the bottom, and short steep waves on top, all of them going our way.
  for (const [colour, a, thick, gap, seed, to] of [['#d6f7e2', 0.5, 0.02, 0.3, 4, 2.6], ['#fffaf0', 0.95, 0.03, 0.62, 5, 3.3], ['#12688f', 0.4, 0.028, 0.55, 6, 3.3]] as const) {
    g.strokeStyle = colour
    g.globalAlpha = a
    g.lineWidth = Math.max(1.2, f.m(1.5) * thick)
    g.beginPath()
    each(gap, 1.26, to, seed, (x0, y, m, i) => {
      const [x, l] = [x0 + Math.sin(time * 0.6 + i) * 0.12 * m, m * (0.09 + hash(i * 2.9) * 0.13)]
      if (seed === 4) {
        g.moveTo(x - l * 1.6, y)
        g.quadraticCurveTo(x - l * 0.8, y - l * 0.5, x, y)
        g.quadraticCurveTo(x + l * 0.8, y + l * 0.4, x + l * 1.7, y - l * 0.1)
        return
      }
      const life = 0.6 + 0.4 * Math.sin(time * 1.3 + i * 1.9)
      const low = seed === 6 ? l * 0.24 : 0
      g.moveTo(x - l * life, y + low)
      g.quadraticCurveTo(x - l * 0.1, y - l * 0.62 * life + low, x + l * 0.7 * life, y - l * 0.16 + low)
    })
    g.stroke()
  }
  // Foam along the foot of the wall.
  g.globalAlpha = 1
  g.fillStyle = SEA.foam
  g.beginPath()
  for (let i = Math.floor(f.at - w / f.m(1) / 2) * 3 - 3; i < (f.at + w / f.m(1) / 2 + 1) * 3; i++) {
    const [x, l] = [f.x(i / 3, 1.1), (16 + hash(i) * 26) * u]
    const s = (3 + 5 * hash(i * 3) * (0.6 + 0.4 * Math.sin(time * 1.5 + i))) * u
    g.moveTo(x - l, top + 1)
    g.quadraticCurveTo(x - l * 0.4, top - s * 1.4, x, top - s)
    g.quadraticCurveTo(x + l * 0.6, top - s * 0.6, x + l, top + 1)
    g.quadraticCurveTo(x, top + 5 * u, x - l, top + 1)
  }
  g.fill()
}

export const eogio: Land = {
  light: { sky: SKY, haze: HAZE, tint: '#fffdf6', dark: 0 },
  cuts: {
    cove, dunes, buddha, kyco, wisp1: strands(1, 330, 62), wisp2: strands(4, 240, 50), trawler, stowaway, village,
    hold1: holder(false), hold2: holder(true), fruit1: kumquat(false), fruit2: kumquat(true), wash1: washing(0), wash2: washing(1),
    board, mender, pan1: kitchen(false), pan2: kitchen(true), shell1: tortoise(0), shell2: tortoise(1), shell3: tortoise(2), tar1: boatyard(false), tar2: boatyard(true), keeper, bluff, hat,
    whirl1: whirl(0), whirl2: whirl(1), whirl3: whirl(2), whirl4: whirl(3), row1: ferryman(0), row2: ferryman(1), moored, reef1: reef(false), reef2: reef(true), cast1: caster(false), cast2: caster(true), flyer,
  },
  plain: { wash: [[0, SEA.far], [0.14, '#1c6fa8'], [0.4, SEA.deep], [0.6, SEA.blue], [1, SEA.shoal]], marks: 'none', ink: SEA.foam, paint: bay },
  bank: { deep: 32, wash: [[0, '#b58a72'], [1, '#7d6470']], marks: 'none', ink: KEY, paint: wall },
  near: { wash: [[0, '#8fdccb'], [0.24, '#4fbfc4'], [0.6, '#2492b4'], [1, '#15679a']], marks: 'none', ink: SEA.foam, level: true, paint: shallows },
  lay({ put, live }) {
    const mid = 27
    put('wisp1', mid, 0.001, { moves: 'fly', pace: 0.3, up: 3.2 })
    put('wisp2', mid + 9, 0.001, { moves: 'fly', pace: 0.36, up: 2.4, dx: 4 })
    put('wisp2', mid - 9, 0.001, { moves: 'fly', pace: 0.26, up: 3.7, dx: 9, size: 0.8 })
    put('dunes', mid, 0.012, { dx: -4.4 })
    put('buddha', mid, 0.02, { dx: -5.9 })
    for (const [dx, high, haze] of [[-7.2, 150, 0.35], [-4.25, 176, 0.25], [-3, 210, 0.12], [-1.62, 168, 0.3]] as const) live(mid, 0.022, windmill(high, dx * 3, haze), { dx })
    const hero = { across: 0.17 }
    for (const [dx, high, haze] of [[-0.98, 262, 0.1], [-0.42, 226, 0.3]] as const) live(mid, 0.039, windmill(high, dx * 5, haze), { ...hero, dx })
    put('kyco', mid, 0.036, { ...hero, dx: 4.5 })
    put('cove', mid, 0.04, hero)
    live(mid, 0.0401, surf, hero)
    live(mid, 0.041, gulls, { ...hero, dx: -0.9, up: 3 })
    put('stowaway', mid, 0.042, { ...hero, dx: -0.3, up: 0.12, size: 0.8, moves: 'float' })
    put('trawler', 11, 0.24, { moves: 'float', dx: -1.6 })
    put('trawler', 31, 0.3, { moves: 'float', pace: 0.8, size: 0.86, dx: 1.4 })
    put('hat', 20, 0.33, { moves: 'fly', pace: 2.6, up: 1.7 })
    put('flyer', 23, 0.7)
    live(23, 0.701, kite)
    put('village', 42.4, 0.74)
    const poses = (before: string, after: string, at: number, depth: number, turn: number): void => {
      put(before, at, depth, { when: [-99, turn] })
      put(after, at, depth, { when: [turn, 99] })
    }
    // Room for the warning signs is left at 1 to 3, 12 to 15, 25 to 27 and 36 to 39 metres, and for the kilometre stone from 23 on.
    put('keeper', 6.6, 0.95)
    poses('hold1', 'hold2', 9.7, 0.96, -1.9)
    poses('fruit1', 'fruit2', 17.9, 0.95, -2.6)
    put('wash1', 21.3, 0.9, { turns: ['wash2'], every: 0.3 })
    put('board', 29.4, 0.938)
    poses('pan1', 'pan2', 30.7, 0.94, -3)
    put('mender', 14.6, 0.8)
    put('mender', 26.4, 0.79, { flip: true })
    put('shell1', 35, 0.965, { turns: ['shell2'], every: 0.36, rides: 0.14, when: [-99, -1.6] })
    put('shell3', 35, 0.965, { rides: 0.14, when: [-1.6, 99] })
    poses('tar1', 'tar2', 42.6, 0.95, -2.8)
    for (const [i, at] of [1, 4.4, 11.6, 15.4, 24.9, 27.4, 36.4, 39.2, 46.4, 48.8, 51.4, 54].entries()) put('bluff', at, 0.975, { moves: 'sway', pace: 2.6, size: 0.8 + (i % 3) * 0.16 })
    // The other side of the village.
    for (const [i, [at, depth]] of ([[3.4, 1.5], [14, 1.42], [24.4, 1.5], [36.6, 1.46], [50.4, 1.5]] as const).entries()) put(i === 2 ? 'reef2' : 'reef1', at, depth, { flip: i % 2 === 1 })
    const spin = { turns: ['whirl2', 'whirl3', 'whirl4'], every: 0.24, moves: 'float', pace: 2 } as const
    put('row1', 9.2, 1.62, { turns: ['row2'], every: 0.7, moves: 'float', pace: 1.6 })
    put('whirl1', 18.6, 1.66, spin)
    put('cast1', 28.6, 1.72, { moves: 'float', when: [-99, -2] })
    put('cast2', 28.6, 1.72, { moves: 'float', when: [-2, 99] })
    put('moored', 34, 1.6, { moves: 'float', pace: 1.8 })
    put('whirl1', 41.4, 1.7, { ...spin, every: 0.2 })
    put('row1', 46.6, 1.66, { turns: ['row2'], every: 0.8, moves: 'float', pace: 1.4 })
    // On a telephone one sees further down.
    put('moored', 12.6, 2.3, { moves: 'float', pace: 1.4 })
    put('row1', 23, 2.4, { turns: ['row2'], every: 0.8, moves: 'float', pace: 1.4 })
    put('reef2', 31.4, 2.5, { size: 1.2 })
    put('moored', 38.4, 2.4, { moves: 'float', pace: 1.4, flip: true })
  },
}

export { eogio as land }
