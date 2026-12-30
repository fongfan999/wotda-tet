import { HOME } from './sim/route.ts'

/** South of the Ngang Pass he is "ba". North of it he is "bố". */
export const SOUTH = HOME.tongue === 'nam' || (HOME.tongue === 'trung' && HOME.bloom === 'mai')
const SWAPS: readonly (readonly [RegExp, string])[] = [
  ...(HOME.tongue === 'nam' ? ([[/(?<!\p{L})mẹ(?!\p{L})/gu, 'má'], [/(?<!\p{L})Mẹ(?!\p{L})/gu, 'Má']] as const) : []),
  ...(SOUTH ? ([[/(?<!\p{L})bố(?!\p{L})/gu, 'ba'], [/(?<!\p{L})Bố(?!\p{L})/gu, 'Ba']] as const) : []),
]
/** Your own mother and father, by the name they have where you are from. */
export const kin = (words: string): string => SWAPS.reduce((all, [from, to]) => all.replace(from, to), words)
/** One of three ways to say it: in the north, in the south, in the centre. */
export const ways = (bac: string, nam?: string, trung?: string): string => kin((HOME.tongue === 'nam' ? nam : HOME.tongue === 'trung' ? trung ?? (SOUTH ? nam : undefined) : undefined) ?? bac)
