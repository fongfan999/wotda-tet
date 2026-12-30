import { WEAR } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Company, Figure } from './cast.ts'
import { limb, palm, solid } from './ninja.ts'

/**
 * Those who have been waiting. None of them will say so: he was only taking out the rubbish, she had a pot to watch, and the old lady was not asleep.
 */

// Faces -------------------------------------------------------------------------------------------

export type Eyes = 'open' | 'wet' | 'laugh' | 'shut' | 'half' | 'side' | 'away' | 'wink'
export type Brows = 'calm' | 'up' | 'moved' | 'work' | 'flat'
export type Mouth = 'smile' | 'still' | 'laugh' | 'oh' | 'talk' | 'flat' | 'press' | 'whistle'
/** What a face does just now. `look` is how far it is turned: that far everything in it slides across the head. `limp` is for hair that has lost hope. */
export interface Mood { eyes?: Eyes; brows?: Brows; mouth?: Mouth; look?: Pt; tilt?: number; limp?: boolean }

/** The right brow; the left one is its mirror. */
const BROWS: Record<Brows, Path> = {
  calm: [[2.8, -6.2], [6.6, -7.8], [10.6, -6]], up: [[2.6, -8.6], [6.8, -10.4], [10.8, -7.4]], moved: [[2.6, -9.2], [6.8, -7.8], [10.8, -4.8]],
  work: [[2.6, -4.4], [6.6, -6.6], [10.8, -7.4]], flat: [[2.6, -6.4], [6.6, -6.8], [10.8, -6.2]],
}
const MOUTHS: Partial<Record<Mouth, Path>> = {
  smile: [[-7, 7.8], [-3.8, 10.8], [0, 11.8], [3.8, 10.8], [7, 7.8]], still: [[-5.8, 8.6], [-3.4, 10.7], [-0.2, 11.4], [3, 10.6], [6, 8.2]],
    flat: [[-4.4, 10.4], [0, 10], [4.4, 10.4]], press: [[-4.8, 10.2], [-1.6, 11], [1.8, 9.6], [5, 10.6]],
}

/** Eyes, brows, nose and mouth of somebody who has turned to us. */
export function features(p: Print, { eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0] }: Mood, brow: string): void {
  p.at(look[0], look[1], () => {
    for (const s of [-1, 1]) {
      const x = s * 6.4
      if (eyes === 'open' || (eyes === 'wink' && s > 0)) p.dot(x, 0, 2.2)
      if (eyes === 'wet') p.dot(x, 0, 2.6).dot(x + 0.8, -0.9, 0.85, C.white).line(curve([[x + s * -0.6, 4], [x + s * 2.4, 3.8], [x + s * 4.4, 2.2]]), 1.1)
      if (eyes === 'laugh') p.line(curve([[x - 3.8, 1.2], [x, -2.6], [x + 3.8, 1.2]]), 2.2)
      if (eyes === 'shut' || (eyes === 'wink' && s < 0)) p.line(curve([[x - 3.6, -0.8], [x, 1.6], [x + 3.6, -0.8]]), 2)
      if (eyes === 'half') p.dot(x, 0.4, 2.2).line([[x - 3.4, -1.4], [x + 3.4, -1.4]], 1.9)
      if (eyes === 'side') p.shape(C.white, oval(x, 0, 3.9, 3.7), 1.4).dot(x + 1.9, 0, 1.9)
      if (eyes === 'away') p.shape(C.white, oval(x, 0, 3.9, 3.9), 1.4).dot(x - 1.5, -1.5, 2)
      p.line(curve(BROWS[brows].map(([a, b]): Pt => [a * s, b])), 2.3, brow)
    }
    p.line(curve([[-1.4, 3.6], [0.8, 5.4], [2.4, 3.6]]), 1.4)
    if (mouth === 'laugh') p.shape(C.brick, curve([[-7.2, 7.8], [0, 9], [7.2, 7.8], [5, 13.6], [0, 15.2], [-5, 13.6]], true, 4), 1.7).line([[-4.8, 9.3], [4.8, 9.3]], 1.9, C.white)
    else if (mouth === 'oh') p.shape(C.brick, oval(0.4, 10.8, 2.7, 3.1), 1.6)
    else if (mouth === 'whistle') p.shape(C.brick, oval(1, 10.6, 1.5, 1.7), 1.9)
    else if (mouth === 'talk') p.shape(C.brick, curve([[-4.8, 9.2], [0, 8.6], [4.8, 9.2], [2.6, 12.6], [-2.6, 12.6]], true, 4), 1.6)
    else p.line(curve(MOUTHS[mouth] ?? MOUTHS.smile!), 2)
  })
}

// Dad ---------------------------------------------------------------------------------------------

export const COAT = '#7b8b93'
/** One ball of wool: his jumper, her sleeves. */
export const JUMPER = '#d69c3f'
export const SLACKS = '#62574b'
export const GREY = '#b5ada0'
export const BROW = '#6d645b'

export const cowlick: readonly Path[] = [curve([[-3, -19], [-5, -25], [-10, -26.6]]), curve([[0, -19.6], [-0.6, -25.6], [-4.6, -29]])]

/** His head, turned to us. It is long and thin, and the ears have gone on growing. */
export const dadHead = (p: Print, x: number, y: number, mood: Mood = {}): void => {
  const dx = mood.look?.[0] ?? 0
  p.at(x, y, () => {
    p.lines(cowlick, 1.8)
    for (const s of [-1, 1]) if (s * dx < 3.4) p.shape(C.skin, oval(s * 14.6 - dx * 0.2, 2.4, 4.2, 6.2), 1.8)
      .line(curve([[s * 15.4 - dx * 0.2, -0.6], [s * 13.6 - dx * 0.2, 2], [s * 15 - dx * 0.2, 4.6]]), 1.1)
    const face = curve([[-12.6, -9], [-13.4, 1], [-11, 10.6], [-6, 17.4], [0, 19.4], [6, 17.4], [11, 10.6], [13.4, 1], [12.6, -9], [7, -16.6], [-7, -16.6]], true)
    p.fill(C.skin, face).inside(face, () => { for (const s of [-1, 1]) p.fill(C.pink, oval(s * 8.2 + dx, 6.4 + (mood.look?.[1] ?? 0), 2.8, 2.4), 0) })
      .line(face, 2.3, C.black, true)
    p.shape(GREY, curve([[-14.6, 1], [-15, -9], [-10.4, -18.4], [0, -21.6], [10.4, -18.4], [15, -9], [14.6, 1], [12.2, -4], [11.4, -10], [7, -15.4], [1.4, -14], [-3, -15.4],
      [-7.6, -15], [-11.4, -10], [-12.2, -4]], true), 1.8)
    p.lines([curve([[-8, -17], [-3, -19], [3, -19]]), curve([[3, -16.4], [7, -17.8], [10.4, -15]])], 1.1)
    features(p, mood, BROW)
    p.at(dx, mood.look?.[1] ?? 0, () => p.lines([curve([[-4.4, 5.6], [-7, 8.4], [-7.2, 11.4]]), curve([[5, 5.6], [7.6, 8.4], [7.8, 11.4]])], 1.1))
  }, mood.tilt ?? 0)
}

/** The same from the side. You have that nose from him. */
export const dadSide = (p: Print, x: number, y: number, mood: Mood = {}): void => {
  const { eyes = 'open', brows = 'calm', mouth = 'still' } = mood
  p.at(x, y, () => {
    p.lines(cowlick, 1.8)
    const open = mouth === 'oh' ? 4.6 : mouth === 'laugh' ? 5.4 : 0
    const chin: Path = open ? [[16.4, 7.2], [15, 8.4], [16.2 - open, 8.6 + open * 0.3], [15 - open * 0.2, 9 + open], [15.6 - open * 0.2, 11 + open],
      [14.2 - open * 0.3, 15.4 + open * 0.6]] : [[16, 8.6], [14.6, 14.4]]
    const face = curve([[-11, -10], [-4, -18], [7, -18.4], [13, -13], [14.4, -5], [20.4, 2], [15.6, 4.6], ...chin, [9, 18.6 + open * 0.4], [1, 17], [-7, 9]], true)
    if (open) p.fill(C.brick, curve([[15.4, 7], [9, 8.4], [9.6, 12 + open * 0.4], [14 - open * 0.2, 10.6 + open]], true, 4), 0)
    p.shape(C.skin, face, 2.3).fill(C.pink, oval(6.6, 6.2, 3.4, 2.8), 0)
    p.shape(GREY, curve([[-6, 10], [-12, 6], [-15, -5], [-12, -15.4], [-4, -20.6], [5, -21], [10.6, -17], [5, -17], [0.6, -12.6], [1.4, -3], [-2, -3], [-4, 3]], true), 1.8)
    p.lines([curve([[-10, -12], [-5, -16.6], [1, -18.4]]), curve([[-11.6, -5], [-8, -10.6], [-2.6, -13.4]])], 1.1)
    p.shape(C.skin, oval(-1.6, 2.6, 4.4, 6), 1.8).line(curve([[-2.6, -0.4], [0.4, 2], [-1.8, 5]]), 1.1)
    if (eyes === 'laugh') p.line(curve([[6.4, -0.6], [9.6, -4], [12.8, -1]]), 2.1)
    else if (eyes === 'shut') p.line(curve([[6.6, -2.6], [9.8, -0.6], [12.6, -2.8]]), 2)
    else p.dot(10, -2.4, 2.2)
    const lift = brows === 'up' ? -3 : brows === 'work' ? 0.6 : 0
    p.line(curve(brows === 'moved' ? [[5.4, -6.6], [9.4, -8.6], [13, -10]] : [[5.4, -7 + lift], [9.6, -8.8 + lift], [13.4, -7.2 + lift]]), 2.4, BROW)
    p.lines([[[4.6, -3], [2.6, -4.4]], [[4.6, -1], [2.4, -0.6]]], 1.1)
    if (mouth === 'smile') p.line(curve([[7.4, 7], [8.8, 10], [11.6, 11.2], [14.4, 10.4]]), 2).line(curve([[6.6, 5.6], [5.6, 7], [5.8, 8.6]]), 1.1)
    else {
      p.line(curve([[11.4, 5], [8.6, 7.4], [8.2, 10.6]]), 1.1)
      if (!open) p.line(curve([[10.4, 11], [13, 10.2], [15.8, 10.2]]), 2)
    }
  }, mood.tilt ?? 0)
}

/**
 * A foot in a sock, in a plastic sandal of some colour or in a honeycomb slipper: the winter of the whole north.
 * Dad went out in the dark and took one of hers. She came out after him and took what was left. Neither has noticed, for neither was waiting.
 */
export const foot = (p: Print, x: number, y: number, turn: number, sock: string, shoe: string, size = 1): void => {
  p.at(x, y, () => {
    p.shape(sock, curve([[-6, -20], [5, -20], [6, -9.6], [13, -7.4], [18, -4.6], [16.6, -1], [-6.6, -1], [-7.4, -6]], true, 4), 1.7)
    if (shoe === COMB) {
      p.shape(COMB, curve([[1.6, -8.6], [6, -11.4], [13, -9.4], [19.6, -5], [20.4, -0.4], [-7.4, 0.6], [-7.8, -2.6], [1, -2.8]], true, 4), 1.8)
      for (const [a, b] of [[7, -8], [11.4, -6.8], [8, -4.2], [12.4, -3.2], [16, -4.6]]) p.dot(a!, b!, 0.9, C.dark)
    } else {
      p.line([[-8, 0], [18, 0]], 4.6).line([[-7.4, -0.2], [17.4, -0.2]], 2.5, shoe)
      p.line(curve([[1.6, -1], [6.6, -9.6], [12, -1]]), 4).line(curve([[1.6, -1], [6.6, -9.6], [12, -1]]), 2.2, shoe)
    }
  }, turn, size)
}
const COMB: string = C.paper
const HERS: string = C.blue

export type Joint = readonly [x: number, y: number, r: number]
/** An elbow or a knee: rounded, or the outline would trip over itself there. */
export const bend = (a: Pt, b: Pt, c: Pt, [u, v, w]: Joint): Joint[] => {
  const beside = (q: Pt): Joint => {
    const d = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1
    const k = Math.min(v * 0.9, d * 0.45) / d
    return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k, v]
  }
  return [[a[0], a[1], u], beside(a), beside(c), [c[0], c[1], w]]
}
/** Where the ankle goes when a foot stands at `x`, `up` above the ground, and turns on its toes (down) or on its heel (up). */
export const ankle = (x: number, up: number, turn: number, long: number): Pt => [x, -up - Math.max(0, Math.sin(turn)) * long]
export const dadLeg = (p: Print, hip: Pt, knee: Pt, x: number, shoe: string, turn = 0, up = 0): void => {
  const [ax, ay] = ankle(x, up, turn, 19)
  foot(p, ax, ay, turn, C.brown, shoe)
  solid(p, SLACKS, limb(bend(hip, knee, [ax + Math.sin(turn) * 17, ay - Math.cos(turn) * 17], [9, 7.8, 7.6])), 3)
}

export const fist = (p: Print, x: number, y: number, r = 5): void => void p.shape(C.skin,
  curve([[x - r, y], [x - r * 0.6, y - r * 0.84], [x + r * 0.5, y - r * 0.9], [x + r * 1.04, y - r * 0.1], [x + r * 0.6, y + r * 0.86], [x - r * 0.5, y + r * 0.9]], true, 4), 1.7)
/** A sleeve from shoulder to wrist, and the hand looking out of it. */
export const arm = (p: Print, colour: string, a: Pt, b: Pt, c: Pt, hand: 'fist' | 'none' = 'fist', thick = 7.4): void => {
  const d = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
  if (hand === 'fist') fist(p, c[0] + ((c[0] - b[0]) / d) * 4, c[1] + ((c[1] - b[1]) / d) * 4)
  solid(p, colour, limb(bend(a, b, c, [thick, thick * 0.94, thick * 0.86])), 2.6, 2.2)
}

/** Jumper, collar and the jacket he was married in, from the front. Origin at the hip. */
export const dadTrunk = (p: Print): void => {
  p.shape(JUMPER, curve([[-9, -50], [9, -50], [11, -24], [10, 5], [-10, 5], [-11, -24]], true), 1.9)
  p.lines([[[-6, 0], [-6, 5]], [[-1, 0.6], [-1, 5.6]], [[4, 0.4], [4, 5.4]]], 1.1)
  p.shape(C.white, curve([[-7, -53], [0, -39], [7, -53], [4, -55], [-4, -55]], true, 3), 1.7).shape(C.skin, curve([[-4.4, -56], [0, -45.6], [4.4, -56]], true, 3), 1.4)
  for (const s of [-1, 1]) {
    const half = curve([[s * 5.4, -53], [s * 13, -50.4], [s * 17.4, -44], [s * 18, -26], [s * 19.6, 7], [s * 12, 9.4], [s * 5.6, 8], [s * 6.8, -14], [s * 2.6, -31]], true)
    solid(p, COAT, half, 3.4, 2.4)
    p.line(curve([[s * 5.4, -53], [s * 11.6, -45], [s * 8.6, -40], [s * 10.6, -37.6], [s * 3, -29]]), 1.5)
  }
  p.line([[-16, -7], [-9, -6.4]], 1.6).line([[9.6, -6.4], [16.4, -7]], 1.6).dot(-4.4, -19, 1.4)
}

/** What nine trips to the gate were about: small, white and nearly empty. Origin where he holds it. */
export const rubbish = (p: Print, x: number, y: number, turn = 0, size = 1): void => {
  p.at(x, y, () => {
    p.shape(C.white, curve([[-1, 3], [-6, -4], [-2.6, -4.6], [0.6, 1], [4, -4.4], [7, -3], [2.6, 3.4]], true, 4), 1.5)
    solid(p, C.white, curve([[-2, 2], [-9, 8], [-11.4, 17], [-7, 23], [2, 24.4], [9.6, 21.4], [11, 13], [6, 5.4], [3, 2]], true, 5), 3, 2)
    p.lines([curve([[-1, 5], [-4, 9], [-4.6, 13]]), curve([[2.6, 5], [4.6, 9], [4.4, 12]])], 1.1)
  }, turn, size)
}

/** The bucket has been upside down since the 23rd. */
export const bucket = (p: Print): void => {
  solid(p, C.red, [[-15, -33], [13, -33], [18, -3], [18, 0], [-20, 0], [-20, -3]], 4, 2.4)
  p.line([[-19, -5], [17.4, -5]], 1.5).line([[-16, -26], [14, -26]], 1.3).line(curve([[-19, -3], [-26, -10], [-27, -2], [-22, 0.4]]), 1.7, C.dark)
}

/** Four steps to the gate and four back, with the dignity of a man who carries something important. */
const dadBag = (step: boolean) => (p: Print): void => {
  arm(p, COAT, [-13, -119], [-25, -99], [-14, -84], 'none')
  if (step) {
    dadLeg(p, [-4, -78], [7, -48], -13, COMB, 0.66, 4)
    dadLeg(p, [5, -78], [6, -46], 2, HERS)
  } else {
    dadLeg(p, [-4, -78], [-13, -44], -33, COMB, 0.62)
    dadLeg(p, [5, -78], [17, -46], 22, HERS, -0.24)
  }
  p.at(1, -77, () => dadTrunk(p), step ? -0.03 : -0.05)
  rubbish(p, 47, step ? -99 : -98, step ? 0.16 : -0.06)
  arm(p, COAT, [13, -119], [22, -99], [40, step ? -102 : -101])
  dadHead(p, 3, step ? -147 : -146, { eyes: 'half', brows: 'up', mouth: 'flat', look: [3.4, -1.6], tilt: -0.08 })
}

/** Leaning on the board behind the load. Back there nobody can see his face, so this once he lets it do what it likes. */
const dadPush = (step: boolean) => (p: Print): void => {
  // Flat against the board, fingers up.
  const flat = (x: number, y: number): void => void p.shape(C.skin,
    curve([[x - 3, y + 5], [x - 1.6, y - 3], [x + 0.4, y - 11], [x + 4.4, y - 13], [x + 6.6, y - 9], [x + 6.4, y + 2], [x + 3.4, y + 6]], true, 4), 1.7)
  flat(69.6, -96)
  arm(p, COAT, [22, -108], [46, -94], [66, -95], 'none')
  if (step) {
    dadLeg(p, [-6, -74], [18, -52], 12, HERS)
    dadLeg(p, [-10, -74], [-26, -44], -60, COMB, 0.72)
  } else {
    dadLeg(p, [-6, -74], [4, -42], -26, HERS, 0.5, 5)
    dadLeg(p, [-10, -74], [-14, -42], -34, COMB, 0.3)
  }
  solid(p, COAT, curve([[-25, -76], [-18, -94], [2, -114], [18, -124], [30, -120], [34, -108], [22, -92], [8, -72], [0, -60], [-18, -64]], true), 4, 2.5)
  p.shape(C.white, curve([[23, -126], [33, -121], [35, -112], [27, -117]], true, 4), 1.5)
  dadSide(p, 42, -131, { eyes: 'laugh', brows: 'up', mouth: 'smile', tilt: 0.3 })
  flat(70.4, -88)
  arm(p, COAT, [20, -106], [44, -87], [67, -87.4], 'none')
}

const dadStand = (p: Print): void => {
  rubbish(p, -25, -78, 0.12)
  arm(p, COAT, [-15, -120], [-25, -100], [-22, -83])
  arm(p, COAT, [15, -120], [23, -101], [12, -84], 'none')
  dadLeg(p, [-6, -78], [-9, -46], -13, COMB)
  dadLeg(p, [6, -78], [7, -46], 4, HERS)
  p.at(0, -77, () => dadTrunk(p), -0.04)
  dadHead(p, 1, -146, { eyes: 'side', brows: 'up', mouth: 'whistle', look: [-1.6, -1], tilt: -0.07 })
}

const dadSit = (p: Print): void => {
  bucket(p)
  rubbish(p, 57, -23)
  arm(p, COAT, [16, -82], [30, -56], [47, -56], 'none')
  for (const [x, shoe] of [[8, HERS], [0, COMB]] as const) {
    foot(p, x + 23, 0, 0, C.brown, shoe)
    solid(p, SLACKS, [...curve([[x - 6, -50], [x + 14, -53], [x + 27, -55], [x + 34, -51], [x + 34.6, -42], [x + 32, -16]]),
      ...curve([[x + 15.4, -15], [x + 17.4, -28], [x + 15, -35], [x + 6, -36], [x - 6, -34]])], 3)
  }
  solid(p, COAT, curve([[-18, -32], [-20, -54], [-12, -78], [4, -92], [17, -92], [21, -82], [16, -62], [12, -38], [0, -30]], true), 4, 2.5)
  solid(p, C.skin, limb([[16, -87, 6], [22, -92, 5.8], [29, -98, 5.4]]), 2, 1.9)
  p.shape(C.white, curve([[7, -95], [16, -95], [21, -88], [20, -81], [13, -85]], true, 4), 1.6)
  dadSide(p, 34, -107, { brows: 'moved', mouth: 'still', tilt: 0.02 })
  arm(p, COAT, [6, -80], [25, -54], [44, -52])
  p.shape(C.skin, curve([[45, -57], [53, -56], [56, -49], [52, -44], [46, -47]], true, 4), 1.7).line([[49, -51], [54, -50]], 1.1)
}

const dadSee = (p: Print): void => {
  bucket(p)
  rubbish(p, 58, -11, 1.5)
  arm(p, COAT, [-8, -86], [-26, -64], [-20, -44])
  foot(p, ...ankle(17, 0, 0.3, 19), 0.3, C.brown, HERS)
  solid(p, SLACKS, [...curve([[0, -50], [14, -54], [28, -55], [37.6, -51], [39.6, -43], [36, -32], [29.4, -18.8]]),
    ...curve([[14.6, -24.6], [18, -34], [17, -38], [10, -38], [0, -34]])], 3)
  foot(p, ...ankle(4, 0, 0.36, 19), 0.36, C.brown, COMB)
  solid(p, SLACKS, [...curve([[-6, -50], [8, -52], [22, -52], [31, -48], [33, -40], [28, -31], [16.5, -17.6]]),
    ...curve([[3.6, -27], [9, -33], [10, -36], [4, -37], [-6, -33]])], 3)
  solid(p, COAT, curve([[-18, -31], [-17, -54], [-14, -78], [-8, -90], [6, -91], [12, -80], [13, -58], [14, -36], [0, -29]], true), 4, 2.5)
  p.shape(C.white, curve([[-1, -94], [8, -92], [11, -84], [3, -86]], true, 4), 1.5)
  dadSide(p, 5, -107, { brows: 'up', mouth: 'oh', tilt: -0.05 })
  arm(p, COAT, [-3, -82], [14, -64], [27, -54])
}

/** What your sister takes off, in the order she takes it off. On top her mask and her glasses, and they look at you as she did. */
const wardrobe = (p: Print): void => {
  const fold = (colour: string, x: number, y: number, a: number, b: number, turn = 0): Path => {
    const on = curve([[-a, -b * 0.4], [-a * 0.8, -b], [a * 0.8, -b], [a, -b * 0.4], [a, b * 0.5], [a * 0.84, b], [-a * 0.84, b], [-a, b * 0.5]], true, 4)
    p.at(x, y, () => solid(p, colour, on, 3.4, 2.2), turn)
    return on
  }
  fold(WEAR.padded, 37, -101, 24, 8.4)
  fold(WEAR.padded, 38, -115, 22, 7.6, 0.03)
  const jacket = fold(WEAR.navy, 37, -128, 21, 7.4, -0.03)
  p.at(37, -128, () => p.inside(jacket, () => { for (const [x, y, r] of [[-11, 1, 6.4], [4, -3, 6], [16, 3, 6]] as const) petals(p, x, y, r) }).line(jacket, 2.2, C.black, true))
  const skirt = fold(WEAR.skirt, 36, -138.6, 19, 4.4)
  p.at(36, -138.6, () => p.inside(skirt, () => { for (let i = -2; i < 3; i++) p.dot(i * 7.4, i % 2 ? -1.4 : 1.2, 1.2, C.white) }))
  for (const [x, y, t] of [[59, -106, 0.2], [55, -105, -0.06]] as const) p.at(x, y, () => {
    p.lines([[[-2.6, 8], [-3, 14]], [[0, 9], [0, 15.6]], [[2.6, 8], [3, 14]], [[-3.6, 4], [-6.4, 8.6]]], 5)
      .lines([[[-2.6, 8], [-3, 14]], [[0, 9], [0, 15.6]], [[2.6, 8], [3, 14]], [[-3.6, 4], [-6.4, 8.6]]], 2.6, WEAR.glove)
    p.shape(WEAR.glove, rect(-4.6, -5, 9.2, 14, 3), 1.7)
  }, t)
  // The mask and the glasses.
  const mask = curve([[-11, 5], [-12, -4], [0, -6.6], [12, -4], [11, 5], [0, 8.4]], true)
  p.at(37, -146, () => {
    solid(p, WEAR.cream, mask, 2.4, 2)
    p.inside(mask, () => { for (const [x, y] of [[-7, 0], [-2, 4.6], [1.4, -1.6], [6, 3], [9, -2]]) p.dot(x!, y!, 1.5, WEAR.heart) })
    p.fill(WEAR.glass, curve([[-13, -13], [0, -11.6], [13, -13], [13.4, -6], [8, -2.4], [2, -4.4], [0, -7.6], [-2, -4.4], [-8, -2.4], [-13.4, -6]], true), 0)
    p.line([[-9.6, -10], [-7, -6]], 1.9, C.white).line([[4, -10], [6.6, -6]], 1.9, C.white)
  }, 0.04)
}
/** One of the big flowers of her jacket. */
export const petals = (p: Print, x: number, y: number, r: number): void => {
  for (let i = 0; i < 5; i++) p.fill(WEAR.peach, oval(x + Math.cos(i * 1.257) * r * 0.58, y + Math.sin(i * 1.257) * r * 0.58, r * 0.47), 0)
  p.dot(x, y, r * 0.3, WEAR.heart).dot(x, y, r * 0.12, C.yellow)
}

const dadArms = (p: Print): void => {
  arm(p, COAT, [15, -119], [22, -96], [50, -92])
  dadLeg(p, [-6, -78], [-8, -46], -11, COMB)
  dadLeg(p, [6, -78], [7, -46], 5, HERS)
  p.at(0, -77, () => dadTrunk(p), -0.07)
  dadHead(p, -4, -147, { eyes: 'half', brows: 'flat', mouth: 'press', look: [2, 0], tilt: -0.08 })
  wardrobe(p)
  arm(p, COAT, [-16, -119], [-4, -93], [30, -88])
}

const dadLook = (p: Print): void => {
  dadLeg(p, [-6, -78], [-8, -46], -12, COMB)
  dadLeg(p, [6, -78], [9, -46], 6, HERS)
  arm(p, COAT, [14, -119], [28, -104], [17, -85], 'none')
  p.at(0, -77, () => dadTrunk(p), -0.12)
  p.shape(C.skin, curve([[-29, -149], [-22, -152], [-14, -148], [-14, -141], [-22, -139], [-29, -142]], true, 4), 1.7)
    .lines([[[-22, -150], [-16, -148]], [[-22, -146.6], [-16, -145]]], 1.1)
  dadHead(p, -5, -145, { eyes: 'open', brows: 'calm', mouth: 'oh', look: [3.6, -3], tilt: -0.3 })
  arm(p, COAT, [-20, -117], [-42, -128], [-29, -145], 'none')
}

const dadLaugh = (p: Print): void => {
  dadLeg(p, [-6, -76], [-4, -44], -14, COMB)
  dadLeg(p, [6, -74], [30, -58], 22, HERS, 0.3, 14)
  p.at(0, -75, () => dadTrunk(p), -0.12)
  arm(p, COAT, [8, -118], [30, -98], [27, -74])
  arm(p, COAT, [-22, -116], [-30, -92], [-8, -88])
  dadHead(p, -8, -143, { eyes: 'laugh', brows: 'up', mouth: 'laugh', tilt: -0.24 })
}

// Mum ---------------------------------------------------------------------------------------------

export const PLUM = '#933f4f'
export const HAIR = '#3a302b'
export const CLOTH = '#a9c6c9'
export const SILK = '#453b36'

/** A round face and a knot of hair. The grey strands are counted, and she knows whose is which. */
export const mumHead = (p: Print, x: number, y: number, mood: Mood = {}): void => {
  const [dx, dy] = mood.look ?? [0, 0]
  p.at(x, y, () => {
    p.shape(HAIR, oval(-15.6 - dx * 0.5, -8, 8.8, 8.4), 2).lines([curve([[-22 - dx * 0.5, -9], [-17 - dx * 0.5, -12.6], [-11 - dx * 0.5, -10]]),
      curve([[-20 - dx * 0.5, -4], [-16 - dx * 0.5, -7], [-12 - dx * 0.5, -5]])], 1.2, C.grey)
    for (const s of [-1, 1]) if (s * dx < 3) p.shape(C.skin, oval(s * 16 - dx * 0.2, 2.6, 3.4, 4.8), 1.7).dot(s * 16.6 - dx * 0.2, 8, 1.6, C.yellow)
    const face = curve([[-15.4, -8], [-16.4, 2], [-12.8, 11.4], [-5.6, 16], [0, 16.8], [5.6, 16], [12.8, 11.4], [16.4, 2], [15.4, -8], [8, -16], [-8, -16]], true)
    p.fill(C.skin, face).inside(face, () => { for (const s of [-1, 1]) p.fill(C.pink, oval(s * 9.8 + dx, 6.6 + dy, 3.8, 3), 0) }).line(face, 2.3, C.black, true)
    features(p, mood, C.dark)
    if (mood.eyes === 'laugh' || mood.brows === 'moved') {
      const u = -dx * 0.3
      for (const s of [-1, 1]) p.at(dx, dy, () => p.lines([[[u + s * 11.6, -0.6], [u + s * 14.2, -1.8]], [[u + s * 11.6, 1.6], [u + s * 14, 2.2]]], 1))
    }
    p.shape(HAIR, curve([[-16.8, 2], [-17.6, -8], [-12, -18], [0, -21.4], [12, -18], [17.6, -8], [16.8, 2], [15, -4.4], [10.4, -11], [2 + dx * 0.6, -15.4], [-9, -11.4],
      [-15, -4.4]], true), 1.8)
    p.lines([curve([[1 + dx * 0.6, -16], [-7, -15.6], [-14, -9.6]]), curve([[2 + dx * 0.6, -17], [-4, -19], [-11.6, -15.6]]),
      curve([[4 + dx * 0.6, -16], [10, -14.6], [14.4, -8.4]])], 1.3, C.grey)
  }, mood.tilt ?? 0)
}

export const mumLeg = (p: Print, hip: Pt, knee: Pt, x: number, shoe: string, turn = 0, up = 0): void => {
  const [ax, ay] = ankle(x, up, turn, 18)
  foot(p, ax, ay, turn, C.white, shoe)
  solid(p, SILK, limb(bend(hip, knee, [ax + Math.sin(turn) * 13, ay - Math.cos(turn) * 13], [10.4, 9.4, 8.6])), 3)
}

/** Flowers so small that from the road they are only dots. */
const sprigs = (p: Print, on: Path, all: Path): void => {
  p.inside(on, () => {
    for (const [x, y] of all) {
      for (let i = 0; i < 4; i++) p.dot(x + Math.cos(i * 1.571 + x) * 1.9, y + Math.sin(i * 1.571 + x) * 1.9, 1.35, i % 2 ? C.white : '#f0c3ae')
      p.dot(x, y, 0.9, C.yellow)
    }
  })
}
const SPRIGS: Path = [[-12, -39], [-5, -31], [-14, -24], [-7, -15], [-14, -7], [8, -40], [14, -31], [7, -24], [14, -16], [7, -8], [15, -3], [-6, -1], [-13, 6], [10, 5]]

/** Her padded waistcoat, from the front. Origin at the hip. */
export const mumTrunk = (p: Print, apron = true): void => {
  const on = curve([[-9, -47], [0, -45], [9, -47], [15, -42], [18, -30], [19.4, -10], [20, 10],
    [10, 14], [0, 13], [-10, 14], [-20, 10], [-19.4, -10], [-18, -30], [-15, -42]], true)
  solid(p, PLUM, on, 4.4, 2.5)
  sprigs(p, on, SPRIGS)
  p.line(on, 2.5, C.black, true).line(curve([[0, -45], [0.8, -20], [0, 13]]), 1.6)
  p.shape(JUMPER, curve([[-9, -49], [-6, -43], [0, -41.6], [6, -43], [9, -49], [4, -52], [-4, -52]], true, 4), 1.7)
  if (apron) mumApron(p)
}
export const bow: Path = curve([[-19, -2], [-26, -5], [-29, 1], [-24, 3], [-19, 0.6], [-25, 8], [-21, 10], [-18, 1]], true, 3)
export const band = (p: Print): void => void p.line(curve([[-19, -1], [0, -3.4], [19, -1]]), 3.4).line(curve([[-18.6, -1], [0, -3.4], [18.6, -1]]), 1.5, C.white)
export const mumApron = (p: Print): void => {
  p.shape(CLOTH, bow, 1.5)
  solid(p, CLOTH, curve([[-16, -3], [0, -5], [16, -3], [18.4, 14], [19, 34], [10, 38], [-9, 38], [-19, 34], [-18.4, 14]], true), 4, 2.2)
  band(p)
  p.lines([curve([[-9, 4], [-10.4, 14], [-9.6, 24]]), curve([[9, 4], [11, 13]])], 1.2).line(curve([[-17.6, 31], [0, 34], [17.8, 31]]), 1.4, C.white)
}
/** The same apron while she dries her hands: one corner has gone up with them. */
export const wrung = (p: Print): void => {
  p.shape(CLOTH, bow, 1.5)
  band(p)
  solid(p, CLOTH, curve([[-17, -3], [-8, -7], [-4, -15], [2, -19], [9, -18], [12, -11], [8, -4], [9, 4], [3, 17], [-5, 30], [-12, 37], [-19, 34], [-18.4, 14]], true), 3.4, 2.2)
  p.lines([curve([[-12, 28], [-9, 12], [-1, -4]]), curve([[-5, 21], [-1, 8], [4, -5]]), curve([[-1, -13], [4, -14.6], [9, -12]]), curve([[0, -8], [5, -9.4]])], 1.2)
    .line(curve([[-17.6, 31], [-12, 33.4], [-7, 28], [0.6, 15], [6, 3]]), 1.4, C.white)
}
export const mumStand = (p: Print, spread = 0): void => {
  mumLeg(p, [-7, -68], [-9 - spread, -40], -13 - spread, HERS)
  mumLeg(p, [7, -68], [8 + spread, -40], 4 + spread, COMB)
}

const mumWait = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => mumTrunk(p, false), 0.02)
  arm(p, JUMPER, [16, -109], [25, -91], [16, -81], 'none', 7.8)
  p.shape(C.skin, curve([[6, -88], [14, -88], [19, -83], [15, -77], [8, -77]], true, 4), 1.6)
  p.at(0, -70, () => wrung(p))
  p.shape(C.skin, curve([[-8, -86], [0, -89], [6, -87], [7, -83], [0, -80], [-6, -78]], true, 4), 1.6).lines([[[1, -87], [2, -83]], [[4, -86.6], [4.6, -83.4]]], 1)
  arm(p, JUMPER, [-16, -109], [-24, -89], [-7, -81], 'none', 7.8)
  mumHead(p, 2, -135, { brows: 'moved', mouth: 'press', look: [4.4, -0.6], tilt: 0.04 })
}

const mumWave = (up: boolean) => (p: Print): void => {
  mumLeg(p, [-7, -74], [-9, -46], -13, HERS, 0.5)
  mumLeg(p, [7, -74], [8, -46], 5, COMB, 0.5)
  if (up) {
    palm(p, 33, -159.6, 0.3)
    solid(p, JUMPER, limb([[14, -115, 7.8], [25, -136, 7.2], [32, -158, 6.4]]), 2.6, 2.2)
  } else {
    palm(p, 46, -141.6, 0.95)
    solid(p, JUMPER, limb([[14, -115, 7.8], [29, -127, 7.2], [44, -140, 6.4]]), 2.6, 2.2)
  }
  p.at(0, -76, () => mumTrunk(p), up ? -0.05 : 0.02)
  arm(p, JUMPER, [-17, -115], [-27, -96], [-13, -84], 'fist', 7.8)
  mumHead(p, up ? -1 : 1, -141, { eyes: 'laugh', brows: 'calm', mouth: 'laugh', look: [3, -0.4], tilt: up ? -0.1 : 0.03 })
}

const mumCome = (step: boolean) => (p: Print): void => {
  const up = step ? -2 : 0
  arm(p, JUMPER, [15, -110], [34, -94 + up], [50, -99 + up * 2], 'none', 7.8)
  palm(p, 50.6, -99.4 + up * 2, 1.25)
  if (step) {
    mumLeg(p, [-7, -69], [5, -44], -15, HERS, 0.7, 3)
    mumLeg(p, [7, -69], [8, -42], 0, COMB)
  } else {
    mumLeg(p, [-7, -68], [-16, -40], -40, HERS, 0.66)
    mumLeg(p, [7, -68], [18, -42], 16, COMB, -0.12)
  }
  p.at(1, -70, () => mumTrunk(p), 0.1)
  palm(p, 43.4, -85 + up, 1.5)
  arm(p, JUMPER, [-11, -111], [12, -89 + up], [42, -85 + up], 'none', 7.8)
  mumHead(p, 8, -134 + up / 2, { eyes: 'open', brows: 'moved', mouth: step ? 'oh' : 'talk', look: [4.4, 0], tilt: 0.1 })
}

/** One at a time, moving her lips. At seven she will be disturbed and begin again. */
const mumCount = (next: boolean) => (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => mumTrunk(p), -0.07)
  const [x, y]: Pt = next ? [33, -144] : [37, -139]
  p.at(x, y, () => {
    p.shape(C.skin, curve([[-5, 1], [-6, -5], [-3.6, -9.6], [0, -10.4], [0.2, -19.6], [2.8, -21.4], [5.2, -19.4], [5.6, -9], [6, -3], [4.6, 1]], true, 4), 1.7)
    p.lines([curve([[-5.4, -4.6], [-2, -5.6], [0.6, -4]]), curve([[-4.2, -8], [-1.4, -8.2], [0.2, -7]])], 1.1)
  }, next ? 0.42 : 0.7)
  solid(p, JUMPER, limb([[13, -112, 7.8], [25, -126, 7.2], [x - 1, y, 6.4]]), 2.6, 2.2)
  arm(p, JUMPER, [-19, -108], [-24, -88], [-6, -90], 'none', 7.8)
  // The other hand keeps the sum: two so far, or three.
  const fingers: Path[] = next ? [[[-3, -92], [-3.4, -101]], [[0, -92], [2.4, -100.6]], [[2, -90], [8, -96]]] : [[[-3, -92], [-3.4, -101]], [[0, -92], [2.4, -100.6]]]
  p.lines(fingers, 6).lines(fingers, 3.2, C.skin)
  fist(p, -1, -90, 5.4)
  mumHead(p, -4, -134, { brows: 'calm', mouth: next ? 'oh' : 'talk', look: next ? [3.6, -2.2] : [4, -1.8], tilt: next ? -0.22 : -0.18 })
}

/** A hand laid against something: fingers together, the thumb apart. Origin at the wrist, fingers up. */
export const cup = (p: Print, x: number, y: number, turn: number): void => {
  p.at(x, y, () => {
    p.shape(C.skin, curve([[-4, 1], [-5.4, -5], [-4.6, -13], [-1, -15.6], [3, -14.6], [5, -8], [4.4, 1]], true, 4), 1.7)
      .lines([[[-1.8, -14.6], [-1.6, -8.4]], [[1.4, -14.8], [1.6, -8.6]]], 1)
    p.shape(C.skin, curve([[-3.6, -1], [-8, -4.4], [-10.4, -9], [-7.4, -9.6], [-3.6, -5.6]], true, 4), 1.5)
  }, turn)
}

/** `y` is how high your cheeks are. She has to reach up for them, which was not always so. */
const mumHands = (y: number) => (p: Print): void => {
  cup(p, 42, y + 25, 0.34)
  solid(p, JUMPER, limb([[12, -110, 7.8], [27, -101 + (y + 128) * 0.2, 7.2], [40, y + 28, 6.2]]), 2.6, 2.2)
  mumLeg(p, [-7, -70], [-9, -42], -18, HERS, 0.4)
  mumLeg(p, [7, -70], [12, -42], 8, COMB, 0.3)
  p.at(1, -72, () => mumTrunk(p), 0.02)
  mumHead(p, 0, -137, { eyes: 'wet', brows: 'moved', mouth: 'still', look: [4.4, -2.4], tilt: -0.14 })
  // Under your eyes, so that she can see them.
  cup(p, 56, y + 21, 0.3)
  solid(p, JUMPER, limb([[-10, -111, 7.8], [22, -101 + (y + 128) * 0.24, 7.4], [54, y + 25, 6.2]]), 2.6, 2.2)
}

const mumServe = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => mumTrunk(p), 0.03)
  arm(p, JUMPER, [16, -109], [22, -88], [40, -84], 'none', 7.8)
  mumHead(p, 2, -135, { eyes: 'laugh', brows: 'moved', mouth: 'smile', look: [3.6, 0], tilt: 0.05 })
  p.shape(C.skin, curve([[38, -92], [50, -84], [58, -93], [58, -86], [50, -79], [40, -80]], true, 4), 1.6)
  bowl(p, 44, -96)
  p.shape(C.skin, curve([[24, -89], [31, -92], [35, -87], [44, -83], [40, -78], [28, -80]], true, 4), 1.6).line(curve([[33, -86], [38, -82]]), 1.1)
  arm(p, JUMPER, [-16, -109], [-7, -82], [25, -83], 'none', 7.8)
}

/** Heaped, because you must have grown thin. The chopsticks lie across it; upright they would be for the dead. */
export const bowl = (p: Print, x: number, y: number, size = 1, steaming = true): void => {
  p.at(x, y, () => {
    if (steaming) p.faint(0.8, () => p.lines([curve([[-8, -17], [-11, -25], [-6, -32], [-9, -40]]), curve([[0, -19], [-3, -28], [3, -35], [0, -44]]),
      curve([[14, -22], [11, -29], [15, -36]])], 1.9, C.white))
    p.shape(C.white, curve([[-15, -1], [-13, -8], [-6, -14], [3, -14.6], [11, -9], [15, -1]], true, 4), 1.8)
      .lines([curve([[-9, -5], [-7, -6]]), curve([[-4, -9.6], [-2, -9]]), curve([[-3, -4], [-1, -4.6]])], 1)
    // The leg of the chicken that suspected nothing.
    p.line([[13, -14], [21, -22.6]], 4.6).dot(20.4, -23.8, 2.6).dot(22.6, -21.6, 2.6).line([[13, -14], [21, -22.6]], 2.4, C.white).dot(20.4, -23.8, 1.5, C.white)
      .dot(22.6, -21.6, 1.5, C.white)
    solid(p, C.ochre, curve([[-1, -6], [1, -14], [8, -17.6], [14.6, -15], [15, -9], [9, -4]], true, 4), 2.4, 1.8)
    p.line([[-22, -4.6], [22, -1]], 3).line([[-21, -4.6], [21, -1]], 1.5, C.brown).line([[-22, -0.6], [22, -4.4]], 3).line([[-21, -0.6], [21, -4.4]], 1.5, C.brown)
    solid(p, C.white, curve([[-17, -2], [17, -2], [14, 9], [7, 14.4], [-7, 14.4], [-14, 9]], true, 4), 3, 2.1)
    p.line(curve([[-14.4, 3], [0, 5.4], [14.4, 3]]), 1.7, C.blue)
    for (const u of [-7, 0, 7]) p.dot(u, 9.4 - Math.abs(u) * 0.12, 1.3, C.blue)
  }, 0, size)
}

/** She has said everything she has to say. Now she only looks. */
const mumSmile = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => mumTrunk(p))
  arm(p, JUMPER, [-16, -109], [-23, -88], [-8, -74], 'none', 7.8)
  arm(p, JUMPER, [16, -109], [23, -88], [9, -75], 'none', 7.8)
  p.shape(C.skin, curve([[8, -80], [2, -78], [-3, -72], [0, -68], [6, -69], [11, -73]], true, 4), 1.7)
  p.shape(C.skin, curve([[-7, -79], [0, -78], [6, -74], [5, -69], [-2, -69], [-9, -72]], true, 4), 1.7).lines([[[1, -76], [4, -74]], [[-1, -73], [2, -71.4]]], 1.1)
  mumHead(p, 0, -135, { eyes: 'wet', brows: 'moved', mouth: 'still', tilt: 0.1 })
}

// Gran --------------------------------------------------------------------------------------------

export const VELVET = '#4a2d45'
export const NUTBROWN = '#8d5f3d'
export const SNOW = '#e9e2d2'

/** Her face: eighty-four years of it, under the velvet roll that the women of the north have always worn. */
export const granHead = (p: Print, x: number, y: number, eyes: 'shut' | 'wink' | 'laugh' | 'open', mouth: 'snore' | 'sly' | 'smile', tilt = 0, look = 0): void => {
  p.at(x, y, () => {
    for (const s of [-1, 1]) if (s * look < 3) p.shape(C.skin, oval(s * 13.6, 3, 3.6, 5), 1.7).dot(s * 14, 9, 1.7, C.yellow)
    const face = curve([[-12.8, -7], [-14, 2], [-12, 9], [-6.6, 14], [0, 15.4], [6.6, 14], [12, 9], [14, 2], [12.8, -7], [6, -13], [-6, -13]], true)
    p.fill(C.skin, face).inside(face, () => { for (const s of [-1, 1]) p.fill(C.pink, oval(s * 8.4 + look, 5.6, 3.2, 2.6), 0) }).line(face, 2.2, C.black, true)
    p.shape(SNOW, curve([[-14.6, 0], [-14.6, -9], [-7, -16], [7, -16], [14.6, -9], [14.6, 0], [12, -4.4], [7, -9], [0.6, -12.4], [-6, -9], [-12, -4.4]], true), 1.6)
    p.lines([curve([[0, -13], [-6, -12.6], [-12, -7]]), curve([[1, -13], [7, -12.6], [12, -7]])], 1, C.grey)
    solid(p, VELVET, curve([[-17.6, -1], [-17.4, -12], [-9.6, -21], [0, -23.4], [9.6, -21], [17.4, -12], [17.6, -1], [13.6, -2.6], [12.4, -9], [6.6, -14.6], [0, -16],
      [-6.6, -14.6], [-12.4, -9], [-13.6, -2.6]], true), 2, 2)
    p.line(curve([[-14.6, -10], [-8, -17.6], [0, -19.8]]), 1.4, '#8d6a86')
    p.at(look, 0, () => {
      for (const s of [-1, 1]) {
        const u = s * 5.6
        const open = eyes === 'open' || (eyes === 'wink' && s > 0)
        if (open) p.dot(u, 0, 2.3).line(curve([[u - 3.4, -2.6], [u, -4], [u + 3.6, -2.2]]), 1.4)
        else if (eyes === 'laugh') p.line(curve([[u - 3.4, 1], [u, -2.2], [u + 3.4, 1]]), 2)
        else p.line(curve([[u - 3.6, -0.6], [u - 2, 1.4], [u, 2], [u + 2, 1.4], [u + 3.6, -0.6]]), 1.9)
        // Asleep, a face is smooth.
        if (open || eyes === 'laugh') p.lines([curve([[s * 5, 4.2], [s * 7.4, 4.6], [s * 9.6, 3]]), [[s * 10, -0.6], [s * 12.4, -1.8]], [[s * 10, 1.4], [s * 12.2, 2]]], 0.9)
        p.line(curve(open ? [[2.6, -7.4], [6, -9.4], [9.6, -7.4]] : [[s * 2.8, -6.4], [s * 6.2, -8], [s * 9.6, -5.8]]), 1.7, C.grey)
        p.line(curve([[s * 6, 6.4], [s * 8, 8.6], [s * 7.4, 11]]), 1)
      }
      p.line(curve([[-1.6, 3], [0.4, 4.6], [2.2, 3]]), 1.3)
      if (mouth === 'snore') p.shape(C.brick, oval(0.6, 10, 2.8, 3), 1.6)
      else if (mouth === 'sly') p.line(curve([[-3.4, 9.8], [0.6, 10.4], [4.4, 8.2]]), 1.9)
      else p.shape(C.brick, curve([[-5, 7.6], [0, 8.8], [5, 7.6], [3, 11.8], [-3, 11.8]], true, 4), 1.6).line([[-0.4, 8.6], [-0.4, 10.4]], 2.2, C.white)
    })
  }, tilt)
}

/** The smallest cake of the pot, tied for a child of six. She has not noticed the years in between, or says so. */
export const tiny = (p: Print, x: number, y: number, turn = 0, size = 1): void => {
  p.at(x, y, () => {
    solid(p, '#5f8a48', [[-5.4, -5], [5, -5.4], [5.6, 4.8], [-5, 5.2]], 2, 1.9)
    p.lines([[[-1.8, -5], [-1.6, 5]], [[1.8, -5], [2, 5]], [[-5, -1.8], [5, -2]], [[-5, 1.8], [5, 1.8]]], 1.1, '#e6dca0').line([[2, -4.6], [4.4, -8]], 1.1, '#e6dca0')
  }, turn, size)
}

export const granBody = (p: Print): void => {
  // The stool Dad sat on when he was at school.
  for (const s of [-1, 1]) p.shape(C.brown, [[s * 16, -20], [s * 22, -20], [s * 24, 0], [s * 18, 0]], 1.8)
  p.shape(C.brown, rect(-28, -25, 56, 6.6, 2.4), 2.1)
  for (const [x, t] of [[-10, 0], [6, 0]] as const) {
    foot(p, x, 0, t, C.grey, C.leaf, 0.92)
    solid(p, SILK, limb([[x + 1, -28, 9], [x + 1, -20, 8.4], [x, -11, 7.6]]), 2.6, 2.1)
  }
  solid(p, NUTBROWN, curve([[-10, -68], [0, -70], [10, -68], [18, -60], [23, -42], [25, -24], [14, -20], [0, -19], [-14, -20], [-25, -24], [-23, -42], [-18, -60]], true), 4, 2.4)
  p.line(curve([[2, -66], [3, -46], [2, -20]]), 1.4)
  for (const y of [-58, -48]) p.line([[-1.6, y], [6, y]], 1.7).dot(6.6, y, 1.7)
  p.shape(C.leaf, curve([[-13, -70], [0, -66], [13, -70], [14, -63], [0, -58], [-14, -63]], true, 4), 1.8)
    .shape(C.leaf, curve([[-9, -63], [-3, -61], [-4, -44], [-11, -45]], true, 4), 1.7)
    .lines([[[-10.4, -45], [-10.8, -41]], [[-7.4, -44.6], [-7.6, -40.6]], [[-4.6, -44.6], [-4.4, -40.8]]], 1.3)
}
/** Asleep in the middle of waiting up. In her lap is what she has been waiting with. */
const granDoze = (awake: boolean) => (p: Print): void => {
  granBody(p)
  tiny(p, 1, -36.4, 0.06, 0.88)
  arm(p, NUTBROWN, [-17, -58], [-22, -40], [-9, -33], 'none', 6.8)
  arm(p, NUTBROWN, [17, -58], [23, -40], [11, -33], 'none', 6.8)
  p.shape(C.skin, curve([[-8, -36], [-2, -32], [4, -31], [2, -27], [-5, -27], [-9, -30]], true, 4), 1.5)
    .shape(C.skin, curve([[11, -36], [5, -32], [0, -31], [2, -27], [8, -27], [12, -30]], true, 4), 1.5)
  if (awake) granHead(p, 8, -78, 'wink', 'sly', 0.32, 1.4)
  else granHead(p, 8, -78, 'shut', 'snore', 0.32, 1)
}
const granCake = (p: Print): void => {
  granBody(p)
  arm(p, NUTBROWN, [-17, -58], [-22, -40], [-7, -34], 'fist', 6.8)
  arm(p, NUTBROWN, [16, -58], [26, -44], [40, -52], 'none', 6.8)
  p.shape(C.skin, curve([[40, -57], [47, -55], [56, -56], [60, -54], [54, -50.6], [46, -49], [40, -50]], true, 4), 1.6).line(curve([[44, -56], [47, -60], [50, -58.6]]), 3.6)
    .line(curve([[44, -56], [47, -60], [50, -58.6]]), 1.8, C.skin)
  tiny(p, 53, -60.8, 0.04, 0.88)
  granHead(p, 3, -82, 'laugh', 'smile', 0.06, 2.6)
}

// Tí ----------------------------------------------------------------------------------------------

export const LEAFY = '#6f9d63'
export const SOCK = '#c9513a'

/** Six years old, a tooth missing, Grandpa's two hairs, and a fringe cut by Grandpa too. */
export const tiHead = (p: Print, x: number, y: number, mood: Mood = {}): void => {
  const { eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0], tilt = 0, limp = false } = mood
  p.at(x, y, () => {
    p.lines(limp ? [curve([[-3, -18], [-9, -22], [-15, -19], [-18, -12]]), curve([[1, -18.6], [-3, -24.6], [-11, -24.4], [-15.4, -19.6]])]
      : [curve([[-2, -16], [-4, -21.6], [-9, -23]]), curve([[1, -16.6], [1, -22.6], [-3, -26]])], 2)
    for (const s of [-1, 1]) if (s * look[0] < 3) p.shape(C.skin, oval(s * 14.6 - look[0] * 0.2, 2.6, 3.8, 4.6), 1.7)
    const face = curve([[-14.2, -5], [-14.8, 3], [-11.4, 11], [-5, 14.6], [0, 15], [5, 14.6], [11.4, 11], [14.8, 3], [14.2, -5], [8, -13], [-8, -13]], true)
    p.fill(C.skin, face).inside(face, () => { for (const s of [-1, 1]) p.fill(C.pink, oval(s * 9.2 + look[0], 6.4 + look[1], 3.8, 3), 0) }).line(face, 2.2, C.black, true)
    p.shape(C.black, [...curve([[-15.4, 3], [-16.6, -6], [-11.4, -16], [0, -19.2], [11.4, -16], [16.6, -6], [15.4, 3]]), [13.4, -1], [12.6, -8.6], [8, -7.4], [3.4, -7.6], [-1, -6],
      [-6, -5.6], [-10.6, -3.6], [-13.2, -1.4]], 1.6)
    p.at(look[0], look[1], () => {
      for (const s of [-1, 1]) {
        const u = s * 6
        if (eyes === 'laugh') p.line(curve([[u - 3.4, 1.6], [u, -1.8], [u + 3.4, 1.6]]), 2.1)
        else if (eyes === 'shut') p.line(curve([[u - 3.4, 0], [u, 2.2], [u + 3.4, 0]]), 2)
        else if (eyes === 'wet') p.shape(C.white, oval(u, 0.8, 4.2, 4.6), 1.3).dot(u, 0.2, 3).dot(u + 1, -1, 1.1, C.white).dot(u - 1, 1.6, 0.6, C.white)
        else p.dot(u, 0.8, 2.6).dot(u + 0.9, -0.1, 0.8, C.white)
        p.line(curve(brows === 'up' ? [[s * 3, -5.4], [s * 6, -7], [s * 9, -5.6]] : brows === 'moved' ? [[s * 2.6, -8], [s * 6, -6.6], [s * 9.6, -4.4]]
          : [[s * 3.2, -3.8], [s * 6, -5], [s * 9, -4]]), 1.6)
      }
      p.line(curve([[-1.2, 4.6], [0.4, 5.8], [1.8, 4.6]]), 1.3)
      if (mouth === 'laugh') {
        const on = curve([[-6.4, 7.4], [0, 8.4], [6.4, 7.4], [4, 12.6], [0, 13.6], [-4, 12.6]], true, 4)
        p.fill(C.brick, on).inside(on, () => p.fill(C.white, rect(-7, 5, 14, 5, 0), 0).fill(C.black, rect(-0.4, 5, 3.6, 5.2, 0), 0)).line(on, 1.6, C.black, true)
      } else if (mouth === 'oh') p.shape(C.brick, oval(0, 9.8, 2.3, 2.6), 1.5)
      else if (mouth === 'press') p.line(curve([[-3.4, 9.6], [0, 9], [3.6, 9.6]]), 1.9)
      else p.line(curve([[-5, 7.8], [0, 10.6], [5, 7.8]]), 1.9)
    })
  }, tilt)
}

/** The cardigan: he did it up himself, and every button is one hole too high. Origin at the hip. */
export const tiTrunk = (p: Print): void => {
  p.shape(C.white, [[-6, -34], [6, -34], [13.4, -4], [13, 6.6], [0, 7.4]], 1.6)
  solid(p, LEAFY, curve([[-5, -36], [-11, -33], [-14, -26], [-15, -8], [-16, 7], [-8, 8.6], [1, 8], [1.4, -10], [0.6, -28]], true), 3, 2.2)
  solid(p, LEAFY, curve([[5, -36], [11, -33], [14, -26], [15, -8], [16, 0.6], [8, 2], [-0.4, 1.4], [-1, -12], [0, -24]], true), 3, 2.2)
  p.line([[-15.4, 3.6], [0.8, 4.6]], 1.2).line([[1, -2], [15.4, -3]], 1.2)
  for (const [x, y] of [[0.2, -23], [0.6, -14], [0.4, -5], [-2.8, 5]]) p.shape(C.yellow, oval(x!, y!, 2.6), 1.3).dot(x!, y!, 0.8)
  p.line([[3.4, -29.6], [6.4, -30.4]], 1.4)
}
export const tiLeg = (p: Print, hip: Pt, knee: Pt, x: number, turn = 0, up = 0): void => {
  const [ax, ay] = ankle(x, up, turn, 14)
  foot(p, ax, ay, turn, SOCK, C.yellow, 0.82)
  solid(p, C.blue, limb(bend(hip, knee, [ax + Math.sin(turn) * 15, ay - Math.cos(turn) * 15], [7.6, 6.8, 6.6])), 2.4, 2.1)
}
/** Sleeves that fitted last winter. */
export const tiArm = (p: Print, a: Pt, b: Pt, c: Pt, hand: 'fist' | 'open' | 'none' = 'fist'): void => {
  const d = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
  const [ux, uy] = [(c[0] - b[0]) / d, (c[1] - b[1]) / d]
  p.line([c, [c[0] + ux * 5, c[1] + uy * 5]], 7.4).line([c, [c[0] + ux * 5, c[1] + uy * 5]], 4.6, C.skin)
  if (hand === 'fist') fist(p, c[0] + ux * 8, c[1] + uy * 8, 4.2)
  if (hand === 'open') palm(p, c[0] + ux * 6, c[1] + uy * 6, Math.atan2(ux, -uy), C.skin, 0.72)
  solid(p, LEAFY, limb(bend(a, b, c, [6, 5.6, 5.2])), 2.2, 2)
}

const tiStand = (p: Print): void => {
  tiLeg(p, [-5, -43], [-6, -30], -9, 0.34)
  tiLeg(p, [5, -43], [5, -30], 2, 0.34)
  p.at(0, -45, () => tiTrunk(p))
  tiArm(p, [-13, -74], [-18, -61], [-17, -51])
  tiHead(p, 0, -95, { brows: 'up', mouth: 'smile', look: [1.4, -2] })
  tiArm(p, [13, -74], [26, -88], [21, -108], 'none')
  p.shape(C.skin, curve([[20, -114], [15, -118.6], [4, -118.6], [-7, -117], [-8, -114.4], [4, -114], [15, -111.6]], true, 4), 1.6).lines([[[-6, -115.6], [2, -116.4]]], 0.9)
}
const tiRun = (step: boolean) => (p: Print): void => {
  tiArm(p, [11, -72], step ? [22, -62] : [24, -76], step ? [31, -72] : [35, -86], 'open')
  if (step) {
    tiLeg(p, [-4, -42], [-16, -30], -38, 0.9, 6)
    tiLeg(p, [5, -42], [18, -34], 20, -0.3, 3)
  } else {
    tiLeg(p, [-4, -40], [4, -30], -14, 0.9, 12)
    tiLeg(p, [5, -40], [4, -26], -2, 0.1)
  }
  p.at(0, step ? -43 : -41, () => tiTrunk(p), 0.14)
  tiArm(p, [-8, -74], step ? [-22, -72] : [-20, -62], step ? [-34, -82] : [-31, -70], 'open')
  tiHead(p, 9, step ? -94 : -92, { eyes: step ? 'open' : 'laugh', brows: 'up', mouth: 'laugh', look: [3, 0], tilt: 0.08 })
}
// After midnight ----------------------------------------------------------------------------------

/** Red, with a gold flower and a new note in it. Red it has to be. Without a word on it: they turn round, and so would the word. */
export const lucky = (p: Print, x: number, y: number, turn = 0, size = 1): void => void p.at(x, y, () => {
  solid(p, C.red, rect(-7.4, -11, 14.8, 22, 0.8), 2.2, 2)
  p.line(rect(-5.2, -8.8, 10.4, 17.6, 0.4), 1.1, C.yellow, true).line([[-6.6, -6], [0, -2.4], [6.6, -6]], 1.3, C.black)
  for (let i = 0; i < 5; i++) p.dot(Math.cos(i * 1.257 - 1.571) * 2.3, 3 + Math.sin(i * 1.257 - 1.571) * 2.3, 1.7, C.yellow)
  p.dot(0, 3, 1, C.red)
}, turn, size)
/** She is not asleep. She is not awake either. There is one for everybody, and she knows the order. */
const granMoney = (p: Print): void => {
  granBody(p)
  for (const [x, y, t] of [[-5, -38, -0.5], [1, -40, -0.16], [7, -38.6, 0.2]] as const) lucky(p, x, y, t, 0.74)
  arm(p, NUTBROWN, [-17, -58], [-23, -40], [-9, -31], 'fist', 6.8)
  lucky(p, 57, -72, 0.2, 1.06)
  p.shape(C.skin, curve([[41, -61], [47, -65], [54, -67], [58, -64.6], [56, -60], [49, -56], [42, -56]], true, 4), 1.6).line([[49, -62.6], [57, -63.6]], 1)
  arm(p, NUTBROWN, [16, -58], [28, -47], [41, -57.6], 'none', 6.8)
  granHead(p, 8, -78, 'shut', 'snore', 0.32, 1)
}
/** For him it is not about the money. Well, it is about the money. */
const tiMoney = (p: Print): void => {
  tiLeg(p, [-5, -56], [-16, -46], -24, 0.6, 16)
  tiLeg(p, [5, -56], [16, -48], 14, 0.3, 20)
  p.at(0, -58, () => tiTrunk(p))
  lucky(p, 0, -143, Math.PI / 2, 1.14)
  tiArm(p, [-12, -88], [-22, -105], [-15, -130], 'fist')
  tiArm(p, [12, -88], [22, -105], [15, -130], 'fist')
  tiHead(p, 0, -108, { eyes: 'laugh', brows: 'up', mouth: 'laugh', look: [0, -1.6] })
}
/** The pocket of the apron. Origin at the hip, like the apron. */
const pocket = (p: Print, open: number): void => {
  p.shape(CLOTH, curve([[-1, 7], [7, 7 - open], [15.6, 7], [15.4, 24], [12, 27], [3, 27], [-0.6, 24]], true, 4), 1.8)
  p.line(curve([[-0.6, 8.4], [7, 8.4 - open], [15.2, 8.4]]), 1.8, C.white)
}
/** "Give it to me, I'll look after it." Nobody has ever said it more kindly, and there is not a child in the country who has not heard it. */
const mumMoney = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => { mumTrunk(p); pocket(p, 0) }, 0.05)
  p.line(curve([[52, -84], [53, -89.6], [57, -92]]), 5.6).line(curve([[52, -84], [53, -89.6], [57, -92]]), 3, C.skin)
  p.shape(C.skin, curve([[44, -86], [54, -84.6], [62, -87], [70, -88.6], [72, -86], [65, -81], [56, -77], [44, -77.4]], true, 4), 1.7)
    .lines([[[61, -84.4], [69.4, -86.6]], [[59, -81.6], [66, -83.4]]], 1)
  arm(p, JUMPER, [15, -109], [24, -87], [45, -82], 'none', 7.8)
  arm(p, JUMPER, [-16, -109], [-24, -88], [-8, -76], 'fist', 7.8)
  mumHead(p, 4, -134, { eyes: 'laugh', brows: 'up', mouth: 'smile', look: [4, 1], tilt: 0.2 })
}
/** What envelope? */
const mumPocket = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => {
    mumTrunk(p)
    // Your sister's went the same way, and yours did, for eighteen years.
    lucky(p, 11, 2, 0.24, 0.8)
    lucky(p, 5, 0.6, -0.1, 0.94)
    pocket(p, -1.6)
  }, -0.03)
  arm(p, JUMPER, [16, -109], [27, -88], [15, -81], 'none', 7.8)
  p.shape(C.skin, curve([[14, -86], [8, -86], [2, -81], [3, -77], [9, -77.6], [15, -76]], true, 4), 1.6).lines([[[3.4, -80.6], [8, -81]]], 1)
  arm(p, JUMPER, [-16, -109], [-25, -90], [-20, -72], 'fist', 7.8)
  mumHead(p, -2, -135, { eyes: 'away', brows: 'up', mouth: 'whistle', look: [-3.8, 0.4], tilt: -0.13 })
}
/** He had it for eleven seconds. */
const tiRobbed = (p: Print): void => {
  tiLeg(p, [-5, -43], [-5, -29], -9)
  tiLeg(p, [5, -43], [5, -29], 1)
  p.at(0, -45, () => tiTrunk(p))
  tiArm(p, [-13, -74], [-22, -57], [-35, -61], 'open')
  tiArm(p, [13, -74], [22, -57], [35, -61], 'open')
  tiHead(p, 0, -92, { eyes: 'wet', brows: 'moved', mouth: 'press', look: [0, 1.6], tilt: 0.06, limp: true })
}

const tiJump = (p: Print): void => {
  tiLeg(p, [-5, -56], [-14, -44], -20, 0.5, 14)
  tiLeg(p, [5, -56], [15, -46], 10, 0.3, 18)
  p.at(0, -58, () => tiTrunk(p))
  tiArm(p, [-12, -88], [-22, -102], [-24, -118], 'open')
  tiArm(p, [12, -88], [22, -102], [25, -118], 'open')
  tiHead(p, 0, -108, { eyes: 'laugh', brows: 'up', mouth: 'laugh', look: [0, -1.4] })
}
/** Asleep on his feet. The leg he leans on is somebody else's: it stands from 12 to 28. */
const tiSleep = (p: Print): void => {
  tiLeg(p, [-6, -40], [-8, -28], -15)
  tiLeg(p, [3, -40], [0, -28], -5)
  p.at(-3, -42, () => tiTrunk(p), 0.12)
  tiHead(p, 5, -89, { eyes: 'shut', mouth: 'oh', look: [2.6, 1], tilt: 0.32 })
  tiArm(p, [-6, -72], [8, -58], [25, -61])
}
/** Half of him. The door post covers the rest, up to x = 0, and he holds on to it. */
const tiPeek = (p: Print): void => {
  p.inside([[0.6, -130], [60, -130], [60, 10], [0.6, 10]], () => {
    tiLeg(p, [2, -40], [2, -28], -2)
    p.at(-4, -42, () => tiTrunk(p), 0.1)
    tiHead(p, 4, -90, { brows: 'up', mouth: 'smile', look: [2, 0], tilt: 0.22 })
  })
  for (const y of [-64, -60, -56, -52]) p.line([[5, y], [-4, y + 0.6]], 5.4).line([[5, y], [-4, y + 0.6]], 3, C.skin)
}

// Your sister, and everybody ----------------------------------------------------------------------

/** The head from the scooter, without anything on it. */
export const sisHead = (p: Print, x: number, y: number, tilt: number, shut: boolean, look = 0): void => {
  p.at(x, y, () => {
    p.shape(C.black, curve([[-12, 2], [-22, 8], [-25, 22], [-21, 33], [-17, 27], [-13, 16]], true), 1.7).line([[-19, 9], [-14, 12]], 2.6, WEAR.heart)
    p.shape(C.skin, oval(0, 0, 14, 15), 2.2)
    p.fill(C.pink, oval(-8.6 + look, 6, 3.2, 2.5), 0).fill(C.pink, oval(8.8 + look, 6, 3.2, 2.5), 0)
    for (const s of [-1, 1]) {
      const u = s * 5.8 + look
      p.line(curve(shut ? [[u - 3.2, -1], [u, 1.4], [u + 3.2, -1]] : [[u - 2.9, 0.6], [u, -2], [u + 2.9, 0.6]]), 1.9)
      p.line(curve(shut ? [[s * 2.6 + look, -7.6], [s * 6 + look, -6.6], [s * 9.4 + look, -4]] : [[s * 3.2 + look, -7.4], [s * 6.2 + look, -6.8], [s * 9.4 + look, -4]]), 1.6)
    }
    p.line(curve([[-5.2 + look, 7.4], [look, 10.4], [5.4 + look, 7.4]]), 1.8)
    p.shape(C.black, curve([[-15, 3], [-15.4, -8], [-10, -17], [0, -20], [10, -17], [15.4, -8], [15, 3], [12.6, -4], [6, -9.6], [0, -12], [-6, -9.6], [-12.6, -4]], true), 1.6)
    p.lines([curve([[-4, -19], [-9, -25], [-14, -25]]), curve([[6, -19], [10, -25]])], 1.3)
  }, tilt)
}

/** Seventeen hundred kilometres, for this. */
const tiHug = (p: Print): void => {
  // Her, on her knees.
  p.shape(WEAR.cream, curve([[-40, -15], [-52, -14], [-62, -7], [-61, -1.6], [-52, -1], [-40, -2]], true, 4), 1.7)
  p.line(curve([[-41, -17], [-54, -15.6], [-64, -8]]), 4.4).line(curve([[-41, -17], [-54, -15.6], [-64, -8]]), 2.4, C.brick).line(curve([[-56, -13], [-54, -6], [-49, -2]]), 3.4)
    .line(curve([[-56, -13], [-54, -6], [-49, -2]]), 1.7, C.brick)
  solid(p, C.blue, limb([[2, -8.4, 8.4], [-20, -8, 8], [-42, -8, 7]]), 3, 2.3)
  solid(p, C.blue, limb([[-14, -44, 10.6], [-4, -24, 9.8], [2, -10, 9]], true), 3, 2.3)
  // Him, from behind, on his toes.
  tiLeg(p, [27, -42], [27, -28], 18, 0.6)
  tiLeg(p, [34, -42], [35, -28], 27, 0.6)
  solid(p, WEAR.jumper, curve([[-17, -88], [-6, -95], [6, -93], [14, -84], [12, -64], [4, -40], [-14, -34], [-28, -40], [-27, -62]], true), 4, 2.4)
  solid(p, LEAFY, curve([[14, -76], [26, -80], [36, -76], [43, -62], [45, -40], [30, -35], [18, -38], [15, -56]], true), 3, 2.3)
  sisHead(p, 2, -106, 0.2, true, 2)
  p.at(26, -95, () => {
    p.lines([curve([[2, -15], [4, -21], [9, -22.4]]), curve([[-1, -16], [-1, -22.4], [3, -26]])], 2)
    p.shape(C.skin, oval(0, 2, 14, 13.4), 2.1)
    p.shape(C.black, curve([[-14, 5], [-15.6, -7], [-9, -16], [1, -18.4], [11, -15.4], [16, -6], [15, 5], [9, 10.6], [0, 9], [-8, 11]], true), 1.8)
    p.line(curve([[-15, 2], [-15.4, -8], [-9, -16], [0, -18.6]]), 1.5, C.grey).shape(C.skin, oval(7, 4, 3.6, 4.6), 1.7)
  }, -0.12)
  cup(p, -9, -86, -1.9)
  tiArm(p, [18, -74], [4, -82], [-8, -86], 'none')
  arm(p, WEAR.jumper, [-10, -86], [2, -62], [26, -62], 'none', 7.4)
  p.shape(C.skin, curve([[26, -66], [32, -68], [39, -65], [40, -60], [33, -57], [26, -58]], true, 4), 1.6).lines([[[34, -65], [39, -63]], [[33, -61], [38.6, -60]]], 1)
}

/** The yellow dog of the house. He has known for an hour. */
const FUR = '#dda23f'
const muzzle = (p: Print): void => {
  p.shape(FUR, curve([[-12, -8], [-13, -20], [-3, -12]], true, 4), 1.9)
  solid(p, FUR, curve([[-14, 4], [-14, -8], [-4, -13], [7, -10], [12, -3], [22, 0], [23, 6], [14, 10], [2, 12], [-8, 12]], true), 2.6, 2.3)
  p.shape(C.white, curve([[8, 2], [16, -1], [22.6, 0.6], [23, 6], [14, 9.6], [6, 9]], true, 4), 1.2)
  p.shape(C.red, curve([[8, 8], [14, 9], [12, 15], [6, 17], [5, 12]], true, 4), 1.4)
  p.line(curve([[21, 6], [13, 9], [6, 6.4]]), 1.7).dot(22, 0.6, 2.7).dot(4.6, -2.4, 2)
  p.shape(FUR, curve([[-6, -10], [-4, -23], [4, -11]], true, 4), 1.9).line([[-2, -12], [-2.6, -18]], 1.2, C.brown)
}
const dogRun = (step: boolean) => (p: Print): void => {
  const leg = (far: boolean, ...all: readonly (readonly [number, number, number])[]): void => solid(p, far ? blend(FUR, C.black, 0.24) : FUR, limb(all, true), 1.6, 2)
  if (step) {
    leg(true, [-18, -28, 8], [-32, -20, 4.6], [-46, -10, 3.2], [-52, -12, 2.6])
    leg(true, [22, -30, 6], [36, -24, 4], [48, -12, 3], [53, -11, 2.8])
    p.shape(FUR, curve([[-30, -34], [-42, -42], [-52, -40], [-56, -48], [-46, -52], [-34, -44], [-25, -38]], true), 2)
    leg(false, [-24, -30, 9], [-38, -24, 5], [-54, -17, 3.4], [-60, -20, 2.8])
    leg(false, [26, -32, 6.4], [42, -30, 4.2], [56, -20, 3.2], [61, -20, 2.8])
  } else {
    leg(true, [-16, -28, 8], [-12, -16, 4.6], [4, -8, 3.2], [9, -8, 2.8])
    leg(true, [18, -28, 6], [12, -16, 4], [0, -10, 3], [-3, -7, 2.8])
    p.shape(FUR, curve([[-29, -36], [-38, -46], [-36, -57], [-26, -58], [-26, -52], [-31, -50], [-28, -43], [-22, -40]], true), 2)
    leg(false, [-23, -30, 9], [-24, -16, 5], [-9, -4, 3.4], [-3, -4, 2.8])
    leg(false, [24, -30, 6.4], [21, -16, 4.2], [11, -5, 3.2], [16, -3, 2.8])
  }
  const body = step ? curve([[-33, -32], [-26, -39], [-8, -40], [12, -40], [28, -46], [34, -36], [30, -25], [14, -24], [-6, -28], [-20, -24], [-30, -24]], true)
    : curve([[-32, -32], [-26, -41], [-8, -44], [10, -42], [26, -46], [33, -36], [29, -25], [12, -21], [-6, -27], [-18, -22], [-28, -23]], true)
  solid(p, FUR, body, 3, 2.3)
  p.inside(body, () => p.fill(C.white, oval(14, -20, 16, 6), 0)).line(body, 2.3, C.black, true)
  p.lines(step ? [curve([[-12, -36], [-9, -29], [-14, -24]]), curve([[20, -36], [19, -30], [24, -26]])]
    : [curve([[-13, -38], [-10, -31], [-13, -25]]), curve([[19, -37], [17, -30], [20, -25]])], 1.3)
  p.at(38, step ? -50 : -52, () => muzzle(p), step ? 0.06 : -0.08)
}

/** Standing still is the hardest thing he knows. His tail has never learned it. */
const dogWag = (up: boolean) => (p: Print): void => {
  const leg = (far: boolean, ...all: readonly (readonly [number, number, number])[]): void => solid(p, far ? blend(FUR, C.black, 0.24) : FUR, limb(all, true), 1.6, 2)
  leg(true, [-16, -28, 8], [-13, -16, 4.6], [-16, -4, 3.2], [-10, -3.4, 2.8])
  leg(true, [19, -28, 6], [18, -15, 4], [16, -4, 3], [21, -3.4, 2.8])
  const tail: Pt[] = up ? [[-29, -36], [-38, -44], [-42, -56], [-34, -63], [-30, -58], [-34, -53], [-29, -44], [-22, -40]]
    : [[-28, -36], [-34, -46], [-29, -59], [-18, -61], [-17, -55], [-24, -52], [-25, -44], [-20, -40]]
  p.shape(FUR, curve(tail, true), 2)
  leg(false, [-23, -30, 9], [-27, -16, 5], [-26, -4, 3.4], [-20, -3, 2.8])
  leg(false, [25, -30, 6.4], [26, -15, 4.2], [25, -4, 3.2], [31, -3, 2.8])
  const body = curve([[-32, -32], [-26, -41], [-8, -44], [10, -42], [26, -46], [33, -36], [29, -25], [12, -21], [-6, -27], [-18, -22], [-28, -23]], true)
  solid(p, FUR, body, 3, 2.3)
  p.inside(body, () => p.fill(C.white, oval(14, -20, 16, 6), 0)).line(body, 2.3, C.black, true)
  p.lines([curve([[-13, -38], [-10, -31], [-13, -25]]), curve([[19, -37], [17, -30], [20, -25]])], 1.3)
  p.at(37, -55, () => muzzle(p), -0.3)
}

// The table ---------------------------------------------------------------------------------------

const small = (p: Print, x: number, y: number): void => {
  p.shape(C.white, oval(x, y - 6, 7.4, 2.8), 1.4)
  solid(p, C.white, curve([[x - 7.6, y - 6], [x + 7.6, y - 6], [x + 5, y], [x - 5, y]], true, 4), 2, 1.6)
}
const plate = (p: Print, x: number, y: number, r: number): void => void p.shape(C.white, oval(x, y, r, r * 0.3), 1.6).line(oval(x, y - 0.4, r * 0.78, r * 0.2), 0.9, C.blue, true)

/** Shoes off before you sit down: Dad's and Mum's, still mixed up, then Gran, your sister, Tí. The dusty ones at the end are yours. */
export const shoes = (p: Print, from = 34, step = 20.4): void => {
  const all: readonly (readonly [far: string, near: string, size: number])[] = [[HERS, COMB, 1], [COMB, HERS, 1], [C.leaf, C.leaf, 0.86], [C.brick, C.brick, 0.94],
    [C.yellow, C.yellow, 0.7], [C.dark, C.dark, 1.1]]
  let x = from
  for (const [far, near, size] of all) {
    for (const [colour, u] of [[far, 5], [near, 0]] as const)
      p.at(x + u * size, -0.4 - u * 0.56, () => p.shape(colour, curve([[-7, -2], [-5, -5.4], [2, -4.6], [8, -2.4], [8.4, 0], [-7, 0]], true, 4), 1.5), 0, size)
    x += step * size
  }
}

/** Your helmet, put down where you took it off. A petal from the road is still on it. */
export const yours = (p: Print, x: number, y: number, size = 1): void => void p.at(x, y, () => {
  p.line(curve([[-10, -1], [-17, 2.6], [-6, 3.4], [4, 1.8], [10, -1]]), 2)
  p.shape(C.dark, curve([[14, -8.6], [24, -7.4], [31, -3], [30, -0.6], [16, -0.6]], true, 4), 1.9)
  const shell = curve([[-17, -1], [-19, -11], [-11, -22.6], [2, -25], [14, -18.6], [19, -7], [18, -1.4], [4, 0], [-10, 0]], true)
  solid(p, C.yellow, shell, 4, 2.3)
  p.inside(shell, () => p.line(curve([[-7, -26], [-1.6, -15], [-2, 2]]), 5, C.red)).line(shell, 2.3, C.black, true)
  p.line(curve([[-14.4, -11], [-12.6, -16], [-9.4, -19.6]]), 2, C.white).dot(-10.6, -4.6, 1.3)
  p.fill('#f3b7bd', curve([[5.4, -13], [7, -18], [10.6, -19.6], [13, -16], [11, -12.4], [8.4, -13.6]], true, 4), 0)
    .line(curve([[7, -13.4], [9.4, -16], [11, -18.4]]), 1, C.red)
}, 0, size)

const table = (p: Print): void => {
  const mat: Path = [[-136, -36], [138, -36], [161, -5], [-161, -5]]
  solid(p, '#e2cd96', mat, 0, 2.2)
  p.inside(mat, () => {
    for (const [t, c, w] of [[0.1, C.red, 3], [0.2, C.leaf, 1.6], [0.86, C.leaf, 1.6], [0.93, C.red, 3]] as const)
      p.line([[-136 - 25 * t, -36 + 31 * t], [138 + 23 * t, -36 + 31 * t]], w, c)
    for (const s of [-1, 1]) p.line([[s * 128, -36], [s * 151, -5]], 3, C.red)
  }).line(mat, 2.2, C.black, true)

  // Your sister, and Tí, who has to call everybody to the table by name before he may touch anything.
  solid(p, C.blue, curve([[34, -26], [40, -36], [96, -36], [104, -28], [98, -20], [38, -20]], true), 3, 2.2)
  solid(p, WEAR.jumper, curve([[56, -78], [70, -81], [84, -78], [89, -64], [88, -44], [90, -26], [50, -26], [52, -44], [51, -64]], true), 4, 2.3)
  p.line(curve([[51, -31], [70, -28.6], [89, -31]]), 1.4).shape(WEAR.jumper, curve([[60, -81], [70, -84], [80, -81], [78, -76], [70, -74], [62, -76]], true, 4), 1.7)
  sisHead(p, 68, -97, -0.08, false, -1.4)
  solid(p, C.blue, curve([[104, -22], [108, -34], [128, -34], [136, -24], [130, -16], [108, -16]], true), 3, 2.1)
  tiArm(p, [128, -62], [140, -70], [146, -84], 'open')
  p.at(118, -34, () => tiTrunk(p), -0.08, 0.96)
  tiHead(p, 114, -83, { eyes: 'laugh', brows: 'up', mouth: 'laugh', look: [-1.6, 0], tilt: -0.1 })
  arm(p, WEAR.jumper, [84, -72], [100, -56], [104, -44], 'none', 6.8)
  // Her bowl is in her hand already, but nobody begins before you sit down.
  p.shape(C.white, oval(67, -53.4, 9, 3), 1.5).shape(C.white, curve([[59, -53], [62, -57.6], [67, -59], [72, -57.4], [75, -53]], true, 4), 1.4)
  solid(p, C.white, curve([[58, -53], [76, -53], [73, -45.6], [68, -43.6], [65, -43.6], [61, -45.6]], true, 4), 2, 1.8)
  p.line(curve([[60.4, -49.6], [67, -48.4], [73.8, -49.6]]), 1.2, C.blue)
  arm(p, WEAR.jumper, [56, -72], [47, -55], [58, -45], 'fist', 6.8)

  // The dog, who has not been asked, and is not looking at anything in particular.
  p.at(44, -50, () => {
    for (const s of [-1, 1]) p.shape(FUR, curve([[s * 3, -9], [s * 9.6, -20], [s * 11, -5]], true, 4), 1.8)
    solid(p, FUR, curve([[-11, -4], [-7, -11], [7, -11], [11, -4], [9, 5], [5, 12], [-5, 12], [-9, 5]], true), 2.4, 2.1)
    p.shape(C.white, oval(-0.6, 6.4, 5.4, 5), 1.2).dot(-1, 3.6, 2.6).line([[-1, 5], [-1, 8]], 1.3)
    for (const s of [-1, 1]) p.dot(s * 5.4 - 0.8, -1.6, 1.8)
  })

  // Gran, awake for once.
  p.at(8, -14, () => {
    solid(p, NUTBROWN, curve([[-10, -56], [0, -58], [10, -56], [18, -48], [23, -30], [24, -10], [-24, -10], [-23, -30], [-18, -48]], true), 4, 2.3)
    p.shape(C.leaf, curve([[-13, -58], [0, -54], [13, -58], [14, -51], [0, -46], [-14, -51]], true, 4), 1.8)
    arm(p, NUTBROWN, [-16, -46], [-21, -30], [-8, -24], 'fist', 6.4)
    arm(p, NUTBROWN, [16, -46], [21, -30], [9, -24], 'fist', 6.4)
    granHead(p, 0, -70, 'laugh', 'smile', 0.05, -0.6)
  })

  // Mum. Whatever is best on the tray she has already picked out for you.
  solid(p, SILK, curve([[-88, -26], [-84, -37], [-34, -37], [-28, -27], [-36, -20], [-80, -20]], true), 3, 2.2)
  p.at(-58, -34, () => mumTrunk(p, false), 0.03, 0.96)
  arm(p, JUMPER, [-73, -73], [-81, -56], [-78, -40], 'none', 7)
  // She does not look at the food, nor at any of them. She looks at the cushion.
  mumHead(p, -55, -96, { eyes: 'half', brows: 'moved', mouth: 'still', look: [3.8, 3], tilt: 0.17 })

  // Dad pours.
  solid(p, SLACKS, curve([[-152, -14], [-146, -26], [-118, -28], [-92, -20], [-86, -10], [-98, -5], [-146, -5]], true), 3, 2.3)
  p.shape(C.brown, curve([[-98, -18], [-88, -19], [-78, -13], [-78, -8], [-96, -7]], true, 4), 1.7).line(curve([[-140, -8], [-122, -14], [-104, -10]]), 1.6)
  arm(p, COAT, [-116, -62], [-98, -50], [-84, -44], 'fist', 7)
  solid(p, COAT, curve([[-149, -18], [-150, -44], [-142, -64], [-128, -74], [-114, -73], [-110, -62], [-114, -40], [-116, -18]], true), 4, 2.4)
  p.shape(C.white, curve([[-122, -77], [-112, -74], [-110, -66], [-118, -69]], true, 4), 1.5)
  dadSide(p, -110, -88, { eyes: 'shut', brows: 'up', mouth: 'smile', tilt: 0.12 })

  // The tray.
  solid(p, '#b98a33', curve([[-66, -24], [-60, -14], [0, -8], [64, -14], [70, -24], [2, -20]], true), 3, 2)
  p.shape('#dfae4a', oval(2, -25, 67, 12.6), 2.2).line(oval(2, -25.4, 61, 10.4), 1.1, C.brown, true)
  plate(p, -38, -30.6, 16)
  for (const [x, y, t] of [[-46, -33.6, 0.2], [-38, -36.2, -0.2], [-30, -33.6, 0.3], [-39, -31.6, 0]] as const)
    p.at(x, y, () => solid(p, C.yellow, curve([[-6, 1], [-4, -4], [3, -4.6], [6.4, 0], [2, 3.4]], true, 4), 1.6, 1.4), t)
  p.dot(-33, -30.4, 1.6, C.leaf).dot(-43, -29.8, 1.4, C.red)
  plate(p, 38, -30.4, 17)
  solid(p, '#6d8c3f', [[25, -35], [48, -36.6], [53, -31], [24, -30]], 2, 1.7)
  p.lines([[[32, -35.4], [31, -30.2]], [[40, -36], [40.6, -30.4]]], 1.1).fill('#f3dc9a', [[24, -30], [53, -31], [52.4, -27.6], [25, -27]], 0)
    .line([[24, -30], [53, -31], [52.4, -27.6], [25, -27]], 1.4, C.black, true).lines([[[29, -28.4], [48, -29.4]]], 1.5, C.pink)
  small(p, 58, -18.6)
  small(p, -56, -20)

  // Dad's tea.
  p.at(-72, -52, () => {
    p.line(curve([[-10, -6], [-17, -8], [-17, 2], [-9, 2]]), 2.4).line(curve([[8, -1], [13, -5], [17, -4]]), 5).line(curve([[8, -1], [13, -5], [17, -4]]), 2.4, C.brick)
    solid(p, C.brick, curve([[-9, -6], [0, -9], [9, -6], [9, 3], [5, 7], [-5, 7], [-9, 3]], true, 4), 2.4, 1.9)
    p.line([[-4, -9], [4, -9]], 1.8).dot(0, -10.6, 1.8)
  }, 0.5)
  p.line(curve([[-57, -46], [-54.6, -40], [-54.4, -28]]), 1.8, C.ochre)
  p.shape(C.skin, curve([[-88, -58], [-82, -62], [-77, -57], [-80, -51], [-87, -51]], true, 4), 1.6)
  arm(p, COAT, [-128, -62], [-110, -48], [-90, -56], 'none', 7.2)

  // Yours.
  const cushion = curve([[-42, -6], [-38, -11.4], [-14, -13], [10, -11.4], [14, -6], [10, -1.4], [-14, 0], [-38, -1.4]], true)
  solid(p, C.red, cushion, 3, 2.2)
  sprigs(p, cushion, [[-34, -7], [-26, -3.4], [-20, -9], [-9, -4], [-2, -9], [5, -4], [9, -8.4]])
  p.line(cushion, 2.2, C.black, true)
  bowl(p, -14, -24, 0.86, false)
  arm(p, JUMPER, [-43, -72], [-30, -54], [-20, -53], 'fist', 7)
  p.line([[-16, -53], [-3, -42]], 2.8).line([[-16, -53], [-3, -42]], 1.3, C.brown).line([[-15, -55], [0, -44]], 2.8).line([[-15, -55], [0, -44]], 1.3, C.brown)
  p.shape(C.pink, curve([[-7, -43], [-1, -47], [4, -43], [2, -38], [-5, -38.4]], true, 4), 1.6)
  // It is hot. A bowl for nobody would be cold.
  p.faint(0.9, () => p.lines([curve([[-25, -37], [-29, -45], [-23, -54], [-28, -64], [-24, -73]]),
    curve([[-13, -40], [-17, -50], [-10, -60], [-15, -70], [-11, -80]]),
    curve([[1, -36], [5, -45], [0, -54], [5, -62], [2, -68]])], 2.4, C.white))
  shoes(p, 64, 18)
}

const at = (draw: (p: Print) => void, w = 80, h = 176): Figure => ({ w, h, draw })
export const family: Company = {
  cuts: {
    dadSit: at(dadSit, 150, 132), dadSee: at(dadSee, 150, 136), dadStand: at(dadStand), dadBag: at(dadBag(false), 120, 180), dadBag1: at(dadBag(true), 120, 180),
    // Put down where he sat, it stands exactly where he got up.
    bucket: at(bucket, 60, 40),
    dadPush0: at(dadPush(false), 150, 160), dadPush1: at(dadPush(true), 150, 160), dadArms: at(dadArms, 130), dadLook: at(dadLook, 100), dadLaugh: at(dadLaugh, 100),
    mumWait: at(mumWait), mumWave0: at(mumWave(true), 120, 186), mumWave1: at(mumWave(false), 130, 170), mumCome: at(mumCome(false), 140), mumCome1: at(mumCome(true), 140),
    mumCount: at(mumCount(false), 126, 182), mumCount1: at(mumCount(true), 126, 182),
    mumHands: at(mumHands(-159), 140, 182), mumServe: at(mumServe, 144), mumSmile: at(mumSmile, 80, 162),
    granMoney: at(granMoney, 134, 110), tiMoney: at(tiMoney, 90, 158),
    mumMoney: at(mumMoney, 148, 166), mumPocket: at(mumPocket, 80, 166), tiRobbed: at(tiRobbed, 108, 122),
    granSleep: at(granDoze(false), 72, 110), granEye: at(granDoze(true), 72, 110), granCake: at(granCake, 130, 110),
    tiPeek: at(tiPeek, 60, 122), tiRun0: at(tiRun(false), 100, 122), tiRun1: at(tiRun(true), 110, 124), tiStand: at(tiStand, 70, 122), tiJump: at(tiJump, 90, 140),
    tiSleep: at(tiSleep, 74, 118), tiHug: at(tiHug, 132, 134),
    dogRun0: at(dogRun(false), 130, 78), dogRun1: at(dogRun(true), 134, 78), dogWag0: at(dogWag(false), 130, 84), dogWag1: at(dogWag(true), 130, 84),
    table: at(table, 330, 130),
  },
}
