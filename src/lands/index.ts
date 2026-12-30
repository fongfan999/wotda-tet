import { placeAt, type Scenery } from '../sim/road.ts'
import { land as city } from './city.ts'
import type { Land } from './land.ts'

/** The places that have come so far. Saigon comes with the game itself. */
export const LANDS: Partial<Record<Scenery, Land>> = { city }

/** Whether everybody is in a raincoat here. */
export const rains = (x: number): boolean => !!LANDS[placeAt(x).id]?.light.rain

/** Every other place is a file of its own, in the order of the road. */
export const LAND_FILES: Partial<Record<Scenery, () => Promise<{ land: Land }>>> = {
  rubber: () => import('./rubber.ts'),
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
