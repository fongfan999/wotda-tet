/**
 * Plays whole trips in a real browser, the ways people will: node scripts/playthrough.ts <folder for pictures> [case …]
 * The dev server must be running. Exits with an error if a trip does not end with a finished card.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { HANDS, Studio } from './studio.ts'

const PORT = process.env['PORT'] ?? '5188'

const [folder = 'playthrough', ...only] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
const CATCH = `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push('promise: ' + (e.reason?.message ?? e.reason)))`
const kept = (l: string, more = ''): string => `try { localStorage.setItem('home-for-tet', '{"lang":"${l}"${more}}') } catch {}`
const middle = (s: Studio, id: string): Promise<[number, number]> => s.run(`(() => { const r = document.querySelector('${id}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)

/** `known` has been home before. */
interface Case { size: [number, number, number]; touch?: boolean; lang: string; trip: number; known?: true; play(s: Studio): Promise<void> }
/** Until the page has got there by itself. */
const until = async (s: Studio, there: string, most = 20): Promise<void> => {
  for (let t = 0; t < most && !(await s.run(there)); t += 0.5) await s.run('__pass(0.5)')
}
const ride = (boldness: number, most = 400) => async (s: Studio): Promise<void> => {
  for (let t = 0; t < most && (await s.run('game.trip.phase')) === 'ride'; t += 5) await s.run(`__pass(5, () => __ride(${boldness}), 30)`)
}

const CASES: Record<string, Case> = {
  /** Arrows, R and Space to pack, Tab and Enter to leave, Space to ride. No mouse at all. */
  keyboard: { size: [1280, 720, 1], lang: 'en', trip: 7, async play(s) {
    await s.run(`window.__key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })); window.__hold = (on) => __key(on ? 'keydown' : 'keyup', 'Space'); 0`)
    await s.run(`__pass(2)`)
    await s.run(`__key('keydown', 'Enter'); __key('keyup', 'Enter'); __pass(4)`)
    for (const [i, x] of [-1.05, -1, -0.95, -0.3, -1, -0.95, -0.9, -1].entries()) {
      if (i === 3) await s.run(`__key('keydown', 'KeyR'); __pass(0.3)`)
      await s.run(`(async () => { for (let i = 0; i < 200 && Math.abs(game.view.hold.x - ${x}) > 0.03; i++) { const c = game.view.hold.x < ${x} ? 'ArrowRight' : 'ArrowLeft'; __key('keydown', c); await __pass(1 / 60); __key('keyup', c) } __key('keydown', 'Space'); __key('keyup', 'Space'); await __pass(1) })()`)
    }
    for (let i = 0; i < 12 && (await s.run('document.activeElement?.id')) !== 'go'; i++) await s.key('Tab')
    await s.key('Enter')
    await ride(1.2)(s)
  } },
  /** Real fingers on a phone: slide, let go, tap the button, hold to ride. */
  touch: { size: [390, 760, 2], touch: true, lang: 'vi', trip: 21, async play(s) {
    // Mum writes three times before you can answer.
    await until(s, `!document.querySelector('#answer').hidden`)
    const yes = await middle(s, '#answer')
    await s.finger('touchStart', ...yes)
    await s.finger('touchEnd')
    await until(s, '!game.view.inside')
    await s.run('__pass(1)')
    for (const x of [140, 150, 145, 250, 148, 150, 142]) {
      await s.finger('touchStart', 200, 300)
      await s.finger('touchMove', x, 310)
      await s.run('__pass(0.4)')
      await s.finger('touchEnd')
      await s.run('__pass(1)')
    }
    const go = await middle(s, '#go')
    await s.finger('touchStart', ...go)
    await s.finger('touchEnd')
    await s.run('__pass(0.2)')
    await s.finger('touchStart', 200, 400)
    await s.run('__pass(1.5)')
    if (!(await s.run('game.trip.speed > 1'))) throw new Error('Holding a finger down did not make the bike go.')
    await s.finger('touchEnd')
    await ride(1.1)(s)
  } },
  /** Straight home, with nothing on the bike. */
  empty: { size: [1024, 640, 1], lang: 'en', trip: 3, known: true, async play(s) {
    // Nobody can leave before something is tied on, unless there is nothing left to tie on.
    await s.run('(async () => { while (game.trip.next) { game.trip.drop(1.7, 0); await __pass(0.7, undefined, 30) } })()')
    await s.run('game.go(); 0')
    await ride(3)(s)
  } },
  /** So careful that midnight comes on the road. */
  midnight: { size: [844, 390, 1.5], touch: true, lang: 'vi', trip: 33, known: true, async play(s) {
    // Three hours lost on the way.
    await s.run('game.pack(9); game.ride(700); game.trip.late = 3; 0')
    for (let t = 0; t < 100 && (await s.run('game.trip.clock < 96.02')); t++) await s.run('__pass(1, () => __ride(0.5), 30)')
    if ((await s.run('game.trip.phase')) !== 'ride') throw new Error('Midnight did not come on the road.')
    await s.run('__pass(2.2, () => __ride(0.8))')
    writeFileSync(join(folder, 'midnight-road.png'), await s.shot())
    await ride(1)(s)
  } },
}

const results = await Promise.all(Object.entries(CASES).filter(([name]) => !only.length || only.includes(name)).map(async ([name, c]) => {
  const s = await Studio.open(`http://localhost:${PORT}/?trip=${c.trip}`, ...c.size, 5, c.touch, `${CATCH}; ${kept(c.lang, c.known ? ',"trips":1,"met":true' : '')}`)
  await s.run(HANDS)
  await s.run('__pass(0.5)')
  await c.play(s)
  const speech: string[] = []
  for (let i = 0; i < 260; i++) {
    await s.run('__pass(0.4, undefined, 30)')
    const said = await s.run<string>(`(() => { const b = document.querySelector('#bubble'); return b.hidden ? '' : b.textContent })()`)
    if (said && said !== speech.at(-1)) speech.push(said)
    if (i > 5 && (await s.run(`!!document.querySelector('#card img')?.complete`))) break
  }
  await s.run('__pass(1.5)')
  writeFileSync(join(folder, `${name}.png`), await s.shot())
  const card = await s.run<string>(`(async () => { const i = document.querySelector('#card img'); if (!i) return ''; const b = await (await fetch(i.src)).arrayBuffer(); let t = ''; for (const v of new Uint8Array(b)) t += String.fromCharCode(v); return btoa(t) })()`)
  if (card) writeFileSync(join(folder, `${name}-card.png`), Buffer.from(card, 'base64'))
  const [phase, packed, home, clock, buttons, errors] = await s.run<[string, number, number, number, string[], string[]]>(`[game.trip.phase, game.trip.packed.gifts.length, game.trip.arrived?.gifts.length, game.trip.clock, [...document.querySelectorAll('#card button')].map((b) => b.textContent), __errors]`)
  await s.close()
  const good = phase === 'home' && !!card && !errors.length
  return { good, line: `${good ? 'ok  ' : 'FAIL'} ${name.padEnd(9)} ${packed} packed, ${home} home, ${clock.toFixed(2)} h; ${buttons.join(' | ')}${errors.length ? `\n     errors: ${errors.join('; ')}` : ''}\n     said: ${speech.join(' / ')}` }
}))
for (const r of results) console.log(r.line)
process.exit(results.every((r) => r.good) ? 0 : 1)
