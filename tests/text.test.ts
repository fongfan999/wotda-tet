import { describe, expect, it } from 'vitest'
import { GIFT_IDS } from '../src/sim/gifts.ts'
import { PLACES } from '../src/sim/road.ts'
import * as story from '../src/story.ts'
import { CARD_LINES, WORDS, daysToTet, tied } from '../src/text.ts'

describe('words', () => {
  it('names every gift and every place, and gives Mum something to say about each, in both languages', () => {
    for (const t of Object.values(WORDS)) {
      for (const id of GIFT_IDS) {
        expect(t.names[id], id).toBeTruthy()
        expect(t.mum.about[id], id).toBeTruthy()
      }
      for (const p of PLACES) {
        expect(t.places[p.id]).toBeTruthy()
        expect(t.lines[p.id]).toHaveLength(2)
        // It has to be read in passing, on a phone.
        for (const line of t.lines[p.id]) expect(line.length, line).toBeLessThanOrEqual(62)
      }
      for (let day = 26; day <= 30; day++) expect(t.page(day).band).toBeTruthy()
    }
  })

  it('says everything in both languages', () => {
    const missing: string[] = []
    const look = (at: string, o: unknown): void => {
      if (!o || typeof o !== 'object') return
      const keys = Object.keys(o)
      const pair = keys.includes('vi') || keys.includes('en')
      if (pair) {
        const { vi, en } = o as Record<string, unknown>
        if (vi === undefined || en === undefined || vi === '' || en === '') missing.push(at)
        return
      }
      for (const k of keys) look(`${at}.${k}`, (o as Record<string, unknown>)[k])
    }
    for (const [name, value] of Object.entries(story)) look(name, value)
    expect(missing).toEqual([])
  })

  it('never begins a line with the small word that ends a sentence', () => {
    expect(tied('Bận thì thôi con ạ, mẹ hỏi thế thôi.')).toBe('Bận thì thôi con\u00a0ạ, mẹ hỏi thế\u00a0thôi.')
    expect(tied('Chỗ nào đẹp thì dừng lại chụp cho mẹ nhé.')).toBe('Chỗ nào đẹp thì dừng lại chụp cho mẹ\u00a0nhé.')
    expect(tied('“Sao con dê lại đội mũ bảo hiểm?”')).toBe('“Sao con dê lại đội mũ bảo\u00a0hiểm?”')
    expect(tied('I’m coming home')).toBe('I’m coming\u00a0home')
  })

  it('has a line for the card whatever gets home', () => {
    expect([...CARD_LINES].sort()).toEqual([...GIFT_IDS].sort())
  })

  it('tells friends the truth about one gift, and about none', () => {
    const { en, vi } = WORDS
    expect(en.shareText(11, 8, true)).toBe('I got 8 of 11 gifts home to Hà Nội for Tết on one motorbike. Same gifts, same road: your turn.')
    expect(en.shareText(9, 9, true)).toBe('I got all 9 gifts home to Hà Nội for Tết on one motorbike. Same gifts, same road: your turn.')
    expect(en.shareText(1, 1, false)).toBe('I got my one gift home to Hà Nội for Tết on a motorbike.')
    expect(en.shareText(3, 0, true)).toBe('I left Saigon with 3 gifts on my motorbike and got home for Tết with none. Your turn.')
    expect(en.shareText(0, 0, true)).toBe('I rode 1,700 km home to Hà Nội for Tết with nothing but the dog.')
    expect(vi.shareText(11, 8, true)).toBe('Chở 11 món quà về Hà Nội ăn Tết, đến nhà còn 8. Đồ y chang, đường y chang: tới lượt bạn.')
    expect(vi.shareText(9, 9, false)).toBe('Chở 9 món quà về Hà Nội ăn Tết, đến nhà đủ cả 9.')
    expect(vi.shareText(3, 0, false)).toBe('Chở 3 món quà về Hà Nội ăn Tết, đến nhà chẳng còn món nào.')
    expect(vi.shareText(0, 0, true)).toBe('Chạy 1.700 cây số về Hà Nội ăn Tết, trên xe chỉ có mỗi con chó.')
  })

  it('says on the card what has become of the gifts, the way a person would', () => {
    const { en, vi } = WORDS
    expect(en.result(9, 8)).toBe('9 gifts left Saigon. 8 got home.')
    expect(en.result(9, 9)).toBe('9 gifts left Saigon. All 9 got home.')
    expect(en.result(9, 0)).toBe('9 gifts left Saigon. None got home.')
    expect(en.result(2, 2)).toBe('2 gifts left Saigon. Both got home.')
    expect(en.result(1, 1)).toBe('1 gift left Saigon. It got home.')
    expect(en.result(1, 0)).toBe('1 gift left Saigon. It didn’t get home.')
    expect(vi.result(1, 1)).toBe('Rời Sài Gòn 1 món, về đến nhà vẫn còn.')
    expect(vi.result(9, 9)).toBe('Rời Sài Gòn 9 món, về nhà đủ cả 9.')
  })

  it('counts the days to Tết 2027, which is 6 February', () => {
    expect(daysToTet(new Date(2026, 11, 28))).toBe(40)
    expect(daysToTet(new Date(2027, 1, 5, 23, 59))).toBe(1)
    expect(daysToTet(new Date(2027, 1, 6))).toBe(0)
    expect(daysToTet(new Date(2027, 1, 12))).toBe(0)
    expect(daysToTet(new Date(2027, 1, 13))).toBeUndefined()
    expect(daysToTet(new Date(2027, 11, 20))).toBe(37)
  })
})
