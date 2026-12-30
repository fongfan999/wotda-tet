/**
 * Two kinds of people who do not ride the way the game expects: those who never let go, and those who only ever tap.
 * Nobody may be run over, and everybody has to get home.  node scripts/stubborn.ts <held|taps> [from seed] [count]
 */
import { DT, Trip } from '../src/sim/trip.ts'
import { goodSpot } from '../src/sim/spot.ts'

const [mode = 'held', from = '1', count = '12'] = process.argv.slice(2)
const pack = (t: Trip, most = 99): void => {
  for (let i = 0; i < most && t.next; i++) {
    const g = goodSpot(t)
    t.drop(g.x, g.turns)
    for (let k = 0; k < 104; k++) t.step()
  }
  t.go()
}
if (mode === 'held') {
  const rows: Record<string, { n: number; through: number; nearest: number }> = {}
  const times: number[] = []
  let home = 0
  let shouted = 0
  for (let seed = Number(from); seed < Number(from) + Number(count); seed++) {
    const t = new Trip(seed)
    pack(t)
    t.gas = true
    const seen = new Set<unknown>()
    const over = new Set<unknown>()
    let s = 0
    for (; t.phase === 'ride' && s < 400; s += DT) {
      t.step()
      for (const e of t.drain()) if (e.kind === 'stand') shouted = Math.max(shouted, e.shout)
      for (const c of t.crossings) {
        const r = (rows[c.hazard.kind] ??= { n: 0, through: 0, nearest: 9 })
        if (!seen.has(c) && Math.abs(c.hazard.x - t.x) < 6) seen.add(c), r.n++
        if (c.progress > 0 && c.progress < 1) r.nearest = Math.min(r.nearest, Math.max(0, c.hazard.x - t.x))
        if (!over.has(c) && c.progress > 0 && c.progress < 1 && t.x > c.hazard.x) over.add(c), r.through++
      }
      const officer = t.meetings.find((m) => m.who === 'police')!
      const p = (rows['police'] ??= { n: 0, through: 0, nearest: 9 })
      if (officer.state === 'on' && !seen.has(officer)) seen.add(officer), p.n++
      if (officer.state === 'on' && officer.beat !== 'go' && officer.beat !== 'gone') {
        p.nearest = Math.min(p.nearest, Math.max(0, officer.x - t.x))
        if (t.x > officer.x && !over.has(officer)) over.add(officer), p.through++
      }
    }
    if (t.phase === 'home') home++
    times.push(s)
  }
  for (const [k, r] of Object.entries(rows)) console.log(`${k.padEnd(8)} met ${r.n}, ridden through ${r.through}, nearest ${r.nearest.toFixed(2)} m`)
  console.log(`${home} of ${times.length} home, in ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s, shouts heard: ${shouted + 1}`)
} else {
  let stuck = 0
  let most = 0
  let all = 0
  for (const [on, off] of [[0.15, 0.45], [0.08, 0.3], [0.3, 0.9], [0.1, 0.6], [0.2, 1], [0.5, 1], [0.05, 0.5]] as const)
    for (const [seed, n] of ([[1, 7], [21, 10], [5, 14]] as const).filter((_, i) => i === Number(from) - 1 || count === 'all')) {
      const t = new Trip(seed)
      pack(t, n)
      let [s, best, since, worst, where] = [0, -1, 0, 0, 0]
      for (; t.phase === 'ride' && s < 500; s += DT) {
        t.gas = s % (on + off) < on
        t.step()
        if (t.x > best + 0.5) [best, since] = [t.x, s]
        else if (s - since > worst && !t.meetings.some((m) => (m.who === 'police' || m.who === 'dad') && m.state === 'on')) [worst, where] = [s - since, t.x]
      }
      all++
      most = Math.max(most, s)
      if (t.phase !== 'home') stuck++
      const near = t.road.hazards.filter((h) => Math.abs(h.x - where) < 5).map((h) => h.kind).join()
      if (t.phase !== 'home' || worst > 9 || s > 300) console.log(`tap ${on}/${off}, trip ${seed}, ${n} gifts: ${t.phase === 'home' ? 'home' : 'STUCK'} after ${s.toFixed(0)} s, stood ${worst.toFixed(0)} s at ${where.toFixed(0)} m near ${near}`)
    }
  console.log(`${stuck} of ${all} stuck, the slowest took ${most.toFixed(0)} s`)
}
