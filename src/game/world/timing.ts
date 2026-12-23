import { SCORE, type Mood } from "@/audio/score";

/**
 * How often everything in the world comes round again, all in one place. What each thing is, and where, is in fights.ts
 * and roads/.
 *
 * A lap is twelve beats of whatever is being played there, and everything keeps a simple share of it: once, or two to
 * three, or three to four. So any two things side by side make a rhythm that comes round, and that can be learned.
 * What is written here is in beats; what is used is in seconds.
 */
const LAP = 12;

/** Seconds to a beat in that place. */
const beatIn = (mood: Mood): number => (SCORE[mood].foot * 15) / SCORE[mood].bpm;

/** Seconds in this much of a lap there. */
const lap = (mood: Mood, share = 1): number => LAP * share * beatIn(mood);

/** Saws, there and back. Where there are two together, one goes three times to the other's two. */
export const SAW_LAP = {
  up: lap("up"),
  upSlow: lap("up", 3 / 2),
  right: lap("right", 4 / 3),
  down: lap("down"),
  downSlow: lap("down", 3 / 2),
} as const;

/** The first saw of a pair turns on the beat by itself. This much of a lap on, so does one that takes half as long again. */
export const SAW_LATER = 5.5 / 18;

const right = beatIn("right");
const down = beatIn("down");

/** The parts of one bite of the shears, in the order they come: two thirds of a lap, and they meet on a beat. */
const SNAP = 0.07;
export const SHEARS_TIME = { open: 3.5 * right, warn: 1.5 * right, snap: SNAP, shut: 3 * right - SNAP } as const;
/** And the whole of it. */
export const SHEARS_LAP = lap("right", 2 / 3);
/** How far behind the first pair the second is. */
export const SHEARS_LATER = 3 * right;

/**
 * The parts of one stamp of the punch, two thirds of a lap again. It looks for as long as it takes, but never for less
 * than this. `stay` counts from when it began to come down.
 */
export const PUNCH_TIME = { look: 3 * down, warn: 3 * down, down: 0.07, stay: 0.75 * down, up: 1.25 * down } as const;

/** Between one thing he throws along the road and the next. */
export const THROW_EVERY = lap("right", 1 / 6);

/** Bells that swing, there and back; bells that go round, once; and both of them in the last fight. */
export const BELL_LAP = {
  swing: lap("two"),
  round: lap("two", 3 / 2),
  lastSwing: lap("threeC"),
  lastRound: lap("threeC", 3 / 2),
} as const;

/** An empty plank, there and back, by the beat of wherever it is: the bells' own lap, for it hangs from where they do, on ropes not much longer. */
export const plankLap = (beat: number): number => LAP * beat;
