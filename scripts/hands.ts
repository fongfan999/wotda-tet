/**
 * What hands really do: two thumbs, slow presses, a palm on the edge, Space after a click, a phone set to large text.
 * node scripts/hands.ts [part of a name …]   The dev server must be running (PORT, or 5188). Exits with an error if anything goes wrong.
 */
import { HOUSE_X } from '../src/sim/meetings.ts'
import { HANDS, Studio } from './studio.ts'

const PORT = process.env['PORT'] ?? '5188'

const only = process.argv.slice(2)
const BEFORE = `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push('promise: ' + (e.reason?.message ?? e.reason))); try { localStorage.setItem('home-for-tet', '{"lang":"en","muted":true,"trips":1,"met":true}') } catch {}`
/** Somebody who has never been here before. */
const NEW = `try { localStorage.setItem('home-for-tet', '{"lang":"en","muted":true}') } catch {}`

/** Plays, then says whether all went well and what happened. */
type Case = (s: Studio) => Promise<[boolean, string]>
/** What there is on the page before anybody comes, and which address they come to. */
interface Page { url?: string; before?: string; play: Case }

/** What is a tap, a click or neither, the browser decides by the real clock, not by the studio's. */
const real = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))
const middle = (s: Studio, q: string): Promise<[number, number]> => s.run(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
const words = (s: Studio, q: string): Promise<string> => s.run(`document.querySelector('${q}').textContent`)
const dropped = (s: Studio): Promise<number> => s.run('game.trip.gifts.length')
const turned = (s: Studio): Promise<number> => s.run('game.view.hold.turns')
/** Over the rack, where gifts belong. */
const rack = (s: Studio): Promise<[number, number]> => s.run(`(() => { const p = game.view.toPage(-0.72, 1.6); return [p.x, p.y] })()`)

const [ABOUT, LANGUAGE, MUTE] = [1, 2, 3].map((n) => `#tools button:nth-child(${n})`) as [string, string, string]
const mute = (s: Studio): Promise<string> => s.run(`document.querySelector('${MUTE}').getAttribute('aria-label')`)
/** Until something is so, or so many seconds have gone by. */
async function until(s: Studio, what: string, most: number, each = '', fps = 30): Promise<boolean> {
  for (let t = 0; t < most; t += 0.5) {
    if (await s.run(`!!(${what})`)) return true
    await s.run(`__pass(0.5, () => { ${each} }, ${fps})`)
  }
  return s.run(`!!(${what})`)
}

/** The phone rings, the browser drops the page, and a while later you open it again. */
async function comeBack(s: Studio, trip = 423): Promise<void> {
  await s.run(`Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange')); sessionStorage.ride = localStorage.getItem('home-for-tet'); window.__old = true`)
  await s.send('Page.navigate', { url: `http://localhost:${PORT}/?trip=${trip}` })
  for (let i = 0; i < 400 && !(await s.run('window.__tick?.(16), !window.__old && !!window.game').catch(() => false)); i++) await real(25)
  await s.run(`${HANDS}; 0`)
}
/** What was noted, and what has become of it since. */
const noted = (change = ''): string => `try { if (sessionStorage.ride) { const all = JSON.parse(sessionStorage.ride), { ride } = all; ${change}; localStorage.setItem('home-for-tet', JSON.stringify(all)) } } catch {}`

/** Phones make no click out of a slow press. This Chrome does, unless told not to. */
async function press(s: Studio, q: string, ms = 60, id = 0, click = true): Promise<void> {
  await s.run(`window.__noClick = ${!click}; window.__clicks ??= (addEventListener('click', (e) => __noClick && e.isTrusted && e.stopImmediatePropagation(), { capture: true }), 1)`)
  await s.finger('touchStart', ...(await middle(s, q)), id)
  await real(ms)
  await s.run(`__pass(${ms / 1000})`)
  await s.finger('touchEnd', 0, 0, id)
  await real(120)
  await s.run('__pass(0.3)')
}

/** Home, and through all of it by somebody who taps as fast as they can, until something is so. */
async function hurry(s: Studio, what: string, most: number): Promise<boolean> {
  for (let t = 0; t < most; t += 0.3) {
    if (await s.run(`!!(${what})`)) return true
    await s.run(`{ const at = { pointerId: 9, clientX: 200, clientY: 100, bubbles: true }; document.querySelector('#stage').dispatchEvent(new PointerEvent('pointerdown', at)); dispatchEvent(new PointerEvent('pointerup', at)) }; __pass(0.3, () => __ride(game.trip.phase === 'ride' ? 1 : 0), 20)`)
  }
  return false
}
/** Dinner, "Next Tết", a goodbye, and the street full of gifts again. Says what was seen on the way. */
async function nextYear(s: Studio): Promise<[boolean, string]> {
  await s.run('game.pack(6); game.go(); game.ride(842); 0')
  const seed = await s.run<number>('game.trip.seed')
  const eaten = await hurry(s, `!document.querySelector('#notYet').hidden`, 60)
  if (eaten) await press(s, '#notYet')
  const card = await hurry(s, `document.querySelector('#card img') && !document.querySelector('#card').hidden`, 60)
  const next = `[...document.querySelectorAll('#card button')].find((b) => b.textContent === 'Next Tết')`
  await s.run(`${next}.id = 'nextTet'; 0`)
  // Shown again just now: a tap that was meant for the last line at home lands on the button.
  await s.run(`game.ui.phase('home'); __pass(0.1); game.ui.phase('card'); __pass(0.2); 0`)
  await press(s, '#nextTet')
  await s.run('__pass(0.4)')
  if (!(await s.run(`document.querySelector('#page').dataset.phase === 'card'`))) return [false, 'a tap in the first moment already began the next year']
  await s.run('__pass(3)')
  await press(s, '#nextTet')
  let asked = false
  const out = `document.querySelector('#page').dataset.phase === 'pack'`
  for (let i = 0; i < 2 && !(await s.run(out)); i++) {
    if (!(await hurry(s, `!document.querySelector('#notYet').hidden || ${out}`, 40))) break
    if (await s.run(out)) break
    asked = true
    await press(s, '#notYet')
  }
  const street = await until(s, out, 30)
  await s.run('__pass(1.5)')
  await slide(s, await rack(s), await rack(s))
  const [now, tied] = [await s.run<number>('game.trip.seed'), await dropped(s)]
  return [eaten && card && street && now !== seed && tied === 1, `${eaten ? 'asked whether you had eaten' : 'never asked'}, ${card ? 'a card' : 'no card'}, ${asked ? 'an answer at the gate' : 'no question at the gate'}, ${street ? `trip ${now} after ${seed}` : 'and no street'}, ${tied} gift tied on`]
}

/** For how many seconds of the next `most` two things on the page lie on each other, by more than a tenth of the first, and what the first one said. */
async function touching(s: Studio, first: string, others: string, most: number): Promise<[number, string[]]> {
  await s.run(`window.__box = (q) => { const e = document.querySelector(q); return e.hidden || e.classList.contains('waits') ? [] : [e.getBoundingClientRect()] }; window.__met = 0; window.__said = new Set(); 0`)
  for (let t = 0; t < most; t++) await s.run(`__pass(1, () => {
    __ride(1)
    for (const a of __box('${first}')) {
      __said.add(document.querySelector('${first}').textContent)
      const on = (${others}).reduce((most, b) => Math.max(most, Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))), 0)
      if (on > (a.right - a.left) * (a.bottom - a.top) * 0.1) __met += 1 / 30
    }
  }, 30)`)
  return s.run('[__met, [...__said]]')
}

async function slide(s: Studio, from: [number, number], to: [number, number], id = 0): Promise<void> {
  await s.finger('touchStart', ...from, id)
  for (let i = 1; i <= 6; i++) {
    await s.finger('touchMove', from[0] + ((to[0] - from[0]) * i) / 6, from[1] + ((to[1] - from[1]) * i) / 6, id)
    await s.run('__pass(0.05)')
  }
  await s.finger('touchEnd', 0, 0, id)
  await s.run('__pass(1.3)')
}

const PHONE: Record<string, Case> = {
  'one thumb holds the gift, the other turns it': async (s) => {
    await s.finger('touchStart', ...(await rack(s)))
    await s.run('__pass(0.2)')
    for (let i = 0; i < 3; i++) await press(s, '#turn', 60, 1)
    const [turns, early] = [await turned(s), await dropped(s)]
    await s.finger('touchEnd')
    await s.run('__pass(1.3)')
    return [turns === 3 && !early && (await dropped(s)) === 1, `turned ${turns} times, then dropped ${await dropped(s)}`]
  },
  'one thumb rides, the other mutes': async (s) => {
    await s.run('game.pack(1); game.go(); 0')
    await s.finger('touchStart', 200, 400)
    await s.run('__pass(1)')
    const before = await mute(s)
    await press(s, MUTE, 60, 1)
    const gas = await s.run<boolean>('game.trip.gas')
    await s.finger('touchEnd')
    return [gas && before !== (await mute(s)), `${before} became ${await mute(s)}, ${gas ? 'still riding' : 'and the bike stopped'}`]
  },
  'the first of two fingers leaves, the bike rides on': async (s) => {
    await s.run('game.pack(1); game.go(); 0')
    await s.finger('touchStart', 200, 300)
    await s.finger('touchStart', 90, 420, 1)
    await s.finger('touchEnd')
    const gas = await s.run<boolean>('game.trip.gas')
    await s.finger('touchEnd', 0, 0, 1)
    return [gas && !(await s.run('game.trip.gas')), `gas ${gas}, and ${await s.run('game.trip.gas')} with both gone`]
  },
  'two fingers drop one gift': async (s) => {
    const at = await rack(s)
    await s.finger('touchStart', ...at)
    await s.finger('touchStart', 300, 420, 1)
    await s.run('__pass(0.3)')
    await s.finger('touchEnd')
    await s.run('__pass(0.5)')
    await s.finger('touchEnd', 0, 0, 1)
    await s.run('__pass(0.5)')
    return [(await dropped(s)) === 1, `dropped ${await dropped(s)}`]
  },
  'every press counts once, however slow': async (s) => {
    const seen: string[] = []
    let good = true
    for (const [ms, click] of [[60, true], [900, true], [900, false]] as const) {
      const [turns, before] = [await turned(s), await words(s, '#go')]
      await press(s, '#turn', ms, 0, click)
      await press(s, LANGUAGE, ms, 0, click)
      const after = await words(s, '#go')
      good &&= (await turned(s)) === turns + 1 && after !== before
      seen.push(`${ms} ms${click ? '' : ' without a click'}: turned ${(await turned(s)) - turns}, ${before} > ${after}`)
    }
    return [good, seen.join('; ')]
  },
  'sliding off a button is no press': async (s) => {
    const [x, y] = await middle(s, '#turn')
    await slide(s, [x, y], [x + 20, y - 160])
    return [!(await turned(s)) && !(await dropped(s)), `turned ${await turned(s)}, dropped ${await dropped(s)}`]
  },
  'a finger that stays on Ride home is riding': async (s) => {
    await s.run('game.pack(1); __pass(0.4)')
    await s.finger('touchStart', ...(await middle(s, '#go')))
    await s.run('__pass(3)')
    const [x, gas] = [await s.run<number>('game.trip.x'), await s.run<boolean>('game.trip.gas')]
    await s.finger('touchEnd')
    return [x > 6 && gas && !(await s.run('game.trip.gas')), `${x.toFixed(1)} m in 3 s, gas ${await s.run('game.trip.gas')} after letting go`]
  },
  'a tap just beside Turn drops nothing': async (s) => {
    const [x, y] = await s.run<[number, number]>(`(() => { const r = document.querySelector('#turn').getBoundingClientRect(); return [r.right + 9, r.y + r.height / 2] })()`)
    await s.finger('touchStart', x, y)
    await s.finger('touchEnd')
    await s.run('__pass(0.8)')
    return [!(await dropped(s)), `dropped ${await dropped(s)}`]
  },
  'a palm on the edge drops nothing, and the thumb still aims': async (s) => {
    const [x, y] = await rack(s)
    await s.finger('touchStart', 400, 500)
    await s.finger('touchEnd')
    await s.run('__pass(0.8)')
    const alone = await dropped(s)
    await s.finger('touchStart', 400, 500)
    await slide(s, [x - 20, y], [x, y], 1)
    await slide(s, [x - 20, y], [x, y], 1)
    await s.finger('touchEnd')
    await s.run('__pass(0.8)')
    return [!alone && (await dropped(s)) === 2, `the palm alone dropped ${alone}, with the thumb ${await dropped(s)} of 2`]
  },
  'a gift can be thrown away beside the bike': async (s) => {
    const [x, y] = await rack(s)
    await slide(s, [x, y], [2, y])
    return [(await dropped(s)) === 1 && !(await s.run('game.trip.aboard.length')), `dropped ${await dropped(s)}, ${await s.run('game.trip.aboard.length')} on the bike`]
  },
  'riding by tapping works': async (s) => {
    await s.run('game.pack(1); game.go(); 0')
    const hint = (): Promise<boolean> => s.run(`document.querySelector('#ring').className === 'hold' && !document.querySelector('#ring').hidden`)
    let told = false
    for (let i = 0; i < 24; i++) {
      await s.finger('touchStart', 200, 300)
      await s.run('__pass(0.12)')
      await s.finger('touchEnd')
      await s.run('__pass(0.25)')
      told ||= i > 5 && (await hint())
    }
    const x = await s.run<number>('game.trip.x')
    await s.finger('touchStart', 200, 300)
    await s.run('__pass(1.4)')
    const gone = !(await hint())
    await s.finger('touchEnd')
    return [x > 9 && told && gone, `${x.toFixed(1)} m after 24 taps, ${told ? 'with a hint to hold on' : 'and nobody said to hold on'}, ${gone ? 'gone once they do' : 'which stays'}`]
  },
  'the bike stays put on a hill': async (s) => {
    // Up the Hải Vân Pass, where it is steep.
    await s.run('game.pack(5); game.ride(502); __pass(4)')
    const x = await s.run<number>('game.trip.x')
    await s.run('__pass(4)')
    return [Math.abs((await s.run<number>('game.trip.x')) - x) < 0.15, `rolled ${((await s.run<number>('game.trip.x')) - x).toFixed(2)} m`]
  },
  'whoever stands still gets a postcard, and a finger puts it away': async (s) => {
    await s.run('game.pack(5); game.ride(380); 0')
    const came = await until(s, `!document.querySelector('#frame').hidden`, 8)
    const [name] = await s.run<string[]>(`[document.querySelector('#frame strong').textContent]`)
    await s.finger('touchStart', 200, 300)
    await s.run('__pass(0.5)')
    const gone = await s.run<boolean>(`document.querySelector('#frame').hidden && game.trip.gas`)
    await s.finger('touchEnd')
    return [came && gone, `${came ? name : 'no postcard'}, ${gone ? 'then on the road again' : 'and it stayed'}`]
  },
  'the officers let you go, tapping or not': async (s) => {
    const seconds: number[] = []
    for (const taps of [false, true]) {
      await s.run(`game.start(423); game.pack(6); game.ride(118); 0`)
      await s.finger('touchStart', 200, 300)
      let t = 0
      for (; t < 90 && (await s.run('game.trip.x < 160')); t++) {
        await s.run('__pass(1, undefined, 30)')
        if (!taps || t % 2) continue
        await s.finger('touchEnd')
        await s.run('__pass(0.1)')
        await s.finger('touchStart', 200, 300)
      }
      await s.finger('touchEnd')
      seconds.push(t)
    }
    return [seconds.every((t) => t < 60), `${seconds[0]} s holding on, ${seconds[1]} s tapping`]
  },
  'next Tết after dinner': nextYear,
  'the horn at the old couple\'s gate': async (s) => {
    const seen: string[] = []
    // Twice, because the button is still there from the last trip.
    for (const trip of [423, 24]) {
      await s.run(`game.start(${trip}); game.pack(5); game.ride(${HOUSE_X - 26}); 0`)
      const there = await until(s, `!document.querySelector('#horn').hidden`, 12, '__ride(0.4)')
      await s.run('__ride(0)')
      if (!there) return [false, `no button on trip ${trip}`]
      const faces = await s.run<number>(`document.querySelectorAll('#horn canvas').length`)
      await press(s, '#horn')
      if (faces !== 1 || !(await s.run('game.trip.beeped'))) return [false, `trip ${trip}: ${faces} faces, beeped ${await s.run('game.trip.beeped')}`]
      seen.push(`beeped at ${(await s.run<number>('game.trip.x')).toFixed(0)} m`)
    }
    return [true, seen.join(', then ')]
  },
}

const DESK: Record<string, Case> = {
  'Space drops a gift after clicking Turn, Mute or About': async (s) => {
    const space = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 }
    for (const q of ['#turn', MUTE, ABOUT, '#aboutBox .seal']) {
      await s.click(...(await middle(s, q)))
      await s.run('__pass(0.3)')
      if (q === ABOUT) continue
      await s.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ' ', ...space })
      await s.send('Input.dispatchKeyEvent', { type: 'keyUp', ...space })
      await s.run('__pass(1.2)')
    }
    return [(await dropped(s)) === 3, `dropped ${await dropped(s)} of 3`]
  },
  'an arrow stops when the window is left': async (s) => {
    await s.run(`dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' })); __pass(0.1)`)
    await s.run(`dispatchEvent(new Event('blur')); 0`)
    const x = await s.run<number>('game.view.hold.x')
    await s.run('__pass(0.6)')
    return [Math.abs((await s.run<number>('game.view.hold.x')) - x) < 0.02, `slid ${((await s.run<number>('game.view.hold.x')) - x).toFixed(2)} m by itself`]
  },
  'one click on Ride home, and the bike waits': async (s) => {
    await s.run('game.pack(1); __pass(0.3)')
    await s.click(...(await middle(s, '#go')))
    await s.run('__pass(2)')
    return [(await s.run('game.trip.phase')) === 'ride' && !(await s.run('game.trip.gas')), `${await s.run('game.trip.phase')}, gas ${await s.run('game.trip.gas')}`]
  },
  // With a goat on top, it must not look as if the goat had said it.
  'the neighbours call out of their own windows': async (s) => {
    await s.run('game.start(431); __pass(0.5)')
    await s.run('game.pack(7); game.go(); game.ride(790); 0')
    const goat = await s.run<boolean>(`game.trip.aboard.some((g) => g.id === 'goat')`)
    const [met, said] = await touching(s, '#bubble', 'game.view.goods', 5)
    return [goat && said.length >= 3 && met < 0.3, `${goat ? 'a goat on top' : 'no goat'}, ${said.length} of them called, ${met.toFixed(1)} s of it on top of the load`]
  },
  'whoever brings something back does not talk across the name of the place': async (s) => {
    await s.run('game.start(431); __pass(0.5)')
    await s.run('game.pack(11); game.go(); game.ride(350); __pass(0.6, () => __ride(1), 30)')
    // What was in the basket falls out, so the load is as high as before, and just before Hội An somebody comes with it.
    await s.run(`{ const { trip } = game, x = trip.x - 2.5, first = trip.aboard.reduce((a, b) => (b.body.getPosition().x > a.body.getPosition().x ? b : a)); first.body.setPosition({ x, y: trip.road.y(x) + 0.8 }); Object.defineProperty(trip, 'clear', { value: true }); trip.helps = 2 }; 0`)
    await until(s, 'game.trip.x > 361', 8, '__ride(1)')
    await s.run('Object.assign(game.trip, { helps: 0, calm: 2 }); 0')
    const [met, said] = await touching(s, '#bubble', `__box('#caption')`, 5)
    return [said.some((words) => words.includes('dropped')) && met < 0.3, `${said.join(', ') || 'nobody came'}, ${met.toFixed(1)} s of it across a name`]
  },
  'changing the language at the very end changes everything': async (s) => {
    await s.run('game.pack(5); game.ride(836); 0')
    await until(s, `!document.querySelector('#card').hidden`, 90, '__ride(1)')
    await s.click(...(await middle(s, LANGUAGE)))
    for (let i = 0; i < 40 && !(await s.run(`document.querySelector('#card img')?.alt.startsWith('Mình')`)); i++) await real(100).then(() => s.run('__pass(0.1)'))
    const all = await s.run<string>(`[...document.querySelectorAll('#card button, #card a, #card .foot')].map((e) => e.textContent).join(' | ') + ' | ' + document.querySelector('#card img').alt`)
    return [!/copy|save|next|gifts|best|home|look/i.test(all), all]
  },
}

/** Pages that open under a bad star. Each gets a browser of its own. */
const PAGES: Record<string, Page> = {
  'the very first time: one answer, then a street full of gifts': {
    before: NEW,
    play: async (s) => {
      const button = await until(s, `!document.querySelector('#answer').hidden`, 6)
      const [phase, words] = await s.run<[string, string]>(`[document.querySelector('#page').dataset.phase, document.querySelector('#answer').textContent]`)
      await press(s, '#answer')
      const out = await until(s, `document.querySelector('#page').dataset.phase === 'pack'`, 6)
      return [button && phase === 'room' && out, `"${words}", ${out ? 'and out on the street' : 'and nothing happened'}`]
    },
  },
  'the first goodbye': { before: NEW, play: async (s) => (await until(s, `!document.querySelector('#answer').hidden`, 6), await press(s, '#answer'), await until(s, `document.querySelector('#page').dataset.phase === 'pack'`, 6), nextYear(s)) },
  'the Vietnamese address is in Vietnamese': { url: 'vi/', play: async (s) => [(await words(s, 'h1')) === 'Về Quê Ăn Tết', await words(s, 'h1')] },
  // This goes the same way through Chrome as Android's setting does in pages opened inside other apps.
  'a phone set to large text shows the same page': {
    before: `new MutationObserver((_, o) => { if (!document.documentElement) return; o.disconnect(); const s = document.createElement('style'); s.textContent = 'html { text-size-adjust: 160% }'; document.documentElement.append(s) }).observe(document, { childList: true })`,
    play: async (s) => {
      const [size, right] = await s.run<[number, number]>(`(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return [parseFloat(getComputedStyle(document.querySelector('.pitch')).fontSize), r.getBoundingClientRect().right] })()`)
      return [size > 15.5 && size < 19.5 && right < 402, `words are ${size} px, the title ends at ${right.toFixed(0)} of 402`]
    },
  },
  // When the page opens again nobody's drawing has come yet. That must not mean that nobody is there.
  'coming back just before the officers': {
    before: noted(),
    play: async (s) => {
      await s.run('game.start(423); game.pack(6); game.go(); game.ride(125.3); __pass(0.05)')
      await comeBack(s)
      const [x, phase] = await s.run<[number, string]>('[game.trip.x, game.trip.phase]')
      const stopped = await until(s, `game.trip.meetings.some((m) => m.who === 'police' && m.state === 'on')`, 12, '__ride(1)')
      return [phase === 'ride' && x > 125 && x < 127.5 && stopped, `back on the road at ${x.toFixed(0)} m, ${stopped ? 'and there they are' : 'and nobody is there'}`]
    },
  },
  // Whoever taps their way home does not stop for the last card. It holds on to them for a moment, but not for ever.
  'a finger that never rests gets its way on the last card': {
    play: async (s) => {
      await s.run('game.pack(4); game.go(); game.ride(842); 0')
      if (await hurry(s, `!document.querySelector('#notYet').hidden`, 60)) await press(s, '#notYet')
      const card = await hurry(s, `document.querySelector('#card img') && !document.querySelector('#card').hidden`, 60)
      await s.run(`[...document.querySelectorAll('#card button')].find((b) => b.textContent === 'Next Tết').id = 'nextTet'; 0`)
      const at = await middle(s, '#nextTet')
      let t = 0
      for (; t < 8 && (await s.run(`document.querySelector('#page').dataset.phase === 'card'`)); t += 0.3) {
        await s.finger('touchStart', ...at)
        await s.run('__pass(0.05)')
        await s.finger('touchEnd')
        await s.run('__pass(0.25)')
      }
      return [card && t > 4 && t < 7, `${card ? 'a card' : 'no card'}, and it was there for ${t.toFixed(1)} s`]
    },
  },
  // A friend's link opens beside the trip you already have.
  'two pages forget nothing of each other': {
    play: async (s) => {
      // What the other page has written in the meantime.
      await s.run(`localStorage.setItem('home-for-tet', '{"lang":"vi","muted":true,"trips":5,"best":10,"met":true,"left":true,"seen":["bay","pass"]}')`)
      await s.run(`document.querySelector('${MUTE}').click(); __pass(0.2)`)
      const { trips, best, seen, left, lang } = await s.run<{ trips: number; best: number; seen: string[]; left: boolean; lang: string }>(`JSON.parse(localStorage.getItem('home-for-tet'))`)
      return [trips === 5 && best === 10 && seen?.length === 2 && left && lang === 'en', `${trips} trips, best ${best}, ${seen?.length} postmarks, still in ${lang}`]
    },
  },
  // Half of what was noted is gone. Better a new trip than a picture that never moves again.
  'a ride that was noted badly is no ride': {
    before: noted('ride.meetings = ride.meetings.map(() => ({}))'),
    play: async (s) => {
      await s.run('game.start(423); game.pack(6); game.go(); game.ride(125.3); __pass(0.05)')
      await comeBack(s)
      const ride = await s.run<boolean>(`!!JSON.parse(sessionStorage.ride).ride`)
      await s.run('__pass(0.5)')
      const phase = await s.run<string>('game.trip.phase')
      await s.run('__pass(1)')
      return [ride && phase === 'pack', `${ride ? 'a ride was noted' : 'nothing was noted'}, and then a new trip: ${phase}`]
    },
  },
  // Nobody comes with what you have lost before you have touched the page, and you do not touch it as long as it says nothing.
  'coming back when something is still lost': {
    before: noted(`Object.assign(ride.gifts.at(-1), { at: undefined, tied: undefined, lost: 'cape' }); ride.helps = 2`),
    play: async (s) => {
      await s.run('game.start(77); game.pack(6); game.go(); game.ride(318); __pass(0.05)')
      await comeBack(s, 77)
      const [owes, aboard] = await s.run<[boolean, number]>('[game.trip.owes, game.trip.aboard.length]')
      await s.run('__pass(3)')
      const says = `!document.querySelector('#frame').hidden && [...document.querySelectorAll('#frame button')].some((b) => b.textContent === 'Start again')`
      const card = await s.run<boolean>(says)
      const [x, y] = [200, 500]
      await s.finger('touchStart', x, y)
      await s.run('__pass(0.2)')
      await s.finger('touchEnd')
      const gone = await until(s, `document.querySelector('#frame').hidden`, 2)
      const brought = await until(s, `game.trip.aboard.length > ${aboard}`, 20)
      return [owes && card && gone && brought, `${owes ? 'one is lost' : 'nothing is lost'}, ${card ? 'a postcard' : 'not a word'}, ${gone ? 'on you go' : 'it stays'}, ${brought ? 'and somebody brings it' : 'and nobody comes'}`]
    },
  },
  // The country is printed as fine as the page needs it, and a phone that stands up needs it twice as fine as one lying down.
  'a phone that is turned upright gets its country printed anew': {
    play: async (s) => {
      const turn = (width: number, height: number): Promise<unknown> => s.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
      const coarse = `(() => {
        const { prints, land } = game.view, id = land.here.id, { cuts } = prints.lands[id]
        const names = Object.keys(cuts).filter((c) => land.fine(id, c))
        const poor = names.filter((c) => (prints.get(id, c)?.px ?? 0) < Math.min(land.fine(id, c) * (cuts[c].sharp ?? 1), 2590 / Math.max(cuts[c].w + 12, cuts[c].h + 8 + (cuts[c].under ?? 8))) * 0.79)
        return [id, names.length, poor.length]
      })()`
      await turn(844, 300)
      await s.run('__pass(0.2)')
      await s.run('game.pack(5); game.go(); game.ride(150); 0')
      await s.run('__pass(3)')
      await turn(402, 714)
      await s.run('__pass(2)')
      const [place, all, poor] = await s.run<[string, number, number]>(coarse)
      return [all > 10 && !poor, `${poor} of ${all} sheets in ${place} are too coarse`]
    },
  },
  // What is measured straight after a change has to have its new size already.
  'less motion leaves the last card in line': {
    play: async (s) => {
      await s.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await s.run('game.pack(4); game.go(); game.ride(842); 0')
      if (await hurry(s, `!document.querySelector('#notYet').hidden`, 60)) await press(s, '#notYet')
      const card = await hurry(s, `document.querySelector('#card img') && !document.querySelector('#card').hidden`, 60)
      await s.run('__pass(1.5)')
      const [links, sound] = await s.run<[number, number]>(`['.quiet button:not([hidden])', '${MUTE}'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.y + r.height / 2 })`)
      return [card && Math.abs(links - sound) < 4, `${card ? 'a card' : 'no card'}, the links at ${links.toFixed(0)}, the sound button at ${sound.toFixed(0)}`]
    },
  },
  'letters that never come do not stop the game': { before: `document.fonts.load = () => Promise.reject(new Error('no letters'))`, play: async (s) => [(await s.run('game.trip.phase')) === 'pack', 'it starts'] },
  'no sound to be had': {
    before: `addEventListener('DOMContentLoaded', () => { window.AudioContext = class { constructor() { throw new Error('no sound') } } })`,
    play: async (s) => {
      await slide(s, await rack(s), await rack(s))
      return [(await dropped(s)) === 1, `dropped ${await dropped(s)}`]
    },
  },
}

const results: boolean[] = []
async function check(s: Studio, name: string, play: Case): Promise<void> {
  const [good, story] = await play(s).catch((e: Error): [boolean, string] => [false, e.message.split('\n')[0]!])
  const errors = await s.run<string[]>('__errors.splice(0)')
  results.push(good && !errors.length)
  console.log(`${results.at(-1) ? 'ok  ' : 'FAIL'} ${name}: ${[story, ...errors].join('; ')}`)
}
/** Everybody gets a page of their own, so that nobody meets what somebody else has left behind. */
interface Test extends Page { name: string; size: [width: number, height: number, touch: boolean]; street?: true }
const tests: Test[] = [
  ...Object.entries(PHONE).map(([name, play]): Test => ({ name, size: [402, 714, true], street: true, play })),
  ...Object.entries(DESK).map(([name, play]): Test => ({ name, size: [1280, 720, false], street: true, play })),
  ...Object.entries(PAGES).map(([name, page]): Test => ({ name, size: [402, 714, true], ...page })),
].filter(({ name }) => !only.length || only.some((o) => name.includes(o)))
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let test = tests.shift(); test; test = tests.shift()) {
    const { name, size: [width, height, touch], street, url = '', before = '', play } = test
    try {
      const s = await Studio.open(`http://localhost:${PORT}/${url}?trip=423`, width, height, 1, 5, touch, `${BEFORE}; ${before}`)
      await s.run(`${HANDS}; 0`)
      await s.run('__pass(0.5)')
      if (street) await s.run('game.start(423); __pass(0.5)')
      await check(s, name, play)
      await s.close()
    } catch (e) {
      results.push(false)
      console.log(`FAIL ${name}: ${(e as Error).message.split('\n')[0]}`)
    }
  }
}))
console.log(`${results.filter(Boolean).length} of ${results.length} went well`)
process.exit(results.every(Boolean) ? 0 : 1)
