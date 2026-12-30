// The road goes to wherever home is, and has to know that before anything else is loaded: import this first. QUE=can-tho node scripts/…
import { USUAL, homeOf, settle } from '../src/sim/homes.ts'

const que = process.env['QUE'] ?? USUAL
if (!homeOf(que)) throw new Error(`Nobody is from ${que}. The names are in src/sim/homes.ts, without marks and with dashes: ha-noi, can-tho.`)
settle(que)
