import { Print } from '../art/ink.ts'
import type { Sprite } from '../art/sprites.ts'
import type { Cut, Land } from '../lands/land.ts'

const LONGEST = 2600

interface Job { id: string; cut: string; sprite: Sprite; print: Print }

/** Prints the places one after another while the game goes on, and puts away those that are out of sight. */
export class LandPrints<T extends { cuts: Record<string, Cut> } = Land> {
  /** Those that have come so far. */
  readonly lands: Readonly<Partial<Record<string, T>>>
  /** Canvas pixels per centimetre for each drawing. 0 if nobody ever sees it. */
  private readonly px: (id: string, cut: string) => number
  private readonly done = new Map<string, Map<string, Sprite>>()
  private queue: string[] = []
  private wanted: readonly string[] = []
  /** The page has another size than when some of this was printed, and so perhaps has the place on show. */
  private resized = false
  private poor = false
  /** The one that is being printed: its name, what is still to come, and the sheet on the block. */
  private busy: string | undefined
  private rest: [name: string, seed: number][] = []
  private job: Job | undefined

  constructor(lands: Readonly<Partial<Record<string, T>>>, px: number | ((id: string, cut: string) => number)) {
    this.lands = lands
    this.px = typeof px === 'number' ? () => px : px
  }

  /** What is needed, the most urgent first. Everything else is thrown away. */
  want(ids: readonly string[]): void {
    for (const id of this.done.keys())
      if (!ids.includes(id)) {
        // Safari holds on to a canvas until it is made small.
        for (const s of this.done.get(id)!.values()) s.image.width = s.image.height = 0
        this.done.delete(id)
        if (this.job?.id === id) this.drop()
        if (this.busy === id) {
          this.busy = undefined
          this.rest = []
        }
      }
    this.wanted = ids
    this.queue = ids.filter((id) => this.lands[id] && !this.done.has(id))
  }

  private drop(): void {
    this.job!.sprite.image.width = this.job!.sprite.image.height = 0
    this.job = undefined
  }

  ready(id: string): boolean {
    return this.done.has(id) && this.busy !== id
  }

  /** Nothing left to print. */
  get idle(): boolean {
    return !this.busy && !this.queue.length && !this.resized
  }

  /**
   * A phone was turned, or a window made bigger. What is too coarse now is printed again: first the place you are looking at, then what is
   * still to come, then the others. Until a new sheet is dry the old one hangs.
   */
  renew(): void {
    this.resized = this.poor = true
  }

  /** The first sheet in one of these places that is too coarse, or that nobody could see before. */
  private again(ids: readonly string[]): Job | undefined {
    for (const id of ids) {
      // This one is being printed as fine as it should be.
      if (id === this.busy) continue
      const [sheets, cuts] = [this.done.get(id), this.lands[id]?.cuts]
      if (!sheets || !cuts) continue
      for (const [i, name] of Object.keys(cuts).entries()) {
        const px = this.px(id, name)
        if (px && (sheets.get(name)?.px ?? 0) < fineness(cuts[name]!, px) * 0.8) return begin(id, name, cuts[name]!, px, i + 1)
      }
    }
    return undefined
  }

  /** A finished sheet, or nothing as long as it is not. */
  get(id: string, cut: string): Sprite | undefined {
    return this.done.get(id)?.get(cut)
  }

  /** Print for about so many milliseconds. */
  work(ms: number): void {
    const until = performance.now() + ms
    while (performance.now() < until) {
      const { job, busy } = this
      if (job) {
        if (!job.print.work(until - performance.now())) return
        const sheets = this.done.get(job.id)!
        const old = sheets.get(job.cut)
        if (old) old.image.width = old.image.height = 0
        sheets.set(job.cut, job.sprite)
        this.job = undefined
        if (busy && !this.rest.length) this.busy = undefined
        continue
      }
      if (this.poor) {
        this.job = this.again(this.wanted.slice(0, 1))
        this.poor = !!this.job
        if (this.job) continue
      }
      const next = this.rest.shift()
      if (busy && next) {
        const px = this.px(busy, next[0])
        if (px) this.job = begin(busy, next[0], this.lands[busy]!.cuts[next[0]]!, px, next[1])
        if (!this.job && !this.rest.length) this.busy = undefined
        continue
      }
      this.busy = this.queue.shift()
      if (!this.busy) {
        this.job = this.resized ? this.again(this.wanted) : undefined
        this.resized = !!this.job
        if (this.job) continue
        return
      }
      this.done.set(this.busy, new Map())
      this.rest = Object.keys(this.lands[this.busy]!.cuts).map((name, i) => [name, i + 1])
      if (!this.rest.length) this.busy = undefined
    }
  }

  /** Everything about one place, at once. */
  now(id: string): void {
    if (!this.lands[id] || (this.done.has(id) && this.busy !== id)) return
    this.queue = [id, ...this.queue.filter((q) => q !== id)]
    this.poor = false
    while (!this.ready(id)) this.work(1000)
  }
}

const sizeOf = (cut: Cut): [w: number, h: number, under: number] => [cut.w + 12, cut.h + 8, cut.under ?? 8]
/** Canvas pixels per centimetre. No phone wants a picture more than so many dots wide. */
const fineness = (cut: Cut, px: number): number => {
  const [w, h, under] = sizeOf(cut)
  return Math.min(px * Math.min(1, cut.sharp ?? 1), LONGEST / w, LONGEST / (h + under))
}

function begin(id: string, name: string, cut: Cut, px: number, seed: number): Job | undefined {
  const [w, h, under] = sizeOf(cut)
  const image = document.createElement('canvas')
  const k = fineness(cut, px)
  image.width = Math.ceil(w * k)
  image.height = Math.ceil((h + under) * k)
  const g = image.getContext('2d')
  // An older iPhone that has no room for another picture. It does without this one.
  if (!g) return undefined
  g.scale(k, k)
  g.translate(w / 2, h)
  const print = new Print(g, k, seed).queue()
  cut.draw(print)
  return { id, cut: name, sprite: { image, ox: w / 2, oy: h, px: k }, print }
}
