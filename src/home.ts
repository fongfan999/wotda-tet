import type { GiftId } from './sim/gifts.ts'
import { LENGTH, type PlaceId } from './sim/road.ts'
import { PARKED, PORCH } from './sim/meetings.ts'
import type { Trip } from './sim/trip.ts'
import { MUM_X, PUT_DOWN } from './scene.ts'
import type { Sound } from './sound.ts'
import { FRIDGE, SCENE, LEAVE, LEAVING, found, radioHome, snoring, type Line, type Message } from './story.ts'
import { WORDS, daysLeft, tetDay, yearLong, type Words } from './text.ts'
import { CALENDAR, type View } from './view.ts'
import { COMPANIES } from './cast/index.ts'
import { CARRIED, HANGS } from './view/load.ts'
import { FAR_EDGE } from './view/road.ts'
import type { ActorId, Part } from './view/yard.ts'

/** What the script of the last scene needs from whoever plays it. A tap ends whatever is being waited for. */
export interface Stagehand {
  readonly view: View
  readonly sound: Sound
  readonly words: () => Words
  wait(seconds: number): Promise<void>
  /** Until something has happened, or a tap says that it need not be watched any longer. */
  until(happened: () => boolean): Promise<void>
  say(who: ActorId, line: Line): Promise<void>
  /** Big, at the top of the page. */
  caption(name?: string, line?: string): void
  /** A page comes off the calendar. */
  leaf(day: number | undefined): void
  /** And here they come off one after another. */
  flick(day: number | { left: number } | undefined): void
  /** Something comes in over the police radio. */
  radio(message: Message | undefined): void
  /** Mum's question. It waits for you. */
  ask(question: Line, answer: Line): Promise<void>
  /** The year ends. */
  midnight(): void
  /** Another one that is home after all. */
  back(): void
}

/** The year ends only once, and nobody comes back on the fifth morning. */
export type Crew = Omit<Stagehand, 'midnight' | 'back'>

export interface Facts {
  trip: Trip
  /** How many times you have come home before. */
  trips: number
  late: boolean
  packed: number
  /** What a friend has got home of the same load. */
  friend: number | undefined
  home: readonly GiftId[]
  /** What Mum has something to say about, and what your sister picked up on the way. */
  about: readonly GiftId[]
  picked: { id: GiftId; place: PlaceId } | undefined
}

/** How far back from the edge of the road somebody stands: on your side of the bike, right at the edge, by the house, or up on its floor. */
const HERE = -0.03
const NEAR = FAR_EDGE * 0.5
const DEEP = FAR_EDGE * 1.25
const FLOOR = 0.5
/** Where your sister unpacks herself, where Mum lays the table, and Gran's stool by the fire. */
const SISTER = LENGTH + 6.6
const TRAY = LENGTH + 7.65
const STOOL = LENGTH + 10.5
/** Where they sit down in the end. */
const TABLE = LENGTH + 6.4
/** You, off your motorbike after all those kilometres, with your helmet in your hand. */
const YOU = { company: 'you', stride: ['youWalk0', 'youWalk1'], pace: 2.3 } as const

/** The goat on its own four feet, with whatever it has on its head. */
const onFoot = (helmet: boolean): Partial<Part> => ({
  company: 'animals', flip: false, pose: helmet ? 'goatStandHelmet' : 'goatStand', stride: helmet ? ['goatHelmet0', 'goatHelmet1'] : ['goatWalk0', 'goatWalk1'],
})

/** Everybody takes their place while you are still on the road, and pretends to be there by chance. */
export function waiting({ yard }: View): void {
  yard.put('mum', { pose: 'mumWait', at: MUM_X, flip: true, stride: ['mumCome', 'mumCome1'] })
  yard.put('gran', { pose: 'granSleep', at: STOOL, up: DEEP, flip: true })
  // He is behind the door post, where nobody can see him.
  yard.put('ti', { pose: 'tiPeek', at: LENGTH + 7.94, up: FLOOR, stride: ['tiRun0', 'tiRun1'], pace: 3.4 })
  yard.put('dog', { ...GREETS, at: LENGTH + 4.2, up: NEAR, stride: ['dogRun0', 'dogRun1'], pace: 4.4 })
}
const WAG = ['dogWag0', 'dogWag1', 0.17] as const
/** In front of you, whichever way you go. */
const [GREETS, LEADS] = [{ flip: true, pose: 'dogWag0', idle: WAG }, { flip: false, pose: 'dogRun0', idle: ['dogRun0', 'dogRun1', 0.1] }] as const

/** Dad is pushing, and now they can see who it is. */
export function greeting(view: View, trip: Trip, first: boolean): void {
  const { yard } = view
  if (!yard.has('mum')) waiting(view)
  const she = trip.meetings.find((m) => m.who === 'ninja' && m.look === 2)
  if (she && she.beat === 'parked' && she.since > 0.4) arrive(view, trip, first)
  if (trip.x < LENGTH - 4.6) return
  // It has run out to meet you, and now it shows you the way.
  const to = Math.min(trip.x + 1.9, PORCH + 1.55)
  yard.put('dog', { to, up: -0.12, ...(trip.speed > 0.3 && to < PORCH + 1.55 ? LEADS : GREETS) })
  if (trip.x > LENGTH - 3.4) yard.put('mum', { pose: 'mumWave0', idle: ['mumWave0', 'mumWave1', 0.2] })
}

/** The woman in all those clothes gets off, and walks up to your house as if she lived there. */
function arrive({ yard }: View, trip: Trip, first: boolean): void {
  for (const m of trip.meetings) if (m.who === 'ninja') m.state = 'over'
  if (yard.has('scooter')) return
  yard.put('scooter', { company: 'ninja', pose: 'sisterBike', at: PARKED, up: DEEP })
  yard.put('sister', { company: 'ninja', pose: first ? 'sister0' : 'sister2', at: PARKED + 0.2, to: SISTER, up: DEEP, pace: 2.7, flip: true })
}

/**
 * The last scene. They take your bags, look you up and down, and ask whether you have eaten. Nobody says that they have missed you.
 * The first time it takes its time. After that everybody knows their part.
 */
export async function homecoming(s: Stagehand, f: Facts): Promise<void> {
  const { view, sound, wait, say } = s
  const { yard, load } = view
  const { trip } = f
  const first = !f.trips
  const bike = trip.x
  const put = yard.put.bind(yard)
  const words = (pick: (t: Words) => string): Line => ({ vi: pick(WORDS.vi), en: pick(WORDS.en) })
  const helmet = trip.helmet === 'goat'

  if (!yard.has('mum')) waiting(view)
  arrive(view, trip, first)
  put('dad', { pose: 'dadLook', at: Math.min(bike - 2.1, trip.dad.at + 0.1), flip: false })
  put('dog', { to: bike + 1.6, up: -0.12, ...GREETS })
  put('mum', { pose: 'mumHands', to: bike + 0.78, up: HERE, pace: 2.4 })
  await say('mum', words((t) => (f.late ? t.mum.late : t.mum.hello)))
  await wait(first ? 1.1 : 0.5)

  // Nobody looks at you just now, so you get off.
  if (COMPANIES.you) {
    load.off = true
    put('you', { ...YOU, pose: 'youOff', at: bike + 0.34, up: FAR_EDGE * 0.9 })
  }
  await (first ? unwrap(s, bike) : meetAgain(s, bike, f.late))
  await count(s, f, words, helmet)

  // Something is missing, and she has had it under her seat since yesterday.
  if (f.picked) {
    const { id, place } = f.picked
    view.shot = 'found'
    put('dad', { to: LENGTH + 6.55, pace: 3 })
    put('sister', { pose: 'sisterGift', to: bike + 3.15, flip: true, up: FAR_EDGE * 0.8 })
    await wait(0.5)
    // It has to be there before she says "this".
    if (id !== 'goat') {
      load.unload(trip, id, { x: bike + 2.95, y: trip.road.y(bike) + 0.95, a: 0 }, [bike + 2.45 - LENGTH, -0.05])
      put('sister', { pose: 'sister4' })
    }
    await say('sister', id === 'fridge' ? FRIDGE : found(place))
    s.back()
    sound.pluck(8)
    await wait(1.4)
    s.caption()
    if (id !== 'goat') load.unload(trip, id)
  }

  if (first && !f.late) await lastMinute(s, f)
  else {
    if (f.late && trip.gifts.some((g) => g.id === 'goat')) {
      // Whoever is first through the door after midnight brings the luck of the year. Usually somebody is asked beforehand.
      load.down = true
      view.shot = 'whole'
      put('goat', { ...onFoot(helmet), ...(yard.has('goat') ? {} : { at: bike - 0.4 }), to: LENGTH + 8.5, up: NEAR, pace: 2.9 })
      put('mum', { pose: 'mumSmile', to: bike + 1.7, flip: false })
      await wait(1.7)
      sound.bleat()
      await say('dad', tetDay(0, new Date()).getUTCFullYear() === 2027 ? SCENE.first : SCENE.firstAny)
    }
    // Everybody knows the way in, and the bowl has been ready for an hour.
    const up = { up: DEEP, pace: 3.2 }
    put('dad', { ...up, pose: 'dadStand', to: CALENDAR - 0.75, flip: true })
    if (yard.has('you')) put('you', { up: DEEP, pose: 'youStand', to: CALENDAR + 0.72, flip: false })
    put('mum', { ...up, pose: 'mumServe', to: TRAY - 0.05, up: NEAR * 0.8, flip: true })
    put('sister', { ...up, pose: 'sister5', to: LENGTH + 8.75, flip: false })
    put('ti', { ...up, pose: 'tiStand', to: LENGTH + 9.5, flip: false })
    put('gran', { pose: 'granCake' })
    put('dog', { to: LENGTH + 4.6, flip: false, up: NEAR })
    // Somebody has told on her.
    if (snoring(f.trips)) {
      put('gran', { pose: 'granSleep' })
      view.shot = 'gran'
      await wait(1.2)
      put('gran', { pose: 'granEye' })
      await say('gran', SCENE.awake)
      put('gran', { pose: 'granCake' })
    }
    view.shot = 'bowl'
    await wait(1.1)
    if (f.late) {
      sound.hush(1)
      await say('mum', SCENE.kept)
    }
  }
  sound.hush(1)
  await s.ask(SCENE.eaten, SCENE.notYet)

  // Midnight. Everybody stands where a family stands for a photograph.
  s.caption()
  s.leaf(undefined)
  if (!f.late) s.midnight()
  view.day = 1
  view.shot = 'whole'
  const row = { up: FAR_EDGE * 0.8, pace: 2.8 }
  // Not in front of a teddy bear, nor of the hens. The goat is what everybody will ask about, so it has the free place in the picture.
  put('dog', { to: bike + (load.down ? -0.75 : 0.5), flip: false, up: -0.12 })
  if (load.down) put('goat', { to: bike + 0.8, flip: false, up: -0.14, pace: 3.4 })
  put('dad', { ...row, pose: 'dadLook', to: LENGTH + 4.85, flip: false })
  // With your head back. The sky is behind the house.
  if (yard.has('you')) put('you', { ...row, pose: 'youLook', to: ROW.you, flip: false })
  put('mum', { ...row, pose: 'mumSmile', to: ROW.mum, flip: false })
  put('gran', { ...row, pose: 'granEye', at: ROW.gran, flip: true, up: NEAR })
  put('sister', { ...row, pose: 'sister5', to: LENGTH + 7.85, flip: false })
  put('ti', { ...row, pose: 'tiJump', to: LENGTH + 8.55, flip: true, up: NEAR, pace: 3.4 })
  await wait(f.late ? 1.2 : 3)
  if (helmet && first) {
    // Everybody has been following this.
    s.radio(radioHome(f.home.includes('goat')))
    await wait(5)
    s.radio(undefined)
    await wait(0.5)
  }
  if (!f.home.length) await say('dad', SCENE.dog)
  if (first || f.trips % 2) await money(s)
  await enough(s, words((t) => t.mum.last))
  put('dad', { pose: 'dadLaugh' })
  await say('dad', SCENE.smile)
}

/** Everybody in one row, from the left: Dad, you, Mum, Gran, your sister, Tí. */
const ROW = { you: LENGTH + 5.6, mum: LENGTH + 6.38, gran: LENGTH + 7.12 }

/** She says it once a year, and she has to do something with her hands while she says it. */
async function enough({ view, wait, say }: Stagehand, words: Line): Promise<void> {
  const { yard } = view
  const put = yard.put.bind(yard)
  if (yard.has('you')) {
    view.shot = 'enough'
    put('you', { pose: 'youStand', flip: false })
    // Dad has seen something interesting in the dark.
    put('dad', { pose: 'dadStand', flip: true })
    await wait(0.8)
    yard.remove('you')
    put('mum', { company: 'you', pose: 'youMum', at: (ROW.you + ROW.mum) / 2, flip: false })
    await wait(0.9)
  }
  await say('mum', words)
  await wait(yard.has('you') ? 0.7 : 1.4)
  if (!COMPANIES.you) return
  put('mum', { company: 'family', pose: 'mumSmile', at: ROW.mum, flip: false })
  put('you', { ...YOU, pose: 'youFront', at: ROW.you, up: FAR_EDGE * 0.8, flip: false })
  view.shot = 'whole'
}

/** A red envelope for everybody who is younger. It changes hands quickly. */
async function money({ view, sound, wait, say }: Stagehand): Promise<void> {
  const { yard } = view
  const put = yard.put.bind(yard)
  view.shot = 'money'
  if (yard.has('you')) put('you', { pose: 'youStand' })
  put('gran', { pose: 'granMoney', flip: false })
  put('sister', { to: LENGTH + 8.6 })
  await say('gran', SCENE.lucky)
  put('ti', { pose: 'tiMoney', to: ROW.gran + 0.62, up: NEAR, flip: true, pace: 4.4 })
  sound.pluck(9, 0, 0.12)
  await wait(0.7)
  // Mum is quicker, and she comes from behind.
  put('mum', { pose: 'mumMoney', to: ROW.gran - 0.28, up: DEEP, pace: 3, flip: false })
  await say('mum', SCENE.keep)
  put('mum', { pose: 'mumPocket', to: ROW.mum, up: FAR_EDGE * 0.8 })
  put('ti', { pose: 'tiRobbed' })
  put('gran', { pose: 'granEye', flip: true })
  await wait(1.2)
  put('mum', { pose: 'mumSmile' })
}

/** The picture has been taken, and everybody sits down. There is one place left. */
export function seated(view: View, trip: Trip): void {
  const { yard, load } = view
  // The place that is left is yours, and you stand there with your helmet as if you were visiting.
  for (const id of ['dad', 'mum', 'gran', 'sister', 'ti', 'dog'] as const) yard.remove(id)
  if (yard.has('you')) yard.put('you', { ...YOU, pose: 'youStand', at: TABLE - 2.1, up: NEAR, flip: false })
  yard.put('table', { pose: 'table', at: TABLE, up: NEAR })
  load.aside(trip)
  // The old year is finished.
  if (yard.has('goat')) yard.put('goat', { ...onFoot(trip.helmet === 'goat'), at: LENGTH + 8.75, flip: true, up: NEAR })
  load.off = true
  view.shot = 'table'
  view.cut()
}

/** And then you sit down. It is all you came for. */
export function sit({ view, sound }: Pick<Stagehand, 'view' | 'sound'>): void {
  const { yard } = view
  if (!yard.has('you')) return
  view.shot = 'sat'
  yard.put('you', { pose: 'youSit', at: TABLE - 0.2, up: NEAR * 0.6, stride: undefined })
  sound.cloth()
}

/** Eight pieces come off, and in the middle of them is your little sister. */
async function unwrap({ view, sound, wait, say }: Stagehand, bike: number): Promise<void> {
  const { yard } = view
  const put = yard.put.bind(yard)
  view.shot = 'meet'
  put('dad', { to: LENGTH + 5.45, pace: 3.6 })
  for (const n of [1, 2]) {
    await wait(0.7)
    put('sister', { pose: `sister${n}` })
    sound.cloth()
  }
  put('mum', { pose: 'mumSmile', to: bike + 1.5, up: FAR_EDGE * 0.8, flip: false })
  if (yard.has('you')) put('you', { pose: 'youStand', to: bike + 0.8 })
  put('dad', { pose: 'dadArms', flip: false })
  await wait(0.6)
  put('sister', { pose: 'sister3' })
  sound.cloth()
  await wait(0.5)
  await say('sister', SCENE.signalled)
  await say('sister', SCENE.behind)
  await say('sister', SCENE.holes)
  // Somebody has been standing behind the door post all this time.
  sound.hush(1)
  put('ti', { pose: 'tiStand', to: SISTER + 0.8, up: FAR_EDGE * 0.8, flip: true })
  await say('ti', SCENE.mother)
  yard.remove('sister')
  put('ti', { pose: 'tiHug', at: SISTER + 0.3, flip: false, up: FAR_EDGE * 0.8 })
  await wait(2.2)
  put('sister', { company: 'ninja', pose: 'sister4', at: SISTER, flip: false, up: FAR_EDGE * 0.8 })
  put('ti', { pose: 'tiStand', at: SISTER + 0.85, flip: true })
  await say('sister', SCENE.tall)
  sound.hush(0)
  await say('ti', SCENE.night)
}

async function meetAgain({ view, wait, say }: Stagehand, bike: number, late: boolean): Promise<void> {
  const put = view.yard.put.bind(view.yard)
  view.shot = 'meet'
  put('dad', { pose: 'dadStand', to: LENGTH + 5.45, pace: 3.4 })
  put('mum', { pose: 'mumSmile', to: bike + 1.5, up: FAR_EDGE * 0.8, flip: false })
  put('sister', { pose: 'sister3' })
  await say('sister', late ? SCENE.latest : SCENE.early)
  put('sister', { pose: 'sister4', flip: false })
  if (view.yard.has('you')) put('you', { pose: 'youStand', to: bike + 0.8 })
  put('ti', { pose: 'tiStand', to: SISTER + 0.85, up: FAR_EDGE * 0.8, flip: true })
  await wait(0.5)
  await say('sister', SCENE.taller)
}

/** Mum counts what is left, and has something to say about it. */
async function count(s: Stagehand, f: Facts, words: (pick: (t: Words) => string) => Line, helmet: boolean): Promise<void> {
  const { view, sound, wait, say } = s
  const { yard, load } = view
  const put = yard.put.bind(yard)
  const bike = f.trip.x
  view.shot = 'count'
  // You stand there like a child with its school report. She looks past you.
  if (yard.has('you')) put('you', { to: bike + 0.7 })
  put('mum', { pose: 'mumCount', to: bike + 1.78, flip: true, up: FAR_EDGE * 0.7, idle: ['mumCount', 'mumCount1', 0.42] })
  put('dad', { pose: 'dadLook', to: bike + 2.65, flip: true })
  put('sister', { pose: 'sister5' })
  await wait(0.5)
  // From the top of the tower down, one hand after the other, and each has a note when it has landed. By then the next two are in the air.
  const goat = f.home.includes('goat')
  const top = (id: GiftId): number => f.trip.gifts.find((g) => g.id === id && !g.gone)?.body.getPosition().y ?? 0
  const all = f.home.filter((id) => id !== 'goat').sort((a, b) => top(b) - top(a))
  put('dog', { to: bike + 0.45, flip: false })
  const landed = (i: number): void => {
    s.caption(String(i + 1), s.words().of(f.packed, f.friend))
    sound.rim(0, 0.12)
    sound.pluck(3 + (i % 10), 0, 0.12)
  }
  for (let i = 0; i < all.length + 2; i++) {
    if (all[i]) load.unload(f.trip, all[i])
    if (i === 1 && all.length > 2) view.shot = 'whole'
    if (i > 1 && all[i - 2]) landed(i - 2)
    await wait(CARRIED / 2)
  }
  // Nobody has told the goat.
  if (goat && load.drop(f.trip)) {
    await wait(HANGS * 0.6)
    sound.bleat()
    await wait(HANGS * 0.4 + 0.3)
    landed(all.length)
  } else if (goat) landed(all.length)
  if (!f.home.length && f.packed) s.caption('0', s.words().of(f.packed, f.friend))
  await wait(0.7)
  /** She goes and looks at it, and so do we. */
  const shows = (id: GiftId): void => {
    const [her, it] = [bike + 1.78, id === 'goat' ? bike - 0.6 : LENGTH + PUT_DOWN[id][0]]
    put('mum', { pose: 'mumHands', flip: it < her })
    view.close(Math.min(her, it), Math.max(her, it))
    load.count(id)
  }
  for (const id of f.about) {
    shows(id)
    await say('mum', words((t) => t.mum.about[id]))
  }
  if (goat && helmet) {
    shows('goat')
    await say('mum', SCENE.helmet)
  } else if (goat && !f.about.length) {
    shows('goat')
    await say('mum', words((t) => t.mum.about.goat))
  }
  // You may lose the goat. The goat does not get lost.
  // Nor does it stay in Saigon.
  const fallen = !goat && f.trip.gifts.find((g) => g.id === 'goat')
  view.shot = 'whole'
  if (fallen) {
    await say('mum', words((t) => t.mum.noGoat))
    load.down = true
    put('goat', { ...onFoot(helmet), at: view.stage.span(0.8)[0], to: bike + 2.6, up: -0.16, pace: 3.1 })
    await wait(1.5)
    sound.bleat()
    if (fallen.state === 'lost') s.back()
    sound.pluck(8)
    await say('mum', words((t) => t.mum.itWalked))
  }
  const n = f.home.length
  await say('mum', words((t) => (n >= 10 ? t.mum.many : n >= 5 ? t.mum.some : n ? t.mum.few : t.mum.none)))
  s.caption()
}

/** The last minute of the year. */
async function lastMinute(s: Stagehand, f: Facts): Promise<void> {
  const { view, sound, wait, say } = s
  const { yard, load } = view
  const put = yard.put.bind(yard)
  sound.hush(1)
  put('mum', { pose: 'mumWait', to: TRAY, flip: true, up: DEEP, pace: 2.6 })
  await wait(0.9)
  view.shot = 'house'
  s.caption('23:59')
  // He stands beside the calendar, and looks somewhere else.
  put('dad', { pose: 'dadStand', to: CALENDAR - 0.95, flip: true, up: DEEP, pace: 3.2 })
  if (yard.has('you')) put('you', { pose: 'youLook', to: CALENDAR + 0.72, up: DEEP })
  put('sister', { pose: 'sister5', to: LENGTH + 8.75, flip: false, up: DEEP, pace: 3 })
  put('ti', { pose: 'tiStand', to: LENGTH + 9.5, flip: false, up: DEEP, pace: 3 })
  put('dog', { to: LENGTH + 9.75, flip: false, up: NEAR })
  if (f.trip.gifts.some((g) => g.id === 'goat')) {
    // It is simply there. Nobody has seen it get down.
    load.down = true
    put('goat', { ...onFoot(f.trip.helmet === 'goat'), at: CALENDAR - 0.1, up: NEAR })
  }
  await wait(1.6)
  view.shot = 'gran'
  await wait(0.9)
  put('gran', { pose: 'granEye' })
  await say('gran', SCENE.awake)
  put('gran', { pose: 'granCake' })
  sound.pluck(9, 0, 0.12)
  await wait(1.1)
  view.shot = 'page'
  await wait(0.5)
  await say('dad', SCENE.tear)
  s.caption()
  view.day = 1
  // Long enough to see what is on the new one: your goat.
  s.leaf(30)
  sound.tear()
  await wait(3.4)
  s.leaf(undefined)
  if (yard.has('goat')) {
    put('goat', { pose: `goatProud${f.trip.helmet === 'goat' ? 'Helmet' : ''}${view.lang === 'vi' ? '' : 'En'}` })
    sound.munch()
    put('ti', { to: CALENDAR + 1.4, flip: true, up: NEAR, pace: 4.4 })
    if (yard.has('you')) put('you', { pose: 'youStand', flip: true })
    await wait(0.75)
    await say('ti', SCENE.ate)
    put('dad', { pose: 'dadLaugh' })
    await wait(0.5)
    await (tetDay(0, new Date()).getUTCFullYear() === 2027 ? say('dad', SCENE.allowed) : wait(0.4))
  }
  // Nothing. Only the rain.
  put('gran', { pose: 'granEye' })
  await wait(1.2)
  // In front of everybody.
  put('mum', { pose: 'mumServe', to: TRAY - 0.05, up: NEAR * 0.8 })
  if (yard.has('you')) put('you', { pose: 'youStand', flip: false })
  put('ti', { pose: 'tiStand', to: LENGTH + 9.5, flip: false, up: DEEP })
  view.shot = 'bowl'
}

/** The days from the first to the fifth, or whatever is left of the year. */
async function days({ sound, wait, flick }: Crew, all: readonly (number | { left: number })[], each: number, last = each, first = each): Promise<void> {
  for (const [i, day] of all.entries()) {
    flick(day)
    sound.flick()
    await wait(i === all.length - 1 ? last : i ? each : first)
  }
}

/**
 * The fifth morning. You came with presents, and you leave with more than you have brought. Nobody says that they would like you to stay.
 * `first` takes its time. After that Mum has one line, and you are gone before she has said it.
 */
export async function goodbye(s: Crew, first: boolean, trips: number): Promise<void> {
  const { view, sound, wait, say } = s
  const { yard } = view
  const put = yard.put.bind(yard)
  const them = { company: 'goodbye' } as const

  await days(s, [30, 31, 32, 33], first ? 0.36 : 0.12)
  // Behind the last page it is morning.
  const bike = view.dawn()
  put('gran', { ...them, pose: 'granChair', at: LENGTH + 7.4, up: FLOOR + 0.12, flip: true })
  if (first) {
    put('sister', { ...them, pose: 'bye', at: LENGTH + 6.2, flip: true })
    put('dad', { ...them, pose: 'dadBin', at: LENGTH - 0.7 })
    put('mum', { ...them, pose: 'mumTie0', idle: ['mumTie0', 'mumTie1', 0.7], at: LENGTH + 4.5, up: 0.054, front: true, flip: true })
  } else {
    put('ti', { ...them, pose: 'goatTi0', idle: GOATLY, at: LENGTH + 5.4, flip: true })
    put('dad', { ...them, pose: 'dadCheck', at: LENGTH + 4.1, up: HERE, flip: true })
    put('mum', { ...them, pose: 'mumHen', at: LENGTH, up: 0.054 })
  }
  view.shot = first ? 'hug' : 'hen'
  view.cut()
  await days(s, [34], first ? 1.3 : 0.5)
  s.flick(undefined)
  await wait(first ? 1.7 : 0.25)

  if (first) {
    view.shot = 'tie'
    await wait(0.5)
    await say('mum', LEAVE.rice)
    // She goes behind the tower with nothing in her hands.
    put('mum', { company: 'family', pose: 'mumCome', idle: undefined, stride: ['mumCome', 'mumCome1'], to: LENGTH, up: FAR_EDGE * 0.8, pace: 2.5, front: false })
    // Your sister has to be at work as well. Her boy stays here, and holds on to the goat.
    put('sister', { company: 'ninja', pose: 'sister0', to: LENGTH + 16, pace: 2.7, flip: false, up: DEEP })
    put('ti', { ...them, pose: 'goatTi0', idle: GOATLY, at: LENGTH + 5.4, flip: true })
    await wait(0.6)
    put('mum', { ...them, pose: 'mumHen', flip: false })
    view.shot = 'hen'
    sound.hen()
    await wait(0.9)
    await say('mum', LEAVE.hen)
    bike.back = true
    await say('mum', LEAVE.eggs)
    bike.back = false
    await s.ask(LEAVE.when, LEAVE.tet)
  }

  bike.go()
  view.shot = 'away'
  const gone = (metres: number): Promise<void> => s.until(() => bike.you.at < LENGTH + metres)
  if (!first) void say('mum', LEAVING[trips % LEAVING.length]!).catch(() => undefined)
  // The tower goes by between her and us, and her hands are empty.
  await gone(-0.62)
  put('mum', { ...them, pose: 'mumHug', flip: true })
  sound.hen()
  view.say('QUÁC!', bike.you.at + 0.9, 3)
  if (first) {
    put('dad', { flip: true, at: LENGTH - 0.4 })
    await gone(-2)
    bike.back = true
    bike.her = { at: LENGTH + 13.4, speed: 4.2, going: true }
    await say('dad', LEAVE.bin)
    bike.back = false
    put('dad', { to: LENGTH - 2.9, pace: 1.1 })
    put('ti', { to: LENGTH + 2.3, pace: 1 })
    put('mum', { to: LENGTH - 0.6, pace: 0.6 })
    await s.until(() => bike.her!.at < LENGTH - 8.5)
    // Nothing. Only the roof, and the swallows.
    await wait(2)
  } else await gone(-7.5)

  // Only three hundred and fifty days.
  const [from, to] = [yearLong(new Date()), Math.min(yearLong(new Date()), daysLeft(new Date()))]
  const steps = Math.min(7, Math.round((from - to) / 12))
  const left = Array.from({ length: steps + 1 }, (_, i) => Math.round(from + ((to - from) * i) / Math.max(1, steps)))
    // And if it is today, it is the first page of the year.
    .map((n) => (n ? { left: n } : 30))
  await days(s, left, 0.13, first ? 0.9 : 0.6, first ? 1.7 : 0.9)
}
const GOATLY = ['goatTi0', 'goatTi1', 0.5] as const
