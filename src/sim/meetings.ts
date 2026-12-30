import { LENGTH, fromOf as from, passes, type PlaceId, type Road } from './road.ts'

/**
 * Whom you meet on the road home. Each meeting is a short scene that follows its own clock; what you do decides how it goes. Nothing here
 * is drawn, and nobody here says a word: `at` is a place along the road, `lane` says which side of it, and story.ts has the lines.
 */
export type Who = 'ninja' | 'police' | 'coach' | 'friend' | 'house' | 'dad'

export interface Meeting {
  who: Who
  /** Which of them it is: a coach, a friend, or how often you have met the ninja by now. */
  look: number
  /** Where on the road it begins, in metres. */
  x: number
  /** What the ninja is pointing at. */
  aim: number
  state: 'to come' | 'on' | 'over'
  /** Seconds since it began, and since its present beat did. */
  t: number
  since: number
  beat: string
  /** The beats still to come, for those that follow a script. */
  script: readonly Beat[]
  /** Metres along the road, and metres a second. */
  at: number
  v: number
  /** 0 is our side of the road, 1 the far side, 2 beyond it; -1 is down on the near side. */
  lane: number
}

/** Its name, and how many seconds it takes. */
export type Beat = readonly [string, number]

/** What a meeting may know about the trip. */
export interface Ride {
  readonly x: number
  readonly speed: number
  readonly gas: boolean
  /** The officers have met you before. */
  readonly known: boolean
  /** How high the load is above the road, in metres, once somebody has measured it. */
  readonly measured: number
  /** You have sounded the horn outside the low house. */
  readonly beeped: boolean
  /** Seconds since something last fell off your bike. */
  readonly calm: number
}

/** Friends of the road: they ride along from the edge of Saigon, and each turns off where they come from. */
export interface Friend {
  /** Metres ahead of you they like to be. */
  offset: number
  joins: number
  home: PlaceId
  /** How far into that place their door is. */
  door: number
  /** Metres ahead of you they ride once the one before them has gone home. */
  later?: number
}

/** The first of these places that is on your way, and so many metres into it. Not everybody comes through all of them. */
const first = (...spots: readonly (readonly [PlaceId, number])[]): readonly [PlaceId, number] => spots.find(([id]) => passes(id)) ?? spots[0]!
const at = (...spots: readonly (readonly [PlaceId, number])[]): number => ((id, more) => from(id) + more)(...first(...spots))
const friendly = (offset: number, joins: number, later: number | undefined, ...doors: readonly (readonly [PlaceId, number])[]): Friend => {
  const [home, door] = first(...doors)
  return { offset, joins: Math.min(from('rubber'), from('mekong'), from('vungtau')) + joins, home, door, ...(later !== undefined && { later }) }
}

export const FRIENDS: readonly Friend[] = [
  friendly(3.5, 9, undefined, ['lantern', 27], ['mai', 24], ['vinhhy', 32], ['dunes', 41], ['market', 34], ['vungtau', 46]),
  friendly(6, 13, undefined, ['river', 34]),
  friendly(-3.7, 17, 3.5, ['caves', 27], ['lyson', 41], ['bay', 38]),
]
export const doorOf = (f: Friend): number => from(f.home) + f.door

/** Where the officers have parked. */
export const POLICE_X = at(['dunes', 25], ['mekong', 28], ['vungtau', 26])
/** The low house after the pass, and the stretch of road in front of it where a beep can be heard inside. */
export const HOUSE_X = from('ngang') + 24
export const EARSHOT = [HOUSE_X - 22, HOUSE_X - 6] as const
/** The family with the bear, after the police. They are going your way, and it is a long way for somebody of four. The last time they are home. */
export const BEARS: readonly { x: number; door?: number }[] = [
  ...(passes('dragon') ? [{ x: from('dragon') + 4 }] : []),
  ...(passes('karst') ? [{ x: from('karst') + 15, door: from('karst') + 46.4 }] : []),
]
/** Where Dad sits, on his bucket, by the village gate, and where you stop in front of him. */
export const DAD_X = LENGTH - 5.6
export const GATE_STOP = LENGTH - 8.2
/** Where your sister parks. */
export const PARKED = LENGTH + 0.7
/** And how far Dad pushes you: right up to the light. */
export const PORCH = LENGTH + 3.2
/** The most a motorbike's load may stand above the road, in metres. */
export const LEGAL = 2

const meeting = (who: Who, x: number, look = 0): Meeting => ({ who, look, x, aim: 0, state: 'to come', t: 0, since: 0, beat: '', script: [], at: x, v: 0, lane: 1 })

export function plan(road: Road): Meeting[] {
  const [one = -99, two] = road.hazards.filter((h) => h.shown).map((h) => h.x)
  const all: Meeting[] = [
    // She needs some 40 metres to come up, cut in, and tell you.
    { ...meeting('ninja', one - 41, 0), aim: one },
    meeting('police', POLICE_X),
    meeting('coach', at(['bay', 9], ['market', 29]), 0),
    // The same coat again. Nobody ever notices.
    ...(two === undefined ? [] : [{ ...meeting('ninja', from('cape') + 1, 1), aim: two }]),
    // Pink trees on their way south, through the fields of yellow ones.
    meeting('coach', from('mai') + 12, 1),
    // The coach has been to all the other villages. It is cold up here, the window has misted up, and she has drawn something on it.
    meeting('coach', from('pass') + 26, 2),
    meeting('house', EARSHOT[0]),
    meeting('ninja', LENGTH - 46, 2),
    ...FRIENDS.map((f, i) => meeting('friend', f.joins + (passes(f.home) ? 0 : Infinity), i)),
    { ...meeting('dad', LENGTH - 26), at: DAD_X },
  ]
  // Whoever lives at a place that is not on your way is not there.
  return all.filter((m) => Number.isFinite(m.x))
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))
const ease = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k) }

/** Moves one meeting on by `dt` seconds. `busy` is how far ahead friends keep while others need the road. Returns true when a new beat has begun. */
export function step(m: Meeting, ride: Ride, dt: number, busy: number): boolean {
  const was = m.beat
  const turn = (beat: string): void => {
    if (m.beat === beat) return
    m.beat = beat
    m.since = 0
  }
  m.t += dt
  m.since += dt
  switch (m.who) {
    case 'ninja': ninja(m, ride, dt, turn); break
    case 'coach': coach(m, ride, turn); break
    case 'police': police(m, ride, dt, turn); break
    case 'friend': friend(m, ride, dt, turn, busy); break
    case 'house': house(m, ride, turn); break
    case 'dad': dad(m, ride, turn); break
  }
  return m.beat !== was
}

/** Through a script, beat by beat. True once it is over. */
function follow(m: Meeting, turn: (beat: string) => void): boolean {
  const i = m.script.findIndex(([beat]) => beat === m.beat)
  if (i < 0) return true
  if (m.since <= m.script[i]![1]) return false
  const next = m.script[i + 1]
  if (next) turn(next[0])
  return !next
}

/** On to whatever anybody has to say next. */
export function hurry(m: Meeting): void {
  if (m.state === 'on' && m.since > 0.12 && m.script.some(([beat]) => beat === m.beat)) m.since = 99
}

/** Seconds it takes her to come past, and how far short of the hole she signals, brakes, and turns off. */
const OVERTAKE = 2.7
const SIGNALS = 17
const BRAKES = 9.5
const TURNS = 4.6
/** She always leaves the road at the same spot, whatever the hurry: there is a way down from it, this far short of the hole. */
export const EXIT = 0.8
/**
 * She overtakes, cuts in, signals one way, brakes, and turns the other. Everybody thinks that she cannot signal. She is pointing at a hole,
 * and she has slowed you down for it. The last time she knows where she is going, and so do you.
 */
function ninja(m: Meeting, ride: Ride, dt: number, turn: (beat: string) => void): void {
  if (m.t < OVERTAKE) {
    turn('overtake')
    const ahead = -7 + 11.4 * ease(m.t / OVERTAKE)
    m.v = ride.speed + 1.5
    m.at = ride.x + ahead
    m.lane = 1 - ease((ahead - 1.6) / 2)
    return
  }
  m.lane = Math.min(m.lane, 1)
  if (m.look === 2) {
    // She keeps just ahead as far as the gate, then hurries in and parks.
    if (m.beat !== 'home' && m.beat !== 'parked') turn(ride.x > LENGTH - 21 ? 'home' : ride.x > LENGTH - 32 ? 'signal' : 'ahead')
    m.lane = m.beat === 'home' || m.beat === 'parked' ? Math.min(1, m.lane + dt * 0.9) : 0
    const want = m.beat === 'signal' || m.beat === 'ahead' ? ride.speed + (ride.x + 4.3 - m.at) * 1.6 : 6.4
    m.v += (Math.max(0, m.at > PARKED - 5 ? Math.min(want, (PARKED - m.at) * 1.9) : want) - m.v) * Math.min(1, dt * 4)
    m.at = Math.min(PARKED, m.at + m.v * dt)
    if (m.at > PARKED - 0.05) turn('parked')
    return
  }
  if (m.beat === 'overtake' || m.beat === 'ahead' || m.beat === 'signal') {
    m.lane = 0
    // She rides at her own pace, a little ahead, and never looks round.
    const want = Math.max(3.4, ride.speed + clamp((ride.x + 4.4 - m.at) * 1.2, -0.4, 2.5))
    m.v += (want - m.v) * Math.min(1, dt * 2.2)
    if (m.at > m.aim - BRAKES) turn('brake')
    else turn(m.at > m.aim - SIGNALS ? 'signal' : 'ahead')
  } else if (m.beat === 'brake' || m.beat === 'turns') {
    const short = m.aim - m.at
    m.v = Math.min(m.v, 2.1 + Math.max(0, short - TURNS) * 1.3)
    m.lane = -ease((TURNS - short) / 3)
    if (m.lane <= -0.98) turn('gone')
    else if (m.lane < -0.08) turn('turns')
  } else {
    if (m.since > 1.6) m.state = 'over'
    return ridesOff(m, dt)
  }
  m.at += m.v * dt
}

/** How far down the side road she is off everybody's page, on the tallest phone. */
const OFF = -9
/** Nobody has to think of her any more, but she is still on her way down there: faster and faster, through the water, too. */
export const ridingOff = (m: Meeting): boolean => m.who === 'ninja' && m.lane < 0 && m.lane > OFF
export function ridesOff(m: Meeting, dt: number): void {
  m.lane -= (0.8 - (m.lane + 1) * 0.9) * dt
  m.at += m.v * dt
}

/** The horn first, then a wall of sheet metal, then the wind. */
export const COACH = { long: 11.6, comes: 1.5, speed: 12.5 } as const
function coach(m: Meeting, ride: Ride, turn: (beat: string) => void): void {
  m.lane = 1.6
  const past = (m.t - COACH.comes) * COACH.speed
  // The lorry with the peach trees comes the other way.
  const way = m.look === 1 ? -1 : 1
  m.at = ride.x + (past - 7) * way
  m.v = ride.speed + COACH.speed * way
  turn(m.t < COACH.comes ? 'horn' : past < COACH.long + 6 ? 'pass' : 'away')
  if (past > 40) m.state = 'over'
}

/** How hard the coach's wind pushes just now, from -1 to 1: it draws you in, then throws you back. */
export function gust(m: Meeting): number {
  if (m.who !== 'coach' || m.state !== 'on' || m.t < COACH.comes) return 0
  const q = ((m.t - COACH.comes) * COACH.speed) / (COACH.long + 7)
  return q > 1.25 ? 0 : Math.sin(q * Math.PI * 1.6) * (1 - q / 1.25) * (m.look === 2 ? 0.4 : 1)
}

/** Everything the officers may have to say, in seconds: first to the family before you, while you roll in. */
const ARRIVING: readonly Beat[] = [['whistle', 0.9], ['bears', 2], ['sir', 1.7], ['strap', 1.5]]
const STOPPED: readonly Beat[] = [['salute', 1.3], ['measure', 1.5], ['metres', 1]]
/** He says what it is not. What it is, the board says. */
const OVER: readonly Beat[] = [['limit', 1.8], ['oversize', 1.7], ['board', 0.9]]
const GOAT: readonly Beat[] = [['stare', 0.8], ['where', 1.6], ['baa', 1], ['they', 2], ['helmet', 0.8], ...(passes('ngang') ? [['beep', 2.9], ['home', 3.3]] as const : []), ['go', 2.4]]
const WHISTLE: readonly Beat[] = [['whistle', 0.9]]
const AGAIN: readonly Beat[] = [['again', 1.4], ['measure', 1.5], ['metres', 1.2], ['salute', 1.8], ['go', 0.7]]

function police(m: Meeting, ride: Ride, dt: number, turn: (beat: string) => void): void {
  if (!m.beat) {
    m.script = ride.known ? WHISTLE : ARRIVING
    turn('whistle')
  }
  if (m.script === WHISTLE || m.script === ARRIVING) {
    m.at = m.x
    m.lane = 1 - 0.4 * ease(m.t / 0.7)
    // They wait until you have really stopped.
    if (m.beat !== 'ready') return follow(m, turn) ? turn('ready') : undefined
    if (ride.speed < 0.5 && m.x - ride.x < 8) {
      m.script = ride.known ? AGAIN : STOPPED
      turn(m.script[0]![0])
    }
    if (ride.x > m.x) m.state = 'over'
    return
  }
  if (m.beat === 'gone') {
    // He gets on first. Then the captain leads you through on his white motorbike, and she waves after you.
    if (m.since < mounts(ride.known)) return
    const ahead = ride.x + 4.9 - m.at
    m.v += (Math.max(0, m.since < 9 ? ride.speed + clamp(ahead * 1.3, -3, 3.4) : m.v - 6 * dt) - m.v) * Math.min(1, dt * 3)
    m.at += m.v * dt
    m.lane = m.since < 9 ? 1 : Math.min(2.4, m.lane + dt)
    if (m.since > 13) m.state = 'over'
    return
  }
  // What comes next depends on the tape.
  if (m.beat === 'metres' && m.script === STOPPED) m.script = [...STOPPED, ...(ride.measured > LEGAL ? OVER : []), ...GOAT]
  if (follow(m, turn)) {
    m.v = 0
    m.at = m.x + STANDS
    turn('gone')
  }
}
/** Where his motorbike stands, in metres after the officers, and how long he needs to be on it. The next time he has further to walk: he has less to say. */
export const STANDS = 4.6
export const mounts = (known: boolean): number => (known ? 1.5 : 0.4)

/** They keep you company, wait when you wait, and make way for whoever is in a hurry. */
function friend(m: Meeting, ride: Ride, dt: number, turn: (beat: string) => void, busy: number): void {
  const f = FRIENDS[m.look]!
  const door = doorOf(f)
  if (m.beat === 'home') {
    m.v = Math.max(0, m.v - 5 * dt)
    m.at += (door - m.at) * Math.min(1, dt * 3)
    m.lane = Math.min(2, m.lane + dt * 1.3)
    if (ride.x > door + 14) m.state = 'over'
    return
  }
  if (!m.beat) {
    turn('join')
    m.at = ride.x - 9
    m.v = ride.speed + 3
  }
  // Nobody says hello to somebody whose fridge has just fallen off.
  if (m.beat === 'join' && m.t > 3.4 && ride.calm > 2.5) turn('along')
  // Nobody stays to watch while the police measure somebody else's load, or gets in the way of a woman who is signalling.
  const before = FRIENDS[m.look - 1]
  const beside = f.later === undefined ? f.offset : f.offset + (f.later - f.offset) * (before && passes(before.home) ? ease((ride.x - doorOf(before) - 4) / 22) : 1)
  const want = ride.x + (busy ? busy : beside + Math.sin(m.t * 0.7 + m.look * 2) * 0.35)
  const pull = clamp((want - m.at) * 1.5, -3.2, 3.6)
  m.v += (Math.max(0, ride.speed + pull) - m.v) * Math.min(1, dt * 3.2)
  m.at += m.v * dt
  if (m.at > door - 3.2) turn('home')
  else if (m.at > door - 9 && m.beat === 'along') turn('nearly')
}

const HEARD: readonly Beat[] = [['heard', 0.6], ['who', 1.7], ['someone', 2.6]]
/** Her parents' house. They are not expecting anybody. You stop for them: it is the only promise on this road. */
function house(m: Meeting, ride: Ride, turn: (beat: string) => void): void {
  m.at = HOUSE_X
  if (!m.beat) turn('quiet')
  if (m.beat === 'quiet') {
    if (!ride.beeped) return
    m.script = HEARD
    turn('heard')
    return
  }
  // They look up at the sound, and speak when there is somebody to be seen.
  if (m.beat === 'heard' && ride.x < HOUSE_X - 2.5) return
  if (follow(m, turn)) turn('gone')
  if (ride.x > HOUSE_X + 16) m.state = 'over'
}
/** They have something to say, and you wait until they have said it. */
export const listens = (m: Meeting, x: number): boolean => m.who === 'house' && m.state === 'on' && (m.beat === 'who' || m.beat === 'someone' || (m.beat === 'heard' && x > EARSHOT[1]))

/** First his excuse. What he has walked out here to say comes last, and after that he says nothing more. */
const GATE: readonly Beat[] = [['rubbish', 2.3], ['tired', 1.7], ['letgo', 3.2]]

/** He has walked the rubbish all the way to the village gate. He was not waiting. */
function dad(m: Meeting, ride: Ride, turn: (beat: string) => void): void {
  if (!m.beat) turn('sit')
  if (m.beat === 'sit') {
    if (ride.x > GATE_STOP - 1.2 && ride.speed < 0.3) {
      m.script = GATE
      turn('rubbish')
    }
    return
  }
  // Letting go is the last thing you do on this trip.
  if (m.beat === 'letgo' && m.since > 1.9 && !ride.gas) m.since = 99
  if (m.beat !== 'push' && follow(m, turn)) turn('push')
  // He pushes from behind, the way he did when you learned to ride.
  if (m.beat === 'push') m.at += (ride.x - 2.15 - m.at) * Math.min(1, m.since * 1.2)
}
