import './fonts.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import './style.css'
import { arrive, patience } from './arrive.ts'
import { Sprites } from './art/sprites.ts'
import { printCard } from './card.ts'
import { Director, type Cue } from './director.ts'
import { goodbye, greeting, homecoming, seated, sit, waiting, type Crew } from './home.ts'
import { Papers } from './papers.ts'
import { EARSHOT, GATE_STOP, listens } from './sim/meetings.ts'
import { COMPANIES } from './cast/index.ts'
import { LANDS, LAND_FILES } from './lands/index.ts'
import { EDGE, LENGTH, PLACES, kmLeft, placeAt, type PlaceId } from './sim/road.ts'
import { postsOf, tasty } from './scene.ts'
import { daySeed, rng, shuffle } from './sim/rng.ts'
import { GIFTS, TRIP_GIFTS } from './sim/gifts.ts'
import { DT, MIDNIGHT, Trip, type Halt, type TripEvent } from './sim/trip.ts'
import { Sound } from './sound.ts'
import {
  ANSWER, GATE, HOME, NEARLY, NOTES, OPENING, PHOTO, PHOTO_BACK, REPLY, ROOSTER, RUBBISH, STAND,
  couple, dropped, friend, letters, newYear, no30th, officers, radio, radioed, reading, windows, type Line, type Message, type Speaker,
} from './story.ts'
import { CARD_LINES, WORDS, daysToTet, type Lang } from './text.ts'
import { BREATH, ON_THE_WAY, Ui } from './ui.ts'
import { View, type Caller } from './view.ts'
import type { ActorId } from './view/yard.ts'

const STORE = 'home-for-tet'
interface Saved {
  best?: number
  lang?: Lang
  muted?: boolean
  /** How often you have come home, whether the officers know you, and where you have stopped to look. */
  trips?: number
  met?: boolean
  seen?: PlaceId[]
  /** You have stopped for something you had lost, and somebody has brought it. */
  waited?: boolean
  /** You have been seen off, with everything Mum could tie on. */
  left?: boolean
  /** A ride that was put down on the way. */
  ride?: Halt & { seed: number; road: number; when: number; asked?: boolean; leaving?: string } | undefined
}
/** Goes up whenever something on the road has another place, for then nobody can go on where they were. */
const ROAD = 1
const kept = (): Saved => {
  try {
    const all = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Saved | null
    if (!all || typeof all !== 'object' || Array.isArray(all)) return {}
    // Whatever is in there, the game has to begin.
    if (all.lang !== 'vi' && all.lang !== 'en') delete all.lang
    if (!Array.isArray(all.seen)) delete all.seen
    return all
  } catch {
    return {}
  }
}
const saved = kept()
const save = (more: Saved): void => {
  Object.assign(saved, more)
  // A friend's link opens beside the trip you already have. Neither page may forget what you have done on the other.
  const there = kept()
  for (const k of ['best', 'trips'] as const) if ((there[k] ?? 0) > (saved[k] ?? 0)) saved[k] = there[k]!
  for (const k of ['met', 'waited', 'left'] as const) if (there[k]) saved[k] = true
  if (there.seen) saved.seen = [...new Set([...(saved.seen ?? []), ...there.seen])]
  try {
    localStorage.setItem(STORE, JSON.stringify(saved))
  } catch {
    // Private windows may refuse. The game works without it.
  }
}

/** ?trip=20270205&got=9 is a friend's trip: the same gifts and road, and how many they got home. */
const asked = new URLSearchParams(location.search)
const wanted = Number(asked.get('trip'))
let seed = Number.isSafeInteger(wanted) && wanted > 0 ? wanted : daySeed(new Date())
const got = asked.get('got')
// Nobody gets more of them home than there are.
const dare = seed === wanted && got !== null && /^\d{1,2}$/.test(got) && Number(got) <= TRIP_GIFTS ? Number(got) : undefined

/** The folder the game is served from. The Vietnamese page sits one below it. */
const root = new URL(document.documentElement.dataset['root'] ?? './', location.href)
// The address changes with the language, and the picture on the tab must not get lost over it.
for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]')) link.setAttribute('href', link.href)
/** Not inside someone else's page. */
const ours = window.top === window.self
/** Where all this can be found, for whoever gets a picture of it. Inside someone else's page there is no address of our own to send. */
const address = (ours && /^https?:\/\/(.+)/.exec(import.meta.env['VITE_SITE'])?.[1]) || ''

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const sound = new Sound()
const speaksVietnamese = navigator.language.toLowerCase().startsWith('vi')
// The Vietnamese address is always in Vietnamese. The other one remembers what you chose.
const ui = new Ui(document.documentElement.lang === 'vi' ? 'vi' : (saved.lang ?? (speaksVietnamese ? 'vi' : 'en')), root, {
  answer: () => {
    sound.wake()
    answered()
  },
  go: (hand) => {
    sound.wake()
    go()
    if (hand) grip(hand)
  },
  turn: () => turn(),
  again: () => {
    save({ ride: undefined })
    start(seed)
  },
  next: () => {
    // A new road, so whatever a friend managed on the old one no longer counts.
    ui.dare(undefined)
    if (location.search) history.replaceState(null, '', location.pathname)
    void leave(1 + Math.floor(Math.random() * 999_999))
  },
  language: () => {
    const lang = ui.lang === 'en' ? 'vi' : 'en'
    save({ lang })
    view.lang = lang
    ui.speak(lang)
    // The address goes along, so that opening it again shows the same language.
    if (ours) history.replaceState(null, '', new URL((lang === 'vi' ? 'vi/' : './') + location.search, root))
    if (view.inside && replying) ui.answer(ANSWER)
    reprint?.().catch(() => undefined)
  },
  sound: () => {
    save({ muted: !sound.muted })
    sound.wake()
    sound.mute(saved.muted!)
    ui.mute(saved.muted!)
  },
  beep: () => beep(),
  eaten: () => skip(),
  rim: () => view.rim(),
})
sound.mute(saved.muted ?? false)
ui.mute(sound.muted)
if (dare !== undefined) ui.dare(dare)

// On a big page the bike is big, and the block has to be finer.
const sprites = new Sprites(Math.min(Math.max(innerWidth, screen.width) > 900 ? 2.3 : 1.7, Math.max(1, (window.devicePixelRatio || 1) * 1.15)))
await sprites.letters(1500, () => trip?.phase === 'pack' && view.street(undefined, true))
const view = new View(canvas, sprites)
view.lang = ui.lang
const papers = new Papers()
ui.fit()
ui.hang((paper) => papers.get(paper))
// Everything that hangs on the page during the ride. Printed at that moment it would make the bike stumble.
papers.order(ON_THE_WAY)

const director = new Director()
let trip!: Trip
let held = 0
let tied = 0
/** Seconds of standing about, and of standing still to look. */
let idle = 0
let rest = 0
/** How far somebody who has never ridden before has got with holding on and letting go. */
let shouts = -1
let pressed = 0
/** Presses in a row that were too short to get anywhere, and how long this one has lasted. */
let taps = 0
let lasts = 0
/** You have been told once to let go before bumps, and once on this trip that you can wait for what you have lost. */
let eased = false
let told = false
/** What strangers have handed you while you stood here. */
let handed = 0
/** Everything there is to say on the way, by metre. */
let plan: { x: number; must?: boolean; say(): void }[] = []
/** Whose bubble it is, and over which head. */
let talker: Speaker | ActorId | 'helper' | Caller | { x: number; y: number } | undefined
let postcard = false
let photo: 'asked' | 'taken' | undefined
let departure: HTMLCanvasElement | undefined
let reprint: (() => Promise<void>) | undefined
/** You have come back to a ride. And its last note is an old one. */
let back = false
let stale = false
let visit = new AbortController()

/** They run only while somebody can see the page. A phone rings, you put the game away, and at home everybody waits until you are back. */
const clocks = new Set<{ left: number; ring(): void }>()
function after(seconds: number, ring: () => void): () => void {
  const clock = { left: seconds, ring }
  clocks.add(clock)
  return () => clocks.delete(clock)
}

/** Waits so many seconds, or until a tap, unless it has to be `firm`. Ends with an error once the visit is over. */
let skip: () => void = () => undefined
const waits = (signal: AbortSignal) => (seconds: number, firm = false): Promise<void> =>
  new Promise((done, stop) => {
    if (signal.aborted) return stop(signal.reason as Error)
    const forget = after(seconds, done)
    signal.addEventListener('abort', () => (forget(), stop(signal.reason as Error)), { once: true })
    skip = firm ? () => undefined : () => (forget(), done())
  })
/** Waits for something to happen in the picture, or for a tap. */
let watching: (() => void) | undefined
const until = (signal: AbortSignal) => (happened: () => boolean): Promise<void> =>
  new Promise((done, stop) => {
    if (signal.aborted) return stop(signal.reason as Error)
    const end = (): void => {
      watching = undefined
      done()
    }
    signal.addEventListener('abort', () => {
      watching = undefined
      stop(signal.reason as Error)
    }, { once: true })
    watching = () => happened() && end()
    skip = end
  })
const unlessOver = (signal: AbortSignal) => (stop: unknown): void => {
  if (!signal.aborted) throw stop
}

/** Until then a touch leaves the words where they are. Nobody can have read them yet. */
let settled = 0
const unread = (words: string, share = 0.7): void => {
  settled = performance.now() + 1000 * Math.max(1, share * reading(words))
}
const ripe = (): boolean => performance.now() > settled

// The room ----------------------------------------------------------------------------------------

let replying = false
/** What Mum was still writing when you answered. */
let unsaid: Message | undefined
/** The very first time: it is late, you have come home from work, and there is a message from Mum. */
async function room(signal: AbortSignal): Promise<void> {
  const wait = waits(signal)
  view.inside = true
  view.headroom = 58
  ui.phase('room')
  const [asks, shrugs, blanket] = OPENING
  unsaid = blanket
  await wait(0.5)
  ui.note(asks)
  unread(asks[ui.lang])
  await wait(reading(asks[ui.lang]))
  view.room.ready()
  ui.note(shrugs)
  unread(shrugs[ui.lang])
  // Not before she has said that it does not matter.
  await wait(0.6)
  replying = true
  ui.answer(ANSWER)
  await wait(reading(shrugs[ui.lang]) - 0.6)
  ui.note(blanket)
  unread(blanket[ui.lang])
  unsaid = undefined
}

/** There is only one answer. */
function answered(): void {
  if (!view.inside || !replying) return
  replying = false
  visit.abort()
  visit = new AbortController()
  const { signal } = visit
  const wait = waits(signal)
  void (async () => {
    ui.answer(undefined)
    ui.note(undefined)
    ui.titled(false)
    sound.letter('mum')
    view.room.wake()
    await wait(0.45, true)
    ui.note(REPLY)
    sound.letter('mum')
    await wait(1.5, true)
    settled = 0
    await wait(1.3)
    start(seed)
  })().catch(unlessOver(signal))
}

// Packing -----------------------------------------------------------------------------------------

function start(next: number): void {
  visit.abort()
  visit = new AbortController()
  if (view.inside) {
    view.room.clear()
    // Behind the door there has to be a street. Whoever comes back sees it come out of the mist instead of waiting for it.
    view.street()
  }
  const fresh = view.inside
  view.inside = false
  seed = next
  const home = saved.trips ?? 0
  // Whoever has done it before still forgets the stand now and then.
  trip = new Trip(seed, { first: !home || rng(seed ^ 0x7a11)() < 0.22, maiden: !home, known: saved.met ?? false })
  for (let i = 0; i < 60; i++) trip.step()
  trip.drain()
  begin()
  // On a phone the name of the game would push the bike into the distance, and whoever comes back knows it.
  ui.phase('pack', fresh || view.h > view.w * 0.91 || view.h <= 520 ? ui.isDared && 'slip' : true)
  ui.more(trip.queue.length, 0)
  // Long after a second tap on the answer. And whoever has never seen this has to find out first what all these things are for.
  ui.mayGo(false)
  const { signal } = visit
  after(home ? 2.5 : 7, () => !signal.aborted && ui.mayGo(true))
  ui.say('drop')
  ui.tell('next', trip.next)
  // "Don't buy anything" is still on the page when you stand in front of everything you have bought.
  if (fresh) jot(REPLY, Infinity)
  if (home && dare === undefined) {
    const ask = daysToTet(new Date())
    jot({ who: 'mum', vi: WORDS.vi.ask(ask), en: WORDS.en.ask(ask) })
  }
  measure()
}

/** Nothing has happened yet. */
function begin(): void {
  began = performance.now()
  tied = held = idle = rest = pressed = taps = lasts = handed = 0
  told = false
  shouts = -1
  plan = []
  talker = undefined
  postcard = back = stale = false
  photo = departure = reprint = undefined
  heard.clear()
  director.clear()
  if (quick > 3) view.sharper()
  view.begin(trip)
  sound.compose(seed)
  sound.hush(0)
}

/** Mum rings, the phone puts the game away, and the ride is gone. So it is noted at every new place, and whenever you look away. */
function jotDown(): void {
  const ride = trip.halt()
  if (!ride) return
  stale = false
  save({ ride: { ...ride, seed, road: ROAD, when: Date.now(), asked: photo === 'asked', ...(document.hidden && departure ? { leaving: departure.toDataURL('image/jpeg', 0.85) } : saved.ride?.leaving && { leaving: saved.ride.leaving }) } })
}

/** You are still where you were, with the bike on its stand, and the picture of the place in front of you. */
async function goOn(ride: NonNullable<Saved['ride']>): Promise<void> {
  const { id } = placeAt(ride.x)
  // Before anything has to be waited for: the page may be turned, or touched, while there is nothing on it.
  trip = new Trip(ride.seed, { maiden: !saved.trips, known: saved.met ?? false, halt: ride })
  seed = ride.seed
  // Whatever is late is mist until it is there.
  if (!LANDS[id]) await Promise.race([LAND_FILES[id]?.().then(({ land }) => (LANDS[id] = land)), patience(3)]).catch(() => undefined)
  begin()
  view.street(id)
  ui.phase('ride')
  plan = script().filter((p) => p.x > trip.x + 1)
  director.room = ahead
  if (ride.asked) photo = 'asked'
  if (ride.leaving) {
    const image = new Image()
    image.src = ride.leaving
    await image.decode().then(() => {
      departure = document.createElement('canvas')
      departure.width = image.naturalWidth
      departure.height = image.naturalHeight
      departure.getContext('2d')!.drawImage(image, 0, 0)
    }).catch(() => undefined)
  }
  view.headroom = headroom()
  view.draw(0, DT)
  back = true
  rest = 4.6
}

/** Upright, whatever Mum writes hangs over the bike. Lying down, it is in the corner. */
function headroom(): number {
  if (view.h <= view.w * 0.91) return 58
  return trip.phase === 'pack' ? Math.max(58, ui.noteFoot + 8) : trip.phase === 'ride' ? 160 : 58
}

/** The camera keeps the road clear of the papers at the foot of the page. */
function measure(): void {
  if (!view.inside && trip.phase === 'pack') view.footroom = ui.footroom + 26
}

/** When this trip began. Of a double tap on "Next Tết" the second half is not meant for the first gift. */
let began = 0
/** How often in a row the phone has kept up without any trouble. */
let quick = 0
function drop(): void {
  if (trip.phase !== 'pack' || !trip.next || performance.now() - began < 700) return
  if (trip.gifts.some((k) => k.state === 'loose' && k.age < 0.25)) return
  trip.drop(view.hold.x, view.hold.turns)
  view.hold.turns = 0
  if (trip.gifts.length === 1) {
    ui.titled(false)
    if (saved.trips) ui.note(undefined)
  }
  ui.more(trip.queue.length, tied)
  if (!trip.next) ui.say(undefined)
}

function turn(): void {
  if (!view.inside && trip.phase === 'pack') view.hold.turns++
}

function go(): void {
  if (view.inside || trip.phase !== 'pack') return
  // Something to remember it by.
  departure = view.photograph(180, 214, 'bike')
  // From here on this is the ride to come back to.
  if (saved.ride) save({ ride: undefined })
  trip.go()
  ui.phase('ride')
  plan = script()
  director.room = ahead
  gas()
}

// On the road -------------------------------------------------------------------------------------

/**
 * Where the picture alone does not say it. Everywhere else there is only a name in big letters, and then the road is quiet: the line is on
 * the postcard, for whoever stops.
 */
const SPOKEN: ReadonlySet<PlaceId> = new Set(['city', 'rubber', 'dragon', 'doong', 'ngang', 'village'])

/** What there is to read on the way, and where. */
function script(): typeof plan {
  const out: typeof plan = []
  const home = saved.trips ?? 0
  const order = PLACES.map((p) => p.id)
  for (const [i, { id, from, to }] of PLACES.entries()) {
    out.push({ x: from, say: () => (stale = true) })
    out.push({
      // The cave is named at its mouth, so that nobody has to read once the light comes through the roof, the pass behind it once its rock is
      // out of the way, and Saigon once nobody shouts at you.
      x: Math.max(0, from) + (({ city: trip.stand === undefined ? 10 : 19, doong: -8, ngang: view.w > view.h * 1.1 ? 6 : 3 } as Partial<Record<PlaceId, number>>)[id] ?? 0.5),
      // A name stays with its picture, and never hangs over somebody else's.
      say: () => title('place', ui.words.places[id], SPOKEN.has(id) ? ui.words.lines[id][home % 2]! : '', 8, { over: () => order.indexOf(view.region) > i, place: id }),
    })
    // Every evening Mum tears a page off the calendar. Not on the last pass, where nobody says anything: that page comes the next morning,
    // while you wait for the buffaloes.
    const page = ({ bay: [27, to - 20], dragon: [28, to - 14], karst: [29, from + 9] } as Partial<Record<PlaceId, [number, number]>>)[id]
    if (page) out.push({ x: page[1], must: true, say: () => director.say({ kind: 'page', read: 2, linger: 0.6, wait: 8, on: () => (ui.leaf(page[0]), sound.tear()), off: () => ui.leaf(undefined) }) })
  }
  for (const { x, message, high, must } of letters(home, heard)) out.push({ x, say: () => director.say(letter(message, { high, must })) })
  // By the bay there is nothing in the way, and whoever has never stopped anywhere is told how.
  if (!saved.seen?.length) out.push({ x: PLACES.find((p) => p.id === 'bay')!.from + 4, say: () => !saved.seen?.length && advise('stop') })
  // The goat can read.
  out.push({ x: PLACES.find((p) => p.id === 'karst')!.from + 21.6, say: () => {
    if (!trip.aboard.some((g) => g.id === 'goat')) return
    view.load.scare(3)
    sound.bleat()
    const { name, line } = NOTES.menu
    title('aside', name[ui.lang], line[ui.lang], 1.5)
  } })
  for (const { x, seen } of radioed(tasty(postsOf(trip.road))!.x)) out.push({ x, say: () => {
    const message = radio(PLACES.find((p) => x < p.to)!.id, trip)
    if (!message) return
    // Once it has begun it may finish. But nobody hears of a road sign that has gone by.
    let begun = false
    const cue = letter(message)
    director.say({ ...cue, on: () => ((begun = true), cue.on()), over: () => !begun && trip.x > x + seen })
  } })
  // One light goes on after the other, and each has something to say until you are past it.
  for (const [i, { x }] of windows(home, false).entries()) {
    const over = (): boolean => (view.over({ window: i })?.x ?? Infinity) < view.tower.left
    out.push({ x, say: () => speech({ window: i }, windows(home, trip.aboard.some((g) => g.id === 'goat'))[i]!.line, 210, { over }) })
  }
  return out.sort((a, b) => a.x - b.x)
}

/**
 * A name in big letters and a line under it. A tall load leaves a column to the left of it. What it names is on the right, so there it never
 * goes. Only in the cave: there the light comes in on the left. The name of a `place` comes while clouds still hide its sky, and has the
 * colour for that sky at once.
 */
function title(kind: 'place' | 'aside', name: string, line: string, wait: number, { over, place }: { over?: () => boolean; place?: PlaceId } = {}): void {
  const cave = place === 'doong'
  const on = (): void => ui.caption({ name, line }, slim(), cave, false, place && !cave ? view.skyOf(place) : undefined)
  // A name alone is read at a glance.
  director.say({ kind, read: line ? reading(line) * 0.8 : 1, linger: line ? 0.5 : 0.9, wait, on, off: () => ui.caption(undefined), ...(over && { over }) })
}

/** On a wide page a tall load stands beside the title, not under it. This is how much room that leaves. */
function slim(): number {
  const tower = view.tower
  return view.w > view.h * 1.1 && tower.top < 190 ? Math.max(200, tower.left - 40) : 0
}

function note(message: Message | undefined): void {
  if (message) director.say(letter(message))
}

/** A slip of paper with something worth knowing on it. */
function advise(what: 'ease' | 'stop' | 'lost'): void {
  const from = trip.x
  const on = (): void => {
    ui.say(what)
    if (what === 'ease') eased = true
  }
  director.say({ kind: 'hint', read: 2.2, linger: 0.5, wait: 6, on, off: () => ui.say(undefined), over: () => trip.x > from + 16 })
}

function letter(message: Message, { high = false, must = false } = {}): Cue {
  // Two on the radio, with a breath in between.
  const breath = message.who === 'radio' ? BREATH * ((message[ui.lang].match(/“/g)?.length ?? 1) - 1) : 0
  return {
    kind: 'letter', must, read: reading(message[ui.lang]) * 0.85 + breath, linger: 0.5, wait: must ? 40 : 12, ...(high && { spot: 'top' }),
    on: () => {
      // The finger is on one side, and Mum on the other.
      ui.note(message, finger && finger.x < view.w / 2 ? 'right' : 'left', high)
      sound.letter(message.who)
    },
    off: () => ui.note(undefined),
    ...(message.then && { then: letter(message.then) }),
  }
}

/** Seconds of road until something comes that needs the page to itself: a day of the calendar, the police, Dad at the gate. */
function ahead(): number {
  const { x, speed, meetings } = trip
  // The last pass is empty, and there is no signal in a cave.
  if (x > HUSH[0] && x < HUSH[1]) return 0
  const police = meetings.find((m) => m.who === 'police' && m.state === 'to come')
  const next = Math.min(plan.find((p) => p.must)?.x ?? Infinity, police ? police.x - 14 : Infinity, LENGTH - 24)
  return (next - x) / Math.max(3, speed)
}
const HUSH = [PLACES.find((p) => p.id === 'doong')!.from - 20, PLACES.find((p) => p.id === 'karst')!.from] as const

/** Somebody says something at the roadside. `low` is their voice, or all of their voices. */
type Voices = number | readonly number[]
function speech(...said: Parameters<typeof voice>): void {
  director.say(voice(...said))
}

function voice(who: NonNullable<typeof talker>, line: Line, low: Voices = 170, more: { loud?: boolean; stay?: number; wait?: number; then?: Cue; over?: () => boolean } = {}): Cue {
  const { loud, stay = Math.min(2.6, reading(line[ui.lang])), wait = 1.6, then, over } = more
  return { kind: 'voice', read: stay * (then ? 1 : 0.8), linger: stay * 0.2, wait, on: () => says(who, line, low, loud), off: () => silence(), ...(then && { then }), ...(over && { over }) }
}

function says(who: NonNullable<typeof talker>, line: Line, low: Voices = 170, loud = false): void {
  talker = who
  ui.speech(line[ui.lang], loud)
  unread(line[ui.lang])
  for (const one of [low].flat()) if (one) sound.mutter(line[ui.lang], one, loud ? 0.8 : 0.4)
  hang()
}

function silence(): void {
  talker = undefined
  ui.speech(undefined)
}

/** Keeps the bubble over its head. */
function hang(): void {
  if (!talker) view.bubble = undefined
  else if (talker === 'helper') view.bubble = ui.aim(view.strangerSpot, 0.5, { tower: view.tower })
  else if (trip.phase === 'home') view.bubble = ui.aim(view.over(talker), 0.42, { faces: view.faces(talker as string) })
  else view.bubble = ui.aim(view.over(talker), 0.5, talker === 'goat' ? {} : { goods: view.goods, passed: typeof talker === 'object' && 'window' in talker })
}

const clock = (hour = trip.clock): string => {
  const h = hour % 24
  return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`
}

const VOICES: Record<Speaker, number> = { captain: 104, officer: 236, bear: 132, goat: 0, friend0: 150, friend1: 235, friend2: 190, oldman: 118, oldwoman: 205 }

function notice(e: TripEvent): void {
  view.notice(e)
  sound.hear(e)
  if (e.kind === 'tied') {
    tied++
    ui.tell('tied', trip.next)
    ui.more(trip.queue.length, tied)
    ui.say(!trip.next ? undefined : tied === 1 ? 'twist' : tied > 2 ? (fitsTheBasket() ? 'basket' : undefined) : ui.hinting)
    const home = saved.trips ?? 0
    if (tied === 1 && !home) later(Math.max(0.8, (staying - performance.now()) / 1000))
    // Both eyes are free while you tie things on, so this is where she asks for a picture, until she has been sent one.
    const none = !saved.seen?.length
    if (tied === 3 && none) photo = 'asked'
    const news: Record<number, Message | undefined> = { 3: none ? PHOTO : undefined, 5: home < 2 ? no30th(!home) : undefined, ...(!home && { 2: unsaid, 7: RUBBISH, 9: ROOSTER }) }
    jot(news[tied])
  }
  if (e.kind === 'left' && trip.phase === 'pack') ui.more(trip.queue.length, tied)
  if (e.kind === 'lost' || (e.kind === 'left' && trip.phase === 'pack')) ui.tell('fell', trip.next, e.id)
  if (e.kind === 'lost') {
    ui.shake()
    // Nobody has told you yet why things fall off.
    if (!saved.trips && !eased) advise('ease')
  }
  // It asks, and the goat answers.
  if (e.kind === 'lamb' && trip.aboard.some((g) => g.id === 'goat')) sound.bleat(0.12, 1, 0.6)
  if (e.kind === 'helper') {
    if (!e.asked) handed = 0
    else if (!saved.waited) save({ waited: true })
    speech('helper', dropped(handed++, trip.x > NORTH), 150, { stay: 2.5, wait: 1.6 })
  }
  // The note with which Mum counts, one higher each time. A careful ride plays her tune before you are home.
  if (e.kind === 'smooth') {
    sound.pluck(3 + ((e.row - 1) % 10), 0, 0.12)
    if (e.row % 4 === 1) view.say(PRAISE[ui.lang][e.row > 1 ? 1 : 0], trip.x + 0.9, 2)
  }
  if (e.kind === 'stand') {
    shouts = e.shout
    // First a woman who overtakes you, then everybody on the pavement, and then the goat.
    speech(e.shout === 2 ? 'goat' : e.shout ? view.corner.crowd(trip) : view.corner.aunt, STAND[e.shout]!, [236, [124, 330, 168, 262, 146], 0][e.shout], { loud: e.shout > 0, stay: e.shout ? 1.5 : 2, wait: 0.5 })
  }
  if (e.kind === 'clack') shouts = -1
  if (e.kind === 'beep') ui.hornAt(false)
  if (e.kind === 'meeting') meet(e.meeting, e.beat)
  if (e.kind === 'midnight' && trip.phase === 'ride') {
    const both = { name: newYear()[ui.lang], line: '00:00' }
    director.say({ kind: 'place', read: 2.6, linger: 1.4, wait: 12, on: () => ui.caption(both), off: () => ui.caption(undefined) })
  }
  if (e.kind === 'home') void home(visit.signal)
}

/** They write while you are still tying things on, too. */
let jotted = 0
/** Until when the last one stays at the least. */
let staying = 0
/** What they have written so far, before you set off. */
const heard = new Set<Message>()
function jot(message: Message | undefined, seconds = 5): void {
  if (!message) return
  jotted++
  heard.add(message)
  staying = performance.now() + 4000
  ui.note(message)
  if (seconds < Infinity) {
    sound.letter(message.who)
    later(seconds)
  }
}
/** Then the note on the page goes, if it is still the same one. */
function later(seconds: number): void {
  const mine = jotted
  const { signal } = visit
  waits(signal)(seconds).then(() => trip.phase === 'pack' && mine === jotted && ui.note(undefined)).catch(unlessOver(signal))
}

/** Few find the basket by themselves. */
function fitsTheBasket(): boolean {
  if (saved.trips || !trip.next || GIFTS[trip.next].w > 0.36) return false
  return !trip.aboard.concat(trip.gifts.filter((g) => g.state === 'loose')).some((g) => g.body.getPosition().x - trip.x > 0.55)
}

/** Every other noise on this road is a noise. This one is a word, for whoever has let go in time. */
const PRAISE: Record<Lang, readonly [string, string]> = { vi: ['ÊM!', 'ÊM RU!'], en: ['SMOOTH!', 'SILKY!'] }
const BUSY: ReadonlySet<string> = new Set(['measure', 'board', 'helmet', 'go'])
/** Somebody you meet does the next thing. */
function meet(m: (typeof trip.meetings)[number], beat: string): void {
  if (m.who === 'police') {
    if (beat === 'whistle') director.hold('police', true)
    if (beat === 'gone') {
      silence()
      director.hold('police', false)
      save({ met: true })
      return
    }
    const said = officers(beat, trip)
    // While they are busy you may finish reading what they have said.
    if (!said) return BUSY.has(beat) ? undefined : silence()
    says(said.who, said, VOICES[said.who])
    if (said.who === 'goat') trip.aboard.some((g) => g.id === 'goat') ? sound.bleat() : sound.bark(0)
  }
  // First she signals. The rest is not said before she has done it.
  if (m.who === 'ninja' && m.look === 0 && beat === 'signal') {
    const { name, signals, turns } = NOTES.ninja
    let said: Line | undefined
    let up = 0
    const show = (line: Line): void => {
      up = performance.now()
      ui.caption({ name: name[ui.lang], line: (said = line)[ui.lang] }, slim())
    }
    director.say({ kind: 'aside', read: 1.2, linger: 9, wait: 2, on: () => show(signals), off: () => ui.caption(undefined), over: () => {
      // She does not wait for anybody to finish reading, so the words may come a moment after her.
      if (said === signals && (m.beat === 'turns' || m.beat === 'gone') && performance.now() - up > 1400) show(turns)
      return said === turns && m.beat === 'gone' && m.since > 0.7 && performance.now() - up > 1600
    } })
  }
  if (m.who === 'friend') {
    const said = friend(m, !!saved.trips)
    if (said) speech(said.who, said, VOICES[said.who], { stay: Math.max(2.4, reading(said[ui.lang])), wait: 1 })
  }
  if (m.who === 'coach' && beat !== 'horn') director.pass(beat === 'pass')
  if (m.who === 'house') {
    // You promised to beep. They did not know that anybody had.
    director.hold('house', beat !== 'quiet' && beat !== 'gone')
    const said = couple(beat)
    if (said) says(said.who, said, VOICES[said.who])
    else if (beat !== 'quiet') silence()
  }
  if (m.who === 'dad') {
    if (beat === 'sit') return
    director.clear()
    director.hold('dad', true)
    ui.note(undefined)
    const said = GATE[beat]
    if (said) says('dad', said, 116)
    else silence()
    // Not across the name of the village.
    if (beat === 'push') plan.push({ x: LENGTH - 4.4, say: () => ui.caption(ui.words.home) })
  }
}

function beep(): void {
  if (trip.phase !== 'ride') return
  if (trip.x > EARSHOT[0] && !trip.beeped) trip.beep()
  else sound.horn()
}

/** The officers are talking to you, or Dad is, or two people at a gate. */
const talking = (): boolean => trip.meetings.some((m) => m.state === 'on' && ((m.who === 'police' && m.beat !== 'gone') || (m.who === 'dad' && m.beat !== 'sit') || listens(m, trip.x)))

/** Whoever has held on for two seconds knows how it works, and may play with the throttle as they like. */
let knows = false
/** The only thing there is to learn on this road: hold on, and let go. */
function lesson(dt: number): void {
  const { gas: on, speed, x } = trip
  if (on) pressed += dt
  if (on && (lasts += dt) > 0.9) taps = 0
  knows ||= lasts > 2
  if (!on && lasts) [taps, lasts] = [lasts < 0.5 ? taps + 1 : 0, 0]
  if (talking() || postcard || x > LENGTH - 14) return ui.ring(undefined)
  const pupil = !saved.trips
  let what: 'hold' | 'release' | undefined
  if (trip.stand !== undefined) what = shouts >= (pupil ? 1 : 2) ? 'release' : pressed < 1.4 || !on ? 'hold' : undefined
  else if (pupil && on && speed > 4.4 && x < 200) {
    // Once or twice more, where it matters.
    const next = trip.road.hazards.find((h) => h.x > x)
    if (next && next.x - EDGE[next.kind] - x < 12) what = 'release'
  }
  // Whoever is waiting for what they have lost is doing the right thing. But nobody comes before you have touched the page again.
  const waiting = !back && (trip.helper || (trip.owes && trip.alone && trip.clear))
  idle = on || trip.blocked || speed > 0.3 || waiting ? 0 : idle + dt
  if (!what && (idle > 2.4 || (pupil && !on && speed < 2.4 && x < 60 && x > 0.5 && !trip.blocked))) what = 'hold'
  // Some only ever tap. That works, but it takes them until the New Year. Over a bump it is just right.
  if (!what && !knows && taps > 5 && speed < 4.5 && !trip.blocked && !trip.road.hazards.some((h) => h.safe && h.x > x - 7 && h.x < x + 14)) what = 'hold'
  ui.ring(what, finger ?? { x: view.w * (view.w > view.h * 1.1 ? 0.62 : 0.68), y: view.h * (view.w > view.h * 1.1 ? 0.8 : 0.85) })
}

/** Between the mouth of the cave and the first light in it there is nothing to see. */
const PITCH = ((x: number) => [x - 7.5, x + 2.5] as const)(PLACES.find((p) => p.id === 'doong')!.from)

/**
 * Whoever stands still long enough gets a postcard, also while a flock goes by. But first somebody brings what you have lost. Only whoever
 * comes back to a ride gets it at once: on it they can begin anew, and it says how to go on.
 */
function look(dt: number): void {
  const flock = trip.road.hazards.some((h) => !h.safe && h.x > trip.x && h.x < trip.x + 8)
  const standing = trip.speed < 0.25 && !trip.gas && (flock || !trip.blocked) && (back || (!trip.helper && !trip.owes)) && !talking() && trip.stand === undefined && trip.x > 24 && trip.x < LENGTH - 14 && !(trip.x > PITCH[0] && trip.x < PITCH[1])
  rest = standing ? rest + dt : 0
  if (postcard && !standing) return pocket()
  if (!postcard && rest > 1.15) {
    postcard = view.looking = true
    director.hold('card', true, true)
    const place = view.region
    // What the road has kept to itself, or the back of what it has said.
    const turn = (saved.trips ?? 0) % 2
    ui.postcard(place, ui.words.lines[place][SPOKEN.has(place) ? 1 - turn : turn]!, address, back)
    if (!back) sound.stamp()
    if (!saved.seen?.includes(place)) save({ seen: [...(saved.seen ?? []), place] })
    if (photo === 'asked') photo = 'taken'
  }
  // It comes and goes, so that there is a moment for a picture without it.
  const since = postcard && (rest - 4.5) % 11
  if (since !== false) ui.say(since > 0 && since < 3.6 && !trip.blocked ? 'onward' : undefined)
  if (trip.gas) handed = 0
  // The first two are brought to you wherever you are. After that you have to know what to do.
  if (!told && !saved.waited && trip.alone && trip.owed && trip.clear && trip.calm > 1.5 && !trip.helper) {
    told = true
    advise('lost')
  }
}
/** Behind the last pass people speak like your mother. */
const NORTH = PLACES.find((p) => p.id === 'karst')!.from

/** Back on the road. */
function pocket(): void {
  if (!postcard) return
  postcard = view.looking = back = false
  rest = 0
  ui.postcard(undefined)
  ui.say(undefined)
  director.hold('card', false)
  if (photo === 'taken') {
    photo = undefined
    note(PHOTO_BACK)
  }
}

let bears: number | undefined
/** The child on the other motorbike has a question. */
function nearly(): void {
  if (bears === view.bears) return
  bears = view.bears
  // You know how that goes.
  if (bears === undefined || saved.trips) return
  const [first, answer] = NEARLY[bears]!
  if (answer) speech('bear', first!, 340, { stay: 1.5, wait: 3, then: voice('bear', answer, 132, { stay: 1.5 }) })
  else speech('bear', first!, 132, { stay: 1.7, wait: 3 })
}

// Home --------------------------------------------------------------------------------------------

let homeSince = 0
let evening: 'yard' | 'midnight' | 'after' | 'bye' = 'yard'
/** Ends the goodbye, once you know it by heart. */
let away: (() => void) | undefined

/** What both of the scenes at home need from whoever plays them. */
function stagehand(signal: AbortSignal): Crew {
  const wait = waits(signal)
  return {
    view, sound, wait, until: until(signal), words: () => ui.words,
    say: async (who, line) => {
      const words = typeof line === 'function' ? line() : line[ui.lang]
      talker = who
      ui.speech(words)
      unread(words)
      hang()
      sound.mutter(words, { you: 0, dad: 116, mum: 232, gran: 190, ti: 372, sister: 262, goat: 0, dog: 0, puppy: 0, scooter: 0, bucket: 0, table: 0 }[who], 0.3)
      await wait(reading(words))
      silence()
      await wait(0.22)
    },
    caption: (name, line = '') => ui.caption(name === undefined ? undefined : { name, line }, 0, false, name !== String(trip.arrived?.gifts.length)),
    leaf: (day) => ui.leaf(day),
    flick: (day) => ui.flick(day),
    radio: (message) => {
      ui.note(message)
      if (message) sound.letter(message.who)
    },
    ask: async (question, answer) => {
      talker = 'mum'
      ui.speech(question[ui.lang])
      // The button is there for whoever wants to answer. A touch somewhere else may be an old habit.
      settled = performance.now() + 2400
      hang()
      sound.mutter(question[ui.lang], 232, 0.3)
      await wait(0.7)
      ui.askEaten(answer)
      // Nobody has to answer. She knows.
      await wait(9)
      ui.askEaten(undefined)
      silence()
    },
  }
}

async function home(signal: AbortSignal): Promise<void> {
  const wait = waits(signal)
  const packed = trip.packed!
  const arrived = trip.arrived!
  const ids = arrived.gifts.map((k) => k.id)
  const trips = saved.trips ?? 0
  const late = trip.clock >= MIDNIGHT
  const at = clock()
  const lost = [...trip.lostIn.keys()].filter((id) => !ids.includes(id) && id !== 'goat')
  const chance = rng(trip.seed + ids.length)
  const others = shuffle(chance, ids.filter((id) => id !== 'goat'))
  // What reads well on a card comes first.
  const about = [...others].sort((a, b) => CARD_LINES.indexOf(a) - CARD_LINES.indexOf(b)).slice(0, 3)
  // After the last bridge there was nobody left to bring anything back. She came along that lane as well.
  const last = lost.filter((id) => trip.lostIn.get(id) === 'village')
  const picked = shuffle(chance, last.length ? last : lost)[0]
  const place = picked && trip.lostIn.get(picked)!
  const friend = ui.isDared ? dare : undefined
  let n = ids.length
  try {
    homeSince = performance.now()
    trip.gas = false
    director.clear()
    director.hold('home', true)
    ui.phase('home')
    view.shot = 'helmet'
    evening = 'yard'
    const crew = stagehand(signal)
    const { say } = crew
    await homecoming({
      ...crew,
      midnight: () => {
        trip.clock = MIDNIGHT
        evening = 'midnight'
        sound.hush(0)
        notice({ kind: 'midnight' })
        ui.caption({ name: '00:00', line: newYear()[ui.lang] })
        after(3.2, () => !signal.aborted && ui.caption(undefined))
      },
      back: () => ui.caption({ name: String(++n), line: ui.words.of(packed.gifts.length, friend) }),
    }, { trip, trips, late, friend, packed: packed.gifts.length, home: ids, about: about.slice(0, 1), picked: picked && place ? { id: picked, place } : undefined })

    // Smile!
    silence()
    ui.caption(undefined)
    // There is one of those in every family photograph.
    if (view.yard.has('you')) view.yard.put('you', { pose: 'youBlink' })
    const yard = view.photograph(504, 434, 'yard')
    ui.flash()
    sound.shutter()
    // The flute waits for the others to finish.
    evening = 'after'
    sound.hush(0)
    // Behind the white of the flash everybody has sat down.
    seated(view, trip)
    save({ trips: trips + 1, ride: undefined, ...(n > (saved.best ?? 0) ? { best: n } : {}) })
    const goat = ids.includes('goat') && trip.helmet === 'goat'
    const complete = packed.gifts.length >= 5 && n >= packed.gifts.length
    const print = async () => {
      for (;;) {
        const t = ui.words
        const quote = goat ? HOME.helmet[ui.lang] : about[0] ? t.mum.about[about[0]] : t.mum.none
        const link = ours ? new URL(`${ui.lang === 'vi' ? 'vi/' : ''}?trip=${trip.seed}&got=${n}`, root).href : ''
        const headline = t.shareText(packed.gifts.length, n, !!link)
        const facts = friend === undefined ? t.result(packed.gifts.length, n) : t.against(friend, n)
        const card = await printCard(t, { yard, departure, quote, facts, complete, clock: `${at} · ${t.year(new Date())}`, address })
        signal.throwIfAborted()
        // Printing takes a moment, and the language may have changed meanwhile.
        if (t === ui.words) return { t, card, link, text: `“${quote}” ${headline}` }
      }
    }
    const show = ({ card, link, text }: Awaited<ReturnType<typeof print>>): void => {
      ui.phase('card')
      ui.finish(card, link, text, { home: n, best: saved.best ?? 0, seen: saved.seen ?? [] })
      makeRoom()
    }
    // Dinner is as long as it is, however fast the phone. The card is printed under the table.
    await wait(0.5, true)
    const printed = print()
    printed.catch(() => undefined)
    await wait(1, true)
    await say('mum', HOME.sit)
    sit(crew)
    await wait(trips ? 1.1 : 2.4)
    const first = await printed
    show(first.t === ui.words ? first : await print())
    reprint = async () => show(await print())
    sound.hush(0)
    void afterwards(signal)
  } catch (stop) {
    if (!signal.aborted) throw stop
  }
}

/** Beside the finished card there has to be room for the family, also when somebody turns their phone. */
function makeRoom(): void {
  view.beside = ui.isFinished && canvas.clientWidth > canvas.clientHeight * 1.1 ? ui.cardWide + 40 : 0
}

/** "Next Tết". But first you have to go, and they do not let you go with nothing. */
async function leave(next: number): Promise<void> {
  // It has not come over the line. Then you just go.
  if (trip.phase !== 'home' || !LANDS.morning || !COMPANIES.goodbye) return start(next)
  visit.abort()
  visit = new AbortController()
  const { signal } = visit
  reprint = undefined
  homeSince = performance.now()
  settled = 0
  silence()
  ui.phase('home')
  view.beside = 0
  evening = 'bye'
  sound.hush(0)
  const first = !saved.left
  const known = new Promise<void>((done) => (away = first ? undefined : done))
  try {
    await Promise.race([goodbye(stagehand(signal), first, saved.trips ?? 1), known])
    save({ left: true })
    start(next)
    ui.flick(undefined)
  } catch (stop) {
    if (!signal.aborted) throw stop
  } finally {
    away = undefined
  }
}

/** Somebody had left the light on. Now everybody is in, and it can go out. The fireworks go on for a while. */
async function afterwards(signal: AbortSignal): Promise<void> {
  const wait = waits(signal)
  try {
    await wait(2.6)
    view.sleep()
    view.bulb = false
    sound.click()
    await wait(1.5)
    for (let i = 0; i < 6; i++) {
      view.celebrate(3)
      sound.firework(0.4, 0.35)
      await wait(5)
    }
  } catch (stop) {
    if (!signal.aborted) throw stop
  }
}

/** A tap brings on the next line. Someone who rides by tapping is still tapping when they arrive, so not at once. */
function nudge(): void {
  if (!ripe()) return
  if (view.inside) return skip()
  if (trip.phase === 'home' && performance.now() - homeSince > 900) (away ?? skip)()
  if (trip.phase === 'ride' && talking()) trip.hurry()
}

// Hands -------------------------------------------------------------------------------------------

/** Everything pressing on the picture, and the one that aims. Any finger will do for riding. */
const down = new Set<number>()
let aimer: number | undefined
/** Where the finger is, for whatever wants to be near it or out of its way. */
let finger: { x: number; y: number } | undefined
/** Whether the aiming finger has been near the bike. A palm that rests on the edge of a phone drops nothing. */
let aimed = false
const keys = new Set<string>()
const RIDE = ['Space', 'ArrowRight', 'ArrowUp', 'Enter']

function gas(): void {
  if (view.inside) return
  const was = trip.gas
  trip.gas = trip.phase === 'ride' && (down.size > 0 || RIDE.some((k) => keys.has(k)))
  if (!trip.gas || was) return
  pocket()
  back = false
}

/** From now on this finger belongs to the picture, wherever it landed. */
function grip(e: PointerEvent): void {
  try {
    canvas.setPointerCapture(e.pointerId)
  } catch {
    // Synthetic pointers cannot be captured.
  }
  down.add(e.pointerId)
  finger = { x: e.clientX, y: e.clientY }
  gas()
}

function land(e: PointerEvent): void {
  sound.wake()
  if (e.button === 2) return turn()
  if (e.button) return
  nudge()
  grip(e)
  if (aimer === undefined || !aimed) {
    aimer = e.pointerId
    aimed = false
    aim(e)
  }
}

function aim(e: PointerEvent): void {
  if (view.inside) return
  const near = view.point(e.clientX)
  aimed ||= near || e.pointerType === 'mouse'
}

function letGo(): void {
  down.clear()
  keys.clear()
  aimer = undefined
  held = 0
  gas()
}

canvas.addEventListener('pointermove', (e) => {
  if (down.has(e.pointerId)) finger = { x: e.clientX, y: e.clientY }
  if (aimer === undefined ? !down.size : e.pointerId === aimer) aim(e)
})
canvas.addEventListener('pointerdown', (e) => land(e))
const lift = (e: PointerEvent, on: boolean): void => {
  if (!down.delete(e.pointerId)) return
  if (e.pointerId === aimer) {
    aimer = undefined
    if (on && aimed) drop()
  }
  gas()
}
addEventListener('pointerup', (e) => lift(e, true))
addEventListener('pointercancel', (e) => lift(e, false))
// The right button turns a gift. On the finished picture and on addresses it opens the menu that can save or copy them.
addEventListener('contextmenu', (e) => (e.target as Element).closest?.('img, a, .address') || e.preventDefault())
// An iPhone lets sound begin when a finger leaves the glass, not when it lands.
for (const type of ['pointerup', 'click']) addEventListener(type, () => sound.wake(), { capture: true })
addEventListener('blur', letGo)
/** In a view that has no size yet nobody can see anything. */
const unseen = (): boolean => !canvas.clientWidth || !canvas.clientHeight
let blank = unseen()
const resized = (): void => {
  blank = unseen()
  view.stale = true
  ui.fit()
  measure()
  makeRoom()
}
addEventListener('resize', resized)
new ResizeObserver(resized).observe(canvas)
addEventListener('keyup', (e) => {
  keys.delete(e.code)
  held = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
  gas()
})
addEventListener('keydown', (e) => {
  // A Mac says nothing about other keys let go while Command is down.
  if (e.metaKey || e.ctrlKey || e.altKey) return letGo()
  if (document.querySelector('dialog[open]')) return
  const onButton = e.target instanceof HTMLButtonElement
  const press = (e.code === 'Space' || e.code === 'Enter') && !onButton
  sound.wake()
  if (view.inside) return press && !e.repeat ? (e.preventDefault(), answered()) : undefined
  // Whoever has gone to a button with the Tab key wants the button, also on the road.
  if (onButton && trip.phase === 'ride' && (e.code === 'Space' || e.code === 'Enter')) return
  if (!onButton || trip.phase === 'ride') keys.add(e.code)
  if (trip.phase === 'pack') {
    held = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
    if (e.repeat) return press ? e.preventDefault() : undefined
    if (e.code === 'KeyR' || e.code === 'ArrowUp') turn()
    if (press || e.code === 'ArrowDown') {
      e.preventDefault()
      if (trip.next) drop()
      else if (e.code === 'Enter') go()
    }
  } else if (trip.phase === 'ride') {
    if (e.code === 'KeyH' && !e.repeat) beep()
    if (!RIDE.includes(e.code)) return
    e.preventDefault()
    if (!e.repeat) nudge()
    gas()
  } else if (press && !e.repeat) nudge()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo()
    jotDown()
    sound.rest()
  } else if (!sound.muted) sound.wake()
})

// Time --------------------------------------------------------------------------------------------

let last = performance.now()
let spare = 0
let frames = 0
/** Counting starts once everything has warmed up. */
let since = last + 3000
/** Fewer than 25 frames a second: this phone cannot keep up, so the picture gets coarser. */
function pace(now: number): void {
  // Coming back from another app says nothing about the phone.
  if (now - last > 1000) [frames, since] = [0, now]
  if (now < since) return
  frames++
  if (now - since < 2500) return
  const rate = frames / (now - since)
  quick = rate > 0.045 ? quick + 1 : 0
  if (rate < 0.025) view.coarser()
  ;[frames, since] = [0, now]
}

/** What there is to play just now. */
function score(): void {
  const { x, phase, dad } = trip
  const place = view.inside || phase === 'pack' ? PLACES[0]! : phase === 'home' ? PLACES.at(-1)! : PLACES.find((p) => x < p.to) ?? PLACES.at(-1)!
  const from = Math.max(0, place.from)
  const gate = phase === 'ride' && dad.beat !== '' && dad.beat !== 'sit'
  sound.play({
    place: phase === 'home' && evening === 'bye' && view.leaving ? 'morning' : place.id,
    phase: view.inside ? 'room' : gate ? 'gate' : phase === 'home' ? evening : phase,
    progress: Math.min(1, Math.max(0, (x - from) / (Math.min(place.to, GATE_STOP) - from))),
    calm: phase === 'ride' && !gate && talking() ? 0.35 : 0,
    show: view.show,
    // With the engine off one hears the rain, the frogs and the pot.
  }, view.inside || (phase === 'home' && evening === 'midnight') ? 1 : gate || phase === 'home' ? (talker ? 0 : -0.66) : talker ? 0.5 : 0)
}

/** The place itself has something to say, and so has the load. */
let before: typeof view.noises = { water: false, beard: false, coat: false, snack: false }
function noises(): void {
  const now = view.noises
  if (now.water && !before.water) sound.spray()
  if (before.beard && !now.beard) sound.quench()
  if (now.snack && !before.snack) sound.munch()
  if (before.coat !== now.coat && trip.phase === 'ride') sound.cloth()
  before = now
}

function frame(now: number): void {
  // First of all, so that one bad frame cannot stop the game.
  requestAnimationFrame(frame)
  pace(now)
  const passed = Math.max(0, (now - last) / 1000)
  const dt = Math.min(0.05, passed)
  last = now
  if (blank) return
  for (const clock of [...clocks]) {
    clock.left -= Math.min(0.25, passed)
    if (clock.left > 0 || !clocks.delete(clock)) continue
    clock.ring()
  }
  if (view.inside) {
    score()
    sound.rehearse(4)
    view.draw(0, dt)
    return ui.light(view.air)
  }
  if (held) view.hold.x = Math.min(1, Math.max(-1.75, view.hold.x + held * dt * 1.5))
  for (spare += dt; spare >= DT; spare -= DT) {
    if (spare < DT * 2) view.remember()
    trip.step()
  }
  for (const e of trip.drain()) notice(e)
  view.headroom = headroom()
  if (trip.phase === 'ride') {
    // In steps of five minutes. Nobody promises more than that.
    ui.figures(trip.x, trip.aboard.length, trip.packed!.gifts.length, kmLeft(trip.x), clock(Math.floor(trip.due * 12 + 0.001) / 12 + 0.001), trip.due > MIDNIGHT - 0.5)
    while (plan[0] && plan[0].x <= trip.x) plan.shift()!.say()
    // The family takes its place while you are still in the lane.
    if (trip.x > LENGTH - 46 && !view.yard.has('mum')) waiting(view)
    if (trip.dad.beat === 'push') greeting(view, trip, !saved.trips)
    ui.hornAt(!trip.beeped && trip.x > EARSHOT[0] && trip.x < EARSHOT[1])
    if (stale) jotDown()
    look(dt)
    lesson(dt)
    nearly()
  }
  if (trip.phase === 'home' && trip.clock < MIDNIGHT - 0.02) trip.clock = Math.min(MIDNIGHT - 0.02, trip.clock + dt * Math.max(0.3, (MIDNIGHT - trip.clock) / 6))
  director.tick(dt)
  watching?.()
  const off = view.leaving?.you
  if (off) sound.putter(off.speed, off.speed < 4, off.going && off.at > LENGTH - 24)
  else sound.putter(trip.speed, trip.gas, trip.phase === 'ride' && trip.dad.beat !== 'push')
  sound.grind(trip.phase === 'ride' && trip.stand !== undefined ? Math.min(1, trip.speed / 2.5) : 0)
  score()
  view.draw(spare / DT, dt)
  if (view.rested) {
    sound.rehearse(3)
    papers.work(3)
  }
  noises()
  hang()
  ui.further(!!talker && ripe() && (trip.phase === 'home' || talking()))
  ui.light(view.air)
  if (trip.phase === 'ride') ui.ground(view.toPage(trip.x, trip.road.y(trip.x)).y)
}

const { ride } = saved
let resumed = false
if (ride && ride.road === ROAD && Date.now() - ride.when < 86_400_000 && (seed === ride.seed || !asked.get('trip'))) {
  const today = seed
  try {
    await goOn(ride)
    resumed = true
  } catch {
    // It has been put down in some other version of the game. Then the trip begins anew.
    seed = today
    save({ ride: undefined })
  }
}
// Whoever has never been here meets Mum first, also when a friend has sent them.
if (!resumed && saved.trips) start(seed)
else if (!resumed) {
  // There has to be a trip, even while you are still in your room.
  start(seed)
  void room(visit.signal).catch(unlessOver(visit.signal))
}
requestAnimationFrame(frame)
const all = arrive()

if (import.meta.env.DEV) {
  // For looking at any moment of a trip while working on it: game.pack(9); game.ride(250)
  const { careful } = await import('./dev.ts')
  await Promise.race([all, patience(17)]).catch(() => undefined)
  const tools = careful(() => trip, () => go(), (e) => notice(e))
  /** Whoever jumps has not heard what there was to say on the way. */
  const ride = (x: number): void => {
    tools.ride(x)
    plan = plan.filter((p) => p.x > x)
    director.clear()
    silence()
  }
  Object.assign(window, { game: { get trip() { return trip }, view, ui, sound, director, start, leave, go, notice, answered: () => ((replying = true), answered()), ...tools, ride } })
}
