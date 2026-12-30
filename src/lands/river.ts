import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng, type Rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Layout, Live, Look } from './land.ts'

/**
 * Huế in rain too fine to see: celadon, paper white and pine green, and the only colours are a violet dress and the incense that is put
 * out to dry before Tết. Nothing here is in a hurry, not even the bicycles that overtake you.
 */

const HAZE = '#f7eed9'
const WET = '#b7c7c1'
const KEY = '#3f423f'
const PINE = '#42645a'
const NEEDLE = '#688b74'
const VIOLET = '#6b3a80'
const HAT = '#efdfb6'
const TILE = '#8b6d61'

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
/** A straight rod. */
const rod = ([x0, y0]: Pt, [x1, y1]: Pt, w: number): Pt[] => {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1
  const [nx, ny] = [((y1 - y0) / long) * (w / 2), (-(x1 - x0) / long) * (w / 2)]
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
}
/** Height of an outline at x. */
const on = (line: Path, x: number): number => {
  const i = Math.max(1, line.findIndex((q) => q[0] >= x))
  const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}
/** A round-headed opening that stands on (x, y). */
const arched = (x: number, y: number, half: number, high: number): Pt[] => [[x - half, y], ...oval(x, y - high + half, half, half, Math.PI, Math.PI * 2), [x + half, y]]
/** One long leaf, pointed at both ends. */
const lock = (x: number, y: number, a: number, long: number, wide: number): Pt[] => ([[0, 0], [long * 0.4, -wide / 2], [long, 0], [long * 0.4, wide / 2]] as Pt[])
  .map(([u, v]): Pt => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)])
/** The same number between 0 and 1 for the same n, whenever you ask. */
const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}
/** Hills far off in the wet air, each peak where it is told to be. */
const range = (half: number, peaks: readonly (readonly [x: number, h: number, w: number])[], seed: number, rough = 1): Pt[] => {
  const r = rng(seed)
  const [a, b] = [r() * 9, r() * 9]
  const out: Pt[] = [[-half, 0]]
  for (let x = -half; x <= half; x += 16) {
    let y = 0
    for (const [px, h, w] of peaks) y = Math.max(y, h * Math.exp(-(((x - px) / w) ** 2)))
    out.push([x, -y - (Math.sin(x * 0.034 + a) * 4 + Math.sin(x * 0.09 + b) * 2) * rough * Math.min(1, y / 40)])
  }
  return [...out, [half, 0]]
}

// The pagoda ---------------------------------------------------------------------------------------------

/** Width and height of the seven floors of Phước Duyên tower. */
const FLOORS = [[110, 43], [100, 40.5], [90, 38], [80, 35.5], [70, 33], [59.5, 30.5], [49.5, 28]] as const

/**
 * Eight sides, three of them in sight, and seven floors, each a little narrower than the one below. We look up at it from the water, so
 * every ring bows a little in the middle. The eaves hardly stick out and are all but straight: that is how you know Huế from a distance.
 */
function tower(p: Print, foot: number): void {
  let y = foot
  FLOORS.forEach(([w, h], i) => {
    const bow = 1.2 + i * 0.5
    const roof = 7.4 - i * 0.35
    const [a, b] = [w / 2, w * 0.207]
    const top = y - h + roof
    const face = (x0: number, d0: number, x1: number, d1: number, colour: string): void =>
      void p.fill(colour, [[x0, y - d0], [x1, y - d1], [x1 * 0.985, top - d1], [x0 * 0.985, top - d0]], 0)
    face(-a, 0, -b, bow, '#dfb292')
    face(-b, bow, b, bow, '#ecd5b6')
    face(b, bow, a, 0, '#a97868')
    // Blind arches on the sides, and one that is open in the middle, between two strips of white plaster.
    p.fill('#c99a7e', arched(-(a + b) / 2, y - bow * 0.5 - 4, w * 0.048, h * 0.46), 0).fill('#8f6258', arched((a + b) / 2, y - bow * 0.5 - 4, w * 0.048, h * 0.46), 0)
    p.fill('#fbf5e6', many([-1, 1].map((s) => rect(s * b * 0.72 - 1.5, top - bow + 2, 3, h - roof - 3, 0))), 0)
    p.fill('#5d3f3a', arched(0, y - bow - 3, w * 0.07, h * 0.54), 0)
    // What the eaves keep dry is a little darker.
    p.faint(0.32, () => p.fill('#6d4a42', [[-a, top], [-b, top - bow], [b, top - bow], [a, top], [a, top + 5], [b, top + 5 - bow], [-b, top + 5 - bow], [-a, top + 5]], 0))
    const [A, B] = [a * 1.17 + 1, (a * 1.17 + 1) * 0.414]
    const [n, m] = [(FLOORS[i + 1]?.[0] ?? 34) / 2 + 2, ((FLOORS[i + 1]?.[0] ?? 34) / 2 + 2) * 0.414]
    const back = top - roof
    p.fill('#a4877a', [[-A, top - 2.4], [-B, top - bow], [-m, back - bow], [-n, back]], 0)
    p.fill('#947567', [[-B, top - bow], [B, top - bow], [m, back - bow], [-m, back - bow]], 0)
    p.fill('#6f534c', [[B, top - bow], [A, top - 2.4], [n, back], [m, back - bow]], 0)
    // The edge of the tiles, with the smallest of curls at each corner.
    p.fill('#594541', [[-A - 1.6, top - 4.4], [-A + 4, top - 0.8], [-B, top - bow], [B, top - bow], [A - 4, top - 0.8], [A + 1.6, top - 4.4], [A - 2, top + 1.6],
      [B, top + 1.9 - bow], [-B, top + 1.9 - bow], [-A + 2, top + 1.6]], 0)
    y = back
  })
  p.fill('#8b6d61', curve([[-18, y + 1], [-13, y - 7], [0, y - 11], [13, y - 7], [18, y + 1]], false, 4), 0)
  p.fill('#d3a550', curve([[-4, y - 9], [-7.5, y - 16], [-3, y - 21], [-4.6, y - 26], [0, y - 36], [4.6, y - 26], [3, y - 21], [7.5, y - 16], [4, y - 9]], false, 4), 0)
  p.fill('#a87b3c', curve([[1, y - 9], [2, y - 21], [0, y - 36], [4.6, y - 26], [3, y - 21], [7.5, y - 16], [4, y - 9]], false, 4), 0)
}

/** Somebody far away: a coat, a head and perhaps a hat. `t` is how tall. */
function soul(p: Print, x: number, y: number, t: number, coat: string, hat: string | undefined = HAT, legs = KEY): void {
  p.fill(legs, [[x - t * 0.09, y], [x - t * 0.12, y - t * 0.42], [x + t * 0.12, y - t * 0.42], [x + t * 0.1, y]], 0)
  p.fill(coat, curve([[x - t * 0.17, y - t * 0.24], [x - t * 0.15, y - t * 0.66], [x, y - t * 0.78], [x + t * 0.15, y - t * 0.66], [x + t * 0.18, y - t * 0.22]], true, 3), 0)
  p.fill(C.skin, oval(x, y - t * 0.86, t * 0.1), 0)
  if (hat) p.fill(hat, [[x - t * 0.27, y - t * 0.86], [x, y - t * 1.08], [x + t * 0.27, y - t * 0.86]], 0)
}

/** One pine: a thin trunk with a bend in it and flat clouds of needles, wet through. */
function pine(r: Rng, x: number, y: number, h: number): { trunk: Pt[][]; dark: Pt[][]; lit: Pt[][] } {
  const lean = (r() - 0.5) * h * 0.22
  const phase = r() * 6
  const spine = (t: number): Pt => [x + lean * t + Math.sin(t * 4.4 + phase) * h * 0.028, y - h * t]
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i <= 8; i++) {
    const [[sx, sy], w] = [spine((i / 8) * 0.94), h * 0.017 * (1.25 - i / 8)]
    left.push([sx - w, sy])
    right.push([sx + w, sy])
  }
  const trunk: Pt[][] = [[...left, ...right.reverse()]]
  const dark: Pt[][] = []
  const lit: Pt[][] = []
  const pads = 6
  for (let i = 0; i < pads; i++) {
    const t = 0.52 + (i / (pads - 1)) * 0.46
    const side = i === pads - 1 ? 0 : i % 2 ? 1 : -1
    const w = h * (0.46 - i * 0.034) * (0.85 + r() * 0.3)
    const high = h * (0.085 + r() * 0.025)
    const [sx, sy] = spine(t)
    const [cx, cy] = [sx + side * w * 0.34, sy + (r() - 0.5) * h * 0.02]
    if (side) trunk.push(rod(spine(t - 0.07), [cx, cy], h * 0.012))
    const cloud = (px: number, py: number, k: number): Pt[] =>
      curve([[px - w * 0.54 * k, py + 1], [px - w * 0.36 * k, py - high * 0.62 * k], [px - w * 0.14 * k, py - high * 0.74 * k], [px + w * 0.04 * k, py - high * 1.1 * k],
        [px + w * 0.24 * k, py - high * 0.72 * k], [px + w * 0.42 * k, py - high * 0.5 * k], [px + w * 0.55 * k, py + 2], [px + w * 0.2 * k, py + high * 0.2 * k],
        [px - w * 0.12 * k, py + high * 0.06 * k], [px - w * 0.34 * k, py + high * 0.18 * k]], true, 3)
    dark.push(cloud(cx, cy, 1))
    lit.push(cloud(cx - w * 0.07, cy - high * 0.2, 0.74))
  }
  return { trunk, dark, lit }
}

const KNOLL = curve([[-480, 0], [-400, -7], [-310, -20], [-215, -42], [-130, -61], [-60, -69], [60, -71], [140, -63], [235, -45], [330, -25], [420, -9], [480, 0]], false, 6)

/** Hà Khê hill, a bend of the river round its foot, and the pines on it. */
function knoll(p: Print): void {
  const r = rng(12)
  // Broad trees and temple roofs behind, already half gone in the wet.
  const soft: Pt[][] = []
  for (let i = 0; i < 15; i++) {
    const x = -300 + i * 43 + r() * 16
    soft.push(oval(x, on(KNOLL, x) - 14 - r() * 20, 30 + r() * 16, 20 + r() * 12))
  }
  p.fill('#b3c4b4', many(soft.slice(5)), 0)
  for (const [x, w] of [[190, 96]] as const) {
    const y = on(KNOLL, x) - 4
    p.fill('#dcc99f', rect(x - w / 2, y - 22, w, 24, 0), 0).fill('#a48f84', [[x - w * 0.62, y - 20], [x - w * 0.44, y - 38], [x + w * 0.44, y - 38], [x + w * 0.62, y - 20]], 0)
  }
  const back = [[-352, 98], [-282, 128], [-150, 150], [168, 142], [262, 126], [362, 104], [412, 84]].map(([x, h]) => pine(r, x!, on(KNOLL, x!) + 4, h!)).slice(3)
  p.fill('#a39d92', many(back.flatMap((t) => t.trunk)), 0).fill('#86a390', many(back.flatMap((t) => t.dark)), 0).fill('#9fb8a2', many(back.flatMap((t) => t.lit)), 0)
  p.block('#9db58e', KNOLL, 0.35)
  p.inside(KNOLL, () => {
    p.fill('#7f9c7d', [...curve([[150, -90], [176, -56], [120, -36], [168, -18], [130, 2]], false, 5), [500, 2], [500, -90]], 0)
    p.fill('#8aa582', many([[-330, 200], [-120, 150], [250, 180]].map(([x, w]) =>
      curve([[x! - w! / 2, 0], [x! - w! * 0.2, -13], [x! + w! * 0.24, -11], [x! + w! / 2, 0]], false, 4))), 0)
  })
  // The one on the left stands behind the pavilion: its foot must not look out below it.
  const front = [[-232, 176], [-104, 118], [116, 128], [214, 170], [318, 134]].map(([x, h]) => pine(r, x!, on(KNOLL, x!) + (x === -104 ? 0 : 8), h!)).slice(1)
  p.fill('#5d5549', many(front.flatMap((t) => t.trunk)), 0).fill(PINE, many(front.flatMap((t) => t.dark)), 0).fill(NEEDLE, many(front.flatMap((t) => t.lit)), 0)
  // The foot of it melts into the river.
  p.inside(KNOLL, () => { p.wash([[0, '#e4e6d400'], [1, '#e4e6d4']], [[-480, -26], [480, -26], [480, 3], [-480, 3]], undefined, undefined, 0) })
}

/** The stair up from the water, four pillars, two pavilions for the bell and the stone, and the tower over all of them. */
function temple(p: Print): void {
  for (const s of [-1, 1]) {
    const x = s * 92
    p.fill('#d8c08c', [[x - 17, -60], [x - 16, -88], [x + 16, -88], [x + 17, -60]], 0).fill('#b89a66', [[x + 5, -60], [x + 5, -88], [x + 16, -88], [x + 17, -60]], 0)
    p.fill('#5d4a42', arched(x, -61, 6, 19), 0).fill('#d3bd8f', rect(x - 10, -104, 20, 8, 0), 0)
    p.fill(TILE, [[x - 25, -89], [x - 13, -99], [x + 13, -99], [x + 25, -89], [x + 22, -86], [x - 22, -86]], 0)
      .fill('#6f554d', [[x - 16, -102], [x - 5, -111], [x + 5, -111], [x + 16, -102]], 0)
  }
  p.fill('#e4dac2', [[-70, -62], [-66, -77], [66, -77], [70, -62]], 0).fill('#c3b79f', [[24, -62], [22, -77], [66, -77], [70, -62]], 0)
  tower(p, -76)
  // Up from the street, and up from the river.
  p.fill('#eee6d2', [[-27, -40], [-23, -64], [23, -64], [27, -40]], 0)
    .fill('#cfc4ac', many([0, 1, 2, 3, 4].map((i) => rect(-26.5 + i * 0.7, -44 - i * 4.6, 53 - i * 1.4, 1.5, 0))), 0)
  p.fill('#d6cbb2', [[-112, -38], [-112, -45], [112, -45], [112, -38]], 0).fill('#b7ab94', [[30, -38], [30, -45], [112, -45], [112, -38]], 0)
  for (const [x, h] of [[-74, 33], [-40, 40], [40, 40], [74, 33]] as const) {
    p.fill('#f3ead4', rect(x - 4, -40 - h, 8, h, 0), 0).fill('#c2b295', rect(x + 0.8, -40 - h, 3.2, h, 0), 0)
    p.fill('#8c8476', rect(x - 5.4, -42 - h, 10.8, 3, 0), 0)
      .fill('#8c8476', curve([[x - 3.6, -42 - h], [x - 3, -46 - h], [x, -51 - h], [x + 3, -46 - h], [x + 3.6, -42 - h]], false, 3), 0)
  }
  p.fill('#e9dfc8', [[-40, -2], [-30, -38], [30, -38], [40, -2]], 0)
    .fill('#c9bea6', many([0, 1, 2, 3, 4, 5, 6].map((i) => rect(-39 + i * 1.5, -7 - i * 4.9, 78 - i * 3, 1.6, 0))), 0)
  // A handful of people who came before the crowds.
  soul(p, -9, -47, 13, '#8c5a3a', undefined, '#8c5a3a')
  p.fill('#7d6a50', many([rod([-5, -56], [1, -47], 1), oval(2, -47, 3, 1.4)]), 0)
  soul(p, 14, -26, 13.5, '#f3ede0')
  soul(p, 20, -25, 12.5, '#8fb0a8')
  soul(p, -17, -14, 14, '#7b8a86')
  soul(p, -11, -13, 9, '#c98f6e', undefined)
  dragonBoat(p, -98, 0.92)
  dragonBoat(p, 104, 1)
}

/** The river boats of Huế: a small house with a dragon in front and its tail behind. Moored, for it is early. */
function dragonBoat(p: Print, x: number, k: number): void {
  p.at(x, 0, () => {
    p.fill('#7f6152', curve([[-46, -9], [-34, -1], [30, -1], [44, -9], [40, 3], [-38, 3]], true, 3), 0)
    p.fill('#eadfc4', rect(-31, -21, 56, 15, 0), 0).fill('#6b5a52', many([0, 1, 2, 3, 4].map((i) => rect(-28 + i * 10.6, -17.5, 7, 7.4, 0))), 0)
    p.fill('#b0705a', [[-37, -20], [-28, -28], [23, -28], [32, -20]], 0).fill('#d9ab5c', many([rod([-37, -20], [32, -20], 1.8), rod([-28, -28], [23, -28], 1.4)]), 0)
    // Mane, horn and beard, for without them he is a giraffe.
    const [gold, mane] = ['#d3a24e', '#a85a44']
    p.fill(mane, many([[[42, -44], [29, -49], [34, -42], [26, -41], [33, -36], [26, -33], [33, -30], [28, -25], [36, -25], [44, -34]],
      [[-46, -26], [-60, -37], [-55, -29], [-64, -28], [-52, -22]], [[52, -29], [49, -21], [57, -27]]]), 0)
    p.fill(gold, curve([[28, -4], [39, -10], [38, -20], [35, -28], [39, -40], [47, -45], [53, -42], [58, -42], [63, -46], [67, -41], [64, -37], [53, -35], [62, -32], [58, -28],
      [49, -29], [47, -22], [49, -12], [42, -2]], true, 4), 0)
    p.fill(gold, many([[[44, -43], [36, -53], [48, -46]], rod([65, -43], [71, -47], 1.2)]), 0).fill('#fbf4e2', oval(50.5, -40, 2.2), 0).fill('#4d322c', oval(51.2, -40, 1.2), 0)
      .fill('#9c7136', many([[[37, -26], [44, -25], [39, -23]], [[39, -19], [47, -19], [41, -16]], [[40, -12], [47, -12], [41, -9]]]), 0)
    p.fill(gold, curve([[-40, -6], [-50, -13], [-49, -24], [-55, -30], [-46, -28], [-42, -18], [-34, -8]], true, 4), 0)
  }, 0, k, k)
}

/**
 * Ngọ Môn, the noon gate of the citadel, seen through a morning of rain. A wall of grey stone with two wings that come forward to meet you and five ways in,
 * the middle one for the emperor; on it a gallery on a hundred thin red posts, two floors high, under nine small roofs. Only the middle one is yellow,
 * for he came out there and nobody else. The origin is on the water, the wall stands 48 above it. About 216 wide, and 104 high from its foot.
 */
function gate(p: Print): void {
  const t = (c: string, k = 0.2): string => blend(c, HAZE, k)
  const [stone, lit, dim, wet] = [t('#a9afa6'), t('#c3c6ba'), t('#828c86'), t('#6f7a74')]
  const [red, back, tile, moss, ridge, dark] = [t('#a1432d', 0.26), t('#dcbd9b', 0.3), t('#7da281', 0.24), t('#547a65', 0.24), t('#e3d3a2'), t('#4b4846', 0.18)]
  // The bank, with a way down to the river.
  const bank = curve([[-168, 0], [-150, -14], [-132, -34], [-116, -46], [-90, -48], [90, -48], [116, -46], [132, -34], [150, -14], [168, 0]], false, 5)
  p.fill(t('#a9c09a', 0.25), bank, 0)
  p.fill(t('#8fab8c', 0.25), [...curve([[96, -48], [104, -34], [82, -22], [98, -8], [92, 0]], false, 5), [168, 0], [150, -14], [132, -34], [116, -46]], 0)
  p.fill(t('#e6dec6', 0.1), [[-8, -48], [8, -48], [14, 0], [-14, 0]], 0)

  p.at(0, -48, () => {
    p.fill(t('#a3bba6', 0.3), many([[-134, -12, 20], [-118, -26, 22], [-104, -44, 15], [106, -42, 16], [120, -24, 22], [138, -10, 18], [-60, -52, 16], [62, -54, 17]].map(([x, y, r]) =>
      oval(x!, y!, r! * 1.3, r!))), 0)

    /** A run of gallery: what is behind the posts, the posts, a rail at their feet and a beam at their heads. */
    const gallery = (x0: number, x1: number, y: number, h: number, n: number): void => {
      p.fill(back, rect(x0, y - h, x1 - x0, h, 0), 0).fill(t('#b48b72', 0.24), rect(x0, y - h, x1 - x0, h * 0.34, 0), 0)
      p.fill(red, many([rect(x0, y - 3.4, x1 - x0, 0.8, 0), rect(x0, y - h, x1 - x0, 1.3, 0),
        ...Array.from({ length: n + 1 }, (_, i) => rect(x0 + ((x1 - x0 - 1.3) * i) / n, y - h, 1.3, h, 0))]), 0)
    }
    /** A roof of glazed tiles, all but straight, light on the left, with a small dragon's tail at either end of the ridge. */
    const roof = (x: number, y: number, w: number, h: number, sun = tile, shade = moss): void => {
      const [a, b] = [w / 2, w / 2 - h * 0.62]
      p.fill(sun, [[x - a - 1, y - 1], [x - a + 3, y - h * 0.3], [x - b, y - h], [x + b, y - h], [x + a - 3, y - h * 0.3], [x + a + 1, y - 1], [x + a - 2, y + 0.8], [x - a + 2, y + 0.8]], 0)
      p.fill(shade, [[x + b * 0.5, y - h], [x + b, y - h], [x + a - 3, y - h * 0.3], [x + a + 1, y - 1], [x + a - 2, y + 0.8], [x + a * 0.3, y + 0.8], [x + b * 0.62, y - h * 0.5]], 0)
      p.fill(dark, [[x - a - 1, y - 1.4], [x - a + 3, y], [x + a - 3, y], [x + a + 1, y - 1.4], [x + a - 2, y + 1.2], [x - a + 2, y + 1.2]], 0)
      p.fill(ridge, many([rect(x - b - 1, y - h - 1.4, b * 2 + 2, 1.8, 0), [[x - b - 1, y - h], [x - b - 3, y - h - 3.6], [x - b + 1.4, y - h - 1.2]], [[x + b + 1, y - h], [x + b + 3, y - h - 3.6],
        [x + b - 1.4, y - h - 1.2]]]), 0)
    }

    // The middle, which stands back.
    p.fill(stone, rect(-66, -37, 132, 38, 0), 0)
    const course = (x0: number, x1: number, y0: number): void => void p.faint(0.4, () => p.lines([0, 1, 2, 3, 4, 5].flatMap((i): Path[] => {
      const [y, r] = [y0 + i * 6.2, speck(x0 + i)]
      const x = x0 + (x1 - x0) * r * 0.5
      return [[[x, y], [x + (x1 - x0) * (0.2 + r * 0.3), y]], [[x + 4 + r * 9, y], [x + 4 + r * 9, y - 5]]]
    }), 0.7, wet))
    course(-62, -10, -31)
    course(8, 62, -31)
    // The left wing lays its shade on it.
    p.fill(dim, [[-66, 1], [-66, -37], [-44, -37], [-56, 1]], 0)
    p.faint(0.5, () => p.fill(wet, many([[-40, 13], [-15, 8], [-33, 17], [14, 10], [35, 15], [56, 21], [47, 9]].map(([x, h]): Pt[] => [[x!, -37], [x! + 3.4, -37], [x! + 1.8, -37 + h!]])), 0))
    for (const [x, half, high] of [[-24, 5.6, 21], [0, 8.4, 28], [24, 5.6, 21]] as const) {
      p.fill(lit, rect(x - half - 1.8, -high - 1.8, half * 2 + 3.6, high + 2.8, 0), 0).fill(dark, rect(x - half, -high, half * 2, high + 1, 0), 0)
      p.fill(t('#efe4c8', 0), rect(x - half * 0.5, -high * 0.62, half, high * 0.62 + 1, 0), 0)
    }
    for (const x of [-47, 47]) p.fill(lit, arched(x, 1, 6, 19), 0).fill(dark, arched(x, 1, 4.6, 17), 0)
    p.fill(lit, rect(-66, -39, 132, 2.6, 0), 0)
    gallery(-60, 60, -39, 18, 20)
    roof(0, -56, 132, 8)
    gallery(-54, 54, -63, 11, 18)
    for (const s of [-1, 1]) {
      roof(s * 50, -73, 25, 10)
      roof(s * 28, -72, 24, 8.6)
    }
    gallery(-16, 16, -63, 18, 6)
    roof(0, -81, 44, 13, t('#e5b03e', 0.12), t('#b98330', 0.14))
    // The sun on the ridge, between two dragons.
    p.fill(ridge, [[-3.4, -95], [0, -98], [3.4, -95]], 0).dot(0, -98, 2, t('#d9792f', 0.14))

    // The wings, which come forward: their inner side, then the face.
    for (const s of [-1, 1]) {
      const at = (q: Path): Pt[] => q.map(([x, y]): Pt => [x * s, y])
      p.fill(s < 0 ? dim : lit, at([[62, 0], [62, -39], [74, -42], [74, 6]]), 0)
      p.fill(s < 0 ? wet : stone, at([[65, 1.6], [65, -15], [68, -18], [71, -16], [71, 4.4]]), 0)
      p.fill(back, at([[62, -39], [62, -57], [74, -61], [74, -42]]), 0).fill(red, many([at([[62, -39], [62, -57], [63, -57], [63, -39]]), at([[66, -40], [66, -58], [67, -58], [67, -40]]), at([[70, -41], [70, -60], [71.2, -60],
        [71.2, -41]])]), 0)
      p.fill(s < 0 ? stone : dim, at([[73, 7], [73, -42], [104, -42], [106, 7]]), 0)
      p.faint(0.5, () => p.fill(wet, many([[77, 14], [85, 9], [92, 22], [99, 12]].map(([x, h]): Pt[] => at([[x!, -42], [x! + 3.4, -42], [x! + 1.6, -42 + h!]]))), 0))
      course(s < 0 ? -100 : 76, s < 0 ? -76 : 100, -35)
      if (s < 0) p.fill(lit, at([[101, 7], [100, -42], [104, -42], [106, 7]]), 0)
      p.fill(s < 0 ? lit : stone, at([[72, -44.6], [105, -44.6], [105.4, -41.6], [72, -41.6]]), 0)
      gallery(s < 0 ? -103 : 74, s < 0 ? -74 : 103, -44.6, 18, 5)
      roof(s * 88.5, -62, 38, 8.4)
      gallery(s < 0 ? -101 : 76, s < 0 ? -76 : 101, -69.6, 10.6, 4)
      roof(s * 69, -76, 14, 8.6)
      roof(s * 88.5, -79, 36, 12)
    }
    // On the 23rd of the last month they carry the New Year pole in, a whole bamboo, and it takes everybody.
    p.line(curve([[-60, 1.6], [-30, 0], [2, 0.4], [30, -1.6], [44, -5]]), 2, t('#6f8a4a', 0.06))
    p.fill(t('#6f9a5a', 0.06), many([[25, -1.4, -0.9], [29, -1.6, 0.8], [33, -2, -0.8], [36, -3, 0.7], [39, -3.6, -1], [42, -4.4, 0.5], [44, -5, -0.7], [44, -5, 0]].map(([x, y, a]) =>
      lock(x!, y!, a!, 7.4, 3))), 0)
    for (const [i, coat] of ['#b8402c', '#d9a23a', '#3f6f8c', '#b8402c', '#d9a23a', '#3f6f8c'].entries()) soul(p, -51 + i * 14.6, 10 + (i % 2) * 0.8, 11, t(coat, 0.08), undefined, t('#ece4cf', 0))
  })
  p.inside(bank, () => { p.wash([[0, '#e4e6d400'], [1, '#e4e6d4']], [[-172, -26], [172, -26], [172, 3], [-172, 3]], undefined, undefined, 0) })
}

/**
 * Mist as it comes off the river in the last cold month: hair by hair, as if a dry brush had gone over it twice. Nowhere does it have an edge, and at
 * both ends there is nothing left of it. `thick` is how high it is in the middle.
 */
const veil = (w: number, thick: number, seed: number): Cut['draw'] => (p) => {
  const r = rng(seed)
  for (const [x, y, half, strength] of [[-0.12, 0.1, 0.34, 0.3], [0.16, -0.1, 0.28, 0.26], [0, 0.2, 0.46, 0.2]] as const)
    p.at(x * w, y * thick, () => { p.glow(0, 0, half * w, '#fbf6e8', strength) }, 0, 1, (thick * 0.75) / (half * w))
  for (let i = 0; i < 110; i++) {
    const u = (r() + r() + r()) / 1.5 - 1
    const long = (0.1 + r() * 0.3) * w * (1 - Math.abs(u) * 0.55)
    p.lens(u * (w - long) * 0.5, (r() + r() - 1) * thick * (1 - u * u * 0.6), long, 0.7 + r() * 1.7, '#fbf6e8', 0.08 + r() * 0.16)
  }
}

// The bridge ---------------------------------------------------------------------------------------------

const SPAN = 98
const DECK = -22
/** Trường Tiền: six equal spans, flat as a comb's back, each coming down to the deck before the next begins. Children learn to count on it. */
function bridge(p: Print): void {
  const start = -SPAN * 3
  const rise = (t: number): number => 13.5 * 4 * t * (1 - t)
  p.fill('#a9aa9d', many(Array.from({ length: 7 }, (_, i) =>
    [[start + i * SPAN - 4.4, 3], [start + i * SPAN - 3.4, DECK], [start + i * SPAN + 3.4, DECK], [start + i * SPAN + 4.4, 3]] as Pt[])), 0)
  p.fill('#8b8f85', many(Array.from({ length: 7 }, (_, i) => rect(start + i * SPAN + 0.8, DECK, 3, 24, 0))), 0)
  const arch = (dx: number, dy: number, w: number): Pt[][] =>
    Array.from({ length: 6 }, (_, i) => i).flatMap((i) => Array.from({ length: 12 }, (_, k) => {
      const at = (t: number): Pt => [start + i * SPAN + 3 + (SPAN - 6) * t + dx, DECK - rise(t) + dy]
      return rod(at(k / 12), at((k + 1) / 12), w)
    }))
  p.fill('#b4c3bd', many(arch(3, -2, 1.4)), 0)
  const web: Pt[][] = []
  for (let i = 0; i < 6; i++)
    for (let k = 1; k < 10; k++) {
      const x = (j: number): number => start + i * SPAN + 3 + ((SPAN - 6) * j) / 10
      web.push(rod([x(k), DECK], [x(k), DECK - rise(k / 10)], 0.9))
      if (k < 9) web.push(k < 5 ? rod([x(k), DECK], [x(k + 1), DECK - rise((k + 1) / 10)], 0.7) : rod([x(k), DECK - rise(k / 10)], [x(k + 1), DECK], 0.7))
    }
  p.fill('#92a6a0', many(web), 0)
  p.fill('#7f958f', many(arch(0, 0, 2.6)), 0).fill('#f6f7ee', many(arch(-0.4, -1, 1)), 0)
  p.fill('#8a9e98', rect(start - 26, DECK - 1.4, SPAN * 6 + 52, 4.2, 0), 0).fill('#f0f1e6', rect(start - 26, DECK - 2.4, SPAN * 6 + 52, 1.3, 0), 0)
  // On their way to the flower market.
  for (const [x, coat] of [[-236, '#6f8580'], [-172, '#e9e2cf'], [-64, '#8a9b7d'], [-18, '#d9b98c'], [94, '#6f8580'], [150, '#f3ede0'], [236, '#8d9d98']] as const) {
    p.fill('#5f6b66', many([oval(x - 4, DECK - 3.2, 2.6), oval(x + 4, DECK - 3.2, 2.6)]), 0)
    soul(p, x, DECK - 3, 11, coat)
  }
  // Everybody else goes across the bridge. She goes across the arches.
  p.at(SPAN * 1.5 + 2, DECK - 14.4, () => hooded(p), 0.015, 0.13)
}

// On the road --------------------------------------------------------------------------------------------

/**
 * An áo dài on a bicycle. The dress is fitted down to the waist and split from there, over wide white trousers: one end lies over her
 * knees and the other flies behind. `turn` is which pedal is down, `looks` whether she has seen the goat.
 */
function cyclist(p: Print, silk: string, dark: string, turn: 0 | 1, looks: boolean, load?: () => void): void {
  const steel = '#55605c'
  const spokes: Pt[][] = []
  for (const x of [-52, 52]) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI + turn * 0.22
    spokes.push(rod([x - Math.cos(a) * 30, -33 - Math.sin(a) * 30], [x + Math.cos(a) * 30, -33 + Math.sin(a) * 30], 0.7))
  }
  p.fill('#8b958f', many(spokes), 0)
  for (const x of [-52, 52]) p.line(oval(x, -33, 32), 2.6, C.black, true).line(oval(x, -33, 29), 1, '#a9b0a6', true).dot(x, -33, 3, steel)
  // Rack, mudguards, and the low frame that a dress can step over.
  p.line([[-80, -70], [-26, -70]], 2.6, steel).line([[-74, -69], [-52, -34]], 1.8, steel)
  p.line(oval(-52, -33, 35.5, 35.5, Math.PI * 1.02, Math.PI * 1.72), 2.4, steel).line(oval(52, -33, 35.5, 35.5, Math.PI * 1.2, Math.PI * 1.86), 2.4, steel)
  p.line([[-52, -33], [-4, -29], [-20, -80]], 3.2, C.black).line([[-52, -33], [-22, -66]], 2.2, C.black)
  for (const tube of [curve([[-4, -30], [16, -40], [32, -62], [38, -78]]), curve([[36, -98], [39, -74], [46, -46], [52, -33]])]) p.line(tube, 4.2, C.black)
    .line(tube, 1.8, '#a9b8b0')
  p.line(curve([[36, -97], [32, -103], [22, -101]]), 3.2, C.black)
  load?.()
  p.shape(C.dark, curve([[-36, -87], [-20, -90], [-6, -86], [-10, -82], [-30, -81]], true, 4), 1.6)
  // The far leg.
  const [knee, foot]: [Pt, Pt] = turn ? [[14, -64], [1, -20]] : [[20, -78], [9, -42]]
  p.line([[-16, -88], knee, foot], 12.4, C.black).line([[-16, -88], knee, foot], 9.2, '#cfd6c8')
  p.shape(C.dark, oval(foot[0] + 4, foot[1] + 3, 7, 3), 1.2)
  p.dot(-4, -29, 5.6, steel).line(turn ? [[-4, -29], [1, -17]] : [[-4, -29], [8, -38]], 2.4, C.black)
  // The end that flies.
  const lift = turn ? 6 : 0
  p.shape(dark, curve([[-25, -102], [-40, -90], [-58, -80], [-78, -76 - lift], [-94, -66 - lift], [-112, -64 - lift * 1.8], [-106, -50 - lift * 1.4], [-92, -48 - lift * 0.4],
    [-76, -56], [-56, -60], [-38, -68], [-22, -78]], true, 5), 2)
  p.line(curve([[-30, -88], [-54, -73], [-78, -66 - lift], [-101, -58 - lift * 1.6]]), 1.1, silk).line(curve([[-26, -82], [-46, -69], [-66, -63]]), 1, silk)
  // The near leg, in silk as wide as a sleeve.
  const [k, f]: [Pt, Pt] = turn ? [[20, -78], [9, -43]] : [[14, -65], [-2, -19]]
  p.shape('#f8f6ec', curve([[-15, -102], [-4, -98], [k[0] + 2, k[1] - 9], [k[0] + 7, k[1] + 1], [f[0] + 11, f[1] - 3], [f[0] - 10, f[1]], [k[0] - 14, k[1] + 12], [-20, -78],
    [-24, -92]], true, 5), 1.9)
  p.line(curve([[-10, -88], [k[0] - 6, k[1] + 3], [f[0] - 1, f[1] - 5]]), 0.9, '#a9b3a4')
  p.shape('#8a5a48', curve([[f[0] - 8, f[1] - 0.5], [f[0] + 5, f[1] - 2], [f[0] + 14, f[1] + 3], [f[0] + 4, f[1] + 3.4], [f[0] - 4, f[1] + 5], [f[0] - 8, f[1] + 5]], true, 3), 1.3)
  // The end over her knees.
  p.shape(silk, curve([[-16, -103], [-3, -105], [16, -97], [32, -86], [38, -74], [36, -56], [41, -38], [34, -33], [23, -34], [22, -52], [18, -68], [4, -82],
    [-10, -92]], true, 5), 2)
  p.line(curve([[0, -96], [20, -86], [30, -72], [30, -40]]), 1.1, dark)
  // Bodice, collar and the seam that runs across it.
  p.shape(silk, curve([[-27, -100], [-25, -112], [-23, -128], [-17, -140], [-8, -144], [0, -141], [6, -127], [2, -112], [-1, -103], [-12, -101]], true, 5), 2.1)
  // One dress from collar to hem, so no line at the waist.
  p.fill(silk, [[-14, -107], [-2.6, -108], [2, -99], [-8, -97]], 0).line(curve([[0, -140], [-3, -131], [-16, -123], [-18, -108]]), 1, dark)
  // Hair to the waist.
  p.shape(C.black, curve([[-14, -162], [-19, -144], [-23, -124], [-29, -106], [-20, -104], [-13, -124], [-6, -148]], true, 5), 0.8)
  p.line(curve([[-12, -150], [-17, -130], [-23, -110]]), 0.9, '#5c5148')
  const arm = curve([[-9, -136], [2, -117], [22, -104]])
  p.line(arm, 10, C.black).line(arm, 6.8, silk).shape(C.skin, oval(25, -103, 4.2, 3.6), 1.3)
  p.shape(C.skin, rect(-9, -150, 7, 8, 2), 1.2).line([[-10, -143.4], [-1, -143.4]], 2.6, dark)
  if (looks) {
    p.shape(C.skin, oval(-5, -158, 9.6, 10.6), 1.7)
    p.dot(-10.8, -157.6, 1.25).dot(-3.8, -158.4, 1.25).shape('#8e2f2a', curve([[-10.4, -152.6], [-7, -153.4], [-4, -153.2], [-6.8, -149.4]], true, 3), 0.9)
    p.fill(C.pink, oval(-12.2, -154, 2, 1.5), 0).fill(C.pink, oval(0.4, -154.6, 2.1, 1.6), 0)
  } else {
    p.shape(C.skin, curve([[-13, -166], [0, -168], [5, -161], [7.4, -156.4], [4.6, -154.8], [3.2, -149.4], [-4, -147.4], [-12, -152]], true, 4), 1.7)
    p.line(curve([[-0.6, -158.8], [1.6, -157.4], [3.4, -158.8]], false, 3), 1.3).line(curve([[0.2, -152.2], [2.4, -151.6], [4, -153]], false, 3), 1.2)
      .fill(C.pink, oval(-2.4, -154.6, 2.3, 1.7), 0)
  }
  p.at(-5, -165, () => nonLa(p, 28, 25), looks ? -0.12 : 0.03)
  p.line(looks ? curve([[-14, -163], [-13.4, -153], [-5, -147], [3.2, -153], [4.6, -163]], false, 4) : curve([[-13, -164], [-9.6, -150], [-4, -147]], false, 4), 1.2, dark)
}

/** Nón lá, the palm-leaf hat. The origin is the middle of its rim. */
function nonLa(p: Print, half: number, high: number): void {
  p.shape(HAT, [[-half, 0], [0, -high], [half, 0], [half * 0.4, 2.8], [-half * 0.4, 2.8]], 1.9)
  p.fill('#d8c596', [[half * 0.16, 2.4], [1, 3 - high], [half - 2, 0], [half * 0.4, 2.4]], 0)
  p.lines([0.36, 0.66].map((t): Pt[] => [[-half * t, 1.6 - high * (1 - t)], [0, 3.6 - high * (1 - t)], [half * t, 1.6 - high * (1 - t)]]), 0.7, '#ab9764')
}

/** A branch of yellow apricot: in Huế it flowers in every front yard at Tết. */
function mai(p: Print, x: number, y: number, k: number, seed: number): void {
  const r = rng(seed)
  p.at(x, y, () => {
    p.line(curve([[0, 0], [4, -26], [14, -48], [30, -66]]), 2.4, '#5a4536').line(curve([[4, -26], [-8, -44], [-10, -62]]), 1.9, '#5a4536')
    p.line(curve([[12, -46], [2, -64], [6, -80]]), 1.7, '#5a4536').line(curve([[14, -48], [30, -50], [42, -46]]), 1.7, '#5a4536')
    const spots = [[30, -66], [22, -58], [-10, -62], [-8, -50], [6, -80], [3, -67], [42, -46], [32, -52], [14, -45], [4, -31], [37, -60], [-3, -72], [17, -73], [-14, -55],
      [24, -48], [-2, -42]] as const
    p.fill('#8aa04e', many(spots.slice(0, 9).map(([bx, by]) => oval(bx + 5, by + 4, 2.6, 1.8))), 0)
    const petals = spots.map(([bx, by]) => ({ x: bx + (r() - 0.5) * 3, y: by + (r() - 0.5) * 3, turn: r() * 6 }))
    const flower = (k2: number, size: number): Pt[] => many(petals.flatMap((b) =>
      [0, 1, 2, 3, 4].map((i) => oval(b.x + Math.cos(b.turn + i * 1.257) * 3.6 * k2, b.y + Math.sin(b.turn + i * 1.257) * 3.6 * k2, size))))
    p.fill('#a8741f', flower(1.04, 3.5), 0).fill('#f3c64a', flower(1, 2.8), 0).fill('#c2702a', many(petals.map((b) => oval(b.x, b.y, 1.5))), 0)
  }, 0, k, k)
}

/** The wire basket on the front of a bicycle, with something in it. */
function basket(p: Print, what: () => void): void {
  what()
  p.line([[38, -80], [50, -80]], 2, '#55605c').line([[52, -33], [59, -71]], 1.8, '#55605c')
  p.shape('#c9b184', [[44, -97], [78, -97], [73, -71], [49, -71]], 1.9)
  p.lines([0, 1, 2, 3].map((i): Pt[] => [[50 + i * 7.4, -96], [53.4 + i * 5.4, -72]]), 0.9, '#7d6745')
    .lines([-90, -83, -77].map((y): Pt[] => [[46 + (y + 97) * 0.2, y], [77 - (y + 97) * 0.2, y]]), 0.9, '#7d6745')
}

// Incense ------------------------------------------------------------------------------------------------

/** What the sticks are dyed with: the dark of it and the light. */
const DYE = {
  violet: ['#5b2f70', '#8757a0'], red: ['#a23327', '#d2604a'], green: ['#2f6a4c', '#62a27c'], yellow: ['#cf8f24', '#f4c856'], pink: ['#b14a70', '#e493ac'],
} as const
type Dye = keyof typeof DYE

/** Sticks side by side round a middle, from `inner` to 1 of the radius, one block for all of them. No two are quite as long. */
const sticks = (x: number, y: number, rx: number, ry: number, n: number, inner: number, wide: number, from = 0, to = Math.PI * 2): Pt[] => {
  const step = (to - from) / n
  const at = (a: number, k: number): Pt => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
  return Array.from({ length: n }, (_, i) => i).flatMap((i) => {
    const a = from + (i + 0.5) * step
    const long = 1 - ((i * 7) % 5) * 0.018
    return [at(a - step * 0.5, inner), at(a - step * wide, long), at(a + step * wide, long), at(a + step * 0.5, inner)]
  })
}

/** A hundred sticks tied in the middle and opened like a flower: dyed outside, bare straw inside. */
function flower(p: Print, x: number, y: number, rx: number, ry: number, dye: Dye, turn = 0, n = 30): void {
  const [dark, light] = DYE[dye]
  const round = [turn, turn + Math.PI * 2] as const
  p.fill(C.black, sticks(x, y, rx + 1.3, ry + 1.3, n, 0.82, 0.42, ...round), 0).fill(dark, oval(x, y, rx * 0.86, ry * 0.86), 0)
    .fill(light, sticks(x, y, rx, ry, n, 0.5, 0.27, ...round), 0)
  p.fill('#a97d44', oval(x, y, rx * 0.52, ry * 0.52), 0).fill('#ecd29a', sticks(x, y, rx * 0.54, ry * 0.54, Math.round(n * 0.6), 0.2, 0.3, ...round), 0)
  p.fill(dark, oval(x, y, rx * 0.14, ry * 0.14), 0)
}

/** The same bundle standing on its feet, opened upward like a shuttlecock. */
function shuttle(p: Print, x: number, y: number, r: number, dye: Dye, lean = 0): void {
  const [dark, light] = DYE[dye]
  p.at(x, y, () => {
    const o = -r * 0.2
    const [from, to] = [Math.PI * 1.13, Math.PI * 1.87]
    const pie = (k: number): Pt[] => [[0, o], ...oval(0, o, r * k, r * k, from, to)]
    p.fill(C.black, [[0, o + 2], ...sticks(0, o, r * 1.04, r * 1.04, 21, 0.8, 0.42, from - 0.03, to + 0.03)], 0)
    p.fill('#a97d44', sticks(0, o, r * 0.28, r * 0.24, 7, 0.1, 0.34, Math.PI * 0.2, Math.PI * 0.8), 0)
    p.fill(dark, pie(0.86), 0).fill(light, sticks(0, o, r, r, 21, 0.3, 0.27, from, to), 0).fill('#b98d52', pie(0.5), 0)
      .fill('#ecd29a', sticks(0, o, r * 0.53, r * 0.53, 13, 0.1, 0.3, from, to), 0)
    p.shape(dark, rect(-r * 0.09, o - r * 0.08, r * 0.18, r * 0.12, 1), 1)
  }, lean)
}

/** A stand of five boards in the yard at Thủy Xuân, eight bundles to a board. No two neighbours have the same colour. */
function rack(p: Print): void {
  const order: Dye[] = ['violet', 'yellow', 'green', 'red', 'pink']
  for (const s of [-1, 1]) p.line([[s * 152, 0], [s * 128, -206]], 5.6).line([[s * 152, 0], [s * 128, -206]], 3.2, '#9b7a50')
  for (let row = 0; row < 5; row++) {
    const [y, half] = [-188 + row * 39, 131 + row * 4.4]
    p.shape('#b08d5e', rect(-half - 16, y + 17, half * 2 + 32, 5.4, 1), 1.5)
    for (let i = 0; i < 8; i++) flower(p, -half + (i * half * 2) / 7, y, 19.4, 19, order[(i + row * 2 + (i > 4 ? 1 : 0)) % 5]!, i + row, 20)
  }
}

/** Sleeve and hand. */
function arm(p: Print, path: readonly Pt[], cloth: string, w = 6.4): void {
  const line = curve(path)
  const [x, y] = path.at(-1)!
  p.line(line, w + 3.2, C.black).line(line, w, cloth).shape(C.skin, oval(x, y, w * 0.67, w * 0.61), 1.3)
}

/** A round face. `side` is where the goat is. */
function face(p: Print, x: number, y: number, side: number, mood: 'smile' | 'calm' | 'joy' = 'smile'): void {
  p.shape(C.skin, oval(x, y, 10.4, 11.2), 1.9)
  const e = x + side * 3.2
  if (mood === 'joy') p.line(curve([[e - 6, y - 1], [e - 4, y - 2.8], [e - 2, y - 1]], false, 3), 1.4)
    .line(curve([[e + 2, y - 1], [e + 4, y - 2.8], [e + 6, y - 1]], false, 3), 1.4)
  else p.dot(e - 3.8, y - 1, 1.35).dot(e + 3.8, y - 1, 1.35)
  p.line(curve(mood === 'calm' ? [[e - 2.6, y + 5.4], [e, y + 5.9], [e + 2.6, y + 5.4]] : [[e - 4, y + 4.4], [e, y + 7], [e + 4, y + 4.4]], false, 4), 1.4)
  p.fill(C.pink, oval(e - 7, y + 3, 2.2, 1.7), 0).fill(C.pink, oval(e + 7, y + 3, 2.2, 1.7), 0)
}

/** A woman on a low stool under a palm hat, turned to the right. */
function seated(p: Print, cloth: string, fold: string, side: number): void {
  p.shape('#8a6b4a', rect(-34, -20, 44, 20, 1), 2)
  p.shape(C.dark, curve([[-30, -28], [-6, -36], [24, -32], [40, -14], [36, -3], [10, -2], [-24, -4], [-36, -14]], true, 5), 2.1)
  p.shape(C.skin, oval(38, -3, 8, 3.8), 1.4)
  p.shape(cloth, curve([[-32, -28], [-32, -52], [-24, -72], [-8, -78], [8, -72], [14, -52], [12, -30], [-8, -24]], true, 5), 2.2)
  p.line(curve([[-8, -76], [-6, -54], [-9, -30]]), 1.1, fold)
  p.shape(C.skin, rect(-12, -86, 8, 11, 2), 1.3).shape(C.black, oval(-9, -97, 12, 11.6), 0.8)
  face(p, -8 + side * 1.4, -95, side)
  p.at(-9 + side, -102, () => nonLa(p, 33, 27), side * 0.09)
  p.line(curve([[-19, -101], [-18, -90], [-8, -83.4], [2, -90], [4, -101]], false, 4), 1.1, fold)
}

/** She rolls a stick in brown powder every few seconds and has not looked down since about 1985. `side` is where the goat is. */
function roller(p: Print, side: 1 | -1): void {
  const [cloth, fold] = ['#8fa9a4', '#5f7a77']
  for (const x of [-150, -66]) p.line([[x, 0], [x + 1, -96]], 4.6).line([[x, 0], [x + 1, -96]], 2.4, '#9b7a50')
  p.shape('#f3e7ca', rect(-162, -100, 108, 32, 1.5), 2.1).text('HƯƠNG TRẦM', -108, -83, 17.4, '#5b2f70')
  p.at(28, 0, () => {
    seated(p, cloth, fold, side)
    // The board on her knees, the powder and what is done already.
    p.shape('#b08d5e', [[4, -40], [74, -40], [70, -34], [2, -34]], 1.8).fill('#7b4c2e', curve([[14, -40], [26, -46], [44, -45], [58, -40]], false, 4), 0)
    p.line([[22, -44], [84, -48]], 1.6, '#e8cc92').line([[52, -46], [84, -48]], 2.6, '#7b4c2e')
    arm(p, [[-22, -66], [-6, -48], [30, -49]], cloth)
    p.shape('#8a6b4a', [[30, -53], [58, -51], [58, -47], [30, -47]], 1.4)
    arm(p, [[4, -66], [28, -58], [46, -54]], cloth)
    shuttle(p, 98, -4, 30, 'violet', 0.12)
  })
}

/** Bún bò, from two baskets and a pole. The sign does not say where it comes from: in Huế everybody knows. */
function stall(p: Print): void {
  for (const x of [-126, -80]) p.line([[x, 0], [x, -58]], 4.4).line([[x, 0], [x, -58]], 2.2, '#9b7a50')
  p.shape('#f3e7ca', rect(-138, -72, 70, 30, 1.5), 2.1).text('BÚN BÒ', -103, -56, 19, '#5d3f3a')
  p.at(-30, 0, () => seated(p, '#b7a184', '#836f56', 0.8))
  // Charcoal, clay and a pot that has not been cold since the Nguyễn.
  p.shape('#a9684a', [[-2, -24], [42, -24], [36, 0], [4, 0]], 2).fill('#f0a23c', rect(12, -12, 16, 7, 2), 0).line(rect(12, -12, 16, 7, 2), 1.4, C.black, true)
  p.shape('#aeb5ae', curve([[-6, -52], [-5, -30], [2, -23], [38, -23], [45, -30], [46, -52]], false, 4), 2.1)
    .fill('#8b948d', [[26, -51], [30, -25], [38, -24], [44, -30], [45, -51]], 0)
  p.shape('#c9674a', oval(20, -52, 26, 5), 1.9).fill('#7a9a5a', many([oval(12, -53, 2.6, 1.2), oval(24, -51, 3, 1.2), oval(31, -53, 2.2, 1)]), 0)
  p.line([[14, -80], [20, -54]], 3).line([[14, -80], [20, -54]], 1.4, '#d8dcd2')
  arm(p, [[-24, -66], [-10, -58], [12, -79]], '#b7a184')
  p.at(98, 0, () => mandarin(p))
}

/** A gentleman of the old school. He has put on his áo dài and his turban to have breakfast, and one does not stare with a full mouth. */
function mandarin(p: Print): void {
  const [silk, light] = ['#3a3a4a', '#5d5f74']
  p.shape('#6f93a0', [[-13, -28], [15, -28], [19, 0], [10, 0], [8, -14], [-6, -14], [-8, 0], [-17, 0]], 2)
  p.shape('#f8f6ec', curve([[-34, -16], [-14, -18], [-12, -4], [-33, -4]], true, 3), 1.8)
    .shape('#7d5a3e', curve([[-40, -4], [-26, -6], [-12, -4], [-12, 0], [-40, 0]], true, 3), 1.6)
  p.shape(silk, curve([[14, -30], [17, -52], [13, -74], [1, -80], [-11, -75], [-15, -58], [-14, -46], [-30, -46], [-38, -36], [-36, -11], [-14, -10], [-13, -28]], true, 5), 2.2)
  p.line(curve([[-1, -78], [-6, -68], [4, -60], [4, -40]]), 1.1, light).line(curve([[-14, -44], [-26, -38], [-28, -14]]), 1.1, light)
  arm(p, [[11, -70], [13, -52], [-13, -52]], silk)
  p.shape('#f6f4e8', curve([[-34, -62], [-31, -53], [-25, -50], [-17, -50], [-11, -53], [-8, -62]], false, 4), 1.8).line([[-31, -58], [-11, -58]], 1.4, '#5f86a8')
  // Noodles, halfway.
  p.lines([0, 1, 2, 3].map((i): Pt[] => curve([[-29 + i * 2.4, -78], [-30 + i * 2.6, -70], [-28 + i * 2.2, -62]], false, 3)), 1.2, '#efe5c8')
  p.lines([[[-12, -76], [-31, -80]], [[-12, -74], [-31, -77.4]]], 1.5, '#8c5a3a')
  arm(p, [[-9, -70], [-20, -60], [-13, -75]], silk)
  p.shape(C.skin, rect(-4, -88, 8, 10, 2), 1.3).line([[-5, -80], [5, -80]], 2.4, '#f8f6ec')
  face(p, 0, -97, -0.9, 'calm')
  p.shape('#f8f6ec', curve([[-8, -89], [-3, -87], [1, -89], [0, -80], [-4, -72], [-7, -80]], true, 4), 1.2)
  p.lines([[[-9.4, -102.4], [-5, -103]], [[-1.4, -103], [3, -102.4]]], 1.7, '#f8f6ec')
  p.shape(silk, curve([[-13, -102], [-12.6, -111], [-6, -116], [4, -116], [11, -111], [12.6, -101], [6, -105], [-6, -106]], true, 4), 1.9)
  p.lines([curve([[-12, -106], [0, -110], [12, -105]], false, 4), curve([[-10, -110], [0, -113.6], [10, -109]], false, 4)], 1, light)
}

/** A gamecock keeps dry. The man who owns him does not mind. */
function gamecock(p: Print, side: 1 | -1): void {
  const shirt = '#c9c2ab'
  // The man, on his heels, with eyes for nobody else.
  p.shape(C.dark, curve([[20, -30], [40, -40], [66, -36], [74, -18], [70, -4], [48, -3], [42, -16], [24, -14]], true, 5), 2.2)
  p.shape('#8a5a48', curve([[34, -4], [52, -5], [58, 0], [32, 1]], true, 3), 1.4).shape('#8a5a48', curve([[58, -4], [74, -5], [80, 0], [56, 1]], true, 3), 1.4)
  p.shape(shirt, curve([[40, -34], [36, -58], [44, -78], [58, -84], [72, -76], [78, -52], [74, -30], [56, -26]], true, 5), 2.2)
    .line(curve([[55, -82], [52, -60], [54, -34]]), 1.1, '#8f8871')
  arm(p, [[70, -68], [68, -50], [40, -40]], shirt)
  p.shape(C.skin, rect(51, -92, 9, 11, 2), 1.3).shape(C.black, oval(57, -105, 12.4, 12), 0.9)
  face(p, 54, -101, -1, 'joy')
  p.shape(C.black, curve([[43, -103], [45, -113], [55, -117.6], [66, -113], [69, -101], [64, -98], [62, -107], [57, -106], [52, -109.4], [48, -105]], true, 4), 0.9)
  // His umbrella, over somebody else.
  p.line([[-22, -64], [-22, -164]], 3.4, C.black).line([[-22, -64], [-22, -164]], 1.6, '#c9a25c')
  p.shape('#4d6b70', curve([[-98, -118], [-88, -142], [-58, -160], [-22, -167], [14, -160], [40, -142], [48, -118]], false, 6), 2.3)
  p.fill('#3a5459', curve([[10, -118], [6, -140], [-22, -167], [14, -160], [40, -142], [48, -118]], false, 5), 0)
  p.lines([curve([[-22, -166], [-58, -146], [-68, -120]]), curve([[-22, -166], [-23, -140], [-24, -120]]), curve([[-22, -166], [10, -146], [18, -120]])], 1.2, '#2c4146')
  p.line(curve([[-98, -118], [-83, -123], [-68, -118], [-46, -124], [-24, -118], [-3, -124], [18, -118], [34, -123], [48, -118]], false, 4), 2.1)
  arm(p, [[46, -74], [24, -70], [-20, -84]], shirt)
  p.fill('#eaf1ea', many([[75, -116], [78, -99], [73, -84], [-101, -110], [-99, -92],
    [-102, -74]].map(([x, y]) => [[x!, y! - 5], [x! + 1.5, y!], [x!, y! + 2], [x! - 1.5, y!]] as Pt[])), 0)
  // The champion, on his basket.
  p.shape('#c9a86a', curve([[-90, 0], [-86, -16], [-74, -26], [-46, -26], [-34, -16], [-30, 0]], false, 5), 2)
  p.lines([[[-78, -24], [-82, 0]], [[-67, -26], [-68, 0]], [[-54, -26], [-52, 0]], [[-42, -24], [-38, 0]], [[-87, -12], [-33, -12]]], 1, '#7d6745')
  p.at(-60, -26, () => cock(p), 0, side, 1)
}

/** A gamecock, looking right: long legs, bare red neck, no doubts. */
function cock(p: Print): void {
  p.lines([[[-3, -20], [-5, -9], [-6, 0]], [[4, -20], [5, -9], [4, 0]]], 4.4, C.black).lines([[[-3, -20], [-5, -9], [-6, 0]], [[4, -20], [5, -9], [4, 0]]], 2.2, '#e0b95e')
  p.lines([[[-11, 0], [-1, 0]], [[-1, 0.4], [10, 0.4]]], 2, C.black)
  p.shape('#27413f', curve([[-12, -34], [-24, -40], [-34, -54], [-30, -58], [-22, -48], [-26, -62], [-19, -62], [-12, -44], [-4, -40]], true, 5), 1.8)
  p.shape('#c0563f', curve([[-9, -24], [-7, -14], [0, -13], [6, -14], [9, -25]], true, 4), 1.6)
  p.shape('#2e3532', curve([[-14, -36], [-6, -44], [8, -45], [15, -34], [9, -22], [-4, -20], [-13, -26]], true, 5), 2)
    .line(curve([[-10, -34], [-2, -28], [6, -32]], false, 4), 1.2, '#6f9088')
  p.shape('#c0563f', curve([[2, -40], [4, -54], [5, -64], [12, -66], [14, -56], [14, -38], [8, -34]], true, 5), 1.8)
  p.shape('#a5341f', curve([[4, -38], [6, -48], [13, -47], [16, -36], [9, -31]], true, 4), 1.4)
  p.shape('#c0563f', curve([[4, -64], [7, -71], [14, -71], [17, -66], [13, -61], [6, -60]], true, 4), 1.6)
    .shape('#a5341f', curve([[6, -70], [8, -75], [12, -72], [15, -73], [14, -69]], true, 3), 1.1)
  p.shape('#e0b95e', [[16, -68], [23, -65], [16, -63]], 1.3).dot(12, -67, 1.4)
}

// The river ----------------------------------------------------------------------------------------------

/** Three who rake for baby clams off the islet, up to the waist in January. `turn` is how far the rake has come. */
function diggers(p: Print, turn: 0 | 1): void {
  const thin = 1.2
  for (const [i, [x, k, coat]] of ([[-62, 1, '#7d8f94'], [2, 1.08, '#b48a72'], [70, 0.94, '#8fa08a']] as const).entries()) {
    const back = (turn + i) % 2 ? 1 : 0
    p.at(x, 0, () => {
      p.fill('#eef1e6', oval(0, 0, 17, 2.6), 0).line(oval(0, 0, 17, 2.6), 0.8, '#8fa9a4', true)
      p.shape(coat, curve([[-9, 0], [-9, -13], [-4 - back * 2, -20], [4 - back * 2, -20], [9, -12], [9, 0]], false, 4), thin, KEY)
      const hands: Pt = back ? [12, -14] : [16, -11]
      p.line([[hands[0] - 14, hands[1] - 13], [hands[0] + 22 - back * 7, 1]], 1.7, '#7d5f45')
      p.line([[2 - back * 2, -16], hands], 4.6, KEY).line([[2 - back * 2, -16], hands], 2.8, coat).dot(hands[0], hands[1], 1.7, C.skin)
      p.fill(C.skin, oval(1 - back * 3, -23, 3.6, 4), 0)
      p.shape(HAT, [[-11 - back * 3, -25], [1 - back * 4, -35], [14 - back * 3, -24]], thin, KEY)
    }, 0, k)
  }
  // The basin that comes along on a string.
  p.line(curve([[-52, -5], [-40, -1], [-30, -3]]), 0.8, KEY).shape('#9fb3ad', curve([[-34, -6], [-31, 1], [-19, 1], [-16, -6]], false, 3), thin, KEY)
    .line([[-34, -6], [-16, -6]], thin, KEY)
}

/** A family that lives on the river. The rice is on, father is asleep, and the youngest has seen a goat. */
function sampan(p: Print): void {
  const [hull, plank] = ['#6b4d3b', '#93694b']
  // Father's feet and the dark under the mat roof.
  const roof = curve([[-86, -18], [-84, -50], [-62, -71], [-10, -78], [44, -72], [66, -52], [70, -18]], false, 6)
  p.shape('#c8ac72', roof, 2.3)
  p.fill('#a98c55', curve([[14, -18], [22, -50], [6, -77], [44, -72], [66, -52], [70, -18]], false, 5), 0)
  p.lines([-60, -34, -8, 18, 42].map((x) => curve([[x - 3, -25], [x - 2, -48], [x + 1, -69 - (x > -40 && x < 30 ? 7 : 2)]], false, 4)), 1.1, '#7d6338')
    .lines([curve([[-84, -44], [-10, -50], [68, -44]]), curve([[-76, -61], [-10, -67], [58, -61]])], 0.9, '#7d6338')
  p.shape('#3b2f29', curve([[43, -18], [45, -44], [56, -54], [66, -44], [70, -18]], false, 5), 1.8)
  p.line([[52, -30], [84, -30]], 11, C.black).line([[52, -30], [84, -30]], 7.6, '#4f6a78')
  for (const [x, y] of [[88, -36], [91, -30]] as const) p.shape(C.skin, oval(x, y, 4, 6), 1.4)
  // Grandmother at the clay stove, looking anywhere but at the rice.
  p.shape(C.dark, curve([[-168, -26], [-160, -44], [-138, -44], [-124, -36], [-126, -24], [-164, -23]], true, 5), 2)
  p.shape('#8a7f9a', curve([[-166, -38], [-166, -58], [-156, -68], [-144, -67], [-136, -54], [-137, -38], [-152, -34]], true, 5), 2.1)
  p.shape('#e6e0d3', oval(-150, -78, 9.6, 9.6), 1.6).shape('#e6e0d3', oval(-160, -80, 4.6, 4.4), 1.4)
  p.shape(C.skin, oval(-147, -77, 8, 9), 1.7).dot(-148.4, -78, 1.2).dot(-142.4, -78, 1.2).line(curve([[-149, -73], [-145.4, -71], [-142, -73]], false, 3), 1.2)
    .fill(C.pink, oval(-151, -75, 1.8, 1.4), 0)
  p.shape('#e6e0d3', curve([[-155, -80], [-152, -87], [-145, -87], [-140, -82], [-146, -84]], true, 3), 1.1)
  arm(p, [[-146, -60], [-134, -50], [-124, -56]], '#8a7f9a', 5)
  p.shape('#d9c08a', curve([[-122, -58], [-114, -70], [-104, -66], [-106, -54], [-118, -52]], true, 4), 1.5).line([[-121, -56], [-108, -64]], 0.9, '#7d6338')
  p.shape('#b0705a', [[-116, -42], [-90, -42], [-94, -24], [-112, -24]], 1.9).fill('#f2a93e', oval(-103, -31, 6, 4), 0).fill('#ffe08a', oval(-103, -30, 3.4, 2.2), 0)
  p.shape('#77807b', curve([[-117, -54], [-115, -44], [-108, -41], [-98, -41], [-91, -44], [-89, -54]], false, 3), 1.8).line([[-119, -54], [-87, -54]], 2.4).dot(-103, -56, 1.6)
  // The youngest, on tiptoe.
  p.at(134, -25, () => {
    p.line([[-5, -20], [-5, 0]], 7, C.black).line([[5, -20], [5, 0]], 7, C.black).line([[-5, -20], [-5, -1]], 4.4, C.skin).line([[5, -20], [5, -1]], 4.4, C.skin)
    p.shape('#54756f', curve([[-9, -16], [-9, -28], [9, -28], [9, -16], [1, -14], [-1, -14]], true, 3), 1.7)
    p.shape('#e2b85c', curve([[-9, -26], [-9, -42], [0, -47], [9, -42], [9, -26]], true, 4), 1.9)
    arm(p, [[6, -41], [13, -34], [8, -27]], '#e2b85c', 4)
    p.shape(C.black, oval(0, -56, 10, 9.6), 0.8).shape(C.skin, oval(-0.6, -54.4, 8.6, 8.8), 1.6)
      .shape(C.black, curve([[-9, -57], [-6, -65], [4, -65], [9, -56], [2, -60], [-4, -60]], true, 3), 0.7)
    p.dot(-5, -55, 1.2).dot(1.4, -55, 1.2).shape('#8e2f2a', oval(-2, -49.8, 2, 2.2), 0.9).fill(C.pink, oval(-7, -52, 1.6, 1.3), 0).fill(C.pink, oval(4.6, -52, 1.6, 1.3), 0)
    p.line([[-17, -67], [-21, -77]], 4.6, C.black).line([[-17, -67], [-21, -77]], 2.4, C.skin)
    arm(p, [[-7, -41], [-13, -51], [-17, -65]], '#e2b85c', 4)
  })
  // The hull: long, low, turned up at both ends.
  const rail = curve([[-240, -38], [-200, -27], [-120, -20], [0, -17], [120, -20], [200, -29], [242, -45]])
  const keel = curve([[242, -45], [222, -20], [190, -4], [140, 2], [0, 3], [-140, 2], [-188, -3], [-220, -17], [-240, -38]])
  p.shape(plank, [...rail.map(([x, y]) => [x * 0.985, y - 7 * (1 - (x / 246) ** 2)] as Pt), ...[...rail].reverse()], 1.8)
  p.shape(hull, [...rail, ...keel], 2.3).line(curve([[-206, -17], [-100, -9], [0, -7], [100, -9], [206, -20]]), 1.2, '#a07a5a')
  // Tết has come on board as well.
  p.shape('#7fa3a8', curve([[180, -42], [182, -27], [192, -27], [194, -42]], false, 3), 1.6)
  mai(p, 187, -40, 0.62, 9)
}

/** Lục bình, water hyacinth: most of the leaves lie about on the water, a few stand up, and between them a spike of lilac. */
function hyacinth(p: Print): void {
  // Round and shining, on a fat green float. `lean` in radians, `flat` 1 for a leaf that stands and 0.4 for one that lies.
  const leaf = (x: number, y: number, r: number, lean: number, flat: number, k = 1): Pt[] => {
    const [c, n] = [Math.cos(lean), Math.sin(lean)]
    return curve([[0, r * 0.86], [-r * 0.74, r * 0.5], [-r, -r * 0.1], [-r * 0.6, -r * 0.8], [0, -r], [r * 0.6, -r * 0.8], [r, -r * 0.1], [r * 0.74, r * 0.5]],
      true, 3).map(([a, b]) => {
      const [u, v] = [a * k, b * k * flat]
      return [x + u * c - v * n, y + u * n + v * c] as Pt
    })
  }
  p.faint(0.55, () => p.fill('#2f5c57', curve([[-112, 1], [-50, -4], [20, -4], [112, 1], [30, 8], [-60, 8]], true, 6), 0))
  for (const [x, y, r, lean] of [[-92, -15, 10, -0.3], [-58, -19, 11, 0.24], [-20, -22, 12.5, -0.22], [34, -23, 13, 0.26], [58, -17, 10, -0.2], [94, -16, 10.5, 0.34]] as const) {
    p.line([[x - lean * 14, -3], [x, y + r * 0.6]], 6.4, C.black).line([[x - lean * 14, -3], [x, y + r * 0.6]], 3.6, '#a9c47d')
    p.shape('#5b8d6b', leaf(x, y, r, lean, 1), 1.6).fill('#8db384', leaf(x - 1.2, y - 1.2, r, lean, 1, 0.62), 0)
  }
  for (const [x, h] of [[-74, 44], [8, 60], [76, 48]] as const) {
    const stem = curve([[x, -4], [x + h * 0.03, -h * 0.4], [x, -h * 0.6]])
    p.line(stem, 3.6, C.black).line(stem, 1.8, '#8fae6c')
    const buds: Pt[] = [[-0.12, 0.58], [0.13, 0.62], [-0.02, 0.68], [-0.14, 0.76], [0.13, 0.8], [0, 0.87], [-0.07, 0.95], [0.08, 0.97]]
    const f = (r: number): Pt[] => many(buds.map(([a, b], i) => Array.from({ length: 12 }, (_, k): Pt => {
      const [t, q] = [(k / 12) * Math.PI * 2 + i, h * r * (1 - i * 0.055) * (k % 2 ? 0.62 : 1)]
      return [x + a * h + Math.cos(t) * q, -b * h + Math.sin(t) * q]
    })))
    p.fill('#4d3f66', f(0.165), 0).fill('#9c86c4', f(0.13), 0).fill('#cbbce3', f(0.075), 0)
      .fill('#f0c64c', many(buds.slice(1, 5).map(([a, b]) => oval(x + a * h, -b * h, h * 0.02))), 0)
  }
  for (const [x, y, r, lean] of [[-98, 0, 14, 0.1], [98, 0, 15, -0.12], [-66, -3, 17, -0.08], [66, -3, 17, 0.1], [-30, -1, 18, 0.06], [30, -2, 19, -0.06], [0, 2, 17, 0.03],
    [-84, 4, 12, 0.02], [48, 4, 14, 0]] as const)
    p.shape('#4c7c60', leaf(x, y, r, lean, 0.42), 1.6).fill('#7aa77b', leaf(x - 1.5, y - 1.2, r, lean, 0.42, 0.66), 0)
}

/** Water lilies in January: leaves only, and one of them is taken. */
function pads(p: Print): void {
  const pad = (x: number, y: number, r: number, cut: number, colour: string): void => {
    const edge = oval(x, y, r, r * 0.3, cut + 0.22, cut + Math.PI * 2 - 0.22)
    p.fill('#3f6a63', edge.map(([a, b]) => [a + 2, b + 2.6] as Pt), 0).shape(colour, [[x, y], ...edge], 1.7)
    p.lines([1.1, 2.1, 3.1, 4.1, 5.1].map((a): Pt[] => [[x, y], [x + Math.cos(cut + a) * r * 0.8, y + Math.sin(cut + a) * r * 0.24]]), 0.8, '#4c7a60')
  }
  pad(-74, -6, 30, 0.4, '#7ba37c')
  pad(-18, -13, 24, 2.6, '#8fae7d')
  pad(26, -3, 35, 5.2, '#6f9a76')
  pad(88, -10, 26, 1.2, '#86a978')
  pad(-116, -13, 17, 3.6, '#93ae80')
  // The frog has stopped counting raindrops.
  p.shape('#8fb060', curve([[16, -6], [14, -14], [20, -21], [31, -21], [38, -13], [36, -5], [26, -4]], true, 4), 1.7)
  p.shape('#8fb060', oval(21, -23, 3.8), 1.4).shape('#8fb060', oval(31, -23, 3.8), 1.4).dot(21, -24, 1.7).dot(31, -24, 1.7)
  p.line(curve([[18, -15], [26, -12], [34, -15]]), 1.3).fill('#dfe2b4', oval(26, -8, 6, 3), 0)
}

/** What grows along a wet road. */
function tuft(p: Print): void {
  const r = rng(8)
  const back = Array.from({ length: 11 }, (_, i) => blade(-50 + i * 10 + r() * 5, 20 + r() * 16, (r() - 0.5) * 30, 2.4))
  const front = Array.from({ length: 9 }, (_, i) => blade(-44 + i * 11 + r() * 5, 12 + r() * 12, (r() - 0.5) * 26, 2.4))
  p.fill('#6f9069', curve([[-62, 1], [0, -5], [62, 1], [0, 4]], true, 4), 0).fill('#4f7a5c', many(back), 0).lines(back, 1.2).fill('#86a878', many(front), 0).lines(front, 1.3)
}

/** One blade of grass that has given in to its own weight. */
const blade = (x: number, h: number, lean: number, w: number): Pt[] => {
  const spine = curve([[x, 0], [x + lean * 0.2, -h * 0.5], [x + lean * 0.62, -h * 0.9], [x + lean, -h + Math.abs(lean) * 0.16]], false, 4)
  const n = spine.length - 1
  return [...spine.map(([a, b], i) => [a - w * (1 - i / n), b] as Pt), ...spine.map(([a, b], i) => [a + w * (1 - i / n), b + w * 0.3 * (i / n)] as Pt).reverse()]
}

/** Sedge at our feet, bent by the wet. */
function sedge(p: Print): void {
  const r = rng(21)
  const deep = Array.from({ length: 13 }, (_, i) => blade(-104 + i * 17 + r() * 8, 50 + r() * 44, (i - 6) * 7 + (r() - 0.5) * 46, 4.6))
  const lit = Array.from({ length: 9 }, (_, i) => blade(-86 + i * 21 + r() * 9, 34 + r() * 34, (i - 4) * 9 + (r() - 0.5) * 44, 4.4))
  p.fill('#2f5b50', many(deep), 0).lines(deep, 1.6, '#1b2a25')
  for (const [x, h, lean] of [[-58, 92, -20], [22, 99, 12], [74, 84, 26]] as const) {
    p.line(curve([[x, 0], [x + lean * 0.3, -h * 0.6], [x + lean, -h + 8]]), 2.4)
    p.shape('#a58a5e', curve([[x + lean - 3, -h + 14], [x + lean - 4, -h + 5], [x + lean + 1, -h - 4], [x + lean + 4, -h + 5], [x + lean + 1, -h + 14]], true, 3), 1.5)
  }
  p.fill('#5f927b', many(lit), 0).lines(lit, 1.6, '#1b2a25')
}

/** A bough of the roadside pine, right over our heads: every tuft a small fan. The origin is on the top edge of the page. */
function bough(p: Print): void {
  const r = rng(5)
  const wood = '#55493d'
  const limbs: Pt[][] = [curve([[236, -14], [160, 8], [84, 18], [14, 30], [-60, 50], [-134, 58]]), curve([[84, 18], [40, 50], [2, 62]]), curve([[160, 8], [126, 40], [96, 52]]),
    curve([[14, 30], [-34, 24], [-80, 22]])]
  limbs.forEach((l, i) => p.line(l, i ? 6 : 10, C.black))
  limbs.forEach((l, i) => p.line(l, i ? 3 : 6.4, wood))
  const fans = [[-150, 60], [-122, 52], [-96, 54], [-70, 46], [-100, 26], [-74, 18], [-48, 24], [-14, 62], [12, 54], [36, 50], [2, 26], [30, 16], [58, 14], [80, 52], [106, 44],
    [130, 36], [104, 8], [138, 4], [168, 8], [196, 0]] as const
  const tuftAt = (k: number, inner: number, wide: number): Pt[] =>
    many(fans.map(([x, y], i) => [[x, y + 6] as Pt, ...sticks(x, y + 6, 30 * k, 27 * k, 13, inner, wide, Math.PI * (1.02 - 0.05 * (i % 3)), Math.PI * (1.98 + 0.04 * (i % 2)))]))
  p.fill('#1f352c', tuftAt(1.05, 0.62, 0.46), 0).fill('#3c6354', tuftAt(0.98, 0.4, 0.34), 0)
    .fill('#74987c', many(fans.map(([x, y], i) => sticks(x - 2, y + 4, 24, 21, 9, 0.25, 0.14, Math.PI * (1.06 + r() * 0.04), Math.PI * (1.86 + 0.04 * (i % 2))))), 0)
  for (const [x, y] of [[-110, 66], [62, 66]] as const) p.line([[x, y], [x - 1, y + 10]], 1.6).shape('#8a6a4c', oval(x - 1, y + 16, 5.4, 7), 1.6)
    .lines([[[x - 5, y + 14], [x + 3, y + 18]], [[x - 5, y + 18], [x + 3, y + 14]]], 0.9)
}

// Ground and water ---------------------------------------------------------------------------------------

/** The grass between the river and the road, its edge as the last flood left it. */
function shore(f: Field): void {
  const { g, w, foot } = f
  const edge = (at: number): number => 0.8 + Math.sin(at * 1.31) * 0.012 + Math.sin(at * 3.07 + 1) * 0.007
  const strip = (colour: string, drop: number): void => {
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-4, foot + 2)
    for (let x = -4; x <= w + 14; x += 14) g.lineTo(x, f.y(edge(f.at + (x - w / 2) / f.m(0.8))) + drop)
    g.lineTo(w + 14, foot + 2)
    g.fill()
  }
  drops(f, 0.16, 0.74, 5, '#eef2e8')
  strip('#8fa99a', 0)
  strip('#b3bf92', 1.6 + f.m(1) * 0.008)
  strip('#a0b184', 4 + f.m(1) * 0.045)
}

/** Fine rain, seen where it lands: rings that open and are gone. */
function drops(f: Field, from: number, to: number, rows: number, colour: string): void {
  const { g, w, time } = f
  g.strokeStyle = colour
  g.lineWidth = Math.max(0.8, f.m(1) * 0.011)
  for (let shade = 0; shade < 3; shade++) {
    g.globalAlpha = [0.75, 0.5, 0.25][shade]!
    g.beginPath()
    for (let row = 0; row < rows; row++) {
      const depth = from + ((to - from) * (row + 0.5)) / rows
      const m = f.m(depth)
      const gap = 1.5 / Math.min(1, depth)
      const reach = w / 2 / m + 1
      for (let n = Math.floor((f.at - reach) / gap); n <= (f.at + reach) / gap; n++) {
        const id = n * 7.3 + row * 51
        const life = time * 0.62 + speck(id) * 9
        const t = life - Math.floor(life)
        if (Math.floor(t * 3) !== shade) continue
        const [a, b] = [speck(id + Math.floor(life) * 3.1), speck(id + Math.floor(life) * 5.7 + 2)]
        const d = depth + ((b - 0.5) * (to - from)) / rows
        const r = (0.03 + t * 0.13) * m * (depth < 1 ? 0.75 + depth * 0.25 : 1)
        const [x, y] = [f.x((n + a) * gap, d), f.y(d)]
        g.moveTo(x + r, y)
        g.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2)
      }
    }
    g.stroke()
  }
  g.globalAlpha = 1
}

/** The Perfume River in front of us: a few cuts of light to say that it is water, the incense in it, and the rain. */
function river(f: Field): void {
  const { g, w, foot } = f
  g.fillStyle = '#eef3e6'
  g.globalAlpha = 0.34
  g.beginPath()
  for (let row = 0; row < 8; row++) {
    const depth = 1.36 + row * 0.3
    if (f.y(depth) > foot + 8) break
    const reach = w / 2 / f.m(depth) + 2
    for (let n = Math.floor((f.at - reach) / 2.3); n <= (f.at + reach) / 2.3; n++) {
      if (speck(n * 3.3 + row * 17) < 0.36) continue
      const [x, y] = [f.x((n + speck(n + row * 31)) * 2.3, depth), f.y(depth + (speck(n * 5 + row) - 0.5) * 0.24)]
      const [half, thick] = [(0.16 + speck(n * 9 + row) * 0.42) * f.m(1), 1 + f.m(1) * 0.012]
      g.moveTo(x - half, y)
      g.quadraticCurveTo(x, y - thick, x + half, y)
      g.quadraticCurveTo(x, y + thick, x - half, y)
    }
  }
  g.fill()
  // The colours of the yard come down to the water too.
  YARD.forEach(([at, dye], i) => {
    const x = f.x(at + 0.3, 1.3)
    if (x < -60 || x > w + 60) return
    g.fillStyle = DYE[dye][1]
    g.globalAlpha = 0.42
    g.beginPath()
    for (let k = 0; k < 6; k++) {
      const [y, half, thick] = [f.top + f.m(1) * (0.07 + k * 0.1), f.m(1) * (0.34 - k * 0.04) * (0.7 + speck(i * 7 + k) * 0.5), f.m(1) * 0.028]
      const dx = (speck(i * 3 + k * 5) - 0.5) * f.m(1) * 0.14 + Math.sin(f.time * 0.9 + k + i) * f.m(1) * 0.02
      g.moveTo(x + dx - half, y)
      g.quadraticCurveTo(x + dx, y - thick, x + dx + half, y)
      g.quadraticCurveTo(x + dx, y + thick, x + dx - half, y)
    }
    g.fill()
  })
  drops(f, 1.32, 3.3, 6, '#f4f7ee')
}

/** Where bundles lie open on the river side of the road, and of which colour. */
const YARD: readonly (readonly [at: number, dye: Dye])[] = [[18.9, 'yellow'], [20.1, 'violet'], [21.2, 'pink'], [22.5, 'green'], [23.6, 'yellow'], [24.7, 'violet'], [26, 'green'],
  [27.1, 'yellow'], [28.2, 'pink']]

/** Full suns on the bank below the road. */
function strewn(f: Field): void {
  const { g, w } = f
  const k = f.m(1) / 100
  for (const [at, dye] of YARD) {
    const x = f.x(at, 1.1)
    if (x < -40 || x > w + 40) continue
    const y = f.top + 17 * k
    for (const [colour, r] of [[C.black, 29.5], [DYE[dye][0], 27.5], ['#ecd29a', 14], ['#a97d44', 5]] as const) {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(x, y, r * k, r * 0.4 * k, 0, 0, Math.PI * 2)
      g.fill()
    }
    // Sticks, a few for all.
    g.strokeStyle = DYE[dye][1]
    g.lineWidth = 2.4 * k
    g.beginPath()
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + at
      g.moveTo(x + Math.cos(a) * 15 * k, y + Math.sin(a) * 6 * k)
      g.lineTo(x + Math.cos(a) * 26.5 * k, y + Math.sin(a) * 10.6 * k)
    }
    g.stroke()
  }
}

export const land: Land = {
  light: {
    sky: [[0, '#97b0ab'], [0.28, '#b4c7c0'], [0.5, '#dcdfcf'], [1, HAZE]],
    haze: HAZE,
    tint: '#f8f8f0',
    dark: 0,
    rain: 0.5,
  },
  cuts: {
    hills1: {
      w: 2160, h: 240, sharp: 0.32,
      draw(p) {
        const c = blend(HAZE, WET, 0.45)
        p.wash([[0, c], [0.35, c], [1, HAZE]], range(1080, [[-1000, 160, 200], [-700, 130, 170], [-400, 205, 210], [-60, 140, 200], [330, 196, 250], [760, 226, 260],
          [1100, 150, 200]], 41), undefined, undefined, 0)
      },
    },
    hills2: {
      // Among them Ngự Bình, the emperor's screen: flat on top, with a small hill on either side of it.
      w: 2160, h: 130, sharp: 0.36,
      draw(p) {
        const line = range(1080, [[-1090, 70, 150], [-860, 96, 170], [-560, 70, 150], [-390, 48, 60], [-150, 50, 60], [120, 60, 170], [470, 92, 200],
          [820, 74, 190], [1090, 90, 160]], 47)
        p.wash([[0, WET], [0.4, WET], [1, HAZE]], line, undefined, undefined, 0)
        const screen = curve([[-470, 0], [-420, -16], [-374, -48], [-344, -70], [-322, -76], [-268, -77], [-246, -71], [-214, -48], [-170, -17], [-120, 0]], false, 5)
        p.wash([[0, '#acbfb8'], [0.4, '#acbfb8'], [1, HAZE]], screen, undefined, undefined, 0)
      },
    },
    gate: { w: 344, h: 152, under: 4, draw: gate },
    knoll: { w: 970, h: 240, draw: knoll },
    temple: { w: 356, h: 372, draw: temple },
    bar: { w: 720, h: 40, under: 40, sharp: 0.55, draw: veil(710, 19, 3) },
    breath: { w: 540, h: 30, under: 30, sharp: 0.55, draw: veil(530, 14, 8) },
    bridge: { w: 660, h: 62, under: 8, draw: bridge },
    violet0: { w: 238, h: 200, draw: (p) => cyclist(p, VIOLET, '#4e2963', 0, false) },
    violet1: { w: 238, h: 200, draw: (p) => cyclist(p, VIOLET, '#4e2963', 1, false) },
    pale0: { w: 238, h: 200, draw: (p) => cyclist(p, '#dbe5d6', '#9fb5a8', 0, true, () => basket(p, () => mai(p, 58, -84, 1, 4))) },
    pale1: { w: 238, h: 200, draw: (p) => cyclist(p, '#dbe5d6', '#9fb5a8', 1, true, () => basket(p, () => mai(p, 58, -84, 1, 4))) },
    rack: { w: 330, h: 216, draw: rack },
    suns: {
      w: 330, h: 70,
      draw(p) {
        for (const [x, dye, lean] of [[-112, 'pink', -0.1], [-26, 'green', 0.05], [62, 'violet', -0.06], [122, 'red', 0.1]] as const) shuttle(p, x, -15, 40, dye, lean)
        for (const [x, dye] of [[-68, 'yellow'], [20, 'red'], [94, 'yellow']] as const) flower(p, x, -8, 31, 11.5, dye, x)
      },
    },
    roller0: { w: 340, h: 136, draw: (p) => roller(p, -1) },
    roller1: { w: 340, h: 136, draw: (p) => roller(p, 1) },
    stall: { w: 296, h: 136, draw: stall },
    cock0: { w: 224, h: 174, draw: (p) => gamecock(p, -1) },
    cock1: { w: 224, h: 174, draw: (p) => gamecock(p, 1) },
    diggers0: { w: 220, h: 42, under: 6, draw: (p) => diggers(p, 0) },
    diggers1: { w: 220, h: 42, under: 6, draw: (p) => diggers(p, 1) },
    sampan: { w: 500, h: 104, draw: sampan },
    raft: { w: 236, h: 66, under: 12, draw: hyacinth },
    pads: { w: 270, h: 32, under: 14, draw: pads },
    sedge: { w: 300, h: 106, draw: sedge },
    tuft: { w: 130, h: 44, draw: tuft },
    bough: { w: 480, h: 14, under: 104, draw: bough },
  },
  plain: { wash: [[0, '#eae9d8'], [0.5, '#d8e0d2'], [1, '#c0d0c6']], marks: 'none', ink: '#aabfb6', paint: shore },
  bank: { deep: 34, wash: [[0, '#a0b184'], [1, '#7f9a78']], marks: 'grass', ink: '#5d7d60', shine: '#c3cfa4', paint: strewn },
  near: { wash: [[0, '#cddacc'], [0.26, '#9cbbb1'], [0.52, '#6f9a94'], [1, '#517c77']], marks: 'none', ink: '#7fa49c', mirror: 0.5, level: true, paint: river },
  road: { tar: '#9b9d95', edge: '#74766d', line: '#e9e6d6' },
  lay({ put, live, row }) {
    put('hills1', 25, 0.02)
    put('hills2', 25, 0.035, { across: 0.1 })
    put('gate', 25, 0.045, { across: 0.0236, dx: -1.68, mirror: 0.36 })
    put('knoll', 25, 0.05, { across: 0.17, mirror: 0.4 })
    put('temple', 25, 0.0501, { across: 0.17, mirror: 0.45 })
    // One veil behind the tower, one before its foot, and the thickest where it comes from, on the water.
    put('breath', 25, 0.05005, { across: 0.17, dx: 1.7, up: 1.6, alpha: 0.75, moves: 'drift', pace: 0.2 })
    put('breath', 25, 0.0502, { across: 0.17, dx: -0.8, up: 0.88, moves: 'drift', pace: 0.25 })
    put('bar', 25, 0.0503, { across: 0.17, dx: -2.1, up: 0.12, moves: 'drift', pace: 0.3 })
    put('bridge', 6, 0.2, { mirror: 0.35 })
    live(31, 0.12, egrets, { up: 1.5, moves: 'fly', pace: 0.55 })
    put('diggers0', 18, 0.46, { turns: ['diggers1'], every: 1.1, mirror: 0.25 })

    // Two who are in no hurry and still faster than you.
    put('violet0', 9, 0.92, { dx: 1.35, rides: 1.4, turns: ['violet1'], every: 0.55 })
    put('pale0', 9, 0.915, { dx: -1.35, rides: 1.4, turns: ['pale1'], every: 0.5 })
    put('stall', 12.6, 0.87)
    steam(live, 12.6, 0.871, { dx: -0.1, up: 0.56 })
    put('rack', 20.9, 0.87)
    put('rack', 27, 0.87, { flip: true })
    put('roller0', 23.9, 0.89, { when: [-99, 0] })
    put('roller1', 23.9, 0.89, { when: [0, 99] })
    put('suns', 21.2, 0.95)
    put('suns', 26.8, 0.95, { flip: true })
    put('cock0', 40.8, 0.89, { when: [-99, 0.6] })
    put('cock1', 40.8, 0.89, { when: [0.6, 99] })
    put('bough', 36.5, 0.95, { hang: true, up: 0.2, moves: 'sway' })
    row(-2, 19, 1.4, 3.6, (at) => put('tuft', at, 0.985, { size: 0.8 + (at % 1) * 0.4, flip: at % 2 > 1 }))
    row(29.5, 52, 1.4, 3.6, (at) => put('tuft', at, 0.985, { size: 0.8 + (at % 1) * 0.4, flip: at % 2 > 1 }))

    // Below: a morning on the river.
    const boat = { rides: 0.35, moves: 'float', pace: 0.5, mirror: 0.3 } as const
    put('sampan', 13.5, 1.76, boat)
    steam(live, 13.5, 1.761, { rides: 0.35, dx: -1.03, up: 0.56 })
    for (const [at, depth, size, flip] of [[3, 1.6, 0.9, false], [21.5, 1.66, 1, true], [25, 2.5, 1.2, false], [32, 1.72, 1.15, false], [35.5, 2.35, 1, true],
      [41, 1.62, 0.95, false], [47, 1.8, 1.1, true], [10, 2.7, 1.2, false]] as const)
      put('raft', at, depth, { size, flip, moves: 'float', pace: 0.6, mirror: 0.25 })
    for (const [at, depth, flip] of [[28.6, 1.74, false], [38, 1.9, true], [7, 2.2, false], [18, 2.6, true], [44, 2.6, false]] as const) put('pads', at, depth,
      { flip, moves: 'float', pace: 0.4 })
    for (const [at, size, flip] of [[2, 0.9, false], [19, 0.95, true], [27.5, 0.8, false], [36, 1, false], [45, 0.88, true]] as const) put('sedge', at, 2,
      { foot: true, moves: 'sway', size, flip })
  },
}

/** What rises from a pot on a cold morning: one ribbon that never makes up its mind. The origin is the pot. */
function steam(live: Layout['live'], at: number, depth: number, look: Look): void {
  live(at, depth, ({ g, time }) => {
    const fade = g.createLinearGradient(0, 0, 0, -74)
    fade.addColorStop(0, '#fbf8ee00')
    fade.addColorStop(0.16, '#fbf8eebb')
    fade.addColorStop(1, '#fbf8ee00')
    g.fillStyle = fade
    for (const k of [0, 1]) {
      const bend = (y: number): number => Math.sin(y * 0.085 + time * 1.15 + k * 2.4) * (2 + y * 0.14) + y * 0.2 + k * 6 - 3
      const half = (y: number): number => 1.4 + Math.sin(Math.min(1, y / 60) * 2.6) * (4.4 - k * 1.6)
      g.beginPath()
      for (let y = 0; y <= 74; y += 6) g.lineTo(bend(y) - half(y), -y)
      for (let y = 74; y >= 0; y -= 6) g.lineTo(bend(y) + half(y), -y)
      g.fill()
    }
  }, look)
}

/** Three white egrets on their way to somewhere better. */
function egrets({ g, time }: Live): void {
  g.fillStyle = '#fdfbf2'
  g.beginPath()
  for (const [x, y, k, i] of [[0, 0, 0.42, 0], [-52, 14, 0.36, 1], [-88, -8, 0.38, 2]] as const) {
    // They beat a few times, and then they sail.
    const beat = Math.sin(time * 5.2 + i * 1.7) * Math.max(0.12, Math.sin(time * 0.7 + i))
    const tip = -14 - beat * 16
    g.moveTo(x + 26 * k, y - 5 * k)
    g.quadraticCurveTo(x + 12 * k, y - 9 * k, x, y - 4 * k)
    g.lineTo(x - 36 * k, y + 1 * k)
    g.quadraticCurveTo(x - 4 * k, y + 5 * k, x + 12 * k, y - 2 * k)
    g.closePath()
    g.moveTo(x + 6 * k, y - 3 * k)
    g.quadraticCurveTo(x - 4 * k, y + tip * 0.9 * k, x - 24 * k, y + (tip * 1.5 + 4) * k)
    g.quadraticCurveTo(x - 14 * k, y + tip * 0.3 * k, x - 10 * k, y - 2 * k)
    g.closePath()
  }
  g.fill()
}
