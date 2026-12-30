import { Print } from './art/ink.ts'
import { PAPERS } from './cast/index.ts'

/** Which drawing, and how wide it hangs on the page, in points. */
export type Paper = readonly [company: string, name: string, wide: number]

/** What hangs on the page itself: the title, the calendar, the postmark. Each is printed once. */
export class Papers {
  private readonly made = new Map<string, { image: HTMLCanvasElement; print: Print; wide: number }>()
  private later: Paper[] = []

  private begin([company, name, wide]: Paper): { image: HTMLCanvasElement; print: Print } | undefined {
    const key = `${company}/${name}`
    const there = this.made.get(key)
    // The page may have grown since. A little larger does no harm.
    if (there && there.wide > wide * 0.85) return there
    const art = PAPERS[company as keyof typeof PAPERS]?.cuts[name]
    const image = document.createElement('canvas')
    const g = art && image.getContext('2d')
    if (!g) return undefined
    const px = (wide / art.w) * Math.min(2.5, window.devicePixelRatio || 1)
    image.width = Math.ceil(art.w * px)
    image.height = Math.ceil((art.h + (art.under ?? 8)) * px)
    g.scale(px, px)
    g.translate(art.w / 2, art.h)
    const print = new Print(g, px, 1).queue()
    art.draw(print)
    const made = { image, print, wide }
    this.made.set(key, made)
    return made
  }

  /** Here and now. */
  get(paper: Paper): HTMLCanvasElement | undefined {
    const made = this.begin(paper)
    made?.print.work(Infinity)
    return made?.image
  }

  /** These will be wanted later on. */
  order(papers: readonly Paper[]): void {
    this.later = [...papers]
  }

  /** Print what has been ordered for about so many milliseconds. */
  work(ms: number): void {
    const next = this.later[0]
    if (next && (this.begin(next)?.print.work(ms) ?? true)) this.later.shift()
  }
}
