import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { reeds, ridge } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live } from './land.ts'
import { arm, bough, bunch, dress, facing, hand, leafHat, person, pole, shoe, side, stool, tube } from './mai.ts'

/**
 * Sông Lam, ten in the morning, cool and pale. The road runs on the dyke, so for once we see a river as a kite sees it: it comes out from under
 * Núi Hồng Lĩnh, goes all the way round a bank of maize and mustard, and takes its time.
 */

const HAZE = '#f6ecd0'
/** The darkest there is out there: nothing across the river is black. */
const KEY = '#2f4a55'
const SILVER = '#e7ebdf'
const HILL = { back: '#b9cbc6', lit: '#8fb0b4', shade: '#6d95a1', nearLit: '#8db09a', nearShade: '#64918c' }
const FIELD = { mustard: '#f3cd3c', spark: '#ffe978', ochre: '#d6a322', maize: '#7da65a', blade: '#4d8550', tip: '#b5cd72', grass: '#b7c57c', lip: '#7c9a52' }
const SAND = { lit: '#ecd7a2', full: '#dcbd80', dark: '#bd9759' }
const TILE = { lit: '#c56a4a', shade: '#8f4a3e' }

/** The same number between 0 and 1 for the same n, whenever you ask. */
const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}
/** How high a line is at x. It runs from left to right. */
const along = (line: Path) => (x: number): number => {
  const i = line.findIndex((q) => q[0] >= x)
  if (i < 0) return line.at(-1)![1]
  if (!i) return line[0]![1]
  const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}

// The mountain -----------------------------------------------------------------------------------

/** A gully: narrow where it begins, widest a third of the way down, and it leans with the hill. */
const gully = (x: number, y: number, long: number, wide: number, lean: number): Pt[] =>
  curve([[x, y], [x + wide * 0.5 + lean * 0.2, y + long * 0.3], [x + wide * 0.36 + lean * 0.6, y + long * 0.66], [x + lean, y + long], [x - wide * 0.3 + lean * 0.5, y + long * 0.6], [x - wide * 0.16 + lean * 0.16, y + long * 0.28]], true, 4)
/**
 * Two flat colours and one between them. From every top a spur comes down in teeth; its shade lies to the right of it, as far as the next valley.
 * Smaller spurs leave it on both sides, for the rain has had time.
 */
function range(p: Print, line: Path, lit: string, shade: string, spurs: readonly (readonly [top: number, valley: number])[], fine = 1): void {
  const high = along(line)
  const middle = blend(lit, shade, 0.5)
  p.block(lit, line, 0.3)
  p.inside(line, () => {
    for (const [i, [a, b]] of spurs.entries()) {
      const [w, h, k] = [b - a, -high(a), -high(b)]
      const teeth = Array.from({ length: 6 }, (_, n): Pt => [a + w * ([0, 0.2, 0.08, 0.34, 0.2, 0.46][n]! + (speck(i * 7 + n) - 0.5) * 0.08), -h * (1 - n * 0.2) - (n ? 0 : 8)])
      p.block(shade, [...curve(teeth, false, 5), ...curve([[b + w * 0.5, 8], [b + w * 0.2, -k * 0.34], [b + w * 0.24, -k * 0.62], [b, -k - 8]], false, 5), [(a + b) / 2, -h - 60]], 0.3)
      // On the side of the sun.
      p.fill(middle, bunch([0.34, 0.66, 0.98, 1.3].slice(0, Math.round(4 * fine)).map((t, n) => {
        const x = a - Math.max(26, w * 0.72) * t
        const y = high(x)
        return gully(x + 4, y * (0.9 - speck(i * 5 + n) * 0.16), -y * (0.4 + speck(i + n * 3) * 0.2), Math.max(9, w * 0.2), -12 - 10 * speck(n + i))
      })), 0)
      // And light that has slipped over to the other.
      p.fill(blend(shade, lit, 0.34), bunch([0.42, 0.74].map((t, n) => {
        const y = -h + (h - k) * t
        return gully(a + w * t, y * (0.78 - 0.1 * n), -y * 0.4, w * 0.2, 14 + n * 8)
      })), 0)
    }
  })
}
/** Mist, from this height down to that one, thicker the lower it lies. Only inside of `shape`, or it would show its edges. */
const mistAt = (p: Print, shape: Path, from: number, to: number, colour = HAZE): void =>
  void p.inside(shape, () => p.wash([[0, colour + '00'], [0.72, colour + 'd8'], [1, colour]], rect(-1000, -from, 2000, from - to, 0), undefined, undefined, 0))

/** They say it has ninety-nine peaks, and that the hundredth crane found nowhere to sit. */
const CREST = curve([[-640, 0], [-560, -10], [-486, -30], [-430, -66], [-372, -82], [-318, -74], [-262, -104], [-206, -146], [-162, -158], [-122, -148], [-76, -182], [-26, -232], [14, -254],
  [52, -248], [84, -224], [116, -234], [150, -238], [190, -204], [240, -164], [290, -158], [332, -170], [376, -146], [430, -106], [490, -70], [560, -34], [640, 0]], false, 5)
const BEHIND = curve([[-640, 0], [-560, -40], [-440, -92], [-380, -124], [-330, -112], [-270, -160], [-216, -188], [-160, -180], [-110, -204], [-50, -190], [60, -200], [170, -214], [232, -226], [282, -206], [350, -204],
  [410, -166], [470, -122], [540, -84], [600, -40], [640, 0]], false, 5)
const SPURS = curve([[-640, 0], [-540, -14], [-440, -34], [-350, -46], [-276, -40], [-196, -78], [-140, -94], [-96, -78], [-40, -62], [20, -84], [76, -108], [120, -98], [172, -64], [230, -74], [300, -102], [344, -98],
  [400, -62], [470, -40], [550, -18], [640, 0]], false, 5)
function hongLinh(p: Print): void {
  range(p, BEHIND, '#b3c9ca', '#a0bbc0', [[-380, -330], [-216, -160], [232, 290]], 0.5)
  mistAt(p, BEHIND, 190, 60, '#d3dfd2')
  range(p, CREST, HILL.lit, HILL.shade, [[-372, -318], [-162, -122], [14, 84], [150, 250], [332, 400]])
  mistAt(p, CREST, 128, 26, '#cfdcca')
  range(p, SPURS, HILL.nearLit, HILL.nearShade, [[-350, -280], [-140, -52], [76, 180], [300, 400]], 0.75)
  mistAt(p, SPURS, 66, -2)
}

/** Ranges that belong to other people's songs. */
const distance: Cut = {
  w: 2200, h: 210, sharp: 0.45,
  draw(p) {
    const [back, front] = [ridge(2200, 176, 17, 8, 0.35), ridge(2200, 112, 29, 11, 0.35)]
    p.block('#a9c5c9', back, 0.25)
    mistAt(p, back, 176, 30, '#dfe5d4')
    p.block('#a3c0c0', front, 0.25)
    mistAt(p, front, 112, -2, '#eee9d2')
  },
}

// The valley -------------------------------------------------------------------------------------

/** The far bank of the river, first in the distance, then all round the bend and toward us on the right. */
const OUTER = curve([[-1250, -105], [-900, -104], [-500, -103], [-380, -101], [-240, -97], [-120, -92], [0, -85], [90, -77], [160, -66], [196, -54], [208, -42], [236, -31], [310, -20], [430, -8], [600, 6], [950, 28]], false, 5)
/** The bank in the middle: its far side, and the near one with the cliff of sand. */
const UPPER = curve([[-950, -100], [-500, -99], [-380, -95], [-240, -88], [-120, -80], [-10, -70], [60, -60], [108, -49]], false, 5)
const LOWER = curve([[-950, 0], [-700, -8], [-480, -16], [-320, -22], [-160, -28], [-40, -34], [50, -39], [108, -47]], false, 5)
const [upper, lower] = [along(UPPER), along(LOWER)]
/** A place on it: `t` 0 on the far side, 1 on the edge over the water. */
const on = (x: number, t: number): Pt => [x, upper(x) + (lower(x) - upper(x)) * t]

function valley(p: Print): void {
  p.wash([[0, '#f4eedb'], [0.6, SILVER], [0.86, SILVER], [1, SILVER + '00']], rect(-1250, -108, 2200, 126, 0), undefined, undefined, 0.1)
  // Light lies on the bend.
  for (let i = 0; i < 34; i++) {
    const t = speck(i)
    p.lens(-60 + t * 300 + speck(i + 40) * 60, -76 + speck(i + 80) * 60, 26 + speck(i + 9) * 60, 0.8 + speck(i + 7) * 1.2, i % 3 ? '#fffbea' : '#bcd0cb', 0.9)
  }
  const outer: Pt[] = [...OUTER, [950, -124], [-1250, -124]]
  p.wash([[0, '#dde4c6'], [0.3, '#cbd9b0'], [0.62, '#a9c48c'], [1, '#8fb277']], outer, undefined, undefined, 0.2)
  p.inside(outer, () => {
    // Fields on the other side, no more than strokes.
    for (let i = 0; i < 54; i++) {
      const x = -1240 + i * 41 + speck(i) * 30
      const y = along(OUTER)(x) - 4 - speck(i + 60) * 14
      p.lens(x, y, 60 + speck(i + 20) * 70, 1.4 + speck(i + 5) * 1.6, i % 4 ? '#b9cf98' : '#ecd878', 0.8)
    }
    p.wash([[0, '#dcca96' + '00'], [1, '#dcca96']], [[180, -70], [960, -10], [960, 40], [180, 0]], [300, -26], [306, -14], 0)
  })
  p.fill('#a98f5c', bough(OUTER.filter(([x]) => x > 180), 1.6, 5), 0)
  // Hedges of bamboo, and nobody can count the roofs in them.
  const hedge = Array.from({ length: 86 }, (_, i): readonly [number, number, number] => {
    const x = -1220 + i * 25 + speck(i) * 18
    return [x, along(OUTER)(x) - 7 - speck(i + 30) * 5, 5 + speck(i + 11) * 5]
  })
  p.fill('#a3bfa0', bunch(hedge.map(([x, y, s]) => oval(x, y, s * 1.7, s))), 0)
  p.fill('#d59a7e', bunch(hedge.filter((_, i) => i % 7 === 3).map(([x, y]): Pt[] => [[x - 7, y + 2], [x - 4, y - 4], [x + 5, y - 4], [x + 8, y + 2]])), 0)
  p.wash([[0, HAZE], [0.5, HAZE + 'c0'], [1, HAZE + '00']], rect(-1250, -126, 2200, 40, 0), undefined, undefined, 0)
}

type Crop = 'mustard' | 'maize' | 'greens'
/** Who has planted what: from, to, and between which two rows. */
const PLOTS: readonly (readonly [from: number, to: number, t0: number, t1: number, crop: Crop])[] = [
  [-640, -470, 0, 0.36, 'mustard'], [-470, -330, 0, 0.36, 'maize'], [-330, -190, 0, 0.36, 'mustard'], [-190, -96, 0, 0.36, 'greens'], [-96, 30, 0, 0.4, 'maize'], [30, 104, 0.02, 0.5, 'mustard'],
  [-640, -400, 0.38, 0.66, 'maize'], [-400, -250, 0.38, 0.66, 'greens'], [-250, -120, 0.38, 0.66, 'maize'], [-120, -6, 0.38, 0.62, 'mustard'], [-6, 60, 0.42, 0.62, 'greens'],
  [-640, -440, 0.68, 0.95, 'mustard'], [-440, -330, 0.68, 0.95, 'greens'], [-330, -70, 0.68, 0.95, 'mustard'], [-70, 6, 0.66, 0.95, 'maize'], [6, 98, 0.64, 0.95, 'mustard'],
]
/** Somebody far away: legs, a coat, a head, perhaps a hat. `h` is how tall. */
function soul(p: Print, x: number, y: number, h: number, coat: string, { hat, legs = KEY, up, bent }: { hat?: string; legs?: string; up?: boolean; bent?: boolean } = {}): void {
  p.at(x, y, () => {
    p.fill(legs, [[-2.6, 0], [-2.2, -8.4], [2.4, -8.4], [2.8, 0], [0.9, 0], [0.2, -5], [-0.9, 0]], 0)
    p.at(0, -8, () => {
      p.fill(coat, curve([[-3, 1.4], [-3.2, -4.6], [0, -6], [3.2, -4.6], [3, 1.4]], true, 3), 0)
      if (up) p.fill(coat, bough([[2, -4], [5.6, -7], [6.4, -11]], 2.2, 1.7), 0)
      if (bent) p.fill(coat, bough([[1, -4], [4, 0], [5, 4]], 2.1, 1.6), 0)
      p.dot(0, -7.8, 2.2, C.skin)
      if (hat) p.fill(hat, [[-4.6, -8], [0, -12], [4.6, -8]], 0)
      else p.fill('#2a2a2c', oval(-0.2, -8.8, 2.4, 1.7), 0)
    }, bent ? 0.9 : 0)
  }, 0, h / 18)
}
const LEAF_HAT = '#f4e4b4'

/** Upstream it ends under the bridge, in bamboo. */
const LEFT = -660
/** Every winter the river lends them this bank, and every autumn it wants it back. */
function tongue(p: Print): void {
  const [far, close] = [UPPER, LOWER].map((line) => line.filter(([x]) => x > LEFT)) as [Pt[], Pt[]]
  const round = curve([[LEFT, lower(LEFT)], [LEFT - 36, -24], [LEFT - 52, -50], [LEFT - 38, -78], [LEFT, upper(LEFT)]], false, 6)
  const ground: Pt[] = [...far, ...[...close].reverse(), ...round]
  // A beach, then the cliff the floods have cut.
  const cliff = (x: number): number => 4 + 9 * Math.min(1, Math.max(0, (108 - x) / 190)) + Math.sin(x * 0.05) * 1.4 + Math.sin(x * 0.17) * 0.8
  const edge = [[LEFT - 20, -13], ...close] satisfies Pt[]
  const foot = edge.map(([x, y]): Pt => [x, y + cliff(x)])
  p.wash([[0, SAND.lit], [0.7, SAND.lit], [1, '#cfc49c']], [...edge, [128, -44], ...[...foot].reverse().map(([x, y], i): Pt => [x + 14, y + 4 + 3.4 * Math.abs(Math.sin(i * 0.31))])], undefined, undefined, 0.15)
  const wall: Pt[] = [...edge, ...[...foot].reverse()]
  p.block(SAND.full, wall, 0.4)
  p.inside(wall, () => {
    p.fill(SAND.dark, bunch(Array.from({ length: 21 }, (_, i): Pt[] => {
      const x = -640 + i * 36 + speck(i) * 14
      const [y, c] = [lower(x), cliff(x)]
      return curve([[x, y - 1], [x + 7 + speck(i + 5) * 8, y - 1], [x + 10, y + c * 0.5], [x + 5, y + c + 1], [x + 1, y + c * 0.6]], true, 3)
    })), 0)
    for (const t of [0.4, 0.72]) p.fill(SAND.dark, bough(edge.map(([x, y]): Pt => [x, y + cliff(x) * t]), 0.8, 0.5), 0)
    // Sand martins live in it.
    p.fill('#7b5c34', bunch(Array.from({ length: 24 }, (_, i) => { const x = -300 + i * 15 + speck(i) * 9; return oval(x, lower(x) + cliff(x) * (0.24 + speck(i + 3) * 0.34), 1.2, 0.9) })), 0)
  })
  p.fill(SAND.lit, round.map(([x, y]): Pt => [x - 7, y + 3]), 0.3).block(FIELD.grass, ground, 0.3)
  const r = rng(6)
  p.inside(ground, () => {
    for (const [from, to, t0, t1, crop] of PLOTS) {
      const lean = (t: number): number => (t - 0.5) * -26
      const steps = 8
      const row = (t: number): Pt[] => Array.from({ length: steps + 1 }, (_, i): Pt => { const x = from + ((to - from) * i) / steps; const [, y] = on(x + lean(t), t); return [x + lean(t), y] })
      const plot: Pt[] = [...row(t0), ...row(t1).reverse()]
      p.block(crop === 'mustard' ? FIELD.mustard : crop === 'maize' ? FIELD.maize : '#a4bd62', plot, 0.25)
      const deep = Math.abs(on((from + to) / 2, t1)[1] - on((from + to) / 2, t0)[1])
      const lines = Math.max(2, Math.round(deep / 4.4))
      p.inside(plot, () => {
        for (let k = 0; k < lines; k++) {
          const t = t0 + ((t1 - t0) * (k + 0.7)) / lines
          const many = Math.round((to - from) / (crop === 'maize' ? 4.6 : 5.6))
          const spots = Array.from({ length: many }, (_, i): Pt => {
            const x = from + lean(t) + ((i + r() * 0.8) / many) * (to - from)
            return [x, on(x, t)[1] + (r() - 0.5) * 1.2]
          })
          if (crop === 'maize') {
            p.fill(FIELD.blade, bunch(spots.map(([x, y]): Pt[] => [[x - 1.7, y - 5.4], [x - 0.3, y - 2.6], [x, y - 7], [x + 0.6, y - 2.6], [x + 2.2, y - 5], [x + 0.7, y + 1.4], [x - 0.6, y + 1.4]])), 0)
            p.fill(FIELD.tip, bunch(spots.filter((_, i) => i % 2).map(([x, y]) => oval(x, y - 6, 0.8, 1.3))), 0)
          } else {
            const [low, high] = crop === 'mustard' ? [FIELD.ochre, FIELD.spark] : ['#7c9d48', '#cfd987']
            p.fill(low, bunch(spots.map(([x, y]) => oval(x + 1, y + 0.8, 2, 0.8))), 0).fill(high, bunch(spots.map(([x, y]) => oval(x, y - 1.2, 1.7, 1))), 0)
          }
        }
      })
    }
  })
  p.fill(FIELD.lip, bunch(edge.filter((_, i) => i % 2 === 0).map(([x, y], i) => oval(x + speck(i) * 5, y + 0.6, 5 + speck(i + 4) * 5, 1.7))), 0)
  // Bamboo where the bank begins, to hold it.
  const clump = Array.from({ length: 30 }, (_, i): readonly [number, number, number] => [LEFT - 40 + speck(i) * 74, -12 - i * 2.8, 9 + speck(i + 8) * 7]).reverse()
  p.fill('#5f9068', bunch(clump.map(([x, y, q]) => oval(x + 2, y, q, q * 0.8))), 0).fill('#8db276', bunch(clump.map(([x, y, q]) => oval(x - 1, y - q * 0.36, q * 0.7, q * 0.42))), 0)
  // Greens for the pickle that goes with the fat of Tết. And somebody who has come only for the photograph.
  soul(p, 58, -41, 17, '#c8503a', { hat: LEAF_HAT, bent: true })
  soul(p, 24, -39.6, 17, '#4a7f9c', { hat: LEAF_HAT, bent: true })
  p.fill('#a97c42', curve([[34, -39], [35, -44], [45, -44], [46, -39]], true, 3), 0).fill('#7c9d48', oval(40, -45, 6, 2.6), 0)
  soul(p, -96, -40, 17.5, '#ffffff', { up: true, legs: '#f3efe4' })
  p.fill('#e3553c', [[-101, -56], [-96, -60.6], [-91, -56]], 0)
  soul(p, -128, -37, 17, '#5a5f86', { bent: true })
  soul(p, -30, -52, 14, '#7a5a86', { hat: LEAF_HAT })
  soul(p, -262, -36, 17, '#c8503a', { hat: LEAF_HAT, bent: true })
  soul(p, -430, -30, 18, '#4f7f5a', { hat: LEAF_HAT })
  // A bicycle leans on the sky.
  for (const x of [80, 90]) p.line(oval(x, -45.4, 3.4), 1, KEY, true)
  p.line([[80, -45.4], [84, -50.6], [89, -50], [90, -45.4]], 1, KEY).line([[84, -50.6], [85, -45.4], [89, -50]], 0.9, KEY)
}

// What stands on the banks -----------------------------------------------------------------------

/** An areca palm: a chalk line with a tuft on it. */
function areca(p: Print, x: number, y: number, h: number, lean: number, colour: string, trunk: string): void {
  const [tx, ty] = [x + lean, y - h]
  p.fill(trunk, bough(curve([[x, y], [x + lean * 0.3, y - h * 0.5], [tx, ty]], false, 4), 2.4, 1.6), 0)
  p.fill(colour, bunch(Array.from({ length: 8 }, (_, i): Pt[] => {
    const a = -Math.PI * (0.04 + (0.92 * i) / 7)
    const s = h * 0.24
    const [ex, ey] = [tx + Math.cos(a) * s, ty + Math.sin(a) * s * 0.7 + s * 0.36 * Math.abs(Math.cos(a))]
    return [...curve([[tx, ty], [tx + Math.cos(a) * s * 0.56, ty + Math.sin(a) * s * 0.9], [ex, ey]], false, 4), [tx + Math.cos(a) * s * 0.5, ty + Math.sin(a) * s * 0.44 + 2.4]]
  })), 0)
}
/** A roof of old tiles, its corners in the air. */
function tiled(p: Print, x: number, y: number, w: number, h: number, tips: number): void {
  const half = w / 2
  const eave = curve([[-half, -tips], [-half * 0.8, 0.6], [0, 1], [half * 0.8, 0.6], [half, -tips]], false, 6)
  const roof: Pt[] = [...eave, ...curve([[half, -tips], [half * 0.8, -h * 0.5], [half * 0.62, -h]], false, 4), ...curve([[-half * 0.62, -h], [-half * 0.8, -h * 0.5], [-half, -tips]], false, 4)]
  p.at(x, y, () => {
    p.block(TILE.lit, roof, 0.3)
    p.inside(roof, () => {
      p.fill(TILE.shade, [...curve([[half * 0.3, -h - 2], [half * 0.18, -h * 0.6], [half * 0.36, -h * 0.3], [half * 0.22, 3]], false, 4), [half + 4, 3], [half + 4, -h - 4]], 0)
      p.fill('#a4573f', bunch(Array.from({ length: Math.round(w / 6) }, (_, i): Pt[] => { const u = (i + 0.5) / Math.round(w / 6) - 0.5; return bough([[u * w * 0.62, -h], [u * w, 1]], 0.7, 0.9) })), 0)
    })
    p.fill('#e6cba6', bough([[-half * 0.62, -h], [half * 0.62, -h]], 2.4, 2.4), 0)
    for (const s of [-1, 1]) p.fill('#e6cba6', bough(curve([[s * half * 0.62, -h - 0.4], [s * half * 0.66, -h - 4.4], [s * half * 0.56, -h - 5.4]], false, 3), 2, 1), 0)
  })
}

/** The communal house has been swept, the pole is up, and everybody's grandfather has planted one of the arecas. */
function village(p: Print): void {
  const [far, mid, dark] = ['#93b58c', '#6f9c72', '#4f8062']
  p.fill(far, bunch(Array.from({ length: 17 }, (_, i) => oval(-146 + i * 18, -10 - speck(i) * 9, 13 + speck(i + 7) * 6, 11 + speck(i + 3) * 6))), 0)
  for (const [x, h, l] of [[-132, 78, 4], [-118, 92, -3], [-104, 70, 5], [22, 96, -4], [36, 82, 5], [112, 74, 4], [126, 90, -4], [140, 68, 3]] as const) areca(p, x, 0, h, l, mid, '#a8a688')
  // A banyan, as old as the village.
  p.fill('#6b5640', curve([[-74, 0], [-70, -20], [-66, -34], [-58, -34], [-56, -18], [-50, 0]], true, 4), 0)
  p.fill(dark, bunch([[-84, -42, 20, 14], [-62, -56, 25, 18], [-38, -44, 20, 14], [-60, -38, 26, 13]].map(([x, y, a, b]) => oval(x!, y!, a!, b!))), 0)
  p.fill(mid, bunch([[-90, -47, 13, 8], [-68, -63, 17, 9], [-44, -50, 12, 8]].map(([x, y, a, b]) => oval(x!, y!, a!, b!))), 0)
  // The house itself: more roof than wall.
  p.fill('#f3e6c8', rect(-28, -18, 100, 18, 0), 0).fill('#8a5a40', bunch([-26, -8, 10, 28, 46, 64].map((x) => rect(x, -18, 4, 18, 0))), 0).fill('#5d3c30', bunch([-6, 12, 30].map((x) => rect(x + 3, -14, 13, 14, 0))), 0)
  tiled(p, 22, -17, 132, 27, 9)
  // Low houses beside it.
  for (const [x, w, c] of [[-116, 44, '#f5ead0'], [104, 50, '#f5dfae'], [142, 36, '#f5ead0']] as const) {
    p.fill(c, rect(x - w * 0.42, -11, w * 0.84, 11, 0), 0).fill('#6d8f86', rect(x - 4, -8, 7, 8, 0), 0)
    p.fill(TILE.lit, [[x - w / 2, -10], [x - w * 0.38, -20], [x + w * 0.38, -20], [x + w / 2, -10]], 0).fill(TILE.shade, [[x + w * 0.12, -10], [x + w * 0.2, -20], [x + w * 0.38, -20], [x + w / 2, -10]], 0)
  }
  p.fill('#d8b35e', curve([[82, 0], [84, -12], [90, -20], [96, -12], [98, 0]], true, 4), 0)
  p.fill(mid, bunch(Array.from({ length: 13 }, (_, i) => oval(-146 + i * 24, 1 - speck(i + 40) * 3, 14, 4))), 0)
  for (const [x, c, hat] of [[-14, '#c8503a', LEAF_HAT], [4, '#4a7f9c', undefined], [60, '#7a5a86', LEAF_HAT]] as const) soul(p, x, 3, 13, c, { ...(hat && { hat }) })
}
/** The five-coloured flag that says there will be games. Squares in squares, and the teeth of a flame round it. */
const festive = (p: Print, x: number, y: number, h: number, s: number): void => {
  p.fill('#8a7350', rect(x - 0.7, y - h, 1.4, h, 0), 0)
  for (const [k, c] of ['#3f7f5a', '#f0c23c', '#c8402a', '#f7efdc', '#3a6f9c'].entries()) {
    const q = s * (1 - k * 0.2)
    p.fill(c, k ? rect(x + (s - q) / 2, y - h + (s - q) / 2, q, q, 0) : Array.from({ length: 17 }, (_, i): Pt => {
      const u = i / 16
      return u < 0.5 ? [x + u * 2 * s, y - h - (i % 2 ? 2 : 0)] : [x + s + (i % 2 ? 2.4 : 0), y - h + (u - 0.5) * 2 * s]
    }).concat([[x, y - h + s]]), 0)
  }
}

/** Bricks for half the province came out of here. Now it is grass, a good echo, and one last fire. */
function kiln(p: Print): void {
  const body = curve([[-40, 0], [-37, -20], [-29, -38], [-14, -47], [6, -48], [22, -40], [32, -22], [36, 0]], false, 5)
  p.block('#c4785a', body, 0.4)
  p.inside(body, () => {
    p.block('#8f5044', [...curve([[8, -52], [2, -36], [14, -18], [6, 3]], false, 5), [44, 3], [44, -52]], 0.4)
    p.fill('#a5614b', bunch(Array.from({ length: 34 }, (_, i) => rect(-38 + ((i * 17) % 74), -44 + Math.floor(i / 5) * 6.4, 6, 1.5, 0))), 0)
  })
  const stack: Pt[] = [[-2, -44], [1, -104], [13, -104], [17, -42]]
  p.block('#b86c52', stack, 0.4).fill('#83493f', [[8, -43], [8, -104], [13, -104], [17, -42]], 0).fill('#d08a68', rect(-0.6, -107, 15, 4, 0), 0)
  p.fill('#4a2c2a', curve([[-24, 0], [-23, -12], [-15, -18], [-7, -12], [-6, 0]], true, 4), 0).fill('#e9864a', curve([[-20, 0], [-18, -7], [-15, -10], [-11, -6], [-10, 0]], true, 3), 0)
  // What the wind has sown on it.
  p.fill('#7d9f5c', bunch([[-30, -38, 7, 3], [-14, -48, 9, 3.4], [24, -41, 8, 3]].map(([x, y, a, b]) => oval(x!, y!, a!, b!))), 0)
  p.fill('#7d9f5c', bunch(Array.from({ length: 9 }, (_, i): Pt[] => { const x = -26 + i * 7; return [[x - 1.4, -43], [x + (speck(i) - 0.5) * 6, -53 - speck(i + 2) * 5], [x + 1.4, -43]] })), 0)
  for (let row = 0; row < 3; row++) p.fill(row % 2 ? '#b2634a' : '#cc7f60', bunch(Array.from({ length: 6 - row }, (_, i) => rect(38 + i * 5 + row * 2.4, -4.6 - row * 4.4, 4.4, 3.8, 0))), 0)
  soul(p, -32, 2, 15, '#4a7f9c', { hat: LEAF_HAT })
}

/** Núi Quyết with its pines, and on top the temple of the emperor who marched through here at Tết, in a hurry as well. */
function quyet(p: Print): void {
  const line = curve([[-166, 0], [-140, -28], [-108, -62], [-70, -98], [-34, -120], [2, -128], [40, -124], [76, -100], [112, -62], [142, -26], [166, 0]], false, 6)
  range(p, line, '#7ea168', '#4f7f63', [[-34, 6], [40, 104]])
  const high = along(line)
  const pines = Array.from({ length: 120 }, (_, i): readonly [number, number, number] => {
    const x = -152 + speck(i) * 304
    return [x, high(x) * (1 - speck(i + 130) * 0.94) + 4, 4.4 + speck(i + 70) * 4.4]
  }).sort((a, b) => a[1] - b[1])
  p.inside([...line, [170, 20], [-170, 20]], () => {
    p.fill('#416e55', bunch(pines.map(([x, y, s]) => oval(x + 1.4, y, s, s * 0.72))), 0)
    p.fill('#96b572', bunch(pines.filter(([x, y]) => x + y * 0.2 < 14).map(([x, y, s]) => oval(x - 1, y - s * 0.34, s * 0.66, s * 0.4))), 0)
    p.fill('#6b9668', bunch(pines.filter(([x, y]) => x + y * 0.2 >= 14).map(([x, y, s]) => oval(x - 1, y - s * 0.34, s * 0.6, s * 0.36))), 0)
  })
  // Two hundred and something steps, and who counts.
  const stair: Path = [[-70, -2], [-44, -26], [-66, -48], [-30, -70], [-42, -90], [-8, -112], [-6, -126]]
  p.fill('#3f6a52', bough(stair, 9, 5), 0).fill('#f6ead0', bough(stair, 6, 3), 0)
  for (const [x, y, c] of [[-56, -14, '#c8503a'], [-54, -38, '#4a7f9c'], [-46, -60, '#e6b13a'], [-34, -80, '#c8503a'], [-22, -101, '#7a5a86']] as const) soul(p, x, y, 10, c)
  // The gate, the hall, the hall behind the hall.
  p.at(6, -122, () => {
    p.fill('#c9b48c', [[-54, 6], [-50, -3], [56, -3], [60, 6]], 0)
    for (const [x, w, y, h] of [[24, 62, -10, 13], [22, 46, -31, 10], [-24, 30, -8, 9]] as const) {
      p.fill('#f3e2c0', rect(x - w * 0.36, y - 1, w * 0.72, 12, 0), 0).fill('#8a3f30', bunch([-0.3, -0.12, 0.06, 0.24].map((k) => rect(x + w * k, y - 1, 3, 12, 0))), 0)
      tiled(p, x, y, w, h, 5)
    }
    festive(p, -46, -2, 32, 10)
    festive(p, 62, 4, 30, 9)
  })
  mistAt(p, line, 24, -2, '#a9c48c')
}

// The bridge at Bến Thủy ---------------------------------------------------------------------------

/** It comes toward us from the bank: where the deck is, and how large a man on it. */
const DECK = { from: -560, to: -1080, y0: -36, y1: -66, h0: 20, h1: 84 }
const deckAt = (t: number): { x: number; y: number; k: number; foot: number } => {
  // Things that come nearer come faster.
  const q = t / (1.9 - 0.9 * t)
  return { x: DECK.from + (DECK.to - DECK.from) * q, y: DECK.y0 + (DECK.y1 - DECK.y0) * q, k: 1 + 2.2 * q, foot: DECK.y0 + DECK.h0 + (DECK.y1 + DECK.h1 - DECK.y0 - DECK.h0) * q }
}
const SHIFT = 820
function benThuy(p: Print): void {
  p.at(SHIFT, 0, () => {
    const at = (t: number, up = 0): Pt => { const q = deckAt(t); return [q.x, q.y - up * q.k] }
    const line = (up: number, from = 0, to = 1): Pt[] => Array.from({ length: 15 }, (_, i) => at(from + ((to - from) * i) / 14, up))
    // Thirteen spans in the books.
    for (let i = 1; i < 13; i++) {
      const { x, y, k, foot } = deckAt(i / 13)
      p.fill('#c9c4ae', rect(x - 1.8 * k, y, 3.6 * k, foot - y + 3 * k, 0), 0).fill('#92998f', rect(x + 0.4 * k, y, 1.4 * k, foot - y + 3 * k, 0), 0)
      p.fill('#b5b29e', rect(x - 3.4 * k, y + 1.6 * k, 6.8 * k, 2.2 * k, 0), 0).fill('#a8b8ae', oval(x, foot + 3 * k, 5 * k, 1.1 * k), 0)
    }
    p.fill('#d8d2ba', [...line(1.6), ...line(-2.6).reverse()], 0).fill('#8d958d', [...line(-0.8), ...line(-2.6).reverse()], 0)
    // Steel over the middle of the river.
    const steel: Pt[][] = []
    for (const [a, b] of [[0.34, 0.5], [0.5, 0.66]] as const) {
      steel.push(bough([at(a, 1.6), at(a + 0.02, 15)], 1.6, 1.6), bough([at(b, 1.6), at(b - 0.02, 15)], 2, 2), bough([at(a + 0.02, 15), at(b - 0.02, 15)], 1.7, 2.2))
      for (let i = 0; i < 8; i++) {
        const [u, v] = [a + 0.02 + ((b - a - 0.04) * i) / 8, a + 0.02 + ((b - a - 0.04) * (i + 1)) / 8]
        steel.push(bough([at(u, i % 2 ? 1.6 : 15), at(v, i % 2 ? 15 : 1.6)], 1.1, 1.1), bough([at(v, 1.6), at(v, 15)], 0.8, 0.8))
      }
    }
    p.fill('#5f7f88', bunch(steel), 0)
    // Rails and lamp posts.
    p.fill('#7d938f', bunch([bough(line(4.6), 0.8, 1.8), ...Array.from({ length: 60 }, (_, i) => bough([at(i / 59, 1.4), at(i / 59, 4.6)], 0.7, 0.7))]), 0)
    p.fill('#7d938f', bunch([0.05, 0.13, 0.21, 0.29, 0.71, 0.79, 0.87, 0.95].map((t) => { const { k } = deckAt(t); const [x, y] = at(t, 14); return bough([at(t, 1.6), [x, y + 2 * k], [x - 3 * k, y]], 0.7 * k, 0.5 * k) })), 0)
  })
}
/** Everybody who works in the south and was born in the north has to go over this one. */
const homecoming = ({ g, time }: Live): void => {
  const colours = ['#c8402a', '#3a6f9c', '#e0a52e', '#4f7f5a', '#7a5a86', '#f7efdc']
  const bikes = Array.from({ length: 30 }, (_, i) => ({ ...deckAt(1 - ((i / 30 + time * 0.007 + speck(i) * 0.018) % 1)), i }))
  const part = (colour: string, those: typeof bikes, trace: (x: number, y: number, k: number, i: number) => void): void => {
    g.fillStyle = colour
    g.beginPath()
    for (const { x, y, k, i } of those) trace(x + SHIFT, y - 1.6 * k, k, i)
    g.fill()
  }
  part('#33424a', bikes, (x, y, k) => {
    for (const dx of [-2.2, 2.2]) {
      g.moveTo(x + (dx + 1.2) * k, y - 1.1 * k)
      g.arc(x + dx * k, y - 1.1 * k, 1.2 * k, 0, 7)
    }
    g.rect(x - 2.4 * k, y - 2.6 * k, 4.6 * k, 1.1 * k)
  })
  for (const [c, colour] of colours.entries()) part(colour, bikes.filter(({ i }) => i % 6 === c), (x, y, k) => g.rect(x - 1 * k, y - 5.8 * k, 2.1 * k, 3.4 * k))
  // What they bring: boxes, a branch, a tree.
  part('#d8b27a', bikes.filter(({ i }) => i % 3), (x, y, k, i) => g.rect(x - 4 * k, y - (4.6 + (i % 4)) * k, 2.6 * k, (2.4 + (i % 4)) * k))
  part('#ef8f98', bikes.filter(({ i }) => i % 5 === 0), (x, y, k) => {
    g.moveTo(x, y - 7 * k)
    g.ellipse(x - 2.6 * k, y - 7 * k, 2.4 * k, 2 * k, 0, 0, 7)
  })
  part('#f7f2e2', bikes, (x, y, k) => {
    g.moveTo(x + 1.6 * k, y - 6.6 * k)
    g.arc(x + 0.2 * k, y - 6.6 * k, 1.3 * k, 0, 7)
  })
}

// On the river -----------------------------------------------------------------------------------

/** A sail made of many years. */
function sail(p: Print): void {
  const cloth = curve([[-14, -20], [-19, -52], [-8, -86], [10, -80], [22, -58], [26, -22], [6, -16]], true, 5)
  p.fill('#7a5636', rect(0.4, -90, 2, 84, 0), 0)
  p.block('#d99a5e', cloth, 0.4)
  p.inside(cloth, () => {
    p.fill('#a9683f', [...curve([[10, -92], [4, -64], [14, -40], [8, -10]], false, 5), [40, -10], [40, -92]], 0)
    p.fill('#f0c890', [[-14, -56], [-3, -59], [-1, -46], [-13, -43]], 0).fill('#c4805a', [[8, -36], [19, -38], [20, -28], [9, -26]], 0)
  })
  p.fill('#8a5434', bunch([-32, -46, -60, -73].map((y) => bough(curve([[-17 + (y + 60) * 0.06, y + 1], [2, y + 3], [24 + (y + 32) * 0.22, y]], false, 4), 0.9, 0.9))), 0)
  p.fill('#5b3f2c', curve([[-36, -13], [-20, -8], [12, -7], [40, -15], [30, 0], [-26, 0]], true, 4), 0).fill('#85603f', bough(curve([[-35, -12], [-18, -7.4], [12, -6.4], [38, -14]], false, 4), 1.8, 1.8), 0)
  soul(p, -25, -7, 21, '#4a5f78', { hat: LEAF_HAT })
  p.fill('#5b3f2c', bough([[-22, -18], [-42, 3]], 1.2, 1.2), 0)
}

const VEST = '#f07a2a'
/** One of the last ferries. It takes motorbikes, a tree in blossom, a tree in fruit, and a pig that would rather not. */
function ferry(p: Print, waves: boolean): void {
  p.lens(0, 3, 330, 6, '#8fa9a4', 0.6)
  const man = (x: number, y: number, h: number, coat: string, { hat, vest = true, up, legs = '#3d4a58', skin = C.skin }: { hat?: string; vest?: boolean; up?: boolean; legs?: string; skin?: string } = {}): void => void p.at(x, y, () => {
    p.fill(legs, [[-6, 0], [-5.4, -20], [5.4, -20], [6, 0], [1.6, 0], [0, -14], [-1.6, 0]], 0)
    p.fill(coat, curve([[-7, -17], [-7.8, -31], [-4, -35], [4, -35], [7.8, -31], [7, -17]], true, 4), 0)
    if (vest) p.fill(VEST, curve([[-5.4, -18], [-5.8, -32], [-2, -35], [0, -29], [2, -35], [5.8, -32], [5.4, -18]], true, 3), 0).fill('#f9efdc', rect(-5.6, -26, 11.2, 1.6, 0), 0)
    if (up) p.fill(coat, bough([[6, -31], [13, -38], [14, -48]], 4.6, 3.4), 0).dot(14, -50, 2.2, skin)
    else p.fill(coat, bough([[6, -31], [9.6, -24], [7, -17]], 4.6, 3.6), 0)
    p.dot(0, -40, 5.4, skin)
    if (hat) p.fill(hat, [[-11.6, -41], [0, -51], [11.6, -41], [0, -39]], 0)
    else p.fill('#2a2a2c', curve([[-5.6, -40], [-5, -45.6], [0, -47.4], [5, -45.6], [5.6, -40], [0, -43]], true, 3), 0)
  }, 0, h / 47)
  const moped = (x: number, colour: string): void => void p.at(x, -10, () => {
    for (const dx of [-15, 15]) p.dot(dx, -7.6, 7.6, '#3b3f42').dot(dx, -7.6, 4.8, '#e9e2cc').dot(dx, -7.6, 1.6, '#3b3f42')
    p.fill(colour, curve([[-22, -14], [-14, -20], [0, -17], [8, -27], [12, -27], [10, -12], [18, -15], [16, -10], [0, -9], [-16, -11]], true, 4), 0)
    p.fill('#33302e', curve([[-16, -20], [-2, -21], [3, -18], [-12, -17]], true, 3), 0).fill('#3b3f42', bough([[8, -28], [4, -31]], 2, 2), 0)
  })
  // The far rail, then whoever stands behind the bikes.
  p.fill('#7d938f', bunch([rect(-140, -32, 270, 1.8, 0), ...Array.from({ length: 10 }, (_, i) => rect(-138 + i * 29.6, -32, 1.6, 22, 0))]), 0)
  man(-60, -10, 45, '#7a5a86', { hat: LEAF_HAT })
  man(66, -10, 46, '#4a7f9c')
  man(98, -10, 32, '#e6b13a', { up: waves })
  moped(-84, '#3a6f9c')
  moped(6, '#c8402a')
  // The peach tree on the first, still half in bud.
  p.at(-96, -31, () => {
    p.fill('#5d4438', bunch([bough(curve([[0, 4], [-6, -16], [-2, -40]], false, 4), 2.6, 1), bough(curve([[-4, -10], [-20, -24], [-26, -40]], false, 4), 1.8, 0.8), bough(curve([[-4, -16], [10, -28], [14, -44]], false, 4), 1.8, 0.8)]), 0)
    const buds = Array.from({ length: 58 }, (_, i): Pt => { const k = i % 3; const t = 0.2 + speck(i) * 0.8; return [[-4, -22, 12][k]! * t + (speck(i + 9) - 0.5) * 17, -8 - 34 * t + (speck(i + 30) - 0.5) * 12] })
    p.fill('#dd6c80', bunch(buds.map(([x, y], i) => oval(x, y, 2 + speck(i) * 1.1))), 0).fill('#f9bfc0', bunch(buds.filter((_, i) => i % 2).map(([x, y]) => oval(x - 0.6, y - 0.8, 1.3))), 0)
  })
  // On the second a pig in its basket. It looks at the water and does not like it.
  p.at(-9, -33, () => {
    p.fill('#e9a08c', curve([[-20, 0], [-22, -10], [-12, -15], [8, -14], [17, -13], [25, -9], [25, -4], [18, 0]], true, 4), 0).fill('#c97766', curve([[15, -13], [18, -18], [21, -12]], true, 3), 0).fill('#c97766', oval(25, -6.6, 1.8, 2.6), 0)
    p.dot(19.6, -9, 1, '#2a2a2c').fill('#c97766', bough([[-22, -9], [-26, -12], [-24, -14]], 1.2, 1), 0)
    p.fill('#a97c42', bunch([...[-16, -8, 0, 8].map((x) => bough([[x, 2], [x + 5, -16]], 1.2, 1.2)), ...[-12, -4, 4, 12].map((x) => bough([[x + 1, 2], [x - 5, -16]], 1.2, 1.2)), rect(-22, 0, 40, 2, 0)]), 0)
  })
  man(38, -9, 47, '#4f7f5a', { hat: LEAF_HAT })
  // Kumquats.
  p.fill('#b65a3c', [[78, -8], [96, -8], [93, 3], [81, 3]], 0).fill('#4f8050', oval(87, -28, 14, 19), 0).fill('#7aa860', oval(83, -33, 8, 11), 0)
  p.fill('#f29a2c', bunch(Array.from({ length: 19 }, (_, i) => oval(87 + Math.cos(i * 2.4) * 11 * Math.sqrt((i + 0.5) / 19), -28 + Math.sin(i * 2.4) * 16 * Math.sqrt((i + 0.5) / 19), 2))), 0)
  // The hull: old plate, new paint, tyres.
  const hull = curve([[-166, -20], [-140, -11], [-40, -8], [70, -8], [132, -11], [160, -22], [142, 2], [-146, 3]], true, 4)
  p.fill('#466f7c', hull, 0)
  p.inside(hull, () => p.fill('#2f525f', rect(-170, -3, 340, 9, 0), 0).fill('#e9e2cc', rect(-170, -8.4, 340, 2, 0), 0))
  for (const x of [-104, -48, 12, 72, 118]) p.dot(x, -1.6, 5, '#35383a').dot(x, -1.6, 2.2, '#2f525f')
  // The ferryman, who knows every one of them, and their grandparents.
  p.fill('#8a7350', bunch([rect(120, -58, 2.2, 48, 0), rect(150, -58, 2.2, 42, 0)]), 0).fill('#6f97a6', [[112, -56], [117, -64], [156, -64], [160, -56]], 0)
  man(136, -12, 45, '#6b5a48', { hat: LEAF_HAT, vest: false })
  p.lens(-60, 5, 90, 1.6, '#fffbea', 0.9).lens(70, 7, 120, 1.6, '#fffbea', 0.9)
}

/** A lift net. You let it down, you smoke, you pull it up. Mostly there is nothing in it. */
function liftNet(p: Print): void {
  const [cx, top] = [44, -150]
  // Two legs in the water, the long arm, and a rope back to the bank.
  p.fill('#8a7350', bunch([bough([[-30, 6], [-2, -98]], 3.4, 2.8), bough([[24, 8], [-6, -98]], 3.4, 2.8), bough([[-108, -52], [-4, -96], [cx, top + 4]], 4, 2.2), bough([[-86, 4], [-74, -40]], 2.6, 2.2)]), 0)
  p.line(curve([[-108, -52], [-100, -46], [-94, -40]], false, 4), 1.4, KEY)
  const corners: Path = [[cx - 62, -62], [cx - 14, -76], [cx + 66, -66], [cx + 18, -50]]
  p.fill('#a98c5a', bunch(corners.map(([x, y]) => bough(curve([[cx, top + 3], [cx + (x - cx) * 0.62, top + (y - top) * 0.3], [x, y]], false, 5), 2.6, 1.6))), 0)
  // The net itself, heavy in the middle.
  const belly = curve([corners[0]!, [cx - 34, -36], [cx, -26], [cx + 36, -38], corners[2]!], false, 6)
  const web: Pt[] = [...belly, corners[1]!]
  p.faint(0.42, () => p.fill('#dfe8df', web, 0))
  p.inside([...belly, corners[2]!, corners[1]!], () => {
    p.fill('#5f7f80', bunch(Array.from({ length: 24 }, (_, i) => bough([[cx - 90 + i * 8, -20], [cx - 60 + i * 8, -80]], 0.6, 0.6)).concat(Array.from({ length: 24 }, (_, i) => bough([[cx - 100 + i * 8, -80], [cx - 66 + i * 8, -20]], 0.6, 0.6)))), 0)
  })
  p.fill('#4f6f74', bunch([bough(belly, 1.3, 1.3), bough([corners[0]!, corners[1]!, corners[2]!], 1, 1), bough([corners[0]!, corners[3]!, corners[2]!], 1.1, 1.1)]), 0)
  // Three small fish. And a catch nobody will believe.
  for (const [x, y, a] of [[cx - 22, -37, 0.4], [cx + 28, -40, -0.5], [cx + 20, -34, 0.2]] as const) p.at(x, y, () => p.fill('#f4f7f2', curve([[-6, 0], [0, -2.4], [5, 0], [8, -2.6], [8, 2.6], [5, 0], [0, 2.4]], true, 3), 0), a)
  p.at(cx - 1, -31, () => hooded(p), -0.06, 0.2)
  p.fill('#4f6f74', bough(belly, 1.3, 1.3), 0)
  for (let i = 0; i < 5; i++) p.lens(cx - 20 + i * 10, -14 + (i % 2) * 9, 1.8, 3, '#ffffff', 0.9)
  soul(p, -112, 5, 54, '#6b5a48', { hat: LEAF_HAT, up: true })
  p.lens(-4, 7, 120, 3, '#8fa9a4', 0.6)
}

/** Egrets, on their way from one bank to the other. `up` is where their wings are. */
const egrets = (up: number): Cut['draw'] => (p) => {
  const birds = [[-70, -22], [-44, -36], [-14, -46], [20, -54], [52, -44], [4, -28]] as const
  p.fill('#fffdf4', bunch(birds.map(([x, y], i): Pt[] => {
    const u = up * (i % 2 ? 0.6 : 1)
    return [[x - 12, y + 1], [x - 4, y - 1], [x - 8, y - 11 * u], [x - 3, y - 10 * u], [x + 2, y - 1.6], [x + 9, y - 2.4], [x + 14, y - 0.8], [x + 8, y + 0.8], [x, y + 2]]
  })), 0)
  p.fill('#b9c9c2', bunch(birds.map(([x, y]): Pt[] => [[x - 12, y + 1], [x, y + 0.6], [x + 8, y + 0.8], [x, y + 2.2]])), 0)
}

// At the roadside --------------------------------------------------------------------------------

/** Sitting on something 28 high, looking right. The head goes on (1, -88). */
function sitting(p: Print, top: string, legs: string, near?: readonly [Pt, Pt], far?: readonly [Pt, Pt], shoes: string = C.dark): void {
  if (far) arm(p, blend(top, C.black, 0.2), [3, -80], far)
  p.shape(blend(legs, C.black, 0.24), tube([[0, -36, 10], [18, -40, 9], [29, -35, 7.8], [30, -18, 6.6], [29, -7, 5.6]]), 2.1)
  shoe(p, 29, 0, shoes)
  p.shape(legs, tube([[-4, -34, 11], [14, -39, 9.6], [24, -34, 8.4], [23, -18, 7], [21, -7, 5.8]]), 2.2)
  shoe(p, 21, 0, shoes)
  dress(p, top, curve([[-9, -88], [3, -91], [11, -82], [12, -62], [10, -36], [-14, -32], [-15, -58], [-14, -78]], true), 4, 2.4)
  if (near) arm(p, top, [-1, -80], near)
}
const board = (p: Print, x: number, y: number, w: number, h: number, words: readonly (readonly [string, number, string, number])[], ground: string): void => {
  dress(p, ground, rect(x - w / 2, y, w, h, 2), 3, 2.3)
  for (const [text, size, colour, dy] of words) p.text(text, x, y + dy, size, colour)
}

/** A roof against the drizzle, a bench, a sign. Grandfather has brought the thermos, because one never knows. */
function busStop(p: Print): void {
  for (const x of [-108, 84]) p.shape('#cfc9b4', rect(x - 5, -196, 10, 196, 1), 2).fill('#a9a692', rect(x + 1, -194, 3, 192, 0), 0)
  p.shape('#e9e0c6', rect(-100, -92, 180, 74, 1), 2).fill('#cfc7a8', rect(-98, -40, 176, 20, 0), 0)
  p.lines([[[-40, -90], [-40, -20]], [[20, -90], [20, -20]]], 1.2, '#8a8468')
  const roof: Pt[] = [[-134, -190], [-118, -218], [112, -206], [116, -180]]
  p.shape('#5f93a3', roof, 2.3).inside(roof, () => p.fill('#467686', [[30, -230], [22, -204], [34, -170], [130, -170], [130, -230]], 0))
  p.lines(Array.from({ length: 20 }, (_, i): Pt[] => [[-112 + i * 11.8, -217 + i * 0.6], [-126 + i * 12.6, -190 + i * 0.5]]), 1)
  for (const x of [-84, 62]) p.shape(C.brown, rect(x - 4, -34, 8, 34, 1), 1.9)
  p.shape('#b5793f', rect(-98, -40, 176, 8, 1.4), 2)
  // Him, and what he brought.
  p.at(-66, -10, () => {
    sitting(p, '#6d7f6a', '#4a4a50', [[14, -62], [28, -50]], [[20, -64], [32, -54]])
    p.line([[32, -52], [36, -10]], 4.6).line([[32, -52], [36, -10]], 2.2, C.ochre)
    p.at(1, -88, () => {
      side(p, { hair: C.grey, bald: true, eyes: 'shut' })
      p.shape(C.white, curve([[8, -9], [13, -8], [14, 0], [8, 9], [4, 0]], true, 4), 1.5)
      p.shape('#4a5a4c', curve([[-15, -27], [-14, -39], [0, -45], [13, -38], [15, -29], [0, -31]], true, 4), 2)
    }, 0.12)
  })
  p.shape(C.red, rect(-22, -72, 15, 32, 3), 1.9).shape(C.white, rect(-20, -80, 11, 9, 2), 1.7).fill('#f6c6b0', oval(-14.6, -56, 4, 5), 0)
  p.shape(C.white, curve([[2, -50], [14, -50], [12, -41], [4, -41]], true, 3), 1.6)
  // The sign.
  p.shape('#cfd3cc', rect(118, -214, 5, 214, 1), 1.8)
  board(p, 121, -232, 74, 62, [['ĐIỂM ĐÓN', 12.6, C.white, 37], ['TRẢ KHÁCH', 12, C.white, 50]], '#2f6f9c')
  p.shape(C.white, rect(105, -227, 32, 15, 3), 1.4).fill('#2f6f9c', rect(108, -224, 26, 6, 1), 0).dot(112, -212, 2.6).dot(130, -212, 2.6)
}

/** They look down the road. The coach comes at ten. It is ten past ten. */
function waiting(p: Print, passed: boolean): void {
  const way = passed ? 1 : -1
  p.at(-28, 0, () => {
    // Her good blouse. She looks at her watch, as if that were any help.
    person(p, { top: '#b8506a', legs: '#2f3a4a', shoes: '#c9583a', near: passed ? [[17, -98], [27, -112]] : [[14, -94], [4, -78]], far: passed ? [[14, -94], [8, -80]] : [[26, -108], [16, -131]] })
    p.at(1, -121, () => side(p, { bun: true, mouth: passed ? 'flat' : 'smile' }), passed ? 0.2 : -0.04)
    if (passed) p.shape(C.dark, rect(20, -111, 8, 6, 1.6), 1.5).dot(24, -108, 1.6, C.white)
  }, 0, way, 1)
  p.at(38, 0, () => {
    const lift = passed ? 0 : -20
    person(p, { top: '#f0b23a', legs: C.blue, shoes: C.brick, step: 5, far: [[22, -100 + lift * 0.4], [22, -90 + lift]] })
    p.at(1, -121, () => {
      p.shape(C.black, curve([[-12, -30], [-26, -34], [-33, -20], [-28, -8], [-23, -18], [-13, -21]], true), 1.8)
      side(p, { mouth: passed ? 'wow' : 'smile', eyes: passed ? 'up' : 'open' })
      p.dot(-14, -28, 3.8, C.red)
    }, passed ? -0.1 : 0, 1.24)
    arm(p, '#f0b23a', [-1, -113], [[-14, -96 + lift * 0.4], [-32, -76 + lift]])
    // Written with her own hand.
    p.at(8, -86 + lift, () => {
      p.at(0, 0, () => {
        dress(p, '#d9b27c', [[-42, -25], [40, -27], [42, 25], [-41, 27]], 3, 2.4)
        p.text('ĐÓN BỐ', 0, -4, 21, C.brick)
        p.shape(C.red, curve([[-7, 12], [-3, 8], [0, 11], [3, 8], [7, 12], [0, 20]], true, 3), 1.3)
      }, 0, way, 1)
    }, passed ? 0.16 * way : -0.05 * way)
    hand(p, -33, -74 + lift, 5)
    hand(p, 49, -78 + lift, 5)
  }, 0, way * 0.7, 0.7)
}

/** Legs in the middle of a stride. `step` is which of the two. */
function stride(p: Print, legs: string, shoes: string, step: 0 | 1): void {
  const front = (c: string): void => { p.shape(c, tube([[0, -78, 11], [22, -56, 8.6], [25, -14, 6]]), 2.1); p.at(26, -5, () => shoe(p, 0, 0, shoes), -0.24) }
  const back = (c: string): void => { p.shape(c, tube([[0, -78, 11], [-8, -42, 8.4], [-34, -26, 6]]), 2.1); p.at(-38, -24, () => shoe(p, 0, 0, shoes), 1.1) }
  const dim = blend(legs, C.black, 0.24)
  if (step) { front(dim); back(legs) } else { back(dim); front(legs) }
}
/** The coach has let him out half a kilometre too far, and he cannot run fast enough. Eleven months in the south. */
function father(p: Print, step: 0 | 1): void {
  p.at(0, step ? -5 : 0, () => {
    // On his back everything he has, and the doll out in the wind.
    p.shape('#4d6f52', curve([[-52, -128], [-44, -142], [-20, -140], [-8, -124], [-8, -80], [-20, -70], [-44, -72], [-54, -90]], true), 2.4)
    p.shape('#3c5941', curve([[-50, -104], [-30, -108], [-24, -92], [-28, -76], [-46, -78]], true, 4), 1.9).line([[-46, -122], [-16, -122]], 1.8)
    p.shape('#d9a24a', rect(-54, -152, 44, 13, 6), 2).line([[-42, -152], [-42, -139]], 1.5).line([[-24, -152], [-24, -139]], 1.5)
    stride(p, '#46506a', '#e9dfc4', step)
    dress(p, '#5f8fa8', curve([[-9, -120], [3, -123], [11, -115], [13, -95], [11, -76], [10, -71], [-11, -71], [-13, -90], [-13.6, -109]], true), 4, 2.4)
    p.line(curve([[-11, -116], [-4, -100], [-10, -84]]), 4.4).line(curve([[-11, -116], [-4, -100], [-10, -84]]), 2, '#4d6f52')
    p.at(1, -121, () => side(p, { mouth: 'wow', eyes: 'open' }), 0.06)
    arm(p, '#5f8fa8', [-1, -113], step ? [[18, -100], [34, -118]] : [[14, -96], [36, -102]])
    p.at(step ? 38 : 40, step ? -124 : -107, () => {
      // Red cheeks, yellow plaits. He has practised the voice.
      p.shape('#e86a86', curve([[-9, 6], [-13, 30], [13, 30], [9, 6]], true, 4), 1.8)
      p.line([[-5, 30], [-6, 40]], 4).line([[5, 30], [6, 40]], 4).line([[-5, 30], [-6, 39]], 2, C.skin).line([[5, 30], [6, 39]], 2, C.skin)
      p.shape(C.yellow, oval(0, -4, 12, 11.4), 1.8).shape(C.skin, oval(0, -1, 9, 8.6), 1.5).dot(-3, -1.6, 1.2).dot(3, -1.6, 1.2).line(curve([[-3, 3], [0, 4.6], [3, 3]], false, 3), 1.2)
      p.fill(C.pink, oval(-5.4, 1.6, 1.8, 1.4), 0).fill(C.pink, oval(5.4, 1.6, 1.8, 1.4), 0)
      for (const s of [-1, 1]) p.shape(C.yellow, curve([[s * 9, -2], [s * 17, 4], [s * 15, 14], [s * 9, 6]], true, 4), 1.6)
    }, step ? 0.3 : 0.1)
  }, 0.1)
}

/** School is over until the sixth. They race everybody who comes by, and until today they have beaten everybody. */
function runners(p: Print, step: 0 | 1): void {
  const kids: readonly (readonly [x: number, size: number, girl: boolean, step: 0 | 1, bag: string])[] = [[-92, 0.68, false, step, '#c8402a'], [-6, 0.75, true, step ? 0 : 1, '#e8788a'], [82, 0.7, false, step, '#e0a52e']]
  for (const [x, size, girl, foot, bag] of kids) p.at(x, foot ? -4 : 0, () => {
    p.shape(bag, curve([[-34, -118], [-28, -126], [-10, -124], [-8, -82], [-30, -80], [-36, -94]], true, 4), 2.3)
    stride(p, '#3a5f94', C.white, foot)
    // The jacket every school in the country has, and every mother has let out at the sleeves.
    const coat = curve([[-9, -120], [3, -123], [11, -115], [14, -95], [12, -72], [-13, -72], [-14, -90], [-13.6, -109]], true)
    dress(p, '#f6f1e2', coat, 3, 2.4)
    p.inside(coat, () => p.fill('#3a76b4', [[-20, -126], [20, -126], [20, -106], [-20, -104]], 0).fill('#3a76b4', rect(-20, -76, 40, 8, 0), 0))
    p.line(coat, 2.3, C.black, true)
    p.at(1, -121, () => {
      if (girl) p.shape(C.black, curve([[-12, -30], [-30, -34], [-44, -26], [-34, -20], [-24, -22], [-13, -21]], true), 1.8)
      side(p, { mouth: 'wow', eyes: girl ? 'shut' : 'open' })
      if (girl) p.dot(-14, -28, 3.6, C.yellow)
    }, -0.06, 1.2)
    if (x > 0) {
      // The first of them runs with both arms in the air.
      arm(p, '#3a76b4', [2, -113], [[18, -132], [22, -156]])
      arm(p, '#3a76b4', [-1, -113], [[-14, -134], [-12, -158]])
    } else arm(p, '#3a76b4', [-1, -113], foot ? [[-16, -96], [4, -84]] : [[14, -96], [28, -108]])
  }, 0.1, size)
}

/** Rice, sesame, water, a day of sun. As large as the moon and as loud as a door. */
function cracker(p: Print, x: number, y: number, r: number, flat = 1, seed = 1): void {
  const rim = Array.from({ length: 26 }, (_, i): Pt => { const a = (i / 26) * Math.PI * 2; const q = r * (1 + 0.035 * Math.sin(i * 2.7 + seed)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * flat] })
  dress(p, '#e9b869', rim, r * 0.14, 1.9)
  p.fill('#f5d596', oval(x - r * 0.24, y - r * 0.26 * flat, r * 0.44, r * 0.34 * flat), 0)
  p.fill('#4a3524', bunch(Array.from({ length: 22 }, (_, i) => { const [a, d] = [i * 2.4 + seed, Math.sqrt((i + 0.5) / 22) * r * 0.86]; return oval(x + Math.cos(a) * d, y + Math.sin(a) * d * flat, 1.25, 0.95 * Math.max(0.6, flat)) })), 0)
}
function crackerStall(p: Print): void {
  for (const x of [-112, 78]) pole(p, [x, 0], [x + (x < 0 ? 3 : -3), -196], 5)
  // Palm leaves, last year's.
  const roof: Pt[] = [[-134, -186], [-104, -222], [72, -226], [102, -190], ...Array.from({ length: 24 }, (_, i): Pt => [102 - i * 10.2, -188 + (i % 2 ? 7 : 0)])]
  p.shape('#c79c55', roof, 2.3).inside(roof, () => p.fill('#a67a3b', curve([[20, -232], [30, -212], [18, -196], [34, -170], [120, -170], [120, -232]], true, 3), 0))
  p.lines([Array.from({ length: 22 }, (_, i): Pt => [-116 + i * 9.7, -204 + (i % 2) * 4])], 1.2)
  board(p, -18, -186, 156, 40, [['BÁNH ĐA', 22, C.brick, 14], ['CU ĐƠ · CHÈ XANH', 12.6, C.leaf, 30]], '#fbf0d2')
  // The table: a tower of crackers, sweets, a pot of tea leaves that have never heard of a tea bag.
  p.shape('#a5733c', rect(-108, -66, 140, 8, 1), 2.1)
  for (const x of [-100, 22]) p.shape(C.brown, rect(x - 4, -58, 8, 58, 1), 1.9)
  p.shape('#8a6236', rect(-98, -26, 122, 5, 1), 1.7)
  for (let i = 0; i < 7; i++) cracker(p, -78 + (i % 2) * 2, -71 - i * 5.6, 26, 0.24, i)
  for (const [x, y] of [[-28, -70], [-10, -70], [-28, -79], [-10, -79], [-19, -88]] as const) {
    // Two crackers and between them molasses, ginger and peanuts.
    p.shape('#5b2f1c', rect(x - 8.6, y - 4, 17.2, 6, 2), 1.5).shape('#efcb85', rect(x - 9.4, y - 7, 18.8, 3.6, 1.6), 1.3).shape('#efcb85', rect(x - 9.4, y + 1, 18.8, 3.4, 1.6), 1.3)
  }
  p.shape('#7a5a3c', curve([[8, -67], [5, -80], [10, -92], [24, -92], [29, -80], [26, -67]], true, 4), 1.9).shape(C.green, curve([[8, -92], [12, -101], [18, -97], [25, -102], [27, -92]], true, 4), 1.6)
  for (const x of [-84, -58, -32]) p.line([[x, -26], [x, -30]], 1.2).shape('#4f7f8c', curve([[x - 9, -36], [x + 9, -36], [x + 6, -27], [x - 6, -27]], true, 3), 1.6)
  // A clay stove full of coals.
  p.shape('#b5603c', curve([[46, 0], [40, -24], [44, -34], [84, -34], [88, -24], [82, 0]], true, 4), 2.1).shape('#ff9a3c', oval(64, -34, 19, 4.4), 1.6)
  p.fill('#ffd86a', oval(60, -34.6, 8, 2), 0)
}
/** She has turned these since she was nine. Some passers-by are given one, whether they stop or not. */
function granny(p: Print, sees: boolean): void {
  stool(p, 0, 0, '#4a8fa0')
  p.at(0, 0, () => {
    sitting(p, '#7a5a78', '#2f2c34', sees ? [[18, -92], [40, -112]] : [[18, -62], [38, -58]], undefined, '#c9583a')
    p.at(1, -88, () => {
      side(p, { hair: '#e2dccb', bun: true, mouth: sees ? 'wow' : 'smile', eyes: sees ? 'open' : 'shut' })
      // The black scarf of the grandmothers here.
      p.shape('#2f2c34', curve([[-14, -22], [-17, -36], [-4, -46], [11, -42], [15, -34], [4, -36], [-4, -28], [-8, -14]], true), 1.9)
      p.lines([curve([[12, -19], [14, -17], [13, -14]], false, 3), curve([[5, -20], [7, -18.4], [9, -20]], false, 3)], 1)
    }, sees ? -0.12 : 0.14)
    if (sees) cracker(p, 52, -128, 23, 1, 3)
    else {
      p.line([[36, -58], [62, -48]], 4).line([[36, -58], [62, -48]], 1.9, C.ochre)
      cracker(p, 74, -46, 22, 0.34, 3)
    }
  }, 0, -1, 1)
}

/** Leaves as long as an arm: without them there is no Tết. */
function dongLeaf(p: Print, x: number, y: number, long: number, turn: number, colour: string, stem = 0): void {
  p.at(x, y, () => {
    if (stem) p.line([[0, stem], [0, 0]], 3.4).line([[0, stem], [0, 0]], 1.6, '#8fae5a')
    const w = long * 0.2
    const leaf = curve([[0, 2], [-w, -long * 0.26], [-w * 0.86, -long * 0.66], [0, -long], [w * 0.86, -long * 0.66], [w, -long * 0.26]], true, 5)
    p.shape(colour, leaf, 1.9)
    p.inside(leaf, () => p.fill(blend(colour, '#1f4a3a', 0.35), [[0, 4], [0, -long - 2], [w + 4, -long], [w + 4, 4]], 0))
    p.line([[0, 0], [0, -long * 0.96]], 1.3, '#c9d98a')
    p.lines([0.24, 0.42, 0.6, 0.76].flatMap((t): Path[] => [-1, 1].map((s) => [[0, -long * t + 5], [s * w * 0.78, -long * t - 5]])), 0.9, '#2f5a42')
  }, turn)
}
const bundle = (p: Print, x: number, y: number, turn: number): void => void p.at(x, y, () => {
  for (const [dy, c] of [[7, '#3f7a4c'], [2, '#5c9a54'], [-3, '#4c8a50'], [-8, '#6fae5c']] as const) p.shape(c, curve([[-46, dy], [-20, dy - 7], [22, dy - 6], [48, dy - 1], [22, dy + 5], [-20, dy + 5]], true, 4), 1.7)
  for (const s of [-16, 18]) p.line([[s, -16], [s + 1, 13]], 5).line([[s, -16], [s + 1, 13]], 2.8, '#d8c27a')
}, turn)
function leafGarden(p: Print): void {
  const leaves = [[-118, -62, 74, -0.34, 60], [-94, -84, 82, -0.12, 82], [-66, -70, 78, 0.16, 68], [-130, -46, 62, -0.6, 44], [-44, -58, 72, 0.4, 56], [-82, -52, 66, 0.02, 50]] as const
  for (const [i, [x, y, long, turn, stem]] of leaves.entries()) dongLeaf(p, x, y, long, turn, i % 2 ? '#5c9a54' : '#4a8a50', stem)
  for (const [x, long, turn] of [[-124, 46, -0.9], [-100, 50, -0.3], [-70, 48, 0.24], [-46, 44, 0.8]] as const) dongLeaf(p, x, 2, long, turn, '#6fae5c')
  // The bicycle disappears under what it carries.
  p.at(88, -30, () => {
    for (const x of [-46, 46]) p.line(oval(x, 0, 27), 4, C.black, true).line(oval(x, 0, 27), 1.2, C.grey, true).lines(Array.from({ length: 6 }, (_, i): Path => [[x - Math.cos(i * 0.524) * 25, -Math.sin(i * 0.524) * 25], [x + Math.cos(i * 0.524) * 25, Math.sin(i * 0.524) * 25]]), 0.8).dot(x, 0, 4)
    const frame: Path[] = [[[-46, 0], [-16, -46], [30, -48], [-4, 0], [-46, 0]], [[-16, -46], [-4, 0]], [[46, 0], [28, -66]]]
    p.lines(frame, 5.4).lines(frame, 2.6, C.brick).line(curve([[18, -72], [28, -68], [38, -76]]), 3.6)
    p.shape(C.dark, curve([[-28, -52], [-20, -58], [-4, -54], [-6, -50]], true, 4), 1.8)
  })
  bundle(p, 56, -78, 0.04)
  bundle(p, 60, -98, -0.05)
  bundle(p, 98, -44, 0.3)
  p.shape(C.brown, rect(-14, -78, 5, 78, 1), 1.7)
  p.at(-11, -96, () => { dress(p, '#e0c08c', [[-40, -20], [41, -22], [39, 19], [-41, 21]], 3, 2.3); p.text('LÁ DONG', 0, 1, 19, C.leaf) }, -0.05)
}
/** One stroke, one leaf, and he looks at every one against the light. */
function cutter(p: Print, up: boolean): void {
  p.shape('#3f4a58', tube([[-14, -66, 11], [-2, -36, 8.6], [-12, -7, 6.4]]), 2.1)
  shoe(p, -12, 0, '#6f8a5c')
  p.shape('#4c5a6c', tube([[-16, -66, 11.4], [-22, -36, 8.8], [-34, -7, 6.6]]), 2.2)
  shoe(p, -34, 0, '#6f8a5c')
  p.at(-14, -66, () => {
    arm(p, '#8f7a4c', [44, -10], up ? [[56, 8], [70, -6]] : [[54, 14], [66, 30]])
    dress(p, '#b59a5e', curve([[-12, 6], [-13, -14], [4, -24], [32, -26], [48, -20], [48, -4], [30, 4], [8, 9]], true), 4, 2.4)
    p.at(50, -14, () => { side(p, { hair: C.black }); leafHat(p, undefined) }, up ? 0.5 : 0.9)
    arm(p, '#b59a5e', [40, -10], up ? [[34, 18], [52, 6]] : [[40, 22], [58, 34]])
  }, up ? -0.18 : 0.02)
  // The knife.
  const [x, y, a] = up ? [40, -64, -0.9] : [46, -32, 0.35]
  p.at(x, y, () => { p.shape('#dfe5e2', curve([[4, -4], [30, -6], [36, 1], [28, 6], [4, 4]], true, 3), 1.8).shape(C.brown, rect(-10, -3.4, 15, 7, 2), 1.7) }, a)
}
/** The rain is over. He has a roof all the same. */
function umbrella(p: Print, sees: boolean): void {
  p.at(0, 0, () => {
    person(p, { top: '#d8603f', legs: '#4a5a78', shoes: '#4a8fa0', step: 5, short: true, near: [[14, -102], [18, -128]] })
    p.at(1, -121, () => (sees ? facing(p, { mouth: 'wow', look: 1.4 }) : side(p, {})), 0, 1.24)
    dongLeaf(p, 20, -132, 96, sees ? -0.9 : -1.1, '#5c9a54')
    hand(p, 19, -130)
  }, 0, 0.64)
}

const ORANGE = { full: '#f08a24', lit: '#ffb347', shade: '#c9621a' }
const orange = (p: Print, x: number, y: number, r = 8, leaf = false): void => {
  p.dot(x, y, r + 1.6).dot(x, y, r, ORANGE.shade).dot(x - r * 0.14, y - r * 0.14, r * 0.84, ORANGE.full).dot(x - r * 0.34, y - r * 0.36, r * 0.34, ORANGE.lit)
  if (leaf) p.shape('#4f8a4a', curve([[x, y - r], [x + 5, y - r - 6], [x + 13, y - r - 5], [x + 7, y - r]], true, 3), 1.2)
}
function heap(p: Print, x: number, y: number, n: number, r: number): void {
  for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) orange(p, x + (i - (n - row - 1) / 2) * r * 2.05, y - r - row * r * 1.72, r, (i + row * 2) % 3 === 0)
}
/** From the red hills behind Vinh. They cost what they cost, and people carry them to Hanoi like eggs. */
function orangeStall(p: Print): void {
  for (const x of [-118, 116]) p.shape(C.grey, rect(x - 3, -204, 6, 204, 1), 1.8)
  for (let i = 0; i < 12; i++) {
    const [a, b] = [-132 + i * 22, -132 + (i + 1) * 22]
    p.shape(i % 2 ? '#fff6df' : '#e8872a', [[a * 0.88, -226], [b * 0.88, -226], [b, -198], ...oval((a + b) / 2, -198, 11, 7, 0, Math.PI)], 1.7)
  }
  board(p, -6, -184, 170, 36, [['CAM VINH', 28, C.brick, 19]], '#ffe9b0')
  // Crates on crates, straw between.
  for (const [x, y] of [[-78, 0], [-16, 0], [46, 0]] as const) {
    p.shape('#c79a5c', rect(x - 30, y - 34, 60, 34, 1), 2).lines([[[x - 30, y - 22], [x + 30, y - 22]], [[x - 30, y - 11], [x + 30, y - 11]]], 1.4)
    for (const s of [-22, 22]) p.shape('#a87a42', rect(x + s - 3, y - 34, 6, 34, 0.6), 1.5)
  }
  p.shape('#a5733c', rect(-112, -42, 192, 8, 1), 2.1)
  heap(p, -76, -42, 5, 7.6)
  heap(p, -4, -42, 4, 8.2)
  // Peanuts out of the sand, by the tin.
  p.shape('#d9c49a', curve([[34, -42], [30, -60], [36, -72], [72, -72], [78, -60], [74, -42]], true, 4), 2).fill('#b5793f', oval(54, -72, 18, 5), 0)
  p.fill('#8a4f30', bunch(Array.from({ length: 16 }, (_, i) => oval(40 + (i * 7.7) % 29, -73 - (i % 3) * 2, 2.6, 1.9))), 0)
  p.shape(C.white, rect(38, -62, 32, 13, 1), 1.4).text('LẠC', 54, -55, 10.4, C.brick)
}
/** Her scales have a pan, a beam and a weight, and there is always one more on top. */
function seller(p: Print, sees: boolean): void {
  person(p, { top: '#4f8a78', legs: '#3a3440', shoes: '#c9583a', near: sees ? [[-18, -100], [-22, -126]] : [[18, -110], [30, -124]], far: sees ? [[18, -106], [30, -116]] : [[20, -100], [32, -92]] })
  const [x, y] = [34, -128]
  p.line([[x - 22, y + 2], [x + 30, y - 3]], 3.6).line([[x - 22, y + 2], [x + 30, y - 3]], 1.5, C.ochre)
  p.lines([[[x + 26, y - 2], [x + 12, y + 30]], [[x + 26, y - 2], [x + 40, y + 30]], [[x - 18, y + 2], [x - 18, y + 16]]], 1.1)
  p.shape(C.grey, curve([[x + 8, y + 30], [x + 44, y + 30], [x + 36, y + 37], [x + 16, y + 37]], true, 3), 1.7).shape(C.dark, rect(x - 23, y + 16, 10, 11, 2), 1.6)
  for (const [dx, dy] of [[17, 24], [30, 24], [24, 14]] as const) orange(p, x + dx, y + dy, 6)
  p.at(1, -121, () => { if (sees) facing(p, { bun: true, mouth: 'wow', look: 2 }); else side(p, { bun: true }); p.at(0, 0, () => leafHat(p, C.red), sees ? 0 : 0.04) }, sees ? 0 : 0.06)
}
/** He has eaten one, and kept the peel for a smile. */
function grin(p: Print): void {
  p.at(0, 0, () => {
    for (const s of [-1, 1]) { p.shape('#5a6f94', tube([[s * 7, -78, 10], [s * 8, -42, 8.4], [s * 8, -8, 6.6]]), 2.1); p.shape(C.brick, curve([[s * 2, -5], [s * 9, -9], [s * 17, -4], [s * 16, 0], [s * 2, 0]], true, 4), 1.8) }
    dress(p, '#e9dfc4', curve([[-9, -122], [-18, -117], [-20, -92], [-18, -70], [18, -70], [20, -92], [18, -117], [9, -122], [0, -119]], true), 4, 2.4)
    for (const y of [-108, -96, -84]) p.line([[-19, y], [19, y]], 3, '#4a7f9c')
    arm(p, '#e9dfc4', [-16, -112], [[-28, -96], [-14, -84]])
    arm(p, '#e9dfc4', [16, -112], [[30, -100], [22, -82]])
    p.at(0, -121, () => {
      facing(p, { mouth: 'flat', look: 1 })
      p.shape(ORANGE.full, curve([[-9, -15], [0, -13.4], [9, -15], [6, -7], [0, -5], [-6, -7]], true, 4), 1.7)
      p.lines([[[-4, -13.6], [-3.4, -7]], [[0, -13], [0, -6]], [[4, -13.6], [3.4, -7]]], 1.2, '#fff0d0')
    }, 0.08, 1.24)
    orange(p, 20, -78, 7.4)
  }, 0, 0.64)
}

// Below the road ---------------------------------------------------------------------------------

/** Up to its nose in the last warm water of the year, and on its back somebody who ought to be sweeping the yard. */
function buffalo(p: Print, sees: boolean): void {
  const [hide, dim, horn] = ['#5c5650', '#3f3a37', '#d9cbb0']
  p.lens(-10, 4, 250, 7, '#5d8582', 0.55)
  const back = curve([[-104, 2], [-100, -20], [-78, -36], [-36, -42], [10, -40], [40, -34], [54, -16], [58, 2]], false, 6)
  p.fill(dim, back)
  p.inside(back, () => { p.fill(hide, back.map(([x, y]): Pt => [x - 6, y - 5]), 0); p.fill('#7a736a', oval(-48, -38, 30, 6), 0) })
  p.line(back, 2.5)
  p.at(66, -14, () => {
    // The head: broad brow, wet nose, horns like a boat.
    for (const s of [-1, 1]) p.shape(horn, curve(s < 0 ? [[-8, -20], [-26, -24], [-44, -38], [-42, -24], [-26, -12], [-8, -10]] : [[10, -20], [26, -26], [40, -42], [41, -26], [28, -13], [10, -9]], true), 2)
    p.shape(dim, curve([[-14, -12], [-28, -10], [-30, -3], [-14, -4]], true, 4), 1.8).shape(dim, curve([[14, -12], [28, -12], [30, -5], [14, -3]], true, 4), 1.8)
    p.shape(hide, curve([[-15, -14], [0, -21], [15, -14], [16, 0], [13, 16], [-9, 16], [-14, 0]], true), 2.3)
    p.shape('#8a7f76', curve([[-9, 8], [3, 4], [14, 8], [12, 18], [-7, 18]], true, 4), 1.9).dot(-2, 11, 1.7).dot(7, 11, 1.7)
    for (const x of [-7.6, 8.6]) p.shape(C.white, oval(x, -4, 3.4, 3.8), 1.4).dot(x + (sees ? 0.4 : -1), sees ? -6 : -3, 2)
  }, sees ? -0.16 : 0.06)
  // On his stomach, chin in his hands. He is nine, and has all the time there is.
  p.shape('#3f5f7c', tube([[-34, -46, 9], [-58, -47, 8], [-74, -56, 6.6], [-70, -72, 5.6]]), 2.1).shape(C.skin, curve([[-74, -72], [-66, -73], [-64, -82], [-70, -86], [-76, -80]], true, 4), 1.6)
  dress(p, '#d8603f', curve([[-38, -40], [-40, -54], [-18, -60], [0, -62], [6, -50], [0, -41]], true), 3, 2.2)
  p.at(2, -56, () => side(p, { mouth: sees ? 'wow' : 'smile', eyes: sees ? 'up' : 'shut' }), sees ? 0.1 : 0.36, 0.92)
  arm(p, '#d8603f', [2, -52], sees ? [[16, -44], [24, -52]] : [[18, -42], [16, -58]], true)
  p.lens(74, 6, 60, 2.4, '#f4f3e2', 0.9).lens(-60, 7, 90, 2.4, '#f4f3e2', 0.8)
}

/** Once a year the altar comes down to the river, is scrubbed by the men of the house, and goes home shining. */
function altar(p: Print, scrub: 0 | 1): void {
  const [wood, dark, gold] = ['#9c4a2c', '#6b2f20', '#e8b94a']
  p.lens(0, 6, 330, 8, '#5d8582', 0.5)
  // Curved legs, a carved apron, a top like a tray with turned-up ends.
  for (const x of [-66, 66]) p.shape(dark, curve([[x - 9, -54], [x + 9, -54], [x + (x < 0 ? 5 : 9), -30], [x + (x < 0 ? -1 : 11), 2], [x - (x < 0 ? 11 : -1), 2], [x - (x < 0 ? 9 : 5), -30]], true, 4), 2.2)
  p.shape(wood, curve([[-74, -56], [74, -56], [70, -36], [44, -30], [22, -38], [0, -28], [-22, -38], [-44, -30], [-70, -36]], true, 4), 2.3)
  // A dragon's face for some, a lotus for others. Here it is a lotus.
  p.shape(gold, curve([[-13, -40], [-9, -50], [-4, -45], [0, -53], [4, -45], [9, -50], [13, -40], [0, -36]], true, 4), 1.6)
  for (const s of [-1, 1]) p.line(curve([[s * 20, -46], [s * 32, -51], [s * 44, -44], [s * 36, -40], [s * 32, -45]], false, 4), 2.2, gold)
  dress(p, '#b85a34', curve([[-92, -68], [-84, -62], [84, -62], [92, -68], [88, -54], [-88, -54]], true, 4), 4, 2.4)
  p.line([[-70, -61], [30, -61]], 2, '#f3c9a0')
  // Two brothers up to their knees. The younger one does what the elder one says, this morning.
  const brother = (x: number, way: 1 | -1, coat: string, legs: string, hair: string, bald: boolean, out: boolean): void => void p.at(x, 0, () => {
    p.shape(blend(legs, C.black, 0.24), tube([[-6, -56, 10], [4, -30, 9], [4, 2, 7]]), 2.1).shape(legs, tube([[-10, -56, 11], [-16, -30, 9.4], [-18, 2, 7.4]]), 2.2)
    p.lens(-6, 3, 52, 3, '#f4f3e2', 1)
    p.at(-9, -56, () => {
      arm(p, blend(coat, C.black, 0.2), [36, -16], out ? [[52, -8], [70, -8]] : [[48, -4], [58, -6]], true)
      dress(p, coat, curve([[-12, 6], [-13, -12], [2, -26], [28, -32], [42, -26], [43, -10], [26, 0], [8, 8]], true), 4, 2.4)
      p.at(44, -22, () => side(p, { hair, bald, mouth: out ? 'smile' : 'sigh', eyes: out ? 'open' : 'shut' }), 0.5, 0.94)
      arm(p, coat, [34, -16], out ? [[46, 2], [68, -4]] : [[38, 4], [54, -2]], true)
    })
  }, 0, way, 1)
  brother(-128, 1, '#f3ead2', '#4c5f78', C.black, false, scrub === 0)
  brother(130, -1, '#5f8f86', '#4a4038', C.grey, true, scrub === 1)
  // Suds.
  for (const [x, y, r] of [[-40 + scrub * 8, -70, 7], [-28 + scrub * 8, -68, 5], [44 - scrub * 8, -70, 6.4], [54 - scrub * 8, -67, 4.4], [-56, -12, 4], [30, 2, 6], [44, 5, 4.4], [18, 5, 4]] as const) p.shape('#fffdf6', oval(x, y, r, r * 0.8), 1.3)
}

/** Bamboo cut in the mountains, four days on the way. The house is on board, the dog, and a branch that must not get wet. */
function raft(p: Print, stirs: boolean): void {
  p.lens(0, 6, 400, 8, '#5d8582', 0.5)
  for (const [dy, c] of [[-8, '#8f9a5a'], [-2, '#a9ae6a']] as const) {
    const cane = [...curve([[-196, dy - 2], [-60, dy], [80, dy], [196, dy - 4]], false, 5), ...curve([[196, dy + 5], [80, dy + 9], [-60, dy + 9], [-196, dy + 7]], false, 5)]
    p.shape(c, cane, 2.1).lines(Array.from({ length: 9 }, (_, i): Path => [[-170 + i * 42 + dy, dy - 1], [-169 + i * 42 + dy, dy + 8]]), 1.3)
  }
  for (const x of [-150, -40, 70, 160]) p.line([[x, -12], [x + 3, 9]], 6).line([[x, -12], [x + 3, 9]], 3, '#6b5230')
  // A hut to sleep in.
  p.fill('#4b3a28', curve([[-138, -10], [-134, -44], [-104, -58], [-74, -44], [-70, -10]], true, 4))
  const hut = curve([[-148, -10], [-142, -44], [-106, -66], [-68, -46], [-60, -10], [-72, -10], [-78, -38], [-106, -52], [-130, -38], [-134, -10]], true, 4)
  dress(p, '#c9a25c', hut, 4, 2.3)
  p.lines([curve([[-140, -34], [-106, -60], [-70, -38]]), curve([[-142, -22], [-137, -40], [-124, -50]])], 1.1, '#8a6a34')
  p.shape('#c8503a', curve([[-128, -12], [-120, -24], [-90, -24], [-82, -12]], true, 4), 1.7)
  // Peach, in a tin.
  p.shape(C.blue, rect(118, -30, 20, 20, 2), 1.8)
  const twigs: Path[] = [curve([[128, -30], [124, -50], [132, -76]]), curve([[126, -44], [110, -56], [106, -70]]), curve([[127, -50], [144, -60], [150, -76]])]
  p.lines(twigs, 3)
  for (const [k, twig] of twigs.entries()) twig.forEach(([x, y], i) => { if (i > 2 && i % 2 === 0) p.blossom(x + (speck(i + k * 7) - 0.5) * 9, y + (speck(i * 3 + k) - 0.5) * 6, 4.2, i % 4 ? '#f29aa4' : '#e87f8a', i) })
  // Lunch.
  p.shape(C.dark, rect(28, -18, 24, 8, 2), 1.7).fill('#ff9a3c', oval(40, -18, 9, 3), 0).shape('#4a4440', curve([[26, -24], [30, -40], [50, -40], [54, -24], [40, -19]], true, 4), 2).shape(C.grey, rect(29, -44, 22, 5, 2), 1.6)
  p.at(-14, -10, () => p.at(0, 28, () => {
    sitting(p, '#4f6f86', '#5a4a3c', stirs ? [[18, -70], [36, -62]] : [[18, -66], [34, -70]], undefined, C.skin)
    p.at(1, -88, () => { side(p, { mouth: 'smile', eyes: stirs ? 'open' : 'shut' }); leafHat(p, undefined) }, 0.1)
  }, 0, 1, 1), 0, 0.72)
  // The dog has seen something with horns.
  p.at(86, -10, () => {
    p.shape('#d9a24a', curve([[-14, 0], [-16, -14], [-8, -28], [4, -34], [12, -22], [12, 0]], true), 2.1)
    p.shape('#d9a24a', curve([[-2, -28], [-4, -42], [6, -50], [16, -46], [27, -41], [26, -35], [14, -32], [6, -27]], true), 2.1).shape(C.brown, curve([[-3, -41], [-10, -50], [-1, -51], [4, -47]], true, 4), 1.7)
    p.dot(13, -42, 1.7).dot(26, -39.6, 2.2).line(curve([[-14, -4], [-28, -10], [-28, -24]]), 5).line(curve([[-14, -4], [-28, -10], [-28, -23]]), 2.4, '#d9a24a')
    p.shape(C.white, curve([[2, -26], [10, -28], [11, -10], [4, -6]], true, 4), 1.4)
  }, 0, -1, 1)
}

/** Leaves have to be washed one by one, on both sides, and this is why nobody ever does it alone. */
function washing(p: Print, talks: 0 | 1): void {
  p.lens(0, 6, 300, 7, '#5d8582', 0.5)
  p.shape('#a5733c', rect(-126, -14, 176, 8, 1), 2.1)
  for (const x of [-112, -36, 38]) p.shape(C.brown, rect(x - 4, -8, 8, 18, 1), 1.8)
  const woman = (x: number, way: 1 | -1, top: string, legs: string, hat: boolean, open: boolean): void => void p.at(x, -14, () => {
    p.shape(blend(legs, C.black, 0.24), tube([[-10, -20, 10], [12, -36, 9.6], [24, -42, 8], [21, -22, 6.8], [15, -6, 5.8]]), 2.1)
    p.shape(legs, tube([[-14, -20, 11], [5, -37, 10], [18, -44, 8.4], [15, -24, 7], [8, -6, 6]]), 2.2)
    p.shape(C.skin, curve([[2, -7], [10, -8], [22, -3], [21, 0], [2, 0]], true, 4), 1.7)
    dress(p, top, curve([[-3, -70], [8, -73], [16, -65], [11, -44], [0, -24], [-20, -13], [-27, -25], [-19, -51]], true), 4, 2.3)
    p.at(8, -68, () => { side(p, { bun: true, mouth: open ? 'wow' : 'smile', eyes: open ? 'open' : 'shut' }); if (hat) leafHat(p, '#4a8a7a') }, open ? 0 : 0.24, 0.9)
    arm(p, top, [4, -60], [[22, -40], [38, -20]], true)
    p.at(42, -14, () => dongLeaf(p, 0, 0, 46, 1.9 + (open ? 0.2 : 0), '#6fae5c'))
  }, 0, way, 1)
  woman(-86, 1, '#e39a4a', '#2f2c34', true, talks === 0)
  woman(26, -1, '#8a5a94', '#3a4a5c', false, talks === 1)
  for (const [x, y, c] of [[84, 4, '#5c9a54'], [118, -1, '#6fae5c'], [140, 6, '#4a8a50']] as const) p.shape(c, curve([[x - 28, y], [x - 10, y - 5], [x + 12, y - 5], [x + 26, y - 1], [x + 10, y + 5], [x - 12, y + 5]], true, 4), 1.7).line([[x - 26, y], [x + 24, y - 1]], 1, '#c9d98a')
  // One leaf is taken.
  p.at(118, -4, () => {
    p.shape(C.white, curve([[-17, -9], [-10, -4], [8, -7], [11, -20], [17, -23], [22, -19], [20, -12], [16, 0], [4, 3], [-10, 2]], true), 1.9).shape(C.yellow, curve([[21, -20], [30, -17.4], [21, -15.4]], true, 4), 1.2).dot(17.6, -18.6, 1.3).line(curve([[-8, -3], [0, 0], [7, -3]]), 1.3)
  }, 0, 1.1)
}

/** It has no roots worth the name and gets everywhere. In flower it is forgiven. */
function hyacinth(p: Print): void {
  p.lens(0, 3, 190, 7, '#4a7672', 0.5)
  const spots = Array.from({ length: 15 }, (_, i): readonly [number, number, number] => [-74 + i * 10.6 + (speck(i) - 0.5) * 9, -2 - speck(i + 20) * 9, 8 + speck(i + 40) * 5])
  for (const [i, [x, y, r]] of spots.entries()) {
    p.line([[x, 2], [x + 1, y - 4]], 4.4).line([[x, 2], [x + 1, y - 4]], 2.2, '#a5bd6a')
    p.shape(i % 2 ? '#5f9a58' : '#7fae5e', oval(x + (i % 2 ? 3 : -2), y - 6, r, r * 0.66, (speck(i + 3) - 0.5) * 1.2), 1.7)
  }
  for (const x of [-48, 6, 52]) {
    p.line([[x, -8], [x + 2, -30]], 2.4, '#5f7f48')
    for (const [dx, dy] of [[-4, -22], [5, -25], [-3, -31], [5, -33], [1, -39]] as const) p.shape('#b7a0dc', oval(x + dx, dy, 4.8, 3.8), 1.3).fill('#f3cd3c', oval(x + dx, dy - 0.6, 1.2, 1), 0)
  }
}
/** Nobody stands as still as this for nothing. */
function egret(p: Print, struck: boolean): void {
  p.lens(0, 1, 60, 3, '#4a7672', 0.5)
  p.line([[-3, -34], [-5, -16], [-3, 1]], 2.4, '#3c3a36').line([[5, -34], [7, -17], [4, 1]], 2.4, '#3c3a36')
  p.shape(C.white, curve([[-34, -32], [-18, -48], [6, -54], [18, -44], [8, -34], [-14, -29]], true), 2)
  p.line(curve([[-28, -34], [-8, -40], [8, -36]]), 1.3, '#b9b7a4')
  if (struck) {
    p.shape(C.white, curve([[8, -52], [20, -52], [34, -40], [42, -26], [38, -22], [28, -34], [14, -42]], true), 2).shape(C.white, oval(42, -23, 7, 5, 0.8), 1.8).shape(C.yellow, [[44, -19], [52, -2], [48, -20]], 1.4).dot(43, -24, 1.2)
    return
  }
  p.shape(C.white, curve([[4, -50], [18, -58], [10, -74], [16, -90], [26, -92], [24, -84], [18, -76], [27, -58], [16, -44]], true), 2)
  p.shape(C.white, curve([[14, -88], [18, -96], [27, -95], [31, -90], [24, -85]], true, 4), 1.8).shape(C.yellow, [[30, -93], [52, -88], [30, -88]], 1.4).dot(25, -91, 1.3)
}
/** Tied up until the fifth. It has been given a new coat of oil, and a flower. */
function moored(p: Print): void {
  p.lens(0, 5, 250, 7, '#4a7672', 0.5)
  pole(p, [96, 8], [92, -74], 5)
  p.shape('#6b4630', curve([[-118, -28], [-80, -18], [0, -13], [76, -18], [112, -30], [92, 2], [40, 7], [-60, 7], [-98, 0]], true), 2.3)
  p.shape('#8a5e3c', curve([[-116, -30], [-80, -21], [0, -17], [76, -21], [110, -32], [78, -13], [0, -7], [-82, -13]], true), 2.1)
  for (const x of [-52, 4, 54]) p.shape('#b58a54', rect(x - 8, -19, 16, 7, 1), 1.7)
  p.line([[-88, -19], [50, -21]], 5).line([[-88, -19], [50, -21]], 2.6, '#c99e60').shape('#c99e60', oval(58, -21.4, 13, 4, -0.02), 1.7)
  p.line(curve([[104, -30], [102, -22], [93, -40]]), 1.8, '#5d4a34')
  // A hat somebody will miss.
  p.at(26, -26, () => p.shape('#f0dda6', [[-20, 2], [0, -16], [20, 2], [0, 6]], 1.9).lines([curve([[-13, -1], [0, 1.6], [13, -1]], false, 3), curve([[-7, -7], [0, -5.4], [7, -7]], false, 3)], 1, '#a5803e'))
  // On the pole sits a kingfisher: the most expensive colour on the river.
  p.at(92, -76, () => {
    p.shape('#2f86b0', curve([[-13, 9], [-9, -6], [0, -15], [9, -14], [9, -3], [2, 3]], true, 4), 1.7).shape('#ef8f3a', curve([[1, 2], [9, -4], [8, 3], [3, 5]], true, 3), 1.2).fill(C.white, oval(3, -8, 2.4, 1.6), 0)
    p.shape(C.dark, [[8, -12], [22, -8], [8, -8]], 1.1).dot(6, -11, 1.3)
  })
}

/** At the end of every village road stands bamboo, and it talks. */
function bamboo(p: Print): void {
  const canes = [[-40, -0.2, 236, 1], [-24, -0.1, 262, 0], [-10, -0.02, 286, 1], [4, 0.05, 254, 0], [18, 0.12, 276, 1], [34, 0.2, 232, 0]] as const
  // What stands behind it, and what it stands in.
  p.fill('#557f50', bunch(Array.from({ length: 26 }, (_, i) => oval((speck(i) - 0.5) * 128 + 6, -120 - speck(i + 50) * 130, 26 + speck(i + 9) * 16, 13 + speck(i + 5) * 8, (speck(i + 2) - 0.5) * 1.4))), 0)
  const tip = (x: number, lean: number, h: number, t: number): Pt => [x + lean * h * t * (0.5 + t * 0.7), -h * t]
  for (const [x, lean, h, light] of canes) {
    const path = curve([0, 0.3, 0.6, 0.84, 1].map((t) => tip(x, lean, h, t)), false, 5)
    const joints = Array.from({ length: 9 }, (_, i): Path => { const [jx, jy] = tip(x, lean, h, 0.06 + i * 0.1); return [[jx - 4, jy], [jx + 4, jy + 0.6]] })
    p.line(path, 8.4).line(path, 5, light ? '#8fae5a' : '#6f9650').lines(joints, 1.6)
  }
  const spray = canes.flatMap(([x, lean, h], i) => Array.from({ length: 21 }, (_, k): readonly [number, number, number, number] => {
    const [lx, ly] = tip(x, lean, h, 0.34 + k * 0.033)
    return [lx + (speck(i * 20 + k) - 0.5) * 46, ly + speck(i * 9 + k * 3) * 12, (speck(i + k * 5) - 0.5) * 2.4 + Math.PI / 2, 22 + speck(i * 3 + k) * 14]
  }))
  const leaf = ([x, y, a, l]: readonly [number, number, number, number]): Pt[] => curve([[x, y], [x + Math.cos(a - 0.2) * l * 0.4, y + Math.sin(a - 0.2) * l * 0.4], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + 0.24) * l * 0.4, y + Math.sin(a + 0.24) * l * 0.4]], true, 3)
  for (const [part, colour] of [[0, '#4d7a48'], [1, '#6f9c50'], [2, '#a3bb62']] as const) for (const l of spray.filter((_, i) => i % 3 === part)) p.shape(colour, leaf(l), 1.3)
  p.shape('#6f8f4a', curve([[-66, 2], [-52, -14], [-30, -9], [-12, -18], [10, -10], [30, -17], [46, -8], [62, 2]], true, 4), 1.9)
  for (const [x, h] of [[-46, 34], [24, 28], [50, 40]] as const) p.shape('#b59a5e', [[x - 6, 0], [x + 1, -h], [x + 7, 0]], 1.8).line([[x - 3, -h * 0.4], [x + 4, -h * 0.5]], 1.2)
}

/** These have already crossed. */
function swimmers(p: Print, look: boolean): void {
  for (const [i, [x, y, s]] of ([[-78, -2, 1], [-36, 3, 1.06], [8, -3, 0.95], [48, 2, 1.04], [86, -2, 0.7]] as const).entries()) p.at(x, y, () => {
    p.lens(0, 3, 50, 2.6, '#f4f3e2', 0.9)
    const up = look && i !== 2
    p.shape(i === 1 ? '#c9985a' : C.white, curve([[-17, -10], [-11, -5], [6, -7], [9, up ? -21 : -18], [14, up ? -27 : -23], [20, up ? -25 : -21], [20, up ? -19 : -15], [16, -8], [15, -1], [6, 1], [-9, 1], [-14, -3]], true, 4), 1.9)
    p.fill('#d9cba6', curve([[-10, -4], [-2, -7], [7, -4], [0, -1]], true, 3), 0)
    p.shape(C.yellow, curve(up ? [[19, -24], [26, -25], [19, -20]] : [[19, -19], [27, -16.6], [19, -15]], true, 3), 1.2).dot(15.6, up ? -22.4 : -18.4, 1.3)
  }, 0, s)
}

// Painted anew every time --------------------------------------------------------------------------

/** Smoke that knows where the wind comes from. */
const smoke = (wide: number, high: number, colour: string, strength: number) => ({ g, time }: Live): void => {
  g.fillStyle = colour
  for (let i = 0; i < 14; i++) {
    const t = (time * 0.07 + i / 14) % 1
    g.globalAlpha = strength * Math.min(1, t * 6) * (1 - t)
    g.beginPath()
    g.ellipse(-t * wide - Math.sin(time * 0.5 + i * 2) * 5 * t, -(t ** 0.8) * high, 3 + t * 16, 2.4 + t * 8, 0.3, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** The sun is not strong enough for a ladder. It lies on the river in scales. Then the strand on our side, grass, and what flowers in it. */
function strand(f: Field): void {
  const { g, w, top } = f
  const lens = (x: number, y: number, a: number, b: number): void => {
    g.moveTo(x - a, y)
    g.quadraticCurveTo(x, y - b, x + a, y)
    g.quadraticCurveTo(x, y + b, x - a, y)
  }
  const deep = f.y(0.8) - top
  for (const [colour, from, to] of [['#fffdf0', 0, 40]] as const) {
    g.fillStyle = colour
    g.globalAlpha = 0.85
    g.beginPath()
    for (let i = from; i < to; i++) {
      const t = speck(i) ** 0.8
      const spread = from ? 1 : 0.12 + t * 0.3
      lens(w * (0.46 + (speck(i + 71) - 0.5) * spread) + Math.sin(f.time * 0.6 + i) * 5, top + 2 + t * deep, (9 + t * 44) * (0.4 + speck(i + 33)), 0.8 + t * 2)
    }
    g.fill()
  }
  // Small waves, which stay where they are when we go by.
  for (const [part, colour] of [[0, '#a5c0bd'], [1, '#fffdf0']] as const) {
    g.fillStyle = colour
    g.globalAlpha = 0.8
    g.beginPath()
    for (let row = 0; row < 8; row++) {
      const depth = 0.2 + row * 0.072
      const [far, gap] = [w / 2 / f.m(depth) + 2, 2.6 - row * 0.12]
      for (let n = Math.floor((f.at - far) / gap); n * gap < f.at + far; n++) {
        const s = speck(n * 13 + row * 57)
        if (s < 0.3 || (s > 0.72 ? 1 : 0) !== part) continue
        const m = f.m(depth) / 100
        lens(f.x((n + speck(n + row * 91)) * gap, depth), f.y(depth + (speck(n * 3 + row) - 0.5) * 0.06), (26 + s * 50) * m * (0.86 + 0.14 * Math.sin(f.time * 0.8 + n * 2 + row)), 2.6 * m)
      }
    }
    g.fill()
  }
  g.globalAlpha = 1
  const reach = w / 2 / f.m(1) / 0.86 + 1
  const first = Math.floor((f.at - reach) * 2) / 2
  const strip = (colour: string, base: number, amount: number, seed: number): void => {
    g.fillStyle = colour
    g.beginPath()
    for (let at = first; at <= f.at + reach + 0.5; at += 0.5) g[at === first ? 'moveTo' : 'lineTo'](f.x(at, 0.86), f.y(base + (Math.sin(at * 0.7 + seed) + speck(Math.round(at * 2) + seed) * 0.8) * amount))
    g.lineTo(w + 60, f.foot + 60)
    g.lineTo(-60, f.foot + 60)
    g.fill()
  }
  strip('#c7c39d', 0.752, 0.01, 1)
  strip(SAND.lit, 0.768, 0.01, 1)
  strip('#a9b46c', 0.826, 0.012, 5)
  strip('#8fa35a', 0.856, 0.008, 9)
  const k = f.m(1) / 100
  g.strokeStyle = '#5c7a44'
  g.lineWidth = Math.max(1.2, k * 1.7)
  g.beginPath()
  const spots: [number, number][] = []
  for (let n = Math.floor(first / 0.34); n * 0.34 <= f.at + reach; n++) {
    const s = speck(n)
    if (s > 0.72) continue
    const [x, y] = [f.x(n * 0.34 + s * 0.2, 0.86), f.y(0.846 + speck(n + 500) * 0.03) + 3 * k]
    for (const lean of [-6, 1, 7]) {
      g.moveTo(x + lean * 0.4 * k, y)
      g.quadraticCurveTo(x + lean * 0.5 * k, y - 8 * k, x + (lean * 1.5 + s * 4) * k, y - (12 + s * 10) * k)
    }
    if (s < 0.24) spots.push([x + 6 * k, y - (13 + s * 30) * k])
  }
  g.stroke()
  for (const [colour, r] of [['#fffdf2', 3.2], ['#f0b23a', 1.3]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (const [x, y] of spots) {
      g.moveTo(x + r * k, y)
      g.arc(x, y, Math.max(1, r * k), 0, 7)
    }
    g.fill()
  }
}

// -------------------------------------------------------------------------------------------------

const GREENS = { dark: '#4a7058', leaf: '#6f9a5c', lit: '#b2c272', ink: '#22392f', head: '#efe3bd' }
const poses = (name: string, cut: Omit<Cut, 'draw'>, draw: (p: Print, second: boolean) => void): Record<string, Cut> => ({ [name + '1']: { ...cut, draw: (p) => draw(p, false) }, [name + '2']: { ...cut, draw: (p) => draw(p, true) } })

export const land: Land = {
  light: {
    sky: [[0, '#5585a0'], [0.24, '#83abb8'], [0.48, '#b7cfcc'], [0.74, '#e4e6d2'], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.47, y: 0.34, r: 25, colour: '#fffdf2', glow: '#fff4d2b0', ring: '#fbf3dc' },
    tint: '#fffdf6',
    dark: 0,
  },
  cuts: {
    distance,
    hong: { w: 1290, h: 268, sharp: 0.7, draw: hongLinh },
    valley: { w: 2200, h: 126, under: 32, sharp: 0.7, draw: (p) => p.at(150, 0, () => valley(p)) },
    tongue: { w: 880, h: 124, under: 14, draw: (p) => p.at(300, 0, () => tongue(p)) },
    village: { w: 330, h: 122, under: 8, draw: village },
    kiln: { w: 110, h: 112, under: 4, draw: kiln },
    quyet: { w: 340, h: 180, under: 2, draw: quyet },
    bridge: { w: 540, h: 124, under: 30, draw: benThuy },
    sail: { w: 90, h: 94, under: 5, draw: sail },
    veil: {
      w: 900, h: 80, sharp: 0.4,
      draw(p) { for (const [x, y, w, h, k] of [[-160, -56, 520, 9, 0.6], [80, -40, 640, 11, 0.5], [-260, -28, 330, 7, 0.55], [220, -16, 420, 8, 0.5], [-40, -8, 340, 5, 0.6]] as const) p.lens(x, y, w, h, '#fffaea', k) },
    },
    ...poses('ferry', { w: 336, h: 88, under: 10 }, ferry),
    net: { w: 270, h: 158, under: 12, draw: liftNet },
    egrets1: { w: 170, h: 70, draw: egrets(1) },
    egrets2: { w: 170, h: 70, draw: egrets(-0.5) },
    stop: { w: 320, h: 238, draw: busStop },
    ...poses('wait', { w: 170, h: 172 }, waiting),
    ...poses('father', { w: 150, h: 178 }, (p, second) => father(p, second ? 1 : 0)),
    ...poses('kids', { w: 280, h: 138 }, (p, second) => runners(p, second ? 1 : 0)),
    crackers: { w: 250, h: 232, draw: crackerStall },
    ...poses('granny', { w: 210, h: 160 }, granny),
    dong: { w: 330, h: 176, draw: leafGarden },
    ...poses('cutter', { w: 150, h: 140 }, cutter),
    ...poses('leaf', { w: 130, h: 160 }, umbrella),
    oranges: { w: 280, h: 230, draw: orangeStall },
    ...poses('seller', { w: 170, h: 180 }, seller),
    grin: { w: 70, h: 118, draw: grin },
    ...poses('buffalo', { w: 270, h: 110, under: 14 }, buffalo),
    ...poses('altar', { w: 340, h: 116, under: 16 }, (p, second) => altar(p, second ? 1 : 0)),
    ...poses('raft', { w: 420, h: 90, under: 16 }, raft),
    ...poses('wash', { w: 320, h: 118, under: 16 }, (p, second) => washing(p, second ? 1 : 0)),
    ...poses('ducks', { w: 230, h: 36, under: 10 }, swimmers),
    hyacinth: { w: 190, h: 50, under: 10, draw: hyacinth },
    ...poses('egret', { w: 110, h: 100, under: 6 }, egret),
    moored: { w: 250, h: 96, under: 14, draw: moored },
    bamboo: { w: 250, h: 292, draw: bamboo },
    reeds: { w: 170, h: 132, under: 10, draw: (p) => reeds(p, 7, GREENS) },
  },
  plain: { wash: [[0, SILVER], [0.4, '#cbdad3'], [1, '#93b5b2']], marks: 'none', ink: '#a9c3bf', paint: strand },
  bank: { deep: 34, wash: [[0, '#8fa35a'], [1, '#66864c']], marks: 'grass', ink: '#47683d', shine: '#c3c66e' },
  near: { wash: [[0, '#c9d8cc'], [0.36, '#96b8b0'], [1, '#437a7e']], marks: 'lens', ink: '#7fa5a0', shine: '#eef0de', mirror: 0.46, level: true },
  road: { tar: '#a8a290', edge: '#7b7564', line: '#f3ecd6' },
  lay({ put, live }) {
    const M = 26
    const hero = { across: 0.1, dx: 0.2 }
    /** Somewhere in the valley, in centimetres from the middle of it. */
    const there = (x: number, y: number) => ({ across: hero.across, dx: hero.dx + x / 100, up: -y / 100 })
    put('distance', M, 0.012, there(-150, -92))
    put('hong', M, 0.018, there(0, -92))
    put('valley', M, 0.026, there(-150, 0))
    put('veil', M, 0.0262, { ...there(-120, -96), moves: 'drift' })
    put('veil', M, 0.0262, { ...there(330, -112), moves: 'drift', flip: true, pace: 0.7 })
    put('sail', M, 0.0263, { ...there(152, -46), size: 0.42, moves: 'float', pace: 0.5 })
    put('quyet', M, 0.0264, there(420, -14))
    put('kiln', M, 0.0265, there(258, -28))
    live(M, 0.0266, smoke(70, 74, '#fdf8ea', 0.42), there(266, -134))
    put('tongue', M, 0.0267, there(-300, 0))
    put('village', M, 0.0268, there(-352, -54))
    live(M, 0.0269, smoke(40, 46, '#fdf8ea', 0.34), there(-250, -74))
    put('bridge', M, 0.027, there(-820, 0))
    live(M, 0.0271, homecoming, there(-820, 0))
    put('sail', M, 0.09, { ...there(-150, 0), size: 0.74, moves: 'float', pace: 0.6, mirror: 0.35, flip: true })
    put('egrets1', M, 0.03, { dx: 1.4, up: 1.7, moves: 'fly', pace: 0.3, turns: ['egrets2'], every: 0.46 })
    put('ferry1', 14, 0.42, { size: 1.2, rides: 0.25, moves: 'float', pace: 0.6, mirror: 0.3, turns: ['ferry2'], every: 0.6 })
    put('net', 27.6, 0.6, { mirror: 0.25 })
    // Along the dyke. Every one of them is waiting for somebody.
    put('stop', 8.6, 0.92)
    put('wait1', 8.9, 0.945, { when: [-99, -0.6] })
    put('wait2', 8.9, 0.945, { when: [-0.6, 99] })
    put('father1', 17.6, 0.95, { flip: true, rides: -0.3, turns: ['father2'], every: 0.24 })
    put('crackers', 21, 0.92)
    put('granny1', 22.7, 0.95, { when: [-99, -0.8] })
    put('granny2', 22.7, 0.95, { when: [-0.8, 99] })
    live(21.6, 0.951, smoke(18, 60, '#fffaf0', 0.36), { up: 0.4 })
    put('cutter1', 30, 0.95, { turns: ['cutter2'], every: 0.9 })
    put('dong', 31.6, 0.93)
    put('leaf1', 33.5, 0.955, { when: [-99, -0.9] })
    put('leaf2', 33.5, 0.955, { when: [-0.9, 99] })
    put('grin', 35.8, 0.955)
    put('oranges', 37.5, 0.92)
    put('seller1', 38.8, 0.95, { when: [-99, -1] })
    put('seller2', 38.8, 0.95, { when: [-1, 99] })
    put('kids1', 43.2, 0.87, { rides: 0.38, turns: ['kids2'], every: 0.2 })
    put('bamboo', 49.4, 0.88, { moves: 'sway', pace: 0.5 })
    // And in the pond behind it.
    put('buffalo1', 9.5, 1.6, { moves: 'float', pace: 0.5, when: [-99, 0.6] })
    put('buffalo2', 9.5, 1.6, { moves: 'float', pace: 0.5, when: [0.6, 99] })
    put('egret1', 14.6, 1.56, { turns: ['egret1', 'egret1', 'egret2'], every: 1.1 })
    put('altar1', 20, 1.78, { turns: ['altar2'], every: 0.55 })
    put('ducks1', 27.2, 1.44, { moves: 'float', when: [-99, 0.4] })
    put('ducks2', 27.2, 1.44, { moves: 'float', when: [0.4, 99] })
    put('raft1', 33.4, 1.66, { rides: 0.25, moves: 'float', pace: 0.6, turns: ['raft2'], every: 1.6 })
    put('moored', 39.6, 1.62, { moves: 'float', pace: 0.5 })
    put('wash1', 45, 1.8, { turns: ['wash2'], every: 1.3 })
    for (const [at, flip] of [[3.6, false], [16.4, true], [25, false], [37.6, true], [49.6, false]] as const) put('reeds', at, 2, { foot: true, flip, moves: 'sway', size: 0.84 })
    // Only a telephone is tall enough for these.
    put('ducks1', 9.6, 2.35, { moves: 'float', flip: true, turns: ['ducks2'], every: 2.2 })
    put('egret1', 27, 2.8, { flip: true, turns: ['egret1', 'egret2'], every: 1.7 })
    put('ducks2', 39.4, 2.4, { moves: 'float', turns: ['ducks1'], every: 1.8 })
    for (const [at, depth, flip] of [[6.6, 2.5, false], [12.4, 2.9, true], [19.6, 2.6, true], [24, 3, false], [29.8, 2.5, false], [35, 2.9, true], [42.4, 2.6, false], [47.4, 2.9, true]] as const) put('hyacinth', at, depth, { flip, moves: 'float', pace: 0.4, size: 1.3 })
  },
}
