/** Pieces of a page, for whoever builds one: the game, the first page and what comes after dinner. */

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, id = '', cls = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag)
  if (id) e.id = id
  if (cls) e.className = cls
  return e
}
export const svg = (markup: string): SVGSVGElement => {
  const box = make('div')
  box.innerHTML = markup
  return box.firstElementChild as SVGSVGElement
}

export const press = (cls: string, onClick: () => void, id = ''): HTMLButtonElement => {
  const b = make('button', id, cls)
  b.type = 'button'
  let clicked = false
  let done = -Infinity
  b.addEventListener('click', (e) => {
    // This is what the finger below has already done.
    if (e.isTrusted && performance.now() - done < 700) return
    clicked = true
    // After a click by hand the keyboard belongs to the game again, or Space would press this button once more.
    if (e.detail) b.blur()
    onClick()
  })
  // Phones make no click out of a slow press, nor out of a second finger: one thumb holds the gift, the other turns it.
  b.addEventListener('pointerdown', () => {
    clicked = false
    done = -Infinity
  })
  b.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return
    const { left, right, top, bottom } = b.getBoundingClientRect()
    if (e.clientX < left - 12 || e.clientX > right + 12 || e.clientY < top - 12 || e.clientY > bottom + 12) return
    setTimeout(() => {
      if (clicked || b.disabled || !b.isConnected) return
      done = performance.now()
      b.click()
    }, 90)
  })
  return b
}

/** Browsers inside other apps, and pages inside other pages, drop a download without a word. */
export const CAN_SAVE = window.top === window.self && !/FBA[NV]|Instagram|Zalo|TikTok|musical_ly|Bytedance|Line\/|; wv\)/i.test(navigator.userAgent)

/** An iPad says it is a Mac, but no Mac can be touched. */
export const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** The same browsers may refuse the modern clipboard, so there is the old way to fall back on. */
export async function putOnClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const box = make('textarea')
    box.value = text
    box.style.cssText = 'position: fixed; top: 0; opacity: 0; user-select: text; -webkit-user-select: text'
    document.body.append(box)
    box.select()
    const done = document.execCommand('copy')
    box.remove()
    return done
  }
}

/** Not inside someone else's page. */
export const ours = (): boolean => window.top === window.self

/** A file for whoever has asked for it. */
export function download(file: File): void {
  const a = make('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
}
