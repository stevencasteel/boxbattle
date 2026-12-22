/**
 * The score.
 *
 * He counts in his points: five of them is 5/4, seven is 7/8, eleven is 11/8. When he is a square again
 * the music is in four, in one plain key, for the first and only time.
 *
 * Nothing here rises just because you do. Each place has a riff of eight notes, wide and crooked, the
 * kind that is tapped on a guitar neck with both hands; every strike plays the next one, in whatever
 * mode the band has just moved to. The organ pipes stand as tall as those notes are high, so the
 * skyline behind the fight is the tune you are about to play.
 */
export interface Mode {
  /** Pitch class of the root, C = 0. */
  root: number;
  scale: readonly number[];
}

const [C, Db, D, Eb, E, F, , G, Ab, A, Bb] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const on = (scale: readonly number[]) => (root: number): Mode => ({ root, scale });
const lydian = on([0, 2, 4, 6, 7, 9, 11]);
const lydianDominant = on([0, 2, 4, 6, 7, 9, 10]);
const lydianAugmented = on([0, 2, 4, 6, 8, 9, 11]);
const dorianSharp4 = on([0, 2, 3, 6, 7, 9, 10]);
const mixolydianFlat6 = on([0, 2, 4, 5, 7, 8, 10]);
const dorian = on([0, 2, 3, 5, 7, 9, 10]);
const ionian = on([0, 2, 4, 5, 7, 9, 11]);
const mixolydian = on([0, 2, 4, 5, 7, 9, 10]);
const aeolian = on([0, 2, 3, 5, 7, 8, 10]);

export interface Zone {
  bpm: number;
  /** One bar in sixteenths, cut where the accents fall. */
  groups: readonly number[];
  /** One mode to a bar. */
  bars: readonly Mode[];
  /** The player's eight notes, in steps of whatever mode is sounding. */
  riff: readonly number[];
  /** The second guitar. Its length never divides the bar, so it lands somewhere new every time. */
  tap: readonly (number | null)[];
  /** Kick, snare, ghost. */
  kit: string;
}

const TITLE: Zone = {
  bpm: 126,
  groups: [6, 6, 4],
  bars: [lydian(F), dorian(D), lydian(Ab), lydian(Bb)],
  riff: [0, 4, 2, 6, 4, 9, 7, 11],
  tap: [0, 4, 7, 9, 4, 7],
  kit: "k..g..k.s..g..g.",
};

/** Five. Lydian, sliding down in whole steps, with a crooked turnaround. */
const ONE: Zone = {
  bpm: 148,
  groups: [6, 6, 4, 4],
  bars: [lydian(F), lydian(Eb), lydian(Db), lydianDominant(C)],
  riff: [0, 4, 8, 5, 2, 6, 10, 7],
  tap: [0, 4, 6, 8, null, 9, 6],
  kit: "k..g..k..g..s..gk.s.",
};

/** Five again, and every bar a minor third higher than the last. It never gets there. */
const UP: Zone = {
  bpm: 152,
  groups: [4, 6, 4, 6],
  bars: [lydian(Db), lydian(E), lydian(G), lydian(Bb)],
  riff: [0, 3, 7, 4, 8, 5, 9, 13],
  tap: [0, 4, 2, 6, 4, 8, null],
  kit: "k..gs..k.gk..gs.gk.g",
};

/** Seven. Modes of the melodic and harmonic minor, none of which will say if they are happy. */
const TWO: Zone = {
  bpm: 156,
  groups: [4, 4, 6],
  bars: [dorianSharp4(D), lydianAugmented(Bb), mixolydianFlat6(G), lydianDominant(A)],
  riff: [7, 2, 9, 4, 1, 8, 5, 11],
  tap: [0, 6, 4, 9, 1],
  kit: "k.gks..gk.s.gg",
};
const TWO_B: Zone = {
  ...TWO,
  groups: [6, 4, 4],
  bars: [mixolydianFlat6(E), dorianSharp4(G), lydianAugmented(Eb), lydianDominant(Db)],
  riff: [4, 11, 2, 8, 5, 12, 6, 1],
  tap: [4, 0, 8, 4, 11, 6, 9, 2, 5],
  kit: "k..k.gs.gk.gs.",
};

/** Seven, falling by minor thirds: the way up, turned round, at a run. */
const RIGHT: Zone = {
  bpm: 160,
  groups: [6, 4, 4],
  bars: [lydian(Bb), lydian(G), lydian(E), lydian(Db)],
  riff: [5, 9, 4, 8, 3, 10, 6, 12],
  tap: [7, 4, 9, 4, 11, 4, 8, 4, 6],
  kit: "k..k.gs.gk..s.",
};

/** Eleven. Lydian augmented in major thirds: three roots, equally far apart, and no way home from any. */
const THREE: Zone = {
  bpm: 160,
  groups: [6, 6, 4, 6],
  bars: [lydianAugmented(E), lydianAugmented(C), lydianAugmented(Ab), dorianSharp4(F)],
  riff: [11, 4, 9, 2, 12, 5, 8, 0],
  tap: [0, 5, 10, 3, 8],
  kit: "k..g.ks..k.gk.gks.g.sg",
};
const THREE_B: Zone = {
  ...THREE,
  groups: [4, 6, 6, 6],
  bars: [lydianAugmented(Eb), dorianSharp4(A), lydianAugmented(G), dorianSharp4(Db)],
  riff: [3, 10, 0, 7, 13, 6, 9, 4],
  tap: [8, 3, 10, 5, 0, 6, 11],
};
const THREE_C: Zone = {
  ...THREE,
  bpm: 168,
  groups: [6, 4, 6, 6],
  bars: [dorianSharp4(E), dorianSharp4(G), dorianSharp4(Bb), dorianSharp4(Db)],
  riff: [13, 2, 11, 4, 9, 0, 12, 6],
  tap: [0, 7, 3, 10, 5, 12, 8, 1, 6],
};

/** Eleven, and the floor goes out from under it a semitone at a time. */
const DOWN: Zone = {
  bpm: 172,
  groups: [4, 6, 6, 6],
  bars: [lydian(E), lydian(Eb), lydian(D), lydian(Db)],
  riff: [13, 9, 11, 7, 10, 5, 7, 2],
  tap: [12, 9, 7, 4, 11, 8, 6],
  kit: "k.k.s.g.k.k.g.s.g.k.sg",
};

/** Four. F, and nothing but F. */
const HOME: Zone = {
  bpm: 100,
  groups: [6, 6, 4],
  bars: [ionian(F), mixolydian(C), aeolian(D), lydian(Bb)],
  riff: [2, 6, 4, 9, 6, 11, 13, 16],
  tap: [0, 4, 7, 9, 4, 11, 9, 7],
  kit: "k.......s..g..g.",
};

export const SCORE = {
  title: TITLE,
  one: ONE,
  up: UP,
  two: TWO,
  twoB: TWO_B,
  right: RIGHT,
  three: THREE,
  threeB: THREE_B,
  threeC: THREE_C,
  down: DOWN,
  home: HOME,
} as const;

export type Mood = keyof typeof SCORE;

export const barLength = (z: Zone): number => z.groups.reduce((a, b) => a + b, 0);

/** The `step`th note of a mode, counting from the first one at or above `anchor` (a MIDI number). */
export function tone(m: Mode, anchor: number, step: number): number {
  const n = m.scale.length;
  let first = 0;
  while (m.root + m.scale[first % n] + 12 * Math.floor(first / n) < anchor) first++;
  const i = first + step;
  return m.root + m.scale[((i % n) + n) % n] + 12 * Math.floor(i / n);
}

/** How high each organ pipe stands: as high as the note it is waiting to play. */
export const skyline = (m: Mood): number[] => SCORE[m].riff.map((s) => 640 - s * 31);
