import { C, curve, oval, type Print, type Pt } from './ink.ts'

/** calm: it has seen worse. stare: it has not. shut: a blink. chew: up and down, on something that was meant for Mum. */
export const MOODS = ['calm', 'stare', 'shut', 'chew0', 'chew1'] as const
export type Mood = (typeof MOODS)[number]

/**
 * The goat, 86 by 78, round the middle of its body. What changes from mood to mood is drawn last, or has as many points as before, so that
 * the hand does not tremble differently and nothing jumps but the face.
 */
export function goat(p: Print, mood: Mood = 'calm'): void {
  const leg = (x: number, y: number, back = false): void => {
    p.shape(back ? C.grey : C.white, [[x - 3.6, y], [x + 4, y], [x + 3, y + 19], [x - 2.6, y + 19]], 1.7).shape(C.dark, [[x - 3, y + 19], [x + 3.4, y + 19], [x + 3.6, y + 23], [x - 3.4, y + 23]], 1)
  }
  leg(-24, 16, true)
  leg(11, 16, true)
  p.shape(C.white, curve([[-35, -7], [-43, -14], [-40, -4], [-36, 0]], true, 5), 1.7)
  p.shape(C.white, curve([[-34, -8], [-18, -13], [4, -11], [13, -20], [20, -31], [31, -30], [31, -16], [24, -4], [21, 12], [8, 20], [-20, 20], [-33, 15], [-37, 2]], true), 2.6)
  leg(-30, 15)
  leg(17, 14)
  p.swirl(-12, 4, 10.5, C.brick, 1.8)
  p.lines([curve([[-30, 12], [-27, 15], [-23, 14]]), curve([[3, 13], [8, 15], [12, 13]]), curve([[13, -10], [17, -6], [21, -7]])], 1.2)
  p.shape(C.white, curve([[20, -31], [27, -37], [36, -33], [43, -22], [42, -16], [36, -15], [28, -19], [21, -22]], true), 2.1)
  p.shape(C.ochre, curve([[23, -35], [18, -43], [8, -45], [13, -40], [18, -33]], true), 1.6).shape(C.ochre, curve([[28, -37], [25, -46], [15, -50], [21, -44], [24, -36]], true), 1.6)
  const ear: Pt[] = mood === 'stare' ? [[21, -30], [12, -35], [7, -33], [17, -25]] : [[21, -29], [12, -28], [10, -23], [18, -24]]
  p.shape(C.pink, curve(ear, true), 1.3)
  p.shape(C.white, curve([[35, -15], [36, -7], [38.4, -3], [39, -10], [40, -15.4]], true, 4), 1.3)
  p.line(curve([[15, -17], [22, -12], [29, -13]]), 4, C.red).shape(C.yellow, oval(23, -7.5, 3.6), 1.3)
  p.dot(41, -21.6, 0.9)
  if (mood === 'stare') {
    p.shape(C.white, oval(31.6, -27.4, 4.9), 1.6).dot(33.2, -27, 1.5)
    p.line(curve([[25.6, -33.6], [29.6, -35.4], [34, -34]]), 1.5)
    p.shape(C.brick, oval(39.6, -16.4, 2.2, 3), 1.2)
    return
  }
  if (mood === 'shut') p.line(curve([[28.8, -27.4], [32, -25.6], [35, -27.2]]), 1.6)
  else p.dot(32, -27, 1.7)
  if (!mood.startsWith('chew')) return void p.line([[36.6, -18], [41, -18.6]], 1.2)
  const down = mood === 'chew1'
  p.line(curve(down ? [[36, -16.6], [38.6, -15.4], [41.6, -17]] : [[36.4, -18], [39, -17.8], [41.4, -18.6]]), 1.3)
  // A twig from the kumquat tree. Nobody saw it happen.
  const [x, y] = down ? [47, -13.4] : [47.6, -19.8]
  p.line(curve([[40.6, down ? -16.4 : -18.2], [44, y + (down ? -0.6 : 0.6)], [x, y]]), 1.4, C.green)
  p.shape(C.leaf, curve([[x - 1, y], [x + 2, y - 4], [x + 6.4, y - 2.6], [x + 3, y + 1.4]], true), 1)
}
