import { save } from "@/game/save";
import { NUMBER } from "@/game/world/wards";

/**
 * Everything the king says. He is the only one who speaks, never for long, and never what to do. The farther
 * round you get the less of it there is, until his saying nothing is the worst thing about him.
 *
 * He was a square. He added a side to be more than that, then another, and each one took him farther
 * from the light; an aphelion is the farthest a thing gets from its sun. He is proud of how far he has
 * come. He does not remember why he started. He counts things: he is always right about how many, and
 * wrong about what it means.
 */

export const NAME = "APHELION";

/** At the third corner he has nothing to say. */
const ARRIVES = ["Four sides? How plain.", "Seven. Most of them match."] as const;

/** For somebody who has already stood next to him, by how many times. The last goes on for ever, and he puts the number in. */
const RETURNS: readonly (readonly [string, string])[] = [
  ["Once more, then?", "You remember seven."],
  ["Twice, now. I kept count.", "Seven. They still fit."],
  ["Three times. One more is square.", "Seven. It never felt like seven."],
  ["Four. Of course, four.", "Mind the third one. It's loose."],
  ["{n} times. I keep a list.", "Still seven. I checked."],
];

/** What he says when you get to a corner: the first time, or by how many times you have been. */
export function greeting(corner: number): string {
  const n = save.wins;
  if (!n) return ARRIVES[corner];
  return RETURNS[Math.min(n, RETURNS.length) - 1][corner].replace("{n}", NUMBER[n] ?? String(n));
}

/** Beaten, he stops where he is. One for each act. */
export const LISTENS = [
  "I know that song.",
  "Don't play that here.",
  "Then farther.",
  "How does it end?",
  "Stand less straight. Please.",
  "No. No, no.",
] as const;

/** On the first fall in a fight, and then every third. By corner, in order, carrying on from wherever he had got to last time. */
export const AFTER_FALL = [
  ["Count your sides. Four.", "Plain things break plainly.", "Grow a side. It only hurts once."],
  ["Seven, and you brought four.", "Why do you keep standing up?", "I used to lie flat. I miss that."],
  [
    "Nothing can reach me here.",
    "Nine was enough. I didn't stop.",
    "You could go home. It's one corner on.",
    "I forget what they were for.",
  ],
] as const;

/** Long enough to read `text` while busy with something else, and never less than `least` seconds. */
export const readingTime = (text: string, least: number): number => Math.max(least, 0.8 + text.split(" ").length / 3);

export const FOUR = "Four.";
export const HAD_FOUR = "I had four.";
/** On the last side, walking. */
export const WALK = ["Is it always this bright?", "I came a long way to be here.", "It was one corner back."] as const;
export const SO_IT_ENDS = "So that's how it ends.";

/** One to a road, and which ledge he says it from: up, right, down. */
interface Aside {
  ledge: number;
  text: string;
}
export const ON_THE_ROAD: readonly (Aside | undefined)[] = [
  { ledge: 1, text: "You can't follow me up here." },
  { ledge: 2, text: "There is always farther." },
  { ledge: 2, text: "Which of these was the first?" },
];

/** And for somebody who has been this way before. */
export const ROAD_AGAIN: typeof ON_THE_ROAD = [
  { ledge: 1, text: "You do follow me up here." },
  { ledge: 2, text: "I listened for you." },
  { ledge: 2, text: "They never stay on." },
];

/** Under his breath: small, up out of the way, once each in a run, and none of them after the third fight. */
export const MUTTERS = {
  /** He came at you, and you were somewhere else entirely. */
  missed: "I meant that wall.",
  /** One of his points is stuck fast in the floor. */
  stuck: "That one always sulks.",
  /** Every bell, and your feet never touched the ground. */
  aloft: "You didn't come down once.",
  /** Standing about. */
  still: "Are you admiring me?",
  /** Bounced on. */
  drummed: "I am not a step.",
  /** Thrown by a string. */
  strung: "Put that down. It's tuned.",
} as const;
export type Mutter = keyof typeof MUTTERS;
