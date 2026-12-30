/** One wedge of light in the other: how long, how wide open, how strong. */
const CONES = [[640, 1, 0.21], [590, 0.76, 0.2], [500, 0.53, 0.22], [350, 0.32, 0.26]] as const

/**
 * What the headlamp shines on: near the lamp still in flat steps, and further out warmer and softer, until it goes out over its last eighty
 * dots of the page. The origin is the middle of the bike, in centimetres.
 */
export function headlight(l: CanvasRenderingContext2D, dark: number): void {
  // The sheet for the lamps is a fifth of the page.
  const { a, b } = l.getTransform()
  const out = 80 / 5 / Math.hypot(a, b)
  for (const [long, open, strength] of CONES) {
    const light = l.createLinearGradient(66, 0, 66 + long, 0)
    const last = Math.max(0.3, 1 - out / long)
    light.addColorStop(0, '#ffe0a0')
    light.addColorStop(last * 0.45, '#ffd08af0')
    light.addColorStop(last, '#ffac5eb4')
    light.addColorStop(last + (1 - last) * 0.55, '#ff96483c')
    light.addColorStop(1, '#ff8a3c00')
    l.globalAlpha = strength * dark
    l.fillStyle = light
    l.beginPath()
    // It looks down a little, at the road.
    const [mid, half] = [-80 + long * 0.075, long * 0.165 * open]
    l.moveTo(66, -80)
    l.lineTo(66 + long, mid - half)
    l.lineTo(66 + long, mid + half)
    l.lineTo(66, -68)
    l.fill()
  }
  l.globalAlpha = 1
}
