import { C } from '../art/ink.ts'
import { LENGTH } from '../sim/road.ts'
import type { CompanyPainter } from './company.ts'
import type { Stage } from './stage.ts'
import type { Weather } from './weather.ts'

/** Where it has rained in the night, in metres from the end of the road, and which of the two puddles lies there. */
const PUDDLES = [[-4.8, 1], [-1.8, 0], [1.6, 1], [3.6, 0], [6.6, 1]] as const
/** The hub of a wheel is so far from the middle of the bike, and the rack that carries the tower so far behind it and above the road. */
const HUB = 0.62
const TOWER = { back: 0.74, up: 0.8 }

/** Somebody who rides to the left. */
interface Rider { at: number; speed: number; going: boolean }

/** The fifth morning of the year. The bike looks the other way, and Mum has packed. */
export class LeavingPainter {
  /** You. */
  readonly you: Rider = { at: LENGTH + 2.5, speed: 0, going: false }
  /** Your sister has to go as well. She leaves her boy with his grandparents, and signals the wrong way. */
  her: Rider | undefined
  /** You look back. */
  back = false
  /** What hangs behind the tower is in the language of the page. */
  words: 'tower' | 'towerVi' = 'tower'
  /** The tower sways about its foot, and how fast. */
  private lean = 0
  private swing = 0
  private readonly stage: Stage
  private readonly people: CompanyPainter
  private readonly weather: Weather
  private smoke = 0

  constructor(stage: Stage, people: CompanyPainter, weather: Weather) {
    this.stage = stage
    this.people = people
    this.weather = weather
  }

  /** Down with the gear, and off. Everything that Mum has tied leans back for a moment. */
  go(): void {
    this.you.going = true
    this.swing += 0.42
  }

  /** Water on the road, before anybody stands in it. */
  puddles(): void {
    for (const [at, i] of PUDDLES) this.people.figure('goodbye', `puddle${i}`, { x: LENGTH + at, y: 0 })
  }

  /** You, and whoever follows you. */
  draw(dt: number): void {
    const { people, you, her, words, weather } = this
    this.ride(you, dt, 1.7, 4.4)
    if (her) this.ride(her, dt, 2.2, 4.6)
    // Like a tree in the wind: it always comes back, and never quite to the middle.
    this.swing += (-this.lean * 46 - this.swing * 2.1) * dt
    this.lean += this.swing * dt
    const { at, speed, going } = you
    const pose = going && speed > 0.25 ? 'leave' : 'stay'
    people.figure('goodbye', words, { x: at + TOWER.back, y: TOWER.up, angle: this.lean, margin: true })
    people.figure('goodbye', `${pose}${this.back ? 1 : 0}`, { x: at, y: 0, rolled: at, margin: true })
    if (going && (this.smoke -= dt * (2 + speed)) < 0) {
      this.smoke = 1
      weather.puff(at + 1, 0.22, 0.55, 0.3, 1.1, 7, C.white, true)
    }
    if (her) people.sister(her.at, Math.floor(this.stage.time * 3.2) % 2 === 0)
  }

  private ride(r: Rider, dt: number, pull: number, most: number): void {
    if (!r.going) return
    const was = r.at
    r.speed = Math.min(most, r.speed + pull * dt)
    r.at -= r.speed * dt
    for (const [p] of PUDDLES) for (const hub of [-HUB, HUB]) {
      const x = LENGTH + p
      if (was + hub < x || r.at + hub >= x) continue
      for (let i = 0; i < 6; i++) this.weather.puff(x + (i - 2.5) * 0.07, 0.04, (i - 2.5) * 0.36 - r.speed * 0.12, 0.9 + 0.28 * (i % 3), 0.42, 3.4, C.sky)
      if (r === this.you) this.swing += hub < 0 ? 0.12 : -0.1
    }
  }
}
