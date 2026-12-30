import { GIFTS, type GiftId } from './gifts.ts'
import { BASKET, RACK, type Trip } from './trip.ts'

/** These stand on their feet, or not at all. */
const UPRIGHT: ReadonlySet<GiftId> = new Set(['kumquat', 'peach', 'fan', 'goat', 'teddy', 'hens', 'fish', 'washer', 'banhchung', 'cookies'])

/**
 * Where a careful person would put the next gift: low, level, with something under all of it, and close to what is there already, so that there
 * is room for the one after it. Small things go into the basket.
 */
export function goodSpot(trip: Trip): { x: number; turns: number } {
  const id = trip.next!
  const { w, h, mass } = GIFTS[id]
  if (w <= 0.42 && h <= 0.42 && trip.surface(BASKET.x, 0.2) < BASKET.y + 0.45) return { x: BASKET.x, turns: 0 }
  // How high it is on the way across, every four centimetres.
  const from = RACK.back - 0.16
  const line = Array.from({ length: 38 }, (_, i) => trip.surface(from + i * 0.04, 0.02))
  let best = { x: -0.72, turns: 0 }
  let low = Infinity
  for (const turns of UPRIGHT.has(id) || h < w * 0.9 ? [0] : h > w * 1.3 ? [1] : [0, 1]) {
    const [across, up] = turns ? [h, w] : [w, h]
    for (let x = RACK.back - 0.08 + across / 2; x <= RACK.front + 0.03 - across / 2 + (across > 1.2 ? 0.2 : 0); x += 0.04) {
      const under = line.filter((_, i) => Math.abs(from + i * 0.04 - x) <= across / 2 - 0.02)
      const top = Math.max(...under)
      const held = under.map((y) => top - y < 0.04)
      const [left, right] = [held.slice(0, held.length / 2).filter(Boolean).length, held.slice(held.length / 2).filter(Boolean).length]
      const share = (left + right) / held.length
      // Resting on one end only, it would tip over.
      const tips = !left || !right ? 0.8 : 0
      const edge = Math.min(x - across / 2 - (RACK.back - 0.08), RACK.front + 0.03 - (x + across / 2))
      const score = top + up * 0.35 + (1 - share) * 0.75 + tips + Math.min(0.3, edge) * 0.35 + mass * top * 0.004
      if (score < low) [low, best] = [score, { x, turns }]
    }
  }
  return best
}
