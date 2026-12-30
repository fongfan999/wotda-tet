/**
 * Two monkeys play at once, one with fingers and one with mouse and keys. They press anything, turn the phone, change
 * their minds, and then have to get home: node scripts/monkey.ts [seconds] [number]   The dev server must be running.
 * The same number plays nearly the same way again. Exits with an error if the page ever contradicts itself.
 */
import { HOMES } from '../src/sim/homes.ts'
import { HANDS, Studio } from './studio.ts'

const PORT = process.env['PORT'] ?? '5188'

const [seconds = 45, number = Date.now() % 10_000] = process.argv.slice(2).map(Number)
const BEFORE = `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push('promise: ' + (e.reason?.message ?? e.reason))); HTMLAnchorElement.prototype.click = () => {}; addEventListener('click', (e) => e.target.closest?.('a') && e.preventDefault(), true); window.open = () => null; try { localStorage.getItem('home-for-tet') ?? localStorage.setItem('home-for-tet', '{"muted":true}') } catch {}`
const KEYS = [['Space', ' ', 32], ['ArrowRight', 'ArrowRight', 39], ['ArrowLeft', 'ArrowLeft', 37], ['ArrowUp', 'ArrowUp', 38], ['ArrowDown', 'ArrowDown', 40], ['Enter', 'Enter', 13], ['KeyR', 'r', 82], ['KeyH', 'h', 72], ['Tab', 'Tab', 9], ['Escape', 'Escape', 27]] as const
const PHONES = [[402, 714], [874, 340], [375, 553], [320, 480], [320, 568], [768, 1024], [844, 390]] as const
const DESKS = [[1280, 720], [1440, 860], [900, 900], [720, 430], [1920, 1000], [2560, 1300]] as const

/** What the page shows, and what the trip says. */
const LOOK = `(() => {
  const t = game.trip, c = document.querySelector('#stage')
  const shown = (q) => { const e = document.querySelector(q), { display, visibility } = getComputedStyle(e); return !e.hidden && display !== 'none' && visibility !== 'hidden' }
  return {
    phase: game.view.inside ? 'room' : t.phase, page: document.querySelector('#page').dataset.phase, gas: t.gas, left: t.queue.length, scale: game.view.inside ? 99 : game.view.stage.cam.scale || 99, x: t.x,
    load: shown('#load'), road: shown('#road'), card: shown('#card'), answer: shown('#answer'), round: shown('#act'), looking: shown('#frame'), done: !!document.querySelector('#card img'),
    out: [...document.querySelectorAll('button, #note, #bubble, #caption strong, #title h1')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && !e.closest('dialog') && !e.closest('.gone') && !e.getAnimations().length && !document.querySelector('#title').getAnimations().length && !e.classList.contains('hiding') && !e.classList.contains('waits')).map((e) => [e.id || e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.left < -3 || r.right > innerWidth + 3 || r.top < -3 || r.bottom > innerHeight + 3)).map(([n, r]) => n + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')),
    dialog: !!document.querySelector('dialog[open]'), stretched: Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.02, scrolled: scrollX + scrollY, errors: __errors.splice(0),
  }
})()`
interface Look { phase: string; page: string; gas: boolean; left: number; scale: number; x: number; load: boolean; road: boolean; card: boolean; answer: boolean; round: boolean; looking: boolean; done: boolean; out: string[]; dialog: boolean; stretched: boolean; scrolled: number; errors: string[] }

async function play(touch: boolean, seed: number): Promise<number> {
  let r = seed * 7919
  const chance = (): number => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648
  const pick = <T>(list: readonly T[]): T => list[Math.floor(chance() * list.length)]!
  const sizes = touch ? PHONES : DESKS
  let [width, height] = sizes[0] as readonly [number, number]
  const s = await Studio.open(`http://localhost:${PORT}/${pick(['', 'vi/'])}?que=${pick(HOMES).id}&trip=${100 + seed}${pick(['', '&got=7'])}`, width, height, 1, 5, touch, BEFORE)
  await s.run(`${HANDS}; __pass(0.3)`)
  const [log, problems]: [string[], string[]] = [[], []]
  const fingers = new Set<number>()
  const keys = new Map<string, (typeof KEYS)[number]>()
  /** Some buttons lead to another page. There somebody has to say where they are from, and then it goes on. */
  let moved = 0
  const settle = async (): Promise<void> => {
    if (await s.run<boolean>('!!window.game && !!window.__ride').catch(() => false)) return
    moved++
    fingers.clear()
    keys.clear()
    for (let i = 0; i < 400; i++) {
      const there = await s.run<string>(`window.__tick?.(16), window.game ? 'game' : document.querySelector('#where .stone') ? 'where' : ''`).catch(() => '')
      if (there === 'game') return void (await s.run(`${HANDS}; __pass(0.3)`))
      if (there === 'where') await s.run(`{ const all = [...document.querySelectorAll('#where .stone')].filter((b) => b.offsetParent); all[Math.floor(${chance()} * all.length)]?.click() }; 0`).catch(() => 0)
      await new Promise((done) => setTimeout(done, 25))
    }
    throw new Error(`the page never came back, after ${log.slice(-5).join(' > ')}`)
  }
  const look = async (): Promise<Look> => (await settle(), s.run<Look>(LOOK))
  const key = (type: 'keyDown' | 'keyUp', k: (typeof KEYS)[number]): Promise<void> => {
    const [code, name, n] = k
    type === 'keyDown' ? keys.set(code, k) : keys.delete(code)
    const text = name === 'Enter' ? '\r' : name.length === 1 ? name : undefined
    return s.send('Input.dispatchKeyEvent', { type, key: name, code, windowsVirtualKeyCode: n, ...(type === 'keyDown' && text && { text }) })
  }
  const land = async (id: number, x: number, y: number): Promise<void> => void (fingers.add(id), await s.finger('touchStart', x, y, id))
  const lift = async (id: number): Promise<void> => void (fingers.delete(id), await s.finger('touchEnd', 0, 0, id))
  const letGo = async (): Promise<void> => {
    for (const id of fingers) await lift(id)
    for (const k of keys.values()) await key('keyUp', k)
  }

  const check = (now: Look, did: string): void => {
    const wrong = [
      ...now.errors,
      now.phase !== (now.page === 'card' ? 'home' : now.page) && `the page is at ${now.page}, the trip at ${now.phase}`,
      now.load !== (now.phase === 'pack') && 'Ride home at the wrong time',
      now.road !== (now.phase === 'ride' && !now.looking) && 'the road at the top at the wrong time',
      now.card && now.phase !== 'home' && 'the card at the wrong time',
      now.answer && now.phase !== 'room' && 'the answer at the wrong time',
      now.round && now.phase !== 'ride' && 'the round button at the wrong time',
      now.looking && now.phase !== 'ride' && 'a postcard at the wrong time',
      now.out.length && `off the page: ${now.out.join('; ')}`,
      now.stretched && 'the picture is stretched',
      now.scrolled && 'the page has scrolled',
      !(now.scale > 5) && 'the camera is lost',
      now.gas && !fingers.size && !keys.size && !did.startsWith('mouse') && did !== 'arriving' && 'riding, with nobody pressing',
    ].filter((w) => !!w)
    if (wrong.length) problems.push(`${wrong.join(', ')}, after ${log.slice(-5).join(' > ')}`)
  }

  async function act(): Promise<string> {
    if ((await look()).dialog) {
      const how = pick(['Escape', 'Close', 'a click outside'])
      if (how === 'Escape') await key('keyDown', KEYS[9]), await key('keyUp', KEYS[9])
      else if (how === 'Close') await s.run(`document.querySelector('dialog[open] .seal')?.click(); 0`)
      else await s.click(3, height - 3)
      return `leave a page by ${how}`
    }
    const n = chance()
    const [x, y] = [Math.round(chance() * width), Math.round(chance() * height)]
    if (n < 0.08) {
      ;[width, height] = pick<readonly [number, number]>(sizes)
      await s.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch })
      await new Promise((done) => setTimeout(done, 60))
      return `${width}x${height}`
    }
    if (n < 0.26) {
      const at = await s.run<[number, number, string] | null>(`(() => { const all = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled); const b = all[Math.floor(${chance()} * all.length)]; if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width * ${0.1 + chance() * 0.8}, r.y + r.height * ${0.1 + chance() * 0.8}, b.textContent] })()`)
      if (!at) return 'no button'
      if (!touch) await s.click(at[0], at[1])
      else {
        await land(9, at[0], at[1])
        if (chance() < 0.4) await s.run(`__pass(${chance()})`)
        await lift(9)
      }
      return `press ${at[2]}`
    }
    if (n < 0.3) {
      await s.run(`dispatchEvent(new Event('blur')); 0`)
      await letGo()
      return 'leave the window'
    }
    if (touch) {
      const free = [1, 2, 3].filter((id) => !fingers.has(id))
      if (n < 0.6 || !fingers.size) {
        const id = free[0] ?? 1
        if (!free.length) await lift(id)
        await land(id, x, y)
        if (chance() < 0.7) await s.run(`__pass(${chance() * 0.3})`), await lift(id)
        return `finger at ${x},${y}`
      }
      if (n < 0.8) return await s.finger('touchMove', x, y, pick([...fingers])), `slide to ${x},${y}`
      if (n < 0.86) return fingers.clear(), await s.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }), 'cancel'
      return await letGo(), 'let go'
    }
    if (n < 0.62) {
      const mouse = (type: string, x: number, button = 'none'): Promise<void> => s.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: button === 'none' ? 0 : 1 })
      const button = pick(['left', 'left', 'left', 'left', 'right'])
      await mouse('mouseMoved', x)
      await mouse('mousePressed', x, button)
      await s.run(`__pass(${chance() * 0.4})`)
      await mouse('mouseReleased', x + chance() * 80 - 40, button)
      return `mouse ${button} at ${x},${y}`
    }
    if (keys.size && chance() < 0.4) return await letGo(), 'let go'
    const k = pick(KEYS)
    await key('keyDown', k)
    if (chance() < 0.7 || k[0] === 'Tab' || k[0] === 'Escape') await s.run('__pass(0.05)'), await letGo()
    return k[0]
  }

  const end = Date.now() + seconds * 1000
  let [moves, trips] = [0, 0]
  while (Date.now() < end) {
    for (let i = 12 + Math.floor(chance() * 45); i > 0 && Date.now() < end; i--, moves++) {
      const did = await act()
      log.push(did)
      await s.run(`__pass(${0.04 + chance() * 0.5}, undefined, 30)`).catch(() => 0)
      check(await look(), did)
    }
    // Enough. Now let go of everything and get home, or it does not count.
    await letGo()
    await s.run(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); if (game.view.inside) { game.answered(); game.start(${100 + seed + trips}) } if (game.trip.phase === 'pack') { if (!game.trip.aboard.length) game.pack(2); game.go() } 0`)
    // The first time the whole way through the page, and after that only what comes last.
    await s.run(`game.ride(game.fromOf('village') ${trips ? `+ ${54 + Math.floor(chance() * 36)}` : '- 40'}); 0`)
    let now = await look()
    for (let i = 0; i < 440 && !now.done; i++) {
      // Whoever was just leaving home again has a new bike to load first.
      if (now.phase === 'pack') await s.run('if (!game.trip.aboard.length) game.pack(2); game.go(); game.ride(game.fromOf("village") - 40); 0')
      // Somebody asks how old she is. Some answer, some do not.
      if (now.dialog) await s.run(`{ const all = [...document.querySelectorAll('#tets[open] button')].filter((b) => b.offsetParent); all[Math.floor(${chance()} * all.length)]?.click() }; 0`)
      await s.run('__pass(0.5, () => __ride(1), 20)')
      check((now = await look()), 'arriving')
    }
    await settle()
    await s.run('__hold((window.__held = false))')
    if (now.done) trips++
    else problems.push(`never got to the card (${now.phase} at ${now.x.toFixed(0)} m), after ${log.slice(-8).join(' > ')}`), await s.run('game.start(5); 0')
    if (chance() < 0.8) await s.run(`document.querySelector('${pick(['.choices button:nth-child(2)', '.quiet button'])}')?.click(); 0`).catch(() => 0)
    await settle()
  }
  await s.close()
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${touch ? 'fingers' : 'mouse and keys'} (number ${seed}): ${moves} moves, ${trips} trips home, ${moved} times to another page, ${problems.length} problems`)
  for (const p of problems.slice(0, 5)) console.log(`     ${p}`)
  return problems.length
}

const problems = await Promise.all([play(true, number), play(false, number + 1)].map((p) => p.catch((e: Error) => (console.log(`FAIL ${e.message}`), 1))))
process.exit(problems.some(Boolean) ? 1 : 0)
