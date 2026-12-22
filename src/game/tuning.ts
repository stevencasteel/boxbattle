/** Every number that shapes the game lives here. World units are pixels in a fixed 1000 x 1000 square. */

export const DT = 1 / 60;
export const SIZE = 1000;

/** Interior of the arena. Everything outside it is wall, and the wall continues into the page. */
export const L = 40;
export const R = 960;
export const T = 40;
export const FLOOR = 900;
/** Feet below this line are in the spikes. */
export const SPIKE_Y = 946;

/** The arena is an eight-note instrument: eight lanes, one per degree of the scale. */
export const LANES = 8;
export const LANE_W = (R - L) / LANES;
export const laneX = (i: number) => L + i * LANE_W;
export const laneMid = (i: number) => L + (i + 0.5) * LANE_W;
/** The world is a square too. This is the distance from the middle of one corner to the middle of the next. */
export const SIDE = 4000;

/** Notes in a phrase. The last has to land on him. */
export const PHRASE = 8;

export const PLAYER = {
  half: 20,
  /** Forgiving hurtbox: grazes don't count. */
  hurtHalf: 13,
  speed: 360,
  accel: 12,
  decel: 16,
  jump: 560,
  jumpCut: 0.4,
  gravity: 1250,
  apexGravity: 0.62,
  apexSpeed: 120,
  fastFall: 1.4,
  maxFall: 900,
  coyote: 0.12,
  buffer: 0.13,
  wallSlide: 96,
  wallKick: 900,
  wallCoyote: 0.1,
  dashSpeed: 1120,
  dashTime: 0.15,
  dashCooldown: 0.28,
  swingTime: 0.1,
  swingCooldown: 0.24,
  invulnerable: 1.3,
} as const;

/**
 * Air strikes hold you up, but each side strike in a row holds a little less.
 * Bouncing off something (a downward strike) resets the count.
 */
export const FLOAT = [300, 230, 150, 70, 0] as const;
export const BOUNCE = 600;

export interface PhaseTuning {
  points: number;
  radius: number;
  /** Seconds he drifts within reach between attacks. */
  rest: number;
  /** Radius of the sun behind the arena. It gets farther away. */
  sun: number;
}

/** The king grows more sides at every corner. */
export const PHASES: readonly PhaseTuning[] = [
  { points: 5, radius: 70, rest: 1.5, sun: 132 },
  { points: 7, radius: 74, rest: 1.3, sun: 70 },
  { points: 11, radius: 80, rest: 1.2, sun: 22 },
];

/** Where the sun hangs: the empty corner above the low pipes. `near` is how big it is when he is home. */
export const SUN = { x: 236, y: 232, near: 176 } as const;

/** Each fall quietly slows the king a little, down to this floor. */
export const MERCY_STEP = 0.05;
export const MERCY_FLOOR = 0.78;
/** And leaves you a note of the phrase to start from, up to this many. */
export const MERCY_NOTES = 4;
