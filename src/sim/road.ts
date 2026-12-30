import { FEEL } from './feel.ts'
import { between, pick, rng } from './rng.ts'

export type PlaceId = 'city' | 'rubber' | 'dunes' | 'cham' | 'bay' | 'cape' | 'mai' | 'lantern' | 'dragon' | 'pass' | 'river' | 'caves' | 'doong' | 'ngang' | 'karst' | 'village'
/** Everything there is to paint: the places on the road, and the yard on the morning after. */
export type Scenery = PlaceId | 'morning'
export type HazardKind = 'bump' | 'hole' | 'planks' | 'ducks' | 'buffalo' | 'sheep'

export interface Hazard {
  kind: HazardKind
  x: number
  /** Speed in m/s at which a careful rider takes it. Zero means wait for it to pass. */
  safe: number
  /** How big it is, for its kind. */
  size: number
  /** Somebody rides ahead and points at it. */
  shown?: true
}

/** One place on National Route 1, and the stretch of road it has here. */
export interface PlaceOnRoad {
  id: PlaceId
  from: number
  to: number
  /** Kilometres to Hà Nội where it begins, as the kilometre stones have it. */
  km: number
  /** When you are there: hours since midnight on the 26th of the last month. It has 29 days, so the year ends at hour 96. */
  hours: readonly [number, number]
}

/** The yard behind the house, past the end of the road. */
const YARD = 60
const START = -60

export const PLACES: readonly PlaceOnRoad[] = (() => {
  const table: [PlaceId, long: number, km: number, from: number, to: number][] = [
    // 26 Chạp
    ['city', 70, 1719, 6, 7],
    ['rubber', 48, 1649, 7.6, 8.8],
    ['dunes', 52, 1531, 12.5, 13.4],
    ['cham', 50, 1385, 15.5, 16.4],
    ['bay', 48, 1280, 17.7, 18.5],
    // 27 Chạp
    ['cape', 50, 1159, 29.7, 30.5],
    ['mai', 48, 1040, 33.9, 34.8],
    ['lantern', 48, 777, 41.8, 42.4],
    ['dragon', 50, 759, 45, 45.5],
    // 28 Chạp
    ['pass', 70, 734, 54.3, 55.2],
    ['river', 50, 654, 56.5, 57.3],
    ['caves', 42, 475, 60.8, 61.4],
    ['doong', 26, 470, 61.5, 61.9],
    ['ngang', 44, 423, 64, 64.6],
    // 29 Chạp, the last day of the year
    ['karst', 50, 93, 88.8, 89.5],
    ['village', 100, 44, 91.4, 94.6],
  ]
  let x = 0
  return table.map(([id, long, km, a, b], i) => {
    const from = i ? x : START
    x += long
    return { id, from, to: i < table.length - 1 ? x : x + YARD, km, hours: [a, b] as const }
  })
})()

/** Metres from the front door in Saigon to the gate at home. */
export const LENGTH = PLACES.at(-1)!.to - YARD

export const placeAt = (x: number): PlaceOnRoad => PLACES.find((p) => x < p.to) ?? PLACES.at(-1)!

/** Home is this far from Hà Nội, so that Saigon is exactly 1,700 kilometres away. */
export const HOME_KM = 19

/** Between two places the kilometres and the hours fly. */
const HOP = 5
const steps = (value: (p: PlaceOnRoad, end: 0 | 1) => number): [number, number][] =>
  PLACES.flatMap((p, i): [number, number][] => [[i ? p.from + HOP : 0, value(p, 0)], [i < PLACES.length - 1 ? p.to - HOP : LENGTH, value(p, 1)]])
const reading = (table: readonly (readonly [number, number])[], x: number): number => {
  const i = table.findIndex(([at]) => at >= x)
  if (i < 0) return table.at(-1)![1]
  if (!i) return table[0]![1]
  const [[x0, a], [x1, b]] = [table[i - 1]!, table[i]!]
  return a + ((b - a) * (x - x0)) / (x1 - x0)
}
/** Each place is a few dozen kilometres long, or as far as the next one, and the last one ends at the front door. */
const KM = steps((p, end) => {
  if (!end) return p.km
  const next = PLACES[PLACES.indexOf(p) + 1]
  return next ? p.km - Math.min(24, (p.km - next.km) * 0.4) : HOME_KM
})
const HOURS = steps((p, end) => p.hours[end])

/** Kilometres to Hà Nội, as the stones have it, and home. */
export const kmStone = (x: number): number => Math.round(reading(KM, x))
export const kmLeft = (x: number): number => Math.max(0, kmStone(x) - HOME_KM)
/** What the clock says here if you neither hurry nor dawdle. */
export const hourAt = (x: number): number => reading(HOURS, x)

const SAFE: Record<HazardKind, number> = { bump: 3.4, hole: 4, planks: 4.6, ducks: 0, buffalo: 0, sheep: 0 }
/** Metres from the middle of one to where it begins. A bridge is long, and it is the first plank that throws you. */
export const EDGE: Record<HazardKind, number> = { bump: 1.6, hole: 1.4, planks: 5.4, ducks: 0, buffalo: 0, sheep: 0 }
const STEP = 0.2
const END = LENGTH + YARD

const smooth = (t: number): number => t * t * (3 - 2 * t)
const hill = (d: number, w: number): number => Math.exp(-(d * d) / (w * w))
/** A flat top with ramps either side: 1 inside `half`, 0 beyond `half + ramp`. */
const plateau = (d: number, half: number, ramp: number): number =>
  smooth(Math.min(1, Math.max(0, (half + ramp - Math.abs(d)) / ramp)))

function shapeOf(h: Hazard, x: number): number {
  return Math.abs(x - h.x) > 7 ? 0 : h.size * rise(h, x - h.x)
}

function rise(h: Hazard, d: number): number {
  switch (h.kind) {
    case 'bump':
      return FEEL.bump * hill(d, FEEL.bumpLong)
    case 'hole':
      return -FEEL.hole * hill(d, FEEL.holeLong)
    case 'planks': {
      let y = 0.1 * plateau(d, 4.2, 1.2)
      for (let i = -3; i <= 3; i++) y += FEEL.plank * hill(d - i * 1.35, 0.42)
      return y
    }
    default:
      return 0
  }
}

export interface Road {
  /** Ground line, left to right, every 20 cm. */
  points: readonly (readonly [number, number])[]
  hazards: readonly Hazard[]
  y(x: number): number
  slope(x: number): number
}

/** What waits in each place, how far into it, what it may be, and how big. */
interface Waiting { at: readonly [number, number]; kinds: readonly HazardKind[]; size?: number; shown?: true }
const wait = (lo: number, hi: number, kinds: string, more: { size?: number; shown?: true } = {}): Waiting => ({ at: [lo, hi], kinds: kinds.split(' ') as HazardKind[], ...more })
/**
 * There is never more than one thing at a time to think about, so the gaps are where people are met and messages read: see meetings.ts and
 * story.ts. The first one of all is small, and somebody shows it to you.
 */
const WAITING: readonly [PlaceId, readonly Waiting[]][] = [
  ['city', [wait(61, 63, 'hole', { size: 0.62, shown: true })]],
  ['rubber', [wait(35, 38, 'planks')]],
  ['cham', [wait(14, 18, 'sheep'), wait(41, 44, 'hole bump')]],
  ['cape', [wait(42, 44, 'hole', { shown: true })]],
  ['mai', [wait(38, 41, 'bump hole')]],
  ['lantern', [wait(40, 43, 'bump')]],
  ['dragon', [wait(14, 17, 'hole bump')]],
  ['pass', [wait(18, 20, 'hole', { size: 0.8 }), wait(56, 60, 'hole bump', { size: 1.15 })]],
  ['river', [wait(14, 18, 'ducks'), wait(43, 45, 'hole bump')]],
  ['caves', [wait(10, 13, 'planks')]],
  ['karst', [wait(16, 20, 'buffalo'), wait(41, 44, 'bump hole', { size: 1.1 })]],
  ['village', [wait(10, 13, 'planks'), wait(40, 43, 'bump hole')]],
]

export function buildRoad(seed: number): Road {
  const r = rng(seed ^ 0x51ed270b)
  const knots: [number, number][] = [[START, 0]]
  const span = (id: PlaceId): PlaceOnRoad => PLACES.find((p) => p.id === id)!
  /** Up and down between two heights, every `lo` to `hi` metres. */
  const roll = (from: number, to: number, lo: number, hi: number, high: [number, number], low: [number, number]): void => {
    for (let x = from, up = true; x < to; x += between(r, lo, hi), up = !up) knots.push([x, up ? between(r, ...high) : between(r, ...low)])
  }
  knots.push([span('city').to - 2, 0])
  roll(span('rubber').from + 8, span('rubber').to - 4, 8, 12, [0.2, 0.5], [-0.3, 0])
  roll(span('dunes').from + 6, span('dunes').to - 4, 11, 15, [0.6, 1.2], [-0.2, 0.1])
  roll(span('cham').from + 6, span('cham').to - 4, 13, 17, [0.2, 0.5], [0, 0.1])
  roll(span('bay').from + 6, span('bay').to - 4, 12, 16, [0.3, 0.7], [0, 0.1])
  roll(span('cape').from + 6, span('cape').to - 4, 11, 15, [0.6, 1.1], [0, 0.2])
  roll(span('mai').from + 6, span('mai').to - 4, 12, 16, [0.2, 0.5], [0, 0.1])
  knots.push([span('lantern').from + 2, 0], [span('lantern').to - 2, 0])
  // Over the Hàn river, beside the dragon.
  const { from: d0, to: d1 } = span('dragon')
  knots.push([d0 + 8, 0.2], [d0 + 18, 1.4], [d1 - 16, 1.4], [d1 - 5, 0.2])
  // Hải Vân: two climbs, then the long way down.
  const { from: p0, to: p1 } = span('pass')
  knots.push([p0 + 2, 0], [p0 + 17, 2.6], [p0 + 24, 2.7], [p0 + 42, 5.8], [p0 + 49, 5.9], [p1 + 4, 0.5])
  roll(span('river').from + 14, span('river').to - 4, 12, 16, [0.2, 0.5], [0, 0.1])
  roll(span('caves').from + 6, span('caves').to - 4, 10, 14, [0.4, 0.9], [-0.1, 0.2])
  // Down into the mountain, and out of it again.
  knots.push([span('doong').from + 3, 0], [span('doong').from + 10, -0.7], [span('doong').to - 8, -0.7], [span('doong').to - 1, 0])
  // One long climb to an empty gate.
  knots.push([span('ngang').from + 5, 0.1], [span('ngang').from + 22, 1.9], [span('ngang').from + 28, 1.9], [span('ngang').to - 2, 0.2])
  roll(span('karst').from + 6, span('karst').to - 4, 12, 16, [0.2, 0.5], [0, 0.1])
  roll(span('village').from + 6, LENGTH - 48, 9, 13, [0.3, 0.6], [0, 0.25])
  knots.push([LENGTH - 22, 0.3], [END, 0.3])

  const hazards: Hazard[] = []
  for (const [id, spots] of WAITING) {
    let last: HazardKind | undefined
    for (const { at, kinds, size = 1, shown } of spots) {
      const kind = pick(r, kinds.length > 1 ? kinds.filter((k) => k !== last) : kinds)
      hazards.push({ kind, x: span(id).from + between(r, ...at) + (id === 'city' ? -START : 0), safe: SAFE[kind], size, ...(shown && { shown }) })
      last = kind
    }
  }
  hazards.sort((a, b) => a.x - b.x)
  return pave(knots, hazards)
}

/** Lays a road over the heights in `knots`, with something in the way here and there. */
export function pave(knots: readonly (readonly [number, number])[], hazards: readonly Hazard[]): Road {
  let k = 0
  const base = (x: number): number => {
    while (k > 0 && knots[k]![0] > x) k--
    while (k < knots.length - 2 && knots[k + 1]![0] <= x) k++
    const [x0, y0] = knots[k]!
    const [x1, y1] = knots[k + 1]!
    return y0 + (y1 - y0) * smooth(Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))
  }
  const count = Math.round((END - START) / STEP)
  const points: [number, number][] = []
  for (let i = 0; i <= count; i++) {
    const x = START + i * STEP
    let y = base(x)
    for (const h of hazards) y += shapeOf(h, x)
    points.push([x, y])
  }
  const y = (x: number): number => {
    const f = Math.min(count - 1e-6, Math.max(0, (x - START) / STEP))
    const i = Math.floor(f)
    const a = points[i]![1]
    return a + (points[i + 1]![1] - a) * (f - i)
  }
  return { points, hazards, y, slope: (x) => Math.atan2(y(x + 0.6) - y(x - 0.6), 1.2) }
}
