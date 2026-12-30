import { describe, expect, it } from 'vitest'
import { TO, appointment, tetsLeft } from '../src/count.ts'
import { GIFTS } from '../src/sim/gifts.ts'
import { goodSpot } from '../src/sim/spot.ts'
import { Trip } from '../src/sim/trip.ts'
import { rank } from '../src/story.ts'
import { WORDS, tetDay } from '../src/text.ts'

describe('what you take with you', () => {
  it('ties on every gift that it puts there itself', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const trip = new Trip(seed, { first: seed % 2 === 0, years: seed, known: false })
      for (let i = 0; i < 60; i++) trip.step()
      for (let n = 0; n < 14 && trip.next; n++) {
        const { x, turns } = goodSpot(trip)
        trip.drop(x, turns, true)
        for (let i = 0; i < 40; i++) trip.step()
      }
      for (let i = 0; i < 180; i++) trip.step()
      expect(trip.aboard.length, `trip ${seed}`).toBe(trip.gifts.length)
      expect(trip.gifts.length, `trip ${seed}`).toBe(Math.min(14, Object.keys(GIFTS).length))
    }
  })

  it('has a name for everybody, and never a mean one', () => {
    const base = { packed: 8, home: 6, late: false, left: 20, row: 3, envelopes: 0.3 }
    const names = [base, { ...base, packed: 0, home: 0 }, { ...base, home: 0 }, { ...base, late: true }, { ...base, packed: 12, home: 12 }, { ...base, row: 20 }, { ...base, envelopes: 0.9 }, { ...base, home: 2 }, { ...base, left: 50 }, { ...base, home: 8 }].map(rank)
    expect(new Set(names.map((n) => n.vi)).size).toBe(names.length)
    for (const n of names) expect(n.vi.length, n.vi).toBeLessThan(26)
    // Whoever is late has got home all the same.
    expect(rank({ ...base, late: true, packed: 0, home: 0 }).vi).toBe('Về là quý rồi')
  })
})

describe('how many Tếts are left', () => {
  it('never goes below none', () => {
    expect(tetsLeft(60)).toBe(TO - 60)
    expect(tetsLeft(TO)).toBe(0)
    expect(tetsLeft(99)).toBe(0)
  })

  it('puts the days around the next Tết into the calendar, and reminds you of the tickets', async () => {
    // 6 February 2027 is the first day of the Year of the Goat.
    for (const [now, first] of [['2026-12-30', '20270206'], ['2027-02-04', '20280126'], ['2027-02-06', '20280126'], ['2027-02-08', '20280126'], ['2027-04-09', '20280126']] as const) {
      const day = (n: number): string => tetDay(n, new Date(first === '20270206' ? '2026-12-30' : '2027-04-09')).toISOString().slice(0, 10).replaceAll('-', '')
      expect(day(0)).toBe(first)
      const words = await appointment(WORDS.vi, new Date(now)).text()
      expect(words).toContain(`UID:${first}@home-for-tet`)
      expect(words).toContain(`DTSTART;VALUE=DATE:${day(-3)}`)
      expect(words).toContain(`DTEND;VALUE=DATE:${day(5)}`)
      expect(words).toContain('TRIGGER:-P45D')
      expect(words.split('\r\n').every((line) => !line.includes('\n'))).toBe(true)
      expect(words.startsWith('BEGIN:VCALENDAR') && words.endsWith('END:VCALENDAR\r\n')).toBe(true)
    }
  })
})
