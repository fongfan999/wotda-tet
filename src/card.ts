import { C, Print, oval, rect } from './art/ink.ts'
import { tied, type Words } from './text.ts'

export interface CardFacts {
  /** The yard at midnight, with everybody in it. */
  yard: HTMLCanvasElement
  /** The bike as it set off. */
  departure: HTMLCanvasElement | undefined
  quote: string
  /** So many left, so many got home. */
  facts: string
  clock: string
  /** A proper load, and all of it is there. */
  complete: boolean
  /** Where to play. Pictures travel without their links. */
  address: string
}

const [W, H] = [1080, 1350]
const FONT = 'Phudu Variable'

/** The picture people send each other: the whole family in the yard, the bike as it left, and what Mum said. */
export async function printCard(t: Words, facts: CardFacts): Promise<{ image: HTMLImageElement; file: File } | undefined> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  const p = new Print(g, 1, 7)
  p.fill(C.paper, [[0, 0], [W, 0], [W, H], [0, H]], 0)

  // The family photograph.
  const [x, y, w] = [36, 36, W - 72]
  const h = Math.round((w * facts.yard.height) / facts.yard.width)
  g.drawImage(facts.yard, x, y, w, h)
  p.line(rect(x, y, w, h, 4), 7, C.black, true)
  label(g, p, `${t.home.name} · ${facts.clock}`, x + 22, y + h - 24, 40)

  // The other one is stuck on with whatever was at hand.
  if (facts.departure) {
    const wide = 330
    const high = (wide * facts.departure.height) / facts.departure.width
    g.save()
    g.translate(W - 36 - wide / 2 + 6, 24 + (high + 76) / 2)
    g.rotate(0.07)
    p.shape('#fffaf0', rect(-wide / 2 - 14, -high / 2 - 52, wide + 28, high + 88, 3), 4)
    g.drawImage(facts.departure, -wide / 2, -high / 2 - 38, wide, high)
    p.line(rect(-wide / 2, -high / 2 - 38, wide, high, 2), 3, C.black, true)
    p.text(t.from.toUpperCase(), 0, high / 2 + 3, 44, C.black, FONT, 900)
    g.restore()
  }

  /** Lines of about the same length, so no word is left alone at the end. */
  const wrap = (words: string, size: number, width: number, weight: number): string[] => {
    g.font = `${weight} ${size}px "${FONT}", sans-serif`
    const within = (most: number): string[] => {
      const lines = ['']
      for (const word of tied(words).toUpperCase().split(' ')) {
        const next = `${lines.at(-1)} ${word}`.trim()
        if (g.measureText(next).width > most && lines.at(-1)) lines.push(word)
        else lines[lines.length - 1] = next
      }
      return lines
    }
    const fewest = within(width).length
    let most = width
    while (most > 200 && within(most - 20).length === fewest) most -= 20
    return within(most)
  }
  /** As big as two lines allow. Letters may have marks over and under them, and those of one line keep clear of the next. */
  const [top, foot] = [y + h + 14, H - 104]
  let [size, line, said, tooBig] = [108, 0, [] as string[], true]
  while (tooBig && size > 56) {
    said = wrap(`“${facts.quote}”`, (size -= 4), w, 900)
    const sizes = said.map((words) => g.measureText(words))
    line = Math.max(size * 1.02, ...sizes.slice(1).map((below, i) => sizes[i]!.actualBoundingBoxDescent + below.actualBoundingBoxAscent + size * 0.07))
    tooBig = said.length > 2 || sizes.some((s) => s.width > w) || said.length * line + 112 > foot - top
  }
  let small = 56
  g.font = `700 ${small}px "${FONT}", sans-serif`
  while (small > 34 && g.measureText(facts.facts).width > w) g.font = `700 ${--small}px "${FONT}", sans-serif`
  // Both together in the middle of what is left of the page.
  const all = said.length * line + 18 + small
  const from = top + (foot - top - all) / 2
  said.forEach((words, i) => p.text(words, W / 2, from + size * 0.55 + i * line, size, C.red, FONT, 900))
  p.text(facts.facts, W / 2, from + said.length * line + 18 + small * 0.5, small, C.black, FONT, 700)

  // Somebody has gone round the yard twice and counted.
  if (facts.complete) {
    const words = t.seal.map((s) => s.toUpperCase())
    g.save()
    g.translate(W - 128, y + h - 50)
    g.rotate(-0.16)
    g.scale(0.8, 0.8)
    p.shape('#fff6dd', oval(0, 0, 118), 5)
    p.line(oval(0, 0, 102), 6, C.red, true)
    p.line(oval(0, 0, 91), 2, C.red, true)
    const big = words.length > 1 ? 50 : 62
    words.forEach((s, i) => p.text(s, 0, (i - (words.length - 1) / 2) * big * 0.98 + 3, i ? big * 1.24 : big, C.red, FONT, 900))
    g.restore()
  }

  p.fill(C.red, [[0, foot], [W, foot], [W, H], [0, H]], 0)
  const title = t.title.toUpperCase()
  if (facts.address) {
    g.textAlign = 'left'
    write(g, title, 40, H - 34, 54, C.yellow, 900)
    g.textAlign = 'right'
    write(g, facts.address, W - 40, H - 34, 54, '#fff', 700)
    g.textAlign = 'center'
  } else p.text(title, W / 2, H - 50, 60, C.yellow, FONT, 900)

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) return undefined
  const image = new Image()
  image.src = URL.createObjectURL(blob)
  // Once its size is known it finds its place at once, and nothing below it has to move out from under a finger.
  await image.decode().catch(() => undefined)
  return { image, file: new File([blob], 'home-for-tet.png', { type: 'image/png' }) }
}

function write(g: CanvasRenderingContext2D, words: string, x: number, y: number, size: number, colour: string, weight: number): void {
  g.font = `${weight} ${size}px "${FONT}", sans-serif`
  g.fillStyle = colour
  g.fillText(words, x, y)
}

/** A strip of paper with words on it. `y` is its foot. */
function label(g: CanvasRenderingContext2D, p: Print, words: string, x: number, y: number, size: number): void {
  g.font = `800 ${size}px "${FONT}", sans-serif`
  const w = g.measureText(words).width + size * 0.9
  p.shape(C.paper, rect(x, y - size * 1.5, w, size * 1.5, 3), 4)
  p.text(words, x + w / 2, y - size * 0.7, size, C.black, FONT, 800)
}
