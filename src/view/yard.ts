import { COMPANIES, type CompanyId } from '../cast/index.ts'
import type { Trip } from '../sim/trip.ts'
import type { CompanyPainter } from './company.ts'
import { FAR_EDGE } from './road.ts'
import { clamp } from './stage.ts'

export type ActorId = 'you' | 'dad' | 'mum' | 'gran' | 'ti' | 'sister' | 'scooter' | 'goat' | 'dog' | 'puppy' | 'bucket' | 'table'

export interface Part {
  company: CompanyId
  pose: string
  x: number
  /** Where they are going, and how fast, in metres a second. */
  to: number
  pace: number
  /** They look to the left, at whoever comes in at the gate. */
  flip: boolean
  /** Metres beyond the edge of the road. Below nothing they stand on your side of it. */
  up: number
  /** In front of the bike all the same. */
  front?: boolean
  /** Two drawings that take turns while they are on their way. */
  stride?: readonly [string, string]
  /** And two for somebody who cannot keep still, with the seconds each of them stays. */
  idle?: readonly [string, string, number]
  /** Where they are between the last `up` and this one. */
  level: number
}

/** Everybody who is waiting, and where each of them stands. home.ts tells them what to do. */
export class YardPainter {
  private readonly people: CompanyPainter
  private readonly cast = new Map<ActorId, Part>()
  private last = 0
  /** For whoever does not like things that fidget. */
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(people: CompanyPainter) {
    this.people = people
  }

  begin(): void {
    this.cast.clear()
  }

  has(id: ActorId): boolean {
    return this.cast.has(id)
  }

  /** Puts somebody on the stage, or tells whoever is there already to do something else. */
  put(id: ActorId, part: Partial<Part> & { at?: number }): void {
    const { at, ...rest } = part
    const now = this.cast.get(id)
    const x = at ?? now?.x ?? 0
    // Whoever does something else has stopped fidgeting.
    const calm = rest.pose && rest.pose !== now?.pose ? { idle: undefined, ...(rest.company && rest.company !== now?.company ? { stride: undefined } : {}) } : {}
    const next = { company: 'family', pose: '', pace: 1.6, flip: false, up: FAR_EDGE * 0.8, to: x, ...now, ...calm, ...(at === undefined ? {} : { x, to: x }), ...rest } as Part
    if (!now) next.x = x
    if (!now || at !== undefined) next.level = next.up
    this.cast.set(id, next)
  }

  remove(id: ActorId): void {
    this.cast.delete(id)
  }

  /** On their way still. */
  going(id: ActorId): boolean {
    const a = this.cast.get(id)
    return !!a && Math.abs(a.to - a.x) > 0.04
  }

  /** The top of somebody's head, in metres. */
  head(id: ActorId, trip: Trip): { x: number; y: number } | undefined {
    const a = this.cast.get(id)
    // At the table they are all in one drawing.
    const place = a ? undefined : this.cast.get('table')
    const seat = place && ({ dad: [-1.12, 1.14], mum: [-0.55, 1.2], gran: [0.08, 1.06], sister: [0.68, 1.2], ti: [1.12, 1.06] } as Partial<Record<ActorId, readonly [number, number]>>)[id]
    if (place && seat) return { x: place.x + seat[0], y: trip.road.y(place.x) + place.level + seat[1] }
    if (!a) return undefined
    const tall = ({ gran: 0.98, ti: 1.1, you: 1.68, dad: 1.68, mum: 1.6, sister: 1.6, goat: 0.8 } as Partial<Record<ActorId, number>>)[id] ?? 0.6
    const sits = a.pose === 'dadSit' || a.pose === 'dadSee' ? 0.5 : a.pose === 'tiHug' ? -0.12 : a.pose.startsWith('mumTie') ? -0.6 : 0
    // In one picture with you she stands on the right.
    return { x: a.x + (a.pose === 'youMum' ? 0.34 : 0), y: trip.road.y(a.x) + a.level + tall - sits }
  }

  /** The heads of all the others who are there. */
  heads(but: string | undefined, trip: Trip): { x: number; y: number }[] {
    return (['you', 'dad', 'mum', 'gran', 'ti', 'sister'] as const).flatMap((id) => {
      const head = this.head(id, trip)
      if (!head) return []
      const both = this.cast.get(id)?.pose === 'youMum'
      return [...(id === but ? [] : [head]), ...(both ? [{ x: head.x - 0.66, y: head.y + 0.08 }] : [])]
    })
  }

  private step(): number {
    const { time } = this.people.stage
    const dt = clamp(time - this.last, 0, 0.1)
    this.last = time
    return dt
  }

  /** Those beyond the bike first, and then, on another call, those on this side of it. */
  draw(trip: Trip, near: boolean): void {
    if (!this.cast.size) return
    const { people } = this
    const { time } = people.stage
    const dt = near ? 0 : this.step()
    const all = [...this.cast].sort((a, b) => b[1].up - a[1].up)
    for (const [, a] of all) {
      if (dt) {
        a.x += clamp(a.to - a.x, -a.pace * dt, a.pace * dt)
        a.level += (a.up - a.level) * Math.min(1, dt * 7)
      }
      if ((a.up < 0 || !!a.front) !== near) continue
      const going = Math.abs(a.to - a.x) > 0.04
      const step = time * (a.stride ? 7 : 9.5) * (a.pace > 2 ? 1.4 : 1)
      const still = a.idle && !this.calm ? a.idle[Math.floor(time / a.idle[2]) % 2 ? 1 : 0] : a.pose
      const pose = going && a.stride ? a.stride[Math.floor(step) % 2]! : still
      if (!COMPANIES[a.company]?.cuts[pose]) continue
      const hop = going ? Math.abs(Math.sin(step * (a.stride ? Math.PI / 2 : 1))) * 0.045 : 0
      people.figure(a.company, pose, { x: a.x, y: trip.road.y(a.x) + a.level + hop, flip: going && Math.abs(a.to - a.x) > 0.1 ? a.to < a.x : a.flip, size: a.up < 0 ? 1.04 : 1 })
    }
  }
}
