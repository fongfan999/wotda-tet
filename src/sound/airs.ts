import { between, rng, type Rng } from '../sim/rng.ts'
import type { Scenery } from '../sim/road.ts'
import { bufferOf, closed, Fader, hit, lean, mix, sao, struck } from './music.ts'

/** Somebody does something, at this moment. */
type Act = (at: number) => void
/** When: first after so many seconds, and then again after `lo` to `hi`. */
type Now = readonly [first: number, lo: number, hi: number, act: Act]

/** How a sound begins and where it is. `hold` keeps it up before it dies away. `pan` runs from left (-1) to right (1); with two of them it moves. */
interface Way { attack?: number; hold?: number; pan?: number | readonly [number, number]; to?: AudioNode }

const AHEAD = 0.25

// Things that lie ready ---------------------------------------------------------------------------

type Data = Float32Array<ArrayBuffer>
/** What takes long is made with a rest here and there, so that a picture can be drawn in between. */
type Slowly = Generator<void, Data>
/** Good enough for small noises far away, and half the work. */
const RATE = 24000
const empty = (seconds: number): Data => new Float32Array(Math.round(seconds * RATE))

/** The hollows of a mouth. */
const VOWELS = { a: [820, 1280, 2700], o: [470, 880, 2500], ơ: [540, 1230, 2500], i: [320, 2250, 3000], e: [560, 1850, 2600] } as const
const SHARE = [1, 0.7, 0.3] as const

/** Something tiny: it runs from one pitch to another, and `rough` is how much of it is only noise. */
interface Speck { from: number; to: number; long: number; peak: number; rough: number }

/** A handful of them, thrown into a loop. */
function scatter(seconds: number, count: number, one: (r: Rng) => Speck): Data {
  const data = empty(seconds)
  const r = rng(count)
  for (let k = 0; k < count; k++) {
    const { from, to, long, peak, rough } = one(r)
    const start = Math.floor(((k + r()) / count) * data.length)
    const n = Math.round(long * RATE)
    for (let i = 0, phase = 0; i < n; i++) {
      const t = i / n
      phase += (Math.PI * 2 * from * (to / from) ** t) / RATE
      const v = Math.sin(phase) * (1 - rough) + (r() * 2 - 1) * rough
      data[(start + i) % data.length]! += v * peak * Math.min(1, i / 8) * Math.exp(-5 * t) * (1 - t)
    }
  }
  return data
}

/** Chance, but smooth: sixty-four heights in a loop, and a gentle way from one to the next. This is what wind is made of. */
const KNOT = 512
function heights(height: (r: Rng, k: number) => number): Data {
  const r = rng(64)
  const at = Array.from({ length: 64 }, (_, k) => height(r, k))
  return new Float32Array(64 * KNOT).map((_, i) => {
    const t = (i % KNOT) / KNOT
    const [a, b] = [at[Math.floor(i / KNOT)]!, at[(Math.floor(i / KNOT) + 1) % 64]!]
    return a + (b - a) * t * t * (3 - 2 * t)
  })
}

/** Small engines, a street or two away. Each one comes, changes gear, and is gone. */
function engines(): Data {
  const data = empty(9)
  const r = rng(50)
  for (let k = 0; k < 15; k++) {
    const n = Math.round(between(r, 2.4, 4.4) * RATE)
    const start = Math.floor(((k + r()) / 15) * data.length)
    const [f, change] = [between(r, 58, 118) / RATE, between(r, 0.3, 0.6)]
    for (let i = 0, phase = 0; i < n; i++) {
      const t = i / n
      phase += f * (t < change ? 0.78 + (0.36 * t) / change : 0.86 + (0.16 * (t - change)) / (1 - change))
      if (phase > 1) phase--
      // A thump that dies away, again and again; louder in the middle of the street.
      const two = (1 - phase) * (1 - phase)
      const near = t * (1 - t) * 4
      data[(start + i) % data.length]! += (two * two * two * two - 0.11) * near * near
    }
  }
  return data
}

/** People who talk too far away to be understood. There are no words, but the tones are right: ngang, huyền, sắc, hỏi, ngã, nặng. */
const TONES = [[1, 1, 1], [0.92, 0.84, 0.76], [0.96, 1.1, 1.4], [0.96, 0.76, 0.98], [1, 0.8, 1.42], [0.94, 0.84, 0.68]] as const
function* murmur(seconds: number, throats: readonly number[]): Slowly {
  const data = empty(seconds)
  const r = rng(throats.length)
  const mouths = Object.values(VOWELS)
  const end = seconds - 0.3
  for (const throat of throats) {
    let at = r() * 0.8
    while (at < end) {
      for (let words = 2 + Math.floor(r() * 6); words > 0 && at < end; words--) {
        const long = between(r, 0.14, 0.24)
        syllable(data, Math.round(at * RATE), Math.round(long * RATE), throat, TONES[Math.floor(r() * 6)]!, mouths[Math.floor(r() * 5)]!, between(r, 0.6, 1), r)
        at += long * 1.06
      }
      at += between(r, 0.25, 1)
      yield
    }
  }
  return data
}

function syllable(data: Data, start: number, n: number, f: number, [a, b, c]: readonly number[], mouth: readonly number[], loud: number, r: Rng): void {
  const hollows = mouth.map((h, j) => {
    const keep = Math.exp((-Math.PI * (80 + 40 * j)) / RATE)
    return { a: 2 * keep * Math.cos((Math.PI * 2 * h) / RATE), b: -keep * keep, share: (1 - keep) * SHARE[j]!, y: 0, z: 0 }
  })
  for (let i = 0, phase = 0; i < n; i++) {
    const t = i / n
    phase += (f * (t < 0.5 ? a! + (b! - a!) * t * 2 : b! + (c! - b!) * (t * 2 - 1))) / RATE
    if (phase > 1) phase--
    const two = (1 - phase) * (1 - phase)
    const breath = two * two * (1 - phase) - 0.17 + (t < 0.15 ? r() - 0.5 : 0)
    let voice = 0
    for (const h of hollows) {
      const y = h.share * breath + h.a * h.y + h.b * h.z
      h.z = h.y
      h.y = y
      voice += y
    }
    data[start + i]! += voice * loud * Math.min(1, t * 8, (1 - t) * 5)
  }
}

/** Wings of crickets. Each has a note and rubs it so many times a second: it sings for some rubs, and rests for some. */
function wings(all: readonly (readonly [f: number, rub: number, sing: number, rest: number])[]): Data {
  const data = empty(3)
  for (const [f, rub, sing, rest] of all) for (let i = 0; i < data.length; i++) {
    const k = ((i / RATE) * rub) % (sing + rest)
    if (k < sing) data[i]! += Math.sin((Math.PI * 2 * f * i) / RATE) * Math.sin(Math.PI * (k % 1)) ** 2 * Math.sin((Math.PI * k) / sing)
  }
  return data
}

/** What a very big room makes of a sound. The first walls answer one by one, then all of them at once, until after so many seconds it is gone. */
function* hall(dry: Data, seconds: number): Slowly {
  const wet = empty(seconds)
  const r = rng(9)
  for (let t = 0.17, gap = 0, k = 0; t < seconds; t += gap * between(r, 0.4, 1.6)) {
    if (!(++k % 200)) yield
    gap = 0.005 + 0.09 * Math.exp(-5 * (t - 0.17))
    const back = (r() < 0.5 ? -1 : 1) * Math.sqrt(gap) * 10 ** ((-3 * t) / seconds)
    const at = Math.round(t * RATE)
    for (let i = 0; i < dry.length && at + i < wet.length; i++) wet[at + i]! += dry[i]! * back
  }
  // High notes are the first to go.
  for (let i = 0, soft = 0; i < wet.length; i++) wet[i] = soft += (wet[i]! - soft) * (0.12 + 0.5 * 4 ** (-i / RATE))
  return wet
}

/** The hollow it makes in the water closes, so a drop goes up. */
const drop = (): Data => struck(RATE, [[1200, 0.1, 1], [2380, 0.05, 0.2]], 0.3, -0.42)

const KIT = {
  noise: () => {
    const r = rng(5)
    return empty(5).map(() => r() * 2 - 1)
  },
  hills: () => heights((r) => r() * 2 - 1),
  gusts: () => heights((r, k) => (k % 2 ? between(r, 0.5, 1) : between(r, 0, 0.08))),
  engines,
  crowd: () => murmur(7, [118, 131, 176, 204, 233]),
  speaker: () => murmur(6, [182]),
  rain: () => scatter(2.7, 330, (r) => ({ from: between(r, 1700, 5200), to: between(r, 1500, 3500), long: between(r, 0.004, 0.012), peak: r() ** 3 * 0.9 + 0.08, rough: 0.55 })),
  crackle: () => scatter(3.1, 46, (r) => ({ from: between(r, 1200, 4200), to: 900, long: between(r, 0.002, 0.009), peak: r() ** 2.5 + 0.06, rough: 0.7 })),
  leaves: () => scatter(2.9, 260, (r) => ({ from: between(r, 2200, 6500), to: 1800, long: between(r, 0.003, 0.014), peak: r() ** 3 + 0.04, rough: 0.85 })),
  bubbles: () => scatter(2.9, 27, (r) => {
    const f = between(r, 210, 480)
    return { from: f, to: f * between(r, 1.5, 2.3), long: between(r, 0.05, 0.11), peak: between(r, 0.3, 1), rough: 0.03 }
  }),
  thorns: () => wings([[6100, 40, 11, 4], [6733, 36, 8, 4]]),
  crickets: () => wings([[4450, 28, 4, 3], [4871, 30, 3, 6]]),
  /** One cylinder, four strokes, and none like the last. */
  diesel: () => {
    const stroke = struck(RATE, [[92, 0.16, 0.8], [188, 0.12, 0.9], [405, 0.09, 1], [742, 0.06, 0.7], [1310, 0.04, 0.3]], 1.4)
    return mix(RATE, 0.69, [[stroke, 0, 1], [stroke, 0.172, 0.8, 0.97], [stroke, 0.347, 0.93, 1.03], [stroke, 0.517, 0.75]], true)
  },
  drop,
  /** In the great cave. It falls on xự, the first note of the tune. */
  *'lone drop'() {
    const one = mix(RATE, 0.2, [[drop(), 0, 1, 0.82], [struck(RATE, [[329.6, 0.18, 1]], 0, -0.1), 0.012, 0.4]])
    return mix(RATE, 9, [[one, 0, 1], [yield* hall(one, 9), 0, 2]])
  },
  'goat bell': () => struck(RATE, [[1480, 0.5, 1], [2310, 0.34, 0.6], [3525, 0.24, 0.5], [5210, 0.12, 0.3]], 0.3),
  'temple bell': () => struck(RATE, [[109, 5.5, 0.6], [110.4, 5, 0.35], [218, 4.6, 1], [262, 3.6, 0.8], [327, 2.6, 0.6], [437, 2, 0.5], [588, 1.2, 0.3], [780, 0.7, 0.2]], 0.15),
  ting: () => struck(RATE, [[2380, 0.45, 1], [3790, 0.3, 0.55], [5620, 0.16, 0.3]], 0.2),
  clay: () => struck(RATE, [[1320, 0.09, 1], [2140, 0.07, 0.7], [3380, 0.04, 0.4]], 0.4),
  bamboo: () => struck(RATE, [[415, 0.16, 1], [838, 0.1, 0.5], [1390, 0.06, 0.35]], 0.35),
} satisfies Record<string, () => Data | Slowly>
type Thing = keyof typeof KIT

const made = new Map<Thing, AudioBuffer>()

function atOnce(work: Slowly): Data {
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
  }
}

/** It lies ready, or else it is made on the spot. */
function kit(name: Thing): AudioBuffer {
  let sound = made.get(name)
  if (!sound) {
    const work: Data | Slowly = KIT[name]()
    made.set(name, (sound = bufferOf('next' in work ? atOnce(work) : work, RATE)))
  }
  return sound
}

/** Before anybody goes anywhere, all of it is made, a little at a time. */
export function* gather(): Generator<void, void> {
  for (const name of Object.keys(KIT) as Thing[]) {
    if (made.has(name)) continue
    const work: Data | Slowly = KIT[name]()
    const data = 'next' in work ? yield* work : work
    if (!made.has(name)) made.set(name, bufferOf(data, RATE))
    yield
  }
}

// One place ---------------------------------------------------------------------------------------

/** A place, for as long as somebody is in it. Whatever is made here goes away with it. */
class Here {
  readonly ctx: BaseAudioContext
  readonly noise: AudioBuffer
  readonly gain: GainNode
  readonly r: Rng
  readonly events: { next: number; again: Now }[] = []
  private readonly always: AudioScheduledSourceNode[] = []
  private readonly rooms: AudioNode[] = []

  constructor(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, loud: number, seed: number) {
    this.ctx = ctx
    this.noise = noise
    this.r = rng(seed)
    this.gain = closed(ctx, ctx.currentTime)
    this.gain.gain.setTargetAtTime(loud, ctx.currentTime, 0.35)
    this.gain.connect(out)
    // It says nothing, and is the last to leave.
    const last = ctx.createConstantSource()
    last.offset.value = 0
    last.connect(this.gain)
    last.onended = () => [this.gain, ...this.rooms].forEach((node) => node.disconnect())
    last.start(ctx.currentTime)
    this.always.push(last)
  }

  leave(): void {
    const now = this.ctx.currentTime
    this.gain.gain.cancelScheduledValues(now)
    this.gain.gain.setTargetAtTime(0, now, 0.38)
    for (const source of this.always) source.stop(now + 2)
  }

  // Now and then

  /** A tone that runs through these pitches. */
  tone(at: number, long: number, path: readonly number[], peak: number, way: Way & { type?: OscillatorType } = {}): void {
    const tone = this.ctx.createOscillator()
    tone.type = way.type ?? 'sine'
    this.bend(tone.frequency, at, long, path)
    tone.connect(this.door(tone, at, long, peak, way))
  }

  /** A breath of noise, through a filter that runs through these pitches. */
  puff(at: number, long: number, path: readonly number[], peak: number, way: Way & { type?: BiquadFilterType; q?: number } = {}): void {
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    source.playbackRate.value = between(this.r, 0.8, 1.05)
    const filter = this.ctx.createBiquadFilter()
    filter.type = way.type ?? 'bandpass'
    filter.Q.value = way.q ?? 0.7
    this.bend(filter.frequency, at, long, path)
    source.connect(filter).connect(this.door(source, at, long, peak, way))
  }

  /** A throat: a buzz, and the hollows of a mouth that make a vowel of it. It may tremble, by so many cents, so many times a second. */
  call(at: number, long: number, path: readonly number[], vowel: keyof typeof VOWELS, peak: number, way: Way & { shake?: readonly [cents: number, often: number] } = {}): void {
    const { ctx } = this
    const cords = ctx.createOscillator()
    cords.type = 'sawtooth'
    this.bend(cords.frequency, at, long, path)
    if (way.shake) {
      const [cents, often] = way.shake
      lean(cords.detune, at, long * 1.1, (t) => cents * Math.min(1, (2 * t) / long) * Math.sin(Math.PI * 2 * often * t))
    }
    const door = this.door(cords, at, long, peak, way)
    VOWELS[vowel].forEach((f, i) => {
      const share = ctx.createGain()
      share.gain.value = SHARE[i]!
      cords.connect(this.filter('bandpass', f, 5 + i * 2, share))
      share.connect(door)
    })
  }

  /** Something that lies ready is struck. */
  hit(name: Thing, at: number, peak: number, speed = 1, to: AudioNode = this.gain): void {
    hit(this.ctx, to, kit(name), at, peak, speed)
  }

  /** Something that lies ready goes on for a while, at these speeds. */
  run(name: Thing, at: number, long: number, speeds: readonly number[], peak: number, way: Way = {}): void {
    const source = this.ctx.createBufferSource()
    source.buffer = kit(name)
    source.loop = true
    this.bend(source.playbackRate, at, long, speeds)
    source.connect(this.door(source, at, long, peak, way))
  }

  /** The same a few times, with a little time in between, and never the same time. */
  few(at: number, [least, most]: readonly [number, number], [lo, hi]: readonly [number, number], one: (at: number, k: number) => void): void {
    const n = Math.floor(between(this.r, least, most + 1))
    for (let k = 0, w = 0; k < n; k++, w += between(this.r, lo, hi)) one(at + w, k)
  }

  /** It opens, stays open, and closes, and then whatever came through is put away. */
  private door(source: AudioScheduledSourceNode, at: number, long: number, peak: number, { attack = 0.008, hold = 0, pan = 0, to = this.gain }: Way): GainNode {
    const gain = closed(this.ctx, at)
    gain.gain.linearRampToValueAtTime(peak, at + attack)
    gain.gain.setTargetAtTime(0, at + attack + hold, Math.max(0.004, (long - attack - hold) / 5))
    const side = this.ctx.createStereoPanner()
    const [from, there] = typeof pan === 'number' ? [pan, pan] : pan
    side.pan.setValueAtTime(from, at)
    if (from !== there) side.pan.linearRampToValueAtTime(there, at + long)
    gain.connect(side).connect(to)
    source.start(at)
    source.stop(at + long * 1.1 + 0.02)
    source.onended = () => side.disconnect()
    return gain
  }

  private bend(param: AudioParam, at: number, long: number, path: readonly number[]): void {
    param.setValueAtTime(path[0]!, at)
    path.slice(1).forEach((f, i, { length }) => param.exponentialRampToValueAtTime(f, at + (long * (i + 1)) / length))
  }

  // All the time

  /** Something that lies ready goes on until we leave. */
  loop(name: Thing, peak: number, speed = 1, to: AudioNode = this.gain): AudioParam {
    const gain = this.ctx.createGain()
    gain.gain.value = peak
    gain.connect(to)
    this.keep(name, speed, gain)
    return gain.gain
  }

  /** Lets something come and go by chance, so many hills and valleys a second. */
  wander(param: AudioParam, depth: number, often: number, how: 'hills' | 'gusts' = 'hills'): void {
    const gain = this.ctx.createGain()
    gain.gain.value = depth
    gain.connect(param)
    this.keep(how, (often * KNOT) / RATE, gain)
  }

  /** Lets something through every now and then, and hardly anything in between. */
  gusts(peak: number, often: number, to: AudioNode = this.gain): GainNode {
    const gain = this.ctx.createGain()
    gain.gain.value = peak * 0.12
    this.wander(gain.gain, peak, often, 'gusts')
    gain.connect(to)
    return gain
  }

  private keep(name: Thing, speed: number, to: AudioNode): void {
    const source = this.ctx.createBufferSource()
    source.buffer = kit(name)
    source.loop = true
    source.playbackRate.value = speed
    source.connect(to)
    // Not always from the beginning.
    source.start(this.ctx.currentTime, this.r() * source.buffer.duration)
    this.always.push(source)
  }

  filter(type: BiquadFilterType, f: number, q: number, to: AudioNode = this.gain): BiquadFilterNode {
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = f
    filter.Q.value = q
    filter.connect(to)
    return filter
  }

  side(pan: number): StereoPannerNode {
    const side = this.ctx.createStereoPanner()
    side.pan.value = pan
    side.connect(this.gain)
    return side
  }

  /** A wall that gives back what it hears after so many seconds, a little duller each time. */
  echo(seconds: number, back: number, dull: number): GainNode {
    const ear = this.ctx.createGain()
    const way = this.ctx.createDelay(1)
    way.delayTime.value = seconds
    const again = this.ctx.createGain()
    again.gain.value = back
    ear.connect(this.gain)
    ear.connect(way).connect(this.filter('lowpass', dull, 0.5, again))
    again.connect(this.gain)
    again.connect(way)
    this.rooms.push(way, again)
    return ear
  }
}

// Who and what one hears --------------------------------------------------------------------------

/** Kẽo kẹt: a rope takes a weight, and lets it go again. `f` is how quickly it sticks and slips. */
function rope(h: Here, f: number, peak: number): Act {
  const wood = h.filter('bandpass', 1050, 5)
  return (at) => {
    h.tone(at, 0.42, [f, f * 1.7, f * 1.3], peak, { type: 'sawtooth', attack: 0.12, hold: 0.12, to: wood })
    h.tone(at + 0.64, 0.34, [f * 1.4, f * 0.9], peak * 0.7, { type: 'sawtooth', attack: 0.1, hold: 0.08, to: wood })
  }
}

/** A wave runs up the sand and back again. */
const surf = (h: Here, peak = 0.6): Act => (at) => {
  h.puff(at, 2.7, [520, 1700, 900], peak, { attack: 0.8, q: 0.5, pan: [-0.3, 0.3] })
  h.puff(at + 1.2, 1.9, [3900, 2500], peak * 0.35, { attack: 0.35 })
}
/** Small talk in a tree. */
const chatter = (h: Here, low: number, high: number, peak: number): Act => (at) => {
  const pan = between(h.r, -0.7, 0.7)
  h.few(at, [3, 7], [0.07, 0.16], (at) => {
    const f = between(h.r, low, high)
    h.tone(at, 0.07, [f, f * between(h.r, 0.85, 1.3), f * 0.95], peak, { attack: 0.008, hold: 0.02, pan })
  })
}
/** A small boat with a big engine, going past. */
const longtail = (h: Here, to?: AudioNode): Act => (at) => h.run('diesel', at, 3.4, [1.3, 1.42, 1.4, 1.36, 1.2], 0.5, { attack: 0.9, hold: 1.1, ...(to && { to }) })

const AIRS: Record<Scenery, (h: Here) => readonly Now[]> = {
  /** Six in the morning. The street is swept for the people who are about to leave it. */
  city: (h) => {
    h.loop('engines', 0.2, 1, h.filter('bandpass', 640, 0.5))
    const pipe = h.filter('bandpass', 620, 0.6)
    const street = h.echo(0.17, 0.3, 1800)
    const scooter: Act = (at) => {
      const from = h.r() < 0.5 ? -0.8 : 0.8
      h.tone(at, 2.7, [78, 108, 132, 102, 120, 136, 118, 96], 0.3, { type: 'sawtooth', attack: 1.1, hold: 0.4, pan: [from, -from], to: pipe })
    }
    const broom: Act = (at) => {
      for (let k = 0; k < 4; k++) h.puff(at + k * 0.68, 0.5, k % 2 ? [4600, 2700] : [2600, 4300, 3500], 0.4, { attack: 0.17, q: 0.9, pan: -0.4 })
    }
    // Bánh mì! It goes up, and then it goes down.
    const bread: Act = (at) => {
      h.call(at, 0.25, [370, 440], 'a', 1.1, { attack: 0.03, hold: 0.13, pan: 0.45, to: street })
      h.call(at + 0.28, 0.9, [335, 330, 322], 'i', 1.1, { attack: 0.03, hold: 0.5, pan: 0.45, to: street })
    }
    // In a cage, above a coffee table.
    const bulbul: Act = (at) => {
      for (const [w, long, ...path] of [[0, 0.09, 2350, 2900], [0.14, 0.08, 2650, 2300], [0.27, 0.07, 2300, 2700], [0.38, 0.19, 2250, 3150, 2600]] as const) {
        h.tone(at + w, long, path, 0.2, { attack: 0.015, hold: long * 0.4, pan: 0.2 })
      }
    }
    return [[0.15, 5.6, 6.8, broom], [0.6, 3.6, 5.2, scooter], [1.5, 3.1, 4.6, bulbul], [2.9, 6.5, 8, bread]]
  },

  /** Row after row of trunks, and hardly a sound between them. */
  rubber: (h) => {
    const wind = h.gusts(1, 0.62)
    h.loop('leaves', 0.75, 1, wind)
    h.loop('leaves', 0.17, 0.8)
    h.loop('noise', 0.03, 1, h.filter('bandpass', 2600, 0.6, wind))
    const trunks = h.echo(0.26, 0.36, 900)
    // Bìm bịp, down in the scrub.
    const coucal: Act = (at) => {
      for (let k = 0, w = 0; k < 8; w += 0.28 - k * 0.013, k++) {
        const f = 492 - k * 17
        h.tone(at + w, 0.18, [f * 0.95, f * 1.03, f * 0.9], 0.6 * Math.min(1, 0.45 + k * 0.14), { attack: 0.035, hold: 0.05, pan: 0.35, to: trunks })
        h.tone(at + w, 0.12, [f * 1.98, f * 2.02, f * 1.8], 0.24, { attack: 0.03, pan: 0.35, to: trunks })
      }
    }
    // Somebody sleeps in a hammock with his helmet on.
    return [[0.5, 6, 7.5, coucal], [3.6, 6, 8, rope(h, 46, 0.8)]]
  },

  /** The first sea on the way. Children, and somebody who sells corn. */
  vungtau: (h) => {
    h.loop('crowd', 0.08, 1.3, h.filter('bandpass', 1100, 0.6, h.side(0.4)))
    const gull: Act = (at) => { for (let k = 0; k < 3; k++) h.call(at + k * 0.34, 0.28, [1020 - k * 30, 1500 - k * 60, 930], 'e', 0.55 * (1 - k * 0.2), { attack: 0.03, hold: 0.1, pan: -0.5 }) }
    return [[0, 3.2, 4.2, surf(h, 0.8)], [0.8, 3.5, 5.5, gull]]
  },
  /** Cicadas on the rocks, and the sea far below. */
  vinhhy: (h) => {
    h.loop('thorns', 0.05, 1, h.gusts(1, 0.45))
    const bell: Act = (at) => h.few(at, [2, 4], [0.12, 0.26], (at) => h.hit('goat bell', at, between(h.r, 0.08, 0.16), between(h.r, 0.9, 1.25)))
    return [[0.1, 4, 5.4, surf(h, 0.7)], [1.4, 3, 5, bell]]
  },
  /** The wind lives here. */
  eogio: (h) => {
    const wind = h.filter('bandpass', 460, 2.4)
    h.loop('noise', 0.2, 1, wind)
    h.wander(wind.frequency, 220, 0.9)
    const flags: Act = (at) => h.few(at, [4, 8], [0.06, 0.12], (at) => h.puff(at, 0.08, [1500, 600], 0.45, { attack: 0.004, q: 1.1, pan: 0.5 }))
    return [[0, 3.6, 4.6, surf(h, 0.9)], [0.7, 2, 3.4, flags]]
  },
  lyson: (h) => {
    h.loop('noise', 0.05, 1, h.filter('bandpass', 2400, 0.6, h.gusts(1, 0.5)))
    const mast: Act = (at) => h.few(at, [2, 3], [0.15, 0.3], (at) => h.hit('ting', at, between(h.r, 0.05, 0.1)))
    return [[0, 3.8, 5, surf(h, 0.8)], [1.2, 3, 4.6, mast]]
  },
  /** A wide river, a ferry, and a magpie-robin. */
  lam: (h) => {
    h.loop('noise', 0.04, 1, h.filter('bandpass', 2200, 0.6, h.gusts(1, 0.5)))
    return [[0.4, 9, 12, longtail(h)], [0.8, 2.2, 3.8, chatter(h, 2300, 3300, 0.14)], [2, 5, 8, rope(h, 52, 0.4)]]
  },
  /** Every sound comes back from an island. */
  halong: (h) => {
    const rocks = h.echo(0.55, 0.45, 1400)
    const hoot: Act = (at) => { for (const f of [147, 185, 220]) h.tone(at, 1.7, [f * 0.985, f, f, f * 0.99], 0.12, { type: 'sawtooth', attack: 0.12, hold: 1, pan: -0.3, to: rocks }) }
    return [[0.2, 1.2, 2.2, (at) => h.puff(at, 0.3, [420, 260], 0.7, { attack: 0.03, q: 2 })], [1.6, 11, 14, hoot], [2.8, 6, 8, rope(h, 40, 0.5)]]
  },
  /** Somebody plays a leaf on the next hill. */
  terraces: (h) => {
    h.loop('crickets', 0.04)
    const hills = h.echo(0.6, 0.4, 1500)
    const flute: Act = (at) => { let w = 0; for (const [f, long] of [[523.3, 0.4], [587.3, 0.3], [784, 1.2]] as const) { sao(h.ctx, hills, h.noise, at + w, long, f, 0.2, w ? 1 : 1.1); w += long } }
    const bell: Act = (at) => h.few(at, [2, 4], [0.2, 0.4], (at) => h.hit('goat bell', at, 0.16, 0.55))
    return [[0.9, 7, 9, flute], [0.4, 2.4, 4, bell]]
  },
  /** Gongs, far away. */
  highland: (h) => {
    h.loop('leaves', 0.3, 1, h.gusts(1, 0.5))
    const house = h.echo(0.42, 0.4, 900)
    const gongs: Act = (at) => [0, 0.42, 0.84, 1.05, 1.47].forEach((w, k) => h.hit('temple bell', at + w, 0.22, [1.6, 2, 2.4, 2, 1.6][k]!, house))
    return [[0.6, 5.5, 7, gongs], [0.9, 2, 3.4, chatter(h, 2600, 4200, 0.12)]]
  },
  /** Water, wings, and a boat between the flowers. */
  mekong: (h) => {
    h.loop('bubbles', 0.12, 0.8)
    const wing = h.filter('bandpass', 720, 0.8)
    const bee: Act = (at) => { const f = between(h.r, 190, 235); h.tone(at, 1.6, [f, f * 1.12, f * 0.97, f * 1.1], 0.22, { type: 'sawtooth', attack: 0.6, hold: 0.4, pan: [-0.8, 0.8], to: wing }) }
    return [[0.4, 7, 9, longtail(h)], [0.7, 2, 3.4, bee], [1.1, 2, 3.2, chatter(h, 2100, 3600, 0.13)]]
  },
  /** Five in the morning on the water, and everybody is shouting what they have. */
  market: (h) => {
    h.loop('crowd', 0.2, 1.05, h.filter('bandpass', 800, 0.5))
    h.loop('bubbles', 0.12, 0.7)
    const calls: Act = (at) => { h.call(at, 0.3, [380, 420], 'ơ', 0.9, { attack: 0.03, hold: 0.15, pan: -0.4 }); h.call(at + 0.32, 0.8, [470, 440, 392], 'a', 0.9, { attack: 0.03, hold: 0.4, pan: -0.4 }) }
    return [[0.2, 4, 6, longtail(h)], [1.2, 4, 6, calls]]
  },
  dunes: (h) => {
    const wind = h.filter('bandpass', 520, 3)
    h.loop('noise', 0.13, 1, wind)
    h.wander(wind.frequency, 170, 0.8)
    // It comes over the ridge, whistles, and takes some of the sand along. There is a flag on a boat.
    const gust: Act = (at) => {
      h.puff(at, 2.8, [430, 640, 1150, 1010, 620], 1.4, { attack: 0.9, hold: 0.3, q: 7, pan: [-0.5, 0.4] })
      h.puff(at + 0.5, 2.5, [5200, 7600, 5600], 0.2, { attack: 0.8, q: 0.8, pan: [-0.3, 0.6] })
      h.few(at + 0.9, [8, 10], [0.07, 0.15], (at) => h.puff(at, 0.07, [1900, 700], 0.7, { attack: 0.004, q: 1.2, pan: 0.5 }))
    }
    // Bánh căn: clay on clay, over a small fire.
    const lids: Act = (at) => [0, 0.12, 0.33, 0.43].forEach((w, k) => h.hit('clay', at + w, 0.5 - k * 0.05, [1, 1.13, 0.92, 1.06][k]!))
    return [[0, 4.4, 5.6, gust], [2.9, 3.6, 5.4, lids]]
  },

  cham: (h) => {
    h.loop('thorns', 0.07, 1, h.gusts(1, 0.5))
    // Three blades, and one of them whistles a little.
    let blade = 0
    const turbine: Act = (at) => {
      const own = blade++ % 3 ? 1 : 1.3
      h.puff(at, 1.25, [260 * own, 700 * own, 300], 0.8 * own, { attack: 0.5, q: 1.4 })
      h.puff(at + 0.3, 0.7, [1500 * own, 900], 0.14 * own, { attack: 0.25, q: 2 })
    }
    const goats: Act = (at) => {
      const bell = [1, 1.19, 0.86, 1.36][Math.floor(h.r() * 4)]!
      h.few(at, [2, 4], [0.11, 0.25], (at) => h.hit('goat bell', at, between(h.r, 0.12, 0.24), bell * between(h.r, 0.995, 1.005)))
    }
    return [[0.1, 1.38, 1.42, turbine], [0.6, 1.2, 2.4, goats]]
  },

  bay: (h) => {
    // The last boat of the year comes in.
    h.wander(h.loop('diesel', 0.3, 0.98, h.filter('lowpass', 1500, 0.5, h.side(-0.4))), 0.1, 0.4)
    const surf: Act = (at) => {
      h.puff(at, 2.9, [600, 1900, 1000], 0.6, { attack: 0.9, q: 0.5 })
      h.puff(at + 1.3, 1.6, [3600, 2400], 0.18, { attack: 0.4 })
    }
    const mast: Act = (at) => h.few(at, [2, 4], [0.13, 0.31], (at, k) => h.hit('ting', at, between(h.r, 0.07, 0.14), k % 2 ? 1.12 : 1))
    return [[0, 3.4, 4.4, surf], [0.6, 1.5, 2.7, mast], [2.6, 4.5, 6, rope(h, 38, 0.6)]]
  },

  /** The sea takes its time here. */
  cape: (h) => {
    h.wander(h.loop('noise', 0.13, 1, h.filter('lowpass', 420, 0.5)), 0.06, 0.4)
    const cliff = h.echo(0.31, 0.25, 1700)
    // It pulls back between the stones. Then it comes.
    const surf: Act = (at) => {
      h.puff(at, 2, [1300, 420], 0.55, { attack: 0.4, q: 3 })
      h.puff(at + 0.9, 3, [120, 420, 240], 1, { attack: 1.4, type: 'lowpass' })
      h.puff(at + 2.1, 3.4, [1700, 900, 420], 0.95, { attack: 0.3, q: 0.4 })
      h.puff(at + 2.4, 3.8, [4800, 2800], 0.24, { attack: 0.5 })
    }
    const gull: Act = (at) => {
      for (let k = 0; k < 4; k++) h.call(at + k * 0.36, 0.3, [980 - k * 25, 1480 - k * 60, 900], 'e', 0.75 * (1 - k * 0.17), { attack: 0.03, hold: 0.1, pan: -0.5 + k * 0.1, to: cliff })
    }
    // Everybody came to see the sun. Somebody's phone thinks they are still in bed.
    const alarm: Act = (at) => {
      for (let k = 0; k < 7; k++) h.tone(at + Math.floor(k / 4) * 0.62 + (k % 4) * 0.11, 0.07, [2093], 0.06, { type: 'square', attack: 0.004, hold: 0.04, pan: 0.6 })
    }
    return [[0, 6.8, 7.8, surf], [0.5, 3, 4.6, gull], [4.3, 40, 60, alarm]]
  },

  /** Ten thousand pots along the road, and the bees have found every one. */
  mai: (h) => {
    h.loop('noise', 0.17, 1, h.filter('bandpass', 3000, 0.7, h.gusts(1, 0.55)))
    const wing = h.filter('bandpass', 720, 0.8)
    const bee: Act = (at) => {
      const [f, from] = [between(h.r, 190, 235), between(h.r, -0.9, 0.9)]
      h.tone(at, 1.7, [f, f * 1.12, f * 0.97, f * 1.16, f * 1.02, f * 0.92], 0.3, { type: 'sawtooth', attack: 0.6, hold: 0.4, pan: [from, -from], to: wing })
    }
    const bamboo: Act = (at) => h.few(at, [2, 4], [0.1, 0.34], (at) => h.hit('bamboo', at, between(h.r, 0.3, 0.6), between(h.r, 0.82, 1.3)))
    // Water for the buds, but not too much: they must not open before the day.
    const spray: Act = (at) => [0, 0.24, 0.47].forEach((w) => h.puff(at + w, 0.14, [5200, 4100], 0.36, { attack: 0.015, hold: 0.05, q: 0.8, pan: 0.4 }))
    return [[0.3, 1.3, 2.2, bee], [0.6, 1.3, 2.4, bamboo], [1.8, 4, 6, spray], [3.3, 5, 7, rope(h, 60, 0.6)]]
  },

  lantern: (h) => {
    h.loop('crowd', 0.16, 0.94, h.filter('bandpass', 700, 0.4))
    const water = h.echo(0.38, 0.4, 1500)
    // The river, against a boat.
    const river: Act = (at) => {
      const f = between(h.r, 280, 440)
      h.puff(at, 0.2, [f * 1.6, f], 0.8, { attack: 0.02, q: 2.5 })
      h.tone(at + 0.03, 0.09, [f, f * 1.6], 0.4, { attack: 0.008 })
    }
    // Somebody on the other bank is practising.
    const flute: Act = (at) => {
      let w = 0
      for (const [f, long] of h.r() < 0.5 ? [[440, 0.5], [587.3, 0.35], [659.3, 1.3]] as const : [[587.3, 0.4], [493.9, 0.4], [440, 1.4]] as const) {
        sao(h.ctx, water, h.noise, at + w, long, f, 0.26, w ? 1 : 1.12)
        w += long
      }
    }
    // Kính coong!
    const bicycle: Act = (at) => {
      for (let k = 0; k < 7; k++) h.hit('ting', at + k * 0.055, 0.05 + 0.012 * k, 1.05)
      h.hit('ting', at + 0.52, 0.15, 0.84)
    }
    return [[0.2, 0.8, 1.7, river], [0.9, 6.4, 8, flute], [3.7, 6, 9, bicycle]]
  },

  /** A thousand people with their phones in the air, and a town that has no room left. For the dragon see `fire`. */
  dragon: (h) => {
    h.loop('crowd', 0.2, 1.05, h.side(-0.5))
    h.loop('crowd', 0.17, 1.27, h.side(0.5))
    h.loop('engines', 0.14, 0.7, h.filter('lowpass', 420, 0.5))
    return []
  },

  /** In a cloud. Everything one hears is below. */
  pass: (h) => {
    const wind = h.filter('bandpass', 300, 1.1)
    h.loop('noise', 0.17, 1, wind)
    h.wander(wind.frequency, 110, 0.7)
    const valley = h.echo(0.92, 0.45, 800)
    const wires: Act = (at) => {
      h.tone(at, 3, [698, 706, 697, 702], 0.09, { attack: 1.2, hold: 0.3, pan: 0.4 })
      h.tone(at + 0.3, 2.6, [1048, 1062, 1046], 0.06, { attack: 1.1, hold: 0.2, pan: 0.4 })
    }
    // It goes home too, and says so to the mountains.
    const train: Act = (at) => {
      for (const [w, long] of [[0, 1], [1.25, 0.4]] as const) for (const f of [220, 329.6, 392]) {
        h.tone(at + w, long + 0.35, [f * 0.985, f, f, f * 0.99], 0.17, { type: 'sawtooth', attack: 0.09, hold: long * 0.8, pan: -0.3, to: valley })
      }
    }
    return [[0.2, 2.4, 3.4, wires], [0.8, 7.5, 9.5, train]]
  },

  /** It is raining, and nobody minds. */
  river: (h) => {
    h.loop('rain', 0.42, 1.15, h.filter('highpass', 1500, 0.5))
    const water = h.echo(0.34, 0.3, 1600)
    const eaves = (pan: number, speed: number): Act => {
      const side = h.side(pan)
      return (at) => h.hit('drop', at, 0.3, speed * between(h.r, 0.985, 1.015), side)
    }
    const bell: Act = (at) => h.hit('temple bell', at, 0.6)
    // She calls the other boat, or the evening. Three notes of the southern scale, and none of them is home.
    const boatwoman: Act = (at) => {
      h.call(at, 1.05, [392, 440, 440], 'ơ', 0.8, { attack: 0.16, hold: 0.6, shake: [30, 5.1], pan: 0.35, to: water })
      h.call(at + 1, 0.5, [440, 392, 392], 'o', 0.7, { attack: 0.07, hold: 0.25, pan: 0.35, to: water })
      h.call(at + 1.45, 1.7, [375, 349.2, 349.2, 343], 'ơ', 0.8, { attack: 0.1, hold: 0.8, shake: [45, 5.1], pan: 0.35, to: water })
    }
    return [[0.3, 0.9, 0.98, eaves(-0.4, 1)], [0.7, 1.36, 1.46, eaves(0.1, 0.76)], [1, 2.1, 2.3, eaves(0.5, 1.2)], [0.9, 9, 11, bell], [2.6, 9, 11, boatwoman]]
  },

  caves: (h) => {
    const cave = h.echo(0.36, 0.55, 1900)
    const deep = h.filter('lowpass', 1100, 0.5, cave)
    // The boatman switches it off, and there is the cave.
    const engine: Act = (at) => h.run('diesel', at, 2.3, [1.1, 1.1, 1.1, 1, 0.6, 0.3], 0.9, { attack: 0.02, hold: 1.7, to: cave })
    const swifts: Act = (at) => {
      const [f, from] = [between(h.r, 2600, 3300), between(h.r, -0.7, 0.7)]
      h.few(at, [3, 5], [0.12, 0.14], (at, k) => h.tone(at, 0.08, [f * 1.1, f * 1.3, f * 0.9], 0.13, { attack: 0.01, hold: 0.02, pan: from * (1 - k * 0.4), to: cave }))
    }
    const drip: Act = (at) => h.hit('drop', at, 0.4, between(h.r, 0.65, 1.1), cave)
    // It says something, once. The cave says it three times.
    const goat: Act = (at) => {
      for (let k = 0; k < 4; k++) h.call(at + k * 0.86, 0.55, [330, 352, 318], 'e', 0.8 * 0.5 ** k, { attack: 0.03, hold: 0.3, shake: [130, 9], pan: [0.5, -0.4, 0.2, 0][k]!, to: k ? deep : cave })
    }
    return [[0, 13, 16, engine], [2.4, 2.1, 3.3, swifts], [2.6, 1.3, 2.4, drip], [3.7, 30, 40, goat]]
  },

  /** The biggest cave there is. */
  doong: (h) => [[0.4, 4.3, 4.5, (at) => h.hit('lone drop', at, 0.9)]],

  /** Two birds nobody has ever seen. In a poem by Bà Huyện Thanh Quan one of them calls for the country, and the other for home. */
  ngang: (h) => {
    const grass = h.filter('bandpass', 2700, 0.6, h.gusts(1, 0.6))
    h.loop('noise', 0.1, 1, grass)
    h.wander(grass.frequency, 800, 0.8)
    const hill = h.echo(0.52, 0.2, 1600)
    const birds: Act = (at) => {
      // Quốc quốc.
      for (const w of [0, 0.33]) h.call(at + w, 0.18, [560, 820, 760], 'o', 0.9, { attack: 0.02, hold: 0.07, pan: -0.7, to: hill })
      // Gia gia.
      const answer = at + between(h.r, 1.5, 1.9)
      for (const w of [0, 0.27]) h.call(answer + w, 0.21, [1240, 1180, 930], 'a', 0.6, { attack: 0.015, hold: 0.08, pan: 0.7, to: hill })
    }
    return [[0.7, 4, 4.8, birds]]
  },

  karst: (h) => {
    h.loop('crickets', 0.06)
    // The loudspeaker of the commune has news for everybody, and the hills repeat it.
    h.loop('speaker', 0.45, 1, h.filter('bandpass', 1150, 1.4, h.gusts(0.7, 0.4, h.echo(0.41, 0.5, 1500))))
    // The rope, the water, and what runs off the blade.
    const strap = rope(h, 72, 0.45)
    const oar: Act = (at) => {
      strap(at)
      h.puff(at + 0.45, 0.42, [380, 900, 520], 0.9, { attack: 0.06, q: 1.5 })
      h.few(at + 1.05, [3, 5], [0.1, 0.24], (at) => h.hit('drop', at, 0.22, between(h.r, 0.8, 1.25)))
    }
    const duck: Act = (at) => {
      const f = between(h.r, 235, 290)
      for (let k = 0; k < 5; k++) h.call(at + k * 0.17, 0.13, [f * 1.1, f * 1.2, f * 0.85], 'e', 1.1 * (1 - k * 0.14), { attack: 0.01, hold: 0.05, pan: -0.45 })
    }
    return [[0.2, 2.5, 2.9, oar], [1.3, 3, 4.6, duck]]
  },

  /** Rain, a yard, a fire, and the kitchen. */
  village: (h) => {
    h.loop('rain', 0.1, 1, h.filter('highpass', 1300, 0.5))
    h.loop('bubbles', 0.2, 0.9)
    h.loop('crackle', 0.4, 0.9)
    const paddy = h.echo(0.43, 0.3, 1300)
    const kitchen = h.filter('lowpass', 1700, 0.6)
    // Two bullfrogs. One says ềnh, the other says oàng.
    const frogs: Act = (at) => {
      h.call(at, 0.42, [168, 205, 196], 'ơ', 0.8, { attack: 0.06, hold: 0.2, pan: -0.6 })
      h.call(at + 0.62, 0.46, [148, 138, 121], 'o', 0.9, { attack: 0.05, hold: 0.22, pan: 0.6 })
    }
    // The pot has something to say as well.
    const lid: Act = (at) => [0, 0.09, 0.21].forEach((w, k) => h.hit('clay', at + w, 0.14 - k * 0.03, 1.9 + k * 0.05))
    // One dog has heard something and says so. Another has heard the dog.
    const dogs: Act = (at) => {
      for (const [w, f, peak, pan] of [[0, 390, 0.5, -0.7], [0.24, 390, 0.5, -0.7], [0.95, 310, 0.36, 0.6], [1.19, 310, 0.36, 0.6]] as const) {
        h.call(at + w, 0.17, [f * 0.9, f * 1.25, f * 0.7], 'a', peak, { attack: 0.012, hold: 0.04, pan, to: paddy })
        h.puff(at + w, 0.1, [1300, 700], peak * 0.3, { attack: 0.01, pan, to: paddy })
      }
    }
    const laughing: Act = (at) => {
      for (let k = 0; k < 7; k++) {
        h.puff(at + k * 0.17, 0.05, [1500], 0.15, { attack: 0.01, to: kitchen })
        h.call(at + 0.03 + k * 0.17, 0.12, [455 - k * 22, 430 - k * 24, 360 - k * 20], 'a', 0.95 * (1 - k * 0.09), { attack: 0.015, hold: 0.05, pan: 0.15, to: kitchen })
      }
    }
    return [[0.3, 2.4, 3.4, frogs], [0.9, 1.9, 3.3, lid], [1.7, 4, 6, dogs], [3.3, 7, 10, laughing]]
  },

  /** The fifth day of the year. It has stopped raining, but the roof has not noticed yet. */
  morning: (h) => {
    const fields = h.echo(0.48, 0.34, 1500)
    const eaves: Act = (at) => h.few(at, [1, 3], [0.16, 0.5], (at) => h.hit('drop', at, 0.34, between(h.r, 0.7, 1.5), h.gain))
    // Swallows on a wire: a lot of small talk, and a long thin word at the end.
    const swallows: Act = (at) => {
      const side = between(h.r, -0.5, 0.1)
      let w = 0
      for (let k = 0; k < 9; k++, w += between(h.r, 0.055, 0.11)) {
        const f = between(h.r, 3300, 5200)
        h.tone(at + w, 0.05, [f, f * between(h.r, 0.8, 1.35), f * 0.95], 0.11, { attack: 0.006, hold: 0.015, pan: side })
      }
      h.tone(at + w, 0.42, [4300, 3300, 3700, 2900], 0.09, { attack: 0.03, hold: 0.2, pan: side })
    }
    // Ò ó o o. Everybody has been up for an hour.
    const rooster: Act = (at) => {
      for (const [w, long, path] of [[0, 0.16, [520, 610]], [0.2, 0.24, [600, 860, 820]], [0.47, 0.17, [760, 740]], [0.67, 0.95, [800, 900, 780, 560]]] as const) {
        h.call(at + w, long, path, w === 0.67 ? 'o' : 'a', 0.5, { attack: 0.02, hold: long * 0.55, pan: 0.6, to: fields })
      }
    }
    const ducks: Act = (at) => {
      const f = between(h.r, 250, 290)
      for (let k = 0; k < 3; k++) h.call(at + k * 0.19, 0.12, [f * 1.1, f * 1.18, f * 0.86], 'e', 0.55 * (1 - k * 0.2), { attack: 0.01, hold: 0.05, pan: -0.3 })
    }
    // The church across the fields, before the engine starts.
    const church: Act = (at) => h.hit('temple bell', at, 0.16, 2.1, fields)
    return [[0.2, 0.7, 1.5, eaves], [0.6, 2.2, 3.6, swallows], [1.4, 9, 12, rooster], [3.4, 4.5, 7, ducks], [2.2, 3.1, 3.2, church]]
  },
}

/** Psshhh. And half a second later, because everybody held their breath: ôôô! */
function fire(h: Here, at: number): void {
  h.puff(at, 1.25, [3200, 5200, 3600], 0.45, { attack: 0.05, hold: 0.6, type: 'highpass' })
  h.puff(at + 0.05, 0.9, [260, 520, 300], 0.7, { attack: 0.12, hold: 0.3, q: 0.8 })
  for (const [k, f] of [208, 262, 311, 392].entries()) h.call(at + 0.45 + k * 0.03, 1.15, [f * 0.8, f * 1.12, f * 0.82], 'o', 0.4, { attack: 0.22, hold: 0.25, pan: k * 0.45 - 0.7 })
}

/** In decibels, so that they are all equally far away: 13 under the music, and a little less where there is none. Measured, see airlook.ts. */
const LOUD: Record<Scenery, number> = {
  city: -22.3, vungtau: -17.5, vinhhy: -16, eogio: -17, lyson: -16, lam: -15.5, halong: -15.5, terraces: -14, highland: -16, mekong: -16.5, market: -19.5, rubber: -21.8, dunes: -13.5, cham: -14.6, bay: -17.6, cape: -19.1, mai: -18.9, lantern: -21.2,
  dragon: -24.0, pass: -18.0, river: -18.6, caves: -13.6, doong: -15.6, ngang: -12.0, karst: -14.6, village: -15.6,
  morning: -16.4,
}

/** What one hears in a place when one closes one's eyes. */
export class Airs {
  private readonly ctx: BaseAudioContext
  private readonly noise: AudioBuffer
  private readonly level: Fader
  private here: Here | undefined
  private place: Scenery | undefined
  private visits = 0
  private fires = false

  constructor(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
    this.ctx = ctx
    this.noise = noise
    this.level = new Fader(ctx, 1)
    this.level.node.connect(out)
  }

  /** The air of the last place goes, and that of this one comes. */
  go(place: Scenery): void {
    if (place === this.place) return
    this.here?.leave()
    this.place = place
    const now = this.ctx.currentTime
    const here = new Here(this.ctx, this.level.node, this.noise, 10 ** (LOUD[place] / 20), ++this.visits * 101)
    for (const again of AIRS[place](here)) here.events.push({ next: now + again[0], again })
    this.here = here
  }

  /** 1 when everybody should be quiet. Less than nothing when there is nobody else to listen to. */
  hush(k: number): void {
    this.level.go(0.35 ** k, 0.3)
  }

  /** Call every frame. `flame` is how much fire comes out of the dragon just now. */
  tick(flame = 0): void {
    const { here } = this
    if (!here) return
    const now = this.ctx.currentTime
    for (const e of here.events) {
      // Nobody makes up for what was missed.
      if (e.next < now) e.next = now + 0.02
      const [, lo, hi, act] = e.again
      for (; e.next < now + AHEAD; e.next += between(here.r, lo, hi)) act(e.next)
    }
    // The dragon does not breathe by our clock.
    const fires = this.place === 'dragon' && flame > 0
    if (fires && !this.fires) fire(here, now + 0.02)
    this.fires = fires
  }
}
