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

/** Beaten, he stops where he is. One for each act. */
export const LISTENS = ["I know that song.", "Don't play that here.", "Then farther.", "How does it end?", "Stand less straight. Please.", "No. No, no."] as const;

/** After each fall, as the shutters open. By corner, in order; the last two repeat. */
export const AFTER_FALL = [
  ["Count your sides. Four.", "You lack a point.", "Plain things break plainly.", "Grow a side. It only hurts once."],
  ["Seven, and you brought four.", "It stopped hurting after five.", "The room was brighter, before.", "Why do you keep standing up?"],
  ["Nothing can reach me here.", "I can hardly see it now.", "Eleven, and still so cold.", "What is there to stand on?"],
] as const;

export const FOUR = "Four.";
export const HAD_FOUR = "I had four.";
/** On the last side, walking. */
export const WALK = ["Is it always this bright?", "I came a long way to be here.", "It was one corner back."] as const;
export const SO_IT_ENDS = "So that's how it ends.";

/** The rule, once, in plain words, and then the other half of it when it comes true. */
export const RULE = "Ring all three bells, and his shield will break.";
export const NOW = "Now hit him. Anywhere will do.";
/** And the first time it comes back. */
export const AGAIN = "Count again. Four.";
/** From the second corner on. */
export const HUSH = "Here, they fall quiet while you stand.";

/** Said as you reach each ledge, road by road: up, right, down, left. */
export const ON_THE_ROAD: readonly (readonly (string | null)[])[] = [
  ["You can't follow me up here.", null, "I said you can't.", null],
  ["There is always farther.", "Why are you still in tune?"],
  ["I thought more would be warmer.", "It wasn't."],
  [],
];
