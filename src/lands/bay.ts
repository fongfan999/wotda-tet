import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { ridge } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Nha Trang on the evening of the 26th. The sun has gone down behind the town, the mountain is a woman asleep on her back, and the whole
 * blue fleet has come home for New Year: nobody goes out tonight.
 */

const TINT = '#f3c8c8'
/** A colour as it is to be seen through the dusk. */
const q = (seen: string): string => unmix(seen, TINT)

const HAZE = q('#ffb57c')
const ROSE = q('#e58f8c')
const DUSK = { lit: q('#8d6196'), mid: q('#704d87'), shade: q('#55417b'), key: q('#231b44') }
const BRICK = { lit: q('#ec9250'), mid: q('#bd6440'), shade: q('#813f50'), dark: q('#3d2145') }
const CREAM = q('#fbe9d0')
const SKIN = q('#f0c08f')
const BULB = '#fff6cf'
const ROPE = '#e6cf9d'

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

// Shapes ----------------------------------------------------------------------------------------

/** A ribbon along a path, thin at both ends: a lock of hair, a wisp of smoke. */
const ribbon = (path: Path, width: number): Pt[] => {
  const mid = curve(path, false, 6)
  const side = (s: number): Pt[] => mid.map(([x, y], i) => {
    const [[x0, y0], [x1, y1]] = [mid[Math.max(0, i - 1)]!, mid[Math.min(mid.length - 1, i + 1)]!]
    const [dx, dy, k] = [x1 - x0, y1 - y0, (s * width * Math.sin((i / (mid.length - 1)) * Math.PI) ** 0.8) / 2]
    const d = Math.hypot(dx, dy) || 1
    return [x - (dy / d) * k, y + (dx / d) * k]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** An arm or a leg: the black line first, and the colour in it. */
const limb = (p: Print, path: Path, colour: string, width = 8): Print => p.line(path, width + 3.8).line(path, width, colour)

/** A head that looks to the left (-1), at you (0) or to the right (1). */
function head(p: Print, x: number, y: number, r: number, look = 0, hair: string = C.black, laugh = false): void {
  const f = look * r * 0.34
  p.shape(C.skin, oval(x, y, r * 0.94, r), Math.max(1.5, r * 0.18))
  p.fill(hair, curve([[x - r * 1.02, y - r * 0.02], [x - r * 0.98, y - r * 0.72], [x - r * 0.3, y - r * 1.14], [x + r * 0.5, y - r * 1.06], [x + r * 1.02, y - r * 0.5],
    [x + r * 1, y - r * 0.02], [x + r * 0.62 + f * 0.6, y - r * 0.5], [x - r * 0.5 + f * 0.6, y - r * 0.5]], true, 4), 0)
  for (const s of [-1, 1]) p.dot(x + f + s * r * 0.36, y + r * 0.06, Math.max(0.9, r * 0.11))
  if (laugh) p.shape(C.red, curve([[x + f - r * 0.3, y + r * 0.36], [x + f, y + r * 0.42], [x + f + r * 0.3, y + r * 0.36], [x + f, y + r * 0.8]], true, 4), 1.1)
  else p.line(curve([[x + f - r * 0.3, y + r * 0.44], [x + f, y + r * 0.58], [x + f + r * 0.3, y + r * 0.44]], false, 3), Math.max(1, r * 0.11))
}

const nonLa = (p: Print, x: number, y: number, r: number, tilt = 0): Print =>
  p.at(x, y, () => p.shape('#f0d49a', [[-r, 0], [-r * 0.1, -r * 0.88], [r * 0.1, -r * 0.88], [r, 0], [0, r * 0.2]], 2)
    .lines([[[-r * 0.5, -r * 0.04], [0, -r * 0.84]], [[r * 0.5, -r * 0.04], [0, -r * 0.84]]], 1), tilt)

/** A flowering branch of mai in a pot: what every boat has on its bow this week. */
function mai(p: Print, x: number, y: number, h: number, seed = 1, ink: string = C.black): void {
  const r = rng(seed)
  const w = h * 0.03 + 0.7
  for (const [dx, dy] of [[-0.3, -0.78], [0.05, -1], [0.34, -0.7]] as const) p.line(curve([[x, y - h * 0.22], [x + dx * h * 0.4, y - h * 0.5], [x + dx * h, y + dy * h]], false, 4),
    w * 1.5, ink)
  p.fill('#b5502c', [[x - h * 0.16, y - h * 0.26], [x + h * 0.16, y - h * 0.26], [x + h * 0.11, y], [x - h * 0.11, y]], 0)
    .line([[x - h * 0.17, y - h * 0.26], [x + h * 0.17, y - h * 0.26]], w, ink)
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.3
    const d = Math.sqrt(r()) * h * 0.37
    p.dot(x + Math.cos(a) * d * 1.15, y - h * 0.72 + Math.sin(a) * d * 0.86, h * (0.045 + r() * 0.035), i % 4 ? '#ffd23f' : '#ffe98a')
  }
}

// Far off ---------------------------------------------------------------------------------------

/** From her toes on the left to the hair that runs down into the sea on the right. Heights above the water. */
const FAIRY: Path = curve(([
  [-640, 0], [-596, 18], [-560, 44], [-536, 70], [-522, 77], [-510, 72], [-498, 72], [-480, 92], [-458, 126], [-436, 154], [-414, 168], [-392, 168], [-368, 156], [-342, 140],
    [-316, 130],
  [-292, 128], [-268, 130], [-246, 135], [-226, 147], [-206, 168], [-188, 193], [-168, 214], [-146, 225], [-122, 225], [-100, 213], [-82, 194], [-66, 174], [-50, 158], [-34, 149],
    [-18, 147], [-4, 154],
  [6, 170], [15, 186], [27, 194], [39, 193], [48, 186], [56, 187], [63, 195], [70, 195], [75, 190], [81, 197], [88, 200], [94, 198], [98, 197], [104, 208], [111, 225], [119, 230],
    [130, 226], [143, 217], [155, 210],
  [166, 210], [180, 217], [197, 225], [216, 225], [235, 216], [254, 199], [278, 173], [308, 142], [344, 111], [386, 80], [432, 51], [482, 26], [534, 8], [574, 0],
] as const).map(([x, h]): Pt => [x, -h]), false, 5)

const fairy: Cut = {
  w: 1290, h: 262, sharp: 0.8,
  draw: (p) => void p.at(0, 0, () => {
    p.block(DUSK.shade, FAIRY, 0.35)
    p.inside(FAIRY, () => {
      // Cheek and throat, as far as the line where her hair begins.
      p.fill(DUSK.mid, curve([[-46, -160], [30, -240], [140, -250], [226, -232], [208, -196], [196, -160], [176, -126], [186, -88], [162, -48], [150, 8], [-60, 8], [-40, -80]],
        true, 6), 0)
      // Light falls from the left: on shin and breast, and under her chin as far as the jaw.
      p.fill(DUSK.lit, curve([[-398, -180], [-404, -146], [-380, -112], [-412, -72], [-392, -32], [-420, 8], [-660, 8], [-600, -110]], true, 6), 0)
      p.fill(DUSK.lit, curve([[-126, -238], [-134, -190], [-104, -146], [-142, -102], [-114, -52], [-138, 8], [-370, 8], [-340, -100], [-280, -150], [-200, -210]], true, 6), 0)
      p.fill(DUSK.lit, curve([[-30, -164], [8, -206], [34, -196], [50, -168], [84, -142], [132, -124], [96, -106], [56, -92], [40, -58], [52, 8], [-34, 8], [-14, -60], [-40, -110]],
        true, 6), 0)
      p.fill(DUSK.lit, curve([[98, -196], [110, -236], [124, -232], [116, -212], [128, -198], [112, -190]], true, 4), 0)
      // Her hair, combed out all the way down to the sea.
      p.fill(DUSK.mid, curve([[262, -226], [246, -190], [258, -152], [236, -112], [248, -68], [226, -28], [236, 10], [620, 10], [420, -120]], true, 6), 0)
      for (let k = 0; k < 5; k++) {
        const [x, y, end] = [249 + (k % 2) * 7, -170 + k * 35, 505 - k * 58]
        const lock = Array.from({ length: 8 }, (_, i): Pt => [x + ((end - x) * i) / 7, y * (1 - i / 7) ** 1.55 + Math.sin(i * 1.25 + k * 1.9) * 4])
        p.fill(DUSK.shade, ribbon(lock, 9 - k), 0)
      }
      p.wash([[0, ROSE + '00'], [0.45, ROSE + '8c'], [1, HAZE + 'f4']], [[-650, -132], [590, -132], [590, 6], [-650, 6]], undefined, undefined, 0)
    })
  }, 0, 1.04, 1.12),
}

/** Pale hills behind everything, hardly darker than the air. */
const far: Cut = {
  w: 820, h: 118, sharp: 0.5,
  draw(p) {
    const line = ridge(820, 110, 12, 3, 0.5)
    p.block(q(blend('#ffb57c', '#b07a98', 0.62)), line, 0.3)
    p.inside(line, () => p.wash([[0, HAZE + '00'], [1, HAZE + 'e0']], [[-410, -80], [410, -80], [410, 4], [-410, 4]], undefined, undefined, 0))
  },
}

const pylon: Cut = {
  // They carry a cable car over the sea to an island: seven small Eiffel towers with their feet in the water.
  w: 206, h: 128, under: 4,
  draw(p) {
    const steel = q('#8f6f97')
    for (const s of [-1, 1]) p.line(curve([[s * 12, 0], [s * 6.4, -38], [s * 3, -80], [s * 1.6, -120]], false, 5), 2.2, steel)
    for (let i = 0; i < 7; i++) {
      const [a, b] = [10.4 * 0.72 ** i, 10.4 * 0.72 ** (i + 1)]
      p.line([[-a - 0.8, -10 - i * 15], [b + 0.8, -25 - i * 15]], 0.9, steel).line([[a + 0.8, -10 - i * 15], [-b - 0.8, -25 - i * 15]], 0.9, steel)
    }
    p.fill(steel, rect(-7, -122, 14, 2.6, 0), 0).fill(q('#a988a0'), rect(-15, -3, 30, 5, 0), 0)
    p.line(curve([[-103, -96], [-52, -103], [0, -121]]), 0.9, steel).line(curve([[0, -121], [52, -103], [103, -96]]), 0.9, steel)
    for (const [x, y] of [[-56, -101], [38, -106]] as const) p.fill(q('#6f4c80'), rect(x - 3, y + 1.5, 6, 6.4, 1.6), 0)
  },
}

/** Houses and coconut palms along the water, all of one colour. */
const shore: Cut = {
  w: 700, h: 36, under: 4,
  draw(p) {
    const r = rng(8)
    const outline: Pt[] = [[-350, 3]]
    for (let x = -350; x < 340;) {
      const [w, h] = [9 + r() * 19, 5 + r() * 13]
      if (r() < 0.62) outline.push([x, -h], [x + w, -h])
      else outline.push(...curve([[x, -3], [x + w * 0.2, -h * 0.9], [x + w * 0.5, -h * 1.15], [x + w * 0.85, -h * 0.8], [x + w, -3]], false, 3))
      x += w
    }
    outline.push([350, 3])
    p.fill(q('#74507f'), outline, 0)
    for (let i = 0; i < 15; i++) {
      const [x, h, lean] = [-330 + i * 46 + r() * 30, 15 + r() * 13, (r() - 0.5) * 7]
      p.line(curve([[x, 0], [x + lean * 0.3, -h * 0.5], [x + lean, -h]], false, 3), 1.2, q('#64447a'))
      for (const a of [-2.9, -2.3, -1.6, -0.9, -0.2]) p.line(curve([[x + lean, -h], [x + lean + Math.cos(a) * 4, -h + Math.sin(a) * 4],
        [x + lean + Math.cos(a) * 8, -h + Math.sin(a) * 4 + 3]], false, 3), 1.3, q('#64447a'))
    }
  },
}

/** One quarter of the town has put its lamps on. */
const windows: Cut = {
  w: 230, h: 22, under: 4, lamps: [{ x: 0, y: -8, r: 115, strength: 0.7, colour: '#ffa348' }],
  draw(p) {
    for (let i = 0; i < 30; i++) p.fill(i % 5 ? '#ffe396' : '#ffb46a', rect(-112 + p.random() * 222, -3 - p.random() ** 1.5 * 13, 2.2, 2.8, 0), 0)
  },
}

/** One storey of a Cham tower: lit on the left, dark on the right, with a lip on top that throws a shadow. */
function storey(p: Print, x: number, y: number, w: number, h: number, taper = 0.05): void {
  const [k, t] = [w / 2, w * taper]
  p.fill(BRICK.shade, [[x - k, y], [x - k + t, y - h], [x + k - t, y - h], [x + k, y]], 0)
  p.fill(BRICK.lit, [[x - k, y], [x - k + t, y - h], [x + k * 0.3, y - h], [x + k * 0.22, y - h * 0.5], [x + k * 0.36, y]], 0)
  p.fill(BRICK.dark, [[x - k - 1.5, y - h], [x - k - 0.5, y - h - 2.4], [x + k + 0.5, y - h - 2.4], [x + k + 1.5, y - h]], 0)
}

const horn = (p: Print, x: number, y: number, h: number): void => {
  p.fill(BRICK.lit, curve([[x - h * 0.3, y], [x - h * 0.24, y - h * 0.5], [x, y - h], [x + h * 0.24, y - h * 0.5], [x + h * 0.3, y]], false, 3), 0)
  p.fill(BRICK.shade, curve([[x + h * 0.04, y], [x, y - h], [x + h * 0.24, y - h * 0.5], [x + h * 0.3, y]], false, 3), 0)
}

/** Somebody far away, `h` high: a coat, a head, and whatever is on it. */
const tiny = (p: Print, x: number, y: number, h: number, coat: string, top: string = C.black, legs: string = DUSK.key): void => {
  p.fill(legs, [[x - h * 0.11, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.11, y]], 0)
  p.fill(coat, curve([[x - h * 0.15, y - h * 0.4], [x - h * 0.17, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.17, y - h * 0.68], [x + h * 0.15, y - h * 0.4]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.115, SKIN).dot(x, y - h * 0.94, h * 0.1, top)
}

/** An old tree on the hill, all round heads of leaves. */
const crown = (p: Print, x: number, y: number, s: number): void => {
  const lumps = ([[-0.72, -0.1, 0.42], [-0.42, -0.52, 0.46], [0.06, -0.74, 0.5], [0.5, -0.46, 0.46], [0.76, -0.06, 0.4], [0, -0.2, 0.7]] as const)
  for (const [dx, dy, r] of lumps) p.dot(x + dx * s, y + dy * s, r * s, q('#4a3f6b'))
  for (const [dx, dy, r] of [[-0.78, -0.2, 0.3], [-0.5, -0.64, 0.32], [-0.02, -0.88, 0.34]] as const) p.dot(x + dx * s, y + dy * s, r * s, q('#735c81'))
}

const thapBa: Cut = {
  // Tháp Bà. The Lady's tower with its four storeys, beside it one half as high and quite plain, and the brick columns of a hall without a roof.
  w: 372, h: 166, under: 4,
  lamps: [{ x: 10, y: -58, r: 92, strength: 0.8, colour: '#ff9a44' }, { x: 30, y: -22, r: 60, strength: 0.7, colour: '#ffa348' }],
  draw(p) {
    const hill = curve([[-182, 3], [-150, -8], [-120, -22], [-92, -36], [-60, -42], [0, -44], [64, -45], [96, -42], [122, -28], [148, -12], [182, 3]], false, 5)
    p.block(q('#5d4a72'), hill, 0.3)
    p.fill(q('#443764'), [...curve([[92, -46], [80, -34], [104, -18], [86, 3]], false, 5), [182, 3], [146, -14], [122, -30]], 0)
    for (const [x, y, s] of [[-132, -20, 10], [-108, -30, 14], [-84, -40, 17], [-6, -48, 12], [98, -42, 15], [120, -30, 12], [137, -18, 9]] as const) crown(p, x, y, s)
    // Behind them a small one with a roof like a saddle.
    storey(p, 80, -44, 22, 15, 0.02)
    p.fill(BRICK.lit, curve([[65, -73], [70, -69], [80, -67], [90, -69], [95, -73], [92, -61], [68, -61]], true, 4), 0)
      .fill(BRICK.shade, curve([[82, -67], [90, -69], [95, -73], [92, -61], [83, -61]], true, 4), 0)
    storey(p, 32, -44, 42, 44, 0.03)
    for (const x of [14, 19, 45, 49.5]) p.line([[x, -48], [x, -86]], 1, BRICK.dark)
    p.fill(BRICK.mid, [[21, -44], [21, -65], [31, -80], [41, -65], [41, -44]], 0).fill(BRICK.lit, [[21, -44], [21, -65], [31, -80], [33, -76], [33, -44]], 0)
      .fill(BRICK.dark, curve([[26, -44], [26, -60], [31, -70], [36, -60], [36, -44]], false, 3), 0)
    for (const [w, h, y, t] of [[32, 19, -91, 13], [24, 15, -113, 10], [16, 11, -131, 7.5]] as const) {
      storey(p, 32, y, w, h, 0.08)
      p.fill(BRICK.dark, curve([[29, y], [29, y - h * 0.45], [31.5, y - h * 0.7], [34, y - h * 0.45], [34, y]], false, 3), 0)
      for (const s of [-1, 1]) horn(p, 32 + s * (w * 0.5 + 2.6), y, t)
    }
    horn(p, 32, -143, 16)
    storey(p, -46, -43, 28, 25, 0.03)
    p.fill(BRICK.lit, curve([[-60, -71], [-54, -90], [-46, -108], [-42, -88], [-41, -71]], false, 4), 0)
      .fill(BRICK.shade, curve([[-41, -71], [-42, -88], [-46, -108], [-38, -90], [-32, -71]], false, 4), 0)
    p.fill(BRICK.dark, curve([[-51, -43], [-51, -54], [-47, -61], [-43, -54], [-43, -43]], false, 3), 0)
    // Steep steps down to the hall, whose two rows of columns have been standing without a roof for a thousand years.
    p.fill(q('#b08e94'), [[26, -44], [36, -44], [39, -21], [22, -21]], 0)
    for (let y = -41; y < -21; y += 3.3) p.line([[24, y], [38, y]], 0.8, q('#6d5674'))
    p.fill(q('#7d4f5a'), [[-30, -21], [90, -21], [97, -8], [-39, -8]], 0).fill(BRICK.mid, [[-30, -21], [90, -21], [91, -18.8], [-32, -18.8]], 0)
    for (const [y, h, x0, gap, lit] of [[-20, 12, -20, 24, BRICK.mid], [-12, 15, -26, 27, BRICK.lit]] as const)
      for (let i = 0; i < 5; i++) {
        const x = x0 + i * gap
        p.fill(lit, rect(x, y - h, 5, h, 0), 0).fill(BRICK.shade, rect(x + 3.1, y - h, 1.9, h, 0), 0)
      }
    tiny(p, 28, -26, 11, q('#fff0dc'), q('#f0d49a'))
    tiny(p, 34, -34, 11, q('#d85a6a'))
    tiny(p, -18, -43, 11, q('#f3d9a0'))
    tiny(p, -72, -41, 11, q('#fff0dc'), q('#f0d49a'))
    // Light from below, as every evening.
    p.glow(32, -46, 40, '#ffc874', 0.3).glow(-46, -44, 26, '#ffc874', 0.28).glow(32, -12, 60, '#ffc27a', 0.2)
  },
}

const bridge: Cut = {
  // Xóm Bóng bridge, long and low on many short legs.
  w: 480, h: 52, under: 6,
  draw(p) {
    for (let x = -210; x <= 210; x += 60) p.fill(q('#6a4d78'), [[x - 5, -24], [x + 5, -24], [x + 4, 2], [x - 4, 2]], 0)
      .fill(q('#4b3868'), [[x + 1, -24], [x + 5, -24], [x + 4, 2], [x + 1, 2]], 0)
    p.fill(q('#cf9a9c'), rect(-240, -29, 480, 3.4, 0), 0).fill(q('#7d5c82'), rect(-240, -25.6, 480, 4.6, 0), 0)
    for (let x = -238; x < 240; x += 8) p.fill(q('#a87c8e'), rect(x, -34, 1, 5, 0), 0)
    p.fill(q('#b98994'), rect(-240, -35, 480, 1.3, 0), 0)
    for (let x = -210; x < 240; x += 120) p.fill(q('#5b4470'), rect(x - 0.7, -47, 1.4, 14, 0), 0).fill(q('#5b4470'), rect(x - 0.7, -48, 8, 1.2, 0), 0)
  },
}

/** Two lamps on the bridge have come on. */
const lit: Cut = {
  w: 170, h: 58, lamps: [{ x: 0, y: -44, r: 70, strength: 0.7, colour: '#ffb04e' }],
  draw(p) {
    for (const x of [-53, 67]) p.glow(x, -46, 13, '#ffe08a', 0.75).dot(x, -46, 2.3, BULB)
  },
}

/** Men with fishing rods along the rail. */
const anglers: Cut = {
  w: 110, h: 52, under: 2,
  draw(p) {
    for (const [x, coat, hat, s] of [[-34, '#d9694f', '#f0d49a', 1], [-14, '#fbe9d0', '#2f3f73', 1], [26, '#4f83a8', '#f0d49a', -1]] as const) {
      tiny(p, x, -29, 13, q(coat), q(hat))
      p.line(curve([[x + s, -37], [x + s * 9, -44], [x + s * 17, -43]], false, 4), 0.9, DUSK.key).line([[x + s * 17, -43], [x + s * 17.4, x === -14 ? -14 : 0]], 0.5, CREAM)
    }
    // The catch of the evening is a flip-flop. The other one drifts by further down.
    p.fill(q('#4fb0a4'), oval(3.6, -12, 1.8, 3.6), 0)
  },
}

// The fleet -------------------------------------------------------------------------------------

interface Hull { blue: string; dark: string; rail: string; cabin: string; side: string; roof: string }
const HULLS: readonly Hull[] = [
  { blue: q('#3f79ad'), dark: q('#294b82'), rail: q('#e2603f'), cabin: q('#f3cfa4'), side: q('#a77f8a'), roof: q('#2f5c93') },
  { blue: q('#3a6ea6'), dark: q('#28437a'), rail: q('#f0b047'), cabin: q('#7fb3b0'), side: q('#527a8e'), roof: q('#c9543f') },
  { blue: q('#4590a0'), dark: q('#2c5b7c'), rail: q('#e2603f'), cabin: q('#f0dcc0'), side: q('#9c8494'), roof: q('#3f7f86') },
]

/** A wooden boat of this coast from the side, 230 long, bow to the right (1) or to the left (-1): a high stem, and an eye to see with. */
function hull(p: Print, h: Hull, way: 1 | -1, name: string): void {
  const to = (path: Path): Pt[] => path.map(([x, y]): Pt => [x * way, y])
  const deck = to(curve([[-112, -36], [-60, -29], [0, -27], [46, -32], [84, -45], [116, -70]], false, 6))
  const keel = to(curve([[116, -70], [106, -34], [92, -8], [80, 5], [-96, 5], [-108, -10], [-112, -36]], false, 5))
  const strip = (from: number, thick: number): Pt[] => [...deck.map(([x, y]): Pt => [x, y + from]), ...deck.map(([x, y]): Pt => [x, y + from + thick]).reverse()]
  p.fill(h.blue, [...deck, ...keel], 0)
  p.inside([...deck, ...keel], () => {
    p.fill(h.dark, curve([[30, -84], [20, -46], [36, -26], [16, -10], [28, 10], [134, 10], [134, -84]], true, 5), 0)
    p.fill(q('#a8433a'), [[-130, -4], [130, -4], [130, 8], [-130, 8]], 0)
    p.fill(h.rail, strip(0, 5), 0).fill(CREAM, strip(7, 1.8), 0)
  })
  p.line([...deck, ...keel], 1.4, DUSK.key, true)
  p.text(name, 32 * way, -13.6, 7.6, CREAM)
  // Long eyes here, and wide awake.
  p.at(86 * way, -30, () => {
    const lid = curve([[-11, 1.6], [-3, -4.4], [6, -4.6], [12, -1], [4, 4.6], [-4, 4.4]], true, 4)
    p.fill(q('#fff6e6'), lid, 0).line(lid, 1.1, DUSK.key, true).dot(1.4, 0, 3.7, DUSK.key).dot(2.4, -1.3, 1.1, '#fff6e6')
  }, -0.42 * way, way, 1)
}

/** The box they live in, with somebody's supper on inside, and the mast before it with little flags down to the stern. */
function cabin(p: Print, h: Hull, way: 1 | -1): void {
  const x = way > 0 ? -98 : 34
  p.line([[-14 * way, -28], [-14 * way, -118]], 2.4, DUSK.key).line([[-14 * way, -117], [112 * way, -70]], 0.7, DUSK.key)
  p.fill(h.cabin, rect(x, -70, 64, 41, 0), 0).fill(h.side, [[x + 42, -70], [x + 64, -70], [x + 64, -29], [x + 45, -29], [x + 40, -48]], 0)
  p.fill(h.roof, rect(x - 6, -76, 78, 6.4, 1), 0).line([[x - 6, -70], [x + 72, -70]], 1.2, DUSK.key)
  for (const k of [7, 25]) p.fill('#ffd67a', rect(x + k, -63, 13, 13, 0), 0).line(rect(x + k, -63, 13, 13, 0), 1.1, DUSK.key, true)
  p.fill(DUSK.key, rect(x + 46, -61, 11, 32, 0), 0)
  bunting(p, [-14 * way, -115], [-104 * way, -78], 11, 6)
}

/** Little flags on a line, one colour after another. */
function bunting(p: Print, [x0, y0]: Pt, [x1, y1]: Pt, n: number, s: number): void {
  const at = (t: number): Pt => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * s * 1.6]
  p.line(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.7, DUSK.key)
  for (let i = 0; i < n; i++) {
    const [[a, b], [c, d]] = [at((i + 0.15) / n), at((i + 0.85) / n)]
    p.fill(q(['#e2503f', '#ffc83d', '#4fa08a', '#ffe9c8'][i % 4]!), [[a, b], [c, d], [(a + c) / 2, (b + d) / 2 + s]], 0)
  }
}

const sleeper: Cut = {
  // The year's last trip is done, and he has been asleep since three o'clock.
  w: 250, h: 124, under: 12,
  draw(p) {
    cabin(p, HULLS[0]!, 1)
    p.line([[62, -36], [62, -68]], 2.2, DUSK.key)
    p.fill(q('#5f84b0'), curve([[22, -52], [34, -59], [46, -60], [55, -68], [59, -63], [48, -50], [30, -44]], true, 4), 0)
      .fill(CREAM, curve([[-6, -54], [2, -61], [16, -61], [30, -56], [24, -45], [4, -46]], true, 4), 0)
    p.line([[12, -52], [16, -42], [14, -32]], 2.6, SKIN)
    p.fill(q('#e2603f'), curve([[-14, -66], [4, -50], [24, -45], [44, -50], [62, -66], [46, -44], [24, -37], [2, -44]], true, 5), 0)
      .line(curve([[-14, -66], [4, -50], [24, -45], [44, -50], [62, -66]], false, 5), 1.1, DUSK.key)
    p.at(-2, -58, () => p.fill(q('#dfb36c'), curve([[-11, 2], [-1, -11], [1, -11], [11, 2], [0, 4]], true, 3), 0)
      .lines([[[-11, 2], [0, -11], [11, 2]], [[-3.6, 3], [0, -10], [3.6, 3]]], 0.9, DUSK.key), -0.62)
    hull(p, HULLS[0]!, 1, 'KH 26-12 TS')
    mai(p, 88, -48, 34, 3, DUSK.key)
  },
}

const singer: Cut = {
  // Karaoke. The whole harbour has heard this song, and will hear it again.
  w: 250, h: 124, under: 12,
  draw(p) {
    cabin(p, HULLS[1]!, 1)
    p.fill(DUSK.key, rect(-7, -56, 17, 28, 1), 0).dot(1.5, -48, 4, q('#8c7c98')).dot(1.5, -37, 6, q('#8c7c98')).dot(1.5, -37, 2.4, DUSK.key)
    // He has his eyes shut.
    p.line([[25, -32], [25, -44]], 3, DUSK.key).line([[32, -32], [31, -44]], 3, DUSK.key)
    p.fill(CREAM, curve([[20, -42], [21, -58], [28, -63], [36, -58], [36, -42]], true, 4), 0)
      .line(curve([[20, -42], [21, -58], [28, -63], [36, -58], [36, -42]], false, 4), 1, DUSK.key)
    p.line([[34, -57], [44, -66], [50, -77]], 3, SKIN).line([[23, -57], [17, -62], [22, -68]], 3, SKIN).dot(23.6, -69.4, 2.2, DUSK.key)
    p.dot(29, -69, 6.2, SKIN).fill(DUSK.key, curve([[22.6, -70], [25, -76], [32, -76], [35, -70], [30, -73]], true, 3), 0).line([[28.6, -70], [31.4, -69.4]], 1, DUSK.key)
      .dot(28, -65.6, 1.6, DUSK.key)
    // His neighbour has a finger in each ear.
    p.fill(q('#4fa08a'), curve([[56, -38], [57, -54], [64, -58], [71, -54], [72, -40]], true, 4), 0).line([[58, -53], [52, -58], [58, -64]], 2.6, SKIN)
      .line([[70, -53], [76, -58], [70, -64]], 2.6, SKIN)
    p.dot(64, -64, 5.8, SKIN).fill(DUSK.key, curve([[58, -65], [60, -70], [68, -70], [70, -65], [64, -67]], true, 3), 0).line([[62, -61.4], [66, -61.4]], 1, DUSK.key)
    hull(p, HULLS[1]!, 1, 'KH 27-12 TS')
    mai(p, 93, -51, 32, 6, DUSK.key)
  },
}

const tangle: Cut = {
  // Everybody hangs up lamps for New Year. This one did, from ten in the morning on, and now he is the lamp.
  w: 250, h: 124, under: 12, lamps: [{ x: 66, y: -96, r: 46, strength: 0.9, colour: '#ffb04e' }],
  draw(p) {
    cabin(p, HULLS[2]!, -1)
    p.line([[62, -77], [63, -90]], 3.4, DUSK.key).line([[70, -77], [69, -90]], 3.4, DUSK.key)
    p.fill(q('#d9694f'), curve([[59, -88], [59, -101], [66, -106], [73, -101], [73, -88]], true, 4), 0)
    p.line([[60, -101], [52, -106], [50, -113]], 2.8, SKIN).line([[72, -101], [80, -104], [84, -98]], 2.8, SKIN).dot(66, -111, 5.4, SKIN)
      .fill(DUSK.key, curve([[60, -112], [62, -117], [70, -117], [72, -111], [66, -114]], true, 3), 0)
    const knot = curve([[14, -117], [32, -106], [50, -113], [60, -103], [74, -99], [58, -95], [74, -91], [60, -87], [74, -83], [84, -98], [92, -90], [100, -77]], false, 6)
    p.line(knot, 0.8, DUSK.key)
    for (let i = 3; i < knot.length; i += 4) p.glow(...knot[i]!, 6, '#ffe08a', 0.6).dot(...knot[i]!, 1.8, i % 3 ? BULB : '#ffb0a0')
    // She said so at eleven.
    p.fill(q('#8a5fa0'), curve([[-40, -28], [-38, -50], [-31, -55], [-24, -50], [-22, -28]], true, 4), 0).line([[-38, -49], [-44, -42], [-37, -38]], 2.6, SKIN)
      .line([[-24, -49], [-18, -42], [-25, -38]], 2.6, SKIN)
    p.dot(-30, -61, 5.8, SKIN).fill(DUSK.key, curve([[-37, -58], [-37, -66], [-30, -69], [-24, -65], [-30, -64], [-33, -56]], true, 4), 0).dot(-27.4, -62, 0.9, DUSK.key)
      .line([[-27.6, -57.8], [-25.6, -58.6]], 0.9, DUSK.key)
    hull(p, HULLS[2]!, -1, 'KH 28-12 TS')
    mai(p, -90, -49, 33, 8, DUSK.key)
  },
}

/** Rows of them, moored so close that one could walk across, each with yellow flowers on its bow. */
const fleet: Cut = {
  w: 470, h: 86, under: 10,
  draw(p) {
    for (let i = 6; i >= 0; i--) {
      const [x, h, k] = [-184 + i * 61, HULLS[(i * 2 + 1) % 3]!, 0.92 + ((i * 7) % 5) * 0.045]
      p.at(x, ((i * 3) % 4) * 1.4, () => {
        const tall = 62 + ((i * 5) % 4) * 6
        p.line([[-4, -14], [-4, -tall]], 1.3, DUSK.key).line([[-4, 2 - tall], [46, -28]], 0.6, DUSK.key).line([[-4, 2 - tall], [-42, -18]], 0.6, DUSK.key)
        if (i % 3 === 1) p.fill(h.roof, rect(-40, -33, 40, 3.4, 0), 0).fill(DUSK.key, rect(-38, -30, 1.6, 16, 0), 0).fill(DUSK.key, rect(-3, -30, 1.6, 16, 0), 0)
        else p.fill(h.cabin, rect(-36, -33, 26, 20, 0), 0).fill(h.side, rect(-19, -33, 9, 20, 0), 0).fill(h.roof, rect(-39, -36.4, 32, 4, 0), 0)
          .fill('#ffd67a', rect(-32, -29, 8, 7, 0), 0)
        const side = curve([[-46, -17], [-10, -12], [24, -15], [50, -32], [41, -4], [32, 4], [-40, 4], [-45, -4]], true, 4)
        p.fill(h.blue, side, 0).fill(h.dark, curve([[8, -12], [3, -4], [10, 4], [32, 4], [41, -4], [50, -32], [24, -15]], true, 3), 0)
        p.fill(h.rail, curve([[-46, -17], [-10, -12], [24, -15], [50, -32], [49, -28], [24, -11.4], [-10, -8.4], [-46, -13.4]], true, 4), 0)
        p.fill(q('#fff6e6'), oval(36, -13.4, 4.6, 2.4), 0).dot(36.8, -13.4, 1.5, DUSK.key)
        p.line([[37, -22], [36, -34]], 1.2, DUSK.key)
        for (let n = 0; n < 9; n++) p.dot(36 + (hash(i * 9 + n) - 0.5) * 15, -34 - (hash(i * 7 + n + 40) - 0.4) * 12, 2.1, n % 3 ? '#ffd23f' : '#ffe98a')
        if (i % 2) bunting(p, [-4, 2 - tall], [-42, -36], 5, 3.4)
      }, 0, k, k)
    }
  },
}

/** The string of lamps from mast to bow, which comes on when it is good and ready. */
const bulbs: Cut = {
  w: 250, h: 128, under: 4, lamps: [{ x: 44, y: -88, r: 84, strength: 0.9, colour: '#ffb04e' }],
  draw(p) {
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.7) / 8.4
      const [x, y] = [-14 + t * 118, -116 + t * 42 + Math.sin(t * Math.PI) * 7]
      p.glow(x, y, 11, '#ffe08a', 0.75).dot(x, y, 2.5, BULB)
    }
  },
}

const stowaway: Cut = {
  // A round basket boat, a scooter in it, and somebody on the scooter who is in no hurry at all.
  w: 74, h: 42, under: 10,
  draw(p) {
    p.at(0, -6, () => hooded(p), 0, 0.2)
    const bowl = curve([[-25, -9], [-21, 3], [-9, 7], [9, 7], [21, 3], [25, -9], [0, -5]], true, 4)
    p.fill(q('#c08a4c'), bowl, 0).fill(q('#855a50'), curve([[8, -6], [4, 1], [10, 7], [21, 3], [25, -9]], true, 3), 0).line(bowl, 1.3, DUSK.key, true)
    for (let i = -3; i <= 3; i++) p.line([[i * 6.4, -5], [i * 4.6, 6]], 0.7, DUSK.key)
  },
}

// Roadside --------------------------------------------------------------------------------------

const bollard: Cut = {
  w: 110, h: 44, under: 6,
  draw(p) {
    p.shape('#a99cae', curve([[-13, 2], [-11, -20], [-15, -30], [-10, -37], [10, -37], [15, -30], [11, -20], [13, 2]], true, 4), 2.2)
      .fill('#75698a', curve([[4, -36], [10, -37], [15, -30], [11, -20], [13, 1], [4, 1], [6, -18]], true, 4), 0)
    p.line(curve([[-46, 4], [-30, -4], [-14, -16], [0, -13], [13, -17]]), 6.4).line(curve([[-46, 4], [-30, -4], [-14, -16], [0, -13], [13, -17]]), 3.4, ROPE)
    for (let i = 0; i < 3; i++) p.line(oval(33, -3 - i * 4, 15 - i, 4.6), 5.2, C.black, true).line(oval(33, -3 - i * 4, 15 - i, 4.6), 2.8, ROPE, true)
  },
}

const crates: Cut = {
  // Empty fish boxes, a heap of net, and the harbour cat, who has checked every box.
  w: 200, h: 78, under: 8,
  draw(p) {
    p.shape('#3f7f86', curve([[-97, 2], [-91, -22], [-69, -36], [-45, -32], [-25, -16], [-19, 2]], true, 5), 2.2)
    for (const [x, y] of [[-83, -14], [-67, -26], [-51, -14], [-39, -22], [-71, -6]] as const) p.shape('#f08a3c', oval(x, y, 5.4, 3.8, 0.2, 6.4), 1.4)
    p.lines([curve([[-89, -2], [-71, -16], [-49, -4]]), curve([[-63, -30], [-47, -20], [-31, -8]])], 1.1)
    for (const [x, y, c, s] of [[-12, 0, '#4f83a8', '#365f84'], [38, 0, '#d9694f', '#a5473f'], [13, -22, '#e0b04a', '#b07f3a']] as const) {
      p.shape(c, rect(x, y - 21, 48, 21, 1), 2.1).fill(s, rect(x + 33, y - 20, 14, 19, 0), 0).lines([[[x + 4, y - 14], [x + 44, y - 14]], [[x + 4, y - 7], [x + 44, y - 7]]], 1.2)
    }
    const tail = curve([[52, -46], [66, -48], [68, -60], [62, -66]], false, 5)
    p.line(tail, 6.4).line(tail, 3.4, '#e08a3c')
    p.shape(C.white, curve([[25, -43], [22, -54], [30, -62], [46, -61], [55, -52], [53, -43]], true, 4), 1.9)
      .fill('#e08a3c', curve([[36, -61], [48, -59], [54, -50], [42, -51]], true, 3), 0.4)
    p.shape(C.white, curve([[16, -62], [15, -75], [21, -70], [29, -70], [35, -75], [34, -61], [25, -54]], true, 3), 1.8).fill('#e08a3c', [[28, -69], [35, -75], [34, -65]], 0)
    p.line([[19, -64], [22, -64.6]], 1.3).line([[28, -64.6], [31, -64]], 1.3).line([[23.4, -60], [26.4, -60]], 1.1)
  },
}

/** A frond of a coconut palm: a bent rib, and the fringe hanging from it. */
function frond(p: Print, x: number, y: number, dx: number, dy: number, lift: number, colour: string): void {
  const rib = curve([[0, 0], [dx * 0.3, dy * 0.12 - lift], [dx * 0.68, dy * 0.42 - lift * 0.86], [dx, dy]], false, 5)
  const n = rib.length - 1
  const fringe: Pt[] = []
  for (let i = n; i > 1; i--) {
    const [[a, b], t] = [rib[i]!, i / n]
    const long = Math.hypot(dx, dy) * 0.34 * Math.sin(Math.PI * (0.16 + t * 0.78))
    fringe.push([a - dx * 0.02, b + long], [a - dx * 0.045, b + long * 0.42])
  }
  const leaf = [...rib, ...fringe].map(([a, b]): Pt => [x + a, y + b])
  p.shape(colour, leaf, 1.6).line(rib.map(([a, b]): Pt => [x + a, y + b]), 2.2)
}

const coco: Cut = {
  // They all lean toward the sea, and never fall in.
  w: 336, h: 440, under: 6,
  draw(p) {
    const [x, y] = [58, -346]
    const trunk = [...curve([[-10, 2], [-7, -70], [6, -170], [30, -270], [x - 5, y]], false, 8), ...curve([[x + 5, y], [41, -266], [18, -168], [6, -70], [10, 2]], false, 8)]
    for (const [dx, dy, lift] of [[-104, -8, 46], [92, -20, 44], [-52, -60, 28], [44, -64, 24]] as const) frond(p, x, y, dx, dy, lift, '#2f5a58')
    p.shape('#a06a58', trunk, 2.3)
    p.inside(trunk, () => {
      p.fill('#6d4350', [...curve([[2, 4], [0, -70], [13, -170], [37, -270], [x + 1, y]], false, 8), [x + 16, y], [60, -260], [30, -160], [16, -60], [16, 4]], 0)
      for (let i = 0; i < 20; i++) p.line([[-14 + i * 0.3 + (i / 20) ** 1.7 * 62, -10 - i * 17], [14 + i * 0.1 + (i / 20) ** 1.7 * 62, -14 - i * 17]], 1.1)
    })
    for (const [dx, dy, lift] of [[-118, 52, 50], [112, 44, 50], [-76, 92, 34], [74, 88, 34]] as const) frond(p, x, y, dx, dy, lift, dx < 0 ? '#5b8f6c' : '#3f7263')
    for (const [dx, dy] of [[-10, 8], [3, 13], [13, 6]] as const) p.shape('#c98a4b', oval(x + dx, y + dy, 7.4, 8), 1.7)
  },
}

const lamppost: Cut = {
  // For New Year the town has hung a flower of lamps on every post.
  w: 130, h: 372, lamps: [{ x: 40, y: -334, r: 92, strength: 0.8, colour: '#ffb654' }, { x: 0, y: -232, r: 58, strength: 0.8, colour: '#ffb03c' }],
  draw(p) {
    p.shape('#8f8fa6', [[-4, 0], [-2.6, -344], [2.6, -344], [4, 0]], 2).shape('#6c6685', rect(-9, -26, 18, 26, 2), 2)
    p.line(curve([[0, -338], [12, -350], [30, -346]], false, 4), 6).line(curve([[0, -338], [12, -350], [30, -346]], false, 4), 2.8, '#8f8fa6')
    p.shape(BULB, curve([[24, -346], [38, -350], [54, -342], [40, -336]], true, 4), 2)
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
      p.shape(C.yellow, oval(Math.cos(a) * 15, -232 + Math.sin(a) * 15, 11), 1.7)
    }
    p.shape(C.red, oval(0, -232, 7), 1.5)
  },
}

/** Her whole advertising campaign: the fan points at the road. */
const grill = (down: boolean): Cut => ({
  w: 262, h: 214, under: 6, lamps: [{ x: 6, y: -146, r: 112, strength: 1, colour: '#ffb65e' }, { x: 42, y: -62, r: 54, strength: 0.9, colour: '#ff9a4a', flicker: true }],
  draw(p) {
    for (const x of [-104, 108]) p.shape(C.brown, rect(x - 2.4, -204, 4.8, 204, 1), 1.7)
    p.shape('#c8402a', [[-110, -204], [114, -204], [111, -162], [-107, -162]], 2.4)
    for (let x = -107; x < 108; x += 14.55) p.shape(Math.round((x + 107) / 14.55) % 2 ? '#fbf4e2' : '#c8402a',
      curve([[x, -163], [x + 0.6, -155], [x + 7.2, -152], [x + 14, -155], [x + 14.5, -163]], false, 3), 1.3)
    p.text('NEM NƯỚNG', 2, -190.5, 22, '#ffe9b0').text('NINH HÒA', 2, -172, 14, C.white)
    p.line([[-14, -158], [-14, -146]], 1.4).shape(BULB, oval(-14, -141, 4.6, 5.6), 1.5)
    // A guest on a low stool, and a dog who has all the time in the world.
    p.shape('#3a78a0', [[-94, -22], [-66, -22], [-61, 0], [-99, 0]], 2)
    limb(p, [[-78, -28], [-54, -31], [-51, -3]], '#3d3a55', 9.5)
    p.shape(C.brown, oval(-47, -1.6, 7.6, 3.2), 1.6)
    p.shape('#4f9a86', curve([[-95, -23], [-97, -52], [-87, -67], [-70, -64], [-63, -46], [-66, -23]], true, 5), 2.2)
    limb(p, [[-74, -57], [-60, -44], [-47, -55]], '#4f9a86', 7).dot(-47, -56, 4.6).dot(-47, -56, 3.1, C.skin)
    p.shape(C.white, curve([[-57, -66], [-35, -66], [-40, -57], [-52, -57]], true, 3), 1.6).line([[-44, -68], [-38, -84]], 1.3, C.brown).line([[-47, -68], [-43, -84]], 1.3, C.brown)
    head(p, -81, -81, 12.5, 1)
    p.shape(C.ochre, curve([[-32, 0], [-34, -20], [-26, -32], [-14, -28], [-10, -14], [-12, 0]], true, 4), 2)
      .shape(C.ochre, curve([[-32, -30], [-36, -42], [-28, -40], [-18, -42], [-12, -34], [-4, -32], [-10, -25], [-24, -24]], true, 4), 1.9)
    p.dot(-18, -35, 1.4).dot(-5, -31, 1.6).line(curve([[-32, -4], [-42, -8], [-44, -18]], false, 3), 5).line(curve([[-32, -4], [-42, -8], [-44, -18]], false, 3), 2.2, C.ochre)
    // The box of coals with skewers over it.
    p.line([[18, -36], [14, 0]], 3.4).line([[66, -36], [70, 0]], 3.4)
    p.shape('#4a3d4d', [[8, -52], [76, -52], [70, -34], [14, -34]], 2.2).fill('#ff7a34', rect(13, -51, 58, 4, 1), 0)
    for (let i = 0; i < 6; i++) p.line([[14 + i * 10.6, -47], [19 + i * 10.6, -63]], 1.6, C.brown).line([[15.4 + i * 10.6, -51], [18 + i * 10.6, -60]], 6)
      .line([[15.4 + i * 10.6, -51], [18 + i * 10.6, -60]], 3.4, '#d9703c')
    // She herself, in the flowered suit that every aunt between here and Hà Nội owns.
    const cloth = '#d9608a'
    for (const x of [92, 105]) p.shape(cloth, [[x - 7, -44], [x + 7, -44], [x + 6, -9], [x - 6, -9]], 2.1).shape(C.skin, rect(x - 3.4, -9, 6.8, 6, 1), 1.4)
      .shape('#4fa08a', rect(x - 8, -4, 13, 4, 1.6), 1.5)
    p.shape(cloth, curve([[81, -40], [82, -78], [91, -93], [106, -93], [116, -76], [116, -40]], true, 5), 2.4)
    for (const [x, y] of [[88, -56], [100, -68], [109, -50], [94, -80], [109, -78], [92, -24], [105, -30], [90, -38], [104, -16]] as const) p.dot(x, y, 2.4, '#ffe3a0')
    limb(p, [[110, -82], [122, -66], [113, -54]], cloth, 7).dot(112, -53, 4.6).dot(112, -53, 3.1, C.skin)
    head(p, 98, -107, 13, -1)
    nonLa(p, 98, -114, 29)
    limb(p, down ? [[88, -83], [74, -74], [62, -80]] : [[88, -84], [74, -92], [62, -100]], cloth, 7.5)
    p.at(56, down ? -80 : -102, () => p.shape('#e6c06a', curve([[2, 2], [-10, -14], [-26, -12], [-30, 4], [-14, 12]], true, 4), 1.9)
      .lines([[[0, 2], [-24, -6]], [[0, 2], [-24, 4]]], 1), down ? -0.5 : 0.25)
    p.shape(C.skin, oval(60, down ? -80 : -101, 4.4), 1.5)
  },
})

// In the sea at our feet ------------------------------------------------------------------------

/** Rings on the water round whoever stands in it. */
const rings = (p: Print, x: number, y: number, w: number, colour = q('#ffc7a6')): void => {
  for (const [k, d] of [[1, 0], [1.3, 5], [1.55, 11]] as const) p.lens(x, y + d, w * k, 1.7, colour, 0.75 / k)
}

/** An eye is painted fresh before New Year, so that the boat finds its way. Then a goat rides past, and the brush goes on by itself. */
const painter = (goat: boolean): Cut => ({
  w: 400, h: 124, under: 34,
  draw(p) {
    const deck = curve([[176, -58], [110, -46], [30, -44], [-60, -56], [-130, -84], [-178, -118]], false, 6)
    const side = [...deck, ...curve([[-178, -118], [-164, -72], [-140, -22], [-118, 12], [160, 12], [178, -14], [176, -58]], false, 5)]
    p.shape('#f0dcc0', rect(82, -94, 78, 46, 1), 2.2).fill('#a98a98', [[136, -93], [160, -93], [160, -48], [132, -48], [140, -70]], 0.3).shape('#c9543f', rect(74, -102, 96, 9, 1), 2)
    for (const x of [92, 114]) p.shape('#ffd67a', rect(x, -84, 14, 15, 1), 1.6)
    p.at(0, 0, () => mai(p, 34, -45, 46, 14))
    p.fill('#3f7fb5', side, 0.6)
    p.inside(side, () => {
      p.fill('#2b5488', curve([[-20, -60], [-36, -34], [-12, -12], [-30, 14], [190, 20], [190, -60]], true, 5), 0)
      p.fill('#8e3527', [[-170, -4], [190, -4], [190, 20], [-170, 20]], 0)
      p.line(curve([[176, -42], [110, -30], [30, -28], [-60, -40], [-130, -66], [-172, -96]], false, 6), 3, '#fbe9d0')
      for (const y of [-14, -26]) p.line(curve([[178, y - 6], [30, y], [-90, y - 10], [-150, y - 34]], false, 6), 1.1, C.black)
    })
    p.line(side, 2.8, C.black, true).line(deck, 7).line(deck, 4, C.yellow)
    p.text('KH 29-12 TS', 112, -13, 15, '#fbe9d0')
    // The eye, two hands wide.
    p.at(-106, -46, () => {
      const lid = curve([[-31, -8], [-14, -17], [8, -15], [30, -1], [12, 13], [-10, 13], [-26, 5]], true, 5)
      p.shape('#d9694f', lid.map(([x, y]): Pt => [x * 1.14, y * 1.2]), 1.8).shape(C.white, lid, 2).shape(C.black, oval(goat ? 4 : -5, -2, 11), 1).dot(goat ? 8 : -1, -6, 3.4, C.white)
    }, 0.36)
    if (goat) p.line(curve([[-94, -40], [-72, -24], [-52, -34], [-32, -25]], false, 6), 6.4)
    // He sits in a basket boat with his pot of paint.
    const x = goat ? 6 : -34
    p.at(x, 0, () => {
      p.shape('#e8dcc4', curve([[-14, -6], [-14, -30], [-4, -42], [10, -40], [16, -24], [15, -6]], true, 5), 2.2)
      limb(p, goat ? [[0, -32], [-18, -34], [-32, -27]] : [[-6, -33], [-24, -40], [-38, -42]], '#e8dcc4', 6.4)
      p.line(goat ? [[-32, -27], [-44, -23]] : [[-38, -42], [-50, -44]], 3.4, C.brown).dot(goat ? -32 : -38, goat ? -27 : -42, 4.8)
        .dot(goat ? -32 : -38, goat ? -27 : -42, 3.2, C.skin)
      head(p, 1, -53, 11, goat ? 0.4 : -1, C.black, goat)
      nonLa(p, 1, -58, 25, goat ? 0.24 : -0.06)
    })
    p.at(x, 4, () => {
      const bowl = curve([[-46, -14], [-39, 6], [-17, 15], [17, 15], [39, 6], [46, -14], [0, -7]], true, 5)
      p.shape('#c08a4c', bowl, 2.4)
      for (let i = -4; i <= 4; i++) p.line([[i * 9.4, -8], [i * 6.8, 13]], 1)
      p.shape(C.white, rect(22, -22, 13, 13, 1), 1.6).fill(C.black, rect(23, -22, 11, 3, 0), 0)
    })
    rings(p, 0, 18, 330)
  },
})

const supper = (look: 1 | -1): Cut => ({
  // Three generations round one tray, under a bulb. The tree is on the roof, because that is where there was room.
  w: 420, h: 138, under: 34, lamps: [{ x: 26, y: -86, r: 86, strength: 1, colour: '#ffb654' }, { x: -122, y: -66, r: 50, strength: 0.7, colour: '#ffa348' }],
  draw(p) {
    const deck = curve([[-190, -44], [-110, -34], [0, -32], [90, -40], [150, -58], [196, -88]], false, 6)
    const side = [...deck, ...curve([[196, -88], [184, -50], [160, -10], [138, 12], [-176, 12], [-190, -10], [-190, -44]], false, 5)]
    p.shape('#8ec0b4', rect(-172, -94, 92, 60, 1), 2.4).fill('#5f8f93', [[-106, -93], [-80, -93], [-80, -35], [-112, -35], [-102, -64]], 0.3)
    for (const x of [-162, -138]) p.shape('#ffd67a', rect(x, -82, 17, 17, 1), 1.7)
    p.shape(C.dark, rect(-102, -80, 16, 46, 1), 1.7).shape('#c9543f', rect(-182, -103, 112, 10, 1), 2.2)
    mai(p, -128, -103, 34, 4)
    for (const x of [-138, -119]) p.line([[x, -124], [x, -118]], 0.8).shape(C.red, rect(x - 2, -118, 4, 6, 0.4), 0.8)
    p.line([[-66, -34], [-66, -126]], 3.6).line([[-66, -34], [-66, -126]], 1.6, C.brown).line(curve([[-66, -124], [-20, -114], [22, -112]], false, 5), 1.3)
      .shape(BULB, oval(22, -106, 4.6, 6), 1.5)
    // Grandfather, father, a boy, mother, round the tray.
    p.shape('#7f6a9a', curve([[-60, -30], [-61, -56], [-50, -70], [-36, -64], [-30, -30]], true, 5), 2.2)
    limb(p, [[-42, -58], [-26, -54], [-16, -64]], '#7f6a9a', 6).dot(-16, -65, 4.6).dot(-16, -65, 3.1, C.skin)
    p.shape(C.white, [[-19, -76], [-10, -76], [-12, -67], [-17, -67]], 1.3)
    head(p, -47, -80, 11.4, look, '#e9e2d4')
    p.shape(C.white, curve([[96, -34], [98, -60], [110, -72], [122, -64], [128, -36]], true, 5), 2.2)
    limb(p, [[102, -58], [86, -54], [74, -50]], C.white, 6).dot(73, -50, 4.4).dot(73, -50, 2.9, C.skin)
    head(p, 110, -83, 11.6, look)
    p.fill(C.black, curve([[look > 0 ? 100 : 114, -90], [look > 0 ? 94 : 124, -78], [look > 0 ? 97 : 122, -66], [look > 0 ? 103 : 117, -76]], true, 4), 0)
    p.shape('#e08a3c', curve([[50, -32], [51, -50], [60, -58], [70, -51], [73, -34]], true, 5), 2)
    // The boy points with his chopsticks, which one does not do.
    const [hx, hy] = look > 0 ? [80, -76] : [40, -76]
    limb(p, [[look > 0 ? 66 : 54, -50], [look > 0 ? 77 : 43, -61], [hx, hy]], '#e08a3c', 5)
    for (const d of [0, 4]) p.line([[hx, hy], [hx + look * (4 + d), hy - 20]], 1.5, C.brown)
    p.dot(hx, hy, 4.2).dot(hx, hy, 2.8, C.skin)
    head(p, 61, -67, 9.6, look, C.black, true)
    p.shape('#c8402a', curve([[-10, -30], [-8, -54], [4, -64], [18, -56], [21, -32]], true, 5), 2.2)
    limb(p, [[12, -52], [24, -47], [33, -47]], '#c8402a', 6).dot(33, -47, 4.4).dot(33, -47, 2.9, C.skin)
    head(p, 4, -76, 11.8, look)
    p.shape('#d8d4c8', oval(44, -37, 27, 6), 1.8)
    for (const [x, c] of [[30, '#4f9a5b'], [42, '#e0a03c'], [55, '#fbf4e2']] as const) p.shape(c, oval(x, -41, 6.4, 3), 1.3)
    p.fill('#4c9aa2', side, 0.6)
    p.inside(side, () => {
      p.fill('#2f6d80', curve([[40, -44], [22, -22], [48, -2], [30, 16], [200, 20], [210, -90]], true, 5), 0)
      p.fill('#8e3527', [[-200, -3], [200, -3], [200, 20], [-200, 20]], 0)
      p.line(curve([[-192, -28], [-110, -18], [0, -16], [90, -24], [150, -42], [190, -68]], false, 6), 2.8, '#fbe9d0')
    })
    p.line(side, 2.8, C.black, true).line(deck, 7).line(deck, 4, '#d9694f')
    p.at(146, -32, () => p.shape(C.white, curve([[-17, 4], [-5, -7], [10, -7], [18, -1], [6, 7], [-7, 7]], true, 4), 1.8).dot(look * 2.4, 0, 5.6)
      .dot(look * 2.4 + 2, -2, 1.7, C.white), -0.5)
    p.text('KH 01-01 TS', 62, -9.6, 13, '#fbe9d0')
    // Old tyres, so that nobody scratches the neighbour.
    for (const x of [-150, -60]) p.line([[x, -30], [x, -20]], 1.4).line(oval(x, -10, 9.4), 7, C.black, true).line(oval(x, -10, 9.4), 2.6, '#5a5148', true)
    rings(p, 0, 18, 350)
  },
})

/** Everybody has to be clean for New Year. The dog takes it like a grown-up, and then he does not. */
const wash = (shake: boolean): Cut => ({
  w: 220, h: 100, under: 28,
  draw(p) {
    p.at(48, 4, () => {
      const [far, near]: [Pt[], Pt[]] = shake ? [[[-13, -40], [-27, -30], [-37, -39]], [[13, -41], [25, -55], [8, -69]]] : [[[-13, -40], [-28, -42], [-43, -51]],
        [[13, -40], [-4, -27], [-32, -33]]]
      limb(p, far, C.skin, 7.6)
      p.shape(C.skin, curve([[-7, -44], [-6, -58], [6, -58], [7, -44]], false, 3), 2)
      // The vest every father goes swimming in.
      p.shape('#fbf4e2', curve([[-20, 5], [-22, -16], [-17, -38], [-10, -47], [-6, -39], [6, -39], [10, -47], [17, -38], [22, -16], [20, 5]], true, 4), 2.3)
      p.lines([curve([[-9, -14], [0, -11], [9, -14]], false, 3), [[-4, -30], [-6, -22]]], 1.1)
      head(p, 0, -66, 13, -1, C.black, shake)
      limb(p, near, C.skin, 7.6)
      const [x, y] = near[2]!
      p.dot(x, y, 6).dot(x, y, 4.2, C.skin)
    }, shake ? 0.2 : 0)
    // The dog, with a wig of foam.
    p.at(-34, 6, () => {
      p.shape(C.ochre, curve([[-34, 0], [-36, -18], [-20, -28], [6, -26], [20, -30], [26, -10], [24, 0]], true, 5), 2.2)
      p.shape(C.ochre, curve([[8, -26], [10, -44], [22, -52], [36, -44], [48, -36], [46, -28], [30, -24]], true, 5), 2.2)
      p.fill(C.white, curve([[32, -36], [48, -36], [46, -28], [32, -26]], true, 3), 0.2).dot(48, -36, 2.6)
      if (shake) p.line(curve([[22, -40], [26, -38], [30, -41]], false, 3), 1.6)
      else p.dot(27, -40, 1.7).line([[22, -44], [30, -46]], 1.3)
      p.shape(C.brown, curve(shake ? [[14, -46], [0, -58], [-6, -50], [6, -38]] : [[14, -46], [6, -38], [8, -26], [17, -34]], true, 4), 1.8)
      if (shake) p.shape(C.brown, curve([[24, -50], [34, -64], [42, -58], [34, -46]], true, 4), 1.8)
      for (const [x, y, r] of [[14, -55, 7], [24, -58, 8], [33, -52, 6], [-14, -30, 8], [-26, -24, 7], [-2, -29, 7]] as const) p.shape(C.white, oval(x, y, r, r * 0.86), 1.5)
    })
    if (shake) for (let i = 0; i < 15; i++) {
      const [a, d] = [-0.35 - i * 0.18, 50 + (i % 4) * 11]
      const [x, y] = [-22 + Math.cos(a) * d, -26 + Math.sin(a) * d * 0.7]
      p.shape(C.sky, curve([[x, y - 4], [x + 2.6, y + 1], [x, y + 3.4], [x - 2.6, y + 1]], true, 3), 1.1)
    }
    p.shape('#d9608a', rect(90, -9, 10, 14, 2), 1.6).shape(C.white, rect(92.4, -14, 5, 5, 1), 1.2)
    rings(p, -32, 10, 84)
    rings(p, 50, 9, 62)
  },
})

const shopper: Cut = {
  // Ashore at last, with everything that was on the list, and a tree that was not.
  w: 200, h: 118, under: 34, lamps: [{ x: -52, y: -48, r: 74, strength: 1, colour: '#ffb654' }],
  draw(p) {
    p.line([[-52, -28], [-52, -42]], 3).shape(BULB, oval(-52, -49, 5.6, 7.6), 1.7)
    mai(p, 34, -26, 84, 9)
    p.shape('#e07a9a', curve([[2, -26], [0, -44], [8, -52], [12, -46], [18, -53], [22, -42], [20, -26]], true, 4), 1.8).shape(C.green, oval(60, -36, 12.5, 11), 1.9)
      .line(curve([[53, -44], [51, -36], [54, -28]], false, 3), 1.6, C.leaf).line(curve([[62, -46], [62, -36], [62, -27]], false, 3), 1.6, C.leaf)
    p.shape('#3a78a0', curve([[-36, -24], [-37, -56], [-24, -70], [-8, -64], [-4, -24]], true, 5), 2.3)
    head(p, -21, -82, 11.6, 1)
    nonLa(p, -21, -88, 29, 0.03)
    p.line([[22, -56], [84, 14]], 5.4).line([[22, -56], [84, 14]], 2.8, C.ochre)
    limb(p, [[-14, -60], [8, -48], [30, -47]], '#3a78a0', 7).dot(31, -46, 4.8).dot(31, -46, 3.2, C.skin)
    const bowl = curve([[-76, -32], [-64, 0], [-28, 14], [28, 14], [64, 0], [76, -32], [40, -22], [0, -19], [-40, -22]], true, 5)
    p.shape('#c08a4c', bowl, 2.5)
    for (let i = -6; i <= 6; i++) p.line([[i * 11, -21 - Math.abs(i) * 0.7], [i * 8, 11 - Math.abs(i)]], 1)
    rings(p, 0, 17, 132)
  },
}

/** Their bath in the sea takes an hour every evening, and most of it is about other people's daughters. */
const gossip = (goat: boolean): Cut => ({
  w: 160, h: 78, under: 26,
  draw(p) {
    const cloth = (x: number, c: string): void => {
      p.shape(c, curve([[x - 25, 5], [x - 22, -12], [x - 10, -23], [x + 10, -23], [x + 22, -12], [x + 25, 5]], true, 5), 2.2)
      for (const [dx, dy] of [[-14, -8], [-3, -14], [8, -6], [15, -13]] as const) p.dot(x + dx, dy, 2, '#ffe3a0')
    }
    cloth(-32, '#8a6ab0')
    head(p, -32, -38, 13, goat ? 0.6 : 1, C.black, goat)
    nonLa(p, -32, -45, 28, goat ? -0.12 : 0.05)
    cloth(30, '#4fa08a')
    head(p, 30, -38, 13, goat ? 0.6 : -1, C.black, !goat)
    // A bathing cap with every flower the shop had.
    p.shape('#e8829a', curve([[15, -40], [16, -52], [30, -57], [44, -52], [45, -40], [30, -46]], true, 5), 2)
    for (const [x, y] of [[20, -50], [30, -54], [40, -50]] as const) p.shape(C.yellow, oval(x, y, 4.2), 1.2).dot(x, y, 1.4, C.red)
    if (goat) limb(p, [[-14, -14], [0, -34], [6, -58]], '#8a6ab0', 6.4).dot(6, -60, 4.8).dot(6, -60, 3.2, C.skin)
    else limb(p, [[-15, -13], [-6, -21], [-14, -30]], '#8a6ab0', 6.4).dot(-15, -31, 4.8).dot(-15, -31, 3.2, C.skin)
    rings(p, -32, 5, 66)
    rings(p, 30, 6, 66)
  },
})

const captain: Cut = {
  // The harbour cat's cousin has a ship of his own.
  w: 110, h: 62, under: 24,
  draw(p) {
    const tail = curve([[18, -14], [34, -20], [34, -36], [28, -42]], false, 5)
    p.line(tail, 7.4).line(tail, 4, '#4a3d4d')
    p.shape('#4a3d4d', curve([[-16, -8], [-16, -28], [-4, -38], [12, -34], [22, -18], [20, -8]], true, 5), 2.1)
      .fill(C.white, curve([[-14, -8], [-13, -24], [-6, -30], [-2, -16], [-4, -8]], true, 4), 0)
    p.shape('#4a3d4d', curve([[-20, -40], [-22, -56], [-14, -50], [-5, -50], [3, -56], [2, -39], [-9, -31]], true, 4), 2)
      .fill(C.white, curve([[-15, -38], [-9, -43], [-3, -38], [-9, -32]], true, 3), 0)
    for (const x of [-14, -4]) p.dot(x, -44, 2.6, '#ffe08a').dot(x + 0.5, -44, 1.2)
    p.line([[-10.4, -38], [-7.4, -38]], 1.4)
    p.shape('#fbf4e2', [[-38, -14], [38, -14], [33, 9], [-33, 9]], 2.3).fill('#c4b3c4', [[14, -13], [37, -13], [32, 8], [10, 8], [17, -4]], 0).line([[-36, -6], [36, -6]], 1.2)
    p.shape('#9dbfc0', curve([[-33, -14], [-31, -26], [-37, -33], [-28, -30], [-21, -33], [-25, -25], [-24, -14]], true, 3), 1.6)
    rings(p, 0, 11, 80)
  },
}

const flipflop: Cut = {
  w: 60, h: 14, under: 14,
  draw(p) {
    p.at(0, 0, () => p.shape('#4fb0a4', curve([[-17, 1], [-13, -5], [0, -4.6], [12, -6.4], [18, 0], [12, 6], [0, 4.6], [-13, 5]], true, 5), 2)
      .line(curve([[-1, -4.6], [6, -3], [12, 0], [6, 3], [-1, 4.6]], false, 4), 2.6, C.white), -0.16)
    rings(p, 0, 6, 34)
  },
}

const bow: Cut = {
  // Right in front of the eye: a boat that is tied up at our feet, and its flowers.
  w: 330, h: 108, under: 4,
  draw(p) {
    const deck = curve([[-164, 8], [-120, -8], [-60, -26], [0, -48], [56, -84]], false, 6)
    const side = [...deck, ...curve([[56, -84], [52, -46], [40, -14], [34, 8]], false, 4)]
    p.fill('#2f5f97', side, 0).inside(side, () => p.fill('#223f72', curve([[14, -70], [0, -40], [20, -16], [6, 10], [70, 10], [70, -90]], true, 4), 0)
      .line(deck.map(([x, y]): Pt => [x, y + 13]), 2.6, '#fbe9d0'))
    p.line(side, 2.8).line(deck, 8.4).line(deck, 5, '#d9694f')
    mai(p, -30, -38, 60, 12)
    const rope = curve([[50, -76], [76, -44], [104, -22], [150, -12]], false, 5)
    p.line(rope, 5.4).line(rope, 2.8, ROPE)
  },
}

// Painted anew every time -----------------------------------------------------------------------

/** Bars of evening cloud, still lit from below by a sun that has gone. Not cut out, so that the sea does not repeat them. */
const clouds = ({ g }: Live): void => {
  const stroke = (x: number, y: number, w: number, h: number, colour: string): void => {
    g.fillStyle = q(colour)
    g.beginPath()
    g.moveTo(x - w / 2, y)
    g.bezierCurveTo(x - w * 0.3, y - h * 0.5, x - w * 0.14, y - h * 1.5, x + w * 0.04, y - h)
    g.bezierCurveTo(x + w * 0.16, y - h * 0.7, x + w * 0.34, y - h * 0.3, x + w / 2, y)
    g.bezierCurveTo(x + w * 0.24, y + h * 0.3, x - w * 0.1, y + h * 0.8, x - w / 2, y)
    g.fill()
  }
  for (const [x, y, w, h, body, lip] of [[180, -408, 520, 6, '#55468c', '#80589a'], [330, -330, 560, 8, '#96588f', '#ee8c8c'], [40, -298, 330, 5, '#a8618f', '#f59f86'],
    [430, -272, 360, 6, '#cf7a8e', '#ffbe89'], [-560, -274, 500, 7, '#7d5292', '#d47c90'], [-430, -240, 280, 5, '#a8618f', '#f59f86']] as const) {
    stroke(x + w * 0.1, y - h * 1.7, w * 0.56, h, body)
    stroke(x - w * 0.16, y - h * 3, w * 0.26, h * 0.7, body)
    stroke(x, y, w, h, lip)
    stroke(x + w * 0.3, y + h * 1.7, w * 0.3, h * 0.5, lip)
  }
}

/** Swiftlets on their way back to the islands. */
const swiftlets = ({ g, time }: Live): void => {
  g.strokeStyle = DUSK.key
  g.lineWidth = 1.5
  g.lineCap = 'round'
  g.beginPath()
  for (let i = 0; i < 13; i++) {
    const [x, y] = [((time * 34 + i * 41 + (i % 3) * 17) % 900) - 450, -246 - ((i * 37) % 60) + Math.sin(time * 1.3 + i) * 7]
    const up = Math.sin(time * 9 + i * 2.1) * 3.4
    g.moveTo(x - 7, y - up)
    g.quadraticCurveTo(x - 2, y - 2.4, x, y)
    g.quadraticCurveTo(x + 2, y - 2.4, x + 7, y - up)
  }
  g.stroke()
}

/** The smoke does the calling. */
const smoke = ({ g, time }: Live): void => {
  g.fillStyle = '#fff0f2'
  for (let i = 0; i < 9; i++) {
    const t = (time * 0.3 + i / 9) % 1
    g.globalAlpha = 0.42 * Math.min(1, t * 6) * (1 - t)
    g.beginPath()
    g.ellipse(-t * 150 + Math.sin(time * 1.3 + i * 2) * 6 * t, -62 - t * 62 - Math.sin(t * 9 + i) * 7, 5 + t * 24, 4 + t * 15, -0.3, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** Everybody on the bridge is going home as well. */
const traffic = ({ g, time }: Live): void => {
  for (const [way, colour] of [[1, '#fff3c4'], [-1, '#ff8a6a']] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 9; i++) {
      const x = ((((i * 113 + way * time * 24) % 950) + 950) % 950) - 958
      g.moveTo(x + 2, -33)
      g.arc(x, -33, 2, 0, 7)
    }
    g.fill()
  }
}

/** Jellyfish. By noon tomorrow some of them will be soup. */
const jellies = ({ g, time }: Live): void => {
  for (const [i, x, y, s] of [[0, -40, 0, 1], [1, 34, 30, 0.74], [2, 12, -34, 0.56]] as const) {
    const [beat, sway] = [Math.sin(time * 1.6 + i * 2), Math.sin(time * 0.7 + i) * 6]
    const [w, h] = [22 * s * (1 + beat * 0.1), 19 * s * (1 - beat * 0.1)]
    const [cx, cy] = [x + sway, y - beat * 3]
    g.globalAlpha = 0.5
    g.strokeStyle = '#ffd9e0'
    g.lineWidth = 1.6
    g.beginPath()
    for (let k = -2; k <= 2; k++) {
      g.moveTo(cx + k * w * 0.36, cy)
      g.bezierCurveTo(cx + k * w * 0.3 + 5 * beat, cy + 14 * s, cx + k * w * 0.42 - 6 * beat, cy + 26 * s, cx + k * w * 0.3 - sway, cy + (38 - Math.abs(k) * 5) * s)
    }
    g.stroke()
    g.globalAlpha = 0.62
    g.fillStyle = '#ffc9d6'
    g.beginPath()
    g.moveTo(cx - w, cy)
    g.bezierCurveTo(cx - w, cy - h * 1.5, cx + w, cy - h * 1.5, cx + w, cy)
    g.quadraticCurveTo(cx, cy + 6 * s, cx - w, cy)
    g.fill()
    g.fillStyle = '#fff3f0'
    g.beginPath()
    g.ellipse(cx - w * 0.3, cy - h * 0.62, w * 0.3, h * 0.16, -0.5, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** The quay: courses of granite, old tyres for the boats to lean on, and at the foot what the sea has left. */
const quay = (f: Field): void => {
  const { g, w, foot } = f
  const u = f.m(1) / 100
  const at = (x: number): number => f.x(x, 1)
  const from = f.at - w / 2 / f.m(1)
  const to = f.at + w / 2 / f.m(1)
  g.fillStyle = q('#4a3a62')
  g.beginPath()
  for (let row = 0; row < 5; row++) for (let i = Math.floor(from / 1.16) - 1; i <= to / 1.16 + 1; i++) if (hash(i * 5.3 + row * 17) < 0.3) g.rect(at((i + (row % 2) * 0.5) * 1.16),
    foot - (row + 1) * 22 * u, 1.16 * f.m(1), 22 * u)
  g.fill()
  g.strokeStyle = DUSK.key
  g.lineWidth = 1.5 * u + 0.4
  g.beginPath()
  for (let row = 0; row < 5; row++) {
    const y = foot - (row + 1) * 22 * u
    g.moveTo(-5, y)
    g.lineTo(w + 5, y)
    for (let i = Math.floor(from / 1.16) - 1; i <= to / 1.16 + 1; i++) {
      const x = at((i + (row % 2) * 0.5 + (hash(i * 3.1 + row * 7) - 0.5) * 0.2) * 1.16)
      g.moveTo(x, y)
      g.lineTo(x, y + 22 * u)
    }
  }
  g.stroke()
  g.fillStyle = q('#2f4a55')
  g.beginPath()
  g.moveTo(-5, foot + 2)
  for (let i = Math.floor(from * 4) - 1; i <= to * 4 + 1; i++) g.lineTo(at(i / 4), foot - (5 + hash(i) * 6) * u)
  g.lineTo(w + 5, foot + 2)
  g.fill()
  const tyres = [0, 1, 2, 3, 4].map((i) => Math.floor(from / 4.6) + i).flatMap((i) => [0, 0.42].slice(0, 1 + (i & 1)).map((more) => (i + 0.2 + hash(i) * 0.5) * 4.6 + more))
  for (const [colour, wide] of [['#1f1830', 8], [q('#5d5270'), 2.4]] as const) {
    g.strokeStyle = colour
    g.lineWidth = wide * u
    g.beginPath()
    for (const t of tyres) {
      g.moveTo(at(t) + 10 * u, foot - 8 * u)
      g.arc(at(t), foot - 8 * u, 10 * u, 0, 7)
    }
    g.stroke()
  }
  g.lineWidth = 1.6 * u
  g.strokeStyle = ROPE
  g.beginPath()
  for (const t of tyres) {
    g.moveTo(at(t) - 4 * u, f.top)
    g.lineTo(at(t), foot - 18 * u)
    g.lineTo(at(t) + 4 * u, f.top)
  }
  g.stroke()
}

/** The sea below: glassy lanes and ruffled ones, and under the wall its shadow. */
const ripples = (f: Field): void => {
  const { g, w, top, time } = f
  const shade = g.createLinearGradient(0, top, 0, top + 0.42 * f.m(1))
  shade.addColorStop(0, q('#4a3568') + 'd0')
  shade.addColorStop(0.45, q('#5d3f74') + '80')
  shade.addColorStop(1, q('#7a4c7f') + '00')
  g.fillStyle = shade
  g.fillRect(0, top, w, 0.42 * f.m(1))
  // Gold where the sky still reaches, rose and violet further down.
  for (const [colour, mine, first, last] of [['#56427c', 0, 0, 15], ['#ffb996', 1, 0, 6], ['#c47a9c', 1, 6, 15], ['#ffd9b0', 2, 0, 5], ['#8f66a0', 2, 5, 15]] as const) {
    g.fillStyle = q(colour)
    g.globalAlpha = mine ? 0.85 : 0.75
    g.beginPath()
    for (let row = first; row < last; row++) {
      const d = 1.24 + row * 0.12 + row * row * 0.0062
      const y = f.y(d)
      if (y > f.foot + 6) break
      const step = 0.62 + row * 0.035
      const reach = w / 2 / f.m(d) + 1
      for (let i = Math.floor((f.at - reach) / step); i <= (f.at + reach) / step; i++) {
        const kind = hash(i * 3.7 + row * 31)
        if ((kind < 0.52 ? 0 : kind < 0.86 ? 1 : 2) !== mine) continue
        const at = (i + (hash(i * 1.9 + row * 57) - 0.5) * 0.9) * step
        // The wind goes over the water in lanes.
        const wind = Math.sin(at * 0.42 + row * 0.9) + Math.sin(at * 0.17 - row * 0.55 + 2) - 0.35 + hash(i * 2.3 + row * 13)
        if (wind < 0.2) continue
        const x = f.x(at, d) + Math.sin(time * 0.8 + i * 1.7) * 3
        const [half, thick] = [(10 + hash(i * 5.1 + row) * 19) * (0.7 + (d - 1) * 0.9) * (f.m(1) / 90 + 0.3), 0.8 + (d - 1) * 0.66]
        const yy = y + (hash(i * 7.7 + row * 3) - 0.5) * 9
        g.moveTo(x - half, yy)
        g.quadraticCurveTo(x, yy - thick * 2, x + half, yy)
        g.quadraticCurveTo(x, yy + thick * 2, x - half, yy)
      }
    }
    g.fill()
  }
  g.globalAlpha = 1
}

export const bay: Land = {
  light: {
    sky: [[0, q('#262b62')], [0.28, q('#3f4080')], [0.58, q('#c96f8e')], [1, HAZE]],
    haze: HAZE,
    sun: { x: 0.42, y: 1.12, r: 46, colour: q('#ff8a5a'), glow: '#fff0c0b0' },
    tint: TINT, coat: '#f7dede', dark: 0.42,
  },
  cuts: {
    fairy, far, pylon, shore, windows, thapBa, bridge, lit, anglers, fleet, sleeper, singer, tangle, bulbs, stowaway,
    bollard, crates, coco, lamppost, grill1: grill(false), grill2: grill(true),
    eye1: painter(false), eye2: painter(true), supper1: supper(-1), supper2: supper(1), wash1: wash(false), wash2: wash(true), shopper,
    gossip1: gossip(false), gossip2: gossip(true), captain, flipflop, bow,
  },
  plain: { wash: [[0, q('#f5a588')], [1, q('#a5668c')]], marks: 'lens', ink: q('#e08c92'), shine: q('#ffc79a'), glitter: 0.7 },
  bank: { deep: 28, wash: [[0, q('#8a7088')], [1, q('#5a4670')]], marks: 'none', ink: DUSK.key, paint: quay },
  near: { wash: [[0, q('#d98591')], [1, q('#332f63')]], marks: 'none', ink: q('#5a4680'), mirror: 0.4, glitter: 0.7, level: true, paint: ripples },
  lay({ put, live }) {
    live(24, 0.008, clouds, { dx: 1.2 })
    live(24, 0.02, swiftlets, { dx: 1.6 })
    put('far', 24, 0.015, { dx: -5 })
    put('far', 24, 0.02, { dx: 6, flip: true, size: 0.86 })
    put('fairy', 24, 0.036, { across: 0.205, dx: -1.08, mirror: 0.4 })
    for (const dx of [4.9, 6.96]) put('pylon', 24, 0.038, { dx, mirror: 0.2 })
    // The town puts its lamps on, one quarter after another.
    for (const [dx, flip] of [[-6.6, false], [0.2, true], [7, false]] as const) put('shore', 24, 0.04, { across: 0.17, dx, flip })
    for (const [dx, from] of [[-2.6, -15], [2.7, -10], [-5.3, -5], [5.2, 1], [-8.2, 7]] as const) put('windows', 24, 0.0401,
      { across: 0.17, dx, flip: from % 2 === 0, when: [from, 99] })
    put('thapBa', 24, 0.046, { across: 0.17, dx: 0, mirror: 0.35 })
    for (const dx of [-4.05, -8.85]) put('bridge', 24, 0.046, { across: 0.17, dx, mirror: 0.3 })
    live(24, 0.0461, traffic, { across: 0.17, dx: -1.6 })
    for (const [dx, from] of [[-2.35, -14], [-4.75, -10], [-7.15, -6], [-9.55, -2]] as const) put('lit', 24, 0.0462, { across: 0.17, dx, when: [from, 99] })
    put('anglers', 24, 0.0463, { across: 0.17, dx: -2.6 })
    // The fleet leaves room before the Lady's hill.
    for (const [dx, flip] of [[-3.95, false], [-8.6, true], [4.9, true], [9.5, false]] as const) put('fleet', 24, 0.13, { across: 0.17, dx, flip, mirror: 0.3 })
    // These have their lamps on strings, and each comes on a little after the last.
    for (const [cut, at, depth] of [['singer', 9, 0.44], ['tangle', 22, 0.5], ['sleeper', 35, 0.44], ['singer', 50, 0.48]] as const) {
      const flip = cut === 'tangle'
      put(cut, at, depth, { moves: 'float', mirror: 0.35 })
      put('bulbs', at, depth + 0.0001, { moves: 'float', flip, when: [-1.5 / depth, 99] })
    }
    put('stowaway', 29, 0.36, { moves: 'float', mirror: 0.3 })
    // The quay.
    for (const [i, at] of [2.5, 9, 14.8, 19.6, 24.3, 29.8, 38.4, 43.6].entries()) put('bollard', at, 0.99, { flip: i % 3 === 1 })
    put('grill1', 27.5, 0.985, { turns: ['grill2'], every: 0.35 })
    live(27.5, 0.986, smoke, { dx: 0.42 })
    put('crates', 35.5, 0.985)
    for (const at of [22, 41]) put('lamppost', at, 0.98, { wakes: true })
    for (const [at, size, flip] of [[-2, 1, false], [31.6, 0.94, false], [33, 0.8, true], [47, 1, false]] as const) put('coco', at, 0.98, { flip, moves: 'sway', size })
    // The sea.
    put('shopper', 7, 1.84, { moves: 'float' })
    for (const [a, from, to] of [['eye1', -99, 1.1], ['eye2', 1.1, 99]] as const) put(a, 14, 1.88, { moves: 'float', when: [from, to] })
    for (const [a, from, to] of [['supper1', -99, 1.1], ['supper2', 1.1, 99]] as const) put(a, 22.5, 1.95, { moves: 'float', when: [from, to] })
    for (const [a, from, to] of [['gossip1', -99, 0.7], ['gossip2', 0.7, 99]] as const) put(a, 30, 1.66, { moves: 'float', when: [from, to] })
    put('wash1', 37, 1.72, { turns: ['wash2'], every: 2.2 })
    put('shopper', 45, 1.86, { moves: 'float', flip: true })
    // Further down only a telephone sees them.
    put('captain', 18, 2.6, { moves: 'float' })
    for (const [at, depth] of [[10, 2.9], [27, 2.6], [33.5, 2.9], [42, 2.7]] as const) live(at, depth, jellies)
    put('flipflop', 40.5, 2.3, { moves: 'float' })
    for (const [at, flip] of [[26.5, false], [42, true]] as const) put('bow', at, 2, { foot: true, flip })
  },
}

export { bay as land }
