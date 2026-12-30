import type { GiftId } from './sim/gifts.ts'
import { rng } from './sim/rng.ts'
import type { TripEvent } from './sim/trip.ts'
import { Airs, gather } from './sound/airs.ts'
import { Music, tuneUp, type Scene } from './sound/music.ts'
import { Voices, lasts, type Voice } from './sound/voices.ts'

const LOUD = 1.15

/** Everything you hear is made here, on the spot. The only recordings are the voices of the family. */
export class Sound {
  private ctx: AudioContext | undefined
  private out!: GainNode
  private noise!: AudioBuffer
  private engine: { low: OscillatorNode; beat: OscillatorNode; gain: GainNode; tone: BiquadFilterNode } | undefined
  /** What the air is full of, and the tune. */
  private airs: Airs | undefined
  private music: Music | undefined
  private voices: Voices | undefined
  private seed = 1
  private calm = 0
  private lastThud = 0
  private stack = 0
  private asked = -Infinity
  muted = false

  /** Browsers only allow sound after a tap or a key. On an iPhone, sliding a finger does not count. */
  wake(): void {
    const hand = navigator.userActivation as UserActivation | undefined
    if (hand?.isActive !== false) this.asked = performance.now()
    else if (!hand.hasBeenActive) return
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined)
      return
    }
    try {
      const ctx = new AudioContext()
      this.out = ctx.createGain()
      this.out.gain.value = this.muted ? 0 : LOUD
      const limit = ctx.createDynamicsCompressor()
      this.out.connect(limit).connect(ctx.destination)
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.airs = new Airs(ctx, this.out, this.noise)
      this.music = new Music(ctx, this.out, this.noise)
      this.music.compose(this.seed)
      this.voices = new Voices(ctx, this.out)
      this.ctx = ctx
    } catch {
      // No sound to be had here. The game goes on without it.
    }
  }

  private readonly rehearsal = [tuneUp(), gather()]
  /** Everything is made ready while nobody is waiting for it, for so many milliseconds at a time. */
  rehearse(ms: number): void {
    const until = performance.now() + ms
    while (this.rehearsal[0] && performance.now() < until) if (this.rehearsal[0].next().done) this.rehearsal.shift()
  }

  mute(on: boolean): void {
    this.muted = on
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : LOUD, this.ctx.currentTime, 0.03)
  }

  rest(): void {
    this.ctx?.suspend().catch(() => undefined)
  }

  /** Playing, or about to. Whatever is asked of a sound that sleeps would all go off together when it wakes. */
  private get awake(): AudioContext | undefined {
    const { ctx } = this
    return ctx && (ctx.state === 'running' || performance.now() - this.asked < 400) ? ctx : undefined
  }

  private voice(at: number, peak: number, attack: number, decay: number): GainNode {
    const gain = this.ctx!.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    gain.connect(this.out)
    return gain
  }

  private tone(type: OscillatorType, from: number, to: number, seconds: number, peak: number, wait = 0, attack = 0.004): void {
    const ctx = this.awake
    if (!ctx) return
    const at = ctx.currentTime + wait
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.7)
    osc.connect(this.voice(at, peak, attack, seconds))
    osc.start(at)
    osc.stop(at + seconds + 0.1)
  }

  private hiss(type: BiquadFilterType, from: number, to: number, seconds: number, peak: number, wait = 0, attack = 0.002, q = 0.8): void {
    const ctx = this.awake
    if (!ctx) return
    const at = ctx.currentTime + wait
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
    source.connect(filter).connect(this.voice(at, peak, attack, seconds))
    source.start(at, Math.random() * 0.5)
    source.stop(at + seconds + 0.1)
  }

  /** One string of the đàn tranh, up from the low D. */
  pluck(n: number, wait = 0, peak = 0.2): void {
    if (this.awake) this.music?.pluck(n, wait, peak)
  }

  /**
   * Somebody of the family says something, or it comes out of the phone. Returns how many seconds that takes, or undefined if nobody has
   * recorded it.
   */
  speak(who: Voice, vi: string, phone = false, wait = 0): number | undefined {
    return this.muted || !this.awake ? undefined : this.voices?.say(who, vi, phone, wait)
  }

  /** What will be said soon. */
  expect(who: Voice, vi: string): void {
    if (!this.muted) this.voices?.expect(who, vi)
  }

  /** How long somebody would talk. */
  lasts(who: Voice, vi: string): number {
    return this.muted || !this.awake ? 0 : lasts(who, vi)
  }

  /** The rest of it need not be heard. */
  quiet(): void {
    this.voices?.hush()
  }

  /** There is one tune. Every trip plays it in a way of its own. */
  compose(seed: number): void {
    this.seed = seed
    this.music?.compose(seed)
  }

  /** Call every frame. `low` is how far the air should stand back, 0 to 1. Below nought it comes closer. */
  play(scene: Scene, low = 0): void {
    if (this.muted || this.ctx?.state !== 'running') return
    this.airs!.go(scene.place)
    this.airs!.hush(low)
    this.airs!.tick(scene.show?.fire)
    this.music!.play({ ...scene, calm: Math.max(scene.calm, this.calm) })
  }

  /** `much` 1: no music, only the rain and the people. */
  hush(much: number): void {
    this.calm = much
  }

  drum(wait = 0, peak = 0.7): void {
    this.tone('sine', 128, 62, 0.42, peak, wait)
    this.hiss('lowpass', 900, 180, 0.08, peak * 0.4, wait)
  }

  /** The stick on the rim. */
  rim(wait = 0, peak = 0.22): void {
    this.hiss('bandpass', 1900, 1500, 0.05, peak, wait, 0.001, 3)
    this.tone('square', 820, 640, 0.04, peak * 0.3, wait)
  }

  private thud(force: number, id: GiftId | undefined): void {
    const ctx = this.awake
    if (!ctx || ctx.currentTime - this.lastThud < 0.07) return
    this.lastThud = ctx.currentTime
    const k = Math.min(1, force / 160)
    if (k < 0.06) return
    this.tone('sine', 150 - 50 * k, 52, 0.16 + 0.1 * k, 0.1 + 0.4 * k)
    this.hiss('lowpass', 1200, 200, 0.07, 0.05 + 0.2 * k)
    if (id === 'fridge' || id === 'washer' || id === 'cookies' || id === 'fan') for (const f of [417, 683, 1129]) this.tone('triangle', f, f * 0.99, 0.22, 0.05 * k + 0.012)
  }

  /** `young`: twice as high, and sooner over. */
  bleat(peak = 0.16, young = 1, wait = 0): void {
    const ctx = this.awake
    if (!ctx) return
    const at = ctx.currentTime + wait
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(370 * young, at)
    osc.frequency.linearRampToValueAtTime(430 * young, at + 0.12)
    osc.frequency.linearRampToValueAtTime(340 * young, at + 0.75 / young)
    const shake = ctx.createOscillator()
    shake.frequency.value = 9.5
    const depth = ctx.createGain()
    depth.gain.value = 34
    shake.connect(depth).connect(osc.frequency)
    const mouth = ctx.createBiquadFilter()
    mouth.type = 'bandpass'
    mouth.frequency.setValueAtTime(900 * young, at)
    mouth.frequency.linearRampToValueAtTime(1500 * young, at + 0.2)
    mouth.Q.value = 2.4
    osc.connect(mouth).connect(this.voice(at, peak * 2.2, 0.05, 0.72 / young))
    for (const o of [osc, shake]) {
      o.start(at)
      o.stop(at + 0.9)
    }
  }

  private cluck(): void {
    for (const [wait, f] of [[0, 720], [0.09, 810], [0.18, 760], [0.3, 1180]] as const) this.tone('square', f, f * (wait > 0.25 ? 0.62 : 1.5), wait > 0.25 ? 0.2 : 0.055, 0.1, wait)
  }

  horn(): void {
    for (const wait of [0, 0.19]) for (const f of [415, 523]) this.tone('square', f, f, 0.12, 0.15, wait, 0.01)
  }

  /** A page goes by, and another. */
  flick(): void {
    this.hiss('highpass', 2400, 5200, 0.09, 0.2, 0, 0.004)
  }

  /** The hen has something to say about it. */
  hen(): void {
    this.cluck()
  }

  /** The indicator of a scooter: tick, tock. */
  tick(on: boolean): void {
    this.tone('square', on ? 1250 : 980, on ? 1180 : 930, 0.028, 0.045)
  }

  /** An officer's whistle: a pea rattling in a small tin room. */
  whistle(): void {
    const ctx = this.awake
    if (!ctx) return
    for (const [wait, long] of [[0, 0.16], [0.24, 0.62]] as const) {
      const at = ctx.currentTime + wait
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(2350, at)
      osc.frequency.linearRampToValueAtTime(2480, at + long)
      const pea = ctx.createOscillator()
      pea.type = 'square'
      pea.frequency.value = 34
      const depth = ctx.createGain()
      depth.gain.value = 160
      pea.connect(depth).connect(osc.frequency)
      osc.connect(this.voice(at, 0.13, 0.015, long))
      for (const o of [osc, pea]) {
        o.start(at)
        o.stop(at + long + 0.1)
      }
      this.hiss('bandpass', 2500, 2400, long, 0.09, wait, 0.01, 5)
    }
  }

  /**
   * Talk without words, one note to a syllable, each person with a voice of their own: `low` is the pitch, `buzz` how much of a
   * trumpet there is in it.
   */
  mutter(words: string, low: number, buzz = 0.5): void {
    const ctx = this.awake
    if (!ctx) return
    const beats = Math.min(14, words.split(/\s+/).length)
    const r = rng(words.length * 7919 + Math.round(low))
    for (let i = 0; i < beats; i++) {
      const f = low * 2 ** ((Math.floor(r() * 5) - 2) / 12)
      const wait = i * 0.105 + r() * 0.02
      const last = i === beats - 1
      this.tone(buzz > 0.3 ? 'sawtooth' : 'triangle', f, f * (last ? (words.includes('?') ? 1.26 : 0.84) : 0.94 + r() * 0.12), last ? 0.2 : 0.085, 0.035 + 0.03 * buzz, wait, 0.012)
      this.hiss('bandpass', f * 4, f * 3, 0.05, 0.03 * buzz, wait, 0.01, 4)
    }
  }

  /** The air horn of a sleeper coach. You know it in your spine. */
  airHorn(): void {
    const ctx = this.awake
    if (!ctx) return
    ;[0, 0.16, 0.32, 0.48, 0.64, 0.8].forEach((wait, i) => {
      for (const f of i % 2 ? [370, 466, 554] : [311, 392, 466]) this.tone('sawtooth', f, f * 0.995, i === 5 ? 0.6 : 0.13, 0.055, wait, 0.012)
    })
  }

  /** Eleven tonnes going by: its engine rises, passes, and falls away, and the wind comes after. */
  passing(): void {
    this.tone('sawtooth', 74, 41, 2.6, 0.24, 0, 0.7)
    this.tone('sawtooth', 111, 60, 2.4, 0.1, 0, 0.8)
    this.hiss('lowpass', 260, 1500, 1.5, 0.5, 0.1, 0.8)
    this.hiss('bandpass', 900, 300, 1.7, 0.42, 1.1, 0.25, 0.7)
  }

  /** The phone, in a pocket. High for her, low for him, and the small ones in between. */
  letter(who: 'mum' | 'dad' | 'gran' | 'ti' | 'radio'): void {
    // The police radio clears its throat.
    if (who === 'radio') {
      this.hiss('bandpass', 2100, 1900, 0.16, 0.16, 0, 0.004, 1.6)
      this.tone('square', 1180, 1180, 0.05, 0.03, 0.17)
      return this.hiss('bandpass', 1700, 2300, 0.3, 0.07, 0.24, 0.01, 1.6)
    }
    const [a, b] = ({ mum: [10, 12], dad: [2, undefined], gran: [8, 6], ti: [12, 14] } as const)[who]
    this.pluck(a, 0, 0.13)
    if (b !== undefined) this.pluck(b, 0.12, 0.13)
  }

  /** A page of the calendar comes off. */
  tear(): void {
    this.hiss('highpass', 1800, 4200, 0.42, 0.12, 0, 0.05, 0.6)
    this.hiss('bandpass', 3200, 900, 0.3, 0.07, 0.1, 0.02, 1.2)
  }

  /** Something wrapped round a head comes off it. */
  cloth(): void {
    this.hiss('bandpass', 1300, 3400, 0.22, 0.13, 0, 0.05, 0.7)
  }

  /** The goat has the old year between its teeth. */
  munch(): void {
    for (const [i, wait] of [0, 0.21, 0.43, 0.7, 0.92].entries()) this.hiss('bandpass', 1500 + (i % 2) * 500, 900, 0.09, 0.16, wait, 0.008, 1.1)
  }

  /** A rubber stamp on a postcard. */
  stamp(): void {
    this.tone('sine', 170, 66, 0.13, 0.34)
    this.hiss('lowpass', 1500, 300, 0.05, 0.2)
  }

  /** Dad has found the button. */
  shutter(): void {
    this.hiss('highpass', 2600, 4200, 0.035, 0.32)
    this.hiss('bandpass', 1500, 900, 0.05, 0.24, 0.085, 0.002, 1.5)
  }

  /** The old switch beside the door. */
  click(): void {
    this.hiss('bandpass', 3100, 2100, 0.018, 0.22, 0, 0.001, 2.4)
    this.tone('square', 900, 420, 0.02, 0.05, 0.004)
    this.hiss('bandpass', 2300, 1700, 0.014, 0.12, 0.055, 0.001, 2.4)
  }

  /** The stand folds up. */
  private clack(): void {
    this.tone('square', 1450, 620, 0.05, 0.16)
    this.hiss('bandpass', 2600, 1500, 0.07, 0.4, 0.012, 0.001, 2)
    this.tone('triangle', 240, 170, 0.09, 0.2, 0.01)
  }

  private scrape: { gain: GainNode; tone: BiquadFilterNode } | undefined
  /** Steel on asphalt: 0 none. Call every frame. */
  grind(much: number): void {
    const ctx = this.awake
    if (!ctx || (!this.scrape && !much)) return
    if (!this.scrape) {
      const source = ctx.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      const tone = ctx.createBiquadFilter()
      tone.type = 'bandpass'
      tone.Q.value = 5
      const gain = ctx.createGain()
      gain.gain.value = 0
      source.connect(tone).connect(gain).connect(this.out)
      source.start()
      this.scrape = { gain, tone }
    }
    this.scrape.tone.frequency.setTargetAtTime(1500 + 1900 * much, ctx.currentTime, 0.05)
    this.scrape.gain.gain.setTargetAtTime(much * 0.2, ctx.currentTime, much ? 0.04 : 0.02)
  }

  /** A village dog, `far` 1 across the paddy, 0 at your wheel. */
  bark(far = 0.5, wait = 0): void {
    for (const [w, f] of [[0, 410], [0.2, 370]] as const) {
      this.tone('sawtooth', f, f * 0.55, 0.13, 0.12 * (1 - far * 0.8), wait + w, 0.01)
      this.hiss('bandpass', 900, 500, 0.1, 0.12 * (1 - far * 0.8), wait + w, 0.006, 1.4)
    }
  }

  /** The dragon spits, and they all scream. */
  spray(): void {
    this.hiss('highpass', 1500, 3000, 2.7, 0.26, 0, 0.3, 0.6)
    this.hiss('bandpass', 1000, 620, 2.5, 0.2, 0.1, 0.4)
    for (let i = 0; i < 6; i++) {
      const f = 620 + ((i * 131) % 420)
      this.tone('triangle', f, f * (i % 2 ? 1.3 : 0.86), 0.34 + (i % 3) * 0.1, 0.02, 0.5 + i * 0.09, 0.03)
    }
  }

  /** Water on a beard that has been smoking. */
  quench(): void {
    this.hiss('highpass', 5200, 2600, 0.55, 0.22, 0, 0.012, 0.7)
  }

  /** The temple bell at the turn of the year. */
  bell(wait = 0): void {
    for (const [f, k] of [[98, 1], [196.7, 0.55], [262, 0.4], [391, 0.2]] as const) this.tone('sine', f, f * 0.998, 4.4, 0.12 * k, wait, 0.01)
  }

  /** The engine stops, for the first time since Saigon. */
  off(): void {
    this.tone('sawtooth', 52, 24, 0.5, 0.1, 0, 0.01)
    for (const [i, w] of [0.55, 0.8, 1.2, 1.9].entries()) this.tone('triangle', 2300 - i * 130, 2200 - i * 130, 0.03, 0.03, w)
  }

  /** A firework, seen from the yard: whistle, crack, and the crackle after. */
  firework(wait = 0, near = 1): void {
    this.tone('sine', 520, 1500, 0.42, 0.03 * near, wait)
    this.hiss('lowpass', 2600, 120, 0.7, 0.5 * near, wait + 0.5)
    this.tone('sine', 92, 40, 0.5, 0.5 * near, wait + 0.5)
    for (let i = 0; i < 9; i++) this.hiss('highpass', 3800, 3000, 0.03, 0.06 * near, wait + 0.72 + Math.random() * 0.7)
  }

  /** One second less. In the last ten the drum of the New Year comes with it. */
  second(left: number): void {
    this.hiss('bandpass', left % 2 ? 2600 : 2100, 1900, 0.03, left <= 10 ? 0.3 : 0.16, 0, 0.001, 3)
    if (left <= 10) this.drum(0, 0.32 + (10 - left) * 0.03)
    // One's own heart.
    else if (left <= 30) for (const wait of [0, 0.2]) this.tone('sine', 66, 44, 0.16, wait ? 0.16 : 0.26, wait, 0.012)
  }

  private purse = 0
  /** A red envelope, each one of an arc a string higher than the last. */
  private envelope(whole: boolean): void {
    const now = this.ctx?.currentTime ?? 0
    this.run = now - this.purse < 0.55 ? this.run + 1 : 0
    this.purse = now
    this.pluck(5 + (this.run % 8), 0, 0.17)
    this.tone('triangle', 1900 + this.run * 120, 2500 + this.run * 120, 0.07, 0.05)
    if (whole) for (const [i, n] of [9, 11, 14].entries()) this.pluck(n, 0.07 + i * 0.055, 0.17)
  }
  private run = 0

  hear(e: TripEvent): void {
    switch (e.kind) {
      case 'hop':
        this.hiss('bandpass', 500, 1700, 0.22, 0.2, 0, 0.03, 1.1)
        return this.tone('triangle', 190, 420, 0.17, 0.2, 0, 0.012)
      case 'down': {
        const k = Math.min(1, e.hard / 6)
        this.tone('sine', 120, 48, 0.17, 0.16 + 0.34 * k)
        this.tone('square', 740, 520, 0.05, 0.03 + 0.05 * k, 0.03)
        return this.hiss('lowpass', 1500, 260, 0.11, 0.1 + 0.24 * k)
      }
      case 'envelope': return this.envelope(e.whole)
      case 'splat':
        this.hiss('lowpass', 1500, 240, 0.24, 0.6, 0, 0.004)
        this.hiss('bandpass', 900, 420, 0.4, 0.26, 0.05, 0.02, 1.4)
        return this.tone('sine', 210, 70, 0.16, 0.34)
      case 'thud': return this.thud(e.force, e.id)
      case 'tied':
        this.rim(0, 0.16)
        this.pluck(this.stack++ % 13, 0.02)
        if (e.id === 'goat') this.bleat()
        if (e.id === 'hens') this.cluck()
        return
      case 'left':
        this.stack = Math.max(0, this.stack - 1)
        return
      case 'go':
        this.stack = 0
        this.horn()
        return this.drum(0.45)
      case 'lost':
        return this.tone('triangle', 330, 128, 0.42, 0.22)
      case 'landed':
        this.hiss('bandpass', 700, 260, 0.25, 0.3)
        if (e.id === 'goat') this.bleat(0.2)
        if (e.id === 'hens') this.cluck()
        if (e.id === 'fish') this.hiss('bandpass', 1500, 500, 0.35, 0.3)
        return
      case 'clack': return this.clack()
      case 'beep': return this.horn()
      case 'screech': return this.hiss('bandpass', 2300, 1500, 0.4, 0.95, 0, 0.02, 9)
      case 'crossing': return e.hazard.kind === 'ducks' ? this.cluck() : this.tone('sawtooth', 118, 96, 0.8, 0.09, 0, 0.12)
      case 'lamb': return this.bleat(0.09, 1.9)
      case 'helper': return this.horn()
      case 'meeting': return this.meet(e.meeting.who, e.beat)
      case 'returned':
        this.pluck(6)
        return this.pluck(8, 0.11)
      case 'midnight':
        this.bell()
        for (let i = 0; i < 6; i++) this.firework(i * 0.42, 0.5)
        return
    }
  }

  private meet(who: string, beat: string): void {
    if (who === 'police' && beat === 'whistle') this.whistle()
    if (who === 'police' && beat === 'measure') this.hiss('bandpass', 2600, 4600, 0.5, 0.1, 0.1, 0.05, 3)
    if (who === 'police' && beat === 'helmet') this.rim(0.5, 0.3)
    if (who === 'coach' && beat === 'horn') this.airHorn()
    if (who === 'coach' && beat === 'pass') this.passing()
    if (who === 'friend' && (beat === 'join' || beat === 'home')) this.horn()
    if (who === 'dad' && beat === 'push') this.off()
  }

  /** The putter of an old Honda. Call every frame while riding. */
  putter(speed: number, gas: boolean, on: boolean): void {
    const ctx = this.awake
    if (!ctx) return
    if (on && !this.engine) {
      const low = ctx.createOscillator()
      low.type = 'sawtooth'
      const beat = ctx.createOscillator()
      beat.type = 'square'
      const chop = ctx.createGain()
      chop.gain.value = 0.5
      const depth = ctx.createGain()
      depth.gain.value = 0.5
      beat.connect(depth).connect(chop.gain)
      const tone = ctx.createBiquadFilter()
      tone.type = 'lowpass'
      const gain = ctx.createGain()
      gain.gain.value = 0
      low.connect(chop).connect(tone).connect(gain).connect(this.out)
      low.start()
      beat.start()
      this.engine = { low, beat, gain, tone }
    }
    const e = this.engine
    if (!e) return
    const now = ctx.currentTime
    const k = Math.min(1, Math.max(0, speed / 8.5))
    e.low.frequency.setTargetAtTime(48 + 58 * k + (gas ? 8 : 0), now, 0.08)
    e.beat.frequency.setTargetAtTime(9 + 17 * k + (gas ? 3 : 0), now, 0.08)
    e.tone.frequency.setTargetAtTime(gas ? 620 : 300, now, 0.08)
    e.gain.gain.setTargetAtTime(on ? (gas ? 0.065 : 0.03) : 0, now, on ? 0.09 : 0.25)
  }
}
