// Plays many trips at once and prints how they went.
// node scripts/trips.ts [trips per rider] ['{"hold":16}' to try other values from src/sim/feel.ts]
// QUE=can-tho is the road to somewhere else than Hà Nội, and YEARS=5 how often they have been home before: every year is a little harder.
import './que.ts'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { FEEL } from '../src/sim/feel.ts'
import { MIDNIGHT } from '../src/sim/trip.ts'
import { play, type Outcome, type Packer, type Rider } from './bots.ts'
import { HOME } from '../src/sim/route.ts'

type Job = [seed: number, packer: Packer, rider: Rider]
const STYLES = ([['sure', 'ace'], ['sure', 'hopper'], ['sure', 'person'], ['sure', 'careful'], ['sure', 'flat out'], ['careful', 'hopper'], ['careless', 'person'], ['careful', 'patient']] as [Packer, Rider][]).filter(([p, r]) => !process.env.ONLY || process.env.ONLY.includes(p + '+' + r))

if (!isMainThread) {
  const { jobs, feel } = workerData as { jobs: Job[]; feel: Partial<typeof FEEL> }
  Object.assign(FEEL, feel)
  for (const job of jobs) parentPort!.postMessage([job, play(...job, 99, Number(process.env.YEARS ?? 1))])
} else {
  const each = Number(process.argv[2] ?? 16)
  const feel = JSON.parse(process.argv[3] ?? '{}') as Partial<typeof FEEL>
  const jobs: Job[] = STYLES.flatMap(([p, r]) => Array.from({ length: each }, (_, i): Job => [i + 1, p, r]))
  const threads = Math.max(1, Math.min(Number(process.env.THREADS ?? 8), availableParallelism() - 2))
  const results: [Job, Outcome][] = []
  const started = performance.now()
  await Promise.all(
    Array.from({ length: threads }, (_, t) => new Promise<void>((done, fail) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { feel, jobs: jobs.filter((_, i) => i % threads === t) } })
      w.on('message', (m: [Job, Outcome]) => results.push(m)).on('error', fail).on('exit', () => done())
    })),
  )
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)
  const at = (xs: number[], q: number): number => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * q)] ?? 0
  const hm = (h: number): string => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`
  console.log(`Home to ${HOME.name}, ${HOME.km} km, after ${process.env.YEARS ?? 1} years.`)
  console.log('packing   riding    packed  home  kept   home p10/p50/p90  empty  arrives  after midnight  stuck  all  brought back  left  envelopes')
  for (const [p, r] of STYLES) {
    const o = results.filter(([j]) => j[1] === p && j[2] === r).map(([, x]) => x)
    const home = o.map((x) => x.home)
    console.log(
      p.padEnd(9), r.padEnd(9), mean(o.map((x) => x.packed)).toFixed(1).padStart(5), mean(home).toFixed(1).padStart(6),
      `${Math.round((100 * mean(home)) / mean(o.map((x) => x.packed)))}%`.padStart(5),
      `${at(home, 0.1)}/${at(home, 0.5)}/${at(home, 0.9)}`.padStart(13), String(home.filter((x) => !x).length).padStart(9),
      hm(mean(o.map((x) => x.clock))).padStart(9), String(o.filter((x) => x.clock > MIDNIGHT).length).padStart(10), String(o.filter((x) => x.stuck).length).padStart(11),
      String(o.filter((x) => x.home >= x.packed).length).padStart(5), mean(o.map((x) => x.returned)).toFixed(1).padStart(9), `${mean(o.map((x) => x.left)).toFixed(0)} s`.padStart(9), `${Math.round(100 * mean(o.map((x) => x.envelopes)))}%`.padStart(8),
    )
  }
  const by: Record<string, number> = {}
  for (const [, o] of results) for (const [k, n] of Object.entries(o.lostBy)) by[k] = (by[k] ?? 0) + n
  console.log(`seconds on the road: ${STYLES.map(([p, r]) => `${r} ${mean(results.filter(([j]) => j[1] === p && j[2] === r).map(([, x]) => x.seconds)).toFixed(0)}`).join(', ')}`)
  console.log('lost near:', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '))
  console.log(`${results.length} trips on ${threads} threads in ${((performance.now() - started) / 1000).toFixed(1)} s`)
}
