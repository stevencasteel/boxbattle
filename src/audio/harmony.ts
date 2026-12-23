/** Modes, chords and pitches: which note is meant, and how many hertz that is. The score, the band and the effects all go by it. */

/** Seven notes and where they start. */
export interface Mode {
  /** Pitch class of the home note, C = 0. */
  root: number;
  scale: readonly number[];
}

/**
 * What sort of chord: the plain one, unless it says otherwise. `hung` keeps its third from you. The other two are
 * all of one size inside, a square and a triangle on the circle of twelve, so that neither of them has a home.
 */
export type Kind = "plain" | "hung" | "dim" | "aug";

/** A bar: which step of which mode its chord is built on, and what sort of chord it is. */
export interface Bar {
  mode: Mode;
  on: number;
  kind: Kind;
}

/** The lowest home note each part will use, in MIDI numbers. The tune sits above them, around and over middle C. */
export const LEAD = 50;
export const RHYTHM = 50;
export const CHORDS = 38;
export const BASS = 28;

/** A MIDI number in hertz. */
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The `step`th note of a mode, counting from the first home note at or above `anchor` (both MIDI numbers). */
export function pitch(mode: Mode, anchor: number, step: number): number {
  const n = mode.scale.length;
  const home = mode.root + 12 * Math.ceil((anchor - mode.root) / 12);
  return home + mode.scale[((step % n) + n) % n] + 12 * Math.floor(step / n);
}

/** Root, fifth, octave, ninth, tenth, twelfth, seventh over the top: wide apart, no two next to each other low down. */
const VOICING = [0, 4, 7, 8, 9, 11, 13] as const;
/** The same with a fourth where the third was going to be. */
const HUNG = [0, 4, 7, 8, 10, 11, 14] as const;
/** The same places in the two that aren't made out of a scale, in semitones. */
const EVEN = { dim: [0, 6, 12, 15, 18, 24, 21], aug: [0, 8, 12, 16, 20, 24, 28] } as const;

/** Note `i` of a bar's chord, low to high, its root within an octave of `anchor`. A MIDI number. */
export function chordPitch(bar: Bar, anchor: number, i: number): number {
  const root = pitch(bar.mode, anchor, bar.on);
  const { kind, mode, on } = bar;
  const above = kind === "dim" || kind === "aug" ? root + EVEN[kind][i] : pitch(mode, anchor, on + (kind === "hung" ? HUNG : VOICING)[i]);
  return above - (root >= anchor + 12 ? 12 : 0);
}
