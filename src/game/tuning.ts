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
/** Lowest note shortest: backwards for an organ, but a rising line reads as rising. */
export const pipeTop = (i: number): number => 640 - i * 62;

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

/** Damage of the nth note. The eighth is the octave. */
export const NOTE_DAMAGE = [1, 1, 2, 2, 3, 3, 4, 4] as const;
export const OCTAVE_DAMAGE = 16;

export interface PhaseTuning {
  points: number;
  hp: number;
  radius: number;
  /** Seconds he drifts within reach between attacks. */
  rest: number;
  /** Radius of the sun behind the arena. It gets farther away. */
  sun: number;
}

/** The king grows more sides each time he is broken. */
export const PHASES: readonly PhaseTuning[] = [
  { points: 5, hp: 96, radius: 70, rest: 1.3, sun: 132 },
  { points: 7, hp: 128, radius: 74, rest: 1.1, sun: 70 },
  { points: 11, hp: 156, radius: 80, rest: 1, sun: 22 },
];

/** Where the sun hangs: the empty corner above the low pipes. `near` is how big it is when he is home. */
export const SUN = { x: 236, y: 232, near: 176 } as const;

/** Striking one of his own points back at him. */
export const RETURN_DAMAGE = 7;

/** Each death in a phase quietly slows the king a little, down to this floor. */
export const MERCY_STEP = 0.05;
export const MERCY_FLOOR = 0.78;
