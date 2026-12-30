import { describe, expect, it } from 'vitest'
import { play } from '../scripts/bots.ts'
import { MIDNIGHT } from '../src/sim/trip.ts'
import { SEEDS } from './trips.ts'

// In a file of its own, because files run side by side and these are the slow ones.
describe('coming home', () => {
  it.each(SEEDS)('gets somebody who hops home on trip %i before midnight, with most of what loads itself', (seed) => {
    const o = play(seed, 'sure', 'hopper', 5, 0)
    expect(o.stuck).toBe(false)
    expect(o.packed).toBe(5)
    expect(o.home).toBeGreaterThanOrEqual(3)
    expect(o.left).toBeGreaterThan(10)
    expect(o.clock).toBeLessThan(MIDNIGHT)
  })

  // Whoever brakes for everything saves the gifts and may miss midnight. But not by much.
  it.each(SEEDS)('gets a careful rider home on trip %i too, with some of a load of their own', (seed) => {
    const o = play(seed, 'careful', 'careful', 8, 0)
    expect(o.stuck).toBe(false)
    expect(o.packed).toBeGreaterThanOrEqual(4)
    expect(o.home).toBeGreaterThanOrEqual(2)
    expect(o.left).toBeGreaterThan(-40)
  })
})
