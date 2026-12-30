import { GIFTS, GIFT_IDS, type GiftId } from '../sim/gifts.ts'
import { GIFT_ART } from './gifts.ts'
import { envelope } from './envelope.ts'
import { goat, MOODS, type Mood } from './goat.ts'
import { Print } from './ink.ts'
import { PLAYER, STRANGER, basketFront, bike, buffalo, duck, ear, neighbour, steady, wheel } from './people.ts'
import { HOME } from '../sim/route.ts'
import { bitten, sign, stone, stump, type SignId } from './signs.ts'

/** A finished print, cut out and kept. Measurements in centimetres. */
export interface Sprite {
  image: HTMLCanvasElement
  /** Where the drawing's origin is, from the top left. */
  ox: number
  oy: number
  /** Canvas pixels per centimetre. */
  px: number
}

export function cut(px: number, w: number, h: number, ox: number, oy: number, seed: number, draw: (p: Print) => void): Sprite {
  const image = document.createElement('canvas')
  image.width = Math.ceil(w * px)
  image.height = Math.ceil(h * px)
  const g = image.getContext('2d')!
  g.scale(px, px)
  g.translate(ox, oy)
  draw(new Print(g, px, seed))
  return { image, ox, oy, px }
}

/** Print a sprite with its origin at x, y (centimetres, y down). */
export function put(g: CanvasRenderingContext2D, s: Sprite, x: number, y: number, angle = 0, sx = 1, sy = Math.abs(sx)): void {
  g.save()
  g.translate(x, y)
  if (angle) g.rotate(angle)
  if (sx !== 1 || sy !== 1) g.scale(sx, sy)
  g.drawImage(s.image, -s.ox, -s.oy, s.image.width / s.px, s.image.height / s.px)
  g.restore()
}

const SIGNS: readonly SignId[] = ['bump', 'hole', 'planks', 'melons', 'ducks', 'buffalo', 'sheep']
/** Every word that is part of a drawing, so that its letters are loaded before anything is printed. */
const LETTERS = 'TẾT GẠO NGỌT PHÚC BÁNH QUY LOA KÉO PHỞ CƠM TẤM CÀ PHÊ HỚT TÓC MÌ TIỆM VÀNG TẠP HÓA SỬA XE HOA TƯƠI VÉ SỐ BẮC NAM LÀNG TA CHÚC XUÂN VUI QL 0123456789.' + HOME.name.toLocaleUpperCase('vi')

/** Prints each one the first time it is looked at. */
function lazily<K extends string>(names: readonly K[], print: (name: K) => Sprite): Record<K, Sprite> {
  const all = {} as Record<K, Sprite>
  for (const name of names)
    Object.defineProperty(all, name, {
      configurable: true, enumerable: true,
      get() {
        const value = print(name)
        Object.defineProperty(all, name, { value, enumerable: true })
        return value
      },
    })
  return all
}

type Prop = 'player' | 'resting' | 'stranger' | 'wheel' | 'ear' | 'basket' | 'duck' | 'buffalo' | 'neighbour' | 'wet0' | 'wet1' | 'bite' | 'stump' | 'envelope'
/** Width, height, where the feet are, and how it is drawn. */
const PROPS: Record<Prop, readonly [w: number, h: number, ox: number, oy: number, draw: (p: Print) => void]> = {
  player: [260, 200, 150, 164, (p) => bike(p, PLAYER)],
  resting: [260, 200, 150, 164, (p) => bike(p, PLAYER, true)],
  stranger: [240, 200, 125, 164, (p) => bike(p, STRANGER)],
  wheel: [62, 62, 31, 31, wheel],
  ear: [20, 14, 16, 5, ear],
  basket: [40, 30, -62, 70, basketFront],
  duck: [56, 40, 22, 28, duck],
  buffalo: [180, 145, 80, 138, buffalo],
  neighbour: [84, 132, 38, 126, neighbour],
  // The player in the raincoat. The two in turns, and it flaps.
  wet0: [260, 200, 150, 164, (p) => bike(steady(p), { ...PLAYER, wet: 0 })],
  wet1: [260, 200, 150, 164, (p) => bike(steady(p), { ...PLAYER, wet: 1 })],
  // A road sign, in the mouth of the goat, and the post it was on.
  bite: [50, 72, 14, 8, bitten],
  envelope: [44, 58, 22, 29, envelope],
  stump: [68, 150, 34, 145, stump],
}

/** Everything that goes along from the first picture to the last. */
export class Sprites {
  readonly px: number
  gifts!: Record<GiftId, Sprite>
  /** The goat is a gift with a face. */
  goat!: Record<Mood, Sprite>
  signs!: Record<SignId, Sprite>
  props!: Record<Prop, Sprite>
  private stones = new Map<string, Sprite>()
  /** What nobody has looked at yet. */
  private rest: (() => unknown)[] = []

  constructor(px: number) {
    this.px = px
    this.begin()
  }

  private begin(): void {
    const { px } = this
    this.stones = new Map()
    const gift = (id: GiftId, draw: (p: Print) => void): Sprite => {
      const [w, h] = [GIFTS[id].w * 100 + 44, GIFTS[id].h * 100 + 44]
      return cut(px, w, h, w / 2, h / 2, GIFT_IDS.indexOf(id) + 1, draw)
    }
    this.gifts = lazily(GIFT_IDS, (id) => gift(id, GIFT_ART[id]))
    this.goat = lazily(MOODS, (mood) => gift('goat', (p) => goat(p, mood)))
    this.signs = lazily(SIGNS, (id) => cut(px, 104, 220, 52, 214, SIGNS.indexOf(id) + 40, (p) => sign(p, id)))
    this.props = lazily(Object.keys(PROPS) as Prop[], (name) => {
      const [w, h, ox, oy, draw] = PROPS[name]
      return cut(px, w, h, ox, oy, Object.keys(PROPS).indexOf(name) + 60, draw)
    })
    this.rest = [this.props, this.gifts, this.goat, this.signs].flatMap((all) => Object.keys(all).map((name) => () => (all as Record<string, Sprite>)[name]))
  }

  /**
   * Waits for the letters that are carved into the pictures. On a bad connection they may take their time. Then the first pictures are in
   * some other hand, and are printed again once the letters are there: `again` is for whoever has printed something as well.
   */
  async letters(patience: number, again: () => void): Promise<void> {
    let late = false
    const all = document.fonts.load('700 40px "Phudu Variable"', LETTERS).then(() => {
      if (!late) return
      this.begin()
      setTimeout(again)
    }, () => undefined)
    await Promise.race([all, new Promise((done) => setTimeout(done, patience))])
    late = true
  }

  /** Print one more for later. */
  ahead(): void {
    this.rest.shift()?.()
  }

  stone(km: string, road?: string): Sprite {
    const name = `${road} ${km}`
    let s = this.stones.get(name)
    if (!s) this.stones.set(name, (s = cut(this.px, 64, 92, 32, 88, this.stones.size + 90, (p) => stone(p, km, HOME.name, road))))
    return s
  }
}
