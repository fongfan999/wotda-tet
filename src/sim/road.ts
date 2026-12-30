import { FEEL } from './feel.ts'
import { HOME } from './route.ts'
import { between, pick, rng } from './rng.ts'

export type PlaceId =
  | 'city' | 'rubber' | 'vungtau' | 'dunes' | 'cham' | 'vinhhy' | 'bay' | 'cape' | 'eogio' | 'mai' | 'lyson' | 'lantern' | 'dragon' | 'pass' | 'river' | 'caves' | 'doong' | 'ngang' | 'lam' | 'karst'
  | 'halong' | 'terraces' | 'highland' | 'mekong' | 'market' | 'village'
/** Everything there is to paint: the places on the road, and the yard on the morning after. */
export type Scenery = PlaceId | 'morning'
export type HazardKind = 'bump' | 'hole' | 'planks' | 'melons' | 'ducks' | 'buffalo' | 'sheep'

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
  /** Kilometres from Saigon where it begins. */
  km: number
  /** When you are there: hours since midnight on the 26th of the last month. It has 29 days, so the year ends at hour 96. */
  hours: readonly [number, number]
}

/** The yard behind the house, past the end of the road. */
const YARD = 60
const START = -60

/** How many metres of road each place has, how far it is from Saigon in kilometres, and what the clock says when you get there and when you leave. */
const TABLE: Record<PlaceId, readonly [long: number, km: number, from: number, to: number]> = {
  city: [70, 0, 6, 7],
  rubber: [48, 70, 7.6, 8.8],
  vungtau: [60, 105, 9.4, 10.5],
  dunes: [52, 215, 12.5, 13.4],
  cham: [50, 335, 15, 15.8],
  vinhhy: [60, 380, 16.4, 17.1],
  bay: [48, 440, 17.7, 18.5],
  cape: [50, 560, 5.7, 6.5],
  eogio: [56, 640, 7.8, 8.6],
  mai: [48, 680, 9.9, 10.8],
  lyson: [56, 840, 13.2, 14.1],
  lantern: [48, 940, 17.8, 18.4],
  dragon: [50, 960, 21, 21.5],
  pass: [70, 985, 6.3, 7.2],
  river: [50, 1065, 8.5, 9.3],
  caves: [42, 1245, 12.8, 13.4],
  doong: [26, 1250, 13.5, 13.9],
  ngang: [44, 1297, 16, 16.6],
  lam: [52, 1420, 9.4, 10.3],
  karst: [50, 1626, 16.4, 17.1],
  halong: [56, 1780, 17.7, 18.4],
  terraces: [56, 1840, 17.6, 18.3],
  highland: [56, 540, 16.2, 17],
  mekong: [62, 60, 8.6, 9.8],
  market: [60, 150, 5.6, 6.6],
  village: [100, 0, 19.4, 22.6],
}

export const PLACES: readonly PlaceOnRoad[] = (() => {
  const ids: readonly PlaceId[] = ['city', ...HOME.way, 'village']
  // Whenever the clock goes back, a night has passed. Whoever lives far away leaves earlier: everybody comes home on the evening of the 29th.
  let day = 0
  let last = -1
  const days = ids.map((id) => {
    if (TABLE[id][2] < last) day++
    last = TABLE[id][2]
    return day
  })
  const more = 3 - day
  // The kilometres on the stones are the real ones. Only the last few places have to move up a little for those who live just before them.
  const village = HOME.km - Math.min(28, HOME.km * 0.12)
  const kms = ids.map((id) => (id === 'village' ? village : TABLE[id][1]))
  // Whoever turns inland after the sea has come further than the straight road.
  for (let i = 2; i < kms.length - 1; i++) if (kms[i]! <= kms[i - 1]!) kms[i] = (kms[i - 1]! + village) / 2
  for (let i = kms.length - 2; i > 0; i--) kms[i] = Math.min(kms[i]!, kms[i + 1]! - Math.min(12, HOME.km * 0.05))
  let x = 0
  return ids.map((id, i) => {
    const [long, , a, b] = TABLE[id]
    const from = i ? x : START
    x += long
    return { id, from, to: i < ids.length - 1 ? x : x + YARD, km: Math.round(kms[i]!), hours: [a + 24 * (days[i]! + more), b + 24 * (days[i]! + more)] as const }
  })
})()
/** Whether you come through a place on your way, and where it begins. A place that is not on it is infinitely far away. */
export const fromOf = (id: PlaceId): number => (id === 'city' ? 0 : (PLACES.find((p) => p.id === id)?.from ?? Infinity))
export const passes = (id: PlaceId): boolean => fromOf(id) < Infinity

/** Metres from the front door in Saigon to the gate at home. */
export const LENGTH = PLACES.at(-1)!.to - YARD

export const placeAt = (x: number): PlaceOnRoad => PLACES.find((p) => x < p.to) ?? PLACES.at(-1)!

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
  return next ? p.km + Math.min(24, (next.km - p.km) * 0.4) : HOME.km
})
const HOURS = steps((p, end) => p.hours[end])

/** Kilometres you still have to go. */
export const kmLeft = (x: number): number => Math.max(0, Math.round(HOME.km - reading(KM, x)))
/** What the clock says here if you neither hurry nor dawdle. */
export const hourAt = (x: number): number => reading(HOURS, x)

const SAFE: Record<HazardKind, number> = { bump: 3.4, hole: 4, planks: 4.6, melons: 2.6, ducks: 0, buffalo: 0, sheep: 0 }
/** Metres from the middle of one to where it begins. A bridge is long, and it is the first plank that throws you. */
export const EDGE: Record<HazardKind, number> = { bump: 1.6, hole: 1.4, planks: 5.4, melons: 0.9, ducks: 0, buffalo: 0, sheep: 0 }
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
    case 'melons':
      return FEEL.melon * (hill(d - 0.45, 0.3) + hill(d + 0.45, 0.3))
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
  /** The same without what only lies on it: this is the tarmac one sees. */
  tarmac: readonly (readonly [number, number])[]
  hazards: readonly Hazard[]
  envelopes: readonly Envelope[]
  y(x: number): number
  bed(x: number): number
  slope(x: number): number
}

/** What waits in each place, how far into it, what it may be, and how big. `later`: only from so many times on that you have come home. */
interface Waiting { at: readonly [number, number]; kinds: readonly HazardKind[]; size?: number; shown?: true; later?: number }
const wait = (lo: number, hi: number, kinds: string, more: { size?: number; shown?: true; later?: number } = {}): Waiting => ({ at: [lo, hi], kinds: kinds.split(' ') as HazardKind[], ...more })
/**
 * Where people are met there is nothing in the way: see meetings.ts. The first one of all is small, and somebody shows it to you. Who has been
 * home before finds more on the road every year.
 */
const WAITING: Partial<Record<PlaceId, readonly Waiting[]>> = {
  city: [wait(61, 63, 'hole', { size: 0.62, shown: true })],
  rubber: [wait(12, 14, 'melons'), wait(35, 38, 'planks')],
  vungtau: [wait(9, 11, 'bump', { later: 1 }), wait(38, 41, 'hole bump'), wait(50, 52, 'melons')],
  dunes: [wait(7, 9, 'hole'), wait(43, 45, 'bump', { later: 1 })],
  cham: [wait(14, 18, 'sheep'), wait(33, 35, 'melons', { later: 2 }), wait(41, 44, 'hole bump')],
  vinhhy: [wait(10, 12, 'bump'), wait(24, 27, 'hole'), wait(39, 41, 'melons', { later: 1 }), wait(50, 53, 'hole bump')],
  bay: [wait(32, 34, 'hole', { later: 1 }), wait(41, 43, 'bump')],
  cape: [wait(42, 44, 'hole', { shown: true })],
  eogio: [wait(11, 13, 'hole'), wait(22, 25, 'bump melons'), wait(35, 37, 'hole', { later: 2 }), wait(46, 49, 'hole bump')],
  mai: [wait(6, 8, 'bump', { later: 1 }), wait(38, 41, 'bump hole')],
  lyson: [wait(9, 11, 'melons'), wait(21, 23, 'hole'), wait(33, 35, 'bump', { later: 1 }), wait(46, 49, 'hole bump')],
  lantern: [wait(11, 13, 'bump', { later: 2 }), wait(40, 43, 'bump')],
  dragon: [wait(14, 17, 'hole bump'), wait(37, 39, 'melons')],
  pass: [wait(8, 10, 'melons', { later: 1 }), wait(18, 20, 'hole', { size: 0.8 }), wait(56, 60, 'hole bump', { size: 1.15 })],
  river: [wait(14, 18, 'ducks'), wait(43, 45, 'hole bump')],
  caves: [wait(10, 13, 'planks'), wait(35, 37, 'hole')],
  lam: [wait(12, 14, 'hole'), wait(25, 29, 'ducks'), wait(43, 46, 'bump melons')],
  karst: [wait(16, 20, 'buffalo'), wait(41, 44, 'bump hole', { size: 1.1 })],
  halong: [wait(10, 12, 'hole'), wait(22, 24, 'melons', { later: 1 }), wait(33, 36, 'bump'), wait(46, 49, 'hole bump')],
  terraces: [wait(10, 12, 'bump'), wait(22, 26, 'buffalo'), wait(46, 49, 'hole bump', { size: 1.1 })],
  highland: [wait(10, 12, 'hole'), wait(23, 25, 'bump melons'), wait(36, 38, 'hole', { later: 1 }), wait(47, 50, 'bump hole')],
  mekong: [wait(9, 12, 'planks'), wait(42, 44, 'melons'), wait(53, 55, 'bump hole')],
  market: [wait(10, 12, 'hole'), wait(23, 27, 'ducks'), wait(40, 42, 'bump melons'), wait(51, 53, 'hole')],
  village: [wait(10, 13, 'planks'), wait(40, 43, 'bump hole')],
}

/** A red envelope over the road: `up` metres above the tarmac. The high ones are for whoever hops. */
export interface Envelope { x: number; up: number }

/** How the road goes up and down in a place: every `lo` to `hi` metres, between two heights. */
const ROLLS: Partial<Record<PlaceId, readonly [lead: number, lo: number, hi: number, high: readonly [number, number], low: readonly [number, number]]>> = {
  rubber: [8, 8, 12, [0.2, 0.5], [-0.3, 0]],
  vungtau: [6, 12, 16, [0.3, 0.8], [0, 0.2]],
  dunes: [6, 11, 15, [0.6, 1.2], [-0.2, 0.1]],
  cham: [6, 13, 17, [0.2, 0.5], [0, 0.1]],
  vinhhy: [6, 10, 13, [0.9, 1.7], [0, 0.4]],
  bay: [6, 12, 16, [0.3, 0.7], [0, 0.1]],
  cape: [6, 11, 15, [0.6, 1.1], [0, 0.2]],
  eogio: [6, 10, 14, [0.9, 1.6], [0.1, 0.4]],
  mai: [6, 12, 16, [0.2, 0.5], [0, 0.1]],
  lyson: [6, 11, 15, [0.4, 0.9], [0, 0.2]],
  river: [14, 12, 16, [0.2, 0.5], [0, 0.1]],
  caves: [6, 10, 14, [0.4, 0.9], [-0.1, 0.2]],
  lam: [6, 12, 16, [0.3, 0.7], [0, 0.1]],
  karst: [6, 12, 16, [0.2, 0.5], [0, 0.1]],
  halong: [6, 11, 15, [0.4, 0.9], [0, 0.2]],
  terraces: [6, 10, 13, [1.0, 1.8], [0.2, 0.5]],
  highland: [6, 11, 15, [0.6, 1.2], [0, 0.3]],
  mekong: [6, 12, 16, [0.2, 0.5], [0, 0.1]],
  market: [6, 12, 16, [0.2, 0.4], [0, 0.1]],
}

/** `years`: how many times you have come home before. */
export function buildRoad(seed: number, years = 0): Road {
  const r = rng(seed ^ 0x51ed270b)
  const knots: [number, number][] = [[START, 0]]
  /** Up and down between two heights, every `lo` to `hi` metres. */
  const roll = (from: number, to: number, lo: number, hi: number, high: readonly [number, number], low: readonly [number, number]): void => {
    for (let x = from, up = true; x < to; x += between(r, lo, hi), up = !up) knots.push([x, up ? between(r, ...high) : between(r, ...low)])
  }
  for (const { id, from, to } of PLACES) {
    const rolls = ROLLS[id]
    if (rolls) {
      const [lead, ...how] = rolls
      roll(from + lead, to - 4, ...how)
      continue
    }
    switch (id) {
      case 'city': knots.push([to - 2, 0]); break
      case 'lantern': knots.push([from + 2, 0], [to - 2, 0]); break
      // Over the Hàn river, beside the dragon.
      case 'dragon': knots.push([from + 8, 0.2], [from + 18, 1.4], [to - 16, 1.4], [to - 5, 0.2]); break
      // Hải Vân: two climbs, then the long way down.
      case 'pass': knots.push([from + 2, 0], [from + 17, 2.6], [from + 24, 2.7], [from + 42, 5.8], [from + 49, 5.9], [to + 4, 0.5]); break
      // Down into the mountain, and out of it again.
      case 'doong': knots.push([from + 3, 0], [from + 10, -0.7], [to - 8, -0.7], [to - 1, 0]); break
      // One long climb to an empty gate.
      case 'ngang': knots.push([from + 5, 0.1], [from + 22, 1.9], [from + 28, 1.9], [to - 2, 0.2]); break
      case 'village':
        roll(from + 6, LENGTH - 48, 9, 13, [0.3, 0.6], [0, 0.25])
        knots.push([LENGTH - 22, 0.3], [END, 0.3])
    }
  }

  const hazards: Hazard[] = []
  for (const { id, from } of PLACES) {
    let last: HazardKind | undefined
    for (const { at, kinds, size = 1, shown, later = 0 } of WAITING[id] ?? []) {
      // Drawn from the hat also when it is not there yet, so that the same trip stays the same road from year to year, only fuller.
      const kind = pick(r, kinds.length > 1 ? kinds.filter((k) => k !== last) : kinds)
      const x = Math.max(0, from) + between(r, ...at)
      if (years < later) continue
      hazards.push({ kind, x, safe: SAFE[kind], size, ...(shown && { shown }) })
      last = kind
    }
  }
  hazards.sort((a, b) => a.x - b.x)
  // One thing at a time: behind each of them there is room for the sign of the next one, and for whoever has just come down from a hop.
  hazards.forEach((h, i) => {
    const before = hazards[i - 1]
    if (before) h.x = Math.max(h.x, before.x + Math.max(13.5, EDGE[before.kind] + EDGE[h.kind] + 9.1))
  })
  return { ...pave(knots, hazards), envelopes: scatter(rng(seed ^ 0x3c1d77), hazards) }
}

/** Five in an arc over whatever can be hopped over, and a few in a row where the road is free. */
function scatter(r: () => number, hazards: readonly Hazard[]): Envelope[] {
  const out: Envelope[] = []
  const arc = (x: number, long: number, low: number, high: number, n = 5): void => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5
      out.push({ x: x + (t - 0.5) * long, up: low + (high - low) * 4 * t * (1 - t) })
    }
  }
  for (const h of hazards) if (h.safe && h.kind !== 'planks') arc(h.x, 4.4, 2.08, 2.42)
  for (let x = 32; x < LENGTH - 34; x += between(r, 17, 26)) {
    if (hazards.some((h) => Math.abs(h.x - x) < EDGE[h.kind] + (h.safe ? 6.5 : 9))) continue
    r() < 0.5 ? arc(x, 4.4, 2.08, 2.42) : arc(x, 3.4, 1.15, 1.15, 4)
  }
  return out.sort((a, b) => a.x - b.x)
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
  const tarmac: [number, number][] = []
  for (let i = 0; i <= count; i++) {
    const x = START + i * STEP
    let y = base(x)
    let lies = 0
    for (const h of hazards) h.kind === 'melons' ? (lies += shapeOf(h, x)) : (y += shapeOf(h, x))
    tarmac.push([x, y])
    points.push([x, y + lies])
  }
  const height = (line: typeof points) => (x: number): number => {
    const f = Math.min(count - 1e-6, Math.max(0, (x - START) / STEP))
    const i = Math.floor(f)
    const a = line[i]![1]
    return a + (line[i + 1]![1] - a) * (f - i)
  }
  const y = height(points)
  return { points, tarmac, hazards, envelopes: [], y, bed: height(tarmac), slope: (x) => Math.atan2(y(x + 0.6) - y(x - 0.6), 1.2) }
}
