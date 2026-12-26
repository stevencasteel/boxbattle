/**
 * The score of the second half, inside the box. How any of it is written down is in notation.ts.
 *
 * **Everything has a front and a back.** They are the same bars, over the same chords and the same bass, at the same moment.
 * On the front somebody plucks it or strikes it (or, for THE STAMP, there is a band). On the back somebody bows it or blows it, and it is the front's tune seen through
 * the paper: turned over, bar by bar, about the middle note of the chord, so that what climbed falls, and it still fits.
 * Going through the page is a hand on two faders, and the note you were in the middle of has another side to it.
 *
 * **Every bar is the same from either end.** Four, two and four; six, four, four and six; four, six, six, six and four.
 * The king's were always one short.
 *
 * **It goes round the other half of the circle.** The first game had its homes on F, G, D, A and E, which is one side of the
 * circle of fifths. Between F and G there is C, which it never went to: that is the bottom of the box. From there
 * the six faces go round the other way, B flat, E flat, A flat, D flat, G flat, B, and the one after that would be E, where he
 * was last. So by the end every note there is has been home to somebody.
 *
 * Whoever lives on a face has its home note as well, in the minor. Their tunes are the theme again, each with something done to
 * it that they would do: PUNCH bites it off, THE SHEARS bow and take turns, COMPASS keeps one foot on it, BLOT folds it,
 * THE STAMP dots every i and leaves a hole for himself to come down in, and THE HAND finds it, a finger at a time. You ought to know
 * which of them it is from the rhythm alone.
 */
import { BLOT } from "./through/blot";
import { COMPASS } from "./through/compass";
import { HAND } from "./through/hand";
import { BOARD, BOTTOM, CORRUGATE, LID, POST, SPILL, WORKBASKET } from "./through/places";
import { PUNCH } from "./through/punch";
import { SHEARS } from "./through/shears";
import { STAMP } from "./through/stamp";

export const INSIDE = {
  bottom: BOTTOM,
  corrugate: CORRUGATE,
  punch: PUNCH,
  workbasket: WORKBASKET,
  shears: SHEARS,
  board: BOARD,
  compass: COMPASS,
  spill: SPILL,
  blot: BLOT,
  post: POST,
  stamp: STAMP,
  lid: LID,
  hand: HAND,
} as const;

/** What you say in each of them when you strike things in a row, out of notes that nothing there contradicts. See `SAID` in score.ts. */
export const INSIDE_SAID = {
  bottom: [4, 7, 9, 8, 4, 7, 11, 9],
  corrugate: [4, 7, 9, 11, 8, 7, 9, 4],
  punch: [4, 7, 10, 9, 4, 7, 11, 10],
  workbasket: [7, 11, 9, 8, 7, 14, 11, 9],
  shears: [11, 14, 10, 8, 11, 14, 10, 8],
  board: [4, 8, 9, 11, 7, 9, 8, 4],
  compass: [4, 7, 11, 8, 4, 7, 11, 4],
  spill: [4, 7, 9, 8, 7, 11, 9, 4],
  blot: [4, 7, 10, 8, 7, 4, 10, 8],
  post: [7, 8, 11, 8, 4, 7, 9, 8],
  stamp: [4, 7, 8, 4, 7, 8, 11, 8],
  lid: [4, 7, 8, 11, 7, 9, 8, 11],
  hand: [4, 7, 8, 11, 7, 10, 8, 4],
} as const satisfies Record<keyof typeof INSIDE, readonly number[]>;
