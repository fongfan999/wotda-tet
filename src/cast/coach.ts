import { wheel } from '../art/people.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Lamp } from '../lands/land.ts'
import type { Company, Figure, Wheel } from './cast.ts'
import { PEACH, SILVER, TAN, bloom, cloud, cord, facing, moped, profile, rod, sleeve, twig, type Face } from './friends.ts'
import { limb, solid } from './ninja.ts'

/**
 * The big ones. The coach from Saigon to Hanoi, with forty people asleep in it and one who is not; and the spring of the north and the spring of
 * the south, passing each other.
 */

// The coach ---------------------------------------------------------------------------------------

const RED = '#b5422e'
const GOLD = '#e7b64c'
const CREAM = '#f3e3bf'
const NIGHT = '#3d3834'
const HUBS = [-370, 390] as const
/** A little smaller than the wheel, which turns behind it. */
const arch = (x: number, r: number, foot: number, hub: number): Pt[] => {
  const a = Math.asin((hub - foot) / r)
  return Array.from({ length: 19 }, (_, i): Pt => [x + Math.cos(a - ((Math.PI + 2 * a) * i) / 18) * r, -hub + Math.sin(a - ((Math.PI + 2 * a) * i) / 18) * r])
}
const TIN: Path = [
  [582, -38], ...arch(HUBS[1], 46, 38, 49), ...arch(HUBS[0], 46, 38, 49), [-562, -38], [-574, -52], [-577, -130], [-575, -288], [-566, -314], [-546, -325],
  [518, -325], [544, -320], [558, -304], [571, -236], [581, -156], [587, -92], [587, -50],
]
const cap = (p: Print, x: number, y: number, r: number): void => void p.shape(SILVER, oval(x, y, r), 2.2).line(oval(x, y, r * 0.72), 1.6, '#8f887a', true).shape(C.grey, oval(x, y, r * 0.34), 1.9)

/** The girl's window: always the same one. */
const HERS = { x: 54, y: -264, w: 128, h: 80 } as const
const pane = (p: Print, x: number, y: number, w: number, h: number, i: number): void => {
  const glass = rect(x, y, w, h, 9)
  p.fill(NIGHT, glass)
  p.inside(glass, () => {
    // Drawn since six o'clock. They sleep lying down in there, one above the other, with their feet to Saigon.
    const [meet, gap] = [x + w * (0.42 + ((i * 5) % 7) * 0.026), 2 + ((i * 3) % 4) * 1.5]
    for (const [a, b, c, s] of [[x - 2, meet - gap, '#dc9140', 1], [meet + gap, x + w + 2, '#cf813a', -1]] as const) {
      const [n, foot] = [Math.round((b - a) / 11), y + h - 5 - ((i * 7 + s) % 4)]
      const hem = Array.from({ length: n * 2 + 1 }, (_, k): Pt => [b - ((b - a) * k) / (n * 2), foot + (k % 2 ? 0 : 3.4)])
      // Where the two meet they swing with every bend of the road.
      const inner = s > 0 ? b : a
      const swing = curve([[inner, y + 2], [inner - s * (3 + (i % 3)), y + h * 0.46], [inner + s * 0.6, y + h * 0.78], [inner, foot]])
      p.fill(c, s > 0 ? [[a, y + 2], ...swing, ...curve(hem, false, 3)] : [[b, y + 2], [b, foot], ...curve(hem, false, 3), ...[...swing].reverse()], 0)
      for (let k = 1; k < n; k++) {
        const fx = a + ((b - a) * k) / n
        p.line(curve([[fx + s * 2, y + 5], [fx - s * 1.4, y + h * 0.45], [fx, foot - 2]]), k % 2 ? 1.8 : 1.2, k % 2 ? '#a9602a' : '#ecb566')
      }
      p.line(swing, 1.5)
    }
    p.line([[x, y + 3], [x + w, y + 3]], 3.4, GOLD)
    // The sky slides over the glass.
    if (i % 3 !== 1) p.faint(0.28, () => {
      for (const [from, to] of [[0.62, 0.8], [0.86, 0.91]] as const) p.fill(C.white, [[x + w * from, y], [x + w * to, y], [x + w * (to - 0.28), y + h], [x + w * (from - 0.28), y + h]], 0)
    })
  })
  p.line(glass, 2.3, C.black, true)
}
/** Somebody has been on the road since the day before yesterday. */
const socks = (p: Print, x: number, y: number): void => {
  for (const s of [-1, 1]) p.at(x + s * 9, y, () => {
    p.shape(s < 0 ? '#e9e2cf' : '#8fb3a8', curve([[-6, 16], [-7, 0], [-8, -12], [-1, -18], [6, -13], [6, 0], [6, 16]], true, 4), 1.7)
    if (s > 0) p.shape(C.skin, oval(-1, -13.6, 3.6, 3.4), 1.3)
    else p.line([[-7, 6], [6, 6]], 2, C.brick)
  }, s * 0.12)
}

// The girl ----------------------------------------------------------------------------------------

const inHerBunk = (p: Print): void => {
  p.wash([[0, '#ffd98c'], [1, '#f3b964']], rect(-70, -46, 140, 92, 0))
  p.shape('#d9e4e4', curve([[-66, 44], [-66, 16], [-40, 8], [-6, 14], [30, 10], [66, 18], [66, 44]], true), 2)
}
const bunched = (p: Print): void => {
  for (const s of [-1, 1]) {
    p.shape('#dc9140', curve([[s * 70, -44], [s * 47, -44], [s * 50, -14], [s * 57, 4], [s * 53, 24], [s * 58, 44], [s * 70, 44]], true), 2)
    p.lines([curve([[s * 60, -42], [s * 58, -10], [s * 62, 4], [s * 63, 40]]), curve([[s * 54, -42], [s * 54, -16], [s * 60, 2]])], 1.4, '#a9602a').line([[s * 53, 4], [s * 68, 3]], 4, GOLD)
  }
}
const bob = (p: Print): void => void p.shape(C.black, curve([[-33, 18], [-36, -10], [-24, -31], [0, -38], [24, -31], [36, -10], [33, 18], [24, 24], [-24, 24]], true), 1.8)
const fringe = (p: Print): void => {
  p.shape(C.black, curve([[-31, 6], [-33, -14], [-18, -32], [0, -35], [18, -32], [33, -14], [31, 6], [26, -6], [15, -9], [5, -7], [-5, -9], [-15, -7], [-26, -6]], true), 1.6)
  p.shape(C.red, curve([[17, -30], [9, -39], [6, -30], [15, -26], [24, -20], [30, -27], [25, -34]], true, 4), 1.6).dot(17, -29, 2.6, C.yellow)
}
const FACE: Path = curve([[-27, -10], [-28, 8], [-19, 22], [0, 28], [19, 22], [28, 8], [27, -10], [0, -20]], true)
/** Her own goat, from the market at home. It is as tired, and as surprised, as she is. */
const plush = (p: Print, awake: boolean): void => {
  for (const s of [-1, 1]) p.shape(C.ochre, curve([[s * 3, -10], [s * 5, -20], [s * 12, -25], [s * 10, -17], [s * 8, -9]], true, 4), 1.5)
    .shape(C.pink, curve([[s * 11, -5], [s * 22, -6], [s * 21, 1], [s * 11, 1]], true, 4), 1.4)
  p.shape(C.white, curve([[-12, -8], [0, -13], [12, -8], [12, 4], [6, 13], [0, 15], [-6, 13], [-12, 4]], true), 2)
  for (const s of [-1, 1]) {
    if (awake) p.shape(C.white, oval(s * 5, -3, 3.8, 4.2), 1.3).dot(s * 5 - 0.6, -3, 1.9)
    else p.line(curve([[s * 5 - 3, -3], [s * 5, -1], [s * 5 + 3, -3]]), 1.7)
  }
  p.fill(C.pink, oval(0, 8, 4.4, 3.4), 0).dot(-1.4, 7.6, 0.9).dot(1.4, 7.6, 0.9)
}
/** Asleep, with her cheek flat against the glass. */
const asleep = (p: Print): void => {
  inHerBunk(p)
  p.at(-37, 17, () => plush(p, false), -0.36, 1.1)
  p.at(9, 3, () => {
    bob(p)
    p.shape(C.skin, curve([[-27, -10], [-28, 8], [-19, 22], [-2, 28], [18, 27], [31, 15], [31, -1], [27, -12], [0, -20]], true), 2.2)
    p.fill(C.pink, oval(-18, 9, 5.4, 4), 0)
    // This is what a cheek looks like from the road.
    p.fill('#fce2c1', curve([[7, 8], [14, 1], [25, 1], [31, 8], [30, 17], [18, 26], [8, 22]], true), 0).fill(C.pink, oval(20, 11, 7, 5), 0)
    p.line(curve([[9, 6], [5.6, 13], [8, 21], [15, 25]]), 1.6, C.brown).line(curve([[24, 4], [27, 7], [27.4, 11]]), 2, C.white)
    p.line(curve([[-19, 0], [-16.4, 3.4], [-12, 4.8], [-7.6, 3.4], [-5, 0]]), 2.4)
    p.line(curve([[5, -3], [8, -0.4], [12, 0], [16, -2], [18, -5]]), 2.4)
    p.line(curve([[-3, 6], [0, 9.6], [5, 8.4]]), 1.8)
    p.shape(C.brick, curve([[-3, 17.4], [0.6, 14.6], [5, 15.4], [6, 18.6], [2.4, 20.6], [-2, 20]], true, 4), 1.7)
    p.line(curve([[4, 20], [6, 23], [5.4, 27]]), 3.4, '#8fb8c4').line(curve([[4, 20], [6, 23], [5.4, 27]]), 1.8, '#dff2f5')
    fringe(p)
  }, 0.3)
  p.faint(0.42, () => p.fill(C.white, oval(22, 33, 20, 8), 0))
  bunched(p)
}
/** Awake: eye to eye with a goat. Nobody else on the coach has seen it, and nobody is going to believe her. */
const staring = (p: Print): void => {
  inHerBunk(p)
  p.at(-7, 3, () => {
    bob(p)
    p.shape(C.skin, FACE, 2.2)
    p.fill(C.pink, oval(-19, 12, 5.4, 4), 0).fill(C.pink, oval(19, 12, 5.4, 4), 0)
    for (const s of [-1, 1]) p.shape(C.white, oval(s * 11, -1, 7.6, 9), 1.2, C.brown).dot(s * 11 - 0.6, 0, 5.3).dot(s * 11 - 2.8, -2.4, 1.9, C.white).dot(s * 11 + 1.4, 2.4, 0.9, C.white)
    p.line(curve([[-3, 9], [0, 11], [3, 9]]), 1.7)
    p.shape(C.brick, oval(0, 19, 5.6, 6.4), 1.8).fill(C.pink, oval(0, 22.6, 3.6, 2.2), 0)
    fringe(p)
    for (const s of [-1, 1]) p.line(curve([[s * 6, -14], [s * 11, -17], [s * 16, -14.6]]), 2.2, C.brown)
  })
  p.shape(C.skin, limb([[52, 48, 7], [45, 32, 5.6]], true), 1.9)
  p.at(39, 9, () => plush(p, true), 0.1, 1.1)
  p.shape('#7fae86', curve([[-42, 46], [-31, 32], [-7, 30], [17, 32], [27, 46]], true), 2)
  bunched(p)
}
/** In the cold rain of the north the glass is misted. She has not forgotten. */
const misted = (p: Print): void => {
  p.fill('#dbe5e1', rect(-70, -46, 140, 92, 0))
  p.fill('#cdd9d6', curve([[-70, 26], [-30, 18], [10, 24], [70, 14], [70, 46], [-70, 46]], true, 4), 0)
  const INK = '#9a6a36'
  p.at(-19, 8, () => {
    p.line(curve([[-38, 0], [-34, -10], [-14, -11], [4, -11], [12, -20]]), 6, INK).line(curve([[24, -4], [21, 6], [14, 13], [-10, 14], [-32, 13], [-38, 4], [-43, -7]]), 6, INK)
    for (const [x, y] of [[-32, 13], [-21, 14], [6, 14], [15, 12]] as const) p.line([[x, y], [x - 1, y + 19]], 6, INK)
    p.line(curve([[12, -20], [30, -17], [41, -9], [36, -2], [24, -4]]), 6, INK).line(curve([[33, -1], [34, 7], [38, 12]]), 4.8, INK).dot(27, -10, 3.8, INK)
    // With a helmet, of course. She has seen how the others do it.
    p.line(curve([[8, -19], [10, -32], [22, -38], [34, -32], [38, -17]]), 6, INK).line([[3, -21], [43, -14]], 6, INK)
    p.line(curve([[9, -27], [0, -31], [-5, -43]]), 5.4, INK).line(curve([[12, -35], [8, -43], [7, -53]]), 5.4, INK)
    for (const [x, y, d] of [[-43, -7, 15], [14, 31, 12], [38, 12, 14]] as const) p.line([[x, y], [x, y + d]], 3, '#c2a07a')
  }, 0, 0.7)
  // The rest she has wiped clean, for looking out.
  const hole = curve([[13, -10], [17, -30], [33, -37], [50, -30], [56, -8], [50, 14], [33, 20], [18, 12]], true)
  p.fill('#f6c878', hole, 0).inside(hole, () => p.at(33, -10, () => {
    bob(p)
    p.shape(C.skin, FACE, 2.4)
    for (const s of [-1, 1]) p.fill(C.pink, oval(s * 18, 11, 6, 4.4), 0).line(curve([[s * 11 - 6, 2], [s * 11 - 3, -2.6], [s * 11, -4], [s * 11 + 3, -2.6], [s * 11 + 6, 2]]), 3)
    p.line(curve([[-3, 7], [0, 9], [3, 7]]), 1.8)
    p.shape(C.brick, curve([[-10, 13], [0, 15.6], [10, 13], [7, 20], [0, 23], [-7, 20]], true, 4), 1.9).line([[-7, 15], [7, 15]], 2.4, C.white)
    fringe(p)
  }, 0.06, 0.68)).line(hole, 2, '#a9b8b4', true)
  // Two fingers, for you.
  p.at(2, 6, () => {
    p.shape(C.skin, limb([[45, 50, 8], [42, 34, 7]]), 2).shape(C.skin, limb([[39, 28, 3.8], [34, 10, 3.4]], true), 1.9).shape(C.skin, limb([[45, 27, 3.8], [49, 9, 3.4]], true), 1.9)
    p.shape(C.skin, oval(42, 32, 8.6, 7.8), 1.9).line(curve([[37, 31], [42, 34], [47, 31]]), 1.4)
  })
  bunched(p)
}

// What is on the roof -----------------------------------------------------------------------------

/** Everything on the rack is normal. */
const roof = (p: Print): void => {
  const TOP = -330
  const bundle = (x: number, w: number, h: number, colour: string): void => {
    solid(p, colour, curve([[x, TOP], [x + 3, TOP - h * 0.8], [x + w * 0.25, TOP - h], [x + w * 0.7, TOP - h * 0.96], [x + w - 3, TOP - h * 0.76], [x + w, TOP]], true), 7, 2.3)
    for (const k of [0.28, 0.7]) cord(p, [[x + w * k - 4, TOP], [x + w * k, TOP - h * 0.98]], C.black, 2)
    cord(p, [[x, TOP - h * 0.42], [x + w * 0.5, TOP - h * 0.5], [x + w, TOP - h * 0.4]], C.black, 2)
  }
  bundle(-520, 118, 58, '#5f8fa6')
  for (const [x, y, w, h] of [[-392, 0, 62, 34], [-384, -34, 46, 26]] as const) solid(p, '#c99f6a', rect(x, TOP + y - h, w, h, 1), 4, 2.1)
  p.line([[-392, TOP - 17], [-331, TOP - 17]], 4, '#e2c79a')
  // It says: fragile. It has said so upside down since Saigon.
  p.at(-361, TOP - 47, () => p.text('DỄ VỠ', 0, 0, 13, C.brick), Math.PI)
  p.at(-236, TOP + 4, () => {
    for (const x of [-62, 62]) p.at(x, -29, () => wheel(p))
    moped(p, { trim: '#7d9a6a' })
  }, 0, 0.62)
  cord(p, [[-300, TOP], [-262, TOP - 54], [-222, TOP - 52], [-184, TOP]], C.yellow, 2)
  bundle(-164, 96, 42, '#d6b98a')
  // For catching eels, and for getting wedged in every door on the way.
  p.at(36, TOP - 22, () => {
    const trap = curve([[-92, -6], [-84, -19], [-30, -23], [40, -21], [78, -12], [98, -5], [98, 5], [78, 12], [40, 21], [-30, 23], [-84, 19], [-92, 6]], true)
    solid(p, '#d3ab5e', trap, 5, 2.3)
    p.inside(trap, () => {
      for (const y of [-14, -5, 5, 14]) p.line(curve([[-92, y * 0.8], [0, y * 1.15], [98, y * 0.3]]), 1.5, C.brown)
      for (let x = -78; x < 90; x += 21) p.line(curve([[x, -24], [x + 5, 0], [x, 24]]), 2.4, C.brown)
    })
    p.line(trap, 2.3, C.black, true).shape(NIGHT, oval(-88, 0, 6, 15), 2)
  }, -0.04)
  // The bag that holds everything, in the only pattern it comes in.
  const plaid = rect(150, TOP - 46, 78, 46, 5)
  p.fill('#e8e2d2', plaid).inside(plaid, () => {
    for (let x = 156; x < 228; x += 15) p.line([[x, TOP - 46], [x, TOP]], 4, '#5f86a8').line([[x + 6, TOP - 46], [x + 6, TOP]], 2.4, C.brick)
    for (let y = TOP - 40; y < TOP; y += 14) p.line([[150, y], [228, y]], 3.4, '#5f86a8')
  }).line(plaid, 2.3, C.black, true).line(curve([[172, TOP - 45], [178, TOP - 57], [198, TOP - 57], [204, TOP - 45]]), 3)
  bundle(240, 84, 50, '#8c9a6a')
  for (let x = -530; x <= 340; x += 87) p.line([[x, TOP + 8], [x, TOP - 16]], 4)
  for (const y of [TOP - 16, TOP - 4]) p.line([[-532, y], [342, y]], 4.4).line([[-532, y], [342, y]], 2, SILVER)
}

const mate: Face = {
  skin: TAN, brows: 'up', mouth: 'oh',
  top: (p) => void p.shape('#4f7f8f', curve([[-18, -6], [-17, -18], [-4, -25], [10, -21], [16, -10], [28, -7], [27, -3], [12, -6]], true), 2),
}
const bus = (hers: (p: Print) => void) => (p: Print): void => {
  roof(p)
  // Axles, exhaust, spare wheel: whatever is dark down there.
  p.fill('#2f2723', [[-540, -44], [566, -44], [556, -26], [-300, -22], [-530, -28]], 0)
  p.fill(RED, TIN)
  p.inside(TIN, () => {
    // Gold as far as a motorbike reaches, so that you are seen in front of it.
    p.fill(GOLD, rect(-600, -131, 1200, 70, 0), 0).fill('#5d3027', rect(-600, -63, 1200, 34, 0), 0).fill(CREAM, rect(-600, -68, 1200, 5, 0), 0)
    // The peach tree has been on it since it was new, and grows a little further to the front every year.
    p.fill(CREAM, curve([[-600, -340], [-440, -340], [-456, -262], [-442, -190], [-446, -150], [-470, -126], [-540, -118], [-600, -122]], true), 0)
    p.fill(GOLD, rect(-444, -221, 900, 13, 0), 0).fill(GOLD, rect(-600, -330, 1200, 14, 0), 0)
    p.fill('#3a231c66', [[560, -330], [600, -330], [600, -30], [576, -30], [574, -150]], 0)
  })
  p.line(TIN, 2.6, C.black, true)
  for (const x of [-332, -214, 230, 326]) p.line([[x, -128], [x, -66]], 1.5)
  for (let k = 0; k < 4; k++) pane(p, -436 + k * 106, -304, 96, 80, k)
  for (let k = 0; k < 3; k++) pane(p, 130 + k * 106, -304, 96, 80, k + 4)
  for (let k = 0; k < 8; k++) pane(p, -436 + k * 106, -203, 96, 68, k + 9)
  socks(p, 246, -157)
  const boughs: readonly (readonly [Path, number])[] = [
    [[[-566, -120], [-540, -170], [-520, -230], [-476, -262], [-440, -300]], 9], [[[-520, -230], [-548, -270], [-540, -304]], 5.4],
    [[[-540, -170], [-490, -178], [-440, -214], [-330, -214], [-250, -218]], 6.4], [[[-500, -178], [-470, -146], [-430, -132]], 5],
  ]
  for (const [path, w] of boughs) p.line(curve(path), w, PEACH.wood)
  for (const [x, y, r] of [
    [-540, -286, 15], [-508, -252, 17], [-468, -290, 16], [-552, -224, 13], [-486, -210, 17], [-526, -164, 15],
    [-476, -160, 14], [-444, -212, 12], [-452, -250, 11], [-388, -215, 11], [-336, -214, 12], [-280, -216, 9], [-440, -133, 11], [-556, -146, 9],
  ] as const) p.shape(PEACH.deep, oval(x + 1.4, y + 1.6, r * 0.96), 1.6), bloom(p, x, y, r, (x + y) % 3 ? '#f4b4c0' : PEACH.light, C.brick, x)
  for (const [x, y] of [[-556, -308], [-426, -304], [-242, -219], [-560, -190], [-420, -128]] as const) p.shape(PEACH.deep, oval(x, y, 4.6, 5.6), 1.5)
  p.text('SÀI GÒN - HÀ NỘI', 10, -95, 57, RED)
  p.text('VỀ QUÊ ĂN TẾT', -497, -88, 17, RED).text('GIƯỜNG NẰM', 499, -290, 14.5, GOLD)
  for (const x of [-273, 278]) p.line([[x - 9, -79], [x + 9, -79]], 4.4).line([[x - 8, -79], [x + 8, -79]], 1.7, SILVER)
  // Her window.
  p.at(HERS.x, HERS.y, () => {
    p.shape(CREAM, rect(-HERS.w / 2 - 6, -HERS.h / 2 - 6, HERS.w + 12, HERS.h + 12, 13), 2.4)
    const glass = rect(-HERS.w / 2, -HERS.h / 2, HERS.w, HERS.h, 9)
    p.inside(glass, () => hers(p)).line(glass, 2.3, C.black, true)
  })
  // Door, and the driver's mate, who counts heads and shouts at everybody to be careful.
  p.shape(blend(RED, C.black, 0.12), rect(460, -272, 84, 230, 6), 2.4)
  const glass = rect(468, -264, 68, 126, 6)
  p.fill('#7d9a9c', glass)
  p.inside(glass, () => {
    p.fill('#a5bdbb', [[468, -264], [506, -264], [476, -138], [468, -138]], 0)
    solid(p, '#d9cba6', curve([[478, -130], [482, -166], [494, -180], [512, -180], [524, -166], [528, -130]], true), 4, 2.1)
    p.at(503, -199, () => profile(p, 0, 0, mate), 0, 0.98)
    sleeve(p, '#d9cba6', [[492, -170, 7], [480, -192, 6], [484, -224, 5]], TAN)
    p.line([[484, -264], [484, -206]], 3.4, SILVER)
  })
  p.line(glass, 2.2, C.black, true).line([[502, -132], [502, -46]], 1.6).line([[528, -118], [528, -94]], 4, SILVER)
  // The biggest pane there is, and the ears.
  p.shape('#93b7b8', [[551, -302], [558, -298], [570, -232], [579, -158], [552, -154]], 2.2).line([[556, -286], [564, -196]], 3, C.white)
  p.shape('#fff0c0', curve([[556, -112], [585, -117], [587, -90], [562, -86]], true, 4), 2.1).shape('#ee9a3c', rect(563, -80, 23, 8, 2), 1.6)
  p.shape(NIGHT, curve([[534, -58], [588, -60], [591, -44], [584, -34], [534, -34]], true, 4), 2.2)
  p.shape(C.red, rect(-580, -158, 9, 44, 2), 1.9).shape('#ee9a3c', rect(-580, -112, 9, 14, 2), 1.6)
  p.line(curve([[546, -322], [578, -332], [600, -318], [602, -296]]), 6.4)
  solid(p, NIGHT, rect(591, -300, 21, 52, 6), 4, 2.2)
  for (const x of HUBS) cap(p, x, -49, 36.5)
}

// The lorries -------------------------------------------------------------------------------------

const AXLES = [-232, 262] as const
const OPEN: Path = [[354, -44], ...arch(AXLES[1], 40, 44, 43), [214, -44], [214, -206], [228, -222], [296, -222], [314, -210], [330, -152], [350, -136], [357, -112], [357, -54]]
/** What an old lorry looks like from the side of the driver's mate. Looking right. */
const lorry = (p: Print, paint: string, who: () => void): void => {
  // Under the boards: the tank, the spare wheel, and a bucket to wash the lorry with before it is seen at home.
  p.shape('#6b665c', rect(92, -66, 76, 34, 7), 2.1).line([[108, -62], [108, -33]], 1.6).line([[152, -62], [152, -33]], 1.6)
  solid(p, NIGHT, curve([[-104, -60], [-100, -44], [-60, -38], [-20, -44], [-16, -60]], true, 4), 3, 2.1)
  p.line([[-322, -62], [-326, -50]], 1.6).line([[-322, -62], [-312, -50]], 1.6)
  solid(p, C.blue, [[-329, -50], [-309, -50], [-312, -32], [-326, -32]], 4, 1.9)
  p.shape(NIGHT, [[-346, -78], [214, -78], [214, -60], ...arch(AXLES[0], 40, 60, 43), [-346, -60]], 2.2)
  solid(p, paint, OPEN, 6, 2.6)
  p.inside(OPEN, () => p.fill(CREAM, rect(200, -230, 180, 24, 0), 0).fill(CREAM, rect(200, -140, 180, 8, 0), 0)).line(OPEN, 2.6, C.black, true)
  const glass: Path = [[234, -203], [294, -203], [310, -148], [234, -148]]
  p.fill('#7d9a9c', glass).inside(glass, who).line(glass, 2.2, C.black, true)
  p.shape('#93b7b8', [[300, -205], [312, -205], [327, -151], [317, -148]], 1.9)
  p.line([[228, -206], [228, -86], [316, -86], [316, -148]], 1.7).line([[238, -128], [254, -128]], 4, SILVER).line([[322, -124], [348, -122]], 1.7).line([[322, -114], [350, -112]], 1.7)
  p.shape('#fff0c0', oval(352, -92, 8, 12), 2.2).shape(NIGHT, rect(330, -58, 36, 14, 3), 2.2).shape('#ee9a3c', rect(346, -76, 12, 7, 2), 1.4)
  p.line(curve([[312, -196], [328, -204], [334, -194]]), 3).shape(NIGHT, rect(328, -196, 11, 26, 3), 1.9)
  // Boards, as high as the trunks need.
  for (const y of [-134, -114, -94]) solid(p, '#b07c4a', rect(-352, y, 560, 19, 1), 3, 2.1)
  for (let x = -346; x <= 200; x += 91) solid(p, '#8a5a32', rect(x, -142, 11, 70, 1), 3, 2)
  p.shape(C.red, rect(-356, -88, 9, 14, 2), 1.7)
  for (const x of AXLES) cap(p, x, -43, 31)
}

const BARK = '#6b4a34'
/** Yellow apricot: hardly a leaf, for those were picked off by hand three weeks ago; and in a net, for it has to last until the first day. */
const mai = (p: Print, x: number, foot: number, h: number, w: number, seed: number): void => {
  const [top, low] = [foot - h, foot - h * 0.36]
  const crown = curve([
    [x - w * 0.12, low], [x - w * 0.42, low - h * 0.1], [x - w * 0.5, low - h * 0.28], [x - w * 0.34, top + h * 0.12], [x - w * 0.07, top + 3],
    [x + w * 0.09, top + 3], [x + w * 0.36, top + h * 0.13], [x + w * 0.5, low - h * 0.26], [x + w * 0.4, low - h * 0.09], [x + w * 0.12, low],
  ], true)
  p.shape(BARK, limb([[x + 3, foot + 6, 6], [x - 4, foot - h * 0.2, 4.6], [x + 2, low - 4, 4]]), 2.1)
  solid(p, '#dcb848', crown, 7, 2.4)
  p.inside(crown, () => {
    for (const [dx, dy] of [[-0.36, 0.3], [-0.16, 0.5], [0.1, 0.54], [0.34, 0.28]] as const)
      p.line(curve([[x, low + 4], [x + dx * w * 0.5, low - dy * h * 0.5], [x + dx * w, low - dy * h]]), 3.2, BARK)
    for (let k = -8; k < 9; k++) for (const s of [-1, 1]) p.line([[x + k * 15 - s * h * 0.35, low + 6], [x + k * 15 + s * h * 0.35, top - 6]], 1.1, '#8f9a45')
    // The boldest have already come through it.
    const n = Math.round((w * h) / 760)
    for (let i = 0; i < n; i++) {
      const [a, d] = [i * 2.399 + seed, Math.sqrt((i + 0.4) / n)]
      const [cx, cy] = [x + Math.cos(a) * d * w * 0.43, (low + top) / 2 + Math.sin(a) * d * h * 0.29]
      if (i % 5 === 1) p.dot(cx, cy, 3.6, '#7f9f3f').dot(cx + 6, cy - 5, 3, '#a9bd3f')
      else bloom(p, cx, cy, 8.8, i % 3 ? '#fdc82c' : '#ffe488', '#c9601a', i)
    }
  })
  p.line(crown, 2.4, C.black, true).line(curve([[x - 7, top - 5], [x, top + 5], [x + 8, top - 6]]), 3)
  p.line([[x - w * 0.15, low + 1], [x + w * 0.15, low + 1]], 5).line([[x - w * 0.14, low + 1], [x + w * 0.14, low + 1]], 2.4, C.green)
}
/** Pink peach, which does not need a net: it grew up in this wind. */
const peach = (p: Print, x: number, y: number, rx: number, ry: number, seed: number): void => {
  for (const [dx, dy] of [[-0.62, 0.3], [-0.24, 0.5], [0.2, 0.5], [0.6, 0.3]] as const)
    p.shape(PEACH.wood, limb([[x + dx * 6, -118, 4.4], [x + dx * rx * 0.5, -152, 3.6], [x + dx * rx, y + ry * dy, 3]]), 1.9)
  // Tied up for the journey, like an umbrella.
  for (const y1 of [-150, -146]) p.line([[x - rx * 0.34, y1], [x + rx * 0.34, y1 - 1]], 1.8, C.red)
  for (const [dx, dy, a, l] of [[-0.74, -0.5, -0.9, 20], [-0.3, -0.84, -0.3, 22], [0.36, -0.8, 0.3, 20], [0.84, -0.34, 1, 18]] as const) twig(p, x + dx * rx, y + dy * ry, a, l)
  cloud(p, x, y, rx, ry, 26, 12, seed, 6)
}
const petals = (p: Print, all: readonly Pt[], colour: string): void => {
  for (const [x, y] of all) p.shape(colour, curve([[x - 5, y + 1], [x, y - 4], [x + 5.4, y - 1], [x + 1, y + 3.6]], true, 4), 1.2)
}
const woolly = (p: Print): void => {
  p.shape('#8a5a6a', curve([[-17, -4], [-18, -16], [-9, -25], [2, -26], [13, -22], [18, -12], [17, -3], [0, -7]], true), 2)
  p.shape('#a97a88', curve([[-18, -9], [0, -13], [18, -9], [18, -2], [0, -6], [-18, -2]], true), 1.8)
}
const mop = (colour: string) => (p: Print): void => void p.shape(colour, curve([[-15, 2], [-17, -10], [-8, -18], [6, -18], [15, -10], [6, -9], [-4, -4]], true), 1.8)
const truck = (p: Print): void => {
  petals(p, [[-352, -206], [-338, -160], [-356, -286], [-214, -330], [210, -262]], '#f6c93f')
  mai(p, -296, -128, 196, 98, 0.3)
  mai(p, -112, -128, 200, 96, 1.4)
  mai(p, 160, -128, 194, 88, 2.2)
  // He planted it the year she was born. It is only going to be rented out, he keeps telling himself.
  const COAT = '#7b8ea3'
  solid(p, '#5b5347', rect(-8, -150, 34, 30, 3), 4, 2.2)
  p.shape(BARK, curve([[22, -120], [18, -160], [24, -200], [20, -232], [30, -232], [35, -200], [30, -160], [35, -120]], true), 2.2)
  solid(p, COAT, curve([[-14, -128], [-18, -160], [-12, -188], [2, -198], [16, -194], [22, -176], [22, -128]], true), 5, 2.4)
  facing(p, 4, -212, { skin: TAN, top: woolly, brows: 'soft', eyes: 'shut', mouth: 'smile' }, { at: [4, 0], turn: 0.24 })
  sleeve(p, COAT, [[-6, -184, 7.4], [6, -160, 6.6], [32, -164, 5]], TAN)
  sleeve(p, blend(COAT, C.black, 0.1), [[14, -178, 6], [22, -186, 5.4], [36, -190, 4.8]], TAN)
  mai(p, 28, -196, 136, 122, 0.9)
  mai(p, -206, -128, 178, 92, 3.1)
  mai(p, 98, -128, 172, 74, 4.2)
  lorry(p, '#5b8a9c', () => {
    p.fill('#a5bdbb', [[234, -203], [262, -203], [242, -148], [234, -148]], 0)
    solid(p, C.ochre, curve([[238, -140], [244, -160], [262, -168], [280, -160], [286, -140]], true), 3, 2)
    profile(p, 264, -180, { skin: TAN, top: mop(C.black), eyes: 'shut', mouth: 'gape' }, -0.28, 0.9)
  })
  p.shape(CREAM, rect(-250, -128, 330, 42, 2), 2.3).text('MAI VÀNG AN NHƠN', -85, -105.6, 32, C.leaf)
}

const peachTruck = (p: Print): void => {
  petals(p, [[352, -214], [340, -166], [356, -290], [196, -326], [-206, -258]], PEACH.light)
  peach(p, 294, -248, 60, 62, 0.4)
  peach(p, 178, -256, 60, 60, 1.7)
  peach(p, -166, -248, 48, 60, 2.6)
  peach(p, -66, -254, 54, 62, 0.9)
  // The smallest of them has the umbrella. He has the rain.
  solid(p, '#8d9a78', curve([[62, -126], [60, -160], [68, -186], [82, -194], [96, -188], [104, -162], [104, -126]], true), 4, 2.4)
  p.at(80, -209, () => profile(p, 0, 0, gentleman), 0, -1, 1)
  p.at(24, 0, () => {
    p.line(curve([[0, -122], [-3, -150], [2, -176]]), 6).line(curve([[0, -122], [-3, -150], [2, -176]]), 3.4, PEACH.wood)
    cloud(p, 0, -186, 27, 24, 8, 8, 0.6, 3)
  })
  rod(p, [[54, -150], [38, -262]], 1.7, C.brown, 1.8)
  p.at(36, -256, () => {
    solid(p, '#6f9bb3', curve([[-58, 6], [-44, -24], [0, -44], [44, -24], [58, 6], [40, -1], [20, 6], [0, -1], [-20, 6], [-40, -1]], true, 5), 5, 2.4)
    p.lines([curve([[0, -44], [-22, -22], [-20, 5]]), curve([[0, -44], [22, -22], [20, 5]])], 1.6).line([[0, -44], [1, -52]], 3.4)
  }, -0.14)
  sleeve(p, '#8d9a78', [[74, -180, 7.2], [66, -160, 6.2], [53, -172, 4.8]], TAN)
  p.at(0, 0, () => lorry(p, '#8fa06c', () => {
    p.fill('#a5bdbb', [[234, -203], [262, -203], [242, -148], [234, -148]], 0)
    solid(p, '#b9786a', curve([[238, -140], [244, -160], [262, -168], [280, -160], [286, -140]], true), 3, 2)
    profile(p, 266, -181, { hair: '#4a4038', top: mop('#4a4038'), eyes: 'laugh', mouth: 'laugh' }, 0, 0.9)
  }), 0, -1, 1)
  for (const [x, y, s] of [[-190, -136, -1], [340, -136, 1], [-190, -80, -1], [340, -80, 1]] as const) p.line([[x, y], [x + s * 10, y - 5]], 2.6)
  const cloth: Path = [...curve([[-192, -138], [-60, -133], [90, -138], [230, -133], [342, -138]]), ...curve([[338, -80], [220, -85], [80, -79], [-70, -85], [-190, -79]])]
  solid(p, RED, cloth, 4, 2.4)
  p.text('ĐÀO VÀO NAM, MAI RA BẮC!', 75, -106, 39, GOLD)
}
const gentleman: Face = {
  skin: TAN, brows: 'soft', eyes: 'shut', mouth: 'smile',
  top: (p) => void p.shape('#c9a45c', curve([[-31, -6], [-10, -21], [0, -32], [12, -20], [32, -4], [10, -9], [-12, -9]], true, 4), 2).line(curve([[-16, -13], [0, -17], [16, -12]]), 1.2, C.brown),
}

const WHEELS: readonly Wheel[] = HUBS.map((x) => ({ x, r: 48 }))
const WINDOW: Lamp = { x: HERS.x, y: HERS.y, r: 100, strength: 1, colour: '#ffdf9a' }
const FRONT: Lamp = { x: 596, y: -98, r: 210, strength: 0.95, colour: '#ffeab8' }
/** Through the curtains comes only what they let through. */
const cloth = (x: number, y: number, r: number): Lamp => ({ x, y, r, strength: 0.34, colour: '#ffb45a' })
const DUSK: readonly Lamp[] = [
  WINDOW, FRONT, { x: -578, y: -134, r: 56, strength: 0.8, colour: '#ff5a3a' }, { x: 502, y: -206, r: 74, strength: 0.6, colour: '#ffdf9a' },
  cloth(-270, -262, 170), cloth(262, -262, 150), cloth(-120, -168, 200),
]
const big = (hers: (p: Print) => void, lamps: readonly Lamp[]): Figure => ({ w: 1220, h: 412, under: 6, sharp: 0.84, wheels: WHEELS, lamps, draw: bus(hers) })
const SMALLER: readonly Wheel[] = AXLES.map((x) => ({ x, r: 42 }))

export const coach: Company = {
  cuts: {
    coach0: big(asleep, DUSK), coach1: big(staring, [WINDOW, FRONT]), coach2: big(misted, [WINDOW, FRONT]),
    truck: { w: 744, h: 340, under: 6, wheels: SMALLER, lamps: [{ x: 366, y: -92, r: 120, strength: 0.7, colour: '#ffeab8' }], draw: truck },
    peachTruck: { w: 744, h: 340, under: 6, wheels: SMALLER.map(({ x, r }) => ({ x: -x, r })), lamps: [{ x: -366, y: -92, r: 120, strength: 0.7, colour: '#ffeab8' }], draw: peachTruck },
  },
}
