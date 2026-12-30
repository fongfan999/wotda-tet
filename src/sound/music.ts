import type { Show } from '../lands/land.ts'
import { rng, shuffle, type Rng } from '../sim/rng.ts'
import { PLACES, type Scenery } from '../sim/road.ts'

/** What the players need to know about the moment. */
export interface Scene {
  place: Scenery
  phase: 'room' | 'pack' | 'ride' | 'gate' | 'yard' | 'midnight' | 'after' | 'bye' | 'lull'
  /** How far through the place, 0 to 1. In the village the gate is at 1. */
  progress: number
  /** 0 is usual, 1 is silence: somebody is speaking, or nobody should. Coming home and midnight are played all the same. */
  calm: number
  /** What the dragon is doing. */
  show?: Show | undefined
}

// The tune ----------------------------------------------------------------------------------------

/** The five notes of the scale, and the first two again an octave up. */
const NAMES = ['hò', 'xự', 'xang', 'xê', 'cống', 'liu', 'ú'] as const
type Bar = readonly (readonly [(typeof NAMES)[number] | '', number])[]

/**
 * Eight bars of two beats. The number says for how many eighths a note is held. It rises and falls the way the words do in Vietnamese: it
 * begins with a question, "Về không con?", and ends with the answer, "Về đến nhà rồi."
 * The last word is hò, where every tune in this country comes home. On the road nobody plays it. Liu is the same note seen from far away.
 */
export const TUNE: readonly Bar[] = [
  [['xự', 1], ['xê', 1], ['cống', 2]],
  [['xê', 1.5], ['xang', 0.5], ['xê', 2]],
  [['xự', 1], ['xang', 1], ['xê', 1], ['cống', 1]],
  [['liu', 1], ['xê', 3]],
  [['cống', 1], ['liu', 1], ['ú', 2]],
  [['liu', 1], ['cống', 1], ['xê', 1], ['xang', 1]],
  [['xự', 1], ['xê', 1], ['xự', 2]],
  [['hò', 4]],
]
const ALMOST = TUNE[6]!
/**
 * The other tune: a lullaby, for one string. It goes along the words every mother in the south knows, and nobody knows who made them:
 * "Ầu ơ… Ví dầu cầu ván đóng đinh, cầu tre lắt lẻo gập ghềnh khó đi. Khó đi mẹ dắt con đi, con đi trường học, mẹ đi trường đời."
 */
export const LULLABY: readonly Bar[] = [
  [['xê', 1.5], ['cống', 0.5], ['xê', 6]],
  [['cống', 1], ['xê', 1], ['xê', 1], ['liu', 1]], [['liu', 1], ['cống', 1], ['xê', 2]],
  [['xê', 1], ['xang', 1], ['liu', 1], ['cống', 1]], [['xự', 1], ['xang', 1], ['liu', 1], ['xê', 3]],
  [['liu', 1], ['xê', 1], ['xự', 1], ['liu', 1]], [['xê', 1], ['xê', 3]],
  [['xê', 1], ['xê', 1], ['xang', 1], ['hò', 1.5]], [['xự', 1], ['xê', 1], ['xang', 1], ['hò', 5]],
]

/** What happens on the road instead of the last two bars. */
interface Ending { bars: readonly [Bar, Bar]; horn?: true }
/** Somebody behind you is in a hurry. */
const HORN: Ending = { bars: [ALMOST, []], horn: true }
const ENDINGS: readonly Ending[] = [
  // One foot in the air.
  { bars: [ALMOST, []] },
  // It turns round, as if it had left something behind.
  { bars: [[['xự', 1], ['xê', 1], ['xự', 1], ['xang', 1]], [['xê', 1], ['cống', 1], ['xê', 2]]] },
  HORN,
  // It has forgotten how it goes.
  { bars: [ALMOST, [['', 1], ['xự', 1], ['xê', 2]]] },
]

const HO = 293.66
/** In semitones. The North, and the way the same five notes lean in Huế. */
const NORTH = [0, 2, 5, 7, 9]
const SOUTH = [0, 3, 5, 7, 10]
const pitch = (n: number, scale = NORTH): number => HO * 2 ** ((scale[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5)) / 12)

/** The open strings of a tranh that is at home, and the low string under each bar. On the road it stays away from hò as well. */
const OPEN = [-5, -2, 0, 3, 5] as const
const LOW = { road: [-2, -4, -2, -2, -3, -3, -2, -2, -2, -4], home: [-5, -2, -5, -2, -3, -3, -2, -5] } as const
/** Á: a finger runs over the strings. On the road it leaves out hò, at home it does not, and at the very end it takes all the open ones. */
const RUNS = {
  road: { strings: [11, 9, 8, 7, 6, 4, 3, 2], gap: 0.034, soft: 0.5, seconds: 1.6 },
  home: { strings: [10, 9, 8, 7, 6, 5, 4, 3], gap: 0.034, soft: 0.5, seconds: 1.6 },
  end: { strings: OPEN, gap: 0.05, soft: 1, seconds: 2.9 },
} as const
type Run = keyof typeof RUNS

// What it wears -----------------------------------------------------------------------------------

interface Dress {
  /** Seconds to a beat. */
  beat: number
  lead: 'tranh' | 'bau' | 'sao' | 'all'
  loud: number
  /** Octaves up. */
  up?: number
  south?: true
  /** Two bars in sixteenths. The drum: T, t softer, c the stick on its rim. */
  drum?: string
  /** The clapper: x, and o the lower block. */
  clap?: string
  brass?: string
  /** The low strings: L, l an octave higher, m the one between. */
  low?: string
  /** How fond of ornaments the player is, 0 to 1. */
  frills?: number
  /** How much the walls give back. */
  echo?: number
}

const ROAD: Partial<Record<Scenery, Dress>> = {
  city: { beat: 0.5, lead: 'tranh', loud: 0.66, frills: 0.9, drum: 'T..t..t.T.t...c.', clap: 'x.x.x.x.x.x.x.xx', low: 'L.......L...l...' },
  // Row after row after row.
  rubber: { beat: 0.56, lead: 'tranh', loud: 0.76, frills: 0.4, drum: 't.......t.....t.', clap: '....x.......x...', low: 'L...l...L...l...' },
  vungtau: { beat: 0.52, lead: 'tranh', loud: 0.74, frills: 0.8, drum: 'T...t...T.t.t...', clap: '..x...x...x...x.', low: 'L.......l...m...' },
  vinhhy: { beat: 0.56, lead: 'tranh', loud: 0.74, frills: 1, drum: 'T..t..t.T..t....', clap: '..x...x...x...x.', low: 'L...m...l...m...' },
  eogio: { beat: 0.54, lead: 'sao', loud: 0.76, frills: 0.8, drum: 'T...t.t.T...t.t.', clap: '..x...x...x...x.', low: 'L.......l...m...' },
  lyson: { beat: 0.62, lead: 'tranh', loud: 0.74, frills: 0.7, drum: 't.......t...t...', clap: '......x.......x.', low: 'L...m...l...m...' },
  lam: { beat: 0.82, lead: 'bau', loud: 0.5, drum: 't...............', low: 'L.......l...m...' },
  halong: { beat: 0.7, lead: 'tranh', loud: 0.78, frills: 0.6, clap: '......x.......x.', low: 'L...m...l...m...', echo: 0.3 },
  terraces: { beat: 0.72, lead: 'sao', loud: 0.8, up: 1, frills: 0.7, drum: 't.......t.......', low: 'L.......l.......', echo: 0.35 },
  highland: { beat: 0.58, lead: 'tranh', loud: 0.74, frills: 0.4, drum: 'T..T..t.T..T..t.', low: 'L.......l.......', echo: 0.25 },
  mekong: { beat: 0.62, lead: 'tranh', loud: 0.76, frills: 1, south: true, clap: 'x...x...x...x.x.', low: 'L...m...l...m...' },
  market: { beat: 0.76, lead: 'tranh', loud: 0.76, frills: 0.9, south: true, clap: 'x.......x.......', low: 'L.......l...m...' },
  dunes: { beat: 0.58, lead: 'tranh', loud: 0.75, frills: 1, drum: 'T.......t.......', clap: '..x...x...x...x.', low: 'L.......l.......' },
  cham: { beat: 0.56, lead: 'tranh', loud: 0.73, frills: 0.6, drum: 'T..t.tt.T..t....', clap: '............x.x.', low: 'L.......L.......' },
  bay: { beat: 0.68, lead: 'tranh', loud: 0.74, frills: 0.7, drum: 't...........t...', clap: '......x.......x.', low: 'L...m...l...m...' },
  cape: { beat: 0.84, lead: 'bau', loud: 0.44, low: 'L...........m...' },
  mai: { beat: 0.54, lead: 'tranh', loud: 0.71, frills: 1, drum: 'T...t.t.T..t..t.', clap: '..x...x...x.x.xx', low: 'L.......L...l...' },
  lantern: { beat: 0.74, lead: 'sao', loud: 0.76, frills: 0.7, clap: 'x.....o...x.....', low: 'L...m...l...m...' },
  dragon: { beat: 0.6, lead: 'tranh', loud: 0.62, frills: 0.5, drum: 't...t...t...t.c.', clap: '..x...x...x...x.', low: 'L.......L.......' },
  pass: { beat: 0.66, lead: 'tranh', loud: 0.81, frills: 0.2, drum: 'T...t...T...t...', low: 'L...L...L...L...' },
  river: { beat: 0.88, lead: 'tranh', loud: 0.8, frills: 0.6, south: true, clap: 'x...............', low: 'L...........m...' },
  caves: { beat: 0.7, lead: 'tranh', loud: 0.8, up: 1, frills: 0.2, low: 'L...............', echo: 0.55 },
  ngang: { beat: 0.9, lead: 'bau', loud: 0.45, low: 'L...............' },
  karst: { beat: 0.68, lead: 'sao', loud: 0.79, frills: 0.8, drum: 't...............', clap: '..x...x...x...x.', low: 'L...m...l...m...' },
  village: { beat: 0.8, lead: 'tranh', loud: 0.78, frills: 0.5, drum: 't...............', clap: '............x...', low: 'L.......l.......' },
}
/** Over the top of Hải Vân, and down. */
const DOWNHILL: Dress = { ...ROAD.pass!, beat: 0.5, frills: 0.7, drum: 'T.t.t.t.T.t.t.tt', clap: '..x...x...x...x.', low: 'L.......L.......' }
const INDOORS: Record<Exclude<Scene['phase'], 'ride'>, Dress> = {
  room: { beat: 1, lead: 'bau', loud: 0.33 },
  pack: { beat: 0.54, lead: 'tranh', loud: 0.55, frills: 0.7, clap: 'x...x.x.x...x.x.', low: 'L.......l.......' },
  gate: { beat: 0.84, lead: 'bau', loud: 0.8 },
  yard: { beat: 1.1, lead: 'tranh', loud: 0.83 },
  midnight: { beat: 0.62, lead: 'all', loud: 0.79, frills: 0.8, drum: 'T...t.t.T.t.T.tt', clap: 'x.x.x.x.x.x.x.xx', low: 'L...l...L...l...', brass: 'z.......z.......' },
  after: { beat: 1.24, lead: 'sao', loud: 0.33, frills: 0.5 },
  // The same three notes as on the evening when Mum asked for the first time. She does not say it now.
  bye: { beat: 1.08, lead: 'sao', loud: 0.42 },
  lull: { beat: 1.02, lead: 'bau', loud: 0.62, south: true, echo: 0.28 },
}
/** Tùng tùng cắc: the lion dances for the dragon while it breathes fire. */
const LION = { drum: 'T.tTt.T.T.tTt.cc', brass: 'z...z...z...z.z.' }

/** Where on Hải Vân the climb is over, where on Đèo Ngang one may play again, and where in the village one stops to listen. */
const OVER_THE_TOP = 0.72
const FAR_SIDE = 0.66
const LISTEN = 0.8

function dressOf({ place, phase, progress }: Scene): Dress | undefined {
  if (phase !== 'ride') return INDOORS[phase]
  if (place === 'ngang' && progress < FAR_SIDE) return undefined
  return place === 'pass' && progress > OVER_THE_TOP ? DOWNHILL : ROAD[place]
}

// The players -------------------------------------------------------------------------------------

/** What they are asked to play, and when they change over: at once, at the next bar, or when they are done. */
const CUES = { ask: 'now', street: 'now', road: 'now', almost: 'bar', home: 'now', rest: 'page', whole: 'now', slow: 'page', lull: 'now' } as const
type Cue = keyof typeof CUES
const PHASES = { room: 'ask', pack: 'street', ride: 'road', gate: 'home', yard: 'rest', midnight: 'whole', after: 'slow', bye: 'ask', lull: 'lull' } as const satisfies Record<Scene['phase'], Cue>

type Frill = 'slide' | 'grace' | 'octave' | 'tremble' | undefined
interface Note { at: number; long: number; n: number; loud: number; frill: Frill }
/** One time through, counted in sixteenths. */
interface Page { cue: Cue; notes: readonly Note[]; long: number; low: readonly number[]; horn: boolean; hole: boolean; home: boolean; again: boolean; sweeps: readonly number[] }

/** One note of the tune, as it was meant. */
export interface Written { at: number; long: number; hz: number; lead: 'tranh' | 'bau' | 'sao' }

/** How far ahead they read, in seconds. */
const AHEAD = 0.16

/** Đàn tranh, đàn bầu, sáo trúc, a drum and a clapper. They all know one tune. */
export class Music {
  /** Only the tune, without the band. For measuring. */
  solo = false
  /** Is told about every note of the tune. */
  written: ((note: Written) => void) | undefined
  private readonly ctx: BaseAudioContext
  private readonly noise: AudioBuffer
  private readonly level: Fader
  private readonly walls: Fader
  private readonly reed: PeriodicWave
  /** Everything on the present page goes through here, so that one hand can silence it. */
  private bus: GainNode
  private seed = 1
  private r: Rng = rng(1)
  private endings: readonly Ending[] = ENDINGS
  private round = 0
  private cue: Cue | undefined
  private day = 0
  private due: 'now' | 'bar' | 'page' | undefined
  private dress: Dress = INDOORS.room
  private lion = false
  private page: Page | undefined
  /** The next sixteenth, when it comes, and how long a beat is by now. */
  private i = 0
  private at = 0
  private beat = 1
  private last = pitch(1)

  constructor(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
    this.ctx = ctx
    this.noise = noise
    this.level = new Fader(ctx, 1)
    this.level.node.connect(out)
    // The room they play in. It is small, except in a cave.
    this.walls = new Fader(ctx, 0.1)
    const back = ctx.createDelay(1)
    back.delayTime.value = 0.29
    const dull = ctx.createBiquadFilter()
    dull.type = 'lowpass'
    dull.frequency.value = 2100
    const again = ctx.createGain()
    again.gain.value = 0.42
    this.walls.node.connect(back).connect(dull).connect(this.level.node)
    dull.connect(again).connect(back)
    this.reed = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.5, 0.28, 0.13, 0.07, 0.04]))
    this.bus = this.fresh()
  }

  /** The number of the trip decides how the tune is ornamented and how it breaks off. The tune itself is always the same. */
  compose(seed: number): void {
    this.seed = seed ^ 0x3c6ef372
    this.r = rng(this.seed)
    this.endings = shuffle(this.r, ENDINGS)
    this.round = 0
    this.cue = undefined
    this.stop()
  }

  /** Call every frame. */
  play(scene: Scene): void {
    const now = this.ctx.currentTime
    const dress = dressOf(scene)
    const asked = PHASES[scene.phase]
    const matters = asked === 'home' || asked === 'whole'
    const cue = !dress || (scene.calm > 0.97 && !matters) ? undefined : asked === 'road' && scene.place === 'village' && scene.progress > LISTEN ? 'almost' : asked
    // Every morning on the road it begins again.
    const day = scene.phase === 'ride' ? Math.floor(PLACES.find((p) => p.id === scene.place)!.hours[0] / 24) : 0
    this.level.go(1 - scene.calm * (matters ? 0.3 : 1), 0.25)
    if (dress) this.walls.go(dress.echo ?? 0.1, 0.3)
    this.lion = scene.phase === 'ride' && !!scene.show && scene.show.t > 0.1 && scene.show.t < 5.2
    if (dress) this.dress = dress
    if (cue !== this.cue || (cue && day !== this.day)) {
      this.cue = cue
      this.day = day
      this.due = cue && CUES[cue]
      if (!cue) this.stop(true)
    }
    if (this.due === 'now' || (this.due && !this.page)) this.begin(now + 0.07)
    // Whoever has been away goes on from here, not from where the clock is.
    if (this.at < now) this.at = now + 0.03
    while (this.page && this.at < now + AHEAD) this.step()
  }

  /** One string, for whoever needs one: 0 is the low hò. */
  pluck(n: number, wait = 0, peak = 0.2): void {
    this.tranh(this.ctx.currentTime + wait, pitch(n - 5), peak, 1.4, -60, 0, this.level.node)
  }

  private fresh(): GainNode {
    const bus = this.ctx.createGain()
    bus.connect(this.level.node)
    bus.connect(this.walls.node)
    return bus
  }

  /** A hand on the strings. Or nobody plays on, and the last string rings until it is done. */
  private stop(ring = false): void {
    if (this.page) {
      this.bus.gain.setTargetAtTime(0, this.ctx.currentTime + (ring ? 0.5 : 0), ring ? 0.7 : 0.13)
      this.bus = this.fresh()
    }
    this.page = undefined
  }

  private begin(at: number): void {
    this.stop()
    this.due = undefined
    if (!this.cue) return
    this.page = this.write(this.cue)
    this.i = 0
    this.at = at
    this.beat = this.dress.beat
    if (this.cue !== 'whole') return
    if (!this.solo) this.sweep('home', at)
    this.at += 0.34
  }

  /** Writes out the next time through: the tune, how it ends, and what the fingers do on the way. */
  private write(cue: Cue): Page {
    const { dress } = this
    const r = rng(this.seed + this.round * 7919)
    const road = cue === 'street' || cue === 'road'
    // In Saigon the first thing that happens to a tune is a horn.
    const ending = this.round || cue !== 'road' ? this.endings[this.round % this.endings.length]! : HORN
    if (road) this.round++
    const bars: readonly Bar[] = road ? [...TUNE.slice(0, 6), ...ending.bars] : cue === 'ask' ? TUNE.slice(0, 1) : cue === 'almost' ? [ALMOST] : cue === 'home' ? TUNE.slice(6) : cue === 'rest' ? [] : cue === 'lull' ? LULLABY : TUNE
    const notes: Note[] = []
    // She takes the breath she needs. Everybody else keeps to the bars.
    let next = 0
    bars.forEach((bar, b) => {
      let at = cue === 'lull' ? next : b * 8
      for (const [name, eighths] of bar) {
        const long = eighths * 2
        const n = NAMES.indexOf(name as 'hò')
        const chance = r()
        const which = r()
        if (n >= 0) notes.push({
          at, long, n,
          loud: (at % 8 === 0 ? 1 : at % 4 === 0 ? 0.9 : 0.78) * (0.95 + r() * 0.1),
          frill: chance > (dress.frills ?? 0) ? undefined : long >= 6 ? (dress.south ? undefined : 'tremble') : which < 0.45 ? 'slide' : which < 0.7 ? 'grace' : at % 8 ? 'slide' : 'octave',
        })
        at += long
      }
      next = at
    })
    // The run lands on the first beat of a line.
    const band = dress.lead === 'tranh' || dress.lead === 'all'
    const sweeps = [32, 0].filter((i) => band && r() < (dress.frills ?? 0) && (road || (cue === 'whole' && i)))
    // In the yard nobody plays for anybody. A finger finds a string, and later another.
    if (cue === 'rest') for (let at = 0, k = 0; at < 60; at += 6 + 2 * Math.floor(r() * 5), k = (k + 1 + Math.floor(r() * 4)) % 5) {
      notes.push({ at, long: 6, n: OPEN[k]!, loud: at ? 0.7 : 1, frill: undefined })
    }
    const breath = { ask: 5, street: 4, road: 2, almost: 1, home: 3, rest: 8, whole: 2, slow: 6, lull: 4 }[cue]
    return {
      cue, notes, long: (cue === 'lull' ? Math.ceil(next / 8) : bars.length) * 8 + breath * 8,
      low: road || cue === 'almost' ? LOW.road : LOW.home,
      horn: road && ending.horn === true, hole: road && !ending.bars[1].length, home: cue === 'home' || cue === 'whole' || cue === 'slow',
      again: road || cue === 'ask' || cue === 'rest' || cue === 'slow' || cue === 'lull', sweeps,
    }
  }

  /** One sixteenth. */
  private step(): void {
    const { i, at, beat, page } = this
    if (!page) return
    if (i % 8 === 0 && this.due === 'bar') return this.begin(at)
    // Between two times through the drummer goes on alone. Where there is none, nobody waits.
    const long = page.long - (page.cue === 'road' && !this.dress.drum ? 16 : 0)
    if (i >= long) {
      if (this.due) return this.begin(at)
      this.page = page.again && this.cue ? this.write(this.cue) : undefined
      this.i = 0
      return
    }
    for (const note of page.notes) if (note.at === i) this.sing(note, at, (note.long * beat) / 4, page)
    if (!this.solo) {
      this.accompany(i, at, page)
      if (page.sweeps.includes((i + 2) % long)) this.sweep(page.home ? 'home' : 'road', at + beat / 2 - 0.27)
    }
    this.i++
    // Coming home it slows down, and before the last note it waits a moment.
    const last = page.notes.at(-1)
    const slower = page.home && last && i >= last.at - 8 && i < last.at ? 1.12 + (i === last.at - 1 ? (page.cue === 'home' ? 2 : 0.9) : 0) : 1
    this.at += (beat / 4) * slower
    this.beat += (this.dress.beat - beat) * 0.12
  }

  private sing({ n, frill, loud }: Note, at: number, long: number, page: Page): void {
    const { dress } = this
    const { lead } = dress
    const scale = dress.south ? SOUTH : NORTH
    const f = (up = 0): number => pitch(n + 5 * ((dress.up ?? 0) + up), scale)
    const above = pitch(n + 1 + 5 * (dress.up ?? 0), scale) / f()
    const below = pitch(n - 1 + 5 * (dress.up ?? 0), scale) / f()
    const peak = loud * dress.loud
    const last = page.home && n === 0
    if (lead === 'tranh' || lead === 'all') {
      this.written?.({ at, long, hz: f(), lead: 'tranh' })
      // In Huế every long note trembles.
      const shake = dress.south && long > 0.6 ? 34 : long > 0.9 ? 12 : 0
      const quick = long < 0.2
      if (frill === 'grace' && !quick) this.tranh(at - 0.07, f() * above, peak * 0.2, 0.12)
      this.tranh(at, f(), peak * 0.42, this.solo ? long * 0.95 : Math.max(0.6, long * 1.15), quick ? 0 : frill === 'slide' ? 1200 * Math.log2(below) : -35, shake)
      if (frill === 'octave') this.tranh(at + 0.012, f(1), peak * 0.13, 0.6)
      if (frill === 'tremble') for (let t = 0.24, k = 0; t < long * 0.92; t += 0.085, k++) this.tranh(at + t, f(), peak * (0.1 + 0.03 * (k % 2) + 0.08 * Math.sin((t / long) * Math.PI)), 0.1)
    }
    if (lead === 'bau' || lead === 'all') {
      if (lead === 'bau') this.written?.({ at, long, hz: f(), lead: 'bau' })
      const from = page.notes[0]?.at === this.i ? f() * below : this.last
      bau(this.ctx, this.bus, this.reed, at, last ? 4.6 : long, from, f(), peak * (lead === 'all' ? 0.1 : 0.2), page.cue === 'ask' && n === 4 ? 90 : 0)
      this.last = f()
    }
    if (lead === 'sao' || lead === 'all') {
      const high = f(1)
      if (lead === 'sao') this.written?.({ at, long, hz: high, lead: 'sao' })
      sao(this.ctx, this.bus, lead === 'all' ? undefined : this.noise, at, last ? Math.max(long, 2.6) : long, high, peak * (lead === 'all' ? 0.05 : 0.11), frill && !last ? above : 1)
    }
    if (last && lead !== 'sao') this.sweep('end', at + 0.02)
  }

  private accompany(i: number, at: number, page: Page): void {
    const { dress } = this
    const [bar, beat, two] = [i >> 3, i % 8, i % 16]
    const loud = dress.loud * (page.cue === 'street' || page.cue === 'road' ? 1 : 0.9)
    // Where home should be there is nothing at all. Then somebody counts them in again.
    if (page.hole && bar === 7) {
      if (page.horn && (beat === 2 || beat === 3)) this.toot(at + (beat - 2) * 0.05)
      const count = dress.drum ? 'c.tt'[beat - 4] : dress.clap ? 'x.x.'[beat - 4] : undefined
      if (count === 'c') this.strike('rim', at, 0.16 * loud)
      if (count === 't') this.strike('drum', at, 0.2 * loud)
      if (count === 'x') this.strike('clap', at, 0.1 * loud)
      return
    }
    const over = page.home && bar >= TUNE.length
    if (over || page.cue === 'ask' || page.cue === 'almost' || page.cue === 'home' || page.cue === 'slow' || page.cue === 'lull') return
    const drum = (this.lion ? LION.drum : dress.drum)?.[two]
    if (drum === 'T') this.strike(this.lion || dress.lead === 'all' ? 'big drum' : 'drum', at, (this.lion ? 0.55 : 0.32) * loud)
    if (drum === 't') this.strike(this.lion ? 'big drum' : 'drum', at, (this.lion ? 0.34 : 0.15) * loud, 1.06)
    if (drum === 'c') this.strike('rim', at, 0.17 * loud)
    const clap = dress.clap?.[two]
    if (clap === 'x' || clap === 'o') this.strike('clap', at, (two % 4 ? 0.075 : 0.1) * loud, clap === 'o' ? 0.8 : 1)
    if ((this.lion ? LION.brass : dress.brass)?.[two] === 'z') this.strike('brass', at, 0.075 * loud)
    const low = dress.low?.[two]
    const n = page.low[bar % page.low.length]!
    const scale = dress.south ? SOUTH : NORTH
    if (low === 'L') this.tranh(at, pitch(n, scale), 0.18 * loud, Math.min(1.3, dress.beat * 1.7))
    if (low === 'l') this.tranh(at, pitch(n + 5, scale), 0.1 * loud, 0.8)
    // Two strings up, or three where the second would be hò.
    if (low === 'm') this.tranh(at, pitch(n + (n === -5 || n === -2 ? 3 : 2), scale), 0.1 * loud, 0.9)
  }

  /** The left hand pulls the string into the note, from `slide` cents away, and then trembles on it by `shake`. */
  private tranh(at: number, f: number, peak: number, long: number, slide = 0, shake = 0, to: AudioNode = this.bus): void {
    const { ctx } = this
    const { sound, hz } = string(f)
    const source = ctx.createBufferSource()
    source.buffer = sound
    lean(source.playbackRate, at, shake ? long : 0.09, (t) => slide * Math.max(0, 1 - t / 0.08) + shake * Math.min(1, Math.max(0, (t - 0.15) / 0.3)) * Math.sin(33 * t), f / hz)
    const gain = ctx.createGain()
    gain.gain.value = peak
    const tail = Math.min(0.05, long * 0.15)
    gain.gain.setTargetAtTime(0, at + long, tail)
    source.connect(gain).connect(to)
    source.start(at)
    source.stop(at + long + tail * 5)
    source.onended = () => gain.disconnect()
  }

  private sweep(run: Run, at: number): void {
    hit(this.ctx, this.bus, runOf(run), Math.max(at, this.ctx.currentTime), 0.2 * this.dress.loud)
  }

  private strike(thing: Thing, at: number, peak: number, rate = 1): void {
    hit(this.ctx, this.bus, thingOf(thing), at, peak, rate)
  }

  /** Bíp bíp. Not in our key. */
  private toot(at: number): void {
    const { ctx } = this
    const box = ctx.createBiquadFilter()
    box.type = 'bandpass'
    box.frequency.value = 1500
    box.Q.value = 0.7
    const gain = closed(ctx, at)
    gain.gain.linearRampToValueAtTime(0.09, at + 0.01)
    gain.gain.setValueAtTime(0.09, at + 0.1)
    gain.gain.linearRampToValueAtTime(0, at + 0.125)
    box.connect(gain).connect(this.bus)
    for (const f of [415, 523]) {
      const reed = ctx.createOscillator()
      reed.type = 'square'
      reed.frequency.value = f
      reed.connect(box)
      reed.start(at)
      reed.stop(at + 0.14)
      reed.onended = () => gain.disconnect()
    }
  }
}

// The instruments ---------------------------------------------------------------------------------

const keyOf = (f: number): number => Math.round(1200 * Math.log2(f / HO))

/** Whatever lies ready was made at this rate, no matter what the machine plays at. So it can be made before there is anything to play it on. */
const RATE = 48000

export function bufferOf(data: Float32Array<ArrayBuffer>, rate = RATE): AudioBuffer {
  const sound = new AudioBuffer({ length: data.length, sampleRate: rate })
  sound.copyToChannel(data, 0)
  return sound
}

/** A gain that is shut until `at`. Left alone it would be open, and the first sample of a sound would come through as a click. */
export function closed(ctx: BaseAudioContext, at: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.gain.setValueAtTime(0, at)
  return gain
}

/** A gain that is told every frame where to go, and only moves when it hears something new. */
export class Fader {
  readonly node: GainNode
  private to: number

  constructor(ctx: BaseAudioContext, value: number) {
    this.node = ctx.createGain()
    this.node.gain.value = value
    this.to = value
  }

  go(value: number, slowly: number): void {
    if (value === this.to || (Math.abs(value - this.to) < 0.01 && value > 0 && value < 1)) return
    this.to = value
    this.node.gain.setTargetAtTime(value, this.node.context.currentTime, slowly)
  }
}

/** What the left hand does to a note while it sounds: in cents, a hundred times a second. A buffer has no cents, but a speed. */
export function lean(param: AudioParam, at: number, long: number, cents: (t: number) => number, speed?: number): void {
  const n = Math.max(3, Math.ceil(long * 100))
  param.setValueCurveAtTime(Array.from({ length: n + 1 }, (_, i) => {
    const c = cents((i * long) / n)
    return speed === undefined ? c : speed * 2 ** (c / 1200)
  }), at, long)
}

/** Several sounds in one, each from its own moment on: one voice instead of many. `round` ties the end to the beginning. */
export function mix(rate: number, seconds: number, parts: readonly (readonly [sound: Float32Array, at: number, peak: number, speed?: number])[], round = false): Float32Array<ArrayBuffer> {
  const data = new Float32Array(Math.round(rate * seconds))
  for (const [sound, at, peak, speed = 1] of parts) for (let i = 0, k = Math.round(at * rate); i * speed < sound.length - 1 && (round || k < data.length); i++, k++) {
    const x = i * speed
    const j = Math.floor(x)
    data[k % data.length]! += (sound[j]! + (sound[j + 1]! - sound[j]!) * (x - j)) * peak
  }
  const fade = Math.round(rate * 0.05)
  if (!round) for (let i = 0; i < fade; i++) data[data.length - 1 - i]! *= i / fade
  return data
}

/** Plays a sound that is lying ready, once. */
export function hit(ctx: BaseAudioContext, to: AudioNode, sound: AudioBuffer, at: number, peak: number, rate = 1): void {
  const source = ctx.createBufferSource()
  source.buffer = sound
  source.playbackRate.value = rate
  const gain = ctx.createGain()
  gain.gain.value = peak
  source.connect(gain).connect(to)
  source.start(at)
  source.onended = () => gain.disconnect()
}

/**
 * A steel string over a wooden box (Karplus and Strong): one swing of it runs round a loop as long as the string, and loses its edge on the
 * way. While it swings wide it touches the bridge, and that is the buzz. `hz` is the pitch the loop really has.
 */
function steel(rate: number, f: number, r: Rng): { data: Float32Array<ArrayBuffer>; hz: number } {
  const data = new Float32Array(Math.round(rate * Math.min(2.6, 0.9 + 420 / f)))
  const dull = 0.5 - Math.sqrt(Math.max(0, 0.25 - (93 * rate) / 48000 / f))
  const n = Math.round(rate / f - dull)
  const keep = 10 ** (-3 / (f * Math.min(4.8, 1.9 + 800 / f)))
  // The pick lifts the string a seventh of the way along, lets go, and scratches a little.
  const spot = Math.round(n * 0.15)
  let swing = 0
  let mean = 0
  for (let i = 0; i < n; i++) {
    swing += ((i < spot ? 1 : 0) + (i === 0 ? n * 0.02 : i === spot ? n * -0.02 : 0) + (r() - 0.5) * 0.5 - swing) * 0.5
    data[i] = swing
    mean += swing / n
  }
  let top = 0
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs((data[i]! -= mean)))
  for (let i = 0; i < n; i++) data[i]! *= 0.85 / top
  for (let i = n; i < data.length; i++) {
    const v = keep * ((1 - dull) * data[i - n]! + dull * (i > n ? data[i - n - 1]! : 0))
    data[i] = v > 0.42 ? 0.42 + (v - 0.42) * 0.55 : v < -0.5 ? -0.5 + (v + 0.5) * 0.55 : v
  }
  // It leans on the bridge a little, and that is not a sound. Nor is the moment before the pick, but without one it clicks.
  const fade = Math.round(rate * 0.08)
  const soon = rate * 0.0009
  for (let i = 0, still = 0; i < data.length; i++) {
    still += (data[i]! - still) * 0.004
    data[i] = (data[i]! - still) * Math.min(1, i / soon, (data.length - 1 - i) / fade)
  }
  return { data, hz: rate / (n + dull) }
}

/**
 * What is struck rings in several ways at once: each has a pitch, the seconds until it has died away, and its share. `knock` is the stick,
 * and a skin that is hit hard is tighter at first by `tight`.
 */
export function struck(rate: number, ways: readonly (readonly [f: number, seconds: number, share: number])[], knock = 0, tight = 0): Float32Array<ArrayBuffer> {
  const data = new Float32Array(Math.round(rate * Math.max(0.05, ...ways.map(([, s]) => s))))
  const r = rng(Math.round(ways[0]![0]))
  for (const [f, seconds, share] of ways) {
    const step = (Math.PI * 2 * f) / rate
    const less = Math.exp(-6.9 / (seconds * rate))
    const n = Math.min(seconds * rate, data.length)
    let phase = r() * 0.6
    if (tight) for (let i = 0, k = share; i < n; i++, k *= less) {
      data[i]! += Math.sin(phase) * k
      phase += step * (1 + tight * Math.exp(-i / (0.028 * rate)))
    } else {
      // A hand of a clock, going round and getting shorter. Bells are long, and this is quicker than asking for a sine each time.
      const [c, s] = [Math.cos(step) * less, Math.sin(step) * less]
      for (let i = 0, x = Math.cos(phase) * share, y = Math.sin(phase) * share; i < n; i++) {
        data[i]! += y
        const z = x * c - y * s
        y = x * s + y * c
        x = z
      }
    }
  }
  let soft = 0
  for (let i = 0; i < rate * 0.03 && i < data.length; i++) {
    soft += (r() * 2 - 1 - soft) * 0.5
    data[i]! += soft * knock * Math.exp(-i / (0.004 * rate))
  }
  let top = 0
  for (const v of data) top = Math.max(top, Math.abs(v))
  // Whatever is hit needs a moment to begin, or it clicks.
  const soon = rate * 0.0006
  const fade = Math.min(data.length / 3, rate * 0.02)
  return data.map((v, i) => (v / top) * Math.min(1, i / soon, (data.length - 1 - i) / fade))
}

const THINGS = {
  drum: (rate: number) => struck(rate, [[148, 0.5, 1], [236, 0.3, 0.5], [317, 0.22, 0.34], [392, 0.15, 0.2], [520, 0.1, 0.15]], 0.5, 0.35),
  'big drum': (rate: number) => struck(rate, [[86, 0.6, 1], [137, 0.45, 0.7], [184, 0.4, 0.5], [251, 0.26, 0.35], [340, 0.18, 0.28], [470, 0.12, 0.2]], 0.7, 0.45),
  rim: (rate: number) => struck(rate, [[905, 0.07, 1], [1630, 0.05, 0.8], [2480, 0.035, 0.5]], 0.7),
  clap: (rate: number) => struck(rate, [[1420, 0.06, 1], [2310, 0.04, 0.7], [3720, 0.025, 0.35]], 0.35),
  brass: (rate: number) => struck(rate, [[1130, 0.3, 0.5], [1817, 0.34, 0.6], [2561, 0.4, 0.9], [3340, 0.42, 1], [4127, 0.36, 0.9], [5289, 0.3, 0.8], [6710, 0.24, 0.6], [8230, 0.2, 0.4]], 1),
} as const
type Thing = keyof typeof THINGS

const strings = new Map<number, { sound: AudioBuffer; hz: number }>()
const things = new Map<Thing | Run, AudioBuffer>()

function string(f: number): { sound: AudioBuffer; hz: number } {
  const key = keyOf(f)
  let s = strings.get(key)
  if (!s) {
    const { data, hz } = steel(RATE, f, rng(key + 5000))
    strings.set(key, (s = { sound: bufferOf(data), hz }))
  }
  return s
}

function thingOf(name: Thing): AudioBuffer {
  let sound = things.get(name)
  if (!sound) things.set(name, (sound = bufferOf(THINGS[name](RATE))))
  return sound
}

/** Many strings, but only one sound. */
function runOf(name: Run): AudioBuffer {
  let sound = things.get(name)
  if (!sound) {
    const { strings: played, gap, soft, seconds } = RUNS[name]
    things.set(name, (sound = bufferOf(mix(RATE, seconds, played.map((n, k) => {
      const { sound: s, hz } = string(pitch(n))
      return [s.getChannelData(0), k * gap, soft + (1 - soft) * (k / played.length), pitch(n) / hz] as const
    })))))
  }
  return sound
}

/** Before anybody is waiting for it the strings are tuned, one after the other, and the drums are fetched. */
export function* tuneUp(): Generator<void, void> {
  for (let n = 0; n < 34; n++) yield void string(pitch((n >> 1) - 5, n % 2 ? SOUTH : NORTH))
  for (const name of Object.keys(THINGS) as Thing[]) yield void thingOf(name)
  for (const name of Object.keys(RUNS) as Run[]) yield void runOf(name)
}

/**
 * Đàn bầu: one string, and a hand on the spout that bends it. It comes from the last note, and trembles more the longer it is held.
 * `lift` lets it go up at the end, by so many cents, as a question does.
 */
function bau(ctx: BaseAudioContext, to: AudioNode, reed: PeriodicWave, at: number, long: number, from: number, f: number, peak: number, lift = 0): void {
  const end = at + long
  const string = ctx.createOscillator()
  string.setPeriodicWave(reed)
  string.frequency.value = f
  const glide = Math.min(0.15, long * 0.35)
  const far = 1200 * Math.log2(from / f)
  const deep = Math.min(26, long * 22)
  lean(string.detune, at, long + 0.22, (t) => far * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, t / glide)))
    + deep * Math.min(1, Math.max(0, (t - Math.min(0.3, long * 0.5)) / Math.max(0.2, long * 0.4))) * Math.sin(33 * t)
    + lift * Math.min(1, Math.max(0, t / long - 0.55) / 0.45))
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.setValueAtTime(3400, at)
  tone.frequency.setTargetAtTime(1300, at + 0.05, 0.4)
  const gain = closed(ctx, at)
  gain.gain.linearRampToValueAtTime(peak, at + 0.045)
  gain.gain.setTargetAtTime(peak * 0.3, at + 0.06, 0.9)
  gain.gain.setTargetAtTime(0, end - 0.03, 0.045)
  string.connect(tone).connect(gain).connect(to)
  string.start(at)
  string.stop(end + 0.22)
  string.onended = () => gain.disconnect()
}

/** Sáo trúc, a bamboo flute: half of it is breath, if there is any `noise`. `grace` is the note it touches on the way in. */
export function sao(ctx: BaseAudioContext, to: AudioNode, noise: AudioBuffer | undefined, at: number, long: number, f: number, peak: number, grace = 1): void {
  const end = at + long
  const pipe = ctx.createOscillator()
  pipe.type = 'triangle'
  pipe.frequency.value = f
  const touch = 1200 * Math.log2(grace)
  const deep = Math.min(13, long * 13)
  lean(pipe.detune, at, long + 0.2, (t) => touch * Math.min(1, Math.max(0, 1 - (t - 0.05) / 0.02)) + deep * Math.min(1, Math.max(0, (t - 0.25) / 0.5)) * Math.sin(31 * t))
  const gain = closed(ctx, at)
  gain.gain.linearRampToValueAtTime(peak, at + 0.055)
  gain.gain.setTargetAtTime(peak * 0.78, at + 0.08, 0.5)
  gain.gain.setTargetAtTime(0, end - 0.05, 0.035)
  pipe.connect(gain).connect(to)
  pipe.start(at)
  pipe.stop(end + 0.18)
  pipe.onended = () => gain.disconnect()
  if (!noise) return
  const breath = ctx.createBufferSource()
  breath.buffer = noise
  breath.loop = true
  const lips = ctx.createBiquadFilter()
  lips.type = 'bandpass'
  lips.frequency.value = f * 1.5
  lips.Q.value = 1.6
  const air = ctx.createGain()
  air.gain.setValueAtTime(1.1, at)
  air.gain.setTargetAtTime(0.32, at + 0.03, 0.05)
  breath.connect(lips).connect(air).connect(gain)
  breath.start(at, (at * 0.37) % 0.9)
  breath.stop(end + 0.18)
}
