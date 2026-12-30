import { C, curve, oval, rect, Print, type Path, type Pt } from './ink.ts'

/** Drawn around the middle of the bike, level with the axles. Wheels are separate so they can turn. */
export interface BikeLook {
  jacket: string
  helmet: string
  trim: string
  /** The player's bike has the long rack, the basket and the dog. */
  loaded: boolean
  /** In the raincoat. The two numbers are two moments of the same gust. */
  wet?: 0 | 1
}

export const PLAYER: BikeLook = { jacket: C.red, helmet: C.yellow, trim: C.red, loaded: true }
export const STRANGER: BikeLook = { jacket: C.blue, helmet: C.white, trim: C.yellow, loaded: false }

/** The same hand as the player's picture, so that nothing but the coat moves when one print takes the place of another. */
export const steady = (p: Print): Print => new Print(p.g, p.g.getTransform().a, 60)

export function wheel(p: Print): void {
  p.shape(C.dark, oval(0, 0, 28), 2.4).shape(C.paper, oval(0, 0, 20.5), 1.8)
  for (let i = 0; i < 9; i++) p.line([[0, 0], [Math.cos(i * 0.698) * 20, Math.sin(i * 0.698) * 20]], 1.2)
  p.shape(C.grey, oval(0, 0, 5.4), 1.8)
}

export function bike(p: Print, look: BikeLook, empty = false): void {
  const back = look.loaded ? -140 : -78
  // Rack: a plank on a frame, the way delivery riders build them.
  p.line([[back + 24, -56], [-62, -2]], 3).line([[back + 40, -56], [-62, -2]], 2).line([[-30, -54], [-34, -10]], 3)
  p.shape(C.dark, rect(-84, -26, 14, 10, 1), 1.4)
  p.shape(C.brown, rect(back, -61, -9 - back, 6.4, 1.4), 2.2)
  if (look.loaded) p.shape(C.brown, rect(back - 2, -70, 4.6, 13, 1), 1.8)
  p.shape(C.white, rect(back + 4, -46, 17, 11, 1), 1.4).text('TẾT', back + 12.6, -40, 7.4, C.black)
  // Back fender, exhaust, engine.
  p.shape(look.trim, curve([[-97, -18], [-88, -34], [-66, -42], [-40, -38], [-26, -20], [-32, -18], [-44, -30], [-64, -34], [-82, -28], [-91, -15]], true), 2.1)
  p.line(curve([[6, 12], [-14, 17], [-40, 13]]), 4, C.dark).shape(C.grey, curve([[-38, 8], [-92, 4], [-94, 13], [-38, 19]], true), 1.9)
  p.shape(C.grey, curve([[-20, -8], [-4, -16], [18, -12], [24, 4], [12, 17], [-12, 16], [-22, 6]], true), 2.2).line(oval(0, 2, 8), 1.7, C.black, true)
  for (const y of [-7, -2, 3]) p.line([[13, y - 3], [23, y - 1]], 1.3)
  // Frame and leg shield.
  p.shape(look.trim, curve([[-24, -48], [-10, -50], [14, -30], [30, -26], [46, -58], [54, -58], [40, -14], [20, -12], [-4, -18], [-24, -32]], true), 2.3)
  p.line([[55, -74], [63, 0]], 6, C.grey).line([[52, -74], [59.6, 0]], 1.7).line([[58, -74], [66, 0]], 1.7)
  p.shape(look.trim, curve([[35, -20], [46, -36], [64, -39], [84, -30], [94, -12], [88, -10], [78, -24], [62, -32], [48, -28], [40, -16]], true), 2.1)
  p.shape(C.white, curve([[50, -72], [60, -64], [55, -38], [42, -8], [28, 4], [23, -2], [35, -18], [45, -46]], true), 2.3)
  p.shape(C.dark, curve([[-26, -52], [-22, -57], [8, -56], [34, -52], [36, -47], [12, -45], [-20, -45]], true), 2)
  if (look.loaded) {
    // The front basket.
    p.shape(C.paper, [[65, -67], [99, -67], [96, -43], [68, -43]], 2.2)
    for (let i = 1; i < 6; i++) p.line([[65 + i * 5.7, -67], [68 + i * 4.7, -43]], 1)
    for (const y of [-61, -55, -49]) p.line([[66 + (y + 67) * 0.1, y], [98 - (y + 67) * 0.1, y]], 1)
  }
  p.shape(C.yellow, oval(64, -74, 7, 8), 2).line(curve([[46, -82], [54, -80], [60, -84]]), 4)
  p.line([[54, -82], [60, -108]], 1.7).shape(C.sky, oval(61, -112, 5.4, 4.6), 1.6)

  // Everybody is inside. This time the stand is meant to be down.
  if (empty) return void p.line([[-2, 10], [-17, 27]], 4.6).line([[-2, 10], [-16, 25]], 1.8, C.grey)
  if (look.wet !== undefined) return poncho(p, look, look.wet)
  // The rider.
  p.shape(look.jacket, curve([[-7, -57], [-9, -80], [-1, -108], [14, -118], [27, -112], [31, -96], [28, -74], [25, -55], [8, -53]], true), 2.5)
  p.shape(C.blue, curve([[-6, -60], [16, -62], [40, -56], [47, -46], [38, -24], [30, -7], [18, -9], [26, -28], [28, -42], [4, -44], [-8, -48]], true), 2.3)
  p.line(curve([[27, -43], [34, -46], [38, -51]]), 1.4).shape(C.dark, curve([[17, -9], [30, -7], [40, -3], [38, 1], [18, 0]], true, 4), 1.8)
  p.line([[-6, -58], [27, -55]], 1.6).line(curve([[10, -114], [15, -92], [13, -62]]), 1.3)
  if (look.loaded) {
    // Vàng, who rides up front and approves of everything.
    p.shape(C.ochre, curve([[34, -64], [34, -84], [42, -90], [52, -84], [52, -64]], true), 2)
    p.shape(C.ochre, curve([[35, -101], [44, -106], [53, -102], [64, -97], [63, -91], [52, -89], [42, -88], [35, -93]], true), 2.1)
    p.shape(C.white, curve([[52, -97], [64, -96], [63, -91], [53, -90]], true, 4), 1.1).dot(63.4, -96, 2).dot(49, -99, 1.5)
    p.shape(C.red, curve([[56, -90], [59, -85], [62, -90]], false, 4), 1.1).line(curve([[37, -87], [44, -84], [52, -86]]), 3, C.red)
  }
  p.shape(look.jacket, curve([[9, -111], [21, -110], [30, -92], [55, -86], [56, -78], [26, -80], [14, -92]], true), 2.3)
  p.shape(C.skin, oval(58, -81, 4.6, 4), 1.6)
  p.shape(C.skin, rect(10, -124, 11, 12, 3), 1.6)
  p.shape(C.skin, curve([[6, -141], [30, -143], [34, -135], [36, -131], [32, -128], [29, -120], [18, -117], [8, -124]], true), 2.1)
  p.dot(28, -135, 1.6).line(curve([[24, -139], [27, -140.6], [31, -139]]), 1.4).line(curve([[24, -125], [28, -123.4], [31, -126]]), 1.5).fill(C.pink, oval(22.5, -128, 3.2, 2.6), 0)
  p.shape(look.helmet, curve([[1, -134], [0, -146], [9, -157], [22, -158], [33, -150], [36, -140], [22, -141], [8, -136]], true), 2.5)
  p.line(curve([[8, -156], [13, -148], [12, -138]]), 2.8, look.trim).line([[35, -140], [44, -138]], 3).line(curve([[10, -136], [13, -124], [21, -117]]), 1.5)
}

const PLASTIC = '#a92d27'
/** Its inside, and the light that runs down a fold. */
const LINING = '#74211e'
const GLOSS = '#d9705c'
const STRIPE = '#efe7d0'
/** The hem in two moments: the back half with its tail under the rack, then the front half over the knee. Between them it is open, for the arm. */
const HEMS: readonly (readonly [back: Path, front: Path])[] = [
  [[[-27, -59], [-41, -52], [-34, -45], [-21, -46], [-8, -40], [3, -42], [11, -40]], [[21, -40], [32, -43], [42, -38], [49, -47]]],
  [[[-22, -53], [-33, -40], [-27, -35], [-15, -42], [-3, -44], [4, -40], [8, -43]], [[26, -44], [34, -38], [43, -42], [50, -51]]],
]
/**
 * The bat-wing raincoat: two metres of plastic for the price of an iced coffee. It goes over everything, the helmet goes over it, and whoever
 * sits in front looks out at the neck like a second head.
 */
function poncho(p: Print, look: BikeLook, blown: 0 | 1): void {
  const [back, front] = HEMS[blown]!
  // The half on the other side of the bike, then a leg.
  p.shape(LINING, curve([[-6, -60], [-14, -47], [0, -46], [14, -44], [28, -46], [44, -43], [50, -60]], true), 1.8)
  p.shape(C.blue, curve([[-6, -60], [16, -62], [40, -56], [47, -46], [38, -24], [30, -7], [18, -9], [26, -28], [28, -42], [4, -44], [-8, -48]], true), 2.3)
  p.shape(C.dark, curve([[17, -9], [30, -7], [40, -3], [38, 1], [18, 0]], true, 4), 1.8)
  const coat = [
    ...curve([[4, -124], [-4, -111], [-10, -90], [-12, -64], ...back]), [15.4, -61] as Pt,
    ...curve([...front, [54, -62], [59, -78], [59, -89], [50, -90], [38, -92], [32, -108], [24, -120]]),
  ]
  p.fill(PLASTIC, coat)
  /** From the shoulder down to a place on the hem. */
  const fold = (x: number, y: number, [a, b]: Pt, bend: number): Pt[] => curve([[x, y], [x + (a - x) * 0.45 + bend, y + (b - y) * 0.5], [a, b]])
  const folds = [fold(3, -108, back[3]!, 5), fold(11, -110, back[5]!, -2), fold(23, -102, front[1]!, 2), fold(50, -84, front[2]!, -3)]
  p.inside(coat, () => {
    // Each fold is dark on its right side, and has a gleam on its left.
    for (const f of folds) p.fill(LINING, [...f, ...[...f].reverse().map(([x, y], i): Pt => [x + 7 * (1 - i / f.length), y])], 0)
    for (const f of folds) p.line(f.slice(3).map(([x, y]): Pt => [x - 4.4, y - 2]), 2, GLOSS)
    for (const h of [back.slice(1), front]) {
      const band = curve(h.map(([x, y]): Pt => [x + (14 - x) * 0.08, y + (-108 - y) * 0.13]))
      p.line(band, 8).line(band, 5, STRIPE)
    }
    p.lines(folds, 1.5)
  })
  p.line(coat, 2.5, C.black, true).dot(15.4, -64.4, 1.9)
  // Vàng, with the second neck all to himself.
  p.shape(PLASTIC, curve([[32, -102], [32, -91], [40, -83.6], [53, -82], [62, -87], [61, -92], [50, -88], [40, -90], [36, -98]], true), 1.9)
  p.shape(C.ochre, curve([[35, -101], [44, -106], [53, -102], [64, -97], [63, -91], [52, -89], [42, -88], [35, -93]], true), 2.1)
  p.shape(C.white, curve([[52, -97], [64, -96], [63, -91], [53, -90]], true, 4), 1.1).dot(63.4, -96, 2).dot(49, -99, 1.5)
  p.shape(C.pink, curve([[55.4, -90], [58.6, -84.4], [62, -90]], false, 4), 1.1)
  p.shape(C.skin, curve([[6, -141], [30, -143], [34, -135], [36, -131], [32, -128], [29, -120], [18, -117], [8, -124]], true), 2.1)
  p.dot(28, -135, 1.6).line(curve([[24, -139], [27, -140.6], [31, -139]]), 1.4)
    .line(curve([[24, -125], [28, -123.4], [31, -126]]), 1.5).fill(C.pink, oval(22.5, -128, 3.2, 2.6), 0)
  // The hood, under the helmet and round the chin.
  p.shape(PLASTIC, curve([[2, -140], [-3, -128], [0, -118], [10, -112], [24, -111], [32, -114], [29, -119], [19, -117.6], [12, -123], [11, -140]], true), 2.2)
  p.line(curve([[4, -132], [3, -122], [10, -116]]), 1.8, GLOSS)
  p.shape(look.helmet, curve([[1, -134], [0, -146], [9, -157], [22, -158], [33, -150], [36, -140], [22, -141], [8, -136]], true), 2.5)
  p.line(curve([[8, -156], [13, -148], [12, -138]]), 2.8, look.trim).line([[35, -140], [44, -138]], 3).line(curve([[8, -136], [12, -122], [24, -115]]), 1.5)
}

/** The near side of the basket again, to go over whatever is sitting in it. */
export function basketFront(p: Print): void {
  p.line([[65, -67], [99, -67], [96, -43], [68, -43]], 2.2, C.black, true)
  for (let i = 1; i < 6; i++) p.line([[65 + i * 5.7, -67], [68 + i * 4.7, -43]], 1.2)
  for (const y of [-61, -55, -49]) p.line([[66 + (y + 67) * 0.1, y], [98 - (y + 67) * 0.1, y]], 1.2)
}

/** The dog's ears, drawn apart so they can flap. */
export function ear(p: Print): void {
  p.shape(C.brown, curve([[0, 0], [-9, -2.6], [-13, 2], [-8, 5.6], [0, 4]], true, 5), 1.7)
}

export function duck(p: Print): void {
  p.line([[-1, 0], [-1, 7]], 1.6, C.ochre).line([[4, 0], [5, 7]], 1.6, C.ochre)
  p.shape(C.white, curve([[-17, -9], [-10, -4], [8, -7], [11, -20], [17, -23], [22, -19], [20, -12], [16, 0], [4, 4], [-10, 2]], true), 1.9)
  p.shape(C.yellow, curve([[21, -20], [30, -17.4], [21, -15.4]], true, 4), 1.2).dot(17.6, -18.6, 1.3).line(curve([[-8, -3], [0, 0], [7, -3]]), 1.3)
}

/** The boy with the flute on his buffalo: the most loved of all Đông Hồ prints. */
export function buffalo(p: Print): void {
  for (const x of [-46, -30, 26, 42]) p.shape(C.dark, [[x - 5, -30], [x + 6, -30], [x + 4, 0], [x - 4, 0]], 1.8)
  p.line(curve([[-60, -62], [-70, -48], [-68, -28]]), 2.6).shape(C.dark, oval(-68, -25, 3, 5), 1.2)
  p.shape(C.dark, curve([[-62, -60], [-40, -72], [0, -70], [34, -72], [54, -62], [56, -40], [44, -26], [0, -22], [-44, -26], [-62, -40]], true), 2.6)
  p.swirl(-32, -47, 13, C.paper, 1.8)
  p.shape(C.dark, curve([[46, -64], [62, -72], [82, -62], [90, -44], [84, -36], [70, -40], [52, -46]], true), 2.4)
  p.shape(C.paper, curve([[62, -70], [54, -86], [38, -90], [50, -80], [56, -68]], true), 1.8).shape(C.paper, curve([[70, -70], [74, -88], [64, -98], [82, -88], [78, -66]], true), 1.8)
  p.dot(74, -57, 2.4, C.paper).dot(74.6, -57, 1.2).line(curve([[80, -42], [85, -42], [88, -45]]), 1.4, C.paper)
  p.lines([curve([[-14, -28], [0, -32], [16, -28]]), curve([[24, -60], [32, -50], [30, -38]])], 1.4, C.paper)
  // The boy.
  p.shape(C.red, curve([[-12, -72], [-10, -96], [2, -104], [14, -96], [16, -72]], true), 2.2).shape(C.skin, curve([[0, -74], [20, -72], [24, -52], [16, -50], [12, -62], [-2, -64]], true), 1.8)
  p.shape(C.skin, oval(3, -115, 11.4, 12), 2).shape(C.black, curve([[-8, -118], [-4, -128], [6, -129], [13, -121], [4, -122]], true, 4), 1.2)
  p.dot(9, -115, 1.3).line([[8, -107], [42, -101]], 3.6).line([[8, -107], [42, -101]], 2, C.yellow)
  p.line([[6, -92], [20, -103]], 7).line([[6, -92], [20, -103]], 4.4, C.red).shape(C.skin, oval(21, -104, 3.4), 1.3)
}

/** Aunt Ba from next door, who keeps whatever you leave behind. */
export function neighbour(p: Print): void {
  p.shape(C.red, [[-17, -32], [17, -32], [21, 0], [14, 0], [11, -22], [-11, -22], [-14, 0], [-21, 0]], 1.9)
  p.shape(C.dark, curve([[-12, -44], [12, -44], [30, -36], [32, -4], [22, -4], [20, -24], [-12, -28]], true), 2)
  p.shape(C.green, curve([[-15, -40], [-15, -74], [0, -84], [14, -74], [16, -40]], true), 2.3)
  for (const [x, y] of [[-7, -66], [5, -58], [-5, -50], [8, -70]] as Pt[]) p.blossom(x, y, 3, C.yellow)
  p.line([[12, -70], [26, -58], [36, -72]], 8.4).line([[12, -70], [26, -58], [36, -72]], 5.6, C.green).shape(C.skin, oval(38, -75, 4), 1.4)
  p.shape(C.skin, oval(0, -95, 11.6, 12.4), 2)
  p.lines([curve([[2, -96], [4, -97.6], [6, -96]]), curve([[0, -89], [4, -87], [7, -90]])], 1.4)
  p.shape(C.ochre, [[-30, -98], [1, -120], [32, -98], [1, -101]], 2.2).lines([[[-14, -104], [1, -118]], [[16, -104], [1, -118]]], 0.9)
}
