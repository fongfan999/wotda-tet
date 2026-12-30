import { GIFT_ART } from '../art/gifts.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Lamp } from '../lands/land.ts'
import type { Company, Figure, Wheel } from './cast.ts'
import {
  JEANS, LAMPS, PEACH, SHOE, SILVER, TAN, WHEELS, arm, bloom, cloud, cord, cub, facing, fist, flower, moped, plate, profile, rod, seated, sleeve, twig, wave, type Face,
} from './friends.ts'
import { limb, palm, solid } from './ninja.ts'

/**
 * Everybody else who has to be home before midnight. You overtake them or they overtake you, there is a second to see who they are, and in that
 * second they see your goat.
 */

/** Whoever has the handlebar. */
interface Driver { coat: string; legs: string; face: Face; skin?: string; sandals?: string; shoe?: string }
const BODY: Path = curve([[-8, -82], [-11, -108], [-3, -131], [12, -140], [26, -135], [31, -119], [28, -98], [26, -80], [8, -78]], true)
const body = (p: Print, { coat, legs, skin = C.skin, sandals, shoe = SHOE }: Driver): void => {
  seated(p, legs, sandals ? { bare: skin, shoe: sandals } : { shoe })
  solid(p, coat, BODY, 5, 2.4)
}
/** Straight ahead; or up to the left, where a goat is riding past. */
const looks = (p: Print, x: number, y: number, face: Face, seen?: Partial<Face> | false, size = 1): void =>
  seen ? facing(p, x - 5, y, { ...face, brows: 'up', eyes: 'wide', mouth: 'gape', ...seen }, { at: [-4, -3], turn: -0.13, size }) : profile(p, x, y, face, 0, size)
const steers = (p: Print, { coat, skin = C.skin }: Driver): void => arm(p, coat, [[10, -130, 7.6], [27, -109, 6.7], [55, -109, 5.1]], skin)
const drives = (p: Print, d: Driver, seen?: Partial<Face> | false): void => {
  body(p, d)
  looks(p, 20, -153, d.face, seen)
  steers(p, d)
}

/** The step-through everybody's sister has. */
const scooter = (p: Print, trim: string): void => {
  p.line([[-92, -56], [-104, -46]], 3)
  plate(p, -117, -50)
  p.shape(C.grey, curve([[-30, -20], [-88, -28], [-92, -18], [-32, -10]], true), 1.9)
  p.shape(C.dark, curve([[-48, -40], [-12, -40], [-4, -22], [-20, -14], [-44, -18]], true, 4), 2)
  p.line([[56, -70], [65, -26]], 7.4).line([[56, -70], [65, -26]], 3.8, C.grey)
  solid(p, trim, curve([
    [-102, -62], [-94, -76], [-70, -83], [-20, -84], [14, -80], [18, -60], [20, -40], [48, -36],
    [46, -25], [2, -26], [-16, -34], [-34, -48], [-56, -58], [-76, -57], [-92, -48],
  ], true), 5, 2.4)
  p.line(curve([[-84, -70], [-40, -72], [6, -58]]), 1.6)
  p.shape(C.red, curve([[-106, -60], [-101, -71], [-94, -70], [-96, -57]], true, 4), 1.6)
  solid(p, trim, curve([[40, -32], [46, -50], [64, -57], [84, -47], [93, -30], [86, -28], [76, -39], [62, -44], [50, -37]], true), 3, 2.1)
  solid(p, blend(trim, C.white, 0.35), curve([[46, -108], [60, -106], [68, -82], [66, -56], [52, -30], [38, -26], [40, -34], [50, -54], [52, -80]], true), 4, 2.3)
  p.shape(C.dark, curve([[-64, -83], [-58, -91], [-10, -91], [14, -87], [18, -80], [-2, -77], [-62, -78]], true), 2)
  p.shape('#f6e3a6', oval(63, -108, 6, 7.4), 1.9).line(curve([[44, -114], [52, -112], [60, -117]]), 4.4).line([[52, -113], [47, -132]], 1.7).shape(C.sky, oval(46, -137, 6, 5), 1.6)
}
const SMALL: readonly Wheel[] = [{ x: -62, r: 24 }, { x: 65, r: 24 }]

// t0: the family with the bear --------------------------------------------------------------------

const FUR = '#f0a3a8'
/** The fourth passenger, and the only one who has time to look about. */
const bear = (p: Print, seen: boolean): void => {
  p.shape(FUR, limb([[-58, -92, 13], [-40, -84, 12], [-28, -78, 11]], true), 2.3)
  solid(p, FUR, oval(-66, -122, 34, 37), 6, 2.5)
  p.fill('#f9cfc8', oval(-63, -116, 18, 22), 0)
  p.at(-65, -176, () => {
    for (const x of [-22, 21]) p.shape(FUR, oval(x, -20, 11), 2.2).fill('#f9cfc8', oval(x, -20, 5.6), 0)
    solid(p, FUR, oval(0, 0, 29, 26), 5, 2.5)
    const [dx, dy] = seen ? [-9, -4] : [3, 0]
    p.at(dx, dy, () => {
      p.shape(C.white, oval(0, 10, 12.4, 9.4), 1.6).shape(C.dark, oval(0, 5.4, 4.6, 3.2), 1.2)
      if (seen) p.shape(C.brick, oval(0, 13.6, 2.6, 3), 1.4)
      else p.line(curve([[-5, 12.6], [0, 15.6], [5, 12.6]]), 1.6)
      for (const x of [-12.6, 12.6]) p.dot(x, -4, 3.1).dot(x - (seen ? 1.4 : -0.8), -5, 1.1, C.white)
    })
    p.line(curve([[-22, -8], [-19, 14], [0, 26], [19, 14], [23, -8]]), 2)
    solid(p, C.red, curve([[-24, -12], [-21, -27], [-6, -37], [8, -36], [20, -26], [24, -12], [0, -17]], true), 4, 2.3)
    p.line(curve([[-1, -36], [1, -27], [0, -18]]), 3.6, C.white)
  }, seen ? -0.14 : 0)
}
const dad: Face = { shell: C.white, stripe: C.blue, brows: 'calm' }
const mum: Face = { shell: '#9a7bb5', stripe: C.white, brows: 'soft' }
/** He has asked four times whether they are nearly there. */
const boy: Face = { shell: C.yellow, stripe: C.blue, brows: 'up', mouth: 'oh' }
const t0 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: C.blue, back: -100, seat: -46 })
  bear(p, seen)
  p.shape(SHOE, curve([[-6, -50], [6, -52], [16, -45], [14, -41], [-6, -42]], true, 4), 1.7)
    .shape(C.dark, curve([[-34, -92], [-10, -98], [12, -92], [16, -80], [8, -52], [-4, -48], [-2, -72], [-24, -80]], true), 2.2)
  solid(p, C.yellow, curve([[-34, -88], [-35, -112], [-26, -130], [-12, -134], [-2, -124], [0, -104], [-2, -86]], true), 4, 2.4)
  looks(p, -16, -148, mum, seen && { eyes: 'laugh', mouth: 'laugh', brows: 'soft' }, 0.95)
  seated(p, '#3c4f63')
  solid(p, C.green, curve([[2, -84], [-1, -110], [5, -134], [20, -142], [33, -136], [38, -116], [34, -84]], true), 4, 2.5)
  if (seen) {
    palm(p, 78, -146, 0.5, C.skin, 0.9)
    p.shape(C.skin, limb([[54, -104, 4.6], [68, -118, 4.2], [77, -144, 3.8]]), 1.8)
  }
  p.shape(C.white, curve([[37, -88], [38, -106], [47, -112], [56, -108], [57, -90]], true), 2)
  for (const y of [-104, -98, -92]) p.line([[39, y], [56, y]], 2.4, C.red)
  looks(p, 22, -159, dad, seen && { mouth: 'oh' })
  looks(p, seen ? 54 : 52, -123, boy, seen && { eyes: 'laugh', mouth: 'laugh' }, 0.74)
  solid(p, C.green, curve([[10, -132], [22, -130], [33, -113], [55, -113], [57, -105], [28, -102], [14, -112]], true), 3, 2.3)
  fist(p, 59, -109, C.skin, 4.8)
  // Everybody holds on to somebody.
  p.shape(C.yellow, limb([[-20, -122, 6.6], [-6, -109, 6], [12, -106, 5]]), 2.1).shape(C.skin, oval(15, -106, 4.6, 4.2), 1.5)
  p.shape(FUR, limb([[-54, -138, 11], [-40, -124, 10.4], [-28, -118, 9.6]], true), 2.3)
  cord(p, [[-99, -114], [-66, -104], [-34, -108]], C.red, 2)
  cord(p, [[-94, -96], [-66, -86], [-36, -96]], C.red, 2)
}

// t1: a peach tree with a man in it ---------------------------------------------------------------

const gardener: Driver = { coat: '#7c8f86', legs: '#5b5347', skin: TAN, sandals: C.dark, face: { skin: TAN, shell: '#d9c79a', stripe: C.brick, brows: 'soft' } }
/** What would not stay behind him. */
const bunch = (p: Print, x: number, y: number, rx: number, ry: number, n: number, seed: number): void => {
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * 2.399 + seed, Math.sqrt((i + 0.4) / n)]
    const [fx, fy] = [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry]
    if (i % 2) flower(p, fx, fy, 7.6 + (i % 3), i % 3 ? PEACH.light : '#f7c3ca', a)
    else bloom(p, fx, fy, 8, i % 4 ? PEACH.deep : '#f7c3ca', i % 4 ? C.yellow : C.brick, a)
  }
}
const t1 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#5d7f6c' })
  for (const [x, y, a, l] of [[-88, -200, -1.1, 26], [-66, -240, -0.6, 26], [-6, -254, -0.1, 22], [62, -246, 0.5, 26], [104, -196, 1.2, 24], [100, -150, 1.6, 22]] as const) twig(p, x, y, a, l)
  cloud(p, 8, -190, 104, 68, 46, 15, 0.4)
  body(p, gardener)
  // It stands between his knees, in his mother's best pot.
  p.shape('#e9ead9', curve([[22, -106], [54, -106], [50, -78], [26, -78]], true, 3), 2.1).line([[21, -106], [55, -106]], 4.6)
  p.line([[23, -106], [53, -106]], 2, C.blue).line(curve([[25, -93], [32, -89], [38, -94], [45, -89], [51, -93]]), 2, C.blue)
  const boughs: readonly (readonly [Path, number])[] = [
    [[[38, -106], [35, -130], [44, -160], [38, -196]], 8], [[[36, -128], [62, -156], [78, -190]], 5.4], [[[40, -170], [10, -204], [-40, -206]], 5], [[[62, -156], [92, -164]], 3.8],
  ]
  for (const [path, w] of boughs) p.line(curve(path), w, PEACH.wood)
  // It has a hole in it, exactly as big as a face.
  const hole = curve(seen
    ? [[-34, -168], [-22, -194], [4, -202], [30, -192], [36, -166], [26, -144], [-6, -138], [-28, -146]]
    : [[-16, -166], [-10, -190], [12, -198], [38, -186], [50, -162], [40, -142], [10, -138], [-10, -146]], true)
  p.fill('#9c4a5c', hole, 0)
  hole.forEach(([hx, hy], i) => void (i % 5 === 0 && bloom(p, hx, hy, 7.4, i % 3 ? PEACH.light : '#f7c3ca', C.brick, i)))
  looks(p, seen ? 8 : 9, -164, gardener.face, seen && { mouth: 'smile' })
  bunch(p, seen ? -62 : -40, -146, seen ? 26 : 34, 24, seen ? 9 : 12, 2.2)
  bunch(p, 72, -148, 26, 22, 9, 1.2)
  bunch(p, 10, -204, 48, 9, 9, 0.1)
  if (!seen) bunch(p, 2, -130, 26, 7, 6, 0.6)
  steers(p, gardener)
  if (seen) {
    p.line(curve([[-34, -196], [-24, -172], [-31, -146]]), 4.6, PEACH.wood)
    sleeve(p, gardener.coat, [[-2, -126, 7.4], [-24, -140, 6.4], [-28, -166, 5]], TAN)
  }
  for (const [x, y] of seen ? [[-96, -118], [-74, -100], [-108, -70], [84, -112], [104, -124], [-62, -58], [98, -88], [-114, -140]] as const : [[-108, -112], [-96, -84], [-118, -136]] as const)
    p.shape(PEACH.light, curve([[x - 5, y + 1], [x, y - 4], [x + 5.4, y - 1], [x + 1, y + 3.6]], true, 4), 1.1)
}

// t2: forty balloons, two legs --------------------------------------------------------------------

const RUBBER = ['#cf6a50', '#e3b352', '#e7a4a6', '#7ba6ba', '#93b382', '#ab98c2', '#efe0bd'] as const
const balloon = (p: Print, x: number, y: number, r: number, colour: string): void => {
  p.shape(colour, [[x - 2.6, y + r * 1.2], [x + 2.6, y + r * 1.2], [x, y + r]], 1.3)
  solid(p, colour, oval(x, y, r, r * 1.12), r * 0.28, 2)
  p.line(curve([[x - r * 0.56, y - r * 0.16], [x - r * 0.42, y - r * 0.58], [x - r * 0.1, y - r * 0.8]]), 2.2, C.white)
}
const seller: Driver = { coat: '#c9b48a', legs: JEANS, sandals: C.brick, face: { shell: '#4f7f8f', stripe: C.white } }
/** This is their year. */
const golden = (p: Print): void => {
  const GOLD = '#e6bd55'
  p.shape(GOLD, [[-3, 26], [3, 26], [0, 20]], 1.4)
  for (const x of [-17, -7, 9, 18]) p.shape(GOLD, limb([[x, 6, 6], [x - 1, 20, 5]], true), 1.9)
  p.shape(GOLD, curve([[-26, -6], [-36, -14], [-32, -2]], true, 4), 1.8)
  solid(p, GOLD, curve([[-28, 0], [-22, -14], [0, -17], [18, -14], [27, -2], [20, 11], [0, 15], [-22, 12]], true), 6, 2.3)
  p.shape(C.brick, curve([[20, -36], [8, -46], [-6, -44], [6, -40], [14, -31]], true), 1.7).shape(C.brick, curve([[28, -38], [22, -52], [8, -56], [17, -48], [21, -37]], true), 1.7)
  solid(p, GOLD, curve([[13, -30], [22, -40], [36, -38], [45, -26], [42, -16], [28, -11], [16, -16]], true), 4, 2.2)
  p.shape(GOLD, curve([[27, -11], [36, -12], [34, 0]], true, 4), 1.6).line(curve([[14, -15], [20, -9], [28, -8]]), 3.4, C.red)
  p.shape(GOLD, curve([[17, -31], [6, -34], [2, -26], [12, -23]], true, 5), 1.7).dot(31, -29, 2.4).line(curve([[34, -19], [39, -18.6], [43, -21]]), 1.6)
  p.line(curve([[-18, -4], [-14, -10], [-4, -12]]), 2.6, C.white).line(curve([[22, -34], [27, -36]]), 2.2, C.white)
}
const t2 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#a58a5c' })
  const all = Array.from({ length: 40 }, (_, i): Pt => {
    const [a, d] = [i * 2.399 + 0.6, 15.6 * Math.sqrt(i + 0.6)]
    return [-6 + Math.cos(a) * d * 1.08, -178 + Math.sin(a) * d * 0.82]
  })
  const blow = (i: number, dx = 0, dy = 0): void => balloon(p, all[i]![0] + dx, all[i]![1] + dy, 16.4 + (i % 3), RUBBER[(i * 3 + (i >> 2)) % 7]!)
  for (const [x, y] of all.filter(([, y]) => y > -160)) p.line(curve([[x, y], [(x - 10) / 2, -108], [-14, -86]]), 1.2)
  p.line(curve([[66, -214], [44, -160], [-14, -86]]), 1.3)
  body(p, seller)
  steers(p, seller)
  // The outer ones first. Somewhere in the middle there is somebody.
  for (let i = 39; i >= 0; i--) blow(i)
  if (seen) {
    looks(p, 4, -170, seller.face, { mouth: 'oh' }, 1.12)
    blow(4, -24, 38)
    blow(7, -25, -2)
    blow(6, 21, 8)
  }
  // One of them has seen a relative.
  p.at(70, -238, () => golden(p), seen ? -0.24 : 0.08, seen ? -0.92 : 0.92, 0.92)
}

// t3: twenty bags of goldfish ---------------------------------------------------------------------

const fishman: Driver = { coat: '#6f93a0', legs: '#6b6152', sandals: C.blue, face: { shell: C.ochre, stripe: C.white, brows: 'soft' } }
const t3 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#53858a', back: -112 })
  for (const x of [-114, -8]) rod(p, [[x, -90], [x, -252]], 2, C.brown, 1.9)
  for (let row = 0; row < 4; row++) {
    const y = -250 + row * 40
    rod(p, [[-116, y], [-6, y]], 1.8, C.brown, 1.8)
    for (let k = 0; k < 5; k++) {
      const [x, i] = [-103 + k * 21, row * 5 + k]
      p.at(x, y + 2, () => {
        const bag = curve([[-2, 4], [-7, 12], [-9.6, 24], [-7, 34], [0, 36.6], [7, 34], [9.6, 24], [7, 12], [2, 4]], true, 4)
        p.fill('#cfe6e4', bag)
        p.inside(bag, () => p.fill('#9ccbd0', rect(-12, 13, 24, 30, 0), 0))
        p.line(bag, 1.7, C.black, true).line([[-2.6, 4], [2.6, 4]], 2.4, i % 2 ? C.red : C.yellow).line([[0, 4], [0, -1]], 1.6)
        const scale = i % 6 === 4 ? '#f3e7ca' : i % 5 === 3 ? C.red : '#ea8a34'
        if (seen) {
          // Twenty of them, and one thought.
          p.fill(scale, [[-5, 24], [-9, 20], [-9, 28]], 0).fill(scale, [[5, 24], [9, 20], [9, 28]], 0).shape(scale, oval(0, 24, 6, 6.6), 1.3)
          for (const s of [-1, 1]) p.shape(C.white, oval(s * 3 - 0.6, 21.4, 2.7, 3), 0.9).dot(s * 3 - 1.7, 20.4, 1.2)
          p.dot(-1, 27.6, 1.3)
        } else {
          const turn = i % 3 ? 1 : -1
          p.at(0, 24, () => p.fill(scale, [[-3, 0], [-8.4, -4.4], [-7, 0], [-8.4, 4.4]], 0).shape(scale, oval(1, 0, 5.4, 3.8), 1.2).dot(3.6, -0.8, 1), (i % 4) * 0.16 - 0.24, turn, 1)
        }
        p.line(curve([[-6, 17], [-7, 24], [-5.4, 30]]), 1.5, C.white)
      }, ((i * 7) % 5) * 0.03 - 0.09)
    }
  }
  drives(p, fishman, seen && { mouth: 'calm', brows: 'cross' })
}

// t4: the dog drives ------------------------------------------------------------------------------

const old: Driver = { coat: '#8b6f55', legs: '#5a5a55', skin: TAN, shoe: C.dark, face: { skin: TAN, hair: '#efe8d8', shell: '#6f7f62', stripe: C.white, brows: 'soft', more: (p, front) => {
  if (front) p.shape(C.white, curve([[-9, 7], [-5, 5], [0, 6.4], [5, 5], [9, 7], [7, 17], [0, 27], [-7, 17]], true, 4), 1.6).line(curve([[-4, 10], [0, 12], [4, 10]]), 1.6)
  else p.shape(C.white, curve([[3, 8], [9, 5.4], [17, 6.4], [17, 14], [12, 27], [4, 20]], true, 4), 1.6).line(curve([[9, 10], [13, 11.4], [17, 9.6]]), 1.5)
} } }
const COAT = '#f4ead4'
const copilot = (p: Print, seen: boolean): void => {
  const patch = '#b9793f'
  p.shape(COAT, limb([[24, -66, 9], [34, -52, 6], [30, -42, 5], [40, -41, 4.4]], true), 2)
  solid(p, COAT, curve([[14, -62], [16, -88], [26, -116], [40, -128], [52, -122], [50, -100], [42, -76], [34, -58]], true), 4, 2.3)
  p.fill(patch, curve([[18, -74], [22, -88], [32, -90], [36, -78], [28, -68]], true), 0)
  p.shape(COAT, limb([[44, -112, 6], [56, -106, 4.6], [62, -115, 4.4]], true), 2)
  // The scarf does the talking.
  p.shape(C.red, curve([[32, -124], [10, -132], [-14, -124], [-30, -132], [-28, -120], [-8, -113], [14, -119], [32, -114]], true), 1.9)
  p.shape(C.red, limb([[30, -118, 6], [42, -115, 6.6], [54, -120, 6]], true), 2)
  p.at(46, -138, () => {
    if (seen) {
      p.shape(patch, curve([[-12, -10], [-24, -14], [-26, 0], [-20, 9], [-12, 2]], true), 1.9).shape(COAT, curve([[12, -10], [24, -14], [26, 0], [20, 9], [12, 2]], true), 1.9)
      solid(p, COAT, curve([[-14, -10], [0, -16], [14, -10], [14, 2], [8, 14], [0, 18], [-8, 14], [-14, 2]], true), 3, 2.2)
      p.fill(patch, curve([[-13, -9], [-2, -14], [-2, 0], [-12, 2]], true, 4), 0)
      for (const s of [-1, 1]) p.shape(C.white, oval(s * 6 - 1, -5, 3.6, 4), 1.4).dot(s * 6 - 2.4, -6.4, 1.9)
      // Down they slide. He has to see this with his own eyes.
      p.shape(C.black, curve([[-12, 1], [-1.6, 2], [-3, 8], [-10, 8.6]], true, 4), 1).shape(C.black, curve([[12, 1], [1.6, 2], [3, 8], [10, 8.6]], true, 4), 1).line([[-3, 3], [3, 3]], 2)
      p.shape(C.black, oval(0, 10.4, 3.6, 2.6), 1).shape(C.brick, oval(0, 15.6, 3, 2.4), 1.2)
    } else {
      p.shape(COAT, curve([[-6, -14], [-14, -26], [-18, -14], [-12, -6]], true, 5), 1.9)
      solid(p, COAT, curve([[-14, -10], [-2, -16], [8, -12], [14, -5], [28, -2], [30, 5], [22, 9], [10, 11], [-2, 14], [-13, 8]], true), 3, 2.2)
      p.shape(patch, curve([[-6, -13], [-14, -14], [-24, -4], [-22, 9], [-14, 7], [-8, -2]], true), 1.9)
      p.shape(C.black, curve([[1, -9], [15, -7], [14, 1], [6, 3], [1, -1]], true, 4), 1).line([[2, -8], [-9, -5]], 2).line([[5, -6.4], [8, -3]], 1.6, C.white)
      p.shape(C.black, oval(28.6, -1, 3.4, 2.8), 1).line(curve([[24, 6], [16, 7.4], [10, 4.6]]), 1.6)
      p.shape(C.pink, curve([[14, 8], [20, 8], [17, 16], [11, 17]], true, 4), 1.4)
    }
    // Rules are rules.
    solid(p, C.yellow, seen ? curve([[-14, -9], [-12, -20], [0, -26], [12, -20], [14, -9], [0, -13]], true) : curve([[-15, -7], [-13, -19], [-2, -25], [9, -19], [12, -9], [0, -11]], true), 3, 2.1)
  }, seen ? -0.1 : 0, 1.06)
}
const t4 = (seen: boolean) => (p: Print): void => {
  cub(p, { trim: '#93a886', shield: '#f1e6cb', seat: SHOE })
  p.at(-14, 0, () => {
    seated(p, old.legs, { joints: [[2, -90, 10.4], [44, -80, 9], [36, -44, 6.4]], shoe: C.dark })
    solid(p, old.coat, BODY, 5, 2.4)
    looks(p, 14, -156, old.face, seen && { eyes: 'laugh', mouth: 'laugh' })
  })
  copilot(p, seen)
  arm(p, old.coat, [[-4, -128, 7.6], [18, -101, 6.8], [48, -112, 5.1]], TAN)
}

// t5: two brothers and a ladder -------------------------------------------------------------------

const elder: Driver = { coat: '#c98d57', legs: '#5d6b70', sandals: C.dark, skin: TAN, face: { skin: TAN, shell: '#8fa7ad', stripe: C.yellow, brows: 'calm' } }
const younger: Driver = { coat: '#7fa08f', legs: '#6d5b4b', sandals: C.brick, skin: TAN, face: { skin: TAN, shell: '#c9b07a', stripe: C.blue, brows: 'up' } }
const BAMBOO = '#d8b468'
const t5 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#8f6e50', back: -84, seat: -70 })
  // Back to back, so that each of them can keep an eye on his end.
  p.at(-44, 0, () => {
    seated(p, younger.legs, { joints: [[0, -90, 10], [32, -84, 8.6], [34, -48, 6.2]], bare: TAN, shoe: C.brick })
    solid(p, younger.coat, BODY, -4, 2.4)
    if (!seen) profile(p, 16, -151, younger.face)
  }, 0, -1, 1)
  body(p, elder)
  p.at(0, -117, () => {
    for (let x = -196; x <= 200; x += 26) rod(p, [[x, -14], [x, 14]], 1.5, BAMBOO, 1.6)
    for (const y of [-15, 15]) {
      rod(p, curve([[-212, y + 4], [-100, y - 1], [0, y], [110, y - 2], [214, y + 5]]), 3, BAMBOO, 2)
      for (let x = -186 + y; x < 210; x += 47) p.line([[x, y - 3], [x + 0.6, y + 3]], 1.5)
    }
    // Whoever drives behind it has been warned.
    p.shape(C.red, curve([[-212, -14], [-204, -12], [-208, 6], [-222, 20], [-236, 14], [-226, 4], [-218, -4]], true), 1.9)
    p.at(116, 18, () => {
      p.line(curve([[-11, 14], [-8, 0], [0, -4], [8, 0], [11, 14]]), 1.8)
      solid(p, '#aebfc4', [[-12, 12], [12, 12], [9, 34], [-9, 34]], 3, 2)
      rod(p, [[4, 14], [9, -8]], 1.6, C.brown, 1.6)
      p.fill(C.white, curve([[-11, 12], [11, 12], [10, 18], [6, 17], [4, 27], [1, 26], [0, 17], [-10, 18]], true, 4), 0)
    }, 0.1)
  }, -0.03)
  // A sparrow that is going the same way.
  p.at(196, -140, () => {
    if (seen) p.shape(C.brown, curve([[-2, -8], [-14, -24], [-3, -20], [2, -10]], true, 4), 1.6).shape(C.brown, curve([[2, -9], [12, -24], [8, -8]], true, 4), 1.6)
    p.shape('#b98a5e', curve([[-16, -3], [-6, -7], [0, -13], [7, -13], [9, -7], [5, -1], [-5, 1]], true, 4), 1.8).fill(C.black, [[8.6, -10.6], [13.4, -8.6], [8.6, -7.4]], 0).dot(5, -10, 1.2)
    if (!seen) p.line([[-1, 0], [-1, 4]], 1.3).line([[2, 0], [2, 4]], 1.3)
  }, 0, 1, 1)
  looks(p, 20, -155, elder.face, seen && { mouth: 'gape' })
  if (seen) {
    facing(p, -58, -152, { ...younger.face, eyes: 'laugh', mouth: 'laugh' }, { at: [-4, -2], turn: -0.12 })
    p.shape(TAN, limb([[-104, -164, 3], [-113, -178, 2.2]], true), 1.6)
    sleeve(p, younger.coat, [[-58, -126, 7.4], [-84, -136, 6.4], [-102, -160, 5]], TAN)
  } else sleeve(p, younger.coat, [[-54, -126, 7.4], [-72, -112, 6.4], [-88, -132, 5]], TAN)
  sleeve(p, elder.coat, [[10, -128, 7.6], [27, -110, 6.7], [45, -134, 5]], TAN)
}

// t6: a mirror ------------------------------------------------------------------------------------

/** The glass on the back of t6, in his centimetres. Whatever is painted there is what it sees. */
export const MIRROR = { x: -113, y: -238, w: 88, h: 134 } as const
const careful: Driver = { coat: '#8f86a8', legs: '#4f5a55', face: { shell: '#e2d6bb', stripe: '#7a5c86', brows: 'up', mouth: 'oh' } }
const t6 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#86606f', back: -118 })
  const { x, y, w, h } = MIRROR
  solid(p, '#8b4a2e', rect(x - 13, y - 13, w + 26, h + 26, 4), 5, 2.5)
  p.line(rect(x - 7, y - 7, w + 14, h + 14, 2), 2.2, C.yellow, true)
  p.shape('#8b4a2e', curve([[x + w / 2 - 30, y - 12], [x + w / 2 - 14, y - 22], [x + w / 2, y - 30], [x + w / 2 + 14, y - 22], [x + w / 2 + 30, y - 12]], true, 5), 2.2)
  p.line(curve([[x + w / 2 - 20, y - 14], [x + w / 2 - 8, y - 20], [x + w / 2, y - 15], [x + w / 2 + 8, y - 20], [x + w / 2 + 20, y - 14]]), 2, C.yellow).dot(x + w / 2, y - 22, 2.4, C.yellow)
  const glass = rect(x, y, w, h, 0)
  p.fill('#c3dbde', glass)
  p.inside(glass, () => {
    p.fill('#dcebe8', curve([[x - 4, y + h + 4], [x - 4, y + 92], [x + 40, y + 84], [x + w + 4, y + 96], [x + w + 4, y + h + 4]], true), 0)
    p.at(x, y, () => p.fill(C.white, curve([[12, 46], [16, 34], [30, 32], [40, 20], [56, 26], [64, 38], [78, 42], [76, 50], [14, 51]], true, 4), 0))
    p.faint(0.55, () => p.line([[x + 6, y + 64], [x + 46, y - 4]], 5, C.white).line([[x + 6, y + 80], [x + 58, y - 8]], 2.4, C.white))
    if (seen) p.at(x + 45, y + 90, () => GIFT_ART.goat(p), 0, -0.94, 0.94)
  })
  p.line(glass, 2.1, C.black, true)
  for (const [cx, cy] of [[x - 13, y - 13], [x + w - 7, y - 13], [x - 13, y + h - 7], [x + w - 7, y + h - 7]] as const)
    p.shape('#d9bd8c', rect(cx - 2, cy - 2, 24, 24, 2), 1.9).line([[cx + 2, cy + 18], [cx + 18, cy + 2]], 1.3)
  cord(p, [[x - 14, y + h - 14], [x + 40, y + h + 2], [x + w + 14, y + h - 16]], C.black, 2.8)
  drives(p, careful, seen && {})
}

// t7: hot bread -----------------------------------------------------------------------------------

const CRUST = '#dba04e'
const roll = (p: Print, x: number, y: number, turn: number, size = 1): void => void p.at(x, y, () => {
  solid(p, CRUST, curve([[-17, 1], [-10, -6], [0, -7.6], [10, -6], [17, 1], [9, 6], [-9, 6]], true), 3, 1.8)
  p.lines([curve([[-8, 2], [-6, -4]]), curve([[-1, 2], [1, -5]]), curve([[6, 2], [8, -4]])], 1.5, '#f3d08a')
}, turn, size)
const baker: Driver = { coat: '#c98a78', legs: '#5a6570', sandals: C.blue, face: { shell: '#f0e2c4', stripe: C.brick, wears: 'bun', brows: 'soft', mouth: 'laugh' } }
const t7 = (seen: boolean) => (p: Print): void => {
  moped(p, { trim: '#7d8f9c', back: -118 })
  const [x0, x1] = [-116, -14]
  p.shape('#dcebe6', rect(x0, -172, x1 - x0, 82, 1), 2.4)
  for (let row = 0; row < 4; row++) for (let k = 0; k < (row % 2 ? 2 : 3); k++) roll(p, -96 + k * 31 + (row % 2 ? 15 : 0), -99 - row * 14, (((row * 3 + k) % 3) - 1) * 0.12)
  p.faint(0.6, () => p.line([[x0 + 10, -112], [x0 + 38, -164]], 5, C.white).line([[x0 + 22, -112], [x0 + 46, -156]], 2.4, C.white))
  for (const x of [x0, x1]) rod(p, [[x, -92], [x, -172]], 1.8, SILVER, 1.8)
  solid(p, C.yellow, rect(x0 - 5, -196, x1 - x0 + 10, 28, 2), 4, 2.4)
  p.text('BÁNH MÌ NÓNG', (x0 + x1) / 2, -181.6, 15.4, C.brick)
  solid(p, SILVER, rect(x0 - 4, -94, x1 - x0 + 8, 6, 1), 2, 2)
  // It says so too, over and over again, in the same voice, in sixty-three provinces.
  p.line([[-70, -196], [-70, -210]], 4)
  p.shape(C.dark, rect(-94, -222, 16, 14, 3), 2)
  solid(p, '#dfe5df', curve([[-80, -220], [-60, -222], [-40, -236], [-37, -214], [-40, -193], [-60, -207], [-80, -210]], true, 4), 4, 2.3)
  p.shape('#8c958f', oval(-38, -214.6, 6, 21.6), 2)
  p.lines([curve([[-25, -224], [-20, -215], [-25, -206]]), curve([[-15, -231], [-7, -215], [-15, -200]])], 2.2)
  if (!seen) return drives(p, baker)
  body(p, baker)
  roll(p, -20, -186, -0.5, 1.3)
  looks(p, 21, -153, baker.face, { eyes: 'laugh', mouth: 'laugh', brows: 'soft' })
  arm(p, blend(baker.coat, C.black, 0.12), [[22, -128, 7], [38, -112, 6.2], [55, -109, 5]])
  sleeve(p, baker.coat, [[2, -128, 7.4], [-14, -146, 6.4], [-16, -170, 5]])
}

// t8: two who are not speaking --------------------------------------------------------------------

const PAIR = '#8fae9f'
const MAROON = '#8c5a5a'
const him: Driver = { coat: PAIR, legs: JEANS, shoe: C.white, face: { shell: MAROON, stripe: C.white, brows: 'cross', mouth: 'cross' } }
const her: Face = { shell: MAROON, stripe: C.white, wears: 'long', brows: 'cross', eyes: 'shut', mouth: 'cross' }
/** He was there. He knows who is right, and he is not going to say it. */
const rooster = (p: Print, seen: boolean): void => {
  p.shape(C.leaf, curve([[-14, -14], [-26, -30], [-20, -44], [-12, -36], [-6, -20]], true), 1.8).shape('#2f4f5c', curve([[-10, -16], [-16, -34], [-8, -46], [-2, -34], [0, -18]], true), 1.8)
  solid(p, '#b5562f', curve([[-14, -8], [-10, -22], [0, -30], [4, -44], [14, -46], [17, -34], [16, -16], [12, -6]], true), 3, 2.1)
  p.shape(C.yellow, curve([[1, -30], [4, -46], [14, -47], [17, -32], [10, -24]], true, 5), 1.7)
  p.shape(C.red, curve([[3, -46], [2, -56], [7, -52], [10, -59], [13, -52], [18, -54], [15, -45]], true, 4), 1.7)
  if (seen) p.shape(C.ochre, [[16, -44], [27, -49], [18, -40]], 1.5).shape(C.ochre, [[16, -39], [25, -36], [17, -35]], 1.5).dot(11, -42, 1.9)
  else p.shape(C.ochre, [[16, -42], [25, -38], [16, -36]], 1.5).shape(C.white, oval(11, -42, 3, 3.2), 1.2).dot(12, -42, 1.4)
  p.shape(C.red, curve([[13, -36], [18, -33], [15, -26]], true, 4), 1.4)
  solid(p, C.ochre, curve([[-20, -16], [20, -16], [16, 2], [-16, 2]], true, 3), 3, 2.1)
  p.lines([[[-18, -10], [18, -10]], [[-17, -4], [17, -4]], [[-8, -15], [-7, 1]], [[1, -15], [1, 1]], [[10, -15], [9, 1]]], 1.3)
  p.line([[-22, -17], [22, -17]], 4).line([[-21, -17], [21, -17]], 1.7, BAMBOO)
}
/** They bought these jackets together. Each has half a heart on it, at the seam. */
const half = (p: Print, on: Path, x: number, y: number, side: 1 | -1): void => void p.inside(on, () => {
  p.shape(C.brick, curve([[x - side * 4, y - 7], [x + side * 5, y - 12], [x + side * 12, y - 7], [x + side * 10, y + 2], [x - side * 2, y + 12]], true, 4), 1.5)
}).line(on, 2.4, C.black, true)
const t8 = (seen: boolean) => (p: Print): void => {
  scooter(p, '#d3c39c')
  if (seen) {
    // It turns out that they are still speaking.
    seated(p, '#4b4f59', { joints: [[-54, -92, 9.4], [-14, -84, 8], [-20, -46, 5.8]], shoe: C.white })
    const jacket = curve([[-64, -84], [-60, -106], [-44, -126], [-26, -132], [-12, -124], [-6, -104], [-8, -82]], true)
    solid(p, PAIR, jacket, 4, 2.4)
    half(p, jacket, -8, -93, -1)
    solid(p, him.coat, BODY, 5, 2.4)
    body(p, him)
    half(p, BODY, -10, -93, 1)
    looks(p, 28, -156, him.face, {})
    looks(p, -9, -147, her, {}, 0.96)
    steers(p, him)
    p.at(-50, -92, () => rooster(p, true), 0, 0.86)
    return sleeve(p, PAIR, [[-30, -120, 6.4], [-14, -112, 5.6], [7, -124, 4.8]])
  }
  // As far apart as eighty centimetres of seat allow.
  p.at(-66, 0, () => {
    seated(p, '#4b4f59', { joints: [[2, -92, 9.4], [30, -84, 8], [30, -46, 5.8]], shoe: C.white })
    const jacket = curve([[-13, -84], [-15, -108], [-9, -126], [4, -132], [15, -126], [18, -106], [16, -82]], true)
    solid(p, PAIR, jacket, 4, 2.4)
    half(p, jacket, 17, -90, -1)
    p.at(-2, -146, () => profile(p, 0, 0, her, -0.2), 0, -0.96, 0.96)
    solid(p, PAIR, limb([[10, -121, 6.4], [13, -106, 6], [-10, -103, 5]]), 3, 2.2)
    solid(p, PAIR, limb([[-9, -121, 6.4], [-14, -107, 6], [10, -105, 5]]), 3, 2.2)
    p.shape(C.skin, oval(13, -105, 4.4, 4), 1.6)
  }, -0.05)
  p.at(-28, -92, () => rooster(p, false))
  drives(p, him)
  half(p, BODY, -10, -96, 1)
  steers(p, him)
}

// t9: grandmother and a duck ----------------------------------------------------------------------

const lad: Driver = { coat: '#7391a8', legs: '#5a5348', shoe: C.white, face: { shell: '#93a56f', stripe: C.white, mouth: 'calm' } }
const VELVET = '#8a4a68'
const duck = (p: Print, seen: boolean): void => {
  const neck: Path = seen ? [[-8, 6], [-8, -16], [-9, -36], [-3, -47], [7, -45], [10, -34], [8, -14], [9, 6]] : [[-9, 6], [-6, -12], [-12, -28], [-6, -39], [5, -38], [10, -27], [8, -10], [10, 6]]
  if (seen) p.shape(C.ochre, curve([[-6, -44], [-19, -56], [-23, -51], [-9, -37]], true, 4), 1.7).shape(C.ochre, curve([[-7, -39], [-20, -40], [-20, -35], [-8, -33]], true, 4), 1.7)
  else p.shape(C.ochre, curve([[-8, -34], [-22, -31], [-25, -26], [-19, -24], [-9, -26]], true, 4), 1.7).line(curve([[-10, -29], [-17, -27.6], [-23, -27]]), 1.2)
  solid(p, '#fbf4e2', curve(neck, true), 3, 2.2)
  p.dot(seen ? -1 : -3, seen ? -39 : -32, 2)
}
const t9 = (seen: boolean) => (p: Print): void => {
  scooter(p, '#c08f86')
  // Side-saddle, as one does. She rode like this behind her husband for forty years.
  for (const x of [-52, -38]) {
    p.shape(C.brick, curve([[x + 9, -40], [x + 18, -42], [x + 26, -36], [x + 25, -30], [x + 8, -31]], true, 4), 1.7)
    solid(p, '#3f3a3c', limb([[x - 2, -76, 10.4], [x + 6, -58, 8], [x + 15, -41, 6]]), 3, 2.2)
  }
  solid(p, '#3f3a3c', curve([[-66, -90], [-26, -90], [-24, -76], [-34, -66], [-58, -65], [-68, -74]], true), 3, 2.2)
  solid(p, VELVET, curve([[-68, -80], [-68, -94], [-64, -118], [-50, -128], [-34, -124], [-26, -108], [-23, -92], [-22, -79], [-44, -75]], true), 4, 2.4)
  p.line(curve([[-57, -124], [-48, -118], [-39, -123]]), 3.4, C.white)
  body(p, lad)
  profile(p, 20, -153, lad.face)
  steers(p, lad)
  solid(p, VELVET, limb([[-32, -116, 6.4], [-19, -104, 6], [2, -102, 5]]), 3, 2.2)
  fist(p, 5, -102, TAN, 4.8)
  const nan: Face = {
    skin: TAN, hair: '#e9e2d2', shell: '#d6c7a3', stripe: VELVET, brows: 'soft',
    more: (q) => void q.line(curve([[7, 5.6], [9, 8.4], [7.4, 11]]), 1.1).line(curve([[-7, 5.6], [-9, 8.4], [-7.4, 11]]), 1.1),
  }
  facing(p, -47, -143, { ...nan, ...(seen ? { eyes: 'laugh', mouth: 'laugh' } : { mouth: 'smile' }) }, { at: seen ? [-4, -3] : [1, 0], turn: seen ? -0.14 : 0.04 })
  // It has a ticket, so to speak.
  p.at(-84, -98, () => {
    duck(p, seen)
    solid(p, '#6b4a35', curve([[-19, -2], [19, -2], [22, 20], [17, 27], [-17, 27], [-22, 20]], true, 4), 4, 2.3)
    p.line([[-19, 7], [19, 7]], 1.6).shape(C.yellow, rect(-4.6, 3, 9, 8, 1), 1.6)
  })
  p.line(curve([[-101, -98], [-92, -118], [-70, -112], [-66, -98]]), 2.8)
  solid(p, VELVET, limb([[-62, -114, 6.4], [-72, -100, 6], [-62, -86, 5]]), 3, 2.2)
  fist(p, -61, -84, TAN, 4.8)
}

// t10: before midnight ----------------------------------------------------------------------------

/** Three hundred kilometres, one rose. He is the only one all day who does not see the goat. */
const t10 = (p: Print): void => {
  const [navy, paint] = ['#3f4a63', '#46607a']
  p.lines([[[-186, -150], [-120, -150]], [[-198, -96], [-126, -96]], [[-178, -40], [-112, -40]], [[-160, -184], [-112, -184]]], 2.6, '#fbf4e2')
  plate(p, -122, -82)
  p.shape(C.grey, curve([[-24, -30], [-92, -48], [-97, -36], [-30, -16]], true), 1.9)
  p.line([[-24, -52], [-62, -29]], 6).line([[-24, -52], [-62, -29]], 2.8, C.grey)
  p.shape(C.dark, curve([[-24, -52], [20, -54], [30, -34], [18, -14], [-14, -13], [-26, -28]], true, 5), 2.2).line(oval(0, -30, 9), 1.8, C.grey, true)
  solid(p, paint, curve([[-114, -100], [-64, -92], [-26, -88], [-20, -72], [-58, -80], [-108, -92]], true), 3, 2.2)
  p.shape(C.red, curve([[-117, -102], [-108, -101], [-106, -93], [-114, -94]], true, 4), 1.5)
  p.line([[54, -104], [64, -29]], 7).line([[54, -104], [64, -29]], 3.4, C.grey)
  solid(p, paint, curve([[-28, -86], [4, -80], [20, -92], [42, -92], [60, -98], [74, -90], [58, -70], [44, -48], [18, -40], [22, -56], [0, -64], [-22, -70]], true), 4, 2.4)
  p.line(curve([[2, -72], [26, -78], [58, -86]]), 3.4, C.yellow)
  solid(p, paint, curve([[38, -46], [50, -60], [66, -62], [84, -52], [92, -36], [76, -48], [62, -53], [48, -46]], true), 3, 2)
  p.shape(C.dark, curve([[-72, -98], [-26, -96], [10, -90], [16, -83], [-30, -85], [-70, -90]], true), 2)
  p.shape('#f6e3a6', curve([[66, -100], [77, -94], [72, -86], [62, -90]], true, 4), 1.9)
  // His coat-tails have trouble keeping up.
  p.shape(navy, curve([[-10, -98], [-40, -104], [-66, -122], [-88, -118], [-74, -106], [-92, -100], [-60, -90], [-20, -84]], true), 2.2)
  p.shape(C.black, curve([[-16, -50], [-24, -52], [-34, -44], [-30, -38], [-14, -42]], true, 4), 1.8)
  solid(p, navy, limb([[-14, -96, 11], [28, -80, 9], [-6, -52, 6.4]]), 3.4, 2.3)
  solid(p, navy, curve([[-24, -90], [-18, -110], [2, -132], [24, -142], [38, -136], [40, -122], [24, -104], [6, -86], [-10, -82]], true), 5, 2.4)
  p.shape(C.white, curve([[30, -141], [40, -136], [39, -124], [33, -126]], true, 3), 1.6)
  p.shape(C.brick, curve([[36, -134], [20, -146], [-4, -145], [-34, -158], [-50, -152], [-36, -144], [-6, -136], [16, -138], [33, -128]], true), 1.9)
  profile(p, 50, -146, { shell: C.white, stripe: navy, brows: 'cross', mouth: 'calm' }, 0.12)
  arm(p, navy, [[26, -128, 7.4], [38, -106, 6.4], [57, -106, 5]])
  p.line([[50, -108], [62, -106]], 4)
  // It has lost five petals since breakfast. It has twenty left.
  p.at(64, -110, () => {
    p.line([[0, 6], [0, -44]], 4.4).line([[0, 6], [0, -44]], 2, C.leaf)
    p.shape(C.white, curve([[-3, -4], [3, -4], [17, -38], [4, -33], [-15, -40]], true, 3), 1.9).shape(C.brick, rect(-6, -12, 12, 5, 1), 1.5)
    p.shape(C.leaf, curve([[2, -36], [16, -46], [21, -39], [9, -31]], true, 4), 1.6)
    solid(p, C.red, curve([[-13, -46], [-16, -60], [-7, -70], [5, -71], [15, -62], [13, -47], [0, -40]], true), 3, 2.2)
    p.line(curve([[-10, -63], [-2, -53], [8, -55], [11, -65]]), 1.7).line(curve([[-5, -66], [1, -61], [7, -65]]), 1.6)
  }, 0.62)
  for (const [x, y, a] of [[84, -188, 0.3], [40, -196, 1.2], [-8, -186, 0.2], [-58, -198, 0.9], [-108, -184, 0.1]] as const)
    p.at(x, y, () => p.shape(C.red, curve([[-7, 2], [-3, -5], [5, -5], [8, 0], [2, 5]], true, 5), 1.5), a)
}

// t11: hats ---------------------------------------------------------------------------------------

const hatter: Driver = { coat: '#a88fa6', legs: '#4d5a5c', sandals: C.brick, face: { shell: '#7f9f8a', stripe: C.white, wears: 'tail', brows: 'soft' } }
const LEAF = '#ecdcb0'
/** Palm leaf on a bamboo frame, sixteen rings each. A hat weighs nothing; a tower of them has a will of its own. */
const tower = (p: Print, x: number, foot: number, n: number, bend: number, w: number): void => {
  const spot = (i: number): readonly [Pt, number] => {
    const t = i / n
    return [[x + bend * t * t, foot - i * 7.4], (bend * 2 * t) / (n * 7.4)]
  }
  for (let i = 0; i < n; i++) {
    const [[hx, hy], a] = spot(i)
    p.at(hx, hy, () => {
      solid(p, i % 5 === 3 ? '#dcc48c' : LEAF, curve([[-w, 0], [-w * 0.62, -13], [w * 0.62, -13], [w, 0], [w * 0.5, 5], [-w * 0.5, 5]], true, 4), 5, 1.9)
      p.line(curve([[-w * 0.9, 0.6], [0, 4], [w * 0.9, 0.6]]), 1, '#a98d52')
    }, a)
  }
  const [[hx, hy], a] = spot(n)
  p.at(hx, hy, () => hat(p, w), a)
}
const hat = (p: Print, w: number): void => {
  solid(p, LEAF, curve([[-w, 1], [-w * 0.5, -17], [-3, -34], [3, -34], [w * 0.5, -17], [w, 1], [w * 0.5, 6], [-w * 0.5, 6]], true, 4), 5, 2.1)
  for (const k of [0.25, 0.5, 0.75]) p.line(curve([[-w * k, -34 + 34 * k], [0, -30 + 35 * k], [w * k, -34 + 34 * k]]), 1, '#a98d52')
}
const t11 = (seen: boolean) => (p: Print): void => {
  cub(p, { trim: '#7c99a0', seat: C.dark })
  tower(p, -66, -86, seen ? 16 : 19, seen ? -30 : -34, 29)
  for (const [x, y, a] of seen ? [[-108, -252, -0.5], [-58, -262, 0.3], [-120, -200, -1.1]] as const : []) p.at(x, y, () => hat(p, 27), a)
  cord(p, [[-96, -96], [-66, -90], [-36, -96]], C.red, 2)
  if (!seen) return drives(p, hatter)
  body(p, hatter)
  looks(p, 20, -153, hatter.face, { mouth: 'oh' })
  arm(p, blend(hatter.coat, C.black, 0.12), [[22, -128, 7], [38, -112, 6.2], [55, -109, 5]])
  wave(p, hatter.coat, [[2, -128, 7.4], [-20, -134, 6.4], [-30, -152, 5]], -0.5)
}

const on = (draw: (p: Print) => void, w = 250, h = 224, wheels = WHEELS, lamps: readonly Lamp[] = LAMPS): Figure => ({ w, h, under: 10, wheels, lamps, draw })
/** Straight on, and the same once more with a goat in sight. */
const both = (name: string, draw: (seen: boolean) => (p: Print) => void, w?: number, h?: number, wheels?: readonly Wheel[]): Record<string, Figure> =>
  ({ [name]: on(draw(false), w, h, wheels), [`${name}b`]: on(draw(true), w, h, wheels) })

export const travellers: Company = {
  cuts: {
    ...both('t0', t0, 236, 222), ...both('t1', t1, 268, 282), ...both('t2', t2, 240, 286), ...both('t3', t3, 244, 260), ...both('t4', t4, 236, 196), ...both('t5', t5, 484, 196),
    ...both('t6', t6, 268, 276), ...both('t7', t7, 276, 246), ...both('t8', t8, 240, 196, SMALL), ...both('t9', t9, 240, 196, SMALL), t10: on(t10, 400, 212), ...both('t11', t11, 312, 304),
  },
}
