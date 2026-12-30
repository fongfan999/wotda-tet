import { HOME } from '../sim/route.ts'
import type { Tongue } from '../sim/homes.ts'
import recorded from './voices.json' with { type: 'json' }

/**
 * The family's own voices, if somebody has recorded them (scripts/voices.ts). Each line is a small file of its own, and only what is about
 * to be said is fetched. Whatever has no recording is hummed instead, as everything was before there were any.
 */
export type Voice = 'mum' | 'dad' | 'gran' | 'ti' | 'sister'
const LINES = recorded as Partial<Record<Tongue, Record<string, number>>>
const mine = LINES[HOME.tongue] ?? {}

/** What the file of a line is called: whose it is, and a number that comes out of the words. */
export function nameOf(who: Voice, vi: string): string {
  let h = 0x811c9dc5
  for (const c of vi.normalize('NFC')) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0
  return `${who}-${h.toString(36)}`
}

export class Voices {
  private readonly ctx: BaseAudioContext
  /** Here in the yard, and out of the phone in your pocket. */
  private readonly near: GainNode
  private readonly phone: GainNode
  private readonly kept = new Map<string, Promise<AudioBuffer | undefined>>()
  private last: { source?: AudioBufferSourceNode; over: boolean } | undefined

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx
    this.near = ctx.createGain()
    this.near.gain.value = 1.15
    this.near.connect(out)
    this.phone = ctx.createGain()
    this.phone.gain.value = 1.5
    const [low, high] = [ctx.createBiquadFilter(), ctx.createBiquadFilter()]
    low.type = 'highpass'
    low.frequency.value = 330
    high.type = 'lowpass'
    high.frequency.value = 3600
    this.phone.connect(low).connect(high).connect(out)
  }

  private load(name: string): Promise<AudioBuffer | undefined> {
    let sound = this.kept.get(name)
    if (!sound) {
      sound = fetch(new URL(`voices/${HOME.tongue}/${name}.mp3`, new URL(document.documentElement.dataset['root'] ?? './', location.href)))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((data) => this.ctx.decodeAudioData(data))
        .catch(() => void this.kept.delete(name))
      this.kept.set(name, sound)
    }
    return sound
  }

  /** So that it is there when it is needed. */
  expect(who: Voice, vi: string): void {
    const name = nameOf(who, vi)
    if (name in mine) void this.load(name)
  }

  /** Says it, and for how many seconds. Undefined: nobody has recorded that. */
  say(who: Voice, vi: string, phone = false, wait = 0): number | undefined {
    const name = nameOf(who, vi)
    const long = mine[name]
    if (long === undefined) return undefined
    this.hush()
    const now = (this.last = { over: false } as { source?: AudioBufferSourceNode; over: boolean })
    const at = this.ctx.currentTime + wait
    void this.load(name).then((buffer) => {
      // On a slow line it may come when they have gone on to something else.
      if (!buffer || now.over || this.ctx.currentTime > at + 1.5) return
      // Nobody says it twice in one evening, and a whole family at once is heavy.
      this.kept.delete(name)
      const source = this.ctx.createBufferSource()
      source.buffer = buffer
      source.connect(phone ? this.phone : this.near)
      source.start(Math.max(at, this.ctx.currentTime))
      now.source = source
    })
    return long + wait
  }

  /** Somebody has heard enough. */
  hush(): void {
    if (!this.last) return
    this.last.over = true
    try {
      this.last.source?.stop(this.ctx.currentTime + 0.05)
    } catch {
      // It has never begun.
    }
    this.last = undefined
  }
}

/** How many seconds it takes to say this. None if nobody has recorded it. */
export const lasts = (who: Voice, vi: string): number => mine[nameOf(who, vi)] ?? 0
