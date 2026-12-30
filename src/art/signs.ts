import { C, blend, curve, oval, rect, type Path, type Print, type Pt } from './ink.ts'

/** A kilometre stone. All of them on this road count the way to where you are from. */
export function stone(p: Print, km: string, home: string, road = 'QL1'): void {
  p.shape(C.white, curve([[-26, 0], [-27, -50], [-17, -76], [0, -82], [17, -76], [27, -50], [26, 0]], false, 5), 2.5)
  p.shape(C.red, curve([[-26.6, -52], [-17, -76], [0, -82], [17, -76], [26.6, -52]], false, 5), 2.2)
  const words = home.toLocaleUpperCase('vi')
  p.text(road, 0, -63, road.length > 4 ? 12 : 15, C.white).text(km, 0, -20, km.length > 4 ? 17 : 21, C.brick)
  // Bà Rịa and Vũng Tàu do not fit side by side.
  const spaces = [...words.matchAll(/ – | /g)]
  const half = words.length > 12 ? spaces.sort((a, b) => Math.abs(a.index - words.length / 2) - Math.abs(b.index - words.length / 2))[0] : undefined
  if (!half) return void p.text(words, 0, -40, Math.min(11, 78 / words.length))
  const lines = [words.slice(0, half.index), words.slice(half.index + half[0].length)]
  for (const [i, line] of lines.entries()) p.text(line, 0, i ? -35.5 : -43.5, Math.min(8.6, 70 / line.length))
}

export type SignId = 'bump' | 'hole' | 'planks' | 'melons' | 'ducks' | 'buffalo' | 'sheep'

/** Vietnamese warning signs: yellow triangle, red edge, on a red-and-white post. */
export function sign(p: Print, id: SignId): void {
  p.shape(C.white, rect(-4, -120, 8, 120, 1), 1.8)
  for (let i = 0; i < 3; i++) p.fill(C.red, rect(-3.4, -100 + i * 36, 6.8, 17, 0), 0)
  p.shape(C.red, curve([[-46, -122], [0, -206], [46, -122]], true, 1), 2.6).shape(C.yellow, [[-33, -130], [0, -190], [33, -130]], 1.8)
  if (id === 'bump') p.shape(C.black, curve([[-22, -136], [-10, -137], [0, -152], [10, -137], [22, -136]]), 1)
  if (id === 'hole') p.shape(C.black, curve([[-22, -148], [-10, -147], [0, -134], [10, -147], [22, -148], [22, -142], [10, -140], [0, -132], [-10, -140], [-22, -142]], true), 1)
  if (id === 'planks') for (let i = -2; i <= 2; i++) p.line([[i * 8.4 - 3.6, -137], [i * 8.4 + 3.6, -147]], 3.6)
  if (id === 'melons') for (const [x, y] of [[-11, -142], [11, -142], [0, -156]] as const) p.shape(C.black, oval(x, y, 9, 8), 0.6)
  if (id === 'ducks') p.shape(C.black, curve([[-16, -146], [-8, -141], [4, -144], [6, -157], [13, -158], [18, -154], [13, -150], [12, -138], [0, -134], [-11, -137]], true), 0.6)
  if (id === 'sheep') p.shape(C.black, curve([[-17, -146], [-8, -153], [4, -153], [10, -150], [13, -156], [20, -153], [18, -146], [11, -144], [10, -135], [6, -141], [-8, -141], [-10, -135], [-15, -141]], true, 3), 0.6)
  if (id === 'buffalo') p.shape(C.black, curve([[-20, -147], [-4, -151], [8, -150], [12, -160], [15, -152], [22, -154], [20, -144], [13, -141], [13, -133], [8, -139], [-10, -139], [-12, -133], [-17, -138]], true, 3), 0.6)
}

// What the goat has left of one -------------------------------------------------------------------

/** Tin comes off in half moons, one for every tooth: from one angle to another round x, y, always a little into what is left. */
const teeth = (x: number, y: number, r: number, from: number, to: number, n: number, deep = 4): Pt[] => Array.from({ length: n }, (_, i) => {
  const at = (k: number, d: number): Pt => [x + Math.cos(from + ((to - from) * k) / n) * (r + d), y + Math.sin(from + ((to - from) * k) / n) * (r + d)]
  return curve([at(i, 0), at(i + 0.22, deep * 0.8), at(i + 0.5, deep), at(i + 0.78, deep * 0.8), at(i + 1, 0)], false, 3)
}).flat()
const METAL = '#dcd9cf'

/**
 * The best part of a road sign. The goat holds it by its top corner: the origin is between its teeth, and the rest hangs down, a little to the right.
 * It was the one for a bump. How high a bump, only the goat can say.
 */
export function bitten(p: Print): void {
  p.at(0, 0, () => {
    // Upright, its top corner at 0, 0 and its foot 52 lower. The bite is where the third corner was.
    const [cx, cy, r] = [21.6, 37.6, 19]
    const tin: Path = [[-1.8, -2.6], [1.8, -2.4], [11.4, 15], ...teeth(cx, cy, r, 4.26, 2.3, 4), [7, 52.6], [-11, 53], [-29, 51.6], [-30.4, 48.4], [-15.6, 23]]
    p.fill(C.red, tin).inside(tin, () => {
      const enamel: Path = [[0, 8.4], [16, 36], [16, 46], [-8, 46.4], [-21.4, 45.4], [-11.2, 26]]
      p.fill(C.yellow, enamel, 0)
      p.inside(enamel, () => {
        // It has been bent over something hard. That was the head of the goat.
        p.fill(blend(C.yellow, C.brown, 0.34), curve([[-30, 36], [-14, 33], [-3, 38], [2, 54], [-30, 54]], true, 4), 0)
        p.fill(C.black, curve([[-18.4, 43.8], [-11.6, 42.4], [-8, 34.6], [-3.6, 28.6], [1, 26.4], [8, 28], [12, 44]], true), 0)
      })
      p.line(enamel, 1.8, C.black, true)
      // Where the paint has gone there is bare tin.
      p.fill(METAL, [...teeth(cx, cy, r + 2.6, 4.26, 2.3, 4), ...teeth(cx, cy, r - 6, 2, 4.6, 1, 0)], 0)
    })
    p.line(tin, 2.5, C.black, true)
    p.line(curve([[-24.6, 38], [-14, 33.4], [-5, 37], [1, 45]]), 1.2).line([[-20, 36.4], [-14.6, 34.2]], 1.6, C.white)
  }, -0.46)
}

/** Where it was. Somebody will have to write a report about this. */
export function stump(p: Print): void {
  p.shape(C.white, rect(-4, -140, 8, 140, 1), 1.8)
  for (let i = 0; i < 4; i++) p.fill(C.red, rect(-3.4, i ? -136 + i * 36 : -139, 6.8, i ? 17 : 12, 0), 0)
  // One screw has gone with the sign.
  p.dot(0, -132, 1.7)
  p.at(0, -118, () => {
    // The crust. Nobody likes the crust.
    const crust: Path = [[-27.4, 10.4], [-28, 7], [-20.6, -10.6], ...teeth(-1, -28, 25, 2.36, 0.8, 4), [19, -9.6], [28, 8], [27, 11]]
    p.fill(C.red, crust).inside(crust, () => {
      p.fill(C.yellow, [[-24, 4.6], [-14, -20], [16, -20], [24, 4.8]], 0).line([[-26, 4.6], [26, 4.8]], 1.7).line([[-18.6, 4.8], [-14, -4]], 1.6).line([[18, 4.8], [13, -5]], 1.6)
      p.fill(C.red, [[-26, 4], [-18.6, 4], [-14, -6], [-24, -10]], 0).fill(C.red, [[26, 4], [18, 4], [13, -7], [24, -10]], 0)
    })
    p.line(crust, 2.3, C.black, true)
    p.shape(C.grey, oval(0, 5.4, 3.4, 3.4), 1.7).line([[-1.8, 4.2], [1.8, 6.6]], 1.3)
  }, 0.17)
}
