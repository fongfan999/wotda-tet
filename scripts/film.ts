/**
 * Films the trailers in the real game, picture by picture, with its own sound: node scripts/film.ts [name …]
 * "press" takes the pictures for journalists. The dev server must be running, and ffmpeg installed. Don't edit the game while it films, or the page reloads.
 * DRAFT=1 films small and rough, to see whether a change works. SHEET=1 also puts every half second side by side in one picture.
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import home from '../package.json' with { type: 'json' }
import { HANDS, Studio, wav } from './studio.ts'

const PORT = process.env['PORT'] ?? '5188'
const DRAFT = !!process.env['DRAFT']
// A draft runs a little slower than the real thing: whoever chooses a moment has to look at it in full.
const FPS = DRAFT ? 10 : 30
/** Mai blossom, a goldfish, a television, and the goat on top of them. scripts/find.ts looks for such trips. */
const [TRIP, GIFTS] = [24, 12]
/** Nobody can press a link in a video, so the last picture says where to play. */
const ADDRESS = home.homepage.replace(/^https?:\/\//, '')

type Lang = 'en' | 'vi'
/**
 * One shot. `at` brings the bike there first: metres, or how to work them out. Then nothing is filmed until `when` comes true, and `wait` seconds more. `metre` is how
 * many pixels a metre is, if not as many as in the game.
 */
interface Moment { at?: string; when?: string; wait?: number }
interface Shot extends Moment { seconds: number; words?: string[]; end?: string }
/** `cover`: the picture that a silent film begins with. */
interface Film { size: [number, number, number]; lang: Lang; shots: Shot[]; cover?: string }

/** So many metres into a place. */
const into = (place: string, metres: number): string => `game.fromOf('${place}') + ${metres}`
/** Just before somebody. */
const before = (who: string, metres: number): string => `game.trip.meetings.find((m) => m.who === '${who}').x - ${metres}`
/** A second before the first thing in a place that one can hop over. */
const hops = (place: string): string => `game.trip.road.hazards.find((z) => z.x > game.fromOf('${place}') + 6 && z.safe && z.kind !== 'planks').x - 5.5`
const met = (who: string, beat: string): string => `game.trip.meetings.some((m) => m.who === '${who}' && m.beat === '${beat}')`
/** Somebody says this, in either language. */
const says = (words: RegExp): string => `!document.querySelector('#bubble').hidden && ${words}i.test(document.querySelector('#bubble').textContent.replaceAll('\\u00a0', ' '))`
/** Nine pictures of a country, along the sea and then on to the river towers. */
const COUNTRY: Shot[] = [
  { at: into('dunes', 40), seconds: 1.2 },
  { at: into('vinhhy', 22), seconds: 1.5 },
  { at: into('eogio', 16), seconds: 1.5 },
  { at: into('lyson', 20), seconds: 1.4 },
  { at: into('lantern', 10), seconds: 1.4 },
  { at: into('dragon', 0), when: 'game.view.show?.fire > 0.5', seconds: 1.9 },
  { at: into('pass', 30.5), seconds: 1.8 },
  { at: into('lam', 16), seconds: 1.4 },
  { at: into('karst', 10), seconds: 1.6 },
]
const answers = (words: RegExp): string => `!document.querySelector('#answer').hidden && ${words}i.test(document.querySelector('#answer').textContent)`
const story = ({ mum, clock, free }: (typeof SAYS)[Lang]): Shot[] => [
  // Two years of the wrong answer, and then this one.
  { when: answers(/^(Con bận|I’m busy)/), wait: 0.4, seconds: 1.7 },
  { when: answers(/^(Năm nay con cũng|Busy again)/), wait: 0.4, seconds: 1.7 },
  { when: answers(/^(Con về|I’m coming)/), wait: 0.2, seconds: 1.5 },
  { when: '__film.tied >= 6', wait: 0.3, seconds: 3.4, words: mum },
  // The first thing a street has to say to you, all of it at once.
  { when: `game.trip.phase === 'ride' && game.trip.x > 6.2`, seconds: 2.3 },
  // She signals one way, turns the other, and rides on through the water. All three, or it is no joke.
  { at: before('ninja', 2), when: met('ninja', 'signal'), wait: 0.2, seconds: 4.5 },
  { at: hops('vungtau'), seconds: 2.7, words: clock },
  { at: before('police', 14), when: met('police', 'measure'), wait: 0.7, seconds: 2.2 },
  ...COUNTRY,
  { at: into('village', 80), when: met('dad', 'rubbish'), wait: 0.2, seconds: 2.2 },
  { when: `!document.querySelector('#notYet').hidden`, seconds: 1.7 },
  { when: 'game.trip.clock >= 96', wait: 0.5, seconds: 2.1 },
  { when: says(/That’s enough|là được rồi/), seconds: 2.5 },
  // How many are left?
  { when: `document.querySelector('#tets[open] .number')`, seconds: 5 },
  { seconds: 3.6, end: free },
]
/** What a game site asks for: short, without a sound, and nothing written across it. */
const silent = (): Shot[] => [
  { when: '__film.tied >= 6', wait: 0.3, seconds: 4 },
  { at: before('ninja', 2), when: met('ninja', 'signal'), wait: 0.2, seconds: 4.8 },
  { at: before('police', 14), when: met('police', 'measure'), wait: 0.7, seconds: 2.4 },
  { at: into('eogio', 16), seconds: 1.8 },
  { at: into('dragon', 0), when: 'game.view.show?.fire > 0.5', seconds: 2.2 },
  { at: into('pass', 30.5), seconds: 2.4 },
  { at: into('karst', 10), seconds: 2.2 },
  { at: into('village', 80), when: met('dad', 'push'), wait: 0.6, seconds: 1.6 },
]
const SAYS = {
  vi: { mum: ['Mẹ: “Đừng mua gì nhé.”', 'Mình:'], clock: ['Kịp Giao thừa không?'], free: 'Quê bạn ở đâu?<br>Chơi miễn phí ngay trên trình duyệt' },
  en: { mum: ['Mum: “Don’t buy anything.”', 'Me:'], clock: ['Home before midnight?'], free: 'Pick your hometown.<br>Free, in your browser' },
}
const FILMS: Record<string, Film> = {
  'trailer-vi': { size: [540, 960, 2], lang: 'vi', shots: story(SAYS.vi) },
  'trailer-en': { size: [540, 960, 2], lang: 'en', shots: story(SAYS.en) },
  'trailer-wide-vi': { size: [1280, 720, 1.5], lang: 'vi', shots: story(SAYS.vi) },
  'trailer-wide-en': { size: [1280, 720, 1.5], lang: 'en', shots: story(SAYS.en) },
  'crazygames-wide': { size: [1280, 720, 1.5], lang: 'en', shots: silent(), cover: 'launch/cover-wide.png' },
  'crazygames-tall': { size: [540, 810, 2], lang: 'en', shots: silent(), cover: 'launch/cover-tall.png' },
}
/** For journalists: 1920 by 1080, in Vietnamese. */
const PRESS: Record<string, Moment> = {
  '1-chat-qua': { when: '__film.tied >= 9', wait: 0.5 },
  '2-ninja': { at: before('ninja', 2), when: met('ninja', 'gone'), wait: 0.3 },
  '3-csgt': { at: before('police', 14), when: met('police', 'measure'), wait: 1.6 },
  '4-vinh-hy': { at: into('vinhhy', 22) },
  '5-cau-rong': { at: into('dragon', 0), when: 'game.view.show?.fire > 0.93' },
  '6-deo-hai-van': { at: into('pass', 32.5) },
  '7-ninh-binh': { at: into('karst', 5.5) },
  '8-ve-den-nha': { at: into('village', 80), when: says(/pothole|ổ gà/), wait: 1 },
  '9-giao-thua': { when: 'game.trip.clock >= 96', wait: 2.6 },
  '10-con-may-cai-tet': { when: `document.querySelector('#tets[open] .number')`, wait: 4.4 },
}

const STYLE = `
  #tools, #load, #hint, #road .track, #ring { display: none !important }
  #page:not(.end) > #title { display: none }
  #page:has(#words p) #note, #page:has(#words p) #caption { visibility: hidden }
  [data-phase='ride'] #words { top: 17% }
  #words { position: absolute; left: 50%; top: 4%; translate: -50%; width: max-content; max-width: 92vw; display: grid; justify-items: center; gap: 12px; z-index: 9 }
  #words p { position: relative; isolation: isolate; margin: 0; padding: 8px 20px 10px; color: var(--ink); text-align: center; font: 800 28px/1.2 var(--display) }
  #words p::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--shell); filter: url(#cut) }
  #page.end > :not(#title) { display: none !important }
  #plate { position: absolute; z-index: 9; left: 50%; translate: -50% }
  #address { position: absolute; z-index: 9; left: 50%; translate: -50%; isolation: isolate; padding: 8px 28px 12px; width: max-content; text-align: center; color: var(--ink) }
  #address::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--shell); filter: url(#cut) }
  #address b { display: block; font: 800 42px/1.2 var(--display) } #address span { font: 600 21px/1.3 var(--text) }
  @media (min-aspect-ratio: 1/1) { #words { left: 4%; translate: none; justify-items: start } }`

/** Runs in the page: hands that pack and ride exactly the same way every time, and sound that only runs while something is filmed. */
const DIRECTOR = `(() => {
  const F = (window.__film = { clock: 0, steps: 0, idle: 0, keep: true, get tied() { return game.trip.gifts.length } })
  // Exactly as game.pack() does it, or the pile comes out another way: one gift every 108 steps.
  const kind = Object.getPrototypeOf(game.trip), { step } = kind
  kind.step = function () {
    if (!game.view.inside && this.phase === 'pack' && this === game.trip && F.packing && F.tied >= 5 && this.next && ++F.steps > 108 && F.tied < ${GIFTS}) {
      const { x, turns } = game.spot()
      Object.assign(game.view.hold, { x, turns })
      this.drop(x, turns, true)
      game.view.hold.turns = F.steps = 0
    }
    step.call(this)
  }
  F.hands = () => {
    const t = game.trip, { hold } = game.view
    if (game.view.inside) return
    F.packing = true
    if (t.phase === 'pack') {
      if (F.tied >= ${GIFTS} || !t.next) return void (++F.idle > ${FPS} && game.go())
      // First the last one has to lie still.
      if (F.steps < 50 || F.tied < 5) return
      const { x, turns } = game.spot()
      hold.turns = turns
      hold.x += (x - hold.x) * ${(1 - 0.4 ** (15 / FPS)).toFixed(3)}
    }
    // Over it, not through it. Dad says let go.
    else if (t.phase === 'ride' && !t.meetings.some((m) => m.who === 'dad' && !['', 'sit'].includes(m.beat))) {
      const near = t.road.hazards.find((z) => z.safe && z.kind !== 'planks' && z.x > t.x && z.x - t.x < 14)
      if (!near) return void __ride(1)
      if (!__held) __hold((__held = true))
      if (near.x - t.x < t.speed * 0.33 + 0.12) t.hop()
    }
    else if (__held) __hold((__held = false))
  }
  // The band and the wind carry on across the cuts. Whatever else sounds between two shots is not heard.
  game.sound.wake()
  Object.defineProperty(__audio, 'currentTime', { get: () => F.clock })
  for (const { prototype: p } of [AudioBufferSourceNode, AudioScheduledSourceNode]) {
    const { start, stop } = p
    p.start = function (...when) { if (F.keep || this.loop) start.apply(this, when), (this.started = true) }
    if (stop) p.stop = function (...when) { if (this.started) stop.apply(this, when) }
  }
  const { play } = game.sound
  game.sound.play = function (scene, low) {
    if (F.keep) return play.call(this, F.over ? { ...scene, phase: 'midnight', calm: 0 } : { ...scene, calm: 0 }, low)
    this.airs.go(scene.place)
    this.airs.hush(low)
    this.airs.tick(scene.show?.fire)
  }
  F.frame = async (keep) => {
    F.keep = keep
    await __pass(1 / ${FPS}, F.hands, ${FPS})
    if (keep) F.clock += 1 / ${FPS}
  }
  document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${STYLE}</style>`)})
  document.querySelector('#page').insertAdjacentHTML('beforeend', '<div id="words"></div>')
})()`

/** The game, with somebody in it who does what the shots need. */
async function open([w, h]: Film['size'], scale: number, lang: Lang, seconds: number) {
  const s = await Studio.open(`http://localhost:${PORT}/${lang === 'vi' ? 'vi/' : ''}?que=ha-noi&trip=${TRIP}`, w, h, scale, seconds, w < h, `try { localStorage.setItem('home-for-tet', '{"lang":"${lang}","trips":0}') } catch {}`)
  await s.run(`${HANDS}; ${DIRECTOR}`)
  const pass = (seconds: number): Promise<unknown> => s.run(`(async () => { for (let i = 0; i < ${Math.round(seconds * FPS)}; i++) await __film.frame(false) })()`)
  await pass(1)
  const reach = async ({ at, when, wait = 0 }: Moment): Promise<void> => {
    if (at !== undefined) {
      // A run-up, so that everything has been printed and everybody is where they belong.
      for (let t = 0; t < 300 && (await s.run(`game.trip.phase === 'pack'`)); t++) await pass(0.1)
      await s.run(`__held && __hold((__held = false)); window.__at = ${at}; game.ride(__at - 9); 0`)
      for (let t = 0; t < 90 && !(await s.run('game.trip.x >= __at')); t++) await pass(0.1)
    }
    for (let t = 0; when && !(await s.run(`!!(${when})`)); t++) {
      if (t > 1500) throw new Error(`Never ${when}. ${await s.run<string>(`game.trip.phase + ' ' + game.trip.x.toFixed(1) + ' ' + game.trip.meetings.map((m) => m.who + ':' + m.beat).join(' ') + ' ' + document.querySelector('#bubble').textContent`)}`)
      await pass(0.1)
      // Whoever films answers at once, unless the question is what they came for.
      await s.run(`(() => {
        if (${when}) return
        const [asks, wanted] = [document.querySelector('#answer:not([hidden])'), ${JSON.stringify(when)}]
        if (asks) asks.click()
        if (!wanted.includes('notYet')) document.querySelector('#notYet:not([hidden])')?.click()
        // Somebody of 70, so that it has counted to the end before the picture changes.
        const age = document.querySelector('#tets[open] input')
        if (age) (age.value = '70'), age.dispatchEvent(new Event('input'))
        document.querySelector(wanted.includes('#tets') ? '#tets[open] .seal' : '#tets[open] .quiet button:last-child')?.click()
      })()`)
    }
    await pass(wait)
  }
  return { s, reach }
}

async function shoot(name: string, { size, lang, shots, cover }: Film): Promise<string> {
  const total = shots.reduce((sum, c) => sum + c.seconds, 0)
  const scale = size[2] * (DRAFT ? 0.5 : 1)
  const { s, reach } = await open(size, scale, lang, total + 2)
  const [w, h] = [size[0], size[1]].map((n) => 2 * Math.round((n * scale) / 2))
  const picture = `launch/film/${name}-picture.mp4`
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${w}:${h}:in_range=pc:out_range=tv`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', picture], { stdio: ['pipe', 'inherit', 'inherit'] })
  const finished = once(ffmpeg, 'exit')
  const keep = async (image: Buffer): Promise<void> => {
    if (!ffmpeg.stdin.write(image)) await once(ffmpeg.stdin, 'drain')
  }
  const words = (lines: string[] = []): Promise<unknown> => s.run(`document.querySelector('#words').innerHTML = ${JSON.stringify(lines.map((l) => `<p>${l}</p>`).join(''))}; 0`)

  for (const [i, shot] of shots.entries()) {
    await reach(shot)
    if (cover && !i) {
      await s.run(`(async () => { const i = document.body.appendChild(new Image()); i.id = 'cover'; i.style = 'position: fixed; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 99'; i.src = 'data:image/png;base64,${readFileSync(cover, 'base64')}'; await i.decode() })()`)
      const image = await s.shot('jpeg', 93)
      for (let n = 0; n < 0.9 * FPS; n++) await keep(image)
      await s.run(`document.querySelector('#cover').remove(); 0`)
    }
    if (shot.end !== undefined) await s.run(`(async () => {
      __film.over = true
      document.querySelector('#tets')?.remove()
      document.querySelector('#page').classList.add('end')
      const plate = document.querySelector('h1 canvas').cloneNode()
      plate.getContext('2d').drawImage(document.querySelector('h1 canvas'), 0, 0)
      const wide = Math.min(innerWidth * 0.86, innerHeight * 0.62)
      plate.id = 'plate'
      plate.style.cssText = 'width: ' + wide + 'px; height: auto; top: ' + innerHeight * 0.1 + 'px'
      const where = document.createElement('div')
      where.id = 'address'
      where.style.top = innerHeight * 0.13 + wide * plate.height / plate.width + 'px'
      where.innerHTML = ${JSON.stringify(`<b>${ADDRESS}</b><span>${shot.end}</span>`)}
      document.body.append(plate, where)
      game.view.celebrate(9)
    })()`)
    await words(shot.words)
    for (let n = 0; n < shot.seconds * FPS; n++) {
      await s.run('__film.frame(true)')
      await keep(await s.shot('jpeg', 93))
    }
    await words()
    console.log(`${name}: ${i + 1} of ${shots.length}, ${await s.run<string>('game.trip.phase === "ride" ? game.trip.x.toFixed(0) + " m" : game.trip.phase')}`)
  }
  ffmpeg.stdin.end()
  await finished

  const out = `launch/${DRAFT ? 'film/draft-' : ''}${name}.mp4`
  if (cover) {
    await s.close()
    await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', picture, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }), 'exit')
    rmSync(picture, { force: true })
    return `${out}: ${w}x${h}, ${(total + 0.9).toFixed(1)} s, silent`
  }
  const mix = await s.samples(total)
  await s.close()
  // The last second fades away.
  for (let i = Math.max(0, mix.length - 48000 * 4); i < mix.length; i += 2) mix.writeInt16LE(Math.round((mix.readInt16LE(i) * (mix.length - i)) / (48000 * 4)), i)
  const track = `launch/film/${name}.wav`
  writeFileSync(track, wav(mix))
  await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', picture, '-i', track, '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }), 'exit')
  if (process.env['SHEET']) await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=2,scale=${size[0] > size[1] ? 300 : 150}:-1,tile=${size[0] > size[1] ? 6 : 12}x${Math.ceil((total * 2) / (size[0] > size[1] ? 6 : 12))}`, '-frames:v', '1', `launch/film/${name}-sheet.jpg`], { stdio: 'inherit' }), 'exit')
  rmSync(picture, { force: true })
  rmSync(track, { force: true })
  return `${out}: ${w}x${h}, ${total.toFixed(1)} s`
}

async function press(): Promise<string> {
  mkdirSync('launch/press', { recursive: true })
  const { s, reach } = await open([1280, 720, 1.5], 1.5, 'vi', 5)
  for (const [name, moment] of Object.entries(PRESS)) {
    await reach(moment)
    writeFileSync(`launch/press/${name}.png`, await s.shot('png'))
  }
  await s.close()
  return `launch/press: ${Object.keys(PRESS).length} pictures`
}

mkdirSync('launch/film', { recursive: true })
const names = process.argv.slice(2)
for (const n of names) if (n !== 'press' && !FILMS[n]) throw new Error(`No film called ${n}. There are: press, ${Object.keys(FILMS).join(', ')}`)
// Two at a time: each of them keeps several processors busy.
const todo = names.length ? names : ['press', ...Object.keys(FILMS)]
await Promise.all([0, 1].map(async () => {
  for (let n = todo.shift(); n; n = todo.shift()) console.log(n === 'press' ? await press() : await shoot(n, FILMS[n]!))
}))
process.exit()
