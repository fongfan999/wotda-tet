import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt, type Stops } from '../art/ink.ts'
import { leafy, tree } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'

/**
 * Saigon between six and seven, three days before Tết. The street still lies in the blue shade of the houses; the sun comes up behind us and has
 * only reached the towers. Everybody left early to beat the traffic. This is the traffic.
 */

const TINT = '#ffdcc8'
/** What to paint to see this colour in the light of that morning. */
const as = (seen: string): string => unmix(seen, TINT)
const HOR = '#ffcd95'
const HAZE = as(HOR)
/** The dark of this place: violet, never black. */
const KEY = as('#3a2a45')
const DUSK = as('#4a3a58')
const LIT = '#f0a987'
const SHADE = '#7b5f88'

/** A brush that starts in full colour at the top and dissolves in the haze of the horizon at its foot. */
const fading = (top: string, mid: string, thin = 0.8): Stops => [[0, as(top)], [0.4, as(mid)], [thin, as(blend(mid, HOR, 0.55))], [1, HAZE]]
const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** Many thin bars cut in one go, `n` of them: each from the first point to the second, `t` thick. */
const comb = (n: number, bar: (i: number) => readonly [Pt, Pt], t = 1, flat = false): Pt[] => {
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const [a, b] = bar(i)
    out.push(a, b, flat ? [b[0], b[1] + t] : [b[0] + t, b[1]], flat ? [a[0], a[1] + t] : [a[0] + t, a[1]])
    // Back along the first edge, so that nothing is filled between two bars.
    out.push(a)
  }
  for (let i = n - 1; i >= 0; i--) out.push(bar(i)[0])
  return out
}

// The far country: flat colours, no lines ------------------------------------------------------------

/** Roofs of a town that never ends, shoulder to shoulder, each its own height. Some have a stair hut on top, some an aerial. */
const roofs = (w: number, lo: number, hi: number, seed: number): Pt[] => {
  const r = rng(seed)
  const out: Pt[] = [[-w / 2, 2]]
  for (let x = -w / 2; x < w / 2;) {
    const [b, h, top] = [13 + r() * 26, lo + r() ** 2 * (hi - lo), r()]
    out.push([x, -h])
    if (top < 0.24) out.push([x + b * 0.2, -h], [x + b * 0.2, -h - 6], [x + b * 0.62, -h - 6], [x + b * 0.62, -h])
    else if (top < 0.36) out.push([x + b * 0.5, -h], [x + b * 0.5, -h - 13], [x + b * 0.5 + 1.3, -h - 13], [x + b * 0.5 + 1.3, -h])
    out.push([x + b, -h])
    x += b
  }
  out.push([w / 2, 2])
  return out
}

const town = (w: number, lo: number, hi: number, seed: number, colour: string): Cut => ({
  w, h: hi + 16, under: 4, sharp: 0.55,
  draw: (p) => p.wash([[0, as(colour)], [0.3, as(colour)], [1, HAZE]], roofs(w, lo, hi, seed), [0, -hi], [0, 0], 0),
})

const landmark: Cut = {
  // Landmark 81: a bundle of square tubes, cut off at different heights like bamboo. The sun reaches its tip some minutes before the street.
  w: 250, h: 378, under: 3,
  draw(p) {
    // The slabs at its foot, all of one height.
    for (let i = 0; i < 8; i++) {
      const [x, h] = [-121 + i * 30.4, 101 - (i % 3) * 3]
      p.wash(fading('#eab3a0', '#eab59b', 0.75), box(x, -h, 15.6, h + 2), [0, -h], [0, -6], 0)
      p.wash(fading('#b893a3', '#c89f9f', 0.75), box(x + 15.6, -h, 10.6, h + 2), [0, -h], [0, -6], 0)
    }
    p.wash([[0, as('#fff0cc')], [1, as('#ffd2a2')]], [[-3.4, -320], [-3.4, -338], [-1.3, -339], [0.2, -376], [0.6, -376], [1.2, -339], [1.2, -320]], [0, -376], [0, -320], 0)
    p.fill(as('#94709a'), box(1.2, -338, 3, 20), 0)
    for (const [x, w, h] of [[-37, 12, 140], [27, 11, 162], [-27, 13, 238], [17, 12, 252], [-17.6, 13, 298], [6, 13, 310], [-7, 15, 324]] as const) {
      const step = w * 0.58
      p.wash(fading('#ffd2a0', LIT), box(x, -h, step, h + 2), [0, -324], [0, -6], 0)
      p.wash(fading('#94709a', SHADE, 0.86), box(x + step, -h, w - step, h + 2), [0, -324], [0, -6], 0)
      p.fill(as('#fff0cf'), box(x, -h - 1.6, step, 2.6), 0).fill(as('#c096a8'), box(x + step, -h - 1.6, w - step, 2.6), 0)
      for (const k of [0.34, 0.68]) p.fill(as('#d88f80'), box(x + step * k, -h + 3, 0.8, h - 74), 0)
    }
    // Some people are up already.
    const r = rng(12)
    for (let i = 0; i < 26; i++) {
      const [x, y] = [-34 + Math.floor(r() * 12) * 6, -74 - Math.floor(r() * 30) * 7.4]
      if (Math.abs(x) * 5.4 - y < 306) p.fill(as('#ffeeb4'), box(x, y, 2.4, 3.4), 0)
    }
  },
}

const bitexco: Cut = {
  // A lotus bud, and the landing place for helicopters it holds out like a waiter with a tray.
  w: 96, h: 218, under: 3,
  draw(p) {
    const left: Pt[] = [[-16, 2], [-20.5, -44], [-21.5, -80], [-18.5, -124], [-11, -170], [-2, -202], [3, -213]]
    const right: Pt[] = [[3, -213], [8, -200], [14, -166], [19.5, -118], [21.5, -76], [20, -38], [17, 2]]
    const edge: Pt[] = [[3, -213], [4.5, -180], [0.5, -132], [5, -88], [2, -44], [4, 2]]
    p.wash(fading('#ffcc9c', LIT), [...curve(left), ...curve(right)], [0, -213], [0, -4], 0)
    p.wash(fading('#8a6892', SHADE, 0.86), [...curve(edge), ...curve(right).reverse()], [0, -213], [0, -4], 0)
    p.fill(as('#ffdcb4'), curve([[-7, -178], [-13, -130], [-15, -84], [-12.6, -84], [-10.6, -130], [-5, -176]], true, 4), 0)
    p.fill(as('#5f4672'), [[15, -142], [17, -150], [36, -156.5], [27, -157]], 0)
    p.fill(as('#77598a'), curve([[8, -158], [16, -154], [30, -152.8], [42, -155.4], [45, -158]], true, 4), 0).fill(as('#ffe9c8'), oval(26.5, -158.4, 18.5, 2.6), 0)
  },
}

/** Somebody small and far off, `t` tall, standing on (x, y). */
const soul = (p: Print, x: number, y: number, t: number, coat: string, { legs = KEY, hair = KEY, hat = '', sit = false } = {}): void => {
  const hip = y - t * (sit ? 0.3 : 0.46)
  if (sit) p.line([[x, hip], [x + t * 0.2, hip], [x + t * 0.2, y]], t * 0.11, legs)
  else for (const s of [-1, 1]) p.line([[x + s * t * 0.045, hip - 1], [x + s * t * 0.07, y]], t * 0.1, legs)
  p.fill(coat, curve([[x - t * 0.12, hip + t * 0.04], [x - t * 0.15, hip - t * 0.27], [x, hip - t * 0.36], [x + t * 0.15, hip - t * 0.27],
    [x + t * 0.12, hip + t * 0.04]], true, 3), 0)
  p.fill(C.skin, oval(x, hip - t * 0.44, t * 0.09, t * 0.105), 0)
  if (hat) p.fill(hat, [[x - t * 0.23, hip - t * 0.45], [x, hip - t * 0.65], [x + t * 0.23, hip - t * 0.45]], 0)
  else p.fill(hair, curve([[x - t * 0.1, hip - t * 0.43], [x - t * 0.09, hip - t * 0.55], [x + t * 0.03, hip - t * 0.58], [x + t * 0.1, hip - t * 0.49]], true, 3), 0)
}

const bars: Cut = {
  // The first cloud the sun gets hold of.
  w: 720, h: 86, under: 40, sharp: 0.42,
  draw(p) {
    for (const [x, y, w, h, c, a] of [[-60, -34, 560, 15, '#7d6489', 0.75], [70, -8, 470, 13, '#a87590', 0.8], [-140, 12, 330, 8, '#c98a93', 0.8],
      [180, -58, 300, 8, '#7d6489', 0.6]] as const) {
      p.lens(x, y, w, h * 2, as(c), a)
      p.lens(x - w * 0.05, y + h * 0.42, w * 0.82, h * 1.1, as('#f0a08a'), a)
      p.lens(x - w * 0.08, y + h * 0.7, w * 0.56, h * 0.55, as('#ffc99a'), a)
    }
  },
}

const plane: Cut = {
  // Forty-five minutes, with a biscuit.
  w: 190, h: 16, under: 16, sharp: 0.9,
  draw(p) {
    p.wash([[0, as('#ffe2c4') + '00'], [1, as('#ffe2c4') + 'b0']], [[-94, 9], [62, 1.4], [62, 3.2], [-94, 12]], [-94, 0], [62, 0], 0)
    p.fill(as('#fff0dc'), curve([[62, 3], [64, 0], [86, -4.4], [92, -4], [89, -1], [68, 4]], true, 4), 0).fill(as('#e9b9a6'), [[72, 1], [80, -1], [70, 8], [67, 8.4]], 0)
      .fill(as('#e9b9a6'), [[63, 1], [60, -6], [63, -6], [68, 0]], 0).fill(as('#d98a86'), [[74, -2], [79, -3], [73, -8], [71, -8]], 0)
  },
}

// Where you lived ------------------------------------------------------------------------------------

/** A sheet of iron that rolls down in front of a shop, `w` by `h`, its foot at y. Quiet enough to pile a fridge and a goat in front of it. */
const roller = (p: Print, x: number, y: number, w: number, h: number, colour: string, dark: string, gap = 9.4, ink: string = C.black): void => {
  p.shape(colour, box(x, y - h, w, h), ink === KEY ? 1.4 : 2, ink)
  p.fill(dark, comb(Math.floor((h - 9) / gap), (k) => [[x + 1.5, y - h + (k + 1) * gap], [x + w - 1.5, y - h + (k + 1) * gap]], ink === KEY ? 1.2 : 1.7, true), 0)
  if (ink === KEY) return void p.line([[x, y - 5], [x + w, y - 5]], 1.1, ink)
  p.shape(dark, box(x - 5, y - h, 6, h), 1.6).shape(dark, box(x + w - 1, y - h, 6, h), 1.6).shape(dark, box(x, y - 8, w, 8), 1.8)
}

/** Louvred shutters, closed: `w` by `h` from the top left corner. */
const louvre = (p: Print, x: number, y: number, w: number, h: number, leaf: string, dark: string): void => {
  p.shape(leaf, box(x, y, w, h), 1.8)
  p.fill(dark, comb(Math.floor(h / 7 - 0.6), (k) => [[x + 4, y + 7 + k * 7], [x + w - 4, y + 7 + k * 7]], 2, true), 0)
}

/** Paper flowers over the edge of a roof: a dark heap, then the flowers the sun can see. */
const paperFlowers = (p: Print, x: number, y: number, w: number, h: number, seed: number): void => {
  const r = rng(seed)
  const heap = (n: number, s: number, c: readonly string[], lift: number): void => {
    for (let i = 0; i < n; i++) {
      // They spill to the right and down.
      const q = r()
      const [cx, cy] = [x + q * w + (r() - 0.5) * 10, y + q ** 1.8 * h * r() * 1.05 + (r() - 0.5) * 12 - lift]
      p.fill(as(c[i % c.length]!), leafy(cx, cy, s * (0.8 + r() * 0.5), s * (0.7 + r() * 0.4), 5), 0)
    }
  }
  heap(16, 10, ['#8f3f63', '#4a7a55', '#a14a70'], 0)
  p.lines([curve([[x + w * 0.86, y], [x + w * 1.02, y + h * 0.5], [x + w * 0.9, y + h * 1.1]]),
    curve([[x + w * 0.62, y], [x + w * 0.76, y + h * 0.4], [x + w * 0.66, y + h * 0.7]])], 1.3, as('#5d3b52'))
  heap(26, 6, ['#d9608a', '#e886a4', '#c84f7c', '#6f9a5c'], 2)
}

const home: Cut = {
  // A house as wide as four metres of frontage used to cost. Your room is upstairs, and you have left the light on.
  w: 372, h: 560, under: 6,
  lamps: [{ x: -80, y: -350, r: 130, strength: 0.8, colour: '#ffd27a' }],
  draw(p) {
    const [under, trim, sunny, iron] = [as('#6d8489'), as('#cdbcb4'), as('#f3d9bd'), as('#33475a')]
    p.shape(as('#f0cba2'), box(-165, -470, 330, 470), 2.6)
    // The shadow of the houses across the road. It is on its way down.
    const edge: Pt[] = [[-164, -386], [-124, -386], [-124, -414], [-96, -414], [-96, -398], [-34, -398], [-34, -438], [-30, -438], [-30, -398], [22, -398], [44, -424],
      [66, -398], [112, -398], [112, -416], [140, -416], [140, -392], [164, -392]]
    p.wash([[0, as('#a7b3ad')], [0.5, as('#86a0a5')], [1, as('#65789a')]], [[-164, -1], ...edge, [164, -1]], [0, -430], [0, 0], 0.3)
    // Where the plaster has come off, older colours, and every rainy season down from the roof.
    p.fill(as('#b59a8c'), curve([[-160, -226], [-148, -238], [-143, -214], [-150, -190], [-160, -196]], true, 4), 0)
      .fill(as('#a5948f'), curve([[72, -98], [82, -112], [80, -70], [71, -62]], true, 4), 0)
    for (const [x, w, h] of [[-150, 9, 120], [-26, 12, 86], [18, 7, 140], [128, 11, 96], [152, 7, 170]] as const)
      p.fill(under + '48', [[x, -462], [x + w, -462], [x + w * 0.62, -462 + h], [x + w * 0.42, -462 + h]], 0)
    // Downstairs.
    roller(p, -142, -9, 206, 204, as('#8094a2'), as('#667a8c'))
    p.text('KHOAN CẮT BÊ TÔNG', -38, -121, 14.5, as('#61738a'))
    p.shape(as('#b99a4e'), box(-46, -16, 14, 9), 1.4).line(oval(-39, -16, 4.4, 5, Math.PI, Math.PI * 2), 1.8)
    p.shape(as('#456f8d'), box(-148, -247, 218, 29), 2.2)
    p.shape(DUSK, box(86, -207, 64, 198), 2.2)
    p.wash([[0, '#ffcf7a00'], [1, '#ffcf7a60']], box(88, -205, 60, 194), [88, -205], [148, -20], 0)
    p.fill(as('#8ba0a2'), comb(7, (i) => [[87 + i * 10, -205], [87 + i * 10, -11]], 1.9), 0)
    for (const s of [0, 1]) p.fill(as('#8ba0a2'), comb(6, (k) => [[88, -196 + k * 32 + s * 28], [148, -196 + k * 32 + (1 - s) * 28]], 1.3, true), 0)
    p.shape(as('#2f5f8c'), rect(98, -233, 40, 19, 2), 1.7).text('27/81/6', 118, -223, 11, C.white)
    p.shape(as('#e9c65a'), box(92, -146, 53, 25), 1.6).text('CÒN PHÒNG', 118.5, -133, 9.6, C.brick, undefined, 800)
    p.shape(trim, box(-176, -9, 352, 12), 2.2).shape(as('#a89a9a'), [[-92, -8], [16, -8], [26, 5], [-102, 5]], 1.8)
    // The shade under the balcony.
    p.fill(as('#3c3a5c') + '66', box(-164, -254, 328, 15), 0).text('NHÀ TRỌ', -39, -231.5, 23, as('#f6e3c4'), undefined, 800)
    p.shape(trim, box(-176, -268, 352, 15), 2.4).fill(as('#94858f'), box(-174, -259, 348, 5), 0)

    // Upstairs: the lamp, what you decided not to take, a calendar.
    p.shape(as('#ffe09a'), box(-122, -424, 84, 156), 2.2)
    p.wash([[0, '#ffeeb8'], [0.6, '#ffd98a'], [1, '#f0ac5c']], box(-120, -422, 80, 152), undefined, undefined, 0.15)
    p.line([[-80, -424], [-80, -392]], 1.6).glow(-80, -384, 44, '#fffbe0', 0.9).shape('#fffdf0', oval(-80, -385, 7, 8.4), 1.6)
    p.shape(C.white, box(-66, -386, 17, 22), 1.4).fill(C.red, box(-66, -386, 17, 6), 0).text('26', -57.5, -372, 9.5, C.red)
    p.line([[-112, -372], [-90, -372]], 2).line([[-101, -372], [-101, -366]], 1.6)
      .shape(C.blue, curve([[-101, -367], [-94, -365], [-89, -358], [-91, -350], [-94, -353], [-93, -326], [-109, -326], [-108, -353], [-111, -350],
      [-113, -358], [-108, -365]], true, 3), 1.6)
    p.shape(as('#c98c76'), curve([[-122, -424], [-106, -424], [-110, -380], [-118, -340], [-116, -300], [-122, -270]], false, 5), 1.7)
    for (const [x, flip] of [[-122, -1], [-38, 1]] as const) {
      p.shape(as('#4d7a76'), [[x, -426], [x + flip * 30, -432], [x + flip * 30, -264], [x, -268]], 2)
      p.fill(as('#34595c'), comb(18, (k) => [[x + flip * 4, -418 + k * 8.2], [x + flip * 26, -420 + k * 8.4]], 1.9, true), 0)
    }
    // The light falls out on the balcony and on the leaves beside it.
    p.fill('#ffcf7a55', [[-120, -268], [-40, -268], [-26, -255], [-134, -255]], 0)
    // The neighbour is still asleep.
    louvre(p, 40, -412, 36, 98, as('#4d7a76'), as('#34595c'))
    louvre(p, 76, -412, 36, 98, as('#4d7a76'), as('#34595c'))
    p.shape(trim, box(34, -314, 84, 7), 1.8).shape(sunny, box(32, -424, 88, 10), 1.8)
    // The balcony, its iron flowers, and what will have to go without water for ten days.
    p.fill(iron, comb(23, (i) => [[-167 + i * 15.2, -268], [-167 + i * 15.2, -326]], 1.7), 0)
    for (let x = -158.4; x < 160; x += 30.4) p.line(oval(x, -297, 6, 9), 1.5, iron, true)
    p.line([[-172, -327], [172, -327]], 3.4, iron).fill(iron, box(-168, -280, 336, 1.8), 0)
    p.shape(as('#a8532f'), [[-22, -345], [4, -345], [0, -326], [-18, -326]], 1.9)
    for (const [dx, h] of [[-9, 34], [-4, 46], [1, 52], [6, 40], [10, 28]] as const)
      p.shape(as(dx < 0 ? '#7fa05c' : '#4f8a5f'), curve([[-10 + dx * 0.5, -345], [-12 + dx * 1.5, -345 - h * 0.6], [-9 + dx * 2, -345 - h], [-6 + dx * 1.2, -345 - h * 0.5],
      [-6 + dx * 0.5, -345]], true, 4), 1.6)
    p.shape(as('#d9d3d3'), box(120, -346, 44, 19), 1.8)
    for (let i = 0; i < 7; i++) p.shape(i % 2 ? as('#4f8a5f') : as('#7a9f5c'), leafy(124 + i * 6, -350 - (i % 3) * 4, 6.4, 7, 7), 1.2)

    // The roof is in the sun already: air bricks, an aerial, a tank, and the paper flowers nobody ever planted.
    p.fill(as('#8a5f6d'), box(-150, -458, 300, 18), 0)
    for (let i = 0; i < 15; i++) p.shape(sunny, box(-150 + i * 20, -458, 20, 18), 1.2)
      .fill(as('#8a5f6d'), [[-140 + i * 20, -456], [-132 + i * 20, -449], [-140 + i * 20, -442], [-148 + i * 20, -449]], 0)
    p.shape(as('#fbe3c6'), box(-174, -476, 348, 12), 2.4).fill(as('#c99a94'), box(-172, -467, 344, 3), 0)
    p.line([[-128, -476], [-126, -548]], 2.4).lines([[[-152, -540], [-100, -536]], [[-146, -528], [-106, -525]], [[-150, -545], [-150, -533]], [[-138, -544], [-138, -532]],
      [[-114, -541], [-114, -529]], [[-103, -541], [-103, -529]]], 1.6)
    p.lines([[[34, -476], [38, -496]], [[104, -476], [100, -496]], [[36, -486], [102, -486]]], 2.6)
    p.wash([[0, as('#ffe9cf')], [0.5, as('#dcb7b4')], [1, as('#9a86a6')]], rect(22, -532, 96, 37, 17), undefined, undefined, 0.2)
      .line(rect(22, -532, 96, 37, 17), 2.2, C.black, true).fill(as('#fff4e0'), rect(30, -527, 76, 6, 3), 0).lines([[[48, -532], [48, -495]], [[92, -532], [92, -495]]], 1.4)
    paperFlowers(p, 116, -484, 62, 86, 5)
  },
}

const washing: Cut = {
  // What did not dry in time.
  w: 168, h: 14, under: 74,
  draw(p) {
    p.line(curve([[-82, -8], [-20, 0], [40, 1], [82, -6]]), 1.6)
    p.shape(as('#e7a7a0'), curve([[-66, -4], [-52, -2], [-40, -2], [-26, -2], [-14, 12], [-22, 20], [-28, 15], [-28, 50], [-64, 50], [-64, 13], [-70, 19], [-78, 11]], true, 2),
      1.9)
    p.shape(as('#f2e7dc'), curve([[-6, 0], [30, 1], [30, 22], [32, 44], [14, 42], [12, 20], [9, 42], [-8, 42]], true, 2), 1.9)
    p.shape(as('#6a87a5'), box(40, 0, 15, 34), 1.8).shape(as('#e9bd57'), curve([[62, -3], [70, -4], [70, 16], [78, 24], [72, 28], [62, 20]], true, 3), 1.6)
    for (const x of [-60, -32, -2, 26, 42, 53, 66]) p.line([[x, -6], [x, 3]], 2.2, C.brick)
  },
}

const cat = (tail: Path): Cut => ({
  // It has seen people leave before.
  w: 70, h: 46, under: 46,
  draw(p) {
    p.line(curve(tail), 7.4).line(curve(tail), 4.4, as('#e0a050'))
    p.shape(as('#e0a050'), curve([[-20, 0], [-22, -14], [-8, -22], [8, -24], [16, -14], [18, 0]], true), 2)
    p.shape(as('#e0a050'), curve([[2, -20], [2, -34], [5, -43], [11, -36], [17, -36], [22, -43], [25, -33], [24, -22], [14, -16]], true, 4), 2)
    p.lines([[[9, -28], [12, -28]], [[17, -28], [20, -28]], curve([[13, -24], [14.5, -22.6], [16, -24]])], 1.4)
    p.lines([curve([[-14, -19], [-12, -12]]), curve([[-6, -22], [-4, -14]])], 2, as('#a8632c'))
  },
})

const stall: Cut = {
  // The neighbour sells noodles, but not this week.
  w: 330, h: 250, under: 6,
  draw(p) {
    p.wash([[0, as('#8c93a0')], [1, as('#6d7796')]], box(-150, -196, 300, 196)).line(box(-150, -196, 300, 196), 2.2, C.black, true)
    // The tarpaulin everybody has, in blue, white and red, tied round everything.
    const sheet = curve([[-128, -4], [-134, -70], [-122, -128], [-60, -140], [30, -134], [112, -142], [130, -84], [126, -4]], false, 5)
    p.shape(as('#b9b7c0'), sheet, 2.2)
    p.inside(sheet, () => {
      for (let i = 0; i < 12; i++) p.fill(i % 3 === 2 ? as('#a98a92') : as('#7f93b0'),
        curve([[-134 + i * 23, -150], [-128 + i * 23, -80], [-136 + i * 23, 4], [-124 + i * 23, 4], [-117 + i * 23, -80], [-122 + i * 23, -150]], true, 4), 0)
      p.fill(as('#4a4a70') + '45', [[-140, -30], [140, -44], [140, 6], [-140, 6]], 0)
    })
    p.line(curve([[-133, -84], [-40, -92], [50, -84], [130, -92]]), 2.6, as('#e9d8b2')).line(curve([[-131, -36], [-30, -44], [60, -36], [128, -44]]), 2.6, as('#e9d8b2'))
    // Stools, the wrong way up, on a chain.
    for (const [x, y, n] of [[-104, -136, 3], [-62, -140, 2]] as const)
      for (let k = 0; k < n; k++) p.shape(k % 2 ? as('#b3544c') : as('#96433f'),
        [[x - 17, y - k * 9], [x + 17, y - k * 9], [x + 21, y - 26 - k * 9], [x + 15, y - 26 - k * 9], [x + 12, y - 9 - k * 9], [x - 12, y - 9 - k * 9],
        [x - 15, y - 26 - k * 9], [x - 21, y - 26 - k * 9]], 1.7)
    p.shape('#d9ab72', [[-6, -178], [104, -184], [107, -120], [-3, -116]], 2).text('NGHỈ TẾT', 50, -164, 22, C.black, undefined, 900)
      .text('MÙNG 6 BÁN LẠI', 50, -139, 12.6, C.brick, undefined, 800)
    p.lines([[[14, -180], [30, -208]], [[88, -184], [72, -208]]], 1.4)
    p.shape(as('#7e8791'), [[-164, -196], [164, -214], [164, -204], [-164, -186]], 2.2)
    p.fill(C.black, comb(16, (i) => [[-154 + i * 21, -196.6 - i * 1.15], [-154 + i * 21, -187 - i * 1.15]], 1.1), 0)
    p.shape(as('#a95450'), [[-150, -240], [96, -240], [96, -210], [-150, -198]], 2.2).text('HỦ TIẾU', -28, -221, 24, as('#f3d2a0'), undefined, 800)
  },
}

// Across the avenue ----------------------------------------------------------------------------------

const [THIN, FINE] = [1.5, 1.1]
/** The shadow of our side of the street, on theirs: from x on, its edge is so high. It sinks as the sun comes up. */
const SHADOW: Path = [[-460, -140], [-300, -138], [-262, -160], [-222, -128], [-160, -146], [-151, -164], [-146, -146], [-104, -122], [-40, -150], [-2, -176], [8, -132],
  [70, -154], [96, -124], [150, -142], [204, -168], [216, -130], [262, -150], [330, -134]]
const shadow = (x0: number, x1: number): Pt[] => {
  const out: Pt[] = [[x0, 4]]
  SHADOW.forEach(([x, y], i) => {
    const next = SHADOW[i + 1]?.[0] ?? 9999
    if (next > x0 && x < x1) out.push([Math.max(x, x0), y], [Math.min(next, x1), y])
  })
  return [...out, [x1, 4]]
}
const VEIL = as('#4f4681') + '80'
/** Leaves far enough away to be one shape. */
const tuft = (p: Print, x: number, y: number, rx: number, ry: number, c: string): void => {
  p.fill(as(c), leafy(x, y, rx, ry, 8), 0)
}

/** A small flat thing with a dark edge. */
const framed = (p: Print, colour: string, x: number, y: number, w: number, h: number, t = FINE): Print => p.fill(KEY, box(x - t / 2, y - t / 2, w + t, h + t), 0)
  .fill(colour, box(x + t / 2, y + t / 2, w - t, h - t), 0)

type Glass = 'shut' | 'open' | 'lamp' | 'glass'
/** A window from its top left corner. */
const pane = (p: Print, x: number, y: number, w: number, h: number, kind: Glass, leaf = '#5b8f83'): void => {
  const dark = as(blend(leaf, '#2b2346', 0.45))
  if (kind === 'shut') {
    framed(p, as(leaf), x, y, w, h).fill(KEY, box(x + w / 2 - 0.5, y, 1, h), 0)
    for (const q of [2, w / 2 + 1.6]) p.fill(dark, comb(Math.floor(h / 4.6 - 0.4), (k) => [[x + q, y + 4.6 + k * 4.6], [x + q + w / 2 - 3.4, y + 4.6 + k * 4.6]], 1.3, true), 0)
    return
  }
  if (kind === 'glass') {
    p.fill(KEY, box(x - 0.6, y - 0.6, w + 1.2, h + 1.2), 0)
      .wash([[0, as('#6a6f9c')], [0.7, as('#d79c9c')], [1, as('#f6c39c')]], box(x + 0.6, y + 0.6, w - 1.2, h - 1.2), undefined, undefined, 0)
      .fill(KEY, box(x + w / 2 - 0.5, y, 1, h), 0)
    p.fill(as('#ffe9d0') + '90', [[x + w * 0.12, y + h], [x + w * 0.5, y], [x + w * 0.64, y], [x + w * 0.26, y + h]], 0)
    return
  }
  p.fill(KEY, box(x - 0.6, y - 0.6, w + 1.2, h + 1.2), 0)
    .wash(kind === 'lamp' ? [[0, as('#fff0b8')], [1, as('#f3b765')]] : [[0, as('#3f3157')], [1, as('#5d4568')]], box(x + 0.6, y + 0.6, w - 1.2, h - 1.2), undefined, undefined, 0)
  for (const s of [-1, 1]) {
    const q = s < 0 ? x : x + w
    p.shape(as(leaf), [[q, y], [q + s * w * 0.32, y - 2], [q + s * w * 0.32, y + h + 2], [q, y + h]], FINE, KEY)
  }
}

/** A balcony: its slab, its rail, and the garden on it. */
const ledge = (p: Print, x: number, y: number, w: number, high = 15, solid = '', plants = 0): void => {
  framed(p, as('#d9c3b4'), x - 3, y, w + 6, 4)
  if (solid) framed(p, as(solid), x - 2, y - high, w + 4, high)
  else {
    p.fill(KEY, box(x - 3, y - high - 1, w + 6, 1.9), 0).fill(KEY, comb(Math.floor(w / 5.6) + 1, (i) => [[x + i * 5.6, y], [x + i * 5.6, y - high]], 0.9), 0)
  }
  for (let i = 0; i < plants; i++) {
    const q = x + 7 + ((i * 2.62) % 1) * (w - 14)
    tuft(p, q, y - high - 4, 6 + (i % 3) * 2, 5 + (i % 2) * 4, i % 2 ? '#4f7f58' : '#7c9f55')
  }
}

const cooler = (p: Print, x: number, y: number): void => {
  framed(p, as('#e6dcd3'), x, y, 17, 11).line(oval(x + 6.4, y + 5.5, 3.8), 0.9, KEY, true).line([[x + 12, y + 3], [x + 15, y + 3]], 0.9, KEY)
    .line([[x + 12, y + 6], [x + 15, y + 6]], 0.9, KEY)
}

const tank = (p: Print, x: number, y: number, s = 1): void => {
  p.lines([[[x - 11 * s, y], [x - 9 * s, y - 9 * s]], [[x + 11 * s, y], [x + 9 * s, y - 9 * s]]], 1.6, KEY)
  p.shape(as('#ead9d2'), rect(x - 17 * s, y - 24 * s, 34 * s, 15 * s, 7 * s), THIN, KEY).fill(as('#a898a8'), rect(x + 2 * s, y - 14 * s, 13 * s, 4 * s, 2), 0)
}

const aerial = (p: Print, x: number, y: number, h = 26): void => {
  p.line([[x, y], [x, y - h]], 1.3, KEY).lines([[[x - 9, y - h + 1], [x + 9, y - h + 3]], [[x - 6, y - h + 6], [x + 6, y - h + 7.4]]], 1, KEY)
}

/** Cloth over a shop, in stripes. */
const awning = (p: Print, x: number, y: number, w: number, a: string, b: string, drop = 17): void => {
  const n = Math.max(3, Math.round(w / 11))
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [x + (w * i) / n, x + (w * (i + 1)) / n]
    const out = (q: number): number => q + ((q - x) / w - 0.5) * 9
    p.fill(as(i % 2 ? b : a), [[x0, y], [x1, y], [out(x1), y + drop], [(out(x0) + out(x1)) / 2, y + drop + 3.4], [out(x0), y + drop]], 0)
  }
  p.line([[x, y], [x + w, y], [x + w + 4.5, y + drop], [x - 4.5, y + drop]], THIN, KEY, true)
}

const sign = (p: Print, x: number, y: number, w: number, h: number, words: string, size: number, back: string, ink: string): void => {
  p.shape(as(back), box(x, y, w, h), THIN, KEY).text(words, x + w / 2, y + h / 2 + size * 0.03, size, as(ink), undefined, 800)
}

/** The wall of a house on y = 0, from x on, `w` wide. The top of it is in the sun already. */
const wall = (p: Print, x: number, w: number, h: number, hue: string): void => {
  p.shape(as(hue), box(x, -h, w, h), THIN, KEY)
  p.wash([[0, as('#ffd9a6') + '90'], [1, as('#ffd9a6') + '00']], box(x + 1, -h, w - 2, h * 0.6), undefined, undefined, 0)
}
const shaded = (p: Print, x: number, w: number): void => {
  p.fill(VEIL, shadow(x, x + w), 0)
}

/** One of us, small, `t` tall and seen from anywhere. */
const passer = (p: Print, x: number, y: number, coat: string, more: { hat?: string; sit?: boolean; hair?: string } = {}, t = 46): void =>
  soul(p, x, y, t, as(coat), { ...more, hat: more.hat && as(more.hat) })

const blockA: Cut = {
  // Four families, four floors, one wall each.
  w: 566, h: 330, under: 8, sharp: 0.86,
  lamps: [{ x: -216, y: -44, r: 70, strength: 0.7, colour: '#ffd27a' }, { x: 90, y: -190, r: 30, strength: 0.7 }],
  draw(p) {
    // TẠP HÓA: everything, one of each.
    wall(p, -276, 124, 226, '#e4bd72')
    pane(p, -258, -166, 26, 38, 'shut', '#5f8f86')
    pane(p, -206, -166, 26, 38, 'open', '#5f8f86')
    ledge(p, -270, -126, 112, 15, '', 5)
    p.shape(as('#d9c3b4'), box(-279, -232, 130, 8), THIN, KEY)
    tank(p, -240, -232)
    // Kumquats on the roof, waiting for their big day.
    for (const x of [-196, -176]) framed(p, as('#a8552f'), x - 6, -242, 12, 10).fill(as('#4f7f58'), leafy(x, -252, 11, 13, 7), 0).fill(as('#f0a03a'), oval(x - 4, -254, 2.4), 0)
      .fill(as('#f0a03a'), oval(x + 4, -249, 2.4), 0).fill(as('#f0a03a'), oval(x + 1, -260, 2.4), 0)
    cooler(p, -232, -204)
    shaded(p, -276, 124)
    p.wash([[0, as('#ffe9a8')], [1, as('#e8a05a')]], box(-268, -70, 108, 68), undefined, undefined, 0).line(box(-268, -70, 108, 68), THIN, KEY, true)
    const r = rng(6)
    const goods = ['#c8402a', '#5f8fb0', '#5f8f5b', '#ecb13a', '#fbf4e2', '#a5586f', '#e58f5a']
    for (const y of [-54, -40, -26]) {
      p.line([[-264, y], [-200, y]], 1.4, KEY)
      for (let x = -262; x < -203; ) {
        const [w, h] = [4 + r() * 6, 6 + r() * 5]
        p.fill(as(goods[Math.floor(r() * 7)]!), box(x, y - h, w, h), 0)
        x += w + 0.8
      }
    }
    // Shampoo by the sachet, crisps by the string.
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4 - (i % 2); k++) p.fill(as(goods[(i + (k >> 1)) % 7]!), box(-266 + i * 15.4, -68 + k * 5.4, 6.4, 4.8), 0)
    p.shape(as('#c8402a'), box(-196, -26, 34, 24), THIN, KEY).fill(as('#fbf4e2'), box(-193, -19, 28, 6), 0)
    passer(p, -183, -1, '#8f5b77', { hair: as('#d9cfc9') }, 45)
    awning(p, -270, -84, 112, '#4f8a72', '#efe0c6')
    sign(p, -270, -112, 112, 27, 'TẠP HÓA', 20, '#c8402a', '#ffe9b0')
    // Water bottles, a broom, brooms, more brooms.
    for (const x of [-272, -262]) p.shape(as('#8fb8c6'), rect(x, -15, 9, 15, 2.4), FINE, KEY)

    // A very thin house with a cage on every floor, so that nobody steals the washing.
    wall(p, -152, 80, 292, '#a9bfb6')
    for (const [y, kind] of [[-262, 'glass'], [-206, 'shut'], [-150, 'open']] as const) {
      pane(p, -128, y, 32, 36, kind, '#8f5f57')
      p.shape(as('#8a97a6') + '40', box(-146, y + 6, 68, 38), THIN, KEY)
      p.fill(KEY, comb(9, (i) => [[-140 + i * 7, y + 6], [-140 + i * 7, y + 44]], 0.9), 0).fill(KEY, box(-146, y + 25, 68, 0.9), 0)
    }
    for (const [x, c] of [[-140, '#e8b64a'], [-126, '#fbf4e2'], [-108, '#c8604a'], [-94, '#7fa6c0']] as const)
      p.fill(as(c), [[x, -188], [x + 11, -188], [x + 10, -170], [x + 1, -170]], 0)
    for (let i = 0; i < 6; i++) tuft(p, -140 + i * 11, -222, 7, 6, i % 2 ? '#4f7f58' : '#7c9f55')
    p.shape(as('#b5877a'), [[-156, -300], [-68, -306], [-68, -296], [-156, -290]], THIN, KEY)
    aerial(p, -92, -302)
    shaded(p, -152, 80)
    roller(p, -146, -2, 68, 74, as('#7d7f9c'), as('#625f82'), 6, KEY)
    p.shape(as('#efe0c6'), [[-126, -56], [-98, -58], [-97, -38], [-125, -36]], FINE, KEY).text('NGHỈ', -111.6, -50.4, 8, as('#a5341f'), undefined, 800)
      .text('TẾT', -111.4, -42, 8, as('#a5341f'), undefined, 800)
    // Everything he will take along, but not yet the bike.
    framed(p, as('#c99a63'), -106, -21, 25, 19).shape(as('#d6aa72'), box(-102, -36, 19, 15), FINE, KEY).line([[-93, -36], [-93, -2]], 1.6, as('#e07f96'))
      .line([[-106, -11], [-81, -11]], 1.6, as('#e07f96'))
    passer(p, -122, -1, '#5f8fa8', {}, 45)

    // Coffee, in a house the great-grandfather built when it had two floors and a view.
    wall(p, -72, 156, 172, '#dba08c')
    for (let i = 0; i < 3; i++) {
      const x = -60 + i * 48
      p.shape(as('#efd3bd'), [...oval(x + 18, -134, 20, 18, Math.PI, Math.PI * 2), [x + 38, -100], [x - 2, -100]], FINE, KEY)
      pane(p, x + 4, -134, 28, 34, i === 1 ? 'open' : 'shut', '#4f7d83')
      p.fill(as('#efd3bd'), [...oval(x + 18, -134, 12, 11, Math.PI, Math.PI * 2)], 0)
    }
    p.shape(as('#c8744f'), [[-82, -172], [-64, -206], [76, -206], [94, -172]], THIN, KEY)
    p.fill(as('#8f4638'), comb(17, (i) => [[-76 + i * 10, -175], [-60 + i * 8.4, -205]], 1), 0)
    framed(p, as('#efd3bd'), -79, -175, 170, 6)
    p.shape(as('#efd3bd'), [[-16, -196], [6, -220], [28, -196]], FINE, KEY).text('1932', 6, -203, 8, as('#8f4638'), undefined, 800)
    shaded(p, -72, 156)
    p.wash([[0, as('#6d4a63')], [1, as('#8f5f63')]], box(-64, -70, 140, 68), undefined, undefined, 0).line(box(-64, -70, 140, 68), THIN, KEY, true)
    p.line([[-22, -70], [-22, -2]], 3.4, as('#b98078')).line([[30, -70], [30, -2]], 3.4, as('#b98078'))
    // Everybody with a view of the street has had the same thought.
    for (const [x, c, hair] of [[-50, '#e9ddcb', '#d9cfc9'], [-32, '#7f97b5', ''], [-6, '#e8b64a', ''], [14, '#c97f6d', '#d9cfc9'], [48, '#8fae93', '']] as const) {
      framed(p, as('#c8402a'), x - 7, -14, 13, 13)
      passer(p, x, -1, c, { sit: true, hair: hair ? as(hair) : KEY }, 44)
      p.line([[x + 4, -25], [x + 11, -29]], 2, as('#eab58d'))
    }
    for (const x of [-20, 32]) framed(p, as('#5f86b0'), x - 6, -15, 12, 14).fill(as('#3a2a2a'), box(x - 3, -21, 3.4, 6), 0).fill(as('#f0dcb8'), box(x + 1.4, -20, 3, 5), 0)
    sign(p, -58, -96, 128, 24, 'CÀ PHÊ', 19, '#6b4034', '#ffd98a')

    // New money: glass, and a sun that shines twice.
    wall(p, 84, 96, 258, '#cfd3cf')
    for (const y of [-236, -184]) {
      pane(p, 96, y, 72, 38, 'glass')
      ledge(p, 90, y + 42, 84, 13, '#e9d6c9', y < -200 ? 0 : 4)
    }
    pane(p, 98, -132, 30, 34, 'lamp', '#cfd3cf')
    pane(p, 142, -132, 26, 34, 'glass')
    // Somebody does his exercises where everybody can see him.
    soul(p, 118, -195, 36, as('#fbf4e2'))
    p.line([[118, -218], [104, -230]], 3, as('#eab58d')).line([[118, -218], [133, -229]], 3, as('#eab58d'))
    p.shape(as('#e9d6c9'), box(80, -266, 104, 8), THIN, KEY)
    for (let i = 0; i < 9; i++) tuft(p, 100 + i * 9 + (i % 2) * 4, -268 - (i % 3) * 5, 9, 8, i % 3 ? '#cf5b80' : '#4f7f58')
    p.shape(as('#b9a9b4'), [[150, -266], [150, -290], [178, -294], [178, -266]], THIN, KEY)
    shaded(p, 84, 96)
    p.wash([[0, as('#8f93b5')], [1, as('#b58f9f')]], box(92, -70, 80, 68), undefined, undefined, 0).line(box(92, -70, 80, 68), THIN, KEY, true)
    framed(p, as('#efe0c6'), 148, -62, 9, 34)
    for (let i = 0; i < 4; i++) p.fill(as(i % 2 ? '#5f7fb0' : '#c8402a'), [[148, -54 + i * 8], [157, -60 + i * 8], [157, -56 + i * 8], [148, -50 + i * 8]], 0)
    // A last haircut: nobody will have one again before the full moon.
    framed(p, as('#a5586f'), 108, -24, 18, 8).line([[117, -16], [117, -2]], 3, KEY)
    passer(p, 114, -6, '#fbf4e2', { sit: true }, 44)
    passer(p, 134, -1, '#4f7f8f', {}, 48)
    p.line([[131, -28], [121, -34]], 2.4, as('#eab58d'))
    sign(p, 92, -96, 80, 23, 'HỚT TÓC', 14.5, '#efe0c6', '#3f6286')

    // An alley as wide as a rice cooker, and one more house.
    p.wash([[0, as('#5f5286')], [1, as('#7d6488')]], box(180, -150, 24, 150), undefined, undefined, 0)
    for (const [x, y] of [[182, -138], [182, -126], [182, -112]] as const) p.line(curve([[x, y], [192, y + 7], [204, y + 1]]), 1, KEY)
    framed(p, as('#3f6286'), 181, -92, 23, 11).text('HẺM 9', 192.6, -86.4, 6.6, as('#fbf4e2'), undefined, 800)
    passer(p, 192, -8, '#b58a9f', { hat: '#e9cf9a' }, 38)
    wall(p, 204, 76, 204, '#b8a4c0')
    pane(p, 220, -156, 40, 40, 'shut', '#d3a25c')
    ledge(p, 210, -114, 64, 15, '', 3)
    p.shape(as('#d9c3b4'), box(200, -211, 84, 8), THIN, KEY)
    aerial(p, 226, -211)
    cooler(p, 222, -190)
    shaded(p, 204, 76)
    roller(p, 210, -2, 64, 72, as('#8a7f9f'), as('#6a6288'), 6, KEY)
    awning(p, 208, -88, 68, '#b5605a', '#e9d3c0', 13)
    p.line([[-276, 0], [280, 0]], 2, KEY)
  },
}

/** A motorbike, parked, `s` times as long as a hand. */
const parked = (p: Print, x: number, y: number, c: string, s = 1): void => {
  p.at(x, y, () => {
    for (const q of [-15, 15]) p.fill(KEY, oval(q, -7, 7), 0).fill(as('#d8c4b8'), oval(q, -7, 3.6), 0)
    p.fill(as(c), curve([[-22, -15], [-14, -20], [-2, -17], [6, -10], [11, -24], [15, -25], [14, -12], [22, -13], [22, -10], [10, -8], [-6, -7], [-14, -13]], true, 3), 0)
    p.line([[-14, -21], [2, -20]], 3, KEY).line([[10, -25], [16, -29]], 1.6, KEY)
  }, 0, s)
}

const blockB: Cut = {
  // The part of the street where people get ready.
  w: 580, h: 350, under: 8, sharp: 0.84,
  lamps: [{ x: 128, y: -40, r: 66, strength: 0.7, colour: '#ffcf7a' }, { x: -228, y: -46, r: 50, strength: 0.5 }],
  draw(p) {
    // Four hundred kilometres to go, and it has been making that noise since October.
    wall(p, -284, 106, 246, '#d9958f')
    for (const x of [-268, -226]) pane(p, x, -224, 28, 38, x < -250 ? 'shut' : 'lamp', '#4f7d83')
    ledge(p, -278, -182, 94, 14, '', 4)
    pane(p, -262, -156, 26, 36, 'open', '#4f7d83')
    pane(p, -220, -156, 26, 36, 'shut', '#4f7d83')
    p.shape(as('#efd3bd'), box(-288, -253, 114, 8), THIN, KEY)
    tank(p, -206, -253, 0.9)
    aerial(p, -262, -253)
    shaded(p, -284, 106)
    p.wash([[0, as('#f3cf94')], [1, as('#b57a68')]], box(-276, -74, 90, 72), undefined, undefined, 0).line(box(-276, -74, 90, 72), THIN, KEY, true)
    for (let i = 0; i < 7; i++) p.line(oval(-268 + i * 12.4, -62, 5.4), 2.6, KEY, true)
    p.lines([[[-240, -52], [-240, -40]], [[-232, -52], [-232, -38]], [[-224, -52], [-224, -42]], [[-216, -52], [-216, -40]]], 2, KEY)
    parked(p, -256, -1, '#5f8fa8', 1.1)
    p.at(-236, -2, () => p.fill(as('#4f6f8f'), curve([[-9, 0], [-10, -12], [-2, -19], [7, -15], [12, -6], [10, 0]], true, 4), 0).fill(C.skin, oval(9, -21, 5), 0)
      .fill(KEY, oval(8, -24, 5, 3), 0))
    sign(p, -278, -102, 94, 25, 'SỬA XE', 18.5, '#e9c25a', '#a5341f')
    // The queue.
    parked(p, -206, 2, '#c8604a', 1.15)
    passer(p, -188, 1, '#e8b64a', { hair: as('#c8402a') }, 47)

    // The sale has the same name every year, and every year it is true.
    wall(p, -178, 150, 196, '#a9c4ae')
    for (const x of [-166, -118, -70]) pane(p, x, -176, 32, 40, x === -118 ? 'open' : 'shut', '#c79a5c')
    p.shape(as('#d9c3b4'), box(-182, -204, 158, 9), THIN, KEY)
    for (let i = 0; i < 9; i++) p.shape(as('#d9c3b4'), curve([[-172 + i * 17, -204], [-175 + i * 17, -211], [-171 + i * 17, -218], [-167 + i * 17, -211],
      [-170 + i * 17, -204]], false, 3), FINE, KEY)
    framed(p, as('#d9c3b4'), -182, -222, 158, 5)
    shaded(p, -178, 150)
    p.wash([[0, as('#6d5a7a')], [1, as('#94707c')]], box(-170, -76, 134, 74), undefined, undefined, 0).line(box(-170, -76, 134, 74), THIN, KEY, true)
    const shirts = ['#e8b64a', '#c8604a', '#fbf4e2', '#6f9dc0', '#8fae6d', '#d98a9f', '#e58f5a']
    for (const [x0, y, n] of [[-162, -58, 8], [-98, -58, 5]] as const) {
      p.line([[x0 - 3, y], [x0 + n * 7.4, y]], 1.6, KEY)
      for (let i = 0; i < n; i++) p.fill(as(shirts[(i * 3 + n) % 7]!),
        [[x0 + i * 7.4, y + 1], [x0 + 5 + i * 7.4, y + 1], [x0 + 7 + i * 7.4, y + 5], [x0 + 5.6 + i * 7.4, y + 27 + (i % 3) * 4], [x0 - 0.6 + i * 7.4, y + 27 + (i % 3) * 4],
        [x0 - 2 + i * 7.4, y + 5]], 0)
    }
    passer(p, -146, -1, '#fbf4e2', { hair: KEY }, 45)
    passer(p, -118, -1, '#c97f6d', {}, 48)
    // It will fit him next year.
    p.fill(as('#c8402a'), [[-112, -38], [-94, -38], [-90, -30], [-94, -12], [-111, -12], [-115, -30]], 0)
    passer(p, -74, -1, '#8f5b77', { hair: as('#d9cfc9') }, 43)
    p.shape(as('#c8402a'), [[-176, -128], [-30, -134], [-30, -88], [-176, -82]], THIN, KEY)
    p.at(-103, -108, () => p.text('XẢ HÀNG', 0, -10, 17, as('#ffe07a'), undefined, 900).text('VỀ QUÊ ĂN TẾT', 0, 9, 16, as('#fff3dc'), undefined, 800), -0.04)

    // A room by the hour, by the night, or until the traffic is over.
    wall(p, -28, 94, 304, '#e6bd7a')
    for (let k = 0; k < 4; k++) {
      pane(p, -16, -284 + k * 48, 26, 32, k === 1 ? 'lamp' : k === 3 ? 'open' : 'shut', '#8f5f57')
      ledge(p, -20, -284 + k * 48 + 36, 36, 11, k % 2 ? '#c98f5f' : '', k === 2 ? 3 : 1)
    }
    p.shape(as('#d9c3b4'), box(-32, -312, 102, 9), THIN, KEY)
    shaded(p, -28, 94)
    p.shape(as('#3f6286'), box(34, -290, 22, 186), THIN, KEY)
    ;[...'KHÁCH SẠN'].filter((c) => c !== ' ').forEach((c, i) => p.text(c, 45, -277 + i * 22.6, 17, as('#ffe9b0'), undefined, 800))
    // Five floors up, on her scooter, between the water tank and the washing.
    tank(p, 46, -312, 0.9)
    p.at(10, -312, () => hooded(p), 0, 0.19)
    framed(p, as('#a5586f'), -24, -318, 12, 6)
    tuft(p, -18, -325, 9, 8, '#4f7f58')
    p.wash([[0, as('#6d4a63')], [1, as('#8f5f63')]], box(-18, -70, 74, 68), undefined, undefined, 0).line(box(-18, -70, 74, 68), THIN, KEY, true)
    p.line([[19, -70], [19, -2]], FINE, KEY)
    awning(p, -22, -84, 82, '#5f8f86', '#efe0c6', 13)
    // Tea with ice for whoever is thirsty. Nobody knows who fills it up.
    framed(p, as('#5f86b0'), -24, -20, 26, 19).shape(as('#8fb8d0'), rect(-19, -42, 16, 22, 4), FINE, KEY).fill(as('#c8402a'), box(-13, -24, 4, 5), 0)
    p.shape(as('#efe0c6'), [[-32, -66], [16, -68], [16, -46], [-32, -44]], FINE, KEY).text('TRÀ ĐÁ', -8, -60.6, 9, as('#3f6286'), undefined, 800)
      .text('MIỄN PHÍ', -8, -50.6, 9, as('#a5341f'), undefined, 800)
    passer(p, 14, 0, '#8fae93', { hat: '#e9cf9a' }, 46)
    p.line([[17, -25], [9, -33]], 2.4, as('#eab58d')).fill(as('#fbf4e2'), box(6, -38, 4, 6), 0)

    // Broken rice. You smell it two streets before you see it.
    wall(p, 66, 128, 218, '#9fb9c9')
    pane(p, 80, -196, 40, 40, 'shut', '#d98f6d')
    pane(p, 138, -196, 40, 40, 'open', '#d98f6d')
    ledge(p, 72, -152, 116, 15, '', 6)
    cooler(p, 122, -146)
    p.shape(as('#d9c3b4'), box(62, -226, 136, 9), THIN, KEY)
    for (const [x, c] of [[86, '#fbf4e2'], [104, '#d98a9f'], [122, '#6f9dc0'], [138, '#fbf4e2']] as const)
      p.fill(as(c), [[x, -242], [x + 13, -243], [x + 12, -228], [x + 1, -228]], 0)
    p.line([[74, -244], [160, -246]], 1, KEY).lines([[[76, -226], [76, -248]], [[158, -226], [158, -250]]], 1.6, KEY)
    shaded(p, 66, 128)
    p.wash([[0, as('#ffe2a0')], [1, as('#e0935a')]], box(74, -72, 112, 70), undefined, undefined, 0).line(box(74, -72, 112, 70), THIN, KEY, true)
    for (const [x, c] of [[130, '#7f97b5'], [152, '#e9ddcb'], [172, '#a5586f']] as const) {
      framed(p, as('#3f6286'), x - 6, -14, 12, 13)
      passer(p, x, -1, c, { sit: true }, 43)
    }
    framed(p, as('#b9a9b4'), 138, -22, 12, 3).line([[144, -19], [144, -2]], 1.6, KEY)
    framed(p, as('#4a4050'), 76, -22, 32, 6).lines([[[80, -16], [80, -2]], [[104, -16], [104, -2]]], 2, KEY)
    for (let i = 0; i < 4; i++) p.fill(as('#b5502c'), oval(81 + i * 7.4, -24, 4, 2.4), 0)
    passer(p, 116, -1, '#c8604a', { hat: '#e9cf9a' }, 46)
    p.line([[112, -26], [100, -30]], 2.4, as('#eab58d')).fill(as('#e9c25a'), oval(97, -32, 6, 4.4), 0)
    for (const [x, y, s] of [[92, -40, 7], [84, -56, 10], [94, -76, 13], [82, -98, 16], [94, -124, 18]] as const)
      p.faint(0.5, () => p.fill(as('#f3e3dc'), leafy(x, y, s, s * 0.8, 9), 0))
    sign(p, 84, -104, 100, 28, 'CƠM TẤM', 20, '#fbf4e2', '#a5341f')

    // The last house of the row, and the only one that never sold.
    p.shape(as('#d3c1a4'), box(194, -92, 88, 92), THIN, KEY)
    p.shape(as('#a8523c'), [[184, -88], [204, -128], [272, -128], [292, -88]], THIN, KEY)
    p.fill(as('#7c3a34'), comb(11, (i) => [[191 + i * 9.6, -90], [208 + i * 6, -127]], 1), 0)
    p.fill(VEIL, [[194, 4], [194, -92], [282, -92], [282, 4]], 0)
    pane(p, 206, -62, 22, 60, 'open', '#8f6f4f')
    pane(p, 246, -62, 26, 32, 'shut', '#8f6f4f')
    p.at(240, 0, () => tree(p, 178, { trunk: as('#7d5f62'), shade: as('#41604f'), leaf: as('#5f8257'), lit: as('#c8b05c'), ink: KEY, width: 1.4, seed: 5, broad: 0.9,
      sun: -1, dots: as('#f0a03a') }))
    passer(p, 262, -1, '#e9ddcb', { sit: true, hair: as('#d9cfc9') }, 42)
    p.line([[-284, 0], [290, 0]], 2, KEY)
  },
}

const market: Cut = {
  // Bến Thành: whoever is lost in Saigon meets here, under the clock.
  w: 612, h: 268, under: 8, sharp: 0.82,
  lamps: [{ x: 0, y: -40, r: 64, strength: 0.7, colour: '#ffcf7a' }, { x: 0, y: -160, r: 34, strength: 0.4, colour: '#fff0c0' }],
  draw(p) {
    const [plaster, trim, tile] = [as('#f0cf9c'), as('#fbe8c8'), as('#c9694a')]
    const ridgeTiles = (x: number, y: number, w: number, h: number, slant: number): void => {
      p.shape(tile, [[x, y], [x + slant, y - h], [x + w - slant, y - h], [x + w, y]], THIN, KEY)
      p.fill(as('#a04a38'), comb(Math.floor(w / 8 - 0.5), (i) => [[x + 8 + i * 8, y - 1], [x + slant + ((w - slant * 2) * (i + 1) * 8) / w, y - h + 1]], 0.9), 0)
      p.fill(as('#e8936a'), [[x + slant, y - h], [x + w - slant, y - h], [x + w - slant - 2, y - h + 4], [x + slant - 2, y - h + 4]], 0)
    }
    for (const s of [-1, 1]) {
      const x = s < 0 ? -298 : 56
      p.shape(plaster, box(x + 26, -106, 190, 22), THIN, KEY)
      p.fill(as('#6d5278'), comb(12, (i) => [[x + 34 + i * 15, -101], [x + 34 + i * 15, -90]], 9), 0)
      ridgeTiles(x + 16, -106, 210, 22, 12)
      p.shape(plaster, box(x, -58, 242, 58), THIN, KEY)
      ridgeTiles(x - 8, -58, 258, 30, 14)
      p.fill(as('#4f4681') + '78', box(x, -56, 242, 60), 0)
      for (let i = 0; i < 6; i++) p.shape(as('#59406b'), [...oval(x + 22 + i * 39.6, -30, 13, 12, Math.PI, Math.PI * 2), [x + 35 + i * 39.6, 0], [x + 9 + i * 39.6, 0]], FINE,
        KEY).fill(as('#e9a765'), [...oval(x + 22 + i * 39.6, -24, 9, 8, Math.PI, Math.PI * 2), [x + 31 + i * 39.6, -8], [x + 13 + i * 39.6, -8]], 0)
      for (let i = 0; i < 3; i++) awning(p, x + 6 + i * 79, -40, 72, ['#c8604a', '#5f8fa8', '#8fae6d'][(i + (s > 0 ? 1 : 0)) % 3]!, '#f3e3cc', 12)
    }
    // The gate.
    p.shape(plaster, box(-60, -120, 120, 120), THIN, KEY)
    p.wash([[0, as('#ffd9a0')], [1, as('#ffd9a0') + '00']], box(-59, -119, 118, 60), undefined, undefined, 0)
    p.fill(as('#c79a8c'), [[30, -119], [59, -119], [59, 0], [24, 0], [30, -40], [24, -80]], 0)
    p.shape(trim, box(-66, -126, 132, 8), THIN, KEY)
    p.fill(as('#4f4681') + '70', [[-60, 4], [-60, -62], [-30, -62], [-30, -78], [12, -78], [12, -56], [60, -56], [60, 4]], 0)
    p.shape(as('#51395f'), [...oval(0, -54, 26, 25, Math.PI, Math.PI * 2), [26, 0], [-26, 0]], THIN, KEY)
    p.wash([[0, as('#6d4a68')], [1, as('#f3b870')]], [...oval(0, -52, 20, 20, Math.PI, Math.PI * 2), [20, 0], [-20, 0]], undefined, undefined, 0)
    p.line(oval(0, -54, 30, 29, Math.PI, Math.PI * 2), 2.4, trim)
    p.text('CHỢ BẾN THÀNH', 0, -101, 13.6, as('#a5402c'), undefined, 900)
    for (const x of [-46, 46]) framed(p, as('#6d5278'), x - 7, -52, 14, 22).line([[x, -52], [x, -30]], 0.9, KEY)
    // The tower, and the one clock everybody believes.
    p.shape(plaster, box(-33, -204, 66, 78), THIN, KEY)
    p.fill(as('#c79a8c'), [[15, -203], [32, -203], [32, -127], [12, -127], [16, -160]], 0)
    p.shape(trim, box(-37, -132, 74, 6), FINE, KEY).shape(trim, box(-38, -209, 76, 7), THIN, KEY)
    p.shape(as('#fff6e2'), oval(0, -166, 24), THIN, KEY).line(oval(0, -166, 20), 0.9, KEY, true)
    for (let i = 0; i < 12; i++) p.line([[Math.sin(i * 0.5236) * 16, -166 - Math.cos(i * 0.5236) * 16], [Math.sin(i * 0.5236) * 19, -166 - Math.cos(i * 0.5236) * 19]], 1.5, KEY)
    p.line([[0, -166], [1.6, -155]], 2.8, KEY).line([[0, -166], [8, -151]], 1.8, KEY).dot(0, -166, 2, KEY)
    p.shape(tile, [[-44, -208], [-26, -228], [26, -228], [44, -208]], THIN, KEY).shape(tile, [[-22, -228], [0, -250], [22, -228]], THIN, KEY)
    p.fill(as('#a04a38'), comb(9, (i) => [[-36 + i * 9, -209], [-22 + i * 5.5, -227]], 0.9), 0)
    p.line([[0, -250], [0, -264]], 2, KEY)
    // Watermelons, piled up by somebody who has done it before.
    for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - row; i++) p.shape(as('#5f8f5b'), oval(-126 + i * 13 + row * 6.5, -6 - row * 10, 7.2, 6), FINE, KEY)
      .line(curve([[-126 + i * 13 + row * 6.5, -12 - row * 10], [-124 + i * 13 + row * 6.5, -6 - row * 10], [-126 + i * 13 + row * 6.5, 0 - row * 10]]), 1, as('#35563d'))
    passer(p, -140, 0, '#8f5b77', { hat: '#e9cf9a' }, 44)
    // Mai in a row, waiting to be fallen in love with.
    for (const x of [96, 128, 160]) {
      p.shape(as('#4b7fae'), [[x - 8, -14], [x + 8, -14], [x + 6, 0], [x - 6, 0]], FINE, KEY).line([[x, -14], [x + 1, -34]], 2, KEY)
      for (let i = 0; i < 9; i++) p.fill(as(i % 3 ? '#ffd23c' : '#ffe98a'),
        leafy(x + Math.cos(i * 2.4) * Math.sqrt(i) * 5, -42 + Math.sin(i * 2.4) * Math.sqrt(i) * 5, 6, 5, 5), 0)
    }
    passer(p, 184, 0, '#5f8fa8', {}, 46)
    passer(p, 112, 1, '#e8b64a', { hair: KEY }, 45)
    // He has been told to wait under the clock. So have they.
    for (const [x, c, hair] of [[-44, '#fbf4e2', ''], [40, '#c97f6d', ''], [54, '#e9ddcb', '#d9cfc9']] as const) passer(p, x, 0, c, { hair: hair ? as(hair) : KEY }, 45)
    p.shape(as('#8f5b77'), rect(-66, -16, 15, 16, 2), FINE, KEY).shape(as('#c99a63'), box(20, -17, 14, 17), FINE, KEY).line([[27, -17], [27, 0]], 1.4, as('#e07f96'))
    for (const [x, c] of [[-262, '#5f8fa8'], [-232, '#c8604a'], [-202, '#e9c25a'], [222, '#8fae93'], [252, '#5f7fb0']] as const) parked(p, x, 1, c)
    p.line([[-300, 0], [300, 0]], 2, KEY)
  },
}

const viaduct: Cut = {
  // The metro. It took them seventeen years, and it is on time now.
  w: 902, h: 206, under: 8, sharp: 0.62,
  draw(p) {
    const [face, dark, top] = [as('#d9b7ac'), as('#9a83a0'), as('#f6d3b8')]
    for (let i = 0; i < 24; i++) tuft(p, -440 + i * 38.6, -12 - (i % 3) * 3, 27 + (i % 4) * 5, 11 + (i % 3) * 4, i % 2 ? '#7f8a68' : '#69806a')
    for (let i = 0; i < 4; i++) {
      const x = -337.5 + i * 225
      p.wash([[0, face], [1, as('#a88d9c')]], [[x - 48, -166], [x - 44, -150], [x - 12, -128], [x - 12, 0], [x + 12, 0], [x + 12, -128], [x + 44, -150],
        [x + 48, -166]], undefined, undefined, 0.2)
      p.fill(dark, [[x + 2, -166], [x + 48, -166], [x + 44, -150], [x + 12, -128], [x + 12, 0], [x + 3, 0], [x + 5, -120]], 0)
      p.lines([[[x - 48, -166], [x - 44, -150], [x - 12, -128], [x - 12, -2]], [[x + 48, -166], [x + 44, -150], [x + 12, -128], [x + 12, -2]]], 1.3, KEY)
    }
    p.fill(face, box(-451, -184, 902, 20), 0).fill(dark, box(-451, -172, 902, 10), 0).fill(top, box(-451, -186, 902, 4), 0)
    p.fill(KEY, box(-451, -187, 902, 1.3), 0).fill(KEY, box(-451, -163, 902, 1.3), 0).fill(KEY, comb(4, (i) => [[-450 + i * 225, -184], [-450 + i * 225, -163]], 1.1), 0)
    for (let i = 0; i < 24; i++) tuft(p, -430 + i * 38.6, 2 - (i % 2) * 2, 25 + (i % 3) * 6, 9 + (i % 4) * 2, i % 3 ? '#4f6f62' : '#5f7a62')
    // Everybody who is going home with somebody else, and everything they are bringing.
    const parcel = (x: number, w: number, h: number, y = 0): void => {
      p.fill(KEY, box(x - 0.7, y - h - 0.7, w + 1.4, h + 1.4), 0).fill(as('#cf9f68'), box(x, y - h, w, h), 0).fill(as('#e58fa0'), box(x + w * 0.44, y - h, 2, h), 0)
        .fill(as('#e58fa0'), box(x, y - h * 0.55, w, 2), 0)
    }
    for (const [x, c, more] of [[-262, '#5f8fa8', { sit: true }], [-238, '#e8b64a', {}], [-196, '#a5586f', { hat: '#e9cf9a' }], [-60, '#fbf4e2', {}],
      [-34, '#c97f6d', { hair: as('#d9cfc9') }], [30, '#5f7fb0', { sit: true }], [178, '#8fae93', {}], [200, '#d98a9f', {}], [262, '#e9ddcb', { hat: '#e9cf9a' }],
      [404, '#5f8fa8', {}]] as const) passer(p, x, 6, c, more, 44)
    parcel(-280, 20, 15, 6)
    parcel(-222, 17, 17, 6)
    parcel(-220, 13, 11, -11)
    parcel(-52, 12, 13, 6)
    parcel(6, 18, 14, 6)
    parcel(212, 21, 18, 6)
    parcel(216, 14, 10, -12)
    parcel(414, 16, 13, 6)
  },
}

const station: Cut = {
  // The stop before the first stop: white ribs, like a fish that has been enjoyed.
  w: 316, h: 268, under: 8, sharp: 0.72,
  draw(p) {
    // Stairs down to the street, in glass.
    p.wash([[0, as('#b9a2b8')], [1, as('#8f7a9a')]], box(-132, -186, 62, 190)).line(box(-132, -186, 62, 190), 1.3, KEY, true)
    p.fill(as('#e9c6b4') + '80', [[-130, 0], [-130, -150], [-98, -184], [-80, -184]], 0)
      .fill(as('#6d5a80'), comb(9, (i) => [[-132, -168 + i * 19], [-70, -168 + i * 19]], 1.4, true), 0)
    p.fill(as('#59406b'), box(-118, -34, 34, 38), 0)
    p.wash([[0, as('#d9b7ac')], [1, as('#9a83a0')]], box(-148, -190, 300, 29)).line(box(-148, -190, 300, 29), 1.3, KEY, true)
    p.wash([[0, as('#8a6c90')], [1, as('#eab394')]], [[-140, -190], [-128, -222], [138, -222], [146, -190]], undefined, undefined, 0)
    for (const [x, c] of [[-104, '#5f8fa8'], [-80, '#e8b64a'], [-46, '#c97f6d'], [6, '#fbf4e2'], [28, '#8f5b77'], [82, '#5f7fb0']] as const) passer(p, x, -190, c, {}, 31)
    const roof: Pt[] = [...curve([[-156, -212], [-112, -242], [-14, -260], [92, -250], [154, -224]], false, 6),
      ...curve([[150, -217], [84, -232], [-14, -239], [-106, -226], [-151, -205]], false, 6)]
    p.wash([[0, as('#ffeed8')], [1, as('#d3adb0')]], roof, undefined, undefined, 0.15).line(roof, 1.4, KEY, true)
    for (let i = 0; i < 12; i++) {
      const x = -132 + i * 24
      const y = -214 - Math.sin(((x + 156) / 310) * Math.PI) * 22
      p.line(curve([[x - 9, -190], [x - 7, -208], [x, y]]), 2.8, as(i % 2 ? '#fbe6d2' : '#a894b4'))
    }
    p.shape(as('#3f74ae'), box(-56, -182, 104, 13), 1.1, KEY).text('CÔNG VIÊN VĂN THÁNH', -4, -175, 8, as('#fff6ea'), undefined, 800)
  },
}

const train: Cut = {
  // White, blue, and at the front somebody who has the best window in the city.
  w: 352, h: 46, under: 2,
  lamps: [{ x: 168, y: -14, r: 40, strength: 0.8 }],
  draw(p) {
    for (let i = 0; i < 3; i++) {
      const x = -170 + i * 112
      const body: Pt[] = i === 2 ? [[x, 0], [x, -38], ...curve([[x + 80, -38], [x + 98, -32], [x + 110, -14], [x + 113, 0]], false, 4)] : box(x, -38, 109, 38)
      p.wash([[0, as('#fff6ea')], [1, as('#d9cbd0')]], body, undefined, undefined, 0).fill(as('#3f74ae'), box(x, -11, i === 2 ? 112 : 109, 6), 0)
      if (i === 2) p.fill(as('#3f74ae'), [...curve([[x + 86, -37.4], [x + 98, -32], [x + 110, -14], [x + 112, -5]], false, 4), [x + 100, -5], [x + 97, -11]], 0)
        .fill(as('#51395f'), [[x + 91, -31], [x + 98, -28], [x + 106, -16], [x + 93, -16]], 0)
      for (let k = 0; k < 4; k++) {
        const q = x + 9 + k * (i === 2 ? 20 : 25)
        p.fill(as('#ffe2a0'), box(q, -31, 17, 14), 0)
        if ((i + k) % 3 !== 1) p.fill(as(['#5f7fb0', '#c8604a', '#8f5b77'][k % 3]!), oval(q + 8, -16.6, 5, 5, Math.PI, Math.PI * 2), 0)
          .fill(as('#d9a078'), oval(q + 8.6, -23.4, 3), 0).fill(KEY, oval(q + 8, -25.4, 3.2, 2), 0)
      }
      p.line(body, 1.3, KEY, true)
    }
  },
}
// The others on the road -----------------------------------------------------------------------------

/** They all wear softer colours and a softer line than you, so that nobody asks which one you are. */
const INK = as('#45343f')
const soft = (c: string, t = 0.2): string => as(blend(c, '#f0c6ac', t))
const SKIN = soft(C.skin, 0.06)
const STEEL = soft('#a9a09c')

interface Wear { coat: string; legs?: string; helmet: string; stripe?: string; mask?: string; hair?: string }

/** Wheels too fast to count the spokes. */
const wheels = (p: Print, back = -62, front = 62, r = 27): void => {
  for (const x of [back, front]) {
    p.shape(soft('#54453f', 0.1), oval(x, -r, r), 2, INK).fill(soft('#e9dccb'), oval(x, -r, r * 0.68), 0).line(oval(x, -r, r * 0.68), 1.3, INK, true)
    for (const a of [0.3, 2.4, 4.5]) p.line(oval(x, -r, r * 0.45, r * 0.45, a, a + 1.4), 1.8, soft('#b5a79d'))
    p.shape(STEEL, oval(x, -r, 4.6), 1.4, INK)
  }
}

/** The bike everybody has. `cart` is the front half of one, with something else behind it. */
const moto = (p: Print, trim: string, cart = false): void => {
  const c = soft(trim)
  wheels(p, cart ? 62 : -62)
  p.at(0, -29, () => {
    if (!cart) {
      p.shape(c, curve([[-97, -14], [-90, -32], [-68, -42], [-40, -40], [-24, -20], [-32, -16], [-44, -30], [-64, -34], [-82, -26], [-90, -10]], true), 1.9, INK)
      p.shape(soft(C.red, 0.1), oval(-93, -25, 5, 3.6), 1.4, INK)
      p.shape(STEEL, curve([[-30, 8], [-88, 3], [-91, 12], [-30, 18]], true), 1.7, INK)
    }
    p.shape(STEEL, curve([[-20, -8], [-4, -16], [18, -12], [24, 4], [12, 17], [-12, 16], [-22, 6]], true), 1.9, INK).line(oval(0, 2, 7.6), 1.4, INK, true)
    p.shape(c, curve([[-24, -48], [-10, -50], [14, -30], [30, -26], [46, -58], [54, -58], [40, -14], [20, -12], [-4, -18], [-24, -32]], true), 2, INK)
    p.line([[55, -74], [63, 0]], 6.4, INK).line([[55, -74], [63, 0]], 3.4, STEEL)
    p.shape(c, curve([[35, -20], [46, -36], [64, -39], [84, -30], [94, -12], [88, -10], [78, -24], [62, -32], [48, -28], [40, -16]], true), 1.9, INK)
    p.shape(soft('#fbf1e2', 0.12), curve([[50, -72], [60, -64], [55, -38], [42, -8], [28, 4], [23, -2], [35, -18], [45, -46]], true), 2, INK)
    p.shape(soft(C.dark, 0.1), curve([[cart ? -30 : -66, -52], [cart ? -24 : -58, -57], [8, -56], [34, -52], [36, -47], [12, -45], [cart ? -26 : -60, -45]], true), 1.8, INK)
    p.shape(soft('#ffe39a', 0), oval(65, -74, 7, 8), 1.8, INK).line(curve([[46, -82], [54, -80], [60, -84]]), 3.6, INK).line([[54, -82], [50, -101]], 1.5, INK)
      .shape(soft(C.sky), oval(49, -105, 5.4, 4.6), 1.5, INK)
  })
}

/** A head in its helmet, chin at (x, y). */
const head = (p: Print, x: number, y: number, { helmet, stripe = '#fbf4e2', mask, hair }: Wear, size = 1, flip = 1): void => {
  p.at(x, y, () => {
    if (hair) p.shape(soft(hair, 0.1), curve([[-8, -20], [-17, -10], [-21, 8], [-19, 22], [-10, 24], [-4, 10], [2, -4]], true), 1.6, INK)
    p.shape(SKIN, curve([[-14, -21], [10, -23], [14, -15], [16.4, -11], [12, -8], [9, 0], [-2, 3], [-12, -4]], true), 1.8, INK)
    if (mask) p.shape(soft(mask), curve([[-3, -11], [8, -13], [15, -12], [14, -5], [9, 2], [-2, 4], [-10, -3]], true), 1.5, INK).line([[-3, -10], [-12, -15]], 1.2, INK)
    else p.line(curve([[4, -4.6], [8, -3.2], [11, -5.6]]), 1.4, INK).fill(soft(C.pink, 0), oval(2, -8, 3.2, 2.6), 0)
    p.dot(8, -15.4, 1.7, INK).line(curve([[4, -19], [7, -20.6], [11, -19]]), 1.3, INK)
    p.shape(soft(helmet, 0.12), curve([[-19, -14], [-20, -26], [-11, -37], [2, -38], [13, -30], [16, -20], [2, -21], [-12, -16]], true), 2, INK)
    p.line(curve([[-12, -36], [-7, -28], [-8, -18]]), 2.4, soft(stripe, 0.1)).line([[15, -20], [24, -18]], 2.8, INK).line(curve([[-10, -16], [-7, -4], [1, 3]]), 1.3, INK)
  }, 0, size * flip, size)
}

/** Whoever holds the bars. */
const driver = (p: Print, w: Wear, x = 0): void => {
  const [coat, legs] = [soft(w.coat, 0.14), soft(w.legs ?? '#48648a', 0.14)]
  p.at(x, -29, () => {
    p.shape(coat, curve([[-7, -57], [-9, -80], [-1, -108], [14, -118], [27, -112], [31, -96], [28, -74], [25, -55], [8, -53]], true), 2.1, INK)
    p.shape(legs, curve([[-6, -60], [16, -62], [40, -56], [47, -46], [38, -24], [30, -7], [18, -9], [26, -28], [28, -42], [4, -44], [-8, -48]], true), 2, INK)
    p.shape(soft(C.dark, 0.1), curve([[17, -9], [30, -7], [40, -3], [38, 1], [18, 0]], true, 4), 1.6, INK)
    p.shape(coat, curve([[9, -111], [21, -110], [30, -92], [55 - x, -86], [56 - x, -78], [26, -80], [14, -92]], true), 2, INK)
    p.shape(SKIN, oval(58 - x, -81, 4.6, 4), 1.5, INK).shape(SKIN, rect(10, -124, 11, 12, 3), 1.4, INK)
  })
  head(p, 20 + x, -149, w)
}

/** Whoever sits behind, holding on to something. */
const pillion = (p: Print, w: Wear, x: number, hands: Pt, y = 0): void => {
  const [coat, legs] = [soft(w.coat, 0.14), soft(w.legs ?? '#48648a', 0.14)]
  p.at(x, -31 + y, () => {
    p.shape(coat, curve([[-10, -56], [-12, -80], [-4, -106], [10, -115], [22, -108], [25, -92], [22, -72], [20, -54], [4, -51]], true), 2.1, INK)
    p.shape(legs, curve([[-10, -60], [10, -62], [32, -54], [37, -44], [30, -24], [22, -10], [12, -12], [18, -28], [19, -41], [0, -43], [-11, -48]], true), 2, INK)
    p.shape(soft(C.dark, 0.1), curve([[10, -12], [22, -10], [31, -6], [29, -2], [10, -3]], true, 4), 1.6, INK)
    const [hx, hy] = [hands[0] - x, hands[1] + 31 - y]
    p.shape(SKIN, rect(5, -120, 11, 11, 3), 1.4, INK).line([[8, -101], [16, -84], [hx, hy]], 13, INK).line([[8, -101], [16, -84], [hx, hy]], 9.4, coat)
      .shape(SKIN, oval(hx, hy, 4.6, 4), 1.4, INK)
  })
  head(p, 14 + x, -147 + y, w)
}

/** A plank on a frame, for everything that has to come along. */
const rack = (p: Print, from: number, to = -14, y = -90): void => {
  p.line([[from + 20, y + 4], [-58, -34]], 2.6, INK).line([[from + 44, y + 4], [-58, -34]], 1.8, INK)
  p.shape(soft(C.brown), rect(from, y, to - from, 6.6, 1.4), 1.9, INK)
}

/** Five round petals. */
const bloom = (x: number, y: number, s: number, turn: number): Pt[] => Array.from({ length: 20 }, (_, i): Pt => {
  const [a, k] = [turn + (i / 20) * Math.PI * 2, s * (0.62 + 0.42 * Math.abs(Math.cos((i / 20) * Math.PI * 5)))]
  return [x + Math.cos(a) * k, y + Math.sin(a) * k]
})

/** A crown of mai, the yellow flower the South keeps for these days: gold in the shade, then the flowers, then the ones the light has found. */
const crown = (p: Print, cx: number, cy: number, rx: number, ry: number, n: number, seed: number, s = 9): void => {
  const r = rng(seed)
  for (let i = 0; i < 11; i++) {
    const [a, d] = [i * 2.399 + seed, Math.sqrt((i + 0.4) / 11) * 0.8]
    p.fill(soft(i % 3 ? '#d08a24' : '#b9742a', 0.1), leafy(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * 0.3, ry * 0.27, 9), 0)
  }
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * 2.399, Math.sqrt((i + 0.3) / n)]
    const [x, y] = [cx + Math.cos(a) * rx * d + (r() - 0.5) * s, cy + Math.sin(a) * ry * d + (r() - 0.5) * s]
    const sun = -(x - cx) / rx * 0.5 - (y - cy) / ry + (r() - 0.5) * 0.7
    p.fill(as(sun > 0.45 ? '#ffe98a' : sun > -0.35 ? '#ffd23c' : '#efb02c'), bloom(x, y, s * (0.8 + r() * 0.45), r() * 6), 0)
    if (i % 2) p.dot(x, y, s * 0.17, as('#c5622a'))
  }
}

const riderMai: Cut = {
  // A tree in flower doing forty kilometres an hour. There is somebody under it.
  w: 292, h: 336, under: 6, sharp: 0.78,
  draw(p) {
    p.at(34, 0, () => {
      moto(p, '#3f8a86')
      rack(p, -126)
      const pot = [[-122, -134], [-48, -134], [-58, -92], [-112, -92]] as const
      p.shape(soft('#4b7fae', 0.12), pot, 2, INK).shape(soft('#4b7fae', 0.12), rect(-127, -143, 84, 10, 2), 1.9, INK)
      p.line(curve([[-116, -112], [-102, -122], [-94, -108], [-82, -120], [-72, -108], [-56, -116]]), 2.6, soft('#f3ead9', 0.05))
      p.line([[-119, -127], [-58, -94]], 2, soft(C.red)).line([[-51, -127], [-112, -94]], 2, soft(C.red))
      driver(p, { coat: '#c9653c', helmet: '#6f9fb8', stripe: '#fbf4e2', mask: '#9fc4c4' })
      // An old trunk, bent by somebody patient.
      const bark = soft('#6d4a35', 0.08)
      const boughs: Path[] = [curve([[-86, -142], [-96, -166], [-76, -186], [-92, -212], [-72, -240], [-78, -282]]), curve([[-82, -190], [-46, -210], [-14, -238]]),
        curve([[-90, -212], [-126, -230], [-152, -258]]), curve([[-90, -170], [-128, -186], [-150, -198]]), curve([[-76, -236], [-44, -262], [-34, -292]]),
        curve([[-46, -210], [-10, -208], [16, -214]])]
      boughs.forEach((b, i) => p.line(b, i ? 6.4 : 12, INK).line(b, i ? 3.4 : 8.4, bark))
      crown(p, -68, -236, 100, 74, 92, 4)
      p.lines([curve([[-150, -212], [-128, -206], [-116, -218]]), curve([[-62, -184], [-42, -176], [-26, -188]]),
        curve([[-20, -236], [-2, -226], [14, -240]])], 1.5, as('#a86a1f'))
      for (const [x, y] of [[-150, -160], [-168, -196], [-138, -148], [-120, -158]] as const) p.fill(as('#ffd84a'), oval(x, y, 4, 2.6), 0)
      for (const [x, y, a] of [[-146, -278, 0], [-34, -306, 0.5], [24, -262, 1], [-104, -312, -0.4], [-10, -172, 2.2], [34, -226, 1.4]] as const)
        p.at(x, y, () => p.fill(soft('#6d9a4e', 0.08), curve([[0, 4], [5, -4], [0, -14], [-5, -4]], true, 3), 0), a)
    })
  },
}

const riderFamily: Cut = {
  // Three people and a rice cooker. The cooker has the best seat.
  w: 226, h: 204, under: 6, sharp: 0.78,
  draw(p) {
    moto(p, '#a8503c')
    pillion(p, { coat: '#d98a94', legs: '#5a4b63', helmet: '#f1e6d6', stripe: '#d98a94', hair: '#3a2a2a' }, -64, [-26, -104])
    // Its plug still thinks of the wall.
    p.line(curve([[-52, -104], [-86, -96], [-100, -112], [-118, -104]]), 1.7, INK).shape(soft('#f7efe2', 0), rect(-126, -109, 9, 8, 2), 1.5, INK)
      .line([[-126, -107], [-131, -107]], 1.6, INK).line([[-126, -103], [-131, -103]], 1.6, INK)
    p.shape(soft('#f7efe2', 0.02), curve([[-58, -92], [-61, -122], [-54, -131], [-18, -131], [-11, -122], [-14, -92]], true, 4), 2.1, INK)
    p.shape(soft('#c9c4c4'), curve([[-59, -128], [-52, -142], [-36, -146], [-20, -142], [-13, -128]], true, 4), 1.9, INK).shape(soft(C.dark), rect(-41, -152, 10, 6, 2), 1.5, INK)
    for (let i = 0; i < 5; i++) p.fill(soft(C.red, 0.1), oval(-36 + Math.cos(i * 1.257) * 6, -112 + Math.sin(i * 1.257) * 6, 4.2), 0)
    p.dot(-36, -112, 3, soft(C.yellow, 0))
    driver(p, { coat: '#4f7f8f', helmet: '#e3a13a', stripe: '#8a4a2a' }, -2)
    // The boy up front, under his father's old helmet. He is the one driving.
    p.shape(soft('#e8b64a', 0.05), curve([[33, -92], [32, -118], [42, -128], [53, -120], [54, -92]], true), 1.9, INK)
    head(p, 42, -124, { coat: '', helmet: '#c8402a', stripe: '#ffe08a' }, 0.86)
    p.line([[44, -114], [58, -112]], 8, INK).line([[44, -114], [58, -112]], 5, soft('#e8b64a', 0.05)).shape(SKIN, oval(60, -112, 3.6), 1.3, INK)
  },
}

const riderBalloons: Cut = {
  // There is a man in there. He can see everything he needs to see, which is a gap.
  w: 300, h: 318, under: 6, sharp: 0.78,
  draw(p) {
    moto(p, '#56749a')
    const knot: Pt = [-46, -104]
    const r = rng(9)
    const hues = ['#d9604c', '#f0b445', '#6fae9f', '#5f8fc0', '#e58fa2', '#f6ead6', '#a982b4', '#e88b4d']
    const all: [number, number, number, string][] = []
    for (let i = 0; i < 34; i++) {
      const [a, d] = [i * 2.399 + 0.5, Math.sqrt((i + 0.3) / 34)]
      all.push([-14 + Math.cos(a) * d * 114, -204 + Math.sin(a) * d * 86, 21 + r() * 7, hues[i % 8]!])
    }
    for (const [x, y] of all.slice(8, 20)) p.line([[x, y], knot], 0.9, INK)
    driver(p, { coat: '#7a8f58', helmet: '#3f6286', stripe: '#f0d9a8' })
    all.sort((a, b) => b[1] - a[1])
    for (const [x, y, s, c] of all) {
      if (Math.hypot(x - 40, (y + 166) * 1.1) < 34) continue
      p.shape(soft(c, 0.1), curve([[x, y - s], [x + s * 0.82, y - s * 0.35], [x + s * 0.55, y + s * 0.6], [x, y + s], [x - s * 0.55, y + s * 0.6],
        [x - s * 0.82, y - s * 0.35]], true, 5), 1.7, INK)
      p.fill(as('#fff3e2'), curve([[x - s * 0.5, y - s * 0.3], [x - s * 0.3, y - s * 0.7], [x - s * 0.18, y - s * 0.58], [x - s * 0.34, y - s * 0.2]], true, 4), 0)
      p.fill(INK, [[x - 2.6, y + s + 3.4], [x, y + s - 1], [x + 2.6, y + s + 3.4]], 0)
    }
    // One of them is a fish.
    const fish = soft('#e8703c', 0.02)
    p.shape(fish, curve([[-128, -236], [-150, -254], [-150, -218]], true, 3), 1.7, INK)
      .shape(fish, curve([[-134, -236], [-112, -258], [-84, -254], [-70, -236], [-84, -218], [-112, -214]], true), 1.9, INK)
    p.shape(as('#fff6e4'), oval(-86, -242, 6.4), 1.4, INK).dot(-84.6, -242, 3, INK)
      .lines([curve([[-104, -250], [-98, -236], [-104, -222]]), curve([[-116, -248], [-111, -236], [-116, -224]]), curve([[-76, -232], [-80, -229], [-84, -230]])], 1.5, INK)
    // And one a rabbit, going home first class.
    const hare = as('#fdeedd')
    for (const [x, a] of [[44, -0.2], [62, 0.24]] as const) p.at(x, -292, () => p.shape(hare, oval(0, 0, 6.6, 20), 1.7, INK), a)
    p.shape(hare, oval(53, -258, 24, 22), 1.9, INK).dot(47, -262, 2.4, INK).dot(63, -262, 2.4, INK).lines([curve([[50, -252], [54, -249], [58, -252]])], 1.5, INK)
      .fill(soft(C.pink, 0), oval(42, -253, 4.4, 3), 0).fill(soft(C.pink, 0), oval(67, -253, 4.4, 3), 0)
  },
}

const riderFish: Cut = {
  // Twenty bags of goldfish, all looking the other way.
  w: 256, h: 270, under: 6, sharp: 0.78,
  draw(p) {
    p.at(26, 0, () => {
      moto(p, '#8a4a5e')
      rack(p, -146)
      const wood = soft('#a87445')
      for (const x of [-142, -18]) p.shape(wood, rect(x - 3, -262, 6, 172, 1), 1.7, INK)
      driver(p, { coat: '#d9b98a', helmet: '#4f6f8f', stripe: '#f0d9a8', mask: '#d9e2de' }, 4)
      const r = rng(77)
      for (let row = 0; row < 4; row++) {
        const y = -258 + row * 42
        p.shape(wood, rect(-147, y, 134, 4.6, 1), 1.6, INK)
        for (let i = 0; i < 5; i++) {
          const [x, sway] = [-130 + i * 25, (r() - 0.7) * 4]
          const bag = curve([[x, y + 4], [x + 6 + sway, y + 12], [x + 11 + sway, y + 27], [x + 5 + sway, y + 38], [x - 5 + sway, y + 38], [x - 11 + sway, y + 27],
            [x - 6 + sway, y + 12]], true, 4)
          p.fill(as('#cfe3de'), bag, 0)
          p.inside(bag, () => {
            p.wash([[0, as('#a5d2d2')], [1, as('#5f9fb4')]], box(x - 16, y + 16, 32, 26), undefined, undefined, 0)
            p.faint(0.7, () => p.fill(as('#ffffff'), curve([[x - 8 + sway, y + 14], [x - 4 + sway, y + 13], [x - 6 + sway, y + 32], [x - 9 + sway, y + 28]], true, 3), 0))
          })
          const [fx, fy, d] = [x + sway + (r() - 0.5) * 5, y + 25 + r() * 7, r() < 0.8 ? 1 : -1]
          p.fill(as(r() < 0.75 ? '#e8602a' : '#f6b13c'), curve([[fx + 6 * d, fy], [fx + 2 * d, fy - 3.4], [fx - 3 * d, fy - 1], [fx - 8.4 * d, fy - 4], [fx - 7 * d, fy],
            [fx - 8.4 * d, fy + 4], [fx - 3 * d, fy + 1], [fx + 2 * d, fy + 3.4]], true, 3), 0).dot(fx + 3.4 * d, fy - 0.6, 0.9, INK)
          p.line(bag, 1.3, INK, true).line([[x, y + 3], [x, y + 9]], 2.4, soft(C.red, 0))
        }
      }
    })
  },
}

const riderDog: Cut = {
  // The dog has been told that it is only a short ride.
  w: 262, h: 206, under: 6, sharp: 0.78,
  draw(p) {
    moto(p, '#7fae98')
    rack(p, -122)
    p.shape(soft('#8f5b77'), rect(-118, -140, 76, 48, 7), 2, INK).shape(soft('#8f5b77'), curve([[-92, -140], [-90, -149], [-70, -149], [-68, -140]], false, 3), 2.2, INK)
    for (const x of [-104, -56]) p.line([[x, -140], [x, -92]], 3, soft('#e9c98a', 0.05))
    p.shape(soft('#dcc9a2'), rect(-122, -160, 84, 13, 6), 1.8, INK).line(oval(-116, -153.5, 3.4), 1.3, INK, true)
    driver(p, { coat: '#e2b04a', legs: '#6b5a78', helmet: '#e59aa8', stripe: '#fbf4e2', hair: '#3a2a2a' }, -14)
    const [fur, tan] = [as('#fbeedd'), soft('#b97c4a', 0.08)]
    // Standing up, both paws on the bars, ears back, scarf out.
    p.at(7, 9, () => {
      p.shape(soft(C.red, 0.05), curve([[44, -140], [24, -146], [6, -136], [-16, -142], [-13, -128], [6, -124], [26, -130], [44, -128]], true), 1.9, INK)
      p.shape(fur, curve([[32, -78], [30, -104], [38, -132], [50, -140], [61, -130], [60, -104], [54, -78]], true), 2, INK)
      p.line([[52, -118], [63, -112]], 11, INK).line([[52, -118], [63, -112]], 7.6, fur)
      p.shape(tan, curve([[45, -162], [34, -170], [22, -168], [28, -158], [42, -152]], true, 4), 1.8, INK)
      p.shape(fur, curve([[38, -148], [40, -166], [52, -173], [64, -166], [78, -158], [83, -152], [78, -146], [62, -142], [50, -136]], true), 2, INK)
      p.shape(tan, curve([[40, -160], [44, -170], [55, -172], [60, -165], [54, -157], [44, -153]], true, 4), 0, tan)
      p.shape(INK, oval(82, -154, 3.6, 3), 0.6, INK).dot(63, -158.6, 2.2, INK).line(curve([[80, -149], [72, -146], [64, -147]]), 1.6, INK)
      p.shape(soft('#ea8f8a', 0), curve([[70, -147], [66, -132], [59, -130], [60, -144]], true, 4), 1.5, INK)
      p.shape(soft(C.red, 0.05), curve([[36, -142], [50, -134], [64, -140], [64, -130], [50, -123], [35, -132]], true, 4), 1.9, INK)
    })
  },
}

const riderWardrobe: Cut = {
  // Its door has not shut since the second set of lights.
  w: 256, h: 306, under: 6, sharp: 0.78,
  draw(p) {
    p.at(28, 0, () => {
      moto(p, '#c08a3a')
      rack(p, -122, -12)
      const wood = soft('#a8683c', 0.12)
      // The door swings out behind, and there is a mirror on it.
      p.shape(wood, [[-108, -288], [-150, -298], [-150, -112], [-108, -100]], 2.1, INK)
      p.wash([[0, as('#6f6f96')], [0.55, as('#e0a297')], [1, as('#ffd7a0')]], [[-114, -272], [-143, -279], [-143, -136], [-114, -128]], undefined, undefined, 0)
      p.fill(as('#ffe6bd'), [[-126, -150], [-126, -214], [-124, -238], [-122, -214], [-121, -148]], 0)
        .line([[-114, -272], [-143, -279], [-143, -136], [-114, -128]], 1.5, INK, true)
      p.shape(wood, box(-108, -292, 92, 200), 2.2, INK).shape(as('#4d3646'), box(-99, -282, 74, 180), 1.7, INK)
      p.shape(wood, [[-114, -302], [-10, -302], [-15, -291], [-109, -291]], 2, INK)
      // All of Sunday, on hangers.
      p.line([[-98, -268], [-26, -268]], 2.4, STEEL)
      for (const [x, c, long] of [[-86, '#e9ddcb', 56], [-68, '#d9705a', 64], [-50, '#7fa6a0', 52], [-36, '#e8b650', 60]] as const)
        p.line(curve([[x, -268], [x + 2, -273], [x + 3, -266]], false, 3), 1.2, INK)
        .shape(soft(c, 0.1), [[x - 5, -262], [x + 7, -262], [x + 11, -252], [x + 9, -262 + long], [x - 8, -262 + long], [x - 9, -252]], 1.5, INK)
      p.shape(wood, box(-99, -150, 74, 5), 1.6, INK)
      // The hen gets out at Long Khánh.
      p.shape(soft('#c9b48a'), curve([[-92, -103], [-94, -114], [-30, -114], [-32, -103]], true, 3), 1.6, INK)
      p.shape(soft('#b5623a', 0.06), curve([[-86, -122], [-80, -138], [-74, -126], [-56, -124], [-48, -138], [-40, -140], [-38, -128], [-44, -114], [-58, -106],
        [-76, -108]], true), 1.8, INK)
      p.fill(as(C.red), curve([[-46, -138], [-46, -145], [-42, -142], [-39, -146], [-37, -139]], true, 3), 0).dot(-42, -134, 1.4, INK)
        .fill(as(C.yellow), [[-38, -135], [-32, -132], [-38, -130]], 0)
      p.lines([[[-108, -190], [-150, -188]], [[-108, -190], [-16, -194]]], 2.4, soft(C.red))
      p.line([[-20, -196], [-20, -188]], 3, INK)
      driver(p, { coat: '#5f8a6a', helmet: '#c8402a', stripe: '#ffe08a' }, 10)
    })
  },
}

const riderBear: Cut = {
  // He won it at the works party. Now it wants to see Phú Yên.
  w: 236, h: 236, under: 6, sharp: 0.78,
  draw(p) {
    moto(p, '#d98a94')
    const [fur, pale] = [soft('#b98253', 0.12), soft('#e9cfa8', 0.1)]
    p.shape(fur, curve([[-100, -92], [-108, -130], [-92, -166], [-56, -172], [-30, -156], [-22, -118], [-26, -86], [-60, -82]], true), 2.2, INK)
    p.shape(pale, curve([[-60, -96], [-62, -126], [-46, -146], [-30, -134], [-26, -104], [-36, -90]], true), 0, pale)
    for (const x of [-96, -40]) p.shape(fur, oval(x, -216, 13), 2, INK).fill(pale, oval(x, -215, 7), 0)
    p.shape(fur, curve([[-108, -190], [-98, -214], [-70, -222], [-40, -214], [-28, -190], [-38, -166], [-68, -158], [-98, -166]], true), 2.2, INK)
    p.shape(pale, curve([[-62, -180], [-44, -190], [-28, -184], [-28, -170], [-46, -164], [-60, -170]], true), 1.6, INK)
    p.shape(INK, oval(-37, -184, 6, 4.4), 0.6, INK).line(curve([[-52, -172], [-44, -169], [-37, -178]]), 1.6, INK).dot(-60, -194, 3.2, INK).dot(-40, -198, 3, INK)
    p.shape(soft('#f0b445', 0.06), curve([[-92, -208], [-88, -226], [-70, -235], [-50, -229], [-42, -210], [-66, -213]], true), 2, INK)
      .line(curve([[-88, -209], [-74, -164], [-58, -160]]), 1.4, INK)
    driver(p, { coat: '#5f8fa8', legs: '#7a5a72', helmet: '#fbf4e2', stripe: '#d98a94', hair: '#3a2a2a' }, 6)
    // It holds on tight, as it was told.
    p.shape(fur, curve([[-52, -146], [-30, -150], [4, -132], [24, -120], [22, -106], [4, -108], [-24, -122], [-48, -126]], true), 2.1, INK)
      .line(curve([[14, -124], [10, -116], [13, -109]]), 1.4, INK)
    p.shape(fur, curve([[-64, -100], [-40, -108], [-4, -96], [14, -88], [16, -70], [0, -66], [-26, -76], [-58, -80]], true), 2.1, INK).shape(pale, oval(8, -78, 9, 11), 1.6, INK)
  },
}

const riderCart: Cut = {
  // A garden on three wheels. One tree would not stand still, so she is holding it.
  w: 356, h: 266, under: 6, sharp: 0.78,
  draw(p) {
    p.at(24, 0, () => {
      p.line([[-110, -40], [60, -40]], 6, INK).line([[-110, -40], [60, -40]], 3, STEEL)
      p.at(56, 0, () => {
        moto(p, '#4f7f5f', true)
        driver(p, { coat: '#8f4f43', helmet: '#7f97a8', stripe: '#fbf4e2' })
      })
      // Tree, pot, tree, pot.
      const mai = (x: number, foot: number, h: number, wide: number, seed: number): void => {
        const top = foot - 33
        p.shape(soft('#a8552f', 0.1), [[x - 17, foot - 28], [x + 17, foot - 28], [x + 12, foot], [x - 12, foot]], 1.8, INK)
          .shape(soft('#a8552f', 0.1), rect(x - 19, top, 38, 6, 1), 1.6, INK)
        for (const b of [curve([[x, top], [x - 6, top - h * 0.3], [x + 5, top - h * 0.6], [x, top - h * 0.92]]), curve([[x - 2, top - h * 0.16], [x - 18, top - h * 0.4]]),
          curve([[x - 2, top - h * 0.26], [x + 18, top - h * 0.5]])]) p.line(b, 5.4, INK).line(b, 2.8, soft('#6d4a35', 0.08))
        crown(p, x, top - h * 0.66, wide, h * 0.36, 26, seed, 8)
      }
      mai(-12, -66, 126, 33, 1)
      mai(-54, -66, 150, 36, 2)
      mai(-98, -66, 122, 33, 3)
      // His wife, facing the way they came.
      mai(-168, -84, 82, 27, 5)
      p.shape(soft('#5f86a8', 0.12), curve([[-144, -66], [-152, -96], [-144, -116], [-130, -120], [-118, -108], [-114, -66]], true), 2.1, INK)
      p.shape(soft('#4a4660', 0.14), curve([[-116, -72], [-140, -80], [-166, -72], [-170, -36], [-158, -34], [-154, -56], [-120, -52]], true), 2, INK)
        .shape(soft(C.red), curve([[-156, -36], [-170, -38], [-180, -32], [-178, -28], [-156, -29]], true, 3), 1.5, INK)
      head(p, -132, -122, { coat: '', helmet: '#e9c25a', stripe: '#c8402a', hair: '#3a2a2a' }, 1, -1)
      p.line([[-128, -106], [-144, -88], [-166, -96]], 12, INK).line([[-128, -106], [-144, -88], [-166, -96]], 8.6, soft('#5f86a8', 0.12))
        .shape(SKIN, oval(-168, -97, 4.6), 1.4, INK)
      p.shape(soft('#8a5a3a'), box(-158, -68, 178, 11), 2, INK)
      for (let i = 0; i < 9; i++) p.line([[-146 + i * 19, -68], [-146 + i * 19, -57]], 1.1, INK)
      p.shape(soft('#54453f', 0.1), oval(-72, -27, 27), 2, INK).fill(soft('#e9dccb'), oval(-72, -27, 18), 0).line(oval(-72, -27, 18), 1.3, INK, true)
      for (const a of [0.3, 2.4, 4.5]) p.line(oval(-72, -27, 12, 12, a, a + 1.4), 1.8, soft('#b5a79d'))
      p.shape(STEEL, oval(-72, -27, 4.6), 1.4, INK)
    })
  },
}

// On the pavement -----------------------------------------------------------------------------------

const almond: Cut = {
  // A sea almond, storey above storey like a pagoda. It turns red for Tết without being asked. Under it the wall of the kindergarten.
  w: 420, h: 452, under: 6, sharp: 0.74,
  draw(p) {
    p.wash([[0, as('#b59a9a')], [1, as('#7a7896')]], box(-204, -176, 408, 176)).line([[-204, -176], [204, -176]], 2, KEY)
    p.shape(as('#c4a9a4'), box(-208, -186, 416, 12), 2, KEY)
    for (const [x, w, h] of [[-170, 10, 60], [-60, 14, 90], [96, 9, 70], [160, 12, 50]] as const)
      p.fill(as('#6d6a88') + '55', [[x, -173], [x + w, -173], [x + w * 0.6, -173 + h], [x + w * 0.4, -173 + h]], 0)
    // What the children think a horse looks like.
    p.faint(0.62, () => {
      const [chalk, rose, mint] = [as('#f3dfc9'), as('#e8b7a0'), as('#a9c4bd')]
      p.line(oval(104, -104, 15), 3, rose, true)
      for (let i = 0; i < 8; i++) p.line([[104 + Math.cos(i * 0.785) * 20, -104 + Math.sin(i * 0.785) * 20],
        [104 + Math.cos(i * 0.785) * 28, -104 + Math.sin(i * 0.785) * 28]], 2.6, rose)
      p.lines([curve([[-130, -80], [-120, -92], [-70, -92], [-62, -112], [-44, -114], [-40, -104], [-52, -98], [-56, -76], [-128, -74]], true), [[-122, -74], [-126, -46]],
        [[-108, -74], [-106, -46]], [[-78, -74], [-80, -46]], [[-64, -74], [-60, -46]], curve([[-130, -80], [-142, -72], [-140, -56]])], 3, chalk)
      p.lines([[[-10, -46], [-10, -78]], curve([[-10, -78], [-22, -90], [-10, -100], [2, -90], [-10, -78]]), [[30, -46], [30, -86]],
        curve([[30, -86], [16, -98], [30, -110], [44, -98], [30, -86]])], 3, mint)
    })
    const bark = as('#6d5160')
    p.shape(bark, curve([[-22, 0], [-14, -60], [-13, -200], [-9, -420], [3, -420], [6, -200], [9, -60], [20, 0]], true, 4), 2, KEY)
    const r = rng(14)
    for (const [y, w, h, n] of [[-240, 176, 30, 7], [-318, 142, 28, 6], [-390, 92, 24, 4]] as const) {
      p.line(curve([[-w * 0.8, y + 2], [0, y + 26], [w * 0.8, y]]), 5, bark)
      const clumps = Array.from({ length: n }, (_, i): Pt => [((i + 0.5) / n - 0.5) * 2 * w, y - Math.sin(((i + 0.5) / n) * Math.PI) * h * 0.7 + (i % 2) * 7])
      const [rx, ry] = [(w / n) * 1.5, h * 0.72]
      for (const [x, q] of clumps) p.fill(as('#3f5a55'), leafy(x + 4, q + 9, rx * 1.04, ry, 10), 0)
      for (const [x, q] of clumps) {
        const c = leafy(x, q, rx, ry * 0.86, 10)
        p.fill(as('#5b7d62'), c, 0)
        p.inside(c, () => p.fill(as(y < -300 ? '#c9ae68' : '#8f9f63'), leafy(x - rx * 0.24, q - ry * 0.56, rx * 0.86, ry * 0.6, 9), 0))
        p.line(c.slice(0, Math.ceil(c.length * 0.56)), 1.3, KEY)
        // Single leaves have made up their minds.
        for (let k = 0; k < 5; k++) p.at(x + (r() - 0.5) * rx * 1.7, q + (r() - 0.45) * ry * 1.5, () =>
          p.fill(as(['#c2503c', '#e07a45', '#d9603f'][k % 3]!), curve([[-9, 0], [-1, -4.4], [8, -1], [1, 3.6]], true, 3), 0), (r() - 0.5) * 1.6)
      }
    }
    // And some of it on the pavement already.
    for (const [x, c] of [[-150, '#b8503f'], [-96, '#e88a52'], [54, '#b8503f'], [128, '#c97a4a']] as const) p.fill(as(c), oval(x, -2, 9, 3.4), 0)
  },
}

const pole: Cut = {
  // Nobody knows which of these is yours.
  w: 170, h: 560, under: 6, sharp: 0.8,
  draw(p) {
    p.wash([[0, as('#f0cdb0')], [0.24, as('#cdb6b4')], [0.3, as('#8f8ba2')], [1, as('#6f6c8c')]], [[-9, 0], [-6, -552], [6, -552], [9, 0]])
      .line([[-9, 0], [-6, -552], [6, -552], [9, 0]], 2, KEY, true)
    for (const y of [-526, -486, -446]) p.shape(as('#a28a94'), box(-46, y, 92, 7), 1.7, KEY)
    for (const y of [-526, -486, -446]) for (const x of [-40, -20, 20, 40]) p.shape(as('#e3cbbd'), oval(x, y - 5, 3.6, 5), 1.3, KEY)
    // The tangle.
    const r = rng(3)
    for (let i = 0; i < 13; i++) {
      const [x, y, w, h] = [(r() - 0.5) * 22, -424 + r() * 46, 18 + r() * 26, 10 + r() * 24]
      p.line(oval(x, y, w, h, r() * 3, 4 + r() * 3), 1.6, KEY)
    }
    for (const [x, y] of [[-30, -414], [14, -396], [-22, -372]] as const) p.shape(as('#7d7690'), box(x, y, 19, 25), 1.7, KEY).fill(as('#a59cb0'), box(x + 3, y + 4, 12, 4), 0)
    // At six it wakes the street. This week it plays the same song all day.
    p.shape(as('#b9b3bd'), [[4, -348], [16, -352], [46, -372], [46, -316], [16, -336], [4, -340]], 2, KEY).shape(as('#5d5474'), oval(46, -344, 8, 28), 1.8, KEY)
      .shape(as('#8f879f'), oval(46, -344, 3, 9), 1.3, KEY)
    // Rooms to let, wells to drill, and a cat that is not lost at all.
    p.shape(as('#e6d8c6'), [[-13, -178], [14, -180], [15, -142], [-12, -140]], 1.5, KEY).text('TÌM', -4, -172, 7, as('#a5341f'), undefined, 800)
      .text('MÈO', 8, -172, 7, as('#a5341f'), undefined, 800)
    p.fill(as('#d9964a'), curve([[-5, -146], [-7, -158], [-5, -165], [-1, -161], [4, -161], [8, -165], [9, -156], [7, -146]], true, 3), 0)
      .dot(-0.5, -156, 1, KEY).dot(4.4, -156, 1, KEY)
    p.shape(as('#d9c06a'), [[-11, -132], [11, -130], [10, -108], [-12, -110]], 1.4, KEY)
      .lines([[[-8, -125], [7, -124]], [[-8, -119], [7, -118]], [[-8, -114], [2, -113]]], 1.2, KEY)
  },
}

/** Wires from one pole to the next, ten metres on, and whoever sits on them. */
const wires = (seed: number) => ({ g, time }: Live): void => {
  const at = (i: number, q: number): number => [-531, -529, -491, -489, -452][i]! + 4 * q * (1 - q) * (13 + ((i * 7 + seed * 3) % 16) + Math.sin(time * 0.5 + i) * 1.4)
  g.strokeStyle = as('#3f2f4d')
  g.lineWidth = 1.5
  g.beginPath()
  for (let i = 0; i < 5; i++) for (let k = 0; k <= 12; k++) k ? g.lineTo(-500 + k * 83.34, at(i, k / 12)) : g.moveTo(-500, at(i, 0))
  g.stroke()
  g.fillStyle = as('#4a3444')
  g.beginPath()
  for (let n = 0; n < 5; n++) {
    const [i, q] = [[0, 2, 4, 2, 4][n]!, [0.62, 0.31, 0.54, 0.345, 0.76][(n + seed) % 5]!]
    // Every now and then one of them has to say something.
    const hop = Math.max(0, Math.sin(time * 1.1 + n * 2.3 + seed) - 0.93) * 60
    const [x, y, s] = [-500 + q * 1000, at(i, q) - hop, (n + seed) % 2 ? 1 : -1]
    g.moveTo(x - 9 * s, y - 2)
    g.quadraticCurveTo(x - 4 * s, y - 13, x + 3 * s, y - 11)
    g.quadraticCurveTo(x + 7 * s, y - 15, x + 9 * s, y - 9)
    g.lineTo(x + 12.4 * s, y - 8)
    g.lineTo(x + 8.4 * s, y - 6.4)
    g.quadraticCurveTo(x + 5 * s, y + 1, x - 3 * s, y - 0.4)
    g.lineTo(x - 15 * s, y + 5)
    g.closePath()
  }
  g.fill()
}

/** The song in the loudspeaker. */
const notes = ({ g, time }: Live): void => {
  g.fillStyle = as('#ffe2ae')
  for (let i = 0; i < 4; i++) {
    const q = (time * 0.13 + i / 4) % 1
    const [x, y] = [q * 150, -Math.sin(q * 2.4) * 58 + Math.sin(time * 2 + i * 2) * 5]
    g.globalAlpha = Math.min(1, q * 6) * (1 - q)
    g.beginPath()
    g.ellipse(x, y, 5.4, 4.2, -0.4, 0, Math.PI * 2)
    g.fill()
    g.fillRect(x + 3.6, y - 20, 1.9, 20)
    g.beginPath()
    g.moveTo(x + 3.6, y - 20)
    g.quadraticCurveTo(x + 12, y - 17, x + 11, y - 8)
    g.quadraticCurveTo(x + 9, y - 13, x + 3.6, y - 14)
    g.fill()
  }
}

interface Clothes { coat: string; legs: string; hat?: string; cap?: string; hair?: string; mask?: string; up?: boolean }
/** Somebody on foot, facing right, the middle of the feet at 0. `up` looks at what is on top of your load. */
const walker = (p: Print, w: Clothes, step = 0): void => {
  const [coat, legs] = [soft(w.coat, 0.14), soft(w.legs, 0.14)]
  for (const s of [-1, 1]) {
    const k = s * (5 + step * 7)
    p.shape(legs, curve([[-11, -80], [11, -80], [k + 8, -42], [k + 7, -6], [k - 6, -6], [k - 7, -42]], true, 4), 1.9, INK)
    p.shape(soft(C.dark, 0.1), curve([[k - 7, -7], [k + 7, -7], [k + 16, -2], [k + 15, 1], [k - 7, 1]], true, 3), 1.5, INK)
  }
  p.shape(coat, curve([[-15, -74], [-17, -106], [-10, -130], [4, -135], [15, -126], [17, -100], [15, -73]], true), 2, INK)
  p.at(2, -138, () => {
    p.shape(SKIN, rect(-6, -4, 11, 10, 3), 1.4, INK)
    if (w.hair) p.shape(soft(w.hair, 0.08), curve([[-8, -22], [-16, -14], [-17, 2], [-9, 4], [-2, -6]], true), 1.6, INK)
    p.shape(SKIN, curve([[-14, -21], [10, -23], [14, -15], [16.4, -11], [12, -8], [9, 0], [-2, 3], [-12, -4]], true), 1.8, INK)
    if (w.mask) p.shape(soft(w.mask), curve([[-3, -11], [8, -13], [15, -12], [14, -5], [9, 2], [-2, 4], [-10, -3]], true), 1.5, INK)
    else p.line(curve([[4, -4.6], [8, -3], [11, -5.6]]), 1.4, INK).fill(soft(C.pink, 0), oval(1, -8, 3.2, 2.6), 0)
    p.dot(8, -15.4, 1.7, INK)
    if (w.hat) p.shape(soft(w.hat, 0.06), [[-30, -17], [0, -43], [27, -20], [0, -20]], 2, INK).lines([[[-13, -20], [-1, -41]], [[13, -20], [1, -41]]], 0.9, INK)
    else if (w.cap) p.shape(soft(w.cap, 0.08), curve([[-16, -17], [-15, -30], [-3, -36], [9, -32], [13, -22], [25, -20], [24, -17], [8, -19]], true, 4), 1.9, INK)
    else p.shape(soft(w.hair ?? '#3a2a2a', 0.08), curve([[-16, -8], [-17, -24], [-6, -34], [8, -31], [13, -22], [2, -22], [-6, -14]], true), 1.7, INK)
  }, w.up ? -0.42 : 0)
}
/** A sleeve with a hand at the end of it. */
const arm = (p: Print, path: Path, coat: string): void => {
  const [hx, hy] = path.at(-1)!
  p.line(path, 12.4, INK).line(path, 9, soft(coat, 0.14)).shape(SKIN, oval(hx, hy, 4.6), 1.4, INK)
}

/** She has been at it since four. By the time you are gone it will look as if nobody had ever celebrated anything. */
const sweeper = (tilt: number, up: boolean): Cut => ({
  w: 220, h: 186, under: 8, sharp: 0.8,
  draw(p) {
    const tip: Pt = [62 + tilt * 34, -4]
    p.line([[8 - tilt * 6, -136], tip], 5, INK).line([[8 - tilt * 6, -136], tip], 2.4, soft('#c79a5c'))
    p.shape(soft('#b98a4a'), [[tip[0] - 7, -30], [tip[0] + 3, -30], [tip[0] + 20 + tilt * 7, 1], [tip[0] - 16 + tilt * 7, 1]], 1.7, INK)
    for (let i = -2; i < 3; i++) p.line([[tip[0] - 2 + i * 1.4, -28], [tip[0] + 2 + i * 6 + tilt * 7, 0]], 1, INK)
    walker(p, { coat: '#e8863a', legs: '#4f6480', cap: '#4f8a72', hair: '#3a2a2a', ...(up ? {} : { mask: '#cfe0dc' }), up }, 0.5)
    for (const y of [-112, -92]) p.fill(as('#fff2c8'), curve([[-16, y], [0, y + 2], [17, y - 1], [17, y + 6], [0, y + 9], [-17, y + 7]], true, 3), 0)
    arm(p, [[2, -122], [22 + tilt * 5, -104], [24 + tilt * 9, -88]], '#e8863a')
    for (const [x, y, c] of [[78, -2, '#d9813a'], [90, -4, '#c8503c'], [98, -1, '#e9b94a'], [86, -8, '#a5532f'], [104, -3, '#c97a4a']] as const)
      p.fill(as(c), oval(x, y, 6, 3), 0)
  },
})

const carrier: Cut = {
  // Two gardens on one shoulder. She does not wobble, the street does.
  w: 300, h: 196, under: 8, sharp: 0.78,
  draw(p) {
    for (const x of [-104, 108]) {
      p.lines([[[x, -128], [x - 28, -44]], [[x, -128], [x + 28, -44]], [[x, -128], [x, -44]]], 1.2, INK)
      for (let i = 0; i < 7; i++) p.fill(as(['#e8703c', '#f2b33a', '#ffd95a'][i % 3]!), bloom(x - 24 + i * 8, -54 - (i % 2) * 9, 10, i), 0)
      p.fill(as('#4f7f4a'), leafy(x, -44, 32, 8, 9), 0)
      p.shape(soft('#b98a4a'), curve([[x - 34, -44], [x + 34, -44], [x + 26, -20], [x - 26, -20]], true, 3), 1.9, INK)
        .line(curve([[x - 30, -32], [x, -28], [x + 30, -32]]), 1.2, INK)
    }
    walker(p, { coat: '#8f5b84', legs: '#4a4056', hat: '#e9c98a', hair: '#3a2a2a' }, 1)
    const bow = curve([[-110, -126], [-50, -137], [4, -141], [56, -137], [114, -126]])
    p.line(bow, 7, INK).line(bow, 3.8, soft('#c79a5c'))
    arm(p, [[4, -122], [26, -116], [28, -136]], '#8f5b84')
  },
}

const lottery: Cut = {
  // He has the winning number. He has all of them.
  w: 170, h: 190, under: 8, sharp: 0.85,
  draw(p) {
    walker(p, { coat: '#a9b7b9', legs: '#5a5468', cap: '#8a5a4a', hair: '#cfc6c0', up: true }, 0)
    p.shape(soft('#f3e6cf', 0), [[20, -112], [66, -120], [70, -72], [24, -66]], 1.9, INK).text('VÉ SỐ', 44, -109, 9.6, as('#a5341f'), undefined, 800)
    for (let k = 0; k < 6; k++) p.fill(as(['#e59aa8', '#8fb8c6', '#e9c25a'][k % 3]!), box(26 + (k % 3) * 13.4, -99 + Math.floor(k / 3) * 14, 11, 10), 0)
    arm(p, [[2, -120], [16, -98], [27, -78]], '#a9b7b9')
    p.shape(soft('#8f6a4a'), curve([[-20, -86], [-4, -88], [-3, -62], [-20, -62]], true, 3), 1.6, INK).line(curve([[-18, -86], [-4, -112], [10, -130]]), 2, INK)
  },
}

const fair: Cut = {
  // The flower market in the park. It is over at noon on the last day, and then it is a park again.
  w: 690, h: 112, under: 8, sharp: 0.78,
  draw(p) {
    const r = rng(8)
    // Behind: mai in blue pots and kumquats clipped like church spires, side by side, all the way down.
    for (let i = 0; i < 26; i++) {
      const x = -326 + i * 26 + (r() - 0.5) * 6
      if (i % 9 === 4) {
        p.line([[x, -24], [x, -100]], 1.6, KEY).shape(as(i > 9 ? '#c8604a' : '#5f8fa8'),
          curve([[x - 36, -88], [x - 17, -102], [x, -107], [x + 17, -102], [x + 36, -88]], false, 4), 1.4, KEY)
        p.fill(as('#f3dcc0'), [[x - 10, -90], [x - 5, -104], [x + 4, -104], [x + 10, -90]], 0)
      } else if (i % 3 === 1) {
        const h = 48 + r() * 14
        p.fill(as('#4b7fae'), box(x - 7, -34, 14, 10), 0).fill(as('#4f7f58'), curve([[x - 13, -34], [x - 2, -34 - h], [x + 2, -34 - h], [x + 13, -34]], true, 4), 0)
          .fill(as('#86a05f'), curve([[x - 12, -35], [x - 2, -34 - h], [x - 1, -34 - h * 0.6], [x - 4, -35]], true, 4), 0)
        for (let k = 0; k < 8; k++) p.fill(as('#f59a3a'), oval(x + Math.sin(k * 2.1) * (k + 1) * 1.1, -26 - h + k * (h / 9.4), 2.3), 0)
      } else {
        const y = -58 - r() * 12
        p.fill(as('#4b7fae'), box(x - 6, -33, 12, 9), 0).line([[x, -34], [x + 1, y]], 2, KEY)
        for (let k = 0; k < 9; k++) p.fill(as(k > 5 ? '#ffe98a' : k % 2 ? '#ffd23c' : '#eab02e'),
          bloom(x + Math.cos(k * 2.4) * Math.sqrt(k) * 4.6, y + Math.sin(k * 2.4) * Math.sqrt(k) * 4.2, 7, k), 0)
      }
    }
    p.wash([[0, as('#c99d92')], [1, as('#a07d88')]], box(-340, -26, 680, 28), undefined, undefined, 0.2)
    for (const [y, c, lit] of [[-14, '#d9602f', '#f5963f'], [0, '#f0b42c', '#ffe070']] as const) {
      const s = 7 + (y + 14) * 0.14
      for (let x = -334; x < 334; x += s * 1.9) {
        // A path every now and then, to walk up and down and not decide.
        if (Math.abs(((x + 340 + y * 3) % 128) - 64) < 10) continue
        p.fill(as(c), oval(x, y, s, s * 0.86, Math.PI, Math.PI * 2), 0).fill(as(lit), oval(x - s * 0.3, y - s * 0.34, s * 0.5, s * 0.36), 0)
          .fill(as('#8a4f3f'), box(x - s * 0.5, y, s, s * 0.4), 0)
      }
      if (y < 0) for (const [x, coat, hat] of [[-286, '#8f5b77', '#e9cf9a'], [-160, '#5f8fa8', ''], [-34, '#fbf4e2', ''], [84, '#8fae93', '#e9cf9a'],
        [226, '#c97f6d', '']] as const) soul(p, x, y + 3, 42, as(coat), { hat: hat && as(hat) })
    }
    // Four people and one kumquat tree. They have been walking round it for an hour.
    for (const [x, c] of [[122, '#5f7fb0'], [146, '#e8b64a'], [190, '#a5586f'], [212, '#e9ddcb']] as const) soul(p, x, 5, 44, as(c))
    p.fill(as('#4b7fae'), box(160, -8, 17, 13), 0).fill(as('#4f7f58'), curve([[155, -10], [168.5, -58], [182, -10]], true, 5), 0)
    for (let i = 0; i < 9; i++) p.fill(as('#f59a3a'), oval(168.5 + Math.sin(i * 2.1) * (i + 1) * 0.9, -49 + i * 4.3, 2.4), 0)
  },
}

/** Everybody who left even earlier: a river of them, far enough off to be one colour, with a light in front and a light behind. */
const RIDERS: readonly Path[] = [
  // One with a sack, two with a child between them, one with a tree, one with a box as big as himself.
  [[-24, -13], [-30, -22], [-31, -39], [-22, -46], [-13, -43], [-10, -36], [-4, -39], [-3, -52], [2, -57], [3, -60], [2, -66], [7, -71], [14, -69], [17, -63], [13, -56],
    [12, -47], [22, -42], [23, -36], [27, -26], [22, -12], [2, -9]],
  [[-24, -13], [-26, -24], [-19, -37], [-19, -51], [-15, -56], [-16, -62], [-11, -67], [-5, -65], [-3, -58], [-1, -53], [2, -57], [2, -66], [7, -71], [14, -69], [17, -63],
    [13, -56], [12, -47], [22, -42], [23, -36], [27, -26], [22, -12], [2, -9]],
  [[-24, -13], [-27, -24], [-27, -38], [-19, -40], [-19, -52], [-30, -55], [-40, -64], [-37, -78], [-28, -83], [-23, -93], [-11, -92], [-5, -84], [3, -80], [1, -68], [-7, -60],
    [-15, -52], [-15, -40], [-5, -40], [-2, -53], [4, -58], [5, -67], [12, -70], [17, -63], [13, -56], [12, -47], [22, -42], [23, -36], [27, -26], [22, -12], [2, -9]],
  [[-24, -13], [-34, -20], [-35, -64], [-7, -66], [-6, -40], [-2, -40], [0, -53], [4, -58], [4, -67], [10, -71], [16, -67], [17, -62], [13, -56], [12, -47], [22, -42],
    [23, -36], [27, -26], [22, -12], [2, -9]],
]
const river = ({ g, time, past }: Live): void => {
  const [gap, n] = [104, 18]
  const from = -past * 24 + time * 46
  const calm = g.globalAlpha
  for (let group = 0; group < 3; group++) {
    // Two in three stay away from the flower market, and all of them turn off where the town ends.
    const here = Math.min(1, Math.max(0, group ? Math.max((23 - past) / 4, Math.min((past - 31) / 4, (50 + group * 4 - past) / 5)) : (62 - past) / 6))
    if (!here) continue
    g.globalAlpha = calm * here
    const spots: [number, number, number][] = []
    for (let i = group; i < n; i += 3) {
      const x = (((i * gap + from + Math.sin(i * 7.1) * 34) % (gap * n)) + gap * n) % (gap * n) - (gap * n) / 2
      spots.push([x, ((i * 5) % 3 ? 0 : 4) + Math.sin(time * 5 + i * 2) * 0.5, i])
    }
    g.fillStyle = as('#957693')
    g.beginPath()
    for (const [x, y, i] of spots) {
      RIDERS[i % 4]!.forEach(([a, b], k) => (k ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)))
      g.closePath()
    }
    g.fill()
    // Wheels, helmets, lights.
    for (const [dots, r, c] of [[[[-16, -9], [19, -9]], 8.6, '#775c80'], [[[-16, -9], [19, -9]], 3.4, '#b093a2'], [[[9, -66.4]], 5.4, '#d9a79a'], [[[25, -37]], 2.8, '#ffe9b4'],
      [[[-29, -25]], 1.8, '#e0604a']] as const) {
      g.fillStyle = as(c)
      g.beginPath()
      for (const [x, y] of spots)
        for (const [dx, dy] of dots) {
          g.moveTo(x + dx + r, y + dy)
          g.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        }
      g.fill()
    }
  }
}


const dau: Cut = {
  // The old avenue trees, taller than anything the city has got round to building beside them. In May their seeds come down like helicopters.
  w: 170, h: 262, under: 8, sharp: 0.85,
  draw(p) {
    p.shape(as('#9a7f86'), curve([[-9, 0], [-5, -50], [-3, -190], [3, -190], [5, -50], [10, 0]], true, 4), 1.4, KEY)
      .fill(as('#d9b5a4'), [[-6, -4], [-3, -60], [-2, -180], [0, -180], [-0.5, -60], [-2, -4]], 0)
    const puffs = [[-36, -150, 27], [38, -158, 26], [-2, -166, 30], [-50, -186, 25], [50, -194, 25], [-20, -206, 30], [24, -216, 28], [2, -238, 21]] as const
    for (const [x, y, s] of puffs) p.line(curve([[0, -110 - Math.abs(x) * 0.4], [x * 0.5, y + 26], [x, y + 6]]), 2.6, as('#7d6472'))
      .fill(as('#3f5a58'), leafy(x + 3, y + 5, s, s * 0.72, 10), 0)
    for (const [x, y, s] of puffs) {
      const c = leafy(x, y, s * 0.95, s * 0.66, 10)
      p.fill(as(y < -180 ? '#6d8a62' : '#55765f'), c, 0)
      p.inside(c, () => p.fill(as(y < -180 ? '#d9b46a' : '#8fa066'), leafy(x - s * 0.3, y - s * 0.4, s * 0.76, s * 0.46, 9), 0))
      p.line(c.slice(0, Math.ceil(c.length * 0.6)), 1.3, KEY)
    }
  },
}
// The ground -----------------------------------------------------------------------------------------

/** A stretch of level ground between two depths, from one metre of the road to another. */
const strip = ({ g, x, y }: Field, from: number, to: number, far: number, near: number): void => {
  g.moveTo(x(from, far), y(far))
  g.lineTo(x(to, far), y(far))
  g.lineTo(x(to, near), y(near))
  g.lineTo(x(from, near), y(near))
  g.closePath()
}

/** Where your pavement ends and the traffic begins. */
const KERB = 5.4

const street = (f: Field): void => {
  const { g, x, y, m, at, w } = f
  g.fillStyle = as('#dcb3a0')
  g.beginPath()
  strip(f, -60, 120, 0.55, 0.665)
  strip(f, KERB, 120, 0.8, 0.845)
  strip(f, -60, KERB, 0.8, 1)
  g.fill()
  g.fillStyle = as('#8e7484')
  g.beginPath()
  strip(f, -60, 120, 0.665, 0.677)
  strip(f, KERB, 120, 0.845, 0.86)
  strip(f, KERB - 0.12, KERB, 0.8, 1)
  g.fill()
  // Paving stones, all of them running to one point.
  g.strokeStyle = as('#b98e88')
  g.lineWidth = Math.max(1, m(1) * 0.013)
  g.beginPath()
  const reach = w / 2 / m(0.8) + 1
  for (let k = Math.max(-60, Math.floor((at - reach) / 0.6)); k * 0.6 < Math.min(KERB, at + reach); k++) {
    g.moveTo(x(k * 0.6, 0.8), y(0.8))
    g.lineTo(x(k * 0.6, 1), y(1))
  }
  for (const d of [0.85, 0.905]) {
    g.moveTo(-9, y(d))
    g.lineTo(x(KERB - 0.12, d), y(d))
  }
  g.stroke()
  g.fillStyle = as('#e9cdb8')
  g.beginPath()
  for (let k = Math.floor((at - reach) / 2.4); k * 2.4 < at + reach; k++) strip(f, k * 2.4, k * 2.4 + 1, 0.735, 0.742)
  g.fill()
}

const quay = (f: Field): void => {
  const { g, x, at, w } = f
  const reach = w / 2 / f.m(1) + 1
  g.strokeStyle = as('#57475c')
  g.lineWidth = Math.max(1, f.m(1) * 0.016)
  g.beginPath()
  for (let k = Math.floor((at - reach) / 0.9); k < (at + reach) / 0.9; k++) {
    g.moveTo(x(k * 0.9, 1), f.top)
    g.lineTo(x(k * 0.9, 1) - 3, f.foot)
  }
  g.stroke()
}

// Below the quay ------------------------------------------------------------------------------------

/** The boats that bring the delta to town. Each has a red bow and a pair of eyes, so that it finds the way. */
const HULL: Path = curve([[-262, -46], [-226, -18], [-110, -5], [90, -5], [212, -20], [262, -66], [240, 8], [170, 30], [-180, 30], [-238, 10]], true)
const hull = (p: Print, wood: string): void => {
  p.shape(as(wood), HULL, 2.4)
  p.inside(HULL, () => {
    p.fill(as('#3a2c46') + '70', curve([[-262, 6], [-100, 14], [120, 12], [262, -14], [262, 40], [-262, 40]], true), 0)
    p.fill(as('#b8402e'), curve([[196, -30], [214, -4], [200, 40], [280, 40], [280, -80], [240, -60]], true, 4), 0)
  })
  p.line(curve([[-240, -14], [-110, 4], [90, 4], [198, -10]]), 1.6, as('#4d3440')).line(curve([[200, -18], [212, 2], [198, 28]], false), 1.8)
  p.shape(as('#fff3dd'), oval(222, -14, 11.4, 8.6), 2).shape(C.black, oval(224.5, -14, 4.6, 5.2), 0.6).dot(226, -16, 1.5, C.white)
}
/** Chrysanthemums trained into half a ball, as big as a washing-up bowl. */
const ball = (p: Print, x: number, y: number, s: number, c = '#f5b92e', lit = '#ffe06a'): void => {
  p.shape(as('#a5532f'), [[x - s * 0.62, y - s * 0.5], [x + s * 0.62, y - s * 0.5], [x + s * 0.44, y], [x - s * 0.44, y]], 1.8)
  p.fill(as('#4f7f4a'), leafy(x, y - s * 0.62, s * 1.02, s * 0.3, 9), 0)
  const dome: Pt[] = [...oval(x, y - s * 0.62, s, s * 0.98, Math.PI, Math.PI * 2), [x, y - s * 0.5]]
  p.shape(as(c), dome, 1.9)
  p.inside(dome, () => {
    p.fill(as(lit), oval(x - s * 0.3, y - s * 1.1, s * 0.66, s * 0.5), 0)
    for (let i = 0; i < 15; i++) p.dot(x + Math.cos(i * 2.4) * Math.sqrt(i / 15) * s * 0.92, y - s * 0.98 + Math.sin(i * 2.4) * Math.sqrt(i / 15) * s * 0.5, s * 0.075,
      as(i % 3 ? '#d98a1e' : '#fff3b4'))
  })
}
/** Straw over bent bamboo, and a lamp. */
const cabin = (p: Print, x: number, y: number, w: number, h: number): void => {
  const roof: Pt[] = curve([[x - w / 2, y], [x - w / 2 + 2, y - h * 0.6], [x - w * 0.3, y - h * 0.95], [x, y - h], [x + w * 0.3, y - h * 0.95],
    [x + w / 2 - 2, y - h * 0.6], [x + w / 2, y]], false, 5)
  p.shape(as('#c79a5c'), roof, 2.3)
  p.inside(roof, () => {
    p.fill(as('#8f6a5a'), curve([[x + w * 0.16, y - h * 1.1], [x + w * 0.2, y - h * 0.5], [x + w * 0.12, y + 4], [x + w, y + 4], [x + w, y - h * 1.1]], true, 4), 0)
    p.fill(as('#e3bd7a'), curve([[x - w * 0.5, y - h * 0.5], [x - w * 0.24, y - h * 0.98], [x - w * 0.02, y - h * 0.98], [x - w * 0.3, y - h * 0.4]], true, 4), 0)
  })
  for (let i = 1; i < 6; i++) p.line(curve([[x - w / 2 + (w * i) / 6 - 3, y - 2], [x - w / 2 + (w * i) / 6, y - h * 0.6], [x - w * 0.3 + (w * 0.6 * i) / 6, y - h * 0.95]]), 1.2,
    as('#6d4a3f'))
  p.shape(as('#3f2f4a'), curve([[x + w * 0.5, y], [x + w * 0.5 - 3, y - h * 0.55], [x + w * 0.31, y - h * 0.86], [x + w * 0.26, y - h * 0.4], [x + w * 0.28, y]], true, 4), 1.8)
}

const boatFlowers: Cut = {
  // Yellow half-balls from Sa Đéc. She has slept beside them for nine nights and will not say how she makes them so round.
  w: 540, h: 124, under: 34, sharp: 0.9,
  lamps: [{ x: -52, y: -62, r: 60, strength: 0.8, colour: '#ffcf7a', flicker: true }],
  draw(p) {
    for (const [x, s] of [[150, 22], [112, 24], [70, 24], [30, 22]] as const) ball(p, x, -22, s)
    cabin(p, -92, -10, 150, 100)
    for (const [x, s] of [[-206, 19], [172, 20], [132, 25], [90, 25], [48, 25], [8, 23]] as const)
      ball(p, x, -6 - (x > 150 ? 4 : 0) - (x < -200 ? 8 : 0), s, x === 90 || x === -206 ? '#e8703c' : '#f5b92e', x === 90 || x === -206 ? '#ffab6a' : '#ffe06a')
    hull(p, '#8a5a3c')
    // Breakfast, with her checked scarf round her neck. The first bowl is for the river.
    p.at(-190, -12, () => {
      p.shape(as('#4a4056'), curve([[-18, 2], [-16, -12], [6, -15], [26, -8], [27, 1]], true, 4), 2)
      p.shape(as('#7a5a8a'), curve([[-14, -8], [-16, -34], [-8, -48], [6, -49], [14, -36], [13, -8]], true), 2)
      p.shape(C.skin, curve([[-9, -72], [9, -74], [13, -66], [12, -57], [4, -50], [-5, -52]], true), 1.9)
      p.shape(C.black, curve([[-10, -56], [-13, -70], [-4, -79], [8, -77], [12, -69], [2, -70], [-3, -64], [-5, -55]], true, 4), 1).shape(C.black, oval(-13, -64, 6, 6.6), 1)
      p.lines([curve([[5, -65], [7.4, -66.4], [10, -65]]), curve([[4, -56.4], [7, -55.2], [9.6, -57]])], 1.4).fill(C.pink, oval(3, -60, 2.8, 2.2), 0)
      p.shape(C.white, curve([[-10, -50], [2, -46], [12, -51], [14, -44], [2, -38], [-11, -42]], true), 1.8)
        .lines([[[-6, -49], [-4, -41]], [[0, -47], [0, -39]], [[6, -48], [6, -40]]], 1.3)
      p.line([[-2, -36], [10, -26], [25, -32]], 9.4).line([[-2, -36], [10, -26], [25, -32]], 6.4, as('#7a5a8a')).shape(C.skin, oval(26, -33, 3.8), 1.4)
      p.shape(as('#fbf4e2'), curve([[18, -44], [38, -44], [34, -34], [22, -34]], true, 3), 1.8).line([[30, -44], [18, -60]], 1.4)
    })
    p.line([[-52, -76], [-52, -68]], 1.4).shape(as('#ffe9a8'), rect(-57, -69, 10, 13, 3), 1.6)
  },
}

const boatPumpkins: Cut = {
  // The pumpkins are for sale. The man is not, but he is on top of the ones that are ripe.
  w: 540, h: 116, under: 34, sharp: 0.82,
  draw(p) {
    cabin(p, -150, -12, 118, 88)
    const pumpkin = (x: number, y: number, s: number, c: string): void => {
      p.shape(as(c), curve([[x - s, y - s * 0.4], [x - s * 0.72, y - s * 0.96], [x, y - s * 0.9], [x + s * 0.72, y - s * 0.96], [x + s, y - s * 0.4], [x + s * 0.6, y],
        [x - s * 0.6, y]], true, 4), 2)
      p.fill(as('#ffc27a') + '90', oval(x - s * 0.5, y - s * 0.66, s * 0.26, s * 0.2), 0)
      p.lines([curve([[x - s * 0.36, y - s * 0.9], [x - s * 0.5, y - s * 0.45], [x - s * 0.3, y - 1]]),
        curve([[x + s * 0.36, y - s * 0.9], [x + s * 0.5, y - s * 0.45], [x + s * 0.3, y - 1]])], 1.3, as('#8f4a2a')).line([[x, y - s * 0.9], [x + 3, y - s * 1.16]], 3)
    }
    for (const [x, y, s, c] of [[-60, -10, 22, '#d9813a'], [-18, -10, 24, '#e8963f'], [28, -10, 23, '#d9813a'], [72, -10, 24, '#e39a4a'], [116, -11, 22, '#c9723a'],
      [156, -14, 20, '#e8963f'], [-38, -34, 21, '#e8a24a'], [6, -36, 22, '#d9813a'], [52, -35, 22, '#e8963f'], [96, -34, 20, '#d98a42']] as const) pumpkin(x, y, s, c)
    // Asleep since four, when he stopped rowing.
    p.shape(as('#46607f'), curve([[60, -52], [96, -54], [128, -40], [148, -34], [146, -26], [120, -30], [94, -42], [62, -42]], true), 2.1)
    p.shape(C.skin, curve([[144, -36], [158, -40], [162, -36], [150, -28]], true, 3), 1.6)
    p.shape(as('#b8604a'), curve([[2, -56], [20, -68], [50, -64], [68, -52], [62, -42], [20, -46], [2, -48]], true), 2.1)
    p.line(curve([[26, -62], [38, -74], [52, -60]]), 8.4).line(curve([[26, -62], [38, -74], [52, -60]]), 5.4, as('#b8604a')).shape(C.skin, oval(53, -59, 4), 1.4)
    p.shape(as('#e3c07a'), [[-30, -56], [-6, -80], [16, -58], [-6, -53]], 2).lines([[[-16, -58], [-7, -78]], [[4, -58], [-5, -78]]], 1, as('#8f6a3a'))
    hull(p, '#75503f')
    // Breakfast.
    p.shape(as('#6d5a6a'), [[-226, -26], [-198, -24], [-200, -12], [-223, -13]], 1.9).fill(as('#ff9a4a'), oval(-212, -26, 9, 3), 0)
    p.shape(as('#b9adb4'), curve([[-228, -46], [-227, -32], [-199, -30], [-196, -46]], false, 4), 2)
      .shape(as('#cfc4c8'), [[-231, -50], [-193, -50], [-194, -45], [-230, -45]], 1.7).line([[-215, -54], [-209, -54]], 3)
  },
}

const boatMai: Cut = {
  // Mai from Bến Tre, and a dog that has never been to town.
  w: 540, h: 138, under: 34, sharp: 0.82,
  draw(p) {
    for (const [x, h, seed] of [[-206, 96, 11], [-158, 112, 12], [-108, 100, 13], [-60, 116, 14], [-10, 104, 15], [40, 112, 16], [90, 96, 17]] as const) {
      p.shape(as('#4b7fae'), [[x - 17, -26], [x + 17, -26], [x + 13, -4], [x - 13, -4]], 1.9).line([[x - 13, -17], [x + 13, -17]], 1.4, as('#cfe0e6'))
      p.line(curve([[x, -26], [x - 5, -40], [x + 4, -54], [x, -76]]), 5.6).line(curve([[x, -26], [x - 5, -40], [x + 4, -54], [x, -76]]), 2.8, as('#7a5238'))
      crown(p, x, -26 - (h - 26) * 0.62, 29, (h - 26) * 0.4, 20, seed, 8)
    }
    hull(p, '#7f5443')
    // The dog, at the very front.
    p.shape(as('#d9a45c'), curve([[146, -12], [142, -30], [152, -44], [168, -42], [172, -28], [176, -14]], true), 2)
    p.shape(as('#d9a45c'), curve([[156, -44], [154, -58], [160, -66], [170, -62], [184, -56], [188, -51], [182, -46], [168, -42]], true, 4), 2)
      .shape(as('#8f5f3a'), curve([[156, -62], [148, -56], [150, -46], [158, -50]], true, 3), 1.6)
    p.dot(188, -52, 2.4).dot(172, -56, 1.6).line(curve([[146, -16], [134, -24], [132, -38]]), 5).line(curve([[146, -16], [134, -24], [132, -38]]), 2.6, as('#d9a45c'))
  },
}

/** Smoke from a pot of rice, or of whatever is left. */
const smoke = ({ g, time }: Live): void => {
  for (let i = 0; i < 6; i++) {
    const q = (time * 0.16 + i / 6) % 1
    g.globalAlpha = 0.5 * (1 - q) * Math.min(1, q * 8)
    g.fillStyle = as('#f3ddd4')
    g.beginPath()
    g.ellipse(Math.sin(q * 5 + i * 2) * 9 * q + q * 22, -q * 74, 4 + q * 12, 3.4 + q * 8, 0.4, 0, Math.PI * 2)
    g.fill()
  }
}

const hyacinth: Cut = {
  // It has come down the river all by itself, and it blooms while it waits.
  w: 190, h: 36, under: 12,
  draw(p) {
    const r = rng(31)
    p.fill(as('#3b4a5c'), curve([[-88, 0], [-60, -8], [0, -10], [62, -8], [88, 0], [50, 8], [-54, 8]], true), 0)
    for (let i = 0; i < 34; i++) {
      const [q, lean, h] = [r(), (r() - 0.5) * 16, 9 + r() * 11]
      const [x, y] = [-80 + ((i * 0.618) % 1) * 160, -4 + q * 7]
      p.fill(as(q > 0.5 ? (i % 2 ? '#6f9a62' : '#a3ad68') : i % 2 ? '#41685a' : '#54805f'),
        curve([[x, y], [x + lean - 6.4, y - h * 0.55], [x + lean, y - h], [x + lean + 6.4, y - h * 0.55], [x + 2, y]], true, 3), 0)
    }
    for (const x of [-46, 14, 60]) for (let k = 0; k < 7; k++)
      p.fill(as(k > 4 ? '#e3c6e6' : k % 2 ? '#c4a0d2' : '#a383c2'), oval(x + Math.cos(k * 2.4) * k * 0.8, -20 - k * 1.7, 3.6, 3.2), 0)
  },
}

const trays: Cut = {
  // Brought up from the boats before it was light, and lined up with a string: chrysanthemums, marigolds, cockscomb.
  w: 330, h: 30, under: 4,
  draw(p) {
    const r = rng(19)
    for (const [i, c, lit] of [[0, '#f0b42c', '#ffe27a'], [1, '#e2702c', '#ffa85a'], [2, '#f0b42c', '#ffe27a'], [4, '#b23a4e', '#e0647a'], [5, '#e2702c', '#ffa85a'],
      [6, '#f0b42c', '#ffe27a']] as const) {
      const x = -138 + i * 46
      p.fill(as('#4a7350'), leafy(x, -9, 23, 7, 11), 0)
      for (let k = 0; k < 15; k++) p.fill(as(k % 3 ? c : lit), leafy(x - 18 + ((k * 0.618) % 1) * 36, -12 - r() * 9, 5.4, 4.6, 5), 0)
      p.shape(as('#a87a52'), box(x - 21, -8, 42, 9), 1.7).line([[x - 20, -3.6], [x + 20, -3.6]], 1.1, as('#6d4a3a'))
    }
    p.shape(as('#b9adb4'), curve([[-10, 1], [-11, -14], [10, -14], [9, 1]], true, 3), 1.7).line(oval(0, -14, 9, 9, Math.PI, Math.PI * 2), 1.4)
      .line(curve([[-9, -10], [-19, -15], [-21, -21]]), 3.2)
  },
}

export const land: Land = {
  light: {
    sky: [[0, as('#28345f')], [0.28, as('#46527f')], [0.62, as('#c98a93')], [1, HAZE]],
    haze: HAZE,
    tint: TINT,
    dark: 0.16,
  },
  cuts: {
    farTown: town(1900, 34, 112, 3, blend(HOR, '#a97f97', 0.36)),
    nearTown: town(1900, 16, 62, 21, blend(HOR, '#a97f97', 0.7)),
    landmark,
    bitexco,
    home,
    washing,
    cat1: cat([[-14, -4], [-24, 6], [-24, 24], [-30, 38]]),
    cat2: cat([[-14, -4], [-23, 6], [-22, 22], [-12, 34]]),
    stall,
    blockA,
    blockB,
    market,
    viaduct,
    train,
    station, bars, plane, hyacinth, trays,
    boatFlowers, boatPumpkins, boatMai,
    almond, dau, pole, carrier, lottery, fair,
    sweep1: sweeper(0, false), sweep2: sweeper(1, false), sweep3: sweeper(0.4, true),
    riderMai, riderFamily, riderBalloons, riderFish, riderDog, riderWardrobe, riderBear, riderCart,
  },
  plain: { wash: [[0, HAZE], [0.3, as('#e3b196')], [1, as('#9d8088')]], marks: 'none', ink: KEY, paint: street },
  bank: { deep: 36, wash: [[0, as('#a58d88')], [1, as('#77667a')]], marks: 'none', ink: KEY, paint: quay },
  near: { wash: [[0, as('#d99a86')], [0.4, as('#8a6a84')], [1, as('#343a60')]], marks: 'lens', ink: as('#6f5a7e'), shine: as('#ffcf9c'), mirror: 0.4, glitter: 0.6, level: true },
  road: { tar: '#a3948f', edge: '#75686b', line: '#f0dcc4' },
  lay({ put, live }) {
    put('farTown', 35, 0.02)
    put('nearTown', 35, 0.035)
    put('bitexco', 35, 0.034, { across: 0.19, dx: -1.5 })
    put('landmark', 35, 0.03, { across: 0.19 })
    put('bars', 34, 0.02, { dx: -1.2, up: 2.55, moves: 'drift' })
    put('bars', 60, 0.021, { dx: 1.6, up: 3.5, size: 0.8, flip: true, moves: 'drift', pace: 0.7 })
    put('plane', 34, 0.025, { up: 4.15, size: 0.8, moves: 'fly', pace: 0.55 })
    put('viaduct', 62.4, 0.42)
    put('viaduct', 80.1, 0.42)
    // It comes out of the station when you are almost there, on a phone and on a computer alike.
    put('train', 51.08, 0.421, { dx: -3.25, up: 1.86, size: 0.88, rides: 2.3, when: [4.92, 99] })
    put('station', 62.4, 0.423, { dx: -3.25 })
    for (const [at, size, dx] of [[62.4, 1, 1.4], [62.4, 0.86, 3.3], [62.4, 1.06, 6.4], [62.4, 0.9, 9.3]] as const) put('dau', at, 0.5, { size, dx, flip: size < 1 })
    put('fair', 28.6, 0.56)
    put('market', 43, 0.59)
    put('blockA', 12.6, 0.598)
    put('blockB', 20.4, 0.598)
    live(0, 0.77, river, { rides: 1 })
    // Your side of the street.
    put('almond', -8, 0.864)
    put('stall', -4.32, 0.865)
    put('home', -0.9, 0.87)
    put('washing', 0.12, 0.872, { up: 3.72, moves: 'sway', pace: 1.4 })
    put('cat1', 0.84, 0.874, { up: 2.68, turns: ['cat2', 'cat1', 'cat1'], every: 0.9 })
    for (const at of [-2.9, 7.1, 17.1]) put('pole', at, 0.89)
    for (const at of [-7.9, 2.1, 12.1]) live(at, 0.891, wires(at + 9))
    for (const at of [-2.9, 17.1]) live(at, 0.892, notes, { dx: 0.5, up: 3.42 })
    put('sweep1', 4.5, 0.9, { turns: ['sweep2'], every: 0.8, when: [-99, -1.2] })
    put('sweep3', 4.5, 0.9, { when: [-1.2, 99] })
    put('carrier', 9.4, 0.9, { moves: 'sway', pace: 2 })
    put('lottery', 22, 0.9)
    // The traffic.
    const ride = (cut: string, at: number, rides: number, depth: number, pace = 3): void => put(cut, at, depth, { rides, moves: 'sway', pace })
    // From 11 to 15 there is nobody: view/street.ts has a crowd there.
    ride('riderCart', 9.4, 0.3, 0.965, 2)
    ride('riderWardrobe', 20.4, 0.32, 0.966)
    ride('riderFamily', 27, 0.55, 0.94)
    ride('riderMai', 33.4, 0.55, 0.94, 2.6)
    ride('riderBear', 40, 0.55, 0.94)
    ride('riderDog', 34.5, 0.3, 0.965)
    ride('riderBalloons', 49.6, 0.55, 0.94, 2.6)
    ride('riderFish', 56.2, 0.55, 0.94, 3.3)
    // The canal. While you pack on a phone there are papers all over the water. So there the first boat waits round the corner, and comes when you go.
    const first: Look = { moves: 'float', pace: 0.8, mirror: 0.3, dx: 1.6 }
    live(0.6, 0.9, ({ g }) => { first.dx = g.canvas.width / g.getTransform().a < 1000 ? 5 : 1.6 }, { rides: 1, when: [-20, 20] })
    put('boatFlowers', 0.6, 1.9, first)
    put('boatPumpkins', 15.4, 1.9, { moves: 'float', pace: 0.7, mirror: 0.3 })
    live(15.4, 1.9, smoke, { dx: -2.1, up: 0.55 })
    put('boatMai', 23.6, 1.94, { moves: 'float', pace: 0.8, mirror: 0.3 })
    put('boatFlowers', 33, 1.9, { moves: 'float', pace: 0.8, mirror: 0.3 })
    put('boatPumpkins', 42.6, 1.92, { moves: 'float', pace: 0.7, mirror: 0.3 })
    live(42.6, 1.92, smoke, { dx: -2.1, up: 0.55 })
    put('boatMai', 52, 1.94, { moves: 'float', pace: 0.8, mirror: 0.3 })
    for (const at of [-6.4, 4.6, 19.4, 28.4, 38, 48, 67.3]) put('trays', at, 1.3)
    for (const [at, depth, size] of [[-7, 1.62, 1], [-3.4, 2.7, 1.3], [5.4, 2.4, 1.2], [18, 2.9, 1.4], [28, 1.56, 0.9], [27, 2.6, 1.3], [38, 2.5, 1.2], [47.6, 1.6, 1],
      [48, 2.9, 1.4], [65.6, 2.3, 1.1], [66.2, 1.7, 1]] as const) put('hyacinth', at, depth, { size, moves: 'float', pace: 0.6, mirror: 0.25 })
  },
}
