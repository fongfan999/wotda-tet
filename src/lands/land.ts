import type { Print, Stops } from '../art/ink.ts'
import type { Rng } from '../sim/rng.ts'

/**
 * One place on the road home, and all there is to see of it. Each has a file of its own in this folder.
 *
 * Two scales are at work. What stands at the roadside (depth 0.86 and nearer) is measured against the bike. Everything further off is
 * a picture behind it, composed for the page: there a metre is a "picture metre", about 80 pixels on a phone and on a computer alike.
 * A phone held upright shows 5 of them across and 5.4 above the horizon; a computer 15 across and 4.4 up.
 */
export interface Lamp {
  /** Centimetres, in the drawing it belongs to. */
  x: number
  y: number
  /** How far it reaches, in centimetres. */
  r: number
  /** 0 to 1. */
  strength?: number
  colour?: string
  flicker?: boolean
}

/** A drawing that is printed once and used as often as you like: from -w/2 to w/2 and from -h to `under`, standing on (0, 0), y down. */
export interface Cut {
  w: number
  h: number
  /** Room below the origin. 8 if you do not say. */
  under?: number
  /** Lamps that belong to it. They shine when the light of the place is dark. */
  lamps?: readonly Lamp[]
  /** 1 is as sharp as the page. Big soft things without lines (mist, far hills, cloud) can do with 0.5: a quarter of the paper. */
  sharp?: number
  draw(p: Print): void
}

/** float: on water. drift: clouds. sway: leaves and flags. spin: turns round its origin. fly: crosses the picture, again and again. */
export type Move = 'float' | 'drift' | 'sway' | 'spin' | 'fly'

export interface Look {
  size?: number
  /** Moves it sideways in the picture, in metres, without changing when it passes. */
  dx?: number
  /** Moves it in parts of the page's width: 0.2 is a fifth of the page to the right on a phone and on a computer alike. For heroes. */
  across?: number
  /** Lifts it, in metres. */
  up?: number
  flip?: boolean
  moves?: Move
  /** How fast it moves by itself: 1 is usual. */
  pace?: number
  /** Shows it upside down in the water under it, this strong. */
  mirror?: number
  alpha?: number
  /** Other cuts that take turns with this one, each for `every` seconds (0.4 if you do not say): somebody waving, rowing, chewing. */
  turns?: readonly string[]
  every?: number
  /** Only there while it is so many metres of road past the middle of the page, negative before: [-99, -2] and [-2, 99] make two poses out of two cuts. */
  when?: readonly [from: number, to: number]
  /** Only there during these beats of the scene that is played in this place: the low house at Đèo Ngang, see sim/meetings.ts. */
  during?: readonly string[]
  /** Moves along the road as you ride: 0.6 follows more slowly than you, 1 keeps beside you, 1.2 overtakes you, -0.5 comes toward you. */
  rides?: number
  /** Somebody calls out of it: which of the calls in this place it is, and where from, in centimetres in the drawing. */
  calls?: readonly [which: number, x: number, y: number]
  /** Its lamps come on one after another as you ride up to them, as if for you. */
  wakes?: boolean
  /**
   * Stands on the foot of the page, right in front of the eye, whatever the screen: big leaves, reeds, a parked boat. It passes fastest of
   * all. Give it depth 2, and never more than about 1.1 m of height, or it covers the road on a computer.
   */
  foot?: boolean
  /**
   * Hangs from the top edge of the page, whatever the screen: leaves over the road, the roof of a cave, a string of lanterns. The origin of
   * the drawing is then on that edge, so give the cut a small `h` and a large `under`. `up` moves it.
   */
  hang?: boolean
  /** What hangs grows until it comes down to this many metres above the ground, or on a tall phone it would end in the middle of the sky. */
  reach?: number
}

/**
 * Level ground or water, for painting on it yourself: a grid of salt pans, cobbles, a path of fallen leaves. All in pixels of the page.
 * Painted anew for every picture, so keep it to about a hundred and fifty strokes, and put strokes of one colour into one path.
 */
export interface Field {
  g: CanvasRenderingContext2D
  w: number
  /** The far edge of it on the page, and the near one. */
  top: number
  foot: number
  time: number
  dark: number
  /** How long the place is, and which metre of it is in the middle of the page. */
  long: number
  at: number
  /** Where a point lies on the page: `at` metres into the place, `depth` away. 0 is the horizon, 1 the road, 2 as far below the road as the horizon is above it. */
  x(at: number, depth: number): number
  y(depth: number): number
  /** Pixels in a metre there. */
  m(depth: number): number
}

/** Painted anew for every picture, for things that cannot be cut out: fire, water, a turning light. The origin is where it stands. */
export interface Live {
  g: CanvasRenderingContext2D
  /** Seconds. */
  time: number
  dark: number
  /** Metres of road it is past the middle of the page; negative before. */
  past: number
}

export interface Layout {
  /** How long this place is, in metres of road. Things may also stand a little before its beginning (negative) and after its end. */
  long: number
  /** In the village: metres to the front yard of the house, which is `long`. The yard and the house are behind it. */
  home: number
  r: Rng
  /** `at` is where the bike is when the thing passes the middle of the picture, in metres from where the place begins. */
  put(cut: string, at: number, depth: number, look?: Look): void
  live(at: number, depth: number, paint: (l: Live) => void, look?: Look): void
  /** Calls `each` every `lo` to `hi` metres. */
  row(from: number, to: number, lo: number, hi: number, each: (at: number) => void): void
}

export type Marks = 'none' | 'calm' | 'lens' | 'waves' | 'paddy' | 'grass' | 'sand' | 'paving' | 'salt' | 'stones'

/** Flat ground or water: a brushed colour and the carver's marks on it. */
export interface Flat {
  /** From the far edge to the near one. */
  wash: Stops
  marks: Marks
  /** Colour of the marks, and of every third one: light on water, dew on grass. */
  ink: string
  shine?: string
  /** Paint on it yourself. Comes after the wash and before the marks. */
  paint?(f: Field): void
  /** Water: how strongly the far country is seen upside down in it. For `near`: 0.3 to 0.6. Everything further away than depth 0.6 is in it. */
  mirror?: number
  /** Water: lamps, and the sun or moon, lie on it as a ladder of light, this strong. */
  glitter?: number
  /** For `near`: water lies level, whatever the road does. The bank fills what is between. */
  level?: boolean
  /** For `bank`: the line along its foot. Black, unless you say another colour, or 'none'. */
  line?: string
}

export interface Light {
  /** From the top of the page to the horizon. */
  sky: Stops
  /** The air just above the horizon. Hills fade into it, and so does one place into the next. */
  haze: string
  /** `x` and `y` in parts of the sky, from the left and from the top. `r` in picture centimetres. */
  sun?: { x: number; y: number; r: number; colour: string; glow?: string; ring?: string; /** Parts of the sky it climbs while you ride through. */ climbs?: number }
  /** The old moon in the last mornings of the year: `lit` 0.12 on the 27th, 0.06 on the 28th, none at all on the 29th. */
  moon?: { x: number; y: number; r: number; lit: number }
  /** What everything is multiplied with, bike and people too. White by day. */
  tint: string
  /** The same for the bike, its load and everybody on the road, who stay a little brighter than the night round them. */
  coat?: string
  /** 0 by day. From about 0.3 on lamps are lit, at 1 it is night. */
  dark: number
  /** 0 to 1: the fine spring rain of the north. */
  rain?: number
  /** The road climbs out of a cloud: up to `thick` of the way through (0 to 1) there is nothing but these three colours, and from `clear` on you see everything. */
  cloud?: { thick: number; clear: number; colours: readonly [top: string, middle: string, foot: string]; bar: string }
  /** Not the sky but a roof of leaves hangs behind the words at the top of the page: its colour, and how many metres into the place it ends. */
  lid?: { colour: string; until: number }
  /** What comes down through the air all the time: leaves, petals. `many` 1 is about twenty in sight. */
  fall?: { colours: readonly string[]; many: number; size?: number; kind?: 'leaf' | 'petal' | 'ember' }
}

/**
 * What goes on in a place, for whoever makes the noises: each from 0 to 1. `hot` as long as a beard near the fire would smoke, and `t` the
 * seconds since it began.
 */
export interface Show { readonly t: number; readonly fire: number; readonly water: number; readonly phones: number; readonly hot: number }

export interface Land {
  light: Light
  cuts: Record<string, Cut>
  /** Between the horizon and the road. */
  plain: Flat
  /** What the road is built on: a strip `deep` centimetres high under the tarmac. */
  bank: Flat & { deep: number }
  /** Below that, down to the foot of the page. */
  near: Flat
  /** The place before it ends in a way of its own, so there are no rolled clouds between the two. */
  bare?: true
  /** The tarmac, its edge and its painted line, where they are not the usual grey. */
  road?: { tar?: string; edge?: string; line?: string }
  lay(l: Layout): void
  show?: Show
}
