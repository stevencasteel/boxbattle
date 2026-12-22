/**
 * Everything the king says. He is the only one who speaks, never for long, and never while you need to
 * be looking at something else.
 *
 * He was a square. He added a side to be more than that, then another, and each one took him farther
 * from the light; an aphelion is the farthest a thing gets from its sun. He is proud of how far he has
 * come. He does not remember why he started.
 */
export const ARRIVES = ["Four sides? How plain.", "I have seven.", "Eleven. ELEVEN."] as const;

/** For someone who has already stood next to him once. */
export const RETURNS = ["Once more, then?", "You remember seven.", "And this. Show me again."] as const;

/** The first octave he hears in each phase stops him where he is. */
export const LISTENS = ["I know that song.", "Don't play that here.", "How does it end?"] as const;

/** After each fall, as the shutters open. In order; the last two repeat. */
export const AFTER_FALL = [
  ["Count again. Four.", "You lack a point.", "Plain things break plainly.", "Grow a side. It only hurts once."],
  ["Seven, and you brought four.", "It stopped hurting after five.", "The room was brighter, before.", "Why do you keep standing up?"],
  ["Nothing can reach me here.", "I can hardly see it now.", "Eleven, and still so cold.", "Stand less straight. Please."],
] as const;

export const FOUR = "Four.";
export const HAD_FOUR = "I had four.";
/** Once you are beside him: the answer, if he ever got to ask; otherwise what he noticed about you. */
export const SO_IT_ENDS = "So that's how it ends.";
export const KEPT = "You kept yours.";
