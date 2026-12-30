import { describe, expect, it } from 'vitest'
import { DT, type Gift } from '../src/sim/trip.ts'
import { loaded } from './trips.ts'

const isCarried = ({ body }: Gift): boolean => {
  for (let e = body.getContactList(); e; e = e.next ?? null) if (e.contact.isTouching()) return true
  return false
}

describe('whoever rides', () => {
  it.each([5, 12, 40])('never see a gift hang in the air on trip %i', (seed) => {
    const trip = loaded(seed, 10)
    const air = new Map<Gift, number>()
    let longest = 0
    for (let t = 0; trip.phase === 'ride' && t < 300; t += DT) {
      trip.gas = trip.speed < 5.5
      trip.step()
      trip.drain()
      for (const g of trip.aboard) {
        air.set(g, isCarried(g) ? 0 : (air.get(g) ?? 0) + DT)
        longest = Math.max(longest, air.get(g)!)
      }
    }
    expect(trip.phase).toBe('home')
    expect(longest).toBeLessThan(1.5)
  })

  it.each([1, 2, 3, 4])('never run over a duck, a sheep, a buffalo or a policeman on trip %i, even if they never let go', (seed) => {
    const trip = loaded(seed, 14)
    trip.gas = true
    const officer = trip.meetings.find((m) => m.who === 'police')!
    for (let t = 0; trip.phase === 'ride' && t < 400; t += DT) {
      trip.step()
      trip.drain()
      for (const c of trip.crossings) if (c.progress > 0 && c.progress < 1) expect(c.hazard.x - trip.x, c.hazard.kind).toBeGreaterThan(1)
      if (officer.state === 'on' && officer.beat !== 'go' && officer.beat !== 'gone') expect(officer.x - trip.x, 'police').toBeGreaterThan(1)
    }
    expect(trip.phase).toBe('home')
  })
})
