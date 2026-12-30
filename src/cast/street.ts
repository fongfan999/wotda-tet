import { C, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { steady } from '../art/people.ts'
import type { Company, Wheel } from './cast.ts'
import { SHOE, TAN, birdcage, facing, fist, flower, plate, stool } from './friends.ts'
import { limb, solid } from './ninja.ts'

/**
 * Everybody who has seen that your kickstand is still down. In this country you can forget your helmet, your change and your own birthday,
 * but not that: within three seconds a whole street is shouting, and every arm in it points at the same place.
 */

const MOUTH = '#8c2f20'
const STEEL = '#cfd4d2'

/** Along an arm: so far out from here in this direction, and so far to the side of it, which is up for whoever points to the left. */
const along = (x: number, y: number, a: number, k = 1) => (q: readonly number[]): Pt => [x + (Math.cos(a) * q[0]! - Math.sin(a) * q[1]!) * k, y + (Math.sin(a) * q[0]! + Math.cos(a) * q[1]!) * k]

/** A fist with one finger out of it. Origin at the wrist. */
const finger = (p: Print, x: number, y: number, a: number, skin: string = C.skin, k = 1.1): void => {
  const on = along(x, y, a, k)
  p.shape(skin, curve([[-2, 4.6], [6, 6.6], [12, 5.6], [18, 4.2], [26, 3.4], [28, 1.6], [26, -0.4], [15, -0.8], [15, -4.4], [11, -7], [4, -6.6], [-2, -4.4]], true, 4).map(on), 2)
  p.lines([[[14.6, -0.8], [9.6, -0.6]], [[14, -4], [9.4, -3.8]], curve([[3, 3], [7.6, 2.4], [9.8, 0.4]])].map((l) => l.map(on)), 1.2)
}

/** Eyes and mouth as wide open as they go. For `more` in a face: where the face is on the head, how loud, and which way the eyes go. */
const shout = (p: Print, dx: number, dy: number, k = 1, to = -1): void => {
  for (const s of [-1, 1]) {
    const eye = curve([[-4, 0], [-2.6, -4], [0.6, -4.8], [3.4, -3], [4, 0.4], [2.4, 3.6], [-0.8, 4.4], [-3.2, 2.8]], true, 3).map(([u, v]): Pt => [dx + s * 6 - to * u * (s === to ? 0.86 : 1), dy - 1.4 + v])
    p.fill(C.white, eye, 0).line(eye, 1.1, C.black, true).dot(dx + s * 6 + to * 1.5, dy - 0.9, 2.2)
  }
  p.at(dx, dy + 9.8, () => {
    p.shape(MOUTH, curve([[-5.8, -4.2], [0, -5.2], [5.8, -4.2], [5.6, 2], [0, 6.4], [-5.6, 2]], true, 4), 1.8)
    p.fill(C.pink, curve([[-3.6, 3.2], [0, 1.4], [3.6, 3.2], [0, 5.6]], true, 4), 0).fill(C.white, curve([[-4.6, -3.6], [0, -4.4], [4.6, -3.6], [3.8, -1.8], [0, -2.4], [-3.8, -1.8]], true, 3), 0)
  }, 0, k)
}

/** A bare foot in a sandal, from the side. `s` is where the toes are. */
const sandal = (p: Print, x: number, y: number, s: 1 | -1, skin: string, colour: string): void => {
  const on = (q: Path): Pt[] => q.map(([u, v]): Pt => [x + s * u, y + v])
  p.shape(skin, on(curve([[-5.4, -10], [4.6, -10], [7, -6.4], [13.4, -4], [13.6, -1.6], [-6, -1.6]], true, 4)), 1.8)
  p.line(on([[-7, -0.8], [14.6, -0.8]]), 3.2, colour).line(on(curve([[1.4, -2], [5.4, -7], [10.4, -2]])), 2.6, colour)
}

// The one who overtakes ---------------------------------------------------------------------------

const SUIT = '#3f8a80'
const TRIM = '#c65a72'
const TINY: readonly Wheel[] = [{ x: -60, r: 23 }, { x: 64, r: 23 }]

/** Four wheels would be a car, and a car could not stop at the market. */
const runabout = (p: Print): void => {
  p.line([[-90, -52], [-100, -44]], 3)
  plate(p, -114, -54)
  p.shape(C.grey, curve([[-26, -19], [-84, -28], [-90, -18], [-28, -9]], true), 1.9)
  p.shape(C.dark, curve([[-48, -38], [-12, -38], [-4, -22], [-20, -13], [-44, -17]], true, 4), 2)
  p.line([[56, -72], [64, -25]], 7.4).line([[56, -72], [64, -25]], 3.8, C.grey)
  solid(p, C.paper, curve([
    [-100, -58], [-94, -74], [-72, -82], [-24, -83], [-4, -78], [4, -58], [8, -36], [44, -35],
    [46, -24], [0, -23], [-14, -30], [-32, -46], [-56, -56], [-76, -54], [-90, -44],
  ], true), 5, 2.4)
  p.line(curve([[-92, -66], [-50, -70], [-6, -66]]), 3, TRIM).line(curve([[2, -30], [22, -29], [44, -30]]), 1.4)
  p.shape(C.red, curve([[-104, -56], [-99, -67], [-92, -66], [-94, -53]], true, 4), 1.6)
  solid(p, TRIM, curve([[38, -30], [44, -48], [62, -56], [82, -47], [92, -29], [85, -27], [75, -38], [61, -43], [49, -36]], true), 3, 2.1)
  p.shape(C.dark, curve([[-66, -82], [-60, -90], [-14, -90], [6, -86], [10, -79], [-8, -76], [-64, -77]], true), 2)
}
/** The front of it, which comes after her legs and her shopping. */
const nose = (p: Print): void => {
  solid(p, C.paper, curve([[46, -108], [60, -106], [69, -82], [66, -56], [52, -30], [40, -26], [42, -36], [51, -56], [53, -82]], true), 4, 2.3)
  p.line(curve([[56, -98], [62, -78], [58, -54]]), 3, TRIM)
  p.shape('#f6e3a6', oval(64, -108, 6, 7.4), 1.9).line(curve([[42, -113], [52, -112], [60, -117]]), 4.4).line([[53, -113], [49, -132]], 1.7).shape(C.sky, oval(48, -137, 6, 5), 1.6)
}

/** Half past five, and she has been to the market already. A plastic basket is good for thirty years. */
const shopping = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  for (const [a, b, c, d] of [[-7, -52, -5, -28], [-3, -57, -2, -28], [1, -53, 0, -28]] as const) p.line([[c, d], [a, b]], 5).line([[c, d], [a, b]], 2.4, C.green).line([[c, d], [(a + c) / 2, (b + d) / 2]], 2.4, C.white)
  p.shape(C.leaf, curve([[2, -26], [2, -40], [10, -52], [18, -44], [22, -34], [16, -24]], true), 1.9).line(curve([[8, -28], [10, -38], [11, -46]]), 1.3, C.green).line(curve([[10, -36], [15, -40]]), 1.2, C.green)
  p.shape(C.green, curve([[-16, -24], [-20, -36], [-12, -45], [-4, -36], [-4, -24]], true), 1.9).line(curve([[-10, -26], [-12, -38]]), 1.2, C.leaf)
  p.shape(C.red, oval(4, -28, 5, 4.6), 1.7)
  const tub: Pt[] = [[-15, -26], [15, -26], [12, 0], [-12, 0]]
  solid(p, '#d2567f', tub, 3, 2.2)
  p.inside(tub, () => { for (let i = -2; i < 3; i++) p.line([[i * 6 - 1, -26], [i * 5 - 1, 0]], 1.4, '#a83c62'); for (const v of [-19, -12, -5]) p.line([[-15, v], [15, v]], 1.4, '#f3b7bd') })
  p.line(tub, 2.2, C.black, true).line(curve([[-9, -26], [-7, -36], [0, -39], [7, -36], [9, -26]]), 2.6, '#a83c62')
})

/** What she wears to the market is what she sleeps in, and it is in full flower. */
const flowery = (p: Print, on: Path): void => {
  solid(p, SUIT, on, 3.4, 2.4)
  const [xs, ys] = [on.map((q) => q[0]), on.map((q) => q[1])]
  p.inside(on, () => {
    for (let y = Math.min(...ys) + 3, i = 0; y < Math.max(...ys) + 3; y += 9, i++)
      for (let x = Math.min(...xs) + (i % 2 ? 8 : 2), k = i; x < Math.max(...xs) + 3; x += 12, k++) {
        for (let j = 0; j < 5; j++) p.dot(x + Math.cos(j * 1.257 + k) * 2.5, y + Math.sin(j * 1.257 + k) * 2.5, 1.7, k % 3 ? C.paper : '#f0a9ae')
        p.dot(x, y, 1.3, k % 3 ? C.yellow : C.red)
      }
  })
  p.line(on, 2.4, C.black, true)
}

const point = (ahead: boolean) => (p: Print): void => {
  // Where the finger goes: once at your kickstand, and once at it in general, because there is also a road.
  const a = Math.PI - (ahead ? 0.33 : 0.53)
  runabout(p)
  flowery(p, limb([[-20, -91, 9], [27, -86, 8.4], [31, -46, 6.4]]))
  shopping(p, 25, -36)
  // One hand stays at home.
  p.shape(C.skin, limb([[14, -112, 4.8], [42, -112, 4.4]], true), 1.8)
  flowery(p, limb([[-10, -128, 8.4], [4, -114, 8], [20, -112, 7]]))
  flowery(p, curve([[-46, -84], [-45, -108], [-40, -128], [-30, -136], [-14, -136], [-6, -128], [-2, -108], [-2, -84], [-24, -81]], true))
  p.line(curve([[-24, -134], [-25, -110], [-25, -84]]), 1.3)
  flowery(p, limb([[-26, -90, 10], [13, -83, 9], [5, -46, 7]]))
  sandal(p, 5, -34, 1, C.skin, C.brick)
  nose(p)
  fist(p, 45, -112, C.skin, 5.4)
  const on = along(-37, -127, a)
  p.shape(C.skin, limb([[...on([20, 0]), 5.2], [...on([46, 0]), 4.4]], true), 1.9)
  finger(p, ...on([47, 0]), a, C.skin, 1.2)
  p.line([on([42, 6]), on([42, -6])], 4.6).line([on([42, 5.6]), on([42, -5.6])], 2.4, '#7fc09a')
  flowery(p, limb([[-34, -127, 9], [...on([12, 0]), 8.4], [...on([24, 0]), 8]]))
  const [x, y, turn, to] = ahead ? [-21, -157, 0.05, 1] : [-23, -156, -0.14, -1]
  // Hair that has been to the same hairdresser since 1994.
  for (const [u, v] of [[-14 - to, 6], [-14, 11], [14 - to, 6], [14.6, 11]] as const) p.shape(C.black, oval(x + u, y + v, 4.6, 4.4), 1.4)
  facing(p, x, y, { shell: C.white, stripe: C.white, brows: 'up', eyes: 'open', mouth: 'calm' }, { at: [to * 6, ahead ? 0.8 : 2], turn })
  p.at(x, y, () => {
    shout(p, to * 6, ahead ? 0.4 : 1.6, 1.06, to)
    // One cannot shout through a mask.
    p.shape('#bcd3d8', curve([[-13, 11], [to * 5, 18.4], [13, 11], [9, 20], [to * 3, 24], [-9, 20]], true, 4), 1.7)
    for (const [u, v, r, colour] of [[-11, -17, 7.4, '#e996a5'], [2, -22.4, 7.8, C.yellow], [13, -14, 6.4, '#d2567f']] as const) flower(p, u, v, r, colour, u)
  }, turn)
}

// The pavement ------------------------------------------------------------------------------------

/** What everybody on it is looking at in a moment: your kickstand, 45 cm above the road. */
const THERE: Pt = [-250, -45]
const towards = (x: number, y: number): number => Math.atan2(THERE[1] - y, THERE[0] - x)

/** An arm bent so far that it has to be drawn as two. */
const crook = (p: Print, colour: string, a: Pt, b: Pt, c: Pt, r = 5.2): void => {
  p.shape(colour, limb([[...a, r + 0.6], [...b, r]], true), 1.9).shape(colour, limb([[...b, r], [...c, r - 0.8]], true), 1.9).fill(colour, oval(...b, r - 1.3), 0)
}

const FUR = '#efe3c9'
const FAR = '#cbbd9e'
const PATCH = '#5a4335'
/** Nobody has ever taught him this. */
const cur = (p: Print, on: boolean): void => void p.at(-27, 5, () => p.at(14, 0, () => {
  if (on) {
    const leg = (pts: readonly (readonly [number, number, number])[], colour: string = FUR): void => void p.shape(colour, limb(pts, true), 1.9)
    leg([[-117, -24, 4.2], [-112, -12, 3], [-115, -2.8, 2.8]], FAR)
    leg([[-142, -24, 4], [-139, -12, 2.8], [-141, -2.8, 2.8]], FAR)
    p.shape(FUR, limb([[-112, -31, 3.4], [-100, -35, 2.8], [-86, -39, 2]], true), 1.9)
    solid(p, FUR, curve([[-150, -35], [-140, -39], [-122, -37], [-110, -34], [-107, -27], [-115, -21], [-132, -22], [-146, -20], [-154, -26]], true), 3, 2.2)
    p.fill(PATCH, curve([[-129, -37], [-114, -35], [-111, -28], [-122, -27], [-130, -31]], true, 4), 0)
    leg([[-146, -26, 4.4], [-155, -17, 3], [-147, -11, 2.8]])
    leg([[-113, -26, 5.4], [-108, -13, 3.4], [-111, -2.8, 3]])
    p.shape(FUR, curve([[-155, -28], [-160, -42], [-150, -46], [-140, -36], [-142, -26]], true, 5), 1.9).fill(FUR, oval(-146, -31, 6, 5), 0)
    solid(p, FUR, curve([[-147, -51], [-155, -52], [-161, -46], [-173, -43], [-174, -38], [-163, -36.6], [-152, -37], [-145, -43]], true, 5), 2.4, 2.1)
    p.dot(-173.4, -42.4, 2.5).dot(-158.4, -45.6, 1.6).line([[-171, -39.6], [-163, -39.4]], 1.2)
    p.shape(PATCH, curve([[-151, -52], [-144, -60], [-139, -51], [-143, -43]], true, 4), 1.7)
  } else {
    solid(p, FUR, curve([[-160, -3], [-159, -14], [-148, -22], [-130, -23], [-115, -16], [-110, -5], [-118, 0], [-150, 0]], true), 3, 2.2)
    p.fill(PATCH, curve([[-133, -22], [-118, -17], [-113, -8], [-125, -10], [-134, -16]], true, 4), 0)
    p.line(curve([[-126, -1], [-122, -11], [-112, -12]]), 1.7)
    p.shape(FUR, limb([[-111, -4, 3.4], [-128, -1, 3], [-142, -2.6, 2.2]], true), 1.8)
    solid(p, FUR, curve([[-150, -17], [-157, -17], [-163, -10], [-173, -6], [-173, -1], [-160, 0.4], [-149, -1], [-145, -9]], true, 5), 2.4, 2.1)
    p.dot(-172.6, -4.6, 2.4).line(curve([[-161.6, -8.6], [-158.8, -6.8], [-156, -8.6]]), 1.6)
    p.shape(PATCH, curve([[-152, -17], [-145, -15], [-144, -5], [-150, -6]], true, 4), 1.7)
  }
}), 0, 0.92)

const VEST = '#f7f0df'
/** A head that has given up on hair. */
const dome = (q: Print, skin: string): void => void q.fill(skin, curve([[-14.4, -6], [-13, -16], [0, -21.6], [13, -16], [14.4, -6], [0, -4]], true, 5), 0)
  .line(curve([[-14.6, -6], [-13, -16], [0, -21.6], [13, -16], [14.6, -6]]), 2.2).line(curve([[-6, -15.6], [-1, -17.6]]), 1.8, C.white)
/** Iced coffee, and nowhere to be until noon. */
const idler = (p: Print, on: boolean): void => {
  const [x, y] = [-90, 5]
  p.at(x + 1, y, () => stool(p, 0, 0), 0, 0.6)
  // On a stool like that the knees are where the ears are.
  for (const s of [1, -1] as const) {
    sandal(p, x + s * 23, y, s, TAN, C.blue)
    p.shape(TAN, limb([[x + s * 26, y - 38, 6.4], [x + s * 22, y - 9, 4.8]]), 1.9)
    solid(p, '#5f7a5c', curve([[x + s * 2, y - 30], [x + s * 19, y - 48], [x + s * 30, y - 48], [x + s * 33.6, y - 38], [x + s * 32, y - 31], [x + s * 19, y - 31], [x + s * 5, y - 18]], true, 5), 3, 2.2)
  }
  const [hx, hy] = on ? [x - 3, y - 85] : [x, y - 84]
  solid(p, VEST, curve([[x - 16, y - 22], [x - 20, y - 36], [hx - 16, y - 58], [hx - 10, y - 69], [hx + 10, y - 69], [hx + 16, y - 58], [x + 20, y - 36], [x + 16, y - 22], [x, y - 18]], true), 3.4, 2.3)
  p.shape(TAN, curve([[hx - 7, y - 70], [hx, y - 55], [hx + 7, y - 70]], true, 5), 1.6)
  const top = (q: Print): void => {
    dome(q, TAN)
    for (const s of on ? [1] : [-1, 1]) q.shape(C.dark, curve([[s * 14.6, 4], [s * 17.4, -2], [s * 15.4, -9.4], [s * 12.4, -5]], true, 4), 1.5)
  }
  const glass = (cx: number, cy: number, turn: number): void => void p.at(cx, cy, () => {
    p.shape('#6b4326', [[-6, -10], [6, -10], [5, 8], [-5, 8]], 1.9).fill('#d9b98c', [[-5.4, -10], [5.4, -10], [5, -5.4], [-5, -5.4]], 0)
    p.shape(C.white, rect(-4, -9, 4.6, 4.6, 0.8), 1).line([[2, -7], [7, -19]], 1.9, STEEL)
  }, turn)
  if (on) {
    const a = towards(hx - 13, y - 60)
    const to = along(hx - 13, y - 60, a)
    crook(p, TAN, [hx + 14, y - 60], [x + 29, y - 52], [x + 27, y - 42])
    p.shape(TAN, limb([[...to([-2, 0]), 6.4], [...to([22, 0]), 5.4], [...to([44, 0]), 4.4]], true), 2)
    const [gx, gy] = to([51, 1])
    glass(gx - 2, gy - 6, -0.7)
    // It was quite full.
    for (const [u, v, r] of [[-9, -23, 2.8], [-15, -14, 2.1], [-1, -31, 1.8], [-15, -29, 1.6]] as const) p.shape('#6b4326', oval(gx + u, gy + v, r), 1.1)
    p.shape(C.white, rect(gx - 9, gy - 38, 5, 5, 0.8), 1.3)
    p.shape(TAN, oval(gx + 1, gy + 0.6, 5.8, 5.2), 1.8)
    facing(p, hx, hy, { skin: TAN, hair: C.dark, eyes: 'open', brows: 'up', mouth: 'calm', top, more: (q) => shout(q, -6, 1, 1.04) }, { at: [-6, 1.4], turn: -0.1 })
  } else {
    facing(p, hx, hy, { skin: TAN, hair: C.dark, eyes: 'half', brows: 'calm', mouth: 'smile', top }, { at: [-2, 4], turn: 0.06 })
    crook(p, TAN, [hx + 14, y - 60], [x + 24, y - 42], [x + 8, y - 44])
    glass(x - 1, y - 50, 0.06)
    crook(p, TAN, [hx - 14, y - 60], [x - 24, y - 42], [x - 6, y - 45])
  }
}

const NAVY = '#2f4668'
/** The last day of school before the holidays. */
const pupil = (p: Print, on: boolean): void => {
  const [x, y] = [-55, -7]
  for (const s of [-1, 1] as const) {
    p.shape(C.skin, limb([[x + s * 5.8, y - 48, 4.6], [x + s * 5.8, y - 10, 3.8]]), 1.8)
    p.shape(C.white, rect(x + s * 5.8 - 4, y - 13, 8, 8, 1.4), 1.5).shape(SHOE, curve([[x + s * 5.8 - 5, y - 6], [x + s * 5.8 + 5, y - 6], [x + s * 7 + 6, y], [x + s * 7 - 6, y]], true, 4), 1.6)
  }
  solid(p, C.pink, curve([[x - 2, y - 106], [x + 15, y - 105], [x + 20, y - 92], [x + 18, y - 68], [x + 2, y - 66]], true), 3, 2.1)
  solid(p, NAVY, [[x - 11, y - 72], [x + 11, y - 72], [x + 17, y - 36], [x - 17, y - 36]], 3, 2.2)
  p.lines([[[x - 4, y - 68], [x - 7, y - 37]], [[x + 4, y - 68], [x + 6, y - 37]]], 1.3)
  solid(p, C.white, curve([[x - 12, y - 70], [x - 13, y - 94], [x - 9, y - 107], [x + 9, y - 107], [x + 13, y - 94], [x + 12, y - 70], [x, y - 67]], true), 3, 2.2)
  // The scarf that every mother has to tie again at half past six in the morning.
  p.shape(C.red, [[x - 9, y - 107], [x + 9, y - 107], [x + 2, y - 98], [x + 6, y - 82], [x, y - 88], [x - 6, y - 82], [x - 2, y - 98]], 1.7)
  const lolly = (cx: number, cy: number, a: number): void => {
    const o = along(cx, cy, a)
    p.line([o([0, 0]), o([14, 0])], 3.4).line([o([0, 0]), o([14, 0])], 1.6, C.paper)
    p.shape('#ef8f4e', curve([[9, -4.6], [20, -4.6], [24.4, 0], [20, 4.6], [9, 4.6]], true, 4).map(o), 1.9).line([o([12, 1.4]), o([19, 1.4])], 1.5, C.paper)
  }
  const short = (a: Pt, b: Pt): void => solid(p, C.white, limb([[...a, 6.2], [...b, 6.6]]), 2, 2)
  const [hx, hy] = [on ? x - 2 : x, y - 124]
  const top = (q: Print): void => {
    q.shape(C.black, curve([[-15.4, 4], [-17.4, -6], [-12, -18], [0, -22], [12, -18], [17.4, -6], [15.4, 4], [12.6, -5], [4, -7], [-4, -6], [-12.6, -5]], true), 1.8)
    q.line(curve([[-8, -16], [-2, -18.6], [4, -18]]), 1.4, '#8a7f86')
  }
  const tail = (sx: number, fly: number): void => void p.at(hx + sx * 15, hy - 6, () => {
    p.shape(C.black, curve([[0, -2], [8, -5], [15, 2], [18, 14], [13, 12], [6, 8], [0, 4]], true), 1.7).shape(C.red, oval(1, 0.6, 2.8, 3.6), 1.4)
  }, fly * sx, sx, 1)
  tail(1, on ? -0.75 : 0.3)
  tail(-1, on ? 0.2 : 0.3)
  if (on) {
    crook(p, C.skin, [x + 11, y - 100], [x + 21, y - 86], [x + 13, y - 74], 4.6)
    short([x + 9, y - 101], [x + 18, y - 90])
    facing(p, hx, hy, { eyes: 'open', brows: 'up', mouth: 'calm', top, more: (q) => shout(q, -6, 1, 1) }, { at: [-6, 1], turn: -0.1 })
    // Over the head of whoever is sitting there.
    const to = along(x - 9, y - 101, Math.PI + 0.02)
    lolly(...to([54, 0]), Math.PI - 0.32)
    p.shape(C.skin, limb([[...to([0, 0]), 5], [...to([28, 0]), 4.6], [...to([50, 0]), 4.2]], true), 1.9)
    p.shape(C.skin, oval(...to([53, 0]), 5, 4.6), 1.7)
    short(to([-2, 0]), to([13, 0]))
    // It has been out of the box for ten minutes, and he has no hair.
    p.shape('#ef8f4e', curve([[-112, -92], [-109.6, -87.6], [-112, -85], [-114.4, -87.6]], true, 3), 1.2)
  } else {
    facing(p, hx, hy, { eyes: 'laugh', brows: 'up', mouth: 'smile', top, more: (q) => void q.shape(C.pink, curve([[-11, 7.4], [-6, 9], [-8, 13.4], [-13, 12]], true, 4), 1.4) }, { at: [-3, 1], turn: -0.1 })
    crook(p, C.skin, [x + 11, y - 100], [x + 19, y - 84], [x + 6, y - 78], 4.6)
    short([x + 9, y - 101], [x + 17, y - 89])
    lolly(x - 22, y - 95, -1.32)
    crook(p, C.skin, [x - 11, y - 100], [x - 19, y - 84], [x - 21, y - 95], 4.6)
    short([x - 9, y - 101], [x - 17, y - 89])
  }
}

/** Limewash with a little green in it, like every wall that is older than the people in front of it. */
const PLASTER = '#9fbaa6'
const DAMP = '#86a390'
/** The shop: a mirror on a wall that belongs to somebody else. */
const parlour = (p: Print): void => {
  const tiles = (x: number, y: number, w: number): void => solid(p, '#b8684a', rect(x, y, w, 8, 1.4), 2, 2.1)
  const low = rect(-20, -94, 144, 94, 1)
  solid(p, PLASTER, low, 4, 2.3)
  p.inside(low, () => {
    p.fill(DAMP, curve([[-20, -14], [30, -10], [80, -16], [122, -9], [122, 4], [-20, 4]], false, 4), 0)
    p.shape('#c07a58', curve([[98, -74], [110, -78], [120, -70], [120, -40], [108, -44], [102, -56]], true, 4), 1.4)
    p.lines([[[98, -66], [120, -66]], [[100, -56], [120, -56]], [[104, -47], [120, -47]], [[110, -78], [110, -66]], [[106, -66], [106, -56]], [[114, -56], [114, -47]]], 1.2)
  })
  tiles(-24, -101, 152)
  solid(p, PLASTER, rect(-34, -160, 38, 160, 1), 4, 2.3)
  p.fill(DAMP, curve([[-32, -12], [-16, -15], [2, -10], [2, -1], [-32, -1]], true, 4), 0)
  tiles(-38, -167, 46)
  p.shape(C.brown, rect(-28, -154, 26, 36, 1.4), 2.1).shape('#c9dfe0', rect(-24.6, -150.6, 19.2, 29.2, 0.6), 1.4)
  p.lines([[[-21, -130], [-11, -145]], [[-18, -124], [-12, -133]]], 2, C.white)
  p.text('HỚT', -15, -43, 13, C.brick).text('TÓC', -15, -29, 13, C.brick)
  p.shape(C.green, curve([[106, -101], [106, -112], [109, -116], [112, -112], [112, -101]], true, 4), 1.6).line([[109, -116], [109, -121]], 2)
}

const CAPE = '#eab54c'
/** Half of him is ready for the holidays. */
const customer = (p: Print, on: boolean): void => {
  const x = 45
  for (const u of [-13, 15]) p.line([[x + u, -24], [x + u * 1.2, 0]], 3.4, C.dark)
  for (const u of [3, -13]) {
    p.shape(C.dark, limb([[x + u, -26, 6.4], [x + u - 2, -8, 5.4]]), 1.9)
    p.shape(SHOE, curve([[x + u - 14, -4], [x + u - 6, -9], [x + u + 4, -8], [x + u + 5, 0], [x + u - 14, 0]], true, 4), 1.7)
  }
  if (on) {
    const a = towards(x - 18, -62)
    const to = along(x - 18, -62, a)
    p.shape(C.skin, limb([[...to([-6, 0]), 5.4], [...to([22, 0]), 4.6]], true), 2)
    finger(p, ...to([23, 0]), a, C.skin, 1.05)
  }
  const sheet = curve(on
    ? [[x - 6, -73], [x + 8, -73], [x + 20, -62], [x + 27, -40], [x + 31, -14], [x + 12, -11], [x - 12, -12], [x - 28, -16], [x - 27, -38], [x - 29, -54], [x - 21, -67]]
    : [[x - 6, -72], [x + 8, -72], [x + 20, -61], [x + 27, -40], [x + 31, -14], [x + 12, -11], [x - 12, -12], [x - 31, -15], [x - 26, -40], [x - 20, -60]], true)
  solid(p, CAPE, sheet, 4, 2.4)
  p.inside(sheet, () => { for (const [u, v] of [[-20, -15], [-7, -6], [7, 6], [20, 15]] as const) p.line(curve([[x + v * 0.4, -76], [x + (u + v) / 2.4, -46], [x + u * 1.26, -8]]), 2.6, C.paper) })
  p.line(sheet, 2.4, C.black, true)
  const [hx, hy] = on ? [x - 3, -89] : [x - 1, -86]
  p.shape(C.white, curve([[hx - 11, hy + 14], [hx, hy + 19], [hx + 11, hy + 14], [hx + 10, hy + 20], [hx, hy + 24], [hx - 10, hy + 20]], true, 4), 1.7)
  const top = (q: Print): void => {
    // Right: number two. Left: since the mid-autumn festival.
    q.fill('#a08d80', curve([[2, -14], [2, -19.6], [11, -16.6], [15.4, -8], [15, 2], [12.4, -3], [10, -9]], true, 4), 0).line(curve([[2, -19.6], [11, -16.6], [15.4, -8], [15, 2]]), 2.1)
    for (const [u, v] of [[5, -16], [9, -13.4], [12.6, -8.6], [5.6, -12.4], [13.4, -3]] as const) q.dot(u, v, 0.9)
    q.shape(C.black, curve([[3, -12], [4, -22], [2, -30], [-6, -28], [-9, -33], [-15, -27], [-22, -27], [-21, -19], [-28, -13], [-22, -8], [-26, 0], [-20, 1], [-19, 9], [-14.4, 5], [-13.6, -3], [-8, -8], [-3, -6]], true, 4), 1.8)
    q.lines([curve([[-12, -21], [-6, -24], [-1, -23]]), curve([[-19, -10], [-15, -16]]), curve([[-9, -14], [-4, -16]])], 1.5, '#8a7f86')
  }
  facing(p, hx, hy, on ? { eyes: 'open', brows: 'up', mouth: 'calm', top, more: (q) => shout(q, -5.6, 1, 1) } : { eyes: 'shut', brows: 'calm', mouth: 'calm', top }, on ? { at: [-5.6, 1], turn: -0.08 } : { at: [-3, 5], turn: -0.12 })
  // What was still on it a minute ago.
  for (const [u, v, k] of [[-30, 5, 0.8], [17, 6, 1], [33, 4, 0.7]] as const)
    p.at(x + u, v, () => p.shape(C.black, curve([[-8, 0], [-5, -4.4], [-2, -2], [2, -6], [4, -2.4], [9, -3.6], [7, 1.6], [0, 2.4]], true, 4), 1.2), 0, k)
}

const COAT = '#f3ead6'
const GREYING = '#5d5550'
const scissors = (p: Print, x: number, y: number, a: number, open: number): void => {
  const o = along(x, y, a)
  for (const s of [-1, 1]) {
    const c = along(8, 0, s * open)
    p.shape(STEEL, ([[-2, -2.6], [26, -1.8], [31, 0.4], [25, 2.2], [-2, 2.4]] as Pt[]).map(c).map(o), 1.7)
    p.line(oval(-3.6, s * -4.8, 5, 3.8).map(o), 2.6, C.brick, true)
  }
  p.dot(...o([8, 0]), 1.5)
}
/** Thirty years on this corner. He can cut without looking, and now he has to. */
const barber = (p: Print, on: boolean): void => {
  const x = 89
  for (const u of [8, -7]) {
    sandal(p, x + u, 0, -1, C.skin, C.brown)
    solid(p, C.dark, limb([[x + u * 0.8, -70, 9], [x + u, -36, 7.4], [x + u, -8, 6.8]]), 3, 2.2)
  }
  const lean = on ? -3 : -5
  const [hx, hy] = on ? [x - 4, -152] : [x - 9, -148]
  const [dx, dy] = on ? [-6, 0.6] : [-5, 5]
  if (on) crook(p, COAT, [x + 12, -122], [x + 23, -98], [x + 15, -80], 7)
  solid(p, COAT, curve([[x - 18, -48], [x - 17, -86], [x + lean - 15, -119], [x + lean - 8, -133], [x + lean + 8, -133], [x + 15, -119], [x + 18, -86], [x + 19, -48], [x, -45]], true), 4, 2.4)
  p.line(curve([[x + lean, -132], [x - 2, -90], [x - 1, -46]]), 1.4).line([[x + 4, -76], [x + 14, -76], [x + 13, -64], [x + 5, -64], [x + 4, -76]], 1.4)
  p.line([[x + 8, -76], [x + 8, -84]], 2.4, C.red).line([[x + 11.6, -76], [x + 12, -82]], 2, C.blue)
  if (on) p.shape(C.skin, oval(x + 13, -78, 5.4, 5), 1.8)
  const top = (q: Print): void => {
    // His own is beyond reproach.
    q.shape(GREYING, curve([[-13.4, -6], [-15.6, -9], [-21, -13], [-20.6, -22], [-11, -28], [3, -27], [14, -20], [17.4, -8], [15.6, 6], [12.8, 3], [12.8, -5], [6, -10], [-2, -11.4], [-9, -9.4]], true), 1.8)
    q.lines([curve([[-17.4, -15], [-12, -22], [0, -23.4], [9, -18]]), curve([[-13, -13], [-6, -18], [3, -18.4], [11, -11]])], 1.5, C.grey)
  }
  const more = (q: Print): void => {
    if (on) shout(q, dx, dy + 2, 0.92)
    q.shape(GREYING, curve([[dx - 7, dy + 7], [dx, dy + 4.2], [dx + 7, dy + 7], [dx + 3, dy + 8.2], [dx, dy + 6.8], [dx - 3, dy + 8.2]], true, 4), 1.4)
  }
  if (on) {
    facing(p, hx, hy, { hair: GREYING, eyes: 'open', brows: 'up', mouth: 'calm', top, more }, { at: [dx, dy], turn: -0.08 })
    const to = along(x - 14, -121, Math.PI - 0.05)
    scissors(p, ...to([60, 0]), Math.PI - 0.26, 0.2)
    p.shape(C.skin, limb([[...to([38, 0]), 5.2], [...to([57, 0]), 4.6]], true), 1.9)
    p.shape(C.skin, oval(...to([58, 0]), 6, 5.4), 1.8)
    solid(p, COAT, limb([[...to([-3, 0]), 8.8], [...to([24, 0]), 8], [...to([46, 0]), 7]]), 3, 2.3)
  } else {
    facing(p, hx, hy, { hair: GREYING, eyes: 'half', brows: 'calm', mouth: 'calm', top, more }, { at: [dx, dy], turn: -0.16 })
  }
}
/** His hands, when they are at work: over the head of the customer. */
const snip = (p: Print): void => {
  const x = 89
  p.at(55, -108, () => {
    p.shape(C.brick, rect(-9, -2.4, 20, 3.6, 1), 1.4)
    for (let u = -7; u < 11; u += 3) p.line([[u, 1.2], [u, 5]], 1.4)
  }, 0.5)
  p.shape(C.skin, oval(66, -100, 5.4, 5), 1.8)
  crook(p, COAT, [x - 14, -118], [x - 8, -96], [x - 18, -98], 7)
  scissors(p, 63, -119, Math.PI + 0.06, 0.16)
  p.shape(C.skin, oval(66, -119, 5.8, 5.2), 1.8)
  crook(p, COAT, [x + 8, -120], [x + 6, -100], [x - 14, -115], 7.4)
}

const NIGHT = '#eee6d3'
const STRIPE = '#b0685c'
/** Every morning they take the air, he and his bulbul. */
const grandad = (p: Print, on: boolean): void => {
  const x = 154
  const striped = (cloth: Path, across: readonly Path[]): void => {
    solid(p, NIGHT, cloth, 3.4, 2.3)
    p.inside(cloth, () => across.forEach((l) => p.line(l, 2.4, STRIPE)))
    p.line(cloth, 2.3, C.black, true)
  }
  /** Stripes that go down, as they were sewn. */
  const down = (x0: number, x1: number): Path[] => Array.from({ length: Math.ceil((x1 - x0) / 6.4) }, (_, i): Path => [[x0 + i * 6.4, -130], [x0 + i * 6.4, -4]])
  for (const u of [8, -7]) {
    sandal(p, x + u, 0, -1, C.skin, C.brown)
    striped(limb([[x + u * 0.8, -66, 9.4], [x + u, -36, 8.4], [x + u, -8, 8]]), down(x + u - 6, x + u + 9))
  }
  /** And along his sleeves. */
  const reach = (a: Pt, b: Pt, r: number): void => {
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]]
    const d = Math.hypot(ux, uy)
    const side = (s: number): Path => [[a[0] - (uy / d) * s, a[1] + (ux / d) * s], [b[0] - (uy / d) * s, b[1] + (ux / d) * s]]
    striped(limb([[...a, r], [...b, r - 1.2]], true), [side(-4.4), side(0.4), side(5)])
  }
  const [hx, hy] = on ? [x - 5, -142] : [x, -142]
  reach([x + 11, -114], [x + 18.4, -92], 7.6)
  reach([x + 18.4, -92], [x + 14, -74], 7)
  p.shape(C.skin, oval(x + 13, -69, 5.2, 4.8), 1.8)
  striped(curve([[x - 17, -56], [x - 17, -90], [x - 15, -114], [x - 8, -125], [x + 8, -125], [x + 15, -114], [x + 17, -90], [x + 18, -56], [x, -53]], true), down(x - 14, x + 18))
  p.line([[x - 1, -122], [x - 1, -56]], 1.4)
  const top = (q: Print): void => {
    for (const s of on ? [1] : [-1, 1]) q.shape(C.white, curve([[s * 14.4, 5], [s * 17.6, 2], [s * 17.6, -7], [s * 13, -8]], true, 4), 1.5)
    // A beret. It has been to France. He has not.
    q.shape(C.brown, curve([[-15.6, -7], [-22, -13], [-17, -21], [-2, -25.4], [13, -22], [18.6, -14], [15.6, -7], [0, -10.6]], true), 2).line([[-2, -25], [-1, -29]], 2.6).line(curve([[-15, -7.6], [0, -11.4], [15, -7.6]]), 2.6)
  }
  const [dx, dy] = on ? [-6, 0.6] : [-5.6, -1]
  const more = (q: Print): void => {
    if (on) shout(q, dx, dy, 1)
    q.shape(C.white, curve([[dx - 4, dy + 15.4], [dx + 1, dy + 14.6], [dx + 5, dy + 15], [dx + 1, dy + 27]], true, 4), 1.5)
  }
  /** The bird points as well. It has a beak for that. */
  const caged = (cx: number, cy: number, swing: number, sx = 1): void => void p.at(cx, cy, () => p.at(0, 0, () => birdcage(p, -3.4, 45, 0.64), 0, sx, 1), swing)
  if (on) {
    facing(p, hx, hy, { hair: C.grey, eyes: 'open', brows: 'up', mouth: 'calm', top, more }, { at: [dx, dy], turn: -0.1 })
    const to = along(x - 12, -113, towards(x - 12, -113) + 0.13)
    caged(...to([49, 0]), 0.5, -1)
    reach(to([-3, 0]), to([41, 0]), 8.2)
    p.shape(C.skin, oval(...to([47, 0]), 5.8, 5.4), 1.9)
  } else {
    facing(p, hx, hy, { hair: C.grey, eyes: 'laugh', brows: 'up', mouth: 'oh', top, more }, { at: [dx, dy], turn: -0.04 })
    caged(121, -146, 0)
    reach([x - 11, -113], [x - 20, -124], 8)
    reach([x - 20, -124], [126, -138], 7.4)
    p.shape(C.skin, oval(122, -144, 5.6, 5.2), 1.9)
  }
}

/** Each of them with a print of his own, so that between the two pictures only that moves which has seen you. */
const crowd = (on: boolean) => (p: Print): void => {
  /** Whoever shouts leans that way, or it is not shouting. Their feet stay where they are. */
  const lean = (x: number, by: number, who: (q: Print, on: boolean) => void): void => {
    const q = steady(p)
    q.at(x, 0, () => q.at(-x, 0, () => who(q, on)), on ? -by : 0)
  }
  parlour(steady(p))
  lean(-55, 0.06, pupil)
  lean(89, 0.07, barber)
  customer(steady(p), on)
  if (!on) snip(steady(p))
  lean(154, 0.08, grandad)
  lean(-90, 0.06, idler)
  cur(steady(p), on)
}

export const street: Company = {
  cuts: {
    point0: { w: 224, h: 182, under: 0, wheels: TINY, draw: point(false) }, point1: { w: 224, h: 182, under: 0, wheels: TINY, draw: point(true) },
    crowd0: { w: 352, h: 174, under: 12, draw: crowd(false) }, crowd1: { w: 352, h: 174, under: 12, draw: crowd(true) },
  },
}
