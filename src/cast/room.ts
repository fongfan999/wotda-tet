import { C, blend, curve, oval, rect, type Path, type Print, type Pt, type Stops } from '../art/ink.ts'
import { rng } from '../sim/rng.ts'
import type { Company, Figure } from './cast.ts'

/**
 * A rented room in Saigon, late at night, late in January. You have just come in from the late shift and sit on the mat. The phone lights up.
 */

// Light -------------------------------------------------------------------------------------------

/** What a light makes of a colour: how much of each third it lets through, and what the air adds. The black of the line changes with it. */
interface Air { of(colour: string): string; key: string }
const air = (key: string, through: readonly number[], adds: readonly number[]): Air => ({
  key,
  of: (colour) => '#' + [1, 3, 5].map((i, k) => {
    const v = Math.round(parseInt(colour.slice(i, i + 2), 16) * through[k]! + adds[k]!)
    return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')
  }).join(''),
})
/** Somewhere between two lights. */
const between = (a: Air, b: Air, t: number): Air => ({ key: a.key, of: (colour) => blend(a.of(colour), b.of(colour), t) })

/** Nobody has turned on the lamp. */
const NIGHT = air('#0d0e24', [0.41, 0.37, 0.52], [10, 10, 36])
/** The street lamp in the alley. */
const STREET = air('#2a1420', [1, 0.62, 0.3], [6, 4, 14])
/** The screen of a phone. */
const SCREEN = air('#15162c', [0.8, 0.88, 0.86], [50, 46, 50])
/** Five in the morning. */
const DAWN = air('#1b1a3e', [0.7, 0.62, 0.74], [30, 26, 56])
/** The first sun, through the open door. */
const SUN = air('#4a2734', [1, 0.86, 0.62], [12, 4, 16])

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
export const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
export const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const area = (s: Path): number => s.reduce((sum, [x, y], i) => sum + x * s[(i + 1) % s.length]![1] - y * s[(i + 1) % s.length]![0], 0)
/** One block with pieces cut out of it, and pieces left standing inside those. The holes must not touch each other. */
export const cutOut = (block: Path, holes: readonly Path[], islands: readonly Path[] = []): Pt[] => {
  const turned = (s: Path, same: boolean): Path => ((area(s) > 0 === area(block) > 0) === same ? s : [...s].reverse())
  return many([block, ...holes.map((h) => turned(h, false)), ...islands.map((h) => turned(h, true))])
}

/** One outline for an arm or a leg: as thick as it says at every joint, round at both ends. */
type Joint = readonly [x: number, y: number, r: number]
export function limb(joints: readonly Joint[]): Pt[] {
  const mid = curve(joints.map(([x, y]): Pt => [x, y]), false, 5)
  const thick = curve(joints.map(([, , r], i): Pt => [i, r]), false, 5)
  const round = (i: number, a: number): Pt => {
    const [p0, p1] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const way = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + a
    return [mid[i]![0] + Math.cos(way) * thick[i]![1], mid[i]![1] + Math.sin(way) * thick[i]![1]]
  }
  const last = mid.length - 1
  const q = Math.PI / 2
  return [
    ...mid.map((_, i) => round(i, -q)), ...[-0.6, -0.2, 0.2, 0.6].map((k) => round(last, k * q)),
    ...mid.map((_, i) => round(last - i, q)), ...[1.4, 1.8, 2.2, 2.6].map((k) => round(0, k * q)),
  ]
}

export const moved = (s: Path, x: number, y: number): Pt[] => s.map(([u, v]) => [u + x, v + y])
/** A colour with a light along one side, perhaps a second one behind its back, then the line. */
function lit(p: Print, colour: string, light: string, shape: Path, by: Pt, width = 2.6, ink: string = C.black, behind?: string): void {
  p.fill(light, shape, 0.4)
  p.inside(shape, () => {
    const rest = moved(shape, -by[0], -by[1])
    p.fill(behind ?? colour, rest, 0)
    if (behind) p.inside(rest, () => p.fill(colour, moved(shape, 3.4, 2.6), 0))
  })
  p.line(shape, width, ink, true)
}

// The window --------------------------------------------------------------------------------------

/** What is outside, from the top of the sky to the roofs next door. */
interface View { sky: Stops; far: string; lit: string; shade: string; mid: string; near: string; lamps: number; bar: string }
const LATE: View = {
  sky: [[0, '#12143a'], [0.34, '#2a2864'], [0.62, '#6d4580'], [0.86, '#d9766a'], [1, '#ffb36a']],
  far: '#a3637f', lit: '#c9727a', shade: '#5b3f7a', mid: '#5e4079', near: '#211f4c', lamps: 1, bar: '#0c0d26',
}

/** Roofs, shoulder to shoulder, on a strip `w` wide standing on y = 0. */
const roofs = (w: number, lo: number, hi: number, seed: number, wide = 14): Pt[] => {
  const r = rng(seed)
  const out: Pt[] = [[-w / 2, 40]]
  for (let x = -w / 2; x < w / 2;) {
    const [b, h] = [wide * (0.5 + r()), lo + r() ** 2 * (hi - lo)]
    out.push([x, -h], ...(r() < 0.3 ? [[x + b * 0.3, -h], [x + b * 0.3, -h - 4], [x + b * 0.7, -h - 4], [x + b * 0.7, -h]] as Pt[] : []), [x + b, -h])
    x += b
  }
  return [...out, [w / 2, 40]]
}
/** Windows where somebody is still up. */
const awake = (x: number, y: number, w: number, h: number, n: number, seed: number, s = 1.7): Pt[] => {
  const r = rng(seed)
  return many(Array.from({ length: n }, () => box(x + Math.floor((r() * w) / 4) * 4, y - Math.floor((r() * h) / 5) * 5, s, s * 1.3)))
}

/** The city, small and far, behind bars that somebody once bent into a pattern. The origin is in the middle of the sill. */
function pane(p: Print, a: Air, v: View): void {
  const view = box(-86, -196, 172, 190)
  p.fill(a.of('#a9c4b0'), rect(-96, -205, 192, 206, 2), 0)
  p.wash(v.sky, view, [0, -196], [0, -58], 0.2)
  p.inside(view, () => {
    p.at(0, -58, () => p.fill(v.far, roofs(190, 8, 34, 3), 0))
    // The tallest house in the country, and the lotus bud with its landing place for helicopters.
    p.at(-44, -52, () => {
      for (const [x, h] of [[-13, 46], [9, 56], [-9, 82], [5, 92], [-5, 106], [0, 114]] as const) {
        p.fill(v.lit, box(x, -h, 2.5, h), 0).fill(v.shade, box(x + 2.5, -h, 2.5, h), 0)
      }
      p.fill(v.shade, box(0, -130, 1.4, 18), 0)
      p.faint(v.lamps, () => p.fill('#ffe2a0', awake(-12, -8, 24, 90, 22, 4, 1.2), 0).glow(0.7, -131, 11, '#ff4a34', 0.9).dot(0.7, -131, 2, '#ffd2c0'))
    })
    p.at(-74, -50, () => {
      p.fill(v.lit, curve([[-8, 2], [-9, -34], [-3, -66], [2, -74], [8, -60], [9, -30], [8, 2]], true, 5), 0)
      p.fill(v.shade, curve([[1, 2], [3, -34], [2, -60], [2, -74], [8, -60], [9, -30], [8, 2]], true, 5), 0).fill(v.mid, oval(9, -52, 6, 1.6), 0)
      p.faint(v.lamps, () => p.glow(2, -75, 9, '#ff4a34', 0.8).dot(2, -75, 1.6, '#ffd2c0'))
    })
    p.at(0, -44, () => p.fill(v.mid, roofs(190, 6, 30, 9), 0).faint(v.lamps, () => p.fill('#ffd890', awake(-90, -2, 180, 24, 30, 5, 1.4), 0)))
    p.at(0, -20, () => p.fill(v.near, roofs(190, 6, 26, 17, 24), 0).faint(v.lamps, () => p.fill('#ffcf6e', awake(-88, 4, 176, 18, 18, 6, 2), 0)))
  })
  for (let i = 1; i < 7; i++) p.line([[-86 + i * 24.6, -196], [-86 + i * 24.6, -6]], 2.6, v.bar)
  for (const y of [-136, -112]) p.line([[-86, y], [86, y]], 2.4, v.bar)
  for (let i = 0; i < 7; i++) p.line([[-86 + i * 24.6, -124], [-73.7 + i * 24.6, -136], [-61.4 + i * 24.6, -124], [-73.7 + i * 24.6, -112]], 1.9, v.bar, true)
  p.line(rect(-86, -196, 172, 190, 1), 3, a.key, true).line(rect(-96, -205, 192, 206, 2), 2.2, a.key, true)
  p.fill(a.of('#c8d2c0'), rect(-104, -4, 208, 9, 1), 0).line(rect(-104, -4, 208, 9, 1), 2, a.key, true)
  // Something green, in what was once dinner.
  p.at(-66, -4, () => {
    p.lines([curve([[0, -14], [-4, -26], [-12, -34]]), curve([[1, -14], [3, -30], [10, -40]]), curve([[3, -13], [14, -16], [18, -4], [20, 14]])], 1.8, a.of('#4c7a48'))
    p.fill(a.of('#5f9a58'), many([[-14, -36, -0.6], [-4, -27, 0.5], [11, -43, 0.4], [2, -31, -0.7], [13, -17, 0.9], [20, -4, 2.2], [19, 8, 2.9], [22, 16, 2.6]].map(([x, y, t]) => {
      const at = (u: number, w: number): Pt => [x! + u * Math.cos(t!) - w * Math.sin(t!), y! + u * Math.sin(t!) + w * Math.cos(t!)]
      return curve([at(0, 5), at(-5, -1), at(-4, -5), at(0, -3), at(4, -5), at(5, -1)], true, 3)
    })), 0)
    p.shape(a.of(C.red), [[-8, -15], [8, -15], [6, 0], [-6, 0]], 1.6, a.key).fill(a.of(C.yellow), [[-7.4, -11], [7.4, -11], [6.6, -6], [-6.6, -6]], 0)
  })
}

// On the wall -------------------------------------------------------------------------------------

/** The shirt of the shift, on its nail. */
function uniform(p: Print, a: Air): void {
  p.line([[0, 0], [0, 8]], 2, a.key).dot(0, 0, 2.6, a.key)
  p.shape(a.of('#8fb9cc'), curve([
    [-9, 12], [-25, 17], [-45, 40], [-35, 51], [-27, 45], [-28, 70], [-26, 99], [26, 99], [28, 70], [27, 45], [35, 51], [45, 40], [25, 17], [9, 12], [0, 17],
  ], true, 4), 2, a.key)
  p.shape(a.of('#2f6483'), [[-9, 11], [-15, 17], [-6, 27], [0, 17], [6, 27], [15, 17], [9, 11], [0, 14]], 1.6, a.key)
  p.line([[0, 20], [0, 97]], 1.3, a.key).lines([[[-34, 50], [-44, 40]], [[34, 50], [44, 40]]], 1.4, a.key)
  p.line([[-4, 22], [9, 56], [6, 22]], 1.6, a.of(C.red)).shape(a.of(C.white), rect(3, 55, 13, 17, 1.5), 1.4, a.key).fill(a.of('#5f7f9a'), rect(6, 58, 7, 6, 1), 0)
}

/** Seven sheets for the year, two months on each. One day has a ring round it. */
function days(p: Print, a: Air): void {
  p.line([[0, -8], [0, 0]], 1.4, a.key).dot(0, -8, 2.2, a.key)
  p.shape(a.of(C.white), box(-30, 0, 60, 92), 1.9, a.key).fill(a.of(C.red), box(-29, 1, 58, 5), 0)
  p.inside(box(-26, 9, 52, 35), () => {
    p.fill(a.of('#cfe0c8'), box(-26, 9, 52, 35), 0).fill(a.of('#5f8f5b'), curve([[-28, 32], [-8, 26], [12, 30], [28, 25], [28, 48], [-28, 48]], true, 4), 0)
    // Even on the wall it looks at you.
    p.fill(a.of('#fffaf0'), curve([[-15, 27], [2, 25], [6, 17], [13, 17], [15, 24], [8, 29], [8, 36], [-14, 36]], true, 4), 0)
    p.fill(a.of('#fffaf0'), many([box(-13, 34, 3, 8), box(4, 34, 3, 8)]), 0)
      .fill(a.of(C.ochre), many([[[7, 18], [3, 11], [5, 10], [9, 17]], [[11, 17], [15, 10], [17, 11], [13, 18]]]), 0)
    p.dot(8.4, 21, 0.9, a.key).dot(12, 21, 0.9, a.key).dot(-6, 31, 2.6, a.of(C.brick))
  })
  for (const [k, x] of [[0, -26], [1, 2]] as const) {
    p.fill(a.of(C.red), box(x, 48, 24, 4), 0)
    p.fill(a.of('#5a5148'), many(Array.from({ length: 30 }, (_, i) => box(x + 1 + (i % 7) * 3.4, 55.5 + Math.floor(i / 7) * 6.6, 1.9, 2.6))), 0)
    if (!k) p.lines(Array.from({ length: 25 }, (_, i): Pt[] => [
      [x + 0.4 + (i % 7) * 3.4, 58.6 + Math.floor(i / 7) * 6.6], [x + 3.4 + (i % 7) * 3.4, 55 + Math.floor(i / 7) * 6.6],
    ]), 0.8, a.of(C.blue))
  }
  p.line(oval(18.6, 57, 6.4, 5.4), 1.9, a.of('#e0301e'), true)
}

/** Home, ten centimetres by fifteen, held up by tape. */
function photo(p: Print, a: Air): void {
  p.shape(a.of(C.white), box(-21, -15.5, 42, 31), 1.7, a.key)
  p.inside(box(-18, -12.5, 36, 25), () => {
    p.fill(a.of('#b9d6d2'), box(-18, -13, 36, 26), 0).fill(a.of('#6f9a5c'), curve([[-20, -1], [-8, -5], [6, -3], [20, -6], [20, 14], [-20, 14]], true, 4), 0)
    p.fill(a.of('#f0cf86'), box(-11, 0, 24, 8), 0).fill(a.of('#a5442a'), [[-15, 1], [-10, -7], [12, -7], [17, 1]], 0)
    p.fill(a.of('#5a3324'), many([box(-6, 2.4, 3, 5.6), box(0, 2.4, 3, 5.6), box(6, 2.4, 3, 5.6)]), 0).fill(a.of('#c78a5a'), box(-18, 8, 36, 5), 0)
    p.line([[-13.4, 9], [-13, -8]], 1.1, a.of('#6a4a34')).fill(a.of('#3f6d4a'), curve([[-19, -6], [-13, -11.6], [-7, -6], [-10.6, -8], [-13, -5.4], [-15.6, -8]], true, 3), 0)
  })
  for (const [x, y, t] of [[-20, -15, -0.7], [20, -15, 0.7]] as const) p.at(x, y, () => p.faint(0.8, () => p.fill(a.of('#f0dca6'), box(-6, -2.6, 12, 5.2), 0)), t)
}

/** Three chargers in one socket, like everywhere. Each has a lamp of its own. In the morning one is still there: somebody always forgets one. */
function socket(p: Print, a: Air, all: boolean): void {
  if (all) p.line(curve([[16, 8], [22, 24], [13, 40], [20, 50], [15, 62]]), 2.4, a.of('#5a5048')).line(curve([[0, 18], [4, 34], [-3, 46]]), 2.4, a.of('#d98c78'))
  p.shape(a.of('#e9e0ca'), rect(-13, -17, 26, 26, 3), 1.8, a.key).shape(a.of('#fbf4e2'), rect(-8, -11, 16, 18, 2), 1.6, a.key)
  p.shape(a.of('#fbf4e2'), rect(-24, -9, 16, 15, 3), 1.7, a.key).dot(-20, -5, 1.6, '#7dffb0')
  if (all) {
    p.shape(a.of('#5a5048'), rect(8, -8, 17, 16, 3), 1.7, a.key).shape(a.of('#e8a08a'), rect(-7.6, 5, 16, 15, 3), 1.7, a.key)
    p.dot(20, -4, 1.6, '#ff6a50').dot(0, 12, 1.6, '#8fd0ff')
  }
}

/** Everybody rents to a gecko. */
function gecko(p: Print, a: Air): void {
  for (const [x, y, u, v] of [[-5, -9, -14, -14], [5, -9, 14, -13], [-4, 7, -13, 14], [5, 7, 14, 12]] as const) {
    p.line([[x, y], [(x + u) / 2, (y + v) / 2 - 2], [u, v]], 3, a.key)
    for (const k of [-0.7, 0, 0.7]) p.line([[u, v], [u + Math.cos(Math.atan2(v, u) + k) * 4.4, v + Math.sin(Math.atan2(v, u) + k) * 4.4]], 1.5, a.key)
  }
  p.fill(a.key, curve([
    [0, -24], [5, -20], [5.4, -14], [3.6, -10], [5.6, 0], [3.4, 11], [5, 22], [11, 30], [18, 31], [10, 33.4], [2.4, 26], [-2.6, 12], [-5.6, 0], [-3.6, -10], [-5.4, -14],
    [-5, -20],
  ], true, 4), 0)
}

// On the floor ------------------------------------------------------------------------------------

/** A wardrobe of cloth on a frame of pipes. The zip gave up in October, the pegs hold what they can. */
function wardrobe(p: Print, a: Air): void {
  for (const x of [-56, 56]) p.line([[x, -8], [x, 0]], 5, a.key)
  const cloth = curve([[-62, -5], [-64, -120], [-62, -240], [-54, -255], [0, -259], [54, -255], [62, -240], [64, -120], [62, -5]], false, 5)
  const door = curve([[-2, -238], [26, -234], [46, -216], [47, -140], [46, -46], [32, -40], [14, -76], [2, -130], [-4, -190]], true, 5)
  p.shape(a.of('#d08e9c'), cloth, 2.4, a.key)
  p.inside(cloth, () => {
    p.fill(a.of('#b5708a'), curve([[52, -262], [55, -180], [51, -90], [56, 0], [80, 0], [80, -262]], true, 4), 0)
    for (let i = 0; i < 40; i++) {
      const [x, y] = [-58 + (i % 5) * 28 + (Math.floor(i / 5) % 2) * 14, -244 + Math.floor(i / 5) * 32]
      p.fill(a.of('#f7e3d6'), many([0, 1, 2, 3].map((k) => oval(x + Math.cos(k * 1.571 + 0.6) * 4.4, y + Math.sin(k * 1.571 + 0.6) * 4.4, 3.3))), 0).dot(x, y, 1.7, a.of(C.yellow))
    }
  })
  p.line(cloth, 2.4, a.key, true).fill(a.key, door, 0)
  p.inside(door, () => {
    p.line([[-10, -212], [52, -210]], 2.4, a.of(C.grey))
    for (const [x, y, long, c] of [[40, -206, 96, C.green], [27, -206, 118, C.yellow], [13, -207, 104, C.white], [2, -207, 90, C.blue]] as const) {
      p.line([[x, y - 5], [x, y + 3]], 1.4, a.of(C.grey))
      p.shape(a.of(c), curve([[x - 3, y + 3], [x - 11, y + 11], [x - 10, y + long], [x + 9, y + long], [x + 11, y + 11], [x + 3, y + 3]], true, 4), 1.6, a.key)
    }
    p.shape(a.of(C.brick), curve([[4, -92], [22, -98], [40, -88], [52, -70], [50, -38], [20, -36]], true), 1.6, a.key)
  })
  p.line(door, 2, a.key, true)
  // The flap has fallen to one side; its lining shows.
  p.shape(a.of('#efc6c4'), curve([[-2, -238], [-4, -190], [2, -130], [14, -76], [32, -40], [12, -54], [-8, -100], [-17, -160], [-17, -214]], true, 5), 2, a.key)
  p.line(curve([[-46, -8], [-47, -120], [-45, -216], [-30, -234], [-2, -238]]), 1.8, a.key)
    .line(curve([[-42.6, -8], [-43.6, -120], [-41.6, -214], [-28, -230.6], [-4, -234.6]]), 1, a.key)
  for (const [x, y, c, t] of [[40, -40, C.yellow, 0.1], [22, -58, C.green, 0.5], [-16, -196, C.blue, 1.4]] as const) {
    p.at(x, y, () => p.shape(a.of(c), rect(-11, -3.2, 22, 6.4, 1.6), 1.5, a.key).line([[-1, -3], [-1, 3]], 1.2, a.key), t)
  }
}

/** The bag everybody in the world goes home with. Half full. */
function bag(p: Print, a: Air, s: Air): void {
  const body = curve([[-52, 0], [-55, -36], [-50, -62], [0, -58], [50, -62], [55, -36], [52, 0]], false, 5)
  // The sleeve of a red jacket has made up its mind.
  p.shape(a.of(C.blue), curve([[-6, -54], [0, -76], [18, -80], [34, -72], [42, -56]], true), 2, a.key)
  lit(p, a.of(C.red), s.of(C.red), curve([[-40, -54], [-42, -72], [-24, -84], [-6, -78], [4, -58]], true), [-3, -3], 2, a.key)
  p.fill(a.of('#f2e8d2'), body, 0.4)
  p.inside(body, () => {
    p.fill(blend(a.of('#f2e8d2'), s.of('#f2e8d2'), 0.62), curve([[-60, -70], [-40, -70], [-47, -36], [-43, 4], [-60, 4]], true, 4), 0)
    for (const x of [-44, -22, 0, 22, 44]) p.fill(a.of(C.blue), box(x - 3.4, -66, 4.4, 70), 0).fill(a.of(C.red), box(x + 2.4, -66, 2.6, 70), 0)
    for (const y of [-46, -24, -4]) p.faint(0.75, () => p.fill(a.of(C.blue), box(-60, y - 2.6, 120, 4), 0).fill(a.of(C.red), box(-60, y + 2.6, 120, 2.4), 0))
  })
  const handle = curve([[-24, -50], [-22, -30], [0, -22], [22, -30], [24, -50]])
  p.line(body, 2.3, a.key, true).line(handle, 5, a.key).line(handle, 2, a.of('#7a6a72'))
}

/** Half a helmet, the kind everybody has. */
function helmet(p: Print, a: Air, s: Air, shell: string, stripe: string): void {
  p.line(curve([[-16, -4], [-8, 10], [10, 11], [17, -3]]), 2, a.key)
  lit(p, a.of(shell), s.of(shell), curve([[-26, -2], [-27, -16], [-17, -31], [2, -35], [18, -29], [27, -14], [27, -3], [6, -5], [-10, -1]], true), [-5, -2], 2.3, a.key)
  p.line(curve([[-6, -34], [2, -22], [1, -5]]), 4, a.of(stripe)).line([[25, -4], [40, -1]], 4, a.key)
}

/** It has been turning since April. Somebody has to wear the second helmet. */
function fan(p: Print, a: Air): void {
  p.shape(a.of(C.blue), curve([[-28, 0], [-25, -9], [0, -13], [25, -9], [28, 0]], false, 5), 2.2, a.key).shape(a.of(C.white), rect(-4, -48, 8, 38, 2), 1.9, a.key)
  p.shape(a.of('#dfe6dc'), oval(0, -80, 35), 2.4, a.key)
  for (let i = 0; i < 3; i++) {
    const at = (d: number, t: number): Pt => [Math.cos(i * 2.094 + 0.5 + t) * d, -80 + Math.sin(i * 2.094 + 0.5 + t) * d]
    p.shape(a.of(C.blue), curve([at(5, 0), at(17, -0.4), at(29, -0.2), at(30, 0.5), at(17, 0.7)], true, 4), 1.6, a.key)
  }
  for (let i = 0; i < 18; i++) p.line([[Math.cos(i * 0.349) * 8, -80 + Math.sin(i * 0.349) * 8], [Math.cos(i * 0.349) * 34, -80 + Math.sin(i * 0.349) * 34]], 1, a.key)
  p.line(oval(0, -80, 22), 1, a.key, true).shape(a.of(C.yellow), oval(0, -80, 7.4), 1.7, a.key)
}

/** Dinner. */
function noodles(p: Print, a: Air, s: Air): void {
  lit(p, a.of(C.red), s.of(C.red), [[-17, -38], [17, -38], [12, 0], [-12, 0]], [-3, -1], 2.2, a.key)
  p.fill(a.of(C.yellow), [[-15.4, -28], [15.4, -28], [14, -16], [-14, -16]], 0).text('MÌ', 0, -21.6, 11, a.of(C.brick))
  p.shape(s.of(C.white), curve([[-19, -40], [0, -43], [19, -40], [0, -36.6]], true, 4), 1.8, a.key)
  p.shape(s.of(C.white), curve([[-19, -40], [-26, -52], [-12, -58], [2, -50], [4, -43]], true, 4), 1.7, a.key)
  p.line([[6, -41], [16, -66]], 2.6, a.key).line([[6, -41], [16, -66]], 1.2, a.of(C.white))
}

function pillow(p: Print, a: Air, ink: string): void {
  const shape = curve([[-60, -3], [-64, -16], [-48, -24], [40, -25], [58, -18], [58, -4], [44, 3], [-44, 3]], true)
  p.fill(a.of('#f4ead6'), shape)
  p.inside(shape, () => { p.fill(a.of(C.blue), many(Array.from({ length: 9 }, (_, i) => box(-60 + i * 15, -30, 3, 40))), 0) })
  p.line(shape, 2.4, ink, true)
}

/** Vàng, who rides up front and approves of everything. He has your pillow. One ear is still on duty. */
function dog(p: Print, a: Air, s: Air): void {
  const [coat, lit1] = ['#efae45', blend(a.of('#efae45'), s.of('#efae45'), 0.6)]
  pillow(p, a, C.black)
  p.at(-2, -13, () => {
    const body = curve([[-41, -2], [-48, -18], [-38, -35], [-12, -42], [14, -39], [34, -28], [40, -8], [28, 0], [-30, 1]], true)
    p.fill(lit1, body).inside(body, () => p.fill(a.of(coat), moved(body, -5, 4), 0))
    p.line(body, 2.4, C.black, true).line(curve([[-46, -14], [-36, -4], [-18, -4], [-6, -10]]), 2).line(curve([[-30, -26], [-18, -30], [-8, -24]]), 1.4)
    p.shape(a.of(C.brown), curve([[17, -24], [15, -44], [27, -39], [31, -26]], true, 4), 2)
    const face = curve([[8, -13], [16, -27], [31, -28], [44, -18], [56, -11], [57, -3], [45, 1], [22, 1], [10, -3]], true)
    p.fill(lit1, face).inside(face, () => {
      p.fill(a.of(coat), moved(face, -5, 4), 0).fill(blend(a.of(C.white), s.of(C.white), 0.5), curve([[34, 6], [38, -7], [48, -12], [62, -14], [62, 6]], true, 4), 0)
    })
    p.line(face, 2.4, C.black, true).dot(56.5, -8.6, 2.8)
    p.line(curve([[32, -14], [36, -11.4], [40, -13.6]]), 1.9).shape(a.of(C.brown), curve([[13, -24], [3, -15], [5, -2], [15, -6], [21, -20]], true, 4), 2)
  })
}

/** Kicked off on the way in at night. In the morning they stand side by side. */
function sandal(p: Print, a: Air): void {
  p.shape(a.of(C.green), curve([[-20, 3], [-19, -4], [-4, -4.6], [12, -6], [20, -2], [18, 4], [2, 4.6]], true), 2, a.key).line([[13, -1], [2, -5]], 2.4, a.key)
    .line([[13, -1], [0, 4]], 2.4, a.key)
}

// You ---------------------------------------------------------------------------------------------

/** What the rider wears tomorrow. */
const WEAR = { skin: C.skin, shirt: '#d8452c', jeans: '#3a6485', hair: '#2a2230' } as const

function you(p: Print, a: Air, s: Air): void {
  const part = (what: keyof typeof WEAR, shape: Path, by: Pt = [6, -2], width = 2.6, behind?: string): void => {
    lit(p, a.of(WEAR[what]), s.of(WEAR[what]), shape, by, width, C.black, behind)
  }
  // The left knee is up, with an arm over it.
  part('skin', curve([[-106, -16], [-122, -19], [-140, -12], [-147, -7], [-144, -2], [-126, -1], [-106, -2]], true, 5), [3, -2])
  part('jeans', limb([[-98, -88, 15], [-108, -52, 13], [-114, -18, 11]]), [4, -1])
  part('jeans', limb([[-30, -24, 24], [-72, -62, 21], [-97, -88, 16]]), [5, -2])
  part('skin', limb([[-74, -112, 11.5], [-102, -104, 10], [-128, -108, 7.6]]), [2, -3])
  for (const f of [
    [[-142, -98, 4.4], [-148, -88, 4], [-147, -77, 3.4]], [[-136, -97, 4.4], [-140, -86, 4], [-138, -74, 3.4]], [[-129, -98, 4.2], [-131, -88, 3.8], [-128, -79, 3.2]],
  ] as const) part('skin', limb(f), [1.6, -1], 2)
  part('skin', curve([[-121, -116], [-134, -114], [-146, -103], [-145, -95], [-135, -93], [-124, -95], [-118, -101]], true, 4), [2, -3], 2.2)
  // The right leg lies flat.
  part('jeans', limb([[26, -20, 24], [74, -21, 20], [104, -17, 15]]), [2, -5])
  // The hand behind the phone, the phone, and the thumb in front of it.
  part('skin', curve([[104, -100], [100, -116], [108, -134], [126, -136], [138, -120], [134, -104], [122, -94]], true), [4, -1])
  p.at(121, -146, () => {
    p.shape(C.black, rect(-18, -33, 36, 66, 5), 2.6)
    p.fill('#fbfdf0', rect(-14.6, -28.5, 29.2, 57, 2.4), 0)
    p.fill('#d6e6da', rect(-11, -14, 22, 19, 3), 0).fill(C.red, rect(-8, -10.6, 9, 3, 1), 0).fill('#6f7f80', many([rect(-8, -5, 16, 2.2, 1), rect(-8, -0.8, 11, 2.2, 1)]), 0)
  }, 0.12)
  for (const [x, y] of [[104, -135], [101.6, -125], [101, -115]] as const) part('skin', oval(x, y, 5.6, 4.4), [2, -1], 1.9)
  part('skin', limb([[126, -102, 7.4], [136, -114, 5.4], [131, -130, 4.6]]), [3, 1], 2)
  // The arm.
  part('skin', curve([[68, -108], [76, -76], [84, -56], [95, -50], [106, -60], [128, -98], [122, -108], [108, -110], [98, -88], [93, -100], [88, -108]], true, 5), [5, -2])
  part('shirt', limb([[52, -128, 20], [78, -98, 17]]), [7, -1])
  part('shirt', limb([[-54, -130, 19], [-82, -109, 17]]), [2, -4], 2.6, '#7c3a56')
  // The neck goes into the collar.
  part('skin', limb([[2, -146, 17], [7, -178, 15]]), [6, 0])
  part('shirt', curve([
    [-20, -158], [-44, -149], [-63, -132], [-60, -104], [-54, -76], [-51, -44], [-61, -12], [-34, -2], [0, -4], [36, -1], [63, -12], [55, -46], [57, -78], [61, -106],
    [61, -132], [44, -150], [24, -159], [2, -154],
  ], true), [7, 1], 2.8, '#7c3a56')
  const fold = blend(a.of(WEAR.shirt), C.black, 0.42)
  p.line(curve([[-21, -157], [2, -152], [25, -158]]), 6.4, fold)
  p.at(-2, -149, () => p.shape(a.of(C.white), box(-4, -2, 8, 9), 1.3), 0.3)
  p.lines([
    curve([[-58, -112], [-46, -108], [-37, -98]]), curve([[56, -110], [46, -105], [40, -94]]),
    curve([[-50, -50], [-36, -44], [-26, -32]]), curve([[-52, -38], [-42, -34], [-36, -26]]), curve([[51, -48], [38, -41], [30, -28]]),
  ], 1.9, fold)
  p.at(8, -206, () => head(p, a, s), 0.13)
}

/** Turned to the phone. What it says does something to the corner of the mouth. */
function head(p: Print, a: Air, s: Air): void {
  const { skin, hair } = WEAR
  const [bright, dark] = [s.of('#f4c6a0'), a.of(skin)]
  const face = curve([
    [0, -42], [26, -41], [39, -30], [43, -16], [42.4, -6], [47.6, 0.6], [47.4, 4.8], [43, 7], [45, 13], [43.4, 20], [38, 29], [27, 37], [12, 40], [-6, 38], [-10, 18],
  ], true, 4)
  p.fill(bright, face, 0.4)
  p.inside(face, () => {
    p.fill(blend(dark, bright, 0.55), curve([[52, -46], [42, -27], [30, -9], [24, 12], [25, 30], [16, 46], [-20, 46], [-20, -46]], true), 0)
      .fill(dark, curve([[38, -48], [30, -24], [21, 2], [17, 22], [14, 46], [-20, 46], [-20, -46]], true), 0)
    p.fill(blend(bright, '#f2705c', 0.62), oval(31.4, 12, 5.4, 4), 0)
  })
  p.line(face, 2.5, C.black, true)
  p.dot(37.6, -1.6, 2.5).line(curve([[29, -13], [34, -18], [40.4, -17]]), 2.3, a.of(hair)).line(curve([[35, 17.6], [38.4, 21], [43, 19]]), 1.9)
  // Hair that has been under a helmet since six in the morning.
  lit(p, a.of(hair), s.of('#5a7580'), curve([
    [23, -13], [28, -25], [37, -27], [43, -34], [38, -47], [14, -56], [-14, -54], [-35, -42], [-44, -22], [-41, -7], [-47, 3], [-55, 13], [-46, 16], [-51, 27], [-38, 27],
    [-35, 38], [-22, 32], [-14, 43], [-4, 34], [6, 41], [12, 30], [16, 24], [10, 12], [14, 0],
  ], true, 4), [4.4, 3], 2.6, C.black, '#4c3a72')
  // The light shines through the ear.
  p.shape(blend(bright, '#ff5a3a', 0.5), curve([[13, -8], [20, -12], [26, -6], [23, 5], [17, 10], [12, 6]], true, 4), 2)
    .line(curve([[16.4, -4], [21, -5.6], [20, 1], [16.4, 3.4]]), 1.5, C.brick)
  p.lines([
    curve([[-30, -36], [-10, -46], [14, -46]]), curve([[-39, -16], [-37, -4], [-41, 6]]), curve([[-22, 12], [-19, 22], [-14, 32]]), curve([[-7, 8], [-4, 20], [1, 30]]),
  ], 1.6, blend(a.of(hair), '#8a8ac0', 0.45))
  p.lines([curve([[4, -55], [0, -66], [-10, -70]]), curve([[10, -56], [12, -66], [21, -70]])], 2.1)
}

// The room ----------------------------------------------------------------------------------------

/** How a room lies on the page: how high the eye is, and where the wall meets the floor. */
interface Plan { w: number; h: number; eye: number; foot: number }
/** From centimetres on the floor, across and away from us, to the page. */
const onFloor = (r: Plan) => (x: number, d: number): Pt => [(x * 500) / d, r.eye + 45000 / d]

/** The colours of the bare room. */
interface Paint { wall: Stops; floor: Stops; tile: string; star: string }

/** Wall and tiles. Every second tile has a star, as in every old house in the south. */
function shell(p: Print, r: Plan, key: string, c: Paint): void {
  const [x0, x1, y0] = [-r.w / 2 - 8, r.w / 2 + 8, -r.h - 10]
  const wall = box(x0, y0, x1 - x0, r.foot - y0)
  p.wash(c.wall, wall).block('#00000000', wall, 0.5).wash(c.floor, box(x0, r.foot, x1 - x0, 12 - r.foot))
  const at = onFloor(r)
  const far = 45000 / (r.foot - r.eye)
  const [tiles, stars]: [Pt[][], Pt[][]] = [[], []]
  for (let d = far; d > 100; d -= 20) for (let i = -16; i < 16; i++) {
    if ((i + Math.round((far - d) / 20)) % 2 === 0 || Math.abs((i * 10000) / d) > r.w / 2 + 140) continue
    const on = (u: number, v: number): Pt => at((i + u) * 20, d - v * 20)
    tiles.push([on(0, 0), on(1, 0), on(1, 1), on(0, 1)])
    stars.push([[0.5, 0.04], [0.6, 0.4], [0.96, 0.5], [0.6, 0.6], [0.5, 0.96], [0.4, 0.6], [0.04, 0.5], [0.4, 0.4]].map(([u, v]) => on(u!, v!)))
  }
  p.fill(c.tile, many(tiles), 0).fill(c.star, many(stars), 0).line([[x0, r.foot], [x1, r.foot]], 2, key)
}

/** Light through the bars of a gate: `n` fields by `m`, falling to the right. */
const lattice = (x: number, y: number, w: number, h: number, slope: number, n: number, m: number, gap: number): Pt[] => {
  const fields: Pt[][] = []
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [a, b, c, d] = [x + (i * w) / n + gap / 2, x + ((i + 1) * w) / n - gap / 2, y + (k * h) / m + gap / 2, y + ((k + 1) * h) / m - gap / 2]
    fields.push([[a, c + (a - x) * slope], [b, c + (b - x) * slope], [b, d + (b - x) * slope], [a, d + (a - x) * slope]])
  }
  return many(fields)
}

/** A sedge mat, from `far` to `near` centimetres away, `half` to either side of `mid`. */
function mat(p: Print, r: Plan, a: Air, mid: number, near: number, far: number, half: number): void {
  const at = onFloor(r)
  const band = (v0: number, v1: number): Pt[] => {
    const [d0, d1] = [far + (near - far) * v0, far + (near - far) * v1]
    return [at(mid - half, d0), at(mid + half, d0), at(mid + half, d1), at(mid - half, d1)]
  }
  p.shape(a.of('#e2cf96'), band(0, 1), 2.4, a.key)
  for (const [v0, v1, c] of [
    [0.05, 0.11, C.red], [0.14, 0.17, C.green], [0.2, 0.22, C.red], [0.78, 0.8, C.red], [0.83, 0.86, C.green], [0.89, 0.95, C.red],
  ] as const) p.fill(a.of(c), band(v0, v1), 0)
}

/** The same mat, rolled up, with the pillow on it. */
function roll(p: Print, a: Air): void {
  p.at(4, -25, () => pillow(p, a, a.key), 0.03, 0.8)
  p.shape(a.of('#e2cf96'), rect(-72, -26, 144, 26, 12), 2.3, a.key)
  for (const [x, w, c] of [[-54, 6, C.red], [-45, 3, C.green], [34, 3, C.green], [40, 6, C.red]] as const) p.fill(a.of(c), box(x, -25, w, 24), 0)
  p.shape(a.of('#cdb67c'), oval(62, -13, 10, 13), 2.2, a.key).swirl(62, -13, 6, a.key, 1.4)
  p.lines([[[-14, -26], [-14, 0]], [[-10, -26], [-10, 0]]], 1.8, a.of(C.brick))
}

/** Steam: `h` high, standing on (x, y). */
const steam = (p: Print, x: number, y: number, h: number, colour: string): void => {
  for (const [dx, k, w] of [[-5, h, 3.4], [4, h * 0.72, 2.6]] as const) {
    p.faint(0.6, () => p.line(curve([[x + dx, y], [x + dx - 6, y - k * 0.3], [x + dx + 5, y - k * 0.62], [x + dx - 3, y - k]]), w, colour))
  }
}

/** Where everything is. One room, hung twice: upright for a phone, wide for a computer. */
interface Hang {
  plan: Plan
  /** How big the things at the wall are, and how big you are and what is on the floor with you. */
  k: number
  s: number
  window: Pt; uniform: Pt; days: Pt; photo: Pt; gecko: readonly [x: number, y: number, turn: number]; socket: Pt; wardrobe: Pt
  fan: Pt; bag: Pt; you: Pt; dog: Pt; noodles: Pt; sandals: Pt
  /** The sandals as they fell. */
  kicked?: readonly (readonly [x: number, y: number, turn: number])[]
  /** The middle of the mat, in centimetres. */
  mat: number
  /** The lamp in the alley: the light on the wall, and where it is strong and where it ends. */
  lamp: Pt[]
  from: Pt
  to: Pt
  /** The morning: the door of light on the wall, its foot at our own feet, your shadow in it and which way that looks, and the dog's: how far in front of you. */
  door: readonly [left: number, right: number, top: number]
  near: readonly [left: number, right: number]
  shadow: readonly [x: number, look: 1 | -1, size: number]
  ahead: readonly [x: number, size: number]
  rolled: Pt
  gone: readonly [x: number, y: number, turn: number]
}
const TALL: Hang = {
  plan: { w: 500, h: 890, eye: -470, foot: -318 }, k: 0.95, s: 1,
  window: [-50, -386], uniform: [97, -600], days: [165, -592], photo: [172, -473], gecko: [94, -475, 1.4], socket: [168, -418], wardrobe: [-211, -314],
  fan: [-164, -262], bag: [180, -226], you: [18, -212], dog: [-158, -188], noodles: [118, -176], sandals: [-50, -286], mat: 0,
  lamp: lattice(50, -640, 180, 194, 0.2, 5, 2, 9), from: [60, -450], to: [226, -650],
  door: [45, 205, -560], near: [-226, 194], shadow: [99.6, 1, 0.85], ahead: [74.6, 0.98], rolled: [-66, -308], gone: [-90, -626, -0.9],
}
const WIDE: Hang = {
  plan: { w: 1000, h: 565, eye: -352, foot: -178 }, k: 1.08, s: 1.06,
  window: [-252, -262], uniform: [-76, -512], days: [14, -508], photo: [-9, -372], gecko: [-78, -368, 1.4], socket: [18, -304], wardrobe: [-436, -174],
  fan: [-376, -118], bag: [28, -88], you: [-184, -92], dog: [-366, -58], noodles: [-74, -52], sandals: [-112, -152], mat: -64,
  kicked: [[-190, -28, -0.35], [-141, -20, 0.5]],
  lamp: lattice(-132, -548, 216, 212, 0.14, 4, 2, 11), from: [-110, -340], to: [130, -520],
  door: [-48, 160, -470], near: [-82, 278], shadow: [82, -1, 1.05], ahead: [74.6, 0.98], rolled: [-250, -166], gone: [-196, -520, -0.9],
}

function night(h: Hang): Figure {
  const { plan: r, k, s } = h
  return {
    w: r.w, h: r.h, under: 8,
    draw(p) {
      const put = (at: Pt, draw: () => void, turn = 0, size = s): void => void p.at(at[0], at[1], draw, turn, size)
      shell(p, r, NIGHT.key, {
        wall: [[0, '#0e1030'], [0.45, '#1a1d48'], [1, '#2a2a5e']], floor: [[0, '#2b2856'], [0.5, '#1f1f49'], [1, '#12132f']], tile: '#2c2859', star: '#232350',
      })
      const wall = (a: Air): void => {
        put(h.uniform, () => uniform(p, a), 0, k)
        put(h.days, () => days(p, a), 0, k)
        put(h.photo, () => photo(p, a), -0.05, k * 1.15)
        put([h.gecko[0], h.gecko[1]], () => gecko(p, a), h.gecko[2], k)
      }
      put(h.window, () => pane(p, NIGHT, LATE), 0, k)
      wall(NIGHT)
      p.inside(h.lamp, () => {
        p.wash([[0, '#e8a052'], [0.6, '#b0694c'], [1, '#4e3a5c']], box(-r.w / 2, -r.h - 10, r.w, r.h), h.from, h.to)
        wall(STREET)
      })
      put(h.wardrobe, () => wardrobe(p, NIGHT), 0, k)
      mat(p, r, NIGHT, h.mat, 152, 250, 80)
      put(h.fan, () => fan(p, NIGHT))
      put([h.fan[0], h.fan[1] - 96 * s], () => helmet(p, NIGHT, NIGHT, C.white, C.red), -0.06, s * 1.2)
      const phone: Pt = [h.you[0] + 121 * s, h.you[1] - 146 * s]
      p.glow(phone[0], phone[1], 210 * s, '#4fb6b8', 0.42)
      put(h.socket, () => socket(p, between(NIGHT, SCREEN, 0.5), true), 0, k)
      put(h.bag, () => bag(p, between(NIGHT, SCREEN, 0.22), SCREEN))
      put([h.bag[0] + 14 * s, h.bag[1] - 74 * s], () => helmet(p, between(NIGHT, SCREEN, 0.4), SCREEN, C.yellow, C.red), 0.08)
      p.glow(phone[0], phone[1], 84 * s, '#e6fff2', 0.55)
      p.line(curve([
        [h.socket[0] - 18 * k, h.socket[1] + 4], [phone[0] + 34 * s, phone[1] - 10], [phone[0] + 40 * s, phone[1] + 50 * s], [phone[0] + 12 * s, phone[1] + 66 * s],
        [phone[0], phone[1] + 40 * s],
      ]), 2.4, '#e9f4e4')
      put(h.you, () => you(p, NIGHT, SCREEN))
      put(h.dog, () => dog(p, NIGHT, SCREEN))
      if (h.kicked) for (const [x, y, turn] of h.kicked) put([x, y], () => sandal(p, between(NIGHT, SCREEN, 0.16)), turn)
      steam(p, h.noodles[0] + 4, h.noodles[1] - 50 * s, 62 * s, '#d6f0e0')
      put(h.noodles, () => noodles(p, between(NIGHT, SCREEN, 0.25), SCREEN))
    },
  }
}

const EARLY: View = {
  sky: [[0, '#3b478a'], [0.4, '#8573ac'], [0.7, '#ee9c8c'], [1, '#ffe2a2']],
  far: '#c495a8', lit: '#f2b192', shade: '#7a689c', mid: '#8d78a6', near: '#4c4c86', lamps: 0.45, bar: '#1f1f48',
}

/** Drawn round the origin, then turned, made larger or smaller, and put where it belongs. */
const set = (s: Path, x: number, y: number, turn = 0, size = 1): Pt[] =>
  s.map(([u, v]) => [x + (u * Math.cos(turn) - v * Math.sin(turn)) * size, y + (u * Math.sin(turn) + v * Math.cos(turn)) * size])
/** The head stands on the neck, a little toward the photo. */
const onNeck = (s: Path): Pt[] => set(s, 1, -121, -0.05, 0.88)

/**
 * Your shadow from the knees up, on its way out: one look at the photo, one hand up for the gecko, and what you carry pulls a shoulder down.
 * It is cut like paper, one piece over the other. Of each, first what is dark, then what is light again inside it.
 */
type Shade = readonly [dark: Path, ...light: Path[]]
const WAVING: readonly Shade[] = [
  // Half a shell, wider than the head in it and lower behind, with a long flat peak.
  [onNeck(curve([
    [-38, -26], [-40.4, -44], [-36, -63], [-22, -78], [-3, -83.6], [16, -79.6], [29, -68], [34.4, -54], [34, -42.4], [30, -40.6], [18, -38], [0, -34], [-18, -29], [-31, -24],
  ], true, 5))],
  [onNeck(curve([[26, -62], [37, -60], [47, -57], [55, -53.4], [56.8, -50.6], [54.4, -48.4], [45, -49.4], [36, -50], [26, -49]], true, 4))],
  // The face, and the strap that stands a little off the cheek.
  [onNeck(curve([
    [-16, -44], [26, -45], [27, -36], [28.4, -31.6], [31.6, -27], [29.2, -23.8], [30.2, -21], [28.8, -18.8], [29.4, -16.2], [27.8, -13.8], [29, -9.6],
    [26, -4], [19, -1.4], [11, 1], [10, 10], [-12, 10], [-11, -4], [-16, -18],
  ], true, 4)), onNeck(curve([[7.6, -38], [8.6, -27], [12, -16.4], [17.6, -8.6], [25, -6.4], [21, -11], [16.4, -18.6], [12.6, -28]], true, 4))],
  // Chin-long hair that has a will of its own.
  [onNeck(curve([
    [-27, -38], [-29, -24], [-31, -16], [-36, -10], [-29.6, -10], [-31, -4.6], [-24, -7.6], [-20, -2.6], [-15, -7.6], [-9, -6], [-6, -18], [-8, -38],
  ], true, 4))],
  // A jacket with a collar and a hem.
  [curve([
    [-26, -48], [-25.4, -70], [-26, -90], [-27, -103], [-23, -115], [-12, -120.6], [-10.6, -127], [9, -126], [11, -118], [19, -111], [24, -101], [25, -86], [25, -68], [25.6, -46], [0, -44],
  ], true, 4)],
  [[[-22, -52], [20, -52], [19.6, 1], [2.4, 1], [0, -40], [-4, 1], [-23, 1]]],
  // One arm up …
  [limb([[-17, -106, 9.6], [-31, -97, 8.8], [-44, -90, 7.4]])],
  [limb([[-44, -90, 7.4], [-48.6, -114, 7.8], [-50, -140, 7]])],
  [set(curve([
    [-4.4, 4], [-4.8, -5], [-8, -12], [-8.8, -20], [-8, -27.4], [-5.2, -28.8], [-4.2, -26.8], [-3.4, -32.2], [-0.6, -33], [0.2, -30.2], [1.2, -34.2], [3.8, -34.2], [4.4, -30.8],
    [5.8, -31.6], [7.6, -30], [7.2, -22], [6.4, -15], [9, -19.4], [11.6, -18.6], [11, -12], [8, -5.6], [5, -1], [4.4, 4],
  ], true, 4), -50, -148, -0.08)],
  // … and one down, as long as the bag makes it.
  [limb([[17, -101, 9], [29, -84, 7.8], [35.6, -67, 6.6]])],
  [set(curve([[-3.6, -8], [-5.4, -3], [-6.4, 2.6], [-3, 6.6], [3, 6.6], [6.8, 3], [6, -3], [3.6, -8]], true, 4), 38, -57.4, -0.3)],
]
const LUGGAGE: readonly Shade[] = [
  [curve([[38.6, -57], [45.4, -47], [51.4, -37], [46.6, -31], [32, -31], [27, -37], [32, -47]], true, 3), [[39, -50.4], [45.4, -39], [32.8, -39]]],
  [curve([[23.4, -28], [28, -38], [40, -36], [53, -38], [63.4, -34.6], [69, -24], [68.4, -13], [61.6, -6.4], [45, -4], [29.6, -6], [23.8, -14]], true, 4)],
  [set([[-9.6, -12], [9.6, -12], [9.6, 4], [-9.6, 4]], 59.4, -36, 0.09)],
  [set(curve([[-1.4, 1.6], [-1.6, -1], [-5, 1], [-6.6, -1.4], [-4.4, -4.4], [0, -2.4], [4.4, -4.4], [6.6, -1.4], [5, 1], [1.6, -1], [1.4, 1.6]], true, 3), 60.8, -48.6, 0.09)],
]
/** Vàng sits by the bag, looks up at you and would like to know what takes so long. */
const AHEAD: readonly Shade[] = [
  // Throat, chest, one paw, a round back.
  [curve([[4, -45], [6, -34], [5, -24], [8, -14], [8, -5], [3, -3], [2, 1], [35, 1], [37, -8], [34, -20], [27, -32], [22, -44], [14, -54]], true, 4)],
  // The nose is up, one ear is on duty, the other one has the day off.
  [set(curve([[-21, -5], [-22.4, -1.4], [-19.4, 2.6], [-11, 6.4], [-2, 11], [9, 9], [11, 1], [9, -7], [2, -10.4], [-5, -9.4], [-9.6, -5.6], [-16, -4.6]], true, 4), 14.6, -50.6, 0.48)],
  [set(curve([[-4, 3], [-1.6, -8], [3, -15], [5.6, -6], [5, 4]], true, 3), 18, -58, 0.3)],
  [set(curve([[-3, -1], [3, -3], [8, 3], [8, 12], [3, 11], [-1, 6]], true, 3), 21, -55, -0.1)],
  [limb([[33, -5, 4], [39.4, -7, 3], [41.6, -16, 2.6], [38.4, -25, 1.6]])],
]

/** The empty room. The door behind us stands open. */
function dawn(h: Hang): Figure {
  const { plan: r, k, s } = h
  const [left, right, top] = h.door
  const [x, look, z] = h.shadow
  const [n0, n1] = h.near
  const mid = (n0 + n1) / 2 + (x - (left + right) / 2) * 3
  /** What stands on the floor between two points, dark from the wall to our own feet. */
  const along = (u0: number, u1: number): Pt[] => [[x + u0 * look * z, r.foot - 1], [x + u1 * look * z, r.foot - 1], [mid + u1 * look * 3.8, 14], [mid + u0 * look * 3.8, 14]]
  const [dx, big] = h.ahead
  const pieces: Shade[] = [...WAVING, ...LUGGAGE, ...AHEAD.map(([dark]): Shade => [set(dark, dx, 0, 0, big)])]
  // All that is dark goes round one way and lies on each other as it likes, all that is light the other way.
  const way = (shape: Path, dark: boolean): Path => (area(shape) > 0 === dark ? shape : [...shape].reverse())
  const onWall = (shape: Path): Pt[] => shape.map(([u, v]) => [x + u * look * z, r.foot + v * z])
  const shadow = many([
    ...pieces.map(([dark]) => way(onWall(dark), true)), ...[along(-23, -4), along(2.4, 19.6), along(dx + 2 * big, dx + 60 * big)].map((s) => way(s, true)),
    ...pieces.flatMap(([, ...light]) => light.map((s) => way(onWall(s), false))),
  ])
  return {
    w: r.w, h: r.h, under: 8,
    draw(p) {
      const put = (at: Pt, draw: () => void, turn = 0, size = s): void => void p.at(at[0], at[1], draw, turn, size)
      const early: Paint = { wall: [[0, '#2a2f68'], [0.5, '#4c4b8a'], [1, '#77689f']], floor: [[0, '#6d5f98'], [1, '#3c3c78']], tile: '#7a6aa2', star: '#655a94' }
      shell(p, r, DAWN.key, early)
      put(h.window, () => pane(p, DAWN, EARLY), 0, k)
      put(h.wardrobe, () => wardrobe(p, DAWN), 0, k)
      const rest = (a: Air): void => {
        put(h.uniform, () => uniform(p, a), 0, k)
        put(h.days, () => days(p, a), 0, k)
        put(h.photo, () => photo(p, a), -0.05, k * 1.15)
        put(h.socket, () => socket(p, a, false), 0, k)
        p.at(h.socket[0], h.socket[1], () => p.line(curve([[-17, 6], [-18.6, 13], [-14, 20], [-16, 28]]), 2.2, a.of(C.white)), 0, k)
      }
      rest(DAWN)
      p.inside([[n0, 14], [n1, 14], [right, r.foot], [right, top], [left, top], [left, r.foot]], () => {
        shell(p, r, SUN.key, { wall: [[0, '#f0906c'], [0.55, '#f7a878'], [1, '#ffd79a']], floor: [[0, '#ffcf92'], [1, '#ffe6b4']], tile: '#f7b985', star: '#ffd9a0' })
        rest(SUN)
        // In your shadow the room is as it was.
        p.inside(shadow, () => {
          shell(p, r, DAWN.key, early)
          rest(DAWN)
        })
      })
      put([h.gone[0], h.gone[1]], () => gecko(p, DAWN), h.gone[2], k)
      put(h.rolled, () => roll(p, DAWN))
      for (const k of [0, 1]) put([h.sandals[0] + k * 5, h.sandals[1] + k * 11], () => sandal(p, DAWN), 0, s * 0.84)
      put(h.fan, () => fan(p, DAWN))
    },
  }
}

export const room: Company = { cuts: { tall: night(TALL), wide: night(WIDE), tallDawn: dawn(TALL), wideDawn: dawn(WIDE) } }
