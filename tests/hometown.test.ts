import { existsSync, readdirSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GIFT_IDS } from '../src/sim/gifts.ts'
import { HOMES, settle } from '../src/sim/homes.ts'
import recorded from '../src/sound/voices.json' with { type: 'json' }

/** The game from the start, for somebody from there. */
async function from(id: string) {
  vi.resetModules()
  settle(id)
  const [road, story, text, voices] = await Promise.all([import('../src/sim/road.ts'), import('../src/story.ts'), import('../src/text.ts'), import('../src/sound/voices.ts')])
  return { ...road, ...story, ...text, ...voices }
}

describe('hometown', () => {
  beforeEach(() => void vi.resetModules())

  it.each(HOMES.map((h) => [h.id, h.km] as const))('has a road to %s that gets shorter all the way, and ends on the evening of the 29th', async (id, km) => {
    const { PLACES, LENGTH, kmLeft, hourAt } = await from(id)
    expect(PLACES[0]!.id).toBe('city')
    expect(PLACES.at(-1)!.id).toBe('village')
    expect(kmLeft(0)).toBe(km)
    expect(kmLeft(LENGTH)).toBe(0)
    for (let x = 1; x <= LENGTH; x++) {
      expect(kmLeft(x), `${x} m`).toBeLessThanOrEqual(kmLeft(x - 1))
      expect(hourAt(x), `${x} m`).toBeGreaterThanOrEqual(hourAt(x - 1))
    }
    // The 26th begins at hour 0. The year ends at 96.
    expect(hourAt(LENGTH)).toBeGreaterThan(72)
    expect(hourAt(LENGTH)).toBeLessThan(96)
  })

  it('talks the way people talk there', async () => {
    const said = async (id: string): Promise<string> => {
      const { SCENE, SPEAKS, GATE, WORDS } = await from(id)
      return [...Object.keys(SPEAKS).map((key) => SCENE[key as keyof typeof SCENE].vi), ...Object.values(GATE).map((line) => line.vi), WORDS.vi.mum.hello, WORDS.vi.mum.last].join(' ')
    }
    expect(await said('can-tho')).not.toMatch(/(?<!\p{L})(mẹ|bố)(?!\p{L})/iu)
    expect(await said('ha-noi')).not.toMatch(/(?<!\p{L})(má|ba|hổng)(?!\p{L})/iu)
    expect(await said('nghe-an')).toMatch(/(?<!\p{L})(mô|chừ|ni|rứa|răng)(?!\p{L})/iu)
  })

  it('gives every line of the family a file name of its own', async () => {
    const { nameOf, tonight, letters } = await from('ha-noi')
    const all = [...tonight(GIFT_IDS, false), ...tonight([], true), ...letters(0, new Set()).map((b) => b.message)].filter((one) => one.who !== 'radio') as { who: 'mum'; vi: string }[]
    const lines = new Set(all.map((one) => `${one.who} ${one.vi}`))
    expect(new Set(all.map((one) => nameOf(one.who, one.vi))).size).toBe(lines.size)
    // However the letters were typed, it is the same line.
    expect(nameOf('mum', 'Ăn cơm chưa con?'.normalize('NFD'))).toBe(nameOf('mum', 'Ăn cơm chưa con?'))
  })

  it('has every voice that is in the book', () => {
    for (const [tongue, lines] of Object.entries(recorded as Record<string, Record<string, number>>)) {
      for (const [name, seconds] of Object.entries(lines)) {
        expect(existsSync(new URL(`../public/voices/${tongue}/${name}.mp3`, import.meta.url)), `${tongue}/${name}`).toBe(true)
        expect(seconds).toBeGreaterThan(0.2)
      }
      expect(readdirSync(new URL(`../public/voices/${tongue}`, import.meta.url)).filter((f) => f.endsWith('.mp3')).length).toBe(Object.keys(lines).length)
    }
  })
})
