import { hooded } from '../art/hooded.ts'
import { C, Print, blend, curve, oval, rect, type Path, type Pt } from '../art/ink.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Mũi Né at half past twelve. One red dune with an edge like a knife, and nobody awake but the children: they rent a sheet of plastic and
 * slide. Below the road lies the beach, where the boats get their eyes and their colours for Tết. The wind comes from the sea on the right
 * all day, so everything that can blow blows to the left.
 */

const HAZE = '#f5e6c2'
const LIT = '#f3a94d'
const SHADE = '#c65f2c'
const KEY = '#7c3517'
const STRAW = '#f6e3b3'
const NET = '#3f8574'
const HULL = '#3a86ad'

// The great dune ---------------------------------------------------------------------------------

/** How high an outline stands at x. */
const heightAt = (line: Path, x: number): number => {
  const i = line.findIndex((q) => q[0] >= x)
  if (i < 1) return 0
  const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}

/** Its skyline, and the edge that comes down from the top like an S, with the sun on one side and shade on the other. */
const TOP = 78
const SKYLINE = curve([[-900, 0], [-760, -26], [-590, -78], [-420, -136], [-260, -200], [-110, -272], [0, -322], [TOP, -342], [150, -326], [250, -272], [360, -222], [480, -192], [600, -172], [720, -126], [820, -62], [900, 0]], false, 8)
const EDGE = curve([[TOP, -342], [60, -314], [70, -284], [112, -254], [140, -222], [122, -188], [50, -154], [-34, -120], [-74, -84], [-40, -46], [70, -18], [170, 0]], false, 8)
/** The way the women take up to the ridge, and as far along it as their footprints go. */
const TRAIL = curve([[-300, -30], [-250, -62], [-262, -100], [-330, -128], [-338, -152], [-280, -176], [-200, -212], [-110, -262]], false, 10)

/** The wind combs it: every row starts at the edge and runs down the long side the way the skyline does. Cut with a gouge, so thin at both ends. */
const combed = (p: Print, skyline: Path, edge: Path, every: number, reach: number, colour: string, width: number): void => {
  const [tx, ty] = edge[0]!
  const left = skyline.filter(([x]) => x <= tx).reverse()
  for (let i = 2; i < edge.length - 4; i += every) {
    const [ex, ey] = edge[i]!
    const row = left.map(([x, y]): Pt => [ex + (x - tx) * 0.92, (ey * y) / ty]).slice(1)
    const long = Math.round(row.length * reach * (0.5 + p.random()))
    const gap = long + 2 + Math.round(p.random() * 4)
    for (const part of [row.slice(0, long), row.slice(gap, gap + 4 + Math.round(p.random() * 12))]) if (part.length > 2) {
      const cut = (k: number): Pt[] => part.map(([x, y], n): Pt => [x, y + k * width * (0.24 + Math.sin((Math.PI * n) / (part.length - 1)))])
      p.fill(colour, [...cut(-0.5), ...cut(0.5).reverse()], 0)
    }
  }
}

/** The long slope the children come down, closer by. */
const SLOPE = curve([[-430, 0], [-350, -40], [-270, -92], [-200, -132], [-140, -146], [-70, -132], [20, -100], [130, -66], [240, -38], [340, -16], [430, 0]], false, 8)

// People -----------------------------------------------------------------------------------------

/** An arm or a leg: a line of colour on a black one. */
const limb = (p: Print, colour: string, width: number, path: Path, ink = 1.9): void => {
  const bent = curve(path, false, 5)
  p.line(bent, width + ink * 2).line(bent, width, colour)
}

/** A leaf hat from the side. (x, y) is the middle of its brim. */
const hat = (p: Print, x: number, y: number, r = 27, turn = 0): void => {
  p.at(x, y, () => {
    p.shape(STRAW, [[-r, 2], [-1, -r * 0.72], [1, -r * 0.72], [r, 2], [0, 6]], 2)
    p.lines([[[-r * 0.5, 2], [-1, -r * 0.62]], [[r * 0.5, 2], [1, -r * 0.62]]], 0.9, '#b98a4a')
  }, turn)
}

/** A head that looks to the right, with hair at the back of it. `eye` 0 is asleep. */
const head = (p: Print, x: number, y: number, r: number, { hair = C.black as string, eye = 1, smile = 1 } = {}): void => {
  p.shape(C.skin, oval(x, y, r, r * 1.08), 1.9)
  p.fill(hair, curve([[x - r * 1.04, y + r * 0.6], [x - r * 1.12, y - r * 0.5], [x - r * 0.3, y - r * 1.16], [x + r * 0.7, y - r * 0.9], [x + r * 0.2, y - r * 0.5], [x - r * 0.4, y - r * 0.2], [x - r * 0.5, y + r * 0.5]], true, 4), 0)
  if (eye) p.dot(x + r * 0.5, y - r * 0.02, r * 0.14)
  else p.line(curve([[x + r * 0.26, y], [x + r * 0.5, y + r * 0.14], [x + r * 0.74, y]], false, 3), 1.2)
  p.line(curve([[x + r * 0.3, y + r * 0.5], [x + r * 0.56, y + r * (0.5 + 0.16 * smile)], [x + r * 0.84, y + r * 0.44]], false, 3), 1.3)
  p.fill(C.pink, oval(x + r * 0.12, y + r * 0.34, r * 0.24, r * 0.18), 0)
}

/** Somebody squatting the way only people who learned it as children can: heels on the ground, for hours. Looks to the right. */
const squat = (p: Print, coat: string, trousers: string, hand: Pt): void => {
  limb(p, trousers, 9, [[-9, -13], [17, -30], [9, -5]])
  p.shape(C.skin, oval(14, -2.4, 8.4, 3.2), 1.6)
  p.shape(coat, curve([[-17, -10], [-17, -32], [-8, -51], [6, -53], [13, -42], [8, -22], [0, -8]], true), 2.2)
  limb(p, trousers, 9.4, [[-5, -11], [21, -27], [14, -4]])
  p.shape(C.skin, oval(19, -1.6, 8.6, 3.3), 1.6)
  limb(p, coat, 6.6, [[1, -44], [(hand[0] + 1) * 0.52, hand[1] * 0.5 - 14], hand])
  p.shape(C.skin, oval(hand[0], hand[1], 3.6), 1.4)
}

/** The weave of a basket boat, or the meshes of a net: slanting lines both ways. */
const weave = (p: Print, shape: Path, box: readonly [x0: number, y0: number, x1: number, y1: number], gap: number, colour: string, width: number): void => {
  const [x0, y0, x1, y1] = box
  const h = y1 - y0
  const thin = width * 1.4
  p.inside(shape, () => {
    for (let x = x0 - h; x < x1; x += gap) for (const [a, b] of [[y1, y0], [y0, y1]] as const) p.fill(colour, [[x, a], [x + h, b], [x + h + thin, b], [x + thin, a]], 0)
  })
}

/** A blossom of the yellow mai: the one flower without which there is no Tết in the south. */
const bloom = (p: Print, x: number, y: number, r: number): void => {
  p.shape('#ffcf3f', Array.from({ length: 15 }, (_, i): Pt => [x + Math.cos(i * 0.419 + x) * r * (i % 3 ? 1 : 0.62), y + Math.sin(i * 0.419 + x) * r * (i % 3 ? 1 : 0.62)]), 1.2).dot(x, y, r * 0.24, C.brick)
}

// Boats ------------------------------------------------------------------------------------------

/** A basket boat upside down on the sand, drying: a bowl of bamboo two and a half metres wide. */
const bowlDown = (p: Print, w: number, colour: string, rim: string): void => {
  const [k, h] = [w / 2, w * 0.3]
  const dome = curve([[-k, -5], [-k * 0.9, -h * 0.55], [-k * 0.55, -h * 0.92], [0, -h * 1.04], [k * 0.55, -h * 0.92], [k * 0.9, -h * 0.55], [k, -5]], false, 6)
  p.fill('#c98f4c', oval(8, 0, k * 1.06, 5.5), 0)
  p.shape(colour, dome, 2.4)
  weave(p, dome, [-k, -h * 1.1, k, 0], 12, blend(colour, C.black, 0.3), 1)
  p.shape(rim, curve([[-k - 3, -7], [0, -3], [k + 3, -7], [k + 3, 0], [0, 4], [-k - 3, 0]], true, 5), 2)
  for (let x = -k + 6; x < k; x += 13) p.line([[x, -4], [x + 3, 1]], 1)
}

/** Where the pupil sits in the eye of a boat, in centimetres from the middle of the bow. */
const EYES = [{ x: 126, y: -33, wide: 17, high: 12 }, { x: 122, y: -33, wide: 24, high: 8 }] as const

/**
 * A fishing boat, home for Tết like everybody. Down here the eye is round; further north it grows long and narrow, and gets a tail. The pupil is painted later:
 * it moves.
 */
const boat = (p: Print, kind: 0 | 1, words: string): void => {
  const { x, y, wide, high } = EYES[kind]
  const cabin = kind ? C.yellow : C.white
  // Masts, ropes and pennants, all blown the same way.
  p.line([[-60, -40], [-60, -128]], 4.6).line([[-60, -40], [-60, -128]], 2.2, C.ochre).lines([[[-60, -126], [-186, -56]], [[-60, -126], [150, -76]]], 1.2)
  for (const [t, colour] of [[0.2, C.red], [0.36, C.yellow], [0.52, C.white], [0.68, C.red]] as const) {
    const [fx, fy] = [-60 + 210 * t, -126 + 50 * t]
    p.shape(colour, [[fx, fy], [fx + 13, fy + 3], [fx - 6, fy + 17]], 1.3)
  }
  // The cabin with its little windows, and nets in a heap before it.
  p.shape(cabin, rect(-150, -100, 74, 52, 2), 2.2).shape(C.brick, rect(-158, -107, 92, 9, 2), 2)
  for (const wx of [-140, -116]) p.shape('#24505f', rect(wx, -90, 16, 16, 1), 1.6)
  p.shape(C.brown, rect(-94, -92, 13, 42, 1), 1.6)
  const heap = curve([[-36, -44], [-30, -62], [-4, -72], [24, -66], [44, -48], [40, -40], [-30, -40]], true)
  p.shape(NET, heap, 2)
  weave(p, heap, [-40, -76, 48, -38], 9, blend(NET, C.black, 0.42), 0.9)
  for (const bx of [-22, -4, 16, 32]) p.shape(C.red, oval(bx, -48 - (bx % 3) * 2, 4.4), 1.2)
  // The hull: a high bow, a low middle, blue to the water and red under it.
  const hull = curve([[-196, -56], [-170, -48], [-80, -40], [20, -40], [96, -52], [150, -76], [186, -98], [182, -66], [160, -28], [128, 0], [80, 12], [-120, 12], [-172, 0], [-190, -26]], true, 7)
  // On a narrow page there is so much beach that it lies on the sand, on rollers, to have its bottom painted before the year is out.
  p.faint(0.3, () => p.fill('#5a2f14', curve([[-176, 11], [-60, 8], [120, 9], [176, 13], [120, 20], [-120, 20]], true, 5), 0))
  for (const x of [-112, -14, 74]) p.shape(C.brown, oval(x, 14, 8.6, 6.4), 2).dot(x, 14, 1.6, C.ochre)
  p.shape(HULL, hull, 2.8)
  p.inside(hull, () => {
    p.fill('#a5402a', curve([[-200, -8], [-100, 0], [40, 0], [120, -8], [190, -34], [190, 20], [-200, 20]], true, 6), 0)
    for (const [down, thick, colour] of [[-3.5, 7, C.red], [6.6, 4.6, C.yellow]] as const) {
      const stripe = curve([[-198, -48 + down], [-80, -31 + down], [20, -31 + down], [98, -43 + down], [152, -67 + down], [188, -90 + down]])
      p.fill(colour, [...stripe, ...stripe.slice().reverse().map(([x, y]): Pt => [x, y + thick])], 0)
    }
    p.line(curve([[-198, -8], [-100, 0], [40, 0], [120, -8], [190, -34]]), 1.8)
  })
  p.line(hull, 2.8, C.black, true)
  p.text(words, 18, -9, 13, C.white)
  // The eye.
  const lid = kind
    ? curve([[x - wide * 1.75, y + 4], [x - wide * 0.7, y - high * 0.7], [x + wide * 0.2, y - high], [x + wide, y - high * 0.9], [x + wide * 0.7, y + high * 0.5], [x - wide * 0.2, y + high], [x - wide, y + high * 0.8]], true, 6)
    : oval(x, y, wide, high)
  p.shape(C.black, kind ? lid : oval(x, y, wide + 4, high + 4), 1.2)
  p.fill(C.white, oval(x, y, wide * (kind ? 0.86 : 1), high * (kind ? 0.76 : 1)), 0).dot(x - wide * 0.3, y, high * 0.62)
}

/** The boats see everything. They have never seen a goat go by up there, and follow it. */
const pupil = (kind: 0 | 1) => ({ g, past }: Live): void => {
  const { x, y, wide, high } = EYES[kind]
  g.fillStyle = C.white
  g.beginPath()
  g.ellipse(x + 0.9, y + 0.7, wide * (kind ? 0.86 : 1), high * (kind ? 0.76 : 1), 0, 0, 7)
  g.fill()
  const look = Math.max(-1, Math.min(1, (past * 1.5 - 3) / 2.6))
  const r = high * 0.66
  const [px, py] = [x + look * (wide - r - (kind ? 5 : 2)), y - high * 0.2 * (1 - Math.abs(look))]
  g.fillStyle = C.black
  g.beginPath()
  g.arc(px, py, r, 0, 7)
  g.fill()
  g.fillStyle = C.white
  g.beginPath()
  g.arc(px + r * 0.3, py - r * 0.36, r * 0.28, 0, 7)
  g.fill()
}

/** A tree of hair: plumes that start at the trunk and hang to the left, longer on the side the wind blows to. */
const casuarina = (p: Print, x: number, h: number): void => {
  const lean = h * (0.16 + p.random() * 0.1)
  const trunk = curve([[x, 2], [x - lean * 0.1, -h * 0.4], [x - lean, -h * 0.97]], false, 8)
  p.line(trunk, 2, '#6f4c31')
  for (let k = 0; k < 9; k++) {
    const t = 0.2 + k * 0.088
    const [cx, cy] = trunk[Math.round(t * (trunk.length - 1))]!
    const s = h * (0.42 - t * 0.3) * (0.8 + p.random() * 0.4)
    for (const [side, long] of [[1, 0.6], [-1, 1]] as const) {
      const [l, up] = [s * long * side, s * (0.3 + p.random() * 0.16)]
      p.fill(side > 0 ? '#5f7345' : k % 2 ? '#84925a' : '#6f804b', curve([[cx, cy + s * 0.1], [cx + l * 0.42, cy - up], [cx + l * 0.98, cy - up * 0.2], [cx + l * 1.1 - s * 0.12, cy + s * 0.26], [cx + l * 0.62, cy + s * 0.02]], true, 4), 0)
    }
  }
}

// Dragon fruit -----------------------------------------------------------------------------------

/** One arm of the cactus: fat, with a scalloped edge, and thinner where it ends. */
const arm = (spine: Path, half: number): Pt[] => {
  const side = (s: 1 | -1): Pt[] => spine.map(([x, y], i): Pt => {
    const [[x0, y0], [x1, y1]] = [spine[Math.max(0, i - 1)]!, spine[Math.min(spine.length - 1, i + 1)]!]
    const long = Math.hypot(x1 - x0, y1 - y0) || 1
    const k = s * half * (0.74 + 0.34 * Math.abs(Math.sin(i * 0.95))) * Math.min(1, 0.35 + (spine.length - 1 - i) * 0.3)
    return [x - ((y1 - y0) / long) * k, y + ((x1 - x0) / long) * k]
  })
  return [...side(1), ...side(-1).reverse()]
}

/** A cactus as tall as a man: it climbs a post, spills over the top and hangs down to your knees, as if it had just washed its hair. */
const dragon = (p: Print): void => {
  p.fill('#cf7936', oval(4, 0, 62, 7), 0).shape(C.grey, [[-7, 0], [-6, -160], [6, -160], [7, 0]], 2.2)
  for (const [x, colour] of [[-7, C.leaf], [7, C.green]] as const) p.shape(colour, arm(curve([[x, -2], [x * 1.3, -50], [x * 0.7, -100], [x * 0.4, -150]], false, 7), 6.4), 1.9)
  const arms: readonly (readonly [reach: number, top: number, end: number, colour: string])[] = [
    [-34, -168, -84, C.leaf], [38, -170, -92, C.leaf], [-62, -158, -76, C.leaf], [66, -160, -68, C.leaf],
    [-50, -176, -52, C.green], [54, -176, -46, C.green], [-22, -174, -66, C.green], [24, -176, -58, C.green], [-74, -150, -98, C.green], [2, -168, -92, C.green],
  ]
  for (const [reach, top, end, colour] of arms) {
    const spine = curve([[reach * 0.06, -150], [reach * 0.46, top], [reach * 0.92, top + 24], [reach * 1.04, (top + end) / 2 + 6], [reach, end]], false, 7)
    p.shape(colour, arm(spine, 8), 2)
    p.line(spine.slice(3, -2), 1.3, colour === C.leaf ? '#234a35' : C.leaf)
  }
  // The fruit: red, with green flames, exactly in time for the altar.
  for (const [x, y, a] of [[-50, -46, 0.1], [54, -40, -0.1], [-75, -92, 0.2], [67, -62, -0.15], [-22, -60, 0]] as const) p.at(x, y, () => fruit(p, 0, 4, 1.15), a)
}

const fruit = (p: Print, x: number, y: number, size: number): void => {
  p.at(x, y, () => {
    p.lines([[[-6, -4], [-11, -10]], [[6, -4], [11, -10]], [[-3, -8], [-5, -14]], [[3, -8], [5, -14]]], 3.4, C.black).lines([[[-6, -4], [-10, -9]], [[6, -4], [10, -9]], [[-3, -8], [-5, -13]], [[3, -8], [5, -13]]], 1.8, '#a9b85c')
    p.shape('#d8365a', curve([[0, -10], [8, -5], [9, 4], [0, 11], [-9, 4], [-8, -5]], true, 5), 1.8)
    p.lines([curve([[-7, 1], [-2, -3], [0, 3]]), curve([[1, 5], [5, 0], [7, 3]])], 1.6, '#a9b85c')
  }, 0, size, size)
}

/** For Tết it has to flower in the dark months, so the growers keep it awake: bulbs on wires over every row. By day they only look odd. */
const wires = ({ g }: Live): void => {
  g.lineWidth = 1.6
  g.strokeStyle = C.black
  g.beginPath()
  for (let i = -2; i < 2; i++) {
    g.moveTo(i * 285, -182)
    g.quadraticCurveTo(i * 285 + 142, -158, i * 285 + 285, -182)
  }
  g.stroke()
  g.fillStyle = C.yellow
  g.beginPath()
  for (let i = -2; i < 2; i++) for (const t of [0.18, 0.5, 0.82]) {
    const [x, y] = [i * 285 + 285 * t, -182 + 48 * t * (1 - t) + 8]
    g.moveTo(x + 5, y)
    g.ellipse(x, y, 5, 6.4, 0, 0, 7)
  }
  g.fill()
  g.stroke()
}

// The fleet --------------------------------------------------------------------------------------

const WOOD = '#5a3a24'
/** One oar, standing up in a round boat, and it goes where he wants. Try it. */
const rower = (p: Print, ink: number, row: number): void => {
  p.shape('#3b3a44', [[-9, -13], [-8, -27], [2, -27], [4, -13]], ink * 0.7).shape(['#d9583a', '#f0b63c', '#d9583a'][row]!, curve([[-10, -25], [-8, -40], [0, -42], [5, -36], [4, -25]], true, 4), ink * 0.8)
  p.line([[2, -36], [15, -30]], 4, C.skin).line([[8, -44], [21, 3]], ink * 0.9, WOOD).dot(0, -46, 5, C.skin)
}
/** The basket everybody goes ashore in: woven, round, and tarred. */
const basket = (p: Print, ink: number, oar: boolean): void => {
  p.lens(0, 4, 78, 7, '#123f4a', 0.42).lens(1, 8, 46, 5, '#a06a35', 0.6).lens(3, 12, 22, 2.6, '#a06a35', 0.5)
  const bowl: Path = [[-29, -14], ...curve([[-29, -14], [-26, -4], [-15, 5], [0, 8], [15, 5], [26, -4], [29, -14]], false, 5), [29, -14]]
  p.inside(rect(-60, -90, 120, 92.4, 0), () => {
    p.shape('#b8763a', bowl, ink)
    p.inside(bowl, () => p.fill('#8a5326', curve([[8, -14], [12, -4], [6, 9], [34, 9], [34, -14]], true, 4), 0).lines([[[-24, -8], [-10, 6]], [[-14, -8], [2, 8]], [[-3, -8], [12, 6]], [[8, -8], [20, 3]],
      [[-10, -8], [-24, 2]], [[3, -8], [-14, 6]], [[16, -8], [0, 8]]], ink * 0.42, '#7a4720'))
  })
  p.shape('#5d3317', oval(0, -14, 29, 6.4), ink * 0.9).line(oval(0, -14, 29, 6.4, 0, Math.PI), 4, '#d9583a')
  if (oar) p.line([[-13, -17], [22, -13]], 2.6, C.ochre)
}

/**
 * A boat of the fleet, a hundred units from stern to bow, with its bow to the wind like all the others. 0 has lamps to bring up the squid at night, 1 its branch
 * of mai for Tết, 2 the net up to dry, 3 is asleep under a sheet, in 4 somebody is fishing, on 7 the dog keeps watch. `ink` is how thick a line has to be here
 * to be a line on the page, `row` changes the paint.
 */
const skiff = (p: Print, kind: number, ink: number, row: number): void => {
  const small = kind === 4
  const paint = ['#3b8cc2', '#2a6da6', '#57a6d4', '#3a80b5', '#2f8f9c'][(kind + row * 2) % 5]!
  const hull = small ? curve([[-34, -15], [-20, -11], [8, -10], [26, -14], [40, -24], [37, -10], [28, 1], [16, 4], [-24, 4], [-32, -2]], true, 5)
    : curve([[-49, -21], [-40, -17], [-18, -13], [10, -13], [28, -17], [41, -25], [51, -36], [49, -22], [43, -9], [34, 1], [18, 5], [-32, 5], [-43, 1], [-47, -8]], true, 5)
  const rail = small ? curve([[-36, -14.4], [-20, -10], [8, -9], [26, -13], [42, -23.6]]) : curve([[-51, -20.6], [-40, -16], [-18, -12], [10, -12], [28, -16], [41, -24], [53, -37]])
  const cabin = [C.white, C.yellow, '#bfe0dc', '#5aa7c9', '#7a4b3f'][kind % 7]!
  // What the water gives back of it: not much, and never for long.
  p.lens(-2, 4, small ? 90 : 122, 8, '#123f4a', 0.42).lens(0, 7.4, small ? 56 : 80, 4.4, paint, 0.75).lens(-6, 11.4, small ? 30 : 46, 2.8, paint, 0.6).lens(small ? -3 : -25, 14.6, 20, 2.4, cabin, 0.55)
  if (small) {
    p.shape(cabin, curve([[-15, -9], [-13, -22], [-3, -26], [5, -20], [6, -9]], true, 4), ink * 0.8).line([[1, -19], [11, -21]], 3.4, C.skin).shape(STRAW, [[-17, -23], [-3, -34], [11, -23]], ink * 0.8)
    p.line([[5, -18], [27, -39]], ink * 0.7, C.ochre).line([[27, -39], [32, -14]], ink * 0.35, C.white)
  } else {
    p.line([[-6, -13], [-6, -60]], ink * 0.9, WOOD).lines([[[-6, -58], [-46, -22]], [[-6, -58], [48, -35]]], ink * 0.45, WOOD)
    if (kind === 2) p.shape(NET, curve([[-6, -52], [8, -40], [31, -31], [13, -17], [-4, -15]], true, 4), ink * 0.7)
    if (kind === 3) p.shape(cabin, curve([[-42, -15], [-38, -32], [-20, -37], [0, -31], [6, -15]], true, 4), ink * 0.9).line([[-24, -36], [-22, -16]], ink * 0.5, '#2c5f7a')
    else {
      p.shape(cabin, rect(-40, -35, 25, 22, 1), ink * 0.9).shape([C.brick, '#d9583a', '#2c5f7a'][kind % 7]!, rect(-43, -39, 31, 5.4, 1), ink * 0.8)
      p.fill('#24505f', rect(-36, -30, 6.6, 7, 0), 0).fill('#24505f', rect(-26, -30, 6.6, 7, 0), 0)
    }
    if (kind === 0 || kind === 3) {
      p.line([[-2, -35], [38, -35]], ink * 0.6, WOOD).line([[36, -35], [36, -22]], ink * 0.6, WOOD)
      for (const x of [4, 13, 22, 31]) p.dot(x, -30, 3, '#ffe9a8')
    }
    if (kind === 1) {
      p.shape(C.red, [[11, -22], [22, -22], [20, -12], [13, -12]], ink * 0.6).lines([[[16, -22], [18, -30], [12, -40]], [[18, -30], [27, -40]], [[17, -26], [27, -30]]], ink * 0.6, WOOD)
      for (const [x, y] of [[12, -40], [8, -35], [15, -34], [19, -41], [27, -41], [24, -35], [29, -31], [21, -29]] as const) p.dot(x, y, 2.9, '#ffcf3f')
    }
    if (kind === 7) {
      p.shape(C.ochre, curve([[14, -13], [15, -25], [23, -28], [27, -38], [35, -37], [40, -32], [33, -29], [31, -18], [31, -12]], true, 4), ink * 0.7).line(curve([[15, -22], [9, -27], [11, -33]]), 2.6, C.ochre).dot(34, -33.6, 1.3)
      p.fill(C.brown, [[27, -37], [25, -28], [30, -32]], 0)
    }
    if (kind === 2) p.shape(C.red, oval(16, -16, 5), ink * 0.6).shape(C.yellow, oval(25, -18, 4.4), ink * 0.6)
    p.shape(kind === 1 ? C.yellow : C.red, [[-6, -61], [-24, -58], [-22, -51], [-6, -50]], ink * 0.6)
    if (kind !== 1) p.dot(-14.5, -55.4, 2.3, C.yellow)
  }
  p.line([small ? [38, -17] : [47, -24], small ? [52, 2] : [64, 3]], ink * 0.4, '#e9dcb4')
  p.inside(rect(-70, -90, 140, 92.4, 0), () => {
    p.shape(paint, hull, ink * 1.1)
    p.inside(hull, () => {
      p.fill(blend(paint, '#123f4a', 0.28), curve([[-50, -6], [-10, -5], [26, -8], [50, -26], [50, 8], [-50, 8]], true, 5), 0)
      p.fill('#a5402a', curve([[-50, -3], [-10, -0.6], [26, -1], [48, -8], [50, 8], [-50, 8]], true, 5), 0)
      p.line(rail, 5.4, kind === 1 ? '#e06a3c' : C.red).line(rail.map(([x, y]): Pt => [x, y + 3.6]), 1.9, kind === 2 ? C.white : C.yellow)
    })
    p.line(hull, ink * 1.1, C.black, true)
  })
  const [ex, ey, er] = small ? [27, -8, 3.8] : [37, -13, 5]
  p.dot(ex, ey, er + ink * 0.55, C.black).dot(ex, ey, er, C.white).dot(ex + er * 0.2, ey, er * 0.5, C.black)
}

/**
 * The bay from above, half a metre of it to a figure and the row by the beach first. 0 to 4 and 7 are boats, 5 an empty basket, 6 one on its way, 8 one that spins.
 * The police stop you at 22: the dog and the one that spins lie where you then have time to look.
 */
const BAY = [
  '..5..1...4..6..0..2...5..3.4...1...5..1..0..3...6..4...1...5..2.....1...3...4...6...0...5..1...2..4.',
  '.3....5....1....4....2....0...5...3....4.....1...8...3..2....0....6....5...2.....3...1...4...0...5..',
  '...0....2....3.....5...1....6...0....2.....4...7....0.....5....3.....1...4....0....5...2....6...3...',
] as const
const ROWS = [{ k: 0.662, long: 27 }, { k: 0.785, long: 35 }, { k: 0.93, long: 44 }] as const
/** Where somebody already is: on a wide page the big boats and the family with its net come down to the water, on a narrow one two are being rowed ashore. */
const TAKEN = { wide: [[9.5, 1.2, 0], [16, 1.75, 2], [25, 1.5, 0], [41.5, 1.75, 2], [47, 1.45, 2]], narrow: [[21, 0.85, 1], [39, 0.85, 1]] } as const
/** Every one of them is printed once for each row, as small as it will be seen, and then lies there many times. */
const printed = new Map<string, HTMLCanvasElement>()

/** Before Tết all of Mũi Né lies at anchor in the bay, and nobody has told the sea to keep still. */
function fleet(f: Field, depth: (y: number) => number): void {
  const { g, w, top, foot, time } = f
  // By the shape of the page and not by how near the camera is, or they would jump when it steps back.
  const wide = w > foot * 1.1
  const dots = Math.min(3, Math.max(2, Math.round(g.getTransform().a * 2) / 2))
  for (const [row, { k, long }] of ROWS.entries()) {
    const y = top + (foot - top) * k
    const d = depth(y)
    const reach = (w / 2 + 50) / f.m(d)
    const s = (long * (wide ? 1.16 : 1)) / 100
    const lay = (kind: number): void => {
      const name = [row, kind, s, dots].join()
      let print = printed.get(name)
      if (!print) {
        print = document.createElement('canvas')
        print.width = Math.ceil(140 * s * dots)
        print.height = Math.ceil(84 * s * dots)
        const own = print.getContext('2d')!
        own.scale(s * dots, s * dots)
        own.translate(68, 66)
        const p = new Print(own, s * dots, kind + 7)
        if (kind === 5 || kind === 6) basket(p, 1 / s, kind === 5)
        else if (kind < 9) skiff(p, kind, 1 / s, row)
        if (kind === 6 || kind === 9) rower(p, 1 / s, row)
        if (kind === 6 || kind === 10) p.shape(STRAW, [[-12, -47], [0, -57], [13, -47]], 0.8 / s)
        printed.set(name, print)
      }
      g.drawImage(print, -68 * s, -66 * s, 140 * s, 84 * s)
    }
    for (let i = Math.max(0, Math.floor((f.at - reach) * 2)); i < Math.min(BAY[row]!.length, (f.at + reach) * 2); i++) {
      const what = BAY[row]![i]!
      const luck = Math.abs(Math.sin(i * 127.1 + row * 31.7) * 43758.5453) % 1
      const at = (i + 0.35 + luck * 0.3) / 2
      if (what === '.' || TAKEN[wide ? 'wide' : 'narrow'].some(([x, half, rows]) => row <= rows && Math.abs(at - x) < half)) continue
      g.save()
      g.translate(f.x(at, d), y + Math.sin(time * 1.1 + i * 2.3) * 0.8)
      if (what === '8') {
        // That is how they show off to the children on the beach. He gets dizzy last.
        g.strokeStyle = '#fff6e0'
        g.lineWidth = 1
        for (const late of [0, 0.5]) {
          const t = (time * 0.7 + late) % 1
          g.globalAlpha = 0.7 * (1 - t)
          g.beginPath()
          g.ellipse(0, 1.5, long * (0.36 + t * 0.4), long * (0.09 + t * 0.1), 0, 0, 7)
          g.stroke()
        }
        g.globalAlpha = 1
        const turn = Math.cos(time * 2.6)
        g.rotate(Math.sin(time * 2.6) * 0.13)
        lay(5)
        const thin = (turn < 0 ? -1 : 1) * (0.4 + Math.abs(turn) * 0.6)
        g.scale(thin, 1)
        lay(9)
        g.scale(1 / thin, 1)
        lay(10)
      } else {
        g.rotate(Math.sin(time * 0.9 + i * 1.7 + row * 2) * 0.035)
        const size = 0.92 + luck * 0.16
        g.scale(size, size)
        lay(Number(what))
      }
      g.restore()
    }
  }
}

// What moves -------------------------------------------------------------------------------------

/** A drawing that `live` may lay wherever it likes. It is printed when it is first needed. */
const stamp = (w: number, h: number, under: number, draw: (p: Print) => void): ((g: CanvasRenderingContext2D, x: number, y: number, turn: number, alpha?: number) => void) => {
  const px = 1.7
  let image: HTMLCanvasElement | undefined
  return (g, x, y, turn, alpha = 1) => {
    if (!image) {
      image = document.createElement('canvas')
      image.width = w * px
      image.height = (h + under) * px
      const own = image.getContext('2d')!
      own.scale(px, px)
      own.translate(w / 2, h)
      draw(new Print(own, px, w))
    }
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    g.globalAlpha = alpha
    g.drawImage(image, -w / 2, -h, w, h + under)
    g.restore()
  }
}

const THIN = '#3f1c0e'
/** Someone small and far away on a sheet of plastic. */
const sitter = (p: Print, x: number, coat: string, hair: string, arms: readonly Path[], r = 7): void => {
  p.line(curve([[x - 2, -4], [x + 8, -9], [x + 16, -4]], false, 4), 6, THIN).line(curve([[x - 2, -4], [x + 8, -9], [x + 16, -4]], false, 4), 3.6, C.blue)
  p.shape(coat, curve([[x - 7, -2], [x - 8, -14], [x - 2, -21], [x + 4, -20], [x + 6, -10], [x + 4, -2]], true, 5), 1.3, THIN)
  for (const a of arms) p.line(a, 4.6, THIN).line(a, 2.6, C.skin)
  p.shape(C.skin, oval(x, -20 - r, r, r * 1.05), 1.3, THIN)
  p.fill(hair, curve([[x - r * 1.1, -19 - r * 0.6], [x - r * 1.5, -20 - r * 1.6], [x - r * 0.4, -20 - r * 2.2], [x + r * 0.8, -20 - r * 1.8], [x + r * 0.2, -20 - r * 1.5], [x - r * 0.4, -20 - r]], true, 4), 0)
  p.dot(x + r * 0.5, -20 - r, 1).line(curve([[x + r * 0.2, -17 - r * 0.6], [x + r * 0.5, -16.4 - r * 0.6], [x + r * 0.8, -17.4 - r * 0.6]], false, 3), 1, THIN)
}
const sheet = (p: Print, long: number, colour: string): void => {
  p.shape(colour, curve([[-long / 2, 0], [0, 3], [long / 2 - 8, 1], [long / 2 + 3, -12], [long / 2 + 6, -11], [long / 2, 3], [0, 6], [-long / 2, 3]], true, 5), 1.3, THIN)
}
/** Sister and brother; a boy who prefers it head first; and Grandfather, who only came along to look after them. */
const SLEDS = [
  stamp(84, 56, 10, (p) => {
    sheet(p, 56, '#3f8fb5')
    sitter(p, -14, C.red, C.black, [[[-15, -17], [-22, -28], [-25, -38]], [[-9, -17], [-4, -29], [-2, -39]]])
    sitter(p, 7, C.yellow, C.black, [[[10, -14], [19, -20], [26, -30]], [[5, -15], [0, -24], [4, -33]]], 6.2)
  }),
  stamp(84, 34, 10, (p) => {
    sheet(p, 56, C.red)
    p.line([[-26, -4], [-8, -7]], 7, THIN).line([[-26, -4], [-8, -7]], 4.4, C.dark).line([[-34, -8], [-26, -5]], 4.4, THIN).line([[-34, -8], [-26, -5]], 2.6, C.skin)
    p.shape('#5f9f6b', curve([[-10, -2], [-10, -12], [4, -16], [14, -14], [15, -5], [4, -1]], true, 5), 1.3, THIN)
    p.line([[12, -9], [26, -10], [34, -14]], 4.6, THIN).line([[12, -9], [26, -10], [34, -14]], 2.6, C.skin)
    p.shape(C.skin, oval(18, -19, 7, 7.2), 1.3, THIN).fill(C.black, curve([[11, -18], [10, -26], [17, -29], [24, -26], [19, -24], [14, -20]], true, 4), 0).dot(22, -19, 1).shape(C.white, curve([[19, -15], [23, -15.6], [21, -13]], true, 3), 0.8, THIN)
  }),
  stamp(84, 60, 10, (p) => {
    sheet(p, 56, C.yellow)
    p.line(curve([[-8, -4], [8, -11], [20, -4]], false, 4), 7, THIN).line(curve([[-8, -4], [8, -11], [20, -4]], false, 4), 4.4, C.dark).shape(C.black, oval(22, -5, 4, 2.4), 1, THIN)
    p.shape(C.white, curve([[-15, -2], [-15, -20], [-8, -29], [1, -28], [3, -14], [0, -2]], true, 5), 1.4, THIN)
    p.line([[-4, -24], [6, -28], [-1, -45]], 4.8, THIN).line([[-4, -24], [6, -28], [-1, -45]], 2.8, C.white)
    p.shape(C.skin, oval(-5, -37, 7.4, 8), 1.4, THIN).fill('#d6cebd', curve([[-12, -36], [-13, -42], [-8, -44], [-9, -38]], true, 3), 0).dot(-1, -37, 1).fill('#d6cebd', curve([[-4, -32], [2, -33], [1, -26], [-2, -25]], true, 3), 0).line([[-2, -34], [2, -34.4]], 1.6, '#d6cebd')
    p.shape(C.dark, curve([[-16, -43], [-10, -46], [-9, -53], [1, -53], [3, -46], [7, -43], [-4, -41]], true, 3), 1.3, THIN)
  }),
]
const [START, END] = [-128, 372]
/** They come down one after another, all day long, and they are faster than you. */
const children = ({ g, time }: Live): void => {
  const every = 2.7
  SLEDS.forEach((sled, i) => {
    const t = ((time + i * every) % (every * SLEDS.length)) / 2.15
    if (t > 1.2) return
    const x = START + (END - START) * Math.min(1, t ** 1.45)
    const y = heightAt(SLOPE, x)
    const turn = Math.atan2(heightAt(SLOPE, x + 14) - y, 14)
    const out = Math.max(0, Math.min(1, (t - 1) / 0.2))
    // Sand sprays up behind them, and hides how it ends.
    g.fillStyle = '#ffe0a0'
    for (let k = 0; k < 6; k++) {
      const q = (k + 1) / 6
      const back = x - q * 62 * Math.min(1, t * 2.4)
      if (back < START) continue
      g.globalAlpha = 0.8 * (1 - q) * (1 - out)
      g.beginPath()
      g.ellipse(back, heightAt(SLOPE, back) - 3 - q * 11, 5 + q * 11, 3 + q * 7, 0, 0, 7)
      g.fill()
    }
    g.globalAlpha = 1
    if (out < 1) sled(g, x, y + 2, turn, 1 - out)
  })
}

/** Two women with shoulder poles on their way over the dune, their cow behind them. When you stop, they stop too, and look. */
const ridgeway = ({ g, time, past }: Live): void => {
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const walk = -44 + past * 1.7
  const line = (width: number, colour: string, ...points: Pt[]): void => {
    g.lineWidth = width
    g.strokeStyle = colour
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    g.stroke()
  }
  const foot = (x: number): number => heightAt(SKYLINE, x) + 1.5
  // What they have trodden since you saw them first.
  g.fillStyle = '#a9562a'
  g.beginPath()
  for (let x = -106, i = 0; x < walk - 12; x += 7, i++) {
    const y = foot(x) + 5 + (i % 2) * 2.4
    g.moveTo(x + 1.6, y)
    g.ellipse(x, y, 1.6, 1.1, 0, 0, 7)
  }
  g.fill()
  for (const [dx, coat, tall] of [[0, '#d8432c', 18], [-24, '#fbf0d6', 17]] as const) {
    const x = walk + dx
    const y = foot(x)
    const s = Math.sin(x * 0.9) * 2.3
    line(2, THIN, [x - s, y], [x, y - 7], [x + s, y])
    line(4.6, coat, [x, y - 7.5], [x + 0.6, y - 12.6])
    const bob = Math.sin(x * 1.8) * 0.7
    line(1.1, THIN, [x - 13, y - 10.6 + bob], [x - 6, y - 12.6], [x + 7, y - 12.6], [x + 14, y - 10.6 + bob])
    for (const k of [-13, 14]) line(0.7, THIN, [x + k, y - 10.6 + bob], [x + k, y - 5 + bob])
    g.fillStyle = '#ffe9b8'
    g.beginPath()
    for (const k of [-13, 14]) {
      g.moveTo(x + k + 4, y - 4.6 + bob)
      g.ellipse(x + k, y - 4.6 + bob, 4, 2.2, 0, 0, 7)
    }
    // The hat, and a scarf that shows where the wind comes from.
    g.moveTo(x - 5.4, y - tall + 3)
    g.lineTo(x + 0.4, y - tall - 1.6)
    g.lineTo(x + 6.2, y - tall + 3)
    g.fill()
    line(1.3, dx ? C.blue : C.yellow, [x - 1, y - 13], [x - 6, y - 13.6 + Math.sin(time * 6 + dx) * 0.8], [x - 11, y - 12.6 + Math.sin(time * 6 + 1 + dx) * 1.4])
  }
  const cow = walk - 52
  const y = foot(cow)
  const s = Math.sin(cow * 0.8) * 1.6
  line(1.5, '#7a3f1d', [cow - 7 - s, y], [cow - 6, y - 5], [cow - 5 + s, y])
  line(1.5, '#7a3f1d', [cow + 5 - s, y - 1], [cow + 5, y - 6], [cow + 7 + s, y - 1])
  line(5.4, '#8f4d24', [cow - 6, y - 7.4], [cow + 5, y - 8.4])
  line(3, '#8f4d24', [cow + 7, y - 9], [cow + 11, y - 11.4])
  line(1, THIN, [cow + 10, y - 13], [cow + 12.4, y - 15])
  line(0.9, '#7a3f1d', [cow - 9, y - 8], [cow - 11, y - 3])
}

/** The dunes fly: that is what they are called here. All day long the wind lifts the sand off the edge and carries it across, more when it gusts. */
const flying = ({ g, time }: Live): void => {
  const gust = 0.42 + 0.58 * Math.max(0, Math.sin(time * 0.62) * 0.7 + Math.sin(time * 1.45 + 1) * 0.3)
  // How the air runs over the top: `k` 0 hugs the slope, 1 goes straight on.
  const [from, to] = [176, -250]
  const run = (k: number): Pt[] => Array.from({ length: 16 }, (_, i): Pt => {
    const t = i / 15
    const x = from + (to - from) * t
    const hug = heightAt(SKYLINE, x) - 3
    const roof = Math.min(hug, -340 - 40 * t)
    return [x, hug + (roof - hug) * k + Math.sin(t * 9 + time * 2.4 + k * 4) * 5 * t]
  })
  const veil = g.createLinearGradient(from, 0, to, 0)
  veil.addColorStop(0, '#ffeec400')
  veil.addColorStop(0.24, '#ffeec4d0')
  veil.addColorStop(0.55, '#ffeec466')
  veil.addColorStop(1, '#ffeec400')
  g.fillStyle = g.strokeStyle = veil
  g.globalAlpha = 0.62 * gust
  g.beginPath()
  for (const [x, y] of [...run(0), ...run(0.5 + 0.3 * gust).reverse()]) g.lineTo(x, y)
  g.fill()
  g.globalAlpha = 0.9 * gust
  g.lineCap = 'round'
  g.lineWidth = 1.5
  for (const [i, k] of [0.1, 0.24, 0.4, 0.58, 0.8].entries()) {
    g.setLineDash([34 + i * 9, 46 + ((i * 31) % 40)])
    g.lineDashOffset = -time * (130 + i * 14) - i * 50
    g.beginPath()
    for (const [x, y] of run(k)) g.lineTo(x, y)
    g.stroke()
  }
  // And off the edge further down.
  g.strokeStyle = '#ffe3ab'
  g.beginPath()
  for (const i of [12, 17, 21, 40, 46]) {
    const [x, y] = EDGE[i]!
    g.moveTo(x + 14, y - 3)
    g.quadraticCurveTo(x - 24, y - 15, x - 96, y - 4 + Math.sin(time * 2 + i) * 3)
  }
  g.globalAlpha = 0.75 * gust
  g.setLineDash([22, 58])
  g.lineDashOffset = -time * 90
  g.stroke()
  g.setLineDash([])
}

/** At noon the ground boils, and the far end of the plain swims. */
const shimmer = ({ g, time }: Live): void => {
  g.fillStyle = '#fff1cd'
  g.globalAlpha = 0.5
  g.beginPath()
  for (let i = 0; i < 11; i++) {
    const [x, y] = [-820 + i * 162 + Math.sin(time * 0.6 + i * 2) * 16, -3 + (i % 3) * 4 + Math.sin(time * 1.9 + i * 1.7) * 1.4]
    const w = 74 + 26 * Math.sin(time * 1.1 + i * 2.4)
    g.moveTo(x - w, y)
    g.quadraticCurveTo(x, y - 4.4, x + w, y)
    g.quadraticCurveTo(x, y + 4.4, x - w, y)
  }
  g.fill()
}

/**
 * Dã tràng, the crab that rolls the beach into little balls, all day, until the tide comes and makes it flat again. The country has a poem about
 * it. When something large rolls by up there it waits in its hole, and only its eyes stay outside.
 */
const crab = stamp(44, 24, 6, (p) => {
  for (const k of [-1, 1]) for (const [a, b] of [[8, 15], [12, 11], [14, 5]] as const) p.line(curve([[k * 7, -8], [k * a, -13], [k * (a + 5), -b + 6]], false, 3), 2, '#8a4a2a')
  p.shape('#e8a878', oval(0, -9, 10, 6.6), 1.6).lines([[[-3.4, -14], [-4, -20]], [[3.4, -14], [4, -20]]], 1.8).dot(-4, -20.4, 2.1).dot(4, -20.4, 2.1).line(curve([[-3, -7], [0, -5.6], [3, -7]]), 1.1)
  for (const k of [-1, 1]) p.shape('#e8a878', curve([[k * 9, -10], [k * 15, -15], [k * 17, -21], [k * 12, -18], [k * 8, -13]], true, 3), 1.4)
})
const crabs = ({ g, time, past }: Live): void => {
  g.fillStyle = '#d9a45c'
  g.beginPath()
  // Its work so far: rays of little balls round the hole.
  for (let i = 0; i < 54; i++) {
    const [a, r] = [(i % 9) * 0.698 + 0.3, 17 + Math.floor(i / 9) * 8.5 + (i % 2) * 3]
    const [x, y] = [Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.42]
    g.moveTo(x + 2.3, y)
    g.arc(x, y, 2.3, 0, 7)
  }
  g.fill()
  g.fillStyle = '#6b4526'
  g.beginPath()
  g.ellipse(0, 0, 9, 3.8, 0, 0, 7)
  g.fill()
  if (past > -1.4 && past < 3) {
    g.fillStyle = C.black
    g.beginPath()
    for (const x of [-3.6, 3.6]) {
      g.moveTo(x + 2.4, -7)
      g.arc(x, -7, 2.4, 0, 7)
      g.rect(x - 0.7, -7, 1.4, 7)
    }
    g.fill()
    return
  }
  // Out, sideways, very fast; a little work; back again.
  const t = (time * 0.24) % 1
  const x = t < 0.12 ? t / 0.12 : t < 0.8 ? 1 + Math.floor((t - 0.12) * 9) * 0.16 : (1 - t) * 10
  crab(g, x * 34, 3 + Math.sin(time * 30) * (t < 0.12 || t > 0.8 ? 0.8 : 0), 0)
}

/** The ball of a beach grass, as wide as a hand is long: the wind bowls it along all winter. Children race it. Nobody has ever won. */
const tumbling = ({ g, time }: Live): void => {
  const t = (time / 6.2) % 1
  const x = 560 - t * 1120
  const y = -15 - Math.abs(Math.sin(x * 0.021)) * 17
  g.fillStyle = '#cf7936'
  g.beginPath()
  g.ellipse(x, 0, 15 + y * 0.2, 3, 0, 0, 7)
  g.fill()
  g.translate(x, y)
  g.rotate(-x / 13)
  g.lineCap = 'round'
  for (const [width, colour] of [[3, C.black], [1.5, STRAW]] as const) {
    g.lineWidth = width
    g.strokeStyle = colour
    g.beginPath()
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI) / 9
      g.moveTo(-Math.cos(a) * 14, -Math.sin(a) * 14)
      g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14)
    }
    g.stroke()
  }
}

const cuts: Record<string, Cut> = {
  pale: {
    // The same sand further off, where the air has taken the colour out of it.
    w: 1100, h: 110, sharp: 0.5,
    draw(p) {
      const line = curve([[-550, 0], [-420, -26], [-280, -70], [-190, -92], [-60, -58], [60, -46], [190, -84], [270, -104], [380, -62], [470, -22], [550, 0]], false, 8)
      p.block('#f0d199', line, 0.4)
      p.block('#e6bd84', [...curve([[270, -104], [250, -76], [300, -52], [262, -24], [310, 0]], false, 6), [550, 0], ...line.filter(([x]) => x >= 270).reverse()], 0.3)
      p.block('#e6bd84', [...curve([[-190, -92], [-206, -66], [-160, -42], [-196, -20], [-150, 0]], false, 6), [40, 0], [-20, -30], ...line.filter(([x]) => x >= -190 && x < -70).reverse()], 0.3)
    },
  },
  hero: {
    w: 1810, h: 366, sharp: 0.75,
    draw(p) {
      const shade: Path = [...EDGE, [900, 0], ...SKYLINE.filter(([x]) => x >= TOP).reverse()]
      p.wash([[0, '#f7b55a'], [1, '#ef9c44']], SKYLINE)
      p.block(SHADE, shade, 0.4)
      combed(p, SKYLINE, EDGE, 2, 0.26, blend(LIT, KEY, 0.27), 1)
      // Where it is too steep the sand lets go, and runs down in tongues.
      p.inside(shade, () => {
        for (const [i, long, w] of [[14, 74, 15], [20, 92, 20], [27, 80, 17], [42, 70, 22], [49, 92, 26], [56, 60, 20]] as const) {
          const [x, y] = EDGE[i]!
          p.fill('#d06c34', curve([[x + 3, y + 1], [x + w * 0.9 + long * 0.35, y + long * 0.3], [x + long * 0.86, y + long * 0.62], [x + long * 0.6, y + long * 0.6], [x + w * 0.3 + long * 0.12, y + long * 0.3]], true, 5), 0)
        }
      })
      p.line(EDGE.map(([x, y]): Pt => [x - 2.6, y + 0.4]), 1.5, '#ffd08c').line(EDGE, 1.7, KEY)
      // Footprints, two by two, smaller the higher they get.
      for (let i = 2; i < TRAIL.length - 1; i += 1) {
        const [[x0, y0], [x, y]] = [TRAIL[i - 1]!, TRAIL[i]!]
        const [t, long] = [i / TRAIL.length, Math.hypot(x - x0, y - y0) || 1]
        const [side, s] = [(i % 2 ? 1 : -1) * (3 - t * 1.7), 2.5 - t * 1.3]
        p.fill('#a9562a', oval(x - ((y - y0) / long) * side, y + ((x - x0) / long) * side, s * 1.25, s), 0)
      }
      // She is up there already.
      p.at(118, heightAt(SKYLINE, 118) + 2, () => hooded(p), 0.12, 0.13)
      p.inside(SKYLINE, () => p.wash([[0, '#f8dca400'], [1, '#f8dca4e0']], rect(-905, -92, 1810, 96), undefined, undefined, 0))
    },
  },
  ridge: {
    // Quiet sand between the great dune and the plain, so that nothing here ends on a ruler.
    w: 900, h: 78, sharp: 0.6,
    draw(p) {
      const line = curve([[-450, 0], [-330, -24], [-190, -58], [-90, -72], [20, -54], [150, -30], [260, -44], [350, -26], [450, 0]], false, 8)
      const edge = curve([[-90, -72], [-104, -52], [-64, -34], [-92, -14], [-40, 0]], false, 6)
      p.wash([[0, '#f5b45f'], [0.75, '#f0a653'], [1, '#f0a65300']], line)
      p.wash([[0, '#dd8240'], [0.62, '#dd8240'], [1, '#dd824000']], [...edge, [180, 0], [120, -22], ...line.filter(([x]) => x >= -90 && x < 110).reverse()])
      p.line(edge.slice(0, -3), 1.3, KEY)
    },
  },
  slope: {
    w: 880, h: 190, under: 14,
    draw(p) {
      p.wash([[0, '#f8bb63'], [0.86, '#ee9f49'], [1, '#ee9f4900']], SLOPE)
      // The back of it falls into shade; the front is one long slide.
      const edge = curve([[-140, -146], [-158, -118], [-120, -92], [-176, -60], [-150, -28], [-190, 0]], false, 6)
      p.wash([[0, '#dd853f'], [0.86, '#e08a42'], [1, '#e08a4200']], [...edge.slice().reverse(), ...SLOPE.filter(([x]) => x <= -140).reverse()])
      p.line(edge.slice(0, -3), 1.2, KEY)
      // Those who are next, and one who is on his way back up, with his roof on his head.
      for (const [x, colour, up] of [[-150, C.yellow, 1], [-172, '#e07a9a', 0.75], [-193, C.blue, 1]] as const) {
        const y = heightAt(SLOPE, x) + 2
        p.at(x, y, () => {
          p.lines([[[-3, 0], [-1, -9]], [[4, 0], [1, -9]]], 3.4, THIN)
          p.shape(colour, curve([[-6, -8], [-5, -20], [0, -23], [5, -20], [6, -8]], true, 4), 1.3, THIN)
          for (const k of [-1, 1]) p.line([[k * 4, -19], [k * 9, -23 - 7 * up], [k * 9, -30 * up]], 4, THIN).line([[k * 4, -19], [k * 9, -23 - 7 * up], [k * 9, -30 * up]], 2.2, C.skin)
          p.shape(C.skin, oval(0, -28, 6), 1.3, THIN).fill(C.black, curve([[-6.4, -28], [-6, -34], [0, -36], [6, -34], [6.4, -28], [3, -31], [-3, -31]], true, 3), 0)
        })
      }
      p.at(-300, heightAt(SLOPE, -300) + 2, () => {
        p.line([[-6, 0], [0, -10], [6, -3]], 3.8, THIN)
        p.shape('#7fb07a', curve([[-5, -9], [-3, -22], [3, -24], [8, -20], [5, -9]], true, 4), 1.3, THIN)
        p.shape(C.skin, oval(5, -29, 6), 1.3, THIN).dot(8, -29, 0.9)
        p.shape(C.red, curve([[-24, -34], [0, -39], [28, -36], [28, -33], [2, -35], [-23, -30]], true, 4), 1.3, THIN)
        p.lines([[[2, -21], [-8, -33]], [[6, -21], [15, -34]]], 3.6, THIN).lines([[[2, -21], [-8, -33]], [[6, -21], [15, -34]]], 2, C.skin)
      }, -0.3)
      // Tracks, where they have come down all morning.
      for (const [d, a, b] of [[5, 14, 74], [10, 20, 66], [17, 26, 78]] as const) p.line(SLOPE.slice(a, b).map(([x, y]): Pt => [x - d, y + d]), 1.6, '#d58a44')
      for (const [x, y] of [[-70, -58], [-30, -30], [40, -44], [70, -18], [150, -24], [200, -10]] as const) p.line(curve([[x - 52, y + 3], [x, y - 4], [x + 56, y + 3]]), 1.1, '#d58a44')
    },
  },
  white: {
    // Bàu Trắng: the same dunes in white, and a lake among them that nobody can explain.
    w: 540, h: 118, under: 14, sharp: 0.85,
    draw(p) {
      const line = curve([[-270, 0], [-200, -30], [-124, -78], [-66, -104], [-34, -109], [14, -88], [84, -58], [150, -46], [214, -26], [270, 0]], false, 8)
      p.wash([[0, '#fff3d6'], [1, '#f8e2b4']], line)
      const edge = curve([[-34, -109], [-50, -88], [-16, -68], [-42, -44], [-86, -26], [-40, -6]], false, 6)
      p.block('#dcc093', [...edge, [270, 0], ...line.filter(([x]) => x >= -34).reverse()], 0.35)
      p.line(edge, 1.3, '#a07a4c')
      p.fill('#4a93ad', curve([[-196, 3], [-110, -8], [20, -11], [140, -7], [216, 2], [150, 9], [-20, 12], [-130, 9]], true, 6), 0)
      p.fill('#7fb6bf', curve([[-60, 0], [30, -5], [110, -2], [40, 3]], true, 6), 0).lens(-60, 6, 110, 1.6, '#d6ece2', 0.9).lens(90, 5, 70, 1.4, '#d6ece2', 0.8)
      for (let i = 0; i < 17; i++) {
        const [x, h] = [-206 + i * 7 + (i % 3) * 3, 11 + ((i * 7) % 12)]
        p.line(curve([[x, 5], [x - 1, -h * 0.5], [x - 5, -h]], false, 3), 1.8, i % 3 ? '#5f7a45' : '#8a9450')
      }
    },
  },
  pines: {
    // Casuarinas hold the sand in place. They have no leaves, only hair, and the wind combs it all one way.
    w: 430, h: 112, under: 5, sharp: 0.8,
    draw(p) {
      for (let i = 0; i < 11; i++) casuarina(p, -160 + i * 33 + (p.random() - 0.5) * 20, 52 + ((i * 29) % 50))
    },
  },
  dragon: { w: 180, h: 190, under: 8, draw: dragon },
  tuft: {
    // Beach morning glory: it creeps over the sand and flowers in the hottest hour of the day.
    w: 150, h: 20, under: 8,
    draw(p) {
      p.line(curve([[-68, 1], [-30, -4], [10, 2], [40, -3], [68, 1]]), 2, '#5b7a3d')
      for (const [x, y, s] of [[-58, -4, 1], [-40, 1, 0.9], [-22, -7, 1.1], [-4, 1, 1], [16, -5, 1.1], [34, 1, 0.9], [54, -4, 1]] as const) {
        p.shape(C.green, curve([[x, y + 5 * s], [x - 7 * s, y + 2 * s], [x - 7 * s, y - 5 * s], [x - 1, y - 3 * s], [x + 6 * s, y - 6 * s], [x + 8 * s, y + 1 * s]], true, 4), 1.5)
      }
      for (const [x, y] of [[-32, -8], [26, -10]] as const) p.shape('#c479a8', curve([[x - 6, y - 2], [x, y - 6], [x + 6, y - 2], [x + 2, y + 5], [x - 2, y + 5]], true, 4), 1.4).dot(x, y - 1, 1.7, C.white)
    },
  },
  grass: {
    w: 60, h: 34, under: 6,
    draw(p) {
      for (let i = 0; i < 9; i++) {
        const [x, h] = [-14 + i * 4.4, 13 + p.random() * 17]
        p.line(curve([[x, 3], [x - 3, -h * 0.6], [x - 9 - h * 0.35, -h]]), 2.2, i % 3 ? '#8f8a45' : '#6f7a3c')
      }
    },
  },
  boat0: { w: 410, h: 134, under: 24, draw: (p) => boat(p, 0, 'BTh 26-12 TS') },
  boat1: { w: 410, h: 134, under: 24, draw: (p) => boat(p, 1, 'BTh 27-12 TS') },
  painter: {
    w: 392, h: 84, under: 12,
    draw(p) {
      p.at(-20, 0, () => {
        bowlDown(p, 156, '#b9783a', '#b9783a')
        // Half of it is blue already.
        const wet = curve([[90, 8], [90, -40], [50, -60], [8, -60], [14, -40], [2, -28], [12, -15], [3, 8]], true, 5)
        p.inside(curve([[-78, -5], [-70, -26], [-43, -43], [0, -49], [43, -43], [70, -26], [79, -6], [81, 0], [0, 4], [-80, 0]], true, 6), () => p.fill(HULL, wet, 0).line(wet, 1.2, '#24607f'))
        // Somebody thought it ought to see where it is going.
        p.shape(C.white, oval(-34, -26, 14, 9), 1.8).dot(-31, -26, 5).dot(-29.4, -28, 1.5, C.white)
      })
      // The boy with the small brush.
      p.at(-116, 0, () => {
        limb(p, C.dark, 7, [[-6, -8], [12, -18], [4, -3]])
        p.shape(C.yellow, curve([[-13, -6], [-12, -24], [-4, -35], [7, -34], [9, -16], [2, -5]], true), 2)
        limb(p, C.skin, 4.6, [[2, -29], [18, -26], [32, -29]], 1.6)
        p.line([[32, -29], [44, -28]], 2.6, C.brown).line([[43, -28], [48, -27]], 3.6)
        head(p, 2, -45, 10.5)
      })
      // His father, and the big one.
      p.at(94, 0, () => {
        squat(p, C.white, C.dark, [34, -34])
        p.line([[34, -34], [46, -38]], 3.4).line([[45, -44], [51, -34]], 6, HULL)
        head(p, 7, -60, 9.6, { smile: 0.6 })
        hat(p, 6, -65, 25, -0.06)
      }, 0, -1, 1)
      p.shape(C.grey, rect(112, -17, 19, 17, 2), 1.9).fill(HULL, oval(121.5, -16, 9, 3), 0).line(oval(121.5, -16, 9.4, 3.2), 1.6, C.black, true).line(curve([[112, -14], [121, -30], [131, -14]]), 1.3)
      p.fill(HULL, [[125, -13], [129, -13], [128, -4], [126, -5]], 0)
      // The dog has walked through it, and does not know.
      p.at(158, 0, () => {
        for (const [x, y] of [[-9, 0], [-3, -1], [9, 0], [14, -1]] as const) p.line([[x, -14], [x + 1, y]], 5.4).line([[x, -14], [x + 1, y]], 2.8, C.ochre).line([[x + 0.6, -4], [x + 1, y]], 3.4, HULL)
        p.shape(C.ochre, curve([[-13, -13], [-12, -22], [0, -23], [13, -23], [16, -16], [8, -11]], true), 1.9)
        p.shape(C.ochre, curve([[10, -21], [12, -31], [21, -33], [25, -27], [32, -24], [30, -20], [20, -18]], true, 4), 1.9).dot(23, -28, 1.3).dot(31.4, -23.4, 1.7)
        p.shape(C.brown, curve([[12, -31], [8, -27], [11, -21], [15, -26]], true, 4), 1.4).line(curve([[-12, -20], [-20, -26], [-19, -33]]), 3.4)
      })
    },
  },
  family: {
    // Three generations and one net. The holes are as old as the net; the smallest one is in it.
    w: 420, h: 86, under: 16,
    draw(p) {
      const net = curve([[-176, 6], [-150, -10], [-96, -18], [-60, -8], [-20, -20], [30, -12], [80, -22], [126, -10], [180, -8], [196, 6], [120, 10], [20, 8], [-80, 11]], true, 6)
      p.shape(NET, net, 2.2)
      weave(p, net, [-180, -24, 200, 12], 10, blend(NET, C.white, 0.35), 0.9)
      for (let i = 0; i < 13; i++) p.shape(i % 4 ? C.white : C.red, oval(-164 + i * 28, 7 + Math.sin(i * 1.3) * 3, 5, 3.6), 1.3)
      // Gran: legs straight out, the net held taut with her big toe.
      p.at(-132, 0, () => {
        limb(p, C.dark, 10, [[-4, -9], [28, -13], [54, -6]])
        p.shape(C.skin, curve([[54, -10], [58, -17], [63, -15], [62, -3], [54, -2]], true, 4), 1.6)
        p.shape('#7a4a63', curve([[-16, -4], [-18, -30], [-8, -48], [8, -48], [14, -34], [10, -8]], true), 2.2)
        limb(p, '#7a4a63', 6.4, [[2, -41], [14, -26], [30, -24]])
        p.shape(C.skin, oval(31, -24, 3.6), 1.4).line([[31, -25], [44, -31]], 2.4, C.yellow).line(curve([[44, -31], [52, -20], [60, -12]]), 1, C.white)
        head(p, 4, -59, 10, { hair: '#cfc6b4', smile: 1.4 })
        p.shape('#cfc6b4', oval(-9, -61, 5, 4.6), 1.4)
      })
      // Father pulls it straight.
      p.at(-14, 0, () => {
        squat(p, C.blue, '#8a7a5a', [33, -26])
        limb(p, C.blue, 6.4, [[4, -45], [-8, -30], [-22, -22]])
        p.shape(C.skin, oval(-23, -22, 3.6), 1.4)
        head(p, 7, -61, 10)
      })
      // Mother has a hat, a scarf, and opinions.
      p.at(118, 0, () => {
        limb(p, C.dark, 9, [[-6, -9], [18, -20], [34, -4]])
        p.shape('#e07a52', curve([[-17, -3], [-17, -32], [-7, -50], [7, -51], [14, -34], [11, -6]], true), 2.2)
        limb(p, '#e07a52', 6.4, [[2, -42], [17, -28], [29, -30]])
        p.shape(C.skin, oval(30, -30, 3.6), 1.4)
        head(p, 5, -60, 9.6)
        hat(p, 4, -65, 25, 0.04)
        p.shape(C.pink, curve([[-6, -55], [6, -49], [4, -44], [-10, -48], [-26, -52], [-24, -57]], true, 4), 1.5)
      }, 0, -1, 1)
      // And the catch of the day.
      p.at(52, 0, () => {
        const veil = curve([[-27, -2], [-21, -26], [-13, -45], [0, -51], [13, -45], [21, -26], [27, -2]], false, 6)
        p.shape(NET, veil, 2)
        weave(p, veil, [-28, -52, 28, 0], 8, blend(NET, C.white, 0.35), 0.9)
        p.shape(C.red, curve([[-9, -4], [-9, -20], [0, -25], [9, -20], [10, -4]], true), 1.9)
        limb(p, C.skin, 4, [[-7, -19], [-15, -28], [-18, -36]], 1.5)
        limb(p, C.skin, 4, [[7, -19], [15, -27], [19, -35]], 1.5)
        p.shape(C.skin, oval(0, -34, 10.4, 10), 1.9).fill(C.black, curve([[-10, -35], [-7, -43], [0, -45], [7, -43], [10, -35], [3, -39], [-4, -39]], true, 3), 0)
        p.lines([curve([[-6, -34], [-4, -36], [-2, -34]]), curve([[2, -34], [4, -36], [6, -34]])], 1.4).shape(C.white, curve([[-4, -30], [4, -30], [0, -26]], true, 3), 1.1)
        p.fill(C.pink, oval(-7, -30.5, 2.4, 1.8), 0).fill(C.pink, oval(7, -30.5, 2.4, 1.8), 0)
      })
    },
  },
  nap: {
    // Shade costs nothing. All you can see of its owner is what does not fit under it.
    w: 274, h: 54, under: 10,
    draw(p) {
      p.at(-14, 0, () => bowlDown(p, 150, '#5f8f5b', C.red))
      for (const [y, x] of [[-8, 74], [-3, 80]] as const) {
        limb(p, C.skin, 7, [[48, y + 1], [x, y]])
        p.shape(C.skin, curve([[x - 3, y + 4], [x, y - 10], [x + 6, y - 13], [x + 9, y - 6], [x + 7, y + 4]], true, 4), 1.7)
        for (let i = 0; i < 3; i++) p.line([[x + 4 + i * 1.6, y - 12 + i * 2.6], [x + 7 + i * 1.2, y - 12 + i * 2.6]], 1)
      }
      p.shape(C.dark, curve([[44, -14], [58, -13], [59, 1], [44, 2]], true, 3), 1.7)
      hat(p, 112, -2, 22, 0.12)
      p.shape(C.red, rect(-116, -26, 12, 26, 3), 1.8).shape(C.white, rect(-115, -32, 10, 7, 2), 1.5)
    },
  },
  stall: {
    // Half past twelve: the shop is open, the shop is asleep.
    w: 330, h: 232, under: 10,
    draw(p) {
      p.fill('#cf7936', oval(6, 1, 140, 7), 0)
      for (const x of [-112, 118]) p.line([[x, 0], [x, -168]], 6.6).line([[x, 0], [x, -168]], 3.6, C.brown)
      // The tarpaulin of every market in the country, and it would like to leave.
      const tarp = curve([[-152, -140], [-136, -166], [-60, -184], [40, -188], [134, -178], [154, -152], [128, -147], [100, -155], [68, -149], [36, -157], [4, -150], [-28, -156], [-60, -148], [-92, -153], [-122, -141]], true, 4)
      p.fill(C.white, tarp).inside(tarp, () => {
        for (let i = 0; i < 9; i++) p.fill(i % 2 ? C.red : C.blue, [[-150 + i * 36, -196], [-132 + i * 36, -196], [-150 + i * 40, -132], [-172 + i * 40, -132]], 0)
      }).line(tarp, 2.3, C.black, true)
      p.shape(C.white, rect(-104, -230, 214, 41, 3), 2.6).text('THANH LONG', 3, -208, 34, C.red, undefined, 900)
      // The table, and the fruit in a pyramid.
      p.shape(C.brown, rect(-20, -64, 126, 9, 1), 2.1)
      for (const x of [-12, 96]) p.line([[x, -55], [x, 0]], 5.4).line([[x, -55], [x, 0]], 2.8, C.brown)
      for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - row; i++) {
        const [x, y] = [10 + i * 18 + row * 9, -73 - row * 13]
        p.shape('#d8365a', curve([[x, y - 8], [x + 8, y - 2], [x + 6, y + 7], [x - 6, y + 7], [x - 8, y - 2]], true, 4), 1.6)
        for (const s of [-1, 1]) p.line([[x + s * 5, y - 3], [x + s * 8, y - 9]], 2, '#9fb04c')
        p.line([[x, y - 7], [x, y - 12]], 2, '#9fb04c')
      }
      p.shape(STRAW, rect(16, -50, 72, 26, 2), 1.7).text('RUỘT ĐỎ', 52, -36, 14, C.red)
      // She is in the hammock, under her hat.
      p.lines([[[-112, -112], [-86, -84]], [[118, -108], [92, -84]]], 1.6)
      const net = curve([[-108, -108], [-84, -72], [-56, -52], [-28, -48], [-14, -56], [-26, -34], [-56, -30], [-88, -48]], true, 5)
      p.shape('#d9793a', net, 2.2)
      limb(p, C.dark, 7.4, [[-40, -46], [-22, -62], [-6, -50]])
      p.shape(C.skin, oval(-3, -49, 5.6, 3.4), 1.5)
      p.shape('#5f8f5b', curve([[-86, -64], [-64, -66], [-40, -56], [-38, -42], [-62, -40], [-84, -52]], true), 2)
      limb(p, '#5f8f5b', 5.8, [[-66, -58], [-56, -42], [-60, -24]])
      p.shape(C.skin, oval(-60, -21, 3.6, 4.4), 1.4)
      hat(p, -90, -72, 21, -0.5)
    },
  },
  dog0: {
    w: 96, h: 40, under: 6,
    draw(p) {
      p.shape(C.brown, curve([[-34, 0], [-36, -12], [-20, -20], [6, -19], [16, -10], [16, 0]], true), 2)
      p.shape(C.brown, curve([[8, -3], [10, -15], [22, -17], [38, -7], [38, 0], [12, 1]], true, 4), 2).line(curve([[24, -8], [27, -6.6], [30, -8]]), 1.3).dot(37, -5, 1.8)
      p.shape(C.dark, curve([[12, -15], [6, -8], [11, -2], [16, -9]], true, 4), 1.5).line(curve([[-34, -4], [-44, -2], [-46, -8]]), 3.4)
    },
  },
  dog1: {
    // One goat, on a motorbike. It will think about that until evening.
    w: 100, h: 48, under: 6,
    draw(p) {
      p.shape(C.brown, curve([[-34, 0], [-36, -12], [-20, -20], [2, -20], [14, -14], [16, 0]], true), 2)
      p.shape(C.brown, curve([[0, -12], [2, -30], [14, -36], [25, -31], [34, -27], [33, -21], [20, -18], [14, -4]], true, 4), 2).dot(22, -29, 1.7).dot(33, -25, 1.9)
      p.shape(C.dark, curve([[5, -32], [1, -41], [10, -37]], true, 4), 1.5).shape(C.dark, curve([[14, -36], [15, -44], [21, -34]], true, 4), 1.5).line(curve([[-34, -4], [-44, -4], [-48, -12]]), 3.4)
      p.line([[8, -2], [22, -1]], 5).line([[8, -2], [22, -1]], 2.4, C.brown)
    },
  },
  rental: {
    // Sheets of plastic, by the hour.
    w: 330, h: 214, under: 10,
    draw(p) {
      p.fill('#cf7936', oval(-72, 1, 74, 6), 0).fill('#cf7936', oval(66, 1, 66, 7), 0)
      for (const x of [-132, -20]) p.line([[x, 0], [x, -150]], 6).line([[x, 0], [x, -150]], 3.2, C.brown)
      p.shape(C.yellow, rect(-150, -206, 150, 80, 3), 2.6).text('CHO THUÊ VÁN', -75, -186, 20, C.black).text('TRƯỢT', -75, -161, 25, C.red, undefined, 900).text('CÁT', -75, -139, 21, C.red, undefined, 900)
      for (const [x, a, colour] of [[-118, -0.16, C.blue], [-96, -0.08, C.red], [-74, 0.02, C.green], [-52, 0.1, C.yellow]] as const) p.at(x, 0, () => p.shape(colour, rect(-20, -92, 40, 92, 9), 2.1).line([[-10, -84], [10, -84]], 1.6), a)
      // An umbrella, tied down, and a grandmother under it who is not.
      p.line([[92, 0], [88, -170]], 5.4).line([[92, 0], [88, -170]], 2.8, C.grey)
      const shade = curve([[14, -146], [40, -176], [88, -192], [136, -174], [162, -142]], false, 6)
      p.shape(C.red, [...shade, [138, -138], [112, -144], [88, -138], [62, -146], [38, -140]], 2.3)
      p.shape(C.white, [...curve([[88, -192], [70, -172], [62, -146]], false, 4), [88, -138], ...curve([[112, -144], [106, -172], [88, -192]], false, 4)], 1.6)
    },
  },
  squid: {
    // One sun, that is the recipe: caught at night, dried till noon, grilled by evening.
    w: 250, h: 190, under: 8,
    draw(p) {
      p.fill('#cf7936', oval(14, 1, 104, 7), 0)
      for (const [x, y] of [[-88, -30], [94, -30], [-66, -112], [78, -112]] as const) p.line([[x, y], [x * 1.04, 0]], 5.4).line([[x, y], [x * 1.04, 0]], 2.8, C.ochre)
      const tray: Path = [[-104, -28], [108, -28], [86, -118], [-78, -118]]
      p.shape('#e0b46c', tray, 2.3)
      for (let i = 1; i < 5; i++) p.line([[-104 + i * 6.5, -28 - i * 22.5], [108 - i * 5.5, -28 - i * 22.5]], 1, '#a87434')
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
        const [y, s] = [-96 + row * 29, 0.84 + row * 0.12]
        p.at(-58 * s + i * 30 * s + 2, y, () => {
          p.shape('#fbeedb', curve([[0, -14], [7, -6], [6, 6], [2, 9], [-3, 9], [-6, 6], [-7, -6]], true, 4), 1.6)
          p.lines([[[-3, 9], [-5, 15]], [[0, 9], [0, 16]], [[3, 9], [5, 15]]], 1.6).dot(-2, 5.4, 1).dot(2, 5.4, 1).fill('#efc3ae', oval(0, -5, 2.4, 5), 0)
        }, 0, s)
      }
      p.shape(C.white, rect(-88, -176, 180, 36, 3), 2.4).lines([[[-60, -140], [-60, -118]], [[66, -140], [66, -118]]], 3).text('MỰC MỘT NẮNG', 2, -157, 25, C.blue, undefined, 900)
    },
  },
  cat0: { w: 72, h: 60, under: 5, draw: (p) => cat(p, 0) },
  cat1: { w: 72, h: 60, under: 5, draw: (p) => cat(p, 1) },
  wedding0: { w: 330, h: 122, under: 8, draw: (p) => wedding(p, false) },
  wedding1: { w: 330, h: 122, under: 8, draw: (p) => wedding(p, true) },
  spring: {
    // The big boat out there gets a tree for Tết as well, like every house. Somebody only has to take it over.
    w: 330, h: 136, under: 14,
    draw(p) {
      p.at(44, 0, () => {
        const hull = curve([[-96, -44], [-84, -20], [-54, 2], [0, 8], [54, 2], [84, -20], [96, -44]], false, 7)
        p.shape('#a9662f', oval(0, -44, 97, 13), 2.2)
        // The tree: not one leaf, everything else is gold.
        p.shape('#c9784a', [[-26, -52], [26, -52], [19, -20], [-19, -20]], 2.2).shape(C.red, rect(-24, -48, 48, 9, 2), 1.6)
        const twigs: Pt[][] = [[[0, -52], [-3, -74], [4, -100]], [[-3, -74], [-26, -88], [-40, -108]], [[-1, -70], [24, -84], [40, -100]], [[-26, -88], [-44, -84], [-56, -90]], [[24, -84], [44, -78], [58, -84]], [[4, -100], [-6, -114], [-4, -124]], [[4, -96], [18, -108], [24, -120]]]
        const branches = twigs.map((b) => curve(b, false, 4))
        p.lines(branches, 4.4).lines(branches, 2.2, C.brown)
        for (const [i, b] of branches.entries()) for (const t of [0.42, 0.72, 1]) {
          const [x, y] = b[Math.round(t * (b.length - 1))]!
          bloom(p, x + ((i * 7) % 5) - 2, y - 2, i % 2 ? 7.6 : 6.6)
        }
        p.fill('#a9662f', [...hull, ...oval(0, -44, 97, 13).slice(0, 15)])
        weave(p, hull, [-96, -46, 96, 10], 13, '#6f3f1c', 1)
        p.line([...hull], 2.4)
        p.line(curve([[-97, -44], [-60, -34], [0, -31], [60, -34], [97, -44]]), 7.4).line(curve([[-97, -44], [-60, -34], [0, -31], [60, -34], [97, -44]]), 4, C.yellow)
      })
      // He pushes with everything he has. His wife said Thursday.
      p.at(-104, 0, () => {
        p.faint(0.55, () => p.fill('#fff6e0', oval(-14, 1, 44, 5), 0))
        for (const [knee, foot] of [[[-20, -24], [-40, -4]], [[22, -28], [6, -3]]] as const) {
          limb(p, C.skin, 7.6, [[2, -42], knee, foot])
          p.shape(C.skin, curve([[foot[0] - 5, foot[1] - 3], [foot[0] + 4, foot[1] - 2], [foot[0] + 13, foot[1] + 2], [foot[0] + 12, foot[1] + 5], [foot[0] - 4, foot[1] + 4]], true, 4), 1.7)
        }
        p.shape(C.dark, curve([[-12, -30], [-8, -54], [10, -58], [20, -44], [20, -30], [8, -27], [2, -36], [-6, -26]], true, 4), 2)
        p.shape(C.green, curve([[-7, -50], [4, -73], [24, -87], [34, -78], [24, -56], [12, -46]], true, 5), 2.2)
        limb(p, C.green, 6.6, [[25, -76], [40, -62], [54, -50]])
        p.shape(C.skin, oval(56, -49, 4), 1.4)
        head(p, 37, -92, 10.4, { smile: -0.6 })
      })
    },
  },
  rower: {
    // Once round the bay before the guests come. She has dressed for it.
    w: 220, h: 162, under: 16,
    draw(p) {
      p.lens(0, 6, 214, 6, '#cfe6da', 0.9)
      p.shape('#a9662f', oval(0, -40, 92, 12), 2.2)
      // Grandmother, and her umbrella.
      p.at(34, -34, () => {
        p.line([[13, -30], [4, -98]], 4.4).line([[13, -30], [4, -98]], 2, C.grey)
        p.shape('#7a4a63', curve([[-17, 0], [-18, -28], [-8, -46], [8, -46], [15, -30], [16, 0]], true), 2.2)
        limb(p, '#7a4a63', 6, [[3, -38], [16, -24], [12, -36]])
        p.shape(C.skin, oval(12, -37, 3.6), 1.4)
        head(p, 2, -57, 10, { hair: '#d6cebd', smile: 1.4 })
        p.shape('#d6cebd', oval(-10, -60, 5, 4.6), 1.4)
        p.shape(C.dark, [...curve([[-38, -72], [-24, -92], [4, -101], [32, -92], [46, -72]], false, 5), [32, -76], [18, -73], [4, -77], [-10, -73], [-24, -76]], 2.2)
      })
      // One oar, one man, standing up. Without the trick in the wrist it only goes round and round.
      p.at(-36, -34, () => {
        limb(p, C.dark, 9, [[-6, 0], [-5, -26], [-1, -44]])
        limb(p, C.dark, 9, [[10, 0], [8, -26], [3, -44]])
        p.shape(C.blue, curve([[-10, -40], [-11, -70], [-3, -84], [9, -84], [15, -68], [12, -40]], true), 2.2)
        p.line([[-52, -4], [-6, -104]], 5.4).line([[-52, -4], [-6, -104]], 2.8, C.ochre)
        limb(p, C.blue, 6.4, [[5, -76], [-4, -62], [-18, -76]])
        limb(p, C.blue, 6.4, [[0, -76], [-12, -72], [-28, -58]])
        p.shape(C.skin, oval(-18, -78, 3.8), 1.4).shape(C.skin, oval(-27, -57, 3.8), 1.4)
        head(p, 5, -96, 10.2)
        hat(p, 4, -101, 26, 0.04)
      })
      const hull = curve([[-91, -40], [-80, -18], [-52, 2], [0, 8], [52, 2], [80, -18], [91, -40]], false, 7)
      p.fill('#a9662f', [...hull, ...oval(0, -40, 92, 12).slice(0, 24)])
      weave(p, hull, [-92, -42, 92, 10], 13, '#6f3f1c', 1)
      p.line(hull, 2.4)
      p.line(curve([[-92, -40], [-56, -31], [0, -28], [56, -31], [92, -40]]), 7.4).line(curve([[-92, -40], [-56, -31], [0, -28], [56, -31], [92, -40]]), 4, C.red)
    },
  },
  gran0: { w: 90, h: 100, under: 5, draw: (p) => gran(p, false) },
  gran1: { w: 90, h: 100, under: 5, draw: (p) => gran(p, true) },
}

/** Everybody turns round for the goat. Except one, who has better things to look at. */
function cat(p: Print, tail: 0 | 1): void {
  p.line(curve(tail ? [[-12, -5], [-22, -3], [-27, -11], [-22, -17]] : [[-12, -5], [-23, -2], [-29, 0], [-34, -5]]), 6.4).line(curve(tail ? [[-12, -5], [-22, -3], [-27, -11], [-22, -17]] : [[-12, -5], [-23, -2], [-29, 0], [-34, -5]]), 3.4, '#e2913c')
  p.shape('#e2913c', curve([[-15, 0], [-15, -14], [-6, -27], [5, -31], [12, -22], [13, 0]], true), 2)
  p.lines([[[-14, -12], [-7, -13]], [[-11, -19], [-4, -19]], [[8, 0], [7, -11]]], 1.6, '#9c5a1f').fill(C.white, oval(9, -14, 3.4, 8), 0)
  p.at(6, -38, () => {
    p.shape('#e2913c', curve([[-9, -6], [-13, -16], [-3, -11], [4, -11], [10, -17], [11, -4], [8, 5], [-3, 7], [-10, 2]], true, 4), 1.9)
    p.dot(3.4, -4.4, 1.6).dot(9, -5, 1.4).dot(10.6, -1.4, 1.1, C.pink).lines([[[5, 0], [-3, 3]], [[6, 1], [0, 5]]], 0.8)
  }, -0.62)
}

/**
 * Wedding photographs are taken long before the wedding, in the most beautiful place that a hired car can reach. Three hours of make-up, the
 * veil in the wind, the light: perfect. And then the photographer sees something better.
 */
function wedding(p: Print, goat: boolean): void {
  p.fill('#d9803c', oval(-40, 2, 66, 5), 0).fill('#d9803c', oval(104, 2, 26, 4), 0)
  // The veil: four metres, hired.
  p.fill('#fff9ec', curve([[-46, -92], [-84, -98], [-120, -84], [-158, -92], [-150, -80], [-122, -70], [-92, -76], [-52, -68]], true, 5), 0).lines([curve([[-50, -86], [-88, -90], [-122, -78], [-154, -86]]), curve([[-52, -76], [-90, -82], [-120, -72]])], 0.9, '#d9c7a4')
  p.shape('#fffdf4', curve([[-54, -76], [-34, -76], [-32, -52], [-16, -14], [-10, 2], [-84, 4], [-68, -20], [-56, -50]], true, 5), 1.7, THIN)
  p.lines([curve([[-50, -48], [-58, -20], [-66, 2]]), curve([[-40, -48], [-38, -20], [-40, 2]])], 0.9, '#cdbb98')
  p.shape(C.dark, curve([[-22, 0], [-20, -44], [-16, -76], [6, -76], [10, -44], [10, 0], [0, 0], [-4, -38], [-12, 0]], true, 4), 1.7, THIN)
  p.fill(C.white, [[-9, -76], [-1, -76], [-5, -58]], 0).dot(-5, -73, 1.8, C.red)
  for (const [x, hair] of [[-44, 1], [-5, 0]] as const) {
    p.shape(C.skin, oval(x, -89, 10, 11), 1.6, THIN)
    p.fill(C.black, curve([[x - 11, -87], [x - 10, -99], [x, -103], [x + 10, -99], [x + 11, -87], [x + 7, -95], [x - 6, -95]], true, 4), 0)
    if (hair) p.shape('#fffdf4', curve([[x - 11, -96], [x - 4, -105], [x + 8, -103], [x + 2, -99]], true, 4), 1.1, THIN)
    if (goat) p.dot(x - 3.6, -89, 1.5).dot(x + 4, -89, 1.5).shape(C.dark, oval(x, -82.6, 2.2, 2.6), 0.9)
    else p.lines([curve([[x - 6, -88], [x - 3.6, -90], [x - 1, -88]]), curve([[x + 1.6, -88], [x + 4, -90], [x + 6.6, -88]]), curve([[x - 3, -83], [x, -81], [x + 3, -83]])], 1.2, THIN)
    p.fill(C.pink, oval(x - 6.4, -84.6, 2.4, 1.7), 0).fill(C.pink, oval(x + 6.4, -84.6, 2.4, 1.7), 0)
  }
  limb(p, C.dark, 4.6, [[6, -70], [-6, -58], [-20, -56]], 1.3)
  p.shape(C.red, oval(-26, -56, 6, 5), 1.3, THIN).shape(C.yellow, oval(-32, -58, 4.6, 4), 1.2, THIN)
  p.at(104, 0, () => {
    limb(p, '#51616b', 7, [[-4, -24], [16, -28], [14, -3]], 1.4)
    limb(p, '#51616b', 7, [[-6, -24], [-14, -10], [-24, -3]], 1.4)
    p.shape('#e8b23c', curve([[-13, -20], [-12, -46], [-4, -56], [7, -56], [13, -44], [12, -20]], true), 1.7, THIN)
    if (goat) {
      p.shape(C.skin, oval(0, -66, 9.6, 10), 1.6, THIN).fill(C.black, curve([[-11, -66], [-9, -77], [0, -80], [9, -77], [11, -66], [6, -72], [-6, -72]], true, 4), 0)
      p.shape(C.black, rect(-11, -71, 22, 13, 2), 1.2).shape('#8fb7c4', oval(0, -64.6, 5), 1.4).dot(-1.4, -66, 1.4, C.white)
      for (const k of [-1, 1]) limb(p, '#e8b23c', 5, [[k * 11, -48], [k * 18, -54], [k * 11, -61]], 1.3)
      p.line([[-4, -40], [6, -40]], 1.2, THIN)
    } else {
      p.shape(C.skin, oval(-1, -66, 9.6, 10), 1.6, THIN).fill(C.black, curve([[10, -60], [11, -72], [3, -78], [-7, -76], [-3, -71], [3, -68], [4, -58]], true, 4), 0)
      p.shape(C.black, rect(-20, -72, 13, 12, 2), 1.2).shape('#8fb7c4', rect(-26, -70, 6, 8, 1), 1.2)
      limb(p, '#e8b23c', 5, [[2, -48], [-10, -50], [-14, -60]], 1.3)
    }
  })
}

/** She rents out the sheets, from the low plastic stool on which this country is run. She has seen everything, she thought. */
function gran(p: Print, amazed: boolean): void {
  p.shape(C.blue, [[-20, 0], [-15, -25], [13, -25], [18, 0], [11, 0], [8, -13], [-10, -13], [-13, 0]], 2).shape(C.blue, rect(-18, -30, 34, 6, 2), 2)
  limb(p, C.dark, 8.6, [[-2, -36], [22, -40], [20, -5]])
  p.shape(C.skin, oval(24, -2.4, 7.6, 3), 1.6)
  limb(p, C.dark, 8.6, [[0, -34], [29, -36], [31, -4]])
  p.shape(C.skin, oval(35, -1.6, 7.6, 3), 1.6)
  p.shape('#6b8f8a', curve([[-15, -29], [-16, -54], [-7, -71], [7, -71], [13, -54], [13, -32], [0, -27]], true), 2.2)
  head(p, 3, -83, 10.4, { hair: '#d6cebd', smile: amazed ? 0.2 : 1.2 })
  p.shape('#d6cebd', oval(-10, -86, 5, 4.6), 1.4)
  if (amazed) {
    p.shape(C.dark, oval(9, -77.4, 2.6, 3), 1)
    limb(p, '#6b8f8a', 6, [[1, -63], [17, -60], [18, -73]])
    p.shape(C.skin, oval(18, -75, 3.6), 1.4)
  } else {
    limb(p, '#6b8f8a', 6, [[1, -63], [13, -51], [26, -60]])
    p.shape(C.skin, oval(26, -61, 3.4), 1.4).shape(STRAW, curve([[27, -62], [21, -79], [30, -87], [41, -80], [36, -66]], true, 4), 1.6)
  }
}

/** Four bands of sea, each with a swing of its own. They stay where they are on the page, whatever the road does above them. */
function beach(f: Field): void {
  const { g, w, top, foot, time } = f
  const high = foot - top
  const [y1, y2] = [f.y(1), f.y(2)]
  const depth = (y: number): number => 1 + (y - y1) / (y2 - y1)
  const band = (k: number, colour: string, swing: number, seed: number, lap = 0): void => {
    const y = top + high * (k + lap * Math.sin(time * 0.7 + seed))
    const m = f.m(depth(y))
    g.fillStyle = colour
    g.beginPath()
    for (let x = -10; x <= w + 14; x += 14) {
      const at = f.at + (x - w / 2) / m
      g.lineTo(x, y + high * swing * (Math.sin(at * 0.9 + seed) * 0.6 + Math.sin(at * 0.37 + seed * 2.3) + Math.sin(at * 2.1 + seed + time * 0.5) * 0.16))
    }
    g.lineTo(w + 20, foot + 4)
    g.lineTo(-20, foot + 4)
    g.fill()
  }
  band(0.5, '#e2b06a', 0.03, 1)
  band(0.54, '#fff6e0', 0.03, 1.1, 0.012)
  band(0.58, '#8fc9be', 0.028, 1.2, 0.01)
  band(0.7, '#4b9c9b', 0.026, 3)
  band(0.86, '#1a6a77', 0.026, 5)
  // Light on the water: every glint has its place and its own time.
  g.fillStyle = '#fff6e0'
  g.globalAlpha = 0.7
  g.beginPath()
  const first = Math.floor(f.at - w / 2 / f.m(1) - 1)
  for (let i = first; i < first + (w / f.m(1)) * 1.1 + 2; i++) {
    const h = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1
    const y = top + high * (0.64 + h * 0.3)
    const x = f.x(i + h, depth(y))
    const long = 17 * Math.sin(time * (0.8 + h) + i * 2.4)
    if (long < 2) continue
    g.moveTo(x - long, y)
    g.quadraticCurveTo(x, y - 2.6, x + long, y)
    g.quadraticCurveTo(x, y + 2.6, x - long, y)
  }
  g.fill()
  g.globalAlpha = 1
  fleet(f, depth)
  // Somebody has walked along here this morning, with a dog that went round him in circles.
  g.fillStyle = '#e3b469'
  g.beginPath()
  const [a, b] = [f.at - w / 2 / f.m(1), f.at + w / 2 / f.m(1)]
  for (let i = Math.floor(a / 0.34); i < b / 0.34; i++) {
    const [at, side] = [i * 0.34, i % 2 ? 1 : -1]
    if (Math.sin(at * 0.31 + 0.6) < -0.1) continue
    const d = 1.36 + Math.sin(at * 0.5) * 0.04 + side * 0.012
    const [x, y, m] = [f.x(at, d), f.y(d), f.m(d)]
    g.moveTo(x + m * 0.06, y)
    g.ellipse(x, y, m * 0.06, m * 0.024, 0, 0, 7)
  }
  g.fill()
}

export const land: Land = {
  light: {
    sky: [[0, '#0d3f68'], [0.28, '#17608f'], [0.6, '#3f8fae'], [1, '#f5e6c2']],
    haze: HAZE,
    tint: '#fff8ea',
    dark: 0,
  },
  cuts,
  plain: { wash: [[0, '#f4bf70'], [1, '#df8437']], marks: 'none', ink: '#c96f30' },
  bank: { deep: 28, wash: [[0, '#f2c57c'], [1, '#eebc70']], marks: 'none', ink: '#c96f30', line: '#d9a052' },
  near: { wash: [[0, '#f7d28c'], [1, '#f7d28c']], marks: 'none', ink: '#d9a45c', paint: beach },
  lay({ put, live, row, r }) {
    put('pale', 4, 0.02, { dx: -4.4 })
    put('pale', 40, 0.025, { dx: 5.6, flip: true, size: 0.9 })
    put('hero', 26, 0.04, { across: 0.17 })
    live(26, 0.04, ridgeway, { across: 0.17 })
    live(26, 0.04, flying, { across: 0.17 })
    live(26, 0.05, shimmer)
    put('pines', -8, 0.12)
    put('white', 36, 0.12)
    put('pines', 62, 0.16, { size: 0.9 })
    put('ridge', -4, 0.2)
    put('slope', 44, 0.28)
    live(44, 0.28, children)

    // Dragon fruit in rows that run to one point, until the sand is too much for it.
    for (const [d, size] of [[0.36, 0.26], [0.45, 0.33], [0.56, 0.42], [0.7, 0.52]] as const) for (let at = -9; at < 12; at += 3) put('dragon', at, d, { size, flip: at % 2 === 0 })
    for (const d of [0.86, 0.96]) {
      for (let at = -2; at < 11; at += 3) put('dragon', at, d, { size: d, flip: (at + d * 100) % 2 < 1 })
      live(4, d, wires, { size: d })
    }
    put('stall', 14.4, 0.95)
    put('dog0', 13.6, 0.99, { when: [-99, -2.6] })
    put('dog1', 13.6, 0.99, { when: [-2.6, 1.4], flip: true })
    put('dog1', 13.6, 0.99, { when: [1.4, 99] })
    live(25, 0.9, tumbling)
    put('rental', 35, 0.95)
    put('gran0', 35.5, 0.96, { when: [-99, -2.8] })
    put('gran1', 35.5, 0.96, { when: [-2.8, 1.4], flip: true })
    put('gran1', 35.5, 0.96, { when: [1.4, 99] })
    put('squid', 41, 0.95)
    put('cat0', 39.5, 0.97, { turns: ['cat1'], every: 0.7 })
    put('wedding0', 46, 0.5, { size: 0.68, when: [-99, 0.6] })
    put('wedding1', 46, 0.5, { size: 0.68, when: [0.6, 99] })
    row(16, 52, 1.5, 4, (at) => put('grass', at, 0.98, { size: 0.8 + r() * 0.5 }))

    row(0, 52, 2.4, 4.4, (at) => put('tuft', at, 1.25, { flip: r() < 0.5, size: 0.9 + r() * 0.15 }))
    put('painter', 9.5, 1.62)
    put('boat0', 16, 1.93)
    live(16, 1.93, pupil(0))
    put('family', 25, 1.62)
    put('nap', 36.5, 1.5)
    put('boat1', 41.5, 1.93)
    live(41.5, 1.93, pupil(1))
    put('spring', 47, 1.93)
    put('rower', 21, 2.84, { size: 0.86, moves: 'float' })
    put('rower', 39, 2.84, { size: 0.86, moves: 'float', flip: true })
    live(20.6, 1.44, crabs)
    live(31, 1.45, crabs)
  },
}
