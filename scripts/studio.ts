/**
 * Runs the real game in a headless Chrome with a clock of our own, so every frame and every sound
 * can be captured exactly, however long each one takes to draw. The dev server must be running.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'

/** Looks for Chrome where each system keeps it. CHROME=/path/to/it saves the search. */
function findChrome(): string {
  const env = process.env
  if (env['CHROME']) return env['CHROME']
  const places =
    process.platform === 'darwin' ? ['/Applications', join(env['HOME'] ?? '', 'Applications')].map((folder) => join(folder, 'Google Chrome.app/Contents/MacOS/Google Chrome'))
    : process.platform === 'win32' ? ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].map((folder) => join(env[folder] ?? '', 'Google/Chrome/Application/chrome.exe'))
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].flatMap((name) => (env['PATH'] ?? '').split(delimiter).map((folder) => join(folder, name)))
  const found = places.find((place) => existsSync(place))
  if (!found) throw new Error('No Chrome found. Install it, or say where it is: CHROME=/path/to/chrome')
  return found
}

/** Put in the page before anything else runs: time moves only when we say so. */
export const CLOCK = (seconds: number): string => `(() => {
  let now = 0, next = 1, zero = 0
  const timers = new Map(), frames = new Map()
  Object.defineProperty(performance, 'now', { value: () => now })
  // The hands in the studio are not real ones, but there has to be sound.
  Object.defineProperty(navigator, 'userActivation', { value: { hasBeenActive: true, isActive: true } })
  window.requestAnimationFrame = (f) => (frames.set(next, f), next++)
  window.cancelAnimationFrame = (id) => frames.delete(id)
  window.setTimeout = (f, ms = 0, ...args) => (timers.set(next, { at: now + ms, f, args }), next++)
  window.clearTimeout = (id) => timers.delete(id)
  window.__zero = () => { zero = now }
  window.__tick = (ms) => {
    now += ms
    for (const [id, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.delete(id)) t.f(...t.args)
    const due = [...frames.values()]
    frames.clear()
    for (const f of due) f(now)
    for (const a of document.getAnimations()) {
      a.pause()
      const to = (a.currentTime ?? 0) + ms
      to >= a.effect.getComputedTiming().endTime ? a.finish() : (a.currentTime = to)
    }
  }
  // One frame at a time, with a real pause in between so that promises and pictures can finish.
  const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0) })
  window.__pass = async (seconds, each, fps = 60) => {
    for (let i = 0; i < Math.round(seconds * fps); i++) { each?.(); __tick(1000 / fps); await breathe() }
  }
  window.AudioContext = class extends OfflineAudioContext {
    constructor() { super(2, 48000 * ${seconds}, 48000); window.__audio = this }
    get currentTime() { return (now - zero) / 1000 }
    get state() { return 'running' }
    resume() { return Promise.resolve() }
    suspend() { return Promise.resolve() }
  }
})()`

export class Studio {
  /** Never leave a browser or its folder behind, even when a script fails or somebody presses Ctrl+C. */
  private static readonly running = new Set<Studio>()
  static {
    process.once('exit', () => Studio.running.forEach((s) => (s.chrome.kill('SIGKILL'), s.sweep())))
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.once(signal, () => process.exit(1))
  }

  private readonly chrome: ChildProcess
  private readonly profile: string
  private socket!: WebSocket
  private session = ''
  private id = 0
  private readonly waiting = new Map<number, { done: (v: any) => void; fail: (e: Error) => void }>()
  private readonly touches = new Map<number, { x: number; y: number }>()

  private constructor() {
    const chrome = findChrome()
    this.profile = mkdtempSync(join(tmpdir(), 'home-for-tet-'))
    this.chrome = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${this.profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
    Studio.running.add(this)
  }

  private sweep(): void {
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    Studio.running.delete(this)
  }

  /** `scale` is device pixels per CSS pixel. `seconds` is the longest sound that can be recorded. */
  static async open(url: string, width: number, height: number, scale = 1, seconds = 150, touch = false, before = '', ready = '!!window.game'): Promise<Studio> {
    const s = new Studio()
    const address = await new Promise<string>((done, fail) => {
      let log = ''
      s.chrome.stderr!.on('data', (d: Buffer) => {
        log += d.toString()
        const m = /DevTools listening on (ws:\S+)/.exec(log)
        if (m) done(m[1]!)
      })
      s.chrome.on('exit', () => fail(new Error(`Chrome stopped: ${log}`)))
    })
    s.socket = new WebSocket(address)
    await new Promise((done, fail) => (s.socket.addEventListener('open', done), s.socket.addEventListener('error', fail)))
    s.socket.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data)) as { id?: number; result?: unknown; error?: { message: string } }
      const w = m.id !== undefined && s.waiting.get(m.id)
      if (!w) return
      s.waiting.delete(m.id!)
      m.error ? w.fail(new Error(m.error.message)) : w.done(m.result)
    })
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' })
    s.session = (await s.send('Target.attachToTarget', { targetId, flatten: true })).sessionId
    await s.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: touch })
    if (touch) await s.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await s.send('Page.enable')
    await s.send('Page.addScriptToEvaluateOnNewDocument', { source: `${before};\n${CLOCK(seconds)}` })
    await s.send('Page.navigate', { url })
    for (let i = 0; i < 400; i++) {
      await new Promise((done) => setTimeout(done, 25))
      if (await s.run('window.__tick?.(16), ' + ready).catch(() => false)) return s
    }
    throw new Error(`The game did not start at ${url}. Is the dev server running? (pnpm dev)`)
  }

  /** Anything else Chrome can be asked to do. */
  send(method: string, params: object = {}): Promise<any> {
    const id = ++this.id
    this.socket.send(JSON.stringify({ id, method, params, ...(this.session && { sessionId: this.session }) }))
    return new Promise((done, fail) => this.waiting.set(id, { done, fail }))
  }

  /** What Chrome tells by itself, once the part of it that tells has been enabled. */
  hear(listen: (method: string, params: any) => void): void {
    this.socket.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data)) as { method?: string; params?: unknown }
      if (m.method) listen(m.method, m.params)
    })
  }

  async run<T = any>(code: string): Promise<T> {
    const r = await this.send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value as T
  }

  /** A real key, as the browser sees it. */
  async key(key: string, code = key): Promise<void> {
    const text = key === 'Enter' ? '\r' : undefined
    await this.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, text, windowsVirtualKeyCode: { Tab: 9, Enter: 13 }[key] })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code })
  }

  /** A real click, which the browser takes as the person's own wish. */
  async click(x: number, y: number): Promise<void> {
    for (const type of ['mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }

  /** A real finger, or several, each with a number of its own. It leaves the glass where it was last. */
  async finger(type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0, id = 0): Promise<void> {
    if (type !== 'touchEnd') this.touches.set(id, { x, y })
    await this.send('Input.dispatchTouchEvent', { type, touchPoints: [{ id, ...this.touches.get(id)! }] })
    if (type === 'touchEnd') this.touches.delete(id)
  }

  async shot(format: 'png' | 'jpeg' = 'png', quality = 95): Promise<Buffer> {
    const { data } = await this.send('Page.captureScreenshot', { format, ...(format === 'jpeg' && { quality }), optimizeForSpeed: true })
    return Buffer.from(data, 'base64')
  }

  /** Everything heard since `__zero()`: 48,000 pairs of 16-bit samples a second. */
  async samples(seconds: number, from = '__audio'): Promise<Buffer> {
    await this.run(`(async () => { window.__heard = await ${from}.startRendering() })()`)
    // A whole trip in one piece is more than the line to the browser can carry.
    const pieces: Buffer[] = []
    for (let at = 0; at < seconds; at += 20)
      pieces.push(Buffer.from(await this.run<string>(`(() => {
        const [l, r] = [__heard.getChannelData(0), __heard.getChannelData(1)]
        const first = ${at} * 48000, n = Math.max(0, Math.min(l.length, Math.round(${Math.min(seconds, at + 20)} * 48000)) - first)
        const out = new Int16Array(n * 2)
        for (let i = 0; i < n; i++) { out[i * 2] = Math.max(-1, Math.min(1, l[first + i])) * 32767; out[i * 2 + 1] = Math.max(-1, Math.min(1, r[first + i])) * 32767 }
        const bytes = new Uint8Array(out.buffer)
        let s = ''
        for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
        return btoa(s)
      })()`), 'base64'))
    return Buffer.concat(pieces)
  }

  async sound(seconds: number): Promise<Buffer> {
    return wav(await this.samples(seconds))
  }

  async close(): Promise<void> {
    this.socket.close()
    const gone = new Promise((done) => this.chrome.once('exit', done))
    this.chrome.kill()
    await gone
    // A helper that outlives Chrome may hold on to its output, and Node would wait for it.
    this.chrome.stderr!.destroy()
    this.sweep()
  }
}

export function wav(data: Buffer): Buffer {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(2, 22)
  head.writeUInt32LE(48000, 24)
  head.writeUInt32LE(192000, 28)
  head.writeUInt16LE(4, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

/** Runs in the page: hands on the game, through the same events a person makes. */
export const HANDS = `
  window.__touch = (type, x, y) => document.querySelector('#stage').dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: x, clientY: y ?? innerHeight * 0.4, button: 0 }))
  window.__held = false
  window.__hold = (on) => __touch(on ? 'pointerdown' : 'pointerup', innerWidth / 2)
  /** Call every frame: rides the way someone paying attention does. boldness 1 is careful. */
  window.__ride = (boldness = 1) => {
    const t = game.trip
    let allowed = 9
    for (const z of t.road.hazards) {
      const gap = z.x - t.x - 1.6
      if (gap < -4 || gap > 16) continue
      const c = t.crossings.find((k) => k.hazard === z)
      if (c && c.progress >= 1) continue
      allowed = Math.min(allowed, Math.sqrt(((z.safe || 2) * boldness) ** 2 + 4.8 * Math.max(0, gap - 0.4)))
    }
    const on = t.phase === 'ride' && t.speed < allowed
    if (on !== window.__held) __hold((window.__held = on))
  }
`
