/**
 * One thing at a time to read. Whoever wants to say something on the road hands it in here. Nothing new begins before the last thing could be
 * read, what matters most comes first, and what has had to wait too long is never said at all. The names of the places always are.
 */
export interface Cue {
  /**
   * voice: somebody on the road, over their head. place: where we are. aside: a name and a line for whoever has just gone by. page: a day of
   * the calendar goes. letter: a message from home. hint: how something is done, just when you need it.
   */
  kind: 'voice' | 'place' | 'aside' | 'page' | 'letter' | 'hint'
  /** Seconds it takes to read, seconds it may stay after that while nobody needs its spot, and seconds it is worth waiting for. */
  read: number
  linger?: number
  wait?: number
  /** Without it something later makes no sense, so the rest has to wait. */
  must?: boolean
  /** It belongs somewhere else on the page than others of its kind. */
  spot?: Spot
  /** What it is about has gone by, so it goes too, read or not. */
  over?: () => boolean
  on(): void
  off(): void
  /** The answer to it. Nobody gets in between. */
  then?: Cue
}

export type Spot = 'head' | 'top' | 'foot'
const SPOT: Record<Cue['kind'], Spot> = { voice: 'head', place: 'top', aside: 'top', page: 'top', letter: 'foot', hint: 'foot' }
const RANK: Record<Cue['kind'], number> = { place: 5, page: 4, voice: 3, hint: 2.5, aside: 2, letter: 1 }
/** Seconds between two in the same spot, and seconds before somebody may speak up while something else is being read. */
const GAP = 0.14
const BREATH = 0.9

/** `age` is how much of it can have been read by now, `shown` how long it has been there. */
interface Said { cue: Cue; age: number; shown: number }

export class Director {
  /** How many seconds there are until something comes that cannot wait. */
  room: () => number = () => Infinity
  private queue: Said[] = []
  private readonly now = new Map<Spot, Said>()
  private answer: Cue | undefined
  private gap = 0
  private readonly held = new Set<string>()
  private passing = false

  say(cue: Cue): void {
    this.queue.push({ cue, age: 0, shown: 0 })
  }

  /** Something bigger is going on, and speaks for itself: `why` it does. The name of the place may finish, unless `all` have to go. */
  hold(why: string, on: boolean, all = false): void {
    if (!on) return void this.held.delete(why)
    this.held.add(why)
    const letter = this.now.get('foot')
    // Nobody had the time to read it.
    if (letter && letter.shown < letter.cue.read * 0.7) this.queue.unshift({ cue: letter.cue, age: 0, shown: 0 })
    for (const spot of ['head', 'foot'] as const) this.stop(spot)
    if (!all) return
    this.stop('top')
    this.queue = this.queue.filter((q) => q.cue.kind !== 'place')
  }

  /** A coach goes by behind everybody's heads. Whoever sits in it is worth looking at, so nobody speaks, and nothing is hung up there. */
  pass(on: boolean): void {
    this.passing = on
    if (on) this.stop('head')
  }

  clear(): void {
    this.queue = []
    this.answer = undefined
    this.held.clear()
    this.passing = false
    this.gap = 0
    for (const spot of [...this.now.keys()]) this.stop(spot)
  }

  private stop(spot: Spot): void {
    const now = this.now.get(spot)
    this.now.delete(spot)
    now?.cue.off()
  }

  tick(dt: number): void {
    for (const [spot, now] of [...this.now]) if (now.cue.over?.()) this.stop(spot)
    this.queue = this.queue.filter((q) => !q.cue.over?.())
    const voice = this.now.get('head')
    // While somebody speaks, everything else is only half read.
    const listening = !!voice && voice.age < voice.cue.read
    for (const [spot, now] of [...this.now]) {
      now.age += listening && now !== voice ? dt * 0.4 : dt
      now.shown += dt
      const { read, linger = 0.8, then } = now.cue
      if (now.age < (then ? read : read + linger)) continue
      this.stop(spot)
      if (!then) continue
      this.queue.unshift({ cue: (this.answer = then), age: 0, shown: 0 })
      this.gap = GAP
    }
    // Whatever has to wait for something bigger does not grow old.
    if (this.held.size) return
    for (const q of this.queue) q.age += dt
    this.queue = this.queue.filter((q) => q.age < (q.cue.wait ?? 3.5))
    this.gap = Math.max(0, this.gap - dt)
    if (this.gap) return

    const on = [...this.now.values()]
    const unread = on.some((n) => n.age < n.cue.read)
    const fresh = on.some((n) => n.age < BREATH)
    const top = this.now.get('top')
    const foot = this.now.get('foot')
    const reads = !!top && top.age < top.cue.read
    const letter = !!foot && foot.age < foot.cue.read
    const turns = this.queue.some((q) => q.cue.kind === 'page')
    const next = this.queue.filter(({ cue }) => {
      if (cue === this.answer) return true
      if (cue.kind === 'voice') return !listening && !fresh && !this.passing && !(reads && top!.cue.kind === 'page')
      // The name of a place belongs to the picture. It waits only for what is in the same spot, and not to the last word.
      if (cue.kind === 'place') return !top || top.age >= top.cue.read * 0.7
      if (cue.kind === 'page' && this.passing) return false
      if (cue.kind === 'hint') return !listening && !letter
      // A second too long does no harm. More would push everything back, all the way home.
      return !unread && (cue.kind !== 'letter' || (!turns && cue.read + (cue.then?.read ?? 0) <= this.room() + 1))
    }).reduce<Said | undefined>((a, b) => (!a || this.weight(b.cue) > this.weight(a.cue) ? b : a), undefined)
    if (!next) return
    const spot = next.cue.spot ?? SPOT[next.cue.kind]
    // A page of the calendar has the picture to itself: the rest has been read by now.
    if (next.cue.kind === 'page') for (const other of ['head', 'foot'] as const) this.stop(other)
    if (this.now.has(spot)) {
      this.stop(spot)
      this.gap = GAP
      return
    }
    this.queue = this.queue.filter((q) => q !== next)
    this.now.set(spot, { cue: next.cue, age: 0, shown: 0 })
    next.cue.on()
  }

  private weight(cue: Cue): number {
    // Whatever has a spot of its own belongs to something that is just happening.
    return cue === this.answer ? 9 : RANK[cue.kind] + (cue.must ? 4.5 : 0) + (cue.spot ? 1.5 : 0)
  }
}
