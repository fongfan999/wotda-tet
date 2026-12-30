import { C, curve, oval, rect, type Print, type Pt } from './ink.ts'

/** Lì xì: a red envelope with a gold flower on it. What is in it is nobody's business but the envelope's. */
export function envelope(p: Print): void {
  // Light round the edge, so that it is seen before every sky.
  p.shape(C.white, rect(-18.5, -25.5, 37, 51, 5), 0)
  const body = rect(-15.5, -22.5, 31, 45, 3)
  p.shape(C.red, body, 2.4)
  p.inside(body, () => {
    p.fill(C.brick, curve([[-17, -24], [17, -24], [17, -15], [0, -7], [-17, -15]], true, 4), 0)
    p.line(curve([[-16, -15], [0, -7], [16, -15]], false, 5), 1.8, C.yellow)
    p.fill(C.yellow, rect(-17, 17, 34, 2.6, 0), 0)
  })
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
    const at: Pt = [Math.cos(a) * 5.4, 5 + Math.sin(a) * 5.4]
    p.shape(C.yellow, oval(at[0], at[1], 4.2, 4.2), 0.9)
  }
  p.dot(0, 5, 2.4, C.brick)
}
