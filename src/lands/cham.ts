import { hooded } from '../art/hooded.ts'
import { C, Print, blend, curve, oval, rect, type Path, type Pt } from '../art/ink.ts'
import { tree } from '../art/nature.ts'
import { wheel } from '../art/people.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Phan Rang, the driest corner of the country, at half past three. On its bare hill stands Po Klong Garai, seven hundred years old and still in
 * use: people come up with fruit under a cloth, so nobody jokes up there. The jokes are down on the plain, with the sheep. And below the road
 * lie the salt pans, which hold the whole sky, the hill, and everybody who walks through them, upside down.
 */

const HAZE = '#ffdf9f'
const LIT = '#e17c3c'
const SUN = '#f3a05c'
const SHADE = '#963f28'
const DEEP = '#74301f'
const KEY = '#4a1d16'
const STRAW = '#f6e3b3'
const WOOL = '#ecdcb9'

// The temple -------------------------------------------------------------------------------------

/**
 * The bricks lie on each other almost without a joint, and nobody is sure any more how that was done. So from below it is all one stone, and only
 * who looks twice finds a course here and there: at the foot, where the rain splashes up, at the corners, and nowhere in the full sun.
 */
const courses = (p: Print, x: number, y: number, w: number, h: number, cut: number): void => {
  const [high, long, k] = [3.4, 9, w / 2]
  const joints: [Path[], Path[]] = [[], []]
  const hash = (n: number): number => { const q = Math.sin(n * 127.1 + y * 3.7 + w) * 43758.5453; return q - Math.floor(q) }
  for (let row = 0; row * high < h - 1; row++) for (let n = 0; n * long < w + long; n++) {
    const [a, up, q] = [-k + (n - (row % 2) * 0.5) * long, row * high, hash(row * 41 + n)]
    const m = a + long / 2
    const sun = Math.exp(-(((m / k + 0.42) / 0.42) ** 2) - ((up / h - 0.6) / 0.36) ** 2)
    const [patch, foot, corner] = [Math.sin(m * 0.1 + y * 1.3) * Math.sin(up * 0.15 + m * 0.05 + y), Math.max(0, 1 - up / 19), Math.max(0, (Math.abs(m) / k - 0.72) / 0.28)]
    const much = 0.6 * patch + 0.68 * foot + 0.45 * corner - 0.9 * sun + (q - 0.5) * 0.34
    if (much < 0.13) continue
    const rim = k - (up / h) * w * 0.022
    const [from, to] = [Math.max(-rim, a), Math.min(rim, a + long)]
    if (to - from < 2) continue
    const side = joints[m > cut ? 1 : 0]
    // One in ten was in the fire a little longer, or not so long.
    const [darker, paler] = m > cut ? ['#74301f66', '#b9552d55'] : ['#b9552d59', '#f3a05c66']
    if (q > 0.9) p.fill(q > 0.95 ? darker : paler, rect(x + from, y - up - high, to - from, Math.min(high, h - up), 0), 0)
    if (up) side.push([[x + from + q, y - up], [x + to - 0.6 - q, y - up]])
    if (q < 0.7 && a > -rim && up + high < h) side.push([[x + a, y - up - 0.5], [x + a, y - up - high + 0.4]])
  }
  p.lines(joints[0], 1.1, '#b9552da6').lines(joints[1], 1.1, '#74301fb3')
}

/** A wall of brick between y and y - h, with flat pilasters. The sun stands on the left; `shade` is where its right part begins, 0 to 1. */
const wall = (p: Print, x: number, y: number, w: number, h: number, posts: number, shade = 0.64): void => {
  const [k, t] = [w / 2, w * 0.022]
  const cut = -k + w * shade
  p.block(LIT, [[x - k, y], [x - k + t, y - h], [x + cut, y - h], [x + cut, y]], 0.5)
  p.block(SHADE, [[x + cut, y], [x + cut, y - h], [x + k - t, y - h], [x + k, y]], 0.4)
  for (let i = 0; i < posts; i++) {
    const c = x - k + ((i + 0.5) / posts) * w
    const q = (w / posts) * 0.27
    const dark = c > x + cut
    p.fill(dark ? '#a84a30' : SUN, [[c - q, y], [c - q, y - h], [c - q + 1.5, y - h], [c - q + 1.5, y]], 0)
    p.fill(dark ? DEEP : '#b9552d', [[c + q, y], [c + q, y - h], [c + q + 1.3, y - h], [c + q + 1.3, y]], 0)
  }
  courses(p, x, y, w, h, cut)
}

/** Bricks that step out, row over row, to carry the next storey. Never far: this is a mountain made of bricks and not a roof. */
const cornice = (p: Print, x: number, y: number, w: number, steps: number, s: number, shade = 0.64): void => {
  for (let i = 0; i < steps; i++) {
    const k = w / 2 + 1 + (i + 1) * s * 0.46
    const cut = -w / 2 + w * shade
    const [y0, y1] = [y - i * s, y - i * s - s]
    p.fill(i % 2 ? LIT : SUN, [[x - k, y0], [x - k, y1], [x + cut, y1], [x + cut, y0]], 0)
    p.fill(i % 2 ? DEEP : SHADE, [[x + cut, y0], [x + cut, y1], [x + k, y1], [x + k, y0]], 0)
  }
  p.line([[x - w / 2, y + 0.6], [x + w / 2, y + 0.6]], 1.2, KEY)
}

/** The little towers on the corners: each one is the big one again, like a cob of corn. */
const cob = (p: Print, x: number, y: number, h: number, stone = false): void => {
  const half: Path = [[0.25, 0], [0.27, -0.12], [0.19, -0.17], [0.24, -0.24], [0.23, -0.36], [0.16, -0.41], [0.2, -0.47], [0.18, -0.58], [0.12, -0.62], [0.14, -0.68], [0.11, -0.8], [0.05, -0.86], [0, -1]]
  const side = (s: number): Pt[] => half.map(([a, b]): Pt => [x + s * a * h, y + b * h])
  p.fill(stone ? '#dccaa6' : LIT, [...side(-1), ...side(1).reverse()], 0)
  p.fill(stone ? '#a08a70' : SHADE, [[x + h * 0.05, y], ...side(1), [x + h * 0.02, y - h * 0.6]], 0)
  if (h > 20) {
    p.fill(SUN, [[x - 0.25 * h, y], [x - 0.27 * h, y - 0.12 * h], [x - 0.19 * h, y - 0.17 * h], [x - 0.24 * h, y - 0.24 * h], [x - 0.23 * h, y - 0.36 * h], [x - 0.16 * h, y - 0.38 * h], [x - 0.2 * h, y]], 0)
    for (const [a, b] of [[0.2, -0.16], [0.17, -0.4], [0.13, -0.61]] as const) p.line([[x - a * h, y + b * h], [x + a * h, y + b * h]], 0.9, KEY)
  }
}

/** The arch over a Cham door goes up like a flame. */
const flame = (x: number, y: number, w: number, h: number): Pt[] =>
  curve([[x - w / 2, y], [x - w / 2, y - h * 0.5], [x - w * 0.6, y - h * 0.62], [x - w * 0.34, y - h * 0.72], [x - w * 0.2, y - h * 0.86], [x, y - h], [x + w * 0.2, y - h * 0.86], [x + w * 0.34, y - h * 0.72], [x + w * 0.6, y - h * 0.62], [x + w / 2, y - h * 0.5], [x + w / 2, y]], false, 4)

const mainTower = (p: Print): void => {
  p.fill('#d9955a', rect(-86, -6, 172, 6, 0), 0).fill('#b06a3c', rect(28, -6, 58, 6, 0), 0)
  wall(p, 0, -6, 156, 12, 0)
  p.line([[-78, -10], [78, -10]], 1, '#b9552d').line([[-76, -18], [76, -18]], 1.2, KEY)
  wall(p, 0, -18, 138, 93, 9)
  cornice(p, 0, -111, 138, 4, 3.2)
  for (const [w, h, y, posts, horn, out] of [[104, 46, -123.8, 7, 46, 62], [78, 33, -178, 5, 35, 47], [54, 21, -218, 3, 24, 33]] as const) {
    for (const s of [-1, 1]) cob(p, s * out, y, horn)
    wall(p, 0, y, w, h, posts)
    p.fill(DEEP, flame(-2, y, w * 0.3, h), 0).fill('#c9612f', flame(-2, y, w * 0.24, h * 0.86), 0).fill(KEY, flame(-2, y, w * 0.14, h * 0.62), 0)
    cornice(p, 0, y - h, w, 3, h * 0.05 + 1)
  }
  for (const s of [-1, 1]) cob(p, s * 19, -245, 14)
  cob(p, 0, -244, 34)
  cob(p, 0, -268, 14, true)
  // The porch: one arch inside the other, and in the stone over the door the god who dances the world.
  p.block(LIT, [[-36, -6], [-35, -62], [23, -62], [23, -6]], 0.5).block(SHADE, [[23, -6], [23, -62], [33, -62], [34, -6]], 0.4)
  for (const x of [-36, -22]) p.fill(SUN, rect(x, -62, 2, 56, 0), 0)
  p.fill(DEEP, flame(-1, -58, 82, 58), 0).fill(SUN, flame(-2.4, -57, 74, 53), 0).fill('#b9552d', flame(-2, -57, 62, 45), 0)
  p.fill('#dcb488', flame(-2, -58, 40, 36), 0)
  const [halo, relief] = ['#c9926a', '#a8633f']
  p.fill(halo, oval(-2, -76, 12.5, 13), 0).fill('#dcb488', oval(-2, -76, 10, 10.5), 0)
  p.fill(relief, curve([[-7, -60], [-11, -66], [-5, -70], [-4.6, -77], [-7, -81], [-2, -83], [3, -81], [0.6, -77], [1, -70], [7, -67], [9, -72], [11, -70], [8, -62], [1, -65], [-4, -64], [-3, -60]], true, 4), 0)
  p.fill(relief, curve([[-4.6, -86], [-2, -93], [0.6, -86], [-2, -83]], true, 4), 0).lines([[[-6, -81], [-12, -86], [-9, -91]], [[2, -81], [9, -78], [13, -82]]], 1.8, relief)
  p.fill(DEEP, flame(-2, -6, 40, 50), 0).fill(KEY, flame(-2, -6, 27, 43), 0)
  p.line([[-38, -57], [36, -57]], 1.2, KEY)
}

const fireTower = (p: Print): void => {
  p.fill('#d9955a', rect(-56, -5, 112, 5, 0), 0).fill('#b06a3c', rect(18, -5, 38, 5, 0), 0)
  wall(p, 0, -5, 96, 60, 7, 0.68)
  cornice(p, 0, -65, 96, 3, 3, 0.68)
  // The roof is a saddle, or a boat that came down from the sky and stayed.
  const roof = curve([[-52, -74], [-60, -88], [-62, -106], [-46, -102], [-22, -96], [0, -94], [22, -96], [46, -102], [62, -106], [60, -88], [52, -74]], false, 6)
  p.fill(LIT, roof, 0)
  p.fill(SHADE, [...curve([[22, -74], [32, -86], [26, -97]], false, 5), ...roof.filter(([x, y]) => x > 26 && y < -75), [52, -74]], 0)
  p.fill(SUN, curve([[-62, -106], [-46, -102], [-22, -96], [0, -94], [22, -96], [22, -92.6], [0, -90.6], [-24, -92.6], [-48, -98]], true, 4), 0)
  for (const y of [-79, -85]) p.line(curve([[-55 - (y + 79) * 0.4, y], [0, y + 2], [55 + (y + 79) * 0.4, y]]), 0.9, '#a94c2b')
  p.fill(DEEP, flame(-6, -5, 32, 44), 0).fill('#c9612f', flame(-6, -5, 27, 40), 0).fill(KEY, flame(-6, -5, 18, 33), 0)
  p.fill(KEY, rect(-37, -42, 8, 12, 0), 0).fill(KEY, rect(29, -42, 8, 12, 0), 0)
}

const gateTower = (p: Print): void => {
  p.fill('#d9955a', rect(-44, -5, 88, 5, 0), 0).fill('#b06a3c', rect(13, -5, 31, 5, 0), 0)
  wall(p, 0, -5, 74, 48, 5)
  cornice(p, 0, -53, 74, 3, 3)
  for (const [w, h, y, horn, out] of [[52, 20, -62, 24, 33], [34, 12, -89, 16, 22]] as const) {
    for (const s of [-1, 1]) cob(p, s * out, y, horn)
    wall(p, 0, y, w, h, 3)
    cornice(p, 0, y - h, w, 3, 2.2)
  }
  cob(p, 0, -107, 20)
  cob(p, 0, -120, 9, true)
  // You can see right through it: that is what a gate is for.
  p.fill(DEEP, flame(-2, -5, 38, 44), 0).fill('#c9612f', flame(-2, -5, 32, 40), 0).fill('#ffdf9f', flame(-2, -5, 21, 33), 0).fill('#d2a262', [[-12.5, -5], [-12.5, -12], [8.5, -10], [8.5, -5]], 0)
}

/** The hill, and the steps that go up to it. */
const HILL = curve([[-640, 0], [-540, -16], [-430, -40], [-330, -82], [-230, -116], [-120, -130], [0, -132], [120, -129], [205, -112], [290, -72], [380, -48], [500, -20], [640, 0]], false, 8)
const STEPS = curve([[-84, 0], [-60, -28], [-14, -52], [-24, -82], [-52, -104], [-14, -130]], false, 8)

/** Granite, round as loaves. Nobody put them there. */
const boulder = (p: Print, x: number, y: number, r: number): void => {
  const shape = curve([[x - r, y], [x - r * 0.95, y - r * 0.6], [x - r * 0.3, y - r * 1.05], [x + r * 0.5, y - r * 0.92], [x + r, y - r * 0.4], [x + r * 0.95, y]], true, 5)
  p.fill('#e0b984', shape, 0).inside(shape, () => p.fill('#a97a4c', curve([[x + r * 0.1, y - r * 1.2], [x + r * 0.42, y - r * 0.7], [x + r * 0.16, y - r * 0.4], [x + r * 0.4, y + 2], [x + r * 1.4, y + 2], [x + r * 1.4, y - r * 1.2]], true, 4), 0))
}

/** Prickly pear: whatever else dies here, this does not. */
const pear = (p: Print, x: number, y: number, r: number): void => {
  for (const [dx, dy, a, k, c] of [[0, -0.5, 0, 1, '#6f8a4c'], [-0.62, -1.05, -0.5, 0.74, '#5f7a45'], [0.55, -1.15, 0.5, 0.8, '#87a05a'], [0.95, -1.75, 0.8, 0.56, '#87a05a'], [-0.2, -1.6, -0.1, 0.66, '#7a9552']] as const) p.at(x + dx * r, y + dy * r, () => p.fill(c, oval(0, 0, r * 0.46 * k, r * 0.62 * k), 0), a)
}

const thorn = (p: Print, x: number, y: number, r: number): void => {
  for (const [dx, dy, s, c] of [[-0.6, -0.3, 0.6, '#7f7b40'], [0.5, -0.28, 0.62, '#646b38'], [0, -0.62, 0.72, '#8f8a48']] as const) p.fill(c, curve([[x + (dx - s) * r, y + dy * r], [x + (dx - s * 0.4) * r, y + (dy - s * 0.62) * r], [x + (dx + s * 0.5) * r, y + (dy - s * 0.5) * r], [x + (dx + s) * r, y + (dy + 0.1) * r], [x + dx * r, y + (dy + s * 0.4) * r]], true, 4), 0)
}

// Sheep, and other company ------------------------------------------------------------------------

const limb = (p: Print, colour: string, width: number, path: Path, ink = 1.9, key: string = C.black): void => {
  const bent = curve(path, false, 5)
  p.line(bent, width + ink * 2, key).line(bent, width, colour)
}

const hat = (p: Print, x: number, y: number, r = 27, turn = 0): void => {
  p.at(x, y, () => {
    p.shape(STRAW, [[-r, 2], [-1, -r * 0.72], [1, -r * 0.72], [r, 2], [0, 6]], 2)
    p.lines([[[-r * 0.5, 2], [-1, -r * 0.62]], [[r * 0.5, 2], [1, -r * 0.62]]], 0.9, '#b98a4a')
  }, turn)
}

/** At half past three every shadow is three times as long as what throws it. */
const shadow = (p: Print, x: number, w: number): void => {
  p.fill('#b98848', curve([[x - w * 0.5, -1], [x, -3], [x + w * 1.1, -5], [x + w * 1.9, -3], [x + w * 1.3, 2], [x, 5], [x - w * 0.5, 3]], true, 5), 0)
}

interface Beast { wool: string; face: string; legs: string; horns?: boolean }

/** Long thin legs, a flat back, a narrow face, and wool that has not been washed since it grew. `stares` is what they do when they see your goat. */
const beast = (p: Print, { wool, face, legs, horns }: Beast, stares: boolean): void => {
  shadow(p, 0, 58)
  const ink = '#3a2015'
  for (const [x, foot, c] of [[-22, -20, 0.4], [18, 16, 0.4], [-32, -35, 0], [30, 31, 0]] as const) p.line([[x, -36], [x + 1, -18], [foot, 0]], 5.6, ink).line([[x, -36], [x + 1, -18], [foot, 0]], 2.9, blend(legs, ink, c))
  const body = curve([[-38, -38], [-40, -58], [-32, -68], [-8, -69], [18, -70], [34, -64], [38, -50], [32, -36], [12, -31], [-14, -30], [-30, -33]], true, 5)
  p.shape(wool, body, 2, ink)
  p.inside(body, () => p.fill(blend(wool, '#a8743c', 0.42), curve([[-44, -44], [-20, -40], [6, -42], [30, -46], [44, -52], [44, -24], [-44, -24]], true, 5), 0))
  if (!horns) p.lines([curve([[-28, -58], [-24, -61], [-20, -57]]), curve([[-10, -60], [-6, -63], [-2, -59]]), curve([[8, -58], [12, -61], [16, -57]]), curve([[-18, -50], [-14, -53], [-10, -49]]), curve([[0, -51], [4, -54], [8, -50]])], 1.1, blend(wool, '#6b4326', 0.5))
  p.line(horns ? curve([[-38, -62], [-45, -68], [-43, -74]]) : curve([[-39, -58], [-45, -52], [-43, -42]]), 5.4, ink).line(horns ? curve([[-38, -62], [-45, -68], [-43, -74]]) : curve([[-39, -58], [-45, -52], [-43, -42]]), 2.8, wool)
  if (stares) {
    p.shape(wool, curve([[22, -62], [30, -84], [44, -88], [48, -74], [40, -54], [30, -50]], true, 5), 2, ink)
    p.at(41, -88, () => {
      for (const k of [-1, 1]) p.shape(face, curve(horns ? [[k * 6, -4], [k * 17, -7], [k * 20, -2], [k * 8, 2]] : [[k * 6, -5], [k * 16, -3], [k * 20, 5], [k * 8, 1]], true, 4), 1.6, ink)
      if (horns) for (const k of [-1, 1]) p.line(curve([[k * 3, -9], [k * 7, -21], [k * 13, -27]]), 5.6, ink).line(curve([[k * 3, -9], [k * 7, -21], [k * 13, -27]]), 2.8, '#c9a574')
      p.shape(face, curve([[-8, -8], [0, -12], [8, -8], [7, 4], [4, 15], [-4, 15], [-7, 4]], true, 5), 1.9, ink)
      if (horns) p.fill(C.white, curve([[-2, -10], [2, -10], [2.6, 6], [-2.6, 6]], true, 3), 0).line(curve([[0, 15], [1, 21], [-1, 26]]), 3.6, ink)
      else p.shape(wool, curve([[-8, -7], [-5, -14], [5, -14], [8, -7], [0, -8]], true, 4), 1.4, ink)
      for (const k of [-1, 1]) p.dot(k * 4.4, -1.6, 2.7, C.white).dot(k * 4.2, -1.2, 1.4, C.black)
      p.lines([[[-2, 10], [-1, 11.4]], [[2, 10], [1, 11.4]]], 1.3, ink)
    })
  } else {
    p.shape(wool, curve([[24, -62], [38, -58], [50, -36], [44, -28], [32, -40], [26, -46]], true, 5), 2, ink)
    p.shape(face, curve([[42, -36], [52, -38], [60, -24], [62, -8], [56, -4], [48, -16]], true, 5), 1.8, ink)
    p.shape(face, curve([[46, -37], [38, -30], [36, -22], [44, -26]], true, 4), 1.5, ink).dot(54, -26, 1.5, ink)
    if (horns) p.line(curve([[47, -40], [40, -50], [32, -52]]), 5.2, ink).line(curve([[47, -40], [40, -50], [32, -52]]), 2.6, '#c9a574')
    p.lines([[[60, 2], [58, -5]], [[64, 2], [63, -6]]], 1.6, '#8f8a48')
  }
}
const EWE: Beast = { wool: WOOL, face: '#5b3a25', legs: '#6b4a30' }
const TAN: Beast = { wool: '#d9b787', face: '#e6d2ab', legs: '#9a7347' }
const GOAT: Beast = { wool: '#8a4b2a', face: '#8a4b2a', legs: '#3a2015', horns: true }

/** She sells grapes. She knows what a goat is. */
function seller(p: Print, alarmed: boolean): void {
  for (const x of [-7, 8]) limb(p, C.dark, 10, [[x, -66], [x, -34], [x - 1, -6]])
  p.shape(C.skin, oval(-5, -2.4, 8, 3.4), 1.7).shape(C.skin, oval(10, -2.4, 8, 3.4), 1.7)
  p.shape('#c9628a', curve([[-15, -58], [-16, -92], [-9, -112], [9, -112], [16, -92], [17, -58], [0, -55]], true), 2.4)
  for (const [x, y] of [[-8, -84], [6, -92], [8, -70], [-6, -66]] as const) p.dot(x, y, 2.2, C.white)
  const [hx, hy] = alarmed ? [-4, -128] : [2, -128]
  p.shape(C.skin, oval(hx, hy, 12, 12.6), 2.1)
  p.shape(C.black, curve([[hx - 13, hy], [hx - 11, hy - 12], [hx, hy - 16], [hx + 11, hy - 12], [hx + 13, hy], [hx + 7, hy - 8], [hx - 7, hy - 8]], true, 4), 1.6)
  p.fill(C.pink, oval(hx - 7, hy + 4, 2.8, 2.2), 0).fill(C.pink, oval(hx + 7, hy + 4, 2.8, 2.2), 0)
  if (alarmed) {
    // Both arms round as many of them as she can hold.
    for (const k of [-1, 1]) p.dot(hx - 2 + k * 4.4, hy - 1, 3, C.white).dot(hx - 3 + k * 4.4, hy - 1, 1.6)
    p.shape(C.dark, oval(hx - 1, hy + 6.4, 3, 3.6), 1.2)
    for (const [x, y, c] of [[-13, -96, '#6a2f5e'], [6, -98, '#a9b95c'], [18, -88, '#6a2f5e'], [-2, -82, '#6a2f5e']] as const) p.shape(c, curve([[x - 9, y - 9], [x, y - 13], [x + 9, y - 9], [x + 8, y + 5], [x, y + 17], [x - 8, y + 5]], true, 4), 1.8).dot(x - 3, y - 4, 2, blend(c, C.white, 0.4)).dot(x + 3, y + 1, 2, blend(c, C.white, 0.4))
    limb(p, '#c9628a', 8, [[-13, -106], [-28, -88], [0, -78]])
    limb(p, '#c9628a', 8, [[13, -106], [32, -88], [6, -74]])
    p.shape(C.skin, oval(3, -77, 4.4), 1.5).shape(C.skin, oval(3, -72, 4.4), 1.5)
  } else {
    p.lines([curve([[hx - 7, hy - 1], [hx - 4.6, hy - 3], [hx - 2, hy - 1]]), curve([[hx + 2, hy - 1], [hx + 4.6, hy - 3], [hx + 7, hy - 1]]), curve([[hx - 4, hy + 5], [hx, hy + 7.4], [hx + 4, hy + 5]])], 1.5)
    limb(p, '#c9628a', 8, [[-12, -106], [-24, -84], [-10, -70]])
    limb(p, '#c9628a', 8, [[12, -106], [27, -92], [36, -108]])
    p.shape(C.skin, oval(-8, -69, 4.4), 1.5).shape(C.skin, oval(37, -111, 4.4), 1.5)
    // A plastic bag on a stick, against the flies.
    p.line([[37, -111], [46, -146]], 2.8, C.brown).shape(C.white, curve([[42, -146], [38, -160], [46, -166], [55, -158], [50, -146]], true, 4), 1.6)
  }
}

/** Her lamb is three days old and should see everything. Above all, what one can become. */
function girl(p: Print, up: boolean): void {
  for (const x of [-5, 6]) limb(p, C.skin, 6.4, [[x, -40], [x, -20], [x, -4]])
  p.shape(C.red, oval(-3, -2, 7, 3), 1.6).shape(C.red, oval(9, -2, 7, 3), 1.6)
  p.shape('#f0c24e', curve([[-9, -72], [8, -72], [13, -50], [19, -30], [0, -27], [-19, -30], [-13, -50]], true, 5), 2.2)
  for (const [x, y] of [[-8, -40], [4, -46], [11, -36], [-2, -58]] as const) p.dot(x, y, 2, C.red)
  const lamb = (): void => {
    for (const [x, d] of [[-11, -4], [-6, 0], [8, 2], [13, 5]] as const) p.line([[x, -3], [x + d, up ? 11 : 8]], 5, C.black).line([[x, -3], [x + d, up ? 10 : 7]], 2.4, '#6b4a30')
    p.shape('#fbf1da', curve([[-17, -4], [-16, -14], [-4, -17], [10, -16], [17, -9], [13, 1], [-8, 1]], true, 5), 1.9)
    p.shape('#6b4a30', curve([[12, -14], [15, -25], [22, -28], [28, -21], [34, -16], [32, -11], [22, -11]], true, 5), 1.8).shape('#6b4a30', curve([[15, -24], [7, -21], [7, -16], [15, -18]], true, 4), 1.4)
    p.dot(24, -20.6, 1.8, C.white).dot(24.4, -20.6, 1)
  }
  if (up) {
    for (const k of [-1, 1]) limb(p, C.skin, 5.4, [[k * 8, -68], [k * 13, -92], [k * 7, -116]], 1.7)
    p.at(0, -116, lamb)
  } else p.at(2, -52, lamb)
  p.shape(C.skin, oval(0, -84, 11, 11.6), 2)
  p.shape(C.black, curve([[-12, -82], [-11, -94], [0, -99], [11, -94], [12, -82], [6, -91], [-6, -91]], true, 4), 1.6)
  for (const k of [-1, 1]) p.shape(C.black, curve([[k * 11, -88], [k * 19, -90], [k * 20, -78], [k * 14, -80]], true, 4), 1.4)
  p.dot(-4, -84, 1.5).dot(4.6, -84, 1.5).fill(C.pink, oval(-7, -79.6, 2.6, 2), 0).fill(C.pink, oval(7, -79.6, 2.6, 2), 0)
  if (up) p.shape(C.white, curve([[-4, -79], [4, -79], [0, -74]], true, 3), 1.2)
  else p.line(curve([[-4, -78.6], [0, -76.6], [4, -78.6]]), 1.4).lines([curve([[-8, -66], [-15, -55], [-6, -48]]), curve([[8, -66], [18, -56], [12, -48]])], 8).lines([curve([[-8, -66], [-15, -55], [-6, -48]]), curve([[8, -66], [18, -56], [12, -48]])], 4.6, C.skin)
}

/** The shepherd's own motorbike, and one of the flock that has been waiting on it since this morning. Today, finally, somebody has shown how it is done. */
function hopeful(p: Print, looks: boolean): void {
  p.fill('#b98848', curve([[-70, 0], [10, -4], [112, -4], [90, 5], [-60, 6]], true, 5), 0)
  for (const x of [-50, 54]) p.at(x, -26, () => wheel(p), 0, 0.92)
  p.line([[-6, -26], [-14, 2]], 4.4)
  p.shape('#3f7f8f', curve([[-80, -44], [-68, -58], [-34, -60], [-8, -54], [6, -34], [24, -34], [40, -62], [50, -62], [40, -24], [18, -18], [-16, -20], [-34, -34], [-56, -46]], true), 2.3)
  p.shape(C.grey, curve([[-20, -28], [0, -34], [18, -26], [14, -10], [-14, -10]], true), 2).line([[50, -92], [56, -26]], 6).line([[50, -92], [56, -26]], 2.8, C.grey)
  p.shape(C.white, curve([[44, -88], [56, -78], [51, -48], [36, -20], [26, -18], [40, -50]], true), 2.2)
  p.shape(C.dark, curve([[-72, -60], [-68, -68], [-20, -67], [2, -60], [0, -54], [-60, -54]], true), 2)
  p.shape(C.yellow, oval(56, -92, 6.6, 7.4), 2).line(curve([[38, -100], [46, -98], [52, -102]]), 4)
  // All four feet on the seat. Goats can do that.
  p.at(-30, -65, () => {
    const [ink, coat] = ['#221a13', '#a9683c']
    for (const [x, foot] of [[-17, -14], [13, 14], [-23, -20], [19, 20]] as const) p.line([[x, -30], [foot, 0]], 7, ink).line([[x, -30], [foot, -4]], 3.8, coat)
    const body = curve([[-32, -34], [-34, -52], [-24, -62], [0, -62], [22, -64], [32, -54], [28, -36], [10, -27], [-16, -26]], true, 5)
    p.shape(coat, body, 2.3).inside(body, () => p.fill(C.white, curve([[-40, -34], [-24, -44], [-8, -38], [2, -50], [16, -46], [22, -34], [38, -40], [34, -20], [-36, -20]], true, 5), 0)).line(body, 2.3, ink, true)
    p.line(curve([[-31, -56], [-39, -62], [-38, -70]]), 6, ink).line(curve([[-31, -56], [-39, -62], [-38, -70]]), 3, coat)
    p.shape(coat, curve([[16, -58], [24, -82], [36, -88], [42, -76], [34, -52], [26, -46]], true, 5), 2.2)
    if (looks) p.at(34, -88, () => {
      for (const k of [-1, 1]) p.shape(coat, curve([[k * 6, -4], [k * 17, -8], [k * 21, -3], [k * 8, 2]], true, 4), 1.8).line(curve([[k * 3, -9], [k * 7, -22], [k * 13, -28]]), 6, ink).line(curve([[k * 3, -9], [k * 7, -22], [k * 13, -28]]), 3, '#d9b87f')
      p.shape(coat, curve([[-8, -8], [0, -12], [8, -8], [7, 4], [4, 15], [-4, 15], [-7, 4]], true, 5), 2)
      p.fill(C.white, curve([[-2, -10], [2, -10], [3, 6], [-3, 6]], true, 3), 0).line(curve([[0, 15], [1, 21], [-1, 27]]), 4)
      for (const k of [-1, 1]) p.dot(k * 4.4, -2, 3, C.white).dot(k * 4.4 - 0.6, -1.6, 1.6)
      p.shape(C.dark, oval(0, 9.6, 2, 2.4), 1)
    })
    else p.at(36, -88, () => {
      p.line(curve([[-2, -8], [-8, -20], [-18, -25]]), 6, ink).line(curve([[-2, -8], [-8, -20], [-18, -25]]), 3, '#d9b87f')
      p.shape(coat, curve([[-10, -4], [-4, -11], [6, -8], [20, 2], [21, 8], [14, 11], [2, 8], [-8, 8]], true, 5), 2)
      p.shape(coat, curve([[-6, -5], [-16, -2], [-18, 4], [-8, 3]], true, 4), 1.7).dot(5, -2, 1.8).line(curve([[13, 7], [16, 7.6], [19, 6]]), 1.4).line(curve([[8, 11], [8, 17], [5, 21]]), 3.6)
    })
  })
}

// The salt pans ----------------------------------------------------------------------------------

/** A drawing that may be laid wherever you like, also upside down. It is printed when it is first needed. */
const stamp = (w: number, h: number, under: number, draw: (p: Print) => void): ((g: CanvasRenderingContext2D, x: number, y: number, k: number, tall?: number, alpha?: number) => void) => {
  const px = 1.7
  let image: HTMLCanvasElement | undefined
  return (g, x, y, k, tall = Math.abs(k), alpha = 1) => {
    if (!image) {
      image = document.createElement('canvas')
      image.width = w * px
      image.height = (h + under) * px
      const own = image.getContext('2d')!
      own.scale(px, px)
      own.translate(w / 2, h)
      draw(new Print(own, px, w))
    }
    g.save()
    g.translate(x, y)
    g.scale(k, tall)
    g.globalAlpha *= alpha
    g.drawImage(image, -w / 2, -h, w, h + under)
    g.restore()
  }
}

/** Wrapped up to the eyes, two baskets of salt on a pole, a quick short step so that the pole swings: they are nearly all women. */
const carrier = (step: 0 | 1, coat: string, scarf: string) => stamp(236, 172, 6, (p) => {
  const dip = step ? 5 : 0
  for (const [knee, foot] of (step ? [[[10, -26], [2, -2]], [[-6, -28], [-12, -3]]] : [[[12, -30], [19, -3]], [[-4, -26], [-19, -5]]]) as [Pt, Pt][]) {
    limb(p, C.skin, 7, [[0, -48], knee, foot])
    p.shape(C.skin, oval(foot[0] + 4, foot[1], 7, 3), 1.6)
  }
  p.shape(C.dark, curve([[-12, -36], [-11, -76], [10, -76], [15, -58], [14, -34], [2, -44]], true, 4), 2.1)
  p.shape(coat, curve([[-12, -62], [-13, -96], [-5, -112], [8, -112], [14, -94], [13, -62]], true), 2.3)
  // The pole, and what hangs from it.
  const pole = curve([[-88, -102 + dip], [-44, -112], [2, -115], [48, -112], [90, -102 + dip]], false, 6)
  for (const x of [-86, 88]) {
    p.lines([[[x, -102 + dip], [x - 15, -56 + dip]], [[x, -102 + dip], [x + 15, -56 + dip]]], 1.5)
    p.shape('#fffaf0', curve([[x - 18, -54 + dip], [x - 9, -64 + dip], [x, -70 + dip], [x + 9, -64 + dip], [x + 18, -54 + dip]], false, 4), 1.8)
    p.shape(C.ochre, curve([[x - 21, -56 + dip], [x - 13, -43 + dip], [x + 13, -43 + dip], [x + 21, -56 + dip]], true, 4), 2)
  }
  p.line(pole, 6.6).line(pole, 3.2, '#d6a052')
  limb(p, coat, 7, [[6, -104], [22, -96], [32, -110]])
  p.shape(C.skin, oval(33, -112, 4), 1.5)
  p.shape(C.skin, oval(3, -126, 11, 12), 2)
  p.shape(scarf, curve([[-10, -134], [-12, -116], [-4, -108], [12, -112], [15, -124], [4, -125]], true), 1.8).dot(9, -129, 1.6)
  hat(p, 3, -133, 31, 0.03)
})
const CARRIERS = ([['#b8433a', '#f0d9a8'], [C.blue, '#d98b7a'], ['#6f7f4a', '#f4ead2'], ['#7a4a63', '#e9c36a']] as const).map(([coat, scarf]) => [carrier(0, coat, scarf), carrier(1, coat, scarf)] as const)
const SOMEBODY = stamp(200, 160, 6, (p) => hooded(p))

/** Always the same number for the same pan. */
const hash = (i: number, j = 0): number => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Stilts: black and white, on two pink straws. They walk through the sky here and pick things out of it. */
const STILTS = [0, 1].map((dips) => stamp(70, 62, 4, (p) => {
  p.lines([[[-3, -28], [-6, -14], [-3, 0]], [[3, -28], [6, -15], [9, -1]]], 2.6, '#d9705f')
  if (dips) p.shape(C.white, curve([[-14, -32], [2, -38], [14, -32], [22, -16], [26, -12], [22, -9], [15, -18], [4, -26], [-8, -26]], true, 5), 1.7).line([[25, -10], [31, 0]], 1.8)
  else p.shape(C.white, curve([[-14, -31], [0, -38], [10, -38], [12, -52], [18, -57], [23, -53], [18, -48], [18, -36], [10, -27], [-6, -26]], true, 5), 1.7).line([[22, -53], [33, -50]], 1.8).dot(18.6, -53.6, 1.2)
  p.shape(C.dark, curve([[-24, -30], [-12, -36], [4, -36], [7, -31], [-4, -28]], true, 4), 1.6)
}))

/** Mud walls lie across at these depths, and every PAN metres one runs away from you. They all run to one point. */
const ROWS = [1.247, 1.36, 1.53, 1.78, 2.12, 2.6, 3.24, 4.1] as const
const PAN = 2.5
/**
 * Where the salt stands, row by row: `c` cones in the water, `d` a pan that has dried out white, and never where people walk, for it gives no
 * picture of them. All others have nothing to do but to shine.
 */
const SALT = ['       ', 'c  c d ', ' c  c  ', '     c ', '  c   d', '    c  ', 'c  c   '] as const

/** Every pan holds a piece of the sky, the hill, and whoever walks past. Below the road, by the hour, for nothing. */
function pans(f: Field): void {
  const { g, w, time } = f
  const s = f.m(1)
  const [from, to] = [f.at - w / 2 / f.m(1.2) - 1, f.at + w / 2 / f.m(1.2) + 1]
  const [first, last] = [Math.floor(from / PAN), Math.ceil(to / PAN)]
  const rows = ROWS.slice(0, -1).map((d, j) => ({ j, d, next: ROWS[j + 1]! })).filter(({ d }) => f.y(d) < f.foot)
  const kind = (i: number, j: number): string => SALT[j]![((i % 7) + 7) % 7]!
  const each = (what: (i: number, j: number, d: number, next: number) => void): void => {
    for (const { j, d, next } of rows) for (let i = first; i < last; i++) what(i, j, d, next)
  }
  const quad = (i: number, d0: number, d1: number): void => {
    g.moveTo(f.x(i * PAN, d0), f.y(d0))
    g.lineTo(f.x((i + 1) * PAN, d0), f.y(d0))
    g.lineTo(f.x((i + 1) * PAN, d1), f.y(d1))
    g.lineTo(f.x(i * PAN, d1), f.y(d1))
    g.closePath()
  }
  // The brine has a colour of its own in every pan, and some have dried out white.
  for (const [colour, alpha, wanted] of [['#ffe2a8', 0.3, 0], ['#f2a58c', 0.22, 1], ['#1f7389', 0.2, 2], ['#ffffff', 0.12, 3]] as const) {
    g.fillStyle = colour
    g.globalAlpha = alpha
    g.beginPath()
    each((i, j, d, next) => { if (Math.floor(hash(i, j + 40) * 5) === wanted) quad(i, d, next) })
    g.fill()
  }
  g.globalAlpha = 1
  g.fillStyle = '#fff3dc'
  g.beginPath()
  each((i, j, d, next) => { if (kind(i, j) === 'd') quad(i, d, next) })
  g.fill()

  // What stands in the water stands in it twice.
  const cones: { x: number; y: number; h: number; j: number; dry: boolean }[] = []
  each((i, j, d, next) => {
    if (kind(i, j) === ' ') return
    const foot = d + (next - d) * 0.66
    for (let k = 0; k < 4; k++) if (i !== 10 || j !== 1 || k !== 2) cones.push({ dry: kind(i, j) === 'd', x: f.x((i + 0.17 + k * 0.22) * PAN, foot), y: f.y(foot), h: ((j === 1 ? 0.22 : 0.28) + 0.05 * hash(i * 4 + k, j)) * f.m(foot), j })
  })
  const cone = (x: number, y: number, h: number, up: number): void => {
    g.moveTo(x - h * 0.66, y)
    g.quadraticCurveTo(x - h * 0.24, y - h * 0.5 * up, x, y - h * up)
    g.quadraticCurveTo(x + h * 0.26, y - h * 0.5 * up, x + h * 0.66, y)
    g.quadraticCurveTo(x, y + h * 0.12 * up, x - h * 0.66, y)
  }
  const dark = (x: number, y: number, h: number, up: number): void => {
    g.moveTo(x, y - h * up)
    g.quadraticCurveTo(x + h * 0.14, y - h * 0.6 * up, x + h * 0.02, y - h * 0.4 * up)
    g.quadraticCurveTo(x - h * 0.04, y - h * 0.16 * up, x + h * 0.16, y + h * 0.05 * up)
    g.quadraticCurveTo(x + h * 0.4, y + h * 0.05 * up, x + h * 0.66, y)
    g.quadraticCurveTo(x + h * 0.26, y - h * 0.5 * up, x, y - h * up)
  }
  const heaps = (list: typeof cones, up: number, light: string, shade: string): void => {
    for (const [colour, shape] of [[light, cone], [shade, dark]] as const) {
      g.fillStyle = colour
      g.beginPath()
      for (const c of list) shape(c.x, c.y, c.h, up)
      g.fill()
    }
  }
  g.globalAlpha = 0.6
  heaps(cones.filter((c) => !c.dry), -0.8, '#fff6e2', '#86a9ab')
  g.globalAlpha = 1
  g.fillStyle = '#d9cfae'
  g.beginPath()
  for (const { x, y, h } of cones.filter((c) => c.dry)) {
    g.moveTo(x - h * 0.3, y + h * 0.06)
    g.quadraticCurveTo(x + h * 0.9, y - h * 0.3, x + h * 1.5, y - h * 0.16)
    g.quadraticCurveTo(x + h * 0.9, y + h * 0.12, x - h * 0.3, y + h * 0.06)
  }
  g.fill()

  // One file of carriers goes left at the back, one goes right in front, birds in between. And somebody has parked where a heap should be.
  const figures: { x: number; y: number; d: number; k: number; left: boolean; draw: (typeof SOMEBODY) }[] = [{ x: f.x(26.53, 1.47), y: f.y(1.47), d: 1.47, k: (0.21 * s) / 100, left: true, draw: SOMEBODY }]
  for (const [d, size, gap, speed] of [[1.69, 0.42, 6.4, -0.42], [2.93, 0.98, 9.5, 0.42]] as const) {
    if (f.y(d) - 1.7 * size * s > f.foot) continue
    const gone = time * speed
    for (let i = Math.ceil((from - gone) / gap); i <= (to - gone) / gap; i++) {
      const at = i * gap + gone + hash(i, 7) * 2
      figures.push({ x: f.x(at, d), y: f.y(d), d, k: (size * s) / 100, left: speed < 0, draw: CARRIERS[Math.floor(hash(i, 9) * 4)]![Math.floor(time * 3.4 + i * 0.37) % 2]! })
    }
  }
  for (const [at, d, n] of [[12, 1.9, 0], [13.1, 1.85, 1], [38, 1.86, 2], [39.4, 1.91, 3], [40.1, 1.84, 4]] as const) {
    if (at > from && at < to) figures.push({ x: f.x(at, d), y: f.y(d), d, k: (0.72 * s) / 100, left: n % 2 > 0, draw: STILTS[Math.sin(time * 0.9 + n * 1.9) > 0.25 ? 1 : 0]! })
  }
  for (const q of figures) q.draw(g, q.x, q.y, q.left ? -q.k : q.k, -q.k * 0.8, 0.6)

  // The walls, trodden by hand and foot, wet and dark where they touch the water, with a crust of salt along the edge.
  const across = (shift: number, thick: number): void => {
    for (const { d } of rows.slice(1)) {
      const y = f.y(d) + shift
      const line = (k: number): void => {
        for (let q = 0; q <= 30; q++) {
          const x = -20 + ((w + 40) * (k > 0 ? 30 - q : q)) / 30
          g.lineTo(x, y - k * thick * f.m(d) * (0.5 + 0.16 * Math.sin((f.at + (x - w / 2) / f.m(d)) * 3.1 + d * 9 + k)))
        }
      }
      g.moveTo(-20, y)
      line(-1)
      line(1)
      g.closePath()
    }
  }
  const deep = [...ROWS.filter((d) => f.y(d) < f.foot + 80)]
  const along = (shift: number, thick: number): void => {
    for (let i = first; i <= last; i++) {
      const edge = (d: number, k: number): void => g[d === deep[0] && k > 0 ? 'moveTo' : 'lineTo'](f.x(i * PAN + Math.sin(i * 5 + d * 7) * 0.025, d) + k * f.m(d) * thick * 0.5 + shift, f.y(d))
      for (const d of deep) edge(d, 1)
      for (const d of [...deep].reverse()) edge(d, -1)
      g.closePath()
    }
  }
  for (const [colour, alpha, down, aside, thin] of [['#54502f', 0.5, 0.036, 0.036, 1], ['#fff6e2', 1, 0.014, 0, 1], ['#a07c48', 1, 0, 0, 1], ['#cda96a', 1, -0.012, -0.018, 0.56]] as const) {
    g.fillStyle = colour
    g.globalAlpha = alpha
    if (aside || !down) {
      g.beginPath()
      along(aside * s, 0.1 * thin)
      g.fill()
    }
    g.beginPath()
    across(down * s, 0.06 * thin)
    g.fill()
  }
  g.globalAlpha = 1

  for (const { j, d, next } of rows) {
    for (const q of figures) if (q.draw === SOMEBODY && q.d >= d && q.d < next) q.draw(g, q.x, q.y, -q.k, q.k)
    heaps(cones.filter((c) => c.j === j), 1, '#fffaf0', '#b9c9c6')
    for (const q of figures) if (q.draw !== SOMEBODY && q.d >= d && q.d < next) q.draw(g, q.x, q.y, q.left ? -q.k : q.k)
  }
}

const cuts: Record<string, Cut> = {
  cloud: {
    // Not a drop in them. They are only there to be looked at.
    w: 560, h: 60, under: 20, sharp: 0.5,
    draw(p) {
      p.lens(-40, -8, 460, 9, '#f3c79a', 0.6).lens(60, -20, 320, 8, '#ffe9c2', 0.75).lens(-120, -25, 190, 5, '#ffe9c2', 0.6).lens(130, 0, 230, 5, '#ffe9c2', 0.5).lens(-150, 4, 170, 4, '#f3c79a', 0.5)
    },
  },
  range1: {
    w: 1500, h: 150, sharp: 0.4,
    draw: (p) => p.wash([[0, '#dcbf9f'], [0.55, '#e6c9a0'], [1, '#ffdf9f00']], curve([[-750, 0], [-640, -46], [-540, -96], [-450, -120], [-340, -104], [-250, -66], [-150, -58], [-40, -92], [60, -136], [150, -128], [260, -84], [370, -70], [480, -104], [580, -92], [680, -40], [750, 0]], false, 8)),
  },
  range2: {
    w: 1100, h: 100, sharp: 0.4,
    draw: (p) => p.wash([[0, '#cbab8c'], [0.6, '#d9ba92'], [1, '#f2cf9500']], curve([[-550, 0], [-460, -30], [-370, -72], [-290, -86], [-200, -60], [-90, -40], [20, -54], [120, -82], [230, -94], [330, -62], [430, -34], [550, 0]], false, 8)),
  },
  mast: { w: 14, h: 130, under: 2, draw: (p) => p.fill('#fffaf0', [[-2.4, 0], [-1.3, -128], [1.3, -128], [2.4, 0]], 0).fill('#cfd6cd', [[0.4, 0], [0.2, -128], [1.3, -128], [2.4, 0]], 0) },
  rotor: {
    // Three blades, and a wind that never stops. One turn takes six seconds.
    w: 156, h: 78, under: 78,
    draw(p) {
      for (let i = 0; i < 3; i++) p.at(0, 0, () => p.fill('#fffaf0', [[-1.6, 0], [-3.4, -14], [-0.6, -76], [1, -76], [2, -10], [1.6, 0]], 0), (i * Math.PI * 2) / 3)
      p.fill('#fffaf0', oval(0, 0, 3.6), 0)
    },
  },
  temple: {
    w: 1290, h: 376, under: 4,
    draw(p) {
      p.wash([[0, '#dba75f'], [1, '#cf9b55']], HILL)
      p.block('#b27a43', [...curve([[132, -128], [168, -100], [128, -70], [172, -42], [112, -18], [150, 0]], false, 6), [640, 0], ...HILL.filter(([x]) => x > 132).reverse()], 0.4)
      for (const [x, y, r] of [[-390, -44, 17], [-364, -40, 11], [-300, -76, 13], [-268, -58, 22], [-236, -52, 13], [-180, -22, 12], [96, -34, 12], [228, -78, 16], [252, -66, 10], [330, -46, 20], [360, -40, 12], [214, -30, 11]] as const) boulder(p, x, y, r)
      for (const [x, y, r] of [[-330, -62, 9], [-214, -84, 8], [-140, -56, 10], [-200, -30, 8], [30, -78, 7], [74, -100, 8], [60, -22, 10], [196, -96, 8], [280, -40, 11], [410, -30, 9], [-450, -24, 9], [160, -16, 9]] as const) thorn(p, x, y, r)
      for (const [x, y, r] of [[-416, -20, 12], [-112, -40, 9], [306, -30, 11], [46, -56, 8]] as const) pear(p, x, y, r)
      for (const [x, y, w] of [[-330, -30, 90], [-250, -94, 60], [-160, -76, 80], [70, -48, 70], [20, -112, 50], [-420, -14, 80], [100, -14, 60], [270, -22, 60]] as const) p.line(curve([[x - w / 2, y + 4], [x - w * 0.1, y - 1], [x + w * 0.14, y + 2], [x + w / 2, y + 5]]), 1.2, '#bb8644')
      // Steps, the same number for everybody.
      const side = (k: number): Pt[] => STEPS.map(([x, y]): Pt => [x + k * (21 + y * 0.075), y])
      p.fill('#e9c88f', [...side(-1), ...side(1).reverse()], 0)
      for (let i = 1; i < STEPS.length; i++) {
        const [x, y] = STEPS[i]!
        const k = 21 + y * 0.075
        p.line([[x - k, y], [x + k, y]], 1.1, '#a87a48')
      }
      // A low wall goes round the top.
      const low: Path = HILL.filter(([x]) => x > -236 && x < 206)
      p.at(-142, -127, () => fireTower(p))
      p.at(0, -131, () => mainTower(p), 0, 0.84)
      p.at(126, -128, () => gateTower(p), 0, 0.82)
      for (const part of [low.filter(([x]) => x < -40), low.filter(([x]) => x > 14)]) {
        p.fill('#b9643a', [...part.map(([x, y]): Pt => [x, y - 7]), ...part.slice().reverse().map(([x, y]): Pt => [x, y + 5])], 0)
        p.line(part.map(([x, y]): Pt => [x, y - 7]), 1.5, SUN)
      }
      p.inside(HILL, () => p.wash([[0, '#ecc98000'], [1, '#ecc980']], rect(-645, -46, 1290, 50), undefined, undefined, 0))
    },
  },
  neem: {
    // Neem: brought here because it lives on nothing. It gives shade, as much of it as there is.
    w: 236, h: 136, under: 8,
    draw(p) {
      p.fill('#b98848', curve([[-20, 0], [40, -5], [112, -4], [96, 4], [20, 6]], true, 5), 0)
      p.at(-12, 0, () => tree(p, 128, { trunk: '#7a5434', shade: '#5f6b38', leaf: '#7d8a48', lit: '#a6ad5e', ink: '#3a2015', width: 1.4, seed: 4, broad: 1.2, sun: -1 }), -0.05)
    },
  },
  vines: {
    // Grapes, where it rains on fifty days of the year. That took somebody stubborn.
    w: 600, h: 84, under: 6,
    draw(p) {
      const ink = '#3a2015'
      p.fill('#b98848', curve([[-240, 0], [0, -4], [262, -3], [240, 4], [-200, 5]], true, 5), 0)
      for (let i = 0; i < 9; i++) p.line([[-236 + i * 59, 1], [-238 + i * 59, -56]], 4.6, ink).line([[-236 + i * 59, 1], [-238 + i * 59, -56]], 2.2, '#9a7347')
      const top: Pt[] = [[-256, -46]]
      for (let x = -254, i = 0; x < 250; i++) {
        const [w, up] = [12 + ((i * 5) % 7) * 1.9, 6 + ((i * 3) % 5) * 1.6]
        for (let q = 0; q < 6; q++) top.push([x + (w * q) / 5, -58 - Math.sin((q / 5) * Math.PI) * up])
        x += w
      }
      top.push([260, -46])
      p.shape('#66803f', [...top, [190, -43], [120, -46], [40, -43], [-40, -46], [-120, -43], [-190, -46]], 1.4, ink)
      p.fill('#8fa552', [...top.slice(1, -1).map(([x, y]): Pt => [x, y + 0.8]), [246, -56], [120, -54], [0, -57], [-120, -54], [-246, -57]], 0)
      for (let i = 0; i < 26; i++) p.line(curve([[-244 + i * 19.4, -52 - (i % 3) * 3], [-239 + i * 19.4, -56 - (i % 3) * 3], [-233 + i * 19.4, -52 - (i % 3) * 3]]), 1, '#4c6330')
      for (let i = 0; i < 21; i++) {
        const [x, y] = [-232 + i * 23, -43 + (i % 3) * 3]
        p.fill(i % 4 ? '#6a3a5e' : '#a9b95c', curve([[x - 5, y - 3], [x + 5, y - 3], [x + 4, y + 6], [x, y + 13], [x - 4, y + 6]], true, 4), 0)
      }
    },
  },
  heaps: {
    // Last month's salt, waiting for a lorry. From far off people take it for snow, once.
    w: 430, h: 92, under: 6,
    draw(p) {
      const line = curve([[-200, 0], [-168, -34], [-130, -62], [-104, -68], [-70, -50], [-40, -40], [0, -62], [34, -80], [66, -72], [104, -44], [140, -36], [170, -20], [200, 0]], false, 7)
      p.fill('#b98848', curve([[-190, 0], [60, -5], [208, -3], [150, 5], [-120, 5]], true, 5), 0)
      p.fill('#fff6e2', line, 0)
      for (const e of [[[-104, -68], [-96, -46], [-108, -28], [-88, 0], [-20, 0], [-44, -39], [-70, -50]], [[34, -80], [46, -56], [26, -34], [48, 0], [200, 0], [170, -20], [140, -36], [104, -44], [66, -72]]] as Pt[][]) p.fill('#c9d2c8', curve(e, true, 5), 0)
      // Two men and a ladder.
      for (const [x, y, c] of [[-20, -52, C.blue], [128, 0, C.red]] as const) p.lines([[[x - 2, y], [x, y - 9]], [[x + 3, y], [x, y - 9]]], 2.4, '#3a2015').line([[x, y - 8], [x + 1, y - 17]], 6, c).shape(STRAW, [[x - 6, y - 20], [x + 1, y - 26], [x + 8, y - 20]], 1.2, '#3a2015')
      p.lines([[[74, 0], [52, -70]], [[82, 0], [60, -70]]], 1.8, '#7a5434')
      for (let i = 1; i < 8; i++) p.line([[74 - i * 2.75, -i * 8.75], [82 - i * 2.75, -i * 8.75]], 1.4, '#7a5434')
    },
  },
  grapes: {
    w: 380, h: 236, under: 10,
    draw(p) {
      p.fill('#b98848', curve([[-120, 0], [0, -4], [172, -4], [160, 6], [0, 9]], true, 5), 0)
      for (const x of [-120, 126]) p.line([[x, 0], [x, -166]], 6.6).line([[x, 0], [x, -166]], 3.6, C.brown)
      // Palm leaves on top, and nailed to them the reason to stop.
      const roof = curve([[-158, -140], [-136, -166], [-60, -180], [40, -182], [134, -170], [162, -142], [140, -146], [118, -139], [92, -147], [66, -140], [38, -148], [8, -141], [-22, -148], [-52, -140], [-82, -147], [-110, -139], [-134, -146]], true, 3)
      p.shape('#d1a765', roof, 2.3)
      for (let i = 0; i < 14; i++) p.line([[-134 + i * 20, -168 - Math.sin((i / 13) * Math.PI) * 9], [-142 + i * 21.6, -146]], 1.2, '#9a7440')
      p.shape(C.white, rect(-136, -230, 276, 42, 3), 2.6).text('NHO NINH THUẬN', 2, -208, 30, '#6a2f5e', undefined, 900)
      // A curtain of grapes.
      p.line([[-120, -134], [126, -134]], 3)
      for (let i = 0; i < 8; i++) {
        const [x, y, long, c] = [-96 + i * 28, -132, 32 + ((i * 13) % 11), i % 3 === 1 ? '#a9b95c' : '#6a2f5e']
        p.line([[x, y - 2], [x, y + 6]], 1.8)
        p.shape(c, curve([[x - 11, y + 8], [x - 6, y + 3], [x, y + 5], [x + 7, y + 3], [x + 11, y + 9], [x + 10, y + 18], [x + 6, y + long * 0.7], [x + 1, y + long], [x - 5, y + long * 0.76], [x - 10, y + 19]], true, 4), 1.9)
        const light = blend(c, C.white, 0.4)
        for (const [dx, dy] of [[-5, 10], [3, 9], [-2, 17], [5, 17], [0, 25]] as const) p.dot(x + dx, y + dy, 2.2, light)
      }
      // The table: green jujubes that are sold as apples, and last year's grapes in bottles.
      p.shape(C.brown, rect(-20, -66, 140, 9, 1), 2.1)
      for (const x of [-10, 108]) p.line([[x, -57], [x, 0]], 5.4).line([[x, -57], [x, 0]], 2.8, C.brown)
      p.shape(C.ochre, curve([[-14, -80], [46, -80], [40, -66], [-8, -66]], true, 3), 2)
      for (const [x, y] of [[-6, -83], [6, -84], [18, -84], [30, -84], [40, -83], [0, -91], [12, -92], [24, -92], [34, -91], [8, -99], [20, -100], [28, -98]] as const) p.shape('#b9c65a', oval(x, y, 6.6), 1.4)
      for (const x of [62, 78, 94]) p.shape('#5e2b3f', curve([[x - 6, -66], [x - 6, -84], [x - 2.6, -90], [x - 2.6, -98], [x + 2.6, -98], [x + 2.6, -90], [x + 6, -84], [x + 6, -66]], true, 3), 1.7).fill(C.paper, rect(x - 5, -80, 10, 8, 0), 0)
      p.shape(C.white, rect(-16, -52, 62, 22, 2), 1.7).text('TÁO XANH', 15, -40.4, 12.6, C.green).shape(C.white, rect(54, -52, 54, 22, 2), 1.7).text('MẬT NHO', 81, -40.4, 12.6, '#6a2f5e')
    },
  },
  seller0: { w: 114, h: 170, under: 4, draw: (p) => seller(p, false) },
  seller1: { w: 130, h: 170, under: 4, draw: (p) => seller(p, true) },
  salt: {
    // Whoever buys salt on the first day of the year will not go short until the last. So everybody buys salt.
    w: 276, h: 162, under: 10,
    draw(p) {
      p.fill('#b98848', curve([[-100, 0], [0, -4], [128, -4], [110, 6], [0, 9]], true, 5), 0)
      p.line([[-96, 0], [-96, -128]], 5.6).line([[-96, 0], [-96, -128]], 2.8, C.brown).line([[96, 0], [96, -128]], 5.6).line([[96, 0], [96, -128]], 2.8, C.brown)
      p.shape(C.white, rect(-116, -158, 232, 56, 3), 2.6).text('MUỐI HẠT', 0, -137, 27, C.blue, undefined, 900).text('ĐẦU NĂM MUA MUỐI', 0, -113, 14, C.red)
      for (const [x, k] of [[-58, 1], [0, 1.12], [58, 0.94]] as const) p.at(x, 0, () => {
        p.shape('#fffaf0', curve([[-20, -44], [-9, -58], [0, -68], [10, -58], [20, -44]], false, 4), 2).fill('#b9c9c6', curve([[2, -46], [6, -56], [1, -66], [10, -57], [19, -46]], true, 4), 0)
        p.shape('#e3cfa0', curve([[-25, 0], [-28, -22], [-22, -44], [0, -40], [22, -44], [28, -22], [25, 0]], true, 5), 2.3)
        p.shape('#cdb27c', curve([[-24, -40], [-22, -49], [0, -45], [22, -49], [25, -40], [0, -36]], true, 4), 1.9).lines([[[-14, -30], [-16, -8]], [[8, -28], [10, -10]]], 1.1, '#a48a55')
      }, 0, k)
    },
  },
  shade: {
    // The one who is supposed to be watching them.
    w: 426, h: 244, under: 10,
    draw(p) {
      p.fill('#b98848', curve([[-60, 0], [60, -5], [200, -5], [180, 5], [0, 9], [-120, 6]], true, 5), 0)
      p.at(-22, 0, () => tree(p, 232, { shade: '#4f6238', leaf: '#76874a', lit: '#a3aa5c', seed: 9, broad: 1.7, sun: -1 }), -0.03)
      // He lies against the trunk with his hat over his face.
      p.at(12, 0, () => {
        limb(p, C.dark, 10, [[14, -9], [48, -34], [76, -4]])
        limb(p, C.dark, 10, [[12, -6], [52, -12], [94, -6]])
        p.shape(C.skin, curve([[90, -10], [96, -22], [102, -20], [101, -4], [90, -2]], true, 4), 1.7).shape(C.skin, oval(83, -3, 8, 3.4), 1.7)
        p.shape(C.blue, curve([[-24, -44], [-8, -52], [12, -30], [22, -8], [4, 0], [-14, -4]], true), 2.3)
        limb(p, C.blue, 7, [[-6, -42], [16, -32], [26, -22]])
        p.shape(C.skin, oval(28, -20, 4.2), 1.5)
        p.shape(C.skin, oval(-26, -58, 11, 11.6), 2)
        hat(p, -22, -60, 25, 0.92)
        p.line([[-52, 2], [-66, -104]], 4.6).line([[-52, 2], [-66, -104]], 2, C.ochre)
      })
      p.shape(C.red, oval(128, -2, 10, 3.6), 1.6).shape(C.red, oval(144, 1, 10, 3.6), 1.6)
    },
  },
  girl0: { w: 80, h: 104, under: 4, draw: (p) => girl(p, false) },
  girl1: { w: 80, h: 150, under: 4, draw: (p) => girl(p, true) },
  rider0: { w: 238, h: 204, under: 10, draw: (p) => hopeful(p, false) },
  rider1: { w: 238, h: 204, under: 10, draw: (p) => hopeful(p, true) },
  pears: {
    w: 162, h: 104, under: 8,
    draw(p) {
      p.fill('#b98848', curve([[-40, 0], [20, -3], [76, -3], [60, 5], [-30, 6]], true, 4), 0)
      for (const [x, y, r, a, c] of [[-20, -20, 20, -0.2, C.green], [22, -18, 18, 0.3, C.leaf], [2, -30, 22, 0, C.green], [-40, -48, 16, -0.6, C.leaf], [-10, -66, 17, -0.15, C.green], [36, -50, 17, 0.5, C.green], [54, -76, 13, 0.6, '#87a05a'], [14, -82, 12, 0.3, '#87a05a'], [-52, -74, 11, -0.3, C.green]] as const) p.at(x, y, () => {
        p.shape(c, oval(0, 0, r * 0.78, r), 2)
        for (const [dx, dy] of [[-0.3, -0.4], [0.25, -0.5], [0, 0], [-0.35, 0.35], [0.35, 0.3]] as const) p.line([[dx * r - 1.4, dy * r - 1.4], [dx * r + 1.4, dy * r + 1.4]], 1.1, C.paper)
      }, a)
      for (const [x, y] of [[-14, -87], [58, -92], [44, -88], [-58, -87], [18, -97]] as const) p.shape('#c9503a', oval(x, y, 4, 5.4), 1.4)
    },
  },
  dry: {
    w: 64, h: 36, under: 6,
    draw(p) {
      for (let i = 0; i < 10; i++) p.line(curve([[-13 + i * 2.8, 3], [-12 + i * 2.6 - 3, -11 - p.random() * 8], [-24 + i * 4.6, -18 - p.random() * 14]]), 2, i % 3 ? '#a98a45' : '#8a6d34')
    },
  },
  ewe0: { w: 224, h: 92, under: 8, draw: (p) => beast(p, EWE, false) },
  ewe1: { w: 224, h: 112, under: 8, draw: (p) => beast(p, EWE, true) },
  tan0: { w: 224, h: 92, under: 8, draw: (p) => beast(p, TAN, false) },
  tan1: { w: 224, h: 112, under: 8, draw: (p) => beast(p, TAN, true) },
  goat0: { w: 224, h: 92, under: 8, draw: (p) => beast(p, GOAT, false) },
  goat1: { w: 224, h: 124, under: 8, draw: (p) => beast(p, GOAT, true) },
}

/** A family on its way up, seen from behind: long closed dresses with a woven sash, and on the head a tray of fruit under a cloth. */
const PILGRIMS = ([['#fffaf0', '#c8402a', '#d9a53c'], ['#cfe0dc', '#7a4a63', ''], ['#fffaf0', '#2f6483', '#c8402a'], ['#f0c9a8', '#8a3a2a', '']] as const).map(([dress, sash, cloth], i) => stamp(40, 78, 3, (p) => {
  const small = i === 3 ? 0.72 : 1
  p.at(0, 0, () => {
    p.shape(dress, curve([[-11, 0], [-9, -18], [-6, -34], [-7, -46], [0, -49], [7, -46], [6, -34], [9, -18], [11, 0], [0, 2]], true, 5), 1.7, KEY)
    p.line([[-6, -45], [6, -31]], 3, sash).line([[-6, -31], [6, -31]], 2.6, sash)
    if (cloth) p.lines([[[-7, -45], [-13, -52], [-9, -62]], [[7, -45], [13, -52], [9, -62]]], 3.6, KEY).lines([[[-7, -45], [-13, -52], [-9, -62]], [[7, -45], [13, -52], [9, -62]]], 1.8, dress)
    p.shape(i === 1 ? C.black : dress, oval(0, -54, 5.6, 6), 1.6, KEY)
    if (cloth) p.shape(cloth, curve([[-12, -61], [-8, -69], [0, -73], [8, -69], [12, -61]], true, 4), 1.6, KEY).line([[-13, -61], [13, -61]], 2.6, KEY)
  }, 0, small)
}))
/** They go up as you ride past, a few steps, and when you stop they rest. The small one goes by the hand. */
const pilgrims = ({ g, past }: Live): void => {
  for (const [who, on, aside] of [[0, 0.8, -3], [1, 0.62, 5], [3, 0.612, -5.5], [2, 0.43, -2]] as const) {
    const t = Math.max(0.06, Math.min(0.97, on + past * 0.006)) * (STEPS.length - 1)
    const [[x0, y0], [x1, y1]] = [STEPS[Math.floor(t)]!, STEPS[Math.ceil(t)]!]
    const k = 0.29 - (t / STEPS.length) * 0.05
    PILGRIMS[who]!(g, x0 + (x1 - x0) * (t % 1) + aside, y0 + (y1 - y0) * (t % 1), k)
  }
}

/** He had it on a moment ago. */
const RUNNER = [0, 1].map((step) => stamp(110, 124, 6, (p) => {
  const ink = '#3a2015'
  for (const path of (step ? [[[0, -44], [20, -34], [26, -14]], [[-2, -44], [-14, -22], [-34, -16]]] : [[[0, -44], [14, -24], [4, -2]], [[-2, -44], [-6, -20], [-26, -4]]]) as Path[]) limb(p, '#6b4a30', 7, path, 1.4, ink)
  p.shape(C.blue, curve([[-10, -42], [-8, -72], [4, -80], [15, -72], [10, -42]], true), 1.6, ink)
  for (const [x, y] of [[36, -104], [42, -90]] as const) limb(p, C.skin, 4.6, [[8, -72], [26, -78], [x, y]], 1.4, ink)
  p.shape(C.skin, oval(14, -90, 9.6, 10), 1.6, ink).shape(C.black, curve([[4, -90], [5, -101], [16, -103], [23, -96], [12, -95]], true, 4), 1.2, ink)
  p.dot(19, -91, 1.5, ink).line([[17, -85], [21, -85]], 1.4, ink)
}))
/** A whirlwind goes to and fro over the plain, for it has all afternoon. It is wearing a hat. */
const whirl = ({ g, time }: Live): void => {
  const at = (t: number): number => Math.sin(t * 0.42) * 170 + Math.sin(t * 0.97) * 46
  const [x, man] = [at(time), at(time - 0.95)]
  const right = at(time - 0.9) > at(time - 1)
  RUNNER[Math.floor(time * 6) % 2]!(g, man, 0, right ? 1 : -1, 1)
  const sway = (i: number): number => x + Math.sin(time * 2.6 + i * 0.7) * (3 + i)
  const wide = (i: number): number => 6 + i * i * 0.95
  g.fillStyle = '#f3dba6'
  g.globalAlpha = 0.5
  g.beginPath()
  g.ellipse(x, -2, 34 + Math.sin(time * 5) * 4, 8, 0, 0, 7)
  g.moveTo(sway(0) - wide(0), -2)
  for (let i = 1; i < 8; i++) g.lineTo(sway(i) - wide(i), -i * 20)
  g.quadraticCurveTo(sway(8), -172, sway(7) + wide(7), -140)
  for (let i = 6; i >= 0; i--) g.lineTo(sway(i) + wide(i), -i * 20 - 2)
  g.fill()
  g.lineCap = 'round'
  for (const [colour, width, off] of [['#c79a58', 4, 3], ['#fdf0cc', 3.4, 0]] as const) {
    g.strokeStyle = colour
    g.lineWidth = width
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const [cx, cy, q] = [sway(i) + off, -5 - i * 20 + off, wide(i)]
      const turn = time * 7 + i * 1.7
      const long = 1.8 + (i % 3) * 0.7
      g.moveTo(cx + Math.cos(turn) * q, cy + Math.sin(turn) * q * 0.24)
      g.ellipse(cx, cy, q, q * 0.24, 0, turn, turn + long)
    }
    g.globalAlpha = 0.8
    g.stroke()
  }
  g.globalAlpha = 1
  const spin = time * 5
  g.save()
  g.translate(x + Math.cos(spin) * 44, -158 + Math.sin(spin) * 11)
  g.rotate(Math.sin(spin * 1.3) * 0.7)
  g.beginPath()
  g.moveTo(-24, 5)
  g.lineTo(0, -13)
  g.lineTo(24, 5)
  g.quadraticCurveTo(0, 11, -24, 5)
  g.fillStyle = STRAW
  g.fill()
  g.strokeStyle = '#3a2015'
  g.lineWidth = 2.4
  g.stroke()
  g.restore()
}

/** Swifts live in the tower, too. They come out when the sun gets low. */
const swifts = ({ g, time }: Live): void => {
  g.strokeStyle = KEY
  g.lineWidth = 1.3
  g.lineCap = 'round'
  g.beginPath()
  for (let i = 0; i < 7; i++) {
    const a = time * (0.34 + (i % 3) * 0.05) + i * 0.9
    const [x, y] = [Math.cos(a) * (112 + i * 10), -346 + Math.sin(a) * 22 + i * 4]
    const beat = Math.sin(time * 9 + i * 2) * 1.8
    g.moveTo(x - 5.4, y - 1 - beat)
    g.quadraticCurveTo(x - 2, y - 2.4, x, y)
    g.quadraticCurveTo(x + 2, y - 2.4, x + 5.4, y - 1 - beat)
  }
  g.stroke()
}

export const land: Land = {
  light: {
    sky: [[0, '#1a4d73'], [0.28, '#3a7da2'], [0.6, '#a9c8b4'], [1, HAZE]],
    haze: HAZE,
    tint: '#fff3dc',
    dark: 0,
  },
  cuts,
  plain: { wash: [[0, '#e7c27a'], [1, '#cfa259']], marks: 'sand', ink: '#c0995a' },
  bank: { deep: 28, wash: [[0, '#cfa968'], [1, '#a8864f']], marks: 'none', ink: '#8f7040' },
  near: { wash: [[0, '#ffe3ad'], [0.16, '#dfe2c4'], [0.36, '#9fcac4'], [0.7, '#4794a2'], [1, '#256a83']], marks: 'none', ink: '#fffaf0', level: true, mirror: 0.72, paint: pans },
  lay({ put, live, row, r }) {
    put('cloud', 25, 0.01, { dx: -3.1, up: 1.95 })
    put('cloud', 25, 0.01, { dx: 5.6, up: 2.5, flip: true, size: 1.15 })
    put('range1', 25, 0.012, { across: 0.02 })
    for (const [dx, up, size] of [[-6.5, 0.5, 0.86], [-4.6, 0.72, 1], [-2.7, 0.42, 0.8], [5.5, 0.62, 0.94], [7.1, 0.46, 0.82]] as const) {
      put('mast', 25, 0.016, { dx, up, size })
      put('rotor', 25, 0.017, { dx, up: up + 1.28 * size, size: size * 0.92, moves: 'spin', pace: 1.25 })
    }
    put('range2', 25, 0.02, { dx: -4.6 })
    put('range2', 25, 0.022, { dx: 5.2, flip: true, size: 0.9 })
    put('temple', 25, 0.03, { across: 0.12 })
    live(25, 0.03, pilgrims, { across: 0.12 })
    live(25, 0.03, swifts, { across: 0.12 })

    put('vines', -2, 0.3)
    put('vines', 6, 0.36, { size: 1.1 })
    put('neem', 29, 0.2, { size: 0.66 })
    put('neem', -12, 0.16, { size: 0.6, flip: true })
    put('neem', 57, 0.3, { size: 0.8 })
    put('heaps', 48, 0.34, { size: 0.8 })
    put('vines', 65, 0.36, { size: 1.1 })

    live(41, 0.46, whirl, { size: 0.5 })

    // The flock. It eats, and then it does not.
    for (let i = 0; i < 27; i++) {
      const at = 8 + i * 0.86 + r() * 0.6
      const depth = 0.5 + ((i * 4) % 9) * 0.028
      const who = i % 7 === 3 ? 'goat' : i % 4 === 1 ? 'tan' : 'ewe'
      const notices = -3.4 + r() * 2.4
      put(`${who}0`, at, depth, { size: 0.3 + depth * 0.34, when: [-99, notices] })
      put(`${who}1`, at, depth, { size: 0.3 + depth * 0.34, when: [notices, 99] })
    }

    put('pears', 1.5, 0.93)
    put('grapes', 9, 0.95)
    put('seller0', 7.4, 0.97, { when: [-99, -2] })
    put('seller1', 7.4, 0.97, { when: [-2, 99] })
    put('salt', 25.5, 0.95)
    put('girl0', 30, 0.97, { when: [-99, -1.2] })
    put('girl1', 30, 0.97, { when: [-1.2, 99] })
    put('shade', 34, 0.93)
    put('rider0', 36.6, 0.97, { when: [-99, -0.6] })
    put('rider1', 36.6, 0.97, { when: [-0.6, 99] })
    put('pears', 42.5, 0.92, { flip: true, size: 0.8 })
    put('pears', 49, 0.94)
    row(0, 50, 1.4, 3.6, (at) => put('dry', at, 0.98, { size: 0.7 + r() * 0.5, flip: r() < 0.5 }))
    row(0, 50, 1.2, 3, (at) => put('dry', at, 1.2, { size: 0.42, flip: r() < 0.5 }))
  },
}
