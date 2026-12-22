/**
 * The score.
 *
 * He counts in his points: five of them is 5/4, seven is 7/8, eleven is 11/8. When he is a square again
 * the music is in four, in one plain key, for the first and only time.
 *
 * You have the bells, and nothing else you can strike has a note in it. Whichever order you ring them in
 * they go up, each higher than the last, from home to home two octaves above: so you can hear how far
 * there is to go, and the last one always sounds like the last one.
 *
 * The band has the tune: eight notes, four and then nearly the same four again. It has to wait for you to
 * let it in, which is when his shield is down. The first fight has it in five, the last fight has it in the
 * minor, and at the end it is let come home. Between those, each place has a tune of its own made the same
 * way, small enough to know by the second time round.
 *
 * So that it stays a tune, a place has one home note and never leaves it. What moves is the chord and the
 * mode underneath: major to minor to Phrygian and back, over the same home, so the same notes keep being
 * looked at in another light. And under every odd bar there is an even beat that doesn't stop.
 *
 * Whatever is lighting up behind you, its pieces stand as high as the notes of the tune.
 */
export interface Mode {
  /** Pitch class of the home note, C = 0. */
  root: number;
  scale: readonly number[];
}

const [D, E, F, G, A] = [2, 4, 5, 7, 9];

const lydian = [0, 2, 4, 6, 7, 9, 11];
const ionian = [0, 2, 4, 5, 7, 9, 11];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];
const mixolydianFlat6 = [0, 2, 4, 5, 7, 8, 10];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const aeolian = [0, 2, 3, 5, 7, 8, 10];
const phrygian = [0, 1, 3, 5, 7, 8, 10];

/** A bar: which step of which mode its chord is built on. */
export interface Bar {
  mode: Mode;
  on: number;
}
const bars = (root: number, ...list: [number, readonly number[]][]): Bar[] => list.map(([on, scale]) => ({ on, mode: { root, scale } }));

export interface Zone {
  bpm: number;
  /** One bar in sixteenths, cut where the accents fall. */
  groups: readonly number[];
  /** One chord to a bar. */
  bars: readonly Bar[];
  /** The tune, in steps of the mode from the home note. */
  riff: readonly number[];
  /** Your bells, in the same steps: always up, and always from home to home. */
  climb: readonly number[];
  /**
   * The second guitar, one bar in eighths: which note of the chord, low to high, or a rest. The same shape
   * every bar. The gaps are where the player goes.
   */
  tap: readonly (number | null)[];
  /** Kick, snare, ghost. */
  kit: string;
}

const _ = null;
const THEME = [4, 7, 9, 8, 4, 7, 11, 9] as const;
/** Root, third, fifth, and round again with a ninth in it. */
const PLAIN = [0, 2, 4, 7, 8, 9, 11, 14] as const;
/** The same with the third left out for as long as it can be: fourths, and seconds rubbing. */
const HUNG = [0, 3, 4, 7, 8, 10, 11, 14] as const;
/** Leaning on the seventh. */
const KEEN = [0, 2, 4, 6, 8, 9, 13, 14] as const;

const TITLE: Zone = {
  bpm: 126,
  groups: [6, 6, 4],
  bars: bars(F, [0, lydian], [6, mixolydian], [5, lydian], [3, ionian]),
  riff: THEME,
  climb: PLAIN,
  tap: [0, 1, 3, 4, 3, 1, 5, 3],
  kit: "k..g..kgs..gk.g.",
};

/** Five: a bar of four that takes one more step. */
const ONE: Zone = {
  bpm: 148,
  groups: [6, 6, 4, 4],
  bars: bars(F, [0, lydian], [5, lydian], [6, mixolydian], [3, ionian]),
  riff: THEME,
  climb: PLAIN,
  tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, _],
  kit: "k..gs.kg.gk.s.g.k.gg",
};

/** Five again. The chords climb, and each one is borrowed from somewhere darker than the last. */
const UP: Zone = {
  bpm: 148,
  groups: [4, 4, 4, 4, 4],
  bars: bars(G, [0, ionian], [2, aeolian], [3, ionian], [5, aeolian]),
  riff: [2, 4, 7, 4, 2, 4, 8, 9],
  climb: HUNG,
  tap: [0, 3, 1, 4, 3, 5, 4, _, 3, 1],
  kit: "k.g.s.gkk.g.s.g.k.gs",
};

/** Seven, in Dorian: four and a bit less than four. */
const TWO: Zone = {
  bpm: 152,
  groups: [4, 6, 4],
  bars: bars(D, [0, dorian], [3, dorian], [6, dorian], [5, aeolian]),
  riff: [7, 4, 5, 3, 7, 4, 9, 8],
  climb: HUNG,
  tap: [0, 3, 1, 4, _, 3, 5],
  kit: "k..gs..gk.s.gg",
};
const TWO_B: Zone = {
  ...TWO,
  bars: bars(D, [5, aeolian], [6, dorian], [0, dorian], [3, dorian]),
  riff: [4, 5, 7, 4, 4, 5, 9, 8],
  climb: KEEN,
  tap: [5, 3, 4, 1, _, 3, 0],
};

/** Seven, at a run. */
const RIGHT: Zone = {
  bpm: 148,
  groups: [4, 4, 6],
  bars: bars(A, [0, mixolydian], [6, mixolydian], [3, ionian], [5, aeolian]),
  riff: [4, 5, 7, 4, 4, 5, 9, 7],
  climb: KEEN,
  tap: [0, 1, 3, 1, 4, 3, 1],
  kit: "k.g.s.k.k.s.g.",
};

/** Eleven: four, four and three. Minor, until the last bar turns its face to the light and is no happier. */
const THREE: Zone = {
  bpm: 154,
  groups: [4, 4, 4, 4, 6],
  bars: bars(E, [0, aeolian], [5, aeolian], [3, aeolian], [0, mixolydianFlat6]),
  riff: [0, 4, 8, 7, 0, 4, 9, 8],
  climb: PLAIN,
  tap: [0, 1, 3, 4, _, 3, 1, 5, 4, 3, 1],
  kit: "k..gs.kg.gk.s.g.k.gs.g",
};
/** The same shape, upside down. */
const THREE_B: Zone = {
  ...THREE,
  bars: bars(E, [5, aeolian], [2, aeolian], [0, aeolian], [3, dorian]),
  riff: [9, 8, 4, 7, 9, 8, 4, 0],
  climb: HUNG,
  tap: [5, 4, 3, 1, _, 4, 3, 0, 1, 3, 4],
};
/** The tune from the title, in the minor, as fast as he can stand. */
const THREE_C: Zone = {
  ...THREE,
  bpm: 164,
  bars: bars(E, [0, dorian], [5, aeolian], [3, dorian], [1, phrygian]),
  riff: THEME,
  climb: PLAIN,
  tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, 3, _],
};

/** Eleven, and the bass goes down the stairs. */
const DOWN: Zone = {
  bpm: 148,
  groups: [4, 4, 4, 4, 6],
  bars: bars(E, [0, ionian], [6, mixolydian], [5, aeolian], [4, mixolydian]),
  riff: [11, 9, 8, 7, 9, 8, 7, 4],
  climb: KEEN,
  tap: [5, 4, 3, 1, _, 5, 4, 3, _, 1, 0],
  kit: "k...s.g.k...s.g.k.gs..",
};

/** Four. F, and nothing but F. */
const HOME: Zone = {
  bpm: 100,
  groups: [6, 6, 4],
  bars: bars(F, [0, ionian], [5, ionian], [3, ionian], [0, ionian]),
  riff: [4, 7, 9, 8, 4, 7, 11, 14],
  climb: PLAIN,
  tap: [0, 1, 3, 4, 3, 1, 5, 4],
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

/** Where the `k`th bell of `n` comes in that. The first is always home, and so is the last. */
export const climb = (m: Mood, k: number, n: number): number => SCORE[m].climb[n < 2 ? 7 : Math.round((7 * Math.min(k, n - 1)) / (n - 1))];

export const barLength = (z: Zone): number => z.groups.reduce((a, b) => a + b, 0);

/** The `step`th note of a mode, counting from the first home note at or above `anchor` (a MIDI number). */
export function tone(m: Mode, anchor: number, step: number): number {
  const n = m.scale.length;
  const home = m.root + 12 * Math.ceil((anchor - m.root) / 12);
  return home + m.scale[((step % n) + n) % n] + 12 * Math.floor(step / n);
}

/** Root, fifth, octave, ninth, tenth, twelfth, seventh over the top: wide apart, no two next to each other low down. */
const VOICE = [0, 4, 7, 8, 9, 11, 13] as const;

/** Note `i` of a bar's chord, its root within an octave of `anchor`. */
export function voice(b: Bar, anchor: number, i: number): number {
  const root = tone(b.mode, anchor, b.on);
  return tone(b.mode, anchor, b.on + VOICE[i]) - (root >= anchor + 12 ? 12 : 0);
}
