import type { Company } from './cast.ts'
import { calendar, title } from './calendar.ts'
import { faces } from './faces.ts'
import { room } from './room.ts'

export type CompanyId = 'street' | 'ninja' | 'police' | 'gear' | 'coach' | 'friends' | 'travellers' | 'family' | 'you' | 'animals' | 'goodbye'

/** Everybody on the road and at the end of it, as far as they have come. */
export const COMPANIES: Partial<Record<CompanyId, Company>> = {}

/** They come in files of their own, in the order in which you meet them. */
export const COMPANY_FILES: Record<CompanyId, () => Promise<Company>> = {
  street: async () => (await import('./street.ts')).street,
  travellers: async () => (await import('./travellers.ts')).travellers,
  ninja: async () => (await import('./ninja.ts')).ninja,
  friends: async () => (await import('./friends.ts')).friends,
  police: async () => (await officers()).police,
  // What the officers give you goes all the way home with you, and so does the family with the bear.
  gear: async () => (await officers()).gear,
  animals: async () => (await import('./animals.ts')).animals,
  coach: async () => (await import('./coach.ts')).coach,
  family: async () => (await import('./family.ts')).family,
  you: async () => (await import('./you.ts')).you,
  goodbye: async () => (await import('./goodbye.ts')).goodbye,
}

async function officers(): Promise<{ police: Company; gear: Company }> {
  const { helmetOnGoat, helmetBare, boardVi, boardEn, bearFamily, bearHome, helmetTry: _, ...cuts } = (await import('./police.ts')).police.cuts
  return { police: { cuts }, gear: { cuts: { helmetOnGoat, helmetBare, boardVi, boardEn, bearFamily, bearHome } as Company['cuts'] } }
}

/** Pictures for the page itself. */
export const PAPERS = { faces, calendar, title, room } as const
