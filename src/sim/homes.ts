import type { PlaceId } from './road.ts'

/** How the family talks. Three ways are written down (story.ts), and the voices know the finer ones. */
export type Tongue = 'bac' | 'trung' | 'nam'
/** What stands in the yard at Tết: pink peach in the north, yellow mai from Huế on down. */
export type Bloom = 'peach' | 'mai'

export interface Home {
  id: string
  name: string
  tongue: Tongue
  bloom: Bloom
  /** The part of the country it is listed under. */
  part: Part
  /** Kilometres from Saigon by the road you take. */
  km: number
  /** The places you ride through, without the city at one end and the village at the other. */
  way: readonly PlaceId[]
}

export type Part = 'north' | 'delta' | 'centre' | 'south' | 'highland' | 'east' | 'west'
export const PARTS: readonly Part[] = ['delta', 'north', 'centre', 'south', 'highland', 'east', 'west']

/** The coast, from the south to the north. Everybody rides along it as far as they have to. */
const COAST: readonly PlaceId[] = ['rubber', 'vungtau', 'dunes', 'cham', 'vinhhy', 'bay', 'cape', 'eogio', 'mai', 'lyson', 'lantern', 'dragon', 'pass', 'river', 'caves', 'doong', 'ngang', 'lam', 'karst']
const upTo = (last: PlaceId, ...more: PlaceId[]): readonly PlaceId[] => [...COAST.slice(0, COAST.indexOf(last) + 1), ...more]

const slug = (name: string): string =>
  name.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')

const homes = (part: Part, tongue: Tongue, bloom: Bloom, way: readonly PlaceId[], list: Record<string, number>): Home[] =>
  Object.entries(list).map(([name, km]) => ({ id: slug(name), name, part, tongue, bloom, km, way }))

/**
 * The provinces as people say them when somebody asks where they are from. On paper there are fewer since July 2025, but nobody's home has moved.
 */
export const HOMES: readonly Home[] = [
  ...homes('delta', 'bac', 'peach', upTo('karst'), {
    'Hà Nội': 1700, 'Hà Nam': 1660, 'Nam Định': 1640, 'Thái Bình': 1660, 'Hưng Yên': 1690, 'Hải Dương': 1720, 'Hải Phòng': 1750, 'Bắc Ninh': 1730, 'Vĩnh Phúc': 1760, 'Ninh Bình': 1610,
  }),
  ...homes('north', 'bac', 'peach', upTo('karst', 'halong'), { 'Quảng Ninh': 1800 }),
  ...homes('north', 'bac', 'peach', upTo('karst', 'terraces'), {
    'Bắc Giang': 1760, 'Phú Thọ': 1790, 'Hòa Bình': 1740, 'Thái Nguyên': 1790, 'Tuyên Quang': 1840, 'Bắc Kạn': 1870, 'Lạng Sơn': 1870, 'Yên Bái': 1880, 'Cao Bằng': 1990, 'Hà Giang': 2010, 'Lào Cai': 1990, 'Sơn La': 2010, 'Lai Châu': 2110, 'Điện Biên': 2170,
  }),
  ...homes('centre', 'trung', 'peach', upTo('lam'), { 'Thanh Hóa': 1560, 'Nghệ An': 1420 }),
  ...homes('centre', 'trung', 'peach', upTo('ngang'), { 'Hà Tĩnh': 1370 }),
  ...homes('centre', 'trung', 'mai', upTo('doong'), { 'Quảng Bình': 1230 }),
  ...homes('centre', 'trung', 'mai', upTo('river'), { 'Quảng Trị': 1130, 'Huế': 1060 }),
  ...homes('south', 'trung', 'mai', upTo('dragon'), { 'Đà Nẵng': 960 }),
  ...homes('south', 'trung', 'mai', upTo('lantern'), { 'Quảng Nam': 940 }),
  ...homes('south', 'trung', 'mai', upTo('lyson'), { 'Quảng Ngãi': 840 }),
  ...homes('south', 'nam', 'mai', upTo('mai'), { 'Bình Định': 690 }),
  ...homes('south', 'nam', 'mai', upTo('cape'), { 'Phú Yên': 570 }),
  ...homes('south', 'nam', 'mai', upTo('bay'), { 'Khánh Hòa': 450 }),
  ...homes('south', 'nam', 'mai', upTo('vinhhy'), { 'Ninh Thuận': 370 }),
  ...homes('south', 'nam', 'mai', upTo('dunes'), { 'Bình Thuận': 220 }),
  ...homes('highland', 'nam', 'mai', upTo('bay', 'highland'), { 'Lâm Đồng': 560, 'Đắk Lắk': 630, 'Đắk Nông': 740 }),
  ...homes('highland', 'nam', 'mai', upTo('mai', 'highland'), { 'Gia Lai': 850, 'Kon Tum': 890 }),
  // Nobody has to ride along the sea to get there. But the goat has never seen it.
  ...homes('east', 'nam', 'mai', ['rubber', 'vungtau'], { 'Bà Rịa – Vũng Tàu': 120, 'TP. Hồ Chí Minh': 170 }),
  ...homes('east', 'nam', 'mai', ['vungtau', 'rubber'], { 'Đồng Nai': 190, 'Bình Dương': 220, 'Bình Phước': 290, 'Tây Ninh': 270 }),
  ...homes('west', 'nam', 'mai', ['mekong', 'market'], {
    'Long An': 60, 'Tiền Giang': 90, 'Bến Tre': 110, 'Vĩnh Long': 140, 'Trà Vinh': 150, 'Đồng Tháp': 160, 'Cần Thơ': 180, 'Hậu Giang': 210, 'Sóc Trăng': 230, 'An Giang': 240, 'Kiên Giang': 260, 'Bạc Liêu': 280, 'Cà Mau': 310,
  }),
]

export const homeOf = (id: unknown): Home | undefined => HOMES.find((h) => h.id === id)

/** Where nobody has said where they are from. */
export const USUAL = 'ha-noi'

/** Where you are from. It is said once, before the road is laid (src/boot.ts, or a test): see route.ts. */
export const settle = (id: string): void => void ((globalThis as { QUE?: string }).QUE = id)
