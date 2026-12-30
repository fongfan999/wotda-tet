// Looks for trips that make a good picture: node scripts/find.ts <x> <from seed> <count> <gifts,gifts>
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { careful } from '../src/dev.ts'
import { GIFTS } from '../src/sim/gifts.ts'
import { rng } from '../src/sim/rng.ts'
import { Trip } from '../src/sim/trip.ts'

interface Found { seed: number; n: number; aboard: number; top: string; high: number; crooked: number; ids: string }
if (!isMainThread) {
  const { jobs, x } = workerData as { jobs: [number, number][]; x: number }
  for (const [seed, n] of jobs) {
    const t = new Trip(seed, { first: rng(seed ^ 0x7a11)() < 0.22, maiden: false, known: true })
    for (let i = 0; i < 60; i++) t.step()
    t.drain()
    const by = careful(() => t, () => t.go(), () => undefined)
    by.pack(n)
    for (let i = 0; i < 72; i++) t.step()
    by.ride(x)
    const on = t.aboard.map((k) => ({ id: k.id, y: k.body.getPosition().y - t.road.y(t.x) + GIFTS[k.id].h / 2, a: k.body.getAngle() - t.chassis.getAngle() }))
    if (!on.length) continue
    const top = on.reduce((a, b) => (b.y > a.y ? b : a))
    const off = (a: number): number => { const q = Math.abs(((a * 180) / Math.PI) % 90); return Math.min(q, 90 - q) }
    parentPort!.postMessage({ seed, n, aboard: on.length, top: top.id, high: +top.y.toFixed(2), crooked: +(on.reduce((s, k) => s + off(k.a), 0) / on.length).toFixed(1), ids: on.map((k) => k.id).join(' ') } satisfies Found)
  }
} else {
  const [x = '437', from = '1', count = '80', gifts = '8,10,12'] = process.argv.slice(2)
  const jobs = Array.from({ length: Number(count) }, (_, i) => gifts.split(',').map((n) => [Number(from) + i, Number(n)] as [number, number])).flat()
  const found: Found[] = []
  const threads = 6
  await Promise.all(Array.from({ length: threads }, (_, t) => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { x: Number(x), jobs: jobs.filter((_, i) => i % threads === t) } })
    w.on('message', (m: Found) => found.push(m)).on('error', fail).on('exit', () => done())
    setTimeout(() => void w.terminate(), 52_000)
  })))
  const good = found.filter((f) => f.ids.includes('goat') && f.aboard >= 6).sort((a, b) => (b.top === 'goat' ? 6 : 0) + b.aboard * 1.6 - b.crooked - ((a.top === 'goat' ? 6 : 0) + a.aboard * 1.6 - a.crooked))
  console.log(found.length, 'of', jobs.length, 'trips')
  for (const f of good.slice(0, 16)) console.log(JSON.stringify(f))
}
