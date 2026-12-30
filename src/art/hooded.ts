import { C, curve, oval, type Print } from './ink.ts'

/** Everything she wears against the sun. Nobody has ever seen her take any of it off. */
export const WEAR = {
  navy: '#34467c', night: '#1c2647', peach: '#f3a37c', heart: '#c8402a', leaf: '#6f9a86',
  skirt: '#8d3f63', cream: '#fbf4e2', helmet: '#f2c14e', cap: '#eda199',
  scooter: '#a5cbb6', seat: '#5a4334', glass: '#171310', padded: '#d99a35', glove: '#b79ac0', jumper: '#f0a58a',
} as const

/**
 * The woman nobody can see: hood over cap over helmet, dark glasses, mask, a flowered jacket worn back to front over her hands, a wrap skirt,
 * all against the sun. She is on her scooter and looks to the right. Origin on the ground between the wheels, 150 centimetres high.
 * This is the small one, for looking out from behind things: few shapes, a thick line, and a head much too large.
 */
export function hooded(p: Print): void {
  const w = 3.8
  // A lighter blue than on the road, or the night would swallow her.
  const navy = '#3b4f8a'
  for (const x of [-52, 54]) p.shape(C.dark, oval(x, -20, 20), w).dot(x, -20, 8.5, C.grey)
  // The scooter: a fat tail, a flat floor, a tall shield.
  p.shape(WEAR.scooter, curve([[-84, -50], [-74, -63], [-42, -66], [-12, -62], [0, -32], [27, -31], [40, -62], [46, -88], [58, -86], [63, -57], [79, -45], [85, -29], [66, -36],
    [50, -26], [32, -15], [-28, -15], [-41, -39], [-64, -40]], true), w)
  p.shape(WEAR.seat, curve([[-72, -64], [-62, -71], [-24, -70], [-20, -62], [-60, -60]], true, 4), w * 0.8)
  // The skirt comes down to her socks.
  p.shape(WEAR.cream, curve([[8, -28], [22, -30], [36, -21], [34, -16], [8, -16]], true, 4), w * 0.75)
  p.shape(WEAR.skirt, curve([[-44, -70], [-14, -84], [22, -72], [32, -52], [34, -30], [8, -26], [-6, -30], [-6, -46], [-36, -56]], true), w)
  for (const [x, y] of [[-20, -64], [0, -70], [19, -61], [4, -52], [24, -44], [8, -37]] as const) p.dot(x, y, 3.3, WEAR.cream)
  // The jacket flaps behind her, and its sleeves go on past her hands and over the bars.
  p.shape(navy, curve([[-30, -110], [-4, -112], [24, -104], [54, -101], [68, -90], [68, -64], [47, -64], [42, -78], [14, -75], [-10, -64], [-36, -62], [-66, -66], [-54, -74],
    [-66, -86], [-46, -86]], true), w)
  for (const [x, y, r] of [[-30, -84, 9.5], [-7, -80, 7], [24, -89, 8.5], [55, -83, 9]] as const) p.fill(WEAR.peach, oval(x, y, r), 0).dot(x, y, r * 0.36, WEAR.heart)
  // Mask, helmet, cap, glasses, and the hood round all of it.
  p.shape(WEAR.cream, curve([[-4, -119], [30, -121], [40, -112], [33, -101], [22, -89], [-2, -90]], true), w)
  for (const [x, y] of [[11, -110], [27, -109], [17, -99]] as const) p.dot(x, y, 3, WEAR.heart)
  p.shape(WEAR.helmet, curve([[0, -146], [22, -146], [36, -131], [34, -126], [0, -126]], true, 4), w * 0.8)
  p.shape(WEAR.cap, curve([[-4, -148], [12, -152], [28, -145], [50, -132], [47, -127], [26, -135], [-2, -136]], true), w * 0.8)
  p.fill(WEAR.glass, curve([[-6, -131], [32, -131], [40, -124], [33, -114], [18, -112], [-4, -115]], true), 0).line([[14, -125], [20, -125]], 3, C.white)
  p.shape(navy, curve([[6, -91], [-18, -92], [-35, -108], [-38, -128], [-25, -146], [-6, -151], [2, -147], [-3, -128], [-3, -108]], true), w)
  for (const [x, y, r] of [[-18, -126, 9.5], [-11, -105, 7]] as const) p.fill(WEAR.peach, oval(x, y, r), 0).dot(x, y, r * 0.36, WEAR.heart)
}
