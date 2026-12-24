/** How the score is written down: what a note, a section and a place are, and the shorthand for them. The notes themselves are in score.ts. */
import type { Bar, Kind } from "./harmony";

type Chord = readonly [on: number, scale: readonly number[], kind?: Kind];
/** One bar for each `[step the chord is on, scale]`, all with the same home note. */
export const bars = (root: number, ...list: Chord[]): Bar[] =>
  list.map(([on, scale, kind = "plain"]) => ({ on, mode: { root, scale }, kind }));

/** A note of a tune: when in its bar and for how long, in sixteenths, and which step of the mode. */
export interface Note {
  at: number;
  len: number;
  step: number;
  /** A flick of the note above first; that and the one below in the middle; or coming at it from underneath. */
  turn: "" | "^" | "~" | "/";
}

/** `7:4` is step 7 for four sixteenths, `-:4` is a breath, and a mark on the front is an ornament. A bar to a line. */
export const tune = (...lines: string[]): Note[][] =>
  lines.map((line) => {
    let at = 0;
    const notes: Note[] = [];
    for (const word of line.split(" ")) {
      const [, turn, step, len] = /^([\^~/]?)(-|\d+):(\d+)$/.exec(word)!;
      if (step !== "-") notes.push({ at, len: +len, step: +step, turn: turn as Note["turn"] });
      at += +len;
    }
    return notes;
  });

/** Which note of the chord to play on each eighth, or none. */
export type Shape = readonly (number | null)[];

/** Eight bars or so of something. */
export interface Section {
  /** One chord to a bar. */
  bars: readonly Bar[];
  tune?: readonly (readonly Note[])[];
  /** Bars where, if the tune hasn't been let in, somebody is humming it to themselves all the same. */
  overheard?: readonly number[];
  /**
   * The second guitar, one bar in eighths, or two: which note of the chord, low to high, or a rest. The same
   * shape every time. The gaps are where the player goes.
   */
  tap: Shape;
  /** What it plays besides, one note of the chord on each of your four beats, which are seldom where its own are. */
  four?: readonly [number, number, number, number];
  /** And a third, whose shape isn't as long as a bar, so it is somewhere else each time and comes round in the end. */
  weave?: Shape;
  /** A line for the bass, in eighths, when there is no drum for it to stand on. */
  walk?: Shape;
  /**
   * The drums, a bar to a string, in turn. Kick, snare, ghost, rim, open hat, crash; high, middle and low toms;
   * and the low and high of a skin played with a stick.
   */
  kit: readonly string[];
  /** The last bar, likewise. */
  fill?: readonly string[];
  /** Keeping time on the big cymbal, not the small ones. */
  ride?: boolean;
}

export interface Zone {
  bpm: number;
  /** One bar in sixteenths, cut where the accents fall. */
  groups: readonly number[];
  /** How far apart the steady beats are, in sixteenths. */
  foot: number;
  /** Where in the bar the beat is that he has stuck on. */
  stuck?: number;
  /** The tune as it is written over the door: eight notes, in steps of the mode from the home note. */
  riff: readonly number[];
  /** The notes your bells may have, in the same steps, from home up to home. On the walk home, and only there, they are rung in this order. */
  climb: readonly number[];
  /** What is played, in order, and round again. */
  form: readonly Section[];
  /** What is played instead if nothing much is happening. No drums: a lot of room, and something slow in it. */
  calm?: Section;
  /** Who has the tune, and whether they have to wait for you to let it in. On a road they don't. */
  lead: "guitar" | "harp" | "whistle" | "pipes" | "organ";
  /** You aren't here yet, so nobody is counting four. */
  empty?: boolean;
  waits?: boolean;
  /** Bars the drums sit out at the very beginning. */
  alone?: number;
}

/** How long a bar of it is, in sixteenths. */
export const barLength = (zone: Zone): number => zone.groups.reduce((a, b) => a + b, 0);

/** How long it is before the bar and the steady beat start together again, in sixteenths: a bar, or two. */
export function cycleLength(zone: Zone): number {
  const bar = barLength(zone);
  let long = bar;
  while (long % zone.foot) long += bar;
  return long;
}
