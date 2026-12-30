import { C, type Print, blend, curve, oval, rect, type Path, type Pt } from '../art/ink.ts'
import { steady } from '../art/people.ts'
import type { Company } from './cast.ts'
import { CLOTH, JUMPER, SILK, ankle, arm, band, bend, bow, features, fist, foot, mumHead, mumTrunk, yours, type Mood } from './family.ts'
import { limb, solid } from './ninja.ts'

/**
 * You, off your motorbike at last. Seventeen hundred kilometres, and now the ground does not move, and everybody can see your hair.
 */

const HAIR = '#2c242b'
/** Where the light runs along it. */
const SHEEN = '#8a7f86'
/** The jeans, from where the raincoat ended. */
const WET = blend(C.blue, C.black, 0.36)
const MUD = '#8d7450'
const INSIDE = '#8c2f20'
/** An ear that has been folded for four days. */
const EAR = blend(C.skin, C.red, 0.22)

/** A path moved, turned and stretched, so that it can be coloured afterwards with the light still coming from the left. */
const put = (path: Path, x: number, y: number, a = 0, sx = 1, sy = Math.abs(sx)): Pt[] => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return path.map(([u, v]): Pt => [x + u * sx * c - v * sy * s, y + u * sx * s + v * sy * c])
}

// The helmet --------------------------------------------------------------------------------------

/** The one from the road, seen from the side, its origin in the middle of the opening. */
const SHELL = curve([[-17, 4], [-18, -8], [-9, -19], [4, -20], [15, -12], [18, -2], [4, -3], [-10, 2]], true)
const STRIPE = curve([[-10, -18], [-5, -10], [-6, 0]])

/** A petal from the road is still on it. */
const petal = (p: Print, on: (path: Path) => Pt[]): void => void p.fill('#f3b7bd', on(curve([[5.4, -9], [7, -14], [10.6, -14.6], [11.6, -11], [9.4, -7.4]], true, 4)), 0)
  .line(on(curve([[6.6, -9], [8.4, -11.6], [10, -13.4]])), 1, C.red)

/** `inner` is how much of its inside can be seen, `flip` turns it upside down. */
const helmet = (p: Print, x: number, y: number, a = 0, sx = 1, sy = 1, inner = 3): void => {
  const on = (path: Path): Pt[] => put(path, x, y, a, sx, sy)
  p.shape(C.dark, on(curve([[-16.4, 3], [-9, 1], [4, -4], [17, -3], [13, inner - 1], [-2, inner + 3], [-13, inner + 3.6]], true, 4)), 1.7)
  p.shape(C.dark, on(curve([[14, -5.6], [20, -4.6], [27, -1.4], [26, 1], [17, -0.6]], true, 4)), 1.7)
  solid(p, C.yellow, on(SHELL), 3.2, 2.5)
  p.line(on(STRIPE), 2.8, C.red)
  petal(p, on)
}

/** Hanging by its strap, forgotten. Origin where the strap is held. */
const hung = (p: Print, x: number, y: number, a = 0, sx = 1): void => {
  const [[hx, hy]] = put([[2, 25]], x, y, a, sx) as [Pt]
  const turn = a + 0.3 * sx
  /** From the hand to a place on the rim. */
  const strap = (u: number, v: number, by: number): void => {
    const [[ex, ey]] = put([[u, v]], hx, hy, turn, sx, -1) as [Pt]
    p.line(curve([[x, y], [(x + ex) / 2 + by * sx, (y + ey) / 2 - 2], [ex, ey]]), 1.7)
  }
  strap(-13, 1, -4)
  helmet(p, hx, hy, turn, sx, -1, 2)
  strap(9, -5, 3)
}

// Vàng --------------------------------------------------------------------------------------------

const flap = (p: Print, turn: number): void => void p.at(-6, -7, () => p.shape(C.brown, curve([[0, 0], [-9, -2.6], [-13, 2], [-8, 5.6], [0, 4]], true, 5), 1.7), turn)
/** His head from the side, as on the road, and as much of his neck as the jacket lets out. */
const vang = (p: Print, x: number, y: number, a = 0, ear = 0, sx = 1): void => void p.at(x, y, () => {
  p.shape(C.ochre, curve([[-9, -4], [4, -2], [4, 5], [2, 10], [-11, 10], [-13, 4]], true, 4), 2)
  p.line(curve([[-12, 6], [-4, 8.4], [3.4, 5.6]]), 3, C.brick)
  p.shape(C.ochre, curve([[-13, -6], [-4, -12], [5, -8], [16, -3], [15, 3], [4, 5], [-6, 6], [-13, 2]], true), 2.1)
  p.shape(C.white, curve([[4, -3], [16, -2], [15, 3], [5, 4]], true, 4), 1.1).dot(15.6, -2, 2).dot(1.6, -5.4, 1.6)
  flap(p, ear)
}, a, sx, Math.abs(sx))

/** The same, turned to us. A snout seen from the front is mostly nose. Origin between the eyes. */
const vangFace = (p: Print, x: number, y: number, a = 0): void => void p.at(x, y, () => {
  p.shape(C.ochre, curve([[-9, -5], [-4, -10], [4, -10], [9, -5], [8.6, 1], [5.4, 7], [4.6, 13], [0, 15.6], [-4.6, 13], [-5.4, 7], [-8.6, 1]], true), 2.1)
  p.shape(C.white, curve([[0, -1], [2.8, 5], [4.8, 11], [3.6, 14.4], [0, 15.4], [-3.6, 14.4], [-4.8, 11], [-2.8, 5]], true, 4), 1.1)
  p.shape(C.black, curve([[-3, 8.6], [0, 7.6], [3, 8.6], [1.6, 11.4], [0, 12], [-1.6, 11.4]], true, 4), 0.8).line([[0, 11.6], [0, 14]], 1.1)
  p.dot(-4.8, -1.4, 1.8).dot(4.8, -1.4, 1.8)
  p.shape(C.brown, curve([[-3.6, -10], [-9, -13], [-14.4, -7], [-14.6, 1], [-10.4, 1.4], [-8, -4]], true, 4), 1.7).shape(C.brown, curve([[3.4, -10], [6, -17.6], [12, -21], [14, -14], [10, -5]], true, 4), 1.7)
}, a)
const paws = (p: Print, x: number, y: number): void => { for (const u of [-6, 5]) p.shape(C.ochre, oval(x + u, y, 3.8, 3), 1.6).line([[x + u, y - 1], [x + u, y + 2]], 1) }

// The head ----------------------------------------------------------------------------------------

/** Dad has two hairs that stand up, and so has the boy. You have them too, and four days in a helmet have made them stronger. */
const TUFT: Path = [...curve([[-4.6, 0], [-6.4, -3.4], [-10.6, -5.6]], false, 3), ...curve([[-10.6, -5.6], [-7, -5.4], [-4.4, -4]], false, 3), ...curve([[-4.4, -4], [-4.8, -8.6], [-7.6, -12.6]], false, 3),
  ...curve([[-7.6, -12.6], [-2.8, -9.4], [-0.2, -5]], false, 3), ...curve([[-0.2, -5], [0.6, -7.6], [2.4, -9.6]], false, 3), ...curve([[2.4, -9.6], [3.2, -4.6], [4.4, 0]], false, 3)]
/** All the hair in one piece: along the edge from the right of the tuft round to the left of it, and up. */
const mop = (p: Print, edge: Path, x: number, y: number): void => void p.shape(HAIR, [...curve(edge, false, 5), ...put(TUFT, x, y)], 1.8)

type Lids = 'open' | 'half' | 'shut'
interface Look { eyes?: Lids; mouth?: 'begun' | 'still' | 'breath'; lift?: number; tilt?: number }

/** From the side. The nose is the one that has been looking out from under the helmet for 1,700 km. */
const side = (p: Print, x: number, y: number, { eyes = 'open', mouth = 'begun', lift = 0, tilt = 0 }: Look = {}): void => void p.at(x, y, () => {
  p.shape(C.skin, curve([[-10, -8], [-4, -16], [6, -17], [11.6, -12.6], [13, -5], [14.4, -1.6], [16.6, 1], [16, 3], [13.8, 4.2], [14.4, 8], [12.6, 13], [7.4, 16.4], [0, 15.4], [-7, 8]], true), 2.2)
  p.fill(C.pink, oval(6, 6, 3.4, 2.8), 0)
  if (eyes === 'shut') p.line(curve([[5.6, -2.4], [8.6, -0.2], [11.6, -2.2]]), 1.9)
  else p.dot(9.2, -2.2, 2)
  p.line(curve([[4.8, -7.4 - lift * 0.4], [8.6, -9 - lift], [12, -7.8 - lift]]), 2, HAIR)
  if (mouth === 'breath') p.shape(C.brick, oval(12.6, 9, 1.6, 1.9), 1.4)
  else p.line(curve(mouth === 'still' ? [[8.6, 9.4], [11, 10], [13.4, 9.2]] : [[7.6, 8], [9.6, 10.4], [13.4, 9.6]]), 1.7)
  p.shape(EAR, oval(-3, 1.6, 3.6, 5), 1.7).line(curve([[-4, -1], [-1.4, 1], [-3.2, 3.8]]), 1)
  // Flat on top, a ditch where the rim was, and below it everything that had no room inside.
  mop(p, [[-1, -18.8], [6, -18.6], [11.4, -16.4], [12.8, -12.6], [11.6, -9.4], [6.4, -9], [1, -6], [-5, -4], [-7, 2], [-5.6, 9], [-7.6, 17], [-11.6, 12.6], [-18, 17.4], [-18.4, 11],
    [-26.4, 9.6], [-19, 4.4], [-15.4, -2.4], [-12.8, -7.4], [-13.2, -12], [-11.6, -16.4], [-9.6, -17.8]], -5, -18)
  p.lines([curve([[-11, -8.6], [-7.6, -9.4], [-4.4, -9.6]]), curve([[-1.6, -10], [2, -10.8], [5.6, -11.6]]), curve([[-12.6, -3.4], [-14.4, 2], [-18, 6.6]]), curve([[-9.4, -1], [-10.6, 5], [-12, 9.4]])], 1.3, SHEEN)
    .lines([curve([[-9.4, -14.4], [-5, -16.4], [1, -16.6]])], 1.4, SHEEN)
}, tilt)

type Turned = Omit<Mood, 'eyes'> & { eyes?: Lids | 'laugh' }

/** From the front, or half turned: `look` moves everything in the face across the head, as in the family. */
const face = (p: Print, x: number, y: number, { eyes = 'open', ...mood }: Turned): void => {
  const [dx, dy] = mood.look ?? [0, 0]
  p.at(x, y, () => {
    const on = curve([[-14, -8], [-14.8, 1], [-12.4, 10], [-6, 15.8], [0, 17], [6, 15.8], [12.4, 10], [14.8, 1], [14, -8], [7, -15], [-7, -15]], true)
    p.fill(C.skin, on).inside(on, () => { for (const s of [-1, 1]) p.fill(C.pink, oval(s * 9 + dx, 6.4 + dy, 3.6, 2.9), 0) }).line(on, 2.2, C.black, true)
    // Half shut is not cross, only tired: the lid hangs, and there is a second line over it.
    if (eyes === 'half') for (const s of [-1, 1]) p.line(curve([[s * 6.4 - 3.4 + dx, -3 + dy], [s * 6.4 + dx, -4 + dy], [s * 6.4 + 3.4 + dx, -3 + dy]]), 1)
    features(p, { ...mood, eyes: eyes === 'half' ? 'shut' : eyes }, HAIR)
    mop(p, [[2, -18.8], [8.6, -18.4], [13.4, -15.4], [14.8, -11.6], [14.6, -8], [16.8, -3], [20, 3.6], [27, 9.4], [19.4, 11], [18.6, 17.6], [13, 12.6], [13.6 + dx * 0.2, 5],
      [12.6 + dx * 0.3, -3], [10.8 + dx * 0.4, -7.4], [7.6 + dx * 0.5, -8.6], [5.4 + dx * 0.5, -10.4], [1 + dx * 0.5, -10.2], [-2.6 + dx * 0.5, -7], [-6 + dx * 0.5, -10.4], [-10 + dx * 0.4, -7.6],
      [-12.6 + dx * 0.3, -3], [-13.6 + dx * 0.2, 5], [-13, 12.6], [-18.6, 17.6], [-19.4, 11], [-27, 9.4], [-20, 3.6], [-16.8, -3], [-14.6, -8], [-14.8, -11.6], [-13.4, -15.4], [-7.6, -18.4]], -3, -18.4)
    p.lines([curve([[-12.8, -9.4], [-9.4, -11.6], [-5.6, -12.6]]), curve([[-2, -13], [3, -13]]), curve([[7, -12.2], [11, -10.4]]), curve([[-11, -14.6], [-6.6, -16.6], [-0.4, -16.8]])], 1.4, SHEEN)
      .lines([curve([[-14.8, -3], [-17.4, 3.6], [-21, 7.8]]), curve([[14.8, -3], [17, 3.6], [20, 7.6]])], 1.3, SHEEN)
  }, mood.tilt ?? 0)
}

/** From behind, chin up, with a little of the right cheek. */
const nape = (p: Print, x: number, y: number, a = 0): void => void p.at(x, y, () => {
  p.shape(C.skin, curve([[6, -12], [13, -8.6], [15.4, -3], [16.4, 0.6], [15.4, 7], [11, 13], [5, 14]], true, 5), 2)
  p.shape(EAR, oval(12, 1.6, 3.4, 5), 1.6).line(curve([[11.4, -1], [13.4, 1.4], [11.6, 4]]), 1)
  mop(p, [[2, -18.8], [7, -18.4], [11.6, -15.8], [13.2, -12], [12, -8.4], [9.6, -4], [8.6, 1], [9.4, 8], [17.6, 13], [11.4, 14.4], [8.6, 19.4], [3, 14.4], [-2, 19.6], [-6, 14], [-11, 18.6],
    [-12.6, 12.4], [-19, 13], [-15.4, 5], [-14.8, -2], [-14, -8], [-14.4, -12.6], [-11.6, -16.6], [-7.6, -18.4]], -3, -18.4)
  p.lines([curve([[-12, -9.2], [-8, -8], [-3.4, -7.6]]), curve([[0, -7.6], [4.6, -8], [9, -9.4]]), curve([[-12.6, -4], [-14.4, 3], [-18, 8]]), curve([[-5, -2], [-6, 6], [-8, 13]]),
    curve([[1, -2], [1, 6], [2, 13]]), curve([[-10.6, -14.6], [-6, -16.6], [0, -16.8]])], 1.4, SHEEN)
}, a)

// What you have on --------------------------------------------------------------------------------

/** Canvas shoes. There was a time when their soles were white. */
const shoe = (p: Print, x: number, y: number, turn = 0, sx = 1): void => void p.at(x, y, () => {
  p.shape(C.dark, curve([[-7, -9.6], [3, -10.4], [9, -6.6], [17, -4.6], [19.6, -1.4], [18, 0.4], [-7.4, 0.4], [-8, -4]], true, 4), 1.8)
  p.line([[-7, -0.8], [18, -0.8]], 1.6, C.white).lines([[[5, -8.4], [7.4, -5.4]], [[8, -7], [10, -4.6]]], 1.1, C.white)
}, turn, sx, Math.abs(sx))

/** A trouser leg from the hip to the shoe: dry as far as the raincoat went, wet from there, and a little of every province on the hem. */
const leg = (p: Print, hip: Pt, knee: Pt, x: number, turn = 0, up = 0, sx = 1): void => {
  const [ax, ay] = ankle(x, up, turn, 18)
  shoe(p, ax, ay, turn * sx, sx)
  const end: Pt = [ax + Math.sin(turn * sx) * 7, ay - Math.cos(turn) * 7]
  const on = limb(bend(hip, knee, end, [9.4, 7.8, 7.4]))
  solid(p, C.blue, on, 3, 2.3)
  p.inside(on, () => p.at(end[0], end[1], () => {
    p.fill(WET, curve([[-16, -27], [-6, -24], [0, -28], [7, -25], [16, -28], [20, 8], [-20, 8]], true, 4), 0)
    for (let i = 0; i < 9; i++) p.dot(Math.sin(i * 2.7 + x) * 7, -(i ** 1.7) * 0.42 - 0.6, 1.9 - i * 0.16, MUD)
  }, Math.atan2(knee[0] - end[0], end[1] - knee[1])))
  p.line(on, 2.3, C.black, true)
}

/** A red sleeve with a cuff. */
const sleeve = (p: Print, a: Pt, b: Pt, c: Pt, hand: 'fist' | 'none' = 'fist'): void => {
  arm(p, C.red, a, b, c, hand)
  const d = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
  const [ux, uy] = [(c[0] - b[0]) / d, (c[1] - b[1]) / d]
  p.line([[c[0] - ux * 4 + uy * 5.8, c[1] - uy * 4 - ux * 5.8], [c[0] - ux * 4 - uy * 5.8, c[1] - uy * 4 + ux * 5.8]], 1.2)
}

/** The red jacket from the side. The zip has stuck at a dog. Origin at the hip. */
const coatSide = (p: Print, ear: number): void => {
  const on = curve([[-7, -46], [-13.6, -39], [-17, -24], [-16, -4], [-15.6, 7], [0, 9], [14.4, 7], [16, -6], [18, -20], [17, -30], [11, -39], [5, -45]], true)
  solid(p, C.red, on, 3.6, 2.5)
  p.line(curve([[-15.4, 2.4], [0, 4.4], [14.4, 2.4]]), 1.3)
  p.shape(INSIDE, curve([[3, -44], [12, -42], [22, -33], [20, -26], [12, -27], [4, -35]], true, 4), 1.9)
  vang(p, 17, -35, -0.14, ear)
  p.shape(C.red, curve([[1, -42], [5, -33], [12, -27.6], [21, -26], [20, -20], [10, -21], [1, -29]], true, 4), 1.9)
  p.line(curve([[17, -22], [17.4, -10], [13.4, 7]]), 1.3)
}

/** The same from the front or the back. */
const coat = (p: Print): void => {
  const on = curve([[-7, -46], [7, -46], [15, -42.6], [18, -30], [18, -8], [18.6, 7], [0, 9], [-18.6, 7], [-18, -8], [-18, -30], [-15, -42.6]], true)
  solid(p, C.red, on, 4, 2.5)
  p.line(curve([[-18, 2], [0, 4.2], [18, 2]]), 1.3)
}
/** The collar from the side: up behind, down in front, and inside out in between. Nobody has told you. */
const crooked = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.shape(C.red, curve([[-11, -44], [-12, -52], [-7, -55], [-1, -50], [6, -46], [8, -40], [0, -39], [-6, -40]], true, 4), 1.9)
  p.fill(INSIDE, curve([[-10, -52], [-7, -54], [-2, -50], [-3, -46], [-9, -47]], true, 4), 0).line(curve([[-10, -47], [-4, -45.6], [0, -49]]), 1.2)
})
/** The same from the front: one side up, one side down. */
const collar = (p: Print, x: number, y: number, straight: boolean): void => void p.at(x, y, () => {
  p.shape(C.red, [[5, -49], [1.6, -43], [7.6, -36.4], [13.6, -43.6], [9, -48]], 1.8)
  if (straight) p.shape(C.red, [[-5, -49], [-1.6, -43], [-7.6, -36.4], [-13.6, -43.6], [-9, -48]], 1.8)
  else p.shape(INSIDE, [[-2, -43], [-6, -48], [-15, -57], [-16, -47], [-11, -41]], 1.8)
})

/** The jacket open as far as the dog, who sits in it and looks to the right, or to the left. */
const open = (p: Print, sx: number, a: number, ear: number, straight: boolean, y = 0): void => {
  p.at(0, y, () => p.shape(C.white, curve([[-6, -47], [0, -42], [6, -47], [9, -34], [0, -20], [-9, -34]], true, 4), 1.6)
    .shape(INSIDE, curve([[-6, -46], [-8, -36], [-9, -24], [0, -19], [9, -24], [8, -36], [6, -46], [13, -39], [14.6, -26], [9, -14], [0, -11], [-9, -14], [-14.6, -26], [-13, -39]], true, 4), 1.6))
  collar(p, 0, 0, straight)
  p.at(0, y, () => {
    vang(p, sx * -2, -30, a * sx, ear, sx)
    p.fill(C.red, curve([[-16, -27], [-9, -19], [0, -15.6], [9, -19], [16, -27], [16.4, -6], [0, -2], [-16.4, -6]], true, 4), 0)
    p.line(curve([[-15.6, -29], [-9.6, -19.4], [0, -15.6], [9.6, -19.4], [15.6, -29]]), 2).line(curve([[0, -15.6], [0.8, -4], [0, 8 - y]]), 1.4).line([[0.2, -13], [1.6, -8.6]], 2, C.grey)
    paws(p, 0, -17.6)
  })
}

// Standing about ----------------------------------------------------------------------------------

const neck = (p: Print, x: number, y: number): void => void p.shape(C.skin, rect(x - 5.5, y - 12, 11, 14, 3), 1.6)

const youStand = (p: Print): void => {
  leg(p, [4, -74], [8, -43], 5)
  leg(p, [-2, -74], [-2, -42], -9)
  neck(p, 1, -115)
  p.at(1, -76, () => coatSide(p, 0.3), -0.02)
  crooked(p, 1, -76)
  side(p, 4, -142, { tilt: -0.05 })
  hung(p, -7, -69)
  sleeve(p, [-3, -112], [-9, -92], [-7, -74])
}

const youWalk = (step: boolean) => (p: Print): void => {
  const up = step ? 0 : 2
  // The helmet is in the other hand.
  if (step) {
    hung(p, 25, -78, -0.42)
    sleeve(p, [6, -110], [16, -96], [23, -82])
    leg(p, [2, -74], [-4, -42], -16, 0.4, 2)
  } else {
    leg(p, [-2, -72], [-14, -42], -33, 0.6)
    hung(p, 15, -72, 0.16)
    sleeve(p, [6, -110], [14, -94], [15, -78])
  }
  if (step) leg(p, [-1, -74], [3, -42], 3)
  else leg(p, [2, -72], [13, -42], 21, -0.26)
  neck(p, 1, -115 + up)
  p.at(0, -76 + up, () => coatSide(p, step ? 0.6 : 0), step ? 0 : -0.05)
  crooked(p, 1, -76 + up)
  side(p, step ? 4 : 3, -142 + up)
  // The other one is where it hurts.
  fist(p, -12, -84 + up, 5)
  sleeve(p, [-4, -112 + up], [-26, -98 + up], [-15, -85 + up], 'none')
}

const youOff = (p: Print): void => {
  // The legs still have the shape of the seat.
  leg(p, [6, -74], [15, -42], 8)
  leg(p, [-6, -74], [-16, -42], -14)
  neck(p, 0, -115)
  p.at(0, -76, () => { coat(p); open(p, 1, -0.3, 0.3, false, 6) })
  face(p, 1, -142, { eyes: 'half', brows: 'up', mouth: 'whistle', look: [3.4, 0.4], tilt: -0.06 })
  helmet(p, 1, -178, -0.1)
  sleeve(p, [15, -112], [32, -135], [20, -168])
  sleeve(p, [-15, -112], [-32, -135], [-18, -168])
}

const youLook = (p: Print): void => {
  leg(p, [-6, -74], [-7, -42], -9)
  leg(p, [6, -74], [6, -42], 4)
  p.at(0, -76, () => { coat(p); p.lines([curve([[-15, -33], [0, -30], [15, -33]]), curve([[-6, 6], [-5, -2]]), curve([[7, 6], [6, -1]])], 1.3) })
  vangFace(p, -27, -134, -0.16)
  nape(p, 0, -139, -0.15)
  sleeve(p, [-15, -112], [-24, -92], [-7, -78], 'none')
  sleeve(p, [15, -112], [24, -92], [7, -78], 'none')
  paws(p, -20, -118)
  hung(p, 0, -80)
  fist(p, 0, -80, 5)
}

/** For the photograph. One is always caught blinking, and between the two pictures nothing else may move. */
const front = (shut: boolean) => (paper: Print): void => {
  const p = steady(paper)
  leg(p, [-6, -74], [-6, -42], -4, 0, 0, -1)
  leg(p, [6, -74], [6, -42], 4)
  neck(p, 0, -115)
  arm(p, C.red, [-15, -112], [-31, -94], [-24, -76], 'none')
  p.at(0, -76, () => { coat(p); open(p, -1, -0.16, 1, true, 1) })
  helmet(p, -25, -72, 0.1, -1, 1)
  fist(p, -20, -70, 5)
  sleeve(p, [15, -112], [22, -92], [20, -76])
  // An ear that did not want to be under an arm.
  p.at(2, -105, () => flap(p, 1.16), 0.16, -1, 1)
  face(p, 0, -142, { eyes: shut ? 'shut' : 'open', brows: 'up', mouth: 'smile', tilt: 0.05 })
}

// Home --------------------------------------------------------------------------------------------

/** Her feet, which do not match, both of them on tiptoe. She looks to the left, but the light does not. */
const herLeg = (p: Print, hip: Pt, knee: Pt, x: number, shoe: string, turn: number): void => {
  const [ax, ay] = ankle(-x, 0, turn, 18)
  p.at(-ax, ay, () => foot(p, 0, 0, turn, C.white, shoe), 0, -1, 1)
  solid(p, SILK, limb(bend(hip, knee, [-ax - Math.sin(turn) * 13, ay - Math.cos(turn) * 13], [10, 9, 8.4])), 3)
}

/** Laid along a cheek, the thumb on the cheekbone. Origin at the wrist, fingers up. */
const laid = (p: Print, x: number, y: number, turn: number): void => void p.at(x, y, () => {
  p.shape(C.skin, curve([[-4.4, 2], [-5, -3], [-8.6, -7], [-9.6, -12.4], [-6.6, -12.8], [-4.6, -8.6], [-4.4, -14], [-1.6, -17.4], [2.6, -16.6], [5, -10], [4.6, 2]], true, 4), 1.7)
    .lines([[[-1.4, -16], [-1.2, -9.6]], [[1.8, -16], [2, -9.6]]], 1)
}, turn)

/**
 * "You're home. That's enough." She has put your collar straight, because one has to begin somewhere, and then her other hand was already on your cheek.
 * She has to stand on her toes for it, in slippers that do not match, and it was not always so.
 */
const youMum = (p: Print): void => {
  const [hx, hy] = [-17, -139]
  leg(p, [-36, -74], [-31, -43], -36)
  leg(p, [-43, -74], [-41, -42], -48)
  p.shape(C.skin, limb([[-33, -112, 6], [-26, -124, 6]]), 1.6)
  const back = curve([[-29, -121], [-38, -118], [-49, -106], [-56, -88], [-57, -69], [-42, -66], [-27, -68], [-24, -84], [-20, -98], [-19, -108], [-23, -117]], true)
  solid(p, C.red, back, 3.6, 2.5)
  p.line(curve([[-56.6, -74], [-42, -71], [-27, -73.4]]), 1.3).line(curve([[-21, -112], [-23, -98], [-29, -82], [-30, -68]]), 1.3)
  // Mum. Everything of hers that shows which way she looks is turned round, but not the light on it.
  herLeg(p, [30, -69], [29, -43], 26, C.paper, 0.44)
  herLeg(p, [43, -69], [45, -43], 46, C.blue, 0.4)
  p.at(37, -70, () => {
    p.at(0, 0, () => p.shape(CLOTH, bow, 1.5), 0, -1, 1)
    mumTrunk(p, false)
    solid(p, CLOTH, curve([[-16, -3], [0, -5], [16, -3], [18.4, 14], [19, 34], [10, 38], [-9, 38], [-19, 34], [-18.4, 14]], true), 4, 2.2)
    band(p)
    p.lines([curve([[9, 4], [10.4, 14], [9.6, 24]]), curve([[-9, 4], [-11, 13]])], 1.2).line(curve([[-17.6, 31], [0, 34], [17.8, 31]]), 1.4, C.white)
  }, -0.07, 0.94)
  arm(p, JUMPER, [26, -106], [16, -106], [4, -119], 'none', 6.8)
  face(p, hx, hy, { eyes: 'shut', brows: 'moved', mouth: 'still', look: [2.6, 1], tilt: 0.19 })
  laid(p, hx + 18.6, hy + 18.6, -0.16)
  // The collar is straight now, and stays so for the photograph.
  p.shape(C.red, [[-35, -123], [-26, -121], [-16, -115], [-18, -103.6], [-28, -110], [-37, -114]], 1.9)
  p.at(-4, -106, () => p.shape(C.skin, curve([[-4.4, 2], [-5.4, -5], [-5, -12.4], [-1.8, -15.6], [2.6, -15.4], [5, -12], [5.2, -5], [4.4, 2]], true, 4), 1.7)
    .lines([[[-2.4, -14.6], [-2, -8.4]], [[0.6, -15], [0.6, -8.4]], [[3.2, -13.6], [2.8, -8]]], 1), -1.15)
  arm(p, JUMPER, [47, -104], [25, -91], [-1, -104.6], 'none', 7.4)
  p.at(33, -131, () => mumHead(p, 0, 0, { eyes: 'wet', brows: 'moved', mouth: 'still', look: [4.4, -2.4], tilt: -0.14 }), 0, -0.95, 0.95)
  hung(p, -54, -69)
  sleeve(p, [-42, -108], [-54, -92], [-54, -74])
}

/** At the table, on the cushion that was free, leaning a little towards her. The helmet is where you took your shoes off. Origin at the cushion. */
const youSit = (p: Print): void => {
  yours(p, 57, 0, 0.94)
  // Crossed legs, and a hem in every colour of the road.
  for (const s of [-1, 1]) {
    const knee = curve([[s * 6, -14], [s * 22, -18], [s * 37, -12], [s * 38, -5], [s * 24, -1], [s * 6, -1]], true)
    solid(p, C.blue, knee, 3, 2.3)
    p.inside(knee, () => p.fill(WET, oval(s * 34, -6, 10, 9), 0)).line(knee, 2.3, C.black, true)
  }
  sleeve(p, [-14, -47], [-25, -31], [-14, -20], 'none')
  sleeve(p, [15, -46], [27, -30], [16, -20], 'none')
  p.at(0, -11, () => { coat(p); p.lines([curve([[-15, -33], [0, -30], [15, -33]]), curve([[-6, 6], [-5, -3]]), curve([[8, 6], [7, -1]])], 1.3) }, -0.05)
  nape(p, -4, -74, 0.05)
}

export const you: Company = {
  cuts: {
    youOff: { w: 72, h: 194, under: 4, draw: youOff }, youStand: { w: 62, h: 168, under: 4, draw: youStand },
    youWalk0: { w: 122, h: 168, under: 5, draw: youWalk(false) }, youWalk1: { w: 122, h: 168, under: 5, draw: youWalk(true) },
    youLook: { w: 78, h: 164, under: 4, draw: youLook }, youMum: { w: 136, h: 168, under: 4, draw: youMum },
    youFront: { w: 98, h: 170, under: 4, draw: front(false) }, youBlink: { w: 98, h: 170, under: 4, draw: front(true) },
    youSit: { w: 176, h: 108, draw: youSit },
  },
}
