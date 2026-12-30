import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng } from '../sim/rng.ts'
import type { Field, Land, Live } from './land.ts'

/**
 * Phong Nha at noon: after two hundred kilometres of drizzle somebody has switched the green back on. The river runs straight into the
 * foot of a mountain, boats and all, and a little later so do you.
 */

const HAZE = '#eef9d6'
const EMERALD = '#1c8a5e'
const LIME = '#a9dc66'
/** What is drawn with a line in the middle distance is drawn with this. */
const KEY = '#0d3b3c'
/** The boats, from the light to the shade. */
const [SKY, BLUE, NAVY] = ['#63b9e8', '#2380c8', '#175d9c']
const VEST = '#ff7b2a'
const HAT = '#efdfb6'

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
const many = (shapes: readonly Path[]): Pt[] => {
  const out: Pt[] = []
  for (const s of shapes) out.push(...s, s[0]!)
  for (let i = shapes.length - 1; i >= 0; i--) out.push(shapes[i]![0]!)
  return out
}
/** Height of an outline at x. */
const on = (line: Path, x: number): number => {
  let i = 1
  while (i < line.length - 1 && line[i]![0] < x) i++
  const a = line[i - 1]!
  const b = line[i]!
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)
}

/** Where an outline is crossed at height y, from left to right: in, out, and perhaps in again. */
const crossings = (line: Path, y: number): number[] => {
  const out: number[] = []
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!
    const b = line[i]!
    if (a[1] > y !== b[1] > y) out.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]))
  }
  return out.sort((a, b) => a - b)
}

/** A flat colour without any grain: for hundreds of small shapes that need none. */
const flat = (p: Print, colour: string, shape: Path): Print => p.wash([[0, colour], [1, colour]], shape, [0, 0], [0, 1], 0)

// Forest -------------------------------------------------------------------------------------------------

/** The same outline with tree crowns all along it. Goes from left to right over the top. */
function crowned(line: Path, size: number, seed: number): Pt[] {
  const r = rng(seed)
  const out: Pt[] = []
  let [left, long] = [0, size]
  for (let i = 1; i < line.length; i++) {
    const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!]
    const d = Math.hypot(x1 - x0, y1 - y0)
    if (!d) continue
    const [nx, ny] = [(y1 - y0) / d, -(x1 - x0) / d]
    for (let s = 0; s < d; s += size / 5) {
      const bulge = Math.sin(Math.min(1, left / long) * Math.PI) ** 0.6 * long * 0.3
      out.push([x0 + ((x1 - x0) * s) / d + nx * bulge, y0 + ((y1 - y0) * s) / d + ny * bulge])
      left += size / 5
      if (left >= long) [left, long] = [0, size * (0.7 + r() * 0.7)]
    }
  }
  return [...out, line.at(-1)!]
}

interface Green { shade: string; mid: string; light: string; sun?: string }

/** The light on one crown: a crescent at its upper left. */
const CRESCENT: Path = [[0, 0, 1], [0.1, 0.24, 0.92]].flatMap(([dx, dy, q], back) => {
  const arc = [0, 1, 2, 3, 4].map((i): Pt => {
    const a = Math.PI * (0.98 + i * 0.2175)
    return [dx! + Math.cos(a) * q!, dy! + Math.sin(a) * q! * 0.9]
  })
  return back ? arc.reverse() : arc
})

/** Crowns of one colour, all of them one long cut of the knife, and the way back. */
interface Heap { out: Pt[]; back: Pt[] }
const heap = (): Heap => ({ out: [], back: [] })
const crown = ({ out, back }: Heap, x: number, y: number, size: number): void => {
  const [dx, dy] = CRESCENT[0]!
  const first: Pt = [x + dx * size, y + dy * size]
  out.push(first)
  for (let i = 1; i < CRESCENT.length; i++) out.push([x + CRESCENT[i]![0] * size, y + CRESCENT[i]![1] * size])
  out.push(first)
  back.push(first)
}
const cutOut = (p: Print, colour: string, { out, back }: Heap): void => void (out.length && flat(p, colour, [...out, ...back.reverse()]))

/**
 * A hill under trees: its lit side, the shade on its right, and row upon row of crowns like the scales of a carp. The light reaches as far
 * as `lit` (0 to 1), and nothing grows where it is `bare`: from here to there at this height, and again from here to there.
 */
function wood(p: Print, line: Path, green: Green, size: number, seed: number, lit = 0.62, bare?: (y: number) => readonly number[]): void {
  const r = rng(seed)
  const shape = crowned(line, size, seed)
  const xs = line.map((q) => q[0])
  const [x0, x1, top] = [Math.min(...xs) - size * 0.3, Math.max(...xs) + size * 0.3, Math.min(...line.map((q) => q[1])) - size * 0.3]
  const wide = x1 - x0
  // Where the light ends, in an S from the summit to the foot.
  const edge = (y: number): number => x0 + wide * (lit + Math.sin((y / top) * 5.2 + seed) * 0.07 - (y / top) * 0.06)
  p.block(green.mid, shape, 0.35)
  p.inside(shape, () => {
    const s: Pt[] = Array.from({ length: 13 }, (_, i) => [edge((top * i) / 12), (top * i) / 12])
    if (lit < 1.2) flat(p, green.shade, [...s, [x1 + 20, top], [x1 + 20, 2]])
    const [sun, light, dim] = [heap(), heap(), heap()]
    const step = size * 1.04
    let row = 0
    for (let y = top + size * 0.1; y < size; y += size * 0.62, row++) {
      const sides = crossings(line, Math.min(y + size * 0.7, -0.5))
      const from = (sides[0] ?? 0) - size
      const to = (sides.at(-1) ?? 0) + size
      const holes = bare?.(y) ?? []
      // Every other row stands half a crown further on, as scales do.
      const first = x0 - size + (row % 2) * size * 0.52
      for (let x = first + Math.max(0, Math.ceil((from - first) / step)) * step; x < to; x += step) {
        if (holes.some((q, i) => i % 2 === 0 && x > q && x < holes[i + 1]!)) continue
        const cx = x + (r() - 0.5) * size * 0.3
        const cy = y + (r() - 0.5) * size * 0.24
        const luck = r()
        const inLight = (edge(cy) - cx) / wide
        // In the shade every other one will do.
        if (inLight < 0 && luck < 0.45) continue
        crown(inLight < 0 ? dim : green.sun && luck < 0.1 + inLight * 0.85 ? sun : light, cx, cy, size * (0.46 + r() * 0.12))
      }
    }
    cutOut(p, blend(green.shade, green.mid, 0.5), dim)
    cutOut(p, green.light, light)
    cutOut(p, green.sun ?? green.light, sun)
  })
}

/** The same far away: two flat greens and nothing else. */
function soft(p: Print, line: Path, lit: string, shade: string, seed: number): void {
  const shape = crowned(line, 26, seed)
  const [x0, x1] = [line[0]![0], line.at(-1)![0]]
  const top = Math.min(...line.map((q) => q[1]))
  p.wash([[0, lit], [0.5, lit], [1, HAZE]], shape, undefined, undefined, 0.2)
  p.inside(shape, () => {
    const s = curve([[x0 + (x1 - x0) * 0.56, top - 20], [x0 + (x1 - x0) * 0.66, top * 0.66], [x0 + (x1 - x0) * 0.55, top * 0.36], [x0 + (x1 - x0) * 0.66, 2]], false, 6)
    p.wash([[0, shade], [0.5, shade], [1, HAZE]], [...s, [x1 + 30, 2], [x1 + 30, top - 20]], [0, top], [0, 0], 0)
  })
}

/** An egg of a mountain, fatter than it is steep. */
const egg = (x: number, w: number, h: number, lean = 0): Pt[] =>
  Array.from({ length: 27 }, (_, i) => {
    const a = Math.PI * (1 + i / 26)
    return [x + (Math.cos(a) * w) / 2 + lean * Math.abs(Math.sin(a)) * w * 0.12, -h * Math.abs(Math.sin(a)) ** 0.8] as Pt
  })

// The mountain with the hole in it -----------------------------------------------------------------------

/** The mouth: about four times as wide as it is high, its roof coming down to the right, its lower lip the river itself. */
const MOUTH = curve([[-148, 3], [-146, -20], [-132, -42], [-98, -57], [-54, -59], [-8, -49], [36, -37], [78, -25], [106, -12], [116, 3]], false, 6)

/** Somebody far away: jacket, head, perhaps a hat. `t` is how tall. */
function soul(p: Print, x: number, y: number, t: number, coat: string, hat?: string): void {
  p.fill('#24453f', [[x - t * 0.1, y], [x - t * 0.12, y - t * 0.42], [x + t * 0.12, y - t * 0.42], [x + t * 0.1, y]], 0)
  p.fill(coat, curve([[x - t * 0.18, y - t * 0.3], [x - t * 0.16, y - t * 0.68], [x, y - t * 0.8], [x + t * 0.16, y - t * 0.68], [x + t * 0.18, y - t * 0.3]], true, 3), 0)
  p.fill(C.skin, oval(x, y - t * 0.88, t * 0.11), 0)
  if (hat) p.fill(hat, [[x - t * 0.26, y - t * 0.9], [x, y - t * 1.1], [x + t * 0.26, y - t * 0.9]], 0)
}

/**
 * It hangs over a little, in three storeys, and the forest on top looks straight down into the water. All the rain of ten thousand years
 * has run down its face and left its colours there.
 */
function cliff(p: Print): void {
  const r = rng(17)
  const green: Green = { shade: '#136b52', mid: '#25966a', light: '#55b76c', sun: LIME }
  const mountain = curve([[-404, 2], [-396, -50], [-374, -104], [-338, -146], [-298, -164], [-262, -178], [-232, -214], [-204, -272], [-160, -322], [-100, -352], [-30, -372],
    [40, -379], [104, -362], [156, -326], [196, -284], [228, -264], [268, -264], [310, -250], [352, -212], [388, -158], [412, -98], [424, -44], [428, 2]], false, 5)
  // The bare face: every edge of it is bitten into by the crowns of the trees round it.
  const RIM: Path = [[214, 4], [228, -44], [244, -78], [232, -118], [238, -156], [212, -190], [204, -226], [176, -250], [146, -252], [118, -238], [92, -250], [70, -286],
    [30, -304], [-6, -298], [-30, -268], [-58, -262], [-84, -284], [-116, -272], [-146, -240], [-162, -206], [-158, -170], [-180, -138], [-192, -104],
    [-180, -66], [-172, -36], [-166, 4]]
  const rim = curve(RIM, false, 5)
  wood(p, mountain, green, 16, 5, 0.62, (y) => crossings(rim, y + (y + 130) * 0.05).map((x, i) => x + (i % 2 ? -11 : 11)))
  const face = crowned(rim, 15, 9)
  const [LIT, WARM, DIM, DARK] = ['#f1e6c8', '#dcc797', '#a9b89f', '#7f957f']
  p.block('#8d9b80', face, 0.4)
  p.inside(face, () => {
    p.block(LIT, face.map(([x, y]) => [x + 5, y + 10] as Pt), 0.4)
    const shade = curve([[84, -330], [52, -280], [96, -222], [112, -176], [66, -122], [84, -72], [130, -30], [122, 6]], false, 6)
    const shade2 = curve([[190, -330], [156, -262], [198, -204], [206, -140], [172, -84], [198, -30], [188, 6]], false, 6)
    // Folds of stone, warm where the sun does not quite get into them.
    const fold = (x: number, y0: number, y1: number, w: number): Pt[] => {
      const b = r() * 6
      const mid = Array.from({ length: 6 }, (_, i): Pt => [x + Math.sin(i * 1.5 + b) * 4, y0 + ((y1 - y0) * i) / 5])
      return curve([...mid, ...mid.map(([a, c], i) => [a + w * Math.sin(((i + 0.4) / 5.8) * Math.PI) * (0.7 + 0.5 * Math.sin(i * 2.3 + b)), c] as Pt).reverse()], true, 3)
    }
    const folds = (from: number, to: number, step: number, y0: number, y1: number, w: number): Pt[] =>
      many(Array.from({ length: Math.floor((to - from) / step) }, (_, i) => fold(from + i * step + r() * step * 0.5, y0 - r() * 24, y1 - r() * 40, w * (0.6 + r() * 0.8))))
    p.fill(WARM, folds(-190, 106, 32, -330, -196, 13), 0).fill(WARM, folds(-190, 106, 34, -206, -96, 14), 0)
    p.fill(DIM, [...shade, [280, 6], [280, -330]], 0).fill('#c3cbae', folds(66, 220, 30, -330, -40, 8), 0).fill(DARK, [...shade2, [280, 6], [280, -330]], 0)

    // The storeys. What has run down each of them begins under the lip of the one above, broad, and ends in a thread.
    const lips = [[-420, 0, 0], [-198, 1.2, 14], [-108, 3.4, 16]] as const
    lips.forEach(([y0, seed, deep], storey) => {
      const lip = (x: number): number => (storey ? y0 + Math.sin(x * 0.031 + seed) * 10 + Math.sin(x * 0.083 + seed * 2) * 4 : -350 + Math.abs(x - 6) * 0.42)
      const run = (n: number, from: number, to: number, w: number, long: number): Pt[] => many(Array.from({ length: n }, (_, i) => {
        const x = from + ((i + r()) / n) * (to - from)
        const [y, h, k, bend] = [lip(x) + deep * 0.5, long * (0.4 + r() * r() * 1.1) * (storey ? 0.62 : 1), w * (0.45 + r() * 0.9), (r() - 0.5) * 7]
        return curve([[x - k, y], [x - k * 0.8 + bend * 0.2, y + h * 0.35], [x - k * 0.2 + bend, y + h * 0.75], [x + bend, y + h], [x + k * 0.3 + bend, y + h * 0.7],
          [x + k * 0.7 + bend * 0.2, y + h * 0.32], [x + k, y]], false, 2)
      }))
      flat(p, '#dcae68', run(8, -180, 230, 6.5, 160))
      flat(p, '#8b9a86', run(16, -186, 240, 4.6, 190))
      flat(p, '#cf9750', run(6, -150, 210, 2.6, 170))
      flat(p, '#fffbee', run(9, -180, 60, 2.2, 170))
      flat(p, '#64776a', run(12, -186, 240, 3.2, 200))
      flat(p, '#3f5449', run(10, -176, 236, 2.1, 210))
      if (!storey) return
      const xs = Array.from({ length: 154 }, (_, i) => -204 + i * 3)
      const gloom = (x: number): number => lip(x) + deep * (0.6 + 0.4 * Math.sin(x * 0.047 + seed * 3)) + Math.sin(x * 0.21) * 2
      p.fill('#6f8374', [...xs.map((x) => [x, lip(x) - 2] as Pt), ...xs.map((x) => [x, gloom(x) + 6] as Pt).reverse()], 0)
      p.fill('#40554a', [...xs.map((x) => [x, lip(x) - 2] as Pt), ...xs.map((x) => [x, lip(x) + (gloom(x) - lip(x)) * 0.62] as Pt).reverse()], 0)
      // The lip itself: light on its upper side, and drops of stone below it, no two alike.
      const hung: number[] = Array(320).fill(0)
      for (let i = 0; i < 37; i++) {
        const [x, w, h] = [4 + i * 12.4 + r() * 8, 3 + r() * 5, 2 + r() ** 3 * 27]
        for (let k = Math.ceil((x - w) / 1.5); k < (x + w) / 1.5; k++) hung[k] = Math.max(hung[k] ?? 0, h * (1 - Math.abs(k * 1.5 - x) / w) ** 1.25)
      }
      const hang = (x: number): number => hung[Math.round((x + 204) / 1.5)] ?? 0
      const shelf = (from: number, to: number): Pt[] => {
        const own = Array.from({ length: Math.round((to - from) / 1.5) + 1 }, (_, i) => from + i * 1.5)
        return [...own.map((x) => [x, lip(x) - 6 - Math.sin(x * 0.11 + seed) * 2.4] as Pt), ...own.map((x) => [x, lip(x) + hang(x)] as Pt).reverse()]
      }
      p.fill('#fdf5de', shelf(-204, 104 - storey * 16), 0).fill('#c0cab0', shelf(104 - storey * 16, 204 - storey * 14), 0).fill('#93a68f', shelf(204 - storey * 14, 252), 0)
    })
    // Over the water it is dark at any hour.
    const brow = curve([[-176, -14], [-166, -52], [-140, -80], [-104, -78], [-72, -96], [-36, -88], [2, -72], [30, -76], [62, -52], [104, -48], [136, -26],
      [172, -20], [186, 6]], false, 6)
    const outer = curve([[-184, -30], [-170, -74], [-146, -94], [-112, -92], [-84, -112], [-46, -108], [-14, -86], [22, -98], [54, -84], [84, -60], [122, -64], [152, -36],
      [190, -30], [206, 6]], false, 6)
    p.fill('#5d7264', [...outer, [-184, 6]], 0).fill('#2c4037', [...brow, [-176, 6]], 0)
  })

  // The same layers come out of the forest again further round, a little of them here and there.
  for (const [x, y, w, light, dark, wash] of [[-300, -104, 104, LIT, DIM, '#dcae68'], [-226, -196, 44, LIT, DIM, '#dcae68'], [318, -168, 86, DIM, DARK, '#b99a62']] as const) {
    const top = Array.from({ length: 15 }, (_, i): Pt => [x - w / 2 + (i / 14) * w, y - Math.sin(((i + 0.6) / 15.2) * Math.PI) ** 0.7 * w * 0.24 - Math.sin(i * 2.4 + x) * 2.4])
    const band: Pt[] = [...top, [x + w / 2, y + 14], [x - w / 2, y + 14]]
    p.fill(light, band, 0).inside(band, () => {
      flat(p, dark, curve([[x + w * 0.2, y - 40], [x + w * 0.1, y - 14], [x + w * 0.24, y + 4], [x + w * 0.16, y + 30], [x + w, y + 30], [x + w, y - 40]], false, 3))
      const drip = (n: number, wide: number, seed: number): Pt[] => many(Array.from({ length: n }, (_, i) => {
        const k = x - w / 2 + ((i + ((seed + i * 0.37) % 1)) / n) * w
        return [[k - wide, y - 40], [k + wide, y - 40], [k + 0.4, y - 6 + ((i * 7 + seed * 9) % 16)]] as Pt[]
      }))
      flat(p, wash, drip(Math.round(w / 24), 2.4, 0.3))
      flat(p, '#64776a', drip(Math.round(w / 13), 1.7, 0.7))
      flat(p, '#3f5449', drip(Math.round(w / 26), 1.1, 0.1))
    })
    const front = curve([[x - w * 0.62, 0], [x - w * 0.5, -24], [x - w * 0.26, -27], [x - w * 0.04, -20], [x + w * 0.2, -27], [x + w * 0.44, -25], [x + w * 0.62, 0]], false, 4)
    p.at(0, y + 26, () => wood(p, front, green, 14, 7, light === LIT ? 2 : -1))
  }

  // Whatever finds a crack grows in it.
  const tufts = [[-136, -204, 1.3], [-108, -205, 0.8], [-20, -192, 1.1], [104, -210, 1.2], [132, -204, 0.7], [-146, -110, 0.9], [40, -116, 1.2], [66, -122, 0.7], [190, -104, 1.1],
    [216, -196, 0.9]] as const
  flat(p, '#0f5f48', many(tufts.flatMap(([x, y, k]) => [oval(x, y - 3, 9 * k, 7 * k), oval(x + 9 * k, y, 7 * k, 5 * k), oval(x - 8 * k, y, 6 * k, 5 * k)])))
  flat(p, '#3fa463', many(tufts.flatMap(([x, y, k]) => [oval(x - 1.4 * k, y - 4.6 * k, 6 * k, 4 * k), oval(x - 9 * k, y - 1.6 * k, 3.8 * k, 3 * k),
    oval(x + 8 * k, y - 1.6 * k, 4.4 * k, 3 * k)])))
  flat(p, LIME, many(tufts.map(([x, y, k]) => oval(x - 3 * k, y - 6.4 * k, 3 * k, 1.8 * k))))
  // Creepers.
  const down = rim.slice(32, 96)
  flat(p, '#1a7a57', many(Array.from({ length: 13 }, (_, i) => {
    const [x, y] = down[Math.floor(((i + r() * 0.6) / 13) * down.length)]!
    const h = 14 + r() * 40
    return [[x - 1.8, y], [x - 1.2, y + h * 0.7], [x + 0.6, y + h], [x + 1.8, y + h * 0.6], [x + 2, y]] as Pt[]
  })))

  // The mouth, and what it is named after: phong is the wind that comes out of it, nha are its teeth.
  p.wash([[0, '#030a09'], [0.7, '#050f0d'], [1, '#0e3d35']], MOUTH, undefined, undefined, 0)
  const roof = MOUTH.slice(5, -5)
  const teeth = (n: number, long: number, wide: number, phase: number): Pt[] => many(Array.from({ length: n }, (_, i) => {
    const x = -138 + ((i + phase + r() * 0.5) / n) * 236
    const [y, h, w] = [on(roof, x) - 5, long * (0.4 + r()), wide * (0.7 + r() * 0.6)]
    return [[x, y - w * 2], [x - w, y], [x - w * 0.3, y + h * 0.55], [x + 0.6, y + h], [x + w * 0.4, y + h * 0.5], [x + w, y]] as Pt[]
  }))
  flat(p, '#2c4037', teeth(19, 17, 5, 0))
  flat(p, '#5f7768', teeth(11, 12, 1.7, 0.4))

  // A sand bank beside it, trees, and those who are still waiting for a boat.
  const trees = (line: readonly Pt[], seed: number): void => wood(p, curve(line, false, 4), { ...green, mid: '#1b8459', shade: '#0d5a49', light: '#45ab62' }, 9.5, seed)
  p.fill('#4d6457', many([[122, 14, 9], [142, 20, 14], [160, 13, 8]].map(([x, w, h]) =>
    curve([[x! - w!, 4], [x! - w! * 0.7, -h! * 0.7], [x!, -h!], [x! + w! * 0.8, -h! * 0.5], [x! + w!, 4]], false, 4))), 0)
    .fill('#a9b89f', many([[118, 7, 7.4], [137, 10, 11.6]].map(([x, w, h]) =>
    curve([[x! - w!, 1], [x! - w! * 0.7, -h! * 0.7], [x!, -h!], [x! + w! * 0.4, -h! * 0.5], [x! + w! * 0.2, 1]], false, 4))), 0)
  trees([[176, -4], [184, -30], [202, -44], [224, -36], [240, -46], [262, -60], [286, -48], [304, -40], [326, -54], [352, -46], [380, -52], [404, -34], [428, -2]], 31)
  const sand = curve([[140, 4], [160, -6], [200, -12], [256, -11], [318, -8], [372, -5], [430, 3]], false, 5)
  p.fill('#f0dfa9', [...sand, [430, 5], [140, 5]], 0).fill('#cfbb82', [...curve([[226, 5], [276, -4], [340, -3], [420, 4]], false, 4)], 0)
  for (const [x, y, t, coat] of [[172, -4, 11, '#ff7b2a'], [179, -4.6, 10.4, '#ff9a3a'], [188, -5, 11.4, '#ff7b2a'], [201, -4, 7.6, '#ffb03a'],
    [224, -5, 11, '#f4f0dc']] as const) soul(p, x, y, t, coat, x === 224 ? '#efdfb6' : undefined)
  trees([[-404, 3], [-396, -28], [-374, -44], [-346, -34], [-322, -50], [-296, -58], [-268, -40], [-246, -48], [-220, -58], [-196, -40], [-176, -26], [-164, 3]], 44)
}

// Boats --------------------------------------------------------------------------------------------------

/** A straight rod. */
const rod = ([x0, y0]: Pt, [x1, y1]: Pt, w: number): Pt[] => {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1
  const [nx, ny] = [((y1 - y0) / long) * (w / 2), (-(x1 - x0) / long) * (w / 2)]
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
}

/**
 * One of the blue boats on its way to the cave: twelve orange jackets in two rows under a flat roof, a number on the bow, a man at the back.
 * `seats` moves the passengers on, so that the next boat has other people in it.
 */
function boat(p: Print, no: string, seats = 0): void {
  const line = 1.2
  const moved = (list: readonly string[]): readonly string[] => [...list.slice(seats), ...list.slice(0, seats)]
  // The colours of it in the water, cut into slices, and the light round it.
  for (const [x, y, w, colour] of [[4, 6, 220, NAVY], [-8, 11, 190, VEST], [16, 15.6, 130, VEST], [-20, 20, 150, BLUE]] as const) p.lens(x, y, w, 2.6, colour, 0.4)
  for (const [x, y, w, a] of [[-140, 3, 50, 0.9], [-84, 8.4, 80, 0.7], [40, 13, 110, 0.5], [126, 2, 30, 0.9]] as const) p.lens(x, y, w, 1.8, '#e4fff2', a)
  // The far row, then the near one.
  const row = (from: number, y: number, vests: readonly string[], hair: readonly string[]): void => {
    vests.forEach((vest, i) => {
      const x = from + i * 21
      p.fill(vest, curve([[x - 8, y + 34], [x - 8, y + 12], [x - 3.4, y + 6.6], [x + 3.4, y + 6.6], [x + 8, y + 12], [x + 8, y + 34]], false, 3), 0)
      p.line([[x, y + 8], [x, y + 20]], 0.9, '#a8481a')
      p.fill(C.skin, oval(x + 0.6, y, 5, 5.6), 0).fill(hair[i]!,
        curve([[x - 5.6, y + 1], [x - 5, y - 5], [x, y - 7.4], [x + 5, y - 5], [x + 5.4, y - 1.6], [x, y - 3]], true, 3), 0)
      if (hair[i] === HAT) p.fill(HAT, [[x - 11, y - 1.6], [x, y - 11], [x + 11, y - 1.6]], 0)
    })
  }
  row(-52, -45, moved(['#e2641f', '#e2641f', '#d98a1f', '#e2641f', '#e2641f', '#e2641f']), moved([C.black, '#4a3325', C.black, C.black, '#7a4a2a', C.black]))
  row(-62, -41, moved([VEST, '#ffb02e', VEST, VEST, '#ff6a2a', VEST]), moved(['#33271f', C.black, HAT, C.black, '#5a3a26', '#e9efe8']))
  // The skipper stands and has his hand on the tiller; his mate sits on the bow and lets his feet hang.
  p.fill('#29414f', [[-104, -16], [-104, -34], [-93, -34], [-92, -16]], 0).fill('#f1ecd8', curve([[-105, -32], [-104, -48], [-98, -52], [-92, -48], [-91, -32]], false, 3), 0)
  p.line([[-96, -46], [-104, -38], [-113, -36]], 3.4, '#f1ecd8').line([[-117, -39], [-104, -34]], 1.6, KEY).line([[-117, -39], [-122, 2]], 1.6, KEY)
  p.fill(C.skin, oval(-97, -57, 4.8, 5.4), 0).fill('#2f6483', curve([[-102.6, -57], [-101, -63], [-95, -64], [-91, -60], [-87, -58.6], [-92, -57.6]], true, 3), 0)
  p.fill('#7a8f5a', curve([[88, -20], [87, -34], [93, -39], [98, -34], [99, -20]], false, 3), 0).line([[95, -22], [103, -20], [104, -9]], 3, '#29414f')
  p.fill(C.skin, oval(94, -44, 4.6, 5), 0).fill(HAT, [[82, -45], [94, -54], [106, -45]], 0)
  // Hull, belly, the white line and the number.
  const rail = curve([[-116, -22], [-94, -17], [-30, -14], [40, -14], [84, -18], [108, -28], [122, -39]])
  const keel = curve([[122, -39], [114, -20], [96, -6], [62, 1], [0, 3], [-60, 2], [-94, -1], [-110, -9], [-116, -22]])
  p.fill(BLUE, [...rail, ...keel], 0).fill(NAVY, [...curve([[-111, -8], [-60, -4], [0, -3], [62, -5], [104, -14]]), ...keel.slice(8, -4)], 0)
  p.line(rail.map(([x, y]) => [x, y + 1.6] as Pt), 2.2, '#f2f7ee').line([...rail, ...keel], line, KEY)
  p.text(no, 78, -8.6, 10.5, '#f6fbf4')
  // Roof and posts.
  p.fill('#e8f4ee', many([-79, -47, -15, 17, 49, 72].map((x) => rod([x, -15], [x, -68], 1.7))), 0)
  const roof = curve([[-90, -66], [-76, -71], [0, -74], [66, -72], [84, -66]], false, 5)
  p.fill(SKY, [...roof, [84, -63], [-90, -63]], 0).fill(BLUE, [[-90, -66.4], [84, -66.4], [82, -61], [-88, -61]], 0)
  p.line([...roof, [82, -61], [-88, -61], [-90, -66]], line, KEY)
  // On the roof of this one, of all places.
  if (no === '28') p.at(-29, -73, () => hooded(p), 0, 0.18)
}

/** They go in one behind the other, by number, and the mountain swallows them. What is left of each is its lamp. */
const QUEUE = curve([[700, 66, 1], [476, 55, 0.84], [318, 41, 0.66], [206, 27, 0.52], [120, 14, 0.42], [48, 5, 0.35], [-10, -1, 0.3],
  [-58, -5, 0.26]].map(([x, y]) => [x!, y!] as Pt), false, 12)
function queue({ g, time }: Live): void {
  const [n, most] = [7, QUEUE.length - 1]
  const path = (points: Path): void => points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  const draw = (colour: string, shapes: readonly Path[]): void => {
    g.fillStyle = colour
    g.beginPath()
    shapes.forEach(path)
    g.fill()
  }
  for (let i = 0; i < n; i++) {
    // The nearest last, so that it covers the others.
    const t = 1 - ((i / n + (((time * 0.0125) % 1) + 1) / n) % 1)
    const at = t * most
    const [a, b] = [QUEUE[Math.floor(at)]!, QUEUE[Math.min(most, Math.floor(at) + 1)]!]
    const [x, y] = [a[0] + (b[0] - a[0]) * (at % 1), a[1] + (b[1] - a[1]) * (at % 1)]
    const s = 0.27 + ((y + 5) / 71) * 0.8
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    g.globalAlpha = 0.3
    draw(NAVY, [oval(4, 5, 74, 5)])
    g.globalAlpha = 0.8
    draw('#eafff4', [[[62, 2], [92, 6], [128, 11], [92, 8]], [[-70, 2], [-96, 6], [-120, 11], [-92, 8]]])
    g.globalAlpha = 1
    draw('#e2641f', [-34, -17, 0, 17, 34].map((d) => [[d - 8, -8], [d - 7, -25], [d + 7, -25], [d + 8, -8]]))
    draw(VEST, [-44, -26, -8, 10, 28, 45].map((d) => [[d - 8, -6], [d - 7, -22], [d + 7, -22], [d + 8, -6]]))
    draw('#5b4030', [-34, -17, 0, 17, 34].map((d) => oval(d, -29, 5)))
    draw(C.skin, [-44, -26, -8, 10, 28, 45].map((d) => oval(d, -26.5, 5)))
    draw('#33271f', [-44, -26, 10, 45].map((d) => oval(d, -29, 5, 3.4)))
    draw('#f1ecd8', [[[64, -8], [64, -34], [74, -34], [74, -8]]])
    draw(C.skin, [oval(69, -39, 5)])
    draw(BLUE, [[[-92, -27], [-80, -16], [-60, -9], [70, -8], [84, -13], [80, 0], [60, 4], [-58, 4], [-78, -4]]])
    draw('#f2f7ee', [[[-90, -25], [-79, -14], [-60, -7.4], [70, -6.4], [84, -11], [84, -13], [70, -8.6], [-60, -9.6], [-80, -17]]])
    draw(SKY, [[[-62, -47], [-50, -52], [48, -52], [60, -47], [58, -43], [-60, -43]],
      ...[-54, -22, 12, 52].map((d): Path => [[d - 1, -8], [d - 1, -45], [d + 1, -45], [d + 1, -8]])])
    // Inside.
    const dark = Math.min(1, Math.max(0, (66 - x) / 74))
    if (dark) {
      g.globalAlpha = dark * 0.96
      draw('#04100e', [[[-96, -30], [-64, -54], [62, -54], [88, -14], [80, 6], [-80, 6]]])
      g.globalAlpha = dark
      draw('#ffd27a', [oval(-78, -24, 5)])
      g.globalAlpha = dark * 0.5
      draw('#ffd27a', [[[-81, 4], [-75, 4], [-76, 26], [-80, 26]]])
    }
    g.restore()
  }
}

// Beside the road ----------------------------------------------------------------------------------------

/** Sleeve and hand. */
function arm(p: Print, path: readonly Pt[], cloth: string, w = 6.4): void {
  const line = curve(path, false, 4)
  const [x, y] = path.at(-1)!
  p.fill(C.black, limb(line, w + 3.4, w + 3), 0).fill(cloth, limb(line, w, w), 0).shape(C.skin, oval(x, y, w * 0.67, w * 0.61), 1.3)
}

/** Nón lá, the palm-leaf hat. The origin is the middle of its rim. */
function nonLa(p: Print, half: number, high: number): void {
  p.shape(HAT, [[-half, 0], [0, -high], [half, 0], [half * 0.4, 2.8], [-half * 0.4, 2.8]], 1.9)
  p.fill('#d8c596', [[half * 0.16, 2.4], [1, 3 - high], [half - 2, 0], [half * 0.4, 2.4]], 0)
  p.lines([0.36, 0.66].map((t): Pt[] => [[-half * t, 1.6 - high * (1 - t)], [0, 3.6 - high * (1 - t)], [half * t, 1.6 - high * (1 - t)]]), 0.7, '#ab9764')
}

/** One slice of khoai deo, orange where the sun comes through it. */
const slice = (x: number, y: number, w: number, h: number, bend: number): Pt[] =>
  curve([[x - w * 0.5, y], [x - w * 0.3 + bend, y - h * 0.5], [x - w * 0.2, y - h], [x + w * 0.4, y - h * 0.94], [x + w * 0.44 + bend, y - h * 0.5],
    [x + w * 0.4, y + h * 0.04]], true, 3)

/**
 * Khoai deo, sweet potato cooked and dried until it bends like a sole. One slice lasts ten kilometres, and she has never yet had to explain
 * that to anybody twice.
 */
function stall(p: Print): void {
  const r = rng(6)
  // Bamboo, not quite straight.
  const pole = (a: Pt, b: Pt, w = 4.4): void => {
    const path = Array.from({ length: 6 }, (_, i): Pt => [a[0] + ((b[0] - a[0]) * i) / 5 + (r() - 0.5) * 0.9, a[1] + ((b[1] - a[1]) * i) / 5 + (r() - 0.5) * 0.9])
    p.fill(C.black, limb(path, w + 3.8, w + 3.2), 0).fill('#c39a58', limb(path, w, w), 0)
  }
  // The board.
  for (const x of [-150, -62]) pole([x, 0], [x + 1, -128], 5)
  p.shape('#f6ecd0', rect(-168, -132, 124, 38, 1.5), 2.2).text('KHOAI DEO', -106, -111.6, 20.4, '#b04a14')
  // She, in the flowered suit in which one goes to market and to bed.
  const [cloth, fold] = ['#9a6bb0', '#6f4488']
  p.at(34, 0, () => {
    p.shape(cloth, curve([[-20, -70], [-21, -96], [-14, -116], [0, -121], [14, -116], [21, -96], [20, -70]], true, 5), 2.2)
    p.line(curve([[0, -119], [1, -96], [0, -72]]), 1.1, fold)
    for (const [x, y] of [[-12, -104], [10, -106], [-8, -88], [13, -90], [4, -98], [-14, -76], [8, -78]] as const) p.fill('#f7e3ef', oval(x, y, 2.3), 0).dot(x, y, 0.8, '#e0a531')
    p.shape(C.skin, rect(-4, -129, 9, 10, 2), 1.3).shape(C.black, oval(0, -139, 12, 12), 0.8)
    p.shape(C.skin, oval(-1.6, -136, 10.4, 11), 1.9).dot(-8, -137, 1.35).dot(-0.6, -137, 1.35).line(curve([[-7.6, -131.6], [-4.4, -129], [-1.2, -131.6]], false, 4), 1.3)
    p.fill(C.pink, oval(-11, -133, 2.2, 1.7), 0).fill(C.pink, oval(3, -133, 2.2, 1.7), 0)
    p.at(-1.4, -143, () => nonLa(p, 32, 26), -0.1)
    p.line(curve([[-12, -141], [-11.6, -131], [-2, -124], [8, -131], [9, -141]], false, 4), 1.1, fold)
    arm(p, [[16, -112], [32, -100], [38, -126]], cloth)
    // As long as an arm. That one is not for sale.
    p.shape('#e8791f', curve([[35, -128], [32, -146], [38, -168], [44, -168], [39, -146], [41, -127]], true, 5), 1.7)
      .line(curve([[36.4, -132], [35, -146], [40, -164]], false, 4), 1.3, '#ffc27a')
  })
  // Rows of it, on a rack that leans toward the sun.
  for (const x of [-34, 118]) pole([x, 0], [x - 2, -52])
  pole([-22, -2], [-24, -84], 3.6)
  pole([104, -2], [104, -84], 3.6)
  const board: Path = [[-46, -40], [130, -40], [114, -86], [-32, -86]]
  p.shape('#d9bd7e', board, 2.2).lines([0.2, 0.4, 0.6, 0.8].map((k): Pt[] => [[-46 + 14 * k, -40 - 46 * k], [130 - 16 * k, -40 - 46 * k]]), 0.9, '#a5823f')
  const [under, body, shine]: Pt[][][] = [[], [], []]
  for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) {
    const k = 0.05 + row * 0.32
    const [x, y] = [-46 + 14 * k + 8 + i * ((176 - 30 * k - 16) / 15), -40 - 46 * k]
    const [w, h, bend] = [6.6 + r() * 1.6, 12.4 + r() * 2.4, (r() - 0.5) * 3.4]
    under.push(slice(x + 1, y + 0.9, w, h, bend))
    body.push(slice(x, y, w, h, bend))
    shine.push(slice(x - w * 0.12, y - h * 0.2, w * 0.26, h * 0.62, bend * 0.5))
  }
  p.fill('#8a3a10', many(under), 0).fill('#e8741d', many(body), 0).fill('#ffb868', many(shine), 0)
  pole([-48, -40], [132, -40], 3.4)
  // A bag of it to take home, or for the next ten kilometres.
  for (const x of [-140, -122, -90]) p.line([[x, -94], [x, -82]], 1.1)
    .shape('#fbf6e4', curve([[x - 7, -80], [x, -84], [x + 7, -80], [x + 8, -58], [x, -55], [x - 8, -58]], true, 4), 1.6)
    .fill('#ec7d22', many([0, 1, 2].map((i) => slice(x - 3.6 + i * 3.8, -60, 3.4, 13, 0.4))), 0)
}

/** Brother and sister, one slice, and no hands. It has been undecided for some time. `pull` is which of the two poses. */
function siblings(p: Print, pull: 0 | 1): void {
  const lean = pull ? 9 : 0
  const child = (side: 1 | -1, shirt: string, dark: string, legs: string, h: number, girl: boolean): void => void p.at(side * 25, 0, () => {
    // Seen from the left of the pair; the other one is its mirror image. The mouth is on the right.
    const [hx, hy] = [-6 - lean, -h + lean * 0.5]
    const hip: Pt = [-2 - lean * 0.2, -h * 0.42]
    for (const foot of [[13, 0], [-1, 0]] as const) {
      p.line([hip, [(hip[0] + foot[0]) / 2 + 2, -h * 0.2], foot], 8, C.black).line([hip, [(hip[0] + foot[0]) / 2 + 2, -h * 0.2], foot], 5, C.skin)
      p.shape('#3e6fa8', curve([[foot[0] - 5, -1.6], [foot[0] + 6, -3], [foot[0] + 10, 0.6], [foot[0] - 5, 1.2]], true, 3), 1.2)
    }
    p.shape(legs, curve(girl ? [[hip[0] - 9, -h * 0.44], [hip[0] + 8, -h * 0.44], [hip[0] + 14, -h * 0.24], [hip[0] - 12, -h * 0.24]]
      : [[hip[0] - 9, -h * 0.46], [hip[0] + 8, -h * 0.46], [hip[0] + 13, -h * 0.25], [hip[0] + 6, -h * 0.23], [hip[0] + 3, -h * 0.32], [hip[0] + 1, -h * 0.23],
      [hip[0] - 7, -h * 0.25]], true, 3), 1.8)
    p.shape(shirt, curve([[hip[0] - 9, -h * 0.4], [hx - 7, hy + 26], [hx - 2, hy + 14], [hx + 7, hy + 15], [hip[0] + 9, -h * 0.4]], true, 4), 1.9)
    // Hands on the back: those are the rules.
    p.line(curve([[hx + 1, hy + 19], [hx - 11, hy + 27], [hip[0] - 9, -h * 0.47]], false, 5), 7.6)
      .line(curve([[hx + 1, hy + 19], [hx - 11, hy + 27], [hip[0] - 9, -h * 0.47]], false, 5), 4.6, shirt).shape(C.skin, oval(hip[0] - 9, -h * 0.46, 3.4), 1.2)
    p.line([[hx - 4, hy + 24], [hip[0] + 5, -h * 0.52]], 1, dark)
    if (girl) p.fill(C.black, curve([[hx - 7, hy - 4], [hx - 20, hy + 2], [hx - 23, hy + 13], [hx - 15, hy + 9], [hx - 7, hy + 5]], true, 4), 0)
      .shape('#ffd23e', oval(hx - 10, hy - 1, 2.6), 1)
    p.fill(C.black, oval(hx - (girl ? 1.8 : 0.6), hy - 1.8, girl ? 11.8 : 10.8, 11.4), 0)
    p.shape(C.skin, curve([[hx - 3, hy - 8], [hx + 6, hy - 8.6], [hx + 9.4, hy - 2], [hx + 10.4, hy + 3], [hx + 6, hy + 9.4], [hx - 2, hy + 9.6], [hx - 6, hy + 2]], true, 4), 1.7)
    p.fill(C.black, curve([[hx - 10, hy - 3], [hx - 7, hy - 11.6], [hx + 3, hy - 12.8], [hx + 9.6, hy - 6], [hx + 3, hy - 6.4], [hx - 3, hy - 2]], true, 4), 0)
    // Eyes shut for the hard part.
    if (pull) p.line(curve([[hx + 2.6, hy - 1.6], [hx + 5, hy + 0.4], [hx + 7.6, hy - 1.4]], false, 3), 1.4)
    else p.dot(hx + 5.4, hy - 1.4, 1.45).line([[hx + 3, hy - 4.4], [hx + 7.4, hy - 4.8]], 1.1)
    p.fill(C.pink, oval(hx + 2.4, hy + 3.4, 2.4, 1.9), 0).line([[hx + 6, hy + 5], [hx + 10, hy + 4]], 1.6)
  }, 0, side === 1 ? -1 : 1, 1)
  child(-1, '#f2c84b', '#b98a1f', '#d1567a', 76, true)
  child(1, '#5fae8d', '#2f7a5e', '#3c4a66', 84, false)
  const [x0, x1, y0, y1] = [-25 + 3.5 - lean, 25 - 3.5 + lean, -76 + 4.6 + lean * 0.5, -84 + 4.6 + lean * 0.5]
  const middle: Pt = [0, (y0 + y1) / 2 + (pull ? 0.6 : 8)]
  const w = pull ? 2.6 : 4.4
  const strip = curve([[x0, y0], middle, [x1, y1]], false, 6)
  p.line(strip, w + 2.8, C.black).line(strip, w, '#ec7d22').line(strip.map(([x, y]) => [x, y - w * 0.2] as Pt), 0.9, '#ffc07a')
}

/** To the boats. The kingfisher has been sitting there since before there was a board. */
function pier(p: Print): void {
  for (const x of [-78, 62]) p.shape('#8b6a48', rod([x, 1], [x, -151], 5.6), 1.9)
  p.shape(BLUE, [[-108, -146], [84, -146], [118, -114], [84, -82], [-108, -82]], 2.4)
  p.fill(NAVY, [[-106, -90], [90, -90], [84, -84], [-106, -84]], 0)
  flat(p, '#cfeaf6', many([rod([-102, -140], [82, -140], 1.4), rod([82, -140], [110, -114], 1.4), rod([110, -114], [82, -88], 1.4), rod([82, -88], [-102, -88], 1.4),
    rod([-102, -88], [-102, -140], 1.4)]))
  p.text('BẾN THUYỀN', -8, -124, 22, '#fbf8ea').text('PHONG NHA', -8, -101, 22, '#fbf8ea')
  p.at(-66, -146, () => {
    p.shape('#1f6f9e', curve([[-6, -2], [-16, 8], [-12, 10], [-2, 1]], true, 3), 1.2)
    p.shape('#f08a3a', curve([[-7, -3], [-6, -14], [2, -20], [8, -14], [7, -4], [0, 0]], true, 4), 1.6)
      .shape('#1fa0b8', curve([[-9, -1], [-10, -12], [-3, -20], [1, -14], [-2, -5]], true, 4), 1.4)
    p.shape('#1fa0b8', curve([[-6, -18], [-5, -28], [4, -31], [11, -27], [11, -20], [3, -17]], true, 4), 1.6).shape(C.black, [[10, -26], [27, -22.6], [10, -20.6]], 1)
    p.fill('#fbf4e2', oval(-1, -20, 3, 2.4), 0).fill('#f08a3a', oval(4, -21, 3.4, 2), 0).dot(6.4, -25, 1.5).dot(6.9, -25.5, 0.5, C.white)
  })
}

/** Two skippers whose number has not come up yet. It had been a quiet day until now. `side` is where the goat is: -1 to the left, 1 to the right. */
function gossip(p: Print, side: -1 | 1): void {
  const sit = (x: number, cloth: string, legs: string): void => void p.at(x, 0, () => {
    // They sit on their life jackets. That is what those are for as well.
    p.shape(VEST, curve([[-19, 0], [-20, -8], [-12, -11], [12, -11], [20, -8], [19, 0]], true, 4), 1.7).line([[-17, -5], [17, -5]], 1.4, '#b8480f')
    p.shape(C.skin, rect(-4, -60, 8, 12, 2), 1.4)
    p.shape(cloth, curve([[-14, -8], [-15, -34], [-13, -48], [-5, -53], [5, -53], [13, -48], [15, -34], [14, -8]], true, 5), 2)
    for (const k of [-1, 1]) {
      const leg = curve([[k * 6, -12], [k * 16, -31], [k * 14, -14], [k * 13, -3]], false, 6)
      p.line(leg, 13).line(leg, 9.4, legs).shape(C.skin, curve([[k * 9, 1], [k * 10, -4], [k * 17, -4], [k * 20, 0.6]], true, 3), 1.3)
    }
  })
  /** `turn` is where the face looks, the eyes go to the goat. */
  const face = (turn: number, open: number): void => {
    p.shape(C.skin, oval(turn * 1.4, 0, 9.4, 10), 1.8)
    for (const k of [-3.8, 3.8]) p.fill('#fbf6ea', oval(turn * 2.6 + k, -1, 2.7, 2.2 + open * 0.8), 0).dot(turn * 2.6 + k + side * 1.2, -0.8, 1.5)
    for (const k of [-6.4, 6.4]) p.fill(C.pink, oval(turn * 2 + k, 3.8, 1.9, 1.5), 0)
  }
  // Her hat hangs down her back, because one cannot whisper with a hat on.
  p.at(-37, -40, () => nonLa(p, 23, 17), -1.15)
  sit(20, '#d9a441', '#3b4a63')
  p.at(22, -64, () => {
    p.fill(C.black, curve([[-11.6, 12], [-12.6, -2], [-8, -12], [0, -14], [8, -12], [12.6, -2], [11.6, 12], [0, 9]], true, 5), 0)
    face(side * 0.7, 1)
    p.fill(C.black, curve([[-10.6, 0], [-9, -10], [0, -13], [9, -10], [10.6, 0], [6, -7], [-3, -7.4]], true, 4), 0)
      .line(curve([[-9.4, -8], [0, -12.6], [9.4, -8]], false, 4), 1.8, '#e0559a')
    p.shape('#8e2f2a', oval(side * 1.9, 5.4, 1.8, 2.3), 0.9)
  }, 0.03)
  arm(p, [[33, -44], [40, -33], [24, -39]], '#d9a441', 5.2)
  arm(p, [[7, -44], [1, -33], [5, -29]], '#d9a441', 5.2)
  sit(-21, '#4f8fae', '#5a4a58')
  p.at(-13, -66, () => {
    p.fill(C.black, oval(-1, -2, 11.4, 11), 0).fill(C.black, oval(-12.4, 2, 5, 5.6), 0)
    face(1, 0)
    p.fill(C.black, curve([[-10.4, 5], [-11, -7], [-2, -13], [7, -11], [11, -4], [4, -7], [-3, -5], [-7, 1]], true, 4), 0).dot(-9.6, -1, 1.8, '#f6e27a')
    p.line(curve([[3.6, 5.4], [6, 4.6], [8.4, 5]], false, 3), 1.5)
  }, 0.16)
  arm(p, [[-34, -44], [-41, -32], [-35, -28]], '#4f8fae', 5.2)
  // Behind her hand, so that nobody hears it but the whole river.
  arm(p, [[-8, -44], [3, -43], [3, -54]], '#4f8fae', 5.2)
  p.shape(C.skin, curve([[0, -52], [-1.6, -62], [1, -67.6], [5.6, -67], [6.6, -58], [5.4, -52]], true, 4), 1.4)
  p.shape(BLUE, rect(-79, -21, 25, 20, 1.5), 1.8).text('41', -66.5, -10.6, 14, '#f8fbf4')
}

/** Something long and round that gets thinner: a bough, a tail. */
const limb = (path: Path, from: number, to: number): Pt[] => {
  const side = (k: 1 | -1): Pt[] => path.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!]
    const d = Math.hypot(bx - ax, by - ay) || 1
    const w = ((from + ((to - from) * i) / (path.length - 1)) / 2) * k
    return [x + ((by - ay) / d) * w, y - ((bx - ax) / d) * w]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** The tree he lives in, near enough to count the leaves. Its lowest bough is just as high as the goat. */
function perch(p: Print): void {
  const r = rng(8)
  const [bark, dim] = ['#c4b494', '#92826a']
  const [dark, leaf, light, sun] = ['#12573f', '#23875a', '#58b862', '#b4e06e']
  const clump = (x: number, y: number, w: number, h: number): void => {
    const n = Math.round(w / 5)
    const round = curve(Array.from({ length: n * 2 }, (_, i): Pt => {
      const a = (i / (n * 2)) * Math.PI * 2
      const k = i % 2 ? 0.94 : 1.03 + r() * 0.05
      return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]
    }), true, 3)
    p.fill(leaf, round, 0).inside(round, () => {
      flat(p, dark, curve([[x + w * 0.5, y - h * 1.1], [x + w * 0.36, y - h * 0.4], [x + w * 0.1, y + h * 0.16], [x - w * 0.4, y + h * 0.5], [x - w * 1.1, y + h * 0.6],
        [x - w * 1.1, y + h * 1.2], [x + w * 1.2, y + h * 1.2], [x + w * 1.2, y - h * 1.1]], false, 4))
      const [lit, bright, dull] = [heap(), heap(), heap()]
      for (let row = 0, ly = y - h; ly < y + h; ly += 10, row++) for (let lx = x - w + (row % 2) * 8.4; lx < x + w; lx += 16.8) {
        const [cx, cy, q] = [lx + (r() - 0.5) * 5, ly + (r() - 0.5) * 4, 8 + r() * 2]
        const t = (cx - x) / w + (cy - y) / h
        crown(t > 0.5 ? dull : r() < 0.42 - t * 0.5 ? bright : lit, cx, cy, q)
      }
      cutOut(p, '#1d7a55', dull)
      cutOut(p, light, lit)
      cutOut(p, sun, bright)
    })
    p.line(round, 2.1, C.black, true)
  }
  clump(72, -432, 66, 40)
  clump(-58, -414, 64, 42)
  const arms = [[curve([[4, -300], [-30, -330], [-60, -352], [-82, -384]]), 9, 5], [curve([[0, -306], [36, -344], [70, -362], [94, -390]]), 9, 5],
    [curve([[-14, -256], [22, -248], [70, -240], [118, -246], [156, -266]], false, 6), 13, 5]] as const
  for (const [path, from, to] of arms) p.shape(bark, limb(path, from, to), 2)
    .fill(dim, limb(path.map(([x, y], i) => [x + 0.6, y + (from + ((to - from) * i) / path.length) * 0.24] as Pt), from * 0.42, to * 0.4), 0)
  const trunk = curve([[-62, 4], [-46, -36], [-40, -120], [-28, -200], [-10, -280], [0, -400], [18, -400], [10, -280], [-6, -196], [-16, -120], [-20, -36], [-4, 4]], false, 5)
  p.shape(bark, trunk, 2.3).fill(dim, curve([[-30, 2], [-27, -40], [-24, -120], [-13, -200], [3, -280], [12, -398], [18, -398], [10, -280], [-6, -196], [-16, -120],
    [-20, -40], [-6, 2]], false, 4), 0)
  p.lines([curve([[-46, -64], [-40, -70], [-35, -67]]), curve([[-38, -150], [-32, -156], [-27, -153]]), curve([[-20, -226], [-14, -231], [-9, -228]])], 1.2, '#6d5d45')
  // Lianas, for getting home by.
  p.line(curve([[-78, -376], [-86, -330], [-74, -290], [-82, -252]]), 2.2, '#3d6b4a').line(curve([[118, -390], [126, -350], [120, -318]]), 1.9, '#3d6b4a')
  clump(-104, -384, 50, 34)
  clump(6, -450, 72, 38)
  clump(118, -396, 58, 36)
  clump(12, -402, 62, 32)
  clump(154, -278, 38, 24)
}

/**
 * A red-shanked douc in the clothes he was born in: grey coat, black breeches, white gloves up to the elbow, maroon stockings and a white
 * beard. He has never seen anybody travel like this. `side` is where the goat is: -1 to the left, 0 in front of him, 1 to the right.
 */
function douc(p: Print, side: -1 | 0 | 1): void {
  const [coat, soft] = ['#98a4a8', '#c3cbc9']
  // Sixty centimetres of tail.
  const tail = curve([[6, -6], [18, 6], [20, 34], [12, 66], [14, 92], [24, 104]], false, 6)
  p.shape('#fbf6ea', limb(tail, 6.4, 3.6), 1.7)
  p.shape(coat, curve([[-17, -2], [-21, -22], [-17, -44], [-9, -56], [9, -56], [17, -44], [21, -22], [17, -2]], true, 5), 2)
  p.fill(soft, curve([[-8, -8], [-10, -26], [-7, -42], [5, -42], [8, -26], [6, -8]], true, 5), 0)
  // Breeches and stockings.
  for (const k of [-1, 1]) {
    p.line(curve([[k * 9, -10], [k * 21, -27], [k * 25, -30]], false, 4), 13.4, '#241f1d').line([[k * 25, -29], [k * 16, 1]], 10.4, C.black)
      .line([[k * 25, -27], [k * 16.6, -2]], 7, '#a8362a').line([[k * 23.4, -24], [k * 16.6, -4]], 1.6, '#cf5f4a')
    p.shape('#241f1d', curve([[k * 11, 3], [k * 12, -3], [k * 20, -3.4], [k * 22, 3], [k * 17, 7]], true, 4), 1.2)
  }
  // Gloves, folded over the knees.
  for (const k of [-1, 1]) {
    p.line(curve([[k * 14, -47], [k * 24, -40], [k * 26, -31]], false, 4), 9, C.black).line(curve([[k * 14, -47], [k * 24, -40], [k * 26, -31]], false, 4), 5.8, coat)
    p.line([[k * 26, -33], [k * 13, -23]], 8.6, C.black).line([[k * 25.4, -32.6], [k * 14, -24]], 5.4, '#fbf6ea').shape('#241f1d', oval(k * 11.4, -22, 4.2, 3.4), 1)
  }
  // The head: beard like a fan, face the colour of an egg yolk, and an opinion.
  p.at(side * 1.6, -66, () => {
    p.shape('#fbf6ea', curve([[-22, 5], [-20, -4], [-12, -9], [12, -9], [20, -4], [22, 5], [14, 12], [7, 17], [0, 21], [-7, 17], [-14, 12]], true, 5), 1.9)
    p.lines([[[-18, 3], [-12, 2]], [[-15, 9], [-9.6, 6.6]], [[18, 3], [12, 2]], [[15, 9], [9.6, 6.6]], [[-5, 16], [-3.4, 12]], [[5, 16], [3.4, 12]]], 0.8, '#b9b6a6')
    p.shape(coat, curve([[-13, -7], [-12, -16], [0, -20], [12, -16], [13, -7], [0, -9]], true, 4), 1.7)
    p.shape('#241f1d', curve([[-12, -6], [-9, -13], [0, -14.6], [9, -13], [12, -6], [0, -8]], true, 4), 1)
    const e = side * 2.6
    p.shape('#ecb45c', curve([[-9.6, -4], [-6, -9], [6, -9], [9.6, -4], [8, 5], [3.6, 10.4], [-3.6, 10.4], [-8, 5]], true, 4), 1.6)
    // Blue eyelids, half down.
    for (const k of [-4.4, 4.4]) p.fill('#fbf6ea', oval(e + k, -1.8, 2.7, 2.2), 0).dot(e + k + side * 0.9, -1.4, 1.5)
      .fill('#8fb4c9', curve([[e + k - 3, -2], [e + k, -5], [e + k + 3, -2]], false, 4), 0).line([[e + k - 3, -2], [e + k + 3, -2]], 0.9)
    p.dot(e - 1.2, 3, 0.6).dot(e + 1.2, 3, 0.6).line(curve([[e - 3, 7.4], [e, 6.6], [e + 3.2, 7]], false, 3), 1.2)
  }, side * 0.1)
}

/**
 * Before one goes in one says good day to whoever lives there. The first skipper of the morning fills the lamp. The biscuits are from a
 * school class, the khoai deo is from somebody who had had enough.
 */
function shrine(p: Print): void {
  // Boulders, moss and ferns round its foot.
  p.shape('#5d7264', curve([[-62, 4], [-58, -16], [-40, -25], [-20, -17], [-14, 4]], false, 5), 2)
    .fill('#90a78d', curve([[-56, 0], [-53, -14], [-40, -21], [-32, -17], [-44, -9], [-46, 0]], true, 4), 0)
  p.shape('#4a5f53', curve([[14, 4], [20, -13], [38, -19], [56, -12], [64, 4]], false, 5), 2)
    .fill('#7f957f', curve([[19, 0], [24, -11], [37, -15], [42, -12], [30, -7], [28, 0]], true, 4), 0)
  // One pillar, a table, and a house for somebody who needs very little room.
  p.shape('#e6dcbd', rect(-14, -62, 28, 64, 1), 2.2).fill('#b9b795', rect(3, -61, 10, 62, 0), 0)
    .fill('#7d9a70', [[-13, 0], [-13, -12], [-6, -16], [0, -7], [8, -13], [13, -9], [13, 0]], 0)
  p.shape('#b5452b', rect(-8, -52, 16, 30, 1), 1.3).line(rect(-5, -49, 10, 24, 0.5), 0.9, '#f1c55a', true)
  p.shape('#f0e6c8', rect(-32, -69, 64, 8, 1.5), 2.2).fill('#c4bd98', rect(6, -66, 25, 4, 0), 0)
  p.shape('#e9b94c', rect(-23, -102, 46, 33, 1), 2.1).fill('#b98a34', rect(12, -101, 10, 31, 0), 0)
  p.shape('#5a1f1a', curve([[-15, -69], [-15, -88], [-9, -96], [0, -98], [9, -96], [15, -88], [15, -69]], false, 5), 1.7)
  p.fill('#f1c55a', rect(-4, -92, 8, 14, 0.5), 0).fill('#8e2f2a', rect(-2, -90, 4, 10, 0), 0)
  // Tiles, and dragons' tails at the corners.
  p.shape('#a8492f', curve([[-44, -99], [-36, -103], [-27, -113], [-20, -120], [20, -120], [27, -113], [36, -103], [44, -99], [34, -97], [-34, -97]], true, 5), 2.2)
  p.fill('#7a3324', curve([[8, -98], [16, -108], [19, -119], [27, -113], [36, -103], [42, -99.4], [34, -98]], true, 4), 0)
    .lines([-24, -14, -4, 6, 16, 26].map((x): Pt[] => [[x * 0.72, -118], [x, -99]]), 1.1, '#5f2418')
  p.shape('#c9694a', rect(-23, -124.4, 46, 5.4, 2), 1.7)
  for (const k of [-1, 1]) p.line(curve([[k * 20, -122], [k * 27, -124], [k * 27, -130], [k * 22, -129]], false, 4), 2.6)
  // The bowl for the incense, and what people have brought.
  p.line([[-1.4, -74], [-3.4, -89]], 1.1, '#a8492f').line([[0.6, -74], [0.6, -91]], 1.1, '#a8492f').line([[2.6, -74], [5, -88]], 1.1, '#a8492f')
  p.shape('#f4f7f2', curve([[-6.4, -76], [-5, -69], [5, -69], [6.4, -76]], false, 4), 1.4).line([[-5, -73], [5, -73]], 1.3, '#2f6fa8')
  p.shape('#f4f7f2', rect(11, -71.4, 20, 2.6, 1), 1.2).shape('#f29a2e', oval(15.6, -75.4, 4), 1.2).shape('#f29a2e', oval(18.8, -81, 3.8), 1.2)
    .line([[18.8, -84.6], [21, -87]], 1.6, '#2f8a4a')
  p.shape('#d3631a', rect(20.6, -74.4, 10, 2.8, 1), 1).shape('#e8791f', rect(21.6, -77, 8.6, 2.6, 1), 1)
  // The oil lamp. It has a flame of its own, see `ember`.
  p.shape('#4e7f8a', curve([[-29, -69], [-28.4, -75], [-20.6, -75], [-20, -69]], false, 4), 1.4)
    .shape('#dff3ee', curve([[-27, -76], [-28.4, -82], [-26, -90], [-23, -90], [-20.6, -82], [-22, -76]], true, 4), 1.2)
  for (const [x, y, k] of [[-50, -14, 1], [48, -9, -1]] as const) p.lines([[0, -34], [-16, -28], [14, -30], [-24, -16], [24, -18]].map(([a, b]) =>
    curve([[x, y], [x + a! * 0.5, y + b! * 0.7], [x + a!, y + b!]], false, 4)), 3.4, C.black)
    .lines([[0, -34], [-16, -28], [14, -30], [-24, -16], [24, -18]].map(([a, b]) => curve([[x, y], [x + a! * 0.5, y + b! * 0.7], [x + a!, y + b!]], false, 4)), 1.7,
    k > 0 ? '#58b862' : '#2f9a62')
}

/** The lamp in it. By day nobody sees it, and then for a second or two there is nothing else. */
function ember({ g, time, past }: Live): void {
  const [night, out] = [dusk(past + SHRINE), 1 - smooth((past + SHRINE - 42) / 1.6)]
  // It is painted over the dark, and the dark is nearer to the eye than the shrine.
  g.translate(past * 10, -17)
  const path = (points: Path): void => points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  const draw = (colour: string, alpha: number, ...shapes: Path[]): void => {
    g.globalAlpha = alpha * out
    g.fillStyle = colour
    g.beginPath()
    shapes.forEach(path)
    g.fill()
  }
  if (night > 0.02) {
    // Three rings of light, as a carver has it, and what they fall on.
    const breath = 1 + Math.sin(time * 7.3) * 0.02 + Math.sin(time * 3.1) * 0.02
    for (const [r, a] of [[104, 0.09], [72, 0.12], [44, 0.18]] as const) draw('#ffc46a', night * a, oval(-22, -84, r * breath, r * breath))
    const lit = night * 0.88
    draw('#6b2a1c', lit, [[-43, -99], [-36, -103], [-27, -113], [-20, -123], [20, -123], [27, -113], [36, -103], [43, -99], [34, -97], [-34, -97]])
    draw('#c9582f', lit, [[-43, -99], [-36, -103], [-27, -113], [-20, -123], [4, -123], [1, -112], [-3, -98], [-34, -97]])
    draw('#8f6429', lit, [[-23, -69], [-23, -97], [23, -97], [23, -69]], [[-32, -61], [-32, -69], [32, -69], [32, -61]], [[-13, -61], [13, -61], [13, -14], [-13, -14]])
    draw('#f6c46a', lit, [[-23, -69], [-23, -97], [-14, -97], [-15, -69]], [[-32, -64], [-32, -69], [31, -69], [28, -65]], [[-13, -61], [-3, -61], [-7, -34], [-13, -16]])
    draw('#54170f', lit, [[-15, -69], [-15, -88], [-9, -95], [0, -97], [9, -95], [15, -88], [15, -69]])
    draw('#b5452b', lit, [[-8, -51], [7, -51], [7, -23], [-8, -23]])
    draw('#ffd879', lit, [[-4, -79], [-4, -92], [4, -92], [4, -79]], [[-6, -76], [-5, -69], [4, -69], [5, -76]], oval(15.6, -75, 3.4), oval(18.8, -80.6, 3.2))
    draw('#5d7a52', lit * 0.7, [[-56, -8], [-52, -19], [-40, -24], [-28, -20], [-42, -17]], [[20, -11], [28, -17], [38, -18], [30, -13]])
  }
  // Incense.
  draw('#ff7a3c', 1, oval(-3.6, -90, 1.3), oval(0.6, -92, 1.3), oval(5.2, -89, 1.3))
  // The flame, and the glass round it.
  const lean = Math.sin(time * 9) * 0.7
  draw('#ffdf8a', 0.35 + night * 0.4, oval(-24.5, -82, 5.4, 9))
  draw('#ff9d2e', 1, curve([[-26.6, -78], [-27 + lean * 0.3, -82], [-24.6 + lean, -88], [-22.4 + lean * 0.3, -82], [-22.6, -78]], true, 4))
  draw('#fff6cf', 1, curve([[-25.6, -78.4], [-25.8, -81], [-24.6 + lean * 0.6, -84.6], [-23.4, -81], [-23.6, -78.4]], true, 3))
  // Smoke goes up as long as there is light to see it by.
  g.globalAlpha = 0.5 * (1 - night) * out
  g.strokeStyle = '#eef7ee'
  g.lineWidth = 1.6
  g.beginPath()
  for (let i = 0; i <= 16; i++) g.lineTo(1 + Math.sin(i * 0.62 - time * 1.5) * i * 0.62, -124 - i * 4.6)
  g.stroke()
}

// Below the road -----------------------------------------------------------------------------------------

/** What he sees on his telephone: a goat, as large as it gets. */
function shot(p: Print, x: number, y: number, w: number, h: number, turn: number): void {
  p.at(x, y, () => {
    p.shape(C.black, rect(-w / 2, -h / 2, w, h, 2), 1.2).fill('#8fdcd2', rect(-w / 2 + 1.4, -h / 2 + 1.4, w - 2.8, h - 2.8, 1), 0)
    const k = Math.min(w / 17, h / 13)
    p.fill('#fffaf0', many([oval(-0.6 * k, 0.6 * k, 4 * k, 2.3 * k), oval(3.8 * k, -2.4 * k, 1.9 * k, 1.5 * k), rect(-3.6 * k, 1.6 * k, 1.1 * k, 3.4 * k, 0),
      rect(1.4 * k, 1.6 * k, 1.1 * k, 3.4 * k, 0)]), 0)
    p.line([[3 * k, -3.6 * k], [2 * k, -5.4 * k]], 0.9, '#8a5a2c')
  }, turn)
}

/**
 * A blue boat with a full load of visitors from the city, going our way. The most famous cave in the country is straight ahead, and every
 * one of them is taking a picture of a goat. So is the man at the back, and that is why he steers with his foot.
 */
function cruise(p: Print): void {
  const ink = C.black
  p.lens(-250, 6, 190, 3, '#dffcf0', 0.8)
  p.lens(60, 10, 380, 3.4, '#dffcf0', 0.5)
  p.lens(292, 4, 90, 3, '#dffcf0', 0.9)
  const rail = curve([[-306, -44], [-270, -36], [-150, -30], [0, -28], [150, -31], [236, -39], [284, -52], [314, -72]])
  const keel = curve([[314, -72], [300, -38], [268, -12], [214, 2], [100, 6], [-100, 6], [-230, 3], [-284, -10], [-306, -44]])
  // The far side of the boat, and the benches.
  const far = rail.map(([x, y]) => [x * 0.97, y - 11 * (1 - (x / 330) ** 2)] as Pt)
  p.fill('#3f94d2', [...far, ...[...rail].reverse()], 0).line(far, 1.8)
  const vest = (x: number, colour: string, dark: string): void => {
    p.shape(colour, curve([[x - 17, -26], [x - 18, -46], [x - 12, -58], [x, -60], [x + 12, -58], [x + 18, -46], [x + 17, -26]], true, 4), 2)
    p.line([[x - 15, -40], [x + 15, -40]], 2.2, dark).fill('#fbf4e2', many([rect(x - 11, -52, 5, 5, 1), rect(x + 6, -52, 5, 5, 1)]), 0)
  }
  /** From behind, both arms up. */
  const from = (x: number, hair: string, sleeve: string, colour: string, dark: string, screen: readonly [number, number, number, number, number], what?: () => void): void => {
    const [sx, sy, w, h, turn] = screen
    for (const k of [-1, 1]) arm(p, [[x + k * 14, -53], [x + k * 21, -64], [x + sx + (k * w) / 2, sy + 3]], sleeve, 4.6)
    shot(p, x + sx, sy, w, h, turn)
    vest(x, colour, dark)
    p.fill(hair, oval(x, -69, 10.6, 11), 0)
    what?.()
  }
  // The skipper, on the box over the engine. The tiller comes round his knee and ends under his toes.
  p.shape('#8a6b4a', rect(-266, -48, 40, 18, 1), 1.8)
  p.shape('#e8e2cd', curve([[-266, -48], [-268, -64], [-260, -76], [-250, -76], [-242, -64], [-240, -48]], true, 4), 2)
  p.shape('#33506a', curve([[-262, -52], [-240, -55], [-226, -68], [-216, -68], [-203, -58], [-207, -50], [-219, -56], [-234, -40], [-260, -40]], true, 4), 2)
  const tiller = curve([[-313, -4], [-309, -44], [-298, -50], [-262, -46], [-226, -46], [-196, -52], [-184, -58]], false, 6)
  p.line(tiller, 5.6, ink).line(tiller, 3, '#e3e6dc').line([[-192, -54], [-184, -58]], 5.6, ink).line([[-192, -54], [-184, -58]], 3.4, '#d9553a')
  p.shape(C.skin, curve([[-207, -59], [-200, -64], [-188, -72], [-183, -70], [-187, -62], [-201, -51]], true, 4), 1.5).line([[-188, -70], [-185.6, -67]], 0.9)
  arm(p, [[-246, -70], [-231, -74], [-227, -83]], '#e8e2cd', 4.6)
  shot(p, -226, -91, 12, 17, 0.12)
  p.shape(C.skin, oval(-256, -85, 9, 9.6), 1.8).fill(C.pink, oval(-252, -81, 2, 1.6), 0).dot(-249.4, -86, 1.3)
    .line(curve([[-252.6, -79.4], [-249.6, -78.4], [-247.6, -80]], false, 3), 1.2)
  p.shape('#4f8a5e', curve([[-266, -86], [-265, -94], [-256, -97.4], [-248, -94], [-245, -89.6], [-237, -88], [-247, -87], [-256, -89]], true, 4), 1.7)

  const [o, od] = [VEST, '#b8480f']
  from(-168, C.black, '#f1ecd8', o, od, [2, -90, 19, 13, 0.06])
  // Her hair is up, for the wind.
  from(-122, '#3a281e', '#e58aa0', '#ffb52e', '#b8760f', [-3, -90, 12, 18, -0.08], () => p.fill('#3a281e', oval(-122, -81, 5.4, 5), 0).dot(-122, -78, 1.6, '#f6e27a'))
  // Grandmother has hers the wrong way round. It will be the best picture of the day.
  for (const k of [-1, 1]) arm(p, [[-72 + k * 13, -53], [-72 + k * 21, -62], [-72 + k * 6, -84]], '#8f7fa6', 4.6)
  p.at(-72, -90, () => p.shape('#3d3a44', rect(-6.4, -9, 12.8, 18, 2.4), 1.4).fill('#16141a', rect(-5, -7.6, 5.4, 6.4, 1.4), 0).dot(-3.2, -5.6, 1.2, '#7fb0c8')
    .dot(-1.6, -3, 1.2, '#7fb0c8').dot(3, -5.6, 1.2, '#fff6cf'), -0.1)
  vest(-72, o, od)
  p.fill('#d9d4c8', oval(-72, -69, 10, 10.6), 0)
  p.at(-72, -71, () => nonLa(p, 22, 15), 0.05)
  // Her granddaughter could say something. She would rather not.
  vest(-26, '#ff9a3c', od)
  p.fill(C.black, curve([[-38, -72], [-34, -83], [-24, -84], [-15, -78], [-14, -62], [-18, -50], [-26, -56], [-36, -60]], true, 4), 0)
  p.shape(C.skin, curve([[-36, -72], [-30, -80], [-20, -78], [-18, -68], [-23, -60], [-32, -60], [-36.6, -65]], true, 4), 1.6)
  p.line(curve([[-34.4, -70.6], [-32.6, -72.4], [-30.8, -70.8]], false, 3), 1.3).line(curve([[-27.6, -70.8], [-25.8, -72.4], [-24, -70.6]], false, 3), 1.3)
    .fill(C.pink, oval(-33.4, -66.6, 1.9, 1.5), 0).fill(C.pink, oval(-23.4, -66.6, 1.9, 1.5), 0)
  arm(p, [[-14, -52], [-10, -60], [-26, -62.4]], '#7fb6c9', 4.4)
  // He is in it too.
  vest(24, o, od)
  arm(p, [[36, -52], [48, -64], [44, -84]], '#f6efda', 4.6)
  p.at(45, -91, () => p.shape('#2c2f38', rect(-6, -8.6, 12, 17.2, 2.2), 1.3).fill('#12131a', rect(-4.6, -7.2, 4.8, 6, 1.2), 0).dot(-2.6, -5.4, 1.1, '#7fb0c8'), 0.16)
  p.fill(C.black, oval(24, -73, 11, 11), 0).shape(C.skin, oval(24, -69.6, 9.4, 10), 1.6)
    .fill(C.black, curve([[14, -72], [16, -83], [27, -85], [35, -78], [33, -73], [24, -78]], true, 4), 0)
  p.fill('#1b1d22', many([oval(20, -71, 3.6, 2.6), oval(28, -71, 3.6, 2.6)]), 0).line([[20, -71.6], [28, -71.6]], 1.2)
    .shape('#fffdf5', curve([[19, -66], [29, -66], [27, -62.4], [21, -62.4]], true, 3), 1)
  arm(p, [[11, -50], [4, -58], [9, -66]], '#f6efda', 4.6)
  p.line([[8, -68], [5.4, -75]], 4, ink).line([[10, -68], [11.6, -75.4]], 4, ink).line([[8, -67], [5.6, -74.4]], 2, C.skin).line([[10, -67], [11.4, -74.6]], 2, C.skin)
  from(76, '#5a3a26', '#cfd9dc', '#ffb52e', '#b8760f', [0, -91, 20, 13, -0.05],
    () => p.shape('#f6efda', curve([[58, -68], [66, -72], [76, -73], [86, -72], [94, -68], [86, -66], [66, -66]], true, 4), 1.5)
    .shape('#f6efda', curve([[67, -70], [68, -80], [76, -82.6], [84, -80], [85, -70]], false, 4), 1.5).line([[67.4, -71.6], [84.8, -71.6]], 2.2, '#4a9a7a'))
  // The youngest has the best seat.
  vest(122, o, od)
  p.fill(C.black, oval(122, -68, 10.4, 11), 0)
  p.at(122, -82, () => {
    p.shape('#ffd23e', curve([[-7, 4], [-8, -4], [0, -8], [8, -4], [7, 4]], true, 3), 1.5)
    for (const k of [-1, 1]) p.line([[k * 6, -3], [k * 13, -12]], 5.4, ink).line([[k * 6, -3], [k * 13, -12]], 3, '#ffd23e').dot(k * 13.6, -13, 2.2, C.skin)
    p.fill(C.black, oval(0, -11, 6.6, 6), 0)
  })
  for (const k of [-1, 1]) arm(p, [[122 + k * 14, -53], [122 + k * 17, -66], [122 + k * 7, -76]], '#7c9a6a', 4.4)
  // One always sleeps through the best part.
  vest(168, '#ff9a3c', od)
  p.at(156, -66, () => {
    p.shape(C.skin, oval(0, 0, 9.6, 9.2), 1.7).fill('#8d8a80', curve([[-9.6, -2], [-6, -9.6], [3, -10.4], [9.6, -5], [9, 2], [4, -5], [-3, -6]], true, 4), 0)
    p.line(curve([[-6.6, 0], [-4.6, 1.4], [-2.8, 0]], false, 3), 1.3).line(curve([[1, 0], [2.8, 1.4], [4.8, 0]], false, 3), 1.3).shape('#8e2f2a', oval(-1.2, 5, 1.8, 2.2), 0.9)
  }, -0.42)
  // The mate on the bow has bought a slice of something, and it will keep him busy as far as the cave.
  p.shape('#33506a', curve([[214, -42], [216, -56], [236, -56], [250, -46], [262, -52], [264, -44], [246, -34], [220, -34]], true, 4), 1.9)
  p.shape('#6f9a62', curve([[212, -44], [210, -60], [217, -71], [228, -71], [234, -60], [233, -46]], true, 4), 2)
  p.shape(C.skin, oval(224, -80, 9, 9.4), 1.7).dot(218.4, -81, 1.3).dot(224.6, -81.4, 1.3).fill(C.pink, oval(227.4, -77, 2, 1.5), 0)
  p.at(225, -86, () => nonLa(p, 21, 13), 0.12)
  p.line(curve([[219, -75], [211, -73], [204, -66]], false, 4), 6, ink).line(curve([[219, -75], [211, -73], [204, -66]], false, 4), 3.4, '#ec7d22')
  arm(p, [[214, -64], [203, -58], [204, -66]], '#6f9a62', 4.4)

  p.fill(BLUE, [...rail, ...keel], 0)
  p.fill(NAVY, [...curve([[-296, -14], [-230, -8], [-100, -5], [100, -5], [214, -9], [294, -30]]), ...keel.slice(9, -5)], 0)
  p.line(rail.map(([x, y]) => [x * 0.996, y + 4.4] as Pt), 3.4, '#f4f8ee').line([...rail, ...keel], 2.3, ink)
  p.text('36', 232, -18, 23, '#f8fbf4')
  p.line([[-313, -2], [-310, -38]], 5.6, ink).line([[-313, -2], [-310, -38]], 3, '#e3e6dc')
}

/** Nobody has switched the flash off, at noon. */
function flash({ g, time }: Live): void {
  for (const [i, [x, y]] of [[-226, -94], [-166, -92], [-125, -94], [45, -96], [76, -92]].entries()) {
    const t = (time * (0.31 + i * 0.037) + i * 0.41) % 1
    if (t > 0.09) continue
    const r = 24 * (1 - t / 0.09)
    g.globalAlpha = 0.45
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(x!, y!, r * 0.55, 0, Math.PI * 2)
    g.fill()
    g.globalAlpha = 1
    g.beginPath()
    for (let k = 0; k < 8; k++) g.lineTo(x! + Math.cos((k / 8) * Math.PI * 2) * (k % 2 ? r * 0.16 : r), y! + Math.sin((k / 8) * Math.PI * 2) * (k % 2 ? r * 0.16 : r))
    g.fill()
  }
}

/** The buffaloes swim to the other bank to graze. What one sees of them is what they need for breathing, and the horns. */
function herd(p: Print): void {
  const [hide, back, horn] = ['#46545a', '#6d7f82', '#dfd5b2']
  const above: Path = [[-320, -100], [320, -100], [320, 1], [-320, 1]]
  /** One of them, swimming to the right. */
  const swim = (x: number, y: number, k: number, tilt: number, old: boolean): void => {
    p.at(x, y, () => {
      p.shape(hide, curve([[-154, 14], [-138, -6], [-104, -13], [-66, -8], [-40, 14]], false, 5), 2).line(curve([[-130, -8], [-104, -12], [-78, -9]], false, 4), 2.2, back)
      p.at(0, 12, () => {
        if (old) p.shape(horn, curve([[6, -34], [12, -50], [2, -66], [-22, -74], [-46, -70], [-22, -64], [-8, -54], [-4, -36]], true, 5), 1.9)
        p.shape(hide, curve([[-42, 9], [-38, -16], [-26, -30], [-4, -35], [18, -31], [38, -24], [54, -21], [61, -13], [57, 9]], false, 5), 2.2)
        p.fill(back, curve([[-24, -28], [-4, -33], [18, -29], [38, -22], [30, -19], [8, -24], [-14, -23]], true, 4), 0)
        p.shape('#c2aea2', curve([[46, 6], [44, -12], [50, -20], [58, -18], [62, -10], [58, 6]], true, 4), 1.5).dot(56, -13, 2.3)
        p.shape(hide, curve([[-18, -27], [-34, -36], [-52, -34], [-46, -24], [-28, -20]], true, 4), 1.8).line(curve([[-24, -26], [-36, -30], [-46, -30]], false, 4), 1.4, '#c98f86')
        // Eyes half shut. This is the best hour of the day.
        p.fill('#fbf4e2', oval(16, -21.4, 4, 2.8), 0).dot(17, -20.8, 2.2).line(curve([[10, -22.6], [16, -24.4], [22, -21.8]], false, 4), 2.4)
        if (old) p.shape(horn, curve([[-8, -33], [-8, -48], [-24, -62], [-52, -66], [-76, -58], [-48, -56], [-30, -48], [-22, -31]], true, 5), 2)
          .line(curve([[-18, -40], [-30, -52], [-52, -61]], false, 4), 1.2, '#a69a74')
        else p.shape(horn, curve([[-6, -33], [-8, -44], [-16, -46], [-14, -32]], true, 4), 1.6)
      }, tilt)
    }, 0, k)
  }
  // Whoever looks after buffaloes gets across for nothing. His sandals stay dry too.
  const boy = (): void => void p.at(-232, 5, () => {
    p.line(curve([[14, -8], [36, -14], [62, -9]], false, 4), 7.4).line(curve([[14, -8], [36, -14], [62, -9]], false, 4), 4.4, C.skin)
    p.shape(C.skin, curve([[-18, 8], [-14, -7], [0, -12], [14, -7], [18, 8]], false, 4), 1.8)
    p.fill(C.black, oval(-1, -25, 12.6, 12.4), 0).shape(C.skin, oval(1.4, -22.4, 10.4, 11), 1.8)
      .fill(C.black, curve([[-10, -24], [-8, -35], [3, -38], [12, -31], [11, -26], [2, -31]], true, 4), 0)
    p.dot(1.6, -23.4, 1.5).dot(8.6, -23.4, 1.5).line(curve([[1, -17.6], [5, -15.4], [9, -17.8]], false, 4), 1.4).fill(C.pink, oval(-3, -19, 2.4, 1.8), 0)
    p.shape('#e2563c', curve([[-16, -37], [-2, -41], [14, -38], [14, -35], [-14, -34]], true, 4), 1.4)
      .shape('#e2563c', curve([[-12, -42], [2, -45.6], [17, -42], [16, -39], [-11, -39]], true, 4), 1.4)
  })
  p.inside(above, () => {
    swim(200, 0, 1, -0.1, true)
    swim(14, 0, 1, -0.06, true)
    // The calf rests its chin where it has always rested it.
    swim(-128, -4, 0.66, -0.2, false)
    boy()
    // An egret who does not like to get its feet wet, and has something to look at.
    p.at(104, -13, () => {
      p.line([[-3, 1], [-2, -13]], 1.8, '#5b4c22').line([[3, 1], [2, -13]], 1.8, '#5b4c22')
      p.shape('#fffdf4', curve([[-20, -10], [-10, -19], [4, -22], [10, -16], [6, -10], [-6, -8]], true, 5), 1.7)
      p.shape('#fffdf4', curve([[4, -20], [11, -30], [6, -40], [10, -47], [17, -46], [18, -40], [13, -37], [16, -28], [10, -16]], true, 5), 1.6)
        .shape('#f0b32e', [[17, -45], [31, -43], [17, -40.4]], 1).dot(13.6, -43, 1.2)
    })
  })
  for (const [x, w] of [[222, 176], [36, 190], [-110, 130], [-234, 78]] as const) p.lens(x, 1.6, w, 3, '#e6fff4', 0.95).lens(x - w * 0.3, 8, w * 1.1, 2.6, '#d8fbea', 0.6)
}

// Riding in ----------------------------------------------------------------------------------------------

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}
/** How dark it is, by the metre in the middle of the page. */
const dusk = (at: number): number => smooth((at - 36.9) / 3.1)
/** The same for the road, which only knows its colours: `gloom` comes before it in every picture and leaves word here. */
let night = 0
/** Where the shrine stands: the last thing one can still see. */
const SHRINE = 39.3

/** One curtain of stone: where it begins, its colour, and the light on whatever of it looks back at the day. */
type Curtain = readonly [from: number, rock: string, rim: string]

/**
 * The roof of the mountain, as it looks to somebody who rides in under it: curtain behind curtain, each darker than the one before. They hang
 * from the top edge of the page, come down to the right in teeth, and turn into a wall. All to the right of that is inside.
 */
function vault(p: Print, w: number, deep: number, seed: number, long: number, curtains: readonly Curtain[], vines?: string): void {
  const r = rng(seed)
  const right = w / 2 + 8
  curtains.forEach(([from, rock, rim], layer) => {
    const wide = 330 + r() * 40
    const bones = curve([[0, -40], [0.12, 6], [0.34, 44], [0.62, 92], [0.84, 170], [1, 300]].map(([x, y]) => [from + x! * wide, y! * (0.9 + r() * 0.2)] as Pt), false, 6)
    // Thick ones, and thin ones between them.
    const teeth: { x: number; w: number; h: number }[] = []
    for (let x = from + 6; x < from + wide;) {
      const big = r() < 0.36
      const half = big ? 22 + r() * 20 : 7 + r() * 9
      teeth.push({ x: x + half, w: half, h: long * (big ? 0.55 + r() * 0.6 : 0.12 + r() * 0.4) })
      x += half * (1.1 + r() * 0.8)
    }
    const line: Pt[] = [[from - 3, -40]]
    for (let x = from; x < from + wide; x += 3) line.push([x,
      on(bones, x) + teeth.reduce((m, t) => Math.max(m, Math.abs(x - t.x) < t.w ? t.h * (1 - Math.abs(x - t.x) / t.w) ** 1.7 : 0), 0)])
    const [x0, y0] = bones.at(-1)!
    for (let y = y0; y < deep + 30; y += 16) line.push([x0 + Math.sin((y - y0) * 0.013 + layer) * 26 * smooth((y - y0) / 80) + Math.sin(y * 0.047 + seed) * 7, y])
    const shape: Pt[] = [...line, [right, deep + 30], [right, -40]]
    p.fill(rim, shape, 0).inside(shape, () => p.block(rock, shape.map(([x, y], i) => (i < line.length ? [x + 8 + Math.sin(y * 0.03) * 3, y - 2] : [x, y]) as Pt), 0.2))
    if (layer || !vines) return
    // Whatever still wants to be green hangs over the edge and looks out.
    const hang = teeth.filter((_, i) => i % 3 === 0).map((t) => ({ x: t.x - t.w * 0.8, y: on(bones, t.x - t.w * 0.8) - 6, h: 50 + r() * 130 }))
    flat(p, vines, many(hang.flatMap(({ x, y, h }) => [
      [[x - 1.6, y], [x - 0.8, y + h * 0.6], [x + 0.4, y + h], [x + 1.4, y + h * 0.6], [x + 1.8, y]] as Pt[],
      ...Array.from({ length: Math.floor(h / 12) }, (_, i): Pt[] => {
        const [ly, k] = [y + 10 + i * 12, (i % 2 ? 1 : -1) * (1 - (i * 6) / h)]
        return [[x, ly], [x + k * 5, ly - 4], [x + k * 13, ly + 2], [x + k * 5, ly + 4.6]]
      }),
    ])))
  })
}

/** Stone that grows the other way, drop by drop, right in front of the eye. */
function spikes(p: Print): void {
  const r = rng(5)
  // Each like a candle that has burnt for ten thousand years: round on top, and thicker wherever it once stood still for a while.
  for (const [x, half, h] of [[-133, 15, 40], [118, 20, 74], [-96, 22, 84], [142, 13, 34], [52, 24, 60], [6, 17, 42], [-38, 27, 105]] as const) {
    const knots = Array.from({ length: 3 }, (_, i) => 0.24 + i * 0.24 + r() * 0.1)
    const wide = (t: number, k: number): number => half * (0.52 + 0.7 * (1 - t) ** 4 - t * 0.12) * Math.sqrt(1 - t ** 12) * (1
      + knots.reduce((m, q, i) => m + (0.14 + (i % 2 === (k > 0 ? 1 : 0) ? 0.12 : 0)) * Math.exp(-(((t - q) / 0.05) ** 2)), 0))
    const side = (k: 1 | -1): Pt[] => Array.from({ length: 27 }, (_, i) => [x + k * wide(i / 26, k), 10 - (i / 26) * (h + 10)] as Pt)
    const [left, right] = [side(-1), side(1).reverse()]
    p.fill('#0b1f1b', [...left, ...right], 0)
    // Light from where we have come from, down one side, thin where the stone draws in.
    const lit = left.slice(3, 25)
    p.fill('#2f6e5d', [...lit, ...lit.map(([a, b], i) => [a + half * 0.22 * Math.sin(((i + 2) / 25) * Math.PI) ** 0.6, b] as Pt).reverse()], 0)
    for (const q of knots) p.fill('#1b463b', curve([[x - wide(q, -1) * 0.5, 12 - q * (h + 10)], [x + wide(q, 1) * 0.1, 15 - q * (h + 10)],
      [x + wide(q, 1) * 0.7, 11 - q * (h + 10)], [x + wide(q, 1) * 0.1, 17 - q * (h + 10)]], true, 3), 0)
  }
}

/** Ears of an elephant, wet from the river, on this side of the road where nobody has ever cut anything. */
function ears(p: Print): void {
  const leaf = (x: number, y: number, long: number, turn: number): void => {
    p.line(curve([[x * 0.5, 16], [x * 0.72, y * 0.4], [x, y]], false, 6), 6.4).line(curve([[x * 0.5, 16], [x * 0.72, y * 0.4], [x, y]], false, 6), 3.4, '#5fb45c')
    p.at(x, y, () => {
      const half: Path = [[0.1, 0.17], [0.24, 0.27], [0.39, 0.15], [0.46, -0.1], [0.4, -0.42], [0.22, -0.76], [0, -1.04]]
      const side = (k: 1 | -1): Pt[] => half.map(([a, b]) => [a * long * k, b * long])
      const all = curve([[0, 0], ...side(1), ...side(-1).reverse().slice(1)], true, 5)
      p.fill('#25955e', all, 0).inside(all, () => {
        flat(p, '#0f684c', [[0, 0.02 * long], [long, long * 0.5], [long, -long * 1.2], [0, -long * 1.2]])
        const veins = [-0.02, -0.24, -0.46, -0.66].flatMap((q, i) =>
          [-1, 1].map((k): Pt[] => curve([[0, q * long], [k * long * (0.22 - i * 0.03), (q - 0.06) * long],
          [k * long * (0.44 - i * 0.05), (q - 0.03 - i * 0.05) * long]], false, 3)))
        p.lines(veins, 1.5, '#4fb768').line([[0, 0], [0, -long]], 2.2, '#a9e08a')
      })
      p.line(all, 2.3, C.black, true)
    }, turn)
  }
  leaf(-104, -22, 50, -1.05)
  leaf(112, -20, 46, 1.1)
  leaf(12, -34, 62, 0.16)
  leaf(-54, -26, 62, -0.5)
  leaf(66, -24, 58, 0.62)
}

/** What the roof does not hide the dark does, until the light of the next place comes up in it. Fixed to the page; `past` tells where we are. */
function gloom({ g, past }: Live): void {
  night = dusk(past + 42)
  const strength = night * (1 - smooth((past - 1.2) / 2.8))
  if (strength < 0.01) return
  // The day stays longest on the left, where we have come from.
  const brush = g.createLinearGradient(-640, 0, 420, 0)
  const veil = (k: number): string => '#081512' + Math.round(Math.min(1, strength * k) * 255).toString(16).padStart(2, '0')
  brush.addColorStop(0, veil(0.8 + strength * 0.2))
  brush.addColorStop(0.5, veil(1.1))
  brush.addColorStop(1, veil(1.5))
  g.fillStyle = brush
  g.fillRect(-800, -10, 1600, 1400)
}

/** The ground stays where it is: a metre of it is in the sun or it is not. And when the page goes dark, it goes dark with it. */
function shaded({ g, w, top, foot, at, x }: Field, colour: string): void {
  const all = dusk(at) * 0.7
  if (all > 0.01) {
    g.globalAlpha = all
    g.fillStyle = colour
    g.fillRect(0, top - 40, w, foot - top + 60)
    g.globalAlpha = 1
  }
  const [from, to] = [x(34.6, 1), x(40.2, 1)]
  if (from > w) return
  const brush = g.createLinearGradient(from, 0, to, 0)
  for (const [q, a] of [[0, '00'], [0.35, '58'], [0.75, 'd0'], [1, 'ff']] as const) brush.addColorStop(q, colour + a)
  g.fillStyle = brush
  g.fillRect(from, top - 40, w - from + 4, foot - top + 60)
}

const speck = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}

/** The river in front of us: cuts of light and of deep green, fewer and longer toward the foot of the page, and then the shadow of the mountain. */
function jade(f: Field): void {
  const { g, w, foot, time } = f
  for (const [mine, colour, alpha] of [[0, '#1f8f7e', 0.9], [1, '#d4fff0', 0.9]] as const) {
    g.fillStyle = colour
    g.globalAlpha = alpha
    g.beginPath()
    for (let row = 0; row < 9; row++) {
      const depth = 1.36 + row * 0.27
      if (f.y(depth) > foot + 8) break
      const reach = w / 2 / f.m(depth) + 2
      for (let n = Math.floor((f.at - reach) / 1.7); n <= (f.at + reach) / 1.7; n++) {
        if (speck(n * 3.3 + row * 17) < 0.3 || (speck(n * 7.7 + row * 29) < 0.36 ? 1 : 0) !== mine) continue
        const [x, y] = [f.x((n + speck(n + row * 31)) * 1.7, depth) + Math.sin(time * 0.8 + n + row) * f.m(1) * 0.03, f.y(depth + (speck(n * 5 + row) - 0.5) * 0.22)]
        const [half, thick] = [(0.1 + speck(n * 9 + row) * 0.34) * f.m(1), 0.9 + f.m(1) * 0.014]
        g.moveTo(x - half, y)
        g.quadraticCurveTo(x, y - thick, x + half, y)
        g.quadraticCurveTo(x, y + thick, x - half, y)
      }
    }
    g.fill()
  }
  g.globalAlpha = 1
  shaded(f, '#04110f')
}

/** A strip of the bank between the road and the river, bright with sand where the water has been. */
function verge(f: Field): void {
  const { g, w, foot } = f
  const edge = (at: number): number => 0.852 + Math.sin(at * 1.21) * 0.011 + Math.sin(at * 2.93 + 1) * 0.007
  const strip = (colour: string, drop: number): void => {
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(-4, foot + 2)
    for (let x = -4; x <= w + 14; x += 14) g.lineTo(x, f.y(edge(f.at + (x - w / 2) / f.m(0.86))) + drop)
    g.lineTo(w + 14, foot + 2)
    g.fill()
  }
  strip('#2a8b78', -f.m(1) * 0.012)
  strip('#f0e2a8', f.m(1) * 0.012)
  strip('#86c25e', f.m(1) * 0.04)
  strip('#5fa552', f.m(1) * 0.115)
}

/** They live in the roof of the cave by the ten thousand. At noon a few of them come out to see what the weather is like. */
function swifts({ g, time }: Live): void {
  g.fillStyle = '#173f3a'
  g.beginPath()
  for (let i = 0; i < 11; i++) {
    const a = time * (0.42 + speck(i) * 0.4) * (i % 3 ? 1 : -1) + i * 2.1
    const [x, y] = [-60 + speck(i + 7) * 170 + Math.cos(a) * (46 + speck(i + 3) * 60), -118 - speck(i + 19) * 170 + Math.sin(a * 1.31 + i) * 34]
    const [k, turn] = [4.4 + speck(i + 31) * 2.4, Math.cos(a * 1.31 + i) * 0.5]
    const flap = 0.4 + 0.5 * Math.abs(Math.sin(time * 6 + i))
    const at = (px: number, py: number): Pt => [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)]
    g.moveTo(...at(-k * 1.5, -k * flap))
    g.quadraticCurveTo(...at(-k * 0.5, -k * 0.5), ...at(0, k * 0.1))
    g.quadraticCurveTo(...at(k * 0.5, -k * 0.5), ...at(k * 1.5, -k * flap))
    g.quadraticCurveTo(...at(k * 0.5, k * 0.1), ...at(0, k * 0.5))
    g.quadraticCurveTo(...at(-k * 0.5, k * 0.1), ...at(-k * 1.5, -k * flap))
  }
  g.fill()
}

export const land: Land = {
  light: {
    sky: [[0, '#0d5870'], [0.28, '#22879a'], [0.6, '#90dccb'], [1, HAZE]],
    haze: HAZE,
    tint: '#ffffff',
    dark: 0,
  },
  cuts: {
    far: {
      w: 1720, h: 270, sharp: 0.4,
      draw(p) {
        const hills = [[-790, 250, 170], [-610, 230, 214], [-440, 220, 178], [-250, 250, 226], [-60, 220, 190], [130, 240, 176], [330, 230, 216], [520, 250, 240], [700, 230, 190],
          [830, 200, 160]] as const
        for (const [i, [x, w, h]] of hills.entries()) if (i % 2) soft(p, egg(x, w * 1.2, h, 0.5), '#b9ead2', '#a3dec7', i)
        for (const [i, [x, w, h]] of hills.entries()) if (!(i % 2)) soft(p, egg(x, w * 1.2, h, -0.4), '#a8e0c8', '#8fd3ba', i)
      },
    },
    middle: {
      w: 640, h: 236, sharp: 0.75,
      draw(p) {
        const green: Green = { shade: '#4aa689', mid: '#66bf97', light: '#8dd6a8', sun: '#cdeb94' }
        wood(p, egg(-176, 236, 172, 0.4), green, 15, 21)
        wood(p, egg(182, 250, 196, -0.3), green, 15, 22)
        wood(p, egg(8, 236, 222, 0.2), green, 15, 23)
        p.wash([[0, '#cdf4d600'], [1, '#cdf4d6']], [[-320, -64], [320, -64], [320, 3], [-320, 3]], undefined, undefined, 0)
      },
    },
    cliff: { w: 870, h: 394, draw: cliff },
    front: {
      w: 460, h: 262, sharp: 0.85,
      draw(p) {
        const green: Green = { shade: '#126a50', mid: EMERALD, light: '#46ad63', sun: LIME }
        wood(p, egg(112, 210, 178), green, 17, 3)
        wood(p, egg(-70, 260, 240, -0.4), green, 17, 8)
      },
    },
    boat: { w: 262, h: 104, under: 24, draw: (p) => boat(p, '28') },
    next: { w: 262, h: 78, under: 24, draw: (p) => boat(p, '29', 4) },
    stall: { w: 316, h: 176, draw: (p) => p.at(18, 0, () => stall(p)) },
    tug0: { w: 108, h: 98, draw: (p) => siblings(p, 0) },
    tug1: { w: 108, h: 98, draw: (p) => siblings(p, 1) },
    pier: { w: 240, h: 180, draw: pier },
    gossip0: { w: 164, h: 90, draw: (p) => gossip(p, -1) },
    gossip1: { w: 164, h: 90, draw: (p) => gossip(p, 1) },
    perch: { w: 400, h: 496, sharp: 0.85, draw: perch },
    douc0: { w: 64, h: 92, under: 110, draw: (p) => douc(p, -1) },
    douc1: { w: 64, h: 92, under: 110, draw: (p) => douc(p, 0) },
    douc2: { w: 64, h: 92, under: 110, draw: (p) => douc(p, 1) },
    lip: { w: 630, h: 8, under: 660, sharp: 0.5, draw: (p) => vault(p, 630, 660, 4, 120, [[-303, '#4c9a7e', '#a9dfae'], [-153, '#3a8169', '#62b08e']], '#2f9a62') },
    roof: { w: 720, h: 8, under: 1060, sharp: 0.4, draw: (p) => vault(p, 720, 1060, 7, 170, [[-332, '#255b4d', '#4f9d82'], [-140, '#1c483d', '#2f6d5b']], '#2b7f59') },
    dark: { w: 960, h: 8, under: 1060, sharp: 0.32, draw: (p) =>
      vault(p, 960, 1060, 11, 200, [[-452, '#0f2a24', '#245a4c'], [-250, '#0b1f1b', '#173b33'], [-60, '#081613', '#0f2a24']]) },
    shrine: { w: 136, h: 134, draw: shrine },
    spikes: { w: 312, h: 110, under: 14, sharp: 0.8, draw: spikes },
    ears: { w: 330, h: 104, under: 16, draw: ears },
    cruise: { w: 650, h: 102, under: 18, draw: cruise },
    herd: { w: 620, h: 82, under: 16, draw: herd },
  },
  plain: { wash: [[0, '#cdf4d6'], [0.35, '#84dfbd'], [1, '#38b298']], marks: 'lens', ink: '#2c9c84', shine: '#e4fff0', paint: verge },
  bank: { deep: 30, wash: [[0, '#8fbf62'], [1, '#4f9458']], marks: 'grass', ink: '#2f6f45', shine: '#d4e88a', paint: (f) => shaded(f, '#0a1815') },
  near: { wash: [[0, '#6fd6b4'], [0.26, '#36ab92'], [0.52, '#148071'], [1, '#07544c']], marks: 'none', ink: '#1f8f7e', mirror: 0.35, level: true, paint: jade },
  // It ends in the colours it has inside the mountain.
  road: {
    get tar() { return blend('#959787', '#1a2522', night) },
    get edge() { return blend('#6c6f60', '#0a110f', night) },
    get line() { return blend('#eeead0', '#1a2522', night) },
  },
  lay({ put, live }) {
    put('far', 21, 0.03)
    put('middle', 21, 0.044, { dx: -5.6, mirror: 0.3 })
    put('middle', 21, 0.045, { dx: -1.8, size: 0.9, flip: true, mirror: 0.3 })
    put('middle', 21, 0.044, { dx: 6.2, size: 0.96, mirror: 0.3 })
    put('cliff', 21, 0.055, { across: 0.17, mirror: 0.42 })
    live(21, 0.0553, queue, { across: 0.17 })
    live(21, 0.0554, swifts, { across: 0.17 })
    put('front', 21, 0.07, { dx: -5.2, mirror: 0.4 })
    // This one stands behind the boats that wait.
    put('front', 21, 0.0552, { dx: 6.9, flip: true, mirror: 0.4 })
    put('next', 8.5, 0.74, { rides: 0.35, size: 0.76, moves: 'float' })
    put('boat', 24, 0.74, { rides: 0.35, size: 0.76, moves: 'float' })

    put('stall', 8.6, 0.9)
    put('tug0', 11.2, 0.92, { turns: ['tug1'], every: 1.1 })
    put('pier', 15.4, 0.89)
    put('gossip0', 15.4, 0.895, { dx: -0.08, when: [-99, 2] })
    put('gossip1', 15.4, 0.895, { dx: -0.08, when: [2, 99] })
    put('perch', 21.8, 0.89)
    for (const [i, when] of ([[-99, 1.2], [1.2, 3.4], [3.4, 99]] as const).entries()) put(`douc${i}`, 21.8, 0.891, { dx: 0.66, up: 2.51, when })

    put('lip', 40, 0.8, { hang: true, reach: -0.4, dx: -1.09 })
    put('roof', 42.7, 0.88, { hang: true, reach: -0.4, dx: -1.8, when: [-99, 0] })
    put('shrine', SHRINE, 0.9)
    put('dark', 43.1, 0.97, { hang: true, reach: -0.3, when: [-99, -0.4] })
    live(42, 1, gloom, { hang: true, rides: 1 })
    live(SHRINE, 1, ember)

    // Well past the little bridge that the road has somewhere before metre 17: it would dig its ditch right through them.
    put('cruise', 20.4, 1.72, { rides: 0.3, mirror: 0.28, moves: 'float' })
    live(20.4, 1.721, flash, { rides: 0.3, moves: 'float' })
    put('herd', 29.5, 1.62, { rides: 0.25 })
    put('ears', 3.4, 2, { foot: true })
    put('ears', 24.9, 2, { foot: true, flip: true, size: 0.94 })
    put('spikes', 37.6, 2, { foot: true })
    put('spikes', 40.2, 2, { foot: true, size: 0.84 })
  },
}
