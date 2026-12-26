/** The shorthand for what is under a tune inside the box: a bar to a word, all with the same home note. */
import { type Bar, type Kind } from "../harmony";
import { aeolian, dorian, harmonicMinor, ionian, lydian, mixolydian, mixolydianFlat6, phrygian } from "../modes";
import { bars } from "../notation";

/** Which scale each letter is. */
const SCALES = {
  i: ionian,
  l: lydian,
  m: mixolydian,
  f: mixolydianFlat6,
  d: dorian,
  a: aeolian,
  h: harmonicMinor,
  p: phrygian,
} as const;
const KINDS: Record<string, Kind> = { "": "plain", "-": "hung", o: "dim" };

/** `5a` is the chord on step 5 of the aeolian. `4i-` keeps its third from you, and `6ho` is the square one, with no home in it. */
export const ground = (root: number, words: string): Bar[] =>
  bars(
    root,
    ...words.split(" ").map((word) => {
      const [, on, scale, kind] = /^(\d)([ilmfdahp])([-o]?)$/.exec(word)!;
      return [+on, SCALES[scale as keyof typeof SCALES], KINDS[kind]] as const;
    })
  );
