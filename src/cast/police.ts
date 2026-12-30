import { GIFT_ART } from '../art/gifts.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { wheel } from '../art/people.ts'
import type { Lamp } from '../lands/land.ts'
import type { Company, Figure } from './cast.ts'
import { limb, palm } from './ninja.ts'

/**
 * Two officers of the traffic police in Phan Thiết. He has seen everything and shows nothing; his eyebrows do the talking.
 * She shows everything. Nobody has to pay, and the goat gets a helmet.
 */
const SAND = '#e2c48f'
const RED = '#c23b2a'
const BLUE = '#27539b'
const BELT = '#4a372a'
const SHOE = '#2a211b'
const TAPE = '#f2c232'
const GLASS = '#cfe0da'
const NAME = '#3f7a4e'
/** Twenty years of noon in the middle of a road. */
const WEATHERED = '#d99d66'
const GREYING = '#cbc4b6'
/** Fireworks, on whoever stands under them. */
const GLEAM = '#fff0bd'
/** The sun on something round and red. */
const SHINE = '#eea084'

type Joint = readonly [x: number, y: number, r: number]

/** Which way they look: 1 is right. Turned round, they still have the light on their left, and what is written on them can still be read. */
let way: 1 | -1 = 1
const left = (p: Print, draw: () => void): void => {
  way = -1
  p.at(0, 0, draw, 0, -1)
  way = 1
}
/** A colour, a dash of its own shade down the right side, then the line. */
const solid = (p: Print, colour: string, shape: Path, by = 4, width = 2.3): void => {
  p.fill(blend(colour, C.black, 0.24), shape)
  p.inside(shape, () => p.fill(colour, shape.map(([x, y]): Pt => [x - by * way, y - by * 0.35]), 0))
  p.line(shape, width, C.black, true)
}

// The uniform -------------------------------------------------------------------------------------

const shoe = (p: Print, x: number, y: number, turn = 0): void => {
  p.at(x, y, () => p.shape(SHOE, curve([[-7, -4], [3, -6], [9, -2], [16, 2], [16, 6], [-7, 6]], true, 4), 1.8), turn)
}
const leg = (p: Print, joints: readonly Joint[], turn = 0): void => {
  const [x, y] = joints.at(-1)!
  shoe(p, x, y, turn)
  solid(p, SAND, limb(joints), 3, 2.2)
}
const sleeve = (p: Print, joints: readonly Joint[], patch = false): void => {
  solid(p, SAND, limb(joints), 2.5, 2.2)
  if (!patch) return
  const [[x0, y0], [x1, y1]] = [joints[0]!, joints[1]!]
  const [dx, dy] = [x1 - x0, y1 - y0]
  p.at(x0 + dx * 0.55, y0 + dy * 0.55, () => {
    p.shape(BLUE, curve([[-4, -4.4], [4, -4.4], [4, 2], [0, 5.4], [-4, 2]], true, 3), 1.3).dot(0, -0.6, 1.3, C.yellow)
  }, Math.atan2(dy, dx) - Math.PI / 2)
}
const fist = (p: Print, x: number, y: number, r = 5.4): void => void p.shape(C.white, oval(x, y, r, r * 0.92), 1.8)
const finger = (p: Print, x: number, y: number, turn = 0): void => void p.at(x, y, () => {
  p.line([[1.4, -3], [2, -17]], 6).shape(C.white, oval(0, -1.6, 5.8, 5.4), 1.8).line([[1.4, -3], [2, -17]], 3.2, C.white).line([[-4, 1], [1, 2]], 1.2)
}, turn)

/** What he wears on his shoulders: red, with a plain yellow line. */
const strap = (p: Print, x: number, y: number, turn: number): void => {
  p.at(x, y, () => p.shape(RED, rect(-7, -2.8, 14, 5.6, 1.6), 1.6).line([[-5, 0], [5, 0]], 1, C.yellow), turn)
}
const belt = (p: Print, k: number): void => {
  p.shape(BELT, curve([[-k * 0.94, -3], [0, -1.6], [k * 0.96, -3], [k * 0.96, 3.4], [0, 5], [-k * 0.94, 3.4]], true, 4), 1.8)
  p.shape(C.yellow, rect(-2.6, -1.4, 8, 5.6, 1), 1.3)
}
/** Shirt, belt, collar, shoulders. The origin is in the middle of the belt; `h` is how far it is to the shoulders. */
const shirt = (p: Print, h: number, w: number): void => {
  const k = w / 2
  solid(p, SAND, curve([
    [-k * 0.9, 2], [-k * 0.96, -h * 0.5], [-k, -h * 0.86], [-k * 0.66, -h * 1.04], [0, -h * 1.1], [k * 0.66, -h * 1.04], [k, -h * 0.86], [k * 1.02, -h * 0.5], [k * 0.92, 2],
  ], true), 4, 2.4)
  p.line([[1.4, -h * 1.02], [2.4, -h * 0.5], [1.6, -2]], 1.5)
  for (const s of [-1, 1]) {
    const x = s * k * 0.52 + 1.4
    p.line([[x - 5, -h * 0.72], [x + 5, -h * 0.72], [x + 5, -h * 0.47], [x - 5, -h * 0.47]], 1.3, C.black, true).line([[x - 5, -h * 0.65], [x, -h * 0.6], [x + 5, -h * 0.65]], 1.1)
    p.shape(RED, [[s * 1.6 + 1, -h * 1.03], [s * 7 + 1, -h * 1.07], [s * 8 + 1, -h * 0.97], [s * 3 + 1, -h * 0.92]], 1.3)
    strap(p, s * k * 0.76, -h * 1.02, s * 0.36)
  }
  // A name, too small to read. Both of them would tell you if you asked.
  p.shape(NAME, rect(way * (k * 0.52 + 1.5) - 4.5, -h * 0.82, 9, 3.6, 0.6), 1.1)
  belt(p, k)
}
/** The same from the side, upright or bent. */
const shirtSide = (p: Print, h: number, w: number): void => {
  const k = w / 2
  solid(p, SAND, curve([
    [-k, 2], [-k * 1.06, -h * 0.45], [-k * 0.94, -h * 0.9], [-k * 0.3, -h * 1.08], [k * 0.4, -h * 1.02], [k * 0.94, -h * 0.72], [k * 1.06, -h * 0.4], [k * 0.94, 2],
  ], true), 4, 2.4)
  p.line(curve([[k * 0.42, -h], [k * 0.86, -h * 0.66], [k * 0.9, -h * 0.3]]), 1.4)
  p.shape(RED, [[k * 0.2, -h * 1.05], [k * 0.52, -h * 1.02], [k * 0.6, -h * 0.92], [k * 0.26, -h * 0.94]], 1.3)
  strap(p, -k * 0.3, -h * 1.02, -0.1)
  belt(p, k)
}

// The captain -------------------------------------------------------------------------------------

/** His face at work. A brow is where it sits and how far it leans, the one on the left first. */
interface Mood { brows: readonly [Joint, Joint]; mouth?: Path; glad?: boolean; lift?: number }
const MOODS = {
  wait: { brows: [[-4.8, -5.4, -0.1], [9.2, -5.4, 0.1]] },
  stop: { brows: [[-5, -7.6, 0.02], [9.4, -7.6, -0.02]] },
  salute: { brows: [[-4.8, -7, -0.04], [9.2, -7, 0.04]] },
  // The eyebrow takes the cap up with it.
  talk: { brows: [[-4.6, -4, 0.08], [9.8, -10.6, -0.16]], mouth: [[0.6, 14.4], [5, 14], [9.4, 12.8]], lift: 0.15 },
  go: { brows: [[-5, -6.6, -0.3], [9.4, -6.6, 0.3]], mouth: [[1.4, 13.6], [4.4, 14.8], [7.6, 14], [9.6, 12]], glad: true },
} satisfies Record<string, Mood>

/** One of his eyebrows: what people remember of him afterwards. `s` is the side of the end near his nose. */
const brow = (p: Print, [x, y, turn]: Joint, s: 1 | -1): void => void p.at(x, y, () => {
  p.fill(C.black, curve([[5.4 * s, 2.4], [5.8 * s, -1.2], [2 * s, -3], [-3 * s, -2.8], [-7.6 * s, 0.6], [-5.4 * s, 1.8], [-1.6 * s, 1.2], [2 * s, 2.6]], true, 4), 0)
}, turn)
const cap = (p: Print): void => {
  solid(p, SAND, curve([[-15, -4], [-23, -12], [-14, -20], [4, -22.6], [20, -19], [26, -10], [17, -4]], true), 4, 2.2)
  p.shape(RED, curve([[-15.4, -7.6], [1, -6], [17.4, -7.6], [16.6, 0.4], [1, 2.4], [-14.8, 0.4]], true, 5), 1.9)
  p.shape(SHOE, curve([[-5, 1.4], [6, 1.2], [16.6, -0.8], [22, 2.6], [12, 5.4], [1, 4.6]], true, 5), 1.7).shape(C.yellow, oval(6, -13.4, 3), 1.4)
}
/** His face, half turned to the right: grey at the temples, a long upper lip, shaved at five this morning as the regulations want it. */
const captain = (p: Print, { brows, mouth = [[0.4, 14], [4.6, 13.9], [9.4, 13.4]], glad = false, lift = 0 }: Mood): void => {
  p.shape(WEATHERED, curve([[-13, -14], [0, -18], [13.4, -14], [14.2, 0], [13, 11], [8.6, 19], [2.4, 21], [-5, 18.6], [-12, 9]], true), 2.2)
  p.shape(WEATHERED, oval(-13.6, 3.4, 3.8, 5.8), 1.6).fill(C.pink, oval(-8, 9, 2.8, 2.2), 0)
  p.shape(GREYING, curve([[-14.8, -15], [-8.6, -15], [-9.2, -6], [-11, -0.6], [-13.8, -3]], true, 4), 1.4).line([[-12.4, -11], [-12, -4]], 1.1)
  if (glad) p.lines([curve([[-7, 1.6], [-4, -0.8], [-1, 1.4]]), curve([[5.6, 1.4], [8.6, -0.8], [11.4, 1.6]])], 1.9)
  else p.dot(-3.8, 1.4, 1.9).dot(8.4, 1.4, 1.9).lines([curve([[-7.6, 1], [-4, -0.6], [-0.6, 0.2]]), curve([[5.6, 0.2], [8.6, -0.6], [12, 1]])], 1.7)
  p.lines([curve([[-6.6, 4.6], [-4, 5.6], [-1.4, 4.6]]), curve([[1.4, 7.4], [-2, 10], [-3, 13.6]]), curve([[11, 7.4], [12.6, 9.6], [12.6, 12.4]])], 1.2)
  p.line(curve([[5, -1], [9.8, 5], [8.6, 7.4], [4.8, 7]]), 1.8).line(curve(mouth), 1.9).line([[3.6, 17.8], [6.6, 17.6]], 1.1)
  p.at(1, -17 - lift * 10, () => cap(p), -lift)
  brow(p, brows[0], 1)
  brow(p, brows[1], -1)
}
const capSide = (p: Print): void => {
  solid(p, SAND, curve([[-14, -4], [-20, -12], [-10, -19], [6, -23], [20, -21], [22, -12], [15, -4]], true), 4, 2.2)
  p.shape(RED, curve([[-14, -7], [0, -7], [15.6, -8], [15, 0], [0, 1.4], [-13.4, 1]], true, 5), 1.9)
  p.shape(SHOE, curve([[8, 0.6], [15.4, -0.6], [27, 4.4], [26, 7], [12, 3.6]], true, 5), 1.7).shape(C.yellow, oval(13.6, -14, 2.4, 3), 1.4)
}
/** The same from the side, for looking a goat in the eye. */
const captainSide = (p: Print, over: Joint, hat: (p: Print) => void = capSide): void => {
  p.shape(WEATHERED, curve([
    [-12, -15], [11.4, -16], [12.6, -8], [14.4, -3], [21, 4.6], [15.4, 7.4], [16.4, 12.6], [14.6, 14.4], [15.4, 17], [12, 21.4], [3, 20.4], [-6, 17], [-12, 9],
  ], true), 2.2)
  p.shape(GREYING, curve([[-13.4, -16], [-2.6, -16], [-3.4, -6], [-6, -1.4], [-9, 8], [-12.8, 5]], true, 4), 1.4)
  p.lines([[[-10, -12], [-10.4, -2]], [[-6.4, -12], [-6.6, -5]]], 1.1)
  p.shape(WEATHERED, oval(-4.6, 3, 3.6, 5.6), 1.5).fill(C.pink, oval(3, 9.6, 2.8, 2.2), 0)
  p.dot(9, 0.6, 1.9).line(curve([[5.6, 0], [9, -1.4], [12.4, 0]]), 1.7).line(curve([[9.4, 14.8], [12, 14.8], [15, 14.2]]), 1.8)
  p.lines([curve([[6.6, 4], [9, 5], [11.4, 4]]), curve([[13, 7.6], [9.6, 10], [9, 14]])], 1.2)
  p.at(0, -15, () => hat(p))
  brow(p, over, 1)
}
/** A pea in a steel shell. His whole authority. The origin is where the lips go. */
const whistle = (p: Print, x: number, y: number, turn = 0, size = 1): void => void p.at(x, y, () => {
  p.shape(C.grey, curve([[0, -1.8], [7, -3], [13, -2.4], [15.6, 2], [12.6, 6.4], [8, 5.6], [6.4, 1.8], [0, 1.8]], true, 4), 1.6).dot(11, 1.8, 1.7)
}, turn, size)
/** On its cord, over the buttons. */
const hung = (p: Print): void => {
  const cord = curve([[-7, -134], [-3.4, -124], [0.6, -118], [4.4, -124], [8, -134]])
  p.line(cord, 3).line(cord, 1.4, C.white)
  whistle(p, 0.4, -103, -1.52, 0.86)
}
const baton = (p: Print, x: number, y: number, turn: number): void => void p.at(x, y, () => {
  p.shape(C.white, rect(-3.6, -52, 7.2, 52, 2.8), 1.9).fill(C.black, rect(-3.2, -35, 6.4, 18, 0), 0).line([[0, 0], [0, 6]], 3)
}, turn)
const STANDING: readonly (readonly Joint[])[] = [[[8, -88, 9.4], [9, -48, 8], [8, -8, 6.6]], [[-8, -88, 9.4], [-9, -48, 8], [-10, -8, 6.6]]]
const legs = (p: Print, all = STANDING): void => all.forEach((l) => leg(p, l))

const capWait = (p: Print): void => {
  legs(p)
  baton(p, -16, -98, -0.7)
  sleeve(p, [[16, -128, 7.6], [28, -110, 6.8], [16, -94, 5.6]])
  sleeve(p, [[-16, -128, 7.6], [-29, -110, 6.8], [-14, -94, 5.6]], true)
  p.at(0, -88, () => shirt(p, 45, 37))
  hung(p)
  p.at(1, -153, () => captain(p, MOODS.wait))
}
const capStop = (p: Print): void => {
  legs(p)
  p.at(0, -88, () => shirt(p, 45, 37))
  sleeve(p, [[15, -127, 7.6], [36, -119, 6.6], [55, -124, 5.4]])
  palm(p, 57, -125, 0.24, C.white, 1.2)
  p.at(1, -153, () => captain(p, MOODS.stop))
  whistle(p, 7.4, -139, -0.12)
  p.lines([[[29, -148], [37, -155]], [[31, -141], [41, -144]]], 2.2)
  baton(p, -27, -181, 0.05)
  sleeve(p, [[-15, -127, 7.6], [-32, -146, 6.6], [-27, -174, 5.4]], true)
  fist(p, -27, -180)
}
/** With the right hand, whichever way he looks. Half the men on this road have been soldiers, and would see it. */
const capSalute = (p: Print): void => {
  legs(p)
  sleeve(p, [[16, -128, 7.6], [21, -106, 6.8], [19, -86, 5.6]])
  fist(p, 19, -81)
  p.at(0, -88, () => shirt(p, 45, 37))
  hung(p)
  p.at(1, -153, () => captain(p, MOODS.salute))
  sleeve(p, [[-15, -127, 7.6], [-42, -135, 6.8], [-24, -159, 5.2]], true)
  p.at(-22, -161, () => p.shape(C.white, curve([[-4, -4], [6, -8], [20, -9], [21, -5], [8, -1], [0, 4]], true, 4), 1.8), -0.16)
}
const capSaluteL = (p: Print): void => {
  left(p, () => legs(p))
  sleeve(p, [[16, -128, 7.6], [21, -106, 6.8], [19, -86, 5.6]], true)
  fist(p, 19, -81)
  p.at(0, -88, () => shirt(p, 45, 37))
  hung(p)
  p.at(-1, -153, () => left(p, () => captain(p, MOODS.salute)))
  sleeve(p, [[-15, -127, 7.6], [-45, -134, 6.8], [-35, -160, 5.2]])
  p.at(-34, -162, () => p.shape(C.white, curve([[-4, -3], [6, -8], [19, -9], [20, -5], [8, -1], [0, 4]], true, 4), 1.8), -0.12)
}
const capLook = (p: Print): void => {
  legs(p, [[[8, -86, 9.4], [15, -48, 8], [10, -8, 6.6]], [[-6, -86, 9.4], [-1, -48, 8], [-8, -8, 6.6]]])
  p.at(0, -86, () => {
    sleeve(p, [[13, -40, 7.6], [29, -24, 6.8], [17, -5, 5.6]])
    fist(p, 15, -3)
    shirtSide(p, 45, 34)
    p.at(3, -62, () => captainSide(p, [10.6, -8.4, -0.12]), -0.5)
    sleeve(p, [[-6, -40, 7.6], [-32, -52, 6.6], [-28, -76, 5.2]], true)
    p.shape(C.white, curve([[-33, -76], [-28, -87], [-14, -94], [-11, -90], [-20, -80], [-24, -74]], true, 4), 1.8)
  }, -0.3)
}
const capTalk = (p: Print): void => {
  legs(p)
  p.at(0, -88, () => shirt(p, 45, 37))
  hung(p)
  sleeve(p, [[15, -127, 7.6], [26, -118, 7], [33, -111, 6.6]])
  sleeve(p, [[35, -109, 6.6], [37, -122, 6], [35, -139, 5.2]])
  finger(p, 35, -142, 0.08)
  p.at(-22, -104, () => p.shape(BLUE, rect(-15, -9, 32, 20, 1.6), 1.9).fill(C.white, rect(-14, 7.6, 30, 2.4, 0), 0).line([[-11, -9], [-11, 11]], 1.4), 0.12)
  sleeve(p, [[-16, -127, 7.6], [-26, -106, 7], [-7, -97, 5.6]], true)
  fist(p, -3, -96)
  p.at(1, -153, () => captain(p, MOODS.talk))
}
const capThink = (p: Print): void => {
  leg(p, [[-14, -76, 9.4], [9, -48, 8], [0, -8, 6.6]])
  leg(p, [[-26, -86, 8], [-22, -70, 10], [-3, -46, 8.4], [-13, -8, 6.6]])
  sleeve(p, [[18, -108, 7], [24, -80, 6.4], [13, -56, 5.4]])
  fist(p, 12, -52)
  p.at(-20, -82, () => shirtSide(p, 46, 34), 0.98)
  // The goat would like to know what a whistle tastes of.
  p.line([[30, -108], [35, -80]], 3).line([[30, -108], [35, -80]], 1.4, C.white)
  whistle(p, 34, -68, -1.6, 0.86)
  p.at(37, -123, () => captainSide(p, [10.4, -9.6, -0.2], (q) => q.at(0, -1.6, () => capSide(q), -0.13)), 0.16)
  sleeve(p, [[8, -106, 7.6], [8, -80, 6.6], [0, -58, 5.4]], true)
  fist(p, -1, -53)
}
const capGo = (p: Print): void => {
  leg(p, [[8, -88, 9.4], [13, -48, 8], [17, -8, 6.6]])
  leg(p, [[-8, -88, 9.4], [-10, -48, 8], [-14, -8, 6.6]])
  sleeve(p, [[15, -127, 7.6], [40, -134, 6.6], [62, -146, 5.4]])
  palm(p, 65, -148, 1.16, C.white, 1.2)
  p.at(0, -88, () => shirt(p, 45, 37), 0.05)
  p.at(0, 0, () => hung(p), 0.03)
  p.at(4, -153, () => captain(p, MOODS.go), 0.06)
  baton(p, 14, -108, 1.5)
  sleeve(p, [[-13, -128, 7.6], [-22, -106, 6.8], [7, -106, 5.4]], true)
  fist(p, 13, -107)
}

// Her --------------------------------------------------------------------------------------------

interface Face { eyes?: readonly Pt[]; brows?: readonly Path[]; mouth?: Path; open?: Pt }
const AHEAD: readonly Pt[] = [[-2, -0.6], [7.4, -0.6]]
const CALM: readonly Path[] = [[[-5, -5.6], [-2, -6.6], [0.6, -6]], [[5, -6], [7.6, -6.6], [10, -5.6]]]
const helmet = (p: Print): void => {
  solid(p, C.yellow, curve([[-12, 9], [-18, 2], [-18, -10], [-10, -20], [3, -22.6], [15, -17], [18.6, -7], [16, -5.4], [4, -8.4], [-6, -6], [-8.6, 4]], true), 4, 2.3)
  p.line(curve([[2, -9], [14, -8.4], [22, -4.6]]), 3)
  p.at(-3, -13.4, () => p.text('CSGT', 0, 0, 8.4, BLUE), -0.08, way)
}
/** The policewoman's head: a yellow ball with letters on it, and a face that gives everything away. */
const her = (p: Print, { eyes = AHEAD, brows = CALM, mouth = [[-0.6, 7], [3.4, 9.4], [7.4, 7]], open }: Face = {}): void => {
  p.shape(C.black, curve([[-9, 2], [-19, 6], [-22, 18], [-16, 24], [-13, 14], [-4, 10]], true, 5), 1.6)
  p.shape(C.skin, oval(1.6, 1, 12.4, 13.4), 2.1)
  p.fill(C.pink, oval(-4.4, 5, 2.8, 2.2), 0).fill(C.pink, oval(10.4, 5, 2.2, 2), 0)
  for (const [x, y] of eyes) p.dot(x, y, 1.8)
  for (const b of brows) p.line(curve(b), 1.9)
  if (open) p.shape(C.brick, oval(open[0], open[1], 2.6, 3), 1.4)
  else p.line(curve(mouth), 1.7)
  p.line(curve([[-10, 2], [-6, 12], [2, 15.4]]), 1.8)
  helmet(p)
}
const HER: readonly (readonly Joint[])[] = [[[7, -78, 8.6], [8, -42, 7], [7, -8, 5.8]], [[-7, -78, 8.6], [-8, -42, 7], [-8, -8, 5.8]]]

/** She kneels. The middle of the tape is 40 to her right, here and in `herRead`. */
const herTape = (p: Print): void => {
  leg(p, [[-10, -46, 8.6], [16, -46, 7.4], [17, -8, 5.8]])
  sleeve(p, [[4, -84, 6.4], [22, -62, 5.8], [34, -34, 4.8]])
  fist(p, 35, -30, 4.8)
  shoe(p, -43, -13, 0.85)
  solid(p, SAND, limb([[-15, -46, 9], [-10, -12, 7.6], [-26, -7, 6.4], [-40, -9, 5.4]]), 3, 2.2)
  p.at(-12, -46, () => shirt(p, 40, 31), 0.12)
  p.at(-3, -101, () => her(p, { eyes: [[0, -2], [9, -2]], brows: [[[-4, -7.4], [-1, -8.6], [2, -8]], [[6, -8], [9, -8.6], [11.4, -7.4]]], open: [6, 7.4] }), -0.42)
  p.shape(TAPE, rect(35, -26, 10, 26, 0.6), 1.7).line([[35, -10], [41, -10]], 1.3).line([[35, -20], [41, -20]], 1.3)
  sleeve(p, [[-20, -80, 6.4], [-2, -52, 6], [25, -16, 4.8]], true)
  p.shape(C.dark, oval(30, -8, 8, 7.4), 1.9).shape(TAPE, oval(30, -8, 4.4, 4), 1.3)
  fist(p, 27, -13, 4.8)
}
const herRead = (p: Print): void => {
  for (const x of [7, -9]) {
    p.shape(SHOE, curve([[x - 6, -18], [x + 5, -18], [x + 9, -7], [x + 16, -3], [x + 16, 1], [x + 5, 1], [x - 1, -5], [x - 7, -10]], true, 4), 1.8)
    solid(p, SAND, limb([[x + (x > 0 ? 0 : 2), -88, 8.6], [x + 1, -52, 7], [x, -18, 5.8]]), 3, 2.2)
  }
  p.at(0, -88, () => shirt(p, 41, 30))
  p.at(1, -145, () => her(p, { eyes: [[0, -2.4], [9, -2.4]], brows: [[[-4, -8], [-1, -9], [2, -8.2]], [[6, -8.2], [9, -9], [11.4, -8]]], open: [6, 7] }), -0.4)
  p.at(-4, -106, () => p.shape(C.white, rect(-8, -8, 17, 14, 1), 1.7).lines([[[-5, -4], [5, -4]], [[-5, -0.6], [3, -0.6]]], 1.1, BLUE), -0.15)
  sleeve(p, [[-13, -123, 6.6], [-25, -104, 6], [-11, -99, 4.8]], true)
  fist(p, -9, -100, 4.8)
  sleeve(p, [[12, -123, 6.6], [27, -146, 5.8], [32, -172, 4.8]])
  finger(p, 32, -175, 0.3)
}
const herBoard = (p: Print): void => {
  leg(p, [[6, -78, 8.6], [16, -44, 7], [18, -8, 5.8]])
  leg(p, [[-6, -78, 8.6], [-8, -42, 7], [-20, -10, 5.8]], 0.5)
  p.at(0, -78, () => shirt(p, 40, 31), -0.06)
  p.at(-1, -133, () => her(p, { mouth: [[-0.6, 6.6], [4, 9.4], [9, 5.4]], brows: [[[-5, -6], [-2, -7.6], [1, -7]], [[5, -7], [8, -7.6], [10.6, -6]]] }), -0.1)
  sleeve(p, [[13, -112, 6.6], [34, -104, 6], [45, -92, 4.8]])
  p.shape(C.white, limb([[44, -96, 4], [48, -88, 4.6], [44, -81, 4]], true), 1.7)
  // She carries it with the words to her belly, so what we see is the back: two battens, two holes, two cords.
  p.at(8, -88, () => {
    p.lines([curve([[-26, 12], [-28, 22], [-24, 30]]), curve([[26, 12], [28, 22], [25, 28]])], 1.8)
    solid(p, TAPE, rect(-37, -13, 74, 26, 2), 3, 2.4)
    p.line(rect(-33.6, -9.8, 67, 19.6, 1), 1.3, C.black, true).dot(-26, -6, 1.6).dot(26, -6, 1.6)
  }, -0.07)
  sleeve(p, [[-14, -112, 6.6], [-31, -100, 6], [-32, -86, 4.8]], true)
  fist(p, -30, -82, 5)
}
const SHELL = curve([[12, -30.4], [10.4, -39.4], [13.8, -48.8], [22.4, -55], [33, -55], [41.6, -49.4], [46, -40.4], [46, -33], [38, -34.2], [28, -33.8], [19, -31]], true)
/**
 * From the captain's box of Tết helmets, size small, in the goat's own measures: half a shell, as red as it gets, a white stripe from the peak over
 * the top to the back. It has to be a helmet at forty pixels. `animals.ts` has the same one.
 */
const tetHelmet = (p: Print): void => {
  p.shape(C.dark, curve([[39, -40], [47.4, -39], [54, -34.4], [53.4, -31.6], [46.6, -32.8], [38, -33.4]], true, 4), 1.9)
  solid(p, C.red, SHELL, 3, 2.2)
  p.inside(SHELL, () => p.line(curve([[37.6, -28], [37.2, -39], [32, -48.8], [22, -57.4]]), 6, C.white)).line(SHELL, 2.2, C.black, true)
  p.line(curve([[24.6, -46], [27.6, -43.2], [29.2, -39.8]]), 1.6, SHINE)
}
/** The goat's helmet, by itself, standing on its rim. The holes are for air. */
const childs = (p: Print): void => {
  p.line(curve([[-8, 0], [-5, 13], [3, 15], [8, 0]]), 1.9).shape(C.grey, rect(-3.4, 11.6, 4.8, 4, 0.8), 1.2)
  p.at(-29, 34, () => {
    tetHelmet(p)
    p.fill(C.black, oval(19, -40.4, 3.4, 2.8), 0)
  })
}
const herHelmet = (p: Print): void => {
  legs(p, HER)
  sleeve(p, [[13, -112, 6.6], [32, -108, 5.8], [50, -116, 4.8]])
  fist(p, 54, -117, 5)
  p.at(0, -78, () => shirt(p, 40, 31))
  p.at(2, -133, () => her(p, { mouth: [[-1.6, 6.4], [3.4, 10], [8.4, 6.4]] }), 0.08)
  p.at(44, -120, () => childs(p), -0.06)
  sleeve(p, [[-13, -112, 6.6], [2, -96, 6], [28, -112, 4.8]], true)
  fist(p, 32, -115, 5)
}
/** It is on its way, and she would like to have it back and throw it again, better. */
const herThrew = (p: Print): void => {
  leg(p, [[-7, -77, 8.6], [-14, -44, 7], [-26, -11, 5.8]], 0.6)
  leg(p, [[7, -77, 8.6], [11, -42, 7], [9, -8, 5.8]])
  sleeve(p, [[16, -111, 6.6], [36, -118, 5.8], [48, -136, 4.8]])
  palm(p, 49, -139, 0.62, C.white, 1.12)
  p.at(0, -77, () => shirt(p, 40, 31), 0.09)
  const watching: Path[] = [[[-5, -6.8], [-2, -8.6], [1, -8.4]], [[5.6, -8.4], [8.6, -8.6], [11, -6.8]]]
  p.at(9, -132, () => her(p, { eyes: [[-0.6, -1.4], [8.8, -1.4]], brows: watching, open: [4.4, 8] }), 0.14)
  sleeve(p, [[-9, -111, 6.6], [8, -97, 6], [36, -108, 4.8]], true)
  palm(p, 39, -110, 0.92, C.white, 1.12)
}
/** Leaning back with her whole weight. The rack belongs at her sole, 46 to her right and 78 up, and the cord goes on from (64, -121). */
const herTie = (p: Print): void => {
  leg(p, [[-10, -76, 8.6], [-6, -42, 7], [2, -8, 5.8]])
  for (const [w, c] of [[4.4, C.black], [2.2, C.red]] as const) p.line([[14, -98], [64, -121]], w, c).line(curve([[10, -96], [2, -84], [10, -72], [4, -62]]), w, c)
  sleeve(p, [[-10, -110, 6.4], [2, -100, 5.6], [16, -99, 4.8]])
  leg(p, [[-14, -78, 8.6], [16, -86, 7.2], [40, -74, 5.8]], -1.2)
  p.at(-16, -76, () => shirt(p, 40, 31), -0.36)
  p.at(-28, -127, () => {
    her(p, { eyes: [], brows: [[[-5.6, -4.4], [-0.6, -1.4], [-5.4, 1.2]], [[10.6, -4.4], [5.6, -1.4], [10.4, 1.2]]], mouth: [[-1.4, 7.4], [1, 9], [3.4, 7.2], [5.8, 9], [8, 7.2]] })
    p.shape(C.sky, curve([[20, -8], [23.6, -1], [20.6, 2], [17.6, -1]], true, 4), 1.2)
  }, -0.2)
  sleeve(p, [[-38, -104, 6.6], [-24, -90, 6], [8, -95, 4.8]], true)
  fist(p, 13, -97, 5.2)
}
const herWave = (p: Print): void => {
  legs(p, HER)
  p.at(0, -78, () => shirt(p, 40, 31))
  p.at(-11, -66, () => p.shape(SHOE, rect(-4, -13, 8.4, 14, 1.4), 1.5).fill(C.sky, rect(-2.6, -11, 5.6, 8, 0.6), 0).shape(SAND, rect(-6.4, -5, 12.8, 13, 1.6), 1.7), 0.06)
  sleeve(p, [[13, -113, 6.6], [33, -124, 5.8], [42, -146, 4.8]])
  palm(p, 43, -148, 0.3, C.white, 1.12)
  p.at(1, -133, () => her(p, { brows: [[[-5, -5], [-2, -6.8], [1, -7.4]], [[5, -7.4], [8, -6.8], [10.6, -5]]] }))
  sleeve(p, [[-13, -113, 6.6], [-27, -94, 6], [-19, -73, 5]], true)
  p.shape(C.white, curve([[-22, -73], [-15, -74], [-7, -66], [-5, -60], [-9, -59], [-18, -62], [-23, -68]], true, 4), 1.8)
}
/** She has a favour to ask: one finger shows how to press a horn, and the other hand has found the phone in her pocket. */
const herTalk = (p: Print): void => {
  legs(p, HER)
  p.at(0, -78, () => shirt(p, 40, 31))
  p.at(-11, -66, () => p.shape(SHOE, rect(-4, -13, 8.4, 14, 1.4), 1.5).fill(C.sky, rect(-2.6, -11, 5.6, 8, 0.6), 0).shape(SAND, rect(-6.4, -5, 12.8, 13, 1.6), 1.7), 0.06)
  sleeve(p, [[13, -112, 6.6], [27, -93, 6], [41, -102, 4.8]])
  finger(p, 45, -104, 1.25)
  p.at(3, -133, () => her(p, { eyes: [[1, -1], [10, -1]], brows: [[[-4, -7.4], [-1, -8.8], [2, -8.4]], [[6, -8.4], [9, -8.8], [11.4, -7.4]]], mouth: [[1, 7.4], [4.4, 9], [8, 6.8]] }), 0.07)
  sleeve(p, [[-13, -113, 6.6], [-27, -94, 6], [-19, -73, 5]], true)
  p.shape(C.white, curve([[-22, -73], [-15, -74], [-7, -66], [-5, -60], [-9, -59], [-18, -62], [-23, -68]], true, 4), 1.8)
}
/** Midnight at a crossroads. She has rung home after all. The light on her right side comes from the sky. */
const herPhone = (p: Print): void => {
  legs(p, HER)
  sleeve(p, [[13, -112, 6.6], [20, -94, 6], [21, -76, 4.8]])
  p.line(curve([[14, -52], [18, -66], [23, -72], [28, -66], [32, -52]]), 2)
  p.at(23, -46, () => {
    helmet(p)
    p.line(curve([[5, -20], [13, -15.6], [16.4, -8.6]]), 1.8, GLEAM)
  }, 0.12)
  fist(p, 22, -72, 5)
  p.at(0, -78, () => shirt(p, 40, 31))
  p.at(3, -134, () => {
    // Her hair is up, and has come down a little since this morning.
    p.shape(C.black, oval(-17, -9, 8, 7.4), 1.8).line(curve([[-21, -12], [-17, -13], [-13, -10]]), 1.2, C.dark)
    p.shape(C.skin, oval(1.6, 1, 12.6, 13.6), 2.1)
    p.fill(C.pink, oval(-3.6, 6, 3, 2.4), 0).fill(C.pink, oval(11, 5.4, 2.2, 2.2), 0)
    p.dot(1.8, -1.4, 1.9).dot(10, -1.4, 1.9).dot(2.4, -2.2, 0.7, C.white).dot(10.6, -2.2, 0.7, C.white)
    p.lines([curve([[-2.4, -5.4], [0.8, -8], [4, -8.8]]), curve([[7.6, -8.8], [10.4, -7.8], [13, -5.2]])], 1.9).line(curve([[2, 7], [6, 9.6], [10.4, 6.4]]), 1.8)
    p.shape(C.white, curve([[1.4, 1.6], [3, 5], [1.4, 6.6], [-0.2, 5]], true, 4), 1)
    p.shape(C.black, curve([[-11, 5], [-14, -4], [-11, -14], [0, -18.6], [11, -14], [15, -3], [11, -9], [4, -12.6], [-3, -10.6], [-8, -4]], true), 1.6)
    p.lines([curve([[-9, 4], [-10, 9], [-8, 13]]), curve([[3, -17], [8, -22], [13, -21]])], 1.3).line(curve([[3, -15.6], [9, -12.6], [12.4, -7]]), 1.6, GLEAM)
  }, -0.36)
  sleeve(p, [[-13, -112, 6.6], [-31, -110, 6.4], [-35, -122, 5.6], [-25, -133, 4.8]], true)
  p.shape(C.white, limb([[-26, -134, 5], [-19, -137, 5.4], [-14, -136, 4.6]], true), 1.8)
  p.at(-11, -134, () => {
    p.shape(C.pink, rect(-4, -13, 8, 25, 2), 1.9).dot(0, -9.4, 1.3).line([[-1, 9], [1, 9]], 1)
    for (const y of [-6, -1, 4]) p.shape(C.white, oval(-3, y, 3.4, 2.3), 1.2)
  }, -0.34)
  p.lines([curve([[18.6, -110], [23.4, -98], [24, -80]]), curve([[13, -34], [12.4, -22], [10.8, -10]])], 2, GLEAM)
}

// Machines ----------------------------------------------------------------------------------------

const motorbike = (p: Print): void => {
  p.shape(C.grey, curve([[-28, -26], [-22, -50], [24, -52], [36, -32], [24, -14], [-20, -14]], true), 2.2).line(oval(2, -28, 9), 1.6, C.black, true)
  for (const y of [-46, -42, -38]) p.line([[8, y], [28, y + 1]], 1.3)
  p.shape(C.grey, curve([[-6, -18], [-52, -14], [-98, -20], [-99, -11], [-52, -5], [-6, -9]], true), 2)
  p.line([[48, -84], [68, -29]], 8.4).line([[48, -84], [68, -29]], 4.6, C.grey).shape(C.grey, oval(68, -29, 6), 1.7)
  p.shape(GLASS, curve([[44, -100], [50, -124], [60, -140], [67, -136], [66, -112], [64, -98]], true), 2)
  p.line([[56, -112], [60, -128]], 1.6, C.white)
  solid(p, C.white, curve([[38, -40], [46, -54], [62, -62], [82, -58], [96, -44], [101, -28], [94, -30], [84, -46], [68, -52], [54, -46], [46, -32]], true), 3, 2.1)
  solid(p, SHOE, curve([[-62, -70], [-54, -84], [-26, -76], [4, -78], [2, -62], [-58, -60]], true), 3, 2.1)
  solid(p, C.white, curve([[-2, -58], [2, -78], [20, -90], [38, -82], [44, -62], [22, -52]], true), 4, 2.3)
  solid(p, C.white, curve([[36, -62], [38, -90], [48, -104], [64, -100], [76, -84], [74, -70], [62, -54], [48, -48]], true), 4, 2.3)
  p.fill(BLUE, curve([[38, -74], [54, -78], [72, -76], [70, -70], [54, -71], [38, -67]], true, 4), 0)
  p.shape('#fff3c4', oval(74, -84, 4.4, 6.4), 1.7).shape(BLUE, oval(73, -67, 4, 4.6), 1.6)
  solid(p, C.white, curve([[-40, -54], [-58, -64], [-92, -72], [-101, -64], [-88, -50], [-64, -46]], true), 3, 2.1)
  solid(p, C.white, rect(-92, -62, 50, 30, 5), 4, 2.3)
  p.text('C.S.G.T', -67.4, -46, 13.4, BLUE).line([[-88, -37], [-46, -37]], 2, BLUE)
  p.line([[-95, -66], [-98, -112]], 4.4).line([[-95, -66], [-98, -112]], 1.8, C.grey)
  p.glow(-98, -119, 26, '#6fb0ff', 0.75).shape('#3f86e8', curve([[-105, -112], [-105, -121], [-98, -126], [-91, -121], [-91, -112]], true, 4), 1.9)
    .line([[-101, -119], [-99, -121]], 1.8, C.white)
}
const bars = (p: Print): void => void p.line(curve([[48, -92], [40, -100], [27, -101]]), 5).line([[42, -100], [37, -115]], 2).shape(C.sky, oval(35, -120, 7, 5.6), 1.8)
const policeBike = (p: Print): void => {
  p.line([[-6, -16], [-16, 0]], 4)
  for (const x of [-68, 68]) p.at(x, -29, () => wheel(p))
  motorbike(p)
  bars(p)
}
const capRide = (p: Print): void => {
  motorbike(p)
  sleeve(p, [[2, -122, 7], [18, -108, 6.4], [30, -102, 5.2]])
  p.at(-18, -80, () => shirtSide(p, 45, 34), 0.1)
  leg(p, [[-20, -76, 10], [16, -70, 8.6], [8, -34, 6.8]])
  p.at(-5, -145, () => captainSide(p, [10.4, -5.6, 0.04], (q) => {
    q.line(curve([[-8, 14], [-3, 29], [6, 36]]), 1.8)
    q.at(-2, 8.6, () => helmet(q), 0.06, 1.08)
  }))
  bars(p)
  sleeve(p, [[-10, -122, 7.6], [2, -100, 6.8], [26, -101, 5.4]], true)
  fist(p, 31, -101)
}

// Things ------------------------------------------------------------------------------------------

export const board = (words: readonly [string, string], sizes: readonly [number, number]) => (p: Print): void => {
  solid(p, TAPE, rect(-37, -13, 74, 26, 2), 3, 2.4)
  p.text(words[0], 0, -4.9, sizes[0]).text(words[1], 0, 5.7, sizes[1])
}
/** With nobody in it: on its way through the air, or on a dog, who has no use for the holes. */
const helmetBare = (p: Print): void => {
  p.line(curve([[24.4, -32], [25, -24], [30, -17]]), 2.2).shape(C.grey, rect(27.8, -19.6, 4.8, 4, 0.8), 1.3)
  tetHelmet(p)
  p.fill(C.black, oval(19, -40.4, 3.4, 2.8), 0)
}
/** On the goat. Its horns have found the holes: one on this side of the stripe, one on the other. They lie over those it has under the helmet. */
const helmetOnGoat = (p: Print): void => {
  p.line(curve([[24.4, -32], [25, -24], [30, -17]]), 2.2).shape(C.grey, rect(27.8, -19.6, 4.8, 4, 0.8), 1.3)
  p.shape(C.ochre, curve([[28, -51], [25.8, -57], [19.4, -61.8], [8, -63.4], [15, -58.8], [19, -54], [20, -49]], true, 4), 1.8)
  tetHelmet(p)
  p.fill(C.black, oval(18.8, -38.8, 4.8, 4), 0)
  p.shape(C.ochre, curve([[21.8, -39.6], [18.8, -45.8], [12.2, -49.8], [0.4, -51.4], [6.4, -45.4], [10.6, -42], [15.6, -37]], true, 4), 1.8)
}

/** A bike like yours, in blue, without anybody on it. */
const family = (p: Print): void => {
  p.line([[-52, -84], [-62, -31]], 3).shape(C.brown, rect(-100, -90, 90, 6.4, 1.4), 2.2)
  p.shape(C.blue, curve([[-97, -47], [-88, -63], [-66, -71], [-40, -67], [-26, -49], [-32, -47], [-44, -59], [-64, -63], [-82, -57], [-91, -44]], true), 2.1)
  p.line(curve([[6, -17], [-14, -12], [-40, -16]]), 4, C.dark).shape(C.grey, curve([[-38, -21], [-92, -25], [-94, -16], [-38, -10]], true), 1.9)
  p.shape(C.grey, curve([[-20, -37], [-4, -45], [18, -41], [24, -25], [12, -12], [-12, -13], [-22, -23]], true), 2.2).line(oval(0, -27, 8), 1.7, C.black, true)
  p.shape(C.blue, curve([[-24, -77], [-10, -79], [14, -59], [30, -55], [46, -87], [54, -87], [40, -43], [20, -41], [-4, -47], [-24, -61]], true), 2.3)
  p.line([[55, -103], [63, -29]], 6, C.grey).line([[52, -103], [59.6, -29]], 1.7).line([[58, -103], [66, -29]], 1.7)
  p.shape(C.blue, curve([[35, -49], [46, -65], [64, -68], [84, -59], [94, -41], [88, -39], [78, -53], [62, -61], [48, -57], [40, -45]], true), 2.1)
  p.shape(C.white, curve([[50, -101], [60, -93], [55, -67], [42, -37], [28, -25], [23, -31], [35, -47], [45, -75]], true), 2.3)
  p.shape(C.dark, curve([[-46, -84], [-40, -89], [8, -87], [34, -82], [36, -77], [12, -76], [-40, -77]], true), 2)
  p.shape(C.yellow, oval(64, -103, 7, 8), 2).line(curve([[46, -111], [54, -109], [60, -113]]), 4)
  p.shape(C.white, rect(-103, -76, 17, 11, 1), 1.4).text('TẾT', -94.4, -70, 7.4)
}
/** Somebody in a helmet, from the side, looking right. */
const passenger = (p: Print, shell: string, stripe: string, size = 1, smile: Path = [[8, 6], [12, 7.6], [15, 5]]): void => {
  p.at(0, 0, () => {
    p.shape(C.skin, curve([[-12, -10], [12, -12], [16, -4], [18, 0], [14, 3], [11, 11], [0, 14], [-10, 7]], true), 2.1)
    p.dot(10, -4, 1.7).line(curve([[6, -8], [9, -9.6], [13, -8]]), 1.5).line(curve(smile), 1.6).fill(C.pink, oval(4.5, 3, 3.2, 2.6), 0)
    p.line(curve([[-8, -5], [-5, 7], [3, 14]]), 1.6)
    solid(p, shell, curve([[-17, -3], [-18, -15], [-9, -26], [4, -27], [15, -19], [18, -9], [4, -10], [-10, -5]], true), 3, 2.3)
    p.line(curve([[-10, -25], [-5, -17], [-6, -7]]), 3, stripe).line([[17, -9], [26, -7]], 3)
  }, 0, size)
}
const FUR = '#f0a3a8'
const bearFamily = (p: Print): void => {
  family(p)
  // The fourth passenger, and the only one who has time to look at you.
  p.shape(FUR, limb([[-58, -92, 13], [-40, -84, 12], [-28, -78, 11]], true), 2.3)
  solid(p, FUR, oval(-66, -122, 34, 37), 6, 2.5)
  for (const x of [-88, -44]) p.shape(FUR, oval(x, -196, 11), 2.2).fill('#f9cfc8', oval(x, -196, 5.6), 0)
  solid(p, FUR, oval(-65, -176, 29, 26), 5, 2.5)
  p.shape(C.white, oval(-60, -166, 13, 9.6), 1.6).shape(C.dark, oval(-60, -171, 4.6, 3.2), 1.2).line(curve([[-65, -163], [-60, -160], [-55, -163]]), 1.6)
  p.dot(-74, -180, 3).dot(-48, -180, 3).dot(-73, -181, 1, C.white).dot(-47, -181, 1, C.white)
  p.line(curve([[-86, -190], [-84, -162], [-66, -150], [-48, -154], [-42, -190]]), 2)
  const shell = curve([[-86, -190], [-84, -205], [-70, -213], [-56, -212], [-45, -202], [-42, -190], [-64, -193]], true)
  solid(p, C.red, shell, 4, 2.3)
  p.line(curve([[-66, -213], [-63, -204], [-64, -194]]), 3.4, C.white)
  // Mother, father, and a boy who has asked four times whether they are nearly there.
  p.shape(C.dark, curve([[-34, -92], [-10, -98], [12, -92], [16, -80], [8, -52], [-4, -48], [-2, -72], [-24, -80]], true), 2.2)
    .shape(SHOE, curve([[-6, -50], [6, -52], [16, -45], [14, -41], [-6, -42]], true, 4), 1.7)
  solid(p, C.yellow, curve([[-34, -90], [-35, -112], [-26, -130], [-12, -134], [-2, -124], [0, -104], [-2, -88]], true), 4, 2.4)
  p.at(-17, -147, () => passenger(p, '#9a7bb5', C.white, 0.94))
  p.shape('#3c4f63', curve([[2, -90], [24, -94], [44, -86], [48, -75], [40, -52], [33, -37], [21, -39], [28, -57], [30, -72], [8, -74]], true), 2.3)
    .shape(SHOE, curve([[20, -39], [33, -37], [43, -33], [41, -28], [20, -29]], true, 4), 1.8)
  solid(p, C.green, curve([[2, -86], [-1, -110], [5, -134], [20, -142], [33, -136], [38, -116], [34, -86]], true), 4, 2.5)
  p.shape(C.white, curve([[34, -92], [35, -108], [44, -115], [53, -110], [54, -92]], true), 2)
  for (const y of [-106, -100]) p.line([[36, y], [53, y]], 2.4, C.red)
  p.at(45, -125, () => passenger(p, C.yellow, C.blue, 0.72, [[7, 7], [11, 5.4], [15, 6]]))
  p.at(24, -157, () => passenger(p, C.white, C.blue))
  solid(p, C.green, curve([[10, -134], [22, -132], [33, -116], [55, -114], [57, -106], [28, -104], [14, -114]], true), 3, 2.3)
  p.shape(C.skin, oval(59, -110, 4.8, 4.2), 1.6)
  // Everybody holds on to somebody.
  p.shape(C.yellow, limb([[-20, -122, 6.6], [-6, -110, 6], [12, -108, 5]]), 2.1).shape(C.skin, oval(15, -108, 4.4, 4), 1.5)
  p.shape(FUR, limb([[-54, -138, 11], [-38, -126, 10.4], [-24, -120, 9.6]], true), 2.3)
  for (const [w, c] of [[4, C.black], [2, C.red]] as const) p.line(curve([[-99, -114], [-66, -104], [-34, -108]]), w, c).line(curve([[-94, -96], [-66, -86], [-36, -96]]), w, c)
}

/** Hung up by its strap, inside out of the rain. The origin is where it hangs. */
const hungUp = (p: Print, x: number, y: number, long: number, shell: string, stripe: string, size: number, turn: number): void => void p.at(x, y, () => {
  p.lines([[[0, 0], [-15, long]], [[0, 0], [13, long - 1]]], 1.8)
  p.at(0, long, () => {
    solid(p, shell, curve([[-18, -4], [-17, 9], [-8, 19], [5, 20], [15, 12], [18, 0], [8, -3], [-6, -5]], true), 3, 2.3)
    p.line(curve([[-9, 18], [-4, 9], [-5, -3]]), 3, stripe).line([[17, 1], [27, -2]], 3)
    p.shape(C.dark, oval(-0.4, -1.6, 17.4, 4.6), 1.8)
  }, 0)
}, turn, size)
/** Home. Nobody on it, and it stands a hand higher than it did this morning. */
const bearHome = (p: Print): void => {
  p.line([[-4, -16], [-14, 3]], 4)
  family(p)
  // What held the bear, and a little of the bear.
  for (const [w, c] of [[4, C.black], [2, C.red]] as const) p.line(curve([[-97, -88], [-106, -66], [-99, -42], [-104, -30]]), w, c)
    .line(curve([[-46, -84], [-52, -72], [-47, -62], [-51, -54]]), w, c)
  for (const [x, y, s] of [[-104, -28, 1], [-51, -52, -1]] as const) p.line(curve([[x, y], [x + s, y + 5], [x + s * 5, y + 4], [x + s * 4, y]]), 2.2)
  for (const [x, y, r] of [[-78, -92, 5], [-71, -93, 3.6], [-60, -71, 3.4]] as const) p.shape(FUR, oval(x, y, r, r * 0.7), 1.4)
  hungUp(p, 47, -110, 24, C.white, C.blue, 1, 0.34)
  hungUp(p, 58, -112, 30, '#9a7bb5', C.white, 0.94, -0.26)
  // The smallest one has gone to the smallest of those who are left.
  p.at(66, -104.6, () => {
    solid(p, C.yellow, curve([[-17, -3], [-18, -15], [-9, -26], [4, -27], [15, -19], [18, -9], [4, -10], [-10, -5]], true), 3, 2.3)
    p.line(curve([[-10, -25], [-5, -17], [-6, -7]]), 3, C.blue).line([[17, -9], [26, -7]], 3)
  }, 0.1, 0.72)
}

const tent = (p: Print): void => {
  for (const x of [-120, 120]) p.line([[x, 0], [x, -190]], 7).line([[x, 0], [x, -190]], 3.6, C.white)
  p.shape('#1f4279', [[-128, -192], [128, -192], [112, -178], [-112, -178]], 1.8)
  // Out of the sun: a table, water, cold towels, and a box of helmets for whoever has none.
  p.shape(C.brown, rect(-96, -34, 46, 32, 1), 2.1).line([[-96, -24], [-50, -24]], 1.4)
  for (const [x, y, c, stripe] of [[-84, -36, C.red, C.white], [-66, -37, C.yellow, C.blue], [-75, -44, C.red, C.white]] as const) {
    const shell = curve([[x - 12, y + 4], [x - 11, y - 6], [x, y - 12], [x + 11, y - 6], [x + 12, y + 4]], true, 4)
    p.fill(c, shell).inside(shell, () => p.line(curve([[x - 1, y - 14], [x + 3, y - 4], [x + 3, y + 6]]), 4, stripe)).line(shell, 1.8, C.black, true)
  }
  p.shape(C.white, [[-40, -72], [104, -72], [108, -4], [-44, -4]], 2.3)
  p.shape(C.white, rect(-46, -78, 156, 8, 1.4), 2.2)
  for (const x of [-20, 6, 60, 86]) p.line(curve([[x, -68], [x + 3, -40], [x - 1, -8]]), 1.3, C.grey)
  p.text('0 ĐỒNG', 32, -40, 30, RED)
  for (const x of [-34, -21, -8, 5, 18]) p.at(x, -79, () => {
    p.shape(GLASS, curve([[-4.6, 0], [-5, -16], [-2, -21], [2, -21], [5, -16], [4.6, 0]], true, 3), 1.6).line([[-4, -9], [4, -9]], 3, C.sky)
    p.shape(BLUE, rect(-2.6, -25, 5.2, 4.6, 0.8), 1.3)
  })
  p.shape('#dfe9e4', rect(44, -98, 56, 20, 2), 2)
  for (const [x, y] of [[52, -101], [64, -101], [76, -101], [88, -101], [58, -109], [70, -109], [82, -109]] as const) {
    p.shape(C.white, oval(x, y, 6, 4.8), 1.5).line(oval(x, y, 2.4, 1.8, 0, 5), 0.9)
  }
  // The roof.
  const roof: Path = [[-138, -186], [-70, -236], [70, -236], [138, -186]]
  p.fill(BLUE, roof).inside(roof, () => {
    for (const [a, b] of [[-0.87, -0.62], [-0.38, -0.13], [0.13, 0.38], [0.62, 0.87]] as const) {
      p.fill(C.white, [[a * 70, -236], [b * 70, -236], [b * 138, -186], [a * 138, -186]], 0)
    }
  })
  p.line(roof, 2.5, C.black, true)
  p.shape(C.white, rect(-140, -190, 280, 34, 2), 2.4).text('TIẾP SỨC NGƯỜI VỀ QUÊ', 0, -171.6, 24.5, RED)
}

const LAMPS: readonly Lamp[] = [{ x: -98, y: -119, r: 120, strength: 0.9, colour: '#5fa0ff' }, { x: 78, y: -84, r: 130, strength: 0.8, colour: '#ffe2a0' }]
const at = (draw: (p: Print) => void, w = 120, h = 194): Figure => ({ w, h, draw })
const turned = (draw: (p: Print) => void, w: number, h: number): Figure => at((p) => left(p, () => draw(p)), w, h)

export const police: Company = {
  cuts: {
    capWait: at(capWait), capStop: at(capStop, 156, 238), capSalute: at(capSalute), capLook: at(capLook), capTalk: at(capTalk), capThink: at(capThink, 140, 180),
    capGo: at(capGo, 172),
    capRide: { w: 262, h: 176, under: 10, wheels: [{ x: -68, r: 28 }, { x: 68, r: 28 }], lamps: LAMPS, draw: capRide },
    herTape: at(herTape, 130, 134), herRead: at(herRead, 110, 206), herBoard: at(herBoard, 110, 164), herHelmet: at(herHelmet, 144, 164),
    // The same three, looking to the left: do not turn these round.
    herTapeL: turned(herTape, 130, 134), herHelmetL: turned(herHelmet, 144, 164), herThrewL: turned(herThrew, 140, 164), herTalkL: turned(herTalk, 120, 164),
    capSaluteL: at(capSaluteL),
    herTie: at(herTie, 140, 164), herWave: at(herWave, 116, 172), herTalk: at(herTalk, 120, 164), herPhone: at(herPhone, 100, 164),
    policeBike: { w: 262, h: 152, under: 10, lamps: LAMPS.slice(0, 1), draw: policeBike },
    bearFamily: { w: 226, h: 216, under: 10, wheels: [{ x: -62, r: 28 }, { x: 62, r: 28 }], draw: bearFamily },
    bearHome: { w: 226, h: 142, under: 10, wheels: [{ x: -62, r: 28 }, { x: 62, r: 28 }], draw: bearHome },
    tent: { w: 284, h: 240, draw: tent },
    boardVi: { w: 78, h: 18, under: 18, draw: board(['HÀNG', 'SIÊU TRƯỜNG'], [10.4, 12.4]) },
    boardEn: { w: 78, h: 18, under: 18, draw: board(['OVERSIZE', 'LOAD'], [13.6, 13.6]) },
    helmetOnGoat: { w: 116, h: 66, under: 0, draw: helmetOnGoat }, helmetBare: { w: 116, h: 58, under: 0, draw: helmetBare },
    helmetTry: { w: 116, h: 68, under: 50, draw(p) { GIFT_ART.goat(p); helmetOnGoat(p) } },
  },
}
