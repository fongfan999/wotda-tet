import { C, curve, oval, type Path, type Print, type Pt } from '../art/ink.ts'
import type { Company, Figure } from './cast.ts'

/**
 * There is one phone in the house and everybody writes on it. A small woodblock beside the message says who it was this time.
 * One colour of paper and one block of black: what is light has been cut away with a knife, and the knife has slipped here and there.
 */

/** Paper under the knife: a line cut out of the black. */
type Cut = (path: Path, width?: number) => void

/** The block. `draw` gets the paper's colour and a knife; everything it does not touch stays black. */
const block = (paper: string, seed: number, draw: (p: Print, paper: string, cut: Cut) => void): Figure => ({
  w: 60, h: 60, under: 2, sharp: 2,
  draw: (p) => {
    const edge: Path = [[-28.6, -58.4], [-9, -59.4], [12, -58.6], [28.8, -59], [29.4, -31], [28.6, -1.4], [6, -0.6], [-16, -1.4], [-29.2, -0.8], [-28.8, -27]]
    const cut: Cut = (path, width = 2) => void p.line(path, width, paper)
    const sheet = edge.map(([x, y]): Pt => [x * 1.035, (y + 30) * 1.035 - 30])
    p.fill(paper, sheet, 0).fill(C.black, edge, 0)
    // The groove that makes a frame of the rim.
    cut([[-24.4, -54.6], [-3, -55], [24.6, -54.4], [24.8, -28], [24.4, -5], [-4, -5.4], [-24.6, -4.8], [-24.2, -32], [-24.4, -54.6]], 1.9)
    p.inside(sheet, () => {
      for (let i = 0; i < 9; i++) {
        const [side, at] = [(i + seed) % 4, -22 + ((i * 17 + seed * 11) % 44)]
        const nick: readonly Path[] = [[[at, -62], [at + 1.4, -56.6]], [[32, at - 30], [26.4, at - 28.8]], [[at, 2], [at - 1, -3]], [[-32, at - 30], [-26.4, at - 31]]]
        cut(nick[side!]!, 1.4)
      }
    })
    p.inside([[-23.6, -53.8], [23.8, -53.8], [23.8, -5.8], [-23.6, -5.8]], () => draw(p, paper, cut))
  },
})

/** Short cuts round a head, where the ground was cleared in a hurry. */
const chips = (cut: Cut, all: readonly (readonly [x: number, y: number, turn: number])[]): void => {
  for (const [x, y, a] of all) cut([[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], 1.3)
}

const faceMum = block('#efb79c', 1, (p, paper, cut) => {
  chips(cut, [[-20, -11, 0.7], [-21, -50, 2.4], [21, -48, 0.8], [21, -11, 2.5]])
  cut(oval(-17, -42.4, 6.6, 6.4), 2)
  p.lines([curve([[-21, -43], [-17.4, -45.4], [-13, -44]]), curve([[-21, -39.6], [-18, -41.6], [-15, -41]])], 1.4, paper)
  // Hair, parted in the middle, and the grey ones in it.
  const hair = curve([[-17, -22], [-18, -35], [-11, -47], [2, -51], [13.6, -47], [20.4, -36], [19.4, -22]])
  p.fill(C.black, hair, 0)
  cut(hair, 2)
  p.fill(paper, curve([[-15.6, -27], [-13, -34], [-5, -39.6], [2.4, -44.4], [8, -39.4], [14.6, -34], [17, -27], [16.6, -20], [12.4, -13], [5, -9], [-3.4, -9], [-11, -13],
    [-15.2, -20]], true), 0)
  for (const l of [[[-1, -47], [-8, -43.6], [-13, -37]], [[5, -47], [11, -43.4], [16, -37]]] as Pt[][]) cut(curve(l), 1.5)
  p.dot(-17.4, -16.6, 2.2, paper).dot(19.4, -16.6, 2.2, paper)
  for (const s of [-1, 1]) {
    p.line(curve([[1 + s * 11.6, -24.4], [1 + s * 7.4, -28.4], [1 + s * 3.4, -24.4]]), 3)
    p.line(curve([[1 + s * 4, -33], [1 + s * 8, -31.6], [1 + s * 12, -28.8]]), 2.3)
    p.lines([[[1 + s * 13.2, -25], [1 + s * 16, -26.4]], [[1 + s * 13.2, -22.6], [1 + s * 15.6, -21.6]]], 1.3)
  }
  p.line(curve([[-1, -20.6], [1.4, -18.8], [3.4, -20.8]]), 2).line(curve([[-7, -17.4], [-3, -13.6], [1, -12.8], [5, -13.6], [9, -17.4]]), 3)
  // The collar of the padded waistcoat.
  p.fill(paper, curve([[-9, -8.6], [1, -5.6], [11, -8.6], [12, -4], [-10, -4]], true, 3), 0)
})

const faceDad = block('#b3cdd0', 2, (p, paper, cut) => {
  chips(cut, [[-20, -47, 2.4], [20, -47, 0.8], [-20, -12, 0.7], [20, -12, 2.5]])
  for (const l of [[[-4, -48], [-7, -52], [-11, -52.6]], [[0, -48.4], [-1.4, -53.6], [-5, -56]]] as Pt[][]) cut(curve(l), 2)
  for (const s of [-1, 1]) p.fill(paper, oval(s * 16, -27, 5, 7.4), 0).line(curve([[s * 17.4, -30.6], [s * 14.6, -27], [s * 16.6, -23.6]]), 2)
  p.fill(paper, curve([[-14, -38], [-14.6, -28], [-12, -17], [-6, -10], [0, -8.4], [6, -10], [12, -17], [14.6, -28], [14, -38], [9, -46], [0, -49], [-9, -46]], true), 0)
  // Grey hair is only a few lines, and fewer every year.
  p.lines([curve([[-14.6, -30], [-13, -38], [-8.6, -42.6], [-2.6, -41.4], [0, -43], [5, -41.4], [9.6, -42.4], [13.2, -38], [14.6, -30]])], 2.6)
  p.lines([curve([[-9, -45], [-3, -47], [3, -46.6]]), curve([[3, -44.6], [7, -45.6], [10.6, -43]])], 1.5)
  for (const s of [-1, 1]) {
    p.dot(s * 6.6, -27.6, 2.9).line(curve([[s * 2.6, -33.4], [s * 7, -35.6], [s * 11.6, -33]]), 3.4)
    p.line(curve([[s * 5.4, -21.4], [s * 8.4, -18], [s * 8, -14]]), 1.6)
    p.lines([[[s * 11, -28], [s * 13.4, -29.4]]], 1.3)
  }
  p.line(curve([[-2, -24], [0.8, -20.6], [3, -24]]), 2.3).line(curve([[-4.6, -14.6], [0, -13.8], [5, -15.2]]), 2.8)
  p.fill(paper, [[-9, -9], [0, -4], [9, -9], [12, -3], [-12, -3]], 0).line([[-6, -8.4], [0, -4.6], [6, -8.4]], 2.2)
})

const faceGran = block('#e9c067', 3, (p, paper, cut) => {
  chips(cut, [[-21, -48, 2.5], [21, -48, 0.7], [-20, -9, 0.6], [20, -9, 2.6]])
  // The velvet roll, with a gleam on it.
  cut(curve([[-20, -27], [-20.4, -39], [-12, -49.6], [0, -52.6], [12, -49.6], [20.4, -39], [20, -27]]), 2)
  cut(curve([[-14.4, -41], [-8, -47], [1, -48.6]]), 1.8)
  p.fill(paper, curve([[-14.6, -27], [-13.6, -35], [-7, -41], [0, -43], [7, -41], [13.6, -35], [14.6, -27], [13.4, -17], [7, -10], [0, -8.6], [-7, -10], [-13.4, -17]], true), 0)
  p.lines([curve([[0, -42], [-6, -39], [-13, -31]]), curve([[0, -42], [6, -39], [13, -31]])], 2.4)
    .lines([curve([[-1, -39.6], [-5.4, -36], [-10, -31]]), curve([[1, -39.6], [5.4, -36], [10, -31]])], 1.2)
  p.dot(-17.4, -16, 2.4, paper).dot(17.4, -16, 2.4, paper)
  // One eye on the road.
  p.line(curve([[-10.6, -27], [-6.4, -24], [-2.6, -27]]), 3).dot(6.6, -26, 3.2).line(curve([[2.4, -30.4], [6.8, -32.4], [11.2, -29.8]]), 2)
  for (const s of [-1, 1]) p.lines([curve([[s * 3.4, -21.6], [s * 7, -20.4], [s * 10, -21.8]]), curve([[s * 6.4, -18], [s * 9.4, -15.6], [s * 8.4, -12.4]]),
    [[s * 11.6, -26.4], [s * 13.6, -27.4]]], 1.4)
  p.line(curve([[-2, -22], [0.6, -19.8], [2.8, -22]]), 2).line(curve([[-4.6, -14.6], [0.4, -13.2], [5.6, -16.4]]), 2.7)
  p.fill(paper, curve([[-13, -8], [0, -5.6], [13, -8], [14, -4], [-14, -4]], true, 3), 0)
})

const faceTi = block('#b9d19c', 4, (p, paper, cut) => {
  chips(cut, [[-20, -48, 2.4], [20, -49, 0.7], [-21, -11, 0.6], [21, -11, 2.6]])
  for (const l of [[[-1, -49], [-3, -53], [-8, -53.4]], [[2, -49.4], [2, -54], [-2, -57]]] as Pt[][]) cut(curve(l), 2)
  for (const s of [-1, 1]) p.fill(paper, oval(s * 17.4, -24, 4.4, 5.4), 0).line(curve([[s * 18.6, -26.4], [s * 16.4, -24], [s * 18, -21.6]]), 1.6)
  cut(curve([[-17, -29], [-16, -40], [-8, -47.6], [1, -49], [10, -47], [17, -39], [17.4, -29]]), 1.8)
  p.fill(paper, [...curve([[16, -34], [16.6, -24], [12.6, -14], [5, -9.4], [-4, -9.4], [-12, -14], [-16, -24], [-15.4, -30]]), [-10, -32], [-4, -32.4], [2, -34.6], [8, -35],
    [12, -37.4]], 0)
  for (const s of [-1, 1]) p.dot(s * 7, -25, 3.5).dot(s * 7 + 1.2, -26.2, 1.1, paper)
  p.line(curve([[-1.6, -21.4], [0.4, -20], [2.4, -21.4]]), 1.9)
  // The gap is where the front tooth was until Tuesday.
  const grin = curve([[-9, -18.4], [0, -17], [9, -18.4], [6, -12], [0, -10.4], [-6, -12]], true, 4)
  p.fill(C.black, grin, 0).inside(grin, () => p.fill(paper, [[-10, -20], [-0.6, -20], [-0.6, -14], [-10, -14.4]], 0)
    .fill(paper, [[3.8, -20], [10, -20], [10, -14.4], [3.8, -14]], 0).line([[-4.6, -19], [-4.6, -14]], 1.2)).line(grin, 1.8, C.black, true)
  p.fill(paper, [[-13, -7.6], [-3, -5], [4, -7.6], [13, -5], [14, -3], [-13, -3]], 0)
})

const facePolice = block('#e3c48c', 5, (p, paper, cut) => {
  chips(cut, [[-20, -10, 0.7], [20, -10, 2.4], [-21.4, -36, 1.2]])
  p.fill(paper, curve([[-15.4, -40], [0, -40], [15.4, -40], [16, -24], [14, -14.4], [8, -8.6], [0, -7.6], [-8, -8.6], [-14, -14.4], [-16, -24]], true), 0)
  for (const s of [-1, 1]) {
    p.fill(paper, oval(s * 18, -22, 3.8, 6), 0).line(curve([[s * 19, -24.6], [s * 16.8, -22], [s * 18.4, -19.6]]), 1.6)
    // Grey at the temples, and a line down each cheek for every year on Highway One.
    p.line([[s * 15.2, -36], [s * 13.8, -24]], 2.4).line(curve([[s * 5, -17.4], [s * 9.4, -14.4], [s * 8.8, -10]]), 2.2)
    p.dot(s * 7.2, -20.8, 2.9).line(curve([[s * 2.6, -21.6], [s * 7, -24], [s * 12, -20.6]]), 2.2)
  }
  // One of his eyebrows is on its way up, and takes the cap along.
  p.fill(C.black, curve([[-14.4, -24.4], [-10.6, -29.6], [-3.4, -29], [-1.4, -25], [-6.4, -26.2], [-10.8, -24]], true, 4), 0)
  p.fill(C.black, curve([[14.8, -28.6], [10.4, -33.4], [3.8, -31.8], [1.6, -27.8], [6.4, -29.4], [11.2, -27.4]], true, 4), 0)
  p.line(curve([[0.4, -25], [3, -18.2], [-1.8, -17.4]]), 2.4).line([[-4.6, -12.2], [0, -12], [5, -12.8]], 2.5)
  p.at(0, -46.4, () => {
    p.fill(paper, curve([[-22, 2], [-15, -5], [0, -7.2], [15, -5], [22, 2], [14, 6.2], [0, 7.4], [-14, 6.2]], true), 0)
    p.fill(C.black, curve([[-16.6, 5], [0, 6.6], [16.6, 5], [16.8, 11], [0, 14.2], [-16.8, 11]], true, 4), 0)
    cut(curve([[-16, 9], [0, 10.4], [16, 9]]), 1.6)
    p.fill(C.black, oval(0, -0.4, 4.4, 4.4), 0).dot(0, -0.4, 2, paper)
  }, -0.08)
})

const faceSister = block('#cdb5d8', 6, (p, paper, cut) => {
  chips(cut, [[21, -14, 2.4], [21, -20, 2.7], [21, -47, 0.7], [-20, -48, 2.4]])
  cut(curve([[-15, -26], [-21, -21], [-22, -11], [-18, -6]]), 2)
  cut(curve([[-16.6, -24], [-17.6, -38], [-9, -47], [1, -49.4], [11, -47], [19, -38], [18.6, -24]]), 2)
  p.fill(paper, curve([[-13.6, -26], [-11, -34], [0, -40], [2, -40], [12, -34], [15.4, -26], [15, -19], [10.6, -12], [1, -9], [-9, -12], [-13.6, -19]], true), 0)
  p.line(curve([[-12, -32], [-5, -35.6], [1, -40.6]]), 1.8).line(curve([[1, -40.6], [7, -35.6], [14, -32]]), 1.8)
  // The glasses, pushed up into her hair.
  p.fill(paper, curve([[-15, -46], [1, -44.6], [17, -46], [17.4, -38.4], [10, -35.6], [3.6, -38.4], [1, -41.4], [-1.6, -38.4], [-8, -35.6], [-15.4, -38.4]], true), 0)
  p.fill(C.black, curve([[-12.8, -44], [-1.6, -43], [-3.4, -39.2], [-8, -37.6], [-13, -39.6]], true, 4), 0)
    .fill(C.black, curve([[14.8, -44], [3.6, -43], [5.4, -39.2], [10, -37.6], [15, -39.6]], true, 4), 0)
  cut([[-10.4, -42.4], [-8, -39.6]], 1.7)
  cut([[6.4, -42], [8.8, -39.4]], 1.7)
  for (const s of [-1, 1]) p.line(curve([[1 + s * 11, -23], [1 + s * 7, -26.8], [1 + s * 3, -23]]), 3)
    .line(curve([[1 + s * 4, -30.6], [1 + s * 7.6, -30.6], [1 + s * 11, -28.6]]), 2)
  p.line(curve([[-1, -20.4], [1, -19], [3, -20.4]]), 1.8).line(curve([[-5, -17], [1, -13.4], [7, -17]]), 2.7)
  // And the mask, under her chin.
  const mask = curve([[-13, -13.6], [-6, -9.8], [1, -8.8], [8, -9.8], [15, -13.6], [14, -4], [-12, -4]], true)
  p.fill(paper, mask, 0).line(mask, 2, C.black, true)
  for (const [x, y] of [[-7, -7.2], [-1.6, -5.4], [3.4, -7], [9, -6.6]]) p.dot(x!, y!, 1.5)
})

/**
 * The young policewoman. She has asked for one single thing, and it was not a fine: beep, at my mother's.
 * Round, because her place is on a round button, and in the yellow of that button: there it is as if it had been printed on it.
 */
const faceHer: Figure = {
  w: 60, h: 60, under: 2, sharp: 2,
  draw: (p) => {
    const paper = C.yellow
    const cut: Cut = (path, width = 2) => void p.line(path, width, paper)
    const round = (r: number): Pt[] => Array.from({ length: 30 }, (_, i): Pt => {
      const [a, far] = [(i / 30) * Math.PI * 2, r + ((i * 7) % 5) * 0.2]
      return [Math.cos(a) * far, Math.sin(a) * far - 30]
    })
    p.fill(C.black, round(28.7), 0)
    for (const [x, y, a] of [[-6, -59.4, 1.8], [10.4, -58.4, 1.2], [-29, -39, 0.3], [-24, -12.6, -0.6], [8.6, -1.4, -1.9]] as const) cut([[x, y], [x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6]], 1.4)
    p.inside(round(26.4), () => {
      // The ponytail that swings out under the helmet.
      for (const [path, w] of [[[[-18, -23], [-23, -20], [-23, -14.4], [-18, -9]], 1.8], [[[-16.6, -20.6], [-19.4, -17.6], [-19, -13.6], [-14.6, -9.4]], 1.4], [[[-14.8, -18], [-16, -15.4], [-12.4, -11.4]], 1.2]] as const) cut(curve(path), w)
      p.fill(paper, curve([[-14, -11.6], [-6.4, -7.4], [1.2, -11.6], [7, -5], [-6.4, -1], [-19, -5]], true, 3), 0).line([[-6.4, -7.6], [-6.4, -2]], 1.8)
      for (const [x, y, a] of [[11.4, -43, 0.8], [17, -45.6, 1.5], [22.4, -42.4, 2.3]] as const) cut([[x - Math.cos(a) * 2.3, y - Math.sin(a) * 2.3], [x + Math.cos(a) * 2.3, y + Math.sin(a) * 2.3]], 1.9)
      p.at(-0.6, -4.3, () => {
        p.fill(paper, oval(-6.4, -26.4, 12.8, 14), 0)
        // One lock is never under it.
        p.fill(C.black, curve([[-20, -34], [-13, -37], [-14.8, -29], [-16, -22], [-18, -17], [-21, -24]], true, 5), 0)
        for (const [x, s] of [[-10, -1], [1, 1]] as const) p.dot(x, -26.6, 2.8).dot(x + 0.9, -27.6, 1, paper).line([[x + s * 2.2, -28], [x + s * 4, -29]], 1.4)
          .line(curve([[x - 3.4, -31.6], [x + 0.2, -33.4], [x + 3.6, -32]]), 1.9)
        p.line(curve([[-4.4, -22.6], [-2.6, -21.2], [-1, -22.4]]), 1.6)
        p.fill(C.black, curve([[-9.4, -19.2], [-3.8, -17.8], [1.8, -19.4], [-0.4, -15.2], [-4, -14], [-7.4, -15.2]], true, 5), 0)
        // The helmet with its rubber edge, and the peak.
        p.fill(paper, curve([[-20, -17.6], [-25.8, -25], [-26.2, -37.6], [-18.4, -48.6], [-5, -52.6], [7.4, -47.6], [11.8, -36.8], [9, -35.4], [-3.4, -38.2], [-13.8, -35], [-16.6, -23.6]], true), 0)
        p.line(curve([[-19.4, -18.4], [-19, -27], [-16, -37], [-4, -41], [10, -38.2]]), 1.5)
        p.at(-7.8, -45.4, () => p.text('CSGT', 0, 0, 7.8, C.black), -0.1)
        p.fill(C.black, curve([[-9, -39], [3, -39.6], [12.4, -35], [10.6, -32.8], [2, -35.6], [-8, -36.8]], true, 4), 0)
        cut(curve([[10.8, -36], [12.8, -34], [10.4, -31.8], [5.8, -33]]), 1.6)
      }, 0, 0.93)
    })
    // One finger: do not forget. It counts for more than the edge of the picture.
    p.at(18.8, -8.6, () => {
      p.shape(paper, [[-5.6, 1.6], [5.6, 1.2], [6, 5], [-5.6, 5.6]], 1.6)
      p.shape(paper, curve([[-4.2, 1.6], [-5.2, -3], [-7.2, -8], [-7, -14], [-6.8, -27.6], [-5.8, -30.4], [-4, -31.2], [-2.2, -30.2], [-1.4, -27.4], [-1.4, -17.6], [0.8, -19.6], [3, -18.4], [5.6, -17.4], [7.2, -14], [7, -8], [5.2, -3], [4.4, 1.4]], true, 5), 1.7)
      p.lines([[[-1.4, -17.6], [-1.1, -12]], [[2.9, -18.2], [2.9, -11.4]], [[6, -16], [5.4, -10.8]]], 1.3)
      p.line(curve([[-7, -10.6], [-3, -11.8], [2.4, -10.4], [4.2, -8], [1.6, -6.2], [-2.6, -6.4]]), 1.5)
    }, 0.06, 0.94)
  },
}

export const faces: Company = { cuts: { faceMum, faceDad, faceGran, faceTi, facePolice, faceSister, faceHer } }
