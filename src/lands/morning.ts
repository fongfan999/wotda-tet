import { C, Print, blend, curve, oval, rect, type Path, type Pt } from '../art/ink.ts'
import { buffalo } from '../art/people.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'
import {
  EAVES, GATEPOST, alley, areca, bamboo, banana, cat, chalk, frog, gate, house, jar, leafage, many, pole, rod, shoreline, slippers, speck, tube, wall,
} from './village.ts'

/**
 * The same yard on the fifth morning of the year, at about seven. It has rained all night and has just stopped. Nobody has ever told you that it
 * is beautiful here: you always came at night, and left in a hurry.
 */

/** The mist, and four villages: the further away, the more of it is in their colour. */
const HAZE = '#f4e8d0'
const MIST = '#fbf4e4'
const [FARTHEST, FAR, MIDDLE, NEAR] = ['#d9e0d0', '#bccdbd', '#9ab5a1', '#7a9c86']
/** What the sky looks like when it lies in a puddle. */
const [SKY, SLIT] = ['#dfe6da', '#fbdcab']

// The sky -------------------------------------------------------------------------------------------

/** The rain goes home, out over the sea, and under its hem there is a hand's breadth of gold. */
const sky = ({ g }: Live): void => {
  g.save()
  g.translate(150, -62)
  g.scale(1, 0.3)
  const gold = g.createRadialGradient(0, 0, 10, 0, 0, 560)
  gold.addColorStop(0, '#ffc98acc')
  gold.addColorStop(0.4, '#ffd9a477')
  gold.addColorStop(1, '#ffe6bf00')
  g.fillStyle = gold
  g.fillRect(-600, -600, 1200, 1200)
  g.restore()
  const bars = (colour: string, alpha: number, list: readonly (readonly [x: number, y: number, long: number, thick: number])[]): void => {
    g.fillStyle = colour
    g.globalAlpha = alpha
    g.beginPath()
    for (const [x, y, w, h] of list) {
      g.moveTo(x - w / 2, y)
      g.quadraticCurveTo(x - w * 0.1, y - h * 1.2, x + w / 2, y)
      g.quadraticCurveTo(x + w * 0.1, y + h * 0.8, x - w / 2, y)
    }
    g.fill()
  }
  // What is left of the night, high up.
  bars('#8fa9ae', 0.3, [[-120, -560, 900, 40], [260, -500, 760, 34], [-330, -430, 620, 26], [120, -382, 560, 20], [430, -340, 640, 26], [-460, -300, 520, 18]])
  bars('#a9bdba', 0.42, [[60, -330, 520, 13], [-240, -268, 460, 15], [330, -236, 520, 15], [-520, -212, 420, 11]])
  // Its lower edges, which have seen the sun already.
  bars('#f6cdb0', 0.6, [[30, -322, 400, 7], [-250, -258, 330, 7], [350, -226, 420, 8], [-20, -196, 300, 6], [-420, -170, 380, 7], [190, -158, 420, 7]])
  bars('#ffe7bd', 0.9, [[150, -104, 700, 10], [-260, -92, 460, 7], [420, -80, 520, 7], [60, -70, 520, 6]])
  bars('#fff6df', 0.9, [[170, -90, 420, 6], [-130, -78, 260, 4]])
  g.globalAlpha = 1
}

/** Bars of mist with round ends, the way they lie in old scrolls: so that the carver need not say what is behind them. */
const mist = (parts: readonly (readonly [x: number, y: number, long: number, thick: number])[], colour = MIST): Cut => ({
  w: 640, h: 56, under: 14, sharp: 0.45,
  draw(p) { for (const [x, y, w, h] of parts) p.fill(colour, rect(x - w / 2, y - h, w, h, h / 2), 0) },
})

// The flat country ------------------------------------------------------------------------------------

/** An areca from far away: a hair, and on it a handful of feathers that hang down like combs. */
const palm = (x: number, h: number, s: number, lean = 2): Pt[][] => {
  const [u, v] = [x + lean * s, -h]
  const feather = (a: number, n: number): Pt[] => {
    const at = (t: number): Pt => [u + Math.cos(a) * n * t, v + Math.sin(a) * n * t + n * 0.62 * t * t]
    const comb = Array.from({ length: 6 }, (_, i): Pt[] => {
      const t = 0.94 - i * 0.145
      const deep = n * 0.36 * Math.sin(Math.PI * Math.min(1, t * 0.96)) ** 0.7
      const [[px, py], [qx, qy]] = [at(t), at(t - 0.07)]
      return [[px + Math.cos(a) * n * 0.05, py + deep], [qx, qy + deep * 0.22]]
    }).flat()
    return [...Array.from({ length: 8 }, (_, i) => at(i / 7)), ...comb]
  }
  return [rod([x, 2], [u, v], 2.2 * s), oval(u, v + 2 * s, 2.4 * s, 4 * s), ...[[-2.94, 24], [-2.42, 28], [-1.98, 27], [-1.5, 24], [-1.04, 27], [-0.58, 28],
    [-0.14, 24]].map(([a, n]) => feather(a!, n! * s))]
}
/** The top of a mango or a longan tree. */
const crown = (x: number, w: number, h: number, seed: number): Pt[] => curve([[x - w * 0.42, 2], ...Array.from({ length: 11 }, (_, i): Pt => {
  const a = Math.PI + ((i + 0.2) / 10.4) * Math.PI
  const k = (i % 2 ? 0.88 : 1.02) * (0.95 + speck(seed + i) * 0.1)
  return [x + (Math.cos(a) * w * k) / 2, Math.sin(a) * h * k - h * 0.04]
}), [x + w * 0.42, 2]], true, 3)

/** A long tiled roof, a door, two windows, and the wall painted yellow for the holiday; or the new kind, one room wide, with its tank. `air` is how much mist is in between. */
const farm = (p: Print, x: number, w: number, h: number, air: number, wall = '#ecd29a', roof = '#a8614a'): void => {
  const q = (c: string): string => blend(c, HAZE, air)
  p.fill(q(wall), rect(x - w * 0.43, -h * 0.56, w * 0.86, h * 0.58, 0), 0).fill(q('#7a6a5c'),
    many([rect(x - w * 0.34, -h * 0.42, w * 0.12, h * 0.24, 0), rect(x - w * 0.05, -h * 0.44, w * 0.13, h * 0.46, 0),
    rect(x + w * 0.22, -h * 0.42, w * 0.12, h * 0.24, 0)]), 0)
  p.fill(q(roof), [[x - w * 0.55, -h * 0.5], [x - w * 0.44, -h], [x + w * 0.44, -h], [x + w * 0.55, -h * 0.5]], 0)
    .fill(q(blend(roof, '#ffffff', 0.34)), [[x - w * 0.55, -h * 0.5], [x - w * 0.44, -h], [x - w * 0.3, -h], [x - w * 0.37, -h * 0.5]], 0)
    .fill(q('#e8d8bc'), rect(x - w * 0.45, -h - 1.6, w * 0.9, 2.4, 0), 0)
}
const tower = (p: Print, x: number, w: number, h: number, air: number, wall: string): void => {
  const q = (c: string): string => blend(c, HAZE, air)
  p.fill(q(wall), rect(x - w / 2, -h, w, h + 2, 0), 0).fill(q(blend(wall, '#8a7a70', 0.45)), rect(x + w * 0.24, -h, w * 0.26, h + 2, 0), 0)
  for (let y = -h + 5; y < -8; y += h * 0.3) p.fill(q('#6f6a68'), rect(x - w * 0.34, y, w * 0.46, h * 0.15, 0), 0)
    .fill(q('#f4ead4'), rect(x - w * 0.58, y + h * 0.18, w * 1.16, 2, 0), 0)
  p.fill(q('#c9ced0'), rect(x - w * 0.34, -h - w * 0.42, w * 0.56, w * 0.34, 3), 0)
}

/** The country as far as the sea: hedges, crowns, roofs, all of it one colour. */
const horizon: Cut = {
  w: 1700, h: 40, under: 6, sharp: 0.5,
  draw(p) {
    const r = rng(3)
    const shapes: Pt[][] = []
    for (let x = -845; x < 820; x += 40 + r() * 90) {
      const end = Math.min(835, x + 90 + r() * 190)
      shapes.push(curve([[x - 10, 3], [x + 8, -4], [(x + end) / 2, -7], [end - 8, -4], [end + 10, 3]], true, 4))
      for (; x < end; x += 9 + r() * 15) {
        const kind = r()
        if (kind < 0.2) shapes.push(...bamboo(x, 18 + r() * 14, Math.floor(r() * 999), 5, 1))
        else if (kind < 0.36) shapes.push(...palm(x, 20 + r() * 12, 0.34, r() - 0.5))
        else if (kind < 0.76) shapes.push(crown(x, 18 + r() * 24, 8 + r() * 8, r() * 99))
        else shapes.push([[x - 13, 2], [x - 13, -5], [x - 15, -5], [x - 11, -10], [x + 11, -10], [x + 15, -5], [x + 13, -5], [x + 13, 2]])
      }
    }
    p.wash([[0, FARTHEST], [0.7, FARTHEST], [1, HAZE]], many(shapes), [0, -40], [0, 3], 0)
  },
}
/** The next villages: roofs under bamboo, with somebody's yellow wall. */
const villages: Cut = {
  w: 1700, h: 84, under: 6, sharp: 0.55,
  draw(p) {
    const r = rng(12)
    const [back, front]: [Pt[][], Pt[][]] = [[], []]
    const homes: (() => void)[] = []
    for (let x = -835; x < 800; x += 70 + r() * 110) {
      const end = Math.min(830, x + 170 + r() * 190)
      front.push(curve([[x - 16, 3], [x + 6, -8], [x + (end - x) * 0.3, -12], [x + (end - x) * 0.7, -9], [end - 6, -11], [end + 16, 3]], true, 4))
      for (let n = 0; x < end; n++, x += 17 + r() * 24) {
        const [kind, at] = [r(), x]
        if (kind < 0.24) back.push(...bamboo(x, 46 + r() * 30, Math.floor(r() * 999), 7, 1.8))
        else if (kind < 0.44) back.push(...palm(x, 48 + r() * 28, 0.66, (r() - 0.5) * 4))
        else if (kind < 0.62) back.push(crown(x, 40 + r() * 26, 22 + r() * 14, r() * 99))
        else if (kind < 0.92) { const [w, h, c] = [44 + r() * 18, 19 + r() * 5, r()]; homes.push(() => farm(p, at, w, h, 0.5, c < 0.4 ? '#ecd29a' : '#efe6cf')) }
        else { const [w, h, c] = [15 + r() * 5, 40 + r() * 12, r()]; homes.push(() => tower(p, at, w, h, 0.52, c < 0.5 ? '#e0a890' : '#a8c8c4')) }
      }
    }
    p.wash([[0, FAR], [0.6, FAR], [1, blend(FAR, HAZE, 0.7)]], many(back), [0, -80], [0, 2], 0)
    for (const draw of homes) draw()
    p.wash([[0, MIDDLE], [1, HAZE]], many(front), [0, -14], [0, 3], 0)
  },
}
/** Two towers and a cross: every third village here has a church. It can be seen from the next three, and heard from ten. */
const church: Cut = {
  w: 60, h: 84, under: 4, sharp: 1,
  draw(p) {
    const [wall, shade, roof] = [blend('#f0d8a4', HAZE, 0.3), blend('#b99a78', HAZE, 0.34), blend('#9a6a58', HAZE, 0.34)]
    p.fill(wall, many([rect(-15, -38, 30, 40, 0), rect(-22, -57, 12, 59, 0), rect(10, -57, 12, 59, 0)]), 0)
      .fill(shade, many([rect(-13, -57, 3, 59, 0), rect(19, -57, 3, 59, 0)]), 0)
    p.fill(roof, many([[[-24, -57], [-16, -72], [-8, -57]], [[8, -57], [16, -72], [24, -57]], [[-12, -37], [0, -48], [12, -37]]]), 0)
      .fill(roof, many([rod([-16, -70], [-16, -81], 1.4), rod([16, -70], [16, -81], 1.4), rod([-19, -77], [-13, -77], 1.3), rod([13, -77], [19, -77], 1.3)]), 0)
    p.fill(shade, many([rect(-18, -51, 4, 9, 2), rect(14, -51, 4, 9, 2), rect(-18, -34, 4, 8, 2), rect(14, -34, 4, 8, 2), oval(0, -31, 4, 4),
      [...oval(0, -12, 5, 6, -Math.PI, 0), [5, 2], [-5, 2]]]), 0)
    p.wash([[0, HAZE + '00'], [1, HAZE]], rect(-30, -24, 60, 28, 0), undefined, undefined, 0)
  },
}
/** And every other one a pagoda, with corners that sail away. */
const pagoda: Cut = {
  w: 90, h: 70, under: 4, sharp: 1,
  draw(p) {
    const [roof, light, wall] = [blend('#96604c', HAZE, 0.36), blend('#c9927a', HAZE, 0.36), blend('#ecd0a0', HAZE, 0.3)]
    p.fill(wall, many([rect(-20, -20, 40, 22, 0), rect(-12, -38, 24, 12, 0)]), 0).fill(roof, many([[-13], [-3], [7]].map(([x]) => rect(x!, -14, 6, 16, 0))), 0)
    for (const [y, w, h] of [[-19, 38, 10], [-37, 27, 11]] as const) p.fill(roof,
      curve([[-w, y - 7], [-w * 0.72, y], [0, y + 1.4], [w * 0.72, y], [w, y - 7], [w * 0.62, y - 5.4], [w * 0.42, y - h], [-w * 0.42, y - h], [-w * 0.62, y - 5.4]], true, 3), 0)
      .fill(light, [[-w * 0.62, y - 4], [-w * 0.42, y - h], [-w * 0.2, y - h], [-w * 0.32, y - 0.6], [-w * 0.6, y - 1.4]], 0)
    p.fill(roof, many([rod([-9, -49], [9, -49], 2), rod([0, -48], [0, -58], 1.4), oval(0, -58, 2, 2.6)]), 0)
    p.wash([[0, HAZE + '00'], [1, HAZE]], rect(-44, -18, 88, 22, 0), undefined, undefined, 0)
  },
}

/** The same tree from close enough to see that it has leaves. Without them it would be a hill, and there are none here. */
const mango = (x: number, w: number, h: number, seed: number): Pt[] => leafage(crown(x, w, h, seed), 5.2, seed)
/** The sun is on the leaves on top. */
const lit = (p: Print, seed: number, trees: readonly (readonly [x: number, w: number, h: number])[]): void => {
  const r = rng(seed)
  p.faint(0.75, () => p.fill(blend(NEAR, '#eef2c8', 0.36), many(trees.flatMap(([x, w, h]) => Array.from({ length: Math.round((w * h) / 150) }, (): Pt[] => {
    const [a, k, s, turn] = [Math.PI * (1.12 + r() * 0.72), 0.34 + r() * 0.52, 3 + r() * 2.4, r() * 0.9 - 0.2]
    const [u, v, c, d] = [x + (Math.cos(a) * w * k) / 2, Math.sin(a) * h * k - h * 0.06, Math.cos(turn) * s, Math.sin(turn) * s]
    return [[u - c, v - d], [u + d * 0.42, v - c * 0.42], [u + c, v + d], [u - d * 0.42, v + c * 0.42]]
  }))), 0))
}

/** The neighbours behind the lane: three generations under bamboo, and a fire for tea. */
const grove = (kind: 0 | 1): Cut => ({
  w: 380, h: 214, under: 8, sharp: 0.72,
  draw(p) {
    if (kind) {
      p.wash([[0, '#a3bda9'], [1, HAZE]], many([...bamboo(-60, 150, 8, 9, 2.4), ...bamboo(96, 128, 27, 8, 2.4), ...palm(30, 186, 1.34, 5),
        ...palm(150, 160, 1.2, -5)]), [0, -170], [0, 4], 0)
      p.wash([[0, NEAR], [0.6, NEAR], [1, blend(NEAR, HAZE, 0.6)]],
        many([...palm(-130, 168, 1.3, -4), mango(-20, 120, 62, 5), mango(110, 140, 54, 9), mango(-142, 84, 40, 2)]), [0, -170], [0, 4], 0)
      lit(p, 7, [[-20, 120, 62], [110, 140, 54], [-142, 84, 40]])
      return
    }
    p.wash([[0, '#a3bda9'], [1, HAZE]], many([...bamboo(-116, 138, 5, 10, 2.4), ...bamboo(74, 118, 31, 8, 2.4), ...palm(20, 178, 1.3, -6)]), [0, -170], [0, 4], 0)
    farm(p, -30, 128, 52, 0.26, '#efd496', '#a35a44')
    tower(p, 84, 34, 92, 0.3, '#dba58e')
    p.wash([[0, NEAR], [0.6, NEAR], [1, blend(NEAR, HAZE, 0.6)]],
      many([...palm(-70, 196, 1.42, 6), ...palm(136, 150, 1.24, 4), ...bamboo(-128, 118, 14, 8, 2.6), mango(-96, 74, 34, 5), mango(36, 60, 26, 9), mango(130, 100, 38, 4)]),
      [0, -190], [0, 4], 0)
    lit(p, 11, [[-96, 74, 34], [36, 60, 26], [130, 100, 38]])
  },
})

/** The river is behind it. It is the highest thing between here and the sea, and the way to the south runs along the top. */
const dyke: Cut = {
  w: 1300, h: 22, under: 4, sharp: 0.7,
  draw(p) {
    p.wash([[0, '#9dba8c'], [0.6, '#bccba6'], [1, HAZE]], [[-650, 3], [-636, -15], [-300, -16.4], [200, -15.6], [636, -16], [650, 3]], undefined, undefined, 0.2)
      .fill('#dfe0c4', [[-636, -15], [-300, -16.4], [200, -15.6], [636, -16], [636, -14.4], [200, -13.8], [-300, -14.6], [-636, -13.2]], 0)
  },
}
/** They all go back today: a bike every few minutes, and on it what their mothers think of the food in the city. */
const south = ({ g, time }: Live): void => {
  const loads = [['#c8503a', 13], ['#5f8a94', 18], ['#d9a441', 11], ['#7a8f5a', 21], ['#a8566a', 14], ['#5b6f8a', 17]] as const
  for (const [i, [coat, high]] of loads.entries()) {
    const x = 700 - ((time * 7.4 + 90 + i * 236 + speck(i) * 90) % 1400)
    const y = -15.4 + Math.sin(x * 0.02) * 0.4
    g.fillStyle = '#5d6b62'
    g.beginPath()
    g.ellipse(x - 4, y - 1.8, 1.8, 1.8, 0, 0, 7)
    g.ellipse(x + 4, y - 1.8, 1.8, 1.8, 0, 0, 7)
    g.rect(x - 4.4, y - 4.8, 9.4, 2)
    g.fill()
    g.fillStyle = coat
    g.beginPath()
    g.ellipse(x - 0.8, y - 7.4, 2, 3.2, 0.16, 0, 7)
    g.fill()
    g.fillStyle = '#e8b13a'
    g.beginPath()
    g.ellipse(x - 1.6, y - 11.6, 1.8, 1.7, 0, 0, 7)
    g.fill()
    for (let k = 0, q = 0; q < high; k++) {
      const [bw, bh] = [5 + speck(i * 7 + k) * 3.4, 3 + speck(i * 5 + k) * 2.6]
      g.fillStyle = ['#efe3c8', '#8fa86a', '#c98a5a', '#e0c06a', '#b8c4c4'][(i + k) % 5]!
      g.fillRect(x + 1.4 + (speck(k + i) - 0.5) * 1.6, y - 5.4 - q - bh, bw, bh)
      q += bh
    }
  }
}

/** The boy with the flute, whom everybody knows from the print over the bed. He has grown up and assembles telephones; this is his nephew. */
const herd: Cut = { w: 90, h: 34, under: 4, sharp: 1.2, draw(p) { p.at(-12, 0, () => { buffalo(p) }, 0, 0.24) } }
/** The other one has a friend. */
const grazing = (down: boolean): Cut => ({
  w: 50, h: 30, under: 5, sharp: 1.2,
  draw(p) {
    const [dark, ink] = ['#75675f', '#4a4039']
    p.at(0, 0, () => {
      p.faint(0.36, () => p.fill(dark, oval(0, 3, 20, 3), 0))
      for (const x of [-14, -8, 9, 15]) p.fill(x % 2 ? dark : ink, [[x - 1.8, -11], [x + 2, -11], [x + 1.4, 0], [x - 1.4, 0]], 0)
      p.shape(dark, curve([[-21, -20], [-13, -25], [2, -24.4], [14, -26], [20, -21], [19, -13], [12, -9], [-2, -8], [-16, -9.4], [-22, -14]], true, 4), 1, ink)
      p.line(curve([[-21, -20], [-25, -15], [-24, -8]]), 1.1, ink)
      if (down) p.shape(dark, curve([[17, -22], [25, -15], [29, -4], [25, -1], [21, -6], [16, -13]], true, 4), 1, ink)
        .lines([curve([[24, -15], [20, -21], [22, -26]]), curve([[27, -13], [32, -16], [31, -22]])], 1.7, '#efe6cf')
      else p.shape(dark, curve([[17, -24], [25, -26], [33, -20], [35, -14], [31, -12], [24, -14], [18, -14]], true, 4), 1, ink)
        .lines([curve([[24, -25], [18, -29], [14, -35]]), curve([[27, -25], [29, -31], [25, -37]])], 1.7, '#efe6cf')
      p.fill(C.white, curve([[-4, -25], [-6, -30], [-1, -33], [2, -36], [4.4, -35.4], [3.4, -31], [1, -26]], true, 3), 0).line([[4, -35], [7.4, -34.4]], 1, '#d9a441')
    }, 0, 0.66)
  },
})

/** The first rice of the year goes in while everybody still has cake in the fridge. One beside the other, backwards, up to the knee in the sky. */
const PLANT = [['#b06a58', '#f0dcaa'], ['#8a78a0', '#ecd59c'], ['#5a8a98', '#f2dfb0'], ['#cf7f86', '#f0dcaa'], ['#7f9a62', '#ecd59c']] as const
const planters = (turn: number): Cut => ({
  w: 232, h: 46, under: 24, sharp: 1.15,
  draw(p) {
    for (const [i, [shirt, hat]] of PLANT.entries()) {
      const [x, y] = [-88 + i * 43 + (i % 2) * 6, (i % 3) * 1.8 - 1]
      const down = (i + turn) % 2 === 0
      const back = i === 3
      p.at(x, y, () => {
        // In the water she stands once more, on her head.
        p.faint(0.3, () => p.fill('#4a5a52', many([rod([1, 0], [2, 9], 3), rod([6, 0], [6.4, 9], 3)]), 0)
          .fill(shirt, oval(back ? 4 : -2, 14, back ? 5 : 9, 4.4), 0).fill(hat, oval(back ? 4 : -14, back ? 20 : 13, 8, 2), 0))
        // Trousers rolled up as far as they go.
        p.fill('#42504e', many([curve([[-0.6, -15], [-1.6, -8], [-0.6, -3], [3, -3], [3, -8], [4.8, -14]], true, 3),
          curve([[4, -14], [5, -8], [5.4, -3], [8.6, -3], [8.8, -9], [8, -16]], true, 3)]), 0)
          .fill('#dba87e', many([rod([1.2, -3], [1.4, 1], 2.2), rod([7, -3], [7.2, 1], 2.2)]), 0)
        if (back) {
          // Number four stands up, and puts a hand where it hurts.
          p.fill(shirt, curve([[-0.4, -13], [-1.4, -23], [0.6, -31], [7, -31.6], [10, -24], [9, -13]], true, 3), 0)
            .line([[7.6, -28.6], [13.4, -22.6], [8.6, -17]], 2.5, shirt).line([[1, -28], [-2.6, -20], [-1, -14]], 2.4, shirt)
          p.fill('#dba87e', oval(3.4, -34, 2.7, 3), 0).fill(hat, curve([[-7.4, -33.4], [-1, -38.6], [3.4, -43], [8, -38.6], [14, -33.4], [3.4, -32]], true, 2), 0)
            .line(curve([[-7.4, -33.4], [3.4, -31.8], [14, -33.4]]), 0.9, '#b8965a')
          return
        }
        p.fill(shirt, curve([[8.8, -13], [9, -19], [3, -23.4], [-6, -21.4], [-12.4, -16], [-11, -11.6], [-2, -12.6]], true, 4), 0)
        const hand: Pt = down ? [-13, -1.6] : [-8, -6]
        p.line(curve([[-8.4, -15], [-12.4, -9], hand]), 2.2, shirt).line([[hand[0], hand[1] - 0.6], [hand[0] - 0.6, hand[1] + 1]], 1.8, '#dba87e')
        p.line(curve([[-4, -14], [-3.4, -9], [0, -8]]), 2, shirt).fill('#8fbf58',
          many([[[-1, -8], [3, -13.4], [4, -7]], [[0, -8], [6.4, -11.6], [4, -6]], [[-1, -8], [-0.4, -14], [2, -8]]]), 0)
        p.fill(hat, curve([[-24, -14], [-17.6, -19.6], [-14.4, -24.6], [-9, -19.4], [-4.6, -13.4], [-14.6, -11.4]], true, 2), 0)
          .line(curve([[-24, -14], [-14.6, -11], [-4.6, -13.4]]), 0.9, '#b8965a')
      })
    }
    // Bundles thrown ahead of them, each where it will be needed.
    p.fill('#86b254', many([-108, -68, -26, 18, 56, 102].flatMap((x, i): Pt[][] => [-0.5, 0, 0.5].map((a): Pt[] => [[x, 3 + (i % 3) * 3],
      [x + a * 8 - 1.2, -5 + (i % 3) * 3], [x + a * 8 + 1.2, -5 + (i % 3) * 3]]))), 0)
  },
})

const egret: Cut = {
  w: 26, h: 30, under: 12, sharp: 1,
  draw(p) {
    p.faint(0.4, () => p.fill(C.white, oval(0, 7, 6, 3), 0))
    p.lines([[[-1, -9], [-1.4, 0]], [[1.4, -9], [2.4, 0]]], 0.9, '#7a7a68')
      .fill('#fffdf4', curve([[-9, -10], [-4, -16], [3, -17], [5, -22], [4, -27], [7, -28], [8, -25], [7, -19], [6, -12], [0, -8]], true, 4), 0)
        .line([[7.6, -26.4], [13, -25]], 1.2, '#d9a441')
  },
}

const DYKES = [0.045, 0.085, 0.13, 0.185, 0.25, 0.325, 0.41, 0.52, 0.66] as const
/** Which part of the sky lies in the field, how much of it: water, water with rice in it, or mud that has just been turned. */
const WATER = ['#fbe6c2', '#f3e6cb', '#e4e4d0'] as const

let here: Field | undefined
const country = (f: Field): void => {
  here = f
  const { g, w } = f
  const k = f.m(1) / 100
  const span = (d: number): [number, number] => [f.at - w / 2 / f.m(d) - 2, f.at + w / 2 / f.m(d) + 2]
  const cell = (row: number, each: (kind: number, x0: number, x1: number, y0: number, y1: number, n: number, d: number) => void): void => {
    const [d0, d1] = [DYKES[row]!, DYKES[row + 1]!]
    const gap = 15 + row * 1.5
    const [a, b] = span(d0)
    for (let n = Math.floor(a / gap) - 1; n * gap < b; n++) {
      const [from, to] = [(n + speck(n * 7 + row) * 0.5) * gap, (n + 1 + speck((n + 1) * 7 + row) * 0.5) * gap]
      each(speck(n * 3.3 + row * 17), f.x(from, d0), f.x(to, d0), f.y(d0), f.y(d1), n, d1)
    }
  }
  for (const [mine, colour] of [[0, WATER[0]], [1, WATER[1]], [2, '#d2d9b0'], [3, '#cbbb9c']] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let row = 0; row < DYKES.length - 1; row++) cell(row, (kind, x0, x1, y0, y1) => {
      if ((kind < 0.26 ? 0 : kind < 0.42 ? 1 : kind < 0.82 ? 2 : 3) === mine) g.rect(x0, y0, x1 - x0, y1 - y0)
    })
    g.fill()
  }
  // Rice that is a day old: three blades, and the same three in the water.
  for (const [colour, up] of [['#a9b98a', -0.5], ['#7fa352', 1]] as const) {
    g.strokeStyle = colour
    g.lineWidth = Math.max(0.8, 1.2 * k)
    g.beginPath()
    for (let row = 1; row < DYKES.length - 1; row++) cell(row, (kind, x0, x1, y0, y1, n) => {
      if (kind < 0.42 || kind > 0.82) return
      const lines = row < 3 ? 1 : 2
      for (let j = 0; j < lines; j++) {
        const y = y0 + ((j + 0.8) / lines) * (y1 - y0) * 0.86
        const step = (5 + row * 1.7) * Math.max(0.8, k)
        for (let x = Math.max(x0 + step, -5); x < Math.min(x1 - step * 0.4, w + 5); x += step) {
          const h = (2.4 + row * 1.1) * Math.max(0.8, k) * (0.8 + speck(n + x) * 0.4) * up
          g.moveTo(x, y)
          g.lineTo(x - h * 0.3, y - h)
          g.moveTo(x, y)
          g.lineTo(x + Math.abs(h) * 0.36, y - h * 0.9)
        }
      }
    })
    g.stroke()
  }
  // The dykes, as wide as one foot, with grass on them.
  g.fillStyle = '#93ad73'
  g.beginPath()
  for (let row = 0; row < DYKES.length - 1; row++) {
    const d = DYKES[row]!
    const t = Math.max(1, (1.6 + row * 0.7) * k)
    g.rect(0, f.y(d) - t, w, t)
    cell(row, (_, x0, __, y0, y1) => {
      g.moveTo(x0 - t, y0)
      g.lineTo(x0 + t, y0)
      g.lineTo(x0 + t * 2 + (x0 - w / 2) * 0.03, y1)
      g.lineTo(x0 - t * 2 + (x0 - w / 2) * 0.03, y1)
    })
  }
  g.fill()
}

/** The yard: bricks, swept by the rain, and what stands on them of the sky. */
const PUDDLES = [[99.95, 0.945, 0.62], [101.7, 0.915, 0.9], [102.9, 0.968, 0.7], [104.75, 0.93, 0.36], [97.6, 0.97, 0.8], [96.2, 0.94, 0.44]] as const
const yard = ({ g }: Live): void => {
  if (!here) return
  const f = here
  const { w } = f
  const k = f.m(1) / 100
  const dots = (g.getTransform().e * 2) / w
  g.setTransform(dots, 0, 0, dots, 0, 0)
  const quad = (a: number, b: number, d0: number, d1: number): void => {
    g.moveTo(f.x(a, d0), f.y(d0))
    g.lineTo(f.x(b, d0), f.y(d0))
    g.lineTo(f.x(b, d1), f.y(d1))
    g.lineTo(f.x(a, d1), f.y(d1))
    g.closePath()
  }
  // Gardens behind the wall, and trodden earth along the lane.
  g.fillStyle = '#8ea36a'
  g.beginPath()
  quad(70, 150, 0.62, 0.9)
  g.fill()
  g.fillStyle = '#b39672'
  g.beginPath()
  quad(70, 150, 0.86, 1.01)
  g.fill()
  const wet = g.createLinearGradient(0, f.y(0.62), 0, f.y(1.01))
  wet.addColorStop(0, '#d3b9a2')
  wet.addColorStop(0.7, '#bd8066')
  wet.addColorStop(1, '#a9604a')
  g.fillStyle = wet
  g.beginPath()
  quad(GATEPOST, 119, 0.6, 1.01)
  g.fill()
  g.strokeStyle = '#86483a'
  g.lineWidth = Math.max(0.6, 0.8 * k)
  g.beginPath()
  for (const d of [0.69, 0.745, 0.805, 0.87, 0.94]) { g.moveTo(f.x(GATEPOST, d), f.y(d)); g.lineTo(f.x(119, d), f.y(d)) }
  for (let at = GATEPOST; at < 119; at += 0.36) { g.moveTo(f.x(at, 0.6), f.y(0.6)); g.lineTo(f.x(at, 1.01), f.y(1.01)) }
  g.stroke()
  // Bow and arrow: the rain has taken most of the lime with it. They have done their work.
  g.strokeStyle = '#f3e6d666'
  g.lineWidth = 3.4 * k
  g.beginPath()
  g.moveTo(f.x(101.4, 0.835), f.y(0.835))
  g.lineTo(f.x(99.9, 0.835), f.y(0.835))
  g.stroke()
  const pool = (grow: number): void => {
    g.beginPath()
    for (const [at, d, r] of PUDDLES) {
      const [x, y, rx, ry] = [f.x(at, d), f.y(d), r * 100 * k * grow, 4.6 * k * grow]
      g.moveTo(x + rx, y)
      for (let i = 1; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2
        const q = 1 + 0.12 * Math.sin(a * 3 + at) + 0.07 * Math.sin(a * 5 + at * 3)
        g.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q)
      }
      g.closePath()
    }
  }
  g.fillStyle = '#74402f'
  pool(1.05)
  g.fill()
  g.fillStyle = SKY
  pool(0.97)
  g.fill()
  g.save()
  pool(0.97)
  g.clip()
  g.fillStyle = SLIT
  for (const [at, d, r] of PUDDLES) g.fillRect(f.x(at, d) - r * 110 * k, f.y(d) - 1.6 * k, r * 220 * k, 2.4 * k)
  g.restore()
}

// The yard, thing by thing ------------------------------------------------------------------------------

/** What is behind the arch by day: the lane, and at the end of it somebody who has waited five days to be allowed to sweep. */
const lane = (p: Print): void => {
  p.wash([[0, '#b9cbc6'], [0.42, '#dfe1d0'], [0.6, '#fbdcae'], [0.8, HAZE], [1, HAZE]], rect(-160, -334, 320, 336, 0), [0, -334], [0, -60], 0)
  p.wash([[0, '#b7cbb8'], [1, HAZE]], many([...bamboo(-26, 74, 6, 7, 2), ...palm(24, 104, 0.9, 3), ...palm(-6, 88, 0.8, -2),
    crown(44, 66, 34, 3)].map((q) => q.map(([x, y]): Pt => [x, y - 62]))), [0, -170], [0, -62], 0)
  p.shape('#e3c698', [[-160, -238], [-46, -138], [-46, -66], [-160, 2]], 1.9).shape('#c9a272', [[160, -226], [52, -132], [52, -66], [160, 2]], 1.9)
  p.shape('#8c5a48', [[-160, -286], [-52, -160], [-40, -136], [-160, -226]], 1.9).shape('#7a4a3c', [[160, -270], [58, -154], [46, -130], [160, -214]], 1.9)
  p.shape('#6f6152', [[-138, -160], [-108, -138], [-108, -28], [-138, -10]], 1.7).shape('#7f9c8c', [[-84, -118], [-66, -106], [-66, -56], [-84, -45]], 1.4)
    .shape('#5f5448', [[140, -140], [112, -122], [112, -32], [140, -14]], 1.7).shape('#7f9c8c', [[88, -112], [72, -102], [72, -80], [88, -86]], 1.4)
  p.shape('#cf3a26', [[-104, -138], [-96, -132], [-96, -64], [-104, -60]], 1.2).shape('#cf3a26', [[108, -122], [100, -116], [100, -62], [108, -58]], 1.2)
  for (const [x, y, s] of [[-92, -196, 1], [98, -188, 0.94]] as const) p.line([[x, y + 36], [x + (x < 0 ? 12 : -12), y - 34]], 2.2)
    .shape('#d8301f', x < 0 ? [[x + 12, y - 34], [x + 58 * s, y - 28], [x + 56 * s, y + 2], [x + 6, y - 4]] : [[x - 12, y - 34], [x - 58 * s, y - 28],
      [x - 56 * s, y + 2], [x - 6, y - 4]], 1.6)
    .shape('#ffd84a', Array.from({ length: 10 }, (_, i): Pt => {
      const [a, k] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 3.6 : 9]
      return [x + (x < 0 ? 33 : -33) * s + Math.cos(a) * k, y - 16 + Math.sin(a) * k]
    }), 0.6, '#d8301f')
  p.shape('#b8745a', [[-46, -66], [52, -66], [160, 4], [-160, 4]], 1.8)
  p.wash([[0, '#fbe6c4ee'], [0.5, '#e6e2d088'], [1, '#dfe6da22']], [[-24, -65], [30, -65], [84, 3], [-78, 3]], [0, -66], [0, 3], 0)
  p.lines([...[-60, -52, -42, -28, -12].map((y): Pt[] => {
    const t = (y + 66) / 70
    return [[-46 - 114 * t, y], [52 + 108 * t, y]]
  }), ...[-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((t): Pt[] => [[3 + t * 49, -66], [t * 160, 4]])], 1.1, '#8a4a38')
  // She sweeps out the old year: petals, red paper, sunflower seeds, the first four days.
  p.at(14, -38, () => {
    p.line([[-19, 0], [2, -34]], 2.6, '#b88f52').shape('#c9a35c', [[-17, -6], [-27, 4], [-13, 5], [-12, -4]], 1.4)
    p.fill('#3f4a48', many([rect(1, -16, 4.6, 17, 1), rect(7, -16, 4.6, 17, 1)]), 0).shape('#8f5f4e',
      curve([[0, -14], [-1, -30], [3, -38], [10, -38], [13, -30], [12, -14]], true, 4), 1.6)
    p.line(curve([[4, -34], [-3, -28], [-3, -22]]), 4.4).line(curve([[4, -34], [-3, -28], [-3, -22]]), 2.6, '#8f5f4e')
    p.shape(C.skin, oval(5, -43, 5, 5.4), 1.4).shape('#ecd9a4', [[-8, -43], [5, -55], [18, -43], [5, -45]], 1.5)
  }, 0, 1.06)
  p.fill('#e0788a', many(Array.from({ length: 16 }, (_, i) => oval(-22 + speck(i) * 18, -33 + speck(i + 5) * 5, 1.8, 1.1))), 0)
    .fill('#cf3a26', many(Array.from({ length: 9 }, (_, i) => oval(-24 + speck(i + 30) * 20, -33 + speck(i + 45) * 5, 1.6, 1))), 0)
}

/** It hung out all night: nobody thinks of the washing when people are playing cards. One sock is Dad's. It was not that long yesterday. */
const washing: Cut = {
  w: 330, h: 16, under: 140,
  draw(p) {
    const at = (t: number): Pt => [-150 + t * 300, -8 + Math.sin(t * Math.PI) * 42]
    p.line(Array.from({ length: 19 }, (_, i): Pt => at(i / 18)), 1.7)
    // The coloured bulbs are out, and for the rest of the year this is a clothes line again.
    for (let i = 0; i < 12; i++) {
      const [x, y] = at((i + 0.5) / 12)
      p.line([[x, y], [x, y + 4]], 1.3).shape(blend(['#ff6a4a', '#ffd34a', '#5ae08a', '#5ab4ff', '#ff7ab0'][i % 5]!, '#8a8a82', 0.42), oval(x, y + 8, 3.4, 4.4), 1)
    }
    const peg = (x: number, y: number, c = '#c9a35c'): void => void p.shape(c, rect(x - 1.8, y - 5, 3.6, 10, 0.6), 1.1)
    const hung = (t: number, colour: string, shape: Path, more?: () => void): void => {
      const [x, y] = at(t)
      p.at(x, y, () => {
        p.shape(colour, shape, 1.9)
        more?.()
        const xs = shape.map((q) => q[0])
        peg(Math.min(...xs) + 5, 1)
        if (Math.max(...xs) - Math.min(...xs) > 24) peg(Math.max(...xs) - 5, 1)
      })
    }
    // The sock.
    hung(0.085, '#cf3f2c', curve([[-8, 0], [8, 0], [8.6, 40], [9, 84], [17, 94], [16, 104], [4, 106], [-6, 98], [-8, 84], [-7, 40]], true, 4),
      () => p.lines([[[-7.4, 7], [7.8, 7]], [[-7.6, 12], [7.8, 12]]], 1.6, '#fbf4e2').line(curve([[-5, 88], [2, 90], [6, 84]]), 1.2).line([[2, 20], [2.6, 70]], 1.1, '#8f2a1c'))
    // Dad's singlet, Tí's trousers, the tea towel, Gran's blouse.
    hung(0.3, C.white, curve([[-20, 0], [-13, 0], [-10, 14], [0, 19], [10, 14], [13, 0], [20, 0], [19, 18], [24, 28], [24, 66], [0, 70], [-24, 66], [-24, 28],
      [-19, 18]], true, 3),
      () => p.lines([curve([[-14, 34], [-12, 50], [-15, 63]]), curve([[10, 30], [12, 48], [9, 64]])], 1.1, '#b9b09c'))
    hung(0.5, '#5b8fb0', [[-15, 0], [15, 0], [18, 40], [4, 42], [0, 18], [-4, 42], [-18, 40]], () => p.line([[-15, 5], [15, 5]], 1.3)
      .dot(-8, 26, 2.4, '#f2c94c').dot(9, 28, 2.4, '#f2c94c'))
    hung(0.67, '#f0e2c0', [[-13, 0], [13, 0], [13, 38], [-13, 39]], () => p.lines([[[-13, 8], [13, 8]], [[-13, 31], [13, 30.6]]], 1.8, '#c8402a')
      .lines([[[-7, 0], [-7, 39]], [[7, 0], [7, 38]]], 1.1, '#c8402a'))
    hung(0.87, '#7a4a58', curve([[-26, 6], [-10, 0], [10, 0], [26, 6], [30, 34], [20, 36], [17, 20], [17, 56], [0, 59], [-17, 56], [-17, 20], [-20, 36], [-30, 34]], true, 3),
      () => p.line([[0, 4], [0, 57]], 1.2).dot(0, 16, 1.3, C.yellow).dot(0, 28, 1.3, C.yellow).dot(0, 40, 1.3, C.yellow))
  },
}

/** Eleven people have eaten here for four days. The tray is so large that it has a hook of its own. */
const bowls: Cut = {
  w: 128, h: 92,
  draw(p) {
    p.fill('#7c4434', oval(0, 1, 52, 4), 0)
    p.lines([[[-46, -30], [-48, 0]], [[46, -30], [48, 0]], [[-30, -30], [-30, -2]], [[30, -30], [30, -2]]], 6)
      .lines([[[-46, -30], [-48, 0]], [[46, -30], [48, 0]], [[-30, -30], [-30, -2]], [[30, -30], [30, -2]]], 3, '#b89a5a')
    // The aluminium tray, leaning.
    p.shape('#c9d2d0', oval(-22, -62, 27, 27), 2.2).fill('#e8ecE6'.toLowerCase(), oval(-22, -62, 21.6, 21.6), 0).line(oval(-22, -62, 21.6, 21.6), 1.2, '#8a9492', true)
      .fill('#fbfaf2', curve([[-36, -72], [-24, -80], [-12, -76], [-22, -68], [-34, -58]], true, 4), 0)
    p.shape('#d2b36c', rect(-54, -36, 108, 7, 1), 2).lines([-42, -30, -18, -6, 6, 18, 30, 42].map((x): Pt[] => [[x, -35], [x, -30]]), 1.1, '#8a6a34')
    // Bowls on their heads, five, four and three, and chopsticks to dry in a tin.
    const bowl = (x: number, y: number): void => {
      p.shape('#fbf8ee', curve([[x - 8.4, y], [x - 7.4, y - 6], [x - 3.6, y - 9], [x + 3.6, y - 9], [x + 7.4, y - 6], [x + 8.4, y]], false, 3), 1.6)
        .line(curve([[x - 7.4, y - 3], [x, y - 2], [x + 7.4, y - 3]]), 1.2, '#4a78a8')
        .line([[x - 3, y - 10], [x + 3, y - 10]], 1.8)
    }
    for (const [n, x, y] of [[4, -8, -36], [3, 1, -47], [2, 10, -58]] as const) for (let i = 0; i < n; i++) bowl(x + i * 18, y)
    p.shape('#5b93b8', rect(-52, -52, 12, 16, 1), 1.7).lines([[[-50, -52], [-53, -70]], [[-47, -52], [-47, -73]], [[-44, -52], [-41, -71]],
      [[-45, -52], [-44, -69]]], 1.7, '#8a4e2c')
  },
}

/** It was full. */
const crate: Cut = {
  w: 60, h: 46,
  draw(p) {
    p.fill('#6f4a38', oval(0, 1, 26, 3), 0)
    p.shape('#d9a52c', [[-23, -31], [23, -31], [22, 0], [-22, 0]], 2.1).shape('#8a6a1e', [[-18, -27], [18, -27], [17.4, -17], [-17.4, -17]], 1.4)
      .lines([[[-8, -14], [-8, -2]], [[8, -14], [8, -2]], [[-21, -9], [21, -9]]], 1.6, '#8f6a14').shape('#6f5416', rect(-7, -26, 14, 5, 2), 1.3)
    p.shape('#7a4a24', [[8, -30], [8, -38], [10.4, -41], [10.4, -45], [13.6, -45], [13.6, -41], [16, -38], [16, -30]], 1.5).fill('#d8301f', rect(9.4, -36.6, 5.4, 4, 0), 0)
  },
}

/** Upside down on its own bricks. It has done what it is for, and it will be New Year again in three hundred and fifty days. */
const coldPot: Cut = {
  w: 150, h: 104, under: 12,
  draw(p) {
    p.fill('#8f7a6c', oval(0, 2, 62, 6), 0).fill('#6a5a52', oval(4, 1, 44, 3.6), 0)
    p.shape('#6b452e', [[-72, 1], [-70, -8], [-40, -10], [-38, -2]], 1.9).shape('#c98048', oval(-71, -3.6, 3.2, 4.6), 1.5)
    for (const x of [-30, 30]) p.shape('#a5502f', rect(x - 10, -11, 20, 11, 0.6), 1.8)
    p.shape('#3f3735', curve([[-35, -11], [-37, -22], [-36, -74], [-28, -80], [28, -80], [36, -74], [37, -22], [35, -11]], false, 2), 2.4)
    p.fill('#6d645f', [[-31, -72], [-24, -76], [-26, -24], [-33, -20]], 0).fill('#c9d2cc', [[-28, -76.6], [10, -78.6], [22, -77], [-20, -74.4]], 0)
      .lines([[[-36, -22], [36, -22]], [[-36, -48], [36, -48]]], 1.5, '#1f1816')
    p.line(curve([[-37, -30], [-47, -30], [-47, -44], [-37, -43]]), 3.2).line(curve([[37, -30], [47, -30], [47, -44], [37, -43]]), 3.2)
    // The lid leans against it.
    p.shape('#8a7a6e', curve([[44, 0], [40, -20], [45, -44], [53, -56], [56, -40], [54, -14], [50, 1]], true, 4), 2)
  },
}

/** Whatever hung as high as a goat can reach is gone. The envelopes went on the first day. */
const eaten: Cut = {
  w: 100, h: 136,
  draw(p) {
    p.fill('#7c4434', oval(0, 1, 30, 4), 0)
    p.shape('#3f78a0', curve([[-24, -34], [-21, -12], [-14, 0], [14, 0], [21, -12], [24, -34]], false, 4), 2.2).shape('#5b93b8', rect(-28, -40, 56, 8, 2), 2)
      .line(curve([[-18, -20], [-9, -14], [0, -20], [9, -14], [18, -20]]), 1.7, C.white).line([[-13, -5], [13, -5]], 1.4, C.white)
    p.shape('#6b4a34', [[-3.4, -38], [-2.6, -84], [2.6, -84], [3.4, -38]], 1.6)
    p.lines([curve([[0, -52], [-12, -62], [-20, -76]]), curve([[1, -48], [14, -58], [24, -70]]), curve([[0, -66], [10, -74], [15, -86]]),
      curve([[-1, -62], [-8, -74], [-8, -86]])], 2, '#6b4a34')
    p.shape('#3f7a4c', curve([[-32, -80], [-34, -94], [-22, -112], [0, -130], [21, -112], [34, -94], [35, -84], [22, -78], [12, -84], [0, -78], [-10, -84],
      [-20, -76]], true, 4), 2.3)
    const r = rng(31)
    p.fill('#639a5c', many(Array.from({ length: 48 }, () => {
      const h = 0.4 + r() * 0.6
      const [x, y, a, s] = [(r() - 0.5) * 76 * (1 - h * 0.72), -52 - h * 74, r() * 3, 5 + r() * 3]
      return [[x - Math.cos(a) * s, y - Math.sin(a) * s], [x + Math.sin(a) * s * 0.4, y - Math.cos(a) * s * 0.4], [x + Math.cos(a) * s, y + Math.sin(a) * s],
        [x - Math.sin(a) * s * 0.4, y + Math.cos(a) * s * 0.4]] as Pt[]
    })), 0)
    for (let i = 0; i < 17; i++) {
      const h = 0.44 + r() * 0.5
      const [x, y] = [(r() - 0.5) * 72 * (1 - h * 0.74), -53 - h * 72]
      p.shape(i % 5 ? '#f59a2c' : '#ffc24a', oval(x, y, 3.8, 4), 1.2).dot(x - 1.1, y - 1.3, 0.9, '#fff0c0')
    }
    // What is left below: two leaves that were bitter.
    for (const [x, y] of [[-20, -77], [24, -71], [-13, -63]] as const) p.shape('#639a5c', curve([[x, y], [x + 4, y - 5], [x + 9, y - 3], [x + 4, y + 1]], true, 3), 1.1)
  },
}

/** They saw the fireworks from here. The chairs are still looking. */
const chairs: Cut = {
  w: 60, h: 34, under: 2, sharp: 1,
  draw(p) {
    for (const [x, c] of [[-13, '#c8503a'], [11, '#4f8aa4']] as const) p.fill(c,
      many([[[x - 7, -28], [x + 5, -28], [x + 6, -13], [x - 6, -13]], [[x - 7, -13], [x + 8, -13], [x + 9, -9], [x - 7, -9]],
      rod([x - 6, -10], [x - 8, 0], 2), rod([x + 7, -10], [x + 9, 0], 2)]), 0).lines([[[x - 3, -25], [x - 2.4, -15]], [[x + 1, -25], [x + 1.6, -15]]], 1.1,
        blend(c, '#2a1c18', 0.5))
  },
}

/** Drops along the eaves and off every leaf: it has stopped raining up there, but not here. */
const drips = (spots: readonly (readonly [x: number, from: number, to: number])[]) => ({ g, time }: Live): void => {
  g.fillStyle = '#f2f6ee'
  g.strokeStyle = '#8f9f9c'
  g.lineWidth = 0.8
  g.beginPath()
  const rings: [number, number, number][] = []
  for (const [i, [x, from, to]] of spots.entries()) {
    const beat = 1.7 + speck(i * 3.1) * 2.6
    const t = (time + speck(i) * beat) % beat
    const fall = Math.sqrt((to - from) / 490)
    if (t < fall) {
      const y = from + 490 * t * t
      g.moveTo(x + 1.5, y)
      g.ellipse(x, y, 1.5, 3.4 + t * 5, 0, 0, 7)
    } else {
      if (t < fall + 0.5) rings.push([x, to, t - fall])
      // The next one is getting ready.
      const swell = Math.max(0, (t - beat * 0.5) / (beat * 0.5))
      g.moveTo(x + 1.4, from + swell * 2)
      g.ellipse(x, from + swell * 2, 0.9 + swell * 0.6, 1.2 + swell * 1.8, 0, 0, 7)
    }
  }
  g.fill()
  g.stroke()
  g.strokeStyle = '#fbfaf0'
  g.lineWidth = 1.3
  for (const [x, y, t] of rings) {
    g.globalAlpha = 1 - t * 2
    g.beginPath()
    g.ellipse(x, y, 2 + t * 26, (2 + t * 26) * 0.24, 0, 0, 7)
    g.stroke()
  }
  g.globalAlpha = 1
}

/** Somebody has made a fire for tea. On such a morning the smoke goes up as far as the ridge, thinks about it, and lies down. */
const smoke = (tall: number, lean: number, seed: number) => ({ g, time }: Live): void => {
  for (const [w, a] of [[1, 0.5], [0.45, 0.6]] as const) {
    g.fillStyle = '#f6f3e8'
    g.globalAlpha = a
    const at = (t: number): [number, number, number] => {
      const bend = t < 0.5 ? 0 : (t - 0.5) * 2
      return [Math.sin(t * 7 - time * 0.55 + seed) * (1 + t * 7) + bend * bend * lean, -t * tall + bend * bend * tall * 0.4, (1.6 + t * 8) * w * (t > 0.86 ? (1 - t) / 0.14 : 1)]
    }
    g.beginPath()
    for (let i = 0; i <= 26; i++) { const [x, y, r] = at(i / 26); g.lineTo(x - r, y - r * (i > 13 ? 0.6 : 0)) }
    for (let i = 26; i >= 0; i--) { const [x, y, r] = at(i / 26); g.lineTo(x + r, y + r * (i > 13 ? 0.6 : 0)) }
    g.fill()
  }
  g.globalAlpha = 1
}

/** Three of them, on the way to where the ploughing is. */
const egrets = ({ g, time }: Live): void => {
  g.fillStyle = '#fffdf4'
  g.beginPath()
  for (const [x, y, k, i] of [[0, 0, 0.46, 0], [-50, 13, 0.4, 1], [-84, -9, 0.42, 2], [-120, 18, 0.36, 3]] as const) {
    const beat = Math.sin(time * 5 + i * 1.7) * Math.max(0.14, Math.sin(time * 0.7 + i))
    const tip = -14 - beat * 16
    g.moveTo(x + 26 * k, y - 5 * k)
    g.quadraticCurveTo(x + 12 * k, y - 9 * k, x, y - 4 * k)
    g.lineTo(x - 36 * k, y + k)
    g.quadraticCurveTo(x - 4 * k, y + 5 * k, x + 12 * k, y - 2 * k)
    g.closePath()
    g.moveTo(x + 6 * k, y - 3 * k)
    g.quadraticCurveTo(x - 4 * k, y + tip * 0.9 * k, x - 24 * k, y + (tip * 1.5 + 4) * k)
    g.quadraticCurveTo(x - 14 * k, y + tip * 0.3 * k, x - 10 * k, y - 2 * k)
    g.closePath()
  }
  g.fill()
}

/**
 * The wire from the neighbours to the gate, and the swallows. They came with the spring: up here, on the very day on which everybody who can ride
 * a motorbike goes the other way.
 */
const WIRES = [[-1500, 700, 640], [-1500, 676, 612]] as const
const wire = ([, end, low]: readonly [number, number, number], x: number): number => -(low + (end - low) * (x / 1500) ** 2)
const swallow = (g: CanvasRenderingContext2D, x: number, y: number, way: number, nod: number): void => {
  g.save()
  g.translate(x, y)
  g.scale(way, 1)
  g.fillStyle = '#26313f'
  g.beginPath()
  // Two long feathers under the wire, a back, a round head, and a beak that is hardly there.
  g.moveTo(-5, -7)
  g.quadraticCurveTo(-11, 6, -14, 21)
  g.lineTo(-9, 11)
  g.lineTo(-7, 20)
  g.quadraticCurveTo(-4, 6, 3, -2)
  g.quadraticCurveTo(9, -8, 8 + nod, -18 + nod)
  g.quadraticCurveTo(8 + nod, -25 + nod, 1 + nod, -25 + nod)
  g.quadraticCurveTo(-6, -23, -5, -7)
  g.fill()
  g.beginPath()
  g.moveTo(7 + nod, -21 + nod)
  g.lineTo(13 + nod, -18.6 + nod)
  g.lineTo(7 + nod, -17 + nod)
  g.fill()
  g.fillStyle = '#fbf4e4'
  g.beginPath()
  g.ellipse(4.4, -8, 3.6, 7.4, 0.24, 0, 7)
  g.fill()
  g.fillStyle = '#c25a35'
  g.beginPath()
  g.ellipse(6 + nod * 0.7, -15.4 + nod * 0.7, 2.6, 3.2, 0.3, 0, 7)
  g.fill()
  g.restore()
}
const swallows = ({ g, time }: Live): void => {
  g.strokeStyle = '#3f4448'
  g.lineWidth = 2
  g.beginPath()
  for (const w of WIRES) for (let i = 0; i <= 30; i++) { const x = -1500 + i * 100; i ? g.lineTo(x, wire(w, x)) : g.moveTo(x, wire(w, x)) }
  g.stroke()
  for (const [i, [x, row, way]] of ([[-486, 0, 1], [-448, 0, 1], [-404, 0, -1], [-336, 1, 1], [-300, 1, 1], [-206, 0, 1]] as const).entries())
    swallow(g, x, wire(WIRES[row]!, x), way, Math.max(0, Math.sin(time * 1.3 + i * 2.1) - 0.55) * 5)
  // The seventh cannot keep still: out over the yard, round, and back again, always under the feet of the others.
  const t = time * 0.62
  const at = (u: number): Pt => [-250 + Math.sin(u) * 430, -508 - Math.sin(u * 2) * 50 - Math.cos(u * 3) * 16]
  const [[x, y], [nx, ny]] = [at(t), at(t + 0.04)]
  const beat = Math.sin(time * 15) * Math.max(0, Math.sin(time * 1.9)) * 9
  g.save()
  g.translate(x, y)
  g.scale(nx < x ? -1 : 1, 1)
  g.rotate(Math.max(-0.6, Math.min(0.6, Math.atan2(ny - y, Math.abs(nx - x)))))
  g.fillStyle = '#26313f'
  g.beginPath()
  g.moveTo(17, 0)
  g.quadraticCurveTo(9, -6, -2, -4)
  g.lineTo(-24, -8)
  g.lineTo(-14, 0)
  g.lineTo(-25, 6)
  g.quadraticCurveTo(6, 7, 17, 0)
  for (const s of [-1, 1]) {
    g.moveTo(9, 0)
    g.quadraticCurveTo(4, s * 16 + beat, -16, s * 27 + beat)
    g.quadraticCurveTo(-7, s * 12 + beat * 0.5, -4, 0)
  }
  g.fill()
  g.restore()
}

// The pond --------------------------------------------------------------------------------------------

/** What stands at the edge, upside down and a little shorter, as the water has it. */
const reflection = (w: number, h: number, draw: (p: Print) => void, strength = 0.62): Cut => ({
  w, h: 2, under: h * 0.62 + 6, sharp: 0.42,
  draw(p) {
    p.faint(strength, () => p.at(0, 0, () => { draw(p) }, 0, 1, -0.62))
  },
})

/** A small print of its own, for what has to swim by itself: a land only knows how to stand still. */
const stamp = (w: number, h: number, under: number, draw: (p: Print) => void): ((g: CanvasRenderingContext2D, x: number, y: number, flip: boolean, size: number) => void) => {
  let image: HTMLCanvasElement | undefined
  const fine = 3
  return (g, x, y, flip, size) => {
    if (!image) {
      image = document.createElement('canvas')
      image.width = w * fine
      image.height = (h + under) * fine
      const own = image.getContext('2d')
      if (!own) return
      own.scale(fine, fine)
      own.translate(w / 2, h)
      draw(new Print(own, fine, 5))
    }
    g.save()
    g.translate(x, y)
    g.scale(flip ? -size : size, size)
    g.drawImage(image, -w / 2, -h, w, h + under)
    g.restore()
  }
}
const mother = stamp(84, 56, 14, (p) => {
  p.faint(0.42, () => p.fill('#fdf8ea', oval(-2, 5, 26, 5), 0))
  p.shape('#fffaf0', curve([[-37, -22], [-28, -16], [-16, -19], [-2, -20], [10, -17.6], [15.6, -21], [16.4, -29], [19.6, -37.6], [26.6, -39.8], [32, -34],
    [30.4, -26.4], [30, -16], [24, -4.6], [9, 4], [-13, 4], [-27, -3.6], [-34, -13]], true, 5), 2.2)
  p.fill('#e2dccb', curve([[-30, -8.4], [-12, -3], [9, -3.4], [26, -12], [21.6, -3.6], [8, 2.8], [-13, 2.8], [-25.6, -3.6]], true, 4), 0)
  p.shape('#f2ecdc', curve([[-24, -14.6], [-10, -17], [6, -13.4], [3, -5.4], [-9, -3], [-21, -7.6]], true, 4), 1.7)
    .lines([curve([[-16, -10.6], [-7, -8.2], [2, -10.6]]), curve([[-14, -6.8], [-7, -5], [0, -6.6]])], 1.2)
  p.shape('#eb9a34', curve([[30.6, -35], [40, -32.6], [39, -29.4], [30.6, -29.6]], true, 3), 1.6).dot(26, -34, 1.8)
})
const duckling = stamp(34, 26, 8, (p) => {
  p.faint(0.36, () => p.fill('#a08a3a', oval(-1, 2.4, 10, 2.6), 0))
  p.shape('#f0c84a', curve([[-13, -8], [-9, -4], [-7, 1], [4, 1.4], [9, -4], [8, -10], [11, -15], [7, -20], [1, -18], [0, -12], [-5, -10]], true, 4), 1.7)
  p.fill('#c99a34', oval(-2, -5, 4.4, 2.6), 0).shape('#e08a2c', [[10, -16], [16, -14], [10, -12.4]], 1.1).dot(6.6, -15.6, 1.2)
})
/** The way she always takes, a point for every hand's breadth: out past the steps, round, and home. Where they have been the duckweed is open. */
const STEP = 4
const TRAIL = ((): Pt[] => {
  const fine = Array.from({ length: 1601 }, (_, i): Pt => [Math.sin((i / 800) * Math.PI) * 230, 74 + Math.sin((i / 400) * Math.PI) * 17])
  const out: Pt[] = []
  let gone = STEP
  for (const [i, q] of fine.entries()) {
    if (i) gone += Math.hypot(q[0] - fine[i - 1]![0], q[1] - fine[i - 1]![1])
    if (gone >= STEP) { out.push(q); gone -= STEP }
  }
  return out
})()
const trail = (way: number): Pt => {
  const n = TRAIL.length
  const at = (((way / STEP) % n) + n) % n
  const [p, q, k] = [TRAIL[Math.floor(at)]!, TRAIL[(Math.floor(at) + 1) % n]!, at % 1]
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
}
const ducks = ({ g, time }: Live): void => {
  const swim = (behind: number): [Pt, boolean] => {
    const way = time * 25 - behind
    const [a, b] = [trail(way), trail(way + 3)]
    return [a, b[0] < a[0]]
  }
  g.strokeStyle = '#f4f6ea'
  g.lineWidth = 1.4
  // Whoever is nearer to us is in front: when she turns, she passes behind them all and counts.
  const family = Array.from({ length: 7 }, (_, i) => [i, ...swim(i ? 46 + i * 31 : 0)] as const).sort((a, b) => a[1][1] - b[1][1])
  for (const [i, [x, y], left] of family) {
    const bob = Math.sin(time * 3 + i) * 0.6
    const way = left ? 1 : -1
    g.globalAlpha = 0.7
    g.beginPath()
    const [n, m] = i ? [12, 4] : [28, 9]
    g.moveTo(x - way * n * 0.4, y + 1)
    g.quadraticCurveTo(x + way * n * 0.6, y - m * 0.4, x + way * n * 1.7, y - m * 0.7)
    g.moveTo(x - way * n * 0.4, y + 2)
    g.quadraticCurveTo(x + way * n * 0.6, y + m * 0.6, x + way * n * 1.7, y + m)
    g.stroke()
    g.globalAlpha = 1
    ;(i ? duckling : mother)(g, x, y + bob, left, 1)
  }
}

/** Duckweed: the smallest flower there is, by the million. The wind has pushed it together in the night, and the ducks have been through it already. */
const weed = (w: number, h: number, seed: number, thick: number): Cut => ({
  w, h: 6, under: h, sharp: 0.75,
  draw(p) {
    const r = rng(seed)
    // Five tongues that the wind has pushed together, long and level, some alongside each other and some gone off on their own.
    const tongues = ([[-0.2, 0.42, 0.52, 0.34], [0.17, 0.6, 0.6, 0.3], [0.02, 0.24, 0.3, 0.2], [-0.32, 0.72, 0.28, 0.18], [0.38, 0.36, 0.2, 0.16]] as const)
      .map(([x, y, a, b]) => ({ x: x * w + (r() - 0.5) * w * 0.06, y: h * (y + (r() - 0.5) * 0.08), w: w * a, h: h * b }))
    const rim = (t: typeof tongues[number], k: number, dy: number): Pt[] => curve(Array.from({ length: 22 }, (_, i): Pt => {
      const a = (i / 22) * Math.PI * 2
      const q = k * (0.84 + speck(i * 3.1 + seed + t.x) * 0.26)
      return [t.x + Math.cos(a) * (t.w / 2) * q, t.y + dy + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.4 * (t.h / 2) * q]
    }), true, 2)
    p.fill('#6f8f62', many(tongues.map((t) => rim(t, 1, 1.8))), 0).fill('#93b070', many(tongues.map((t) => rim(t, 1, 0))), 0)
    const leaves = (n: number, spread: number): Pt[][] => Array.from({ length: n }, () => {
      const t = tongues[Math.floor(r() ** 1.3 * 5)]!
      const [a, q] = [r() * 6.28, Math.sqrt(r()) * spread]
      return oval(t.x + (Math.cos(a) * q * t.w) / 2, t.y + (Math.sin(a) * q * t.h) / 2, 2.2 + r() * 3.4, 1.1 + r() * 1.2)
    })
    p.fill('#93b070', many(leaves(thick, 1.32)), 0).fill('#b7c988', many(leaves(Math.round(thick * 0.8), 0.9)), 0).fill('#7fa062', many(leaves(Math.round(thick * 0.6), 0.96)), 0)
  },
})

/** Rings where something still drips, and the light that is never quite still. */
const surface = (f: Field): void => {
  const { g, w, top, foot, time } = f
  const k = f.m(1) / 100
  g.fillStyle = '#fbe9c8'
  g.globalAlpha = 0.5
  g.beginPath()
  for (let i = 0; i < 26; i++) {
    const t = speck(i * 1.9)
    const y = top + (4 + t * t * 260) * k
    if (y > foot) continue
    const long = (50 + speck(i + 7) * 170) * k * (0.6 + t)
    const x = speck(i * 3.7) * (w + 200) - 100 + Math.sin(time * 0.5 + i) * 7 * k
    const h = (1.2 + t * 2) * k
    g.moveTo(x - long / 2, y)
    g.quadraticCurveTo(x, y - h, x + long / 2, y)
    g.quadraticCurveTo(x, y + h, x - long / 2, y)
  }
  g.fill()
  g.globalAlpha = 1
}
const ripples = ({ g, time }: Live): void => {
  g.strokeStyle = '#f7f6ea'
  g.lineWidth = 1.5
  for (let i = 0; i < 7; i++) {
    const beat = 2.6 + speck(i) * 2
    const t = ((time + speck(i + 4) * beat) % beat) / beat
    const [x, y, r] = [(speck(i * 3 + 1) - 0.5) * 1300, 14 + speck(i * 7) * 130, 3 + t * 30]
    g.globalAlpha = (1 - t) * 0.8
    g.beginPath()
    g.ellipse(x, y, r, r * 0.24, 0, 0, 7)
    if (t > 0.3) g.ellipse(x, y, r * 0.55, r * 0.13, 0, 0, 7)
    g.stroke()
  }
  g.globalAlpha = 1
}

// -----------------------------------------------------------------------------------------------------

/** Which metre of the road is in the middle of the page, pixels in a metre there, and pixels in a picture metre: on a phone, and on a wide page. */
const [PHONE, WIDE] = [[100.3, 31, 80.4], [103.1, 70.5, 103.7]] as const
/**
 * The yard is only ever looked at from two places. What is far away can therefore be put behind a certain gap in the wall, and it is behind it on
 * both of them. Says where to put it, and how far to push it.
 */
const seenAt = (metre: number, depth: number): { at: number; dx: number } => {
  const [r1, r2] = [PHONE, WIDE].map(([eye, near]) => near * (metre - eye + eye * depth)) as [number, number]
  const det = PHONE[1] * WIDE[2] - PHONE[2] * WIDE[1]
  return { at: (WIDE[2] * r1 - PHONE[2] * r2) / det / depth, dx: (PHONE[1] * r2 - WIDE[1] * r1) / det }
}

export const land: Land = {
  light: {
    sky: [[0, '#a3bcc0'], [0.25, '#bccecb'], [0.5, '#d6ded2'], [0.7, '#e8e2cc'], [0.86, '#fadcb0'], [1, '#f8e6c8']],
    haze: HAZE,
    tint: '#fdfcf8',
    coat: '#eef2f1',
    dark: 0,
  },
  cuts: {
    horizon, villages, church, pagoda, grove0: grove(0), grove1: grove(1),
    mist1: mist([[-40, -8, 520, 10], [60, -17, 400, 10], [-70, -26, 300, 9], [40, -34, 170, 7]]),
    mist2: mist([[-50, -4, 500, 9], [70, -12, 380, 9], [-20, -20, 190, 7]]),
    dyke, herd, graze0: grazing(true), graze1: grazing(false), plant0: planters(0), plant1: planters(1), egret,
    gate: { w: 690, h: 524, sharp: 0.92, draw(p) { lane(p); gate(p) } },
    alley: { ...alley(true), sharp: 0.84 }, chalk, washing, crate, bowls,
    tube: { w: 216, h: 318, under: 16, sharp: 0.85, draw(p) { tube(p, true) } }, chairs,
    areca, banana, wall: { ...wall, sharp: 0.9 }, pole: pole(true), jar,
    house: { w: 824, h: 424, under: 12, sharp: 0.92, draw(p) { house(p, true) } },
    cat: cat(false), kumquat: eaten, slippers, coldPot, frog: frog(false),
    houseWater: reflection(824, 424, (p) => house(p, true)),
    gateWater: reflection(690, 524, (p) => gate(p)),
    palmWater: reflection(330, 676, (p) => areca.draw(p), 0.5),
    poleWater: reflection(210, 604, (p) => pole(true).draw(p), 0.5),
    wallWater: reflection(560, 128, (p) => wall.draw(p), 0.6),
    alleyWater: reflection(400, 160, (p) => alley(true).draw(p), 0.6),
    weed1: weed(420, 52, 4, 260), weed2: weed(260, 34, 9, 150), weed3: weed(560, 80, 14, 420),
  },
  plain: { wash: [[0, '#fbe6c4'], [0.3, '#e8e4cc'], [1, '#c6cfae']], marks: 'none', ink: '#93ad73', paint: country },
  bank: {
    deep: 34, wash: [[0, '#a3b174'], [1, '#6f8a58']], marks: 'none', ink: '#5d7d50',
    paint: shoreline(['#6c8c4e', '#c0cf86'], ['#a8604a', '#d8a888', '#6f3a2c', '#7f9150', '#c08a70', '#a87058']), line: '#4a4438',
  },
  near: { wash: [[0, '#f3e4c4'], [0.12, '#d9dfc8'], [0.4, '#a9c4b4'], [1, '#6f9a92']], marks: 'none', ink: '#8fb0a4', paint: surface, mirror: 0.42, level: true },
  road: { tar: '#bdb5a3', edge: '#857868', line: '#bdb5a3' },
  lay({ put, live }) {
    const far = (cut: string, metre: number, depth: number, look: Look = {}): void => {
      const { at, dx } = seenAt(metre, depth)
      put(cut, at, depth, { ...look, dx: dx + (look.dx ?? 0) })
    }
    live(50, 0.0001, sky, { rides: 1 })
    for (const i of [-1, 0, 1]) far('horizon', 101 + i * 0.001, 0.012, { dx: i * 17, flip: i !== 0 })
    far('church', 102.75, 0.02)
    for (const i of [-1, 0, 1]) far('villages', 100 + i * 0.001, 0.03, { dx: i * 17, flip: i !== 0 })
    far('pagoda', 98.9, 0.0301, { up: 0.02 })
    far('mist1', 97, 0.031, { up: 0.1, alpha: 0.72, moves: 'drift', pace: 0.8 })
    far('mist1', 108, 0.0311, { up: 0.16, alpha: 0.68, flip: true, moves: 'drift', pace: 0.7 })
    for (const i of [-1, 0, 1]) far('dyke', 101 + i * 0.001, 0.045, { dx: i * 12.9 })
    { const { at, dx } = seenAt(101, 0.0451); live(at, 0.0451, south, { dx }) }
    far('herd', 101.95, 0.046, { up: 0.14 })
    live(100, 0.05, egrets, { up: 2.2, moves: 'fly', pace: 0.5 })
    far('mist2', 103.4, 0.06, { up: -0.02, alpha: 0.6, moves: 'drift', pace: 0.8 })
    far('graze0', 104.2, 0.1, { turns: ['graze1'], every: 3.1 })
    far('grove0', 96.6, 0.1)
    far('grove1', 107.4, 0.13)
    { const { at, dx } = seenAt(96.1, 0.101); live(at, 0.101, smoke(150, 70, 1), { dx, up: 0.5 }) }
    { const { at, dx } = seenAt(108.2, 0.131); live(at, 0.131, smoke(120, 90, 4), { dx, up: 0.4 }) }
    far('mist2', 97.6, 0.14, { up: 0.02, alpha: 0.7, moves: 'drift', pace: 0.6 })
    far('egret', 100, 0.24)
    far('egret', 103.9, 0.2, { size: 0.8, flip: true })
    far('plant0', 103.25, 0.2, { turns: ['plant1'], every: 1.3, size: 1.16 })
    live(50, 0.63, yard, { rides: 1 })

    live(103, 0.8605, swallows)

    // Everything stands where it stood on the last night.
    put('gate', 92.4, 1, { size: 0.97 })
    put('alley', 97.3, 0.88)
    put('chalk', 97.32, 0.8801)
    put('washing', 98.3, 0.8802, { up: 1.92, moves: 'sway' })
    put('crate', 98.6, 0.93)
    put('alley', 117.4, 0.88, { flip: true })
    put('tube', 112.9, 0.6, { flip: true, up: 0.95, alpha: 0.86 })
    put('chairs', 112.9, 0.6, { flip: true, up: 3.41, dx: -0.2 })
    put('areca', 104.3, 0.861)
    put('areca', 113.9, 0.861, { flip: true })
    put('banana', 113.7, 0.88)
    put('banana', 100, 0.862, { flip: true, size: 0.9 })
    put('wall', 102.1, 0.875)
    put('bowls', 100.15, 0.93)
    put('pole', 101, 0.96)
    put('jar', 103.75, 0.97)
    put('house', 108.85, 1)
    put('cat', 106.5, 1, { up: 4.02 })
    put('kumquat', 109.72, 1)
    put('slippers', 107.2, 1, { up: 0.05 })
    put('coldPot', 111.6, 1)
    live(108.85, 1, drips(Array.from({ length: 17 }, (_, i) => [-399 + i * 49, EAVES + 4, i % 2 ? -21 : -6] as const)))
    live(98.3, 0.881, drips([[-122, -84, -2], [-60, -108, 0], [2, -112, 0], [52, -118, 0], [110, -122, 0]]))

    // The pond.
    const still = { rides: 0.1376 } as const
    put('alleyWater', 97.3, 1.29, still)
    put('wallWater', 102.1, 1.29, still)
    put('palmWater', 104.3, 1.29, still)
    put('poleWater', 101, 1.29, still)
    put('gateWater', 92.4, 1.2901, still)
    put('houseWater', 108.85, 1.2901, still)
    for (const [cut, at, depth, flip] of [['weed3', 95.4, 1.36, false], ['weed1', 107.4, 1.4, true], ['weed2', 100.6, 1.33, false], ['weed2', 103.4, 2.3, true],
      ['weed3', 98.4, 2.7, true], ['weed1', 110, 2.1, false]] as const)
      put(cut, at, depth, { flip, moves: 'float', pace: 0.3 })
    live(101.6, 1.291, ripples, still)
    live(102, 1.2911, ducks, still)
    put('frog', 96.8, 1.34)
  },
}
