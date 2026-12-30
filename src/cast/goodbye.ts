import { WEAR } from '../art/hooded.ts'
import { C, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Company, Figure } from './cast.ts'
import { animals } from './animals.ts'
import { COAT, JUMPER, LEAFY, NUTBROWN, SLACKS, SOCK, arm, dadHead, dadLeg, dadSide, dadTrunk, fist, foot, granBody, granHead, mumHead, mumLeg, mumStand,
  mumTrunk, rubbish, tiArm, tiHead, tiLeg, tiTrunk } from './family.ts'
import { PEACH, flower } from './friends.ts'
import { limb, palm, ride, solid } from './ninja.ts'
import { board } from './police.ts'

/**
 * The fifth morning of the year. Everybody has a job: one ties, one checks the tyre, one takes out the rubbish. That way nobody has to say anything.
 */

// The bike, for the way back ------------------------------------------------------------------------

/** A part of the bike as it is drawn on the way north, turned round. The light does not turn round with it, and neither do the letters. */
const south = (path: Path): Pt[] => path.map(([x, y]): Pt => [-x, y])
/** So much lower is the rack at its middle than on the way here. */
const RACK = curve([[8, -54.4], [40, -53.2], [74, -51.4], [108, -48.8], [142, -45.4]], false, 5)

/** The side with the chain in its case, the stand and the lever for the gears. Of the exhaust there is only the end to be seen, behind the wheel. */
const honda = (p: Print): void => {
  solid(p, C.grey, curve([[80, 4], [97, 2.6], [100, 7.4], [98, 12.6], [80, 13.4]], true, 4), 2, 1.9)
  p.fill(C.black, oval(98.2, 7.6, 1.5, 3.2), 0)
  p.line([[120, -40], [62, -2]], 3.2).line([[100, -43], [62, -2]], 2.2).line([[32, -50], [36, -10]], 3.2)
  p.shape(C.red, rect(82, -31, 9, 9, 2), 1.6)
  p.shape(C.brown, [...RACK, ...RACK.map(([x, y]): Pt => [x, y + 6.8]).reverse()], 2.2).shape(C.brown, rect(138, -57, 4.8, 13, 1), 1.8)
  p.line(RACK.slice(2, -2).map(([x, y]): Pt => [x, y + 3.6]), 1, C.dark)
  // The spring has nothing left to give. The fender knows that already.
  p.line([[47, -40], [60, -4]], 8.4).line([[47, -40], [60, -4]], 4.8, C.grey)
    .lines([0.3, 0.42, 0.54, 0.66, 0.78].map((t): Pt[] => [[43.4 + 13 * t, -39 + 36 * t], [51 + 13 * t, -42 + 36 * t]]), 1.7)
  solid(p, C.red, curve([[97, -14], [90, -30], [68, -39.4], [42, -36], [26, -18], [32, -16], [45, -28], [64, -31.4], [82, -25], [91, -11]], true), 2.4, 2.1)
  // Chain case, engine, the round cover over the magneto.
  solid(p, C.red, curve([[2, -7], [30, -9.4], [58, -9.6], [70, -5], [71, 3], [62, 8.6], [32, 8], [2, 9]], true, 5), 2.6, 2)
  p.shape(C.grey, oval(62, 0, 4.2), 1.6).dot(20, 0, 1.4).dot(44, -1, 1.4)
  solid(p, C.grey, curve([[21, -8], [4, -16], [-18, -12], [-24, 4], [-12, 17], [12, 16], [22, 6]], true), 3, 2.2)
  p.shape(C.paper, oval(1, 2, 10.4), 1.8).shape(C.grey, oval(1, 2, 4.2), 1.5)
  for (const y of [-7, -2, 3]) p.line([[-23, y - 1], [-13, y - 3]], 1.3)
  // The stand is folded away, and the lever sees to it that you do not stay in first.
  p.line([[4, 14], [30, 18.6], [40, 14]], 4.4).line([[4, 14], [30, 18.6], [39.4, 14.2]], 1.8, C.grey)
  p.line(curve([[-41, 8], [-30, 9], [-18, 12], [-4, 9]]), 3.6).shape(C.dark, rect(-46, 5.4, 9, 5, 2), 1.4)
  // Frame, fork, front fender, leg shield, seat.
  solid(p, C.red, south(curve([[-24, -48], [-10, -50], [14, -30], [30, -26], [46, -58], [54, -58], [40, -14], [20, -12], [-4, -18], [-24, -32]], true)), 3, 2.3)
  p.line([[-55, -74], [-63, 0]], 6, C.grey).line([[-52, -74], [-59.6, 0]], 1.7).line([[-58, -74], [-66, 0]], 1.7)
  solid(p, C.red, south(curve([[35, -20], [46, -36], [64, -39], [84, -30], [94, -12], [88, -10], [78, -24], [62, -32], [48, -28], [40, -16]], true)), 2.4, 2.1)
  solid(p, C.white, south(curve([[50, -72], [60, -64], [55, -38], [42, -8], [28, 4], [23, -2], [35, -18], [45, -46]], true)), 3, 2.3)
  solid(p, C.dark, south(curve([[-26, -52], [-22, -57], [8, -56], [34, -52], [36, -47], [12, -45], [-20, -45]], true)), 2, 2)
  // For the road: hot tea, a loaf, and two mandarins that were already in your pocket, but then you took them out again.
  p.shape(C.sky, rect(-93, -89, 12, 32, 2.4), 1.9).shape(C.red, rect(-92, -96, 10, 8, 2), 1.8).fill(C.white, [[-91, -86], [-88.6, -86], [-88.6, -60], [-91, -60]], 0)
  for (const [x, y] of [[-85, -80], [-86, -72]] as const) p.blossom(x, y, 2.9, C.white, x)
  p.at(-74, -70, () => {
    solid(p, '#d99a4e', curve([[-6, 10], [-8, -8], [-3, -17], [4, -16], [7, -6], [6, 10]], true), 2.4, 1.8)
    p.lines([[[-4, -9], [2, -12]], [[-5, -2], [3, -5]]], 1.3)
  }, 0.2)
  p.shape(C.paper, [[-99, -67], [-65, -67], [-68, -43], [-96, -43]], 2.2)
  for (let i = 1; i < 6; i++) p.line([[-65 - i * 5.7, -67], [-68 - i * 4.7, -43]], 1.1)
  for (const y of [-61, -55, -49]) p.line([[-66 - (y + 67) * 0.1, y], [-98 + (y + 67) * 0.1, y]], 1.1)
  // Lamp, handlebar, mirror.
  p.shape('#ffe08a', oval(-64, -74, 7, 8), 2).line(curve([[-46, -82], [-54, -80], [-60, -84]]), 4).line([[-54, -82], [-60, -108]], 1.7)
    .shape(C.sky, oval(-61, -112, 5.4, 4.6), 1.6)
}

/** Vàng, who rides in front. As long as you look at the road he looks at the house, and the other way round. */
const vang = (p: Print, home: boolean): void => {
  solid(p, C.ochre, curve([[-34, -64], [-33, -84], [-41, -91], [-52, -85], [-53, -64]], true), 2, 2)
  const turned = (path: Path): Pt[] => (home ? path.map(([x, y]): Pt => [x - 96, y]) : south(path))
  p.shape(C.ochre, turned(curve([[35, -101], [44, -106], [53, -102], [64, -97], [63, -91], [52, -89], [42, -88], [35, -93]], true)), 2.1)
  p.shape(C.white, turned(curve([[52, -97], [64, -96], [63, -91], [53, -90]], true, 4)), 1.1)
  for (const [x, y, r] of [[63.4, -96, 2], [49, -99, 1.5]] as const) { const [[u, v]] = turned([[x, y]]) as [Pt]; p.dot(u, v, r) }
  if (home) p.line(turned(curve([[45, -101.4], [48, -102.6], [51.4, -101.4]])), 1.1).line(turned(curve([[54, -91.4], [58, -92.4], [62, -92]])), 1.1)
  else p.shape(C.red, turned(curve([[56, -90], [59, -85], [62, -90]], false, 4)), 1.1)
  p.shape(C.brown, turned(curve([[42, -102], [33, -104.6], [29, -98], [33, -91], [40, -96]], true, 5)), 1.7)
  p.line(curve([[-37, -87], [-44, -84], [-52, -86]]), 3, C.red)
}

/** Out of the same ball of wool as Dad's jumper. She finished it at half past four this morning. */
const scarf = (p: Print): void => {
  const end = curve([[-8, -117], [3, -116], [12, -108], [17, -95], [19, -84], [10, -82], [7, -94], [1, -104], [-8, -108]], true)
  solid(p, JUMPER, end, 2.6, 2.1)
  p.lines([[[8.4, -88], [18, -90]], [[7, -94], [16.6, -96.6]]], 1.5, C.red)
    .lines([[[10.6, -82], [10, -76]], [[14, -82.6], [14, -76.4]], [[17.6, -83.4], [18.4, -77.6]]], 1.7, JUMPER)
}
const collar = (p: Print): void => {
  solid(p, JUMPER, curve([[-28, -117], [-20, -115], [-8, -119], [-1, -122], [1, -113], [-8, -107], [-22, -106], [-30, -110]], true), 2.6, 2.1)
  p.lines([curve([[-24, -115], [-23, -111], [-24, -107]]), curve([[-16, -116], [-15, -111], [-16, -106]]), curve([[-8, -118.6], [-6.6, -113], [-8, -107.6]])], 1.1)
}

const helmet = (p: Print): void => {
  solid(p, C.yellow, south(curve([[1, -134], [0, -146], [9, -157], [22, -158], [33, -150], [36, -140], [22, -141], [8, -136]], true)), 3, 2.5)
  p.line(south(curve([[8, -156], [13, -148], [12, -138]])), 2.8, C.red).line([[-35, -140], [-44, -138]], 3).line(south(curve([[10, -136], [13, -124], [21, -117]])), 1.5)
}
/** Looking ahead, because that is where one looks. */
const onward = (p: Print): void => {
  p.shape(C.skin, south(curve([[6, -141], [30, -143], [34, -135], [36, -131], [32, -128], [29, -120], [18, -117], [8, -124]], true)), 2.1)
  p.fill(C.pink, oval(-22.5, -128, 3.2, 2.6), 0).dot(-28, -134.6, 1.7).line(curve([[-24, -138.4], [-27, -140.6], [-31.4, -140]]), 1.4)
    .line(curve([[-24, -124.6], [-28, -125], [-31, -126.6]]), 1.6)
  helmet(p)
}
/** Over your shoulder. The nose you have from him, the rest from her. */
const behind = (p: Print): void => {
  p.at(-13, -132, () => {
    p.shape(C.skin, curve([[-14, -8], [-14.6, 2], [-10, 11], [-2, 15.4], [6, 13.4], [11.6, 6], [12.6, -8], [0, -13]], true), 2.2)
    p.fill(C.pink, oval(-6, 5.6, 3.4, 2.7), 0).fill(C.pink, oval(9, 5, 2.2, 2.4), 0)
    p.dot(-2.4, -1, 1.9).dot(7.6, -1.4, 1.8).line(curve([[2.6, 0], [6.4, 3.4], [2.4, 4.6]]), 1.5)
    // One corner of the mouth is brave. Under the eyes something shines.
    p.line(curve([[-2, 8.6], [2, 9.6], [6.4, 7.6]]), 1.6).lines([curve([[-5.4, -5.4], [-2, -7.4], [0.6, -7.2]]), curve([[5.6, -7.6], [8.4, -7.4], [11, -5]])], 1.5)
      .line(curve([[-4.4, 2.2], [-2.2, 2.8], [0, 2]]), 1.1)
    const shell = curve([[-17, -3], [-18.6, -14], [-11, -25], [1, -28], [12, -22], [16.6, -12], [15, -5], [6, -9.4], [-6, -8.6]], true)
    solid(p, C.yellow, shell, 3, 2.5)
    p.line(curve([[0, -28], [3.6, -19], [3.4, -9.6]]), 2.8, C.red).line(curve([[6, -9.6], [15, -9.6], [23, -5.4]]), 3.2).line(curve([[-15.4, -4], [-11, 9], [-1, 16.4]]), 1.5)
  }, 0.05)
}

/** You, facing the gate. `feet` is where yours are: on the lever, or on the ground as long as there is still something to be tied. */
const leaving = (head: (p: Print) => void, home: boolean, feet: 'up' | 'down') => (p: Print): void => {
  p.at(0, -29, () => p.at(0, 0, () => {
    honda(p)
    scarf(p)
    solid(p, C.red, south(curve([[-7, -57], [-9, -80], [-1, -108], [14, -118], [27, -112], [31, -96], [28, -74], [25, -55], [8, -53]], true)), 3, 2.5)
    if (feet === 'up') {
      solid(p, C.blue, south(curve([[-6, -60], [16, -62], [40, -56], [47, -46], [38, -24], [30, -7], [18, -9], [26, -28], [28, -42], [4, -44], [-8, -48]], true)), 3, 2.3)
      p.line(south(curve([[27, -43], [34, -46], [38, -51]])), 1.4)
      solid(p, C.dark, curve([[-17, -9], [-30, -7.4], [-41, -3], [-43, 1.6], [-18, 1.4]], true, 4), 2, 1.8)
    } else {
      solid(p, C.blue, curve([[6, -60], [-14, -62], [-30, -57], [-36, -47], [-33, -26], [-27, 14], [-14, 14], [-15, -14], [-17, -36], [-8, -42], [8, -47]], true), 3, 2.3)
      p.line(curve([[-22, -44], [-28, -47], [-31, -52]]), 1.4)
      solid(p, C.dark, curve([[-13, 13], [-28, 13.4], [-40, 20], [-43, 28], [-13, 28]], true, 4), 2, 1.9)
      p.line([[-42, 27.4], [-13.4, 27.4]], 1.5, C.white)
    }
    p.line([[6, -58], [-27, -55]], 1.6).line(south(curve([[10, -114], [15, -92], [13, -62]])), 1.3)
    vang(p, home)
    solid(p, C.red, south(curve([[9, -111], [21, -110], [30, -92], [55, -86], [56, -78], [26, -80], [14, -92]], true)), 2.6, 2.3)
    p.shape(C.skin, oval(-58, -81, 4.6, 4), 1.6).shape(C.skin, rect(-21, -124, 11, 12, 3), 1.6)
    head(p)
    collar(p)
  }, 0.014))
}

// The load ------------------------------------------------------------------------------------------

const [GLASS, ONION, STRAW, MAGENTA] = ['#dbe5d2', '#f1c9cb', '#dcb95e', '#e0486a']

/** Fifty kilos. The rice in the city is not the same, she says, and she is right. */
const sack = (p: Print, x: number, y: number, w: number, h: number, turn: number): void => {
  p.at(x, y, () => {
    const [a, b] = [w / 2, h / 2]
    for (const s of [-1, 1]) solid(p, C.white, curve([[s * a * 0.93, -b * 0.6], [s * (a + 7), -b * 1.12], [s * (a + 11), -b * 0.62], [s * a * 0.98, -b * 0.1]], true, 4), 2, 1.9)
    const on = curve([[-a * 0.93, -b * 0.78], [-a * 0.5, -b], [a * 0.05, -b * 0.96], [a * 0.55, -b], [a * 0.95, -b * 0.74], [a, 0], [a * 0.94, b * 0.8],
      [a * 0.4, b * 1.02], [-a * 0.3, b], [-a * 0.94, b * 0.82], [-a, b * 0.06]], true)
    solid(p, C.white, on, 4, 2.6)
    p.inside(on, () => {
      for (const [u, t] of [[-0.66, 6.4], [-0.55, 2], [0.62, 6.4], [0.73, 2]] as const)
        p.fill(C.red, curve([[a * u, -b - 2], [a * u - 2, 0], [a * u, b + 2], [a * u + t, b + 2], [a * u + t - 2, 0], [a * u + t, -b - 2]], true, 4), 0.4)
    })
    p.line(on, 2.6, C.black, true).text('GẠO', 2, 1.4, h * 0.54, C.leaf)
    p.lines([curve([[-a * 0.94, b * 0.3], [-a * 0.82, b * 0.42], [-a * 0.8, b * 0.76]]), curve([[a * 0.86, -b * 0.6], [a * 0.9, -b * 0.26], [a * 0.86, b * 0.06]])], 1.3)
  }, turn)
}

/** One looks where you are going, the other where you have been. */
const hens = (p: Print): void => {
  const cage = curve([[-47, 0], [-47, -20], [-41, -36], [-28, -44], [0, -46], [28, -44], [41, -36], [47, -20], [47, 0]])
  p.fill('#7a5a38', cage, 0)
  p.inside(cage, () => {
    p.shape(C.white, curve([[-44, 2], [-45, -14], [-34, -25], [-18, -24], [-6, -30], [-2, -22], [-5, -8], [-9, 2]], true), 1.9)
      .lines([curve([[-33, -11], [-24, -6], [-13, -11]]), curve([[-30, -17], [-22, -12], [-13, -17]])], 1.3)
    p.shape('#d58a3c', curve([[44, 2], [45, -14], [34, -26], [18, -24], [5, -28], [2, -21], [5, -8], [9, 2]], true), 1.9)
      .lines([curve([[33, -11], [24, -6], [13, -11]]), curve([[30, -17], [22, -12], [13, -17]])], 1.3)
  })
  const bars: Path[] = [-0.84, -0.64, -0.42, -0.2, 0, 0.2, 0.42, 0.64, 0.84].map((k) => curve([[k * 47, 0], [k * 47, -20], [k * 38, -42]]))
  const rings: Path[] = [curve([[-47, -13], [0, -10.4], [47, -13]]), curve([[-46, -25], [0, -22.6], [46, -25]]), curve([[-40, -36.6], [0, -35], [40, -36.6]])]
  p.lines([...bars, ...rings], 2.7).lines([...bars, ...rings], 1.35, C.ochre).line(cage, 4.4).line(cage, 2.2, C.ochre)
  solid(p, C.ochre, rect(-49, -4.4, 98, 7, 2.4), 2, 1.9)
}
/** Their heads come last, for they want to see everything. */
const heads = (p: Print): void => {
  for (const [s, body, dark] of [[-1, C.white, C.grey], [1, '#d58a3c', '#a8622a']] as const) p.at(s * 44, -20, () => {
    p.shape(body, curve([[s * -6, 8], [s * -2, -4], [s * 7, -7], [s * 14, -15], [s * 21, -18], [s * 27, -13], [s * 26, -6], [s * 20, 0], [s * 10, 8], [s * 2, 11]], true), 2.1)
    p.lines([curve([[s * 3, -2], [s * 6, 2], [s * 4, 6]]), curve([[s * 10, -5], [s * 13, -1], [s * 11, 3]])], 1.3, dark)
    p.shape(C.red, curve([[s * 14, -15], [s * 12, -22], [s * 16.4, -20], [s * 18, -26], [s * 21.6, -20.6], [s * 26, -23.6], [s * 25.4, -15.6]], true, 4), 1.5)
    p.shape(C.yellow, [[s * 25.6, -14.4], [s * 34, -10.6], [s * 25.8, -7.6]], 1.5).shape(C.red, oval(s * 25, -3.6, 2.5, 4.2), 1.3).dot(s * 21.4, -12, 2)
  })
}

/** Pickled onions. They must not be tilted. */
const jar = (p: Print): void => {
  const glass = curve([[-15, -44], [-16, -39], [-22, -33], [-23, -7], [-18, 0], [18, 0], [23, -7], [22, -33], [16, -39], [15, -44]], false, 4)
  solid(p, GLASS, glass, 3, 2.3)
  p.inside(glass, () => {
    p.fill('#f0dfc2', rect(-26, -35, 52, 37, 0), 0)
    for (let i = 0; i < 19; i++) {
      const row = Math.floor(i / 4.75)
      p.at(-17 + (i % 4.75) * 8.6 + (row % 2) * 2.6, -4.6 - row * 8, () => p.shape(i % 3 === 1 ? ONION : '#fbf1e6',
        curve([[-4.2, 0.6], [-2.6, -3.4], [0.4, -4], [3.4, -2.2], [7, -1.4], [3.6, 1.2], [1, 4], [-2.8, 3.6]], true, 4), 1.1), (i * 2.4) % 6.3)
    }
    for (const [x, y, t] of [[4, -21, 0.4], [-11, -11, 2.2]] as const) p.at(x, y, () => p.shape(C.red, curve([[-7, 0], [-1, -2.6], [6, -0.6], [-1, 1.4]], true, 4), 1.1), t)
    p.fill('#ffffffa0', curve([[-19, -32], [-15, -34], [-16, -8], [-19.6, -9]], true, 4), 0)
  }).line(glass, 2.3, C.black, true)
  const cloth = curve([[-15, -45], [-12, -52], [0, -55], [12, -52], [15, -45], [22, -35], [13, -38], [6, -34], [-3, -38], [-11, -34], [-21, -36.4]], true, 4)
  p.fill(C.white, cloth, 0).inside(cloth, () => {
    for (let i = -3; i < 4; i++) p.line(curve([[i * 4.4, -57], [i * 5.4, -46], [i * 7.4, -34]]), 2.1, C.red)
    for (const y of [-51, -41]) p.line(curve([[-24, y + 2], [0, y - 1], [24, y + 2]]), 2.1, C.red)
  })
    .line(cloth, 2.1, C.black, true).line(curve([[-15, -45], [0, -42.6], [15, -45]]), 3.6).line(curve([[-14.6, -45], [0, -42.6], [14.6, -45]]), 1.8, C.yellow)
}

/** Leaves for next year's cakes. That is, for the ones you will bake yourself, she says. */
const leaves = (p: Print): void => {
  for (const [y, t, c, n] of [[-6, -0.07, '#3b6b40', 66], [7, 0.06, '#3b6b40', 62], [0, 0, '#4f8449', 70], [-3, 0.045, '#5f9654', 60],
    [4, -0.03, '#4f8449', 64]] as const) p.at(0, y, () => {
    p.shape(c, curve([[-n, 1], [-n * 0.55, -8], [n * 0.1, -9], [n * 0.62, -2], [n * 0.62, 2], [n * 0.1, 8], [-n * 0.55, 8]], true, 5), 1.8)
      .line([[-n * 0.86, 0.6], [n * 0.6, 0]], 1.4, '#a9c47c')
      .line([[n * 0.6, 0], [n + 8, y * 0.2]], 3.8).line([[n * 0.6, 0], [n + 7, y * 0.2]], 1.9, '#8fb05c')
  }, t)
  for (const x of [-28, 22]) p.line(curve([[x, -14], [x + 3, 0], [x, 14]]), 5).line(curve([[x, -13.4], [x + 3, 0], [x, 13.4]]), 2.8, STRAW)
}

const pumpkin = (p: Print): void => {
  const on = curve([[-27, -16], [-20, -31], [-6, -35], [8, -35], [21, -30], [27, -16], [22, -3], [8, 1], [-8, 1], [-22, -3]], true)
  solid(p, '#d9843a', on, 5, 2.4)
  p.inside(on, () => p.fill('#8a9a4a', curve([[-14, -38], [14, -38], [10, -29], [4, -31], [0, -26], [-5, -31], [-11, -28]], true, 4), 0))
  p.lines([curve([[-6, -34], [-15, -20], [-9, 0]]), curve([[6, -35], [15, -20], [9, 0]]), curve([[0, -35], [0, -16], [0, 1]]),
    curve([[-15, -32], [-24, -17], [-18, -3]])], 1.6).line(on, 2.4, C.black, true)
  solid(p, C.leaf, curve([[-4, -33], [-3, -41], [-8, -46], [-2, -48], [4, -42], [5, -33]], true, 4), 1.6, 1.8)
}
const cabbage = (p: Print): void => {
  p.shape('#7fa05a', curve([[-20, -10], [-23, -24], [-12, -33], [2, -36], [18, -31], [23, -18], [19, -4], [6, 1], [-12, 0]], true), 2.2)
  solid(p, '#bdd28c', curve([[-15, -10], [-16, -22], [-6, -31], [6, -31], [15, -23], [16, -11], [8, -2], [-7, -1]], true), 3, 1.9)
  p.lines([curve([[0, -1], [-1, -14], [3, -28]]), curve([[-1, -12], [-8, -18], [-10, -25]]), curve([[0, -9], [8, -14], [12, -21]]),
    curve([[-18, -8], [-15, -4], [-10, -1]])], 1.4, '#6f8f4e')
}
/** Something frozen, in ten bags, each of them tied over the last. Nobody will ever know what it was. */
const frozen = (p: Print): void => {
  p.line([[0, -66], [0, -36]], 3).line([[0, -65], [0, -36]], 1.4, C.red)
  for (const s of [-1, 1]) solid(p, '#eef3ec', curve([[s, -32], [s * 5, -42], [s * 14, -50], [s * 19, -47], [s * 15, -40], [s * 8, -33], [s * 3, -29]], true, 4), 1.6, 1.8)
  const on = curve([[-19, -4], [-22, -16], [-13, -27], [-4, -33], [4, -33], [13, -27], [22, -15], [18, -3], [0, 1]], true)
  solid(p, '#dbe7e6', on, 4, 2.3)
  p.inside(on, () => {
    p.fill('#d9a09a', curve([[-10, -5], [-12, -14], [-3, -20], [8, -18], [12, -9], [7, -3]], true), 0)
    for (const k of [0.62, 0.78, 0.9]) p.fill('#f6faf566', on.map(([x, y]): Pt => [x * k, -14 + (y + 14) * k]), 0)
      .line(on.map(([x, y]): Pt => [x * k, -14 + (y + 14) * k]), 0.9, '#9db6b8', true)
    p.fill('#ffffffc0', curve([[-18, -16], [-10, -26], [-6, -26], [-14, -11]], true, 4), 0)
  }).lines([curve([[-6, -30], [-9, -24]]), curve([[0, -31], [0, -25]]), curve([[6, -30], [9, -24]])], 1.3, '#7f9a9e').line(on, 2.3, C.black, true)
  p.shape('#eef3ec', oval(0, -33, 4.6, 3.6), 1.7)
}

/** The one from the line. She has washed it and folded it, and it smells of the yard. */
const blanket = (p: Print): void => {
  const on = curve([[-45, -4], [-46, -13], [-42, -24], [-30, -27], [4, -28], [36, -26.6], [46, -24], [44, -12], [46, -3], [38, 0], [0, 1], [-38, 0]], true)
  solid(p, MAGENTA, on, 4, 2.4)
  p.inside(on, () => {
    p.fill('#ffd873', rect(-50, -7.6, 100, 2.2, 0), 0).fill('#ffd873', rect(-50, -21.4, 100, 2.2, 0), 0)
    for (const x of [-30, -15, 0, 15, 30]) p.fill('#2f8a72', oval(x, -14, 6.4, 5.4), 0).fill('#ffd873', oval(x, -14, 4.2, 4), 0).fill('#2a5a9a', oval(x, -13.6, 2.3, 2.4), 0)
  }).lines([curve([[-45, -9], [-20, -10.4], [10, -9.4], [44, -10]]), curve([[-45, -18], [-10, -19.4], [20, -18.4], [45, -19]])], 1.5).line(on, 2.4, C.black, true)
    .line(curve([[-44, -21], [-38, -18.6], [-44, -16]]), 1.5)
}

/** Forty, each one laid today or yesterday, in straw and last week's news. */
const eggs = (p: Print): void => {
  for (const [x, y, t, w] of [[-34, -19, -0.5, 15], [32, -20, 0.44, 16], [16, -28, 0.16, 13]] as const) p.at(x, y, () => {
    p.shape('#ece7d8', [[-w, 6], [-w * 0.8, -12], [w * 0.7, -15], [w, 5]], 1.7)
      .lines([-9, -5.4, -1.8, 2].map((v): Pt[] => [[-w * 0.6, v], [w * 0.56, v - 1.4]]), 1, '#8c867a')
  }, t)
  const hay: Pt[][] = Array.from({ length: 22 }, (_, i): Pt[] => { const x = -40 + i * 3.9; return [[x, -15], [x - 5 + (i % 4) * 3.4, -22 - (i % 3) * 3]] })
  p.lines(hay, 2.8).lines(hay, 1.5, STRAW)
  for (const [n, y, gap] of [[4, -27, 11], [6, -21.6, 11], [7, -16.4, 11]] as const)
    for (let i = 0; i < n; i++) p.shape((i + n) % 3 ? '#f3dcb8' : '#e2b78a', oval((i - (n - 1) / 2) * gap, y, 6, 7.2), 1.6)
    .line(curve([[(i - (n - 1) / 2) * gap - 3, y - 2], [(i - (n - 1) / 2) * gap - 1.4, y - 4.6]]), 1.3, C.white)
  const basket = curve([[-43, -15], [-38, -3], [-30, 0], [30, 0], [38, -3], [43, -15], [20, -12.6], [-20, -12.6]], true, 4)
  solid(p, '#c99a52', basket, 4, 2.3)
  p.inside(basket, () => p.lines(Array.from({ length: 17 }, (_, i): Pt[] => [[-44 + i * 5.4, -16], [-39 + i * 4.8, 2]]), 1.3, '#8a5f2a')
    .lines([curve([[-44, -7], [0, -4.6], [44, -7]])], 1.4, '#8a5f2a')).line(basket, 2.3, C.black, true)
  const rim = curve([[-44, -15.6], [-20, -12.8], [20, -12.8], [44, -15.6]])
  p.line(rim, 4.8).line(rim, 2.4, STRAW)
}

/** At the very top, so that it gets some light: a peach tree in a pot. It is to bloom once more when you are there. */
const peach = (p: Print): void => {
  const wood: Path[] = [[[0, -18], [-3, -30], [2, -44], [-2, -62], [4, -84]], [[1, -42], [14, -54], [20, -70], [30, -80]],
    [[-2, -34], [-15, -46], [-20, -62], [-30, -70]], [[-1, -60], [-12, -72], [-13, -86]],
    [[18, -64], [32, -62], [40, -66]], [[-18, -54], [-32, -54], [-39, -60]], [[3, -72], [14, -84], [15, -92]]]
  wood.forEach((t, i) => p.line(curve(t), i ? 3.2 : 5.4).line(curve(t), i ? 1.3 : 2.8, PEACH.wood))
  for (const [x, y] of [[-7, -78], [24, -74], [-26, -64], [36, -60], [9, -90], [-35, -52]] as const) p.shape(C.green,
    curve([[x, y], [x + 3, y - 5], [x + 8, y - 6], [x + 5, y - 0.6]], true, 4), 1.1)
  const all = [[4, -87, 7], [30, -82, 6.6], [-30, -72, 6.8], [-13, -89, 6.2], [41, -67, 6], [-40, -61, 6], [16, -95, 5.6], [22, -68, 7], [-20, -60, 6.8],
    [11, -53, 6.2], [-13, -45, 6], [-2, -64, 7], [12, -80, 6.2], [-11, -73, 5.8],
    [31, -61, 5.4], [-30, -53, 5.4], [3, -46, 5.2]] as const
  all.forEach(([x, y, r], i) => flower(p, x, y, r, [PEACH.light, '#f7c3ca', PEACH.mid][i % 3], i))
  for (const [x, y] of [[-20, -81], [36, -76], [21, -87], [-41, -69], [27, -91], [-4, -97]] as const) p.shape(PEACH.deep, oval(x, y, 2.7, 3.2), 1.2)
  const pot = curve([[-13, -20], [-11, -4], [-8, 0], [8, 0], [11, -4], [13, -20]], false, 3)
  solid(p, C.white, pot, 3, 2.1)
  p.shape(C.white, rect(-15.4, -24, 30.8, 5.6, 2), 1.9).line(curve([[-9.4, -12], [-5, -15], [-1, -10], [4, -14.6], [9.6, -11]]), 1.8, C.blue)
    .line([[-9, -4.6], [9, -4.6]], 1.4, C.blue)
}

/** A whole bunch, as it was cut, with the bud. They are green, so that they last. They will all be ripe on the same Wednesday. */
const bananas = (p: Print): void => {
  p.line(curve([[0, 0], [2, 30], [-1, 70], [1, 112]]), 7).line(curve([[0, 0], [2, 30], [-1, 70], [1, 112]]), 4, '#8a9a58')
  solid(p, '#8a3a5a', curve([[1, 106], [-6, 114], [-5, 124], [1, 133], [7, 124], [8, 114]], true, 4), 2.4, 1.9)
  for (const [row, y] of [16, 36, 56, 76, 94].entries()) {
    const k = [0.92, 1.06, 1.04, 0.94, 0.78][row]!
    p.at(0, y, () => {
      // Those behind, then those in front, and all of them bend toward the light.
      for (const [far, xs] of [[true, [-17, -8, 8, 17]], [false, [-22, -12.6, -3, 6.6, 15.6, 23]]] as const) for (const [i, x] of xs.entries()) {
        const out = x / 24
        const [u, v] = [x * 0.62, far ? 1 : 5]
        p.shape(far ? '#6f8c38' : (i + row) % 3 ? '#93b04c' : '#a9c25c',
          curve([[u - 2, v - 8], [u + 2.6, v - 8], [x + 5 + out * 3, v + 1], [x + 5.4 + out * 7, v + 10], [x + 3 + out * 10, v + 16], [x + out * 10, v + 15],
          [x - 2.6 + out * 5, v + 8], [x - 4 + out, v]], true, 4), 1.6)
        if (!far) p.dot(x + 1.6 + out * 10, v + 15.6, 1.3)
      }
      p.shape('#8a9a58', oval(0, -3, 11, 4.4), 1.5)
    }, 0, k)
  }
}

/** Dad's. It has never been outside the gate. */
const umbrella = (p: Print): void => {
  solid(p, '#33323a', curve([[-1.6, 0], [-5.4, -14], [-7, -46], [-5, -78], [-1.6, -84], [2, -84], [5.4, -78], [7, -46], [5.4, -14], [1.6, 0]], true), 2.4, 2.1)
  p.lines([curve([[0, -4], [-2.4, -40], [-1, -82]]), curve([[1, -4], [3.4, -40], [2, -82]])], 1.2, '#8a8a92').line([[-7, -52], [7, -50]], 2.6).line([[0, 0], [0, 7]], 2.6)
  const hook = curve([[0, -84], [0, -104], [3, -113], [10, -115], [15, -109], [14, -103]])
  p.line(hook, 6.4).line(hook, 3.4, '#a5642f')
}
const pomelos = (p: Print): void => {
  p.line([[0, -4], [0, 26]], 3).line([[0, -3], [0, 26]], 1.4, C.red)
  p.at(0, 62, () => {
    for (const [x, y, r] of [[1, -20, 12.6], [-13.4, -2, 13.6], [13.6, -1, 14]] as const) {
      solid(p, '#d6cf66', oval(x, y, r, r * 1.04), 3.4, 2.2)
      p.lines([[[x - 5, y - 6], [x - 4, y - 7]], [[x - 7, y], [x - 6, y - 1]]], 1.6, C.white)
    }
    const net: Path[] = [-3, -2, -1, 0, 1, 2, 3].flatMap((k): Path[] => [curve([[k, -36], [k * 6 + 4, -20], [k * 9 - 3, 0], [k * 4, 14]]),
      curve([[k, -36], [k * 6 - 4, -20], [k * 9 + 3, 0], [k * 4, 14]])])
    p.lines(net, 1.4, C.red).line([[-4, -36], [4, -36]], 3.4, C.red).line(curve([[-5, 14], [0, 19], [5, 14]]), 2.6, C.red)
  }, 0.03)
}
/** A brace of them: the string that holds the one holds the other. */
const cakes = (p: Print): void => {
  p.line(curve([[-3, -30], [0, -44], [4, -28]]), 3.6).line(curve([[-3, -30], [0, -44], [4, -28]]), 1.7, C.yellow)
  for (const [x, y, t] of [[3, 0, 0.1], [-2, -25, -0.07]] as const) p.at(x, y, () => {
    solid(p, C.green, rect(-13.4, -6, 26.8, 26, 3), 3, 2.3)
    p.lines([[[-11, -1], [-4, -2]], [[5, 16], [11, 16.6]], [[-11, 14], [-8, 15]]], 1.1, C.leaf)
    for (const u of [-5.4, 5]) p.line([[u, -6], [u, 20]], 3.3).line([[u, -5.4], [u, 19.6]], 1.6, C.yellow)
    for (const v of [2, 12]) p.line([[-13, v], [13, v]], 3.3).line([[-12.6, v], [12.6, v]], 1.6, C.yellow)
  }, t)
}

/** Her shoulder pole. For forty years it has carried everything there was, and now it is allowed to go to the city. */
const POLE = curve([[-104, -219], [-97, -217.4], [-60, -224], [0, -229], [64, -225], [110, -216], [118, -217]])
const pole = (p: Print): void => void p.line(POLE, 7.4).line(POLE, 4.2, '#d9b45c')
  .lines([[[-34, -229.6], [-33, -224.6]], [[30, -230.4], [31, -225.4]], [[78, -226], [79, -221]]], 1.3, '#8a6a30')

const cords = (p: Print, all: readonly Path[], width = 1): void => { p.lines(all, 3.9 * width).lines(all, 1.9 * width, C.red) }

/** What she thinks of the food in the city. Origin in the middle of its foot. */
const tower = (words: readonly [string, string], sizes: readonly [number, number]) => (p: Print): void => {
  // The board that the officers hung on you on the way here. He has kept it, just in case.
  const [hook, left, right]: Pt[] = [[67, 6], [38, 23], [105, 26]]
  p.lines([[left!, hook!, right!]], 3.4).lines([[left!, hook!, right!]], 1.5, C.red)
  p.at(71, 36, () => board(words, sizes)(p), 0.045, 1.06)
  p.at(0, 0, () => {
    p.at(4, -246, () => peach(p), -0.05)
    sack(p, 1, -20, 122, 44, 0.01)
    sack(p, -4, -62, 108, 41, -0.03)
    p.at(2, -83, () => hens(p), 0.02)
    p.at(-1, -139, () => leaves(p), -0.03)
    p.at(-40, -149, () => cabbage(p), -0.12)
    p.at(-2, -147, () => pumpkin(p), 0.02, 1.08)
    p.at(41, -147, () => jar(p), 0.04, 0.9)
    p.at(0, -190, () => blanket(p), 0.03, 1.04)
    pole(p)
    p.at(3, -216, () => eggs(p), -0.03)
    // Once round everything, twice across, and once more because of the bends.
    cords(p, [[[-55, 3], [-52, -84], [45, -192], [47, -226]], [[57, 3], [50, -84], [-46, -192], [-42, -227]]])
    cords(p, [[[-42, -227], [-12, -262]], [[47, -226], [18, -264]]], 0.7)
    p.at(-94, -217, () => pomelos(p))
    p.at(108, -217, () => bananas(p), -0.02, 0.96)
    p.at(109, -27, () => frozen(p), 0.03, 0.9)
    p.at(73, -116, () => umbrella(p), 0.02)
    p.at(2, -83, () => heads(p), 0.02)
    p.at(68, -48, () => cakes(p), 0.04)
    // The last knot. Somebody is still working on it.
    cords(p, [curve([[0, -139], [8, -146], [10, -137], [0, -139], [9, -132], [13, -123]]), curve([[0, -139], [-7, -146], [-9, -137], [0, -139], [-4, -129], [-2, -121]])], 0.9)
  }, 0.03)
}

// Mum -----------------------------------------------------------------------------------------------

const [HERS, HONEY]: [string, string] = [C.blue, C.paper]
/** An empty crate, bottom up. With it she is as tall as you are. */
const crate = (p: Print): void => {
  const box: Path = [[-27, -30], [25, -30], [28, 0], [-30, 0]]
  solid(p, '#3d7f8c', box, 4, 2.4)
  for (const x of [-21, -8, 5]) p.shape('#22454d', rect(x, -22, 11, 8, 1.4), 1.4)
  p.line([[-29, -6], [27, -6]], 1.4)
}
/** The last knot. She has tied it four times now, and each time it was the last. */
const mumTie = (pull: boolean) => (p: Print): void => {
  // The other end is at the tower, a metre and twenty away.
  const knot: Pt = [122, -213]
  crate(p)
  const up: Pt = pull ? [40, -184] : [51, -195]
  const low: Pt = pull ? [28, -171] : [41, -181]
  const taut: Path = pull ? [knot, up, low] : curve([knot, [90, -198], up, low])
  const end = curve(pull ? [low, [22, -158], [30, -142], [23, -128], [30, -118]] : [low, [38, -166], [45, -152], [38, -140], [44, -131]])
  p.lines([taut, end], 3.9).lines([taut, end], 1.9, C.red)
  fist(p, up[0] + 1, up[1] + 1, 5.2)
  solid(p, JUMPER, limb(pull ? [[13, -145, 7.8], [31, -154, 7.2], [37, -176, 6.2]] : [[13, -146, 7.8], [33, -162, 7.2], [47, -187, 6.2]]), 2.6, 2.2)
  mumLeg(p, [-7, -104], [pull ? -12 : -9, -76], -14, HERS, 0.5, 30)
  mumLeg(p, [7, -104], [pull ? 4 : 9, -76], 4, HONEY, 0.5, 30)
  p.at(pull ? -1 : 0, -106, () => mumTrunk(p), pull ? -0.13 : 0.06)
  if (pull) mumHead(p, -9, -170, { eyes: 'shut', brows: 'work', mouth: 'press', look: [3.4, -1.4], tilt: -0.2 })
  else mumHead(p, 1, -171, { eyes: 'open', brows: 'up', mouth: 'flat', look: [4.4, -2.6], tilt: -0.08 })
  fist(p, low[0], low[1] + 1, 5.2)
  solid(p, JUMPER, limb(pull ? [[-19, -140, 7.8], [4, -139, 7.4], [22, -163, 6.4]] : [[-13, -143, 7.8], [14, -145, 7.4], [36, -173, 6.4]]), 2.6, 2.2)
}

/** The hen of the yard. Nobody has asked her. */
const oneMore = (p: Print): void => {
  p.lines([[[-3, 10], [-5, 20], [-6, 26]], [[-11, 27], [-6, 26], [-2, 29]], [[4, 10], [5, 20], [5, 26]], [[0, 28], [5, 26], [10, 28]]], 2.8)
    .lines([[[-3, 10], [-5, 20], [-6, 26]], [[-11, 27], [-6, 26], [-2, 29]], [[4, 10], [5, 20], [5, 26]], [[0, 28], [5, 26], [10, 28]]], 1.4, C.yellow)
  p.line([[-6, 19], [6, 19]], 3.4).line([[-6, 19], [6, 19]], 1.6, STRAW)
  for (const [a, b] of [[-0.7, 1], [-0.3, 1.1], [0.1, 0.94]] as const) p.at(-13, -4, () => p.shape(C.black,
    curve([[4, 2], [-8, -2], [-15 * b, -11], [-8, -13], [3, -6]], true, 4), 1.4), a)
  const body = curve([[-18, 0], [-15, -9], [-6, -13], [2, -20], [5, -30], [18, -30], [21, -19], [21, -4], [14, 9], [0, 13], [-13, 9]], true)
  solid(p, '#d08a3a', body, 3, 2.2)
  p.inside(body, () => p.fill(C.yellow, curve([[2, -32], [24, -32], [24, -12], [12, -9], [1, -15]], true, 4), 0)).line(body, 2.2, C.black, true)
  // She looks at you. There is nothing to be read in it but the question why.
  p.shape(C.red, curve([[5, -30], [3, -38], [8, -36], [11, -42], [14, -36], [20, -38], [18, -30]], true, 4), 1.5)
  for (const x of [6.4, 16.4]) p.shape(C.white, oval(x, -25, 3.1, 3.4), 1.2).dot(x + 0.5, -24.8, 1.5)
  p.shape('#e0852f', [[7.4, -22], [15.6, -22], [11.6, -14]], 1.4).shape(C.red, oval(11.6, -12, 2.4, 3.2), 1.2)
}
const mumHen = (p: Print): void => {
  p.shape(C.skin, curve([[62, -104], [70, -105], [74, -100], [70, -95], [62, -96]], true, 4), 1.6)
  arm(p, JUMPER, [15, -110], [36, -103], [60, -100], 'none', 7.8)
  mumLeg(p, [-7, -68], [-11, -40], -19, HERS, 0.3)
  mumLeg(p, [7, -68], [13, -42], 10, HONEY)
  p.at(1, -70, () => mumTrunk(p), 0.09)
  p.at(80, -92, () => oneMore(p), 0.03)
  arm(p, JUMPER, [-11, -110], [16, -92], [58, -90], 'none', 7.8)
  p.shape(C.skin, curve([[59, -96], [68, -99], [77, -98], [80, -94], [76, -89], [68, -85], [59, -85]], true, 4), 1.6)
    .lines([[[71, -95.4], [78, -95]], [[70, -91], [77, -91]]], 1.1)
  mumHead(p, 7, -135, { eyes: 'open', brows: 'moved', mouth: 'smile', look: [4.6, -0.6], tilt: 0.1 })
}

/** If she lets go of her elbows she will wave, and then it is true. */
const mumHug = (p: Print): void => {
  mumStand(p)
  p.at(0, -70, () => mumTrunk(p), 0.02)
  solid(p, JUMPER, limb([[16, -110, 7.8], [25, -101, 7.4], [26, -91, 7], [18, -85, 7], [4, -83.6, 7], [-12, -84, 6.6]]), 2.6, 2.2)
  solid(p, JUMPER, limb([[-16, -110, 7.8], [-25, -101, 7.4], [-26, -93, 7], [-18, -89, 7], [-4, -90.6, 7], [11, -92, 6.6]]), 2.6, 2.2)
  p.shape(C.skin, curve([[12, -97], [20, -99], [29, -97], [32, -92], [28, -87], [20, -86], [12, -86.6]], true, 4), 1.6)
    .lines([[[22, -95.4], [30, -93.6]], [[22, -91.4], [29.6, -90]]], 1.1)
  p.shape(C.skin, curve([[-34, -92], [-29, -95], [-25, -92], [-25, -83], [-29, -80], [-34, -83]], true, 4), 1.6)
    .lines([[[-34, -89.4], [-28, -89.6]], [[-34, -85.4], [-28, -85.4]]], 1.1)
  mumHead(p, 3, -134, { eyes: 'wet', brows: 'moved', mouth: 'press', look: [4.6, -0.4], tilt: 0.08 })
}

// Dad -----------------------------------------------------------------------------------------------

/** The bucket, right way up again. */
const pail = (p: Print): void => {
  p.line(curve([[-15, 22], [-9, 6], [0, 0], [9, 6], [15, 22]]), 2.6)
  solid(p, C.red, [[-15.6, 22], [15.6, 22], [12, 50], [-12, 50]], 3.4, 2.3)
  p.shape('#8f2f20', oval(0, 22, 15.6, 3.6), 2).line([[-14, 30], [14, 30]], 1.3)
}
/** Somebody has to take out the rubbish. It happens to be now, and it happens to be here. Four nights ago he was whistling. */
const dadBin = (p: Print): void => {
  p.at(-28, -80, () => pail(p), 0.05)
  arm(p, COAT, [-15, -120], [-27, -101], [-28, -85])
  dadLeg(p, [-6, -78], [-9, -46], -13, HONEY)
  dadLeg(p, [6, -78], [7, -46], 4, HERS)
  p.at(0, -77, () => dadTrunk(p), 0.02)
  rubbish(p, 25, -78, -0.1)
  arm(p, COAT, [15, -120], [25, -100], [24, -83])
  dadHead(p, 2, -146, { eyes: 'side', brows: 'moved', mouth: 'press', look: [2.4, -0.4], tilt: 0.06 })
}

/** The big pump, which was here before you were. */
const pump = (p: Print): void => {
  p.line(curve([[5, -5], [16, -14], [19, -3], [30, -2]]), 4.2).line(curve([[5, -5], [16, -14], [19, -3], [30, -2]]), 1.7, C.dark)
  p.line([[0, -40], [0, -54]], 3).shape('#a5642f', rect(-11, -58, 22, 5.4, 2.4), 1.9)
  solid(p, C.green, rect(-4.6, -41, 9.2, 39, 2), 2.4, 2)
  p.line([[-12, -1.6], [12, -1.6]], 4.2)
}
/** With his thumb. He could have said it, of course, but then what would he have needed the thumb for? */
const dadCheck = (p: Print): void => {
  p.at(-46, 0, () => pump(p), -0.03, -1)
  // On his heels, as he can sit for hours.
  foot(p, 17, 0, 0, C.brown, HERS)
  solid(p, SLACKS, limb([[17, -13, 7.4], [27, -30, 8], [30, -45, 9], [6, -40, 11], [-14, -28, 12]]), 3, 2.3)
  arm(p, COAT, [15, -80], [38, -66], [36, -48], 'fist')
  foot(p, 6, 0, 0, C.brown, HONEY)
  const leg = [...curve([[-26, -20], [-24, -34], [-8, -44], [10, -53], [24, -56], [31, -50], [30, -42], [20, -26], [14.6, -13]]),
    ...curve([[0, -13], [6, -28], [8, -36], [0, -29], [-10, -14], [-20, -12]])]
  solid(p, SLACKS, leg, 3, 2.4)
  solid(p, COAT, curve([[-28, -24], [-30, -44], [-22, -66], [-8, -82], [8, -90], [20, -86], [22, -74], [16, -60], [4, -48], [-8, -36], [-18, -24]], true), 4, 2.5)
  p.shape(C.white, curve([[10, -93], [18, -93], [24, -86], [22, -79], [15, -84]], true, 4), 1.6)
  dadSide(p, 29, -103, { brows: 'moved', mouth: 'still', tilt: 0.24 })
  // The thumb.
  p.shape(C.skin, curve([[50, -45], [57, -45.4], [61, -40.4], [59, -33.6], [52, -31.6], [46, -35]], true, 4), 1.7)
    .lines([[[52, -34.6], [57.6, -35.4]], [[51.4, -38], [58, -38.6]]], 1)
  p.shape(C.skin, curve([[52, -45], [56, -47.6], [63, -45], [69, -40], [70.4, -34.6], [67, -33.4], [62.6, -37.6], [57, -40.4]], true, 4), 1.7)
  arm(p, COAT, [0, -76], [24, -50], [45, -41.6], 'none')
}

// Your sister, and Tí -------------------------------------------------------------------------------

// What she wears on the road: the same as in ninja.ts, which keeps it to itself -------------------------

/** The big flowers of her jacket. No black in them, or there would be nothing else to see. */
function petal(p: Print, x: number, y: number, r: number, turn = 0): void {
  for (const a of [turn + 0.9, turn + 3.2]) {
    const at = (d: number, t = 0): Pt => [x + Math.cos(a + t) * r * d, y + Math.sin(a + t) * r * d]
    p.fill(WEAR.leaf, curve([at(0.7), at(1.3, 0.28), at(1.72), at(1.3, -0.28)], true, 3), 0)
  }
  for (let i = 0; i < 5; i++) {
    const a = turn + (i * Math.PI * 2) / 5
    p.fill(WEAR.peach, oval(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.47), 0)
  }
  p.dot(x, y, r * 0.3, WEAR.heart).dot(x, y, r * 0.12, C.yellow)
}
type Spot = readonly [x: number, y: number, r: number]
const flowered = (p: Print, on: Path, all: readonly Spot[], by = 4): void => {
  solid(p, WEAR.navy, on, by, 2.5)
  p.inside(on, () => all.forEach(([x, y, r], i) => petal(p, x, y, r, i * 1.3)))
  p.line(on, 2.5, C.black, true)
}
/** Dots in rows, every other row moved by half a step. */
const dotted = (p: Print, colour: string, on: Path, ink: string, r: number, step: number, width = 2.3): void => {
  solid(p, colour, on, 4, width)
  const [xs, ys] = [on.map((q) => q[0]), on.map((q) => q[1])]
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  p.inside(on, () => {
    for (let y = top + step * 0.3, i = 0; y < Math.max(...ys) + r; y += step * 0.86, i++)
      for (let x = left + (i % 2 ? step * 0.7 : step * 0.2); x < Math.max(...xs) + r; x += step) p.dot(x, y, r, ink)
  })
  p.line(on, width, C.black, true)
}
type Cushion = readonly [x: number, y: number, long: number, high: number, turn?: number]
/** The padded coat of the north: one cushion on top of the other. */
const padded = (p: Print, all: readonly Cushion[]): void => {
  for (const [x, y, a, b, turn = 0] of all) {
    const [u, v] = [a * 0.88, b * 0.86]
    p.at(x, y, () => solid(p, WEAR.padded, curve([[-a, 0], [-u, -v], [0, -b], [u, -v], [a, 0], [u, v], [0, b], [-u, v]], true, 4), 3.4, 2.3), turn)
  }
}

/** Her head from the side, its origin between the shoulders: glasses and mask under three roofs, helmet, cap and hood, like a pagoda. */
const hood = (p: Print): void => {
  dotted(p, WEAR.cream, curve([[6, -28], [24, -26], [35, -28], [40, -21], [35, -13], [27, -5], [20, 6], [0, 8], [2, -10]], true), WEAR.heart, 1.9, 8.4, 2.1)
  p.shape(WEAR.helmet, curve([[2, -60], [20, -58], [32, -48], [35, -41], [43, -37], [42, -35], [30, -36], [4, -36]], true), 2.1)
  p.fill(WEAR.glass, curve([[2, -38], [33, -37], [39, -32], [36, -23], [24, -20], [8, -23]], true), 0).line([[17, -35], [12, -26]], 2.2, C.white)
    .line([[23, -35], [19, -28]], 1.4, C.white)
  p.shape(WEAR.cap, curve([[0, -60], [12, -66], [26, -60], [34, -54], [48, -48], [56, -41], [54, -38], [38, -44], [24, -47], [2, -50]], true), 2.1)
    .line(curve([[24, -47], [30, -51], [34, -54]]), 1.4)
  flowered(p, curve([[18, 2], [4, 7], [-14, 3], [-27, -9], [-32, -29], [-26, -48], [-9, -60], [8, -62], [12, -58], [9, -48], [6, -34], [6, -18], [10, -6]], true),
    [[-16, -36, 9.5], [-11, -12, 8.5], [-2, -54, 7.5]], 5)
  p.line(curve([[7, -57], [4, -46], [1, -32], [1, -16], [6, -3]]), 1.5, WEAR.peach)
}

/** What she has knitted for the kumquat tree in the cold. It fits him nearly as well. Origin in the middle of his head. */
const bobble = (p: Print, tilt = 0): void => void p.at(0, -4, () => {
  p.shape(WEAR.glove, oval(0, -21, 5.6, 5.2), 1.8)
  solid(p, WEAR.glove, curve([[-17, 0], [-15.6, -9], [-8, -16], [0, -17.6], [8, -16], [15.6, -9], [17, 0]], true), 3, 2.1)
  p.shape(WEAR.cream, curve([[-18.4, 2], [-17.6, -4], [0, -7], [17.6, -4], [18.4, 2], [17.4, 5], [0, 1.6], [-17.4, 5]], true), 1.9)
  p.lines([-11, -4, 3.6, 10.6].map((x): Path => [[x, -5], [x, 1.8]]), 1.2)
}, tilt)

/** Wrapped up again for seventeen hundred kilometres. He has his face in her coat, and it is staying there. */
const bye = (p: Print): void => {
  // On her knees, in her skirt.
  p.shape(WEAR.cream, curve([[-40, -15], [-52, -14], [-62, -7], [-61, -1.6], [-52, -1], [-40, -2]], true, 4), 1.7)
  p.line(curve([[-41, -17], [-54, -15.6], [-64, -8]]), 4.4).line(curve([[-41, -17], [-54, -15.6], [-64, -8]]), 2.4, C.brick)
    .line(curve([[-56, -13], [-54, -6], [-49, -2]]), 3.4).line(curve([[-56, -13], [-54, -6], [-49, -2]]), 1.7, C.brick)
  dotted(p, WEAR.skirt, curve([[-34, -52], [0, -54], [10, -40], [13, -20], [9, -2], [-14, 0], [-44, -1], [-50, -10], [-42, -22], [-38, -38]], true), WEAR.cream, 2.1, 9.6)
  p.lines([curve([[4, -34], [-8, -22], [-26, -15]]), curve([[10, -14], [0, -8], [-12, -6]])], 1.5)
  flowered(p, curve([[-44, -58], [-6, -60], [8, -56], [6, -46], [-18, -44], [-44, -44], [-54, -50]], true), [[-36, -50, 6], [-12, -52, 6.6], [4, -52, 5]])
  padded(p, [[-19, -60, 30, 9.6], [-17, -73, 29, 9.6, 0.04], [-14, -86, 26, 9.4, 0.08], [-13, -96, 21, 7, 0.1]])
  p.at(-13, -96, () => hood(p), 0.2)
  // Him, from behind.
  tiLeg(p, [27, -42], [26, -28], 18, 0.5)
  tiLeg(p, [35, -42], [35, -28], 28, 0.5)
  solid(p, LEAFY, curve([[8, -60], [16, -69], [30, -68], [40, -57], [45, -38], [31, -34], [18, -37], [11, -48]], true), 3, 2.3)
  p.at(17, -77, () => {
    p.shape(C.skin, oval(0, 3, 13.4, 13), 2.1)
    p.shape(C.black, curve([[-13.4, 6], [-15, -6], [0, -14], [15, -6], [14.4, 6], [8, 12], [0, 10], [-8, 12.4]], true), 1.8).shape(C.skin, oval(9, 5, 3.4, 4.4), 1.7)
    bobble(p, 0.06)
  }, -0.3)
  // Her arm goes round him once and nearly round again.
  flowered(p, limb([[-8, -80, 9], [-4, -62, 9], [14, -52, 8.4], [30, -52, 7.8]]), [[24, -52, 4]], 3)
  padded(p, [[-7, -78, 11, 9.6, 0.4], [-2, -65, 10.8, 9.4, 0.7], [9, -55, 10, 9.6, 1.2]])
  p.shape(WEAR.glove, curve([[29, -60], [36, -60], [43, -56], [43, -51], [37, -47], [29, -47]], true, 4), 1.8)
    .lines([[[36, -56], [42.4, -54.4]], [[36, -51.6], [41.6, -50.6]]], 1.1)
}

/** There was another red sock on the line. */
const sock = (p: Print, turn: number): void => {
  p.at(42, -57, () => {
    solid(p, SOCK, curve([[-3.6, -2], [3.4, -2.4], [4, 16], [5, 28], [13, 33], [14, 38], [8, 40], [-1, 38], [-4, 30], [-3.6, 14]], true, 5), 2, 1.9)
    p.lines([[[-3, 3], [3.4, 2.6]], [[-3.2, 6.4], [3.6, 6]]], 1.3, C.white)
  }, turn)
}
/** He has given up waving. She has not begun. */
const goatTi = (chew: boolean) => (p: Print): void => {
  p.at(-8, 0, () => {
    tiLeg(p, [-5, -43], [-6, -30], -10)
    tiLeg(p, [5, -43], [5, -30], 1)
    p.at(0, -45, () => tiTrunk(p))
    tiArm(p, [-13, -74], [-22, -60], [-19, -46])
    tiHead(p, 1, -94, { eyes: 'open', brows: 'moved', mouth: 'press', look: [4, 0.6], tilt: 0.12 })
    p.at(0.4, -99.6, () => bobble(p), 0.12)
  })
  p.at(8, 0, () => {
    animals.cuts.goatStand!.draw(p)
    sock(p, chew ? 0.2 : -0.06)
  })
  // Round her neck. She allows it.
  tiArm(p, [4, -73], [18, -76], [27, -66], 'none')
  p.shape(C.skin, curve([[25, -68], [31, -68], [34, -62], [32, -56], [27, -57], [24, -62]], true, 4), 1.6).lines([[[30, -63], [32.6, -58.6]], [[27.6, -62], [29.4, -57.6]]], 1)
}

// Gran ----------------------------------------------------------------------------------------------

/** She has seen this eighteen times. One hand is enough for it. */
const granChair = (p: Print): void => {
  granBody(p)
  const rug = curve([[-25, -36], [0, -39], [25, -36], [31, -22], [32, -6], [16, -3], [0, -5], [-16, -3], [-32, -6], [-31, -22]], true)
  solid(p, '#7f9fae', rug, 4, 2.4)
  p.inside(rug, () => {
    for (const x of [-21, -7, 7, 21]) p.line(curve([[x * 0.8, -42], [x, -22], [x * 1.12, 0]]), 3, C.white)
    for (const y of [-29, -14]) p.line(curve([[-36, y + 2], [0, y - 1], [36, y + 2]]), 3, C.brick)
  }).line(rug, 2.4, C.black, true)
  arm(p, NUTBROWN, [-17, -58], [-24, -42], [-10, -37], 'fist', 6.8)
  palm(p, 37, -75, 0.16, C.skin, 0.9)
  solid(p, NUTBROWN, limb([[16, -58, 6.8], [26, -51, 6.4], [34, -55, 6.2], [36, -73, 5.8]]), 2.6, 2.2)
  granHead(p, 3, -82, 'open', 'smile', 0.05, 2.8)
}

// The road ------------------------------------------------------------------------------------------

/** It has rained all night. What is left of the night lies about on the road, and the sky is in it. Put it down before anybody else. */
const puddle = (w: number, seed: number) => (p: Print): void => {
  const rim = (k: number, x = 0, y = -7.4): Pt[] => curve(Array.from({ length: 14 }, (_, i): Pt => {
    const a = (i / 14) * Math.PI * 2
    const q = k * (0.86 + 0.16 * Math.sin(i * 2.3 + seed))
    return [x + Math.cos(a) * w * 0.5 * q, y + Math.sin(a) * 5.6 * q]
  }), true, 4)
  const lake = rim(1)
  p.fill('#8e8675', rim(1.03, 0, -8), 0).fill('#dbe4da', lake, 0)
  p.inside(lake, () => {
    p.fill('#fbdcae', rim(0.8, w * 0.06, -4.6), 0).lens(-w * 0.16, -9.4, w * 0.5, 1.5, '#f8f6ea').lens(w * 0.2, -6, w * 0.3, 1, '#f8f6ea')
    // One drop, just now.
    p.line(oval(-w * 0.22, -7, 8, 1.7), 0.9, '#7f9a98', true).line(oval(-w * 0.22, -7, 14, 3), 0.7, '#9db3ae', true)
  })
}

const at = (draw: (p: Print) => void, w = 80, h = 176, more: Partial<Figure> = {}): Figure => ({ w, h, draw, ...more })
const WHEELS = [{ x: -62, r: 28 }, { x: 62, r: 28 }] as const
export const goodbye: Company = {
  cuts: {
    leave0: at(leaving(onward, true, 'up'), 300, 196, { wheels: WHEELS }), leave1: at(leaving(behind, false, 'up'), 300, 196, { wheels: WHEELS }),
    stay0: at(leaving(onward, true, 'down'), 300, 196, { wheels: WHEELS }), stay1: at(leaving(behind, false, 'down'), 300, 196, { wheels: WHEELS }),
    mumTie0: at(mumTie(false), 250, 226), mumTie1: at(mumTie(true), 250, 226), mumHen: at(mumHen, 208, 164), mumHug: at(mumHug, 80, 164),
    dadBin: at(dadBin, 100, 178), dadCheck: at(dadCheck, 158, 136), bye: at(bye, 134, 160), granChair: at(granChair, 100, 110),
    goatTi0: at(goatTi(false), 136, 132), goatTi1: at(goatTi(true), 136, 132),
    herGo: at(ride({ cold: true, away: true }), 224, 198, { under: 10, wheels: [{ x: -62, r: 24 }, { x: 62, r: 24 }] }),
    puddle0: at(puddle(170, 1), 180, 15, { under: 2 }), puddle1: at(puddle(104, 4), 114, 15, { under: 2 }),
    tower: at(tower(['OVERSIZE', 'LOAD'], [13.6, 13.6]), 296, 354, { under: 54 }), towerVi: at(tower(['HÀNG', 'SIÊU TRƯỜNG'], [10.4, 12.4]), 296, 354, { under: 54 }),
  },
}
