import { COMPANIES } from '../cast/index.ts'
import type { Trip } from '../sim/trip.ts'
import type { CompanyPainter } from './company.ts'
import { FAR_EDGE } from './road.ts'
import { clamp } from './stage.ts'

/** Where the barber works, in metres. Half the neighbourhood has come to sit there. */
const BARBER = 13.3
/** She stays this far ahead of you while she shouts, in metres, and then goes on with her day, in seconds. */
const [AHEAD, STAYS] = [2.05, 2.3]

/** The first joke of the road: your kickstand is down, and a complete street is there to tell you. */
export class StreetPainter {
  /** Over the head of the woman who overtakes you, for what she has to say. It moves with her. */
  readonly aunt = { x: 2.15, y: 1.35 }
  private readonly people: CompanyPainter
  /** Where she is, and since when. */
  private at: number | undefined
  private since = 0
  /** They go on pointing for so many seconds. */
  private points = 0
  private last = 0

  constructor(people: CompanyPainter) {
    this.people = people
  }

  begin(): void {
    this.at = undefined
    this.since = this.points = 0
    Object.assign(this.aunt, { x: 2.15, y: 1.35 })
  }

  /** Where everybody shouts at once: over the barber's corner, as long as it is in the picture. */
  crowd({ x }: Trip): { x: number; y: number } {
    return COMPANIES.street && x > BARBER - 6.4 && x < BARBER + 1.5 ? { x: BARBER, y: 2.1 } : { x: x + 2.6, y: 1.9 }
  }

  /** All of it beyond the bike. */
  draw(trip: Trip): void {
    const { time } = this.people.stage
    const dt = clamp(time - this.last, 0, 0.1)
    this.last = time
    if (trip.x > BARBER + 14) return
    const down = trip.phase === 'ride' && trip.stand !== undefined
    const far = BARBER - trip.x
    // Everybody minds their own business, until there is yours to be minded. Then the stand goes up, and it has never happened.
    this.points = down && trip.stand! > 0.9 && far < 5 && far > -3 ? 0.6 : Math.max(0, this.points - dt)
    this.people.figure('street', this.points ? 'crowd1' : 'crowd0', { x: BARBER, y: trip.road.y(BARBER) + FAR_EDGE * 1.05, size: 0.95 })
    if (COMPANIES.street) this.overtake(trip, down, dt)
  }

  /** She has a helmet with flowers, a bag full of vegetables, and time for you. */
  private overtake(trip: Trip, down: boolean, dt: number): void {
    if (this.at === undefined) {
      if (!down || trip.x > 3 || trip.speed < 0.08) return
      this.at = trip.x - 5.6
      this.since = 0
    }
    this.since += dt
    const leaves = !down || this.since > STAYS
    const pace = leaves ? Math.max(9, trip.speed + 3.6) : clamp(trip.speed + (AHEAD - this.at + trip.x) * 2.8, 0, 9.5)
    this.at += pace * dt
    if (this.at > trip.x + 14) return
    Object.assign(this.aunt, { x: this.at, y: 1.76 })
    this.people.figure('street', leaves ? 'point1' : 'point0', { x: this.at, y: trip.road.y(this.at) + FAR_EDGE * 0.55, size: 0.97, rolled: this.at })
  }
}
