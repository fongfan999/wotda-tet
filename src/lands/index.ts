import { PLACES, placeAt, type Scenery } from '../sim/road.ts'
import { land as city } from './city.ts'
import type { Land } from './land.ts'

/** The places that have come so far. Saigon comes with the game itself. */
export const LANDS: Partial<Record<Scenery, Land>> = { city }

/** Whether everybody is in a raincoat here. */
export const rains = (x: number): boolean => !!LANDS[placeAt(x).id]?.light.rain

/** Every other place is a file of its own. */
const FILES: Partial<Record<Scenery, () => Promise<{ land: Land }>>> = {
  rubber: () => import('./rubber.ts'),
  vungtau: () => import('./vungtau.ts'),
  vinhhy: () => import('./vinhhy.ts'),
  eogio: () => import('./eogio.ts'),
  lyson: () => import('./lyson.ts'),
  lam: () => import('./lam.ts'),
  halong: () => import('./halong.ts'),
  terraces: () => import('./terraces.ts'),
  highland: () => import('./highland.ts'),
  mekong: () => import('./mekong.ts'),
  market: () => import('./market.ts'),
  dunes: () => import('./dunes.ts'),
  cham: () => import('./cham.ts'),
  bay: () => import('./bay.ts'),
  cape: () => import('./cape.ts'),
  mai: () => import('./mai.ts'),
  lantern: () => import('./lantern.ts'),
  dragon: () => import('./dragon.ts'),
  pass: () => import('./pass.ts'),
  river: () => import('./river.ts'),
  caves: () => import('./caves.ts'),
  doong: () => import('./doong.ts'),
  ngang: () => import('./ngang.ts'),
  karst: () => import('./karst.ts'),
  village: () => import('./village.ts'),
  morning: () => import('./morning.ts'),
}
/** Those on your way home, in the order of the road, and the morning after. */
export const LAND_FILES: typeof FILES = Object.fromEntries([...PLACES.map((p) => p.id), 'morning' as const].filter((id) => FILES[id]).map((id) => [id, FILES[id]]))
