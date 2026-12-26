/**
 * Ways of turning a tune over, for the music inside the box. Written down once, a tune can be had from behind, back to
 * front, and folded down the middle, and still agree with its chords.
 */
import { LEAD, pitch, type Bar } from "../harmony";
import type { Note, Section, Zone } from "../notation";

type Tune = readonly (readonly Note[])[];

/** How long a note has to be, in sixteenths, before it matters what it is leaning on. */
const LEANS = 4;
/** Where in the mode the back of a tune likes to be: not so low that it is mud, nor so high that it is thin. */
const LOWEST = 56;
const HIGHEST = 82;

/** How many semitones each note of the bar's chord is from home. */
const chordOf = ({ mode, on, kind }: Bar): number[] =>
  (kind === "dim" ? [0, 2, 4, 6] : [0, 2, 4]).map((d) => pitch(mode, LEAD, on + d) % 12);

/** Whether a note sits just on top of one that is in the chord, where it can only be heard as a mistake. */
export const rubs = (bar: Bar, step: number): boolean =>
  chordOf(bar).some((c) => (((pitch(bar.mode, LEAD, step) - c) % 12) + 12) % 12 === 1);

/**
 * What you see through the paper. Each bar is turned over about the middle note of its own chord, so that the root of it becomes
 * the fifth and the fifth the root, what climbed falls, and nothing that was in tune stops being. Each bar then goes
 * up or down by whole octaves to where it follows best from the last. A long note that has come to rest just above one in the chord
 * gives way.
 */
export function over(bars: readonly Bar[], tune: Tune): Note[][] {
  const home = bars[0].mode;
  const middle = (LOWEST + HIGHEST) / 2;
  let last: number | null = null;
  return tune.map((bar, n) => {
    if (!bar.length) return [];
    const { on, kind } = bars[n];
    const axis = 2 * on + (kind === "dim" ? 6 : 4);
    const at = (step: number) => pitch(home, LEAD, step);
    const turned = bar.map((q) => axis - q.step);
    const cost = (by: number) => {
      const steps = turned.map((s) => at(s + by));
      const out = Math.max(0, LOWEST - Math.min(...steps)) + Math.max(0, Math.max(...steps) - HIGHEST);
      const mean = steps.reduce((a, b) => a + b, 0) / steps.length;
      return Math.abs(steps[0] - (last ?? middle)) + Math.abs(mean - middle) * 0.4 + out * 4;
    };
    const by = [-14, -7, 0, 7, 14, 21].reduce((a, b) => (cost(b) < cost(a) ? b : a));
    let before = NaN;
    const notes = bar.map((q, i): Note => {
      let step = turned[i] + by;
      // Down on to the note it rubs against; or up, if somebody has only just said that one.
      if (q.len >= LEANS && rubs(bars[n], step)) step += step - 1 === before && !rubs(bars[n], step + 1) ? 1 : -1;
      return { ...q, step: (before = step) };
    });
    last = at(notes[notes.length - 1].step);
    return notes;
  });
}

/** One bar of a tune back to front. */
const backwards = (bar: readonly Note[], len: number): Note[] =>
  [...bar].reverse().map((q) => ({ ...q, at: len - q.at - q.len, turn: "" }));

/** All of it back to front: the last bar first. */
export const crab = (tune: Tune, len: number): Note[][] => [...tune].reverse().map((bar) => backwards(bar, len));

/** Folded down the middle: all of it, and then all of it again back to front. */
export const folded = (tune: Tune, len: number): Note[][] => [...tune.map((bar) => [...bar]), ...crab(tune, len)];

/** Every bar followed by itself in a glass. */
export const mirrored = (tune: Tune, len: number): Note[][] => tune.flatMap((bar) => [[...bar], backwards(bar, len)]);

/** So many steps down, all of it: seven is an octave, and two is a third. */
export const under = (tune: Tune, by = 7): Note[][] => tune.map((bar) => bar.map((q) => ({ ...q, step: q.step - by, turn: "" })));

/** Only every other bar of a tune: the odd ones, or the even. The rest is somebody else's. */
export const turnsOf = (tune: Tune, even: boolean): Note[][] => tune.map((bar, n) => (n % 2 === +even ? [...bar] : []));

/** A tune that answers every other bar by saying the one before it again, an octave lower. */
export const echoed = (tune: Tune): Note[][] => under(tune.map((_, n) => (n % 2 ? tune[n - 1] : [])));

/** What is written for the back of a section. Its tune is the front's, seen through the paper, unless it says otherwise. */
export type Reverse = Partial<Omit<NonNullable<Section["back"]>, "with">>;

/** A section with both its sides. */
export const page = (front: Omit<Section, "back">, back: Reverse & Pick<Section, "tap" | "kit">): Section => ({
  ...front,
  back: {
    tune: front.tune && over(front.bars, front.tune),
    second: front.second && over(front.bars, front.second),
    ...back,
  },
});

/** The same section another time, with these things changed. A new tune on the front has a new back to it. */
export const again = (was: Section, front: Partial<Omit<Section, "back">>, back: Reverse = {}): Section => {
  const { tap, kit, ...rest } = was.back!;
  return page(
    { ...was, ...front },
    {
      ...rest,
      tap,
      kit,
      ...(front.tune && { tune: over(front.bars ?? was.bars, front.tune) }),
      ...(front.second && { second: over(front.bars ?? was.bars, front.second) }),
      ...back,
    }
  );
};

/** The same section with the page the other way round: what was behind is in front. */
export const swapped = (was: Section, front: Partial<Omit<Section, "back">> = {}): Section => ({
  ...was,
  tune: was.back!.tune,
  second: was.back!.second,
  ...front,
  back: { ...was.back!, tune: was.tune, second: was.second },
});

/** The first part comes round once more before the quiet one, and it is what was behind it that you hear. */
export const returning = (first: Section, next: Section, ...rest: Section[]): Section[] => [first, next, swapped(first), ...rest];

/** A place with two sides. The first of the front's players is the one the rest of the game would call the lead. */
export const place = (zone: Omit<Zone, "lead"> & Required<Pick<Zone, "sides">>): Zone => ({ ...zone, lead: "guitar" });
