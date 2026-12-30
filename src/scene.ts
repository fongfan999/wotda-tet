import type { SignId } from './art/signs.ts'
import type { GiftId } from './sim/gifts.ts'
import { BEARS, FRIENDS, doorOf } from './sim/meetings.ts'
import { EDGE, LENGTH, PLACES, fromOf, kmLeft, placeAt, type PlaceId, type Road } from './sim/road.ts'

/** Where Mum waits in the yard. */
export const MUM_X = LENGTH + 5
/** Signs stand this far before the near edge of what they warn of, or a little further: at full speed that leaves time to read one, and to let go. */
const [LEAST, MOST] = [8.5, 14.5]
/** Where nothing else is free they stand nearer, but never as near as this. And never less than so far behind the last obstacle: one thing at a time. */
const NEAREST = 5.5
const AFTER = 1.5
/** Room a sign needs to either side of its post. */
const SIDE = 0.5

/** Where somebody stands at the roadside, or something is written there, that no sign may hide: metres into each place, from and to. */
const STAGED: Partial<Record<PlaceId, readonly (readonly [number, number])[]>> = {
  city: [[48, 51.1], [54.9, 57.5]],
  rubber: [[29, 34.4]],
  cham: [[0.7, 2.3], [6.8, 10.9], [29.6, 30.4], [31.9, 37.8]],
  cape: [[26.6, 34.1]],
  mai: [[23.4, 30.1], [31, 37.4]],
  vungtau: [[13, 17], [32.2, 36.6], [42.8, 45.7]],
  vinhhy: [[13.8, 15], [18.3, 20.7], [25, 28.4], [37.5, 40.5], [44.3, 47.7], [52.2, 53.6]],
  mekong: [[15.5, 26], [36.2, 39.5], [43.1, 50.8]],
  market: [[4.4, 7.7], [16.7, 23.5], [36.4, 40.3], [44.9, 54.9]],
  eogio: [[5.8, 7.4], [9.1, 10.3], [16.7, 23.3], [28.4, 32.9], [33.9, 36], [40.3, 44.8]],
  lyson: [[2, 11.7], [16.6, 19.9], [28.1, 36.1], [39, 42.2]],
  lam: [[7, 10.4], [19.7, 23.6], [29.4, 34], [35.4, 39.6]],
  halong: [[4.9, 8.4], [16.5, 20.3], [28.2, 33], [34.4, 36.5], [42, 44.9]],
  terraces: [[6.3, 8.9], [14.9, 20.3], [27.1, 31.3], [32.6, 35], [39, 45]],
  highland: [[5.4, 9.2], [15.7, 19.4], [20.5, 23], [26.6, 31.3], [33.1, 35.3], [42.5, 45.6]],
  lantern: [[26.9, 29.3], [31.9, 35.3], [37.8, 41]],
  dragon: [[6.5, 8.4]],
  pass: [[10.8, 16.3], [41.6, 44.9], [47.8, 51.6], [54.8, 59.8]],
  river: [[6.5, 14.1], [31.2, 36.4], [39.7, 41.9]],
  caves: [[7, 10.2]],
  karst: [[7.9, 10.9], [21.4, 33.2], [34.3, 42], [43, 48.2]],
  village: [[37.9, 40.9]],
}

/** Something small at the roadside: a warning, or a kilometre stone. */
export interface Post {
  x: number
  sign?: SignId
  km?: string
  /** The number of the road, on a kilometre stone. */
  road?: string
}

/** Everywhere else it is Highway 1. */
const ROADS: Partial<Record<PlaceId, string>> = { vungtau: 'QL51', dunes: 'ĐT716', vinhhy: 'ĐT702', halong: 'QL18', terraces: 'QL32', highland: 'QL14', mekong: 'QL80' }

/** The last sign on Hải Vân. A goat with a helmet on takes it along, once everybody has read it. */
export const tasty = (posts: readonly Post[]): Post | undefined => posts.find((p) => p.sign && p.x > fromOf('pass') + 40)

/** At their gates stand people who have waited all year to be seen. */
const GATES = [...FRIENDS.map(doorOf), ...BEARS.flatMap(({ door }) => door ?? [])].filter((x) => x < Infinity)

/** The nearest free spot from which there is still time. `last` is where the obstacle before this one ends. */
function spot(edge: number, last: number): number {
  const free = (x: number, gates: boolean): boolean => {
    if (x < last + AFTER || (gates && GATES.some((door) => x > door - 1.4 && x < door + 3.6))) return false
    const { id, from } = placeAt(x)
    const at = x - Math.max(0, from)
    return !(STAGED[id] ?? []).some(([a, b]) => at > a - SIDE && at < b + SIDE)
  }
  // Better in front of a gate than too late.
  for (const gates of [true, false]) {
    for (let off = LEAST; off <= MOST; off += 0.05) if (free(edge - off, gates)) return edge - off
    for (let off = LEAST; off > NEAREST; off -= 0.05) if (free(edge - off, gates)) return edge - off
  }
  return edge - LEAST
}

export function postsOf(road: Road): readonly Post[] {
  const posts: Post[] = road.hazards.map((h, i, all) => ({ x: spot(h.x - EDGE[h.kind], i ? all[i - 1]!.x + EDGE[all[i - 1]!.kind] : 0), sign: h.kind }))
  for (const p of PLACES) {
    // Nobody has measured the inside of the mountain.
    if (p.id === 'doong') continue
    // The first one stands behind the barber and his guests.
    const middle = Math.max(16, p.from + (Math.min(p.to, LENGTH) - p.from) * 0.42)
    const x = [0, 1.9, -1.9, 3.2, -3.2].map((off) => middle + off).find((at) => posts.every((q) => Math.abs(q.x - at) > 1.6)) ?? middle
    posts.push({ x, km: String(kmLeft(x)), road: ROADS[p.id] ?? 'QL1' })
  }
  return posts
}

/**
 * What has got home is taken off the bike, and everything has its own place: metres behind the gate, and how far up. What is big goes up on
 * the floor of the house, behind the family. What is small stands in front of their feet, as on every photograph with presents on it. At
 * dinner whatever stands in front of the bowls is moved aside: the third number.
 */
export const PUT_DOWN: Readonly<Record<Exclude<GiftId, 'goat'>, readonly [x: number, up: number, aside?: number]>> = {
  peach: [3.95, 0.5], tv: [5.2, 0.5], fridge: [6, 0.5], speaker: [7, 0.5], fan: [7.5, 0.5], teddy: [8.2, 0.5], stools: [8.95, 0.5], washer: [9.35, 0.5],
  kumquat: [4.35, 0.22], suitcase: [3.86, -0.03, 3.5], hens: [4.55, -0.08, 4], jug: [4.96, -0.04, 4.42], rice: [5.45, -0.05, 4.9],
  cookies: [5.74, -0.1, 8.55], fish: [6.1, -0.08, 8.85], banhchung: [6.55, -0.08, 8.05], soda: [7.1, -0.08, 9.3], melon: [7.56, -0.08, 9.72],
  blanket: [8.22, -0.05, 8.75],
}
