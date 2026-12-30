import type { SignId } from './art/signs.ts'
import type { GiftId } from './sim/gifts.ts'
import { EDGE, LENGTH, PLACES, kmStone, placeAt, type PlaceId, type Road } from './sim/road.ts'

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
}

/** The last sign on Hải Vân. A goat with a helmet on takes it along, once everybody has read it. */
export const tasty = (posts: readonly Post[]): Post | undefined => posts.find((p) => p.sign && p.x > PLACES.find((q) => q.id === 'pass')!.from + 40)

/** The nearest free spot from which there is still time. `last` is where the obstacle before this one ends. */
function spot(edge: number, last: number): number {
  const free = (x: number): boolean => {
    if (x < last + AFTER) return false
    const { id, from } = placeAt(x)
    const at = x - Math.max(0, from)
    return !(STAGED[id] ?? []).some(([a, b]) => at > a - SIDE && at < b + SIDE)
  }
  for (let off = LEAST; off <= MOST; off += 0.05) if (free(edge - off)) return edge - off
  for (let off = LEAST; off > NEAREST; off -= 0.05) if (free(edge - off)) return edge - off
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
    posts.push({ x, km: String(kmStone(x)) })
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
