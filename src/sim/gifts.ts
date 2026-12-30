import { rng, shuffle } from './rng.ts'

/** Everything you can carry home. Sizes in metres, masses in kilograms, y pointing up. */
export type GiftId =
  | 'banhchung' | 'kumquat' | 'peach' | 'fridge' | 'washer' | 'tv' | 'rice' | 'soda' | 'hens' | 'goat'
  | 'fish' | 'melon' | 'speaker' | 'stools' | 'fan' | 'teddy' | 'blanket' | 'cookies' | 'suitcase' | 'jug'

export interface Part {
  /** Half width, half height, then the centre. */
  box?: readonly [number, number, number?, number?]
  /** Radius, then the centre. */
  ball?: readonly [number, number?, number?]
  /** Convex outline, counter-clockwise. */
  poly?: readonly (readonly [number, number])[]
  /** Share of the gift's mass. Parts must add up to 1. */
  share: number
}

export interface GiftSpec {
  mass: number
  w: number
  h: number
  grip: number
  bounce: number
  parts: readonly Part[]
}

const box = (w: number, h: number): readonly Part[] => [{ box: [w / 2, h / 2], share: 1 }]
/** A box with its corners cut, for soft or rounded things. */
const soft = (w: number, h: number, c: number): readonly Part[] => {
  const x = w / 2
  const y = h / 2
  return [{ poly: [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]], share: 1 }]
}

export const GIFTS: Record<GiftId, GiftSpec> = {
  banhchung: { mass: 6, w: 0.46, h: 0.38, grip: 0.8, bounce: 0, parts: box(0.46, 0.38) },
  kumquat: {
    mass: 13, w: 0.74, h: 1.08, grip: 0.7, bounce: 0.05,
    parts: [
      { box: [0.17, 0.16, 0, -0.38], share: 0.74 },
      { ball: [0.36, 0, 0.18], share: 0.26 },
    ],
  },
  peach: {
    mass: 7, w: 0.72, h: 1.14, grip: 0.7, bounce: 0,
    parts: [
      { box: [0.11, 0.18, 0, -0.39], share: 0.8 },
      { poly: [[-0.04, -0.21], [0.04, -0.21], [0.32, 0.2], [0.24, 0.5], [-0.2, 0.52], [-0.33, 0.22]], share: 0.2 },
    ],
  },
  fridge: { mass: 36, w: 0.6, h: 1.24, grip: 0.65, bounce: 0, parts: box(0.6, 1.24) },
  washer: { mass: 34, w: 0.6, h: 0.66, grip: 0.65, bounce: 0, parts: box(0.6, 0.66) },
  tv: { mass: 10, w: 0.98, h: 0.6, grip: 0.65, bounce: 0, parts: box(0.98, 0.6) },
  rice: { mass: 25, w: 0.8, h: 0.4, grip: 0.95, bounce: 0, parts: soft(0.8, 0.4, 0.09) },
  soda: { mass: 10, w: 0.46, h: 0.3, grip: 0.75, bounce: 0, parts: box(0.46, 0.3) },
  hens: { mass: 5, w: 0.58, h: 0.46, grip: 0.8, bounce: 0.1, parts: [{ poly: [[-0.29, -0.23], [0.29, -0.23], [0.27, 0.02], [0.15, 0.2], [0, 0.23], [-0.15, 0.2], [-0.27, 0.02]], share: 1 }] },
  goat: {
    mass: 20, w: 0.86, h: 0.78, grip: 0.9, bounce: 0.05,
    parts: [
      { box: [0.29, 0.29, -0.06, -0.1], share: 0.85 },
      { box: [0.13, 0.15, 0.28, 0.24], share: 0.15 },
    ],
  },
  fish: { mass: 3, w: 0.4, h: 0.4, grip: 0.5, bounce: 0.35, parts: [{ ball: [0.2], share: 1 }] },
  melon: { mass: 7, w: 0.4, h: 0.4, grip: 0.7, bounce: 0.1, parts: [{ ball: [0.2], share: 1 }] },
  speaker: { mass: 18, w: 0.44, h: 0.86, grip: 0.75, bounce: 0, parts: box(0.44, 0.86) },
  stools: { mass: 5, w: 0.46, h: 0.64, grip: 0.6, bounce: 0.1, parts: [{ poly: [[-0.23, -0.32], [0.23, -0.32], [0.17, 0.32], [-0.17, 0.32]], share: 1 }] },
  fan: {
    mass: 5, w: 0.5, h: 1.0, grip: 0.65, bounce: 0.05,
    parts: [
      { box: [0.17, 0.04, 0, -0.46], share: 0.55 },
      { box: [0.03, 0.2, 0, -0.22], share: 0.1 },
      { ball: [0.25, 0, 0.25], share: 0.35 },
    ],
  },
  teddy: {
    mass: 4, w: 0.7, h: 0.84, grip: 0.95, bounce: 0.3,
    parts: [
      { ball: [0.3, 0, -0.12], share: 0.6 },
      { ball: [0.22, 0, 0.2], share: 0.3 },
      { box: [0.3, 0.07, 0, -0.35], share: 0.1 },
    ],
  },
  blanket: { mass: 5, w: 0.76, h: 0.42, grip: 1, bounce: 0, parts: soft(0.76, 0.42, 0.1) },
  cookies: { mass: 1.5, w: 0.34, h: 0.14, grip: 0.7, bounce: 0.05, parts: box(0.34, 0.14) },
  suitcase: { mass: 14, w: 0.72, h: 0.5, grip: 0.7, bounce: 0, parts: box(0.72, 0.5) },
  jug: { mass: 19, w: 0.3, h: 0.5, grip: 0.65, bounce: 0.05, parts: soft(0.3, 0.5, 0.05) },
}

export const GIFT_IDS = Object.keys(GIFTS) as GiftId[]

/** How many gifts wait on the pavement for each trip. */
export const TRIP_GIFTS = 14

/**
 * The order gifts are handed to you. It opens with something flat, so the first drop goes well. The goat always comes, and early enough
 * that nobody leaves without having seen it: 2027 is its year.
 */
export function giftQueue(seed: number): GiftId[] {
  const r = rng(seed ^ 0x9e3779b9)
  const [first, ...bases] = shuffle(r, ['blanket', 'rice', 'suitcase'] as const)
  const rest = shuffle(r, GIFT_IDS.filter((id) => id !== first && id !== 'goat' && !bases.includes(id as never)))
  const middle = shuffle(r, [...bases, ...rest.slice(0, TRIP_GIFTS - 4)])
  middle.splice(3 + Math.floor(r() * 2), 0, 'goat')
  return [first!, ...middle]
}
