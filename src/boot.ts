import './fonts.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import './style.css'
import { USUAL, homeOf, settle } from './sim/homes.ts'
import { STORE } from './store.ts'

/** Before the road can be laid somebody has to say where it goes. */
const asked = new URLSearchParams(location.search)
const kept = ((): Record<string, unknown> => {
  try {
    const all = JSON.parse(localStorage.getItem(STORE) ?? '{}') as unknown
    return all && typeof all === 'object' && !Array.isArray(all) ? (all as Record<string, unknown>) : {}
  } catch {
    return {}
  }
})()

// A friend's link goes to where your friend is from. A trip without a place is from before anybody could choose.
let home = homeOf(asked.get('que')) ?? (asked.has('trip') ? homeOf(USUAL) : undefined) ?? (asked.has('pick') ? undefined : homeOf(kept['que']))
if (!home) {
  const { where } = await import('./where.ts')
  const vietnamese = navigator.language.toLowerCase().startsWith('vi')
  home = await where(document.documentElement.lang === 'vi' || (kept['lang'] ?? (vietnamese ? 'vi' : 'en')) === 'vi' ? 'vi' : 'en')
  try {
    // A ride that was put down on the way to somewhere else is not this one.
    const { ride: _, ...rest } = kept
    localStorage.setItem(STORE, JSON.stringify({ ...rest, que: home.id }))
  } catch {
    // Private windows may refuse. Then it is asked again next time.
  }
  if (asked.has('pick')) history.replaceState(null, '', location.pathname)
}
settle(home.id)
await import('./main.ts')

export {}
