/**
 * Plays the site that is online the way a visitor does, on a phone and on a computer at once: Mum's first line, four gifts, the whole road, dinner,
 * the card, and the link a friend opens. Says what the pages contacted and what went wrong.
 * In the first minute after an upload some files can still be the old ones, so wait that long.
 *   node scripts/live.ts <folder for the pictures> [https://tet.wotda.app]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { HANDS, Studio } from './studio.ts'

const [folder, site = 'https://tet.wotda.app'] = process.argv.slice(2)
if (!folder) throw new Error('Where should the pictures go?  node scripts/live.ts <folder>')
mkdirSync(folder, { recursive: true })

/** What is online has no window.game. The studio waits for it, so here it is the part of the trip the page is in. */
const READY = `Object.defineProperty(window, 'game', { get: () => document.querySelector('#where') ? 'where' : document.querySelector('#page')?.dataset.phase });
  window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason)))`
/** Nothing is sent to anybody. What would have been sent is written down. */
const COPY = `Object.defineProperty(navigator, 'clipboard', { get: () => ({ writeText: (t) => (window.__sent = t, Promise.resolve()) }) })`
const SHARE = `navigator.canShare = () => true; navigator.share = (x) => (window.__sent = x.url ?? x.text, Promise.resolve())`
const PLAYERS = [
  { name: 'computer', path: '/vi/', w: 1280, h: 720, touch: false, before: COPY, rack: [0.565, 0.45] },
  { name: 'phone', path: '/', w: 402, h: 714, touch: true, before: SHARE, rack: [0.42, 0.32] },
] as const

const wrong: string[] = []
await Promise.all(PLAYERS.map(async ({ name, path, w, h, touch, before, rack }) => {
  const s = await Studio.open(site + path, w, h, 1, 20, touch, `${READY};${before}`)
  const hosts = new Map<string, number>()
  s.hear((method, params) => {
    if (method === 'Network.requestWillBeSent' && /^http/.test(params.request.url)) hosts.set(new URL(params.request.url).host, (hosts.get(new URL(params.request.url).host) ?? 0) + 1)
    if (method === 'Network.responseReceived' && params.response.status >= 400) wrong.push(`${name}: ${params.response.status} ${params.response.url}`)
    if (method === 'Network.loadingFailed' && !params.canceled) wrong.push(`${name}: something did not arrive, ${params.errorText}`)
  })
  await s.send('Network.enable')
  await s.run(`${HANDS}; 0`)
  const shot = async (what: string): Promise<void> => writeFileSync(`${folder}/${name}-${what}.png`, await s.shot())
  const press = (words: string): Promise<unknown> => s.run(`[...document.querySelectorAll('button')].find((b) => b.offsetParent && /${words}/i.test(b.textContent)).click(); 0`)
  const phase = `document.querySelector('#page').dataset.phase`

  // First of all the game asks where you are from.
  if (await s.run(`!!document.querySelector('#where')`)) {
    await shot('0-where')
    await s.run(`[...document.querySelectorAll('#where .stone')].find((b) => /^Quảng Ngãi/.test(b.textContent)).click(); 0`)
    for (let i = 0; i < 400 && !(await s.run(`window.__tick(16), !!${phase}`).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 25))
    await s.run(`${HANDS}; 0`)
  }
  await s.run('__pass(4)')
  await shot('1-room')
  for (let i = 0; i < 40 && (await s.run(`${phase} === 'room'`)); i++) await s.run(`document.querySelector('#answer:not([hidden])')?.click(); __pass(1)`)
  await s.run('__pass(5)')
  for (let i = 0; i < 4; i++) {
    if (touch) {
      await s.finger('touchStart', w * rack[0], h * rack[1])
      await s.run('__pass(0.12)')
      await s.finger('touchEnd')
    } else await s.click(w * rack[0], h * rack[1])
    await s.run('__pass(2)')
  }
  await shot('2-packed')
  await press('ride home|^về quê')
  await s.run('__pass(0.5)')
  for (let i = 0; i < 420 && (await s.run(`${phase} === 'ride'`)); i++) {
    await s.run('(async () => { __hold(true); await __pass(1.1, undefined, 30); __hold(false); await __pass(0.2, undefined, 30) })()')
    if (i % 28 === 27) await shot(`3-road-${Math.floor(i / 28) + 1}`)
  }
  let card = false
  for (let i = 0; i < 260 && !card; i++) {
    await s.run('__pass(0.5, undefined, 20)')
    if (await s.run(`!document.querySelector('#notYet').hidden`)) {
      await shot('4-dinner')
      await s.run(`document.querySelector('#notYet').click(); 0`)
    }
    if (await s.run(`!!document.querySelector('#tets[open]')`)) {
      if (i % 6 === 0) await shot('4-tets')
      await s.run(`[...document.querySelectorAll('#tets .seal')].findLast((b) => b.offsetParent)?.click(); 0`)
    }
    card = await s.run(`!!document.querySelector('#card img') && !document.querySelector('#card').hidden`)
  }
  await s.run('__pass(4, undefined, 20)')
  await shot('5-card')
  if (!card) wrong.push(`${name}: never got to the card, still in ${await s.run(phase)}`)
  else {
    await s.run(`document.querySelector('.choices button').click(); 0`)
    await s.run('__pass(0.5)')
    const link = /https?:\S+/.exec(await s.run<string>(`window.__sent ?? ''`))?.[0]
    if (!link) wrong.push(`${name}: the card has no link to send`)
    else {
      await s.run('window.__old = true')
      await s.send('Page.navigate', { url: link })
      for (let i = 0; i < 400 && !(await s.run('window.__tick?.(16), !window.__old && !!window.game').catch(() => false)); i++) await new Promise((r) => setTimeout(r, 25))
      await s.run(`${HANDS}; 0`)
      await s.run('__pass(5)')
      await shot('6-friend')
      console.log(`${name}: home, and a friend gets ${link}`)
    }
  }
  wrong.push(...(await s.run<string[]>('__errors')).map((e) => `${name}: ${e}`))
  for (const host of hosts.keys()) if (host !== new URL(site).host) wrong.push(`${name}: contacted ${host}`)
  console.log(`${name}: contacted ${[...hosts].map(([host, n]) => `${host} (${n} times)`).join(', ')}`)
  await s.close()
}))
console.log(wrong.length ? `\n${wrong.join('\n')}` : '\nNothing went wrong.')
process.exit(wrong.length ? 1 : 0)
