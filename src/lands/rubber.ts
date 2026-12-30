import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, streakTile, unmix, type Path, type Print, type Pt } from '../art/ink.ts'
import { leafy } from '../art/nature.ts'
import { rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Đồng Nai, 27 Chạp by the calendar of the trees: rubber drops all its leaves just before Tết, red and gold, and stands there in rows
 * somebody drew with a ruler. Ride past and the rows open and shut like a fan. Then they stop, and there is one mountain, with a hat on.
 */
const TINT = '#fff0d4'
/** What to paint to see it like that in this light. */
const as = (seen: string): string => unmix(seen, TINT)
const HAZE = '#fff1c0'
const KEY = as('#43200f')

/**
 * The plantation. Trees stand three metres apart, in rows that are all the same distance from each other and do not run quite square to the
 * road. That is all there is to it, and it is what everybody remembers. Row 0 stands at the road.
 */
const APART = 3
const SKEW = 0.88
const depthOf = (row: number): number => 1 / (1.12 + row * 0.6)
/** Where a tree stands, in metres of road. */
const stands = (tree: number, row: number): number => tree * APART + row * SKEW
/** The first trees of the first block and its last, and the first of the next. Between them somebody has planted new ones. */
const [FIRST, LAST, NEXT, END] = [-5, 9, 15, 22]
const BLOCKS = [[FIRST, LAST], [NEXT, END]] as const
const grown = (tree: number): boolean => BLOCKS.some(([a, b]) => tree >= a && tree <= b)
/** Where the leaves begin over a row, in picture metres above the horizon. */
const roofOf = (depth: number): number => 0.5 + depth * 3.7
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

type Spray = readonly [x: number, y: number, long: number, turn: number]
/**
 * Rubber leaves: three narrow leaflets at the end of one long stalk. Once they have turned they hang there like a hand that has given up:
 * `limp` 1 is a leaf on its twig, 0 one that lies on the ground. Any number of them in one path, which costs the printer as little as one.
 */
const sprays = (spots: readonly Spray[], slim = 0.1, limp = 0, open = 0.6): Pt[] => {
  const out: Pt[] = []
  for (const [x, y, s, a] of spots) {
    const [sx, sy, thin] = [Math.sin(a), Math.cos(a), Math.max(0.45, s * 0.02)]
    // Where the stalk ends and the hand begins.
    const [kx, ky] = [x + sx * s * 0.62, y + sy * s * 0.62]
    out.push([x, y], [kx + sy * thin, ky - sx * thin])
    for (const [turn, long] of [[open, 0.86], [0, 1], [-open, 0.86]] as const) {
      const from = a + turn
      const to = from * (1 - limp * 0.62) - turn * 0.2
      const [ax, ay, bx, by] = [Math.sin(from) * s * long * 0.5, Math.cos(from) * s * long * 0.5, Math.sin(to) * s * long * 0.5, Math.cos(to) * s * long * 0.5]
      const [mx, my, nx, ny] = [kx + ax, ky + ay, ((ay + by) / (s * long)) * slim * s * long, (-(ax + bx) / (s * long)) * slim * s * long]
      out.push([kx + ax * 0.5 + nx * 0.7, ky + ay * 0.5 + ny * 0.7], [mx + nx, my + ny], [mx + bx * 0.5 + nx * 0.68, my + by * 0.5 + ny * 0.68], [mx + bx, my + by],
        [mx + bx * 0.5 - nx * 0.68, my + by * 0.5 - ny * 0.68], [mx - nx, my - ny], [kx + ax * 0.5 - nx * 0.7, ky + ay * 0.5 - ny * 0.7], [kx, ky])
    }
    out.push([kx - sy * thin, ky + sx * thin], [x, y])
  }
  // Back the way we came, so that nothing between the leaves is filled in.
  for (let i = spots.length - 1; i > 0; i--) out.push([spots[i - 1]![0], spots[i - 1]![1]])
  return out
}

/** One by itself and near enough for an outline: (x, y) is its middle, `turn` 0 hangs from its stalk, Math.PI stands on it. */
const loose = (p: Print, colour: string, x: number, y: number, s: number, turn: number): void => {
  const [dx, dy] = [Math.sin(turn) * s, Math.cos(turn) * s]
  const [kx, ky] = [x - dx * 0.12, y - dy * 0.12]
  p.line([[x - dx * 0.95, y - dy * 0.95], [kx, ky]], 1.5, KEY)
  for (const [open, long] of [[-0.82, 0.88], [0.82, 0.88], [0, 1]] as const) p.shape(colour, singles([[kx, ky, s * long, turn + open]], 0.17), 1.2)
}

/** On the ground most of them have come apart. Single leaflets, again in one path. */
const singles = (spots: readonly Spray[], slim = 0.13): Pt[] => {
  const out: Pt[] = []
  for (const [x, y, s, a] of spots) {
    const [dx, dy] = [Math.sin(a) * s, Math.cos(a) * s]
    // None of them lies quite flat.
    const bow = Math.sin(a * 7 + x) * 0.09
    const at = (q: number, side: number): Pt => [x + dx * q + dy * (side * slim + bow * Math.sin(q * Math.PI)), y + dy * q - dx * (side * slim + bow * Math.sin(q * Math.PI))]
    out.push(at(0, 0), at(0.24, 0.72), at(0.5, 1), at(0.78, 0.66), at(1, 0), at(0.78, -0.66), at(0.5, -1), at(0.24, -0.72), at(0, 0))
  }
  for (let i = spots.length - 1; i > 0; i--) out.push([spots[i - 1]![0], spots[i - 1]![1]])
  return out
}

/**
 * Núi Chứa Chan: nothing else for fifty kilometres. A long animal of a mountain, lying down, with a flat back and one shoulder lower than the
 * other. Nobody shall take it for the one in Japan: it is green to the top, and what lies on it is not snow but this morning's cloud.
 */
const BACK: Pt[] = curve([[-520, 0], [-478, -18], [-424, -40], [-366, -54], [-312, -62], [-268, -78], [-226, -106], [-184, -132], [-140, -152], [-96, -166], [-52, -179], [-14, -186],
  [22, -184], [54, -176], [88, -170], [122, -158], [156, -138], [190, -114], [226, -98], [272, -92], [322, -88], [368, -72], [410, -44], [452, -18], [500, 0]], false, 4)
/** Where the morning ends and the shade begins, down from the top like an S. */
const EDGE: readonly Pt[] = curve([[22, -184], [38, -166], [70, -146], [74, -122], [56, -100], [78, -78], [128, -60], [136, -40], [122, -20], [150, 0]], false, 4)
const LIT: Pt[] = [...BACK.filter(([x]) => x < 22), ...EDGE]
/** The low shoulder has a sunny side of its own. */
const SHOULDER: Pt[] = curve([[212, -103], [272, -93], [320, -88], [306, -72], [330, -52], [308, -32], [326, -8], [236, -4], [250, -30], [222, -54], [236, -78]], true, 4)
/** What the rain has cut: one long valley down the front, and one behind the left shoulder. */
const FOLDS: readonly Pt[][] = ([[[-64, -150], [-84, -118], [-80, -92], [-112, -62], [-118, -30], [-92, -26], [-76, -58], [-44, -88], [-46, -118]],
  [[-238, -96], [-262, -70], [-252, -48], [-286, -22], [-250, -20], [-226, -44], [-222, -70]]] as Pt[][]).map((q) => curve(q, true, 4))
/** The cloud that comes to sit on it on winter mornings, flat as a plate and a little askew. Its underside is as cool as the shade it throws. */
const PLATE: Pt[] = curve([[-232, -131], [-214, -138], [-172, -145], [-132, -149], [-100, -159], [-62, -163], [-26, -156], [18, -154], [62, -160], [98, -169], [138, -170], [172, -161], [214, -157],
  [252, -154], [268, -149], [244, -143], [180, -136], [96, -130], [0, -125], [-100, -122], [-184, -123], [-222, -126]], true, 5)
const UNDER: Pt[] = curve([[-232, -131], [-170, -134], [-90, -133], [10, -135], [110, -141], [190, -147], [268, -149], [244, -143], [180, -136], [96, -130], [0, -125], [-100, -122],
  [-184, -123], [-222, -126]], true, 5)
const GLOOM: Pt[] = curve([[-250, -136], [-90, -138], [20, -138], [120, -142], [250, -146], [222, -122], [168, -112], [116, -113], [52, -101], [-8, -108], [-60, -98], [-128, -104], [-184, -96], [-250, -106]], true, 4)
/** It frays where the sun has got at it, and to the right a second plate floats by itself, thinner. */
const WISPS = [[366, -162, 138, 7], [-268, -120, 74, 3.6], [216, -180, 84, 4], [-122, -175, 58, 3]] as const
/** Whoever is young in Saigon has slept up there once, to see the sun come up over the cloud. Two tents, and one who cannot get over it. */
const CAMP: readonly (readonly [colour: string, paths: readonly Path[]])[] = [
  ['#e98a3c', [[[-61, -174.5], [-57, -181], [-49.5, -187], [-42, -184], [-37.4, -179.5]]]], ['#b04c26', [[[-49.5, -187], [-42, -184], [-37.4, -179.5], [-44, -178]], [[-54, -176.5], [-50.6, -183], [-48.6, -177.6]]]],
  ['#4d9db4', [[[-31, -181.5], [-27, -187.6], [-20, -193], [-13, -190], [-8.4, -184.6]]]], ['#2a6783', [[[-20, -193], [-13, -190], [-8.4, -184.6], [-14.6, -183.8]], [[-24.4, -182.6], [-21, -188.6], [-19, -183.2]]]],
  ['#4a3a30', [[[10, -184], [10.7, -190], [14.3, -190], [15, -183.6], [13.2, -183.6], [12.6, -187.6], [11.8, -183.8]], oval(12.6, -199.2, 1.9)]],
  ['#c8402a', [[[10.2, -189.2], [9.9, -195], [5.4, -200.8], [6.7, -202], [11.4, -197.2], [13.8, -197.2], [18.6, -202.2], [19.9, -201], [15.4, -195], [14.9, -189.2]]]],
]
/** The pagoda halfway up, among its trees, and the cable car to it. Before Tết everybody comes to ask for something. */
const PAGODA: readonly (readonly [colour: string, paths: readonly Path[]])[] = [
  ['#6b935f', [leafy(-172, -74, 13, 9, 7), leafy(-128, -75, 14, 10, 7)]],
  ['#f3e0a8', [[[-162, -70], [-162, -79], [-138, -79], [-138, -70]], [[-156, -82], [-156, -88], [-144, -88], [-144, -82]]]],
  ['#b04a2c', [[[-170, -77.4], [-168, -79], [-159, -84.6], [-141, -84.6], [-132, -79], [-130, -77.4]], [[-162.6, -86.4], [-161, -87.6], [-154, -93], [-146, -93], [-139, -87.6], [-137.4, -86.4]]]],
  ['#6f4a34', [[[-152.6, -70], [-152.6, -76.4], [-147.4, -76.4], [-147.4, -70]]]],
  ['#7fa566', [leafy(-160, -66, 11, 6, 6), leafy(-138, -66, 12, 6, 6)]],
]
const ROPE = [[-352, -30], [-166, -76]] as const
let combed: CanvasPattern | null = null
/** The crown of one far tree, half a metre either way. */
const CROWN: Pt[] = leafy(0, 0, 50, 50, 9).filter((_, i) => i % 3 !== 1)
/** Two years old and two storeys of leaves, seen from far away. */
const TUFT: Pt[] = [[-1.6, 0], [-1.4, -30], [-19, -27], [-13, -42], [-3, -50], [-2, -58], [-16, -56], [-10, -72], [0, -82], [10, -72], [16, -56], [2, -58], [3, -50], [14, -41],
  [19, -27], [1.4, -30], [1.6, 0]]
const smooth = (t: number): number => {
  const k = Math.max(0, Math.min(1, t))
  return k * k * (3 - 2 * k)
}

/** Everything too far away to touch: the mountain, and row behind row of trees, painted afresh as you ride because the gaps are the picture. */
function far(f: Field): void {
  const { g, w, top, at } = f
  const scale = f.m(1)
  // A centimetre of the picture, in pixels.
  const cm = Math.min(top / 4.4, w / 5) / 100
  // Where all the rows meet: on every page a little to the right of the bike.
  const meet = w / 2 + (SKEW / 0.6) * scale
  const trace = (path: Path, x: number, y: number, s = cm): void => {
    path.forEach(([a, b], i) => (i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)))
    g.closePath()
  }
  const x = meet + (33 - at) * 0.03 * scale
  const flat = (path: Path, colour: string, foot = colour): void => {
    const brush = g.createLinearGradient(0, top - 112 * cm, 0, top)
    brush.addColorStop(0, as(colour))
    brush.addColorStop(0.45, as(blend(colour, foot, 0.3)))
    brush.addColorStop(1, as(foot))
    g.fillStyle = brush
    g.beginPath()
    trace(path, x, top)
    g.fill()
  }
  const print = (colour: string, paths: readonly Path[]): void => {
    g.fillStyle = as(colour)
    g.beginPath()
    for (const q of paths) trace(q, x, top)
    g.fill()
  }
  flat(BACK, '#5c8a68', HAZE)
  flat(SHOULDER, '#76a06c', HAZE)
  flat(LIT, '#93b06a', HAZE)
  for (const q of FOLDS) flat(q, '#7aa069', HAZE)
  // What the cloud covers lies in its shade, on the mountain and nowhere else.
  g.save()
  g.beginPath()
  trace(BACK, x, top)
  g.clip()
  g.globalAlpha = 0.5
  flat(GLOOM, '#4d7d66')
  g.restore()
  // The rows of the brush, as in the sky behind it.
  g.globalAlpha = 0.42
  g.fillStyle = combed ??= g.createPattern(streakTile(), 'repeat')!
  g.beginPath()
  trace(BACK, x, top)
  g.fill()
  g.globalAlpha = 1
  for (const [colour, paths] of PAGODA) print(colour, paths)
  const [[ax, ay], [bx, by]] = ROPE
  const rope = (t: number): Pt => [x + (ax + (bx - ax) * t) * cm, top + (ay + (by - ay) * t + Math.sin(t * Math.PI) * 7) * cm]
  g.strokeStyle = as('#5f7f58')
  g.lineWidth = Math.max(0.6, cm * 0.8)
  g.beginPath()
  for (let i = 0; i <= 12; i++) g.lineTo(...rope(i / 12))
  g.stroke()
  g.fillStyle = as('#d5502f')
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const [rx, ry] = rope((i / 6 + f.time * 0.006) % 1)
    g.rect(rx - 1.9 * cm, ry + 1.4 * cm, 3.8 * cm, 4 * cm)
  }
  g.fill()
  for (const [colour, paths] of CAMP) print(colour, paths)
  flat(PLATE, '#f3f6f4')
  flat(UNDER, '#b9cbd0')
  for (const [colour, down, less] of [['#b9cbd0', 1.6, 0.94], ['#f3f6f4', 0, 1]] as const) {
    g.fillStyle = as(colour)
    g.beginPath()
    for (const [a, b, long, high] of WISPS) {
      const [mx, my, half] = [x + a * cm, top + (b + down) * cm, (long * less * cm) / 2]
      g.moveTo(mx - half, my)
      g.quadraticCurveTo(mx, my - high * 2 * cm, mx + half, my)
      g.quadraticCurveTo(mx, my + high * cm, mx - half, my)
    }
    g.fill()
  }
  // Hố Nai, and the hedges it stands behind.
  const [px, py] = [f.x(41, 0.17), f.y(0.17)]
  if (px - 380 * cm < w) for (const [colour, paths] of PARISH) {
    g.beginPath()
    for (const q of paths) trace(q, px, py)
    g.fillStyle = colour
    g.fill()
  }

  for (let row = 13; row >= 3; row--) {
    const d = depthOf(row)
    const t = (row - 3) / 10
    const reach = w / 2 / (d * scale)
    const [foot, roof] = [f.y(d), top - roofOf(d) * cm * 100]
    const thick = Math.max(0.9, 21.4 * d * cm)
    const seen = (k: number): boolean => Math.abs(stands(k, row) - at) < reach + 1.5
    // Toward the end of the plantation the far rows thin out, and what was behind them all the time comes forward.
    const left = row > 3 ? 1 - smooth((at - 25.5 + (row - 4) * 0.5) / 3.4) : 1
    // Between the blocks, and later everywhere, stand the young ones.
    g.beginPath()
    for (let k = FIRST; k <= END; k++) if (seen(k) && (left < 1 || !grown(k)))
      trace(TUFT, f.x(stands(k, row), d), foot, 0.0135 * scale * d * (0.85 + hash(k + row * 9) * 0.3) * (w > 600 ? 0.8 : 1))
    g.globalAlpha = row > 3 ? 1 - left * 0.4 : 1
    g.fillStyle = as(blend('#7d9a4e', '#d9c980', t * 0.9))
    g.fill()
    if (left <= 0) continue
    g.globalAlpha = left
    // The trunks of one row.
    g.beginPath()
    for (const [a, b] of row > 3 ? BLOCKS.slice(0, 1) : BLOCKS) for (let k = a; k <= b; k++) if (seen(k)) {
      const tx = f.x(stands(k, row), d)
      const lean = (hash(k * 7 + row * 31) - 0.5) * thick * 1.6
      g.moveTo(tx - thick * 0.66, foot)
      g.lineTo(tx - thick * 0.42 + lean, roof - 40 * cm)
      g.lineTo(tx + thick * 0.42 + lean, roof - 40 * cm)
      g.lineTo(tx + thick * 0.66, foot)
    }
    g.fillStyle = as(blend('#935c3b', '#f3cd84', Math.min(1, 0.08 + t)))
    g.fill()
    if (row === 3) continue
    // And the leaves over it, as ragged as they are. Where the rows end you see that each tree has a crown of its own.
    const high = (roofOf(depthOf(row - 1)) - roofOf(d) + 0.62) * cm * 100
    // On a wide page as many leaves again, for there they are nearer to the eye.
    const leaf = w > 600 ? 0.21 : 0.3
    const step = leaf / d
    const [lo, hi] = [stands(FIRST, row) - 1.5, stands(LAST, row) - 1]
    const [n0, n1] = [Math.ceil(Math.max(at - reach - step, lo) / step), Math.floor(Math.min(at + reach + step, hi) / step)]
    g.beginPath()
    if (n1 > n0) {
      g.moveTo(f.x(n0 * step, d), roof - high)
      for (let n = n0; n <= n1; n++) {
        const q = hash(n * 1.7 + row * 57)
        const lx = f.x(n * step, d)
        const s = leaf * scale
        const y = roof + (hash(n * 3.1 + row) - 0.6) * 26 * cm
        g.lineTo(lx, y - 9 * cm)
        g.quadraticCurveTo(lx + s * 0.02, y + (4 + q * 12) * cm, lx + s * (0.12 + q * 0.12), y + (13 + q * 20) * cm)
        g.quadraticCurveTo(lx + s * 0.38, y + (2 + q * 10) * cm, lx + s * 0.38, y - 7 * cm)
        g.lineTo(lx + s * 0.54, y - 8 * cm)
        g.quadraticCurveTo(lx + s * 0.56, y + 3 * cm, lx + s * (0.68 + q * 0.1), y + (8 + q * 13) * cm)
        g.quadraticCurveTo(lx + s * 0.9, y + 2 * cm, lx + s * 0.88, y - 8 * cm)
        g.lineTo(lx + s, y - 9 * cm)
      }
      g.lineTo(f.x(n1 * step + step, d), roof - high)
      g.closePath()
    }
    for (let k = LAST - 3; k <= LAST; k++) if (seen(k)) for (const up of [0.2, 0.7]) {
      const q = hash(k * 5.3 + row * 17 + up)
      trace(CROWN, f.x(stands(k, row), d) + (q - 0.5) * 24 * cm, roof - high * (up + q * 0.14), cm * (0.86 + q * 0.3))
    }
    g.fillStyle = as(blend('#de7833', '#f9dc94', Math.min(1, 0.04 + t * 1.05)))
    g.fill()
  }
  g.globalAlpha = 1
  // Between one crown and the next it is dark up there, not blue.
  const [d1, ceiling] = [depthOf(1), top - (roofOf(depthOf(1)) + 0.25) * cm * 100]
  const gloom = g.createLinearGradient(0, 0, 0, ceiling)
  ;['#571c0d', '#6b2410', '#8a3114'].forEach((c, i) => gloom.addColorStop(i / 2, as(c)))
  g.fillStyle = gloom
  for (const [a, b] of [[FIRST - 9, LAST - 0.8], [NEXT + 0.8, END + 9]] as const) g.fillRect(f.x(stands(a, 1), d1), 0, f.x(stands(b, 1), d1) - f.x(stands(a, 1), d1), ceiling)
  floor(f)
}

/** What lies on the ground on the far side: the long shadows of the morning, pools of sun, and everything that has come down since Sunday. */
function floor(f: Field): void {
  const { g, w, at } = f
  const scale = f.m(1)
  // The sun is behind us on the left: shadows run away from us and to the right, all of them to one point on the horizon.
  g.beginPath()
  for (let row = 0; row <= 4; row++) for (const [a, b] of BLOCKS) for (let k = Math.max(a, -3); k <= b; k++) {
    const [x, z] = [stands(k, row), 1.12 + row * 0.6]
    if (Math.abs(x - at) > w / 2 / (scale / z) + 4) continue
    const [d0, d1] = [1 / z, 1 / (z + 0.86)]
    const [y0, y1] = [f.y(d0) - (row ? 0 : 0.14 * scale), f.y(d1)]
    g.moveTo(f.x(x - 0.13, d0), y0)
    g.lineTo(f.x(x + 0.15, d0), y0)
    g.lineTo(f.x(x + 3.62, d1), y1)
    g.lineTo(f.x(x + 3.38, d1), y1)
  }
  g.fillStyle = as('#a63d1f') + '58'
  g.fill()
  const lines = [0.24, 0.32, 0.42, 0.53, 0.65, 0.78, 0.9]
  const strew = (colour: string, mine: number, size: number): void => {
    g.beginPath()
    lines.forEach((d, i) => {
      const cell = 0.36 / d
      for (let n = Math.floor((at - w / 2 / (d * scale)) / cell); n <= (at + w / 2 / (d * scale)) / cell; n++) {
        const q = hash(n * 2.3 + i * 41)
        if (Math.floor(q * 5) !== mine) continue
        const [x, y] = [f.x((n + hash(n + i * 7)) * cell, d), f.y(d + (hash(n * 1.9 + i) - 0.5) * 0.1)]
        const s = size * d * (0.7 + hash(n * 5 + i) * 0.7)
        const lean = (hash(n * 3 + i) - 0.5) * s * 0.7
        g.moveTo(x - s, y + lean * 0.5)
        g.quadraticCurveTo(x - s * 0.1, y - s * 0.42 - lean * 0.2, x + s, y - lean * 0.5)
        g.quadraticCurveTo(x + s * 0.1, y + s * 0.34, x - s, y + lean * 0.5)
      }
    })
    g.fillStyle = as(colour)
    g.fill()
  }
  const s = 2.6 + scale * 0.036
  strew('#ffcf78', 0, s)
  strew('#b23a1b', 1, s)
  strew('#f0933a', 2, s * 1.1)
  strew('#d9541f', 3, s)
}

/** One tree of the first row: grey bark with lichen on it, a slanting cut that runs down to the right, a collar against the rain, and a bowl with nothing in it. */
function trunk(p: Print, seed: number, fork: number): void {
  const r = rng(seed)
  const [bark, dark, rough] = [as('#a56f4c'), as('#6b3b27'), as('#87543a')]
  const [f, top] = [-fork, -1014]
  // Two limbs in a narrow V that are lost in the leaves, and sometimes a third behind them.
  if (seed % 2) {
    const third = [...curve([[-5, f + 10], [2, f - 200], [16, top]], false, 6), ...curve([[23, top], [10, f - 200], [6, f + 10]], false, 6)]
    p.fill(dark, third, 0).line(third, 1.6, C.black)
  }
  const left = curve([[-20, 3], [-14.5, -16], [-12.5, -70], [-12, -190], [-12, f + 90], [-14, f + 24], [-20, f - 60], [-34, f - 260], [-64, top]], false, 7)
  const inner = curve([[-55, top], [-25, f - 260], [-9, f - 70], [0, f - 4], [11, f - 74], [31, f - 280], [60, top]], false, 7)
  const right = curve([[70, top], [41, f - 270], [23, f - 60], [15, f + 24], [12.5, f + 90], [12, -190], [13, -70], [15.5, -16], [22, 3]], false, 7)
  const all = [...left, ...inner, ...right]
  p.fill(bark, all, 0)
  p.inside(all, () => {
    p.fill(dark, [...curve([[3, 8], [0, -40], [5, -90], [1, -150], [5, -230], [0, f + 60], [5, f + 4], [2, f - 8]], false, 5),
      ...curve([[17, f - 70], [38, f - 280], [66, top]], false, 5), [90, top], [90, 8]], 0)
    p.fill(dark, [...curve([[-10, f - 50], [-24, f - 250], [-58, top]], false, 5), [-40, top], [4, f - 40]], 0)
    // The feet are red with the earth of the place.
    p.wash([[0, as('#a8431f') + '00'], [1, as('#a8431f')]], [[-30, -52], [30, -52], [30, 6], [-30, 6]], undefined, undefined, 0)
    for (let i = 0; i < 11; i++) {
      const [x, y, s] = [-9 + r() * 13, -30 - r() * (fork - 40), 2.4 + r() * 4]
      if (y > -106 || y < -190) p.fill(as(i % 3 ? '#dcb990' : '#c9a07a'), leafy(x, y, s, s * 1.5, 7), 0)
    }
    // Where it has been tapped the bark has grown back smooth.
    p.fill(as('#cd9263'), [[-13, -168], [14, -156], [14, -113], [-13, -136]], 0).fill(as('#a8663f'), [[4, -168], [14, -162], [14, -113], [3, -122]], 0)
  })
  for (let i = 0; i < 8; i++) {
    const y = -24 - i * ((fork - 40) / 8) - r() * 10
    if (y < -180 || y > -102) p.line(curve([[-10 + r() * 5, y], [-3 + r() * 6, y - 2.4], [3 + r() * 7, y - 1]], false, 3), 1.2, rough)
  }
  p.line(left, 2.1).line(right, 2.5).line(inner, 2)
  // Downhill to the right, always, and a thumb's width further down each week. A ring of wire holds the bowl.
  p.line([[-13, -137], [13, -113]], 4.4, as('#ffe3bd')).line([[-13, -134], [13, -110]], 1.5)
  p.line(curve([[-12, -98], [0, -93], [16, -98]]), 1.3)
  p.shape(C.dark, curve([[10, -108], [28, -104], [26, -94], [18, -89.5], [11, -94]], true, 4), 1.6).line(curve([[11, -107.6], [19, -104.6], [27, -104]]), 1.4, as('#9a867a'))
  // Clear plastic, tied with string.
  p.shape(as('#ecdcc2'), curve([[-13, -171], [0, -168], [13, -171], [17, -160], [20, -149], [13, -145], [7, -150], [0, -145.5], [-7, -150], [-13, -146],
    [-20, -151], [-17, -161]], true, 3), 1.5)
  p.fill(as('#c9ae90'), [[6, -168], [12, -170], [18, -150], [12, -146], [7, -150]], 0).line([[-6, -167], [-8, -152]], 1, as('#b99b7d'))
    .line([[5, -167], [7, -152]], 1, as('#a98a6e'))
  p.line(curve([[-13.5, -168.5], [0, -165], [13.5, -168.5]]), 1.6)
}

const treeA: Cut = { w: 150, h: 1010, under: 6, sharp: 0.7, draw: (p) => trunk(p, 3, 318) }
const treeB: Cut = { w: 150, h: 1010, under: 6, sharp: 0.7, draw: (p) => trunk(p, 8, 366) }

/** The rows behind: the same tree again, with less and less to it. */
function slender(p: Print, h: number, thick: number, cut: number, bark: string, dark: string, line: number, seed: number): void {
  const r = rng(seed)
  const t = thick / 2
  const fork = h * 0.66
  const lean = (r() - 0.5) * thick
  for (const s of [-1, 1]) {
    const all: Pt[] = [...curve([[-t * 0.7, -fork + thick], [s * thick * 1.1 - t * 0.5, -h * 0.78], [s * thick * 2.4 + lean, -h]], false, 5),
      ...curve([[s * thick * 2.4 + lean, -h], [s * thick * 1.1 + t * 0.5, -h * 0.78], [t * 0.7, -fork + thick]], false, 5)]
    p.fill(s < 0 ? bark : dark, all, 0)
  }
  const all = curve([[-t * 1.4, 2], [-t, -thick], [-t * 0.92, -h * 0.4], [-t, -fork], [t, -fork], [t * 0.92, -h * 0.4], [t, -thick], [t * 1.5, 2]], true, 4)
  p.fill(bark, all, 0)
  p.inside(all, () => {
    p.fill(dark, [[t * 0.2, 4], [t * 0.05, -h * 0.2], [t * 0.35, -h * 0.4], [t * 0.1, -fork - 9], [t * 3, -fork - 9], [t * 3, 4]], 0)
    for (let i = 0; i < 5; i++) p.fill(as('#dcb486'), oval(-t * 0.5 + r() * t * 0.6, -h * (0.05 + r() * 0.5), t * 0.3, t * 0.55), 0)
  })
  p.line(curve([[t * 1.5, 2], [t, -thick], [t * 0.92, -h * 0.4], [t, -fork]], false, 4), line, KEY)
  p.line([[-t, -cut - thick * 0.75], [t, -cut]], line * 1.7, as('#fff3da'))
  p.fill(KEY, curve([[t * 0.5, -cut + 1], [t * 2, -cut + 2], [t * 1.8, -cut + thick * 0.62], [t * 0.8, -cut + thick * 0.62]], true, 3), 0)
}
const tree1: Cut = { w: 80, h: 400, under: 5, sharp: 0.9, draw: (p) => slender(p, 400, 12.5, 58, as('#a5683f'), as('#77442b'), 1.4, 4) }
const tree2: Cut = { w: 62, h: 312, under: 4, sharp: 0.9, draw: (p) => slender(p, 312, 9.2, 43, as('#b77a4a'), as('#8f5835'), 1.2, 9) }

/** So many leaves somewhere in a strip `w` wide, thinning out toward its ends. */
const strewn = (r: () => number, n: number, w: number, lo: number, hi: number, long: number): Spray[] =>
  Array.from({ length: n }, () => [(r() - 0.5) * w * 0.98, lo + r() * (hi - lo) - long * 0.5, long * (0.7 + r() * 0.6), (r() - 0.5) * 1.5])

/** A length of the roof of leaves over a row, round at both ends. `tones` from its shade to the leaves the sun has found. */
function canopy(p: Print, w: number, h: number, tones: readonly [string, string, string, string], leaf: number, seed: number): void {
  const r = rng(seed)
  const n = Math.round(w / 48)
  const clumps = (tone: string, lo: number, hi: number, s: number): void => {
    for (let i = 0; i < n; i++) {
      const [rx, ry] = [s * (1.1 + r() * 0.3), s * (0.62 + r() * 0.18)]
      const x = -w / 2 + rx + (i / (n - 1)) * (w - rx * 2) + (r() - 0.5) * 26
      p.fill(tone, leafy(x, -h * (lo + r() * (hi - lo)), rx, ry, 11), 0)
    }
  }
  clumps(tones[0], 0.28, 0.56, h * 0.27)
  clumps(tones[1], 0.84, 0.94, h * 0.3)
  clumps(tones[1], 0.56, 0.82, h * 0.27)
  p.fill(tones[0], sprays(strewn(r, Math.round(w / 9), w, -h * 0.5, -h * 0.1, leaf * 1.1), 0.082, 1), 0)
  p.fill(tones[1], sprays(strewn(r, Math.round(w / 8), w, -h * 0.98, -h * 0.22, leaf), 0.082, 1), 0)
  p.fill(tones[2], sprays(strewn(r, Math.round(w / 9), w, -h * 1.02, -h * 0.28, leaf), 0.082, 1), 0)
  p.fill(tones[3], sprays(strewn(r, Math.round(w / 26), w, -h * 0.9, -h * 0.2, leaf * 0.86), 0.082, 1), 0)
}
const leaves3: Cut = { w: 620, h: 156, under: 14, sharp: 0.7, draw: (p) => canopy(p, 610, 130, [as('#d9742f'), as('#e58a3b'), as('#f0a24b'), as('#ffcf78')], 17, 5) }
const leaves2: Cut = { w: 640, h: 178, under: 16, sharp: 0.7, draw: (p) => canopy(p, 630, 150, [as('#bb5321'), as('#cf672a'), as('#df7d34'), as('#ffb85a')], 21, 12) }
const leaves1: Cut = { w: 680, h: 216, under: 20, sharp: 0.7, draw: (p) => canopy(p, 670, 182, [as('#8f3315'), as('#a8421b'), as('#c2571f'), as('#f59a3e')], 26, 21) }

const roof: Cut = {
  // What the first row holds over the road, so thick that the morning has to look for a way in.
  w: 900, h: 4, under: 220, sharp: 0.6,
  draw(p) {
    const r = rng(77)
    const w = 880
    const tones = ['#571c0d', '#6b2410', '#7f2d13', '#9c3d18', '#c2541f', '#f39a3c'].map(as)
    const lump = (tone: number, n: number, lo: number, hi: number, s: number): void => {
      for (let i = 0; i < n; i++) p.fill(tones[tone]!, leafy(-w / 2 + s + ((i + 0.5) / n) * (w - s * 2) + (r() - 0.5) * 24, lo + r() * (hi - lo), s * (1.1 + r() * 0.3),
        s * (0.62 + r() * 0.2), 11), 0)
    }
    lump(2, 20, 118, 152, 40)
    lump(1, 18, 60, 108, 52)
    p.wash([[0, tones[0]!], [1, tones[1]!]], curve([[-w / 2 + 6, -30], [-w / 2 + 14, 30], [-w / 2 + 40, 74], [0, 86], [w / 2 - 40, 74], [w / 2 - 14, 30], [w / 2 - 6, -30]],
      false, 6), undefined, undefined, 0.2)
    p.fill(tones[2]!, sprays(strewn(r, 96, w, 6, 150, 30), 0.082, 1), 0).fill(tones[2]!, sprays(strewn(r, 74, w, 120, 176, 32), 0.082, 1), 0)
    p.fill(tones[3]!, sprays(strewn(r, 92, w, 90, 176, 30), 0.082, 1), 0)
    p.fill(tones[4]!, sprays(strewn(r, 58, w, 112, 184, 28), 0.082, 1), 0)
    p.fill(tones[5]!, sprays(strewn(r, 18, w, 120, 184, 25), 0.082, 1), 0)
    // Where the wood ends it ends in leaves too.
    for (const [tone, n] of [[1, 15], [2, 13], [3, 8]] as const) for (const side of [-1, 1])
      p.fill(tones[tone]!, sprays(strewn(r, n, 74, -8, 118, 31).map(([x, y, s, a]): Spray => [side * (w / 2 - 40) + x, y, s, a]), 0.082, 1), 0)
  },
}

/** The next generation, two years old, on the very same spots. The young do not drop their leaves for anybody. */
const young: Cut = {
  w: 48, h: 66, under: 4,
  draw(p) {
    p.line([[5, 2], [4.4, -36]], 1.8, as('#c79a5c'))
    p.line(curve([[0, 2], [1, -28], [-0.6, -60]], false, 4), 2.4, as('#7d6238'))
    // Leaves come in storeys, one for each time it has rained enough.
    for (const [y, wide] of [[-27, 19], [-46, 17], [-61, 12]] as const) {
      p.fill(as('#6c8b45'), sprays([-1.5, -0.8, 0.7, 1.4].map((q): Spray => [0, y - 2, wide * 0.82, q]), 0.15, 1), 0)
      p.fill(as('#9db457'), sprays([-1.75, -0.35, 1.1].map((q): Spray => [0, y - 4, wide * 0.72, q]), 0.15, 1), 0)
      p.fill(as('#c9cc70'), sprays([[0, y - 4, wide * 0.6, -1.2]], 0.15, 1), 0)
    }
  },
}

const slats: Cut = {
  // Low sun from the left, sawn into boards by the trunks.
  w: 520, h: 420, under: 0, sharp: 0.25,
  draw(p) {
    for (const [x, wide, a] of [[-215, 46, '66'], [-120, 22, '4a'], [-40, 70, '70'], [84, 30, '50']] as const) {
      p.wash([[0, '#ffe59c00'], [0.25, '#ffe59c' + a], [0.7, '#ffdf8c' + a], [1, '#ffdf8c00']],
        [[x - 30, -420], [x - 30 + wide, -420], [x + 110 + wide * 1.5, 0], [x + 110, 0]], undefined, undefined, 0)
    }
  },
}

// Hố Nai -------------------------------------------------------------------------------------------

const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const arch = (x: number, foot: number, w: number, h: number): Pt[] => [[x - w / 2, foot], ...oval(x, foot - h + w / 2, w / 2, w / 2, Math.PI, Math.PI * 2), [x + w / 2, foot]]
const cross = (p: Print, x: number, y: number, h: number, width: number, colour: string): void => {
  p.line([[x, y], [x, y - h]], width, colour).line([[x - h * 0.3, y - h * 0.66], [x + h * 0.3, y - h * 0.66]], width, colour)
}
/** Somebody small, 20 high. */
const tiny = (p: Print, x: number, y: number, shirt: string, legs = '#4f4a5a', arms: Path = [], size = 1): void => {
  p.at(x, y, () => {
    p.fill(as(legs), [[-2.6, 0], [-2.2, -9], [2.4, -9], [2.8, 0]], 0).fill(as(shirt), curve([[-3.6, -8], [-3.2, -15.4], [0, -16.6], [3.4, -15.4], [3.6, -8]], true, 3), 0)
    if (arms.length) p.line(arms, 1.6, as(shirt))
    p.fill(as(C.skin), oval(0.4, -19, 2.7, 2.9), 0).fill(as('#43302a'), oval(0, -20.4, 2.9, 2), 0)
  }, 0, size)
}

const church: Cut = {
  // Every other village here is called after one in the north, by people who walked away from it in 1954 and took the name along.
  w: 330, h: 292, under: 10, sharp: 0.95,
  draw(p) {
    const [wall, shade, trim, line] = [as('#fdf0d6'), as('#d8b391'), as('#5f93a3'), as('#6b4a3a')]
    // The front: one hollow curve, like a hand coming down.
    const front: Pt[] = [...curve([[96, -196], [82, -150], [46, -112], [-14, -88], [-86, -76], [-128, -73]], false, 6), [-128, 0], [96, 0]]
    p.fill(shade, [[-120, -66], [-134, -60], [-134, 0], [-100, 0]], 0)
    p.wash([[0, wall], [0.6, wall], [1, as('#f0cfa6')]], front, [-128, -80], [100, 0], 0.15)
    p.line(front.slice(0, 32), 3.4, trim).line(front.slice(0, 32), 1.1, line)
    for (const [x, h, w] of [[70, 92, 9], [50, 74, 9], [28, 60, 9], [4, 50, 9]] as const) p.fill(as('#7fa9ad'), arch(x, -46, w, h - 12), 0).line(arch(x, -46, w, h - 12), 1, line)
      .line([[x, -46], [x, -46 - h + 16]], 0.8, line)
    for (const x of [-22, 16, 54]) p.fill(as('#8a4f35'), arch(x, 0, 22, 38), 0).line(arch(x, 0, 22, 38), 1.2, line).line([[x, 0], [x, -30]], 0.9, line)
    p.line([[-128, -45], [94, -45]], 2.6, trim)
    // The tower.
    p.wash([[0, wall], [0.58, wall], [0.6, shade], [1, shade]], box(94, -222, 38, 222), [94, 0], [132, 0], 0.15)
    for (const x of [101, 107, 113]) p.line([[x, -6], [x, -168]], 0.9, as('#d9bd98'))
    p.line(box(94, -222, 38, 222), 1.4, line, true)
    p.fill(as('#6b4437'), arch(106, -178, 13, 32), 0).fill(as('#5b3a30'), arch(123, -178, 11, 32), 0).line(arch(106, -178, 13, 32), 1.1, line)
      .line(arch(123, -178, 11, 32), 1.1, line)
    p.fill(as('#e9b44a'), curve([[101.6, -184], [103.6, -194], [108.4, -194], [110.4, -184]], true, 3), 0)
    p.fill(trim, box(91, -176, 44, 5), 0).fill(trim, box(91, -225, 44, 6), 0).line([[91, -171], [135, -171]], 1, line).line([[91, -219], [135, -219]], 1, line)
    p.fill(as('#c7663a'), [[94, -225], [113, -262], [113, -225]], 0).fill(as('#8f4429'), [[113, -225], [113, -262], [132, -225]], 0)
      .line([[93, -225], [113, -263], [133, -225]], 1.3, line)
    cross(p, 113, -262, 25, 2.4, as('#4a2c22'))
    // The gate, with the name on it.
    for (const x of [-150, -8]) p.fill(wall, box(x, -42, 9, 46), 0).fill(shade, box(x + 6, -42, 3, 46), 0).line(box(x, -42, 9, 46), 1.1, line, true)
      .fill(trim, box(x - 1.6, -45, 12.2, 4), 0)
    p.fill(as('#3f7f96'), curve([[-154, -44], [-154, -62], [-114, -66], [-34, -66], [6, -62], [6, -44]], true, 4), 0)
      .line(curve([[-154, -44], [-154, -62], [-114, -66], [-34, -66], [6, -62], [6, -44]], true, 4), 1.2, line, true)
    p.text('GIÁO XỨ HÀ NỘI', -74, -53.6, 17.5, as('#fff6e2'), undefined, 800)
    // Somebody has to win before Mass.
    tiny(p, -118, 6, '#c8402a', '#2f4f6a', [[-3, -15], [-9, -11]])
    tiny(p, -96, 7, '#5f9f7a', '#4a3f5a', [[3, -15], [8, -19]], 0.95)
    p.dot(-107, 4.4, 2.6, as('#fbf4e2')).line(oval(-107, 4.4, 2.6), 0.8, line, true)
    tiny(p, -48, 5, '#e7b23f', '#5a4b63', [[3, -14], [10, -12]])
    // A pot of mai for the altar, on a barrow made for bricks.
    p.line([[-38, -7], [-20, -7]], 1.6, line).dot(-24, 0, 3.6, line).fill(as('#3f7fae'), [[-34, -15], [-22, -15], [-24, -7], [-32, -7]], 0)
      .fill(as('#ffc92e'), leafy(-28, -25, 11, 10, 8), 0).fill(as('#ffe37c'), leafy(-31, -28, 6, 5, 6), 0)
    tiny(p, 78, 5, '#9fb7c4', '#8d99a8', [], 1.05)
    // A hedge and the dust of the yard.
    for (let i = 0; i < 8; i++) p.fill(as(i % 2 ? '#7f9950' : '#9aab58'), leafy(118 + i * 6 - 6, 2 - (i % 3) * 3, 11, 8, 8), 0)
    for (let i = 0; i < 5; i++) p.dot(116 + i * 9, -4 - (i % 2) * 4, 1.8, as('#e2557a'))
  },
}

/** Seventeen of them in four kilometres, and no two towers alike: that is a point of honour. In one path for each colour, for painting far away. */
const PARISH: readonly (readonly [string, readonly Path[]])[] = (() => {
  const r = rng(9)
  const all: Record<string, Path[]> = {}
  const add = (colour: string, path: Path): void => void (all[colour] ??= []).push(path)
  const [wall, shade, dark, brick, sea] = ['#fbe8c4', '#dcb68e', '#b98662', '#b9694a', '#7ba0a6']
  for (let x = -330; x < 330; ) {
    const [w, h] = [26 + r() * 26, 13 + r() * 13]
    add(r() > 0.5 ? '#f1d3a6' : '#e6bd90', box(x, -h, w, h + 2))
    add([brick, '#b3b6a4', '#c77a4c', sea][Math.floor(r() * 4)]!, [[x - 3, -h], [x + w * 0.22, -h - 10], [x + w * 0.9, -h - 10], [x + w + 3, -h]])
    x += w + 2 + r() * 9
  }
  const shaft = (x: number, w: number, h: number, from = 0): void => {
    add(wall, box(x - w / 2, -h, w * 0.62, h - from))
    add(shade, box(x + w * 0.12, -h, w * 0.38, h - from))
  }
  const top = (x: number, y: number, h: number): void => {
    add(dark, box(x - 0.9, y - h, 1.8, h))
    add(dark, box(x - h * 0.3, y - h * 0.74, h * 0.6, 1.8))
  }
  // One like a pencil, one with a dome, one in steps, and one that wanted to be a pagoda.
  shaft(-196, 21, 118)
  add(brick, [[-208, -118], [-196, -152], [-184, -118]])
  add(dark, arch(-198, -92, 8, 18))
  top(-196, -150, 16)
  shaft(-82, 26, 92)
  add(sea, [[-95, -92], ...oval(-82, -96, 13, 15, Math.PI, Math.PI * 2), [-69, -92]])
  add(dark, arch(-84, -68, 9, 18))
  top(-82, -109, 15)
  shaft(108, 30, 70)
  shaft(108, 22, 98, 68)
  shaft(108, 13, 122, 96)
  add(dark, arch(106, -76, 7, 15))
  add(dark, arch(105, -44, 9, 18))
  top(108, -121, 16)
  shaft(226, 22, 84)
  for (const [y, w] of [[-84, 34], [-100, 25]] as const)
    add(brick, curve([[226 - w / 2 - 4, y - 3], [226 - w * 0.3, y - 2], [226 - w * 0.16, y - 12], [226 + w * 0.16, y - 12], [226 + w * 0.3, y - 2], [226 + w / 2 + 4, y - 3],
    [226 + w * 0.4, y + 2], [226 - w * 0.4, y + 2]], true, 3))
  top(226, -112, 14)
  for (let i = 0; i < 36; i++) add(i % 3 ? '#c0b872' : '#a9ab6a', leafy(-330 + i * 18.6 + r() * 6, 2 - r() * 4, 10 + r() * 7, 6 + r() * 5, 6))
  return Object.entries(all).map(([colour, paths]) => [as(colour), paths] as const)
})()

// People -------------------------------------------------------------------------------------------

const SKIN = as(C.skin)
const HAIR = as('#33261f')
interface Face {
  hair?: string
  /** Down to the shoulders. */
  long?: boolean
  hat?: 'helmet' | 'peaked' | 'leaf' | 'floppy'
  colour?: string
  mouth?: 'smile' | 'laugh' | 'oh' | 'shut'
  eyes?: 'open' | 'wide' | 'shut'
  old?: boolean
}
/** An arm or a leg along a path, with a hand at the end of it if you say what colour. */
const limb = (p: Print, path: Path, colour: string, wide = 8.8, hand?: string): void => {
  const [x, y] = path.at(-1)!
  if (hand) p.shape(hand, oval(x, y, 4.7), 1.5)
  p.line(path, wide + 3.8, C.black).line(path, wide, colour)
  if (hand) p.fill(hand, oval(x, y, 3.6), 0)
}
const shoe = (p: Print, x: number, y: number, way = 1, colour = as(C.dark)): void => {
  p.shape(colour, curve([[x - 6 * way, y - 7], [x + 5 * way, y - 7], [x + 14 * way, y - 2], [x + 13 * way, y + 1], [x - 6 * way, y + 1]], true, 3), 1.6)
}
/** The cap of the traffic police: sand, a red band, a black peak. */
const peaked = (p: Print, x: number, y: number, way: number): void => {
  p.shape(as('#ecd6a4'), curve([[x - 18, y - 13], [x - 21, y - 24], [x - 8, y - 32], [x + 9, y - 32], [x + 21, y - 24], [x + 17, y - 13]], true, 4), 2)
  p.shape(as(C.red), curve([[x - 17, y - 8], [x - 17, y - 14], [x, y - 17], [x + 17, y - 14], [x + 17, y - 8]], true, 3), 1.6)
  const brim: Pt[] = way ? [[x + way * 2, y - 9], [x + way * 18, y - 9], [x + way * 26, y - 3], [x + way * 14, y - 5]] : [[x - 13, y - 8], [x + 13, y - 8],
    [x + 9, y - 2], [x - 9, y - 2]]
  p.shape(as(C.black), curve(brim, true, 3), 1)
  p.dot(x + way * 7, y - 19, 3.2, as('#ffd23c')).dot(x + way * 7, y - 19, 1.2, as(C.red))
}

/** A head from the side, chin at (x, y), looking right. */
const side = (p: Print, x: number, y: number, f: Face = {}, turn = 0, way = 1, size = 1): void => {
  const { hair = HAIR, mouth = 'smile', eyes = 'open' } = f
  p.at(x, y, () => {
    if (f.long) p.shape(hair, curve([[-8, -24], [-17, -14], [-20, 6], [-18, 20], [-9, 21], [-4, 8], [2, -6]], true), 1.8)
    p.shape(SKIN, curve([[-14, -21], [10, -23], [14, -15], [17, -11], [12.4, -8], [9.4, 0], [-2, 3], [-12, -4]], true), 2)
    p.fill(as(C.pink), oval(2, -8, 3.4, 2.8), 0)
    if (mouth === 'smile') p.line(curve([[4, -4.8], [8, -3.2], [11.4, -5.8]]), 1.5)
    if (mouth === 'shut') p.line([[6, -4.4], [11, -4.6]], 1.5)
    if (mouth === 'laugh') p.shape(as('#7a2a22'), curve([[3.6, -6.4], [11.8, -7], [9.4, -1.4], [5.4, -1.6]], true, 3), 1.2)
    if (mouth === 'oh') p.shape(as('#7a2a22'), oval(9.4, -4, 2.4, 3), 1.2)
    if (eyes === 'open') p.dot(8, -15, 1.8)
    if (eyes === 'wide') p.shape(as('#fffaf0'), oval(8, -15.4, 3.6, 4), 1.2).dot(8.8, -15.4, 1.5)
    if (eyes === 'shut') p.line(curve([[4.6, -14.6], [7.6, -13], [10.6, -15]]), 1.4)
    p.line(curve([[4, -20.6], [7.4, -22], [11, -20]]), 1.3)
    if (f.old) p.line([[1, -13], [-1, -11.6]], 1).line([[1.4, -15.4], [-0.8, -15.6]], 1)
    p.shape(SKIN, oval(-4, -11, 3, 4), 1.4)
    if (f.hat === 'helmet') {
      p.shape(f.colour ?? as(C.white), curve([[-19, -14], [-20, -26], [-11, -37], [2, -38], [13, -30], [16, -20], [2, -21], [-12, -16]], true), 2.2)
      p.line([[15, -20], [24, -18]], 3).line(curve([[-10, -16], [-7, -4], [1, 3]]), 1.4)
    } else if (f.hat === 'peaked') {
      p.fill(hair, curve([[-16, -8], [-15, -16], [-6, -16], [-8, -6]], true, 3), 0)
      peaked(p, -1, -10, 1)
    } else if (f.hat === 'leaf') p.shape(as('#efcf94'), [[-31, -16], [-1, -44], [28, -20], [0, -20]], 2.1).lines([[[-14, -19], [-2, -42]], [[13, -20], [0, -42]]], 0.9)
    else if (f.hat === 'floppy') p.shape(f.colour ?? as('#7d8a5c'),
      curve([[-25, -14], [-15, -20], [-13, -33], [0, -37], [11, -32], [13, -21], [25, -16], [22, -12], [0, -17], [-20, -10]], true, 4), 2)
    else p.shape(hair, curve([[-16, -8], [-17, -24], [-6, -34], [8, -31], [13, -22], [2, -22], [-6, -14]], true), 1.9)
  }, turn, size * way, size)
}

/** A head from the front, chin at (x, y). */
const front = (p: Print, x: number, y: number, f: Face = {}, turn = 0, size = 1): void => {
  const { hair = HAIR, mouth = 'smile', eyes = 'open' } = f
  p.at(x, y, () => {
    if (f.long) p.shape(hair, curve([[-14, -22], [-17, -6], [-19, 14], [-13, 22], [0, 12], [13, 22], [19, 14], [17, -6], [14, -22]], true), 1.8)
    for (const s of [-1, 1]) p.shape(SKIN, oval(s * 13.6, -13, 3, 4.4), 1.4)
    p.shape(SKIN, curve([[0, 1], [-9, -3], [-13.6, -14], [-11, -27], [0, -32], [11, -27], [13.6, -14], [9, -3]], true), 2)
    for (const s of [-1, 1]) {
      p.fill(as(C.pink), oval(s * 8, -8.6, 3.2, 2.5), 0)
      if (eyes === 'open') p.dot(s * 5, -14, 1.8)
      if (eyes === 'wide') p.shape(as('#fffaf0'), oval(s * 5.2, -14.6, 3.6, 4), 1.2).dot(s * 5.2, -15, 1.6)
      if (eyes === 'shut') p.line(curve([[s * 5 - 3, -14], [s * 5, -15.8], [s * 5 + 3, -14]]), 1.5)
      p.line(curve([[s * 5 - 3, -19.4], [s * 5, -20.8], [s * 5 + 3, -19.4]]), 1.2, f.old ? as('#8d8478') : C.black)
    }
    p.line(curve([[-0.6, -12], [1, -9.6], [-0.8, -9]]), 1.1)
    if (mouth === 'smile') p.line(curve([[-4, -5.6], [0, -3.4], [4, -5.6]]), 1.6)
    if (mouth === 'shut') p.line([[-3.4, -5], [3.4, -5]], 1.6)
    if (mouth === 'laugh') p.shape(as('#7a2a22'), curve([[-5, -7], [5, -7], [3, -2], [-3, -2]], true, 3), 1.3)
    if (mouth === 'oh') p.shape(as('#7a2a22'), oval(0, -4.4, 2.8, 3.2), 1.3)
    if (f.hat === 'peaked') peaked(p, 0, -15, 0)
    else p.shape(hair, curve([[-14.4, -13], [-15.4, -25], [-8, -35], [3, -36.6], [12, -31], [15.4, -22], [14.4, -13], [10, -24], [2, -27.6], [-7, -24.6]], true), 1.9)
  }, turn, size)
}

/** The bike everybody has, seen from the side they get on. Wheels at -62 and 62. */
const moto = (p: Print, trim: string): void => {
  for (const x of [-62, 62]) {
    p.shape(as(C.dark), oval(x, -27, 27), 2.2).shape(as(C.paper), oval(x, -27, 19), 1.6)
    for (let i = 0; i < 8; i++) p.line([[x, -27], [x + Math.cos(i * 0.785 + 0.3) * 18, -27 + Math.sin(i * 0.785 + 0.3) * 18]], 1.1)
    p.shape(as(C.grey), oval(x, -27, 5), 1.6)
  }
  p.at(0, -29, () => {
    p.shape(trim, curve([[-97, -14], [-90, -32], [-68, -42], [-40, -40], [-24, -20], [-32, -16], [-44, -30], [-64, -34], [-82, -26], [-90, -10]], true), 2.1)
    p.shape(as(C.red), oval(-93, -25, 5, 3.6), 1.5)
    p.shape(as(C.grey), curve([[-30, 8], [-88, 3], [-91, 12], [-30, 18]], true), 1.8)
    p.shape(as(C.grey), curve([[-20, -8], [-4, -16], [18, -12], [24, 4], [12, 17], [-12, 16], [-22, 6]], true), 2.1).line(oval(0, 2, 7.6), 1.5, C.black, true)
    p.shape(trim, curve([[-24, -48], [-10, -50], [14, -30], [30, -26], [46, -58], [54, -58], [40, -14], [20, -12], [-4, -18], [-24, -32]], true), 2.1)
    p.line([[55, -74], [63, 0]], 6.6).line([[55, -74], [63, 0]], 3.4, as(C.grey))
    p.shape(trim, curve([[35, -20], [46, -36], [64, -39], [84, -30], [94, -12], [88, -10], [78, -24], [62, -32], [48, -28], [40, -16]], true), 2)
    p.shape(as(C.white), curve([[50, -72], [60, -64], [55, -38], [42, -8], [28, 4], [23, -2], [35, -18], [45, -46]], true), 2.1)
    p.shape(as(C.dark), curve([[-66, -52], [-58, -57], [8, -56], [34, -52], [36, -47], [12, -45], [-60, -45]], true), 2)
    p.shape(as('#ffe39a'), oval(65, -74, 7, 8), 1.9).line(curve([[46, -82], [54, -80], [60, -84]]), 3.8).line([[54, -82], [50, -101]], 1.6)
      .shape(as(C.sky), oval(49, -105, 5.4, 4.6), 1.6)
  })
}
/** Somebody sitting on it, `x` 0 at the bars and about -44 behind. Arms are extra. */
const seated = (p: Print, x: number, coat: string, legs: string): void => {
  p.at(x, -29, () => {
    p.shape(coat, curve([[-7, -57], [-9, -80], [-1, -108], [14, -118], [27, -112], [31, -96], [28, -74], [25, -55], [8, -53]], true), 2.3)
    p.shape(legs, curve([[-6, -60], [16, -62], [40, -56], [47, -46], [38, -24], [30, -7], [18, -9], [26, -28], [28, -42], [4, -44], [-8, -48]], true), 2.2)
    p.shape(as(C.dark), curve([[17, -9], [30, -7], [40, -3], [38, 1], [18, 0]], true, 4), 1.7)
    p.shape(SKIN, oval(15, -119, 6, 7), 1.6)
  })
}

// At the roadside ----------------------------------------------------------------------------------

const SAND = as('#e6c88e')
/** Sand from top to toe, a black belt, white gloves, red on the shoulders. Facing right, feet at 0. */
const officer = (p: Print, stride = 4): void => {
  for (const s of [-1, 1]) {
    p.shape(SAND, [[s * 5 - 9, -82], [s * 5 + 9, -82], [s * stride + 7.6, -8], [s * stride - 7.6, -8]], 2)
    shoe(p, s * stride - 1, -1, 1, as(C.black))
  }
  p.shape(SAND, curve([[-15, -78], [-17, -104], [-13, -127], [0, -133], [13, -127], [17, -104], [15, -78]], true, 5), 2.3)
  p.shape(as(C.black), curve([[-15.6, -85], [0, -83], [15.6, -85], [15.6, -78], [0, -76], [-15.6, -78]], true, 3), 1).shape(as('#ffd23c'), box(1, -83, 7, 5.4), 1.1)
  p.line([[1, -131], [4, -87]], 1.4)
  for (const y of [-120, -108, -96]) p.dot(6, y, 1.2)
  p.line([[5, -112], [14, -113]], 1.2)
  p.shape(SKIN, oval(0, -134, 5.4, 6), 1.5)
}
const patch = (p: Print, x: number, y: number, a: number): void => {
  p.at(x, y, () => p.shape(as(C.red), rect(-6.4, -2.6, 13, 5.2, 1), 1.3).dot(2, 0, 1.2, as('#ffd23c')), a)
}

const tent: Cut = {
  // The one place on the whole of Route 1 where you are stopped and it is good news.
  w: 296, h: 284, under: 6,
  draw(p) {
    const [blue, deep, white] = [as('#4b8fae'), as('#2f6483'), as(C.white)]
    p.fill(as('#7a3a22') + '55', [[-128, 2], [132, 2], [146, -10], [-110, -10]], 0)
    for (const x of [-120, 122]) p.line([[x, 2], [x, -208]], 6.4).line([[x, 2], [x, -208]], 3.2, as(C.grey))
    // Water, and more water, and a box of ice.
    for (const [x, y] of [[-34, 0], [6, 0], [-14, -27]] as const) {
      p.shape(as('#cfe3df'), box(x - 20, y - 27, 40, 27), 1.9)
      for (let i = 0; i < 4; i++) p.shape(as('#f2faf4'), box(x - 16.4 + i * 8.4, y - 22, 7, 18), 1).fill(blue, box(x - 16 + i * 8.4, y - 15, 6, 5), 0)
    }
    const top = curve([[-140, -204], [-92, -254], [-60, -268], [66, -268], [98, -254], [142, -204]], false, 4)
    p.shape(blue, top, 2.4)
    p.inside(top, () => p.fill(as('#77b3c4'), [[-150, -200], [-96, -258], [-20, -270], [-52, -200]], 0).fill(deep, [[92, -260], [150, -200], [74, -200], [60, -268]], 0))
    p.line([[-60, -268], [-52, -204]], 1.5).line([[66, -268], [76, -204]], 1.5)
    const edge: Pt[] = [[-141, -206], [143, -206], [143, -180]]
    for (let i = 0; i < 12; i++) edge.push(...oval(143 - 11.8 - i * 23.7, -180, 11.8, 7, 0, Math.PI))
    p.shape(white, edge, 2.1)
    p.text('KHĂN LẠNH MIỄN PHÍ', 1, -190.5, 21, as('#b5331f'), undefined, 900)
  },
}

/** He has stood here since four. `salute` is for the goat. */
const captain = (salute: boolean): Cut => ({
  w: 96, h: 194, under: 4,
  draw(p) {
    if (!salute) limb(p, [[-12, -120], [-27, -136], [-30, -160]], SAND, 9, as(C.white))
    officer(p)
    patch(p, -11, -126, -0.36)
    patch(p, 12, -126, 0.36)
    if (salute) {
      side(p, 0, -136, { hat: 'peaked', mouth: 'shut' }, -0.2)
      limb(p, [[12, -121], [33, -128], [17, -156]], SAND, 9)
      p.shape(as(C.white), curve([[20, -150], [13, -152], [4, -164], [8, -167], [22, -158]], true, 3), 1.5)
      limb(p, [[-13, -120], [-19, -100], [-16, -80]], SAND, 9, as(C.white))
    } else {
      front(p, 0, -134, { hat: 'peaked', mouth: 'laugh' }, 0.06)
      p.shape(as('#dff2ee'), rect(-36, -184, 13, 27, 3), 1.7).fill(as('#4b8fae'), box(-35, -175, 11, 8), 0).shape(as('#2f6483'), rect(-33.4, -189, 8, 6, 1), 1.3)
      limb(p, [[13, -120], [26, -102], [18, -86]], SAND, 9, as(C.white))
    }
  },
})

const aid: Cut = {
  // He has got out everything he owns with a stamp on it. She has a towel for him, fresh from the ice. His wife has understood the situation.
  w: 526, h: 212, under: 8,
  draw(p) {
    // The table.
    p.shape(as('#c43a26'), [[31, -76], [209, -76], [212, -2], [196, 1], [174, -3], [150, 1], [126, -3], [100, 1], [76, -3], [52, 1], [28, -2]], 2.3)
    p.fill(as('#9c2a1b'), [[190, -74], [208, -74], [211, -3], [196, 0], [193, -1]], 0).line([[174, -12], [176, -58]], 1.4, as('#8f2517'))
      .line([[52, -8], [50, -34]], 1.4, as('#8f2517'))
    p.text('HỖ TRỢ BÀ CON', 112, -50, 20, as('#ffd95a'), undefined, 800).text('VUI XUÂN ĐÓN TẾT', 114, -25, 20, as('#ffd95a'), undefined, 800)
    p.shape(as('#f5ead2'), rect(24, -81, 192, 8, 2), 2)
    // Milk, bottles, and a basin of rolled towels.
    for (const [x, y] of [[178, -81], [193, -81], [208, -81], [185, -99], [200, -99], [193, -117]] as const) p.shape(as('#eef4f0'), box(x - 7, y - 17.6, 14, 17.6), 1.5)
      .fill(as('#4b8fae'), box(x - 6.4, y - 9, 12.8, 8), 0)
    for (let i = 0; i < 3; i++) p.shape(as('#dff2ee'), rect(136 + i * 12, -107, 9.4, 26, 3), 1.6).fill(as('#4b8fae'), box(137 + i * 12, -98, 7.6, 8), 0)
      .shape(as('#2f6483'), rect(138 + i * 12, -111, 5.6, 5, 1), 1.2)
    for (const [x, y] of [[58, -101], [74, -103], [90, -101], [66, -110], [82, -110]] as const) p.shape(as(C.white), oval(x, y, 8.4, 6), 1.5)
      .line(curve([[x - 4, y], [x, y - 3], [x + 3.4, y], [x, y + 2]]), 1)
    p.shape(as('#a8bcc0'), curve([[44, -100], [104, -100], [98, -82], [52, -82]], true, 3), 2).line([[50, -94], [70, -94]], 2, as('#e8f2ee'))
    // The two of them.
    p.at(-146, 0, () => {
      p.line([[-60, -84], [-112, -88]], 4.4).line([[-104, -86], [-72, -58]], 3)
      moto(p, as('#4f8a72'))
      p.shape(as('#b5793a'), rect(-114, -134, 44, 45, 3), 2).line([[-114, -112], [-70, -112]], 1.5).line([[-92, -133], [-92, -90]], 3, as('#f0d9a8'))
      seated(p, -48, as('#e0a13c'), as('#7a4a5c'))
      side(p, -30, -150, { hat: 'helmet', colour: as('#e58fa0'), long: true, eyes: 'shut', mouth: 'shut' })
      p.shape(as('#f7fbf4'), curve([[-50, -134], [-42, -145], [-26, -146], [-18, -138], [-17, -112], [-26, -112], [-28, -132], [-38, -135], [-46, -126]], true, 4), 1.7)
      p.shape(as('#eef4f0'), rect(-10, -151, 13, 18, 1), 1.6).fill(as('#4b8fae'), box(-9, -143, 11, 9), 0).line(curve([[-17, -155], [-8, -162], [-4, -151]], false, 3), 1.8)
      limb(p, [[-38, -130], [-24, -112], [-6, -133]], as('#e0a13c'), 8.8, SKIN)
      seated(p, 0, as('#5b7f9c'), as('#4a4a5c'))
      side(p, 19, -150, { hat: 'helmet', colour: as('#f2ead8'), eyes: 'wide', mouth: 'oh' }, -0.08)
      for (const [x, y] of [[41, -178], [45, -164], [0, -190]] as const) p.shape(as('#cfe8ea'), curve([[x, y - 5], [x + 3, y + 1], [x, y + 4], [x - 3, y + 1]], true, 3), 1.2)
      // Licence, registration, insurance, both identity cards, and the vaccination of the dog.
      limb(p, [[20, -134], [50, -146], [48, -182]], as('#5b7f9c'), 8.8, SKIN)
      limb(p, [[12, -130], [38, -118], [66, -134]], as('#5b7f9c'), 8.8, SKIN)
      const papers = (x: number, y: number, from: number, colours: readonly string[]): void => colours.forEach((c, i) => p.at(x, y, () => {
        p.shape(as(c), box(-8, -30, 16, 24), 1.5).line([[-4, -24], [4, -24]], 1).line([[-4, -19], [3, -19]], 1).fill(as(C.red), oval(3, -12, 2.4), 0)
      }, from + i * 0.42))
      papers(48, -182, -0.7, ['#f3d98a', '#bfe0d2', '#fbf4e2', '#f0b7a6'])
      papers(67, -134, 0.1, ['#fbf4e2', '#a9d0e0', '#f3d98a'])
    })
    // She bends toward him, with both hands.
    p.at(-2, 0, () => {
      officer(p, 5)
      patch(p, 11, -126, 0.36)
      p.shape(HAIR, oval(-16, -141, 7.4, 7), 1.7)
      side(p, 0, -136, { hat: 'peaked', mouth: 'smile' }, -0.1)
      limb(p, [[4, -121], [24, -112], [46, -116]], SAND, 9, as(C.white))
      p.shape(as(C.white), curve([[40, -128], [58, -130], [62, -122], [58, -114], [40, -114]], true, 4), 1.8).line(curve([[56, -126], [60, -122], [56, -118], [53, -121]]), 1.1)
    }, 0, -1, 1)
  },
}

// The photograph -----------------------------------------------------------------------------------

/** An áo dài from the front: a long tunic open at both sides over wide trousers. */
const aoDai = (p: Print, x: number, colour: string, shade: string): void => {
  p.at(x, 0, () => {
    for (const s of [-1, 1]) shoe(p, s * 8, 0, s, as(C.brown))
    p.shape(as('#fffaf0'), [[-14, -72], [14, -72], [19, -4], [3, -4], [0, -40], [-3, -4], [-19, -4]], 2)
    const dress = curve([[-6, -128], [6, -128], [15, -121], [14, -104], [10, -88], [13, -66], [17, -16], [0, -13], [-17, -16], [-13, -66], [-10, -88],
      [-14, -104], [-15, -121]], true, 5)
    p.shape(colour, dress, 2.3)
    p.inside(dress, () => p.fill(shade, [[4, -92], [8, -60], [7, -10], [24, -10], [24, -92]], 0))
    p.line([[0, -84], [-2, -20]], 1.2, shade).shape(SKIN, rect(-4.4, -134, 8.8, 8, 2), 1.4).shape(colour, rect(-6, -130, 12, 5, 1), 1.6)
  })
}

const family: Cut = {
  // Once a year, in the good jacket, under the red trees. Everybody is looking at the camera. Everybody.
  w: 300, h: 190, under: 8,
  draw(p) {
    // Somebody who was told to stand still.
    p.at(-112, 0, () => {
      for (const s of [-1, 1]) limb(p, [[s * 5, -40], [s * 9, -22], [s * 7, -4]], as('#3f5f86'), 9), shoe(p, s * 8, 0, s)
      p.shape(as('#f0b93c'), curve([[-12, -36], [-14, -58], [-9, -70], [9, -70], [14, -58], [12, -36]], true, 4), 2.1)
      front(p, 0, -70, { mouth: 'laugh', eyes: 'shut' }, 0.1, 0.94)
      limb(p, [[-10, -66], [-22, -80], [-26, -100]], as('#f0b93c'), 7.6, SKIN)
      limb(p, [[10, -66], [23, -78], [28, -98]], as('#f0b93c'), 7.6, SKIN)
    })
    const tossed: Spray[] = [[-141, -119, 15, 2.5], [-131, -148, 17, -2.5], [-108, -166, 16, 2.9], [-104, -133, 15, -2.9], [-86, -152, 16, 2.2]]
    tossed.forEach((q, i) => loose(p, as(['#e8692c', '#ffc654', '#c23a1c'][i % 3]!), ...q))
    p.shape(HAIR, curve([[-72, -156], [-76, -130], [-75, -108], [-58, -104], [-41, -108], [-40, -130], [-44, -156]], true, 4), 1.9)
    aoDai(p, -58, as('#fffaf0'), as('#e6cfae'))
    front(p, -58, -134, { mouth: 'smile' }, -0.14)
    limb(p, [[-70, -118], [-84, -102], [-73, -92]], as('#fffaf0'), 7.6, SKIN)
    limb(p, [[-46, -118], [-32, -108], [-36, -130]], as('#fffaf0'), 7.6, SKIN)
    p.line([[-37, -133], [-41, -146]], 4.6).line([[-35, -133], [-31, -146]], 4.6).line([[-37, -133], [-41, -145]], 2.6, SKIN).line([[-35, -133], [-31, -145]], 2.6, SKIN)
    // Grandfather has a chair. It is older than you.
    p.at(4, 0, () => {
      p.shape(as('#c9432c'), curve([[-20, -42], [-19, -88], [-13, -94], [13, -94], [19, -88], [20, -42]], true, 4), 2.1)
      for (const s of [-1, 1]) p.shape(as('#c9432c'), [[s * 17, -42], [s * 23, -42], [s * 24, 0], [s * 17, 0]], 1.9)
      for (const s of [-1, 1]) limb(p, [[s * 8, -48], [s * 12, -42], [s * 11, -6]], as('#4a4652'), 12), shoe(p, s * 12, 0, s, as(C.black))
      const coat = curve([[-17, -46], [-19, -84], [-15, -101], [0, -106], [15, -101], [19, -84], [17, -46]], true, 5)
      p.shape(as('#54697e'), coat, 2.3).inside(coat, () => p.fill(as('#3d4f62'), [[8, -110], [13, -40], [30, -40], [30, -110]], 0))
      p.shape(as('#fffaf0'), [[-6, -105], [6, -105], [0, -78]], 1.6).line([[0, -78], [0, -50]], 1.4).line([[-6, -105], [-11, -90], [0, -76], [11, -90], [6, -105]], 1.7)
      front(p, 0, -107, { hair: as('#e9e2d6'), old: true, mouth: 'shut' })
      p.shape(as('#e9e2d6'), curve([[-3.4, -110], [3.4, -110], [2, -98], [0, -94], [-2, -98]], true, 3), 1.2)
      for (const s of [-1, 1]) limb(p, [[s * 15, -96], [s * 22, -74], [s * 13, -52]], as('#54697e'), 8.6, SKIN)
    })
    aoDai(p, 62, as('#cf3a28'), as('#a02818'))
    for (const [x, y] of [[56, -60], [66, -38], [57, -28]] as const) p.blossom(x, y, 5, as('#ffd25e'), x)
    front(p, 62, -134, { mouth: 'smile' }, 0.1)
    p.shape(HAIR, oval(66, -170, 8, 6), 1.7)
    p.shape(as('#efcf94'), curve([[44, -88], [84, -96], [71, -64]], true, 1), 2).line([[57, -91], [70, -66]], 0.9).line([[70, -94], [71, -66]], 0.9)
    limb(p, [[50, -118], [40, -100], [50, -84]], as('#cf3a28'), 7.6, SKIN)
    limb(p, [[74, -118], [86, -104], [80, -90]], as('#cf3a28'), 7.6, SKIN)
  },
}

const cow: Cut = {
  // She lives here. The path to the grass goes through your picture, it always has.
  w: 280, h: 170, under: 6,
  draw(p) {
    const [hide, dark] = [as('#d08a48'), as('#a5622e')]
    p.at(-26, 0, () => {
      for (const [x, c] of [[-40, dark], [52, dark], [-26, hide], [66, hide]] as const)
        p.shape(c, curve([[x - 7, -52], [x + 9, -52], [x + 5, -26], [x + 6, -4], [x - 5, -4], [x - 4, -26]], true, 3), 2).shape(as(C.dark), box(x - 6, -6, 13, 7), 1.4)
      p.line(curve([[74, -88], [90, -76], [88, -44]]), 4.4).line(curve([[74, -88], [90, -76], [88, -44]]), 1.8, hide)
        .shape(as(C.dark), curve([[84, -46], [93, -46], [91, -28], [85, -28]], true, 3), 1.4)
      const body = curve([[-58, -72], [-52, -96], [-34, -112], [-14, -100], [30, -98], [66, -98], [78, -84], [76, -56], [54, -44], [0, -42], [-42, -46]], true, 6)
      p.shape(hide, body, 2.4)
      p.inside(body, () => p.fill(dark, curve([[-60, -52], [-20, -58], [30, -54], [84, -70], [84, -36], [-60, -36]], true, 4), 0))
      p.lines([curve([[-34, -110], [-40, -92], [-36, -74]]), curve([[50, -92], [58, -76], [54, -58]])], 1.5)
      // Straight into the lens.
      p.shape(hide, curve([[-62, -112], [-84, -108], [-96, -92], [-100, -74], [-92, -58], [-78, -56], [-66, -66], [-54, -84]], true, 5), 2.3)
      p.shape(as('#f3dcc0'), curve([[-98, -76], [-92, -58], [-78, -55], [-70, -66], [-76, -78], [-88, -82]], true, 4), 1.9)
      for (const x of [-91, -80]) p.dot(x, -68, 2.2)
      p.line(curve([[-90, -62], [-84, -59], [-76, -62]]), 1.6).line(curve([[-88, -60], [-94, -50], [-104, -52]], false, 4), 1.8, as('#7f9950'))
      p.dot(-88, -92, 2.6).dot(-71, -94, 2.6)
      p.shape(hide, curve([[-62, -100], [-46, -108], [-40, -100], [-52, -92]], true, 3), 1.8)
        .shape(hide, curve([[-96, -100], [-112, -104], [-114, -95], [-100, -91]], true, 3), 1.8)
      p.shape(as('#efe3c8'), curve([[-90, -108], [-98, -120], [-92, -124], [-84, -112]], true, 3), 1.6)
        .shape(as('#efe3c8'), curve([[-72, -112], [-68, -126], [-62, -124], [-64, -110]], true, 3), 1.6)
      p.line(curve([[-60, -84], [-52, -74], [-44, -84]]), 2.4, as('#b5331f'))
    })
    // He would go round if she would.
    p.at(104, 0, () => {
      for (const s of [-1, 1]) limb(p, [[0, -80], [s * 6 - 2, -44], [s * 13, -6]], as('#6d6a5c'), 11), shoe(p, s * 13, 0, -1, as(C.brown))
      p.shape(as('#8fa3a0'), curve([[-14, -74], [-17, -102], [-12, -126], [0, -131], [13, -125], [17, -100], [14, -74]], true, 5), 2.3)
      side(p, 0, -136, { hat: 'floppy', mouth: 'smile', eyes: 'open' }, 0, -1)
      p.shape(as('#f7f0e2'), curve([[-14, -132], [0, -126], [13, -131], [15, -122], [8, -117], [10, -92], [2, -92], [0, -118], [-13, -123]], true, 3), 1.7)
      for (const y of [-112, -104, -97]) p.line([[1, y], [9, y]], 1.2)
      limb(p, [[8, -118], [22, -100], [14, -82]], as('#8fa3a0'), 8.8, SKIN)
      p.line([[-46, -30], [-16, -156]], 4.4).line([[-46, -30], [-16, -156]], 2, as('#c79a5c'))
      limb(p, [[-10, -118], [-24, -108], [-29, -100]], as('#8fa3a0'), 8.8, SKIN)
    })
  },
}

/** The man who takes it. When you come by he finds something better. */
const lens = (round: boolean): Cut => ({
  w: 116, h: 150, under: 6,
  draw(p) {
    if (!round) {
      // Down on one knee, elbow on the other, tongue between his teeth.
      limb(p, [[-8, -44], [-34, -28], [-52, -5]], as('#5a5f74'), 13)
      shoe(p, -54, -1, -1)
      p.shape(as('#4f7f86'), curve([[-20, -42], [-22, -66], [-10, -92], [8, -100], [20, -92], [20, -70], [10, -42]], true, 5), 2.3)
      limb(p, [[0, -44], [30, -46], [26, -6]], as('#5a5f74'), 13.4)
      shoe(p, 26, 0)
      side(p, 14, -102, { mouth: 'smile', eyes: 'shut' }, 0.05)
      p.shape(as(C.red), oval(27, -105, 2.8, 1.8), 1)
      limb(p, [[8, -90], [22, -72], [38, -100]], as('#4f7f86'), 9, SKIN)
      p.shape(as('#3a3a42'), rect(27, -130, 17, 15, 2), 2).shape(as('#5a5a66'), rect(43, -128, 12, 12, 2), 2).fill(as('#a9d0e0'), box(52.6, -126, 2, 8), 0)
      p.shape(as('#c98a4a'), curve([[-40, -36], [-22, -40], [-18, -20], [-38, -16]], true, 3), 1.8).line(curve([[-30, -38], [-8, -84], [6, -96]]), 2.4)
    } else {
      for (const s of [-1, 1]) limb(p, [[s * 6, -46], [s * 25, -36], [s * 21, -6]], as('#5a5f74'), 13), shoe(p, s * 21, 0, s)
      p.shape(as('#4f7f86'), curve([[-17, -42], [-19, -70], [-15, -92], [0, -98], [15, -92], [19, -70], [17, -42]], true, 5), 2.3)
      front(p, 0, -100, { mouth: 'oh', eyes: 'wide' }, -0.1)
      limb(p, [[-14, -88], [-35, -88], [-21, -110]], as('#4f7f86'), 9, SKIN)
      limb(p, [[14, -88], [35, -88], [21, -110]], as('#4f7f86'), 9, SKIN)
      p.shape(as('#3a3a42'), rect(-21, -126, 42, 25, 4), 2.3).shape(as('#5a5a66'), rect(-6, -133, 13, 8, 2), 1.8)
      p.shape(as('#5a5a66'), oval(0, -113, 11.4), 2).shape(as('#24303a'), oval(0, -113, 8), 1.4).fill(as('#8fc4d6'), oval(-2.6, -116, 3), 0).dot(15, -121, 1.8, as(C.red))
      for (const [a, r0, r1] of [[-2.5, 24, 34], [-2, 26, 38], [-1.57, 27, 40], [-1.1, 26, 38], [-0.6, 24, 34]] as const)
        p.line([[Math.cos(a) * r0, -118 + Math.sin(a) * r0], [Math.cos(a) * r1, -118 + Math.sin(a) * r1]], 2.4, as('#fffaf0'))
    }
  },
})

const asker: Cut = {
  // "Hà Nội! Daddy, we have gone past Hà Nội!" It is one thousand six hundred kilometres to the other one.
  w: 236, h: 204, under: 6,
  draw(p) {
    p.at(14, 0, () => {
      p.line([[-60, -84], [-116, -88]], 4.4).line([[-106, -86], [-72, -58]], 3)
      moto(p, as('#c9843a'))
      // Everything a child needs for a week, and a pot of apricot flowers for whoever is there.
      p.shape(as('#5f8fa3'), curve([[-118, -90], [-122, -116], [-114, -128], [-82, -128], [-74, -116], [-76, -90]], true, 4), 2.1).line([[-120, -110], [-75, -110]], 1.5)
        .line(curve([[-108, -128], [-98, -138], [-88, -128]], false, 4), 2.2)
      const coat = as('#f2c14e')
      p.at(-42, -31, () => {
        p.shape(as('#5b7f9c'), curve([[-9, -57], [8, -60], [26, -54], [32, -46], [27, -30], [18, -30], [18, -42], [-2, -44], [-10, -48]], true), 2)
          .shape(as(C.dark), curve([[15, -31], [27, -31], [34, -26], [32, -22], [15, -23]], true, 3), 1.6)
        p.shape(coat, curve([[-9, -54], [-12, -74], [-6, -92], [6, -97], [16, -90], [18, -74], [15, -54], [2, -51]], true), 2.2)
        limb(p, [[8, -86], [18, -72], [32, -74]], coat, 7.6, SKIN)
        side(p, 2, -96, { hat: 'helmet', colour: as('#5f9f7a'), mouth: 'laugh', eyes: 'wide' }, 0.1, -1, 0.94)
        // Back there! We have gone past it!
        limb(p, [[-4, -84], [-24, -96], [-46, -112]], coat, 7.6)
        p.line([[-46, -112], [-58, -119]], 6.4).line([[-46, -112], [-57, -118.4]], 3.6, SKIN)
      })
      seated(p, 0, as('#6d8a5c'), as('#4f5a70'))
      side(p, 19, -150, { hat: 'helmet', colour: as('#dfe6e2'), mouth: 'smile' })
      limb(p, [[8, -136], [30, -118], [57, -110]], as('#6d8a5c'), 8.8, SKIN)
    })
  },
}

/** Dry season: the lanes are swept bare so that a spark has nowhere to go. More comes down than he can sweep. The dog believes the heap is for him. */
const sweeper = (pull: number): Cut => ({
  w: 176, h: 98, under: 5,
  draw(p) {
    const heap = curve([[-6, 3], [4, -11], [22, -22], [44, -26], [64, -18], [80, 2]], false, 4)
    p.fill(as('#c4521f'), [...heap, [80, 4]], 0)
    const r = rng(6)
    for (const c of ['#f0a53a', '#b23a1b', '#ffcf6e', '#e0702c']) p.fill(as(c), singles(Array.from({ length: 20 }, (): Spray => {
      const x = r() * 74
      return [x, -3 - r() * 20 * Math.sin((x / 80) * Math.PI), 9 + r() * 4, r() * 6]
    }), 0.15), 0)
    p.line(heap, 1.4, KEY)
    // Curled up, one eye open.
    p.at(40, -24, () => {
      const [fur, line] = [as('#f6e2bd'), 1.4]
      const back = curve([[-14, 4], [-15, -6], [-4, -14], [12, -13], [21, -4], [19, 4]], true, 4)
      p.fill(fur, back, 0).inside(back, () => p.fill(as('#a5663a'), curve([[0, -17], [14, -16], [15, -5], [4, -4]], true, 3), 0)).line(back, line, KEY, true)
      const tail = curve([[19, 0], [24, 7], [8, 7], [-4, 3]], false, 4)
      p.line(tail, 5, KEY).line(tail, 2.8, fur)
      p.fill(as('#a5663a'), [[-14, -8], [-9, -20], [-4, -9]], 0).line([[-14, -8], [-9, -20], [-4, -9]], 1.2, KEY)
      p.fill(as('#a5663a'), [[-24, -6], [-24, -18], [-16, -10]], 0).line([[-24, -6], [-24, -18], [-16, -10]], 1.2, KEY)
      const face = curve([[-34, 1], [-27, -8], [-14, -11], [-5, -5], [-9, 4], [-24, 5]], true, 4)
      p.fill(fur, face, 0).line(face, line, KEY, true).dot(-33, -0.6, 2, KEY).dot(-19, -3.6, 1.3, KEY)
    })
    // A man of about sixty, in the boots he taps in.
    p.at(-46 - pull * 4, 0, () => {
      for (const [x, s] of [[-7, -1], [7, 1]] as const) p.fill(as('#5a5f6e'), [[-6 + s * 2, -42], [6 + s * 2, -42], [x + 4, -12], [x - 4, -12]], 0)
        .fill(as('#3f3a3a'), curve([[x - 4.4, -14], [x + 4.4, -14], [x + 5, -3], [x + 10, 0], [x - 4.4, 1]], true, 3), 0)
        .line(curve([[x - 4.4, -14], [x + 4.4, -14], [x + 5, -3], [x + 10, 0], [x - 4.4, 1]], true, 3), 1.2, KEY, true)
      const coat = curve([[-9, -38], [-10, -56], [-3, -68], [7, -67], [12, -56], [9, -38]], true, 4)
      p.fill(as('#5f8a94'), coat, 0).inside(coat, () => p.fill(as('#44697a'), [[4, -70], [7, -36], [20, -36], [20, -70]], 0)).line(coat, 1.5, KEY, true)
      p.at(8, -68, () => {
        p.fill(SKIN, curve([[-6, -9], [5, -11], [8.6, -5], [4, 1], [-4, 0]], true, 3), 0)
          .line(curve([[-6, -9], [5, -11], [8.6, -5], [4, 1], [-4, 0]], true, 3), 1.3, KEY, true).dot(4.4, -6.4, 0.9, KEY)
        p.fill(as('#efcf94'), [[-15, -7], [-1, -20], [14, -9], [0, -9]], 0).line([[-15, -7], [-1, -20], [14, -9], [0, -9]], 1.4, KEY, true)
      }, 0.22)
      const tip: Pt = [44 + pull * 9, -2]
      p.line([[2, -62], tip], 3.6, KEY).line([[2, -62], tip], 1.8, as('#d9b070'))
      p.fill(as('#b98a4a'), [[tip[0] - 5, -14], [tip[0] + 1, -13], [tip[0] + 12, 1], [tip[0] - 7, 2]], 0)
        .line([[tip[0] - 5, -14], [tip[0] + 1, -13], [tip[0] + 12, 1], [tip[0] - 7, 2]], 1.1, KEY, true)
      for (const [from, hand] of [[[0, -62], [14, -47]], [[3, -61], [21, -40]]] as const) p.line([from, [8, -50], hand], 6.6, KEY)
        .line([from, [8, -50], hand], 4.2, as('#5f8a94')).fill(SKIN, oval(hand[0], hand[1], 2.6), 0)
    })
  },
})

/** Row three, tree number five. It is a thin tree. */
const spy: Cut = {
  w: 74, h: 312, under: 5,
  draw(p) {
    p.at(9, 1, () => hooded(p), 0, 0.2)
    slender(p, 312, 9.2, 43, as('#b77a4a'), as('#8f5835'), 1.2, 9)
  },
}

const stall: Cut = {
  // They are as big as her head and she knows each of them.
  w: 236, h: 136, under: 6,
  draw(p) {
    const wood = as('#c79a5c')
    for (const x of [-98, 44]) p.shape(wood, box(x, -46, 9, 48), 2)
    p.shape(as('#d8b070'), rect(-108, -53, 172, 10, 2), 2.1).line([[-104, -48], [60, -48]], 1.1, as('#a97c44'))
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) {
      const [x, y] = [-90 + row * 12.5 + i * 25, -65 - row * 20]
      const fruit = curve([[0, -12], [9, -8], [13, 2], [8, 11], [0, 13], [-8, 11], [-13, 2], [-9, -8]], true, 4).map(([a, b]): Pt => [x + a, y + b])
      p.shape(as((i + row) % 3 ? '#b6bd4f' : '#d3c653'), fruit, 1.9)
        .inside(fruit, () => p.fill(as('#8a9a3c'), [[x + 4, y - 14], [x + 9, y], [x + 2, y + 14], [x + 20, y + 14], [x + 20, y - 14]], 0))
      if (i === 3 - row) p.shape(as('#5f7f42'), singles([[x, y - 11, 15, 2.1]], 0.24), 1.1)
    }
    p.shape(as('#fbf0d8'), rect(-104, -40, 156, 28, 2), 2).text('BƯỞI TÂN TRIỀU', -26, -25.4, 18.5, as('#4f7a3a'), undefined, 900)
    // Peel comes off in one piece. That is what it is for.
    p.at(94, 0, () => {
      const coat = as('#a86f9a')
      p.shape(as('#c9432c'), [[-17, -27], [17, -27], [21, 1], [-21, 1]], 2).line([[-8, -20], [8, -20]], 1.4)
      limb(p, [[4, -36], [-26, -42], [-25, -6]], coat, 13)
      shoe(p, -26, 0, -1, as('#4b6f9c'))
      const top = curve([[-13, -30], [-15, -54], [-10, -74], [2, -80], [14, -72], [17, -50], [14, -30]], true, 5)
      p.shape(coat, top, 2.3).inside(top, () => { for (const [x, y] of [[-6, -44], [6, -52], [-4, -62], [8, -68], [10, -38]] as const) p.dot(x, y, 2, as('#f6d9e6')) })
      side(p, -2, -82, { hat: 'leaf', mouth: 'smile', eyes: 'shut' }, 0.16, -1)
      p.shape(as('#fbf0d0'), oval(-31, -56, 11, 10), 1.8).lines([[[-31, -66], [-31, -47]], [[-39, -60], [-24, -50]]], 1, as('#cdb98a'))
      p.line(curve([[-40, -52], [-46, -40], [-38, -30], [-45, -18], [-39, -8]], false, 4), 6.4)
        .line(curve([[-40, -52], [-46, -40], [-38, -30], [-45, -18], [-39, -8]], false, 4), 3.4, as('#c9cc55'))
      limb(p, [[6, -70], [-8, -54], [-22, -52]], coat, 9, SKIN)
    })
  },
}
/** Where he comes from everybody on wheels wears a helmet. He has seen how the policeman does it, too. */
const cadet = (salute: boolean): Cut => ({
  w: 74, h: 74, under: 22,
  draw(p) {
    const vest = as('#5b9fb5')
    for (const s of [-1, 1]) {
      p.line([[s * 7, -4], [s * 8, 12]], 11).line([[s * 7, -4], [s * 8, 12]], 7.6, SKIN)
      shoe(p, s * 8, 19, s, as('#c9432c'))
    }
    p.shape(as('#4a5a7a'), curve([[-15, 2], [-14, -8], [14, -8], [15, 2]], true, 3), 1.9)
      .shape(vest, curve([[-12, -5], [-13, -20], [-8, -30], [8, -30], [13, -20], [12, -5]], true, 4), 2.1)
    front(p, 0, -29, { mouth: 'shut', eyes: salute ? 'wide' : 'open' }, 0, 0.92)
    // Half a pomelo, cut out over the eyes, with a string.
    const peel = curve([[-16, -45], [-18, -58], [-9, -70], [3, -71], [15, -63], [18, -50], [15, -45], [8, -51], [0, -53], [-8, -51]], true, 4)
    p.shape(as('#c9cc55'), peel, 2.2).inside(peel, () => p.fill(as('#9dab42'), [[7, -74], [11, -58], [9, -44], [24, -44], [24, -74]], 0))
      .line(curve([[-15, -46], [-8, -52], [0, -54], [8, -52], [15, -46]], false, 4), 2.6, as('#fbf0d0'))
    p.shape(as('#7d8a3a'), oval(0, -71, 3.4, 2), 1.4).line(curve([[-13, -44], [-9, -30], [0, -27], [9, -30], [13, -44]], false, 4), 1.4)
    for (const s of [-1, 1]) if (s < 0 || !salute) limb(p, [[s * 9, -26], [s * 18, -14], [s * 10, -4]], SKIN, 6.8, SKIN)
    if (salute) limb(p, [[9, -26], [27, -30], [16, -46]], SKIN, 6.8, SKIN)
  },
})

/** Somebody has moved into the bowl of tree number eight. Rent-free until April. */
const nest = (hungry: boolean): Cut => ({
  w: 44, h: 30, under: 8,
  draw(p) {
    for (const [x, y, a] of [[-9, -9, -0.5], [0, -13, 0], [9, -9, 0.45]] as const) p.at(x, y, () => {
      p.shape(as('#8a5f3e'), oval(0, 0, 6, 6.6), 1.5)
      if (hungry || x === 0) p.shape(as('#ffb53a'), [[-5, -3], [-6.6, -13], [0, -7], [6.6, -13], [5, -3]], 1.4).fill(as('#c9432c'), [[-3.4, -5], [0, -8], [3.4, -5], [0, -2]], 0)
      else p.shape(as('#ffb53a'), [[-4, -4], [0, -12], [4, -4]], 1.4)
    }, a)
    for (const [x, y, a] of [[-12, -1, 0.2], [-5, 1, -0.24], [3, -0.4, 0.16], [11, 0, -0.3]] as const) p.line([[x - 9, y - a * 9], [x + 9, y + a * 9]], 3, KEY)
      .line([[x - 9, y - a * 9], [x + 9, y + a * 9]], 1.5, as('#e0b870'))
  },
})

// Below the road -----------------------------------------------------------------------------------

/** One hen, 40 wide, feet at (x, y). `run` has its wings out. */
const hen = (p: Print, x: number, y: number, feathers: readonly [string, string], pose: 'peck' | 'look' | 'run', beat = 0, way = 1): void => {
  const [body, tail] = [as(feathers[0]), as(feathers[1])]
  p.at(x, y, () => {
    if (pose === 'run') for (const s of [-1, 1]) p.line([[s * 3, -12], [s * (9 - beat * 12), -5], [s * (12 - beat * 15) + 2, 0]], 2.2, as('#d98a2b'))
    else for (const s of [-3, 3]) p.line([[s, -12], [s, 0], [s + 5, 0.6]], 2.2, as('#d98a2b'))
    // To pick something up she tips over, all of her.
    p.at(0, -16, () => {
      p.shape(tail, curve([[-14, -6], [-30, -24], [-24, -28], [-17, -23], [-14, -30], [-6, -14]], true, 4), 1.9)
      const [hx, hy] = pose === 'run' ? [26, -20] : pose === 'peck' ? [30, -15] : [19, -29]
      p.shape(body, curve([[-20, -10], [-14, 3], [2, 7], [15, 2], [hx + 5, hy + 5], [hx - 6, hy - 4], [8, -17], [-6, -14], [-16, -18]], true, 5), 2.1)
      const wing: Pt[] = pose === 'run' ? [[-8, -8], [-20, -24 - beat * 12], [-10, -28 - beat * 14], [4, -20 - beat * 6], [8, -8]] : [[-12, -9],
        [-4, -14], [8, -9], [2, -1], [-8, -2]]
      p.shape(tail, curve(wing, true, 4), 1.7)
      p.at(hx, hy, () => {
        p.shape(as(C.brick), curve([[-6, -5], [-7, -12], [-2, -9], [1, -14], [4, -9], [8, -10], [6, -4]], true, 3), 1.4)
        p.fill(body, oval(0, 0, 7.4, 6.8), 0).line(oval(0, 0, 7.4, 6.8, -2.6, 1.9), 1.9).shape(as('#f3b53a'), [[6, -2], [14, 1], [6, 4]], 1.4).dot(2.4, -1.4, 1.5)
          .shape(as(C.brick), oval(5, 7, 2.2, 3.4), 1.1)
      }, pose === 'run' ? 0.25 : 0)
    }, pose === 'peck' ? 0.86 : 0)
  }, 0, way, 1)
}
const [GOLD, RUST, NIGHT] = [['#dba046', '#8a4a24'], ['#b3602e', '#5f2f1c'], ['#5a4a48', '#2f2626']] as const
const hens = (one: 'peck' | 'look', two: 'peck' | 'look'): Cut => ({
  // Nobody has ever put them there. Where there is a road there are hens.
  w: 220, h: 64, under: 10,
  draw(p) {
    hen(p, -70, 0, GOLD, one)
    hen(p, -8, 7, RUST, two, 0, -1)
    hen(p, 58, 1, NIGHT, one === 'peck' ? 'look' : 'peck', 0, -1)
  },
})
/** They always run the way you are going. */
const scared = (beat: number): Cut => ({
  w: 236, h: 84, under: 10,
  draw(p) {
    hen(p, -72, -6 - beat * 6, GOLD, 'run', beat)
    hen(p, 2, 4 - beat * 2, RUST, 'run', 1 - beat)
    hen(p, 74, -2 - beat * 5, NIGHT, 'run', beat)
    for (const [x, y, a] of [[-104, -34, 0.6], [-40, -58, -0.5], [30, -66, 1], [-20, -18, 2]] as const)
      p.at(x + beat * 5, y - beat * 4, () => p.shape(as('#f3dcb4'), curve([[-7, 0], [0, -3], [8, 0], [0, 3]], true, 3), 1.2), a)
  },
})

const nap: Cut = {
  // Shoes on, helmet on, twenty minutes. The hen has been looking for a warm place all morning.
  w: 600, h: 126, under: 10,
  draw(p) {
    p.at(-26, 0, () => {
      // The board.
      p.line([[-228, 2], [-226, -58]], 5.4).line([[-228, 2], [-226, -58]], 2.6, as('#c79a5c')).line([[-172, 4], [-174, -58]], 5.4)
        .line([[-172, 4], [-174, -58]], 2.6, as('#c79a5c'))
      p.shape(as('#fbf0d8'), rect(-246, -112, 92, 58, 2), 2.2).text('CÀ PHÊ', -200, -95, 22, as('#2f6483'), undefined, 800)
        .text('VÕNG', -200, -70, 25, as('#b5331f'), undefined, 900)
      // A steel frame that folds, sold by the thousand.
      const steel = as('#b9c0ba')
      for (const s of [-1, 1]) for (const [q, w] of [[C.black, 6.6], [steel, 3.6]] as const) p.line([[s * 78, 2], [s * 124, -100]], w, q).line([[s * 92, 4], [s * 62, 0]], w, q)
      for (const [q, w] of [[C.black, 6.6], [steel, 3.6]] as const) p.line([[-86, -14], [86, -14]], w, q)
      p.shape(as('#3f6d5a'), curve([[-124, -100], [-84, -74], [0, -60], [84, -74], [124, -100], [80, -58], [0, -40], [-80, -58]], true, 5), 1.8)
      // Him.
      const shirt = as('#e2b45c')
      p.shape(HAIR, curve([[-92, -72], [-96, -84], [-86, -92], [-78, -80], [-80, -68]], true, 4), 1.7)
      p.shape(as('#5a6f94'), curve([[14, -56], [34, -74], [62, -82], [90, -98], [97, -88], [68, -66], [40, -50]], true, 4), 2.2)
      p.shape(as(C.dark), curve([[88, -100], [94, -114], [102, -114], [103, -92], [96, -86]], true, 3), 1.9)
      const belly = curve([[-66, -52], [-62, -70], [-40, -80], [-8, -88], [20, -78], [32, -58], [10, -44], [-40, -42]], true, 5)
      p.shape(shirt, belly, 2.3)
      p.inside(belly, () => {
        for (const x of [-52, -34, -16, 2, 20]) p.line([[x, -94], [x + 4, -40]], 1.4, as('#b5763a'))
        for (const y of [-78, -66, -54]) p.line([[-70, y], [36, y - 2]], 1.2, as('#b5763a'))
      })
      p.shape(as(C.white), curve([[-92, -68], [-92, -86], [-80, -99], [-64, -98], [-52, -86], [-52, -68], [-72, -64]], true, 5), 2.3)
        .line(curve([[-80, -98], [-76, -84], [-78, -67]]), 3.4, as('#5f9f7a')).line([[-54, -72], [-46, -64]], 3)
      limb(p, [[-52, -62], [-30, -56], [-10, -74]], shirt, 8.4, SKIN)
      // The near side of the cloth, and the leg that did not fit.
      const cloth = curve([[-124, -100], [-86, -66], [-40, -50], [0, -46], [40, -50], [86, -66], [124, -100], [84, -46], [40, -26], [0, -21], [-40, -26], [-84, -46]], true, 5)
      p.shape(as('#6fa07a'), cloth, 2.3)
      p.inside(cloth, () => {
        for (const d of [8, 18]) p.line(curve([[-124, -98 + d], [-84, -60 + d], [0, -42 + d], [84, -60 + d], [124, -98 + d]]), 2.6, as('#f0d9a0'))
      })
      limb(p, [[30, -50], [52, -46], [54, -14]], as('#5a6f94'), 10.6)
      shoe(p, 54, -6)
      p.at(-14, -84, () => {
        p.shape(as('#b3602e'), curve([[-20, -4], [-28, -20], [-18, -18], [-6, -15], [6, -20], [10, -30], [19, -30], [21, -14], [14, 0], [-8, 3]], true, 5), 2)
        p.shape(as(C.brick), curve([[10, -29], [10, -35], [15, -32], [18, -36], [20, -29]], true, 3), 1.3).shape(as('#f3b53a'), [[20, -26], [26, -23], [20, -21]], 1.2)
          .line(curve([[13, -25.6], [15.4, -24.6], [17.6, -25.8]]), 1.3)
        p.line(curve([[-10, -8], [-2, -4], [6, -8]]), 1.5)
      })
      // Iced coffee, mostly ice.
      p.shape(as('#4b8fae'), [[126, -34], [160, -34], [165, 4], [121, 4]], 2).line([[126, -26], [160, -26]], 1.4)
      p.shape(as('#a5663a'), [[135, -58], [153, -58], [150, -35], [138, -35]], 1.7).fill(as('#f3e6cf'), [[136, -57], [152, -57], [151.4, -50], [136.6, -50]], 0)
        .line([[148, -54], [153, -72]], 2.4, as('#d9532f'))
      // The bike sleeps standing.
      p.at(246, 4, () => {
        moto(p, as('#5f7fa6'))
        p.shape(as('#b5793a'), rect(-108, -126, 52, 40, 3), 2).line([[-108, -106], [-56, -106]], 1.4).line([[-82, -126], [-82, -86]], 3, as('#f0d9a8'))
        p.shape(as('#e7dcc4'), curve([[-54, -88], [-58, -112], [-46, -128], [-16, -130], [-4, -114], [-8, -88]], true, 5), 2.1)
          .line(curve([[-36, -129], [-32, -138], [-26, -130]]), 2.2).line([[-60, -100], [-4, -102]], 1.8, as(C.brick))
      }, 0, 0.8)
    })
  },
}

/** A heap of leaves, `wide` and `high`, with the sun on its left side. */
const heap = (p: Print, wide: number, high: number, long: number, seed: number): void => {
  const r = rng(seed)
  p.fill(as('#4a1a0e') + '80', oval(wide * 0.05, 7, wide * 0.56, 8), 0)
  p.fill(as('#8a3014'), curve([[-wide * 0.45, 8], [-wide * 0.35, -high * 0.3], [-wide * 0.17, -high * 0.7], [0, -high * 0.8], [wide * 0.2, -high * 0.64],
    [wide * 0.37, -high * 0.24], [wide * 0.45, 8], [0, 13]], true, 5), 0)
  const n = (wide * high) / 420
  for (const [colour, many, from, to] of [['#6f2410', 0.9, -0.2, 1], ['#b23a1b', 1.2, -1, 1], ['#d9642a', 1.3, -1, 0.9], ['#ec8a36', 0.9, -1, 0.5],
    ['#ffc562', 0.32, -0.9, 0.2]] as const) {
    const strew = (much: number, size: number): Spray[] => Array.from({ length: Math.round(n * many * much) }, (): Spray => {
      const q = from + r() * (to - from)
      return [q * wide * 0.47, 8 - r() * (high * (1 - q * q) + 6), long * size * (0.75 + r() * 0.5), r() * 6.3]
    })
    p.fill(as(colour), singles(strew(2.1, 1.05)), 0).fill(as(colour), sprays(strew(0.34, 0.92), 0.1), 0)
  }
}
/** Swept together every three metres, like everything else here. */
const mound: Cut = { w: 232, h: 60, under: 32, sharp: 0.85, draw: (p) => heap(p, 196, 40, 17, 5) }

/** The same again, with three people in it who are certain that nobody can see them. */
const hide = (found: boolean): Cut => ({
  w: 350, h: 124, under: 28,
  draw(p) {
    p.at(-12, 0, () => {
      const legs = (x: number, y: number, a: number, shoes: string): void => {
        p.at(x, y, () => {
          for (const s of [-6, 6]) {
            const foot = s * 1.2
            p.line([[s, 0], [foot, -26]], 11).line([[s, 0], [foot, -26]], 7.6, SKIN)
              .shape(as(shoes), curve([[foot - 7, -25], [foot + 7, -25], [foot + 9, -31], [foot - 5, -33]], true, 3), 1.6)
          }
        }, a)
      }
      if (found) for (const [x, y, f] of [[28, -66, { mouth: 'laugh', eyes: 'open' }], [76, -70, { mouth: 'oh', eyes: 'wide' }],
        [118, -46, { mouth: 'smile', eyes: 'wide' }]] as const) front(p, x, y + 8, f, (x - 76) * -0.004 - 0.1, 0.92)
      if (found) {
        // A bow, and a leaf that thinks it is a hat.
        for (const s of [-1, 1]) p.shape(as('#4b8fae'), [[14, -90], [14 + s * 9, -96], [14 + s * 9, -84]], 1.5)
        loose(p, as('#ffcb66'), 126, -86, 15, 2.6)
      }
      p.at(70, 0, () => heap(p, 176, found ? 62 : 78, 19, 14))
      if (!found) {
        legs(-6, -13, -1.25, '#4b8fae')
        legs(148, -8, 1.3, '#f2c14e')
        // And one who has to look.
        p.shape(as('#4a1a0e'), curve([[46, -50], [58, -61], [84, -60], [94, -49], [80, -41], [58, -41]], true, 4), 1.6)
        for (const x of [61, 79]) p.shape(as('#fffaf0'), oval(x, -51, 6.4, 6.8), 1.5).dot(x - 2.4, -51.6, 2.7)
      } else for (const [x, y, a] of [[-14, -84, 0.6], [50, -108, 2], [102, -96, -0.7], [146, -76, 1.2]] as const) loose(p, as(x > 60 ? '#ffcb66' : '#e8692c'), x, y, 15, a)
      // Ninety-eight, ninety-nine.
      p.at(-110, 0, () => {
        for (const s of [-1, 1]) limb(p, [[s * 5, -40], [s * 7, -22], [s * 7, -5]], SKIN, 8.4), shoe(p, s * 7, 0, 1, as('#4b6f9c'))
        p.shape(as('#4a5a7a'), [[-12, -46], [12, -46], [14, -26], [1, -26], [0, -34], [-2, -26], [-14, -26]], 2)
        p.shape(as('#fbf0d8'), curve([[-12, -42], [-14, -62], [-8, -74], [8, -74], [14, -62], [12, -42]], true, 4), 2.1)
        if (found) {
          side(p, 1, -74, { mouth: 'oh', eyes: 'wide' }, -0.42, 1, 0.94)
          limb(p, [[8, -70], [24, -78], [38, -96]], as('#fbf0d8'), 7.6, SKIN)
          limb(p, [[-8, -70], [-16, -56], [-10, -44]], as('#fbf0d8'), 7.6, SKIN)
        } else {
          front(p, 0, -73, { mouth: 'smile', eyes: 'shut' }, 0, 0.94)
          limb(p, [[-9, -70], [-24, -72], [-7, -87]], as('#fbf0d8'), 7.6, SKIN)
          limb(p, [[9, -70], [24, -72], [7, -87]], as('#fbf0d8'), 7.6, SKIN)
        }
      })
    })
  },
})

/** 20 long, standing at the origin. */
const sparrow = (p: Print): void => {
  p.line([[-1, 0], [-1, -4]], 1.4).line([[4, 0], [3, -4]], 1.4).shape(as('#9a6a42'), curve([[-19, -3], [-6, -6], [-2, -15], [8, -17], [13, -11], [9, -4], [0, -2]], true, 4), 1.8)
  p.shape(as('#f3e6cf'), curve([[2, -4], [6, -11], [12, -10], [9, -4]], true, 3), 1.1).shape(as(C.dark), [[13, -12], [18, -10], [12, -8]], 1).dot(8.4, -13, 1.3)
}

const idle: Cut = {
  // "No tapping. See you in April." Tapping and shaving are the same word, and he has kept to it.
  w: 392, h: 92, under: 10,
  draw(p) {
    const [clay, rim, pole] = [as('#4a4342'), as('#a8938a'), as('#c79a5c')]
    p.line([[-150, 4], [-150, -44]], 5.4).line([[-150, 4], [-150, -44]], 2.6, pole)
    p.shape(as('#fbf0d8'), rect(-192, -88, 84, 45, 2), 2.1).text('NGHỈ CẠO', -150, -74, 18, as('#b5331f'), undefined, 900)
      .text('HẸN THÁNG TƯ', -150, -55.6, 10.6, as('#4a3f3a'), undefined, 700)
    // The boots he works in, drying since Tuesday, and the lamp for his forehead: they go out at two in the morning.
    for (const [x, way] of [[-84, 1], [-48, 1]] as const) {
      p.line([[x, 4], [x, -40]], 5.4).line([[x, 4], [x, -40]], 2.6, pole)
      p.shape(as('#4f7d6d'), curve([[x - 9, -30], [x + 9, -30], [x + 9, -58], [x + 21 * way, -64], [x + 22 * way, -76], [x - 8, -77], [x - 10, -60]], true, 4), 2)
      p.line(curve([[x - 8, -78], [x + 6, -80], [x + 22, -76.6]]), 4.2).line(curve([[x - 8, -78], [x + 6, -80], [x + 22, -76.6]]), 2, as('#e0b45a'))
        .line([[x - 8, -37], [x + 8, -37]], 1.3, as('#2f5348'))
    }
    p.line(oval(-46, -20, 12, 14, -1.3, 4.2), 3.2, as('#7a6a5c')).shape(as('#5a5a66'), rect(-53, -15, 14, 12, 2), 1.7).shape(as('#ffe39a'), oval(-46, -9, 4), 1.3)
    // The bowls, washed and counted. They sit in one another like hats.
    const pile = (x: number, y: number, n: number): void => {
      for (let i = 0; i < n; i++) p.shape(clay, curve([[x - 17, y - i * 7], [x - 16, y - 6 - i * 7], [x + 16, y - 6 - i * 7], [x + 17, y - i * 7], [x, y + 3 - i * 7]], true, 3),
        1.7).line([[x - 13, y - 1.4 - i * 7], [x + 2, y + 0.6 - i * 7]], 1.3, rim)
      const t = y - n * 7
      p.shape(clay, curve([[x - 17, t + 1], [x - 14, t - 10], [x - 6, t - 16], [x + 6, t - 16], [x + 14, t - 10], [x + 17, t + 1], [x, t + 4]], true, 4), 1.9)
        .line(curve([[x - 11, t - 7], [x - 6, t - 12], [x + 1, t - 13]]), 1.7, rim)
    }
    pile(4, 0, 5)
    pile(80, 1, 6)
    pile(41, 3, 3)
    // One that is not finished being empty.
    p.shape(clay, curve([[108, -13], [111, 0], [120, 6], [132, 6], [141, 0], [144, -13]], true, 4), 1.9).shape(as('#6b5f5c'), oval(126, -13, 18, 4.6), 1.6)

    loose(p, as('#f0a53a'), 131, -24, 14, 2.75)
    for (const [x, c] of [[163, '#b9c0ba'], [180, '#cfd6cd']] as const) p.shape(as(c), [[x - 15, -40], [x + 15, -40], [x + 11, 4], [x - 11, 4]], 2)
      .shape(as('#8f9a98'), oval(x, -40, 15, 4), 1.6).line(oval(x, -40, 16, 17, Math.PI, Math.PI * 2), 1.7)
    p.at(82, -58, () => sparrow(p))
  },
}
/** One chick, 20 long. `late` is 0 or 1 for the two halves of a step, if it has to run. */
const chick = (p: Print, x: number, way = 1, late?: number): void => {
  const [down, foot] = [as('#ffd566'), as('#d98a2b')]
  p.at(x, 0, () => {
    const step = late === undefined ? 0 : late ? 5 : -3
    p.line([[-1.6, -4], [-4 - step, 1], [-0.6 - step, 1.4]], 1.6, foot).line([[2, -4], [4.4 + step, 0.6], [7.6 + step, 1]], 1.6, foot)
    p.shape(down, curve([[-10, -11], [-6, -4], [3, -3], [8, -9], [4, -14], [-4, -13], [-11, -15]], true, 4), 1.7)
    p.shape(down, oval(7, -16, 5.6, 5.2), 1.7).dot(8.2, -17, 1.2)
    if (late === undefined) p.shape(as('#ef8b2e'), [[11.6, -17.6], [16.6, -15.4], [11.6, -13.8]], 1.1).line(curve([[-5, -10], [-1, -7], [3, -10]]), 1.1, as('#c98a2b'))
    else p.shape(as('#ef8b2e'), [[11.6, -18], [17, -20], [13.4, -15.8], [16.6, -12.6], [11.4, -13.6]], 1.1)
      .shape(down, curve([[2, -11], [-8, -14 - late * 6], [-15, -18 - late * 7], [-7, -20 - late * 4], [0, -15]], true, 3), 1.5)
  }, 0, way, 1)
}
const brood: Cut = {
  // Even the chickens walk in a row here. The last one looks round for number eight.
  w: 262, h: 60, under: 8,
  draw(p) {
    hen(p, 92, 0, GOLD, 'look')
    for (let i = 0; i < 7; i++) chick(p, 50 - i * 26, i === 6 ? -1 : 1)
  },
}
const eighth = (beat: number): Cut => ({ w: 46, h: 32, under: 6, draw: (p) => chick(p, 0, 1, beat) })

const nursery: Cut = {
  // Next year's trees, each in a black bag with its roots, lined up like the grown ones so that they get used to it.
  w: 340, h: 60, under: 8,
  draw(p) {
    const r = rng(23)
    const [bag, dark] = [as('#574a46'), as('#3a2f2d')]
    const leaves: Record<string, Spray[]> = { '#567a3f': [], '#86a24c': [], '#c5813c': [] }
    for (let i = 0; i < 10; i++) {
      const [x, h, lean] = [-153 + i * 34, 40 + r() * 9, (r() - 0.5) * 5]
      p.fill(bag, curve([[x - 11, -21], [x + 11, -21], [x + 12, -3], [x + 9, 4], [x - 9, 4], [x - 12, -3]], true, 3), 0)
        .fill(dark, [[x + 3, -20], [x + 11, -20], [x + 11, 3], [x + 4, 3]], 0)
      p.fill(as('#8a4526'), oval(x, -21, 10.4, 2.6), 0).line([[x - 7, -16], [x - 8, -3]], 1.4, as('#8f8280'))
        .line(curve([[x - 11, -21], [x - 12, -3], [x - 9, 4], [x + 9, 4], [x + 12, -3], [x + 11, -21]], false, 3), 1.4, KEY)
      p.line(curve([[x, -21], [x + lean * 0.4, -h * 0.7], [x + lean, -h - 2]], false, 4), 2.1, as('#7d6238'))
      for (const [colour, y, long] of [['#567a3f', -h * 0.72, 13.5], ['#86a24c', -h + 1, 12.5]] as const) for (const q of [-1.6, -0.75, 0.75, 1.6])
        leaves[colour]!.push([x + lean * 0.7, y - 3, long * (0.86 + r() * 0.3), q + (r() - 0.5) * 0.3])
      // The youngest leaves come out red, as the oldest go, and are too tired to hold themselves up.
      for (const q of [-1.9, 1.7]) leaves['#c5813c']!.push([x + lean, -h - 2, 6.4, q])
    }
    for (const [colour, spots] of Object.entries(leaves)) p.fill(as(colour), sprays(spots, 0.16, 1), 0)
  },
}

/** She has the whole nursery to do before she may go home. When the goat comes by she waters herself. */
const waterer = (caught: boolean): Cut => ({
  w: 134, h: 132, under: 8,
  draw(p) {
    const [shirt, blue] = [as('#e98a6a'), as('#a9d3dc')]
    for (const s of [-1, 1]) {
      limb(p, [[s * 4 - 8, -52], [s * 6 - 8, -30], [s * 7 - 8, -14]], as('#4b6f86'), 9.6)
      p.shape(as('#f0b93c'), curve([[s * 7 - 14, -23], [s * 7 - 1, -23], [s * 7 - 1, -8], [s * 7 + 6, -2], [s * 7 + 5, 2], [s * 7 - 14, 2]], true, 3), 1.8)
    }
    p.shape(shirt, curve([[-21, -46], [-23, -66], [-18, -84], [-6, -89], [6, -83], [8, -66], [5, -46]], true, 5), 2.2)
    // Two plaits.
    if (caught) {
      const can = curve([[8, -58], [30, -56], [32, -34], [10, -34]], true, 2)
      for (const x of [0, 6, 12]) p.line(curve([[27 - x * 0.3, -32], [20 - x * 0.8, -20], [10 - x, -6]], false, 3), 1.9, blue)
      for (const [x, y] of [[20, -4], [-16, -8], [26, -14]] as const) p.fill(blue, oval(x, y, 2.4), 0)
      p.shape(as('#5f9f7a'), can, 2).line(curve([[10, -58], [20, -72], [30, -57]], false, 4), 2.8)
      p.shape(as('#5f9f7a'), [[12, -40], [2, -28], [6, -25], [16, -34]], 1.7)
      side(p, -8, -88, { hat: 'leaf', mouth: 'oh', eyes: 'wide', long: true }, -0.36, -1, 0.92)
      limb(p, [[0, -80], [14, -76], [20, -68]], shirt, 7.8, SKIN)
      limb(p, [[-15, -78], [-33, -80], [-52, -94]], shirt, 7.8, SKIN)
    } else {
      p.shape(as('#5f9f7a'), curve([[14, -62], [36, -56], [32, -34], [10, -41]], true, 2), 2).line(curve([[14, -62], [28, -74], [36, -57]], false, 4), 2.8)
      p.line([[33, -46], [52, -42]], 6.4).line([[33, -46], [52, -42]], 3.4, as('#5f9f7a')).shape(as('#5f9f7a'), [[50, -48], [57, -46], [55, -36], [49, -38]], 1.7)
      for (const x of [0, 1, 2, 3]) p.line(curve([[55, -45 + x * 2.6], [61 - x * 1.6, -30], [64 - x * 3.4, -2]], false, 3), 1.7, blue)
      side(p, -4, -88, { hat: 'leaf', mouth: 'smile', eyes: 'shut', long: true }, 0.2, 1, 0.92)
      limb(p, [[-12, -80], [6, -66], [22, -70]], shirt, 7.8, SKIN)
      limb(p, [[0, -80], [12, -72], [28, -70]], shirt, 7.8, SKIN)
    }
  },
})

const drift: Cut = {
  // Where the wind has put them.
  w: 480, h: 49, under: 52, sharp: 0.85,
  draw(p) {
    const r = rng(41)
    for (const [c, n, low] of [['#7a2a13', 34, 8], ['#c23a1c', 40, 4], ['#e0702c', 46, 0], ['#f3a63c', 34, -3], ['#ffd27a', 15, -5]] as const) {
      const strew = (many: number, long: number): Spray[] => Array.from({ length: Math.round(n * many) }, (): Spray => {
        const q = (r() + r() + r()) / 1.5 - 1
        return [q * 214, low + 9 - r() * 26 * (1 - q * q) + (r() - 0.5) * 22, long + r() * 8, r() * 6.2]
      })
      p.fill(as(c), singles(strew(2, 17)), 0).fill(as(c), sprays(strew(0.3, 16), 0.1), 0)
    }
  },
}

/** Red earth under a year of leaves, and the shadows of the trees behind us, which reach all the way to the road. */
function carpet(f: Field): void {
  const { g, w, at } = f
  const scale = f.m(1)
  g.beginPath()
  for (let k = Math.floor((at - 9) / APART); k <= Math.ceil((at + 9) / APART); k++) {
    if (k > LAST + 1 && k < NEXT) continue
    const x = k * APART + 1.2
    g.moveTo(f.x(x - 0.12, 1.02), f.y(1.02))
    g.lineTo(f.x(x + 0.14, 1.02), f.y(1.02))
    g.lineTo(f.x(x - 1.5, 3.6), f.y(3.6))
    g.lineTo(f.x(x - 1.86, 3.6), f.y(3.6))
  }
  g.fillStyle = as('#4a1a0e') + '66'
  g.fill()
  const strew = (colour: string, mine: number): void => {
    g.beginPath()
    for (let i = 0; i < 12; i++) {
      const d = 1.13 + i * 0.105 + i * i * 0.009
      if (f.y(d) > f.foot + 20) break
      const cell = 0.4
      const reach = w / 2 / f.m(d) + 0.5
      for (let n = Math.floor((at - reach) / cell); n <= (at + reach) / cell; n++) {
        const q = hash(n * 2.3 + i * 41 + 5)
        if (Math.floor(q * 5) !== mine) continue
        const [x, y] = [f.x((n + hash(n + i * 7)) * cell, d), f.y(d + (hash(n * 1.9 + i) - 0.5) * 0.12)]
        const s = scale * (0.05 + d * 0.035) * (0.7 + hash(n * 5 + i) * 0.7)
        const a = (hash(n * 3 + i) - 0.5) * 2.4
        const [c, e] = [Math.cos(a) * s, Math.sin(a) * s * 0.6]
        g.moveTo(x - c, y - e)
        g.quadraticCurveTo(x + e * 0.5, y - c * 0.36, x + c, y + e)
        g.quadraticCurveTo(x - e * 0.5, y + c * 0.36, x - c, y - e)
      }
    }
    g.fillStyle = as(colour)
    g.fill()
  }
  strew('#7a2a13', 0)
  strew('#d8602a', 1)
  strew('#f0a53a', 2)
  strew('#c23a1c', 3)
  strew('#ffcf6e', 4)
}

/** Most come down in pieces. Now and then a whole one: stalk first, its three fingers up, turning like a shuttlecock. */
const WHIRL: Pt[] = sprays([[0, 13, 20, Math.PI]], 0.12, 0, 0.8)
const twirl = ({ g, time, past }: Live): void => {
  const t = g.getTransform()
  const [wide, high] = [g.canvas.width / t.a, t.f / t.a]
  const across = wide + 140
  for (let i = 0; i < (wide > 1000 ? 10 : 6); i++) {
    const age = time * (0.11 + hash(i + 3) * 0.05) + hash(i + 40)
    const [fallen, turn] = [age % 1, Math.floor(age)]
    const spot = hash(i * 7 + turn * 13) * across - past * 100
    const x = (((spot % across) + across) % across) - across / 2 + Math.sin(time * 0.8 + i * 2) * 16 - fallen * 50
    // None where there are no trees, and none in the streets of Saigon.
    const metre = HALF + past + x / 100
    if (metre < 2 || metre > 47 || (metre > stands(LAST, 0) + 1 && metre < stands(NEXT, 0) - 1.6)) continue
    g.save()
    g.translate(x, -high - 30 + fallen * (high + 26))
    g.rotate(Math.sin(time * 1.3 + i) * 0.35)
    g.scale(Math.cos(time * (2.6 + hash(i)) + i) * (wide > 1000 ? 0.9 : 1.15), wide > 1000 ? 0.9 : 1.15)
    g.globalAlpha = Math.min(1, (1 - fallen) * 14)
    g.fillStyle = WHIRLS[i % 4]!
    g.beginPath()
    WHIRL.forEach(([a, b], n) => (n ? g.lineTo(a, b) : g.moveTo(a, b)))
    g.fill()
    g.restore()
  }
}
const [HALF, WHIRLS] = [24, ['#ffc654', '#e8692c', '#f0a53a', '#c93f1e'].map(as)]

export const land: Land = {
  light: {
    // Behind the leaves is an ordinary fine morning.
    sky: [[0, as('#2f6c80')], [0.3, as('#5f9c9c')], [0.6, as('#c0cfa6')], [0.84, as('#fbe0a0')], [1, as('#fff3c2')]],
    haze: as(HAZE), tint: TINT, dark: 0, lid: { colour: '#5e2010', until: 33 },
    fall: { colours: [as('#e0702c'), as('#f0a53a'), as('#c23a1c'), as('#ffcf6e')], many: 1.6, kind: 'leaf' },
  },
  cuts: { treeA, treeB, tree1, tree2, leaves1, leaves2, leaves3, roof, slats, young, church, tent, captain1: captain(false), captain2: captain(true), aid, family, cow,
    lens1: lens(false), lens2: lens(true), asker, sweep1: sweeper(0), sweep2: sweeper(1), spy,
    hens1: hens('peck', 'look'), hens2: hens('look', 'peck'), hens3: scared(0), hens4: scared(1), nap, hide1: hide(false), hide2: hide(true), idle, drift, mound, brood,
      late1: eighth(0), late2: eighth(1), nursery, water1: waterer(false), water2: waterer(true),
    stall, cadet1: cadet(false), cadet2: cadet(true), nest1: nest(true), nest2: nest(false) },
  plain: { wash: [[0, as('#fbd27c')], [0.3, as('#f0a24c')], [1, as('#cf5d2b')]], marks: 'none', ink: KEY, paint: far },
  bank: { wash: [[0, as('#8a3a1c')], [1, as('#6f2c17')]], marks: 'none', ink: KEY, deep: 27 },
  near: { wash: [[0, as('#a9441f')], [1, as('#5a2616')]], marks: 'none', ink: KEY, paint: carpet },
  road: { tar: as('#8f7f63'), edge: C.black, line: as('#ffe7b0') },
  lay({ put, live }) {
    put('church', 39, 0.3)
    live(HALF, 0.97, twirl, { rides: 1, when: [-36, 34] })
    // The rows, tree by tree. Never move one of them.
    for (let k = FIRST; k <= END; k++) {
      const old = grown(k)
      put(k === 5 ? 'spy' : old ? 'tree2' : 'young', stands(k, 2), depthOf(2), old ? {} : { size: 0.74 })
      put(old ? 'tree1' : 'young', stands(k, 1), depthOf(1))
      // The first row begins and ends with the place, or it would stand in the streets of Saigon.
      if (old && k > 0 && stands(k, 0) < 47) put(k % 3 ? 'treeA' : 'treeB', stands(k, 0), depthOf(0))
    }
    put('tent', 31.6, 0.926, { dx: 1.2 })
    put('captain1', 31.6, 0.928, { dx: 1.36, when: [-99, 0.3] })
    put('captain2', 31.6, 0.928, { dx: 1.36, when: [0.3, 99] })
    put('aid', 31.6, 0.93)
    put('sweep1', 11.4, 0.66, { turns: ['sweep2'], every: 0.9 })
    put('asker', 39.4, 0.94, { rides: 0.3, moves: 'sway', pace: 3 })
    put('nest1', stands(8, 0), depthOf(0) + 0.001, { dx: 0.19, up: 1.04, turns: ['nest2'], every: 0.45 })
    put('stall', 42.4, 0.925)
    put('cadet1', 42.4, 0.926, { dx: 0.36, up: 0.53, when: [-99, 0.3] })
    put('cadet2', 42.4, 0.926, { dx: 0.36, up: 0.53, when: [0.3, 99] })
    // Below the road.
    const flock = (at: number, depth: number): void => {
      put('hens1', at, depth, { turns: ['hens2'], every: 0.7, when: [-99, -1.1] })
      put('hens3', at, depth, { turns: ['hens4'], every: 0.13, rides: 0.34, dx: 1.1 * 0.34 * (1 + (depth - 1) * 0.55), when: [-1.1, 99] })
    }
    flock(3.4, 1.64)
    flock(24.4, 1.62)
    put('nap', 9.4, 1.86)
    put('hide1', 18.7, 1.9, { when: [-99, -0.4] })
    put('hide2', 18.7, 1.9, { when: [-0.4, 99] })
    put('idle', 27.8, 1.68)
    for (const at of [1.1, 4.1, 13.1, 16.1, 22.1, 31.4]) put('mound', at, 1.94)
    for (const at of [2.4, 5.4, 8.4, 11.4, 14.4, 17.4, 20.4, 23.4, 43.4]) put('mound', at, 2.72, { size: 1.34 })
    for (const [at, depth, size, flip] of [[-1, 1.34, 0.8], [12.4, 1.4, 0.9, true], [22.4, 1.5, 0.9]] as const)
      put('drift', at, depth, { size, flip: !!flip })
    // The nursery, on the far bank of the stream (it takes the metres 31 to 42): beds with plant behind plant. She has to do them all.
    for (const depth of [1.38, 1.56, 1.78]) for (let i = 0; i < 3; i++) put('nursery', 43 + i * 2, depth, { size: (2 * (1 + (depth - 1) * 0.55)) / 3.4 })
    put('water1', 44.6, 1.95, { when: [-99, -0.2] })
    put('water2', 44.6, 1.95, { when: [-0.2, 99] })
    put('late1', 24.8, 2.5, { size: 1.34, rides: 0.24, turns: ['late2'], every: 0.12 })
    put('brood', 29, 2.5, { size: 1.34, rides: 0.1 })
    // The photograph. The cow comes from the right.
    put('family', 19.6, 0.925)
    put('cow', 18.9, 0.942, { rides: -0.5, moves: 'sway', pace: 3 })
    put('lens1', 16.9, 0.935, { when: [-99, 0.2] })
    put('lens2', 16.9, 0.935, { when: [0.2, 99] })
    const lid = (cut: string, wide: number, row: number, up: number, hang = false): void => {
      const depth = hang ? 0.8 : depthOf(row) + 0.004
      // However tall the page: down to the leaves of the next row, or there would be a hole with the sky in it.
      const reach = hang ? 3.8 : undefined
      // Every other one is turned round, and hangs higher, or there would be faces where two of them meet.
      const rise = (i: number): number => up + (i % 2) * (hang ? 0.19 : 0.2)
      for (let i = 0; i < 5; i++) put(cut, stands(LAST, row) + 1.6, depth, { dx: -wide * (0.5 + i * 0.92), up: rise(i), flip: i % 2 > 0, hang, reach })
      for (let i = 0; i < 3; i++) put(cut, stands(NEXT, row) - 1.6, depth, { dx: wide * (0.5 + i * 0.92), up: rise(i), flip: i % 2 < 1, hang, reach })
    }
    lid('leaves3', 6.2, 3, roofOf(depthOf(3)) - 0.1)
    lid('leaves2', 6.4, 2, roofOf(depthOf(2)) - 0.1)
    lid('leaves1', 6.8, 1, roofOf(depthOf(1)) - 0.1)
    lid('roof', 9, 0, 0, true)
    for (const at of [1, 8, 15.5, 22, 49]) put('slats', at, 0.7)
  },
}
