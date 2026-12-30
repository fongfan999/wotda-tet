/**
 * At home nobody touches the glass for a minute, and many phones go dark after half of that. While there is something to watch, this one stays
 * awake. Where the browser cannot do it (Safari before 16.4), or the battery is low, everything simply goes on as before.
 */
let lock: WakeLockSentinel | undefined
let wanted = false

async function take(): Promise<void> {
  if (!wanted || document.hidden || (lock && !lock.released) || !('wakeLock' in navigator)) return
  try {
    const got = await navigator.wakeLock.request('screen')
    if (wanted) lock = got
    else await got.release()
  } catch {
    // Then it sleeps when it wants to.
  }
}

export function awake(on: boolean): void {
  wanted = on
  if (on) return void take()
  lock?.release().catch(() => undefined)
  lock = undefined
}

// The phone takes it back whenever the page is out of sight.
document.addEventListener('visibilitychange', () => void take())
