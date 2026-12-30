import type { Cut } from '../lands/land.ts'

/** A wheel: its hub in front of the middle and above the road, and how big it is, in centimetres. Drawn under the figure, and it turns. */
export interface Wheel { x: number; r: number }

/**
 * Somebody you meet, drawn like a cut of a place: from -w/2 to w/2 and from -h to `under`, standing on y = 0, y down, looking to the right.
 * People on wheels leave the wheels out and say where they are.
 */
export interface Figure extends Cut {
  wheels?: readonly Wheel[]
}

/** Everybody in one file. They are printed together, shortly before they are needed. */
export interface Company {
  cuts: Record<string, Figure>
}
