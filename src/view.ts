import type { Sprites } from './art/sprites.ts'
import { put } from './art/sprites.ts'
import { LANDS } from './lands/index.ts'
import type { Show } from './lands/land.ts'
import { between, rgb, type Air, type Rgb } from './light.ts'
import { postsOf, tasty, type Post } from './scene.ts'
import { GIFTS, type GiftId } from './sim/gifts.ts'
import { DAD_X, EXIT, PORCH } from './sim/meetings.ts'
import { LENGTH, PLACES, type PlaceId } from './sim/road.ts'
import { AXLE, MAX_SPEED, MIDNIGHT, WHEEL, type Trip, type TripEvent } from './sim/trip.ts'
import type { Speaker } from './story.ts'
import { WORDS, tetDay, type Lang } from './text.ts'
import { C } from './art/ink.ts'
import { headlight } from './view/beam.ts'
import { Coat } from './view/coat.ts'
import { CompanyPainter } from './view/company.ts'
import { Landscape } from './view/landscape.ts'
import { LeavingPainter } from './view/leaving.ts'
import { LoadPainter, type Spot } from './view/load.ts'
import { Night } from './view/night.ts'
import { OfficersPainter } from './view/officers.ts'
import { PassersPainter } from './view/passers.ts'
import { LandPrints } from './view/prints.ts'
import { FAR_EDGE, RoadPainter } from './view/road.ts'
import { RoomPainter } from './view/room.ts'
import { Rolls, Stage, clamp, hash, mix, ridden, smooth } from './view/stage.ts'
import { StreetPainter } from './view/street.ts'
import { Treats } from './view/treats.ts'
import { Weather, type Box } from './view/weather.ts'
import { YardPainter, type ActorId } from './view/yard.ts'

/** What a gift says when it hits the road. */
const NOISE: Partial<Record<GiftId, string>> = {
  fridge: 'RẦM!', washer: 'RẦM!', suitcase: 'RẦM!', tv: 'CHOANG!', speaker: 'CHOANG!', goat: 'BE… E… E!', hens: 'QUÁC QUÁC!', fish: 'TÕM!', melon: 'BỤP!', soda: 'XÌIII!', cookies: 'KENG!',
}

type Frame = readonly [from: number, to: number, high: number]
/**
 * What the camera shows at home: from where to where, in metres from the end of the road, and how high, if the load need not fit in.
 * Lying down first, then upright: a phone in one hand is narrow, so it looks at one thing at a time.
 */
const SHOTS = {
  /** Mum's hands on your helmet. */
  helmet: [[0.6, 8.4, 0], [1.7, 5.7, 2.6]],
  /** Your sister, and whoever is under all that. */
  meet: [[2.3, 9.9, 0], [4.95, 9.25, 2.6]],
  /** Mum counts. */
  count: [[0.6, 8.4, 0], [1.6, 6.45, 0]],
  house: [[3.9, 11.7, 3.3], [4.9, 11.3, 2.6]],
  gran: [[3.9, 11.7, 3.3], [8, 12.1, 2.6]],
  page: [[3.9, 11.7, 3.3], [4.5, 8.5, 2.6]],
  bowl: [[3.9, 11.7, 3.3], [5.6, 9.6, 2.6]],
  /** Everybody, for the photograph. */
  whole: [[0.6, 11.2, 0], [1.5, 9.5, 0]],
  /** The tray on the mat, and one place that is still free. */
  table: [[3.1, 9.9, 3.2], [3.85, 8.15, 2.6]],
  /** And a little closer, now that nobody is missing. */
  sat: [[3.4, 9.6, 3], [4.7, 8.1, 2.5]],
  /** Something has turned up again. */
  found: [[0.6, 8.4, 0], [2.3, 7.1, 0]],
  /** An envelope that changes hands, and what Mum has to say in the end. */
  money: [[2.9, 10.9, 3.2], [5.3, 9.2, 2.6]],
  enough: [[2.9, 9.3, 3], [4.2, 7.9, 2.6]],
  /** The fifth morning: your sister and her boy, Mum ties, Mum comes with a hen, and then the road, for as long as there is somebody on it. */
  hug: [[-1.5, 9.5, 5.3], [2.7, 7.6, 5.4]],
  tie: [[-1.5, 9.5, 5.3], [0.6, 5.4, 5.4]],
  hen: [[-2.4, 9, 5.3], [-1.3, 4.9, 5.4]],
  away: [[-6, 12.2, 7], [-5.5, 5.2, 8]],
} as const satisfies Record<string, readonly [Frame, Frame]>
export type Shot = keyof typeof SHOTS
/** Somebody in a house at the roadside: the first, second or third `window` that lights up. */
export interface Caller { window: number }
/** The bare bulb under the eaves. */
const BULB = { x: LENGTH + 5, y: 2.5 }
/** Where the calendar hangs: beside the window, where Dad passes it by chance all day long. */
export const CALENDAR = LENGTH + 6.07
/** The colour of a house where they are waiting for you. */
const WARM = rgb('#ffecd2')

/** Draws a trip. Everything in the picture is a print: colour, then a black line. */
export class View {
  readonly stage: Stage
  readonly sprites: Sprites
  readonly prints: LandPrints
  readonly load: LoadPainter
  readonly yard: YardPainter
  readonly people: CompanyPainter
  readonly corner: StreetPainter
  readonly room: RoomPainter
  /** For the few words that belong to the picture. */
  lang: Lang = 'en'
  /** The page has changed size since the last picture. */
  stale = false
  /** How much of the top of the page to keep clear of the load, and of the bottom for the papers there while packing. */
  headroom = 58
  /** Where somebody's words are, if somebody is talking. */
  bubble: Box | undefined
  footroom = 218
  /** At the start there is only the room. */
  inside = false
  /** At home: what we look at, and how much of the page's right side a card takes. */
  private showing: Shot = 'helmet'
  /** From here to there, if it is something that has no fixed place. */
  private eye: Frame | undefined
  beside = 0
  /** Under the eaves there is light until everybody is in. */
  bulb = true
  /** The day on the calendar beside the window. Nobody but you may tear it off. */
  day = 29
  /** The fifth morning, and you with everything Mum has tied on. */
  leaving: LeavingPainter | undefined
  /** The yard in that light, for when it comes. */
  private tomorrow: Landscape | undefined
  /** You have stopped to look, so the camera steps back a little. */
  looking = false
  /** A photograph has no sound, so no words for it either. */
  private still = false
  /** The red envelopes, and how hard the last landing was. */
  readonly treats: Treats
  private jolt = 0
  private shaken = 0
  private readonly weather: Weather
  private readonly night: Night
  private readonly coat = new Coat()
  private readonly rolls = new Rolls()
  private readonly road: RoadPainter
  private readonly officers: OfficersPainter
  private readonly passers: PassersPainter
  private land!: Landscape
  private posts: readonly Post[] = []
  /** The one the goat likes the look of. */
  private tasty: Post | undefined
  private trip!: Trip
  /** Dots per page pixel, at most. */
  private finest = 2
  private doubted = false
  /** The goat, once it has fallen off: it gets up and trots after you. */
  private stray: { x: number; t: number } | undefined
  /** Where the thing was that a stranger is picking up, and for how long they have had it. */
  private pick: Spot & { t: number } | undefined
  /** Its beard is smoking, and the last whiff went up then. */
  private singed = false
  private whiff = 0

  constructor(canvas: HTMLCanvasElement, sprites: Sprites) {
    this.stage = new Stage(canvas)
    this.sprites = sprites
    this.prints = new LandPrints(LANDS, (id, cut) => (id === 'morning' ? this.tomorrow : this.land)?.fine(id, cut) ?? 0)
    this.weather = new Weather(this.stage)
    this.treats = new Treats(this.stage, sprites)
    this.night = new Night(this.stage)
    this.load = new LoadPainter(this.stage, sprites, this.weather, this.coat)
    this.road = new RoadPainter(this.stage, sprites, this.coat)
    // At home the camera comes closer than on the road, and closest on a phone. Those who wait there are printed for that.
    this.people = new CompanyPainter(this.stage, sprites, (id, cut) => {
      const wide = this.w > this.h * 1.1
      // For this one the camera comes closest.
      if (cut === 'youMum') return 3.4
      const kin = id === 'family' || id === 'you' || cut.startsWith('sister')
      return clamp((Math.max(ridden(this.w, this.h), this.w / (kin && !wide ? 3.9 : 7.2)) * this.stage.dpr * 1.04) / 100, 1, kin && wide ? 2.6 : 2)
    }, this.coat)
    this.officers = new OfficersPainter(this.people, this.load)
    this.passers = new PassersPainter(this.people)
    this.corner = new StreetPainter(this.people)
    this.yard = new YardPainter(this.people)
    this.room = new RoomPainter(this.stage)
    this.resize()
  }

  get w(): number {
    return this.stage.w
  }

  get h(): number {
    return this.stage.h
  }

  get hold(): { x: number; turns: number } {
    return this.load.hold
  }

  private resize(): void {
    this.stale = false
    const { stage } = this
    const { clientWidth: w, clientHeight: h } = stage.canvas
    stage.w = w
    stage.h = h
    stage.dpr = Math.min(this.finest, window.devicePixelRatio || 1)
    stage.canvas.width = Math.round(w * stage.dpr)
    stage.canvas.height = Math.round(h * stage.dpr)
    stage.cam.scale = 0
    for (const printed of [this.prints, this.people.prints, this.land, this.tomorrow]) printed?.renew()
  }

  /** Fewer dots to paint, for a phone that cannot keep up. */
  coarser(): void {
    if (this.stage.dpr <= 1) return
    this.finest = Math.max(1, this.stage.dpr * 0.75)
    this.stale = true
  }

  /** Perhaps the phone was only busy with something else. It gets the benefit of the doubt once. */
  sharper(): void {
    if (this.finest >= 2 || this.doubted) return
    this.doubted = true
    this.finest = 2
    this.resize()
  }

  begin(trip: Trip): void {
    this.trip = trip
    this.land = new Landscape(this.stage, this.prints, PLACES, trip.seed)
    this.land.level = trip.road.bed
    this.land.settle([PLACES[0]!.id])
    this.land.exits = trip.meetings.filter((m) => m.who === 'ninja' && m.look < 2).map((m) => ({ x: m.aim - EXIT, ramp: m.look === 0 }))
    this.posts = postsOf(trip.road)
    this.tasty = tasty(this.posts)
    this.weather.clear()
    this.treats.clear()
    this.jolt = 0
    this.load.begin()
    this.yard.begin()
    this.people.begin()
    this.passers.begin(trip.seed)
    this.corner.begin()
    this.stray = this.pick = undefined
    this.shot = 'helmet'
    this.beside = 0
    this.bulb = true
    this.looking = false
    this.day = 29
    this.leaving = undefined
    this.tomorrow = undefined
    this.people.tomorrow = false
    this.stage.cam.scale = 0
  }

  /** While you look at the photograph, the morning on which you leave is being printed. */
  sleep(): void {
    if (this.tomorrow || !LANDS.morning) return
    this.tomorrow = new Landscape(this.stage, this.prints, [{ id: 'morning', from: LENGTH - 100, to: LENGTH + 60, end: LENGTH }], this.trip.seed)
    this.tomorrow.level = this.trip.road.bed
    this.tomorrow.settle(['morning'])
    this.people.tomorrow = true
  }

  /** The same yard five days later: it has rained, everybody is up, and the bike looks the other way. */
  dawn(): LeavingPainter {
    const { stage, people, weather } = this
    this.sleep()
    this.land = this.tomorrow!
    this.day = 5
    this.yard.begin()
    this.load.tidy()
    people.begin()
    weather.clear()
    this.leaving = new LeavingPainter(stage, people, weather)
    this.leaving.words = this.lang === 'vi' ? 'towerVi' : 'tower'
    return this.leaving
  }

  /** The street in front of the door has to be there when the door opens, and so has any other place somebody comes back to. */
  street(place = PLACES[0]!.id, again = false): void {
    if (again) this.prints.want([])
    this.land.settle([place])
    this.prints.now(place)
  }

  remember(): void {
    this.load.remember(this.trip)
  }

  toPage(x: number, y: number): { x: number; y: number } {
    return this.stage.toPage(x, y)
  }

  point(pageX: number): boolean {
    return this.load.point(pageX)
  }

  notice(e: TripEvent): void {
    const { trip, weather } = this
    const over = (x: number, up: number): [number, number] => [x, trip.road.y(x) + up]
    if (e.kind === 'tied' || e.kind === 'lost' || e.kind === 'returned') this.load.twang()
    if (e.kind === 'lost') this.load.strike(WORDS[this.lang].names[e.id], e.x, e.y)
    if (e.kind === 'landed') {
      weather.say(NOISE[e.id] ?? 'BỊCH!', e.x, e.y + GIFTS[e.id].h / 2)
      if (e.id === 'goat') this.stray = { x: e.x, t: 0 }
    }
    if (e.kind === 'returned' && e.id === 'goat') this.stray = undefined
    if (e.kind === 'meeting' && e.beat === 'whistle') weather.say('TOÉÉÉT!', ...over(e.meeting.at - 0.6, 2.3))
    if (e.kind === 'meeting' && e.beat === 'horn') weather.say('TOE TOE TOE!', ...over(trip.x - 1, 2.4))
    if (e.kind === 'beep') weather.say('BÍP BÍP!', ...over(trip.x + 1.2, 1.3))
    if (e.kind === 'clack') weather.say('CẠCH!', ...over(trip.x - 0.2, 0.3))
    if (e.kind === 'screech') weather.say('KÉÉÉT!', ...over(trip.x + 1, 1.9))
    if (e.kind === 'midnight') weather.celebrate(9)
    if (e.kind === 'envelope') this.treats.catch(e.x, e.y)
    if (e.kind === 'hop') for (const at of [-0.7, -0.3, 0.5]) weather.puff(trip.x + at, trip.road.y(trip.x + at) + 0.08, -1.2 + at, 0.7, 0.55, 9, C.white, true)
    if (e.kind === 'down' && e.hard > 1.5) {
      this.jolt = Math.min(1, e.hard / 6)
      for (const at of [-0.8, 0.8]) weather.puff(trip.x + at, trip.road.y(trip.x + at) + 0.06, at * 1.6 + trip.speed * 0.4, 0.5, 0.5, 10, C.white, true)
    }
    if (e.kind === 'splat') {
      weather.say('BẸP!', e.x, e.y + 0.9)
      for (let i = 0; i < 12; i++) weather.puff(e.x + (i % 4) * 0.2 - 0.3, e.y + 0.1, trip.speed * 0.45 + ((i * 37) % 11) * 0.3 - 1.6, 1.4 + ((i * 53) % 7) * 0.35, 0.8, 4 + (i % 3) * 2, i % 5 ? '#e8574a' : C.green)
    }
  }

  say(noise: string, x: number, y: number): void {
    this.weather.say(noise, x, this.trip.road.y(x) + y)
  }

  /** Send up fireworks, one after another. */
  celebrate(count: number): void {
    this.weather.celebrate(count)
  }

  get celebrating(): boolean {
    return this.weather.celebrating
  }

  draw(blend: number, dt: number): void {
    const { stage, trip, load } = this
    if (this.stale) this.resize()
    // Folded away inside someone else's page.
    if (!stage.w || !stage.h) return
    stage.time += dt
    if (this.inside) {
      this.room.draw()
      // The street is printed while you read what Mum has to say.
      const first = [PLACES[0]!.id, PLACES[1]!.id]
      this.land.settle(first)
      this.prints.want(first)
      this.sprites.ahead()
      return this.prints.work(5)
    }
    load.between(blend)
    this.aim(load.spot(trip.chassis), dt)
    if (this.leaving) {
      this.prints.want(['morning'])
      this.people.prints.want(['goodbye', 'family', 'ninja'])
      this.morning(this.leaving, dt)
      this.prints.work(8)
      return this.people.prints.work(6)
    }
    this.land.parted = mix(this.land.parted, this.looking ? 1 : 0, 1 - Math.exp(-dt * 3.2))
    const near = this.land.around()
    this.land.settle(near)
    this.land.beat = trip.meetings.find((m) => m.who === 'house')?.beat ?? ''
    this.prints.want(this.tomorrow ? [...near, 'morning'] : near)
    this.paint(dt)
    // Whatever time is left goes into what comes next.
    this.sprites.ahead()
    this.prints.work(trip.phase === 'pack' ? 7 : 4)
    this.people.expect(trip, 3)
  }

  /** Everything that comes next has been printed. */
  get rested(): boolean {
    return this.prints.idle && this.people.prints.idle
  }

  private paint(dt: number): void {
    const { stage, trip, load, weather, land, road, sprites, people } = this
    const { g } = stage
    const bike = load.spot(trip.chassis)
    land.behind(() => weather.fireworks(dt))
    const { light } = land
    // Out of the blue of the lane and into the light of the house.
    this.coat.wear(between(light.coat, WARM, trip.phase === 'pack' ? 0 : smooth(clamp((bike.x - PORCH + 13) / 11, 0, 1))), light.haze, light.dark)
    const eaten = load.snack ? this.tasty : undefined
    road.posts(this.posts, trip, false, eaten)
    if (bike.x < 8) put(g, this.coat.of(sprites.props.neighbour), 215, 6)
    land.ground(trip.road)
    land.before()
    road.surface(trip.road, land.tarmac)
    road.hazards(trip.road, trip.splat)
    if (trip.air) this.shadow(bike)
    // Night goes over the country. The bike and the people on the road have a light of their own.
    this.night.draw(light, [...land.shines, ...people.shines, ...this.lamp(light.dark), ...weather.flashes], trip.phase === 'pack' || trip.phase === 'home' ? undefined : (l) => {
      l.translate(bike.x * 100, -bike.y * 100)
      l.rotate(-bike.a)
      headlight(l, light.dark)
    })
    stage.world()
    people.clear()
    const sheep = (step: number, at: { x: number; y: number; size: number }): boolean => people.figure('animals', `sheep${step}`, at)
    road.animals(trip, false, sheep)
    this.corner.draw(trip)
    this.passers.draw(trip)
    people.draw(trip, false)
    this.officers.draw(trip)
    this.father()
    this.calendar()
    load.unloaded(true)
    this.yard.draw(trip, false)
    if (trip.helper) this.stranger(trip.helper, dt)
    load.waiting(trip, dt)
    for (const k of trip.gifts) {
      if (k.gone || k.state === 'held' || k.state === 'loose' || load.isDown(k.id)) continue
      if (k.id === 'goat' && this.stray) this.goat(this.stray, load.spot(k.body), dt)
      else load.gift(k.id, load.spot(k.body))
    }
    if (!this.still && trip.phase === 'ride') this.treats.hang(trip)
    load.bike(trip, bike, dt)
    this.officers.gear(trip, this.lang)
    this.officers.tape(trip, this.lang)
    this.sparks(trip, bike)
    this.witness()
    road.puddles(trip, weather)
    road.animals(trip, true, sheep)
    people.draw(trip, true)
    load.unloaded(false)
    this.yard.draw(trip, true)
    road.posts(this.posts, trip, true, eaten)
    // What is still hanging on its string has not left Saigon, and does not belong on the photograph.
    if (trip.next && !this.still) {
      const t = WORDS[this.lang]
      load.offer(trip, dt, { name: t.names[trip.next], weight: t.kilos(GIFTS[trip.next].mass) })
    }
    weather.dust(dt)
    const damp = land.rain
    if (damp) weather.drizzle(damp, light.dark, [...land.shines, ...this.lamp(light.dark)])
    if (land.falling) weather.falling(land.falling, land.clear)
    stage.world()
    if (this.still) return
    if (trip.phase === 'ride') this.wind(trip.speed)
    stage.world()
    this.treats.fly(dt)
    weather.words(dt, this.headroom, this.bubble)
    load.struck(dt)
  }

  /** What the bike leaves on the road while it is not on it. */
  private shadow(bike: Spot): void {
    const { g } = this.stage
    const { road } = this.trip
    const up = clamp(bike.y - road.y(bike.x) - WHEEL, 0, 1)
    g.save()
    g.translate(bike.x * 100, -road.bed(bike.x) * 100 - 6)
    g.rotate(-road.slope(bike.x))
    g.globalAlpha = 0.34 - up * 0.16
    g.fillStyle = C.black
    g.beginPath()
    g.ellipse(-12, 0, 96 - up * 30, 7 - up * 2, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }

  /** Faster than anybody rides who has to brake for things. */
  private wind(speed: number): void {
    const much = clamp((speed - MAX_SPEED - 0.3) / 2.4, 0, 1)
    if (!much) return
    const { stage } = this
    const { g, w, h, time, cam } = stage
    g.save()
    stage.page()
    g.strokeStyle = '#fffaf0'
    g.lineCap = 'round'
    for (let i = 0; i < 13; i++) {
      const t = (hash(i * 7 + 3) + time * (1.5 + hash(i + 40))) % 1
      const y = cam.fy - (0.25 + 2.9 * hash(i * 3 + 1)) * cam.scale
      const long = w * (0.1 + 0.16 * hash(i + 9))
      g.globalAlpha = much * 0.55 * Math.sin(Math.PI * t)
      g.lineWidth = 1.4 + 1.6 * hash(i + 21)
      g.beginPath()
      g.moveTo(w * (1.15 - t * 1.4), Math.min(y, h))
      g.lineTo(w * (1.15 - t * 1.4) + long, Math.min(y, h))
      g.stroke()
    }
    g.restore()
  }

  /** The fifth morning. There is nobody on the road but you. */
  private morning(leaving: LeavingPainter, dt: number): void {
    const { stage, trip, weather, land, road, people, yard } = this
    land.behind(() => undefined)
    const { light } = land
    this.coat.wear(light.coat, light.haze, light.dark)
    land.ground(trip.road)
    land.before()
    road.surface(trip.road, land.tarmac)
    stage.world()
    people.clear()
    leaving.puddles()
    this.calendar()
    yard.draw(trip, false)
    leaving.draw(dt)
    yard.draw(trip, true)
    weather.dust(dt)
    stage.world()
    weather.words(dt, this.headroom, this.bubble)
  }

  /** The stand scrapes along the road. */
  private sparks(trip: Trip, bike: Spot): void {
    if (trip.phase !== 'ride' || trip.stand === undefined || trip.speed < 0.4) return
    const { time } = this.stage
    const [x, y] = [bike.x - 0.12, trip.road.y(bike.x - 0.12) + 0.02]
    for (let i = 0; i < 2; i++) if (hash(time * 60 + i) < 0.75) this.weather.puff(x, y, trip.speed * 0.2 - 2.4 * hash(time * 91 + i), 0.6 + 2.2 * hash(time * 53 + i), 0.3, 2.6, i ? C.yellow : '#ff9d2e')
  }

  /** What the goat goes through: the load leans, coaches come by, and nobody takes a beard past a dragon for nothing. */
  private witness(): void {
    const { trip, load, weather, stage } = this
    const goat = trip.aboard.find((k) => k.id === 'goat')
    const { show } = this.land
    // The sign goes by behind the load. It does not come out on the other side.
    const sign = this.tasty?.x ?? Infinity
    if (goat && trip.helmet === 'goat' && trip.phase === 'ride' && !load.snack && trip.x > sign && trip.x < sign + 2) {
      load.snack = true
      const { x, y } = goat.body.getPosition()
      this.say('RỐP!', x + 0.7, y + 0.6 - trip.road.y(x + 0.7))
    }
    if (goat && Math.abs(goat.body.getAngularVelocity()) > 1.5) load.scare(0.8)
    if ((show && (show.fire > 0.05 || show.hot)) || trip.meetings.some((m) => m.who === 'coach' && m.beat === 'pass')) load.scare(0.3)
    const hot = !!goat && !!show?.hot
    if (goat && (hot || this.singed)) {
      const p = load.spot(goat.body)
      const [c, s] = [Math.cos(p.a), Math.sin(p.a)]
      const [x, y] = [p.x + 0.36 * c - 0.02 * s, p.y + 0.36 * s + 0.02 * c]
      if (!hot) for (let i = 0; i < 7; i++) weather.puff(x, y, (i - 3) * 0.32, 0.5 + 0.5 * hash(i), 0.8, 7, C.white)
      else if (hash(Math.floor(stage.time * 14)) < 0.6 && Math.floor(stage.time * 14) !== this.whiff) weather.puff(x, y, trip.speed * 0.82, 0.7, 1.2, 7, '#a79fb4')
      this.whiff = Math.floor(stage.time * 14)
    }
    this.singed = hot
  }

  /** What the place is up to, for the ears: the dragon, the beard that comes too close to it, the raincoat, and a road sign between two rows of teeth. */
  get noises(): { water: boolean; beard: boolean; coat: boolean; snack: boolean } {
    return { water: (this.show?.water ?? 0) > 0.05, beard: this.singed, coat: this.load.wet, snack: this.load.snack }
  }

  /** What goes on in this place. */
  get show(): Show | undefined {
    return this.land.show
  }

  /** Its number is drawn here, because it changes. */
  private calendar(): void {
    const { stage: { g }, trip } = this
    if (trip.x < LENGTH - 14) return
    g.save()
    g.translate(CALENDAR * 100, -(trip.road.y(CALENDAR) + 1.705) * 100)
    g.fillStyle = '#bf3220'
    g.font = '800 17px "Phudu Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    // Only at home does anybody count in the days of the moon. Everybody else sees the date.
    g.fillText(String(this.lang === 'vi' ? this.day : tetDay(this.day - (this.day > 20 ? 30 : 1), new Date()).getUTCDate()), 0, 0)
    g.restore()
  }

  /** The bare bulb under the eaves. */
  private lamp(dark: number): { x: number; y: number; r: number; strength: number; colour: string }[] {
    if (!this.bulb || this.trip.x < LENGTH - 50 || dark < 0.2) return []
    const { x, y } = this.toPage(BULB.x, this.trip.road.y(BULB.x) + BULB.y)
    return [{ x, y, r: this.stage.cam.scale * 5.4, strength: 1, colour: '#ffd28a' }]
  }

  /** Dad, until you are in the yard. After that home.ts tells him what to do. */
  private father(): void {
    const { trip, yard } = this
    const m = trip.dad
    if (m.state !== 'on' || trip.phase !== 'ride') return
    const near = trip.x > m.at - 7.5
    const push = m.beat === 'push' && m.since > 0.5
    // Four steps with the rubbish, for the look of it, and then he turns round. The bucket stays where it was.
    const pace = Math.floor(this.stage.time * 3.2) % 2
    const walks = m.beat === 'rubbish' && m.since < 1.5
    const away = m.beat === 'rubbish' ? 0.75 * smooth(m.since / 1.5) : m.beat === 'tired' || m.beat === 'letgo' ? 0.75 : 0
    if (m.beat !== 'sit') yard.put('bucket', { pose: 'bucket', at: DAD_X, flip: true, up: FAR_EDGE * 0.9 })
    yard.put('dad', {
      pose: push ? `dadPush${pace}` : ({ sit: near ? 'dadSee' : 'dadSit', rubbish: walks && pace ? 'dadBag1' : 'dadBag', tired: 'dadLook', letgo: 'dadStand' } as Record<string, string>)[m.beat] ?? 'dadStand',
      at: m.at + away, flip: !push && !walks, up: push ? FAR_EDGE * 0.3 : FAR_EDGE * 0.9,
    })
  }

  // The camera ---------------------------------------------------------------------------------

  get shot(): Shot {
    return this.showing
  }

  set shot(shot: Shot) {
    this.showing = shot
    this.eye = undefined
  }

  /** Both of these places, and not much else. Metres on the road. */
  close(from: number, to: number): void {
    const { w, h } = this.stage
    const [middle, half] = [(from + to) / 2 - LENGTH, Math.max(w > h * 1.1 ? 4.2 : 2.4, (to - from) / 2 + 0.85)]
    this.eye = [middle - half, middle + half, 0]
  }

  private aim(bike: Spot, dt: number): void {
    const { trip, load } = this
    const { cam, w, h } = this.stage
    const wide = w > h * 1.1
    let top = 2.1
    for (const k of load.aboard(trip)) top = Math.max(top, load.spot(k.body).y - bike.y + GIFTS[k.id].h / 2)
    const bar = this.headroom
    let lead = 0
    let fx: number
    let fy: number
    let scale: number
    if (trip.phase === 'home') {
      const room = w - (wide ? this.beside : 0)
      const [from, to, high] = this.eye ?? SHOTS[this.shot][wide ? 0 : 1]
      fx = room / 2
      fy = h * (wide ? 0.82 : this.shot === 'whole' || this.leaving ? 0.73 : 0.68)
      // Beside the finished card there is time to look around, and a cat on the roof.
      scale = Math.min(room / (to - from), (fy - (wide ? 40 : 70)) / Math.max(high || Math.max(top + 1, 3.4), this.beside ? 4.8 : 0))
      lead = LENGTH + (from + to) / 2 - bike.x
    } else if (trip.phase === 'pack') {
      lead = -0.45 - bike.x
      // On a phone lying down, between the gifts in one corner and the buttons in the other.
      fx = w * (h <= 520 && wide ? 0.41 : w > 900 ? 0.58 : 0.5)
      // The road and what has fallen on it stay in sight above the papers.
      fy = h - this.footroom
      // The tag hangs over the gift.
      scale = Math.min(w / 5.6, (fy - bar - 34) / (top + 2), 122)
    } else {
      // Upright, a phone shows five metres of road. While there is somebody on it, the camera steps back.
      const room = this.company && !wide
      fx = room ? Math.max(w * 0.28, 108) : Math.max(w * (wide ? 0.32 : 0.36), 150)
      // On a wide postcard the paper has the lowest part of the page: everything moves up, and the sky stays where it is.
      const back = room ? 0.8 : this.looking && wide ? 0.87 : this.looking || this.company ? 0.9 : 1
      fy = h * (wide ? 0.76 : 0.71)
      scale = Math.min(ridden(w, h), (fy - bar) / (top + 1.2)) * back
      if (this.looking && wide) fy *= back
    }
    const { road } = trip
    const y = (road.y(bike.x - 2.5) + road.y(bike.x) * 2 + road.y(bike.x + 2.5) + road.y(bike.x + 5)) / 5
    const first = cam.scale === 0
    const ease = (rate: number): number => (first ? 1 : 1 - Math.exp(-dt * rate))
    cam.lead = mix(cam.lead, lead, ease(1.7))
    cam.fx = mix(cam.fx, fx, ease(1.7))
    // A hard landing goes through the camera as well, once.
    const shake = first ? 0 : this.shaken
    this.jolt *= Math.exp(-dt * 9)
    this.shaken = Math.sin(this.stage.time * 46) * this.jolt * 7
    cam.fy = mix(cam.fy - shake, fy, ease(1.7)) + this.shaken
    // Even in a sliver of a window there has to be some picture, or the road would never end.
    cam.scale = mix(cam.scale, Math.max(scale, 16), ease(1.9))
    cam.y = mix(cam.y, y, ease(4))
    cam.x = bike.x + cam.lead
  }

  /** Somebody is on the road in front of you, or just behind. */
  private get company(): boolean {
    const { trip } = this
    return trip.crossings.some((c) => c.progress > 0 && c.progress < 1 && c.hazard.x > trip.x)
      || trip.meetings.some((m) => m.state === 'on' && (
        (m.who === 'police' && (m.beat !== 'gone' || m.since < 2.5))
        || (m.who === 'ninja' && m.beat !== 'gone' && m.at < trip.x + 9)
        || (m.who === 'coach' && m.beat !== 'away')
        || (m.who === 'house' && m.beat !== 'gone')))
  }

  /** From one picture to the next, without a journey in between. */
  cut(): void {
    this.stage.cam.scale = 0
  }

  /**
   * A photograph of this very moment, `w` by `h` page pixels and twice as fine: of the bike with everything on it, or of the whole yard.
   */
  photograph(w: number, h: number, what: 'bike' | 'yard'): HTMLCanvasElement {
    const { stage, trip } = this
    const { canvas, g, dpr } = stage
    const [pw, ph, cam] = [stage.w, stage.h, { ...stage.cam }]
    const film = document.createElement('canvas')
    film.width = w * 2
    film.height = h * 2
    const bike = this.load.spot(trip.chassis)
    let [left, right, top] = [bike.x - 1.5, bike.x + 1.4, 1.75]
    for (const k of this.load.aboard(trip)) {
      const p = this.load.spot(k.body)
      const [a, b] = [GIFTS[k.id].w / 2, GIFTS[k.id].h / 2]
      const [c, s] = [Math.abs(Math.cos(p.a)), Math.abs(Math.sin(p.a))]
      left = Math.min(left, p.x - a * c - b * s)
      right = Math.max(right, p.x + a * c + b * s)
      top = Math.max(top, p.y - bike.y + a * s + b * c + WHEEL)
    }
    if (what === 'yard') [left, right] = [Math.min(left, LENGTH + 1.3), LENGTH + 9.3]
    const foot = what === 'yard' ? 0.2 : 0.13
    stage.lend(film, film.getContext('2d', { alpha: false })!, w, h, 2)
    stage.cam.scale = Math.min(w / (right - left + 0.5), (h * (1 - foot)) / (top + (what === 'yard' ? 1.5 : 0.35)))
    stage.cam.x = (left + right) / 2
    stage.cam.fx = w / 2
    stage.cam.fy = h * (1 - foot)
    stage.cam.y = trip.road.y(stage.cam.x)
    // In the first minutes of the year nobody takes a picture without any fireworks on it.
    const real = what === 'yard' && trip.clock < MIDNIGHT + 0.3 ? this.weather.bloom(w) : undefined
    // Twice: the light on the water comes from the picture before.
    this.still = true
    this.paint(0)
    this.paint(0)
    this.still = false
    real?.()
    stage.lend(canvas, g, pw, ph, dpr)
    Object.assign(stage.cam, cam)
    return film
  }

  // The goat, and strangers --------------------------------------------------------------------

  /** Goats land on their feet, sooner or later. */
  private goat(stray: { x: number; t: number }, fallen: Spot, dt: number): void {
    const { trip, load } = this
    stray.t += dt
    const up = clamp((stray.t - 0.9) / 0.35, 0, 1)
    if (!up) {
      stray.x = fallen.x
      return load.gift('goat', fallen)
    }
    // It runs after you, and stops when it has caught you up.
    const chase = trip.phase === 'ride' && stray.x < trip.x - 1.9 ? up : 0
    stray.x += chase * 2.6 * dt
    const step = stray.t * 11
    const pose = `${trip.helmet === 'goat' ? 'goatHelmet' : 'goatWalk'}${chase ? Math.floor(stray.t * 7) % 2 : 0}`
    if (up === 1 && this.people.figure('animals', pose, { x: stray.x, y: trip.road.y(stray.x) + 0.02 })) return
    const lying = Math.atan2(Math.sin(fallen.a), Math.cos(fallen.a))
    load.gift('goat', {
      x: stray.x,
      y: mix(fallen.y, trip.road.y(stray.x) + GIFTS.goat.h / 2, up) + chase * Math.abs(Math.sin(step)) * 0.13,
      a: mix(lying, chase * Math.sin(step) * 0.11, up),
    })
  }

  private stranger({ id, ahead, t, tossed, lying }: NonNullable<Trip['helper']>, dt: number): void {
    const { trip, sprites } = this
    const { g } = this.stage
    const x = trip.x + ahead
    const [back, front] = [trip.road.y(x - AXLE) + WHEEL + 0.03, trip.road.y(x + AXLE) + WHEEL + 0.03]
    const [y, tilt] = [(back + front) / 2, Math.atan2(front - back, AXLE * 2)]
    const { coat } = this
    const turned = this.rolls.turn('stranger', x / WHEEL)
    put(g, coat.of(sprites.props.wheel), (x - AXLE) * 100, -back * 100, turned)
    put(g, coat.of(sprites.props.wheel), (x + AXLE) * 100, -front * 100, turned)
    put(g, coat.of(sprites.props.stranger), x * 100, -y * 100, -tilt)
    if (lying) {
      // Still on the road. They take it with them as they come past.
      this.pick = { ...(id === 'goat' && this.stray ? { x: this.stray.x, y: trip.road.y(this.stray.x) + GIFTS.goat.h / 2, a: 0 } : this.load.spot(lying.body)), t: 0 }
      return
    }
    if (tossed) return void (this.pick = undefined)
    const [along, up] = [-0.45, 0.6 + GIFTS[id].h / 2 + Math.sin(t * 22) * 0.012]
    const rack: Spot = { x: x + along * Math.cos(tilt) - up * Math.sin(tilt), y: y + along * Math.sin(tilt) + up * Math.cos(tilt), a: tilt }
    const from = this.pick && Math.abs(this.pick.x - rack.x) < 3 ? this.pick : undefined
    const k = from ? clamp((from.t += dt) / 0.26, 0, 1) : 1
    this.load.gift(id, from && k < 1 ? { x: mix(from.x, rack.x, k), y: mix(from.y, rack.y, k) + Math.sin(k * Math.PI) * 0.35, a: mix(Math.atan2(Math.sin(from.a), Math.cos(from.a)), rack.a, k) } : rack)
  }

  /** Over somebody's head, on the page. */
  over(who: Speaker | ActorId | Caller | { x: number; y: number }): { x: number; y: number } | undefined {
    const { trip, load } = this
    if (typeof who === 'object') return 'window' in who ? this.land.calls[who.window] : this.toPage(who.x, trip.road.y(who.x) + who.y)
    const actor = this.yard.head(who as ActorId, trip)
    if (actor) return this.toPage(actor.x, actor.y)
    if (who === 'goat') {
      const k = trip.aboard.find((g) => g.id === 'goat')
      // Without a goat it is the dog who has to answer.
      const p = k ? load.spot(k.body) : { x: trip.x + 0.35, y: load.spot(trip.chassis).y + 0.75 }
      return this.toPage(p.x + (k ? 0.25 : 0), p.y + (k ? 0.45 : 0.35))
    }
    const p = this.people.heads.get(who as Speaker)
    if (!p) return undefined
    return this.toPage(p.x, who === 'oldman' || who === 'oldwoman' ? trip.road.y(p.x) + p.y : p.y)
  }

  /** The family with the bear is beside you, for the first, second or third time. */
  get bears(): number | undefined {
    return this.passers.bears
  }

  /** The faces of everybody in the yard but one, on the page. */
  faces(but: string): Box[] {
    const { scale } = this.stage.cam
    return this.yard.heads(but, this.trip).map((head) => {
      const { x, y } = this.toPage(head.x, head.y)
      return { left: x - 0.18 * scale, right: x + 0.18 * scale, top: y, bottom: y + 0.36 * scale }
    })
  }

  /** What is on the bike, piece by piece, on the page. */
  get goods(): Box[] {
    return this.load.aboard(this.trip).map((k) => {
      const p = this.load.spot(k.body)
      const [w, h] = [GIFTS[k.id].w / 2, GIFTS[k.id].h / 2]
      const [c, s] = [Math.abs(Math.cos(p.a)), Math.abs(Math.sin(p.a))]
      const [wide, high] = [w * c + h * s, w * s + h * c]
      // The goat holds its head higher than its back, and wears a helmet on it.
      const head = k.id === 'goat' ? 0.22 : 0
      const [a, b] = [this.toPage(p.x - wide, p.y + high + head), this.toPage(p.x + wide + head / 2, p.y - high)]
      return { left: a.x, top: a.y, right: b.x, bottom: b.y }
    })
  }

  /** The highest point of the load, and where it begins and ends, on the page. */
  get tower(): Box {
    const { trip } = this
    const [top, right, left] = [this.toPage(0, trip.x > 0 ? trip.chassis.getPosition().y + 1.6 : 1.9).y, this.toPage(trip.x + 0.6, 0).x, this.toPage(trip.x - 1.4, 0).x]
    return this.goods.reduce((all, k) => ({ ...all, top: Math.min(all.top, k.top), left: Math.min(all.left, k.left), right: Math.max(all.right, k.right) }), { top, left, right, bottom: this.toPage(0, trip.road.y(trip.x)).y })
  }

  /** Over the stranger's head, until the gift has been handed back. */
  get strangerSpot(): { x: number; y: number } | undefined {
    const { trip } = this
    const h = trip.helper
    if (!h || h.t > 2.7) return undefined
    const x = trip.x + h.ahead
    return this.toPage(x, trip.road.y(x) + 1.95)
  }

  /** How dark it is, the colour of the sky behind the words at the top of the page, how bright that is, and the colour of the very top. */
  get air(): Air {
    return this.inside ? this.room.air : this.land.air()
  }

  /** The same for a place whose sky is still hidden by clouds. */
  skyOf(id: PlaceId): Air {
    return this.land.air(id)
  }

  /**
   * The colour the picture has along its top and its foot just now. Of a row of samples the one that is most like the sky, for there may be
   * leaves in front of it, and at the foot the one in the middle, so that a passing boat does not count.
   */
  rim(): readonly [top: Rgb, foot: Rgb] {
    const { canvas } = this.stage
    const [n, deep] = [15, Math.round(6 * this.stage.dpr)]
    this.sampler ??= Object.assign(document.createElement('canvas'), { width: n, height: 2 }).getContext('2d', { willReadFrequently: true })!
    const { sampler } = this
    sampler.drawImage(canvas, 0, 0, canvas.width, deep, 0, 0, n, 1)
    sampler.drawImage(canvas, 0, canvas.height - deep, canvas.width, deep, 0, 1, n, 1)
    const { data } = sampler.getImageData(0, 0, n, 2)
    const row = (r: number, rank: (c: Rgb) => number): Rgb[] =>
      Array.from({ length: n }, (_, i) => [...data.subarray((r * n + i) * 4, (r * n + i) * 4 + 3)] as unknown as Rgb).sort((a, b) => rank(a) - rank(b))
    const [red, green, blue] = this.air.top.match(/\d+/g)!.map(Number)
    return [
      row(0, ([r, g, b]) => Math.abs(r - red!) + Math.abs(g - green!) + Math.abs(b - blue!))[0]!,
      row(1, ([r, g, b]) => r + g + b)[n >> 1]!,
    ]
  }
  private sampler: CanvasRenderingContext2D | undefined

  /** The place in the picture. Near a border that may be another than the one the wheels are in. */
  get region(): PlaceId {
    return this.land.here.id as PlaceId
  }
}
