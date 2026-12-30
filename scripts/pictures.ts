/**
 * Makes the still pictures from the game itself: the icons, the link previews and the store covers.
 * The dev server must be running: node scripts/pictures.ts [share|cover|icon]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { HANDS, Studio } from './studio.ts'

type Lang = 'en' | 'vi'
interface Still {
  to: string
  size: [number, number]
  lang: Lang
  /** Which trip, how many gifts, and where the bike stands. A few hundred were tried for a load that looks like this on arrival. */
  trip: [seed: number, gifts: number, x: string]
  /** Wait for this to happen there. */
  until?: string
  /** Where the bike goes on the picture (0 to 1), how many pixels a metre is, and the title: from the left, from the top, how wide. */
  bike: [x: number, y: number, metre: number]
  title: [left: number, top: number, wide: number]
  /** The question the game begins with: its middle, from the left and from the top, and how high its letters are. And the clock: from the right, from the top, how much bigger. */
  asks?: [x: number, y: number, letters: number]
  clock?: [right: number, top: number, size: number]
}

const PORT = process.env['PORT'] ?? '5188'
/** Sunset at Vĩnh Hy, with the goat on top. */
const SEA: Pick<Still, 'trip'> = { trip: [84, 10, `game.fromOf('vinhhy') + 22`] }
const DRAGON: Pick<Still, 'trip' | 'until'> = { trip: [84, 10, `game.fromOf('dragon') + 12.6`], until: 'game.view.land.show.fire > 0.93 && game.view.land.show.water < 0.01' }
const STILLS: Still[] = [
  { to: 'public/share.jpg', size: [1200, 630], lang: 'en', ...SEA, bike: [0.2, 0.9, 88], title: [330, 20, 400], asks: [530, 300, 44], clock: [28, 26, 1.7] },
  { to: 'public/share-vi.jpg', size: [1200, 630], lang: 'vi', ...SEA, bike: [0.2, 0.9, 88], title: [330, 20, 400], asks: [530, 300, 44], clock: [28, 26, 1.7] },
  { to: 'launch/cover-wide.png', size: [1920, 1080], lang: 'en', ...DRAGON, bike: [0.27, 0.9, 146], title: [548, 14, 614] },
  { to: 'launch/cover-tall.png', size: [800, 1200], lang: 'en', trip: [84, 10, `game.fromOf('karst') + 13`], bike: [0.42, 0.83, 96], title: [50, 40, 700] },
  { to: 'launch/cover-square.png', size: [800, 800], lang: 'en', trip: [84, 10, `game.fromOf('karst') + 13`], bike: [0.36, 0.84, 78], title: [20, 18, 470] },
]

mkdirSync('launch', { recursive: true })
const only = process.argv.slice(2)
const wanted = (to: string): boolean => !only.length || only.some((o) => to.includes(o))
await Promise.all([
  ...STILLS.filter((s) => wanted(s.to)).map(async ({ to, size, lang, trip: [seed, gifts, x], until = 'true', bike: [fx, fy, metre], title: [left, top, wide], asks, clock }) => {
    const s = await Studio.open(`http://localhost:${PORT}/?que=ha-noi&trip=${seed}`, ...size, 1, 5, false, `try { localStorage.setItem('home-for-tet', '{"lang":"${lang}","muted":true,"trips":1,"met":true,"que":"ha-noi"}') } catch {}`)
    await s.run(`${HANDS}; document.head.insertAdjacentHTML('beforeend', '<style>#page { display: none !important } #plate { position: absolute; z-index: 9 }</style>'); 0`)
    await s.run('__pass(1.3)')
    await s.run(`game.pack(${gifts}); 0`)
    await s.run('__pass(0.6)')
    await s.run(`game.go(); window.__at = ${x}; game.ride(__at - 5); 0`)
    await s.run(`game.view.aim = function (bike) { Object.assign(this.stage.cam, { scale: ${metre}, fx: this.stage.w * ${fx}, fy: this.stage.h * ${fy}, lead: 0, x: bike.x, y: game.trip.road.y(bike.x) }) }; 0`)
    for (let i = 0; i < 90 && (await s.run('game.trip.x < __at - 2.4')); i++) await s.run('__pass(0.1, () => __ride(1), 60)')
    await s.run('__held && __hold((__held = false)); 0')
    await s.run('__pass(2.4, undefined, 40)')
    for (let i = 0; i < 160 && !(await s.run(`!!(${until})`)); i++) await s.run('__pass(0.1, undefined, 30)')
    await s.run(`(async () => {
      const [{ cut }, { PAPERS }] = await Promise.all([import('/src/art/sprites.ts'), import('/src/cast/index.ts')])
      const art = PAPERS.title.cuts['${lang === 'vi' ? 'plateVi' : 'plateEn'}']
      const { image } = cut(${wide} / art.w, art.w, art.h, art.w / 2, art.h, 1, art.draw)
      image.id = 'plate'
      image.style.cssText = 'left: ${left}px; top: ${top}px; width: ${wide}px'
      document.body.append(image)
      const asks = ${JSON.stringify(asks ?? null)}
      if (asks) document.body.insertAdjacentHTML('beforeend', \`<p id="asks" style="position: absolute; z-index: 9; left: \${asks[0]}px; top: \${asks[1]}px; translate: -50% -50%; rotate: -2deg; margin: 0; padding: 0.22em 0.6em 0.3em; white-space: nowrap; isolation: isolate; color: var(--ink); font: 900 \${asks[2]}px/1.1 var(--display); text-transform: uppercase"><i style="position: absolute; inset: 0; z-index: -1; background: var(--shell); border: 3px solid var(--ink); border-radius: 5px; filter: url(#cut)"></i>${lang === 'vi' ? 'Quê bạn ở đâu?' : 'Where is home?'}</p>\`)
      const clock = ${JSON.stringify(clock ?? null)}
      if (clock) {
        const board = document.querySelector('#clock')
        board.style.cssText = \`position: absolute; z-index: 9; right: \${clock[0]}px; top: \${clock[1]}px; --size: \${clock[2]}\`
        document.body.append(board)
      }
      await __pass(0.05)
    })()`)
    // Some chat apps leave out a preview that weighs too much.
    writeFileSync(to, to.endsWith('.jpg') ? await s.shot('jpeg', 82) : await s.shot())
    console.log(to, await s.run('game.trip.x.toFixed(1) + " m, " + game.trip.aboard.map((g) => g.id).join(" ")'))
    await s.close()
  }),
  (async () => {
    if (!wanted('icon')) return
    const s = await Studio.open(`http://localhost:${PORT}/?que=ha-noi&trip=1`, 512, 512, 1, 5)
    // The goat's head, drawn afresh at each size. A tab shows it hardly bigger than a letter.
    for (const [to, size] of [['public/icon.png', 96], ['public/icon-home.png', 180]] as const) {
      const url = await s.run<string>(`(async () => {
        const { cut, put } = await import('/src/art/sprites.ts')
        const { GIFT_ART } = await import('/src/art/gifts.ts')
        const c = document.createElement('canvas'); c.width = c.height = ${size}
        const g = c.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.fillStyle = '#c8402a'; g.fillRect(0, 0, ${size}, ${size})
        g.scale(${size} / 512 * 8.6, ${size} / 512 * 8.6); g.translate(512 / 8.6 / 2 - 24, 512 / 8.6 / 2 + 25.5)
        put(g, cut(${size} / 512 * 8.6 * 2, 124, 124, 62, 62, 4, GIFT_ART.goat), 0, 0)
        return c.toDataURL('image/png')
      })()`)
      writeFileSync(to, Buffer.from(url.split(',')[1]!, 'base64'))
      console.log(to)
    }
    await s.close()
  })(),
])
process.exit()
