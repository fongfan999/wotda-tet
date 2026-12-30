import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { hooded } from '../art/hooded.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Lamp, Land, Look } from './land.ts'

/** Đà Nẵng at nine in the evening. The bridge is a dragon of golden steel, and at nine it breathes fire. */

const TINT = '#8d8dc6'
/** A colour as it should look once the night has been printed over it. Gold needs none of this: the dragon is its own lamp. */
const seen = (c: string): string => unmix(c, TINT)

// The dragon ---------------------------------------------------------------------------------------

/** From the belly to the back: five steel tubes side by side. */
const TUBES = ['#a9561b', '#d8872a', '#f0a62c', '#fbc23f', '#ffe08a'] as const
const GOLD = '#f7b62f'
const RUST = '#a9561b'
const PALE = '#ffe9a0'
const KEY = '#3a1a12'

/** One joint of its spine: where it is, which way its back points, and how thick it is there. */
interface Bone { x: number; y: number; nx: number; ny: number; w: number }

/** The same step between any two joints, however the line was made. `thick` runs from the one end to the other. */
function spine(line: Path, thick: (t: number) => number): Bone[] {
  const long = line.slice(1).map(([x, y], i) => Math.hypot(x - line[i]![0], y - line[i]![1]))
  const all = long.reduce((a, b) => a + b, 0)
  const out: Bone[] = []
  let [rest, gone] = [0, 0]
  long.forEach((d, i) => {
    const [[a, b], [x, y]] = [line[i]!, line[i + 1]!]
    for (; rest < d; rest += 6) out.push({ x: a + ((x - a) * rest) / d, y: b + ((y - b) * rest) / d, nx: (y - b) / d, ny: -(x - a) / d, w: thick((gone + rest) / all) })
    rest -= d
    gone += d
  })
  return out
}
/** A hump from under the deck and back under it. */
const hump = (w: number, h: number, thick: number): Bone[] =>
  spine([[-w / 2, 30], ...Array.from({ length: 61 }, (_, k): Pt => [-(Math.cos((k / 60) * Math.PI) * w) / 2, -Math.sin((k / 60) * Math.PI) * h]), [w / 2, 30]],
    (t) => thick * (0.9 + 0.12 * Math.sin(t * Math.PI)))
const BIG = hump(484, 384, 48)
const SMALL = hump(262, 218, 42)
const NECK = spine(curve([[-86, 30], [-86, -60], [-82, -140], [-64, -200], [-26, -248], [22, -272]], false, 10), (t) => 40 + t * 14)
const TAIL = spine(curve([[-62, -218], [-50, -168], [-22, -96], [10, -30], [28, 30]], false, 10), (t) => 12 + t * 18)
/** A line along it, `off` from the belly (-1) to the back (1). */
const along = (bones: readonly Bone[], off: number): Pt[] => bones.map((b) => [b.x + (b.nx * b.w * off) / 2, b.y + (b.ny * b.w * off) / 2])

function body(p: Print, bones: readonly Bone[], strings = 0): void {
  // It hangs on harp strings.
  const hangers: Pt[][] = []
  for (let i = 1; strings && i < bones.length; i++) {
    const [a, b] = [bones[i - 1]!, bones[i]!]
    if (b.y < -70 && Math.floor(b.x / strings) !== Math.floor(a.x / strings)) hangers.push([[b.x, b.y], [b.x, 0]])
  }
  p.faint(0.5, () => { for (const s of hangers) p.line(s, 1.3, '#ffcf7a') })
  // Plates along its back, all of them leaning toward the tail.
  for (let i = 6; i < bones.length - 8; i += 5) {
    const [a, m, b] = [bones[i]!, bones[i + 3]!, bones[i + 6]!]
    const foot = (q: Bone, out: number): Pt => [q.x + q.nx * q.w * out, q.y + q.ny * q.w * out]
    const [ax, ay] = foot(a, 1.02)
    const tip: Pt = [ax + a.ny * 7, ay - a.nx * 7]
    p.fill('#d8872a', curve([foot(a, 0.44), tip, foot(m, 0.72), foot(b, 0.44)], false, 4), 0)
    p.fill('#fbc23f', curve([foot(a, 0.44), tip, foot(m, 0.58), foot(m, 0.44)], false, 4), 0)
  }
  p.fill(RUST, [...along(bones, 1.06), ...along(bones, -1.06).reverse()], 0)
  TUBES.forEach((colour, i) => p.fill(colour, [...along(bones, -0.94 + (i + 1) * 0.376 - 0.05), ...along(bones, -0.94 + i * 0.376 + 0.02).reverse()], 0))
  // Steel collars.
  for (let i = 4; i < bones.length - 2; i += 5) {
    const [b, t] = [bones[i]!, bones[i + 1]!]
    const at = (off: number, on: number): Pt => [b.x + b.nx * b.w * off * 0.5 + (t.x - b.x) * on, b.y + b.ny * b.w * off * 0.5 + (t.y - b.y) * on]
    p.line(curve([at(-1.02, 0), at(-0.4, 0.55), at(0.4, 0.55), at(1.02, 0)], false, 3), 2.6, RUST)
  }
}

/** A tongue of flame: how carvers draw manes, clouds and fire. */
const lock = (x: number, y: number, a: number, long: number, w: number, bend: number): Pt[] => {
  const at = (t: number, off: number): Pt => {
    const q = a + bend * t * t
    return [x + Math.cos(q) * long * t - Math.sin(q) * off, y + Math.sin(q) * long * t + Math.cos(q) * off]
  }
  return curve([at(0, -w * 0.5), at(0.35, -w * 0.62), at(0.7, -w * 0.34), at(1, 0), at(0.72, w * 0.2), at(0.36, w * 0.5), at(0, w * 0.5)], true, 5)
}
const tongue = (p: Print, x: number, y: number, a: number, n: number, w: number, b: number): void => {
  p.fill(RUST, lock(x, y, a, n, w, b), 0).fill(GOLD, lock(x + 3, y - 2, a, n * 0.9, w * 0.68, b), 0).fill(PALE, lock(x + 6, y - 4, a, n * 0.62, w * 0.26, b), 0)
}

/** Its head looks out to sea. The origin is where the neck comes in. No horns, claws or whiskers: this one is steel, and its eye is a heart. */
function head(p: Print): void {
  // The mane, swept back by a wind that never stops.
  for (const [x, y, a, n, w, b] of [[-20, 50, 2.42, 94, 38, 0.95], [-40, 28, 2.62, 132, 46, 0.86], [-46, 0, 2.82, 158, 50, 0.78], [-38, -30, 3.02, 168, 50, 0.68],
    [-16, -54, 3.2, 164, 48, 0.56], [14, -68, 3.37, 146, 42, 0.43]] as const) tongue(p, x, y, a, n, w, b)
  // A beard of saw teeth.
  for (const [x, y, h] of [[108, 60, 26], [84, 66, 30], [58, 68, 32], [32, 66, 32]] as const)
    p.fill(RUST, curve([[x - 12, y - 6], [x + 14, y - 8], [x - 2, y + h * 0.6], [x - 20, y + h]], true, 3), 0)
    .fill('#d8872a', curve([[x - 8, y - 6], [x + 8, y - 8], [x - 4, y + h * 0.5], [x - 16, y + h * 0.8]], true, 3), 0)
  // The mouth, then the two jaws round it.
  p.fill('#7c160e', curve([[46, 2], [74, -22], [126, -40], [158, -46], [134, -18], [126, 8], [142, 26], [112, 44], [66, 34]], true, 5), 0)
  p.fill('#ff8a3a', curve([[58, 20], [82, 6], [106, 9], [124, -4], [122, 14], [104, 30], [76, 32]], true, 5), 0)
  const skull = curve([
    [-46, 40], [-56, -6], [-40, -50], [-2, -78], [36, -84], [60, -72], [84, -66], [106, -78], [128, -90], [152, -84], [166, -66], [164, -48], [176, -42], [166, -32], [144, -34],
      [120, -30], [94, -23], [70, -10], [50, 9],
    [62, 28], [86, 41], [110, 39], [128, 25], [142, 20], [148, 30], [138, 52], [112, 68], [76, 72], [36, 70], [-8, 64],
  ], true, 6)
  p.fill(GOLD, skull, 0)
  p.inside(skull, () => {
    p.fill('#d8872a', curve([[-70, 0], [-24, 22], [14, 36], [40, 32], [70, 50], [112, 50], [156, 14], [160, 100], [-70, 100]], true, 5), 0)
    p.fill('#ffd257', curve([[-70, -22], [-34, -40], [0, -62], [38, -74], [62, -62], [90, -56], [112, -68], [134, -78], [154, -70], [170, -110], [-70, -120]], true, 5), 0)
  })
  p.line(skull, 1.7, KEY, true)
  // Fangs.
  for (const [x, y, d, h] of [[150, -36, 1, 27], [128, -33, 1, 14], [108, -28, 1, 12], [88, -20, 1, 10], [122, 32, -1, 23], [102, 41, -1, 12], [82, 40, -1, 10]] as const)
    p.fill('#fffbe8', curve([[x - 6, y], [x + 6, y], [x + d * 1.5, y + d * h]], true, 3), 0)
  // Brow, the heart under it, the curled nostril, beads along the jaw.
  tongue(p, 70, -70, 3.5, 92, 26, 0.35)
  p.shape('#fffbe8', curve([[44, -20], [24, -39], [28, -55], [42, -49], [56, -57], [63, -42]], true, 5), 2, KEY)
  p.dot(45, -40, 6, KEY).dot(47, -42, 1.8, '#fffbe8')
  p.line(curve([[160, -62], [152, -76], [136, -76], [132, -64], [142, -58], [148, -65]]), 3.2, RUST)
  for (let i = 0; i < 9; i++) p.dot(4 + i * 14.6, 53 + Math.sin(i * 0.42) * 5, 3.5, PALE)
  // Scales on the cheek, and a fat curl at the nape.
  for (const [x, y] of [[-20, -34], [0, -46], [-28, -10], [-8, -20], [12, -26], [-16, 6], [4, -2], [22, -2]] as const) p.line(oval(x, y, 11, 10, -1.2, 1.4), 2.1, RUST)
  p.fill(RUST, oval(-48, 40, 31), 0).fill('#fbc23f', oval(-47, 38, 27), 0)
  p.line(curve([[-20, 42], [-30, 62], [-54, 64], [-70, 44], [-62, 20], [-42, 18], [-32, 34], [-42, 48], [-54, 42]]), 5, RUST)
}
/** Lamps with nothing to see round them: as wide as their light, or they would go out when their middle leaves the page. */
const DARK: Cut = { w: 1300, h: 1, under: 0, sharp: 0.05, draw: () => undefined }
const EYE: Pt = [60, -319]
const MOUTH: Pt = [138, -302]

/** Lamps all along it. */
const glowing = (bones: readonly Bone[]): Lamp[] => bones.filter((b, i) => i % 15 === 6 && b.y < -8).map((b) => ({ x: b.x, y: b.y, r: b.w * 2.3, strength: 0.95, colour: '#ffdc9a' }))
const stretch = (bones: readonly Bone[], w: number, h: number, strings: number, more?: (p: Print) => void, extra: readonly Lamp[] = []): Cut => ({
  w, h, under: 4, lamps: [...glowing(bones), ...extra],
  draw(p) {
    p.inside(rect(-w / 2, -h, w, h + 3, 0), () => body(p, bones, strings))
    more?.(p)
  },
})

/**
 * The dragon swims. It goes by quickly while there are only humps to see and takes its time once you see its face. Metres of the picture
 * from the middle of the page to its head, for a page `half` that wide, `past` metres of road after it was half way. On a narrow page the face
 * comes sooner, or there would be no road left for the show.
 */
const HALF_WAY = 23
/** On a phone it is a little smaller and stands a little lower, or it would be in the name of the town. */
const PHONE = { size: 0.88, down: 0.13 }
function swim(past: number, half: number, size: number): number {
  const sooner = 4 * Math.min(1, Math.max(0, (7.5 - half) / 5))
  const [start, end] = [5.85 + half * 0.42, -1.72 - half * 0.55]
  const face = Math.min(half - 1.72 * size, (start + end) / 2 + 0.3)
  const [early, late] = [(face - start) / (19 - sooner), (end - face) / (23 + sooner)]
  const far = past + sooner
  return face + ((early + late) / 2) * far + ((late - early) / 2) * (Math.hypot(far, 5) - 5)
}

// The show -----------------------------------------------------------------------------------------

/** Three breaths of fire, then water: when each begins and how long it lasts, in seconds. */
const FIRES = [[0.9, 0.95], [2.3, 0.95], [3.7, 1.3]] as const
const WATER = [5.6, 2.4] as const
const OVER = 10
/** Whoever is in a hurry gets a hurried show, but gets all of it: so many metres along, before the cloud closes, it has come this far. */
const [CLOSES, DONE] = [45.8, WATER[0] + 1.2]
/** Where the show has got to; `here`, `fire`, `breath`, `water` and `phones` are 0 to 1. Whoever makes the noises may read it as well. */
export const show = { t: 0, last: -1, at: -1, x: 99, half: 2.5, size: 1, down: 0, here: 0, fire: 0, front: 0, tail: 0, breath: 0, water: 0, phones: 0, hot: 0 }

const ease = (v: number): number => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k) }

/** The bridge begins in a cloud and ends in one, and no lamp may shine through those. How far everything is out of them, 0 to 1, `at` so many metres along. */
const clear = (at: number): number => ease((at - 1.2) / 1.8) * (1 - ease((at - 47) / 1.45))

/** The show goes by the clock from the moment its mouth is in sight, and dies away in the cloud at the end of the bridge. */
function tick(time: number, x: number, half: number, at: number): void {
  const dt = show.last < 0 || time < show.last ? 0 : Math.min(0.1, time - show.last)
  const haste = dt && at < CLOSES ? ((at - show.at) * (DONE - show.t)) / (CLOSES - at) / dt : 1
  const next = show.t + dt * (haste > 1 && haste < 2.3 ? haste : 1)
  const here = clear(at)
  Object.assign(show, { last: time, at, x, half, here, t: half - 1.2 * show.size < x || next > OVER ? 0 : next })
  // A new journey, a dry suit.
  if (at < 12) wet = 0
  const { t } = show
  show.front = show.tail = show.breath = 0
  for (const [from, long] of FIRES) {
    if (t > from - 0.75 && t < from + long) show.breath = ease((t - from + 0.75) / 0.6)
    if (t < from || t > from + long + 0.3) continue
    show.front = ease((t - from) / 0.3)
    show.tail = ease((t - from - long + 0.15) / 0.45)
  }
  show.breath *= here
  show.fire = show.front * (1 - show.tail) * here
  show.water = ease((t - WATER[0]) / 0.3) * (1 - ease((t - WATER[0] - WATER[1]) / 0.5)) * here
  show.hot = t > FIRES[2][0] + 0.7 && t < WATER[0] + 0.75 ? here : 0
  show.phones = ease((t - 0.55) / 0.22) * (1 - ease((t - 8.4) / 0.6)) * here
}

/** Where the breath of a dragon goes: out over the river, then up, because it is hot. */
const breeze = (u: number): Pt => [392 * u - 40 * u * u, -30 * u - 84 * u ** 2.3]
const heading = (u: number): number => { const [[a, b], [c, d]] = [breeze(Math.max(0, u - 0.02)), breeze(u + 0.02)]; return Math.atan2(d - b, c - a) }
const FLAME = ['#e8401a', '#ff9a2a', '#ffe9a0'] as const
/** The flame as a carver would cut it, tongue after tongue: along its back, round its end, and home along its belly. How far out, how far aside, and the hollow behind it. */
const TONGUES: readonly (readonly [tip: Pt, hollow: Pt])[] = [
  [[0.42, -0.86], [0.36, -0.44]], [[0.7, -1.26], [0.62, -0.6]], [[1, -1.5], [0.86, -0.6]], [[1.2, -0.74], [1.02, -0.22]], [[1.26, 0.06], [1, 0.24]],
  [[1.08, 0.86], [0.82, 0.5]], [[0.78, 1.06], [0.58, 0.44]], [[0.5, 0.76], [0.32, 0.26]],
]

/** Three flat colours, one in the other, as if from three blocks. */
function flame(g: CanvasRenderingContext2D, time: number): void {
  const { front, tail } = show
  FLAME.forEach((colour, i) => {
    const [reach, thick] = [front * [1, 0.84, 0.62][i]!, [1, 0.66, 0.36][i]! * (0.35 + 0.65 * front) * (1 - tail * 0.45)]
    if (tail >= reach) return
    const at = ([u, v]: Pt): Pt => {
      const q = tail + (reach - tail) * u
      const [[x, y], n] = [breeze(q), heading(q) + Math.PI / 2]
      const w = v * thick * (14 + 62 * Math.min(1.1, u))
      return [x + Math.cos(n) * w, y + Math.sin(n) * w]
    }
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(...at([0, -0.5]))
    let [hu, hv]: Pt = [0.02, -0.3]
    TONGUES.forEach(([[u, v], [bu, bv]], n) => {
      const lick = Math.sin(time * (9 + n * 1.3) + n * 2.2 + i * 0.7)
      const tip: Pt = [u + lick * 0.05, v * (1 + 0.14 * Math.sin(time * 13 + n * 3 + i))]
      // Fat on the side the wind comes from, hollow on the other.
      g.quadraticCurveTo(...at([hu + (tip[0] - hu) * 0.72, hv + (tip[1] - hv) * 0.3]), ...at(tip))
      g.quadraticCurveTo(...at([bu + (tip[0] - bu) * 0.24, bv + (tip[1] - bv) * 0.52]), ...at([bu, bv]))
      ;[hu, hv] = [bu, bv]
    })
    g.quadraticCurveTo(...at([0.14, 0.3]), ...at([0, 0.5]))
    g.fill()
    // Fat drops of it come loose and go out one by one.
    g.beginPath()
    for (let n = 0; n < 7; n++) {
      const age = (time * 1.1 + n * 0.391) % 1
      const u = 0.92 + age * 0.42
      if (u > front * 1.4 || tail > 0.7) continue
      const [[x, y], r, off] = [breeze(u), (1 - age * 0.8) * 13 * [1, 0.64, 0.32][i]!, Math.sin(n * 2.4)]
      drop(g, x + off * 30, y + off * (58 + age * 26) - age * 36, r, heading(u) + off * 0.5)
    }
    g.fill()
  })
}
/** A round head and a tail behind it, flying toward `q`. */
function drop(g: CanvasRenderingContext2D, x: number, y: number, r: number, q: number): void {
  const at = (a: number, b: number): Pt => [x + (Math.cos(q) * a - Math.sin(q) * b) * r, y + (Math.sin(q) * a + Math.cos(q) * b) * r]
  g.moveTo(...at(-3.4, 0.5))
  g.quadraticCurveTo(...at(-1.4, -0.3), ...at(-0.5, -0.87))
  g.arc(x, y, r, q - 2.1, q + 2.1)
  g.quadraticCurveTo(...at(-1.5, 0.9), ...at(-3.4, 0.5))
}

/** Black smoke rolls away when the fire is out. */
function smoke(g: CanvasRenderingContext2D): void {
  g.fillStyle = seen('#33284c')
  for (const [from, long] of FIRES) {
    const age = show.t - from - long
    if (age < 0 || age > 2.4) continue
    g.globalAlpha = 0.85 * (1 - age / 2.4)
    g.beginPath()
    for (let n = 0; n < 4; n++) {
      const [x, y] = breeze(0.24 + n * 0.25)
      const big = ease(age * 1.5 + 0.2) * (13 + n * 5)
      for (const [a, b, r] of [[-1.2, 0.2, 0.8], [0, 0.35, 0.95], [1.15, 0.3, 0.7], [-0.5, -0.6, 0.85], [0.6, -0.5, 0.75]] as const) {
        const [cx, cy] = [x + age * (26 + n * 12) + a * big, y - age * (26 + n * 9) + b * big]
        g.moveTo(cx + r * big, cy)
        g.arc(cx, cy, r * big, 0, Math.PI * 2)
      }
    }
    g.fill()
  }
  g.globalAlpha = 1
}

/** It dozes with one heavy eyelid. While it draws breath the lid goes up, and sparks go the wrong way. */
function breath(g: CanvasRenderingContext2D, time: number): void {
  const k = show.breath
  if (k < 0.95) {
    g.save()
    g.translate(...EYE)
    g.rotate(-0.16)
    g.beginPath()
    for (const [x, y] of curve([[0, 22], [-22, 2], [-18, -16], [-3, -9], [12, -18], [20, -2]], true, 4)) g.lineTo(x, y)
    g.clip()
    g.fillStyle = '#f3ac30'
    g.fillRect(-30, -30, 60, 29 - k * 24)
    g.fillStyle = KEY
    g.fillRect(-30, -2 - k * 24, 60, 2.6)
    g.restore()
  }
  if (k < 0.05 || show.front) return
  g.fillStyle = '#ffc24a'
  g.beginPath()
  for (let n = 0; n < 12; n++) {
    const way = 1 - ((time * 1.9 + n * 0.293) % 1)
    const q = -0.9 + n * 0.17
    const [x, y, r] = [MOUTH[0] - 16 + Math.cos(q) * way * 150, MOUTH[1] + 6 + Math.sin(q + way * 0.8) * way * 120, 1.6 + 3.2 * (1 - way)]
    g.moveTo(x + r, y)
    g.arc(x, y, r, 0, Math.PI * 2)
  }
  g.fill()
}

/** Then it spits water, a wide white fan of it, over everybody who has paid for a raincoat and over one who has not. */
function water(g: CanvasRenderingContext2D, time: number): void {
  const age = show.t - WATER[0]
  const start = Math.max(0, age - WATER[1])
  /** Where jet `n` (0 the highest, 1 the lowest) is after `s` seconds in the air. */
  const jet = (n: number, s: number): Pt => [(500 - 300 * n) * s, (-262 + 262 * n) * s + 150 * s * s]
  const end = (n: number): number => Math.max(start, Math.min(age, 1.5 - n * 0.32 + 0.05 * Math.sin(n * 40 + time * 9)))
  const dots = (some: readonly (readonly [n: number, s: number, r: number])[]): void => {
    for (const [n, s, r] of some) {
      const [x, y] = jet(n, s)
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, Math.PI * 2)
    }
  }
  g.lineCap = 'round'
  for (const [colour, inner] of [['#5f86cc', 0], ['#a3c4f4', 0.13]] as const) {
    const [first, last] = [inner, 1 - inner * 1.6]
    const reach = (n: number): number => start + (end(n) - start) * (1 - inner * 0.9)
    g.fillStyle = colour
    g.globalAlpha = 0.8
    g.beginPath()
    for (let k = 0; k <= 8; k++) g.lineTo(...jet(first, start + ((reach(first) - start) * k) / 8))
    for (let k = 1; k < 9; k++) g.lineTo(...jet(first + ((last - first) * k) / 9, reach(k / 9)))
    for (let k = 8; k >= 0; k--) g.lineTo(...jet(last, start + ((reach(last) - start) * k) / 8))
    g.fill()
    // Its edge breaks up into drops as big as a hat.
    g.beginPath()
    dots(Array.from({ length: 13 }, (_, k) => [first + ((last - first) * k) / 12, reach(k / 12) + 0.02 * Math.sin(k * 5), (9 + ((k * 7) % 5) * 2.4) * (1 - inner * 1.4)] as const))
    g.fill()
  }
  g.globalAlpha = 1
  g.strokeStyle = g.fillStyle = '#ffffff'
  g.lineWidth = 3.2
  g.beginPath()
  for (let n = 0; n < 10; n++) {
    const q = (n + 0.5) / 10
    const [from, to] = [start + ((n * 3) % 4) * 0.06, start + (end(q) - start) * (0.7 + ((n * 7) % 5) * 0.07)]
    for (let k = 0; k <= 7; k++) k ? g.lineTo(...jet(q, from + ((to - from) * k) / 7)) : g.moveTo(...jet(q, from))
  }
  g.stroke()
  g.beginPath()
  dots(Array.from({ length: 60 }, (_, n) => [((n * 0.618) % 1) * 1.1 - 0.05, 0.9 + ((time * 0.7 + n * 0.377) % 1) * 1.3,
    2 + (n % 4) * 0.9] as const).filter(([, s]) => s < age && s > start))
  g.fill()
}

/** The scales are lamps, and their colour runs slowly along it from the tail to the head. */
const LIGHTS = ['#fff3c4', '#9dffc4', '#8fdcff', '#ffb0dc'] as const
function scales(g: CanvasRenderingContext2D, bones: readonly Bone[], from: number, time: number): void {
  const dots: Pt[][] = LIGHTS.map(() => [])
  for (let i = 7; i < bones.length - 3; i += 5) {
    const b = bones[i]!
    if (b.y > (show.down ? -28 : -6)) continue
    const phase = (from + b.x) / 520 - time * 0.22
    const which = Math.floor((phase - Math.floor(phase)) * LIGHTS.length)
    for (const off of [-0.56, -0.19, 0.19, 0.56]) dots[which]!.push([b.x + (b.nx * b.w * off) / 2, b.y + (b.ny * b.w * off) / 2])
  }
  dots.forEach((some, i) => {
    g.fillStyle = LIGHTS[i]!
    g.beginPath()
    for (const [x, y] of some) {
      g.moveTo(x + 2.6, y)
      g.arc(x, y, 2.6, 0, Math.PI * 2)
    }
    g.fill()
  })
}

// The bridge ---------------------------------------------------------------------------------------

/** Two lanes of tarmac beyond ours, wet from the show, with the dragon between them. */
function lanes({ g, x, y, m, w, at }: Field): void {
  g.fillStyle = seen('#7d73a6')
  g.beginPath()
  for (const [depth, long, gap] of [[0.22, 2.4, 6], [0.7, 1.5, 4]] as const) {
    const [n, high, half] = [Math.floor(at / gap), 1.3 * depth + 0.5, w / 2 / m(depth) + gap]
    for (let i = n - Math.ceil(half / gap); i <= n + Math.ceil(half / gap); i++) g.rect(x(i * gap, depth), y(depth) - high, long * m(depth), high * 2)
  }
  g.fill()
}

/** Under it stand the piers, and the fire lies on the river. */
function river({ g, w, top, foot, x, y, m, long, time, at: middle }: Field): void {
  const scale = m(1)
  for (let at = 10; at < long + 3; at += 12) {
    const [mid, line, half] = [x(at, 1), y(1) + scale * 1.02, scale * 0.46]
    if (mid < -half * 3 || mid > w + half * 3) continue
    // Dark legs in dark water, a little less dark on the side of the town.
    const leg = (from: number, to: number, colour: string): void => {
      g.fillStyle = colour
      g.beginPath()
      g.rect(mid + from * half, line - scale * 1.6, (to - from) * half, scale * 1.6)
      g.rect(mid + from * half * 1.16, line - scale * 0.12, (to - from) * half * 1.16, scale * 0.12)
      g.fill()
    }
    leg(-1, 1, seen('#322d5a'))
    leg(0.1, 1, seen('#231f45'))
    g.fillStyle = seen('#5d5690')
    g.beginPath()
    for (const [q, h] of [[1.5, 0], [1.9, 0.1], [1.1, 0.2]] as const) {
      const [lap, y, thick] = [Math.sin(time * 0.9 + q * 9 + at) * scale * 0.06, line + h * scale, scale * 0.024]
      g.moveTo(mid - half * q + lap, y)
      g.quadraticCurveTo(mid + lap, y - thick, mid + half * q + lap, y)
      g.quadraticCurveTo(mid + lap, y + thick, mid - half * q + lap, y)
    }
    g.fill()
  }
  const fire = show.fire * clear(middle)
  if (fire < 0.05) return
  const pic = Math.min(y(0) / 4.4, w / 5)
  const own = pic * show.size
  const mouth = w / 2 + show.x * pic + (MOUTH[0] / 100) * own
  g.save()
  g.translate(mouth, top + (y(0) - y(0.4) - show.down * pic) * 0.6 - MOUTH[1] * 0.006 * own)
  g.scale(own / 100, own * -0.006)
  g.globalAlpha = 0.75 * clear(middle)
  flame(g, time)
  g.restore()
  FLAME.forEach((colour, i) => {
    g.fillStyle = colour
    g.globalAlpha = 0.7 * fire
    g.beginPath()
    for (let n = 0; n < 14; n++) {
      const t = n / 14
      const at = top + 8 + t ** 1.25 * (foot - top - 20)
      const wide = pic * (1.45 - Math.abs(t - 0.45)) * [1, 0.72, 0.4][i]! * (0.75 + 0.35 * Math.sin(n * 2.7))
      const mid = mouth + pic * 1.5 + Math.sin(time * 6 + n * 1.9) * pic * 0.12
      const thick = (2 + t * 4) * [1, 0.8, 0.6][i]!
      g.moveTo(mid - wide, at)
      g.quadraticCurveTo(mid, at - thick, mid + wide, at)
      g.quadraticCurveTo(mid, at + thick, mid - wide, at)
    }
    g.fill()
  })
  g.globalAlpha = 1
}

// The crowd ------------------------------------------------------------------------------------------

/** A few of the thousand, from behind: where, how tall, in what, and what they are. With a phone, most of them. */
type One = readonly [x: number, h: number, coat: string, kind: 'man' | 'woman' | 'father' | 'scooter', phone?: 1]
const [PLUM, TEAL, INK, WINE, MOSS] = ['#43305c', '#26425c', '#272d58', '#4e2a4a', '#2f4350'] as const
const CROWDS: readonly (readonly One[])[] = [
  [[-140, 70, INK, 'man', 1], [-112, 62, WINE, 'woman', 1], [-92, 44, MOSS, 'man'], [-50, 70, TEAL, 'scooter', 1], [2, 72, PLUM, 'father'], [28, 64, TEAL, 'woman', 1],
    [66, 69, WINE, 'man', 1], [84, 60, INK, 'woman'], [132, 70, MOSS, 'scooter', 1]],
  [[-136, 71, TEAL, 'scooter'], [-88, 66, PLUM, 'woman', 1], [-68, 70, INK, 'man', 1], [-20, 73, MOSS, 'father', 1], [6, 62, WINE, 'woman', 1], [24, 42, TEAL, 'man'],
    [72, 70, INK, 'scooter', 1], [118, 68, PLUM, 'man', 1], [140, 61, TEAL, 'woman']],
]
function crowd(p: Print, all: readonly One[]): void {
  const rim = '#ffc766'
  for (const [x, h, coat, kind] of all)
    p.at(x, 0, () => {
      const dark = blend(coat, '#141030', 0.45)
      const top = (y: number, wide: number): void => {
        p.fill(seen(coat), curve([[-6, y], [6, y], [wide, y + 7], [wide + 3, y + 40], [-wide - 3, y + 40], [-wide, y + 7]], true, 4), 0)
        p.line(curve([[-wide, y + 9], [-wide + 4, y + 2], [-5, y]]), 1.8, rim).line(curve([[5, y], [wide - 4, y + 2], [wide, y + 9]]), 1.8, rim)
      }
      const skull = (y: number, r: number, hair = '#171228'): void => void p.fill(hair, oval(0, y, r, r * 1.1), 0).line(oval(0, y, r, r * 1.1, -2.7, -0.45), 1.8, rim)
      if (kind === 'scooter') {
        p.fill('#15112a', rect(-4, -20, 8, 20, 3), 0).fill(seen(dark), curve([[-10, -52], [10, -52], [14, -34], [9, -17], [-9, -17], [-14, -34]], true, 4), 0)
        p.line([[-22, -62], [22, -62]], 2, '#15112a').fill('#ff5a3a', rect(-7, -40, 14, 5, 2), 0).fill('#cfc8dc', rect(-7, -30, 14, 7, 1), 0)
        p.fill('#1b1734', curve([[-17, -50], [-8, -54], [8, -54], [17, -50], [16, -30], [11, -30], [9, -44], [-9, -44], [-11, -30], [-16, -30]], true, 3), 0)
        top(-90, 14)
        skull(-101, 11, x % 4 ? '#c9b23f' : '#a8443a')
        return
      }
      p.fill(seen('#221d3f'), [[-10, -48], [10, -48], [9, 0], [2, 0], [0, -30], [-2, 0], [-9, 0]], 0)
      top(-80, 13)
      if (kind === 'woman') p.fill('#171228', curve([[-7, -96], [7, -96], [9, -74], [0, -66], [-9, -74]], true, 4), 0)
      if (kind !== 'father') return skull(-91, 8.4)
      p.at(0, -78, () => {
        p.fill('#c98a3a', curve([[-5, -34], [5, -34], [11, -28], [12, -6], [-12, -6], [-11, -28]], true, 4), 0)
          .fill('#221d3f', curve([[-12, -8], [12, -8], [15, 12], [9, 12], [6, 0], [-6, 0], [-9, 12], [-15, 12]], true, 3), 0)
        p.line(curve([[-11, -26], [-8, -32], [-4, -34]]), 1.8, rim).line(curve([[4, -34], [8, -32], [11, -26]]), 1.8, rim)
      })
      p.at(0, -34, () => skull(-91, 8))
    }, 0, h / 100)
}
/** Every phone goes up at the same moment. Each has a very small dragon in it. */
const raised = (all: readonly One[]): Pt[] => all.filter((q) => q[4]).map(([x, h, , kind]) => [x + 5, -h * (kind === 'scooter' ? 1.2 : kind === 'father' ? 1.12 : 1.1) - 10])
function phones(p: Print, all: readonly One[]): void {
  for (const [x, y] of raised(all)) {
    p.line([[x + 4, y + 34], [x + 1, y + 8]], 5, '#c98f68').fill('#0d0a18', rect(x - 9, y - 6, 19, 12, 2), 0).fill('#3a3f8a', rect(x - 7.6, y - 4.6, 16.2, 9.2, 1), 0)
    p.line(curve([[x - 6.6, y + 4], [x - 4, y - 1], [x - 1, y + 3], [x + 1, y - 2.6], [x + 3.4, y - 2]], false, 4), 2, '#ffd257').fill('#ff8a3a', oval(x + 6.4, y - 2.4, 2, 1.4), 0)
  }
}

// The people ----------------------------------------------------------------------------------------

/** Heads are cut by themselves, so that they can turn. The origin is where the neck leaves the collar. */
function nape(p: Print, long: boolean): void {
  p.shape(C.skin, curve([[-6, 3], [-6, -8], [6, -8], [6, 3]], true, 3), 1.8)
  for (const x of [-15, 15]) p.shape(C.skin, oval(x, -16, 3.6, 5), 1.6)
  p.shape(C.black, curve([[-14, -12], [-16, -22], [-10, -33], [0, -36], [10, -33], [16, -22], [14, -12], [6, -6], [-6, -6]], true), 1.8)
  if (!long) return void p.line(curve([[-8, -30], [-2, -32], [5, -30]]), 1.6, '#5a4a52')
  p.shape(C.black, curve([[-5, -15], [6, -15], [9, 0], [7, 18], [1, 27], [-3, 16], [-6, 2]], true), 1.8).shape(C.red, oval(0.5, -14, 5.4, 3.6), 1.4)
}
/** Looks up to the left, where the goat is. */
function gape(p: Print, long: boolean): void {
  if (long) p.shape(C.black, curve([[8, -26], [20, -18], [24, 0], [18, 16], [11, 6], [8, -8]], true), 1.8).shape(C.red, oval(15, -20, 4, 4.6), 1.3)
  p.shape(C.skin, curve([[-4, 3], [-6, -8], [7, -8], [8, 3]], true, 3), 1.8)
  p.at(1, -19, () => {
    p.shape(C.skin, curve([[-15, -1], [-14, -10], [-4, -16], [9, -14], [15, -3], [12, 9], [2, 15], [-9, 13], [-15, 6]], true), 2)
    p.shape(C.black, curve([[-14, -7], [-9, -17], [4, -20], [15, -13], [17, 0], [13, 9], [9, 0], [5, -8], [-4, -11]], true), 1.7)
    p.shape(C.skin, oval(9, 0, 3.4, 4.4), 1.4)
    p.dot(-11, -2, 1.9).dot(-3, -3, 1.9).line(curve([[-14, -7], [-11, -9], [-8, -7]]), 1.5).line(curve([[-5, -8], [-2, -9.6], [1, -7.6]]), 1.5)
    p.fill('#7c2a20', oval(-7.6, 7, 3, 3.8), 0).fill(C.pink, oval(0, 4, 3.4, 2.6), 0)
  }, 0.22)
}

interface Wear { coat: string; legs: string; h?: number; wide?: number }
/** Somebody at the railing, from behind, without a head. */
function back(p: Print, x: number, { coat, legs, h = 165, wide = 1 }: Wear): void {
  p.at(x, 0, () => {
    p.fill(C.dark, oval(-9, -3, 9, 4.4), 0).fill(C.dark, oval(9, -3, 9, 4.4), 0)
    p.shape(legs, [[-17, -78], [17, -78], [16, -5], [3, -5], [0, -58], [-3, -5], [-16, -5]], 2.2)
    p.shape(coat, curve([[-6, -132], [6, -132], [19, -126], [25, -108], [28, -84], [20, -82], [19, -70], [-19, -70], [-20, -82], [-28, -84], [-25, -108], [-19, -126]], true), 2.3)
    p.line(curve([[-17, -112], [-19, -98], [-19, -84]]), 1.5).line(curve([[17, -112], [19, -98], [19, -84]]), 1.5)
  }, 0, (h / 165) * wide, h / 165)
}
/** A raincoat for ten thousand, with somebody in it. */
function raincoat(p: Print, x: number, colour: string, light: string, h: number, turned: boolean): void {
  p.at(x, 0, () => {
    p.fill(C.dark, oval(-9, -3, 9, 4.4), 0).fill(C.dark, oval(9, -3, 9, 4.4), 0).shape(C.dark, [[-12, -36], [12, -36], [12, -5], [-12, -5]], 2)
    p.shape(colour, curve([[-9, -130], [9, -130], [24, -118], [33, -78], [36, -30], [12, -25], [-12, -27], [-36, -30], [-33, -78], [-24, -118]], true), 2.3)
    p.lines([curve([[-14, -112], [-19, -70], [-20, -34]]), curve([[16, -106], [18, -74], [17, -36]])], 1.6, light)
    p.shape(colour, curve([[-15, -126], [-20, -146], [-12, -165], [2, -171], [14, -164], [20, -146], [15, -126], [0, -121]], true), 2.3)
    if (turned) p.fill(C.skin, oval(-4, -146, 11.6, 13.6), 0).line(oval(-4, -146, 12, 14), 1.7, C.black, true).dot(-10, -148, 1.9).dot(-2, -149, 1.9)
      .fill('#7c2a20', oval(-6.6, -139, 3, 3.6), 0).line(curve([[-13, -154], [-10, -156], [-7, -154]]), 1.4).line(curve([[-4, -155], [-1, -157], [2, -154]]), 1.4)
    else p.line(curve([[-9, -160], [0, -164], [9, -158]]), 1.6, light)
  }, 0, h / 170)
}
/** She has the smallest fire on the bridge, and it is the only one she looks at. */
function corn(p: Print, fan: number): void {
  p.shape('#c23b2e', rect(20, -26, 34, 6, 1), 1.8).line([[24, -20], [22, 0]], 2.4).line([[50, -20], [53, 0]], 2.4)
  p.shape('#2f3c52', curve([[14, -44], [44, -48], [58, -34], [52, -24], [16, -22], [8, -6], [-4, -6], [2, -30]], true), 2.2)
    .shape(C.dark, curve([[-8, -7], [8, -8], [10, 0], [-10, 0]], true, 3), 1.8)
  p.shape('#7a5a86', curve([[20, -42], [18, -70], [28, -86], [42, -87], [54, -72], [58, -40], [40, -36]], true), 2.3)
  for (const [x, y] of [[30, -70], [44, -76], [36, -56], [50, -58], [28, -50], [43, -46]] as const) p.dot(x, y, 2.3, '#d9b0c4')
  // Bent over the coals, hair in a bun.
  p.shape('#b9b3ae', oval(47, -108, 6, 5.6), 1.7).shape(C.skin, curve([[17, -98], [19, -110], [30, -116], [41, -110], [42, -98], [34, -88], [23, -88]], true), 2.1)
  p.shape('#b9b3ae', curve([[20, -108], [26, -118], [38, -118], [46, -108], [43, -94], [38, -102], [30, -110]], true), 1.8)
  p.lines([curve([[20, -101], [22, -99.4], [25, -100.6]]), curve([[28, -101], [31, -99.4], [34, -101]]), curve([[22, -92], [25, -90.6], [28, -92]])], 1.5)
  // The grill and five cobs.
  p.shape('#5b5046', curve([[-58, -30], [-8, -30], [-14, -8], [-52, -8]], true, 3), 2.2).line([[-50, -8], [-54, 0]], 2.4).line([[-16, -8], [-12, 0]], 2.4)
  p.fill('#ff7a2a', rect(-55, -34, 44, 5, 2), 0).fill('#ffd257', rect(-46, -33.4, 10, 3.4, 1.6), 0).fill('#ffd257', rect(-28, -33.4, 8, 3.4, 1.6), 0)
  for (let i = 0; i < 5; i++) p.at(-52 + i * 10, -38, () => {
    p.shape(i % 2 ? '#e9b23c' : '#f3cd62', curve([[-9, 0], [-6, -4], [6, -4], [11, 0], [6, 4], [-6, 4]], true, 4), 1.7).line([[-4, 0], [5, 0]], 1.1, '#a8691f')
      .line([[11, 0], [17, -2]], 2, '#8fae62')
  }, -0.5)
  p.line(curve([[24, -74], [8, -62], [-6, -56]]), 9.4).line(curve([[24, -74], [8, -62], [-6, -56]]), 6, '#7a5a86').shape(C.skin, oval(-9, -55, 4.6), 1.6)
  p.at(-9, -55, () => p.shape('#d9b06a', curve([[0, 0], [-10, -9], [-10, -22], [2, -28], [13, -20], [12, -7]], true), 1.8)
    .lines([[[1, -2], [-5, -20]], [[1, -2], [2, -24]], [[1, -2], [8, -18]]], 1, '#8a5a26'), fan)
  p.at(-66, -13, () => p.shape(C.paper, [[-33, -12], [32, -14], [33, 12], [-32, 14]], 2).text('BẮP NƯỚNG', 0, 0.4, 12, C.brick), -0.05)
}
/** Sells the thing you need one second later. */
function seller(p: Print): void {
  p.fill(C.dark, oval(-9, -3, 10, 4.4), 0).fill(C.dark, oval(10, -3, 10, 4.4), 0)
  p.shape('#4b5570', [[-16, -78], [16, -78], [17, -5], [4, -5], [0, -56], [-4, -5], [-17, -5]], 2.2)
  p.shape('#4f8f86', curve([[-7, -130], [7, -130], [20, -122], [22, -72], [-22, -72], [-20, -122]], true), 2.3)
  p.shape(C.paper, [[-19, -112], [19, -112], [19, -80], [-19, -80]], 1.9).text('ÁO MƯA', 0, -102, 9.4, C.brick).text('10K', 0, -89, 14, C.brick)
  // One of each colour over the arm, and one held up for the gentleman.
  p.line(curve([[17, -118], [34, -112], [50, -128]]), 10).line(curve([[17, -118], [34, -112], [50, -128]]), 6.4, '#4f8f86').shape(C.skin, oval(51, -130, 4.6), 1.6)
  p.shape('#f0a9bf', curve([[40, -132], [64, -134], [72, -104], [76, -66], [58, -62], [36, -64], [36, -100]], true), 2.1)
    .lines([curve([[46, -122], [44, -96], [44, -72]]), curve([[60, -122], [64, -98], [66, -74]])], 1.5, '#fbdbe4')
  p.line(curve([[-17, -118], [-34, -104], [-20, -92]]), 10).line(curve([[-17, -118], [-34, -104], [-20, -92]]), 6.4, '#4f8f86').shape(C.skin, oval(-18, -91, 4.4), 1.5)
  for (const [x, c] of [[-36, '#e9cf6a'], [-31, '#9cc8e8'], [-26, '#f0a9bf']] as const) p.shape(c, curve([[x - 5, -104], [x + 4, -104], [x + 5, -70], [x - 6, -68]], true, 3), 1.6)
  p.at(0, -131, () => {
    p.shape(C.skin, oval(0, -17, 14, 15.4), 2.1).shape(C.skin, oval(14, -16, 3.2, 4.6), 1.5)
    p.shape('#33507a', curve([[-15, -23], [-13, -34], [0, -39], [12, -35], [15, -26], [25, -25], [26, -21], [12, -22], [-14, -22]], true), 2)
    p.dot(3, -16, 1.9).dot(10.6, -16, 1.9).shape('#fffbe8', curve([[0, -10], [6, -8], [12, -10], [9, -4], [3, -4]], true, 4), 1.4)
  })
}
/** New jacket, new trousers, the label still on the sleeve. No raincoat, thank you. */
function gentleman(p: Print): void {
  back(p, 0, { coat: '#5470a8', legs: '#3d5180', h: 168 })
  p.line([[0, -70], [0, -96]], 1.6).fill('#fffbe8', rect(-7, -135, 14, 4, 1), 0)
  p.line([[27, -88], [34, -80]], 1.2).shape('#fffbe8', [[31, -82], [41, -78], [36, -64], [27, -68]], 1.5).line([[32, -76], [37, -74]], 1.1, C.red)
}
/** What becomes of a new suit when the dragon spits. It drips from everything he has, and stands in his shoes. */
let wet = 0
function drenched(g: CanvasRenderingContext2D, time: number): void {
  // It takes the water most of a second to come down.
  wet = Math.max(wet, ease((show.t - WATER[0] - 0.7) / 0.5))
  if (wet < 0.2) return
  g.lineCap = 'round'
  g.fillStyle = seen('#7f98dc')
  g.beginPath()
  g.ellipse(2, 2, 44 * wet, 6 * wet, 0, 0, Math.PI * 2)
  g.fill()
  // His hair has come down, and his jacket shines.
  g.lineWidth = 3.4
  g.strokeStyle = C.black
  g.beginPath()
  for (const [x, y, long] of [[-12, -160, 15], [-6, -164, 13], [0, -165, 16], [6, -164, 12], [12, -160, 15]] as const) {
    g.moveTo(x, y)
    g.quadraticCurveTo(x * 1.15, y + long * 0.5, x * 1.05, y + long)
  }
  g.stroke()
  g.lineWidth = 2.4
  g.strokeStyle = seen('#cfe0ff')
  g.beginPath()
  for (const [x, y, long] of [[-15, -112, 20], [-8, -104, 13], [15, -110, 24], [7, -92, 12], [-12, -52, 22], [11, -46, 18]] as const) {
    g.moveTo(x, y)
    g.lineTo(x * 1.04, y + long)
  }
  // From the hair, the shoulders, the elbows, the hem, and the label.
  for (const [i, [x, y]] of ([[-13, -145], [13, -145], [-23, -112], [23, -112], [-27, -84], [27, -84], [-16, -62], [0, -62], [16, -62], [36, -64]] as const).entries()) {
    const t = (time * 1.5 + i * 0.37) % 1
    const fall = y + t * t * -y
    g.moveTo(x + (x > 0 ? 3 : -3) * t, fall)
    g.lineTo(x + (x > 0 ? 3 : -3) * t, Math.min(0, fall + 3 + t * 7))
  }
  g.stroke()
}
/** A father who can no longer see anything, and somebody who sees everything. Heads come later. */
function family(p: Print): void {
  back(p, 34, { coat: '#a8586a', legs: '#39415e', h: 156 })
  p.shape('#d98a4a', curve([[52, -92], [66, -96], [70, -72], [54, -68]], true), 2).line(curve([[42, -122], [60, -112], [66, -92]]), 2.4)
  back(p, -28, { coat: '#4f7a72', legs: '#4a4048', h: 170 })
  // The one on his shoulders holds on to his hair.
  p.at(-28, -139, () => {
    p.shape('#e2b23f', curve([[-7, -46], [7, -46], [14, -38], [16, -16], [-16, -16], [-14, -38]], true), 2.2)
    p.shape('#6a4a7a', curve([[-16, -18], [16, -18], [21, -2], [22, 12], [14, 12], [10, -4], [-10, -4], [-14, 12], [-22, 12], [-21, -2]], true), 2.1)
    for (const x of [-18, 18]) p.shape(C.skin, oval(x, 17, 4.4, 5.4), 1.6)
  })
}
/** They have not come for the dragon. */
const KIDS = 38.8
function fans(p: Print, clap: 0 | 1 | 2): void {
  const kids = [[-74, 114, '#c96a5a', '#3f4a66'], [-26, 128, '#5f8f7a', '#5a4458'], [22, 110, '#d9a23f', '#4a5a7a'], [70, 122, '#7a6ab0', '#4a3d31']] as const
  kids.forEach(([x, h, coat, legs], i) => p.at(x, 0, () => {
    p.fill(C.dark, oval(-9, -3, 9, 4.4), 0).fill(C.dark, oval(9, -3, 9, 4.4), 0)
    p.shape(legs, [[-15, -70], [15, -70], [14, -5], [3, -5], [0, -50], [-3, -5], [-14, -5]], 2.2)
    p.shape(coat, curve([[-7, -118], [7, -118], [20, -110], [23, -66], [-23, -66], [-20, -110]], true), 2.3)
    const holds = i === 1 || i === 2
    for (const m of [-1, 1]) {
      const [hx, hy] = holds ? [13, -78] : clap === 1 ? [2, -106] : clap ? [12, -102] : [14, -84]
      const arm = curve([[m * 18, -106], [m * 25, -90], [m * hx, hy]])
      p.line(arm, 10).line(arm, 6.6, coat).shape(C.skin, oval(m * hx, hy - 2, 4.8, holds ? 5 : 6), 1.6)
    }
    p.at(0, -119, () => {
      p.shape(C.skin, oval(0, -19, 17, 17.6), 2.1)
      p.shape(C.black, i % 2 ? curve([[-18, -16], [-18, -32], [0, -40], [18, -32], [18, -16], [12, -28], [-12, -28]],
        true) : curve([[-18, -8], [-20, -28], [0, -40], [20, -28], [18, -8], [13, -14], [13, -27], [-12, -27], [-13, -14]], true), 1.8)
      // Horns on a hoop, two for the price of a noodle soup.
      for (const m of [-1, 1]) p.shape('#e9d6a4', curve([[m * 5, -36], [m * 8, -50], [m * 17, -60], [m * 22, -58], [m * 15, -48], [m * 13, -34]], true, 4), 1.8)
        .shape('#fbf4e2', curve([[m * 15, -32], [m * 26, -36], [m * 31, -29], [m * 22, -25]], true, 4), 1.6)
      p.line(curve([[-17, -30], [0, -40], [17, -30]]), 2.6, C.red)
      p.dot(-6.5, -18, 2.1).dot(6.5, -18, 2.1).fill(C.pink, oval(-11, -12, 3.6, 2.6), 0).fill(C.pink, oval(11, -12, 3.6, 2.6), 0)
      if (clap) p.shape('#8a2a20', curve([[-6, -12], [0, -11], [6, -12], [3, -4], [-3, -4]], true, 4), 1.5)
        .lines([curve([[-9, -23], [-6.5, -25], [-4, -23]]), curve([[4, -23], [6.5, -25], [9, -23]])], 1.4)
      else p.line(curve([[-5, -10], [0, -7.4], [5, -10]]), 1.6)
    })
  }, 0, h / 158))
  p.at(-2, -48, () => {
    p.shape(C.paper, [[-44, -15], [42, -17], [44, 15], [-43, 17]], 2.1).text('DÊ ƠI!', 0, 0.6, 25, C.brick)
    for (const x of [-32, -13, 14, 32]) p.shape(C.skin, oval(x, -16, 3.6, 4), 1.4)
  }, -0.03)
}
/** Whoever sells them always has one that is flying away. */
function balloons(p: Print): void {
  const knot: Pt = [10, -118]
  const all = [[-40, -262, 25, '#e05a4a'], [40, -276, 26, '#5aa0d8'], [-8, -300, 27, '#f2c14e'], [66, -226, 22, '#7fc08a'], [-58, -212, 21, '#c98ad0']] as const
  p.lines(all.map(([x, y, r]) => curve([[x, y + r + 5], [(x + knot[0]) / 2 + 3, (y + knot[1]) / 2 + 12], knot], false, 5)), 1.3, '#d8cde8')
    .line(curve([[6, -196], [12, -156], knot]), 1.3, '#d8cde8')
  for (const [x, y, r, c] of all) p.shape(c,
    curve([[x, y - r], [x + r * 0.86, y - r * 0.4], [x + r * 0.7, y + r * 0.6], [x, y + r], [x - r * 0.7, y + r * 0.6], [x - r * 0.86, y - r * 0.4]], true), 2.1)
    .fill('#fffbe8', oval(x - r * 0.34, y - r * 0.42, r * 0.16, r * 0.26), 0).shape(c, [[x - 4, y + r + 5], [x + 4, y + r + 5], [x, y + r - 1]], 1.4)
  // This year's animal, blown up a little too far.
  p.at(6, -226, () => {
    for (const m of [-1, 1]) p.shape('#e9d6a4', curve([[m * 6, -24], [m * 10, -38], [m * 21, -44], [m * 24, -38], [m * 16, -32], [m * 14, -20]], true, 4), 1.8)
      .shape('#fbf4e2', curve([[m * 20, -12], [m * 36, -16], [m * 40, -8], [m * 24, -2]], true, 4), 1.8)
    p.shape('#fbf4e2', oval(0, 0, 27, 28), 2.2).dot(-9, -5, 3).dot(9, -5, 3).shape(C.pink, oval(0, 8, 8, 5.6), 1.6).line(curve([[-5, 17], [0, 19.6], [5, 17]]), 1.7)
      .shape('#e9d6a4', curve([[-6, 25], [6, 25], [2, 40]], true, 3), 1.6)
  })
  p.fill(C.dark, oval(-9, -3, 10, 4.4), 0).fill(C.dark, oval(10, -3, 10, 4.4), 0)
  p.shape('#3f4a66', [[-16, -78], [16, -78], [17, -5], [4, -5], [0, -56], [-4, -5], [-17, -5]], 2.2)
  p.shape('#b0563f', curve([[-7, -130], [7, -130], [20, -122], [22, -72], [-22, -72], [-20, -122]], true), 2.3)
  p.line(curve([[17, -118], [28, -102], [12, -116]]), 10).line(curve([[17, -118], [28, -102], [12, -116]]), 6.4, '#b0563f').shape(C.skin, oval(10, -118, 4.8), 1.6)
  p.line(curve([[-17, -118], [-27, -98], [-20, -80]]), 10).line(curve([[-17, -118], [-27, -98], [-20, -80]]), 6.4, '#b0563f').shape(C.skin, oval(-19, -77, 4.4), 1.5)
}

// On the river ---------------------------------------------------------------------------------------

/** Dinner on the water: rice, fish, karaoke. Its figurehead has never seen anybody so big in the family. */
const BULBS: readonly Pt[] = [...Array.from({ length: 9 }, (_, i): Pt => [-126 + i * 27, -61.5 + Math.abs(i - 4) * 0.9]),
  ...Array.from({ length: 9 }, (_, i): Pt => [-146 + i * 30, -24 - (i ? 0 : 3)])]
function dinner(p: Print): void {
  const wood = '#7a4438'
  p.shape('#3f5f7a', curve([[-172, -34], [-120, -27], [40, -26], [118, -30], [158, -48], [150, -16], [128, 1], [-140, 2], [-164, -12]], true), 2.2)
  p.inside(curve([[-172, -34], [-120, -27], [40, -26], [118, -30], [158, -48], [150, -16], [128, 1], [-140, 2], [-164, -12]], true),
    () => p.fill('#2b4560', curve([[-180, -12], [-100, -9], [60, -9], [160, -20], [160, 10], [-180, 10]], true), 0)
    .fill('#e9d9b4', curve([[-180, -20], [-100, -16], [60, -16], [160, -30], [160, -26], [60, -12], [-100, -12], [-180, -16]], true), 0))
  // The dining room, everybody at the window but nobody looking out of it.
  p.shape(wood, rect(-128, -62, 218, 34, 2), 2)
  for (let i = 0; i < 6; i++) {
    const x = -111 + i * 36
    const pane = [...rect(x - 13, -57, 26, 26, 3)]
    p.shape('#ffd98a', pane, 1.6).inside(pane, () => {
      for (const [dx, h] of i % 3 === 1 ? [[-7, 15], [8, 12]] : i % 3 ? [[0, 14]] : [[-8, 13], [6, 16]])
        p.fill('#4a2a3a', curve([[x + dx! - 5, -30], [x + dx! - 4.6, -30 - h! * 0.6], [x + dx!, -30 - h! * 0.75], [x + dx! + 4.6, -30 - h! * 0.6], [x + dx! + 5, -30]], true, 3),
        0).dot(x + dx!, -31 - h!, 3.6, '#4a2a3a')
      if (i % 3 === 1) p.line([[x - 2, -41], [x + 1, -45]], 2, '#4a2a3a')
    })
  }
  p.shape('#4f7f72', curve([[-150, -68], [-128, -66], [-20, -74], [92, -66], [112, -70], [98, -58], [-20, -63], [-136, -58]], true), 2)
  p.shape(C.paper, rect(-62, -86, 74, 15, 2), 1.7).text('MÌ QUẢNG', -25, -78, 11, C.brick)
  // The small cousin at the bow.
  p.fill(RUST, curve([[108, -28], [116, -46], [128, -58], [146, -58], [140, -44], [142, -26]], true), 0)
    .fill(GOLD, curve([[113, -28], [120, -45], [130, -55], [142, -54], [134, -42], [135, -26]], true), 0)
  p.at(134, -64, () => head(p), -0.1, 0.25)
  // Upstairs somebody sings with his eyes shut.
  p.at(54, -67, () => {
    p.shape('#e9e2f0', curve([[-9, 0], [-9, -19], [0, -24], [9, -19], [9, 0]], true, 4), 1.7).shape(C.skin, oval(0, -31, 7.6, 8.4), 1.6)
      .shape(C.black, curve([[-8, -31], [-6, -40], [3, -41], [8, -35], [2, -36], [-5, -34]], true, 4), 1.2)
    p.line(curve([[-5, -31], [-3, -29.6], [-1, -31]], false, 3), 1.2).line(curve([[2, -31], [4, -29.6], [6, -31]], false, 3), 1.2).fill('#7c2a20', oval(1, -26.4, 2.8, 2.2), 0)
    p.line([[8, -17], [13, -12], [5, -22]], 5).line([[8, -17], [13, -12], [5, -22]], 3, '#e9e2f0').line([[5, -22], [1, -25]], 2.6)
    p.line(curve([[-8, -17], [-19, -24], [-24, -35]]), 5).line(curve([[-8, -17], [-19, -24], [-24, -35]]), 3, '#e9e2f0')
  })
  for (const [x, y] of BULBS) p.dot(x, y, 3, '#fff3c4')
}

/** He has seen it a hundred times. The fish are down there. */
function angler(p: Print): void {
  p.line(curve([[14, -34], [-34, -66], [-78, -76]]), 1.8, '#d9b06a').line(curve([[-78, -76], [-81, -40], [-80, -4]], false, 5), 0.9, '#d8cde8')
  p.shape('#37506e', curve([[-17, -14], [-19, -34], [-9, -45], [8, -45], [18, -34], [19, -14]], true), 2.1)
  const arm = curve([[12, -40], [22, -28], [12, -31]])
  p.line(arm, 7.4).line(arm, 4.6, '#37506e').shape(C.skin, oval(12, -32, 3.6), 1.4)
  p.shape(C.skin, curve([[-9, -45], [-10, -56], [0, -61], [10, -56], [9, -45], [0, -39]], true), 1.9)
  p.shape('#e2bd72', curve([[-25, -52], [-3, -71], [2, -71], [25, -53], [0, -56]], true, 5), 2).lines([[[-12, -56], [-1, -69]], [[12, -56], [1, -69]]], 0.9, '#8a5a26')
  p.lines([curve([[-6, -50], [-4, -49], [-2, -50]], false, 3), curve([[2, -50], [4, -49], [6, -50]], false, 3)], 1.4)
    .line(curve([[-3, -44], [0, -43.4], [3, -44]], false, 3), 1.3).line([[3, -44], [9, -42]], 1.6, '#fbf4e2').dot(10, -41.8, 1.4, '#ff8a3a')
  // The basket, tarred every spring, and somebody who believes in him.
  p.shape('#8a5a3a', curve([[-40, -20], [0, -15], [40, -20], [36, -4], [20, 5], [-20, 5], [-36, -4]], true), 2.1)
  for (let i = 0; i < 8; i++) p.line(curve([[-34 + i * 9, -16], [-30 + i * 8.4, -6], [-24 + i * 6.6, 3]], false, 3), 1, '#5a3626')
  p.line(curve([[-40, -20], [0, -15], [40, -20]]), 4.6).line(curve([[-40, -20], [0, -15], [40, -20]]), 2.4, '#c08a52')
  p.shape('#e9a94a', curve([[24, -20], [23, -31], [27, -36], [34, -34], [36, -20]], true, 4), 1.6)
    .shape('#e9a94a', curve([[22, -36], [22, -45], [26, -42], [31, -42], [35, -45], [35, -36], [28, -32]], true, 3), 1.6).dot(26, -38.6, 1).dot(31.4, -38.6, 1)
    .line(curve([[36, -22], [43, -26], [41, -34]]), 2.6).line(curve([[36, -22], [43, -26], [41, -34]]), 1.4, '#e9a94a')
}
/** Up to his chest in the Hàn river since half past seven, with a lamp on his hat. */
function wader(p: Print): void {
  p.line([[10, -20], [52, -46]], 2.6, '#c08a52').shape('#6f8f96', curve([[50, -52], [70, -46], [74, -28], [60, -14], [48, -30]], true), 1.5)
    .lines([[[54, -46], [62, -18]], [[62, -48], [68, -24]], [[50, -34], [72, -38]]], 0.8, '#3a4a5c')
  p.shape('#6a4a6a', curve([[-16, 2], [-17, -18], [-8, -27], [8, -27], [17, -18], [16, 2]], true), 2)
  p.line(curve([[12, -22], [22, -16], [26, -29]]), 6.6).line(curve([[12, -22], [22, -16], [26, -29]]), 4, '#6a4a6a').shape(C.skin, oval(27, -30, 3.4), 1.3)
  p.shape(C.skin, oval(-1, -38, 9, 10), 1.8).shape('#e2bd72', curve([[-26, -40], [-3, -58], [1, -58], [23, -42], [-1, -45]], true, 5), 1.9).fill('#fff3c4', oval(-14, -47, 4, 3.4), 0)
  p.dot(-7, -37, 1.4).dot(-1, -37, 1.4).line(curve([[-7, -31], [-4, -30], [-1, -31]], false, 3), 1.3)
  p.lens(0, 3, 62, 3, seen('#8f88c8')).lens(4, 8, 40, 2, seen('#6b5f9c'))
}

export const land: Land = {
  light: {
    sky: [[0, seen('#090d20')], [0.55, seen('#1f1c47')], [1, seen('#6b3a66')]],
    haze: seen('#6b3a66'),
    tint: TINT,
    coat: '#d9c6e0',
    dark: 1,
  },
  cuts: {
    town: {
      // Down the Hàn river: the old bank with the tower everybody calls the corn cob, the bridge that swings aside for ships, the hotels by the sea, Sơn Trà.
      w: 1900, h: 210, under: 6, sharp: 0.7,
      draw(p) {
        const r = rng(14)
        const [hill, back, front] = [seen('#3a2753'), seen('#271d44'), seen('#17132f')]
        p.block(hill, curve([[40, 4], [110, -22], [230, -72], [370, -112], [520, -124], [680, -114], [820, -84], [910, -50], [960, 4]], true, 8))
        const block = (x: number, w: number, h: number, colour: string, lit = 0.12): void => {
          p.fill(colour, [[x, 4], [x, -h], [x + w, -h], [x + w, 4]], 0)
          for (let a = x + 4; a < x + w - 5; a += 8) for (let b = -h + 7; b < -10; b += 10) if (r() < lit) p.fill(r() < 0.75 ? '#ffc45a' : '#ff9a6a', rect(a, b, 4, 5, 0), 0)
        }
        for (let x = -960; x < -250; ) { const w = 26 + r() * 40; block(x, w, 26 + r() ** 2 * 84, back, 0.05); x += w + r() * 5 }
        for (let x = 110; x < 960; ) { const w = 22 + r() * 34; block(x, w, 24 + r() ** 1.6 * 74, back, 0.05); x += w + r() * 6 }
        for (let x = -960; x < -290; ) { const w = 30 + r() * 46; block(x, w, 16 + r() ** 2 * 62, front); x += w + r() * 14 }
        for (let x = 170; x < 960; ) { const w = 26 + r() * 36; block(x, w, 14 + r() ** 1.4 * 60, front, 0.16); x += w + r() * 12 }
        const cob = curve([[-498, 4], [-500, -60], [-497, -120], [-488, -152], [-470, -160], [-452, -152], [-443, -120], [-440, -60], [-442, 4]], true, 5)
        p.fill(front, cob, 0).inside(cob, () => { for (let y = -148; y < 0; y += 9) p.fill(seen('#4a3a78'), rect(-502, y, 64, 2.4, 0), 0) })
        p.line([[-470, -160], [-470, -186]], 1.6, front)
        // Twin towers, taller than sense.
        for (const x of [198, 226]) { block(x, 20, 172, front, 0.2); p.line([[x + 10, -172], [x + 10, -190]], 1.4, front) }
        p.fill(seen('#2a2350'), rect(-330, -20, 460, 5, 0), 0)
        for (let i = 1; i <= 9; i++) for (const s of [-1, 1]) p.line([[-130, -104 + i * 3], [-130 + s * i * 17, -20]], 1, seen('#7a6ab8'))
        p.fill(seen('#5b4f92'), [[-136, 0], [-133, -112], [-127, -112], [-124, 0]], 0)
      },
    },
    rail: {
      // The far railing, and a thousand people twelve pixels high. They are what makes it huge.
      w: 484, h: 30, under: 3,
      draw(p) {
        for (let i = 0; i < 46; i++) {
          const x = -238 + i * 10.4 + p.random() * 5
          const h = 11 + p.random() * 5
          p.fill(i % 5 ? '#1c1738' : '#2c2450', curve([[x - 2.8, -4], [x - 3.2, -4 - h * 0.7], [x, -5 - h * 0.78], [x + 3.2, -4 - h * 0.7], [x + 2.8, -4]], true, 3), 0)
            .dot(x, -5 - h, 2.1, '#1c1738')
        }
        p.fill(seen('#7a78c0'), rect(-243, -8.4, 486, 2, 0), 0).fill(seen('#2c2650'), rect(-243, -3, 486, 4, 0), 0).fill(seen('#5066c8'), rect(-243, -0.4, 486, 2.2, 0), 0)
      },
    },
    tail: stretch(TAIL, 330, 330, 0, (p) => {
      for (const [a, n, b] of [[-2.9, 88, 0.5], [-2.5, 104, 0.42], [-2.1, 112, 0.3], [-1.7, 104, 0.1], [-1.28, 84, -0.2]] as const) tongue(p, -60, -206, a, n, 34, b)
      p.fill(RUST, oval(-59, -206, 15), 0).fill('#fbc23f', oval(-59, -206, 11.4), 0)
    }, [{ x: -76, y: -250, r: 110, strength: 0.9, colour: '#ffdc9a' }]),
    small: stretch(SMALL, 372, 290, 25),
    big: stretch(BIG, 600, 460, 25),
    // Nobody has ever found out how she got up there.
    her: { w: 32, h: 27, under: 2, draw: (p) => p.at(0, 0, () => hooded(p), 0.02, 0.16) },
    neck: {
      w: 430, h: 500, under: 4,
      lamps: [...glowing(NECK), { x: 70, y: -300, r: 150, strength: 1, colour: '#ffdc9a' }, { x: 150, y: -310, r: 100, strength: 0.7, colour: '#ffdc9a' },
        { x: -30, y: -330, r: 120, strength: 0.8, colour: '#ffdc9a' }],
      draw(p) {
        p.inside(rect(-215, -500, 430, 503, 0), () => body(p, NECK))
        p.at(22, -272, () => head(p), -0.16)
      },
    },
    dinner: { w: 372, h: 112, lamps: BULBS.map(([x, y]) => ({ x, y, r: 17, strength: 0.75, colour: '#ffdc9a' })).concat([-75, -3,
      60].map((x) => ({ x, y: -44, r: 62, strength: 0.7, colour: '#ffc070' })), { x: 146, y: -68, r: 46, strength: 0.9, colour: '#ffdc9a' },
      { x: 54, y: -92, r: 34, strength: 0.6, colour: '#e8d8ff' }), draw: dinner },
    angler: { w: 170, h: 82, lamps: [{ x: 6, y: -48, r: 52, strength: 0.55, colour: '#ffd9a0' }], draw: angler },
    wader: { w: 160, h: 64, lamps: [{ x: -14, y: -47, r: 60, strength: 0.9, colour: '#fff3c4' }], draw: wader },
    // The eye, when it is awake.
    awake: { ...DARK, lamps: [{ x: EYE[0], y: EYE[1], r: 74, strength: 1, colour: '#fff0c0' }, { x: 118, y: -296, r: 60, strength: 0.7, colour: '#ff9a4a' }] },
    mist: { ...DARK, lamps: [[330, -330, 210], [500, -220, 240], [620, -80, 230]].map(([x, y, r]) => ({ x: x!, y: y!, r: r!, strength: 0.7, colour: '#dbe8ff' })) },
    kerb: {
      w: 484, h: 16, under: 4,
      draw: (p) => void p.fill(seen('#4d4678'), rect(-243, -9, 486, 12, 0), 0).fill(seen('#8f88c8'), rect(-243, -10.4, 486, 2.6, 0), 0)
        .fill(seen('#5a78e8'), rect(-243, -5, 486, 2.6, 0), 0),
    },
    crowd: { w: 330, h: 122, lamps: [[-50, -28, '#ff6a4a'],
      [132, -28, '#ff6a4a']].map(([x, y, colour]) => ({ x: x as number, y: y as number, r: 26, strength: 0.6, colour: colour as string })), draw: (p) => crowd(p, CROWDS[0]!) },
    crowd2: { w: 330, h: 122, lamps: [[-136, -28, '#ff6a4a'],
      [72, -28, '#ff6a4a']].map(([x, y, colour]) => ({ x: x as number, y: y as number, r: 26, strength: 0.6, colour: colour as string })), draw: (p) => crowd(p, CROWDS[1]!) },
    phones: { w: 330, h: 122, lamps: raised(CROWDS[0]!).map(([x, y]) => ({ x, y, r: 21, strength: 0.75, colour: '#e8d8ff' })), draw: (p) => phones(p, CROWDS[0]!) },
    phones2: { w: 330, h: 122, lamps: raised(CROWDS[1]!).map(([x, y]) => ({ x, y, r: 21, strength: 0.75, colour: '#e8d8ff' })), draw: (p) => phones(p, CROWDS[1]!) },
    arm: {
      // An arm with a phone at the end of it, for everybody at the railing.
      w: 40, h: 78, under: 6, lamps: [{ x: 0, y: -62, r: 40, strength: 0.8, colour: '#e8d8ff' }],
      draw(p) {
        p.line([[7, 0], [3, -44]], 12).line([[7, 0], [3, -44]], 8.4, '#c98f68').shape(C.skin, oval(2, -50, 6, 7), 1.7).shape('#15112a', rect(-17, -72, 34, 20, 3), 1.8)
          .fill('#343a86', rect(-14.6, -69.6, 29, 15, 1), 0)
        p.line(curve([[-13, -57], [-8, -65], [-3, -58], [1, -66], [6, -65]], false, 4), 3, '#ffd257').fill('#ff8a3a', curve([[7, -65], [13, -69], [11, -65], [14, -62]], true, 3), 0)
      },
    },
    bars: {
      // One field of the railing, from post to post.
      w: 132, h: 100, under: 4,
      draw(p) {
        const [steel, light, line] = [seen('#443d70'), seen('#7a72ab'), '#1c1536']
        for (const y of [-62, -34]) p.line([[-62, y], [62, y]], 2, seen('#5b5388'))
        p.shape(steel, rect(-64, -89, 128, 6, 3), 1.6, line).fill('#e8b86a', rect(-62, -88.6, 124, 1.8, 1), 0)
        p.shape(steel, [[-65, 1], [-63.4, -90], [-58.6, -90], [-57, 1]], 1.6, line).fill(light, rect(-63.4, -86, 1.6, 84, 0), 0)
      },
    },
    nape: { w: 40, h: 40, under: 8, draw: (p) => nape(p, false) },
    plait: { w: 40, h: 40, under: 30, draw: (p) => nape(p, true) },
    gape: { w: 48, h: 44, under: 8, draw: (p) => gape(p, false) },
    gasp: { w: 52, h: 44, under: 20, draw: (p) => gape(p, true) },
    family: { w: 150, h: 200, draw: family },
    coats: { w: 200, h: 180, draw: (p) => {
      raincoat(p, -60, '#e9cf6a', '#fff3b8', 150, false)
      raincoat(p, 0, '#9cc8e8', '#dff0fb', 172, false)
      raincoat(p, 58, '#f0a9bf', '#fbdbe4', 160, false)
    } },
    coated: { w: 200, h: 180, draw: (p) => {
      raincoat(p, -60, '#e9cf6a', '#fff3b8', 150, true)
      raincoat(p, 0, '#9cc8e8', '#dff0fb', 172, true)
      raincoat(p, 58, '#f0a9bf', '#fbdbe4', 160, true)
    } },
    gentleman: { w: 90, h: 140, draw: gentleman },
    seller: { w: 160, h: 180, draw: seller },
    corn: { w: 190, h: 130, lamps: [{ x: -32, y: -34, r: 110, strength: 1, colour: '#ffb060', flicker: true }], draw: (p) => corn(p, 0) },
    corn2: { w: 190, h: 130, draw: (p) => corn(p, -0.5) },
    balloons: { w: 200, h: 340, lamps: [[-40, -262, '#ff9a8a'], [40, -276, '#9ad0ff'], [-8, -300, '#ffe08a'], [66, -226, '#b0f0c0'], [-58, -212, '#f0c0ff'],
      [6, -226, '#fff0d8']].map(([x, y, colour]) => ({ x: x as number, y: y as number, r: 52, strength: 0.7, colour: colour as string })), draw: balloons },
    fans: { w: 190, h: 190, draw: (p) => fans(p, 0) },
    clap: { w: 190, h: 190, draw: (p) => fans(p, 1) },
    clap2: { w: 190, h: 190, draw: (p) => fans(p, 2) },
    // Nothing to see here but the light of the fire.
    glare: {
      ...DARK,
      lamps: [[210, -314, 130, 1], [300, -350, 190, 1], [390, -390, 220, 1],
        [450, -450, 170, 0.9]].map(([x, y, r, strength]) => ({ x: x!, y: y!, r: r!, strength: strength!, colour: '#ffcf9a', flicker: true })).concat({ x: 330, y: -260, r: 900,
        strength: 0.3, colour: '#ff8a4a', flicker: true }),
    },
  },
  plain: { wash: [[0, seen('#4a2f5c')], [0.3, seen('#3a3058')], [1, seen('#2a2548')]], marks: 'none', ink: seen('#3c3266'), paint: lanes },
  bank: { deep: 30, wash: [[0, seen('#3a3560')], [1, seen('#221f44')]], marks: 'paving', ink: seen('#5a78e8') },
  near: { wash: [[0, seen('#2e2553')], [1, seen('#090e20')]], marks: 'lens', ink: seen('#2a2550'), shine: seen('#5a4a86'), mirror: 0.8, glitter: 1, paint: river },
  show,
  road: { tar: seen('#4a4466'), edge: seen('#2c2848'), line: seen('#8f86b8') },
  lay({ put, live }) {
    put('town', 25, 0.04)
    for (let i = -2; i <= 2; i++) put('rail', 25, 0.1, { dx: i * 4.84 })
    // All of it hangs together, so all of it is moved by hand. The edge of the deck is as large on every page, so there is `up` for whoever rides on its back.
    const parts: { look: Look; x: number; up: number; own: boolean }[] = []
    const part = (x: number, look: Look = {}, own = true): Look => {
      Object.assign(look, { rides: 1, dx: 99 })
      parts.push({ look, x, up: look.up ?? 0, own })
      return look
    }
    Object.assign(show, { t: 0, last: -1, at: -1, x: 99 })
    live(HALF_WAY, 0.39, ({ g, time, past }) => {
      const half = g.canvas.width / 200 / g.getTransform().a
      const { size, down } = Object.assign(show, half > 3.6 ? { size: 1, down: 0 } : PHONE)
      const x = swim(past, half, size)
      tick(time, x, half, past + HALF_WAY)
      const { here } = show
      for (const { look, x: from, up, own } of parts) Object.assign(look, { dx: x + from * (own ? size : 1), alpha: here }, own && { size, up: up * size - down },
        look.mirror !== undefined && { mirror: 0.3 * here })
    }, { rides: 1 })
    for (const [cut, x] of [['tail', -14.55], ['small', -12.2], ['big', -7.42], ['small', -2.75], ['neck', 0]] as const) put(cut, HALF_WAY, 0.4, part(x, { mirror: 0.3 }))
    put('her', HALF_WAY, 0.4005, part(-2.83, { up: 2.59 }))
    for (let i = -3; i <= 3; i++) put('kerb', HALF_WAY, 0.401, part(i * 4.84 - 1, {}, false))
    for (const [bones, x] of [[SMALL, -12.2], [BIG, -7.42], [SMALL, -2.75], [NECK.slice(0, -14), 0]] as const) live(HALF_WAY, 0.402,
      ({ g, time }) => {
        g.globalAlpha = show.here
        scales(g, bones, x * 100, time)
      }, part(x))
    const [glare, mist, awake] = [part(0, { alpha: 0 }), part(0, { alpha: 0 }), part(0, { alpha: 0 })]
    live(HALF_WAY, 0.403, ({ g, time }) => {
      glare.alpha = show.fire
      mist.alpha = show.water
      awake.alpha = show.breath
      g.globalAlpha = show.here
      breath(g, time)
      g.translate(...MOUTH)
      if (show.fire > 0.02) flame(g, time)
      else smoke(g)
      if (show.water > 0.02) water(g, time)
    }, part(0))
    put('glare', HALF_WAY, 0.404, glare)
    put('mist', HALF_WAY, 0.404, mist)
    put('awake', HALF_WAY, 0.404, awake)

    // The crowd, and a phone for nearly everybody in it.
    const lifted: { look: Look; by: number; up: number }[] = []
    const lift = (look: Look, up: number, by: number): Look => {
      lifted.push({ look, by, up })
      return look
    }
    // The goat's friends hold their sign until the last fire is out, or until she is there.
    const [hold, cheer]: Look[] = [{}, { turns: ['clap2'], every: 0.17, alpha: 0 }]
    live(HALF_WAY, 0.41, () => {
      for (const { look, by, up } of lifted) {
        look.up = up - by * (1 - show.phones)
        look.alpha = by ? show.phones : show.here
      }
      cheer!.alpha = show.t > FIRES[2][0] + FIRES[2][1] || show.at > KIDS - 0.6 ? 1 : 0
      hold!.alpha = 1 - cheer!.alpha
    }, { rides: 1 })
    ;[3, 10.5, 18.5, 27, 35, 43, 50.5].forEach((at, i) => {
      put(i % 2 ? 'crowd2' : 'crowd', at, 0.62, lift({}, 0, 0))
      put(i % 2 ? 'phones2' : 'phones', at, 0.61, lift({}, 0, 0.35))
    })

    put('dinner', 16.5, 1.86, { moves: 'float', rides: 0.25 })
    put('wader', 24, 2.5, { size: 1.2 })
    put('angler', 37.5, 1.62, { moves: 'float' })
    // Fish that come to see the light.
    for (const [at, depth] of [[9, 1.5], [22, 1.7], [31, 2.3], [44, 1.8]] as const)
      live(at, depth, ({ g, time }) => {
        const t = (time * 0.7 + at) % 3
        if (t > 1.2) return
        const [x, y, q] = [(t - 0.6) * 62, -(1 - ((t - 0.6) / 0.6) ** 2) * 46, (t - 0.6) * 1.5]
        g.fillStyle = seen('#7a72ab')
        g.fillRect(-48, 0, 30, 1.4)
        g.fillRect(18, 2, 34, 1.4)
        g.translate(x, y)
        g.rotate(q)
        g.fillStyle = '#e4ecff'
        g.beginPath()
        g.moveTo(11, 0)
        g.quadraticCurveTo(0, -8, -10, -1)
        g.lineTo(-17, -6)
        g.lineTo(-15, 6)
        g.lineTo(-10, 1)
        g.quadraticCurveTo(0, 6, 11, 0)
        g.fill()
      })

    // The railing, and who leans on it.
    for (let at = -3; at < 54; at += 1.25 / 0.9) put('bars', at, 0.9)
    /** Everybody watches the dragon until the goat comes by. */
    const watches = (at: number, dx: number, up: number, long: boolean, size = 1, depth = 0.881): void => {
      const eager = 1 + ((at * 7 + dx * 5) % 1)
      put(long ? 'plait' : 'nape', at, depth, { dx, up, size, when: [-99, -eager] })
      put(long ? 'gasp' : 'gape', at, depth, { dx, up, size, when: [-eager, 2.7] })
      put(long ? 'gasp' : 'gape', at, depth, { dx, up, size, flip: true, when: [2.7, 99] })
    }
    put('corn', 7.5, 0.95, { turns: ['corn2'], every: 0.35 })
    put('arm', 14, 0.87, lift({ dx: 0.52 }, 1.16, 0.55))
    put('family', 14, 0.88)
    watches(14, -0.28, 1.36, false)
    watches(14, -0.28, 1.84, false, 0.82, 0.882)
    watches(14, 0.34, 1.25, true)
    put('seller', 24.4, 0.95)
    put('coats', 27, 0.88, { when: [-99, -0.6] })
    put('coated', 27, 0.88, { when: [-0.6, 99] })
    put('fans', KIDS, 0.95, hold)
    put('clap', KIDS, 0.95, cheer)
    // The water comes down on him, who did not need a raincoat.
    put('gentleman', 43, 0.95)
    watches(43, 0, 1.34, false, 1, 0.951)
    live(43, 0.952, ({ g, time }) => drenched(g, time))
    put('balloons', 45.8, 0.88, { moves: 'sway' })
    watches(45.8, 0, 1.31, false)
  },
}
