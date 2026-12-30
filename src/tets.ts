import { C, Print, curve, oval, rect, type Pt } from './art/ink.ts'
import { EACH, appointment, tetsLeft } from './count.ts'
import { SOUTH } from './kin.ts'
import { CAN_SAVE, IPHONE, download, make, press } from './page.ts'
import type { Sound } from './sound.ts'
import type { Lang, Words } from './text.ts'

/**
 * After dinner somebody asks you how old the one is who waits for you, and counts. It is the only question in this game that is about you.
 * Whoever does not want to answer passes it by with one touch, and what they answer is written down nowhere.
 */

/** With fewer than this many it does not count any more. */
const FEW = 4

/** One for every Tết: bánh chưng, or south of the Ngang Pass bánh tét, which is long and round. `lit`: this year's, which is on the table. */
export function cake(p: Print, x: number, y: number, r: number, lit = false): void {
  p.at(x, y, () => {
    if (lit) p.fill('#ffcf7033', oval(0, 0, 24, 24), 0).fill('#ffcf7044', oval(0, 0, 19.5, 19.5), 0)
    if (SOUTH) {
      p.at(0, 0, () => {
        const body = curve([[-6.4, -11], [-3, -14.4], [3, -14.4], [6.4, -11], [6.8, 0], [6.4, 11], [3, 14.4], [-3, 14.4], [-6.8, 11], [-6.8, 0]], true, 4)
        p.shape(lit ? '#4f8f52' : '#2f6b4a', body, 2)
        p.lines([[[-3, -10], [-3.4, -4]], [[2.6, 3], [3, 9]], [[2.2, -8], [2.6, -5]]], 0.9, '#8fbf7a')
        for (const q of [-8.6, -2.9, 2.9, 8.6]) p.line(curve([[-6.8, q], [0, q + 1.3], [6.8, q]]), 1.8, C.yellow)
        p.line(curve([[0, -14.4], [-3, -18], [0, -19.6], [3, -18], [0, -14.4]]), 1.6, C.yellow)
      }, 0.28)
      return
    }
    p.shape(lit ? '#4f8f52' : '#2f6b4a', rect(-13, -13, 26, 26, 3), 2)
    p.lines([[[-10, -9], [-3, -10]], [[3, 9], [10, 10]], [[-10, 5], [-6, 4]], [[7, -6], [10, -7]]], 0.9, '#8fbf7a')
    for (const q of [-4.6, 4.6]) p.line([[q, -13], [q, 13]], 1.9, C.yellow).line([[-13, q], [13, q]], 1.9, C.yellow)
  }, 0, r / 14)
}

/** Rows of ten at most, and as few left over as can be. */
export const across = (n: number): number => (n <= 5 ? n : n <= 10 ? 5 : n <= 24 ? 6 : n <= 35 ? 7 : 10)

/** A stick of incense in a bowl of ash, and what goes up from it. */
function incense(p: Print, t: number): void {
  p.at(0, 0, () => {
    p.shape('#f4f0e4', curve([[-30, -26], [-27, -8], [-16, 0], [16, 0], [27, -8], [30, -26]], false, 4), 2.4).line(curve([[-24, -14], [-10, -9], [6, -15], [24, -11]]), 2, C.blue)
    p.shape('#b9ab94', oval(0, -26, 30, 5), 2)
    const burnt = Math.min(12, t * 0.5)
    p.line([[0, -26], [1.5, -112 + burnt]], 3.4).line([[0, -26], [1.5, -112 + burnt]], 1.7, '#a0483a').line([[0, -26], [0.4, -48]], 1.9, '#d8584a')
    if (!t) return
    const tip: Pt = [1.5, -113 + burnt]
    p.fill('#ff9a4a55', oval(tip[0], tip[1], 9, 9), 0).fill('#ffb45a', oval(tip[0], tip[1], 2.6, 3.4), 0)
    for (let k = 0; k < 2; k++) {
      const long = Math.min(1, t / 2.4)
      const way = Array.from({ length: 14 }, (_, i): Pt => {
        const u = (i / 13) * long
        return [tip[0] + Math.sin(u * 6 - t * (0.8 + k * 0.23) + k * 2.1) * u * (15 + k * 9), tip[1] - 4 - u * 150]
      })
      p.faint(0.34 - k * 0.12, () => void p.line(curve(way), 5 - k * 1.6, '#cfd6e6'))
    }
  })
}

export interface Counting {
  words: () => Words
  lang: () => Lang
  sound: Sound
  /** The picture somebody may send on, once there is a number to send. */
  picture(n: number): Promise<File | undefined>
  /** The night around the page. */
  lull(on: boolean): void
}

let box: HTMLDialogElement | undefined

/** Asks, counts, and is over when they go back to the table. */
export function countTets({ words, sound, picture, lull }: Counting, signal: AbortSignal): Promise<void> {
  const t = words().count
  box?.remove()
  const dialog = (box = make('dialog', 'tets'))
  const inside = make('div')
  dialog.append(inside)
  document.body.append(dialog)
  const say = (tag: 'h2' | 'p', words: string, cls = ''): HTMLElement => {
    const e = make(tag, '', cls)
    e.textContent = words
    return e
  }
  const link = (words: string, what: () => void): HTMLButtonElement => {
    const b = press('link', what)
    b.textContent = words
    return b
  }
  let over = false
  let frame = 0
  const canvas = make('canvas')
  /** Draws on a canvas of so many units, as sharp as the screen is. */
  const board = (w: number, h: number, draw: (p: Print, since: number) => boolean): void => {
    const px = Math.min(3, devicePixelRatio || 1) * 1.5
    canvas.width = Math.round(w * px)
    canvas.height = Math.round(h * px)
    canvas.style.aspectRatio = `${w} / ${h}`
    const g = canvas.getContext('2d')!
    const began = performance.now()
    cancelAnimationFrame(frame)
    const next = (): void => {
      if (over) return
      g.setTransform(px, 0, 0, px, 0, 0)
      g.clearRect(0, 0, w, h)
      if (draw(new Print(g, px, 3), (performance.now() - began) / 1000)) frame = requestAnimationFrame(next)
    }
    next()
  }

  return new Promise<void>((done) => {
    const close = (): void => {
      if (over) return
      over = true
      cancelAnimationFrame(frame)
      lull(false)
      dialog.close()
      dialog.remove()
      done()
    }
    signal.addEventListener('abort', close, { once: true })
    dialog.addEventListener('cancel', (e) => (e.preventDefault(), close()))
    /** What is said in the end, whatever the answer was. */
    const ending = (...extra: (HTMLElement | false)[]): HTMLElement => {
      const end = make('div', '', 'end')
      const back = press('seal', close)
      back.textContent = t.back
      const quiet = make('p', '', 'quiet')
      quiet.append(...extra.filter((e) => !!e), ...(CAN_SAVE ? [link(t.calendar, () => download(appointment(words(), new Date())))] : []))
      end.append(say('p', t.after, 'after'), back, quiet)
      return end
    }

    const ask = (): void => {
      let age = 60
      const number = make('output')
      const slider = make('input')
      slider.type = 'range'
      slider.min = '35'
      slider.max = '100'
      slider.setAttribute('aria-label', t.age)
      const set = (to: number): void => {
        age = Math.min(100, Math.max(35, to))
        number.textContent = String(age)
        slider.value = String(age)
      }
      slider.addEventListener('input', () => (set(+slider.value), sound.flick()))
      const [less, more] = [press('step', () => (set(age - 1), sound.flick())), press('step', () => (set(age + 1), sound.flick()))]
      less.textContent = '−'
      more.textContent = '+'
      less.setAttribute('aria-label', t.less)
      more.setAttribute('aria-label', t.more)
      set(age)
      const row = make('div', '', 'age')
      row.append(less, number, more)
      const go = press('seal', () => count(age))
      go.textContent = t.go
      const quiet = make('p', '', 'quiet')
      quiet.append(link(t.gone, light), link(t.skip, close))
      inside.replaceChildren(say('h2', t.ask), row, slider, go, quiet, say('p', t.secret, 'small'))
    }

    const count = (age: number): void => {
      const n = tetsLeft(age)
      if (n <= FEW) {
        board(120, 76, (p) => (cake(p, 60, 38, 24, true), false))
        inside.replaceChildren(canvas, say('h2', t.few), say('p', t.fewer, 'sum'), ending())
        sound.pluck(5)
        return
      }
      const wide = across(n)
      const rows = Math.ceil(n / wide)
      const [cell, rim, each] = [34, 14, Math.max(0.05, Math.min(0.16, 4.2 / n))]
      const big = say('p', '0', 'number')
      const what = say('h2', t.left)
      const sum = say('p', t.days(n * EACH), 'sum later')
      const share = link(t.share, () => void send())
      const send = async (): Promise<void> => {
        const file = await picture(n)
        if (!file) return
        const sheet: ShareData = { files: [file], text: words().count.shared(n) }
        if ((IPHONE || matchMedia('(pointer: coarse)').matches) && navigator.canShare?.(sheet)) return void navigator.share(sheet).catch(() => undefined)
        download(file)
      }
      const end = ending(CAN_SAVE && share)
      end.classList.add('later')
      inside.replaceChildren(say('p', t.once, 'once'), big, what, canvas, sum, end, say('p', t.honest, 'small later'))
      let shown = 0
      board(wide * cell + rim * 2, rows * cell + rim * 2, (p, since) => {
        const now = Math.min(n, Math.floor((since - 0.7) / each) + 1)
        for (let i = 0; i < now; i++) {
          // Each one is put down, and the one on the table tonight is warm.
          const fresh = Math.min(1, (since - 0.7 - i * each) / 0.18)
          cake(p, rim + ((i % wide) + 0.5) * cell, rim + (Math.floor(i / wide) + 0.5) * cell, 14 * (1.35 - 0.35 * fresh), !i && now === n)
        }
        if (now > shown) {
          shown = now
          big.textContent = String(now)
          sound.pluck(3 + (now % 10), 0, 0.09)
        }
        if (now < n || since < 0.7 + n * each + 0.4) return true
        inside.classList.add('counted')
        return false
      })
    }

    /** Somebody is not there any more. On this evening they are. */
    const light = (): void => {
      let lit = 0
      inside.classList.remove('counted')
      const burn = (): void => board(160, 210, (p, since) => (p.at(80, 206, () => incense(p, lit ? Math.max(0.01, since) : 0)), !!lit))
      const words = say('h2', t.incense)
      const go = press('seal', () => {
        lit = 1
        sound.bell()
        burn()
        words.textContent = t.home
        go.replaceWith(ending())
      })
      go.textContent = t.light
      burn()
      inside.replaceChildren(canvas, words, go)
    }

    ask()
    lull(true)
    dialog.showModal()
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
}
