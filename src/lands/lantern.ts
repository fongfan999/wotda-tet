import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Lamp, Land } from './land.ts'
import { arm, bough, bunch, dress, facing, hand, leafHat, palm, person, pole, shoe, side, stool, tube, type Body } from './mai.ts'

/**
 * Hội An, from sunset to dark. No motorbike may go in under the lanterns at this hour, so we ride along the islet across the water and see all of it
 * at once, and then once more in the river.
 */

const TINT = '#c8a4b8'
/** A colour as you see it in the end. */
const dusk = (seen: string): string => unmix(seen, TINT)
const KEY = '#2b161f'
const SILK = { red: '#ff4a30', yellow: '#ffc02e', orange: '#ff7a2a', pink: '#e83e7a', sky: '#4ab4d4', violet: '#8f5ad8' } as const
type Silk = keyof typeof SILK
const WARM = '#ffc66a'

// Tools ------------------------------------------------------------------------------------------

/** Two flat tones. The light comes from the left, and where it ends it ends in a curve. */
function two(p: Print, shape: Path, lit: string, shade: string, at = 0.62, rows = 0.35): void {
  const [xs, ys] = [shape.map((q) => q[0]), shape.map((q) => q[1])]
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const [x, w, h] = [l + (r - l) * at, r - l, b - t]
  const edge = curve([[x + w * 0.05, t - 4], [x - w * 0.03, t + h * 0.34], [x + w * 0.045, t + h * 0.7], [x, b + 4]], false, 5)
  p.block(lit, shape, rows)
  p.inside(shape, () => p.block(shade, [...edge, [r + 9, b + 9], [r + 9, t - 9]], rows))
}
const strip = (path: Path, w: number): Pt[] => bough(path, w, w)
const strips = (paths: readonly Path[], w: number): Pt[] => bunch(paths.map((path) => strip(path, w)))
/** The same smooth shape a little larger all round. Printed black underneath it is an outline. */
function grown(path: Path, by: number): Pt[] {
  const turn = Math.sign(path.reduce((sum, [x, y], i) => { const [a, b] = path[(i + 1) % path.length]!; return sum + x * b - a * y }, 0))
  return path.map(([x, y], i): Pt => {
    const [a, b] = [path[(i + path.length - 1) % path.length]!, path[(i + 1) % path.length]!]
    const k = (by * turn * (1 + 0.22 * Math.sin(i * 1.9))) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)
    return [x + (b[1] - a[1]) * k, y - (b[0] - a[0]) * k]
  })
}

// Silk -------------------------------------------------------------------------------------------

type Shape = 'ball' | 'garlic' | 'diamond' | 'pumpkin' | 'tube'
/** Half the outline of each, from the upper cap to the lower one, a metre high. */
const SHAPES: Record<Shape, { half: Path; high: number; w: number }> = {
  ball: { half: [[9, 0], [23, 6], [31, 24], [31, 34], [23, 52], [9, 58]], high: 58, w: 72 },
  garlic: { half: [[6, 0], [8, 9], [20, 24], [31, 42], [28, 56], [16, 66], [8, 68]], high: 68, w: 72 },
  diamond: { half: [[7, 0], [15, 15], [27, 38], [27, 42], [15, 65], [7, 80]], high: 80, w: 64 },
  pumpkin: { half: [[10, 0], [28, 4], [38, 17], [38, 25], [28, 38], [10, 42]], high: 42, w: 86 },
  tube: { half: [[8, 0], [17, 7], [20, 20], [20, 54], [17, 67], [8, 74]], high: 74, w: 50 },
}

/** Silk on a cage of split bamboo. It hangs from (0, 0). Ribs, a black cap at both ends, a tassel half as long as itself, and the light low in its belly. */
function lantern(p: Print, shape: Shape, silk: string, lit: boolean, cord = 12, bold = 0): void {
  const { half, high } = SHAPES[shape]
  const top = cord + 5
  const line = curve(half, false, 4)
  const outline = (kx: number, y0 = 0, y1 = 1): Pt[] => {
    const part = line.map(([x, y]): Pt => [x * kx, top + y0 * high + y * (y1 - y0)])
    return [...part, ...part.map(([x, y]): Pt => [-x, y]).reverse()]
  }
  const [body, dark] = lit ? [silk, blend(silk, '#5a1020', 0.45)] : [blend(silk, '#6a4a5c', 0.42), blend(silk, '#2b161f', 0.62)]
  p.fill(KEY, strip([[0, -1], [0, cord]], 1.7), 0)
  if (bold) p.fill(C.black, grown(outline(1), bold), 0)
  p.fill(body, outline(1), 0)
  if (lit) {
    p.fill(blend(silk, '#fff0b0', 0.5), outline(0.72, 0.1, 0.97), 0)
    p.fill('#fff6d2', outline(0.44, 0.3, 0.92), 0)
  } else p.fill(blend(body, '#f3d8c8', 0.22), outline(0.5, 0.36, 0.94), 0)
  p.fill(dark, strips([-0.82, -0.52, -0.18, 0.18, 0.52, 0.82].map((k) => line.map(([x, y]): Pt => [x * k, top + y])), 0.95), 0)
  const cap = half[0]![0] + 2.4
  p.fill(KEY, rect(-cap, top - 4.6, cap * 2, 5.6, 1.4), 0).fill(KEY, rect(-cap * 0.86, top + high - 1, cap * 1.72, 5, 1.4), 0)
  const [knot, end] = [top + high + 3, top + high * 1.5]
  const thread: Path = [[1.6, knot], [1.2, knot + 5], [4.4, end + high * 0.02], [1.4, end - high * 0.04]]
  p.fill(lit ? blend(silk, '#5a1020', 0.2) : dark, [...thread, [0, end + high * 0.04], ...thread.map(([x, y]): Pt => [-x, y]).reverse()], 0)
}
/** No two alike in shape or colour, or it is not from here. */
const KINDS: readonly (readonly [Shape, Silk])[] = [
  ['ball', 'red'], ['garlic', 'yellow'], ['diamond', 'sky'], ['pumpkin', 'orange'], ['tube', 'violet'], ['diamond', 'pink'], ['ball', 'yellow'], ['garlic', 'red'],
]
const lamp = (x: number, y: number, r: number, strength = 0.95, colour: string = WARM): Lamp => ({ x, y, r, strength, colour })
const candle = (x: number, y: number, r: number, strength = 0.95): Lamp => ({ x, y, r, strength, colour: '#ffcf7a', flicker: true })

// The covered bridge -----------------------------------------------------------------------------

/** Half as long as it is, water to water. */
const HALF = 195
const bow = (x: number, by: number): number => by * (1 - (x / HALF) ** 2)
const across = (from: number, to: number, y: (x: number) => number, n = 18): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => {
  const x = from + ((to - from) * i) / n
  return [x, y(x)]
})
/** Between two lines, each a height above the water. */
const band = (from: number, to: number, low: (x: number) => number, high: (x: number) => number): Pt[] => [...across(from, to, (x) => -low(x)), ...across(to, from, (x) => -high(x))]
const deck = (x: number): number => 62 + bow(x, 13)
const eave = (x: number): number => 124 + bow(x, 9)
/** Middle, half width and height of its five openings. The one in the middle is flat on top. */
const OPENINGS = [[-155, 15, 32], [-95, 19, 44], [0, 48, 52], [95, 19, 44], [155, 15, 32]] as const
const opening = ([x, w, h]: readonly [number, number, number]): Pt[] => {
  if (w < 40) return [[x - w, 2], [x - w, -(h - w)], ...oval(x, -(h - w), w, w, Math.PI, Math.PI * 2), [x + w, 2]]
  const half: Path = [[-w, 2], [-w, -h * 0.7], [-w * 0.86, -h * 0.96], [-w * 0.5, -h - 1.4]]
  return curve([...half, [0, -h - 2.2], ...half.map(([a, b]): Pt => [-a, b]).reverse()], false, 4).map(([a, b]): Pt => [x + a, b])
}

interface Slope { from: number; to: number; low: (x: number) => number; rise: number; in?: number; tips?: number }
/** A tiled slope from its eaves to its ridge. `tips` lifts the corners. */
function slope(p: Print, { from, to, low, rise, in: inset = 10, tips = 0 }: Slope): Pt[] {
  const [mid, half] = [(from + to) / 2, (to - from) / 2]
  const lift = (x: number): number => low(x) + tips * Math.abs((x - mid) / half) ** 6
  const foot = across(from, to, (x) => -lift(x))
  const crest = across(to - inset, from + inset, (x) => -(low(x) + rise))
  const shape = [...foot, ...crest]
  two(p, shape, '#dba98a', '#9c6e74', 0.6, 0.2)
  const n = Math.round(half / 4.6)
  p.fill('#8f6066', strips(Array.from({ length: n * 2 - 1 }, (_, i): Path => {
    const t = (i + 1) / (n * 2)
    const [x0, x1] = [from + (to - from) * t, from + inset + (to - from - inset * 2) * t]
    return [[x0, -lift(x0) + 0.4], [x1, -(low(x1) + rise)]]
  }), 0.9), 0)
  p.fill(dusk('#4a2a34'), strip(foot, 2.6), 0)
  return crest
}
/** White plaster along the ridge, set with chips of blue china. */
const crested = (p: Print, crest: Path): void => {
  p.fill(dusk('#c8a4a8'), strip(crest, 5.4), 0)
  crest.forEach(([x, y], i) => { if (i % 2) p.fill(dusk('#4a6a98'), oval(x, y, 1.9, 1.2), 0) })
}

/** What is behind the rail in the evening: nobody crosses this bridge without stopping in the middle. */
const STROLLERS = [[-96, 0.96, 1], [-66, 1, 0], [-58, 0.92, 1], [-27, 0.8, 0], [8, 1, 1], [38, 0.94, 0], [46, 0.98, 1], [76, 0.86, 0], [103, 1, 1]] as const

function bridge(p: Print, lit: boolean): void {
  const stone = band(-HALF, HALF, () => 0, (x) => deck(x))
  if (!lit) {
    two(p, stone, '#c4a69a', '#8d6f7c', 0.6, 0.4)
    // Courses of stone, and the green the river leaves on them.
    for (const y of [14, 28, 42]) p.fill('#9c7f82', strip(across(-HALF + 2, HALF - 2, (x) => -y - bow(x, y / 7)), 0.9), 0)
    p.wash([[0, '#6a7a72' + '00'], [1, '#6a7a72']], [[-HALF, -13], [HALF, -13], [HALF, 0], [-HALF, 0]], undefined, undefined, 0)
    // Cutwaters.
    for (const x of [-125, -62, 62, 125]) {
      p.fill('#d8bcae', [[x - 9, 2], [x - 7, -44], [x, -52], [x, 2]], 0).fill('#7c6070', [[x, 2], [x, -52], [x + 7, -44], [x + 9, 2]], 0)
    }
    for (const o of OPENINGS) p.fill('#a5887f', opening([o[0], o[1] + 3.4, o[2] + 3.4]), 0).fill(dusk('#2b1f46'), opening(o), 0)
  } else for (const o of OPENINGS) {
    const shape = opening(o)
    p.wash([[0, '#ff9a34'], [0.5, '#ffbd4c'], [1, '#ffe08a']], shape, undefined, undefined, 0)
    // The far wall of the arch, a step darker.
    p.inside(shape, () => p.fill('#d9691f', shape.map(([x, y]): Pt => [x + (o[0] <= 0 ? o[1] * 1.55 : -o[1] * 1.55), y]), 0))
  }
  // The deck, a pale band with a picket rail on it.
  const rail = (x: number): number => deck(x) + 8
  if (!lit) {
    p.block('#e2c8b4', band(-HALF - 3, HALF + 3, deck, rail), 0.2)
    p.fill(dusk('#6a5268'), strip(across(-HALF - 3, HALF + 3, (x) => -deck(x) - 0.6), 1.8), 0)
  }
  const [open, wall] = [112, 116]
  const inside = band(-open, open, rail, eave)
  if (lit) {
    p.wash([[0, '#ffce62'], [0.55, '#ffb040'], [1, '#e8761e']], inside, undefined, undefined, 0)
    for (const [x, s, up] of STROLLERS) passer(p, x, -rail(x) - 1, 26 * s, up ? '#5a2a30' : '#43243a')
  } else p.fill(dusk('#33203a'), inside, 0)
  // Posts and rail, seven bays.
  const wood = lit ? '#7a3420' : dusk('#6d3430')
  p.fill(wood, strips(Array.from({ length: 8 }, (_, i): Path => { const x = -open + (i * open * 2) / 7; return [[x, -rail(x)], [x, -eave(x)]] }), 3.8), 0)
  p.fill(wood, strips(Array.from({ length: 41 }, (_, i): Path => { const x = -open + 4 + i * 5.4; return [[x, -rail(x)], [x, -rail(x) - 11]] }), 1.6), 0)
  p.fill(wood, strips([11.4, 0.8].map((up) => across(-open, open, (x) => -rail(x) - up)), 2), 0)
  if (!lit) {
    // Plaster at both ends, the red of old brick.
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-HALF, -wall] : [wall, HALF]
      two(p, band(a, b, rail, (x) => eave(x) - 4), '#d9694a', '#a04440', s < 0 ? 0.78 : 0.4, 0.3)
      p.fill(dusk('#d98a62'), strip(across(a + 6, b - 6, (x) => -rail(x) - 5), 1.2), 0).fill(dusk('#d98a62'), strip(across(a + 6, b - 6, (x) => -eave(x) + 9), 1.2), 0)
    }
  }
  if (!lit) {
    // Down to the street on both sides, with a palm in a pot at the top, as there always was.
    for (const s of [-1, 1]) {
      const flight: Pt[] = [[s * (HALF - 2), 2], [s * (HALF - 2), -63], [s * (HALF + 24), -63]]
      for (let i = 0; i < 5; i++) flight.push([s * (HALF + 24 + i * 9), -63 + (i + 1) * 9.6], [s * (HALF + 33 + i * 9), -63 + (i + 1) * 9.6])
      p.block(s < 0 ? '#c4a69a' : '#94767f', [...flight, [s * (HALF + 69), 2]], 0.3)
      p.fill(s < 0 ? '#e2c8b4' : '#b89a98', rect(s < 0 ? -HALF - 25 : HALF - 2, -66, 27, 4, 0), 0)
      for (let i = 0; i < 5; i++) p.fill(s < 0 ? '#e2c8b4' : '#b89a98', rect(s * (HALF + 28.5 + i * 9) - 4.8, -64 + (i + 1) * 9.6, 9.6, 2.4, 0), 0)
    }
    passer(p, -HALF - 42, -34, 31, '#c0803c', { hat: '#f0dcae' })
    passer(p, HALF + 51, -25, 32, '#7a3a5c')
    for (const s of [-1, 1]) p.at(s * (HALF + 13), -64, () => {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * (0.04 + (0.92 * i) / 8)
        p.fill(i % 2 ? '#6f9a72' : '#4f7a62', bough(curve([[0, -9], [Math.cos(a) * 12, -10 + Math.sin(a) * 19], [Math.cos(a) * 21, -6 + Math.sin(a) * 15]], false, 4), 3.4, 0.8), 0)
      }
      p.fill('#c9785a', [[-6.4, -10], [6.4, -10], [4.6, 1], [-4.6, 1]], 0).fill('#e09a78', rect(-7.2, -12, 14.4, 3, 0), 0)
    })
    // Three roofs step up to the middle, and the small ones at the ends have their corners in the air.
    const low = slope(p, { from: -126, to: 126, low: eave, rise: 25, in: 14 })
    crested(p, low)
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-HALF - 11, -103] : [103, HALF + 11]
      crested(p, slope(p, { from: a, to: b, low: (x) => eave(x) - 6 + Math.abs(x) * 0.02, rise: 24, in: 17, tips: 9 }))
    }
    p.fill(dusk('#8a4438'), band(-60, 60, (x) => eave(x) + 21, (x) => eave(x) + 33), 0)
    const top = slope(p, { from: -70, to: 70, low: (x) => 154 + bow(x, 2) + Math.abs(x) * 0.02, rise: 20, in: 11, tips: 5 })
    crested(p, top)
    // On the ridge a sun in flames, and on each side a dragon that is half a cloud.
    for (let i = 0; i < 9; i++) p.at(0, -182, () => p.fill(dusk('#c89a9a'), [[5, 1.8], [12.4, 0], [5, -1.8]], 0), -Math.PI * (0.02 + i * 0.12))
    p.fill(dusk('#c8a4a0'), oval(0, -182, 6.4), 0).fill(dusk('#c06a50'), oval(0, -182, 3.6), 0)
    for (const s of [-1, 1]) {
      p.fill(dusk('#c8a4a8'), bough(curve([[s * 55, -178], [s * 46, -184], [s * 37, -179], [s * 28, -183], [s * 19, -190], [s * 14, -184], [s * 19, -180]], false, 5), 3, 4), 0)
    }
    return
  }
  // A thin line of light along every ridge and every eave: the town has done this since the repair.
  const eaves = [
    across(-126, 126, (x) => -eave(x) + 0.4), across(-70, 70, (x) => -(154 + bow(x, 2) + Math.abs(x) * 0.02 + 5 * Math.abs(x / 70) ** 6) + 0.4),
    ...[-1, 1].map((s) => across(s * 103, s * (HALF + 11), (x) => -(eave(x) - 6 + Math.abs(x) * 0.02 + 9 * Math.abs((x - s * 154.5) / 51.5) ** 6) + 0.4)),
  ]
  const ridges = [across(-59, 59, (x) => -(174 + bow(x, 2) + Math.abs(x) * 0.02) - 2.6), ...[-1, 1].map((s) => across(s * 112, s * 64, (x) => -eave(x) - 27.6))]
  p.fill('#ffe9b0', strips(eaves, 1.5), 0).fill('#ffe9b0', strips(ridges, 1.3), 0)
  for (const x of [-96, -48, 0, 48, 96]) p.at(x, -eave(x) + 1, () => lantern(p, 'ball', SILK.red, true, 3), 0, 0.17)
}

/** Somebody out for a walk, seen from the other side of the river. */
function passer(p: Print, x: number, y: number, h: number, coat: string, { legs = '#2e1c30', hat, skin = '#d99a78' }: { legs?: string; hat?: string; skin?: string } = {}): void {
  p.at(x, y, () => {
    p.fill(legs, [[-2.7, 0], [-2.4, -8.6], [2.6, -8.6], [3, 0], [0.9, 0], [0.2, -6], [-0.9, 0]], 0)
    p.fill(coat, curve([[-3.1, -7], [-3.3, -13], [0, -14.4], [3.3, -13], [3.1, -7]], true, 3), 0)
    p.dot(0, -16.4, 2.3, skin)
    if (hat) p.fill(hat, [[-4.6, -16.8], [0, -20.8], [4.6, -16.8]], 0)
    else p.fill('#1d1220', oval(0, -17.4, 2.5, 1.9), 0)
  }, 0, h / 19)
}

// The town ---------------------------------------------------------------------------------------

interface House { w: number; h: number; wall: string; shade: string; shutter: string; bays: number; balcony?: boolean; seed: number; lamps: readonly (readonly [Shape, Silk])[] }
const HOUSES: readonly House[] = [
  {
    w: 186, h: 146, wall: '#f0b050', shade: '#c4793c', shutter: '#4f8a7a', bays: 3, seed: 4,
    lamps: [['ball', 'red'], ['garlic', 'yellow'], ['diamond', 'sky'], ['ball', 'orange']],
  },
  {
    w: 172, h: 164, wall: '#e59a45', shade: '#b0653a', shutter: '#8a4a38', bays: 3, balcony: true, seed: 9,
    lamps: [['diamond', 'pink'], ['ball', 'yellow'], ['garlic', 'red'], ['tube', 'violet']],
  },
  {
    w: 204, h: 134, wall: '#f4c06a', shade: '#c98648', shutter: '#5f7a94', bays: 4, seed: 15,
    lamps: [['garlic', 'orange'], ['ball', 'red'], ['diamond', 'yellow'], ['ball', 'sky'], ['garlic', 'pink']],
  },
]
const STOREY = 0.48
const windows = ({ w, h, bays }: House): Pt[] => Array.from({ length: bays }, (_, i): Pt => [-w / 2 + (w * (i + 0.5)) / bays, -h * 0.73])

/** Two low storeys of yellow plaster, wall to wall with the next, under a roof on which things grow. */
function house(p: Print, b: House): void {
  const { w, h, wall, shade, shutter, balcony, seed } = b
  const r = rng(seed)
  const l = -w / 2
  two(p, [[l, 0], [l, -h], [-l, -h], [-l, 0]], wall, shade, 0.64)
  // Rain and floods have written on it.
  p.wash([[0, '#8a7470' + '00'], [1, '#8a7470' + 'c0']], [[l, -h * 0.16], [-l, -h * 0.16], [-l, 0], [l, 0]], undefined, undefined, 0)
  for (let i = 0; i < 7; i++) {
    const x = l + r() * w
    p.fill(blend(wall, shade, 0.6), curve([[x, -h], [x + 3 + r() * 6, -h], [x + 2 + r() * 3, -h * (0.9 - r() * 0.12)]], true, 3), 0)
  }
  // Upstairs.
  for (const [x, y] of windows(b)) {
    const [ww, wh] = [w / b.bays / 5.4, h * 0.15]
    p.fill(dusk('#33203a'), rect(x - ww, y - wh, ww * 2, wh * 2, 0), 0)
    for (const s of [-1, 1]) {
      const at = s < 0 ? x - ww * 2.02 : x + ww * 0.98
      p.fill(s < 0 ? shutter : blend(shutter, KEY, 0.34), rect(at, y - wh - 1, ww * 1.04, wh * 2 + 2, 0), 0)
      p.fill(blend(shutter, KEY, 0.5), bunch([1, 2, 3, 4, 5, 6].map((k) => rect(at + 1.4, y - wh + (wh * 2 * k) / 7, ww * 1.04 - 2.8, 0.9, 0))), 0)
    }
    p.fill(blend(wall, '#ffffff', 0.3), rect(x - ww * 2.1, y - wh - 4.4, ww * 4.2, 2.6, 0), 0)
  }
  if (balcony) {
    const bars = Array.from({ length: Math.ceil((w - 3) / 6.6) }, (_, i) => rect(l + 3 + i * 6.6, -h * 0.68, 1.7, h * 0.12, 0))
    p.fill(dusk('#5a2c28'), bunch([rect(l - 2, -h * 0.56, w + 4, 3.6, 0), rect(l - 2, -h * 0.68, w + 4, 2.4, 0), ...bars]), 0)
  }
  // Downstairs: one dark shop front between posts.
  const [top, bay] = [-h * STOREY + 9, (w - 14) / 4]
  p.fill(dusk('#33203a'), rect(l + 7, top, w - 14, -top, 0), 0)
  for (let i = 0; i <= 4; i++) p.fill(dusk('#6d3a2c'), rect(l + 5 + i * bay, top, 4, -top, 0), 0)
  for (const i of seed % 2 ? [3] : [0]) {
    p.fill(dusk('#7d4630'), rect(l + 9 + i * bay, top + 4, bay - 4, -top - 4, 0), 0)
    for (let k = 1; k < 4; k++) p.fill(dusk('#4d2a28'), rect(l + 8 + i * bay + (bay * k) / 4, top + 6, 1, -top - 8, 0), 0)
  }
  // A narrow roof over the door, and the big one: a quarter of the height, bent a little, with weeds.
  const awning: Pt[] = [[l - 3, -h * STOREY + 11], [l + 3, -h * STOREY - 3], [-l - 3, -h * STOREY - 3], [-l + 3, -h * STOREY + 11]]
  two(p, awning, dusk('#8f5a50'), dusk('#5c3644'), 0.6, 0)
  const tiles = (gap: number, line: (x: number) => Path): Path[] => Array.from({ length: Math.ceil((w - 2) / gap) }, (_, i) => line(l + 2 + i * gap))
  p.fill(dusk('#4a2a34'), strips(tiles(6, (x) => [[x * 0.985, -h * STOREY - 2.6], [x, -h * STOREY + 10.6]]), 0.9), 0)
  const rise = h * 0.27
  const verge = curve([[l - 8, -h + 5], [l + 4, -h - rise * 0.5], [l + 12, -h - rise]], false, 4)
  const roof: Pt[] = [verge[0]!, ...verge, ...verge.map(([x, y]): Pt => [-x, y]).reverse()]
  two(p, roof, dusk('#8c5a54'), dusk('#573443'), 0.58, 0.25)
  p.fill(dusk('#4a2a38'), strips(tiles(6.4, (x) => [[x * (1 - 14 / w), -h - rise + 1], [x * 0.985, -h - rise * 0.45], [x * 1.05, -h + 4]]), 1), 0)
  p.fill(dusk('#a8746a'), rect(l + 9, -h - rise - 3.4, w - 18, 4.6, 1), 0).fill(dusk('#3c2030'), strip([[l - 8, -h + 5], [-l + 8, -h + 5]], 2.4), 0)
  for (let i = 0; i < 5; i++) {
    const [x, y] = [l + 18 + r() * (w - 36), -h - rise * (0.25 + r() * 0.75)]
    p.fill(dusk('#5f6a4c'), bunch([-0.5, 0, 0.45].map((a): Pt[] => [[x - 1.6, y], [x + a * 9, y - 7 - r() * 5], [x + 1.6, y]])), 0)
  }
}

/** The same house once somebody has found the switch. */
function lights(p: Print, b: House): void {
  const { w, h, seed } = b
  const l = -w / 2
  for (const [i, [x, y]] of windows(b).entries()) if ((i + seed) % 3) {
    const [ww, wh] = [w / b.bays / 5.4, h * 0.15]
    p.wash([[0, '#ffd873'], [1, '#ff9f3a']], rect(x - ww + 0.6, y - wh + 0.6, ww * 2 - 1.2, wh * 2 - 1.2, 0), undefined, undefined, 0)
    p.fill('#8a3f20', rect(x - 0.9, y - wh, 1.8, wh * 2, 0), 0).fill('#8a3f20', rect(x - ww, y - wh * 0.3, ww * 2, 1.5, 0), 0)
  }
  const [top, bay] = [-h * STOREY + 11, (w - 14) / 4]
  for (let i = 0; i < 4; i++) if (i !== (seed % 2 ? 3 : 0)) {
    const x = l + 9 + i * bay
    p.wash([[0, '#ffe08a'], [0.6, '#ffb648'], [1, '#e87a2a']], rect(x, top, bay - 4, -top, 0), undefined, undefined, 0)
    // Shelves, silk, and somebody at the counter.
    p.fill('#c25a24', rect(x + 2, top + 13, bay - 8, 2, 0), 0).fill('#c25a24', rect(x + 2, top + 25, bay - 8, 2, 0), 0)
    for (let k = 0; k < 5; k++) {
      p.fill([SILK.red, SILK.sky, '#fff0c0', SILK.pink, SILK.violet][(k + i + seed) % 5]!, rect(x + 3 + k * (bay - 10) * 0.2, top + 6 + (k % 2) * 12, (bay - 10) * 0.16, 7, 0), 0)
    }
    if (i % 2 === seed % 2) passer(p, x + bay * 0.42, 0, 32, '#7a2c30')
  }
  if (b.balcony) {
    passer(p, l + w * 0.6, -h * 0.57, 32, '#b8506a')
    p.fill('#7a3a28', bunch([rect(l + w * 0.5, -h * 0.68, w * 0.2, 2.4, 0), ...[0, 1, 2, 3, 4].map((i) => rect(l + w * 0.51 + i * 6.6, -h * 0.68, 1.7, h * 0.12, 0))]), 0)
  }
  b.lamps.forEach(([shape, silk], i) => p.at(l + (w * (i + 0.5)) / b.lamps.length, -h * STOREY + 10, () => lantern(p, shape, SILK[silk], true, 4), 0, 0.33))
}

/** Bougainvillea, pouring over the eaves like something that has been spilt. */
function bougainvillea(p: Print, seed: number): void {
  const r = rng(seed)
  p.fill('#5a3a40', bough(curve([[30, 0], [24, -44], [34, -84], [22, -118]]), 6, 4), 0)
  const edge = curve([
    [-68, -146], [-44, -166], [-12, -174], [22, -168], [50, -156], [66, -132], [62, -108], [54, -86], [47, -108], [37, -92],
    [30, -62], [21, -94], [8, -108], [-5, -82], [-13, -70], [-22, -104], [-36, -114], [-45, -92], [-54, -112], [-66, -124],
  ], true, 4)
  // Clusters of it, the shaded ones first.
  const clusters = (colour: string, dx: number, dy: number, size: number): void => {
    p.fill(colour, edge.map(([x, y]): Pt => [x * 0.92 + dx, (y + 118) * 0.92 - 118 + dy]), 0)
    for (const [x, y] of edge) {
      p.fill(colour, oval(x * 0.92 + dx + (r() - 0.5) * 5, (y + 118) * 0.92 - 118 + dy + (r() - 0.5) * 5, size * (0.7 + r() * 0.7), size * (0.55 + r() * 0.5)), 0)
    }
  }
  clusters('#9c3270', 2, 2, 5.4)
  p.inside(edge.map(([x, y]): Pt => [x * 1.02, (y + 118) * 1.02 - 118]), () => clusters('#dc4f8c', -6, -7, 5))
  for (let i = 0; i < 46; i++) p.fill(['#f27fae', '#b23a78', '#f9a6c4', '#6f9a62'][i % 4]!, oval(-58 + r() * 112, -166 + r() * 62, 2.4 + r() * 2.8, 2 + r() * 1.4), 0)
}

/** An areca palm: a stem as thin as a pencil and a few long feathers. */
function areca(p: Print, x: number, h: number, lean: number, colour: string, seed: number): void {
  const r = rng(seed)
  const [tx, ty, s] = [x + lean, -h, 21 + h * 0.07]
  const all = [bough(curve([[x, 0], [x + lean * 0.2, -h * 0.5], [tx, ty]], false, 5), 3, 2)]
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (-0.12 + (1.24 * i) / 8) + (r() - 0.5) * 0.16
    const [cx, cy] = [Math.cos(a), Math.sin(a)]
    const rib = curve([[tx, ty], [tx + cx * s * 0.55, ty + cy * s * 0.62 - 2], [tx + cx * s * 1.02, ty + cy * s * 0.66 + s * 0.24]], false, 5)
    all.push(bough(rib, 1.6, 0.8))
    for (let k = 2; k < rib.length; k++) for (const d of [-1, 1]) {
      const [[rx, ry], [bx, by]] = [rib[k]!, rib[k - 1]!]
      const [q, long] = [Math.atan2(ry - by, rx - bx) + d * 0.8, s * 0.3 * (1.15 - k / rib.length)]
      all.push([[rx - 1, ry], [rx + Math.cos(q) * long, ry + Math.sin(q) * long + 1.4], [rx + 1, ry + 0.8]])
    }
  }
  p.fill(colour, bunch(all), 0)
}

/** Roofs behind roofs. */
function beyond(p: Print): void {
  for (const [colour, base, seed] of [['#a8706a', 82, 4], ['#7a4c62', 56, 11]] as const) {
    const r = rng(seed)
    const line: Pt[] = [[-460, 4]]
    for (let x = -460; x < 460;) { const [w, h] = [58 + r() * 56, base + r() * 30]; line.push([x, -h * 0.72], [x + w * 0.14, -h], [x + w * 0.86, -h], [x + w, -h * 0.72]); x += w }
    p.block(dusk(colour), [...line, [460, 4]], 0.2)
  }
}

/** The far quay: steps down to the water, and half the town on it. */
const WALKERS = [
  [-286, 34, '#8a3a40'], [-274, 32, '#3f5a7c'], [-232, 35, '#c08a4a'], [-181, 33, '#7a3a68'], [-171, 22, '#c0564a'], [-160, 34, '#48607a'],
  [-96, 35, '#b0503c'], [-49, 33, '#5a4a80'], [-39, 34, '#c49a5a'], [22, 34, '#3f6a6a'], [66, 33, '#b8566a'], [77, 35, '#4a4468'],
  [128, 34, '#c0803c'], [180, 23, '#7a8a5a'], [190, 34, '#8a3a5a'], [241, 35, '#46587c'], [252, 33, '#b85a40'], [284, 34, '#6a4a70'],
] as const
function quay(p: Print): void {
  p.block(dusk('#8a6a68'), [[-300, 3], [-300, -11], [300, -11], [300, 3]], 0.3).fill(dusk('#b08c80'), [[-300, -11], [-300, -14], [300, -14], [300, -11]], 0)
  for (const [x, w] of [[-120, 40], [150, 46]] as const) for (let i = 0; i < 4; i++) p.fill(dusk(i % 2 ? '#a07e76' : '#6a4c5c'), rect(x, -13 + i * 4, w, 4, 0), 0)
  // Two baskets on a pole, and somebody who sees better from up there.
  for (const s of [-1, 1]) {
    p.fill(dusk('#b98a5a'), [[-128 + s * 15, -31], [-128 + s * 15 - 6, -16], [-128 + s * 15 + 6, -16]], 0).fill(dusk('#c9803c'), rect(-128 + s * 15 - 6, -18, 12, 5, 1), 0)
  }
  p.fill(dusk('#5a3a40'), bough(curve([[-145, -29], [-128, -36], [-111, -29]], false, 5), 1.6, 1.6), 0)
  passer(p, -128, -12, 32, dusk('#8a4a78'), { legs: dusk('#3a2438'), hat: dusk('#f0d8a0'), skin: dusk('#c88f70') })
  passer(p, 104, -36, 21, dusk('#e0b04a'), { legs: dusk('#7a5a80'), skin: dusk('#d8a080') })
  passer(p, 104, -12, 35, dusk('#4a6a8a'), { legs: dusk('#3a2438'), skin: dusk('#c88f70') })
  for (const [x, h, coat] of WALKERS) passer(p, x, -12, h, dusk(coat), { legs: dusk('#3a2438'), skin: dusk('#c88f70'), ...(x % 5 === 0 && { hat: dusk('#c8a880') }) })
}

// On our side of the water -----------------------------------------------------------------------

const GILT = '#ffd98a'
const board = (p: Print, x: number, y: number, w: number, h: number, colour: string, words: readonly (readonly [words: string, dy: number, size: number])[]): void => {
  dress(p, colour, rect(x - w / 2, y - h / 2, w, h, 2), 3, 2.2)
  for (const [t, dy, size] of words) p.text(t, x, y + dy, size, GILT)
}
const hung = (p: Print, x: number, y: number, shape: Shape, silk: Silk, size: number, turn = 0): void =>
  void p.at(x, y, () => lantern(p, shape, SILK[silk], true, 7, 2.1 / size), turn, size)

/** Somebody on a seat so many centimetres high, looking right. The head goes on (1, -60 - seat). */
function sitting(p: Print, seat: number, { top, legs, shoes = C.dark, near, far, short = false }: Body): void {
  const h = seat + 6
  if (far) arm(p, blend(top, C.black, 0.2), [3, -h - 46], far, short)
  for (const [dx, colour] of [[8, blend(legs, C.black, 0.24)], [0, legs]] as const) {
    p.shape(colour, tube([[-4, -h, 11], [14 + dx * 0.6, -h - 7, 9.8], [25 + dx, -h - 2, 8.6], [24 + dx, -h * 0.52, 7.2], [22 + dx, -7, 5.8]]), 2.2)
    shoe(p, 22 + dx, 0, shoes)
  }
  dress(p, top, curve([[-9, -h - 54], [3, -h - 57], [11, -h - 48], [12, -h - 28], [10, -h - 2], [-14, -h + 2], [-15, -h - 24], [-14, -h - 44]], true), 4, 2.4)
  if (near) arm(p, top, [-1, -h - 46], near, short)
}

/** Silk from Bảo Lộc on bamboo from Cẩm Thanh, and the whole range of it. */
function shop(p: Print): void {
  for (const x of [-160, 96]) pole(p, [x, 0], [x * 0.985, -238], 5)
  pole(p, [-172, -229], [116, -232], 4.4)
  pole(p, [-160, -128], [-16, -129], 4)
  for (const [x, y, shape, silk, size] of [
    [-136, -227, 'ball', 'red', 0.82], [-88, -228, 'garlic', 'yellow', 0.82], [-42, -228, 'diamond', 'sky', 0.78],
    [-134, -126, 'diamond', 'violet', 0.8], [-88, -127, 'pumpkin', 'orange', 0.86], [-40, -127, 'ball', 'pink', 0.8],
  ] as const) hung(p, x, y, shape, silk, size)
  // Tomorrow's: ribs without silk.
  p.at(-1, -229, () => {
    p.fill(C.black, rect(-0.9, 0, 1.8, 10, 0), 0)
    for (const k of [-1, -0.55, 0, 0.55, 1]) p.line(curve([[k * 7, 11], [k * 22, 20], [k * 25, 32], [k * 18, 46], [k * 7, 53]], false, 3), 1.7, '#c9a85f')
    p.shape('#c9a85f', rect(-9, 8, 18, 4, 1), 1.3).shape('#c9a85f', rect(-9, 52, 18, 4, 1), 1.3)
  })
  board(p, -34, -256, 226, 42, '#7a2f2a', [['ĐÈN LỒNG', -6, 23], ['BÁN SỈ, BÁN LẺ', 12.4, 11.5]])
  for (const [a, b] of [[152, 108], [180, 134]] as const) pole(p, [a, 0], [b, -226], 4)
  for (let y = 24; y < 220; y += 30) {
    const rung = (w: number, by: number): Pt[] => bough([[152 - 44 * (y / 226) - by, -y], [180 - 46 * (y / 226) + by, -y]], w, w)
    p.fill(C.black, rung(6, 2), 0).fill('#c9a85f', rung(3, 0), 0)
  }
}

/** Number two hundred of this evening, and his wife says that it is crooked. Now it is crooked the other way. */
function crooked(p: Print, tilt: 1 | -1): void {
  p.at(62, -84, () => {
    arm(p, '#cdbfa0', [4, -112], [[26, -112], [54, -121]], true)
    person(p, { top: '#efe4c8', legs: '#4a5c80', step: 5, short: true })
    p.at(1, -121, () => side(p, { eyes: tilt > 0 ? 'open' : 'shut', mouth: tilt > 0 ? 'flat' : 'sigh' }), tilt > 0 ? -0.05 : 0.18)
  }, 0, -1, 1)
  hung(p, -12, -231, 'ball', 'red', 0.86, tilt * 0.24)
  p.at(62, -84, () => arm(p, '#efe4c8', [-1, -113], [[22, -98], [50, -100]], true), 0, -1, 1)
  // She can see it from where she stands.
  p.at(-66, 0, () => {
    const suit = '#8a5ab0'
    if (tilt > 0) palm(p, 47, -138, 0.5, 0.95)
    person(p, { top: suit, legs: suit, shoes: '#c9583a', far: tilt > 0 ? [[24, -112], [45, -134]] : [[22, -104], [42, -112]] })
    for (const [x, y] of [[-6, -108], [5, -98], [-7, -88], [4, -80], [-4, -60], [3, -40], [-6, -28]] as const) p.fill('#ffd9e4', oval(x, y, 2.4, 2), 0)
    if (tilt < 0) palm(p, 45, -114, 1.25, 0.95)
    p.at(1, -121, () => side(p, { bun: true, eyes: tilt > 0 ? 'up' : 'shut', mouth: tilt > 0 ? 'wow' : 'flat' }), tilt > 0 ? -0.24 : 0.04)
    arm(p, suit, [-1, -113], [[-20, -98], [-5, -82]])
  })
}

/** A red one with gold on it, four sleeves, and a hole for the tail. */
function goatwear(p: Print): void {
  for (const x of [-38, -20, 22, 40]) dress(p, C.white, [[x - 7, 8], [x + 7, 8], [x + 9, 44], [x - 9, 44]], 3, 1.9)
  dress(p, '#e0402c', curve([[-56, -18], [-46, -24], [0, -20], [46, -24], [56, -12], [54, 16], [30, 24], [0, 18], [-30, 24], [-52, 18]], true), 5, 2.4)
  p.shape('#e0402c', [[-66, -36], [-50, -40], [-42, -20], [-56, -13]], 2.1).line([[-62, -34], [-52, -37]], 1.6, GILT)
  for (const x of [-26, 26]) p.swirl(x, 0, 11, GILT, 1.6)
  p.line(curve([[-50, 14], [-30, 20], [0, 14], [30, 20], [51, 13]]), 1.6, GILT).shape(C.black, oval(52, -10, 3.4, 4), 1, GILT)
  for (const [x, y] of [[-46, -16], [-41, -8], [-37, 1]] as const) p.dot(x, y, 2, GILT)
}

/** Measured by eye, sewn while you wait. Nobody with four legs has ever asked him, but he has never sent anybody away. */
function tailor(p: Print, done: boolean): void {
  for (const x of [-124, 118]) pole(p, [x, 0], [x * 0.97, -232], 5)
  pole(p, [-134, -196], [130, -198], 4)
  board(p, 0, -218, 216, 36, '#28606a', [['MAY ĐO LẤY LIỀN', 2, 23]])
  // Silk by the bolt, and one that is ready to be fetched.
  p.shape('#6b4330', rect(-12, -154, 122, 74, 1), 2)
  const bolts = ['#e83e7a', '#ffc02e', '#4ab4d4', '#ff7a2a', '#8f5ad8', '#5fa06a', '#ff4a30', '#fbf4e2'] as const
  for (const [i, c] of bolts.entries()) {
    const [x, y] = [-7 + (i % 2) * 57, -148 + Math.floor(i / 2) * 17]
    p.shape(c, rect(x, y, 54, 14, 4), 1.6).fill(blend(c, C.black, 0.25), rect(x + 40, y + 1, 12, 12, 3), 0).dot(x + 48, y + 7, 2.2)
  }
  p.line([[84, 0], [84, -40]], 4).line([[66, 0], [102, 0]], 4)
  p.shape('#f2d9d0', curve([[70, -112], [84, -116], [98, -112], [100, -92], [94, -76], [101, -58], [108, -18], [84, -12], [60, -18], [67, -58], [74, -76], [68, -92]], true), 2.2)
  p.shape('#f2d9d0', rect(78, -122, 12, 9, 2), 1.7).line(curve([[88, -114], [97, -98], [95, -78], [102, -30]]), 1.3)
  for (const [x, y] of [[78, -44], [88, -34], [80, -26], [92, -52], [74, -32]] as const) p.blossom(x, y, 4, '#e0708a', x)
  // Him. The tape has been round his neck since 1987.
  const shirt = '#f3ead2'
  const waistcoat = (): void => {
    dress(p, shirt, curve([[-9, -121], [-18, -116], [-20, -98], [-16, -66], [16, -66], [20, -98], [18, -116], [9, -121], [0, -119]], true), 4, 2.4)
    for (const s of [-1, 1]) p.shape('#4a5c80', curve([[s * 9, -120], [s * 17, -114], [s * 17, -90], [s * 15, -66], [s * 2, -66], [s * 3, -92]], true, 4), 1.8)
  }
  const tape = (): void => {
    p.line(curve([[-10, -122], [-12, -104], [-9, -76]]), 6.4).line(curve([[10, -122], [12, -104], [9, -82]]), 6.4)
    p.line(curve([[-10, -122], [-12, -104], [-9, -76]]), 3.6, '#ffd34d').line(curve([[10, -122], [12, -104], [9, -82]]), 3.6, '#ffd34d')
    for (const y of [-114, -106, -98, -90]) p.line([[-14, y], [-10, y]], 1).line([[10, y], [14, y]], 1)
  }
  p.at(-52, 0, () => {
    waistcoat()
    tape()
    if (!done) {
      arm(p, shirt, [15, -112], [[25, -94], [8, -88]])
      p.shape(C.white, [[-4, -98], [10, -102], [13, -84], [-1, -80]], 1.7).lines([[[0, -93], [8, -95]], [[1, -88], [9, -90]]], 1)
      arm(p, shirt, [-15, -112], [[-34, -117], [-56, -126]])
      // One thumb is one hand's breadth of goat.
      p.shape(C.skin, oval(-62, -129, 6.6, 6), 1.8).shape(C.skin, curve([[-64, -132], [-65.6, -142], [-62.4, -147], [-59, -142], [-58.6, -132]], true, 4), 1.6)
      p.fill(C.skin, oval(-61.6, -131, 4, 3.4), 0).lines([[[-67, -129], [-61, -128]], [[-66, -125.6], [-61, -125]]], 1)
    }
    p.at(0, -120, () => {
      facing(p, { hair: C.grey, bald: true, eyes: done ? 'open' : 'one', mouth: done ? 'smile' : 'flat', look: -2 })
      for (const s of [-1, 1]) p.line(done ? oval(s * 5.8 - 1, -23, 5.2, 4.8) : oval(s * 6, -37, 5, 4), 1.4, C.black, true)
    }, done ? 0 : -0.12)
  })
  // The table, and the machine he learned on.
  if (!done) p.at(-38, -66, () => {
    p.shape(C.black, curve([[-24, 0], [-24, -7], [-16, -9], [-15, -26], [-8, -31], [22, -30], [27, -24], [26, -7], [30, 0]], true, 4), 1.6)
    p.fill('#efe0c0', curve([[-9, -8], [-9, -20], [-4, -24], [14, -23], [17, -18], [17, -8]], true, 4), 0)
    p.line(curve([[-4, -28], [8, -29], [20, -27]]), 1.3, GILT).shape(C.grey, oval(31, -20, 7, 8), 1.8).line([[-12, -8], [-12, -1]], 1.8, C.grey)
  })
  dress(p, '#8a5638', rect(-116, -68, 128, 8, 2), 4, 2.3)
  p.shape('#6b4330', [[-108, -60], [4, -60], [4, -42], [-108, -42]], 1.9).line([[-52, -60], [-52, -42]], 1.4).dot(-80, -51, 2).dot(-24, -51, 2)
  for (const x of [-104, 0]) p.shape('#6b4330', [[x - 4, -42], [x + 4, -42], [x + 3, 0], [x - 3, 0]], 1.8)
  if (!done) {
    dress(p, '#e0402c', curve([[-112, -69], [-92, -77], [-70, -74], [-62, -68], [-68, -44], [-80, -22], [-90, -30], [-100, -18], [-112, -36]], true), 4, 2.1)
    p.line(curve([[-101, -62], [-98, -42], [-100, -28]]), 1.2).line(curve([[-82, -66], [-81, -48], [-84, -32]]), 1.2)
    return
  }
  p.at(-52, 0, () => {
    p.at(0, -92, () => goatwear(p), -0.03)
    for (const s of [-1, 1]) arm(p, shirt, [s * 16, -112], [[s * 36, -116], [s * 52, -109]])
  })
}

/** They have repaired the bridge. One of them finds it too new, the other says it was new four hundred years ago as well. About the goat they agree. */
function elders(p: Print, goat: boolean): void {
  dress(p, '#b8a2a8', rect(-96, -46, 192, 12, 2), 4, 2.3)
  for (const x of [-72, 56]) dress(p, '#94808c', rect(x, -34, 16, 34, 1), 3, 2)
  p.at(-46, 0, () => {
    sitting(p, 46, { top: '#e8dcc0', legs: '#4a4a58', near: goat ? [[10, -76], [22, -62]] : [[20, -108], [42, -126]] })
    if (!goat) p.line([[46, -130], [58, -140]], 6.4).line([[46, -130], [58, -140]], 3.2, C.skin)
    p.at(1, -106, () => {
      p.at(0, 0, () => {
        side(p, { hair: C.white, mouth: 'wow', eyes: goat ? 'open' : 'up' })
        p.shape('#4a3d52', curve([[-17, -32], [-15, -42], [0, -48], [14, -45], [20, -38], [14, -34], [-4, -34]], true), 2).dot(2, -48, 2)
      }, 0, goat ? -1 : 1, 1)
    }, goat ? 0 : -0.16)
  })
  p.at(48, 0, () => {
    sitting(p, 46, { top: '#5a7a90', legs: '#5a4a3e', near: goat ? [[10, -76], [22, -62]] : [[20, -92], [34, -108]] })
    if (!goat) palm(p, 35, -112, 0.2)
    p.at(1, -106, () => side(p, { hair: C.grey, bald: true, mouth: goat ? 'wow' : 'flat', eyes: goat ? 'open' : 'shut' }), goat ? 0 : 0.06)
    p.shape(C.white, curve([[12, -113], [18, -114], [17, -104], [12, -94], [9, -104]], true, 4), 1.5)
  }, 0, -1, 1)
}

/** The best seat in his cyclo has been his since five o'clock. */
function cyclo(p: Print): void {
  const rim = (x: number, r: number): void => {
    p.line(oval(x, -r, r), 5, C.black, true).line(oval(x, -r, r), 1.5, C.grey, true)
    for (let i = 0; i < 6; i++) p.line([[x, -r], [x + Math.cos(i * 1.05 + 0.3) * (r - 2), -r + Math.sin(i * 1.05 + 0.3) * (r - 2)]], 1)
    p.dot(x, -r, 4)
  }
  rim(-88, 31)
  rim(66, 29)
  // Frame and saddle.
  for (const path of [[[-88, -31], [-62, -84]], [[-62, -84], [6, -44]], [[-88, -31], [-30, -30]], [[-62, -80], [-30, -30]]] as const) p.line(path, 5).line(path, 2.2, '#4ab4d4')
  p.shape(C.dark, curve([[-80, -88], [-64, -92], [-46, -87], [-60, -82]], true, 4), 2).line([[-38, -30], [-24, -16]], 3.4)
  // The tub, with its hood down and a lantern on a cane.
  for (const [w, c] of [[4.6, C.black], [2, '#c9a85f']] as const) p.line(curve([[-6, -86], [-22, -124], [-2, -158], [50, -164]]), w, c)
  for (const [x, y, r] of [[-20, -84, 0.7], [-18, -95, 0.36], [-14, -105, 0.05]] as const) p.at(x, y, () => p.shape('#d0483c', oval(0, 0, 21, 7), 2), r)
  dress(p, '#4a8f9c', curve([[-6, -98], [2, -100], [8, -56], [52, -52], [62, -34], [94, -26], [96, -18], [60, -18], [6, -22], [-2, -40]], true, 5), 4, 2.4)
  p.shape('#fbf4e2', curve([[6, -96], [16, -94], [22, -58], [54, -58], [54, -46], [12, -46]], true, 5), 2)
  p.line([[92, -18], [92, -34]], 3)
  // Him: feet up, hat down.
  p.shape('#4a5c80', tube([[24, -62, 10], [48, -74, 9.4], [62, -62, 8], [84, -52, 6.4]]), 2.2)
  p.shape(C.skin, curve([[82, -57], [90, -66], [97, -68], [98, -62], [92, -50], [84, -47]], true, 4), 1.8).line([[92, -66], [94, -62]], 1)
  dress(p, '#efe4c8', curve([[10, -92], [20, -98], [32, -92], [38, -70], [32, -56], [14, -56]], true), 4, 2.3)
  arm(p, '#efe4c8', [20, -88], [[34, -70], [46, -76]], true)
  p.at(16, -95, () => {
    side(p, { eyes: 'shut', mouth: 'sigh' })
    p.at(-2, -4, () => leafHat(p, undefined), 0.82, 0.92)
  }, -0.5)
  hung(p, 49, -163, 'ball', 'red', 0.46)
}

/** Pots of marigold for the altar, and a cat who has been there longer. */
function marigolds(p: Print): void {
  for (const [x, c] of [[-54, '#b9512f'], [-18, '#3d7a62'], [18, '#b9512f']] as const) {
    p.shape(c, [[x - 13, -18], [x + 13, -18], [x + 9, 0], [x - 9, 0]], 2)
    p.shape('#4f7a4a', oval(x, -24, 18, 9), 1.9)
    for (const [dx, dy, r] of [[-11, -25, 5.4], [0, -23, 5.8], [11, -26, 5.4], [-6, -32, 5.6], [6, -33, 5.6], [0, -39, 4.6]] as const) {
      p.shape('#ffb52a', oval(x + dx, dy, r), 1.4).dot(x + dx, dy, r * 0.4, '#e8771e')
    }
  }
  const fur = '#f3e7d2'
  p.line(curve([[72, -3], [88, -2], [92, -12]]), 6).line(curve([[72, -3], [88, -2], [92, -12]]), 3, fur)
  p.shape(fur, curve([[42, 0], [43, -16], [58, -23], [74, -16], [77, 0]], true), 2.1).fill('#e2934a', curve([[60, -21], [73, -15], [74, -6], [62, -10]], true, 4), 0)
  p.shape(fur, curve([[34, -10], [34, -20], [32, -27], [39, -24], [46, -24], [52, -27], [51, -18], [50, -9], [42, -5]], true, 4), 2)
  p.fill('#e2934a', curve([[45, -23], [51, -25], [50, -16], [45, -17]], true, 4), 0)
  p.line(curve([[37, -16], [39, -14.6], [41, -16]], false, 3), 1.4).line(curve([[44, -16], [46, -14.6], [48, -16]], false, 3), 1.4).dot(42.4, -12.6, 1.3)
}

/** Silk to the knee, wide trousers under it, seen from the front. */
function aodai(p: Print, silk: string, trousers: string, shoes: string): void {
  for (const s of [-1, 1]) {
    p.shape(trousers, tube([[s * 6, -60, 9], [s * 7.6, -30, 9], [s * 8.6, -5, 9.6]]), 2)
    p.shape(shoes, curve([[s * 3, -3], [s * 9, -6], [s * 16, -3], [s * 16, 0], [s * 3, 0]], true, 4), 1.6)
  }
  const left: Path = [[-9, -122], [-17, -117], [-16.6, -100], [-12.6, -86], [-16, -66], [-21, -22]]
  dress(p, silk, curve([...left, [0, -18], ...left.map(([x, y]): Pt => [-x, y]).reverse(), [0, -120]], true), 5, 2.4)
  p.shape(silk, rect(-7, -129, 14, 8, 2), 1.8)
}
/** Seven o'clock they have the table. They have been smiling since four. */
function couple(p: Print): void {
  p.at(-27, 0, () => {
    aodai(p, '#e0382a', '#fbf4e2', '#e2a63c')
    for (const [x, y] of [[-8, -34], [7, -46], [-6, -60], [10, -30]] as const) p.blossom(x, y, 4.6, GILT, x)
    p.at(0, -122, () => {
      p.shape('#e0382a', oval(0, -31, 22, 17), 2.2).line(oval(0, -31, 17.4, 13), 1.6, GILT, true)
      facing(p, { mouth: 'smile' })
    }, 0.07)
    for (const s of [-1, 1]) arm(p, '#e0382a', [s * 15, -114], [[s * 23, -95], [s * 4, -86]])
    p.shape('#4f7a4a', curve([[-10, -84], [-3, -64], [3, -64], [10, -84]], true, 4), 1.6)
    for (const [x, y, c] of [[-9, -89, '#fbf4e2'], [0, -94, '#e8708a'], [9, -89, '#fbf4e2'], [-4, -84, '#e8708a'], [5, -84, '#fbf4e2']] as const) p.blossom(x, y, 6.6, c, x)
  })
  p.at(27, 0, () => {
    aodai(p, '#2f4f94', '#fbf4e2', C.dark)
    for (const [x, y] of [[-8, -50], [8, -50], [0, -72], [-9, -98], [9, -98], [0, -34]] as const) p.line(oval(x, y, 4.6), 1.3, GILT, true).dot(x, y, 1.6, GILT)
    for (const s of [-1, 1]) arm(p, '#2f4f94', [s * 15, -114], [[s * 23, -94], [s * 6, -82]])
    p.at(0, -122, () => {
      facing(p, { mouth: 'smile' })
      p.shape('#2f4f94', curve([[-16, -30], [-16, -41], [0, -47], [16, -41], [16, -30], [0, -34]], true), 2.1)
      p.lines([curve([[-15, -34], [0, -39], [15, -34]]), curve([[-14, -39], [0, -43.6], [14, -39]])], 1.4, GILT)
    }, -0.08)
  }, 0, 1.05)
}
/** Where the light goes off, on top of his camera. */
const FLASH: Pt = [47, -121]
/** One more, he says, and it is the four hundredth. On one knee, because then the lanterns are in it. `shown`: he looks at what he has got. */
function snap(p: Print, shown = false): void {
  const [shirt, waistcoat, jeans, cap] = ['#e8a03a', '#7d8a5a', '#4a5674', '#d0483c'] as const
  const sole = (path: Path): Print => p.line(path, 3, '#fbf4e2')
  // The far leg carries his elbow.
  arm(p, blend(shirt, C.black, 0.2), [12, -72], [[31, -57], shown ? [40, -64] : [47, -88]], true)
  p.shape('#3f4a64', tube([[-16, -44, 10.6], [6, -50, 9.8], [25, -47, 8.8], [27, -26, 7.4], [25, -8, 6.2]]), 2.2)
  shoe(p, 25, 0, C.dark)
  sole([[20.6, -1.4], [37, -1.4]])
  // The knee on our side is on the ground, as it has been at four hundred weddings: there is a patch on it.
  p.shape(C.dark, curve([[-37, -19], [-47, -22], [-54, -14], [-52, -3], [-42, 0], [-36, -6]], true, 4), 1.9)
  sole(curve([[-51, -15], [-50.6, -5], [-43, -1.6]]))
  dress(p, jeans, curve([[-33, -40], [-26, -24], [-21, -17], [-38, -18], [-41, -10], [-38, -2.6], [-18, -1.6], [4, -1], [12, -7], [9, -17], [0, -32], [-6, -46], [-18, -50]], true), 3, 2.3)
  p.line(curve([[-21, -17], [-12, -15.6], [-5, -16]]), 1.7)
  p.shape('#8fa3c4', [[-3.6, -16], [6, -19], [10.4, -8], [0, -5]], 1.5)
  // Shirt, and a waistcoat with a pocket for everything he has ever lost.
  dress(p, shirt, curve([[-32, -40], [-34, -54], [-25, -71], [-9, -82], [6, -84], [17, -76], [16, -62], [5, -47], [-4, -36], [-18, -33]], true), 4, 2.4)
  dress(p, waistcoat, curve([[-32, -39], [-34, -54], [-25, -71], [-10, -81], [-2, -83], [4, -70], [6, -56], [-2, -40], [-8, -34], [-20, -32]], true), 4, 2.1)
  p.shape(blend(waistcoat, C.white, 0.16), [[-26, -57], [-9, -52], [-13, -38], [-29, -43]], 1.6).line([[-27, -52], [-10, -47]], 1.4)
  // The second camera, for when the first one is full.
  p.line(curve([[2, -82], [-16, -66], [-32, -46]]), 3.4).shape(C.dark, rect(-46, -48, 17, 15, 3), 2).shape('#5a5468', rect(-42, -34, 10, 9, 1), 1.8)
  p.fill('#7a7068', rect(-43.6, -45.6, 3, 10, 1), 0)
  p.at(shown ? 10 : 13, -78, () => {
    side(p, shown ? { eyes: 'shut', mouth: 'smile' } : { mouth: 'flat' })
    dress(p, cap, curve([[-15, -24], [-16, -36], [-6, -45], [9, -44], [16, -35], [15, -30], [-2, -29]], true), 4, 2.1)
    p.shape(cap, curve([[-12, -27], [-28, -29], [-30, -25], [-13, -22]], true, 4), 1.9)
  }, shown ? 0.26 : 0.03)
  p.at(shown ? 41 : 37, shown ? -73 : -103, () => {
    // Box, lens with its hood, and the lamp on top.
    p.shape(C.dark, rect(8, -7, 12, 14, 1), 1.9).shape('#5a5468', [[19, -7], [30, -10], [30, 10], [19, 7]], 2).shape('#9dbfe0', oval(30, 0, 2.6, 9), 1.7)
    p.shape(C.dark, rect(-7, -11, 16, 21, 3), 2.1).shape(C.dark, rect(-3, -16, 9, 6, 1), 1.7).fill('#7a7068', rect(-4.6, -8.6, 2.6, 15, 1), 0)
    p.shape(C.dark, rect(-4, -26, 14, 11, 2), 1.9).shape('#fbf4e2', rect(9, -26, 3.4, 11, 1), 1.5)
    if (shown) p.shape('#cfe6ff', rect(-10.6, -8, 4.4, 15, 1), 1.5)
  }, shown ? 0.5 : -0.05)
  arm(p, shirt, [1, -72], shown ? [[17, -56], [36, -65]] : [[23, -66], [36, -92]], true)
}
const flash = (p: Print): void => {
  for (let i = 0; i < 6; i++) p.at(0, 0, () => p.lens(0, 0, i % 3 ? 70 : 146, i % 3 ? 7 : 9, '#ffffff'), (i * Math.PI) / 6)
  p.dot(0, 0, 12, '#ffffff')
}

/** Thick noodles, pork, a leaf or two, and the whole evening of the woman who sells them. */
function noodles(p: Print): void {
  // Her kitchen hangs on one pole: fire at one end, everything else at the other.
  for (const s of [-1, 1]) p.line([[126 + s * 24, -22], [126 + s * 3, -96]], 1.8, '#c9a85f')
  dress(p, '#b9854a', curve([[99, -24], [153, -24], [147, -1], [105, -1]], true, 4), 4, 2.2)
  p.lines([[[102, -14], [150, -14]], [[104, -7], [148, -7]]], 1.1)
  p.shape(C.white, oval(112, -27, 9, 4), 1.6).shape(C.white, oval(118, -31, 9, 4), 1.6)
  p.shape('#5fa06a', curve([[126, -24], [130, -38], [140, -40], [148, -30], [146, -24]], true, 4), 1.7)
  p.shape('#7a3a2a', [[36, -22], [72, -22], [68, 0], [40, 0]], 2).fill('#ff9a34', rect(46, -14, 16, 9, 2), 0)
  p.shape('#c8c4cc', curve([[32, -50], [76, -50], [74, -24], [34, -24]], true, 3), 2.2).shape('#e6e2e8', oval(54, -50, 22, 5.4), 1.9).fill('#c98a4a', oval(54, -50, 17, 3.4), 0)
  p.at(98, 0, () => {
    sitting(p, 24, { top: '#d8708a', legs: C.dark, shoes: '#c9583a', near: [[18, -58], [36, -64]] })
    p.line([[37, -66], [44, -50]], 3.2, C.dark)
  }, 0, -1, 1)
  // What it is called, on a box with a light in it.
  pole(p, [8, 0], [8, -156], 4)
  p.shape('#ffc64a', rect(-34, -192, 84, 38, 3), 2.4).text('CAO LẦU', 8, -172, 20, '#a5341f')
  for (const [x, top, legs, seat] of GUESTS) p.at(x, 0, () => {
    stool(p, -2, 0, seat)
    sitting(p, 27, { top, legs, far: [[20, -62], [32, -58]] })
    p.shape(C.white, curve([[22, -66], [46, -66], [41, -54], [27, -54]], true, 4), 1.9).line([[25, -61], [43, -61]], 1.3, C.blue)
    // The noodles are in the air, and there they stay.
    for (const k of [-3, 0, 3]) {
      p.line(curve([[34 + k * 0.5, -88], [33 + k, -78], [35 + k, -66]], false, 3), 3).line(curve([[34 + k * 0.5, -88], [33 + k, -78], [35 + k, -66]], false, 3), 1.5, '#ffe0a0')
    }
    for (const k of [0, 3.4]) p.line([[14, -76 - k * 1.6], [39, -90 - k * 0.4]], 1.7, '#7a3a2a')
    arm(p, top, [-1, -79], [[8, -58], [17, -78]])
  })
}
const GUESTS = [[-104, '#4f8a72', '#5a4a3e', '#d0483c'], [-40, '#e8a03a', '#4a5674', '#4a8fd0']] as const
/** The heads apart from the rest: two guests who have just forgotten to eat, and her. Origin 80 centimetres above the ground. */
function eaters(p: Print, goat: boolean): void {
  for (const [i, [x]] of GUESTS.entries()) p.at(x + 1, -7, () => side(p, { bun: i > 0, mouth: 'wow', hair: i ? C.black : '#3a2c24' }), goat ? 0 : 0.2, goat ? -1 : 1, 1)
  p.at(97, -4, () => {
    side(p, { bun: true, mouth: goat ? 'wow' : 'smile', eyes: goat ? 'open' : 'shut' })
    leafHat(p, '#4ab4d4')
  }, goat ? 0 : -0.12, -1, 1)
}

// The river at our feet --------------------------------------------------------------------------

/** Where one washes the rice, waits for a boat, and lets go of a light. */
function steps(p: Print): void {
  for (let i = 0; i < 6; i++) {
    const [w, y] = [212 + i * 15, -122 + i * 21]
    p.fill(C.black, rect(-w / 2 - 2, y - 2, w + 4, 25, 1), 0)
    p.wash([[0, '#6f5a70'], [0.5, '#b89a9c'], [1, '#6f5a70']], rect(-w / 2, y, w, 8.6, 0), [-w / 2, 0], [w / 2, 0])
    p.wash([[0, '#453550'], [0.5, '#7c6270'], [1, '#453550']], rect(-w / 2, y + 9, w, 12, 0), [-w / 2, 0], [w / 2, 0])
    for (const x of [0.2, 0.46, 0.73]) p.fill('#3a2a40', rect(-w / 2 + w * (x + (i % 2) * 0.12), y + 9.4, 1.4, 11.6, 0), 0)
    // Worn hollow in the middle, by four hundred years of feet.
    p.fill('#d8bcae', curve([[-58, y + 1.4], [0, y + 3.4], [58, y + 1.4], [0, y + 6]], true, 4), 0)
  }
  p.fill('#5f7a5c', curve([[-146, 4], [-120, -5], [-70, -1], [-24, -6], [40, -2], [96, -6], [146, 4], [60, 9], [-70, 9]], true), 0)
}

/** Four petals of paper folded round one candle, and somebody's wish. */
function cup(p: Print, colour: string, out = false): void {
  const back: Path = [[-11, -3], [-19, -15], [-6, -10], [0, -17], [6, -10], [19, -15], [11, -3]]
  const front = curve([[-17, -9], [-6, -6], [0, -9], [6, -6], [17, -9], [11, 2], [0, 4], [-11, 2]], true, 4)
  p.fill(C.black, grown(back, 1.7), 0).fill(blend(colour, C.black, 0.2), back, 0).fill(C.black, rect(-3.6, -17, 7.2, 13, 1), 0).fill('#fff4d0', rect(-2.4, -16, 4.8, 12, 1), 0)
  p.fill(C.black, grown(front, 1.7), 0).fill(colour, front, 0)
  if (out) p.line(curve([[0, -18], [3, -25], [-2, -31], [2, -39]]), 1.6, '#c9b8c4')
  else p.fill('#ff9a34', curve([[0, -33], [4.4, -23], [0, -17], [-4.4, -23]], true, 4), 0).fill('#fff6d2', curve([[0, -28], [2.4, -22], [0, -18], [-2.4, -22]], true, 4), 0)
}
const CUPS = { pink: '#ff7aa2', sky: '#6fc4e0', yellow: '#ffcf4a', red: '#ff6a4a' } as const

/** Twenty in her lap, one candle for all of them, and the largest is for you. */
function granny(p: Print): void {
  // What one costs.
  p.line([[-92, 0], [-90, -40]], 4.4).line([[-92, 0], [-90, -40]], 1.6, '#c9a85f')
  p.at(-90, -64, () => {
    dress(p, '#e8cf9a', [[-42, -25], [41, -28], [43, 22], [-40, 25]], 3, 2.2)
    p.text('HOA ĐĂNG', 0, -10, 16.4, '#a5341f').text('10K', 0, 10, 21, '#2f4f94')
  }, -0.05)
  const [top, legs] = ['#8a4a6a', '#3a3040']
  // Knees up, on the last dry step.
  dress(p, top, curve([[-10, -80], [-20, -74], [-24, -48], [-22, -20], [22, -20], [24, -48], [20, -74], [10, -80], [0, -78]], true), 5, 2.4)
  for (const s of [-1, 1]) {
    p.shape(legs, tube([[s * 12, -22, 11], [s * 22, -44, 11.4], [s * 20, -24, 9], [s * 17, -6, 7.6]]), 2.2)
    p.shape('#c9583a', curve([[s * 8, -5], [s * 16, -8], [s * 26, -5], [s * 27, 0], [s * 8, 0]], true, 4), 1.8)
  }
  p.line(curve([[0, -76], [1, -62], [0, -54]]), 1.3)
  p.at(0, -78, () => facing(p, { hair: C.grey, bun: true, mouth: 'smile', look: 1.4 }), 0.05)
  // The tray.
  dress(p, '#c98a4a', curve([[-44, -50], [44, -50], [38, -36], [-38, -36]], true, 4), 4, 2.2)
  for (const [x, y, c] of [
    [-31, -50, 'pink'], [-11, -51, 'yellow'], [10, -51, 'sky'], [31, -50, 'red'], [-21, -45, 'yellow'], [0, -45, 'red'], [21, -45, 'pink'],
  ] as const) p.at(x, y, () => cup(p, CUPS[c]), 0, 0.62)
  arm(p, top, [-18, -70], [[-36, -62], [-40, -52]])
  arm(p, top, [18, -70], [[40, -58], [56, -78]])
  p.at(62, -84, () => cup(p, CUPS.pink), 0.06, 1.16)
}

/** Heels on the ground, chin over the knees, looking right. The head goes on (9, -72). */
function squatting(p: Print, top: string, legs: string, reach: readonly [Pt, Pt]): void {
  p.shape(blend(legs, C.black, 0.24), tube([[-10, -20, 10], [12, -38, 9.6], [25, -45, 8.2], [22, -25, 6.8], [15, -6, 5.8]]), 2.2)
  p.shape(C.skin, curve([[10, -8], [18, -8], [29, -3], [28, 0], [9, 0]], true, 4), 1.8)
  p.shape(legs, tube([[-14, -20, 11], [5, -39, 10], [19, -47, 8.6], [15, -26, 7.2], [8, -6, 6]]), 2.2)
  p.shape(C.skin, curve([[2, -8], [10, -9], [22, -3.6], [21, 0], [2, 0]], true, 4), 1.8)
  dress(p, top, curve([[-3, -74], [8, -77], [16, -69], [11, -46], [0, -24], [-20, -13], [-27, -25], [-19, -53]], true), 4, 2.4)
  arm(p, top, [4, -64], reach, true)
}

/** He blows so that it sails faster. Then it goes out. Every time. */
function kids(p: Print, out: boolean): void {
  p.at(-50, 0, () => {
    squatting(p, '#5fa06a', '#3f4a74', [[16, -42], [30, -36]])
    p.at(9, -72, () => {
      side(p, { mouth: out ? 'wow' : 'sigh', eyes: out ? 'open' : 'shut' })
      if (!out) p.shape(C.skin, oval(10.6, -13.4, 5, 4.4), 1.5).lines([[[21, -11], [30, -8]], [[21, -8], [29, -3]], [[20, -5], [26, 1]]], 1.5, C.white)
    }, 0.26)
  }, 0, 0.82)
  p.at(52, 0, () => {
    squatting(p, '#f2b8c4', '#c9583a', [[24, -36], [42, -14]])
    p.at(9, -72, () => {
      p.shape(C.black, curve([[-12, -30], [-24, -34], [-31, -22], [-27, -10], [-22, -20], [-13, -22]], true), 1.8)
      side(p, { eyes: out ? 'open' : 'shut', mouth: out ? 'flat' : 'smile' })
      p.dot(-14, -28, 3.4, C.red)
    }, out ? 0.02 : 0.3)
  }, 0, -0.78, 0.78)
  p.at(4, 5, () => cup(p, CUPS.yellow, out), out ? 0 : 0.1, 1.1)
}

/** So many wishes, all going the same way as you. */
const drifting = (p: Print, all: readonly (readonly [x: number, y: number, colour: keyof typeof CUPS, size: number])[]): void => {
  for (const [x, y, c, size] of all) {
    for (let i = 0; i < 4; i++) p.lens(x + (i % 2 ? 2 : -2), y + 5 + i * 5, 26 - i * 4, 2.2, dusk('#ffcf7a'), 0.7 - i * 0.14)
    p.at(x, y, () => cup(p, CUPS[c]), x % 2 ? 0.06 : -0.05, size)
  }
}

/** It has been in the queue since the bridge and thinks that one swims with a light on now. */
function duckling(p: Print): void {
  p.shape(C.white, curve([[-34, -14], [-42, -24], [-28, -20], [-8, -21], [8, -20], [14, -10], [8, 0], [-18, 1], [-30, -4]], true), 2.1)
  p.line(curve([[-22, -13], [-10, -8], [2, -13]]), 1.5)
  p.shape(C.white, curve([[2, -16], [4, -30], [12, -38], [22, -36], [24, -28], [17, -23], [14, -10]], true), 2)
  p.shape('#ffa52e', curve([[23, -32], [35, -29], [34, -25], [23, -26]], true, 4), 1.6).dot(16.6, -31, 1.7)
  p.fill(C.white, oval(8, -13, 6, 5), 0)
  p.at(-13, -20, () => cup(p, CUPS.red), -0.06, 0.8)
}

const BOARDS = '#94503a'
/** Somebody sitting on the floor of a boat, as far as the boat lets us see. The head goes on (1, -76). */
function aboard(p: Print, top: string, near?: readonly [Pt, Pt], far?: readonly [Pt, Pt]): void {
  if (far) arm(p, blend(top, C.black, 0.2), [3, -68], far)
  dress(p, top, curve([[-9, -76], [3, -79], [11, -70], [13, -48], [12, -18], [-15, -18], [-15, -46], [-14, -66]], true), 4, 2.4)
  if (near) arm(p, top, [-1, -68], near)
}
/** Two lift their feet, one rows, and five lanterns come along for the ride. */
function sampan(p: Print): void {
  const top = curve([[-262, -74], [-206, -48], [-90, -36], [80, -36], [196, -50], [264, -88]], false, 8)
  // Cane and silk.
  for (const x of [74, 214]) pole(p, [x, -30], [x, -133], 3.4)
  pole(p, [58, -130], [230, -131], 3.2)
  for (const [i, x] of [86, 113, 143, 172, 201].entries()) { const [shape, silk] = KINDS[[0, 2, 1, 5, 3][i]!]!; hung(p, x, -129, shape, silk, 0.6) }
  // Her, with one long oar.
  p.at(-196, 0, () => {
    aboard(p, '#5a4a80', [[22, -58], [44, -52]], [[24, -66], [48, -66]])
    p.at(1, -76, () => { side(p, { bun: true }); leafHat(p, '#e83e7a') }, 0.04)
  })
  // Two who came a long way for this. They were looking at the bridge.
  p.at(-66, 0, () => {
    aboard(p, '#e8a03a', [[14, -50], [24, -36]])
    p.at(1, -76, () => {
      side(p, { hair: '#c9763a', mouth: 'wow', eyes: 'up' })
      p.shape('#c9763a', curve([[3, -6], [10, -8.6], [17, -8], [15, 2], [8, 5], [2, 0]], true, 4), 1.7).shape(C.brick, oval(12.4, -9, 2.8, 2.8), 1.4)
    }, -0.1)
  }, 0, -1, 1)
  p.at(2, 0, () => {
    aboard(p, '#4ab4a0', undefined, [[-14, -50], [-4, -36]])
    p.at(1, -76, () => { side(p, { hair: '#e8c46a', bun: true, mouth: 'wow' }) }, -0.06)
  }, 0, -1, 1)
  const hull: Pt[] = [...top, ...curve([[264, -88], [248, -44], [196, -14], [90, 1], [-90, 1], [-200, -12], [-248, -40], [-262, -74]], false, 8)]
  p.fill(blend(BOARDS, C.black, 0.34), hull)
  p.inside(hull, () => {
    p.fill(BOARDS, hull.map(([x, y]): Pt => [x - 5, y - 9]), 0)
    p.fill('#4a8f9c', bough(top.map(([x, y]): Pt => [x, y + 5]), 9, 9), 0)
  })
  p.line(hull, 2.4, C.black, true).line(top.slice(2, -2).map(([x, y]): Pt => [x, y + 11]), 1.5).line(curve([[-226, -34], [-90, -14], [90, -14], [222, -32]]), 1.3)
  // One hand is over the side, and a light is on its way.
  arm(p, '#4ab4a0', [3, -68], [[26, -44], [40, -20]])
  p.at(48, -8, () => cup(p, CUPS.pink), 0.08, 1.05)
  p.fill(C.black, bough([[-164, -72], [-96, 8]], 6.4, 6), 0).fill('#c9a85f', bough([[-164, -72], [-96, 8]], 3.2, 3), 0)
  for (const [x, y] of [[-150, -53], [-147, -63]] as const) hand(p, x, y, 5)
  p.shape('#c9a85f', curve([[-102, 0], [-94, -2], [-78, 22], [-84, 28], [-96, 14]], true, 4), 1.9)
}

/** Every boat here has eyes, so that it finds its way home. Tonight they are looking at something else. */
const pupil = (p: Print): void => void p.dot(0, 0, 10.6).dot(-3, -4, 3, C.white)
function prow(p: Print): void {
  const hull = curve([[-150, -48], [-90, -58], [10, -78], [84, -106], [96, -100], [84, -58], [48, -6], [20, 20], [-150, 20]], true, 6)
  p.fill('#4a2a34', hull)
  p.inside(hull, () => {
    p.fill('#743c34', hull.map(([x, y]): Pt => [x - 6, y - 7]), 0)
    p.fill('#3f7a8c', bough(curve([[-160, -40], [-90, -49], [10, -69], [90, -98]]), 13, 13), 0)
  })
  p.line(hull, 2.6, C.black, true).lines([curve([[-150, -30], [-80, -39], [20, -58], [80, -84]]), curve([[-150, -2], [-60, -10], [30, -30], [66, -46]])], 1.5)
  p.shape(C.white, curve([[4, -38], [18, -53], [40, -57], [56, -52], [42, -36], [20, -30]], true), 2.3)
  p.line(curve([[72, -92], [96, -70], [92, -20], [104, 12]]), 5).line(curve([[72, -92], [96, -70], [92, -20], [104, 12]]), 2.4, '#c9a85f')
}

/** Out there, too far for lines: somebody who pushes, two who have stopped talking, and their lights. */
function ferry(p: Print, hers: boolean): void {
  const hull = curve([[-78, -17], [-50, -8], [0, -6], [50, -8], [80, -19], [64, -3], [30, 2], [-34, 2], [-62, -3]], true, 5)
  passer(p, -58, -7, 34, dusk('#6a3a5c'), { legs: dusk('#3a2438'), hat: '#f0d8a0', skin: '#e0a880' })
  p.fill(dusk('#c0986a'), bough([[-50, -30], [-34, 6]], 1.4, 1.4), 0)
  if (hers) p.at(-4, -5, () => hooded(p), 0, 0.2)
  else for (const [x, c] of [[-22, '#c0503c'], [-8, '#3f7a8c']] as const) {
    p.fill(c, curve([[x - 5, -4], [x - 4.6, -15], [x, -18], [x + 4.6, -15], [x + 5, -4]], true, 3), 0)
    p.dot(x, -21.6, 3.6, '#e0a880').fill('#241624', oval(x - 0.6, -23, 3.8, 2.8), 0)
  }
  for (const x of hers ? [26, 62] : [8, 62]) p.fill(dusk('#6a4a4a'), rect(x, -36, 1.4, 32, 0), 0)
  p.fill(dusk('#6a4a4a'), rect(hers ? 26 : 8, -37, hers ? 38 : 56, 1.4, 0), 0)
  for (const [i, x] of (hers ? [33, 45, 57] : [16, 28, 40, 53]).entries()) {
    const [shape, silk] = KINDS[(i * 3 + (hers ? 2 : 0)) % KINDS.length]!
    p.at(x, -36, () => lantern(p, shape, SILK[silk], true, 1), 0, 0.2)
  }
  p.fill(dusk('#6a3a3c'), hull, 0)
  p.inside(hull, () => p.fill(dusk('#a05a44'), hull.map(([x, y]): Pt => [x - 1, y - 3.4]), 0))
}

const NEAR: Record<string, Cut> = {
  steps: { w: 300, h: 126, under: 12, draw: steps },
  granny: { w: 290, h: 123, draw: granny, lamps: [candle(0, -48, 130, 1), candle(62, -104, 90, 0.9)] },
  kids: { w: 170, h: 104, under: 18, draw: (p) => kids(p, false), lamps: [candle(4, -20, 130, 1)] },
  kidsB: { w: 170, h: 104, under: 18, draw: (p) => kids(p, true) },
  sampan: { w: 548, h: 142, under: 32, draw: sampan, lamps: [lamp(100, -100, 130), lamp(186, -100, 130), lamp(40, -30, 110, 0.9), lamp(-60, -80, 120, 0.6), lamp(-190, -80, 110, 0.6)] },
  cupsA: {
    w: 190, h: 40, under: 34, lamps: [-72, -14, 66].map((x) => candle(x, -16, 64)),
    draw: (p) => drifting(p, [[-72, -4, 'pink', 0.92], [-14, 6, 'yellow', 1.06], [66, -2, 'sky', 0.96]]),
  },
  cupsB: { w: 120, h: 40, under: 34, lamps: [-34, 31].map((x) => candle(x, -16, 64)), draw: (p) => drifting(p, [[-34, 2, 'red', 1], [31, -4, 'yellow', 0.9]]) },
  duckling: { w: 96, h: 58, draw: duckling, lamps: [candle(-13, -36, 80)] },
  prow: { w: 300, h: 112, under: 4, draw: prow, lamps: [lamp(20, -90, 150, 0.6)] },
  pupil: { w: 26, h: 13, under: 13, draw: pupil },
  ferry: { w: 170, h: 46, under: 5, draw: (p) => ferry(p, false), lamps: [lamp(34, -26, 52), lamp(-16, -16, 40, 0.7)] },
  ferryHers: { w: 170, h: 46, under: 5, draw: (p) => ferry(p, true), lamps: [lamp(45, -26, 46), lamp(-4, -20, 44, 0.8)] },
}

// Where it all hangs -----------------------------------------------------------------------------

/**
 * Strings of silk, each from one cord to the next: where it begins (picture metres from the middle of the page), how far down it hangs, how deep, how
 * large. `hang`: down from the top of the page. The others keep to the roofs, or they would hang in the name of the town on a phone.
 */
interface Line { x: number; down: number; depth: number; size: number; first: number; many: number; slope?: number; hang?: true }
const [LONG, SAG] = [7.2, 0.42]
const LINES: readonly Line[] = [
  ...[-13.4, -6.2, 1, 8.2].map((x, i): Line => ({ x, down: -3.55, depth: 0.24, size: 0.86, first: i * 3, many: 8 })),
  // Closer to the eye, and only where a wide page has nothing in the sky yet.
  { x: 3.1, down: 0.02, depth: 0.075, size: 1.02, first: 2, many: 6, slope: -0.32, hang: true },
]
interface Silken { dx: number; down: number; depth: number; size: number; kind: number; on: number; hang?: true }
/** Metre of the road at which the lantern that far along comes on: the light runs ahead of the bike, from the left to the right. */
const wakes = (x: number, depth: number): number => (x + 5.4 + 29 * depth) / (0.556 + 1.207 * depth) - 1
const SILKS: readonly Silken[] = LINES.flatMap((l) => Array.from({ length: l.many }, (_, i): Silken => {
  const t = (i + 0.5) / l.many
  const dx = l.x + LONG * t
  const size = l.size * [1.06, 0.86, 1, 0.92, 1.1, 0.88, 0.98][(i * 2 + l.first) % 7]!
  const down = l.down + (l.slope ?? 0) * t + SAG * 4 * t * (1 - t)
  return { dx, down, depth: l.depth, size, kind: (l.first + i * 3) % KINDS.length, on: wakes(dx, l.depth), hang: l.hang }
}))

const HERO = 0.17
/** The town, from the left to the right, in picture metres from the middle of the bridge: where, which house, which way round. */
const TOWN = [[-10.2, 1, true], [-8.62, 2, false], [-7, 0, true], [-5.5, 1, false], [-3.92, 2, true], [3.92, 0, false], [5.42, 1, true], [7, 2, false], [8.6, 0, true]] as const
const opens = (dx: number): number => Math.max(5, 14 + dx * 1.1)
const BRIDGE_ON = 12

const ROADSIDE: Record<string, Cut> = {
  shop: { w: 364, h: 284, draw: shop, lamps: [lamp(-88, -180, 170), lamp(-88, -84, 150, 0.9), lamp(80, -196, 150)] },
  crooked: { w: 196, h: 256, draw: (p) => crooked(p, 1) },
  crookedB: { w: 196, h: 256, draw: (p) => crooked(p, -1) },
  tailor: { w: 270, h: 240, draw: (p) => tailor(p, false), lamps: [lamp(-30, -150, 210, 0.95, '#ffe0a8')] },
  tailorB: { w: 270, h: 240, draw: (p) => tailor(p, true), lamps: [lamp(-30, -150, 210, 0.95, '#ffe0a8')] },
  elders: { w: 200, h: 160, draw: (p) => elders(p, false), lamps: [lamp(0, -110, 170, 0.7)] },
  eldersB: { w: 200, h: 160, draw: (p) => elders(p, true), lamps: [lamp(0, -110, 170, 0.7)] },
  cyclo: { w: 250, h: 172, draw: cyclo, lamps: [lamp(49, -140, 150, 0.9)] },
  marigolds: { w: 190, h: 48, draw: marigolds },
  couple: { w: 130, h: 188, draw: couple, lamps: [lamp(-10, -110, 150, 0.9, '#ffe8c0')] },
  snap: { w: 142, h: 126, draw: (p) => snap(p), lamps: [lamp(16, -70, 120, 0.6)] },
  snapped: { w: 142, h: 126, draw: (p) => snap(p, true), lamps: [lamp(20, -80, 120, 0.7)] },
  flash: { w: 150, h: 40, under: 40, draw: flash, lamps: [lamp(0, 0, 320, 1, '#ffffff')] },
  noodles: { w: 320, h: 200, draw: noodles, lamps: [lamp(8, -150, 190), { ...lamp(54, -20, 90, 0.7, '#ff9a4a'), flicker: true }] },
  eating: { w: 282, h: 64, under: 4, draw: (p) => eaters(p, false) },
  gaping: { w: 282, h: 64, under: 4, draw: (p) => eaters(p, true) },
}

// The river keeps a copy -------------------------------------------------------------------------

const hash = (n: number): number => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** Under every lamp a ladder of short cuts, from the far bank down to your feet. One path for each colour, so that a hundred lanterns cost no more than six. */
function ladders(f: Field, from: number, to: number, strength: number): void {
  const { g, w, at, time } = f
  const pic = Math.min(f.y(0) / 4.4, w / 5)
  const steps = new Map<string, Path2D>()
  const ladder = (colour: string, x: number, wide: number, since: number, seed: number): void => {
    if (since < 0 || x < -40 || x > w + 40) return
    const path = steps.get(colour) ?? new Path2D()
    steps.set(colour, path)
    // It runs down the water when the lamp comes on.
    const end = from + (to - from) * Math.min(1, since * 1.4)
    for (let i = 0, y = from + 2; y < end && i < 26; i++) {
      const t = (y - from) / (to - from)
      const [thick, half] = [1.3 + t * 2.2, wide * (0.42 + t * 0.7) * (0.4 + hash(seed + i * 1.7) * 0.8)]
      const mid = x + (hash(seed + i * 2.3 + 9) - 0.5) * wide * (0.3 + t) + Math.sin(time * 1.5 + i * 1.3 + seed) * wide * 0.14
      path.moveTo(mid - half, y)
      path.quadraticCurveTo(mid, y - thick, mid + half, y)
      path.quadraticCurveTo(mid, y + thick, mid - half, y)
      y += 4.6 + t * 6.5 + hash(seed + i * 3.1 + 4) * 3
    }
  }
  SILKS.forEach((s, i) => ladder(SILK[KINDS[s.kind]![1]], w / 2 - (at - 24) * s.depth * f.m(1) + s.dx * pic, 9 + 5 * s.size, at - s.on, i * 7.7))
  const mid = w / 2 - (at - 24) * 0.055 * f.m(1) + HERO * w
  TOWN.forEach(([dx], i) => ladder(SILK.yellow, mid + dx * pic, 26, at - opens(dx), i * 5.3 + 400))
  for (const x of [-1.05, 0, 1.05]) ladder('#ffd88a', mid + x * pic, 20, at - BRIDGE_ON, x * 9 + 70)
  g.globalAlpha = strength
  for (const [colour, path] of steps) {
    const fade = g.createLinearGradient(0, from, 0, to)
    const c = dusk(colour)
    fade.addColorStop(0, c + 'e6')
    fade.addColorStop(1, c + '26')
    g.fillStyle = fade
    g.fill(path)
  }
  g.globalAlpha = 1
}

const land: Land = {
  light: {
    sky: [[0, dusk('#141d42')], [0.22, dusk('#232b58')], [0.44, dusk('#634476')], [0.6, dusk('#a86272')], [0.74, dusk('#c88a6c')], [1, dusk('#c8986a')]],
    haze: dusk('#b8806c'),
    tint: TINT,
    coat: '#ead2da',
    dark: 0.8,
  },
  cuts: {
    beyond: { w: 900, h: 116, sharp: 0.5, draw: beyond },
    palms: { w: 110, h: 214, under: 3, draw: (p) => { areca(p, -10, 186, 9, dusk('#7a4c62'), 172); areca(p, 10, 150, -7, dusk('#7a4c62'), 148) } },
    bridge: { w: 536, h: 204, under: 4, draw: (p) => bridge(p, false) },
    bridgeLit: { w: 420, h: 196, under: 4, draw: (p) => bridge(p, true), lamps: [lamp(0, -84, 150, 0.9), lamp(-112, -78, 128, 0.8), lamp(112, -78, 128, 0.8), lamp(0, -168, 90, 0.6)] },
    ...Object.fromEntries(HOUSES.flatMap((b, i): [string, Cut][] => [
      [`house${i}`, { w: b.w + 20, h: b.h * 1.27 + 16, under: 3, draw: (p) => house(p, b) }],
      [`lit${i}`, { w: b.w + 20, h: b.h, under: 3, draw: (p) => lights(p, b), lamps: [lamp(0, -b.h * 0.26, 116, 0.9), lamp(0, -b.h * 0.72, 70, 0.5)] }],
    ])),
    bush: { w: 150, h: 184, draw: (p) => bougainvillea(p, 5) },
    quay: { w: 600, h: 40, under: 4, draw: quay },
    ...ROADSIDE,
    ...NEAR,
    ...Object.fromEntries(KINDS.flatMap(([shape, silk], i): [string, Cut][] => {
      const [{ w, high }, colour] = [SHAPES[shape], SILK[silk]]
      const paper = { w, h: 3, under: 21 + high * 1.56 }
      return [
        [`silk${i}`, { ...paper, draw: (p) => lantern(p, shape, colour, false) }],
        [`glow${i}`, { ...paper, draw: (p) => lantern(p, shape, colour, true), lamps: [lamp(0, 17 + high * 0.56, 82, 0.95, blend(colour, '#ffd9a0', 0.42))] }],
      ]
    })),
  },
  plain: {
    wash: [[0, dusk('#b87a62')], [0.35, dusk('#8f5a62')], [1, dusk('#54395c')]], marks: 'lens', ink: dusk('#c08a70'), shine: dusk('#7a4a68'),
    paint: (f) => ladders(f, f.y(0.07), f.y(1), 0.5),
  },
  bank: { deep: 26, wash: [[0, '#6a5566'], [1, '#4a3a4c']], marks: 'paving', ink: '#3a2c3e', shine: '#8a7284' },
  near: {
    wash: [[0, dusk('#4a3560')], [0.4, dusk('#261f48')], [1, dusk('#0f1836')]], marks: 'lens', ink: dusk('#6a4668'), shine: dusk('#302850'), mirror: 0.36, level: true,
    paint: (f) => ladders(f, f.top, f.foot, 0.95),
  },
  road: { tar: '#6a5566', edge: '#3a2a3c', line: '#c8b0a8' },
  lay({ put, live }) {
    put('beyond', 24, 0.03, { dx: -4.4 })
    put('beyond', 24, 0.03, { dx: 4.5, flip: true })
    // Never behind the crest of the bridge, on either screen.
    for (const [dx, size] of [[-8.6, 1], [-6.7, 0.88], [-4.9, 1.02], [-2.05, 0.96], [5.35, 1], [7.1, 0.9], [8.9, 1.02]] as const) put('palms', 24, 0.0301, { dx, size, flip: size < 1 })
    for (const [dx, i, flip] of TOWN) {
      put(`house${i}`, 24, 0.055, { across: HERO, dx, flip, size: 0.84, mirror: 0.4 })
      put(`lit${i}`, 24, 0.0552, { across: HERO, dx, flip, size: 0.84, mirror: 0.45, when: [opens(dx) - 24, 99] })
    }
    put('bush', 24, 0.0554, { across: HERO, dx: -4.72, size: 0.86, mirror: 0.4 })
    put('bush', 24, 0.0554, { across: HERO, dx: 6.2, flip: true, size: 0.8, mirror: 0.4 })
    put('bridge', 24, 0.0555, { across: HERO, mirror: 0.45 })
    put('bridgeLit', 24, 0.0556, { across: HERO, mirror: 0.5, when: [BRIDGE_ON - 24, 99] })
    for (const dx of [-11.2, -5.2, 5.2, 11.2]) put('quay', 24, 0.062, { across: HERO, dx })
    for (const l of LINES) live(24, l.depth, ({ g }) => {
      const [half, rise] = [LONG * 50, (l.slope ?? 0) * 100]
      g.strokeStyle = KEY
      g.lineWidth = 1.7
      g.beginPath()
      g.moveTo(-half, 0)
      g.quadraticCurveTo(0, SAG * 200 + rise / 2, half, rise)
      g.stroke()
      // Where two of them meet, a cord goes up to a house on our own side.
      g.lineWidth = 1.1
      g.beginPath()
      g.moveTo(-half, 0)
      g.quadraticCurveTo(-half - 16, -110, -half - 100, -700)
      g.stroke()
    }, { hang: l.hang, dx: l.x + LONG / 2, up: -l.down })
    for (const s of SILKS) {
      const look = { hang: s.hang, dx: s.dx, up: -s.down, size: s.size, moves: 'sway' } as const
      put(`silk${s.kind}`, 24, s.depth + 0.0001, { ...look, when: [-99, s.on - 24] })
      put(`glow${s.kind}`, 24, s.depth + 0.0001, { ...look, when: [s.on - 24, 99] })
    }

    put('shop', 8.6, 0.93)
    put('crooked', 8.6, 0.931, { dx: 0.9, turns: ['crookedB'], every: 1.4 })
    put('tailor', 14.8, 0.94, { when: [-99, -1.7] })
    put('tailorB', 14.8, 0.94, { when: [-1.7, 99] })
    put('elders', 19.8, 0.95, { when: [-99, -1.5] })
    put('eldersB', 19.8, 0.95, { when: [-1.5, 99] })
    put('cyclo', 23, 0.94)
    // From 25 to 31 there is nothing on our side: somebody of yours lives there.
    put('couple', 34.6, 0.94)
    put('marigolds', 36.6, 0.95)
    put('snap', 33, 0.955, { when: [-99, -1.5] })
    put('snap', 33, 0.955, { flip: true, when: [-1.5, -0.55] })
    put('snapped', 33, 0.955, { flip: true, when: [-0.55, 99] })
    put('flash', 33, 0.96, { dx: (-FLASH[0] * 0.955) / 100, up: (-FLASH[1] * 0.955) / 100, when: [-1.42, -1] })
    put('noodles', 39.4, 0.94)
    put('eating', 39.4, 0.941, { up: 0.8, when: [-99, -1.5] })
    put('gaping', 39.4, 0.941, { up: 0.8, when: [-1.5, 99] })
    live(39.4, 0.942, ({ g, time }) => {
      g.strokeStyle = '#fff4e4'
      g.lineCap = 'round'
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.35 + i / 3) % 1
        g.globalAlpha = Math.sin(t * Math.PI) * 0.5
        g.lineWidth = 4 + t * 7
        const [x, y] = [(i - 1) * 9, -t * 62]
        g.beginPath()
        g.moveTo(x, y)
        g.bezierCurveTo(x + 9, y - 10, x - 11, y - 20, x + Math.sin(time * 1.3 + i) * 6, y - 32)
        g.stroke()
      }
    }, { dx: 0.54, up: 0.56 })

    // Out on the water between us and the town.
    for (const [at, depth, rides] of [[7, 0.46, 0.1], [18, 0.62, -0.2], [37, 0.5, 0], [52, 0.42, 0.1]] as const) {
      put('ferry', at, depth, { rides, flip: rides < 0, moves: 'float', pace: 0.7, mirror: 0.4, size: 0.8 + depth * 0.7 })
    }
    put('ferryHers', 27, 0.36, { rides: 0.1, moves: 'float', pace: 0.6, mirror: 0.4, size: 1 })

    // And at our feet.
    put('steps', 12.4, 1.95)
    put('granny', 12.4, 1.951, { up: 0.18 })
    put('sampan', 20.6, 1.95, { rides: 0.2, moves: 'float', pace: 0.6, mirror: 0.35 })
    put('steps', 33.4, 1.95)
    put('kids', 33.4, 1.951, { up: 0.03, turns: ['kidsB'], every: 1.5 })
    const wishes = [
      [2, 1.6], [6.6, 1.72], [9, 1.5], [15.6, 1.6], [18, 2.3], [23.4, 1.5], [25.6, 1.78], [28, 1.6], [30, 2.2], [36.6, 1.62],
      [39, 1.9], [41.4, 1.52], [44, 1.75], [46.4, 1.6], [5, 2.5], [11, 2.8], [21, 2.7], [27, 2.7], [35, 2.6], [42, 2.6],
    ] as const
    for (const [i, [at, depth]] of wishes.entries()) {
      put(i % 2 ? 'cupsB' : 'cupsA', at, depth, { rides: 0.12 + (i % 3) * 0.06, moves: 'float', flip: i % 4 > 1 })
    }
    put('duckling', 29.2, 1.72, { rides: 0.2, moves: 'float' })
    for (const at of [16.4, 40]) {
      put('prow', at, 2, { foot: true, up: -0.12 })
      put('pupil', at, 2.001, { foot: true, dx: 0.39, up: 0.32, when: [-99, 0.2] })
      put('pupil', at, 2.001, { foot: true, dx: 0.24, up: 0.32, when: [0.2, 99] })
    }
  },
}

export { land }
