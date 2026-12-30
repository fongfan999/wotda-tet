import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng } from '../sim/rng.ts'
import { karst, ridge } from '../art/nature.ts'
import { hooded } from '../art/hooded.ts'
import { box, cutOut, limb, many, moved } from './room.ts'
import type { Company, Figure } from './cast.ts'

/**
 * The block calendar behind every door in Vietnam. A page goes every morning, and on every page is somewhere you are not today.
 */

/** The block was cut by hand, so the picture is not quite square. */
const BLOCK: Pt[] = [
  [-149, -189], [-92, -188.1], [-20, -189.2], [62, -188.2], [149, -189], [148.2, -122], [149.2, -60], [148.6, -1], [72, -1.8], [-10, -0.8], [-82, -1.9], [-149, -1],
  [-148.1, -70], [-149.1, -132],
]
const ALL = box(-152, -192, 304, 194)

/** The swirl on the flank of every fat animal from Đông Hồ. One half is solid, or it looks like a road sign. */
function whorl(p: Print, x: number, y: number, r: number, colour: string, coat: string): void {
  const s = curve([[x, y - r], [x + r * 0.56, y - r * 0.5], [x, y], [x - r * 0.56, y + r * 0.5], [x, y + r]])
  p.fill(colour, [...s, ...Array.from({ length: 13 }, (_, i): Pt => [x + Math.sin((i / 12) * Math.PI) * r, y + Math.cos((i / 12) * Math.PI) * r])], 0)
  p.line(oval(x, y, r), r * 0.17, colour, true).dot(x, y - r * 0.5, r * 0.15, colour).dot(x, y + r * 0.5, r * 0.15, coat)
}
const page = (draw: (p: Print) => void): Figure => ({ w: 300, h: 190, under: 0, draw: (p) => void p.inside(BLOCK, () => draw(p)) })

/** A branch with its blossoms, buds, and the leaves that are only just coming. */
type Flower = readonly [x: number, y: number, r: number]
function twig(p: Print, path: Path, width: number, flowers: readonly Flower[], buds: readonly Pt[], petal: string): void {
  p.line(path, width, C.black)
  for (const [x, y] of buds) p.shape('#f0796a', oval(x, y, 2.9, 3.4), 1.3)
  for (const [x, y, r] of flowers) p.blossom(x, y, r, petal, x * 0.7 + y)
}

// 26: Mù Cang Chải in May, when every field is a mirror ----------------------------------------------

/** The edge of a field: it goes round the hill and gives way wherever the hill does. */
const bund = (x: number, y: number, rx: number, ry: number, k: number): Pt[] => Array.from({ length: 54 }, (_, i): Pt => {
  const t = (i / 54) * Math.PI * 2
  const r = 1 + 0.06 * Math.sin(2 * t + k * 0.34) + 0.055 * Math.sin(3 * t + 1 - k * 0.27) + 0.03 * Math.sin(5 * t + k * 0.8) + 0.012 * Math.sin(9 * t + k)
  return [x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r]
})

type Ring = readonly [x: number, y: number, rx: number, ry: number]
/** Fields up a hill, from the lowest to the highest: a dark bank, and the sky lying in the water behind it. Gold where the sun is, blue where it is not. */
function fields(p: Print, from: Ring, to: Ring, n: number, seed: number, bank: number, sky: (t: number) => readonly [string, string, string, string]): void {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const [x, y, rx, ry] = from.map((v, k) => v + (to[k]! - v) * t + (k === 1 && i % 3 === 1 ? 1.2 : 0)) as [number, number, number, number]
    const edge = bund(x, y, rx, ry, seed + i)
    p.fill(i % 2 ? '#1f4a43' : '#2c6048', [...edge.map(([u, v]): Pt => [x + (u - x) * 1.012, v + bank * (0.75 + 0.45 * Math.sin(u * 0.05 + i))])], 0)
    const [a, b, c, d] = sky(t)
    p.wash([[0, a], [0.38, b], [0.68, c], [0.98, d]], edge, [x - rx, 0], [x + rx, 0], 0.16)
  }
}

/** The first one up, and the one who does the work. */
function ploughing(p: Print): void {
  const dark = '#26213a'
  p.fill(dark, curve([[-17, -11], [-8, -15], [6, -14], [13, -17], [20, -14], [21, -9], [14, -8], [11, -4], [-14, -4], [-18, -7]], true), 0)
  p.fill(dark, many([box(-14, -6, 3, 8), box(-8, -6, 3, 7), box(6, -6, 3, 8), box(10.6, -6, 2.6, 7)]), 0)
  p.line(curve([[13, -16], [10, -20], [14, -23]]), 1.7, '#fff0cf').line(curve([[16, -16], [20, -20], [18, -24]]), 1.7, '#fff0cf').line([[-17, -9], [-30, -4], [-26, 2]], 1.5, dark)
  p.at(-34, 2, () => {
    p.fill('#2c3f86', [[-4, 0], [-3.4, -12], [0, -15], [3.6, -12], [5, 0]], 0).fill('#d9482b', box(-4.4, -3.6, 9.4, 2.6), 0).line([[2, -11], [8, -7]], 2, '#2c3f86')
    p.dot(0.6, -17, 2.9, C.skin).shape('#e2512f', curve([[-7.4, -18.4], [0.6, -24.4], [8.6, -18.4], [0.6, -20]], true, 3), 0.8)
  })
}

const page26 = page((p) => {
  p.wash([[0, '#f0906c'], [0.55, '#ffc684'], [1, '#fff2c0']], box(-152, -192, 304, 96))
  p.glow(-70, -124, 62, '#fffbe0', 1).dot(-70, -124, 9, '#fffdf0')
  p.at(-20, -104, () => p.fill('#8fa9cf', ridge(340, 54, 5, 4, 0.8), 0))
  p.at(40, -96, () => p.fill('#4a6ea8', ridge(360, 46, 11, 4, 0.8), 0))
  for (const [x, y, w] of [[-90, -103, 150], [40, -99, 220], [-120, -95, 120]] as const) p.lens(x, y, w, 3.6, '#ffe9c4', 0.75)
  p.fill('#1f4a43', curve([[-160, -84], [-100, -96], [-40, -86], [0, -92], [50, -98], [110, -104], [160, -98], [160, 10], [-160, 10]], true), 0)
  const gold = ['#fff3b4', '#ffdc78', '#ffc070', '#ff9f77'] as const
  fields(p, [-128, -48, 92, 26], [-150, -92, 34, 6], 9, 20, 2.2, () => gold)
  fields(p, [168, -40, 92, 40], [186, -108, 26, 7], 9, 31, 2.4, () => ['#ffd98a', '#ffb277', '#ff9f8c', '#d99bd0'])
  // Everybody in Mù Cang Chải will tell you that this one is a plate of sticky rice.
  fields(p, [48, -30, 122, 33], [54, -124, 13, 3.4], 14, 3, 2.7, (t) => [
    blend('#ffe2a0', '#fff6c4', t), blend('#ffc27a', '#ffdc78', t), blend('#ffaea0', '#ffc070', t), blend('#8fb6f2', '#ffa070', t),
  ])
  p.at(54, -126, () => p.fill('#3a2c3e', many([box(-6, -5, 1.4, 6), box(5, -5, 1.4, 6), box(-7, -10, 14, 6)]), 0).fill('#a5442a', [[-10, -9], [-5, -17], [5, -17], [10, -9]], 0))
  fields(p, [-140, 24, 250, 40], [-178, -26, 100, 16], 4, 44, 4.4, (t) => [
    blend('#9cc6f4', '#ffe3a6', t), blend('#ffd9b0', '#ffcf86', t), blend('#cfc4f0', '#ffb8a0', t), blend('#7fa8ee', '#8fc0ea', t),
  ])
  p.at(-58, -13, () => {
    p.faint(0.42, () => p.at(0, 3, () => ploughing(p), 0, 1, -0.8))
    ploughing(p)
    p.lines([[[-40, 4], [-22, 4]], [[-16, 3.4], [-4, 3.4]], [[4, 3.4], [18, 3.4]]], 1, '#fff6d8')
  }, 0, 1.15)
  // Seedlings, thrown where they will be wanted.
  for (const [x, y] of [
    [-132, -14], [-118, -8], [-4, -9], [12, -13], [26, -6], [-20, -4], [-104, -20],
  ] as const) p.lines([[[x, y], [x - 2.4, y - 6]], [[x, y], [x, y - 7]], [[x, y], [x + 2.6, y - 6]]], 1.5, '#4f9a3f')
})

// 27: Hạ Long before anybody has had coffee ----------------------------------------------------------

/** A sail with battens, like half a fan. */
function sail(p: Print, x: number, y: number, w: number, h: number, colour: string, ink: string, width: number): void {
  const edge = curve([
    [x - w * 0.4, y], [x - w * 0.52, y - h * 0.32], [x - w * 0.42, y - h * 0.7], [x - w * 0.06, y - h], [x + w * 0.3, y - h * 0.84], [x + w * 0.52, y - h * 0.44],
    [x + w * 0.46, y - h * 0.04],
  ], false, 5)
  p.fill(colour, edge, 0.5)
  p.inside(edge, () => p.fill(blend(colour, '#6a1f33', 0.42), moved(edge, w * 0.64, h * 0.1), 0).fill(blend(colour, '#ffb070', 0.5), moved(edge, -w * 0.86, 0), 0))
  for (let i = 1; i < 6; i++) {
    const [v, r] = [y - h * i * 0.16, i > 3 ? (i - 3) * 0.12 : 0]
    p.line([[x - w * (0.48 - r * 0.7), v + h * 0.05], [x + w * (0.5 - r), v - h * 0.02]], width * 0.6, ink)
  }
  p.line(edge, width, ink, true)
}

function junk(p: Print, ink: string, width: number, sails: string, near = false): void {
  p.lines([[[-24, -8], [-26, -64]], [[4, -8], [4, -88]], [[32, -10], [35, -52]]], width * 1.2, ink)
  sail(p, -24, -17, 30, 42, sails, ink, width)
  sail(p, 5, -16, 40, 68, sails, ink, width)
  sail(p, 36, -17, 21, 30, sails, ink, width)
  if (near) {
    // Somebody has washing to dry, and somebody has the kettle on.
    p.line(curve([[43, -13], [50, -24], [57, -31]]), 1, ink)
    p.shape('#f2d692', [[-54, -20], [-37, -20], [-34, -12], [-52, -12]], width * 0.8)
    p.line(curve([[-46, -20], [-49, -28], [-45, -34], [-49, -42]]), 1.6, '#fff3df')
    p.shape(C.blue, [[18, -13], [19, -20], [24, -20], [25, -13]], width * 0.6).dot(21.5, -22, 2.5, C.skin)
      .shape(C.yellow, curve([[16.4, -22.6], [21.5, -27.4], [26.8, -22.6], [21.5, -24]], true, 3), 0.8)
  }
  const hull = curve([[-55, -14], [-48, -2], [-36, 3], [28, 3], [46, -5], [60, -20], [42, -12], [0, -9], [-34, -11]], true, 4)
  p.shape('#7b3f2a', hull, width, ink)
  if (near) p.line(curve([[-50, -7], [-34, -4], [0, -3], [30, -5], [50, -12]]), 1.4, C.yellow)
}

/** The two rocks that every boatman calls the cock and the hen. */
function pair(p: Print): void {
  p.lens(0, 1, 74, 4, '#1b555e', 0.8)
  for (const [shape, by] of [
    [[[-28, 0], [-31, -8], [-27, -14], [-33, -26], [-30, -38], [-20, -46], [-12, -45], [-5, -38], [2, -34], [-6, -31], [-9, -24], [-5, -14], [-9, -7], [-8, 0]], 9],
    [[[9, 0], [8, -7], [13, -12], [8, -20], [10, -27], [3, -30], [10, -35], [18, -36], [25, -30], [28, -18], [25, -11], [29, -6], [28, 0]], 8],
  ] as const) {
    const edge = curve(shape, true, 4)
    p.fill('#2f7d6f', edge)
    p.inside(edge, () => p.fill('#7cc3a4', moved(edge, -by * 1.6, 1), 0).fill('#1d5a5c', moved(edge, by * 1.7, 3), 0))
    p.line(edge, 2.1, C.black, true)
  }
  p.lines([curve([[-25, -30], [-20, -34], [-14, -33]]), curve([[-24, -18], [-19, -21], [-14, -18]]), curve([[13, -24], [17, -27], [22, -24]])], 1.3)
  for (const [x, y] of [[-22, -45], [-15, -45], [14, -35], [20, -34]] as const) p.lines([
    [[x, y], [x - 3.4, y - 6]], [[x, y], [x, y - 8]], [[x, y], [x + 3.4, y - 6]],
  ], 1.9, '#1d5a3c')
}

const page27 = page((p) => {
  p.wash([[0, '#5fb3b0'], [0.5, '#f9d5ae'], [1, '#ffae88']], box(-152, -192, 304, 122))
  p.glow(-48, -100, 88, '#fff0cc', 0.9).fill('#ff7350', oval(-48, -100, 16), 0)
  const isle = (x: number, w: number, h: number, seed: number, dark: string, light: string, y = -68): void => void p.at(x, y, () => {
    const edge = karst(w, h, seed)
    p.fill(dark, edge, 0)
    p.inside(edge, () => {
      p.fill(light, edge.map(([u, v]): Pt => [u - w * 0.4 + Math.sin(v * 0.22) * 3, v + h * 0.1]), 0)
      p.fill(dark, edge.map(([u, v]): Pt => [u - w * 0.72 + Math.sin(v * 0.3) * 2, v + h * 0.34]), 0)
    })
  })
  for (const [x, w, h, s] of [
    [-128, 60, 40, 3], [-86, 44, 26, 4], [-4, 40, 30, 7], [30, 50, 24, 9], [70, 46, 44, 12], [112, 70, 34, 15],
  ] as const) isle(x, w, h, s, '#a9d0c4', '#c3ddc9', -70)
  p.lens(-20, -73, 280, 5, '#ffe9cf', 0.8)
  isle(-122, 98, 106, 21, '#38898c', '#68b5a5')
  isle(86, 40, 44, 33, '#5aa7a3', '#86c7b2')
  isle(124, 94, 92, 27, '#38898c', '#68b5a5')
  // The sea has the same colours, the other way up.
  p.wash([[0, '#ffc79c'], [0.3, '#a5d2bf'], [1, '#17646f']], box(-152, -69, 304, 72))
  for (const [x, w, s] of [[-122, 86, 0.55], [124, 80, 0.55], [86, 34, 0.4]] as const) {
    for (let i = 0; i < 6; i++) p.lens(x + (i % 2 ? 5 : -4), -65 + i * 5, w * (1 - i * 0.12), 1.7, '#2a7a80', s)
  }
  for (let i = 0; i < 6; i++) p.lens(-48 + (i % 2 ? 4 : -3), -62 + i * 6, 36 - i * 4, 1.6, '#ff7f58', 0.9)
  p.at(-18, -63, () => junk(p, '#6a4a60', 2.6, '#e06a50'), 0, 0.17)
  p.at(104, -58, () => junk(p, '#4c4058', 2.4, '#e06a50'), 0, -0.24, 0.24)
  for (let i = 0; i < 8; i++) p.lens(30 + (i % 2 ? 7 : -6), -20 + i * 3.4, 92 - i * 6, 1.6, i % 3 ? '#d9482b' : '#7b3f2a', 0.85)
  p.at(26, -26, () => junk(p, C.black, 2.2, '#e2512f', true), 0, 1.24)
  p.at(-104, -16, () => pair(p))
  for (const [x, y, w] of [[-56, -40, 50], [-50, -10, 60], [122, -20, 50], [118, -34, 40], [-128, -42, 34]] as const) p.lens(x, y, w, 1.3, '#eaf6da', 0.6)
  for (const [x, y, s] of [[-10, -152, 1], [6, -163, 0.8], [-30, -161, 0.7]] as const) p.line(curve([
    [x - 7 * s, y - 3 * s], [x - 3 * s, y - 4 * s], [x, y], [x + 3 * s, y - 4 * s], [x + 7 * s, y - 2.6 * s],
  ]), 1.6, '#2f5a66')
})

// 28: a market that floats ---------------------------------------------------------------------------

/** A sampan from above, `l` long, with whatever it sells in a heap. */
function sampan(p: Print, l: number, colour: string, load: string, seed: number, who = true): void {
  const w = l * 0.17
  const hull = curve([[-l / 2, -3], [-l * 0.26, -w * 0.72], [l * 0.2, -w * 0.72], [l / 2, -3], [l * 0.24, w * 0.8], [-l * 0.24, w * 0.8]], true, 5)
  p.lens(0, w * 0.9, l * 1.04, 6, '#9a5f24', 0.5)
  p.shape(colour, hull, 1.9)
  p.fill('#6d4026', curve([[-l * 0.36, -2], [-l * 0.2, -w * 0.42], [l * 0.18, -w * 0.42], [l * 0.36, -2], [l * 0.2, w * 0.4], [-l * 0.2, w * 0.4]], true, 5), 0)
  for (let i = 0; i < 13; i++) {
    const [x, y] = [-l * 0.2 + ((i * 7 + seed) % 9) * l * 0.045, w * 0.3 - Math.floor(i / 4) * w * 0.36]
    p.shape(i % 4 === 3 ? blend(load, C.white, 0.3) : load, oval(x, y, l * 0.044), 1.1)
  }
  if (who) p.at(l * 0.29, -1, () => {
    p.shape(seed % 2 ? '#7a4aa0' : '#2f6483', curve([[-6, 2], [-6, -9], [0, -13], [6, -9], [7, 2]], true, 4), 1.4)
    p.shape('#f2d692', curve([[-11, -11], [0, -21], [11, -11], [0, -8]], true, 3), 1.5)
  })
}
/** A leaf of the water coconut, straight out of the river. */
function frond(p: Print, x: number, y: number, tip: Pt, bend: number, colour: string, ink?: string): void {
  const spine = curve([[x, y], [(x + tip[0]) / 2 + bend, (y + tip[1]) / 2], tip], false, 12)
  const out: Pt[] = []
  const back: Pt[] = []
  spine.forEach(([u, v], i) => {
    const t = i / (spine.length - 1)
    const long = 17 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) + 2
    const [a, b] = [spine[Math.max(0, i - 1)]!, spine[Math.min(spine.length - 1, i + 1)]!]
    const way = Math.atan2(b[1] - a[1], b[0] - a[0])
    const d = i % 2 ? long : long * 0.34
    out.push([u + Math.cos(way - 0.8) * d, v + Math.sin(way - 0.8) * d])
    back.unshift([u + Math.cos(way + 0.8) * d, v + Math.sin(way + 0.8) * d])
  })
  p.fill(colour, [...out, ...back], 0)
  if (ink) p.line([...out, ...back], 1.5, ink, true)
  p.line(spine, ink ? 2 : 1.3, ink ?? blend(colour, '#12382c', 0.5))
}

const page28 = page((p) => {
  p.wash([[0, '#ffe08a'], [0.4, '#f0bd4c'], [1, '#c9822c']], ALL)
  for (let i = 0; i < 26; i++) p.lens(-140 + ((i * 67) % 280), -176 + ((i * 41) % 170), 26 + ((i * 13) % 30), 1.3, i % 3 ? '#fff0b8' : '#b87428', 0.6)
  for (const [x, y, tx, ty, b] of [
    [-150, -120, -84, -186, -10], [-150, -100, -92, -140, -14], [150, -124, 92, -188, 12], [152, -104, 104, -146, 12],
  ] as const) frond(p, x, y, [tx, ty], b, '#3f8f4f')
  p.at(-28, -150, () => sampan(p, 74, '#3f7f8a', '#f08a2c', 2), 0.12)
  p.at(62, -132, () => sampan(p, 82, '#a5442a', '#5fa04a', 5), -0.16)
  // She goes everywhere, and never without the scooter.
  p.at(-66, -108, () => {
    p.at(-6, -2, () => hooded(p), 0, 0.2)
    p.shape('#4f8f5b', curve([[-44, -8], [-24, -5], [14, -5], [38, -11], [26, 6], [-28, 6]], true, 5), 1.9).line(curve([[-40, -6], [-10, -1], [32, -7]]), 1.3)
  })
  p.at(96, -84, () => sampan(p, 92, '#2f8f86', '#e2608a', 7), 0.1)
  // What hangs from the pole is what is for sale.
  p.line([[34, -128], [30, -178]], 1.8).shape('#f08a2c', oval(31, -172, 5.4, 5), 1.3).shape('#f2c93a', oval(31.6, -162, 3.8, 5), 1.2)
  // Our own bow. It looks where it is going.
  const bow = curve([[-66, 14], [-50, -30], [-24, -72], [0, -104], [24, -72], [50, -30], [66, 14]], false, 6)
  for (const s of [-1, 1] as const) {
    p.fill('#b8742a', curve([[0, -100], [s * 42, -56], [s * 80, 2], [s * 40, 4]], true, 5), 0)
    p.line(curve([[s * 8, -110], [s * 45, -64], [s * 82, -6]]), 2.6, '#fff3c4').line(curve([[s * 40, -84], [s * 66, -56], [s * 90, -26]]), 1.7, '#fff3c4')
  }
  p.shape('#d43f27', bow, 2.8)
  p.fill('#7e4a2a', curve([[-34, 14], [-26, -20], [0, -58], [26, -20], [34, 14]], false, 6), 0).line(curve([[-34, 14], [-26, -20], [0, -58], [26, -20], [34, 14]], false, 6), 2)
  p.lines([[[-27, -16], [27, -16]], [[-17, -34], [17, -34]]], 1.6).line([[0, -104], [0, -60]], 2)
  for (const s of [-1, 1] as const) p.at(s * 27, -44, () => {
    p.shape(C.white, curve([[-11, 6], [-7, -6], [5, -10], [11, -4], [8, 7], [-3, 11]], true), 2.2).dot(1.5, -0.5, 5).dot(3, -2.4, 1.5, C.white)
  }, 0.14, s, 1)
  p.shape('#f2d692', curve([[-20, -6], [0, -26], [21, -6], [1, 0]], true, 4), 2).lines([[[-9, -4], [0, -25]], [[9, -4], [0, -25]]], 1.1)
  frond(p, -156, -6, [-84, -78], -14, '#2f7a4e', C.black)
  frond(p, -150, 12, [-70, -20], -4, '#5fa84f', C.black)
  frond(p, 156, 0, [94, -62], 14, '#2f7a4e', C.black)
  frond(p, 150, 14, [78, -12], 6, '#5fa84f', C.black)
})

// 29: Mã Pì Lèng, where the road is a thread and the river is somewhere below ----------------------------

/** Rock like a cat's ears, row behind row: that is what they call it up there. */
const ears = (w: number, h: number, seed: number, n: number): Pt[] => {
  const r = rng(seed)
  const out: Pt[] = [[-w / 2, 40]]
  for (let i = 0; i <= n; i++) {
    const [x, y] = [(i / n - 0.5) * w, h * (0.45 + r() * 0.55)]
    out.push([x - (w / n) * 0.42, -y * 0.42], [x - (w / n) * 0.12, -y * 0.94], [x, -y], [x + (w / n) * (0.1 + r() * 0.1), -y * 0.8], [x + (w / n) * 0.34, -y * (0.42 + r() * 0.12)])
  }
  return [...out, [w / 2, 40]]
}

/** One wall of the gorge: brushed, then cut into faces that have the light and faces that have none. */
function crag(p: Print, colour: string, light: string, dark: string, edge: Path, faces: readonly Path[], folds: readonly Path[]): void {
  p.block(colour, edge, 0.4)
  p.inside(edge, () => {
    p.fill(light, many(faces), 0).fill(dark, many(folds), 0)
    // Cuts that run down with the rain.
    for (const [shapes, c] of [[faces, colour], [folds, light]] as const) for (const f of shapes) {
      const [a, b, d] = [f[0]!, f[1]!, f.at(-1)!]
      for (const t of [0.35, 0.7]) p.line([
        [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 5],
        [a[0] + (b[0] - a[0]) * t + (d[0] - a[0]) * 0.3, a[1] + (b[1] - a[1]) * t + 5 + (d[1] - a[1]) * (0.25 + t * 0.3)],
      ], 1.2, c)
    }
  })
}

const page29 = page((p) => {
  p.wash([[0, '#7f9fcb'], [0.6, '#f6d6c6'], [1, '#fff0d6']], box(-152, -192, 304, 124))
  p.at(0, -96, () => p.fill('#cbbcd8', ears(330, 58, 8, 9), 0))
  p.at(14, -84, () => p.fill('#ab9fcc', ears(350, 56, 21, 8), 0))
  p.lens(-10, -92, 240, 9, '#fff0dc', 0.75)
  p.fill('#8576b8', box(-160, -72, 320, 90), 0)
  crag(p, '#8f80bd', '#ad9ed1', '#7667a3', [[-160, -128], [-120, -136], [-98, -120], [-80, -124], [-54, -96], [-32, -90], [-10, -70], [-14, -58], [-40, -40], [-160, -30]],
    [
      [[-120, -136], [-98, -120], [-104, -84], [-124, -96]], [[-80, -124], [-54, -96], [-52, -70], [-80, -84]], [[-32, -90], [-10, -70], [-22, -58], [-38, -68]],
    ], [[[-142, -131], [-120, -136], [-126, -96], [-152, -80]], [[-98, -120], [-80, -124], [-80, -84], [-94, -72]]])
  crag(p, '#9c8cc7', '#b9a9d8', '#7f6fac', [[4, -72], [24, -96], [42, -94], [60, -120], [84, -116], [104, -140], [160, -148], [160, -20], [20, -40]],
    [[[60, -120], [84, -116], [74, -80], [52, -82]], [[24, -96], [42, -94], [38, -66], [16, -68]]], [
      [[84, -116], [104, -140], [112, -90], [86, -76]], [[42, -94], [60, -120], [52, -82], [44, -66]],
    ])
  // The river. Nobody believes the colour until they have seen it.
  const river = curve([
    [-64, 14], [-46, -12], [-6, -22], [14, -32], [6, -42], [-10, -50], [-8, -60], [0, -68], [4, -68], [0, -60], [4, -51], [24, -43], [34, -33], [22, -20], [-10, -8], [-24, 14],
  ], true, 6)
  p.fill('#169a7d', moved(river, 2.4, 2), 0).fill('#2cc79c', river, 0)
  p.line(curve([[-42, 10], [-26, -12], [6, -23], [22, -33], [8, -46], [-4, -54], [0, -65]]), 3.4, '#8ff5cd')
  crag(p, '#5d4d94', '#7767ae', '#44367c', [
    [-160, -110], [-134, -114], [-116, -94], [-98, -96], [-84, -74], [-62, -68], [-44, -46], [-30, -40], [-34, -24], [-58, -8], [-66, 14], [-160, 14],
  ],
    [
      [[-134, -114], [-116, -94], [-112, -58], [-138, -76]], [[-98, -96], [-84, -74], [-78, -42], [-104, -58]], [[-62, -68], [-44, -46], [-46, -26], [-68, -40]],
    ], [[[-116, -94], [-98, -96], [-104, -58], [-96, -20], [-116, -50]], [[-84, -74], [-62, -68], [-68, -40], [-64, -8], [-82, -34]]])
  // The wall with the road in it. People cut that by hand, hanging on ropes.
  crag(p, '#6f5ca2', '#9585c0', '#4b3c84', [
    [160, -190], [134, -178], [120, -150], [102, -142], [90, -110], [70, -100], [58, -74], [42, -64], [32, -46], [48, -34], [40, -14], [10, 14], [160, 14],
  ],
    [[[134, -178], [120, -150], [124, -96], [146, -112]], [[102, -142], [90, -110], [94, -72], [112, -86]], [[70, -100], [58, -74], [60, -50], [78, -62]]],
    [
      [[120, -150], [102, -142], [112, -86], [118, -64], [124, -96]], [[90, -110], [70, -100], [78, -62], [84, -52], [94, -72]], [[58, -74], [42, -64], [44, -50], [60, -50]],
      [[160, -26], [118, -22], [88, -30], [48, -34], [40, -14], [10, 14], [160, 14]],
    ])
  const road = curve([[160, -58], [140, -54], [124, -46], [108, -48], [92, -42], [76, -45], [60, -41], [48, -43], [36, -46]], false, 8)
  p.fill('#33265f', [...road.map(([x, y]): Pt => [x, y - 5.4 - 1.6 * Math.sin(x * 0.21)]), ...[...road].reverse()], 0)
  p.line(road, 4, '#ffe3a4')
  for (let i = 2; i < road.length - 8; i += 3) p.dot(road[i]![0], road[i]![1] + 3.6, 0.85, C.white)
  p.line(curve([[36, -46], [44, -53], [34, -58], [22, -62]]), 1.6, '#e9d0c0')
  // You would be about here.
  p.at(98, -45, () => p.glow(-7, -2.4, 7, '#fff6c0', 1).fill(C.red, box(-3, -3, 5.6, 2.6), 0).dot(-0.4, -4.8, 1.8, C.yellow).dot(-2.4, -0.2, 1.2).dot(2.2, -0.2, 1.2))
  // At our feet: the same rock, and something that grows out of it anyway.
  const near = curve([[-156, -40], [-144, -54], [-136, -36], [-124, -42], [-116, -20], [-102, -24], [-92, -6], [-76, 0], [-74, 12], [-156, 12]], false, 3)
  p.fill('#2a2256', near)
  p.inside(near, () => p.fill('#473a82', many([
    [[-144, -54], [-136, -36], [-140, -8], [-152, -26]], [[-124, -42], [-116, -20], [-118, 4], [-132, -14]], [[-102, -24], [-92, -6], [-96, 10], [-108, -2]],
  ]), 0))
  p.line(near, 2.4)
  twig(p, curve([[-130, -30], [-122, -56], [-126, -76], [-112, -98], [-92, -108]]), 4, [], [], C.pink)
  twig(p, curve([[-123, -62], [-106, -72], [-94, -84]]), 2.6, [[-94, -86, 8.6], [-108, -72, 7]], [[-100, -80]], '#ffaab2')
  twig(p, curve([[-125, -76], [-138, -92], [-136, -106]]), 2.4, [[-136, -106, 8], [-124, -84, 8], [-112, -100, 9], [-90, -109, 8.4]], [[-133, -94], [-102, -104]], '#ffaab2')
})

// 01: the first morning --------------------------------------------------------------------------------

/** Three weeks old, and already on two legs because of something to eat. */
function kid(p: Print): void {
  const coat = '#fffaf0'
  const leg = (path: readonly (readonly [number, number, number])[], hoof: Path, back = false): void => {
    p.shape(back ? '#d9cdb8' : coat, limb(path), 2.2).shape(C.dark, hoof, 1.6)
  }
  leg([[-34, -40, 11], [-24, -26, 6], [-29, -9, 4]], [[-34, -7], [-24, -7], [-23, 0], [-35, 0]], true)
  leg([[0, -86, 7], [24, -92, 5], [31, -76, 3.8]], [[27, -76], [35, -78], [38, -71], [30, -68]], true)
  p.shape(coat, curve([[-61, -52], [-74, -62], [-73, -72], [-64, -68], [-56, -58]], true, 5), 2)
  p.shape(coat, curve([
    [-62, -34], [-64, -50], [-54, -64], [-36, -74], [-20, -90], [-14, -108], [0, -122], [16, -116], [15, -100], [12, -82], [2, -62], [-14, -46], [-30, -32], [-48, -26],
  ], true), 2.7)
  leg([[-50, -42, 14], [-41, -26, 7], [-48, -9, 4.4]], [[-54, -7], [-43, -7], [-42, 0], [-55, 0]])
  leg([[-6, -78, 8.4], [18, -76, 5.6], [22, -59, 4]], [[17.6, -59], [26, -60], [28, -53], [19, -51]])
  whorl(p, -21, -62, 11, C.brick, coat)
  p.at(8, -122, () => {
    p.shape(coat, curve([[-16, 8], [-20, -8], [-12, -22], [4, -26], [18, -21], [31, -12], [34, -3], [27, 4], [12, 6], [0, 12]], true), 2.5)
    p.shape(C.ochre, curve([[-8, -21], [-11, -31], [-6, -34], [-1, -24]], true, 4), 1.8).shape(C.ochre, curve([[2, -25], [2, -35], [7, -36], [9, -25]], true, 4), 1.8)
    p.shape(coat, curve([[-10, -15], [-24, -23], [-38, -16], [-34, -6], [-22, -3], [-12, -6]], true), 2.2)
      .fill(C.pink, curve([[-14, -13], [-24, -18], [-33, -13], [-29, -7], [-16, -8]], true), 0)
    p.dot(13, -11, 3).dot(14, -12, 1, C.white).line(curve([[8, -18], [13, -20], [18, -17.6]]), 1.6).fill(C.pink, oval(6, -2, 4.4, 3.2), 0).dot(30.6, -6, 1.4)
      .line(curve([[20, 0], [25, 1], [29, -1]]), 1.5)
  }, -0.42)
  p.line(curve([[-14, -100], [-2, -96], [14, -101]]), 5.4, C.red).shape(C.yellow, oval(3, -90, 5), 1.7).line([[3, -89], [3, -86]], 1.4)
}

const page01 = page((p) => {
  p.fill('#d63d26', ALL, 0)
  p.fill('#f6b93b', oval(-26, -92, 78), 0).fill('#fbd05c', oval(-26, -92, 62), 0)
  p.shape('#3f8a56', curve([[-160, -14], [-110, -22], [-40, -14], [40, -20], [110, -13], [160, -20], [160, 10], [-160, 10]], true), 2.4)
  for (let i = 0; i < 17; i++) p.line([[-140 + i * 17.6, -5 - ((i * 7) % 6)], [-137 + i * 17.6, -11 - ((i * 7) % 6)]], 1.7, '#1f5a3c')
  p.at(-20, -10, () => kid(p), 0, 1.06)
  const blush = '#ffd9cf'
  twig(p, curve([[160, -112], [122, -134], [88, -140], [58, -154], [30, -150]]), 6.4, [], [], blush)
  twig(p, curve([[122, -134], [104, -108], [82, -98], [70, -78]]), 3.8, [], [], blush)
  twig(p, curve([[92, -141], [76, -166], [84, -186]]), 3.6, [], [], blush)
  twig(p, curve([[128, -131], [136, -160], [124, -180]]), 3.4, [
    [124, -178, 11], [138, -156, 11], [84, -178, 11], [74, -162, 9], [56, -153, 11], [92, -140, 12], [114, -118, 12], [86, -99, 11], [70, -77, 11], [142, -120, 11],
    [31, -149, 10],
  ],
    [[43, -154], [103, -106], [76, -88], [132, -170], [106, -139], [152, -116]], blush)
  for (const [x, y, t] of [
    [-120, -150, 0.4], [-104, -60, 1.2], [70, -50, 0.2], [112, -64, 2], [-128, -100, 2.6], [40, -36, 1],
  ] as const) p.at(x, y, () => p.shape(blush, oval(0, 0, 5, 3.2), 1.2), t)
})

// What it hangs on ------------------------------------------------------------------------------------

/** Red cardboard with the gold already coming off a little. The pages go on the plain middle, 300 wide, from y = -388 down to y = -12. */
const backing: Figure = {
  w: 340, h: 470, under: 0,
  draw(p) {
    const gold = '#f3c14c'
    const card = rect(-167, -447, 334, 445, 7)
    // Bent out of whatever wire there was, over a nail that has held eleven other years.
    const wire = curve([[-34, -440], [-20, -451], [-6, -459], [-6, -466], [0, -468.6], [6, -466], [6, -459], [20, -451], [34, -440]], false, 5)
    p.line(wire, 4.4).line(wire, 1.8, '#d8cfba').dot(0, -463, 3.2).dot(-0.8, -464, 1, '#d8cfba')
    p.fill('#cf3a25', card).block('#00000000', card, 0.4)
    p.line(card, 2.8, C.black, true).line(rect(-163, -443, 326, 437, 5), 1.8, gold, true)
    // Gold blossoms up both sides, thick at the corners.
    const spray = (x: number, y: number, r: number, turn: number): void => {
      p.fill(gold, many([0, 1, 2, 3, 4].map((k) => oval(x + Math.cos(turn + k * 1.2566) * r * 0.62, y + Math.sin(turn + k * 1.2566) * r * 0.62, r * 0.46))), 0)
        .dot(x, y, r * 0.26, '#a5341f')
    }
    for (const s of [-1, 1] as const) {
      const vine = curve(Array.from({ length: 14 }, (_, i): Pt => [s * (156.6 + (i % 2 ? 1.8 : -1.8)), -14 - i * 29]), false, 5)
      p.line(vine, 1.4, gold)
      for (let i = 0; i < 13; i++) {
        const y = -32 - i * 29
        spray(s * 156.4, y, i % 3 === 0 ? 5.6 : 4.4, i)
        p.fill(gold, many([
          curve([[s * 156, y - 12], [s * 151.4, y - 18], [s * 152, y - 10]], true, 3), curve([[s * 157, y - 15], [s * 161.4, y - 21], [s * 161, y - 12]], true, 3),
        ]), 0)
      }
      for (const [x, y, r] of [[142, -424, 11], [126, -432, 7], [151, -406, 7.4], [150, -437, 5], [112, -436, 4.4]] as const) spray(s * x, y, r, x)
    }
    p.text('CHÚC MỪNG NĂM MỚI', 1.4, -412.2, 26, '#7f1f10', 'Phudu Variable', 800).text('CHÚC MỪNG NĂM MỚI', 0, -414, 26, gold, 'Phudu Variable', 800)
    // The staples, and what is left of the mornings before this one.
    p.fill('#b5301d', box(-150, -392, 300, 380), 0)
    p.fill('#d9c9a2', [[-149, -386], ...Array.from({ length: 48 }, (_, i): Pt => [-149 + i * 6.34, -378.6 + ((i * 29) % 13) * 0.44]), [149, -386]], 0)
    p.fill(C.paper, [[-149, -386], ...Array.from({ length: 61 }, (_, i): Pt => [-149 + i * 4.97, -382 + ((i * 37) % 11) * 0.4 + (i % 9 === 4 ? 2.4 : 0)]), [149, -386]], 0)
    p.shape('#e0ad3e', rect(-151, -396, 302, 11, 2), 1.9)
    for (const x of [-96, 0, 96]) p.shape(C.grey, rect(x - 9, -392.4, 18, 4, 1.6), 1.3)
  },
}

/** Where the page before this one was torn off. */
const torn: Figure = {
  w: 300, h: 16, under: 0,
  draw(p) {
    const r = rng(8)
    const rag = (lo: number, hi: number): Pt[] => {
      const out: Pt[] = []
      for (let x = -150; x < 150; x += 1.6 + r() * 5) out.push([x, -lo - (hi - lo) * (0.5 + 0.32 * Math.sin(x * 0.06) + 0.18 * Math.sin(x * 0.19 + 1)) - r() * 2.4])
      return [[-150, 1], ...out, [150, -lo - 2], [150, 1]]
    }
    p.fill('#d9c9a2', rag(7, 13.4), 0).fill('#fffdf6', rag(5, 11.6), 0).fill(C.white, rag(1.6, 7), 0)
    for (let i = 0; i < 26; i++) {
      const x = -146 + r() * 292
      p.line([[x, -5 - r() * 3], [x + (r() - 0.5) * 5, -11 - r() * 3.6]], 0.6, '#fffdf6')
    }
  },
}

export const calendar: Company = { cuts: { page26, page27, page28, page29, page01, backing, torn } }

// The name of it ---------------------------------------------------------------------------------------

/** Letters after Phudu Black, one hundred high, cut again with a knife. Holes go round the other way. */
const [E, HAT] = [
  '5,0 58,0 58,-25 32,-25 33,-38 42,-40 47,-40 53,-39 55,-39 55,-63 51,-64 44,-63 33,-60 32,-75 58,-75 58,-100 5,-100',
  '5,-106 12,-106 21,-108 26,-111 32,-115 36,-112 41,-109 51,-106 58,-106 58,-112 51,-113 47,-115 42,-118 38,-124 25,-124 22,-119 17,-115 10,-113 5,-112',
]
const LETTERS: Record<string, readonly [advance: number, ...loops: string[]]> = {
  V: [74, '18,0 60,0 78,-96 78,-100 50,-100 41,-27 37,-27 28,-100 0,-100 0,-96'],
  E: [61, E],
  Ê: [61, E, HAT],
  Ề: [61, E, HAT, '74,-121 74,-128 65,-128 57,-130 48,-133 40,-138 38,-138 38,-129 43,-127 49,-124 57,-123'],
  Ế: [61, E, HAT, '49,-121 67,-123 81,-127 85,-129 85,-138 83,-138 76,-134 66,-130 59,-128 49,-128'],
  Q: [88,
    '39,-102 29,-99 20,-95 12,-88 8,-81 4,-72 2,-61 2,-47 4,-36 8,-27 14,-18 23,-11 33,-7 27,-4 27,9 35,6 44,7 59,9 64,10 69,9 74,7 73,-6 69,-4 57,-4 48,-6 57,-8 ' +
    '67,-13 74,-20 79,-27 83,-36 85,-46 86,-59 84,-72 81,-79 77,-86 71,-92 61,-98 54,-101 45,-102',
    '42,-30 37,-33 34,-36 32,-39 30,-47 30,-58 32,-66 35,-72 39,-75 44,-76 49,-75 54,-70 57,-63 58,-52 57,-43 54,-36 51,-33 48,-31',
  ],
  U: [81,
    '76,-100 48,-100 48,-37 47,-32 46,-28 43,-27 40,-26 37,-27 35,-28 34,-31 33,-35 32,-100 5,-100 5,-33 6,-27 8,-20 11,-13 17,-7 21,-3 26,-1 34,1 40,2 50,0 56,-2 ' +
    '62,-5 68,-11 71,-15 74,-23 76,-34',
  ],
  Ă: [78,
    '64,-120 57,-117 51,-116 33,-115 23,-116 14,-120 14,-113 19,-110 26,-107 37,-106 46,-106 55,-108 64,-113',
    '18,-100 0,-6 0,0 28,0 31,-18 47,-18 50,0 78,0 78,-4 60,-100',
    '41,-74 45,-42 33,-42 37,-73',
  ],
  N: [79, '5,0 32,0 30,-44 32,-43 47,0 73,0 73,-100 47,-100 48,-54 32,-100 5,-100'],
  T: [62, '45,0 45,-75 61,-75 61,-100 1,-100 1,-75 18,-75 18,0'],
  H: [80, '5,0 33,0 33,-38 47,-38 47,0 74,0 74,-100 47,-100 47,-62 33,-62 33,-100 5,-100'],
  O: [88,
    '47,2 57,0 66,-4 73,-11 78,-17 82,-24 84,-35 86,-45 85,-59 84,-68 81,-77 77,-85 71,-92 65,-96 57,-100 49,-102 39,-102 30,-100 21,-95 14,-89 9,-82 5,-74 3,-65 ' +
    '2,-52 2,-42 4,-31 7,-23 11,-15 16,-9 23,-4 30,-1 38,1',
    '42,-24 37,-27 33,-33 30,-43 30,-55 32,-63 34,-70 39,-75 47,-76 50,-74 54,-68 57,-60 58,-48 57,-39 54,-31 49,-25',
  ],
  M: [100, '5,-100 5,0 32,0 31,-61 42,0 58,0 67,-61 68,0 94,0 94,-100 54,-100 50,-54 46,-100'],
  F: [58, '5,0 32,0 32,-37 41,-38 48,-38 55,-38 55,-62 45,-62 33,-59 32,-75 57,-75 57,-100 5,-100'],
  R: [77,
    '6,-100 5,0 33,0 33,-37 36,-37 47,0 75,0 75,-4 62,-42 67,-47 70,-51 72,-56 74,-62 74,-69 74,-77 72,-82 70,-88 63,-95 57,-98 53,-99 44,-100',
    '33,-60 33,-75 42,-75 45,-73 46,-69 45,-63 42,-60',
  ],
  ' ': [24],
}
/** A line of letters from `x` on the line `y`, `cap` high. */
function carve(words: string, x: number, y: number, cap: number): Pt[][] {
  const k = cap / 100
  const out: Pt[][] = []
  for (const letter of words) {
    const [advance, ...loops] = LETTERS[letter]!
    for (const l of loops) out.push(l.split(' ').map((q): Pt => { const [u, v] = q.split(','); return [x + Number(u) * k, y + Number(v) * k] }))
    x += advance * k
  }
  return out
}

/** The goat has found out that an accent is a step. It looks to the right; the hind feet are on (0, 0), the front feet on (58, -50). */
const BODY = curve([
  [-17, -36], [-21, -54], [-12, -68], [8, -79], [26, -92], [36, -110], [47, -118], [59, -112], [63, -96], [62, -80], [50, -66], [32, -53], [16, -40], [0, -31],
], true)
const HEAD = curve([[42, -118], [46, -132], [58, -137], [70, -133], [82, -121], [84, -113], [78, -109], [68, -110], [58, -104], [48, -104]], true)
function climber(p: Print): void {
  const leg = (path: readonly (readonly [number, number, number])[], hoof: Path, back = false): void => {
    p.shape(back ? '#cfc4ae' : C.white, limb(path), 2.4).shape(C.dark, hoof, 1.6)
  }
  leg([[8, -40, 9], [17, -22, 5.4], [13, -8, 4]], [[8.4, -7], [17.6, -7], [18.6, 0], [7.4, 0]], true)
  leg([[52, -84, 7], [70, -78, 5], [71, -62, 3.8]], [[66.8, -61], [75, -61], [76, -54], [66, -54]], true)
  p.shape(C.white, curve([[-15, -56], [-27, -65], [-28, -77], [-19, -73], [-10, -64]], true, 5), 2.2).shape(C.white, BODY, 3)
  leg([[-6, -40, 12], [2, -23, 6.2], [-3, -8, 4.4]], [[-8, -7], [2.4, -7], [3.4, 0], [-9, 0]])
  leg([[46, -76, 8], [60, -72, 5.4], [58, -57, 4]], [[53.4, -57], [62.4, -57], [63.4, -50], [52.4, -50]])
  whorl(p, 13, -58, 12, C.brick, C.white)
  p.shape(C.white, HEAD, 2.6)
  p.shape(C.ochre, curve([[49, -132], [42, -143], [29, -146], [36, -139], [42, -128]], true), 2)
    .shape(C.ochre, curve([[56, -135], [52, -148], [38, -153], [47, -144], [50, -131]], true), 2)
  p.shape(C.pink, curve([[46, -124], [34, -124], [31, -117], [41, -116]], true), 1.8)
  p.dot(63, -124, 2.5).line([[74, -112], [80, -113.4]], 1.5).dot(81.4, -117.4, 1.2).line(curve([[58, -129.4], [63, -131.6], [68, -129.6]]), 1.5)
  p.shape(C.white, curve([[72, -109], [73, -99], [76.6, -93], [78, -102], [79, -109]], true, 4), 1.7)
  p.line(curve([[41, -108], [51, -101], [62, -103]]), 5.4, C.red).shape(C.yellow, oval(54, -95, 5), 1.7)
}

interface Plate {
  lines: readonly (readonly [words: string, x: number, y: number, cap: number])[]
  goat: readonly [x: number, y: number, size: number]
  /** The bough first, then the twigs. */
  branch: readonly Path[]
  flowers: readonly Flower[]
  buds: readonly Pt[]
  /** Patches for the gaps where the scissors would not have gone in. */
  paper: readonly Path[]
}

/** Shapes grown by `by` on every side, their corners taken off with one cut each. */
function grown(p: Print, colour: string, shapes: readonly Path[], by: number): void {
  const flat = [[0, colour], [1, colour]] as const
  const q = by * 0.414
  const sides = shapes.flatMap((s) => s.map((a, i): Pt[] => {
    const b = s[(i + 1) % s.length]!
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (o: Pt, along: number, out: number): Pt => [o[0] + dx * along - dy * out, o[1] + dy * along + dx * out]
    return [at(a, -q, by), at(b, q, by), at(b, by, q), at(b, by, -q), at(b, q, -by), at(a, -q, -by), at(a, -by, -q), at(a, -by, q)]
  }))
  p.wash(flat, many(sides), undefined, undefined, 0).wash(flat, many(shapes), undefined, undefined, 0)
}
/** The two sides of a line `wide` thick, as one shape. */
const ribbon = (path: Path, wide: number): Pt[] => limb(path.filter((_, i) => i % 3 === 0 || i === path.length - 1).map(([x, y]) => [x, y, wide / 2] as const))

/** The name of the game, cut in pear wood: paper, black, red, and a goat on the last letter. */
const plate = (o: Plate): Figure => ({
  w: 640, h: 400, under: 0,
  draw(p) {
    const loops = o.lines.flatMap(([words, x, y, cap]) => carve(words, x, y, cap))
    const all = many(loops)
    const [gx, gy, size] = o.goat
    const goat = ([
      BODY, HEAD, box(-10, -40, 28, 40), box(48, -84, 28, 34), [[58, -134], [48, -132], [28, -146], [38, -154], [54, -148]], [[-10, -62], [-20, -56], [-30, -76], [-22, -80]],
    ] as Path[]).map((s) => s.map(([x, y]): Pt => [gx - x * size, gy + y * size]))
    // The paper it was printed on, cut out with scissors, not too close.
    const twigs = o.branch.map((b, i) => ribbon(b, i ? 4 : 8))
    const petals = o.flowers.map(([x, y, r]) => oval(x, y, r))
    for (const [by, colour] of [[1.5, '#b99f6c'], [0, C.white]] as const) {
      grown(p, colour, loops, 20 + by)
      for (const s of [...goat, ...twigs, ...petals, ...o.paper]) grown(p, colour, [s], 12 + by)
    }
    grown(p, C.black, loops.map((l) => moved(l, 1.6, 2.2)), 9)
    p.fill('#8f2413', all, 0)
    p.inside(all, () => {
      p.block('#d23a24', moved(all, -3.2, -2.8), 0.55)
      // The grain of the wood, where it took no colour.
      for (let i = 0; i < 34; i++) p.lens(-300 + ((i * 97) % 600), -20 - ((i * 53) % 330), 16 + (i % 5) * 8, 1.5, i % 3 ? '#f08a66' : '#8f2413', 0.75)
    })
    for (const [i, b] of o.branch.entries()) p.line(b, i ? 4 : 8.4, C.black)
    for (const [i, b] of o.branch.entries()) p.line(moved(b, -0.8, -1), i ? 1.2 : 3.4, '#8a4a34')
    for (const [x, y] of o.buds) p.shape('#e8604f', oval(x, y, 4.2, 5), 1.8)
    for (const [x, y, r] of o.flowers) p.blossom(x, y, r, '#ffb9ae', x * 0.31 + y)
    p.at(gx, gy, () => climber(p), 0, -size, size)
  },
})

const plateVi = plate({
  lines: [['VỀ QUÊ', -288, -222, 104], ['ĂN TẾT', -290, -30, 150]],
  goat: [240, -180, 0.98],
  branch: [curve([
    [96, -276], [122, -300], [160, -334], [206, -352], [262, -356], [296, -344],
  ]), curve([[134, -312], [144, -300], [148, -288]]), curve([[206, -352], [222, -370], [246, -380]])],
  flowers: [[146, -282, 11], [122, -302, 12], [168, -340, 14], [212, -352, 13], [246, -378, 12], [264, -354, 14], [296, -342, 12]],
  buds: [[186, -350], [230, -374], [282, -352], [150, -326]],
  paper: [box(-238, -218, 330, 14), box(-150, -322, 32, 110), box(-46, -182, 14, 50), box(116, -272, 40, 50), box(190, -208, 24, 12)],
})
const plateEn = plate({
  lines: [['HOME', -290, -200, 128], ['FOR TẾT', -292, -30, 131]],
  goat: [264, -161, 0.9],
  branch: [curve([[126, -318], [160, -338], [206, -348], [256, -342], [298, -350]]), curve([[156, -336], [166, -318], [172, -302]]), curve([[206, -348], [224, -368], [250, -378]])],
  flowers: [[172, -292, 11], [146, -332, 12], [182, -344, 14], [224, -348, 13], [250, -376, 12], [270, -346, 14], [298, -350, 12]],
  buds: [[204, -346], [232, -372], [284, -348], [165, -316]],
  paper: [box(-270, -190, 396, 14), box(-6, -164, 26, 12), [[140, -302], [168, -300], [170, -240], [160, -214], [140, -214]], box(180, -244, 16, 30), box(222, -192, 22, 12)],
})

// The postmark -----------------------------------------------------------------------------------------

const RED = '#c22f20'
/**
 * Words round a ring, `r` from its middle; the lower half is written the other way, so that nobody has to stand on their head. Between the
 * rings there is room for the marks over and under the letters: without the dot under its Ệ the post office would be a madhouse.
 */
function round(p: Print, words: string, r: number, middle: number, step: number, below = false): void {
  const letters = [...words]
  letters.forEach((letter, i) => {
    const a = middle + (i - (letters.length - 1) / 2) * step * (below ? -1 : 1)
    p.at(Math.cos(a) * r, Math.sin(a) * r, () => p.text(letter, 0, 0.6, 12, RED, 'Phudu Variable', 800), a + (below ? -1 : 1) * (Math.PI / 2))
  })
}

/** Every post office has one, and every one of them is worn. The kilometres go in the gap: middle (0, -45), 66 wide, 17 high. */
const postmark: Figure = {
  w: 130, h: 130, under: 0,
  draw(p) {
    const r = rng(29)
    const worn = Array.from({ length: 88 }, (_, i): Pt[] => {
      const [a, d, s] = [r() * 6.28, 62 * Math.sqrt(r()), 0.35 + r() ** 3 * 1.5]
      const [x, y] = [Math.cos(a) * d, -65 + Math.sin(a) * d]
      return i % 6 === 0 ? [[x, y], [x + 5 + r() * 9, y - 0.5], [x + 5 + r() * 9, y + 0.4]] : oval(x, y, s * (1 + r()), s).filter((_, k) => k % 3 === 0)
    })
    p.inside(cutOut(box(-70, -140, 140, 146), worn), () => p.at(0, -65, () => {
      p.line(oval(0, 0, 60.6), 3.4, RED, true).line(oval(0, 0, 56), 1, RED, true).line(oval(0, 0, 37.6), 1.8, RED, true)
      round(p, 'BƯU ĐIỆN', 47.8, -Math.PI / 2, 0.25)
      round(p, 'VỀ QUÊ', 46.6, Math.PI / 2, 0.25, true)
      for (const x of [-46.8, 46.8]) p.fill(RED, many([0, 1, 2, 3, 4].map((k) => oval(x + Math.cos(k * 1.2566 - 1.57) * 2.8, Math.sin(k * 1.2566 - 1.57) * 2.8, 2.1))), 0)
      // The bike, with everything on it, and the goat on top of everything.
      p.at(1, 8, () => {
        for (const x of [-15, 15]) p.line(oval(x, -6, 6), 2, RED, true).dot(x, -6, 1.6, RED)
        p.fill(RED, curve([
          [-20, -13], [-4, -13], [2, -8], [8, -9], [11, -18], [14, -18], [13, -10], [18, -12], [22, -7], [15, -9], [6, -4], [-6, -4], [-10, -9], [-20, -9],
        ], true, 3), 0)
        p.fill(RED, curve([[-3, -13], [-4, -22], [1, -26], [6, -23], [11, -20], [11, -17], [4, -19], [5, -13]], true, 3), 0)
          .fill(RED, curve([[-2, -28], [-1, -34], [5, -35], [9, -30], [5, -28.6], [4, -25], [0, -25]], true, 3), 0)
        p.fill(RED, many([box(-27, -23, 10, 8), box(-16, -22, 9, 7), box(-25, -30.4, 16, 6.6)]), 0)
        p.fill(RED, curve([
          [-25, -36], [-24, -41], [-15, -41], [-12, -47], [-7, -45.6], [-4.6, -42.6], [-9, -41], [-10, -36], [-12, -31], [-13.6, -36], [-21, -36], [-22, -31], [-24, -31],
        ], true, 3), 0)
        p.lines([curve([[-11, -46], [-14, -50], [-18, -50]]), curve([[-9.4, -46], [-11, -51], [-15, -53]])], 1.4, RED)
      }, 0, 0.86)
      p.lines([[[-36, 9.6], [36, 9.6]], [[-24.6, 28.4], [24.6, 28.4]]], 1.2, RED)
    }))
  },
}

export const title: Company = { cuts: { plateVi, plateEn, postmark } }
