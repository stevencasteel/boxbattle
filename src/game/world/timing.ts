/**
 * How often everything in the world comes round again, all in one place, so that it can be set against the music.
 * Seconds, unless it says otherwise. What each thing is, and where, is in fights.ts and roads/.
 */

/** Saws, by where they run. Radians a second: once there and back takes 2π over this. */
export const SAW_SPEED = { up: 1.1, right: 1.2, down: 1.3, chute: 1.4 } as const;

/** The parts of one bite of the shears, in the order they come. */
export const SHEARS_TIME = { open: 1.3, warn: 0.55, snap: 0.07, shut: 1.1 } as const;
/** And the whole of it. */
export const SHEARS_BEAT = SHEARS_TIME.open + SHEARS_TIME.warn + SHEARS_TIME.snap + SHEARS_TIME.shut;

/** The parts of one stamp of the punch. It looks for as long as it takes, but never for less than this. */
export const PUNCH_TIME = { look: 1, warn: 0.9, down: 0.07, stay: 0.3, up: 0.5 } as const;

/** Between one thing he throws along the road and the next. */
export const THROW_EVERY = 0.8;

/** Bells that swing, there and back; bells that go round, once; and both of them in the last fight. */
export const BELL_LAP = { swing: 4.6, round: 6.5, lastSwing: 4.2, lastRound: 6.2 } as const;

/** How fast an empty plank rocks by itself, in radians a second. */
export const PLANK_SPEED = 1.9;
