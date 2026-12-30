import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Cut, Field, Lamp, Land, Live } from './land.ts'
import { arm, bough, bunch, dress, facing, hand, leafHat, person, pole, shoe, side, stool, tube } from './mai.ts'

/**
 * Hạ Long, six in the evening. The sun is gone, the sky has not noticed yet, and the water is as green as a bottle. A dragon came down here
 * once and spat pearls, and every one of them became an island. Two of them are roosters, and they have been about to fight, or to kiss, ever since.
 */

const TINT = '#f8dcda'
/** A colour as it is to be seen through the dusk. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#f8c3b4')
const ROCK = { glow: q('#efbfb0'), lit: q('#b0929f'), mid: q('#87728f'), shade: q('#574e79'), key: q('#2c284b') }
/** The same stone, but these two stand nearer to the light. */
const HERO = { glow: q('#f8cfb8'), lit: q('#c0a3a5'), mid: q('#957d91'), shade: q('#5d527b'), key: q('#2c284b') }
const SCRUB = { lit: q('#7f9a72'), leaf: q('#4f7567'), dark: q('#2c4a55') }
const JADE = { pale: q('#c3cdb8'), light: q('#79ae9b'), full: q('#33757a'), deep: q('#1f565f'), night: q('#123c4b') }
const BULB = '#fff3c8'
const SAIL = { lit: q('#e98f4a'), full: q('#c4643a'), shade: q('#8a3f38'), rib: q('#552a32') }
const WOOD = { lit: q('#a8705a'), full: q('#7b4a45'), shade: q('#4e2f3c') }

/** The same number between 0 and 1 for the same n, whenever you ask. */
const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 11.3) * 43758.5453
  return s - Math.floor(s)
}
const lamp = (x: number, y: number, r: number, strength = 0.9, colour = '#ffb85e', flicker = false): Lamp => ({ x, y, r, strength, colour, ...(flicker && { flicker }) })

// Limestone --------------------------------------------------------------------------------------

/** A crack: it opens and closes again, and it is never straight. */
const crack = (path: Path, wide: number): Pt[] => {
  const mid = curve(path, false, 4)
  const side = (s: 1 | -1): Pt[] => mid.map(([x, y], i): Pt => {
    const [a, b] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const k = (s * wide * Math.sin((Math.PI * (i + 0.6)) / (mid.length + 0.2)) * (0.7 + 0.5 * speck(i + a[0]))) / 2 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)
    return [x + (b[1] - a[1]) * k, y - (b[0] - a[0]) * k]
  })
  return [...side(1), ...side(-1).reverse()]
}
/** The highest point of a closed shape at x. */
const roof = (line: Path, x: number): number => {
  let best = 0
  for (let i = 0; i < line.length; i++) {
    const [[x0, y0], [x1, y1]] = [line[i]!, line[(i + 1) % line.length]!]
    if ((x0 - x) * (x1 - x) <= 0 && x0 !== x1) best = Math.min(best, y0 + ((y1 - y0) * (x - x0)) / (x1 - x0))
  }
  return best
}

/** No wind has ever left an edge smooth. */
const rugged = (line: Path, seed: number, by = 2.6): Pt[] => line.map(([x, y], i): Pt => (y > -3 ? [x, y] : [x + (speck(seed * 31 + i) - 0.5) * by * 2, y + (speck(seed * 17 + i) - 0.5) * by * 1.4]))

interface Stone { glow: string; lit: string; mid: string; shade: string; key: string }
/** Rock that rain has combed: light where the last of the sky still reaches, dark behind `split`, grooves from top to bottom. */
function crag(p: Print, line: Path, split: Path, tone: Stone, seed: number, grooves = 12): void {
  const xs = line.map(([x]) => x)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const w = right - left
  const edge = curve(split, false, 5)
  const cut = (y: number): number => (edge.find((e) => e[1] >= y) ?? edge.at(-1)!)[0]
  p.block(tone.lit, line, 0.4)
  p.inside(line, () => {
    p.fill(tone.mid, [...edge.map(([x, y], i): Pt => [x - w * (0.1 + 0.05 * Math.sin(i * 1.7 + seed)), y]), [right + 9, 9], [right + 9, edge[0]![1] - 40], [edge[0]![0] - w * 0.1, edge[0]![1] - 40]], 0)
    p.block(tone.shade, [...edge, [right + 9, 9], [right + 9, edge[0]![1] - 40], [edge[0]![0], edge[0]![1] - 40]], 0.4)
    const combed = Array.from({ length: grooves }, (_, i): readonly [x: number, path: Path, wide: number] => {
      const x = left + w * ((i + 0.3 + speck(seed + i) * 0.5) / grooves)
      const top = roof(line, x)
      const y = top * (0.96 - 0.46 * speck(seed * 3 + i))
      const long = -top * (0.2 + 0.36 * speck(seed * 5 + i))
      return [x, [[x, y], [x + (speck(i + seed) - 0.5) * 7, y + long * 0.35], [x + (speck(i * 3 + seed) - 0.4) * 9, y + long * 0.7], [x + (speck(i * 7 + seed) - 0.4) * 11, y + long]], 1.6 + w * 0.011 * speck(i * 11 + seed)]
    })
    const dark = (x: number, y: number): boolean => x > cut(y)
    p.fill(tone.mid, bunch(combed.filter(([x, [, a]]) => !dark(x, a![1])).map(([, path, wide]) => crack(path, wide * 1.7))), 0)
    p.fill(tone.key, bunch(combed.filter(([x, [, a]]) => dark(x, a![1])).map(([, path, wide]) => crack(path, wide * 1.3))), 0)
    // Ledges, each with a little of the evening on it.
    p.fill(tone.glow, bunch(Array.from({ length: Math.round(grooves * 0.7) }, (_, i): Pt[] => {
      const x = left + w * (0.06 + 0.5 * speck(seed + i * 13))
      const y = roof(line, x) * (0.9 - 0.7 * speck(seed + i * 17))
      const l = w * (0.03 + 0.04 * speck(i * 19 + seed))
      return [[x - l, y + 1.4], [x - l * 0.2, y - 1.4], [x + l, y - 0.4], [x + l * 0.4, y + 2]]
    })), 0)
  })
}
/** What grows where no soil is. */
function scrub(p: Print, spots: readonly (readonly [x: number, y: number, r: number])[], { lit, leaf, dark }: typeof SCRUB = SCRUB): void {
  const tufts = spots.flatMap(([x, y, r], i) => Array.from({ length: 6 }, (_, k): readonly [number, number, number] =>
    [x + (speck(i * 7 + k) - 0.5) * r * 1.9, y + (speck(i * 5 + k * 3) - 0.6) * r * 0.9, r * (0.42 + 0.3 * speck(i + k * 9))]))
  p.fill(dark, bunch(tufts.map(([x, y, r]) => oval(x + r * 0.16, y + r * 0.14, r, r * 0.78))), 0)
  p.fill(leaf, bunch(tufts.map(([x, y, r]) => oval(x - r * 0.06, y - r * 0.1, r * 0.8, r * 0.58))), 0)
  p.fill(lit, bunch(tufts.filter((_, i) => i % 2 === 0).map(([x, y, r]) => oval(x - r * 0.24, y - r * 0.36, r * 0.46, r * 0.27))), 0)
}

/** Straight out of the water, a shoulder, a round top, and down again on the other side. */
function island(x: number, w: number, h: number, seed: number): Pt[] {
  const k = (n: number, by: number): number => (speck(seed * 9.7 + n) - 0.5) * by
  return curve([[x - w * 0.46, 1], [x - w * 0.5, -h * 0.1], [x - w * (0.45 + k(1, 0.05)), -h * 0.42], [x - w * (0.36 + k(2, 0.1)), -h * (0.74 + k(3, 0.14))], [x - w * (0.16 + k(4, 0.1)), -h * (0.95 + k(5, 0.06))],
    [x + w * (0.06 + k(6, 0.12)), -h], [x + w * (0.25 + k(7, 0.08)), -h * (0.86 + k(8, 0.12))], [x + w * (0.37 + k(9, 0.07)), -h * (0.6 + k(10, 0.16))], [x + w * 0.45, -h * 0.28], [x + w * 0.5, -h * 0.08], [x + w * 0.46, 1]], true, 5)
}
/** A row of them, as flat as paper: the further, the more they are made of evening. */
function row(p: Print, isles: readonly (readonly [x: number, w: number, h: number])[], lit: string, shade: string, foot: string, seed: number): void {
  for (const [i, [x, w, h]] of isles.entries()) {
    const line = island(x, w, h, seed + i)
    p.block(lit, line, 0.25)
    p.inside(line, () => {
      const s = x + w * (0.02 + 0.16 * speck(i + seed))
      p.fill(shade, [...curve([[s - w * 0.05, -h * 1.1], [s + w * 0.08, -h * 0.76], [s - w * 0.03, -h * 0.5], [s + w * 0.12, -h * 0.24], [s + w * 0.04, 4]], false, 5), [x + w, 4], [x + w, -h * 1.1]], 0)
      p.fill(blend(lit, shade, 0.5), bunch(Array.from({ length: 4 }, (_, n) => { const gx = x - w * (0.38 - n * 0.1); const t = roof(line, gx) * (0.86 - speck(n + i) * 0.3); return crack([[gx, t], [gx + 2, t * 0.7], [gx - 2, t * 0.4]], w * 0.03) })), 0)
      p.wash([[0, foot + '00'], [1, foot]], rect(x - w, -h * 0.34, w * 2, h * 0.36, 0), undefined, undefined, 0)
    })
  }
}
/** Some of the two thousand. */
const farthest = (p: Print): void => row(p, Array.from({ length: 17 }, (_, i) => [-900 + i * 112 + speck(i) * 40, 96 + speck(i + 7) * 84, 44 + speck(i + 21) * 78] as const), q('#e3a3b1'), q('#d193ab'), HAZE, 3)
const middle = (p: Print): void => row(p, [[-880, 190, 150], [-770, 130, 96], [-660, 150, 176], [-540, 118, 104], [-452, 96, 66], [-330, 150, 128], [-228, 84, 60], [196, 86, 58], [270, 128, 116], [372, 160, 170], [480, 120, 92], [640, 170, 140], [760, 130, 190], [880, 170, 120]],
  q('#bd8aa8'), q('#a1789f'), q('#dfa7b0'), 31)

/** The one we would have climbed as children, if anybody had let us. */
function big(p: Print): void {
  const back = rugged(island(-96, 190, 214, 5), 3, 2)
  crag(p, back, [[-86, -230], [-70, -160], [-92, -110], [-64, -56], [-78, 6]], { ...ROCK, lit: q('#9c8299'), mid: q('#7d6b91'), shade: q('#62578a') }, 4, 9)
  scrub(p, [[-150, -150, 13], [-128, -190, 15], [-98, -212, 17], [-66, -198, 14], [-40, -160, 12]])
  const front = rugged(curve([[-60, 2], [-66, -18], [-54, -78], [-34, -134], [-8, -176], [26, -190], [58, -172], [84, -124], [104, -84], [132, -66], [160, -40], [170, -12], [164, 2]], true, 5), 8, 2)
  crag(p, front, [[36, -200], [48, -150], [30, -106], [62, -60], [44, 6]], ROCK, 11, 13)
  scrub(p, [[-28, -146, 12], [0, -180, 16], [30, -190, 17], [60, -168, 14], [88, -118, 11], [120, -72, 11], [150, -48, 10], [-50, -70, 9], [70, -96, 9]])
  // The mouth of a cave: there is one in every third of them, and a light in this one.
  p.fill(ROCK.key, curve([[-26, -3], [-24, -26], [-8, -38], [8, -28], [12, -3]], true, 4), 0).fill(q('#f0a860'), curve([[-12, -3], [-11, -14], [-6, -19], [0, -14], [1, -3]], true, 4), 0)
  p.fill(q('#e6cda6'), curve([[-52, 3], [-40, -5], [0, -7], [30, -5], [44, 3]], true, 4), 0)
  p.fill(ROCK.key, [[-190, 3], [-188, -4], ...Array.from({ length: 24 }, (_, i): Pt => [-184 + i * 15.4, -5 - 3 * speck(i)]), [172, 3]], 0)
}

/** Measured on photographs, with the thumb: `x` from the gap between them to the right, `y` up from the water. */
const rooster = (path: Path): Pt[] => path.map(([x, y]): Pt => [x * 0.84, -y * 1.16])
/**
 * Hòn Trống Mái, the cock and the hen. The left one is all chest and puts his head forward; the right one leans to meet him, and her tail runs
 * down to the sea in one long line. They stand on feet so thin that everybody who comes by holds their breath.
 */
function roosters(p: Print): void {
  // The little stones between them, for the tide to play with.
  p.fill(ROCK.shade, rooster(curve([[-74, -3], [-60, 11], [-34, 9], [-10, 13], [18, 10], [34, 5], [40, -3]], true, 4)), 0).fill(ROCK.lit, rooster(curve([[-70, 1], [-58, 9], [-38, 7], [-44, 2]], true, 3)), 0)
  const cock = rugged(rooster(curve([[-190, 0], [-200, 20], [-236, 34], [-268, 54], [-272, 80], [-246, 104], [-230, 146], [-214, 184], [-202, 206], [-187, 216], [-182, 240], [-176, 262], [-156, 272], [-126, 279], [-92, 281], [-58, 278], [-32, 270],
    [-17, 258], [-6, 247], [7, 238], [-3, 231], [-19, 226], [-31, 206], [-36, 180], [-28, 154], [-14, 134], [-11, 110], [-21, 86], [-42, 66], [-68, 52], [-72, 26], [-86, 0]], true, 3)), 2)
  crag(p, cock, rooster([[-66, 300], [-84, 236], [-58, 200], [-98, 156], [-66, 116], [-112, 76], [-92, 40], [-116, -4]]), HERO, 21, 27)
  const hen = rugged(rooster(curve([[88, 0], [76, 20], [58, 42], [42, 66], [31, 96], [26, 126], [29, 152], [39, 176], [40, 198], [31, 212], [16, 219], [28, 229], [33, 246], [43, 260], [60, 268], [77, 262], [91, 242], [104, 214], [120, 188], [148, 166],
    [176, 136], [204, 115], [232, 110], [262, 118], [266, 99], [248, 78], [238, 54], [206, 40], [180, 22], [156, 0]], true, 3)), 5)
  crag(p, hen, rooster([[60, 290], [84, 232], [70, 190], [112, 146], [98, 108], [146, 74], [128, 40], [150, -4]]), HERO, 47, 23)
  // The great slanting cracks, by which everybody here would know them in the dark.
  const cracks: readonly (readonly [Path, number])[] = [[[[-206, 112], [-168, 104], [-128, 84], [-96, 76], [-60, 60], [-28, 52]], 7], [[[-160, 206], [-140, 160], [-104, 128], [-88, 92]], 6], [[[-52, 236], [-62, 196], [-50, 150], [-50, 92]], 6],
    [[[-250, 62], [-200, 52], [-150, 42], [-96, 50]], 5], [[[44, 86], [76, 80], [118, 62], [178, 50], [236, 62]], 6], [[[44, 176], [66, 160], [84, 128], [96, 84]], 5], [[[120, 186], [138, 150], [176, 118], [200, 74]], 5]]
  p.fill(ROCK.key, bunch(cracks.map(([path, w]) => crack(rooster(path), w))), 0)
  // The edge of the light on his head and on hers: between the two beaks there is room for exactly one evening.
  p.fill(HERO.glow, bunch([crack(rooster([[-226, 140], [-206, 192], [-180, 218], [-172, 258], [-146, 270]]), 6), crack(rooster([[33, 228], [37, 246], [52, 264]]), 5), crack(rooster([[46, 66], [35, 98], [31, 130], [36, 158]]), 5), crack(rooster([[-262, 44], [-264, 74], [-240, 100]]), 5)]), 0)
  // Where the sea has licked them thin.
  const wet = (from: number, to: number, high: number): Pt[] => rooster([[from, -4], ...Array.from({ length: 13 }, (_, i): Pt => [from + ((to - from) * i) / 12, high + 5 * Math.sin(i * 1.9) + 4 * speck(i + from)]), [to, -4]])
  for (const [line, from, to] of [[cock, -270, -30], [hen, 40, 220]] as const) p.inside(line, () => {
    p.fill(ROCK.shade, wet(from, to, 30), 0).fill(ROCK.key, wet(from, to, 18), 0)
    p.fill(JADE.light, bunch([crack(rooster([[from, 4], [(from + to) / 2, 5], [to, 4]]), 3)]), 0)
  })
  // His comb, her feathers.
  scrub(p, ([[-160, 266, 13], [-138, 276, 15], [-108, 286, 19], [-78, 292, 23], [-52, 286, 18], [-34, 274, 11], [-196, 204, 9], [-120, 216, 9], [-226, 112, 8], [50, 268, 12], [66, 274, 14], [82, 260, 11], [112, 196, 12], [92, 150, 7], [146, 160, 8], [256, 114, 9], [70, 96, 6]] as const).map(([x, y, r]) => [x * 0.84, -y * 1.16, r] as const))
  // She knew that nobody would look for a parking space here.
  p.at(...rooster([[219, 111]])[0]!, () => hooded(p), 0.08, 0.19)
  for (const [x, w] of [[-138, 190], [92, 130]] as const) p.lens(x, 4, w, 5, JADE.deep, 0.6)
}

// Sails ------------------------------------------------------------------------------------------

/** A sail on ribs of bamboo, like the wing of a bat. From the foot of the mast: how high, how far it reaches forward and aft. */
function wing(p: Print, x: number, y: number, h: number, fore: number, aft: number, seed: number): void {
  const ribs = 7
  const at = (t: number, u: number): Pt => {
    // Fuller in the middle, and the ribs rise toward the back like the fingers of a hand.
    const [a, b] = [-fore * (0.86 + 0.3 * Math.sin(t * 2.6)), aft * (0.62 + 0.44 * Math.sin(t * 2.7 + 0.5)) * (1 - t * 0.22)]
    return [x + a + (b - a) * u, y - h * (0.08 + t * 0.86) - h * 0.17 * u * (0.25 + t)]
  }
  const back = Array.from({ length: ribs }, (_, i): Pt[] => { const [a, b] = [at(i / ribs, 1), at((i + 1) / ribs, 1)]; return [a, [(a[0] + b[0]) / 2 - h * 0.022, (a[1] + b[1]) / 2]] }).flat()
  const cloth: Pt[] = [...Array.from({ length: ribs + 1 }, (_, i) => at(1 - i / ribs, 0)), ...back, at(1, 1)]
  p.fill(WOOD.shade, rect(x - 1.8, y - h * 1.12, 3.6, h * 1.12, 0), 0)
  p.block(SAIL.full, cloth, 0.4)
  p.inside(cloth, () => {
    // Lit from below, by lamps and by supper.
    p.wash([[0, SAIL.shade + 'c0'], [0.5, SAIL.full + '00'], [1, q('#ffb05e') + 'd0']], rect(x - fore * 2, y - h * 1.3, fore * 2 + aft * 2, h * 1.3, 0), undefined, undefined, 0)
    p.fill(SAIL.shade, [...curve([at(1.2, 0.62), at(0.8, 0.5), at(0.55, 0.66), at(0.3, 0.52), at(-0.1, 0.7)], false, 5), at(-0.1, 1.4), at(1.2, 1.4)], 0)
    // Every winter another patch.
    for (let i = 0; i < 3; i++) { const [t, u] = [0.14 + speck(seed + i) * 0.6, 0.1 + speck(seed + i * 5) * 0.6]; p.fill(i % 2 ? q('#d98a5a') : q('#a4503c'), [at(t, u), at(t, u + 0.16), at(t + 0.1, u + 0.17), at(t + 0.11, u)], 0) }
    p.fill(q('#f2a766'), bunch(Array.from({ length: ribs }, (_, i) => bough([at((i + 0.86) / ribs, 0), at((i + 0.86) / ribs, 0.46)], 1.6, 0.8))), 0)
  })
  p.fill(SAIL.rib, bunch(Array.from({ length: ribs + 1 }, (_, i) => bough([at(i / ribs, -0.03), at(i / ribs, 1.02)], 2, 1.4))), 0)
}
const JUNK_LAMPS = [[-116, -72], [-76, -58], [-36, -50], [8, -48], [52, -52], [94, -62]] as const
/** They do not sail any more. This one does, tonight, because it is New Year and because we remember it. */
function junk(p: Print): void {
  wing(p, 92, -30, 132, 20, 30, 3)
  wing(p, 14, -28, 214, 36, 58, 9)
  wing(p, -84, -44, 150, 22, 40, 17)
  const hull = curve([[-152, -66], [-132, -54], [-96, -40], [-30, -27], [50, -26], [106, -36], [146, -54], [128, -22], [100, 3], [-104, 4], [-138, -24]], true, 5)
  p.block(WOOD.full, hull, 0.4)
  p.inside(hull, () => {
    p.fill(WOOD.shade, curve([[-150, -20], [-90, -14], [0, -8], [90, -10], [150, -26], [140, 12], [-150, 12]], true, 5), 0)
    for (const d of [0, 7, 14]) p.fill(d ? WOOD.shade : WOOD.lit, bough(curve([[-150, -60 + d], [-96, -36 + d], [-30, -23 + d], [50, -22 + d], [106, -31 + d], [144, -48 + d]], false, 5), d ? 1.1 : 2.6, d ? 1.1 : 2.6), 0)
  })
  // The deckhouse, its windows, and an eye for finding the way home.
  p.fill(WOOD.lit, [[-128, -56], [-126, -82], [-58, -74], [-56, -38], [-92, -42]], 0).fill(WOOD.shade, [[-138, -80], [-128, -92], [-54, -82], [-48, -72]], 0)
  for (const x of [-116, -96, -76]) p.fill(BULB, rect(x, -70 + (x + 116) * 0.1, 11, 13, 1), 0)
  p.fill(C.white, oval(120, -34, 7, 4.6, -0.3), 0).dot(121, -34, 2.4, ROCK.key)
  // Lanterns from end to end, and people at supper under them.
  p.fill(ROCK.key, bough(curve([[-126, -94], [-76, -66], [-14, -58], [50, -60], [124, -84], [138, -58]], false, 5), 1, 1), 0)
  for (const [i, [x, y]] of JUNK_LAMPS.entries()) p.fill(i % 2 ? '#ffd76a' : '#ff8a54', oval(x, y - 6, 5, 6), 0).fill(q('#a8342c'), rect(x - 2.4, y - 13, 4.8, 2, 0), 0)
  for (const [x, c] of [[-22, '#e9b94a'], [-6, '#d9604a'], [30, '#6fa8b8'], [44, '#f1e6cf'], [70, '#d9604a']] as const) p.fill(q(c), oval(x, -31, 5.4, 6.4), 0).dot(x + 1, -41, 4, C.skin).fill('#2b2430', oval(x + 0.6, -43, 4.2, 2.8), 0)
  // On the bow a branch of peach.
  peach(p, 120, -46, 40, 4)
  p.lens(0, 5, 310, 7, JADE.deep, 0.6)
}
/** Peach blossom, from as far off as that: twigs, and pink in two tones. */
function peach(p: Print, x: number, y: number, h: number, seed: number): void {
  const tips = [[-0.44, -0.72], [-0.16, -1], [0.16, -0.86], [0.42, -0.98], [0.56, -0.5]] as const
  p.fill(q('#5b3a44'), bunch(tips.map(([dx, dy]) => bough(curve([[x, y], [x + dx * h * 0.3, y + dy * h * 0.4], [x + dx * h, y + dy * h]], false, 4), h * 0.05 + 0.8, 0.7))), 0)
  const buds = Array.from({ length: Math.round(16 + h * 0.5) }, (_, i): Pt => { const [dx, dy] = tips[i % 5]!; const t = 0.3 + speck(seed + i) * 0.72; return [x + dx * h * t + (speck(i * 3 + seed) - 0.5) * h * 0.3, y + dy * h * t + (speck(i * 7 + seed) - 0.5) * h * 0.2] })
  p.fill(q('#d95f7c'), bunch(buds.map(([a, b], i) => oval(a, b, h * (0.04 + 0.024 * speck(i))))), 0).fill(q('#f9b8c4'), bunch(buds.filter((_, i) => i % 2).map(([a, b]) => oval(a - h * 0.012, b - h * 0.016, h * 0.03))), 0)
}

// Where people live on it --------------------------------------------------------------------------

const VILLAGE_LAMPS = [[-168, -34], [-112, -30], [-40, -40], [20, -28], [96, -36], [168, -30]] as const
/** Houses on barrels. When the wind turns, the whole street looks the other way. */
function floating(p: Print): void {
  for (const [i, [x, w, wall, top]] of ([[-168, 60, '#7fa9b0', '#8f5360'], [-104, 48, '#e6c48c', '#5f6f8c'], [-38, 66, '#8fb59a', '#a45a50'], [28, 46, '#d99a8c', '#5f6f8c'], [94, 64, '#7fa0bc', '#8f5360'], [164, 52, '#e6c48c', '#4f7f80']] as const).entries()) {
    p.fill(q('#3d4f74'), bunch([-0.4, -0.13, 0.14, 0.41].map((k) => oval(x + w * k, 0, w * 0.12, 4.4))), 0).fill(WOOD.full, rect(x - w * 0.6, -8, w * 1.2, 5, 0), 0)
    p.fill(q(wall), rect(x - w / 2, -34, w, 27, 0), 0).fill(blend(q(wall), ROCK.shade, 0.45), rect(x + w * 0.16, -34, w * 0.34, 27, 0), 0)
    p.fill(BULB, rect(x - w * 0.34, -27, 9, 10, 0.6), 0).fill('#ffd88a', rect(x - w * 0.02, -28, 9, 21, 0.6), 0)
    p.fill(q(top), [[x - w * 0.6, -32], [x - w * 0.42, -48], [x + w * 0.42, -48], [x + w * 0.6, -32]], 0).fill(blend(q(top), ROCK.key, 0.4), [[x + w * 0.16, -32], [x + w * 0.2, -48], [x + w * 0.42, -48], [x + w * 0.6, -32]], 0)
    if (i % 2) peach(p, x + w * 0.5, -8, 25, i)
    else p.line([[x + w * 0.3, -48], [x + w * 0.3, -68]], 1.2, ROCK.key).line([[x + w * 0.3 - 6, -65], [x + w * 0.3 + 7, -67]], 1.1, ROCK.key)
  }
  // A string of lanterns goes from roof to roof, and nobody knows whose bill it is on.
  p.fill(ROCK.key, bough(curve([[-196, -38], [-168, -44], [-140, -40], [-104, -50], [-70, -40], [-38, -50], [-4, -36], [28, -50], [60, -38], [94, -50], [130, -38], [164, -50], [194, -36]], false, 4), 0.9, 0.9), 0)
  for (const [i, [x, y]] of VILLAGE_LAMPS.entries()) for (const dx of [-18, 0, 18]) p.fill((i + dx) % 4 ? '#ff7a4a' : '#ffd05e', oval(x + dx, y - 6 + Math.abs(dx) * 0.14, 3.2, 4), 0)
  for (const [x, c] of [[-132, '#d9604a'], [-72, '#f1e6cf'], [58, '#e9b94a'], [130, '#6fa8b8']] as const) p.fill(q('#3a3350'), rect(x - 2.6, -16, 5.2, 9, 0), 0).fill(q(c), oval(x, -20, 4, 5.4), 0).dot(x, -28, 3.2, C.skin).fill('#2b2430', oval(x, -29.6, 3.4, 2.2), 0)
  p.lens(0, 6, 400, 5, JADE.deep, 0.5)
}

/** One house on its way to its neighbours. The blossom had to go on the roof: there was no more room at the table. */
function houseboat(p: Print): void {
  const hull = curve([[-140, -34], [-112, -18], [-40, -11], [50, -11], [112, -20], [142, -40], [120, 3], [-116, 4]], true, 5)
  p.fill(q('#2f6f7c'), hull)
  p.inside(hull, () => p.fill(q('#1f4a5c'), curve([[-150, -8], [0, 0], [150, -14], [140, 14], [-150, 14]], true, 4), 0).fill(q('#efe0c4'), bough(curve([[-142, -28], [-112, -12], [-40, -5], [50, -5], [112, -13], [140, -32]], false, 5), 2.2, 2.2), 0))
  p.line(hull, 1.6, ROCK.key, true)
  p.shape(q('#d9ab72'), [[-92, -18], [-90, -66], [58, -66], [62, -16]], 1.6, ROCK.key)
  for (const x of [-76, -36, 4]) p.shape(BULB, rect(x, -56, 24, 20, 1), 1.4, ROCK.key).fill(ROCK.key, rect(x + 11.4, -56, 1.4, 20, 0), 0)
  // Somebody has already set the table.
  p.fill(q('#6b4a52'), curve([[-32, -36], [-30, -46], [-24, -49], [-18, -46], [-16, -36]], true, 3), 0).fill(q('#6b4a52'), curve([[8, -36], [9, -44], [14, -47], [19, -44], [20, -36]], true, 3), 0)
  p.shape(q('#c0483c'), rect(36, -58, 7, 34, 0), 1.2, ROCK.key).shape(q('#c0483c'), rect(50, -58, 7, 34, 0), 1.2, ROCK.key)
  for (const x of [39.5, 53.5]) for (let i = 0; i < 4; i++) p.dot(x, -53 + i * 7.6, 1.6, '#ffd76a')
  p.shape(q('#8a4f4c'), curve([[-108, -64], [-96, -80], [66, -80], [80, -64]], true, 3), 1.6, ROCK.key)
  // Up there: a blue tub, a tree, and a boy who has to hold it.
  p.shape(q('#4a7fb0'), [[-52, -96], [-26, -96], [-29, -80], [-49, -80]], 1.5, ROCK.key)
  peach(p, -39, -95, 74, 8)
  p.shape(q('#3f4f7c'), tube([[4, -86, 5], [16, -92, 5], [20, -82, 4]]), 1.4, ROCK.key).shape(q('#f0b13a'), curve([[-3, -82], [-4, -100], [4, -106], [11, -100], [10, -82]], true, 4), 1.4, ROCK.key)
  p.line([[2, -100], [-14, -98], [-28, -102]], 4.4, ROCK.key).line([[2, -100], [-14, -98], [-28, -102]], 2.6, q('#f0b13a'))
  p.shape(C.skin, oval(4, -113, 6.6, 7), 1.3, ROCK.key).fill('#2b2430', curve([[-3, -112], [-3, -120], [5, -123], [11, -117], [10, -113], [4, -117]], true, 3), 0)
  for (const [i, x] of [-84, -58, 18, 44, 70].entries()) p.fill(i % 2 ? '#ffd05e' : '#ff7a4a', oval(x, -57 + (i === 4 ? -2 : 0), 5, 6), 0)
  p.line([[104, -22], [104, -88]], 2, ROCK.key).fill('#ffe9a8', oval(104, -90, 4, 5), 0)
  p.lens(0, 6, 290, 6, JADE.deep, 0.6)
}

// The town ---------------------------------------------------------------------------------------

/** Two pillars, one row of strings each, and everybody drives along them with a finger. */
function harp(p: Print): void {
  p.fill(q('#8f7a9f'), [[-330, -40], [330, -40], [330, -34.6], [-330, -34.6]], 0)
  p.fill(q('#8f7a9f'), bunch([-290, -230, 230, 290].map((x) => rect(x - 3, -36, 6, 38, 0))), 0)
  const strings: Pt[][] = []
  for (const x of [-118, 118]) {
    p.fill(q('#9d87a8'), [[x - 7, 2], [x - 3.4, -168], [x + 3.4, -168], [x + 7, 2]], 0).fill(q('#75648f'), [[x + 1, 2], [x + 0.6, -168], [x + 3.4, -168], [x + 7, 2]], 0)
    for (let i = 1; i < 12; i++) for (const s of [-1, 1]) strings.push(bough([[x, -66 - i * 8.4], [x + s * i * 9.6, -40]], 0.7, 0.7))
  }
  p.fill(q('#f4d9c6'), bunch(strings), 0)
  p.fill(BULB, bunch(Array.from({ length: 34 }, (_, i) => oval(-322 + i * 19.6, -43, 1.6))), 0).fill('#ff6a5a', bunch([-118, 118].map((x) => oval(x, -171, 2.4))), 0)
}
/** The other shore: roofs, stairs, trees, and every window that has somebody in it again. */
function shore(p: Print): void {
  const hillside = curve([[-250, 2], [-226, -16], [-160, -26], [-96, -58], [-52, -86], [0, -98], [48, -88], [92, -60], [160, -34], [232, -18], [250, 2]], false, 5)
  p.block(q('#6d5a86'), hillside, 0.3)
  p.inside([...hillside, [250, 6], [-250, 6]], () => {
    p.fill(q('#54486f'), [...curve([[12, -110], [30, -70], [8, -40], [40, 6]], false, 4), [260, 6], [260, -110]], 0)
    scrub(p, Array.from({ length: 22 }, (_, i) => { const x = -210 + i * 20; return [x, roof([...hillside], x) * (0.92 - speck(i) * 0.5), 9 + speck(i + 4) * 5] as const }), { lit: q('#8a8a92'), leaf: q('#5f6a86'), dark: q('#454a70') })
  })
  const houses = Array.from({ length: 34 }, (_, i): readonly [number, number, number, number] => { const x = -236 + i * 14.2 + speck(i) * 6; return [x, Math.min(0, roof([...hillside], x) * 0.5 * speck(i + 50)), 9 + speck(i + 2) * 8, 13 + speck(i + 9) * 25] }).sort((a, b) => a[1] - b[1])
  for (const [i, [x, y, w, h]] of houses.entries()) p.fill([q('#b98a9c'), q('#a37f9c'), q('#c99a98'), q('#8d7396')][i % 4]!, rect(x - w / 2, y - h, w, h + 2, 0), 0).fill(q('#5f4f7c'), rect(x + w * 0.16, y - h, w * 0.34, h + 2, 0), 0)
  p.fill('#ffe39a', bunch(houses.flatMap(([x, y, w, h], i) => Array.from({ length: 5 }, (_, k): Pt[] => rect(x - w * 0.36 + (k % 2) * w * 0.4, y - h + 4 + Math.floor(k / 2) * 7, 2.4, 3, 0)).filter((_, k) => speck(i * 5 + k) > 0.4))), 0)
  p.lens(0, 3, 500, 4, JADE.deep, 0.5)
}
/** From up there one sees all of them at once, and for a moment nobody says anything. It turns slowly, in lights; cabins come over the water on a wire. */
const wheel = ({ g, time }: Live): void => {
  const [x, y, r] = [0, -168, 74]
  g.strokeStyle = q('#4f4470')
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(x - 32, -84)
  g.lineTo(x, y)
  g.lineTo(x + 32, -84)
  // The wire, from a pillar in the water.
  g.moveTo(-262, 0)
  g.lineTo(-258, -150)
  g.stroke()
  g.lineWidth = 1.1
  g.beginPath()
  g.moveTo(-640, -70)
  g.quadraticCurveTo(-430, -104, -258, -148)
  g.quadraticCurveTo(-130, -112, -30, -92)
  g.stroke()
  g.strokeStyle = q('#8a6f98')
  g.lineWidth = 1
  g.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = time * 0.09 + (i * Math.PI) / 8
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  g.moveTo(x + r, y)
  g.arc(x, y, r, 0, 7)
  g.moveTo(x + r * 0.9, y)
  g.arc(x, y, r * 0.9, 0, 7)
  g.stroke()
  for (const [part, colour] of [[0, '#ff8fa6'], [1, '#ffd76a'], [2, '#8fe0d0']] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = part; i < 48; i += 3) {
      const a = time * 0.09 + (i * Math.PI) / 24
      for (const k of [1, 0.62]) {
        g.moveTo(x + Math.cos(a) * r * k + 2, y + Math.sin(a) * r * k)
        g.arc(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, k === 1 ? 2.1 : 1.3, 0, 7)
      }
    }
    g.fill()
  }
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.012 + i / 4) % 1
    const cx = -640 + t * 610
    const cy = cx < -258 ? -70 - 78 * ((cx + 640) / 382) ** 1.12 : -148 + 56 * ((cx + 258) / 228) ** 0.72
    g.fillStyle = i % 2 ? '#d9604a' : '#5f8fb0'
    g.fillRect(cx - 7, cy + 5, 14, 12)
    g.fillStyle = BULB
    g.fillRect(cx - 5, cy + 7, 10, 5)
  }
}

// On the promenade -------------------------------------------------------------------------------

/** Cast iron, and for New Year a branch of peach made of lamps. It rains too often here for paper. */
const LAMPPOST: Cut = {
  w: 150, h: 316, lamps: [lamp(-36, -270, 92, 0.85, '#ffc46a'), lamp(36, -270, 92, 0.85, '#ffc46a'), lamp(0, -196, 60, 0.6, '#ff9aa8')],
  draw(p) {
    p.shape('#3f5560', [[-5, 0], [-3, -290], [3, -290], [5, 0]], 2).shape('#33454f', curve([[-14, 0], [-12, -14], [-6, -30], [6, -30], [12, -14], [14, 0]], true, 4), 2)
    for (const s of [-1, 1]) {
      const wrought = curve([[0, -262], [s * 14, -286], [s * 32, -292], [s * 36, -282]], false, 5)
      p.line(wrought, 5.6).line(wrought, 2.8, '#3f5560')
      p.shape(BULB, curve([[s * 36 - 9, -278], [s * 36 + 9, -278], [s * 36 + 6, -258], [s * 36 - 6, -258]], true, 4), 1.9).shape('#33454f', [[s * 36 - 12, -278], [s * 36, -290], [s * 36 + 12, -278]], 1.8)
    }
    p.dot(0, -296, 6).dot(0, -296, 4, C.yellow)
    const twig = curve([[-4, -160], [10, -184], [-6, -206], [14, -232]], false, 5)
    p.line(twig, 4.6).line(twig, 2.2, '#8a5a50')
    for (const [i, [x, y]] of ([[12, -184], [-10, -198], [10, -212], [-4, -222], [16, -234], [-14, -178]] as const).entries()) p.blossom(x, y, i % 2 ? 8 : 9.4, i % 2 ? '#ff9fb2' : '#f27f98', i)
  },
}

/** Blossom in the hand: line and all, for those who stand near us. */
function branch(p: Print, path: Path, spread: number, seed: number, k = 1, bare = 0.3): void {
  const main = curve(path, false, 6)
  const twigs: Path[] = [main]
  for (let i = 0; i < 7; i++) {
    const [x, y] = main[Math.floor(main.length * (bare + (i * (0.92 - bare)) / 6))]!
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.5 + speck(seed + i) * 0.7)
    const l = spread * (0.6 + 0.6 * speck(seed + i * 3))
    twigs.push(curve([[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.42], [x + Math.cos(a) * l, y + Math.sin(a) * l]], false, 4))
  }
  p.lines(twigs, 4 * k).lines(twigs, 1.7 * k, '#7c5648')
  for (const [i, t] of twigs.entries()) for (let n = i ? 2 : Math.ceil(t.length * bare); n < t.length; n += 2) {
    const [x, y] = t[n]!
    const [dx, dy] = [(speck(seed + i * 9 + n) - 0.5) * 10 * k, (speck(seed + i * 7 + n) - 0.5) * 8 * k]
    if ((i + n) % 5 === 0) p.shape('#d94f70', oval(x + dx, y + dy, 2.8 * k, 3.6 * k), 1.2)
    else p.blossom(x + dx, y + dy, (5 + 2 * speck(i + n)) * k, (i + n) % 3 ? '#f7a2b2' : '#ee7f98', i + n)
  }
}

/** They have not quarrelled about the price. They have quarrelled about who carries it, and both have won. */
function carriers(p: Print, step: boolean): void {
  p.at(-52, step ? -2 : 0, () => {
    person(p, { top: '#3f6f7c', legs: '#4a4458', shoes: '#e9dfc4', step: step ? 15 : 7, near: [[14, -98], [34, -106]], far: [[20, -100], [36, -98]] })
    p.at(1, -121, () => side(p, { mouth: 'smile' }), 0.04)
  })
  p.at(58, step ? 0 : -2, () => {
    person(p, { top: '#d96a5a', legs: '#3a3f5c', shoes: '#c9583a', step: step ? 7 : 15, far: [[-10, -100], [-24, -108]], near: [[14, -98], [16, -80]] })
    p.at(1, -121, () => { side(p, { bun: true, mouth: 'wow', eyes: 'up' }); p.shape('#e9b94a', curve([[-14, -6], [-10, 2], [8, 4], [12, -4], [6, -8], [-6, -8]], true, 4), 1.8) }, -0.05)
  })
  p.at(0, step ? -2 : 0, () => {
    branch(p, [[-52, -92], [-18, -106], [22, -112], [62, -132], [112, -146]], 50, 5, 1.12, 0.56)
    p.shape('#f0e2c2', curve([[-62, -84], [-30, -94], [-26, -106], [-60, -98]], true, 4), 2).line([[-52, -84], [-50, -100]], 2, C.red).line([[-38, -88], [-36, -102]], 2, C.red)
    hand(p, -20, -106)
    hand(p, 34, -112)
  })
}

const board = (p: Print, x: number, y: number, w: number, h: number, words: readonly (readonly [string, number, string, number])[], ground: string): void => {
  dress(p, ground, rect(x - w / 2, y, w, h, 2), 3, 2.3)
  for (const [text, size, colour, dy] of words) p.text(text, x, y + dy, size, colour)
}
/** Squid does not go through a machine here. It goes through a cousin with strong arms, from the twentieth of the month, day and night. */
const POUND_LAMPS = [lamp(40, -142, 130, 1, '#ffbf66'), lamp(108, -52, 60, 0.9, '#ff9446', true)]
function stall(p: Print): void {
  for (const x of [-158, 156]) pole(p, [x, 0], [x + (x < 0 ? 2 : -2), -214], 5)
  const roofline: Pt[] = [[-178, -204], [-160, -228], [160, -232], [180, -206], ...Array.from({ length: 19 }, (_, i): Pt[] => { const x = 180 - i * 19.8; return [[x - 5, -197], [x - 14, -197]] }).flat()]
  p.shape('#3f8a86', roofline, 2.4).inside(roofline, () => {
    for (let i = 0; i < 9; i++) p.fill('#e9dcc0', [[-150 + i * 38, -236], [-131 + i * 38, -236], [-140 + i * 40, -190], [-160 + i * 40, -190]], 0)
  })
  p.line(roofline, 2.4, C.black, true)
  board(p, -34, -194, 214, 34, [['CHẢ MỰC GIÃ TAY', 23, C.brick, 18]], '#fbf0d2')
  p.line([[40, -148], [40, -160]], 1.6).shape(BULB, oval(40, -142, 5.4, 6.6), 1.7)
  // Tomorrow's squid, on a string: like washing, with eyes.
  const string = curve([[92, -186], [124, -176], [154, -186]], false, 5)
  p.line(string, 1.6)
  for (const [i, x] of [100, 116, 132, 147].entries()) p.at(x, -180 + Math.abs(x - 124) * -0.12 + 3, () => {
    p.shape('#f2cdb4', curve([[0, 0], [-7, 9], [-6, 26], [6, 26], [7, 9]], true, 4), 1.6).shape('#e4a994', curve([[-6, 26], [-5, 34], [5, 34], [6, 26]], true, 3), 1.4)
    p.lines([-4, -1.4, 1.4, 4].map((dx): Path => [[dx, 34], [dx * 1.5 + (i % 2 ? 1 : -1), 44]]), 1.6, '#a86a5c').dot(-2.6, 29.6, 1.1).dot(2.6, 29.6, 1.1)
  }, (i % 2 ? 1 : -1) * 0.06)
  // A pan, and gold in it.
  p.shape('#b5603c', curve([[84, 0], [79, -22], [83, -32], [133, -32], [137, -22], [132, 0]], true, 4), 2.1).fill('#ffb04a', curve([[98, -5], [100, -17], [108, -21], [116, -17], [118, -5]], true, 4), 0)
  p.shape('#38323a', curve([[72, -44], [144, -44], [134, -32], [82, -32]], true, 4), 2.1)
  for (const x of [88, 108, 128]) p.shape('#eba23c', oval(x, -46, 10, 3.8), 1.6).fill('#ffd27a', oval(x - 2, -47.4, 5, 1.4), 0)
  // In front of it all the table with what is ready.
  p.shape('#8a5a3c', rect(-150, -58, 62, 7, 1), 2)
  for (const x of [-144, -98]) p.shape(C.brown, rect(x, -51, 6, 51, 1), 1.8)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - i; k++) p.shape(k % 2 ? '#eba23c' : '#f2b754', oval(-138 + k * 13 + i * 6.5, -62 - i * 6.4, 8, 3.8), 1.5)
}
/** One pestle up, the other one down. He does not count. He sings, and she counts. */
function pounder(p: Print, up: boolean): void {
  p.at(-34, 0, () => {
    person(p, { top: '#e9dcc0', legs: '#3f4a66', shoes: '#4a8fa0', step: 13, belly: 3, short: true, far: up ? [[24, -92], [40, -76]] : [[26, -106], [46, -112]] })
    p.at(1, -121, () => { side(p, { mouth: up ? 'wow' : 'smile', eyes: 'shut' }); p.shape(C.red, curve([[-16, -30], [-14, -38], [15, -36], [16, -31]], true, 3), 1.7).shape(C.red, [[-15, -33], [-27, -28], [-24, -37]], 1.5) }, 0.16)
  })
  // The mortar is older than the house.
  p.shape('#8d8a94', curve([[-22, -44], [-26, -24], [-15, -6], [-20, 0], [38, 0], [33, -6], [44, -24], [40, -44]], true, 4), 2.4).fill('#6a6676', curve([[18, -42], [24, -22], [14, -4], [32, -4], [42, -24], [38, -42]], true, 4), 0).shape('#5a5566', oval(9, -44, 31, 6), 2)
  p.fill('#f6e8dc', oval(9, -45, 24, 4.4), 0)
  const pestle = (x: number, y: number, a: number): void => void p.at(x, y, () => { p.shape('#b98a5a', curve([[-4.4, 0], [-3.6, -24], [-3, -56], [3, -56], [3.6, -24], [4.4, 0], [6, 20], [0, 24], [-6, 20]], true, 4), 2) }, a)
  pestle(up ? 16 : 20, up ? -60 : -94, up ? 0.12 : 0.2)
  pestle(up ? 2 : 0, up ? -94 : -60, up ? -0.02 : -0.08)
  arm(p, '#e9dcc0', [-35, -113], up ? [[-14, -106], [2, -118]] : [[-14, -92], [0, -92]], true)
  hand(p, up ? 18 : 25, up ? -94 : -116)
}
/** She turns them over with chopsticks as long as her arm. And she turns her head. */
function fryer(p: Print, sees: boolean): void {
  stool(p, 0, 0, '#c9583a')
  p.shape('#3a3448', tube([[0, -34, 10], [18, -39, 9.4], [28, -34, 8], [27, -18, 6.8], [25, -7, 5.8]]), 2.2)
  shoe(p, 25, 0, '#4a8fa0')
  dress(p, '#9a5f8c', curve([[-9, -88], [3, -91], [11, -82], [12, -62], [10, -36], [-14, -32], [-15, -58], [-14, -78]], true), 4, 2.4)
  p.shape('#f3e6cc', curve([[2, -74], [12, -74], [14, -38], [-2, -36]], true, 3), 1.8)
  p.at(1, -88, () => (sees ? facing(p, { hair: '#cfc6bc', bun: true, mouth: 'wow', look: 2 }) : side(p, { hair: '#cfc6bc', bun: true, mouth: 'smile', eyes: 'shut' })), sees ? 0.06 : 0.14)
  p.lines([[[30, -58], [62, -47]], [[30, -60], [63, -51]]], 1.8, C.brown)
  arm(p, '#9a5f8c', [-1, -80], [[16, -64], [32, -60]])
}

/** Six hundred metres below the ground there is no evening. He has asked for the kumquat with the most fruit on it. */
const HELMET = [lamp(-14, -151, 34, 0.9, '#fff2c4'), lamp(30, -140, 78, 0.5, '#fff2c4')]
const miner = (look: 0 | 1 | 2): Cut['draw'] => (p) => {
  const [suit, dim, band] = ['#4a6f94', '#38567a', '#f0e6b8']
  const step = look === 1 ? 14 : 7
  p.at(-34, look === 1 ? -2 : 0, () => {
    person(p, {
      top: suit, legs: dim, shoes: '#2f2c34', step, far: [[22, -96], [44, -86]],
      holds: () => {
        for (const y of [-104, -84]) p.line([[-13, y], [13, y]], 5).line([[-13, y], [13, y]], 2.8, band)
      },
    })
    for (const s of [-1, 1]) p.line([[s * step * 0.7 - 7, -26], [s * step * 0.7 + 7, -26]], 5).line([[s * step * 0.7 - 6, -26], [s * step * 0.7 + 6, -26]], 2.6, band)
    // The coal does not come off before the third washing. He will be clean for New Year.
    p.at(1, -121, () => {
      if (look === 2) facing(p, { mouth: 'smile', look: 2, skin: '#dba67c' })
      else side(p, { mouth: 'smile', skin: '#dba67c' })
      p.fill('#4a4248', oval(look === 2 ? -7 : 5, -13, 4.6, 2.4, -0.4), 0).fill('#4a4248', oval(look === 2 ? 5 : 1, -31, 4, 1.8, 0.3), 0).fill('#4a4248', oval(look === 2 ? 9 : 13, -18, 2.2, 1.6), 0)
      p.shape('#e8b93c', curve([[-18, -29], [-16, -42], [-2, -50], [13, -43], [17, -31], [26, -28], [0, -29]], true, 4), 2.2).fill('#c48f24', curve([[2, -46], [10, -40], [14, -31], [4, -31]], true, 3), 0)
      p.shape(C.dark, rect(look === 2 ? -6 : 7, -43, 12, 9, 2), 1.7).dot(look === 2 ? 0 : 16, -38.6, 4.8).dot(look === 2 ? 0 : 16.4, -38.6, 3.3, '#fffbe0')
      p.line(curve([[-12, -36], [-22, -26], [-18, -6], [-14, 8]]), 2.2)
    }, look === 1 ? 0.06 : 0)
  })
  // The tree, held like a child.
  p.at(22, look === 1 ? -2 : 0, () => {
    p.shape('#b85a40', [[-19, -94], [21, -94], [16, -62], [-14, -62]], 2.2).shape('#cf6e50', rect(-22, -99, 46, 8, 1.6), 2)
    p.line([[0, -96], [1, -124]], 5).line([[0, -96], [1, -124]], 2.4, C.brown)
    const crown = curve([[-30, -112], [-34, -140], [-22, -174], [0, -194], [20, -176], [34, -142], [30, -112], [2, -104]], true, 5)
    p.shape('#3a7050', crown, 2.3).inside(crown, () => {
      p.fill('#5c9a5a', oval(-10, -146, 22, 38), 0)
      p.fill('#7fb868', bunch(Array.from({ length: 26 }, (_, i): Pt[] => { const [x, y] = [-28 + speck(i) * 52, -182 + speck(i + 30) * 72]; return [[x - 4, y], [x, y - 2.4], [x + 5, y], [x, y + 2]] })), 0)
    })
    for (let i = 0; i < 21; i++) {
      const [a, d] = [i * 2.4, Math.sqrt((i + 0.6) / 21)]
      const [x, y] = [Math.cos(a) * d * 26, -146 + Math.sin(a) * d * 38]
      p.dot(x, y, 5.4).dot(x, y, 4, '#f39a2c').dot(x - 1.2, y - 1.3, 1.5, '#ffd27a')
    }
    // A wish, tied on by his foreman.
    p.shape(C.red, rect(8, -128, 11, 17, 1), 1.5).dot(13.5, -120, 2.4, C.yellow)
  })
  p.at(-34, look === 1 ? -2 : 0, () => {
    arm(p, suit, [-1, -113], [[16, -80], [48, -72]])
    p.line([[18, -88], [28, -70]], 4).line([[18, -88], [28, -70]], 2.2, band)
  })
}
/** She has walked to the gate to fetch him, all by herself, almost. The helmet is his old one. */
function daughter(p: Print, step: boolean): void {
  p.at(0, step ? -2 : 0, () => {
    person(p, { top: '#e8788a', legs: '#5a4f80', shoes: '#f0c23c', step: step ? 14 : 5, far: [[18, -112], [30, -124]], near: [[-4, -92], [6, -76]] })
    p.at(1, -121, () => {
      side(p, { mouth: 'wow', eyes: 'up' })
      for (const y of [-8]) p.shape(C.black, curve([[-12, -18], [-22, y], [-17, y + 7], [-10, y - 2]], true, 4), 1.7).dot(-19, y + 3, 2.8, C.yellow)
      p.shape('#eb7a3c', curve([[-20, -26], [-19, -42], [-2, -52], [16, -44], [20, -28], [30, -24], [0, -26]], true, 4), 2.3).fill('#b8562a', curve([[4, -48], [12, -42], [16, -28], [6, -28]], true, 3), 0)
      p.shape(C.dark, rect(9, -43, 12, 9, 2), 1.8).dot(19, -38.6, 4.8).dot(19.4, -38.6, 3.3, '#fffbe0')
    }, -0.12, 1.24)
    // His lunch box, empty, and so it rattles.
    p.line(curve([[0, -72], [7, -82], [14, -72]], false, 4), 2)
    for (const y of [-58, -46, -34]) p.shape('#b9c4c8', rect(-3, y - 12, 20, 12, 2), 1.8)
    hand(p, 7, -78)
  }, 0, 0.62)
}
/** It goes on the twenty-third, the twenty-fifth and tonight. The company pays, and the driver has a daughter as well. */
function notice(p: Print): void {
  p.shape('#8f97a6', rect(-3, -212, 6, 212, 1), 1.9)
  board(p, 0, -214, 128, 66, [['XE ĐƯA THỢ MỎ', 16.4, '#fff6dc', 23], ['VỀ QUÊ ĂN TẾT', 16.4, '#ffd76a', 45]], '#2f6f86')
  for (const [x, c, w] of [[-34, '#7a4a56', 42], [18, '#4f7f6a', 50]] as const) {
    p.shape(c, curve([[x - w / 2, 0], [x - w / 2 - 3, -20], [x - w / 2 + 5, -32], [x + w / 2 - 5, -32], [x + w / 2 + 3, -20], [x + w / 2, 0]], true, 4), 2.2).line(curve([[x - 9, -31], [x, -44], [x + 9, -31]], false, 4), 2.6).line([[x - w / 2 + 4, -18], [x + w / 2 - 4, -18]], 1.6)
  }
  p.shape('#e8b93c', curve([[-50, -32], [-48, -42], [-35, -48], [-22, -42], [-20, -32]], true, 4), 2).shape('#e8788a', rect(23, -47, 21, 16, 1), 1.8).line([[33.5, -47], [33.5, -31]], 2.4, '#ffd76a').line(curve([[33, -47], [26, -55], [33, -48], [41, -55], [34, -47]], false, 3), 2, '#ffd76a')
}

/** From afar a beetle on two legs. It is the boat, and she takes it home, because tonight nobody goes out. */
function beetle(p: Print, peeks: boolean): void {
  p.shape('#3f4a66', tube([[-8, -60, 10], [-10, -36, 8], [-13, -8, 6]]), 2.2).shape('#4f5c7c', tube([[8, -60, 10], [11, -36, 8], [13, -8, 6]]), 2.2)
  shoe(p, -13, 0, '#c9583a')
  shoe(p, 13, 0, '#c9583a')
  if (peeks) {
    dress(p, '#d9774a', curve([[-14, -56], [-15, -92], [0, -98], [15, -92], [14, -56]], true, 4), 4, 2.3)
    p.at(2, -96, () => { facing(p, { mouth: 'wow', look: 2 }); p.shape('#5f8fa0', curve([[-15, -26], [-16, -38], [0, -47], [16, -38], [15, -26], [0, -34]], true, 4), 1.9) })
  }
  p.at(0, peeks ? -112 : -62, () => {
    const bowl = curve([[-84, 0], [-82, -30], [-62, -66], [-30, -88], [0, -94], [30, -88], [62, -66], [82, -30], [84, 0], [0, 8]], true, 6)
    p.shape('#8a5a44', bowl, 2.6)
    p.inside(bowl, () => {
      p.fill('#5f3a38', curve([[26, -100], [44, -60], [34, -20], [50, 12], [100, 12], [100, -100]], true, 5), 0)
      // Woven, and black with resin.
      const weave: Pt[][] = []
      for (let i = -9; i < 10; i++) weave.push(crack([[i * 13 - 34, 8], [i * 12, -42], [i * 11 + 34, -100]], 2), crack([[i * 13 + 34, 8], [i * 12, -42], [i * 11 - 34, -100]], 2))
      p.fill('#4a2c30', bunch(weave), 0)
      p.fill('#b98058', bunch(Array.from({ length: 7 }, (_, i) => oval(-58 + i * 9, -34 - i * 6, 3, 1.8, -0.6))), 0)
    })
    p.line(curve([[-86, 0], [0, 9], [86, 0]], false, 6), 9).line(curve([[-86, 0], [0, 9], [86, 0]], false, 6), 5, '#c99a5e')
    p.at(0, 0, () => { for (const x of [-62, -36, 36, 62]) p.line([[x, 1 + 5 * (1 - (x / 86) ** 2)], [x + 2, 8 + 5 * (1 - (x / 86) ** 2)]], 2.2, '#5f3a38') })
    for (const x of peeks ? [-34, 34] : [-46, 46]) hand(p, x, 6)
  }, peeks ? -0.2 : 0.04)
  if (peeks) p.lines([[[-13, -84], [-34, -104]], [[13, -84], [32, -112]]], 9).lines([[[-13, -84], [-34, -104]], [[13, -84], [32, -112]]], 5.4, '#d9774a')
}

/** Fifty years ago they had no camera. So they do it again, beak to beak, exactly like the two behind them. */
function couple(p: Print, flash: boolean): void {
  p.at(46, 0, () => {
    // He has the branch behind his back, and thinks that she has not seen it.
    p.at(-34, 0, () => {
      branch(p, [[-14, -78], [-30, -100], [-28, -130], [-44, -158]], 26, 12, 0.86)
      person(p, { top: '#6b5a4c', legs: '#3f3a48', step: 5, near: [[-20, -96], [-12, -78]] })
      p.at(2, -121, () => { side(p, { hair: '#e6dfd4', bald: true, eyes: 'shut', mouth: 'smile' }); p.shape('#4a5a64', curve([[-15, -28], [-17, -38], [-2, -46], [13, -42], [15, -33], [0, -32]], true, 4), 2) }, 0.2)
    })
    p.at(20, 0, () => {
      const dressed = curve([[-10, -121], [3, -124], [11, -116], [14, -96], [14, -72], [24, -34], [27, -12], [-19, -12], [-15, -44], [-13, -90], [-14, -110]], true, 5)
      p.shape('#efe6d2', tube([[4, -40, 9], [6, -8, 8]]), 2)
      shoe(p, 4, 0, '#c9a24a')
      dress(p, '#8f3f5c', dressed, 5, 2.4)
      for (const [x, y] of [[4, -30], [12, -52], [0, -64], [2, -96]] as const) p.blossom(x, y, 4, '#e9b94a', x)
      arm(p, '#8f3f5c', [-1, -113], [[16, -94], [30, -98]])
      p.at(2, -121, () => { side(p, { hair: '#efe9dd', bun: true, eyes: 'shut', mouth: 'smile' }); p.shape('#d9b45a', curve([[-15, -30], [-8, -43], [6, -45], [15, -36], [8, -36], [-2, -32]], true, 4), 1.8) }, 0.16)
    }, 0, -1, 1)
    p.shape(C.red, curve([[-9, -186], [-3, -192], [0, -186], [3, -192], [9, -186], [0, -174]], true, 4), 1.7)
  })
  // The grandson, who has said 'closer' four times.
  p.at(-82, 0, () => {
    p.shape('#33405f', tube([[-10, -44, 10], [12, -46, 9.4], [15, -24, 7.6], [13, -7, 6]]), 2.1)
    shoe(p, 13, 0, '#e9dfc4')
    p.shape('#465680', tube([[-12, -42, 11], [4, -22, 8.6], [-18, -9, 6.6], [-28, -7, 5.4]]), 2.2)
    dress(p, '#e0a03c', curve([[-20, -40], [-22, -66], [-12, -92], [2, -94], [11, -84], [10, -60], [4, -38]], true), 4, 2.4)
    p.at(0, -91, () => side(p, { eyes: 'one', mouth: flash ? 'wow' : 'smile' }), 0)
    arm(p, '#e0a03c', [-4, -84], [[14, -84], [30, -98]])
    p.shape(C.dark, rect(30, -116, 8, 20, 2), 1.8).fill(flash ? '#fffdf0' : '#9fd0d8', rect(38, -112, 2.4, 12, 0), 0)
    if (flash) p.fill('#fffdf0', [[42, -106], [56, -114], [50, -106], [60, -104], [50, -101], [55, -92]], 0)
  })
}

// Below the road ---------------------------------------------------------------------------------

const shade = (p: Print, w: number, y = 5): void => void p.lens(0, y, w, 7, JADE.night, 0.7)
/** She has rowed since before she could read. He has been asleep since the third island. */
const ROW_LAMPS = [lamp(82, -44, 74, 1, '#ffb65a', true)]
function rower(p: Print, pull: boolean): void {
  shade(p, 250)
  const oar = (x: number, k: number): void => { p.line([[x, -46], [x + (pull ? 34 : -30) * k, 9]], 4.4).line([[x, -46], [x + (pull ? 34 : -30) * k, 9]], 2.2, '#c99a5e') }
  oar(-24, 0.9)
  const hull = curve([[-122, -26], [-84, -14], [0, -8], [80, -13], [120, -30], [96, 2], [40, 7], [-50, 7], [-98, 1]], true)
  p.shape('#4f3a44', hull, 2.4).inside(hull, () => p.fill('#6b4c4e', curve([[-120, -24], [-84, -11], [0, -4], [80, -9], [116, -27], [80, -4], [0, 1], [-86, -4]], true, 4), 0))
  // The sleeper: a quilt with ducks on it, a bear, one foot.
  p.shape('#e9dcc0', curve([[56, -14], [58, -24], [74, -25], [78, -15]], true, 4), 1.8)
  p.shape(C.skin, oval(62, -26, 8.4, 7.6), 1.8).shape(C.black, curve([[55, -29], [58, -36], [68, -36], [71, -28], [64, -31]], true, 4), 1.4).line(curve([[60, -25], [62, -23.6], [64.4, -25]], false, 3), 1.3).fill(C.pink, oval(58.6, -22.8, 2, 1.4), 0)
  p.shape('#e2788a', curve([[-6, -11], [0, -25], [26, -32], [50, -28], [57, -16], [50, -11]], true), 2.2)
  for (const [x, y] of [[8, -19], [22, -25], [36, -20], [46, -24], [24, -16]] as const) p.fill('#f9e3b0', oval(x, y, 3, 2), 0).dot(x + 2.6, y - 1.6, 1.4, '#f9e3b0')
  p.shape(C.skin, curve([[-6, -12], [-14, -15], [-13, -20], [-4, -19]], true, 3), 1.5)
  // The lantern, on a stick over his head, so that everybody sees there is a child on board.
  p.line(curve([[92, -20], [93, -56], [84, -62], [82, -56]], false, 4), 2.6, C.brown).shape('#ffd06a', curve([[75, -52], [89, -52], [90, -38], [74, -38]], true, 4), 1.8).fill('#fff6cf', oval(82, -45, 3.4, 4.6), 0)
  p.at(-62, -10, () => {
    p.shape('#33304a', tube([[-4, -14, 10], [20, -18, 9], [36, -8, 6.6]]), 2.1)
    p.at(0, -14, () => {
      dress(p, '#4f8a8c', curve([[-12, 6], [-14, -26], [-6, -48], [6, -50], [13, -40], [12, 4]], true), 4, 2.3)
      p.at(1, -48, () => { side(p, { mouth: 'smile', eyes: pull ? 'open' : 'shut' }); p.shape('#d98a94', curve([[-15, -14], [-13, 2], [12, 3], [15, -9], [2, -6], [-7, -18], [-12, -28]], true, 4), 1.8); leafHat(p, undefined) }, 0, 0.94)
      arm(p, '#4f8a8c', [0, -40], pull ? [[14, -26], [26, -26]] : [[18, -34], [36, -26]])
    }, pull ? -0.12 : 0.14)
  })
  p.line([[-24, -10], [-23, -22]], 5)
  oar(-20, 1)
  p.lens(20, 7, 90, 2, '#ffcf8a', 0.7)
}

/** Squid come to the light. So do children, moths, and the neighbour. */
const SQUID_LAMPS = [lamp(24, -92, 120, 1, '#e9ffe0'), lamp(74, -84, 100, 0.8, '#e9ffe0')]
function squidder(p: Print, caught: boolean): void {
  shade(p, 300)
  const hull = curve([[-140, -34], [-100, -18], [0, -10], [90, -16], [142, -42], [118, 0], [50, 7], [-70, 7], [-118, 0]], true)
  p.shape('#2f7f8c', hull, 2.5).inside(hull, () => p.fill('#1f5668', curve([[-140, -10], [0, 0], [150, -16], [140, 16], [-140, 16]], true, 4), 0))
  p.line(curve([[-138, -29], [-100, -13], [0, -5], [90, -11], [138, -36]], false, 6), 2.8, '#f3e2bd')
  // Bulbs on a rail.
  p.line([[-20, -14], [-14, -104], [92, -92]], 5).line([[-20, -14], [-14, -104], [92, -92]], 2.4, '#8a929c')
  for (const x of [8, 34, 60, 84]) p.line([[x, -102 + (x + 14) * 0.113], [x, -94 + (x + 14) * 0.113]], 2).shape('#fbfff0', oval(x, -88 + (x + 14) * 0.113, 6, 7.4), 1.8)
  p.shape('#c99a5e', curve([[-40, -11], [-44, -30], [-10, -30], [-13, -11]], true, 4), 2)
  for (const [x, a] of [[-36, -0.4], [-26, 0.1], [-18, 0.5]] as const) p.at(x, -29, () => p.shape('#f6d3c4', curve([[-4, 0], [-5, -10], [0, -18], [5, -10], [4, 0]], true, 4), 1.5).dot(-1.6, -2.4, 1).dot(1.8, -2.4, 1), a)
  p.at(-86, -16, () => {
    p.shape('#33304a', tube([[-4, -10, 10], [18, -16, 9], [30, -2, 6.6]]), 2.1)
    dress(p, '#8a5f4c', curve([[-13, 2], [-15, -30], [-7, -52], [5, -54], [12, -44], [11, 0]], true), 4, 2.3)
    p.at(1, -52, () => { side(p, { hair: '#b9b2ae', mouth: caught ? 'wow' : 'flat', eyes: caught ? 'open' : 'shut' }); p.shape('#d9b04a', curve([[-14, -28], [-13, -40], [2, -46], [14, -38], [25, -31], [2, -31]], true, 4), 1.9) }, 0.05, 0.94)
    arm(p, '#8a5f4c', [0, -44], [[16, -32], [30, -40]])
  })
  const rod = caught ? curve([[-62, -54], [-20, -66], [30, -66], [112, -44]], false, 5) : curve([[-62, -54], [-10, -70], [50, -78], [120, -76]], false, 5)
  p.line(rod, 3.4).line(rod, 1.5, '#d9b06a')
  const [tx, ty] = rod.at(-1)!
  p.line([[tx, ty], [tx + 4, caught ? -20 : 8]], 1, '#f3e6cc')
  p.at(108, -30, () => {
    // Her job is to say 'now'.
    dress(p, '#e8b93c', curve([[-10, 6], [-11, -14], [-4, -24], [5, -24], [10, -14], [9, 6]], true, 4), 3, 2)
    p.at(0, -22, () => { side(p, { mouth: 'wow', eyes: 'open' }); p.dot(-13, -30, 4.4) }, 0.24, 0.82)
    arm(p, '#e8b93c', [0, -18], [[10, -12], [22, caught ? -20 : -4]])
  }, 0, -1, 1)
  if (caught) p.at(tx + 4, -8, () => p.shape('#f9d9cc', curve([[-5, -10], [-6, 4], [0, 12], [6, 4], [5, -10]], true, 4), 1.7).lines([[[-3, -10], [-6, -18]], [[0, -10], [0, -19]], [[3, -10], [7, -17]]], 2, '#d99a8c').dot(-2, -6, 1.2).dot(2, -6, 1.2))
}

/** The flower market comes to those who live out there. She has half a garden on board, and the last customers get it for the price of a chat. */
function garden(p: Print): void {
  shade(p, 320)
  for (const [x, h, s] of [[-30, 66, 3], [22, 78, 9], [66, 60, 15]] as const) {
    branch(p, [[x, -32], [x - 5, -32 - h * 0.3], [x + 6, -32 - h * 0.6], [x, -32 - h * 0.92]], 24, s, 0.8, 0.36)
    p.shape(s === 9 ? '#c9704a' : '#4a7fb0', [[x - 15, -35], [x + 15, -35], [x + 11, -8], [x - 11, -8]], 2).fill(s === 9 ? '#a04f38' : '#35608c', [[x + 3, -34], [x + 14, -34], [x + 10, -8], [x + 2, -8]], 0)
  }
  p.shape('#b85a40', [[93, -30], [115, -30], [111, -8], [97, -8]], 2).shape('#4f8a5a', oval(104, -44, 17, 21), 2)
  for (let i = 0; i < 12; i++) p.dot(104 + Math.cos(i * 2.4) * 13 * Math.sqrt((i + 1) / 12), -44 + Math.sin(i * 2.4) * 17 * Math.sqrt((i + 1) / 12), 3.4).dot(104 + Math.cos(i * 2.4) * 13 * Math.sqrt((i + 1) / 12), -44 + Math.sin(i * 2.4) * 17 * Math.sqrt((i + 1) / 12), 2.4, '#f39a2c')
  const hull = curve([[-150, -30], [-108, -16], [0, -9], [104, -16], [152, -36], [124, 0], [50, 7], [-70, 7], [-122, 1]], true)
  p.shape('#7b4a45', hull, 2.4).inside(hull, () => p.fill('#5a3540', curve([[-150, -8], [0, 0], [150, -14], [140, 16], [-150, 16]], true, 4), 0))
  p.line(curve([[-146, -25], [-108, -11], [0, -4], [104, -11], [146, -30]], false, 6), 2.6, '#d9a06a')
  p.at(-98, -14, () => {
    p.shape('#3a3448', tube([[-4, -12, 10], [18, -18, 9], [32, -4, 6.6]]), 2.1)
    dress(p, '#c9583a', curve([[-13, 2], [-15, -28], [-7, -48], [5, -50], [12, -40], [11, 0]], true), 4, 2.3)
    p.at(1, -48, () => { side(p, { bun: true, mouth: 'wow' }); leafHat(p, '#4f8a8c') }, -0.06, 0.92)
    arm(p, '#c9583a', [0, -40], [[16, -34], [22, -50]])
  })
  p.lens(0, 7, 120, 2, '#ffcf8a', 0.4)
}

/** Two who wait for the last boat, and one of them has been wagging since four o'clock. */
const WAVE_LAMPS = [lamp(-16, -76, 90, 1, '#ffb65a', true)]
function waiting(p: Print, high: boolean): void {
  shade(p, 240)
  for (const x of [-92, -46, 0, 46, 92]) p.shape('#3f6fa8', oval(x, 0, 19, 8), 2).fill('#2c4f82', oval(x + 6, 2, 11, 5), 0)
  p.shape('#a5733c', rect(-118, -16, 236, 9, 1), 2.2).lines(Array.from({ length: 8 }, (_, i): Path => [[-92 + i * 27, -15], [-92 + i * 27, -8]]), 1.3)
  p.at(-44, -16, () => p.at(0, 0, () => {
    person(p, { top: '#f0b23a', legs: '#7a4a78', shoes: '#4a8fa0', step: 5, far: [[-14, -100], [-20, -84]] })
    p.at(1, -121, () => { side(p, { mouth: 'wow', eyes: 'up' }); p.shape(C.black, curve([[-12, -30], [-26, -34], [-34, -20], [-28, -6], [-23, -18], [-13, -21]], true), 1.8).dot(-14, -28, 3.8, C.red) }, -0.1, 1.24)
    arm(p, '#f0b23a', [-1, -113], high ? [[20, -124], [38, -146]] : [[20, -106], [44, -104]])
    p.at(high ? 41 : 49, high ? -147 : -102, () => p.line([[0, 0], [0, 8]], 2.4).shape('#ffd06a', curve([[-10, 8], [10, 8], [12, 28], [-12, 28]], true, 4), 2.2).fill('#fff6cf', oval(0, 19, 4.6, 6), 0).shape(C.brick, rect(-9, 4, 18, 5, 1), 1.7), high ? 0.2 : -0.1)
  }, 0, 0.6))
  p.at(52, -16, () => {
    p.shape('#efe6d6', curve([[-14, 0], [-16, -14], [-8, -28], [4, -34], [12, -22], [12, 0]], true), 2.1).fill('#c98a54', oval(-8, -14, 6, 8), 0)
    p.shape('#efe6d6', curve([[-2, -28], [-4, -42], [6, -50], [16, -46], [27, -41], [26, -35], [14, -32], [6, -27]], true), 2.1).shape('#c98a54', curve([[-3, -41], [-10, -50], [-1, -53], [5, -47]], true, 4), 1.7)
    p.dot(13, -42, 1.7).dot(26, -39.6, 2.2).line(curve([[-14, -4], [-28, high ? -14 : -8], [-26, high ? -30 : -22]]), 5).line(curve([[-14, -4], [-28, high ? -14 : -8], [-26, high ? -29 : -21]]), 2.4, '#efe6d6')
  })
}

/** Right in front of the eye: a reef, oysters on it, and a crab that has seen better evenings. */
function reef(p: Print): void {
  const line = curve([[-110, 8], [-98, -22], [-70, -46], [-44, -42], [-26, -70], [4, -82], [30, -58], [54, -50], [78, -26], [106, 8]], true, 5)
  p.fill('#3f3a5c', line).inside(line, () => p.fill('#5d5478', line.map(([x, y]): Pt => [x - 10, y + 7]), 0).fill('#7d7090', bunch([[-70, -34, 14, 5], [-6, -66, 13, 5], [42, -44, 11, 4], [-36, -22, 16, 5]].map(([x, y, a, b]) => oval(x!, y!, a!, b!, -0.2))), 0))
  p.line(line, 2.7)
  for (let i = 0; i < 15; i++) { const [x, y] = [-88 + i * 12.6, -6 - speck(i) * 18]; p.shape(i % 3 ? '#cfc6c8' : '#e9e2da', oval(x, y, 6.4, 4.2, speck(i + 3) * 2), 1.5) }
  p.at(12, -78, () => {
    for (const s of [-1, 1]) p.lines([[[s * 8, 0], [s * 17, -5], [s * 21, 2]], [[s * 7, 2], [s * 14, 2], [s * 17, 7]]], 2.2, C.black).shape('#e2683c', oval(s * 19, -10, 5, 4, s * 0.6), 1.7)
    p.shape('#d9552f', curve([[-11, 0], [-8, -8], [8, -8], [11, 0], [6, 5], [-6, 5]], true, 4), 2).line([[-4, -7], [-5, -13]], 1.8).line([[4, -7], [5, -13]], 1.8).dot(-5, -14, 2.2).dot(5, -14, 2.2)
  })
}

// Painted anew every time --------------------------------------------------------------------------

/** Long bars of evening, rose from below. */
const clouds = ({ g, time }: Live): void => {
  for (const [x, y, w, h, colour, lip] of [[-420, -352, 460, 7, '#665a93', '#a97ba6'], [250, -396, 520, 8, '#5d558f', '#9a74a4'], [90, -318, 420, 6, '#a878a4', '#efa3ac'], [560, -290, 380, 6, '#c287a4', '#ffc0ae'], [-620, -262, 420, 6, '#bf86a4', '#ffbcae'], [-180, -238, 300, 4, '#dd98a8', '#ffd2ba']] as const) {
    const at = x + Math.sin(time * 0.02 + x) * 14
    for (const [dx, dy, k, c] of [[w * 0.12, -h * 1.5, 0.62, colour], [0, 0, 1, lip], [w * 0.24, h * 1.4, 0.34, lip]] as const) {
      g.fillStyle = q(c)
      g.beginPath()
      g.moveTo(at + dx - (w * k) / 2, y + dy)
      g.quadraticCurveTo(at + dx - w * k * 0.1, y + dy - h * 1.5 * k, at + dx + (w * k) / 2, y + dy)
      g.quadraticCurveTo(at + dx + w * k * 0.1, y + dy + h * 0.9 * k, at + dx - (w * k) / 2, y + dy)
      g.fill()
    }
  }
}
/** A kite, which also lives here, going home over all of it. */
const eagle = ({ g, time }: Live): void => {
  const [x, y, up] = [Math.sin(time * 0.16) * 130, -300 + Math.sin(time * 0.32) * 24, Math.sin(time * 0.9) * 3]
  g.fillStyle = q('#5a4672')
  g.beginPath()
  g.moveTo(x - 26, y - 5 - up)
  g.quadraticCurveTo(x - 12, y - 8, x - 3, y - 2)
  g.lineTo(x + 3, y - 2)
  g.quadraticCurveTo(x + 12, y - 8, x + 26, y - 5 - up)
  g.quadraticCurveTo(x + 12, y - 1, x + 3, y + 4)
  g.lineTo(x + 5, y + 10)
  g.lineTo(x - 5, y + 10)
  g.lineTo(x - 3, y + 4)
  g.quadraticCurveTo(x - 12, y - 1, x - 26, y - 5 - up)
  g.fill()
}
const steam = ({ g, time }: Live): void => {
  g.fillStyle = '#fff2ec'
  for (let i = 0; i < 12; i++) {
    const t = (time * 0.12 + i / 12) % 1
    g.globalAlpha = 0.3 * Math.min(1, t * 5) * (1 - t)
    g.beginPath()
    g.ellipse(-t * 34 + Math.sin(time * 1.1 + i * 2) * 5 * t, -t * 96, 5 + t * 17, 4 + t * 12, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}
/** They make their own light. They have never been told that the sun sets. */
const jellies = ({ g, time, dark }: Live): void => {
  for (const [i, x, y, s] of [[0, -46, 0, 1], [1, 40, 26, 0.72], [2, 8, -34, 0.5], [3, -8, 48, 0.42]] as const) {
    const [beat, sway] = [Math.sin(time * 1.5 + i * 2), Math.sin(time * 0.6 + i) * 7]
    const [w, h] = [22 * s * (1 + beat * 0.1), 19 * s * (1 - beat * 0.1)]
    const [cx, cy] = [x + sway, y - beat * 3]
    const halo = g.createRadialGradient(cx, cy, 0, cx, cy, 62 * s)
    halo.addColorStop(0, `rgba(150, 255, 226, ${0.5 * Math.min(1, dark * 2)})`)
    halo.addColorStop(1, 'rgba(150, 255, 226, 0)')
    g.fillStyle = halo
    g.fillRect(cx - 62 * s, cy - 62 * s, 124 * s, 124 * s)
    g.globalAlpha = 0.6
    g.strokeStyle = '#c9ffee'
    g.lineWidth = 1.5
    g.beginPath()
    for (let k = -2; k <= 2; k++) {
      g.moveTo(cx + k * w * 0.36, cy)
      g.bezierCurveTo(cx + k * w * 0.3 + 5 * beat, cy + 14 * s, cx + k * w * 0.42 - 6 * beat, cy + 28 * s, cx + k * w * 0.3 - sway, cy + (42 - Math.abs(k) * 6) * s)
    }
    g.stroke()
    g.globalAlpha = 0.74
    g.fillStyle = '#b6fbe6'
    g.beginPath()
    g.moveTo(cx - w, cy)
    g.bezierCurveTo(cx - w, cy - h * 1.5, cx + w, cy - h * 1.5, cx + w, cy)
    g.quadraticCurveTo(cx, cy + 6 * s, cx - w, cy)
    g.fill()
    g.fillStyle = '#f6fffa'
    g.beginPath()
    g.ellipse(cx - w * 0.3, cy - h * 0.62, w * 0.3, h * 0.16, -0.5, 0, 7)
    g.fill()
    g.globalAlpha = 1
  }
}

/** Water, in strokes that lie down: they stay where they are when we go by, and only breathe. */
function waves({ g, w, x, y, m, at, time }: Field, rows: number, depth: (row: number) => number, colours: readonly (readonly [colour: string, from: number, to: number])[], size: number): void {
  for (const [colour, from, to] of colours) {
    g.fillStyle = colour
    g.beginPath()
    for (let r = 0; r < rows; r++) {
      const d = depth(r)
      const gap = 1.5 + 0.1 * r
      const reach = w / 2 / m(d) + 1.5
      for (let n = Math.floor((at - reach) / gap); n * gap < at + reach; n++) {
        const s = speck(n * 13 + r * 57)
        if (s < from || s >= to) continue
        const [cx, cy] = [x((n + speck(n + r * 91)) * gap, d), y(d + (speck(n * 3 + r) - 0.5) * 0.05)]
        const [a, b] = [(16 + 60 * speck(n * 7 + r)) * (m(d) / 100) * size * (0.85 + 0.15 * Math.sin(time * 0.9 + n * 2 + r)), (1.6 + d) * (m(d) / 100) * size]
        g.moveTo(cx - a, cy)
        g.quadraticCurveTo(cx, cy - b, cx + a, cy)
        g.quadraticCurveTo(cx, cy + b, cx - a, cy)
      }
    }
    g.fill()
  }
}
/** The page as it was when the water was painted, for whoever has to stand on the edge of it. */
let shoreline: { f: Field; page: DOMMatrix } | undefined
function water(f: Field): void {
  shoreline = { f, page: f.g.getTransform() }
  waves(f, 9, (r) => 0.1 + r * 0.082, [[q('#3f8784'), 0.2, 0.5], [q('#f2b9ae'), 0.62, 0.74], [q('#b9dcc4'), 0.74, 0.9]], 1)
}
/**
 * On our side the promenade: slabs, a kerb, and a chain between posts for children to walk on. It comes after the boats and the islands, or
 * they would be seen upside down in the paving as well.
 */
function promenade({ g }: Live): void {
  if (!shoreline) return
  const { f, page } = shoreline
  const { w, foot } = f
  g.save()
  g.setTransform(page)
  const k = f.m(1) / 100
  const from = f.at - w / 2 / f.m(0.86) - 1
  const to = f.at + w / 2 / f.m(0.86) + 1
  const edge = f.y(0.85)
  g.fillStyle = q('#2a5a66')
  g.fillRect(-5, edge - 5 * k, w + 10, 9 * k)
  g.fillStyle = q('#d9b7b2')
  g.fillRect(-5, edge, w + 10, 5 * k)
  g.fillStyle = q('#a98d9c')
  g.fillRect(-5, edge + 5 * k, w + 10, foot - edge + 130 * k)
  g.fillStyle = q('#c09fa6')
  g.beginPath()
  for (let n = Math.floor(from / 0.9); n * 0.9 < to; n++) if (speck(n) > 0.5) {
    const [a, b, c, d] = [f.x(n * 0.9, 0.87), f.x(n * 0.9 + 0.9, 0.87), f.x(n * 0.9 + 0.9, 1.02), f.x(n * 0.9, 1.02)]
    g.moveTo(a, edge + 5 * k)
    g.lineTo(b, edge + 5 * k)
    g.lineTo(c, foot + 4)
    g.lineTo(d, foot + 4)
  }
  g.fill()
  g.strokeStyle = q('#6d5a78')
  g.lineWidth = 1.2
  g.beginPath()
  for (let n = Math.floor(from / 0.9); n * 0.9 < to; n++) {
    g.moveTo(f.x(n * 0.9, 0.87), edge + 5 * k)
    g.lineTo(f.x(n * 0.9, 1.02), foot + 4)
  }
  g.stroke()
  // Posts like little mushrooms, all with a lamp's worth of evening on the left.
  const [step, h] = [2.8, 40 * k]
  g.lineWidth = 3 * k
  g.strokeStyle = q('#3a3352')
  g.beginPath()
  for (let n = Math.floor(from / step); n * step < to; n++) {
    const [a, b] = [f.x(n * step, 0.86), f.x((n + 1) * step, 0.86)]
    g.moveTo(a, edge - h * 0.72)
    g.quadraticCurveTo((a + b) / 2, edge - h * 0.05, b, edge - h * 0.72)
  }
  g.stroke()
  for (const [colour, dx, wide] of [[q('#3a3352'), 0, 13], [q('#cdaeb0'), -1.4, 6.5]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let n = Math.floor(from / step); n * step < to; n++) {
      const cx = f.x(n * step, 0.86) + dx * k
      g.rect(cx - (wide * k) / 2, edge - h * 0.86, wide * k, h)
      g.moveTo(cx + wide * k * 0.78, edge - h * 0.96)
      g.ellipse(cx, edge - h * 0.96, wide * k * 0.78, wide * k * 0.56, 0, 0, 7)
    }
    g.fill()
  }
  g.restore()
}
/** Under the wall it is night already. */
function depths(f: Field): void {
  const { g, w, top } = f
  const under = g.createLinearGradient(0, top, 0, top + 0.5 * f.m(1))
  under.addColorStop(0, q('#0f3444') + 'd0')
  under.addColorStop(1, q('#0f3444') + '00')
  g.fillStyle = under
  g.fillRect(0, top, w, 0.5 * f.m(1))
  waves(f, 15, (r) => 1.2 + r * 0.11 + r * r * 0.004, [[q('#1c5560'), 0.1, 0.42], [q('#5fa89c'), 0.6, 0.8], [q('#e3a9a8'), 0.8, 0.88]], 0.72)
}

// -------------------------------------------------------------------------------------------------

const poses = (name: string, cut: Omit<Cut, 'draw'>, draw: (p: Print, second: boolean) => void): Record<string, Cut> => ({ [name + '1']: { ...cut, draw: (p) => draw(p, false) }, [name + '2']: { ...cut, draw: (p) => draw(p, true) } })

export const land: Land = {
  light: {
    sky: [[0, q('#2c3a6b')], [0.22, q('#4f4f8c')], [0.46, q('#93709f')], [0.7, q('#dc94a8')], [0.88, q('#f3b2ae')], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.55, y: 1.1, r: 40, colour: q('#ffc89a'), glow: '#ffe6c8c0' },
    tint: TINT, coat: '#f8e6e4', dark: 0.44,
  },
  cuts: {
    farthest: { w: 1960, h: 140, sharp: 0.5, draw: farthest },
    middle: { w: 1960, h: 210, sharp: 0.55, draw: middle },
    big: { w: 390, h: 236, draw: big },
    roosters: { w: 468, h: 352, under: 12, draw: roosters },
    harp: { w: 670, h: 180, sharp: 0.8, lamps: [lamp(-118, -168, 26, 0.7, '#ff8a7a'), lamp(118, -168, 26, 0.7, '#ff8a7a')], draw: harp },
    shore: { w: 510, h: 116, lamps: [lamp(-140, -14, 90, 0.5), lamp(-20, -20, 100, 0.5), lamp(120, -14, 90, 0.5)], draw: shore },
    junk: { w: 330, h: 282, under: 12, lamps: [...JUNK_LAMPS.map(([x, y]) => lamp(x, y - 6, 40, 0.85, '#ffac54')), lamp(-90, -62, 56, 0.6, '#ffd88a')], draw: junk },
    floating: { w: 420, h: 76, under: 12, lamps: VILLAGE_LAMPS.map(([x, y]) => lamp(x, y - 4, 46, 0.8, '#ffab55')), draw: floating },
    houseboat: { w: 300, h: 176, under: 12, lamps: [lamp(-64, -46, 60, 0.8, '#ffd080'), lamp(16, -46, 60, 0.8, '#ffd080'), lamp(104, -90, 34, 0.8, '#fff0b8')], draw: houseboat },
    post: LAMPPOST,
    ...poses('carry', { w: 290, h: 212 }, carriers),
    stall: { w: 370, h: 238, lamps: POUND_LAMPS, draw: stall },
    ...poses('pound', { w: 130, h: 190 }, pounder),
    ...poses('fry', { w: 140, h: 140 }, fryer),
    miner1: { w: 150, h: 200, lamps: HELMET, draw: miner(0) },
    miner2: { w: 150, h: 200, lamps: HELMET, draw: miner(1) },
    miner3: { w: 150, h: 200, lamps: [lamp(-33, -160, 60, 1, '#fff2c4')], draw: miner(2) },
    ...poses('girl', { w: 80, h: 118, lamps: [lamp(16, -105, 54, 0.8, '#fff2c4')] }, daughter),
    notice: { w: 150, h: 220, draw: notice },
    beetle1: { w: 190, h: 166, draw: (p) => beetle(p, false) },
    beetle2: { w: 200, h: 216, draw: (p) => beetle(p, true) },
    ...poses('kiss', { w: 270, h: 198 }, couple),
    ...poses('row', { w: 260, h: 116, under: 16, lamps: ROW_LAMPS }, rower),
    ...poses('squid', { w: 300, h: 124, under: 22, lamps: SQUID_LAMPS }, squidder),
    garden: { w: 320, h: 118, under: 16, draw: garden },
    ...poses('wait', { w: 250, h: 128, under: 18, lamps: WAVE_LAMPS }, waiting),
    reef: { w: 230, h: 104, under: 10, draw: reef },
  },
  plain: { wash: [[0, JADE.pale], [0.3, JADE.light], [1, JADE.full]], marks: 'none', ink: JADE.deep, glitter: 0.7, paint: water },
  bank: { deep: 30, wash: [[0, q('#8a7690')], [1, q('#4a4468')]], marks: 'stones', ink: q('#37304f'), shine: q('#a48fa0') },
  near: { wash: [[0, q('#3f8a88')], [0.35, q('#216069')], [1, q('#0f3346')]], marks: 'none', ink: JADE.night, mirror: 0.4, glitter: 0.75, level: true, paint: depths },
  lay({ put, live }) {
    const M = 28
    live(M, 0.006, clouds, { dx: 0.8 })
    put('farthest', M, 0.012, { dx: 0.2 })
    put('middle', M, 0.02, { dx: 0.4, up: -0.02 })
    live(M, 0.021, eagle, { dx: -2.4 })
    // The town, on the right, for those who have room for it.
    put('harp', M, 0.024, { across: 0.12, dx: 4.6, up: -0.02, mirror: 0.25 })
    put('shore', M, 0.026, { across: 0.12, dx: 5.6, up: -0.03, mirror: 0.3 })
    live(M, 0.0255, wheel, { across: 0.12, dx: 5.6, up: 0 })
    put('big', M, 0.03, { across: 0.12, dx: -5.4, up: -0.06, mirror: 0.35 })
    put('floating', M, 0.034, { across: 0.12, dx: -4.1, up: -0.16, size: 0.86, mirror: 0.35, moves: 'float', pace: 0.4 })
    // Between the two beaks, a sail that has all the time in the world.
    put('junk', M, 0.031, { across: 0.121, dx: -0.31, up: -0.06, size: 0.125, moves: 'float', pace: 0.3 })
    put('roosters', M, 0.036, { across: 0.121, dx: -0.31, up: -0.2, mirror: 0.55 })
    put('houseboat', 11, 0.5, { size: 0.9, moves: 'float', pace: 0.5, mirror: 0.35, rides: 0.2 })
    put('junk', 27, 0.44, { size: 0.86, moves: 'float', pace: 0.4, mirror: 0.35, rides: 0.3 })
    put('floating', 44, 0.4, { size: 0.9, moves: 'float', pace: 0.5, mirror: 0.35, flip: true })
    // The promenade.
    live(M, 0.855, promenade, { rides: 1 })
    for (const at of [3.9, 12, 23.4, 41, 50.4]) put('post', at, 0.9, { wakes: true })
    put('carry1', 6.4, 0.95, { rides: 0.22, turns: ['carry2'], every: 0.42 })
    put('stall', 18.4, 0.92)
    put('pound1', 17.9, 0.94, { turns: ['pound2'], every: 0.34 })
    put('fry1', 19.1, 0.95, { when: [-99, -0.9] })
    put('fry2', 19.1, 0.95, { when: [-0.9, 99] })
    live(19.6, 0.951, steam, { up: 0.5 })
    put('notice', 32.2, 0.92)
    put('miner1', 29.8, 0.95, { turns: ['miner2'], every: 0.44, rides: 0.12, when: [-99, -1.2] })
    put('miner3', 29.8, 0.95, { rides: 0.12, when: [-1.2, 99] })
    put('girl1', 28.7, 0.955, { turns: ['girl2'], every: 0.36, rides: 0.12 })
    put('beetle1', 35.4, 0.95, { when: [-99, -0.9] })
    put('beetle2', 35.4, 0.95, { when: [-0.9, 99] })
    put('kiss1', 43.4, 0.95, { turns: ['kiss1', 'kiss2'], every: 0.8 })
    // Under the wall.
    put('row1', 9, 1.66, { moves: 'float', rides: 0.25, turns: ['row2'], every: 1.1 })
    put('squid1', 22, 1.76, { moves: 'float', turns: ['squid1', 'squid2'], every: 1.6 })
    put('garden', 34.4, 1.7, { moves: 'float', rides: 0.2, pace: 0.7 })
    put('wait1', 45.4, 1.78, { moves: 'float', pace: 0.6, turns: ['wait2'], every: 0.6 })
    for (const [at, depth] of [[4.6, 2.5], [15.6, 1.86], [18.6, 2.8], [28.2, 1.8], [31.5, 2.7], [39.6, 1.86], [41.6, 2.9], [50.6, 2.5]] as const) live(at, depth, jellies)
    for (const [at, flip] of [[13.6, false], [26.4, true], [40.6, false], [52, true]] as const) put('reef', at, 2, { foot: true, flip })
  },
}
