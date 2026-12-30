import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { bike } from '../art/people.ts'
import { rng } from '../sim/rng.ts'
import type { Field, Land, Live, Look } from './land.ts'

/**
 * Hải Vân, "sea and clouds", at sunrise. The road climbs out of a cloud, and then the whole world is there: the old brick gate on its saddle,
 * peaks in the first sun, a sea of cloud, and through a hole in it, far below, the real sea and the last train before Tết.
 * We look west. The sun comes up behind us, so there is none in the picture, only what it does to everything.
 */

const KEY = '#16383f'
/** The old gate: brick that two hundred winters have rained on, its joints, and the side the morning has not got to yet. */
const BRICK = '#8d6a52'
const JOINT = '#6f5140'
const DUSK = '#4f434f'
const HAZE = '#ffdcb8'
/** The inside of the cloud, from the top of the page to the bottom, and how many metres of it there are in which you see nothing else. */
const FOG = ['#a9c4e0', '#dcd6e4', '#fcefe6'] as const
const BLIND = 17

// Far away -------------------------------------------------------------------------------------------

/** Forest on a ridge: no edge up there is smooth. */
const wooded = (line: Path, by: number, seed: number): Pt[] => {
  const r = rng(seed)
  return line.map(([x, y], i): Pt => (i && i < line.length - 1 ? [x + (r() - 0.5) * by, y - r() * by] : [x, y]))
}
/** A mountain at sunrise, seen with the sun in our backs: gold at the top, where it is already day, blue at the foot, and blue in every ravine. */
function massif(p: Print, outline: Path, tones: readonly [gold: string, rose: string, blue: string], ravines: readonly Path[], flank?: Path): void {
  const [left, right, top] = [outline[0]![0] - 20, outline.at(-1)![0] + 20, Math.min(...outline.map((q) => q[1]))]
  const [gold, rose, blue] = tones
  p.wash([[0, gold], [0.34, rose], [0.72, blend(rose, blue, 0.75)], [1, blue]], outline, undefined, undefined, 0.3)
  p.inside(outline, () => {
    if (flank) p.faint(0.75, () => p.fill(blue, flank, 0))
    p.faint(0.72, () => { for (const one of ravines) p.fill(blue, curve(one, true, 4), 0) })
    p.wash([[0, HAZE + '00'], [0.6, HAZE + '66'], [1, HAZE]], [[left, top * 0.6], [right, top * 0.6], [right, 10], [left, 10]], undefined, undefined, 0)
  })
}
/** Water has cut it: thin at the ridge, broad below, with one or two side arms. */
const ravine = (x: number, y: number, long: number, lean: number, wide: number): Pt[] => [
  [x, y], [x + lean * 0.3 + wide * 0.25, y + long * 0.3], [x + lean * 0.42 + wide * 1.5, y + long * 0.4], [x + lean * 0.5 + wide * 0.5, y + long * 0.52],
    [x + lean * 0.8 + wide, y + long * 0.8], [x + lean + wide * 1.5, y + long],
  [x + lean - wide * 0.4, y + long], [x + lean * 0.7 - wide * 0.1, y + long * 0.72], [x + lean * 0.5 - wide * 1.1, y + long * 0.62],
    [x + lean * 0.4 - wide * 0.05, y + long * 0.46], [x + lean * 0.16 - wide * 0.1, y + long * 0.2],
]

/** Heads of cloud along `w` centimetres; what leaves on the right comes in again on the left, so that two of them join without a seam. */
function heads(w: number, h: number, step: number, seed: number): [x: number, y: number, r: number][] {
  const r = rng(seed)
  const n = Math.round(w / step)
  const out: [number, number, number][] = []
  for (let i = 0; i < n; i++) {
    // They come in families: a big one, and smaller ones leaning on it.
    const big = i % 3 === 0 ? 1 : 0.4 + r() * 0.35
    const [x, k] = [(i / n - 0.5) * w + (r() - 0.5) * step * 0.5, step * 0.62 * (0.62 + big * 0.5)]
    const y = -h * (0.1 + big * (0.55 + r() * 0.35)) + k * 0.55
    for (const on of [-w, 0, w]) out.push([x + on, y, k])
  }
  return out.sort((a, b) => a[1] - b[1])
}
/** A bank of the sea of cloud: every head is white on top and rose where the next one leans on it, with the carver's line inside. */
function billow(p: Print, w: number, h: number, step: number, seed: number, light: string, dark: string, foot: string, line: string): void {
  p.fill(foot, rect(-w / 2 - 20, -h * 0.1, w + 40, 220, 0), 0)
  for (const [x, y, k] of heads(w, h, step, seed)) {
    if (Math.abs(x) > w / 2 + k * 1.2 + 10) continue
    p.fill(dark, oval(x + k * 0.05, y + k * 0.03, k * 1.01, k * 0.72), 0)
    p.wash([[0, light], [0.38, light], [1, foot]], oval(x - k * 0.02, y + k * 0.03, k * 0.97, k * 0.7), [0, y - k * 0.68], [0, y + k * 0.6], 0.15)
    if (k > step * 0.52) p.line(oval(x - k * 0.05, y + k * 0.06, k * 0.76, k * 0.52, -2.75, -1.1), Math.max(1.2, k * 0.026), line)
  }
  p.wash([[0, foot + '00'], [1, foot]], rect(-w / 2 - 20, -h * 0.3, w + 40, h * 0.3 + 200, 0), [0, -h * 0.3], [0, h * 0.12], 0)
}

/** Old brickwork, to be clipped by whoever calls it: broken courses, and bricks that burnt darker or paler or were put in new the other year. */
function bricks(p: Print, x0: number, x1: number, y0: number, y1: number, t: (colour: string) => string, seed: number): void {
  const r = rng(seed)
  const [paler, darker, fresh, gone]: Path[][] = [[], [], [], []]
  const [across, upright]: Path[][] = [[], []]
  for (let y = y1, row = 0; y > y0; y -= 5, row++) for (let x = x0 - (row % 2) * 5.5 - r() * 2; x < x1; x += 11) {
    const q = r()
    const kind = q < 0.13 ? paler : q < 0.23 ? darker : q < 0.27 ? fresh : q > 0.985 ? gone : null
    kind?.push(rect(x + 0.4, y - 4.7, 10.2, 4.3, 0.6))
    if (r() < 0.72) across.push([[x + r() * 2, y], [x + 8 + r() * 3, y]])
    if (r() < 0.5) upright.push([[x, y - 0.6], [x, y - 4.2]])
  }
  for (const [colour, list] of [['#a98063', paler], ['#775743', darker], ['#a9694f', fresh], ['#4d3a35', gone]] as const) for (const one of list) p.fill(t(colour), one, 0)
  p.lines(across, 0.8, t(JOINT)).lines(upright, 0.7, t(JOINT))
}
/** Grass where the wind has left a handful of earth. */
const tuft = (x: number, y: number, k: number): Pt[] => [[x - 2.6 * k, y + 0.6], [x - 4.4 * k, y - 4.6 * k], [x - 1.4 * k, y - 1.8 * k], [x - 0.9 * k, y - 7 * k], [x + 0.8 * k, y - 1.9 * k],
  [x + 3.8 * k, y - 5.4 * k], [x + 2.6 * k, y + 0.6]]
const PASS: readonly Path[] = [[[-2.8, 3], [-2.8, -3], [-0.7, -3], [-0.7, -1]], [[2.8, 3], [2.8, -3], [0.7, -3], [0.7, -1]], [[-1.4, 0.5], [1.4, 0.5]], [[0, 0], [0, 3]]]
/** What the plaque says, from right to left as it was cut in 1826: there is no greater pass under heaven. A few strokes a word, the rain has had the rest. */
const WORDS: readonly (readonly Path[])[] = [PASS,
  [[[-3, -1.6], [-0.7, -1.6]], [[-1.7, -3], [-2.9, 2.8], [-0.9, 2.2]], [[0.6, -2.8], [0.6, 3], [2.9, 3]], [[0.6, -1.2], [2.7, -1.2]], [[0.6, 0.9], [2.6, 0.9]]],
  [[[-2.9, 0.2], [2.9, 0]]],
  [[[-2.6, -2.6], [-0.6, -2.8]], [[0.7, -2.6], [2.6, -2.8]], [[-2, -1.1], [2, -1.1], [2, 0.4], [-2, 0.4], [-2, 1.8], [2.2, 1.8]], [[0, -1.4], [0, 3.2]]],
  [[[-2.8, -2.8], [2.8, -2.8]], [[0, -2.8], [0, 3.1]], [[0.5, -0.8], [2, 0.6]]],
  [[[-2.1, -2.8], [2.1, -2.8]], [[-2.8, -0.6], [2.8, -0.6]], [[0, -2.8], [-0.3, -0.4], [-2.6, 3]], [[0.1, -0.4], [2.7, 3]]],
]
/** And on the gate toward Huế: the pass of sea and clouds. */
const NAME: readonly (readonly Path[])[] = [PASS,
  [[[-2.2, -3], [2.2, -3]], [[-2.8, -1], [-2.8, -2], [2.8, -2], [2.8, -1]], [[0, -3], [0, -0.6]], [[-1.6, 0.6], [1.6, 0.6]], [[-2.6, 1.6], [2.6, 1.6]], [[-0.4, 1.6], [-1.6, 3], [1.8, 2.8]]],
  [[[-2.9, -2.2], [-2.1, -1.6]], [[-3, 2.8], [-1.9, 0.8]], [[-0.2, -3], [-1, -1.6]], [[-0.4, -2.2], [2.8, -2.2]], [[-0.4, -0.8], [2.4, -0.8], [2.1, 2.6], [-0.8, 2.6], [-0.4, -0.8]], [[-1.2, 0.9], [3, 0.9]]],
]

/**
 * Hải Vân Quan, 1826: one round arch you can see the morning through, a worn plaque, a cap of five teeth, a wall on either side that comes down like
 * a cloud. Two hundred years of rain, one war and one restoration, and a fig tree that has outlived all three. About 135 high without the tree.
 * With `far` it is its sister on the other side of the pass, with the air of the morning over it and no tree.
 */
function gate(p: Print, far = 0): void {
  const t = (colour: string): string => (far ? blend(colour, '#a58f98', far) : colour)
  const [brick, joint, rim, shade] = [t(BRICK), t(JOINT), t('#d99c70'), t(DUSK)]
  const [stone, paler, cooler] = [t('#8b8d88'), t('#c9beab'), t('#5f6470')]
  const arch = (r: number, foot = 0): Pt[] => [[-r, foot], ...oval(0, -56, r, r * 0.98, Math.PI, Math.PI * 2), [r, foot]]
  const moved = (path: Path, dx: number, dy: number): Pt[] => path.map(([x, y]): Pt => [x + dx, y + dy])

  // The walls beside it come down in three clouds, and the joints go round with them.
  p.inside(rect(-110, -90, 220, 86, 0), () => { for (const s of [-1, 1]) for (const [i, [lobe, seam]] of ([
    [[[44, 0], [44, -72], [52, -77], [61, -76], [67, -69], [67, -60], [62, -53], [66, -30], [66, 0]], [[50, -70], [58, -70], [61, -64], [59, -57]]],
    [[[44, 0], [48, -46], [60, -54], [72, -54], [80, -48], [82, -39], [77, -32], [80, -14], [80, 0]], [[60, -47], [70, -47], [75, -41], [72, -34]]],
    [[[44, 3], [54, -20], [72, -33], [86, -33], [95, -27], [99, -17], [97, -7], [98, 3]], [[74, -26], [85, -26], [91, -19], [89, -10]]]] as [Path, Path][]).entries()) {
    const shape = curve(lobe.map(([x, y]): Pt => [x * s, y]), true, 5)
    p.fill(s < 0 ? rim : t('#94725f'), shape, 0)
    p.inside(shape, () => {
      p.fill(brick, moved(shape, 2.4, 2), 0)
      p.inside(moved(shape, 2.4, 2), () => bricks(p, s < 0 ? -100 : 44, s < 0 ? -44 : 100, -78, 0, t, 31 + i * 7 + s))
      if (s < 0) p.faint(0.36, () => p.fill(t('#dca67c'), curve([[-100, -80], [-56, -80], [-64, -62], [-60, -46], [-74, -34], [-72, -16], [-84, 4], [-104, 4]], true, 4), 0))
      else p.faint(0.74, () => p.fill(shade, moved(shape, 2.4, 2), 0))
      p.line(curve(seam.map(([x, y]): Pt => [x * s, y])), 1.5, s < 0 ? joint : t('#3d333c'))
    })
  } })

  // The block with its hole. The low sun gets in under the arch and lights the wall inside.
  const block: Pt[] = [[-54, 0], [-54, -112], [54, -112], [54, 0], ...arch(24).reverse()]
  const within: Pt[] = [...oval(0, -56, 24, 23.5, -Math.PI * 0.66, 0), [24, 0], [15, 0], [15, -53], [11, -64], [3, -72]]
  p.fill(t('#c98a63'), within, 0)
  p.inside(within, () => {
    for (let y = -4; y > -54; y -= 6) p.line([[14, y - 1], [25, y]], 0.9, t('#93664c'))
    p.fill(t('#5e4744'), curve([[-20, -90], [26, -90], [28, -52], [19, -54], [16, -62], [8, -68]], true, 4), 0)
  })
  p.block(brick, block, 0.4)
  p.inside(block, () => {
    bricks(p, -54, 54, -112, -2, t, 5)
    // Morning on the left of it, last night on the right.
    p.faint(0.4, () => p.fill(t('#dca67c'), curve([[-60, -120], [-24, -120], [-34, -98], [-28, -80], [-40, -60], [-35, -36], [-42, -14], [-38, 6], [-60, 6]], true, 5), 0))
    p.faint(0.76, () => p.fill(shade, curve([[33, -130], [40, -98], [31, -72], [39, -42], [34, 4], [80, 4], [80, -130]], true, 5), 0))
    // Where rain has run down for two hundred years, and what has grown there since.
    p.faint(0.42, () => {
      p.fill(t('#4b3f3d'), [[-54, -114], [-54, -103], [-50, -99], [-48.6, -104], [-45, -102], [-42.6, -72], [-40.6, -101], [-37, -99], [-35.4, -84], [-33.6, -103], [-31, -106], [31, -106], [33, -88],
        [35, -104], [38, -101], [40, -92], [42, -104], [54, -102], [54, -114]], 0)
      for (const x of [-22, -9, 6, 19]) p.fill(t('#4b3f3d'), [[x, -88], [x + 4.4, -88], [x + 2.6, -82 + (x % 4)]], 0)
    })
    p.faint(0.55, () => { for (const path of [[[-56, -34], [-48, -30], [-45, -20], [-49, -12], [-42, -4], [-56, 0]], [[-36, -106], [-33, -100], [-38, -94], [-45, -98], [-52, -106]]] as Path[])
      p.fill(t('#7d8458'), curve(path, true, 4), 0) })
  })
  p.fill(rim, [[-54, -4], [-54, -112], [-50.8, -112], [-51.4, -80], [-50.6, -40], [-51, -4]], 0)

  // Grey stone round the arch, stone by stone, and under everything.
  const ring = (a: number, b: number): Pt[] => [...oval(0, -56, 31.5, 31, a, b), ...oval(0, -56, 24, 23.5, b, a)]
  for (let i = 0; i < 9; i++) { const [a, b] = [Math.PI * (1 + i / 9), Math.PI * (1 + (i + 1) / 9)]; p.fill(i < 2 ? paler : i < 4 ? t('#a5a49a') : i < 7 ? stone : cooler, ring(a + 0.022, b - 0.022), 0) }
  for (let y = -56, i = 0; y < -10; y += 9.2, i++) {
    p.fill(i % 2 ? paler : t('#a5a49a'), rect(i % 2 ? -34 : -31.5, y + 0.4, i % 2 ? 10 : 7.5, 8.5, 0), 0)
    p.fill(i % 2 ? cooler : t('#6d717a'), rect(24, y + 0.4, i % 2 ? 10 : 7.5, 8.5, 0), 0)
  }
  for (const left of [true, false]) {
    const [x0, x1] = left ? [-101, -23] : [23, 101]
    p.fill(left ? stone : cooler, [[x0, 2], [x0, -9], [x1, -9], [x1, 2]], 0).fill(left ? t('#d3c4aa') : t('#83858b'), [[x0 - 1, -7.6], [x0 - 1, -10.4], [x1, -10.4], [x1, -7.6]], 0)
    p.lines([-88, -73, -61, -46, -34].map((x): Path => [[left ? x : -x, -7.4], [left ? x : -x, 1.4]]), 0.9, left ? t('#666a6a') : t('#454a56'))
  }

  // The plaque.
  p.fill(t('#5c463b'), rect(-28, -106, 58, 19, 0), 0).fill(stone, rect(-29.5, -107, 58, 19, 0), 0).fill(paler, [[-29.5, -88], [-29.5, -107], [28.5, -107], [27, -105.4], [-27.6, -105.4], [-27.6, -88]], 0)
  p.fill(t('#d9cfae'), rect(-26.4, -104, 52, 13, 0.6), 0).fill(t('#c2b791'), [[14, -104], [25.6, -104], [25.6, -91], [10, -91], [17, -97]], 0)
  const words = far ? NAME : WORDS
  for (const [i, word] of words.entries()) p.lines(word.map((q) => q.map(([x, y]): Pt => [x * (far ? 1.6 : 1.04) - 25.4 + (i + 0.5) * (50.4 / words.length) - 0.2, y * 1.24 - 97.5])), far ? 1.4 : 0.85, t('#857a5e'))

  // The cornice throws a shadow. The teeth on it have caps of stone, as far as they still have them.
  p.faint(0.5, () => p.fill(t('#43353a'), [[-54, -112], [54, -112], [54, -107.6], [-50, -107.6]], 0))
  p.fill(stone, [[-61, -112], [-59, -119], [38, -119], [34, -112]], 0).fill(cooler, [[34, -112], [38, -119], [59, -119], [61, -112]], 0).fill(paler, [[-59.6, -117], [-59, -119.4], [40, -119.4], [37, -117]], 0)
  for (let i = 0; i < 5; i++) {
    const [x, right] = [-44 + i * 22, i > 3]
    const tooth: Pt[] = right ? [[x - 10, -119], [x - 10, -124.6], [x - 6.4, -125], [x - 5, -128], [x - 1, -126.6], [x + 2, -123.4], [x + 6, -122.6], [x + 10, -119]]
      : [[x - 10, -119], [x - 10, -124.6], [x - 6.4, -124.6], [x - 6.4, -129.6], [x + 6.4, -129.6], [x + 6.4, -124.6], [x + 10, -124.6], [x + 10, -119]]
    p.fill(right ? t('#6a5350') : brick, tooth, 0)
    if (right) continue
    p.fill(t('#5f4a4a'), [[x + 2, -119], [x + 3.4, -124], [x + 2, -129.6], [x + 6.4, -129.6], [x + 6.4, -124.6], [x + 10, -124.6], [x + 10, -119]], 0)
    p.fill(rim, [[x - 10, -119], [x - 10, -124.6], [x - 6.4, -124.6], [x - 6.4, -129.6], [x - 4, -129.6], [x - 4.2, -123], [x - 7.4, -122.6], [x - 7.4, -119]], 0)
    p.fill(paler, rect(x - 8, -131.6, 16, 2.4, 0), 0).fill(cooler, rect(x + 2.4, -131.6, 5.6, 2.4, 0), 0)
    // One of them has lost its stone ball. It lies in the grass below.
    if (i < 3 || far) p.dot(x, -133.8, 2.7, stone).dot(x - 0.8, -134.4, 1.5, paler)
  }

  // The fig tree. A bird sat up here once and had had figs for breakfast. The roots have found their way down between the bricks.
  if (!far) {
    const bark = t('#a88f78')
    for (const [a, b, way] of [[1.3, 0.3, [[43, -122], [39, -112], [42, -101], [37, -89], [40, -76], [36, -66]]], [1, 0.25, [[45, -121], [50, -110], [46.5, -98], [51, -84], [48.5, -68], [51, -52]]],
      [0.8, 0.2, [[42, -115], [34, -109], [32.6, -99], [28, -92]]], [0.6, 0.2, [[47, -99], [43, -88], [45, -76]]]] as [number, number, Path][]) p.fill(bark, ribbon(curve(way), a, b), 0)
    p.fill(t('#7d6858'), [[37, -118.6], [41.6, -124], [42, -130], [36, -137], [39, -138.4], [44.6, -132.6], [50, -140], [53, -139], [48.4, -129], [47.4, -124], [52, -118.6]], 0)
    p.lines([[[30, -135], [29.4, -124]], [[60, -133], [60.6, -121]], [[56, -134], [55.6, -126]]], 0.8, bark)
    for (const [x, y, k] of [[27, -137.6, 7], [35, -145, 10], [46, -149, 12.4], [58, -144, 10.4], [66.6, -136.6, 7], [46, -139, 13], [57, -135.6, 8], [35, -135.4, 7]] as const) p.fill(t('#2c5a50'), oval(x + 0.8, y + 0.8, k, k * 0.78), 0)
    for (const [x, y, k] of [[27, -139.6, 5], [34, -147, 7.4], [44, -152, 8.8], [56, -147, 6.6], [44, -141.6, 5.4], [64.6, -139, 3.4]] as const) p.fill(t('#668c53'), oval(x, y, k, k * 0.7), 0)
    for (const [x, y, k] of [[32.4, -148.8, 4.4], [41.6, -154, 5.6], [25.6, -141, 2.6], [54.4, -148.8, 3.2]] as const) p.fill(t('#b4bd66'), oval(x, y, k, k * 0.6), 0)
  }

  // Grass on every ledge, and what has come down.
  for (const [x, y, k] of [[-52, -119, 1], [-24, -119, 0.8], [21, -119, 0.9], [-59, -76, 0.9], [-76, -54, 0.8], [62, -76, 0.8]] as const) p.fill(x < 0 ? t('#a9ac5e') : t('#6f8f5c'), tuft(x, y, k), 0)
  for (const [x, y, a] of [[-68, 3, 0.1], [-79, 5, -0.3], [-73, -1, 0.5], [71, 3, 0.2]] as const) p.at(x, y, () => { p.fill(x < 0 ? t('#a4785b') : t('#6d5148'), rect(-4.4, -4, 8.8, 4, 0.5), 0).fill(x < 0 ? rim : t('#8a6a5c'), rect(-4.4, -4, 8.8, 1.2, 0), 0) }, a)
  p.dot(-59, 1.4, 2.8, stone).dot(-59.8, 0.8, 1.6, paler)
}
/** A squat concrete mushroom from a later war, with three slits to look out of. Photographers use it now. */
function bunker(p: Print): void {
  p.fill('#a59f97', [[-17, 2], [-15, -26], [15, -26], [17, 2]], 0).fill('#66696f', [[6, 2], [5, -26], [15, -26], [17, 2]], 0)
  p.fill('#ecd3bb', curve([[-28, -25], [-26, -33], [-14, -40], [2, -42], [18, -39], [27, -32], [28, -25]], true, 5), 0)
    .fill('#8d8a90', curve([[8, -24], [12, -33], [8, -42], [20, -40], [28, -32], [29, -24]], true, 5), 0)
  for (const x of [-10, 0, 10]) p.fill(KEY, rect(x - 3.2, -19, 6.4, 3.4, 0), 0)
}
/** The guards lived here, two hundred years ago, with three doors to the south. */
function guardhouse(p: Print): void {
  p.fill('#f0bd68', [[-50, 0], [-50, -30], [50, -30], [50, 0]], 0).fill('#b07a44', curve([[24, 1], [28, -12], [22, -22], [26, -31], [52, -31], [52, 1]], true, 4), 0)
  for (const x of [-29, 0, 29]) p.fill('#5a3a34', [[x - 7, 0], ...oval(x, -13, 7, 7.4, Math.PI, Math.PI * 2), [x + 7, 0]], 0)
  p.fill('#c9603f', curve([[-62, -26], [-44, -38], [-36, -48], [36, -48], [44, -38], [62, -26], [0, -30]], true, 4), 0)
    .fill('#8a3c34', curve([[20, -30], [26, -39], [22, -48], [36, -48], [44, -38], [62, -26]], true, 4), 0)
  p.fill('#f0c49a', rect(-37, -50, 60, 3, 1), 0)
}
/** Somebody, a finger high. `up` is how many arms are in the air. */
function soul(p: Print, x: number, y: number, h: number, coat: string, up = 0, legs = '#3c4a5c'): void {
  p.at(x, y, () => {
    p.fill(legs, [[-2.2, -7], [2.2, -7], [2, 0], [0.4, 0], [0, -5], [-0.4, 0], [-2, 0]], 0)
    p.fill(coat, curve([[-2.8, -6], [-2.6, -11], [0, -12.6], [2.6, -11], [2.8, -6]], true, 3), 0).dot(0, -14.4, 2, '#2a2024').dot(0.3, -14, 1.5, C.skin)
    if (up) p.line([[-2.4, -11], [-5, up > 1 ? -17 : -8]], 1.4, coat).line([[2.4, -11], [5, -17]], 1.4, coat)
  }, 0, h / 16)
}
/** A clump of forest: crowns shoulder to shoulder, the sun on one side of every one. */
function grove(p: Print, x: number, y: number, n: number, size: number, lit: string, shade: string, seed: number): void {
  const r = rng(seed)
  const crowns = Array.from({ length: n }, (_, i): [number, number, number] => [x + (i - (n - 1) / 2) * size * 1.15 + (r() - 0.5) * size, y - r() * size * 1.1,
    size * (0.72 + r() * 0.5)]).sort((a, b) => a[1] - b[1])
  for (const [cx, cy, q] of crowns) p.fill(shade, oval(cx, cy - q * 0.4, q, q * 0.86), 0).fill(lit, oval(cx - q * 0.24, cy - q * 0.62, q * 0.62, q * 0.5), 0)
}

/** The road goes down the hill in loops, wider the nearer it comes. The same way for the drawing and for whoever is on it. */
const LOOPS = curve([[96, -205], [60, -196], [-30, -184], [-120, -170], [-166, -156], [-160, -141], [-90, -134], [30, -127], [108, -114], [122, -98], [70, -86], [-80, -76],
  [-220, -62], [-266, -44], [-226, -27], [-80, -16], [60, -2]], false, 10)

/** A band along a path, `a` to `b` to either side of it. `drop` hangs its lower edge deeper. */
const ribbon = (path: readonly Pt[], a: number, b: number, dropA = 0, dropB = 0): Pt[] => {
  const side = (s: number): Pt[] => path.map(([x, y], i): Pt => {
    const [p, q] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!]
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const [k, t] = [Math.hypot(dx, dy) || 1, i / (path.length - 1)]
    const half = a + (b - a) * t
    // Seen from the side, a road that comes toward you looks broader than one that passes.
    return [x - (dy / k) * half * s * 1.5, y + (dx / k) * half * s * 0.8 + (dropA + (dropB - dropA) * t)]
  })
  return [...side(-1), ...side(1).reverse()]
}

const saddle = curve([[-540, 6], [-450, -34], [-370, -92], [-290, -124], [-220, -176], [-150, -206], [-96, -219], [-40, -222], [90, -222], [150, -208], [196, -176], [300, -170],
  [350, -126], [440, -72], [540, 6]], false, 6)

/** The hill with the pass on it. */
function hills(p: Print): void {
  // The pylon stands right behind the gate, in everybody's photograph.
  const steel = '#6f93a3'
  const at = (t: number, s: number): Pt => [s < 0 ? 100 + 14 * t : 142 - 18 * t, -210 - 176 * t]
  p.line([at(0, -1), at(1, -1)], 2, steel).line([at(0, 1), at(1, 1)], 2, steel)
  for (let i = 0; i < 8; i++) { const [a, b] = [i / 8, (i + 1) / 8]; p.line([at(a, -1), at(b, 1)], 1.1, steel).line([at(a, 1), at(b, -1)], 1.1, steel) }
  for (const [y, w] of [[-374, 28], [-352, 36], [-328, 28]] as const) p.line([[119 - w, y], [119 + w, y]], 1.8, steel).line([[119 - w, y], [119, y - 7]], 1, steel)
    .line([[119 + w, y], [119, y - 7]], 1, steel)
  grove(p, -204, -184, 4, 11, '#d3bf70', '#6d9468', 3)
  grove(p, 326, -146, 3, 11, '#7f9f76', '#3f706a', 5)
  p.block('#24585e', saddle, 0.4)
  p.inside(saddle, () => {
    // Day has come as far down as this.
    p.fill('#5b9377', curve([[150, -240], [128, -196], [170, -160], [132, -118], [176, -70], [130, 0], [-560, 10], [-560, -260]], true, 6), 0)
    p.fill('#c4bb6c', curve([[140, -240], [120, -210], [70, -204], [10, -206], [-50, -194], [-120, -186], [-170, -156], [-220, -152], [-270, -108], [-320, -106], [-380, -62],
      [-560, -20], [-560, -260]], true, 6), 0)
    for (const f of [[[206, -168], [220, -130], [204, -96]], [[300, -150], [316, -112], [302, -80]]] as Path[]) p.line(curve(f), 1.7, '#2f6b66')
    // The road, the wall that holds it, and its white posts with red heads.
    p.fill('#2c6663', ribbon(LOOPS, 2, 6, 4, 9), 0).fill('#f3dfc4', ribbon(LOOPS, 2, 6), 0)
    for (let i = 18; i < LOOPS.length - 4; i += 3) {
      const [x, y] = LOOPS[i]!
      const s = 0.7 + (i / LOOPS.length) * 0.6
      p.line([[x, y + 8 * s], [x, y + 2.4 * s]], 1.8 * s, '#fffaf0').dot(x, y + 2 * s, 1.2 * s, C.red)
    }
    for (const [x, y, n, s, seed] of [[-300, -84, 6, 8, 9], [-250, -112, 5, 7, 10], [-40, -152, 7, 6, 1], [44, -148, 4, 5, 2], [-150, -100, 9, 7, 3], [-10, -96, 8, 7, 4],
      [-380, -44, 8, 9, 5], [-140, -40, 12, 8, 6], [20, -36, 9, 9, 7], [-460, -18, 6, 9, 8], [-300, -26, 10, 9, 21], [-40, -14, 14, 10, 22]] as const) grove(p, x, y, n, s,
      '#86b184', '#38766a', seed)
    for (const [x, y, n, s, seed] of [[220, -96, 8, 7, 11], [280, -60, 10, 8, 12], [190, -40, 8, 9, 13], [380, -44, 9, 9, 14], [250, -138, 6, 6, 15], [330, -96, 7, 7, 16],
      [300, -18, 16, 10, 17]] as const) grove(p, x, y, n, s, '#3f7f7a', '#1b4a53', seed)
    p.wash([[0, '#ffe6cf00'], [1, '#ffe6cf']], [[-560, -70], [560, -70], [560, 8], [-560, 8]], undefined, undefined, 0)
    // A short stair up to the gate.
    p.fill('#f1dcc0', [[-15, -222], [17, -222], [24, -196], [-20, -196]], 0)
    for (let i = 0; i < 6; i++) p.line([[-15 - i, -218 + i * 4.2], [17.6 + i * 1.3, -218 + i * 4.2]], 1.1, '#b3957c')
  })
  p.at(190, -171, () => gate(p, 0.3), 0, 0.42)
  p.at(280, -169, () => guardhouse(p), 0, 0.84)
  p.at(-136, -205, () => bunker(p), -0.03, 1.05)
  p.at(0, -220, () => gate(p))
  for (const [x, y, coat, up] of [[-30, -219, '#c8402a', 0], [38, -219, '#fbf4e2', 2], [49, -219, '#2f6483', 0], [6, -204, '#ecb13a', 0], [-88, -217, '#ecb13a', 2],
    [-136, -247, '#c8402a', 2], [254, -168, '#fbf4e2', 0], [306, -168, '#c8402a', 0]] as const) soul(p, x, y, 15, coat, up)
  // Always there already.
  p.at(1, -219.6, () => hooded(p), 0, 0.15)
}

/** Shoulders of hill that stand out of the cloud like islands. */
function isle(p: Print, line: Path, lit: string, shade: string, edge: Path, groves: readonly (readonly [number, number, number, number])[]): void {
  const w = line.at(-1)![0] + 30
  p.block(shade, line, 0.4)
  p.inside(line, () => {
    p.fill(lit, [...curve(edge, false, 6), [-w, 10], [-w, -300]], 0)
    for (const [i, [x, y, n, s]] of groves.entries()) grove(p, x, y, n, s, blend(lit, '#e9c98a', 0.4), blend(lit, shade, 0.7), i + 20)
    p.wash([[0, '#fff0df00'], [1, '#fff0df']], [[-w, -44], [w, -44], [w, 10], [-w, 10]], undefined, undefined, 0)
  })
}

// The sea of cloud ------------------------------------------------------------------------------------

/** Always the same number for the same thing, so that nothing jumps from one picture to the next. */
const hash = (n: number): number => { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q) }
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
const ease = (v: number): number => { const t = clamp01(v); return t * t * (3 - 2 * t) }
const TILE = 7.6
/** The rows of it, back to front: which tile, how far away, how large, moved by how much, how high. They share a few looks, so that they can sink together. */
const ROWS = [['cloudA', 0.08, 0.85, 0, 0.06], ['cloudB', 0.24, 0.95, 2.4, -0.02], ['cloudC', 0.46, 1, -1.6, -0.1], ['cloudB', 0.72, 1.5, 1, -0.3],
  ['cloudC', 0.84, 1.7, -2.2, -1.05], ['cloudB', 0.85, 1.9, 1.1, -2]] as const
/** How far you still are inside it: 1 in the middle of the cloud, 0 when it lies at your feet. On the north side it comes up again. */
const inside = (e: number): number => Math.max(1 - ease((e - 19) / 20), 0.3 * ease((e - 61) / 13))

// Below the road ----------------------------------------------------------------------------------------

/** Picture metres the coast moves for every metre of road. It lies five hundred metres down, and is in no hurry. */
const COAST = 0.6
/** Where the hills go out into the sea, in picture metres along the coast. The railway goes straight through them. */
const NOSES = [15.2, 21.4, 27.6] as const
/** Behind the last of them the coast turns flat: a lagoon, a bridge over its mouth, and a hook of white sand. */
const ENDS = 30.4
const SAND = 33.4
/** The train: it does its best to keep up with you. `lead` is how far its front is ahead of the middle of the page. */
const train = { last: 0, lead: -0.8 }
/** What there is below the road, as it was painted last. */
let hole: Field | undefined

/** A row of cloud heads painted by hand, `y` high at `x`. With `hang` they hang down from above, rose underneath. */
function puffs(g: CanvasRenderingContext2D, w: number, y: (x: number) => number, step: number, amp: number, slide: number, seed: number,
  tones: readonly [light: string, foot: string, dark: string], rolled?: string, hang = false): void {
  const rows: [number, number, number, number][] = []
  for (let n = Math.floor((slide - step * 2) / step); n * step - slide < w + step * 2; n++) {
    const q = hash(n + seed * 91)
    const x = n * step - slide + (q - 0.5) * step * 0.5
    const k = step * (0.56 + ((q * 7.3) % 1) * 0.3)
    rows.push([x, y(x) + (hang ? amp * ((q * 3.7) % 1) - k * 0.6 : k * 0.6 - amp * ((q * 3.7) % 1)), k, n])
  }
  rows.sort((a, b) => (a[1] - b[1]) * (hang ? -1 : 1))
  // Behind the heads there is nothing but more of it.
  const body = rows.reduce((sum, q) => sum + q[1], 0) / Math.max(1, rows.length)
  g.fillStyle = hang ? tones[0] : tones[1]
  g.beginPath()
  if (hang) { g.moveTo(-9, -900); for (let x = -9; x <= w + 40; x += 40) g.lineTo(x, y(x) - step * 0.5); g.lineTo(w + 40, -900) } else g.rect(-9, body + step * 0.1, w + 18, 3000)
  g.fill()
  const oval = (colour: string | CanvasGradient, x: number, y: number, r: number): void => {
    g.fillStyle = colour
    g.beginPath()
    g.ellipse(x, y, r, r * 0.73, 0, 0, Math.PI * 2)
    g.fill()
  }
  for (const [x, cy, k] of rows) {
    oval(tones[2], x + k * 0.05, cy + k * 0.03, k * 1.01)
    const brush = g.createLinearGradient(0, cy - k * 0.7, 0, cy + k * 0.7)
    brush.addColorStop(0, tones[0])
    brush.addColorStop(hang ? 0.55 : 0.4, tones[0])
    brush.addColorStop(1, tones[1])
    oval(brush, x - k * 0.02, cy + (hang ? -k * 0.03 : k * 0.03), k * 0.97)
  }
  if (!rolled) return
  g.strokeStyle = rolled
  g.lineWidth = Math.max(1.3, step * 0.02)
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  for (const [x, cy, k, n] of rows) {
    if (n % 2) continue
    for (let i = 0; i <= 20; i++) {
      const [a, r] = [-2.9 + (i / 20) * 6.6, k * 0.5 * (1 - i / 23)]
      const [px, py] = [x + Math.cos(a) * r, cy + k * 0.08 + Math.sin(a) * r * 0.74]
      i ? g.lineTo(px, py) : g.moveTo(px, py)
    }
  }
  g.stroke()
}

/** The same cloud as in the sky, this thick, for ground that comes into the picture before you are in it. */
function fogged({ g, w, foot, y }: Field, thick = 1): void {
  const brush = g.createLinearGradient(0, y(1) * 0.625, 0, y(1) * 1.25)
  brush.addColorStop(0, FOG[1])
  brush.addColorStop(1, FOG[2])
  g.globalAlpha = thick
  g.fillStyle = brush
  g.fillRect(-9, -20, w + 18, foot + 40)
  g.globalAlpha = 1
}

/** Down there: the cliff, the railway through it, the last train before Tết, the surf and the sea. */
function below(field: Field): void {
  const { g, w, top, foot, time, at: e, y } = field
  hole = field
  if (e < BLIND) return fogged(field)
  const pic = Math.min(y(0) / 4.4, w / 5)
  const H = foot - top
  const mid = e * COAST
  const X = (s: number): number => w / 2 + (s - mid) * pic
  const px = (cm: number): number => (cm * pic) / 100
  const [from, to] = [mid - w / 2 / pic - 0.4, mid + w / 2 / pic + 0.4]
  const end = Math.min(to, ENDS)
  const rail = top + H * 0.46
  const fill = (colour: string, path: () => void, rule: CanvasFillRule = 'nonzero'): void => { g.fillStyle = colour; g.beginPath(); path(); g.fill(rule) }

  // Light on the sea. Some of it is already gold.
  for (const [colour, pick] of [['#5fb3b6', 0], ['#d8f4ea', 1], ['#ffe3a0', 2]] as const) fill(colour, () => {
    for (let n = Math.floor(from / 0.13); n * 0.13 < to; n++) {
      if (((n % 3) + 3) % 3 !== pick) continue
      const [q, v] = [hash(n), hash(n + 700)]
      const [x, yy, half] = [X(n * 0.13), rail + (0.02 + v * 0.98) * (foot - rail), px((7 + q * 16) * (0.6 + v * 0.7)) * (0.75 + 0.25 * Math.sin(time * 1.1 + n))]
      g.moveTo(x - half, yy)
      g.quadraticCurveTo(x, yy - 1.6, x + half, yy)
      g.quadraticCurveTo(x, yy + 1.6, x - half, yy)
    }
  })

  /** How far a nose of the hills stands out here: 0 in the bay, 1 on the nose. */
  const nose = (s: number): number => Math.max(0, ...NOSES.map((n) => 1 - Math.abs(s - n) / 1.75))
  const shore = (s: number): number => rail - px(4) + ease(nose(s) * 1.5) * H * 0.3 + Math.sin(s * 5.1) * px(4) + Math.sin(s * 11.7) * px(2)
  const land = (colour: string, up: (s: number) => number): void => fill(colour, () => {
    g.moveTo(X(from), -20)
    for (let s = from; s < end + 0.08; s += 0.08) g.lineTo(X(Math.min(s, end)), shore(s) - up(s))
    // At the end of it the hill comes down to the lagoon.
    if (end === ENDS) for (const [x, yy] of curve([[X(ENDS), shore(ENDS) - up(ENDS)], [X(ENDS + 0.2), rail - px(8)], [X(ENDS - 0.1), rail - px(22)],
      [X(ENDS - 0.5), rail - px(50)], [X(ENDS - 1.2), rail - px(92)], [X(ENDS - 2.2), rail - px(170)], [X(ENDS - 3), rail - px(300)]], false, 5)) g.lineTo(x, yy)
    else g.lineTo(X(end), -20)
    g.lineTo(X(Math.min(end, ENDS - 3)), -20)
  })
  if (to > ENDS - 3) lagoon(g, X, rail, H, px, to, time)
  if (from < ENDS) {
    // The water gets lighter where it gets shallow, and the surf comes in, line after line.
    land('#b4e4d8', (s) => -H * 0.13 * ease((ENDS - s) / 0.7))
    g.strokeStyle = '#fff9ec'
    g.lineCap = 'round'
    for (const [i, wide] of [[0, 3.4], [1, 2.2], [2, 1.5]] as const) {
      const out = H * (0.03 + i * 0.045 + 0.012 * Math.sin(time * 0.9 - i * 1.3))
      g.lineWidth = wide
      g.beginPath()
      for (let n = Math.floor(from / 0.2); n * 0.2 < end; n++) {
        if (i && hash(n + i * 40) < 0.3) continue
        const [a, b] = [n * 0.2, n * 0.2 + 0.2]
        g.moveTo(X(a), shore(a) + out)
        g.quadraticCurveTo(X((a + b) / 2), (shore(a) + shore(b)) / 2 + out + px(5), X(b), shore(b) + out)
      }
      g.stroke()
    }
    // Rock at the water, forest above it.
    land('#d2977a', () => 0)
    land('#8f5f5c', (s) => px(5) + px(5) * Math.abs(Math.sin(s * 9.3)))
    land('#3a7a6d', (s) => px(9) + px(9) * Math.abs(Math.sin(s * 7.7)))
  }
  if (from < ENDS) {
    // Folds and forest in the bays, and one stream that has a long way down.
    g.strokeStyle = '#2b615c'
    g.lineWidth = px(2)
    g.beginPath()
    for (const s of [12.6, 17.6, 18.9, 23.8, 25.2, 29.2]) { g.moveTo(X(s), rail - H * 0.42); g.quadraticCurveTo(X(s) + px(16), rail - H * 0.3, X(s) - px(2), rail - H * 0.17) }
    g.stroke()
    for (const [colour, dx, dy, k] of [['#2a625c', 0, 0, 1], ['#6fa67f', -0.24, -0.26, 0.6]] as const) fill(colour, () => {
      for (let i = 0; i < 40; i++) {
        const [cx, cy, r] = [X(11.6 + i * 0.44 + hash(i) * 0.3), rail - H * (0.08 + hash(i + 90) * 0.34), px(5 + hash(i + 20) * 4)]
        g.moveTo(cx + r * (dx + k), cy + r * dy)
        g.ellipse(cx + r * dx, cy + r * dy, r * k, r * k * 0.84, 0, 0, Math.PI * 2)
      }
    })
    const fall = X(24.5)
    fill('#d8f0ea', () => {
      g.moveTo(fall - px(12), -20)
      g.quadraticCurveTo(fall + px(5), rail - H * 0.5, fall - px(6), rail + px(4))
      g.lineTo(fall + px(8), rail + px(4))
      g.quadraticCurveTo(fall + px(14), rail - H * 0.5, fall - px(4), -20)
    })
    fill('#ffffff', () => { for (let i = 0; i < 9; i++) { const t = (time * 0.35 + hash(i)) % 1; g.rect(fall + px(hash(i + 8) * 5), rail - H * 0.42 * (1 - t), px(1.4), px(9)) } })
  }
  viaduct(g, X, rail, H * 0.26, px, w)
  for (const n of NOSES) for (const m of [-1, 1]) fill('#1d2f38', () => g.ellipse(X(n + m * 1.02), rail - px(17), px(9), px(24), 0, 0, Math.PI * 2))
  carriages(g, X, rail, px, w, mid + train.lead, time)
  for (const n of NOSES) if (n > from - 2.4 && n < to + 2.4) headland(g, X(n), n, rail, H, px, shore(n) - rail)
  if (to > SAND) village(g, X, rail, H, px, to, true)

  // All of this is seen through a hole in the cloud. It opens while you come up, and on the way down it begins to close.
  const open = ease((e - 26) / 12) - 0.25 * ease((e - 62) / 10)
  const white = ['#fffcf6', '#f3c9c0', '#d99fa6'] as const
  puffs(g, w, (x) => rail - px(168 + 40 * Math.sin(x * 0.006 + e * 0.05)) + (1 - open) * H * 0.9 - (x < X(ENDS - 2) ? px(200) * Math.min(1, (X(ENDS - 2) - x) / px(200)) : 0),
    px(88), px(22), mid * pic * 0.9 + time * 3, 4, white, undefined, true)
  puffs(g, w, () => foot - H * (0.13 + (1 - open) * 0.85), px(96), px(17), mid * pic * 1.35 + time * 5, 7, white, '#dba3a6')
}

/**
 * Before the hole opens there is one promise down there: the last train before Tết, a shadow in the cloud, and nothing about it is warm but its
 * lamp. It comes up from behind to the place where it will really be when the cloud lets go of it.
 */
function promise({ g, time }: Live): void {
  if (!hole) return
  const { w, top, foot, at: e, y, m } = hole
  const much = ease((e - 13.5) / 3) * (1 - ease((e - 22) / 4))
  if (much < 0.01) return
  const px = (cm: number): number => (cm * Math.min(y(0) / 4.4, w / 5)) / 100
  const base = top + (foot - top) * 0.46 - px(3)
  const nose = w / 2 - px(50) - (1 - ease((e - 11) / 10)) * (w / 2 + px(40))
  // It comes after the cloud of the whole page, so it is a thing at the foot of the page; from there back to the page itself.
  const k = 100 / m(1)
  g.scale(k, k)
  g.translate(-w / 2, -foot - 6)
  g.beginPath()
  g.moveTo(nose - px(98), base)
  for (const [a, up] of [[-98, 33], [-95, 36], [-17, 36], [-5, 27], [0, 11], [0, 0]] as const) g.lineTo(nose + px(a), base - px(up))
  g.closePath()
  g.rect(nose - px(23), base - px(31), px(13), px(9))
  for (let x = nose - px(184), i = 0; i < 10 && x > -px(84); x -= px(86), i++) {
    g.roundRect(x, base - px(35), px(82), px(35), [px(4), px(4), 0, 0])
    for (let k = 0; k < 6; k++) g.rect(x + px(82 * (0.115 + k * 0.154) - 4.6), base - px(27), px(9.2), px(9))
  }
  // It has no edge anywhere, and its wheels run in white.
  const shade = g.createLinearGradient(0, base - px(36), 0, base)
  shade.addColorStop(0, '#5b6596')
  shade.addColorStop(0.5, '#5b6596')
  shade.addColorStop(1, '#5b659600')
  g.fillStyle = g.strokeStyle = shade
  g.lineJoin = 'round'
  for (const [wide, dark] of [[13, 0.05], [6, 0.08]] as const) {
    g.globalAlpha = much * dark
    g.lineWidth = px(wide)
    g.stroke()
  }
  g.globalAlpha = much * 0.25
  g.fill('evenodd')
  const [x, lamp] = [nose - px(3), base - px(13)]
  g.fillStyle = '#ffb85c'
  for (const [long, bright] of [[160, 0.06], [115, 0.08], [70, 0.1]] as const) {
    g.globalAlpha = much * bright
    g.beginPath()
    g.moveTo(x, lamp - px(2))
    g.lineTo(x + px(long), lamp - px(long * 0.16))
    g.quadraticCurveTo(x + px(long * 1.3), lamp + px(long * 0.04), x + px(long), lamp + px(long * 0.24))
    g.lineTo(x, lamp + px(2))
    g.fill()
  }
  for (const [r, bright, colour] of [[26, 0.12, '#ffb85c'], [16, 0.2, '#ffb85c'], [8.5, 0.45, '#ffc873'], [3.6, 1, '#fff3cf']] as const) {
    g.fillStyle = colour
    g.globalAlpha = much * bright
    g.beginPath()
    g.arc(x, lamp, px(r) * (1 + 0.05 * Math.sin(time * 5 + r)), 0, Math.PI * 2)
    g.fill()
  }
}

/** The line, on its arches from one hill to the next. */
function viaduct(g: CanvasRenderingContext2D, X: (s: number) => number, rail: number, high: number, px: (cm: number) => number, w: number): void {
  for (const [a, b] of [[NOSES[0] + 0.95, NOSES[1] - 0.95], [NOSES[1] + 0.95, NOSES[2] - 0.95]] as const) {
    const [x0, x1] = [X(a), X(b)]
    if (x1 < -10 || x0 > w + 10) continue
    const n = Math.round((b - a) / 0.42)
    const step = (x1 - x0) / n
    g.fillStyle = '#efd8ba'
    g.beginPath()
    g.rect(x0, rail, x1 - x0, high)
    for (let i = 0; i < n; i++) {
      const [l, r] = [x0 + (i + 0.12) * step, x0 + (i + 0.88) * step]
      const crown = rail + px(7) + (r - l) / 2
      g.moveTo(l, rail + high + 1)
      g.lineTo(l, crown)
      g.arc((l + r) / 2, crown, (r - l) / 2, Math.PI, 0)
      g.lineTo(r, rail + high + 1)
      g.closePath()
    }
    g.fill('evenodd')
    g.fillStyle = '#b08a78'
    g.beginPath()
    for (let i = 1; i < n; i++) g.rect(x0 + (i + 0.03) * step, rail + px(12), step * 0.09, high - px(12))
    g.rect(x0, rail + px(2.6), x1 - x0, px(1.6))
    g.fill()
  }
}

/** Lăng Cô, from very high up: three rows of mountains, still water, rows of stakes, toy boats, and a hook of sand with a whole small town on it. */
function lagoon(g: CanvasRenderingContext2D, X: (s: number) => number, rail: number, H: number, px: (cm: number) => number, to: number, time: number): void {
  const fill = (colour: string | CanvasGradient, path: () => void): void => { g.fillStyle = colour; g.beginPath(); path(); g.fill() }
  const [left, right] = [X(ENDS - 3.2), X(to + 0.5)]
  const bank = rail - px(104)
  fill('#f6d9cc', () => g.rect(left, -20, right - left, bank + 40))
  for (const [colour, high, step, up] of [['#d9b9bb', 74, 2.3, 10], ['#a3b1bd', 50, 1.7, 5], ['#6f9a9d', 27, 1.3, 0]] as const) fill(colour, () => {
    g.moveTo(left, bank + 8)
    for (let x = ENDS - 3.2; x < to + 0.6; x += 0.12)
      g.lineTo(X(x), bank - px(up + high * (0.45 + 0.35 * Math.sin((x * 6.28) / step + high) + 0.2 * Math.sin((x * 6.28) / step / 0.43 + high * 2))))
    g.lineTo(right, bank + 8)
  })
  const water = g.createLinearGradient(0, bank, 0, rail)
  water.addColorStop(0, '#f3dccb')
  water.addColorStop(0.35, '#cfe6da')
  water.addColorStop(1, '#a5d8d2')
  fill(water, () => g.rect(left, bank, right - left, rail - bank + 2))
  fill('#8fc4c2', () => {
    for (let i = 0; i < 22; i++) {
      const [x, y, k] = [X(ENDS + hash(i + 5) * 13), rail - px(6 + hash(i + 60) * 84), px(14 + hash(i) * 26)]
      g.moveTo(x - k, y)
      g.quadraticCurveTo(x, y - 1.5, x + k, y)
      g.quadraticCurveTo(x, y + 1.5, x - k, y)
    }
  })
  // Stakes for the nets, and the boats that belong to them.
  fill('#5f7f86', () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) g.rect(X(31 + r * 2.6 + i * 0.11), rail - px(34 + ((r * 7) % 4) * 14) - i * px(1.1), px(1.4), px(6))
  })
  for (let i = 0; i < 6; i++) {
    const [x, y] = [X(30.9 + i * 1.75 + hash(i + 2) * 0.6) + Math.sin(time * 0.5 + i) * px(4), rail - px(24 + hash(i + 11) * 50)]
    fill('#8fb9b8', () => g.ellipse(x, y + px(3), px(15), px(2), 0, 0, Math.PI * 2))
    fill(['#2f6483', '#c8402a', '#3f6d4a'][i % 3]!, () => {
      g.moveTo(x - px(14), y - px(4))
      g.quadraticCurveTo(x, y + px(1), x + px(15), y - px(6))
      g.quadraticCurveTo(x + px(8), y + px(4), x, y + px(4))
      g.quadraticCurveTo(x - px(9), y + px(4), x - px(14), y - px(4))
    })
    fill('#5a4a52', () => { g.rect(x - px(4), y - px(8), px(4), px(7)); g.moveTo(x, y - px(10)); g.arc(x - px(2), y - px(10), px(2), 0, Math.PI * 2) })
  }
  // The sea side of the sand: shallows, surf, wet sand, dry sand.
  const edge = (s: number): number => rail + H * 0.15 * ease((s - SAND + 0.1) / 1.1) + Math.sin(s * 2.1) * px(5) * ease((s - SAND) / 2)
  const back = (s: number): number => rail - H * 0.17 * ease((s - SAND + 0.25) / 1.6) - Math.sin(s * 1.7) * px(4) * ease((s - SAND) / 2)
  const slim = (s: number): number => 0.12 + 0.88 * ease((s - SAND) / 1.2)
  const sand = (colour: string, out: number, inn: number): void => fill(colour, () => {
    for (let s = SAND; s < to + 0.3; s += 0.08) g.lineTo(X(s) - out * 1.4 * (1 - slim(s)), edge(s) + out * slim(s))
    for (let s = to + 0.3; s > SAND; s -= 0.08) g.lineTo(X(s) - inn * 1.2, back(s) - inn * 0.4 * slim(s))
  })
  sand('#b4e4d8', H * 0.13, px(14))
  g.strokeStyle = '#fffaf0'
  g.lineCap = 'round'
  for (const [i, wide] of [[0, 3], [1, 2], [2, 1.4]] as const) {
    const out = H * (0.03 + i * 0.045 + 0.012 * Math.sin(time * 0.9 - i * 1.3))
    g.lineWidth = wide
    g.beginPath()
    for (let n = 0; SAND + n * 0.2 < to; n++) {
      if (i && hash(n + i * 40) < 0.25) continue
      const [a, b] = [SAND + n * 0.2, SAND + n * 0.2 + 0.2]
      g.moveTo(X(a), edge(a) + out * slim(a))
      g.quadraticCurveTo(X((a + b) / 2), (edge(a) + edge(b)) / 2 + out * slim(a) + px(5), X(b), edge(b) + out * slim(b))
    }
    g.stroke()
  }
  sand('#dcb48c', px(3), px(3))
  sand('#fce8c6', 0, 0)
  village(g, X, rail, H, px, to, false)
  // The bridge over the mouth of it: very long, very low, on a great many legs.
  const [b0, b1] = [X(ENDS - 0.1), X(SAND + 0.5)]
  fill('#a98f84', () => { for (let x = b0 + px(10); x < b1; x += px(17)) g.rect(x, rail, px(3.4), px(17)) })
  fill('#efd8ba', () => g.rect(b0, rail - px(1), b1 - b0, px(6)))
  fill('#b08a78', () => g.rect(b0, rail + px(4), Math.max(0, right - b0), px(1.8)))
}
/** Small roofs, one church, palms. Half of it behind the railway and half of it in front (`near`). */
function village(g: CanvasRenderingContext2D, X: (s: number) => number, rail: number, H: number, px: (cm: number) => number, to: number, near: boolean): void {
  const fill = (colour: string, path: () => void): void => { g.fillStyle = colour; g.beginPath(); path(); g.fill() }
  const homes: [x: number, y: number, k: number, i: number][] = []
  for (let i = 0; SAND + 0.9 + i * 0.27 < to + 0.3; i++) if (hash(i + 33) < 0.86)
    homes.push([X(SAND + 0.9 + i * 0.27 + hash(i) * 0.12), rail + (near ? H * 0.075 + hash(i + 70) * H * 0.03 : -H * (0.02 + hash(i + 70) * 0.09)), px(10 + hash(i + 7) * 5), i])
  homes.sort((a, b) => a[1] - b[1])
  if (!near) {
    // Behind the railway the church stands higher than anybody.
    const x = X(36.6)
    fill('#fffaf0', () => {
      g.rect(x - px(12), rail - px(34), px(24), px(34))
      g.rect(x - px(5), rail - px(58), px(10), px(26))
      g.moveTo(x - px(6), rail - px(58))
      g.lineTo(x, rail - px(76))
      g.lineTo(x + px(6), rail - px(58))
    })
    fill('#c9603f', () => { g.moveTo(x - px(15), rail - px(33)); g.lineTo(x, rail - px(46)); g.lineTo(x + px(15), rail - px(33)) })
    fill('#fffaf0', () => g.rect(x - px(5), rail - px(58), px(10), px(24)))
    fill('#8a4a40', () => {
      g.rect(x - px(1), rail - px(84), px(2), px(9))
      g.rect(x - px(3), rail - px(81.6), px(6), px(2))
      g.rect(x - px(2.4), rail - px(52), px(4.8), px(7))
      g.rect(x - px(3.4), rail - px(12), px(6.8), px(12))
    })
  }
  fill('#e2bf9c', () => { for (const [x, y, k] of homes) g.rect(x - k * 0.5, y - k * 0.3, k * 1.8, k * 0.36) })
  fill('#fffaf0', () => { for (const [x, y, k] of homes) g.rect(x - k * 0.8, y - k * 0.75, k * 1.6, k * 0.75) })
  for (const m of [0, 1, 2]) fill(['#d0653f', '#b9503a', '#5f8fa3'][m]!, () => {
    for (const [x, y, k, i] of homes) if ((hash(i + 15) * 5 | 0) % 3 === m) {
      g.moveTo(x - k * 1.05, y - k * 0.7)
      g.lineTo(x - k * 0.6, y - k * 1.35)
      g.lineTo(x + k * 0.6, y - k * 1.35)
      g.lineTo(x + k * 1.05, y - k * 0.7)
    }
  })
  fill('#6a4a44', () => { for (const [x, y, k] of homes) g.rect(x - k * 0.2, y - k * 0.5, k * 0.36, k * 0.5) })
  // Palms.
  g.strokeStyle = '#7a5a44'
  g.lineWidth = px(1.8)
  g.beginPath()
  const palms = Array.from({ length: 20 }, (_, i): [number, number, number] => [X(SAND + 0.55 + i * 0.52 + hash(i + 3) * 0.3), rail + (near ? H * 0.1 : -H * 0.02),
    px(20 + hash(i + 44) * 12)]).filter((_, i) => hash(i + (near ? 200 : 100)) < 0.6)
  for (const [x, y, k] of palms) { g.moveTo(x, y); g.quadraticCurveTo(x + k * 0.05, y - k * 0.6, x + k * 0.22, y - k) }
  g.stroke()
  g.strokeStyle = '#2f7064'
  g.lineWidth = px(2.8)
  g.beginPath()
  for (const [x, y, k] of palms) for (const [dx, dy] of [[-0.5, 0.16], [-0.42, -0.14], [-0.1, -0.3], [0.3, -0.24], [0.46, 0.1]] as const) {
    g.moveTo(x + k * 0.22, y - k)
    g.quadraticCurveTo(x + k * (0.22 + dx * 0.5), y - k * (1.12 - dy * 0.4), x + k * (0.22 + dx), y - k * (1 - dy))
  }
  g.stroke()
}

/** A nose of the hill, with a tunnel through it. It has seen a great many trains go in and come out again. */
function headland(g: CanvasRenderingContext2D, x: number, n: number, rail: number, H: number, px: (cm: number) => number, tip: number): void {
  const P = (cm: number, t: number): Pt => [x + px(cm), rail + (t < 0 ? t * H : t * (tip - px(14)))]
  const poly = (colour: string, pts: Path): void => {
    g.fillStyle = colour
    g.beginPath()
    for (const [a, b] of pts) g.lineTo(a, b)
    g.fill()
  }
  const way = n % 1 > 0.5 ? 1 : -1
  const ridge: Pt[] = [P(way * 60, -6), P(way * 24, -1.4), P(way * 30, -0.6), P(way * 2, -0.34), P(way * 22, -0.1), P(way * 4, 0.3), P(way * 14, 0.7), P(4, 1.05)]
  const body = curve([P(-330, -6), P(-240, -1.4), P(-190, -0.6), P(-124, -0.36), P(-98, -0.2), P(-98, 0.05), P(-88, 0.4), P(-52, 0.86), P(4, 1), P(56, 0.84), P(88, 0.4),
    P(98, 0.05), P(98, -0.2), P(124, -0.36), P(200, -0.6), P(250, -1.4), P(340, -6)], false, 5)
  poly('#1f5357', body)
  g.save()
  g.beginPath()
  for (const [a, b] of body) g.lineTo(a, b)
  g.clip()
  poly('#5f9c7c', [[x - px(340), -2000], ...curve(ridge, false, 5), [x - px(340), rail + tip + 20]])
  // Morning on the shoulder, and forest.
  poly('#c0ba72', [[x - px(340), -2000], ...curve([P(-150, -6), P(-96, -1.4), P(-88, -0.62), P(-104, -0.4), P(-74, -0.2), P(-84, 0.1), P(-62, 0.5), P(-50, 0.76), P(-40, 1.1)],
    false, 5), [x - px(340), rail + tip + 20]])
  for (const [colour, dx, dy, k] of [['#2f7064', 0, 0, 1], ['#8bb987', -0.24, -0.26, 0.6]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 26; i++) {
      const [q, v] = [hash(i + n * 9), hash(i + n * 31)]
      const [cx, cy, r] = [px(-104 + q * 200), rail - H * 0.44 + v * (H * 0.42 + tip * 0.7), px(5 + hash(i) * 4)]
      if (k < 1 && q > 0.56) continue
      g.moveTo(x + cx + r * dx + r * k, cy + r * dy)
      g.ellipse(x + cx + r * dx, cy + r * dy, r * k, r * k * 0.84, 0, 0, Math.PI * 2)
    }
    g.fill()
  }
  g.restore()
  // It comes here every morning for the 6:40.
  if (n === NOSES[1]) {
    const [gx, gy] = [x + px(66), rail - px(58)]
    poly('#1f5357', oval(gx + px(2), gy + px(5), px(26), px(7)))
    poly('#fff6e4', [[gx - px(9), gy], [gx - px(9), gy - px(12)], [gx + px(6), gy - px(13)], [gx + px(11), gy - px(19)], [gx + px(17), gy - px(17)], [gx + px(13), gy - px(12)],
      [gx + px(9), gy - px(8)], [gx + px(9), gy], [gx + px(6.6), gy], [gx + px(5), gy - px(6)], [gx - px(5), gy - px(6)], [gx - px(6.6), gy]])
    poly('#8a5a34', [[gx + px(11), gy - px(18)], [gx + px(5), gy - px(24)], [gx + px(13), gy - px(20)]])
  }
  // The mouths of the tunnel, in dressed stone.
  for (const m of [-1, 1]) {
    g.fillStyle = m < 0 ? '#f3dfc2' : '#c7a48e'
    g.beginPath()
    g.roundRect(x + px(m * 98) - px(6), rail - px(46), px(12), px(50), px(3))
    g.roundRect(x + px(m * 98) - px(9), rail - px(50), px(18), px(7), px(2))
    g.fill()
  }
}

/** Blue above, a white stripe, red below, a branch of peach blossom on the front, and at every window somebody who is going home. */
function carriages(g: CanvasRenderingContext2D, X: (s: number) => number, rail: number, px: (cm: number) => number, w: number, front: number, time: number): void {
  const base = rail - px(3)
  const cars: [x: number, i: number][] = []
  for (let i = 0; i < 10; i++) { const x = X(front - 1.84 - i * 0.86); if (x > -px(84) && x < w + 4) cars.push([x, i]) }
  const wide = px(82)
  const all = (colour: string, one: (x: number, i: number) => void): void => { g.fillStyle = colour; g.beginPath(); for (const [x, i] of cars) one(x, i); g.fill() }
  const engine = X(front - 1)
  all('#2a2f38', (x) => {
    for (const q of [0.13, 0.25, 0.75, 0.87]) { g.moveTo(x + wide * q + px(3), base); g.arc(x + wide * q, base, px(3), 0, Math.PI * 2) }
    g.rect(x - px(5), base - px(12), px(8), px(4))
  })
  all('#8fb8cf', (x) => g.roundRect(x + px(1), base - px(35), wide - px(2), px(8), px(3)))
  all('#2f6fa3', (x) => g.rect(x, base - px(32), wide, px(19)))
  all('#c8402a', (x) => g.rect(x, base - px(13), wide, px(11)))
  all('#fff6e4', (x) => g.rect(x, base - px(15), wide, px(3)))
  // Six windows to a coach, and hardly one without somebody in it.
  const windows = (each: (x: number, k: number) => void) => (x: number, i: number): void => { for (let k = 0; k < 6; k++) each(x + wide * (0.115 + k * 0.154), i * 6 + k) }
  all('#ffe1a0', windows((x) => g.rect(x - px(4.6), base - px(28), px(9.2), px(10))))
  all('#3a2a2a', windows((x, k) => { if (hash(k + 3) < 0.8) { g.moveTo(x + px(2.8), base - px(22)); g.arc(x, base - px(22), px(2.8), 0, Math.PI * 2) } }))
  all('#f0c08f', windows((x, k) => { if (hash(k + 3) < 0.8) { g.moveTo(x + px(2.9), base - px(21)); g.arc(x + px(0.6), base - px(21), px(2.3), 0, Math.PI * 2) } }))
  g.strokeStyle = '#f0c08f'
  g.lineWidth = px(2.1)
  g.lineCap = 'round'
  g.beginPath()
  for (const [x, i] of cars) windows((mx, k) => {
    if (hash(k + 50) > 0.42) return
    const a = -1.15 + Math.sin(time * 7 + k * 2.1) * 0.5
    g.moveTo(mx + px(2), base - px(19))
    g.lineTo(mx + px(5), base - px(21))
    g.lineTo(mx + px(5) + Math.cos(a) * px(8), base - px(21) + Math.sin(a) * px(8))
  })(x, i)
  g.stroke()
  if (engine > w + 10 || engine < -px(110)) return
  const part = (colour: string, path: () => void): void => { g.fillStyle = colour; g.beginPath(); path(); g.fill() }
  part('#2a2f38', () => {
    for (const q of [18, 32, 66, 80]) { g.moveTo(engine + px(q + 3.4), base); g.arc(engine + px(q), base, px(3.4), 0, Math.PI * 2) }
    g.rect(engine, base - px(4), px(96), px(4))
  })
  part('#c8402a', () => g.roundRect(engine, base - px(36), px(98), px(33), [px(3), px(14), px(4), px(2)]))
  part('#9c2f24', () => g.rect(engine, base - px(9), px(97), px(6)))
  part('#ecb13a', () => g.rect(engine, base - px(16), px(98), px(4)))
  part('#7a2a22', () => { for (let k = 0; k < 5; k++) g.rect(engine + px(12 + k * 9), base - px(30), px(5), px(9)) })
  part('#bfe3e6', () => { g.roundRect(engine + px(76), base - px(31), px(17), px(10), px(2)); g.rect(engine + px(64), base - px(30), px(7), px(9)) })
  part('#f0c08f', () => g.arc(engine + px(84), base - px(24), px(3), 0, Math.PI * 2))
  part('#fff3c0', () => g.arc(engine + px(96), base - px(12), px(2.6), 0, Math.PI * 2))
  // Peach blossom, tied on with wire at Đà Nẵng.
  g.strokeStyle = '#6b4a35'
  g.lineWidth = px(1.6)
  g.beginPath()
  g.moveTo(engine + px(94), base - px(20))
  g.quadraticCurveTo(engine + px(104), base - px(30), engine + px(106), base - px(44))
  g.moveTo(engine + px(101), base - px(28))
  g.lineTo(engine + px(112), base - px(34))
  g.stroke()
  part('#f38fa0', () => {
    for (const [x, y] of [[106, 44], [103, 37], [108, 38], [112, 34], [100, 30], [107, 31], [110, 41]] as const) {
      g.moveTo(engine + px(x + 2.6), base - px(y))
      g.arc(engine + px(x), base - px(y), px(2.6), 0, Math.PI * 2)
    }
  })
}

// At the roadside ---------------------------------------------------------------------------------------

/** A head, from where the neck leaves the collar. It looks to the left. `awe` is what happens to it when a goat rides by on a refrigerator. */
function head(p: Print, hair: () => void, awe = false, cold = false): void {
  p.shape(C.skin, curve([[-4, 4], [-6, -8], [8, -8], [7, 4]], true, 3), 1.8)
  p.at(1, -19, () => {
    p.shape(C.skin, curve([[-15, 0], [-14, -9], [-4, -16], [9, -14], [15, -3], [12, 9], [2, 15], [-9, 13], [-15, 6]], true), 2.1)
    p.shape(C.skin, oval(10, 0, 3.4, 4.4), 1.4)
    if (awe) p.dot(-11, -2, 2).dot(-3, -3, 2).line(curve([[-14, -8], [-11, -10], [-8, -8]]), 1.5).line(curve([[-5, -9], [-2, -10.6], [1, -8.6]]), 1.5)
      .fill('#7c2a20', oval(-7.6, 7, 3.2, 4), 0)
    else p.line(curve([[-13, -1], [-11, -3], [-8.6, -1.4]]), 1.8).line(curve([[-5, -2], [-2.4, -4], [0.4, -2]]), 1.8).line(curve([[-11, 7], [-7.4, 9.6], [-3, 7.4]]), 1.7)
    p.fill(cold ? '#e2725f' : C.pink, oval(1, 4, 3.8, 2.8), 0)
    if (cold) p.fill('#e2725f', oval(-13.4, 2.4, 2.4, 2), 0)
    hair()
  }, awe ? 0.24 : 0)
}
/** Sandals with holes in them like honeycomb. The whole country has worn them, and here they are at a wedding. */
function sandals(p: Print, x: number, y: number, sock: string): void {
  p.shape(sock, curve([[x - 5, y - 16], [x + 5, y - 16], [x + 5, y - 3], [x - 11, y - 3], [x - 9, y - 8]], true, 3), 1.7)
  p.shape('#fffaf0', curve([[x - 15, y - 2], [x - 12, y - 9], [x - 2, y - 10], [x + 7, y - 6], [x + 8, y], [x - 14, y]], true, 3), 1.8)
  for (const [dx, dy] of [[-10, -5], [-5.6, -6.6], [-1, -6], [-7.4, -3], [-2.8, -3]] as const) p.dot(x + dx, y + dy, 1, '#8a7a68')
}
/** They have been engaged since October and cold since five o'clock. `goat`: where it is, on the left or on the right. Until then they only have eyes for each other. */
function couple(p: Print, goat?: 'left' | 'right'): void {
  // The wind takes the veil flat out to the south.
  p.faint(0.82, () => p.fill('#ffffff', curve([[-14, -150], [-50, -158], [-100, -146], [-150, -158], [-206, -148], [-214, -128], [-206, -106], [-160, -112], [-110, -98],
    [-60, -108], [-20, -122]], true, 6), 0))
  p.line(curve([[-14, -150], [-50, -158], [-100, -146], [-150, -158], [-206, -148], [-214, -128], [-206, -106], [-160, -112], [-110, -98], [-60, -108], [-20, -122]]), 1.8)
  p.lines([curve([[-24, -140], [-60, -142], [-110, -128], [-160, -138], [-200, -132]]), curve([[-24, -130], [-66, -126], [-110, -114], [-160, -124], [-202, -118]])], 1.1, '#b9a9ae')
  // Him: a suit as far down as the picture goes, and his pyjamas.
  p.at(30, 0, () => {
    sandals(p, -7, 0, '#7d8a5a')
    sandals(p, 11, 0, '#7d8a5a')
    const legs: Path = [[-16, -80], [18, -80], [20, -14], [4, -14], [1, -60], [-3, -14], [-17, -14]]
    p.fill('#a9cbd8', legs)
    p.inside(legs, () => { for (let x = -16; x < 22; x += 7) p.line([[x, -84], [x, -12]], 2.4, '#fffaf0') })
    p.line(legs, 2.2, C.black, true)
    p.shape('#2f3f5c', curve([[-8, -138], [8, -138], [22, -130], [26, -104], [24, -72], [-20, -72], [-20, -104], [-20, -130]], true), 2.4)
    p.shape('#fffaf0', [[-9, -138], [6, -138], [-5, -106]], 1.6).shape(C.red, [[-8, -135], [-2, -131], [4, -135], [3, -127], [-2, -130], [-7, -127]], 1.3)
    p.blossom(12, -118, 5, C.red).line(curve([[-5, -106], [-7, -90], [-6, -74]]), 1.6)
  })
  // Her: a great deal of dress, held up so that it stays clean.
  sandals(p, -24, 0, C.red)
  p.shape('#ffffff', curve([[-32, -98], [-14, -102], [2, -96], [8, -70], [16, -34], [20, -10], [-6, -13], [-30, -16], [-54, -9], [-78, -16], [-86, -8], [-74, -40], [-50, -74]],
    true), 2.5)
  p.lines([curve([[-26, -90], [-44, -56], [-58, -20]]), curve([[-16, -92], [-22, -56], [-26, -22]]), curve([[-6, -90], [2, -54], [6, -20]])], 1.5, '#c9b6b8')
  p.lines([curve([[-80, -14], [-68, -22], [-54, -14], [-42, -22], [-30, -20], [-18, -20], [-6, -18], [6, -16], [16, -16]])], 1.4, '#c9b6b8')
  p.shape(C.skin, curve([[-24, -132], [-8, -132], [0, -122], [-2, -112], [-28, -112], [-30, -122]], true), 2)
    .shape('#ffffff', curve([[-29, -119], [-14, -114], [0, -119], [2, -98], [-32, -98]], true, 4), 2.2)
  p.shape(C.red, oval(-15, -100, 16, 3.4), 1.6)
  // His arm round her, hers on his chest with the flowers.
  p.line(curve([[36, -126], [20, -106], [-6, -102]]), 11).line(curve([[36, -126], [20, -106], [-6, -102]]), 7, '#2f3f5c').shape(C.skin, oval(-10, -102, 4.4), 1.5)
  p.line(curve([[-22, -124], [-4, -112], [14, -116]]), 8.4).line(curve([[-22, -124], [-4, -112], [14, -116]]), 5, C.skin)
  p.shape('#6f9a5b', oval(17, -112, 9, 7), 1.6)
  for (const [x, y] of [[12, -117], [20, -118], [16, -124], [24, -112], [9, -110]] as const) p.shape('#f2a0a4', oval(x, y, 4.6), 1.3).dot(x, y, 1.4, C.yellow)
  const bun = (): void => {
    p.shape(C.black, curve([[-12, -9], [-8, -17], [4, -20], [15, -14], [18, 0], [13, 10], [9, 1], [5, -8], [-3, -11]], true), 1.7).shape(C.black, oval(17, -13, 7), 1.6)
    for (const [x, y] of [[-6, -17], [0, -20], [6, -20], [12, -18]] as const) p.shape('#fffaf0', oval(x, y, 3), 1.2)
  }
  const parted = (): void => void p.shape(C.black, curve([[-14, -6], [-13, -16], [-2, -21], [12, -17], [17, -4], [12, 2], [10, -6], [2, -10], [-8, -9]], true), 1.7)
  if (goat) {
    const way = goat === 'left' ? 1 : -1
    p.at(-16, -132, () => head(p, bun, true, true), 0, way, 1)
    p.at(28, -138, () => head(p, parted, true, true), 0, way, 1)
    return
  }
  p.at(-16, -132, () => head(p, bun, false, true), -0.1, -1, 1)
  p.at(28, -138, () => head(p, parted, false, true), -0.08)
}
/** Whoever holds the end of the veil must not be in the picture. */
function veiler(p: Print, gone: boolean): void {
  p.shape(C.dark, oval(-12, -4, 11, 4.6), 1.8).shape(C.dark, oval(14, -4, 11, 4.6), 1.8)
  p.shape('#4b5a7a', curve([[-24, -44], [-2, -52], [20, -46], [28, -28], [20, -8], [6, -8], [6, -24], [-8, -22], [-6, -8], [-20, -8], [-30, -26]], true), 2.3)
  p.shape('#e2a53a', curve([[-20, -46], [-22, -74], [-10, -88], [8, -88], [20, -72], [20, -46], [0, -40]], true), 2.4).line(curve([[-19, -62], [0, -58], [19, -62]]), 1.4)
    .line([[0, -86], [0, -42]], 1.4)
  for (const [from, bend, to] of [[[14, -78], [30, -88], [38, -112]], [[4, -80], [22, -96], [34, -104]]] as const) p.line(curve([from, bend, to]), 10)
    .line(curve([from, bend, to]), 6.6, '#e2a53a').shape(C.skin, oval(to[0], to[1], 4), 1.5)
  p.at(-2, -88, () => head(p, () => {
    p.shape('#7a4a5c', curve([[-14, -6], [-13, -17], [0, -22], [13, -17], [16, -5], [4, -9], [-6, -9]], true), 1.8).shape('#fffaf0', oval(1, -23, 4.4), 1.4)
  }, true), 0, gone ? -1 : 1, 1)
}
/** One more. The last one. One more. */
function photographer(p: Print, after: boolean): void {
  p.shape(C.dark, oval(-20, -4, 12, 4.6), 1.8).shape(C.dark, oval(24, -4, 12, 4.6), 1.8)
  p.shape('#4a5344', curve([[-18, -72], [18, -74], [30, -40], [32, -6], [18, -6], [14, -34], [0, -52], [-14, -32], [-12, -6], [-27, -6], [-28, -40]], true), 2.3)
  p.shape('#7d8f6a', curve([[-8, -124], [10, -126], [24, -114], [24, -72], [-20, -70], [-20, -112]], true), 2.4)
  p.shape('#c9b98a', curve([[-14, -120], [-4, -110], [-6, -74], [-20, -72], [-20, -110]], true, 4), 1.8)
    .shape('#c9b98a', curve([[14, -122], [24, -112], [24, -74], [8, -73], [8, -106]], true, 4), 1.8)
  p.line(rect(10, -92, 11, 12, 1), 1.3, C.black, true).line([[-19, -88], [-9, -88]], 1.3)
  const cap = (): void => void p.shape('#33507a', curve([[-14, -6], [-13, -16], [0, -21], [12, -17], [16, -6], [26, -4], [25, 0], [12, -2], [2, -8]], true), 1.8)
  p.at(0, -125, () => head(p, cap, after))
  const lens = (x: number, y: number): void => {
    p.shape('#2c2a30', rect(x - 10, y - 9, 21, 17, 3), 1.9).shape('#2c2a30', rect(x - 28, y - 7, 19, 13, 2), 1.9).shape('#fffaf0', rect(x - 27, y - 7, 4, 13, 1), 1.2)
      .shape('#2c2a30', rect(x - 4, y - 14, 10, 6, 1), 1.5)
  }
  const arm = (path: Pt[]): void => void p.line(curve(path), 10.6).line(curve(path), 7, '#7d8f6a')
  if (!after) {
    lens(-16, -146)
    arm([[14, -114], [4, -122], [-8, -138]])
    p.shape(C.skin, oval(-9, -139, 4.6), 1.5).shape(C.skin, oval(-24, -138, 4.2), 1.5)
    return
  }
  // It is the best picture he has taken this year.
  lens(-20, -104)
  arm([[-14, -114], [-24, -100], [-20, -94]])
  arm([[18, -116], [30, -128], [24, -150]])
  p.shape(C.skin, oval(24, -152, 5), 1.6).line([[24, -154], [23, -163]], 5.4).line([[24, -155], [23, -162]], 3, C.skin)
}

/** The goats of the pass. They belong to somebody, but nobody has told them. All of them look up to the left. */
interface Coat { fur: string; dark: string; patch?: string; beard?: string; horns: number }
function goat(p: Print, { fur, dark, patch, beard, horns }: Coat): void {
  const leg = (x: number, back: boolean): void => void p.shape(back ? dark : fur, [[x - 4, -36], [x + 5, -36], [x + 3.4, -6], [x - 3, -6]], 1.9)
    .shape(C.black, [[x - 3.6, -7], [x + 4, -7], [x + 4.6, 0], [x - 4.4, 0]], 1)
  leg(-14, true)
  leg(27, true)
  p.shape(fur, curve([[34, -60], [44, -72], [46, -62], [38, -52]], true, 5), 1.9)
  const body = curve([[-30, -38], [-37, -54], [-41, -72], [-36, -84], [-24, -84], [-17, -70], [0, -65], [24, -67], [36, -60], [38, -44], [30, -33], [6, -29], [-16, -31]], true)
  p.fill(fur, body)
  p.inside(body, () => {
    if (patch) p.fill(patch, curve([[-2, -72], [20, -72], [26, -56], [16, -44], [2, -50]], true), 0).fill(patch, oval(-26, -44, 9, 8), 0)
    p.fill(dark, curve([[-40, -36], [-10, -38], [20, -40], [44, -52], [44, -24], [-40, -24]], true), 0)
  })
  p.line(body, 2.5, C.black, true)
  leg(-24, false)
  leg(18, false)
  p.at(-32, -82, () => {
    if (horns) for (const [dx, tone] of [[6, '#8a6a4a'], [0, '#c9a878']] as const)
      p.shape(tone, curve([[dx - 5, -9], [dx + 1, -20 * horns - 4], [dx + 14 * horns + 2, -26 * horns - 5], [dx + 8, -15 * horns - 3], [dx + 4, -7]], true, 5), 1.8)
    p.shape(dark, curve([[4, -6], [16, -10], [20, -4], [8, 0]], true, 5), 1.7)
    p.shape(fur, curve([[7, -7], [-2, -13], [-14, -13], [-28, -8], [-32, -2], [-29, 3], [-16, 4], [0, 9], [10, 6]], true), 2.3)
    if (beard) p.shape(beard, curve([[-20, 4], [-19, 14], [-13, 21], [-11, 12], [-9, 5]], true, 4), 1.6)
    p.shape('#fffaf0', oval(-9, -6, 3.4), 1.3).dot(-10, -6.6, 1.7).line([[-31, 0], [-24, 1]], 1.4).dot(-29, -4, 1)
  }, 0.3)
}

/** It has a pole, a stone to stand in, and has been inside out twice this winter. */
function parasol(p: Print, main: string, band: string): void {
  p.line([[34, -4], [34, -214]], 5).line([[34, -4], [34, -214]], 2.4, '#b9b09c').shape(C.grey, rect(20, -9, 28, 10, 2), 1.9)
  const roof = curve([[-86, -176], [-60, -206], [-14, -228], [34, -236], [82, -228], [128, -206], [154, -176]], false, 6)
  const all: Pt[] = [...roof, ...Array.from({ length: 25 }, (_, i): Pt => [154 - i * 10, -176 + (i % 4 === 2 ? 9 : i % 2 ? 6 : 0)])]
  p.fill(main, all)
  p.inside(all, () => { for (const [a, b, c, d] of [[-46, -6, 20, 30], [48, 84, 38, 46]] as const) p.fill(band, [[a, -160], [b, -160], [d, -240], [c, -240]], 0) })
  p.line(all, 2.5, C.black, true)
  for (const [x, y] of [[-46, -172], [-6, -170], [48, -170], [84, -172], [120, -172]] as const) p.line(curve([[x, y], [34 + (x - 34) * 0.55, -214], [34, -236]]), 1.5)
  p.shape('#fffaf0', oval(34, -238, 4), 1.6)
}
const stool = (p: Print, x: number, colour: string): void => {
  const legs: Path[] = [[[x - 9, -20], [x - 12, 0]], [[x + 9, -20], [x + 12, 0]]]
  p.lines(legs, 5).lines(legs, 2.4, colour).shape(colour, [[x - 13, -27], [x + 13, -27], [x + 11, -19], [x - 11, -19]], 1.9)
}
/** A parasol, a glass case, three stools and a flask, five hundred metres above the sea. */
function stall(p: Print): void {
  parasol(p, '#d5523a', '#f3d9a0')
  // The case: tins, eggs, cigarettes, and a jar of something with a snake in it.
  p.shape('#b9dbd6', rect(-34, -112, 92, 52, 2), 2.3).line([[-34, -86], [58, -86]], 1.8).line([[12, -112], [12, -60]], 1.6)
  for (const [x, c] of [[-26, '#c8402a'], [-15, '#ecb13a'], [-4, '#5f8f5b'], [20, '#2f6483'], [31, '#c8402a']] as const) p.shape(c, rect(x - 4, -100, 8.4, 13, 1), 1.3)
  p.shape('#e6b24a', rect(41, -107, 12, 20, 3), 1.5).line(curve([[44, -92], [50, -95], [44, -98], [50, -101]]), 1.5, C.leaf).fill(C.brick, rect(42, -110, 10, 4, 1), 0)
  for (const x of [-26, -16, -6, 3]) p.shape('#fff3dc', oval(x, -66, 4.6, 5.6), 1.2)
  p.shape('#e0a87c', rect(18, -80, 34, 16, 1), 1.4).lines([[[24, -80], [24, -64]], [[31, -80], [31, -64]], [[38, -80], [38, -64]], [[45, -80], [45, -64]]], 1)
  // The table, and the words on it.
  p.shape('#3f7f86', rect(-44, -61, 130, 46, 2), 2.4).line([[-36, -15], [-36, 0]], 3.4).line([[78, -15], [78, 0]], 3.4)
  p.text('CÀ PHÊ', 21, -46, 21, '#fff3c9').text('NƯỚC GIẢI KHÁT', 21, -26, 12.4, '#fff3c9')
  // A red flask with a peony on it, and glasses upside down.
  p.shape(C.red, rect(65, -95, 15, 34, 4), 1.9).shape(C.grey, rect(68, -103, 9, 9, 2), 1.5).blossom(72.6, -78, 5, '#f6b8b0')
  for (const x of [-42, -53]) p.shape('#dff0ea', [[x - 4, -61], [x + 4, -61], [x + 3, -71], [x - 3, -71]], 1.3)
  p.shape(C.brown, rect(-62, -62, 26, 3.4, 1), 1.5)
  stool(p, -84, '#2f6fa3')
  stool(p, -112, C.red)
  stool(p, 112, C.red)
  // The cat has had the third stool since the shop opened.
  p.at(14, 0, () => {
    p.shape('#e09a4a', curve([[84, -28], [86, -38], [97, -42], [109, -36], [112, -28]], true, 5), 1.8)
      .shape('#e09a4a', curve([[84, -30], [80, -36], [82, -43], [86, -40], [91, -40], [94, -44], [96, -36], [92, -29]], true, 4), 1.7)
    p.line(curve([[84, -35], [85.6, -34], [87, -35.4]]), 1.1).line(curve([[89, -35.4], [90.6, -34], [92, -35]]), 1.1)
      .lines([curve([[100, -41], [101, -36]]), curve([[105, -39], [105, -34]])], 1.4, '#a8622a')
  })
}
/** Next door they sell what every baby in the country smells of. Business is good, and somebody has started on the tablecloth. */
function oils(p: Print): void {
  parasol(p, '#4f8fb0', '#f8ecd0')
  // Three steps full of small bottles, and the morning in every one of them.
  for (const [i, [x, y, w, n]] of ([[-18, -98, 78, 8], [-27, -84, 96, 10], [-37, -70, 116, 12]] as const).entries()) {
    p.shape('#b98a55', rect(x, y, w, -60 - y, 1), 1.8)
    for (let k = 0; k < n; k++) {
      const bx = x + (w * (k + 0.5)) / n
      p.shape(k % 5 === 3 ? '#a9c46a' : '#dfcf62', curve([[bx - 3.4, y], [bx - 3.4, y - 9], [bx - 1.6, y - 13], [bx + 1.6, y - 13], [bx + 3.4, y - 9], [bx + 3.4, y]], true, 3),
        1.2).fill(i % 2 ? '#3f7a4a' : C.red, rect(bx - 2, y - 17.6, 4, 4.8, 0.6), 0)
    }
  }
  p.line([[-36, -15], [-36, 0]], 3.4).line([[78, -15], [78, 0]], 3.4)
  const cloth = curve([[-44, -61], [84, -61], [98, -62], [94, -50], [86, -36], [89, -15], [66, -18], [44, -14], [20, -18], [-4, -14], [-26, -18], [-45, -14]], true, 3)
  p.shape('#f8ecd0', cloth, 2.4).text('DẦU TRÀM', 19, -46, 21, '#2f6b4f').text('NGUYÊN CHẤT', 19, -27, 13.6, C.brick)
  p.lines([curve([[84, -58], [80, -44], [82, -26]]), curve([[90, -58], [84, -46]])], 1.3, '#b9a07a')
  stool(p, -84, '#4a8a5c')
  p.at(134, 0, () => goat(p, { fur: '#f6ead2', dark: '#c9b494', patch: '#a8683a', horns: 0.24 }), 0, 0.62)
}
/** Come in. Come in here. Not there, here. */
function host(p: Print, up: boolean, uncle: boolean): void {
  const coat = uncle ? '#5d86a8' : '#d97a8c'
  p.shape(C.dark, oval(-9, -4, 9, 4.4), 1.6).shape(C.dark, oval(10, -4, 9, 4.4), 1.6)
  p.shape(uncle ? '#5a5148' : '#6a4a5c', [[-16, -70], [16, -70], [18, -7], [3, -7], [0, -52], [-4, -7], [-18, -7]], 2.2)
  p.shape(coat, curve([[-7, -126], [7, -126], [20, -118], [23, -92], [24, -62], [-24, -62], [-23, -92], [-20, -118]], true), 2.4)
  if (uncle) p.line([[0, -124], [0, -64]], 1.4).line(rect(-18, -92, 12, 13, 1), 1.4, C.black, true).line(rect(7, -92, 12, 13, 1), 1.4, C.black, true)
    .shape('#fffaf0', curve([[-14, -128], [0, -121], [14, -128], [15, -118], [17, -96], [10, -96], [8, -114], [-8, -114], [-10, -96], [-17, -96], [-15, -118]], true, 4), 1.7)
  else { for (const [x, y] of [[-12, -104], [10, -98], [-6, -82], [13, -78], [2, -112], [-15, -74]] as const) p.blossom(x, y, 4, '#fff0dc'); p.line([[0, -124], [0, -64]], 1.4) }
  const arm = (path: Pt[]): void => void p.line(curve(path), 10.6).line(curve(path), 7, coat).shape(C.skin, oval(path.at(-1)![0], path.at(-1)![1], 5), 1.6)
  arm(up ? [[-17, -114], [-36, -124], [-38, -150]] : [[-17, -114], [-38, -114], [-52, -132]])
  arm(up ? [[17, -114], [38, -116], [52, -134]] : [[17, -114], [34, -126], [36, -152]])
  p.at(0, -124, () => head(p, () => {
    if (uncle) return void p.shape('#4a5a44', curve([[-16, -8], [-13, -17], [0, -22], [13, -17], [16, -7], [4, -10], [-6, -10]], true), 1.8).line([[-16, -8], [-25, -5]], 4)
      .line([[-16, -8], [-25, -5]], 1.8, '#4a5a44').line(curve([[-14, 4], [-9, 2], [-4, 5]]), 2.6)
    p.shape(C.black, curve([[-13, -8], [-6, -14], [6, -15], [14, -6], [15, 8], [10, 4], [6, -6], [-4, -9]], true), 1.6)
    p.shape(C.ochre, [[-31, -7], [1, -30], [33, -7], [1, -11]], 2.2).lines([[[-15, -13], [0, -28]], [[18, -13], [2, -28]]], 1)
    p.line(curve([[12, -8], [10, 8], [0, 16]]), 1.5, C.red)
  }))
}

/** Second hand from an army that no longer exists. It has climbed the whole pass and would now like to lie down. */
function lorry(p: Print): void {
  const wheel = (x: number): void => {
    p.shape(C.dark, oval(x, -30, 30), 2.6).shape('#b9b09c', oval(x, -30, 14), 2).dot(x, -30, 4)
    for (let i = 0; i < 6; i++) p.dot(x + Math.cos(i * 1.05) * 9, -30 + Math.sin(i * 1.05) * 9, 1.5)
  }
  p.shape('#3b3a3c', rect(-232, -52, 440, 14, 2), 2.2)
  // What it carries: everybody's peach trees went by coach, so it carries pigs.
  p.shape('#c9803f', rect(-238, -132, 282, 82, 2), 2.5)
  for (const y of [-112, -92, -71]) p.line([[-237, y], [43, y]], 1.7)
  for (const x of [-196, -140, -84, -28, 20]) p.shape('#a5622e', rect(x - 5, -134, 10, 84, 1), 1.9)
  p.shape('#fffaf0', rect(-172, -108, 128, 26, 2), 1.8).text('CHÚC MỪNG NĂM MỚI', -108, -95, 11.6, C.red)
  // The cab.
  p.shape('#4f8f86', curve([[48, -190], [58, -204], [126, -204], [138, -192], [148, -136], [150, -52], [48, -52]], true, 4), 2.6)
  p.shape('#c9e4e2', curve([[66, -188], [122, -188], [132, -140], [66, -140]], true, 3), 2.2).line([[62, -126], [140, -126]], 1.6).line([[62, -186], [62, -60]], 1.8)
    .shape(C.grey, rect(70, -118, 13, 4, 1), 1.4)
  p.shape('#dff0ea', [[126, -180], [140, -182], [146, -140], [136, -140]], 1.5).text('TẾT', 100, -88, 20, '#fff3c9')
  // The bonnet stands open, and somebody is looking into it with great confidence.
  p.shape('#4f8f86', curve([[148, -110], [212, -108], [222, -92], [224, -48], [148, -48]], true, 4), 2.5)
    .shape('#2c2a30', curve([[150, -112], [208, -111], [214, -104], [152, -103]], true, 4), 1.7)
  p.shape('#3f7f77', curve([[148, -112], [152, -116], [178, -186], [172, -190], [158, -178]], true, 3), 2.3).line([[172, -112], [170, -160]], 2)
  for (const y of [-92, -80, -68]) p.line([[162, y], [204, y]], 1.7)
  p.shape('#fff0b0', oval(219, -76, 7, 9), 1.9).shape(C.grey, rect(214, -52, 22, 8, 2), 1.9)
  for (const x of [-164, -98, 168]) wheel(x)
  p.shape('#4f8f86', curve([[126, -44], [134, -68], [168, -76], [202, -66], [210, -44], [202, -44], [192, -58], [168, -64], [144, -58], [136, -44]], true), 2.2)
  // A stone behind the wheel. On this road everybody carries one.
  p.shape('#a59f97', curve([[196, 0], [200, -14], [212, -18], [222, -10], [226, 0]], true, 4), 2)
    .shape('#a59f97', curve([[-70, 0], [-66, -12], [-56, -15], [-46, -8], [-44, 0]], true, 4), 2)
}
/** Four of them, going home as well. */
function pigs(p: Print): void {
  for (const [i, x] of [-96, -40, 18, 74].entries()) p.at(x, 0, () => {
    p.shape('#f0b0a0', curve([[-22, 12], [-25, -8], [-18, -26], [0, -32], [16, -26], [23, -8], [22, 12]], true), 2.3)
    for (const [ex, m] of [[-15, -1], [12, 1]] as const) p.shape('#e08f84', curve([[ex - 6, -25], [ex + m * 8, -39], [ex + 7, -26]], true, 4), 1.9)
    p.shape('#e89a8c', oval(-12, -4, 10.4, 8), 2).dot(-15.4, -4, 2).dot(-8.6, -4, 2)
    p.dot(-15, -17, 2.1).dot(2, -17, 2.1).line(curve([[-14, 8], [-6, 10], [2, 7]]), 1.6)
    if (i === 2) p.shape(C.red, curve([[-6, -31], [-16, -42], [-14, -30], [-4, -28], [6, -30], [10, -42], [-2, -32]], true, 4), 1.6)
  }, i % 2 ? 0.08 : -0.05)
}
/** The driver has gone in head first to see what it is. */
function driver(p: Print, kick: boolean): void {
  const leg = (path: Pt[], back: boolean): void => {
    p.line(curve(path), 16).line(curve(path), 11.6, back ? '#cfb084' : '#ecd0a0')
    const [x, y] = path.at(-1)!
    p.shape(C.skin, oval(x + 1, y - 7, 4.4, 5.4), 1.7).shape(C.red, curve([[x - 7, y - 11], [x + 4, y - 10], [x + 15, y - 14], [x + 14, y - 18], [x - 6, y - 17]], true, 3), 1.8)
  }
  leg(kick ? [[8, -18], [16, -44], [36, -54]] : [[8, -18], [18, -46], [12, -72]], true)
  leg(kick ? [[-8, -18], [-12, -46], [-10, -76]] : [[-8, -18], [-2, -46], [16, -62]], false)
  p.shape('#ecd0a0', curve([[-19, 8], [-20, -14], [-8, -26], [10, -26], [20, -14], [18, 8]], true), 2.3).line([[0, -25], [0, -8]], 1.5)
}

/** First gear. She got off at the second bend, and has pushed him up the rest of it. */
function pushing(p: Print): void {
  p.at(18, -29, () => {
    for (const x of [-62, 62]) p.at(x, 0, () => p.shape(C.dark, oval(0, 0, 28), 2.4).shape(C.paper, oval(0, 0, 20.5), 1.8)
      .lines([[[-20, 0], [20, 0]], [[0, -20], [0, 20]], [[-14, -14], [14, 14]], [[-14, 14], [14, -14]]], 1.2).shape(C.grey, oval(0, 0, 5.4), 1.8))
    bike(p, { jacket: '#5f8f5b', helmet: '#e9e2d0', trim: '#2f6483', loaded: false })
    // Two bags for the family, one box that nobody may sit on, and a hen.
    const bag = curve([[-84, -62], [-88, -96], [-82, -124], [-44, -128], [-20, -120], [-14, -92], [-18, -62]], true)
    p.fill('#d8e2ea', bag)
    p.inside(bag, () => {
      for (let k = 0; k < 6; k++) p.line([[-90 + k * 15, -140], [-90 + k * 15, -50]], 5, k % 2 ? '#c8402a' : '#2f6fa3')
      for (const y of [-112, -92, -74]) p.line([[-92, y], [-10, y]], 2, '#fffaf0')
    })
    p.line(bag, 2.4, C.black, true)
    p.shape('#d9b07a', rect(-78, -176, 56, 50, 2), 2.3).line([[-78, -151], [-22, -151]], 3.4, C.ochre).text('BÁNH', -50, -163, 13, C.brick).text('MỨT', -50, -139, 13, C.brick)
    p.shape('#fffaf0', curve([[-66, -176], [-68, -190], [-58, -196], [-54, -208], [-46, -208], [-44, -196], [-32, -198], [-34, -182], [-40, -176]], true), 2)
      .shape(C.red, curve([[-54, -208], [-54, -214], [-50, -210], [-47, -214], [-45, -207]], true, 3), 1.3).dot(-51, -202, 1.4)
      .shape(C.yellow, [[-54, -202], [-60, -200], [-54, -198]], 1.1)
  })
  // Her.
  p.shape(C.dark, oval(-158, -4, 10, 4.4), 1.6).shape(C.dark, oval(-118, -4, 10, 4.4), 1.6)
  p.line(curve([[-114, -66], [-104, -38], [-120, -8]]), 17).line(curve([[-114, -66], [-104, -38], [-120, -8]]), 13, '#3c4a5c')
    .line(curve([[-118, -66], [-136, -38], [-160, -8]]), 17).line(curve([[-118, -66], [-136, -38], [-160, -8]]), 13, '#3c4a5c')
  p.shape('#c8402a', curve([[-126, -60], [-124, -82], [-104, -108], [-86, -114], [-78, -102], [-90, -80], [-102, -58]], true), 2.4)
  p.line(curve([[-90, -104], [-78, -92], [-66, -98]]), 10.4).line(curve([[-90, -104], [-78, -92], [-66, -98]]), 6.8, '#c8402a').shape(C.skin, oval(-65, -99, 4.6), 1.5)
  p.at(-84, -110, () => head(p, () => void p.shape(C.yellow, curve([[-14, -4], [-14, -14], [-4, -22], [10, -20], [17, -8], [16, 0], [2, -5], [-8, -5]], true), 2.1)
    .line(curve([[10, -2], [6, 8], [-4, 15]]), 1.5), false, true), 0.5, -1, 1)
}
/** He has opened right behind the hole. He did not dig it, he says. */
function mender(p: Print): void {
  const ground = (x: number): number => x * 0.26
  // An old tyre lies flat, and somebody small has moved in.
  p.at(68, ground(68), () => {
    p.shape('#3b3a3c', curve([[-34, -10], [-26, -20], [0, -24], [26, -20], [34, -10], [30, 0], [0, 5], [-30, 0]], true), 2.3).shape('#5a4a44', oval(0, -13, 22, 6.4), 1.7)
    p.shape('#c98a4a', curve([[-18, -12], [-16, -24], [-2, -30], [14, -25], [19, -12], [0, -7]], true), 2)
    p.shape('#c98a4a', curve([[-24, -14], [-27, -21], [-20, -29], [-9, -28], [-5, -19], [-10, -12]], true), 2)
      .shape('#8a5a34', curve([[-12, -29], [-3, -31], [-3, -19], [-9, -21]], true, 4), 1.6)
    p.dot(-26, -18, 2).line(curve([[-21, -21.6], [-18.6, -20], [-16.4, -21.6]]), 1.4)
  })
  // The sign: a board, and what it is about.
  p.line([[34, ground(34)], [34, -138]], 6.2).line([[34, ground(34)], [34, -138]], 3, '#a5744a')
  p.shape('#fffaf0', rect(-3, -160, 74, 43, 2), 2.2).text('VÁ XE', 34, -146.4, 19, C.red).text('BƠM HƠI', 34, -127, 13.4, '#2f6fa3')
  const ring = (r: number): Pt[] => oval(34, -82, r, r * 1.12)
  p.fill('#4a484a', [...ring(28), ring(28)[0]!, ...ring(15).reverse(), ring(15).at(-1)!], 0).line(ring(28), 2.4, C.black, true).line(ring(15), 2, C.black, true)
    .line(ring(24), 1.3, '#8a8684', true)
  // The pump, ready.
  p.at(8, ground(8), () => p.line([[0, -40], [0, -62]], 3).line([[-10, -62], [10, -62]], 5).line([[-10, -62], [10, -62]], 2, C.red)
    .shape('#ecb13a', rect(-4.6, -42, 9.2, 40, 2), 1.8).shape(C.dark, rect(-10, -4, 20, 5, 1), 1.4))
  // And he, with nothing but time.
  p.at(-30, ground(-30), () => {
    stool(p, 2, '#2f6fa3')
    const limb = (path: Pt[], colour: string, w: number): void => void p.line(curve(path), w + 3.6).line(curve(path), w, colour)
    for (const [dx, colour] of [[7, '#3c4a5c'], [0, '#4b5a7a']] as const) {
      limb([[2 + dx, -34], [-24 + dx, -42], [-26 + dx, -9]], colour, 11)
      p.shape('#fffaf0', curve([[-38 + dx, -1], [-36 + dx, -8], [-24 + dx, -9], [-20 + dx, -1]], true, 3), 1.6)
    }
    p.shape('#d98a4a', curve([[-14, -32], [-18, -58], [-12, -82], [2, -86], [14, -78], [16, -54], [14, -30]], true), 2.4)
    limb([[-4, -78], [-20, -56], [-27, -45]], '#d98a4a', 7.4)
    limb([[-1, -76], [-15, -54], [-17, -80]], '#e59a58', 7.4)
    p.at(-4, -85, () => head(p, () => void p.shape('#6b4a6a', curve([[-14, -6], [-13, -17], [0, -22], [13, -17], [16, -5], [4, -9], [-6, -9]], true), 1.8)), -0.06)
    p.shape(C.skin, oval(-15, -89, 5, 4.4), 1.5)
  })
}
/** Every bend has a small house for those who did not get round it, and nobody drives past without a coffee for them. */
function shrine(p: Print): void {
  p.lines([curve([[-3, -74], [-14, -112], [-34, -126], [-44, -150]]), curve([[3, -74], [-4, -116], [-24, -134], [-32, -166]])], 1.6, '#b3a6ab')
  p.shape('#a59f97', rect(-9, -46, 18, 46, 1), 2.2).shape('#c9a58a', rect(-26, -54, 52, 9, 1), 2.1)
  p.shape('#d5523a', rect(-20, -86, 40, 33, 1), 2.2).shape('#5a2622', [[-12, -54], [-12, -72], [0, -80], [12, -72], [12, -54]], 1.7)
  p.shape('#ecb13a', curve([[-32, -84], [-24, -94], [-14, -106], [14, -106], [24, -94], [32, -84], [20, -87], [-20, -87]], true, 4), 2.2).line([[-14, -106], [14, -106]], 3)
  p.dot(-4, -62, 2, '#ffd257').dot(4, -62, 2, '#ffd257').shape('#fffaf0', rect(-3, -60, 6, 6, 1), 1.2)
    .lines([[[-1, -60], [-3, -72]], [[0, -60], [0, -74]], [[1, -60], [3, -72]]], 1, C.red)
  p.shape('#6b4a35', rect(15, -62, 6, 8, 1), 1.3).shape('#c8402a', rect(-23, -63, 7, 9, 1), 1.3)
}
/** Pines in the cloud: those on the way in, and the last ones, which wait for the gate. */
type Pine = readonly [x: number, h: number, colour: string]
const PINES: readonly Pine[] = [[-250, 310, '#cfd0e0'], [120, 330, '#cfd0e0'], [250, 244, '#cfd0e0'], [-130, 330, '#b9c0d8'], [30, 230, '#b9c0d8']]
const LAST: readonly Pine[] = [[-196, 236, '#c6cade'], [62, 268, '#c6cade'], [206, 176, '#c6cade'], [-64, 326, '#aab4d2'], [150, 226, '#aab4d2']]
/** What stands at the edge of what you can see: pines. Whatever they stand on has not been there since yesterday evening. */
function ghosts(p: Print, pines = PINES): void {
  for (const [x, h, colour] of pines) {
    const trunk = curve([[x - h * 0.02, 0], [x - h * 0.012, -h * 0.6], [x + h * 0.03, -h * 0.94], [x + h * 0.045, -h * 0.94], [x + h * 0.02, -h * 0.6], [x + h * 0.03, 0]], true, 5)
    p.wash([[0, colour], [0.3, colour], [1, colour + '00']], trunk, [0, -h * 0.94], [0, -h * 0.1], 0)
    for (const [dx, dy, w] of [[-0.13, 0.62, 0.2], [0.15, 0.7, 0.18], [-0.09, 0.8, 0.19], [0.1, 0.88, 0.16], [0.01, 0.98, 0.17]] as const) {
      const at = (a: number, b: number): Pt => [x + (dx + a * w) * h, -(dy + b) * h]
      p.fill(colour, curve([at(-1, -0.03), at(-0.5, 0.035), at(0, 0.05), at(0.6, 0.03), at(1, -0.03), at(0, -0.015)], true, 5), 0)
    }
  }
}

/** The white plumes of wild cane. It grows where the wind is, and bows to the south all winter. */
function cane(p: Print, stems: readonly (readonly [x: number, h: number, bow: number])[], seed: number): void {
  const r = rng(seed)
  for (let i = 0; i < 11; i++) {
    const [x, h, far] = [(r() - 0.5) * 130, 26 + r() * 34, 40 + r() * 34]
    p.shape(i % 3 ? '#5f8a62' : '#3f6d4a', curve([[x - 3, 12], [x - 4, -h * 0.7], [x - far * 0.5, -h], [x - far, -h * 0.78], [x - far * 0.45, -h * 0.84], [x + 3, -h * 0.5],
      [x + 5, 12]], true, 5), 1.8)
  }
  for (const [x, h, bow] of stems) {
    const [tx, ty]: Pt = [x - bow, -h]
    const stem = curve([[x, 12], [x - bow * 0.1, -h * 0.5], [tx, ty]])
    p.line(stem, 3.4).line(stem, 1.5, '#b9a86a')
    // A feather with the wind in it: smooth on top, torn underneath.
    const top = curve([[tx + 2, ty + 10], [tx - 2, ty - 6], [tx - 16, ty - 20], [tx - 40, ty - 29], [tx - 74, ty - 27]], false, 5)
    const torn: Pt[] = Array.from({ length: 11 }, (_, i): Pt => {
      const t = i / 10
      return [tx - 70 + t * 70, ty - 24 + t * 4 + t * t * 28 - Math.sin(t * Math.PI) * 5 + (i % 2 ? 4 : 0)]
    })
    p.wash([[0, '#fffaf0'], [1, '#eeb4a8']], [...top, ...torn]).line([...top, ...torn], 1.9, C.black, true)
    p.lines([curve([[tx - 6, ty - 4], [tx - 26, ty - 18], [tx - 54, ty - 24]])], 1.3, '#cf958c')
  }
}

/** What it is, is the radiator. */
function steam({ g, time }: Live): void {
  const rolls = Array.from({ length: 8 }, (_, i): [x: number, y: number, r: number, t: number] => {
    const t = (time * 0.24 + i / 8) % 1
    return [-70 * t ** 1.5 + Math.sin(i * 2.4) * (9 + t * 16), -t * 205, (13 + t * 27) * Math.min(1, t * 8) * (1 - ease((t - 0.66) / 0.34)), t]
  }).sort((a, b) => b[3] - a[3])
  g.lineWidth = 1.9
  g.strokeStyle = C.black
  for (const [x, y, r] of rolls) {
    if (r < 2) continue
    for (const [colour, dx, dy, k] of [['#f0c4bc', 0, 0, 1], ['#fffcf6', -0.1, -0.12, 0.84]] as const) {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(x + r * dx, y + r * dy, r * k, r * k * 0.82, 0, 0, Math.PI * 2)
      g.fill()
      if (k === 1) g.stroke()
    }
  }
}
/** Swallows. When they are back, it is spring, whatever the thermometer says. */
function swallows({ g, time }: Live): void {
  g.fillStyle = '#1d3d55'
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = time * (0.5 + hash(i) * 0.25) + i * 1.3
    const [x, y, turn] = [Math.cos(a) * (130 + i * 16), -330 + Math.sin(a * 1.7 + i) * 40 - i * 9, -Math.sin(a) > 0 ? 1 : -1]
    const [k, up] = [5 + hash(i + 9) * 2.6, Math.sin(time * 9 + i * 2) * 3.4]
    g.moveTo(x - turn * k * 1.9, y - k * 0.5)
    g.lineTo(x - turn * k * 0.9, y)
    g.lineTo(x - turn * k * 1.9, y + k * 0.5)
    g.quadraticCurveTo(x, y + k * 0.44, x + turn * k, y)
    g.quadraticCurveTo(x + turn * k * 0.2, y - k * 0.4, x - turn * k * 1.9, y - k * 0.5)
    g.moveTo(x + turn * k * 0.5, y)
    g.quadraticCurveTo(x, y - k * 0.9 - up, x - turn * k * 1.4, y - k * 1.7 - up * 1.5)
    g.quadraticCurveTo(x - turn * k * 0.3, y - k * 0.6, x - turn * k * 0.4, y)
  }
  g.fill()
}
/** Whoever is on the way up over there, very small, each with more luggage than there is room for. */
function traffic({ g, time }: Live): void {
  const spots = [0.02, 0.24, 0.31, 0.55, 0.74].map((from, i): readonly [Pt, number, number] => {
    const t = (from + time * (0.008 + (i % 2) * 0.004)) % 1
    const n = (1 - t) * (LOOPS.length - 6) + 3
    const [a, b] = [LOOPS[Math.floor(n)]!, LOOPS[Math.floor(n) + 1]!]
    return [[a[0] + (b[0] - a[0]) * (n % 1), a[1] + (b[1] - a[1]) * (n % 1)], 0.62 + (n / LOOPS.length) * 0.62, i]
  })
  for (const [[x, y], k, i] of spots) {
    const part = (colour: string, path: () => void): void => { g.fillStyle = colour; g.beginPath(); path(); g.fill() }
    part('#2a2530', () => {
      g.arc(x - 3.4 * k, y - 2 * k, 2 * k, 0, 7)
      g.moveTo(x + 5 * k, y - 2 * k)
      g.arc(x + 3.4 * k, y - 2 * k, 2 * k, 0, 7)
      g.rect(x - 4 * k, y - 5 * k, 8 * k, 2.6 * k)
    })
    part(['#c8402a', '#2f6483', '#ecb13a', '#fbf4e2', '#c8402a'][i]!, () => g.rect(x - 1.8 * k, y - 10 * k, 4 * k, 6 * k))
    part(['#ecb13a', '#5f8f5b', '#c8402a', '#ecb13a', '#fbf4e2'][i]!, () => g.rect(x - 7 * k, y - (11 + (i % 3) * 3) * k, 5 * k, (6.6 + (i % 3) * 3) * k))
    part('#fff3c9', () => g.arc(x, y - 11.6 * k, 1.9 * k, 0, 7))
  }
}
/** From the north side the cloud comes over the ridge like milk over the rim of a bowl, and goes down into the rest of it. */
function milk({ g, time }: Live): void {
  const heads: [x: number, y: number, r: number][] = []
  for (const [lane, [x, y]] of ([[384, -106], [424, -84], [466, -56], [508, -26], [548, 2]] as const).entries()) for (let i = 0; i < 4; i++) {
    const t = (time * 0.018 + i / 4 + hash(lane)) % 1
    heads.push([x - t * 34 + (hash(lane * 7 + i) - 0.5) * 18, y + t ** 1.2 * (50 - y), (27 + t * 22 + hash(lane + i * 9) * 7) * Math.min(1, t * 9)])
  }
  g.fillStyle = '#f7d2c4'
  g.beginPath()
  for (const [x, y] of curve([[372, -104], [420, -98], [470, -66], [516, -32], [576, 6], [576, 60], [346, 60], [352, -30]], true, 5)) g.lineTo(x, y)
  g.fill()
  const brush = g.createLinearGradient(0, -0.7, 0, 0.7)
  for (const [at, colour] of [[0, '#fff3e6'], [0.4, '#fff3e6'], [1, '#f7d2c4']] as const) brush.addColorStop(at, colour)
  g.strokeStyle = '#eec2b4'
  g.lineCap = 'round'
  // The rim itself goes first, breathing.
  const rim = ([[388, -106], [414, -100], [442, -84], [470, -66], [500, -46], [530, -20], [556, 0]] as const).map(([x, y], i): [number, number, number] => [x, y,
    25 + 3 * Math.sin(time * 0.5 + i * 1.9)])
  for (const [x, y, r] of [...rim, ...heads.sort((a, b) => a[1] - b[1])]) {
    if (r < 1) continue
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    for (const [colour, dx, k] of [['#ecbcb0', 0.05, 1.01], [brush, -0.02, 0.97]] as const) {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(dx, 0.03, k, k * 0.72, 0, 0, Math.PI * 2)
      g.fill()
    }
    g.lineWidth = 0.045
    g.beginPath()
    g.ellipse(-0.05, 0.06, 0.76, 0.52, 0, -2.75, -1.1)
    g.stroke()
    g.restore()
  }
}
/** One hundredth of a second of daylight. */
function flash({ g }: Live): void {
  for (const [colour, r] of [['#fff3c0', 74], ['#ffffff', 48]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 16; i++) { const [a, q] = [(i / 16) * Math.PI * 2 + 0.2, i % 2 ? r * 0.3 : r * (i % 4 ? 0.7 : 1)]; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
    g.fill()
  }
}

export const land: Land = {
  light: {
    sky: [[0, '#124a76'], [0.28, '#2d76a5'], [0.55, '#93c0c9'], [0.78, '#f2c9b8'], [1, '#ffdcb0']],
    haze: HAZE,
    tint: '#fff0e4',
    dark: 0,
    cloud: { thick: 0.26, clear: 0.52, colours: [...FOG], bar: '#fffaf4' },
  },
  cuts: {
    peaks: {
      w: 1900, h: 330, under: 4, sharp: 0.5,
      draw(p) {
        // The mountains behind the mountains, then the two groups in front of them.
        massif(p, curve([[-960, 0], [-900, -80], [-820, -126], [-750, -110], [-660, -186], [-600, -170], [-500, -96], [-400, -120], [-320, -90], [-200, -140], [-120, -122],
          [-20, -170], [70, -150], [180, -100], [300, -142], [420, -210], [500, -194], [600, -120], [720, -168], [820, -150], [960, 0]], false, 5),
          ['#f9c5a0', '#efb6a4', '#b5b6c8'],
          [ravine(-800, -122, 100, 10, 12), ravine(-640, -180, 150, 20, 14), ravine(-380, -114, 90, 14, 12), ravine(-180, -134, 110, 16, 12), ravine(0, -164, 130, 20, 13),
            ravine(440, -204, 160, 18, 15), ravine(740, -162, 120, 20, 13)])
        massif(p, wooded(curve([[-960, 0], [-940, -60], [-880, -124], [-820, -190], [-770, -214], [-726, -196], [-676, -150], [-610, -132], [-540, -76], [-460, 0]], false, 6),
          5, 9), ['#ffc392', '#f0a48c', '#7d98ad'],
          [ravine(-836, -176, 130, -22, 11), ravine(-792, -206, 170, -4, 12), ravine(-650, -140, 120, 16, 11), ravine(-590, -122, 100, 18, 10)],
            [[-764, -230], [-742, -186], [-756, -150], [-720, -116], [-734, -70], [-700, 10], [-440, 10], [-440, -230]])
        massif(p, wooded(curve([[210, 0], [268, -80], [326, -122], [372, -178], [424, -204], [466, -258], [500, -284], [534, -262], [570, -214], [606, -204], [648, -232],
          [686, -214], [738, -158], [800, -140], [870, -84], [960, 0]], false, 7), 5, 4), ['#ffbf8a', '#f2a088', '#648ca2'],
          [ravine(318, -112, 100, -20, 12), ravine(392, -182, 170, -30, 15), ravine(468, -246, 220, -26, 17), ravine(612, -200, 170, 10, 16), ravine(676, -210, 190, 26, 16)],
            [[506, -300], [534, -246], [514, -204], [562, -150], [540, -96], [584, -40], [570, 10], [628, 10], [640, -60], [616, -110], [650, -170], [640, -240], [668, -240],
            [700, -190], [690, -140], [740, -90], [730, -40], [770, 10], [980, 10], [980, -310]])
      },
    },
    saddle: { w: 1100, h: 400, under: 6, sharp: 0.95, draw: hills },
    isleA: {
      w: 420, h: 110, under: 10, sharp: 0.8,
      draw: (p) => isle(p, curve([[-200, 8], [-150, -34], [-96, -52], [-40, -86], [6, -94], [50, -78], [96, -40], [150, -26], [200, 8]], false, 6), '#5f9a86', '#2f6670',
        [[8, -120], [2, -80], [30, -56], [6, -30], [24, 10]], [[-100, -36, 4, 8], [-30, -58, 4, 8], [70, -36, 4, 8], [-40, -24, 5, 9]]),
    },
    isleB: {
      w: 520, h: 130, under: 10, sharp: 0.8,
      draw: (p) => isle(p, curve([[-250, 8], [-200, -26], [-130, -40], [-80, -84], [-30, -108], [30, -100], [70, -64], [130, -58], [190, -24], [250, 8]], false, 6), '#4f8c7a',
        '#235560', [[-24, -140], [-34, -96], [-4, -66], [-30, -36], [-10, 10]], [[-150, -28, 5, 9], [-70, -56, 5, 9], [60, -44, 5, 9], [140, -28, 4, 9], [-90, -20, 6, 10]]),
    },
    cloudA: { w: 760, h: 76, under: 90, sharp: 0.65, draw: (p) => billow(p, 760, 52, 66, 5, '#fff3e6', '#ecbcb0', '#f7d2c4', '#eec2b4') },
    cloudB: { w: 760, h: 104, under: 100, sharp: 0.75, draw: (p) => billow(p, 760, 72, 95, 12, '#fff9f1', '#dfa5a4', '#f0c0b9', '#e6b0ac') },
    cloudC: { w: 760, h: 120, under: 110, sharp: 0.75, draw: (p) => billow(p, 760, 84, 126, 23, '#fffcf6', '#d298a3', '#e9b3b3', '#dea4a8') },
    couple: { w: 300, h: 176, draw: (p) => p.at(78, 0, () => couple(p)) },
    couple2: { w: 300, h: 176, draw: (p) => p.at(78, 0, () => couple(p, 'left')) },
    couple3: { w: 300, h: 176, draw: (p) => p.at(78, 0, () => couple(p, 'right')) },
    veiler: { w: 90, h: 134, draw: (p) => veiler(p, false) },
    veiler2: { w: 90, h: 134, draw: (p) => veiler(p, true) },
    shoots: { w: 116, h: 170, draw: (p) => photographer(p, false) },
    shot: { w: 116, h: 172, draw: (p) => photographer(p, true) },
    billy: { w: 136, h: 130, draw: (p) => goat(p, { fur: '#a8683a', dark: '#6e4024', beard: '#f3dcb4', horns: 1.1 }) },
    nanny: { w: 136, h: 116, draw: (p) => goat(p, { fur: '#f6ead2', dark: '#c9b494', patch: '#4a3d31', horns: 0.6 }) },
    kid: { w: 136, h: 100, draw: (p) => goat(p, { fur: '#4f4038', dark: '#332a26', patch: '#f3e7ca', horns: 0.24 }) },
    stall: { w: 330, h: 246, draw: (p) => p.at(-20, 0, () => stall(p)) },
    oils: { w: 330, h: 246, draw: (p) => p.at(-20, 0, () => oils(p)) },
    aunt: { w: 124, h: 170, draw: (p) => host(p, false, false) },
    aunt2: { w: 124, h: 170, draw: (p) => host(p, true, false) },
    uncle: { w: 124, h: 164, draw: (p) => host(p, false, true) },
    uncle2: { w: 124, h: 164, draw: (p) => host(p, true, true) },
    lorry: { w: 492, h: 200, under: 68, draw: (p) => p.at(-10, 0, () => lorry(p), 0.27) },
    pigs: { w: 250, h: 70, under: 48, draw: (p) => p.at(8, 0, () => pigs(p), 0.27) },
    driver: { w: 108, h: 104, under: 16, draw: (p) => driver(p, false) },
    driver2: { w: 108, h: 104, under: 16, draw: (p) => driver(p, true) },
    pushing: { w: 292, h: 240, under: 52, draw: (p) => p.at(36, 0, () => pushing(p), -0.25) },
    mender: { w: 214, h: 168, under: 32, draw: (p) => p.at(-16, 0, () => mender(p)) },
    shrine: { w: 104, h: 170, draw: shrine },
    cane: { w: 270, h: 112, under: 14, draw: (p) => cane(p, [[-34, 66, 22], [4, 88, 24], [30, 58, 18], [64, 78, 26], [84, 50, 16]], 3) },
    ghosts: { w: 700, h: 340, under: 4, sharp: 0.4, draw: (p) => ghosts(p) },
    // The last ones, where there is nothing else left to see.
    last: { w: 560, h: 340, under: 4, sharp: 0.4, draw: (p) => ghosts(p, LAST) },
    post: { w: 16, h: 60, draw: (p) => void p.shape('#fffaf0', rect(-5, -56, 10, 58, 1), 1.9).fill(C.red, rect(-4.6, -55.4, 9.4, 13, 1), 0).line([[-5, -42], [5, -42]], 1.4) },
  },
  plain: { wash: [[0, '#ffe3c8'], [0.5, '#f3c8bd'], [1, '#e9b3b3']], marks: 'none', ink: '#ffffff' },
  bank: { deep: 20, wash: [[0, '#8aa066'], [1, '#4c7a5c']], marks: 'grass', ink: '#3a6350', shine: '#d9c98a', paint: (f) => { if (f.at < 0) fogged(f, 0.72) } },
  near: { wash: [[0, '#8fd0cc'], [0.5, '#4fb0b2'], [1, '#2f8f99']], marks: 'none', ink: '#6fbfc0', paint: below },
  road: { tar: '#8f8378', edge: '#6d6258', line: '#fff3df' },
  lay({ put, live }) {
    // All of this waits behind the cloud, and so does the painter.
    const far: Look = { when: [BLIND - 45, 99] }
    const hill: Look = { ...far, across: 0.17 }
    put('peaks', 45, 0.03, far)
    put('saddle', 45, 0.05, hill)
    live(45, 0.0505, traffic, hill)
    live(45, 0.0506, milk, hill)
    live(45, 0.0507, swallows, hill)
    put('isleA', 45, 0.16, { ...far, dx: -4.4, up: 0.02 })
    put('isleB', 45, 0.34, { ...far, dx: 5.2, up: -0.1 })
    // Every bank of the sea is a row of the same tile. All of them drift, and all of them sink as you climb.
    const rows = ROWS.map(([cut, depth, size, shift, up], i) => {
      const tiles: (Look & { dx: number; up: number })[] = []
      const n = Math.ceil((26 * depth * 1.3 + 9) / (TILE * size))
      for (let k = -n; k <= n + 1; k++) { const look = { dx: 0, up, size, when: [BLIND - 40, 99] as const }; tiles.push(look); put(cut, 40, depth, look) }
      return (e: number, time: number): void => {
        const drift = (shift + time * (0.03 + i * 0.022)) % (TILE * size)
        tiles.forEach((t, k) => { t.dx = (k - n) * TILE * size - drift; t.up = up + inside(e) * (3.3 - i * 0.45) })
      }
    })
    // While they stand high there is nothing under them but more cloud.
    const under: Look = { rides: 1, up: 0 }
    live(0, 0.01, ({ past, time }: Live) => {
      for (const row of rows) row(past, time)
      under.up = inside(past) * 1.8 - 0.3
      train.lead = past < 24 ? -0.8 : train.lead + Math.min(0.1, Math.max(0, time - train.last)) * 0.5
      train.last = time
    }, { rides: 1 })
    live(0, 0.721, ({ g, past }: Live) => {
      if (inside(past) < 0.02) return
      const brush = g.createLinearGradient(0, 20, 0, 360)
      brush.addColorStop(0, '#f0c0b9')
      brush.addColorStop(1, '#f7d9c8')
      g.fillStyle = brush
      g.fillRect(-2600, 26, 5200, 340)
    }, under)

    // There is no verge up here: whoever stands beside the road stands on the last hand's breadth of it, and behind them begins the air.
    const edge = (depth: number, up = 0): number => up + 0.03 - (1 - depth) * 1.7
    const by = (cut: string, at: number, depth: number, look: Look = {}): void => put(cut, at, depth, { ...look, up: edge(depth, look.up) })
    // A post every few steps. In the cloud there is nothing else to hold on to.
    for (let at = -1; at < 72; at += 2.4) by('post', at, 0.905)
    const pale: Look = { rides: 0.55, alpha: 1 }
    const late: Look = { rides: 0.55, alpha: 1 }
    live(0, 0.86, ({ past }: Live) => {
      pale.alpha = 0.9 * ease((past + 0.5) / 4) * (1 - ease((past - 14) / 8))
      // They go when the gate comes, and not before.
      late.alpha = 0.72 * ease((past - 10) / 5) * (1 - ease((past - 19.5) / 5))
    }, { rides: 1 })
    for (const at of [-2, 13]) put('ghosts', at, 0.861, pale)
    put('last', 23, 0.8612, late)
    by('veiler', 11.25, 0.95, { when: [-99, 2] })
    by('veiler2', 11.25, 0.95, { when: [2, 99] })
    by('couple', 13.2, 0.94, { when: [-99, -1.1] })
    by('couple2', 13.2, 0.94, { when: [-1.1, 2.1] })
    by('couple3', 13.2, 0.94, { when: [2.1, 99] })
    by('shoots', 15.6, 0.955, { when: [-99, -2.2] })
    live(15.6, 0.956, flash, { dx: -0.46, up: edge(0.956, 1.46), when: [-2.42, -2.2] })
    by('shot', 15.6, 0.955, { when: [-2.2, 2.2] })
    by('shot', 15.6, 0.955, { flip: true, when: [2.2, 99] })
    by('shrine', 22, 0.93)
    by('pushing', 32.4, 0.92, { dx: -0.36, rides: 0.12 })
    // The goats. They all turn their heads for one of their own who has made something of himself.
    const herd = (cut: string, at: number, up = 0, size = 1, depth = 0.95): void => {
      const late = 0.3 + ((at * 7.3) % 1) * 0.8
      by(cut, at, depth, { up, size, when: [-99, late] })
      by(cut, at, depth, { up, size, flip: true, when: [late, 99] })
    }
    herd('nanny', 34.7)
    herd('kid', 35.4, 0, 0.72, 0.97)
    herd('billy', 36.5)
    herd('nanny', 36.55, 0.62, 0.8, 0.951)
    herd('kid', 36.5, 1.12, 0.62, 0.952)
    herd('billy', 40.4, 0, 0.9, 0.93)
    by('aunt', 41.6, 0.96, { turns: ['aunt2'], every: 0.34 })
    by('stall', 43.2, 0.93)
    by('uncle', 48.4, 0.96, { turns: ['uncle2'], every: 0.29 })
    by('oils', 50, 0.93)
    by('lorry', 57.2, 0.92, { dx: 0.1 })
    by('pigs', 57.2, 0.919, { dx: -0.92, up: 1.52 })
    by('driver', 57.2, 0.9185, { dx: 2.1, up: 0.86, size: 1.08, turns: ['driver2'], every: 0.3 })
    live(57.2, 0.918, steam, { dx: 2.08, up: 0.84 })
    by('mender', 63.6, 0.94)
    live(40, 1.5, promise, { foot: true, rides: 1, when: [-27, -13] })
    for (const [i, at] of [3, 23, 50, 68].entries()) put('cane', at, 2, { foot: true, size: i % 2 ? 0.8 : 1, moves: 'sway', pace: 1.6 })
  },
}
