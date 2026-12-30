import { goodSpot } from './sim/spot.ts'
import { DT, type Trip, type TripEvent } from './sim/trip.ts'

/** Development only: plays a trip quickly, so any part of it can be looked at. */
export function careful(trip: () => Trip, go: () => void, notice: (e: TripEvent) => void) {
  const run = (seconds: number): void => {
    for (let t = 0; t < seconds; t += DT) trip().step()
  }
  return {
    /** Where somebody careful would put the next gift. */
    spot: () => goodSpot(trip()),
    pack(count = 14): number {
      const t = trip()
      for (let n = 0; t.next && n < count; n++) {
        const { x, turns } = goodSpot(t)
        t.drop(x, turns, true)
        run(0.9)
        for (const e of t.drain()) notice(e)
      }
      return t.aboard.length
    },
    ride(to: number): string {
      const t = trip()
      if (t.phase === 'pack') go()
      for (let i = 0; i < 40_000 && t.phase === 'ride' && t.x < to; i++) {
        let allowed = 8.5
        for (const z of t.road.hazards) {
          const gap = z.x - t.x - 1.6
          if (gap < -4.4 || gap > 22) continue
          const c = t.crossings.find((k) => k.hazard === z)
          if (c && c.progress >= 1) continue
          if (c && c.progress > 0) t.beep()
          if (z.safe && z.kind !== 'planks') {
            if (z.x - t.x > 0 && z.x - t.x < t.speed * 0.33 + 0.12) t.hop()
            continue
          }
          allowed = Math.min(allowed, Math.sqrt(z.safe ** 2 + 4.8 * Math.max(0, gap - 0.4)))
        }
        for (const m of t.meetings) {
          if (m.state !== 'on') continue
          if (m.who === 'ninja' && (m.beat === 'signal' || m.beat === 'brake' || m.beat === 'turns')) allowed = Math.min(allowed, 2.5)
          if (m.who === 'police' && m.beat !== 'go' && m.beat !== 'gone') allowed = Math.min(allowed, Math.sqrt(4.8 * Math.max(0, m.x - t.x - 3)))
        }
        t.gas = t.speed < allowed
        t.step()
        for (const e of t.drain()) if (e.kind === 'home') notice(e)
      }
      t.gas = false
      return `${t.x.toFixed(0)} m, ${t.aboard.length} aboard, ${t.clock.toFixed(2)} h`
    },
  }
}
