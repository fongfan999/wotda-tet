import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { karst, ridge } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Lamp, Land, Live } from './land.ts'

/**
 * The mountains of the far north on the evening of the 29th. The sun has just gone. The water on the terraces has kept some of it, the kitchens
 * have been lit, and whoever is still on the road has a piglet with them, or a tree.
 */

const TINT = '#efd0c0'
/** A colour as it should look once the dusk has been printed over it. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#eebe92')
const MIST = q('#e3b396')
const KEY = q('#142a33')
const PEACH = ['#a83f5c', '#e0708a', '#f5a5b0', '#ffd9d6'] as const
const PLUM = ['#8b93a0', '#d3d3d0', '#f3efe4', '#fffdf4'] as const

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return v - Math.floor(v)
}
const lamp = (x: number, y: number, r: number, strength = 0.8, colour = '#ffce80'): Lamp => ({ x, y, r, strength, colour })

// Terraces ----------------------------------------------------------------------------------------

/** A mountain cut into steps: `n` rings laid on one another, each `rise` high and a little smaller. `spurs` push all of them out or in: how many round the hill, how far, where. */
interface Steps { foot: number; top: number; n: number; rise: number; flat: number; low: number; lean: number; belly: number; /** One spur that reaches out further, below a part `t` of the height, in the direction `a`. */ knee?: readonly [t: number, a: number, much: number, wide: number]; spurs: readonly (readonly [times: number, much: number, turn: number, twist: number])[]; seed: number }
interface Terraced { ring(k: number, a: number): Pt; high(k: number): number; at(k: number, a: number): Pt; steps: Steps }
const terraced = (s: Steps): Terraced => {
  const jitter = Array.from({ length: s.n + 2 }, (_, k) => (hash(k * 3.1 + s.seed) - 0.5) * 0.7)
  const high = (k: number): number => s.low - k * s.rise
  const ring = (k: number, a: number): Pt => {
    const t = Math.min(1, Math.max(0, (k + (k > 0 && k < s.n ? jitter[k]! : 0)) / s.n))
    const wide = s.top + (s.foot - s.top) * (1 - t) ** s.belly
    let r = 1
    for (const [times, much, turn, twist] of s.spurs) r += much * (1 - t * 0.55) * Math.cos(times * a + turn + twist * t + 0.34 * Math.sin(t * 8 + times))
    if (s.knee) r += s.knee[2] * (t < s.knee[0] ? 1 : Math.exp(-(((t - s.knee[0]) / 0.17) ** 2))) * Math.exp(-(((a - s.knee[1]) / s.knee[3]) ** 2))
    return [s.lean * Math.sin(t * 2.2) + wide * r * (1 + 0.42 * (1 - t) ** 3.2) * Math.cos(a), high(k) + wide * r * Math.sin(a) * (Math.sin(a) < 0 ? 0.16 : s.flat)]
  }
  return { ring, high, steps: s, at: (k, a) => { const [[x, y], [u, v]] = [ring(k, a), ring(k + 1, a)]; return [(x + u) / 2, (y + v + s.rise) / 2] } }
}

const TOP = 34
const HILL = terraced({ foot: 244, top: 38, n: TOP, rise: 6.35, flat: 0.66, low: -126, lean: 22, belly: 0.82, seed: 3, knee: [0.4, 2.3, 0.26, 0.62], spurs: [[3, 0.15, 2.4, 1.7], [5, 0.1, 0.9, -2.6], [2, 0.1, 0.9, 0.9], [8, 0.03, 1, 2.4], [13, 0.012, 0, 3]] })
const KNOLL = terraced({ foot: 180, top: 34, n: 17, rise: 6, flat: 0.62, low: -74, lean: -14, belly: 0.74, seed: 8, knee: [0.3, 1.1, 0.24, 0.6], spurs: [[3, 0.14, 0.6, 0.9], [5, 0.08, 2.1, 1.2], [8, 0.03, 1, 2]] })

const [FROM, TO] = [-0.16, Math.PI + 0.16]
/** Water has the sky in it, stubble has been waiting since October, and somebody has sown mustard. */
type Crop = 'water' | 'stubble' | 'green' | 'mustard' | 'earth'
function crop(k: number, a: number, seed: number): Crop {
  const v = Math.sin(a * 2.3 + k * 0.23 + seed) + Math.sin(a * 5.1 - k * 0.37 + seed * 2) * 0.7 + (hash(k * 7.7 + Math.round(a * 4) + seed) - 0.5) * 0.9
  if (v > -0.42) return 'water'
  if (v > -0.86) return 'stubble'
  if (v > -1.12) return 'green'
  return v > -1.17 ? 'mustard' : 'earth'
}

/** The mountain itself, from the lowest step to the highest. `far` mixes it with the air. */
function steps(p: Print, hill: Terraced, far = 0): void {
  const { ring, steps: { n, rise, foot, seed } } = hill
  const N = 132
  const angles = Array.from({ length: N + 1 }, (_, i) => FROM + ((TO - FROM) * i) / N)
  for (let k = 0; k <= n; k++) {
    const t = k / n
    const air = Math.min(1, far + (1 - t) ** 3.4)
    const c = (seen: string): string => blend(q(seen), MIST, air)
    const edge = angles.map((a) => ring(k, a))
    // The wall below this step. Whichever way it looks, it has one of three colours: lit, in front of you, in the shade.
    p.fill(c('#456652'), [...edge.map(([x, y]): Pt => [x, y - 0.4]), ...edge.map(([x, y]): Pt => [x, y + rise + 0.8]).reverse()], 0)
    const [sunny, dark]: [Pt[][], Pt[][]] = [[], []]
    let [run, kind]: [Pt[], number] = [[], 0]
    const shut = (): void => {
      if (run.length > 1 && kind) (kind > 0 ? sunny : dark).push([...run.map(([x, y]): Pt => [x, y - 0.4]), ...run.map(([x, y]): Pt => [x, y + rise + 0.8]).reverse()])
    }
    for (let i = 0; i < N; i++) {
      const [[x0, y0], [x1, y1]] = [edge[i]!, edge[i + 1]!]
      const [dx, dy] = [x1 - x0, (y1 - y0) / hill.steps.flat]
      const long = Math.hypot(dx, dy) || 1
      // Out of the hill, to the viewer: from the left and a little from the front comes what light there is.
      const light = (dy / long) * -0.93 + (-dx / long) * 0.3 + (hash(k * 5 + Math.round(i / 5)) - 0.5) * 0.16
      const now = light > 0.42 ? 1 : light < -0.12 ? -1 : 0
      if (now !== kind) {
        run.push(edge[i]!)
        shut()
        run = []
        kind = now
      }
      run.push(edge[i]!)
    }
    run.push(edge[N]!)
    shut()
    if (sunny.length) p.fill(c('#76874f'), many(sunny), 0)
    if (dark.length) p.fill(c('#2a494e'), many(dark), 0)
    // The step: a lip of mud and grass all round, and in it the fields, one beside the other.
    p.fill(c('#35544a'), Array.from({ length: 90 }, (_, i) => ring(k, (i / 90) * Math.PI * 2)), 0)
    if (k === n) break
    const plots: Record<Crop, Pt[][]> = { water: [], stubble: [], green: [], mustard: [], earth: [] }
    const glints: Pt[][] = []
    const wide = Math.max(0.24, 46 / (foot * (1 - t) + 26))
    for (let a = FROM + hash(k + seed) * wide, i = 0; a < TO; i++) {
      const b = Math.min(TO, a + wide * (1 + hash(k * 9 + i + seed) * 2.4))
      const what = crop(k, (a + b) / 2, seed)
      const arc = Array.from({ length: 9 }, (_, j) => a + ((b - a) * (j + 0.12)) / 8.24)
      const outer = arc.map((v): Pt => { const [[x, y], [u, w]] = [ring(k, v), ring(k + 1, v)]; return [x + (u - x) * 0.13, y - 0.9 + (w + rise - y) * 0.13] })
      const inner = arc.map((v): Pt => { const [x, y] = ring(k + 1, v); return [x, y + rise + 0.2] })
      plots[what].push([...outer, ...inner.reverse()])
      if (what === 'water' && hash(k * 3 + i * 7 + seed) < 0.55) glints.push([...outer.slice(1, 6), ...arc.slice(1, 6).map((v, j): Pt => { const [x, y] = ring(k + 1, v); return [outer[j + 1]![0] * 0.62 + x * 0.38, outer[j + 1]![1] * 0.62 + (y + rise) * 0.38] }).reverse()])
      a = b
    }
    for (const [what, colour] of [['stubble', '#a58b62'], ['green', '#6f9350'], ['mustard', '#c9b45a'], ['earth', '#7b5a49']] as const) if (plots[what].length) p.fill(c(colour), many(plots[what]), 0)
    if (plots.water.length) {
      p.wash([[0, blend(q('#efd0ac'), MIST, air * 0.5)], [0.4, blend(q('#efd0b4'), MIST, air * 0.5)], [0.62, blend(q('#d6b0a8'), MIST, air)], [1, blend(q('#8fa6b0'), MIST, air)]], many(plots.water), [-foot * 0.95, 0], [foot * 0.95, 0], 0.2)
      if (glints.length) p.fill(blend('#ffffff', HAZE, 0.35), many(glints), 0)
    }
  }
}

/** Trees that nobody has cut: they stand where the water comes down between two spurs, and on top. */
function wood(p: Print, spots: readonly (readonly [x: number, y: number, s: number])[], air = 0): void {
  const c = (seen: string): string => blend(q(seen), MIST, air)
  const heads = (dx: number, dy: number, k: number): Pt[] => many(spots.flatMap(([x, y, s], i) => [oval(x + dx * s, y - s * 0.9 + dy * s, s * k, s * 0.86 * k), oval(x + s * (0.7 + hash(i) * 0.3) + dx * s, y - s * 0.55 + dy * s, s * 0.66 * k, s * 0.56 * k), oval(x - s * (0.75 + hash(i + 9) * 0.3) + dx * s, y - s * 0.5 + dy * s, s * 0.62 * k, s * 0.5 * k)]))
  p.fill(c('#21413f'), heads(0, 0, 1), 0).fill(c('#4c6d4c'), heads(-0.18, -0.24, 0.7), 0).fill(c('#8c9456'), heads(-0.34, -0.42, 0.36), 0)
}

/** A cloud of blossom in the far country, as large as a thumb: dark, middle, light. */
function bloom(p: Print, x: number, y: number, s: number, tones: readonly string[], seed = 1): void {
  const r = rng(seed * 13 + 5)
  p.line(curve([[x, y], [x - s * 0.06, y - s * 0.5], [x + s * 0.1, y - s]]), s * 0.13, KEY).line([[x - s * 0.03, y - s * 0.4], [x - s * 0.5, y - s * 1.05]], s * 0.08, KEY).line([[x, y - s * 0.45], [x + s * 0.56, y - s * 0.96]], s * 0.08, KEY)
  const puffs = Array.from({ length: 15 }, (): [number, number, number] => { const [a, d] = [r() * 6.3, Math.sqrt(r())]; return [x + Math.cos(a) * d * s * 0.95, y - s * 1.12 + Math.sin(a) * d * s * 0.55, s * (0.15 + r() * 0.15)] })
  for (const [i, tone] of tones.slice(0, 3).entries()) p.fill(q(blend(tone, '#e0a890', 0.16)), many(puffs.filter((_, j) => j % 3 >= i - 0.5 || i === 0).map(([a, b, d]) => oval(a - i * s * 0.05, b - i * s * 0.07, d * (1.1 - i * 0.26)))), 0)
}

/** A house on the mountain: earth or wood below, a heavy roof on top, somebody at home. `wood` ones stand on legs. */
interface Cot { k: number; a: number; w: number; stilts?: boolean; seed: number }
const COTS: readonly Cot[] = [
  { k: 17, a: 2.3, w: 25, seed: 1 }, { k: 16, a: 2.02, w: 29, stilts: true, seed: 2 }, { k: 13, a: 2.42, w: 33, seed: 3 }, { k: 12, a: 2.06, w: 34, stilts: true, seed: 4 }, { k: 9, a: 2.3, w: 34, seed: 5 },
  { k: 22, a: 0.86, w: 20, seed: 6 }, { k: 20, a: 1.06, w: 23, stilts: true, seed: 7 },
]
function cottage(p: Print, { w, stilts, seed }: Cot): void {
  const [h, r] = [w * 0.34, w * 0.36]
  const up = stilts ? w * 0.15 : 0
  if (stilts) p.fill(KEY, many([-0.42, -0.2, 0.05, 0.28, 0.42].map((x) => rect(x * w - 0.7, -up - 1, 1.4, up + 2, 0))), 0).fill(q('#2f3a3c'), rect(-w * 0.44, -up * 0.9, w * 0.88, up * 0.8, 0), 0)
  p.fill(q(stilts ? '#8d6247' : '#c98f57'), rect(-w * 0.44, -up - h, w * 0.88, h + 0.6, 0), 0).fill(q(stilts ? '#5d4344' : '#8f6250'), [[w * 0.2, -up - h], [w * 0.44, -up - h], [w * 0.44, -up + 0.6], [w * 0.26, -up + 0.6]], 0)
  // The light is on in the kitchen.
  p.fill('#ffe39a', many([rect(-w * 0.32, -up - h * 0.74, w * 0.13, h * 0.42, 0), rect(-w * 0.04, -up - h * 0.82, w * 0.15, h * 0.82, 0)]), 0).fill('#ffc25a', rect(-w * 0.04, -up - h * 0.3, w * 0.15, h * 0.3, 0), 0)
  p.fill(q('#6b6263'), [[-w * 0.6, -up - h + 1.6], [-w * 0.4, -up - h - r], [w * 0.4, -up - h - r], [w * 0.6, -up - h + 1.6]], 0)
    .fill(q('#403f49'), [[w * 0.12, -up - h - r], [w * 0.4, -up - h - r], [w * 0.6, -up - h + 1.6], [w * 0.22, -up - h + 1.6]], 0)
    .fill(q('#a08a7c'), [[-w * 0.4, -up - h - r], [w * 0.1, -up - h - r], [w * 0.1, -up - h - r + 1.3], [-w * 0.41, -up - h - r + 1.3]], 0)
  if (seed % 2) bloom(p, w * 0.72, 1, w * 0.36, seed % 3 ? PEACH : PLUM, seed)
}
const cotLamps = (hill: Terraced, cots: readonly Cot[]): Lamp[] => cots.map(({ k, a, w, stilts }) => { const [x, y] = hill.at(k, a); return lamp(x, y - w * (stilts ? 0.34 : 0.18), w * 1.15, 0.95) })

/** Somebody far away: legs, a coat, a head, perhaps something on the back. `t` is how tall. */
function soul(p: Print, x: number, y: number, t: number, coat: string, { skirt, hat, pack }: { skirt?: string; hat?: string; pack?: string } = {}): void {
  if (skirt) p.fill(q(skirt), [[x - t * 0.26, y - t * 0.14], [x - t * 0.12, y - t * 0.46], [x + t * 0.12, y - t * 0.46], [x + t * 0.26, y - t * 0.14]], 0).fill(KEY, many([rect(x - t * 0.12, y - t * 0.16, t * 0.08, t * 0.17, 0), rect(x + t * 0.04, y - t * 0.16, t * 0.08, t * 0.17, 0)]), 0)
  else p.fill(KEY, [[x - t * 0.13, y], [x - t * 0.13, y - t * 0.44], [x + t * 0.13, y - t * 0.44], [x + t * 0.13, y]], 0)
  if (pack) p.fill(q(pack), [[x - t * 0.34, y - t * 0.78], [x - t * 0.08, y - t * 0.8], [x - t * 0.12, y - t * 0.36], [x - t * 0.28, y - t * 0.36]], 0)
  p.fill(q(coat), curve([[x - t * 0.17, y - t * 0.4], [x - t * 0.15, y - t * 0.66], [x, y - t * 0.77], [x + t * 0.15, y - t * 0.66], [x + t * 0.17, y - t * 0.4]], true, 3), 0)
  p.fill(q('#e8b488'), oval(x, y - t * 0.87, t * 0.125), 0)
  p.fill(q(hat ?? '#2a2630'), curve([[x - t * 0.15, y - t * 0.86], [x - t * 0.12, y - t * 1.02], [x + t * 0.12, y - t * 1.02], [x + t * 0.15, y - t * 0.86]], true, 3), 0)
}

function hero(p: Print): void {
  steps(p, HILL)
  const { at } = HILL
  const spot = (k: number, a: number, s: number, dx = 0): [number, number, number] => { const [x, y] = at(k, a); return [x + dx, y + 2, s] }
  // A stream comes down where two spurs meet, and trees with it.
  const gully = Array.from({ length: 19 }, (_, i): [number, number, number] => spot(30 - i * 1.4 | 0, 1.3 + Math.sin(i * 0.7) * 0.09, 3 + (i % 3) + i * 0.24, (i % 2 ? 4 : -4)))
  wood(p, gully)
  wood(p, [spot(24, 2.5, 5), spot(25, 2.42, 4), spot(10, 0.6, 8), spot(9, 0.7, 7), spot(10, 0.46, 7), spot(9, 2.9, 7), spot(10, 2.8, 6), spot(20, 2.86, 5), spot(26, 0.6, 4), spot(16, 0.42, 6), spot(8, 1.72, 7), spot(9, 1.8, 6)], 0.08)
  // The path from the hamlet to the top, trodden by everybody's feet.
  const path = curve([at(12, 2.2), at(15, 2.24), at(17, 2.1), at(20, 2.36), at(24, 2.06), at(28, 2.3), at(32, 1.8)], false, 6)
  p.line(path, 1.5, q('#e2bd8c'))
  for (const c of [...COTS].sort((a, b) => b.k - a.k)) { const [x, y] = at(c.k, c.a); p.at(x, y, () => cottage(p, c)) }
  for (const [k, a, s, tones, seed] of [[14, 2.6, 15, PEACH, 3], [10, 2.02, 17, PLUM, 4], [18, 1.9, 12, PLUM, 6], [19, 0.92, 11, PEACH, 7], [24, 1.7, 10, PEACH, 8], [10, 0.9, 16, PEACH, 9], [8, 2.5, 18, PEACH, 11], [27, 2.7, 8, PLUM, 12], [12, 1.62, 13, PEACH, 13]] as const) { const [x, y] = at(k, a); bloom(p, x, y + 2, s, tones, seed) }
  // Everybody is on the way home: with a basket, with a buffalo, with a child who would rather have stayed at the top.
  const folk = (k: number, a: number, t: number, coat: string, more: Parameters<typeof soul>[5] = {}): void => { const [x, y] = at(k, a); soul(p, x, y + 1.4, t, coat, more) }
  folk(19, 2.24, 10.4, '#c4453a', { skirt: '#36508c', pack: '#c99a55' })
  folk(21, 2.3, 10, '#3f5f9a', { skirt: '#c25a72', pack: '#c99a55' })
  folk(22, 2.24, 7, '#e8b23f')
  folk(27, 2.24, 9.4, '#2f3550', { hat: '#17151c' })
  folk(17, 1.66, 10.6, '#2f3550', { hat: '#17151c' })
  folk(12, 1.4, 11.4, '#b8405c', { skirt: '#3d5a96' })
  const [bx, by] = at(17, 1.52)
  p.at(bx, by + 1.6, () => {
    p.fill(q('#2b2a33'), many([curve([[-10, -8], [-6, -11.4], [4, -11], [9, -9], [9.6, -5], [4, -4], [-7, -4]], true, 4), curve([[8, -10], [13, -11.4], [16, -7], [14, -5.6], [9, -6]], true, 4), rect(-8.4, -5, 1.8, 5, 0), rect(-4.8, -5, 1.6, 4.6, 0), rect(4, -5, 1.8, 5, 0), rect(7, -5, 1.6, 4.6, 0)]), 0)
    p.line(curve([[12, -11], [10, -15], [6, -15.4]]), 1.1, q('#d9c39a')).line(curve([[13.4, -11], [15.4, -15], [19, -14.6]]), 1.1, q('#d9c39a'))
  })
  // There is no road to this field.
  const [hx, hy] = at(26, 1.16)
  p.at(hx, hy + 1, () => { hooded(p) }, 0, 0.115)
  // On top: a hut for whoever watches the water, one old tree, and a view.
  const [tx, ty] = HILL.ring(TOP, 1.5)
  p.at(tx - 7, ty - 5, () => cottage(p, { k: 0, a: 0, w: 17, stilts: true, seed: 2 }))
  p.line(curve([[tx + 13, ty - 4], [tx + 12, ty - 16], [tx + 16, ty - 28]]), 2.2, KEY).line([[tx + 12.6, ty - 15], [tx + 6, ty - 26]], 1.4, KEY)
  wood(p, [[tx + 15, ty - 22, 8], [tx + 7, ty - 21, 6], [tx + 22, ty - 18, 5]])
}

const topLamp = ((): Lamp => { const [x, y] = HILL.ring(TOP, 1.5); return lamp(x - 7, y - 10, 20, 0.9) })()

// The mountains behind ----------------------------------------------------------------------------

/** Ridge behind ridge, each a little nearer and a little darker. */
const range = (h: number, lines: readonly (readonly [x: number, w: number, h: number, seed: number, peaks: number])[], lit: string, shade: string): Cut => ({
  w: 1900, h: h + 10, under: 4, sharp: 0.36,
  draw(p) {
    for (const [x, w, tall, seed, peaks] of lines) {
      const line = ridge(w, tall, seed, peaks, 0.95).map(([a, b]): Pt => [a + x, b])
      p.block(q(shade), line, 0.3)
      const r = rng(seed)
      p.inside(line, () => {
        // The west side of every top still has a little light on it.
        for (const [i, [tx, ty]] of line.entries()) {
          if (i < 3 || i > line.length - 4 || ty > line[i - 2]![1] || ty >= line[i + 2]![1] || -ty < tall * 0.3) continue
          const edge: Pt[] = [[tx, ty - 8]]
          let u = tx
          for (let k = 1; k <= 6; k++) edge.push([(u += (r() - 0.44) * -ty * 0.22), ty * (1 - k / 6)])
          p.fill(q(lit), [...curve(edge, false, 4), [tx + ty * 0.9, 0], [tx + ty * 0.5, ty * 0.6], [tx - 6, ty - 8]], 0)
        }
      })
    }
    p.wash([[0, HAZE + '00'], [0.6, HAZE + 'a0'], [1, HAZE]], rect(-950, -h * 0.55, 1900, h * 0.55 + 6, 0), undefined, undefined, 0)
  },
})

/** Limestone teeth, as in Đồng Văn and Cao Bằng: too steep for anybody but goats. */
function teeth(p: Print): void {
  const row = [[-210, 120, 118, 3], [-110, 110, 176, 5], [10, 130, 148, 9], [96, 96, 204, 12], [190, 120, 132, 14], [-40, 90, 96, 21], [150, 90, 88, 22]] as const
  for (const [i, [x, w, h, seed]] of row.entries()) {
    const line = karst(w, h, seed).map(([a, b]): Pt => [x + a * (1 - (-b / h) * 0.36), b])
    const air = i > 4 ? 0.12 : 0.3
    p.block(blend(q('#7e8478'), HAZE, air), line, 0.35)
    const r = rng(seed)
    p.inside(line, () => {
      const edge = curve(Array.from({ length: 7 }, (_, k): Pt => [x + (r() - 0.3) * w * 0.2 + w * 0.05, -h - 4 + (k / 6) * h]), false, 4)
      p.fill(blend(q('#3f5f66'), HAZE, air), [...edge, [x + w, 0], [x + w, -h - 9]], 0)
      p.lines(Array.from({ length: 5 }, (_, k): Pt[] => [[x + (k - 2) * w * 0.13, -h * (0.5 + r() * 0.34)], [x + (k - 2) * w * 0.15 + 2, -h * (0.16 + r() * 0.2)]]), 1.5, blend(q('#335058'), HAZE, air))
    })
  }
  p.wash([[0, MIST + '00'], [1, MIST]], rect(-300, -76, 600, 84, 0), undefined, undefined, 0)
}

/** The road over the pass. It has one more bend than you think. */
const PASS: readonly Pt[] = curve([[-230, -30], [-150, -52], [-108, -48], [-40, -64], [30, -62], [104, -80], [118, -90], [92, -99], [30, -98], [-14, -110], [-70, -112], [-96, -124], [-78, -134], [-30, -138],
  [6, -150], [54, -152], [66, -161], [46, -170], [14, -171], [-14, -182], [-44, -186], [-50, -194], [-30, -201], [-6, -206], [18, -222]], false, 6)
function pass(p: Print): void {
  const line = curve([[-330, 0], [-290, -34], [-236, -66], [-196, -112], [-150, -150], [-112, -168], [-72, -214], [-36, -248], [-8, -238], [18, -222], [44, -224], [82, -262], [112, -254], [150, -196], [196, -164], [236, -104], [290, -56], [330, 0]], false, 5)
  p.block(q('#41626a'), line, 0.4)
  p.inside(line, () => {
    p.fill(q('#7f8a78'), curve([[-40, -262], [-58, -206], [-30, -168], [-74, -128], [-42, -84], [-92, -40], [-70, 8], [-360, 8], [-340, -90], [-160, -200]], true, 5), 0)
    p.fill(q('#7f8a78'), curve([[82, -274], [66, -234], [92, -196], [62, -150], [84, -112], [40, -60], [70, 8], [-30, 8], [6, -90], [-6, -170], [22, -226]], true, 5), 0)
    p.fill(q('#30515c'), curve([[128, -262], [112, -206], [146, -160], [122, -112], [160, -66], [140, 8], [360, 8], [320, -120], [200, -220]], true, 5), 0)
    // Cut into the rock on the upper side, held up by a wall on the lower.
    const wide = (i: number): number => 5.6 - (3.4 * i) / PASS.length
    p.fill(q('#24424a'), [...PASS.map(([x, y], i): Pt => [x, y - wide(i) * 0.9]), ...PASS.map(([x, y], i): Pt => [x, y + wide(i) * 1.1]).reverse()], 0)
    p.fill(q('#e9b98d'), [...PASS.map(([x, y], i): Pt => [x, y - wide(i) * 0.34]), ...PASS.map(([x, y], i): Pt => [x, y + wide(i) * 0.36]).reverse()], 0)
    p.wash([[0, MIST + '00'], [1, MIST]], rect(-340, -110, 680, 118, 0), undefined, undefined, 0)
  })
}
/** Everybody goes home, and there is only this one road. */
const headlamps = ({ g, time }: Live): void => {
  for (const [way, colour, glow] of [[1, '#fff6d0', '#ffdf9a'], [-1, '#ff7a55', '#ff8a5a']] as const) for (const [size, much, tone] of [[7, 0.28, glow], [2, 1, colour]] as const) {
    g.fillStyle = tone
    g.globalAlpha = much
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      const t = (((i / 6 + way * time * 0.011 + hash(i + way * 4) * 0.1) % 1) + 1) % 1
      const at = t * (PASS.length - 1)
      const [[a, b], [c, d]] = [PASS[Math.floor(at)]!, PASS[Math.min(PASS.length - 1, Math.floor(at) + 1)]!]
      const [x, y, k] = [a + (c - a) * (at % 1), b + (d - b) * (at % 1) - 1 - way, 1.2 - t * 0.5]
      g.moveTo(x + size * k, y)
      g.arc(x, y, size * k, 0, 7)
    }
    g.fill()
  }
  g.globalAlpha = 1
}

/** Mist in the valley: long, soft, nearly nothing. */
function mist(p: Print): void {
  const r = rng(6)
  for (let i = 0; i < 26; i++) p.lens(-400 + r() * 800, -10 - r() * 46, 200 + r() * 330, 8 + r() * 15, i % 3 ? MIST : HAZE, 0.34)
  p.lens(0, -14, 940, 22, MIST, 0.7)
}

/** Smoke from kitchens, straight up and then to the right, as it does before a cold night. */
const smokes = (places: readonly (readonly [x: number, y: number, k: number])[]) => ({ g, time }: Live): void => {
  g.fillStyle = q('#d9c4bd')
  for (const [n, [x, y, k]] of places.entries()) for (let i = 0; i < 7; i++) {
    const t = (time * 0.09 + i / 7 + n * 0.37) % 1
    g.globalAlpha = 0.4 * Math.min(1, t * 6) * (1 - t)
    g.beginPath()
    g.ellipse(x + (t * t * 26 + Math.sin(time * 0.5 + i + n) * 2.6 * t) * k, y - t * 54 * k, (2 + t * 7) * k, (3 + t * 6) * k, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

// Who lives here ----------------------------------------------------------------------------------

/** A limb with its black edge. */
const limb = (p: Print, line: Path, w: number, colour: string): void => { p.line(line, w + 3.6, C.black).line(line, w, colour) }
const INDIGO = '#2c3358'
const [ROSE, SUN, MOSS, SKYBLUE] = ['#d8487a', '#efb23a', '#5f9a58', '#5aa0b8']

/** Two dots, a line and red cheeks. `look` from -1 to 1 is where it looks. */
function face(p: Print, x: number, y: number, look: number, mouth: 'smile' | 'flat' | 'oh' | 'laugh' = 'smile', old = false): void {
  const m = x + look * 5.2
  p.shape(C.skin, oval(x, y, 12.6, 13.6), 2.1)
  p.fill('#e8876c', oval(m - 6.8, y + 4.4, 3.2, 2.5), 0).fill('#e8876c', oval(m + 6.8, y + 4.4, 3.2, 2.5), 0)
  if (old) p.lines([curve([[m - 6.6, y], [m - 4.4, y - 1.8], [m - 2.2, y]], false, 3), curve([[m + 2.2, y], [m + 4.4, y - 1.8], [m + 6.6, y]], false, 3)], 1.4)
  else p.dot(m - 4.4, y - 0.6, 1.6).dot(m + 4.4, y - 0.6, 1.6)
  if (mouth === 'smile') p.line(curve([[m - 4, y + 6.2], [m, y + 8.4], [m + 4, y + 6.2]], false, 4), 1.5)
  else if (mouth === 'flat') p.line([[m - 3.2, y + 7.2], [m + 3.4, y + 7]], 1.5)
  else if (mouth === 'laugh') p.shape('#7c2a20', curve([[m - 4.4, y + 5], [m, y + 6], [m + 4.4, y + 5], [m, y + 10.4]], true, 4), 1.2)
  else p.fill(C.black, oval(m, y + 7.4, 2.3, 2.8), 0)
}

type Dress = 'mong' | 'mongMan' | 'dao' | 'tay' | 'thai' | 'town'
interface Folk { dress: Dress; look?: number; mouth?: 'smile' | 'flat' | 'oh' | 'laugh'; old?: boolean; left: Path; right: Path; coat?: string; scarf?: string; step?: number; behind?: () => void; front?: () => void }

/** Bands of needlework, seen from two steps away. */
const bands = (p: Print, at: (u: number, v: number) => Pt, rows: readonly (readonly [v: number, tall: number, colour: string])[]): void => {
  for (const [v, tall, colour] of rows) p.fill(colour, [...Array.from({ length: 7 }, (_, i) => at(i / 6, v)), ...Array.from({ length: 7 }, (_, i) => at(1 - i / 6, v + tall))], 0)
}

/** Somebody on their feet, 165 high, in what is worn at home for New Year. The hands are where the arms end. */
function folk(p: Print, b: Folk): void {
  const { dress, look = 0, step = 0 } = b
  const coat = b.coat ?? { mong: INDIGO, mongMan: '#24263c', dao: '#262a48', tay: '#2f4066', thai: '#fbf4e2', town: '#c8593a' }[dress]
  b.behind?.()
  const shoe = (x: number, y = -4): void => { p.shape(C.dark, oval(x, y, 8.4, 4.2), 1.7) }
  shoe(-9 - step * 5)
  shoe(9 + step * 5, -4 - Math.abs(step) * 3)
  if (dress === 'mong') {
    // Black gaiters, and a skirt of hemp with a thousand pleats: indigo with wax drawn on it, red and yellow needlework round the hem.
    p.shape('#1f2134', [[-15 - step * 5, -42], [-3 - step * 5, -42], [-4 - step * 5, -7], [-14 - step * 5, -7]], 1.9).shape('#1f2134', [[3 + step * 5, -42], [15 + step * 5, -42], [14 + step * 5, -8], [4 + step * 5, -8]], 1.9)
    const at = (u: number, v: number): Pt => [(-13 - v * 21) + u * (26 + v * 42), -86 + v * 52 + Math.sin(u * 3.14) * 3 * v]
    const skirt = [at(0, 0), at(0.5, 0), at(1, 0), at(1, 0.5), ...Array.from({ length: 9 }, (_, i) => at(1 - i / 8, 1)), at(0, 0.5)]
    p.fill('#3a5a9c', skirt)
    p.inside(skirt, () => {
      bands(p, at, [[0.42, 0.05, '#dfe6ea'], [0.56, 0.16, '#d8512f'], [0.61, 0.05, SUN], [0.76, 0.07, '#e8759a'], [0.87, 0.05, '#dfe6ea']])
      p.lines(Array.from({ length: 8 }, (_, i): Pt[] => [at((i + 0.5) / 8, 0.12), at((i + 0.5) / 8, 1.02)]), 0.9, '#22335e')
    })
    p.line(skirt, 2.2, C.black, true)
    p.shape('#1f2134', [[-8, -86], [8, -86], [11, -42], [-11, -42]], 1.7).lines([[[-9.6, -50], [9.6, -50]]], 2.4, SUN)
  } else if (dress === 'thai') {
    // A black skirt down to the ankles, straight as a reed.
    p.shape('#1c1c26', curve([[-13, -84], [13, -84], [17, -50], [15, -8], [-15, -8], [-17, -50]], true, 4), 2.2).line([[-15, -14], [15, -14]], 2, ROSE)
  } else {
    const legs = dress === 'town' ? '#4a5a78' : '#23263e'
    const wide = dress === 'mongMan' ? 4 : 0
    p.shape(legs, [[-15, -82], [15, -82], [17 + wide + step * 5, -8 - Math.abs(step) * 3], [2 + step * 5, -8 - Math.abs(step) * 3], [0, -58], [-2 - step * 5, -8], [-17 - wide - step * 5, -8]], 2.2)
    if (dress === 'dao') for (const s of [-1, 1]) p.lines([[[s * 3 + step * s * 5, -20], [s * 16 + step * s * 5, -20]], [[s * 3 + step * s * 5, -14], [s * 16.4 + step * s * 5, -14]]], 2.6, '#e05a34').line([[s * 3 + step * s * 5, -17], [s * 16 + step * s * 5, -17]], 1.4, SUN)
  }
  // Tunics are long with the Dao and the Tày, jackets short with everybody else.
  const long = dress === 'dao' ? -34 : dress === 'tay' ? -26 : -74
  const body = long > -60
    ? curve([[-16, -78], [-18, -104], [-15, -122], [-5, -128], [5, -128], [15, -122], [18, -104], [16, -78], [21, long], [0, long + 3], [-21, long]], true, 4)
    : curve([[-16, long], [-18, -104], [-15, -122], [-5, -128], [5, -128], [15, -122], [18, -104], [16, long], [0, long + 2]], true, 4)
  p.shape(coat, body, 2.4)
  if (dress === 'mong') p.line([[-6, -127], [7, -96], [14, -88]], 5.4, '#e8759a').line([[-6, -127], [7, -96], [14, -88]], 2, SUN).line([[6, -127], [-3, -108]], 4, SKYBLUE).fill(ROSE, rect(-16, -88, 32, 7, 1), 0).line([[-16, -84.5], [16, -84.5]], 1.6, '#dfe6ea')
  if (dress === 'mongMan') p.line([[0, -126], [0, -76]], 1.4).lines([-116, -106, -96, -86].map((y): Pt[] => [[-5, y], [5, y]]), 1.8, '#c9ccd0')
  if (dress === 'dao') {
    // Two rows of red wool balls down the front: that is how you know them from afar.
    p.line([[-5, -127], [-3, -40]], 4.4, '#fbf4e2').line([[5, -127], [3, -40]], 4.4, '#fbf4e2').line([[0, -126], [0, long + 2]], 1.3)
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.shape('#d83a2e', oval(s * 7.4, -119 + i * 9, 4.6, 4.8), 1.1)
    p.fill('#d83a2e', rect(-17, -82, 34, 6, 1), 0)
  }
  if (dress === 'tay') p.line(curve([[4, -126], [13, -116], [16, -100]]), 1.5).shape('#3f7a78', rect(-17, -86, 34, 7, 1), 1.5).line(oval(0, -121, 9, 7, 0.2, 2.94), 2.2, '#dfe3e6')
  if (dress === 'thai') p.lines([-120, -112, -104, -96, -88].map((y): Pt[] => [[-3.4, y], [3.4, y]]), 2, '#a9b2ba').shape('#4f9a68', rect(-15, -82, 30, 7, 1), 1.6)
  if (dress === 'town') p.line([[0, -126], [0, -74]], 1.4)
  p.shape(C.skin, rect(-5, -133, 10, 9, 3), 1.6)
  const [x, y] = [look * 2, -143]
  if (dress !== 'mongMan') p.fill('#1d1614', oval(x - look * 2.4, y - 2, 14.4, 15), 0)
  face(p, x, y, look, b.mouth, b.old)
  const hair = b.old ? '#b9b2aa' : '#1d1614'
  p.fill(hair, curve([[x - 13, y - 2], [x - 12, y - 13], [x, y - 16], [x + 12, y - 13], [x + 13, y - 2], [x + 6 + look * 3, y - 9], [x + look * 5, y - 10], [x - 6 + look * 3, y - 9]], true, 4), 0)
  if (dress === 'mong') {
    // A checked scarf, wound round and round.
    const wrap = curve([[x - 15, y - 4], [x - 19, y - 14], [x - 11, y - 24], [x + 3, y - 26], [x + 16, y - 20], [x + 17, y - 9], [x + 13, y - 4], [x + 5, y - 10], [x - 6, y - 10]], true, 4)
    p.fill(b.scarf ?? '#c9405f', wrap).inside(wrap, () => { p.lines([[[x - 20, y - 8], [x + 12, y - 27]], [[x - 12, y - 4], [x + 20, y - 21]]], 2.4, MOSS).lines([[[x - 14, y - 26], [x + 3, y - 6]], [[x - 1, y - 28], [x + 15, y - 6]]], 1.7, SUN) }).line(wrap, 2.1, C.black, true)
  }
  if (dress === 'mongMan') p.shape('#1b1c2a', curve([[x - 15, y - 7], [x - 18, y - 13], [x - 10, y - 20], [x + 6, y - 20], [x + 17, y - 14], [x + 14, y - 8], [x, y - 10]], true, 4), 2).line([[x, y - 20], [x + 1, y - 23]], 2)
  if (dress === 'dao') {
    p.shape('#cf3a2c', curve([[x - 15, y + 2], [x - 20, y - 12], [x - 14, y - 25], [x, y - 29], [x + 14, y - 25], [x + 20, y - 12], [x + 15, y + 2], [x + 11, y - 8], [x, y - 11], [x - 11, y - 8]], true, 4), 2.1)
    p.lines([curve([[x - 17, y - 14], [x, y - 20], [x + 17, y - 14]]), curve([[x - 13, y - 21], [x, y - 25], [x + 13, y - 21]])], 1.7, SUN)
    for (const [i, s] of [-1, 1].entries()) p.lines([0, 1, 2].map((k): Pt[] => [[x + s * (16 + k * 1.6), y - 4], [x + s * (17 + k * 2), y + 8 + (k + i) % 2 * 3]]), 1.8, '#e8759a')
  }
  if (dress === 'tay') p.shape('#20253f', curve([[x - 14, y + 5], [x - 17, y - 9], [x - 9, y - 19], [x, y - 21], [x + 9, y - 19], [x + 17, y - 9], [x + 14, y + 5], [x + 11, y - 5], [x, y - 12], [x - 11, y - 5]], true, 3), 2)
  if (dress === 'thai') {
    // The piêu: black, with red and green needlework at its ends, one of them thrown over the head.
    p.shape('#1f2030', curve([[x - 14, y], [x - 17, y - 12], [x - 8, y - 22], [x + 8, y - 22], [x + 17, y - 12], [x + 14, y], [x + 10, y - 9], [x - 10, y - 9]], true, 4), 2)
    p.fill('#d8512f', [[x - 13, y - 20], [x + 13, y - 20], [x + 15, y - 14], [x - 15, y - 14]], 0).line([[x - 14, y - 17], [x + 14, y - 17]], 1.5, SUN)
  }
  b.front?.()
  for (const arm of [b.left, b.right]) {
    const way = curve(arm, false, 4)
    limb(p, way, 7.4, coat)
    if (dress === 'mong' || dress === 'dao') {
      const n = way.length
      const cuts = dress === 'mong' ? [[0.4, SKYBLUE], [0.55, '#e8759a'], [0.7, SUN]] as const : [[0.72, '#d83a2e'], [0.84, SUN]] as const
      for (const [t, colour] of cuts) { const i = Math.round(t * (n - 1)); p.line([way[i]!, way[Math.min(n - 1, i + 1)]!], 7.4, colour) }
    }
    const [hx, hy] = arm.at(-1)!
    p.shape(C.skin, oval(hx, hy, 4.4), 1.6)
  }
}

/** The basket everybody carries on their back up here, narrow below and wide above, with whatever the market had. */
function pack(p: Print, x: number, what?: () => void): void {
  what?.()
  p.shape('#c99a55', curve([[x - 23, -134], [x + 21, -136], [x + 12, -80], [x - 11, -78]], true, 2), 2.1)
  p.lines([[[x - 20, -122], [x + 18, -124]], [[x - 17, -108], [x + 15, -110]], [[x - 14, -94], [x + 13, -96]]], 1.3).lines([[[x - 10, -134], [x - 5, -80]], [[x + 4, -135], [x + 3, -80]], [[x + 14, -136], [x + 8, -80]]], 1.1)
  p.line([[x - 23, -134], [x + 21, -136]], 3.6, '#8d6233')
}

/** A piglet, or as much of it as comes out of a basket. It has never seen a goat with a seat of its own. */
function piglet(p: Print, x: number, y: number, awake: boolean, s = 1): void {
  p.at(x, y, () => {
    p.shape('#3a3338', curve([[-15, 14], [-16, -2], [-8, -12], [6, -12], [15, -2], [14, 14]], true, 4), 2)
    p.shape('#3a3338', curve([[-14, -6], [-20, -17], [-7, -12]], true, 3), 1.7).shape('#3a3338', curve([[13, -6], [19, -17], [5, -12]], true, 3), 1.7)
    p.shape('#e8a08a', oval(-4, 4, 7.4, 5.4), 1.7).dot(-6.6, 4, 1.4).dot(-1.4, 4, 1.4)
    if (awake) for (const u of [-9, 6]) p.fill(C.white, oval(u, -3.6, 3.4, 3.6), 0).dot(u - 1.2, -3.4, 1.7)
    else p.lines([curve([[-12, -3], [-9, -1.4], [-6, -3]], false, 3), curve([[4, -3], [7, -1.4], [10, -3]], false, 3)], 1.5, '#d9c9bd')
  }, 0, s)
}

/** A bunch of dong leaves, rolled up and tied: for fifty cakes. */
function leaves(p: Print, x: number, y: number, s = 1, turn = 0): void {
  p.at(x, y, () => {
    for (const [i, a] of [-0.44, 0.4, -0.2, 0.18, 0].entries()) p.at(0, 0, () => {
      p.shape(i % 2 ? '#4f8a4a' : '#3d7446', curve([[-3, 0], [-10, -22], [-7, -46], [0, -58], [7, -46], [10, -22], [3, 0]], true, 4), 1.7).line([[0, -2], [0, -54]], 1.1, '#a7c06a')
    }, a)
    p.line([[-6, -8], [6, -8]], 3.4, '#d9b45c')
  }, turn, s)
}

const market = (after: boolean) => (p: Print): void => {
  const look = after ? -0.9 : 1
  p.at(-50, 0, () => folk(p, { dress: 'mong', look, mouth: after ? 'oh' : 'laugh', left: [[-14, -117], [-22, -102], [-10, -96]], right: after ? [[14, -117], [26, -104], [12, -134]] : [[14, -117], [30, -108], [38, -122]], behind: () => { pack(p, -30, () => piglet(p, -30, -140, after)) } }))
  p.at(48, 0, () => folk(p, { dress: 'dao', look: after ? -0.8 : -1, mouth: 'smile', left: [[-14, -117], [-24, -100], [-14, -86]], right: [[14, -117], [26, -98], [24, -76]], behind: () => { pack(p, 26, () => { leaves(p, 20, -128, 0.86, -0.12); leaves(p, 36, -128, 0.8, 0.2) }) } }))
  // The youngest has got what children get at the last market of the year.
  p.at(102, 0, () => {
    folk(p, { dress: 'town', coat: '#d99a2e', look: after ? -1 : 0.2, mouth: after ? 'oh' : 'smile', left: [[-14, -117], [-30, -112], [-38, -122]], right: [[14, -117], [28, -120], [34, -138]] })
    p.shape('#e8759a', curve([[-15, -148], [-13, -164], [0, -168], [13, -164], [15, -148], [0, -154]], true, 4), 2).shape(C.white, oval(0, -170, 5.4), 1.6)
    p.line(curve([[34, -138], [36, -190], [28, -236]]), 1.2)
    p.shape('#4aa6a0', curve([[28, -236], [8, -254], [6, -280], [28, -296], [50, -280], [48, -254]], true, 5), 2).shape('#4aa6a0', curve([[8, -276], [-8, -292], [-12, -276], [6, -262]], true, 4), 1.8).fill('#bfe4dc', oval(20, -280, 4.4, 7), 0).dot(24, -270, 2).dot(38, -270, 2).line(curve([[26, -262], [31, -259], [36, -262]]), 1.4)
  }, 0, 0.56)
}

/** Six pipes of bamboo through one wooden heart. He dances with it, and never once stops blowing. */
const khen = (pose: 0 | 1) => (p: Print): void => {
  const lift = pose ? 1 : 0
  p.lens(0, 1, 90, 4, '#3a3a34', 0.35)
  p.at(0, 0, () => {
    folk(p, { dress: 'mongMan', look: 0.8, mouth: 'flat', step: lift * 0.9, left: [[-14, -117], [2, -98], [30, -99]], right: [[14, -117], [32, -112], [42, -100]],
      front: () => {
        const pipes = Array.from({ length: 5 }, (_, i): Pt[] => curve([[16 - i * 2, -70 + i * 4], [30 + i * 2, -94 + i * 1.4], [52 + i * 3, -112 + i * 3], [78 + i * 2, -142 + i * 4], [88 - i, -172 + i * 11]]))
        for (const line of pipes) limb(p, line, 3, '#d9a85a')
        p.lines([[[60, -128], [66, -114]], [[74, -148], [84, -138]]], 3, '#5a3520')
        limb(p, [[9, -135], [22, -118], [32, -105]], 3.4, '#8d5230')
        p.shape('#8d5230', curve([[24, -112], [40, -110], [48, -96], [40, -88], [26, -94], [20, -104]], true, 4), 2).line([[26, -104], [42, -94]], 1.4, SUN)
        p.lines([[[88, -170], [96, -178]], [[84, -160], [97, -162]]], 2.4, ROSE)
      } })
  }, pose ? 0.09 : -0.07)
}
/** She has heard this tune before. Last year it was not for her. */
const listener = (after: boolean) => (p: Print): void => {
  p.at(-22, -92, () => {
    const roof = curve([[-54, 0], [-46, -26], [-20, -46], [0, -50], [20, -46], [46, -26], [54, 0], [36, -6], [18, -1], [0, -7], [-18, -1], [-36, -6]], true, 4)
    p.shape('#e8759a', roof, 2.2).inside(roof, () => { p.fill('#c64f7c', [[4, -54], [18, -2], [60, 4], [60, -54]], 0) }).lines([curve([[0, -50], [-14, -28], [-18, -1]]), curve([[0, -50], [14, -28], [18, -1]]), curve([[0, -50], [-34, -30], [-36, -6]]), curve([[0, -50], [34, -30], [36, -6]])], 1.4)
    p.line([[0, -50], [0, -57]], 2.4)
  }, -0.42, 1.16)
  p.line([[-22, -96], [6, -88]], 2.6, '#5a3520')
  folk(p, { dress: 'mong', scarf: '#3f7a9c', look: after ? 0.5 : -0.9, mouth: after ? 'laugh' : 'smile', left: [[-14, -117], [-22, -102], [-8, -92]], right: after ? [[14, -117], [26, -112], [8, -134]] : [[14, -117], [24, -102], [6, -90]] })
}

/** Đánh quay: whose top spins longest. The string is off, now nobody breathes. */
const tops = (pose: 0 | 1 | 2) => (p: Print): void => {
  p.at(-56, 0, () => folk(p, { dress: 'mongMan', look: pose === 2 ? -1 : 0.9, mouth: pose === 2 ? 'oh' : 'laugh', step: 0.5, left: [[-14, -117], [-30, -108], [-34, -92]], right: pose === 1 ? [[14, -117], [36, -128], [56, -146]] : [[14, -117], [34, -100], [52, -90]],
    front: () => { p.line(pose === 1 ? curve([[56, -146], [84, -150], [76, -120], [100, -96], [112, -40]]) : curve([[52, -90], [74, -92], [70, -66], [92, -50], [108, -18]]), 1.6, '#e9dcb8') } }), 0, 0.72)
  p.at(66, 0, () => folk(p, { dress: 'town', coat: '#4f8f6a', look: pose === 2 ? -0.9 : -0.6, mouth: 'oh', left: pose === 1 ? [[-14, -117], [-28, -124], [-26, -142]] : [[-14, -117], [-26, -102], [-12, -96]], right: pose === 1 ? [[14, -117], [28, -124], [26, -142]] : [[14, -117], [26, -102], [12, -96]] }), 0, 0.62)
}
const spinning = ({ g, time }: Live): void => {
  const [x, lean] = [Math.sin(time * 0.9) * 5, Math.sin(time * 5.1) * 0.12]
  g.save()
  g.translate(x, -2)
  g.rotate(lean)
  g.lineWidth = 2
  g.strokeStyle = C.black
  g.fillStyle = '#b5703a'
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(-13, -11, -11, -20)
  g.quadraticCurveTo(0, -26, 11, -20)
  g.quadraticCurveTo(13, -11, 0, 0)
  g.fill()
  g.stroke()
  g.strokeStyle = '#efc060'
  g.beginPath()
  for (const y of [-18, -13]) { g.moveTo(-10 + Math.sin(time * 30 + y) * 3, y); g.quadraticCurveTo(0, y + 4, 10 + Math.sin(time * 26 + y) * 2, y) }
  g.stroke()
  g.restore()
  g.strokeStyle = '#fff6e0'
  g.lineWidth = 1.4
  g.beginPath()
  for (const [k, r] of [[0, 20], [2.4, 26], [4.4, 23]] as const) { g.moveTo(x + Math.cos(time * 9 + k) * r, -10 + Math.sin(time * 9 + k) * 4); g.ellipse(x, -10, r, 4, 0, time * 9 + k, time * 9 + k + 1.1) }
  g.stroke()
}

// Trees in blossom ----------------------------------------------------------------------------------

/** A wild peach or a plum: black crooked wood with moss on it, no leaf yet, and blossom wherever there is room for it. */
function blossoming(p: Print, h: number, tones: readonly string[], seed: number, lean = 0): void {
  const r = rng(seed * 17 + 3)
  const tips: [number, number, number][] = []
  const wood: [Pt[], number][] = []
  const grow = (x: number, y: number, a: number, long: number, w: number, deep: number): void => {
    const bend = (r() - 0.5) * 0.9
    const mid: Pt = [x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5]
    const end: Pt = [mid[0] + Math.cos(a + bend) * long * 0.5, mid[1] + Math.sin(a + bend) * long * 0.5]
    wood.push([curve([[x, y], mid, end], false, 4), w])
    if (deep < 3) for (const [i, turn] of (deep ? [-0.55, 0.42] : [-0.75, 0.08, 0.8]).entries()) grow(end[0], end[1], a + bend * 0.5 + turn + (r() - 0.5) * 0.3, long * (0.66 + r() * 0.16), w * (i === 1 ? 0.7 : 0.6), deep + 1)
    if (deep > 0) for (let i = 0; i < 3; i++) { const t = 0.35 + r() * 0.75; tips.push([x + (end[0] - x) * t + (r() - 0.5) * h * 0.06, y + (end[1] - y) * t + (r() - 0.5) * h * 0.05, h * (0.03 + r() * 0.03) * (deep > 1 ? 1.15 : 0.8)]) }
  }
  grow(0, 2, -Math.PI / 2 + lean, h * 0.36, h * 0.062, 0)
  for (const [path, w] of wood) p.line(path, w + 3.6, C.black)
  for (const [path, w] of wood) p.line(path, w, '#5a4038')
  for (const [path, w] of wood) if (w > 5) p.line(path.map(([x, y]): Pt => [x - w * 0.26, y]), w * 0.24, '#9a8a5c')
  const clump = (k: number, dx: number, dy: number, part: (i: number) => boolean): Pt[] => many(tips.filter((_, i) => part(i)).flatMap(([x, y, s], i) => Array.from({ length: 4 }, (_, j): Pt[] => { const a = j * 1.57 + i; return oval(x + Math.cos(a) * s * 0.62 + dx * s, y + Math.sin(a) * s * 0.5 + dy * s, s * k * (0.62 + hash(i * 4 + j) * 0.2)) })))
  p.fill(blend(C.black, tones[0]!, 0.3), clump(1.12, 0.05, 0.07, () => true), 0).fill(tones[0]!, clump(1, 0.05, 0.08, () => true), 0).fill(tones[1]!, clump(0.92, -0.08, -0.1, () => true), 0).fill(tones[2]!, clump(0.62, -0.3, -0.34, () => true), 0)
  for (const [i, [x, y, s]] of tips.entries()) {
    if (hash(i + seed) < 0.62) {
      // Here and there one of them so near that its petals can be counted.
      const [a, b] = [x + (hash(i * 3) - 0.6) * s * 1.5, y + (hash(i * 7) - 0.65) * s * 1.2]
      p.fill(tones[3]!, many([0, 1, 2, 3, 4].map((k) => oval(a + Math.cos(k * 1.257 + i) * 2.7, b + Math.sin(k * 1.257 + i) * 2.7, 2.1))), 0).dot(a, b, 1.3, tones[0]!)
    }
    if (i % 5 === 0) p.line(curve([[x + s * 0.5, y - s * 0.6], [x + s * 0.9, y - s], [x + s * 1.3, y - s * 1.1]]), 2.2, '#8aa04e')
  }
}

// Houses ----------------------------------------------------------------------------------------------

/** A Tày house on stilts: a roof of palm leaves like a hat pulled down low, and under the floor everything that a family owns. */
function stilt(p: Print): void {
  const ink = '#241d28'
  const [wall, shade, post] = ['#a8764c', '#6d4a40', '#5d4238']
  // Under the floor: firewood, a plough, a motorbike under a cloth, and dark.
  p.fill('#3a3038', rect(-96, -50, 192, 50, 0), 0)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) p.shape('#b08a5c', oval(-84 + i * 8 + row * 4, -4 - row * 7, 4, 3.8), 1).dot(-84 + i * 8 + row * 4, -4 - row * 7, 1.2, '#7a5638')
  p.shape('#6f8f8a', curve([[24, -2], [28, -22], [46, -28], [68, -24], [76, -4]], true, 4), 1.3)
  for (const x of [-94, -52, -8, 40, 92]) p.shape(post, rect(x - 3, -52, 6, 53, 1), 1.3)
  // The floor, a verandah on the left where the stairs arrive, the walls and the light in them.
  p.shape(wall, rect(-82, -96, 174, 42, 0), 1.4).fill(shade, [[44, -96], [92, -96], [92, -54], [52, -54]], 0)
  p.lines(Array.from({ length: 14 }, (_, i): Pt[] => [[-74 + i * 12, -95], [-74 + i * 12, -55]]), 0.7, ink)
  for (const [x, w] of [[-58, 22], [-14, 24], [34, 20]] as const) p.shape('#ffdf92', rect(x, -90, w, x === -14 ? 36 : 24, 0), 1.3, ink).line([[x + w / 2, -90], [x + w / 2, x === -14 ? -55 : -67]], 0.9, ink)
  // Grandfather, in the doorway, with the kettle.
  p.fill('#33405e', curve([[-8, -55], [-9, -66], [-3, -72], [4, -66], [4, -55]], true, 3), 0).fill('#b5835e', oval(-2.6, -76, 4), 0).fill('#efe6d6', curve([[-7, -77], [-3, -81], [2, -77], [-2, -78]], true, 3), 0)
  p.shape('#c99a55', rect(-108, -56, 212, 6, 1), 1.4).line([[-108, -76], [-80, -76]], 2.4, post).lines([[-106, -56, -78], [-94, -56, -78]].map(([x, a, b]): Pt[] => [[x!, a!], [x!, b!]]), 2, post)
  for (let i = 0; i < 7; i++) p.line([[-132 + i * 4, -4 - i * 8], [-118 + i * 4, -5 - i * 8]], 2.6, '#c99a55')
  p.line([[-134, 0], [-106, -56]], 2.4, post).line([[-119, 0], [-92, -54]], 2.4, post)
  // Maize under the eaves, washing, and the roof.
  p.fill('#e0a22e', many(Array.from({ length: 12 }, (_, i) => oval(-70 + i * 5, -96, 2.2, 5))), 0)
  const roof = curve([[-124, -84], [-104, -98], [-82, -128], [-66, -150], [-20, -153], [28, -153], [72, -150], [92, -126], [112, -98], [130, -84], [62, -92], [0, -94], [-66, -92]], true, 4)
  p.fill('#7d6a58', roof, 0).inside(roof, () => {
    p.fill('#55494c', curve([[56, -160], [50, -130], [70, -112], [64, -80], [140, -76], [120, -160]], true, 4), 0).fill('#a8906c', curve([[-66, -152], [-90, -122], [-112, -94], [-84, -104], [-58, -130], [-30, -146], [40, -152]], true, 4), 0)
    p.lines(Array.from({ length: 4 }, (_, i): Pt[] => curve([[-116 + i * 11, -92 - i * 14], [0, -99 - i * 14], [118 - i * 9, -92 - i * 14]])), 1, '#4a3d42')
    p.lines(Array.from({ length: 22 }, (_, i): Pt[] => [[-96 + i * 9.4, -100 - (i % 3) * 14], [-98 + i * 9.6, -94 - (i % 3) * 14]]), 0.8, '#4a3d42')
  }).line(roof, 1.6, ink, true).shape('#8f7a60', curve([[-70, -149], [-64, -156], [70, -156], [76, -149], [0, -152]], true, 3), 1.3)
}

/** Walls of rammed earth as thick as an arm is long, a roof of tiles like fish scales, stones piled up round the yard, and a year's maize to dry. */
function earthHouse(p: Print): void {
  p.fill('#d09a5a', rect(-150, -150, 300, 152, 1))
  const wall = rect(-150, -150, 300, 152, 1)
  p.inside(wall, () => {
    p.fill('#a8704a', curve([[104, -156], [92, -110], [110, -70], [96, -30], [108, 6], [160, 6], [160, -156]], true, 4), 0)
    p.lines([-118, -84, -50, -18].map((y, i): Pt[] => curve([[-150, y], [-60, y + (i % 2 ? 2 : -2)], [40, y], [150, y + 2]])), 1.2, '#94603c')
    for (let i = 0; i < 26; i++) p.lens(-140 + hash(i) * 280, -140 + hash(i + 40) * 134, 12 + hash(i + 9) * 16, 1.6, i % 2 ? '#b87f4c' : '#e6b878', 0.8)
  }).line(wall, 2.4, C.black, true)
  // The door is open, the fire is on. The papers on the doorposts are for the spirit of the house.
  p.shape('#5a3a2c', rect(-34, -128, 68, 128, 1), 2.4).fill('#ffd27a', rect(-26, -120, 52, 118, 0), 0).fill('#f0913f', curve([[-26, 0], [-26, -34], [-8, -52], [8, -40], [26, -50], [26, 0]], true, 4), 0)
  p.shape('#8a5a3a', [[-26, -120], [-46, -126], [-46, 0], [-26, -2]], 2).lines([[[-36, -122], [-36, -2]]], 1.2)
  p.shape('#3a2e30', curve([[-14, -34], [14, -34], [12, -14], [-12, -14]], true, 3), 1.8).lines([[[-12, -14], [-14, 0]], [[12, -14], [14, 0]]], 2.6)
  for (const [x, y] of [[-41, -104], [-41, -78], [41, -100], [41, -76]] as const) p.shape('#e0522f', rect(x - 6, y - 8, 12, 17, 0.6), 1.3).shape(SUN, rect(x - 3, y - 4, 6, 8, 0.4), 0.8)
  p.shape('#5a3a2c', rect(72, -112, 34, 32, 1), 2.1).fill('#ffd27a', rect(76, -108, 26, 24, 0), 0).lines([[[82, -108], [82, -84]], [[89, -108], [89, -84]], [[96, -108], [96, -84]]], 1.6)
  // Maize, plaited by its leaves, all along the beam.
  p.shape('#6d4630', rect(-160, -166, 320, 9, 1), 2)
  for (let i = 0; i < 25; i++) {
    const x = -148 + i * 12.3
    if (Math.abs(x) < 22) continue
    p.shape(i % 5 === 2 ? '#c9582f' : i % 2 ? '#efb23a' : '#dc9a2a', curve([[x - 4.6, -156], [x + 4.6, -156], [x + 6, -140], [x + 0.6, -124 - (i % 3) * 4], [x - 5.4, -140]], true, 3), 1.5)
    p.dot(x - 1.6, -146, 1, '#fbe3a0').dot(x + 1.8, -140, 1, '#fbe3a0')
  }
  const roof: Pt[] = [[-186, -160], [-142, -226], [142, -226], [186, -160]]
  p.fill('#6f666a', roof).inside(roof, () => {
    p.fill('#4c4752', curve([[84, -232], [96, -204], [84, -180], [102, -154], [200, -150], [180, -232]], true, 4), 0)
    for (let row = 0; row < 6; row++) p.lines(Array.from({ length: 31 }, (_, i): Pt[] => { const [x, y] = [-186 + i * 12.6 + (row % 2) * 6.3, -218 + row * 11]; return curve([[x - 6.3, y - 3], [x, y + 3.4], [x + 6.3, y - 3]], false, 3) }), 1.3)
    p.lines([[-120, -214, -96], [-76, -203, -48], [-154, -181, -126], [-36, -192, -12]].map(([x, y, b]): Pt[] => [[x!, y!], [b!, y!]]), 2, '#a59a90')
  }).line(roof, 2.5, C.black, true).shape('#5a535a', curve([[-150, -224], [-146, -234], [146, -234], [150, -224], [0, -228]], true, 3), 2.1)
  // Closed for New Year. That does not mean you may not come in.
  p.line([[-128, -118], [-128, -102]], 1.4).line([[-66, -118], [-66, -102]], 1.4)
  p.shape('#8a5a34', rect(-144, -104, 94, 58, 2), 2.2).text('HOMESTAY', -97, -91, 16, '#fbf4e2').text('NGHỈ TẾT.', -97, -74.6, 11.6, SUN).text('VÀO CHƠI THÌ ĐƯỢC', -97, -60, 9.6, SUN)
}

/** A wall of stones without any mortar: every family in the karst has one. */
function fence(p: Print): void {
  const r = rng(9)
  p.fill('#4b4f56', curve([[-146, 2], [-142, -40], [-70, -46], [10, -42], [86, -47], [142, -40], [146, 2]], true, 3), 0)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const [x, y, w] = [-128 + i * 32 + (row % 2) * 12 + r() * 6, -7 - row * 14.5 + r() * 2, 17 + r() * 4]
    const stone = curve([[x - w, y + 5], [x - w * 0.9, y - 5], [x - w * 0.2, y - 8], [x + w * 0.8, y - 6], [x + w, y + 4], [x + w * 0.2, y + 7]], true, 3)
    p.shape('#8f9494', stone, 1.9).inside(stone, () => { p.fill('#b9b7a9', oval(x - w * 0.34, y - 5, w * 0.7, 4), 0).fill('#687074', [[x + w * 0.4, y - 9], [x + w * 1.2, y - 9], [x + w * 1.2, y + 9], [x + w * 0.2, y + 9]], 0) }).line(stone, 1.8, C.black, true)
  }
}

/** Grandmother, seventy-eight, does not see why anybody else should split the wood. */
const granny = (pose: 0 | 1 | 2) => (p: Print): void => {
  p.shape('#8a5f3c', curve([[22, 0], [24, -26], [48, -28], [52, 0]], true, 2), 2).shape('#d9b07a', oval(37, -27, 13, 4.6), 1.6)
  if (pose !== 1) p.shape('#c99a62', curve([[31, -28], [32, -52], [43, -53], [44, -29]], true, 2), 1.8)
  else p.shape('#c99a62', [[22, -28], [12, -48], [19, -52], [31, -30]], 1.8).shape('#c99a62', [[44, -29], [58, -46], [64, -40], [51, -26]], 1.8)
  for (const [x, y, a] of [[70, -4, 0.3], [82, -5, -0.2], [76, -12, 0.1], [-44, -4, 0.5]] as const) p.at(x, y, () => p.shape('#d9b07a', rect(-13, -4, 26, 8, 2), 1.7), a)
  const axe = (x: number, y: number, a: number): void => { p.at(x, y, () => p.line([[0, 0], [46, 0]], 5.4).line([[0, 0], [46, 0]], 2.8, '#b5834e').shape('#a9b2b4', curve([[38, -3], [50, -3], [56, 12], [36, 11]], true, 2), 1.8), a) }
  p.at(-8, 0, () => folk(p, { dress: 'mong', scarf: '#5a5f8c', old: true, look: pose === 2 ? -0.9 : 0.8, mouth: pose === 2 ? 'oh' : 'flat', step: 0.7,
    left: pose === 0 ? [[-14, -117], [-22, -140], [-10, -164]] : pose === 1 ? [[-14, -117], [4, -92], [26, -76]] : [[-14, -117], [-24, -100], [-10, -84]],
    right: pose === 0 ? [[14, -117], [20, -142], [2, -166]] : pose === 1 ? [[14, -117], [30, -98], [34, -72]] : [[14, -117], [26, -100], [22, -82]],
    front: () => pose === 0 ? axe(-2, -164, -2.5) : pose === 1 ? axe(28, -76, 0.72) : axe(20, -82, 1.4) }), pose === 1 ? 0.1 : 0)
}

/** Five colours of sticky rice, all of them out of leaves and roots. */
function xoi(p: Print): void {
  for (const x of [-82, 82]) p.line([[x, 0], [x, -192]], 7).line([[x, 0], [x, -192]], 4, '#b9a45c').lines([-40, -86, -132].map((y): Pt[] => [[x - 3, y], [x + 3, y]]), 1.3)
  p.shape('#b88f58', curve([[-112, -184], [-88, -214], [88, -214], [112, -184], [60, -188], [0, -184], [-60, -188]], true, 3), 2.3).lines(Array.from({ length: 15 }, (_, i): Pt[] => [[-84 + i * 12, -211], [-98 + i * 14, -188]]), 1.1)
  p.at(0, 0, () => folk(p, { dress: 'tay', look: -0.6, left: [[-14, -117], [-28, -104], [-34, -88]], right: [[14, -117], [26, -104], [30, -90]] }))
  p.shape('#8d5f3a', rect(-92, -76, 184, 8, 1), 2.1).line([[-80, -68], [-84, 0]], 6).line([[-80, -68], [-84, 0]], 3, '#8d5f3a').line([[80, -68], [84, 0]], 6).line([[80, -68], [84, 0]], 3, '#8d5f3a')
  p.shape('#d9b45c', oval(-26, -80, 60, 9), 2).fill('#4f8a4a', oval(-26, -82, 52, 6.4), 0)
  for (const [x, c, l] of [[-64, '#8a3f7a', '#b56aa0'], [-45, '#e0a92e', '#f6d168'], [-26, '#c23f34', '#e8745c'], [-7, '#fbf4e2', '#fffdf6'], [12, '#4f8a4a', '#86b85e']] as const) p.shape(c, curve([[x - 11, -82], [x - 8, -95], [x, -101], [x + 8, -95], [x + 11, -82], [x, -79]], true, 4), 1.6).fill(l, oval(x - 3, -94, 4, 3.4), 0)
  p.shape('#c99a55', curve([[44, -76], [48, -112], [76, -112], [80, -76]], true, 2), 2).lines([[[46, -88], [78, -88]], [[47, -100], [77, -100]]], 1.3).shape('#a9784a', oval(62, -112, 16, 4.6), 1.6)
  p.line([[-60, -212], [-60, -226]], 4).line([[60, -212], [60, -226]], 4).shape('#fbf4e2', rect(-84, -258, 168, 38, 2), 2.3).line(rect(-79, -253, 158, 28, 1), 1.3, '#c23f34', true).text('XÔI NGŨ SẮC', 0, -237.4, 26, '#a5341f')
}

/** His motorbike has a tree on it. The other passenger lies in a basket and had its eyes shut, until now. */
function homeward(p: Print): void {
  const bike = '#3f7f8c'
  // The branch first: it is two metres wide, and he has tied it on with everything he had.
  p.at(-52, -58, () => blossoming(p, 196, PEACH, 5, -0.34))
  for (const x of [-50, 46]) p.shape(C.dark, oval(x, -26, 26), 2.3).shape('#d9cdb4', oval(x, -26, 18), 1.7).lines(Array.from({ length: 8 }, (_, i): Pt[] => [[x, -26], [x + Math.cos(i * 0.785 + 0.3) * 17.4, -26 + Math.sin(i * 0.785 + 0.3) * 17.4]]), 1.1).shape(C.grey, oval(x, -26, 5), 1.6)
  p.shape(C.grey, curve([[-20, -30], [4, -38], [20, -28], [16, -12], [-14, -12]], true, 4), 2).line(curve([[-10, -12], [-44, -10], [-78, -14]]), 6).line(curve([[-10, -12], [-44, -10], [-78, -14]]), 3, C.grey)
  p.shape(bike, curve([[-76, -44], [-58, -60], [-32, -58], [-12, -48], [12, -46], [30, -78], [39, -76], [26, -28], [2, -32], [-26, -38], [-40, -48], [-56, -48], [-72, -36]], true, 5), 2.2)
  p.line([[34, -80], [47, -26]], 6).line([[34, -80], [47, -26]], 3, C.grey).shape(bike, curve([[22, -38], [36, -56], [60, -54], [74, -34], [58, -45], [38, -45]], true, 4), 2)
  p.shape(C.white, curve([[26, -78], [36, -82], [41, -64], [28, -34], [17, -34]], true, 4), 2).shape(SUN, oval(41, -80, 6, 6.6), 1.8).shape(C.dark, curve([[-58, -64], [-48, -70], [-10, -67], [6, -60], [-2, -56], [-52, -56]], true, 4), 2)
  // The basket for the pig is round and long, and tied across.
  p.shape('#c99a55', curve([[-98, -84], [-90, -100], [-44, -102], [-36, -84], [-44, -66], [-90, -66]], true, 4), 2.2).lines([-86, -74, -62, -50].map((x): Pt[] => curve([[x, -101], [x + 4, -84], [x, -66]])), 1.2).lines([[[-96, -90], [-38, -91]], [[-96, -77], [-38, -76]]], 1.1)
  // He, helmet on, one foot on the ground.
  p.shape('#23263e', curve([[-24, -66], [4, -70], [26, -60], [22, -30], [16, -6], [4, -7], [8, -36], [-4, -48], [-24, -50]], true, 4), 2.2).shape(C.dark, curve([[2, -9], [16, -8], [27, -2], [2, 1]], true, 3), 1.7)
  p.shape('#24263c', curve([[-22, -60], [-22, -96], [-12, -116], [4, -118], [12, -104], [10, -62]], true, 5), 2.3)
  p.shape(C.skin, oval(-2, -131, 12.4, 13), 2)
  const l = 0.9
  p.dot(-2 + l * 5 - 4, -132, 1.6).dot(-2 + l * 5 + 4.4, -132, 1.6).line(curve([[-5 + l * 5, -125], [-2 + l * 5, -123], [2 + l * 5, -125]], false, 3), 1.5)
  p.shape('#efe6d0', curve([[-17, -132], [-17, -146], [-6, -153], [6, -152], [14, -143], [14, -134], [-2, -138]], true, 4), 2.2).line([[-17, -136], [14, -137]], 2.2, '#c8402a')
  limb(p, curve([[2, -108], [18, -92], [37, -88]]), 7.4, '#24263c')
  p.shape(C.skin, oval(38, -88, 4.4), 1.6)
  p.shape(C.white, rect(-90, -56, 22, 15, 1.4), 1.7).text('TẾT', -79, -48, 9, C.black)
}

// The game in the field ---------------------------------------------------------------------------

/** Ném còn: a ring on a bamboo as high as a house, red paper on one side and yellow on the other. Whoever throws the ball through it brings rain for the rice. */
function conPole(p: Print): void {
  const top: Pt = [5, -292]
  p.line(curve([[0, 0], [-3, -120], [1, -230], [6, -330], [16, -352]]), 4.4, '#3a3a34').line(curve([[0, 0], [-3, -120], [1, -230], [6, -330], [16, -352]]), 2.6, '#a9b060')
  p.lines(Array.from({ length: 5 }, (_, i): Pt[] => curve([[14 - i * 1.6, -350 + i * 5], [24 + i * 3, -358 + i * 6], [34, -350 + i * 9]])), 2, '#6f8f4e')
  for (const [dx, colour] of [[-17, '#d8512f'], [-10, SUN], [18, '#4f9a68'], [25, ROSE]] as const) p.line(curve([[top[0], top[1] - 20], [top[0] + dx * 0.7, top[1] + 4], [top[0] + dx, top[1] + 46]]), 1.8, colour)
  p.shape('#d8512f', oval(top[0], top[1], 19, 20), 1.8).shape('#eebe92', oval(top[0], top[1], 11.4, 12), 1.5)
  const crowd = [[-104, 'thai', -0.6, 0.42], [-82, 'tay', 1, 0.42], [-60, 'thai', 1, 0.42], [70, 'mongMan', -1, 0.44], [90, 'town', -1, 0.4], [112, 'dao', -0.8, 0.42]] as const
  for (const [i, [x, dress, look, s]] of crowd.entries()) p.at(x, 0, () => folk(p, { dress, look, mouth: i % 2 ? 'laugh' : 'oh', left: i % 3 === 1 ? [[-14, -117], [-24, -128], [-20, -148]] : [[-14, -117], [-24, -100], [-14, -88]], right: i % 3 ? [[14, -117], [26, -128], [22, -150]] : [[14, -117], [24, -100], [18, -84]] }), 0, s)
}
/** The ball has a tail of five colours. It goes up on the left, through the ring, and somebody on the right has to catch it. */
const conBall = ({ g, time }: Live): void => {
  const t = (time * 0.42) % 1.5
  if (t > 1) return
  const at = (u: number): Pt => [-58 + u * 128, -66 - Math.sin(u * Math.PI) * 226 - (u - 0.5) * 6]
  for (const [i, colour] of [ROSE, SUN, '#4f9a68', SKYBLUE].entries()) {
    g.strokeStyle = colour
    g.lineWidth = 1.7
    g.beginPath()
    for (let k = 0; k < 6; k++) { const [x, y] = at(Math.max(0, t - k * 0.016 - 0.01)); g[k ? 'lineTo' : 'moveTo'](x + Math.sin(time * 9 + k + i) * k * 0.7, y + i * 0.9) }
    g.stroke()
  }
  const [x, y] = at(t)
  g.fillStyle = '#d8512f'
  g.strokeStyle = C.black
  g.lineWidth = 1.2
  g.beginPath()
  g.arc(x, y, 4.6, 0, 7)
  g.fill()
  g.stroke()
}

// In the stream -----------------------------------------------------------------------------------

const [ROCK, ROCKLIT, ROCKDARK] = ['#8b8f8c', '#bdb6a4', '#55626a']
/** The edge of a field: grass on the lip, then the wall of mud down to the next field. Between two of them stands water, and in it the mountain on its head. */
const dyke = (seed: number): Cut => ({
  w: 880, h: 34, under: 44, sharp: 0.8,
  draw(p) {
    const r = rng(seed)
    const N = 56
    const mid = (u: number): number => Math.sin(u * 5.2 + seed) * 9 + Math.sin(u * 11 + seed * 2) * 4
    const thick = (u: number): number => Math.min(1, (0.5 - Math.abs(u)) * 5) ** 0.7
    const rim = Array.from({ length: N + 1 }, (_, i): Pt => { const u = i / N - 0.5; return [u * 870, mid(u) - 9 * thick(u)] })
    const sole = Array.from({ length: N + 1 }, (_, i): Pt => { const u = i / N - 0.5; return [u * 870, mid(u) + (20 + Math.sin(u * 17 + seed) * 4) * thick(u)] })
    const all = [...rim, ...sole.slice().reverse()]
    p.wash([[0, '#6f8a50'], [0.36, '#566f48'], [0.6, '#5d4a3a'], [1, '#33302e']], all, [0, -14], [0, 26], 0.3)
    p.inside(all, () => {
      p.line(rim.map(([x, y]): Pt => [x, y + 3.4]), 4.4, '#a9ad62')
      for (let i = 0; i < 34; i++) { const [x, y] = rim[2 + Math.floor(r() * (N - 4))]!; p.line(curve([[x, y + 12], [x + (r() - 0.5) * 8, y + 18], [x + (r() - 0.5) * 10, y + 24]]), 1.6, i % 2 ? '#40392f' : '#7d6a4c') }
    })
    p.line(sole, 2.1).line(rim, 1.7)
    for (let i = 0; i < 15; i++) {
      const [x, y] = rim[3 + Math.floor(r() * (N - 6))]!
      const h = 9 + r() * 12
      p.lines([-7, -2, 3, 8].map((d): Pt[] => curve([[x + d * 0.4, y + 3], [x + d * 0.7, y - h * 0.5], [x + d * (1.1 + r() * 0.5), y - h * (0.8 + r() * 0.3)]], false, 3)), 2.2, i % 3 ? '#4d6a42' : '#9aa65a')
    }
    // Wild mustard, sown by nobody.
    for (let i = 0; i < 4; i++) { const [x, y] = rim[8 + i * 12 + Math.floor(r() * 5)]!; for (let k = 0; k < 4; k++) { const [a, b] = [x + k * 6 - 9, y - 11 - r() * 11]; p.line([[a * 0.5 + x * 0.5, y + 2], [a, b]], 1.3, '#4d6a42').dot(a, b, 3.1, '#c98a2b').dot(a - 0.5, b - 0.6, 2.4, '#f0cc58') } }
  },
})
/** Stones the water goes round. */
function boulder(p: Print, x: number, y: number, w: number, h: number, seed = 1): void {
  const r = rng(seed * 7 + 1)
  const out = curve([[x - w / 2, y + 2], [x - w * 0.46, y - h * (0.5 + r() * 0.2)], [x - w * 0.16, y - h], [x + w * 0.22, y - h * (0.86 + r() * 0.12)], [x + w * 0.47, y - h * 0.46], [x + w / 2, y + 2]], true, 4)
  p.fill('#fff0dc', curve([[x - w * 0.62, y + 3], [x - w * 0.3, y - 1], [x + w * 0.3, y - 1], [x + w * 0.64, y + 3], [x, y + 6]], true, 4), 0)
  p.fill(ROCK, out, 0).inside(out, () => {
    p.fill(ROCKLIT, curve([[x - w * 0.5, y - h * 0.3], [x - w * 0.4, y - h * 0.8], [x, y - h * 1.1], [x + w * 0.2, y - h], [x - w * 0.02, y - h * 0.7], [x - w * 0.28, y - h * 0.36]], true, 4), 0)
      .fill(ROCKDARK, curve([[x + w * 0.24, y - h * 1.1], [x + w * 0.18, y - h * 0.6], [x + w * 0.3, y - h * 0.3], [x + w * 0.16, y + 4], [x + w * 0.6, y + 4], [x + w * 0.6, y - h]], true, 4), 0)
      .fill('#6f8a52', curve([[x - w * 0.24, y - h * 1.1], [x + w * 0.1, y - h * 1.1], [x + w * 0.06, y - h * 0.86], [x - w * 0.12, y - h * 0.8]], true, 3), 0)
  }).line(out, 2.2, C.black, true)
}

/** The water does the work: it fills the spoon at one end until it is too heavy, and at the other end the pestle comes down on the rice. All night long. */
const mill = (pose: 0 | 1 | 2) => (p: Print): void => {
  boulder(p, -124, 2, 70, 30, 3)
  boulder(p, 104, 4, 150, 22, 5)
  // Bamboo brings the water.
  p.line([[-196, -92], [-108, -76]], 9).line([[-196, -92], [-108, -76]], 5.6, '#9aa858').lines([[[-172, -91], [-171, -84]], [[-140, -85], [-139, -78]]], 1.5)
  p.line([[-160, -84], [-160, 2]], 5).line([[-160, -84], [-160, 2]], 2.6, '#7a5a40')
  for (const x of [16, 150]) p.line([[x, 0], [x, -84]], 6.4).line([[x, 0], [x, -84]], 3.6, '#8d6a48')
  p.shape('#a9784a', curve([[74, 0], [78, -24], [116, -24], [120, 0]], true, 3), 2.1).shape('#fbf4e2', oval(97, -24, 18, 4), 1.6)
  const lean = pose === 1 ? -0.2 : 0
  p.at(-22, -38, () => {
    p.shape('#8d6a48', curve([[-98, -8], [-40, -9], [40, -6], [128, -5], [128, 5], [40, 6], [-36, 11], [-92, 11], [-102, 2]], true, 3), 2.2)
    p.fill(pose === 1 ? '#5a4034' : '#cfe0dc', curve([[-94, -6], [-52, -7], [-50, -1], [-92, 0]], true, 3), 0).line(curve([[-94, -6], [-52, -7], [-50, -1], [-92, 0]], true, 3), 1.5, C.black, true)
    p.at(119, 0, () => p.shape('#b5834e', rect(-5, -4, 10, 34, 2), 2), 0)
  }, lean)
  p.line([[-22, 0], [-22, -44]], 7).line([[-22, 0], [-22, -44]], 4, '#6d4a34').shape('#c99a55', oval(-22, -38, 5), 1.6)
  const fall = pose === 1 ? 8 : -44
  p.fill('#e6f0ea', curve([[-109, -78], [-103, -78], [-100, -60], [-98, fall], [-108, fall], [-109, -60]], true, 3), 0)
  if (pose === 1) p.fill('#e6f0ea', curve([[-116, -20], [-108, -22], [-104, 0], [-126, 4]], true, 3), 0).lens(-112, 4, 74, 6, '#fff6e8')
  if (pose === 2) p.lines([[[78, -32], [68, -44]], [[97, -34], [97, -50]], [[114, -32], [126, -44]]], 2, '#fbf4e2')
  // Its roof is no larger than it has to be.
  p.shape('#a8875a', curve([[-8, -78], [22, -106], [146, -106], [176, -78], [120, -82], [84, -78], [40, -82]], true, 3), 2.2).lines(Array.from({ length: 13 }, (_, i): Pt[] => [[26 + i * 10, -103], [8 + i * 13, -82]]), 1.1)
  // The hen lives off what jumps out of the mortar.
  p.at(54, 0, () => {
    const up = pose === 2 ? -6 : 0
    p.lines([[[-3, -8 + up], [-3, 0 + up * 0.4]], [[3, -8 + up], [4, 0 + up * 0.4]]], 1.8, C.ochre).shape('#b5562b', curve([[-16, -24 + up], [-8, -12 + up], [6, -10 + up], [12, -22 + up], [8, -30 + up], [-2, -22 + up]], true, 4), 1.9)
      .shape('#b5562b', oval(10, -31 + up, 5.4), 1.7).fill(SUN, [[14.6, -32 + up], [21, -30 + up], [14.6, -28 + up]], 0).fill('#d8402c', curve([[7, -35 + up], [9, -40 + up], [12, -37 + up], [14, -39 + up], [14, -34 + up]], true, 3), 0).dot(11.6, -32 + up, 1.2)
  })
}

/** Somebody crouching at the edge of the water. */
function crouching(p: Print, dress: 'tay' | 'child', look: number, mouth: 'smile' | 'oh' | 'laugh', hands: readonly [Path, Path], front: () => void): void {
  const coat = dress === 'tay' ? '#2f4066' : '#e0a13a'
  p.shape('#23263e', curve([[-24, -2], [-28, -24], [-14, -38], [14, -38], [28, -24], [24, -2], [8, -4], [0, -14], [-8, -4]], true, 4), 2.2)
  p.shape(coat, curve([[-16, -26], [-18, -52], [-8, -64], [8, -64], [18, -52], [16, -26], [0, -22]], true, 4), 2.3)
  if (dress === 'tay') p.line(oval(0, -58, 8, 6, 0.2, 2.94), 2.1, '#dfe3e6')
  p.fill('#1d1614', oval(look * -1, -80, 13, 13.4), 0)
  p.at(0, 62, () => face(p, look * 2, -140, look, mouth), 0, 1)
  if (dress === 'tay') p.at(0, 63, () => { const [x, y] = [look * 2, -141]; p.shape('#20253f', curve([[x - 14, y + 5], [x - 17, y - 8], [x - 9, y - 16], [x, y - 17], [x + 9, y - 16], [x + 17, y - 8], [x + 14, y + 5], [x + 11, y - 4], [x, y - 10], [x - 11, y - 4]], true, 3), 2) })
  front()
  for (const h of hands) { limb(p, curve(h, false, 4), 6.6, coat); p.shape(C.skin, oval(h.at(-1)![0], h.at(-1)![1], 4), 1.5) }
}
/** Leaves for the cakes have to be washed on both sides, every one of them. One was the right size for something else. */
const washing = (pose: 0 | 1 | 2) => (p: Print): void => {
  boulder(p, -52, 4, 112, 15, 2)
  boulder(p, 62, 4, 104, 13, 6)
  const x = pose === 1 ? 7 : 0
  p.at(-50, -8, () => crouching(p, 'tay', pose === 2 ? -0.5 : 0.7, pose === 2 ? 'oh' : 'smile', [[[-13, -56], [-18, -36], [2 + x, -24]], [[13, -56], [24, -40], [24 - x, -26]]], () => {
    p.shape('#4f8a4a', curve([[-10 + x, -20], [10, -34], [44 - x, -26], [52, -14], [20, -12]], true, 4), 1.8).line(curve([[-8 + x, -20], [18, -22], [50, -15]]), 1.2, '#b5cf78')
  }))
  p.at(58, -8, () => {
    crouching(p, 'child', pose === 2 ? -1 : -0.7, pose === 2 ? 'laugh' : 'smile', pose === 2 ? [[[-13, -56], [-26, -58], [-30, -72]], [[13, -56], [24, -42], [14, -28]]] : [[[-13, -56], [-24, -40], [-16, -24]], [[13, -56], [24, -40], [12, -26]]], () => {})
    p.shape('#4f8a4a', curve([[-30, -88], [-12, -99], [8, -100], [32, -90], [12, -89], [-8, -90]], true, 4), 1.9).line(curve([[-26, -89], [0, -95], [28, -91]]), 1.2, '#b5cf78')
  }, 0, 0.86)
  leaves(p, 118, 2, 0.94, 0.2)
  leaves(p, -118, 2, 0.94, -0.2)
  p.lens(0, 6, 150, 3, '#fff0dc', 0.9)
}

/** On nights like this the buffalo gets the good blanket: the one with the peacock, which was a wedding present. */
const buffalo = (chews: boolean) => (p: Print): void => {
  p.fill('#7b7a5c', curve([[-190, 8], [-150, -4], [-40, -8], [80, -7], [160, -3], [196, 8]], true, 4), 0).line(curve([[-190, 6], [-150, -4], [-40, -8], [80, -7], [160, -3], [196, 6]]), 2)
  p.at(-40, -6, () => {
    const hide = '#4b444c'
    for (const x of [-50, -32, 26, 42]) p.shape(hide, [[x - 6, -34], [x + 7, -34], [x + 5, 0], [x - 5, 0]], 1.9)
    p.line(curve([[-62, -70], [-74, -52], [-70, -28]]), 3).shape(hide, oval(-70, -24, 3.4, 6), 1.3)
    p.shape(hide, curve([[-64, -66], [-42, -80], [0, -78], [36, -80], [56, -70], [58, -44], [46, -28], [0, -24], [-46, -28], [-64, -44]], true), 2.5)
    const quilt = curve([[-52, -80], [0, -84], [40, -84], [46, -60], [42, -34], [0, -29], [-50, -34], [-56, -58]], true, 4)
    p.fill('#d98a9a', quilt).inside(quilt, () => {
      p.fill('#f3d9c4', rect(-60, -42, 120, 5, 0), 0)
      for (const [r, c] of [[34, '#2f8a86'], [26, '#e8b23f'], [19, '#3f6fa0'], [11, '#e8759a']] as const) p.fill(c, many(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI * (0.02 + (0.96 * i) / 8); return oval(-4 + Math.cos(a) * r, -40 + Math.sin(a) * r, r * 0.25) })), 0)
      p.fill('#2f5f8a', curve([[-10, -36], [-8, -50], [-4, -58], [2, -56], [2, -36]], true, 4), 0).dot(-2, -56, 1.3, C.white)
      for (const [x, y] of [[-42, -68], [32, -70], [36, -46], [-46, -48]] as const) p.fill('#f3d9c4', oval(x, y, 4.4), 0).dot(x, y, 1.8, '#c8506c')
    }).line(quilt, 2.2, C.black, true).lines([[[-50, -34], [-50, -22]], [[42, -34], [42, -24]]], 2)
    const y = chews ? 2 : 0
    p.shape(hide, curve([[48, -72], [66, -80], [86, -70], [96, -50 + y], [90, -40 + y], [74, -43 + y], [56, -52]], true), 2.4)
    p.shape('#c9b89a', curve([[66, -78], [56, -94], [38, -99], [50, -88], [58, -76]], true), 1.8).shape('#c9b89a', curve([[74, -78], [80, -96], [70, -107], [88, -96], [84, -74]], true), 1.8)
    p.shape(hide, curve([[56, -74], [42, -76], [40, -70], [54, -66]], true, 4), 1.7).dot(80, -64, 2.6, C.paper).dot(80.8, -64, 1.4).fill('#8a7a7c', curve([[84, -52 + y], [95, -52 + y], [92, -42 + y], [82, -44 + y]], true, 3), 0)
    p.line(curve([[90, -42 + y], [98, -36 + y], [104, -40 + y]]), 2, '#8aa04e')
  })
  // The boy and his fire. There is a sweet potato in it.
  p.at(118, -5, () => {
    crouching(p, 'child', chews ? -0.2 : 0.4, 'smile', [[[-13, -56], [-6, -42], [22, -38]], [[13, -56], [26, -50], [32, -40]]], () => {})
    p.shape('#3a5f8c', curve([[-14, -86], [-12, -98], [0, -103], [12, -98], [14, -86], [0, -91]], true, 4), 2).shape('#fbf4e2', oval(0, -104, 5), 1.6)
  }, 0, 0.84)
  p.lines([[[150, -4], [172, -9]], [[172, -4], [150, -10]]], 6, '#4a3026')
}
/** Two or three tongues of fire, for warming hands. */
const embers = (x: number, y: number, k: number) => ({ g, time }: Live): void => {
  for (const [size, colour] of [[1, '#ff8a3a'], [0.62, '#ffd35a'], [0.32, '#fff6c8']] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [i, dx] of [-7, 0, 7].entries()) {
      const h = (i === 1 ? 25 : 16) * k * size * (0.82 + 0.18 * Math.sin(time * 11 + i * 2) + 0.1 * Math.sin(time * 23 + i))
      const [cx, w] = [x + dx * k * (0.4 + size * 0.6), 6.4 * k * size]
      g.moveTo(cx - w, y)
      g.quadraticCurveTo(cx - w, y - h * 0.5, cx + Math.sin(time * 7 + i) * 2 * k, y - h)
      g.quadraticCurveTo(cx + w, y - h * 0.5, cx + w, y)
    }
    g.fill()
  }
}

/** Ferns with their feet in the spray. */
function fern(p: Print): void {
  const r = rng(4)
  for (const [k, dark] of [[1, true], [0.78, false]] as const) for (let i = 0; i < 7; i++) {
    const u = (i / 6) * 2 - 1
    const spine = curve([[u * 14, 6], [u * 34 * k + (r() - 0.5) * 8, -52 * k], [u * 74 * k, -86 * k + Math.abs(u) * 46]], false, 7)
    p.line(spine, dark ? 3 : 2.4, dark ? '#173a3a' : '#23504a')
    p.fill(dark ? '#1f4a48' : '#3a6f56', many(spine.slice(3, -1).flatMap(([x, y], j): Pt[][] => {
      const s = (1 - j / spine.length) * 17 * k
      return [[[x - 2, y], [x - s, y - s * 0.4], [x + 2, y - 4]], [[x - 2, y], [x + s, y - s * 0.4], [x + 2, y - 4]]]
    })), 0)
  }
}

/** The fields are full and nothing moves in them but the sky. A few strokes of light, and rows of stubble that nobody has turned under yet. */
function mirrors(f: Field): void {
  const { g } = f
  const first = Math.floor(f.at * 1.4 - 13)
  g.fillStyle = q('#efd0b4')
  g.globalAlpha = 0.55
  g.beginPath()
  for (let n = first; n < first + 40; n++) {
    const d = 1.28 + hash(n) * 2
    const [x, y, w] = [f.x(n / 1.4, d) + Math.sin(f.time * 0.7 + n) * 4, f.y(d), f.m(1) * (0.12 + hash(n + 0.2) * 0.42)]
    if (y > f.foot + 9) continue
    g.moveTo(x - w, y)
    g.quadraticCurveTo(x, y - 0.8 - d * 0.8, x + w, y)
    g.quadraticCurveTo(x, y + 0.8 + d * 0.6, x - w, y)
  }
  g.fill()
  g.globalAlpha = 1
  g.strokeStyle = q('#6b5a44')
  g.lineWidth = Math.max(1.2, f.m(1) * 0.016)
  g.beginPath()
  for (let n = Math.floor(f.at / 5) - 3; n < f.at / 5 + 4; n++) {
    if (hash(n * 1.7) < 0.45) continue
    for (let i = 0; i < 18; i++) {
      const d = 1.5 + hash(n) * 0.2 + (i % 3) * 0.055
      const [x, y, k] = [f.x(n * 5 + Math.floor(i / 3) * 0.3 + (i % 3) * 0.12, d), f.y(d), f.m(1) / 100]
      for (const lean of [-3, 0, 3]) { g.moveTo(x, y); g.lineTo(x + lean * k, y - 7 * k) }
    }
  }
  g.stroke()
}

/** The lowest fields, between the mist and the road: one crooked step after another, the sky in some of them. */
function fields(f: Field): void {
  const { g } = f
  const rows = [0.3, 0.4, 0.52, 0.67, 0.86] as const
  const edge = (i: number, at: number): number => {
    const d = rows[i]!
    return f.y(d) + f.m(1) * (0.06 * Math.sin(at * 0.36 + i * 2.1) + 0.03 * Math.sin(at * 0.83 + i * 4)) * (0.5 + d)
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const d = rows[i]!
    const reach = f.w / 2 / f.m(d) + 1
    const [from, to] = [Math.floor(f.at - reach), Math.ceil(f.at + reach)]
    const strip = (lift: number, deep: number): void => {
      g.beginPath()
      for (let at = from; at <= to; at += 0.5) g.lineTo(f.x(at, d), edge(i, at) + lift)
      for (let at = to; at >= from; at -= 0.5) g.lineTo(f.x(at, d), edge(i, at) + deep)
      g.fill()
    }
    const wall = Math.max(2, f.m(1) * 0.055 * (0.5 + d))
    g.fillStyle = q(i % 2 ? '#7f8250' : '#66764c')
    strip(0, f.y(rows[i + 1]!) - f.y(d) + wall)
    g.fillStyle = q('#33503f')
    strip(-wall, 0)
    // One of these fields after another holds water, with a dyke between them.
    g.fillStyle = q(i % 2 ? '#efc6a4' : '#ddb8a6')
    g.beginPath()
    for (let n = Math.floor(from / 7); n <= to / 7; n++) {
      if (hash(n * 3 + i * 5) < 0.3) continue
      const [a, b] = [n * 7 + 0.3 + hash(n + i) * 1.6, n * 7 + 6.6 - hash(n * 2 + i) * 1.4]
      if (b < from || a > to) continue
      const gap = (f.y(rows[i + 1]!) - f.y(d)) * 0.74
      for (let k = 0; k <= 10; k++) { const at = a + ((b - a) * k) / 10; g[k ? 'lineTo' : 'moveTo'](f.x(at, d), edge(i, at) + wall * 0.5 + (k % 10 ? 0 : gap * 0.3)) }
      for (let k = 10; k >= 0; k--) { const at = a + ((b - a) * k) / 10; g.lineTo(f.x(at, d), edge(i, at) + (k % 10 ? gap : gap * 0.7)) }
      g.closePath()
    }
    g.fill()
  }
}

/** A dark slope with trees on it, in front of the mist: what the mountains stand behind. */
const brae = (seed: number): Cut => ({
  w: 960, h: 96, under: 30, sharp: 0.6,
  draw(p) {
    const r = rng(seed)
    const top = (x: number): number => (-26 - 13 * Math.sin(x * 0.011 + seed) - 8 * Math.sin(x * 0.027 + seed * 2)) * Math.min(1, (480 - Math.abs(x)) / 170)
    const line = Array.from({ length: 49 }, (_, i): Pt => [-480 + i * 20, top(-480 + i * 20)])
    p.wash([[0, q('#46614f')], [0.6, q('#5d7050')], [1, q('#5d7050') + '00']], [...line, [480, 28], [-480, 28]], [0, -46], [0, 28], 0.3)
    const spots: [number, number, number][] = []
    for (let i = 0; i < 30; i++) { const x = -440 + r() * 880; spots.push([x, top(x) + 6 + r() * 8, 5 + r() * 7]) }
    wood(p, spots.sort((a, b) => a[1] - b[1]))
    for (let i = 0; i < 9; i++) { const x = -420 + i * 98 + r() * 50; bloom(p, x, top(x) + 12, 20 + r() * 13, (i + seed) % 3 ? PEACH : PLUM, i + seed * 9) }
  },
})

// ---------------------------------------------------------------------------------------------------

export const land: Land = {
  light: {
    sky: [[0, q('#0d3040')], [0.26, q('#1d5260')], [0.46, q('#5a8086')], [0.62, q('#c39788')], [0.8, q('#efb07a')], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.33, y: 1.08, r: 34, colour: q('#ff9a5a'), glow: '#fff0c0b0' },
    tint: TINT, coat: '#f8e8dc', dark: 0.42,
    fall: { colours: [PEACH[1], PEACH[2], PLUM[2]], many: 0.5, size: 0.8, kind: 'petal' },
  },
  cuts: {
    far1: range(300, [[-600, 760, 226, 4, 3], [80, 900, 190, 9, 4], [660, 640, 262, 13, 3]], '#cda48c', '#a5958f'),
    far2: range(250, [[-760, 560, 200, 21, 2], [-180, 760, 150, 23, 3], [520, 760, 208, 26, 3]], '#9d9486', '#6f8385'),
    teeth: { w: 600, h: 214, under: 8, sharp: 0.55, draw: teeth },
    pass: { w: 680, h: 274, under: 8, sharp: 0.75, draw: pass },
    hill: { w: 890, h: 376, under: 60, sharp: 0.88, draw: hero, lamps: [...cotLamps(HILL, COTS), topLamp] },
    knoll: { w: 650, h: 204, under: 60, sharp: 0.62, draw: (p) => { steps(p, KNOLL, 0.2); const [x, y] = KNOLL.ring(17, 1.5); wood(p, [[x - 14, y - 6, 8], [x + 4, y - 7, 10], [x + 20, y - 5, 7]], 0.2) } },
    mist: { w: 960, h: 90, under: 24, sharp: 0.4, draw: mist },
    brae1: brae(3), brae2: brae(8),
    stilt: { w: 290, h: 162, draw: stilt, lamps: [lamp(-46, -78, 44), lamp(-2, -74, 52), lamp(44, -78, 40)] },
    con: { w: 260, h: 366, draw: conPole },
    peach: { w: 280, h: 270, draw: (p) => blossoming(p, 250, PEACH, 2) },
    plum: { w: 270, h: 250, draw: (p) => blossoming(p, 226, PLUM, 7, 0.06) },
    earth: { w: 384, h: 244, draw: earthHouse, lamps: [lamp(0, -50, 120, 0.9), lamp(89, -96, 50, 0.7), lamp(0, -14, 70, 0.7, '#ff9a4a')] },
    fence: { w: 330, h: 58, draw: fence },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['granny' + k, { w: 210, h: 224, draw: granny(k as 0 | 1 | 2) }])),
    market0: { w: 270, h: 186, draw: market(false) }, market1: { w: 270, h: 186, draw: market(true) },
    home: { w: 400, h: 312, draw: homeward },
    pig0: { w: 46, h: 24, under: 20, draw: (p) => piglet(p, 0, 0, false) }, pig1: { w: 46, h: 24, under: 20, draw: (p) => piglet(p, 0, 0, true) },
    khen0: { w: 230, h: 190, draw: khen(0) }, khen1: { w: 230, h: 190, draw: khen(1) },
    girl0: { w: 170, h: 178, draw: listener(false) }, girl1: { w: 170, h: 178, draw: listener(true) },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['tops' + k, { w: 250, h: 130, draw: tops(k as 0 | 1 | 2) }])),
    xoi: { w: 236, h: 264, draw: xoi, lamps: [lamp(0, -120, 110, 0.7)] },
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['mill' + k, { w: 420, h: 118, under: 16, draw: mill(k as 0 | 1 | 2) }])),
    ...Object.fromEntries([0, 1, 2].map((k): [string, Cut] => ['wash' + k, { w: 330, h: 108, under: 14, draw: washing(k as 0 | 1 | 2) }])),
    buffalo0: { w: 404, h: 120, under: 14, draw: buffalo(false), lamps: [{ ...lamp(161, -16, 90, 0.9, '#ff9a4a'), flicker: true }] }, buffalo1: { w: 404, h: 120, under: 14, draw: buffalo(true), lamps: [{ ...lamp(161, -16, 90, 0.9, '#ff9a4a'), flicker: true }] },
    stones: { w: 270, h: 44, under: 12, draw: (p) => { boulder(p, -84, 0, 84, 34, 1); boulder(p, 6, 4, 60, 18, 2); boulder(p, 84, -2, 94, 26, 4) } },
    dyke1: dyke(1), dyke2: dyke(4),
    fern: { w: 220, h: 104, draw: fern },
  },
  plain: { paint: fields, wash: [[0, MIST], [0.32, q('#c9a486')], [0.55, q('#75794f')], [1, q('#5f6b49')]], marks: 'grass', ink: q('#42563e'), shine: q('#a9a263') },
  bank: { deep: 24, wash: [[0, q('#7d7a4c')], [1, q('#4a5642')]], marks: 'grass', ink: q('#32483a'), shine: q('#a3a05c') },
  near: { paint: mirrors, wash: [[0, q('#dfb294')], [0.35, q('#a39c98')], [0.7, q('#48707a')], [1, q('#1c424e')]], marks: 'none', ink: q('#5c7c84'), mirror: 0.45, glitter: 0.6 },
  road: { tar: q('#a08e80'), edge: q('#75665c'), line: q('#ecd8b8') },
  lay({ put, live, r }) {
    put('far1', 28, 0.006)
    put('far2', 28, 0.012)
    put('teeth', 28, 0.016, { across: 0.17, dx: 4.3 })
    put('teeth', 28, 0.0155, { across: 0.17, dx: -9.6, size: 0.9 })
    const over = { across: -0.27, dx: 0, size: 1.1 }
    put('pass', 28, 0.018, over)
    live(28, 0.0181, headlamps, over)
    put('knoll', 28, 0.0205, { across: 0.19, dx: 5.6, size: 1.1 })
    put('knoll', 28, 0.0212, { across: -0.27, dx: -3.4, size: 0.86 })
    put('mist', 28, 0.0215, { across: 0.19, dx: 0.4, up: 0.24, size: 1.05 })
    put('hill', 28, 0.022, { across: 0.19 })
    put('knoll', 28, 0.0225, { across: 0.19, dx: 2.9, size: 0.7, up: -0.16 })
    live(28, 0.0221, smokes(COTS.map(({ k, a, w }) => { const [x, y] = HILL.at(k, a); return [x + w * 0.1, y - w * 0.74, w / 30] as const })), { across: 0.19 })
    for (const [dx, up] of [[-5, 0], [3.6, -0.1], [10, 0.02]] as const) put('mist', 28, 0.05, { dx, up, moves: 'drift' })
    for (const [i, at] of [-52, -8, 36, 80, 124].entries()) put(i % 2 ? 'brae2' : 'brae1', at, 0.15)
    // In the fields below the road.
    put('plum', 9, 0.34, { size: 0.42 })
    put('stilt', 13.5, 0.42, { size: 1.05 })
    live(13.5, 0.421, smokes([[20, -150, 2.4]]))
    put('peach', 17.6, 0.45, { size: 0.5 })
    put('con', 38.5, 0.56, { size: 0.92 })
    live(38.5, 0.561, conBall, { size: 0.92 })
    put('plum', 47.5, 0.42, { size: 0.5 })
    put('peach', 52, 0.36, { size: 0.42, flip: true })
    // At the road.
    put('peach', 2.4, 0.9)
    put('market0', 7.6, 0.96, { when: [-99, -1.4] })
    put('market1', 7.6, 0.96, { when: [-1.4, 99] })
    put('earth', 18.4, 0.88)
    live(18.4, 0.881, smokes([[60, -228, 2.6]]))
    put('fence', 22.2, 0.92)
    put('granny0', 15.9, 0.95, { when: [-99, -1.6], turns: ['granny1'], every: 0.8 })
    put('granny2', 15.9, 0.95, { when: [-1.6, 99] })
    put('khen0', 28.2, 0.95, { turns: ['khen1'], every: 0.45 })
    put('girl0', 30.5, 0.94, { when: [-99, -1] })
    put('girl1', 30.5, 0.94, { when: [-1, 99] })
    put('tops0', 33.8, 0.96, { when: [-99, -1.5], turns: ['tops1'], every: 0.7 })
    put('tops2', 33.8, 0.96, { when: [-1.5, 99] })
    live(33.9, 0.961, spinning)
    put('home', 40.4, 0.95)
    // It sleeps through everything, until a goat comes by that has a seat of its own.
    put('pig0', 40.4, 0.951, { dx: -0.98, up: 0.86, when: [-99, -1.5] })
    put('pig1', 40.4, 0.951, { dx: -0.98, up: 0.86, when: [-1.5, 99] })
    put('xoi', 43.8, 0.92)
    live(44.42, 0.921, smokes([[0, -112, 1.5]]))
    put('plum', 51.6, 0.9, { flip: true })
    // Below the road the fields go on, step after step.
    for (const [i, [d, gap]] of [[1.42, 5.4], [1.7, 4.9], [2.06, 4.5], [2.5, 4], [3, 3.6]].entries() as IterableIterator<[number, [number, number]]>)
      for (let at = -4 + i * 1.7, n = i; at < 62; at += gap + r() * 0.5, n++) put(n % 2 ? 'dyke2' : 'dyke1', at, d, { flip: n % 3 === 1 })
    put('mill0', 9.6, 1.92, { turns: ['mill0', 'mill0', 'mill1', 'mill2'], every: 0.55 })
    put('wash0', 22, 1.95, { when: [-99, 0.6], turns: ['wash1'], every: 0.45 })
    put('wash2', 22, 1.95, { when: [0.6, 99] })
    put('buffalo0', 36.4, 1.94, { size: 0.88, turns: ['buffalo1'], every: 0.7 })
    live(36.4, 1.941, embers(161, -12, 1), { size: 0.88 })
    put('stones', 15.6, 1.86)
    put('stones', 45, 1.9, { flip: true })
    for (const [at, flip] of [[5.6, false], [16.6, true], [28.4, false], [45.4, true]] as const) put('fern', at, 2, { foot: true, flip, moves: 'sway' })
  },
}
