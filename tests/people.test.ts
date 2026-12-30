import { describe, expect, it } from 'vitest'
import { LENGTH } from '../src/sim/road.ts'
import { DT, MIDNIGHT, Trip } from '../src/sim/trip.ts'
import { loaded } from './trips.ts'

/** Steps until `done`, and says how many seconds that took. */
function until(trip: Trip, done: () => boolean, limit: number): number {
  let t = 0
  for (; t < limit && !done(); t += DT) trip.step()
  trip.drain()
  return t
}

/** Somebody has the road, or a talk to finish. */
const held = (trip: Trip): boolean => trip.blocked || trip.meetings.some((m) => m.state === 'on' && (m.who === 'police' || m.who === 'dad'))

/** Nobody plays the way the bots do. They tap, let go halfway up the pass and stop between two planks. */
describe('people', () => {
  // On trip 991 the wheel once fell between two planks, and stayed there.
  it.each([[991, 14], [7, 6], [20270205, 10]])('can stop anywhere on trip %i, and go on again', (seed, gifts) => {
    const trip = loaded(seed, gifts)
    let next = 2
    while (next < LENGTH - 30) {
      trip.gas = true
      until(trip, () => trip.x >= next, 90)
      trip.gas = false
      until(trip, () => Math.abs(trip.speed) < 0.03, 6)
      const stop = trip.x
      until(trip, () => false, 0.6)
      expect(stop - trip.x, `rolls back at ${stop.toFixed(1)} m`).toBeLessThan(0.3)
      // They may also begin to talk just as you want to go.
      let waits = false
      trip.gas = true
      const took = until(trip, () => (waits ||= held(trip), trip.x >= stop + 1), 40)
      if (!waits) expect(took, `pulls away at ${stop.toFixed(1)} m`).toBeLessThan(trip.crossings.some((c) => Math.abs(c.hazard.x - stop) < 12) ? 8 : 3)
      expect(took).toBeLessThan(39)
      next = trip.x + (trip.road.hazards.some((h) => Math.abs(h.x - trip.x) < 4) ? 0.15 : 9)
    }
  })

  it.each([[1, 0.15, 0.45], [7, 0.08, 0.3], [21, 0.3, 0.9], [5, 0.1, 0.6]])('get home on trip %i by tapping, without ever holding', (seed, on, off) => {
    const trip = loaded(seed, 7)
    let t = 0
    for (; trip.phase === 'ride' && t < 300; t += DT) {
      trip.gas = t % (on + off) < on
      trip.step()
    }
    trip.drain()
    expect(trip.phase).toBe('home')
  })

  it('come home sooner if they hurry, and always before midnight the first time, however long they dawdle', () => {
    const arrival = (speed: number, maiden = false): number => {
      const trip = new Trip(7, { maiden })
      trip.go()
      for (let t = 0; trip.phase === 'ride' && t < 700; t += DT) {
        trip.gas = trip.speed < speed
        trip.step()
        trip.drain()
      }
      expect(trip.phase).toBe('home')
      return trip.clock
    }
    const [quick, easy, slow] = [arrival(9), arrival(6), arrival(2.4)]
    expect(quick).toBeLessThan(easy)
    expect(easy).toBeLessThan(MIDNIGHT)
    expect(slow).toBeGreaterThan(MIDNIGHT)
    expect(arrival(2.4, true)).toBeLessThan(MIDNIGHT)
  })
})
