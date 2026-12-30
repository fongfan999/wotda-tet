import { describe, expect, it } from 'vitest'
import { play } from '../scripts/bots.ts'
import { MIDNIGHT } from '../src/sim/trip.ts'
import { SEEDS } from './trips.ts'

// In a file of its own, because files run side by side and these are the slow ones.
describe('coming home', () => {
  it.each(SEEDS)('gets a careful rider home on trip %i, before midnight, with some of the load', (seed) => {
    const o = play(seed, 'careful', 'careful')
    expect(o.stuck).toBe(false)
    expect(o.packed).toBeGreaterThanOrEqual(4)
    expect(o.home).toBeGreaterThanOrEqual(2)
    expect(o.clock).toBeLessThan(MIDNIGHT)
  })
})
