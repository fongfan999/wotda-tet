import { WEAR } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import { leafy } from '../art/nature.ts'
import { rng, type Rng } from '../sim/rng.ts'
import type { Cut, Field, Land, Live, Look } from './land.ts'

/**
 * Inside the mountain. No road runs here: it is a daydream, six or seven seconds long. Everything is black rock, but for one hole high up
 * in the roof and what falls through it: light, dust, and a thread of water. All of it lands on a hill with a forest of its own.
 */

/** The dark comes in four steps, the one next to your nose the darkest. */
const [BLACK, DARK, DIMMER, AIR] = ['#020504', '#060c0b', '#0a1613', '#0e1f1a']

/** Where the light comes in. Everything in the picture hangs on this. */
const HOLE: Path = [
  [-287, -364], [-281, -376], [-289, -391], [-268, -394], [-263, -408], [-246, -406], [-237, -417], [-219, -411], [-205, -423], [-186, -413], [-170, -420],
  [-160, -408], [-138, -409], [-141, -396], [-124, -388], [-139, -379], [-148, -366], [-171, -369], [-184, -356], [-206, -361], [-225, -350], [-243, -358], [-262, -350],
]
/** And the ground it lies on: a round patch, as far as a hill made of steps allows a patch to be round. */
const PATCH = { x: 22, y: -54, rx: 100, ry: 50 }

const flat = (p: Print, colour: string, shape: Path): Print => p.wash([[0, colour], [1, colour]], shape, undefined, undefined, 0)
const quad = (a: Pt, b: Pt, c: Pt, d: Pt): Path => [a, b, c, d]
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** The steps of the hill, from the lowest up: middle, height, half the width, half the depth. */
const STEPS = Array.from({ length: 8 }, (_, k) => ({ x: [2, 7, 0, 9, 4, 12, 8, 13][k]!, up: 6 + k * 15.6, rx: 192 - 23 * k, ry: 31 - 3.5 * k }))
const WALL = 12.6
const frontOf = (k: number, x: number): number => {
  const s = STEPS[k]!
  return -s.up + s.ry * Math.sqrt(Math.max(0, 1 - ((x - s.x) / s.rx) ** 2))
}
/** Where somebody stands who was here before you. */
const HERS = { x: 58, step: 2 }
const reach = (y: number): number => PATCH.rx * Math.sqrt(Math.max(0, 1 - ((y - PATCH.y) / PATCH.ry) ** 2))
/** On a wall the edge of the light runs straight down, on a step it runs inward. */
const LIGHT: Path = (() => {
  const [left, right]: [Pt[], Pt[]] = [[], []]
  for (let k = 5; k >= 1; k--) {
    const y = frontOf(k, PATCH.x) + WALL / 2
    if (y < PATCH.y - 8 || reach(y) < 30) continue
    const [a, b] = [PATCH.x - reach(y), PATCH.x + reach(y)]
    left.push([a - 3, frontOf(k, a) - 1], [a + 1, frontOf(k, a) + WALL])
    right.push([b + 3, frontOf(k, b) - 1], [b - 1, frontOf(k, b) + WALL])
  }
  return [[-287, -372], ...left, ...right.reverse(), [118, -66], [-124, -392]]
})()
const BEAM: Path = [[-287, -368], ...oval(PATCH.x, PATCH.y, PATCH.rx, PATCH.ry, Math.PI * 0.965, -0.24), [-126, -390], [-160, -408], [-219, -411], [-281, -390]]

/** Stone hanging from any edge that runs from `a` to `b`: thin ones beside thick ones. */
function teeth(a: Pt, b: Pt, long: number, r: Rng, wide = 1): Pt[] {
  const out: Pt[] = [a]
  const span = Math.hypot(b[0] - a[0], b[1] - a[1])
  for (let s = 0; s < span - 6;) {
    const w = Math.min(span - s, (9 + r() ** 2 * 40) * wide)
    const drop = long * (r() < 0.34 ? 0.5 + r() * 0.5 : 0.06 + r() * 0.3)
    const at = (q: number, d: number): Pt => {
      const [x, y] = mix(a, b, (s + w * q) / span)
      return [x, y + drop * d]
    }
    out.push(...curve([at(0, 0), at(0.2, 0.2), at(0.37, 0.56), at(0.48, 1), at(0.56, 0.6), at(0.76, 0.2), at(1, 0)], false, 3))
    s += w
  }
  return [...out, b]
}

interface Leaf { trunk: string; deep: string; leaf: string; lit: string; wall: string; top: string; edge: string }
const LIT: Leaf = { trunk: '#4b4a33', deep: '#1d5843', leaf: '#4a9150', lit: '#c0d868', wall: '#357450', top: '#8dbd58', edge: '#e6ee96' }
/** The middle of the light, where it has just come from the sun. */
const HOT: Leaf = { trunk: '#6d5f38', deep: '#2c7a4c', leaf: '#79b653', lit: '#ecef8c', wall: '#4b9a59', top: '#c3dc6c', edge: '#fdfccb' }
const DIM: Leaf = { trunk: '#06100d', deep: '#071210', leaf: '#0c211c', lit: '#133129', wall: '#08140f', top: '#0d231c', edge: '#17392e' }
/** Leaves so near the light that they get some of it second hand. */
const NEAR: Leaf = { trunk: '#0a1a15', deep: '#0b221b', leaf: '#164234', lit: '#2f6a4a', wall: '#0d2820', top: '#1d5140', edge: '#3a7a55' }
const second = (x: number, y: number): Leaf => {
  return between(DIM, NEAR, Math.max(0, 1 - Math.hypot((x - PATCH.x) / 1.9, y - PATCH.y) / 92))
}
const between = (a: Leaf, b: Leaf, t: number): Leaf => {
  const of = (k: keyof Leaf): string => blend(a[k], b[k], t)
  return { trunk: of('trunk'), deep: of('deep'), leaf: of('leaf'), lit: of('lit'), wall: of('wall'), top: of('top'), edge: of('edge') }
}
const first = (x: number, y: number): Leaf => between(LIT, HOT, Math.max(0, 1 - Math.hypot((x - 2) / 1.5, y + 88) / 78) ** 0.8)

/** A real tree, as tall as a finger is wide. The light comes from the left. */
function mini(p: Print, x: number, y: number, h: number, kind: number, t: Leaf): void {
  const bend = h * 0.07
  if (kind === 2) {
    // A palm.
    flat(p, t.trunk, [[x - h * 0.03, y], [x + bend - h * 0.016, y - h * 0.72], [x + bend + h * 0.016, y - h * 0.72], [x + h * 0.03, y]])
    for (const [i, a] of [-0.15, -3, -0.75, -2.45, -1.25, -1.9].entries()) {
      const [cx, cy, n] = [x + bend, y - h * 0.72, h * 0.44]
      const [tx, ty] = [cx + Math.cos(a) * n, cy + Math.sin(a) * n * 0.7 + n * 0.24]
      flat(p, i % 2 ? t.lit : t.leaf, curve([[cx, cy], [(cx + tx) / 2, (cy + ty) / 2 - n * 0.24], [tx, ty], [(cx + tx) / 2 + n * 0.03, (cy + ty) / 2 - n * 0.02]], true, 3))
    }
    return
  }
  flat(p, t.trunk, [[x - h * 0.034, y + 1], [x - h * 0.02, y - h * 0.6], [x + h * 0.02, y - h * 0.6], [x + h * 0.034, y + 1]])
  const blobs: readonly (readonly [number, number, number, number])[] = kind === 0
    ? [[-0.2, 0.56, 0.17, 0.12], [0.21, 0.54, 0.18, 0.12], [0, 0.76, 0.24, 0.19], [0.02, 0.55, 0.2, 0.12]]
    : kind === 1 ? [[0.01, 0.4, 0.13, 0.1], [0.02, 0.6, 0.16, 0.13], [-0.01, 0.82, 0.11, 0.16]]
      : [[-0.24, 0.68, 0.2, 0.08], [0.22, 0.76, 0.25, 0.09], [-0.03, 0.9, 0.23, 0.08]]
  for (const [dx, up, rx, ry] of blobs) {
    const [cx, cy] = [x + dx * h, y - up * h]
    flat(p, t.deep, leafy(cx, cy, rx * h * 1.08, ry * h * 1.08, 5))
    flat(p, t.leaf, leafy(cx - rx * h * 0.16, cy - ry * h * 0.16, rx * h * 0.82, ry * h * 0.8, 5))
    flat(p, t.lit, oval(cx - rx * h * 0.36, cy - ry * h * 0.36, rx * h * 0.46, ry * h * 0.42))
  }
}

/** The hill under the hole: eight steps of green stone, one on the other like a cake, with a wood that has climbed up. */
function hill(p: Print, tone: (x: number, y: number) => Leaf): void {
  const r = rng(41)
  const front: [number, number, number, number][] = []
  STEPS.forEach((s, k) => {
    const [a, b] = [r() * 6, r() * 6]
    const rim = Array.from({ length: 60 }, (_, i): Pt => {
      const w = (i / 60) * Math.PI * 2
      const wild = 1 + 0.035 * Math.sin(w * 3 + a) + 0.03 * Math.sin(w * 7 + b)
      return [s.x + Math.cos(w) * s.rx * wild, -s.up + Math.sin(w) * s.ry * wild]
    })
    const face = rim.slice(0, 31)
    for (let i = 0; i < 30; i++) {
      // Wall by wall, for each has its own share of the light. The ones that look away from the sun get none.
      const [q, z] = [face[i]!, face[i + 1]!]
      const t = tone(q[0], q[1])
      flat(p, i < 9 ? t.deep : t.wall, quad([q[0] + 0.6, q[1] - 1], [z[0] - 0.6, z[1] - 1], [z[0] - 0.6, z[1] + WALL], [q[0] + 0.6, q[1] + WALL]))
      if (i > 8 && r() < 0.5) flat(p, t.deep, [[q[0], q[1] + 2], [q[0] - 2.4, q[1] + 2], [q[0] - 1.2, q[1] + 5 + r() * 7]])
    }
    for (let i = 0; i < 60; i += 4) {
      const m = rim[(i + 2) % 60]!
      flat(p, tone(m[0], m[1]).top, [[s.x, -s.up], ...Array.from({ length: 5 }, (_, j): Pt => rim[(i + j) % 60]!)])
    }
    for (let i = 7; i < 30; i += 3) p.line(face.slice(i, i + 4), 1.5, tone(face[i]![0], face[i]![1]).edge)
    // Some look over the edge at the sides, others stand at the foot of the next wall, in twos and threes.
    if (k > 6) return
    for (let i = 0; i < 11 - k; i++) {
      const w = i % 3 ? 0.35 + r() * 2.5 : r() < 0.5 ? -0.25 - r() * 0.5 : Math.PI + 0.2 + r() * 0.5
      const [x, h, kind, two] = [s.x + Math.cos(w) * s.rx * 0.9, (12 + r() ** 1.8 * 22) * (1 - k * 0.04), Math.floor(r() * 3.6), r() < 0.6]
      if (Math.sin(w) < 0) mini(p, x, -s.up + Math.sin(w) * s.ry * 0.84, h, kind, tone(x, -s.up))
      else if ((k !== HERS.step && k !== HERS.step + 1) || Math.abs(x - HERS.x) > 22) front.push([x, frontOf(k + 1, x) + WALL + 3, h, kind],
        ...(two ? [[x + h * 0.5, frontOf(k + 1, x + h * 0.5) + WALL + 5, h * 0.62, (kind + 1) % 4] as [number, number, number, number]] : []))
    }
  })
  for (const [x, y, h, kind] of front.sort((a, b) => a[1] - b[1])) mini(p, x, y, h, kind, tone(x, y))
}

/** The side of an opening, from its shoulder down to the floor: soft folds, and a lip where something has dripped for long enough. */
function flank(top: Pt, foot: Pt, inward: 1 | -1, r: Rng): Pt[] {
  const out: Pt[] = []
  let fold: Pt[] = [top]
  for (let q = 0.08; q < 0.95; q += 0.07 + r() * 0.05) {
    const [x, y] = mix(top, foot, q)
    fold.push([x + inward * (r() - 0.35) * 24, y])
    if (r() > 0.3 || fold.length < 3) continue
    const lip = fold.at(-1)!
    out.push(...curve([...fold, [lip[0] + inward * 9, y + 14], [lip[0] + inward * 10, y + 30]], false, 4))
    fold = [[lip[0] - inward * 4, y + 20]]
  }
  return [...out, ...curve([...fold, foot], false, 4)]
}

/** Rock with an opening worn through it, which reaches from `left` to `right`. Everything outside it, out to `l` and `k`, is one dark. */
const sheet = ([l, left, right, k]: readonly [number, number, number, number], top: number, seed: number, colour: string, long: number, rows = 0): Cut => ({
  w: k + l - 20, h: 760, under: 150, sharp: 0.6,
  draw: (p) => p.at((l - k) / 2, 0, () => {
    const r = rng(seed)
    const roof: Pt[] = []
    for (let i = 0; i <= 10; i++) {
      const q = (i / 10) * 2 - 1
      roof.push([(q < 0 ? q * left : q * right) + (r() - 0.5) * 20, -top * Math.max(0, 1 - Math.abs(q) ** 3.6) ** 0.42 + (i % 10 ? (r() - 0.5) * 34 : 40)])
    }
    const inner: Pt[] = [...flank(roof[1]!, roof[0]!, 1, r).reverse()]
    for (let i = 2; i < 10; i++) inner.push(...teeth(roof[i - 1]!, roof[i]!, long, r))
    inner.push(...flank(roof[9]!, roof[10]!, -1, r))
    // Down on the floor they grow the other way.
    for (let x = right; x > -left;) {
      const w = 30 + r() * 70
      const tall = r() < 0.55 ? 8 + r() * 34 : 4
      inner.push(...curve([[x, 34], [x - w * 0.24, 30 - tall * 0.5], [x - w * 0.42, 30 - tall], [x - w * 0.56, 30 - tall * 0.96], [x - w * 0.74, 30 - tall * 0.4], [x - w, 34]],
        false, 3))
      x -= w
    }
    p.block(colour, [[-l, 160], [-l, -770], [k, -770], [k, 160], [-l, 160], ...inner.reverse()], rows)
  }),
})

/** Stone that hangs from the roof right over your head. */
const fangs = (w: number, long: number, seed: number): Cut => ({
  w, h: 16, under: long + 20, sharp: 0.7,
  draw(p) {
    const r = rng(seed)
    const half = w / 2
    flat(p, BLACK, [[-half, -22], ...teeth([-half, -10], [-half * 0.3, long * 0.12], long * 0.5, r, 1.5),
      ...teeth([-half * 0.3, long * 0.12], [half * 0.4, long * 0.1], long * 0.88, r, 1.5), ...teeth([half * 0.4, long * 0.1], [half, -10], long * 0.4, r, 1.3), [half, -22]])
  },
})

/** Where one from above and one from below have met, after a few hundred thousand years. */
const pillar: Cut = {
  w: 270, h: 790, under: 30, sharp: 0.6,
  draw(p) {
    const right: Path = [[118, -800], [112, -700], [106, -655], [99, -700], [90, -716], [84, -640], [79, -585], [72, -650], [64, -668], [57, -590], [50, -520], [44, -455],
      [40, -440], [33, -432], [31, -380], [36, -330], [42, -300], [44, -288], [35, -280], [34, -230], [40, -170], [50, -118], [54, -103], [44, -96], [52, -60], [70, -24], [98, 6],
      [140, 30]]
    const left: Path = [[-132, 30], [-92, 4], [-62, -30], [-44, -70], [-38, -120], [-49, -127], [-46, -140], [-38, -190], [-32, -240], [-33, -292], [-43, -299], [-40, -318],
      [-34, -360], [-38, -420], [-44, -500], [-52, -600], [-60, -610], [-66, -540], [-72, -600], [-84, -700], [-96, -690], [-103, -628], [-110, -690], [-124, -800]]
    flat(p, BLACK, [...curve(right, false, 3), ...curve(left, false, 3)])
    p.line(curve(right.slice(10, -2), false, 3), 2, '#1b3a30')
  },
}

/** Two that have been growing toward each other since before there were people. They will meet in about two thousand years. */
const almost: Cut = {
  w: 250, h: 790, under: 30, sharp: 0.6,
  draw(p) {
    const above: Path = [[-122, -800], [-108, -742], [-101, -664], [-94, -728], [-84, -742], [-76, -650], [-66, -560], [-58, -610], [-50, -600], [-42, -520], [-31, -440], [-22, -380],
      [-13, -326], [-6, -286], [0, -262], [5, -284], [13, -330], [20, -384], [27, -420], [30, -470], [40, -530], [48, -600], [56, -588], [62, -640], [74, -724], [83, -700], [90, -640],
      [98, -728], [116, -800]]
    const below: Path = [[-124, 30], [-88, 6], [-62, -24], [-52, -60], [-55, -68], [-42, -96], [-37, -134], [-41, -142], [-29, -172], [-19, -200], [-6, -210], [9, -207], [21, -192], [30, -160],
      [42, -140], [38, -130], [46, -92], [60, -64], [56, -54], [70, -22], [96, 8], [126, 30]]
    for (const shape of [above, below]) flat(p, BLACK, curve(shape, false, 3))
    p.line(curve(above.slice(8, 15), false, 3), 2, '#1b3a30').line(curve(below.slice(2, 13), false, 3), 2, '#1b3a30')
    // The next drop, on its way to being the next finger's breadth.
    p.fill('#cfe9d6', curve([[-1.6, -262], [1.6, -262], [2.6, -256], [0, -252.6], [-2.6, -256]], true, 3), 0)
  },
}

/** Three tents on a bank of sand, at the toes of a stone they call the Hand of the Dog. Somebody in the middle one cannot sleep. */
function camp(p: Print): void {
  const r = rng(77)
  const leg = curve([[-182, 44], [-160, 14], [-146, -26], [-142, -66], [-148, -76], [-136, -112], [-134, -152], [-138, -160], [-124, -192], [-104, -220], [-86, -230], [-70, -218], [-58, -190],
    [-50, -152], [-53, -146], [-44, -112], [-34, -78], [-36, -72], [-22, -44], [10, -16], [50, 16], [70, 44]], true, 5)
  flat(p, '#0a1814', leg)
  p.inside(leg, () => {
    // Folds, as in a curtain that nobody has ever drawn back.
    for (let i = 0; i < 8; i++) {
      const x = -128 + i * 11 + r() * 5
      flat(p, i % 2 ? '#0d1f19' : '#112a21', curve([[x + 4, -196 + r() * 40], [x + 7, -120], [x + 5 + i * 1.4, -50], [x + i * 5, 44], [x - 9 + i * 4, 44], [x - 2 + i, -56], [x, -130]], true, 4))
    }
  })
  for (const part of [[[-86, -229], [-71, -217], [-59, -190], [-51, -153]], [[-52, -145], [-44, -112], [-35, -79]], [[-35, -71], [-23, -45], [-4, -26]]] as const)
    p.line(curve(part, false, 4), 2.4, '#2c5c4a')
  // The toes. Whoever camps here looks up at one from his sleeping bag.
  for (const [x, y, w, h, lit] of [[34, 27, 31, 29, '#7a5524'], [-6, 20, 35, 38, '#4a5732'], [-52, 16, 36, 43, '#2c5c4a'], [-98, 22, 33, 37, '#234a3c']] as const) {
    flat(p, '#060d0b', oval(x, y, w + 2.6, h + 2.6))
    flat(p, '#0f241d', oval(x, y, w, h))
    flat(p, lit, curve([[x - w * 0.12, y - h * 0.97], [x + w * 0.46, y - h * 0.84], [x + w * 0.9, y - h * 0.32], [x + w * 0.97, y + h * 0.2], [x + w * 0.76, y - h * 0.16],
      [x + w * 0.4, y - h * 0.6]], true, 4))
  }
  flat(p, '#0d1a14', curve([[-186, 44], [-80, 40], [30, 34], [80, 23], [140, 23], [186, 34], [176, 42], [112, 47], [30, 52], [-70, 49], [-150, 51]], true, 4))
  p.glow(100, 26, 80, '#d9963a', 0.34)
  flat(p, '#4b3a1c', curve([[52, 32], [78, 27], [120, 26], [162, 29], [182, 34], [130, 38.6], [70, 38]], true, 4))
  for (const [x, y, w, h, dark, warm, hot] of [[72, 33, 31, 19, '#a4551c', '#e08a2c', '#ffd070'], [110, 30, 29, 18, '#b9761d', '#f2b03c', '#ffe79a'],
    [148, 33.4, 31, 19, '#8d4a1f', '#d57a2a', '#ffc863']] as const) {
    const dome = curve([[-w / 2, 0], [-w * 0.43, -h * 0.5], [-w * 0.2, -h * 0.92], [w * 0.08, -h], [w * 0.32, -h * 0.72], [w * 0.47, -h * 0.3], [w / 2, 0]], false, 4)
    p.at(x, y, () => {
      flat(p, warm, dome)
      p.inside(dome, () => {
        p.glow(0, -h * 0.2, w * 0.42, hot, 1)
        flat(p, dark, curve([[w * 0.1, -h * 1.1], [w * 0.22, -h * 0.5], [w * 0.2, 2], [w * 0.6, 2], [w * 0.6, -h]], true, 3))
      })
      p.line([[-w * 0.02, -h * 0.98], [-w * 0.1, -h * 0.5], [-w * 0.12, 0]], 0.9, dark)
    })
  }
  // Knees drawn up, looking at a telephone that has had no signal for two days.
  p.at(106.4, 29.6, () => flat(p, '#7a4513', curve([[-6, 0], [-6.4, -7], [-3.6, -10], [-4.4, -13.4], [-1, -15.4], [1.8, -13], [1, -10], [4.6, -7.6], [7, -8.4], [8, 0]], true, 3)), 0, 0.9)
  // One more, outside. In here you go behind a stone, and it has a name as well.
  p.at(174, 35, () => walker(p, '#8a4a26', '#e59a48', '#f1ead2', false), 0, -0.19, 0.19)
}

const comma = (p: Print): void => {
  // Red jacket, yellow helmet, and the head as far back as it goes. In a daydream you may stand there yourself.
  flat(p, '#1c5240', [[-1, 0], [13, 2], [14, 3.4], [1, 1.6]])
  flat(p, '#27324a', [[-2.2, 0], [-1.4, -5.4], [2.4, -5.4], [3.2, 0], [1.4, 0], [0.7, -3.6], [-0.5, 0]])
  flat(p, C.red, [[-1.6, -4.6], [-2.1, -8.4], [-0.4, -10], [3, -9.4], [3.5, -7], [2.6, -4.6]])
  flat(p, C.skin, oval(0.2, -11.2, 1.5, 1.5))
  flat(p, C.yellow, curve([[0.3, -13], [2.2, -12.9], [3.4, -11], [2.5, -9.6], [1.2, -11]], true, 3))
}

/** She has been here for a while. Hood, helmet, glasses, mask: all of it looks up. */
const her = (p: Print): void => {
  for (const x of [14, 104]) flat(p, C.dark, oval(x, -18, 18))
  flat(p, WEAR.scooter, curve([[-16, -48], [6, -64], [40, -62], [52, -30], [76, -30], [92, -84], [104, -84], [124, -34], [104, -34], [84, -14], [24, -14], [6, -34]], true, 4))
  flat(p, WEAR.skirt, [[-44, 0], [-36, -76], [6, -78], [14, 0]])
  flat(p, '#4a62a8', curve([[-44, -68], [-46, -108], [-30, -126], [0, -124], [14, -104], [10, -66]], true, 4))
  flat(p, '#4a62a8', oval(-4, -140, 24, 24))
  flat(p, WEAR.helmet, curve([[-28, -158], [-10, -166], [8, -156], [-8, -148]], true, 4))
  flat(p, C.black, [[-36, -146], [-20, -156], [-12, -146], [-30, -136]])
  flat(p, WEAR.cream, [[-40, -137], [-29, -142], [-14, -130], [-30, -120]])
}

/** They have walked for two days to stand here. One holds up an arm, for words would take too long. In centimetres of their own, 100 of them tall. */
const LAMPS = [{ x: 117, y: 25, size: 0.17, lamp: [-13, -96], aim: -2.5, wide: 0.15, long: 96 }, { x: 131, y: 28, size: 0.165, lamp: [-13, -95], aim: -1.86, wide: 0.11, long: 150 }] as const
function walker(p: Print, suit: string, lit: string, helmet: string, points: boolean): void {
  flat(p, '#0c1413', [[-34, 0], [-6, -5], [40, 1], [2, 5]])
  flat(p, '#16232c', curve([[-15, 0], [-12, -48], [12, -48], [15, 0], [5, 0], [2, -30], [-3, -30], [-5, 0]], true, 2))
  flat(p, '#22403a', curve([[4, -80], [22, -78], [26, -56], [20, -40], [6, -42]], true, 4))
  flat(p, suit, curve([[-14, -46], [-16, -66], [-9, -80], [8, -80], [14, -64], [13, -44]], true, 4))
  flat(p, lit, curve([[-14, -46], [-16, -66], [-9, -80], [-4, -80], [-9, -64], [-8, -46]], true, 4))
  if (points) flat(p, lit, quad([-12, -78], [-46, -108], [-51, -101], [-13, -66]))
  else flat(p, suit, curve([[-13, -76], [-27, -62], [-12, -52], [-10, -60], [-17, -63], [-9, -70]], true, 2))
  if (points) flat(p, C.skin, oval(-50, -106, 5))
  flat(p, C.skin, oval(-4, -87, 9.5, 10))
  flat(p, helmet, curve([[-15, -92], [-12, -102], [1, -105], [10, -97], [10, -86], [3, -92]], true, 4))
}

export const doong: Land = {
  light: {
    sky: [[0, '#030605'], [0.6, '#060c0b'], [1, '#0a1512']],
    haze: '#12241f',
    tint: '#f0f7f1',
    coat: '#d7e6dd',
    dark: 1,
  },
  cuts: {
    air: {
      // What the light does to the dark round it. Printed small and pulled up large: there is nothing in it to see.
      w: 90, h: 60, under: 30, sharp: 0.3,
      draw(p) {
        p.glow(1, -10, 34, '#1d4a3d', 0.8).glow(-7, -22, 23, '#1b4337', 0.75).glow(-20, -38, 15, '#24553f', 0.8)
      },
    },
    walls: {
      // Folds of rock at the back, a mile away for all you can tell. You see them only near the light.
      w: 900, h: 470, sharp: 0.6,
      draw(p) {
        const r = rng(31)
        for (let i = 0; i < 26; i++) {
          const x = -430 + i * 34 + (r() - 0.5) * 20
          const near = Math.max(0, 1 - Math.abs(x + 50) / 290)
          const [wide, tone] = [12 + r() * 26, blend(DARK, '#183a31', near * (0.5 + r() * 0.5))]
          const [y0, y1] = [-300 - r() * 150, -10 - r() * 60]
          const lean = (r() - 0.5) * 24
          p.wash([[0, tone + '00'], [0.4, tone], [0.8, tone], [1, tone + '00']],
            curve([[x, y0], [x + wide * 0.8 + lean * 0.4, y0 * 0.6], [x + wide + lean, y1], [x + wide * 0.36 + lean, y1], [x + lean * 0.4, y0 * 0.55]], true, 5), [0, y0], [0, y1], 0)
        }
      },
    },
    beam: {
      w: 690, h: 470, under: 20,
      draw(p) {
        const r = rng(12)
        // The roof is as thick as a hill is high, and it has come down in layers. The nearer a layer is to the light, the more it gets of it.
        const [hx, hy] = [-206, -384]
        const round = HOLE.map(([x, y], i): Pt => {
          const [a, b] = [HOLE.at(i - 1)!, HOLE[(i + 1) % HOLE.length]!]
          return [(a[0] + b[0] + x) / 3 - hx, (a[1] + b[1] + y) / 3 - hy]
        })
        for (const [grow, rough, dim, lit] of [[1.9, 0.2, '#0b1a15', '#10251e'], [1.54, 0.15, '#10261f', '#1a3c30'], [1.24, 0.09, '#1b3f33', '#3d7156']] as const) {
          const edge = curve(round.map(([x, y]): Pt => {
            const out = grow + (r() - 0.5) * rough
            return [hx + x * (x < 0 ? 1 + (out - 1) * 0.74 : out), hy + y * (1 + (out - 1) * 1.7)]
          }), true, 4)
          flat(p, dim, edge)
          // The sun comes from the left, so it is the right side of the shaft that has it.
          p.inside(edge, () => flat(p, lit, curve([[-206, -300], [-186, -352], [-150, -366], [-134, -386], [-146, -412], [-120, -470], [20, -460], [20, -300]], true, 5)))
        }
        // Two plates, one a little out of line with the other, as light is at its edges.
        for (const edge of [[[-287, -368], [-96, -48], BEAM[1]!], [[-126, -390], [139, -63], BEAM.at(-5)!]] as const)
          p.wash([[0, '#f4f3c85c'], [1, '#c9e59a24']], edge, [-206, -384], [PATCH.x, PATCH.y], 0)
        p.wash([[0, '#fffbe2f0'], [0.3, '#f8f4c6cc'], [0.68, '#e2eca2a2'], [1, '#c8e6867c']], BEAM, [-206, -384], [PATCH.x, PATCH.y], 0.3)
        // Whatever hangs in the hole hangs in the beam as well.
        p.inside(BEAM, () => {
          for (const [x, w, a] of [[-264, 8, '40'], [-240, 4, '30'], [-196, 11, '38'], [-170, 4, '40'], [-152, 6, '30']] as const) {
            const [x1, x2] = [x + 266, x + 280 + w * 0.6]
            p.wash([[0, '#1d4236' + a], [0.8, '#1d42361c'], [1, '#1d423600']], quad([x, -400], [x + w, -400], [x2, -30], [x1, -30]), [-206, -386], [PATCH.x, PATCH.y], 0)
          }
        })
        p.wash([[0, '#dff4ee'], [1, '#ffffff']], HOLE, [-160, -424], [-230, -350], 0)
        p.inside(HOLE, () => {
          // The far side of the shaft, and the trees that look in.
          flat(p, '#93b56c', curve([[-300, -340], [-292, -372], [-262, -366], [-240, -373], [-214, -364], [-190, -370], [-168, -376], [-140, -384], [-110, -384], [-110, -340]],
            true, 3))
          for (const [x, y, s] of [[-276, -372, 12], [-250, -378, 9], [-226, -369, 10], [-194, -373, 8], [-166, -381, 11], [-142, -389, 8]] as const) {
            flat(p, '#3f7a4e', leafy(x, y, s * 1.2, s, 5))
            flat(p, '#a9cb6a', leafy(x - 3, y - 3, s * 0.7, s * 0.55, 4))
          }
        })
        for (const [x, y, long] of [[-284, -388, 50], [-272, -394, 92], [-254, -407, 48], [-240, -413, 80], [-216, -412, 118], [-206, -420, 58], [-184, -414, 88],
          [-162, -409, 136], [-152, -408, 66], [-139, -403, 104], [-127, -389, 54]] as const) {
          // Lianas.
          const swing = (r() - 0.5) * 9
          const vine = curve([[x, y], [x + swing, y + long * 0.5], [x + swing * 0.4, y + long]], false, 6)
          p.line(vine, 1.5, '#17392e')
          for (let i = 1; i < vine.length; i++) {
            const [vx, vy] = vine[i]!
            const s = (2.6 + r() * 3) * (1.1 - (0.4 * i) / vine.length)
            flat(p, i % 3 ? '#1b4435' : '#4c8a52', oval(vx + (i % 2 ? s * 0.8 : -s * 0.8), vy, s, s * 0.55))
          }
        }
      },
    },
    hill: {
      w: 470, h: 190, under: 120,
      draw(p) {
        flat(p, '#091713', oval(6, 26, 226, 42))
        hill(p, second)
        p.inside(LIGHT, () => hill(p, first))
        p.at(STEPS[7]!.x - 2, -STEPS[7]!.up - 1, () => comma(p))
        p.at(HERS.x, frontOf(HERS.step + 1, HERS.x) + WALL + 4, () => her(p), 0, 0.125)
        // The wood round the foot of it stands in the dark, and its tops cut into the light.
        const r = rng(9)
        const front = Array.from({ length: 34 }, (_, i): [number, number, number, number] => {
          const x = -206 + i * 12.6 + (r() - 0.5) * 12
          return [x, 10 + r() * 22, (20 + r() ** 1.7 * 30) * (Math.abs(x - HERS.x) < 26 ? 0.7 : 1), Math.floor(r() * 3.7)]
        })
        for (const [x, y, h, kind] of front.sort((a, b) => a[1] - b[1])) mini(p, x, y, h, kind, second(x, y - h * 0.5))
        LAMPS.forEach(({ x, y, size }, i) => p.at(x, y, () => (i ? walker(p, '#3f6f9e', '#86b3c9', '#f1ead2', false) : walker(p, '#c65a28', '#f0a24a', C.yellow, true)), 0, size))
      },
    },
    giants: {
      // As tall as houses of twenty floors, and nobody has given them a name.
      w: 300, h: 300, under: 60, sharp: 0.7,
      draw(p) {
        const left = [[-0.5, 0], [-0.41, 0.06], [-0.33, 0.16], [-0.29, 0.27], [-0.285, 0.33], [-0.235, 0.4], [-0.2, 0.52], [-0.195, 0.58], [-0.15, 0.65], [-0.11, 0.8],
          [-0.07, 0.9], [-0.02, 0.985], [0.01, 1]] as const
        const right = [[0.04, 0.985], [0.08, 0.88], [0.12, 0.74], [0.165, 0.66], [0.17, 0.6], [0.2, 0.48], [0.26, 0.38], [0.27, 0.31], [0.3, 0.2], [0.38, 0.09], [0.5, 0]] as const
        for (const [x, w, h, tone, rim] of [[98, 92, 150, '#081411', '#0f231c'], [-92, 104, 200, '#081411', '#132a22'], [20, 140, 292, '#091713', '#17332a'],
          [-34, 80, 92, '#070f0d', '#11261e']] as const) {
          const at = ([q, up]: readonly [number, number]): Pt => [x + q * w, 60 - up * (h + 60)]
          flat(p, tone, curve([...left.map(at), ...right.map(at)], false, 4))
          // The light finds the folds on this side, one above the other.
          for (const [a, b] of [[1, 5], [5, 8], [8, 12]] as const) {
            const edge = left.slice(a, b)
            flat(p, rim, [...curve(edge.map(at), false, 4), ...curve(edge.map(([q, up], i): Pt => at([q + 0.085 * Math.sin((Math.PI * (i + 0.3)) / (b - a - 0.4)) + 0.004, up]))
              .reverse(), false, 4)])
          }
        }
      },
    },
    camp: {
      // The only thing in the whole mountain that is warm. Behind it stands one they call the Hand of the Dog.
      w: 380, h: 240, under: 40, sharp: 0.9, draw: camp,
    },
    near1: sheet([650, 330, 300, 600], 474, 21, DIMMER, 60, 0.14),
    near2: sheet([710, 440, 380, 600], 530, 22, DARK, 110),
    // From both ends of it the rock goes on, and under it: as far as the widest window does, and in the pool as well.
    rock: { w: 100, h: 90, under: 17, sharp: 0.02, draw: (p) => flat(p, DARK, rect(-60, -100, 120, 120, 0)) },
    fangs1: fangs(380, 170, 5),
    fangs2: fangs(260, 120, 8),
    pillar,
    almost,
  },
  plain: { wash: [[0, AIR], [0.35, DARK], [1, BLACK]], marks: 'none', ink: DARK },
  bank: { deep: 25, wash: [[0, DIMMER], [1, BLACK]], marks: 'none', ink: DARK },
  near: { wash: [[0, DARK], [1, '#010202']], marks: 'none', ink: DARK, level: true, mirror: 0.66, paint: still },
  road: { tar: '#1a2522', edge: '#0a110f', line: '#1a2522' },
  bare: true,
  lay({ put, live }) {
    const at = 13
    live(at, 0.015, pitch, { rides: 1 })
    // On a phone the name of the place is written over the roof. So there the hole is a little lower, and everything that belongs to it.
    const looks: [Look, number][] = []
    const here = (dx = 0): Look => {
      const look = { across: 0.17, dx, up: 0, size: 1 }
      looks.push([look, dx])
      return look
    }
    // On a wide page there is room to the left of the bike, and something in it. A phone has none.
    const tents: Look = { across: -0.38, rides: 0.45 }
    const late: Look = {}
    live(at, 0.016, ({ g }) => {
      const [left, top, right] = page(g)
      const phone = right - left < 720
      tents.dx = phone ? -9 : 0
      late.dx = phone ? 2.4 : 0
      const lack = phone ? Math.max(0, top + 222 + 423) : 0
      const size = 1 - lack / 900
      for (const [look, dx] of looks) Object.assign(look, { size, dx: dx * size, up: Math.min(0, -(lack - 423 * (1 - size)) / 100) })
    }, { rides: 1 })
    put('air', at, 0.02, { across: 0.17, size: 10 })
    put('walls', at, 0.025, here())
    put('beam', at, 0.04, here())
    live(at, 0.04, shaft, here())
    put('hill', at, 0.04, here())
    live(at, 0.041, lamps, here())
    put('near1', at, 0.09, here(-0.4))
    put('near2', at, 0.18, here(-0.85))
    for (const [dx, up] of [[-11.7, 0], [10, 0], [-0.85, -10.3]] as const) put('rock', at, 0.18, { across: 0.17, dx, up, size: 9 })
    put('giants', at, 0.24, { across: 0.17, dx: 4.4 })
    put('camp', at, 0.2, tents)
    put('fangs1', 9, 0.6, { hang: true })
    put('fangs2', 17, 0.72, { hang: true, flip: true })
    put('pillar', 3, 0.66)
    put('almost', 22, 0.6, late)
    live(at, 1.78, drop, { across: 0.17, dx: -0.2, rides: 0.972, when: [-99, 9] })
  },
}

const frac = (v: number): number => v - Math.floor(v)

/** The page, seen from where something stands: how far it goes to the left, up, to the right and down. */
const page = (g: CanvasRenderingContext2D): readonly [left: number, top: number, right: number, foot: number] => {
  const m = g.getTransform()
  return [-m.e / m.a, -m.f / m.d, (g.canvas.width - m.e) / m.a, (g.canvas.height - m.f) / m.d]
}
/** The dark itself. It has no edge, however wide a window somebody opens. */
function pitch({ g }: Live): void {
  const [left, top, right, foot] = page(g)
  g.fillStyle = DARK
  g.fillRect(left, top, right - left, foot - top)
}
/** Everything in the light moves, and none of it is in a hurry: far down it is a house of forty floors to the ground. */
function shaft({ g, time }: Live): void {
  g.save()
  g.beginPath()
  BEAM.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.clip()
  // Up there clouds pass over the hole, and one ray after another gets stronger for a while.
  for (const [i, [x, w]] of ([[-281, 15], [-226, 24], [-184, 12], [-146, 9]] as const).entries()) {
    const ray = g.createLinearGradient(-206, -384, PATCH.x, PATCH.y)
    ray.addColorStop(0.03, '#fffde800')
    ray.addColorStop(0.16, '#fffde8')
    ray.addColorStop(1, '#f2f3a800')
    g.globalAlpha = 0.1 + 0.34 * (0.5 + 0.5 * Math.sin(time * (0.42 + i * 0.07) + i * 1.9)) ** 1.5
    g.fillStyle = ray
    g.beginPath()
    for (const [a, b] of [[x, -412], [x + w, -412], [x + w * 1.3 + 268, -30], [x + 264, -30]] as const) g.lineTo(a, b)
    g.fill()
  }
  // Breath of the river, which does not know yet that it is mist. You see it only where the light is.
  for (let i = 0; i < 5; i++) {
    const q = frac(i / 5 + time * 0.006)
    g.save()
    g.translate(-215 + q * 250 + Math.sin(time * 0.2 + i * 2) * 14, -330 + q * 262 + (i % 3) * 14)
    g.scale(1.2, 0.08 + (i % 3) * 0.03)
    const soft = g.createRadialGradient(0, 0, 0, 0, 0, 120)
    soft.addColorStop(0, '#fdffe6')
    soft.addColorStop(1, '#fdffe600')
    g.globalAlpha = 0.34 * Math.sin(q * Math.PI)
    g.fillStyle = soft
    g.fillRect(-120, -120, 240, 240)
    g.restore()
  }
  // Dust, or spores, or whatever it is that turns gold. It sinks as slowly as the light lets it, and most of it has all day.
  g.fillStyle = '#fffbd6'
  for (let i = 0; i < 74; i++) {
    const near = i % 9 === 0
    const q = frac(i * 0.7549 + time * (0.0036 + (i % 5) * 0.0011))
    const side = frac(i * 0.5698) - 0.5
    const [x, y] = [-206 + q * 232 + side * 158 + Math.sin(time * 0.31 + i * 1.7) * 7, -384 + q * 326 + Math.cos(time * 0.23 + i) * 6]
    g.globalAlpha = (near ? 0.3 : 0.9) * Math.max(0, Math.sin(q * Math.PI)) ** 0.7 * (0.5 + 0.5 * Math.sin(time * 0.9 + i * 2.4))
    g.beginPath()
    g.arc(x, y, near ? 2.5 : 0.7 + (i % 3) * 0.28, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
  thread(g, time)
}

/** Where the thread of water comes over the edge, where it falls out of the light, and where it is down. */
const FALLS = { x: -151, from: -369, dark: -164, to: -30 }
/** A stream from the forest above. It is a river when it rains. In January it is a thread, and nobody knows how long it has been falling. */
function thread(g: CanvasRenderingContext2D, time: number): void {
  const { x, from, dark, to } = FALLS
  const sway = (y: number): number => x + Math.sin(time * 0.5 + (y - from) * 0.011) * 3.4 * ((y - from) / (to - from)) ** 1.4
  g.fillStyle = '#fdfff4'
  const strand = (y0: number, y1: number, w0: number, w1: number): void => {
    g.beginPath()
    g.moveTo(sway(y0) - w0, y0)
    g.quadraticCurveTo(sway((y0 + y1) / 2) - w1, (y0 + y1) / 2, sway(y1) - w1, y1 - w1)
    g.quadraticCurveTo(sway(y1), y1 + w1 * 1.8, sway(y1) + w1, y1 - w1)
    g.quadraticCurveTo(sway((y0 + y1) / 2) + w1, (y0 + y1) / 2, sway(y0) + w0, y0)
    g.fill()
  }
  for (const [y0, y1, a] of [[from, dark, 0.6], [dark, to, 0.16]] as const) {
    g.globalAlpha = a
    strand(y0, y1, y0 === from ? 0.7 : 1.2, y0 === from ? 1.2 : 1.7)
  }
  // It comes down in gusts, head first and thinning out behind, faster and faster and further and further apart.
  const fall = (q: number): number => from + (to - from) * (0.35 * q + 0.65 * q * q)
  for (let i = 0; i < 7; i++) {
    const q = frac(i / 7 + time * 0.12)
    const [head, tail] = [fall(q), fall(Math.max(0, q - 0.11))]
    for (const [y0, y1, a] of [[tail, Math.min(head, dark), 0.95], [Math.max(tail, dark), head, 0.34]] as const) {
      if (y1 - y0 < 5) continue
      g.globalAlpha = a
      strand(y0, y1, 0.3, 1.1 + q * 1.2)
    }
  }
  // Where it is down, there is always a little cloud.
  for (let i = 0; i < 3; i++) {
    const q = frac(i / 3 + time * 0.16)
    g.globalAlpha = 0.2 * Math.sin(q * Math.PI)
    g.fillStyle = '#cfe6d2'
    g.beginPath()
    g.ellipse(x + (i - 1) * 7, to + 6 - q * 16, 9 + q * 12, 4 + q * 6, 0, 0, Math.PI * 2)
    g.fill()
  }
}

/** Two lamps, good for eighty metres each. In here that is nothing, but it is something to look along. */
function lamps({ g, time }: Live): void {
  g.globalCompositeOperation = 'lighter'
  LAMPS.forEach(({ x, y, size, lamp, aim, wide, long }, i) => {
    const [lx, ly] = [x + lamp[0] * size, y + lamp[1] * size]
    const turn = aim + Math.sin(time * 0.33 + i * 2.3) * 0.2 + Math.sin(time * 0.81 + i) * 0.05
    const cone = g.createRadialGradient(lx, ly, 0, lx, ly, long)
    cone.addColorStop(0, '#ffeeb0c0')
    cone.addColorStop(0.3, '#f7dc8a50')
    cone.addColorStop(1, '#e8c86a00')
    g.fillStyle = cone
    g.beginPath()
    g.moveTo(lx, ly)
    g.arc(lx, ly, long, turn - wide, turn + wide)
    g.fill()
    const halo = g.createRadialGradient(lx, ly, 0, lx, ly, 8)
    halo.addColorStop(0, '#fff6d0')
    halo.addColorStop(0.16, '#ffe9a088')
    halo.addColorStop(1, '#ffdc8000')
    g.fillStyle = halo
    g.fillRect(lx - 8, ly - 8, 16, 16)
  })
}

/** The pool is black and very still. A few cuts of the knife go through what it holds. */
function still({ g, w, top, foot, time }: Field): void {
  g.fillStyle = BLACK
  g.beginPath()
  const many = Math.min(84, 22 + w / 20)
  for (let i = 1; i <= many; i++) {
    const t = frac(i * 0.7549) ** 0.8
    const y = top + 3 + t * (foot - top)
    const [long, high] = [(10 + t * 60) * (0.3 + frac(i * 0.37) ** 2 * 1.4), 0.5 + t * 1.7]
    const x = frac(i * 0.5698) * (w + 80) - 40 + Math.sin(time * 0.5 + i) * 3
    g.moveTo(x - long, y)
    g.quadraticCurveTo(x, y - high * 1.6, x + long, y)
    g.quadraticCurveTo(x, y + high * 1.6, x - long, y)
  }
  g.fill()
}

/** One drop. It falls for half a second, and the pool remembers it for three. */
function drop({ g, time }: Live): void {
  const t = time % 4.4
  if (t < 0.55) {
    const y = -900 * (1 - (t / 0.55) ** 2)
    g.fillStyle = '#e8f6e4'
    g.beginPath()
    g.ellipse(0, y, 1.3, 9, 0, 0, Math.PI * 2)
    g.fill()
    return
  }
  const age = t - 0.55
  for (const late of [0, 0.3, 0.62]) {
    const q = (age - late) / 2.6
    if (q <= 0 || q >= 1) continue
    const r = 8 + 118 * q ** 0.62
    // A dark ring and a light one, thick in front and behind and thin at the sides, as rings are.
    for (const [colour, out, a] of [[BLACK, 1.12, 0.9], ['#e2f5d6', 1, 0.8]] as const) {
      g.globalAlpha = (1 - q) ** 1.3 * a
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(0, 0, r * out, r * out * 0.21, 0, 0, Math.PI * 2)
      g.ellipse(0, 0, r * out - 1.5, Math.max(0, r * out * 0.21 - 3 * (1 - q * 0.5)), 0, 0, Math.PI * 2, true)
      g.fill()
    }
  }
}

export { doong as land }
