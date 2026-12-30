import { Box, Chain, Circle, Polygon, Vec2, WheelJoint, World, type Body, type Shape } from 'planck'
import { GIFTS, giftQueue, type GiftId } from './gifts.ts'
import { EDGE, LENGTH, buildRoad, fromOf, hourAt, placeAt, type Envelope, type Hazard, type PlaceId, type Road } from './road.ts'
import { BEARS, EARSHOT, GATE_STOP, HOUSE_X, LEGAL, PORCH, gust, hurry, listens, plan, ridesOff, ridingOff, step as meet, type Meeting } from './meetings.ts'
import { rng, type Rng } from './rng.ts'
import { FEEL } from './feel.ts'

/** Seconds per physics step. */
export const DT = 1 / 120
/** Wheel radius, and half the wheelbase, in metres. */
export const WHEEL = 0.29
export const AXLE = 0.62
/** The luggage rack behind the rider, in the bike's own frame (origin between the axles). */
export const RACK = { back: -1.4, front: -0.09, top: 0.6 } as const
export const BASKET = { x: 0.82, y: 0.42, half: 0.17, wall: 0.24 } as const
/** Metres per second, flat out. Whoever takes one obstacle after another without losing anything gets into a flow, and faster by `FLOW` for each, up to `MOST`. */
export const MAX_SPEED = 8.8
const [FLOW, MOST] = [0.4, 3.2]
/** How fast a hop leaves the road, in metres a second, and how long the legs need until the next one. */
const HOP = 3.3
const REST = 0.28
/** A thumb that is a moment early still means it. */
const EARLY = 0.13
/** From the road up to here an envelope is within reach of somebody riding. */
const REACH = 1.96
/** So many envelopes hang in one arc, and whoever gets them all gets so many seconds. */
export const ARC = 5
export const EXTRA = 1

const PULL = 2.7
const COAST = 2.8
const BRAKE = 6.5
/** Seconds the bike keeps pulling after a tap, from a standstill. */
const TAP = 0.65
/** Metres a second that get you home at the last minute of the year, the first time and every time after that: each year there is a little more traffic. */
const PACES = [6, 7.2, 7.7, 8.1, 8.5, 8.9, 9.2] as const
/** How many seconds animals on the road cost whoever lets them take their time. */
const WAITS = 3.2
/** Hours before midnight that a second in hand is worth, and hours after it for each that is missing. */
const WORTH = 1 / 30
/** The biggest cave there is, the empty gate, and her parents' house. */
const QUIET = [HOUSE_X - 76, HOUSE_X + 2] as const
/** In there it is dark, and there is a forest. Nobody hurries, and nobody knows what time it is. */
const CAVE = ((from: number) => [from - 6, from + 22] as const)(fromOf('doong'))
/** Nor outside the house where you have promised to beep, nor in the lane at home, where a window lights up for every few metres. */
const SLOW = ([[...CAVE, 4.8], [...EARSHOT, 3.4], [LENGTH - 54, LENGTH, 5.2]] as const).filter(([from]) => from < Infinity)
/** Midnight, when the year ends. */
export const MIDNIGHT = 96

const GROUND = 1
const BIKE = 2
const GIFT = 4
const LOST = 8

export type Phase = 'pack' | 'ride' | 'home'
/** loose: dropped, not yet tied. held: on the bike. left: never got on. lost: fell off on the way. */
export type GiftState = 'loose' | 'held' | 'left' | 'lost'

export interface Gift {
  id: GiftId
  body: Body
  state: GiftState
  /** Its body has been taken out of the world: out of sight, or handed back. */
  gone: boolean
  /** It has missed the bike or fallen off it, and hit the road. */
  landed: boolean
  /** Somebody careful has put it there: it is tied on as soon as it touches, exactly so. */
  sure?: { x: number; y: number; angle: number }
  /** Where it was tied, in the bike's own frame. */
  tied: { x: number; y: number; angle: number } | undefined
  age: number
}

export type TripEvent =
  | { kind: 'thud'; force: number; id: GiftId | undefined }
  | { kind: 'go' }
  | { kind: 'left' | 'lost' | 'landed'; id: GiftId; x: number; y: number }
  | { kind: 'crossing'; hazard: Hazard }
  /** The last lamb stands in the middle of the road and looks up at the goat. */
  | { kind: 'lamb' }
  | { kind: 'screech' }
  | { kind: 'tied' | 'returned'; id: GiftId }
  /** Somebody has picked up what you have lost: by chance, or because you have stopped and `asked` for it. */
  | { kind: 'helper'; id: GiftId; asked: boolean }
  /** You have taken an obstacle as gently as a careful rider, and everything is still on. How many that makes since you last lost something. */
  | { kind: 'smooth'; row: number; over: boolean }
  /** Off the road, and down on it again, so many metres a second hard. */
  | { kind: 'hop' }
  | { kind: 'down'; hard: number }
  /** A red envelope: how many you have now, and whether it was the last one of a whole arc, which is worth some time. */
  | { kind: 'envelope'; x: number; y: number; count: number; whole: boolean }
  /** Somebody's watermelons, under your front wheel. */
  | { kind: 'splat'; x: number; y: number }
  /** So many seconds left of the year: 60, 30, and the last ten. */
  | { kind: 'hurry'; left: number }
  | { kind: 'midnight' }
  /** Somebody you meet does the next thing. */
  | { kind: 'meeting'; meeting: Meeting; beat: string }
  /** The kickstand is still down, and more and more people say so: 0, 1, 2. Then it is up. */
  | { kind: 'stand'; shout: number }
  | { kind: 'clack' }
  | { kind: 'beep' }
  | { kind: 'home' }

/** Where everything on the bike sits, measured from the bike, for the before-and-after picture. */
export interface Pose {
  angle: number
  rear: number
  front: number
  gifts: { id: GiftId; x: number; y: number; angle: number }[]
}

export interface Helper {
  id: GiftId
  t: number
  /** Metres ahead of the player's bike. */
  ahead: number
  tossed: boolean
  /** It still lies on the road where you can see it, until they come past. */
  lying?: Gift | undefined
}

export interface Crossing {
  hazard: Hazard
  /** 0 before they set off, 1 once the road is clear. */
  progress: number
}

/** A ride somebody had to put down on the way: everything the road does not know by itself. */
interface Seat { x: number; y: number; angle: number }
export interface Halt {
  x: number
  clock: number
  left: number
  row: number
  caught: number[]
  years: number
  helmet: Trip['helmet']
  board: boolean
  measured: number
  beeped: boolean
  helps: number
  /** How high the bike stands above the road, how it leans, and how far its wheels have sunk in. */
  stands: { up: number; angle: number; rear: number; front: number }
  /** At a place on the bike, which is not always where its cord wants it. Or lost in a place on the way, or left on the pavement. */
  gifts: { id: GiftId; at?: Seat; tied?: Seat; lost?: PlaceId }[]
  packed: Pose
  /** How far the animals have got, each time, and the people. */
  crossed: number[]
  meetings: Partial<Meeting>[]
}

/** What a trip remembers of the ones before it. */
export interface Past {
  /** Nobody has shown you yet how to let go: the stand is still down when you set off. */
  first?: boolean
  /** The officers have met you, and the goat has kept its helmet. */
  known?: boolean
  /** How often you have come home: every year there is more on the road, and less time. */
  years?: number
  /** Another road than its own, to try things on. */
  road?: Road
  /** Where it was put down. */
  halt?: Halt
}

/** Seconds of riding with the stand down until somebody shouts, and then the whole pavement, and then the goat. */
const SHOUTS = [0.9, 3, 4.9]
/** As fast as anybody goes with a stand on the road, in m/s, and where a manhole cover puts an end to it. */
const SCRAPING = 3.4
const MANHOLE = 24

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))
const CROSSING_SECONDS: Partial<Record<Hazard['kind'], number>> = { ducks: 3.4, buffalo: 4, sheep: 5.8 }
/** The road is clear. Then comes one more, and it has questions: when it comes, how long it runs, and how long it stands there. Seconds. */
export const LAMB = { comes: 4.05, runs: 0.55, looks: 0.65, flock: 4.4, all: CROSSING_SECONDS.sheep! } as const

/** Seconds from the kickstand to the gate, if you are to be home before the year ends. */
export function budgetOf(road: Road, years: number): number {
  const waits = road.hazards.filter((h) => !h.safe).length * WAITS
  // The last stretch goes slowly, and so does the cave. Nobody shall be late for that.
  const slow = SLOW.reduce((sum, [from, to, pace]) => sum + (to - from) * (1 / pace - 1 / MAX_SPEED), 0)
  return Math.round(LENGTH / PACES[Math.min(years, PACES.length - 1)]! + waits + slow)
}

/** The whole arc or row that this envelope hangs in has been caught. */
function isWhole(all: readonly Envelope[], i: number, caught: ReadonlySet<number>): boolean {
  let [a, b] = [i, i]
  while (a > 0 && all[a]!.x - all[a - 1]!.x < 1.6) a--
  while (b < all.length - 1 && all[b + 1]!.x - all[b]!.x < 1.6) b++
  if (b - a + 1 < ARC) return false
  for (let k = a; k <= b; k++) if (!caught.has(k)) return false
  return true
}

/** One trip home, from the first gift dropped to the gate. Runs without a screen. */
export class Trip {
  readonly seed: number
  readonly road: Road
  readonly world: World
  readonly chassis: Body
  readonly rear: Body
  readonly front: Body
  readonly queue: GiftId[]
  readonly gifts: Gift[] = []
  readonly crossings: Crossing[]
  readonly meetings: Meeting[]
  readonly known: boolean
  /** Who has been given a helmet. */
  helmet: 'goat' | 'dog' | undefined
  /** OVERSIZE LOAD, on a yellow board on the back. */
  board = false
  /** How high the load is above the road, in metres, when they measure it. */
  measured = 0
  /** Seconds you have ridden with the stand down. Undefined: it is up. */
  stand: number | undefined
  beeped = false
  /** Where each gift fell off, for whoever finds it. */
  readonly lostIn = new Map<GiftId, PlaceId>()
  phase: Phase = 'pack'
  gas = false
  /** Hours since midnight on the 26th. */
  clock = hourAt(0)
  /** Seconds until the year ends, on the road. Less than nothing: it has ended without you. */
  left: number
  /** And how many there were when you set off. */
  readonly budget: number
  readonly years: number
  /** The red envelopes you have caught, by their number on the road, and the melons nobody can sell any more. */
  readonly caught = new Set<number>()
  readonly splat = new Set<Hazard>()
  /** Both wheels are off the road, and since when. */
  air = 0
  private legs = 0
  private wish = 0
  private fall = 0
  private flew = false
  /** You have stopped to look. For so long, the year stands still as well. */
  looks = false
  /** The animals have heard your horn. */
  private hurried = false
  private ridden = 0
  helper: Helper | undefined
  packed: Pose | undefined
  arrived: Pose | undefined
  events: TripEvent[] = []

  private readonly rearJoint: WheelJoint
  private readonly frontJoint: WheelJoint
  private readonly chance: Rng
  private readonly fallen: Gift[] = []
  private readonly owners = new Map<Body, Gift>()
  private readonly grounded = new Set<Gift>()
  private helps = 0
  /** Seconds since something last fell off. */
  calm = 0
  /** Seconds you have been standing. */
  private waited = 0
  /** The next obstacle, how fast you have gone since it began, whether it has cost you anything, and how many you have taken gently since the last loss. */
  private ahead = 0
  private fastest = 0
  private cost = false
  row = 0
  /** The most in a row on this trip. */
  longest = 0
  /** A ride that has been picked up stays just as it was put down until somebody touches it. */
  private asleep = false
  private load = 0
  /** Seconds until the brakes may be heard again. */
  private hush = 0
  private pull = 0
  /** Seconds this press has lasted, and since the last one that was more than a tap. */
  private press = 0
  private taps = 0
  private dig = 0

  constructor(seed: number, { first = false, known = false, halt, years = halt?.years ?? 1, road = buildRoad(seed, years) }: Past = {}) {
    this.seed = seed
    this.years = years
    this.budget = this.left = budgetOf(road, years)
    this.known = known
    this.helmet = known ? 'goat' : undefined
    this.stand = first ? 0 : undefined
    this.road = road
    this.meetings = plan(road)
    this.queue = giftQueue(seed)
    this.chance = rng(seed ^ 0x2f6e2b1)
    this.crossings = this.road.hazards
      .filter((h) => CROSSING_SECONDS[h.kind])
      .map((hazard) => ({ hazard, progress: 0 }))
    this.world = new World({ gravity: new Vec2(0, -10) })

    const ground = this.world.createBody()
    ground.createFixture({
      shape: new Chain(this.road.points.map(([x, y]) => new Vec2(x, y))),
      friction: 0.95,
      filterCategoryBits: GROUND,
      filterMaskBits: 0xffff,
    })

    const y0 = this.road.y(0) + WHEEL
    this.chassis = this.world.createBody({ type: 'dynamic', position: new Vec2(0, y0), angularDamping: 0.4 })
    const part = (shape: Shape, mass: number, area: number, friction = 0.6): void => {
      this.chassis.createFixture({ shape, density: mass / area, friction, filterCategoryBits: BIKE, filterMaskBits: GIFT })
    }
    const block = (hx: number, hy: number, x: number, y: number, mass: number, friction = 0.6): void =>
      part(new Box(hx, hy, new Vec2(x, y)), mass, 4 * hx * hy, friction)
    const rackHalf = (RACK.front - RACK.back) / 2
    block(0.36, 0.15, 0, 0.05, 52)
    block(rackHalf, 0.03, RACK.back + rackHalf, RACK.top - 0.03, 9, 0.85)
    block(0.02, 0.05, RACK.back, RACK.top + 0.05, 1)
    block(0.24, 0.05, 0.14, 0.5, 5)
    const outline = (pts: [number, number][], mass: number, area: number): void =>
      part(new Polygon(pts.map(([x, y]) => new Vec2(x, y))), mass, area)
    // The rider: body, arms to the handlebar, helmet. Things do land on the helmet.
    outline([[-0.08, 0.55], [0.22, 0.55], [0.3, 1.12], [0.02, 1.16]], 38, 0.17)
    outline([[0.26, 0.96], [0.56, 0.72], [0.58, 0.78], [0.28, 1.06]], 5, 0.03)
    part(new Circle(new Vec2(0.18, 1.35), 0.17), 6, 0.09, 0.8)
    outline([[0.38, 0], [0.48, 0], [0.62, 0.72], [0.52, 0.74]], 8, 0.075)
    // The front basket, just big enough for a tin of biscuits or a melon.
    block(BASKET.half, 0.015, BASKET.x, BASKET.y, 1)
    block(0.015, BASKET.wall / 2, BASKET.x - BASKET.half, BASKET.y + BASKET.wall / 2, 0.5)
    block(0.015, BASKET.wall / 2, BASKET.x + BASKET.half, BASKET.y + BASKET.wall / 2, 0.5)

    const wheel = (x: number): [Body, WheelJoint] => {
      const body = this.world.createBody({ type: 'dynamic', position: new Vec2(x, y0) })
      body.createFixture({ shape: new Circle(WHEEL), density: 34, friction: 1.1, filterCategoryBits: BIKE, filterMaskBits: GROUND })
      const joint = this.world.createJoint(
        new WheelJoint(
          { enableMotor: true, motorSpeed: 0, maxMotorTorque: 0, frequencyHz: FEEL.suspension, dampingRatio: FEEL.shock },
          this.chassis, body, body.getPosition(), new Vec2(0, 1),
        ),
      )!
      return [body, joint]
    }
    ;[this.rear, this.rearJoint] = wheel(-AXLE)
    ;[this.front, this.frontJoint] = wheel(AXLE)

    this.world.on('begin-contact', (contact) => {
      const a = contact.getFixtureA().getBody()
      const b = contact.getFixtureB().getBody()
      const gift = this.owners.get(a) ?? this.owners.get(b)
      if (gift && (a === ground || b === ground)) this.grounded.add(gift)
    })
    this.world.on('post-solve', (contact, impulse) => {
      const force = Math.max(...impulse.normalImpulses)
      if (force < 6) return
      const gift = this.owners.get(contact.getFixtureA().getBody()) ?? this.owners.get(contact.getFixtureB().getBody())
      if (gift) this.events.push({ kind: 'thud', force, id: gift.id })
    })
    if (halt) this.goOn(halt)
    this.weigh()
  }

  /** The ride as it is now, for whoever has to put it down. Only while nothing is going on that nobody could walk back into. */
  halt(): Halt | undefined {
    const { x, clock, left, row, years, helmet, board, measured, beeped, helps, packed } = this
    if (this.phase !== 'ride' || !packed || this.stand !== undefined || this.helper || x > LENGTH - 48) return undefined
    if (this.crossings.some((c) => c.progress > 0 && c.progress < 1)) return undefined
    const { who = undefined } = this.meetings.find((m) => m.state === 'on' && m.who !== 'friend' && m.beat !== 'gone' && m.beat !== 'quiet') ?? {}
    if (who) return undefined
    const { angle, rear, front } = this.pose()
    return {
      x, clock, left, row, years, caught: [...this.caught], helmet, board, measured, beeped, helps, packed,
      stands: { up: this.chassis.getPosition().y - this.road.y(x), angle, rear, front },
      // One that has come back is there twice: as what fell off, and as what has been handed to you.
      gifts: this.gifts.filter((g, i) => !this.gifts.slice(i + 1).some((later) => later.id === g.id)).map((g) => {
        const { id } = g
        if (g.state !== 'held' || g.gone) return { id, ...(this.lostIn.has(id) && { lost: this.lostIn.get(id)! }) }
        const at = this.chassis.getLocalPoint(g.body.getPosition())
        const now = { x: at.x, y: at.y, angle: g.body.getAngle() - this.chassis.getAngle() }
        return { id, at: now, tied: { ...(g.tied ?? now) } }
      }),
      crossed: this.crossings.map((c) => c.progress),
      meetings: this.meetings.map(({ state, t, since, beat, script, at, v, lane }) => ({ state, t, since, beat, script, at, v, lane })),
    }
  }

  /** On the road again, standing, with everything tied on as it was. */
  private goOn(h: Halt): void {
    const whole = h.meetings.every((m) => Array.isArray(m.script) && [m.t, m.since, m.at, m.v, m.lane].every(Number.isFinite))
    if (!(h.x > 0 && h.x < LENGTH) || !Number.isFinite(h.left) || !Array.isArray(h.caught) || !h.packed?.gifts || !whole || h.meetings.length !== this.meetings.length || h.crossed.length !== this.crossings.length) throw new Error('put down on another road')
    this.phase = 'ride'
    this.stand = undefined
    this.ridden = 3
    this.asleep = true
    this.queue.length = 0
    for (const i of h.caught) this.caught.add(i)
    Object.assign(this, { clock: h.clock, left: h.left, row: h.row, helmet: h.helmet, board: h.board, measured: h.measured, beeped: h.beeped, helps: h.helps, packed: h.packed })
    h.meetings.forEach((m, i) => Object.assign(this.meetings[i]!, m))
    this.crossings.forEach((c, i) => (c.progress = h.crossed[i]!))
    this.ahead = this.road.hazards.findIndex((z) => z.x + EDGE[z.kind] + AXLE > h.x)
    const { up, angle, rear, front } = h.stands
    const y = this.road.y(h.x) + up
    this.chassis.setTransform(new Vec2(h.x, y), angle)
    this.rear.setTransform(new Vec2(this.chassis.getWorldPoint(new Vec2(-AXLE, 0)).x, y + rear), 0)
    this.front.setTransform(new Vec2(this.chassis.getWorldPoint(new Vec2(AXLE, 0)).x, y + front), 0)
    for (const { id, at, tied = at, lost } of h.gifts) {
      const g = this.place(id, at ? this.chassis.getWorldPoint(new Vec2(at.x, at.y)) : new Vec2(h.x - 40, 50), at ? angle + at.angle : 0, at ? 'held' : lost ? 'lost' : 'left')
      // A body made anew counts its turns from nothing, and a cord that still counted them would spin it right round.
      if (at) g.tied = { ...tied!, angle: tied!.angle - at.angle + g.body.getAngle() - this.chassis.getAngle() }
      else {
        g.gone = g.landed = true
        this.world.destroyBody(g.body)
        if (lost) {
          this.lostIn.set(id, lost)
          this.fallen.push(g)
        }
      }
    }
  }

  get x(): number {
    return this.chassis.getPosition().x
  }

  get speed(): number {
    return this.chassis.getLinearVelocity().x
  }

  /** The gift waiting to be dropped, if any are left on the pavement. */
  get next(): GiftId | undefined {
    return this.phase === 'pack' ? this.queue[0] : undefined
  }

  /** Gifts sitting on the bike right now. */
  get aboard(): Gift[] {
    return this.gifts.filter((g) => g.state === 'held' && !g.gone)
  }

  /** The highest thing under a gift `w` metres wide, centred on x. */
  surface(x: number, w: number): number {
    let top = this.road.y(x)
    for (let i = 0; i <= 8; i++) {
      const px = x - w / 2 + (w * i) / 8
      let hit = -Infinity
      this.world.rayCast(new Vec2(px, 40), new Vec2(px, -2), (fixture, point, _normal, fraction) => {
        if (fixture.getFilterCategoryBits() === LOST) return -1
        hit = point.y
        return fraction
      })
      top = Math.max(top, hit)
    }
    return top
  }

  /** Drop the next gift at x, turned by a number of quarter turns. `sure`: with both hands, and tied on at once. */
  drop(x: number, turns = 0, sure = false): Gift | undefined {
    const id = this.next
    if (!id) return undefined
    this.queue.shift()
    const { w, h } = GIFTS[id]
    const [across, up] = turns % 2 ? [h, w] : [w, h]
    const [top, angle] = [this.surface(x, across), (turns * Math.PI) / 2]
    const gift = this.place(id, new Vec2(x, top + up / 2 + 0.12), angle, 'loose')
    if (sure) gift.sure = { ...this.chassis.getLocalPoint(new Vec2(x, top + up / 2 - 0.005)), angle: angle - this.chassis.getAngle() }
    return gift
  }

  go(): void {
    if (this.phase !== 'pack') return
    this.phase = 'ride'
    for (const g of this.gifts)
      if (g.state === 'loose') this.isAboard(g) ? this.knot(g) : this.setState(g, 'left')
    this.packed = this.pose()
    this.weigh()
    this.events.push({ kind: 'go' })
  }

  step(): void {
    if (this.asleep && !this.gas) return
    this.asleep = false
    const slope = this.road.slope(this.x)
    if (this.phase === 'ride') {
      this.ridden += DT
      this.tick()
      this.scrape()
      this.cross()
      this.meet()
      this.help()
      this.judge()
      this.fly()
      this.catch()
    }
    this.drive(slope)
    this.tie()
    this.balance(slope)
    this.world.step(DT, 8, 4)
    this.sweep()
    if (this.phase === 'ride' && this.x > PORCH - 0.4 && Math.abs(this.speed) < 0.15) {
      this.phase = 'home'
      this.arrived = this.pose()
      if (this.left > 0) this.clock = Math.max(MIDNIGHT - 4.4, MIDNIGHT - 0.02 - this.left * WORTH)
      this.events.push({ kind: 'home' })
    }
  }

  /** The year runs out while you ride. It waits while somebody talks to you, because then there is nothing you could do about it. */
  private tick(): void {
    if (this.still || this.looks) return
    const before = this.left
    this.left -= DT
    for (const at of [60, 30, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) if (before > at && this.left <= at) this.events.push({ kind: 'hurry', left: at })
    if (this.left > 0) this.clock = Math.max(this.clock, Math.min(MIDNIGHT - 0.05, hourAt(this.x)))
    else {
      if (before > 0) this.events.push({ kind: 'midnight' })
      // Ever more slowly: they wait up for you, and it will not get light before you are there.
      this.clock = MIDNIGHT + 4.6 * (1 - Math.exp((this.left * WORTH) / 4.6))
    }
  }

  private get still(): boolean {
    return this.meetings.some((m) => m.state === 'on' && ((m.who === 'police' && m.beat !== 'gone') || (m.who === 'dad' && m.beat !== 'sit') || listens(m, this.x)))
  }

  /** How high the lower of the two wheels is above the road, in metres. */
  private get height(): number {
    return Math.min(...[this.rear, this.front].map((w) => w.getPosition().y - WHEEL - this.road.y(w.getPosition().x)))
  }

  /** Up, with everything that is tied on. Over a hole it saves you from slowing down, if you come down behind it. */
  hop(): boolean {
    if (this.phase !== 'ride' || this.asleep || this.stand !== undefined || this.blocked || this.x > LENGTH - 24) return false
    if (this.air || this.legs > 0 || this.height > 0.12) {
      this.wish = EARLY
      return false
    }
    this.legs = REST
    this.wish = 0
    this.air = DT
    this.fall = 0
    for (const body of [this.chassis, this.rear, this.front, ...this.aboard.map((g) => g.body)]) {
      const v = body.getLinearVelocity()
      body.setLinearVelocity(new Vec2(v.x, Math.max(0, v.y) + HOP))
    }
    this.chassis.setAngularVelocity(this.chassis.getAngularVelocity() * 0.3)
    this.events.push({ kind: 'hop' })
    return true
  }

  private fly(): void {
    this.legs = Math.max(0, this.legs - DT)
    if (this.wish > 0) {
      const left = this.wish - DT
      if (!this.hop()) this.wish = left
    }
    if (!this.air) return
    this.air += DT
    this.fall = Math.max(this.fall, -this.chassis.getLinearVelocity().y)
    if (this.air < 0.12 || this.height > 0.05) return
    this.air = 0
    this.events.push({ kind: 'down', hard: this.fall })
  }

  /** Red envelopes hang over the road. Low ones belong to whoever comes by, high ones to whoever hops. */
  private catch(): void {
    const { envelopes } = this.road
    const [x, up] = [this.x + 0.15, REACH + Math.max(0, this.chassis.getPosition().y - this.road.y(this.x) - WHEEL)]
    for (const [i, e] of envelopes.entries()) {
      if (e.x < x - 0.55) continue
      if (e.x > x + 0.55) break
      if (e.up > up || this.caught.has(i)) continue
      this.caught.add(i)
      const whole = isWhole(envelopes, i, this.caught)
      if (whole && this.left > 0) this.left += EXTRA
      this.events.push({ kind: 'envelope', x: e.x, y: this.road.y(e.x) + e.up, count: this.caught.size, whole })
    }
  }

  /** Animals are on the road in front of you, and the horn would help. */
  get flock(): boolean {
    return this.phase === 'ride' && this.crossings.some((c) => c.progress > 0 && c.progress < 1 && c.hazard.x > this.x)
  }

  /** The horn. The house only needs to hear it once, but ducks can be told again and again. */
  beep(): void {
    this.asleep = false
    if (this.flock) this.hurried = true
    if (this.beeped || this.phase !== 'ride' || this.x < EARSHOT[0]) return
    this.beeped = true
    this.events.push({ kind: 'beep' })
  }

  /** You tap while somebody is talking: on with it. */
  hurry(): void {
    for (const m of this.meetings) hurry(m)
  }

  /** Read and clear what has happened since the last call. */
  drain(): TripEvent[] {
    const out = this.events
    this.events = []
    return out
  }

  private place(id: GiftId, at: Vec2, angle: number, state: GiftState, velocity = new Vec2(0, 0)): Gift {
    const spec = GIFTS[id]
    const body = this.world.createBody({ type: 'dynamic', position: at, angle, linearVelocity: velocity, angularDamping: 0.6 })
    for (const p of spec.parts) {
      let shape: Shape
      let area: number
      if (p.box) {
        const [hx, hy, x = 0, y = 0] = p.box
        shape = new Box(hx, hy, new Vec2(x, y))
        area = 4 * hx * hy
      } else if (p.ball) {
        const [r, x = 0, y = 0] = p.ball
        shape = new Circle(new Vec2(x, y), r)
        area = Math.PI * r * r
      } else {
        const pts = p.poly!
        shape = new Polygon(pts.map(([x, y]) => new Vec2(x, y)))
        area = pts.reduce((sum, [x, y], i) => {
          const [x2, y2] = pts[(i + 1) % pts.length]!
          return sum + (x * y2 - x2 * y) / 2
        }, 0)
      }
      body.createFixture({
        shape, density: (spec.mass * p.share) / area, friction: spec.grip, restitution: spec.bounce,
        filterCategoryBits: GIFT, filterMaskBits: GROUND | BIKE | GIFT,
      })
    }
    const gift: Gift = { id, body, state, gone: false, landed: false, tied: undefined, age: 0 }
    this.owners.set(body, gift)
    this.gifts.push(gift)
    return gift
  }

  private isAboard(g: Gift): boolean {
    if (this.grounded.has(g)) return false
    const p = this.chassis.getLocalPoint(g.body.getPosition())
    return p.x > RACK.back - 0.5 && p.x < 1.35 && p.y > 0.35
  }

  private setState(g: Gift, state: GiftState): void {
    if (g.state === state) return
    g.state = state
    if (state !== 'lost' && state !== 'left') return
    for (let f = g.body.getFixtureList(); f; f = f.getNext())
      f.setFilterData({ groupIndex: 0, categoryBits: LOST, maskBits: GROUND | LOST })
    const { x, y } = g.body.getPosition()
    this.events.push({ kind: state, id: g.id, x, y })
  }

  private weigh(): void {
    this.load = this.chassis.getMass() + this.rear.getMass() * 2
    for (const g of this.gifts) if (g.state === 'held') this.load += g.body.getMass()
  }

  /** The oldest shout on any Vietnamese street: your stand is down. Let go once, and your foot flicks it up. */
  private scrape(): void {
    if (this.stand === undefined) return
    const before = this.stand
    if (this.speed > 0.4) this.stand += DT
    SHOUTS.forEach((at, shout) => {
      if (before < at && this.stand! >= at) this.events.push({ kind: 'stand', shout })
    })
    if ((this.stand < SHOUTS[0]! + 0.5 || this.gas || this.pull) && this.x < MANHOLE) return
    this.stand = undefined
    this.events.push({ kind: 'clack' })
  }

  /** The whole of one obstacle, from the front wheel on its near edge until both are down again behind it. */
  private judge(): void {
    const { hazards } = this.road
    // Nobody rides over animals.
    while (hazards[this.ahead]?.safe === 0) this.ahead++
    const h = hazards[this.ahead]
    if (!h) return
    const half = EDGE[h.kind] + AXLE
    if (this.x < h.x - half) this.cost = false
    else if (this.x < h.x + half) {
      this.fastest = Math.max(this.fastest, this.speed)
      if (this.air && Math.abs(this.x - h.x) < 0.9) this.flew = true
      if (h.kind === 'melons' && !this.air && !this.splat.has(h) && this.x + AXLE > h.x - 0.4) {
        this.splat.add(h)
        this.events.push({ kind: 'splat', x: h.x, y: this.road.y(h.x) })
      }
    } else {
      // Nobody gets applause for squashing somebody's melons, however gently.
      const clean = this.flew || (this.fastest <= h.safe + 0.6 && h.kind !== 'melons')
      if (!this.cost && this.fastest && clean) {
        this.longest = Math.max(this.longest, ++this.row)
        this.events.push({ kind: 'smooth', row: this.row, over: this.flew })
      }
      else if (h.kind !== 'planks') this.row = 0
      this.fastest = 0
      this.flew = false
      this.ahead++
    }
  }

  /** Animals set off when you are close, and take their time. */
  private cross(): void {
    for (const c of this.crossings) {
      if (c.progress >= 1) continue
      if (c.progress === 0) {
        if (c.hazard.x - this.x > 15.5) continue
        this.events.push({ kind: 'crossing', hazard: c.hazard })
      }
      const was = c.progress
      c.progress = Math.min(1, was + (DT * (this.hurried ? 2.1 : 1)) / CROSSING_SECONDS[c.hazard.kind]!)
      if (c.progress >= 1) this.hurried = false
      const looks = (LAMB.comes + LAMB.runs) / LAMB.all
      if (c.hazard.kind === 'sheep' && was < looks && c.progress >= looks) this.events.push({ kind: 'lamb' })
    }
  }

  get dad(): Meeting {
    return this.meetings.at(-1)!
  }

  /** Whoever is on the road with you. */
  private meet(): void {
    // Whoever does not touch the horn sounds it anyway, at the last moment. A promise is a promise.
    if (this.x > EARSHOT[1]) this.beep()
    const officer = this.meetings.find((m) => m.who === 'police')!
    const sister = this.meetings.find((m) => m.who === 'ninja' && m.look === 1)
    // Friends ride ahead while somebody else needs the road beside you.
    const busy = officer.state === 'on' && (officer.beat !== 'gone' || officer.since < 9) ? 15 : sister?.state === 'on' ? 14 : BEARS.some((b) => this.x > b.x && this.x < b.x + 58) ? 11 : 0
    for (const m of this.meetings) {
      if (m.state === 'over') {
        if (ridingOff(m)) ridesOff(m, DT)
        continue
      }
      if (m.state === 'to come') {
        if (this.x < m.x - (m.who === 'police' ? 15.5 : 0)) continue
        m.state = 'on'
      }
      if (meet(m, this, DT, busy)) {
        this.events.push({ kind: 'meeting', meeting: m, beat: m.beat })
        if (m.who === 'police' && m.beat === 'measure') this.measured = this.top() - this.road.y(this.x)
        if (m.who === 'police' && (m.beat === 'helmet' || m.beat === 'gone')) this.helmet ??= this.aboard.some((g) => g.id === 'goat') ? 'goat' : 'dog'
        if (m.who === 'police' && m.beat === 'board') this.board = true
        if (m.who === 'police' && this.known && m.beat === 'salute') this.board = this.measured > LEGAL
      }
      const wind = gust(m)
      if (wind) this.blow(wind * clamp(0.25 + this.speed / 9, 0, 1))
    }
  }

  /** The highest point of the load. */
  private top(): number {
    return this.aboard.reduce((most, g) => Math.max(most, this.peak(g).y), this.chassis.getPosition().y + 1.52)
  }

  /** The highest point of one gift. */
  private peak(g: Gift): Vec2 {
    const { w, h } = GIFTS[g.id]
    return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([u, v]) => g.body.getWorldPoint(new Vec2(u! * w, v! * h))).reduce((a, b) => (b.y > a.y ? b : a))
  }

  /** Wind on the load: the higher up, the more of it. */
  private blow(wind: number): void {
    for (const g of this.aboard) {
      const up = clamp((g.body.getPosition().y - this.chassis.getPosition().y - 0.5) / 1.4, 0.15, 1.3)
      g.body.applyForceToCenter(new Vec2(g.body.getMass() * wind * FEEL.wind * up, 0), true)
    }
    this.chassis.applyForceToCenter(new Vec2(this.chassis.getMass() * wind * 0.8, 0), true)
  }

  /**
   * Something is on the road right in front. The rider brakes by themselves then, late and hard, but always in time: the faster you are,
   * the sooner. Nobody is ever run over in this game.
   */
  get blocked(): boolean {
    return this.brakes() !== undefined
  }

  /** How hard they have to brake for it, in metres a second squared, or nothing if the road is clear. */
  private brakes(): number | undefined {
    let hard: number | undefined
    const stop = (x: number, speed: number, more = 0): void => {
      const gap = x - this.x
      if (gap <= 0 || gap > 2.4 + more + speed ** 2 / (2 * BRAKE * 0.92)) return
      hard = Math.max(hard ?? 0, speed ** 2 / (2 * Math.max(0.2, gap - 1.5 - more)))
    }
    const speed = Math.max(0, this.speed)
    for (const c of this.crossings) if (c.progress < 1) stop(c.hazard.x, speed, 0.6)
    for (const m of this.meetings) {
      if (m.state !== 'on') continue
      if (m.who === 'police' && m.beat !== 'go' && m.beat !== 'gone') stop(m.x, speed, 0.5)
      if (listens(m, this.x)) stop(HOUSE_X + 3.1, speed)
      // Whoever rides in front needs only as much room as the difference in speed.
      if (m.who === 'ninja' && (m.beat === 'brake' || m.beat === 'turns') && m.lane > -0.55) stop(m.at, Math.max(0, speed - m.v), 0.6)
    }
    return hard
  }

  /** As fast as one goes here. They let go before it gets dark, and not all at once. */
  private get most(): number {
    const [from, , pace] = SLOW.find(([, to]) => this.x < to) ?? [Infinity, Infinity, MAX_SPEED]
    return Math.min(MAX_SPEED + Math.min(MOST, this.row * FLOW), Math.sqrt(pace ** 2 + 2 * 2.4 * Math.max(0, from - this.x)))
  }

  private drive(slope: number): void {
    const climb = this.load * 10 * Math.sin(slope) * WHEEL
    const set = (speed: number, torque: number, both = false): void => {
      this.rearJoint.setMotorSpeed(-speed / WHEEL)
      this.rearJoint.setMaxMotorTorque(Math.max(20, both ? torque / 2 : torque))
      this.frontJoint.setMotorSpeed(both ? -speed / WHEEL : 0)
      this.frontJoint.setMaxMotorTorque(both ? Math.max(10, torque / 2) : 0)
    }
    if (this.phase !== 'ride') return set(0, 1200, true)
    // At the gate the ride is over. Dad pushes you the rest of the way.
    const left = GATE_STOP - this.x
    if (this.dad.beat === 'push') {
      const more = PORCH - this.x
      return set(more < 0.15 ? 0 : clamp(Math.sqrt(Math.max(0, 2.6 * (more - 0.1))), 0.5, 2), 2.6 * this.load * WHEEL + Math.abs(climb), more < 0.15)
    }
    if (left < 12) return set(left < 0.35 ? 0 : clamp(Math.sqrt(Math.max(0, 3.4 * (left - 0.3))), 0.7, MAX_SPEED), 3.4 * this.load * WHEEL + Math.abs(climb), left < 0.35)
    this.hush = Math.max(0, this.hush - DT)
    const hard = this.brakes()
    if (hard !== undefined) {
      if (!this.hush && this.speed > 3) this.events.push({ kind: 'screech' })
      this.hush = 2.5
      // With a tower on the back a wheel leaves the road, and half the brake with it. Two feet on the ground do the rest.
      const feet = Math.min(13, hard) - BRAKE * 0.55
      if (feet > 0 && this.speed > 0.3) this.chassis.applyForceToCenter(new Vec2(-feet * this.load, 0), true)
      return set(0, BRAKE * this.load * WHEEL + Math.abs(climb), true)
    }
    // With both wheels in the air there is nothing to push against.
    if (this.air) return set(Math.max(0, this.speed), 0)
    // Some people tap and never hold. A tap goes on pulling for a moment, less and less the faster you are, and longer for somebody who
    // has done nothing else for a while.
    this.press = this.gas ? this.press + DT : 0
    this.taps = this.press > 0.8 ? 0 : this.taps + DT
    const [long, fast] = this.taps > 6 ? [1.25, 6.8] : [TAP, 3.4]
    this.pull = this.gas ? long * clamp(1 - this.speed / fast, 0, 1) : Math.max(0, this.pull - DT)
    if (this.gas || this.pull) {
      // Ease away from a standstill, so the load is not left behind. In a rut, push harder until it moves.
      this.dig = this.speed < 0.7 ? Math.min(3, this.dig + DT) : Math.max(0, this.dig - DT * 2)
      const push = PULL * (clamp(0.3 + this.speed / 3.5, 0.3, 1) + Math.min(1.6, this.dig))
      // A wheel with a washing machine behind it and a melon in front only spins. Then two feet help, more and more.
      const feet = Math.max(0, this.dig - 0.9) * 5 * this.load
      if (feet) this.chassis.applyForceToCenter(new Vec2(Math.cos(slope) * feet, Math.sin(slope) * feet), true)
      return set(this.stand === undefined ? this.most : SCRAPING, push * this.load * WHEEL + (this.speed < 1.5 ? Math.max(0, climb) : climb))
    }
    this.dig = 0
    // Nearly stopped: both brakes, or the bike would roll back down the hill.
    if (this.speed < 0.6) return set(0, COAST * this.load * WHEEL + Math.abs(climb), true)
    set(0, COAST * this.load * WHEEL - climb)
  }

  /** Throw a cord over a gift, right where it is. */
  private knot(g: Gift): void {
    const p = this.chassis.getLocalPoint(g.body.getPosition())
    g.tied = { x: p.x, y: p.y, angle: g.body.getAngle() - this.chassis.getAngle() }
    this.setState(g, 'held')
  }

  /** Something underneath carries it. */
  private rests(g: Gift): boolean {
    for (let e = g.body.getContactList(); e; e = e.next ?? null) {
      if (!e.contact.isTouching()) continue
      const up = e.contact.getWorldManifold(null)!.normal.y
      if ((e.contact.getFixtureA().getBody() === g.body ? -up : up) > 0.3) return true
    }
    return false
  }

  /** The cords pull each gift back to its place, and pull on the bike just as hard. */
  private tie(): void {
    const c = this.chassis
    for (const g of this.gifts) {
      if (g.state !== 'held' || !g.tied || g.gone) continue
      const at = g.body.getPosition()
      const p = c.getLocalPoint(at)
      const drift = c.getLocalVector(Vec2.sub(g.body.getLinearVelocity(), c.getLinearVelocityFromWorldPoint(at)))
      const dx = g.tied.x - p.x
      const dy = g.tied.y - p.y
      let ax = FEEL.spring * dx - FEEL.damp * drift.x
      // A cord holds things in and down, never up. With nothing underneath, a gift sinks onto whatever comes next.
      let ay = FEEL.spring * Math.min(0, dy) - FEEL.damp * drift.y - FEEL.press
      if (dy > 0) g.tied.y = p.y
      const strain = Math.hypot(ax, ay)
      if (strain > FEEL.hold) {
        ax *= FEEL.hold / strain
        ay *= FEEL.hold / strain
      }
      const m = g.body.getMass()
      const force = c.getWorldVector(new Vec2(ax * m, ay * m))
      g.body.applyForceToCenter(force, true)
      const anchor = new Vec2(p.x > 0.55 ? BASKET.x : clamp(p.x, RACK.back, RACK.front), p.x > 0.55 ? BASKET.y : RACK.top)
      c.applyForce(new Vec2(-force.x, -force.y), c.getWorldPoint(anchor), true)

      const twist = g.tied.angle - (g.body.getAngle() - c.getAngle())
      const spin = g.body.getAngularVelocity() - c.getAngularVelocity()
      g.body.applyTorque(g.body.getInertia() * clamp(FEEL.turn * twist - FEEL.turnDamp * spin, -40, 40), true)

      if (Math.hypot(dx, dy) > FEEL.slack || Math.abs(twist) > 0.25) {
        g.tied.x -= dx * FEEL.creep * DT
        g.tied.y -= dy * FEEL.creep * DT
        g.tied.angle -= twist * FEEL.creep * DT
      }
    }
  }

  /** The rider's legs. They allow a good wheelie, never a somersault. */
  private balance(slope: number): void {
    const lean = this.chassis.getAngle() - slope
    const spin = this.chassis.getAngularVelocity()
    // On its stand the bike is held firm; the legs take over during the first two seconds.
    const legs = this.phase === 'pack' ? 0 : clamp(this.ridden / 2, 0, 1)
    const over = Math.sign(lean) * Math.max(0, Math.abs(lean) - 0.01 - 0.05 * legs)
    this.chassis.applyTorque(-(14000 - 7500 * legs) * over - (600 - 380 * legs) * spin, true)
  }

  private sweep(): void {
    let changed = false
    for (const g of this.gifts) {
      if (g.gone) continue
      g.age += DT
      if ((g.state === 'lost' || g.state === 'left') && !g.landed && this.grounded.has(g)) {
        g.landed = true
        const { x, y } = g.body.getPosition()
        this.events.push({ kind: 'landed', id: g.id, x, y })
      }
      if (this.phase === 'pack') {
        if (g.state === 'left') continue
        if (this.grounded.has(g)) this.setState(g, 'left')
        else if (g.state === 'loose' && g.sure && g.age > 0.17) {
          this.setState(g, 'held')
          g.tied = { ...g.sure }
          this.events.push({ kind: 'tied', id: g.id })
          changed = true
        } else if (g.state === 'loose' && g.age > 0.45 && g.body.getLinearVelocity().length() < 0.25 && this.isAboard(g) && this.rests(g)) {
          this.knot(g)
          this.events.push({ kind: 'tied', id: g.id })
          changed = true
        }
        continue
      }
      if (g.state === 'held') {
        const p = this.chassis.getLocalPoint(g.body.getPosition())
        const thrown = g.tied && Math.hypot(g.tied.x - p.x, g.tied.y - p.y) > FEEL.slip
        const slipped = thrown || this.grounded.has(g) || p.y < 0.12 || (p.x < RACK.back && p.y < RACK.top - 0.12)
        if (!slipped) continue
        this.setState(g, 'lost')
        this.lostIn.set(g.id, placeAt(this.x).id)
        this.fallen.push(g)
        this.calm = 0
        this.cost = true
        this.row = 0
        changed = true
      } else if (this.x - g.body.getPosition().x > 18) {
        g.gone = true
        this.world.destroyBody(g.body)
      }
    }
    if (changed) this.weigh()
  }

  /**
   * Something of yours is still lying on the road, and somebody would bring it if you waited here. In the cave and at the empty gate nobody
   * shouts, and in the village it is your sister who finds things.
   */
  get owes(): boolean {
    return !!this.fallen.length && this.x <= LENGTH - 60 && !(this.x > QUIET[0] && this.x < QUIET[1])
  }

  /** The same, and nobody else needs the road beside you just now. */
  get owed(): boolean {
    return this.owes && !this.meetings.some((m) => m.state === 'on' && (m.who === 'police' ? m.beat !== 'gone' : m.who === 'ninja' || m.who === 'coach' || m.who === 'house'))
  }

  /** From now on nobody catches you up unless you wait for them. */
  get alone(): boolean {
    return this.helps >= 2
  }

  /** Nothing on the road for a while that needs both hands. */
  get clear(): boolean {
    return !this.road.hazards.some((h) => h.x > this.x - 3 && h.x < this.x + 24)
  }

  /**
   * "Hey! You dropped this!" Strangers on Vietnamese roads do catch you up. Twice on the way they do it by themselves, the first time for
   * certain. After that they need you to stop: whoever waits gets everything back, one thing after another. It only costs them the time.
   */
  private help(): void {
    this.calm += DT
    this.waited = this.speed < 0.3 && !this.gas ? this.waited + DT : 0
    const h = this.helper
    if (!h) {
      if (!this.owed) return
      const asked = this.waited >= 1 && this.calm >= 1 && !this.blocked
      if (!asked) {
        if (this.helps >= 2 || this.calm < 2 || this.speed < 3 || !this.clear) return
        if (this.helps && this.chance() > DT * 0.9) return
        this.helps++
      }
      const g = this.fallen.splice(asked ? 0 : Math.floor(this.chance() * this.fallen.length), 1)[0]!
      this.helper = { id: g.id, t: 0, ahead: -9, tossed: false, lying: g }
      this.events.push({ kind: 'helper', id: g.id, asked })
      return
    }
    h.t += DT
    const ease = (t: number): number => t * t * (3 - 2 * t)
    h.ahead = h.t < 2.2 ? -9 + 8.4 * ease(h.t / 2.2) : h.t < 3 ? -0.6 : -0.6 + 3.2 * (h.t - 3) ** 2
    if (h.lying) {
      const at = h.lying.gone ? -Infinity : h.lying.body.getPosition().x
      // The goat has walked on, and stands behind your bike by then.
      if (at < this.x - 9 || h.t > 2.2 || (h.id === 'goat' ? h.t > 1.75 : at < this.x + h.ahead)) {
        if (!h.lying.gone) {
          h.lying.gone = true
          this.world.destroyBody(h.lying.body)
        }
        h.lying = undefined
      }
    }
    if (!h.tossed && h.t > 2.4) {
      h.tossed = true
      const { w, h: high } = GIFTS[h.id]
      const mid = this.chassis.getWorldPoint(new Vec2((RACK.back + RACK.front) / 2, RACK.top))
      const at = new Vec2(mid.x, this.surface(mid.x, w) + high / 2 + 0.1)
      this.knot(this.place(h.id, at, this.chassis.getAngle(), 'loose', this.chassis.getLinearVelocityFromWorldPoint(at)))
      this.weigh()
      this.events.push({ kind: 'returned', id: h.id })
    }
    if (h.t > 5.2) this.helper = undefined
  }

  private pose(): Pose {
    const o = this.chassis.getPosition()
    return {
      angle: this.chassis.getAngle(),
      rear: this.rear.getPosition().y - o.y,
      front: this.front.getPosition().y - o.y,
      gifts: this.gifts
        .filter((g) => g.state === 'held' && !g.gone)
        .map((g) => {
          const p = g.body.getPosition()
          return { id: g.id, x: p.x - o.x, y: p.y - o.y, angle: g.body.getAngle() }
        }),
    }
  }
}
