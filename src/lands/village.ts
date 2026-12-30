import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { rng } from '../sim/rng.ts'
import { HOME } from '../sim/route.ts'
import type { Cut, Field, Lamp, Land, Live, Look } from './land.ts'

/** Home, on the last night of the year: a flat black country in rain too fine to fall, and one window after another lighting up in it. */

const TINT = '#7a88b4'
/** A colour as it should look once the night has been printed over it. What a lamp shines on keeps the colour it has by day. */
const seen = (c: string): string => unmix(c, TINT)

const DEEP = seen('#0f1a28')
const HOR = seen('#36495c')
const WARM = '#ffcf70'

/** What blooms at Tết where you are from: peach, or from Huế on down the yellow mai. Two shades of it, its heart, its wood, and petals on the floor. */
export const [BLOOM, BLOOM2, HEART, BRANCH, FALLEN] = HOME.bloom === 'mai' ? ['#f4c22e', '#ffdc5c', '#b8542a', '#6a4a34', '#ffe08a'] : ['#f07a92', '#ffb4c0', '#ffe08a', '#5c3a2a', '#f6b3bd']

/** Many small shapes from one block: the knife goes from each to the next and back along the same hair. */
export const many = (shapes: readonly Path[]): Pt[] => [...shapes.flatMap((s) => [...s, s[0]!]), ...shapes.map((s) => s[0]!).reverse()]
/** A straight rod. */
export const rod = ([x0, y0]: Pt, [x1, y1]: Pt, w: number): Pt[] => {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1
  const [nx, ny] = [((y1 - y0) / long) * (w / 2), (-(x1 - x0) / long) * (w / 2)]
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
}
/** The same number between 0 and 1 for the same n, whenever you ask. */
export const speck = (n: number): number => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453
  return s - Math.floor(s)
}
/** The edge of a hedge along these points: leaves, each as long as `size`, no two at the same angle. */
export const leafage = (line: Path, size: number, seed: number): Pt[] => {
  const r = rng(seed * 7 + 3)
  const out: Pt[] = []
  const way = curve(line, false, 8)
  let last = way[0]!
  for (const q of way) {
    const d = Math.hypot(q[0] - last[0], q[1] - last[1])
    if (d < size * 1.5) continue
    const [nx, ny] = [(q[1] - last[1]) / d, -(q[0] - last[0]) / d]
    const [tall, lean] = [size * (0.7 + r() * 0.9), (r() - 0.5) * size * 1.5]
    const mid: Pt = [(last[0] + q[0]) / 2, (last[1] + q[1]) / 2]
    out.push(last, [mid[0] + nx * tall * 0.62 - ny * size * 0.36 + lean * 0.3, mid[1] + ny * tall * 0.62 + nx * size * 0.36], [mid[0] + nx * tall + lean, mid[1] + ny * tall],
      [mid[0] + nx * tall * 0.5 + ny * size * 0.34 + lean * 0.4, mid[1] + ny * tall * 0.5 - nx * size * 0.34])
    last = q
  }
  return [...out, way.at(-1)!]
}
/** A limb with its black edge. */
const limb = (p: Print, line: Path, w: number, colour: string): void => { p.line(line, w + 3.6, C.black).line(line, w, colour) }

// The sky and the flat country ----------------------------------------------------------------------

/** No moon tonight, and no stars: low wet cloud, and ahead of you, on its belly, the lights of Hà Nội. */
const sky = ({ g, past }: Live): void => {
  const brush = g.createLinearGradient(0, -440, 0, 0)
  for (const [at, c] of [[0, '#0a101f'], [0.4, '#132138'], [0.74, '#22344f'], [1, '#41566a']] as const) brush.addColorStop(at, seen(c))
  g.fillStyle = brush
  g.fillRect(-1000, -640, 2000, 642)
  const town = g.createRadialGradient(330 - past * 0.7, 40, 10, 330 - past * 0.7, 40, 430)
  town.addColorStop(0, seen('#8a6a5a') + 'cc')
  town.addColorStop(0.4, seen('#5a5058') + '77')
  town.addColorStop(1, seen('#3a4d5f') + '00')
  g.fillStyle = town
  g.fillRect(-1000, -420, 2000, 422)
  // Long rows of the brush.
  for (const [colour, from, a, thick] of [[seen('#0c1424'), 0, 0.16, 9], [seen('#46566a'), 50, 0.1, 6]] as const) {
    g.fillStyle = colour
    g.globalAlpha = a
    g.beginPath()
    for (let i = from; i < from + 40; i++) {
      const [x, y, w, h] = [(speck(i) - 0.5) * 1900 - past * 0.4, -36 - speck(i + 7) * 580, 220 + speck(i + 3) * 560, 2 + speck(i + 5) * thick]
      g.moveTo(x - w / 2, y)
      g.quadraticCurveTo(x, y - h, x + w / 2, y)
      g.quadraticCurveTo(x, y + h, x - w / 2, y)
    }
    g.fill()
  }
  g.globalAlpha = 1
}

/** The breath of a village on a cold wet night: kitchens, incense, wood fires, and the lamps that shine into it. It hangs just over the roofs. */
const breath = ({ g }: Live): void => {
  g.scale(1, 0.34)
  const air = g.createRadialGradient(0, -60, 0, 0, -60, 440)
  for (const [at, a] of [[0, '8c'], [0.35, '5e'], [0.7, '1e'], [1, '00']] as const) air.addColorStop(at, seen('#76584a') + a)
  g.fillStyle = air
  g.fillRect(-440, -500, 880, 490)
}

/**
 * Tre làng. Every cane comes out of the same foot and goes up close to its neighbours; then it bends over like a rod with something small on the hook.
 * The leaves are narrow, three to five in a fan at the end of a thin twig, and there are none on the lowest third.
 * `ribs` are the canes themselves, from the foot to the tip, and `inner` those fans that have others behind them, not the sky.
 */
function stand(x: number, h: number, seed: number, canes: number, thick: number): { stems: Pt[][]; fans: Pt[][]; inner: Pt[][]; ribs: Pt[][] } {
  const r = rng(seed)
  // The further away, the fewer and the larger: nobody can count leaves over there.
  const [fine, close] = [h > 110, h > 180]
  const [least, more, size, notch] = close ? [3, 2.99, 0.046, 0.26] : fine ? [3, 1.99, 0.056, 0.33] : [4, 0, 0.08, 0.42]
  const [stems, fans, inner, ribs]: [Pt[][], Pt[][], Pt[][], Pt[][]] = [[], [], [], []]
  for (let c = 0; c < canes; c++) {
    // From the left edge of the clump to the right one. The canes in the middle are the tallest and only nod, the outer ones give in early and hang low.
    const u = canes > 1 ? (c / (canes - 1)) * 2 - 1 : 0
    const s = Math.abs(u) < 0.6 && r() < 0.4 ? -Math.sign(u) || 1 : Math.sign(u) || -1
    // One of them came up last summer. It is taller than its parents already, and has hardly a leaf.
    const young = fine && c === Math.round(canes * 0.62)
    const tall = h * (young ? 1.03 : 1 - 0.34 * Math.abs(u) ** 1.5 - (c % 2) * 0.1 - r() * 0.08)
    const [lean, bend, late] = [u * 0.1 - s * 0.05 * (1 - Math.abs(u)) + (r() - 0.5) * 0.05,
      (young ? 2.3 : 2) + Math.abs(u) * 0.55 + r() * 0.35, 4.3 - Math.abs(u) * 1.05]
    const way: [number, number][] = [[0, 0]]
    for (let i = 1; i <= 24; i++) {
      const [q, [px, py]] = [lean + s * bend * ((i - 0.5) / 24) ** late, way[i - 1]!]
      way.push([px + Math.sin(q), py - Math.cos(q)])
    }
    const [k, foot] = [tall / -Math.min(...way.map((q) => q[1])), x + u * thick * canes * 0.52]
    const rib = way.map(([px, py]): Pt => [foot + px * k, 2 + py * k])
    ribs.push(rib)
    const dir = (i: number): Pt => {
      const [[x0, y0], [x1, y1]] = [rib[Math.max(0, i - 1)]!, rib[Math.min(24, i + 1)]!]
      const d = Math.hypot(x1 - x0, y1 - y0)
      return [(x1 - x0) / d, (y1 - y0) / d]
    }
    const steps = fine ? [0, 7, 11, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24] : [0, 9, 14, 18, 21, 24]
    const side = (z: number): Pt[] => steps.map((i): Pt => {
      const [[px, py], [dx, dy], w] = [rib[i]!, dir(i), (thick / 2) * (1 - 0.8 * (i / 24) ** 1.3) * z]
      return [px + dy * w, py - dx * w]
    })
    stems.push([...side(1), ...side(-1).reverse()])
    for (let i = 8; i < 24; i += fine ? 1 : 2) for (const z of [-1, 1]) {
      // Where the crown is thickest a node has two twigs, elsewhere one.
      if (fine && (i < 12 || i > (close ? 20 : 18) || young) && (i + c) % 2 === (z + 1) / 2) continue
      if (young && i % 3 && i < 23) continue
      const [[px, py], [dx, dy]] = [rib[i]!, dir(i)]
      const big = Math.sin((0.2 + 0.66 * ((i - 8) / 16)) * Math.PI) * (young ? 0.6 : 1)
      const [a, twig, leaf] = [Math.atan2(dy, dx) + z * (0.45 + r() * 0.5), h * (0.015 + r() * 0.055) * big, h * size * (1 + r() * 0.6) * (0.6 + 0.4 * big)]
      const [ex, ey] = [px + Math.cos(a) * twig, py + Math.sin(a) * twig]
      // The leaves follow the twig, but they are heavy with rain.
      const [b, many] = [Math.atan2(Math.sin(a) * 0.7 + 0.6, Math.cos(a) * 0.7), least + Math.floor(r() * more)]
      const fan: Pt[] = [[px, py]]
      const at = (q: number, d: number): number => fan.push([ex + Math.cos(q) * d, ey + Math.sin(q) * d])
      for (let m = 0; m <= many; m++) {
        const q = b + (m - many / 2) * 0.38
        at(q, leaf * notch)
        if (m < many) at(q + 0.19 + (r() - 0.5) * 0.18, leaf * (0.75 + r() * 0.45))
      }
      fan.push([px - Math.sin(a) * thick * 0.2, py + Math.cos(a) * thick * 0.2])
      fans.push(fan)
      if (i < 19 && Math.abs(u) < 0.85 && !young) inner.push(fan)
    }
  }
  return { stems, fans, inner, ribs }
}
export function bamboo(x: number, h: number, seed: number, canes = 8, thick = 2.4): Pt[][] {
  const { stems, fans } = stand(x, h, seed, canes, thick)
  return [...stems, ...fans]
}

/** A round tree, a long roof: what the villages on the horizon are made of. */
const crownOf = (x: number, w: number, h: number, seed: number): Pt[] => Array.from({ length: 15 }, (_, i): Pt => {
  const a = Math.PI + (i / 14) * Math.PI
  const k = 0.88 + speck(seed + i) * 0.24
  return [x + (Math.cos(a) * w * k) / 2, Math.sin(a) * h * k]
})
const roofOf = (x: number, w: number, h: number): Pt[] => [[x - w / 2, 0], [x - w / 2, -h * 0.45], [x - w * 0.56, -h * 0.45], [x - w * 0.36, -h], [x + w * 0.36, -h],
  [x + w * 0.56, -h * 0.45], [x + w / 2, -h * 0.45], [x + w / 2, 0]]

const KEY = seen('#070b12')
/** Lime, bare cement, tiles: their colours by day, for there is a lamp in every one of these houses. */
const [WALL, WALLDARK, TRIM, HOLE, ROOF] = ['#93866f', '#625747', '#b8ab92', '#24222a', '#5a3d32']
const PANE = '#ffe3a2'
const SHADOW = '#5a3320'

/** The villages along the horizon: trees, long roofs, a church, the chimney of a brick kiln. */
const horizon = (w: number, h: number, seed: number, colour: string, big: number, sharp: number): Cut => {
  const r = rng(seed)
  const shapes: Pt[][] = [[[-w / 2, 4], [-w / 2, -h * 0.1], ...Array.from({ length: 60 }, (_, i): Pt => [-w / 2 + (i * w) / 59, -h * (0.1 + 0.09 * speck(i + seed))]), [w / 2, 4]]]
  for (let x = -w / 2 + 20; x < w / 2 - 20; x += 46 * big * (0.6 + r() * 0.9)) {
    const kind = r()
    if (kind < 0.42) shapes.push(...bamboo(x, h * (0.62 + r() * 0.36), Math.floor(r() * 999), 7, 1.8 * big))
    else if (kind < 0.7) shapes.push(leafage(crownOf(x, (40 + r() * 34) * big, h * (0.3 + r() * 0.26), r() * 99), 5 * big, Math.floor(r() * 99)))
    else shapes.push(roofOf(x, (52 + r() * 26) * big, h * (0.2 + r() * 0.1)))
  }
  return {
    w, h, under: h * 0.5, sharp,
    draw(p) {
      p.wash([[0, colour + 'bb'], [0.5, colour + '55'], [1, colour + '00']], many(shapes.map((s) => s.map(([x, y]): Pt => [x, -y * 0.42]))), [0, 0], [0, h * 0.42], 0)
      p.fill(colour, many(shapes), 0)
      // Two towers and a cross: every third village here has a church. And a chimney for the brick kiln.
      if (big < 1) p.fill(colour, many([rect(352, -50, 9, 50, 0), rect(372, -50, 9, 50, 0), [[350, -49], [356.5, -62], [363, -49]], [[370, -49], [376.5, -62], [383, -49]],
        rect(355, -34, 24, 34, 0), rod([356.5, -60], [356.5, -68], 1.2), rod([376.5, -60], [376.5, -68], 1.2), [[-398, 0], [-395, -58], [-389, -58], [-386, 0]]]), 0)
    },
  }
}

/** Three kitchens, so far away that they are one light. */
const lights: Cut = {
  w: 34, h: 16, under: 4, sharp: 0.8,
  lamps: [{ x: 0, y: -4, r: 21, strength: 0.95, colour: '#ffa24e' }],
  draw(p) { p.fill('#ffe9b4', many([rect(-11, -4, 3.4, 3.4, 0), rect(-1, -7, 3.4, 3.4, 0), rect(8, -3.4, 3.4, 3.4, 0)]), 0) },
}

/** The road along the dyke, and one of its lamps with a ring of rain round it. */
const dyke: Cut = {
  w: 1240, h: 8, under: 6, sharp: 0.7,
  draw(p) { p.fill(seen('#1c2b38'), [[-620, 4], [-600, -5], [600, -6], [620, 4]], 0).fill(seen('#33495a'), [[-600, -5], [600, -6], [600, -4.6], [-600, -3.6]], 0) },
}
const post: Cut = {
  w: 18, h: 38, under: 2,
  lamps: [{ x: 1, y: -31, r: 42, strength: 0.95, colour: '#ffa850' }],
  draw(p) { p.line([[-5, -4], [-5, -34], [1, -35]], 1.3, KEY).fill('#fff0c0', oval(1.5, -33.4, 2.3, 1.6), 0) },
}

/** A clump at the edge of the water. Whoever planted it wanted wind shelter, poles, baskets, shoots, and somewhere for the ghosts. */
const clump = (h: number, seed: number, flip = 1): Cut => ({
  w: h * 1.5, h: h + 10, under: h * 0.3, sharp: 0.62,
  draw(p) {
    const back = bamboo(-h * 0.16 * flip, h * 0.8, seed + 3, 9, 3.4)
    const { stems, fans, inner, ribs } = stand(h * 0.1 * flip, h * 0.94, seed, 11, 4)
    p.wash([[0, DEEP + 'aa'], [1, DEEP + '00']], many([...stems, ...fans.filter((_, i) => i % 3 === 0)].map((s) => s.map(([x, y]): Pt => [x, -y * 0.3]))),
      [0, 0], [0, h * 0.28], 0)
    // A little at a time: it is a lot of leaves for one stroke of the brush.
    const [half, mid] = [Math.ceil(fans.length / 2), Math.ceil(back.length / 2)]
    p.fill(seen('#17263a'), many(back.slice(0, mid)), 0).fill(seen('#17263a'), many(back.slice(mid)), 0)
    p.fill(seen('#0b1420'), many([...stems, ...fans.slice(0, half)]), 0).fill(seen('#0b1420'), many(fans.slice(half)), 0)
    // What little light there is lies on the leaves of one side, and on the rings of the canes.
    p.fill(seen('#1b323e'), many(inner.filter((_, i) => i % 5 < 2)), 0)
    p.fill(seen('#26404e'), many(ribs.flatMap((rib, c) => [1.4, 2.8, 4.3, 5.9, 7.6].map((i) => {
      const [[x, y], w] = [rib[Math.round(i + (c % 3) * 0.5)]!, 2.1 - i * 0.06]
      return rod([x - w, y + (c % 2) * 4], [x + w, y + (c % 2) * 4], 1.2)
    }))), 0)
    p.fill(seen('#0b1420'), curve([[-h * 0.42, 4], [-h * 0.3, -h * 0.07], [0, -h * 0.1], [h * 0.3, -h * 0.06], [h * 0.42, 4]], false, 4), 0)
  },
})

/** A net as big as a room, lifted out of the water by four poles once every quarter of an hour. The man in the hut has a lamp and a radio. */
const net: Cut = {
  w: 330, h: 190, under: 60, sharp: 0.8,
  lamps: [{ x: -100, y: -49, r: 78, strength: 0.95, colour: '#ffb84a' }],
  draw(p) {
    const pole = seen('#0c1622')
    gleam(p, -100, 34, 54)
    p.lines([[[-66, 0], [40, -176]], [[-78, -2], [-66, -92], [40, -176]]], 2.4, pole)
    p.lines([curve([[40, -176], [96, -166], [150, -60]]), curve([[40, -176], [16, -160], [-30, -62]]), curve([[40, -176], [74, -150], [104, -74]]),
      curve([[40, -176], [38, -140], [16, -80]])], 1.8, pole)
    p.fill(seen('#5f7a8a') + '66', curve([[-30, -62], [16, -80], [104, -74], [150, -60], [96, -22], [58, -14], [18, -24]], true, 4), 0)
    p.faint(0.7, () => p.lines([0, 1, 2, 3, 4, 5, 6].flatMap((i): Path[] => [curve([[-30 + i * 26, -62 - Math.sin(i / 2) * 6], [30 + i * 10, -22]]),
      curve([[-24 + i * 6, -58 + i * 6], [60, -32 + i * 3], [146 - i * 8, -58 + i * 6]])]), 0.8, seen('#8fa8b4')))
    // The hut on stilts.
    p.lines([[[-128, 2], [-124, -30]], [[-74, 2], [-78, -30]], [[-100, 2], [-100, -30]]], 2.2, pole)
    p.fill('#7a5a3a', rect(-130, -66, 58, 36, 0), 0).fill('#ffdf9a', rect(-116, -62, 30, 28, 0), 0)
    p.fill(pole, [[-144, -62], [-124, -88], [-80, -88], [-60, -62]], 0)
    // Him, his radio.
    p.fill(SHADOW, curve([[-112, -34], [-113, -48], [-106, -53], [-99, -48], [-98, -34]], true, 3), 0).fill(SHADOW, oval(-106, -56, 4.4), 0)
      .fill(SHADOW, rect(-93, -40, 6, 5, 0), 0).line([[-88, -40], [-84, -52]], 0.8, SHADOW)
  },
}

/**
 * He has been out once more to see to the water in his field: rice that has just been planted does not know that it is a holiday. Now he goes home along the
 * dyke with his hoe and a torch, and the dog, who has supervised everything, goes behind.
 */
const farmer = (step: boolean): Cut => ({
  w: 124, h: 34, under: 6,
  lamps: [{ x: 11, y: -13, r: 33, strength: 0.92, colour: '#fff0c8' }],
  draw(p) {
    const k = step ? 1 : 0
    for (const [up, down, a] of [[-10.6, 5.4, '3c'], [-8.4, 4, '3c'], [-6, 2.4, '46']] as const)
      p.wash([[0, '#fff2c8' + a], [1, '#fff2c800']], [[13, -13.2], [50, up], [50, down], [13 + 90 / (down + 1.6), down], [13, -12]], [13, 0], [48, 0], 0)
    // The yellow dog.
    p.fill(seen('#51442f'), many([curve([[-35, -5.6], [-34.6, -9.6], [-27, -10], [-22.6, -10.8], [-22, -7], [-26, -5.4]], true, 3),
      curve([[-24.4, -10], [-24, -14], [-20.6, -14.4], [-16.4, -12], [-17, -10.6], [-21, -9.6]], true, 3), [[-23.6, -13.4], [-23.4, -16.6], [-21, -14]],
      ...[[-34, -36 + k * 3], [-31.6, -30 - k * 2], [-25.6, -27 + k * 3], [-23.6, -21.4 - k * 2]].map(([u, v]) => rod([u!, -6.4], [v!, 0.4], 1.5))]), 0)
      .line(curve([[-34.4, -8.6], [-38, -11], [-37.4, -15], [-34.6, -14.6]]), 1.7, seen('#51442f'))
    // Barefoot, trousers rolled up. The hoe hangs over his shoulder, blade behind.
    const [u, v] = step ? [-1.6, 2.4] : [-6.4, 5.8]
    p.lines([[[-1, -7.4], [u, -0.4]], [[1.6, -7.4], [v, -0.4]]], 2, '#c08a60')
      .lines([[[-0.6, -13], [(u - 1) / 2, -6.2]], [[0.8, -13], [(v + 1.6) / 2, -6.2]]], 3.4, '#3f4456')
    p.line([[5.6, -16.4], [-1, -20.4], [-17.4, -28.6]], 1.4, '#9a7448').fill('#a4adb8', [[-18.6, -29.8], [-22.6, -23], [-19, -21.2], [-15.8, -27.6]], 0)
    p.fill('#5f7050', curve([[-4.4, -11.4], [-4.6, -17], [-2.8, -21], [2.6, -21], [4.2, -17], [4, -11.4]], true, 3), 0)
    p.line([[-1.8, -18.6], [1.6, -15.2], [5.4, -16.2]], 2.1, '#4c5c40').line([[2, -18.8], [5.8, -14.4], [9.4, -13.4]], 2.1, '#6d7f5c')
      .line([[9, -13.6], [13, -12.8]], 2, '#2a2c34').dot(13.4, -12.7, 1.5, '#fffbe4')
    p.fill('#e0a878', oval(1.2, -22.8, 2.6, 3), 0).fill('#ead298', [[-7.4, -23], [0.8, -30.6], [9, -22.6], [0.8, -21.6]], 0)
      .fill('#b99a5c', [[-7.4, -23], [0.8, -30.6], [-1.4, -21.9]], 0)
  },
})

// The first houses ----------------------------------------------------------------------------------

/** What stands round every house: a hedge, cut once a year, in summer, by whoever has lost at cards. */
const footing = (p: Print, w: number, seed: number): void => {
  const r = rng(seed)
  const tops = Array.from({ length: 13 }, (_, i): Pt => [-w / 2 + 7 + (i * (w - 14)) / 12, -8 - r() * 11 - Math.sin((i / 12) * Math.PI) * 5])
  // Below it ends in grass and earth, not in a line.
  p.lens(0, 7, w * 1.04, 7, seen('#0e1a22'), 0.5)
  p.fill(seen('#0e1a22'), [...leafage([[-w / 2, 3], ...tops, [w / 2, 3]], 3.6, seed),
    ...curve(Array.from({ length: 14 }, (_, i): Pt => [w / 2 - 3 - (i * (w - 6)) / 13, i % 13 ? 5.4 + speck(i + seed) * 3 : 4.4]), false, 3)], 0)
  // The little light there is lies on the leaves on top.
  p.fill(seen('#1c343a'), many(Array.from({ length: Math.round(w / 6) }, () => {
    const [x, a, s] = [(r() - 0.5) * (w - 10), r() * 3, 2 + r() * 2]
    const y = tops[Math.round(((x + w / 2 - 7) / (w - 14)) * 12)]![1] + 3 + r() * 9
    return [[x - Math.cos(a) * s, y - Math.sin(a) * s], [x + Math.sin(a) * s * 0.5, y - Math.cos(a) * s * 0.5], [x + Math.cos(a) * s, y + Math.sin(a) * s],
      [x - Math.sin(a) * s * 0.5, y + Math.cos(a) * s * 0.5]] as Pt[]
  })), 0)
  p.fill(seen('#17302f'), many(Array.from({ length: Math.round(w / 15) }, (_, i) => {
    const x = -w / 2 + 6 + i * 15 + speck(i * 3 + seed) * 9
    return [-0.5, 0.06, 0.56].map((a, k): Pt[] => [[x - 1, 9.4], [x + Math.sin(a) * 5 - 0.8, 4],
      [x + Math.sin(a) * (9 + speck(i + k * 5) * 3), 9 - Math.cos(a) * (9 + speck(i * 7 + k) * 4)], [x + 1.2, 9.4]])
  }).flat()), 0)
}
/** The light of a window on the ground in front of it, wider the further it gets. */
const spill = (p: Print, x: number, w: number, deep: number, colour = '#e8a850'): void => {
  p.wash([[0, colour + 'b0'], [1, colour + '00']], [[x - w / 2, 3], [x + w / 2, 3], [x + w * 0.95, deep * 0.62], [x - w * 0.95, deep * 0.62]], [0, 3], [0, deep * 0.62], 0)
}
/** The same on water: long, soft and broken. */
const gleam = (p: Print, x: number, w: number, deep: number, colour = '#e8a850'): void => {
  for (let y = 4, i = 0; y < deep; y += 3.6 + y * 0.05, i++) p.lens(x + (speck(i + x) - 0.5) * w * 0.3, y, w * (0.7 + speck(i * 3 + x) * 0.6), 1.7 + y * 0.02, colour,
    0.8 * (1 - y / deep))
}

/** The old kind: three rooms, a tiled roof, a haystack round its pole, a banana behind the kitchen. */
function oldHouse(p: Print): void {
  // Haystack and banana leaves.
  p.fill('#6d5c40', curve([[84, 2], [80, -34], [92, -72], [112, -92], [132, -72], [146, -34], [142, 2]], true, 4), 0)
    .fill('#8a7550', curve([[84, 2], [80, -34], [92, -72], [112, -92], [108, -60], [104, 2]], true, 4), 0).line([[112, -88], [112, -108]], 2, KEY)
  p.lines([curve([[88, -30], [112, -26], [138, -30]]), curve([[90, -56], [112, -52], [134, -56]])], 1.1, '#4e412c')
  p.fill('#3f5a42', many([[-128, -0.2, 78], [-128, -0.75, 66], [-128, 0.35, 70], [-120, 0.9, 54]].map(([x, a, n]): Pt[] =>
    curve([[x!, -40], [x! + Math.sin(a!) * n! * 0.5 - 7, -40 - Math.cos(a!) * n! * 0.7], [x! + Math.sin(a!) * n!, -40 - Math.cos(a!) * n! * 0.8 + 10],
    [x! + Math.sin(a!) * n! * 0.6 + 7, -40 - Math.cos(a!) * n! * 0.56]], true, 4))), 0).line([[-128, 0], [-128, -44]], 5, '#3f5a42')
  p.fill(WALL, rect(-108, -74, 184, 76, 0), 0).fill(WALLDARK, rect(20, -74, 56, 76, 0), 0)
  // Damp along the foot, the shadow of the eaves along the top.
  p.fill('#6f5f48', [[-108, 2], [-108, -10], ...Array.from({ length: 13 }, (_, i): Pt => [-108 + i * 10.7, -9 - speck(i) * 6]), [20, 2]], 0)
    .fill('#5a4c3a', rect(-108, -74, 184, 9, 0), 0)
  // Doors of planks, a window with bars.
  p.fill('#5c4430', rect(-94, -62, 44, 44, 0), 0).fill(HOLE, rect(-88, -56, 32, 32, 0), 0)
  p.fill(HOLE, rect(-32, -60, 40, 60, 0), 0).lines([[[-22, -60], [-22, 0]], [[-12, -60], [-12, 0]], [[-2, -60], [-2, 0]]], 1.2, '#5c4430')
  p.fill(HOLE, rect(30, -56, 32, 34, 0), 0)
  // Ridge and eaves as straight as string.
  p.fill(ROOF, [[-124, -70], [-104, -130], [72, -130], [92, -70]], 0).fill('#7d6a58', rect(-107, -133, 182, 5, 0), 0)
  p.faint(0.7, () => p.lines(Array.from({ length: 5 }, (_, k): Pt[] => Array.from({ length: 45 }, (_, i): Pt => [-120 + k * 3.4 + i * (4.8 - k * 0.15),
    -76 - k * 11 + (i % 2) * 3])), 1, '#8a6450'))
  p.line([[-124, -70], [92, -70]], 2, KEY)
  footing(p, 300, 5)
}
/** The same with somebody up. She has heard an engine she does not know, and has her hand over her eyes. */
function oldHouseLit(p: Print): void {
  spill(p, -72, 40, 44)
  spill(p, -12, 16, 30)
  p.fill('#d8a860', rect(-100, -68, 56, 56, 0), 0).fill(PANE, rect(-88, -56, 32, 32, 0), 0)
  p.fill('#a8703a', many([rod([-88, -40], [-56, -40], 1.6), rod([-72, -56], [-72, -24], 1.6), [[-88, -56], [-97, -60], [-97, -20], [-88, -24]],
    [[-56, -56], [-47, -60], [-47, -20], [-56, -24]]]), 0)
  p.fill(SHADOW, many([curve([[-80, -24], [-81, -35], [-74, -41], [-66, -37], [-64, -24]], true, 3), oval(-73, -46, 5.6, 6), oval(-77.6, -50.4, 3, 2.6),
    rod([-69, -36], [-62, -45], 3), rod([-62, -45], [-69, -49], 2.6)]), 0)
  p.fill('#ffcf70', many([rod([-22, -58], [-22, -2], 1.6), rod([-12, -58], [-12, -2], 1.6), rod([-2, -58], [-2, -2], 1.6)]), 0)
  p.fill('#8a5a3a', [[-110, -70], [-104, -76], [-40, -76], [-34, -70]], 0)
}

/**
 * The new kind: one room wide, three high, bare brick at the sides because the neighbour will build there too, and a steel tank that catches any
 * light there is. By `day` you see that somebody has chosen the colour himself.
 */
export function tube(p: Print, day = false): void {
  const [wall, trim, hole, brick, shade, key] = day
    ? ['#a9cdbd', '#f3ead2', '#6f8288', '#c08a72', '#8fb3a4', '#6a5a52'] as const
    : [WALL, TRIM, HOLE, '#7a5646', '#4a4238', KEY] as const
  p.fill(wall, rect(-46, -246, 92, 250, 0), 0).fill(brick, [[46, -246], [74, -236], [74, 4], [46, 4]], 0)
  p.faint(0.5, () => p.lines(Array.from({ length: 22 }, (_, i): Pt[] => [[46, -238 + i * 11], [74, -230 + i * 10.8]]), 0.9, key))
  for (const y of [-246, -166, -86]) p.fill(trim, rect(-52, y, 104, 6, 0), 0).fill(shade, rect(-46, y + 6, 92, 5, 0), 0)
  // The front: balconies with turned posts, windows, a shutter that is down for the holiday.
  for (const y of [-232, -152]) p.fill(hole, rect(-34, y, 68, 50, 0), 0).lines([[[0, y], [0, y + 50]]], 1.4, wall)
  // By day there is sky in the panes.
  if (day) for (const y of [-232, -152]) p.fill('#a9bfbe',
    many([[[-34, y + 30], [-14, y], [-4, y], [-32, y + 44], [-34, y + 44]], [[4, y + 36], [28, y], [34, y], [34, y + 6], [8, y + 44], [4, y + 44]]]), 0)
  for (const y of [-186, -106]) {
    p.fill(trim, rect(-50, y, 100, 3.4, 0), 0).fill(trim,
      many(Array.from({ length: 9 }, (_, i) => curve([[-46 + i * 11.4 - 1.4, y + 3], [-46 + i * 11.4 - 3, y + 12], [-46 + i * 11.4 - 1, y + 20], [-46 + i * 11.4 + 1, y + 20],
      [-46 + i * 11.4 + 3, y + 12], [-46 + i * 11.4 + 1.4, y + 3]], true, 2))), 0)
  }
  p.fill(day ? '#b9c4c0' : '#6f7a78', rect(-36, -66, 72, 66, 0), 0)
    .lines(Array.from({ length: 8 }, (_, i): Pt[] => [[-36, -60 + i * 8], [36, -60 + i * 8]]), 1, day ? '#8f9c98' : '#3f4646')
  // On the roof: tank, stair house, an aerial nobody needs any more.
  p.fill(day ? '#c9dccf' : '#7d7263', rect(4, -276, 36, 32, 0), 0).fill(trim, rect(0, -280, 44, 5, 0), 0).fill(day ? '#7f9a90' : '#4a4238', rect(24, -268, 12, 22, 0), 0)
  p.lines([[[-36, -246], [-34, -262]], [[-10, -246], [-12, -262]], [[-23, -246], [-23, -262]]], 1.8, key)
  p.fill('#c8ccd0', rect(-42, -286, 38, 26, 7), 0).fill('#f4f6f8', rect(-40, -282, 34, 4, 2), 0).fill('#8e959c', rect(-41, -270, 36, 9, 5), 0)
    .lines([[[-30, -286], [-30, -260]], [[-16, -286], [-16, -260]]], 0.9, '#8e959c')
  p.lines([[[34, -280], [34, -312]], [[24, -308], [44, -308]], [[27, -302], [41, -302]], [[29, -296], [39, -296]]], 1.2, key)
  if (!day) footing(p, 200, 9)
}
function tubeLit(p: Print): void {
  spill(p, 0, 54, 60)
  // First floor: the father with his toothbrush, come out to see. Second: the children, in a row, tall as the sill.
  p.fill(PANE, many([rect(-34, -152, 32, 46, 0), rect(2, -152, 32, 46, 0)]), 0).fill('#ffd890', many([rect(-34, -232, 32, 46, 0), rect(2, -232, 32, 46, 0)]), 0)
  p.fill(SHADOW, many([curve([[-26, -106], [-27, -126], [-19, -134], [-10, -127], [-9, -106]], true, 3), oval(-18, -140, 6, 6.6), rod([-10, -124], [-5, -134], 3),
    rod([-5, -134], [-13, -137], 2.6), rod([-4, -134], [2, -136], 1.2)]), 0)
  p.fill(SHADOW, many([[-24, 15], [-12, 20], [12, 18], [24, 13]].flatMap(([x, h]): Pt[][] =>
    [curve([[x! - 6, -186], [x! - 5, -186 - h! * 0.5], [x!, -186 - h! * 0.62], [x! + 5, -186 - h! * 0.5], [x! + 6, -186]], true, 3), oval(x!, -188 - h! * 0.8, 4.8, 5.2)])), 0)
  // A string of bulbs over the shutter: he has bought new ones, they blink.
  for (let i = 0; i < 8; i++) p.dot(-40 + i * 11.4, -74 + Math.sin(i * 0.9) * 2.4, 2, ['#ff6a4a', '#ffd34a', '#6ae09a', '#6ab8ff'][i % 4]!)
}

/** The same kind of house next door to ours. They have carried two chairs up to the roof: at midnight there is nothing better in the whole district. */
const upstairs: Cut = {
  w: 116, h: 112,
  lamps: [{ x: 0, y: -30, r: 56, strength: 0.9, colour: '#ffd890' }, { x: 30, y: -76, r: 46, strength: 0.85, colour: '#ffc27a' }],
  draw(p) {
    p.fill('#ffd890', many([rect(-34, -52, 32, 46, 0), rect(2, -52, 32, 46, 0)]), 0)
    // A curtain, and somebody ironing the good trousers after all.
    p.fill('#e8a07a', many([[[-34, -52], [-24, -52], [-29, -30], [-34, -8]], [[34, -52], [24, -52], [29, -30], [34, -8]]]), 0)
    p.fill(SHADOW, many([curve([[6, -6], [6, -22], [12, -30], [19, -24], [20, -6]], true, 3), oval(12.6, -35, 5, 5.6), rod([17, -22], [25, -16], 2.6),
      rect(20, -14, 13, 2.4, 0)]), 0)
    // The two on the roof. Their feet hang over the edge, and she has brought the lamp.
    for (const [x, coat, legs] of [[12, '#c8503a', '#3a3a48'], [26, '#4f7a94', '#4a4038']] as const) {
      p.fill(legs, many([rect(x - 4.6, -67, 3.8, 13, 1), rect(x + 0.8, -67, 3.8, 13, 1)]), 0)
        .fill(coat, curve([[x - 5.4, -65], [x - 5, -76], [x, -80], [x + 5, -76], [x + 5.4, -65]], true, 3), 0)
      p.fill('#2a211c', oval(x, -85.4, 4.8, 5), 0).fill('#f0c08f', oval(x + 0.6, -84.2, 3.7, 4), 0)
    }
    p.fill('#fff0c0', oval(38, -70, 2.8, 3.8), 0).line(oval(38, -70, 3.2, 4.2), 0.9, KEY, true)
  },
}

/** Flat roof, iron gate, a terrace full of washing: built in 1996 with money from Poland. */
function flatHouse(p: Print): void {
  p.fill('#a08c62', rect(-116, -104, 200, 108, 0), 0).fill('#6d5f45', rect(34, -104, 50, 108, 0), 0)
  p.fill(TRIM, rect(-124, -112, 216, 9, 0), 0).fill('#4a4238', rect(-116, -103, 200, 6, 0), 0)
  p.fill('#a2957e', many(Array.from({ length: 17 }, (_, i) => rect(-118 + i * 12.6, -128, 4.6, 17, 0))), 0).fill(TRIM, rect(-122, -132, 212, 5, 0), 0)
  // Washing, forgotten in the rain: nobody irons tonight.
  p.lines([[[-96, -132], [-96, -168]], [[52, -132], [52, -168]], curve([[-96, -164], [-22, -156], [52, -164]])], 1.4, KEY)
  for (const [c, q] of [['#8a94a8', rect(-84, -160, 22, 26, 0)], ['#5f6f90', [[-50, -158], [-28, -157], [-30, -134], [-38, -134], [-39, -148], [-41, -134], [-49, -134]]],
    ['#a07c84', rect(-14, -157, 26, 18, 0)], ['#8f9a8a', [[22, -158], [44, -161], [46, -146], [40, -146], [40, -134], [26, -134],
    [26, -146], [21, -146]]]] as [string, Pt[]][]) p.fill(c, q, 0)
  p.fill(HOLE, rect(-98, -86, 46, 52, 0), 0).fill(HOLE, rect(-30, -88, 42, 88, 0), 0).fill(HOLE, rect(44, -80, 28, 34, 0), 0)
  p.lines([[[-9, -88], [-9, 0]]], 1.4, WALL)
  // The wall round it and the iron gate.
  p.fill('#7a6c56', rect(-150, -34, 96, 38, 0), 0).fill('#7a6c56', rect(26, -34, 118, 38, 0), 0)
    .fill(TRIM, many([rect(-152, -38, 100, 5, 0), rect(24, -38, 122, 5, 0), rect(-58, -52, 10, 56, 0), rect(22, -52, 10, 56, 0)]), 0)
  p.lines(Array.from({ length: 8 }, (_, i): Pt[] => [[-44 + i * 9, -38 - Math.sin((i / 7) * Math.PI) * 8], [-44 + i * 9, 2]]), 1.4, KEY)
  footing(p, 310, 14)
}
function flatHouseLit(p: Print): void {
  spill(p, -74, 48, 52)
  spill(p, -8, 38, 40)
  p.fill(PANE, rect(-98, -86, 46, 52, 0), 0).fill('#a8703a', many([rod([-75, -86], [-75, -34], 1.8), rod([-98, -66], [-52, -66], 1.6)]), 0)
  // Three heads, one above the other, and the cat.
  p.fill(SHADOW, many([
    curve([[-94, -34], [-95, -50], [-88, -57], [-80, -51], [-79, -34]], true, 3), oval(-87, -62.6, 5.6, 6), oval(-90, -68, 4, 3),
      curve([[-76, -34], [-76, -44], [-70, -49], [-64, -44], [-63, -34]], true, 3), oval(-70, -54, 5, 5.4),
    curve([[-62, -34], [-62, -39], [-58, -42], [-54, -39], [-54, -34]], true, 3), oval(-58, -46.4, 4, 4.2), [[-61.6, -48.6], [-61, -53], [-58.6, -50]],
      [[-57.4, -50], [-55, -53], [-54.4, -48.6]],
  ]), 0)
  p.fill('#ffd890', rect(-30, -88, 42, 88, 0), 0).fill('#a8703a', rect(-10, -88, 2, 88, 0), 0)
  p.fill(SHADOW, many([curve([[-4, 0], [-6, -34], [-5, -48], [2, -54], [9, -48], [9, -34], [8, 0]], true, 3), oval(2, -60, 5.8, 6.2)]), 0).line([[8, -44], [16, -52]], 3, SHADOW)
}

/** The communal house: a roof with a hall under it. Weddings, quarrels, the god of the village, badminton on Sundays. */
function dinh(p: Print): void {
  // All of it once more in its pond.
  p.fill(seen('#1a2b38'), curve([[-262, 6], [262, 6], [276, 24], [236, 56], [120, 78], [-120, 78], [-236, 56], [-276, 24]], true, 4), 0)
  p.wash([[0, seen('#0d1722') + 'dd'], [1, seen('#0d1722') + '11']], curve([[-190, 8], [190, 8], [204, 30], [150, 48], [120, 74], [-120, 74], [-150, 48], [-204, 30]], true, 3),
    [0, 6], [0, 74], 0)
  for (const x of [-96, -48, 0, 48, 96]) gleam(p, x, 26, 66)
  // The brick edge of the pond, and steps down into the water.
  p.fill('#6a5a48', [[-270, 8], [-258, -1], [258, -1], [270, 8]], 0).fill('#9a8a70', rect(-260, -3, 520, 2.6, 0), 0)
    .fill('#8a7a62', many([0, 1, 2].map((i) => rect(-30 - i * 5, 1 + i * 3.4, 60 + i * 10, 2.4, 0))), 0)
  // Steps, a wall of panels, light between the posts.
  p.fill('#8a7a66', rect(-160, -8, 320, 8, 0), 0).fill('#9c8b74', rect(-154, -13, 308, 6, 0), 0).fill('#ac9a80', rect(-148, -18, 296, 6, 0), 0)
  p.fill('#7a4a2c', rect(-140, -58, 280, 42, 0), 0)
  p.fill('#ffd27a', many([-96, -48, 0, 48, 96].map((x) => rect(x - 15, -54, 30, 37, 0))), 0)
  p.fill('#8a4a2a', many([-96, -48, 48, 96].flatMap((x) => [rect(x - 15, -54, 6, 37, 0), rect(x + 9, -54, 6, 37, 0)])), 0)
  // The altar, a drum, two old men at a board of chess who have not looked up since nine.
  p.fill('#c23a26', rect(-9, -40, 18, 24, 0), 0).fill('#ffe08a', many([rect(-7, -43, 14, 3, 0), oval(0, -47, 3, 3.4)]), 0)
  p.fill(SHADOW, many([curve([[40, -17], [39, -28], [44, -32], [49, -28], [49, -17]], true, 3), oval(44.6, -36, 3.6, 4),
    curve([[55, -17], [55, -27], [60, -31], [64, -26], [64, -17]], true, 3), oval(59, -35, 3.6, 4), rect(49.6, -21, 5, 4, 0)]), 0)
  p.fill('#a5341f', oval(-96, -32, 10, 12), 0).fill('#e8b45a', oval(-96, -32, 7, 9), 0)
  p.fill('#5a3320', many([-144, -120, -72, -24, 24, 72, 120, 144].map((x) => rect(x - 3.4, -60, 6.8, 44, 0))), 0)
  // The roof is two thirds of it, and at the corners it sails away.
  const roof: Pt[] = [...curve([[-200, -94], [-186, -74], [-160, -61], [-120, -56], [0, -55], [120, -56], [160, -61], [186, -74], [200, -94]], false, 5),
    ...curve([[182, -80], [158, -92], [140, -120], [128, -142]], false, 4), ...curve([[-128, -142], [-140, -120], [-158, -92], [-182, -80]], false, 4)]
  p.fill('#4e372e', roof, 0)
  p.inside(roof, () => {
    p.wash([[0, '#4e372e00'], [1, '#9a6040aa']], rect(-200, -96, 400, 42, 0), undefined, undefined, 0)
    p.faint(0.75, () => p.lines(Array.from({ length: 7 }, (_, k): Pt[] => Array.from({ length: 73 }, (_, i): Pt => [-202 + i * 5.6 + (k % 2) * 2.8,
      -64 - k * 11.4 - (Math.abs(i - 36) / 36) ** 6 * 20 * (1 - k / 8) + (i % 2) * 3])), 1, '#87604c'))
  })
  p.line(roof.slice(0, 41), 2.4, '#a08a70')
  p.fill('#a08a70', many([rect(-132, -148, 264, 7, 0), curve([[-132, -142], [-140, -150], [-138, -160], [-130, -156], [-124, -148]], true, 3),
    curve([[132, -142], [140, -150], [138, -160], [130, -156], [124, -148]], true, 3)]), 0)
  // Two dragons on the ridge, one sun between them.
  p.fill('#b8a184', many([curve([[-60, -148], [-44, -158], [-30, -152], [-16, -160], [-10, -156], [-20, -150], [-34, -147]], true, 3),
    curve([[60, -148], [44, -158], [30, -152], [16, -160], [10, -156], [20, -150], [34, -147]], true, 3), oval(0, -155, 5)]), 0)
  // Two tall pillars with a beast on each.
  for (const x of [-186, 186]) p.fill('#a5967e', rect(x - 7, -86, 14, 86, 0), 0).fill('#c8b89a', rect(x - 3.4, -76, 6.8, 58, 0), 0)
    .fill('#a5967e', many([rect(x - 10, -90, 20, 5, 0), curve([[x - 7, -90], [x - 7, -99], [x - 2, -106], [x + 5, -103], [x + 7, -90]], true, 3)]), 0)
  // The flag of the feast: five colours for five elements, square in square, and an edge like flames.
  p.line([[224, 2], [224, -182]], 2.2, KEY)
  for (const [i, c] of ['#d8402c', '#e8c03a', '#3f8f6a', '#3f6f9f', '#f0e4c8'].entries()) {
    const [x0, y0, s] = [226 + i * 3.6, -178 + i * 4, 40 - i * 8]
    p.fill(c, i ? [[x0, y0], [x0 + s, y0 + 1], [x0 + s, y0 + s], [x0, y0 + s]] : [[x0, y0],
      ...Array.from({ length: 6 }, (_, k): Pt[] => [[x0 + 3 + k * 7, y0 - 4], [x0 + 6.6 + k * 7, y0]]).flat(),
      ...Array.from({ length: 6 }, (_, k): Pt[] => [[x0 + s + 7, y0 + 3 + k * 7], [x0 + s, y0 + 6.6 + k * 7]]).flat(),
      ...Array.from({ length: 6 }, (_, k): Pt[] => [[x0 + s - 3 - k * 7, y0 + s + 5], [x0 + s - 6.6 - k * 7, y0 + s]]).flat()], 0)
  }
}

/** A house on the other side of the fields: long and low, or one room wide and all the money in the height. The window is dark. */
const home = (p: Print, x: number, w: number, h: number, floors: number, colour: string, at = 0): void => {
  if (floors > 1) {
    p.fill(colour, rect(x - w / 2, -h, w, h + 2, 0), 0).fill('#8a7e6c', many([rect(x - w / 2 - 3, -h - 3, w + 6, 4, 0), rect(x - w / 2 - 3, -h * 0.5, w + 6, 3.4, 0)]), 0)
      .fill('#9aa0a6', rect(x - 11, -h - 17, 18, 11, 3), 0)
    p.fill(HOLE, many([rect(x - 8, -h * 0.9, 16, 17, 0), rect(x - 9, -h * 0.42, 18, h * 0.38, 0)]), 0)
  } else {
    p.fill(colour, rect(x - w * 0.42, -h * 0.56, w * 0.84, h * 0.58, 0), 0)
      .fill('#43302a', [[x - w * 0.54, -h * 0.46], [x - w * 0.4, -h], [x + w * 0.4, -h], [x + w * 0.54, -h * 0.46]], 0).line([[x - w * 0.4, -h], [x + w * 0.4, -h]], 2.2, '#7a6656')
    p.fill(HOLE, rect(x + at - 7, -h * 0.42, 14, 15, 0), 0)
  }
}
/** Their hedge. At both ends it comes down to the ground, so that nobody sees where one village stops and the next begins. */
const hedge = (from: number, to: number, seed: number): Pt[] => {
  const n = Math.floor((to - from) / 9.4)
  const tops = Array.from({ length: n + 1 }, (_, i): Pt => [from + (i * (to - from)) / n,
    6 - (13 + speck(i + seed) * 13 + Math.sin(i * 0.4) * 4) * Math.min(1, 0.02 + Math.min(i, n - i) * 0.34)])
  return [[from, 6], ...leafage(tops, 4.4, seed), [to, 6]]
}

/**
 * Cau, an areca, from far away: a pole as thin and as straight as a chalk line, a smooth sleeve, and on it eight short feathers like a shuttlecock with one
 * spear in the middle, next month's leaf. `h` is the tip of the spear.
 */
function cau(p: Print, x: number, h: number, colour: string): void {
  const [tx, ty] = [x + 2, 27 - h]
  const feather = (a: number, n: number): Pt[] => {
    // Up and out first; the tip thinks better of it.
    const at = (t: number): Pt => [tx + Math.sin(a) * n * t * (1 + 0.16 * t), ty - Math.cos(a) * n * t + n * (0.2 + 0.42 * Math.abs(Math.sin(a))) * t ** 2.4]
    const comb = Array.from({ length: 6 }, (_, i): Pt[] => {
      const t = 0.96 - i * 0.155
      const [[ux, uy], [vx, vy], deep] = [at(t), at(t - 0.075), n * 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) ** 0.8]
      return [[ux + Math.sin(a) * n * 0.07, uy + deep], [vx, vy + deep * 0.3]]
    }).flat()
    const blade = [...Array.from({ length: 7 }, (_, i) => at(i / 6)), ...comb]
    return a < 0 ? blade.reverse() : blade
  }
  p.fill(colour, many([[[x - 1.5, 0], [tx - 1, ty + 14], [tx + 1, ty + 14], [x + 1.5, 0]], [[tx - 1, ty], [tx + 0.3, -h], [tx + 1.1, ty]],
    ...([[-1.62, 24], [-1.12, 27], [-0.66, 26], [-0.24, 22], [0.2, 23], [0.62, 26], [1.1, 27], [1.58, 24]] as const).map(([a, n]) => feather(a, n))]), 0)
  p.fill(seen('#26352f'), many([oval(tx - 3.4, ty + 18, 2.4, 3.6), oval(tx + 3, ty + 17, 2, 3)]), 0)
    .fill(seen('#1b3333'), curve([[tx - 1.3, ty + 16], [tx - 2.4, ty + 8], [tx - 1.5, ty - 1],
      [tx + 1.5, ty - 1], [tx + 2.4, ty + 8], [tx + 1.3, ty + 16]], true, 3), 0)
}

/** A village seen from its back: a hedge of bamboo, areca palms, roofs, and everybody in front in the kitchen. */
const hamlet = (seed: number, homes: readonly (readonly [x: number, w: number, h: number, floors?: number])[], palms: readonly Pt[], trees: readonly number[]): Cut => ({
  w: 760, h: 196, under: 8, sharp: 0.6,
  draw(p) {
    const r = rng(seed)
    const [back, front] = [seen('#1d2e40'), seen('#142232')]
    // Below it is closed, and older than the village. Only the tips let some sky through.
    const line = Array.from({ length: 29 }, (_, i): Pt => [-350 + i * 25,
      6 - (50 + speck(i * 3 + seed) * 34 + Math.sin(i * 0.8 + seed) * 16) * Math.min(1, 0.1 + Math.min(i, 28 - i) * 0.32)])
    p.fill(back, [[-352, 6], ...leafage(line, 7, seed + 2), [352, 6]], 0)
    for (const x of trees) p.fill(back, many(bamboo(x, 116 + r() * 62, Math.floor(r() * 99), 8, 2.6)), 0)
    // An areca palm looks over everything.
    for (const [x, h] of palms) cau(p, x, h, front)
    for (const [i, [x, w, h, floors = 1]] of homes.entries()) home(p, x, w, h, floors, blend('#6a6052', '#4c453e', r()), ((i % 3) - 1.2) * w * 0.16)
    p.fill(front, hedge(-372, 372, seed), 0)
  },
})
/** One house of it by itself, and what it needs to look lived in. */
const cot = (w: number, h: number, floors: number, seed: number): Cut => ({
  w: w * 1.1 + 40, h: h + (floors > 1 ? 20 : 4), under: 8, sharp: 0.7,
  draw(p) {
    home(p, 0, w, h, floors, '#655b4d')
    p.fill(seen('#142232'), hedge(-w * 0.55 - 16, w * 0.55 + 16, seed), 0)
  },
})
const pane: Cut = {
  w: 20, h: 12, under: 12,
  lamps: [{ x: 0, y: 0, r: 34, strength: 0.9, colour: '#ffb866' }],
  draw(p) { p.fill('#ffdc94', rect(-7, -7.5, 14, 15, 0), 0).fill('#6a4630', rod([0, -7.5], [0, 7.5], 1.3), 0) },
}

// The village gate ----------------------------------------------------------------------------------

const PLASTER = '#d2a263'
const PLASTERDARK = '#9c6c40'
const BRICK = '#a4553a'
const MOULD = '#3b3a30'
const TILE = '#6b3f2f'

/** Built in 1892, painted for Tết whenever somebody remembers. Both ends of the road run through it. The origin is the middle of the arch. */
export function gate(p: Print): void {
  // Walls that step down on both sides, with a beast on each post.
  for (const s of [-1, 1]) {
    p.shape(s < 0 ? '#b98a54' : '#a87a48', [[s * 250, 0], [s * 250, -262], [s * 292, -262], [s * 292, -214], [s * 330, -214], [s * 330, 0]], 2.2)
    p.shape(TILE, [[s * 246, -262], [s * 250, -274], [s * 290, -274], [s * 298, -262]], 2).shape(TILE, [[s * 288, -214], [s * 292, -225], [s * 330, -225], [s * 337, -214]], 2)
    // A beast that is half a dog and half a lion. It has seen everybody leave, too.
    p.at(s * 311, -226, () => {
      p.shape('#a89c84', curve([[-12, 0], [-14, -16], [-8, -27], [4, -28], [10, -18], [12, 0]], true, 4), 2).lines([[[4, 0], [5, -13]], curve([[-9, -3], [-4, -9], [2, -8]])], 1.4)
      p.shape('#a89c84', curve([[-9, -27], [-11, -38], [-3, -46], [8, -44], [16, -36], [15, -29], [4, -25]], true, 4), 2)
        .shape('#8a7e68', curve([[-8, -30], [-15, -35], [-13, -44], [-5, -47], [-3, -39]], true, 4), 1.6).dot(6, -37, 1.7).line(curve([[7, -31], [11, -30], [15, -32]]), 1.4)
      p.line(curve([[-12, -4], [-20, -10], [-18, -20], [-13, -16]]), 2.4, '#8a7e68')
    }, 0, -s, 1)
  }
  // The slab, as wide as a house and as thick as a wall of the citadel.
  const [R, spring] = [136, -196]
  const arch = oval(0, spring, R, R, 0, -Math.PI)
  p.shape(PLASTER, [[-262, 0], [-262, -418], [262, -418], [262, 0], [R, 0], ...arch, [-R, 0]], 2.6)
  p.inside([[-262, 0], [-262, -418], [262, -418], [262, 0], [R, 0], ...arch, [-R, 0]], () => {
    p.fill(PLASTERDARK, [[214, 6], [222, -90], [208, -190], [226, -300], [214, -420], [270, -420], [270, 6]], 0)
    // Black mould where the rain has come down for a hundred years, moss where it stays.
    const r = rng(9)
    p.faint(0.42, () => p.fill(MOULD, many(Array.from({ length: 15 }, (_, i) => {
      const [x, h, w] = [-250 + i * 35 + r() * 22, 16 + r() ** 2 * 128, 4 + r() * 9]
      return curve([[x - w * 1.8, -420], [x + w * 1.8, -420], [x + w * 0.8, -414 + h * 0.3], [x + w * 0.62, -418 + h * 0.8], [x, -418 + h], [x - w * 0.62, -418 + h * 0.8],
        [x - w * 0.8, -414 + h * 0.3]], true, 4)
    })), 0).fill(MOULD, [[-266, -404], ...Array.from({ length: 34 }, (_, i): Pt => [-262 + i * 16, -404 + r() * 9]), [266, -404], [266, -422], [-266, -422]], 0))
    p.fill('#5f7044', many(Array.from({ length: 22 }, (_, i) => {
      const x = (i % 2 ? 1 : -1) * (142 + r() * 116)
      return oval(x, -6 - r() * 30, 8 + r() * 12, 4 + r() * 7)
    })), 0)
    // Where the plaster has let go there is brick.
    for (const [x, y, w, h] of [[-226, -118, 40, 34], [170, -330, 36, 26], [-178, -26, 44, 24], [238, -56, 30, 40]] as const) {
      const hole = curve([[x - w / 2, y], [x - w * 0.3, y - h * 0.5], [x + w * 0.2, y - h * 0.44], [x + w / 2, y - h * 0.1], [x + w * 0.3, y + h * 0.46],
        [x - w * 0.2, y + h * 0.4]], true, 3)
      p.shape(BRICK, hole, 1.6)
      p.inside(hole, () => p.lines(Array.from({ length: 6 }, (_, i): Path[] => [[[x - w, y - h / 2 + i * 8], [x + w, y - h / 2 + i * 8]],
        ...[-2, -1, 0, 1, 2].map((k): Pt[] => [[x + k * 17 + (i % 2) * 8, y - h / 2 + i * 8], [x + k * 17 + (i % 2) * 8, y - h / 2 + i * 8 + 8]])]).flat(), 1, '#d9b98a'))
    }
  })
  // You see a little of the inside of the arch: that is how thick it is.
  p.shape('#e2b26c', [[R, 0], [R, spring], ...oval(0, spring, R, R, 0, -1.15), ...oval(-26, spring, R, R, -1.02, 0), [R - 26, 0]], 2)
  p.lines([[[R - 13, -8], [R - 13, spring]], [[R - 26, -60], [R, -64]], [[R - 26, -128], [R, -134]], [[R - 26, -192], [R, -198]]], 1.1, PLASTERDARK)
  // Its ring of bricks on edge.
  p.shape(BRICK, [...oval(0, spring, R + 24, R + 24, 0, -Math.PI), ...oval(0, spring, R, R, -Math.PI, 0)], 2.2)
  p.lines(Array.from({ length: 33 }, (_, i): Pt[] => {
    const a = -((i + 0.5) / 33) * Math.PI
    return [[Math.cos(a) * R, spring + Math.sin(a) * R], [Math.cos(a) * (R + 24), spring + Math.sin(a) * (R + 24)]]
  }), 1.3, '#5f2b1c')
  // Two lines of verse in lime: who drinks the water, remember the spring.
  for (const [x, words] of [[-206, ['UỐNG', 'NƯỚC']], [198, ['NHỚ', 'NGUỒN']]] as const) {
    p.shape('#f1e6cb', rect(x - 24, -272, 48, 176, 2), 2.1).line(rect(x - 19, -267, 38, 166, 1), 1.1, BRICK, true)
    words.forEach((word, i) => p.text(word, x, -222 + i * 74, word.length > 4 ? 11.6 : 14.4, C.black))
  }
  // The plaque, and under it this year's banner.
  p.shape('#f1e6cb', rect(-112, -408, 224, 46, 2), 2.2).line(rect(-107, -403, 214, 36, 1), 1.1, BRICK, true)
  p.text('LÀNG VĂN HÓA', 0, -389, 21, C.brick).text('KÍNH CHÀO QUÝ KHÁCH', 0, -372.6, 8.6, C.black)
  p.lines([[[-152, -352], [-190, -366]], [[152, -352], [190, -366]]], 1.6)
  p.shape('#c2331f', curve([[-152, -355], [0, -349], [152, -355], [153, -318], [0, -311], [-153, -318]], true, 6), 2.2)
  p.text('CUNG CHÚC TÂN XUÂN', 0, -332.4, 23, '#ffe08a')
  for (const x of [-138, 138]) p.blossom(x, -335, 7.4, '#ffe08a')
  // A cornice, and on it a small open pavilion with two roofs, one on the other's head.
  p.shape('#c08e54', [[-270, -416], [-278, -428], [278, -428], [270, -416]], 2.2)
  const roof = (y: number, w: number, h: number, top: number): void => {
    p.shape(TILE, [...curve([[-w - 16, y - 12], [-w, y - 1], [-w * 0.6, y + 2], [0, y + 3], [w * 0.6, y + 2], [w, y - 1], [w + 16, y - 12]], false, 5),
      ...curve([[w, y - 9], [top + 16, y - h * 0.6], [top, y - h]], false, 4), ...curve([[-top, y - h], [-top - 16, y - h * 0.6], [-w, y - 9]], false, 4)], 2.3)
    p.lines(Array.from({ length: 17 }, (_, i): Pt[] => { const u = (i - 8) / 8.4; return [[u * top, y - h + 2], [u * w * 0.98, y]] }), 1.1, '#3c2219')
    p.line([[-top - 2, y - h - 1], [top + 2, y - h - 1]], 5.6).line([[-top - 2, y - h - 1], [top + 2, y - h - 1]], 2.6, '#c9a35c')
  }
  roof(-430, 158, 20, 126)
  p.shape('#c99a5a', rect(-110, -478, 220, 28, 0), 2)
  for (const x of [-78, -26, 26, 78]) p.shape('#2a2430', oval(x, -464, 9.6), 1.8).line([[x - 9, -464], [x + 9, -464]], 1.4, '#c99a5a').line([[x, -473], [x, -455]], 1.4, '#c99a5a')
  roof(-478, 134, 24, 84)
  for (const s of [-1, 1]) p.fill('#c9a35c', curve([[s * 84, -502], [s * 92, -508], [s * 90, -516], [s * 82, -514], [s * 78, -504]], true, 3), 0)
  p.fill('#c9a35c', oval(0, -507, 5), 0)
  // A fig has seeded itself in the masonry. Nobody dares to pull it out.
  p.line(curve([[232, -428], [236, -440], [230, -452]]), 2.4, '#5a4632')
  for (const [x, y, s] of [[228, -458, 11], [240, -450, 9], [222, -448, 8]] as const) p.shape('#4a6b42', oval(x, y, s, s * 0.7), 1.6)
  // The lamp under the arch, and the one that Dad sits under.
  const lamp = (x: number, y: number): void => {
    p.shape('#3f6f63', curve([[x - 17, y], [x - 9, y - 9], [x - 3, y - 13], [x + 3, y - 13], [x + 9, y - 9], [x + 17, y]], false, 3), 1.9)
      .fill('#fff6d8', oval(x, y + 2.4, 6, 5), 0)
  }
  p.line([[0, -313], [0, -286]], 1.8)
  lamp(0, -274)
  p.line(curve([[258, -284], [232, -300], [204, -296], [200, -286]]), 3.4)
  lamp(200, -274)
}

/** Aerial roots, five hundred years, and a shrine at its foot in case somebody lives in it. */
function banyan(p: Print): void {
  const bark = '#54443a'
  const [low, mid, top] = ['#24402f', '#33553c', '#4a6f49']
  const r = rng(17)
  /** One mass of leaves: a dark block, a lighter one on its back, and single leaves at the rim. */
  const mass = (x: number, y: number, w: number, h: number): void => {
    const rim = (k: number, dy: number): Pt[] => curve(Array.from({ length: 17 }, (_, i): Pt => {
      const a = (i / 17) * Math.PI * 2
      const q = k * (0.9 + r() * 0.2)
      return [x + Math.cos(a) * w * q, y + dy + Math.sin(a) * h * q]
    }), true, 3)
    p.shape(low, rim(1, 0), 2.2)
    p.fill(mid, rim(0.74, -h * 0.2), 0)
    p.fill(top, many(Array.from({ length: Math.round(w / 5) }, () => {
      const [a, q] = [r() * 6.28, Math.sqrt(r()) * 0.8]
      const [lx, ly, s] = [x + Math.cos(a) * w * q, y - h * 0.16 + Math.sin(a) * h * q * 0.9, 5 + r() * 4]
      return [[lx - s, ly + 1], [lx, ly - s * 0.5], [lx + s, ly], [lx, ly + s * 0.45]] as Pt[]
    })), 0)
  }
  mass(-170, -470, 150, 84)
  mass(20, -520, 170, 78)
  // Trunk and limbs in one piece: it splits low, and one arm goes out over the road.
  p.shape(bark, curve([
    [-104, 4], [-74, -14], [-62, -60], [-70, -130], [-104, -230], [-150, -330], [-170, -410], [-146, -414], [-116, -340], [-66, -262], [-42, -270], [-40, -360], [-20, -440],
      [6, -440], [2, -360], [10, -276], [40, -300], [96, -352], [170, -384], [262, -392], [352, -384],
    [354, -372], [262, -372], [176, -360], [112, -322], [72, -258], [56, -170], [54, -80], [70, -24], [108, 4], [60, -4], [34, -14], [10, 2], [-20, -8], [-52, 4],
  ], true, 4), 2.6)
  p.lines([curve([[-34, -6], [-28, -70], [-40, -150], [-62, -230]]), curve([[0, -8], [6, -80], [-2, -170], [-14, -260]]), curve([[30, -20], [34, -90], [36, -180], [52, -262]]),
    curve([[-60, -20], [-50, -80]]), curve([[60, -290], [120, -338], [200, -372]])], 1.8, '#2c211c')
  mass(-60, -430, 118, 62)
  mass(150, -446, 140, 66)
  mass(282, -430, 112, 50)
  // Roots like ropes: children swing on them, and are told not to.
  const ropes: Pt[][] = [[-150, -372, 150], [-128, -348, 210], [96, -340, 96], [118, -330, 170], [170, -366, 220], [186, -364, 130], [232, -374, 190], [276, -374, 120],
    [300, -374, 236], [334, -374, 150]].map(([x, y, n], i): Pt[] => curve([[x!, y!], [x! + 4, y! + n! * 0.4], [x! - 3 + (i % 3) * 3, y! + n! * 0.8], [x! + 1, y! + n!]], false, 4))
  for (const [i, rope] of ropes.entries()) p.line(rope, i % 3 ? 2.4 : 4, i % 3 ? '#6a5644' : bark)
  p.lines(ropes.filter((_, i) => i % 2 === 0).map((rope): Pt[] => rope.slice(-4).map(([x, y]): Pt => [x + 4, y + 7])), 1.3, '#6a5644')
  // The shrine: three bricks, a roof, a red lamp, three sticks.
  p.shape('#b98a54', rect(64, -34, 40, 34, 1), 2).shape('#3a1f1a', rect(71, -28, 26, 22, 1), 1.6).shape(TILE, [[58, -34], [68, -48], [100, -48], [110, -34]], 2)
  p.fill('#ff6a4a', oval(84, -20, 3.4, 4), 0).fill('#ffe9b0', oval(84, -19, 1.4, 1.8), 0).lines([[[78, -6], [77, -17]], [[91, -6], [92, -17]]], 1.1, '#e8b45a')
}

/** Coloured bulbs along the wall of the lane. Somebody's cousin had two boxes left over. */
const BULBS = ['#ff6a4a', '#ffd34a', '#5ae08a', '#5ab4ff', '#ff7ab0'] as const
const bulbs = (turn: number): Cut => {
  const at = (t: number): Pt => [-150 + t * 300, -8 + Math.sin(t * Math.PI) * 34]
  return {
    w: 312, h: 12, under: 44,
    lamps: [1.5, 4.5, 7.5, 10.5].map((i, k): Lamp => ({ x: at(i / 12)[0], y: at(i / 12)[1] + 6, r: 46, strength: 0.7, colour: BULBS[(k * 3 + 1 + turn) % 5]! })),
    draw(p) {
      p.line(Array.from({ length: 19 }, (_, i): Pt => at(i / 18)), 1.5)
      for (let i = 0; i < 12; i++) {
        const [x, y] = at((i + 0.5) / 12)
        p.line([[x, y], [x, y + 4]], 1.3).fill(blend(BULBS[(i + turn) % 5]!, '#ffffff', 0.3), oval(x, y + 8, 3.6, 4.6), 0)
      }
    },
  }
}

/** A hibiscus: five round petals that lie over one another, a dark eye, and a tongue that is longer than polite. */
const hibiscus = (p: Print, x: number, y: number, s: number, turn: number): void => {
  const petal = (i: number): Pt => { const a = turn + (i / 5) * Math.PI * 2; return [x + Math.cos(a) * 5.4 * s, y + Math.sin(a) * 4.7 * s] }
  for (let i = 0; i < 5; i++) p.fill(C.black, oval(...petal(i), 5.5 * s, 5.2 * s), 0)
  for (let i = 0; i < 5; i++) p.fill(i % 2 ? '#d8402c' : '#e4523a', oval(...petal(i), 4.5 * s, 4.2 * s), 0)
  p.dot(x, y, 2.6 * s, '#8f1f18').line(curve([[x, y], [x + 5 * s, y - 3 * s], [x + 9.6 * s, y - 8.6 * s]]), 1.7, '#ffd873').dot(x + 9.6 * s, y - 8.8 * s, 1.5 * s, '#ffd873')
}

/** From the gate to our yard: a wall of brown laterite that the neighbour has mended with whatever was there, and hibiscus over it. */
export const alley = (day = false): Cut => ({
  w: 400, h: 214,
  lamps: day ? [] : [{ x: -34, y: -150, r: 150, strength: 0.85, colour: '#ffcf8a' }],
  draw(p) {
    const r = rng(41)
    const [low, mid, top] = day ? ['#3d6b47', '#5d8d55', '#93b265'] : ['#2f5038', '#46704a', '#5c8a56']
    // The hedge behind it, nobody has cut it since the summer, and the pole that the lamp and the bulbs hang from.
    const tops: Pt[] = [[-184, -124], [-150, -146], [-104, -136], [-70, -150], [-20, -140], [40, -152], [90, -138], [140, -146], [178, -118]]
    p.shape(low, [[-192, -70], ...leafage([[-192, -84], ...tops, [188, -84]], 7.4, 41), [186, -70]], 2)
    const leaf = (x: number, y: number, a: number, s: number): Pt[] => [[x - Math.cos(a) * s, y - Math.sin(a) * s], [x + Math.sin(a) * s * 0.5, y - Math.cos(a) * s * 0.5],
      [x + Math.cos(a) * s, y + Math.sin(a) * s], [x - Math.sin(a) * s * 0.5, y + Math.cos(a) * s * 0.5]]
    const inHedge = (n: number, up: number): Pt[][] => Array.from({ length: n }, () => {
      const x = -178 + r() * 354
      const i = Math.max(1, tops.findIndex((q) => q[0] > x))
      const [a, b] = [tops[i - 1]!, tops[i]!]
      const rim = x < a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
      return leaf(x, rim + 7 + r() * (-78 - rim) * up, r() * 3, 4.4 + r() * 4)
    })
    p.fill(mid, many(inHedge(day ? 150 : 110, 1)), 0).fill(top, many(inHedge(day ? 64 : 34, 0.42)), 0)
    for (const [i, [x, y]] of ([[-150, -122], [-96, -112], [-58, -132], [16, -126], [70, -114], [118, -128], [156, -104]] as const).entries())
      hibiscus(p, x, y, 1 + (i % 3) * 0.12, i * 1.3)
    p.line([[-60, 2], [-58, -204]], 7.4).line([[-60, 2], [-58, -204]], 4, '#8a7a62').line(curve([[-58, -196], [-46, -204], [-34, -196], [-34, -170]]), 2.2)
    p.shape('#3f6f63', curve([[-50, -160], [-42, -168], [-36, -172], [-32, -172], [-26, -168], [-18, -160]], false, 3), 1.8).fill('#fff6d8', oval(-34, -157.6, 5.6, 4.8), 0)
    p.shape('#96684a', rect(-194, -88, 388, 92, 0), 2.2)
    p.inside(rect(-194, -88, 388, 92, 0), () => {
      for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) {
        const [x, y] = [-206 + i * 36 + (row % 2) * 18, -86 + row * 18]
        p.shape(['#a87552', '#8f5f42', '#b08058', '#a06c4c'][Math.floor(r() * 4)]!, rect(x + 1, y + 1, 34, 16, 3), 1.2, '#4f3322')
      }
      p.shape('#c9b48e', curve([[60, -88], [54, -60], [70, -40], [116, -46], [128, -88]], false, 4), 1.4, '#7a6248')
        .fill('#5f7044', many(Array.from({ length: 16 }, () => oval(-190 + r() * 380, -4 - r() * 16, 7 + r() * 12, 3 + r() * 5))), 0)
    })
    p.shape('#7d8a5a', [[-198, -94], [198, -94], [196, -86], [-196, -86]], 1.8)
  },
})

/** In chalk, and it has been there since school: goal. The ball is newer. */
export const chalk: Cut = {
  w: 84, h: 64,
  draw(p) {
    p.lines([[[-34, -8], [-34, -58]], [[-34, -58], [22, -58]], [[22, -58], [22, -8]]], 2.6, '#f0e8d8')
    p.shape('#e8dcc0', oval(33, -6.6, 6.8, 6.8), 1.8).fill('#c8402a', curve([[27.4, -9], [33, -6.4], [38.6, -9.4], [39.2, -5.6], [33, -2.8], [26.8, -5.4]], true, 3), 0)
      .line(oval(33, -6.6, 6.8, 6.8), 1.6, C.black, true)
  },
}

// People ------------------------------------------------------------------------------------------

/** Two dots, a line and red cheeks. `look` from -1 to 1 is where it looks, `mouth` what it makes of it. */
function face(p: Print, x: number, y: number, look: number, mouth: 'smile' | 'flat' | 'oh' | 'talk' = 'smile', s = 1, shut = false): void {
  const m = x + look * 5.2 * s
  p.shape(C.skin, oval(x, y, 12.6 * s, 13.8 * s), 2.1)
  p.fill(C.pink, oval(m - 6.4 * s, y + 4.6 * s, 2.9 * s, 2.2 * s), 0).fill(C.pink, oval(m + 6.4 * s, y + 4.6 * s, 2.9 * s, 2.2 * s), 0)
  if (shut) p.lines([-1, 1].map((k): Pt[] => curve([[m + k * 4.8 * s - 2.4 * s, y - 1.4 * s], [m + k * 4.8 * s, y + 0.3 * s], [m + k * 4.8 * s + 2.4 * s, y - 1.4 * s]], false, 4)),
    1.6)
  else p.dot(m - 4.4 * s, y - 0.6 * s, 1.6 * s).dot(m + 4.4 * s, y - 0.6 * s, 1.6 * s)
  if (mouth === 'smile') p.line(curve([[m - 4 * s, y + 6.4 * s], [m, y + 8.6 * s], [m + 4 * s, y + 6.4 * s]], false, 4), 1.5)
  else if (mouth === 'flat') p.line([[m - 3.2 * s, y + 7.4 * s], [m + 3.6 * s, y + 7 * s]], 1.5)
  else p.fill(C.black, oval(m, y + 7.6 * s, (mouth === 'talk' ? 3.4 : 2.2) * s, (mouth === 'talk' ? 2 : 2.7) * s), 0)
}

/** Everybody who sits: a quilted jacket, knees, a hat of some kind. `side` 1 faces right. */
interface Sitter {
  x: number
  coat: string
  legs?: string
  look: number
  side?: 1 | -1
  hat?: 'scarf' | 'wool' | 'hair' | 'grey'
  tone?: string
  mouth?: 'smile' | 'flat' | 'oh' | 'talk'
  shut?: boolean
  hand: Pt
  s?: number
  lean?: number
}

function sitter(p: Print, q: Sitter): void {
  const { x, coat, look, side = 1, hat = 'wool', tone = '#8a3f4a', s = 1, lean = 0 } = q
  p.at(x, 0, () => {
    p.shape(q.legs ?? '#3b3a44', curve([[-15, -30], [8, -36], [25, -34], [29, -4], [18, -3], [16, -20], [-13, -16]], true, 4), 2)
    p.shape(C.dark, curve([[17, -5], [30, -6], [36, -1], [17, 0]], true, 3), 1.7)
    p.shape(coat, curve([[-17, -24], [-19, -52], [-10, -70], [4, -72], [15, -56], [15, -26], [0, -21]], true, 5), 2.3)
    p.lines([curve([[-18, -40], [-2, -37], [15, -40]]), curve([[-15, -56], [-1, -53], [13, -55]])], 1.2)
  }, lean, side * s, s)
  const [hx, hy] = [x + side * (1 + lean * 90) * s, -86 * s]
  if (hat === 'hair' || hat === 'grey') p.fill(hat === 'grey' ? '#c9c2b4' : C.black, oval(hx - look * 2, hy - 2.4 * s, 14 * s, 15 * s), 0)
  face(p, hx, hy, look, q.mouth, 0.94 * s, q.shut)
  if (hat === 'scarf') p.shape(tone, curve([[hx - 13 * s, hy + 6 * s], [hx - 15 * s, hy - 6 * s], [hx - 8 * s, hy - 16 * s], [hx + 4 * s, hy - 17 * s], [hx + 14 * s, hy - 9 * s],
    [hx + 13.6 * s, hy + 5 * s], [hx + 10 * s, hy - 6 * s], [hx, hy - 10 * s], [hx - 10 * s, hy - 6 * s]], true, 4), 1.9)
    .shape(tone, curve([[hx - 12 * s, hy + 7 * s], [hx, hy + 13 * s], [hx + 12 * s, hy + 7 * s], [hx + 9 * s, hy + 18 * s], [hx - 9 * s, hy + 18 * s]], true, 4), 1.8)
  if (hat === 'wool') p.shape(tone, curve([[hx - 14 * s, hy - 4 * s], [hx - 12 * s, hy - 15 * s], [hx, hy - 20 * s], [hx + 12 * s, hy - 15 * s], [hx + 14 * s, hy - 4 * s],
    [hx, hy - 7 * s]], true, 4), 2).dot(hx, hy - 21 * s, 3.6 * s, C.black).dot(hx, hy - 21 * s, 2.4 * s, C.white)
  if (hat === 'hair') p.fill(C.black, curve([[hx - 13 * s, hy - 2 * s], [hx - 11 * s, hy - 12 * s], [hx, hy - 16 * s], [hx + 11 * s, hy - 12 * s], [hx + 13 * s, hy - 2 * s],
    [hx + 6 * s, hy - 8 * s], [hx - 6 * s, hy - 8 * s]], true, 4), 0)
  if (hat === 'grey') p.shape('#dcd6c8', curve([[hx - 13 * s, hy - 2 * s], [hx - 12 * s, hy - 13 * s], [hx, hy - 17 * s], [hx + 12 * s, hy - 13 * s], [hx + 13 * s, hy - 2 * s],
    [hx + 7 * s, hy - 9 * s], [hx - 7 * s, hy - 9 * s]], true, 4), 1.6)
  const from: Pt = [x + side * 3 * s, -60 * s]
  const [ax, ay] = q.hand
  limb(p, curve([from, [(from[0] + ax) / 2 + side * 2 * s, Math.max(from[1], ay) + 7 * s], [ax, ay]], false, 4), 7 * s, coat)
  p.shape(C.skin, oval(ax, ay, 4.2 * s), 1.6)
}

// The house ----------------------------------------------------------------------------------------

const LIME = '#e6c68c'
const WOOD = '#8a4e2c'
const WOODDARK = '#5c3220'
const GLOW = '#ffe2a0'
const EARTH = '#a5502f'
/** The ground in front of the step, the floor behind it, the edge of the eaves, the ridge. */
export const [YARD, FLOOR, EAVES, RIDGE] = [-20, -48, -238, -396]

/** Paper strip with gold words, one under the other. */
const strip = (p: Print, x: number, y: number, w: number, h: number, words: readonly string[]): void => {
  p.shape('#cf3a26', rect(x - w / 2, y, w, h, 1), 1.9).line(rect(x - w / 2 + 2.4, y + 3, w - 4.8, h - 6, 1), 0.9, '#ffd873', true)
  const step = (h - 12) / words.length
  words.forEach((word, i) => p.text(word, x, y + 6 + step * (i + 0.5), Math.min(9.4, (w - 5) / (word.length * 0.6)), '#ffe08a'))
}

/**
 * Three rooms in a row under one roof. Ridge and eaves are as straight as a carpenter's string: this is the north, and nobody here is a pagoda.
 * By night the light comes out of it, by `day` it stays outside.
 */
export function house(p: Print, day = false): void {
  // What the light does to the yard, before anything stands on it.
  p.fill(day ? '#ab6249' : '#c4683f', [[-400, 8], [-392, YARD - 2], [392, YARD - 2], [400, 8]], 0)
  if (day) p.wash([[0, '#6b3a3088'], [0.5, '#e8d8c022'], [1, '#e8dcc888']], [[-392, YARD], [392, YARD], [400, 8], [-400, 8]], [0, YARD], [0, 8], 0)
  else p.wash([[0, '#ffc060ee'], [1, '#ffb04a33']], [[-120, YARD], [120, YARD], [176, 8], [-176, 8]], [0, YARD], [0, 8], 0)
    .wash([[0, '#ffc060dd'], [1, '#ffb04a22']], [[-209, YARD], [-120, YARD], [-150, 8], [-262, 8]], [0, YARD], [0, 8], 0)
  p.lines([[[-396, -4], [396, -4]], [[-394, -13], [394, -13]]], 1, '#7c3a24')
  p.lines(Array.from({ length: 34 }, (_, i): Pt[] => [[-388 + i * 23.5, YARD], [-396 + i * 24, 6]]), 1, '#7c3a24')
  // Inside: the light of two bulbs on a yellow wall that has been smoked by forty years of incense.
  if (day) p.wash([[0, '#6a5142'], [0.4, '#94755a'], [1, '#b4977a']], rect(-364, EAVES - 6, 728, FLOOR - EAVES + 6, 0), undefined, undefined, 0)
  else p.fill('#f3c271', rect(-364, EAVES - 6, 728, FLOOR - EAVES + 6, 0), 0)
  inside(p, day)
  // The front wall, as far as there is one: lime over brick, brown where the rain bounces.
  for (const [x, w] of [[-364, 149], [126, 238]] as const) {
    p.shape(LIME, rect(x, EAVES - 6, w, FLOOR - EAVES + 6, 0), 2.1)
    p.inside(rect(x, EAVES, w, FLOOR - EAVES, 0), () => {
      p.fill('#b9783f', [[x - 4, FLOOR - 22], ...Array.from({ length: 14 }, (_, i): Pt => [x + (i * w) / 13, FLOOR - 20 - speck(i + w) * 8]), [x + w + 4, FLOOR - 22],
        [x + w + 4, FLOOR + 2], [x - 4, FLOOR + 2]], 0)
      p.wash(day ? [[0, '#5a4644cc'], [0.5, '#86705c66'], [1, '#86705c00']] : [[0, '#6b3f2fcc'], [0.5, '#a8703a55'], [1, '#a8703a00']],
        rect(x, EAVES - 4, w, 46, 0), [0, EAVES], [0, EAVES + 42], 0)
    })
  }
  // The window with its bars and its two shutters, a potted onion on the sill, and the light behind.
  const pane = (x: number, w: number): void => {
    p.shape(WOODDARK, rect(x - 4, -206, w + 8, 88, 1), 2)
    if (day) p.wash([[0, '#5b4a42'], [1, '#8a7260']], rect(x, -202, w, 80, 0), undefined, undefined, 0)
    else p.fill(GLOW, rect(x, -202, w, 80, 0), 0)
    p.lines(Array.from({ length: Math.round(w / 9) }, (_, i): Pt[] => [[x + 5 + i * 9, -202], [x + 5 + i * 9, -122]]), 2.6, WOOD)
    p.shape('#3f7d6c', [[x - 5, -206], [x - 21, -212], [x - 21, -112], [x - 5, -118]], 1.9)
      .lines([[[x - 18, -196], [x - 8, -193]], [[x - 18, -180], [x - 8, -178]], [[x - 18, -164], [x - 8, -163]], [[x - 18, -148], [x - 8, -148]],
      [[x - 18, -132], [x - 8, -133]]], 1.2)
  }
  pane(-338, 41)
  p.lines([curve([[-324, -134], [-327, -146], [-333, -152]]), curve([[-319, -134], [-319, -150]]), curve([[-314, -134], [-311, -146], [-305, -151]])], 2.6, '#4f8a42')
    .shape('#e8e0cc', [[-330, -135], [-308, -135], [-311, -121], [-327, -121]], 1.7)
  // The calendar on its nail. Whoever lives here tears off a day every morning, and has stopped at this one.
  p.dot(-278, -181, 2.2).shape('#cf3a26', rect(-292, -178, 28, 40, 1), 1.9).shape(C.white, rect(-289.4, -169, 22.8, 28.6, 0.6), 1.4)
    .lines([[[-289, -139.4], [-267, -139.4]], [[-288.4, -138], [-267.6, -138]]], 0.9)
  strip(p, -248, -218, 22, 122, ['XUÂN', 'VỀ', 'ĐẦY', 'NHÀ'])
  strip(p, 141, -218, 22, 122, ['TẾT', 'ĐẾN', 'ĐỦ', 'MẶT'])
  // The jamb, and what is written on it: every New Year somebody stands here with a book on his head.
  p.shape('#b87a44', rect(-221, EAVES - 2, 12, FLOOR - EAVES + 2, 0), 2)
  for (const [i, y] of [-122, -131, -138.6, -145.4, -151].entries()) p.line([[-219.4, y], [-212.6 + (i % 2), y - 0.4]], 1.2, '#2c1a12')
    .line([[-218.4, y - 3], [-215.6 + (i % 3), y - 3.2]], 0.7, '#2c1a12')
  // A second window for the kitchen side, half behind the blanket.
  pane(196, 58)
  // Doors of planks: they have been lifted open since noon.
  for (const s of [-1, 1]) for (const i of [0, 1]) {
    const x = s * (114 - i * 17)
    p.shape(i ? '#a05c34' : '#94532e', [[x, EAVES], [x - s * 17, EAVES + 4], [x - s * 17, FLOOR - 2], [x, FLOOR]], 1.9)
    p.lines([rect(Math.min(x - s * 3.4, x - s * 13.6), -218, 10.2, 40, 0), rect(Math.min(x - s * 3.4, x - s * 13.6), -170, 10.2, 52, 0),
      rect(Math.min(x - s * 3.4, x - s * 13.6), -110, 10.2, 50, 0)].map((r) => [...r, r[0]!]), 1.1, WOODDARK)
  }
  p.shape(WOOD, rect(-120, EAVES - 2, 9, FLOOR - EAVES + 2, 0), 1.9)
  // The high threshold: it makes everybody who comes in bow.
  p.shape(WOODDARK, rect(-118, FLOOR - 13, 236, 13, 1), 2).shape(WOODDARK, rect(-212, FLOOR - 11, 94, 11, 1), 1.9)
  // The step: two rows of brick with a rounded edge, worn in the middle.
  p.shape('#c98a5a', rect(-374, FLOOR, 748, 8, 1.5), 2).shape(EARTH, rect(-370, FLOOR + 8, 740, YARD - FLOOR - 7, 0), 2)
  p.lines([[[-368, FLOOR + 17], [368, FLOOR + 17]], ...Array.from({ length: 62 }, (_, i): Pt[] => {
    const [x, k] = [-364 + Math.floor(i / 2) * 24 + (i % 2) * 12, i % 2]
    return [[x, FLOOR + 9 + k * 9], [x, FLOOR + 16 + k * 9]]
  })], 1, '#5f2b1c')
  if (!day) p.wash([[0, '#ffcf70aa'], [1, '#ffb04a44']], rect(-116, FLOOR, 232, 27, 0), [0, FLOOR], [0, YARD], 0)
    .wash([[0, '#ffcf7099'], [1, '#ffb04a33']], rect(-209, FLOOR, 89, 27, 0), [0, FLOOR], [0, YARD], 0)
  p.shape('#b8643c', rect(-52, YARD - 13, 104, 14, 1), 2).line([[-50, YARD - 6], [50, YARD - 6]], 1, '#5f2b1c')
  // Four posts on stone feet carry the eaves. The two in the middle have been polished by forty years of backs.
  for (const x of [-349, -115, 119, 349]) {
    p.shape('#7a4427', rect(x - 6.5, EAVES - 8, 13, FLOOR - EAVES + 4, 1), 2.1).line([[x - 2.6, EAVES + 8], [x - 2.6, FLOOR - 14]], 1.8, '#c98048')
    p.shape('#a89a86', [[x - 8, FLOOR - 7], [x + 8, FLOOR - 7], [x + 11, FLOOR], [x - 11, FLOOR]], 1.8)
  }
  p.shape('#7a4427', rect(-372, EAVES - 13, 744, 11, 1), 2)
  p.lines(Array.from({ length: 30 }, (_, i): Pt[] => [[-360 + i * 24.8, EAVES - 3], [-360 + i * 24.8, EAVES + 3.4]]), 4, WOODDARK)
  roof(p, day)
}

/** The roof is as high as the wall is, and heavier. Tiles like fish scales, dark with moss; somebody has replaced eleven of them this winter. */
function roof(p: Print, day: boolean): void {
  const slope: Pt[] = [[-404, EAVES - 4], [-372, RIDGE], [372, RIDGE], [404, EAVES - 4]]
  p.fill(day ? '#7d4a3a' : '#5f382c', slope, 0)
  p.inside(slope, () => {
    // Wet through, and the sky lies on it.
    p.wash(day ? [[0, '#c3bfb0aa'], [0.3, '#a58a7a55'], [0.7, '#5a322a22'], [1, '#3a201c88']] : [[0, '#2f2430dd'], [0.55, '#4a302a55'], [1, '#d8703a66']],
      slope, [0, RIDGE], [0, EAVES], 0)
    const rows = 15
    for (let r = 0; r < rows; r++) {
      const y = EAVES - 6 - r * ((EAVES - RIDGE - 8) / rows)
      const half = 404 - (r / rows) * 32
      const n = 56
      // One line per row: a chain of small bows.
      p.line(Array.from({ length: n * 3 + 1 }, (_, i): Pt => [-half + ((i + (r % 2) * 1.5) * half * 2) / (n * 3), y + [0, 3.6, 3.6][i % 3]!]), 1.15, day ? '#4a2a24' : '#2c1c1c')
    }
    const r = rng(23)
    // New tiles, still red. Old ones with moss on them.
    p.fill('#b85a38', many(Array.from({ length: 11 }, () => { const [x, k] = [-330 + r() * 640, Math.floor(r() * 12)]; return rect(x, EAVES - 14 - k * 10.6, 13, 9.4, 3) })), 0)
    p.faint(day ? 0.8 : 0.55, () => p.fill(day ? '#8b9a52' : '#66753f', many(Array.from({ length: 34 }, (): Pt[][] => {
      const [x, row] = [-380 + r() * 750, Math.floor(r() ** 1.4 * 11)]
      const y = RIDGE + 9 + row * 10.6
      return [0, 1, 2].slice(0, 1 + Math.floor(r() * 3)).map((i) => oval(x + i * 9, y + (i % 2) * 3, 5.6 + r() * 3, 2 + r() * 1.8))
    }).flat()), 0))
  })
  p.line([[-404, EAVES - 4], [-372, RIDGE]], 2.6).line([[404, EAVES - 4], [372, RIDGE]], 2.6)
  // The lowest row shows its rounded noses, and the lamp shines on them from below.
  p.fill(day ? '#9a5a46' : '#d07a48', many(Array.from({ length: 58 }, (_, i) => oval(-399 + i * 14, EAVES - 3, 6.6, 5.4, 0, Math.PI))), 0)
  p.line(Array.from({ length: 58 * 5 }, (_, i): Pt => {
    const [k, a] = [Math.floor(i / 5), ((i % 5) / 4) * Math.PI]
    return [-399 + k * 14 - Math.cos(a) * 6.8, EAVES - 3 + Math.sin(a) * 5.6]
  }), 1.6).line([[-405, EAVES - 4], [405, EAVES - 4]], 2.2)
  // The ridge: a straight bar of mortar with a square block at each end.
  p.shape('#8f7a64', rect(-376, RIDGE - 9, 752, 11, 1), 2.3).shape('#8f7a64', rect(-386, RIDGE - 20, 20, 24, 1), 2.2).shape('#8f7a64', rect(366, RIDGE - 20, 20, 24, 1), 2.2)
  p.line([[-364, RIDGE - 3], [364, RIDGE - 3]], 1, '#5c4a3c')
}

/** What you see through the doors. In the middle those who are not there any more, on the left your dinner. */
function inside(p: Print, day: boolean): void {
  // The left room: a bed of planks as wide as a door, a television on a cupboard, a wall with one framed certificate.
  p.fill(day ? '#c3ab8c' : '#e0a656', [[-209, FLOOR], [-209, FLOOR - 34], [-120, FLOOR - 34], [-120, FLOOR]], 0)
  p.shape('#a05c34', rect(-207, -128, 30, 46, 1), 1.7).shape('#2c2a34', rect(-206, -156, 28, 22, 2), 1.7)
  if (day) p.fill('#4b5a5e', rect(-203, -153.4, 22, 16.4, 1), 0).fill('#6f8284', [[-203, -153.4], [-192, -153.4], [-199, -137], [-203, -137]], 0)
  else p.fill('#9fd0f0', rect(-203, -153.4, 22, 16.4, 1), 0).fill('#e05a40', oval(-196, -143, 3.4, 5), 0).fill('#f0d060', oval(-188, -143, 3, 5), 0)
  p.shape('#fbf4e2', rect(-164, -214, 32, 22, 1), 1.5).lines([[[-158, -207], [-138, -207]], [[-155, -202], [-141, -202]]], 1, C.red)
  p.at(-6, 0, () => {
    p.shape('#8a4e2c', rect(-182, -92, 72, 7, 1), 1.9).lines([[[-172, -85], [-172, -60]], [[-122, -85], [-122, -60]]], 3.4, WOODDARK)
    // Your dinner is under the woven cover. It has been there since six.
    p.shape('#c8b48a', oval(-145, -93, 31, 4.6), 1.6)
    const dome = curve([[-172, -94], [-168, -110], [-156, -121], [-145, -124], [-134, -121], [-122, -110], [-118, -94]], false, 5)
    p.shape('#e8806a', dome, 2)
    p.inside(dome, () => p.lines([...[-164, -154, -145, -136, -126].map((x): Pt[] =>
      curve([[x + (x + 145) * 0.3, -93], [x + (x + 145) * 0.1, -108], [-145 + (x + 145) * 0.3, -123]])), curve([[-170, -101], [-145, -98], [-120, -101]]),
      curve([[-166, -110], [-145, -107], [-124, -110]])], 1.2, '#fbe3c0'))
    p.shape(C.yellow, oval(-145, -125.6, 3), 1.4)
  })
  // The middle room: the altar.
  if (day) p.fill('#a98a6a', oval(0, -150, 96, 84), 0).fill('#bb9d7a', oval(0, -158, 66, 56), 0)
  else p.fill('#ffd98c', oval(0, -150, 104, 92), 0).fill('#ffe9b4', oval(0, -160, 70, 62), 0)
  p.fill(day ? '#cdb797' : '#e0a656', [[-98, FLOOR], [-78, FLOOR - 24], [78, FLOOR - 24], [98, FLOOR]], 0)
  // A board with three gold words, a cloth with fringes.
  p.shape('#b8301f', rect(-54, -231, 108, 23, 1), 1.9).line(rect(-50.6, -228, 101.2, 17, 1), 1, '#ffd873', true).text('ĐỨC LƯU QUANG', 0, -219.2, 12, '#ffe08a')
  // Two of them in frames. They have been waiting the longest.
  for (const [x, hair] of [[-31, '#4a3d31'], [31, '#d8d2c4']] as const) {
    p.shape('#5c3220', rect(x - 11, -203, 22, 28, 1), 1.8).fill('#efe4cc', rect(x - 8, -200, 16, 22, 0), 0)
    p.fill('#6a625c', curve([[x - 7, -178], [x - 6, -185], [x, -187.4], [x + 6, -185], [x + 7, -178]], true, 3), 0).fill(hair, oval(x, -192.6, 4.8, 5), 0)
      .fill('#d8c4a4', oval(x, -191.2, 3.7, 4.2), 0)
  }
  // Dark lacquer with a little gold on it: the one thing in the house that has never been repainted.
  p.shape('#7a3524', rect(-66, -146, 132, 8, 1), 2).shape('#5c261a', rect(-60, -138, 120, 34, 0), 1.8)
    .lines([rect(-56, -134, 34, 26, 0), rect(-17, -134, 34, 26, 0), rect(22, -134, 34, 26, 0)].map((q) => [...q, q[0]!]), 1.2, '#e0a83e')
  p.shape('#7a4427', rect(-60, -104, 7, 34, 0), 1.7).shape('#7a4427', rect(53, -104, 7, 34, 0), 1.7).blossom(0, -121, 7.4, '#ffd873')
    .lines([curve([[-50, -118], [-39, -126], [-28, -118]]), curve([[28, -118], [39, -126], [50, -118]])], 1.5, '#e0a83e')
  // Incense: a bowl, three sticks, three sparks. And two candles.
  p.shape('#f4f0e4', curve([[-9, -146], [-11, -156], [0, -158], [11, -156], [9, -146]], true, 4), 1.7).line([[-9, -151], [9, -151]], 1.2, '#4a78a8')
    .lines([[[-3.4, -157], [-5.4, -176]], [[0, -157], [0, -178]], [[3.4, -157], [5.4, -176]]], 1.3, '#8a3a22')
  for (const [x, y] of [[-5.4, -177], [0, -179], [5.4, -177]] as const) p.dot(x, y, 1.7, '#ff6a2a')
  for (const x of [-20, 20]) {
    // By the fifth day the candles have burnt down to half.
    p.shape('#c23a26', day ? rect(x - 2.6, -156, 5.2, 10, 1) : rect(x - 2.6, -165, 5.2, 19, 1), 1.3)
    if (!day) p.fill('#ffb02e', curve([[x - 2.4, -167], [x, -176], [x + 2.4, -167], [x, -164.6]], true, 4), 0).fill('#fff6d0', oval(x, -167.6, 1.2, 2.2), 0)
  }
  // Five fruits: bananas like a hand, a pomelo in it, kumquats, a chilli, a Buddha's hand.
  p.shape('#c9a35c', [[-55, -150], [-27, -150], [-32, -146], [-50, -146]], 1.5)
  p.shape('#5f9a4c', curve([[-58, -163], [-55, -152], [-41, -148], [-27, -152], [-24, -163], [-29, -156], [-34, -154], [-38, -153], [-44, -153],
    [-48, -154], [-53, -156]], true, 4), 1.7).lines([[[-50, -158], [-47, -150]], [[-41, -156], [-41, -149]], [[-32, -158], [-35, -150]]], 1.1)
  p.shape('#b8c85a', oval(-41, -161, 9.4, 9), 1.7).dot(-52, -160, 2.7, '#f08a2a').dot(-30, -160, 2.7, '#f08a2a').dot(-34, -168, 2.5, '#f08a2a').dot(-48.6, -167.4, 2.4, '#e0482f')
  // A branch in the good vase.
  p.shape('#f4f0e4', curve([[38, -146], [35, -156], [41, -166], [40, -172], [50, -172], [49, -166], [55, -156], [52, -146]], true, 4), 1.7)
    .line(curve([[37, -157], [45, -154], [53, -157]]), 1.3, '#4a78a8')
  p.lines([curve([[45, -171], [43, -186], [52, -200], [70, -206]]), curve([[44, -184], [58, -190], [74, -186]]), curve([[48, -196], [46, -208], [54, -216]])], 2, BRANCH)
  const open = [[70, -207, 4], [60, -204, 3.6], [52, -200, 4], [74, -187, 3.8], [63, -190, 4], [54, -188, 3.2], [46, -207, 3.6], [54, -217, 3.8],
    [44, -194, 3], [66, -199, 2.6]] as const
  // It was in flower for five days. Three have stayed on, the others lie round the vase and on the floor.
  for (const [x, y, s] of day ? open.slice(2, 5) : open) p.shape(BLOOM, oval(x, y, s), 1.1).dot(x, y, s * 0.3, HEART)
  if (day) p.fill(FALLEN, many(Array.from({ length: 26 }, (_, i) => {
    const down = i % 3 > 0
    return oval(down ? 8 + speck(i) * 84 : 30 + speck(i) * 34, down ? FLOOR - 3 - speck(i + 9) * 17 : -147.4, 2.5, 1.3)
  })), 0)
  // Tea, a tray of betel, boxes with ribbons.
  for (const [x, c] of [[58, '#3f8a6c'], [62, '#e8b83a']] as const) p.shape(c, rect(x - 3 - (x - 58) * 0.2, x === 58 ? -156 : -162, 9, 9, 0.6), 1.2)
}

// The yard ------------------------------------------------------------------------------------------

/** For the last meal of the year, which is for others: a table under the open sky, and on it a cock who has never looked better. */
const table: Cut = {
  w: 116, h: 152,
  lamps: [{ x: 32, y: -108, r: 74, strength: 0.62, colour: '#ffcf7a', flicker: true }],
  draw(p) {
    p.fill('#5a2f22', oval(0, 1, 52, 4), 0)
    // And underneath, the hen. She has understood that nobody looks for a chicken under this table.
    p.shape('#a8623a', curve([[-19, -2], [-25, -17], [-15, -19], [-5, -15], [2, -19], [5, -28], [12, -31], [18, -26], [17, -17], [13, -7], [6, -1]], true, 5), 2)
      .line(curve([[-12, -12], [-3, -9], [4, -13]]), 1.5)
    p.shape('#d8402c', curve([[8, -30], [9, -35], [12, -32], [15, -35], [16, -29]], true, 3), 1.3).shape('#e8a62e', [[18, -27], [24, -25], [18, -23]], 1.2)
      .dot(13.4, -26.4, 3, C.white).dot(13.6, -27.4, 1.5)
    for (const x of [-42, 42]) p.shape('#7a4427', rect(x - 4, -66, 8, 66, 1), 2)
    p.shape('#cf3a26', [[-50, -72], [50, -72], [48, -34], [42, -38], [34, -32], [25, -38], [17, -32], [8, -38], [0, -32], [-8, -38], [-17, -32], [-25, -38], [-34, -32],
      [-42, -38], [-48, -34]], 2.1).line([[-48, -64], [48, -64]], 1.3, '#ffd873')
    p.blossom(0, -51, 7.6, '#ffd873').shape('#8a4e2c', rect(-53, -77, 106, 6, 1), 2.1)
    // Sticky rice the colour of sunset, two square cakes in their leaves, a bottle with a paper stopper.
    p.shape(C.white, curve([[28, -77], [31, -82], [52, -82], [55, -77]], false, 3), 1.7)
      .shape('#e8602f', curve([[31, -82], [35, -91], [42, -93.4], [49, -91], [52, -82]], false, 4), 1.9)
    p.shape('#4d7a45', rect(4, -89, 20, 12, 1), 1.9).lines([[[10.6, -89], [10.6, -77]], [[17.4, -89], [17.4, -77]], [[4, -83], [24, -83]]], 1.2, '#d9c98a')
    p.shape('#dfe8e4', [[-50, -77], [-50, -94], [-47.4, -99], [-47.4, -105], [-43.6, -105], [-43.6, -99], [-41, -94], [-41, -77]], 1.7)
      .fill('#cf3a26', rect(-48, -109, 5, 5, 0.5), 0)
    p.shape('#cf3a26', rect(24.6, -96, 4, 14, 1), 1.2).fill('#ffb02e', curve([[24.4, -98], [26.6, -106], [28.8, -98], [26.6, -95.4]], true, 4), 0)
    rooster(p, -16, -77)
  },
}
/** Boiled whole, head up, wings folded back like a fairy's. Mum went to three markets for the rose. */
function rooster(p: Print, x: number, y: number): void {
  p.at(x, y, () => {
    p.shape(C.white, curve([[-27, 0], [-31, -5], [0, -7], [31, -5], [27, 0]], true, 4), 1.8)
    // Body, breast to the right, tail stump to the left.
    p.shape('#f2b93f', curve([[-24, -7], [-29, -18], [-22, -27], [-6, -31], [6, -40], [9, -52], [17, -55], [22, -50], [21, -36], [25, -22], [19, -10], [4, -6]], true, 6), 2.3)
    p.shape('#e09e2c', curve([[-17, -24], [-3, -29], [7, -24], [5, -13], [-7, -10], [-18, -16]], true, 5), 1.8)
      .lines([curve([[-10, -23], [-1, -24], [3, -19]]), curve([[-9, -17], [-1, -17], [2, -14]])], 1.3)
    p.shape('#e09e2c', curve([[-6, -8], [0, -13], [10, -11], [15, -6]], false, 4), 1.6)
    // The head: comb, beak, one satisfied eye, the rose.
    p.shape('#d8402c', curve([[9, -52], [8, -60], [12, -58], [14, -64], [17, -59], [21, -61], [21, -53]], true, 3), 1.6)
    p.shape('#e8a62e', [[21.6, -51.6], [29, -50], [22, -47]], 1.5).shape('#d8402c', curve([[19, -46], [23, -43], [20, -39], [17, -43]], true, 3), 1.3)
    p.line(curve([[14.4, -51.6], [16.6, -50.2], [18.8, -51.6]], false, 3), 1.5)
    p.line(curve([[27, -49.6], [33, -46], [36, -38]]), 1.7, '#3f6d4a').shape('#4d7a45', curve([[33, -45], [39, -47], [41, -43], [36, -42]], true, 3), 1.2)
    p.shape('#e0301f', curve([[23, -54], [22, -62], [28, -68], [37, -67], [42, -60], [38, -52], [30, -49]], true, 5), 1.9)
    p.fill('#b81f16', oval(32.4, -60, 5.4, 4.6), 0).lines([curve([[25, -61], [28, -55], [35, -53.6]]), curve([[39.6, -60], [37, -54.6], [31, -53]]),
      curve([[27.6, -63.6], [32, -66], [37, -63]]), curve([[29.6, -60.4], [32.4, -62.4], [35.4, -60.4]])], 1.3, '#7a1510')
  })
}

/** Kumquats: fruit for the grandchildren, flowers for the children, leaves for long life, buds for luck. All four at once, or it is no gift. */
const kumquat: Cut = {
  w: 100, h: 136,
  draw(p) {
    p.fill('#5a2f22', oval(0, 1, 30, 4), 0)
    p.shape('#3f78a0', curve([[-24, -34], [-21, -12], [-14, 0], [14, 0], [21, -12], [24, -34]], false, 4), 2.2).shape('#5b93b8', rect(-28, -40, 56, 8, 2), 2)
      .line(curve([[-18, -20], [-9, -14], [0, -20], [9, -14], [18, -20]]), 1.7, C.white).line([[-13, -5], [13, -5]], 1.4, C.white)
    p.shape('#6b4a34', [[-3.4, -38], [-2.6, -58], [2.6, -58], [3.4, -38]], 1.6)
    p.shape('#2f5a3c', curve([[-35, -56], [-42, -74], [-34, -94], [-22, -112], [0, -130], [21, -112], [34, -94], [42, -74], [35, -56], [16, -48], [-16, -48]], true, 5), 2.3)
    const r = rng(31)
    p.fill('#4f8250', many(Array.from({ length: 74 }, () => {
      const h = r()
      const [x, y, a, s] = [(r() - 0.5) * 76 * (1 - h * 0.72), -52 - h * 74, r() * 3, 5 + r() * 3]
      return [[x - Math.cos(a) * s, y - Math.sin(a) * s], [x + Math.sin(a) * s * 0.4, y - Math.cos(a) * s * 0.4], [x + Math.cos(a) * s, y + Math.sin(a) * s],
        [x - Math.sin(a) * s * 0.4, y + Math.cos(a) * s * 0.4]] as Pt[]
    })), 0)
    for (let i = 0; i < 34; i++) {
      const h = r() ** 1.2
      const [x, y] = [(r() - 0.5) * 72 * (1 - h * 0.74), -53 - h * 72]
      p.shape(i % 5 ? '#f59a2c' : '#ffc24a', oval(x, y, 3.8, 4), 1.2).dot(x - 1.1, y - 1.3, 0.9, '#fff0c0')
    }
    // Red envelopes, for whoever is small enough.
    for (const [x, y] of [[-26, -78], [18, -96], [27, -66], [-6, -108]] as const) p.line([[x, y - 5], [x, y]], 1).shape('#cf3a26', rect(x - 4, y, 8, 11, 0.8), 1.3)
      .dot(x, y + 5.4, 1.7, '#ffd873')
  },
}

/** Rain from the areca palm runs down a leaf into the jar. The dipper is half a coconut; it was here before the tap, and it stays. */
export const jar: Cut = {
  w: 128, h: 104,
  draw(p) {
    p.fill('#4a2a20', oval(4, 1, 56, 4.6), 0)
    p.shape('#7a4a34', curve([[-24, -84], [-37, -66], [-41, -40], [-31, -12], [-20, 0], [20, 0], [31, -12], [41, -40], [37, -66], [24, -84]], false, 5), 2.5)
    p.fill('#a86a44', curve([[-22, -76], [-33, -54], [-33, -28], [-26, -20], [-27, -50], [-15, -78]], true, 4), 0)
      .lines([curve([[-36, -58], [0, -51], [36, -58]]), curve([[-34, -64], [0, -57], [34, -64]])], 1.5)
    p.line(curve([[-20, -42], [-12, -48], [-4, -42], [4, -48], [12, -42], [20, -48]]), 1.7, '#d9a066')
    p.shape('#94583a', oval(0, -85, 27, 6.4), 2.2).fill('#1d2c38', oval(0, -85, 22, 4.4), 0).lens(5, -84.4, 22, 1.4, '#ffd27a')
    p.shape('#5c3a22', curve([[6, -88], [10, -96], [22, -98], [33, -93], [34, -86], [20, -83]], true, 4), 2).line([[30, -94], [58, -103]], 5.6)
      .line([[30, -94], [58, -103]], 2.4, '#c9a35c')
    // A small one for salted aubergines, with a brick on its lid.
    p.shape('#8a5a3c', curve([[38, -30], [31, -18], [36, 0], [56, 0], [61, -18], [54, -30]], false, 4), 2).shape('#a57650', [[35, -30], [46, -39], [57, -30]], 1.8)
      .shape('#a5502f', rect(40, -45, 13, 7, 0.6), 1.6)
  },
}

/** Straw, bricks and patience. Black outside from thirty New Years. Tonight it is bathwater, with coriander gone to seed in it, for whoever comes in from the road. */
const pot: Cut = {
  w: 150, h: 130, under: 12,
  lamps: [{ x: 0, y: -16, r: 150, strength: 1, colour: '#ff9a3c', flicker: true }, { x: 0, y: -80, r: 90, strength: 0.4, colour: '#ffb866', flicker: true }],
  draw(p) {
    p.fill('#4a2018', oval(0, 2, 62, 6), 0).fill('#ff8a2a', oval(0, 1, 40, 4), 0).fill('#ffd04a', oval(0, 0, 24, 2.6), 0)
    // Embers, ash, two logs as thick as a leg.
    p.shape('#6b452e', [[-70, 1], [-68, -9], [-16, -12], [-14, -3]], 2).shape('#c98048', oval(-69, -4, 3.4, 5), 1.6).shape('#6b452e', [[68, 4], [67, -7], [18, -11], [15, -1]], 2)
      .shape('#c98048', oval(68, -1.6, 3.4, 5.4), 1.6)
    for (const x of [-32, 32]) p.shape('#a5502f', rect(x - 9, -12, 18, 12, 0.6), 1.9).shape('#b8603a', rect(x - 8, -23, 17, 11, 0.6), 1.9)
    p.shape('#38302e', curve([[-35, -23], [-37, -34], [-35, -88], [35, -88], [37, -34], [35, -23]], false, 2), 2.4)
    // The fire has painted its foot orange.
    p.wash([[0, '#ff9a3c00'], [1, '#ff9a3ccc']], [[-34, -58], [34, -58], [35, -24], [-35, -24]], [0, -58], [0, -24], 0)
    p.fill('#6a5a52', [[-31, -84], [-25, -84], [-27, -40], [-33, -38]], 0).lines([[[-35, -78], [35, -78]], [[-36, -52], [36, -52]]], 1.5, '#1a1210')
    p.line(curve([[-36, -70], [-46, -70], [-46, -56], [-37, -56]]), 3.4).line(curve([[36, -70], [46, -70], [46, -56], [37, -56]]), 3.4)
    // The lid does not close, because of the coriander.
    p.lines([curve([[-6, -90], [-16, -104], [-19, -120]]), curve([[0, -90], [-3, -108], [2, -124]]), curve([[6, -90], [13, -104], [13, -118]])], 2.2, '#6f9a4c')
    for (const [x, y] of [[-19, -121], [-23, -114], [-14, -116], [2, -125], [-4, -118], [7, -117], [13, -119], [18, -112], [9, -111]] as const) p.dot(x, y, 2.7, C.black)
      .dot(x, y, 1.6, '#c8d08a')
    p.at(0, -88, () => p.shape('#8a7a6e', curve([[-39, 0], [-34, -6], [0, -9], [34, -6], [39, 0]], false, 4), 2.1).shape('#a5502f', rect(12, -16, 20, 9, 0.6), 1.7), 0.05)
  },
}

/** She bought it on the pavement of Hàng Ngang in 1989, and it is brought out for one person only. The damp goes out of it over the kitchen smoke. */
const blanket: Cut = {
  w: 176, h: 112,
  lamps: [{ x: 0, y: -54, r: 110, strength: 0.6, colour: '#ffc98a' }],
  draw(p) {
    p.at(0, 96, () => peacock(p))
  },
}
function peacock(p: Print): void {
  p.line([[-82, -188], [82, -190]], 7.4).line([[-82, -188], [82, -190]], 4.2, '#b8a45c').lines([[[-70, -204], [-70, -188]], [[70, -206], [70, -189]]], 1.8, '#d9c98a')
  const cloth = [...curve([[-68, -191], [0, -193], [68, -192]], false, 6), ...curve([[70, -150], [67, -104]], false, 5),
    ...curve([[67, -103], [40, -99], [10, -104], [-22, -99], [-48, -104], [-69, -100]], false, 5), ...curve([[-69, -101], [-71, -150], [-68, -190]], false, 5)]
  p.shape('#e0486a', cloth, 2.4)
  p.inside(cloth, () => {
    p.line([[-62, -184], [62, -185], [61, -109], [-62, -108], [-62, -184]], 3, '#ffd873')
    // The peacock, all tail.
    const eye = (a: number, n: number): Pt => [8 + Math.cos(a) * n, -122 + Math.sin(a) * n * 0.94]
    p.fill('#2f8a72', curve([[4, -120], ...Array.from({ length: 9 }, (_, i): Pt => eye(Math.PI * (1.03 + i * 0.115), 60 + (i % 2) * 5)), [14, -120]], true, 4), 0)
    p.lines(Array.from({ length: 9 }, (_, i): Pt[] => [eye(Math.PI * (1.03 + i * 0.115), 14), eye(Math.PI * (1.03 + i * 0.115), 50)]), 1.4, '#8ad0a0')
    for (let i = 0; i < 9; i++) { const [x, y] = eye(Math.PI * (1.03 + i * 0.115), 52); p.fill('#ffd873', oval(x, y, 6, 6.6), 0).fill('#2a5a9a', oval(x, y + 0.6, 3.6, 4), 0) }
    for (let i = 0; i < 5; i++) { const [x, y] = eye(Math.PI * (1.14 + i * 0.18), 33); p.fill('#ffd873', oval(x, y, 4.4, 5), 0).fill('#2a5a9a', oval(x, y + 0.4, 2.5, 2.8), 0) }
    p.fill('#2a5a9a', curve([[-4, -110], [-2, -124], [6, -134], [4, -146], [9, -152], [14, -147], [14, -134], [21, -122], [20, -110]], true, 5), 0)
      .fill('#ffd873', [[4.6, -149], [-3, -146.4], [5, -144.6]], 0).dot(8, -148.6, 1.2, C.white)
    p.lines([[[9, -152], [5, -160]], [[9.6, -152], [10, -161]], [[10.4, -152], [15, -160]]], 1.2, '#2a5a9a')
    for (const [x, y, s] of [[-48, -122, 9], [54, -120, 8], [-52, -170, 7], [54, -172, 7]] as const) p.blossom(x, y, s, '#ffc0c8', x)
  })
  // Folds, and two clothes pegs.
  p.lines([curve([[-36, -190], [-38, -150], [-34, -104]]), curve([[40, -191], [42, -160], [40, -124]])], 1.6, '#a02848')
  for (const x of [-56, 54]) p.shape('#5ab4d0', rect(x - 2, -199, 4.4, 13, 0.6), 1.3)
}

/** Low, for sitting. */
const stool: Cut = {
  w: 48, h: 34,
  draw(p) {
    p.fill('#5a2f22', oval(0, 1, 21, 3), 0).lines([[[-13, -24], [-16, 0]], [[13, -24], [16, 0]]], 5.4).lines([[[-13, -24], [-16, 0]], [[13, -24], [16, 0]]], 2.6, '#a8713f')
      .line([[-14, -9], [14, -9]], 3.4)
    p.shape('#c98a4c', rect(-20, -29, 40, 6.4, 2), 2.1)
  },
}

/** One pair more than there are people in the house. The new ones, with the paper still in them, stand a little apart. */
export const slippers: Cut = {
  w: 176, h: 16,
  draw(p) {
    const pair = (x: number, colour: string, band: string, s: number, turn = 0): void => {
      for (const k of [-1, 1]) p.at(x + k * 5.6 * s, -4 + (k * turn) / 2, () => {
        p.shape(colour, curve([[-4.2, 3], [-4.8, -3], [-3.6, -8.4], [0, -10], [3.6, -8.4], [4.8, -3], [4.2, 3], [0, 4.4]], true, 4), 1.5)
          .line(curve([[-4.4, -2.4], [0, -6.4], [4.4, -2.4]]), 2.6, band)
      }, k * turn * 0.06, s)
    }
    pair(-70, '#8a4e2c', '#4a2a1c', 1.16, 1)
    pair(-44, '#5b93b8', '#fbf4e2', 0.96, -1)
    pair(-20, '#6b3f4a', '#d9a0a8', 0.86, 3)
    pair(-3, '#e8b83a', '#d8402c', 0.56, 4)
    pair(17, '#4d7a45', '#2c3f2a', 1, -2)
    // A pair you know: plastic, blue and white, like in every house in the country. And yours.
    pair(64, '#e0486a', '#fbf4e2', 1.06)
    p.shape(C.white, rect(55, -12, 6, 4, 0.5), 0.9)
  },
}

/**
 * New Year pole: so that the devils see that somebody lives here, and the dead find the right door. The lantern hangs on the side of the gate,
 * the carp close to the cane and the strip high: any further to the right or down and they would be behind the numbers while Mum counts.
 * It comes down on the seventh day, `out` or not.
 */
export const pole = (out = false): Cut => ({
  w: 238, h: 604, under: 10, sharp: 0.85,
  lamps: out ? [] : [{ x: -34, y: -412, r: 86, strength: 0.95, colour: '#ff9a5a' }],
  draw(p) {
    const cane = curve([[0, 4], [2, -140], [3, -300], [8, -440], [26, -540], [58, -582], [84, -572]], false, 8)
    p.line(cane, 8.6).line(cane, 5.2, '#a8a85c')
    p.lines([-60, -124, -188, -252, -316, -378, -436, -488].map((y): Pt[] => {
      const at = cane.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a))
      return [[at[0] - 4, at[1]], [at[0] + 4, at[1] - 0.6]]
    }), 1.7)
    // The green tuft that was left on it: it has to be able to drink.
    p.shape('#4d7a45', many([[84, -572, 0.9, 34], [84, -572, 1.5, 30], [84, -572, 0.3, 30], [78, -575, 2, 28], [70, -580, 1.1, 24], [66, -582, 2.5, 22], [62, -583, -0.4, 26],
      [54, -580, 2.9, 24], [46, -574, 2.2, 22], [88, -570, -0.3, 24]].map(([x, y, a, n]): Pt[] => {
      const [ex, ey] = [x! + Math.cos(a!) * n!, y! + Math.sin(a!) * n!]
      const [nx, ny] = [-Math.sin(a!) * 3.6, Math.cos(a!) * 3.6]
      return [[x!, y!], [(x! + ex) / 2 + nx, (y! + ey) / 2 + ny], [ex, ey], [(x! + ex) / 2 - nx, (y! + ey) / 2 - ny]]
    })), 1.2)
    // A hoop with clay clappers and little bells, a paper carp, a red strip for the year.
    p.line(oval(9, -462, 34, 7), 6.4, C.black, true).line(oval(9, -462, 34, 7), 3, '#d9b25a', true).lines([[[-25, -462], [8, -486]], [[43, -462], [10, -486]]], 1.3)
    for (const [x, n] of [[-14, 16], [-3, 22], [27, 20], [41, 15]] as const) p.line([[x, -458], [x, -458 + n]], 1.2)
      .shape('#c98a5a', curve([[x - 4, -458 + n], [x, -462 + n], [x + 4, -458 + n], [x + 3, -449 + n], [x - 3, -449 + n]], true, 3), 1.4)
    // The carp swims at the end of the longest string, where there is most wind.
    p.line(curve([[40, -561], [37, -500], [34, -430]]), 1.3)
    p.at(54, -10, () => p.shape('#e0563a', curve([[-20, -420], [-9, -410], [-10, -386], [-17, -370], [-8, -354], [-19, -360], [-30, -353], [-22, -370],
      [-30, -388], [-30, -410]], true, 4), 1.9)
      .dot(-23, -408, 2.4, C.white).dot(-23, -408, 1.2).lines([curve([[-28, -398], [-20, -394], [-11, -399]]), curve([[-28, -388], [-20, -384], [-11, -389]]),
      curve([[-25, -378], [-18, -375], [-13, -379]])], 1.2))
    p.shape('#cf3a26', [[-27, -381], [-1, -383], [-1, -277], [-14, -287], [-26, -276]], 1.7)
    ;['TỐNG', 'CỰU', 'NGHINH', 'TÂN'].forEach((w, i) => p.text(w, -14, -366 + i * 21.6, w.length > 4 ? 6.6 : 8, '#ffe08a'))
    // The lantern hangs from the hoop.
    p.line([[-25, -460], [-34, -444]], 1.3)
    p.at(-92, 12, () => {
      p.shape(out ? '#d8674a' : '#ff8a4a', curve([[46, -450], [40, -426], [46, -402], [70, -402], [76, -426], [70, -450]], true, 4), 2)
        .lines([curve([[52, -450], [48, -426], [52, -402]]), [[58, -451], [58, -401]], curve([[64, -450], [68, -426], [64, -402]])], 1.2)
        .shape('#8a2a1c', rect(47, -456, 22, 6, 1), 1.5).shape('#8a2a1c', rect(47, -402, 22, 6, 1), 1.5)
      p.lines([[[53, -396], [53, -380]], [[58, -396], [58, -376]], [[63, -396], [63, -380]]], 1.5, '#e0563a')
      if (!out) p.fill('#ffe9b0', oval(58, -424, 9, 13), 0)
    })
  },
})

/** The wall of the yard: brick with green openwork tiles, just high enough to lean on and talk. */
export const wall: Cut = {
  w: 560, h: 128,
  draw(p) {
    p.shape('#a5603c', rect(-262, -70, 524, 74, 0), 2.1)
    p.lines(Array.from({ length: 6 }, (_, i): Pt[] => [[-261, -11.6 * i], [261, -11.6 * i]]), 1, '#6f3420')
    p.lines(Array.from({ length: 6 * 22 }, (_, n): Pt[] => {
      const [i, k] = [Math.floor(n / 22), n % 22]
      const x = -256 + k * 24 + (i % 2) * 12
      return [[x, -11.6 * i], [x, -11.6 * (i + 1)]]
    }), 0.9, '#6f3420')
    for (let i = 0; i < 9; i++) {
      const x = -232 + i * 58
      p.shape('#2a2a2c', rect(x - 17, -58, 34, 34, 0.6), 1.7)
        .lines([[[x - 17, -58], [x + 17, -24]], [[x + 17, -58], [x - 17, -24]], [...oval(x, -41, 9.6), [x + 9.6, -41]]], 4.4, '#4f8a72')
    }
    p.shape('#c98a5a', rect(-268, -78, 536, 9, 1), 2)
    // Rose apple tins, a washing-powder bucket: everything here has been something else before it was a flowerpot.
    const plant = (x: number, tin: string, leaf: string, buds: string): void => {
      p.shape(tin, [[x - 9, -96], [x + 9, -96], [x + 7, -78], [x - 7, -78]], 1.8)
      p.shape(leaf, many([[-1.1, 24], [-0.55, 30], [0, 34], [0.5, 30], [1.05, 25]].map(([a, n]): Pt[] =>
        [[x - 2, -96], [x + Math.sin(a!) * n! * 0.6 - 3, -96 - Math.cos(a!) * n! * 0.6], [x + Math.sin(a!) * n!, -96 - Math.cos(a!) * n!],
        [x + Math.sin(a!) * n! * 0.6 + 3, -96 - Math.cos(a!) * n! * 0.52], [x + 2, -96]])), 1.4)
      if (buds) for (const [a, n] of [[-0.55, 31], [0, 35], [0.5, 31]] as const) p.shape(buds, oval(x + Math.sin(a) * n, -96 - Math.cos(a) * n, 4.4), 1.3)
    }
    plant(-226, '#d8b23f', '#4d7a45', '#f2c94c')
    plant(-176, '#5b93b8', '#4d7a45', '#e0486a')
    plant(-36, '#c8553a', '#5f8f5b', '')
    plant(30, '#d8b23f', '#4d7a45', '#f2c94c')
    plant(214, '#b9b09c', '#4d7a45', '#f2c94c')
    // The broom, resting. Tomorrow it may not be touched, or the luck goes out with the dust.
    p.line([[120, 0], [146, -104]], 5).line([[120, 0], [146, -104]], 2.6, '#c9a35c')
      .shape('#a88a52', curve([[129, -36], [116, -18], [104, 2], [124, 3], [138, 1], [135, -20], [134, -35]], true, 4), 1.9)
      .lines([[[127, -32], [113, 0]], [[130, -32], [123, 1]], [[132, -32], [132, 0]]], 1.1).line([[126, -31], [136, -29]], 2.6, '#c8402a')
  },
}

/** Betel needs an areca, an areca needs a yard. Seven metres of nothing, and then a head of hair. */
export const areca: Cut = {
  w: 330, h: 676, sharp: 0.62,
  draw(p) {
    for (const [x, h, lean] of [[-46, 600, -10], [40, 512, 14]] as const) {
      const trunk = curve([[x, 4], [x + lean * 0.3, -h * 0.4], [x + lean, -h + 40]], false, 8)
      p.line(trunk, 12).line(trunk, 8, '#9a927c')
      p.lines(Array.from({ length: Math.round(h / 30) }, (_, i): Pt[] => {
        const t = (i + 1) / (h / 30)
        const q = x + lean * t * t
        return [[q - 4, -t * (h - 40)], [q + 4, -t * (h - 40) + 1]]
      }), 1.4, '#5c5648')
      const [tx, ty] = [x + lean, -h + 40]
      // Feathers that go up first and think better of it. The far ones dark, the near ones light.
      const feather = (a: number, n: number, colour: string, ink: number): void => {
        const [c, s] = [Math.cos(a), Math.sin(a)]
        const rib = curve([[tx, ty - 6], [tx + c * n * 0.42, ty + s * n * 0.74 - 4], [tx + c * n * 0.82, ty + s * n * 0.78 + 14],
          [tx + c * n * 1.08, ty + s * n * 0.5 + 46]], false, 6)
        const barbs = rib.slice(2).flatMap(([u, v], k): Pt[][] => {
          const long = 34 * Math.sin(((k + 2) / (rib.length + 1)) * Math.PI) ** 0.8 + 6
          return [[[u - 1.6, v], [u + c * 7 - 2, v + long * 0.6], [u + c * 13, v + long], [u + c * 6 + 3, v + long * 0.5], [u + 1.6, v]],
            [[u - 1.6, v], [u + c * 9, v - long * 0.16], [u + c * 20, v + long * 0.1], [u + c * 10, v + 2], [u + 1.6, v + 1]]] as Pt[][]
        })
        p.fill(colour, many(barbs), 0).line(rib, ink, C.black)
      }
      for (const a of [-2.86, -2.2, -1.72, -1.2, -0.7, -0.24]) feather(a, 92, '#2f5238', 1.6)
      p.shape('#7fa04a', [[tx - 5.4, ty + 30], [tx + 5.4, ty + 30], [tx + 4, ty - 8], [tx - 4, ty - 8]], 1.8)
      for (const a of [-2.5, -1.95, -1.42, -0.95, -0.45]) feather(a, 84, '#4f8250', 1.5)
      // The nuts, in bunches: half of the village has asked for them already.
      for (const [dx, dy] of [[-8, 38], [-13, 46], [-4, 47], [5, 40], [11, 47], [2, 54], [-9, 55], [9, 56]] as const) p.shape('#d98a2b', oval(tx + dx, ty + dy, 4.6, 5.4), 1.4)
    }
  },
}

/** Bananas at the kitchen corner. One leaf is always torn by the wind; one hand of fruit is always promised to somebody. */
export const banana: Cut = {
  w: 290, h: 262, sharp: 0.7,
  draw(p) {
    const leaf = (x: number, y: number, a: number, n: number, colour: string, torn: boolean): void => {
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const rib = curve([[x, y], [x + c * n * 0.45, y + s * n * 0.62], [x + c * n * 0.86, y + s * n * 0.7 + 6], [x + c * n * 1.08, y + s * n * 0.42 + 34]], false, 5)
      const side = (k: number): Pt[] => rib.map(([u, v], i): Pt => {
        const [u1, v1] = rib[Math.min(rib.length - 1, i + 1)]!
        const [u0, v0] = rib[Math.max(0, i - 1)]!
        const d = Math.hypot(u1 - u0, v1 - v0) || 1
        const wide = 15 * Math.sin(Math.min(1, (i + 0.5) / (rib.length - 1)) * Math.PI) ** 0.6 * (torn && k > 0 && i % 5 === 3 ? 0.25 : 1)
        return [u - ((v1 - v0) / d) * wide * k, v + ((u1 - u0) / d) * wide * k]
      })
      p.shape(colour, [...side(1), ...side(-1).reverse()], 1.9).line(rib, 2.6, '#a9c07a')
    }
    for (const [x, h, s] of [[34, 122, 0.9], [-26, 150, 1]] as const) {
      p.shape('#8a9a58', [[x - 10, 2], [x - 6, -h], [x + 6, -h], [x + 10, 2]], 2)
        .lines([curve([[x - 4, -8], [x - 2, -h * 0.5], [x - 1, -h + 6]]), curve([[x + 5, -4], [x + 3, -h * 0.4], [x + 3, -h * 0.7]])], 1.3, '#5f6d3a')
      for (const [i, [a, n]] of ([[-2.9, 86], [-0.24, 88], [-2.42, 98], [-0.7, 100], [-1.9, 92], [-1.24, 94]] as const).entries()) leaf(x, -h + 4, a, n * s,
        i % 2 ? '#4d7a45' : '#639352', i === 3 || i === 0)
    }
    // The bunch, and the purple bud that goes into the salad.
    p.line(curve([[-20, -146], [-2, -140], [2, -122]]), 4.4, '#5f6d3a')
    for (const [dx, dy] of [[-7, -120], [0, -123], [8, -120], [-8, -110], [0, -112], [8, -110]] as const) p.shape('#a9b84a',
      curve([[dx - 3, dy], [dx - 4, dy + 9], [dx, dy + 13], [dx + 4, dy + 9], [dx + 3, dy]], true, 3), 1.3)
    p.line([[1, -100], [2, -90]], 2.4, '#5f6d3a').shape('#8a3a5a', curve([[2, -92], [-4, -82], [2, -70], [8, -82]], true, 4), 1.7)
  },
}

/** She sits on the ridge because the tiles over the kitchen are warm. Two pictures: one looks at the pot, one at the goat. */
export const cat = (away: boolean): Cut => ({
  w: 70, h: 46, under: 26,
  draw(p) {
    p.shape('#e8a24a', curve([[-16, 0], [-19, -14], [-10, -24], [4, -25], [13, -16], [15, 0]], true, 5), 2).line(curve([[-15, -2], [-25, 2], [-27, 14], [-21, 20]]), 5.6)
      .line(curve([[-15, -2], [-25, 2], [-27, 14], [-21, 20]]), 2.8, '#e8a24a')
    p.lines([curve([[-12, -20], [-9, -14], [-11, -8]]), curve([[-4, -24], [-2, -17], [-4, -11]])], 1.7, '#a8602a')
    const [x, y, s] = [away ? 15 : 2, -31, away ? 1 : -1]
    p.shape('#e8a24a', [[x - 9, y - 6], [x - 8.4, y - 15], [x - 2, y - 9.6]], 1.6).shape('#e8a24a', [[x + 9, y - 6], [x + 8.4, y - 15], [x + 2, y - 9.6]], 1.6)
      .shape('#e8a24a', oval(x, y, 11, 9.4), 2)
    p.dot(x - 3.4 + s * 2, y - 1, 1.7).dot(x + 4 + s * 2, y - 1, 1.7).lines([curve([[x + s * 2 - 2.4, y + 3.4], [x + s * 2, y + 4.6], [x + s * 2 + 2.6, y + 3.4]])], 1.2)
  },
})

// Who is still up -----------------------------------------------------------------------------------

/** The cakes went in at noon and come out at midnight. He has kept the fire since he was seven; tonight he has three helpers. */
const cakes = (seenYou: boolean): Cut => ({
  w: 330, h: 176, under: 10,
  lamps: [{ x: 4, y: -16, r: 190, strength: 1, colour: '#ff9a40', flicker: true }, { x: 4, y: -84, r: 120, strength: 0.4, colour: '#ffbe70', flicker: true }],
  draw(p) {
    const look = seenYou ? 0.85 : -0.75
    p.fill('#4a2a20', oval(0, 2, 150, 7), 0).fill('#ff8a2a', oval(4, 1, 42, 4.4), 0).fill('#ffd04a', oval(4, 0, 25, 2.8), 0)
    // A stack of split logs, and against it a bundle of leaves that was too much.
    for (const [x, y] of [[126, -7], [142, -7], [134, -19]] as const) p.shape('#7a5236', oval(x, y, 9, 7.4), 1.9).fill('#c99a62', oval(x, y, 5.6, 4.6), 0)
    // The drum. On its lid the smallest pot in the house, for the smallest cakes.
    p.shape('#6b452e', [[-62, 2], [-60, -8], [-14, -12], [-12, -2]], 2).shape('#6b452e', [[70, 3], [69, -8], [22, -11], [20, -1]], 2)
    for (const x of [-26, 34]) p.shape('#a5502f', rect(x - 9, -22, 18, 22, 0.6), 1.9).line([[x - 9, -11], [x + 9, -11]], 1.2)
    p.shape('#3a3230', curve([[-32, -22], [-34, -34], [-32, -94], [40, -94], [42, -34], [40, -22]], false, 2), 2.4)
    p.wash([[0, '#ff9a3c00'], [1, '#ff9a3ccc']], [[-31, -60], [39, -60], [40, -23], [-32, -23]], [0, -60], [0, -23], 0)
    p.lines([[[-33, -82], [41, -82]], [[-34, -50], [42, -50]]], 1.5, '#1a1210').shape('#8a7a6e', curve([[-37, -94], [-30, -100], [4, -104], [38, -100], [45, -94]], false, 4), 2.1)
    p.shape('#a5502f', rect(-16, -111, 20, 9, 0.6), 1.7).shape('#b9b09c', rect(12, -116, 20, 13, 1), 1.8).line([[10, -116], [34, -116]], 2.6)
    // Grandfather with his bamboo fan, on a stool he made for somebody smaller.
    p.shape('#c98a4c', rect(-118, -26, 36, 6, 2), 2).lines([[[-112, -20], [-114, 0]], [[-88, -20], [-86, 0]]], 3)
    sitter(p, { x: -98, coat: '#6b7f94', legs: '#4a4238', look: seenYou ? 0.9 : 0.4, hat: 'wool', tone: '#4a5a4a', hand: [-62, seenYou ? -92 : -44],
      mouth: seenYou ? 'smile' : 'flat', lean: 0.06 })
    const chin = seenYou ? -88 : -90
    p.shape('#f4eee0', curve([[chin - 5, -75], [chin, -73.6], [chin + 5, -75.4], [chin + 3, -64], [chin + 1, -58], [chin - 2, -65]], true, 4), 1.4)
    if (!seenYou) p.shape('#e0c080', curve([[-60, -46], [-50, -60], [-38, -58], [-34, -44], [-44, -34], [-56, -38]], true, 4), 1.9)
      .lines([[[-58, -44], [-37, -52]], [[-58, -44], [-38, -42]]], 1.1)
    // Three children: one roasts a sweet potato, one counts the minutes, one is asleep against her brother.
    sitter(p, { x: 74, coat: '#e0563a', legs: '#3b3a44', look, side: -1, hat: 'wool', tone: '#e8b83a', hand: seenYou ? [52, -78] : [58, -34], s: 0.76,
      mouth: seenYou ? 'oh' : 'smile' })
    p.line(seenYou ? [[50, -36], [28, -6]] : [[58, -34], [26, -8]], 2.6).shape('#c8506a', oval(seenYou ? 27 : 25, -7, 7, 4.4), 1.6)
    sitter(p, { x: 104, coat: '#4f8a72', legs: '#4a3d58', look: seenYou ? 0.8 : -0.2, side: -1, hat: 'hair', hand: [90, -30], s: 0.72 })
    sitter(p, { x: 122, coat: '#e8a0b0', legs: '#5a4a68', look: -0.4, side: -1, hat: 'scarf', tone: '#d8607a', hand: [112, -24], s: 0.62, shut: true, mouth: 'flat', lean: -0.16 })
  },
})

/** He has the bladder of the pig. It is the best balloon there is, and nobody else in the lane has one. */
const balloon = (up: boolean): Cut => ({
  w: 96, h: 160,
  draw(p) {
    p.fill('#33261f', oval(0, 1, 18, 3), 0)
    p.shape('#3b4a6a', [[-9, -38], [9, -38], [8, -3], [1.4, -3], [0, -22], [-1.4, -3], [-8, -3]], 2).lines([[[-8, -2], [-12, -2]], [[2, -2], [12, -2]]], 4)
    p.shape('#e8b83a', curve([[-13, -36], [-14, -58], [-7, -68], [7, -68], [14, -58], [13, -36]], true, 4), 2.2).line([[0, -66], [0, -38]], 1.3)
    p.shape('#d8402c', curve([[-9, -69], [0, -65], [9, -69], [8, -62], [-8, -62]], true, 3), 1.7)
    face(p, 0, -80, up ? 0.7 : -0.6, up ? 'oh' : 'smile', 0.94)
    p.fill(C.black, curve([[-12, -82], [-10, -93], [0, -96], [10, -93], [12, -82], [6, -89], [-6, -89]], true, 4), 0)
    const [hx, hy] = up ? [20, -98] : [24, -66]
    limb(p, curve([[10, -60], [18, -58], [hx, hy]], false, 4), 6, '#e8b83a')
    p.dot(hx, hy, 4.6).dot(hx, hy, 3, C.skin).line(curve([[hx, hy], [hx + 5, hy - 16], [hx + 2, hy - 28]]), 1.2)
    p.shape('#f0dcc8', curve([[hx + 2, hy - 27], [hx - 12, hy - 36], [hx - 12, hy - 52], [hx + 3, hy - 59], [hx + 16, hy - 50], [hx + 15, hy - 35]], true, 5), 2)
      .lines([curve([[hx - 6, hy - 50], [hx - 7, hy - 42], [hx - 3, hy - 36]]), curve([[hx + 5, hy - 55], [hx + 9, hy - 46], [hx + 6, hy - 38]])], 0.9, '#c89a8a')
  },
})

/** Two who have sat here every evening for forty years. They see who comes home, on what, and with whom; above all with whom. */
const aunties = (look: number, talk: boolean): Cut => ({
  w: 220, h: 128,
  lamps: [{ x: 6, y: -36, r: 120, strength: 0.9, colour: '#ffc26a' }],
  draw(p) {
    p.fill('#33261f', oval(0, 1, 92, 5), 0)
    p.shape('#8f8272', rect(-94, -26, 188, 10, 1.5), 2.1).shape('#74695c', rect(-82, -17, 20, 17, 1), 1.9).shape('#74695c', rect(60, -17, 20, 17, 1), 1.9)
    sitter(p, { x: -44, coat: '#8a3f5a', legs: '#2e2c34', look, hat: 'scarf', tone: '#c98a5a', hand: talk ? [-16, -80] : [-22, -44], mouth: talk ? 'talk' : 'flat' })
    sitter(p, { x: 44, coat: '#4f7a72', legs: '#2e2c34', look: look * 0.9 + 0.05, side: -1, hat: 'scarf', tone: '#6a7fa8', hand: [20, -42], mouth: talk ? 'smile' : 'flat' })
    // A storm lamp, a thermos with peonies, a bag of sunflower seeds. The ground tells how long they have been here.
    p.shape('#c9a35c', rect(-1, -31, 14, 5, 0.6), 1.5).fill('#fff0c0', oval(6, -39, 5, 7), 0).line(oval(6, -39, 5.4, 7.4), 1.5, C.black, true)
      .line(oval(6, -48, 6, 5, 0, -Math.PI), 1.4)
    p.shape('#e8dcc4', rect(-16, -30, 9, 5, 1), 1.4)
    p.fill('#d9c9a0', many(Array.from({ length: 26 }, (_, i) => {
      const [x, y] = [(speck(i) - 0.5) * 120, 1 + speck(i + 40) * 5]
      return [[x - 2.2, y], [x, y - 1.2], [x + 2.2, y], [x, y + 1.2]] as Pt[]
    })), 0)
  },
})

/** Father and son with the last branch of the market. It was too large for the motorbike, so they walk. */
const carriers = (step: boolean): Cut => ({
  w: 200, h: 134,
  lamps: [{ x: 66, y: -34, r: 74, strength: 0.95, colour: '#ffc868' }],
  draw(p) {
    // The one foot goes past the other, or they are both on the ground.
    const walk = (x: number, s: number, coat: string, legs: string): void => {
      const strides: Pt[][] = step ? [[[0, -44], [2, -22], [-3, 0]], [[1, -44], [9, -26], [1, -8]]] : [[[0, -44], [-8, -22], [-15, 0]], [[1, -44], [10, -24], [15, -1]]]
      p.at(x, step ? -2 : 0, () => {
        for (const q of strides) p.line(curve(q as unknown as Path), 9.4).line(curve(q as unknown as Path), 6.4, legs)
        p.shape(coat, curve([[-10, -40], [-11, -66], [-4, -76], [6, -76], [12, -66], [11, -40]], true, 4), 1.8)
        p.shape(C.skin, oval(3, -86, 8.6, 9.4), 1.7).dot(7, -86.6, 1.1).line(curve([[4.6, -81.6], [7.4, -80.8], [9.6, -82.4]]), 1.1)
      }, 0, s)
    }
    p.shape('#6b452e', curve([[-86, -96], [-40, -84], [0, -72], [34, -60], [33, -56], [-2, -67], [-42, -79], [-86, -92]], true, 3), 1.6)
    const twigs: Pt[][] = [[[-40, -82], [-62, -104], [-76, -124]], [[-20, -78], [-36, -104], [-40, -128]], [[-56, -87], [-80, -84], [-96, -70]],
      [[-50, -86], [-66, -68], [-78, -54]], [[-8, -74], [-16, -96], [-10, -114]], [[-70, -92], [-90, -104], [-96, -116]]].map((q) => curve(q as unknown as Path, false, 5))
    p.lines(twigs, 2, '#5c3a2a')
    const r = rng(7)
    for (const t of twigs) for (const [x, y] of t.slice(2)) for (let i = 0; i < 3; i++) p.fill(i % 2 ? '#f07a92' : '#ffb0be',
      oval(x + (r() - 0.5) * 13, y + (r() - 0.5) * 12, 2.6 + r() * 1.8), 0)
    walk(16, 1, '#5a6f8a', '#33333c')
    p.shape('#4a5a4a', curve([[9, -88], [11, -97], [19, -99], [27, -95], [28, -88]], false, 4), 1.6)
    limb(p, curve([[20, -68], [30, -58], [24, -62]], false, 3), 4.4, '#5a6f8a')
    walk(56, 0.66, '#e0563a', '#3b4a6a')
    p.shape('#e8b83a', curve([[51, -60], [52, -66], [58, -68], [64, -65], [65, -59]], false, 4), 1.5)
    limb(p, [[60, -44], [67, -40]], 3.4, '#e0563a')
    p.line([[67, -40], [67, -36]], 1.2).fill('#fff0c0', oval(67, -31, 4, 5), 0).line(oval(67, -31, 4.6, 5.6), 1.2, C.black, true)
  },
})

/** The dogs pass it on from house to house. By the time you are at the gate the last one knows what you have paid for the fridge. */
const dog = (bark: boolean): Cut => ({
  w: 96, h: 74,
  draw(p) {
    p.fill('#241c18', oval(0, 1, 30, 3), 0)
    p.line(curve([[-20, -16], [-31, -22], [-33, -36], [-25, -42]]), 7).line(curve([[-20, -16], [-31, -22], [-33, -36], [-25, -42]]), 3.6, '#d9a05a')
    p.shape('#d9a05a', curve([[-22, 0], [-25, -14], [-16, -27], [-3, -40], [10, -43], [16, -34], [15, -18], [17, 0], [10, 0], [6, -12], [-6, -2]], true, 5), 2.3)
      .line(curve([[-8, -2], [-4, -14], [-14, -21]]), 1.6)
    p.at(11, -46, () => {
      p.shape('#d9a05a', curve([[-12, 0], [-11, -11], [0, -15], [10, -11], [14, -5], [24, -3], [24, 3], [12, 6], [0, 8]], true, 5), 2.2)
      if (bark) p.shape('#7a2a20', [[12, 4], [24, -1], [23, 7], [14, 9]], 1.5).fill('#d9a05a', curve([[10, 7], [22, 9], [20, 13], [10, 12]], true, 3), 0)
        .line(curve([[10, 7], [22, 9], [20, 13], [10, 12]], true, 3), 1.6, C.black, true)
      else p.line(curve([[13, 3], [18, 3.6], [23, 2]]), 1.5)
      p.shape('#8a5a34', curve([[-8, -9], [-14, -19], [-3, -14]], true, 3), 1.8).shape('#8a5a34', curve([[2, -13], [4, -23], [9, -11]], true, 3), 1.8).dot(24, -2, 2.7)
        .dot(9, -4.4, 1.7)
    }, bark ? -0.5 : 0.04)
    p.fill('#f0e0c4', curve([[8, -30], [14, -32], [15, -20], [9, -16]], true, 3), 0)
  },
})

/** News at five, music until eleven: tonight it is Swedish. */
const speaker: Cut = {
  w: 130, h: 300, under: 6,
  draw(p) {
    p.fill('#7d776c', [[-5, 4], [-3.4, -282], [3.4, -282], [5, 4]], 0).line([[-5, 4], [-3.4, -282]], 1.5, KEY).line([[5, 4], [3.4, -282]], 1.5, KEY)
    p.lines([[[-20, -276], [20, -276]], [[-16, -262], [16, -262]]], 3, KEY)
    for (const [s, y] of [[-1, -248], [1, -236]] as const) p.shape('#b4b8bc', [[s * 4, y - 5], [s * 20, y - 7], [s * 44, y - 20], [s * 48, y], [s * 44, y + 20],
      [s * 20, y + 7], [s * 4, y + 5]], 1.5, KEY).shape('#6f757c', oval(s * 46, y, 5, 20), 1.4, KEY)
    p.lines([curve([[3, -278], [40, -262], [64, -258]]), curve([[-3, -278], [-40, -264], [-64, -262]])], 1.2, KEY)
  },
}
const notes = ({ g, time }: Live): void => {
  g.fillStyle = g.strokeStyle = seen('#c8b070')
  g.lineWidth = 2
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.22 + i / 5) % 1
    const s = i % 2 ? 1 : -1
    const [x, y] = [s * (58 + t * 74), -240 - t * 60 + Math.sin(t * 9 + i) * 8]
    g.globalAlpha = Math.sin(t * Math.PI) * 0.9
    g.beginPath()
    g.ellipse(x, y, 4.6, 3.4, -0.4, 0, 7)
    g.fill()
    g.beginPath()
    g.moveTo(x + 4, y)
    g.lineTo(x + 4, y - 17)
    g.quadraticCurveTo(x + 11, y - 14, x + 10, y - 7)
    g.stroke()
  }
}

/** Fire: three tongues inside each other, and sparks that go up and do not come back. */
const fire = (wide: number, tall: number) => ({ g, time }: Live): void => {
  for (const [colour, k] of [['#ff7a22', 1], ['#ffb02e', 0.68], ['#fff0a0', 0.36]] as const) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * wide * 0.2
      const h = tall * k * (0.62 + 0.24 * Math.sin(time * 9 + i * 2.1) + 0.16 * Math.sin(time * 17 + i * 5)) * (1 - Math.abs(i - 2) * 0.16)
      const [b, lean] = [wide * 0.17 * k, Math.sin(time * 6 + i) * 4]
      g.moveTo(x - b, 0)
      g.quadraticCurveTo(x - b * 1.1, -h * 0.5, x + lean, -h)
      g.quadraticCurveTo(x + b * 1.1, -h * 0.45, x + b, 0)
    }
    g.fill()
  }
  g.fillStyle = '#ffc060'
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.5 + i * 0.37) % 1
    g.globalAlpha = 1 - t
    g.fillRect((speck(i) - 0.5) * wide * 1.2 + Math.sin(time * 3 + i) * 5, -tall * 0.6 - t * tall * 2.6, 2.4, 2.4)
  }
  g.globalAlpha = 1
}
/** Steam and wood smoke, slow and pale, a ribbon that unrolls. */
const steam = (from: number, tall: number, strength: number) => ({ g, time }: Live): void => {
  g.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    g.beginPath()
    for (let k = 0; k <= 16; k++) {
      const t = k / 16
      const x = (i - 1) * 11 + Math.sin(t * 5 - time * 1.1 + i * 2) * (5 + t * 17) + t * t * 34
      g.lineTo(x, from - t * tall * (0.8 + i * 0.12))
    }
    const fade = g.createLinearGradient(0, from, 0, from - tall)
    const a = (v: number): string => Math.round(255 * v).toString(16).padStart(2, '0')
    fade.addColorStop(0, '#fff0d8' + a(strength))
    fade.addColorStop(0.5, '#e8e0d8' + a(strength * 0.5))
    fade.addColorStop(1, '#c8d0e0' + a(0))
    g.strokeStyle = fade
    g.lineWidth = 7 - i * 1.4
    g.stroke()
  }
}

/** Shut. Exactly the hut you would need tonight. */
const repair: Cut = {
  w: 196, h: 178,
  draw(p) {
    p.fill('#2a2420', oval(0, 1, 88, 5), 0)
    p.shape('#6f7f86', rect(-72, -132, 140, 132, 0), 2.2).lines(Array.from({ length: 15 }, (_, i): Pt[] => [[-66 + i * 9.2, -130], [-66 + i * 9.2, -2]]), 1.1, '#46545c')
    p.shape('#8a4a34', [[-86, -128], [-78, -150], [78, -146], [84, -124]], 2.2).lines([-60, -36, -12, 12, 36, 60].map((x): Pt[] => [[x * 0.96, -147], [x, -127]]), 1.2, '#4a2418')
    p.shape('#fbf4e2', rect(-58, -112, 112, 42, 1), 2).text('SỬA XE', -2, -98, 19, C.brick).text('NGHỈ TẾT · MÙNG 6', -2, -80.6, 9.6, C.black)
    p.shape(C.dark, oval(48, -24, 23), 2.4).shape('#6f7f86', oval(48, -24, 12.6), 1.9).shape(C.dark, oval(77, -19, 18), 2.2).shape('#3a4a50', oval(77, -19, 9.4), 1.7)
    p.shape('#cf3a26', curve([[-66, -32], [-68, -8], [-60, 0], [-34, 0], [-28, -8], [-30, -32]], false, 3), 2).lines([[[-60, -32], [-60, -42], [-36, -42], [-36, -32]]], 2)
    p.lines([[[-22, -66], [-22, -1]], [[24, -66], [24, -48]], [[-22, -66], [24, -66]]], 2).shape('#c9a35c', rect(10, -44, 13, 11, 1), 1.6)
      .line(curve([[12, -44], [16.5, -52], [21, -44]], false, 4), 2)
  },
}

/** Everybody has bought. What is left at nine in the evening goes for the price of the bus fare. */
const seller: Cut = {
  w: 296, h: 170,
  lamps: [{ x: -28, y: -130, r: 150, strength: 0.95, colour: '#ffd896' }],
  draw(p) {
    p.fill('#33261f', oval(0, 1, 112, 6), 0)
    // Two branches in buckets, a kumquat that lost its fruit on one side.
    const branch = (x: number, h: number, seed: number): void => {
      const r = rng(seed)
      p.shape('#5b93b8', [[x - 13, -24], [x + 13, -24], [x + 10, 0], [x - 10, 0]], 2)
      const arms = [-0.62, -0.28, 0.06, 0.4, 0.74].map((a, i): Pt[] => curve([[x, -22], [x + Math.sin(a) * h * 0.36, -22 - h * (0.42 - Math.abs(a) * 0.1)],
        [x + Math.sin(a) * h * 0.86 + (r() - 0.5) * 10, -22 - h * (0.96 - Math.abs(a) * 0.34 - i * 0.02)]], false, 6))
      p.lines(arms, 2.8, BRANCH)
      for (const arm of arms) for (const [u, v] of arm.slice(4)) for (let i = 0; i < 2; i++) {
        const [cx, cy] = [u + (r() - 0.5) * 17, v + (r() - 0.5) * 13]
        p.shape(r() < 0.7 ? BLOOM : BLOOM2, oval(cx, cy, 2.8 + r() * 1.6), 1)
      }
    }
    branch(-88, 116, 3)
    branch(98, 100, 12)
    p.line([[-52, -2], [-50, -150]], 4).line([[-52, -2], [-50, -150]], 1.8, '#c9a35c').line(curve([[-50, -148], [-34, -152], [-28, -140]]), 1.7)
      .fill('#fffbe0', oval(-28, -132, 5, 6.6), 0).line(oval(-28, -132, 5.4, 7), 1.4, C.black, true)
    p.at(56, -34, () => p.shape('#d9b982', rect(-34, -26, 68, 50, 1), 2).text(HOME.bloom === 'mai' ? (HOME.tongue === 'nam' ? 'MAI TẮC' : 'MAI QUẤT') : 'ĐÀO QUẤT', 0, -13, 13, C.black).text('XẢ HÀNG', 0, 3, 15, C.brick)
      .line([[-26, 14], [26, 13]], 1.6), -0.05)
    // He sleeps sitting up, in a rain cape the colour of a pond. Under the cape, the best branch of all: that one is not for sale.
    p.shape('#4f7fa0', curve([[-48, 0], [-46, -40], [-34, -70], [-18, -76], [-2, -68], [12, -36], [16, 0]], true, 5), 2.4)
      .lines([curve([[-34, -58], [-36, -30], [-40, -4]]), curve([[-4, -56], [2, -30], [6, -4]])], 1.5)
    face(p, -16, -85, -0.3, 'flat', 0.98, true)
    p.shape('#e8cf8e', curve([[-44, -86], [-16, -112], [12, -88], [-2, -91], [-16, -92.4], [-30, -91]], true, 5), 2.1)
      .lines([[[-16, -110], [-32, -90]], [[-16, -110], [0, -91]]], 1.1)
    p.line(curve([[-34, -58], [-46, -78], [-44, -96]]), 1.9, BRANCH).line(curve([[-41, -70], [-52, -80], [-56, -92]]), 1.5, BRANCH)
    for (const [x, y] of [[-44, -98], [-47, -86], [-40, -80], [-56, -93], [-52, -82], [-38, -92]] as const) p.shape(HOME.bloom === 'mai' ? BLOOM2 : '#ff9ab0', oval(x, y, 3.3), 1).dot(x, y, 1, HEART)
  },
}

/** A house for somebody nobody remembers. Somebody still brings a light. */
const shrine: Cut = {
  w: 90, h: 84, under: 14,
  lamps: [{ x: 0, y: -26, r: 46, strength: 0.9, colour: '#ff6a4a' }],
  draw(p) {
    p.fill(seen('#0e1a22'), curve([[-42, 6], [-30, -5], [30, -6], [42, 6]], false, 4), 0)
    p.shape('#7a6a5c', rect(-20, -44, 40, 42, 0), 1.5, KEY).fill('#5a1f16', rect(-12, -36, 24, 28, 0), 0).fill('#ff7a4a', oval(0, -22, 4, 5), 0)
      .lines([[[-5, -10], [-6, -20]], [[5, -10], [6, -20]]], 1.1, '#e8b45a')
    p.shape(seen('#2b3947'), [[-28, -43], [-20, -60], [20, -60], [28, -43]], 1.6, KEY)
    p.fill('#e08a9a', many([oval(-24, -14, 3), oval(-28, -8, 2.6), oval(25, -10, 3)]), 0)
  },
}

/** The lane behind the arch: where you learned to ride a bicycle, and where the wall still has the mark. */
const lane = {
  lamps: [{ x: 0, y: -130, r: 180, strength: 0.8, colour: '#ffc870' }, { x: 66, y: -76, r: 90, strength: 0.7, colour: '#ffd68a' },
    { x: -66, y: -84, r: 90, strength: 0.6, colour: '#ffb866' }],
  draw(p: Print): void {
    p.fill('#33425a', rect(-160, -320, 320, 322, 0), 0).fill('#4a5570',
      curve([[-160, -120], [-120, -170], [-60, -186], [0, -176], [60, -196], [130, -170], [160, -120]], false, 4), 0)
    // Two rows of houses run toward a point, the way we were taught at school.
    p.shape('#d8a862', [[-160, -238], [-46, -138], [-46, -66], [-160, 2]], 1.9).shape('#c08a4e', [[160, -226], [52, -132], [52, -66], [160, 2]], 1.9)
    p.shape(TILE, [[-160, -286], [-52, -160], [-40, -136], [-160, -226]], 1.9).shape(TILE, [[160, -270], [58, -154], [46, -130], [160, -214]], 1.9)
    p.shape('#ffe2a0', [[-138, -160], [-108, -138], [-108, -28], [-138, -10]], 1.7).shape('#ffe2a0', [[-84, -118], [-66, -106], [-66, -56], [-84, -45]], 1.4)
      .shape('#ffe2a0', [[140, -140], [112, -122], [112, -32], [140, -14]], 1.7).shape('#ffd890', [[88, -112], [72, -102], [72, -80], [88, -86]], 1.4)
    p.shape('#cf3a26', [[-104, -138], [-96, -132], [-96, -64], [-104, -60]], 1.2).shape('#cf3a26', [[108, -122], [100, -116], [100, -62], [108, -58]], 1.2)
    // The flag of the year's end, on every house, straight and clean.
    for (const [x, y, s] of [[-92, -196, 1], [98, -188, 0.94]] as const) p.line([[x, y + 36], [x + (x < 0 ? 12 : -12), y - 34]], 2.2)
      .shape('#d8301f', x < 0 ? [[x + 12, y - 34], [x + 58 * s, y - 28], [x + 56 * s, y + 2], [x + 6, y - 4]] : [[x - 12, y - 34], [x - 58 * s, y - 28],
      [x - 56 * s, y + 2], [x - 6, y - 4]], 1.6).shape('#ffd84a', Array.from({ length: 10 }, (_, i): Pt => {
      const [a, k] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 3.6 : 9]
      return [x + (x < 0 ? 33 : -33) * s + Math.cos(a) * k, y - 16 + Math.sin(a) * k]
    }), 0.6, '#d8301f')
    // The lane: bricks on edge, wet.
    p.shape('#a85c3c', [[-46, -66], [52, -66], [160, 4], [-160, 4]], 1.8)
    p.lines([...[-60, -52, -42, -28, -12].map((y): Pt[] => {
      const t = (y + 66) / 70
      return [[-46 - 114 * t, y], [52 + 108 * t, y]]
    }), ...[-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((t): Pt[] => [[3 + t * 49, -66], [t * 160, 4]])], 1.1, '#6b3420')
    p.wash([[0, '#ffd27aee'], [1, '#ffb04a22']], [[-20, -65], [26, -65], [62, 2], [-56, 2]], [0, -66], [0, 2], 0)
    p.shape('#ffe2a0', rect(-18, -122, 42, 56, 1), 1.6).shape(TILE, [[-34, -120], [-26, -142], [32, -142], [40, -120]], 1.8)
    // Somebody is running to tell them.
    p.fill(SHADOW, many([oval(6, -94, 5), curve([[1, -88], [11, -88], [12, -74], [2, -74]], true, 3), rod([4, -75], [-3, -66], 3), rod([9, -75], [14, -64], 3),
      rod([2, -86], [-6, -92], 2.4), rod([11, -86], [18, -94], 2.4)]), 0)
  },
}

/** Frogs. In the first warm rain of the year every one of them believes it is a tenor. */
export const frog = (sings: boolean): Cut => ({
  w: 52, h: 32,
  draw(p) {
    p.fill('#1b2a30', oval(0, 2, 22, 4), 0).shape('#5b7a4a', curve([[-20, 2], [-14, -4], [14, -4], [21, 2], [0, 6]], true, 4), 1.8)
    p.shape('#7fa04a', curve([[-15, -3], [-16, -12], [-6, -19], [6, -21], [14, -14], [13, -4], [0, -1]], true, 5), 2)
    if (sings) p.shape('#f0e4b8', oval(9, -7, 8.4, 7.4), 1.8)
    p.shape('#7fa04a', oval(1, -21, 4.4), 1.6).shape('#7fa04a', oval(10, -20.4, 4.4), 1.6).dot(2, -21, 1.8).dot(11, -20.6, 1.8)
    p.line(curve([[0, -12], [8, sings ? -13 : -10], [14, -13]]), 1.6).line(curve([[-15, -4], [-19, -10], [-9, -11], [-13, -2]]), 1.8)
  },
})
/** Where it was: rings, one after the other. */
const plop = ({ g, past }: Live): void => {
  g.strokeStyle = seen('#8fb0bc')
  g.lineWidth = 2
  for (let i = 0; i < 3; i++) {
    const r = past * 34 - i * 15
    if (r < 3) continue
    g.globalAlpha = Math.max(0, 0.9 - r / 90)
    g.beginPath()
    g.ellipse(20, 0, r, r * 0.26, 0, 0, 7)
    g.stroke()
  }
  g.globalAlpha = 1
}

// Ground and water ------------------------------------------------------------------------------------

/** What the water makes of it: the same, upside down, in short strokes that do not quite meet. */
const shimmer = (w: number, deep: number, parts: readonly (readonly [x: number, wide: number, from: number, to: number, colour: string, strength?: number])[]): Cut => ({
  w, h: 0, under: deep, sharp: 0.4,
  draw(p) {
    parts.forEach(([x, wide, from, to, colour, strength = 0.8], i) => {
      for (let y = from, n = 0; y < to; y += 5 + (y / deep) * 7, n++) {
        const k = speck(i * 31 + n)
        p.lens(x + (speck(i * 17 + n * 3) - 0.5) * wide * 0.2, y, wide * (0.72 + k * 0.5), 2 + (y / deep) * 3.4, colour, strength * (1 - (y / deep) * 0.55))
      }
    })
  },
})

/** Where the fields end and the banyan's own ground begins; on this side of the road, the pond; and the yard. */
export const [LANE, POND, GATEPOST] = [82.4, 90, 99.3]
/** Between these two metres there is firm ground behind the road, with the first houses on it. */
const SHORE = [47.5, 78.5] as const
const DYKES = [0.1, 0.16, 0.24, 0.35, 0.5, 0.7, 0.93] as const
const RICE = [[0.29, 1], [0.39, 0], [0.45, 1], [0.55, 0], [0.6, 1], [0.655, 0], [0.75, 1], [0.8, 0], [0.855, 1]] as const

/** The fields as they lie in this picture: whoever paints the gardens wants to know. */
let here: Field | undefined

/** Young rice in rows, standing in its own sky, and dykes as wide as one foot. */
const country = (f: Field): void => {
  here = f
  const { g, w } = f
  const k = f.m(1) / 100
  const span = (d: number): [number, number] => [f.at - w / 2 / f.m(d) - 1, Math.min(LANE, f.at + w / 2 / f.m(d) + 1)]
  const bar = (d: number, from: number, to: number, low: number, high: number): void => {
    g.rect(f.x(from, d), f.y(d) - high * d * k, f.x(to, d) - f.x(from, d), (low + high) * d * k)
  }
  g.fillStyle = seen('#101c25')
  g.beginPath()
  for (const d of DYKES) { const [a, b] = span(d); if (b > a) bar(d, a, b, 3, 6) }
  // From one dyke to the next, never in line with the one before: that is how you can tell who owns what.
  for (let i = 1; i < DYKES.length - 2; i++) {
    const [near, far] = [DYKES[i + 1]!, DYKES[i]!]
    const gap = 9 + i * 1.6
    for (let n = Math.floor(span(far)[0] / gap) - 1; n * gap < span(far)[1]; n++) {
      const at = (n + speck(n * 7 + i) * 0.5) * gap
      if (at > LANE) continue
      const [x0, x1, y0, y1] = [f.x(at, far), f.x(at + 0.2, near), f.y(far), f.y(near)]
      g.moveTo(x0 - 5 * far * k, y0)
      g.lineTo(x0 + 5 * far * k, y0)
      g.lineTo(x1 + 5 * near * k, y1)
      g.lineTo(x1 - 5 * near * k, y1)
    }
  }
  g.fill()
  g.fillStyle = seen('#2f4450')
  g.beginPath()
  for (const d of DYKES) { const [a, b] = span(d); if (b > a) bar(d, a, b, -4.4, 6) }
  g.fill()
  // The rice: below the line its shadow in the water, above it the blades.
  g.lineCap = 'round'
  for (const [colour, mine, up] of [[seen('#1a3438'), -1, -0.6], [seen('#26523f'), 0, 1], [seen('#3b6f52'), 1, 1]] as const) {
    g.strokeStyle = colour
    g.beginPath()
    for (const [d, kind] of RICE) {
      if (mine >= 0 && mine !== kind) continue
      const step = Math.max(10, 19 * k) / f.m(d) * (0.7 + d * 0.5)
      const [a, b] = span(d)
      for (let n = Math.floor(a / step); n * step < b; n++) {
        if (speck(n * 3.1 + d * 91) < 0.13) continue
        const at = (n + speck(n + d * 57) * 0.5) * step
        if (at > SHORE[0] && at < SHORE[1] && d > 0.47) continue
        const [x, y, h] = [f.x(at, d), f.y(d) + (speck(n * 5 + d) - 0.5) * 7 * d * k, (11 + speck(n * 2.3) * 9) * d * k * up]
        g.moveTo(x, y)
        g.quadraticCurveTo(x - 1.2 * d * k, y - h * 0.6, x - 5 * d * k, y - h * 0.86)
        g.moveTo(x, y)
        g.lineTo(x + 0.8 * d * k, y - h)
        g.moveTo(x, y)
        g.quadraticCurveTo(x + 1.6 * d * k, y - h * 0.6, x + 6 * d * k, y - h * 0.78)
      }
    }
    g.lineWidth = Math.max(1, 1.5 * k)
    g.stroke()
  }
}

/** Firm ground: gardens as far as the first houses go, and again from the banyan on; then bricks. Printed after the lamps have had their reflections, for soil does not shine. */
const gardens = ({ g }: Live): void => {
  if (!here) return
  const f = here
  const { w } = f
  const k = f.m(1) / 100
  const dots = (g.getTransform().e * 2) / w
  g.setTransform(dots, 0, 0, dots, 0, 0)
  const patch = (a: number, b: number, d0: number, d1: number, colour: string, light: string, glint: string): void => {
    if (f.x(b, d1) < -50 || f.x(a, d0) > w + 50) return
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i <= 24; i++) { const at = a + ((b - a) * i) / 24; g.lineTo(f.x(at, d0), f.y(d0) - (2 + speck(i + a) * 5) * k) }
    g.lineTo(f.x(b + 1.4, d1), f.y(d1))
    g.lineTo(f.x(a - 1.4, d1), f.y(d1))
    g.fill()
    // Beds of cabbage and kohlrabi, as straight as in the army. Whatever is not eaten tomorrow goes home with you.
    const s = f.x(1, 1) - f.x(0, 1)
    for (const [shade, big, dy] of [[light, 1, 0], [glint, 0.56, -2.6]] as const) {
      g.fillStyle = shade
      g.beginPath()
      for (const [row, d] of [0.545, 0.6, 0.665, 0.74, 0.83].entries()) {
        if (d < d0 + 0.03) continue
        for (let n = Math.ceil((a + 1) / 0.62); n * 0.62 < b - 1; n++) {
          // Every sixth place is a path, and some have been eaten.
          if (n % 7 === row % 2 || speck(n * 2.3 + d * 40) < 0.14) continue
          const [x, y, q] = [f.x(n * 0.62 + (row % 2) * 0.31, d), f.y(d), s * 0.1 * d * (0.8 + speck(n + d) * 0.5) * big]
          if (x < -20 || x > w + 20) continue
          g.moveTo(x + q, y + dy * d * k)
          g.ellipse(x, y + dy * d * k, q, q * 0.62, 0, 0, 7)
        }
      }
      g.fill()
    }
  }
  patch(SHORE[0], SHORE[1], 0.5, 1.02, '#4a4038', '#4a6a4a', '#7f9a68')
  patch(LANE, 150, 0.18, 1.02, '#3d3c33', '#46644a', '#76905f')
  if (f.x(GATEPOST, 0.6) > w + 200) return
  // The yard, swept until there was nothing left to sweep.
  const quad = (a: number, b: number, d0: number, d1: number): void => {
    g.moveTo(f.x(a, d0), f.y(d0))
    g.lineTo(f.x(b, d0), f.y(d0))
    g.lineTo(f.x(b, d1), f.y(d1))
    g.lineTo(f.x(a, d1), f.y(d1))
    g.closePath()
  }
  g.fillStyle = '#a4553a'
  g.beginPath()
  quad(GATEPOST, 119, 0.6, 1.01)
  g.fill()
  g.strokeStyle = '#6f3420'
  g.lineWidth = Math.max(0.8, k)
  g.beginPath()
  for (const d of [0.64, 0.69, 0.745, 0.805, 0.87, 0.94]) { g.moveTo(f.x(GATEPOST, d), f.y(d)); g.lineTo(f.x(119, d), f.y(d)) }
  for (let at = GATEPOST; at < 119; at += 0.36) { g.moveTo(f.x(at, 0.6), f.y(0.6)); g.lineTo(f.x(at, 1.01), f.y(1.01)) }
  g.stroke()
  // A bow and an arrow in lime, pointing out at the lane: devils cannot read, but they understand this.
  g.strokeStyle = '#fbf4e2'
  g.lineWidth = 4.4 * k
  g.lineJoin = 'round'
  g.beginPath()
  for (let i = 0; i <= 12; i++) {
    const a = -1.25 + (i / 12) * 2.5
    const [at, d] = [101.1 - Math.cos(a) * 0.7, 0.835 + Math.sin(a) * 0.05]
    i ? g.lineTo(f.x(at, d), f.y(d)) : g.moveTo(f.x(at, d), f.y(d))
  }
  g.closePath()
  g.moveTo(f.x(101.5, 0.835), f.y(0.835))
  g.lineTo(f.x(99.6, 0.835), f.y(0.835))
  g.moveTo(f.x(99.95, 0.812), f.y(0.812))
  g.lineTo(f.x(99.6, 0.835), f.y(0.835))
  g.lineTo(f.x(99.95, 0.858), f.y(0.858))
  g.stroke()
}

/** Grass along the fields; along the yard a wall of brick, and four steps where the vegetables are washed. */
export const shoreline = (
  grass: readonly [dark: string, light: string],
  brick: readonly [wall: string, edge: string, joint: string, moss: string, step: string, side: string],
) => (f: Field): void => {
  const { g, w, top, foot } = f
  const k = f.m(1) / 100
  const [a, b] = [f.at - w / 2 / f.m(1) - 0.5, f.at + w / 2 / f.m(1) + 0.5]
  const x = (at: number): number => f.x(at, 1)
  g.lineCap = 'round'
  for (const mine of [0, 1] as const) {
    g.strokeStyle = grass[mine]
    g.lineWidth = 1.7 * k
    g.beginPath()
    for (let n = Math.floor(a / 0.21); n * 0.21 < Math.min(b, GATEPOST - 0.2); n++) {
      if ((speck(n * 1.7) < 0.36 ? 1 : 0) !== mine || speck(n * 4.1) < 0.2) continue
      const [px, py, h] = [x(n * 0.21 + speck(n) * 0.12), top + (foot - top) * (0.34 + speck(n * 2.7) * 0.62), (7 + speck(n * 3.3) * 9) * k]
      g.moveTo(px - 2 * k, py)
      g.quadraticCurveTo(px - 3 * k, py - h * 0.6, px - 6 * k, py - h * 0.8)
      g.moveTo(px, py)
      g.lineTo(px + k, py - h)
      g.moveTo(px + 2 * k, py)
      g.quadraticCurveTo(px + 3 * k, py - h * 0.6, px + 7 * k, py - h * 0.7)
    }
    g.stroke()
  }
  if (b < GATEPOST) return
  const from = Math.max(x(GATEPOST), -10)
  g.fillStyle = brick[0]
  g.fillRect(from, top, w + 20 - from, foot - top)
  g.fillStyle = brick[1]
  g.fillRect(from, top, w + 20 - from, 6 * k)
  g.strokeStyle = brick[2]
  g.lineWidth = k
  g.beginPath()
  for (let row = 0; row < 3; row++) {
    const y = top + (7 + row * 9.4) * k
    g.moveTo(from, y)
    g.lineTo(w + 10, y)
    for (let n = Math.ceil(Math.max(a, GATEPOST) / 0.24); n * 0.24 < b; n++) { const px = x(n * 0.24 + (row % 2) * 0.12); g.moveTo(px, y); g.lineTo(px, y + 9.4 * k) }
  }
  g.stroke()
  g.fillStyle = brick[3]
  g.beginPath()
  for (let n = Math.floor(a / 0.3); n * 0.3 < b; n++) if (n * 0.3 > GATEPOST && speck(n * 9.1) > 0.45) g.ellipse(x(n * 0.3), foot - 1.5 * k, (6 + speck(n) * 9) * k,
    (2 + speck(n * 3) * 3.4) * k, 0, 0, 7)
  g.fill()
  for (let i = 0; i < 4; i++) {
    g.fillStyle = brick[4 + (i % 2)]!
    g.fillRect(x(100.05 - i * 0.07), top + i * 8.6 * k, (1 + i * 0.14) * f.m(1), 8.8 * k)
  }
}

const shore = shoreline([seen('#33604a'), seen('#54906a')], ['#8a4630', '#c08058', '#4f2417', '#5f7044', '#a8745a', '#8f5c44'])

/** This side of the road: rice again, larger, and from the lane on the village pond, where nothing grows but light. */
const NEARROWS = [1.37, 1.5, 1.66, 1.86, 2.1, 2.4, 2.76, 3.2] as const
const paddy = (f: Field): void => {
  const { g, w, foot, time } = f
  const k = f.m(1) / 100
  const reach = (d: number): [number, number] => [f.at - w / 2 / f.m(d) - 1, f.at + w / 2 / f.m(d) + 1]
  g.lineCap = 'round'
  for (const [colour, mine, up, a] of [[seen('#13262e'), -1, -0.46, 0.5], [seen('#1f4a3a'), 0, 1, 1], [seen('#3a6f52'), 1, 1, 1]] as const) {
    g.strokeStyle = colour
    g.globalAlpha = a
    for (const [row, d] of NEARROWS.entries()) {
      if (f.y(d) > foot + 60 * k) break
      const [from, to] = reach(d)
      const [step, s] = [0.36, k * (0.86 + (d - 1.3) * 0.42)]
      g.lineWidth = Math.max(1.1, 1.8 * s)
      g.beginPath()
      for (let n = Math.floor(from / step); n * step < Math.min(to, POND - 0.7); n++) {
        const kind = speck(n * 3.7 + row * 19)
        if (kind < 0.13 || (n * step > POND - 9 && kind < (n * step - POND + 9) * 0.1) || (mine >= 0 && (kind < 0.46 ? 1 : 0) !== mine)) continue
        const x = f.x((n + (speck(n + row * 57) - 0.5) * 0.34) * step, d)
        const y = f.y(d) + (speck(n * 5 + row) - 0.5) * 8 * s
        const [h, sway] = [(15 + speck(n * 2.3 + row) * 13) * s * up, Math.sin(time * 0.8 + n * 0.7 + row) * 1.2 * s]
        for (const [i, lean] of [-9, -3.4, 1.6, 8].entries()) {
          g.moveTo(x + (i - 1.5) * 1.3 * s, y)
          g.quadraticCurveTo(x + lean * 0.35 * s, y - h * 0.62, x + lean * s + sway, y - h * (i % 3 ? 1 : 0.72))
        }
      }
      g.stroke()
    }
  }
  // Rings where the drizzle meets the water, and on the pond the leaves of some water spinach.
  g.globalAlpha = 0.55
  g.strokeStyle = seen('#6f93a2')
  g.lineWidth = Math.max(0.9, 1.2 * k)
  g.beginPath()
  for (let i = 0; i < 16; i++) {
    const [turn, t] = [Math.floor(time * 0.55 + i * 0.37), (time * 0.55 + i * 0.37) % 1]
    const [x, d] = [speck(i * 3 + turn * 7.7) * w, 1.36 + speck(i + turn * 3.3) * 1.5]
    const r = (2 + t * 15) * k * (0.6 + d * 0.3)
    if (t > 0.72 || f.y(d) > foot) continue
    g.moveTo(x + r, f.y(d))
    g.ellipse(x, f.y(d), r, r * 0.24, 0, 0, 7)
  }
  g.stroke()
  g.globalAlpha = 1
  if (reach(1.3)[1] < POND) return
  g.fillStyle = seen('#2c5f48')
  g.beginPath()
  for (let n = 0; n < 60; n++) {
    const [at, d] = [POND + 1 + speck(n * 1.3) * 28, 1.34 + speck(n * 7.7) ** 2 * 1.7]
    // Clear water in front of the door, for the fireworks.
    if (at > 104.6 && at < 112.6) continue
    const [x, y, s] = [f.x(at, d), f.y(d), (5 + speck(n * 2.1) * 6) * k * (0.7 + d * 0.3)]
    if (x < -30 || x > w + 30) continue
    g.moveTo(x, y)
    g.ellipse(x, y, s, s * 0.32, 0, 0.3, 6.1)
  }
  g.fill()
}

// -------------------------------------------------------------------------------------------------

export const land: Land = {
  light: {
    sky: [[0, seen('#090f1e')], [0.52, seen('#15233a')], [0.8, seen('#223552')], [1, HOR]],
    haze: HOR,
    tint: TINT,
    coat: '#d4d8ee',
    dark: 1,
    // Around Hà Nội it drizzles at Tết. In Cần Thơ it has not rained since November.
    rain: HOME.tongue === 'nam' ? 0 : 0.4,
  },
  cuts: {
    far1: horizon(1700, 62, 3, seen('#33475a'), 0.62, 0.5), far2: horizon(1700, 104, 11, seen('#1f3144'), 1, 0.52), lights,
    dyke, post, net, shrine, farmer1: farmer(false), farmer2: farmer(true),
    bamboo1: clump(300, 5), bamboo2: clump(236, 19, -1),
    rider: { w: 40, h: 36, lamps: [{ x: 22, y: -13, r: 46, strength: 0.95, colour: '#fff0c0' }], draw(p) { p.at(0, 0, () => { hooded(p) }, 0, 0.2) } },
    old: { w: 306, h: 146, under: 16, sharp: 0.88, draw: oldHouse },
    oldLit: { w: 240, h: 90, under: 50, lamps: [{ x: -72, y: -40, r: 82, strength: 1, colour: WARM }, { x: -12, y: -26, r: 46, strength: 0.6, colour: WARM }], draw: oldHouseLit },
    tube: { w: 216, h: 318, under: 16, sharp: 0.85, draw: tube },
    tubeLit: {
      w: 116, h: 240, under: 66,
      lamps: [
        { x: 0, y: -128, r: 84, strength: 1, colour: WARM }, { x: 0, y: -206, r: 76, strength: 0.9, colour: '#ffd890' }, { x: 0, y: -72, r: 60, strength: 0.6, colour: '#ffb0a0' },
      ],
      draw: tubeLit,
    },
    upstairs,
    flat: { w: 320, h: 174, under: 16, draw: flatHouse },
    flatLit: {
      w: 220, h: 96, under: 58,
      lamps: [{ x: -76, y: -58, r: 84, strength: 1, colour: WARM }, { x: -8, y: -44, r: 76, strength: 0.95, colour: '#ffd890' }],
      draw: flatHouseLit,
    },
    dinh: {
      w: 572, h: 192, under: 80, sharp: 0.85,
      lamps: [{ x: -72, y: -36, r: 74, strength: 0.85 }, { x: 0, y: -38, r: 86, strength: 1 }, { x: 72, y: -36, r: 74, strength: 0.85 }],
      draw: dinh,
    },
    torch: { w: 2, h: 2, lamps: [{ x: 0, y: 0, r: 40, strength: 0.42, colour: '#fff0d0' }], draw() {} },
    speaker, carry1: carriers(false), carry2: carriers(true),
    repair, seller,
    dog1: dog(false), dog2: dog(true),
    cakes1: cakes(false), cakes2: cakes(true), boy1: balloon(false), boy2: balloon(true),
    banyan: { w: 830, h: 612, sharp: 0.66, lamps: [{ x: 84, y: -20, r: 60, strength: 0.8, colour: '#ff7a50' }], draw: banyan },
    aunt1: aunties(-0.9, false), aunt2: aunties(0.1, true), aunt3: aunties(0.95, false),
    alley: { ...alley(), sharp: 0.84 }, chalk, bulbs1: bulbs(0), bulbs2: bulbs(1),
    hamlet1: hamlet(4, [[-292, 104, 62], [-176, 88, 54], [-54, 126, 72], [96, 46, 104, 2], [186, 96, 58], [296, 112, 66]],
      [[-120, 186], [-98, 162], [250, 166]], [-286, -196, 22, 142, 288]),
    hamlet2: hamlet(27, [[-300, 118, 70], [-190, 84, 52], [-84, 42, 92, 2], [30, 108, 64], [150, 92, 56], [276, 128, 74]],
      [[-236, 170], [-22, 188], [2, 160], [214, 152]], [-290, -142, 84, 196, 292]),
    cot1: cot(112, 66, 1, 7), cot2: cot(44, 98, 2, 31), pane,
    gate: {
      w: 690, h: 524, sharp: 0.92,
      lamps: [
        ...lane.lamps, { x: 0, y: -262, r: 230, strength: 1, colour: '#ffd08a' }, { x: 200, y: -262, r: 250, strength: 1, colour: '#ffd696' },
        { x: 0, y: -400, r: 210, strength: 0.6, colour: '#ffc27a' }, { x: -206, y: -190, r: 170, strength: 0.55, colour: '#ffc27a' },
      ],
      draw(p) {
        lane.draw(p)
        gate(p)
      },
    },
    house: {
      w: 824, h: 424, under: 12, sharp: 0.92,
      lamps: [
        { x: 0, y: -140, r: 270, strength: 0.86, colour: '#ffd9a0' }, { x: -165, y: -140, r: 200, strength: 0.72, colour: '#ffcf8a' },
        { x: -300, y: -150, r: 190, strength: 0.66, colour: '#ffc680' }, { x: 215, y: -150, r: 200, strength: 0.66, colour: '#ffc680' },
        { x: 330, y: -130, r: 150, strength: 0.4, colour: '#ffb870' }, { x: -30, y: -14, r: 250, strength: 0.5, colour: '#ffb866' },
      ],
      draw: house,
    },
    table, kumquat, jar, pot, blanket, stool, slippers, pole: pole(), wall: { ...wall, sharp: 0.9 }, areca, banana, cat1: cat(false), cat2: cat(true),
    frog1: frog(false), frog2: frog(true),
    water: shimmer(900, 330, [
      [0, 820, 6, 60, '#7a4430', 0.5], [0, 800, 176, 320, '#2c2028', 0.7],
      [-317, 40, 74, 150, '#ffc870'], [-164, 86, 44, 176, '#ffd27a', 0.9], [0, 214, 40, 178, '#ffd88a', 0.95], [225, 56, 74, 150, '#ffc870'],
      [275, 70, 20, 96, '#ff8a3a'], [0, 60, 90, 160, '#fff0c0', 0.8], [-45, 60, 60, 100, '#cf3a26', 0.5],
    ]),
    gateWater: shimmer(620, 330, [[-196, 118, 14, 300, '#9a7248', 0.62], [196, 118, 14, 300, '#a87c4c', 0.7], [0, 500, 200, 300, '#8a6440', 0.5],
      [0, 120, 30, 190, '#ffc870', 0.55], [200, 50, 130, 200, '#ffe2a8', 0.9]]),
  },
  plain: { wash: [[0, seen('#34485a')], [0.3, seen('#243a4c')], [1, seen('#152733')]], marks: 'none', ink: seen('#2d4354'), paint: country, glitter: 0.9 },
  bank: { deep: 34, wash: [[0, seen('#223a30')], [1, seen('#121f1b')]], marks: 'none', ink: seen('#3f6a4c'), paint: shore, line: KEY },
  near: { wash: [[0, seen('#2c4656')], [0.4, seen('#1a2f3e')], [1, seen('#0a131e')]], marks: 'none', ink: seen('#2f6a4c'), paint: paddy, mirror: 0.55, glitter: 0.95, level: true },
  road: { tar: seen('#5c4a44'), edge: seen('#33262a'), line: seen('#5c4a44') },
  lay({ put, live, row, r }) {
    live(50, 0.0001, sky, { rides: 1 })
    live(50, 0.19, gardens, { rides: 1 })
    for (const i of [-1, 0, 1]) {
      put('far1', 50, 0.02, { dx: i * 17 + 4, flip: i === 0 })
      put('far2', 50, 0.05, { dx: i * 17 })
    }

    // A lamp shines through whatever stands in front of it. So every far window goes out for exactly as long as a hut, a trunk, the gate or a roof is passing,
    // and for good when the village itself comes in between.
    const solid = [
      [80.7, 0.27, 11.7], [15.8, 0.9, 1], [53.6, 0.7, 1.2], [61.6, 0.62, 0.8], [69.6, 0.78, 1.3], [74.5, 0.42, 2], [85.8, 0.86, 0.85], [92.4, 1, 3.4], [108.85, 1, 4.15],
    ] as const
    const glow = (cut: string, at: number, depth: number, look: Look = {}): void => {
      const hidden = solid.filter(([, d]) => d > depth).map(([m, d, wide]) => [-wide, wide].map((s) => (m * d - at * depth + s) / (d - depth) - at) as [number, number])
      let from = -999
      for (const [a, b] of hidden.sort((p, q) => p[0] - q[0])) {
        if (a > from) put(cut, at, depth, { ...look, when: [from, a] })
        from = Math.max(from, b)
      }
      put(cut, at, depth, { ...look, when: [from, 999] })
    }
    row(-300, 430, 40, 90, (at) => { glow('lights', at, 0.021, { size: 0.62, up: 0.09 + r() * 0.05, flip: r() < 0.5 }) })
    row(-120, 250, 13, 30, (at) => { glow('lights', at, 0.051, { up: 0.12 + r() * 0.07, flip: r() < 0.5 }) })

    for (const at of [52, 68, 84, 101]) live(at, 0.262, breath)

    // The dyke, and on it a light that is as fast as you: somebody else who is late. Later you lose her behind the bamboo.
    for (const i of [-1, 0]) put('dyke', 20, 0.2, { dx: i * 12.4 + 0.8 })
    for (let at = -30; at < 50; at += 10.3) glow('post', at, 0.2001)
    put('rider', 20, 0.205, { rides: 1.06, across: 0.14, up: 0.04, when: [-16, 26] })
    for (const [at, cut, d] of [[3, 'bamboo2', 0.34], [13, 'bamboo1', 0.44], [30, 'bamboo2', 0.4], [46, 'bamboo1', 0.46]] as const) put(cut, at, d)
    put('bamboo2', 80.8, 0.52, { size: 0.66 })
    put('net', 26, 0.4)
    put('shrine', 34, 0.5)
    // On a wide page he comes out from behind the shrine: a torch shines through whatever is in front of it, so he waits there until he can be seen.
    put('farmer1', 41.5, 0.35, { rides: 0.12, turns: ['farmer2'], every: 0.5, when: [-19.5, 99] })
    put('repair', 15.8, 0.9)
    put('seller', 39.4, 0.9)

    // One window after the other.
    const lit = [-5.2, 99] as const
    put('old', 53.6, 0.7, { calls: [0, -72, -66] })
    put('oldLit', 53.6, 0.7, { when: lit })
    put('tube', 61.6, 0.62, { calls: [1, 0, -234] })
    put('tubeLit', 61.6, 0.62, { when: lit })
    put('flat', 69.6, 0.78, { calls: [2, -76, -90] })
    put('flatLit', 69.6, 0.78, { when: lit })
    put('dinh', 74.5, 0.42, { when: [-99, 21] })
    // The light on its flag goes out behind the banyan, where nobody can see it go.
    put('torch', 74.5, 0.42, { dx: 2.46, up: 1.58, when: [-99, 11] })
    row(45.6, 124, 2.8, 5.4, (at) => {
      const [tall, depth, size, flip] = [r() < 0.24, 0.27 + r() * 0.09, 0.88 + r() * 0.3, r() < 0.5]
      put(tall ? 'cot2' : 'cot1', at, depth, { size, flip })
      glow('pane', at, depth + 0.0001, { size, up: size * (tall ? 0.8 : 0.2) })
    })
    for (const [at, cut, d] of [[49, 'hamlet1', 0.27], [57.5, 'hamlet2', 0.3], [66, 'hamlet1', 0.28], [83, 'hamlet2', 0.27], [92, 'hamlet1', 0.31], [101, 'hamlet2', 0.33],
      [112, 'hamlet1', 0.3]] as const) put(cut, at, d)
    put('speaker', 64.8, 0.8)
    live(64.8, 0.8, notes)
    put('carry1', 61, 0.55, { rides: 0.25, turns: ['carry2'], every: 0.4 })
    for (const at of [57.4, 63.4, 67.4, 83.2]) {
      put('dog1', at, 0.92, { when: [-99, -2.4] })
      put('dog1', at, 0.92, { when: [-2.4, 99], turns: ['dog2'], every: 0.22 })
    }
    put('cakes1', 71.8, 0.92, { when: [-99, -0.4] })
    put('cakes2', 71.8, 0.92, { when: [-0.4, 99] })
    live(71.84, 0.921, fire(46, 26))
    live(71.84, 0.922, steam(-108, 110, 0.4))
    put('boy1', 74.1, 0.94, { when: [-99, -1] })
    put('boy2', 74.1, 0.94, { when: [-1, 99] })

    // The end of the lane.
    put('banyan', 85.8, 0.86)
    put('aunt1', 88.1, 0.95, { when: [-99, 0.2] })
    put('aunt2', 88.1, 0.95, { when: [0.2, 2.6] })
    put('aunt3', 88.1, 0.95, { when: [2.6, 99] })
    put('gate', 92.4, 1, { size: 0.97 })
    put('gateWater', 92.4, 1.29, { rides: 0.1376 })
    put('alley', 97.3, 0.88)
    put('chalk', 97.32, 0.8801)
    put('bulbs1', 98.3, 0.8801, { turns: ['bulbs2'], every: 0.8, up: 1.92 })

    // Home.
    put('alley', 117.4, 0.88, { flip: true })
    put('tube', 112.9, 0.6, { flip: true, up: 0.95 })
    put('upstairs', 112.9, 0.6, { flip: true, up: 2.75 })
    put('areca', 104.3, 0.861)
    put('areca', 113.9, 0.861, { flip: true })
    put('banana', 113.7, 0.88)
    put('banana', 100, 0.862, { flip: true, size: 0.9 })
    put('wall', 102.1, 0.875)
    put('pole', 101, 0.96)
    put('jar', 103.75, 0.97)
    put('house', 108.85, 1)
    put('cat1', 106.5, 1, { up: 4.02, turns: ['cat2'], every: 3.4 })
    put('kumquat', 109.72, 1)
    put('table', 108.4, 1)
    put('slippers', 107.2, 1, { up: 0.05 })
    put('blanket', 111.6, 1, { up: 0.96 })
    put('stool', 110.5, 1)
    put('pot', 111.6, 1)
    live(111.6, 1, fire(44, 24))
    live(111.6, 1, steam(-92, 170, 0.5))
    put('water', 108.85, 1.29, { rides: 0.1376 })

    for (const at of [8, 19.5, 31, 43.6, 57, 66, 79.4, 86, 96.8, 102.6, 107]) {
      put('frog1', at, 1.34, { when: [-99, 0.7], turns: ['frog2'], every: 0.7 })
      live(at, 1.34, plop, { when: [0.7, 4] })
    }
    row(4, 80, 9, 16, (at) => { put('bamboo2', at, 0.12, { size: 0.36 + r() * 0.12, dx: r() * 3, flip: r() < 0.5, alpha: 0.6 }) })
  },
}
