import { goodSpot } from '../scripts/bots.ts'
import { Trip } from '../src/sim/trip.ts'

/** Three ordinary trips, and the ones for two real days. */
export const SEEDS = [1, 7, 21, 20270102, 20270205]

/** A trip that has just left Saigon with so many gifts. */
export function loaded(seed: number, count: number): Trip {
  const trip = new Trip(seed)
  for (let i = 0; i < count && trip.next; i++) {
    const { x, turns } = goodSpot(trip)
    trip.drop(x, turns)
    for (let k = 0; k < 100; k++) trip.step()
  }
  trip.go()
  return trip
}
