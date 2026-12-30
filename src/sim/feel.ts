/**
 * The numbers that decide how the ride feels. scripts/trips.ts can try other values without editing
 * them here.
 *
 * Each gift is tied where it settles: `spring` and `damp` pull it back there, `press` holds it down,
 * and `hold` is the most its cord can do (all accelerations, so heavy things get thicker cords). Cords
 * pull sideways and down, never up: a gift with nothing under it sinks onto whatever comes next. One
 * dragged further than `slack` metres works its way into a new spot, slowly, so that whatever falls falls at the bump and not on the
 * empty road after it; past `slip` it is gone.
 */
export const FEEL = {
  spring: 130, damp: 7, press: 4, hold: 18, turn: 60, turnDamp: 4, slack: 0.1, creep: 0.35, slip: 0.75,
  /** Spring rate and damping of the bike's own suspension. */
  suspension: 16, shock: 0.55,
  /** Height and half-length of speed bumps and potholes, in metres. */
  bump: 0.36, bumpLong: 1.6, hole: 0.34, holeLong: 1.4,
  plank: 0.05,
  /** How high the bike is thrown by somebody's lost watermelons. */
  melon: 0.29,
  /** What a coach's wind does to the top of the load, in m/s². */
  wind: 6,
}
