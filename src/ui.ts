import { awake } from './awake.ts'
import { between, css, type Air, type Rgb } from './light.ts'
import type { Paper } from './papers.ts'
import { GIFTS, type GiftId } from './sim/gifts.ts'
import { LENGTH, PLACES, type PlaceId } from './sim/road.ts'
import { HOME } from './sim/route.ts'
import { EXTRA } from './sim/trip.ts'
import type { Hand, Line, Message } from './story.ts'
import { WORDS, daysToTet, tetDay, tied, type Lang, type Words } from './text.ts'
import type { Box } from './view/weather.ts'
import { CAN_SAVE, IPHONE, make, ours, press, putOnClipboard, svg } from './page.ts'

export type Scene = 'room' | 'pack' | 'ride' | 'home' | 'card'
/** A small print for the page: whose company it belongs to, its name, and how wide it is to be, in page pixels. */
export type Art = (paper: Paper) => HTMLCanvasElement | undefined

/** The calendar and the postmark, as wide as they hang there. */
/** Block calendars have a picture for every day. This one starts again after the holidays, and on the fifth there is a long road on it. */
const sheetOf = (day: number): Paper => ['calendar', day === 30 ? 'page01' : `page${day > 30 ? [28, 26, 27, 29][day - 31] : day}`, 242]
const FLICKS: readonly Paper[] = [27, 28, 26, 29].map(sheetOf)
const CARD: Paper = ['calendar', 'backing', 281]
const POSTMARK: Paper = ['title', 'postmark', 104]
/** On the horn: whose wish it is. */
const HER: Paper = ['faces', 'faceHer', 100]
export const ON_THE_WAY: readonly Paper[] = [POSTMARK, CARD, ...[26, 27, 28, 29, 30].map(sheetOf), HER]

export interface Handlers {
  /** How many Tếts are left, once more. And another hometown. */
  count: () => void
  other: () => void
  /** "I'm coming home." The finger that said so may still be down. */
  answer(): void
  /** Set off. */
  go(hand?: PointerEvent): void
  /** One more onto the bike. */
  add(): void
  /** The same gifts and road once more, or a new year. */
  again(): void
  next(): void
  language(): void
  sound(): void
  /** The one button under the thumb: over it, or out of the way with it. */
  act(): void
  /** "Not yet!" */
  eaten(): void
  /** The colours of the picture along the top and the foot of the page. */
  rim(): readonly [top: Rgb, foot: Rgb]
}

/** Whether anybody would see the difference between two colours. */
const unlike = (a: Rgb, b: Rgb): boolean => a.some((v, i) => Math.abs(v - b[i]!) > 14)

/** How wide words are, wherever their lines end. */
const across = (words: Node): number => {
  const range = document.createRange()
  words.nodeType === Node.TEXT_NODE ? range.selectNode(words) : range.selectNodeContents(words)
  return range.getBoundingClientRect().width
}


/** Seconds from one voice on the radio to the next. */
export const BREATH = 0.8


const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5v5h3.6l5.4 4.3V5.2L7.1 9.5z" fill="currentColor"/><path class="on" d="M15.6 9.2c1.5 1.5 1.5 4.1 0 5.6M18 6.6c3 3 3 7.8 0 10.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="off" d="M16 9.6l5 4.8M21 9.6l-5 4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const PURSE = '<svg viewBox="0 0 20 28" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="25" rx="2" fill="#c8402a" stroke="#221a13" stroke-width="2"/><path d="M2 7l8 5 8-5" fill="none" stroke="#ecb13a" stroke-width="1.8"/><circle cx="10" cy="18.5" r="3.4" fill="#ecb13a"/></svg>'
const HOUSE = '<svg class="house" viewBox="0 0 26 24" aria-hidden="true"><path d="M2 11.5 13 2l11 9.5V22H2z" fill="#c8402a" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>'
const FACES: Record<Hand, string> = { mum: 'faceMum', dad: 'faceDad', gran: 'faceGran', ti: 'faceTi', radio: 'facePolice' }

/** The last night on the way ends where the next day's first place begins. */
const NIGHTS = [...new Set(PLACES.map((p) => Math.floor(p.hours[0] / 24)))].slice(1).map((day) => PLACES.find((p) => Math.floor(p.hours[0] / 24) === day)!.from)

/** Everything on the page that is words or buttons. The picture itself belongs to View. */
export class Ui {
  lang: Lang
  words: Words
  readonly touch = matchMedia('(pointer: coarse)').matches
  private readonly root: URL
  private readonly on: Handlers
  private art: Art = () => undefined
  private readonly page = document.querySelector<HTMLElement>('#page')!
  private readonly title = document.querySelector<HTMLElement>('#title')!
  private readonly soundButton: HTMLButtonElement
  private readonly langButton: HTMLButtonElement
  private readonly aboutButton: HTMLButtonElement
  /** For whoever has touched the wrong stone. */
  private readonly elsewhere: HTMLButtonElement
  private readonly aboutBox = make('dialog', 'aboutBox')
  private readonly answerButton: HTMLButtonElement
  private readonly load = make('div', 'load')
  private readonly addButton: HTMLButtonElement
  private readonly goButton: HTMLButtonElement
  private readonly moreText = make('p', 'more')
  private readonly hint = make('p', 'hint')
  private readonly road = make('div', 'road')
  private readonly count = make('span')
  private readonly rest = make('span')
  /** What is left of the year, and the red envelopes. */
  private readonly clock = make('div', 'clock')
  private readonly digits = make('strong')
  private readonly unit = make('small')
  private readonly purseBox = make('span', '', 'purse')
  private readonly purseCount = make('b')
  private readonly captionBox = make('div', 'caption')
  private readonly noteBox = make('div', 'note')
  private readonly bubble = make('p', 'bubble')
  private readonly ringBox = make('div', 'ring')
  private readonly ringWord = make('strong')
  /** For those who listen to the page. */
  private readonly told = make('p', 'told')
  /** In the corner of a bubble: a touch brings on the next one. */
  private readonly nod = make('i')
  private readonly tail = svg('<svg class="tail" aria-hidden="true"><path/></svg>')
  private readonly leafBox = make('div', 'leaf')
  private flicked = 0
  private readonly frame = make('div', 'frame')
  private readonly act: HTMLButtonElement
  private acts: 'hop' | 'beep' | 'her' | undefined
  private readonly notYet: HTMLButtonElement
  private readonly card = make('section', 'card')
  /** When the finished card was handed over, when a finger last came down, and which of its buttons answer by now: none, those that send it, all. */
  private handed = 0
  private tapped = 0
  private rested: 0 | 1 | 2 = 0
  private readonly figure = make('figure')
  private readonly choices = make('div', '', 'choices')
  private readonly quiet = make('div', '', 'quiet')
  /** One small postmark for every place, in the order of the road: red for those you have stopped at. */
  private readonly marks = make('p', '', 'marks')
  private readonly foot = make('p', '', 'foot')
  private scene: Scene = 'room'
  private hintKey: 'drop' | 'place' | 'ease' | 'stop' | 'lost' | 'onward' | undefined
  private said: Message | undefined
  private dared: number | undefined
  private left = 0
  private tied = 0
  /** What whoever listens to this page has heard last. */
  private toldLast: Parameters<Ui['tell']> | undefined
  private sky = ''
  private skySince = -Infinity
  private roadAt = NaN
  /** The tape along the edges of the page: for which sky, when it was laid, in which colours, and how often it has to be laid again. */
  private taped = ''
  private tapedAt = -Infinity
  private rim: readonly Rgb[] = []
  private tapes = 0
  /** The strip over the page, where the phone has its clock. */
  private readonly theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
  private lastFigures = ''
  private gifts = -1
  private ringHalf = 62
  private counted = 0
  private lastAt = -1

  constructor(lang: Lang, root: URL, on: Handlers) {
    this.lang = lang
    this.root = root
    this.on = on
    this.words = WORDS[lang]
    const tools = make('nav', 'tools')
    this.aboutButton = press('', () => this.aboutBox.showModal(), 'about')
    this.langButton = press('', () => on.language())
    this.soundButton = press('icon', () => on.sound(), 'sound')
    this.soundButton.append(svg(SPEAKER))
    this.elsewhere = press('', () => on.other(), 'elsewhere')
    tools.append(this.elsewhere, this.aboutButton, this.langButton, this.soundButton)

    this.answerButton = press('seal', () => on.answer(), 'answer')
    this.addButton = press('seal plain', () => on.add(), 'add')
    this.goButton = press('seal', () => on.go(), 'go')
    // Off at the first touch. Whoever keeps their finger there is riding already.
    this.goButton.addEventListener('pointerdown', (e) => e.button || on.go(e))
    this.load.append(this.addButton, this.moreText, this.goButton)
    this.hint.className = 'gone'
    this.hint.setAttribute('aria-live', 'polite')

    const track = make('div', '', 'track')
    const [done, you] = [make('i', '', 'done'), make('i', '', 'you')]
    const ticks = NIGHTS.map((x) => {
      const t = make('i', '', 'tick')
      t.style.left = `${(100 * x) / LENGTH}%`
      return t
    })
    track.append(done, ...ticks, svg(HOUSE), you)
    this.clock.append(this.digits, this.unit)
    this.purseBox.append(svg(PURSE), this.purseCount)
    this.purseBox.hidden = true
    const [figures, line, more] = [make('div', '', 'figures'), make('p'), make('p')]
    line.append(this.count, this.purseBox)
    more.append(this.rest)
    const both = make('div')
    both.append(line, more)
    figures.append(this.clock, both)
    this.road.append(track, figures)
    // For browsers that translate a page: not the title, which has its shadow printed under it, nor figures that never stand still.
    this.road.translate = this.title.querySelector('h1')!.translate = false

    this.act = make('button', 'act')
    this.act.type = 'button'
    // A hop is a matter of a tenth of a second, so it does not wait for the finger to leave.
    this.act.addEventListener('pointerdown', (e) => {
      if (e.button) return
      e.preventDefault()
      on.act()
    })
    this.act.addEventListener('click', (e) => e.detail || on.act())
    this.notYet = press('seal', () => on.eaten(), 'notYet')
    this.ringBox.append(this.ringWord, svg('<svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="50"/><circle class="full" cx="56" cy="56" r="50" pathLength="1"/></svg>'))
    for (const box of [this.bubble, this.noteBox, this.captionBox, this.told]) box.setAttribute('role', 'status')
    this.marks.setAttribute('role', 'img')
    this.card.append(this.figure, this.choices, this.quiet, this.marks, this.foot)
    // Whoever was still tapping their way through the last lines has not seen these buttons yet. They wait until the finger has rested,
    // but not for ever: some fingers never do. The buttons that put the card away wait longest, or it is gone before anybody has read it.
    addEventListener('pointerdown', () => {
      const now = performance.now()
      const [there, still] = [now - this.handed, now - this.tapped > 600]
      if (there > 1000 && (still || there > 5000)) this.rested = 2
      else if (there > 2500 && !this.rested) this.rested = 1
      this.tapped = now
    }, true)
    for (const kind of ['pointerup', 'click'] as const)
      this.card.addEventListener(kind, (e) => {
        // A key is not a finger.
        const away = !!(e.target as Element).closest('[data-away]')
        if (this.rested > (away ? 1 : 0) || (!e.detail && kind === 'click' && performance.now() - this.handed > 1000)) return
        e.preventDefault()
        e.stopPropagation()
      }, true)
    this.page.append(this.road, this.captionBox, this.frame, this.leafBox, this.noteBox, this.hint, this.answerButton, this.load, this.act, this.ringBox, this.bubble, this.notYet, this.card, tools, this.told, this.aboutBox)
    this.aboutBox.addEventListener('click', (e) => e.target === this.aboutBox && this.aboutBox.close())
    this.aboutBox.addEventListener('close', () => (this.taped = ''))
    for (const box of [this.bubble, this.noteBox, this.captionBox, this.leafBox, this.frame, this.ringBox, this.answerButton, this.act, this.notYet, this.card, this.load, this.road]) box.hidden = true
    this.speak(lang)
  }

  /** Until the prints are ready the page has words only. */
  hang(art: Art): void {
    this.art = art
    this.speak(this.lang)
  }

  speak(lang: Lang): void {
    this.lang = lang
    const t = (this.words = WORDS[lang])
    document.documentElement.lang = lang
    document.title = t.title
    const [h1, pitch] = [this.title.querySelector('h1')!, this.title.querySelector('.pitch')!]
    // The words for those who listen, and until the block is carved. Then the block.
    const said = make('span')
    said.textContent = h1.dataset['text'] = t.title
    const plate = this.art(['title', lang === 'vi' ? 'plateVi' : 'plateEn', this.plate()])
    h1.className = plate ? 'plate' : ''
    h1.replaceChildren(said, ...(plate ? [plate] : []))
    // Where there is no room for both sentences on one line, each has a line of its own.
    pitch.replaceChildren(...t.days(daysToTet(new Date())).split(/(?<=[.!]) /).flatMap((words) => {
      const sentence = make('span')
      sentence.textContent = words
      return [sentence, ' ']
    }))
    this.challenge()
    this.addButton.textContent = t.add
    const far = make('small')
    const km = make('span')
    km.textContent = ` · ${HOME.km.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB')} km`
    far.append(HOME.name, km)
    this.goButton.replaceChildren(t.ride, far)
    this.elsewhere.textContent = t.other
    this.langButton.textContent = t.language
    this.langButton.lang = lang === 'en' ? 'vi' : 'en'
    this.aboutButton.textContent = t.about
    this.unit.textContent = t.until
    this.counting = NaN
    const { acts } = this
    this.acts = undefined
    this.action(acts)
    const stage = document.querySelector('#stage')!
    stage.setAttribute('role', 'img')
    stage.setAttribute('aria-label', t.told.stage)
    this.mute(this.soundButton.classList.contains('mute'))
    const close = press('seal', () => this.aboutBox.close())
    close.textContent = t.close
    // The text scrolls, the paper under it does not. It opens at its first line, so that is where the focus goes.
    const text = make('div')
    text.tabIndex = -1
    text.autofocus = true
    text.append(...t.aboutText.map((words) => {
      const p = make('p')
      p.textContent = words
      return p
    }), this.credits(), close)
    this.aboutBox.replaceChildren(text)
    this.lastFigures = ''
    this.more(this.left)
    if (this.toldLast) this.tell(...this.toldLast)
    this.say(this.hintKey)
    this.note(this.said)
  }

  /** How wide the name of the game is on this page, in steps, so that it need not be printed for every size. */
  private plate(): number {
    const ruler = make('i')
    ruler.style.cssText = 'position: absolute; width: var(--plate)'
    this.title.append(ruler)
    const wide = Math.max(200, ruler.offsetWidth)
    ruler.remove()
    return Math.ceil(wide / 60) * 60
  }

  /** The page has another size now. */
  fit(): void {
    const wide = innerWidth > innerHeight * 1.1
    // From across the room, on a big page, the letters may be bigger, too.
    this.big = Math.min(1.5, Math.max(1, wide ? Math.min(innerWidth / 1440, innerHeight / 790) : 1 + (innerWidth - 520) / 1000))
    document.documentElement.style.setProperty('--big', this.big.toFixed(3))
    this.room = 0
    if (this.isTitled) this.speak(this.lang)
    // The card gets what the buttons under it leave.
    const below = [this.choices, this.quiet, this.marks, this.foot].reduce((sum, box) => sum + box.offsetHeight, 14)
    this.card.style.setProperty('--below', `${below}px`)
    // On a phone the sound button stands in line with the links.
    if (!this.card.hidden) this.page.style.setProperty('--quiet', `${Math.round(innerHeight - this.quiet.getBoundingClientRect().bottom)}px`)
  }

  private credits(): HTMLParagraphElement {
    const p = make('p')
    const link = (href: string, words: string): HTMLAnchorElement => {
      const a = make('a')
      a.href = href
      a.target = '_blank'
      a.textContent = words
      return a
    }
    // Game sites that show this in a frame do not want links to elsewhere.
    const who = window.top === window.self ? link('https://wotdafong.dev', 'Wot Da Fong') : 'Wot Da Fong'
    p.append(`${this.words.by} `, who, '. ', link(new URL('licences.txt', this.root).href, this.words.licences), '.')
    return p
  }

  mute(on: boolean): void {
    this.soundButton.classList.toggle('mute', on)
    this.soundButton.setAttribute('aria-label', on ? this.words.sound.on : this.words.sound.off)
  }

  dare(n: number | undefined): void {
    this.dared = n
    this.challenge()
  }

  get isFinished(): boolean {
    return this.scene === 'card'
  }

  get isDared(): boolean {
    return this.dared !== undefined
  }

  /** What your friend has to say for themselves, on a slip of paper. It is why you are here. */
  private challenge(): void {
    const note = this.title.querySelector('.note')!
    note.textContent = this.dared === undefined ? '' : this.words.dared(this.dared)
    note.classList.toggle('slip', this.isDared)
  }

  /** `titled`: with the name of the game on it, or with the friend's slip only. */
  phase(scene: Scene, titled: boolean | 'slip' = false): void {
    if (scene === 'card' && this.scene !== scene) {
      this.handed = performance.now()
      this.rested = 0
    }
    this.scene = scene
    // What was the last word about the string is not the last word on the road.
    if (scene !== 'pack') {
      this.toldLast = undefined
      this.told.textContent = ''
    }
    awake(scene === 'ride' || scene === 'home')
    this.page.dataset['phase'] = scene
    this.title.classList.toggle('gone', !titled)
    this.title.classList.toggle('bare', titled === 'slip')
    this.challenge()
    this.answerButton.hidden = true
    this.load.hidden = scene !== 'pack'
    this.road.hidden = scene !== 'ride'
    this.aboutButton.hidden = this.langButton.hidden = scene === 'ride' || scene === 'home'
    this.elsewhere.hidden = scene !== 'pack'
    this.card.hidden = scene !== 'card'
    this.action(undefined)
    this.notYet.hidden = true
    if (scene !== 'card') this.show()
    this.say(undefined)
    this.ring(undefined)
    this.speech(undefined)
    this.note(undefined)
    this.caption(undefined)
    this.postcard(undefined)
  }

  /** The name of the game goes as soon as you have begun. How many your friend got home stays until you ride. */
  begun(): void {
    this.title.classList.add(this.isDared ? 'bare' : 'gone')
  }

  get isTitled(): boolean {
    return !this.title.classList.contains('gone')
  }

  /** Words over the picture are edged in the colour of the sky, and light or dark, whichever is easier to read on it. */
  light({ sky, bright, top }: Air): void {
    // Between two places it changes with every picture, and all the letters are drawn again each time.
    const now = performance.now()
    if (sky !== this.sky && now - this.skySince >= 240) {
      this.sky = sky
      this.skySince = now
      // Both are as easy to read at about 0.2. A little to either side, so that they do not flicker.
      const dark = this.page.classList.contains('dark')
      this.page.classList.toggle('dark', bright < (dark ? 0.23 : 0.18))
      this.page.style.setProperty('--sky', sky)
      this.theme.content = top
    }
    // Under a postcard nothing changes. But a ride that is taken up again begins with one, as soon as the mist has gone.
    if (IPHONE && (this.frame.hidden || (!this.taped && now - this.skySince > 1200))) this.tape(top, now)
  }

  /**
   * An iPhone paints the strips behind its clock and its buttons like the last thing that was laid along the edges of the page, and keeps
   * that colour when the thing is gone. So whenever the sky has changed, some tape in the colours of the picture is there for a moment, and
   * the picture goes on under the clock. Once while it changes, and once more when it has come to rest. At home the camera walks about under
   * one and the same sky, and what is at the foot of the page changes all the time.
   */
  private tape(top: string, now: number): void {
    const rests = top === this.taped
    if (now - this.tapedAt < (rests ? 2400 : 700) || (rests && !this.tapes && this.scene !== 'home' && this.scene !== 'card')) return
    this.tapes = rests ? Math.max(0, this.tapes - 1) : 1
    this.taped = top
    this.tapedAt = now
    // On a phone the finished card darkens the whole page.
    const [r, g, b, veil] = this.card.hidden ? [0, 0, 0, 0] : getComputedStyle(this.card).backgroundColor.match(/[\d.]+/g)!.map(Number)
    const rim = this.on.rim().map((colour) => between(colour, [r!, g!, b!], veil ?? 1))
    if (rests && !rim.some((colour, i) => unlike(colour, this.rim[i]!))) return
    this.rim = rim
    const strips = rim.map((colour, i) => {
      const strip = make('i', '', 'tape')
      strip.style.cssText = `${i ? 'bottom' : 'top'}: 0; background-color: ${css(colour)}`
      return strip
    })
    document.body.append(...strips)
    setTimeout(() => strips.forEach((strip) => strip.remove()), 300)
  }

  /** Where the road runs across the page, for what is written under it. */
  ground(y: number): void {
    const at = Math.round(y)
    if (at === this.roadAt) return
    this.roadAt = at
    this.page.style.setProperty('--road', `${at}px`)
  }

  // The room -------------------------------------------------------------------------------------

  /** There is one button, and it is the answer. */
  answer(words: Line | undefined): void {
    this.answerButton.hidden = !words
    if (words) this.answerButton.textContent = words[this.lang]
  }

  // Packing --------------------------------------------------------------------------------------

  /** How many gifts are left with the one on the string, and how eager the button is to go. */
  more(left: number, tied = this.tied): void {
    this.left = left
    this.tied = tied
    this.moreText.textContent = left ? this.words.more(left) : ''
    this.moreText.classList.toggle('none', !left)
    this.addButton.hidden = !left
    if (tied || !left) this.mayGo(true)
  }

  /** Mum has said that you need not buy anything. Whoever hesitates long enough may leave without. */
  mayGo(now: boolean): void {
    this.goButton.classList.toggle('hiding', !now)
    this.goButton.disabled = !now
  }

  say(key: typeof this.hintKey): void {
    this.hintKey = key
    // A hint fades out with its words still on it.
    this.hint.classList.toggle('gone', !key)
    if (key) this.hint.classList.remove('cut')
    if (key) this.hint.textContent = this.words[key][this.touch ? 'touch' : 'mouse']
  }

  get hinting(): typeof this.hintKey {
    return this.hintKey
  }

  /** How much of the foot of the page the buttons and the hint take while packing. */
  get footroom(): number {
    const box = this.load.getBoundingClientRect()
    return box.height ? innerHeight - box.top + (parseFloat(getComputedStyle(this.hint).getPropertyValue('--takes')) || 0) : 160
  }

  // On the road ---------------------------------------------------------------------------------

  /** So many seconds of the year are left. */
  countdown(left: number): void {
    const now = Math.max(0, Math.ceil(left))
    if (now === this.counting) return
    this.counting = now
    const { digits, unit, clock } = this
    digits.textContent = `${Math.floor(now / 60)}:${String(now % 60).padStart(2, '0')}`
    clock.classList.toggle('soon', now <= 30 && now > 0)
    clock.classList.toggle('over', !now)
    unit.textContent = now ? this.words.until : this.words.over
    if (now > 30 || !now) return
    digits.className = ''
    void digits.offsetWidth
    digits.className = 'beats'
  }
  private counting = NaN

  /** So many envelopes, and whether a whole arc of them has just come in. */
  purse(count: number, whole = false): void {
    this.purseBox.hidden = !count
    this.purseCount.textContent = String(count)
    this.purseBox.classList.remove('pops')
    void this.purseBox.offsetWidth
    if (count) this.purseBox.classList.add('pops')
    if (!whole || !this.counting) return
    const more = make('em')
    more.textContent = `+${EXTRA}s`
    more.addEventListener('animationend', () => more.remove())
    this.clock.append(more)
  }

  /** Where they are kept, on the page. */
  get purseSpot(): { x: number; y: number } {
    const box = (this.purseBox.hidden ? this.count : this.purseBox).getBoundingClientRect()
    return { x: this.purseBox.hidden ? box.right + 16 : box.left + 9, y: box.top + box.height / 2 }
  }

  /** `of`: so many have left Saigon. */
  figures(x: number, gifts: number, of: number, km: number): void {
    const at = Math.min(1, Math.max(0, x / LENGTH))
    if (Math.abs(at - this.lastAt) > 0.0012) {
      this.lastAt = at
      this.road.style.setProperty('--at', at.toFixed(4))
    }
    // Eight times a second is often enough for a running counter. More than that is work for the phone and nothing for the eye.
    const now = performance.now()
    if (gifts === this.gifts && now - this.counted < 125) return
    this.counted = now
    this.gifts = gifts
    // Whoever rides against a friend wants to know how many it takes. The kilometres are on the stones. And the last few hundred metres are not worth counting.
    const rest = this.dared !== undefined ? this.words.friend(this.dared) : km >= 1 ? this.words.km(km) : ''
    const count = this.words.gifts(gifts, of)
    if (count + rest === this.lastFigures) return
    this.lastFigures = count + rest
    this.count.textContent = count
    this.rest.textContent = rest
  }

  /** One gift less. */
  shake(): void {
    this.count.className = ''
    void this.count.offsetWidth
    this.count.className = 'shake'
  }

  /**
   * The name of a place, or of whoever has just gone by, and one line about it. `room` is how wide it may be, if there is a tower next to it.
   * `under` is the sky it will hang in when the clouds have opened, so that the letters need not change their colour while somebody reads.
   */
  caption(words: { name: string; line: string } | undefined, room = 0, right = false, counting = false, under?: Air): void {
    const was = this.captionBox.hidden
    this.captionBox.hidden = !words
    if (!words) return
    // While Mum is counting, only the last number is worth saying aloud.
    this.captionBox.setAttribute('aria-live', counting ? 'off' : 'polite')
    const [name, line] = [make('strong'), make('span')]
    name.textContent = words.name
    line.textContent = tied(words.line)
    const same = this.captionBox.firstElementChild
    this.captionBox.classList.toggle('slim', room > 0)
    this.captionBox.classList.toggle('right', right)
    const { style } = this.captionBox
    style.setProperty('--room', `${Math.round(room)}px`)
    style.color = under ? `var(--${under.bright < 0.2 ? 'shell' : 'ink'})` : ''
    if (under) style.setProperty('--sky', under.sky)
    else style.removeProperty('--sky')
    // A second line under the same name: the name stays where it is.
    this.captionBox.replaceChildren(same?.textContent === words.name && !was ? same : name, ...(words.line ? [line] : []))
  }

  /** A message from home, or from the police radio. `side` is where no finger is in the way. `high`: up where the names are. */
  note(message: Message | undefined, side: 'left' | 'right' = 'left', high = false): void {
    this.said = message
    this.noteBox.hidden = !message
    if (!message) return
    const [from, words] = [make('b'), make('p')]
    from.textContent = this.scene === 'room' ? this.words.mumAt : this.words.writes[message.who]
    // On the radio each of them has a line, and the second one takes a breath first.
    const voices = message.who === 'radio' ? message[this.lang].match(/“[^”]+”/g) : null
    if (voices) words.append(...voices.map((voice, i) => {
      const said = make('span')
      said.textContent = tied(voice)
      said.style.animationDelay = `${i * BREATH}s`
      return said
    }))
    else words.textContent = tied(message[this.lang])
    const text = make('div')
    text.append(from, words)
    const face = this.art(['faces', message.her ? 'faceHer' : FACES[message.who], 44])
    this.noteBox.className = `${this.scene === 'ride' || this.scene === 'home' ? side : ''} ${message.who === 'radio' ? 'radio' : ''} ${high ? 'high' : ''}`
    this.noteBox.replaceChildren(...(face ? [face, text] : [text]))
    // The slip is torn off where the words end.
    text.style.width = `${Math.ceil(Math.max(across(words), across(from)) + 32)}px`
    // On the street the title is in the same corner.
    const { offsetTop, offsetHeight } = this.title
    this.noteBox.style.top = this.scene === 'pack' && this.isTitled ? `${offsetTop + offsetHeight + 12}px` : ''
    // A long one on a low page moves up until all of it can be read.
    if (this.scene !== 'ride' && this.scene !== 'home') return
    const over = this.noteBox.offsetTop + this.noteBox.offsetHeight + 8 - innerHeight
    if (over > 0) this.noteBox.style.top = `${this.noteBox.offsetTop - over}px`
  }

  /** How far down the page a message reaches, or what a friend has to say, so that the picture can keep clear of it. */
  get noteFoot(): number {
    const slip = this.isDared && this.isTitled ? this.title.offsetTop + this.title.offsetHeight : 0
    return Math.max(slip, this.noteBox.hidden ? 0 : this.noteBox.offsetTop + this.noteBox.offsetHeight)
  }

  /** How wide the finished card is on a wide page. */
  get cardWide(): number {
    return Math.min(424 * this.big, innerWidth * 0.4)
  }

  /** Someone speaks. Call `aim` each frame to keep the bubble over their head. */
  speech(words: string | undefined, loud = false): void {
    this.bubble.hidden = !words
    if (words) this.bubble.replaceChildren(tied(words), this.tail, this.nod)
    this.bubble.classList.remove('further')
    this.bubble.classList.toggle('loud', loud)
    this.room = 0
  }

  /** You need not wait for the next line. */
  further(on: boolean): void {
    this.bubble.classList.toggle('further', on)
  }

  private room = 0
  private big = 1
  /** How far it has moved out of the way of what is behind it. */
  private aside = [0, 0] as [number, number]

  /**
   * `lean` is how far along the bubble its tail hangs: 0.5 for the middle. Without a head to hang over it waits.
   *
   * `tower` is the load, for somebody who speaks from behind it: the bubble goes beside it, or, where there is no room, over it.
   * `goods` are the things on the bike: whoever stands in front of you talks past them. `faces` are those of the others: nobody talks into them.
   */
  aim(at: { x: number; y: number } | undefined, lean = 0.5, { tower, goods, faces, passed }: { tower?: Box; goods?: readonly Box[]; faces?: readonly Box[]; passed?: boolean } = {}): Box | undefined {
    if (this.bubble.hidden) return undefined
    this.bubble.classList.toggle('waits', !at)
    if (!at) return undefined
    const { x, y } = at
    const room = innerWidth
    const fresh = room !== this.room
    // What there is on your bike as high up as the words will be, and no further ahead than whoever is speaking. Somebody you ride past
    // (`passed`) is heard in front of it to the end, or it would be the goat who said it.
    const edge = Math.max(0, ...(goods ?? []).filter((k) => k.top < y - 14 && k.bottom > y - 14 - 84 * this.big && (passed || (k.left + k.right) / 2 < x)).map((k) => k.right + 8))
    if (fresh) {
      this.room = room
      const free = room - 10 - edge
      // On a phone lying down there is no room above the load. Beside it there is, for something slim.
      const slim = tower && innerHeight <= 520 && room > innerHeight * 1.1
      this.wrap(Math.min(300 * this.big, slim ? room * 0.2 : free > 160 ? free : room - 20))
    }
    const { offsetWidth: w, offsetHeight: h } = this.bubble
    const beside = tower && tower.left - 12 - w >= 10
    const left = Math.min(beside ? tower.left - 12 - w : room - w - 10, Math.max(10, x - w * lean))
    const foot = (tower && !beside ? Math.min(y, tower.top) : y) - 14
    // It glides when somebody else steps in, and is there at once when it is new.
    const ease = fresh ? 1 : 0.2
    this.aside[0] += (edge - this.aside[0]) * ease
    const l = Math.min(Math.max(left, this.aside[0]), room - w - 10)
    const above = Math.min(foot, ...(faces ?? []).filter((f) => f.right > l - 4 && f.left < l + w + 4).map((f) => f.top - 6))
    // The name of the place was there first. A little lower does no harm, but a face is worth more than a gap.
    const { captionBox: name } = this
    const clear = name.offsetTop + name.offsetHeight + 12
    const under = faces || name.hidden || l > name.offsetLeft + name.offsetWidth + 12 ? 0 : Math.max(0, clear - (above - h))
    this.aside[1] += (foot - above - (tower ? under : Math.min(30, under)) - this.aside[1]) * ease
    const top = Math.max(8, foot - this.aside[1] - h)
    this.bubble.style.transform = `translate(${l.toFixed(1)}px, ${top.toFixed(1)}px)`
    // Whoever is behind the load cannot be pointed at.
    this.point((tower && !beside && x > tower.left && x < tower.right) || (passed && x < edge) ? undefined : [Math.min(w - 22, Math.max(22, x - l)), x - l, y - top - h])
    return { left: l, top, right: l + w, bottom: top + h }
  }

  /** The tail, from the bottom edge of the bubble down to the head of whoever is speaking. */
  private point(where: [from: number, x: number, y: number] | undefined): void {
    const [from, x, y] = where ?? [0, 0, 0]
    const wide = y > 24 ? 9 : 11
    // A long one swings a little.
    const [a, b] = [`${(from + (x - from) * 0.3).toFixed(1)} ${(y * 0.55).toFixed(1)}`, `${(from + (x - from) * 0.45 + Math.min(5, y * 0.08)).toFixed(1)} ${(y * 0.5).toFixed(1)}`]
    const d = where ? `M${(from - wide).toFixed(1)} -4Q${a} ${x.toFixed(1)} ${(y - 2).toFixed(1)}Q${b} ${(from + wide).toFixed(1)} -4` : ''
    this.tail.firstElementChild!.setAttribute('d', d)
  }

  /** Two even lines leave a wide bubble half empty, so it closes in on its words. */
  private wrap(most: number): void {
    const { style } = this.bubble
    style.width = ''
    style.maxWidth = `${most}px`
    const { paddingLeft, paddingRight } = getComputedStyle(this.bubble)
    style.width = `${Math.ceil(across(this.bubble.firstChild!) + parseFloat(paddingLeft) + parseFloat(paddingRight)) + 1}px`
  }

  /** The only thing there is to learn. `at` is where the finger is. */
  ring(what: 'hold' | 'release' | 'hop' | undefined, at?: { x: number; y: number }): void {
    this.ringBox.hidden = !what
    if (!what) {
      this.captionBox.classList.remove('back')
      return
    }
    const words = what === 'release' ? this.words.release : this.words[what === 'hop' ? 'jump' : 'hold'][this.touch ? 'touch' : 'mouse']
    this.ringBox.className = what
    if (this.ringWord.textContent !== words) {
      this.ringWord.textContent = words
      this.ringHalf = this.ringWord.offsetWidth / 2 + 10
      this.tell(what)
    }
    if (at) {
      const y = Math.min(innerHeight - 64, Math.max(150, at.y))
      const x = Math.min(innerWidth - 62, Math.max(62, at.x))
      this.ringBox.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`
      // The circle stays under the thumb. The word has to stay on the page.
      const middle = Math.min(innerWidth - this.ringHalf, Math.max(this.ringHalf, x))
      this.ringWord.style.left = `${(middle - x).toFixed(0)}px`
      // The name of a place steps back for as long as this stands on it.
      const { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: high } = this.captionBox
      const beside = middle - this.ringHalf > left + wide || middle + this.ringHalf < left
      this.captionBox.classList.toggle('back', !beside && y - 66 - this.ringWord.offsetHeight < top + high && y + 56 > top)
    }
  }

  /** For those who listen: what hangs on the string now, and what has become of the last one. */
  tell(what: 'next' | 'tied' | 'fell' | 'hold' | 'release' | 'hop', next?: GiftId, id?: GiftId): void {
    this.toldLast = [what, next, id]
    const { told, names, kilos } = this.words
    const news = what === 'fell' ? told.fell(names[id!]) : what === 'next' ? '' : told[what]
    this.told.textContent = [news, next && told.next(names[next], kilos(GIFTS[next].mass))].filter(Boolean).join(' ')
  }

  /** A day goes. The old page tears off, and the next one can be read for a moment. */
  leaf(day: number | undefined): void {
    this.leafBox.hidden = day === undefined
    this.leafBox.className = ''
    if (day === undefined) return
    const card = this.art(CARD)
    this.leafBox.replaceChildren(...(card ? [card] : []), this.sheet(day, 'new'), this.sheet(day - 1, 'old'))
  }

  private sheet(d: number, name: string): HTMLElement {
    const page = this.words.page(d)
    const date = tetDay(d - 30, new Date())
    // At home they count the days of the old year. Strangers would rather know how many are left.
    const big = d >= 30 ? d - 29 : this.lang === 'vi' ? d : 30 - d
    const when = this.lang === 'vi' ? `${VIET[date.getUTCDay()]}, ${date.getUTCDate()}.${date.getUTCMonth() + 1}.${date.getUTCFullYear()}` : date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    return this.print(name, sheetOf(d), page.band, big, when, page.note, d === 29)
  }

  private print(name: string, paper: Paper, band: string, number: number, date: string, words = '', ring = false): HTMLElement {
    const sheet = make('section', '', name)
    const [head, big, when, note] = [make('b'), make('strong'), make('span'), make('em')]
    head.textContent = band
    big.textContent = String(number)
    when.textContent = date
    note.textContent = words
    if (ring) note.className = 'ring'
    const picture = this.art(paper)
    sheet.append(...(picture ? [picture] : []), head, big, when, note)
    return sheet
  }

  /**
   * The days go by faster than anybody can read them. A number is a day like those above, `left` so many days until the next Tết. With nothing
   * to show the last page falls as well.
   */
  flick(day: number | { left: number } | undefined): void {
    const { leafBox: box } = this
    for (const gone of box.querySelectorAll('.old')) gone.remove()
    if (day === undefined) {
      box.classList.add('gone')
      setTimeout(() => box.classList.contains('gone') && this.leaf(undefined), 280)
      return
    }
    const was = box.hidden ? null : box.querySelector('section')
    const now = typeof day === 'number' ? this.sheet(day, 'new') : (() => {
      const { band, when } = this.words.only(day.left)
      return this.print('new', FLICKS[this.flicked++ % FLICKS.length]!, band, day.left, when)
    })()
    if (was) {
      was.className = 'old'
      was.before(now)
    } else {
      const card = this.art(CARD)
      box.replaceChildren(...(card ? [card] : []), now)
    }
    box.className = 'days'
    box.hidden = false
  }

  /** You have stopped to look. The page becomes a card with the picture on it. */
  postcard(place: PlaceId | undefined, words = '', address = '', back = false): void {
    const was = !this.frame.hidden
    this.frame.hidden = !place
    if (was && !place) this.taped = ''
    this.page.classList.toggle('looking', !!place)
    if (was && !place) this.hint.classList.add('gone', 'cut')
    if (!place || was) return
    this.page.classList.toggle('resumed', back)
    const [name, line, mark] = [make('strong'), make('span'), make('div', '', 'mark')]
    name.textContent = this.words.places[place]
    line.textContent = tied(words)
    const print = this.art(POSTMARK)
    if (print) mark.append(print)
    const km = make('b')
    km.textContent = `KM ${PLACES.find((p) => p.id === place)!.km.toLocaleString(this.lang === 'vi' ? 'vi-VN' : 'en-GB')}`
    mark.append(km)
    const foot = make('footer')
    foot.append(name, line)
    if (address) {
      const small = make('small')
      small.textContent = `${this.words.title} · ${address}`
      foot.append(small)
    }
    this.frame.replaceChildren(foot, mark)
    this.told.textContent = `${this.words.places[place]}. ${words}`
    // You left the game here a while ago. Perhaps you would rather begin anew.
    if (!back) return
    const afresh = press('slip', () => this.on.again())
    afresh.textContent = this.words.afresh
    this.frame.append(afresh)
  }

  /** What the button does just now: a hop, or the horn. Somebody asked you to beep, and by then it has been a while, so there she is again. */
  action(what: typeof this.acts): void {
    if (what === this.acts) return
    this.acts = what
    this.act.hidden = !what
    if (!what) return
    const [word, key] = [make('b'), make('small')]
    word.textContent = what === 'hop' ? this.words.hop : this.words.beep
    key.textContent = what === 'hop' ? '↑' : 'H'
    const her = what === 'her' && this.art(HER)
    this.act.className = what
    this.act.replaceChildren(...(her ? [her] : []), word, ...(this.touch ? [] : [key]))
  }

  /** The middle of that button, for the ring round it. */
  get thumb(): { x: number; y: number } {
    const { left, top, width, height } = this.act.getBoundingClientRect()
    return { x: left + width / 2, y: top + height / 2 }
  }

  /** It gives way under the thumb, also when it was a key. */
  pressed(): void {
    this.act.classList.remove('down')
    void this.act.offsetWidth
    this.act.classList.add('down')
  }

  // Home ----------------------------------------------------------------------------------------

  /** The one thing you get to say at home. */
  askEaten(words: Line | undefined): void {
    this.notYet.hidden = !words
    if (words) this.notYet.textContent = words[this.lang]
  }

  /** Somebody takes a photograph. */
  flash(): void {
    const light = make('div', 'flash')
    light.addEventListener('animationend', () => light.remove())
    this.page.append(light)
  }

  private show(image?: HTMLImageElement, alt = ''): void {
    const was = this.figure.querySelector('img')
    this.figure.replaceChildren(...(image ? [image] : []))
    if (image) image.alt = alt
    if (was && was !== image) URL.revokeObjectURL(was.src)
  }

  /** The finished card, and what to do with it. `home` is how many gifts got there. */
  finish(card: { image: HTMLImageElement; file: File } | undefined, link: string, text: string, { home, best, seen, guest }: { home: number; best: number; seen: readonly PlaceId[]; guest: boolean }): void {
    const t = this.words
    if (card) this.show(card.image, text)
    // The link goes without the picture: a chat app given both may keep only the picture, and then nobody can play.
    const invitation: ShareData = link ? { text, url: link } : { text }
    const share = press('seal', () => void navigator.share(invitation).catch(() => undefined))
    share.textContent = t.send
    const save = press(this.touch ? 'link' : 'seal plain', () => {
      // An iPhone hides downloads among its files. From the share sheet the picture can go to Photos, or straight to a friend.
      const files = [card!.file]
      if (IPHONE && navigator.canShare?.({ files })) return void navigator.share({ files }).catch(() => undefined)
      const a = make('a')
      a.href = card!.image.src
      a.download = card!.file.name
      a.click()
    })
    save.textContent = t.save
    const copy = press('seal', () => {
      void putOnClipboard(`${text} ${link}`).then((done) => {
        // Refused twice: leave the address where it can be picked up by hand.
        if (!done) {
          this.foot.textContent = link
          return this.foot.classList.add('address')
        }
        copy.textContent = this.words.copied
        setTimeout(() => (copy.textContent = this.words.copy), 1600)
      })
    })
    copy.textContent = t.copy
    const next = press('seal plain', this.on.next)
    next.textContent = guest ? t.mine : t.next
    next.dataset['away'] = ''
    // Phones have a sheet for sending things to friends. At a desk, a link to paste is handier.
    const send = this.touch && navigator.canShare?.(invitation) ? share : link ? copy : undefined
    // Whoever has been beaten wants another go at the same load, and that comes first.
    const beaten = this.dared !== undefined && home < this.dared
    const again = press(beaten ? 'seal' : 'link', this.on.again)
    again.textContent = t.again
    again.dataset['away'] = ''
    if (beaten) send?.classList.add('plain')
    // On a phone your mother is one touch away. It opens a message with these words in it: whether to send it, and to whom, is up to you.
    const mum = this.touch && ours() && this.toMum(t)
    this.choices.replaceChildren(...[beaten && again, send, mum, next, !this.touch && card && CAN_SAVE && save].filter((b) => !!b))
    const [count, other] = [press('link', this.on.count), press('link', this.on.other)]
    count.textContent = t.count.link
    other.textContent = t.other
    this.quiet.replaceChildren(...[this.touch && card && CAN_SAVE && save, !beaten && again, count, !guest && other].filter((b) => !!b))
    this.marks.replaceChildren(...PLACES.map(({ id }) => {
      const mark = make('i', '', seen.includes(id) ? 'seen' : '')
      mark.title = t.places[id]
      return mark
    }))
    this.marks.setAttribute('aria-label', t.seen(seen.length, PLACES.length))
    const keep = card && !CAN_SAVE && (this.touch ? t.keep.touch : t.keep.mouse)
    // What those circles are, or how to come by the first one.
    const told = keep || (seen.length ? [t.seen(seen.length, PLACES.length), ...(this.dared === undefined && best > home ? [t.best(best)] : [])].join(' · ') : t.look)
    this.foot.textContent = told
    this.foot.classList.remove('address')
    this.fit()
  }

  private toMum(t: Words): HTMLElement {
    const { button, words } = t.text
    const sheet: ShareData = { text: words }
    const b = navigator.canShare?.(sheet) ? press('seal plain', () => void navigator.share(sheet).catch(() => undefined)) : make('a', '', 'seal plain')
    if (b instanceof HTMLAnchorElement) b.href = `sms:${IPHONE ? '&' : '?'}body=${encodeURIComponent(words)}`
    const small = make('small')
    small.textContent = `“${words}”`
    b.append(button, small)
    return b
  }
}

const VIET = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
