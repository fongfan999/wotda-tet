/**
 * Records the family. Every line that Mum, Dad, Gran, your sister and Tí say, in the way people talk in the north, the centre and the south,
 * is sent to a speech service once, and what comes back is kept in public/voices. The game hums whatever has no recording.
 *
 *   node scripts/voices.ts                 what there is to record, and what is missing. Costs nothing.
 *   node scripts/voices.ts record          records what is missing. Add nam, trung or bac, and mum, dad, gran, ti or sister, for only those.
 *   node scripts/voices.ts record --again  also what is there already
 *   node scripts/voices.ts cast            lets every one of them say one line, to listen to before paying for all of it
 *
 * It needs ffmpeg, and in .env either GEMINI_API_KEY (aistudio.google.com) or ELEVENLABS_API_KEY with a voice for each of the family:
 * ELEVENLABS_MUM_NAM=…, ELEVENLABS_MUM=… for every part of the country, and so on. With both keys, --with gemini or --with elevenlabs says which.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Tongue } from '../src/sim/homes.ts'
import type { Voice } from '../src/sound/voices.ts'

interface Said { who: Voice; vi: string }
const FAMILY: readonly Voice[] = ['mum', 'dad', 'gran', 'ti', 'sister']
const TONGUES: readonly Tongue[] = ['bac', 'trung', 'nam']
/** The words come out of the game itself, and the game talks the way the home does that it was started with. */
const FROM: Record<Tongue, readonly string[]> = { bac: ['ha-noi'], trung: ['nghe-an', 'quang-ngai'], nam: ['can-tho'] }

const here = fileURLToPath(import.meta.url)
const root = join(dirname(here), '..')
const folder = (tongue: Tongue): string => join(root, 'public/voices', tongue)
const words = process.argv.slice(2)

// What they say -----------------------------------------------------------------------------------

async function lines(): Promise<Said[]> {
  const [story, { WORDS }, { PLACES }] = await Promise.all([import('../src/story.ts'), import('../src/text.ts'), import('../src/sim/road.ts')])
  const all: Said[] = []
  const add = (who: string, vi: string): void => void ((FAMILY as readonly string[]).includes(who) && vi && all.push({ who: who as Voice, vi }))
  /** Messages know who has written them. */
  const letters = (it: unknown): void => {
    if (!it || typeof it !== 'object') return
    const { who, vi } = it as Partial<Said>
    if (typeof who === 'string' && typeof vi === 'string') add(who, vi)
    for (const inside of Object.values(it)) letters(inside)
  }
  for (const part of Object.values(story)) letters(part)
  letters(story.no30th(true))
  for (let home = 0; home < 60; home++) for (const { message } of story.letters(home, new Set())) letters(message)
  const ask = WORDS.vi.ask
  for (const n of [undefined, 40, 12, 3, 1]) add('mum', ask(n))
  for (const [key, who] of Object.entries(story.SPEAKS)) add(who, story.SCENE[key as keyof typeof story.SPEAKS].vi)
  for (const line of Object.values(story.GATE)) add('dad', line.vi)
  for (const [key, line] of Object.entries(story.LEAVE)) if (key !== 'tet') add(key === 'bin' ? 'dad' : 'mum', line.vi)
  for (const line of story.LEAVING) add('mum', line.vi)
  for (const { id } of PLACES) add('sister', story.found(id).vi)
  add('sister', story.FRIDGE.vi)
  const { about, ...rest } = WORDS.vi.mum
  for (const line of [...Object.values(rest), ...Object.values(about)]) add('mum', line)
  return [...new Map(all.map((one) => [`${one.who} ${one.vi}`, one])).values()]
}

if (words[0] === '--lines') {
  ;(globalThis as { QUE?: string }).QUE = words[1]!
  process.stdout.write(JSON.stringify(await lines()))
  process.exit(0)
}

const script = (tongue: Tongue): Said[] => {
  const all = FROM[tongue].flatMap((home) => JSON.parse(execFileSync(process.execPath, [here, '--lines', home], { encoding: 'utf8' })) as Said[])
  return [...new Map(all.map((one) => [`${one.who} ${one.vi}`, one])).values()]
}

// How they say it --------------------------------------------------------------------------------

const REGION: Record<Tongue, string> = {
  bac: 'a village in the Red River Delta near Hà Nội, with a clear, everyday northern Vietnamese accent (giọng Bắc)',
  trung: 'a village on the central coast of Vietnam, with a natural central Vietnamese accent (giọng Trung, Quảng Ngãi)',
  nam: 'a village in the Mekong Delta near Cần Thơ, with a soft, warm southern Vietnamese accent (giọng miền Tây)',
}
const PEOPLE: Record<Voice, { is: string; gemini: string }> = {
  mum: { is: 'a mother of about sixty. Warm and tired, close to the microphone, never dramatic. She misses her grown-up child very much and hides it behind everyday things', gemini: 'Sulafat' },
  dad: { is: 'a father in his sixties. Few words, low and dry and a little hoarse. He would never admit that he has been waiting', gemini: 'Algenib' },
  gran: { is: 'a great-grandmother of nearly ninety. Thin, slow, a little shaky, with a smile in it', gemini: 'Gacrux' },
  ti: { is: 'a lively eight-year-old boy, bright and high and quick', gemini: 'Leda' },
  sister: { is: 'a younger sister in her early thirties who teases, quick and cheerful', gemini: 'Aoede' },
}
/** The few that everything else is there for. */
const TENDER = /không con\?|chưa con\?|để phần|Chờ con|về là được rồi|về là (có )?quà rồi|Cả nhà chờ|con lại về\?|con về nữa\?/

const how = (tongue: Tongue, { who, vi }: Said): string =>
  `You are ${PEOPLE[who].is}, from ${REGION[tongue]}. Speak like a real person at home on the phone or in the yard, not like an announcer.${TENDER.test(vi) ? ' Say this one very gently, with a small pause before the last word.' : ''}`

// The services -----------------------------------------------------------------------------------

const env: Record<string, string | undefined> = { ...process.env }
if (existsSync(join(root, '.env'))) for (const line of readFileSync(join(root, '.env'), 'utf8').split('\n')) {
  const [, name, value] = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line) ?? []
  if (name && value) env[name] ??= value.replace(/^(['"])(.*)\1$/, '$2')
}
const wanted = words.includes('--with') ? words[words.indexOf('--with') + 1] : undefined
const service = wanted ?? (env['GEMINI_API_KEY'] ? 'gemini' : env['ELEVENLABS_API_KEY'] ? 'elevenlabs' : undefined)

/** Asks again when the service is busy, a little later each time. */
async function ask(url: string, init: RequestInit): Promise<Response> {
  for (let go = 0; ; go++) {
    const r = await fetch(url, init)
    if (r.ok) return r
    const said = (await r.text()).slice(0, 400)
    if (go > 5 || (r.status !== 429 && r.status < 500)) throw new Error(`${r.status} ${said}`)
    // "Please retry in 32.5s."
    const wait = Number(/retry in ([\d.]+)s/i.exec(said)?.[1] ?? 4 * 2 ** go)
    if (wait > 90) throw new Error(`${r.status} ${said}`)
    await new Promise((done) => setTimeout(done, wait * 1000 + 500))
  }
}

/** Models come and go, so the service is asked which it has. */
let model: Promise<string> | undefined
const gemini = 'https://generativelanguage.googleapis.com/v1beta'
async function speakGemini(tongue: Tongue, said: Said): Promise<{ data: Buffer; input: string[] }> {
  const headers = { 'x-goog-api-key': env['GEMINI_API_KEY']!, 'content-type': 'application/json' }
  model ??= env['GEMINI_TTS_MODEL'] ? Promise.resolve(env['GEMINI_TTS_MODEL']) : (async () => {
    const { models } = (await (await ask(`${gemini}/models?pageSize=1000`, { headers })).json()) as { models: { name: string }[] }
    const all = models.map((m) => m.name.replace('models/', '')).filter((m) => /tts/.test(m)).sort()
    const best = all.filter((m) => /pro/.test(m)).at(-1) ?? all.at(-1)
    if (!best) throw new Error('This key has no model that can speak.')
    console.log(`Gemini speaks with ${best}. GEMINI_TTS_MODEL chooses another of ${all.join(', ')}.`)
    return best
  })()
  const body = {
    contents: [{ parts: [{ text: `${how(tongue, said)}\n\nSay in Vietnamese, and nothing else:\n${said.vi}` }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: env[`GEMINI_${said.who.toUpperCase()}`] ?? PEOPLE[said.who].gemini } } } },
  }
  const r = (await (await ask(`${gemini}/models/${await model}:generateContent`, { method: 'POST', headers, body: JSON.stringify(body) })).json()) as { candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType: string } }[] } }[] }
  const sound = r.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData
  if (!sound) throw new Error('no sound came back')
  return { data: Buffer.from(sound.data, 'base64'), input: ['-f', 's16le', '-ar', /rate=(\d+)/.exec(sound.mimeType)?.[1] ?? '24000', '-ac', '1'] }
}
async function speakElevenLabs(tongue: Tongue, said: Said): Promise<{ data: Buffer; input: string[] }> {
  const headers = { 'xi-api-key': env['ELEVENLABS_API_KEY']!, 'content-type': 'application/json' }
  const name = `ELEVENLABS_${said.who.toUpperCase()}`
  const voice = env[`${name}_${tongue.toUpperCase()}`] ?? env[name]
  if (!voice) throw new Error(`Which voice is ${said.who}? Put ${name}_${tongue.toUpperCase()}=<voice id> into .env.`)
  model ??= env['ELEVENLABS_MODEL'] ? Promise.resolve(env['ELEVENLABS_MODEL']) : (async () => {
    const models = (await (await ask('https://api.elevenlabs.io/v1/models', { headers })).json()) as { model_id: string; can_do_text_to_speech?: boolean; languages?: { language_id: string }[] }[]
    const all = models.filter((m) => m.can_do_text_to_speech !== false && m.languages?.some((l) => l.language_id === 'vi')).map((m) => m.model_id)
    const best = all.filter((m) => /^eleven_v\d+$/.test(m)).sort().at(-1) ?? all[0]
    if (!best) throw new Error('This account has no model that speaks Vietnamese.')
    console.log(`ElevenLabs speaks with ${best}. ELEVENLABS_MODEL chooses another of ${all.join(', ')}.`)
    return best
  })()
  const body = { text: said.vi, model_id: await model, language_code: 'vi', voice_settings: { stability: 0.5, similarity_boost: 0.8 } }
  const r = await ask(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { method: 'POST', headers, body: JSON.stringify(body) })
  return { data: Buffer.from(await r.arrayBuffer()), input: ['-f', 'mp3'] }
}

/** Without the silence at both ends, all equally loud, and small. */
function keep(file: string, { data, input }: { data: Buffer; input: string[] }): number {
  mkdirSync(dirname(file), { recursive: true })
  const edge = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03'
  const done = spawnSync('ffmpeg', ['-v', 'error', '-y', ...input, '-i', 'pipe:0', '-af', `${edge},areverse,${edge.replace('0.03', '0.12')},areverse,loudnorm=I=-19:TP=-2:LRA=9`, '-ac', '1', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1', file], { input: data })
  if (done.status) throw new Error(done.stderr.toString() || 'ffmpeg is not there')
  return length(file)
}
const length = (file: string): number => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }))

// What there is to do -----------------------------------------------------------------------------

const { nameOf } = await import('../src/sound/voices.ts')
const book = join(root, 'src/sound/voices.json')
const known = JSON.parse(readFileSync(book, 'utf8')) as Partial<Record<Tongue, Record<string, number>>>
const only = { tongue: TONGUES.filter((t) => words.includes(t)), who: FAMILY.filter((w) => words.includes(w)) }
const tongues = only.tongue.length ? only.tongue : TONGUES
const who = only.who.length ? only.who : FAMILY
const does = words[0] === 'record' || words[0] === 'cast' ? words[0] : undefined
const again = words.includes('--again') || does === 'cast'

let todo = tongues.flatMap((tongue) => script(tongue).filter((one) => who.includes(one.who)).map((said) => ({ tongue, said, name: nameOf(said.who, said.vi) })))
for (const tongue of tongues) {
  const all = todo.filter((t) => t.tongue === tongue)
  const there = all.filter((t) => existsSync(join(folder(tongue), `${t.name}.mp3`)))
  console.log(`${tongue.padEnd(6)} ${all.length} lines, ${all.reduce((n, t) => n + t.said.vi.length, 0)} letters, ${there.length} recorded`)
}
if (!does) process.exit(0)
if (!service || !env[service === 'gemini' ? 'GEMINI_API_KEY' : 'ELEVENLABS_API_KEY']) {
  console.error('Nobody can speak yet: there is no GEMINI_API_KEY and no ELEVENLABS_API_KEY in .env.')
  process.exit(1)
}

const cast = join(root, 'launch/cast')
if (does === 'cast') {
  const first = new Set<string>()
  todo = todo.filter(({ tongue, said }) => said.vi.length > 18 && !first.has(tongue + said.who) && first.add(tongue + said.who))
} else if (!again) todo = todo.filter((t) => !existsSync(join(folder(t.tongue), `${t.name}.mp3`)))

const failed: string[] = []
const queue = [...todo]
const work = async (): Promise<void> => {
  for (let one = queue.shift(); one; one = queue.shift()) {
    const { tongue, said, name } = one
    try {
      const file = does === 'cast' ? join(cast, `${tongue}-${said.who}.mp3`) : join(folder(tongue), `${name}.mp3`)
      const long = keep(file, await (service === 'gemini' ? speakGemini : speakElevenLabs)(tongue, said))
      // Twenty seconds for four words is somebody reading the stage directions aloud.
      if (long < 0.25 || long > 3 + said.vi.length * 0.16) {
        rmSync(file)
        throw new Error(`${long.toFixed(1)} s cannot be right`)
      }
      console.log(`${tongue} ${said.who.padEnd(6)} ${long.toFixed(1)} s  ${said.vi}`)
    } catch (error) {
      failed.push(`${tongue} ${said.who}: ${said.vi}\n  ${(error as Error).message}`)
      // A wrong key does not get better.
      if (/^(400|401|403|404) /.test((error as Error).message)) queue.length = 0
    }
  }
}
await Promise.all(Array.from({ length: 3 }, work))

// The book is written from what is there. Files of lines that nobody says any more can go.
if (does === 'record') {
  for (const tongue of TONGUES) {
    if (!existsSync(folder(tongue))) continue
    const names = new Set(script(tongue).map((s) => nameOf(s.who, s.vi)))
    const files = readdirSync(folder(tongue)).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()
    const old = files.filter((f) => !names.has(f))
    if (old.length) console.log(`${tongue}: nobody says these any more, delete them if you like: ${old.join(', ')}`)
    known[tongue] = Object.fromEntries(files.filter((f) => names.has(f)).map((f) => [f, Math.round(length(join(folder(tongue), `${f}.mp3`)) * 100) / 100]))
  }
  writeFileSync(book, `${JSON.stringify(known)}\n`)
  const size = TONGUES.filter((t) => existsSync(folder(t))).flatMap((t) => readdirSync(folder(t)).map((f) => statSync(join(folder(t), f)).size)).reduce((a, b) => a + b, 0)
  console.log(`${Object.values(known).reduce((n, t) => n + Object.keys(t).length, 0)} lines in the book, ${(size / 1e6).toFixed(1)} MB in public/voices.`)
} else console.log(`Listen to them in ${cast}.`)
if (failed.length) {
  console.error(`\n${failed.length} did not work. Run it again for the rest.\n${failed.slice(0, 5).join('\n')}`)
  process.exit(1)
}
