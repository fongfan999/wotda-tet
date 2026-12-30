import { WEAR } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { wheel } from '../art/people.ts'
import type { Lamp } from '../lands/land.ts'
import type { Company, Figure } from './cast.ts'

/**
 * The woman ahead. She points at every pothole from Saigon to the front yard, and nobody understands a word of it. At home she takes everything
 * off, piece by piece, and there is your little sister.
 */

// What the police use as well ---------------------------------------------------------------------

type Joint = readonly [x: number, y: number, r: number]

/** The outline of an arm, a leg, a sleeve: as thick as it says at every joint, round where it begins, and at its end too if it has a `tip`. */
export function limb(joints: readonly Joint[], tip = false): Pt[] {
  const mid = curve(joints.map(([x, y]): Pt => [x, y]), false, 5)
  const thick = curve(joints.map(([, , r], i): Pt => [i * 10, r]), false, 5)
  const along = (i: number): Pt => {
    const [a, b] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  }
  /** `a` turns once round the joint: 0 is its left side, a quarter is ahead, a half is its right side. */
  const round = (i: number, a: number, flat = 1): Pt => {
    const [[x, y], [dx, dy], r] = [mid[i]!, along(i), thick[i]![1]]
    const [c, s] = [Math.cos(a * Math.PI * 2) * r, Math.sin(a * Math.PI * 2) * r * flat]
    return [x + dy * c + dx * s, y - dx * c + dy * s]
  }
  const last = mid.length - 1
  const all = mid.map((_, i) => i)
  return [
    ...all.map((i) => round(i, 0)), ...(tip ? [0.1, 0.18, 0.25, 0.32, 0.4].map((a) => round(last, a)) : []),
    ...all.reverse().map((i) => round(i, 0.5)), ...[0.6, 0.68, 0.75, 0.82, 0.9].map((a) => round(0, a, 0.7)),
  ]
}

/** A colour, a dash of its own shade down the right side, then the line. */
export function solid(p: Print, colour: string, shape: Path, by = 4, width = 2.3): void {
  p.fill(blend(colour, C.black, 0.24), shape)
  p.inside(shape, () => p.fill(colour, shape.map(([x, y]): Pt => [x - by, y - by * 0.35]), 0))
  p.line(shape, width, C.black, true)
}

/** An open hand, fingers up, its origin at the wrist. */
export function palm(p: Print, x: number, y: number, turn: number, colour: string = C.skin, size = 1): void {
  p.at(x, y, () => {
    const fingers: Path[] = [[[-2.6, -5], [-6.2, -12.4]], [[-0.8, -6], [-1.8, -14.6]], [[1.2, -6], [2.8, -14.2]], [[3, -5], [6.8, -11.6]], [[-3, -3], [-8.8, -5.4]]]
    for (const f of fingers) p.line([f[0]!, f[1]!, f[1]!], 6.2)
    p.shape(colour, oval(0, -3.6, 5, 5.4), 1.7)
    for (const f of fingers) p.line([f[0]!, f[1]!, f[1]!], 3.7, colour)
    p.fill(colour, oval(0, -4, 4, 4.2), 0)
  }, turn, size)
}

// What she wears ----------------------------------------------------------------------------------

/** The big flowers of her jacket. No black in them, or there would be nothing else to see. */
function flower(p: Print, x: number, y: number, r: number, turn = 0): void {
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
  p.inside(on, () => all.forEach(([x, y, r], i) => flower(p, x, y, r, i * 1.3)))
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
const ahead = (p: Print): void => {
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

/** The same, looking you in the face. It does not help. */
const facing = (p: Print): void => {
  flowered(p, curve([[-16, 5], [-30, -6], [-37, -26], [-33, -46], [-18, -60], [0, -64], [18, -60], [33, -46], [37, -26], [30, -6], [16, 5], [0, 8]], true),
    [[-29, -36, 8], [-24, -6, 7], [28, -42, 7.5], [31, -14, 7.5], [-4, -62, 7]], 5)
  const face = curve([[-17, 0], [-26, -18], [-26, -38], [-15, -51], [0, -55], [15, -51], [26, -38], [26, -18], [17, 0]], true)
  p.shape(WEAR.night, face, 1.8).line(curve([[-19, 0], [-28, -18], [-28, -39], [-16, -53], [0, -57], [16, -53], [28, -39], [28, -18], [19, 0]]), 1.5, WEAR.peach)
  p.shape(WEAR.helmet, curve([[-25, -34], [-22, -46], [0, -52], [22, -46], [25, -34], [0, -36]], true), 1.8)
  p.shape(WEAR.cap, curve([[-20, -45], [-10, -53], [0, -55], [10, -53], [20, -45], [28, -40], [26, -36], [12, -41], [0, -42.4], [-12, -41], [-26, -36], [-28, -40]], true), 2)
    .line(curve([[-20, -45], [0, -48], [20, -45]]), 1.4)
  const mask = curve([[-24, -24], [-10, -25], [0, -29], [10, -25], [24, -24], [23, -10], [15, 3], [5, 13], [-5, 13], [-15, 3], [-23, -10]], true)
  dotted(p, WEAR.cream, mask, WEAR.heart, 1.9, 8.4, 2.1)
  p.line(curve([[0, -21], [1, -8], [0, 5]]), 1.2)
  for (const s of [-1, 1]) p.fill(WEAR.glass, curve([[s * 1.5, -32], [s * 8, -36], [s * 21, -35], [s * 25, -29], [s * 21, -20], [s * 10, -17], [s * 3, -23]], true), 0)
  for (const x of [-17, 7]) p.line([[x + 4, -32.4], [x, -24]], 2.2, C.white).line([[x + 8, -32], [x + 5, -26]], 1.3, C.white)
}

// The scooter -------------------------------------------------------------------------------------

/** A small helmet with ears, strapped to the rail behind the seat. There is nobody in it. */
const small = (p: Print): void => {
  for (const x of [-8, 7]) p.shape(C.sky, oval(x, -13, 4.6), 1.7).dot(x, -13, 2, C.pink)
  p.shape(C.sky, curve([[-13, 1], [-13.4, -7], [-7, -14], [2, -15], [10, -10], [14, -2], [14, 1]], true), 2.1)
  for (const [x, y] of [[-6, -6], [2, -10], [7, -4]] as const) p.dot(x, y, 1.6, C.white)
  p.line([[-12, -0.6], [13, -0.6]], 1.5)
}

const scooter = (p: Print, { lit = false, open = false }: { lit?: boolean; open?: boolean } = {}): void => {
  // Engine, exhaust, fork.
  p.shape(C.grey, curve([[-78, -34], [-52, -40], [-30, -32], [-28, -18], [-44, -12], [-70, -17]], true), 2)
  p.shape(C.dark, curve([[-40, -22], [-60, -26], [-88, -29], [-95, -22], [-90, -14], [-60, -12], [-40, -13]], true), 2.1).line([[-84, -23], [-52, -20]], 2.4, C.grey)
  p.line([[50, -66], [62, -25]], 8).line([[50, -66], [62, -25]], 4.4, C.grey).shape(C.grey, oval(62, -25, 7), 1.8)
  // The rail, and what is tied to it.
  const rail = curve([[-66, -76], [-82, -80], [-100, -78], [-92, -68]])
  p.line(rail, 3.6).line(rail, 1.3, C.grey)
  p.at(-89, -80, () => small(p), -0.1)
  // The tail over the back wheel, the floor, the shield, all of one sheet.
  solid(p, WEAR.scooter, curve([[36, -44], [44, -53], [58, -58], [74, -54], [86, -42], [91, -29], [84, -31], [75, -42], [62, -47], [50, -43], [42, -33]], true), 3, 2.1)
  solid(p, WEAR.scooter, curve([
    [-93, -63], [-84, -72], [-50, -75], [-12, -73], [-4, -62], [-7, -42], [2, -28], [22, -28], [31, -38], [37, -62], [40, -86], [46, -97],
    [57, -94], [63, -80], [63, -64], [54, -46], [42, -28], [28, -19], [-24, -18], [-34, -30], [-46, -44], [-68, -51], [-86, -53],
  ], true), 5, 2.4)
  p.line(curve([[-86, -61], [-60, -62], [-34, -56], [-16, -42]]), 1.5).line(curve([[38, -46], [48, -58], [53, -76], [50, -92]]), 1.4)
  // Lamps: she uses these a great deal.
  p.shape('#ff9d2e', curve([[-95, -62], [-88, -67], [-82, -63], [-88, -57]], true, 4), 1.5).shape(C.red, curve([[-88, -57], [-82, -62], [-76, -58], [-84, -53]], true, 4), 1.3)
  if (lit) p.glow(68, -62, 30, '#ffe9a8', 0.9)
  p.shape(lit ? '#fff3b8' : C.white, curve([[62, -72], [69, -69], [71, -61], [67, -54], [61, -55]], true, 4), 1.8).shape('#ff9d2e', oval(57, -52, 3.2, 3.8), 1.4)
  p.shape(C.white, rect(-103, -52, 16, 10, 1), 1.4).text('TẾT', -95, -46.6, 6.6)
  // The seat is as long as a bench.
  const seat = curve([[-82, -74], [-74, -83], [-44, -81], [-16, -83], [2, -81], [5, -73], [-20, -71], [-60, -71], [-80, -70]], true)
  if (!open) return solid(p, WEAR.seat, seat, 3, 2.1)
  // Under it there is room for the whole world, and most of it is in there.
  p.shape(C.dark, curve([[-82, -73], [-40, -78], [2, -74], [0, -67], [-40, -65], [-80, -67]], true, 4), 2)
  p.shape(C.green, rect(-34, -102, 13, 32, 3), 1.9).shape(C.white, rect(-34.6, -109, 14.2, 10, 2.4), 1.9).line([[-33, -92], [-22, -92]], 2.4, C.white)
  p.at(-54, -72, () => {
    // A windmill, for somebody of seven.
    p.line([[0, 0], [-5, -30]], 3)
    for (const [i, c] of [C.red, C.yellow, C.sky, C.pink].entries()) p.at(-5, -31, () => p.shape(c, [[0, 0], [2, -15], [12, -11]], 1.5), 0.3 + (i * Math.PI) / 2)
    p.dot(-5, -31, 2)
  })
  p.shape(C.yellow, curve([[-20, -70], [-20, -80], [-10, -85], [0, -79], [1, -70]], true), 1.9).line(curve([[-17, -76], [-9, -80], [-2, -75]]), 1.3)
  // The front of the trunk, and the seat standing up.
  p.fill(WEAR.scooter, curve([[-84, -70], [-40, -72], [0, -70], [-2, -62], [-40, -60], [-84, -62]], true, 4), 0).line(curve([[-84, -70], [-40, -72], [0, -70]]), 2.2)
  p.at(2, -71, () => {
    const up = (path: Path): Pt[] => path.map(([x, y]) => [x - 4, y + 72])
    p.shape(C.dark, up(curve([[-80, -73], [-40, -68], [2, -72], [-2, -65], [-40, -62], [-76, -66]], true, 4)), 1.9)
    solid(p, WEAR.seat, up(seat), 3, 2.1)
  }, 1.48, 0.86)
}

// On the road -------------------------------------------------------------------------------------

/** A sock with a room of its own for the big toe, in a sandal. */
const foot = (p: Print, x: number, y: number): void => void p.at(x, y, () => {
  p.shape(WEAR.cream, curve([[-8, -16], [3, -16], [6, -9], [16, -7], [20, -4], [18, -1], [-8, -1]], true, 5), 1.8)
  p.line([[14, -4.6], [20, -3.4]], 1.3).line([[-9, 0.6], [20, 0.6]], 3.6, C.brick).line(curve([[3, -0.6], [7, -8.6], [12, -0.6]]), 2.4, C.brick)
})

/** What hangs on the hook. Nobody goes home without spring onions. */
const bag = (p: Print): void => {
  for (const [x, y, d] of [[-14, -46, 0], [-20, -38, 3], [-8, -50, 5]] as const) {
    const onion = curve([[2, -24], [x * 0.4, y * 0.8 + d], [x, y]])
    p.line(onion, 4.6).line(onion, 2.4, C.green)
  }
  p.line(curve([[-7, -25], [0, -37], [8, -25]]), 1.8)
  const sack = curve([[-8, -26], [-2, -23], [9, -26], [13, -12], [10, -1], [-8, 0], [-13, -11]], true)
  solid(p, C.white, sack, 3, 1.9)
  p.inside(sack, () => p.fill(C.red, rect(-16, -17, 34, 3, 0), 0).fill(C.red, rect(-16, -11, 34, 3, 0), 0))
}

/** A kumquat tree for the New Year, in full fruit. It stands between her feet and sees the road before she does. */
const tree = (p: Print, cold = false): void => {
  p.line([[23, -58], [30, -84], [53, -112]], 5.4).line([[23, -58], [30, -84], [53, -112]], 2.6, C.brown)
  p.at(63, -139, () => {
    const crown = Array.from({ length: 22 }, (_, i): Pt => {
      const a = (i / 22) * Math.PI * 2
      const r = i % 2 ? 27.6 : 32
      return [Math.cos(a) * r * (1 + Math.sin(a) * 0.14), Math.sin(a) * r * 1.02]
    })
    solid(p, C.green, curve(crown, true, 4), 5, 2.4)
    for (let i = 0; i < 22; i++) {
      const [a, d] = [i * 2.4, 5 + 5 * Math.sqrt(i)]
      const [x, y] = [Math.cos(a) * d, Math.sin(a) * d]
      p.line(curve([[x - 3, y + 1], [x, y - 1.8], [x + 3.6, y]]), 1.2, i % 3 ? C.leaf : C.black)
    }
    for (let i = 0; i < 14; i++) {
      const [a, d] = [i * 2.399 + 0.7, 6.9 * Math.sqrt(i + 0.35)]
      p.shape(i % 3 ? C.yellow : '#e88b2c', oval(Math.cos(a) * d, Math.sin(a) * d, 4.9), 1.5)
    }
    for (const [x, y] of [[23, 14], [-12, 22]] as const) p.line([[x, y - 5], [x, y]], 1.2).shape(C.red, rect(x - 4, y, 8, 11, 1), 1.5).dot(x, y + 5, 1.7, C.yellow)
    if (!cold) return
    // It is cold up here, and she knits.
    p.at(2, -24, () => {
      p.shape(WEAR.glove, oval(0, -21, 5.6, 5.2), 1.8)
      solid(p, WEAR.glove, curve([[-19, 0], [-17, -11], [-8, -18], [0, -19.6], [8, -18], [17, -11], [19, 0]], true), 3, 2.1)
      p.shape(WEAR.cream, curve([[-21, 2], [-20, -4], [0, -7], [20, -4], [21, 2], [20, 6], [0, 2.6], [-20, 6]], true), 1.9)
      p.lines([-13, -5, 4, 12].map((x): Path => [[x, -4], [x, 2.6]]), 1.2)
    }, 0.12)
  }, -0.1)
}
const pot = (p: Print): void => {
  p.shape(C.white, [[8, -66], [40, -66], [39, -60], [35, -29], [13, -29], [9, -60]], 2.2).line([[9, -60], [39, -60]], 1.5)
  p.line(curve([[12, -49], [18, -55], [23, -48], [29, -54], [36, -48]]), 2.2, C.blue).line(curve([[14, -40], [20, -44], [25, -39], [31, -43], [35, -40]]), 1.5, C.blue)
}

interface Ride { tree?: boolean; cold?: boolean; round?: boolean; /** On the way back to work, by daylight. */ away?: boolean }
export const ride = ({ tree: potted, cold, round, away }: Ride) => (p: Print): void => {
  scooter(p, { lit: cold && !away })
  if (away) {
    // Nobody gets away from there with nothing.
    const sack = curve([[-99, -75], [-46, -74], [-41, -90], [-47, -106], [-96, -107], [-103, -91]], true, 4)
    solid(p, C.white, sack, 4, 2.2)
    p.inside(sack, () => p.fill(C.red, rect(-95, -110, 5, 40, 0), 0).fill(C.red, rect(-54, -110, 5, 40, 0), 0))
    // She rides to the left, and there one has to be able to read it.
    p.at(-72, -90, () => p.text('GẠO', 0, 0, 17, C.leaf), 0, -1, 1)
    p.at(-72, -106, () => {
      for (const [x, y] of [[-14, -5], [-5, -6], [4, -6], [13, -5], [-9, -11], [0, -12], [8, -11]] as const) p.shape('#ecc9a2', oval(x, y, 5, 5.8), 1.5)
      p.shape(C.ochre, curve([[-22, -5], [22, -5], [17, 5], [-17, 5]], true, 3), 1.9).line([[-20, -1], [20, -1]], 1.2)
    })
    p.line(curve([[-90, -75], [-88, -108], [-72, -124], [-56, -108], [-54, -75]]), 3.2).line(curve([[-90, -75], [-88, -108], [-72, -124], [-56, -108], [-54, -75]]), 1.6, C.red)
  }
  // The far sleeve.
  p.shape(WEAR.night, curve([[0, -112], [30, -113], [60, -109], [76, -100], [78, -84], [66, -80], [40, -92], [4, -92]], true), 2)
  foot(p, 22, -29)
  if (potted) {
    tree(p, cold)
    pot(p)
  }
  foot(p, 12, -27)
  // A wrap skirt over whatever she has on under it.
  const skirt = potted
    ? curve([[-40, -76], [-26, -88], [-2, -88], [10, -78], [12, -64], [9, -50], [15, -39], [2, -36], [-8, -39], [-21, -34], [-12, -47], [-17, -62], [-32, -70]], true)
    : curve([[-40, -76], [-26, -88], [4, -89], [25, -80], [33, -67], [32, -50], [36, -39], [20, -36], [6, -39], [-14, -33], [-4, -47], [-12, -62], [-32, -70]], true)
  dotted(p, WEAR.skirt, skirt, WEAR.cream, 2.1, 9.6, 2.4)
  if (!potted) p.line(curve([[26, -78], [12, -64], [9, -50], [14, -38]]), 1.7).at(39, -41, () => bag(p))
  if (cold) {
    flowered(p, curve([[-40, -84], [0, -84], [12, -80], [6, -70], [-20, -67], [-52, -68], [-66, -74], [-54, -78]], true), [[-46, -74, 6], [-18, -74, 7], [2, -78, 5]])
    padded(p, [[-20, -82, 36, 9.6], [-18, -95, 34, 9.6, 0.04], [-13, -107, 29, 9.4, 0.08]])
  } else {
    // Her blouse shows down the back, where the jacket is open: she has put it on the wrong way round.
    p.shape(C.white, curve([[-20, -116], [-38, -110], [-52, -94], [-50, -78], [-20, -76]], true), 2.1)
    for (const [a, b] of [[-36, -38], [-43, -45]] as const) p.line(curve([[a + 8, -108], [a, -94], [b, -79]]), 1.5, C.red)
    flowered(p, curve([
      [-18, -120], [-4, -118], [12, -106], [17, -90], [8, -78], [-14, -73], [-34, -75], [-50, -71], [-70, -78], [-56, -82], [-66, -93], [-46, -91], [-32, -96], [-24, -110],
    ], true), [[-24, -89, 9], [-8, -88, 6], [-50, -82, 5.4]], 5)
  }
  const sleeve = curve([
    [-22, -110], [-8, -119], [16, -114], [42, -109], [62, -106], [73, -96], [76, -80], [74, -70], [62, -68], [51, -71], [47, -82], [38, -90], [18, -87], [-2, -86], [-16, -93],
  ], true)
  flowered(p, sleeve, [[-4, -103, 9], [22, -100, 8.4], [56, -92, 9.4]], 4)
  p.shape(WEAR.night, oval(62.6, -69.4, 11.6, 3.6), 1.7).line(curve([[74, -73], [62, -71], [50, -74]]), 1.5, WEAR.peach)
  if (cold) padded(p, [[37, -99, 9, 13.6, 0.16], [24, -101, 9.4, 15, 0.12], [9, -102, 10.6, 16, 0.06]])
  p.line([[47, -106], [43, -122]], 2.2).shape(C.sky, oval(41, -128, 7, 5.6), 1.8)
  if (cold) padded(p, [[-8, -116, 25, 7.4, 0.04]])
  if (round) p.at(-10, -110, () => facing(p), -0.08)
  else p.at(-6, -110, () => ahead(p))
}

// At home -----------------------------------------------------------------------------------------

interface Face { eyes?: 'laugh' | 'sly'; mouth?: 'smile' | 'open' | 'sly'; hair?: 'flat' | 'wild' | 'tied'; moved?: boolean }
/** Mum's face, a little rounder, and Mum's parting. The origin is in the middle of it. */
const face = (p: Print, { eyes = 'laugh', mouth = 'smile', hair = 'tied', moved }: Face = {}): void => {
  if (hair !== 'wild') p.shape(C.black, curve([[-12, 2], [-22, 8], [-25, 22], [-21, 33], [-17, 27], [-13, 16]], true), 1.7).line([[-19, 9], [-14, 12]], 2.6, WEAR.heart)
  p.shape(C.skin, oval(0, 0, 14, 15), 2.2)
  p.fill(C.pink, oval(-8.6, 6, 3.2, 2.5), 0).fill(C.pink, oval(8.8, 6, 3.2, 2.5), 0)
  p.line(curve([[-8.6, 0.6], [-5.6, -2], [-2.8, 0.6]]), 1.9)
  if (eyes === 'laugh') p.line(curve([[3.2, 0.6], [6, -2], [9, 0.6]]), 1.9)
  else p.dot(6, -0.4, 1.8).line(curve([[2.4, -5.4], [6, -7.6], [9.4, -5]]), 1.6)
  if (moved) p.lines([curve([[-9.4, -4], [-6, -6.8], [-3, -7.4]]), curve([[3.2, -7.4], [6.4, -6.8], [9.6, -4]])], 1.5).fill(C.sky, oval(11, 3.4, 1.7, 2.3), 0)
  if (mouth === 'smile') p.line(curve([[-5.6, 7], [0, 10.8], [5.8, 7]]), 1.7)
  else if (mouth === 'open') p.shape(C.brick, curve([[-6, 5.4], [0, 6.6], [6.4, 5.4], [4.6, 11], [0, 12.8], [-4.4, 11]], true, 4), 1.5)
  else p.line(curve([[-3, 8.4], [2.6, 9.2], [7.6, 5.2]]), 1.8)
  if (hair === 'wild') {
    // Seventeen hundred kilometres under a helmet, a cap and a hood, and now nothing holds it any more.
    p.shape(C.black, [
      [-13, 7], [-22, 13], [-16.6, 3], [-30, 3], [-17, -4], [-29, -13], [-15, -11], [-22, -26], [-9, -17], [-9, -33], [-1, -19], [6, -35], [7, -18], [19, -29],
      [14, -12], [29, -17], [17, -5], [31, -1], [17, 3], [24, 12], [13, 7], [12, -4], [6, -10], [0, -12], [-6, -10], [-12, -4],
    ], 1.5)
    p.lines([curve([[-20, -20], [-28, -26], [-27, -33]]), curve([[12, -22], [15, -34], [23, -37]])], 1.3)
  } else if (hair === 'flat') {
    p.shape(C.black, curve([
      [-15, 6], [-20, 3], [-18, -3], [-14.8, -6], [-13.4, -13.6], [-6, -17], [6, -17], [13.4, -13.6], [14.8, -6], [18, -3], [20, 3], [15, 6],
      [12.6, -3], [6, -9], [0, -11.4], [-6, -9], [-12.6, -3],
    ], true), 1.6)
    p.lines([curve([[-2, -11], [-6, -6], [-5, -3]]), curve([[16, 1], [22, -2], [23, -7]]), curve([[-16, 1], [-22, -2], [-22, -6]]), curve([[3, -18], [7, -23], [12, -23]])], 1.4)
  } else {
    p.shape(C.black, curve([[-15, 3], [-15.4, -8], [-10, -17], [0, -20], [10, -17], [15.4, -8], [15, 3], [12.6, -4], [6, -9.6], [0, -12], [-6, -9.6], [-12.6, -4]], true), 1.6)
    p.lines([curve([[-4, -19], [-9, -25], [-14, -25]]), curve([[6, -19], [10, -25]])], 1.3)
  }
}
const glove = (p: Print, joints: readonly Joint[]): void => void p.shape(WEAR.glove, limb(joints, true), 1.9)

/** From the front: the skirt, the hem of the flowers, and all the down she owns. */
const wrapped = (p: Print, open = false): void => {
  foot(p, -13, 0)
  foot(p, 9, 0)
  dotted(p, WEAR.skirt, curve([[-22, -56], [22, -56], [27, -38], [31, -13], [12, -10], [-8, -13], [-28, -10], [-25, -38]], true), WEAR.cream, 2.1, 9.6, 2.4)
  p.line(curve([[10, -50], [3, -32], [7, -12]]), 1.7)
  flowered(p, curve([[-28, -60], [28, -60], [31, -45], [12, -42], [-10, -45], [-32, -43]], true), [[-20, -51, 6], [2, -53, 7], [22, -52, 6]])
  if (!open) {
    padded(p, [[0, -60, 35, 9.6], [0, -74, 35, 10], [0, -88, 33, 10], [0, -101, 29, 9.4]])
    p.line(curve([[2, -109], [3, -80], [1, -51]]), 1.7)
    return
  }
  flowered(p, curve([[-16, -112], [16, -112], [20, -90], [20, -48], [-20, -48], [-20, -90]], true), [[-5, -99, 7.4], [7, -83, 7.4], [-6, -66, 7.4], [8, -52, 5]], 3)
  for (const s of [-1, 1]) padded(p, [[s * 25, -59, 12.6, 9.6, s * -0.06], [s * 24, -73, 12.6, 10], [s * 22.6, -87, 12.4, 10, s * 0.08], [s * 20, -101, 11, 9.4, s * 0.2]])
}

/** Both hands at the hood. Whatever is under it, it is coming out now. */
const sister0 = (p: Print): void => {
  wrapped(p)
  p.at(0, -108, () => facing(p))
  for (const s of [-1, 1] as const) {
    padded(p, [[s * 31, -99, 9.6, 9.4, s * 0.1], [s * 42, -103, 9, 10, s * -0.5]])
    flowered(p, limb([[s * 53, -122, 8.4], [s * 51, -133, 7.6], [s * 47, -142, 7]]), [[s * 51, -132, 5]], 3)
    padded(p, [[s * 51, -112, 11, 9.4, s * -0.2]])
    glove(p, [[s * 46, -143, 5.6], [s * 39, -151, 5.6], [s * 30, -152, 5]])
    p.lines([[[s * 37, -148], [s * 28, -149]], [[s * 37, -152], [s * 27, -153]]], 1.2)
  }
}

/** The big black glasses, held by one end. */
const glasses = (p: Print): void => {
  p.line(curve([[-22, -2], [-27, 5], [-23, 13]]), 2.4).line(curve([[22, -2], [27, 5], [23, 13]]), 2.4).line([[-4, -3], [4, -3]], 3)
  for (const s of [-1, 1]) p.shape(WEAR.glass, curve([[s * 1.6, -3], [s * 7, -7], [s * 19, -6], [s * 23, 0], [s * 19, 9], [s * 9, 11], [s * 3, 6]], true), 1.4)
  for (const x of [-16, 7]) p.line([[x + 4, -3.4], [x, 5]], 2.2, C.white).line([[x + 8, -3], [x + 5, 3]], 1.3, C.white)
}
/** Two eyes, very tired, and laughing. You have seen them before. */
const sister1 = (p: Print): void => {
  flowered(p, curve([[-30, -108], [-36, -118], [-24, -128], [0, -131], [24, -128], [36, -118], [30, -108], [0, -104]], true), [[-27, -118, 6.4], [27, -118, 6.4]])
  wrapped(p)
  p.at(0, -132, () => {
    p.shape(C.skin, oval(0, 0, 18, 18), 2.1)
    p.lines([curve([[-11.8, 0.4], [-7.4, -4.4], [-3, 0.4]]), curve([[3, 0.4], [7.4, -4.4], [11.8, 0.4]])], 2.8)
    p.lines([curve([[-10, 3.4], [-7.4, 4.4], [-4.8, 3.4]]), curve([[4.8, 3.4], [7.4, 4.4], [10, 3.4]])], 1.1)
    dotted(p, WEAR.cream, curve([[-19, 3], [-9, 7], [0, 5], [9, 7], [19, 3], [19.6, 11], [11, 20.4], [0, 22.4], [-11, 20.4], [-19.6, 11]], true), WEAR.heart, 1.7, 7.4, 2)
    p.lines([curve([[-14, 10], [-11, 14], [-12, 17]]), curve([[14, 10], [11, 14], [12, 17]])], 1.3)
    p.shape(WEAR.helmet, curve([[-21, -3], [-24, -13], [-18, -26], [0, -32], [18, -26], [24, -13], [21, -3], [12, -8], [0, -9.4], [-12, -8]], true), 2.1)
    p.shape(WEAR.cap, curve([[-17, -19], [-11, -30], [0, -34], [11, -30], [17, -19], [27, -15], [26, -11], [12, -15.4], [0, -16.6], [-12, -15.4], [-26, -11], [-27, -15]], true), 2)
      .line(curve([[-17, -19], [0, -22.4], [17, -19]]), 1.4)
  }, 0.07, 1.16)
  flowered(p, curve([[-31, -117], [-20, -110], [0, -107], [20, -110], [31, -117], [32, -107], [16, -99], [0, -97], [-16, -99], [-32, -107]], true),
    [[-23, -108, 5.6], [0, -103, 5.6], [23, -108, 5.6]], 3)
  // One hand on her hip, the glasses in the other.
  padded(p, [[-34, -95, 9.6, 9.6, 0.5], [-44, -88, 9.4, 9.6, 0.9]])
  flowered(p, limb([[-47, -80, 7.4], [-44, -72, 7], [-36, -67, 7]]), [[-44, -73, 4.6]], 3)
  glove(p, [[-34, -67, 5], [-30, -64, 5]])
  p.at(3, -80, () => glasses(p), -0.16, 1.04)
  padded(p, [[33, -96, 9.6, 9.6, 0.5], [43, -88, 9.4, 9.8, 1]])
  flowered(p, limb([[47, -79, 7.6], [44, -70, 7], [36, -71, 6.6]]), [[44, -73, 4.8]], 3)
  glove(p, [[34, -73, 5], [26, -80, 4.6]])
}

/** The helmet with the cap still over it, on its strap. */
const helmet = (p: Print): void => {
  p.line(curve([[-13, 0], [-6, -13], [4, -16]]), 2)
  p.shape(WEAR.helmet, curve([[-18, 3], [-19, -7], [-11, -18], [2, -21], [14, -16], [20, -6], [19, 3], [0, 5]], true), 2.1)
  p.shape(WEAR.cap, curve([[-15, -9], [-9, -19], [2, -23], [14, -18], [19, -8], [31, -3], [30, 1], [16, -3], [0, -5]], true), 2)
}
/** There she is: Mum, thirty years ago, and rather embarrassed about seventeen hundred kilometres of potholes. */
const sister2 = (p: Print): void => {
  flowered(p, curve([[-26, -106], [-32, -114], [-20, -121], [0, -123], [20, -121], [32, -114], [26, -106], [0, -104]], true), [[-24, -113, 5.6], [24, -113, 5.6]])
  wrapped(p, true)
  p.at(0, -134, () => {
    face(p, { hair: 'flat' })
    // The mask is under her chin now, like everybody's, and has left its mark.
    p.lines([curve([[-13, 3], [-9, 2.4], [-5, 3.4]]), curve([[5, 3.4], [9, 2.4], [13, 3]])], 1.2, C.pink)
    p.lines([[[-14, 0], [-15, 10]], [[14, 0], [15, 10]]], 1.3)
    dotted(p, WEAR.cream, curve([[-16, 8], [-9, 14], [0, 16.6], [9, 14], [16, 8], [16, 16], [9, 24.6], [0, 27], [-9, 24.6], [-16, 16]], true), WEAR.heart, 1.6, 6.8, 2)
  }, 0.1)
  padded(p, [[33, -101, 9.6, 9.6, -0.4], [43, -108, 9.4, 9.6, -0.9]])
  flowered(p, limb([[48, -115, 7.6], [48, -130, 7.2], [36, -141, 6.6]]), [[47, -126, 4.8]], 3)
  glove(p, [[34, -143, 5], [26, -149, 5], [15, -150, 4.4]])
  p.lines([[[22, -147], [13, -147.4]]], 1.2)
  padded(p, [[-34, -96, 9.6, 9.6, 0.3], [-44, -88, 9.4, 9.8, 0.8]])
  flowered(p, limb([[-46, -80, 7.4], [-41, -72, 7], [-32, -70, 7]]), [[-41, -73, 4.6]], 3)
  glove(p, [[-30, -70, 5], [-24, -70, 4.8]])
  p.at(-36, -46, () => helmet(p), 0.1)
}

/** What she had on under all that: jeans, and a jumper the colour of the flowers. */
const jeans = (p: Print, all: readonly (readonly Joint[])[]): void => {
  for (const l of all) {
    const [x, y] = l.at(-1)!
    foot(p, x + 2, y + 8)
    solid(p, C.blue, limb(l), 3, 2.3)
  }
}
const jumper = (p: Print): void => {
  solid(p, WEAR.jumper, curve([[-14, -115], [0, -118], [14, -115], [19, -100], [18, -78], [20, -58], [0, -54], [-20, -58], [-18, -78], [-19, -100]], true), 4, 2.4)
  p.line(curve([[-19, -63], [0, -59.6], [19, -63]]), 1.4).shape(WEAR.jumper, curve([[-10, -118], [0, -122], [10, -118], [8, -113], [0, -111], [-8, -113]], true, 4), 1.8)
}
const arm = (p: Print, joints: readonly Joint[]): void => solid(p, WEAR.jumper, limb(joints), 2.6, 2.3)
const UPRIGHT: readonly (readonly Joint[])[] = [[[9, -58, 9.4], [10, -34, 8], [9, -8, 7]], [[-9, -58, 9.4], [-10, -34, 8], [-13, -8, 7]]]

/** She carries the woman off the road in her arms. That one looks at you as before. */
const sister3 = (p: Print): void => {
  jeans(p, UPRIGHT)
  jumper(p)
  p.at(-13, -136, () => face(p, { hair: 'wild', mouth: 'open' }), -0.1)
  arm(p, [[15, -106, 7.4], [38, -100, 7], [50, -82, 6]])
  p.shape(WEAR.glove, limb([[50, -32, 5], [53, -22, 5.4], [51, -14, 3.6]], true), 1.9).lines([[[50, -20], [49, -13]], [[54, -20], [54, -14]]], 1.2)
  flowered(p, limb([[34, -84, 9], [47, -66, 8.4], [46, -44, 8], [50, -30, 9]]), [[46, -62, 6.4], [48, -39, 6]], 3)
  dotted(p, WEAR.skirt, curve([[-34, -80], [-14, -84], [-10, -64], [-14, -48], [-10, -34], [-24, -37], [-38, -32], [-36, -50], [-40, -64]], true), WEAR.cream, 2, 9, 2.2)
  padded(p, [[6, -66, 38, 9.6, 0.04], [8, -79, 41, 10, -0.03]])
  flowered(p, curve([[-32, -88], [-10, -97], [20, -97], [48, -90], [46, -82], [16, -80], [-20, -80]], true), [[-16, -88, 6.4], [36, -88, 5.6]], 3)
  p.at(26, -92, () => facing(p), 0.2, 0.68)
  arm(p, [[-19, -105, 7.4], [-40, -88, 7], [-26, -72, 6.4], [-4, -72, 5.6]])
  p.shape(C.skin, oval(1, -72, 5.4, 4.8), 1.7).shape(C.skin, oval(50, -78, 4.8, 5.2), 1.7)
}

/** For somebody who comes up to here on her now. */
const sister4 = (p: Print): void => {
  jeans(p, [[[-4, -50, 9.6], [22, -40, 8.4], [15, -8, 7]], [[-12, -50, 9.6], [8, -36, 8.4], [-8, -8, 7]]])
  arm(p, [[13, -96, 7.4], [36, -90, 6.6], [57, -102, 5.6]])
  palm(p, 60, -104, 0.9)
  p.at(-8, 8, () => jumper(p), 0.14)
  p.at(14, -122, () => face(p, { mouth: 'open', moved: true }), 0.12)
  arm(p, [[-7, -97, 7.4], [-30, -92, 6.6], [-49, -108, 5.6]])
  palm(p, -51, -111, -0.75)
}

/** At home. One arm is for the photograph, the other for whoever comes up to it. */
const sister5 = (p: Print): void => {
  jeans(p, UPRIGHT)
  arm(p, [[-14, -106, 7.4], [-35, -112, 6.8], [-43, -134, 5.6]])
  palm(p, -45, -138, -0.3)
  jumper(p)
  p.at(1, -135, () => face(p, { mouth: 'open', moved: true }), 0.07)
  arm(p, [[15, -105, 7.4], [33, -90, 6.8], [48, -88, 5.6]])
  p.shape(C.skin, oval(52, -86, 5.6, 4.6), 1.7)
}

/** Brown paper, red string, a dent, a sticking plaster, and the mark of a tyre. It has been on the road by itself. */
const parcel = (p: Print): void => {
  const box: Path = [[-13, -13], [-4, -17], [8, -17], [14, -11], [13, 0], [-3, 1], [-12, -1]]
  solid(p, '#c79a5e', box, 3, 2)
  p.inside(box, () => p.lines([-13, -9, -5, -1, 3].map((y): Path => [[-13, y - 2], [-9.4, y + 1], [-5.8, y - 2]]), 1.5, C.dark))
  p.line([[-12, -7], [13.6, -8]], 2, C.red).line([[2.4, -17], [3, 0.6]], 2, C.red).line(curve([[2.4, -17], [-3, -23], [-2, -17], [7, -23.4], [3.4, -17]]), 1.8, C.red)
  for (const a of [0.5, -1]) p.at(9, -4, () => p.shape(WEAR.cream, rect(-4.6, -1.5, 9.2, 3, 1.4), 1), a)
}
const sisterGift = (p: Print): void => {
  jeans(p, UPRIGHT)
  arm(p, [[14, -106, 7.4], [32, -92, 6.8], [55, -95, 5.6]])
  jumper(p)
  p.at(2, -135, () => face(p, { eyes: 'sly', mouth: 'sly' }), 0.1)
  p.at(64, -103, () => parcel(p), 0.06)
  p.shape(C.skin, limb([[56, -96, 4.6], [64, -98, 4.4], [73, -100, 3]], true), 1.7)
  arm(p, [[-15, -106, 7.4], [-37, -88, 6.8], [-22, -70, 5.8]])
  p.shape(C.skin, oval(-19, -67, 5, 4.6), 1.7)
}

/** Parked in the yard with the seat up. */
const parked = (p: Print): void => {
  p.line([[-18, -20], [-30, 0]], 4.4)
  for (const x of [-62, 62]) p.at(x, -25, () => wheel(p), 0, 24 / 28)
  scooter(p, { open: true })
  tree(p, true)
  pot(p)
}

const WHEELS = [{ x: -62, r: 24 }, { x: 62, r: 24 }]
const LAMPS: readonly Lamp[] = [{ x: 70, y: -62, r: 150, strength: 0.9, colour: '#ffe2a0' }, { x: -86, y: -58, r: 46, strength: 0.7, colour: '#ff5a3a' }]
const on = (o: Ride): Figure => ({ w: 224, h: 198, under: 10, wheels: WHEELS, ...(o.cold && { lamps: LAMPS }), draw: ride(o) })
const at = (draw: (p: Print) => void, w = 130, h = 176): Figure => ({ w, h, draw })

export const ninja: Company = {
  cuts: {
    ninja0: on({}), ninja0b: on({ round: true }),
    ninja1: on({ tree: true }), ninja1b: on({ tree: true, round: true }),
    ninja2: on({ tree: true, cold: true }), ninja2b: on({ tree: true, cold: true, round: true }),
    sister0: at(sister0), sister1: at(sister1, 130, 182), sister2: at(sister2), sister3: at(sister3), sister4: at(sister4, 150, 160), sister5: at(sister5, 140, 166),
    sisterBike: { w: 224, h: 198, under: 10, draw: parked },
    sisterGift: at(sisterGift, 164),
  },
}
