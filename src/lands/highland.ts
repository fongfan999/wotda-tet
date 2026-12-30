import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { BANKS, billows, leafy, ridge } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Tây Nguyên, half past four in the afternoon. The earth is red, the coffee is in flower, all of it in the same week, and the gongs have been
 * taken down from the wall. Above everything stands the roof of the nhà rông, which is as high as a village can build without a single nail.
 */

const TINT = '#ffefd2'
/** A colour as it should look once the gold of the afternoon has been printed over it. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#fbdca0')
const KEY = q('#3a2320')
const [EARTH, EARTHLIT] = ['#b8593a', '#d98450']
const [LEAF, LEAFLIT, LEAFDARK] = ['#4c7a45', '#8fa552', '#29493a']
const BLOOM = '#fff6e0'
const CHERRY = ['#b03f68', '#e67b9d', '#f7b3c3', '#ffe3e2'] as const

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return v - Math.floor(v)
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t

// Coffee --------------------------------------------------------------------------------------------

/** A bush in the far country: its shadow on the red earth, its leaves, and the white that lies along every branch for about four days. */
type Bush = readonly [x: number, y: number, s: number]
function coffee(p: Print, bushes: readonly Bush[], air = 0): void {
  const c = (seen: string): string => blend(q(seen), HAZE, air)
  const part = (n: number, k: number, dx: number, dy: number): Pt[] => many(bushes.filter((_, i) => hash(i * 1.3 + n) < 0.94).map(([x, y, s], i) => oval(x + (dx + (hash(i + n) - 0.5) * 0.3) * s, y + dy * s, s * k, s * k * 0.72)))
  p.fill(c('#5d2f2a'), many(bushes.map(([x, y, s]) => oval(x + s * 0.4, y + s * 0.12, s * 1.1, s * 0.4))), 0)
    .fill(c(LEAFDARK), many(bushes.map(([x, y, s]) => oval(x, y - s * 0.5, s, s * 0.74))), 0).fill(c(LEAF), part(1, 0.72, -0.16, -0.62), 0)
    .fill(c('#dcdcc6'), part(2, 0.42, 0.3, -0.62), 0).fill(c(BLOOM), part(3, 0.5, -0.28, -0.86), 0).fill(c(BLOOM), part(4, 0.27, 0.36, -1), 0)
}

/** A round hill with coffee on it, row above row, as if somebody had combed it. */
const grove = (w: number, h: number, seed: number, air: number, turbines: readonly (readonly [x: number, tall: number])[] = []): Cut => ({
  w: w + 20, h: h + 70, under: 26, sharp: 0.8,
  draw(p) {
    const c = (seen: string): string => blend(q(seen), HAZE, air)
    const high = (x: number): number => h * (Math.exp(-((x / (w * 0.27)) ** 2)) * 0.86 + 0.3 * Math.exp(-(((x + w * 0.24) / (w * 0.14)) ** 2)) + 0.12 * Math.sin(x * 0.016 + seed)) * Math.min(1, (w / 2 - Math.abs(x)) / (w * 0.16))
    for (const [x, tall] of turbines) p.fill(q('#7f97a0'), [[x - 1.8, -high(x) + 3], [x - 0.9, -high(x) - tall], [x + 0.9, -high(x) - tall], [x + 1.8, -high(x) + 3]], 0)
    const crest = Array.from({ length: 61 }, (_, i): Pt => { const x = -w / 2 + (i * w) / 60; return [x, -high(x)] })
    p.wash([[0, c(EARTHLIT)], [0.55, c(EARTH)], [1, c('#93452f')]], [...crest, [w / 2, 24], [-w / 2, 24]], [-w * 0.4, 0], [w * 0.4, 0], 0.4)
    const rows = 13
    for (let k = 0; k < rows; k++) {
      const s = ((k + 0.35) / rows) ** 1.12
      const size = 3.7 + s * 4
      const row: Bush[] = []
      for (let x = -w * 0.49 + hash(k + seed) * 8; x < w * 0.49; x += size * 1.55) row.push([x, -high(x) * (1 - s) + 3 + s * 15, size * (0.86 + hash(x + k) * 0.28)])
      coffee(p, row, Math.max(0, air - s * 0.12))
    }
    // The sun is low on the left: the far side of the hill has the evening already.
    p.inside([...crest, [w / 2, 24], [-w / 2, 24]], () => p.wash([[0, '#6b3b5400'], [1, '#6b3b545c']], rect(-w / 2, -h * 1.4, w, h * 1.7, 0), [w * 0.02, -h * 0.4], [w * 0.36, 0], 0))
  },
})

/** Wind from the north-east, four months long. Three of them at a time turn round and look at it. */
const blades = (hubs: readonly (readonly [x: number, y: number, r: number])[]) => ({ g, time }: Live): void => {
  g.strokeStyle = q('#7f97a0')
  g.lineCap = 'round'
  for (const [i, [x, y, r]] of hubs.entries()) {
    g.lineWidth = r * 0.07
    g.beginPath()
    for (let k = 0; k < 3; k++) { const a = time * 0.8 + i * 1.3 + k * 2.094; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) }
    g.stroke()
  }
}

// Behind -------------------------------------------------------------------------------------------

const range = (h: number, lines: readonly (readonly [x: number, w: number, h: number, seed: number, peaks: number])[], lit: string, shade: string): Cut => ({
  w: 1900, h: h + 10, under: 4, sharp: 0.36,
  draw(p) {
    for (const [x, w, tall, seed, peaks] of lines) {
      const line = ridge(w, tall, seed, peaks, 0.5).map(([a, b]): Pt => [a + x, b])
      p.wash([[0, q(lit)], [1, q(shade)]], line, [x - w * 0.3, 0], [x + w * 0.4, 0], 0.4)
    }
    p.wash([[0, HAZE + '00'], [0.6, HAZE + 'a0'], [1, HAZE]], rect(-950, -h * 0.6, 1900, h * 0.6 + 6, 0), undefined, undefined, 0)
  },
})

/** Chư Đăng Ya has been asleep for a very long time. People plant sweet potatoes in it, and canna, and pumpkins, right up to the rim and down again on the inside. */
function crater(p: Print): void {
  const wide = (v: number): number => 74 + 226 * (1 - v) ** 1.75
  const at = (u: number, v: number): Pt => [wide(v) * Math.sin(u * 1.571) + 10 * Math.sin(v * 4), -164 * v + wide(v) * 0.13 * Math.cos(u * 1.571) + Math.sin(u * 7 + v * 5) * 2.4]
  const rim = Array.from({ length: 25 }, (_, i): Pt => at(-1 + i / 12, 1))
  const back = Array.from({ length: 25 }, (_, i): Pt => { const u = 1 - i / 12; const [x] = at(u, 1); return [x, -166 - Math.cos(u * 1.571) * 15 + Math.sin(u * 5 + 1) * 3.4] })
  p.wash([[0, q('#8a5b48')], [0.5, q('#a9744e')], [1, q('#c99a5c')]], [...rim, ...back], [-70, 0], [74, 0], 0.4)
  for (const [i, u] of [-0.5, -0.1, 0.35].entries()) p.fill(q(['#7c8c4a', '#b8593a', '#96a452'][i]!), many([[[wide(1) * u, -178], [wide(1) * (u + 0.26), -179], [wide(1) * (u + 0.3), -170], [wide(1) * (u + 0.05), -168]]]), 0)
  const colours = ['#c8633c', '#8d9a4c', '#6f8547', '#d9a850', '#a94d34', '#b7b25c', '#567444', '#cf7446']
  const rows = 11
  for (let k = 0; k < rows; k++) {
    const [v0, v1] = [(k / rows) ** 0.86, ((k + 1) / rows) ** 0.86]
    let u = -1
    for (let n = 0; u < 1; n++) {
      const next = Math.min(1, u + 0.1 + hash(k * 13 + n) * 0.2)
      const [a, b] = [u, next]
      const [skew0, skew1] = [(hash(k * 3 + n) - 0.5) * 0.05, (hash(k * 3 + n + 1) - 0.5) * 0.05]
      const seen = colours[Math.floor(hash(k * 5.3 + n * 2.7) * colours.length)]!
      p.fill(q(blend(seen, a < -0.1 ? '#ffe0a0' : '#5b4560', a < -0.1 ? 0.2 : Math.min(0.46, 0.14 + a * 0.4))), [at(a, v0), at((a + b) / 2, v0), at(b, v0), at(Math.min(1, b + skew1), v1), at((a + b) / 2, v1), at(Math.max(-1, a + skew0), v1)], 0.4)
      if (hash(k + n * 7) < 0.5) for (let j = 1; j < 4; j++) p.line([at(mix(a, b, j / 4), v0), at(mix(a, b, j / 4), v1)], 0.8, q(blend(seen, '#5b3a30', 0.4)))
      u = next
    }
  }
  p.line(rim, 1.3, q('#ffe9b8'))
  p.wash([[0, HAZE + '00'], [1, HAZE + 'e0']], rect(-320, -52, 640, 84, 0), undefined, undefined, 0)
}

/** A three-needle pine: a long bare leg, and flat clouds of green round its head. */
function pine(p: Print, x: number, y: number, h: number, air: number): void {
  const c = (seen: string): string => blend(q(seen), HAZE, air)
  p.line(curve([[x, y], [x + h * 0.02, y - h * 0.5], [x - h * 0.01, y - h * 0.96]]), h * 0.045, c('#6b4232')).line([[x - h * 0.012, y], [x - h * 0.004, y - h * 0.6]], h * 0.014, c('#e0905c'))
  const puffs = [[0, 0.97, 0.13], [-0.13, 0.84, 0.15], [0.14, 0.8, 0.15], [-0.02, 0.72, 0.17], [-0.19, 0.62, 0.13], [0.2, 0.6, 0.14], [0.02, 0.52, 0.12]] as const
  for (const [k, dx, dy, tone] of [[1, 0, 0, '#2a4c40'], [0.74, -0.03, -0.018, '#4d7348'], [0.42, -0.06, -0.034, '#a7a955']] as const)
    p.fill(c(tone), many(puffs.map(([a, b, r]) => oval(x + (a + dx) * h, y - (b - dy) * h, r * h * k, r * h * k * 0.46))), 0)
}

/** A lake that used to be a volcano, too: nobody has found the bottom, and at night, they say, it is warm. */
function lake(p: Print): void {
  const top = (x: number, k: number): number => k ? -44 - 26 * Math.sin(x * 0.009 + 1) - 12 * Math.sin(x * 0.021) : -80 - 34 * Math.sin(x * 0.0075 + 3.4) - 12 * Math.sin(x * 0.017 + 1)
  for (const [k, lit, shade, air] of [[0, '#8fa07a', '#5f8578', 0.34], [1, '#7f9355', '#476a4e', 0.12]] as const) {
    const line = Array.from({ length: 49 }, (_, i): Pt => { const x = -400 + (i * 800) / 48; return [x, top(x, k) * Math.min(1, (400 - Math.abs(x)) / 110)] })
    const r = rng(k + 5)
    const spots = Array.from({ length: k ? 40 : 34 }, (): number => -380 + r() * 760).sort((a, b) => a - b)
    if (!k) for (const x of spots) pine(p, x, top(x, k) * Math.min(1, (400 - Math.abs(x)) / 110) + 5, 22 + r() * 14, air)
    p.wash([[0, blend(q(lit), HAZE, air)], [1, blend(q(shade), HAZE, air)]], [...line, [400, 8], [-400, 8]], [-300, -80], [300, 0], 0.4)
    if (k) for (const [i, x] of spots.entries()) pine(p, x, top(x, k) * (0.5 + (i % 3) * 0.24) + 4, 34 + r() * 22, air)
  }
  const shore = curve([[-330, -4], [-250, -17], [-120, -23], [20, -21], [170, -24], [290, -15], [340, -3], [240, 6], [60, 10], [-160, 9]], true, 5)
  p.wash([[0, q('#5c8f8c')], [0.32, q('#86b7b9')], [0.7, q('#ffe2a4')], [1, q('#f3c583')]], shore, [0, -24], [0, 10], 0.3)
  p.inside(shore, () => { for (let i = 0; i < 26; i++) p.lens(-300 + hash(i) * 600, -14 + hash(i + 40) * 22, 26 + hash(i + 3) * 60, 1.5, i % 3 ? '#fff3cf' : q('#4d8088'), 0.75) })
  p.line(shore, 1.6, q('#a4553a'), true)
  // One dugout, two people, and no hurry at all.
  p.fill(KEY, curve([[-70, -7], [-60, -4], [-30, -4], [-18, -8], [-30, -1], [-60, -1]], true, 4), 0)
  tiny(p, -56, -4, 13, '#c8503a')
  tiny(p, -34, -4, 13, '#2f5f7a', { hat: '#ecd08c' })
}

/** Dray Nur, or Pongour, or the one behind your uncle's house: black columns of basalt, and a river that did not look where it was going. */
const FALLS: readonly (readonly [x: number, w: number, top: number])[] = [[-138, 16, -146], [-76, 66, -160], [-14, 20, -166], [44, 84, -162], [122, 22, -148]]
function falls(p: Print): void {
  const edge = curve([[-230, 0], [-216, -96], [-170, -140], [-120, -152], [-60, -163], [10, -167], [80, -160], [140, -148], [190, -128], [224, -80], [236, 0]], false, 5)
  p.wash([[0, q('#7d6a58')], [0.5, q('#5b5350')], [1, q('#4a4a55')]], edge, [-220, 0], [220, 0], 0.4)
  p.inside([...edge], () => {
    for (let i = 0; i < 46; i++) { const x = -224 + i * 10 + hash(i) * 5; p.line([[x, -170], [x + 2, -10]], 1 + hash(i + 2) * 1.6, q(i % 3 ? '#352f36' : '#a58a68')) }
    for (let i = 0; i < 26; i++) p.line([[-220 + hash(i * 3) * 440, -20 - hash(i) * 120], [-206 + hash(i * 3) * 440, -21 - hash(i) * 120]], 1.4, q('#352f36'))
  })
  for (const [i, [x, w, top]] of FALLS.entries()) {
    const veil = curve([[x - w * 0.42, top + 1], [x + w * 0.42, top + 1], [x + w * 0.5, -70], [x + w * 0.62, 0], [x - w * 0.62, 0], [x - w * 0.5, -70]], true, 4)
    p.wash([[0, q('#ffe9bd')], [0.5, q('#e4ece0')], [1, q('#fff8e6')]], veil, undefined, undefined, 0.2)
    p.inside(veil, () => p.lines(Array.from({ length: Math.ceil(w / 9) }, (_, k, all = Math.ceil(w / 9)): Pt[] => [[x + ((k + 0.5) / all - 0.5) * w * 0.8, top + 6 + hash(k + i * 5) * 40], [x + ((k + 0.5) / all - 0.5) * w * 1.1, -4]]), 1.2, q(i % 2 ? '#a9c4bd' : '#bcd0c4')))
  }
  // Forest on the edge above, and the spray below.
  const wood: Bush[] = Array.from({ length: 34 }, (_, i): Bush => { const x = -206 + i * 12.4; return [x, -156 + Math.abs(x) * 0.12 - hash(i) * 7 + (Math.abs(x) > 130 ? Math.abs(x) * 0.12 - 8 : 0), 9 + hash(i + 7) * 6] })
  p.fill(q('#2f4f3e'), many(wood.map(([x, y, s]) => oval(x, y - s * 0.6, s, s * 0.9))), 0).fill(q('#5d7f48'), many(wood.map(([x, y, s]) => oval(x - s * 0.2, y - s * 0.8, s * 0.7, s * 0.6))), 0).fill(q('#b2ae5a'), many(wood.map(([x, y, s]) => oval(x - s * 0.4, y - s, s * 0.34, s * 0.28))), 0)
  for (let i = 0; i < 16; i++) p.lens(-170 + hash(i) * 340, -2 - hash(i + 30) * 26, 90 + hash(i + 9) * 80, 20, '#fff6e2', 0.5)
}
const falling = ({ g, time }: Live): void => {
  g.strokeStyle = '#ffffff'
  g.lineWidth = 1.5
  g.globalAlpha = 0.75
  g.beginPath()
  for (const [i, [x, w, top]] of FALLS.entries()) for (let k = 0; k < 7; k++) {
    const t = (time * 0.42 + hash(i * 9 + k)) % 1
    const [a, y] = [x + (hash(k * 3 + i) - 0.5) * w * (0.8 + t * 0.3), top + (-top - 12) * t * t]
    g.moveTo(a, y)
    g.lineTo(a, y + 6 + t * 16)
  }
  g.stroke()
  g.globalAlpha = 1
}

/** Somebody far away: legs or a skirt, a coat, a head, perhaps something on the back. `t` is how tall. */
function tiny(p: Print, x: number, y: number, t: number, coat: string, { skirt, hat, pack, arms }: { skirt?: string; hat?: string; pack?: string; arms?: 'up' | 'out' } = {}): void {
  if (skirt) p.fill(q(skirt), [[x - t * 0.17, y - t * 0.06], [x - t * 0.13, y - t * 0.46], [x + t * 0.13, y - t * 0.46], [x + t * 0.17, y - t * 0.06]], 0).fill(q('#d8452f'), rect(x - t * 0.165, y - t * 0.17, t * 0.33, t * 0.055, 0), 0).fill(BLOOM, rect(x - t * 0.155, y - t * 0.25, t * 0.31, t * 0.03, 0), 0)
  else p.fill(KEY, [[x - t * 0.13, y], [x - t * 0.13, y - t * 0.44], [x + t * 0.13, y - t * 0.44], [x + t * 0.13, y]], 0)
  if (pack) p.fill(q(pack), [[x - t * 0.36, y - t * 0.8], [x - t * 0.08, y - t * 0.82], [x - t * 0.12, y - t * 0.36], [x - t * 0.28, y - t * 0.36]], 0)
  if (arms) p.lines([-1, 1].map((s): Pt[] => [[x + s * t * 0.12, y - t * 0.68], [x + s * t * 0.36, y - t * (arms === 'up' ? 0.92 : 0.54)]]), t * 0.085, q(coat))
  p.fill(q(coat), curve([[x - t * 0.17, y - t * 0.4], [x - t * 0.15, y - t * 0.66], [x, y - t * 0.77], [x + t * 0.15, y - t * 0.66], [x + t * 0.17, y - t * 0.4]], true, 3), 0)
  if (skirt) p.fill(q('#d8452f'), rect(x - t * 0.16, y - t * 0.62, t * 0.32, t * 0.05, 0), 0)
  p.fill(q('#eeb080'), oval(x, y - t * 0.87, t * 0.125), 0)
  p.fill(q(hat ?? '#2a201f'), curve([[x - t * 0.15, y - t * 0.86], [x - t * 0.12, y - t * 1.02], [x + t * 0.12, y - t * 1.02], [x + t * 0.15, y - t * 0.86]], true, 3), 0)
}

// The nhà rông ------------------------------------------------------------------------------------------

/** The long side of the roof, `u` from left to right and `v` from the eaves up to the ridge. It leans in as it rises, and the ridge hangs between two points like a hammock. */
const [EAVES, RIDGE] = [-84, -316]
const left = (v: number): number => -196 + 66 * (1 - (1 - v) ** 1.5) - 22 * v ** 6
const right = (v: number): number => 104 - 50 * (1 - (1 - v) ** 1.5) + 20 * v ** 6
const roof = (u: number, v: number): Pt => [mix(left(v), right(v), u), mix(EAVES, RIDGE, v) + Math.sin(u * Math.PI) * (4 * (1 - v) + 10 * v ** 3) - Math.abs(u * 2 - 1) ** 3 * 22 * v ** 5]
/** The narrow side, `w` from the corner in front to the one behind: a tall thin triangle that ends under the point of the ridge. */
const gable = (w: number, v: number): Pt => { const [x, y] = roof(1, v); return [mix(x, 182 - 118 * (1 - (1 - v) ** 1.45) + 14 * v ** 6, w), y - 17 * (1 - v) * w] }
const along = (f: (t: number) => Pt, n = 24): Pt[] => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function thatch(p: Print): void {
  const side = [...along((v) => gable(0, v)), ...along((v) => gable(1, 1 - v))]
  p.wash([[0, q('#94603a')], [1, q('#5d3a30')]], side, [70, 0], [180, 0], 0.4)
  const face = [...along((u) => roof(u, 0)), ...along((v) => roof(1, v)), ...along((u) => roof(1 - u, 1)), ...along((v) => roof(0, 1 - v))]
  p.wash([[0, q('#f7d083')], [0.42, q('#e0a653')], [1, q('#b0743b')]], face, [-180, -240], [104, -150], 0.5)
  const r = rng(11)
  // Bundle beside bundle, course above course: twenty centimetres thick, and every family has cut its share.
  const straws = (n: number, tall: number, wide: number, where: (a: number, b: number) => Pt): Pt[] => many(Array.from({ length: n }, (): Pt[] => {
    const [a, b] = [r(), r() * 0.96]
    const [[x, y], [z, w]] = [where(a, b), where(a, Math.min(1, b + tall * (0.5 + r())))]
    return [[x - wide, y], [x + wide, y], [z, w]]
  }))
  p.inside(face, () => p.fill(q('#c98d45'), straws(620, 0.07, 0.8, roof), 0).fill(q('#ffe3a0'), straws(420, 0.065, 0.7, (a, b) => roof(a * a * 0.9, b)), 0).fill(q('#8f5c32'), straws(420, 0.06, 0.6, (a, b) => roof(1 - a * a * 0.95, b)), 0))
  p.inside(side, () => p.fill(q('#7a4c34'), straws(200, 0.05, 0.7, gable), 0).fill(q('#b9834c'), straws(60, 0.04, 0.5, (a, b) => gable(a * 0.5, b)), 0))
  const courses = 9
  for (let k = 1; k < courses; k++) {
    const v = k / courses * 0.94
    const hem = (f: (t: number, v: number) => Pt, n: number): Pt[] => [...along((t) => f(t, v), n), ...Array.from({ length: n + 1 }, (_, i): Pt => { const [x, y] = f(1 - i / n, v); return [x, y + 1.4 + (i % 2) * 2.6 + r() * 1.2] })]
    p.fill(q('#a56d38'), hem(roof, 72), 0).fill(q('#4a2e2a'), hem(gable, 12), 0)
  }
  // The thick hem over the door.
  const eave = (f: (t: number) => Pt, n: number, colour: string): void => { p.fill(q(colour), [...along(f, n), ...Array.from({ length: n + 1 }, (_, i): Pt => { const [x, y] = f(1 - i / n); return [x, y + 7 + (i % 2) * 3 + r() * 2] })], 0) }
  eave((t) => gable(t, 0), 14, '#3d2726')
  eave((t) => roof(t, 0), 66, '#6e4429')
  // Right under the ridge: a band of woven bamboo, seen from the next village.
  const band = [...along((u) => roof(u, 0.905)), ...along((u) => roof(1 - u, 0.995))]
  p.fill(q('#5f2a22'), band, 0).lines([along((u) => roof(u, 0.915)), along((u) => roof(u, 0.99))], 1.5, q('#f6dca0'))
  p.fill(q('#f6dca0'), many(Array.from({ length: 21 }, (_, i): Pt[] => { const u = (i + 0.5) / 21; return [roof(u - 0.018, 0.955), roof(u, 0.931), roof(u + 0.018, 0.955), roof(u, 0.979)] })), 0)
  p.fill(q('#d8452f'), many(Array.from({ length: 20 }, (_, i): Pt[] => { const [x, y] = roof((i + 1) / 21, 0.955); return oval(x, y, 1.8) })), 0)
  // The narrow side has a sun on it.
  const [sx, sy] = gable(0.5, 0.5)
  p.fill(q('#e7c07a'), many([oval(sx, sy, 5, 8), ...Array.from({ length: 10 }, (_, i): Pt[] => { const a = i * 0.628; const [c, s] = [Math.cos(a), Math.sin(a)]; return [[sx + c * 6.4 - s * 1, sy + s * 10.4 + c * 1.4], [sx + c * 10.6, sy + s * 17], [sx + c * 6.4 + s * 1, sy + s * 10.4 - c * 1.4]] })]), 0).fill(q('#7a3a2c'), oval(sx, sy, 2, 3.4), 0)
  p.line(along((v) => roof(0, v)), 1.8, q('#ffeab4')).line(along((v) => roof(1, v)), 1.6, q('#6e4429')).line(along((v) => gable(1, v)), 1.4, q('#43292a'))
  // On the ridge a comb of fern tips and suns, and at each end the horns.
  const rail = along((u) => roof(u, 1), 30)
  p.line(rail, 5, q('#5f2a22')).line(rail.map(([x, y]): Pt => [x, y - 12]), 1.8, q('#5f2a22'))
  for (let i = 0; i < 21; i++) {
    const [x, y] = roof((i + 0.5) / 21, 1)
    if (i % 3 === 1) p.line(oval(x, y - 8, 5.6), 1.7, q('#7a3a2c'), true).dot(x, y - 8, 2.2, q('#d8452f'))
    else p.line([[x, y], [x, y - 17]], 1.9, q('#5f2a22')).line(curve([[x, y - 17], [x + 4, y - 20], [x + 5.4, y - 15.6], [x + 2.6, y - 14.6]], false, 4), 1.5, q('#5f2a22'))
  }
  for (const s of [-1, 1]) {
    const [x, y] = roof(s < 0 ? 0 : 1, 1)
    p.line(curve([[x - s * 8, y + 6], [x + s * 10, y - 10], [x + s * 17, y - 24], [x + s * 10, y - 33], [x + s * 3, y - 27], [x + s * 8, y - 22]], false, 6), 3.4, q('#5f2a22'))
  }
}

function rong(p: Print): void {
  // The hill it stands on: red earth trodden hard, and coffee down the slope.
  const yard = curve([[-372, 96], [-330, 34], [-240, 2], [-120, -9], [60, -11], [200, -8], [292, 8], [346, 42], [380, 96]], false, 6)
  p.wash([[0, q('#d98450')], [0.3, q('#c0633d')], [1, q('#a34c33')]], [...yard, [380, 104], [-372, 104]], [0, -10], [0, 90], 0.4)
  p.fill(q('#8a3f31'), curve([[-170, 2], [-60, -6], [130, -6], [292, -1], [306, 9], [130, 16], [-80, 14]], true, 4), 0)
  // Under the floor it is dark and cool. The young ones sit there.
  p.wash([[0, q('#3b2424')], [1, q('#6b3a30')]], [[-170, -52], [168, -64], [168, -8], [-170, 0]], [0, -54], [0, 0], 0.2)
  for (const x of [-140, -96, -52, -8, 36, 80, 120]) p.fill(q('#4d2f28'), rect(x + 14, -54, 6, 48, 0), 0)
  for (const [x, coat] of [[-104, '#c8503a'], [-92, '#ecb13a'], [56, '#5f9ab0'], [68, '#e8759a']] as const) tiny(p, x, -4, 13, coat)
  for (const [i, x] of [-166, -122, -78, -34, 10, 54, 94].entries()) p.fill(q('#8a5636'), rect(x - 4.4, -54, 8.8, 57, 0), 0).fill(q('#d79a5e'), rect(x - 4.4, -54, 2.8, 57, 0), 0).fill(q('#c4b49c'), rect(x - 6, 0, 12, 5 + (i % 2), 0), 0)
  p.fill(q('#6b4230'), rect(158, -66, 7, 62, 0), 0).fill(q('#6b4230'), rect(126, -60, 6, 60, 0), 0)
  // Walls of split bamboo, low, because the roof comes down so far.
  p.fill(q('#a4683c'), rect(-172, -90, 272, 40, 0), 0).fill(q('#6b4230'), [[100, -90], [166, -104], [166, -64], [100, -50]], 0)
  for (let i = 0; i < 54; i++) p.line([[-170 + i * 5, -84], [-170 + i * 5, -52]], 1, q(i % 2 ? '#7d4c30' : '#c98f55'))
  for (const x of [-152, -116, 24, 62]) p.fill(q('#4a2b26'), rect(x - 1, -78, 20, 18, 0), 0).lines([[[x + 5.6, -78], [x + 5.6, -60]], [[x + 12.4, -78], [x + 12.4, -60]], [[x, -69], [x + 18, -69]]], 1.2, q('#c98f55'))
  p.fill(q('#33201f'), rect(-62, -84, 30, 34, 0), 0).fill(q('#f0a24a'), rect(-56, -72, 18, 22, 0), 0).fill(q('#ffd98a'), rect(-52, -64, 10, 14, 0), 0)
  p.fill(q('#d79a5e'), rect(-178, -54, 280, 5.4, 0), 0).fill(q('#7d4c30'), [[102, -54], [170, -67], [170, -62], [102, -48.6]], 0)
  thatch(p)
  p.at(-24, 0, () => {
    // A platform in front of the door, and to it lead two trunks with steps cut into them. The number of steps is odd: even ones are for the dead.
    p.fill(q('#5b3428'), many([rect(-92, -38, 5, 48, 0), rect(-52, -38, 5, 48, 0), rect(4, -38, 5, 48, 0), rect(40, -38, 5, 48, 0)]), 0)
    p.fill(q('#eab878'), [[-88, -52], [40, -52], [50, -39], [-100, -39]], 0).fill(q('#8a5636'), rect(-100, -39, 150, 5, 0), 0).lines([-74, -48, -22, 4, 28].map((x): Pt[] => [[x, -52], [x * 1.13 - 2, -39]]), 1, q('#b87f48'))
    for (const [x, y] of [[-42, 0], [-12, 0]] as const) {
      p.fill(q('#7d4c30'), [[x - 4.6, -44], [x + 4.6, -44], [x + 0.6, 14 + y], [x - 11, 14 + y]], 0)
      for (let i = 0; i < 7; i++) { const [a, b] = [x - i * 0.9, -38 + i * 7]; p.fill(q('#ffdc9c'), [[a - 4.6, b], [a + 4.8, b], [a + 4, b + 2.8], [a - 5.4, b + 2.8]], 0) }
      // The head of the trunk is a fern tip, curled up.
      p.line(curve([[x, -42], [x + 1, -52], [x + 5, -58], [x + 9, -54], [x + 6, -50]], false, 5), 3, q('#7d4c30'))
    }
    for (const x of [-98, 47]) p.fill(q('#8a5636'), rect(x - 2, -58, 4, 22, 0), 0).fill(q('#d8452f'), rect(x - 2, -52, 4, 3, 0), 0).fill(BLOOM, rect(x - 2, -48, 4, 2, 0), 0)
    // Up there somebody beats the drum, somebody sweeps, and somebody has come with a gong on her back.
    p.fill(q('#a5482f'), curve([[14, -44], [12, -56], [30, -56], [28, -44]], true, 3), 0).fill(q('#f0d6a0'), oval(21, -57, 9, 2.8), 0)
    tiny(p, 34, -44, 21, '#2b2430', { hat: '#d8452f', arms: 'up' })
    tiny(p, -66, -41, 20, '#2b2430', { skirt: '#2b2430' })
    tiny(p, -52, -40, 13, '#ecb13a')
    tiny(p, -13.6, -5, 20, '#2b2430', { skirt: '#2b2430', pack: '#c98f3a' })
    tiny(p, -45, 11, 20, '#c8503a', { pack: '#d9a860' })
    // The trunk has seven steps. How she got the scooter up there is being discussed inside.
    p.at(-82, -40, () => hooded(p), 0, 0.128)
  })

  // In the yard stands the pole of the feast, and they dance round it hand in hand, against the sun.
  p.at(-44, 8, () => {
    p.line([[-232, 16], [-230, -196]], 5, q('#8a5636')).line([[-233.4, 14], [-231.4, -196]], 1.5, q('#ffdc9c'))
    for (let i = 0; i < 9; i++) p.fill(q(['#d8452f', '#fff6e0', '#2b2430'][i % 3]!), rect(-234 + i * 0.06, -20 - i * 19, 6.6, 6, 0), 0)
    p.line(curve([[-230, -194], [-226, -226], [-206, -246], [-184, -240], [-172, -218]], false, 6), 2.4, q('#8a5636'))
    p.fill(q('#e7c07a'), [[-248, -178], [-212, -178], [-218, -162], [-242, -162]], 0).line([[-248, -178], [-212, -178]], 2, q('#7d4c30')).line([[-242, -162], [-218, -162]], 1.6, q('#7d4c30'))
    for (const [i, [x, y]] of ([[-206, -246], [-190, -243], [-178, -232], [-172, -218], [-246, -162], [-236, -162], [-224, -162], [-214, -162]] as const).entries()) p.line([[x, y], [x, y + 15 + (i % 2) * 5]], 1.3, q('#7d4c30')).fill(q(['#d8452f', '#ecb13a', '#fff6e0', '#4f8f6a'][i % 4]!), [[x - 3, y + 15], [x + 3, y + 15], [x + 1.6, y + 27], [x - 1.6, y + 27]], 0)
    const ring = Array.from({ length: 13 }, (_, i): Pt => { const a = i * 0.4833; return [-231 + Math.cos(a) * 62, 20 + Math.sin(a) * 15] }).sort((a, b) => a[1] - b[1])
    for (const [i, [x, y]] of ring.entries()) tiny(p, x, y, 20 + (y - 20) * 0.1, i % 3 ? '#2b2430' : '#3a2a3c', { ...(i % 2 ? { skirt: '#2b2430' } : { hat: '#d8452f' }), arms: 'out' })
  })
  // Two houses with tin roofs and a jackfruit tree each: the rest of the village.
  for (const [x, y, s, tin] of [[236, 4, 1, '#5f8f9c'], [310, 20, 0.86, '#b5533c']] as const) p.at(x, y, () => {
    p.fill(KEY, many([-26, -8, 10, 26].map((a) => rect(a - 1, -14, 2.4, 15, 0))), 0).fill(q('#b9824e'), rect(-30, -36, 60, 23, 0), 0).fill(q('#7d4c30'), rect(10, -36, 20, 23, 0), 0).fill(q('#4a2b26'), many([rect(-22, -31, 9, 10, 0), rect(-6, -33, 10, 20, 0)]), 0)
    p.fill(q(tin), [[-37, -34], [-24, -56], [26, -56], [37, -34]], 0).fill(q(blend(tin, '#ffe9b8', 0.5)), [[-37, -34], [-24, -56], [-6, -56], [-14, -34]], 0).lines([-20, -8, 4, 16].map((a): Pt[] => [[a, -56], [a * 1.5, -34]]), 0.9, q(blend(tin, '#2b2430', 0.4)))
  }, 0, s)
  const shade: Bush[] = [[272, 2, 22], [284, 0, 17], [260, 3, 15], [346, 34, 19], [334, 32, 14]]
  p.fill(KEY, many(shade.map(([x, y, s]) => rect(x - s * 0.08, y - s * 1.5, s * 0.16, s * 1.5, 0))), 0)
  for (const [k, dx, tone] of [[1, 0, '#2c4f3c'], [0.72, -0.2, '#5d8245'], [0.4, -0.42, '#b9b45c']] as const) p.fill(q(tone), many(shade.map(([x, y, s]) => leafy(x + dx * s, y - s * 2 + dx * s * 0.8, s * k, s * k * 1.1, 9))), 0)
  const rows: Bush[] = []
  const slope = (x: number): number => { const k = Math.max(0, yard.findIndex(([a]) => a >= x)); return yard[k]![1] }
  for (let k = 0; k < 6; k++) for (let x = -360 + k * 4; x < 372; x += 10.4 + k * 1.2) { const y = Math.max(30 + k * 11.5, slope(x) + 7 + k * 9); if (y < 97 && (k > 1 || Math.abs(x + 275) > 96 && Math.abs(x + 50) > 40)) rows.push([x, y, 6 + k * 0.7]) }
  coffee(p, rows)
}

/** The Ê Đê build theirs long instead of high: whenever a daughter marries, it grows by one room. */
function longhouse(p: Print): void {
  const wood = '#9a6440'
  p.fill('#6d3428', curve([[-206, 4], [-90, -3], [120, -3], [214, 2], [190, 11], [-150, 12]], true, 4), 0)
  p.fill('#4a2b26', rect(-176, -36, 356, 34, 0), 0)
  for (let i = 0; i < 12; i++) p.shape(wood, rect(-178 + i * 32, -36, 6, 38, 1), 1.3)
  // Under the floor: firewood, jars, a mortar, and a hen that has a plan.
  for (let i = 0; i < 16; i++) p.shape(i % 3 ? '#c98f55' : '#a9713f', oval(-84 + (i % 8) * 8.4, -4 - Math.floor(i / 8) * 7, 3.9), 1)
  for (const x of [54, 72, 90]) p.shape('#7a4632', curve([[x - 6, 0], [x - 8, -12], [x - 4, -20], [x + 4, -20], [x + 8, -12], [x + 6, 0]], true, 4), 1.3)
  p.shape('#c98f55', rect(-184, -72, 368, 36, 1), 2).lines(Array.from({ length: 30 }, (_, i): Pt[] => [[-174 + i * 12, -70], [-174 + i * 12, -38]]), 0.9, '#8a5636')
  for (const x of [-120, -64, -8, 48, 104, 158]) p.shape('#4a2b26', rect(x - 9, -65, 18, 17, 1), 1.4).line([[x, -65], [x, -48]], 1.1, '#c98f55')
  p.shape('#d9a868', rect(-200, -40, 392, 5, 1), 1.6)
  const top = curve([[-192, -68], [-206, -92], [-224, -124], [-120, -118], [0, -116], [120, -118], [226, -124], [208, -92], [194, -68], [90, -65], [-90, -65]], true, 5)
  p.wash([[0, '#dda85c'], [0.6, '#b07a44'], [1, '#85552f']], top, [0, -124], [0, -66], 0.5)
  p.inside(top, () => { for (let k = 0; k < 5; k++) p.line(curve([[-214, -76 - k * 10], [0, -74 - k * 9.4], [216, -76 - k * 10]]), 1.3, '#7a4a2c'); for (let i = 0; i < 90; i++) { const [x, y] = [-216 + hash(i) * 432, -120 + hash(i + 200) * 52]; p.line([[x, y], [x + (x / 216) * 2, y + 6]], 0.9, i % 3 ? '#8a5730' : '#f3cc84') } })
  p.line(top, 2.2, C.black, true).line(curve([[-224, -124], [-120, -119], [0, -117], [120, -119], [226, -124]]), 4, '#6b4128')
  // The porch, and the broad ladder for guests, with a moon carved at its head.
  p.shape('#d9a868', [[-236, -44], [-184, -44], [-184, -36], [-240, -36]], 1.7).shape(wood, rect(-234, -38, 5, 40, 1), 1.4)
  p.shape('#a9713f', [[-228, -50], [-206, -50], [-214, 4], [-244, 4]], 1.9)
  for (let i = 0; i < 5; i++) p.shape('#e8bd80', [[-227 - i * 2.6, -34 + i * 8], [-207 - i * 1.4, -34 + i * 8], [-207.6 - i * 1.4, -30 + i * 8], [-228 - i * 2.6, -30 + i * 8]], 1)
  p.fill('#4a2b26', curve([[-222, -46], [-217, -41], [-211, -46], [-217, -43.6]], true, 5), 0)
  p.at(-196, -44, () => { p.shape('#25222c', [[-7, 0], [7, 0], [5, -18], [-5, -18]], 1.4).fill('#d8452f', rect(-6.4, -6, 12.8, 2.6, 0), 0).shape('#25222c', curve([[-6, -16], [-6, -29], [0, -32], [6, -29], [6, -16]], true, 3), 1.4).shape(C.skin, oval(0, -38, 5.4, 6), 1.3).fill('#d9d0c4', curve([[-6, -39], [-4, -45], [4, -45], [6, -39], [0, -42]], true, 3), 0).dot(-3, -37.5, 0.8).dot(1.4, -37.5, 0.8) })
  // Washing: a new blanket for everybody who comes home.
  p.line([[96, -30], [176, -30]], 1.1)
  for (const [i, x] of [104, 128, 152].entries()) p.shape(['#25222c', '#8f2f2a', '#2f4a66'][i]!, rect(x, -30, 18, 24, 1), 1.3).lines([[[x + 1, -24], [x + 17, -24]], [[x + 1, -13], [x + 17, -13]]], 2, ['#d8452f', '#f3d9a0', '#e8a08a'][i]!)
}

/** Pepper climbs whatever you give it. Here it was given posts, and now they are pillars. */
function pepper(p: Print): void {
  p.fill('#7d3a2c', curve([[-120, 4], [0, -3], [122, 4], [90, 9], [-96, 9]], true, 4), 0)
  for (const [n, [x, y, h]] of ([[-62, -5, 86], [20, -6, 90], [92, -5, 84], [-98, 2, 96], [-22, 3, 100], [60, 3, 96]] as const).entries()) {
    const body = leafy(x, y - h * 0.5, 13, h * 0.52, 22)
    p.fill(LEAFDARK, body, 0.3).inside(body, () => {
      p.fill(LEAF, leafy(x - 4, y - h * 0.52, 9, h * 0.5, 20), 0).fill(LEAFLIT, many(Array.from({ length: 13 }, (_, i) => oval(x - 6 + hash(i + n) * 7, y - h * (0.08 + i * 0.07), 3.4, 2.4))), 0)
      for (let i = 0; i < 9; i++) { const [a, b] = [x - 7 + hash(i * 3 + n) * 15, y - h * (0.12 + i * 0.09)]; p.line([[a, b], [a + 0.6, b + 7]], 1.8, i % 3 ? '#b9b45c' : '#c8402a') }
    }).line(body, 1.7, C.black, true).line([[x, y - h * 1.02], [x, y - h * 1.1]], 3, '#8a5636')
  }
}

// Who lives here ----------------------------------------------------------------------------------

/** A limb with its black edge. */
const limb = (p: Print, line: Path, w: number, colour: string): void => { p.line(line, w + 3.6, C.black).line(line, w, colour) }
const [NIGHT, WEFT, CREAM, SUN] = ['#2b2732', '#d1432f', '#fbf0d8', '#efb23a']
type Mouth = 'smile' | 'flat' | 'oh' | 'laugh' | 'blow'

/** Two dots, a line and red cheeks. `look` from -1 to 1 is where it looks. */
function face(p: Print, x: number, y: number, look: number, mouth: Mouth = 'smile', old = false): void {
  const m = x + look * 5.2
  p.shape('#e8b080', oval(x, y, 12.6, 13.6), 2.1)
  p.fill('#e2805f', oval(m - 6.8, y + 4.4, 3.2, 2.5), 0).fill('#e2805f', oval(m + 6.8, y + 4.4, 3.2, 2.5), 0)
  if (old) p.lines([curve([[m - 6.6, y], [m - 4.4, y - 1.8], [m - 2.2, y]], false, 3), curve([[m + 2.2, y], [m + 4.4, y - 1.8], [m + 6.6, y]], false, 3)], 1.4)
  else p.dot(m - 4.4, y - 0.6, 1.6).dot(m + 4.4, y - 0.6, 1.6)
  if (mouth === 'smile') p.line(curve([[m - 4, y + 6.2], [m, y + 8.4], [m + 4, y + 6.2]], false, 4), 1.5)
  else if (mouth === 'flat') p.line([[m - 3.2, y + 7.2], [m + 3.4, y + 7]], 1.5)
  else if (mouth === 'laugh') p.shape('#7c2a20', curve([[m - 4.4, y + 5], [m, y + 6], [m + 4.4, y + 5], [m, y + 10.4]], true, 4), 1.2)
  else p.fill(C.black, oval(m, y + 7.4, mouth === 'blow' ? 1.5 : 2.3, mouth === 'blow' ? 1.5 : 2.8), 0)
}
const SKIN = '#e8b080'

type Hat = 'band' | 'none' | 'leaf' | 'cap' | 'scarf'
/** Hair, and what is on it. */
function crown(p: Print, x: number, y: number, look: number, hat: Hat, old: boolean, colour = WEFT): void {
  p.fill(old ? '#d6cfc4' : '#1d1614', curve([[x - 13, y - 2], [x - 12, y - 13], [x, y - 16], [x + 12, y - 13], [x + 13, y - 2], [x + 6 + look * 3, y - 9], [x + look * 5, y - 10], [x - 6 + look * 3, y - 9]], true, 4), 0)
  if (hat === 'band') p.shape(NIGHT, curve([[x - 13.6, y - 5], [x, y - 11.4], [x + 13.6, y - 5], [x + 13, y - 10], [x, y - 16.4], [x - 13, y - 10]], true, 4), 1.5).line(curve([[x - 12.8, y - 7.6], [x, y - 13.8], [x + 12.8, y - 7.6]]), 2.2, colour)
  if (hat === 'leaf') p.shape('#efd79c', curve([[x - 27, y - 6], [x, y - 28], [x + 27, y - 6], [x, y - 3]], true, 3), 2.1).lines([curve([[x - 18, y - 9], [x, y - 13], [x + 18, y - 9]]), curve([[x - 10, y - 17], [x, y - 20], [x + 10, y - 17]])], 1.1)
  if (hat === 'cap') p.shape(colour, curve([[x - 14, y - 6], [x - 12, y - 17], [x, y - 20], [x + 12, y - 17], [x + 14, y - 6], [x + 14 + look * 10, y - 4], [x, y - 7]], true, 4), 2)
  if (hat === 'scarf') p.shape(colour, curve([[x - 14, y + 4], [x - 17, y - 9], [x - 9, y - 18], [x + 9, y - 18], [x + 17, y - 9], [x + 14, y + 4], [x + 11, y - 6], [x, y - 11], [x - 11, y - 6]], true, 4), 2)
}

/** Bands of the loom, across whatever `at` describes. */
const bands = (p: Print, at: (u: number, v: number) => Pt, rows: readonly (readonly [v: number, tall: number, colour: string])[]): void => {
  for (const [v, tall, colour] of rows) p.fill(colour, [at(0, v), at(0.5, v), at(1, v), at(1, v + tall), at(0.5, v + tall), at(0, v + tall)], 0)
}

type Dress = 'woman' | 'man' | 'town'
interface Folk { dress: Dress; look?: number; mouth?: Mouth; old?: boolean; hat?: Hat; coat?: string; legs?: string; dye?: string; left: Path; right: Path; step?: number; behind?: () => void; front?: () => void }

/**
 * Somebody on their feet, 165 high. The cloth of the Ba Na, the Gia Rai and their neighbours is black, with red and white from the loom: a skirt to
 * the calf for women, for men a shirt without a collar and a long cloth round the hips, whose woven end hangs down in front.
 */
function folk(p: Print, b: Folk): void {
  const { dress, look = 0, step = 0 } = b
  const coat = b.coat ?? (dress === 'town' ? '#3f7a8c' : NIGHT)
  b.behind?.()
  const foot = (s: number): Pt => [s * 9 + step * s * 6, -4 - (s > 0 ? Math.abs(step) * 3 : 0)]
  if (dress === 'man') {
    for (const s of [-1, 1]) { const [x, y] = foot(s); const k = step * s * 3; p.shape(SKIN, curve([[s * 8 - 7, -78], [s * 8.6 + k - 6.4, -46], [x - 6.4, -28], [x - 4, y - 3], [x - 3, y + 3.4], [x + 11, y + 3.4], [x + 9, y - 1], [x + 3.6, y - 4], [x + 5.4, -28], [s * 8.6 + k + 5.6, -46], [s * 8 + 7, -78]], true, 3), 2).line(curve([[s * 8.6 + k - 3, -42], [s * 8.6 + k + 0.4, -40.6], [s * 8.6 + k + 3.4, -42]], false, 3), 1.2) }
    p.shape(NIGHT, curve([[-16, -86], [16, -86], [15, -70], [0, -64], [-15, -70]], true, 3), 2)
  } else {
    for (const s of [-1, 1]) { const [x, y] = foot(s); p.shape(dress === 'town' ? C.dark : SKIN, oval(x, y, 8, 4), 1.7) }
    if (dress === 'woman') {
      const at = (u: number, v: number): Pt => [(-15 - v * 3 - step * 3) + u * (30 + v * 6 + step * 6), -86 + v * 72 + Math.sin(u * 3.14) * 2 * v]
      p.fill(SKIN, rect(-10 - step * 6, -18, 7, 14, 1), 0).fill(SKIN, rect(4 + step * 6, -20, 7, 14, 1), 0)
      const skirt = [at(0, 0), at(1, 0), at(1, 0.5), at(1, 1), at(0.5, 1), at(0, 1), at(0, 0.5)]
      p.fill(NIGHT, skirt).inside(skirt, () => bands(p, at, [[0.3, 0.05, WEFT], [0.52, 0.12, WEFT], [0.565, 0.03, SUN], [0.68, 0.025, CREAM], [0.76, 0.13, WEFT], [0.8, 0.045, CREAM], [0.94, 0.03, CREAM]])).line(skirt, 2.2, C.black, true)
    } else p.shape(b.legs ?? '#4a5670', [[-15, -82], [15, -82], [17 + step * 5, -8 - Math.abs(step) * 3], [2 + step * 5, -8 - Math.abs(step) * 3], [0, -58], [-2 - step * 5, -8], [-17 - step * 5, -8]], 2.2)
  }
  const body = curve([[-16, -76], [-18, -104], [-15, -122], [-5, -128], [5, -128], [15, -122], [18, -104], [16, -76], [0, -74]], true, 4)
  p.fill(coat, body)
  p.inside(body, () => {
    const at = (u: number, v: number): Pt => [-20 + u * 40, -128 + v * 54]
    if (dress === 'woman') bands(p, at, [[0.36, 0.13, WEFT], [0.405, 0.035, CREAM], [0.86, 0.07, SUN]])
    if (dress === 'man') { bands(p, at, [[0.5, 0.05, WEFT], [0.62, 0.05, WEFT], [0.74, 0.05, WEFT], [0.88, 0.06, CREAM]]); p.fill(CREAM, [[-7, -130], [0, -114], [7, -130], [10, -130], [0, -108], [-10, -130]], 0) }
    if (dress === 'town') p.line([[0, -126], [0, -74]], 1.4)
  }).line(body, 2.4, C.black, true)
  if (dress === 'man') p.shape(NIGHT, [[-7, -80], [7, -80], [8, -34], [-8, -34]], 1.8).fill(WEFT, rect(-6.6, -62, 13.4, 4, 0), 0).fill(CREAM, rect(-6.8, -54, 13.8, 2.4, 0), 0).fill(WEFT, rect(-7, -47, 14.2, 7, 0), 0).lines([-6, -2, 2, 6].map((x): Pt[] => [[x, -34], [x, -27]]), 1.7, WEFT)
  p.shape(SKIN, rect(-5, -133, 10, 9, 3), 1.6)
  if (dress === 'woman') p.lines([oval(0, -124, 9, 6, 0.2, 2.94), oval(0, -123, 11, 10, 0.3, 2.84)], 2, SUN)
  const [x, y] = [look * 2, -143]
  if (dress === 'woman') p.fill(b.old ? '#d6cfc4' : '#1d1614', oval(x - look * 5, y - 1, 14.6, 15), 0)
  face(p, x, y, look, b.mouth, b.old)
  crown(p, x, y, look, b.hat ?? (dress === 'town' ? 'none' : 'band'), !!b.old, b.dye)
  b.front?.()
  for (const arm of [b.left, b.right]) {
    const way = curve(arm, false, 4)
    limb(p, way, 7.4, dress === 'woman' || dress === 'town' ? coat : SKIN)
    const cut = way.slice(0, Math.max(2, Math.ceil(way.length * 0.42)))
    if (dress === 'man') limb(p, cut, 9, coat)
    if (dress === 'woman') { const i = Math.round(way.length * 0.36); p.line([way[i]!, way[i + 1]!], 7.4, WEFT); const j = way.length - 3; p.line([way[j]!, way[j + 1]!], 7.4, WEFT) }
    const [hx, hy] = arm.at(-1)!
    p.shape(SKIN, oval(hx, hy, 4.4), 1.6)
  }
}

interface Sitter { coat: string; look: number; mouth?: Mouth; old?: boolean; hat?: Hat; dye?: string; legs?: string; woven?: boolean; hands: readonly Path[]; front?: () => void }
/** Somebody who has sat down, 95 high, knees to the left and right. */
function sitting(p: Print, { coat, look, mouth, old = false, hat = 'none', dye, legs = NIGHT, woven, hands, front }: Sitter): void {
  p.shape(legs, curve([[-24, -2], [-28, -24], [-14, -38], [14, -38], [28, -24], [24, -2], [8, -4], [0, -14], [-8, -4]], true, 4), 2.2)
  const body = curve([[-16, -26], [-18, -52], [-8, -64], [8, -64], [18, -52], [16, -26], [0, -22]], true, 4)
  p.fill(coat, body).inside(body, () => { if (woven) p.fill(WEFT, rect(-20, -46, 40, 6, 0), 0).fill(CREAM, rect(-20, -44, 40, 1.8, 0), 0).fill(WEFT, rect(-20, -35, 40, 3, 0), 0) }).line(body, 2.3, C.black, true)
  const [x, y] = [look * 2, -78]
  if (hat !== 'cap') p.fill(old ? '#d6cfc4' : '#1d1614', oval(x - look * 3, y - 1, 13.6, 14), 0)
  face(p, x, y, look, mouth, old)
  crown(p, x, y, look, hat, old, dye)
  front?.()
  for (const h of hands) { limb(p, curve(h, false, 4), 6.6, coat); p.shape(SKIN, oval(h.at(-1)![0], h.at(-1)![1], 4), 1.5) }
}

// At the road ---------------------------------------------------------------------------------------

/** Mai anh đào, the cherry that takes the name of two other flowers. It has been told that the New Year starts in January, and comes when it likes. */
function cherry(p: Print, h: number, seed: number, lean = 0): void {
  const r = rng(seed * 17 + 3)
  const tips: [number, number, number][] = []
  const wood: [Pt[], number][] = []
  const grow = (x: number, y: number, a: number, long: number, w: number, deep: number): void => {
    const bend = (r() - 0.5) * 0.6
    const mid: Pt = [x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5]
    const end: Pt = [mid[0] + Math.cos(a + bend) * long * 0.5, mid[1] + Math.sin(a + bend) * long * 0.5]
    wood.push([curve([[x, y], mid, end], false, 4), w])
    if (deep < 3) for (const [i, turn] of (deep ? [-0.5, 0.46] : [-0.66, 0.02, 0.7]).entries()) grow(end[0], end[1], a + bend * 0.4 + turn + (r() - 0.5) * 0.24, long * (0.68 + r() * 0.14), w * (i === 1 ? 0.7 : 0.6), deep + 1)
    if (deep > 0) for (let i = 0; i < 3; i++) { const t = 0.35 + r() * 0.75; tips.push([x + (end[0] - x) * t + (r() - 0.5) * h * 0.07, y + (end[1] - y) * t + (r() - 0.5) * h * 0.05, h * (0.03 + r() * 0.028) * (deep > 1 ? 1.15 : 0.8)]) }
  }
  grow(0, 2, -Math.PI / 2 + lean, h * 0.4, h * 0.056, 0)
  for (const [path, w] of wood) p.line(path, w + 3.6, C.black)
  for (const [path, w] of wood) p.line(path, w, '#7a4c3c')
  for (const [path, w] of wood) if (w > 5) p.line(path.map(([x, y]): Pt => [x - w * 0.26, y]), w * 0.24, '#d9a06c')
  const clump = (k: number, dx: number, dy: number): Pt[] => many(tips.flatMap(([x, y, s], i) => Array.from({ length: 4 }, (_, j): Pt[] => { const a = j * 1.57 + i; return oval(x + Math.cos(a) * s * 0.62 + dx * s, y + Math.sin(a) * s * 0.5 + dy * s, s * k * (0.62 + hash(i * 4 + j) * 0.2)) })))
  p.fill(blend(C.black, CHERRY[0], 0.35), clump(1.12, 0.05, 0.07), 0).fill(CHERRY[0], clump(1, 0.05, 0.08), 0).fill(CHERRY[1], clump(0.92, -0.08, -0.1), 0).fill(CHERRY[2], clump(0.62, -0.3, -0.34), 0)
  for (const [i, [x, y, s]] of tips.entries()) if (hash(i + seed) < 0.6) {
    const [a, b] = [x + (hash(i * 3) - 0.6) * s * 1.5, y + (hash(i * 7) - 0.65) * s * 1.2]
    p.fill(CHERRY[3], many([0, 1, 2, 3, 4].map((k) => oval(a + Math.cos(k * 1.257 + i) * 2.7, b + Math.sin(k * 1.257 + i) * 2.7, 2.1))), 0).dot(a, b, 1.3, CHERRY[0])
  }
}

/** The last of the harvest lies in the sun. The dog has found the warmest spot in the province, and she rakes round it. */
const drying = (after: boolean) => (p: Print): void => {
  p.shape('#3f7690', [[-166, 2], [-138, -38], [138, -38], [166, 2]], 2.3)
  const heap = curve([[-150, -2], [-126, -34], [0, -36], [126, -34], [150, -2], [0, 0]], true, 4)
  p.wash([[0, '#b98050'], [1, '#8a4c34']], heap, [0, -36], [0, 0], 0.6)
  p.inside(heap, () => {
    for (let k = 0; k < 5; k++) p.line(Array.from({ length: 41 }, (_, i): Pt => { const x = -150 + i * 7.5; return [x, -31 + k * 7 + Math.sin(i * 0.9) * 0.8 - (Math.abs(x + 26) < 50 ? (k < 2 ? 3 : -1) * Math.cos(((x + 26) / 50) * 1.57) : 0)] }), 1.5, '#5d3026')
    for (let i = 0; i < 90; i++) p.dot(-144 + hash(i) * 288, -33 + hash(i + 99) * 31, 1.4, i % 4 ? '#e0b070' : '#5d3026')
  }).line(heap, 1.5, C.black, true)
  // Deeply asleep. One ear isn't.
  p.fill('#5d3026', oval(-26, -10, 38, 6), 0)
  p.shape('#d99a54', curve([[-60, -14], [-56, -30], [-36, -38], [-12, -36], [4, -24], [6, -12], [-10, -7], [-44, -7]], true, 5), 2.3)
  p.fill('#fbe6c0', curve([[-46, -9], [-30, -16], [-8, -15], [2, -10], [-14, -7.6]], true, 4), 0)
  p.shape('#d99a54', curve([[-24, -10], [-20, -22], [-4, -25], [8, -18], [18, -14], [16, -8], [-4, -6]], true, 4), 2).fill('#fbe6c0', curve([[4, -16], [18, -13], [15, -8], [2, -8]], true, 3), 0).dot(17, -13, 2.2).line(curve([[0, -17], [3, -15.4], [6, -17]], false, 4), 1.5)
  p.shape('#8a5636', after ? [[-14, -22], [-13, -35], [-4, -24]] : curve([[-15, -23], [-20, -13], [-12, -11], [-7, -22]], true, 3), 1.8)
  p.line(curve([[-58, -14], [-68, -8], [-56, -5], [-34, -6]], false, 5), 7.6).line(curve([[-58, -14], [-68, -8], [-56, -5], [-34, -6]], false, 5), 4.4, '#d99a54')
  p.at(112, -8, () => folk(p, { dress: 'town', coat: '#8f6fa8', legs: '#3c4356', hat: 'leaf', look: after ? -1 : -0.6, mouth: after ? 'oh' : 'smile', step: 0.7, left: [[-14, -117], [-28, -100], [-34, -84]], right: [[14, -117], [18, -98], [-6, -92]],
    front: () => { p.line([[14, -100], [-76, -26]], 5).line([[14, -100], [-76, -26]], 2.6, '#d9a868').shape('#a9713f', [[-90, -32], [-64, -16], [-68, -9], [-94, -25]], 1.9) } }))
  p.shape('#8a5636', rect(-141, -70, 6, 60, 1), 1.8).shape(CREAM, rect(-194, -120, 112, 54, 2), 2.3).text('XIN ĐI KHẼ', -138, -104, 19.5, '#a5341f').text('CHÓ ĐANG NGỦ', -138, -82, 15.4, C.black)
}

/** A gong of bronze, black with age, bright where it is struck. Those with a boss are cồng, those without are chiêng. */
function gong(p: Print, x: number, y: number, r: number, boss: boolean, hit: boolean): void {
  p.shape('#7a5226', oval(x + 2.4, y + 0.6, r, r), 2.2).shape('#c08a3c', oval(x, y, r * 0.94), 1.8).line(oval(x, y, r * 0.7), 1.3, '#7a5226', true).line(oval(x, y, r * 0.8, r * 0.8, 3.3, 4.7), 2, '#ffe19a')
  if (boss) p.shape('#efc468', oval(x, y, r * 0.27), 1.6)
  if (hit) p.lines([0, 1, 2].map((k): Pt[] => oval(x, y, r + 7 + k * 5, r + 7 + k * 5, -0.95 + k * 0.08, 0.1 - k * 0.08)), 1.7, '#fff3cc')
}

/** The gongs go to the communal house. Every man plays one note, and together it is a tune. The youngest plays the lid of the rice pot. */
const gongs = (pose: 0 | 1 | 2) => (p: Print): void => {
  for (const [i, [x, r, tall, dye]] of ([[122, 22, 0.97, SUN], [40, 18.6, 1.04, WEFT], [-36, 16, 0.99, '#5f9a86']] as const).entries()) {
    const hit = pose !== 2 && (i + pose) % 2 === 0
    p.at(x, 0, () => folk(p, {
      dress: 'man', old: i === 0, dye, hat: i === 2 ? 'none' : 'band', look: pose === 2 && i !== 0 ? -0.9 : 0.75, mouth: pose === 2 ? 'laugh' : 'smile', step: (i + (pose === 1 ? 1 : 0)) % 2 ? 0.9 : 0.35,
      left: [[-13, -117], [-10, -100], [6, -93]], right: hit ? [[14, -117], [32, -108], [38, -92]] : [[14, -117], [38, -116], [50, -128]],
      front: () => {
        p.line([[-10, -127], [20, -88 - r * 0.8]], 4.6).line([[-10, -127], [20, -88 - r * 0.8]], 2.2, WEFT)
        gong(p, 20, -84, r, i !== 1, hit)
        p.line(hit ? [[38, -92], [24, -85]] : [[50, -128], [42, -112]], 5).line(hit ? [[38, -92], [24, -85]] : [[50, -128], [42, -112]], 2.4, '#e8bd80').shape(CREAM, oval(hit ? 24 : 41, hit ? -85 : -110, 4.6), 1.6)
      },
    }), 0, tall)
  }
  const hit = pose === 0
  p.at(-116, 0, () => folk(p, {
    dress: 'town', coat: SUN, legs: '#3f5f7a', hat: 'cap', dye: '#3f8a6c', look: pose === 2 ? -1 : 0.7, mouth: 'laugh', step: pose === 1 ? 0.9 : 0.3,
    left: [[-14, -117], [-4, -98], [14, -96]], right: hit ? [[14, -117], [36, -106], [38, -92]] : [[14, -117], [40, -122], [48, -138]],
    front: () => {
      p.shape('#aab4b8', oval(24, -88, 19), 2.1).line(oval(24, -88, 13.6), 1.3, '#6f7c84', true).line(oval(24, -88, 16, 16, 3.4, 4.6), 2.2, '#ffffff').shape(C.dark, oval(24, -88, 4), 1.4)
      p.line(hit ? [[38, -92], [27, -90]] : [[48, -138], [42, -118]], 5.4).line(hit ? [[38, -92], [27, -90]] : [[48, -138], [42, -118]], 2.8, '#c98f55')
      if (hit) p.lines([0, 1].map((k): Pt[] => oval(24, -88, 26 + k * 6, 26 + k * 6, -1, 0)), 1.7, '#ffffff')
    },
  }), 0, 0.64)
}

/** Rượu cần: one jar, long straws, and the eldest begins. Whoever empties their measure may stop. Nobody has ever been seen to stop. */
const jar = (after: boolean) => (p: Print): void => {
  p.shape('#c98f55', curve([[-116, 2], [-84, -11], [84, -11], [116, 2], [0, 8]], true, 3), 1.9).lines([[[-84, -4], [80, -4]], [[-60, 2], [66, 2]]], 1.1, '#8a5636')
  // She pours water from a horn, and the horn is the measure.
  p.at(18, -9, () => folk(p, { dress: 'woman', look: after ? -0.9 : -0.3, mouth: after ? 'oh' : 'smile', left: [[-14, -117], [-26, -104], [-20, -92]], right: [[14, -117], [22, -104], [4, -90]], front: () => { p.shape('#6b5140', curve([[-34, -78], [-24, -86], [-2, -92], [12, -104], [8, -92], [-10, -82], [-30, -74]], true, 4), 1.8).line([[-33, -78], [-28, -72]], 2.6, CREAM) } }))
  p.shape('#7d452f', curve([[-13, 0], [-26, -18], [-28, -38], [-15, -54], [-17, -62], [17, -62], [15, -54], [28, -38], [26, -18], [13, 0]], true, 4), 2.4).fill('#b8704a', curve([[-19, -14], [-23, -34], [-13, -48], [-13, -16]], true, 4), 0)
  p.lines([curve([[-27, -34], [0, -29], [27, -34]]), curve([[-25, -20], [0, -15], [25, -20]])], 1.8, '#e0a868').shape('#5f8f5b', leafy(0, -63, 17, 6, 9), 1.6)
  const straw = (path: Path): void => { p.line(curve(path), 4.2).line(curve(path), 2, '#efcf8c') }
  p.at(-78, -2, () => sitting(p, { coat: NIGHT, woven: true, old: true, hat: 'band', look: after ? -0.9 : 0.8, mouth: after ? 'oh' : 'blow', hands: [[[-13, -56], [-20, -40], [-10, -32]], [[13, -56], [26, -50], [36, -60]]] }))
  p.at(80, -2, () => sitting(p, { coat: '#4f86a0', look: after ? -0.6 : -0.8, mouth: after ? 'laugh' : 'blow', legs: '#3c4356', hands: [[[-13, -56], [-26, -50], [-34, -60]], [[13, -56], [22, -42], [12, -32]]] }))
  straw(after ? [[-6, -62], [-14, -92], [-34, -84], [-44, -64]] : [[-6, -62], [-18, -88], [-44, -86], [-66, -72]])
  straw([[7, -62], [20, -92], [46, -88], [66, -74]])
  straw([[1, -62], [6, -90], [22, -104], [40, -106]])
}

/** The tractor takes the children to fetch flowers, or the flowers to fetch children. By now nobody can tell. */
const [TIN, RIM] = ['#3d7f96', '#ec9a3c']
function flowers(p: Print): void {
  // Flowers at the back, as many as there was room for, and then some.
  p.at(-22, -84, () => cherry(p, 150, 4, -0.1))
  for (const [x, y, s] of [[10, -112, 19], [38, -118, 21], [66, -110, 18], [-42, -106, 17]] as const) {
    p.fill('#33573c', oval(x, y + 6, s * 1.05, s * 0.9), 0)
    p.fill(C.black, leafy(x, y - 2, s + 2.4, s * 0.8 + 2.4, 11), 0).fill(C.ochre, leafy(x, y - 2, s, s * 0.8, 11), 0).fill('#ffd75a', many(Array.from({ length: 11 }, (_, i) => oval(x + Math.cos(i * 2.4) * s * 0.24 * Math.sqrt(i), y - 4 + Math.sin(i * 2.4) * s * 0.18 * Math.sqrt(i), 4.2, 3.5))), 0)
  }
}
const kids = (pose: 0 | 1 | 2) => (p: Print): void => {
  // A kumquat tree with a child behind it, which is not hiding.
  const look = pose === 2 ? -0.95 : 0
  const kid = (x: number, y: number, s: number, coat: string, l: number, mouth: Mouth, hat: Hat, dye: string, arm?: Path): Print => p.at(x + 30, y + 92, () => {
    p.shape(coat, curve([[-17, 6], [-17, -18], [-8, -28], [8, -28], [17, -18], [17, 6]], true, 4), 2.2)
    if (hat !== 'cap') p.fill('#1d1614', oval(-l * 3, -42, 13.8, 14.4), 0)
    face(p, l * 2, -41, l, mouth)
    crown(p, l * 2, -41, l, hat, false, dye)
    if (arm) { limb(p, curve(arm, false, 4), 6.6, coat); p.shape(SKIN, oval(arm.at(-1)![0], arm.at(-1)![1], 4.2), 1.5) }
  }, 0, s)
  kid(-76, -92, 0.92, '#e8759a', look || 0.5, 'laugh', 'none', '', pose === 1 ? [[-13, -18], [-30, -30], [-32, -52]] : [[-13, -18], [-30, -26], [-40, -44]])
  p.fill('#33573c', leafy(-16, -28, 17, 27, 12), 0).line(leafy(-16, -28, 17, 27, 12), 1.9, C.black, true).fill('#f09a2c', many(Array.from({ length: 13 }, (_, i) => oval(-16 + Math.sin(i * 2.4) * 12, -49 + i * 3.4, 3.2))), 0)
  kid(-16, -92, 0.98, '#5f9a58', look || -0.5, pose === 2 ? 'oh' : 'smile', 'cap', '#c8402a')
  kid(16, -92, 0.8, SUN, look || 0.7, 'laugh', 'none', '', pose === 1 ? [[13, -18], [28, -34], [24, -56]] : [[13, -18], [30, -28], [38, -46]])
}
/** Whoever drives looks at the road, goat or no goat. */
function tractor(p: Print): void {
  const wheel = (x: number, r: number, lugs: number): void => {
    if (lugs) p.fill(C.black, many(Array.from({ length: lugs }, (_, i): Pt[] => { const a = (i / lugs) * 6.283; const [c, s] = [Math.cos(a), Math.sin(a)]; return [[x + c * r - s * 4, -r + s * r + c * 4], [x + c * (r + 4) - s * 3, -r + s * (r + 4) + c * 3], [x + c * (r + 4) + s * 3, -r + s * (r + 4) - c * 3], [x + c * r + s * 4, -r + s * r - c * 4]] })), 0)
    p.shape(C.dark, oval(x, -r, r), 2.3).shape(RIM, oval(x, -r, r * 0.56), 1.8).dot(x, -r, r * 0.16)
    for (let i = 0; i < 5; i++) p.dot(x + Math.cos(i * 1.257) * r * 0.36, -r + Math.sin(i * 1.257) * r * 0.36, r * 0.05)
  }
  // The trailer, with what it is for.
  for (const x of [-172, -52]) wheel(x, 25, 0)
  p.shape('#c98f55', rect(-228, -96, 268, 46, 2), 2.3).lines([[[-228, -80], [40, -80]], [[-228, -65], [40, -65]]], 1.3, '#8a5636').shape('#8a5636', rect(-232, -52, 276, 8, 1), 2)
  p.shape(CREAM, rect(-190, -90, 194, 33, 2), 1.9).text('CHỞ TẾT VỀ LÀNG', -93, -73, 22, '#a5341f')
  p.line([[40, -44], [78, -42]], 7).line([[40, -44], [78, -42]], 3.6, C.grey)
  // And the tractor itself: more noise than speed.
  p.shape(TIN, curve([[116, -92], [206, -88], [212, -82], [212, -46], [116, -44]], true, 3), 2.3).fill('#7fb8c4', rect(120, -88, 84, 7, 2), 0).lines([0, 1, 2, 3, 4].map((i): Pt[] => [[150 + i * 9, -74], [150 + i * 9, -56]]), 2)
  p.shape('#fff0b8', oval(214, -72, 5.4, 7.4), 1.8).shape(C.dark, rect(160, -132, 7, 42, 2), 1.8).line(curve([[163, -132], [164, -139], [172, -141]]), 5)
  p.shape(C.dark, rect(70, -68, 30, 8, 3), 1.9).shape(TIN, curve([[40, -68], [54, -92], [92, -96], [116, -78], [116, -66], [92, -84], [62, -80]], true, 4), 2.2)
  p.line([[132, -88], [120, -112]], 4.6).line(oval(118, -113, 5, 12), 3.4, C.black, true)
  p.at(84, 0, () => {
    p.shape('#4a5670', curve([[-12, -68], [10, -76], [34, -66], [34, -48], [24, -48], [20, -58], [-8, -56]], true, 4), 2.1)
    p.shape('#fbf0d8', curve([[-15, -62], [-16, -98], [-8, -112], [8, -112], [15, -98], [13, -62]], true, 4), 2.3).lines([[[-6, -110], [-6, -64]], [[5, -110], [5, -64]]], 1, '#9db7c4')
    face(p, 2, -127, 0.8, 'smile')
    crown(p, 2, -127, 0.8, 'leaf', false)
    limb(p, curve([[10, -104], [22, -96], [32, -108]]), 7, '#fbf0d8')
    p.shape(SKIN, oval(33, -109, 4.4), 1.6)
  })
  wheel(88, 41, 15)
  wheel(190, 23, 0)
}
const puffs = (x: number, y: number) => ({ g, time }: Live): void => {
  g.fillStyle = '#6a5a58'
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.75 + i / 6) % 1
    g.globalAlpha = 0.5 * (1 - t)
    g.beginPath()
    g.arc(x + t * 34 + Math.sin(i * 3) * 3, y - t * 44, 3 + t * 11, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** The basket that goes everywhere on two straps, narrow below, wide above, with a pattern that says whose it is. */
function basket(p: Print, x: number, y: number, s: number, done = 1): void {
  p.at(x, y, () => {
    const body = curve([[-22, 0], [-24, -20], [-31, -66 * done], [31, -66 * done], [24, -20], [22, 0], [0, 3]], true, 3)
    p.fill('#d9a45c', body).inside(body, () => {
      for (let k = 0; k < 9; k++) p.line([[-34, -5 - k * 7.4], [34, -5 - k * 7.4]], 1.2, '#8a5636')
      for (let i = 0; i < 9; i++) p.line([[-20 + i * 5, 0], [-28 + i * 7, -68]], 1, '#a9713f')
      p.fill('#7a2f26', many(Array.from({ length: 7 }, (_, i): Pt[] => { const a = -27 + i * 9; return [[a - 4, -44], [a, -50], [a + 4, -44], [a, -38]] })), 0)
    }).line(body, 2.2, C.black, true).shape('#a9713f', oval(0, 0, 21, 4, 0, 3.14), 1.6)
    if (done === 1) p.shape('#6b3a2a', oval(0, -66, 31, 5.4), 2)
  }, 0, s)
}

/** It takes seven days to weave a gùi. This one has just been tested by somebody who knows about baskets. */
const weaver = (after: boolean, high = false) => (p: Print): void => {
  p.shape('#c98f55', curve([[-88, 3], [-60, -7], [60, -7], [104, 3], [10, 8]], true, 3), 1.8).lines([[[-62, -1], [70, -1]]], 1.1, '#8a5636')
  basket(p, -86, -2, 0.7)
  // In the finished one sits the grandchild.
  p.at(76, -34, () => {
    p.shape('#e8759a', curve([[-16, 0], [-16, -20], [-7, -29], [7, -29], [16, -20], [16, 0]], true, 4), 2)
    p.fill('#1d1614', oval(0, -44, 14, 14.4), 0)
    face(p, after ? -2 : -1, -43, after ? -1 : -0.5, after ? 'oh' : 'laugh')
    crown(p, after ? -2 : -1, -43, after ? -1 : -0.5, 'none', false)
    p.line([[-1, -58], [-2, -68]], 3.6, '#1d1614').dot(-1, -60, 3, WEFT)
  }, 0, 0.94)
  basket(p, 76, 0, 1)
  for (const x of [58, 92]) p.shape(SKIN, oval(x, -68, 5, 4), 1.6)
  p.at(-30, -3, () => sitting(p, {
    coat: NIGHT, woven: true, old: true, hat: 'band', look: after ? -0.9 : 0.6, mouth: after ? 'oh' : 'smile', hands: [[[-13, -56], [-18, -38], [18, -30]], high ? [[13, -56], [40, -58], [54, -78]] : [[13, -56], [34, -50], [44, -46]]],
    front: () => {
      p.shape('#d9a45c', curve([[14, 0], [10, -30], [50, -30], [46, 0], [30, 3]], true, 3), 2).lines([[[13, -8], [47, -8]], [[12, -15], [48, -15]], [[11, -22], [49, -22]]], 1.2, '#8a5636')
      p.lines(Array.from({ length: 8 }, (_, i): Pt[] => curve([[12 + i * 5.2, -29], [9 + i * 6.2, -46], [2 + i * 8 + (i - 3.5) * 1.4, -58 - (i % 2) * 7]])), 3.4).lines(Array.from({ length: 8 }, (_, i): Pt[] => curve([[12 + i * 5.2, -29], [9 + i * 6.2, -46], [2 + i * 8 + (i - 3.5) * 1.4, -58 - (i % 2) * 7]])), 1.6, '#efcf8c')
      if (high) p.line(curve([[18, -30], [44, -40], [66, -62], [56, -82]]), 3.2).line(curve([[18, -30], [44, -40], [66, -62], [56, -82]]), 1.5, '#fff0c0')
    },
  }))
}

/** Honey from the coffee flowers: a whole hillside of white in a bottle that once held something else. */
const honey = (after: boolean) => (p: Print): void => {
  for (const x of [-92, 60]) p.line([[x, 0], [x + 1, -176]], 7.4).line([[x, 0], [x + 1, -176]], 4, '#a9713f')
  p.at(-14, -14, () => folk(p, { dress: 'town', coat: '#d9739a', look: after ? -0.95 : -0.2, mouth: after ? 'oh' : 'smile', hat: 'scarf', dye: '#5f8f9c', left: after ? [[-14, -117], [-30, -122], [-34, -144]] : [[-14, -117], [-24, -100], [-18, -86]], right: [[14, -117], [24, -100], [20, -86]] }))
  p.shape('#c98f55', rect(-98, -80, 166, 10, 1), 2.2).shape('#e8d2a0', [[-94, -70], [64, -70], [60, -14], [-90, -14]], 2).lines([-60, -26, 8, 38].map((x): Pt[] => [[x, -70], [x * 0.97, -14]]), 1.2, '#b98a52')
  p.text('NẾM THỬ', -14, -48, 21, '#a5341f').text('KHÔNG LẤY TIỀN', -14, -29, 13.4, C.black)
  for (const [i, x] of [-84, -66, -48, 32, 50].entries()) {
    const h = i % 2 ? 34 : 29
    p.shape(i % 2 ? '#e8932a' : '#f2ae3a', curve([[x - 7, -80], [x - 7.4, -80 - h * 0.6], [x - 2.8, -80 - h * 0.8], [x - 2.8, -80 - h], [x + 2.8, -80 - h], [x + 2.8, -80 - h * 0.8], [x + 7.4, -80 - h * 0.6], [x + 7, -80]], true, 2), 1.8).line([[x - 4, -84], [x - 4, -80 - h * 0.55]], 2, '#ffe9ae').shape('#8a5636', rect(x - 3, -84 - h, 6, 5, 1), 1.4)
  }
  const top = curve([[-122, -168], [-100, -198], [70, -198], [92, -168], [40, -172], [-14, -169], [-70, -172]], true, 3)
  p.fill('#d9a45c', top).inside(top, () => p.lines(Array.from({ length: 22 }, (_, i): Pt[] => [[-108 + i * 9, -200], [-120 + i * 10, -166]]), 1.4, '#8a5636')).line(top, 2.4, C.black, true)
  p.line([[-76, -198], [-76, -208]], 4).line([[46, -198], [46, -208]], 4).shape(CREAM, rect(-112, -246, 194, 40, 2), 2.3).line(rect(-107, -241, 184, 30, 1), 1.3, SUN, true).text('MẬT ONG HOA CÀ PHÊ', -15, -225, 20.5, '#a5341f')
  // Where the honey is made.
  for (const [x, y, colour] of [[104, 0, '#6fa3b0'], [146, 0, '#efc05a'], [124, -36, '#e39a7c']] as const) p.shape(colour, rect(x - 20, y - 32, 40, 30, 1), 2.1).shape(C.dark, rect(x - 23, y - 37, 46, 6, 1), 1.8).fill(C.black, rect(x - 8, y - 9, 16, 3, 1), 0)
}
/** Bees, on their way out and on their way back. */
const bees = (n: number, x: number, y: number, wide: number, high: number) => ({ g, time }: Live): void => {
  for (let i = 0; i < n; i++) {
    const t = time * (0.7 + hash(i) * 0.5) + i * 2.1
    const [a, b] = [x + Math.sin(t) * wide * (0.5 + hash(i + 4) * 0.5) + Math.sin(t * 3.7) * 7, y + Math.cos(t * 1.31 + i) * high * (0.5 + hash(i + 9) * 0.5) + Math.sin(t * 5.3) * 4]
    g.fillStyle = '#ffffffb0'
    g.beginPath()
    g.ellipse(a - 1.4, b - 3.4, 2, 3.6 * (0.6 + 0.4 * Math.sin(time * 60 + i)), -0.4, 0, 7)
    g.fill()
    g.fillStyle = C.black
    g.beginPath()
    g.ellipse(a, b, 4.2, 3, 0, 0, 7)
    g.fill()
    g.fillStyle = '#ffc73a'
    g.fillRect(a - 2, b - 2.4, 1.5, 4.8)
    g.fillRect(a + 0.8, b - 2.4, 1.5, 4.8)
  }
}

// Below the road --------------------------------------------------------------------------------------

/** One row of coffee, close by: round bushes shoulder to shoulder, leaves like lacquer, and the flowers lying along every branch like snow nobody here has ever seen. */
const hedge = (seed: number): Cut => ({
  w: 470, h: 62, under: 26, sharp: 0.8,
  draw(p) {
    const r = rng(seed)
    const N = 8
    p.wash([[0, '#6a3026'], [1, '#6a302600']], curve([[-232, 2], [-160, -8], [0, -9], [160, -8], [232, 2], [160, 20], [0, 24], [-160, 20]], true, 5), [0, -6], [0, 24], 0.3)
    for (let i = 0; i < N; i++) {
      const x = -196 + (i * 392) / (N - 1) + (r() - 0.5) * 12
      const s = (24 + r() * 7) * (i === 0 || i === N - 1 ? 0.82 : 1)
      const body = leafy(x, -s * 0.72, s * 1.24, s * 0.82, 13)
      p.fill(LEAFDARK, body, 0.4)
      p.inside(body, () => {
        p.fill(LEAF, many(Array.from({ length: 12 }, (_, k) => { const a = r() * 6.3; const d = Math.sqrt(r()); return oval(x - s * 0.12 + Math.cos(a) * d * s, -s * 0.84 + Math.sin(a) * d * s * 0.6, 7 + r() * 3, 3.6 + (k % 3)) })), 0)
          .fill(LEAFLIT, many(Array.from({ length: 6 }, () => oval(x - s * 0.4 + (r() - 0.5) * s, -s * 1.12 + r() * s * 0.4, 5.6, 2.5))), 0)
      })
      p.line(body, 1.9, C.black, true)
      // Along the branches, not on their tips: every branch hangs over a little, and is white from one end to the other.
      const knots: Pt[] = []
      for (const [a, b, reach] of [[0, 1.28, 0.5], [0, 0.92, 0.86], [0.1, 0.52, 0.98]] as const) for (const side of [-1, 1]) {
        const turn = (r() - 0.5) * 0.14
        for (let k = 0; k < 5; k++) { const u = 0.16 + k * 0.2; if (r() < 0.86) knots.push([x + (a + side * u * reach * 1.12) * s, -s * (b + turn + 0.16 * Math.sin(u * 2.6) - 0.3 * u * u)]) }
      }
      p.fill('#c9cdb0', many(knots.map(([u, v]) => leafy(u + 1.2, v + 1.7, 3.9, 2.8, 6))), 0).fill(BLOOM, many(knots.map(([u, v]) => leafy(u, v, 3.7, 2.7, 6))), 0)
      if (i % 4 === 1) for (let k = 0; k < 5; k++) p.shape(C.red, oval(x + (r() - 0.5) * s * 1.6, -s * 0.36 + (r() - 0.5) * 9, 2.6), 0.9)
    }
    // What has fallen already.
    p.fill(BLOOM, many(Array.from({ length: 20 }, () => oval(-205 + r() * 410, 4 + r() * 12, 1.9, 1.1))), 0)
  },
})

/** Next year's trees, in little black bags, under a roof of ferns: everybody gets a drink before the holidays. */
const nursery = (pose: 0 | 1 | 2) => (p: Print): void => {
  p.fill('#7a3526', curve([[-140, 4], [-90, -8], [90, -8], [140, 4], [0, 12]], true, 4), 0)
  for (const x of [-112, 34]) p.line([[x, 2], [x, -92]], 5.4).line([[x, 2], [x, -92]], 2.8, '#a9713f')
  p.shape('#6f8f4c', curve([[-128, -90], [-96, -102], [-20, -104], [40, -101], [54, -90], [10, -86], [-40, -89], [-90, -86]], true, 4), 2).lines(Array.from({ length: 11 }, (_, i): Pt[] => curve([[-116 + i * 15, -100], [-110 + i * 15, -92], [-113 + i * 15, -84]])), 1.6, LEAFDARK)
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const [x, y] = [-100 + i * 14.6 + row * 6, -10 + row * 10]
    p.shape('#2a2830', rect(x - 5.4, y - 10, 10.8, 11, 1.6), 1.3).line([[x, y - 10], [x, y - 19]], 1.7, LEAFDARK).fill(i % 3 ? LEAF : LEAFLIT, many([oval(x - 4.4, y - 18, 4.8, 2.3), oval(x + 4.4, y - 19, 4.8, 2.3), oval(x, y - 23, 2.6, 4)]), 0)
  }
  p.at(84, 0, () => {
    sitting(p, { coat: '#d99a3a', legs: '#4a3f58', look: pose === 2 ? -0.4 : -0.8, mouth: pose === 2 ? 'oh' : 'smile', hat: 'leaf', hands: [[[-13, -56], [-26, -50], [-34, -42]], [[13, -56], [20, -38], [8, -28]]], front: () => {
      p.at(-42, -40, () => void p.shape('#5f9ab0', curve([[-11, 8], [-12, -10], [10, -10], [11, 8]], true, 2), 1.9).line([[-11, 2], [-28, -8]], 5).line([[-11, 2], [-28, -8]], 2.6, '#5f9ab0').shape('#5f9ab0', oval(-29, -8, 3.4, 5.4), 1.6).line(curve([[-8, -10], [0, -19], [9, -9]]), 2.4), pose === 1 ? -0.5 : -0.36)
      p.lines([0, 1, 2, 3].map((i): Pt[] => curve([[-70 - i * 2, -40 + (pose === 1 ? 7 : 3)], [-78 - i * 3.6, -28], [-80 - i * 4, -14 - (pose === 1 ? 0 : 5)]])), 1.3, '#cfe8ea')
    } })
  }, 0, 0.98)
}

/** Three planks, four wheels from a tree trunk, no brakes. The hen was here first. */
const cart = (pose: 0 | 1) => (p: Print): void => {
  const up = pose ? 1.6 : 0
  p.at(-66, 0, () => {
    // The one behind is the engine.
    limb(p, curve([[-14, -34], [pose ? -34 : -2, -20], [pose ? -44 : -8, -3]]), 7.4, '#3c4356')
    limb(p, curve([[-10, -34], [pose ? 6 : -30, -20], [pose ? 2 : -42, -5]]), 7.4, '#3c4356')
    p.shape('#4f9a78', curve([[-22, -32], [-14, -58], [2, -64], [10, -54], [0, -30]], true, 4), 2.2)
    p.at(12, 6, () => { p.fill('#1d1614', oval(-3, -80, 13.4, 13.6), 0); face(p, 1, -79, 0.8, 'laugh'); crown(p, 1, -79, 0.8, 'none', false) })
    limb(p, curve([[2, -56], [20, -52], [32, -46]]), 6.4, '#4f9a78')
    p.shape(SKIN, oval(33, -46, 4), 1.5)
  })
  p.at(26, -up, () => {
    sitting(p, { coat: '#e0703c', legs: '#4a5670', look: 0.7, mouth: 'laugh', hat: 'cap', dye: '#3d7f96', hands: [[[-13, -56], [-18, -44], [16, -38]], [[13, -56], [32, -50], [40, -44]]] })
  }, 0, 0.94)
  p.shape('#c98f55', [[-46, -14 - up], [86, -14 - up], [92, -7 - up], [-50, -7 - up]], 2).line([[70, -12 - up], [62, -46 - up]], 5).line([[70, -12 - up], [62, -46 - up]], 2.6, '#a9713f').line([[52, -46 - up], [72, -46 - up]], 5)
  for (const x of [-30, 68]) p.shape('#a9713f', oval(x, -8, 10), 2.1).line(oval(x, -8, 5.6), 1.2, '#6b4128', true).dot(x, -8, 2).line([[x, -8], [x + (pose ? 8 : 0), -8 + (pose ? 0 : 8)]], 1.4)
  // Dust.
  for (const [x, y, s] of [[-112, -5, 9], [-126, -9, 7], [-138, -4, 5]] as const) p.fill('#e2a478', oval(x + (pose ? 4 : 0), y, s, s * 0.7), 0)
}

/** A hen, or whoever else is in a hurry on this side of the road. */
const hens = (pose: 0 | 1) => (p: Print): void => {
  const hen = (x: number, s: number, colour: string, peck: boolean): Print => p.at(x, 0, () => {
    p.lines([[[-3, -12], [-5, 0], [-1, 0]], [[6, -12], [7, 0], [11, 0]]], 2.2, C.ochre)
    p.shape('#3a2a28', curve([[-14, -24], [-26, -44], [-34, -36], [-30, -22], [-16, -14]], true, 4), 1.9)
    const [a, b] = peck ? [25, -9] : [18, -45]
    p.shape(colour, curve([[-22, -26], [-8, -30], [6, -30], peck ? [18, -24] : [12, -42], [a - 4, b - 7], [a + 4, b - 6], [a + 5, b + 2], peck ? [20, -10] : [20, -26], [14, -12], [2, -7], [-14, -9]], true, 5), 2)
    p.shape(C.red, curve([[a - 5, b - 6], [a - 4, b - 13], [a, b - 9], [a + 3, b - 12], [a + 4, b - 5]], true, 3), 1.2).shape(SUN, [[a + 5, b - 3], [a + 12, b], [a + 4, b + 2]], 1.2).dot(a + 1.6, b - 2.4, 1.5)
    p.line(curve([[-12, -22], [-2, -15], [8, -20]]), 1.6).line(curve([[-8, -25], [0, -20], [6, -24]]), 1.2)
  }, 0, s)
  hen(-30, 1.14, '#c46a3a', pose === 0)
  for (const [i, x] of [4, 24, 42, 58].entries()) p.at(x, i % 2 ? 3 : -1, () => { const d = (i + pose) % 2 ? 1.6 : 0; p.shape('#ffd75a', oval(0, -8 + d, 6.4, 5.4), 1.4).shape('#ffd75a', oval(6, -14 + d * 2, 4), 1.3).dot(7, -14.6 + d * 2, 0.9).line([[9.6, -14 + d * 2], [12.6, -13.4 + d * 2]], 1.8, C.ochre).line([[0, -3], [0, 0]], 1.4, C.ochre) })
}

/** What the year has brought, in jute, on its way to the scales. The cat weighs it every day by lying on it. */
function sacks(p: Print): void {
  p.fill('#5f2a20', curve([[-88, 4], [-50, -6], [50, -6], [92, 4], [0, 11]], true, 4), 0)
  const sack = (x: number, y: number, a: number, w = 1): Print => p.at(x, y, () => {
    const body = curve([[-24 * w, 0], [-27 * w, -20], [-22 * w, -42], [-9 * w, -49], [9 * w, -49], [22 * w, -42], [27 * w, -20], [24 * w, 0], [0, 3]], true, 4)
    p.fill('#d2ab70', body).inside(body, () => { p.lines(Array.from({ length: 7 }, (_, i): Pt[] => [[-30, -6 - i * 7], [30, -8 - i * 7]]), 0.9, '#a67f4a').fill('#b08850', curve([[10, 4], [16, -20], [12, -50], [34, -50], [34, 4]], true, 3), 0) }).line(body, 2.2, C.black, true)
    p.shape('#d2ab70', curve([[-8, -48], [-13, -58], [0, -56], [12, -60], [8, -48]], true, 3), 1.9).line([[-9, -49], [9, -49]], 3, WEFT)
  }, a)
  sack(-46, 0, 0.05)
  sack(44, 0, -0.06, 1.05)
  sack(0, 3, 0.02, 1.08)
  // One full of cherries is open, so that you can see how red they are.
  p.shape('#c98f55', curve([[60, 4], [56, -20], [98, -20], [94, 4]], true, 3), 2).lines([[[58, -12], [96, -12]], [[59, -4], [95, -4]]], 1.2, '#8a5636').fill('#a8382a', curve([[56, -20], [66, -29], [80, -31], [92, -27], [98, -20], [78, -17]], true, 4), 0).fill('#e0603c', many(Array.from({ length: 11 }, (_, i) => oval(62 + i * 3.2, -21 - Math.sin(i * 0.31) * 6 + (i % 2) * 2, 2.4))), 0).line(curve([[56, -20], [66, -29], [80, -31], [92, -27], [98, -20]]), 1.7)
  p.at(-2, -56, () => {
    p.shape('#e8e0d0', curve([[-22, 0], [-20, -11], [-6, -16], [10, -14], [20, -5], [20, 1], [0, 3]], true, 4), 2).fill('#d98a48', curve([[-16, -8], [-6, -15], [6, -14], [0, -6]], true, 3), 0)
    p.shape('#e8e0d0', curve([[10, -4], [11, -13], [12, -19], [17, -14], [22, -14], [27, -18], [28, -8], [22, 0], [14, 1]], true, 3), 1.9).fill('#d98a48', [[11.6, -12], [12.6, -18], [17, -13]], 0).lines([curve([[14, -7], [16, -6], [18, -7]], false, 3), curve([[21, -7], [23, -6], [25, -7]], false, 3)], 1.3)
    p.line(curve([[-20, -2], [-30, 4], [-28, 14], [-34, 20]]), 6).line(curve([[-20, -2], [-30, 4], [-28, 14], [-34, 20]]), 3, '#d98a48')
  })
}

/** The coffee has to drink now, holidays or not, or there will be no coffee. So somebody stays until the last row is done, and then goes home. */
const watering = (pose: 0 | 1) => (p: Print): void => {
  p.line(curve([[-128, 2], [-90, -3], [-54, 3], [-30, -4], [-22, -30], [-4, -46]]), 6.4).line(curve([[-128, 2], [-90, -3], [-54, 3], [-30, -4], [-22, -30], [-4, -46]]), 3.6, '#3d8f8a')
  p.at(-14, 0, () => folk(p, { dress: 'town', coat: '#5a7fa8', legs: '#43504a', hat: 'cap', dye: '#e8a03a', look: pose ? -0.8 : 0.8, mouth: pose ? 'laugh' : 'smile', step: 0.6, left: pose ? [[-14, -117], [-30, -124], [-34, -146]] : [[-14, -117], [-18, -96], [10, -84]], right: [[14, -117], [28, -98], [30, -84]], front: () => { p.line(curve([[-12, -66], [8, -80], [44, -92]]), 6.6).line(curve([[-12, -66], [8, -80], [44, -92]]), 3.8, '#3d8f8a').line([[44, -92], [54, -96]], 6.4, C.ochre) } }), 0, 0.68)
}
const spray = (x: number, y: number) => ({ g, time }: Live): void => {
  g.lineCap = 'round'
  for (const [n, [reach, high]] of ([[118, 34], [98, 40], [76, 38]] as const).entries()) {
    g.strokeStyle = n % 2 ? '#d9f0ee' : '#ffffff'
    g.lineWidth = 1.7
    g.beginPath()
    for (let i = 0; i < 9; i++) {
      const t = (time * 1.1 + i / 9 + n * 0.21) % 1
      const at = (u: number): Pt => [x + reach * u, y - high * 4 * u * (1 - u) * 0.62 + -y * u * u]
      const [[a, b], [c, d]] = [at(t), at(Math.min(1, t + 0.055))]
      g.moveTo(a, b)
      g.lineTo(c, d)
    }
    g.stroke()
  }
  // At this hour there is always a small piece of rainbow in it.
  g.lineWidth = 3
  g.globalAlpha = 0.4
  for (const [i, colour] of ['#f0705a', '#ffd060', '#7ac08a', '#6aa8d8'].entries()) { g.strokeStyle = colour; g.beginPath(); g.arc(x + 74, y + 66, 74 - i * 3, -1.75, -0.75); g.stroke() }
  g.globalAlpha = 1
}

/** A branch of coffee right in front of your nose: leaves in pairs, and white stars in every joint. */
function branch(p: Print): void {
  const stem = (path: Path, s: number): void => {
    const way = curve(path, false, 6)
    p.line(way, 5).line(way, 2.4, '#8a5636')
    for (let i = 3; i < way.length - 1; i += 4) {
      const [[x, y], [u, v]] = [way[i]!, way[i + 1]!]
      const a = Math.atan2(v - y, u - x)
      for (const side of [-1, 1]) p.at(x, y, () => {
        const leaf = curve([[0, 0], [12 * s, -8 * s], [30 * s, -7 * s], [46 * s, 0], [30 * s, 7 * s], [12 * s, 7 * s]], true, 4)
        p.shape(side > 0 ? LEAFDARK : LEAF, leaf, 1.9).line([[2, 0], [42 * s, 0]], 1.3, '#a9b85c').lines([[[14 * s, 0], [22 * s, -5 * s]], [[24 * s, 0], [32 * s, -4 * s]]], 1, '#a9b85c')
      }, a + side * 1.05)
      p.fill('#cfcfb8', leafy(x + 1.5, y + 2, 10 * s, 8.4 * s, 8), 0)
      p.fill(BLOOM, many(Array.from({ length: 5 }, (_, k) => oval(x + Math.cos(k * 1.257 + i) * 6 * s, y + Math.sin(k * 1.257 + i) * 5 * s, 4.4 * s, 3.4 * s))), 0).fill(SUN, many([0, 1, 2].map((k) => oval(x + (k - 1) * 4 * s, y - 1 + (k % 2) * 3, 1.2))), 0)
    }
  }
  stem([[-24, 8], [-46, -36], [-84, -62], [-112, -60]], 0.9)
  stem([[26, 8], [44, -40], [84, -66], [116, -58]], 0.94)
  stem([[0, 10], [-4, -40], [6, -76], [22, -98]], 1)
}

/** Red earth, as fine as cocoa. It is on every shoe, every trouser leg and every wedding photograph here. */
function dust(f: Field): void {
  const { g } = f
  const first = Math.floor(f.at * 1.2 - 11)
  for (const [n0, colour, alpha] of [[0, q('#7d3626'), 0.55], [1, q('#e09a68'), 0.5]] as const) {
    g.fillStyle = colour
    g.globalAlpha = alpha
    g.beginPath()
    for (let n = first; n < first + 36; n++) {
      const d = 1.26 + hash(n * 2 + n0) * 2
      const [x, y, w] = [f.x((n + n0 * 0.5) / 1.2, d), f.y(d), f.m(d) * (0.14 + hash(n + 0.2) * 0.3)]
      if (y > f.foot + 9) continue
      g.moveTo(x - w, y)
      g.quadraticCurveTo(x, y - d * 1.5, x + w, y)
      g.quadraticCurveTo(x, y + d * 1.2, x - w, y)
    }
    g.fill()
  }
  // Wheels have been along here: two ruts, and between them what the wheels leave alone.
  g.strokeStyle = q('#5f2a20')
  g.globalAlpha = 0.5
  for (const [d, wide] of [[1.585, 0.05], [1.93, 0.07], [2.52, 0.08], [2.96, 0.09]] as const) {
    if (f.y(d) > f.foot + 6) continue
    g.lineWidth = f.m(1) * wide
    g.beginPath()
    for (let i = 0; i <= 24; i++) g[i ? 'lineTo' : 'moveTo']((f.w * i) / 24, f.y(d) + Math.sin((f.at + ((i / 24 - 0.5) * f.w) / f.m(d)) * 0.9 + d * 5) * f.m(1) * 0.025)
    g.stroke()
  }
  g.globalAlpha = 1
}

/** Coffee as far as the horizon. The rows run away from the road, and as you ride they turn like the spokes of a wheel. */
function rows(f: Field): void {
  const { g } = f
  const apart = 2.3
  const strips = (from: number, to: number, half: number, colour: string, lift: number): void => {
    const reach = f.w / 2 / f.m(from) + apart
    g.fillStyle = q(colour)
    g.beginPath()
    for (let n = Math.floor((f.at - reach) / apart); n <= (f.at + reach) / apart; n++) {
      const at = n * apart
      g.moveTo(f.x(at - half, from), f.y(from) - f.m(from) * lift)
      g.lineTo(f.x(at + half, from), f.y(from) - f.m(from) * lift)
      g.lineTo(f.x(at + half, to), f.y(to) - f.m(to) * lift)
      g.lineTo(f.x(at - half, to), f.y(to) - f.m(to) * lift)
    }
    g.fill()
  }
  strips(0.055, 0.2, 0.7, '#8a3f2e', 0)
  strips(0.05, 0.2, 0.58, '#42683f', 0.14)
  strips(0.05, 0.2, 0.2, '#f6e8c8', 0.4)
  for (const d of [0.2, 0.224, 0.251, 0.281, 0.315, 0.353, 0.395]) {
    const [y, m] = [f.y(d), f.m(d)]
    const reach = f.w / 2 / m + 2
    const from = Math.floor((f.at - reach) / apart)
    const to = (f.at + reach) / apart
    for (const [colour, dx, dy, w, h] of [['#84392b', 0.2, 0, 0.72, 0.22], ['#2f5139', -0.36, -0.28, 0.4, 0.38], ['#2f5139', 0.38, -0.26, 0.38, 0.36], ['#2f5139', 0, -0.46, 0.5, 0.46], ['#5f8a45', -0.12, -0.48, 0.46, 0.3], ['#fff2d4', -0.34, -0.62, 0.14, 0.09], ['#fff2d4', -0.04, -0.76, 0.16, 0.09], ['#fff2d4', 0.28, -0.66, 0.14, 0.08], ['#fff2d4', -0.14, -0.46, 0.13, 0.08], ['#fff2d4', 0.42, -0.4, 0.11, 0.07], ['#fff2d4', 0.14, -0.34, 0.11, 0.07]] as const) {
      g.fillStyle = q(colour)
      g.beginPath()
      for (let n = from; n <= to; n++) {
        const x = f.x(n * apart, d) + dx * m
        g.moveTo(x + w * m, y + dy * m)
        g.ellipse(x, y + dy * m, w * m, h * m, 0, 0, 7)
      }
      g.fill()
    }
  }
}

/** Swallows. They have come from much further than you. */
const swallows = ({ g, time }: Live): void => {
  g.strokeStyle = q('#4a3a44')
  g.lineWidth = 2
  g.beginPath()
  for (let i = 0; i < 9; i++) {
    const t = time * 0.16 + hash(i) * 0.8
    const [x, y, s] = [Math.sin(t * 2 + i * 0.4) * 250 + i * 15, -40 - Math.sin(t * 3.1 + i) * 34 - i * 5, 6 + hash(i + 5) * 3]
    const flap = Math.sin(time * (7 + hash(i) * 3) + i) * 0.5 + 0.3
    g.moveTo(x - s, y - s * flap)
    g.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y)
    g.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - s * flap)
  }
  g.stroke()
}

// ---------------------------------------------------------------------------------------------------

const cloud = (of: keyof typeof BANKS): Cut => ({
  w: BANKS[of].w, h: BANKS[of].h, under: 40, sharp: 0.5,
  draw(p) {
    billows(p, BANKS[of].heads, { light: q('#fff2d6'), foot: q('#f6c98c'), shade: q('#dba07c'), line: q('#c98f78') })
  },
})

const TURBINES: readonly (readonly [x: number, tall: number])[] = [[-86, 62], [8, 56], [96, 46]]

export const land: Land = {
  light: {
    sky: [[0, q('#2c6d9c')], [0.3, q('#5f9fb8')], [0.54, q('#a9c8b8')], [0.74, q('#f2dcab')], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.16, y: 0.8, r: 30, colour: q('#fff3c4'), glow: '#ffe08ac0' },
    tint: TINT, coat: '#fff6e6', dark: 0,
    fall: { colours: [BLOOM, CHERRY[2], BLOOM], many: 0.4, size: 0.7, kind: 'petal' },
  },
  cuts: {
    far1: range(170, [[-520, 900, 120, 4, 2], [300, 1000, 150, 9, 3]], '#c9bda0', '#93a9a4'),
    far2: range(130, [[-700, 700, 96, 21, 2], [-60, 800, 84, 23, 2], [660, 720, 112, 26, 2]], '#a9b08a', '#6f938c'),
    crater: { w: 640, h: 196, under: 32, sharp: 0.8, draw: crater },
    falls: { w: 500, h: 196, under: 30, sharp: 0.8, draw: falls },
    lake: { w: 810, h: 170, under: 14, sharp: 0.8, draw: lake },
    grove1: grove(760, 170, 1, 0.24, TURBINES), grove2: grove(620, 110, 4, 0.1),
    rong: { w: 760, h: 356, under: 104, draw: rong },
    cloud1: cloud('high'), cloud2: cloud('long'),
    longhouse: { w: 490, h: 132, under: 14, draw: longhouse },
    pepper: { w: 260, h: 116, under: 12, draw: pepper },
    cherry: { w: 300, h: 300, draw: (p) => cherry(p, 280, 2) },
    drying0: { w: 400, h: 184, draw: drying(false) }, drying1: { w: 400, h: 184, draw: drying(true) },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['gongs' + k, { w: 390, h: 176, draw: gongs(k as 0 | 1 | 2) }])),
    jar0: { w: 250, h: 182, under: 12, draw: jar(false) }, jar1: { w: 250, h: 182, under: 12, draw: jar(true) },
    tractor: { w: 480, h: 164, draw: tractor }, flowers: { w: 290, h: 288, under: -60, draw: flowers },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['kids' + k, { w: 170, h: 74, draw: kids(k as 0 | 1 | 2) }])),
    weaver0: { w: 240, h: 112, under: 12, draw: weaver(false) }, weaver1: { w: 240, h: 112, under: 12, draw: weaver(false, true) }, weaver2: { w: 240, h: 112, under: 12, draw: weaver(true) },
    honey0: { w: 350, h: 252, draw: honey(false) }, honey1: { w: 350, h: 252, draw: honey(true) },
    hedge0: hedge(1), hedge1: hedge(6), hedge2: hedge(11),
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['nursery' + k, { w: 290, h: 110, under: 16, draw: nursery(k as 0 | 1 | 2) }])),
    cart0: { w: 310, h: 108, draw: cart(0) }, cart1: { w: 310, h: 108, draw: cart(1) },
    hens0: { w: 160, h: 68, under: 10, draw: hens(0) }, hens1: { w: 160, h: 68, under: 10, draw: hens(1) },
    watering0: { w: 290, h: 122, under: 10, draw: watering(0) }, watering1: { w: 290, h: 122, under: 10, draw: watering(1) },
    sacks: { w: 220, h: 82, under: 14, draw: sacks },
    branch: { w: 330, h: 126, under: 14, draw: branch },
  },
  plain: { paint: rows, wash: [[0, q('#d9a474')], [0.3, q('#bd6440')], [0.62, q('#b0543a')], [1, q('#a24a34')]], marks: 'grass', ink: q('#5d6b3a'), shine: q('#d9a45c') },
  bank: { deep: 26, wash: [[0, q('#a34c34')], [1, q('#6e3228')]], marks: 'grass', ink: q('#5d6b3a'), shine: q('#c9a452') },
  near: { paint: dust, wash: [[0, q('#ab6042')], [0.4, q('#8c4b36')], [1, q('#5b3028')]], marks: 'grass', ink: q('#5a5a34'), shine: q('#b98a4c') },
  road: { tar: q('#a99486'), edge: q('#7d5f50'), line: q('#fbeccb') },
  lay({ put, live, r }) {
    put('cloud2', 28, 0.004, { across: -0.16, up: 1.95, size: 0.78, moves: 'drift', pace: 0.4 })
    put('cloud1', 28, 0.005, { across: 0.42, up: 1.5, size: 0.9, moves: 'drift', pace: 0.5 })
    put('far1', 28, 0.006)
    put('far2', 28, 0.012)
    put('crater', 28, 0.015, { across: -0.13, size: 0.86 })
    put('falls', 28, 0.0155, { across: -0.4, dx: 0.2, up: 0.16, size: 0.95 })
    live(28, 0.0156, falling, { across: -0.4, dx: 0.2, up: 0.16, size: 0.95 })
    const wind = { across: 0.19, dx: 3.5 }
    put('grove1', 28, 0.018, wind)
    live(28, 0.0181, blades(TURBINES.map(([x, tall]) => [x, 0, tall] as const).map(([x, , tall]) => [x, -170 * (Math.exp(-((x / 205.2) ** 2)) * 0.86 + 0.3 * Math.exp(-(((x + 182.4) / 106.4) ** 2)) + 0.12 * Math.sin(x * 0.016 + 1)) - tall, tall * 0.62] as const)), wind)
    put('lake', 28, 0.0195, { across: -0.27, dx: -0.4 })
    put('grove2', 28, 0.0205, { across: 0.19, dx: -2.7 })
    put('rong', 28, 0.022, { across: 0.19, up: 0.52 })
    live(28, 0.0221, swallows, { across: 0, up: 3 })
    put('grove2', 28, 0.04, { across: -0.5, dx: -1.4, size: 0.8 })
    // In the red fields behind the road.
    put('cherry', 8.6, 0.44, { size: 0.56 })
    put('longhouse', 14.5, 0.5, { size: 0.98 })
    put('pepper', 25.6, 0.5, { size: 1.06 })
    put('pepper', 38.6, 0.48, { flip: true })
    put('cherry', 42.6, 0.46, { size: 0.6 })
    put('longhouse', 50.5, 0.46, { size: 0.86, flip: true })
    // At the road.
    put('cherry', 2.6, 0.9)
    put('drying0', 7.4, 0.93, { when: [-99, -1.8] })
    put('drying1', 7.4, 0.93, { when: [-1.8, 99] })
    put('gongs0', 17.4, 0.95, { when: [-99, -1.6], turns: ['gongs1'], every: 0.5 })
    put('gongs2', 17.4, 0.95, { when: [-1.6, 99] })
    put('jar0', 21.7, 0.95, { when: [-99, -1.4] })
    put('jar1', 21.7, 0.95, { when: [-1.4, 99] })
    put('flowers', 29, 0.9385, { dx: -1.7 })
    put('kids0', 29, 0.939, { dx: -0.3, up: 0.92, when: [-99, -1.9], turns: ['kids1'], every: 0.35 })
    put('kids2', 29, 0.939, { dx: -0.3, up: 0.92, when: [-1.9, 99] })
    put('tractor', 29, 0.94)
    live(29, 0.941, puffs(174, -144))
    put('weaver0', 34.2, 0.95, { when: [-99, -1.4], turns: ['weaver1'], every: 0.8 })
    put('weaver2', 34.2, 0.95, { when: [-1.4, 99] })
    put('honey0', 43.8, 0.93, { when: [-99, -1.6] })
    put('honey1', 43.8, 0.93, { when: [-1.6, 99] })
    live(43.8, 0.931, bees(9, 112, -92, 74, 52))
    put('cherry', 51.8, 0.9, { flip: true })
    // Below it the garden goes on, row after row, and somebody in every lane.
    for (const [i, d] of [1.4, 2.3, 2.72, 3.2].entries()) for (let at = -5 + i * 2.3, n = i; at < 64; at += (4.2 + r() * 0.12) / d, n++) put('hedge' + (n % 3), at, d, { flip: n % 4 === 1 })
    put('nursery0', 11, 1.8, { when: [-99, 0.4], turns: ['nursery1'], every: 0.6 })
    put('nursery2', 11, 1.8, { when: [0.4, 99] })
    put('sacks', 3.4, 1.8)
    put('sacks', 48.6, 1.82, { flip: true })
    put('hens0', 18.4, 1.78, { turns: ['hens1'], every: 0.4 })
    put('cart0', 26.6, 1.8, { rides: 0.55, turns: ['cart1'], every: 0.18 })
    put('hens0', 34.6, 1.8, { flip: true, turns: ['hens1'], every: 0.35 })
    put('watering0', 42, 1.82, { when: [-99, 0] })
    put('watering1', 42, 1.82, { when: [0, 99] })
    live(42, 1.821, spray(23, -65))
    for (const [at, flip] of [[5, false], [15.4, true], [22.4, false], [31.4, true], [38.4, false], [47.6, true]] as const) put('branch', at, 2, { foot: true, flip, moves: 'sway', size: 0.86 })
  },
}
