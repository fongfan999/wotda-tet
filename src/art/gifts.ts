import type { GiftId } from '../sim/gifts.ts'
import { goat } from './goat.ts'
import { C, curve, oval, rect, type Print, type Pt } from './ink.ts'

const ribbon = (p: Print, x: number, y: number, s = 1): void => {
  p.shape(C.red, curve([[x, y], [x - 9 * s, y - 7 * s], [x - 12 * s, y - 1 * s], [x - 8 * s, y + 3 * s]], true), 1.5)
  p.shape(C.red, curve([[x, y], [x + 9 * s, y - 7 * s], [x + 12 * s, y - 1 * s], [x + 8 * s, y + 3 * s]], true), 1.5)
  p.shape(C.yellow, oval(x, y, 2.6 * s), 1.3)
}

/** A lucky red envelope on a thread. */
const envelope = (p: Print, x: number, y: number): void => {
  p.line([[x, y - 7], [x, y]], 0.9)
  p.shape(C.red, rect(x - 3.2, y, 6.4, 9, 0.8), 1.1)
  p.dot(x, y + 4.4, 1.5, C.yellow)
}

/** Each gift, drawn around the centre of its body. */
export const GIFT_ART: Record<GiftId, (p: Print) => void> = {
  banhchung(p) {
    for (const y of [0, -19]) {
      p.shape(C.green, rect(-23, y, 46, 19, 3), 2.3)
      p.lines([[[-20, y + 5], [-4, y + 3.6]], [[4, y + 14], [20, y + 15]], [[-19, y + 14], [-9, y + 15]]], 1, C.leaf)
      for (const x of [-9.5, 9.5]) p.line([[x, y], [x, y + 19]], 2.4, C.yellow).line([[x - 1.6, y], [x - 1.6, y + 19]], 0.8).line([[x + 1.6, y], [x + 1.6, y + 19]], 0.8)
      p.line([[-23, y + 9.5], [23, y + 9.5]], 1.9, C.yellow)
    }
    p.shape(C.red, rect(-7, -16, 14, 12, 1), 1.4).text('TẾT', 0, -9.8, 7, C.yellow)
  },
  kumquat(p) {
    p.line([[0, 24], [-1, 4], [1, -16]], 4.5, C.brown).line([[-2.4, 24], [-3, 6]], 1.1).line([[2.4, 24], [1.6, 6]], 1.1)
    const crown: Pt[] = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2
      const r = i % 2 ? 33.5 : 38
      return [Math.cos(a) * r, -18 + Math.sin(a) * r * (Math.sin(a) < 0 ? 1.04 : 0.92)]
    })
    p.shape(C.green, curve(crown, true, 4), 2.4)
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4
      const d = 4 + 5 * Math.sqrt(i)
      const [x, y] = [Math.cos(a) * d, -18 + Math.sin(a) * d]
      p.line(curve([[x - 3, y + 1], [x, y - 1.6], [x + 3.4, y]]), 1.1, i % 3 ? C.leaf : C.black)
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.399 + 0.7
      const d = 7.4 * Math.sqrt(i + 0.35)
      p.shape(i % 4 ? C.yellow : '#e88b2c', oval(Math.cos(a) * d, -17 + Math.sin(a) * d, 4.5), 1.4)
      p.line([[Math.cos(a) * d - 1, -20.6 + Math.sin(a) * d], [Math.cos(a) * d + 1, -21.6 + Math.sin(a) * d]], 1)
    }
    envelope(p, -25, 6)
    envelope(p, 22, 9)
    p.shape(C.white, [[-19, 22], [19, 22], [18, 28], [13.5, 54], [-13.5, 54], [-18, 28]], 2.3)
    p.line([[-18, 28], [18, 28]], 1.6)
    p.line(curve([[-15, 40], [-9, 34], [-4, 41], [2, 35], [8, 42], [14.5, 36]]), 2.2, C.blue).line(curve([[-13, 48], [-6, 44], [0, 49], [7, 44], [13, 48]]), 1.6, C.blue)
  },
  // Yellow mai, which goes north for Tết. The pink peach goes south.
  peach(p) {
    const twigs: Pt[][] = [
      [[0, 24], [-3, 8], [3, -6], [-2, -24], [6, -48]], [[2, -4], [14, -12], [24, -28], [29, -44]], [[-2, 2], [-14, -6], [-22, -20], [-27, -40]],
      [[-1, -20], [-10, -32], [-13, -50]], [[16, -14], [27, -15], [33, -22]], [[-15, -8], [-27, -11], [-33, -20]], [[2, -30], [13, -40], [17, -54]],
    ]
    twigs.forEach((t, i) => p.line(curve(t), i ? 2.2 : 3.6, C.dark))
    const flowers: [number, number, number][] = [
      [6, -50, 6.4], [29, -46, 6], [-27, -42, 6.2], [-13, -52, 5.4], [33, -24, 5.4], [-33, -21, 5.4], [17, -55, 5], [22, -30, 6.2], [-21, -24, 6], [10, -12, 5.6], [-11, -8, 5.2],
      [-2, -30, 6.2], [12, -40, 5.4], [-12, -36, 4.8], [27, -13, 4.8], [-26, -9, 4.6], [3, -16, 4.4],
    ]
    flowers.forEach(([x, y, r], i) => p.blossom(x, y, r, i % 3 === 1 ? '#f8b71c' : '#ffcf38', i))
    for (const [x, y] of [[-6, -44], [22, -48], [-31, -31], [18, -20], [-17, -14], [7, -26]] as Pt[]) p.shape(C.green, curve([[x, y], [x + 3, y - 4], [x + 7, y - 4.6], [x + 4, y - 0.6]], true, 4), 0.9)
    envelope(p, 14, -4)
    envelope(p, -20, -1)
    p.shape(C.blue, curve([[-6, 20], [-5, 27], [-11.5, 38], [-9, 52], [-7, 57], [7, 57], [9, 52], [11.5, 38], [5, 27], [6, 20]], true), 2.2)
    p.line([[-6, 21], [6, 21]], 1.8, C.white).line(curve([[-9.5, 40], [-4, 36], [0, 41], [5, 36], [9.5, 40]]), 1.9, C.white).line([[-8.4, 51], [8.4, 51]], 1.5, C.white)
  },
  fridge(p) {
    p.shape(C.white, rect(-30, -62, 60, 124, 5), 2.8)
    p.fill(C.sky, rect(19, -59, 9, 118, 3), 0)
    p.line([[-29, -22], [29, -22]], 2.2)
    p.shape(C.grey, rect(-24, -46, 4, 18, 2), 1.4).shape(C.grey, rect(-24, -14, 4, 28, 2), 1.4)
    p.shape(C.yellow, oval(4, -46, 4.4), 1.2).shape(C.red, rect(-2, 4, 12, 15, 1), 1.3).lines([[[0.5, 9], [8, 9]], [[0.5, 13], [6, 13]]], 0.9, C.white)
    p.shape(C.green, oval(12, -4, 3.4), 1.1).line([[-26, 58], [26, 58]], 1.6)
    ribbon(p, -4, -60, 1.2)
  },
  washer(p) {
    p.shape(C.white, rect(-30, -33, 60, 66, 4), 2.6)
    p.line([[-29, -19], [29, -19]], 1.8)
    p.shape(C.sky, rect(-25, -29, 20, 7, 1), 1.1).shape(C.yellow, oval(12, -26, 3.8), 1.3).line([[12, -29], [12, -26]], 1.1).dot(23, -26, 2, C.red)
    p.shape(C.grey, oval(0, 7, 20), 2.3).shape(C.blue, oval(0, 7, 14.5), 1.9)
    p.line(curve([[-12, 10], [-5, 5], [2, 11], [12, 7]]), 1.8, C.white).line(oval(0, 7, 10, 10, 3.6, 4.7), 1.8, C.white)
    p.shape(C.red, curve([[-5, 14], [0, 11], [7, 15], [2, 18]], true), 1)
  },
  tv(p) {
    p.shape(C.dark, rect(-49, -30, 98, 56, 3), 2.6)
    p.shape(C.yellow, rect(-44, -25, 88, 46, 1), 1.6)
    p.fill(C.red, oval(8, 4, 13), 0.4).line(oval(8, 4, 13), 1.4, C.black, true)
    p.shape(C.green, curve([[-44, 21], [-44, 8], [-28, 1], [-14, 9], [2, 12], [20, 5], [34, 9], [44, 4], [44, 21]], false, 5), 1.4)
    p.lines([curve([[-36, -16], [-30, -20], [-24, -16], [-17, -18]]), curve([[24, -18], [30, -21], [37, -17]])], 1.5)
    p.line([[-24, 26], [-28, 30]], 3).line([[24, 26], [28, 30]], 3)
    p.dot(44, 23.5, 1.1, C.red)
  },
  rice(p) {
    p.shape(C.white, curve([[-36, -14], [-20, -19.5], [6, -20], [30, -17], [37, -11], [38, 6], [34, 17], [8, 20], [-22, 20], [-36, 15], [-39, 0]], true), 2.7)
    p.shape(C.white, curve([[-36, -14], [-43, -20], [-44, -13], [-39, -8]], true), 1.8).shape(C.white, curve([[36, 14], [43, 19], [44, 12], [38, 7]], true), 1.8)
    p.fill(C.red, [[-23, -19.4], [-16, -19.8], [-16, 19.8], [-23, 19.4]], 0.4).fill(C.red, [[21, -18.4], [27, -17.8], [27, 18], [21, 18.8]], 0.4)
    p.text('GẠO', 2.4, 1.5, 19, C.leaf)
    p.lines([curve([[-34, 6], [-30, 10], [-29, 15]]), curve([[31, -10], [33, -4], [32, 2]])], 1.3)
  },
  soda(p) {
    // The caps look over the edge. Behind them there are three more rows.
    for (let i = 0; i < 6; i++) {
      const x = -17.8 + i * 7.1
      p.shape(C.dark, rect(x - 1.8, -12.6, 3.6, 4, 0.4), 0.9).shape(C.yellow, [[x - 2.3, -15.2], [x + 2.3, -15.2], [x + 3, -11.8], [x - 3, -11.8]], 1)
    }
    p.shape(C.red, rect(-23, -10.4, 46, 25.4, 1.5), 2.4)
    p.fill(C.brick, [[17.6, -9.2], [21.9, -9.2], [21.9, 13.8], [17.6, 13.8]], 0.3)
    p.lines([[[-18.6, -8.8], [-18.6, 13.6]], [[17.8, -8.8], [17.8, 13.6]]], 1.3)
    // Pulled a little wider than the letters are, as on a crate, and so you can read it on a phone.
    p.at(-0.4, 0, () => p.text('NƯỚC', 0, -2.1, 11.6, C.white, undefined, 800).text('NGỌT', 0, 7.7, 11.6, C.white, undefined, 800), 0, 1.18, 1)
  },
  hens(p) {
    const hen = (x: number, y: number, face: 1 | -1, body: string): void => {
      p.shape(body, curve([[x - 12 * face, y + 14], [x - 14 * face, y + 2], [x - 4 * face, y - 3], [x + 2 * face, y - 13], [x + 8 * face, y - 13], [x + 10 * face, y - 4], [x + 12 * face, y + 14]], true), 1.8)
      p.shape(C.red, curve([[x + 1 * face, y - 12], [x + 1.5 * face, y - 18], [x + 4 * face, y - 14.5], [x + 6 * face, y - 18.6], [x + 8.5 * face, y - 13]], true, 4), 1.2)
      p.shape(C.yellow, [[x + 9.4 * face, y - 11], [x + 14.5 * face, y - 9], [x + 9.4 * face, y - 7.4]], 1.1).dot(x + 6 * face, y - 9.6, 1.4)
      p.shape(C.red, oval(x + 9 * face, y - 5, 1.6, 2.6), 0.9)
    }
    hen(-9, -8, -1, C.white)
    hen(9, -9, 1, C.yellow)
    const dome = curve([[-29, 22], [-27.5, 2], [-17, -10], [0, -14], [17, -10], [27.5, 2], [29, 22]])
    p.line(dome, 2.4)
    for (const k of [-0.72, -0.44, -0.15, 0.15, 0.44, 0.72]) p.line(curve([[k * 29, 22], [k * 27, 3], [k * 13, -12]]), 1.5, C.brown)
    for (const y of [-2, 8, 15]) p.line([[-28 + (y < 0 ? 3 : 0), y], [28 - (y < 0 ? 3 : 0), y]], 1.5, C.brown)
    p.shape(C.ochre, rect(-30, 18, 60, 5.4, 2), 1.8)
  },
  goat: (p) => goat(p),
  fish(p) {
    p.shape(C.sky, oval(0, 0, 20), 2.2)
    p.fill(C.white, curve([[-18, -7], [-8, -5], [2, -8], [12, -5], [18, -7], [13, -15], [0, -20], [-13, -15]], true), 0.3)
    p.line(curve([[-18, -7], [-8, -5], [2, -8], [12, -5], [18, -7]]), 1.1, C.blue)
    p.shape(C.red, curve([[13, 3], [6, -3.4], [-3, -3], [-8, 2], [-16, -4], [-14, 4], [-16, 11], [-8, 5], [-2, 9], [7, 9]], true), 1.8)
    p.dot(8.6, 1.6, 1.4).lines([oval(1, 3, 3, 3.6, -1.2, 1.2), oval(-3.4, 3, 2.6, 3.2, -1.2, 1.2)], 1)
    p.shape(C.red, oval(0, -19.5, 2.8, 2), 1.2).lines([[[0, -20], [-5, -25]], [[0, -20], [5, -25]]], 1.6)
    p.lines([oval(13, -10.4, 1.6), oval(10, -13.6, 1)], 0.8, C.blue)
  },
  melon(p) {
    p.shape(C.green, oval(0, 0, 20), 2.4)
    for (const k of [-0.78, -0.4, 0.4, 0.78]) p.line(curve([[k * 6, -19], [k * 19 + 1.6, -8], [k * 21 - 1.6, 1], [k * 19 + 1.6, 9], [k * 6, 19]]), 2.6, C.leaf)
    p.shape(C.red, [[0, -11], [11, 0], [0, 11], [-11, 0]], 1.5).text('PHÚC', 0, 0.6, 6.4, C.yellow)
    p.line(curve([[0, -19], [2, -23], [6, -23]]), 2, C.leaf)
  },
  speaker(p) {
    p.shape(C.dark, rect(-22, -43, 44, 82, 3), 2.7)
    p.shape(C.black, oval(-16, 40, 4), 1.2).shape(C.black, oval(16, 40, 4), 1.2)
    p.shape(C.red, oval(0, 14, 17), 1.6).shape(C.grey, oval(0, 14, 14), 1.4).shape(C.dark, oval(0, 14, 6), 1.3)
    p.shape(C.yellow, oval(0, -17, 11.5), 1.5).shape(C.grey, oval(0, -17, 9), 1.3).shape(C.dark, oval(0, -17, 4), 1.2)
    p.text('LOA KÉO', 0, -35, 6.6, C.yellow)
    p.line([[-12, -43], [-12, -50], [12, -50], [12, -43]], 2.6)
  },
  stools(p) {
    for (let i = 0; i < 4; i++) {
      const y = 20 - i * 13
      p.shape(i % 2 ? C.red : C.brick, [[-17.4 + i * 0.5, y - 19], [17.4 - i * 0.5, y - 19], [22.6 - i * 1.1, y + 12], [16.4 - i * 1, y + 12], [13.4, y - 7], [-13.4, y - 7], [-16.4 + i * 1, y + 12], [-22.6 + i * 1.1, y + 12]], 1.9)
    }
    p.shape(C.red, rect(-17.6, -32, 35.2, 7, 2.4), 2).line([[-10, -29.4], [8, -29.4]], 1.3, C.pink)
  },
  fan(p) {
    p.shape(C.blue, curve([[-17, 50], [-14, 43], [14, 43], [17, 50]], false), 2).shape(C.white, rect(-2.6, -2, 5.2, 46, 1), 1.7)
    p.shape(C.red, rect(-5.4, 30, 10.8, 9, 2), 1.4).dot(-2, 34.4, 1, C.white).dot(2, 34.4, 1, C.white)
    p.shape(C.white, oval(0, -25, 25), 2.4)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4
      const at = (d: number, t: number): Pt => [Math.cos(a + t) * d, -25 + Math.sin(a + t) * d]
      p.shape(C.blue, curve([at(3, 0), at(12, -0.35), at(20, -0.1), at(20.6, 0.5), at(12, 0.65)], true, 4), 1.5)
    }
    for (let i = 0; i < 12; i++) p.line([[Math.cos(i * 0.5236) * 6, -25 + Math.sin(i * 0.5236) * 6], [Math.cos(i * 0.5236) * 24, -25 + Math.sin(i * 0.5236) * 24]], 0.8)
    p.shape(C.yellow, oval(0, -25, 5.4), 1.6)
  },
  teddy(p) {
    const fur = C.ochre
    p.shape(fur, oval(-17, -39, 8), 2).shape(fur, oval(17, -39, 8), 2).fill(C.pink, oval(-17, -39, 4), 0).fill(C.pink, oval(17, -39, 4), 0)
    p.shape(fur, curve([[-24, -4], [-35, 5], [-34, 15], [-24, 12]], true), 2).shape(fur, curve([[24, -4], [35, 5], [34, 15], [24, 12]], true), 2)
    p.shape(fur, oval(0, 12, 28, 27), 2.5).shape(C.white, oval(0, 14, 17, 17), 1.4)
    p.shape(fur, oval(-19, 34, 12, 8), 2.1).shape(fur, oval(19, 34, 12, 8), 2.1).fill(C.pink, oval(-20, 34, 6, 4), 0).fill(C.pink, oval(20, 34, 6, 4), 0)
    p.shape(fur, oval(0, -22, 23, 21), 2.5).shape(C.white, oval(0, -14, 10, 7.6), 1.4)
    p.dot(-8.4, -25, 2.1).dot(8.4, -25, 2.1).shape(C.dark, oval(0, -17, 3.4, 2.4), 1).line(curve([[-4, -11.4], [0, -9.4], [4, -11.4]]), 1.4)
    p.shape(C.red, curve([[0, 23], [-10, 12], [-6, 6], [0, 10], [6, 6], [10, 12]], true), 1.6)
  },
  blanket(p) {
    p.shape(C.red, curve([[-36, -12], [-30, -20], [0, -21], [30, -20], [37, -12], [38, 8], [33, 19], [0, 21], [-33, 19], [-38, 8]], true), 2.7)
    p.line(curve([[-37, -5], [-10, -8], [14, -7], [37, -5]]), 1.6).line(curve([[-38, 8], [-10, 6], [14, 7], [38, 8]]), 1.6)
    const eye = (x: number, y: number, s: number): void => {
      p.shape(C.green, oval(x, y, 5.4 * s, 6.4 * s), 1.2).fill(C.yellow, oval(x, y, 3.4 * s, 4.2 * s), 0).fill(C.blue, oval(x, y + 0.6, 1.9 * s, 2.5 * s), 0)
    }
    ;[[-26, 1], [-15, -1.4], [-4, 0], [7, -1], [18, 0.6], [29, 1]].forEach(([x, y]) => eye(x!, y!, 0.92))
    ;[[-24, -14], [-10, -15], [4, -15], [18, -14.6], [-20, 13.4], [-5, 13.6], [10, 13.6], [25, 13]].forEach(([x, y]) => eye(x!, y!, 0.6))
  },
  cookies(p) {
    p.shape(C.blue, rect(-16.4, -3, 32.8, 10, 1.5), 1.9).shape(C.blue, rect(-17, -7, 34, 5, 1.6), 1.7)
    p.text('BÁNH QUY', 0, 2.4, 6, C.white).line([[-15, -4.6], [15, -4.6]], 1, C.yellow)
  },
  suitcase(p) {
    p.line([[-9, -25], [-9, -31], [9, -31], [9, -25]], 3.2)
    p.shape(C.ochre, rect(-36, -25, 72, 50, 5), 2.7)
    for (const x of [-22, 16]) p.shape(C.brown, rect(x, -25, 6, 50, 0.6), 1.4).shape(C.yellow, rect(x - 1, -5, 8, 7, 1), 1.2)
    p.shape(C.white, oval(-4, -9, 7.4), 1.2).shape(C.red, [[-7, -7], [-4, -13], [-1, -7]], 0.9)
    p.shape(C.sky, rect(-3, 6, 14, 10, 1), 1.2).line(curve([[-1, 13], [3, 10], [9, 13]]), 1.2, C.blue)
    p.line([[-35, 0], [35, 0]], 1.3)
  },
  jug(p) {
    p.shape(C.blue, rect(-5, -25, 10, 6, 1.4), 1.7)
    p.shape(C.sky, curve([[-5, -19], [-14, -14], [-15, -8], [-15, 20], [-12, 25], [12, 25], [15, 20], [15, -8], [14, -14], [5, -19]], true), 2.4)
    for (const y of [-6, 3, 12]) p.line(curve([[-14.6, y], [0, y + 2], [14.6, y]]), 1.6, C.blue)
    p.line([[-9.4, -10], [-9.4, 18]], 2.2, C.white)
  },
}
