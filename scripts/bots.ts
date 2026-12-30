import { between, rng } from '../src/sim/rng.ts'
import { goodSpot } from '../src/sim/spot.ts'
import { BASKET, DT, MAX_SPEED, Trip } from '../src/sim/trip.ts'

/** `sure`: every gift goes where the game would put it, with a tap. */
export type Packer = 'careless' | 'careful' | 'sure'
/** A `hopper` hops over what is in the way, not always at the right moment. An `ace` always does, and tells the ducks to hurry. `patient` is a person who has found out that somebody brings back what they have lost if they stop. */
export type Rider = 'flat out' | 'person' | 'patient' | 'careful' | 'hopper' | 'ace'

export interface Outcome {
  packed: number
  home: number
  seconds: number
  clock: number
  stuck: boolean
  lostBy: Record<string, number>
  tilt: number
  losses: string[]
  /** How often somebody has brought something back. */
  returned: number
  /** Seconds left of the year at the gate, envelopes caught out of all of them, and the longest row without a mistake. */
  left: number
  envelopes: number
  row: number
}

/** Plays one whole trip without a screen. `limit` stops packing after that many gifts. */
export function play(seed: number, packer: Packer, rider: Rider, limit = 99, years = 1): Outcome {
  const r = rng(seed * 7919 + packer.length * 31 + rider.length)
  const trip = new Trip(seed, { years })
  const run = (seconds: number): void => {
    for (let t = 0; t < seconds; t += DT) trip.step()
  }
  run(0.5)
  for (let n = 0; trip.next && n < limit; n++) {
    if (packer === 'careless') trip.drop(between(r, -1, -0.2), 0)
    else if (packer === 'sure') {
      const { x, turns } = goodSpot(trip)
      trip.drop(x, turns, true)
    }
    else {
      const { x, turns } = goodSpot(trip)
      trip.drop(x === BASKET.x ? x : x + between(r, -0.03, 0.03), turns)
    }
    run(0.9)
  }
  run(0.6)
  trip.go()
  const packed = trip.aboard.length
  const noticed = new Map(trip.road.hazards.map((z) => [z, rider === 'careful' || r() < 0.72]))
  const lostBy: Record<string, number> = {}
  let seconds = 0
  let tilt = 0
  const losses: string[] = []
  let returned = 0
  let waits = false
  let row = 0
  const hops = rider === 'hopper' || rider === 'ace'
  /** Where this rider leaves the road before each obstacle: too soon or too late now and then. */
  const nerves = new Map(trip.road.hazards.map((z) => [z, rider === 'ace' ? 0 : between(r, -0.13, 0.13)]))
  while (trip.phase === 'ride' && seconds < 900) {
    let allowed = MAX_SPEED
    if (rider !== 'flat out')
      for (const z of trip.road.hazards) {
        const gap = z.x - trip.x - 1.6
        if (gap < (rider === 'careful' ? -4.4 : -3) || gap > 22) continue
        if (!noticed.get(z) && gap > 4.5) continue
        const crossing = trip.crossings.find((c) => c.hazard === z)
        if (crossing && crossing.progress >= 1) continue
        if (hops && z.safe && z.kind !== 'planks') {
          const jump = trip.speed * (0.33 + nerves.get(z)!)
          if (z.x - trip.x < jump + 0.12 && z.x - trip.x > 0) trip.hop()
          // Whoever has come down too soon has nothing left but the brakes.
          if (trip.speed > 5 || trip.air) continue
        }
        if (rider === 'ace' && crossing && crossing.progress > 0) trip.beep()
        allowed = Math.min(allowed, Math.sqrt(z.safe ** 2 + 2 * 2.4 * Math.max(0, gap - 0.4)))
      }
    if (rider !== 'flat out')
      for (const m of trip.meetings) {
        if (m.state !== 'on') continue
        // Whoever has met one ninja lets go at the signal.
        if (m.who === 'ninja' && (m.beat === 'brake' || m.beat === 'turns' || (m.beat === 'signal' && (rider === 'careful' || hops || m.look > 0)))) allowed = Math.min(allowed, 2.5)
        if (m.who === 'police' && m.beat !== 'go' && m.beat !== 'gone') allowed = Math.min(allowed, Math.sqrt(2 * 2.4 * Math.max(0, m.x - trip.x - 3)))
        if (m.who === 'coach' && m.beat !== 'away' && rider === 'careful') allowed = Math.min(allowed, 4.5)
      }
    if (rider === 'patient') {
      // Not in front of something they can see coming. But once they have stopped they wait for the last one.
      const free = !trip.road.hazards.some((z) => z.x > trip.x - 4 && z.x < trip.x + 15)
      waits = (trip.owed && (waits || (free && trip.calm > 0.7))) || (waits && !!trip.helper && !trip.helper.tossed)
      if (waits) allowed = 0
    }
    trip.gas = allowed > 0 && trip.speed < allowed
    trip.step()
    seconds += DT
    row = Math.max(row, trip.row)
    tilt = Math.max(tilt, Math.abs(trip.chassis.getAngle() - trip.road.slope(trip.x)))
    for (const e of trip.drain()) {
      if (e.kind === 'returned') returned++
      if (e.kind === 'lost') {
        const near = trip.meetings.find((m) => m.state === 'on' && m.who !== 'friend' && m.beat !== 'gone' && m.beat !== 'away')?.who ?? trip.road.hazards.find((z) => Math.abs(z.x - trip.x) < 7)?.kind ?? 'road'
        lostBy[near] = (lostBy[near] ?? 0) + 1
        const g = trip.gifts.findLast((k) => k.id === e.id)!
        const p = trip.chassis.getLocalPoint(g.body.getPosition())
        const z = trip.road.hazards.reduce((a, b) => (Math.abs(b.x - trip.x) < Math.abs(a.x - trip.x) ? b : a))
        losses.push(`${e.id.padEnd(10)} ${(trip.x - z.x).toFixed(1).padStart(5)} m past ${z.kind.padEnd(7)} at ${trip.speed.toFixed(1)} m/s, tied ${g.tied!.x.toFixed(2)},${g.tied!.y.toFixed(2)} now ${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      }
    }
  }
  return { packed, home: trip.aboard.length, seconds, clock: trip.clock, stuck: trip.phase !== 'home', lostBy, tilt, losses, returned, left: trip.left, envelopes: trip.caught.size / Math.max(1, trip.road.envelopes.length), row }
}
