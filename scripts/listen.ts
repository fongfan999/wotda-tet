/** Records the sound of one whole trip, from the room to the flute: PORT=… node scripts/listen.ts <seed> <out.wav> [store json] [hometown]
 *  The trip is over in a minute, but putting its sound together takes several, and more the longer the road is. */
import { writeFileSync } from 'node:fs'
import { HANDS, Studio } from './studio.ts'

const [seed = '7', out = 'trip.wav', store = '{}', que = 'ha-noi'] = process.argv.slice(2)
const s = await Studio.open(`http://localhost:${process.env['PORT'] ?? '5188'}/?que=${que}&trip=${seed}`, 320, 200, 1, 330, false, `try { localStorage.setItem('home-for-tet', '${store}') } catch {}`)
await s.run(HANDS)
const marks: string[] = []
let t = 0
const mark = (what: string): unknown => marks.push(`${t.toFixed(1).padStart(6)} ${what}`)
const tick = async (seconds: number, each = ''): Promise<void> => {
  await s.run(`__pass(${seconds}, () => { ${each} }, 30)`)
  t += seconds
}
const poke = (x: number): Promise<unknown> => s.run(`__touch('pointermove', ${x}); __touch('pointerdown', ${x}); __touch('pointerup', ${x}); 0`)
await s.run('__pass(0.5)')
// Whatever is asked for is written down, with the moment.
await s.run(`window.__asked = []; {
  const every = new Set(['play', 'putter', 'grind', 'tone', 'hiss', 'voice', 'constructor', 'awake', 'wake', 'hush', 'compose', 'mute', 'rest', 'rehearse'])
  const kind = Object.getPrototypeOf(game.sound)
  for (const name of Object.getOwnPropertyNames(kind)) {
    if (every.has(name)) continue
    const old = kind[name]
    kind[name] = function (...a) { __asked.push([window.__audio?.currentTime ?? 0, name, ...a.map((v) => v && typeof v === 'object' ? [v.kind, v.beat, v.id, v.force?.toFixed?.(0)].filter(Boolean).join(' ') : v)].join(' ')); return old.apply(this, a) }
  }
}; 0`)
await s.run(`__zero(); 0`)
await poke(160)
mark('room')
await tick(4)
for (let i = 0; i < 30 && (await s.run('game.view.inside')); i++) await tick(1, `document.querySelector('#answer:not([hidden])')?.click()`)
await tick(4)
mark('packing')
await s.run('game.pack(9); 0')
await tick(8)
mark('go')
await s.run(`game.go(); 0`)
let place = ''
let beat = ''
while (t < 300 && (await s.run<string>('game.trip.phase')) === 'ride') {
  await tick(0.5, '__ride(1)')
  const [now, dad] = await s.run<[string, string]>('[game.view.region, game.trip.dad.beat]')
  if (now !== place) mark((place = now))
  if (dad !== beat) mark(`dad: ${(beat = dad)}`)
}
mark(`home, ${await s.run('game.trip.aboard.length')} gifts`)
let late = false
for (let i = 0; i < 260 && !(await s.run<boolean>('!!document.querySelector("#card img")')); i++) {
  await tick(0.5)
  if (!late && (await s.run<number>('game.trip.clock')) >= 96) mark('midnight'), (late = true)
  if (await s.run('!!document.querySelector("#tets[open]")')) mark('how many Tếts'), await tick(6), await s.run('document.querySelector("#tets .quiet button:last-child").click(); 0')
  if (await s.run('!document.querySelector("#notYet").hidden')) await s.run('document.querySelector("#notYet").click(); 0')
}
mark('the card')
await tick(26)
writeFileSync(out, await s.sound(t))
writeFileSync(out.replace(/\.wav$/, '-asked.txt'), (await s.run<string[]>('__asked')).join('\n'))
await s.close()
console.log(marks.join('\n'), `\n${t.toFixed(1)} s written to ${out}`)
process.exit()
