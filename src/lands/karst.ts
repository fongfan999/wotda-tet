import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng, type Rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'

/** Ninh Bình in the last hour of sun: limestone towers standing in water, people who row with their feet, and a street that cooks goat. */

const TINT = '#ffedc4'
/** A colour as it should look once the evening has been printed over it. */
const seen = (c: string): string => unmix(c, TINT)

const HAZE = seen('#ffe09a')
const MIST = seen('#ffd98c')
const KEY = seen('#1c3a34')

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
/** A straight rod. */
const rod = ([x0, y0]: Pt, [x1, y1]: Pt, w: number): Pt[] => {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1
  const [nx, ny] = [((y1 - y0) / long) * (w / 2), (-(x1 - x0) / long) * (w / 2)]
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
}
/** The same number between 0 and 1 for the same n, whenever you ask. */
const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}

// Limestone --------------------------------------------------------------------------------------

/** One buttress: steep at the sides, round on top. A mountain is several of them, the nearer ones in front. */
interface Rock { x: number; w: number; h: number; left: Pt[]; right: Pt[]; all: Pt[]; edge(t: number): number; r: Rng }

const RISE = [0, 0.09, 0.2, 0.32, 0.44, 0.56, 0.68, 0.79, 0.88, 0.95, 1] as const
function rock(x: number, w: number, h: number, seed: number, split = 0.12): Rock {
  const r = rng(seed * 31 + 7)
  const lean = (r() - 0.5) * w * 0.22
  const half = (t: number): number => (w / 2) * Math.sqrt(Math.max(0, 1 - t ** 4.4)) * (1.05 - 0.2 * t) - (t < 0.05 ? w * 0.035 : 0)
  const side = (s: 1 | -1): Pt[] => curve(RISE.map((t, i): Pt => {
    const rough = i && i < 9 ? (r() - 0.5) * w * 0.11 : 0
    return [x + s * half(t) + lean * t + rough, -h * t + (i > 8 && s > 0 ? h * 0.012 : 0)]
  }), false, 5)
  const [left, right] = [side(-1), side(1)]
  const [a, b, c] = [r() * 6, 0.028 + r() * 0.03, 5 + r() * 4]
  const edge = (t: number): number => x + lean * t + w * split * (1.3 - t) + Math.sin(t * c + a) * w * b + Math.sin(t * c * 2.7 + a) * w * b * 0.35
  return { x, w, h, left, right, all: [...left, ...right.slice().reverse()], edge, r }
}
/** Its side away from the sun. */
const dark = (k: Rock): Pt[] => [...Array.from({ length: 29 }, (_, i): Pt => [k.edge(1 - i / 28), -k.h * (1 - i / 28) - (i ? 0 : 6)]), ...k.right]

/** A drop hanging from `y`: where the rain has run down the rock for a million years. */
const drop = (x: number, y: number, w: number, h: number): Pt[] => curve([[x, y], [x + w * 0.5, y + h * 0.16], [x + w * 0.42, y + h * 0.62], [x + w * 0.06, y + h],
  [x - w * 0.4, y + h * 0.66], [x - w * 0.46, y + h * 0.2]], true, 3)

interface Tone { sunny: string; lit: string; shade: string; scrub: string; heads: string; stone: string; stoneShade: string; ochre: string; dull: string }
const tone = (haze = 0, away = HAZE): Tone => {
  const c = (colour: string): string => blend(seen(colour), away, haze)
  return { sunny: c('#a7b562'), lit: c('#7b985a'), shade: c('#335f50'), scrub: c('#254c3c'), heads: c('#6c8c4c'), stone: c('#ead9a6'), stoneShade: c('#b3a878'),
    ochre: c('#d49a50'), dull: c('#5f8570') }
}

/** Scrub and small trees, holding on: some together, some alone. The first block is dark, the second puts the sun on their heads. */
function scrub(p: Print, spots: readonly (readonly [x: number, y: number, s: number, lit?: boolean])[], t: Tone): void {
  p.fill(t.scrub, many(spots.flatMap(([x, y, s], i) => [
    oval(x, y, s, s * 0.84), oval(x - s * (0.8 + speck(i) * 0.3), y + s * 0.34, s * 0.62, s * 0.5), oval(x + s * (0.8 + speck(i + 0.5) * 0.4), y + s * 0.4, s * 0.58, s * 0.46),
  ])), 0)
  const lit = spots.filter((s) => s[3])
  if (lit.length) p.fill(t.heads, many(lit.flatMap(([x, y, s], i) => [oval(x - s * 0.22, y - s * 0.26, s * 0.6, s * 0.4), oval(x - s * (0.9 + speck(i) * 0.3), y + s * 0.14,
    s * 0.36, s * 0.22)])), 0)
}

/** Where scrub grows of its own accord: thick on the crown, here and there down the sides. */
function crown(k: Rock, step = 1, from = 0.64): [number, number, number, boolean][] {
  const out: [number, number, number, boolean][] = []
  for (const line of [k.left, k.right]) {
    let since = 0
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [x, y]] = [line[i - 1]!, line[i]!]
      since += Math.hypot(x - a, y - b)
      const t = -y / k.h
      const gap = (t > from ? 8 : 34) * step * (0.7 + k.r() * 0.7)
      if (since < gap || t < 0.1) continue
      since = 0
      const s = (t > from ? 4.6 + k.r() * 4.6 : 3 + k.r() * 2.4) * Math.min(1.15, k.w / 110)
      out.push([x + (line === k.left ? s * 0.34 : -s * 0.34), y + s * 0.2, s, line === k.left || t > 0.93])
    }
  }
  return out
}

/** A bare face: one wall of stone, cracked from top to foot, with a ragged foot where the green has taken it back, and ochre where water ran. */
function face(p: Print, x: number, top: number, w: number, h: number, r: Rng, t: Tone, dull = false): void {
  const n = Math.max(3, Math.round(w / 8.5))
  const cuts = Array.from({ length: n + 1 }, (_, i) => x + ((i + (i && i < n ? (r() - 0.5) * 0.7 : 0)) / n - 0.5) * w)
  const peak = 0.3 + r() * 0.3
  const strips = cuts.slice(1).map((b, i) => {
    const u = (i + 0.5) / n
    const y = top + Math.abs(u - peak) * h * 0.36 + r() * h * 0.05
    return { a: cuts[i]!, b, y, low: top + h * (1 - Math.abs(u - 0.5) * 0.7) * (0.66 + r() * 0.34) }
  })
  const wall = many(strips.map(({ a, b, y, low }) => curve([[a - 0.5, y + 3], [(a + b) / 2, y - 1], [b + 0.5, y + 3], [b + 0.6, (y + low) / 2], [b + 0.2, low - 7],
    [a * 0.35 + b * 0.65, low], [a + 0.4, low - 11], [a - 0.6, (y + low) / 2]], true, 3)))
  p.fill(dull ? t.dull : t.stone, wall, 0)
  p.inside(wall, () => {
    const s = x + w * 0.2
    p.fill(dull ? blend(t.dull, t.shade, 0.5) : t.stoneShade, curve([[s + w * 0.06, top - 4], [s - w * 0.04, top + h * 0.2], [s + w * 0.1, top + h * 0.42],
      [s - w * 0.06, top + h * 0.7], [s + w * 0.04, top + h * 1.05], [x + w, top + h * 1.05], [x + w, top - 4]], false, 3), 0)
    if (!dull) p.fill(t.ochre, many([0, 1].map((k) => drop(x - w * (0.3 - k * 0.24) + r() * 3, top + h * 0.06, 2.6 + r() * 2.4, h * (0.4 + r() * 0.35)))), 0)
  })
  p.fill(blend(t.shade, KEY, 0.4), many(strips.slice(1).map((q, i) => drop(q.a, q.y + 1 + r() * h * 0.1, 1.5 + r() * 1.4, h * (0.3 + r() * 0.4) * (i % 2 ? 0.6 : 1)))), 0)
  p.fill(blend(t.stoneShade, t.shade, dull ? 0.7 : 0.45),
    many(Array.from({ length: 2 }, () => rod([x - w * (0.4 - r() * 0.3), top + h * (0.3 + r() * 0.4)], [x + w * r() * 0.3, top + h * (0.3 + r() * 0.4)], 0.9))), 0)
}

/** Two flat colours and no line. How far away it is shows in what it is mixed with. */
function pale(p: Print, k: Rock, lit: string, shade: string): void {
  p.block(lit, k.all, 0.3).inside(k.all, () => { p.fill(shade, dark(k), 0) })
}

/** Rock near enough to see what grows on it. */
function green(p: Print, k: Rock, t: Tone, flutes = 5): void {
  const { r, w, h } = k
  p.block(t.lit, k.all, 0.4)
  p.inside(k.all, () => {
    // The sun is low, and still on the left side of everything.
    p.fill(t.sunny, [...k.left.map(([x, y]): Pt => [x - 4, y]),
      ...k.left.map(([x, y], i): Pt => [x + w * (0.1 + 0.05 * Math.sin(i * 0.5) + 0.18 * Math.max(0, -y / h - 0.6)), y]).reverse()], 0)
    p.fill(t.shade, dark(k), 0)
    p.fill(t.shade, many(Array.from({ length: flutes }, (_, i) => {
      const u = 0.94 - r() * 0.42
      return drop(k.edge(u) - w * (0.05 + (i / flutes) * 0.36 + r() * 0.05), -h * u, w * (0.028 + r() * 0.05), h * (0.18 + r() * 0.4))
    })), 0)
    p.fill(blend(t.shade, KEY, 0.45), many(Array.from({ length: 3 }, () => {
      const u = 0.84 - r() * 0.4
      return drop(k.edge(u) + w * (0.1 + r() * 0.22), -h * u, w * 0.03, h * (0.2 + r() * 0.3))
    })), 0)
  })
}

const FLAT = 0.34
const FOOT: [number, string][] = [[0, MIST + '00'], [0.55, MIST + '80'], [0.78, MIST + 'e6'], [0.86, MIST + 'e6'], [1, MIST + '00']]
/** The last breath of mist, where rock and water meet: on what stands there and on its reflection. */
const misty = (p: Print, rocks: readonly Rock[], h: number): void => {
  p.inside(many(rocks.map((k) => [...k.all, ...k.all.map(([x, y]): Pt => [x, -y * FLAT]).reverse()])),
    () => { p.wash(FOOT, rect(-1000, -h, 2000, h * 1.22, 0), undefined, undefined, 0) })
}

/** The same rocks on the water: squashed, half gone, and cut up by the light that lies on it. */
function onWater(p: Print, rocks: readonly Rock[], deep: number, r: Rng, t: Tone): void {
  const down = (s: Path): Pt[] => s.map(([x, y]) => [x + Math.sin(y * 0.16) * 2.2, -y * FLAT])
  const fade = (c: string): [number, string][] => [[0, c + '00'], [0.16, c + '70'], [0.45, c + 'c0'], [0.8, c + '80'], [1, c + '20']]
  for (const k of rocks) {
    const all = down(k.all)
    p.wash(fade(t.lit), all, [0, 0], [0, deep], 0)
    p.inside(all, () => { p.wash(fade(t.shade), down(dark(k)), [0, 0], [0, deep], 0) })
  }
  const [from, to] = [Math.min(...rocks.map((k) => k.x - k.w / 2)), Math.max(...rocks.map((k) => k.x + k.w / 2))]
  for (let i = 0; i < 46; i++) {
    const u = r() ** 0.8
    p.lens(from + r() * (to - from), 4 + u * deep, (12 + u * 46) * (0.5 + r()), 0.8 + u * 2.6, i % 4 ? seen('#ffdf97') : seen('#dcc27c'), 0.85)
  }
}

/** A companion: two or three buttresses with scrub on their heads. */
const tower = (w: number, h: number, parts: readonly (readonly [x: number, w: number, h: number, seed: number])[], haze: number,
  faces: readonly (readonly [x: number, top: number, w: number, h: number])[]): Cut => ({
  w: w + 24, h: h + 14, under: h * FLAT + 8,
  draw(p) {
    const [t, r] = [tone(haze), rng(w + h)]
    const rocks = parts.map((q) => rock(...q))
    onWater(p, rocks, h * FLAT, r, t)
    for (const k of rocks) {
      green(p, k, t, 4)
      scrub(p, crown(k), t)
    }
    for (const [x, top, wide, high] of faces) {
      face(p, x, top, wide, high, r, t)
      scrub(p, [[x - wide * 0.4, top + high * 0.12, 5, true], [x - wide * 0.06, top, 6, true], [x + wide * 0.36, top + high * 0.1, 5, true],
        [x + wide * 0.24, top + high * 0.9, 4.4, true]], t)
    }
    misty(p, rocks, 46)
  },
})

type Loaf = readonly [x: number, w: number, h: number, seed: number]
/** The two rows at the back. They stay low where the sun goes down. */
const TIER1: readonly Loaf[] = [[-880, 170, 120, 1], [-760, 120, 176, 2], [-690, 110, 120, 32], [-590, 170, 142, 3], [-470, 110, 176, 4], [-330, 170, 84, 5], [-190, 130, 196, 6],
  [-116, 100, 118, 36], [-20, 170, 52, 7], [110, 110, 66, 8], [190, 110, 156, 38], [270, 170, 126, 9], [400, 110, 166, 10], [560, 180, 110, 12], [700, 124, 184, 13],
  [770, 90, 120, 33], [860, 160, 130, 14]]
const TIER2: readonly Loaf[] = [[-850, 180, 206, 11], [-660, 130, 256, 12], [-590, 110, 160, 42], [-430, 190, 190, 13], [-260, 130, 132, 14], [-140, 110, 62, 15],
  [150, 130, 58, 45], [300, 170, 250, 16], [390, 120, 150, 46], [520, 150, 196, 17], [670, 190, 256, 18], [860, 150, 180, 19]]
const far = (row: readonly Loaf[], h: number, lit: string, shade: string): Cut => ({
  w: 1900, h, sharp: 0.5, under: h * FLAT,
  draw(p) {
    const rocks = row.map((q) => rock(...q))
    p.wash([[0, shade + '00'], [0.3, shade + 'aa'], [1, shade + '30']], many(rocks.map((k) => k.all.map(([x, y]): Pt => [x, -y * FLAT]))), [0, 0], [0, h * 0.31], 0)
    for (const k of rocks) pale(p, k, lit, shade)
    p.wash(FOOT, rect(-950, -72, 1900, 86, 0), undefined, undefined, 0)
  },
})
/** Thin cloud that has caught the sun from below. */
function bars(p: Print): void {
  const r = rng(12)
  for (let i = 0; i < 15; i++) {
    const [x, y, w] = [-680 + i * 97 + r() * 60, -100 + ((i * 37) % 90), 150 + r() * 260]
    p.lens(x, y, w, 5 + r() * 5, seen('#ffe6a6'), 0.75).lens(x + w * 0.08, y + 3.4, w * 0.7, 2.6, seen('#efb078'), 0.6)
  }
}

// Hang Múa ----------------------------------------------------------------------------------------

/** The highest of them has a long back that comes down to the right, step by step, to the saddle. That is where the dragon lies. */
const RIDGE: readonly Pt[] = curve([[43, -236], [45, -256], [42, -273], [35, -288], [25, -302], [12, -314], [-2, -323], [-18, -329], [-32, -331]], false, 4)
const summit = (k: Rock): Rock => {
  const right = [...k.right.filter(([, y]) => y > -232), ...RIDGE]
  return { ...k, right, all: [...k.left, ...right.slice().reverse()] }
}
/** From the back to the front. The third is the summit with the dragon, the first the lower one with the stone tower. */
const MUA = [
  rock(72, 88, 262, 22, 0.06), rock(-66, 74, 236, 8), summit(rock(-14, 124, 331, 63, 0.16)), rock(102, 58, 190, 3), rock(44, 82, 214, 12, 0.1), rock(-74, 72, 156, 21),
    rock(-2, 98, 124, 31, 0.2), rock(80, 78, 104, 9), rock(-104, 44, 74, 4),
] as const
/** The stair: first over the foothill in front, then behind its scrub, then up the face to the saddle. There you have to decide. */
const LOW: readonly Pt[] = [[-30, -9], [12, -30], [-27, -58], [-10, -74], [16, -90], [-8, -114]]
const HIGH: readonly Pt[] = [[-8, -114], [-34, -138], [-44, -152], [2, -184], [-12, -198], [-50, -214], [-2, -230], [-16, -240], [40, -254]]
const TO_DRAGON: readonly Pt[] = [[40, -254], [10, -267], [25, -280], [-6, -293], [3, -304], [-14, -318]]
const TO_TOWER: readonly Pt[] = [[40, -254], [55, -253], [65, -262]]

/** Somebody far away: legs, a coat, a head, perhaps a hat. `t` is how tall. */
function soul(p: Print, x: number, y: number, t: number, coat: string, hat?: string): void {
  p.fill(KEY, [[x - t * 0.1, y], [x - t * 0.12, y - t * 0.42], [x + t * 0.12, y - t * 0.42], [x + t * 0.11, y]], 0)
  p.fill(coat, curve([[x - t * 0.18, y - t * 0.26], [x - t * 0.15, y - t * 0.66], [x, y - t * 0.78], [x + t * 0.15, y - t * 0.66], [x + t * 0.18, y - t * 0.24]], true, 3), 0)
  p.fill(C.skin, oval(x, y - t * 0.87, t * 0.12), 0)
  if (hat) p.fill(hat, [[x - t * 0.27, y - t * 0.86], [x, y - t * 1.1], [x + t * 0.27, y - t * 0.86]], 0)
}

/** Five hundred white steps, narrower toward the top, each run on a dark ledge of its own. */
function stair(p: Print, line: readonly Pt[], w0: number, w1: number): void {
  const wide = (i: number): number => w0 + ((w1 - w0) * i) / (line.length - 1)
  const runs = line.slice(1).map((b, i) => {
    const a = line[i]!
    const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.4]
    return { path: curve([a, mid, b], false, 6), a: wide(i), b: wide(i + 1) }
  })
  const strip = (q: (typeof runs)[number], up: number, down: number): Pt[] => {
    const at = (i: number): number => q.a + ((q.b - q.a) * i) / (q.path.length - 1)
    return [...q.path.map(([x, y], i): Pt => [x, y - at(i) * up]), ...q.path.map(([x, y], i): Pt => [x, y + at(i) * down]).reverse()]
  }
  p.fill(tone().scrub, many(runs.map((q) => strip(q, 0.2, 1.25))), 0)
  for (const q of runs) {
    p.fill(seen('#fff3cf'), strip(q, 0.55, 0.5), 0)
    p.fill(seen('#c3ab72'), many(q.path.slice(1).flatMap(([x, y], i): Pt[][] => {
      const [u, v] = q.path[i]!
      return [0.25, 0.75].map((k) => rect(u + (x - u) * k - 0.4, v + (y - v) * k - q.a * 0.2, 0.8, q.a * 0.62, 0))
    })), 0)
  }
  p.fill(seen('#fff3cf'), many(line.map(([x, y], i) => oval(x, y, wide(i) * 0.8, wide(i) * 0.6))), 0)
}

/** A stone tower of five floors, thin as a pencil. */
function pencil(p: Print, x: number, y: number): void {
  let top = y
  for (let i = 0; i < 5; i++) {
    const [w, h] = [11.5 - i * 1.6, 7 - i * 0.5]
    p.fill(seen('#f6e8bd'), [[x - w / 2, top], [x - w / 2 + 0.5, top - h], [x + w / 2 - 0.5, top - h], [x + w / 2, top]], 0)
    p.fill(seen('#a39a74'), [[x + w * 0.12, top], [x + w * 0.1, top - h], [x + w / 2 - 0.5, top - h], [x + w / 2, top]], 0)
    p.fill(KEY, rect(x - w * 0.2, top - h * 0.72, w * 0.24, h * 0.56, 0.8), 0)
    p.fill(seen('#7b6246'), [[x - w / 2 - 2.6, top - h - 0.6], [x - w / 2 + 0.6, top - h - 2.4], [x + w / 2 - 0.6, top - h - 2.4], [x + w / 2 + 2.6, top - h - 0.6],
      [x + w / 2, top - h + 0.8], [x - w / 2, top - h + 0.8]], 0)
    top -= h + 1.4
  }
  p.fill(seen('#7b6246'), [[x - 2.4, top + 0.4], [x, top - 9], [x + 2.4, top + 0.4]], 0)
}

/** A lock of a dragon's hair, or a flame. They are cut with the same knife: thick at the root, one bend, a sharp point. */
const lock = (x: number, y: number, a: number, long: number, wide: number, bend: number): Pt[] => {
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const put = (q: Path): Pt[] => q.map(([u, v]): Pt => [x + u * cos - v * sin, y + u * sin + v * cos])
  return put([...curve([[0, -wide / 2], [long * 0.34, -wide * 0.62 + bend * 0.2], [long * 0.7, -wide * 0.14 + bend * 0.1], [long, -bend]], false, 4),
    ...curve([[long, -bend], [long * 0.62, wide * 0.34 + bend * 0.3], [long * 0.26, wide * 0.62], [0, wide / 2]], false, 4)])
}
/** The dragon along the summit, a hundred metres of stone. It looks to the left, out over the river. Everybody has a photograph of themselves with it. */
function dragon(p: Print): void {
  const [stone, mid, low, line, flame, ember] = [seen('#fff0ca'), seen('#dcbd80'), seen('#a98a55'), seen('#4a4630'), seen('#d09448'), seen('#9a5f35')]
  const spine = curve([[55, -267], [50, -261], [44, -267], [44, -288], [38, -298], [31, -294], [28, -300], [26, -318], [17, -328], [8, -320], [3, -322], [0, -338], [-10, -347], [-21, -338], [-28, -328],
    [-39, -329], [-48, -340], [-52, -354]], false, 6)
  const n = spine.length - 1
  const thick = (i: number): number => 0.7 + 3.5 * Math.min(1, (i / n) * 1.8) + 5 * Math.max(0, i / n - 0.8)
  const side = (from: number, path = spine): Pt[] => path.map(([x, y], i): Pt => {
    const [[a, b], [c, d]] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!]
    const long = Math.hypot(c - a, d - b) || 1
    return [x - ((d - b) / long) * thick(i) * from, y + ((c - a) / long) * thick(i) * from]
  })
  const [back, belly] = [side(1), side(-1)]
  const body = [...back, ...belly.slice().reverse()]
  // A foot on the edge, with four claws in the rock, and one behind that pushes.
  const paw = (way: Path, toes: readonly number[]): void => {
    const [x, y] = way.at(-1)!
    p.line(curve(way), 6.6, line).lines(toes.map((q): Path => [[x, y], [x + Math.cos(q) * 5.4, y + Math.sin(q) * 5.4]]), 3.4, line)
    p.line(curve(way), 4, stone).lines(toes.map((q): Path => [[x, y], [x + Math.cos(q) * 5, y + Math.sin(q) * 5]]), 1.6, stone)
  }
  // Fins like flames all along its back, then the body, dark underneath, with a few rows of scales.
  const fins: Pt[][] = []
  for (let i = 8; i < n - 6; i += 4) {
    const [[a, b], [x, y]] = [side(0.7)[i - 2]!, side(0.7)[i]!]
    fins.push(lock(x, y, Math.atan2(b - y, a - x) - 0.75, 4.5 + thick(i) * 1.3, 4.4, 0.8))
  }
  p.fill(line, many(fins.map((q) => q.map(([x, y]): Pt => [x + 0.7, y + 0.7]))), 0).fill(flame, many(fins), 0)
  p.fill(line, many([lock(54, -266, -1.5, 13, 6, 2), lock(54, -266, -0.8, 11.4, 6, -2)]), 0).fill(flame, many([lock(54, -266, -1.5, 11.6, 4.6, 2), lock(54, -266, -0.8, 10, 4.6, -2)]), 0)
  p.line(body, 1.7, line, true).fill(stone, body, 0)
  p.fill(mid, [...belly, ...side(-0.15).reverse()], 0)
  p.fill(low, [...belly, ...side(-0.6).reverse()], 0)
  const scales: Path[] = []
  for (let i = 22; i < n - 2; i += 2) for (const from of [0.55, 0.1]) {
    const [[a, b], [x, y]] = [side(from)[i - 1]!, side(from)[i]!]
    const q = Math.atan2(b - y, a - x)
    scales.push([[x + Math.cos(q - 1.3) * 1.4, y + Math.sin(q - 1.3) * 1.4], [x - Math.cos(q) * 0.9, y - Math.sin(q) * 0.9], [x + Math.cos(q + 1.3) * 1.4, y + Math.sin(q + 1.3) * 1.4]])
  }
  p.lines(scales, 0.6, seen('#cfae72'))
  paw([[-36, -330], [-46, -332], [-50, -323]], [1.1, 1.8, 2.4, 3])
  paw([[28, -306], [20, -305], [17, -297]], [1.1, 1.8, 2.4, 3])
  // The head, twice as large here as it will be.
  p.at(-53, -357, () => {
    const mane = (reach: number, colour: string): void => { p.fill(colour, many([
      lock(8, -20, -0.62, 34 * reach, 11, 6), lock(13, -14, -0.24, 40 * reach, 12, 6), lock(14, -6, 0.12, 40 * reach, 12, 5), lock(12, 2, 0.5, 34 * reach, 11, 4), lock(8, 8, 0.95, 26 * reach, 10, 3),
    ]), 0) }
    const horns = [curve([[-6, -22], [8, -36], [24, -42], [38, -40]]), curve([[16, -39], [22, -48], [30, -52]])]
    p.lines(horns, 5.8, line).lines(horns, 3, stone)
    mane(1.06, line)
    mane(1, ember)
    mane(0.72, flame)
    // The lower jaw with its beard, the mouth, the tongue.
    p.fill(line, many([lock(-20, 10, 1.75, 17, 8, -4), lock(-10, 12, 1.45, 20, 9, -4), lock(1, 11, 1.2, 18, 9, -4)]), 0)
      .fill(flame, many([lock(-20, 9, 1.75, 14, 6, -4), lock(-10, 11, 1.45, 17, 7, -4), lock(1, 10, 1.2, 15, 7, -4)]), 0)
    p.fill(seen('#8d3a2a'), [[-34, -10], [-34, 4], [-10, 6], [2, 0], [-4, -10]], 0)
    p.fill(seen('#e0573a'), curve([[-4, 1], [-16, 0], [-26, -3], [-37, 1], [-28, 3], [-16, 5], [-4, 6]], true, 4), 0)
    p.shape(stone, curve([[-3, 1], [-12, 6], [-24, 6], [-33, 2], [-35, 6], [-30, 12], [-16, 15], [0, 13], [10, 8], [8, 0]], true, 4), 2.4, line)
    // Its brows are on fire. Then the skull, the long nose and its curled tip.
    const brows = [lock(-11, -20, -1.35, 17, 9, 4), lock(-3, -22, -1.0, 20, 10, 5)]
    p.lines(brows, 2.4, line).fill(flame, many(brows), 0)
    p.shape(stone, curve([[12, 8], [18, -6], [14, -20], [4, -28], [-6, -27], [-12, -21], [-22, -21], [-29, -27], [-37, -27], [-42, -20], [-40, -13], [-34, -11], [-24, -9], [-13, -8], [-4, -3], [2, 5]], true, 4), 2.4, line)
    p.fill(mid, curve([[12, 7], [16, -6], [12, -18], [8, -10], [2, -7], [-8, -9], [-3, -3], [3, 5]], true, 4), 0)
    p.fill(C.white, many([[[-34, -11], [-31.4, -4.6], [-29, -10.6]], [[-22, -9], [-19.6, -4], [-17.4, -8.6]], [[-28, 5], [-26, -0.6], [-23.4, 6]]]), 0)
    p.line(curve([[-41, -20], [-36, -23], [-33, -19], [-36, -17]]), 1.8, line)
    // It is wide awake, and has seen your goat.
    p.fill(line, oval(-7, -18, 5.8, 5.4), 0).fill(C.white, oval(-7.4, -17.8, 4.2, 3.9), 0).dot(-8.8, -17.4, 2.3, C.black)
    p.line(curve([[-38, -15], [-48, -10], [-52, 0], [-47, 8], [-52, 16]]), 1.9, line)
  }, 0, 0.5)
}

/** Four hundred and eighty-six steps: most people stop at least once, and say it is for the view. */
function climbers(p: Print): void {
  const [red, blue, sun, green2, pink] = [seen('#d8402c'), seen('#3a6f9c'), seen('#f0b23a'), seen('#4f8f6a'), seen('#e8788a')]
  soul(p, 4, -35, 10, red, seen('#e8cf92'))
  soul(p, -12, -46, 9.4, blue)
  soul(p, -36, -141, 9, sun)
  soul(p, -29, -143, 9, pink, seen('#e8cf92'))
  soul(p, -4, -181, 9, blue)
  soul(p, -28, -219.4, 8.6, green2)
  soul(p, 24, -260, 8, sun)
  soul(p, 59, -256.4, 7.8, red, seen('#e8cf92'))
  // This one sits. This one has gone over to hands and knees.
  p.fill(red, curve([[-20, -73], [-23, -78], [-20, -82], [-16, -79], [-16, -74]], true, 3), 0).fill(KEY, rect(-17, -75.4, 6, 2.4, 1), 0).fill(C.skin, oval(-19.4, -84, 1.7), 0)
  p.at(16, 4.4, () => { p.fill(blue, curve([[-8, -250], [-9, -254], [-2, -256.6], [0, -253], [-1, -250.6], [-3, -252.6], [-6, -251.6]], true, 3), 0).fill(C.skin, oval(1.6, -256.6, 1.6), 0) })
  // And one has arrived, stands under the dragon as in a doorway, and holds up a telephone.
  soul(p, -12, -321, 9, pink)
  p.line([[-11, -327], [-7, -332]], 1.3, C.skin).fill(KEY, rect(-8, -335, 1.6, 3.4, 0.4), 0)
}

function mua(p: Print): void {
  const [t, back, r] = [tone(), tone(0.1), rng(4)]
  onWater(p, MUA, 334 * FLAT, rng(7), t)
  const [second, left, main, far, right, knee, hill, foot, toe] = MUA
  for (const k of [second!, left!]) {
    green(p, k, back, 4)
    scrub(p, crown(k), back)
  }
  face(p, 46, -262, 24, 84, r, back)
  green(p, main!, t, 6)
  scrub(p, crown(main!), t)
  face(p, -54, -302, 32, 82, r, t)
  face(p, 14, -232, 20, 56, r, t, true)
  stair(p, HIGH, 5.4, 3.6)
  stair(p, TO_DRAGON, 3.4, 2.8)
  stair(p, TO_TOWER, 3.4, 3)
  for (const k of [far!, right!, knee!]) {
    green(p, k, t, 4)
    scrub(p, crown(k), t)
  }
  face(p, 26, -190, 30, 92, r, t)
  face(p, -92, -134, 27, 70, r, t)
  green(p, hill!, t, 3)
  stair(p, LOW, 8, 5.6)
  scrub(p, crown(hill!), t)
  for (const k of [foot!, toe!]) {
    green(p, k, t, 3)
    scrub(p, crown(k), t)
  }
  face(p, 63, -84, 26, 54, r, t)
  scrub(p, [
    [-66, -298, 6, true], [-50, -305, 6, true], [-39, -296, 5, true], [-60, -226, 5, true], [-44, -236, 4, true], [-58, -190, 6, true], [-26, -160, 7, true], [16, -150, 6, true],
      [14, -186, 6, true], [27, -194, 6, true], [40, -186, 5, true],
    [18, -108, 5, true], [36, -264, 5, true], [50, -266, 6, true], [-104, -128, 5, true], [-92, -138, 6, true], [-80, -128, 5, true], [-84, -64, 6, true], [22, -46, 6, true],
      [-14, -20, 5, true], [54, -84, 5, true], [68, -88, 5, true], [60, -28, 6, true],
    [-24, -254, 5, true], [-16, -206, 5, true], [70, -190, 5], [84, -230, 6], [64, -132, 6],
  ], t)
  pencil(p, 71, -260)
  dragon(p)
  // It lies in the green as in a bed: its back comes up out of it three times.
  scrub(p, [[-30, -321, 6.4, true], [-22, -318, 5, true], [-49, -313, 5.4, true], [-41, -309, 5, true], [10, -314, 5, true], [31, -286, 5.4, true]], t)
  climbers(p)
  // How she got it up here is anybody's guess.
  p.at(17, -328.4, () => { hooded(p) }, 0.06, 0.14)
  misty(p, MUA, 54)
}

// Who lives here ----------------------------------------------------------------------------------

/** A limb with its black edge: arms, legs, the neck of an egret. */
const limb = (p: Print, line: Path, w: number, colour: string): void => { p.line(line, w + 3.6, C.black).line(line, w, colour) }

/** Two dots, a line and red cheeks. `look` from -1 to 1 is where it looks, `mouth` what it makes of it. */
function face2(p: Print, x: number, y: number, look: number, mouth: 'smile' | 'flat' | 'oh' = 'smile', s = 1): void {
  const m = x + look * 5.2 * s
  p.shape(C.skin, oval(x, y, 12.6 * s, 13.8 * s), 2.1)
  p.fill(C.pink, oval(m - 6.4 * s, y + 4.6 * s, 2.9 * s, 2.2 * s), 0).fill(C.pink, oval(m + 6.4 * s, y + 4.6 * s, 2.9 * s, 2.2 * s), 0)
  p.dot(m - 4.4 * s, y - 0.6 * s, 1.55 * s).dot(m + 4.4 * s, y - 0.6 * s, 1.55 * s)
  if (mouth === 'smile') p.line(curve([[m - 4 * s, y + 6.4 * s], [m, y + 8.6 * s], [m + 4 * s, y + 6.4 * s]], false, 4), 1.5)
  else if (mouth === 'flat') p.line([[m - 3.2 * s, y + 7.4 * s], [m + 3.6 * s, y + 7 * s]], 1.5)
  else p.fill(C.black, oval(m, y + 7.6 * s, 2.2 * s, 2.7 * s), 0)
}
const nonLa = (p: Print, x: number, y: number, w: number, tilt = 0): void => {
  p.at(x, y, () => {
    p.shape('#e8cf92', [[-w / 2, 0], [0, -w * 0.4], [w / 2, 0], [w * 0.2, w * 0.05], [-w * 0.2, w * 0.05]], 2)
    p.fill('#c9a45e', [[w * 0.06, -w * 0.34], [w * 0.46, -0.6], [w * 0.14, w * 0.03]], 0)
    p.lines([[[-w * 0.33, -w * 0.12], [w * 0.33, -w * 0.12]], [[-w * 0.18, -w * 0.24], [w * 0.18, -w * 0.24]]], 0.9)
  }, tilt)
}

/** Goats of the mountain, white, on ledges where nobody else could stand. */
function goat(p: Print, pose: 'graze' | 'stand' | 'stare', { helmet = false, coat = '#fff7e4', dim = '#d8c79c' } = {}): void {
  const c = seen(coat)
  p.fill(KEY, many([rod([-11, -9], [-12, 0], 2), rod([8, -9], [9, 0], 2)]), 0)
  p.fill(seen(dim), many([rod([-8, -10], [-8, 0], 2.4), rod([11, -10], [12, 0], 2.4)]), 0)
  p.fill(c, curve([[-14, -18], [-15, -12], [-10, -8.4], [0, -7.6], [9, -8.4], [14, -13], [13, -20], [4, -21.4], [-8, -21]], true, 4), 0)
  p.fill(seen(dim), curve([[-14, -12], [-6, -10.4], [4, -10], [13, -12.6], [9, -8.2], [0, -7.4], [-10, -8]], true, 4), 0)
  p.fill(c, curve([[-14, -19], [-18, -24], [-16, -25], [-12, -21]], true, 3), 0)
  if (pose === 'graze') {
    p.fill(c, curve([[9, -20], [17, -15], [23, -6], [21, -2], [16, -3], [13, -9], [8, -13]], true, 4), 0)
    p.fill(KEY, many([curve([[15, -13], [11, -20], [8, -22], [10, -17], [13, -11]], true, 3), oval(19, -6.6, 0.9)]), 0)
    return
  }
  p.fill(c, curve([[7, -18], [11, -27], [17, -30], [19, -24], [14, -14]], true, 4), 0)
  if (pose === 'stand') {
    p.fill(c, curve([[11, -33], [18, -34], [26, -28], [25.6, -25.6], [18, -25], [12, -27]], true, 4), 0)
    p.fill(KEY, many([curve([[13, -32], [9, -40], [3, -42], [7, -37], [10, -31]], true, 3), oval(18.4, -30, 1), [[20, -25], [21.6, -20.4], [23.4, -25.4]]]), 0)
    p.fill(seen(dim), curve([[13, -31], [6, -29], [7, -27.4], [13, -28.6]], true, 3), 0)
  } else {
    // Front on: two horns, two ears, two eyes, and no hurry at all.
    p.fill(KEY, many([curve([[13.4, -34], [9, -42], [5, -44], [9.4, -36], [11, -32]], true, 3), curve([[18.6, -34], [23, -42], [27, -44], [22.6, -36], [21, -32]], true, 3)]), 0)
    p.fill(c, many([curve([[11.4, -32], [3.6, -31.4], [4.6, -28.4], [11.4, -28.6]], true, 3), curve([[20.6, -32], [28.4, -31.4], [27.4, -28.4], [20.6, -28.6]], true, 3)]), 0)
    p.fill(c, curve([[10.6, -33], [16, -35.4], [21.4, -33], [20.4, -26], [18, -21.4], [14, -21.4], [11.6, -26]], true, 4), 0)
    p.fill(KEY, many([oval(13.4, -29.6, 1.15), oval(18.6, -29.6, 1.15), oval(16, -23, 1.5, 0.8)]), 0)
    p.fill(seen(dim), [[14.4, -21.4], [16, -16], [17.6, -21.4]], 0)
  }
  if (helmet) {
    const [x, y] = pose === 'stare' ? [16, -33] : [15.6, -33]
    p.fill(seen('#f0b23a'), curve([[x - 7.4, y + 1], [x - 6.6, y - 5], [x, y - 8.4], [x + 6.6, y - 5], [x + 7.4, y + 1]], true, 4), 0)
    p.fill(seen(C.red), rect(x - 7.8, y - 0.6, 15.6, 2, 0.6), 0)
  }
}

/** A V of birds on their way to bed. `up` is where their wings are. */
const birds = (many2: number, step: number, colour: string, big: number): Cut['draw'][] => [1, -0.55].map((up) => (p) => {
  p.fill(colour, many(Array.from({ length: many2 }, (_, i): Pt[] => {
    const k = i - (many2 - 1) * 0.36
    const [x, y, s] = [-Math.abs(k) * step * (0.9 + speck(i) * 0.3) + many2 * step * 0.26, -24 + k * step * 0.46 + speck(i + 9) * 4, big * (0.85 + speck(i + 3) * 0.3)]
    const u = up * (i % 3 === 1 ? 0.5 : 1)
    return [[x - s, y - s * 0.5 * u], [x - s * 0.45, y - s * 0.4 * u], [x, y - s * 0.06], [x + s * 0.45, y - s * 0.4 * u], [x + s, y - s * 0.46 * u],
      [x + s * 0.42, y - s * 0.1 * u], [x + s * 0.12, y + s * 0.26], [x - s * 0.4, y - s * 0.1 * u]]
  })), 0)
})

/** An egret, as thin as the evening. */
function egret(p: Print, fishing: boolean): void {
  p.line([[-1, -18], [-2, 2]], 1.3, KEY).line([[3, -18], [4, 2]], 1.3, KEY)
  p.fill(seen('#fffaf0'), curve([[-17, -17], [-6, -27], [5, -29], [10, -24], [5, -17], [-6, -15]], true, 4), 0)
  p.fill(seen('#d9d3b8'), curve([[-17, -17], [-7, -20], [4, -20], [5, -17], [-6, -15]], true, 4), 0)
  const neck: Pt[] = fishing ? curve([[7, -26], [15, -26], [18, -15], [19, -7]]) : curve([[7, -26], [12, -34], [7, -41], [10, -48], [14, -49]])
  p.line(neck, 3.2, seen('#fffaf0'))
  const [x, y] = neck.at(-1)!
  if (fishing) p.fill(seen('#e0a02e'), [[x - 1.4, y], [x + 0.6, y + 9], [x + 1.6, y]], 0)
  else p.fill(seen('#e0a02e'), [[x, y - 1.4], [x + 10, y + 1], [x, y + 1.4]], 0).dot(x - 0.6, y - 0.3, 0.8, KEY)
}

// The boats ---------------------------------------------------------------------------------------

/** A duck that sits on the water. */
const swimmer = (p: Print, x: number, y: number, s: number, coat: string, wing = '#d9cba6'): void => {
  p.at(x, y, () => {
    p.shape(coat, curve([[-17, -10], [-11, -5], [6, -7], [9, -18], [14, -23], [20, -21], [20, -15], [16, -8], [15, -1], [6, 1], [-9, 1], [-14, -3]], true, 4), 1.9)
    p.fill(wing, curve([[-10, -4], [-2, -7], [7, -4], [0, -1]], true, 3), 0)
    p.shape(C.yellow, curve([[19, -19], [27, -16.6], [19, -15]], true, 3), 1.2).dot(15.6, -18.4, 1.3)
  }, 0, s)
}

/**
 * The women of Tam Cốc row with their feet: they lean back and push the oars with their soles, and have both hands free for other things.
 * `step` is the foot that pushes.
 */
type Hands = 'sew' | 'wave' | 'wave2' | 'read' | 'peek'
function rower(p: Print, step: 0 | 1, hands: Hands, shirt: string, freight: (p: Print) => void): void {
  // Its reflection, in one dark lens.
  p.lens(0, 4, 420, 7, '#1d3f3c', 0.5).lens(-90, 9, 200, 4, '#1d3f3c', 0.35)
  p.shape(C.green, curve([[-204, -31], [-150, -26], [-40, -23], [80, -23], [160, -29], [210, -43], [170, -10], [-170, -8]], true, 4), 1.8)
  p.fill('#48704a', [[-160, -12], [-150, -21], [-40, -18], [90, -18], [170, -22], [150, -8]], 0)
  freight(p)
  // The oar on the far side.
  const [near, far]: [Pt, Pt] = step ? [[-70, -40], [-47, -34]] : [[-47, -36], [-68, -42]]
  const oar = ([x, y]: Pt, [a, b]: Pt, colour: string): void => {
    const long = Math.hypot(a - x, b - y)
    const at = (d: number, off = 0): Pt => [x + ((a - x) * d) / long - ((b - y) * off) / long, y + ((b - y) * d) / long + ((a - x) * off) / long]
    p.inside(rect(-220, -110, 440, 113, 0), () => {
      p.line([at(-9), at(long + 52)], 5).line([at(-9), at(long + 52)], 2.6, colour)
      p.shape(colour, [at(long + 40, -2), at(long + 50, -6), at(long + 84, -6), at(long + 84, 6), at(long + 50, 6), at(long + 40, 2)], 1.8)
    })
  }
  oar(far, [-24, -27], '#b98a4e')
  // A low bamboo chair, a cushion.
  p.line([[-128, -14], [-152, -50]], 5).line([[-128, -14], [-152, -50]], 2.4, C.ochre)
  p.shape(C.brick, rect(-140, -20, 34, 8, 3), 1.8)
  const trousers = '#3b3a44'
  const leg = ([x, y]: Pt, knee: Pt): void => {
    limb(p, curve([[-116, -26], knee, [x - 2, y + 1]], false, 5), 9.4, trousers)
    p.shape(C.skin, curve([[x - 5, y + 4], [x - 3, y - 7], [x + 3, y - 9], [x + 4, y - 3], [x + 2, y + 5]], true, 4), 1.7)
  }
  leg(far, step ? [-86, -46] : [-94, -57])
  // She leans back; she has a long way to go and all the time in the world.
  p.shape(shirt, curve([[-130, -18], [-146, -36], [-150, -56], [-140, -65], [-126, -63], [-114, -44], [-104, -24], [-112, -15]], true, 5), 2.3)
  p.line(curve([[-133, -62], [-124, -42], [-113, -20]]), 1.3)
  leg(near, step ? [-94, -54] : [-84, -44])
  p.shape(C.skin, rect(-139, -69, 9, 9, 3), 1.5)
  face2(p, -132, -76, hands === 'wave' || hands === 'wave2' || hands === 'peek' ? 0.1 : 0.7, hands === 'peek' ? 'oh' : 'smile', 0.8)
  p.fill('#7a4a7d', curve([[-145, -70], [-141, -64], [-130, -63], [-121, -68], [-124, -61], [-133, -58], [-143, -61]], true, 4), 0)
  nonLa(p, -133, -80, 45, -0.1)
  const arm = (from: Pt, elbow: Pt, hand: Pt): void => {
    limb(p, curve([from, elbow, hand], false, 4), 6.4, shirt)
    p.shape(C.skin, oval(hand[0], hand[1], 4), 1.5)
  }
  if (hands === 'sew') {
    // Embroidery: Văn Lâm has done it for seven hundred years, and why stop while rowing.
    arm([-142, -57], [-126, -36], [-107, -42])
    p.shape(C.white, curve([[-112, -56], [-90, -54], [-86, -40], [-92, -30], [-110, -34]], true, 4), 1.7)
    p.blossom(-99, -44, 4.6, C.red).line([[-96, -46], [-104, -60], [-112, -64]], 0.8, C.red)
    arm([-128, -58], [-116, -50], [-112, -62])
  } else if (hands === 'wave' || hands === 'wave2') {
    const w = hands === 'wave' ? 0 : 1
    arm([-145, -57], [-162, -66 - w * 3], [-168 + w * 8, -86])
    arm([-126, -57], [-108, -62 - w * 2], [-100 - w * 9, -84 - w * 2])
  } else {
    const [dx, dy] = hands === 'read' ? [0, 0] : [6, 26]
    arm([-128, -56], [-116, -42], [-104 + dx, -46 + dy * 0.4])
    p.shape(C.white, [[-124 + dx, -84 + dy], [-104 + dx, -87 + dy], [-82 + dx, -82 + dy], [-80 + dx, -45 + dy * 0.86], [-102 + dx, -48 + dy * 0.86],
      [-120 + dx, -46 + dy * 0.86]], 1.9)
    p.line([[-104 + dx, -86 + dy], [-102 + dx, -48 + dy * 0.86]], 1).text('BÁO', -114 + dx, -76 + dy, 7.4, C.red).text('XUÂN', -92 + dx, -76 + dy, 7, C.red)
    p.lines([0, 1, 2, 3].flatMap((i): Pt[][] => [[[-119 + dx, -68 + i * 5 + dy], [-108 + dx, -69 + i * 5 + dy]],
      [[-98 + dx, -69 + i * 5 + dy], [-86 + dx, -67 + i * 5 + dy]]]), 0.9)
    p.shape(C.skin, oval(-80 + dx, -56 + dy * 0.9, 3.8), 1.4)
  }
  // The near side of the boat, and the oar that goes over it.
  p.shape('#7a4c2c', curve([[-206, -32], [-150, -21], [-40, -16], [80, -16], [160, -23], [214, -45], [204, -28], [160, -4], [80, 4], [-80, 4],
    [-160, 0], [-198, -16]], true, 5), 2.4)
  p.fill('#5b3620', curve([[-190, -14], [-80, -4], [80, -4], [190, -20], [160, -3], [80, 3], [-80, 3], [-160, -1]], true, 4), 0)
  p.lines([curve([[-196, -24], [-150, -13], [-40, -9], [80, -9], [160, -15], [204, -34]])], 1.2)
  oar(near, [-22, -22], '#d3a565')
  p.shape(C.brown, rect(-26, -31, 5, 14, 1.4), 1.6)
  p.lens(26 - step * 8, 3.4, 40, 2.4, '#fff0c6', 1).lens(20, 8, 74, 2, '#fff0c6', 0.7)
}
/** The only passenger is a kumquat tree, and rules are rules. */
const kumquat = (p: Print): void => {
  p.shape(C.white, [[74, -34], [116, -34], [111, -10], [79, -10]], 2).line(curve([[78, -22], [86, -26], [94, -20], [102, -26], [112, -22]]), 2, C.blue)
  p.shape(C.leaf, curve(Array.from({ length: 13 }, (_, i): Pt => [95 + Math.cos(i * 0.483) * (25 + (i % 2) * 3), -72 + Math.sin(i * 0.483) * (22 + (i % 2) * 2.6)]), true, 4), 2.2)
  for (let i = 0; i < 17; i++) {
    const [a, d] = [i * 2.4, 5 + 15 * Math.sqrt((i + 0.5) / 17)]
    const [x, y] = [95 + Math.cos(a) * d, -75 + Math.sin(a) * d * 0.84]
    p.dot(x, y, 3.2).dot(x - 0.4, y - 0.5, 2.4, C.yellow)
  }
  p.shape('#f07a2a', curve([[72, -52], [82, -56], [88, -46], [102, -46], [108, -56], [118, -52], [119, -20], [71, -20]], true, 4), 2.1)
  p.line([[95, -46], [95, -20]], 1.7).line([[73, -34], [117, -34]], 5).line([[73, -34], [117, -34]], 3, C.white).shape(C.dark, rect(90, -38, 10, 8, 1.4), 1.3)
}
const mats = (p: Print): void => {
  p.shape(C.ochre, rect(60, -34, 62, 16, 7), 2).lines([[[74, -33], [74, -19]], [[90, -33], [90, -19]], [[106, -33], [106, -19]]], 1.1)
  p.shape(C.white, rect(20, -30, 26, 12, 3), 1.7)
}

/** Seen from the road: two people and a tree in blossom go home over the water. */
function peachBoat(p: Print, step: 0 | 1): void {
  p.lens(0, 2, 150, 4, KEY, 0.4)
  const pink = seen('#e87f84')
  p.wash([[0, pink + '55'], [1, pink + '00']], oval(24, 16, 22, 16), [0, 2], [0, 32], 0)
  const wood: Pt[][] = [curve([[20, -7], [22, -26], [18, -44], [10, -66]]), curve([[21, -26], [30, -42], [31, -68]]), curve([[20, -32], [38, -44], [46, -58]]),
    curve([[19, -40], [2, -48], [-8, -60]]), curve([[27, -38], [40, -36], [50, -42]])]
  for (const [i, twig] of wood.entries()) p.line(twig, i ? 1.6 : 2.8, KEY)
  const buds = wood.flatMap((twig, k) => twig.filter((_, i) => i > (k ? 3 : 7)).flatMap(([x, y], i): [number, number, number][] =>
    [0, 1].map((q) => [x + (speck(i * 7 + k * 31 + q) - 0.5) * 13, y + (speck(i * 5 + k * 17 + q + 50) - 0.5) * 12, 1.7 + speck(i + k * 9 + q * 3) * 1.6])))
  p.fill(pink, many(buds.map(([x, y, r]) => oval(x, y, r * 1.25))), 0)
  p.fill(seen('#f9c2bd'), many(buds.filter((_, i) => i % 2).map(([x, y, r]) => oval(x - 0.6, y - 0.8, r * 0.8))), 0)
  // She rows, he holds the tree.
  p.fill(seen('#355f80'), curve([[2, -8], [0, -24], [6, -28], [12, -24], [12, -8]], true, 3), 0).line([[8, -23], [20, -26]], 2.4, seen('#355f80'))
  p.fill(C.skin, oval(6, -33, 4), 0).fill(KEY, curve([[1.6, -34], [3, -38.6], [9, -38.6], [10.4, -34]], true, 3), 0)
  p.line(curve([[-44, -8], [-32 - step * 3, -16 - step * 2], [-20 + step * 4, -11]]), 3.2, KEY)
  p.fill(seen(C.red), curve([[-52, -6], [-58, -16], [-55, -23], [-48, -22], [-42, -8]], true, 3), 0).fill(C.skin, oval(-52, -27, 3.8), 0)
  p.fill(seen('#e8cf92'), [[-62, -28], [-53, -36], [-43, -29]], 0)
  p.line([[-22 + step * 4, -13], [2 - step * 8, 2]], 1.6, seen('#c79a5a'))
  p.fill(seen('#6b4329'), curve([[-78, -13], [-40, -7], [30, -7], [66, -10], [84, -18], [70, -1], [40, 2], [-50, 2], [-70, -3]], true, 4), 0)
  p.lens(-6, 6, 60, 1.6, seen('#fff0c6'), 0.8).lens(40, 9, 44, 1.3, seen('#fff0c6'), 0.7)
}

// Water, mud, seedlings ---------------------------------------------------------------------------

/** Where fields have been planted: the metre you pass them at, and how far they reach to both sides of it, in metres of the picture. */
const PLANTED: readonly (readonly [at: number, half: number])[] = [[3, 3.4], [17.5, 2.6], [46, 4.2]]
/** Low banks of mud, seedlings so pale that you have to look twice, and the strip of grass and trodden earth that the road and the stalls stand on. */
function fields(f: Field): void {
  const { g } = f
  const flat = (colour: string, trace: () => void): void => {
    g.fillStyle = colour
    g.beginPath()
    trace()
    g.fill()
  }
  for (const [at, half] of PLANTED) {
    const X = (u: number, d: number): number => f.x(at + u / d, d)
    if (X(half + 1, 0.3) < 0 || X(-half - 1, 0.3) > f.w) continue
    // The dyke round it: the far side, the near side, and the two that lead there.
    flat(seen('#b79c5e'), () => {
      const line = (d: number, thick: number, from: number, to: number): void => {
        for (let i = 0; i <= 30; i++) g[i ? 'lineTo' : 'moveTo'](X(from + ((to - from) * i) / 30, d), f.y(d) - thick * f.m(d) * (0.7 + speck(i + at) * 0.5))
        g.lineTo(X(to, d), f.y(d) + 1)
        g.lineTo(X(from, d), f.y(d) + 1)
        g.closePath()
      }
      line(0.27, 0.05, -half * 0.86, half * 0.86)
      line(0.52, 0.045, -half, half)
      line(0.78, 0.045, -half * 1.1, half * 1.1)
      for (const k of [-1, 0.08, 1]) {
        g.moveTo(X(k * half * 0.86, 0.27) - 2, f.y(0.27))
        g.lineTo(X(k * half * 0.86, 0.27) + 2, f.y(0.27))
        g.lineTo(X(k * half * 1.1, 0.78) + 5, f.y(0.78))
        g.lineTo(X(k * half * 1.1, 0.78) - 5, f.y(0.78))
        g.closePath()
      }
    })
    g.strokeStyle = seen('#8fa64e')
    g.lineCap = 'round'
    g.lineWidth = 1.3
    g.beginPath()
    for (const [row, d] of [0.33, 0.39, 0.455, 0.575, 0.645, 0.72].entries()) {
      const k = f.m(d) / 100
      for (let u = -half * 0.94; u < half * 0.94; u += 0.36) {
        const n = speck(u * 9 + row * 13 + at)
        const [x, y] = [X(u + n * 0.1, d), f.y(d) + n * 3]
        if (x < -9 || x > f.w + 9) continue
        for (const lean of [-4, 0.5, 5]) {
          g.moveTo(x, y)
          g.lineTo(x + lean * k * 1.6, y - (8 + n * 5) * k)
        }
      }
    }
    g.stroke()
  }
  // The verge. Between the first sign and the last it is wider, and nothing grows there: too many feet.
  const verge = (at: number): number => {
    const street = Math.min(1, Math.max(0, Math.min(at - 21, 43 - at) / 2.4))
    return 0.836 - street * 0.062 + speck(Math.round(at * 2)) * 0.012
  }
  const reach = f.w / 2 / f.m(1) / 0.86 + 1.5
  const from = Math.floor((f.at - reach) * 2) / 2
  const strip = (up: number): void => {
    for (let at = from; at <= f.at + reach + 0.5; at += 0.5) g[at === from ? 'moveTo' : 'lineTo'](f.x(at, 0.86), f.y(verge(at) + up))
    g.lineTo(f.w + 60, f.foot + 60)
    g.lineTo(-60, f.foot + 60)
  }
  flat(seen('#8c9a54'), () => strip(0))
  flat(seen('#b59b62'), () => strip(0.026))
  g.strokeStyle = seen('#54743f')
  g.lineWidth = Math.max(1.3, f.m(1) * 0.017)
  g.beginPath()
  for (let at = from; at <= f.at + reach; at += 0.32) {
    const n = speck(Math.round(at * 100))
    if (n > (at > 22 && at < 42 ? 0.3 : 0.86)) continue
    const [x, y, k] = [f.x(at + n * 0.2, 0.86), f.y(verge(at)) + 2, f.m(1) / 100]
    for (const lean of [-6, 1, 7]) {
      g.moveTo(x + lean * 0.4 * k, y)
      g.quadraticCurveTo(x + lean * 0.5 * k, y - 8 * k, x + (lean * 1.5 + n * 4) * k, y - (13 + n * 9) * k)
    }
  }
  g.stroke()
}

/** Light lies across the mountains in the water, and pads of water lilies lie on the light. */
function shallows(f: Field): void {
  const { g } = f
  const first = Math.floor(f.at - 9)
  g.globalAlpha = 0.62
  g.fillStyle = seen('#f3dfa6')
  g.beginPath()
  for (let n = first * 2; n < first * 2 + 38; n++) {
    const d = 1.22 + speck(n) * 0.8
    const [x, y, w, h] = [f.x(n / 2, d), f.y(d) + Math.sin(f.time * 0.9 + n) * 1.2, f.m(1) * (0.14 + speck(n + 0.3) * 0.5), 1 + d * 0.9]
    g.moveTo(x - w, y)
    g.quadraticCurveTo(x, y - h, x + w, y)
    g.quadraticCurveTo(x, y + h, x - w, y)
  }
  g.fill()
  g.globalAlpha = 1
  for (const [colour, lift] of [[seen('#47703f'), 1.6], [seen('#86a04c'), 0]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [k, at] of [4.5, 14, 24, 35, 47].entries()) {
      for (let i = 0; i < 8; i++) {
        const d = 1.32 + speck(i + k * 9) * 0.34
        const [x, y] = [f.x(at + (speck(i * 3 + k) - 0.5) * 3.4, d), f.y(d) + lift + Math.sin(f.time * 0.9 + i) * 0.8]
        const w = f.m(1) * (0.09 + speck(i + k * 4) * 0.08)
        const open = speck(i + k) * 6
        g.moveTo(x, y)
        g.ellipse(x, y, w, w * 0.3, 0, open, open + 5.7)
        g.closePath()
      }
    }
    g.fill()
  }
}

// The street that cooks goat ----------------------------------------------------------------------

interface Body {
  shirt: string
  legs?: string
  apron?: string
  left: Path
  right: Path
  look: number
  mouth?: 'smile' | 'flat' | 'oh'
  hat?: 'cook' | 'cap' | 'scarf' | 'hair' | 'bun'
  behind?: (p: Print) => void
  front?: (p: Print) => void
}

/** Somebody on their feet, 165 high. The hands are where their arms end. */
function person(p: Print, b: Body): void {
  b.behind?.(p)
  p.shape(b.legs ?? C.dark, [[-15, -80], [15, -80], [16, -7], [3, -7], [0, -58], [-3, -7], [-16, -7]], 2.2)
  p.shape(C.skin, oval(-10, -4, 8, 4), 1.6).shape(C.skin, oval(10, -4, 8, 4), 1.6).line([[-15, -5], [-6, -6]], 1.6, C.brick).line([[5, -6], [14, -5]], 1.6, C.brick)
  p.shape(b.shirt, curve([[-16, -72], [-18, -104], [-15, -122], [-5, -128], [5, -128], [15, -122], [18, -104], [16, -72], [0, -70]], true, 4), 2.4)
  if (b.apron) p.shape(b.apron, curve([[-10, -118], [10, -118], [13, -98], [16, -52], [0, -48], [-16, -52], [-13, -98]], true, 4), 2).line([[-13, -92], [13, -92]], 1.2)
  p.shape(C.skin, rect(-5, -133, 10, 9, 3), 1.6)
  const [x, y] = [b.look * 2, -143]
  if (b.hat === 'hair' || b.hat === 'bun') p.fill(C.black, oval(x - b.look * 2.4, y - 2.4, 14.6, 15.4), 0)
  if (b.hat === 'bun') p.fill(C.black, oval(x - b.look * 9 - 3, y - 15, 7, 6), 0)
  face2(p, x, y, b.look, b.mouth)
  if (b.hat === 'cook') p.shape(C.white, curve([[x - 12.6, y - 7], [x - 15, y - 17], [x - 9, y - 23], [x, y - 22], [x + 8, y - 24], [x + 15, y - 18],
    [x + 12.6, y - 7], [x, y - 9.4]], true, 4), 2).line(curve([[x - 12, y - 11], [x, y - 13], [x + 12, y - 11]]), 1.2)
  if (b.hat === 'cap') p.shape(C.blue, curve([[x - 13, y - 5], [x - 11, y - 14], [x, y - 18], [x + 11, y - 14], [x + 13, y - 5], [x, y - 8]], true, 4), 2)
    .line(curve([[x + b.look * 6 - 10, y - 5], [x + b.look * 9, y - 7], [x + b.look * 6 + 10, y - 5]]), 3.4)
  if (b.hat === 'scarf') p.shape('#d06a7c', curve([[x - 13.6, y - 2], [x - 13, y - 12], [x, y - 17], [x + 13, y - 12], [x + 13.6, y - 2], [x + 7, y - 9], [x - 7, y - 9]], true, 4),
    2).shape('#d06a7c', curve([[x - 9, y + 11], [x, y + 14], [x + 9, y + 11], [x + 4, y + 20], [x - 4, y + 20]], true, 4), 1.6)
  if (b.hat === 'hair') p.fill(C.black, curve([[x - 13, y - 3], [x - 12, y - 13], [x, y - 16], [x + 12, y - 13], [x + 13, y - 3], [x + 7, y - 9], [x - 4, y - 8]], true, 4), 0)
  if (b.hat === 'bun') p.fill(C.black, curve([[x - 13, y - 1], [x - 12, y - 13], [x, y - 16], [x + 12, y - 13], [x + 13, y - 1], [x + 8, y - 10],
    [x, y - 8], [x - 8, y - 10]], true, 4), 0)
  b.front?.(p)
  for (const arm of [b.left, b.right]) {
    limb(p, curve(arm, false, 4), 7, b.shirt)
    const [hx, hy] = arm.at(-1)!
    p.shape(C.skin, oval(hx, hy, 4.4), 1.6)
  }
}

/** A board with words on it: what the whole street lives on. */
const board = (p: Print, x: number, y: number, w: number, h: number, words: string, ground: string, ink: string, size: number): void => {
  p.shape(ground, rect(x - w / 2, y, w, h, 2), 2.2).line(rect(x - w / 2 + 3.4, y + 3.4, w - 6.8, h - 6.8, 1.6), 1.2, ink, true)
  p.text(words, x, y + h / 2 + size * 0.1, size, ink)
}

/** The goat on the sign is always delighted, and wears the hat of the man who cooks it. */
function mascot(p: Print, x: number, y: number, s: number, crown: boolean): void {
  p.at(x, y, () => {
    p.shape(C.ochre, curve([[-7, -14], [-16, -26], [-24, -28], [-15, -20], [-10, -8]], true, 4), 1.8)
      .shape(C.ochre, curve([[7, -14], [16, -26], [24, -28], [15, -20], [10, -8]], true, 4), 1.8)
    p.shape(C.white, curve([[-11, -4], [-25, -4], [-22, 3], [-10, 4]], true, 4), 1.8).shape(C.white, curve([[11, -4], [25, -4], [22, 3], [10, 4]], true, 4), 1.8)
    p.shape(C.white, curve([[-13, -10], [0, -15], [13, -10], [11, 6], [7, 17], [0, 20], [-7, 17], [-11, 6]], true, 5), 2)
    p.lines([curve([[-8, -1], [-5, -4], [-2, -1]]), curve([[2, -1], [5, -4], [8, -1]]), curve([[-5, 10], [0, 14], [5, 10]])], 1.7)
    p.fill(C.pink, oval(-8, 5, 2.8, 2), 0).fill(C.pink, oval(8, 5, 2.8, 2), 0)
    if (crown) p.shape(C.yellow, [[-10, -12], [-12, -26], [-5, -19], [0, -29], [5, -19], [12, -26], [10, -12]], 1.8)
    else p.shape(C.white, curve([[-9, -12], [-12, -22], [-6, -28], [0, -26], [6, -28], [12, -22], [9, -12]], true, 4), 1.8)
  }, 0, s)
}

const stool = (p: Print, x: number, colour: string): void => { p.shape(colour, [[x - 12, -30], [x + 12, -30], [x + 14, 0], [x + 9, 0], [x + 7, -22], [x - 7, -22],
  [x - 9, 0], [x - 14, 0]], 1.9) }
/** A folding table, a pot on a flame, bowls. */
function meal(p: Print, x: number): void {
  p.line([[x - 30, 0], [x + 28, -50]], 3).line([[x + 30, 0], [x - 28, -50]], 3)
  p.shape('#c9cfc8', rect(x - 46, -56, 92, 6, 2), 2)
  p.shape(C.grey, curve([[x - 15, -74], [x + 15, -74], [x + 12, -60], [x - 12, -60]], true, 3), 1.9).fill(C.brick, oval(x, -74, 14, 3), 0)
    .shape(C.green, curve([[x - 8, -75], [x - 2, -80], [x + 6, -78], [x + 9, -74]], true, 3), 1.2)
  p.shape(C.white, curve([[x - 38, -63], [x - 24, -63], [x - 28, -56], [x - 34, -56]], true, 3), 1.5)
    .shape(C.white, curve([[x + 24, -63], [x + 38, -63], [x + 34, -56], [x + 28, -56]], true, 3), 1.5)
}
/** Sitting at a table, chopsticks in hand. When your goat comes by, the chopsticks stop. */
function guest(p: Print, x: number, side: 1 | -1, shirt: string, look: number, stopped: boolean, bun: boolean): void {
  stool(p, x, C.blue)
  p.at(x, 0, () => {
    p.shape(C.dark, curve([[-12, -34], [8, -40], [26, -38], [28, -4], [19, -4], [18, -26], [-10, -26]], true, 4), 2)
    p.shape(shirt, curve([[-14, -32], [-14, -62], [-4, -74], [8, -70], [13, -52], [12, -32]], true, 4), 2.2)
  }, 0, side, 1)
  const [hx, hy] = [x + side * 1, -87]
  p.fill(C.black, oval(hx - look * 2, hy - 2, 13.4, 14), 0)
  if (bun) p.fill(C.black, oval(hx - look * 7, hy - 14, 6, 5), 0)
  face2(p, hx, hy, look, stopped ? 'oh' : 'smile', 0.86)
  p.fill(C.black, curve([[hx - 11, hy - 3], [hx - 10, hy - 11], [hx, hy - 13.6], [hx + 10, hy - 11], [hx + 11, hy - 3], [hx + 5, hy - 8], [hx - 5, hy - 8]], true, 4), 0)
  const hand: Pt = stopped ? [x + side * 22, -80] : [x + side * 27, -72]
  p.line([[hand[0] - side * 4, hand[1] - 3], [hand[0] + side * 17, hand[1] + (stopped ? 3 : 1)]], 1.6)
    .line([[hand[0] - side * 4, hand[1]], [hand[0] + side * 17, hand[1] + (stopped ? 6 : 3)]], 1.6)
  if (stopped) p.shape(C.brown, oval(hand[0] + side * 17, hand[1] + 4, 4, 2.6), 1.3)
  limb(p, curve([[x + side * 2, -64], [x + side * 14, -56], hand], false, 4), 6.4, shirt)
  p.shape(C.skin, oval(hand[0], hand[1], 3.8), 1.5)
}

/** The year has been drunk to. One sings, one sleeps, and the loudspeaker is louder than both. */
function karaoke(p: Print, beat: 0 | 1): void {
  stool(p, -58, C.brick)
  stool(p, 46, C.brick)
  p.shape(C.dark, curve([[34, -34], [54, -36], [56, -26], [30, -24], [26, -4], [16, -4], [18, -34]], true, 4), 2)
  // His friend, forehead on the table.
  p.shape('#8d8a5c', curve([[30, -32], [58, -34], [56, -56], [40, -70], [18, -68], [16, -58], [30, -52]], true, 4), 2.2)
  p.line([[-34, 0], [12, -50]], 3).line([[14, 0], [-32, -50]], 3)
  p.shape('#c9cfc8', rect(-46, -56, 74, 6, 2), 2)
  p.fill(C.black, oval(13, -67, 13.4, 11.4), 0).shape(C.skin, oval(9, -64, 11, 8.6), 1.9).line(curve([[2, -65], [5, -63], [8, -65]], false, 4), 1.4)
  for (const [x, c] of [[-34, C.green], [-25, C.green], [-14, C.brown]] as const) p.shape(c, curve([[x - 3.4, -57], [x - 3.4, -70], [x - 1.4, -76], [x - 1.4, -82], [x + 1.4, -82],
    [x + 1.4, -76], [x + 3.4, -70], [x + 3.4, -57]], false, 3), 1.6)
  // The singer: eyes closed, hand out, nearly there.
  const up = beat * 2.4
  p.shape(C.dark, curve([[-70, -34], [-50, -38], [-34, -36], [-32, -4], [-41, -4], [-42, -24], [-68, -26]], true, 4), 2)
  p.shape(C.white, curve([[-74, -32], [-75, -62 - up], [-64, -76 - up], [-52, -72 - up], [-47, -52], [-48, -32]], true, 4), 2.2)
  const [x, y] = [-58, -90 - up]
  p.fill(C.black, oval(x - 2, y - 2, 13.4, 14), 0).shape(C.skin, oval(x, y, 11, 12), 2)
  p.lines([curve([[x - 3, y - 2], [x + 0.4, y - 0.4], [x + 3.4, y - 2.4]], false, 4), curve([[x + 5.4, y - 2.4], [x + 8, y - 0.6], [x + 10.4, y - 2]], false, 4)], 1.5)
    .fill(C.black, oval(x + 5, y + 6, 2.8, 3 + beat * 0.8), 0).fill(C.pink, oval(x - 3, y + 4, 2.8, 2), 0)
  p.fill(C.black, curve([[x - 11, y - 3], [x - 9, y - 12], [x + 2, y - 14], [x + 11, y - 8], [x + 2, y - 8], [x - 6, y - 5]], true, 4), 0)
  limb(p, curve([[-56, -66 - up], [-42, -60], [-42, -77 - up]], false, 4), 6.4, C.white)
  p.line([[-41, -72 - up], [-47, -85 - up]], 4.6).shape(C.grey, oval(-47.6, -86 - up, 3.8), 1.5).shape(C.skin, oval(-42, -77 - up, 3.8), 1.5)
  limb(p, curve([[-70, -66 - up], [-86, -66 - up * 2], [-92, -84 - up * 3]], false, 4), 6.4, C.white)
  p.shape(C.skin, oval(-92, -86 - up * 3, 3.8), 1.5)
  // The loudspeaker rolls after them from house to house.
  p.shape(C.dark, rect(70, -84, 42, 78, 4), 2.3).shape(C.grey, oval(91, -32, 14.6 + beat), 1.8).shape(C.black, oval(91, -32, 6), 1.2)
    .shape(C.grey, oval(91, -65, 8.4 + beat * 0.6), 1.6)
  p.shape(C.black, oval(78, -4, 5), 1.4).shape(C.black, oval(104, -4, 5), 1.4)
  for (const [k, c] of [C.red, C.yellow, C.green].entries()) p.dot(80 + k * 11, -79, 2.2, (k + beat) % 2 ? c : C.white)
}

/** Palm leaves on bamboo, open to the water behind. */
function thatched(p: Print): void {
  // The rail over the water, a woven screen, a shelf with the famous spirit of Kim Sơn.
  p.shape('#b88a4a', rect(-212, -66, 424, 58, 1), 2)
  p.lines(Array.from({ length: 27 }, (_, i): Pt[] => [[-208 + i * 16, -64], [-208 + i * 16, -10]]), 0.9).lines([[[-212, -47], [212, -47]], [[-212, -28], [212, -28]]], 0.9)
  p.shape(C.ochre, rect(-216, -72, 432, 7, 2), 2)
  p.shape(C.brown, rect(104, -112, 92, 5, 1), 1.8)
  for (const [x, w, h, c] of [[120, 18, 30, '#c98a2b'], [146, 22, 34, '#b5562b'], [174, 16, 26, '#d9b25c']] as const) p.shape(c, rect(x - w / 2, -112 - h, w, h, 4), 1.8)
    .shape(C.brick, rect(x - w * 0.36, -117 - h, w * 0.72, 6, 1.6), 1.4).fill(C.white, rect(x - w * 0.32, -106 - h * 0.7, w * 0.64, h * 0.3, 0.6), 0)
  for (const x of [-208, -72, 72, 208]) p.shape(C.ochre, rect(x - 4, -204, 8, 204, 1.6), 2).lines([-50, -98, -146].map((y): Pt[] => [[x - 4, y], [x + 4, y]]), 1.3)
  p.fill('#5d4322', [[-222, -206], [222, -206], [214, -190], [-214, -190]], 0)
  // The roof: three layers of leaves.
  const roof: Pt[] = [[-236, -196], [-182, -262], [182, -262], [236, -196]]
  p.shape('#c79c55', [...roof, ...Array.from({ length: 47 }, (_, i): Pt => [236 - i * 10.04, -196 + (i % 2 ? 9 : 0) + speck(i) * 3])], 2.3)
  p.inside(roof, () => { p.fill('#a67a3b', [[60, -270], [80, -240], [66, -220], [92, -190], [260, -190], [260, -270]], 0) })
  p.lines([[-216, -221], [-200, -240]].map(([x, y]): Pt[] => Array.from({ length: 40 }, (_, i): Pt => [x! + (i * -2 * x!) / 39, y! + (i % 2 ? 4 : 0)])), 1.2)
  p.lines(Array.from({ length: 30 }, (_, i): Pt[] => [[-196 + i * 13.5, -255 + (i % 3) * 16], [-198 + i * 13.7, -246 + (i % 3) * 16]]), 1.1)
  p.shape('#8a6331', curve([[-188, -258], [-180, -268], [180, -268], [188, -258], [0, -255]], true, 3), 2)
  // Everything they do, and all of it is goat.
  p.line([[-120, -196], [-120, -250]], 2.4).line([[120, -196], [120, -250]], 2.4)
  board(p, 0, -248, 322, 48, 'ĐẶC SẢN DÊ NÚI', C.yellow, C.brick, 30)
  mascot(p, -184, -216, 0.92, false)
  board(p, 72, -178, 74, 22, 'TÁI DÊ', C.white, C.brick, 14)
  board(p, 72, -152, 74, 22, 'LẨU DÊ', C.white, C.brick, 14)
  board(p, 72, -126, 74, 22, 'DÊ NƯỚNG', C.white, C.brick, 12)
  p.line([[-210, -182], [-210, -178]], 1)
  // Where the cook works.
  p.shape(C.brown, rect(-200, -78, 78, 7, 1.4), 2).line([[-192, -71], [-192, 0]], 5).line([[-130, -71], [-130, 0]], 5)
  p.shape('#d8b27a', rect(-186, -84, 36, 6, 2), 1.7).shape(C.green, curve([[-146, -79], [-142, -88], [-134, -90], [-128, -84], [-128, -79]], true, 4), 1.5)
}

/** Glass, a parasol, and rice crusts: what is left in the pot, on sale. */
function riceStall(p: Print): void {
  p.shape(C.grey, rect(-100, -196, 6, 196, 1), 1.9).shape(C.grey, rect(94, -196, 6, 196, 1), 1.9)
  p.shape('#4b8a8a', [[-92, -78], [92, -78], [88, 0], [-88, 0]], 2.2).lines([-54, -18, 18, 54].map((x): Pt[] => [[x, -78], [x * 0.97, 0]]), 1.1)
  p.shape('#dfeadd', rect(-84, -138, 104, 60, 2), 2.1).line([[-84, -108], [20, -108]], 1.6)
  for (const y of [-114, -84]) for (let i = 0; i < 5; i++) p.shape('#e3a83f', oval(-72 + i * 20, y - 3, 9.4, 4), 1.5).shape('#efc060', oval(-72 + i * 20, y - 8, 9.4, 4), 1.5)
    .shape('#e3a83f', oval(-72 + i * 20, y - 13, 9.4, 4), 1.5)
  p.line([[-76, -130], [-60, -142]], 1.2, C.white).line([[-64, -128], [-46, -142]], 1.2, C.white)
  // Bags of it, hung up like the moon.
  for (const [x, y] of [[-70, -164], [-44, -160], [-18, -165]] as const) p.line([[x, -186], [x, y - 11]], 1.1).shape('#e3a83f', oval(x, y, 10.5, 11), 1.6)
    .fill('#f5cf7c', oval(x - 2, y - 3, 5, 5), 0).dot(x + 3, y + 4, 1.1, C.brown).dot(x - 5, y + 3, 1, C.brown)
  const stripes = 11
  for (let i = 0; i < stripes; i++) {
    const [a, b] = [-116 + (i * 232) / stripes, -116 + ((i + 1) * 232) / stripes]
    p.shape(i % 2 ? C.white : C.red, [[a * 0.88, -212], [b * 0.88, -212], [b, -186], ...oval((a + b) / 2, -186, (b - a) / 2, 7, 0, Math.PI)], 1.7)
  }
  board(p, 0, -252, 196, 42, 'CƠM CHÁY', C.white, C.brick, 27)
}

/** Concrete posts, a tin roof, tiles to the height of a hip, and an honest name. */
function kingOfGoats(p: Print): void {
  p.shape(C.white, rect(-200, -64, 400, 60, 1), 2.1).fill('#8fb9bd', many(Array.from({ length: 12 }, (_, i) => rect(-196 + i * 33.2, -60 + (i % 2) * 26, 28, 24, 1))), 0)
    .line([[-200, -34], [200, -34]], 1.1)
  for (const x of [-200, -68, 68, 200]) p.shape('#d6cdb4', rect(x - 6, -206, 12, 206, 1), 2.1)
  p.shape(C.brick, [[-216, -204], [216, -204], [210, -192], [-210, -192]], 1.9)
  p.shape('#6f98a4', [[-230, -204], [-214, -240], [214, -240], [230, -204]], 2.3)
  p.lines(Array.from({ length: 36 }, (_, i): Pt[] => [[-206 + i * 11.8, -238], [-220 + i * 12.6, -206]]), 1)
  p.line([[-150, -240], [-150, -250]], 3).line([[150, -240], [150, -250]], 3)
  board(p, 14, -290, 316, 50, 'DÊ SỐ 2', C.blue, C.yellow, 31)
  mascot(p, -170, -262, 1.12, true)
  // The menu.
  p.shape('#2f4a42', rect(94, -168, 82, 62, 2), 2.2)
  for (const [i, words] of ['TÁI DÊ', 'CƠM CHÁY', 'DÊ TẢNG'].entries()) p.text(words, 135, -154 + i * 17, 12, C.white)
  // One string of paper flags, because it is nearly Tết.
  const string = Array.from({ length: 23 }, (_, i): Pt => [-200 + i * 18.2, -188 + Math.sin((i / 22) * Math.PI) * 13])
  p.line(string, 1.2)
  for (const [i, [x, y]] of string.entries()) if (i % 2) p.shape([C.red, C.yellow, C.green, C.pink][(i >> 1) % 4]!, [[x - 6, y], [x + 6, y], [x, y + 13]], 1.2)
}

/** Half an oil drum, a fire, a man with tongs. */
function grill(p: Print): void {
  p.line([[-30, 0], [-26, -56]], 3.4).line([[30, 0], [26, -56]], 3.4)
  p.shape('#5b534a', curve([[-40, -78], [40, -78], [34, -54], [18, -48], [-18, -48], [-34, -54]], true, 4), 2.2)
  p.fill('#ff8a3a', oval(0, -78, 36, 3.4), 0)
  for (const x of [-26, -10, 6, 22]) p.line([[x - 8, -80], [x + 14, -83]], 1.5).shape(C.brown, rect(x - 4, -85.4, 13, 5.4, 2.4), 1.4)
}

/** Its smoke goes across the road, where the customers are. */
const smoke = ({ g, time }: Live): void => {
  g.fillStyle = seen('#fff6dc')
  for (let i = 0; i < 9; i++) {
    const t = (time * 0.22 + i / 9) % 1
    g.globalAlpha = 0.5 * Math.min(1, t * 5) * (1 - t)
    g.beginPath()
    g.ellipse(-t * 58 + Math.sin(time * 1.1 + i * 2) * 7 * t, -92 - t * 118, 7 + t * 22, 5 + t * 14, -0.4, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** Somebody has parked here: the plate begins with 35, and people from Ninh Bình will know. */
function parked(p: Print): void {
  for (const x of [-46, 44]) p.shape(C.dark, oval(x, -25, 25), 2.3).shape(C.paper, oval(x, -25, 17.5), 1.7).shape(C.grey, oval(x, -25, 4.6), 1.6)
  p.line([[-8, -20], [-16, 0]], 3)
  p.shape(C.grey, curve([[-20, -30], [2, -36], [18, -28], [16, -14], [-14, -12]], true, 4), 2)
  p.shape('#3f6f9c', curve([[-70, -40], [-52, -56], [-30, -56], [-14, -46], [10, -44], [28, -74], [36, -72], [24, -28], [2, -32], [-24, -36], [-36, -46],
    [-52, -46], [-66, -34]], true, 5), 2.2)
  p.shape(C.dark, curve([[-54, -60], [-46, -66], [-12, -64], [2, -58], [-4, -54], [-50, -54]], true, 4), 2)
  p.line([[31, -76], [44, -26]], 5).line([[31, -76], [44, -26]], 2.4, C.grey)
    .shape('#3f6f9c', curve([[22, -36], [36, -52], [58, -50], [70, -32], [56, -42], [38, -42]], true, 4), 2)
  p.shape(C.white, curve([[24, -74], [34, -78], [38, -62], [26, -34], [16, -34]], true, 4), 2).line(curve([[20, -84], [30, -80], [38, -86]]), 3.4)
    .shape(C.yellow, oval(38, -76, 5.4, 6), 1.8)
  p.shape(C.white, rect(-84, -50, 22, 16, 1.4), 1.7).text('35-TẾT', -73, -45.6, 5, C.black).text('2912', -73, -38.8, 6.4, C.black)
}

/** The first king has gone home. Behind his sign stands somebody who would like to know when he comes back. */
function kingOne(p: Print, look: 'hides' | 'peeps'): void {
  if (look === 'peeps') p.at(74, -124, () => {
    p.shape(C.ochre, curve([[-4, -20], [-14, -34], [-20, -40], [-8, -34], [2, -18]], true, 4), 1.9)
      .shape(C.ochre, curve([[8, -20], [6, -36], [2, -44], [14, -36], [14, -18]], true, 4), 1.9)
    p.shape(C.white, curve([[-8, -16], [-22, -14], [-18, -7], [-6, -8]], true, 4), 1.9)
    p.shape(C.white, curve([[-8, -18], [6, -22], [18, -16], [30, -2], [28, 8], [18, 10], [4, 4], [-4, 10], [-12, 0]], true, 5), 2.2)
    p.shape(C.white, oval(8, -8, 4.6, 5), 1.5).dot(9.6, -7.4, 2.2).line(curve([[16, 5], [22, 4], [27, 1]]), 1.6).dot(26, -1, 1.2).line([[4, -16], [12, -17]], 1.8)
  }, -0.1)
  p.shape(C.brown, rect(-52, -150, 7, 150, 1), 2).shape(C.brown, rect(45, -150, 7, 150, 1), 2)
  p.shape(C.red, rect(-70, -162, 140, 62, 3), 2.4).line(rect(-65, -157, 130, 52, 2), 1.3, C.yellow, true)
  p.text('DÊ SỐ 1', 0, -139, 23, C.yellow)
  p.at(6, -114, () => p.shape(C.white, rect(-60, -9.4, 120, 18.8, 1), 1.8).text('ĐÃ VỀ QUÊ ĂN TẾT', 0, 0.6, 12.4, C.black), -0.09)
  p.shape(C.green, curve([[-64, 2], [-60, -14], [-52, -6], [-46, -18], [-40, -5], [-32, -12], [-28, 2]], true, 3), 1.8)
    .shape(C.green, curve([[30, 2], [36, -12], [44, -5], [52, -16], [58, -4], [66, 2]], true, 3), 1.8)
}

/** Where the boats leave from. */
function landing(p: Print): void {
  p.shape('#8a7a5e', [[-130, -6], [130, -6], [140, 6], [-140, 6]], 2).line([[-134, 0], [134, 0]], 1.2)
  for (const x of [-92, 92]) p.shape(C.ochre, rect(x - 5, -196, 10, 194, 2), 2.1).lines([-60, -110, -160].map((y): Pt[] => [[x - 5, y], [x + 5, y]]), 1.3)
  p.shape(C.brick, [[-128, -186], [-104, -218], [104, -218], [128, -186]], 2.2)
    .lines(Array.from({ length: 21 }, (_, i): Pt[] => [[-98 + i * 9.8, -217], [-118 + i * 11.8, -187]]), 1)
  board(p, 0, -184, 200, 34, 'BẾN THUYỀN TAM CỐC', C.blue, C.white, 17)
  // Life vests, all sizes, all damp.
  p.line([[-88, -128], [88, -128]], 2)
  for (const [x, c] of [[-62, '#f07a2a'], [-34, '#f07a2a'], [-6, '#e8a02e'], [22, '#f07a2a']] as const) p.shape(c,
    curve([[x - 11, -128], [x - 4, -130], [x, -118], [x + 4, -130], [x + 11, -128], [x + 12, -94], [x - 12, -94]], true, 4), 1.9).line([[x, -118], [x, -95]], 1.3)
    .line([[x - 11, -108], [x + 11, -108]], 2.4, C.white)
}
/** Boats that have the evening off. */
function moored(p: Print): void {
  for (const [x, y, s] of [[-96, -10, 0.9], [70, -6, 1], [-6, 0, 1.06]] as const) p.at(x, y, () => {
    p.lens(0, 3, 210, 4, KEY, 0.4)
    p.shape(C.green, curve([[-98, -17], [-40, -13], [40, -13], [100, -20], [80, -4], [-80, -4]], true, 4), 1.4)
    p.shape('#7a4c2c', curve([[-100, -18], [-50, -11], [40, -11], [104, -22], [92, -6], [40, 2], [-60, 2], [-92, -6]], true, 4), 1.7)
    p.line([[-40, -14], [40, -19]], 1.8, C.ochre)
  }, 0, s)
}

/** Reeds with their feet in the water. */
const reeds = (p: Print, w: number, h: number, seed: number, dark2: string, lit: string, ink = false): void => {
  const r = rng(seed)
  const blades = Array.from({ length: Math.round(w / 5) }, (_, i) => {
    const x = -w / 2 + (i + r()) * 5
    const k = h * (0.45 + 0.55 * r()) * (1 - Math.abs(x / w) * 0.9)
    const lean = (r() - 0.42) * k * 0.6
    return curve([[x - 1.8, 4], [x + lean * 0.3 - 1.6, -k * 0.55], [x + lean, -k], [x + lean * 0.34 + 1.6, -k * 0.5], [x + 1.8, 4]], false, 4)
  })
  p.fill(dark2, many(blades.filter((_, i) => i % 2)), 0).fill(lit, many(blades.filter((_, i) => !(i % 2))), 0)
  if (ink) for (const b of blades.filter((_, i) => i % 5 === 0)) p.line(b, 1.3)
  for (let i = 0; i < w / 34; i++) {
    const x = -w * 0.36 + r() * w * 0.72
    const k = h * (0.72 + r() * 0.26)
    p.line([[x, 0], [x + k * 0.06, -k]], 1.5, dark2).fill('#c7a878', curve([[x + k * 0.05, -k * 0.84], [x + k * 0.06 + 3.4, -k * 0.94], [x + k * 0.1, -k * 1.06],
      [x + k * 0.06 - 2, -k * 0.96]], true, 4), 0)
  }
}

// -------------------------------------------------------------------------------------------------

export const land: Land = {
  light: {
    sky: [[0, seen('#4f8f91')], [0.28, seen('#82b1a5')], [0.5, seen('#e6cf90')], [0.7, seen('#f8cf82')], [1, seen('#ffe09a')]],
    haze: HAZE,
    sun: { x: 0.525, y: 0.78, r: 35, colour: seen('#ff8a4a'), glow: '#fff1c4aa', ring: seen('#ffe8ac'), climbs: -0.05 },
    tint: TINT,
    dark: 0,
  },
  cuts: {
    tier1: far(TIER1, 230, seen('#efcf8c'), seen('#e5c07c')),
    tier2: far(TIER2, 280, seen('#cdb974'), seen('#a59f68')),
    bars: { w: 1500, h: 120, sharp: 0.4, draw: bars },
    mua: { w: 280, h: 392, under: 122, draw: mua },
    pup: tower(112, 124, [[18, 74, 122, 4], [-22, 62, 84, 6]], 0, [[0, -98, 22, 44]]),
    tall: tower(200, 280, [[24, 130, 278, 9], [-44, 96, 200, 22], [58, 72, 120, 17]], 0.3, [[-6, -226, 34, 90], [-68, -164, 28, 64]]),
    graze1: { w: 52, h: 46, under: 3, draw: (p) => goat(p, 'graze') },
    stand1: { w: 62, h: 46, under: 3, draw: (p) => goat(p, 'stand') },
    stare: { w: 62, h: 48, under: 3, draw: (p) => goat(p, 'stare') },
    capped1: { w: 62, h: 48, under: 3, draw: (p) => goat(p, 'stand', { helmet: true }) },
    capped2: { w: 62, h: 48, under: 3, draw: (p) => goat(p, 'stare', { helmet: true }) },
    flock1: { w: 190, h: 80, under: 24, draw: birds(11, 15, KEY, 6.6)[0]! },
    flock2: { w: 190, h: 80, under: 24, draw: birds(11, 15, KEY, 6.6)[1]! },
    peach1: { w: 180, h: 84, under: 36, draw: (p) => peachBoat(p, 0) },
    peach2: { w: 180, h: 84, under: 36, draw: (p) => peachBoat(p, 1) },
    egret1: { w: 50, h: 56, draw: (p) => egret(p, false) },
    egret2: { w: 50, h: 56, under: 6, draw: (p) => egret(p, true) },
    hundred: {
      w: 420, h: 22, under: 8,
      draw(p) {
        const flock = Array.from({ length: 90 }, (_, i) => ({ x: (speck(i) - 0.5) * 390, y: -9 + speck(i + 200) * 14, s: 0.9 + speck(i + 90) * 0.3, dark: i % 5 === 0 }))
          .sort((a, b) => a.y - b.y)
        p.lens(0, 3, 420, 7, seen('#b8a668'), 0.5)
        for (const { x, y, s, dark: brown } of flock) {
          p.lens(x, y + 0.8, 13 * s, 1.2, seen('#a8965a'), 0.8)
          p.fill(brown ? seen('#8f6a3c') : seen('#fff8e6'), curve([
            [x - 5 * s, y - 3.4 * s], [x - 3 * s, y], [x + 3 * s, y], [x + 4.6 * s, y - 2 * s], [x + 4.4 * s, y - 5.4 * s], [x + 3 * s, y - 5.6 * s], [x + 2.4 * s, y - 2.8 * s],
            [x - 1 * s, y - 3 * s],
          ], true, 3), 0)
          p.fill(seen('#e0a02e'), rect(x + 4.4 * s, y - 4.8 * s, 1.8 * s, 1 * s, 0.3), 0)
        }
      },
    },
    landing: { w: 290, h: 222, under: 10, draw: landing },
    moored: { w: 420, h: 40, under: 14, draw: moored },
    one1: { w: 154, h: 172, draw: (p) => kingOne(p, 'hides') },
    one2: { w: 220, h: 172, draw: (p) => kingOne(p, 'peeps') },
    thatched: { w: 492, h: 272, draw: thatched },
    guests1: { w: 170, h: 106, draw: (p) => { guest(p, -56, 1, '#7a5a86', 0.7, false, true); meal(p, 0); guest(p, 58, -1, C.green, -0.7, true, false) } },
    guests2: { w: 170, h: 106, draw: (p) => { guest(p, -56, 1, '#7a5a86', 0.7, true, true); meal(p, 0); guest(p, 58, -1, C.green, -0.7, false, false) } },
    guests3: { w: 170, h: 106, draw: (p) => { guest(p, -56, 1, '#7a5a86', 0.1, true, true); meal(p, 0); guest(p, 58, -1, C.green, 0, true, false) } },
    ...Object.fromEntries([0, 1, 2, 3].map((k): [string, Cut] => ['cook' + (k + 1), {
      w: 110, h: 176, draw: (p) => person(p, {
        shirt: '#7fa3a0', apron: C.white, hat: 'cook', look: [0.4, 0.4, -0.7, 0.8][k]!, mouth: k > 1 ? 'flat' : 'smile',
        left: k > 1 ? [[-14, -117], [-24, -100], [-20, -84]] : [[-14, -117], [-24, -98], [-12, -92]],
        right: k > 1 ? [[14, -117], [26, -104], [27, -86]] : [[14, -117], [27, -104], [15 + k * 5, -96 - k * 5]],
        front: () => {
          const [x, y, a] = k > 1 ? [28, -84, 1.2] : [16 + k * 5, -98 - k * 5, -2.5 - k * 0.2]
          p.at(x, y, () => p.shape('#e7ecea', curve([[4, -3.4], [40, -3], [46, 1], [38, 5], [4, 4]], true, 3), 1.8).shape(C.brown, rect(-7, -3.4, 12, 7, 2), 1.7), a)
          if (k < 2) p.line([[-10, -93], [12, -118]], 4.4).line([[-10, -93], [12, -118]], 2, C.grey)
        },
      }),
    }])),
    riceStall: { w: 244, h: 256, draw: riceStall },
    seller1: {
      w: 100, h: 176,
      draw: (p) => person(p, { shirt: '#a8597c', hat: 'scarf', look: -0.7, left: [[-14, -117], [-28, -104], [-38, -96]], right: [[14, -117], [24, -100], [18, -84]] }),
    },
    seller2: {
      w: 100, h: 176,
      draw: (p) => person(p, { shirt: '#a8597c', hat: 'scarf', look: 0.2, mouth: 'oh', left: [[-14, -117], [-24, -108], [-12, -128]], right: [[14, -117], [24, -108], [12, -128]] }),
    },
    king: { w: 474, h: 294, draw: kingOfGoats },
    sing1: { w: 226, h: 112, draw: (p) => karaoke(p, 0) },
    sing2: { w: 226, h: 112, draw: (p) => karaoke(p, 1) },
    parked: { w: 180, h: 94, draw: parked },
    grill: { w: 100, h: 92, draw: grill },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['chef' + (k + 1), {
      w: 110, h: 170, draw: (p) => person(p, {
        shirt: C.white, apron: '#3f6f9c', hat: 'cap', look: [0, -0.5, 0.9][k]!, mouth: 'flat',
        left: [[-14, -117], [-27, -100], [-16, -86]], right: k === 2 ? [[14, -117], [30, -112], [36, -128]] : [[14, -117], [26, -100], [18, -88]],
        front: () => { if (k < 2) p.line([[18, -88], [6, -66]], 2.6, C.grey).line([[18, -88], [10, -66]], 2.6, C.grey) },
      }),
    }])),
    ...Object.fromEntries([0, 1].map((k): [string, Cut] => ['boy' + (k + 1), {
      w: 150, h: 190, draw: (p) => p.at(0, 0, () => person(p, {
        shirt: C.red, legs: C.blue, hat: 'hair', look: -0.6,
        left: [[-14, -117], [-30, -118], [-40, -134]], right: k ? [[14, -117], [32, -124], [38, -150]] : [[14, -117], [34, -108], [48, -118]],
        front: () => {
          const [x, y] = k ? [38, -150] : [48, -118]
          const cloth: Pt[] = k
            ? [[x, y], [x - 8, y - 22], [x + 4, y - 36], [x + 14, y - 26], [x + 8, y - 12]]
            : [[x, y], [x + 12, y - 10], [x + 26, y + 4], [x + 22, y + 22], [x + 8, y + 12]]
          p.shape(C.white, curve(cloth, true, 4), 1.9)
        },
      }), 0, 0.86),
    }])),
    sew1: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 0, 'sew', '#c8402a', kumquat) },
    sew2: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 1, 'sew', '#c8402a', kumquat) },
    wave1: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 0, 'wave', '#c8402a', kumquat) },
    wave2: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 1, 'wave2', '#c8402a', kumquat) },
    read1: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 0, 'read', '#4f7f86', mats) },
    read2: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 1, 'read', '#4f7f86', mats) },
    peek1: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 0, 'peek', '#4f7f86', mats) },
    peek2: { w: 436, h: 100, under: 14, draw: (p) => rower(p, 1, 'peek', '#4f7f86', mats) },
    ducks: {
      w: 250, h: 34, under: 10,
      draw(p) {
        for (const [x, y, s, c] of [[-96, -2, 1, C.white], [-52, 2, 1.05, '#b98a4e'], [-6, -3, 0.95, C.white], [38, 1, 1.1, C.white], [92, -1, 1, '#b98a4e']] as const) {
          p.lens(x, y + 2, 46, 2.4, '#fff0c6', 0.8)
          swimmer(p, x, y, s, c, c === C.white ? '#d9cba6' : '#8f6636')
        }
      },
    },
    reeds: { w: 110, h: 74, draw: (p) => reeds(p, 96, 64, 3, '#4d7040', '#7f9a4c') },
    foot: { w: 170, h: 112, draw: (p) => reeds(p, 150, 100, 8, '#1f4d49', '#2f665c') },
    broad: tower(270, 210, [[10, 170, 208, 3], [-70, 118, 150, 26], [84, 90, 118, 40]], 0.36, [[-26, -172, 44, 72], [-96, -114, 30, 54]]),
  },
  plain: { paint: fields, wash: [[0, seen('#ffdd90')], [0.5, seen('#efd189')], [1, seen('#c9b775')]], marks: 'lens', ink: seen('#d9c07c'), shine: seen('#ffeebb'), glitter: 0.8 },
  bank: { deep: 34, wash: [[0, seen('#8a9a52')], [1, seen('#5f7d44')]], marks: 'grass', ink: seen('#3f6238'), shine: seen('#bdb65e') },
  near: {
    paint: shallows, wash: [[0, seen('#e6c87e')], [0.34, seen('#a5b58a')], [1, seen('#3a7a73')]],
    marks: 'lens', ink: seen('#7fa08a'), shine: seen('#f6dfa8'), mirror: 0.6, glitter: 0.7, level: true,
  },
  road: { tar: seen('#a89a7c'), edge: seen('#7d6c50'), line: seen('#efe2ba') },
  lay({ put, live }) {
    put('bars', 25, 0.003, { up: 1.75, moves: 'drift' })
    put('tier1', 25, 0.006)
    put('tier2', 25, 0.012)
    put('tall', 30, 0.017, { across: 0.111, dx: 2.5 })
    put('broad', 30, 0.026, { dx: 7.4, flip: true })
    put('broad', 26, 0.028, { dx: -3.9 })
    put('tall', 24, 0.026, { dx: -6.6, flip: true, size: 0.86 })
    const hero = { across: 0.111, dx: 0.84 }
    put('mua', 27, 0.02, hero)
    put('pup', 27, 0.0202, { across: 0.04, dx: 0.1 })
    // One after another they stop chewing and look at your goat. The one in front of the sun has bought a helmet.
    const ledge = (name: string, x: number, y: number, turnsAt: number, look: Look = {}): void => {
      put(name + '1', 27, 0.0201, { ...hero, ...look, dx: hero.dx + x / 100, up: y / 100, when: [-99, turnsAt] })
      put('stare', 27, 0.0201, { ...hero, ...look, dx: hero.dx + x / 100, up: y / 100, when: [turnsAt, 99] })
    }
    ledge('graze', -107, 74, -17)
    ledge('stand', -82, 157, -11, { flip: true })
    ledge('graze', -76, 232, -5)
    put('capped1', 27, 0.0203, { across: 0.04, dx: 0.28, up: 1.22, when: [-99, 1] })
    put('capped2', 27, 0.0203, { across: 0.04, dx: 0.28, up: 1.22, when: [1, 99] })
    put('flock1', 25, 0.0125, { dx: -1.2, up: 2.15, moves: 'fly', pace: 0.24, turns: ['flock2'], every: 0.42 })
    // On the water between the mountains and the road.
    put('peach1', 14, 0.34, { rides: 0.35, moves: 'float', turns: ['peach2'], every: 0.9 })
    put('egret1', 9, 0.3)
    put('egret2', 11.4, 0.36, { flip: true })
    put('egret1', 44, 0.4, { flip: true })
    put('hundred', 34, 0.46, { moves: 'float', rides: 0.2 })
    // The road along the water.
    put('landing', 9.4, 0.9)
    put('moored', 12.6, 0.8, { moves: 'float' })
    put('one1', 22.6, 0.93, { when: [-99, -1.2] })
    put('one2', 22.6, 0.93, { when: [-1.2, 99] })
    put('thatched', 27.2, 0.9)
    put('guests1', 27.4, 0.901, { when: [-99, -1.6], turns: ['guests2'], every: 0.7 })
    put('guests3', 27.4, 0.901, { when: [-1.6, 99] })
    put('cook1', 25.55, 0.93, { when: [-99, -1.9], turns: ['cook2'], every: 0.35 })
    put('cook3', 25.55, 0.93, { when: [-1.9, -0.3] })
    put('cook4', 25.55, 0.93, { when: [-0.3, 99] })
    put('riceStall', 32, 0.91)
    put('seller1', 32.5, 0.905, { when: [-99, -0.8] })
    put('seller2', 32.5, 0.905, { when: [-0.8, 99] })
    put('king', 37.8, 0.9)
    put('sing1', 38.55, 0.905, { turns: ['sing2'], every: 0.48 })
    put('parked', 41, 0.95)
    put('chef1', 36.2, 0.93, { when: [-99, -1.2] })
    put('chef2', 36.2, 0.93, { when: [-1.2, 0.3] })
    put('chef3', 36.2, 0.93, { when: [0.3, 99] })
    put('grill', 36.3, 0.94)
    live(36.3, 0.941, smoke)
    put('boy1', 35, 0.95, { turns: ['boy2'], every: 0.26 })
    for (const [at, flip] of [[1.4, false], [5.6, true], [14.6, false], [20.4, true], [42.6, false],
      [45.2, true], [48.6, false]] as const) put('reeds', at, 0.885, { flip, moves: 'sway' })
    // And in it.
    for (const [at, flip] of [[3, false], [16, true], [25, false], [37, true], [46, false]] as const) put('foot', at, 2, { foot: true, flip, moves: 'sway' })
    put('sew1', 8, 1.7, { rides: 0.55, moves: 'float', turns: ['sew2'], every: 0.8, when: [-99, -2.2] })
    put('wave1', 8, 1.7, { rides: 0.55, moves: 'float', turns: ['wave2'], every: 0.4, when: [-2.2, 99] })
    put('read1', 29, 1.7, { rides: 0.4, moves: 'float', turns: ['read2'], every: 0.9, when: [-99, -2.6] })
    put('peek1', 29, 1.7, { rides: 0.4, moves: 'float', turns: ['peek2'], every: 1.1, when: [-2.6, 99] })
    put('ducks', 40, 1.5, { moves: 'float' })
    put('ducks', 21, 1.42, { moves: 'float', flip: true })
  },
}
