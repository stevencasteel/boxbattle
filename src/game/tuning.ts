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
  rest: number;
  motes: number;
  spitters: number;
  line: string;
}

/** The king grows more sides each time he is broken. */
export const PHASES: readonly PhaseTuning[] = [
  { points: 5, hp: 84, radius: 70, rest: 1.25, motes: 1, spitters: 0, line: "Four sides? How plain." },
  { points: 7, hp: 104, radius: 74, rest: 1.05, motes: 2, spitters: 0, line: "I have seven." },
  { points: 11, hp: 124, radius: 80, rest: 0.95, motes: 2, spitters: 1, line: "Eleven. ELEVEN." },
];

/** Each death in a phase quietly slows the king a little, down to this floor. */
export const MERCY_STEP = 0.05;
export const MERCY_FLOOR = 0.78;
