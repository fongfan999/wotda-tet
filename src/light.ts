import type { Stops } from './art/ink.ts'
import type { Light } from './lands/land.ts'

export type Rgb = readonly [number, number, number]
export const rgb = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as unknown as Rgb
export const css = ([r, g, b]: Rgb): string => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`
export const between = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i]! - v) * t) as unknown as Rgb

/** How finely a sky is kept, from top to horizon. */
const STEPS = 9

export function sample(stops: Stops, at: number): Rgb {
  const i = stops.findIndex(([t]) => t >= at)
  if (i < 0) return rgb(stops.at(-1)![1])
  if (!i) return rgb(stops[0]![1])
  const [[t0, a], [t1, b]] = [stops[i - 1]!, stops[i]!]
  return between(rgb(a), rgb(b), (at - t0) / (t1 - t0 || 1))
}

/** The light at one moment: a sky in nine steps, and what it does to everything under it. */
export interface Moment {
  sky: readonly Rgb[]
  haze: Rgb
  tint: Rgb
  coat: Rgb
  dark: number
}

export const momentOf = (l: Light): Moment => ({
  sky: Array.from({ length: STEPS }, (_, i) => sample(l.sky, i / (STEPS - 1))),
  haze: rgb(l.haze), tint: rgb(l.tint), coat: l.coat ? rgb(l.coat) : between(rgb(l.tint), [255, 255, 255], 0.55), dark: l.dark,
})

export function mixed(a: Moment, b: Moment, t: number): Moment {
  if (t <= 0) return a
  if (t >= 1) return b
  return { sky: a.sky.map((c, i) => between(c, b.sky[i]!, t)), haze: between(a.haze, b.haze, t), tint: between(a.tint, b.tint, t), coat: between(a.coat, b.coat, t), dark: a.dark + (b.dark - a.dark) * t }
}

/** What the page has to know of the picture: how dark it is, the colour behind the words, how bright that is, and the colour of the very top. */
export interface Air { dark: number; sky: string; bright: number; top: string }

export const airOf = (dark: number, words: Rgb, top: Rgb): Air => ({ dark, sky: css(words), bright: brightness(words), top: css(top) })

/** How bright a colour is to the eye, 0 to 1, as the rules for readable pages reckon it. */
export const brightness = (c: Rgb): number => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as unknown as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The sky at a height (0 top, 1 horizon) as you see it, once the tint has been printed over it. */
export function seen(m: Moment, at: number): Rgb {
  const f = Math.min(STEPS - 1.001, Math.max(0, at * (STEPS - 1)))
  const i = Math.floor(f)
  return between(m.sky[i]!, m.sky[i + 1]!, f - i).map((v, k) => (v * m.tint[k]!) / 255) as unknown as Rgb
}
