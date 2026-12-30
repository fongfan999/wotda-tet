import { C } from '../art/ink.ts'
import { put, type Sprites } from '../art/sprites.ts'
import type { Company } from '../cast/cast.ts'
import { COMPANIES, type CompanyId } from '../cast/index.ts'
import { rains } from '../lands/index.ts'
import { BEARS, COACH, FRIENDS, HOUSE_X, doorOf, ridingOff, type Meeting } from '../sim/meetings.ts'
import type { Trip } from '../sim/trip.ts'
import type { Speaker } from '../story.ts'
import type { Coat } from './coat.ts'
import { waterline, type Shine } from './landscape.ts'
import { LandPrints } from './prints.ts'
import { FAR_EDGE } from './road.ts'
import { Rolls, clamp, smooth, type Stage } from './stage.ts'

/** How far ahead of a meeting its people are printed, in metres. */
const SOON = 60
const OF: Record<Meeting['who'], readonly CompanyId[]> = { ninja: ['ninja'], police: ['police', 'gear'], coach: ['coach'], friend: ['friends'], house: [], dad: ['family', 'ninja', 'you'] }

/** Somebody's place in the picture: metres along the road and above it, how big, which way round. */
export interface Stand {
  x: number
  y: number
  size?: number
  angle?: number
  flip?: boolean
  /** How far along the road its wheels have rolled, in metres. */
  rolled?: number
  /** With a margin of paper round it, like everything on your bike. */
  margin?: boolean
}

/** Paints whoever is on the road with you. */
export class CompanyPainter {
  readonly prints: LandPrints<Company>
  readonly stage: Stage
  readonly coat: Coat
  /** Their lamps, for the night. */
  shines: Shine[] = []
  /** Over whose head a bubble hangs, in metres. */
  readonly heads = new Map<Speaker, { x: number; y: number }>()
  private readonly sprites: Sprites
  /** Where the feet of people are who walk about, by name. */
  private readonly feet = new Map<string, { x: number; t: number; going: number }>()
  /** The evening is over, and what comes next is the morning on which you leave. */
  tomorrow = false
  private readonly rolls = new Rolls()

  constructor(stage: Stage, sprites: Sprites, px: (id: string, cut: string) => number, coat: Coat) {
    this.stage = stage
    this.sprites = sprites
    this.coat = coat
    this.prints = new LandPrints(COMPANIES, px)
  }

  begin(): void {
    this.feet.clear()
    this.heads.clear()
    this.rolls.clear()
  }

  /** Print those who come next, and put away those who have gone. */
  expect(trip: Trip, ms: number): void {
    const soon = new Set<CompanyId>()
    // On a line that has gone dead somebody's file may never come. Then nobody stops you, rather than nobody at all stopping you.
    // Where a ride was put down and is taken up again nothing has come yet: there is time until you ride on.
    if (trip.speed > 1) for (const m of trip.meetings) if (m.state === 'to come' && m.who !== 'dad' && m.x - trip.x < 18 && OF[m.who].some((id) => !COMPANIES[id])) m.state = 'over'
    for (const m of trip.meetings) if (m.state === 'on' || ridingOff(m) || (m.state === 'to come' && m.x - trip.x < SOON)) for (const id of OF[m.who]) soon.add(id)
    if (trip.meetings.some((m) => m.who === 'police' && m.state === 'over')) soon.add('gear')
    if (trip.x < 26) soon.add('street')
    // The bear's grandmother lives next door to nobody else you know.
    const door = (BEARS.at(-1)?.door ?? Infinity) - trip.x
    if (door > -12 && door < SOON) soon.add('friends')
    soon.add('animals')
    // Nobody comes by any more that night.
    soon.add(this.tomorrow ? 'goodbye' : 'travellers')
    this.prints.want([...soon])
    this.prints.work(ms)
  }

  /** Where a meeting stands in the picture. */
  spot(trip: Trip, m: Meeting): { x: number; y: number; size: number } {
    const up = m.lane >= 0 ? Math.min(m.lane, 1) * FAR_EDGE * 0.62 + Math.max(0, m.lane - 1) * 0.12 : m.lane * 1.15
    return { x: m.at, y: trip.road.y(m.at) + up, size: 1 - 0.05 * m.lane }
  }

  /** Forget who stood where in the last picture. */
  clear(): void {
    this.shines = []
    this.heads.clear()
    // Where lands/ngang.ts has put them: he half up from his stool, she on her feet.
    this.heads.set('oldman', { x: HOUSE_X + 3.3, y: 1.5 })
    this.heads.set('oldwoman', { x: HOUSE_X + 5.6, y: 1.72 })
  }

  /** Those beyond you, or those between you and the eye. */
  draw(trip: Trip, near: boolean): void {
    const [left, right] = this.stage.span(1)
    for (const m of trip.meetings) {
      if (m.who === 'friend' && !near) this.door(trip, m, left, right)
      if ((m.state !== 'on' && !ridingOff(m)) || (m.lane < 0) !== near) continue
      const reach = m.who === 'coach' ? COACH.long / 2 : 1.5
      if (m.at + reach < left || m.at - reach > right) continue
      if (m.who === 'coach') this.coach(trip, m)
      else if (m.who === 'ninja' || m.who === 'friend') this.rider(trip, m)
    }
  }

  /** The sleeper coach comes from behind. The lorry full of peach trees comes the other way. */
  private coach(trip: Trip, m: Meeting): void {
    const at = this.spot(trip, m)
    const goat = trip.aboard.find((g) => g.id === 'goat')
    // The girl in the open window has slept since Saigon. Then she wakes, and there is a goat.
    const awake = goat && m.at + 1.5 > goat.body.getPosition().x
    const name = m.look === 1 ? 'peachTruck' : m.look === 2 ? 'coach2' : awake ? 'coach1' : 'coach0'
    // It is so long that on a hill its two axles are at very different heights.
    const size = 0.96
    const axles = COMPANIES.coach?.cuts[name]?.wheels?.map((w) => (w.x * size) / 100)
    if (!axles) return
    const [back, front] = [Math.min(...axles), Math.max(...axles)]
    const [low, high] = [trip.road.y(m.at + back), trip.road.y(m.at + front)]
    this.figure('coach', name, { x: at.x, y: at.y - trip.road.y(m.at) + (low + high) / 2, size, angle: -Math.atan2(high - low, front - back), rolled: m.at })
  }

  private rider(trip: Trip, m: Meeting): void {
    const at = this.spot(trip, m)
    const tilt = Math.atan2(trip.road.y(m.at + 0.62) - trip.road.y(m.at - 0.62), 1.24)
    if (m.who === 'friend') {
      const waves = (m.beat === 'join' && m.t > 1.6) || m.beat === 'nearly' || m.beat === 'home'
      // The first of them is home before the rain.
      const coat = m.look > 0 && rains(m.at)
      this.figure('friends', `friend${m.look}${coat ? 'r' : ''}${waves ? 'w' : ''}`, { ...at, rolled: m.at, angle: -tilt })
      this.heads.set(`friend${m.look as 0 | 1 | 2}`, { x: at.x + 0.1, y: at.y + 1.75 })
      return
    }
    // Turning off, she leans and comes toward you.
    const lean = m.lane < 0 ? smooth(-m.lane * 2) * 0.1 : 0
    // She looks round once, when it is over. It is hard to say what she thinks.
    const round = m.beat === 'gone' || (m.beat === 'ahead' && m.since > 0.5 && m.since < 1.5)
    if (m.lane < 0) this.shadow(at)
    this.figure('ninja', `ninja${m.look}${round ? 'b' : ''}`, { ...at, rolled: m.at, angle: -tilt + lean })
    const { w, h } = this.stage
    if (m.lane < 0) this.wake(at, clamp((-m.lane * 115 - waterline(w, h)) / 30, 0, 1))
    if ((m.beat === 'signal' || m.beat === 'brake' || m.beat === 'turns' || m.beat === 'home') && Math.floor(this.stage.time * 3.2) % 2 === 0) this.blinker(at)
  }

  /** Down there the ground is not the edge of the road any more. */
  private shadow({ x, y, size }: { x: number; y: number; size: number }): void {
    const { g } = this.stage
    g.save()
    g.globalAlpha = 0.17
    g.fillStyle = C.black
    g.beginPath()
    g.ellipse(x * 100 + 4, -y * 100, 96 * size, 9 * size, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }

  /** The road goes down into the water, and so does she. In Saigon nobody stops for that. */
  private wake({ x, y, size }: { x: number; y: number; size: number }, deep: number): void {
    if (deep <= 0) return
    const { g, time } = this.stage
    g.save()
    g.translate(x * 100, -y * 100)
    g.scale(size, size)
    g.globalAlpha = 0.92 * deep
    g.strokeStyle = g.fillStyle = '#fff6e6'
    g.lineCap = 'round'
    for (const [wheel, late] of [[-60, 0.3], [58, 0]] as const) {
      for (const [across, down, wide] of [[33, 8, 4], [58, 14, 2.4]] as const) {
        g.lineWidth = wide
        g.beginPath()
        g.ellipse(wheel - across * 0.3, -3, across, down, 0, Math.PI * 0.05, Math.PI * 0.95)
        g.stroke()
      }
      for (let i = 0; i < 6; i++) {
        const t = (time * 2.1 + late + i / 6) % 1
        g.beginPath()
        g.arc(wheel - 14 - t * (26 + ((i * 17) % 40)), -5 - Math.sin(t * Math.PI) * (14 + ((i * 11) % 26)), 3 * (1 - t * 0.6), 0, Math.PI * 2)
        g.fill()
      }
    }
    g.restore()
  }

  /** On the fifth morning your sister goes back to work as well. */
  sister(x: number, lit: boolean): void {
    this.figure('goodbye', 'herGo', { x, y: FAR_EDGE * 0.3, rolled: x, flip: true })
    if (lit) this.blinker({ x, y: FAR_EDGE * 0.3, size: 1 }, Math.PI / 2)
  }

  /** The arrow says one thing. */
  private blinker({ x, y, size }: { x: number; y: number; size: number }, turn = 0): void {
    const { g } = this.stage
    g.save()
    g.translate(x * 100, -y * 100 - 206 * size)
    g.scale(size, size)
    if (turn) g.rotate(turn)
    g.beginPath()
    for (const [px, py] of [[0, -40], [27, -8], [11, -8], [11, 18], [-11, 18], [-11, -8], [-27, -8]] as const) g.lineTo(px, py)
    g.closePath()
    g.fillStyle = '#ff9d2e'
    g.fill()
    g.lineWidth = 3.2
    g.lineJoin = 'round'
    g.strokeStyle = C.black
    g.stroke()
    g.restore()
    const p = this.stage.toPage(x, y + 1.9)
    this.shines.push({ x: p.x, y: p.y, r: this.stage.cam.scale * 1.1, strength: 0.8, colour: '#ffb04a' })
  }

  /** Where a friend is at home, somebody has been standing outside for a while. */
  private door(trip: Trip, m: Meeting, left: number, right: number): void {
    const x = doorOf(FRIENDS[m.look]!) + 1.1
    if (x + 3 < left || x - 3 > right) return
    const seen = m.beat === 'nearly' || m.beat === 'home' || m.state === 'over'
    this.figure('friends', `door${m.look}${seen ? 'b' : ''}`, { x, y: trip.road.y(x) + FAR_EDGE, size: 0.95 })
  }

  /** People walk to where they are wanted. They hop a little, like paper puppets. Says where they are now. */
  walk(name: string, to: number, pace = 2.3): { x: number; hop: number } {
    const { time } = this.stage
    const now = this.feet.get(name)
    if (!now || Math.abs(time - now.t) > 0.4) {
      this.feet.set(name, { x: to, t: time, going: 0 })
      return { x: to, hop: 0 }
    }
    const most = pace * Math.max(0, time - now.t)
    const step = clamp(to - now.x, -most, most)
    now.x += step
    now.t = time
    now.going = Math.abs(to - now.x) > 0.02 ? Math.min(1, now.going + 0.2) : Math.max(0, now.going - 0.15)
    return { x: now.x, hop: now.going * Math.abs(Math.sin(time * 9.5)) * 0.045 }
  }

  /** One of them, at a place in the world. */
  figure(company: CompanyId, name: string, { x, y, size = 1, angle = 0, flip = false, rolled = 0, margin = false }: Stand): boolean {
    const { g } = this.stage
    const s = this.prints.get(company, name)
    if (!s) return false
    const cut = COMPANIES[company]!.cuts[name]!
    g.save()
    g.translate(x * 100, -y * 100)
    if (angle) g.rotate(angle)
    g.scale(flip ? -size : size, size)
    cut.wheels?.forEach((w, i) => {
      const turned = this.rolls.turn(`${company}/${name}/${i}`, rolled / (w.r / 100))
      put(g, this.coat.of(this.sprites.props.wheel), w.x, -w.r - 1, flip ? -turned : turned, w.r / 28)
    })
    if (margin && this.coat.edge > 0.05) {
      g.globalAlpha = this.coat.edge
      put(g, this.coat.under(s), 0, 0, 0)
      g.globalAlpha = 1
    }
    g.drawImage(this.coat.of(s).image, -s.ox, -s.oy, s.image.width / s.px, s.image.height / s.px)
    g.restore()
    const [c, n] = [Math.cos(angle) * size, Math.sin(angle) * size]
    for (const l of cut.lamps ?? []) {
      const across = flip ? -l.x : l.x
      const p = this.stage.toPage(x + (across * c - l.y * n) / 100, y - (across * n + l.y * c) / 100)
      this.shines.push({ x: p.x, y: p.y, r: (l.r * size * this.stage.cam.scale) / 100, strength: l.strength ?? 0.8, colour: l.colour ?? '#ffd696' })
    }
    return true
  }
}
