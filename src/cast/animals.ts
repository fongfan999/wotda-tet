import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { tetDay, type Lang } from '../text.ts'
import type { Company, Figure } from './cast.ts'
import { limb, solid } from './ninja.ts'

/** Those who are on the road on their own feet, and do not know what day it is. */

const at = (draw: (p: Print) => void, w: number, h: number): Figure => ({ w, h, draw })

// The sheep of Phan Rang --------------------------------------------------------------------------

/** Two feet of a pair: how far each one is from under its shoulder, and how high it is off the road. */
type Step = readonly [x: number, up: number]
interface Sheep { step: readonly [Step, Step, Step, Step]; face: string; wool: string; nod?: number }

const WOOL = '#eed8ab'
const DUST = '#cf9f60'

/** Long thin legs, a narrow face, ears that hang, and wool the colour of the sand it slept in. */
const sheep = ({ step, face, wool, nod = 0 }: Sheep) => (p: Print): void => {
  const leg = (x: number, [dx, up]: Step, far: boolean): void => {
    const knee: Pt = [x + dx * 0.6 + 1, -15 - up * 0.7]
    solid(p, far ? blend(face, C.black, 0.25) : face, limb([[x, -33, 3], [knee[0], knee[1], 2], [x + dx, -3 - up, 1.8]], false), 1, 1.7)
    p.fill(C.black, [[x + dx - 2.4, -4 - up], [x + dx + 2.6, -4 - up], [x + dx + 3.6, -up], [x + dx - 2.6, -up]], 0)
  }
  leg(-16, step[1], true)
  leg(18, step[3], true)
  // The tail: thin, and as long as it likes.
  solid(p, wool, curve([[-28, -50], [-34, -45], [-35, -33], [-31, -31], [-28, -41], [-25, -45]], true, 5), 1.6, 1.8)
  const body = curve([[-28, -52], [-22, -58], [-14, -57], [-7, -60], [2, -58], [10, -60], [18, -58], [25, -60], [30, -52], [29, -41], [24, -33], [15, -32],
    [6, -29], [-5, -31], [-14, -30], [-24, -33], [-30, -42]], true)
  solid(p, wool, body, 4, 2.4)
  p.inside(body, () => {
    p.fill(DUST, curve([[-34, -36], [-18, -37], [-5, -34], [10, -36], [28, -37], [34, -27], [-34, -25]], true), 0)
    const curls: Path = [[-19, -48], [-9, -52], [1, -47], [11, -52], [20, -47], [-13, -40], [6, -41], [17, -41]]
    p.lines(curls.map(([x, y]) => curve([[x - 3.6, y], [x, y + 2.4], [x + 3.4, y - 0.6]])), 1.3)
  }).line(body, 2.4, C.black, true)
  leg(-20, step[0], false)
  leg(22, step[2], false)
  // The head hangs: it is reading the road.
  p.at(33, -52 + nod, () => {
    solid(p, wool, curve([[-10, -4], [-3, -11], [6, -8], [6, 4], [-4, 10], [-11, 8]], true), 2, 2)
    solid(p, face, curve([[-1, -9], [7, -9], [12, -1], [17, 9], [16, 14], [11, 15], [4, 8], [-2, 1]], true), 2, 2)
    p.shape(blend(face, C.black, 0.12), curve([[0, -7], [-8, -4], [-13, 3], [-9, 5], [-2, 0]], true, 4), 1.6)
    p.dot(8.6, -2.4, 2, C.white).dot(9, -2.2, 1.1).line([[13.4, 10.6], [16, 10]], 1.2, face === INK ? C.grey : C.black)
  }, 0.1)
}
const INK = '#4b3c33'
const CREAM = '#e3c9a0'
const APART: Sheep['step'] = [[-7, 0], [6, 3], [8, 0], [-7, 4]]
const PASSING: Sheep['step'] = [[4, 3], [-4, 0], [-4, 0], [5, 4]]

// The goat you brought ----------------------------------------------------------------------------

const BRICK: string = C.brick
/** The wheel of light and dark that the pigs of Đông Hồ wear. Hers is filled on one side: an empty one with a bar across it would forbid something. */
const swirl = (p: Print, x: number, y: number, r: number): void => {
  const wave: Path = [...oval(x, y - r / 2, r / 2, r / 2, -Math.PI / 2, Math.PI / 2), ...oval(x, y + r / 2, r / 2, r / 2, -Math.PI / 2, -Math.PI * 1.5)]
  p.fill(BRICK, [...wave, ...oval(x, y, r, r, Math.PI / 2, Math.PI * 1.5)], 0)
  p.line(oval(x, y, r), 1.8, BRICK, true).line(wave, 1.5, BRICK).dot(x, y - r / 2, r * 0.17, C.white).dot(x, y + r / 2, r * 0.17, BRICK)
}

interface Goat { legs: readonly (readonly [hip: number, ...joints: Pt[]])[]; helmet?: boolean; page?: Lang; tilt?: number; ear?: number }
/** Origin at the middle of her body, the road 39 below: the measures are those of the gift, so that it is the same goat. */
const goat = ({ legs, helmet = false, page, tilt = 0, ear = 0 }: Goat) => (p: Print): void => void p.at(0, -39, () => {
  legs.forEach(([hip, ...joints], i) => {
    const far = i < 2
    const path = limb([[hip, 12, 5.4], ...joints.map(([x, y], k): [number, number, number] => [x, y, k ? 2.8 : 3.6])])
    solid(p, far ? C.grey : C.white, path, 1.4, 1.8)
    const [x, y] = joints.at(-1)!
    p.shape(C.dark, [[x - 3, y - 1], [x + 3.2, y - 1], [x + 4.4, y + 4], [x - 3, y + 4]], 1.2)
  })
  p.shape(C.white, curve([[-35, -7], [-43, -14], [-40, -4], [-36, 0]], true, 5), 1.7)
  solid(p, C.white, curve([[-34, -8], [-18, -13], [4, -11], [13, -20], [20, -31], [31, -30], [31, -16], [24, -4], [21, 12], [8, 20], [-20, 20], [-33, 15], [-37, 2]], true), 3, 2.5)
  swirl(p, -12, 4, 10.5)
  p.lines([curve([[-30, 12], [-27, 15], [-23, 14]]), curve([[3, 13], [8, 15], [12, 13]]), curve([[13, -10], [17, -6], [21, -7]])], 1.2)
  p.at(25, -20, () => p.at(-25, 20, () => {
    p.shape(C.white, curve([[20, -31], [27, -37], [36, -33], [43, -22], [42, -16], [36, -15], [28, -19], [21, -22]], true), 2.1)
    if (!helmet) p.shape(C.ochre, curve([[23, -35], [18, -43], [8, -45], [13, -40], [18, -33]], true), 1.6)
      .shape(C.ochre, curve([[28, -37], [25, -46], [15, -50], [21, -44], [24, -36]], true), 1.6)
    p.at(20, -28, () => p.shape(C.pink, curve([[1, -1], [-8, 0], [-10, 5], [-2, 4]], true, 5), 1.3), ear)
    p.dot(32, -27, 1.8).line([[36.6, -18], [41, -18.6]], 1.2).dot(41, -21.6, 0.9)
    p.shape(C.white, curve([[35, -15], [36, -7], [38.4, -3], [39, -10], [40, -15.4]], true, 4), 1.3)
    if (helmet) childHelmet(p)
    if (page) calendar(p, page === 'vi')
  }), tilt)
  p.line(curve([[14.4, -18], [21, -12.4], [30, -13]]), 6).line(curve([[15, -17.6], [21.4, -12.4], [29.4, -13]]), 3.8, C.red)
    .shape(C.yellow, oval(23, -7.5, 3.8), 1.4).dot(23, -6.2, 0.9)
})

const SHELL = curve([[12, -30.4], [10.4, -39.4], [13.8, -48.8], [22.4, -55], [33, -55], [41.6, -49.4], [46, -40.4], [46, -33], [38, -34.2], [28, -33.8], [19, -31]], true)
/** From the captain's box of Tết helmets, size small. The horns have found the holes. This is the one in `police.ts`: change both or none. */
const childHelmet = (p: Print): void => {
  p.line(curve([[24.4, -32], [25, -24], [30, -17]]), 2.2).shape(C.grey, rect(27.8, -19.6, 4.8, 4, 0.8), 1.3)
  p.shape(C.ochre, curve([[28, -51], [25.8, -57], [19.4, -61.8], [8, -63.4], [15, -58.8], [19, -54], [20, -49]], true, 4), 1.8)
  p.shape(C.dark, curve([[39, -40], [47.4, -39], [54, -34.4], [53.4, -31.6], [46.6, -32.8], [38, -33.4]], true, 4), 1.9)
  solid(p, C.red, SHELL, 3, 2.2)
  p.inside(SHELL, () => p.line(curve([[37.6, -28], [37.2, -39], [32, -48.8], [22, -57.4]]), 6, C.white)).line(SHELL, 2.2, C.black, true)
  p.line(curve([[24.6, -46], [27.6, -43.2], [29.2, -39.8]]), 1.6, '#eea084').fill(C.black, oval(18.8, -38.8, 4.8, 4), 0)
  p.shape(C.ochre, curve([[21.8, -39.6], [18.8, -45.8], [12.2, -49.8], [0.4, -51.4], [6.4, -45.4], [10.6, -42], [15.6, -37]], true, 4), 1.8)
}
/** The last page of the year. She has begun with the corner. */
const calendar = (p: Print, vi: boolean): void => {
  p.at(46, -13, () => {
    const page: Path = [[-6, -5], [-3, -7.6], [-1, -5.6], [2, -7], [3.4, -4], [15, -5.4], [17.4, 17], [12, 18.6], [-4, 19.4]]
    solid(p, C.white, page, 2, 1.8)
    p.inside(page, () => p.fill(C.red, [[-8, -9], [18, -9], [18, 1], [-8, 1]], 0)).line(page, 1.8, C.black, true)
    // At home that was the 29th. Everywhere else it was some day in February.
    p.text(vi ? '29' : String(tetDay(-1, new Date()).getUTCDate()), 6.4, 8.6, 13, C.red).line([[0, 16], [12, 15.4]], 1.2)
  }, 0.16)
}

const TROT: readonly Goat['legs'][] = [
  [[-20, [-14, 24], [-5, 30]], [9, [19, 24], [13, 32]], [-26, [-33, 25], [-42, 33]], [14, [26, 25], [37, 33]]],
  [[-20, [-28, 25], [-32, 34]], [10, [17, 26], [25, 34]], [-26, [-20, 25], [-24, 31]], [14, [9, 24], [3, 30]]],
]

/** Standing about as if the place were hers. */
const SQUARE: Goat['legs'] = [[-19, [-18, 24], [-17, 35]], [8, [8, 24], [8, 35]], [-28, [-28, 24], [-28, 35]], [15, [16, 24], [17, 35]]]

// The yard ----------------------------------------------------------------------------------------

/** She walks as if the yard were hers. For one more night it is. */
const hen = (p: Print): void => {
  p.lines([[[-1, -14], [-1.6, -7], [-3, -1]], [[-3, -1], [3.4, -0.6]], [[-3, -1], [-7, -0.4]]], 2.6)
    .lines([[[-1, -14], [-1.6, -7], [-3, -1]], [[-3, -1], [3.4, -0.6]]], 1.3, C.yellow)
  p.lines([[[6, -14], [10, -9], [8, -5]], [[8, -5], [12.4, -3]], [[8, -5], [6, -1.6]]], 2.6).lines([[[6, -14], [10, -9], [8, -5]], [[8, -5], [12.4, -3]]], 1.3, C.yellow)
  for (const [a, b] of [[-0.5, 1], [-0.16, 1.08], [0.2, 0.96]] as const)
    p.at(-15, -25, () => p.shape(C.black, curve([[4, 2], [-8, -2], [-14 * b, -11], [-8, -13], [3, -6]], true, 4), 1.4), a)
  const body = curve([[-20, -30], [-10, -29], [0, -29], [6, -37], [11, -43], [18, -41], [18, -33], [17, -22], [9, -13], [-5, -12], [-16, -19]], true)
  solid(p, '#d08a3a', body, 3, 2.2)
  p.inside(body, () => p.fill(C.yellow, curve([[4, -40], [20, -46], [21, -30], [8, -27], [2, -31]], true, 4), 0)).line(body, 2.2, C.black, true)
  p.shape(C.brown, curve([[-12, -26], [0, -27], [6, -22], [0, -16], [-10, -17], [-17, -22]], true, 5), 1.7)
    .lines([curve([[-10, -21], [-4, -19], [1, -20]]), curve([[-6, -23.6], [0, -22.6], [3, -23]])], 1.1)
  p.shape(C.red, curve([[8, -42], [7, -48], [11, -46], [13, -50], [15, -46], [18, -47], [17, -41]], true, 4), 1.4)
  p.shape(C.yellow, [[18, -39.6], [24.6, -37], [18, -35]], 1.4).shape(C.red, curve([[17, -35], [20, -31], [17.4, -28.6], [15, -32]], true, 4), 1.2).dot(14, -38.4, 1.6)
}

const VANG: string = C.ochre
/** The dog from the basket, on solid ground at last. All of him wags, not only the tail. */
const puppy = (wag: number) => (p: Print): void => {
  const leg = (far: boolean, x: number, foot: number): void =>
    solid(p, far ? blend(VANG, C.black, 0.24) : VANG, limb([[x, -16, 4.6], [(x + foot) / 2 + 0.6, -9, 3.4], [foot, -3, 3.2]], true), 1.3, 1.8)
  leg(true, -9, -7)
  leg(true, 11, 13)
  p.at(-16, -23, () => {
    p.shape(VANG, limb([[2, 2, 3.4], [-5, -6, 3], [-6, -16, 2]], true), 1.8)
    if (wag) p.lines([curve([[-14, -14], [-16, -9], [-14, -4]]), curve([[5, -18], [8, -14], [8, -9]])], 1.2)
  }, wag * 0.55 - 0.1)
  leg(false, -13, -14)
  leg(false, 8, 7)
  const body = curve([[-19, -21], [-12, -26], [2, -25], [13, -27], [18, -20], [14, -12], [4, -10], [-8, -11], [-17, -13]], true)
  p.at(0, 0, () => solid(p, VANG, body, 2.4, 2.1), wag * -0.03)
  p.at(16, -34, () => {
    solid(p, VANG, curve([[-11, 2], [-10, -8], [0, -12], [9, -9], [12, -1], [11, 7], [3, 11], [-7, 9]], true), 2.4, 2.1)
    p.shape(C.white, curve([[2, 1], [9, -2], [17, 0], [18, 5], [12, 9], [4, 8]], true, 4), 1.4)
    p.dot(17, 0.4, 2.2).dot(4.6, -3.4, 1.8).line(curve([[15, 5.4], [10, 7.6], [6, 5.6]]), 1.3)
    p.shape(C.red, curve([[9, 7.4], [13, 7], [12.6, 12], [9.6, 12.6]], true, 4), 1.2)
    p.shape(C.brown, curve([[-3, -9], [-11, -8], [-14, 0], [-9, 4], [-5, -3]], true, 5), 1.6)
  }, 0.02 - wag * 0.05)
  p.line(curve([[6, -27], [11, -23], [18, -24]]), 3.2, C.red).dot(12, -21, 2.2, C.yellow)
}

export const animals: Company = {
  cuts: {
    sheep0: at(sheep({ step: APART, face: INK, wool: WOOL }), 104, 68), sheep1: at(sheep({ step: PASSING, face: INK, wool: WOOL, nod: 1.4 }), 104, 68),
    sheep2: at(sheep({ step: APART, face: CREAM, wool: '#e4c999', nod: 2 }), 104, 68), sheep3: at(sheep({ step: PASSING, face: CREAM, wool: '#e4c999' }), 104, 68),
    goatWalk0: at(goat({ legs: TROT[0]!, tilt: -0.05 }), 110, 92), goatWalk1: at(goat({ legs: TROT[1]!, tilt: 0.05, ear: 0.3 }), 110, 92),
    goatStand: at(goat({ legs: SQUARE }), 110, 92), goatStandHelmet: at(goat({ legs: SQUARE, helmet: true }), 116, 106),
    goatProud: at(goat({ legs: SQUARE, page: 'vi', tilt: -0.1 }), 136, 92), goatProudHelmet: at(goat({ legs: SQUARE, page: 'vi', helmet: true, tilt: -0.1 }), 136, 104),
    goatProudEn: at(goat({ legs: SQUARE, page: 'en', tilt: -0.1 }), 136, 92), goatProudHelmetEn: at(goat({ legs: SQUARE, page: 'en', helmet: true, tilt: -0.1 }), 136, 104),
    goatHelmet0: at(goat({ legs: TROT[0]!, helmet: true, tilt: -0.05 }), 116, 106), goatHelmet1: at(goat({ legs: TROT[1]!, helmet: true, tilt: 0.05, ear: 0.3 }), 116, 106),
    hen: at(hen, 66, 54), puppy: at(puppy(0), 66, 52), puppy1: at(puppy(1), 66, 52),
  },
}
