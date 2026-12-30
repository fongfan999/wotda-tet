import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Lamp } from '../lands/land.ts'
import type { Company, Figure, Wheel } from './cast.ts'
import { limb, palm, solid } from './ninja.ts'

/**
 * Three who ride with you from Saigon, and whoever stands at their doors. Each turns off where he comes from, and there somebody has been
 * looking down the road for a while.
 */

// What the travellers use as well -----------------------------------------------------------------

export type Joint = readonly [x: number, y: number, r: number]

/** Skin that has worked out of doors all year. */
export const TAN = '#dfa671'
const SEAT = '#4b3a30'
export const JEANS = '#4d6683'
export const SHOE = '#2e2620'
export const SILVER = '#cfc8ba'

type Brow = 'calm' | 'up' | 'cross' | 'soft'
type Eyes = 'open' | 'shut' | 'laugh' | 'wide' | 'half'
type Mouth = 'calm' | 'smile' | 'laugh' | 'gape' | 'cross' | 'oh'
/** Somebody's head. The same one is used from the side and from the front. */
export interface Face {
  skin?: string
  /** The helmet and the stripe on it. */
  shell?: string
  stripe?: string
  hair?: string
  /** How the hair is worn under the helmet. */
  wears?: 'short' | 'tail' | 'bun' | 'long'
  brows?: Brow
  eyes?: Eyes
  mouth?: Mouth
  specs?: boolean
  /** Whatever is on the head in place of a helmet, for those who stay at home. */
  top?(p: Print, front: boolean): void
  /** Anything else about this one: a beard, a pencil behind the ear. */
  more?(p: Print, front: boolean): void
}

const SIDE_BROW: Record<Brow, Path> = {
  calm: [[5.6, -7.4], [9.4, -9], [14, -7.4]], up: [[5, -8.6], [9.4, -11], [14, -9.4]], cross: [[5, -9.4], [10, -7], [14.6, -5.4]], soft: [[5, -6.4], [9.4, -9], [14, -9.4]],
}
const SIDE_MOUTH: Record<Mouth, Path> = {
  calm: [[8.6, 9], [12, 9.6], [15.4, 8.4]], smile: [[5.8, 6.8], [9.6, 10.4], [14.8, 9]], laugh: [], gape: [], cross: [[8.6, 10.4], [12, 8.4], [15.4, 9.6]], oh: [],
}
/** From the side, looking right. The origin is in the middle of the skull. */
export function profile(p: Print, x: number, y: number, f: Face, turn = 0, size = 1): void {
  const { skin = C.skin, shell = C.white, stripe = C.white, hair = C.black, wears = 'short', brows = 'calm', eyes = 'open', mouth = 'smile', specs, top, more } = f
  p.at(x, y, () => {
    if (wears === 'tail') p.shape(hair, curve([[-14, 1], [-26, 4], [-35, 15], [-32, 27], [-26, 22], [-20, 13], [-11, 9]], true), 1.8)
    if (wears === 'long') p.shape(hair, curve([[-15, -6], [-20, 8], [-19, 26], [-6, 28], [-3, 12], [-4, -6]], true), 1.8)
    if (wears === 'bun') p.shape(hair, oval(-18, 7, 8, 7.4), 1.8).line(curve([[-22, 4], [-18, 3], [-14, 7]]), 1.2, blend(hair, C.black, 0.4))
    p.shape(skin, curve([[-13, -9], [13, -12], [16.4, -4.6], [21.6, 1.8], [16.6, 5], [16.8, 8.6], [13, 14.4], [3, 17], [-8.6, 11.4]], true), 2.2)
    // Hair in front of the ear, the ear, and the strap round it.
    p.fill(hair, curve([[-14, -8], [-1, -10], [-1.6, 0], [-5, 5], [-11, 9], [-14, 2]], true, 4), 0)
    p.shape(skin, oval(-3.4, 1.4, 3.5, 4.8), 1.5)
    if (!top) p.line(curve([[-10, -5], [-6.4, 8], [4.6, 16.8]]), 1.7).line(curve([[2, -9], [0.4, 4], [0.6, 14]]), 1.4)
    p.fill(C.pink, oval(6, 5.4, 3.3, 2.6), 0)
    if (eyes === 'open') p.dot(10.6, -2.4, 1.9)
    if (eyes === 'wide') p.shape(C.white, oval(10.4, -2.8, 3.6, 4), 1.3).dot(11.4, -3, 1.8)
    if (eyes === 'half') p.line([[7.6, -3.2], [13.4, -2.8]], 1.7).dot(11, -1.6, 1.5)
    if (eyes === 'shut') p.line(curve([[7.6, -2.6], [10.4, -0.6], [13.4, -2.4]]), 1.7)
    if (eyes === 'laugh') p.line(curve([[7.4, -1.4], [10.4, -4.4], [13.4, -1.6]]), 1.8)
    p.line(curve(SIDE_BROW[brows]), 1.9, blend(hair, C.black, 0.4))
    if (specs) p.line(oval(10.6, -2, 5.4, 5), 1.5, C.black, true).line([[5.4, -2.6], [-3, -3]], 1.4)
    if (mouth === 'laugh') p.shape(C.brick, curve([[6, 7], [16, 6.4], [14, 11.6], [9.6, 12.6]], true, 4), 1.5)
    else if (mouth === 'gape') p.shape(C.brick, oval(12, 9.6, 3.6, 3.8), 1.5)
    else if (mouth === 'oh') p.shape(C.brick, oval(13, 9, 2.2, 2.4), 1.4)
    else p.line(curve(SIDE_MOUTH[mouth]), 1.8)
    more?.(p, false)
    if (top) return top(p, false)
    // A half helmet, the kind everybody has.
    solid(p, shell, curve([[-20, -2], [-21.6, -15], [-13, -27], [2, -30], [14, -23], [19, -10], [3, -11.4], [-11, -5.6]], true), 3.6, 2.4)
    p.line(curve([[-9, -28.4], [-3.4, -20], [-4.6, -8.6]]), 3.4, stripe).line([[17.6, -10.4], [28.4, -7.4]], 3.4)
  }, turn, size)
}

const BROW: Record<Brow, readonly [Path, Path]> = {
  calm: [[[-9.4, -5.8], [-6, -7.4], [-2.8, -6.2]], [[2.8, -6.2], [6, -7.4], [9.4, -5.8]]],
  up: [[[-10, -6.8], [-6.4, -9.6], [-2.6, -8.2]], [[2.6, -8.2], [6.4, -9.6], [10, -6.8]]],
  cross: [[[-10, -8.6], [-6, -7], [-2.4, -4.2]], [[2.4, -4.2], [6, -7], [10, -8.6]]],
  soft: [[[-10, -4.8], [-6.4, -7.6], [-2.8, -8.6]], [[2.8, -8.6], [6.4, -7.6], [10, -4.8]]],
}
/** The same head turned round to us. `at` says where the face is on it, so that it looks somewhere: up to the left is where your goat is. */
export function facing(p: Print, x: number, y: number, f: Face, { at = [0, 0], turn = 0, size = 1 }: { at?: Pt; turn?: number; size?: number } = {}): void {
  const { skin = C.skin, shell = C.white, stripe = C.white, hair = C.black, wears = 'short', brows = 'calm', eyes = 'open', mouth = 'smile', specs, top, more } = f
  const [dx, dy] = at
  p.at(x, y, () => {
    if (wears === 'tail') p.shape(hair, curve([[-10, 4], [-20, 6], [-27, 18], [-23, 29], [-18, 22], [-9, 14]], true), 1.8)
    if (wears === 'long') for (const s of [-1, 1]) p.shape(hair, curve([[s * 12, -10], [s * 20, -4], [s * 22, 12], [s * 20, 27], [s * 13, 29], [s * 11, 16]], true), 1.8)
    if (wears === 'bun') p.shape(hair, oval(-15, 10, 7.6, 7), 1.8)
    for (const s of [-1, 1]) if (s * dx < 3) p.shape(skin, oval(s * 15 + dx * 0.3, 1.6, 3.4, 4.6), 1.6)
    p.shape(skin, curve([[-14.6, -8], [-14.6, 4], [-9.4, 13.6], [0, 17], [9.4, 13.6], [14.6, 4], [14.6, -8], [0, -14]], true), 2.2)
    for (const s of [-1, 1]) p.fill(hair, curve([[s * 15, -9], [s * 10, -10], [s * 11.4, -2], [s * 14.4, 1]], true, 4), 0)
    p.at(dx, dy, () => {
      for (const s of [-1, 1]) {
        const ex = s * 5.9
        p.fill(C.pink, oval(s * 9 - (s * dx > 0 ? dx * 0.75 : 0), 5.4, 3.3, 2.6), 0)
        if (eyes === 'open') p.dot(ex + dx * 0.2, -0.8, 1.95)
        if (eyes === 'wide') p.shape(C.white, oval(ex, -1, 4, 4.4), 1.4).dot(ex + dx * 0.35, -1 + dy * 0.45, 1.9)
        if (eyes === 'half') p.line([[ex - 3.2, -1.6], [ex + 3.2, -1.6]], 1.7).dot(ex + dx * 0.3, -0.2, 1.5)
        if (eyes === 'shut') p.line(curve([[ex - 3, -1.4], [ex, 0.6], [ex + 3, -1.4]]), 1.7)
        if (eyes === 'laugh') p.line(curve([[ex - 3.2, 0.2], [ex, -3], [ex + 3.2, 0.2]]), 1.9)
        if (specs) p.line(oval(ex, -0.8, 5.2, 4.9), 1.5, C.black, true)
      }
      if (specs) p.line([[-1, -1.4], [1, -1.4]], 1.4)
      for (const b of BROW[brows]) p.line(curve(b), 1.9, blend(hair, C.black, 0.4))
      p.line(curve([[-1.8, 3.8], [0.4, 5.2], [2, 3.6]]), 1.4)
      if (mouth === 'laugh') p.shape(C.brick, curve([[-6.4, 7.4], [0, 8.6], [6.4, 7.4], [4.4, 12.6], [0, 14.2], [-4.4, 12.6]], true, 4), 1.6).line([[-4.4, 8.8], [4.4, 8.8]], 1.6, C.white)
      else if (mouth === 'gape') p.shape(C.brick, oval(0, 10.4, 3.8, 4.2), 1.6)
      else if (mouth === 'oh') p.shape(C.brick, oval(0, 9.8, 2.4, 2.8), 1.5)
      else if (mouth === 'cross') p.line(curve([[-4.4, 10.8], [0, 8.8], [4.4, 10.8]]), 1.8)
      else p.line(curve(mouth === 'smile' ? [[-5.4, 8.2], [0, 11.8], [5.4, 8.2]] : [[-3.6, 9.6], [0, 10.2], [3.6, 9.6]]), 1.8)
    })
    more?.(p, true)
    if (top) return top(p, true)
    for (const s of [-1, 1]) p.line(curve([[s * 14, -6], [s * 13, 7], [s * 3, 17.4]]), 1.6)
    // The helmet slides back when somebody looks up.
    p.at(dx * 0.3, dy * 0.9, () => {
      solid(p, shell, curve([[-17.6, -4], [-18.6, -16], [-10, -27.4], [0, -30], [10, -27.4], [18.6, -16], [17.6, -4], [9, -9], [0, -10.4], [-9, -9]], true), 3.6, 2.4)
      p.line(curve([[0, -29.4], [0.6, -20], [0, -12]]), 3.8, stripe)
      p.shape(C.black, curve([[-14.6, -8.6], [0, -12.6], [14.6, -8.6], [12, -6], [0, -9], [-12, -6]], true, 5), 0.8)
    })
  }, turn, size)
}

export const WHEELS: readonly Wheel[] = [{ x: -62, r: 28 }, { x: 62, r: 28 }]
/** One lamp ahead, a red one behind. */
export const LAMPS: readonly Lamp[] = [{ x: 78, y: -102, r: 130, strength: 0.8, colour: '#ffe2a0' }, { x: -94, y: -56, r: 40, strength: 0.7, colour: '#ff5a3a' }]
const GLASS = '#f6e3a6'

/** What stands on every number plate this week. */
export const plate = (p: Print, x: number, y: number): void => void p.shape(C.white, rect(x, y, 17, 11, 1), 1.4).text('TẾT', x + 8.6, y + 5.9, 7.4)
const exhaust = (p: Print): void => void p.line(curve([[6, -17], [-14, -12], [-40, -16]]), 4, C.dark).shape(C.grey, curve([[-38, -21], [-92, -25], [-94, -16], [-38, -10]], true), 1.9)

/** The bike half the country rides, in calmer colours than yours. The rack begins at `back`, the seat at `seat`. */
export const moped = (p: Print, { trim, shield = C.white, back = -78, seat = -30 }: { trim: string; shield?: string; back?: number; seat?: number }): void => {
  p.line([[Math.max(back + 24, -70), -85], [-62, -31]], 3).line([[-30, -83], [-34, -39]], 3)
  p.shape(C.dark, rect(-84, -55, 14, 10, 1), 1.4)
  plate(p, -106, -80)
  solid(p, C.brown, rect(back, -90, -9 - back, 6.4, 1.4), 2, 2.2)
  solid(p, trim, curve([[-97, -47], [-88, -63], [-66, -71], [-40, -67], [-26, -49], [-32, -47], [-44, -59], [-64, -63], [-82, -57], [-91, -44]], true), 3, 2.1)
  p.shape(C.red, curve([[-99, -53], [-94, -61], [-87, -59], [-90, -51]], true, 4), 1.5)
  exhaust(p)
  p.shape(C.grey, curve([[-20, -37], [-4, -45], [18, -41], [24, -25], [12, -12], [-12, -13], [-22, -23]], true), 2.2).line(oval(0, -27, 8), 1.7, C.black, true)
  for (const y of [-36, -31, -26]) p.line([[13, y - 3], [23, y - 1]], 1.3)
  solid(p, trim, curve([[-24, -77], [-10, -79], [14, -59], [30, -55], [46, -87], [54, -87], [40, -43], [20, -41], [-4, -47], [-24, -61]], true), 4, 2.3)
  p.line([[55, -103], [63, -29]], 6, C.grey).line([[52, -103], [59.6, -29]], 1.7).line([[58, -103], [66, -29]], 1.7)
  solid(p, trim, curve([[35, -49], [46, -65], [64, -68], [84, -59], [94, -41], [88, -39], [78, -53], [62, -61], [48, -57], [40, -45]], true), 3, 2.1)
  solid(p, shield, curve([[50, -101], [60, -93], [55, -67], [42, -37], [28, -25], [23, -31], [35, -47], [45, -75]], true), 3, 2.3)
  p.shape(SEAT, curve([[seat, -81], [seat + 4, -88], [8, -87], [34, -82], [36, -76], [12, -74], [seat + 4, -75]], true), 2)
  p.shape(GLASS, oval(65, -103, 7, 8), 2).line(curve([[46, -111], [54, -109], [60, -113]]), 4).line([[53, -110], [49, -130]], 1.7).shape(C.sky, oval(48, -134, 5.6, 4.8), 1.6)
}

/** Fifty cubic centimetres, and older than whoever is riding it. */
export const cub = (p: Print, { trim, shield = C.white, seat = C.brick }: { trim: string; shield?: string; seat?: string }): void => {
  plate(p, -108, -82)
  exhaust(p)
  p.line([[-66, -76], [-62, -31]], 3)
  p.shape(C.grey, curve([[-16, -36], [6, -42], [30, -40], [38, -30], [28, -20], [8, -14], [-14, -16]], true), 2.2)
  for (const x of [22, 27, 32]) p.line([[x, -38], [x - 1, -22]], 1.2)
  p.line([[52, -76], [60, -36], [63, -29]], 7.4).line([[52, -76], [60, -36], [63, -29]], 3.8, C.grey)
  // Tail, body and the neck of it are one sheet of tin.
  solid(p, trim, curve([
    [-96, -44], [-91, -60], [-74, -72], [-46, -78], [-14, -80], [0, -64], [10, -49], [24, -52], [38, -76], [44, -100], [56, -100], [54, -78], [42, -50],
    [28, -34], [4, -36], [-20, -40], [-30, -46], [-44, -60], [-64, -62], [-80, -54], [-88, -42],
  ], true), 5, 2.4)
  p.line(curve([[-30, -46], [-22, -58], [-22, -74]]), 1.6)
  p.shape(C.red, curve([[-101, -56], [-96, -66], [-88, -64], [-90, -53]], true, 4), 1.6)
  solid(p, trim, curve([[34, -40], [42, -58], [62, -67], [82, -60], [94, -42], [95, -31], [86, -32], [79, -45], [64, -53], [50, -47], [42, -33]], true), 3, 2.2)
  solid(p, shield, curve([[48, -98], [60, -92], [62, -70], [54, -44], [38, -24], [26, -22], [28, -32], [40, -52], [46, -78]], true), 4, 2.3)
  // A rack of bent pipe, a seat for one.
  p.line([[-92, -80], [-32, -80]], 4.4).line([[-92, -80], [-32, -80]], 1.6, C.grey).line([[-40, -80], [-38, -70]], 3)
  solid(p, seat, curve([[-32, -82], [-26, -90], [-4, -91], [14, -88], [22, -81], [10, -77], [-24, -76]], true), 3, 2.1)
  p.line(curve([[-28, -83], [-4, -84], [18, -82]]), 1.4, C.white)
  solid(p, trim, curve([[44, -104], [48, -114], [60, -117], [70, -112], [70, -98], [58, -95]], true), 3, 2.1)
  p.shape(GLASS, oval(70, -105, 5, 8), 1.9).line(curve([[42, -113], [50, -112], [56, -116]]), 4).line([[52, -114], [47, -133]], 1.7).shape(C.sky, oval(46, -138, 6, 5), 1.6)
}

/** Leg and foot of somebody who sits. */
const SITS: readonly Joint[] = [[2, -90, 10.4], [40, -82, 9], [27, -42, 6.4]]
interface Leg { joints?: readonly Joint[]; shoe?: string; /** In sandals, whatever the weather. */ bare?: string }
export const seated = (p: Print, colour: string, { joints = SITS, shoe = SHOE, bare }: Leg = {}): void => {
  const [x, y] = joints.at(-1)!
  if (bare) {
    p.shape(bare, curve([[x - 5, y], [x + 5, y], [x + 8, y + 6], [x + 15, y + 9], [x + 13, y + 12], [x - 7, y + 12]], true, 4), 1.8)
    p.line([[x - 8, y + 13], [x + 15, y + 13]], 3.4, shoe).line(curve([[x + 2, y + 12], [x + 6, y + 5], [x + 11, y + 12]]), 2.6, shoe)
  } else p.shape(shoe, curve([[x - 9, y + 3], [x + 4, y + 3], [x + 13, y + 8], [x + 12, y + 12], [x - 9, y + 12]], true, 4), 1.8)
  solid(p, colour, limb(joints), 3.4, 2.3)
}
export const arm = (p: Print, colour: string, joints: readonly Joint[], skin: string = C.skin, r = 4.8): void => {
  const [x, y] = joints.at(-1)!
  p.shape(skin, oval(x + 2, y, r, r * 0.9), 1.7)
  solid(p, colour, limb(joints), 2.8, 2.3)
}
/** An arm that goes up in the air, with an open hand at the end of it. */
export const wave = (p: Print, colour: string, joints: readonly Joint[], turn: number, skin: string = C.skin): void => {
  const [x, y] = joints.at(-1)!
  palm(p, x, y - 1, turn, skin, 1.18)
  solid(p, colour, limb(joints), 2.8, 2.3)
}
/** Rubber cut from an old inner tube holds everything in this country together. */
export const cord = (p: Print, path: Path, colour: string = C.black, width = 2.6): void => {
  if (colour === C.black) return void p.line(curve(path), width)
  p.line(curve(path), width + 2.2).line(curve(path), width, colour)
}

/** What everybody carries home if he has room for it: blossom from the north. */
export const PEACH = { deep: '#d8738a', mid: '#e996a5', light: '#fbdcdc', wood: '#5a3b2c' }
const five = (x: number, y: number, r: number, turn: number): Pt[] => Array.from({ length: 25 }, (_, i): Pt => {
  const [a, q] = [turn + (i * Math.PI * 2) / 25, [0.5, 0.92, 1.04, 1.04, 0.92][i % 5]! * r]
  return [x + Math.cos(a) * q, y + Math.sin(a) * q]
})
/** One flower, five round petals, cut in one go. */
export const bloom = (p: Print, x: number, y: number, r: number, colour: string, heart: string, turn = 0): void => {
  p.fill(colour, five(x, y, r, turn), 0)
  p.dot(x, y, r * 0.26, heart)
}
/** The same with an edge round it, for the ones in front. */
export const flower = (p: Print, x: number, y: number, r: number, colour: string = PEACH.light, turn = 0): void => void p.shape(colour, five(x, y, r, turn), 1.6).dot(x, y, r * 0.27, C.brick)
/** The crown of a peach tree in flower: branches, blossom, and the outermost flowers right over the edge. */
export const cloud = (p: Print, x: number, y: number, rx: number, ry: number, n: number, bumps: number, seed: number, by = 6): void => {
  const wide = Array.from({ length: bumps }, (_, i) => 1 + 0.42 * Math.sin(i * 2.7 + seed * 3))
  const all = wide.reduce((sum, w) => sum + w, 0)
  const dips: number[] = []
  let turn = seed
  const edge = wide.flatMap((w) => {
    const [from, step] = [turn, (w / all) * Math.PI * 2]
    dips.push(from)
    turn += step
    return Array.from({ length: 8 }, (_, k): Pt => {
      const [a, q] = [from + (step * k) / 8, 0.87 + 0.14 * w * Math.sin((k / 8) * Math.PI)]
      return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]
    })
  })
  solid(p, PEACH.mid, edge, by, 2.3)
  p.inside(edge, () => {
    for (const a of [-2.5, -1.9, -1.2, -0.6]) {
      const [bx, dy] = [Math.cos(a) * rx, Math.sin(a) * ry]
      p.line(curve([[x, y + ry], [x + bx * 0.34, y + ry * 0.3], [x + bx * 0.8, y + dy * 0.82]]), Math.min(3.4, rx * 0.07), PEACH.wood)
    }
  })
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * 2.399 + seed, 0.8 * Math.sqrt((i + 0.5) / n)]
    const dark = i % 4 === 2
    bloom(p, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 7 + (i % 3) * 0.8, dark ? PEACH.deep : i % 2 ? PEACH.light : '#f7c3ca', dark ? C.yellow : C.brick, i)
  }
  dips.forEach((a, i) => flower(p, x + Math.cos(a) * rx * 0.9, y + Math.sin(a) * ry * 0.9, 7.4 + (i % 3), i % 3 === 1 ? '#f7c3ca' : PEACH.light, a))
}
/** Bare wood, buds and one flower: how a peach tree looks out over its own edge. */
export const twig = (p: Print, x: number, y: number, turn: number, long: number): void => void p.at(x, y, () => {
  p.line(curve([[0, 0], [2, -long * 0.5], [-1, -long]]), 3.4, PEACH.wood)
  for (const [k, side] of [[0.3, 1], [0.62, -1], [1, 0]] as const) p.shape(PEACH.deep, oval(side * 5, -long * k - 2, 3.2, 4), 1.4)
  p.shape(C.green, curve([[0, -long * 0.75], [9, -long * 0.9], [13, -long * 1.08], [4, -long * 0.94]], true, 4), 1.3)
}, turn)

// The builder -------------------------------------------------------------------------------------

const ARMY = '#93a070'

/** All he sleeps on. Rolled up it is the size of a wheel. */
const mattress = (p: Print, x: number, y: number, r: number): void => {
  solid(p, '#e6cfa6', curve([[x - 4, y + r - 7], [x + 24, y + r - 9], [x + r + 9, y + r - 4], [x + r + 8, y + r + 3], [x + 10, y + r + 1]], true, 4), 2, 2.2)
  const round = oval(x, y, r)
  solid(p, '#f0dcb4', round, 5, 2.5)
  // Ticking, the way it was striped fifty years ago.
  p.inside(round, () => {
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13
      p.line([[x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 2.6, '#7d93b0')
    }
  })
  p.line(round, 2.5, C.black, true).shape('#f3d78e', oval(x, y, r - 7), 1.7)
  const spiral = Array.from({ length: 62 }, (_, i): Pt => {
    const [a, q] = [i * 0.27, 2 + (r - 9) * (i / 61)]
    return [x + Math.cos(a) * q, y + Math.sin(a) * q]
  })
  p.line(spiral, 1.9)
}
/** For somebody of five who knows what she wants. */
const digger = (p: Print, x: number, y: number, size = 1): void => void p.at(x, y, () => {
  const boom: Path = [[-15, -20], [-31, -50], [-50, -40], [-52, -26]]
  p.line(boom, 9.6).line(boom, 5.4, C.yellow)
  p.shape(C.dark, [[-46, -29], [-59, -30], [-65, -15], [-60, -9], [-56, -14], [-52, -8], [-48, -13], [-43, -9]], 1.9)
  p.shape(C.dark, rect(-25, -12, 52, 13, 6), 2.1)
  for (const cx of [-16, -5, 7, 18]) p.dot(cx, -5.5, 3.2, C.grey)
  solid(p, C.yellow, curve([[-22, -12], [-22, -24], [2, -25], [6, -34], [24, -33], [27, -13]], true, 4), 3, 2.1)
  p.shape(C.sky, curve([[-21, -23], [-17, -43], [3, -43], [3, -23]], true, 3), 2).line([[-9, -42], [-10, -24]], 1.5)
  p.line([[-21, -44], [6, -44]], 4.6).line([[-20, -44], [5, -44]], 2, C.yellow).line([[11, -27], [22, -27]], 1.4).line([[11, -22], [22, -22]], 1.4)
}, 0, size)

const builder: Face = {
  skin: TAN, shell: C.white, stripe: C.blue, brows: 'soft', mouth: 'smile',
  more(p, front) {
    if (front) p.line(curve([[-5, 7], [-2, 6], [0, 6.8], [2, 6], [5, 7]]), 2.2)
    else p.line(curve([[8.4, 7], [12.6, 5.6], [16.6, 6.6]]), 2.2).line([[-15, 0.6], [4, -5.4]], 3.6).line([[-14, 0.3], [1, -4.4]], 1.9, C.yellow)
  },
}
const friend0 = (waves: boolean) => (p: Print): void => {
  moped(p, { trim: C.blue })
  mattress(p, -62, -122, 32)
  digger(p, -64, -154, 0.98)
  cord(p, [[-76, -84], [-91, -112], [-78, -148], [-56, -166], [-38, -146], [-34, -116], [-44, -84]], C.red, 1.8)
  if (waves) wave(p, blend(ARMY, C.black, 0.14), [[18, -130, 7.4], [47, -134, 6.6], [55, -163, 5.2]], 0.24, TAN)
  seated(p, '#6d6350', { bare: TAN, shoe: '#5a7d9a' })
  const coat = curve([[-8, -82], [-11, -108], [-3, -132], [12, -141], [26, -136], [31, -120], [28, -98], [26, -80], [8, -78]], true)
  solid(p, ARMY, coat, 5, 2.4)
  // The jacket every builder wears, with four pockets. It has been washed a thousand times.
  p.line(curve([[21, -138], [27, -112], [24, -81]]), 1.5).shape(ARMY, curve([[8, -91], [19, -92], [19, -82], [8, -82]], true, 3), 1.4).line([[8, -88.6], [13.6, -86], [19, -89]], 1.2)
  p.shape(ARMY, curve([[8, -139], [20, -134], [30, -139], [27, -146], [12, -146]], true, 4), 1.8)
  if (waves) facing(p, 15, -154, { ...builder, eyes: 'laugh', mouth: 'laugh' }, { turn: -0.12 })
  else profile(p, 20, -154, builder)
  arm(p, ARMY, [[10, -130, 7.8], [27, -109, 6.8], [55, -109, 5.2]], TAN)
}

// The seamstress ----------------------------------------------------------------------------------

const LILAC = '#b9a0cb'
const QUILT = '#e2b259'

/** An old black machine with gold on it. It has a blanket, for the bends. */
const sewing = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.shape(C.brown, rect(-36, -9, 76, 9, 1.6), 2.2)
  // Needle, foot and the head of it look out in front, the wheel behind.
  p.line([[29, -10], [29, -26]], 3.4).line([[29, -11], [29, -26]], 1.2, C.white).line([[21, -10.4], [38, -10.4]], 3)
  p.shape(C.black, curve([[19, -26], [19, -50], [27, -56], [38, -52], [39, -26], [34, -22], [24, -22]], true, 4), 1.8)
  p.line(curve([[24, -30], [29, -36], [34, -31]]), 1.6, C.yellow).line(curve([[24, -44], [29, -40], [34, -45]]), 1.6, C.yellow)
  p.shape(C.dark, oval(-42, -39, 5.4, 13), 2).line([[-42, -48], [-42, -30]], 2.2, C.yellow)
  const quilt = curve([[-36, -8], [-38, -30], [-34, -52], [-20, -57], [2, -55], [22, -57], [30, -50], [25, -40], [14, -36], [2, -36], [-4, -26], [0, -6], [-18, -3]], true)
  solid(p, QUILT, quilt, 5, 2.4)
  p.inside(quilt, () => {
    for (const [cx, cy] of [[-26, -46], [-8, -48], [12, -46], [-26, -28], [-14, -12], [-31, -12], [-10, -32]] as const) {
      for (let i = 0; i < 5; i++) p.dot(cx + Math.cos(i * 1.257) * 3.6, cy + Math.sin(i * 1.257) * 3.6, 2.4, C.white)
      p.dot(cx, cy, 1.8, C.red)
    }
  })
  p.line(quilt, 2.4, C.black, true)
  cord(p, [[-37, -20], [-18, -22], [-3, -19]], C.black, 2.2)
  cord(p, [[-18, -57], [-20, -30], [-16, -4]], C.black, 2.2)
})
/** A bulbul for her father. It sings when the bike goes over a bump. */
export const birdcage = (p: Print, x: number, y: number, size = 1): void => void p.at(x, y, () => {
  p.fill('#f3e7ca99', curve([[-21, -4], [-21, -36], [-12, -54], [0, -59], [12, -54], [21, -36], [21, -4]], true), 0)
  p.line([[-17, -22], [17, -22]], 2.6, C.brown)
  p.shape(C.dark, curve([[-13, -14], [-6, -24], [4, -32], [10, -31], [11, -25], [6, -18], [-3, -16]], true, 4), 1.6)
  p.fill(C.white, curve([[-1, -20], [6, -26], [9, -23], [5, -18]], true, 4), 0).fill(C.black, [[3, -31], [4, -40], [9, -31]], 0).fill(C.red, oval(5.6, -27, 1.8, 1.4), 0)
  p.fill(C.black, [[10, -30], [16, -28], [10, -26]], 0).dot(7.4, -29, 0.9, C.white)
  for (const k of [-0.62, -0.22, 0.22, 0.62]) p.line(curve([[k * 21, -4], [k * 21, -36], [k * 11, -54], [0, -59]]), 1.4, C.brown)
  p.line(curve([[-21, -4], [-21, -36], [-12, -54], [0, -59], [12, -54], [21, -36], [21, -4]]), 2.2)
  for (const cy of [-36, -14]) p.line(curve([[-21, cy], [0, cy + 3], [21, cy]]), 1.8, C.brown)
  p.shape(C.ochre, rect(-24, -6, 48, 7, 2), 2)
  p.line(curve([[0, -59], [0, -66], [6, -70], [8, -65]]), 2.6)
}, 0, size)

const seamstress: Face = { shell: C.blue, stripe: C.white, wears: 'tail', brows: 'soft', mouth: 'smile' }
const friend1 = (waves: boolean) => (p: Print): void => {
  moped(p, { trim: '#7a9a8e', shield: '#f1e2c4', back: -100 })
  sewing(p, -60, -90)
  birdcage(p, -70, -146, 0.94)
  if (waves) wave(p, blend(LILAC, C.black, 0.14), [[14, -122, 6.8], [42, -124, 5.8], [50, -152, 4.6]], 0.26)
  seated(p, JEANS, { bare: C.skin, shoe: C.brick })
  solid(p, LILAC, curve([[-6, -82], [-8, -104], [-2, -124], [10, -133], [22, -129], [27, -114], [23, -96], [22, -80], [6, -78]], true), 4, 2.4)
  p.line(curve([[17, -130], [22, -108], [20, -81]]), 1.5).line([[-7, -87], [22, -85]], 1.3)
  if (waves) facing(p, 12, -146, { ...seamstress, eyes: 'laugh', mouth: 'laugh' }, { turn: -0.1 })
  else profile(p, 17, -146, seamstress)
  arm(p, LILAC, [[8, -123, 7], [25, -106, 6], [55, -109, 4.8]])
}

// The student -------------------------------------------------------------------------------------

const HOOD = '#d9a24c'
const PACK = '#47776f'

/** Four years of student life. The mat it was all slept on goes on top. */
const rucksack = (p: Print, mat = true): void => {
  p.shape(C.sky, rect(-80, -126, 14, 30, 3), 1.9).shape(C.blue, rect(-77, -132, 8, 7, 1), 1.6)
  const sack = curve([[-6, -98], [-10, -91], [-52, -89], [-69, -103], [-71, -146], [-63, -180], [-36, -187], [-10, -180], [-2, -156], [-2, -120]], true)
  solid(p, PACK, sack, 6, 2.6)
  p.line(curve([[-70, -154], [-40, -148], [-3, -154]]), 1.7).line(curve([[-46, -186], [-48, -166], [-46, -150]]), 2.6).shape(C.yellow, rect(-51, -156, 8, 7, 1), 1.4)
  solid(p, blend(PACK, C.white, 0.16), curve([[-58, -97], [-60, -133], [-34, -139], [-14, -133], [-13, -97], [-34, -93]], true), 4, 2)
  p.line(curve([[-59, -125], [-36, -119], [-14, -125]]), 1.5).line([[-40, -121], [-40, -113]], 2)
  if (!mat) return
  p.shape('#e6cfa6', limb([[-68, -192, 9], [-38, -195, 9.4], [-6, -190, 9]], true), 2.2).line(oval(-66, -192, 4, 5.4), 1.4, C.black, true)
  p.line([[-54, -203], [-54, -184]], 2.6, C.red).line([[-22, -202], [-22, -182]], 2.6, C.red)
}
/** Four years of studying, in a tube, and nobody at home knows yet that there is a red ribbon on it. */
const tube = (p: Print, x = -34, y = -178, turn = -0.3): void => void p.at(x, y, () => {
  solid(p, C.white, rect(-7, -68, 14, 68, 2), 3, 2.1)
  p.shape(C.brick, rect(-8.4, -72, 16.8, 9, 1.4), 1.9)
  p.shape(C.red, rect(-7.6, -44, 15.2, 7, 1), 1.4).shape(C.red, curve([[7, -41], [18, -51], [22, -43], [14, -39]], true, 4), 1.5)
    .shape(C.red, curve([[7, -40], [17, -37], [15, -28], [9, -34]], true, 4), 1.5).dot(8, -40.4, 2.8, C.brick)
}, turn)
const cooker = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.line(curve([[-8, -14], [-20, -22], [-28, -14]]), 3.4, C.dark)
  solid(p, C.white, curve([[-14, -12], [15, -12], [16, 8], [11, 15], [-10, 15], [-15, 8]], true, 5), 4, 2.3)
  p.line(curve([[-14, 0], [-6, -4], [1, 1], [8, -4], [15, 0]]), 2.4, C.red).dot(0, 8, 2.8, C.red)
  p.shape(C.grey, curve([[-16, -11], [-12, -19], [0, -22], [12, -19], [17, -11]], true, 4), 2).shape(C.dark, rect(-5, -27, 10, 6, 2), 1.7)
})
const student: Face = { shell: C.green, stripe: C.yellow, specs: true, brows: 'up', mouth: 'smile' }
const friend2 = (waves: boolean) => (p: Print): void => {
  cub(p, { trim: '#8fb7b5' })
  tube(p)
  rucksack(p)
  if (waves) wave(p, blend(HOOD, C.black, 0.14), [[14, -124, 6.6], [50, -132, 5.6], [57, -159, 4.4]], 0.28)
  seated(p, '#5c5a66', { shoe: C.white })
  solid(p, HOOD, curve([[-7, -84], [-8, -106], [-3, -126], [9, -135], [21, -131], [25, -116], [22, -98], [21, -82], [6, -80]], true), 4, 2.4)
  cooker(p, 33, -110)
  p.line(curve([[2, -132], [-2, -118], [-6, -98]]), 6).line(curve([[2, -132], [-2, -118], [-6, -98]]), 3.4, blend(PACK, C.black, 0.2))
  if (waves) facing(p, 12, -149, { ...student, mouth: 'laugh' }, { turn: -0.1 })
  else profile(p, 16, -149, student)
  arm(p, HOOD, [[6, -125, 6.8], [24, -100, 6], [53, -113, 4.6]])
}

// From Huế on it drizzles ----------------------------------------------------------------------------

/** A sheet of thin plastic: its colour, a fold in it, the light on it, a stripe for whoever comes from behind. */
interface Film { colour: string; dark: string; light: string; stripe?: string; ink?: string }
/** The bat-wing raincoat again. Each fold is dark on its right side, and has a gleam on its left. The hem carries the stripe. */
const cape = (p: Print, film: Film, sheet: Path, folds: readonly Path[], hems: readonly Path[] = []): void => {
  p.fill(film.colour, sheet)
  p.inside(sheet, () => {
    for (const f of folds) p.fill(film.dark, [...f, ...[...f].reverse().map(([x, y], i): Pt => [x + 7 * (1 - i / f.length), y])], 0)
    for (const f of folds) p.line(f.slice(3).map(([x, y]): Pt => [x - 4.4, y - 2]), 2, film.light)
    if (film.stripe) for (const h of hems) p.line(curve(h), 7.4).line(curve(h), 4.6, film.stripe)
    p.lines(folds, 1.5, film.ink)
  })
  p.line(sheet, 2.4, C.black, true)
}
/** The helmet goes over the hood. */
const hooded = (f: Face, { colour, light }: Film): Face => ({
  ...f, wears: 'short',
  more(p, front) {
    f.more?.(p, front)
    if (front) {
      for (const s of [-1, 1]) p.shape(colour, curve([[s * 12, -14], [s * 20, -8], [s * 21, 8],
        [s * 13, 20], [0, 25], [0, 17.6], [s * 9, 13], [s * 12.6, 4]], true), 2)
      p.line(curve([[-16.4, -4], [-17, 8], [-11, 16]]), 1.8, light)
    } else {
      p.shape(colour, curve([[-12, -12], [-20, -4], [-20, 10], [-10, 21], [5, 25], [16, 21], [13, 15], [4, 16.4], [-2, 8], [0.4, -10]], true), 2.2)
      p.line(curve([[-15.4, -2], [-15.6, 8], [-8, 16.4]]), 1.8, light).line(curve([[-4, -8], [-1, 8], [8, 20]]), 1.5)
    }
  },
})
const VIOLET: Film = { colour: '#8461a6', dark: '#5c4179', light: '#bba2d0', stripe: '#efe7d8' }
/** A shopping bag with a knot in it. The bird sings all the same. */
const bagged = (p: Print, x: number, y: number): void => {
  birdcage(p, x, y, 0.94)
  p.at(x, y, () => {
    const bag = curve([[-25, 2], [-27, -30], [-20, -52], [-6, -62], [0, -64], [6, -62], [20, -52], [27, -30], [25, 2], [12, -2], [0, 3], [-12, -1]], true)
    p.fill('#eef6f250', bag, 0).line(bag, 1.7, C.black, true)
    p.lines([curve([[-22, -6], [-23, -30], [-16, -49]]), curve([[-16, -20], [-16, -36]]), curve([[22, -12], [22, -28]])], 2.6, C.white)
    for (const s of [-1, 1]) p.shape('#eef6f2', curve([[0, -62], [s * 5, -72], [s * 13, -74], [s * 9, -66]], true, 4), 1.6)
    p.line([[-4, -62], [4, -62]], 3)
  })
}
const friend1r = (waves: boolean) => (p: Print): void => {
  moped(p, { trim: '#7a9a8e', shield: '#f1e2c4', back: -100 })
  seated(p, JEANS, { bare: C.skin, shoe: C.brick })
  if (waves) {
    wave(p, LILAC, [[14, -122, 6.8], [42, -126, 5.8], [51, -154, 4.6]], 0.26)
    // Lift an arm, and you have a wing.
    p.shape(VIOLET.dark, curve([[12, -132], [30, -133], [44, -140], [57, -147], [60, -128], [66, -112], [54, -104], [30, -106]], true), 2.2)
      .lines([curve([[45, -138], [48, -124], [46, -108]]), curve([[56, -145], [54, -128], [57, -112]])], 1.4)
  }
  // Under it one can still read the arm, the head and the wheel of the machine.
  const sheet = [
    ...curve([[4, -134], [-5, -122], [-15, -114], [-19, -124], [-22, -142], [-31, -150], [-58, -147], [-84, -152], [-93, -149], [-98, -143],
      [-106, -141], [-112, -130], [-108, -117], [-107, -106], [-114, -97], [-124, -91], [-115, -84], [-101, -88], [-86, -81], [-70, -86], [-54, -79], [-37, -84], [-20, -74], [-6, -78], [8, -70]]), [14, -91] as Pt,
    ...curve([[19, -71], [30, -75], [41, -69], [49, -79], [54, -94], [61, -109], [60, -119], [47, -118], [34, -115], [28, -124], [24, -134]]),
  ]
  cape(p, VIOLET, sheet, [
    curve([[-90, -144], [-95, -118], [-101, -89]]), curve([[-64, -122], [-66, -102], [-70, -86]]), curve([[-24, -138], [-34, -112], [-37, -85]]),
    curve([[-6, -118], [-18, -98], [-20, -76]]), curve([[10, -128], [6, -100], [4, -72]]), curve([[26, -118], [30, -94], [32, -74]]), curve([[50, -114], [46, -92], [42, -71]]),
  ], [[[-112, -96], [-100, -98], [-86, -91], [-70, -96], [-54, -89], [-37, -94], [-20, -84], [-6, -88], [9, -80]], [[18, -81], [30, -85], [41, -79], [50, -90]]])
  p.fill('#5c417999', curve([[-27, -124], [-42, -128], [-56, -122], [-62, -104], [-50, -110], [-38, -112], [-29, -106]], true), 0)
  p.line(curve([[-26, -126], [-42, -129], [-57, -122], [-62, -105]]), 1.5).line(curve([[-99, -140], [-94, -130], [-98, -118]]), 1.5)
  bagged(p, -62, -147)
  if (waves) facing(p, 12, -147, hooded({ ...seamstress, eyes: 'laugh', mouth: 'laugh' }, VIOLET), { turn: -0.1 })
  else profile(p, 17, -147, hooded(seamstress, VIOLET))
}
/** Clear blue, from a market stall, one size for everybody. Nobody thought of him and his rucksack, and yet it fits the two of them like a camel. */
const AQUA: Film = { colour: '#9fcbdc8c', dark: '#5d9bb566', light: '#ffffffcc', ink: '#33627a' }
const friend2r = (waves: boolean) => (p: Print): void => {
  cub(p, { trim: '#8fb7b5' })
  // The tube looks out behind, ribbon and all. That makes the tail.
  tube(p, -58, -110, -1.2)
  rucksack(p, false)
  if (waves) {
    wave(p, HOOD, [[14, -124, 6.6], [48, -130, 5.6], [56, -157, 4.4]], 0.28)
    p.shape('#b9d8e2b0', curve([[12, -134], [30, -134], [48, -142], [62, -149], [65, -130], [69, -113], [54, -106], [30, -108]], true), 2)
      .lines([curve([[50, -140], [53, -124], [50, -110]]), curve([[60, -146], [59, -130], [62, -114]])], 1.3)
  }
  seated(p, '#5c5a66', { shoe: C.white })
  solid(p, HOOD, curve([[-7, -84], [-8, -106], [-3, -126], [9, -135], [21, -131], [25, -116], [22, -98], [21, -82], [6, -80]], true), 4, 2.4)
  cooker(p, 33, -110)
  arm(p, HOOD, [[6, -125, 6.8], [24, -100, 6], [53, -113, 4.6]])
  const sheet = [
    ...curve([[4, -136], [-5, -138], [-3, -164], [-13, -189], [-37, -199], [-61, -192], [-75, -168], [-80, -138], [-88, -112], [-100, -98],
      [-108, -88], [-96, -82], [-82, -86], [-66, -78], [-48, -84], [-30, -76], [-12, -81], [8, -72]]), [14, -92] as Pt,
    ...curve([[19, -73], [30, -77], [41, -70], [49, -80], [54, -96], [61, -110], [60, -121], [47, -122], [34, -119], [28, -126], [22, -137]]),
  ]
  cape(p, AQUA, sheet, [
    curve([[-58, -186], [-70, -146], [-82, -87]]), curve([[-32, -192], [-42, -140], [-48, -86]]), curve([[-9, -160], [-19, -110], [-30, -78]]),
    curve([[10, -128], [6, -100], [4, -74]]), curve([[50, -116], [46, -94], [42, -73]]),
  ])
  if (waves) facing(p, 12, -149, hooded({ ...student, mouth: 'laugh' }, AQUA), { turn: -0.1 })
  else profile(p, 16, -149, hooded(student, AQUA))
}

// Who stands at the door --------------------------------------------------------------------------

type Scene = (seen: boolean) => (p: Print) => void

/** Hair parted in the middle; what is tied behind is somebody else's business. */
const parted = (hair: string = C.black, turn = 0) => (p: Print): void => {
  p.shape(hair, curve([[-15.6, 5], [-17.6, -6], [-12, -18], [0, -22], [12, -18], [17.6, -6], [15.6, 5], [13, -4], [6 + turn, -10], [turn, -13], [-6 + turn, -10], [-13, -4]], true), 1.8)
}
const slipper = (p: Print, x: number, y: number, side: 1 | -1, skin: string = C.skin, colour: string = C.brick): void => {
  const on = (path: Path): Pt[] => path.map(([u, v]): Pt => [x + side * u, y + v])
  p.shape(skin, on(curve([[-6, -8], [5, -8], [12, -2], [6, 0], [-6, 0]], true, 4)), 1.7)
  p.line(on([[-7, 0.6], [12, 0.6]]), 3, colour).line(on(curve([[0, -1], [4, -7], [8, -1]])), 2.4, colour)
}
/** Small flowers all over, the way it comes from the market. */
const sprigged = (p: Print, on: Path, colour: string, step: number, r = 1.9): void => {
  const [xs, ys] = [on.map((q) => q[0]), on.map((q) => q[1])]
  p.inside(on, () => {
    for (let y = Math.min(...ys) + step * 0.4, i = 0; y < Math.max(...ys); y += step * 0.8, i++)
      for (let x = Math.min(...xs) + (i % 2 ? step * 0.75 : step * 0.25); x < Math.max(...xs); x += step) p.dot(x, y, r, colour)
  })
}
/** The red stool on which this country sits, eats, waits and repairs its lamps. */
export const stool = (p: Print, x: number, y: number, turn = 0): void => void p.at(x, y, () => {
  solid(p, C.red, [[-15, -36], [15, -36], [20, 0], [13.6, 0], [11, -26], [-11, -26], [-13.6, 0], [-20, 0]], 2, 2)
  p.shape(C.red, rect(-17, -40, 34, 7, 2.4), 2).line([[-10, -37.6], [8, -37.6]], 1.3, C.pink)
}, turn)
/** A stick, a pole, a handle. */
export const rod = (p: Print, path: readonly Pt[], r: number, colour: string, width = 1.9): void => void p.shape(colour, limb(path.map(([x, y]): Joint => [x, y, r]), true), width)
/** A fist round a stick. */
export const fist = (p: Print, x: number, y: number, skin: string = C.skin, r = 5.2): void =>
  void p.shape(skin, oval(x, y, r, r * 0.92), 1.7).line([[x - r * 0.5, y - 1.2], [x + r * 0.5, y - 1.6]], 1.1).line([[x - r * 0.5, y + 1.6], [x + r * 0.4, y + 1.4]], 1.1)
export const sleeve = (p: Print, colour: string, joints: readonly Joint[], skin: string = C.skin): void => {
  const [x, y] = joints.at(-1)!
  solid(p, colour, limb(joints), 2.8, 2.3)
  fist(p, x, y, skin)
}

/** Paper flowers: they grow over every wall in Hội An, and mean to have the roof as well. */
const paperflowers = (p: Print, clumps: readonly (readonly [x: number, y: number, r: number])[]): void => {
  for (const [x, y, r] of clumps) p.shape(C.leaf, oval(x, y, r * 1.08, r * 0.94), 2)
  for (const [x, y, r] of clumps) p.fill(C.leaf, oval(x, y, r, r * 0.86), 0)
  clumps.forEach(([x, y, r], k) => {
    for (let i = 0; i < r * 1.1; i++) {
      const [a, d] = [i * 2.399 + k, r * 0.93 * Math.sqrt((i + 0.4) / (r * 1.1))]
      const [cx, cy] = [x + Math.cos(a) * d * 1.06, y + Math.sin(a) * d * 0.9]
      p.fill(i % 4 ? '#d2567f' : '#eb8fa6', curve([[cx - 3.8, cy + 1.7], [cx, cy - 4.2], [cx + 4, cy + 1.5], [cx, cy + 3]], true, 3), 0)
      if (i % 3 === 0) p.dot(cx, cy, 0.9, C.white)
    }
  })
}
const lantern = (p: Print, x: number, y: number, colour: string): void => void p.at(x, y, () => {
  p.line([[0, -34], [0, -21]], 1.8)
  p.line([[-3, 21], [-4, 36]], 1.4, colour).line([[0, 21], [0, 39]], 1.4, colour).line([[3, 21], [4, 36]], 1.4, colour)
  const silk = curve([[-7, -18], [-18, -7], [-17, 8], [-7, 18], [7, 18], [17, 8], [18, -7], [7, -18]], true)
  p.fill(colour, silk).inside(silk, () => p.fill('#ffd98a', oval(0, 3, 10, 12), 0)).line(silk, 2, C.black, true)
  for (const k of [-0.62, -0.2, 0.24, 0.64]) p.line(curve([[k * 7, -18], [k * 18, -5], [k * 17, 8], [k * 7, 18]]), 1.1)
  p.shape(C.dark, rect(-8, -22, 16, 5, 1), 1.5).shape(C.dark, rect(-7, 17, 14, 5, 1), 1.5)
})
/** A naked bulb under a tin hat. Nobody switches it off before everybody is in. */
const bulb = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.line([[0, -22], [0, -12]], 1.8).glow(0, 4, 30, '#ffe2a0', 0.75)
  p.shape('#fff3c4', oval(0, 2, 5.6, 6.4), 1.6).shape('#4f7f78', curve([[-15, 0], [-6, -10], [0, -13], [6, -10], [15, 0]], true, 5), 2)
})
/** A row of small tiles seen from below, moss and all. */
const eaves = (p: Print, x0: number, x1: number, y: number, tile: string, lip = 11): void => {
  const [n, w] = [Math.round((x1 - x0) / 13), x1 - x0]
  solid(p, tile, [[x0 + 9, y - 24], [x1 - 9, y - 24], [x1, y], [x0, y]], 4, 2.4)
  for (let i = 1; i < n; i++) p.line([[x0 + 9 + ((w - 18) * i) / n, y - 23], [x0 + (w * i) / n, y - 2]], 1.5)
  for (let i = 0; i < n; i++) p.shape(blend(tile, C.white, i % 3 ? 0.1 : 0.22), oval(x0 + (w * (i + 0.5)) / n, y, lip * 0.56, lip * 0.5), 1.5)
  p.line([[x0 + 6, y - 25], [x1 - 6, y - 25]], 4.6).line([[x0 + 6, y - 25], [x1 - 6, y - 25]], 1.8, blend(tile, C.white, 0.35))
}
/** Two frightened puffs where something has just hit the ground. */
const dust = (p: Print, x: number, y: number, s: number): void => void p.faint(0.85, () => {
  for (const [dx, dy, r] of [[0, -5, 7], [s * 11, -8, 6], [s * 20, -4, 4.4]] as const) p.fill('#e9dcc0', oval(x + dx, y + dy, r, r * 0.8), 0)
  p.line(curve([[x + s * 6, y - 14], [x + s * 14, y - 16], [x + s * 18, y - 11]]), 1.4)
})

/** Hội An: a timber door in a yellow wall. She has swept the same three leaves since noon. */
const door0: Scene = (seen) => (p) => {
  p.shape('#dda23c', [[-56, -206], [-54, -100], [-57, -8], [120, -8], [118, -100], [120, -206]], 2.2)
  for (const [x, y, w] of [[-46, -40, 20], [-40, -118, 14], [98, -60, 14], [102, -112, 9]] as const)
    p.line([[x, y], [x + w * 0.6, y - 1]], 1.3, '#a8762a').line([[x + 3, y + 5], [x + w, y + 4]], 1.3, '#a8762a')
  p.wash([[0, '#e08a3a'], [0.5, '#f6bf5c'], [1, '#fbe0a0']], rect(-4, -184, 88, 176, 0))
  for (const x of [-4, 69]) {
    solid(p, '#7a4a2c', rect(x, -184, 15, 176, 0), 3, 2)
    for (const y of [-172, -114, -56]) p.line(rect(x + 3.4, y, 8.4, 44, 1), 1.3, C.black, true)
  }
  for (const x of [-13, 84]) solid(p, C.brown, rect(x, -190, 9, 182, 0), 2, 2)
  solid(p, C.brown, rect(-20, -202, 120, 16, 1), 3, 2.2)
  // A door in Hội An has eyes of its own. They have been looking down the road for two hundred years.
  for (const x of [18, 60]) p.shape(C.red, curve([[x - 11, -194], [x, -205], [x + 11, -194], [x, -183]], true, 4), 1.6).shape(C.yellow, oval(x, -194, 6.4), 1.5).dot(x - 1.4, -194, 2.4)
  solid(p, C.grey, rect(-62, -9, 188, 9, 1), 3, 2.2)
  eaves(p, -64, 124, -206, '#8a5138')
  rod(p, curve([[-62, -8], [-70, -50], [-60, -96], [-72, -140], [-66, -180]]), 2.6, C.brown)
  paperflowers(p, [[-86, -150, 16], [-64, -128, 13], [-58, -158, 15], [-90, -182, 18], [-62, -190, 19], [-34, -208, 16], [-60, -216, 14], [-82, -206, 12], [-10, -218, 11]])
  lantern(p, 107, -162, '#e4683c')
  p.at(108, 0, () => {
    // Her building site. It lacks a digger.
    rod(p, [[2, -12], [7, -40]], 1.5, C.yellow, 1.7)
    p.line([[2, -41], [12, -39]], 4.4)
    solid(p, '#e6cfa0', curve([[-19, 2], [-11, -9], [-1, -19], [7, -12], [17, 2]], true, 4), 3, 2)
  })
  if (!seen) {
    p.at(56, 0, () => wife(p, false))
    stool(p, -8, 0)
    p.at(-8, -40, () => girl(p, false))
  } else {
    p.at(60, 0, () => wife(p, true), -0.05)
    p.at(16, 0, () => stool(p, -20, 0), 0.72)
    dust(p, 20, 2, 1)
    p.at(-17, -38, () => girl(p, true))
  }
}
const PLUM = '#a9647f'
const broom = (p: Print, x: number, y: number, turn: number): void => void p.at(x, y, () => {
  rod(p, [[0, -122], [0, -34]], 1.8, C.yellow)
  solid(p, C.ochre, curve([[-4, -40], [4, -40], [10, -18], [14, 0], [-14, 0], [-10, -18]], true, 4), 3, 2)
  p.lines([[[-4, -30], [-8, -4]], [[0, -30], [0, -3]], [[4, -30], [8, -4]]], 1.2).line([[-5, -36], [5, -36]], 2.4, C.red)
}, turn)
const wife = (p: Print, seen: boolean): void => {
  if (!seen) for (const [x, y, c] of [[-54, -1, C.ochre], [-46, -4, C.green], [30, -2, C.brick]] as const) p.shape(c, curve([[x - 6, y + 1], [x, y - 3.4], [x + 7, y], [x, y + 3]], true, 3), 1.3)
  slipper(p, -9, 0, -1)
  slipper(p, 10, 0, 1)
  const legs = curve([[-16, -70], [16, -70], [18, -40], [19, -9], [4, -9], [1, -48], [-3, -9], [-18, -9], [-18, -40]], true, 4)
  solid(p, PLUM, legs, 4, 2.3)
  sprigged(p, legs, C.white, 10)
  p.line(legs, 2.3, C.black, true)
  broom(p, seen ? 27 : -30, 0, seen ? 0.3 : 0.02)
  const blouse = curve([[-14, -118], [0, -121], [14, -118], [19, -100], [20, -62], [0, -58], [-20, -62], [-19, -100]], true)
  solid(p, PLUM, blouse, 4, 2.4)
  sprigged(p, blouse, C.white, 10)
  p.line(blouse, 2.4, C.black, true).line([[0, -120], [-1, -61]], 1.4)
  const face: Face = { hair: C.black, top: parted(C.black, -4), wears: 'bun', brows: 'soft', ...(seen ? { eyes: 'laugh', mouth: 'laugh' } : { mouth: 'calm' }) }
  facing(p, 0, -137, face, { at: [-5, seen ? 0 : -1], turn: seen ? -0.1 : -0.05 })
  if (!seen) {
    arm(p, PLUM, [[13, -112, 7], [31, -94, 6.2], [17, -76, 5]])
    return sleeve(p, PLUM, [[-13, -112, 7], [-20, -86, 6.4], [-30, -100, 5]])
  }
  // One hand for him, and one for her own heart.
  wave(p, PLUM, [[-13, -112, 7], [-25, -130, 6], [-20, -156, 4.8]], 0)
  sleeve(p, PLUM, [[13, -112, 7], [27, -92, 6.2], [5, -98, 5]])
}
/** Five years old, one tooth short. */
const girl = (p: Print, seen: boolean): void => {
  const TURQUOISE = '#5fa8a0'
  const legs: readonly (readonly Joint[])[] = seen
    ? [[[5, -42, 5.4], [19, -32, 5], [30, -38, 4.2]], [[-5, -42, 5.4], [-15, -27, 5], [-8, -12, 4.2]]]
    : [[[5, -40, 5.4], [6, -22, 5], [5, -8, 4.2]], [[-5, -40, 5.4], [-6, -22, 5], [-5, -8, 4.2]]]
  for (const l of legs) {
    const [x, y] = l.at(-1)!
    p.shape(C.skin, limb(l), 2)
    p.at(x, y, () => p.shape(C.yellow, curve([[-5, 0], [4, 0], [5, 7], [-10, 7], [-10, 3]], true, 4), 1.6), seen ? (x > 0 ? -1.2 : 0.4) : 0)
  }
  if (seen) wave(p, C.skin, [[8, -62, 4.8], [23, -72, 4.4], [29, -88, 3.8]], 0.3)
  else p.shape(C.skin, limb([[8, -62, 4.8], [20, -50, 4.4], [15, -38, 4]], true), 1.9)
  const dress = curve([[-9, -70], [0, -72], [9, -70], [11, -56], [19, -34], [0, -29], [-19, -34], [-11, -56]], true)
  solid(p, TURQUOISE, dress, 3, 2.2)
  sprigged(p, dress, C.white, 8, 1.5)
  p.line(dress, 2.2, C.black, true)
  const tails = (q: Print): void => {
    for (const s of [-1, 1])
      q.shape(C.black, curve([[s * 14, -10], [s * 25, seen ? -26 : -16], [s * 33, seen ? -21 : -7], [s * 30, seen ? -12 : 1], [s * 21, -5]], true, 5), 1.6).dot(s * 16, -10, 3, C.red)
    q.shape(C.black, curve([[-15.6, 1], [-17, -8], [-11, -18], [0, -21], [11, -18], [17, -8], [15.6, 1], [12, -6], [0, -8], [-12, -6]], true), 1.7)
  }
  if (seen) wave(p, C.skin, [[-8, -62, 4.8], [-23, -74, 4.4], [-29, -91, 3.8]], -0.3)
  facing(p, 0, -84, { top: tails, brows: 'up', eyes: seen ? 'laugh' : 'wide', mouth: seen ? 'laugh' : 'oh' }, { at: [-5, -1], turn: seen ? -0.12 : -0.08, size: 0.98 })
  if (!seen) p.shape(C.skin, limb([[-8, -62, 4.8], [-24, -70, 4.4], [-22, -88, 4], [-11, -92, 3.6]], true), 1.9)
}

/**
 * Huế: a garden gate between clipped tea. There is nothing wrong with the gate. He has driven eleven nails into it since breakfast, so as to
 * have a reason to stand there; and the cage has been empty since she moved to Saigon. Her mother needs no reason.
 */
const door1: Scene = (seen) => (p) => {
  p.wash([[0, '#a9bdaa'], [0.6, '#cdd4b6'], [1, '#e6dcba']], rect(-26, -196, 136, 193, 0))
  p.fill('#8fa98c', curve([[-26, -96], [0, -116], [30, -104], [66, -124], [108, -108], [108, -50], [-26, -50]], true), 0)
  // The hedge has been cut with a string since his grandfather's days.
  const hedge = curve([[-124, -2], [-125, -50], [-123, -98], [-80, -102], [-42, -99], [-40, -50], [-41, -2]], true, 4)
  solid(p, C.leaf, hedge, 6, 2.4)
  p.inside(hedge, () => {
    p.fill(C.green, curve([[-130, -110], [-36, -110], [-38, -86], [-70, -90], [-98, -84], [-130, -88]], true), 0)
    for (let i = 0; i < 40; i++) p.line([[-120 + ((i * 37) % 80), -78 + ((i * 53) % 74)], [-116 + ((i * 37) % 80), -81 + ((i * 53) % 74)]], 2.4, C.green)
    for (const [x, y] of [[-112, -70], [-92, -40], [-62, -74], [-54, -30], [-78, -94]] as const) p.fill(C.red, oval(x, y, 4.6, 4), 0).dot(x, y, 1.4, C.yellow)
  })
  for (const x of [-48, 104]) {
    solid(p, '#d8cfb8', rect(x, -184, 24, 184, 1), 5, 2.4)
    p.fill('#8d9a72', curve([[x + 1, -2], [x + 1, -30], [x + 8, -18], [x + 15, -26], [x + 23, -10], [x + 23, -2]], true), 0)
    p.line(rect(x + 5.4, -166, 13, 88, 1), 1.4, C.black, true)
    solid(p, '#d8cfb8', rect(x - 4, -190, 32, 9, 1), 4, 2.2)
  }
  solid(p, C.brown, rect(-60, -204, 186, 12, 1), 3, 2.3)
  for (const x of [-52, -4, 34, 66, 118]) p.shape(C.brown, rect(x - 4, -212, 8, 9, 1), 1.7)
  solid(p, '#9b5a3c', rect(-66, -220, 194, 9, 1), 3, 2.2)
  bulb(p, 14, -174)
  p.at(89, -146, () => cage(p), 0, 0.86)
  father(p, seen)
  p.at(39, 0, () => flask(p))
  p.at(7, 0, () => mum(p, seen))
}
/** The gate, as good as new, and the nails. All eleven of them leave it at the same moment. */
const fence = (p: Print, nails = true): void => {
  for (const x of [1, 14, 27, 40]) solid(p, '#a5703f', [[x, 0], [x, -92], [x + 6, -100], [x + 12, -92], [x + 12, 0]], 2, 2)
  solid(p, '#8a5a32', rect(-2, -82, 58, 10, 1), 2, 2)
  solid(p, '#8a5a32', rect(-2, -26, 58, 10, 1), 2, 2)
  if (nails) for (let i = 0; i < 11; i++) p.dot(2.4 + i * 4.8, -77 + (i % 3) * 0.8, 1.7, C.white)
}
/** Waiting for a bird, with its door open. */
const cage = (p: Print): void => {
  p.line([[0, -58], [0, -44]], 2)
  p.line([[-9, -14], [9, -14]], 2.2, C.brown)
  p.line(curve([[-17, 0], [-17, -26], [-9, -40], [0, -44], [9, -40], [17, -26], [17, 0]]), 2)
  for (const k of [-0.5, 0, 0.5]) p.line(curve([[k * 17, 0], [k * 17, -26], [k * 9, -40], [0, -44]]), 1.3, C.brown)
  p.line([[-17, -26], [17, -26]], 1.6, C.brown).shape(C.ochre, rect(-20, -2, 40, 6, 1.6), 1.9)
  // Its little door, wide open.
  p.line([[-17, -4], [-17, -21], [-27, -24], [-27, -3]], 1.6, C.brown, true).line([[-22, -22], [-22, -4]], 1.2, C.brown)
}
/** Two litres of tea: he has settled in for the day. */
const flask = (p: Print): void => {
  solid(p, '#d98a72', rect(-9, -34, 18, 34, 3), 3, 2.1)
  p.line([[-8, -11], [8, -11]], 2.2, C.white).line([[-8, -26], [8, -26]], 2.2, C.white)
  for (const [x, y] of [[-3, -20], [4, -17]] as const) p.dot(x, y, 2.4, C.red)
  p.shape(SILVER, curve([[-8, -34], [-5, -42], [5, -42], [8, -34]], true, 3), 1.9).line(curve([[9, -30], [17, -28], [15, -12], [9, -9]]), 2.4)
}
/** The hat of this town. Held up to the light it has a poem in it. `lean` is how much of it is seen from the side: 0 is straight on the tip. */
const poemHat = (p: Print, x: number, y: number, r: number, turn: number, lean: number): void => void p.at(x, y, () => {
  const [flat, tip] = [r * Math.sqrt(1 - lean * lean), -r * 0.86 * lean]
  for (const s of [-1, 1]) p.line(curve([[s * r * 0.8, flat * 0.4], [s * r * 0.62, r * 0.7], [s * r * 0.3, r * 1.05]]), 3.4, '#7a56a0')
  const cone = lean > 0.6 ? [...oval(0, 0, r, flat, 0, Math.PI), [-1.4, tip] as Pt, [1.4, tip] as Pt] : oval(0, 0, r, flat)
  solid(p, '#f0dfae', cone, 3, 2.1)
  p.inside(cone, () => { for (const k of [0.26, 0.48, 0.68, 0.86]) p.line(oval(0, tip * (1 - k), r * k, flat * k), 1.1, C.ochre, true) })
  p.dot(0, tip * 0.98, 1.6, C.brown)
}, turn)
/** Small, violet like everything from here, and she has been standing in the gate since it got light. */
const mum = (p: Print, seen: boolean): void => {
  const [BLOUSE, HAIR] = ['#9a76b6', '#5b5149']
  for (const s of [-1, 1] as const) slipper(p, s * 7, seen ? -3 : 0, s, C.skin, C.brown)
  solid(p, '#3a3538', curve([[-14, -64], [14, -64], [18, -36], [19, -9], [4, -9], [1, -42], [-2, -9], [-18, -9], [-18, -36]], true, 4), 4, 2.3)
  if (seen) {
    poemHat(p, -33, -160, 25, -0.42, 0.88)
    sleeve(p, blend(BLOUSE, C.black, 0.1), [[-11, -104, 6.6], [-26, -118, 5.8], [-27, -143, 4.6]])
  }
  const blouse = curve([[-12, -110], [0, -112], [12, -110], [17, -92], [21, -54], [0, -50], [-21, -54], [-17, -92]], true)
  solid(p, BLOUSE, blouse, 4, 2.4)
  p.shape(C.skin, [[-5, -111], [5, -111], [0, -101]], 1.5).line([[0, -101], [0, -52]], 1.4)
  for (const y of [-92, -80, -68]) p.dot(2.8, y, 1.5, C.white)
  for (const s of [-1, 1]) p.line([[s * 5, -72], [s * 14, -72], [s * 14.6, -60], [s * 5.4, -59]], 1.3, C.black, true)
  const hair = (q: Print): void => {
    parted(HAIR, -3)(q)
    q.lines([curve([[-3, -19], [-10, -14], [-14, -6]]), curve([[3, -19], [10, -14], [15, -5]])], 1.4, '#b8aea0')
  }
  const lines = (q: Print): void => {
    if (!seen) return void q.lines([curve([[7, -0.4], [9.4, -1.2]]), curve([[7, 1.6], [9.4, 1.8]])], 1.1)
    for (const [x, y] of [[-14, 3.6], [3.4, 4]] as const) q.shape('#aedbe6',
      curve([[x, y - 4.4], [x + 2.6, y + 1.2], [x, y + 3.6], [x - 2.6, y + 1.2]], true, 4), 1.2)
  }
  const face: Face = { hair: HAIR, top: hair, wears: 'bun', brows: 'soft', more: lines, ...(seen ? { eyes: 'laugh', mouth: 'laugh' } : { mouth: 'calm' }) }
  facing(p, 0, -126, face, { at: [-5, seen ? -1 : -0.5], turn: seen ? -0.12 : -0.06, size: 0.98 })
  if (seen) {
    return wave(p, BLOUSE, [[12, -104, 6.6], [26, -120, 5.8], [27, -144, 4.6]], 0.16)
  }
  // The hat is in her hands. One could be needed at any moment, to run.
  sleeve(p, BLOUSE, [[12, -104, 6.6], [24, -84, 6], [17, -70, 4.8]])
  poemHat(p, -1, -66, 22, 0.1, 0.4)
  sleeve(p, BLOUSE, [[-12, -104, 6.6], [-24, -84, 6], [-20, -68, 4.8]])
}
/** He stands behind the gate, and later he stands in for a hinge. */
const father = (p: Print, seen: boolean): void => {
  const KNIT = '#6f7f95'
  const hammer = (x: number, y: number, turn: number): void => void p.at(x, y, () => {
    rod(p, [[0, 6], [0, -28]], 1.8, C.yellow)
    p.shape(C.dark, curve([[-7, -26], [10, -26], [15, -31], [10, -36], [-7, -36]], true, 3), 1.9)
  }, turn)
  const beret = (q: Print): void => void q.shape('#2f3a4a', curve([[-17, -9], [-21, -16], [-12, -25], [4, -26], [19, -20], [18, -10], [0, -13]], true), 2).line([[1, -26], [3, -31]], 2.6)
  const trunk = (): void => {
    const legs = curve([[-14, -74], [15, -74], [17, -40], [17, -8], [4, -8], [1, -46], [-2, -8], [-15, -8], [-16, -40]], true, 4)
    for (const s of [-1, 1] as const) slipper(p, s * 8, 0, s, TAN, C.dark)
    p.fill('#dfe6e4', legs)
    p.inside(legs, () => { for (let x = -15; x < 18; x += 5.2) p.line([[x, -74], [x + 0.6, -8]], 1.7, '#6f8fb0') })
    p.line(legs, 2.2, C.black, true)
    solid(p, KNIT, curve([[-13, -124], [0, -127], [13, -124], [18, -104], [19, -64], [0, -60], [-18, -64], [-18, -104]], true), 4, 2.4)
    p.shape(C.white, [[-6, -126], [6, -126], [0, -106]], 1.6).line([[0, -107], [0, -62]], 1.4)
    for (const y of [-98, -84, -70]) p.dot(3.4, y, 1.5)
  }
  const beard = (q: Print): void => void q.shape(C.white, curve([[-6, 14], [-2, 13], [2, 14], [-1, 25], [-3, 25]], true, 4), 1.4)
    .line(curve([[-13, 7.4], [-9, 5.4], [-5, 6.4], [-1, 5.6], [3, 7.4]]), 2.6, C.white)
  const bald = (q: Print): void => {
    q.fill(TAN, curve([[-14, -6], [-10, -17], [0, -20.6], [10, -17], [14, -6], [0, -4]], true), 0).line(curve([[-14.6, -5], [-10, -17], [0, -20.6], [10, -17], [14.6, -5]]), 2.2)
    for (const x of [-5, 0, 5]) q.line(curve([[x, -20], [x + 3, -24.4], [x + 8, -24.6]]), 1.5, C.white)
  }
  const old: Face = { skin: TAN, hair: '#e9e2d2', more: beard }
  if (!seen) {
    // A cup in one hand, a hammer in the other, and both eyes on the road.
    p.inside(rect(14, -190, 116, 170, 0), () => p.at(66, 20, () => {
      sleeve(p, KNIT, [[-13, -118, 7], [-30, -122, 6.2], [-29, -142, 5]], TAN)
      hammer(-29, -142, -0.2)
      fist(p, -29, -143, TAN)
      trunk()
      facing(p, -1, -142, { ...old, top: beret, eyes: 'half', mouth: 'calm' }, { at: [-6, 0], turn: -0.04 })
    }))
    p.at(48, -4, () => fence(p))
    p.shape(C.white, curve([[82, -114], [96, -114], [94, -102], [84, -102]], true, 3), 1.7).lines([curve([[87, -119], [84, -124], [88, -129]]),
      curve([[92, -118], [90, -123], [93, -127]])], 1.5, C.white)
    return sleeve(p, KNIT, [[80, -98, 7], [102, -86, 6.2], [98, -106, 5]], TAN)
  }
  dust(p, 104, 1, 1)
  p.at(60, 0, () => {
    trunk()
    facing(p, 2, -143, { ...old, top: bald, brows: 'up', eyes: 'wide', mouth: 'gape' }, { at: [-4, 0], turn: 0.06 })
  }, 0.1)
  p.at(56, -177, () => p.at(0, 17, () => beret(p)), -0.42, 0.8)
  // The nails.
  for (const [x, y, a] of [[40, -86, -0.9], [36, -108, -0.4], [100, -128, 0.5], [118, -112, 1], [34, -62, -1.5], [92, -124, 0.1], [112, -136, 0.8]] as const) {
    p.at(x, y, () => p.line([[0, 4], [0, -4]], 2.2, C.dark).line([[-2.6, -4.6], [2.6, -4.6]], 2.2, C.dark), a)
  }
  p.at(104, -2, () => p.at(-56, 0, () => fence(p, false)), 0.24)
  sleeve(p, KNIT, [[84, -110, 7], [104, -106, 6.2], [106, -92, 5]], TAN)
  sleeve(p, KNIT, [[58, -112, 7], [60, -92, 6.4], [78, -88, 5]], TAN)
}

/** Phong Nha: noon, soup on the stove. How tall he was is written on the door. */
const door2: Scene = (seen) => (p) => {
  p.shape('#a9c9c0', [[-54, -194], [-53, -100], [-55, -6], [124, -6], [122, -100], [123, -194]], 2.2)
  for (const [x, y, w] of [[-46, -30, 22], [-50, -62, 12]] as const) p.line([[x, y], [x + w * 0.6, y - 1]], 1.4, '#7fa89f').line([[x + 4, y + 5], [x + w, y + 4]], 1.4, '#7fa89f')
  p.wash([[0, '#5a4636'], [0.7, '#8a6a48'], [1, '#b38b5a']], rect(10, -172, 92, 166, 0))
  for (const x of [0, 101]) solid(p, '#b98a55', rect(x, -180, 12, 176, 0), 3, 2.2)
  solid(p, '#b98a55', rect(-8, -186, 130, 14, 1), 3, 2.3)
  for (const [y, words] of [[-112, 'lớp 1'], [-134, 'lớp 5'], [-154, 'lớp 9'], [-166, 'lớp 12']] as const) p.line([[-1, y], [8, y]], 2).text(words, -20, y, 9.4, '#3d5a55')
  // Reed, tied on in the autumn after the flood.
  const reed = curve([
    [-66, -186], [-58, -214], [-50, -228], [118, -228], [122, -210], [127, -184], [112, -189], [92, -183], [70, -189], [46, -183], [22, -189], [0, -183], [-24, -189], [-46, -183],
  ], true, 4)
  solid(p, '#c4a063', reed, 5, 2.4)
  p.inside(reed, () => {
    for (let i = 0; i < 32; i++) p.line([[-60 + i * 6, -226 + ((i * 7) % 12)], [-64 + i * 6.3, -190 - ((i * 5) % 9)]], 1.2, i % 3 ? '#8d6d3c' : '#dcc088')
  })
  p.line(reed, 2.4, C.black, true)
  rod(p, [[-54, -216], [120, -216]], 1.8, C.ochre, 1.8)
  solid(p, C.grey, rect(-62, -7, 188, 7, 1), 3, 2.1)
  banana(p, -70, -4)
  bulb(p, 46, -160)
  p.at(seen ? 91 : 85, 0, () => mother(p, seen))
  peeled(p, 110, -1)
  p.at(seen ? 51 : 46, 0, () => grandmother(p, seen))
  if (seen) {
    p.fill('#22301f55', oval(-8, -1, 22, 4), 0)
    p.at(-7, -84, () => dog(p, true), 1.12, 0.86)
  } else p.at(-6, 0, () => dog(p, false))
}
const banana = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  const blade = (pts: Path, rib: Path, colour: string): void => {
    solid(p, colour, curve(pts, true), 3, 2)
    p.line(curve(rib), 1.6, blend(colour, C.white, 0.4))
  }
  blade([[2, -86], [-12, -118], [-34, -134], [-50, -124], [-53, -104], [-38, -110], [-20, -103]], [[2, -88], [-20, -114], [-47, -116]], C.leaf)
  blade([[4, -88], [8, -116], [20, -136], [31, -132], [29, -110], [18, -96]], [[4, -90], [14, -114], [27, -128]], C.leaf)
  solid(p, '#8fa35c', curve([[-9, 2], [-7, -40], [-4, -92], [8, -92], [9, -40], [11, 2]], true, 4), 4, 2.2)
  p.line(curve([[-6, -10], [2, -40], [4, -88]]), 1.4)
  blade([[0, -88], [-14, -130], [-22, -170], [-12, -188], [2, -172], [8, -132], [6, -92]], [[2, -92], [-4, -132], [-12, -180]], C.green)
})
const FLESH = '#f6dfe2'
const PEEL = '#b4647c'
/** A red onion without its coat, or half out of it. */
const onion = (p: Print, x: number, y: number, turn = 0, size = 1, half = false): void => void p.at(x, y, () => {
  const ball = curve([[0, -14.6], [2, -9.4], [7.6, -6], [10, 0], [7, 7], [1.6, 9.4], [-4, 8.8], [-9, 4.6], [-9.8, -1.6], [-6.6, -6.4], [-2, -9.4]], true, 4)
  p.fill(FLESH, ball)
  p.inside(ball, () => {
    p.lines([curve([[0, -10], [5, -4], [5.4, 3], [2, 9]]), curve([[0, -10], [-1.4, -2], [-0.6, 9]]), curve([[0, -10], [-6, -4], [-6.4, 3], [-3, 9]])], 1.4, '#c98199')
    if (half) p.shape(PEEL, curve([[-12, -3], [-7, 0.6], [-3, -2], [1, 1.6], [5, -1], [12, 1.4], [10, 14], [-12, 14]], true, 4), 1.5).line(curve([[-5, 1], [-5.4, 6], [-2, 10]]), 1.1).line(curve([[4, 1], [4.4, 6], [2, 10]]), 1.1)
  })
  p.line(ball, 1.9, C.black, true)
}, turn, size)
/** What is peeled already, and what it wore. */
const peeled = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  for (const [u, v, t] of [[-9, -10, -0.5], [9, -10.4, 0.6], [0, -12, 0.1], [-4.6, -18.6, -0.2], [5.4, -18, 0.9]] as const) onion(p, u, v, t, 0.62)
  solid(p, C.white, curve([[-17, -11], [0, -9], [17, -11], [13, -2], [8, 0], [-8, 0], [-13, -2]], true, 5), 3, 2.1)
  p.line(curve([[-17, -11], [0, -8.8], [17, -11]]), 2.8, C.blue)
  // One coat is still hanging over the edge.
  const coat = curve([[-12, -11], [-13.4, -5], [-9, -1.6], [-11.6, 2.6]])
  p.line(coat, 5.4).line(coat, 2.7, PEEL)
})
const mother = (p: Print, seen: boolean): void => {
  const MOSS = '#7d9460'
  for (const s of [-1, 1] as const) slipper(p, s * 8, 0, s, TAN, C.blue)
  solid(p, '#3f3a3c', curve([[-15, -70], [15, -70], [17, -40], [17, -9], [4, -9], [1, -46], [-2, -9], [-16, -9], [-16, -40]], true, 4), 4, 2.3)
  const blouse = curve([[-14, -119], [0, -122], [14, -119], [19, -100], [20, -60], [0, -56], [-19, -60], [-19, -100]], true)
  solid(p, MOSS, blouse, 4, 2.4)
  p.shape(C.white, curve([[-11, -92], [11, -92], [15, -56], [0, -50], [-15, -56]], true, 4), 1.9).line([[-18, -91], [18, -91]], 2.6, C.white).shape(C.red, rect(-6, -76, 12, 10, 2), 1.4)
  const face: Face = { skin: TAN, hair: '#4a4038', top: parted('#4a4038', -3), wears: 'bun', brows: 'soft', ...(seen ? { eyes: 'shut', mouth: 'laugh' } : { mouth: 'smile' }) }
  facing(p, 0, -138, face, { at: [-5, 0], turn: seen ? -0.12 : -0.05 })
  // It is only the onions. One has to see that she has some.
  const [hx, hy] = seen ? [25, -74] : [24, -84]
  p.at(hx, hy, () => {
    p.at(0, 0, () => {
      rod(p, [[1, -1.6], [-5.4, 8.6]], 2, C.brown, 1.7)
      p.shape(SILVER, curve([[2.4, -1], [6, -10], [14.6, -20.4], [14, -11], [8.4, 1.6]], true, 4), 1.8).line([[6.6, -4], [11.6, -14]], 1.2, C.white)
    }, seen ? -0.16 : 0.42)
    // All in one piece, that is a question of honour.
    p.line(curve([[2, 17], [8, 21], [5, 26], [0, 29], [4, 34]]), 6).line(curve([[2, 17], [8, 21], [5, 26], [0, 29], [4, 34]]), 3, PEEL)
    onion(p, 1.6, 10, 0.12, 0.98, true)
  }, seen ? 0.1 : -0.06)
  sleeve(p, MOSS, seen ? [[13, -114, 7], [25, -96, 6.4], [25, -76, 5]] : [[13, -114, 7], [27, -101, 6.4], [24, -86, 5]], TAN)
  if (seen) {
    p.shape('#bfe3ea', curve([[5, -137.6], [7.1, -133.2], [5, -131], [2.9, -133.2]], true, 4), 1.2)
    return wave(p, MOSS, [[-13, -114, 7], [-25, -128, 6.2], [-20, -152, 4.8]], 0, TAN)
  }
  arm(p, MOSS, [[-13, -114, 7], [-22, -92, 6.2], [-6, -78, 5]], TAN)
}
/** Ninety-one. She can perfectly well stand without the stick. */
const grandmother = (p: Print, seen: boolean): void => {
  const VELVET = '#7d3f4a'
  for (const s of [-1, 1] as const) slipper(p, s * 7, 0, s, TAN, C.dark)
  solid(p, '#3f3a3c', curve([[-12, -48], [13, -48], [15, -8], [4, -8], [1, -30], [-2, -8], [-13, -8]], true, 4), 3, 2.2)
  const stick = (x: number, y: number, turn: number): void => void p.at(x, y, () => rod(p, curve([[0, 0], [0, -76], [4, -84], [11, -83], [13, -76]]), 1.9, C.ochre), turn)
  if (seen) wave(p, VELVET, [[11, -86, 6.6], [23, -92, 5.6], [25, -108, 4.6]], 0.2, TAN)
  else stick(-24, 0, 0)
  solid(p, VELVET, curve([[-13, -92], [0, -95], [12, -92], [18, -70], [19, -38], [0, -33], [-18, -38], [-19, -66]], true), 4, 2.4)
  p.line([[-3, -93], [-4, -35]], 1.4)
  for (const y of [-80, -66, -52]) p.dot(-0.4, y, 1.7, C.yellow)
  const scarf = (q: Print): void => {
    solid(q, '#c9a45c', curve([[-16, 10], [-19, -6], [-12, -20], [0, -24], [12, -20], [19, -6], [16, 10], [9, 18], [13, 6], [12, -5], [0, -11], [-12, -5], [-13, 6], [-9, 18]], true), 3, 2)
    q.shape('#c9a45c', curve([[-3, 17], [-12, 27], [-4, 28], [0, 21], [5, 28], [12, 25], [3, 17]], true, 4), 1.7).line(curve([[-9, -15], [0, -18.6], [9, -15]]), 1.4, C.brick)
  }
  const wrinkles = (q: Print): void => void q.line(curve([[2, 5], [4, 8], [2, 11]]), 1.1).line(curve([[8.4, -1], [11, 0]]), 1.1).line(curve([[8.4, 1], [10.6, 2.4]]), 1.1)
  if (seen) {
    stick(-2, -146, -0.75)
    wave(p, VELVET, [[-12, -86, 6.6], [-22, -99, 5.6], [-21, -117, 4.6]], -0.04, TAN)
  }
  const nan: Face = { skin: TAN, hair: C.white, top: scarf, more: wrinkles, brows: 'soft', eyes: seen ? 'laugh' : 'open', mouth: seen ? 'laugh' : 'smile' }
  facing(p, -3, -107, nan, { at: [-4, 1], turn: seen ? -0.08 : -0.1, size: 0.96 })
  if (!seen) sleeve(p, VELVET, [[-11, -86, 6.6], [-20, -67, 6], [-24, -80, 4.8]], TAN)
}
/** He heard the engine three bends ago. */
const dog = (p: Print, seen: boolean): void => {
  const FUR = '#d99a4e'
  const dark = blend(FUR, C.black, 0.22)
  const leg = (pts: readonly Joint[], colour: string = FUR): void => void p.shape(colour, limb(pts, true), 2)
  const wag = curve(seen ? [[20, -22], [30, -32], [40, -34], [42, -24], [34, -26], [22, -14]] : [[12, -14], [26, -16], [32, -30], [24, -40], [18, -34], [23, -26], [10, -22]], true)
  p.shape(FUR, wag, 2)
  if (seen) {
    leg([[20, -12, 6], [38, -4, 4.6], [52, -6, 3.6]], dark)
    leg([[-20, -10, 6], [-34, 6, 4.4], [-48, 6, 3.6]], dark)
    solid(p, FUR, curve([[-26, -24], [-8, -28], [16, -27], [28, -18], [24, -4], [4, -4], [-14, 0], [-28, -4]], true), 4, 2.3)
    leg([[22, -10, 7], [34, 10, 5], [48, 18, 3.8]])
    leg([[-20, -8, 6.4], [-28, 14, 4.6], [-40, 22, 3.8]])
  } else {
    p.lines([curve([[36, -38], [40, -30], [38, -22]]), curve([[43, -40], [47, -30], [44, -20]])], 1.6)
    leg([[-2, -30, 6], [-5, -14, 4.6], [-6, -3, 4]], dark)
    solid(p, FUR, curve([[-12, -54], [4, -55], [14, -36], [20, -14], [17, -1], [0, -1], [-6, -14], [-14, -32]], true), 4, 2.3)
    p.line(curve([[2, -2], [1, -14], [8, -22], [16, -16]]), 1.7)
    p.shape(FUR, oval(5, -2, 9, 4), 1.9)
    leg([[-9, -32, 6.4], [-13, -14, 4.8], [-14, -3, 4.2]])
    p.fill(C.white, curve([[-13, -48], [-6, -46], [-8, -30], [-13, -30]], true, 4), 0)
  }
  p.at(seen ? -34 : -8, seen ? -30 : -65, () => {
    p.shape(FUR, curve([[8, -8], [12, -28], [2, -21], [-2, -12]], true, 5), 2)
    solid(p, FUR, curve([[14, -6], [6, -16], [-8, -15], [-15, -6], [-25, -3], [-28, 4], [-22, 9], [-12, 12], [4, 13], [14, 6]], true), 3, 2.2)
    p.fill(C.white, curve([[-25, 3], [-16, 1], [-8, 8], [-14, 11], [-22, 8]], true, 4), 0)
    p.shape(C.brick, curve([[-24, 6], [-11, 6], [-13, 14], [-21, 12]], true, 4), 1.6).shape(C.pink, curve([[-21, 9], [-14, 9], [-15, 21], [-22, 19]], true, 4), 1.5)
    p.shape(FUR, curve([[-2, -13], [-6, -31], [-13, -23], [-12, -11]], true, 5), 2).dot(-26.6, -1.6, 3.2)
    if (seen) p.line(curve([[-15, -4], [-11, -7.6], [-7, -4]]), 2)
    else p.dot(-10, -4.6, 2.3)
    p.line([[7, 13], [-3, 12.6]], 4.4, C.red)
  }, seen ? -0.5 : 0.1)
}

// Ninh Bình ---------------------------------------------------------------------------------------

const STONES = ['#c1baa8', '#aaa493', '#cfc7b2', '#b5ad99', '#a09b8c', '#c6b999']
/** Limestone as it comes out of the hill behind the house, no two pieces alike. */
const stonework = (p: Print, x0: number, x1: number, top: number): void => {
  const wall = rect(x0, top, x1 - x0, -top - 4, 1)
  p.fill('#868072', wall)
  p.inside(wall, () => {
    for (let y = -4, row = 0; y > top; row++) {
      const h = 14 + ((row * 7) % 8)
      for (let x = x0 - ((row * 13) % 19), i = 0; x < x1; i++) {
        const [w, k] = [18 + ((i * 29 + row * 17) % 19), (i * 5 + row * 3) % 6]
        const [a, b] = [1 + (k % 3), 1 + ((k + row) % 3)]
        const [l, r, up, low] = [x + 1, x + w - 1, y - h + 1, y - 1]
        p.fill(STONES[k]!, [[l, up + a + 1], [l + 3, up], [r - 3 - b, up + 0.6], [r, up + 3 + b],
          [r - 0.6, low - 2 - a], [r - 4, low], [l + 2 + b, low], [l, low - 3]], 0)
        if (k % 3 === 1) p.line([[x + 6, y - h + 4.4], [x + w * 0.55, y - h + 4]], 1.2, '#e2dac4')
        x += w
      }
      y -= h
    }
  })
  p.line(wall, 2.3, C.black, true)
}
const jamb = (s: -1 | 1, give: number): readonly Pt[] =>
  curve([[38 + s * 30, -4], [38 + s * (30 + give * 0.8), -34], [38 + s * (30 + give), -70], [38 + s * (30 + give * 0.6), -112], [38 + s * 30, -156]], false, 5)
/** The way in, with bricks round it. The wall has stood for a hundred years, and gives a little when it is asked by a bear. */
const jambs = (p: Print, give: number): void => {
  for (const s of [-1, 1] as const) {
    const post = jamb(s, give)
    solid(p, '#b9674a', limb(post.map(([x, y]): Joint => [x + s * 6, y, 6.4])), 2.4, 2.2)
    for (let i = 2; i < post.length - 1; i += 2) p.line([[post[i]![0] + s * 0.6, post[i]![1]], [post[i]![0] + s * 12, post[i]![1] - (i % 4 ? 1 : -1)]], 1.4)
  }
}
const opening = (p: Print, give: number): void => void p.wash([[0, '#a8662f'], [0.45, '#e3a24c'], [1, '#f7d68e']],
  [...jamb(-1, give), ...[...jamb(1, give)].reverse()])
const ROSE = '#a14a5a'
/** Knitted by herself. Everybody gets one, whether the head is cold or not. */
const knitted = (q: Print): void => {
  for (const s of [-1, 1]) q.shape(C.white, curve([[s * 11, -10], [s * 17, -6], [s * 16, 4], [s * 12.6, 1]], true, 4), 1.4)
  const hat = curve([[-17, -6], [-18, -15], [-11, -25], [0, -28], [11, -25], [18, -15], [17, -6], [0, -10]], true)
  solid(q, ROSE, hat, 3, 2.1)
  q.inside(hat, () => { for (const x of [-11, -5, 1, 7, 13]) q.line(curve([[x * 0.5, -29], [x, -18], [x * 1.1, -8]]), 1.2, '#7c3443') })
  q.line(curve([[-17, -7], [-8, -10.4], [0, -11.4], [8, -10.4], [17, -7]]), 6.6)
    .line(curve([[-16.6, -7], [-8, -10.4], [0, -11.4], [8, -10.4], [16.6, -7]]), 3.8, '#ecdcc0')
  q.shape(C.yellow, oval(9, -18, 3), 1.2)
}
const JACKET = '#8a5a3a'
const PINK = '#f0a3a8'
/** She has heard about the bear on the telephone. She thought it was a manner of speaking. */
const nana = (p: Print): void => {
  for (const s of [-1, 1] as const) slipper(p, s * 7, 0, s, TAN, C.dark)
  solid(p, '#38322f', curve([[-13, -50], [13, -50], [16, -8], [4, -8], [1, -32], [-2, -8], [-15, -8]], true, 4), 3, 2.2)
  for (const s of [-1, 1]) wave(p, JACKET, [[s * 11, -94, 6.8], [s * 34, -93, 6.2], [s * 52, -110, 5]], s * 0.62, TAN)
  const coat = curve([[-12, -101], [0, -104], [12, -101], [19, -82], [20, -44], [0, -39], [-20, -44], [-19, -82]], true)
  solid(p, JACKET, coat, 4, 2.4)
  p.inside(coat, () => { for (const x of [-13, 8, 15]) p.line(curve([[x * 0.8, -102], [x, -74], [x * 1.1, -40]]), 1.3, '#5f3b25') })
  p.line(curve([[-1, -103], [-2, -74], [-2, -40]]), 1.5)
  for (const y of [-90, -76, -62]) p.line([[-6, y], [3, y - 0.6]], 2.2, C.dark).dot(3, y - 0.6, 1.8, C.dark)
  // Eighty-one years, most of them spent laughing, and one tooth to show for it.
  const years = (q: Print): void => void q.lines([
    curve([[2.6, 6.4], [4.6, 9], [4, 12.4]]), curve([[-11, 6.4], [-12.4, 8.6], [-11.8, 11]]), curve([[-5, 2.4], [-7.4, 3.4], [-10, 2.6]]),
    curve([[1.6, 2.2], [3.8, 3.2], [6.2, 2.2]]), [[7.4, -0.4], [10, -1.6]], [[7.4, 1.6], [10.2, 1.8]], [[-13.4, -0.6], [-11.6, 0.2]],
  ], 1.05)
  facing(p, 0, -118, { skin: TAN, hair: C.white, top: knitted, brows: 'up', eyes: 'laugh', mouth: 'laugh', more: years }, { at: [-4, 0], turn: -0.08 })
  p.at(0, -118, () => p.line([[-3.6, 8.8], [-3.6, 11.4]], 2, C.brick), -0.08)
}
/** A pot of peach blossom, as high as her shoulder. */
const potted = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.line(curve([[0, -30], [-3, -60], [3, -92], [0, -120]]), 6).line(curve([[0, -30], [-3, -60], [3, -92], [0, -120]]), 3, PEACH.wood)
  twig(p, -3, -70, -0.7, 22)
  twig(p, 5, -152, 0.26, 18)
  twig(p, -10, -150, -0.5, 15)
  cloud(p, 0, -124, 22, 31, 14, 8, 2, 4)
  solid(p, C.blue, curve([[-13, -38], [13, -38], [18, -24], [12, 0], [-12, 0], [-18, -24]], true), 4, 2.2)
  p.shape(C.blue, rect(-15, -42, 30, 6, 2), 1.9).line(curve([[-15, -20], [-6, -26], [0, -19], [7, -26], [15, -20]]), 2, C.white)
})
/** Last autumn's maize, under the roof where the mice have to jump for it. */
const maize = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  for (const [dx, turn] of [[-5, 0.3], [5, -0.3], [0, 0]] as const) p.at(dx * 0.4, 0, () => {
    solid(p, C.yellow, curve([[-3.6, 10], [-4, 24], [0, 30], [4, 24], [3.6, 10]], true, 4), 1.6, 1.6)
    p.line([[-3, 16], [3, 15]], 0.9, C.ochre).line([[-3, 21], [3, 20]], 0.9, C.ochre)
    p.shape('#e6d6a6', curve([[-4.4, 13], [-2, 0], [2, 0], [4.4, 13], [0, 9]], true, 4), 1.3)
  }, turn)
})
/** Slippers, a pair of them. */
const pair = (p: Print, x: number, size: number, colour: string): void => {
  for (const [u, up] of [[4.4, 2.6], [0, 0]] as const) p.at(x + u * size, -4 - up * Math.sqrt(size), () => {
    p.shape(C.dark, curve([[-8, -0.6], [-6, -3], [2, -3], [8, -2], [8.6, 0.4], [-7, 0.8]], true, 4), 1.4 / size)
    p.shape(colour, curve([[-1.6, -2.4], [1, -6], [5, -5.4], [9, -1.6], [8.6, 0.4], [0, 0.6]], true, 4), 1.6 / size)
  }, 0, size)
}
/** Whoever pushes, pushes with his head as well. */
const dad = (p: Print): void => {
  const TROUSERS = '#3c4f63'
  const strain: Face = {
    top: (q) => void q.shape(C.black, curve([[-15, 3], [-18, -8], [-11, -20], [4, -22], [15, -17], [13, -12], [5, -12], [-1, -7], [-2, 2], [-8, 8]], true), 1.8),
    // Clenched teeth, and quite red.
    more: (q) => {
      q.fill('#e08a72', oval(6, 5.6, 5, 4), 0)
      q.shape(C.white, curve([[6.6, 8.4], [15.8, 7], [15.4, 11.4], [8.6, 12.8]], true, 4), 1.5).line([[7.6, 10.8], [15.4, 9.4]], 1)
      for (const x of [10, 12.8]) q.line([[x - 0.3, 8.4], [x + 0.2, 12]], 1)
    },
    brows: 'cross', eyes: 'shut', mouth: 'smile',
  }
  sleeve(p, blend(C.green, C.black, 0.14), [[-16, -94, 7], [-4, -106, 6.2], [8, -118, 5]])
  for (const [hip, knee, x, y, turn] of [[-36, [-44, -34], -76, -14, 0.7], [-32, [-12, -36], -30, -7, 0]] as const) {
    p.at(x, y, () => p.shape(SHOE, curve([[-8, -6], [3, -7], [13, -2], [12, 3], [-8, 3]], true, 4), 1.8), turn)
    solid(p, TROUSERS, limb([[hip, -62, 9.6], [knee[0], knee[1], 8], [x + 1, y - 7, 6]]), 3, 2.3)
  }
  solid(p, C.green, curve([[-46, -62], [-42, -84], [-26, -102], [-8, -104], [0, -92], [-8, -74], [-24, -54], [-38, -50]], true), 4, 2.4)
  profile(p, -12, -117, strain, 0.62, 0.96)
  for (const [x, y, a] of [[-38, -124, -0.9], [-34, -136, -0.5]] as const) p.at(x, y, () =>
    p.shape('#aedbe6', curve([[0, -5], [2.8, 1], [0, 3.6], [-2.8, 1]], true, 4), 1.2), a)
  sleeve(p, C.green, [[-20, -90, 7.6], [-14, -68, 6.8], [8, -62, 5.2]])
}
/** She ought to help. In a moment. */
const mama = (p: Print): void => {
  for (const s of [-1, 1] as const) slipper(p, s * 7, 0, s)
  solid(p, C.dark, curve([[-14, -68], [14, -68], [17, -40], [16, -9], [4, -9], [1, -46], [-2, -9], [-16, -9], [-16, -40]], true, 4), 4, 2.3)
  solid(p, C.yellow, curve([[-13, -116], [0, -119], [13, -116], [18, -98], [19, -62], [0, -58], [-19, -62], [-18, -98]], true), 4, 2.4)
  p.line([[0, -118], [0, -60]], 1.4)
  facing(p, -2, -134, { top: parted(C.black, -4), wears: 'long', brows: 'up', eyes: 'laugh', mouth: 'laugh' }, { at: [-5, 1], turn: -0.16, size: 0.98 })
  sleeve(p, C.yellow, [[12, -110, 7], [23, -90, 6.2], [8, -81, 5]])
  sleeve(p, C.yellow, [[-13, -110, 7], [-24, -92, 6.2], [-8, -84, 5]])
}
/** Too much bear for one door. Behind it somebody has it by the neck, and will not let go. */
const stuck = (p: Print): void => {
  // Nana: a hat, an eye, and all her strength.
  p.at(61, -140, () => {
    p.shape(TAN, curve([[-14, -8], [-14, 4], [-9, 14], [0, 17], [9, 14], [14, 4], [14, -8], [0, -14]], true), 2.2)
    p.shape(C.white, oval(4.4, -0.6, 4, 4.4), 1.4).dot(3, -0.2, 1.9)
      .line(curve([[0, -8.4], [4.6, -10.6], [9, -8.6]]), 1.9, '#9b9284').fill(C.pink, oval(7, 6, 3, 2.4), 0)
    knitted(p)
  }, 0.12)
  // As much of it as the door will take, and the bricks all round it like a belt.
  const [l, r] = [jamb(-1, 15), jamb(1, 15)]
  const belly = [...l.map(([x, y]): Pt => [x - 4, y * 0.8 - 2]), ...r.map(([x, y]): Pt => [x + 4, y * 0.8 - 2]).reverse()]
  solid(p, PINK, belly, 14, 2.5)
  p.fill('#f7c4c2', oval(38, -62, 27, 31), 0)
  jambs(p, 15)
  for (const s of [-1, 1]) {
    p.shape(PINK, oval(38 + s * 28, -22, 16, 18.6), 2.4).fill('#f9d4cd', oval(38 + s * 28, -18, 8.4, 9.4), 0)
    for (const dx of [-7.4, 0, 7.4]) p.fill('#f9d4cd', oval(38 + s * 28 + dx, -33 + Math.abs(dx) * 0.4, 2.9, 3.1), 0)
  }
  for (const s of [-1, 1]) p.shape(PINK, limb([[38 + s * 36, -101, 10.4], [38 + s * 52, -92, 10.4], [38 + s * 60, -76, 9]], true), 2.4)
  sleeve(p, JACKET, [[8, -118, 7], [18, -101, 6.4], [36, -97, 5.2]], TAN)
  sleeve(p, JACKET, [[70, -118, 7], [58, -101, 6.4], [43, -96, 5.2]], TAN)
  p.at(25, -133, () => {
    for (const s of [-1, 1]) p.shape(PINK, oval(s * 22, -20, 11), 2.2).fill('#f9cfc8', oval(s * 22, -20, 5.6), 0)
    solid(p, PINK, oval(0, 0, 29, 26), 5, 2.5)
    p.shape(C.white, oval(0, 9, 13, 9.6), 1.6).shape(C.dark, oval(0, 4.4, 4.6, 3.2), 1.2).line(curve([[-5, 12], [0, 15], [5, 12]]), 1.6)
    for (const s of [-1, 1]) p.dot(s * 13, -4, 3).dot(s * 13 + 1, -5, 1, C.white).fill(C.pink, oval(s * 20, 4, 4, 3), 0)
    p.line(curve([[-22, -13], [-20, 12], [-2, 24.6], [17, 20], [22, -13]]), 2)
    const shell = curve([[-22, -14], [-20, -29], [-6, -37], [8, -36], [19, -26], [22, -14], [0, -17]], true)
    solid(p, C.red, shell, 4, 2.3)
    p.line(curve([[-2, -37], [1, -28], [0, -18]]), 3.4, C.white)
  }, -0.16)
}
/** The one who has been asking all the time. The view is much better from here. */
const rascal = (p: Print): void => {
  for (const s of [-1, 1]) {
    p.at(s * 17, -4, () => p.shape(C.brick, curve([[-4, -3], [4, -3], [6, 4], [-6, 4]], true, 4), 1.6), s * -0.5)
    solid(p, '#4d6683', limb([[s * 5, -21, 6.4], [s * 14, -19, 5.6], [s * 16, -8, 4.6]]), 2, 2)
  }
  for (const s of [-1, 1]) wave(p, C.white, [[s * 8, -42, 5], [s * 21, -49, 4.6], [s * 26, -64, 3.8]], s * 0.26)
  const shirt = curve([[-9, -48], [0, -50], [9, -48], [12, -34], [12, -20], [0, -17], [-12, -20], [-12, -34]], true)
  solid(p, C.white, shirt, 3, 2.2)
  p.inside(shirt, () => { for (const y of [-41, -34, -27]) p.line([[-14, y], [14, y]], 2.6, C.red) })
  p.line(shirt, 2.2, C.black, true)
  const mop = (q: Print): void => void q.shape(C.black,
    curve([[-15.6, 1], [-17.4, -8], [-11, -18.6], [0, -21.6], [11, -18.6], [17.4, -8], [15.6, 1], [12, -7], [4, -10], [-6, -7.6], [-12, -5]], true), 1.8)
    .lines([curve([[-2, -20], [-4, -26], [-9, -27]]), curve([[2, -20.6], [2, -27], [-2, -30]])], 2)
  facing(p, 0, -61, { top: mop, brows: 'up', eyes: 'laugh', mouth: 'laugh' }, { at: [-3, 0], turn: -0.08, size: 0.84 })
}
/** Are we nearly there? Four of them have come a thousand kilometres, and three fit in. */
const door3: Scene = (seen) => (p) => {
  stonework(p, -62, 124, -178)
  p.shape('#3f342b', rect(-46, -126, 34, 46, 1), 2)
  for (const x of [-39, -30, -21]) p.line([[x, -126], [x, -80]], 4).line([[x, -126], [x, -80]], 1.8, '#7f9c92')
  for (const [x, w] of [[-60, 14], [-12, 14]] as const) solid(p, '#6d9489', rect(x, -128, w, 50, 1), 2, 2)
  solid(p, C.grey, rect(-64, -7, 190, 7, 1), 3, 2.1)
  opening(p, seen ? 15 : 0)
  if (!seen) jambs(p, 0)
  solid(p, C.brown, seen ? curve([[-3, -156], [-3, -168], [38, -176], [79, -168], [79, -156], [38, -164]], true, 4) : rect(-2, -170, 80, 13, 1), 3, 2.2)
  solid(p, C.brown, rect(-64, -186, 190, 10, 1), 3, 2.2)
  for (const x of [-48, -24]) maize(p, x, -176)
  eaves(p, -70, 128, -188, '#97583f')
  potted(p, 103, -6)
  if (!seen) {
    // She has put out slippers for everybody. She was told four, and one of them large.
    pair(p, -49, 1.8, '#e79aa2')
    pair(p, -21, 1.1, C.blue)
    pair(p, -2, 0.9, C.brick)
    pair(p, 12, 0.64, C.yellow)
    return void p.at(38, -7, () => nana(p))
  }
  p.at(113, 0, () => mama(p), 0, 0.96)
  stuck(p)
  dad(p)
  p.at(21, -166, () => rascal(p), -0.12)
  // Something has moved, at any rate.
  for (const [x, y, turn] of [[37, -10, 0.12], [45, -5.4, -0.3]] as const) p.at(x, y, () => solid(p, '#b9674a', rect(-6.4, -3.6, 12.8, 7.2, 1), 2, 1.9), turn)
}

const rider = (draw: (p: Print) => void, h = 214, w = 256): Figure => ({ w, h, under: 10, wheels: WHEELS, lamps: LAMPS, draw })

const door = (scene: Scene, seen: boolean, lamps: readonly Lamp[], w = 256, h = 238): Figure => ({ w, h, lamps, draw: scene(seen) })
/** What burns there: a silk lantern and the light of the whole house, or a bulb. */
const SILK: readonly Lamp[] = [{ x: 107, y: -160, r: 120, strength: 0.9, colour: '#ffb35c' }, { x: 40, y: -96, r: 150, strength: 0.85, colour: '#ffcf82' }]
const TIN: readonly (readonly Lamp[])[] = [[{ x: 14, y: -170, r: 90, strength: 0.7, colour: '#ffe2a0' }],
  [{ x: 46, y: -156, r: 90, strength: 0.7, colour: '#ffe2a0' }]]

const HEARTH: readonly Lamp[] = [{ x: 38, y: -100, r: 130, strength: 0.8, colour: '#ffcf82' }]

export const friends: Company = {
  cuts: {
    friend0: rider(friend0(false)), friend0w: rider(friend0(true)),
    friend1: rider(friend1(false)), friend1w: rider(friend1(true)), friend1r: rider(friend1r(false), 230), friend1rw: rider(friend1r(true), 230),
    friend2: rider(friend2(false), 250), friend2w: rider(friend2(true), 250), friend2r: rider(friend2r(false), 220), friend2rw: rider(friend2r(true), 220),
    door0: door(door0, false, SILK), door0b: door(door0, true, SILK),
    door1: door(door1, false, TIN[0], 268), door1b: door(door1, true, TIN[0], 268),
    door2: door(door2, false, TIN[1]), door2b: door(door2, true, TIN[1]),
    door3: door(door3, false, HEARTH), door3b: door(door3, true, [], 284, 260),
  },
}
