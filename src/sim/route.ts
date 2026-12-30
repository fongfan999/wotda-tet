import { USUAL, homeOf, type Home } from './homes.ts'

/** Where you are from. The whole road is laid for it when this file is first read, so whoever wants another home has to begin anew. */
export const HOME: Home = homeOf((globalThis as { QUE?: string }).QUE) ?? homeOf(USUAL)!
