import { C } from '../art/ink.ts'
import { COMPANIES } from '../cast/index.ts'
import { LEGAL, POLICE_X, STANDS, mounts, type Meeting } from '../sim/meetings.ts'
import { GIFTS } from '../sim/gifts.ts'
import { RACK, type Trip } from '../sim/trip.ts'
import type { CompanyPainter } from './company.ts'
import type { LoadPainter } from './load.ts'
import { FAR_EDGE } from './road.ts'
import { clamp, mix, smooth } from './stage.ts'

const BEFORE = ['whistle', 'bears', 'sir', 'strap']

/** Two officers, a sunshade, and the family who are being asked about their bear. */
export class OfficersPainter {
  private readonly people: CompanyPainter
  private readonly load: LoadPainter
  /** When the family sets off again. */
  private off = Infinity

  constructor(people: CompanyPainter, load: LoadPainter) {
    this.people = people
    this.load = load
  }

  private find(trip: Trip): Meeting | undefined {
    const m = trip.meetings.find((q) => q.who === 'police')
    return m?.state === 'on' ? m : undefined
  }

  /** The back of the load, where the tape goes up. */
  private tapeX(trip: Trip): number {
    const back = trip.aboard.reduce((least, k) => {
      const { w, h } = GIFTS[k.id]
      const a = k.body.getAngle()
      return Math.min(least, k.body.getPosition().x - (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2)
    }, trip.x + RACK.back)
    return clamp(back - 0.12, trip.x - 2.05, trip.x - 1.55)
  }

  draw(trip: Trip): void {
    const m = this.find(trip)
    if (!m) return
    const { people } = this
    const { beat, since } = m
    const at = POLICE_X
    const road = (x: number, up = 0.6): number => trip.road.y(x) + FAR_EDGE * up
    const say = (who: 'captain' | 'officer' | 'bear', x: number, y: number): void => void people.heads.set(who, { x, y })
    const put = (name: string, x: number, more: { flip?: boolean; up?: number; hop?: number; rolled?: number } = {}): void =>
      void people.figure('police', name, { x, y: road(x, more.up) + (more.hop ?? 0), ...(more.flip ? { flip: true } : {}), ...(more.rolled ? { rolled: more.rolled } : {}) })

    put('tent', at + 0.55, { up: 1.35 })
    const rides = beat === 'gone' && since >= mounts(trip.known)
    if (!rides) put('policeBike', at + STANDS, { up: 1.1 })

    // The family before you. Four helmets, all of them done up in the end.
    const bears = BEFORE.indexOf(beat)
    if (!trip.known && (bears >= 0 || m.t < 16)) {
      if (bears >= 0) this.off = Infinity
      else this.off = Math.min(this.off, m.t)
      const gone = Math.max(0, m.t - this.off - 0.3)
      const x = at + 1.95 + 0.62 * gone * gone
      if (gone < 5) {
        people.figure('gear', 'bearFamily', { x, y: road(x, 0.2), rolled: x })
        say('bear', x + 0.25, road(x) + 1.95)
      }
    }

    const goat = trip.aboard.find((k) => k.id === 'goat')
    const low = !goat || goat.body.getPosition().y - trip.road.y(trip.x) < 1.35
    const { x: bike } = trip
    const facing = bears >= 1
    const close = beat === 'stare' || beat === 'where' || beat === 'baa' || beat === 'they'
    const away = beat === 'helmet' || beat === 'beep' || beat === 'home' || beat === 'go'
    // Once he has said it he walks to his motorbike. He is in no hurry, but he is quicker than he looks.
    const leaves = beat === 'gone' || (beat === 'go' && since > (trip.known ? 0 : 0.75))
    const cap = people.walk('captain', leaves ? at + STANDS - 0.15 : close ? bike + 1.75 : away ? at + 1.5 : at - 0.25, leaves ? 2.7 : 1.9)
    if (rides) {
      people.figure('police', 'capRide', { ...people.spot(trip, m), rolled: m.at })
    } else {
      const pose = ({
        whistle: 'capStop', bears: 'capTalk', sir: 'capLook', strap: 'capTalk', ready: 'capWait', again: 'capTalk', salute: 'capSalute', measure: 'capLook', metres: 'capLook', limit: 'capLook',
        oversize: 'capTalk', board: 'capLook', stare: low ? 'capThink' : 'capLook', where: low ? 'capThink' : 'capTalk', baa: low ? 'capThink' : 'capLook', they: 'capTalk', helmet: 'capWait', beep: 'capWait', home: 'capWait', go: 'capGo',
      } as Record<string, string>)[beat] ?? 'capWait'
      // He turns to whoever it is about. When the two of you talk, he finds something to look at down the road.
      // Turned round like a sheet of paper he would salute with the wrong hand. For that there is a drawing of its own.
      const left = !facing && !away
      const own = left && !!COMPANIES.police?.cuts[`${pose}L`]
      put(own ? `${pose}L` : pose, cap.x, { flip: left && !own, hop: cap.hop })
      say('captain', cap.x, road(cap.x) + 1.86)
    }

    const tape = this.tapeX(trip)
    const behind = beat === 'measure' || beat === 'metres' || beat === 'limit' || beat === 'oversize' || beat === 'board' || beat === 'stare' || beat === 'where' || beat === 'baa'
    const beside = beat === 'they' || beat === 'helmet' || beat === 'beep' || beat === 'home'
    const wanted = behind ? (beat === 'measure' || beat === 'metres' ? tape - 0.3 : beat === 'limit' ? tape - 0.18 : bike + RACK.back - 0.5) : beside ? bike + 1.45 : at + 0.05
    const her = people.walk('officer', wanted, 3.1)
    const threw = beat === 'helmet' && since > 0.2
    const pose = threw ? 'herThrew' : ({ measure: 'herTape', metres: 'herTape', limit: 'herRead', oversize: 'herBoard', board: 'herBoard', stare: 'herTie', where: 'herTie', baa: 'herTie', beep: 'herTalk', home: 'herTalk', go: 'herWave', gone: 'herWave' } as Record<string, string>)[beat] ?? 'herHelmet'
    // At the tape she kneels at once: it is the captain who takes his time.
    // And the letters on her helmet would read backwards.
    const left = beside || (behind && her.x > wanted + 0.3)
    const own = left && !!COMPANIES.police?.cuts[`${pose}L`]
    put(own ? `${pose}L` : pose, her.x, { flip: left && !own, up: beat === 'gone' ? 0.9 : 0.75, hop: her.hop })
    say('officer', her.x, road(her.x) + 1.74)
    if (beat === 'helmet') this.toss(trip, her.x, road(her.x), since)
  }

  /** She throws it. It fits. */
  private toss(trip: Trip, x: number, y: number, since: number): void {
    const { people } = this
    const t = clamp((since - 0.2) / 0.55, 0, 1)
    // Until she lets go it is in her hands, and drawn there.
    if (t <= 0 || t >= 1) return
    const goat = trip.aboard.find((k) => k.id === 'goat')
    const end = goat ? { x: goat.body.getPosition().x, y: goat.body.getPosition().y } : { x: trip.x + 0.22, y: trip.chassis.getPosition().y + 0.82 }
    const start = { x: x - 0.72, y: y + 0.72 }
    people.figure('gear', 'helmetBare', { x: mix(start.x, end.x, t), y: mix(start.y, end.y, t) + Math.sin(t * Math.PI) * 0.55, size: goat ? 1 : 0.72, margin: true })
  }

  /** Whether the helmet has reached the head it is meant for. */
  worn(trip: Trip): boolean {
    const m = this.find(trip)
    return !m || trip.known || m.beat === 'gone' || ['beep', 'home', 'go'].includes(m.beat) || (m.beat === 'helmet' && m.since > 0.75)
  }

  /** Whether the yellow board is up. */
  hung(trip: Trip): boolean {
    const m = this.find(trip)
    return !m || m.beat !== 'board' || m.since > 0.3
  }

  /** The tape goes up along the load, and stops at the top. */
  tape(trip: Trip, lang: 'en' | 'vi'): void {
    const m = this.find(trip)
    if (!m || !['measure', 'metres', 'limit'].includes(m.beat)) return
    const { stage } = this.people
    const { g } = stage
    const long = trip.measured * (m.beat === 'measure' ? smooth((m.since - 0.2) / 1.15) : 1)
    if (long < 0.05) return
    const x = this.tapeX(trip) * 100
    const foot = -trip.road.y(trip.x) * 100
    g.save()
    g.fillStyle = C.yellow
    g.strokeStyle = C.black
    g.lineWidth = 2
    g.fillRect(x - 5, foot - long * 100, 10, long * 100)
    g.strokeRect(x - 5, foot - long * 100, 10, long * 100)
    g.lineWidth = 1.4
    g.beginPath()
    for (let cm = 10; cm < long * 100; cm += 10) {
      g.moveTo(x - 5, foot - cm)
      g.lineTo(x + (cm % 50 ? -1 : 5), foot - cm)
    }
    g.stroke()
    // Two metres is what the law allows.
    if (long >= LEGAL) {
      g.strokeStyle = C.red
      g.lineWidth = 4
      g.setLineDash([11, 8])
      g.beginPath()
      g.moveTo(x - 30, foot - LEGAL * 100)
      g.lineTo(x + mix(30, 200, smooth((long - LEGAL) / 0.5)), foot - LEGAL * 100)
      g.stroke()
    }
    // The figure runs up with it.
    const p = stage.toPage(x / 100, long + trip.road.y(trip.x))
    stage.page()
    g.font = '800 19px "Phudu Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    g.lineWidth = 6
    g.strokeStyle = '#fbf4e2'
    g.fillStyle = C.black
    const words = lang === 'vi' ? long.toFixed(2).replace('.', ',') : long.toFixed(2)
    const y = Math.max(22, p.y - 9)
    g.strokeText(words, Math.max(28, p.x), y)
    g.fillText(words, Math.max(28, p.x), y)
    g.restore()
  }

  /** What the load has been given: a helmet for the goat, or for the dog, and a board. */
  gear(trip: Trip, lang: 'en' | 'vi'): void {
    const { people, load } = this
    const at = load.spot(trip.chassis)
    const [c, s] = [Math.cos(at.a), Math.sin(at.a)]
    const on = (x: number, y: number): { x: number; y: number } => ({ x: at.x + x * c - y * s, y: at.y + x * s + y * c })
    if (trip.board && this.hung(trip)) people.figure('gear', lang === 'vi' ? 'boardVi' : 'boardEn', { ...on(-1.02, 0.4), angle: -at.a + Math.sin(people.stage.time * 5) * 0.02 * Math.min(1, trip.speed), size: 1.05 })
    if (!trip.helmet || !this.worn(trip)) return
    if (trip.helmet === 'dog') return void people.figure('gear', 'helmetBare', { ...on(0.22, 0.82), angle: -at.a, size: 0.72, margin: true })
    const goat = trip.aboard.find((k) => k.id === 'goat')
    if (!goat || load.down) return
    const g = load.spot(goat.body)
    people.figure('gear', 'helmetOnGoat', { x: g.x, y: g.y, angle: -g.a, margin: true })
  }
}
