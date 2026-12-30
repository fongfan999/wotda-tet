import { hooded } from '../art/hooded.ts'
import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Cut, Field, Land, Live } from './land.ts'

/**
 * Lý Sơn at two in the afternoon: an island that a few volcanoes have made and garlic has made known. White coral sand, black stone, glass-green
 * water, and between the walls the beds in rows. The harvest comes after Tết; what is sold now is last year's, by those who counted well.
 */

const HAZE = '#f2f4dc'
const SKY = [[0, '#0c5d92'], [0.28, '#1f8dbd'], [0.62, '#86cfd2'], [1, '#f4f2d4']] as const
const SEA = { far: '#2f93b4', deep: '#1f86a4', green: '#35b0a8', shoal: '#7fdcc4', pale: '#c8f2dc', foam: '#fffdf2' }
/** Lava: never quite black, brown where the sun is on it and violet where it is not. */
const LAVA = { glint: '#c9a47a', lit: '#96765c', warm: '#6d564e', mid: '#4c404c', dark: '#332b38', deep: '#211b26' }
const SAND = { lit: '#fffaea', mid: '#f3e8cb', shade: '#d9c8a4' }
const LEAF = { lit: '#b4d65c', leaf: '#7cb84a', mid: '#4d9a4c', shade: '#2f7550', deep: '#28584a' }
const GARLIC = { skin: '#fbf4e6', shade: '#dccadb', line: '#a98aa8', straw: '#d2b45e' }
const KEY = '#2a2c44'

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

// Shapes ----------------------------------------------------------------------------------------

const up = (points: readonly (readonly [number, number])[]): Pt[] => points.map(([x, h]): Pt => [x, -h])

/** The height on the page of a line that runs from left to right. */
const heightAt = (line: Path, x: number): number => {
  const i = line.findIndex(([a]) => a >= x)
  if (i < 1) return line.at(i)![1]
  const [[a, from], [b, to]] = [line[i - 1]!, line[i]!]
  return from + ((to - from) * (x - a)) / (b - a || 1)
}

/** A stone that nobody has cut. */
const stone = (x: number, y: number, rx: number, ry: number, seed: number): Pt[] =>
  curve(Array.from({ length: 7 }, (_, i): Pt => { const [a, k] = [(i / 7) * Math.PI * 2 + hash(seed) * 2, 0.78 + hash(seed + i * 3.3) * 0.36]; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] }), true, 3)

/** Lava inside a shape: lumps upon lumps, as it cooled. `sun` says how much light there is at a point, 0 to 1. */
function lava(p: Print, area: Path, [x0, y0, x1, y1]: readonly [number, number, number, number], step: number, seed: number, sun: (x: number, y: number) => number): void {
  p.block(LAVA.dark, area, 0.2)
  p.inside(area, () => {
    const tones = [LAVA.deep, LAVA.dark, LAVA.mid, LAVA.warm, LAVA.lit, LAVA.glint]
    for (let row = 0, y = y0; y < y1; y += step * 0.7, row++) for (let i = 0, x = x0 + (row % 2) * step * 0.5; x < x1; x += step, i++) {
      const s = seed + row * 41 + i * 7
      const [cx, cy, r] = [x + (hash(s) - 0.5) * step * 0.7, y + (hash(s + 1) - 0.5) * step * 0.5, step * (0.5 + hash(s + 2) * 0.34)]
      const k = Math.max(0, Math.min(0.99, sun(cx, cy) + (hash(s + 3) - 0.5) * 0.24)) * 5
      const t = Math.floor(k)
      p.fill(tones[Math.max(0, t - 1)]!, stone(cx + 2, cy + 3, r, r * 0.82, s), 0).fill(tones[t]!, stone(cx - 0.6, cy - 0.8, r * 0.88, r * 0.7, s), 0)
      if (hash(s + 5) < 0.62) p.fill(tones[Math.min(5, t + 1)]!, stone(cx - r * 0.24, cy - r * 0.28, r * 0.46, r * 0.3, s + 9), 0)
      // Bubbles that never got out.
      if (hash(s + 6) < 0.3) p.fill(LAVA.deep, oval(cx + r * 0.2, cy + r * 0.12, r * 0.15, r * 0.11), 0)
    }
  })
}

// Garlic ------------------------------------------------------------------------------------------

const bulb = (p: Print, x: number, y: number, r: number, turn = 0, width = 1.5): Print => p.at(x, y, () => {
  const skin = curve([[-r * 0.1, -r * 1.5], [r * 0.12, -r * 1.5], [r * 0.24, -r * 0.92], [r * 0.94, -r * 0.24], [r * 0.74, r * 0.6], [0, r * 0.82], [-r * 0.74, r * 0.6], [-r * 0.94, -r * 0.24], [-r * 0.24, -r * 0.92]], true, 4)
  p.shape(GARLIC.skin, skin, width)
  if (r > 4) p.fill(GARLIC.shade, curve([[r * 0.34, -r * 0.6], [r * 0.82, -r * 0.2], [r * 0.64, r * 0.5], [r * 0.2, r * 0.66], [r * 0.5, 0]], true, 4), 0)
    .lines([curve([[0, -r * 1.1], [-r * 0.42, -r * 0.2], [-r * 0.24, r * 0.66]], false, 3), curve([[r * 0.06, -r * 1.1], [r * 0.4, -r * 0.2], [r * 0.24, r * 0.66]], false, 3)], Math.max(0.7, r * 0.1), GARLIC.line)
}, turn)

/** A string of garlic: so many pairs, from the top down, tied with its own leaves. */
function garland(p: Print, x: number, y: number, pairs: number, r: number, swing = 0): void {
  p.lines([[[x, y - r], [x - 3, y - r * 2.6]], [[x, y - r], [x + 3, y - r * 2.8]], [[x, y - r], [x + 0.5, y - r * 3]]], 2.2, GARLIC.straw)
  for (let i = pairs - 1; i >= 0; i--) {
    const [cx, cy] = [x + swing * i * i * 0.18, y + i * r * 1.34]
    for (const s of [-1, 1]) bulb(p, cx + s * r * 0.72, cy + (s > 0 ? r * 0.3 : 0), r, -s * 0.7, 1.4)
  }
}

// People ----------------------------------------------------------------------------------------

type Mouth = 'smile' | 'laugh' | 'oh' | 'shut'
/** A head that looks to the left (-1), at you (0) or to the right (1). */
function head(p: Print, x: number, y: number, r: number, look = 0, mouth: Mouth = 'smile', hair: string = C.black): void {
  const f = look * r * 0.34
  p.shape(C.skin, oval(x, y, r * 0.94, r), Math.max(1.3, r * 0.16))
  p.fill(hair, curve([[x - r * 1.02, y - r * 0.02], [x - r * 0.98, y - r * 0.72], [x - r * 0.3, y - r * 1.14], [x + r * 0.5, y - r * 1.06], [x + r * 1.02, y - r * 0.5],
    [x + r, y - r * 0.02], [x + r * 0.62 + f * 0.6, y - r * 0.5], [x - r * 0.5 + f * 0.6, y - r * 0.5]], true, 4), 0)
  for (const s of [-1, 1]) {
    const [ex, ey] = [x + f + s * r * 0.36, y + r * 0.06]
    if (mouth === 'shut') p.line(curve([[ex - r * 0.17, ey], [ex, ey + r * 0.09], [ex + r * 0.17, ey]], false, 3), Math.max(1, r * 0.12))
    else p.dot(ex, ey, Math.max(0.9, r * (mouth === 'oh' ? 0.14 : 0.11)))
  }
  if (mouth === 'laugh') p.shape(C.red, curve([[x + f - r * 0.32, y + r * 0.36], [x + f, y + r * 0.44], [x + f + r * 0.32, y + r * 0.36], [x + f, y + r * 0.82]], true, 4), 1.1)
  else if (mouth === 'oh') p.fill(C.black, oval(x + f, y + r * 0.52, r * 0.15, r * 0.2), 0)
  else p.line(curve([[x + f - r * 0.28, y + r * 0.46], [x + f, y + r * 0.6], [x + f + r * 0.28, y + r * 0.46]], false, 3), Math.max(1, r * 0.11))
}

const nonLa = (p: Print, x: number, y: number, r: number, tilt = 0): Print =>
  p.at(x, y, () => p.shape('#f6e0ac', [[-r, 0], [-r * 0.1, -r * 0.88], [r * 0.1, -r * 0.88], [r, 0], [0, r * 0.2]], 2)
    .fill('#d8b070', [[r * 0.12, -r * 0.8], [r * 0.94, -1], [r * 0.3, r * 0.1]], 0)
    .lines([[[-r * 0.5, -r * 0.04], [0, -r * 0.84]], [[r * 0.5, -r * 0.04], [0, -r * 0.84]]], 1), tilt)

const limb = (p: Print, path: Path, colour: string, width = 8): Print => p.line(path, width + 3.8).line(path, width, colour)
const arm = (p: Print, path: Path, cloth: string, width = 8): Print => {
  const [x, y] = path.at(-1)!
  return limb(p, path, cloth, width).dot(x, y, width * 0.72).dot(x, y, width * 0.5, C.skin)
}

interface Folk {
  coat: string
  legs: string
  shoes?: string
  dots?: string
  look?: number
  mouth?: Mouth
  hair?: string
  scarf?: string
  /** On a low stool, with the knees to this side. */
  sits?: 1 | -1
  behind?: Path
  before?: Path
  bare?: boolean
}
/** Somebody 154 high, or 110 on a stool. */
function folk(p: Print, o: Folk): void {
  const { coat, legs, look = 0, mouth = 'smile', hair = C.black, sits } = o
  const Y = (y: number): number => y + (sits ? 44 : 0)
  const sleeve = o.bare ? C.skin : coat
  if (o.behind) arm(p, o.behind, sleeve)
  if (sits) {
    const s = sits
    p.shape(legs, curve([[-s * 15, -16], [-s * 15, -30], [s * 10, -36], [s * 34, -34], [s * 36, -24], [s * 33, -8], [s * 22, -8], [s * 21, -20], [s * 2, -17]], true, 4), 2.2)
      .shape(o.shoes ?? '#c9604a', rect(s * 29 - 9, -8, 19, 6, 2), 1.6)
  } else for (const s of [-1, 1]) p.shape(legs, curve([[s * 9 - 9, -72], [s * 9 + 9, -72], [s * 9 + 9, -40], [s * 9 + 7, -12], [s * 9 - 7, -12], [s * 9 - 9, -40]], true, 3), 2.2)
    .shape(C.skin, rect(s * 9 - 4, -12, 7, 8, 1), 1.5).shape(o.shoes ?? '#c9604a', rect(s * 9 - 8, -5, 16, 5, 2), 1.6)
  p.shape(coat, curve([[-19, Y(-64)], [-19, Y(-106)], [-11, Y(-124)], [11, Y(-124)], [19, Y(-106)], [20, Y(-64)]], true, 5), 2.4)
  if (o.dots) for (const [x, y] of [[-12, -76], [3, -84], [13, -72], [-9, -98], [9, -106], [-3, -114], [14, -92]] as const) p.dot(x, Y(y), 2.6, o.dots)
  head(p, look * 2, Y(-139), 15, look, mouth, hair)
  if (o.scarf) p.shape(o.scarf, curve([[-14, Y(-128)], [0, Y(-122)], [14, Y(-128)], [13, Y(-117)], [2, Y(-108)], [-12, Y(-117)]], true, 4), 1.7)
  if (o.before) arm(p, o.before, sleeve)
}

/** Somebody far away. */
function tiny(p: Print, x: number, y: number, h: number, coat: string, hat = false): void {
  p.fill(KEY, [[x - h * 0.12, y], [x - h * 0.12, y - h * 0.46], [x + h * 0.12, y - h * 0.46], [x + h * 0.12, y]], 0)
  p.fill(coat, curve([[x - h * 0.17, y - h * 0.3], [x - h * 0.18, y - h * 0.68], [x, y - h * 0.8], [x + h * 0.18, y - h * 0.68], [x + h * 0.17, y - h * 0.3]], true, 3), 0)
  p.dot(x, y - h * 0.88, h * 0.125, C.skin).dot(x, y - h * 0.95, h * 0.11, '#2a2230')
  if (hat) p.fill('#f6e0ac', [[x - h * 0.24, y - h * 0.88], [x, y - h * 1.12], [x + h * 0.24, y - h * 0.88]], 0)
}

// The gate the lava left ---------------------------------------------------------------------------

const broken = (line: Path, by: number, seed: number): Pt[] => line.map(([x, y], i): Pt => (y > -8 ? [x, y] : [x + (hash(i * 1.7 + seed) - 0.5) * by, y + (hash(i * 2.9 + seed) - 0.5) * by]))
const BACK = broken(curve(up([[-336, -10], [-328, 26], [-306, 58], [-300, 100], [-282, 128], [-250, 138], [-240, 176], [-226, 232], [-196, 262], [-176, 300], [-132, 322], [-84, 326], [-46, 346], [6, 344], [44, 326], [88, 316], [118, 284], [130, 246], [152, 214],
  [148, 168], [138, 128], [152, 82], [150, 46], [172, 20], [182, -10]]), false, 5), 7, 2)
const HOLLOW = broken(curve(up([[86, -10], [78, 30], [92, 66], [84, 112], [92, 146], [66, 188], [28, 196], [-6, 216], [-52, 206], [-92, 172], [-104, 138], [-134, 108], [-128, 66], [-150, 34], [-146, -10]]), false, 5), 5, 9)
const GATE: Path = [...BACK, ...HOLLOW]

/** The light at a point of the gate: from above and from the left, and hardly any under the arch. */
const daylight = (x: number, y: number): number => {
  const top = y - heightAt(BACK, x)
  const crown = top < 26 ? 0.86 : top < 58 ? 0.6 : top < 96 ? 0.36 : 0.2
  // Left of the hollow the rock has two faces, and the edge between them runs down from the ledge.
  if (x < -120) return x < -206 + (y + 140) * 0.12 ? Math.max(crown, 0.68) : Math.max(crown * 0.9, 0.24)
  if (x > 74) return x < 100 ? 0.16 : x < 126 ? Math.max(crown, 0.58) : Math.max(crown * 0.7, 0.26)
  return crown
}

const REEF = [[-372, 8, 26, 15], [-340, 4, 30, 22], [-304, 10, 34, 24], [-262, 14, 36, 20], [-214, 15, 34, 19], [-170, 12, 30, 21], [-140, 16, 24, 13], [92, 14, 24, 14], [124, 12, 30, 22], [164, 14, 34, 21], [206, 10, 32, 18], [246, 12, 28, 13],
  [286, 9, 32, 16], [328, 11, 26, 10], [364, 9, 20, 8]] as const

const gate: Cut = {
  w: 790, h: 356, under: 44,
  draw(p) {
    // What the sea has ground out of coral, up to the threshold.
    p.fill(SAND.shade, curve([[-300, 14], [-150, 2], [-20, -5], [90, 0], [210, 12], [150, 30], [-20, 38], [-210, 30]], true, 6), 0)
      .fill(SAND.lit, curve([[-270, 14], [-150, 2], [-20, -6], [90, -1], [190, 12], [120, 24], [-30, 31], [-190, 25]], true, 6), 0)
    p.at(68, -1, () => hooded(p), 0, 0.2)
    lava(p, GATE, [-340, -352, 196, 12], 40, 3, daylight)
    p.inside(GATE, () => { for (let i = 0; i < 130; i++) { const [x, y, r] = [-330 + hash(i * 3.1) * 520, -340 + hash(i * 5.3) * 346, 5 + hash(i * 1.3) * 7]; const k = Math.max(0, Math.min(4, Math.floor((daylight(x, y) + (hash(i) - 0.5) * 0.3) * 5))); p.fill([LAVA.deep, LAVA.deep, LAVA.dark, LAVA.mid, LAVA.mid][k]!, stone(x + 1.2, y + 1.6, r, r * 0.76, i), 0).fill([LAVA.dark, LAVA.mid, LAVA.warm, LAVA.lit, LAVA.glint][k]!, stone(x, y, r * 0.86, r * 0.66, i), 0) } })
    p.inside(GATE, () => {
      // Cracks where it will break one day. Nobody is allowed to stand on it any more.
      for (const path of [[[-150, -318], [-136, -280], [-146, -246], [-112, -200], [-104, -160]], [[30, -340], [22, -300], [40, -262], [28, -200]], [[-262, -140], [-222, -132], [-208, -92], [-216, -44], [-190, 0]], [[122, -276], [104, -236], [112, -190], [96, -150]]] as const)
        p.line(curve(path, false, 5), 4, LAVA.deep)
      // Green light from the water, on the underside.
      p.faint(0.42, () => p.fill('#6fd0b4', [...HOLLOW.slice(10, 58), ...HOLLOW.slice(10, 58).map(([x, y], i): Pt => [x * 1.05, y - 9 - 4 * Math.sin(i * 0.9)]).reverse()], 0))
      p.faint(0.5, () => p.fill('#8aa05a', [[-330, 14], ...curve([[-330, -22], [-270, -30], [-220, -16], [-170, -26], [-120, -12], [-120, 14]], false, 5)], 0).fill('#8aa05a', [[80, 14], ...curve([[80, -12], [110, -26], [150, -18], [190, -10], [190, 14]], false, 5)], 0))
    })
    // Sun along the top, and a little that has found a crack to grow in.
    p.fill(LAVA.glint, [...BACK.slice(4, 88), ...BACK.slice(4, 88).map(([x, y], i): Pt => [x + 2, y + 5 + hash(i * 1.7) * 5]).reverse()], 0)
    for (const [i, x] of [-274, -262, -150, -138, -60, -48, 94, 104].entries()) {
      const y = heightAt(BACK, x) + 6
      p.lines([-1, 0, 1].map((s): Path => curve([[x + s * 3, y], [x + s * 6, y - 9 - hash(i) * 5], [x + s * 12, y - 12]], false, 3)), 3, i % 2 ? LEAF.mid : LEAF.leaf)
    }
    for (const [i, [x, y, rx, ry]] of REEF.entries()) lava(p, stone(x, y, rx * 1.15, ry * 1.2, i * 13 + 2), [x - rx * 1.4, y - ry * 1.5, x + rx * 1.4, y + ry * 1.5], 15, i * 90, (a, b) => 0.62 - (b - y + ry * 0.6) * 0.022 - (a - x) * 0.006)
    // The picture that everybody takes, and how it is taken.
    p.at(-6, 14, () => {
      p.fill('#e9e2ee', curve([[2, -118], [38, -96], [74, -60], [112, -12], [60, -2], [8, -6]], true, 5), 0)
      p.shape('#fffdf6', curve([[-12, -88], [12, -88], [20, -44], [40, 0], [-34, 2], [-18, -44]], true, 4), 2.6)
      p.shape('#fffdf6', curve([[-12, -84], [-13, -110], [-8, -122], [8, -122], [13, -110], [12, -84]], true, 4), 2.6)
      head(p, -2, -138, 14.4, -0.8, 'laugh')
      p.fill('#fffdf6', curve([[-10, -150], [4, -156], [18, -142], [26, -112], [12, -120], [8, -146]], true, 4), 0)
      p.at(-40, 0, () => folk(p, { coat: '#2f4a7a', legs: '#2f4a7a', shoes: '#2a2230', look: 0.9, before: [[12, -112], [24, -92], [36, -84]] }))
      p.dot(-2, -80, 7, C.red).dot(6, -84, 6, '#ffd23f').dot(-6, -86, 5, '#f7a6b8')
    }, 0, 0.36)
    p.at(-104, 21, () => {
      p.shape('#4a5f7a', curve([[-86, -14], [-30, -22], [-26, -6], [-84, -2]], true, 4), 2.6).shape('#e8743b', curve([[-36, -20], [6, -30], [22, -22], [16, -8], [-34, -4]], true, 4), 2.6)
      head(p, 30, -34, 14, 1)
      p.shape('#f0c84a', curve([[18, -40], [20, -50], [34, -52], [46, -44], [54, -42], [42, -38]], true, 4), 2)
      p.shape('#3a3440', rect(46, -40, 20, 15, 2), 2).dot(68, -32, 5)
      arm(p, [[14, -20], [30, -12], [50, -24]], '#e8743b')
    }, 0, 0.36)
  },
}

/** It breathes in and out at its foot. */
const wash = ({ g, time }: Live): void => {
  g.fillStyle = SEA.foam
  for (const [x, y, rx, ry] of REEF) {
    const k = 0.5 + 0.5 * Math.sin(time * 0.8 + x * 0.02)
    g.globalAlpha = 0.65 + 0.35 * k
    g.beginPath()
    g.moveTo(x - rx * 1.3 - 4 * k, y + ry * 0.7)
    g.quadraticCurveTo(x - rx * 0.4, y + ry * (0.62 - 0.24 * k), x + rx * 0.3, y + ry * 0.76)
    g.quadraticCurveTo(x + rx, y + ry * 0.6, x + rx * 1.4 + 4 * k, y + ry * 0.74)
    g.quadraticCurveTo(x + rx * 0.4, y + ry * 1.06, x - rx * 1.3 - 4 * k, y + ry * 0.7)
    g.fill()
  }
  g.globalAlpha = 1
}

// The crater and its cliff ---------------------------------------------------------------------------

const RIM = curve(up([[-372, -4], [-340, 24], [-296, 62], [-250, 104], [-206, 152], [-166, 196], [-132, 224], [-104, 230], [-72, 216], [-34, 200], [8, 198], [46, 212], [84, 240], [116, 256], [146, 254], [170, 236], [184, 204], [188, 168], [204, 130], [200, 84], [218, 40], [230, -4]]), false, 5)
const FACE: Path = [...curve(up([[-130, -6], [-108, 44], [-74, 88], [-40, 116], [-6, 134], [30, 160], [70, 176], [104, 204], [146, 222], [178, 218]]), false, 5), ...RIM.filter(([x, y]) => x > 178 && y > -220), [230, 8]]
/** Ash on lava on ash: what came down in one week, and lies there since. */
const LAYERS = ['#43384a', '#7d5f54', '#c39465', '#5a4752', '#a37c5e', '#e0b980', '#6b5454', '#94705a', '#3d3444', '#c9a06e', '#7d6058', '#584652', '#d6ad76', '#8a6a58', '#4a3d4c', '#a98260', '#e3c08a', '#6b5454']

const crater: Cut = {
  w: 760, h: 266, under: 16, sharp: 0.94,
  draw(p) {
    const hill: Path = [...RIM, [230, 10], [-372, 10]]
    // The other side of the rim, seen over this one.
    p.fill('#5f9a72', curve(up([[-140, 190], [-100, 236], [-50, 228], [10, 214], [60, 226], [110, 246], [120, 190]]), true, 5), 0)
    p.block(LEAF.mid, hill, 0.3)
    p.inside(hill, () => {
      p.fill(LEAF.leaf, curve(up([[-390, -10], [-300, 66], [-206, 160], [-132, 236], [-96, 238], [-92, 196], [-130, 150], [-150, 96], [-196, 54], [-220, -10]]), true, 5), 0)
      p.fill(LEAF.lit, curve(up([[-390, -10], [-300, 66], [-206, 160], [-140, 234], [-128, 214], [-176, 156], [-214, 96], [-270, 44], [-310, -10]]), true, 5), 0)
      p.fill(LEAF.lit, curve(up([[40, 214], [84, 244], [120, 262], [150, 258], [120, 236], [86, 216]]), true, 5), 0)
      p.fill(LEAF.shade, curve(up([[-96, 212], [-40, 192], [20, 188], [60, 200], [96, 216], [60, 178], [0, 150], [-60, 128], [-100, 96], [-124, 60], [-116, 130], [-104, 176]]), true, 5), 0)
      // Terraces of wild grass, grazed by nobody but goats that are nobody's.
      for (let i = 0; i < 46; i++) { const x = -340 + hash(i * 3.1) * 470; const y = heightAt(RIM, x) + 12 + hash(i * 1.7) * 90; if (y < -6) p.line(curve([[x, y], [x + 7, y - 3], [x + 16, y - 1]], false, 3), 1.6, i % 3 ? LEAF.shade : '#d3e681') }
    })
    p.block('#7d5f54', FACE, 0.2)
    p.inside(FACE, () => {
      // Three slabs that slipped past one another: the same layers in each, but never at the same height.
      const slabs = [{ from: -140, to: 24, drop: -10, lean: 0.2, sun: 0 }, { from: 6, to: 116, drop: 8, lean: 0.12, sun: 0.16 }, { from: 98, to: 240, drop: -6, lean: 0.02, sun: -0.2 }] as const
      for (const [n, { from, to, drop, lean, sun }] of slabs.entries()) {
        const side = [[from, 12], [from + 10, -60], [from - 4, -110], [from + 12, -170], [from + 4, -270], [to, -270], [to + 8, -160], [to - 8, -90], [to + 6, 12]] as const
        p.inside(side, () => {
          let h = -20
          for (let k = 0; k < 40; k++) {
            const thick = 2.6 + hash(k * 5.1) ** 2 * 13
            const line = (at: number): Pt[] => curve(Array.from({ length: 9 }, (_, i): Pt => { const x = from - 10 + (i * (to - from + 24)) / 8; return [x, -(at + drop + (x - from) * lean + Math.sin(i * 1.1 + k * 0.13 + n * 2) * 3.4)] }), false, 3)
            const tone = LAYERS[k % LAYERS.length]!
            p.fill(sun < 0 ? blend(tone, '#2a2238', -sun * 2.2) : blend(tone, '#ffe2a8', sun), [...line(h), ...line(h + thick + 1).reverse()], 0)
            // Every hard layer stands out a little and throws its shadow on the soft one below.
            if (thick > 7) p.fill('#2f2638', [...line(h + 0.4), ...line(h - 1.8).map(([x, y], i): Pt => [x, y + hash(i + k) * 1.8]).reverse()], 0)
            h += thick
          }
          // What the rain has cut, always from the top down.
          for (let i = 0; i < 4; i++) { const [x, t] = [from + 18 + (i * (to - from)) / 4 + hash(i + n * 5) * 12, 60 + hash(i * 3 + n) * 120]; p.fill(blend('#2f2638', '#7d5f54', 0.2), curve([[x, -t - 60], [x + 5, -t - 20], [x + 3, -t + 20], [x + 8, -t + 62], [x + 1, -t + 24], [x - 1, -t - 18]], true, 4), 0) }
        })
        if (n) p.line(curve([[from + 4, -270], [from + 12, -170], [from - 4, -110], [from + 10, -60], [from, 12]], false, 5), 4.4, '#2a2238')
      }
      // The hollow that gave the cliff its name: people fish from it.
      p.fill('#241c30', curve([[14, 10], [10, -18], [28, -38], [64, -46], [100, -40], [122, -20], [124, 10]], true, 5), 0)
      for (const [i, y] of [-34, -25, -17].entries()) p.line(curve([[20 + i * 2, y + 6], [60, y - 5], [116 - i * 2, y + 3]], false, 4), 2.2, ['#8a6a58', '#5a4752', '#6b5454'][i])
      p.faint(0.6, () => p.fill('#8fae4f', curve([[-130, 10], [-120, -10], [-70, -6], [-10, -13], [40, -5], [120, -10], [230, -8], [230, 10]], true, 5), 0))
    })
    // Grass hangs over the edge.
    const brow = FACE.slice(0, 46)
    p.fill(LEAF.mid, [...brow.map(([x, y]): Pt => [x, y - 5]), ...brow.map(([x, y], i): Pt => [x + 3, y + 4 + hash(i * 2.3) * 13]).reverse()], 0)
    p.fill(SAND.lit, curve([[-190, 12], [-90, 3], [40, 1], [160, 3], [250, 11], [120, 15], [-60, 16]], true, 5), 0)
    for (const [i, x] of [-122, -84, 138, 166, 196, 214].entries()) p.fill(LAVA.dark, stone(x, 5, 13 + hash(i) * 9, 9, i), 0).fill(LAVA.lit, stone(x - 3, 2, 8 + hash(i) * 6, 5, i), 0)
    for (const [x, c, hat] of [[-40, '#d2452f', false], [-30, '#fffaf0', false], [30, '#f0c84a', true], [84, '#3f6fa8', true], [92, '#e4738c', false]] as const) tiny(p, x, 8, 13, c, hat)
    p.lines([[[31, -2], [48, -14], [54, 4]], [[85, -2], [104, -13], [112, 5]]], 0.9, '#f6ecd2')
  },
}

/** The small island, half an hour by boat: palms, a few roofs, more visitors than wells. */
const islet: Cut = {
  w: 230, h: 40, under: 8,
  draw(p) {
    p.fill('#5fae7a', curve([[-104, 0], [-88, -9], [-60, -14], [-20, -17], [30, -15], [70, -12], [102, 0]], true, 5), 0).fill('#8fcf86', curve([[-92, -5], [-62, -14], [-20, -17], [6, -14], [-30, -9], [-70, -3]], true, 5), 0)
    for (const [x, h] of [[-70, 18], [-58, 23], [-26, 21], [-14, 27], [-4, 22], [34, 24], [44, 18], [72, 16]] as const) p.line(curve([[x, -10], [x + 1, -h * 0.7], [x + 3, -h]], false, 3), 1.4, '#4a5a50')
      .lines([[-8, 1], [-6, -4], [1, -6], [7, -3], [9, 2]].map(([dx, dy]): Path => curve([[x + 3, -h], [x + 3 + dx! * 0.6, -h + dy! - 1.4], [x + 3 + dx!, -h + dy! + 1.6]], false, 3)), 1.7, '#2f7a58')
    for (const [x, c] of [[-44, '#d9684a'], [16, '#d9684a'], [54, '#4f9ac0']] as const) p.fill('#fffaf0', rect(x - 6, -14, 12, 8, 0), 0).fill(c, [[x - 8, -13], [x - 5, -19], [x + 6, -19], [x + 8, -13]], 0)
    p.fill(SAND.lit, curve([[-100, 0], [-50, -6], [10, -4], [60, -6], [98, 0], [40, 3], [-60, 3]], true, 5), 0)
    for (let i = 0; i < 10; i++) p.fill(LAVA.mid, stone(-100 + i * 22, 1.5, 6 + hash(i) * 5, 2.6, i), 0)
  },
}

/** The fleet is in. At Tết boats have a holiday too. */
const fleet: Cut = {
  w: 330, h: 92, under: 14,
  draw(p) {
    for (const [x, k, c, d] of [[-104, 0.72, '#3f9ac0', 1], [96, 0.78, '#2f8f86', -1], [-14, 1, '#2f7fb8', 1]] as const) p.at(x, k < 1 ? -4 : 4, () => {
      const hull = [...curve([[-74, -30], [-46, -17], [0, -12], [44, -14], [70, -22]], false, 5), ...curve([[70, -22], [66, 2], [54, 8], [-42, 8], [-60, -4], [-74, -30]], false, 5)]
      p.line([[-12, -14], [-11, -76]], 2.2, KEY).lines([[[-11, -72], [-52, -24]], [[-11, -72], [44, -40]]], 1, KEY)
      p.shape('#fff6e2', rect(12, -44, 42, 30, 1), 1.4, KEY).fill('#c9c4bc', rect(39, -43, 14, 28, 0), 0).shape('#d9583f', rect(7, -49, 52, 6, 1), 1.3, KEY)
      for (const w of [17, 28]) p.shape('#8fc4cf', rect(w, -39, 8, 9, 1), 1, KEY)
      p.shape(c, hull, 1.6, KEY).inside(hull, () => p.fill('#c9432f', [[-80, 1], [80, 1], [80, 10], [-80, 10]], 0).line(curve([[-72, -26], [-46, -12], [0, -7], [44, -9], [70, -17]], false, 5), 2.2, '#fff6e2'))
      // Eyes, so that they find the way out and, above all, back.
      p.dot(-54, -10, 4, '#fffdf2').dot(-55, -10, 2.1, KEY)
      p.shape('#5a9a4a', oval(-6, -20, 6, 5), 1.1, KEY).dot(-8, -22, 1.8, '#f0922c').dot(-4, -19, 1.8, '#f0922c').dot(-7, -17, 1.8, '#f0922c')
    }, 0, d * k, k)
  },
}

/** Fair-weather clouds, white on top and flat below, each with a curl or two, as on a temple beam. */
const heap = (puffs: readonly (readonly [x: number, y: number, r: number, curl?: 1 | -1])[], w: number, h: number): Cut => ({
  w, h, under: 10, sharp: 0.7,
  draw(p) {
    const floor = curve([[-w * 0.5, 0], [-w * 0.44, -h * 2], [w * 0.44, -h * 2], [w * 0.5, 0], [w * 0.24, 7], [-w * 0.1, 4], [-w * 0.3, 7]], true, 5)
    p.inside(floor, () => {
    for (const [x, y, r] of puffs) p.fill('#a9d9de', oval(x + 4, -y + 5, r, r * 0.92), 0)
    for (const [x, y, r] of puffs) p.fill('#fffef6', oval(x, -y, r * 0.98, r * 0.9), 0)
    })
    p.fill('#d3ecec', curve([[-w * 0.44, 2], [-w * 0.3, -9], [-w * 0.1, -5], [w * 0.1, -11], [w * 0.3, -6], [w * 0.45, 2], [w * 0.2, 6], [-w * 0.2, 6]], true, 5), 0)
    for (const [x, y, r, s] of puffs) if (s) {
      p.line(Array.from({ length: 22 }, (_, k): Pt => { const [a, q] = [k * 0.4 + 3.6, r * (0.74 - k * 0.028)]; return [x + s * Math.cos(a) * q, -y + 2 + Math.sin(a) * q * 0.9] }), 2.6, '#a3d5dc')
    }
  },
})

// Among the fields --------------------------------------------------------------------------------------

/** The hall of the first families. The pole in its yard went up on the night the Kitchen Gods left. */
const hall: Cut = {
  w: 250, h: 96, under: 10,
  draw(p) {
    p.shape('#f2d38a', rect(-84, -46, 168, 50, 0), 1.6, KEY).fill('#c99a5c', [[52, -46], [84, -46], [84, 4], [46, 4]], 0)
    for (const x of [-62, -24, 14, 52]) p.shape('#7a2f2a', rect(x - 11, -36, 22, 40, 0), 1.3, KEY).line([[x, -36], [x, 4]], 1, '#e0a45a')
    for (const x of [-84, -44, -5, 33, 72]) p.shape('#b8483a', rect(x, -46, 7, 50, 0), 1.2, KEY)
    const roof = curve([[-116, -48], [-96, -58], [-76, -78], [-60, -80], [60, -80], [76, -78], [96, -58], [116, -48], [80, -45], [0, -43], [-80, -45]], false, 4)
    p.shape('#c9604a', roof, 1.7, KEY).inside(roof, () => p.fill('#96433f', [[30, -84], [120, -84], [120, -40], [52, -40]], 0).lines(Array.from({ length: 21 }, (_, i): Path => [[-62 + i * 6.2, -82], [-104 + i * 10.4, -42]]), 0.9, KEY))
    p.line(curve([[-64, -82], [0, -80], [64, -82]], false, 4), 4.4, KEY).line(curve([[-64, -82], [0, -80], [64, -82]], false, 4), 2.2, '#8fc4b0')
    // Two dragons on the ridge with something round between them.
    for (const s of [-1, 1]) p.line(curve([[s * 44, -83], [s * 32, -91], [s * 22, -85], [s * 13, -91]], false, 5), 3, '#4f9a86').line(curve([[s * 104, -52], [s * 118, -56], [s * 120, -66]], false, 4), 3, '#4f9a86')
    p.dot(0, -89, 4.4, '#ffd23f')
    p.fill(SAND.lit, rect(-90, 2, 180, 5, 0), 0)
    for (const x of [-96, 96]) p.shape('#c9543f', [[x - 8, -8], [x + 8, -8], [x + 6, 4], [x - 6, 4]], 1.2, KEY).lines([[[x, -8], [x - 3, -24]], [[x, -8], [x + 7, -22]]], 1.6, KEY)
    for (let i = 0; i < 18; i++) p.dot((i % 2 ? 96 : -96) + Math.cos(i * 2.4) * Math.sqrt(i) * 3.2, -24 + Math.sin(i * 2.4) * Math.sqrt(i) * 2.6, 2.4, i % 5 ? '#ffd23f' : '#fff0a0')
    tiny(p, -34, 5, 25, '#2f4a7a'); tiny(p, 24, 5, 24, '#b8343a')
  },
}
const pole: Cut = {
  // An old bamboo painted red, a phoenix at the top, and a long cloth to show the ancestors the way.
  w: 76, h: 268, under: 6,
  draw(p) {
    p.line(curve([[-8, 3], [-6, -120], [0, -236]], false, 6), 6.6, KEY).line(curve([[-8, 3], [-6, -120], [0, -236]], false, 6), 4, '#c9382f')
    p.lines(Array.from({ length: 11 }, (_, i): Path => [[-10.6 + i * 0.5, -14 - i * 20], [-4.6 + i * 0.6, -14 - i * 20]]), 1.3, '#f0c04a')
    p.line(curve([[0, -236], [6, -252], [16, -256]], false, 4), 4.6, KEY).line(curve([[0, -236], [6, -252], [16, -256]], false, 4), 2.6, '#4f9a86').fill('#4f9a86', [[14, -260], [26, -254], [15, -251]], 0).lines([[[14, -259], [8, -266]], [[15, -259], [13, -267]]], 2, '#f0c04a')
    const cloth = [...curve([[3, -232], [16, -196], [8, -156], [20, -118]], false, 5), ...curve([[30, -120], [19, -158], [27, -196], [13, -234]], false, 5)]
    p.shape('#f3d784', cloth, 1.4, KEY).lines([-218, -200, -182, -164, -146].map((y, i): Path => [[13 + (i % 2) * 3, y], [20 + (i % 2) * 2, y + 6]]), 2.4, '#b8343a')
    for (const s of [0, 1]) p.line(curve([[22 + s * 6, -119], [20 + s * 8, -108], [25 + s * 6, -98]], false, 3), 2.4, '#b8343a')
  },
}
/** A fish of wood hangs from it, and goes round whenever the wind says so. */
const carved = ({ g, time }: Live): void => {
  const turn = Math.sin(time * 0.9) * 0.5 + time * 0.8
  g.translate(-14, -206)
  g.strokeStyle = KEY
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(12, -24)
  g.lineTo(0, -9)
  g.stroke()
  const k = Math.cos(turn)
  g.scale(Math.abs(k) < 0.12 ? 0.12 * Math.sign(k || 1) : k, 1)
  g.beginPath()
  g.moveTo(-17, 0)
  g.bezierCurveTo(-10, -12, 6, -10, 12, -2)
  g.lineTo(23, -9)
  g.lineTo(20, 0)
  g.lineTo(23, 9)
  g.lineTo(12, 3)
  g.bezierCurveTo(6, 11, -10, 11, -17, 0)
  g.fillStyle = k > 0 ? '#e8743b' : '#f0b43c'
  g.fill()
  g.lineWidth = 1.5
  g.stroke()
  g.fillStyle = KEY
  g.beginPath()
  g.arc(-10, -2, 1.7, 0, 7)
  g.fill()
}

/** Two cans on a pole, forty walks a day: sand holds a good deal, but not water. */
const waterer = (step: 0 | 1): Cut => ({
  w: 128, h: 92, under: 5,
  draw(p) {
    p.at(0, 0, () => {
      const s = step ? 1 : -1
      p.at(0, 0, () => folk(p, { coat: '#3f8fb0', legs: '#4a4560', look: 0.6, before: [[-12, -112], [-20, -104], [-10, -124]] }), s * 0.03)
      nonLa(p, 1, -148, 32, 0.05)
      p.line(curve([[-78, -108], [0, -128], [78, -108]], false, 5), 7).line(curve([[-78, -108], [0, -128], [78, -108]], false, 5), 3.6, '#c9a05a')
      for (const q of [-1, 1]) {
        const x = q * 76
        p.lines([[[x, -106], [x - 13, -58]], [[x, -106], [x + 13, -58]]], 1.8).shape('#b9c4c8', [[x - 17, -58], [x + 17, -58], [x + 14, -22], [x - 14, -22]], 2.6).line([[x + 14, -34], [x + 32, -52]], 5)
        // The rose of each can, and a small rain.
        p.lines([0, 1, 2, 3].map((i): Path => [[x + 32 + i * 3, -50 + i * 2], [x + 38 + i * 5 + step * 3, -24 + i * 3 + step * 5]]), 2.4, '#e4fbf4')
      }
    }, 0, 0.5)
  },
})
const picker: Cut = {
  w: 74, h: 44, under: 6,
  draw(p) {
    p.at(0, 0, () => {
      // Weeding is done with the fingers, by people who are bent over anyway.
      p.shape('#4a4560', curve([[-34, 0], [-36, -34], [-22, -52], [-4, -44], [-10, -20], [-14, 0]], true, 4), 3).shape('#e4738c', curve([[-30, -44], [-14, -66], [22, -58], [30, -40], [8, -34], [-14, -36]], true, 4), 3)
      for (const x of [12, 24]) arm(p, [[x, -44], [x + 6, -26], [x + 6, -8]], '#e4738c', 7)
      nonLa(p, 38, -46, 30, 0.5)
      p.lines([[[36, 0], [32, -14]], [[38, 0], [42, -13]], [[37, 0], [38, -16]]], 3.4, LEAF.leaf)
    }, 0, 0.54)
  },
}

/** Bàng vuông, the tree with square fruit, that stands on the last sand before the sea. */
const barringtonia: Cut = {
  w: 220, h: 184, under: 8, sharp: 0.9,
  draw(p) {
    for (const path of [[[0, 4], [-6, -50], [-34, -96]], [[4, 2], [8, -56], [38, -100]], [[2, -34], [2, -90], [0, -130]]] as const) p.line(curve(path, false, 5), 15, KEY).line(curve(path, false, 5), 11.6, '#8f7a68')
    const leaf = (x: number, y: number, a: number, r: number, c: string): Print => p.at(x, y, () => p.shape(c, curve([[0, 0], [r * 0.5, -r * 0.36], [r * 1.1, -r * 0.3], [r * 1.36, 0], [r * 1.1, r * 0.3], [r * 0.5, r * 0.3]], true, 3), 1.5, KEY).line([[2, 0], [r * 1.2, 0]], 1, blend(c, '#ffffff', 0.4)), a)
    for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) {
      const [a, q] = [i * 2.4 + row, Math.sqrt((i + 1) / 13)]
      const [x, y] = [Math.cos(a) * q * (74 - row * 8), -112 - row * 12 + Math.sin(a) * q * (38 - row * 6)]
      leaf(x, y, Math.atan2(y + 100, x) * 0.7 + (hash(i + row * 9) - 0.5), 22 - row * 2, [LEAF.shade, LEAF.mid, LEAF.leaf][row]!)
    }
    // It flowers for one night. This one is a little late to bed.
    p.at(26, -128, () => p.lines(Array.from({ length: 15 }, (_, i): Path => { const a = -2.8 + i * 0.18; return [[0, 0], [Math.cos(a) * 17, Math.sin(a) * 17]] }), 1.7, '#fffaf0').lines(Array.from({ length: 8 }, (_, i): Path => { const a = -2.7 + i * 0.34; return [[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 18, Math.sin(a) * 18]] }), 1.8, '#e4738c'))
    for (const [x, y] of [[-44, -92], [56, -88]] as const) p.shape('#6f9f4a', [[x - 8, y], [x - 6, y + 13], [x + 6, y + 13], [x + 8, y], [x, y - 6]], 1.6, KEY)
  },
}

// Along the road -----------------------------------------------------------------------------------------

/** Black stones, white sand and something with thorns. */
const cairn: Cut = {
  w: 180, h: 66, under: 8,
  draw(p) {
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + (i / 12) * Math.PI
      const h = 34 + hash(i * 2.1) * 24
      const [x, y] = [34 + Math.cos(a) * h * 0.9, Math.sin(a) * h]
      p.shape(i % 3 ? LEAF.leaf : LEAF.mid, curve([[30 + i * 0.8, 2], [30 + (x - 34) * 0.5 - 3, y * 0.66], [x, y], [35 + (x - 34) * 0.5 + 4, y * 0.54]], true, 3), 1.6)
    }
    for (const [i, [x, y, rx, ry]] of ([[-46, -10, 24, 15], [-8, -12, 21, 17], [-28, -29, 17, 12], [22, -7, 14, 10]] as const).entries()) p.shape(LAVA.mid, stone(x, y, rx, ry, i * 3 + 1), 2.2).fill(LAVA.lit, stone(x - rx * 0.24, y - ry * 0.3, rx * 0.56, ry * 0.44, i + 5), 0).dot(x + rx * 0.3, y + ry * 0.14, 1.8, LAVA.deep).dot(x + rx * 0.1, y + ry * 0.4, 1.3, LAVA.deep)
    p.fill(SAND.mid, curve([[-84, 7], [-50, 0], [0, 3], [50, -1], [84, 7]], true, 4), 0)
  },
}

/** Last year's garlic, by the string. It has been waiting for this week. */
const rack: Cut = {
  w: 200, h: 206, under: 8,
  draw(p) {
    for (const x of [-84, 84]) p.line([[x, 3], [x + 1, -192]], 8).line([[x, 3], [x + 1, -192]], 4.6, '#c9a05a')
    p.shape('#fff3d6', rect(-92, -198, 184, 50, 2), 2.6).line(rect(-86, -192, 172, 38, 1), 1.6, '#2f7d5a', true).text('TỎI LÝ SƠN', 0, -173, 29, '#2f7d5a')
    p.line([[-88, -130], [90, -132]], 6.4).line([[-88, -130], [90, -132]], 3.2, '#c9a05a')
    for (const [i, x] of [-62, -31, 0, 31, 62].entries()) garland(p, x, -111, 6 + (i % 2), 9.4, i % 2 ? 0.4 : -0.3)
  },
}
/** Sorting: large, small, and what is eaten at home. */
const sorters = (goat: boolean): Cut => ({
  w: 330, h: 146, under: 8,
  draw(p) {
    p.shape('#d9b878', curve([[-88, 5], [-74, -8], [84, -8], [98, 5]], false, 2), 2)
    p.at(-112, 0, () => {
      p.shape('#d2452f', rect(-19, -22, 38, 6, 1), 2).lines([[[-15, -16], [-18, 0]], [[15, -16], [18, 0]]], 4)
      folk(p, { coat: '#8a5fa8', dots: '#ffe3b8', legs: '#3a3350', sits: 1, look: goat ? -1 : 0.9, mouth: goat ? 'oh' : 'smile', scarf: '#f7c9b0', before: goat ? [[12, -72], [30, -62], [44, -70]] : [[12, -72], [30, -56], [46, -42]] })
      nonLa(p, 1, -104, 33, goat ? -0.1 : 0.14)
      if (goat) bulb(p, 47, -78, 8)
    })
    p.at(118, 0, () => {
      p.shape('#3f8fb0', rect(-19, -22, 38, 6, 1), 2).lines([[[-15, -16], [-18, 0]], [[15, -16], [18, 0]]], 4)
      folk(p, { coat: '#e0603f', legs: '#4a5f7a', sits: -1, look: -0.9, mouth: goat ? 'laugh' : 'smile', hair: '#8f8a80', before: goat ? [[-12, -72], [-26, -88], [-30, -110]] : [[-12, -72], [-28, -56], [-44, -40]] })
      if (goat) garland(p, -32, -92, 4, 8)
    })
    // Between them there is a volcano as well.
    for (let row = 0; row < 6; row++) for (let i = 0; i < 9 - row * 1.4; i++) {
      const n = 9 - row * 1.4
      bulb(p, (i - (n - 1) / 2) * 15.4 + (hash(i + row * 5) - 0.5) * 5, -5 - row * 10.4, 9, (hash(i * 3 + row) - 0.5) * 2.6, 1.4)
    }
    p.shape('#c98f4a', curve([[58, -4], [54, -22], [98, -22], [94, -4]], true, 3), 2).lines([[[56, -16], [96, -16]], [[57, -10], [95, -10]]], 1.2)
    for (const [x, y] of [[62, -24], [75, -26], [89, -24]] as const) bulb(p, x, y, 6.4, x)
  },
})

const DOG = { tan: { fur: '#d99a55', far: '#b97a3e' }, black: { fur: '#4a4048', far: '#332b34' }, white: { fur: '#f7ecd8', far: '#d9c8b0' } } as const
/** A dog that sits, with its face to the left or to the right. */
function dog(p: Print, x: number, size: number, { fur, far }: { fur: string; far: string }, look: 1 | -1, tail: number, open = false): void {
  p.at(x, 0, () => {
    p.line(curve([[14, -8], [30, -14], [30 + tail * 4, -34]], false, 4), 9.6).line(curve([[14, -8], [30, -14], [30 + tail * 4, -34]], false, 4), 6, fur)
    p.shape(fur, curve([[-14, -2], [-14, -34], [-8, -52], [8, -52], [18, -26], [22, -4], [8, 0]], true, 5), 2.4).fill(far, curve([[6, -48], [16, -26], [20, -5], [8, -3], [6, -20]], true, 4), 0)
    for (const q of [-9, 1]) p.shape(fur, curve([[q - 4, -28], [q + 4, -28], [q + 4, -3], [q + 6, 1], [q - 6, 1], [q - 4, -4]], true, 3), 2)
    p.at(-2, -58, () => {
      p.shape(far, curve([[7, -14], [13, -30], [17, -10]], true, 3), 2)
      p.shape(fur, curve([[-14, -10], [-2, -18], [12, -14], [15, 0], [8, 10], [-6, 10], [-22, 9], [-26, 2], [-17, -4]], true, 5), 2.3)
      p.shape(fur, curve([[-10, -13], [-8, -31], [1, -16]], true, 3), 2)
      p.fill(C.black, oval(-24, 1, 4.4, 3.6), 0).dot(-9, -4, 2.2).line(curve([[-20, 7], [-13, 8], [-7, 5]], false, 3), 1.6)
      if (open) p.shape('#e4738c', curve([[-17, 7], [-10, 7], [-11, 17], [-16, 17]], true, 3), 1.4)
    }, 0, look === -1 ? 1 : -1, 1)
  }, 0, size)
}
/** Three of them, and none has ever seen a goat with a helmet. */
const dogs = (after: boolean): Cut => ({
  w: 210, h: 92, under: 6,
  draw(p) {
    dog(p, -62, 1, DOG.tan, after ? 1 : -1, after ? 2 : 0, after)
    dog(p, 2, 0.86, DOG.white, after ? 1 : -1, 1)
    p.at(2, -38, () => { for (let i = 0; i < 7; i++) { const a = 0.3 + i * 0.42; bulb(p, Math.cos(a) * 15 - 1, Math.sin(a) * 13, 5.4, a - 1.4, 1.2) } })
    dog(p, 60, 0.74, DOG.black, after ? 1 : -1, after ? -1 : 2, after)
  },
})

/** This motorbike goes to the harbour. Somewhere inside is a seat. */
const load: Cut = {
  w: 260, h: 196, under: 8,
  draw(p) {
    for (const x of [-68, 72]) p.shape('#2a2430', oval(x, -25, 26), 2.2).shape('#d9d4c8', oval(x, -25, 18), 1.4).lines(Array.from({ length: 5 }, (_, i): Path => { const a = i * 0.63; return [[x - Math.cos(a) * 17, -25 - Math.sin(a) * 17], [x + Math.cos(a) * 17, -25 + Math.sin(a) * 17]] }), 1, '#6f6660').dot(x, -25, 4)
    p.shape('#3f8f86', curve([[-84, -50], [-40, -56], [0, -44], [34, -44], [48, -82], [60, -84], [76, -50], [60, -44], [44, -24], [-30, -22], [-60, -36]], true, 5), 2.4)
    p.line([[50, -84], [44, -108], [32, -110]], 5).shape('#fff6e2', oval(60, -92, 8, 9), 2).line([[-20, -18], [-56, -12]], 6).line([[-20, -18], [-56, -12]], 3, '#c9c4bc')
    p.at(76, -50, () => p.shape('#3f8f86', curve([[-26, 6], [-12, -10], [12, -8], [26, 8], [10, 2], [-10, 0]], true, 4), 2))
    // Strings over strings, from the lamp to the number plate.
    for (const [i, [x, y, n]] of ([[-92, -92, 4], [-70, -102, 5], [-46, -106, 5], [-20, -104, 5], [6, -98, 4], [28, -92, 3], [-80, -136, 3], [-56, -146, 4], [-30, -148, 4], [-6, -140, 4], [14, -130, 3], [-44, -168, 2], [-20, -166, 3]] as const).entries()) garland(p, x, y + 10, n, 9.6, (i % 3) - 1)
    p.shape('#d2452f', curve([[-2, -114], [44, -98], [70, -78], [66, -74], [40, -92], [-4, -108]], true, 3), 1.6)
    p.shape('#fff6e2', rect(-116, -56, 25, 15, 2), 1.7).text('TẾT', -103.5, -48.4, 9, '#1f5a8c')
  },
}
const porter = (goat: boolean): Cut => ({
  w: 96, h: 176, under: 6,
  draw(p) {
    folk(p, { coat: '#f0c84a', legs: '#3f5f8a', look: goat ? -1 : -0.6, mouth: goat ? 'laugh' : 'smile', bare: true, behind: goat ? [[13, -114], [30, -128], [34, -150]] : [[13, -114], [26, -96], [16, -80]], before: [[-13, -114], [-28, -100], [-34, -120]] })
    p.shape('#fff6e2', curve([[-15, -148], [-11, -158], [6, -160], [15, -150], [14, -145], [-26, -142]], true, 4), 2)
    if (goat) garland(p, 35, -132, 3, 7)
  },
})

/** Tỏi cô đơn: one clove, no neighbours. Today somebody has answered. */
const lonely = (found: boolean): Cut => ({
  w: 170, h: 140, under: 8,
  draw(p) {
    p.line([[-42, 3], [-41, -64]], 7).line([[-42, 3], [-41, -64]], 3.8, '#c9a05a')
    p.at(-8, -96, () => p.shape('#fff3d6', rect(-72, -36, 146, 70, 2), 2.4).text('TỎI CÔ ĐƠN', 1, -16, 21, '#8a3f7a').text(found ? 'ĐÃ CÓ ĐÔI' : 'TÌM BẠN ĂN TẾT', 1, 13, found ? 21 : 16.6, found ? '#d2452f' : KEY), -0.03)
    p.shape('#d2452f', rect(12, -30, 58, 6, 2), 2.1).lines([[[18, -24], [14, 0]], [[64, -24], [68, 0]], [[17, -10], [66, -10]]], 4)
    const face = (x: number, look: number, glad: boolean): void => {
      bulb(p, x, -41, 12, look * 0.12, 2)
      p.dot(x - 4 + look * 2, -42, 1.7).dot(x + 4 + look * 2, -42, 1.7)
      p.line(curve(glad ? [[x - 3 + look * 2, -38], [x + look * 2, -35], [x + 3 + look * 2, -38]] : [[x - 3 + look * 2, -36], [x + look * 2, -37.4], [x + 3 + look * 2, -36]], false, 3), 1.4)
    }
    if (found) { face(29, 1, true); face(54, -1, true) } else face(41, -1, false)
  },
})

/** On trestles over the holidays: scraped, painted, and given back its eyes last of all. */
const EYE = [-161, -112] as const
const hull: Cut = {
  w: 510, h: 214, under: 8,
  draw(p) {
    // The trestles, and the ladder that everybody forgets to take away.
    for (const x of [-96, 40, 168]) p.lines([[[x - 26, 4], [x + 12, -66]], [[x + 26, 4], [x - 12, -66]]], 11).lines([[[x - 26, 4], [x + 12, -66]], [[x + 26, 4], [x - 12, -66]]], 7, '#b98a55').line([[x - 34, -62], [x + 34, -62]], 11).line([[x - 34, -62], [x + 34, -62]], 7, '#d9ab6c')
    p.line([[34, -110], [36, -204]], 6).line([[34, -110], [36, -204]], 3, '#c9a05a').lines([[[36, -202], [-206, -160]], [[36, -202], [228, -140]]], 1.7)
    p.shape('#fff3d6', rect(76, -184, 96, 60, 2), 2.4).fill('#d9ceb8', rect(142, -183, 29, 58, 0), 0).shape('#d9583f', rect(66, -194, 118, 12, 2), 2.2)
    for (const x of [86, 114]) p.shape('#8fc4cf', rect(x, -172, 20, 22, 2), 1.8).line([[x + 4, -154], [x + 14, -168]], 1.6, '#fffaf0')
    const body = [...curve([[-226, -164], [-176, -136], [-100, -118], [0, -112], [120, -116], [226, -138]], false, 6), ...curve([[226, -138], [220, -96], [190, -74], [120, -66], [-90, -66], [-140, -76], [-190, -112], [-226, -164]], false, 6)]
    p.shape('#2f86b8', body, 2.8).inside(body, () => {
      p.fill('#4fa8cc', curve([[-230, -168], [-150, -132], [-40, -116], [-60, -98], [-150, -106], [-200, -128]], true, 5), 0).fill('#1f6490', curve([[150, -130], [160, -100], [140, -60], [240, -60], [240, -150]], true, 4), 0)
      p.fill('#c9432f', curve([[-240, -96], [-150, -92], [0, -86], [120, -86], [240, -98], [240, -50], [-240, -50]], true, 4), 0).fill('#9a3230', curve([[130, -88], [150, -76], [140, -60], [240, -56], [240, -100]], true, 4), 0)
      p.line(curve([[-226, -158], [-176, -129], [-100, -110], [0, -104], [120, -108], [226, -130]], false, 6), 6, '#fff6e2').line(curve([[-226, -90], [-150, -90], [0, -85], [120, -85], [240, -96]], false, 6), 2.6, '#fff6e2')
      // What has not been painted yet.
      p.fill('#a98a68', curve([[176, -118], [196, -124], [214, -112], [206, -100], [184, -104]], true, 4), 0)
    }).line(body, 2.8, C.black, true)
    p.text('QN', 0, -96, 17, '#fff6e2').text('G', 14.4, -94.4, 12.4, '#fff6e2').text('3012 TS', 56, -96, 17, '#fff6e2')
    // The eye, still without anything to see with.
    p.at(EYE[0], EYE[1], () => p.shape('#c9432f', curve([[-26, -4], [-8, -17], [18, -12], [27, 4], [6, 15], [-17, 10]], true, 5), 2.2).shape('#fffdf2', oval(0, -1, 15, 11.6), 2), 0.36)
    p.at(208, -146, () => { p.lines([[[0, 0], [8, -34]], [[4, -16], [22, -32]], [[2, -10], [-12, -30]]], 3); for (let i = 0; i < 17; i++) p.dot(6 + Math.cos(i * 2.4) * Math.sqrt(i) * 5, -32 + Math.sin(i * 2.4) * Math.sqrt(i) * 3.6, 3.8, i % 5 ? '#ffd23f' : '#fff0a0') })
  },
}
/** The eye of the boat. It has been able to see for ten minutes, and now this. */
const pupil = ({ g, past }: Live): void => {
  const look = Math.max(-1, Math.min(1, (past + 1.4) / 2.6))
  g.translate(EYE[0], EYE[1])
  g.rotate(0.36)
  g.fillStyle = C.black
  g.beginPath()
  g.arc(look * 7, -0.4, 6.8, 0, 7)
  g.fill()
  g.fillStyle = '#fffdf2'
  g.beginPath()
  g.arc(look * 7 - 2, -3, 2.1, 0, 7)
  g.fill()
}
const painter = (goat: boolean): Cut => ({
  w: 116, h: 184, under: 6,
  draw(p) {
    p.shape('#c98f4a', rect(-26, -18, 48, 20, 1), 2.2).line([[-26, -8], [22, -8]], 1.4)
    p.at(-2, -18, () => {
      folk(p, { coat: '#fff6e2', legs: '#5a6a8a', look: goat ? -1 : 1, mouth: goat ? 'laugh' : 'smile', bare: true, hair: '#6f6660', behind: [[-13, -112], [-26, -92], [-22, -68]], before: goat ? [[14, -112], [28, -96], [38, -112]] : [[14, -112], [32, -106], [46, -112]] })
      p.shape('#fffaf0', [[-32, -68], [-12, -68], [-15, -46], [-29, -46]], 2).fill(C.black, oval(-22, -68, 9.4, 3), 0)
      p.line(goat ? [[36, -108], [46, -126]] : [[44, -112], [58, -110]], 4.4).line(goat ? [[36, -108], [46, -126]] : [[44, -112], [58, -110]], 1.8, '#c9a05a').dot(goat ? 47 : 59, goat ? -128 : -110, 3.4)
    })
  },
})

/** Sea urchins with spring onions. They are eaten with a spoon, and with respect for the needles. */
const urchin = (p: Print, x: number, y: number, r: number, open = false): void => {
  p.lines(Array.from({ length: 17 }, (_, i): Path => { const a = (i / 17) * Math.PI * 2 + x; return [[x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.5], [x + Math.cos(a) * r * (1.4 + hash(i + x) * 0.4), y + Math.sin(a) * r * (1.2 + hash(i) * 0.3)]] }), Math.max(1, r * 0.13), '#2a2030')
  p.fill('#3a2a40', oval(x, y, r, r * 0.86), 0)
  if (open) p.fill('#f0a03c', oval(x, y - r * 0.12, r * 0.62, r * 0.46), 0).dot(x - r * 0.2, y - r * 0.2, r * 0.16, LEAF.leaf).dot(x + r * 0.22, y - r * 0.05, r * 0.16, LEAF.leaf)
  else p.fill('#6f5078', oval(x - r * 0.24, y - r * 0.3, r * 0.4, r * 0.26), 0)
}
const grill = (goat: boolean): Cut => ({
  w: 250, h: 178, under: 8,
  draw(p) {
    p.line([[-112, 3], [-111, -168]], 7).line([[-112, 3], [-111, -168]], 3.8, '#c9a05a').line([[24, 3], [24, -168]], 7).line([[24, 3], [24, -168]], 3.8, '#c9a05a')
    p.shape('#2f86b8', rect(-120, -172, 152, 44, 2), 2.4).text('NHUM NƯỚNG', -44, -157.5, 17.6, '#fff6e2').text('MỠ HÀNH', -44, -138.6, 14.6, '#ffe08a')
    p.shape('#6f6660', [[-92, -36], [2, -36], [-6, -20], [-84, -20]], 2.2).lines([[[-80, -20], [-86, 2]], [[-10, -20], [-4, 2]]], 4.6).fill('#ff9a3c', curve([[-84, -34], [-60, -38], [-30, -35], [-6, -37], [-10, -31], [-80, -31]], true, 4), 0).line([[-98, -40], [8, -40]], 3)
    for (const x of [-80, -58, -36, -14]) urchin(p, x, -47, 8.4, true)
    p.at(66, 0, () => {
      p.shape('#f0c84a', rect(-19, -22, 38, 6, 1), 2).lines([[[-15, -16], [-18, 0]], [[15, -16], [18, 0]]], 4)
      folk(p, { coat: '#2f8f86', dots: '#d9f2dc', legs: '#4a4560', sits: -1, look: goat ? -1 : -0.4, mouth: goat ? 'laugh' : 'smile', before: goat ? [[-12, -72], [-30, -84], [-34, -100]] : [[-12, -72], [-34, -64], [-48, -62]] })
      p.shape('#efe6cf', curve([[-17, -106], [-12, -120], [10, -120], [17, -106], [24, -100], [0, -104], [-24, -98]], true, 4), 2)
      // Of palm leaf, for the coals and against surprises.
      p.at(goat ? -36 : -52, goat ? -110 : -64, () => p.shape('#e8d08a', curve([[2, 4], [-14, -4], [-16, -20], [-2, -26], [12, -18], [10, -4]], true, 4), 2).lines([[[1, 2], [-10, -14]], [[1, 2], [-2, -22]], [[1, 2], [7, -15]]], 1), goat ? 0.2 : -0.9)
    })
  },
})
const smoke = ({ g, time }: Live): void => {
  g.fillStyle = '#fffdf2'
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.34 + i / 5) % 1
    g.globalAlpha = 0.6 * (1 - t) * Math.min(1, t * 6)
    g.beginPath()
    g.ellipse(-46 + ((i * 37) % 60) - 28 + t * 16 + Math.sin(time + i) * 4, -56 - t * 74, 7 + t * 15, 5 + t * 10, 0, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

/** Drying on mats, watched over by somebody who does not like garlic. */
const mats: Cut = {
  w: 320, h: 48, under: 10,
  draw(p) {
    for (const [x, w] of [[-92, 120], [62, 150]] as const) {
      p.shape('#e2c27c', [[x - w / 2, 4], [x - w / 2 + 16, -18], [x + w / 2 + 6, -18], [x + w / 2 - 8, 4]], 2).lines([0.25, 0.5, 0.75].map((t): Path => [[x - w / 2 + 16 * t, 4 - 22 * t], [x + w / 2 - 8 + 14 * t, 4 - 22 * t]]), 1, '#b98f4c')
      for (let i = 0; i < w / 5; i++) { const t = hash(i * 1.7 + x); bulb(p, x - w / 2 + 20 + hash(i * 3.1 + x) * (w - 36), -15 + t * 15, 5.6, hash(i) * 6, 1.2) }
    }
    p.at(-14, -4, () => p.shape('#f0a24c', curve([[-24, 2], [-24, -12], [-8, -21], [14, -18], [23, -4], [16, 4]], true, 5), 2).shape('#f0a24c', oval(-20, -9, 9.4, 8.4), 1.9).fill(C.black, [[-27, -14], [-25, -23], [-20, -17]], 0).fill(C.black, [[-18, -17], [-13, -22], [-13, -13]], 0)
      .lines([curve([[-26, -9], [-24, -7.6], [-22, -9]], false, 3), curve([[-18, -9], [-16, -7.6], [-14, -9]], false, 3), curve([[0, -20], [3, -13], [2, -7]], false, 3), curve([[9, -18], [12, -11], [10, -5]], false, 3)], 1.4))
  },
}

// In the pools ------------------------------------------------------------------------------------------

/** What the tide leaves behind: black stone, clear water in it, and tenants. */
const pool = (which: 0 | 1): Cut => ({
  w: 280, h: 56, under: 34,
  draw(p) {
    const stones = which ? [[-88, 4, 40, 24], [-34, -6, 34, 26], [16, 6, 38, 20], [70, -2, 42, 27], [108, 8, 24, 16]] as const : [[-100, 6, 30, 18], [-58, -8, 40, 30], [4, 4, 44, 23], [62, -10, 36, 28], [104, 4, 32, 20]] as const
    p.faint(0.3, () => p.fill('#0c5a66', curve([[-134, 12], [-60, 2], [60, 4], [136, 14], [70, 30], [-60, 30]], true, 5), 0))
    for (const [i, [x, y, rx, ry]] of stones.entries()) {
      const s = Array.from({ length: 15 }, (_, k): Pt => { const a = (k / 15) * Math.PI * 2; const q = 0.9 + hash(k * 3.1 + i * 5 + which * 31) * 0.3; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q * (Math.sin(a) < 0 ? 1.06 : 0.86)] })
      lava(p, s, [x - rx * 1.3, y - ry * 1.4, x + rx * 1.3, y + ry * 1.4], 14, i * 70 + which * 300, (a, b) => 0.44 - (b - y) * 0.022 - (a - x) * 0.008)
      p.inside(s, () => p.faint(0.8, () => p.fill('#5f9a5c', curve([[x - rx * 1.4, y + ry], [x - rx, y + ry * 0.3], [x, y + ry * 0.46], [x + rx, y + ry * 0.24], [x + rx * 1.4, y + ry]], true, 4), 0))).line(s, 2.2, C.black, true)
    }
    const [ux, uy] = which ? [14, -10] : [-10, -16]
    urchin(p, ux, uy, 9); urchin(p, ux + 24, uy + 6, 7)
    const [sx, sy] = which ? [78, -22] : [-62, -24]
    p.shape(which ? '#f0b43c' : '#e8743b', Array.from({ length: 10 }, (_, i): Pt => { const [a, r] = [(i / 10) * Math.PI * 2 - 1.3, i % 2 ? 5 : 12]; return [sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.76] }), 1.7)
    for (const [y, x, w] of [[24, -40, 170], [28, 60, 130], [18, 100, 60]] as const) p.lens(x, y, w, 2.6, SEA.foam, 0.7)
  },
})

/** He has been after the same fish since noon. */
const boy = (goat: boolean): Cut => ({
  w: 200, h: 122, under: 26,
  draw(p) {
    p.at(-22, 0, () => {
      p.faint(0.35, () => p.fill('#e8c9a0', curve([[-16, 2], [-14, 18], [-4, 20], [0, 4], [6, 20], [16, 18], [16, 2]], true, 4), 0))
      p.shape('#d2452f', curve([[-16, 2], [-17, -20], [17, -20], [16, 2]], true, 3), 2.2)
      p.shape(C.skin, curve([[-15, -18], [-16, -42], [-9, -54], [9, -54], [16, -42], [15, -18]], true, 5), 2.2)
      head(p, goat ? -3 : 3, -69, 14.4, goat ? -1 : 0.9, goat ? 'oh' : 'smile')
      p.shape('#f6e0ac', curve([[-16, -74], [-12, -88], [10, -88], [16, -74], [26, -68], [0, -72], [-26, -66]], true, 4), 2)
      const [hx, hy] = goat ? [44, -84] : [42, -34]
      const [ex, ey] = goat ? [70, -98] : [76, -14]
      p.line([[-6, goat ? -48 : -40], [ex, ey]], 5.4).line([[-6, goat ? -48 : -40], [ex, ey]], 3, '#c9a05a')
      // The net. And, when nobody is looking, the fish.
      const bag = goat ? curve([[ex - 6, ey + 8], [ex + 26, ey - 10], [ex + 30, ey + 20], [ex + 18, ey + 40], [ex + 2, ey + 34]], true, 4) : curve([[ex - 4, ey - 4], [ex + 28, ey - 8], [ex + 32, ey + 12], [ex + 14, ey + 22], [ex, ey + 14]], true, 4)
      p.faint(0.5, () => p.fill('#fffdf2', bag, 0)).inside(bag, () => p.lines(Array.from({ length: 14 }, (_, i): Path => [[ex - 26 + i * 6, ey - 14], [ex - 10 + i * 6, ey + 44]]), 0.9, '#3f8f86').lines(Array.from({ length: 14 }, (_, i): Path => [[ex - 10 + i * 6, ey - 14], [ex - 30 + i * 6, ey + 44]]), 0.9, '#3f8f86')).line(bag, 1.7, C.black, true)
      p.line(oval(ex + 11, goat ? ey - 1 : ey - 6, 17, 6), 4, C.black, true)
      for (const path of [[[12, -46], [28, goat ? -62 : -40], [hx - 10, hy + 4]], [[-12, -46], [2, goat ? -50 : -34], [16, goat ? -62 : -36]]] as const) arm(p, path, C.skin, 6.6)
      if (goat) p.at(98, -40, () => p.shape('#f0b43c', curve([[-13, 0], [-4, -8], [8, -4], [18, -9], [15, 0], [18, 8], [8, 4], [-4, 8]], true, 4), 1.8).dot(-7, -2, 1.7).lines([[[-2, -7], [-1, 7]], [[4, -5], [5, 5]]], 2, '#2f86b8'), -0.7).lines([[[92, -14], [90, -24]], [[102, -14], [105, -26]], [[84, -10], [78, -16]]], 2, '#e8fbf0')
    })
    for (const [x, y, w] of [[-20, 4, 60], [-24, 13, 92]] as const) p.lens(x, y, w, 2.8, SEA.foam, 0.9)
  },
})

/** Somebody who lives here has found a bulb, and shows it to everyone. */
const octopus = (high: boolean): Cut => ({
  w: 130, h: 84, under: 24,
  draw(p) {
    const red = '#d9705a'
    const legs: readonly Path[] = [[[-10, 2], [-30, 8], [-44, 0], [-52, 8]], [[-4, 4], [-18, 16], [-34, 14]], [[4, 4], [14, 17], [32, 13]], [[10, 2], [26, 8], [40, 2], [46, 8]]]
    for (const path of legs) p.line(curve(path, false, 5), 9.4).line(curve(path, false, 5), 6, red)
    p.shape(red, curve([[-14, 4], [-19, -14], [-15, -36], [0, -44], [15, -36], [19, -14], [14, 4]], true, 5), 2.3).fill('#f0987c', curve([[-14, -10], [-13, -34], [-2, -40], [-6, -24], [-8, -10]], true, 4), 0)
    for (const x of [-7, 7]) p.shape('#fffdf2', oval(x, -12, 5.4, 6), 1.6).dot(x + (high ? -1.6 : 1), -12, 2.6)
    p.line(curve([[-4, -2], [0, 1], [4, -2]], false, 3), 1.6)
    const reach: Path = high ? [[13, -4], [34, -14], [36, -40], [44, -56]] : [[13, -4], [36, -10], [42, -30], [40, -44]]
    p.line(curve(reach, false, 6), 9).line(curve(reach, false, 6), 5.6, red)
    bulb(p, high ? 46 : 40, high ? -64 : -53, 9, high ? 0.3 : -0.1, 1.7)
    for (const [x, y, w] of [[0, 11, 88], [-8, 19, 60]] as const) p.lens(x, y, w, 2.6, SEA.foam, 0.8)
  },
})

/** Rong biển, for the salad on the thirtieth. One feels for it with one's toes. */
const gatherer: Cut = {
  w: 170, h: 103, under: 26,
  draw(p) {
    p.at(-30, 6, () => {
      p.shape('#3a3350', curve([[-17, 0], [-18, -18], [18, -18], [17, 0]], true, 3), 2.2)
      p.at(0, 56, () => { folkTop(p) })
      nonLa(p, 1, -90, 30, 0.12)
    }, 0, 0.92)
    // The basin swims along on a string round her waist.
    p.line(curve([[-14, -8], [8, 4], [26, -2]], false, 4), 1.6)
    p.shape('#d9583f', curve([[22, -10], [26, 8], [70, 8], [74, -10]], true, 3), 2.2)
    for (let i = 0; i < 9; i++) p.shape(i % 2 ? '#4f9a5a' : '#7fbf62', curve([[28 + i * 4.6, -8], [26 + i * 4.8 + hash(i) * 6, -20 - hash(i * 3) * 8], [33 + i * 4.6, -8]], true, 3), 1.4)
    p.shape('#e8745a', oval(48, -10, 26, 4.4, 0, Math.PI), 2)
    for (const [x, y, w] of [[-30, 7, 62], [46, 12, 66], [0, 19, 120]] as const) p.lens(x, y, w, 2.7, SEA.foam, 0.9)
  },
}
/** From the waist up, with a handful of green. */
function folkTop(p: Print): void {
  p.shape('#f0b43c', curve([[-19, -70], [-19, -106], [-11, -124], [11, -124], [19, -106], [20, -70]], true, 5), 2.4)
  for (const [x, y] of [[-10, -82], [6, -90], [-6, -106], [11, -108], [13, -78]] as const) p.dot(x, y, 2.6, '#fff6e2')
  head(p, 2, -139, 15, 0.7, 'smile')
  p.shape('#7fc4c0', curve([[-14, -128], [0, -122], [14, -128], [13, -117], [2, -108], [-12, -117]], true, 4), 1.7)
  arm(p, [[13, -114], [30, -98], [46, -104]], '#f0b43c')
  p.lines([[[46, -104], [50, -92], [47, -80]], [[48, -104], [56, -94], [55, -84]], [[44, -104], [42, -90], [38, -82]]].map((c) => curve(c as unknown as Path, false, 4)), 3.4, '#4f9a5a')
}

/** To the small island, twice a day. This week there are trees on board. */
const ferry: Cut = {
  w: 300, h: 128, under: 30,
  draw(p) {
    p.faint(0.28, () => p.fill('#0c5a66', oval(4, 20, 126, 12), 0))
    p.at(70, -22, () => {
      p.lines([curve([[0, 0], [4, -34], [-4, -66]], false, 4), curve([[2, -22], [22, -44], [28, -66]], false, 4), curve([[2, -30], [-16, -46], [-22, -58]], false, 4), curve([[3, -44], [14, -60], [14, -80]], false, 4)], 3.2, '#5a3a30')
      for (let i = 0; i < 34; i++) p.dot(3 + Math.cos(i * 2.4) * Math.sqrt(i) * 5.4, -60 + Math.sin(i * 2.4) * Math.sqrt(i) * 4.6, 4.2).dot(3 + Math.cos(i * 2.4) * Math.sqrt(i) * 5.4, -60 + Math.sin(i * 2.4) * Math.sqrt(i) * 4.6, 3, i % 4 ? '#ffd23f' : '#fff3b0')
    })
    p.at(14, -20, () => { p.shape('#8fbf6a', rect(-16, -20, 32, 24, 2), 2).lines([[[-16, -8], [16, -8]], [[0, -20], [0, 4]]], 2, '#d2452f') })
    p.at(-28, -12, () => folk(p, { coat: '#8a5fa8', legs: '#3a3350', sits: 1, look: 0.7, dots: '#ffe3b8', before: [[12, -72], [28, -62], [36, -46]] }), 0, 0.72)
    nonLa(p, -27, -88, 25, 0.06)
    p.at(-86, -16, () => folk(p, { coat: '#e8dcc4', legs: '#5a6a4a', look: 1, bare: true, before: [[-10, -110], [-30, -92], [-40, -66]] }), 0, 0.66)
    p.line([[-98, -84], [-124, 18]], 5).line([[-98, -84], [-124, 18]], 2.6, '#c9a05a')
    const body = [...curve([[-128, -26], [-90, -15], [0, -11], [86, -17], [138, -42]], false, 6), ...curve([[138, -42], [122, -6], [92, 13], [-92, 13], [-118, 0], [-128, -26]], false, 6)]
    p.shape('#3f9a8c', body, 2.4).inside(body, () => p.fill('#6fc0a8', curve([[-130, -26], [-80, -14], [20, -8], [-10, 2], [-100, 0]], true, 4), 0).fill('#c9432f', [[-140, 4], [150, 4], [150, 20], [-140, 20]], 0).line(curve([[-126, -20], [-90, -9], [0, -5], [86, -11], [136, -35]], false, 6), 3.6, '#fff6e2')).line(body, 2.4, C.black, true)
    p.at(108, -14, () => p.shape('#fffdf2', oval(0, 0, 9, 7), 1.8).dot(2.4, 0, 3.8), -0.4)
    for (const [x, y, w] of [[0, 16, 270], [20, 23, 190]] as const) p.lens(x, y, w, 3, SEA.foam, 0.9)
  },
}

// Sea, sand, fields and walls --------------------------------------------------------------------------

/**
 * A wall is a lot of stones, and none of them ever moves: so a stretch of it is printed once, `long` metres of it and `tall` metres high, and
 * laid end to end. What is drawn on it must begin again after that length. Then it stands at any depth, with its foot at `foot`.
 */
const printed = (long: number, tall: number, paint: (f: Field) => void): ((f: Field, depth: number, foot: number) => void) => {
  let strip: { image: HTMLCanvasElement; key: string } | undefined
  return (f, depth, foot) => {
    const { g, w } = f
    const m = f.m(depth)
    const px = Math.min(1.7, g.getTransform().a)
    const key = `${m.toFixed(3)} ${px}`
    if (strip?.key !== key) {
      const image = document.createElement('canvas')
      image.width = Math.ceil(long * m * px) + 2
      image.height = Math.ceil(tall * m * px)
      const c = image.getContext('2d')
      if (!c) return
      c.scale(px, px)
      paint({ ...f, g: c, w: image.width / px, top: 0, foot: tall * m, at: long / 2, x: (at) => at * m, y: () => 0, m: () => m })
      strip = { image, key }
    }
    const { image } = strip
    const half = w / 2 / m
    for (let k = Math.floor((f.at - half) / long); k * long < f.at + half; k++) g.drawImage(image, f.x(k * long, depth), foot - tall * m, image.width / px, image.height / px)
  }
}

/** Where the sand begins: how far off, so many metres into the place. */
const strand = (at: number): number => 0.33 + 0.024 * Math.sin(at * 0.27 + 2) + 0.012 * Math.sin(at * 0.71)
/** The walls between the fields, from the beach to the road. */
const WALLS = [0.45, 0.575, 0.75, 1] as const

/** Sixteen stones of each, and then the same sixteen again. */
const KERBS = [0, 1].map((b) => printed(16 * 0.31, 0.4, (f) => {
  const { g, w, foot } = f
  const u = f.m(1)
  for (const [c, k, dy] of [[LAVA.deep, 1, 0], [LAVA.mid, 0.78, -0.02], [LAVA.lit, 0.4, -0.055]] as const) {
    g.fillStyle = c
    g.beginPath()
    if (!dy) g.rect(0, foot - 0.12 * u, w, 0.09 * u)
    for (let i = -1; i < 18; i++) {
      const s = ((i + 16) % 16) + b * 40
      const r = (0.085 + hash(s * 3.3) * 0.07) * u * k
      const [x, y] = [(i + hash(s) * 0.5) * 0.31 * u - (1 - k) * 0.04 * u, foot - 0.11 * u + dy * u]
      g.moveTo(x + r * 1.3, y)
      g.ellipse(x, y, r * 1.3, r * 0.86, 0, 0, 7)
    }
    g.fill()
  }
}))

const island = (f: Field): void => {
  const { g, w, foot, time } = f
  const strip = (d: number, long: number, thick: number, x: number): void => {
    const y = f.y(d)
    g.moveTo(x - long, y)
    g.quadraticCurveTo(x, y - thick, x + long, y)
    g.quadraticCurveTo(x, y + thick, x - long, y)
  }
  // The sea is glass today: a few long bars, and the sun in splinters.
  for (const [colour, seed, a] of [['#176f94', 3, 0.42], ['#a8ecd8', 9, 0.5]] as const) {
    g.fillStyle = colour
    g.globalAlpha = a
    g.beginPath()
    for (let i = 0; i < 18; i++) {
      const [d, span] = [0.02 + 0.28 * hash(i * 3.1 + seed), w + 400]
      strip(d, 40 + 260 * d * (0.5 + hash(i)), 1 + d * 7, ((((hash(i * 7.7 + seed) * 3000 + f.x(0, d) + time * 5) % span) + span) % span) - 200)
    }
    g.fill()
  }
  g.globalAlpha = 1
  g.fillStyle = '#fffff4'
  g.beginPath()
  for (let i = 0; i < 34; i++) {
    const k = Math.sin(time * (1.4 + hash(i) * 1.6) + i * 2.3)
    if (k < 0.2) continue
    const [d, span] = [0.015 + 0.26 * hash(i * 4.7) ** 1.4, w + 40]
    strip(d, (3 + 26 * d) * k, 0.8 + 4 * d * k, ((((hash(i * 9.1) * 3000 + f.x(0, d)) % span) + span) % span) - 20)
  }
  g.fill()
  const edge = (add: number): void => {
    const reach = w / 2 / f.m(0.36) + 2
    for (let at = Math.floor(f.at - reach); at <= f.at + reach; at += 1.5) g.lineTo(f.x(at, 0.36), f.y(strand(at) + add))
  }
  const lap = Math.sin(time * 0.7) * 0.007
  for (const [add, colour] of [[-0.09, SEA.shoal + 'a0'], [-0.045, SEA.pale + 'd8'], [-0.012 + lap, SEA.foam], [0.004 + lap, SAND.shade], [0.018, SAND.lit]] as const) {
    g.fillStyle = colour
    g.beginPath()
    edge(add)
    g.lineTo(w + 60, foot + 60)
    g.lineTo(-60, foot + 60)
    g.fill()
  }

  // Fields: white beds, green rows, black walls. Every one of them has been carried here by the basket.
  const LONG = 5.2
  const bent = (at: number, d: number): number => f.x(at + 0.5 * Math.sin(d * 9 + at), d)
  for (let b = 0; b < 3; b++) {
    const [d0, d1] = [WALLS[b]!, WALLS[b + 1]!]
    const reach = w / 2 / f.m(d0) + 1
    const from = Math.floor((f.at - reach) / LONG + b * 0.37) - 1
    const to = Math.ceil((f.at + reach) / LONG + b * 0.37) + 1
    const start = (i: number): number => (i - b * 0.37 + (hash(i * 5.3 + b * 9) - 0.5) * 0.4) * LONG
    const kinds: { colour: string; dark: string; rows: [number, number][] }[] = [{ colour: '#8fcf4c', dark: '#4d9a4c', rows: [] }, { colour: '#5fb27a', dark: '#2f7f5e', rows: [] }, { colour: '#d9c36a', dark: '#b3964a', rows: [] }]
    g.fillStyle = b % 2 ? '#fbf3da' : SAND.lit
    g.fillRect(0, f.y(d0), w, f.y(d1) - f.y(d0) + 2)
    for (let i = from; i < to; i++) {
      const [a, z] = [start(i), start(i + 1)]
      const kind = hash(i * 2.9 + b * 4.1)
      if (kind > 0.93) continue
      const k = kinds[kind < 0.6 ? 0 : kind < 0.84 ? 1 : 2]!
      for (let at = a + 0.5; at < z - 0.36; at += 0.52) k.rows.push([at, 0.17])
    }
    for (const { colour, dark, rows } of kinds) for (const [c, wide, lift] of [[dark, 1, 0], [colour, 0.62, 0.05]] as const) {
      if (!rows.length) continue
      g.fillStyle = c
      g.beginPath()
      const [y0, y1] = [f.y(d0 + 0.012), f.y(d1 - 0.006)]
      const [u0, u1] = [f.m(d0), f.m(d1)]
      for (const [at, half] of rows) {
        const [x0, x1] = [f.x(at, d0), f.x(at, d1)]
        if (Math.max(x0, x1) < -20 || Math.min(x0, x1) > w + 20) continue
        const [h0, h1, r0, r1] = [half * wide * u0, half * wide * u1, lift * u0, lift * u1]
        // A row is a string of tufts: narrow, wide, narrow, wide. Far away it is a line.
        if (!b) { g.moveTo(x0 - h0, y0 - r0); g.lineTo(x0 + h0, y0 - r0); g.lineTo(x1 + h1, y1 - r1); g.lineTo(x1 - h1, y1 - r1); g.closePath(); continue }
        g.moveTo(x0 - h0, y0 - r0)
        g.lineTo(x0 + h0, y0 - r0)
        for (const t of [0.25, 0.5, 0.75, 1]) {
          const [x, y, h, r] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, h0 + (h1 - h0) * t, r0 + (r1 - r0) * t]
          g.lineTo(x + h * 0.84, y - r - (y1 - y0) * 0.12)
          g.lineTo(x + h * 1.06, y - r)
        }
        for (const t of [1, 0.75, 0.5, 0.25]) {
          const [x, y, h, r] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, h0 + (h1 - h0) * t, r0 + (r1 - r0) * t]
          g.lineTo(x - h * 1.06, y - r)
          g.lineTo(x - h * 0.84, y - r - (y1 - y0) * 0.12)
        }
        g.closePath()
      }
      g.fill()
    }
    // Close by one sees the leaves: long, narrow, and each with an opinion of its own.
    for (const [n, { colour, rows }] of kinds.entries()) {
      if (!b || !rows.length) continue
      g.strokeStyle = blend(colour, '#fbffd0', 0.45)
      g.lineCap = 'round'
      g.lineWidth = Math.max(1, f.m(d1) * 0.022)
      g.beginPath()
      for (const [k, [at]] of rows.entries()) {
        const [x0, x1] = [f.x(at, d0), f.x(at, d1)]
        if (Math.max(x0, x1) < -20 || Math.min(x0, x1) > w + 20) continue
        for (const t of b === 2 ? [0.2, 0.56, 0.94] : [0.7]) {
          const [x, y, q] = [x0 + (x1 - x0) * t, f.y(d0) + (f.y(d1) - f.y(d0)) * t, f.m(d0 + (d1 - d0) * t) * 0.17]
          const lean = (hash(k * 3.7 + t * 9 + n) - 0.5) * q * 0.6 + Math.sin(time * 1.2 + at) * q * 0.08
          g.moveTo(x - q * 0.8, y - q * 0.7)
          g.quadraticCurveTo(x - q * 0.3 + lean, y - q * 0.9, x, y)
          g.quadraticCurveTo(x + lean * 0.4, y - q * 0.7, x + lean, y - q * 1.25)
          g.moveTo(x, y)
          g.quadraticCurveTo(x + q * 0.3, y - q * 0.9, x + q * 0.84, y - q * 0.6)
        }
      }
      g.stroke()
    }
    // Walls of lava, knee-high, against the wind from the sea.
    for (const [c, k, dy] of [[LAVA.dark, 1, 0], [LAVA.warm, 0.6, -0.05]] as const) {
      g.fillStyle = c
      g.beginPath()
      for (let i = from; i < to; i++) {
        const at = start(i)
        const [x0, x1, y0, y1, h0, h1] = [bent(at, d0), bent(at, d1), f.y(d0), f.y(d1), f.m(d0) * 0.13 * k, f.m(d1) * 0.13 * k]
        g.moveTo(x0 - h0, y0 + dy * f.m(d0))
        g.lineTo(x0 + h0, y0 + dy * f.m(d0))
        g.lineTo(x1 + h1, y1 + dy * f.m(d1))
        g.lineTo(x1 - h1, y1 + dy * f.m(d1))
        g.closePath()
      }
      g.fill()
    }
    if (b === 2) break
    KERBS[b]!(f, d1, f.y(d1) + 0.05 * f.m(d1))
  }
}

/** Twelve stones long, before it all begins again. */
const [STONES, WIDE] = [12, 0.44] as const
/** Under the road: black stones laid upon one another without anything between them but the wind. */
const drystone = printed(STONES * WIDE, 2.4, (f) => {
  const { g, w, top, foot } = f
  const u = f.m(1) / 100
  const [wide, high] = [WIDE, 21 * u]
  g.fillStyle = LAVA.deep
  g.fillRect(0, 0, w, foot)
  const reach = w / 2 / f.m(1) + 1
  const rows = Math.ceil((foot - top) / high) + 1
  const stones: { x: number; y: number; rx: number; ry: number; s: number; tone: number }[] = []
  for (let row = 0; row < rows; row++) {
    for (let i = Math.floor((f.at - reach) / wide); i < (f.at + reach) / wide; i++) {
      const s = (((i % STONES) + STONES) % STONES) * 3.3 + row * 17
      const big = hash(s + 2)
      stones.push({ x: f.x((i + (row % 2) * 0.5 + (hash(s) - 0.5) * 0.34) * wide, 1), y: foot - (row + 0.45 + (hash(s + 1) - 0.5) * 0.3) * high, rx: (17 + big * 13) * u, ry: (8.6 + big * 5) * u, s, tone: Math.floor(hash(s + 5) * 3) })
    }
  }
  /** Six corners, rubbed a little. */
  const rough = (x: number, y: number, rx: number, ry: number, s: number): void => {
    const at = (k: number): Pt => { const a = ((k % 6) / 6) * Math.PI * 2 + hash(s) * 1.2; const q = 0.94 + hash(s + (k % 6) * 1.9) * 0.34; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q] }
    for (let k = 0; k < 6; k++) {
      const [[a, b], [c, d], [e, h]] = [at(k), at(k + 1), at(k + 2)]
      if (!k) g.moveTo(a + (c - a) * 0.76, b + (d - b) * 0.76)
      g.quadraticCurveTo(c, d, c + (e - c) * 0.24, d + (h - d) * 0.24)
      g.lineTo(c + (e - c) * 0.76, d + (h - d) * 0.76)
    }
  }
  for (let tone = 0; tone < 3; tone++) for (const [colours, k, dx, dy] of [[['#40364a', '#54444e', '#332b3a'], 1, 0, 0], [['#6f5f68', '#8f7462', '#584a58'], 0.74, -2, -1.8], [['#8d7c7c', '#b89a78', '#75646a'], 0.34, -6, -4]] as const) {
    g.fillStyle = colours[tone]!
    g.beginPath()
    for (const c of stones) if (c.tone === tone) rough(c.x + dx * u, c.y + dy * u, c.rx * k, c.ry * k, c.s)
    g.fill()
  }
  // Moss, as high as the tide.
  g.fillStyle = '#5f8f4a'
  g.globalAlpha = 0.6
  g.beginPath()
  g.moveTo(0, foot + 2)
  const wave = (Math.PI * 2) / (STONES * WIDE)
  for (let x = 0; x <= w + 20; x += 12 * u) g.lineTo(x, foot - (7 + 3.4 * Math.sin((x / u / 100) * wave * 3) + 2.4 * Math.sin((x / u / 100) * wave * 7)) * u)
  g.lineTo(w, foot + 2)
  g.fill()
  g.globalAlpha = 1
})

const dry = (f: Field): void => {
  const m = f.m(1)
  // Higher up there is only what the road hides.
  f.g.fillStyle = LAVA.deep
  f.g.fillRect(0, f.top - 1.7 * m, f.w, f.foot - f.top + 1.7 * m)
  drystone(f, 1, f.foot)
}

/** Two metres of water that one could read through: white sand, brown weed, the sun in meshes, and fish that are only shadows. */
const glass = (f: Field): void => {
  const { g, w, top, foot, time } = f
  const u = f.m(1) / 100
  const each = (gap: number, from: number, to: number, seed: number, what: (x: number, y: number, m: number, i: number) => void): void => {
    const reach = w / f.m(from) / 2 + 2
    for (let i = Math.floor((f.at - reach) / gap); i < (f.at + reach) / gap; i++) {
      const d = from + hash(i * 5.7 + seed) * (to - from)
      const [x, y] = [f.x((i + hash(i * 3.1 + seed)) * gap, d), f.y(d)]
      if (x > -200 && x < w + 200 && y > top && y < foot + 40) what(x, y, f.m(d), i + seed * 31)
    }
  }
  const patch = (x: number, y: number, r: number, i: number, flat = 0.22): void => {
    const at = (k: number): Pt => { const a = (k / 8) * Math.PI * 2; const q = r * (0.76 + 0.3 * Math.sin(k * 2.4 + i)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * flat] }
    const mid = (k: number): Pt => { const [[a, b], [c, d]] = [at(k % 8), at((k + 1) % 8)]; return [(a + c) / 2, (b + d) / 2] }
    g.moveTo(...mid(0))
    for (let k = 1; k <= 8; k++) g.quadraticCurveTo(...at(k % 8), ...mid(k % 8))
  }
  for (const [colour, a, gap, from, to, seed, big] of [['#fbf7da', 0.55, 1.5, 1.2, 2.2, 1, 1.2], ['#0f7f80', 0.3, 2.1, 1.3, 3.2, 3, 0.9], ['#3f8a5c', 0.42, 2.9, 1.34, 2.9, 7, 0.5]] as const) {
    g.fillStyle = colour
    g.globalAlpha = a
    g.beginPath()
    each(gap, from, to, seed, (x, y, m, i) => patch(x, y, m * big * (0.5 + hash(i) * 0.7), i))
    g.fill()
  }
  // Weed stands on its meadows and leans with the swell.
  g.lineCap = 'round'
  g.lineWidth = Math.max(1.6, 4.4 * u)
  for (const [colour, side, k0] of [['#2f6a4c', 0, 0.5], ['#5f9a4a', 1, 0.9]] as const) {
    g.strokeStyle = colour
    g.globalAlpha = k0
    g.beginPath()
    each(2.9, 1.34, 2.9, 7, (x, y, m, i) => {
      for (let k = -3; k <= 3; k++) {
        if ((k + 3) % 2 !== side) continue
        const [sx, h, lean] = [x + k * m * 0.035, m * (0.2 + hash(i + k) * 0.14 - Math.abs(k) * 0.018), k * m * 0.045 + Math.sin(time * 0.9 + k * 0.3 + i) * m * 0.05]
        g.moveTo(sx, y + Math.abs(k))
        g.bezierCurveTo(sx - m * 0.03, y - h * 0.36, sx + lean + m * 0.05, y - h * 0.62, sx + lean, y - h)
      }
    })
    g.stroke()
  }
  // Meshes of light: cell beside cell, all of them round at the corners and none of them still.
  g.strokeStyle = '#fbffe8'
  for (const [from, to, a, thick] of [[1.2, 1.62, 0.6, 1.9], [1.62, 2.5, 0.34, 2.3]] as const) {
    g.globalAlpha = a
    g.lineWidth = Math.max(1, thick * u)
    g.beginPath()
    for (let d = from, row = 0; d < to; d += 0.085 + (d - 1.1) * 0.07, row++) {
      const m = f.m(d)
      if (f.y(d) > foot + 20) break
      const gap = 0.46
      for (let i = Math.floor((f.at - w / 2 / m) / gap) - 1; i < (f.at + w / 2 / m) / gap + 1; i++) {
        const s = hash(i * 1.9 + row * 7 + from)
        if (s < 0.5) continue
        const [x, y, r] = [f.x((i + (row % 2) * 0.5) * gap, d), f.y(d), m * gap * (0.4 + s * 0.16)]
        const p = (k: number): Pt => { const a = (k / 6) * Math.PI * 2 + s * 3; const q = r * (1 + 0.24 * Math.sin(k * 2.6 + s * 40 + time * 0.9)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.3] }
        const mid = (k: number): Pt => { const [[a, b], [c, e]] = [p(k % 6), p((k + 1) % 6)]; return [(a + c) / 2, (b + e) / 2] }
        const open = s > 0.8 ? 6 : 4
        g.moveTo(...mid(0))
        for (let k = 1; k <= open; k++) g.quadraticCurveTo(...p(k % 6), ...mid(k % 6))
      }
    }
    g.stroke()
  }
  // Fish, all with the same idea.
  g.fillStyle = '#0c5f66'
  g.globalAlpha = 0.5
  g.beginPath()
  for (let s = 0; s < 3; s++) {
    const d = 1.4 + s * 0.46
    const m = f.m(d)
    const span = w + 500
    const x0 = ((((s * 733 + f.x(0, d) + time * (26 + s * 9)) % span) + span) % span) - 250
    for (let i = 0; i < 7; i++) {
      const [x, y, l] = [x0 - (i % 3) * m * 0.24 - i * m * 0.05, f.y(d) + ((i % 4) - 1.5) * m * 0.06 + Math.sin(time * 2 + i) * 1.5, m * 0.085]
      g.moveTo(x + l, y)
      g.quadraticCurveTo(x, y - l * 0.5, x - l * 0.8, y)
      g.lineTo(x - l * 1.4, y - l * 0.34)
      g.lineTo(x - l * 1.4, y + l * 0.34)
      g.lineTo(x - l * 0.8, y)
      g.quadraticCurveTo(x, y + l * 0.5, x + l, y)
    }
  }
  g.fill()
  // A line of foam along the foot of the wall.
  g.globalAlpha = 1
  g.fillStyle = SEA.foam
  g.beginPath()
  for (let i = Math.floor(f.at - w / f.m(1) / 2) * 3 - 3; i < (f.at + w / f.m(1) / 2 + 1) * 3; i++) {
    const [x, l] = [f.x(i / 3, 1.1), (15 + hash(i) * 24) * u]
    const s = (2.4 + 4 * hash(i * 3) * (0.6 + 0.4 * Math.sin(time * 1.1 + i))) * u
    g.moveTo(x - l, top + 1)
    g.quadraticCurveTo(x - l * 0.4, top - s * 1.4, x, top - s)
    g.quadraticCurveTo(x + l * 0.6, top - s * 0.6, x + l, top + 1)
    g.quadraticCurveTo(x, top + 5 * u, x - l, top + 1)
  }
  g.fill()
}

export const lyson: Land = {
  light: { sky: SKY, haze: HAZE, tint: '#fffef8', dark: 0 },
  cuts: {
    gate, crater, islet, fleet, heap1: heap([[-70, 8, 30], [0, 14, 44], [56, 8, 34], [100, 4, 26], [-128, 14, 26, 1], [-84, 30, 32, -1], [-26, 54, 46, 1], [40, 38, 36, -1], [90, 22, 28, 1], [130, 10, 20]], 330, 108), heap2: heap([[-20, 6, 26], [30, 6, 26], [-70, 10, 20], [-36, 25, 29, 1], [14, 33, 33, -1], [56, 16, 23, 1], [84, 7, 14]], 210, 72),
    hall, pole, waterer1: waterer(0), waterer2: waterer(1), picker, barringtonia, cairn,
    rack, sort1: sorters(false), sort2: sorters(true), dogs1: dogs(false), dogs2: dogs(true), load, porter1: porter(false), porter2: porter(true), lonely1: lonely(false), lonely2: lonely(true),
    hull, painter1: painter(false), painter2: painter(true), grill1: grill(false), grill2: grill(true), mats,
    pool1: pool(0), pool2: pool(1), boy1: boy(false), boy2: boy(true), octopus1: octopus(false), octopus2: octopus(true), gatherer, ferry,
  },
  plain: { wash: [[0, SEA.far], [0.12, SEA.deep], [0.26, SEA.green], [0.34, SEA.shoal], [0.5, SAND.lit], [1, SAND.mid]], marks: 'none', ink: SEA.foam, paint: island },
  bank: { deep: 32, wash: [[0, LAVA.mid], [1, LAVA.dark]], marks: 'none', ink: KEY, paint: dry },
  near: { wash: [[0, '#a4ead0'], [0.16, '#79dcc2'], [0.5, '#2fb3a4'], [1, '#0f7f88']], marks: 'none', ink: SEA.foam, level: true, paint: glass },
  lay({ put, live }) {
    const mid = 27
    const hero = { across: 0.16 }
    put('heap1', mid, 0.001, { moves: 'drift', dx: -3.6, up: 1.9, pace: 0.6 })
    put('heap2', mid, 0.001, { moves: 'drift', dx: 0.2, up: 3.1, pace: 0.8 })
    put('heap1', mid, 0.001, { moves: 'drift', dx: 5.4, up: 0.7, pace: 0.5, flip: true })
    put('heap2', mid, 0.001, { moves: 'drift', dx: -7.4, up: 3, pace: 0.7, flip: true })
    put('islet', mid, 0.03, { ...hero, dx: -0.24, up: -0.02 })
    put('crater', mid, 0.034, { ...hero, dx: -5.5, up: -0.06 })
    put('fleet', mid, 0.036, { ...hero, dx: 4.2, up: -0.12 })
    put('gate', mid, 0.04, { ...hero, up: -0.38 })
    live(mid, 0.0401, wash, { ...hero, up: -0.38 })

    for (const [at, depth, flip] of [[0.6, 0.52, false], [33.4, 0.6, true], [48.6, 0.5, false]] as const) put('barringtonia', at, depth, { flip, moves: 'sway', pace: 0.5, size: 0.82 })
    put('hall', 25.6, 0.56)
    put('pole', 23.4, 0.57)
    live(23.4, 0.571, carved)
    const can = { turns: ['waterer2'], every: 0.5 }
    put('waterer1', 11.6, 0.63, can)
    put('waterer1', 36.8, 0.64, { ...can, flip: true })
    for (const [at, depth, flip] of [[8.4, 0.72, false], [15.2, 0.76, true], [20.4, 0.6, false], [28, 0.7, true], [40.6, 0.7, false]] as const) put('picker', at, depth, { flip })

    const poses = (before: string, after: string, at: number, depth: number, turn: number): void => {
      put(before, at, depth, { when: [-99, turn] })
      put(after, at, depth, { when: [turn, 99] })
    }
    // Room for the warning signs is left at 0 to 1, 12 to 16, 24 to 28 and 36 to 39 metres, for the kilometre stone from 20 to 27, and for somebody's front door round 41.
    put('rack', 3, 0.93)
    poses('sort1', 'sort2', 5.9, 0.94, -2.6)
    poses('dogs1', 'dogs2', 8.7, 0.96, -0.4)
    put('load', 17.8, 0.94)
    poses('porter1', 'porter2', 19.4, 0.95, -2.2)
    poses('lonely1', 'lonely2', 10.9, 0.95, 0.4)
    put('hull', 31.4, 0.91)
    live(31.4, 0.911, pupil)
    poses('painter1', 'painter2', 28.55, 0.93, -2)
    poses('grill1', 'grill2', 35, 0.95, -2.4)
    live(35, 0.951, smoke)
    put('mats', 40.6, 0.87)
    for (const [i, at] of [0.8, 13.6, 25.6, 37.8, 43.6, 46.4, 49.6, 53].entries()) put('cairn', at, 0.975, { flip: i % 2 === 1, size: 0.84 + (i % 3) * 0.14 })

    // The pools.
    for (const [i, [at, depth]] of ([[3, 1.5], [15.4, 1.46], [26.4, 1.5], [37.4, 1.48], [50, 1.5]] as const).entries()) put(i % 2 ? 'pool2' : 'pool1', at, depth, { flip: i > 2 })
    put('octopus1', 8.8, 1.62, { turns: ['octopus2'], every: 0.7, moves: 'float' })
    put('boy1', 21.2, 1.72, { size: 0.82, when: [-99, -1.2] })
    put('boy2', 21.2, 1.72, { size: 0.82, when: [-1.2, 99] })
    put('ferry', 32.2, 1.73, { moves: 'float', pace: 0.9, size: 0.8 })
    put('gatherer', 43, 1.68, { size: 0.92 })
    // On a telephone one sees further down.
    put('pool2', 11.4, 2.4, { size: 1.1 })
    put('ferry', 18, 2.74, { moves: 'float', flip: true })
    put('pool1', 26, 2.4, { size: 1.1 })
    put('gatherer', 4.6, 2.62, { flip: true })
    put('octopus1', 34.4, 2.52, { turns: ['octopus2'], every: 0.6, moves: 'float', flip: true })
    put('pool2', 40.6, 2.4, { flip: true })
  },
}

export { lyson as land }
