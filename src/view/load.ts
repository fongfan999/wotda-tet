import type { Body } from 'planck'
import { C } from '../art/ink.ts'
import { put, type Sprite, type Sprites } from '../art/sprites.ts'
import { rains } from '../lands/index.ts'
import { PUT_DOWN } from '../scene.ts'
import { GIFTS, type GiftId } from '../sim/gifts.ts'
import { LENGTH, PLACES } from '../sim/road.ts'
import { BASKET, RACK, type Gift, type Trip } from '../sim/trip.ts'
import type { Coat } from './coat.ts'
import { Rolls, TAU, clamp, hash, mix, smooth, type Stage } from './stage.ts'
import type { Weather } from './weather.ts'

export interface Spot { x: number; y: number; a: number }
/** What is written on the tag of a gift. */
export interface Tag { name: string; weight: string }

/** The goat's mouth, in metres from the middle of its body. */
const MOUTH = [0.4, 0.17] as const
/** By here there is nothing left of the road sign. */
const SWALLOWED = PLACES.find((p) => p.id === 'river')!.from + 2
/** Seconds a gift is in the air between the bike and its place in the yard, and seconds until it has settled there. */
export const CARRIED = 0.48
const SETTLES = 0.24
/** So long nobody tells the goat that there is nothing under it any more. */
export const HANGS = 0.75
/** What has been taken off at home: from where, to where, since when, and whether that is up on the floor of the house. */
interface Down { from: Spot; to: Spot; at: number; floor: boolean }
/** The goat goes where it likes. */
type Here = keyof typeof PUT_DOWN
/** Seconds the tag of a lost gift hangs in the air. */
const STRUCK = 1.15

/** The bike, its rider, and everything that is on it, should be on it, or was. */
export class LoadPainter {
  /** Where the pointer holds the next gift, in metres, and its quarter turns. */
  hold = { x: -0.72, turns: 0 }
  private readonly stage: Stage
  private readonly sprites: Sprites
  private readonly weather: Weather
  private readonly coat: Coat
  private readonly still: boolean
  private readonly before = new WeakMap<Body, Spot>()
  private readonly rolls = new Rolls()
  private blend = 1
  private hand: Spot = { x: -0.72, y: 3, a: 0 }
  private lined: { id: GiftId; x: number }[] = []
  private snap = 9
  /** The gift that is being counted just now, and since when. */
  private counted: { id: GiftId; at: number } | undefined
  /** Until when the goat stares. */
  private scared = 0
  /** You have got off, after 1,700 kilometres. */
  off = false
  /** You are in the raincoat, and for how many seconds. */
  wet = false
  private worn = 9
  /** The goat has got down by itself. */
  down = false
  /** It has a road sign between its teeth. */
  snack = false
  /** Everything that has got home, one after another, in its own place. */
  private readonly yard = new Map<Here, Down>()
  /** The goat, the last one on the bike: where it was up there, where it ends up, and since when there is nothing in between. */
  private perch: { body: Body; from: Spot; to: Spot; at: number } | undefined
  /** The names of what has just fallen off. */
  private gone: { name: string; x: number; y: number; t: number; at?: number }[] = []

  constructor(stage: Stage, sprites: Sprites, weather: Weather, coat: Coat) {
    this.stage = stage
    this.sprites = sprites
    this.weather = weather
    this.coat = coat
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  begin(): void {
    this.lined = []
    this.gone = []
    this.yard.clear()
    this.perch = undefined
    this.counted = undefined
    this.down = this.off = this.wet = this.snack = false
    this.worn = 9
    this.hold = { x: -0.72, turns: 0 }
    this.hand = { x: -0.72, y: 3, a: 0 }
  }

  /** The cords have just been pulled. */
  twang(): void {
    this.snap = 0
  }

  // Between two steps of the physics -------------------------------------------------------------

  /** Call just before the last physics step of a frame, so drawing can fall between two steps. */
  remember(trip: Trip): void {
    for (const b of [trip.chassis, trip.rear, trip.front]) this.keep(b)
    for (const k of trip.gifts) if (!k.gone) this.keep(k.body)
  }

  private keep(b: Body): void {
    const p = b.getPosition()
    this.before.set(b, { x: p.x, y: p.y, a: b.getAngle() })
  }

  between(blend: number): void {
    this.blend = blend
  }

  spot(b: Body): Spot {
    if (b === this.perch?.body) return this.perched(this.perch)
    const p = b.getPosition()
    const a = b.getAngle()
    const old = this.before.get(b)
    if (!old) return { x: p.x, y: p.y, a }
    const t = this.blend
    return { x: mix(old.x, p.x, t), y: mix(old.y, p.y, t), a: mix(old.a, a, t) }
  }

  // Drawing --------------------------------------------------------------------------------------

  gift(id: GiftId, s: Spot): void {
    put(this.stage.g, this.coat.of(this.face(id)), s.x * 100, -s.y * 100, -s.a, this.swell(id))
  }

  /** Off the bike, or out of somebody's hands, and in a bow to its place in the yard. */
  unload(trip: Trip, id: Here, from?: Spot, [x, up]: readonly [number, number, number?] = PUT_DOWN[id]): void {
    const at = LENGTH + x
    const there = trip.gifts.find((k) => k.id === id && !k.gone)
    const start = from ?? this.yard.get(id)?.to ?? (there && this.spot(there.body)) ?? { x: at, y: 4, a: 0 }
    const to = { x: at, y: trip.road.y(at) + up + GIFTS[id].h / 2, a: 0 }
    this.yard.set(id, { from: { ...start, a: Math.atan2(Math.sin(start.a), Math.cos(start.a)) }, to, at: this.stage.time, floor: up > 0.18 })
  }

  /** Dinner. Nobody sees who has moved the rice. */
  aside(trip: Trip): void {
    for (const id of this.yard.keys()) {
      const [, up, x] = PUT_DOWN[id]
      if (x === undefined) continue
      this.unload(trip, id, undefined, [x, up])
      this.yard.get(id)!.at = -9
    }
  }

  /** Five days later everything has long been put away. */
  tidy(): void {
    this.yard.clear()
  }

  isDown(id: GiftId): boolean {
    return id === 'goat' ? this.down : this.yard.has(id)
  }

  /** What is still on the bike, for whoever wants to know how high it is. */
  aboard(trip: Trip): Gift[] {
    return trip.aboard.filter((k) => !this.isDown(k.id))
  }

  /** Everything else is off. The goat thinks about it, and then it comes down on the rack. */
  drop(trip: Trip): boolean {
    const goat = trip.aboard.find((k) => k.id === 'goat')
    if (!goat || this.down) return false
    const from = this.spot(goat.body)
    const bike = this.spot(trip.chassis)
    this.perch = {
      body: goat.body, at: this.stage.time, from: { ...from, a: Math.atan2(Math.sin(from.a), Math.cos(from.a)) },
      to: { x: bike.x + (RACK.back + RACK.front) / 2 + 0.06, y: bike.y + RACK.top + GIFTS.goat.h / 2, a: bike.a },
    }
    return true
  }

  private perched({ from, to, at }: { from: Spot; to: Spot; at: number }): Spot {
    const t = this.still ? 9 : this.stage.time - at - HANGS
    // Its legs know first.
    if (t < 0) return { ...from, a: from.a + Math.sin(t * 34) * 0.035 * smooth(1 + t / HANGS) }
    const y = Math.max(to.y, from.y - 6.5 * t * t)
    const k = from.y - to.y < 0.02 ? smooth(t / 0.3) : clamp((from.y - y) / (from.y - to.y), 0, 1)
    return { x: mix(from.x, to.x, k), y, a: mix(from.a, to.a, k) }
  }

  /** What stands on the floor of the house, behind everybody, or on the ground in front of them. Whatever is still in the air flies past them all. */
  unloaded(floor: boolean): void {
    const { g, time } = this.stage
    for (const [id, d] of this.yard) {
      const t = this.still ? 9 : time - d.at
      const flies = t < CARRIED
      if (floor !== (d.floor && !flies)) continue
      const k = Math.min(1, t / CARRIED)
      const { from, to } = d
      const s = { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k) + 4 * (0.45 + 0.05 * Math.abs(to.x - from.x)) * k * (1 - k), a: mix(from.a, 0, k) }
      // It lands on its feet, and gives a little.
      const q = flies ? 0 : Math.sin(clamp((t - CARRIED) / SETTLES, 0, 1) * Math.PI) * 0.12
      const { h } = GIFTS[id]
      const size = this.swell(id)
      put(g, this.coat.of(this.face(id)), s.x * 100, -(s.y - (h / 2) * (q + 1 - size)) * 100, -s.a, size * (1 + q * 0.6), size * (1 - q))
    }
  }

  /** Something has frightened the goat, or made it think. */
  scare(seconds: number): void {
    this.scared = Math.max(this.scared, this.stage.time + seconds)
  }

  /** Every gift looks the same all the way, except for one. */
  private face(id: GiftId): Sprite {
    const { sprites, still, scared } = this
    const { time } = this.stage
    if (id !== 'goat') return sprites.gifts[id]
    if (time < scared) return sprites.goat.stare
    if (still) return sprites.goat.calm
    if (time % 3.7 < 0.13) return sprites.goat.shut
    return (time * 0.12) % 1 > 0.66 ? sprites.goat[Math.floor(time * 3.6) % 2 ? 'chew0' : 'chew1'] : sprites.goat.calm
  }

  /** Mum's finger is on this one. */
  count(id: GiftId): void {
    this.counted = { id, at: this.stage.time }
  }

  private swell(id: GiftId): number {
    const { counted, stage } = this
    if (counted?.id !== id) return 1
    const t = (stage.time - counted.at) / 0.3
    return t > 1 ? 1 : 1 + 0.16 * Math.sin(t * Math.PI)
  }

  bike(trip: Trip, at: Spot, dt: number): void {
    const { stage, sprites, coat } = this
    const { g, time } = stage
    const flap = Math.sin(time * (6 + trip.speed * 2.4)) * Math.min(0.5, trip.speed * 0.07) + trip.speed * 0.03
    const held = trip.gifts.filter((k) => !k.gone && (k.state === 'held' || k.state === 'loose') && !this.isDown(k.id))
    const big = new Map<Sprite, number>()
    const parts: [Sprite, Spot][] = [trip.rear, trip.front].map((b, i) => {
      const s = this.spot(b)
      return [sprites.props.wheel, { ...s, a: -this.rolls.turn(String(i), -s.a) }]
    })
    const wet = !this.off && rains(at.x)
    this.worn = wet === this.wet ? this.worn + dt : 0
    this.wet = wet
    // It flaps as fast as you ride.
    const blown = !this.still && trip.speed > 0.6 && (time * mix(2.2, 5.6, Math.min(1, trip.speed / 8))) % 1 > 0.5
    const rider = this.off ? sprites.props.resting : wet ? (blown ? sprites.props.wet1 : sprites.props.wet0) : sprites.props.player
    parts.push([rider, at])
    // On over the head, or off, in one go.
    if (this.worn < 0.26) big.set(rider, 1 + 0.07 * Math.sin((this.worn / 0.26) * Math.PI))
    const [c, n] = [Math.cos(at.a), Math.sin(at.a)]
    if (!this.off) parts.push([sprites.props.ear, { x: at.x + 0.42 * c - 1.01 * n, y: at.y + 0.42 * n + 1.01 * c, a: at.a - flap }])
    let basket = false
    for (const k of held) {
      const s = this.spot(k.body)
      const face = this.face(k.id)
      parts.push([face, s])
      big.set(face, this.swell(k.id))
      if (k.state === 'held' && s.x - at.x > 0.55) basket = true
    }
    if (basket) parts.push([sprites.props.basket, at])
    // First the paper under all of it, then the prints, so that no margin cuts through the pile.
    if (coat.edge > 0.05) {
      g.globalAlpha = coat.edge
      for (const [s, p] of parts) put(g, coat.under(s), p.x * 100, -p.y * 100, -p.a)
      g.globalAlpha = 1
    }
    for (const [s, p] of parts) put(g, coat.of(s), p.x * 100, -p.y * 100, -p.a, big.get(s) ?? 1)
    const goat = this.snack && at.x < SWALLOWED && held.find((k) => k.id === 'goat')
    if (goat) this.sign(this.spot(goat.body))
    this.snap += dt
    this.cords(trip, at)
    if (trip.phase === 'ride' && trip.gas && hash(time * 77) < dt * 5) this.weather.puff(at.x - 0.95, at.y - 0.1, trip.speed * 0.4 - 0.7, 0.35, 1.1, 8, C.white, true)
  }

  /** Between the teeth of the goat, going up and down with them. */
  private sign({ x, y, a }: Spot): void {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const { stage: { g, time }, coat, sprites: { props: { bite } } } = this
    const at = [(x + MOUTH[0] * c - MOUTH[1] * s) * 100, -(y + MOUTH[0] * s + MOUTH[1] * c) * 100, (this.still ? 0 : Math.sin(time * 11) * 0.09) - a] as const
    g.globalAlpha = coat.edge
    put(g, coat.under(bite), ...at)
    g.globalAlpha = 1
    put(g, coat.of(bite), ...at)
  }

  /** Strips of old inner tube, stretched round the outside of the load. */
  private cords(trip: Trip, at: Spot): void {
    const { g } = this.stage
    const pts: [number, number][] = []
    for (const k of trip.gifts) {
      // Whoever sits there of their own free will needs no cords.
      if (k.gone || k.state !== 'held' || this.isDown(k.id) || k.body === this.perch?.body) continue
      const s = this.spot(k.body)
      if (s.x - at.x > 0.5) continue
      const { w, h } = GIFTS[k.id]
      const [c, n] = [Math.cos(s.a), Math.sin(s.a)]
      for (const [u, v] of [[-0.44, -0.44], [0.44, -0.44], [0.44, 0.44], [-0.44, 0.44]] as const)
        pts.push([(s.x + u * w * c - v * h * n) * 100, -(s.y + u * w * n + v * h * c) * 100])
    }
    if (!pts.length) return
    const rack = (x: number): [number, number] => {
      const y = RACK.top - 0.05
      return [(at.x + x * Math.cos(at.a) - y * Math.sin(at.a)) * 100, -(at.y + x * Math.sin(at.a) + y * Math.cos(at.a)) * 100]
    }
    const [back, front] = [rack(RACK.back + 0.06), rack(RACK.front - 0.03)]
    const hull = convex([...pts, back, front])
    const cx = hull.reduce((sum, p) => sum + p[0], 0) / hull.length
    const cy = hull.reduce((sum, p) => sum + p[1], 0) / hull.length
    const twang = 1 + (this.still ? 0 : 0.07 * Math.exp(-this.snap * 8) * Math.cos(this.snap * 42))
    const stretch = ([x, y]: [number, number]): [number, number] => [cx + (x - cx) * twang, cy + (y - cy) * twang]
    const peak = hull.reduce((a, b) => (b[1] < a[1] ? b : a))
    g.lineJoin = g.lineCap = 'round'
    for (const [width, colour] of [[3.9, C.black], [1.9, C.red]] as const) {
      g.strokeStyle = colour
      g.lineWidth = width
      g.beginPath()
      hull.map(stretch).forEach(([x, y]) => g.lineTo(x, y))
      g.closePath()
      g.stroke()
      // Two more over the top, thinner.
      const tip = stretch(peak)
      g.lineWidth = width * 0.72
      g.beginPath()
      g.moveTo(back[0], back[1])
      g.lineTo(tip[0], tip[1])
      g.lineTo(front[0], front[1])
      g.stroke()
    }
  }

  /** The next gift, held just above where it will land, with a tag on its string that says what it is. */
  offer(trip: Trip, dt: number, tag: Tag): void {
    const { stage, hold, hand } = this
    const { g, time } = stage
    const id = trip.next!
    const { w, h } = GIFTS[id]
    const [across, up] = hold.turns % 2 ? [h, w] : [w, h]
    const top = trip.surface(hold.x, across)
    const settled = trip.gifts.every((k) => k.state !== 'loose')
    const y = top + up / 2 + (settled ? 0.3 : 0.75) + Math.sin(time * 2.4) * 0.03
    const ease = (rate: number): number => 1 - Math.exp(-dt * rate)
    hand.x = mix(hand.x, hold.x, ease(26))
    hand.y = mix(hand.y, y, ease(15))
    hand.a = mix(hand.a, (hold.turns * Math.PI) / 2, ease(17))
    // A string from the sky, and a mark where it will land.
    const [sx, sy] = [hand.x * 100, -hand.y * 100]
    const tie = sy - up * 50
    const string = g.createLinearGradient(0, tie, 0, tie - 170)
    string.addColorStop(0.35, C.black)
    string.addColorStop(1, 'rgb(34 26 19 / 0)')
    g.strokeStyle = string
    g.lineWidth = 2.2
    g.beginPath()
    g.moveTo(sx, tie)
    g.quadraticCurveTo(sx, tie - 90, sx + Math.sin(time * 1.3) * 7, tie - 170)
    g.stroke()
    g.strokeStyle = C.black
    g.lineWidth = 1.8
    g.setLineDash([7, 7])
    g.beginPath()
    for (const s of [-1, 1]) {
      g.moveTo(sx + s * across * 48, sy + up * 50 + 3)
      g.lineTo(sx + s * across * 48, -top * 100)
    }
    g.stroke()
    g.setLineDash([])
    this.gift(id, hand)
    const bike = this.spot(trip.chassis)
    this.tag(tag, stage.toPage(hand.x, hand.y + up / 2), Math.sin(time * 1.3) * 0.05, stage.toPage(bike.x + 0.2, bike.y + 1.34))
  }

  /** Its tag stays behind for a moment, with the name struck out. */
  strike(name: string, x: number, y: number): void {
    this.gone.push({ name, x, y, t: 0 })
  }

  struck(dt: number): void {
    this.gone = this.gone.filter((q) => (q.t += dt) < STRUCK)
    if (!this.gone.length) return
    const { stage } = this
    const { g, w } = stage
    g.save()
    stage.page()
    g.font = '800 17px "Phudu Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = g.lineCap = 'round'
    // Half the load in one go: the tags make room for each other, and hide neither the road nor what lies on it.
    const tags = this.gone
      .map((q) => {
        const wide = g.measureText(q.name).width + 26
        const at = stage.toPage(q.x, q.y)
        return { q, wide, x: clamp(at.x, wide / 2 + 8, w - wide / 2 - 8), y: Math.max(84, at.y - 46) }
      })
      .sort((a, b) => a.y - b.y)
    tags.forEach((tag, i) => {
      for (const above of tags.slice(0, i).sort((a, b) => a.y - b.y)) {
        if (Math.abs(above.x - tag.x) < (above.wide + tag.wide) / 2 + 4 && Math.abs(above.y - tag.y) < 34) tag.y = above.y + 34
      }
    })
    const low = Math.max(0, ...tags.map(({ y }) => y)) - (stage.cam.fy - stage.cam.scale * 0.9)
    tags.forEach(({ q, wide, x, y }) => {
      y = Math.max(84, y - Math.max(0, low))
      // When one has faded away, the others move up without a jump.
      q.at = q.at === undefined || this.still ? y : q.at + (y - q.at) * Math.min(1, dt * 12)
      const up = this.still ? 0 : 46 * (1 - clamp(q.t / 0.28, 0, 1)) ** 3
      g.save()
      g.globalAlpha = clamp((STRUCK - q.t) / 0.25, 0, 1)
      g.translate(x, q.at + up)
      g.rotate(-0.05)
      g.beginPath()
      for (const [px, py] of [[-wide / 2, -14], [wide / 2 - 8, -15], [wide / 2, 0], [wide / 2 - 8, 15], [-wide / 2, 14]] as const) g.lineTo(px, py)
      g.closePath()
      g.fillStyle = '#fbf4e2'
      g.fill()
      g.lineWidth = 2
      g.strokeStyle = C.black
      g.stroke()
      g.fillStyle = C.black
      g.fillText(q.name, -4, 1)
      // Mum's red pencil.
      const reach = clamp((q.t - 0.16) / 0.16, 0, 1)
      if (reach) {
        g.strokeStyle = C.red
        g.lineWidth = 3.4
        g.beginPath()
        g.moveTo(-wide / 2 + 6, 3)
        g.quadraticCurveTo(-wide / 2 + 6 + (wide - 20) * reach * 0.5, -3, -wide / 2 + 6 + (wide - 20) * reach, -2)
        g.stroke()
      }
      g.restore()
    })
    g.restore()
    stage.world()
  }

  /** On a low page the tag hangs in front of your face, unless it hangs on the other side. */
  private dodging = false

  /** A luggage tag, tied to the string: so big that it can be read, whatever the size of the gift. */
  private tag({ name, weight }: Tag, at: { x: number; y: number }, swing: number, face: { x: number; y: number }): void {
    const { stage } = this
    const { g, w } = stage
    g.save()
    stage.page()
    g.textBaseline = 'alphabetic'
    g.textAlign = 'left'
    g.font = '800 17px "Phudu Variable", sans-serif'
    const big = g.measureText(name).width
    g.font = '600 14px "Be Vietnam Pro", sans-serif'
    const wide = Math.max(big, g.measureText(weight).width) + 34
    const high = 45
    const y = at.y - Math.min(58, stage.cam.scale * 0.62)
    // Where the page ends on the right, it hangs on the other side. And where neither side has room for it, the string runs behind it.
    const r = stage.cam.scale * 0.22 + (this.dodging ? 8 : 0)
    this.dodging = at.x + 10 < face.x + r && at.x + 10 + wide > face.x - r && y + 4 + high / 2 > face.y - r && y + 4 - high / 2 < face.y + r
    const room = at.x - 10 - wide >= 6
    const right = at.x + 10 + wide <= w - 6 && !(this.dodging && room)
    const left = !right && room
    g.translate(right || left ? at.x : Math.max(6, w - 6 - wide) - 10, y)
    if (right || left) {
      g.strokeStyle = C.black
      g.lineWidth = 1.8
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(left ? -8 : 8, 1, left ? -14 : 14, 5)
      g.stroke()
    }
    g.translate(left ? -10 : 10, 4)
    g.rotate(swing + (left ? -0.03 : 0.03))
    if (left) g.translate(-wide, 0)
    const [a, b, c] = left ? [wide, wide - 14, 0] : [0, 14, wide]
    g.beginPath()
    for (const [px, py] of [[b, -high / 2], [c, -high / 2 + 1], [c, high / 2], [b, high / 2 - 1], [a, high * 0.2], [a, -high * 0.2]] as const) g.lineTo(px, py)
    g.closePath()
    g.fillStyle = '#fbf4e2'
    g.fill()
    g.lineWidth = 2.2
    g.lineJoin = 'round'
    g.stroke()
    g.beginPath()
    g.arc(left ? wide - 9 : 9, 0, 2.6, 0, TAU)
    g.stroke()
    const from = left ? 11 : 21
    g.fillStyle = C.black
    g.font = '800 17px "Phudu Variable", sans-serif'
    g.fillText(name, from, -2)
    g.fillStyle = '#8a3322'
    g.font = '600 14px "Be Vietnam Pro", sans-serif'
    g.fillText(weight, from, 15)
    g.restore()
  }

  /** The rest of the gifts line up on the pavement. */
  waiting(trip: Trip, dt: number): void {
    const { lined } = this
    if (trip.x > 30) return
    const rest = trip.phase === 'pack' ? trip.queue.slice(1) : trip.queue
    let x = RACK.back - 1
    const spots = rest.map((id) => {
      const { w } = GIFTS[id]
      x -= w + 0.1
      return x + w / 2
    })
    while (lined.length > rest.length) lined.shift()
    rest.forEach((id, i) => {
      const to = spots[i]!
      const now = (lined[i] ??= { id, x: to })
      now.id = id
      now.x = mix(now.x, to, 1 - Math.exp(-dt * 9))
      this.gift(id, { x: now.x, y: trip.road.y(now.x) + GIFTS[id].h / 2 + 0.02, a: 0 })
    })
  }

  /** The next gift follows the pointer, but only over the bike. Says whether the pointer was anywhere near it. */
  point(pageX: number): boolean {
    const { cam } = this.stage
    // Not before the first picture of a new trip.
    if (!cam.scale) return false
    const x = cam.x + (pageX - cam.fx) / cam.scale
    this.hold.x = clamp(x, RACK.back - 0.35, BASKET.x + 0.2)
    return Math.abs(x - this.hold.x) < 0.5
  }
}

/** Smallest convex outline round some points (monotone chain). */
function convex(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: [number, number], a: [number, number], b: [number, number]): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: [number, number][]): [number, number][] => {
    const out: [number, number][] = []
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2]!, out[out.length - 1]!, q) <= 0) out.pop()
      out.push(q)
    }
    out.pop()
    return out
  }
  return [...half(p), ...half(p.reverse())]
}
