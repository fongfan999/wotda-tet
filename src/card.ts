import { C, Print, oval, rect } from './art/ink.ts'
import { across, cake } from './tets.ts'
import { tied, type Words } from './text.ts'

export interface CardFacts {
  /** The yard at midnight, with everybody in it. */
  yard: HTMLCanvasElement
  /** The bike as it set off. */
  departure: HTMLCanvasElement | undefined
  quote: string
  /** What you are called now. */
  rank: string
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
  label(g, p, facts.clock, x + 22, y + h - 24, 40)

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
  // Your new name, as big as the page allows, then what Mum said, then what there is to boast about.
  const [top, foot] = [y + h + 12, H - 118]
  let big = 124
  let name: string[] = []
  do name = wrap(facts.rank, (big -= 4), w, 900)
  while (big > 60 && (name.length > (big > 84 ? 1 : 2) || name.some((s) => g.measureText(s).width > w)))
  let middle = 54
  let said: string[] = []
  do said = wrap(`“${facts.quote}”`, (middle -= 2), w - 20, 700)
  while (middle > 32 && (said.length > (name.length > 1 ? 1 : 2) || said.some((s) => g.measureText(s).width > w)))
  let small = 48
  g.font = `800 ${small}px "${FONT}", sans-serif`
  while (small > 30 && g.measureText(facts.facts).width > w) g.font = `800 ${--small}px "${FONT}", sans-serif`
  const [line, next] = [big * 1.06, middle * 1.2]
  const from = top + (foot - top - (name.length * line + 10 + said.length * next + 14 + small)) / 2
  name.forEach((words, i) => p.text(words, W / 2, from + big * 0.55 + i * line, big, C.red, FONT, 900))
  said.forEach((words, i) => p.text(words, W / 2, from + name.length * line + 10 + middle * 0.6 + i * next, middle, C.black, FONT, 700))
  p.text(facts.facts, W / 2, from + name.length * line + 24 + said.length * next + small * 0.55, small, '#7a5a34', FONT, 800)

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
  strip(g, p, t.homeTo.toUpperCase(), facts.address, H - 59)

  return print(canvas, 'home-for-tet.png')
}

/** At the foot of a picture: where you have come home to, and where to play. */
function strip(g: CanvasRenderingContext2D, p: Print, title: string, address: string, y: number): void {
  if (!address) return void p.text(title, W / 2, y, 60, C.yellow, FONT, 900)
  g.font = `700 44px "${FONT}", sans-serif`
  const left = W - 110 - g.measureText(address).width
  let size = 62
  do g.font = `900 ${--size}px "${FONT}", sans-serif`
  while (size > 30 && g.measureText(title).width > left)
  g.textAlign = 'left'
  write(g, title, 40, y + size * 0.36, size, C.yellow, 900)
  g.textAlign = 'right'
  write(g, address, W - 40, y + 16, 44, '#fff', 700)
  g.textAlign = 'center'
}

/** For the people who only look at pictures that are taller than wide: how many times you will still sit at that table. */
export async function printTets(t: Words, n: number, yard: HTMLCanvasElement | undefined, address: string): Promise<{ image: HTMLImageElement; file: File } | undefined> {
  const tall = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = tall
  const g = canvas.getContext('2d')!
  const p = new Print(g, 1, 7)
  p.fill('#141c33', [[0, 0], [W, 0], [W, tall], [0, tall]], 0)
  const [before, after, you] = t.count.picture
  p.text(before.toUpperCase(), W / 2, 190, 62, '#f3e7ca', FONT, 700)
  p.text(String(n), W / 2, 372, 330, C.yellow, FONT, 900)
  p.text(after.toUpperCase(), W / 2, 578, 104, '#f3e7ca', FONT, 900)
  // Every one of them, and this year's is warm.
  const wide = across(n)
  const rows = Math.ceil(n / wide)
  const cell = Math.min(860 / wide, 520 / rows, 128)
  const from = 660 + (520 - rows * cell) / 2
  for (let i = 0; i < n; i++) cake(p, W / 2 + ((i % wide) - (wide - 1) / 2) * cell, from + (Math.floor(i / wide) + 0.5) * cell, cell * 0.41, !i)
  if (yard) {
    const [w, h] = [560, Math.round((560 * yard.height) / yard.width)]
    g.save()
    g.translate(W / 2, 1210 + h / 2)
    g.rotate(-0.025)
    p.shape('#fffaf0', rect(-w / 2 - 16, -h / 2 - 16, w + 32, h + 32, 3), 4)
    g.drawImage(yard, -w / 2, -h / 2, w, h)
    g.restore()
  }
  p.text(you.toUpperCase(), W / 2, 1762, 76, C.yellow, FONT, 900)
  p.fill(C.red, [[0, tall - 96], [W, tall - 96], [W, tall], [0, tall]], 0)
  strip(g, p, t.title.toUpperCase(), address, tall - 48)
  return print(canvas, 'con-may-cai-tet.png')
}

async function print(canvas: HTMLCanvasElement, name: string): Promise<{ image: HTMLImageElement; file: File } | undefined> {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) return undefined
  const image = new Image()
  image.src = URL.createObjectURL(blob)
  // Once its size is known it finds its place at once, and nothing below it has to move out from under a finger.
  await image.decode().catch(() => undefined)
  return { image, file: new File([blob], name, { type: 'image/png' }) }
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
