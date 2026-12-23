/**
 * Everything the king says. He is the only one who speaks, never for long, and never while you need to
 * be looking at something else.
 *
 * He was a square. He added a side to be more than that, then another, and each one took him farther
 * from the light; an aphelion is the farthest a thing gets from its sun. He is proud of how far he has
 * come. He does not remember why he started. He counts things: he is always right about how many, and
 * wrong about what it means.
 */
export const ARRIVES = ["Four sides? How plain.", "I have seven.", "Eleven. ELEVEN."] as const;

/** For somebody who has already stood next to him, by how many times. The last goes on for ever, and he puts the number in. */
export const RETURNS: readonly (readonly [string, string, string])[] = [
  ["Once more, then?", "You remember seven.", "And this. Show me again."],
  ["Twice, now. I kept count.", "Seven. They still fit.", "I know how this goes. Go on."],
  ["Three times. One more is square.", "Seven. It never felt like seven.", "Eleven, and I looked for you."],
  ["Four. Of course, four.", "Mind the third one. It's loose.", "It's darker when you're late."],
  ["{n} times. I keep a list.", "Still seven. I checked.", "Take your time. I would."],
];

/** Beaten, he stops where he is. One for each act. */
export const LISTENS = ["I know that song.", "Don't play that here.", "Then farther.", "How does it end?", "Stand less straight. Please.", "No. No, no."] as const;

/** After each fall, as the shutters open. By corner, in order, carrying on from wherever he had got to last time. */
export const AFTER_FALL = [
  [
    "Count your sides. Four.",
    "You lack a point.",
    "Plain things break plainly.",
    "Grow a side. It only hurts once.",
    "Four corners. All of them sharp, once.",
    "I had a bell. I had it moved.",
    "You fold very neatly.",
    "I stopped counting. No, I didn't.",
    "Up again. It takes me longer.",
  ],
  [
    "Seven, and you brought four.",
    "It stopped hurting after five.",
    "The room was brighter, before.",
    "Why do you keep standing up?",
    "I tried six. Six was unlucky.",
    "Sit down. I would sit, if I could.",
    "Nobody told me it would turn.",
    "You always come back with the same four.",
    "I used to lie flat. I miss that.",
  ],
  [
    "Nothing can reach me here.",
    "I can hardly see it now.",
    "Eleven, and still so cold.",
    "What is there to stand on?",
    "I don't lose them. I put them down.",
    "Nine was enough. I didn't stop.",
    "You could go home. It's one corner on.",
    "Which of these was the first?",
    "It's quiet when you're not up.",
    "I was going to stop at five.",
    "Go on. I'll hold the light.",
    "I forget what they were for.",
  ],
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

/** Said as you reach each ledge, road by road: up, right, down, left. Silence is good too. */
export const ON_THE_ROAD: readonly (readonly (string | null)[])[] = [
  ["You can't follow me up here.", null, "I said you can't.", "Most squares stop at three.", null, "Six ledges. I counted on five."],
  ["There is always farther.", "Why are you still in tune?", null, "The light's behind us. Good."],
  ["I thought more would be warmer.", "It wasn't.", "I had a reason. I had it here."],
  [],
];

/** And for somebody who has been this way before. */
export const ROAD_AGAIN: typeof ON_THE_ROAD = [
  ["You do follow me up here.", null, "I left the ledges where they were.", null, "Mind that one. I tripped.", "Six. Still six."],
  ["Farther is only that way.", null, "I listened for you.", "It isn't getting any lighter."],
  ["This is the quick way home.", "They never stay on.", "I remember this part."],
  [],
];

/**
 * Under his breath. Small, up out of the way, once each at the most in a run, and only when nothing is about to
 * happen. `{points}` is how many he has just now, and `{less}` one fewer. He goes through each list in order and picks it up again next time.
 */
export const MUTTERS = {
  /** Somewhere to float for a moment, with nothing in mind. */
  settles: ["I'm resting. It's not the same.", "Seven o'clock. Or five.", "I don't float. I decline to land.", "Do I look round to you?", "One of these squeaks.", "I had them all counted."],
  /** The shield is whole again. */
  shut: ["There. Whole.", "Nobody needs a door.", "It closes from the inside.", "Every piece where I left it.", "It's a good shield. It's lonely."],
  /** He came at you, and you were somewhere else entirely. */
  missed: ["I meant that wall.", "You were there a moment ago.", "The floor moved.", "I was only passing.", "That was a warning. To the wall."],
  /** One of his points is stuck fast in the floor. */
  stuck: ["I'll want that back.", "It's comfortable there.", "That one always sulks.", "{less} will do. For now."],
  /** One of his court has been let out of what he folded it into. */
  turned: ["I gave him three sides.", "They all do that, in the end.", "He was taller, with me.", "Fold it back.", "It looks happier. It isn't."],
  /** Every bell, and your feet never touched the ground. */
  aloft: ["You didn't come down once.", "I counted no feet.", "Does it not get lonely up there?", "I used to do that. Lower."],
  /** Standing about. */
  still: ["Are you admiring me?", "Take your time. I have {points}.", "It's rude to stand so straight.", "You've stopped. Is it the song?", "I can wait. I've had practice."],
  /** One of his own points, sent home. */
  returned: ["That was mine.", "I know. I threw it.", "It's sharper than I remember."],
  /** Bounced on. */
  drummed: ["I am not a step.", "Kindly use the floor.", "That's four times on the same place."],
  /** Thrown by a string. */
  strung: ["Put that down. It's tuned.", "Nobody plays it like that.", "It does throw rather well."],
} as const satisfies Record<string, readonly string[]>;
export type Mutter = keyof typeof MUTTERS;
