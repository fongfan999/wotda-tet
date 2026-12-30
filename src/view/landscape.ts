import { C, blend, curve, grainTile, oval, streakTile, unmix, type Print, type Pt } from '../art/ink.ts'
import { BANKS, billows, BLACK, EDGES, HOOKS, hidden, MOUTH, type Fleece } from '../art/nature.ts'
import type { Sprite } from '../art/sprites.ts'
import type { Cut, Field, Flat, Land, Lamp, Layout, Live, Look, Marks, Show } from '../lands/land.ts'
import { airOf, brightness, between as toward, css, mixed, momentOf, rgb, seen, type Air, type Moment, type Rgb } from '../light.ts'
import { between, rng } from '../sim/rng.ts'
import { LENGTH } from '../sim/road.ts'
import { LandPrints } from './prints.ts'
import { bridge, FAR_EDGE, STANDS } from './road.ts'
import { clamp, hash, ridden, smooth, TAU, type Stage } from './stage.ts'

/** Height of the horizon above the road, in metres. */
export const HORIZON = 1.7
/** From here on a thing stands at the roadside, and is measured against the bike. */
const ROADSIDE = 0.86
/** Metres on either side of a border in which one place fades into the haze and the next comes out of it. */
const SEAM = 6

/** `end` is where its road ends, if that is not where the next place begins. */
export interface Stretch { id: string; from: number; to: number; end?: number }
/** Places are measured from here: Saigon from the front door, not from the houses behind it. */
const origin = (s: Stretch): number => Math.max(0, s.from)
const metres = (s: Stretch): number => (s.end ?? Math.min(s.to, LENGTH)) - origin(s)
interface Prop { land: string; cut?: string; paint?: (l: Live) => void; at: number; depth: number; look: Look; lamps: readonly Lamp[]; wide: number }
interface Ground { bed(x: number): number; points: readonly (readonly [number, number])[]; hazards?: readonly { kind: string; x: number }[] }
/** Tarmac where a place does not say otherwise. */
const TAR = { tar: '#a59c8a', edge: '#7d7465', line: '#efe6cf' }

/** Lights to be let through the night, in page pixels. `tall` if it reaches further up and down than sideways, `foot` where it would meet the water. */
export interface Shine { x: number; y: number; r: number; strength: number; colour: string; tall?: number; foot?: number; /** Always the same for the same lamp. */ id?: number }
/** How much faster than the road the near side goes by, `depth` 1 being the road itself. */
const pace = (depth: number): number => (depth > 1 ? 1 + (depth - 1) * 0.55 : depth)
/** The first wisps of cloud come so many metres before a border, and so many behind it the last of them have gone. */
const [COMES, GONE] = [6.6, 9.4]
type Bank = keyof typeof BANKS
/**
 * The rows of cloud between two places, from the far one to the near one: how large, when in metres from the border it comes, has closed,
 * begins to part and has gone, how far it drifts meanwhile (pages per metre), where it parts (pages from the hero of the next place), and
 * its banks from the gap outward, on the left and on the right.
 */
const ROWS: readonly { size: number; when: readonly [comes: number, shut: number, parts: number, gone: number]; drift: number; off: number; left: readonly Bank[]; right: readonly Bank[] }[] = [
  { size: 0.66, when: [-6.6, -2.5, 1.35, 4.2], drift: 0.008, off: 0.03, left: ['high', 'long', 'broad'], right: ['long', 'high'] },
  { size: 0.9, when: [-6, -2.3, 1.6, 5], drift: 0.012, off: -0.05, left: ['broad', 'long'], right: ['high', 'broad'] },
  { size: 1.24, when: [-5.4, -2.1, 2, 6.4], drift: 0.018, off: 0.04, left: ['high', 'broad'], right: ['low', 'broad'] },
  { size: 1.75, when: [-4.8, -1.9, 2.7, GONE], drift: 0.026, off: -0.03, left: ['broad', 'high'], right: ['high', 'low'] },
]
/** The inside of a cloud, from far to near: how large its banks are, how strong, how fast they go by (parts of the road) and how far they sink while you climb (pages). */
interface Layer { size: number; much: number; pace: number; sinks: number; banks: readonly Bank[] }
const LAYERS: readonly Layer[] = [
  { size: 0.86, much: 0.3, pace: 0.05, sinks: 0.45, banks: ['long', 'high', 'broad'] },
  { size: 1.3, much: 0.36, pace: 0.11, sinks: 0.7, banks: ['broad', 'high'] },
]
/** And the one that is nearer than the trees at the roadside. */
const NEAREST: readonly Layer[] = [{ size: 1.75, much: 0.4, pace: 0.2, sinks: 1, banks: ['high', 'broad'] }]
/** The sea of cloud on the pass has colours of its own, and so has the way into it. */
const WOOL: Partial<Record<string, Fleece>> = { pass: { light: '#fffcf6', foot: '#f3c9c0', shade: '#dba3a6', line: '#e2b0ae' } }
/** The rim of a cave stands so many metres behind the border: the light falls on the first of the grass, and not before. */
const RIM = 0.25
/** The rock round the mouth of the cave, behind words that hang on it. */
const ROCK: Rgb = [16, 46, 36]
interface Mouth { x: number; k: number; from: Stretch; to: Stretch }
/** So many lamps at most lie on one water. */
const LADDERS = 20
/** How much flatter than itself a thing lies in the water under a bridge. */
const FOLD = 0.62
/** Between two lands of this kind the water that comes in under a bridge has a colour where it lies in the shade. */
const POOL: Partial<Record<string, { shade: string; grass: string; lit: string }>> = {
  rubber: { shade: '#7a4a2c', grass: '#5d6a2c', lit: '#c0b04e' },
  caves: { shade: '#0c5648', grass: '#2f6f45', lit: '#c4e07a' },
  village: { shade: '#101a2c', grass: '#2c5a48', lit: '#5f9470' },
}

const num = (s: string): number => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7)

/** Everything behind, beside and in front of the road. */
export class Landscape {
  private readonly stage: Stage
  private readonly prints: LandPrints
  private readonly stretches: readonly Stretch[]
  private readonly far: Prop[] = []
  private readonly side: Prop[] = []
  private readonly near: Prop[] = []
  /** Those that have been set up: a place comes in a file of its own, and is set up shortly before it comes into view. */
  private readonly moments = new Map<string, Moment>()
  /** How large each drawing is seen, in the distance and at the roadside. */
  private readonly sizes = new Map<string, { far: number; road: number }>()
  private readonly seed: number
  private readonly grain: CanvasPattern
  private readonly brushed: CanvasPattern
  /** The lamps of the last picture that stand over water. */
  private wet: Shine[] = []
  private readonly seenSince = new Map<string, number>()
  /** How much lower than on a flat road the level water of a place lies just now, in page pixels. */
  private readonly drops = new Map<string, number>()
  /** Where the lamps are in this picture. */
  shines: Shine[] = []
  /** Where on the page the windows are that somebody calls out of. */
  readonly calls: ({ x: number; y: number } | undefined)[] = []
  /** Where somebody is going to turn off toward you: down a ramp to the ferry, or down a track to the beach. */
  exits: readonly { x: number; ramp: boolean }[] = []
  /** How far the scene in front of the low house at Đèo Ngang has come. */
  beat = ''
  /** Whoever stops between two places wants to see one of them: the clouds move aside. From 0 to 1. */
  parted = 0
  light!: Moment
  /** How much of the far country is hidden by haze just now, 0 to 1. */
  private veil = 1
  /** Clouds in the colours of the places to come, printed like the places themselves: a little at a time, and only what is needed next. */
  private readonly fleeces: Record<string, { cuts: Record<string, Cut> }> = { mouth: { cuts: MOUTH }, ...Object.fromEntries(Object.entries(EDGES).map(([id, cuts]) => [`edge-${id}`, { cuts }])) }
  private readonly clouds = new LandPrints<{ cuts: Record<string, Cut> }>(this.fleeces, (id, cut) => {
    const { cam, w, h, dpr } = this.stage
    if (id === 'mouth') return cut === 'wall2' && w > h ? 0 : this.gape * dpr * 1.04
    if (id.startsWith('edge-')) return (cam.scale / 100) * dpr * 1.2
    return Math.min(3.2, this.fluff * ROWS.findLast((r) => [...r.left, ...r.right].includes(cut as Bank))!.size * dpr)
  })
  private readonly combed = new WeakSet<Sprite>()
  /** Whoever does not like it when everything moves sees them come and go where they are. */
  private readonly calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(stage: Stage, prints: LandPrints, stretches: readonly Stretch[], seed: number) {
    this.stage = stage
    this.prints = prints
    this.stretches = stretches
    this.seed = seed
    this.grain = stage.g.createPattern(grainTile(), 'repeat')!
    this.brushed = stage.g.createPattern(streakTile(), 'repeat')!
  }

  /** The page has another size now. */
  renew(): void {
    this.clouds.renew()
  }

  /** Sets up those of these places that have come. */
  settle(ids: readonly string[]): void {
    const { prints, seed, stretches } = this
    for (const s of stretches) {
      const land = prints.lands[s.id]
      if (!land || this.moments.has(s.id) || !ids.includes(s.id)) continue
      this.moments.set(s.id, momentOf(land.light))
      const seen = (cut: string, depth: number, size: number): void => {
        const key = `${s.id}/${cut}`
        const old = this.sizes.get(key) ?? { far: 0, road: 0 }
        this.sizes.set(key, depth < ROADSIDE ? { ...old, far: Math.max(old.far, size) } : { ...old, road: Math.max(old.road, size) })
      }
      const r = rng(seed ^ num(s.id))
      const add = (at: number, depth: number, look: Look, what: Pick<Prop, 'cut' | 'paint'>): void => {
        const cut = what.cut ? land.cuts[what.cut] : undefined
        if (what.cut && !cut) throw new Error(`${s.id} has no drawing called ${what.cut}`)
        for (const t of look.turns ?? []) if (!land.cuts[t]) throw new Error(`${s.id} has no drawing called ${t}`)
        // In a cloud there is no foot of the page for it to grow from: there it stands at the edge of the road.
        const cloud = look.foot && land.light.cloud
        if (cloud && at < cloud.clear * metres(s)) [depth, look] = [0.97, { ...look, foot: false, up: -0.02 }]
        for (const c of [what.cut, ...(look.turns ?? [])]) if (c) seen(c, depth, look.size ?? 1)
        const prop: Prop = { land: s.id, at: origin(s) + at, depth, look, lamps: cut?.lamps ?? [], wide: ((cut?.w ?? 900) / 200) * (look.size ?? 1), ...what }
        ;(depth < ROADSIDE ? this.far : depth <= 1 ? this.side : this.near).push(prop)
      }
      const layout: Layout = {
        long: metres(s), home: metres(s), r,
        put: (cut, at, depth, look = {}) => add(at, depth, look, { cut }),
        live: (at, depth, paint, look = {}) => add(at, depth, look, { paint }),
        row: (from, to, lo, hi, each) => {
          for (let x = from + between(r, 0, lo / 2); x < to; x += between(r, lo, hi)) each(x)
        },
      }
      land.lay(layout)
      for (const list of [this.far, this.side, this.near]) list.sort((a, b) => a.depth - b.depth)
      const wool = WOOL[s.id] ?? fleece(this.moments.get(s.id)!)
      this.fleeces[s.id] = { cuts: Object.fromEntries(Object.entries(BANKS).map(([name, b]) => [name, { w: b.w, h: b.h, under: 26, sharp: 0.55, draw: (p) => billows(p, b.heads, wool) } satisfies Cut])) }
    }
    // What the next border needs: its clouds, or the rim of the cave.
    const { eye } = this
    const i = this.index(eye)
    const wanted: string[] = []
    for (const s of [stretches[i]!, stretches[i + 1]]) {
      if (!s || !this.fleeces[s.id] || s.from - eye > 45) continue
      if (EDGES[s.id]) wanted.push(`edge-${s.id}`)
      if (this.dim(s)) eye - s.from < 14 && wanted.push('mouth')
      else if (!prints.lands[s.id]!.bare && (this.thick(s) > 0.01 || (s.from > 0 && eye - s.from < GONE + 1))) wanted.push(s.id)
    }
    this.clouds.want(wanted)
    // A place that is shown on its own is a single picture: nobody waits for its clouds.
    if (stretches.length === 1 && prints.lands[stretches[0]!.id]?.light.cloud) this.clouds.now(stretches[0]!.id)
    if (!this.clouds.idle) this.clouds.work(1.5)
  }

  /** Dots per centimetre a drawing has to have so that nobody sees them, and no more: a phone has little room for pictures. */
  fine(id: string, cut: string): number {
    const size = this.sizes.get(`${id}/${cut}`)
    if (!size) return 0
    const { w, h, dpr } = this.stage
    const road = ridden(w, h)
    const pic = Math.min((h * (w > h * 1.1 ? 0.76 : 0.71) - HORIZON * road) / 4.4, w / 5)
    // At home you stand still and look, and there is a photograph to be taken.
    const least = id === this.stretches.at(-1)!.id ? 1.5 : 0.5
    return clamp((Math.max(size.far * pic, size.road * road) * dpr * 1.04) / 100, least, 2)
  }

  // Where we are -------------------------------------------------------------------------------

  /** What the middle of the page is looking at, in metres along the road. */
  get eye(): number {
    const { cam, w } = this.stage
    return cam.x + (w / 2 - cam.fx) / cam.scale
  }

  /** Pixels per picture metre. */
  get pic(): number {
    const { cam, w } = this.stage
    return Math.min((cam.fy - HORIZON * cam.scale) / 4.4, w / 5)
  }

  private index(x: number): number {
    const i = this.stretches.findIndex((s) => x < s.to)
    return i < 0 ? this.stretches.length - 1 : i
  }

  get here(): Stretch {
    return this.stretches[this.index(this.eye)]!
  }

  /** The place in view and its neighbours, the most urgent first. */
  around(ahead = 2): string[] {
    const i = this.index(this.eye)
    const out = [this.stretches[i]!.id]
    for (let k = 1; k <= ahead; k++) if (this.stretches[i + k]) out.push(this.stretches[i + k]!.id)
    if (i && this.eye - this.stretches[i]!.from < 14) out.push(this.stretches[i - 1]!.id)
    return out
  }

  /** You come to this place out of the dark: the one before it lies inside a mountain. */
  private dim(s: Stretch): boolean {
    const before = this.stretches[this.stretches.indexOf(s) - 1]
    return !!before && !!this.prints.lands[before.id]?.bare
  }

  /** Page pixels for a centimetre of the rock round the mouth of a cave. On a phone, where the page is high and narrow, it is a little larger. */
  private get gape(): number {
    const { cam, w, h } = this.stage
    return (cam.scale / 100) * (w > h ? 1 : 1.25)
  }

  /** On the way out of a mountain: where on the page the rim of its mouth stands, and the places on both sides of it. */
  private get mouth(): Mouth | undefined {
    const { stage: { cam, w }, eye, stretches, gape: k } = this
    const i = this.index(eye)
    for (const to of [stretches[i]!, stretches[i + 1]]) {
      if (!to || !this.dim(to) || !this.moments.has(to.id)) continue
      const x = w / 2 + (to.from + RIM - eye) * cam.scale
      if (x > -470 * k && x < w + 520 * k) return { x, k, from: stretches[stretches.indexOf(to) - 1]!, to }
    }
    return undefined
  }

  /** The light where we are. Where a place has not come yet it stays as it was. */
  private now(): Moment {
    const { eye, mouth } = this
    // It gets light when the bike comes out, not when the middle of the page does.
    if (mouth) return mixed(this.moments.get(mouth.from.id)!, this.moments.get(mouth.to.id)!, smooth(0.5 + (this.stage.cam.fx - mouth.x) / this.stage.cam.scale / 3.4))
    const i = this.index(eye)
    const s = this.stretches[i]!
    const own = this.moments.get(s.id) ?? this.light ?? [...this.moments.values()][0]!
    const { join } = this
    if (!join) return own
    const other = this.moments.get(this.stretches[join.to === s ? i - 1 : i + 1]!.id) ?? own
    return join.to === s ? mixed(other, own, smooth(join.t)) : mixed(own, other, smooth(join.t))
  }

  /** How hard it drizzles. */
  get rain(): number {
    const s = this.here
    const d = Math.min(1, Math.max(0, (this.eye - s.from) / 14))
    return (this.prints.lands[s.id]?.light.rain ?? 0) * d
  }

  get falling(): Land['light']['fall'] {
    return this.prints.lands[this.here.id]?.light.fall
  }

  /** The colours of the road. They change on the way from one place to the next, not from one picture to the next. */
  get tarmac(): typeof TAR & { verge?: () => void } {
    const { join, mouth } = this
    const of = (id?: string): typeof TAR => ({ ...TAR, ...(id && this.prints.lands[id]?.road) })
    if (mouth) {
      // The road lies in the dark as far as the rim of the cave and in daylight behind it. A brush does as well as a colour.
      const [dark, day, x] = [of(mouth.from.id), of(mouth.to.id), (mouth.to.from + RIM) * 100]
      const both = (key: keyof typeof TAR): string => {
        const brush = this.stage.g.createLinearGradient(x - 90, 0, x + 110, 0)
        brush.addColorStop(0, dark[key])
        brush.addColorStop(1, day[key])
        return brush as unknown as string
      }
      return { tar: both('tar'), edge: both('edge'), line: both('line') }
    }
    const i = this.index(this.eye)
    const verge = (): void => this.verge()
    if (!join) return { ...of(this.stretches[i]!.id), verge }
    const to = this.stretches.indexOf(join.to)
    const [a, b, t] = [of(this.stretches[to - 1]?.id), of(join.to.id), smooth(join.t)]
    return { tar: blend(a.tar, b.tar, t), edge: blend(a.edge, b.edge, t), line: blend(a.line, b.line, t), verge }
  }

  /** 1 where a place is in full view, 0 at its borders. */
  get clear(): number {
    return 1 - this.curtain()
  }

  /** How far we are through the join between two places: 0 to 1, the border itself at a half. Nothing where a place is clear. */
  private get join(): { t: number; to: Stretch } | undefined {
    const { eye, parted } = this
    const i = this.index(eye)
    const s = this.stretches[i]!
    if (i && eye - s.from < SEAM) return { t: 0.5 + ((eye - s.from) / SEAM / 2) * (1 - parted) + parted / 2, to: s }
    const next = this.stretches[i + 1]
    return next && s.to - eye < SEAM ? { t: (0.5 - (s.to - eye) / SEAM / 2) * (1 - parted), to: next } : undefined
  }

  /** Where we are between two places, in metres from the border, for the clouds that hide it. Whoever stops there has them move aside. */
  private get seam(): { d: number; to: Stretch } | undefined {
    const { eye, parted } = this
    const i = this.index(eye)
    const s = this.stretches[i]!
    const [past, ahead] = [i ? eye - s.from : GONE, s.to - eye]
    if (past < GONE) return { d: past + (GONE - past) * parted, to: s }
    const next = this.stretches[i + 1]
    return next && ahead < COMES ? { d: -ahead - (COMES - ahead) * parted, to: next } : undefined
  }

  /** 1 in the middle of the haze between two places, 0 where a place is clear. */
  private curtain(): number {
    const s = this.here
    const { join, seam } = this
    // Behind the clouds the haze may come later and go sooner: they hide how one place becomes the other.
    const byPlace = this.mouth ? 0 : seam && this.clouds.ready(seam.to.id) ? smooth((seam.d + 4.6) / 2.4) * (1 - smooth((seam.d - 0.9) / 1.1)) : join ? smooth(1.45 - Math.abs(join.t - 0.5) * 4.4) : 0
    // What is ready before we are there needs no haze to come out of.
    for (const id of [s.id, seam?.to.id]) if (id) this.prints.ready(id) ? this.seenSince.has(id) || this.seenSince.set(id, this.stage.time) : this.seenSince.delete(id)
    if (!this.prints.ready(s.id)) return 1
    const opening = s !== this.stretches[0] || this.stage.time > 1 ? 1 - smooth((this.stage.time - this.seenSince.get(s.id)!) / 0.7) : 0
    return Math.max(byPlace, opening)
  }

  /** What is going on in the place we are in. */
  get show(): Show | undefined {
    return this.prints.lands[this.here.id]?.show
  }

  /** How thick the cloud of a place is, if the road climbs out of one there. */
  private thick(s: Stretch): number {
    const c = this.prints.lands[s.id]?.light.cloud
    // Whoever stops in the middle of it is in luck: it opens for a moment.
    return c ? (1 - smooth(((this.eye - origin(s)) / metres(s) - c.thick) / (c.clear - c.thick))) * (1 - this.parted * 0.8) : 0
  }

  /** The cloud you are in. The first of it comes to meet you a few metres before its place begins. */
  private get cloud(): { s: Stretch; much: number } | undefined {
    const { here, eye } = this
    const much = this.thick(here)
    if (much > 0.01) return { s: here, much }
    const next = this.stretches[this.stretches.indexOf(here) + 1]
    const ahead = next && this.prints.lands[next.id]?.light.cloud ? smooth((eye - next.from + 4) / 4) : 0
    return next && ahead > 0.01 ? { s: next, much: ahead } : undefined
  }

  /** The three colours of a cloud, paler with every metre you climb. */
  private wool(s: Stretch): string[] {
    const { colours, bar, clear } = this.prints.lands[s.id]!.light.cloud!
    const up = Math.max(0, (this.eye - origin(s)) / metres(s) / clear)
    return colours.map((c) => blend(c, bar, Math.min(0.7, up * 0.85)))
  }

  /**
   * The sky behind the words at the top of the page: now, or in the place `id` once the clouds before it have opened. Inside a cloud it is
   * the cloud, and under a roof of leaves the leaves. Coming out of a cave it is the rock, which goes last where the words are.
   */
  air(id?: string): Air {
    const to = this.stretches.find((s) => s.id === id)
    const light = to ? this.moments.get(to.id) : this.light
    if (!light) return this.air()
    const at = to ?? this.here
    const lid = this.prints.lands[at.id]?.light.lid
    if (lid && (to || this.eye - at.from < lid.until)) return airOf(light.dark, rgb(lid.colour), rgb(lid.colour))
    const cloud = to ? this.prints.lands[to.id]?.light.cloud && { s: to, much: 1 } : this.cloud
    const behind = (at: number): Rgb => (cloud ? toward(seen(light, at), rgb(this.wool(cloud.s)[0]!), cloud.much) : seen(light, at))
    const { mouth } = this
    const words = behind(0.14)
    if (!to && mouth && mouth.x + 250 * mouth.k > 110 && brightness(words) > brightness(ROCK)) return airOf(1, ROCK, behind(0))
    return airOf(light.dark, words, behind(0))
  }

  // Painting -----------------------------------------------------------------------------------

  /** Sky, land and everything on it, as far as the edge of the road. */
  behind(fireworks: () => void): void {
    const { stage } = this
    const { g, w, h, cam } = stage
    this.wet = this.shines.filter((s) => s.foot !== undefined)
    this.shines = []
    this.light = this.now()
    const horizon = cam.fy - HORIZON * cam.scale
    const veil = (this.veil = this.curtain())
    const { mouth } = this

    stage.page()
    // On a whole dot, or the two halves of the haze lie over each other in a thin line.
    const low = Math.ceil(horizon * stage.dpr) / stage.dpr
    const paintSky = ({ sky, haze }: Moment): void => {
      const strength = g.globalAlpha
      const brush = g.createLinearGradient(0, 0, 0, horizon)
      sky.forEach((c, i) => brush.addColorStop(i / (sky.length - 1), css(c)))
      g.fillStyle = brush
      g.fillRect(0, 0, w, low)
      g.globalAlpha = strength * 0.5
      g.fillStyle = this.brushed
      g.fillRect(0, 0, w, low)
      g.globalAlpha = strength
      g.fillStyle = css(haze)
      g.fillRect(0, low, w, h - low)
    }
    const scene = (s: Stretch, light: Moment): void => {
      const land = this.prints.lands[s.id]
      paintSky(light)
      if (!land || veil > 0.995) return
      this.heavens(s, land, horizon, light.dark)
      this.flat(s, land, horizon, cam.fy + 4 * cam.scale)
      for (const p of this.far) if (p.land === s.id) this.prop(p)
      stage.page()
      g.globalAlpha = 1
    }
    if (!mouth) scene(this.here, this.light)
    else {
      // Out of the mountain: here still the dark, and behind the rim of the rock the wide day.
      scene(mouth.from, this.moments.get(mouth.from.id)!)
      this.outside(mouth, () => scene(mouth.to, this.moments.get(mouth.to.id)!))
    }
    if (veil > 0.005) {
      g.globalAlpha = veil
      paintSky(this.light)
      g.globalAlpha = 1
    }
    const { cloud } = this
    if (cloud) this.fog(cloud.s, cloud.much, false)
    this.bars(horizon)
    fireworks()
    // In a cloud you see the trees at the roadside through some more of it.
    let deep = !!cloud
    for (const p of this.side) {
      if (p.land === mouth?.to.id) continue
      if (deep && p.depth > 0.88) {
        stage.page()
        this.fog(cloud!.s, cloud!.much, false, NEAREST)
        deep = false
      }
      this.prop(p)
    }
    if (mouth) {
      this.outside(mouth, () => { for (const p of this.side) if (p.land === mouth.to.id) this.prop(p) })
      this.rocks(mouth)
    }
    stage.world()
  }

  /** What there is to see through the mouth of a cave. The edge of it is hidden in the rock. */
  private outside({ x, k }: Mouth, what: () => void): void {
    const { g, w, h } = this.stage
    this.stage.page()
    g.save()
    g.beginPath()
    for (const [a, b] of hidden((h + 40) / k)) g.lineTo(this.aside(x, 0.97) + a * k, b * k)
    g.lineTo(w + 40, h + 40)
    g.lineTo(w + 40, -40)
    g.clip()
    what()
    g.restore()
    this.stage.page()
  }

  /** The place on the page of something that goes by a little slower or faster than the road, and meets it in the middle of the page. */
  private aside(x: number, pace: number): number {
    const { w } = this.stage
    return w / 2 + (x - w / 2) * pace
  }

  /** The rock round the mouth of a cave, and before it the black of the rock that is nearer. */
  private rocks({ x, k }: Mouth): void {
    const { g, h } = this.stage
    const { clouds } = this
    this.stage.page()
    g.globalAlpha = 1
    // Whatever light there is in the cave goes out little by little behind the black. As long as the rock is not printed there is only this.
    const [dusk, right] = this.dusk(x, k)
    g.fillStyle = dusk
    g.fillRect(right - 460 * k, 0, clouds.ready('mouth') ? 460 * k + 1 : this.aside(x, 0.97) - 20 * k - right + 460 * k, h)
    if (!clouds.ready('mouth')) return
    const lengths = Math.ceil((h / k - HOOKS.wall[1]) / HOOKS.next)
    for (const [first, more, top, pace] of [['wall', 'wall2', 'lip', 0.97], ['deep', 'deep', 'dark', 1.03]] as const)
      for (let i = lengths; i >= 0; i--) {
        const piece = i > 1 ? more : i ? first : top
        const s = clouds.get('mouth', piece) ?? clouds.get('mouth', first)!
        this.lay(s, this.aside(x, pace) + HOOKS[piece][0] * k, (HOOKS[piece][1] + Math.max(0, i - 1) * HOOKS.next) * k, k)
      }
    // Far out on a very wide page the black is so far ahead of the wall that the end of the wall looks out behind it.
    const end = this.aside(x, 0.97) - 244 * k
    g.fillStyle = BLACK
    g.fillRect(end, 0, Math.max(0, right + 4 * k - end), h)
  }

  /** From the twilight in the cave to the black of the rock at its mouth, and where that is reached. */
  private dusk(x: number, k: number): readonly [brush: CanvasGradient, right: number] {
    const right = this.aside(x, 1.03) - 294 * k
    const brush = this.stage.g.createLinearGradient(right - 460 * k, 0, right, 0)
    for (const [at, a] of [[0, '00'], [0.18, '1c'], [0.36, '5e'], [0.54, 'a8'], [0.7, 'dc'], [0.84, 'f6'], [1, 'ff']] as const) brush.addColorStop(at, BLACK + a)
    return [brush, right]
  }

  /** The inside of a cloud: three colours, brighter with every metre you climb, and heads of it in slow layers that sink past you. */
  private fog(s: Stretch, much: number, below: boolean, layers = LAYERS): void {
    const { stage, eye } = this
    const { g, w, h, cam, time } = stage
    const c = this.prints.lands[s.id]!.light.cloud!
    const up = Math.max(0, (eye - origin(s)) / metres(s) / c.clear)
    // The road goes up and down between the two halves of the page. What lies wholly in the other half is not painted twice.
    const [top, foot] = below ? [cam.fy - 2.4 * cam.scale, h] : [0, Math.min(h, cam.fy + 2.4 * cam.scale)]
    if (layers !== NEAREST) {
      const brush = g.createLinearGradient(0, 0, 0, cam.fy * 1.25)
      this.wool(s).forEach((colour, i) => brush.addColorStop(i / 2, colour))
      g.globalAlpha = much
      g.fillStyle = brush
      g.fillRect(0, top, w, foot - top)
      g.globalAlpha = much * 0.5
      g.fillStyle = this.brushed
      g.fillRect(0, top, w, foot - top)
    }
    if (this.clouds.ready(s.id))
      for (const [i, { size, much: strength, pace: slow, sinks, banks }] of layers.entries()) {
        const k = size * this.fluff
        const step = BANKS.broad.w * k * 0.86
        const tall = h + BANKS.high.h * k * 1.2
        // Two rows of each, half a page apart.
        for (let row = 0; row < 2; row++) {
          const y = ((((i * 0.31 + row * 0.5 + up * sinks) % 1) + 1) % 1) * tall
          const at = eye * slow * cam.scale + time * (3 + i * 3) + row * step * 0.45 + i * 97
          if (y < top - 30 * k || y - BANKS.high.h * k > foot + 30 * k) continue
          g.globalAlpha = much * strength
          for (let n = Math.floor((at - step) / step); n * step - at < w + step; n++) {
            const b = this.bank(s.id, banks[(((n + row) % banks.length) + banks.length) % banks.length]!)
            if (b) this.lay(b, n * step - at, y + (hash(n * 3.1 + row * 9 + i * 31) - 0.5) * 60 * k, k)
          }
        }
      }
    g.globalAlpha = 1
  }

  /** Page pixels for a centimetre of cloud. */
  private get fluff(): number {
    const { cam, w } = this.stage
    const sky = Math.max(1, cam.fy - HORIZON * cam.scale)
    return Math.max(Math.sqrt(w * sky) / 700, sky / 500)
  }

  /** A printed bank of cloud: combed by the brush like the sky behind it, and its foot dissolved into the air. */
  private bank(id: string, cut: Bank): Sprite | undefined {
    const s = this.clouds.get(id, cut)
    if (!s || this.combed.has(s)) return s
    this.combed.add(s)
    const q = s.image.getContext('2d')!
    const wide = s.image.width / s.px
    q.setTransform(s.px, 0, 0, s.px, s.ox * s.px, s.oy * s.px)
    q.globalCompositeOperation = 'source-atop'
    q.globalAlpha = 0.42
    const rows = q.createPattern(streakTile(), 'repeat')!
    rows.setTransform(new DOMMatrix().scale(1.5 / s.px))
    q.fillStyle = rows
    q.fillRect(-wide, -s.oy, wide * 2, s.oy + 60)
    q.globalAlpha = 1
    q.globalCompositeOperation = 'destination-out'
    const air = q.createLinearGradient(0, -44, 0, 2)
    for (const [at, a] of [[0, 0], [0.3, 0.1], [0.7, 0.7], [1, 1]] as const) air.addColorStop(at, `rgb(0 0 0 / ${a})`)
    q.fillStyle = air
    q.fillRect(-wide, -44, wide * 2, 120)
    return s
  }

  /** Where on the page the hero of a place will stand once it is in view, in parts of the page. */
  private heart(s: Stretch): number {
    const { stage, pic } = this
    const { cam, w } = stage
    let [high, x] = [0, 0.72]
    for (const p of this.far) {
      if (p.land !== s.id || !p.cut || (p.look.across ?? 0) < 0.1) continue
      const top = (p.look.up ?? 0) + (this.prints.lands[s.id]!.cuts[p.cut]!.h * (p.look.size ?? 1)) / 100
      const at = 0.5 + p.look.across! + ((p.look.dx ?? 0) * pic + (p.at - s.from - 3.5) * p.depth * cam.scale) / w
      if (top > high && at > 0.4 && at < 0.95) [high, x] = [top, at]
    }
    return x
  }

  /**
   * Two places meet behind banks of cloud in the colours of the one to come. They roll in from the right, the near ones faster, and hide
   * everything for a moment. Then they part like a curtain, the low ones last, and there it is, between two heads of cloud.
   */
  private bars(horizon: number): void {
    const { seam, stage, fluff } = this
    if (!seam || this.dim(seam.to) || !this.clouds.ready(seam.to.id)) return
    const { g, w, cam } = stage
    const { d, to } = seam
    const heart = this.heart(to)
    // The words at the top of the page stay free. On a phone they reach further down.
    const first = horizon * (w > horizon * 1.5 ? 0.2 : 0.29) + BANKS.high.h * ROWS[0]!.size * fluff
    // Into a cloud nobody sees it part: it closes round you.
    const inside = !!this.prints.lands[to.id]!.light.cloud
    ROWS.forEach(({ size, when: [comes, shut, parts, gone], drift, off, left, right }, i) => {
      const k = size * fluff
      const away = 1 - smooth((d - comes) / (shut - comes))
      // Quick at first, like a curtain when somebody pulls it, and then they linger at the sides.
      const open = 1 - (1 - clamp((d - parts) / (gone - parts), 0, 1)) ** 2.2
      const gap = (heart + off - d * drift) * w
      const foot = first + ((cam.fy - first) * i) / (ROWS.length - 1)
      const row: [s: Sprite, x: number, y: number][] = []
      // How far it reaches to the left while it is closed: that much it has to come.
      let far = 0
      for (const [way, cuts] of [[-1, left], [1, right]] as const) {
        const reach = way < 0 ? gap : w - gap
        // The banks run out low at their ends. So the two in the middle lie well over each other.
        const lap = BANKS[cuts[0]!].w * k * 0.2
        for (let n = 0, edge = -lap; edge < reach + 0.05 * w && n < 6; n++) {
          const s = this.bank(to.id, cuts[n % cuts.length]!)
          if (!s) break
          const long = (s.image.width / s.px) * k
          const x = gap + way * (edge + long / 2)
          far = Math.max(far, long / 2 - x)
          edge += long * 0.76
          // Not all of them on one shelf, and the near ones sink a little as they go.
          row.push([s, x + (this.calm || inside ? 0 : way * open * (reach + lap + 9)), foot + ((hash(i * 7 + n * 3 + way) - 0.5) * 44 + open * i * 22) * k])
        }
      }
      if (this.calm || inside) g.globalAlpha = (this.calm ? 1 - away : 1) * (1 - open)
      for (const [s, x, y] of row) this.lay(s, x + (this.calm ? 0 : away * (w + far)), y, k)
      g.globalAlpha = 1
    })
  }

  /** One drawing on the page, if it is on it. */
  private lay(s: Sprite, x: number, y: number, k: number): void {
    const { g, w } = this.stage
    const [wide, high] = [(s.image.width / s.px) * k, (s.image.height / s.px) * k]
    if (x + wide / 2 > 0 && x - wide / 2 < w) g.drawImage(s.image, x - s.ox * k, y - s.oy * k, wide, high)
  }

  private heavens(s: Stretch, land: Land, horizon: number, dark: number): void {
    const { g, w, time, cam } = this.stage
    if (dark > 0.45) {
      g.fillStyle = C.white
      for (let i = 0; i < 80; i++) {
        const x = (((hash(i) * 1.2 - cam.x * 0.0006) % 1) + 1) % 1
        const size = 1 + hash(i + 200) * 1.8
        g.globalAlpha = (dark - 0.4) * (0.6 + 0.4 * Math.sin(time * (0.6 + hash(i + 50)) + i))
        g.fillRect(x * w, hash(i + 100) * horizon * 0.8, size, size)
      }
      g.globalAlpha = 1
    }
    const { sun, moon } = land.light
    if (moon) {
      // Lying on its back like a boat, the thin side toward the sun that is about to rise.
      const [x, y, r] = [moon.x * w, moon.y * horizon, (moon.r * this.pic) / 100]
      g.save()
      g.translate(x, y)
      g.rotate(2.2)
      g.fillStyle = '#fffbe8'
      g.beginPath()
      g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2)
      g.ellipse(0, 0, r * (1 - moon.lit * 2), r, 0, Math.PI / 2, -Math.PI / 2, true)
      g.fill()
      g.restore()
    }
    if (!sun) return
    const r = (sun.r * this.pic) / 100
    const [x, y] = [sun.x * w, (sun.y - (sun.climbs ?? 0) * clamp((this.eye - origin(s)) / metres(s), 0, 1)) * horizon]
    if (sun.glow) {
      const light = g.createRadialGradient(x, y, r * 0.6, x, y, r * 6)
      light.addColorStop(0, sun.glow)
      light.addColorStop(1, sun.glow.slice(0, 7) + '00')
      g.fillStyle = light
      g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12)
    }
    if (sun.ring) {
      g.fillStyle = sun.ring
      g.beginPath()
      g.arc(x, y, r * 1.55, 0, TAU)
      g.fill()
    }
    g.fillStyle = sun.colour
    g.beginPath()
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TAU
      const k = r + Math.sin(i * 1.9) * r * 0.012
      g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
    }
    g.fill()
  }

  private field(s: Stretch, top: number, foot: number, drop = 0): Field {
    const { eye, stage } = this
    const { g, w, cam, time } = stage
    const { scale, fy } = cam
    return {
      g, w, top, foot, time, dark: this.light.dark, long: metres(s), at: eye - origin(s),
      x: (at, depth) => w / 2 + (origin(s) + at - eye) * pace(depth) * scale,
      y: (depth) => fy - HORIZON * scale * (1 - depth) + drop,
      m: (depth) => pace(depth) * scale,
    }
  }

  /** Light on water: a ladder of short cuts that never lie quite still. */
  private ladder(x: number, from: number, to: number, wide: number, colour: string, strength: number, seed: number): void {
    const { g, time } = this.stage
    if (to - from < 4) return
    const fade = g.createLinearGradient(0, from, 0, to)
    const c = colour.slice(0, 7)
    const a = (v: number): string => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')
    fade.addColorStop(0, c + a(strength))
    fade.addColorStop(1, c + a(strength * 0.12))
    g.fillStyle = fade
    g.beginPath()
    let y = from + 2
    for (let i = 0; y < to && i < 46; i++) {
      const t = (y - from) / (to - from)
      const h = 1.5 + t * 2.9
      const half = wide * (0.5 + t * 1.1) * (0.45 + hash(seed + i * 1.7) * 0.8)
      const mid = x + (hash(seed + i * 2.3 + 9) - 0.5) * wide * (0.3 + t) + Math.sin(time * 1.7 + i * 1.3 + seed) * wide * 0.16
      g.moveTo(mid - half, y)
      g.quadraticCurveTo(mid, y - h, mid + half, y)
      g.quadraticCurveTo(mid, y + h, mid - half, y)
      y += 4 + t * 8 + hash(seed + i * 3.1 + 4) * 3
    }
    g.fill()
  }

  /** Lamps, sun and moon on a stretch of water. Far lamps begin where they stand, all of them at the near bank for the water in front. */
  private glitter(land: Pick<Land, 'light'>, strength: number, from: number, to: number, own: boolean): void {
    const { stage, light } = this
    const { w, cam } = stage
    const { sun, moon } = land.light
    const horizon = cam.fy - HORIZON * cam.scale
    if (sun && sun.y * horizon + (sun.r * this.pic) / 100 > horizon * 0.55) this.ladder(sun.x * w, from, to, (sun.r * this.pic) / 125, sun.glow ?? sun.colour, strength * (own ? 0.95 : 0.6), 3)
    if (moon && light.dark > 0.2) this.ladder(moon.x * w, from, to, 5, '#fffbe8', strength * 0.4, 8)
    if (light.dark < 0.1) return
    // Where there are too many of them, always the same ones.
    const low = from + (to - from) * 0.3
    const [left, right] = this.sides(this.here, low)
    const some = this.wet.length > LADDERS ? [...this.wet].sort((a, b) => hash(a.id!) - hash(b.id!)).slice(0, LADDERS) : this.wet
    for (const s of some) {
      const top = own ? Math.max(from, s.foot!) : from
      const wide = clamp(s.r * 0.12, 4, 17)
      this.ladder(s.x, top, to, wide, s.colour, strength * light.dark * clamp(s.strength * 1.1, 0.3, 1), hash(s.id!) * 90)
      // The light on the water ends where the water ends.
      const inside = clamp(Math.min(s.x - left, right - s.x) / (wide * 3.4), 0, 1)
      if (!own && inside) this.shines.push({ x: s.x, y: low, r: wide * 3.4, tall: (to - from) * 0.55, strength: 0.42 * strength * s.strength * inside, colour: s.colour })
    }
  }

  /** Level ground or water between two heights on the page. */
  private flat(s: Stretch, land: Land, top: number, base: number): void {
    const f = land.plain
    const { g, w, cam } = this.stage
    const brush = g.createLinearGradient(0, top, 0, cam.fy)
    for (const [at, c] of f.wash) brush.addColorStop(at, c)
    g.fillStyle = brush
    g.fillRect(0, top, w, base - top)
    g.globalAlpha = 0.45
    g.fillStyle = this.brushed
    g.fillRect(0, top, w, base - top)
    g.globalAlpha = 1
    if (f.paint) {
      g.save()
      f.paint(this.field(s, top, cam.fy))
      g.restore()
    }
    const { eye } = this
    const k = cam.scale / 100
    // Rows of marks lie closer together and move more slowly toward the horizon.
    for (let row = 0; row < 7; row++) {
      const d = 0.12 + row * 0.14
      this.marks(f, d, 0.4 + d * 0.75, row, (x) => w / 2 + (x - eye) * d * cam.scale, () => cam.fy - HORIZON * cam.scale * (1 - d), k)
    }
    if (f.glitter) this.glitter(land, f.glitter, top, cam.fy, true)
  }

  /** One row of the carver's marks. `size` is 1 at the roadside. */
  private marks(f: Flat, d: number, size: number, row: number, X: (at: number) => number, Y: (at: number) => number, k: number): void {
    if (f.marks === 'none') return
    const { g, w, time } = this.stage
    const { gap, wide, gaps = 0.2, rough = 0, solid, draw } = MARKS[f.marks]
    const step = (gap * (0.45 + size * 0.55)) / d
    const reach = w / 2 / (d * this.stage.cam.scale) + 1
    const from = Math.floor((this.eye - reach) / step)
    const to = Math.ceil((this.eye + reach) / step)
    g.lineCap = 'round'
    for (const [colour, mine] of f.shine ? [[f.ink, 0], [f.shine, 1]] as const : [[f.ink, -1]] as const) {
      g.strokeStyle = g.fillStyle = colour
      g.lineWidth = wide * k * (0.55 + size * 0.5)
      g.beginPath()
      for (let n = from; n <= to; n++) {
        const pick = hash(n * 3.7 + row * 57)
        if (mine >= 0 && (pick < 0.34 ? 1 : 0) !== mine) continue
        // A carver leaves gaps.
        if (hash(n * 1.3 + row * 91) < gaps) continue
        const at = (n + (hash(n + row * 57) - 0.5) * 0.95) * step
        const x = X(at)
        if (x < -60 || x > w + 60) continue
        draw(g, x, Y(at) + (hash(n * 2.9 + row * 13) - 0.5) * rough * size * k, size * k * (0.62 + pick * 0.7), time, n + row)
      }
      if (solid) g.fill()
      else g.stroke()
    }
  }

  /** What there is of a place that has not come yet. */
  private get mist(): Pick<Land, 'light' | 'bank' | 'near'> {
    // Whoever mixes a colour with this one reads it digit by digit.
    const haze = `#${this.light.haze.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
    const flat: Flat = { wash: [[0, haze], [1, haze]], marks: 'none', ink: haze }
    return { light: { sky: [[0, haze]], haze, tint: '#ffffff', dark: 0 }, bank: { ...flat, deep: 26, line: 'none' }, near: flat }
  }

  /** The strip the road is built on, and the land or water on the near side of it. */
  ground(road: Ground): void {
    const { stage } = this
    const { g, cam, w, h } = stage
    const [left, right] = stage.span(0.5)
    const { points } = road
    const start = points[0]![0]
    const step = points[1]![0] - start
    const at = (x: number): number => clamp(Math.round((x - start) / step), 0, points.length - 1)
    const k = cam.scale / 100
    const { mouth } = this
    stage.page()
    const line = (from: number, to: number, deep: number): void => {
      for (let i = at(from); i <= at(to); i++) g.lineTo(cam.fx + (points[i]![0] - cam.x) * cam.scale, cam.fy - (points[i]![1] - cam.y) * cam.scale + deep * k)
    }
    const Y = (x: number): number => cam.fy - (road.bed(clamp(x, start, points.at(-1)![0])) - cam.y) * cam.scale
    for (const s of this.stretches) {
      if (s.to < left - 3 || s.from > right + 3) continue
      const land = this.prints.lands[s.id] ?? this.mist
      const [from, to] = [Math.max(s.from, left - 1), Math.min(s.to, right + 1)]
      const { bank, near } = land
      g.save()
      this.sheet(s)
      // Water keeps its level: as low as the lowest part of the road in sight needs it.
      const deep = 14 + bank.deep
      let shore = cam.fy + deep * k
      if (near.level) {
        shore = -Infinity
        for (let i = at(Math.max(from, left)); i <= at(Math.min(to, right)); i++) shore = Math.max(shore, cam.fy - (points[i]![1] - cam.y) * cam.scale + deep * k)
        if (shore === -Infinity) shore = cam.fy + deep * k
      }
      const drop = shore - cam.fy - deep * k
      this.drops.set(s.id, drop)
      const layer = (f: Flat, deep: number, foot: number, level?: number): void => {
        g.beginPath()
        if (level === undefined) line(left - 1, right + 1, deep)
        else {
          g.moveTo(-40, level)
          g.lineTo(w + 40, level)
        }
        g.lineTo(w + 40, h + 10)
        g.lineTo(-40, h + 10)
        g.closePath()
        const brush = g.createLinearGradient(0, level ?? cam.fy + deep * k, 0, foot)
        for (const [q, c] of f.wash) brush.addColorStop(q, c)
        g.fillStyle = brush
        g.fill()
        g.globalAlpha = 0.3
        g.fillStyle = this.grain
        g.fill()
        g.globalAlpha = 0.45
        g.fillStyle = this.brushed
        g.fill()
        g.globalAlpha = 1
      }
      layer(bank, 14, cam.fy + (14 + bank.deep) * k)
      if (bank.paint) {
        g.save()
        g.clip()
        bank.paint(this.field(s, cam.fy + 14 * k, shore))
        g.restore()
      }
      layer(near, deep, Math.max(h, cam.fy + 330 * k), near.level ? shore : undefined)
      const { eye } = this
      if (near.paint || near.mirror || near.glitter) {
        g.save()
        g.clip()
        // Water shows what there is to see above it, and no more.
        const shown = s.id === this.here.id || s === mouth?.from || s === mouth?.to ? 1 - this.veil : 0
        if (near.mirror && shown > 0.01) for (const p of this.far) if (p.land === s.id && p.cut && p.depth < 0.6) this.prop(p, { shore, strength: near.mirror * shown })
        stage.page()
        g.globalAlpha = 1
        near.paint?.(this.field(s, shore, h, drop))
        if (near.glitter && shown > 0.01) this.glitter(land, near.glitter * shown, shore, h, false)
        g.restore()
        stage.page()
      }
      const rows = (f: Flat, deep: number, end: number, level = false): void => {
        for (let row = 0; row < 16; row++) {
          const y = deep + 16 + row * (22 + row * 5)
          if (y > end || cam.fy + y * k > h + 30 + cam.scale * 3) break
          const d = 1 + Math.max(0, y - 40) / 420
          const px = (a: number): number => w / 2 + (a - eye) * d * cam.scale
          this.marks(f, d, 0.95 + y / 520, row + 20, px, (a) => (level ? cam.fy + drop : Y(eye + (px(a) - w / 2) / cam.scale)) + y * k, k)
        }
      }
      rows(bank, 14, deep - 4)
      rows(near, deep, 1400, near.level)
      g.strokeStyle = bank.line ?? C.black
      g.lineWidth = 2 * k
      if (bank.deep && bank.line !== 'none') {
        g.beginPath()
        if (near.level) {
          g.moveTo(-10, shore)
          g.lineTo(w + 10, shore)
        } else line(left - 1, right + 1, deep)
        g.stroke()
      }
      for (const z of road.hazards ?? []) if (z.kind === 'planks' && z.x > Math.max(s.from, left - 9) && z.x < Math.min(s.to, right + 9)) this.stream(z.x, Y(z.x), shore, s, land)
      for (const e of this.exits) if (e.x > Math.max(s.from, left - 9) && e.x < Math.min(s.to, right + 9)) this.exit(e, Y(e.x), bank.line)
      const much = this.thick(s)
      if (much > 0.01) {
        // Down there is cloud as well. The verge of the road goes into it little by little.
        const edge = 12 + bank.deep
        g.strokeStyle = this.prints.lands[s.id]!.light.cloud!.colours[2]
        g.lineWidth = bank.deep * k * 0.7
        g.lineCap = 'butt'
        for (const [dy, a] of [[0.35, 0.3], [0.62, 0.45], [0.85, 0.6]] as const) {
          g.globalAlpha = a * much
          g.beginPath()
          line(left - 1, right + 1, 14 + bank.deep * dy)
          g.stroke()
        }
        g.globalAlpha = 1
        g.beginPath()
        line(left - 1, right + 1, edge)
        g.lineTo(w + 40, h + 10)
        g.lineTo(-40, h + 10)
        g.clip()
        this.fog(s, much, true)
        this.fog(s, much, true, NEAREST)
      }
      g.restore()
    }
    stage.world()
  }

  /**
   * Below the road at the mouth of a cave. Outside, the mountain throws its shade on the first of the grass, in the same steps as the rock is
   * printed in. Inside, the water sees no more than you do, and a little of the day falls in.
   */
  private shade({ x, k, from, to }: Mouth, s: Stretch): void {
    const { g, w, h, cam } = this.stage
    const { eye } = this
    if (s !== from && s !== to) return
    this.stage.page()
    g.save()
    g.globalAlpha = 1
    g.beginPath()
    for (let px = -40; px <= w + 40; px += 14) g.lineTo(px, cam.fy - (this.level(eye + (px - w / 2) / cam.scale) - cam.y - 0.15) * cam.scale)
    g.lineTo(w + 40, h + 10)
    g.lineTo(-40, h + 10)
    g.clip()
    if (s === from) {
      const torn = this.sides(to, cam.fy)[0]
      const day = g.createLinearGradient(torn, 0, torn - 2.4 * cam.scale, 0)
      for (const [at, a] of [[0, 0.3], [0.35, 0.18], [1, 0]] as const) day.addColorStop(at, `rgb(112 164 134 / ${a})`)
      for (const brush of [this.dusk(x, k)[0], day]) {
        g.fillStyle = brush
        g.fillRect(-9, 0, w + 18, h)
      }
    } else for (const [i, far] of [0.42, 0.95, 1.6].entries()) {
      g.beginPath()
      g.moveTo(-40, -10)
      for (let y = cam.fy - 2 * cam.scale; y < h + 12; y += 8) {
        const deep = (y - cam.fy) / cam.scale
        g.lineTo(this.sides(to, y)[0] + (far * (1 + deep * 0.16) + Math.sin(deep * 3.1 + i * 2) * 0.1 + Math.sin(deep * 7.7 + i) * 0.045) * cam.scale, y)
      }
      g.lineTo(-40, h + 12)
      g.fillStyle = `rgb(9 32 27 / ${[0.62, 0.46, 0.3][i]})`
      g.fill()
    }
    g.restore()
  }

  /** From where to where a place's own sheet reaches at this height of the page: below the road one is pasted over the last along a slant. */
  private sides(s: Stretch, y: number): readonly [number, number] {
    const { cam, w, h } = this.stage
    const slant = (h - cam.fy) * 0.5
    const edge = (x: number): number => {
      const at = cam.fx + (x - cam.x) * cam.scale + 6
      return at < -40 || at - slant > w + 40 ? (x < this.eye ? -40 : w + 40) : at - (slant * y) / h
    }
    return [edge(s.from), edge(s.to)]
  }

  /** What follows is only drawn on this place's own sheet. */
  private sheet(s: Stretch): void {
    const { g, h } = this.stage
    const [[a, c], [b, d]] = [this.sides(s, 0), this.sides(s, h)]
    g.beginPath()
    g.moveTo(a, 0)
    g.lineTo(c, 0)
    g.lineTo(d, h)
    g.lineTo(b, h)
    g.clip()
  }

  /**
   * The road goes over water on planks. Where there is water beside the road anyway it comes in under them, and elsewhere a stream runs
   * toward the eye, wider and wider, with the sky in it. Whoever rides over it rides along down there as well, upside down.
   */
  private stream(at: number, deck: number, shore: number, s: Stretch, land: Pick<Land, 'light' | 'bank' | 'near'>): void {
    const { stage, eye, light } = this
    const { g, cam, w, h, time } = stage
    const k = cam.scale / 100
    const { bank, near } = land
    const open = near.level === true && near.mirror !== undefined
    const night = light.dark > 0.4
    const { shade, grass, lit } = POOL[s.id] ?? { shade: C.dark, grass: bank.ink, lit: bank.shine ?? bank.ink }
    // The far bank, the height at which the posts stand in the water and everything is folded over, and the end of what is drawn here.
    const [top, level, foot] = [deck + 10 * k, deck + STANDS * k, open ? shore : h + 8]
    /** The edge of the bank, and `less` further in the edge of the water. At its top the bank has a round shoulder, and at a river a round corner. */
    const side = (y: number, way: -1 | 1, less: number): number => {
      const deep = (y - deck) / k
      const round = 1 - clamp((deep - 8) / 60, 0, 1)
      const corner = open ? clamp((y - shore + 40 * k) / (40 * k), 0, 1) : 0
      const wide = 3.45 - less - round * round * 0.7 + (1 - Math.sqrt(1 - corner * corner)) * 0.55 + Math.sin(deep / 47 + way + at) * 0.13 + Math.sin(deep / 15 + way * 2 + at) * 0.035
      return w / 2 + (at - eye + way * wide + Math.sin(deep / 130) * 0.5) * pace(1 + deep / (HORIZON * 100)) * cam.scale
    }
    const edge = (from: number, way: -1 | 1, less: number, back = false): void => {
      const n = Math.max(2, Math.ceil((foot - from) / 5))
      for (let i = 0; i <= n; i++) {
        const y = from + ((back ? n - i : i) / n) * (foot - from)
        g.lineTo(side(y, way, less), y)
      }
    }
    /** `beyond`: so far it reaches into the river, and there it is as wide as it was, or as the river. */
    const shape = (from: number, less: number, beyond = 0, wide = false): void => {
      g.beginPath()
      edge(from, -1, less)
      const [a, b] = wide ? [-40, w + 40] : [side(foot, -1, less), side(foot, 1, less)]
      if (beyond) for (const [x, y] of [[a, foot], [a, foot + beyond], [b, foot + beyond], [b, foot]] as const) g.lineTo(x, y)
      edge(from, 1, less, true)
      g.closePath()
    }
    const print = (brush: string | CanvasGradient, much = 0.45): void => {
      g.fillStyle = brush
      g.fill()
      g.globalAlpha = 0.3
      g.fillStyle = this.grain
      g.fill()
      g.globalAlpha = much
      g.fillStyle = this.brushed
      g.fill()
      g.globalAlpha = 1
    }
    // The bank, where it has been washed out: darker the nearer it is to the water.
    const [sod, soil] = [bank.wash[0]![1], bank.wash.at(-1)![1]]
    const earth = g.createLinearGradient(0, top, 0, Math.min(foot, top + 230 * k))
    earth.addColorStop(0, blend(soil, C.dark, 0.5))
    earth.addColorStop(1, blend(blend(sod, soil, 0.6), C.dark, 0.26))
    shape(top, 0)
    print(earth)
    // The water itself: the sky, as low as it is over the far bank. Beside a river it has the river's colours, and runs out into it without an edge.
    const begins = open ? top : deck + 38 * k
    const runs = open ? 46 * k : 0
    const body = g.createLinearGradient(0, begins, 0, foot + runs)
    if (open) {
      const c = near.wash[0]![1]
      const [sure, gone] = [(foot + 3 * k - begins) / (foot + runs - begins), 1]
      body.addColorStop(0, blend(c, shade, 0.3))
      body.addColorStop(sure, c.slice(0, 7))
      body.addColorStop(gone, `${c.slice(0, 7)}00`)
    } else {
      body.addColorStop(0, css(light.sky[8]!))
      body.addColorStop(0.45, css(light.sky[6]!))
      body.addColorStop(1, css(light.sky[3]!))
    }
    shape(begins, 0.42, runs)
    g.fillStyle = body
    g.fill()
    shape(begins, 0.42)
    print('rgb(0 0 0 / 0)', 0.5)
    g.save()
    shape(begins, 0.42, open ? h : 0, true)
    g.clip()
    // It lies in the shade of the bridge, which is softer where the bridge is further away. Out on the river there is none.
    const ends = open ? foot : level + 46 * k
    const dim = g.createLinearGradient(0, begins, 0, ends)
    for (const [q, a] of [[0, 'd0'], [0.3, '90'], [0.62, '58'], [1, '00']] as const) dim.addColorStop(q, shade + a)
    g.fillStyle = dim
    g.fillRect(0, begins, w, ends - begins)
    this.reflect(at, level, night)
    this.brushwork(at, begins + 8 * k, open ? shore + 40 * k : foot, (y, way) => side(y, way, 0.5), blend(open ? near.wash[0]![1].slice(0, 7) : css(light.sky[4]!), shade, 0.62), land.light.fall?.colours)
    g.restore()
    // The edge of the turf, with grass hanging over it, and a line along the water.
    g.lineCap = g.lineJoin = 'round'
    for (const [less, colour, wide, a] of [[0, bank.line && bank.line !== 'none' ? bank.line : C.black, 1.8, 1], [0.42, night ? lit : '#fff6e0', 1.5, 0.5]] as const)
      for (const way of [-1, 1] as const) {
        g.strokeStyle = colour
        g.lineWidth = wide * k
        g.globalAlpha = a
        g.beginPath()
        edge(less ? begins : top, way, less)
        g.stroke()
      }
    g.globalAlpha = 1
    for (const [mine, colour] of [[0, grass], [1, lit]] as const) {
      g.strokeStyle = colour
      g.lineWidth = 2.1 * k
      g.beginPath()
      for (const way of [-1, 1] as const)
        for (let deep = 16, i = 0; deck + deep * k < foot - 4 * k; deep += 5 + hash(i * 3.3 + way + at) * 7, i++) {
          if ((hash(i * 7.1 + way + at) < 0.36 ? 1 : 0) !== mine) continue
          const y = deck + deep * k
          const x = side(y, way, 0) + way * 3 * k
          const [out, down] = [(7 + hash(i + 20) * 11) * k * -way, (4 + hash(i * 5.7) * 9) * k]
          g.moveTo(x, y - 2 * k)
          g.quadraticCurveTo(x + out * 0.7, y - 4 * k, x + out, y + down)
        }
      g.stroke()
    }
    const tuft = this.clouds.get(`edge-${s.id}`, 'reeds')
    if (!tuft) return
    // The nearer, the larger. None of them where it would hide a post. At a river they stand at its corners.
    const stands = open
      ? [[(shore - deck) / k - 2, -1, -0.1, 0.92], [(shore - deck) / k - 3, 1, 0.12, 0.84], [(shore - deck) / k + 5, 1, 0.62, 0.66], [(shore - deck) / k + 4, -1, -0.74, 0.6]] as const
      : [[62, 1, 0.1, 0.62], [70, -1, -0.14, 0.7], [128, -1, 0.02, 0.94], [150, 1, 0.12, 0.86], [236, 1, -0.02, 1.15], [292, -1, -0.1, 1.2], [372, 1, 0.1, 1.3]] as const
    for (const [deep, way, dx, size] of stands) {
      const y = deck + deep * k
      if (y > h + 60 * k) continue
      g.save()
      g.translate(side(Math.min(y, foot), way, 0.42) + dx * cam.scale, y)
      g.rotate(Math.sin(time * 0.9 + deep + at) * 0.02)
      g.scale(way * size * k, size * k)
      g.save()
      g.globalAlpha = 0.24
      g.scale(1, -0.5)
      this.stamp(tuft)
      g.restore()
      this.stamp(tuft)
      g.restore()
    }
  }

  /** The bridge and everybody on it, as they were a moment ago, upside down: in strips that are never quite still, and with more and more water between them. */
  private reflect(at: number, level: number, night: boolean): void {
    const { stage, eye } = this
    const { g, cam, w, h, dpr, time } = stage
    const { sheet } = bridge
    if (!sheet || bridge.at !== at || Math.abs(time - bridge.time) > 0.5) return
    const [wide, high] = [bridge.wide * cam.scale, bridge.high * cam.scale]
    const deep = Math.min(high * FOLD, h - level)
    if (deep < 4) return
    const [cw, ch] = [sheet.width, sheet.height]
    // One turn over for all of them: from here on everything counts from the upper edge of what was seen, and its foot lies at `level`.
    g.setTransform(dpr, 0, 0, -FOLD * dpr, (w / 2 + (at - eye) * cam.scale - wide / 2) * dpr, (level + high * FOLD) * dpr)
    for (let i = 0, y = 0; y < deep; i++) {
      const t = y / deep
      const thick = 2.8 + hash(i * 2.9) * 4.4
      const [a, b] = [high - (y + thick) / FOLD, (thick + 0.4) / FOLD]
      y += thick + (hash(i * 4.7) < 0.3 ? 0.6 + t * 1.6 : 0)
      if (a < 0) break
      g.globalAlpha = (night ? 0.8 : 0.52) * (1 - t * 0.6)
      const sway = (Math.sin(i * 2.3 + time * 2.1) + Math.sin(i * 1.1 - time * 1.3) * 0.7) * (0.8 + Math.min(1, t * 4) * 0.7 + t * 1.6)
      g.drawImage(sheet, 0, (a / high) * ch, cw, (b / high) * ch, sway, a, wide, b)
    }
    g.globalAlpha = 1
    stage.page()
  }

  /** Short brushed lines on a water between two banks, light and dark, a few rings, and leaves if any are falling. */
  private brushwork(at: number, from: number, to: number, side: (y: number, way: -1 | 1) => number, dark: string, leaves: readonly string[] = []): void {
    const { stage, light } = this
    const { g, cam, time } = stage
    const k = cam.scale / 100
    const lens = (x: number, y: number, long: number, thick: number): void => {
      g.moveTo(x - long, y)
      g.quadraticCurveTo(x, y - thick, x + long, y)
      g.quadraticCurveTo(x, y + thick, x - long, y)
    }
    for (const [mine, colour, strength] of [[0, dark, 0.34], [1, light.dark > 0.4 ? blend(dark, '#ffffff', 0.35) : '#fffaf0', light.dark > 0.4 ? 0.4 : 0.62]] as const) {
      g.fillStyle = colour
      g.globalAlpha = strength
      g.beginPath()
      for (let row = 0, y = from; y < to; row++, y += (9 + row * 1.9) * k) {
        const [a, b] = [side(y, -1), side(y, 1)]
        const n = Math.max(2, Math.round((b - a) / ((150 + row * 9) * k)))
        for (let i = 0; i < n; i++) {
          const pick = hash(row * 13.7 + i * 5.1 + at)
          if (pick < 0.24 || (pick < 0.62 ? 0 : 1) !== mine) continue
          const x = a + ((i + hash(row * 3.3 + i * 7.9 + at)) / n) * (b - a) + Math.sin(time * 0.8 + row + i) * 5 * k
          lens(x, y + (pick - 0.5) * 6 * k, (12 + pick * 26) * k * (1 + row * 0.05), (1.5 + row * 0.1) * k + 0.3)
        }
      }
      g.fill()
    }
    // Somebody down there comes up for air, now here and now there.
    g.strokeStyle = light.dark > 0.4 ? blend(dark, '#ffffff', 0.5) : '#fffaf0'
    g.lineWidth = 1.5 * k
    for (let i = 0; i < 3; i++) {
      const beat = time * 0.21 + i / 3
      const [n, t] = [Math.floor(beat), beat % 1]
      const y = from + (0.3 + hash(n * 3.1 + i + at) * 0.62) * Math.min(to - from, 330 * k)
      const [a, b] = [side(y, -1), side(y, 1)]
      const x = a + (0.18 + hash(n * 7.7 + i * 2 + at) * 0.64) * (b - a)
      for (const late of [0, 0.22]) {
        const q = clamp((t - late) / 0.7, 0, 1)
        if (!q || q === 1) continue
        g.globalAlpha = 0.7 * (1 - q)
        g.beginPath()
        g.ellipse(x, y, (6 + q * 40) * k, (1.6 + q * 9) * k, 0, 0, TAU)
        g.stroke()
      }
    }
    g.globalAlpha = 1
    leaves.forEach((colour, c) => {
      g.fillStyle = colour
      g.beginPath()
      for (let i = c; i < 15; i += leaves.length) {
        const y = from + (0.16 + hash(i * 2.3 + at) * 0.84) * Math.min(to - from, 420 * k)
        const [a, b] = [side(y, -1), side(y, 1)]
        const x = a + (0.06 + hash(i * 9.1 + at) * 0.88) * (b - a) + Math.sin(time * 0.35 + i) * 9 * k
        const [long, turn] = [(6 + hash(i) * 4) * k * (1 + (y - from) / (700 * k)), hash(i + 40) * TAU + Math.sin(time * 0.5 + i) * 0.2]
        g.moveTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long * 0.45)
        g.ellipse(x, y, long, long * 0.3, turn * 0.45, 0, TAU)
      }
      g.fill()
    })
  }

  /** What lies on the two side roads, printed a little at a time while you ride up to them. */
  private readonly ways: Record<string, { cuts: Record<string, Cut> }> = {}
  private readonly laid = new LandPrints<{ cuts: Record<string, Cut> }>(this.ways,
    (_, cut) => (ridden(this.stage.w, this.stage.h) / 100) * this.stage.dpr * (cut === 'floor' ? 1.04 : 1.8))

  /** A side road, from the edge of ours to the foot of the page: a landing where the ferry comes in, or a track down to the beach. */
  private exit({ x: at, ramp }: { x: number; ramp: boolean }, deck: number, ink?: string): void {
    const { stage, eye, laid } = this
    const { g, cam, w, h } = stage
    const k = cam.scale / 100
    const lap = waterline(w, h)
    const id = `${ramp ? 'ferry' : 'beach'} ${lap}`
    this.ways[id] ??= { cuts: ramp ? ferry(lap) : beach(lap) }
    // Once it has left the page on the left, nobody needs it any more.
    if (at + HALF + 1.2 - eye < -w / 2 / cam.scale) return laid.want([])
    laid.want([id])
    laid.work(3)
    /** Page pixels: `way` metres from the middle of it, `deep` centimetres below the road, and `up` above the ground there. */
    const X = (way: number, deep: number): number => w / 2 + (at - eye + way) * (1 + deep * OPENS) * cam.scale
    const Y = (deep: number, up = 0): number => deck + (deep - up * (1 + deep * OPENS)) * k
    /** Everything on the ground was printed as it looks from right in front of it. From anywhere else it leans over, and that is all. */
    const floor = laid.get(id, 'floor')
    const ground = (colour: string): void => {
      if (!floor) {
        g.fillStyle = colour
        g.beginPath()
        for (const [way, deep] of [[-HALF, 13], [HALF, 13], [HALF, 900], [-HALF, 900]] as const) g.lineTo(X(way, deep), Y(deep))
        return g.fill()
      }
      if (!this.combed.has(floor)) {
        // Its foot goes on under water for a while, and then there is only water.
        this.combed.add(floor)
        const q = floor.image.getContext('2d')!
        q.setTransform(floor.px, 0, 0, floor.px, floor.ox * floor.px, floor.oy * floor.px)
        const gone = q.createLinearGradient(0, lap, 0, lap + DEEP)
        for (const [t, a] of ramp ? [[0, 0], [0.12, 0.3], [0.5, 0.62], [1, 1]] as const : [[0, 0], [0.4, 0.3], [1, 1]] as const) gone.addColorStop(t, `rgb(0 0 0 / ${a})`)
        q.globalCompositeOperation = 'destination-out'
        q.fillStyle = gone
        q.fillRect(-floor.ox, lap, floor.ox * 2, DEEP + 40)
      }
      g.save()
      g.transform(k, 0, (at - eye) * 100 * OPENS * k, k, w / 2 + (at - eye) * cam.scale, deck)
      this.stamp(floor)
      g.restore()
    }
    /** Something that stands there. */
    const stand = (cut: string, way: number, deep: number, size = 1, turn = 0): void => {
      const s = laid.get(id, cut)
      if (!s) return
      const m = k * (1 + deep * OPENS) * Math.abs(size)
      g.save()
      g.translate(X(way, deep), Y(deep))
      if (turn) g.rotate(turn)
      g.scale(size < 0 ? -m : m, m)
      this.stamp(s)
      g.restore()
    }
    if (ramp) this.landing(at, lap, deck, X, Y, ground, stand, ink && ink !== 'none' ? ink : C.black)
    else this.shingle(at, lap, deck, X, Y, ground, stand)
  }

  /** The way down to the ferry: a slab of concrete with a wall on either side that gets lower and lower, until all of it is in the canal. */
  private landing(at: number, lap: number, deck: number, X: Place, Y: Height, ground: (colour: string) => void, stand: Stand, ink: string): void {
    const { g, cam, h, time } = this.stage
    const k = cam.scale / 100
    const quad = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): void => {
      g.moveTo(ax, ay)
      g.lineTo(bx, by)
      g.lineTo(cx, cy)
      g.lineTo(dx, dy)
      g.closePath()
    }
    const [top, end] = [13, lap * 1.32]
    /** The kerb is 16 centimetres high, and so much of it is under water by now. */
    const sunk = (deep: number): number => 16 * clamp((deep - lap) / (end - lap), 0, 1)
    // The canal lies level, whatever the road does.
    const canal = (cam.fy - deck) / k + 50 + (this.drops.get(this.stretches[this.index(at)]!.id) ?? 0) / k
    // Its shade on the water, and the two walls. Which one is seen depends on where you are.
    for (const [wide, dark] of FERRY.shade) {
      g.fillStyle = dark
      g.beginPath()
      quad(X(HALF, canal), Y(canal), X(HALF + wide, canal), Y(canal), X(HALF + wide * 0.4, lap * 0.86), Y(lap * 0.86), X(HALF, lap * 1.1), Y(lap * 1.1))
      g.fill()
    }
    for (const way of [-HALF, HALF]) {
      g.fillStyle = way < 0 ? FERRY.wall : FERRY.back
      g.strokeStyle = ink
      g.lineWidth = 1.8 * k
      g.beginPath()
      quad(X(way, top), Y(top, 16), X(way, end), Y(end, 16), X(way, lap), Y(lap), X(way, top), Y(canal))
      g.fill()
      g.stroke()
    }
    ground(FERRY.dry)
    // The canal comes up a little way, and goes back.
    const reach = lap / 34
    const [tongue, sway] = [lap + (Math.sin(time * 0.62) + 1.4) * reach, 2 + Math.sin(time * 0.3) * 0.2]
    const edge = (way: number): number => tongue - (Math.abs(Math.sin(way * 1.18 + 0.5)) * 1.7 + Math.abs(Math.sin(way * 2.7 + sway)) * 0.8) * reach
    g.fillStyle = FERRY.film
    g.beginPath()
    for (let i = 0; i <= 24; i++) g.lineTo(X(-KERB + (i * KERB) / 12, edge(-KERB + (i * KERB) / 12)), Y(edge(-KERB + (i * KERB) / 12)))
    g.lineTo(X(KERB, 900), Y(900))
    g.lineTo(X(-KERB, 900), Y(900))
    g.fill()
    this.brushwork(at, Y(lap + 16), h, (y, way) => X(way * KERB, (y - deck) / k), FERRY.deep, FERRY.petals)
    this.foam(X, Y, edge, KERB, FERRY.foam, lap > 200 ? 6 : 3.8, at)
    // The kerb. The light comes from the left: one of them turns its back to it.
    for (const wet of [false, true]) for (const red of [true, false]) for (const face of [0, 1, 2]) {
      g.fillStyle = FERRY.kerb[wet ? 1 : 0]![red ? 0 : 1]![face]!
      g.beginPath()
      for (let i = 0, from = top; from < end; i++) {
        const to = Math.min(end, from + 17 + i * 3.4)
        if (from > lap * 0.74 === wet && (i % 2 === 0) === red) {
          if (face < 2) {
            const way = face ? KERB : -KERB
            quad(X(way, from), Y(from, sunk(from)), X(way, from), Y(from, 16), X(way, to), Y(to, 16), X(way, to), Y(to, sunk(to)))
          } else {
            const [y0, y1] = [Y(from, 16), Y(to, 16)]
            quad(X(-HALF, from), y0, X(-KERB, from), y0, X(-KERB, to), y1, X(-HALF, to), y1)
            quad(X(HALF, from), y0, X(KERB, from), y0, X(KERB, to), y1, X(HALF, to), y1)
          }
        }
        from = to
      }
      g.fill()
    }
    // Every lorry that was in a hurry has left its mark.
    g.fillStyle = FERRY.chip
    g.beginPath()
    for (let i = 0; i < 14; i++) {
      const [side, inner, deep] = [i % 2 ? 1 : -1, hash(i * 5.3) < 0.6, top + 6 + hash(i * 3.1 + 2) * lap * 0.8]
      const [rim, size] = [inner ? KERB : HALF, (0.05 + hash(i * 7.7) ** 2 * 0.13) * (inner ? 1 : -1)]
      const long = 4 + hash(i * 9.1) * 12
      const [a, b, c] = [deep + long * 0.3, deep + long * 0.7, deep + long]
      quad(X(side * rim, deep), Y(deep, 16), X(side * (rim + size), a), Y(a, 16), X(side * (rim + size * 0.6), b), Y(b, 16), X(side * rim, c), Y(c, 16))
    }
    g.fill()
    g.strokeStyle = ink
    g.lineWidth = 1.8 * k
    g.lineJoin = 'round'
    g.beginPath()
    for (const side of [-1, 1]) {
      g.moveTo(X(side * HALF, top), Y(top, 16))
      g.lineTo(X(side * HALF, end), Y(end, 16))
      g.lineTo(X(side * KERB, end), Y(end, 16))
      g.lineTo(X(side * KERB, top), Y(top, 16))
      g.moveTo(X(side * KERB, top), Y(top))
      g.lineTo(X(side * KERB, lap), Y(lap))
      g.lineTo(X(side * KERB, end), Y(end, 16))
    }
    g.stroke()
    g.fillStyle = FERRY.foam
    g.beginPath()
    const laps = [[KERB - 0.16, HALF + 0.14, end + 1, 3.4], [HALF - 0.02, HALF + 0.42, end - lap * 0.1, 1.8], [KERB - 0.5, KERB - 0.04, lap * 1.16, 2.2]] as const
    for (const side of [-1, 1]) for (const [from, to, deep, thick] of laps) {
      const [a, b, m] = [X(side * from, deep), X(side * to, deep), X((side * (from + to)) / 2, deep)]
      const y = Y(deep, 16 - 16 * ((end - deep) / (end - lap))) + Math.sin(time * 1.3 + side + from) * 1.2 * k
      g.moveTo(a, y)
      g.quadraticCurveTo(m, y - thick * k, b, y)
      g.quadraticCurveTo(m, y + thick * 1.6 * k, a, y)
    }
    g.fill()
    stand('post', -3.52, lap * 0.64)
    stand('tyre', 3.12, lap * 0.84)
    // The other one of the pair.
    stand('slipper', 1.3 + Math.sin(time * 0.23) * 0.12, lap * 1.2 + Math.sin(time * 1.2) * 2, 1, 0.4 + Math.sin(time * 0.4) * 0.3)
  }

  /** The way down to the beach. */
  private shingle(at: number, lap: number, deck: number, X: Place, Y: Height, ground: (colour: string) => void, stand: Stand): void {
    const { g, cam, w, h, time } = this.stage
    const k = cam.scale / 100
    // It begins at the edge of the road, and the road runs uphill or downhill there.
    const verge = (down: number, back = false): void => {
      for (let i = 0; i <= 12; i++) {
        const way = ((back ? 12 - i : i) - 6) * 0.61
        g.lineTo(w / 2 + (at + way - this.eye) * cam.scale, cam.fy - (this.level(at + way) - cam.y) * cam.scale + down * k)
      }
    }
    g.save()
    g.beginPath()
    verge(12)
    g.lineTo(w + 40, h + 12)
    g.lineTo(-40, h + 12)
    g.clip()
    ground(BEACH.dry)
    g.restore()
    // The road throws a little shade on it.
    g.fillStyle = BEACH.shade
    g.beginPath()
    verge(12)
    verge(25, true)
    g.fill()
    // Slowly up, and slowly back: it has nothing else to do all day.
    const swash = lap + Math.sin(time * 0.5) * 15 + Math.sin(time * 0.21) * 7
    const edge = (way: number): number => swash + Math.sin(way * 1.2 + 0.6) * 11 + Math.sin(way * 2.9 - time * 0.3) * 5 + Math.sin(way * 6.1 + time * 0.5) * 2
    const rim = (side: number, deep: number): number => side * (HALF + worn(deep, side * HALF))
    const sea = g.createLinearGradient(0, Y(lap - 20), 0, Math.max(h, Y(lap + 90)))
    for (const [t, c] of BEACH.sea) sea.addColorStop(t, c)
    g.fillStyle = sea
    g.beginPath()
    for (let i = 0; i <= 14; i++) {
      const way = -HALF + (i * HALF) / 7
      g.lineTo(X(way, edge(way)), Y(edge(way)))
    }
    const last = (h + 14 - deck) / k
    for (let i = 0; i <= 8; i++) { const deep = swash + ((last - swash) * i) / 8; g.lineTo(X(rim(1, deep), deep), Y(deep)) }
    for (let i = 8; i >= 0; i--) { const deep = swash + ((last - swash) * i) / 8; g.lineTo(X(rim(-1, deep), deep), Y(deep)) }
    g.fill()
    this.brushwork(at, Y(lap + 26), h, (y, way) => X(way * HALF, (y - deck) / k), BEACH.deep)
    this.foam(X, Y, edge, HALF, BEACH.foam, lap > 200 ? 11 : 6, at)
    for (const [cut, way, deep, size] of GREEN) stand(cut, way, deep * lap, size)
    stand('husk', -2.62, lap * 0.66)
    // He is not afraid of the sea. A scooter is something else.
    const past = this.eye - at
    const [way, deep] = HOLE(lap)
    if (past < -2.6) stand('crab', way - 0.24, deep + 5)
    else if (past > -0.6) stand('eyes', way, deep)
  }

  /** The hem of the water on a side road: cream, ragged, and thin where it has just been. A second one comes behind it. */
  private foam(X: Place, Y: Height, edge: (way: number) => number, half: number, colour: string, big: number, seed: number): void {
    const { g, time } = this.stage
    g.fillStyle = colour
    for (const [behind, much] of [[0, 0.96], [big * 5, 0.5]] as const) {
      g.globalAlpha = much
      g.beginPath()
      for (let i = 0, a = -half - 0.05; a < half; i++) {
        const long = 0.26 + hash(i * 3.7 + seed + behind) ** 2 * 0.95
        const b = Math.min(half + 0.05, a + long)
        const m = a + (b - a) * (0.3 + hash(i * 2.3 + seed) * 0.4)
        const thick = (behind ? 0.45 : 1) * big * (0.35 + hash(i * 5.9 + seed) * 0.95 + Math.sin(time * 0.9 + i * 2.1) * 0.16)
        const [ya, yb, ym] = [edge(a) + behind, edge(b) + behind, edge(m) + behind]
        if (!behind || hash(i * 7.3 + seed) < 0.62) {
          g.moveTo(X(a, ya), Y(ya))
          g.quadraticCurveTo(X(m, ym), Y(ym * 2 - (ya + yb) / 2 - thick * 0.5), X(b, yb), Y(yb))
          g.quadraticCurveTo(X(m, ym), Y(ym * 2 - (ya + yb) / 2 + thick * 1.7), X(a, ya), Y(ya))
          // And a bubble or two that did not get back in time.
          if (hash(i * 9.7 + seed) < 0.45) {
            const [x, y, r] = [X(m, ym + big * 1.8), Y(ym + big * 1.8), big * 0.26 * (Y(1) - Y(0))]
            g.moveTo(x + r * 1.7, y)
            g.ellipse(x, y, r * 1.7, r, 0, 0, TAU)
          }
        }
        a = b + (behind ? 0.2 : -0.04)
      }
      g.fill()
    }
    g.globalAlpha = 1
  }

  /** Where the edge of a new sheet runs down the page below the road, and the road's own near edge there. */
  private seams(): { s: Stretch; x: (y: number) => number; top: number }[] {
    const { cam, h } = this.stage
    const [left, right] = this.stage.span(3.5)
    const lean = ((h - cam.fy) * 0.5) / h
    return this.stretches.slice(1).filter((s) => s.from > left && s.from < right + ((h - cam.fy) * 0.5) / cam.scale)
      .map((s) => ({ s, x: (y) => cam.fx + (s.from - cam.x) * cam.scale + 6 - y * lean, top: cam.fy - (this.level(s.from) - cam.y) * cam.scale + 0.17 * cam.scale }))
  }

  /** Something of the next place stands where its sheet begins: a stone, a tuft, a small bush. It stands nearer than the road, so it comes after it. */
  private verge(): void {
    const { stage, mouth } = this
    const { g, cam, w, h } = stage
    if (mouth) return
    const k = (cam.scale / 100) * (h > w ? 1.3 : 1)
    for (const { s, x, top } of this.seams()) {
      const thing = this.clouds.get(`edge-${s.id}`, 'seam')
      if (!thing) continue
      // Its foot covers the upper end of the tear, whichever way the road runs.
      const at = x(top + 24 * k)
      const foot = cam.fy - (this.level(cam.x + (at - cam.fx) / cam.scale) - cam.y) * cam.scale + 0.17 * cam.scale + 25 * k
      g.save()
      stage.page()
      g.translate(at + 7 * k, foot)
      g.scale(k, k)
      this.stamp(thing)
      g.restore()
    }
  }

  /** The next sheet has been pasted over the last one, and somebody has torn it by hand instead of cutting it. */
  private tear(x: (y: number) => number, top: number, foot: number): void {
    const { g, cam } = this.stage
    const { dark } = this.light
    const slide = cam.y * cam.scale
    const rough = (y: number, seed: number, most: number): number => {
      const n = (y - slide) / 9
      const i = Math.floor(n)
      return (hash(i + seed) + (hash(i + 1 + seed) - hash(i + seed)) * (n - i)) * most
    }
    const strip = (outer: (y: number) => number, inner: (y: number) => number): void => {
      g.beginPath()
      for (let y = top; y < foot + 9; y += 4) g.lineTo(x(y) - outer(y), y)
      for (let y = foot + 8; y >= top; y -= 4) g.lineTo(x(y) + inner(y), y)
      g.closePath()
      g.fill()
    }
    const wide = clamp(cam.scale * 0.075, 4.5, 8)
    g.fillStyle = 'rgb(20 14 8 / 0.2)'
    strip((y) => wide + 5 + rough(y, 900, 5), () => 0)
    const [r, e, d] = [251, 244, 226].map((v, i) => Math.round(v + ([92, 104, 122][i]! - v) * dark * 0.8))
    g.fillStyle = `rgb(${r} ${e} ${d})`
    strip((y) => wide * 0.45 + rough(y, 300, wide), (y) => rough(y, 600, 2.6))
  }

  /** Whatever floats, grows or stands on the near side. Drawn last, but it never reaches up to the road. */
  before(): void {
    const { stage, mouth } = this
    const { g, cam, h } = stage
    const [left, right] = stage.span(3.5)
    const borders = this.seams()
    if (!borders.length && !mouth) for (const p of this.near) this.prop(p)
    else {
      // Everything stays on the sheet it was printed on.
      for (const s of this.stretches) {
        if (s.to < left || s.from > right + 4) continue
        stage.page()
        g.save()
        this.sheet(s)
        const lit = this.shines.length
        for (const p of this.near) if (p.land === s.id) this.prop(p)
        // A lamp that is cut off with the sheet gives no light on the next one.
        this.shines = this.shines.filter((l, i) => {
          if (i < lit) return true
          const [a, b] = this.sides(s, l.y)
          return l.x > a - 6 && l.x < b + 6
        })
        if (mouth) this.shade(mouth, s)
        g.restore()
      }
      stage.page()
      g.globalAlpha = 1
      for (const { s, x, top } of borders) {
        if (s !== mouth?.to) this.tear(x, top, h)
        else {
          // At the mouth of a cave no paper is torn: one more step of the shade lies over the seam.
          const wave = (y: number, i: number): number => (0.2 + Math.sin(((y - cam.fy) / cam.scale) * 3.6 + i * 2.4) * 0.07 + Math.sin(((y - cam.fy) / cam.scale) * 8.3 + i) * 0.03) * cam.scale
          g.beginPath()
          for (let y = top - 4; y < h + 10; y += 8) g.lineTo(x(y) - wave(y, 1), y)
          for (let y = h + 10; y > top - 4; y -= 8) g.lineTo(x(y) + wave(y, 0), y)
          g.fillStyle = '#17362f'
          g.fill()
        }
      }
    }
    stage.world()
  }

  /** `water` prints it upside down in the water on the near side instead. */
  private prop(p: Prop, water?: { shore: number; strength: number }): void {
    const { stage, eye } = this
    const { g, cam, w, time } = stage
    const { look, depth } = p
    const roadside = depth >= ROADSIDE
    const unit = roadside ? cam.scale : this.pic
    const past = eye - p.at
    if (look.when && (past < look.when[0] || past >= look.when[1])) return
    if (look.during && !look.during.includes(this.beat)) return
    const aside = (look.dx ?? 0) * unit + (look.across ?? 0) * w
    const own = 1 - (look.rides ?? 0)
    let x = w / 2 - past * pace(depth) * own * cam.scale + aside
    let y: number
    if (look.hang) y = 0
    else if (depth < ROADSIDE) y = cam.fy - HORIZON * cam.scale * (1 - depth)
    else if (look.foot) {
      x = w / 2 - past * 2 * own * cam.scale + aside
      y = this.stage.h + 6
    } else {
      // What stands at the road goes up and down with it; the nearer to the eye, the less.
      const under = eye + (x - w / 2) / cam.scale
      y = cam.fy - (this.level(under) - cam.y) * cam.scale * clamp(2 - depth, 0, 1) - HORIZON * (1 - depth) * cam.scale + (depth <= 1 ? (3 - FAR_EDGE * 100) * (cam.scale / 100) : 0)
      if (depth > 1 && this.prints.lands[p.land]?.near.level) y = cam.fy - HORIZON * (1 - depth) * cam.scale + (this.drops.get(p.land) ?? 0)
    }
    y -= (look.up ?? 0) * unit
    let size = look.size ?? 1
    if (look.reach !== undefined) {
      const ground = cam.fy - HORIZON * cam.scale * Math.max(0, 1 - depth)
      size = Math.max(size, (ground - look.reach * unit - y) / (unit * this.prints.lands[p.land]!.cuts[p.cut!]!.under! * 0.01))
    }
    const pacing = look.pace ?? 1
    let turn = 0
    if (look.moves === 'drift') x += Math.sin(time * 0.06 * pacing + p.at) * 1.4 * unit
    if (look.moves === 'float') {
      y += Math.sin(time * 1.3 * pacing + p.at) * 0.035 * unit
      turn = Math.sin(time * 1.1 * pacing + p.at) * 0.018
    }
    if (look.moves === 'sway') turn = Math.sin(time * 0.9 * pacing + p.at) * 0.014
    if (look.moves === 'spin') turn = time * 0.9 * pacing + p.at
    if (look.moves === 'fly') {
      const across = w + p.wide * 2 * unit
      x = (((x + time * 0.55 * pacing * unit) % across) + across) % across - p.wide * unit
      y += Math.sin(time * 1.7 * pacing + p.at) * 0.07 * unit
    }
    const half = p.wide * unit * 1.1 * (size / (look.size ?? 1))
    const k = (unit / 100) * size
    if (look.calls) this.calls[look.calls[0]] = { x: x + look.calls[1] * k, y: y + look.calls[2] * k }
    if (x + half < 0 || x - half > w) return
    g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0)
    g.translate(x, y)
    if (p.paint) {
      g.scale(look.flip ? -k : k, k)
      g.save()
      p.paint({ g, time, dark: this.light.dark, past })
      g.restore()
      return
    }
    const pose = look.turns ? Math.floor(time / (look.every ?? 0.4) + hash(p.at) * 8) % (look.turns.length + 1) : 0
    const s = this.prints.get(p.land, pose ? look.turns![pose - 1]! : p.cut!)
    if (!s) return
    if (water) {
      const horizon = cam.fy - HORIZON * cam.scale
      g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0)
      g.translate(x, water.shore + (horizon - y) * 0.6)
      g.scale(look.flip ? -k : k, -k * 0.6)
      g.globalAlpha = water.strength * (look.alpha ?? 1)
      this.stamp(s)
      return
    }
    if (turn) g.rotate(turn)
    g.scale(look.flip ? -k : k, k)
    g.globalAlpha = look.alpha ?? 1
    if (look.mirror) {
      g.save()
      g.globalAlpha = look.mirror
      g.scale(1, -0.62)
      this.stamp(s)
      g.restore()
    }
    this.stamp(s)
    g.globalAlpha = 1
    // Far lamps go into the haze together with whatever they hang on.
    const awake = (look.wakes ? smooth((cam.fx + 2.8 * cam.scale - x) / (0.7 * cam.scale)) : 1) * (roadside ? 1 : 1 - this.veil)
    if (!awake) return
    for (const [i, l] of p.lamps.entries()) {
      const [c, n] = [Math.cos(turn), Math.sin(turn)]
      const [lx, ly] = [(look.flip ? -l.x : l.x) * k, l.y * k]
      const alive = l.flicker ? 0.86 + 0.09 * Math.sin(time * 9 + l.x + p.at) + 0.05 * Math.sin(time * 23 + p.at) : 1
      this.shines.push({ x: x + lx * c - ly * n, y: y + lx * n + ly * c, r: l.r * k, strength: (l.strength ?? 0.8) * alive * awake * (look.alpha ?? 1), colour: l.colour ?? '#ffd696', id: p.at * 13 + (look.dx ?? 0) * 7 + (look.across ?? 0) * 31 + depth + i * 3.3, ...(depth <= 1 && { foot: look.hang ? 0 : y }) })
    }
  }

  private stamp(s: Sprite): void {
    this.stage.g.drawImage(s.image, -s.ox, -s.oy, s.image.width / s.px, s.image.height / s.px)
  }

  /** For whoever draws: what stands on the near side and reaches up over the road, where it would hide a pothole. */
  tooTall(): string[] {
    return this.near.filter((p) => p.cut && !p.look.foot && !p.look.hang).flatMap((p) => {
      const cut = this.prints.lands[p.land]!.cuts[p.cut!]!
      const over = (cut.h * (p.look.size ?? 1)) / 100 + (p.look.up ?? 0) - (p.depth - 1) * HORIZON + 0.18
      return over > 0 ? [`${p.cut} at ${p.at.toFixed(0)} m, depth ${p.depth.toFixed(2)}: ${(over * 100).toFixed(0)} cm too tall, it reaches over the road`] : []
    })
  }

  /** Set by whoever owns the road. */
  level: (x: number) => number = () => 0
}

/** Clouds are made of the haze of their place: white where the light falls, and a shade deeper on the side away from it. By night they are dim and cool. */
function fleece({ haze, sky, tint, dark }: Moment): Fleece {
  const hex = (c: Rgb): string => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
  const times = (c: Rgb, k: Rgb | number): Rgb => c.map((v, i) => v * (typeof k === 'number' ? k : k[i]!)) as unknown as Rgb
  // How the haze looks once the tint has been printed over it.
  const seen = haze.map((v, i) => (v * tint[i]!) / 255) as unknown as Rgb
  const most = Math.max(...seen)
  if (most < 140) {
    const night = toward(seen, [116, 90, 164], 0.45)
    const [light, foot, shade, line] = [0.97, 0.79, 0.6, 0.65].map((k) => hex(times(night, k).map((v, i) => (v * 255) / tint[i]!) as unknown as Rgb)) as [string, string, string, string]
    return { light, foot, shade, line }
  }
  const white = toward([255, 251, 243], toward(times(seen, 255 / most), [255, 255, 255], 0.45), clamp(dark * 1.2, 0, 1))
  const shade = toward(times(haze, [0.93, 0.83, 0.8]), sky[3]!, 0.05 + dark * 0.25)
  return { light: hex(toward(haze, white, 0.85 - dark * 0.4)), foot: hex(times(haze, [0.985, 0.95, 0.9])), shade: hex(shade), line: hex(toward(shade, haze, 0.15)) }
}

// The two side roads ----------------------------------------------------------------------------

/** How far below the road the water begins, in centimetres: where the last third of the page does, whatever the page. */
export const waterline = (w: number, h: number): number => Math.round(((h * (w > h * 1.1 ? 0.24 : 0.29)) / ridden(w, h)) * 3.75) * 20

type Place = (way: number, deep: number) => number
type Height = (deep: number, up?: number) => number
type Stand = (cut: string, way: number, deep: number, size?: number, turn?: number) => void
/** How much wider a side road is with every centimetre it comes nearer, half its width in metres, and where the kerb of the landing begins. */
const OPENS = 0.55 / (HORIZON * 100)
const [HALF, KERB] = [3.7, 3.34]
/** So far down one still sees the ground under the water, in centimetres. */
const DEEP = 150
/** Colours as they shall be seen, in the light of Saigon and in that of Phú Yên. */
const dyed = (tint: string) => (seen: string): string => unmix(seen, tint)
const [SG, PY] = [dyed('#ffdcc8'), dyed('#ffe6d0')]
const FERRY = {
  dry: SG('#c3a69c'), wall: SG('#b1978f'), back: SG('#5d4c66'), film: `${SG('#5c4a72')}5c`, deep: SG('#3d355c'), foam: SG('#ffeed6'), chip: SG('#a98f8b'),
  petals: [SG('#f7bd2f'), SG('#ffdf6c'), SG('#eda428')],
  /** Its shade on the water, in three steps: how many metres wide, and how dark. */
  shade: [[1, 'rgb(32 18 48 / 0.12)'], [0.62, 'rgb(32 18 48 / 0.16)'], [0.3, 'rgb(32 18 48 / 0.16)']],
  /** Dry and wet, red and cream: the side that faces away from the light, the one that faces it, and the top. */
  kerb: [
    [[SG('#8c3a40'), SG('#d8604a'), SG('#c64b3a')], [SG('#b1929a'), SG('#fff0dc'), SG('#f1dac6')]],
    [[SG('#5e2f42'), SG('#9d4a48'), SG('#8c3f45')], [SG('#7d6a80'), SG('#c2a4a4'), SG('#ab8f98')]],
  ],
} as const
const BEACH = {
  dry: PY('#dcab78'), deep: PY('#4b7186'), foam: PY('#fff4e0'), shade: `${PY('#7a4d55')}4a`,
  sea: [[0, `${PY('#dfa888')}80`], [0.26, `${PY('#bfa39a')}c8`], [0.55, `${PY('#86a0a8')}f4`], [0.8, PY('#5f8ca2')], [1, PY('#47758f')]],
} as const

/** What grows on both rims of the track to the beach: metres from its middle, how far down, and how large. */
const GREEN = [['tuft', 3.98, 0.17, -0.8], ['vine', -3.5, 0.24, 1], ['tuft', -3.94, 0.34, 0.9], ['vine', 3.42, 0.47, -1.05], ['tuft', 3.86, 0.62, 1],
  ['tuft', -3.78, 0.86, -1.05]] as const
/** Where the ghost crab lives. */
const HOLE = (lap: number): Pt => (lap > 200 ? [0.98, lap * 0.6] : [0.86, lap * 0.52])

/** Where a thing lies on a side road that is looked at from right in front of it. */
const lies = (way: number, deep: number): Pt => [way * 100 * (1 + deep * OPENS), deep]
/** So many metres down the slope are so many centimetres on the page: the nearer, the longer. */
const slope = (z: number): number => (HORIZON * 100 * z) / (7 - z)
/** A track has been worn, not built. */
const worn = (deep: number, seed: number): number => Math.sin(deep / 19 + seed) * 0.1 + Math.sin(deep / 7.3 + seed * 3) * 0.05
/** A line down such a road, through these points: metres from its middle, metres down the slope. */
const down = (points: readonly Pt[]): Pt[] => curve(points.map(([way, z]) => lies(way, slope(z))), false, 8)
/** From one side to the other and down to `end`, with an edge like the one the tide leaves. */
const tide = (deep: number, rough: number, end: number, half: number, seed: number): Pt[] => [
  ...Array.from({ length: 49 }, (_, i): Pt => {
    const way = -half + (i * half) / 24
    return lies(way, deep + rough * (Math.sin(way * 1.7 + seed) + Math.sin(way * 4.1 + seed * 2) * 0.6 + Math.sin(way * 9.7 + seed * 3) * 0.3))
  }), lies(half, end), lies(-half, end)]

/** Prints something that lies flat on such a road. It leans with everything else there toward the one point, and `flat` says how low we look at it. */
function flatOn(p: Print, way: number, deep: number, flat: number, what: () => void, turn = 0): void {
  const s = 1 + deep * OPENS
  // To lean something over is to turn it, to stretch it, and to turn it again.
  const [a, b, d] = [s, (way * 100 * OPENS * s * flat) / 2, s * flat]
  const [q, r] = [Math.hypot((a + d) / 2, b), Math.hypot((a - d) / 2, b)]
  const [u, v] = [Math.atan2(b, (a - d) / 2), Math.atan2(-b, (a + d) / 2)]
  p.at(...lies(way, deep), () => p.at(0, 0, what, (v - u) / 2 + turn), (v + u) / 2, q + r, q - r)
}

/** An eye of the ghost crab, on its stalk, and where it looks. */
const stalk = (p: Print, side: number, y: number, look: number, colour: string): void => {
  const stem: Pt[] = [[side * 4, y], [side * 5, y - 8]]
  p.line(stem, 2.6).line(stem, 1, colour).shape(C.white, oval(side * 5.4, y - 10, 3.6, 4.4), 1.5).dot(side * 5.4 + look, y - 10.4, 1.9)
}

/** What lies on the bottom step of every landing in the country: one flip-flop. 32 long, seen from above, toes to the right. */
const slipper = (p: Print, shade: string, sole: string, strap: string): void => {
  const foot = curve([[-16, 0], [-14, -5], [-6, -5.4], [2, -6.6], [10, -7.4], [15.4, -4], [16, 1], [12, 5.6], [4, 6], [-5, 4.4], [-13, 5]], true, 4)
  p.shape(shade, foot.map(([x, y]): Pt => [x + 0.8, y + 2.2]), 1.6).shape(sole, foot, 1.6)
  const thong = curve([[-3, -5.4], [4, -4], [10, -0.6], [4, 3.4], [-3, 4.6]], false, 5)
  p.line(thong, 4.4).line(thong, 2.2, strap)
}
/** A mai flower that has come over from the boats, or a petal of one. */
const mai = (p: Print, r: number, whole: boolean, colour: string, eye: string): void => {
  if (!whole) return void p.fill(colour, curve([[-r, 0], [-r * 0.2, -r * 0.7], [r, -r * 0.4], [r * 0.7, r * 0.1], [r * 0.9, r * 0.6], [-r * 0.2, r * 0.7]], true, 3), 0)
  for (let i = 0; i < 5; i++) p.fill(colour, oval(Math.cos(i * 1.257) * r * 0.8, Math.sin(i * 1.257) * r * 0.8, r * 0.58), 0)
  p.dot(0, 0, r * 0.34, eye)
}

/** The landing of a ferry over the canal. `lap`: where the water begins. */
function ferry(lap: number): Record<string, Cut> {
  const as = SG
  const end = lap + DEEP
  return {
    floor: {
      w: Math.ceil(lies(HALF * 2, end)[0]), h: 2, under: end,
      draw(p) {
        const slab: Pt[] = [lies(-HALF, 2), lies(HALF, 2), lies(HALF, end), lies(-HALF, end)]
        const at = (deep: number): number => deep / end
        p.wash([[0, as('#ead0b8')], [at(lap * 0.36), as('#e4c7b0')], [at(lap * 0.64), as('#c6a7a1')], [at(lap * 0.82), as('#9f8594')], [at(lap), as('#85708b')],
          [1, as('#4b4468')]], slab, [0, 0], [0, end], 0.36)
        p.block('#ffffff00', slab, 0.6)
        // The shade of the road, and that of the kerb: the light comes from the left.
        p.fill(`${as('#5a3f60')}48`, [lies(-HALF, 0), lies(HALF, 0), lies(HALF, 19), lies(-HALF, 19)], 0)
        for (const wide of [0.3, 0.46]) p.fill(`${as('#5a3f60')}3a`, [lies(-KERB, 0), lies(-KERB + wide, 0), lies(-KERB + wide, end), lies(-KERB, end)], 0)
        // Where everybody drives it is darker, and smoother.
        for (const [way, wide] of [[-1.15, 0.5], [0.95, 0.42]] as const)
          p.fill(`${as('#7d6272')}2e`, [...down([[way - wide - 0.9, 0], [way - wide - 0.2, 1.6], [way - wide, 5]]),
            ...down([[way + wide - 0.9, 0], [way + wide - 0.2, 1.6], [way + wide, 5]]).reverse()], 0)
        // Grooves that point down to the water, so that nobody gets there faster than he wants to.
        const [V, gap] = [1.9, lap > 200 ? 0.42 : 0.5]
        for (let i = -4; slope(0.24 + i * gap) < end; i++) {
          const from = 0.24 + i * gap
          const groove = (side: number, a: number, b: number): Pt[] => Array.from({ length: 6 }, (_, n) => side * (a + ((b - a) * n) / 5))
            .map((way) => lies(way, slope(Math.min(5.6, from + V * (1 - Math.abs(way) / KERB)))))
          for (const side of [-1, 1]) {
            // In the tracks of the wheels not much is left of them.
            for (const [a, b, much] of [[KERB - 0.24, 1.62, 1], [1.62, 0.74, 0.4], [0.74, 0.05, 0.85]] as const) {
              const path = groove(side, a, b).filter(([, y]) => y > 16)
              if (path.length < 2) continue
              const t = Math.min(1.1, path[Math.floor(path.length / 2)]![1] / lap)
              p.faint(much, () => {
                p.line(path.map(([x, y]): Pt => [x, y + 2 + t * 2.4]), 1.1 + t * 1.4, `${as('#fff0da')}78`)
                p.line(path, 1.9 + t * 3, as(blend('#a78884', '#3c3052', Math.min(1, t * 0.9))))
              })
            }
          }
        }
        // Poured in three goes, and it shows.
        for (const z of [1.18, 2.36, 3.5]) p.line([lies(-KERB, slope(z)), lies(-1, slope(z) + 0.8), lies(1.2, slope(z) - 0.6), lies(KERB, slope(z))], 2.2, `${as('#6b5164')}b0`)
        // The name of it, for whoever comes over the water. Painted for some Tết or other, and a good many wheels have been over it since.
        const deep = lap * (lap > 200 ? 0.5 : 0.58)
        const flat = (lap * (lap > 200 ? 0.29 : 0.4)) / (78 * (1 + deep * OPENS))
        let way = -2.42
        // Everybody brakes here, so the ground under it is dark.
        for (const [w, d, long, high, much] of [[0, -0.6, 640, 26, 0.3], [-1.2, -0.95, 330, 15, 0.26], [1.3, -0.9, 360, 15, 0.3], [0.2, 0.1, 600, 24, 0.2]] as const) {
          const [x, y] = lies(w, deep + d * flat * 39)
          p.lens(x, y, long, high * (lap > 200 ? 1.9 : 1), as('#6d5266'), much)
        }
        for (const [i, [letter, wide]] of ([['B', 0.66], ['Ê', 0.6], ['N', 0.7], [' ', 0.36], ['P', 0.64], ['H', 0.7], ['A', 0.72]] as const).entries()) {
          if (letter !== ' ') flatOn(p, way + wide * 0.53, deep, flat, () => {
            // Ế and À: the accents are what is read first, so they are painted by hand and larger than the type has them.
            const mark: Pt[] = letter === 'Ê' ? [[15, -56], [33, -76], [50, -76], [28, -53]] : letter === 'A' ? [[-34, -70], [-14, -71], [6, -46], [-8, -45]] : []
            // Dirt has settled along the edge of the paint.
            for (const [dx, dy] of [[-2, -2.6], [2, -2.6], [-1.6, 2.4], [2.6, 3.6]] as const) {
              p.text(letter, dx, dy, 108, `${as('#5d4660')}38`)
              if (mark.length) p.fill(`${as('#5d4660')}38`, mark.map(([x, y]): Pt => [x + dx, y + dy]), 0)
            }
            const paint = `${as('#fff3e2')}${['f4', 'ec', 'f0', '', 'e6', 'f4', 'f0'][i]}`
            p.text(letter, 0, 0, 108, paint)
            if (mark.length) p.fill(paint, mark, 0)
          })
          way += wide * 1.06
        }
        for (let i = 0; i < 40; i++) {
          const [x, y] = lies(-2.5 + hash(i * 3.7) * 5, deep + (hash(i * 5.3) - 0.42) * lap * 0.32)
          const s = 2 + hash(i * 9.1) ** 2 * 7
          const flake = curve([[x - s * 2.2, y], [x - s * 0.4, y - s * 0.26], [x + s * 1.6, y - s * 0.16], [x + s * 2.4, y + s * 0.12], [x + s * 0.2, y + s * 0.3]], true, 3)
          p.fill(as(blend('#cfb0a6', '#ab8f94', hash(i * 2.2))), flake, 0)
        }
        // Tyre marks: off the road, round, and down.
        for (const [a, b, c, wide, much] of [[-3.36, -1.5, -0.5, 6.4, '5c'], [-3.1, -1.28, -0.3, 5, '4a'], [-3.36, -0.7, 0.42, 5.6, '34'], [3, 1.5, 1.02, 5.4, '3c']] as const)
          p.line(down([[a, 0.32], [a + (b - a) * 0.52, 0.62], [b, 1.5], [c, 3], [c + 0.1, 5]]), wide, `${as('#33253c')}${much}`)
        // Wet, wetter, and green where it never dries.
        p.fill(`${as('#4d3d63')}4a`, tide(lap - lap * 0.17, 5.5, end, KERB, 2), 0)
        p.fill(`${as('#4d3d63')}52`, tide(lap - lap * 0.07, 4, end, KERB, 5.5), 0)
        for (const [w, d, s] of [[-2.95, 0.93, 1.2], [2.8, 0.96, 1.4], [-1.9, 1.02, 0.8], [1.95, 1.05, 0.9]] as const) flatOn(p, w, lap * d, 0.34, () => {
          p.fill(`${as('#5d6b52')}78`, curve([[-46 * s, 4], [-26 * s, -16], [4, -9], [30 * s, -18], [48 * s, 2], [20, 14], [-18, 10]], true, 5), 0)
        })
        // The sky lies in what is wet.
        for (let i = 0; i < 44; i++) {
          const t = hash(i * 3.9 + 1)
          const [x, y] = lies(-3 + hash(i * 7.3) * 6, lap * (0.87 + t * 0.4))
          p.lens(x, y, (50 + hash(i * 2.7) * 170) * (0.7 + t * 0.6), 1.8 + hash(i * 1.9) * 2.6, as(['#ffd0a0', '#f2a896', '#ffc18e'][i % 3]!), 0.34 + hash(i * 6.1) * 0.46)
        }
        // From the boats.
        for (let i = 0; i < 16; i++) flatOn(p, -2.8 + hash(i * 4.7) * 5.8, lap * (0.9 - hash(i * 8.3) ** 2 * 0.62), 0.62, () =>
          mai(p, i % 4 ? 5.6 : 6.4, i % 4 === 0, as(i % 3 ? '#ffc93a' : '#ffe07a'), as('#c8602a')), hash(i * 2.9) * 6)
        flatOn(p, 2.05, lap * 0.86, 0.66, () => { p.fill(`${as('#33253c')}66`, oval(3, 5, 17, 7), 0); slipper(p, as('#8f8aa8'), as('#fff6e8'), as('#3f7fb0')) }, 0.42)
      },
    },
    post: {
      // Cast iron, and older than the bridge that was going to replace the ferry.
      w: 150, h: 56, under: 74,
      draw(p) {
        p.fill(`${as('#33253c')}59`, curve([[-8, 3], [14, -4], [44, 2], [40, 9], [6, 9]], true, 5), 0)
        const body = curve([[-15, 2], [-11, -8], [-9, -24], [-16, -32], [-15, -42], [0, -47], [15, -42], [16, -32], [9, -24], [11, -8], [15, 2], [0, 5]], true, 5)
        p.shape(as('#9c6455'), body, 2.4)
        p.inside(body, () => {
          p.fill(as('#64424f'), curve([[4, -50], [7, -36], [2, -24], [5, -10], [4, 8], [22, 8], [22, -50]], true, 5), 0)
          p.fill(as('#d99a76'), curve([[-15, -40], [-4, -45], [4, -44], [-4, -40], [-13, -35]], true, 4), 0)
        })
        const rope: Pt[] = curve([[-9, -13], [-30, -5], [-47, 22], [-54, 70]], false, 6)
        for (const y of [-19, -14, -9]) {
          const turn = curve([[-11, y], [0, y + 3.4], [11, y - 0.4]], false, 4)
          p.line(turn, 6.4).line(turn, 3.6, as('#e2c295'))
        }
        p.line(rope, 6).line(rope, 3.2, as('#cda97f'))
      },
    },
    tyre: {
      // For the boats to bump against. It has done half a million kilometres, and now it has a view.
      w: 66, h: 48, under: 10,
      draw(p) {
        p.fill(`${as('#33253c')}59`, curve([[-20, 3], [0, -4], [30, 0], [28, 7], [-6, 7]], true, 5), 0)
        p.shape(as('#443850'), curve([[2, 1.6], [16, -2], [25, -15], [24, -31], [15, -43], [2, -45]], true, 5), 2)
        for (let i = 0; i < 6; i++) p.line([[13 + Math.sin(i * 0.56 + 0.2) * 6, -40 + i * 7.4], [18 + Math.sin(i * 0.54 + 0.3) * 6.6, -38 + i * 6.9]], 1.5, as('#7d6b86'))
        p.shape(as('#6b5b76'), oval(0, -21.5, 18, 23.4), 2)
        p.line(curve([[-14, -15], [-13.4, -29], [-6, -39.6]], false, 5), 2.6, as('#b3a0b4'))
        p.shape(as('#2f2539'), oval(0, -21.5, 10, 14), 1.8)
        p.inside(oval(0, -21.5, 9.6, 13.4), () => p.fill(as('#a58c94'), curve([[-12, -10], [0, -13], [14, -10], [12, 2], [-12, 2]], true, 4), 0)
          .fill(as('#85728c'), curve([[5, -38], [14, -38], [14, -6], [7, -9]], true, 4), 0))
        p.at(-10, -2, () => mai(p, 4.6, false, as('#ffc93a'), ''), 0.4)
      },
    },
    slipper: { w: 44, h: 12, under: 12, draw: (p) => void p.at(0, 0, () => slipper(p, as('#7c7898'), as('#ece2e2'), as('#3f7fb0')), 0, 1, 0.66) },
  }
}

/** The track to the beach. `lap`: where the sea begins. */
function beach(lap: number): Record<string, Cut> {
  const as = PY
  const [begin, end] = [-72, lap + DEEP]
  const leaf = (p: Print, x: number, y: number, r: number, turn: number, light: boolean): void => void p.at(x, y, () =>
    p.shape(light ? '#93ad6c' : '#567f58', curve([[0, r], [-r * 1.15, r * 0.1], [-r * 0.75, -r * 0.85], [0, -r * 0.35], [r * 0.75, -r * 0.85], [r * 1.15, r * 0.1]], true, 4), 1.5)
      .line([[0, r * 0.8], [0, -r * 0.3]], 0.9, light ? '#5f8a5a' : '#3a5a44'), turn)
  return {
    floor: {
      w: Math.ceil(lies(HALF * 2 + 0.6, end)[0]), h: -begin + 2, under: end,
      draw(p) {
        const steps = Math.ceil((end - begin) / 7)
        const rim = (side: number, more = 0): Pt[] => Array.from({ length: steps + 1 }, (_, i): Pt => {
          const deep = begin + ((end - begin) * i) / steps
          return lies(side * (HALF + more + worn(deep, side * HALF)), deep)
        })
        const sand = [...rim(-1), ...rim(1).reverse()]
        const at = (deep: number): number => (deep - begin) / (end - begin)
        p.wash([[0, as('#d8a876')], [at(20), as('#e3b684')], [at(lap * 0.45), as('#e6b985')], [at(lap * 0.74), as('#cf9b70')], [at(lap * 0.98), as('#a67c66')],
          [1, as('#7d7276')]], sand, [0, begin], [0, end], 0.5)
        p.block('#ffffff00', sand, 0.5)
        // The sun is low, on the far side: every little rise is bright in front of its own shade.
        const [lit, dim, dent] = [as('#ffe0ab'), as('#bb835d'), as('#97644c')]
        /** How low we look at the ground there. */
        const low = (deep: number): number => { const z = (7 * deep) / (HORIZON * 100 + deep); return 11.9 / (7 - z) ** 2 / (1 + deep * OPENS) }
        const beside = (points: readonly Pt[], by: number): Pt[] => down(points.map(([w, z]): Pt => [w + by, z]))
        const band = (points: readonly Pt[], wide: number, by = 0): Pt[] => [...beside(points, by - wide / 2), ...beside(points, by + wide / 2).reverse()]
        p.inside(sand, () => {
          for (let i = 0; i < 44; i++) {
            const d = 12 + hash(i * 3.1) * lap * 0.84
            const [x, y] = lies(-3.6 + hash(i * 7.7) * 7.2, d)
            const wide = (60 + hash(i * 5.9) * 150) * (1 + d * OPENS)
            p.lens(x, y, wide, 1.8 + d * 0.016, lit, 0.6).lens(x + wide * 0.05, y + 2.8 + d * 0.016, wide * 0.92, 2 + d * 0.018, dim, 0.34)
          }
          // Under the plants at both sides it is darker, and the wind has left it lying higher.
          for (const side of [-1, 1]) for (const wide of [0.34, 0.6]) p.fill(`${dent}30`, [...rim(side),
            ...Array.from({ length: 15 }, (_, i) => lies(side * (HALF - wide - 0.1 * Math.sin(i * 1.7 + wide * 9)), end - ((end - begin) * i) / 14))], 0)
          // Two carts of nets a day.
          for (const off of [0, 0.86]) {
            const way: Pt[] = [[-3.7 + off * 0.5, 0.16], [-2.95 + off * 0.7, 0.6], [-2.1 + off * 0.9, 1.3], [-1.75 + off, 2.4], [-1.7 + off, 4], [-1.7 + off, 5.4]]
            p.fill(`${dent}38`, band(way, 0.2), 0).fill(`${dent}40`, band(way, 0.075, -0.055), 0)
            p.line(beside(way, 0.12), 2.4, `${lit}a8`)
          }
          // A tyre with a good tread.
          const track: Pt[] = [[-3.6, 0.3], [-2.2, 0.74], [-0.96, 1.5], [-0.3, 2.6], [-0.16, 4.2], [-0.1, 5.4]]
          p.fill(`${dent}2c`, band(track, 0.1), 0)
          const middle = down(track)
          for (let i = 1, gone = 0; i < middle.length; i++) {
            const [[x0, y0], [x, y]] = [middle[i - 1]!, middle[i]!]
            const s = 1 + y * OPENS
            const [a, b] = [y - 1.6 * s * low(y), y + 1.4 * s * low(y)]
            for (gone += Math.hypot(x - x0, (y - y0) / low(y)); gone > 8 * s; gone -= 8 * s) p.line([[x - 5 * s, a], [x, b], [x + 5 * s, a]], 1.3 * s, `${dent}82`)
          }
          // Where they drag their round boat down to the sea every evening, the sand is as smooth as a table.
          const boat: Pt[] = [[2.62, 0.1], [2.56, 0.7], [2.3, 1.7], [2.06, 3], [2, 4.3], [2, 5.4]]
          p.fill(`${as('#f3ca93')}a8`, band(boat, 1.3), 0)
          for (const [off, wide, much] of [[-0.42, 1.8, '70'], [-0.22, 1.2, '58'], [-0.05, 1.8, '66'], [0.17, 1.2, '50'], [0.36, 1.8, '6c']] as const)
            p.line(down(boat.map(([w, z]): Pt => [w + off + Math.sin(z * 2 + off * 9) * 0.02, z])), wide, `${dim}${much}`)
          for (const side of [-1, 1]) {
            p.fill(`${dent}62`, band(boat, 0.09, side * 0.69), 0)
            p.line(beside(boat, side * 0.69 - 0.07), 3, lit)
          }
          const foot = (way: number, deep: number, long: number, left: boolean): void => flatOn(p, way, deep, low(deep), () => {
            const m = left ? -1 : 1
            const sole = curve(([[0, -0.5], [0.15, -0.4], [0.13 + 0.04 * m, -0.08], [0.22, 0.2], [0.1, 0.36], [-0.1, 0.36], [-0.22, 0.2], [0.04 * m - 0.13, -0.08],
              [-0.15, -0.4]] as const).map(([x, y]): Pt => [x * long, y * long]), true, 4)
            p.fill(`${lit}d0`, sole.map(([x, y]): Pt => [x * 1.14, y * 1.04 + long * 0.1]), 0).fill(`${dent}b8`, sole, 0)
            for (let i = 0; i < 5; i++) p.dot((0.18 - i * 0.09) * long * m, long * (0.46 - Math.abs(i - 1) * 0.022), long * (0.066 - i * 0.007), `${dent}b8`)
          }, left ? 0.1 : -0.1)
          // Somebody big and somebody small went to look at the sea. From half way on, somebody small was carried.
          const far = (7 * lap * 1.04) / (HORIZON * 100 + lap * 1.04)
          for (let i = 0, z = 0.42; z < far; i++, z += 0.31) {
            const mid = 0.02 + Math.sin(z * 1.3) * 0.1 - z * 0.05
            foot(mid + (i % 2 ? -0.13 : 0.13), slope(z), 27, i % 2 === 0)
            if (z < far * 0.56) for (const q of [0, 0.155]) foot(mid - 0.52 + ((i + (q ? 1 : 0)) % 2 ? -0.08 : 0.08), slope(z + q), 16, (i + (q ? 1 : 0)) % 2 === 0)
          }
          // The little crab rolls the beach into balls, all night long, and every morning the sea makes a beach of it again.
          flatOn(p, ...HOLE(lap), low(HOLE(lap)[1]) * 1.15, () => {
            for (let ray = 0; ray < 11; ray++) for (let i = 0; i < 5 + (ray % 3); i++) {
              const [a, r] = [ray * 0.571 + 0.2 + i * 0.05, 13 + i * 5.6]
              const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
              p.dot(x + 0.5, y + 1.5, 2.5, `${dent}b0`).dot(x, y, 2.2, as('#dba674')).dot(x - 0.4, y - 0.8, 1.2, lit)
            }
            p.fill(lit, oval(0, 1.6, 9.4, 8.4), 0).fill(as('#4a3038'), oval(0, 0, 8, 7), 0)
          })
          // Wet, and wetter.
          p.fill(`${as('#7f5648')}58`, tide(lap * 0.84, lap * 0.035, end, HALF + 1, 1.2), 0)
          p.fill(`${as('#6d4c4a')}60`, tide(lap * 0.95, lap * 0.03, end, HALF + 1, 4.1), 0)
          p.line(tide(lap * 0.84, lap * 0.035, end, HALF + 1, 1.2).slice(0, 49), 1.6, `${lit}90`)
          for (let i = 0; i < 40; i++) {
            const t = hash(i * 3.9 + 1)
            const [x, y] = lies(-3.6 + hash(i * 7.3) * 7.2, lap * (0.93 + t * 0.34))
            p.lens(x, y, (60 + hash(i * 2.7) * 190) * (0.7 + t * 0.6), 1.6 + hash(i * 1.9) * 2.8, as(['#ffd592', '#f7b98c', '#ffe6b8'][i % 3]!), 0.3 + hash(i * 6.1) * 0.42)
          }
          // What it brings, it leaves here.
          for (let i = 0; i < 16; i++) flatOn(p, -3.2 + hash(i * 6.7) * 6.6, lap * (0.83 + hash(i * 4.9) * 0.05), 0.6, () => {
            if (i % 4 === 0) p.fill(as('#fff0dc'), curve([[-3.4, 2], [0, -3], [3.6, 1.6]], true, 4), 0)
            else p.line(curve([[-7, 1], [-2, -2], [3, 1.4], [8, -1]], false, 4), 1.6, as(i % 3 ? '#6f5a3f' : '#55664a'))
          }, hash(i) * 3)
        })
        for (const side of [-1, 1]) p.line(rim(side).filter(([, y]) => y < lap), 1.8)
        // Bits of the black stone are still on their way down as well.
        for (let i = 0; i < 15; i++) {
          const [side, d] = [i % 2 ? 1 : -1, -20 + (i / 15) * lap * 1.05]
          const [x, y] = lies(side * (HALF + worn(d, side * HALF) - 0.06 - hash(i * 3.3) * 0.16), d)
          const s = (8 + hash(i * 5.7) * 11) * (1 + d * OPENS)
          const cut = (points: readonly Pt[]): Pt[] => points.map(([a, b]): Pt => [x + a * s, y + b * s])
          p.shape(as('#4a4154'), cut([[-1, 0], [-0.7, -0.62], [0.2, -0.76], [0.9, -0.4], [1, 0.2], [0.1, 0.42], [-0.8, 0.34]]), 1.9)
            .fill(as('#a06f6a'), cut([[-0.66, -0.56], [0.2, -0.7], [0.8, -0.38], [0.1, -0.18], [-0.7, -0.24]]), 0)
        }
      },
    },
    vine: {
      // The same beach morning glory as beside the road. It does not care where the road ends.
      w: 176, h: 34, under: 22,
      draw(p) {
        const run = curve([[-84, -4], [-44, 2], [-8, -5], [30, 5], [58, 2], [80, 12]], false, 5)
        p.fill(`${as('#6d4650')}50`, curve([[-80, 4], [-20, 0], [40, 8], [70, 14], [30, 18], [-50, 14]], true, 5), 0)
        p.line(run, 3.4).line(run, 1.6, '#8a7050')
        for (let i = 0; i < 21; i++) {
          const [x, y] = run[Math.floor((i / 21) ** 1.25 * run.length)]!
          leaf(p, x + (hash(i * 3) - 0.5) * 10, y - 7 * (1 - i / 24) + (hash(i * 5) - 0.5) * 13, (9.4 - i * 0.2) * (0.8 + hash(i) * 0.4), (hash(i * 7) - 0.5) * 1.8, hash(i * 1.7) < 0.55)
        }
        for (const [x, y, s] of [[-56, -16, 1.1], [-14, -14, 1.2], [36, -7, 0.9]] as const) p.at(x, y, () => {
          p.shape('#b765b0', curve([[-8, -1], [-6, -7], [0, -8.4], [6, -7], [8, -1], [3.4, 3], [0, 6.6], [-3.4, 3]], true, 4), 1.6)
            .fill('#e3a9da', curve([[-5, -3], [0, -7], [5, -3], [0, -1]], true, 3), 0).dot(0, -2.2, 2, '#6f2f78')
        }, hash(x) * 0.7 - 0.35, s)
      },
    },
    tuft: {
      w: 96, h: 50, under: 8,
      draw(p) {
        p.fill(`${as('#6d4650')}58`, oval(4, 3, 34, 6), 0)
        for (const [ink, more] of [[C.black, 1.8], ['', 0]] as const) for (let i = 0; i < 15; i++) {
          const [x, tall, lean] = [-20 + ((i * 0.618) % 1) * 40, 22 + hash(i * 3.1) * 24, (((i * 0.618) % 1) - 0.42) * 52 + hash(i) * 10]
          const blade = curve([[x, 2], [x + lean * 0.3, -tall * 0.6], [x + lean, -tall * (0.86 + hash(i * 2) * 0.14)]], false, 5)
          p.line(blade, 2.6 + more, ink || as(['#6f9560', '#93ad6c', '#4f7a58', '#d9b877'][i % 4]!))
        }
      },
    },
    husk: {
      // Somebody was thirsty.
      w: 66, h: 34, under: 12,
      draw(p) {
        p.fill(`${as('#6d4650')}66`, curve([[-24, 2], [6, -4], [32, 4], [20, 10], [-14, 9]], true, 5), 0)
        const shell = curve([[-23, -8], [-20, -20], [-6, -29], [10, -27], [22, -17], [23, -5], [12, 4], [-10, 4]], true, 5)
        p.shape(as('#a5744c'), shell, 2.2)
        p.inside(shell, () => {
          p.fill(as('#754a3c'), curve([[8, -34], [30, -30], [30, 8], [-14, 10], [4, -2], [14, -14]], true, 5), 0)
          for (let i = 0; i < 9; i++) p.line(curve([[-22 + i * 5, 5], [-20 + i * 5.2, -10], [-12 + i * 4, -30]], false, 4), 1.1, as(i % 2 ? '#c99a66' : '#6b4438'))
        })
        p.shape(as('#d9a66e'), oval(-4, -19, 14, 8), 1.9).shape(as('#fff6e2'), oval(-4, -18.6, 10.4, 5.6), 1.3).fill(as('#b9a58c'), oval(-2, -17.4, 7, 3.2), 0)
        // The straw is still in it.
        p.line([[-2, -17], [5, -36]], 3.6).line([[-2, -17], [5, -36]], 1.8, as('#e86a5a'))
      },
    },
    crab: {
      // A ghost crab: the colour of the sand, all eyes, and gone before you have seen him.
      w: 74, h: 40, under: 12,
      draw(p) {
        const pale = as('#f3dab0')
        p.fill(`${as('#6d4650')}70`, oval(1, 2, 26, 5), 0)
        for (const m of [-1, 1]) {
          for (const [x, y] of [[21, 1], [25, -3], [17, 4]] as const) {
            const leg: Pt[] = [[m * 9, -8], [m * (x - 5), y - 12], [m * x, y]]
            p.line(leg, 3).line(leg, 1.3, pale)
          }
          const big = m < 0 ? 1.25 : 0.85
          p.line([[m * 10, -9], [m * 17, -11], [m * 18, -16]], 4.4).line([[m * 10, -9], [m * 17, -11], [m * 18, -16]], 2.2, pale)
          const claw: Pt[] = [[-2.4, 2], [-4.6, -3], [-3.4, -9], [-0.8, -4], [0.6, -4], [3.6, -8.4], [4.2, -2.4], [2.2, 2]]
          p.at(m * 18, -17, () => p.shape(as('#fff0d4'), claw, 1.7), m * 0.3, big * m, big)
        }
        p.shape(pale, curve([[-13, -10], [-9, -18], [0, -19.6], [9, -18], [13, -10], [8, -3.4], [0, -2], [-8, -3.4]], true, 4), 2)
        p.fill(as('#d9a877'), curve([[2, -19], [13, -16], [13, -6], [2, -2], [8, -10]], true, 4), 0).line(curve([[-3.6, -6.4], [0, -5], [3.6, -6.4]], false, 4), 1.4)
        for (const m of [-1, 1]) stalk(p, m, -17, -1, pale)
      },
    },
    eyes: {
      w: 40, h: 26, under: 8,
      draw(p) {
        const pale = as('#f3dab0')
        for (const m of [-1, 1]) stalk(p, m, -1, 0.8, pale)
      },
    },
  }
}

type Mark = { gap: number; wide: number; gaps?: number; rough?: number; solid?: boolean; draw(g: CanvasRenderingContext2D, x: number, y: number, k: number, time: number, n: number): void }
const MARKS: Record<Exclude<Marks, 'none'>, Mark> = {
  calm: {
    gap: 1.5, wide: 1.8, rough: 9,
    draw(g, x, y, k, time, n) {
      const [s, lap] = [34 * k, Math.sin(time * 0.7 + n) * 5 * k]
      g.moveTo(x - s + lap, y)
      g.quadraticCurveTo(x + lap, y - 3 * k, x + s + lap, y)
    },
  },
  lens: {
    gap: 0.95, wide: 1, gaps: 0.3, rough: 26, solid: true,
    draw(g, x, y, k, time, n) {
      const [s, lap, thick] = [(16 + (n % 5) * 7) * k, Math.sin(time * 0.8 + n) * 5 * k, 2.1 * k + 0.5]
      g.moveTo(x - s + lap, y)
      g.quadraticCurveTo(x + lap, y - thick, x + s + lap, y)
      g.quadraticCurveTo(x + lap, y + thick, x - s + lap, y)
    },
  },
  waves: {
    gap: 1.15, wide: 2.2, gaps: 0.36, rough: 22,
    draw(g, x, y, k, time, n) {
      const [s, lap] = [17 * k, Math.sin(time * 1.4 + n) * 6 * k]
      g.moveTo(x - s * 2 + lap, y)
      g.quadraticCurveTo(x - s + lap, y - 9 * k, x + lap, y)
      g.quadraticCurveTo(x + s + lap, y - 9 * k, x + s * 2 + lap, y)
    },
  },
  paddy: {
    gap: 0.4, wide: 2.3, gaps: 0.04,
    draw(g, x, y, k, _time, n) {
      for (const d of [-7, -2.5, 2.5, 7]) {
        g.moveTo(x + d * 0.25 * k, y)
        g.quadraticCurveTo(x + d * 0.5 * k, y - 11 * k, x + d * 1.35 * k, y - (19 + (n % 3) * 2) * k)
      }
    },
  },
  grass: {
    gap: 0.42, wide: 2, rough: 12,
    draw(g, x, y, k, _time, n) {
      const lean = ((n % 5) - 2) * 1.4 * k
      g.moveTo(x - 3 * k, y)
      g.quadraticCurveTo(x - 4 * k, y - 8 * k, x - 7 * k + lean, y - 14 * k)
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 1 * k, y - 9 * k, x + 4 * k + lean, y - 17 * k)
    },
  },
  sand: {
    gap: 0.85, wide: 1.8, gaps: 0.3, rough: 20,
    draw(g, x, y, k) {
      g.moveTo(x - 13 * k, y)
      g.quadraticCurveTo(x, y - 7 * k, x + 13 * k, y)
    },
  },
  paving: {
    gap: 1.1, wide: 1.8,
    draw(g, x, y, k, _time, n) {
      g.moveTo(x, y)
      g.lineTo(x + (22 + (n % 4) * 9) * k, y)
    },
  },
  salt: {
    gap: 2.6, wide: 1.8,
    draw(g, x, y, k) {
      g.moveTo(x - 20 * k, y)
      g.lineTo(x, y - 24 * k)
      g.lineTo(x + 20 * k, y)
      g.moveTo(x - 27 * k, y)
      g.lineTo(x + 27 * k, y)
    },
  },
  stones: {
    gap: 0.7, wide: 1.9, gaps: 0.3, rough: 20,
    draw(g, x, y, k, _time, n) {
      const s = (6 + (n % 4) * 2.4) * k
      g.moveTo(x - s, y)
      g.quadraticCurveTo(x - s, y - s * 1.1, x, y - s * 1.1)
      g.quadraticCurveTo(x + s * 1.1, y - s, x + s, y)
    },
  },
}

export { blend }
