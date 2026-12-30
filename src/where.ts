import { HOMES, PARTS, homeOf, type Home, type Part } from './sim/homes.ts'

/**
 * "Where is home?" It is the first thing anybody asks at Tết, so it is the first thing here. A field of kilometre stones, one for every
 * province, each with how far it is from Saigon.
 */
const WORDS = {
  vi: {
    title: 'Về Quê Ăn Tết', ask: 'Quê bạn ở đâu?', find: 'Gõ tên quê: Vinh, Sa Đéc…', none: 'Chưa thấy. Thử gõ tên tỉnh xem?', other: '', packing: 'Đang xếp đồ…',
    parts: { delta: 'Đồng bằng Bắc Bộ', north: 'Vùng cao và Đông Bắc', centre: 'Bắc Trung Bộ', south: 'Duyên hải Nam Trung Bộ', highland: 'Tây Nguyên', east: 'Đông Nam Bộ', west: 'Miền Tây' } satisfies Record<Part, string>,
  },
  en: {
    title: 'Home for Tết', ask: 'Where is home?', find: 'Type a province or a town', none: 'Not found. Try the province?', other: 'I’m not from Vietnam. Take me to Hanoi.', packing: 'Packing…',
    parts: { delta: 'Red River Delta', north: 'Northern mountains', centre: 'North Central', south: 'South Central Coast', highland: 'Central Highlands', east: 'Southeast', west: 'Mekong Delta' } satisfies Record<Part, string>,
  },
} as const

/** People say the town, not what is on the stamp. */
const TOWNS: Record<string, string> = {
  'Sài Gòn': 'tp-ho-chi-minh', 'Củ Chi': 'tp-ho-chi-minh', 'Cần Giờ': 'tp-ho-chi-minh', 'Vinh': 'nghe-an', 'Cửa Lò': 'nghe-an', 'Đà Lạt': 'lam-dong', 'Bảo Lộc': 'lam-dong', 'Nha Trang': 'khanh-hoa', 'Cam Ranh': 'khanh-hoa',
  'Hội An': 'quang-nam', 'Tam Kỳ': 'quang-nam', 'Quy Nhơn': 'binh-dinh', 'An Nhơn': 'binh-dinh', 'Buôn Ma Thuột': 'dak-lak', 'Pleiku': 'gia-lai', 'Phan Thiết': 'binh-thuan', 'Mũi Né': 'binh-thuan', 'Phan Rang': 'ninh-thuan', 'Tuy Hòa': 'phu-yen',
  'Biên Hòa': 'dong-nai', 'Long Khánh': 'dong-nai', 'Mỹ Tho': 'tien-giang', 'Gò Công': 'tien-giang', 'Sa Đéc': 'dong-thap', 'Cao Lãnh': 'dong-thap', 'Châu Đốc': 'an-giang', 'Long Xuyên': 'an-giang', 'Phú Quốc': 'kien-giang', 'Rạch Giá': 'kien-giang', 'Hà Tiên': 'kien-giang',
  'Đồng Hới': 'quang-binh', 'Đông Hà': 'quang-tri', 'Hạ Long': 'quang-ninh', 'Móng Cái': 'quang-ninh', 'Sa Pa': 'lao-cai', 'Mộc Châu': 'son-la', 'Việt Trì': 'phu-tho', 'Hà Tây': 'ha-noi', 'Sơn Tây': 'ha-noi', 'Hà Đông': 'ha-noi', 'Sầm Sơn': 'thanh-hoa', 'Thừa Thiên Huế': 'hue',
  'Thủ Dầu Một': 'binh-duong', 'Đồng Xoài': 'binh-phuoc', 'Tân An': 'long-an', 'Lý Sơn': 'quang-ngai', 'Phủ Lý': 'ha-nam', 'Tam Đảo': 'vinh-phuc', 'Vĩnh Yên': 'vinh-phuc', 'Ngã Bảy': 'hau-giang', 'Vị Thanh': 'hau-giang',
}

/** However it is typed: with accents or without, with a space or without. */
const plain = (words: string): string => words.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/[^a-z]/g, '')
const found = (typed: string): Home[] => {
  const word = plain(typed)
  if (!word) return [...HOMES]
  const towns = new Set(Object.entries(TOWNS).filter(([town]) => plain(town).startsWith(word)).map(([, id]) => id))
  const starts = HOMES.filter((h) => plain(h.name).startsWith(word) || towns.has(h.id))
  return starts.length ? starts : HOMES.filter((h) => plain(h.name).includes(word))
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', words = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  e.textContent = words
  return e
}

/** Asks, and waits for as long as it takes. */
export function where(lang: 'vi' | 'en'): Promise<Home> {
  const t = WORDS[lang]
  const page = document.querySelector<HTMLElement>('#page')!
  const h1 = page.querySelector('h1')!
  document.documentElement.lang = lang
  h1.textContent = h1.dataset['text'] = document.title = t.title
  page.querySelector('.note')!.textContent = ''
  return new Promise((done) => {
    const box = make('section')
    box.id = 'where'
    const ask = make('h2', '', t.ask)
    const find = make('input')
    find.type = 'search'
    find.placeholder = t.find
    find.setAttribute('aria-label', t.find)
    find.autocomplete = 'off'
    find.spellcheck = false
    find.enterKeyHint = 'go'
    const field = make('div', 'field')
    const choose = (home: Home): void => {
      if (box.classList.contains('gone')) return
      box.classList.add('gone')
      page.querySelector('.note')!.textContent = t.packing
      setTimeout(() => {
        box.remove()
        done(home)
      }, 260)
    }
    const stone = (home: Home): HTMLButtonElement => {
      const b = make('button', 'stone')
      b.type = 'button'
      b.append(make('b', home.name.length > 9 ? 'long' : '', home.name), make('span', '', home.km.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB')))
      b.addEventListener('click', () => choose(home))
      return b
    }
    const lay = (): void => {
      const some = found(find.value)
      field.replaceChildren(...PARTS.flatMap((part) => {
        const here = some.filter((h) => h.part === part)
        if (!here.length) return []
        const row = make('div', 'stones')
        row.append(...here.map(stone))
        return [make('h3', '', t.parts[part]), row]
      }))
      if (!some.length) field.append(make('p', '', t.none))
      if (t.other && !find.value) {
        const other = make('button', 'other', t.other)
        other.type = 'button'
        other.addEventListener('click', () => choose(homeOf('ha-noi')!))
        field.prepend(other)
      }
      field.scrollTop = 0
    }
    find.addEventListener('input', lay)
    find.addEventListener('keydown', (e) => {
      const [first] = found(find.value)
      if (e.key === 'Enter' && find.value && first) choose(first)
    })
    lay()
    box.append(make('strong', '', t.title), ask, find, field)
    page.append(box)
    // At a desk one begins to type. On a phone that would push the stones off the page.
    if (!matchMedia('(pointer: coarse)').matches) find.focus()
  })
}
