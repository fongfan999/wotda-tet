import { describe, expect, it } from 'vitest'
import { goodSpot } from '../scripts/bots.ts'
import type { GiftId } from '../src/sim/gifts.ts'
import { DT, Trip } from '../src/sim/trip.ts'
import { SEEDS } from './trips.ts'

// In a file of its own, because files run side by side and these are the slow ones.
describe('a trip that is put down and taken up again', () => {
  const run = (trip: Trip, seconds: number): void => {
    for (let t = 0; t < seconds; t += DT) trip.step()
  }

  it('goes on where it was put down, with everything tied on as it was', () => {
    const ids = (trip: Trip): GiftId[] => trip.aboard.map((g) => g.id).sort()
    let puts = 0
    for (const seed of SEEDS.slice(0, 5)) {
      const trip = new Trip(seed)
      run(trip, 0.5)
      while (trip.next) {
        const { x, turns } = goodSpot(trip)
        trip.drop(x, turns)
        run(trip, 0.9)
      }
      trip.go()
      let next = 40
      while (trip.phase === 'ride') {
        trip.gas = trip.speed < 6
        trip.step()
        const halt = trip.x > next && trip.halt()
        if (!halt) continue
        puts++
        next = trip.x + 90
        // Through the pocket of a phone and back.
        const again = new Trip(seed, { halt: JSON.parse(JSON.stringify(halt)) as typeof halt })
        run(again, 2)
        const at = `trip ${seed} at ${trip.x.toFixed(0)} m`
        expect(ids(again), at).toEqual(ids(trip))
        expect(Math.abs(again.x - trip.x), at).toBeLessThan(0.4)
        expect(Math.abs(again.clock - trip.clock), at).toBeLessThan(0.2)
        expect(again.packed!.gifts.length, at).toBe(trip.packed!.gifts.length)
        // What has been handed back is not lost, and nobody hands it back a second time.
        const missing = (t: Trip): GiftId[] => [...new Set(t.gifts.map((g) => g.id))].filter((id) => t.lostIn.has(id) && !ids(t).includes(id)).sort()
        expect(missing(again), at).toEqual(missing(trip))
        expect(again.owed, at).toBe(trip.owed)
        again.gas = true
        run(again, 3)
        expect(again.x - trip.x, at).toBeGreaterThan(3)
      }
    }
    expect(puts).toBeGreaterThan(20)
  })

  it('holds every gift after a pause just as it did before, also one that has rolled right round', () => {
    const grip = (t: Trip): number[] => t.aboard.flatMap((g) => [g.tied!.angle - (g.body.getAngle() - t.chassis.getAngle()), ...Object.values(t.chassis.getLocalPoint(g.body.getPosition()))])
    let round = 0
    for (const seed of [1, 4, 20]) {
      const trip = new Trip(seed)
      for (let n = 0; trip.next && n < 10; n++) {
        const { x, turns } = goodSpot(trip)
        trip.drop(x, n % 3 === 2 ? 2 : turns)
        run(trip, 0.9)
      }
      trip.go()
      for (let next = 40; trip.phase === 'ride' && trip.x < 420; ) {
        trip.gas = trip.speed < 7
        trip.step()
        const halt = trip.x > next && trip.halt()
        if (!halt) continue
        next = trip.x + 40
        if (trip.aboard.some((g) => Math.abs(g.tied!.angle) > Math.PI)) round++
        const again = new Trip(seed, { halt: JSON.parse(JSON.stringify(halt)) as typeof halt })
        const before = grip(trip)
        // Nothing moves until somebody touches it.
        run(again, 5)
        grip(again).forEach((v, i) => expect(v, `trip ${seed} at ${trip.x.toFixed(0)} m`).toBeCloseTo(before[i]!, 4))
        expect(again.aboard.length).toBe(trip.aboard.length)
      }
    }
    expect(round).toBeGreaterThan(3)
  })
})
