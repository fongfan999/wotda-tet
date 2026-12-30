import { COMPANIES } from '../cast/index.ts'
import { BEARS, POLICE_X } from '../sim/meetings.ts'
import { between, rng, shuffle, type Rng } from '../sim/rng.ts'
import { LENGTH, placeAt, type PlaceId } from '../sim/road.ts'
import type { Trip } from '../sim/trip.ts'
import type { CompanyPainter } from './company.ts'
import { FAR_EDGE } from './road.ts'
import { clamp } from './stage.ts'

/** How many others are about at once. Where nothing is said, you have the road to yourself. */
const BUSY: Partial<Record<PlaceId, number>> = { city: 4, rubber: 1, dunes: 1, cham: 1, bay: 2, cape: 1, mai: 2, lantern: 1, dragon: 2, river: 1, karst: 1, vungtau: 2, vinhhy: 1, eogio: 1, lyson: 1, lam: 1, halong: 1, terraces: 1, highland: 1, mekong: 2, market: 1 }
/** Those who belong to the big city, and set off with you. */
const TOWN = ['t7', 't3', 't5', 't11', 't2', 't0', 't6']

/** Seconds the family rides beside you. */
const BESIDE = 8.5

interface Passer { cut: string; x: number; v: number; lane: number; bears?: number; asks?: boolean; t: number; home?: number }

/** Everybody else who is going home. They have nothing to do with you: they pass, or you pass them. */
export class PassersPainter {
  private readonly people: CompanyPainter
  private r: Rng = rng(1)
  private queue: string[] = []
  private road: Passer[] = []
  private wait = 0
  private last = 0
  private met = 0

  constructor(people: CompanyPainter) {
    this.people = people
  }

  begin(seed: number): void {
    this.r = rng(seed ^ 0x51f15e)
    const all = Array.from({ length: 12 }, (_, i) => `t${i}`)
    this.queue = [...shuffle(this.r, TOWN), ...shuffle(this.r, all.filter((k) => !TOWN.includes(k)))]
    this.road = []
    this.wait = 0
    this.met = 0
  }

  /** The family with the bear is riding a little ahead of you, where one can hear them: which time it is. */
  get bears(): number | undefined {
    return this.road.find((p) => p.asks)?.bears
  }

  private step(trip: Trip, dt: number): void {
    const [left, right] = this.people.stage.span()
    const { x, speed } = trip
    const officers = trip.meetings.find((m) => m.who === 'police')!
    for (const p of this.road) {
      p.t += dt
      if (p.bears !== undefined) {
        // They ride beside you for a while, then they are off again. The last time they are home.
        const { door } = BEARS[p.bears]!
        if (p.t > 1.6 && p.x > x + 2) p.asks = true
        if (door !== undefined && p.x > door - 3) {
          p.home = (p.home ?? 0) + dt
          p.v = Math.max(0, p.v - 6 * dt)
          p.x += (door - 2.4 - p.x) * Math.min(1, dt * 3)
          p.lane = Math.min(2, p.lane + dt * 1.4)
          continue
        }
        const want = p.t < BESIDE || door !== undefined ? speed + clamp((x + (door === undefined ? 3.4 : 4.2) - p.x) * 1.4, -2, 3.4) : speed + 3
        p.v += (Math.max(0, want) - p.v) * Math.min(1, dt * 2.5)
      }
      p.x += p.v * dt
    }
    this.road = this.road.filter((p) => p.x > left - 7 && p.x < right + 7)
    const next = BEARS[this.met]
    // Not across the buffaloes.
    if (next && x > next.x && !trip.crossings.some((c) => c.progress > 0 && c.progress < 1)) {
      const bears = this.met++
      if (x < next.x + 14) this.road.push({ cut: 'bearFamily', x: left - 1.5, v: speed + 2.5, lane: 1.2, bears, t: 0 })
    }
    this.wait -= dt
    const place = placeAt(x).id
    // With friends beside you there are enough of you.
    const friends = trip.meetings.filter((m) => m.who === 'friend' && m.state === 'on' && m.beat !== 'home').length
    const crowd = (BUSY[place] ?? 0) - (friends > 1 ? 1 : 0)
    // Nor does anybody get in front of a woman who is about to turn off.
    const sister = trip.meetings.some((m) => m.who === 'ninja' && m.look === 1 && m.state === 'on')
    // And nobody at all while a complete street has something to tell you.
    const quiet = trip.phase !== 'ride' || (trip.stand !== undefined && x < 20) || (x > POLICE_X - 22 && officers.state !== 'over' && officers.beat !== 'gone') || x > LENGTH - 90 || sister
    if (quiet || this.wait > 0 || this.road.length >= crowd || !this.queue.length) return
    const { r } = this
    this.wait = place === 'city' ? between(r, 0.5, 1.2) : between(r, 1.5, 4)
    const cut = this.queue.shift()!
    // The family with the bear sets off with you. From the police on they have scenes of their own.
    if (cut === 't0' && x > POLICE_X - 45) return
    // Some are faster than you, and some have a grandmother on the back.
    const faster = speed < 2.4 || (r() < 0.45 && speed < 6.8)
    this.road.push({ cut, x: faster ? left - 1.4 : right + 1.4, v: faster ? Math.max(2.6, speed + between(r, 1.1, 2)) : Math.max(1.2, speed - between(r, 1.8, 3)), lane: between(r, 1.5, 1.9), t: 0 })
  }

  draw(trip: Trip): void {
    const { people } = this
    const { stage } = people
    const dt = clamp(stage.time - this.last, 0, 0.1)
    this.last = stage.time
    this.step(trip, dt)
    const goat = trip.aboard.find((g) => g.id === 'goat')?.body.getPosition().x
    this.door(trip)
    for (const p of [...this.road].sort((a, b) => b.lane - a.lane)) {
      const y = trip.road.y(p.x) + FAR_EDGE * 0.62 + (p.lane - 1) * 0.12
      const angle = -Math.atan2(trip.road.y(p.x + 0.62) - trip.road.y(p.x - 0.62), 1.24)
      const at = { x: p.x, y, size: 1 - 0.05 * p.lane, rolled: p.x, angle }
      if (p.bears !== undefined) {
        // Home. The motorbike stands outside, and the bear is stuck in the door.
        if ((p.home ?? 0) > 0.7 && !!COMPANIES.friends?.cuts['door3b']) {
          people.figure('gear', 'bearHome', at)
          continue
        }
        people.figure('gear', 'bearFamily', at)
        people.heads.set('bear', { x: p.x + 0.25, y: y + 1.95 })
        continue
      }
      // A goat on a motorbike is worth turning round for.
      const looks = goat !== undefined && Math.abs(goat - p.x) < 2.6 && !!COMPANIES.travellers?.cuts[`${p.cut}b`]
      people.figure('travellers', looks ? `${p.cut}b` : p.cut, at)
    }
  }

  /** Grandmother's door. It has been wide enough for everybody so far. */
  private door(trip: Trip): void {
    const x = BEARS.at(-1)?.door
    if (x === undefined) return
    const [left, right] = this.people.stage.span(2)
    if (x < left || x > right || !COMPANIES.friends?.cuts['door3']) return
    const home = this.road.some((p) => (p.home ?? 0) > 0.7) || (this.met === BEARS.length && !this.road.some((p) => p.bears !== undefined))
    this.people.figure('friends', home ? 'door3b' : 'door3', { x, y: trip.road.y(x) + FAR_EDGE, size: 0.95 })
  }
}
