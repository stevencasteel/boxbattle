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
 * let it in, which is when his shield is down. Until then you get the bones of it: the one note each bar
 * leans on, sung a long way off. So the first time it comes in you know it already.
 *
 * Those eight notes are a seed, and every place grows its own tune out of them: eight bars, a question and an
 * answer, with a top to it and somewhere to breathe; then eight more that go somewhere else. The first fight
 * has it in five, the last has it in the minor, and at the end it is let come home. On the roads somebody
 * else is playing it: a whistle on the way up and the way down, pipes on the way across.
 *
 * So that it stays a tune, a place has one home note and never leaves it. What moves is the chord and the
 * mode underneath: major to minor and back, over the same home, so the same notes keep being looked at in
 * another light. The only degrees that move are ones no bell is hung on, so no bell is ever made a liar of.
 * And under every odd bar there is an even beat that doesn't stop.
 *
 * Whatever is lighting up behind you, its pieces stand as high as the notes of the tune.
 * Where the ideas came from is in docs/MUSIC.md.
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
const harmonicMajor = [0, 2, 4, 5, 7, 8, 11];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const aeolian = [0, 2, 3, 5, 7, 8, 10];
const harmonicMinor = [0, 2, 3, 5, 7, 8, 11];

/** A bar: which step of which mode its chord is built on, and whether its third is being kept from you. */
export interface Bar {
  mode: Mode;
  on: number;
  hung: boolean;
}
type Chord = readonly [on: number, scale: readonly number[], hung?: "hung"];
const bars = (root: number, ...list: Chord[]): Bar[] => list.map(([on, scale, hung]) => ({ on, mode: { root, scale }, hung: !!hung }));

/** A note of a tune: when in its bar and for how long, in sixteenths, and which step of the mode. */
export interface Note {
  at: number;
  len: number;
  step: number;
  /** A flick of the note above first; that and the one below in the middle; or coming at it from underneath. */
  turn: "" | "^" | "~" | "/";
}

/** `7:4` is step 7 for four sixteenths, `-:4` is a breath, and a mark on the front is an ornament. A bar to a line. */
const tune = (...lines: string[]): Note[][] =>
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

type Shape = readonly (number | null)[];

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
  /** Your bells, in the same steps: always up, and always from home to home. */
  climb: readonly number[];
  /** What is played, in order, and round again. */
  form: readonly Section[];
  /** What is played instead if nothing much is happening. No drums: a lot of room, and something slow in it. */
  calm?: Section;
  /** Who has the tune, and whether they have to wait for you to let it in. On a road they don't. */
  lead: "guitar" | "harp" | "whistle" | "pipes";
  waits?: boolean;
  /** Bars the drums sit out at the very beginning. */
  alone?: number;
}

const _ = null;
const THEME = [4, 7, 9, 8, 4, 7, 11, 9] as const;
/** Root, third, fifth, and round again with a ninth in it. */
const PLAIN = [0, 2, 4, 7, 8, 9, 11, 14] as const;
// The rest have no two bells next door to each other, nor next door to what the tune in that place is fond of.
/** Bright: one, two, three, five. */
const CLEAR = [0, 1, 2, 4, 7, 8, 11, 14] as const;
/** For where the third can't make up its mind. There isn't one, only a fourth, and only low down. */
const OPEN = [0, 1, 3, 4, 7, 8, 11, 14] as const;
/** For the dark places: one, two, four, five. The tune can have its third and its second to itself. */
const BARE = [0, 1, 3, 4, 7, 10, 11, 14] as const;

/** The band as it is at either end of the story: one shape, and room round it. */
const TITLE: Zone = {
  bpm: 126,
  groups: [6, 6, 4],
  foot: 4,
  riff: THEME,
  climb: PLAIN,
  form: [
    { bars: bars(F, [0, lydian], [6, mixolydian], [5, lydian], [3, ionian]), tap: [0, 1, 3, 4, 3, 1, 5, 3], kit: ["k..g..kgs..gk.g."] },
  ],
  lead: "guitar",
};

/**
 * Five: a bar of four that takes one more step. Home is F and stays bright; what goes past underneath it is
 * borrowed, one flat at a time, until the fourth goes minor under a note that hasn't moved.
 */
const ONE: Zone = {
  bpm: 148,
  groups: [6, 6, 4, 4],
  foot: 4,
  stuck: 16,
  riff: THEME,
  climb: PLAIN,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(
        F,
        [0, lydian],
        [5, lydian],
        [6, mixolydian],
        [3, ionian],
        [0, lydian],
        [4, mixolydian],
        [3, ionian],
        [3, mixolydianFlat6]
      ),
      tune: tune(
        "4:6 7:6 9:4 8:4",
        "4:6 7:6 11:4 9:4",
        "8:10 ^7:2 6:4 4:4",
        "5:12 -:4 4:2 5:2",
        "4:6 7:6 9:4 8:4",
        "4:6 8:6 11:4 12:4",
        "/14:10 12:6 11:4",
        "11:6 8:10 -:4"
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, _],
      weave: [5, 3, _, 6, 4, _, 3],
      kit: ["k..gs.kg.gk.s.g.k.gg", "k..gs.kg.gk..sg.k.so"],
      fill: ["k..gs.kghhgmmgllk.ss", "kgshgkmgshgkmglks.s."],
    },
    {
      bars: bars(F, [1, lydian], [5, lydian], [6, mixolydian], [3, ionian], [1, lydian], [4, mixolydian], [3, ionian], [4, ionian, "hung"]),
      tune: tune(
        "8:2 9:2 /12:6 9:2 8:4 -:4",
        "9:2 8:2 7:6 5:2 4:4 -:4",
        "6:2 7:2 8:6 9:2 11:4 -:4",
        "/12:8 9:4 7:4 -:4",
        "8:2 9:2 /12:6 11:2 12:4 -:4",
        "13:6 11:6 8:4 -:4",
        "12:4 11:4 9:4 7:4 8:4",
        "8:12 -:8"
      ),
      tap: [0, 3, 1, _, 4, 3, 5, 1, _, 3],
      weave: [6, _, 4],
      kit: ["k.g..gs..gk.k.g.s..g", "k.g..gs.kg..k.gks.og"],
      fill: ["k.g..gs.hhmm..llk.ss", "s.k.gs.k.gs.kgsgs.ss"],
      ride: true,
    },
  ],
};

/**
 * Five again, and every one of them a skip: a bar of slip jig and a bar of jig. The third of the scale can't
 * make up its mind which it is, and the way out is up two steps from somewhere much darker.
 */
const UP: Zone = {
  bpm: 176,
  groups: [6, 6, 6, 6, 6],
  foot: 6,
  riff: [2, 4, 7, 4, 2, 4, 8, 9],
  climb: OPEN,
  lead: "whistle",
  form: [
    {
      bars: bars(
        G,
        [0, mixolydian],
        [6, mixolydian],
        [0, mixolydian],
        [3, ionian],
        [5, ionian],
        [2, aeolian],
        [3, dorian],
        [4, mixolydian, "hung"]
      ),
      tune: tune(
        "9:4 11:2 ^14:6 11:4 9:2 11:4 15:2 ~16:6",
        "15:6 14:4 13:2 ^11:8 -:4 10:2 11:4",
        "9:4 11:2 ^14:6 11:4 14:2 15:4 16:2 ~18:6",
        "19:6 18:4 16:2 /15:12 -:6",
        "14:4 16:2 18:6 16:4 18:2 ^19:6 18:6",
        "18:4 17:2 15:6 16:4 15:2 ^14:6 -:6",
        "14:4 15:2 17:6 18:4 19:2 /21:12",
        "18:6 15:4 17:2 ~15:12 -:6"
      ),
      tap: [0, 3, 4, 1, _, 3, 5, 4, 3, 0, _, 3, 1, 4, 3],
      weave: [5, _, 4, 3],
      kit: ["b.d.ddb.d.r.b.d.ddb.d.r.b.d.dd", "b.d.ddb.d.r.k.d.ddb.r.d.b.d.dr"],
      fill: ["b.d.hhb.h.m.k.m.mmb.l.l.k.s.ss", "b.dddrb.dddrb.d.hhm.l.l.k.l.ss"],
    },
    {
      bars: bars(G, [5, aeolian], [6, aeolian], [0, ionian], [0, ionian], [5, aeolian], [6, aeolian], [1, ionian], [4, ionian, "hung"]),
      tune: tune(
        "16:4 15:2 14:6 16:4 15:2 14:6 ~15:6",
        "17:4 16:2 15:6 17:4 16:2 15:6 ~18:6",
        "16:4 18:2 /21:6 18:4 16:2 ^18:12",
        "-:6 14:4 15:2 ~16:6 15:4 14:2 11:6",
        "16:4 15:2 14:6 16:4 15:2 14:6 ~15:6",
        "17:4 16:2 15:6 ^18:4 17:2 15:6 13:6",
        "17:4 16:2 15:6 16:4 15:2 14:6 ^11:6",
        "/15:18 -:12"
      ),
      tap: [0, _, 3, 4, 3, 1, 0, _, 3, 5, 4, 3, 1, _, 3],
      weave: [6, 4, _, 5, _],
      kit: ["k.g.ggs.g.k.k.g.ggs.k.g.k.g.sg", "k.g.ggs.g.k.b.d.ddk.s.g.k.s.go"],
      fill: ["k.g.hhs.h.m.k.m.mms.l.l.k.s.ss", "s.gs.gk.gs.gs.kh.hm.ml.ls.s.ss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(G, [3, ionian], [5, aeolian], [2, aeolian], [4, dorian, "hung"]),
    tune: tune("/11:18 9:6 8:6", "7:24 -:6", "8:12 10:6 ^11:12", "10:12 8:18"),
    tap: [0, 1, 3, 4, 5, 6, 5, 4, 3, 4, 5, 4, 3, 1, 3],
    walk: [0, _, _, _, 1, _, 2, _, _, _, _, 3, 2, _, _],
    kit: [],
  },
};

/** Seven, in Dorian: four and a bit less than four. A fourth down and up again, then the third made to wait. */
const TWO: Zone = {
  bpm: 152,
  groups: [4, 6, 4],
  foot: 4,
  alone: 2,
  riff: [7, 4, 5, 3, 7, 4, 9, 8],
  climb: BARE,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(D, [0, dorian], [3, dorian], [6, dorian], [5, aeolian], [0, dorian], [2, dorian], [3, dorian], [4, dorian, "hung"]),
      tune: tune(
        "7:4 4:6 5:4",
        "3:6 7:4 4:4",
        "9:4 8:6 -:4",
        "7:2 8:2 9:2 7:6 -:2",
        "7:4 4:6 5:4",
        "6:2 7:2 9:6 8:4",
        "/11:6 10:4 9:4",
        "8:8 -:6"
      ),
      overheard: [2, 3, 6, 7],
      // Two bars of it: the second starts out the same and then goes over the top.
      tap: [0, 3, 1, 4, _, 3, 5, 0, 3, 6, 5, _, 4, 3],
      weave: [5, 3, _, 6],
      kit: ["k..gs..gk.s.gg", "k..gs.gk..s.k.", "k..gs..gk.s.gg", "k.sg..s.kg.sgo"],
      fill: ["k.hhs.mmk.llss", "kgshgkmglkgs.s"],
    },
    {
      bars: bars(D, [5, aeolian], [6, aeolian], [0, dorian], [0, dorian], [5, aeolian], [6, dorian], [1, dorian], [4, dorian]),
      tune: tune(
        "7:2 7:2 9:6 8:4",
        "6:2 6:2 10:6 9:4",
        "7:2 7:2 11:6 10:4",
        "11:2 13:2 /14:6 -:4",
        "14:4 9:4 8:2 -:4",
        "11:4 8:4 10:2 -:4",
        "9:4 8:2 7:2 5:6",
        "4:8 -:6"
      ),
      tap: [0, 1, 3, _, 4, 3, 1],
      weave: [6, _, 5, 4, _],
      kit: ["k.g.o.sg.kg.s.", "k.g.k.sg.gk.sg"],
      fill: ["k.g.s.hhmmllss", "s.kgs.kgs.hmls"],
      ride: true,
    },
  ],
};

/** The same room at night. It starts from the chord the other one was afraid of, and somebody has a harp. */
const TWO_B: Zone = {
  ...TWO,
  riff: [4, 5, 7, 4, 4, 5, 9, 8],
  climb: BARE,
  lead: "harp",
  form: [
    {
      ...TWO.form[0],
      bars: bars(D, [5, aeolian], [6, dorian], [0, dorian], [3, dorian], [5, aeolian], [6, dorian], [2, dorian], [3, aeolian]),
      tune: tune(
        "4:2 5:2 7:6 4:4",
        "4:2 5:2 9:6 8:4",
        "7:6 8:4 9:4",
        "5:8 -:6",
        "4:2 7:2 8:6 9:4",
        "/11:6 10:4 8:4",
        "9:2 8:2 7:4 4:6",
        "3:4 4:8 -:2"
      ),
      tap: [5, 3, 4, 1, _, 3, 0],
      weave: [6, 4, _],
    },
    {
      ...TWO.form[1],
      bars: bars(D, [2, dorian], [6, dorian], [3, dorian], [0, dorian], [2, dorian], [6, dorian], [5, aeolian], [4, aeolian, "hung"]),
      tune: tune(
        "11:4 9:6 -:4",
        "13:4 11:6 10:4",
        "12:4 10:4 8:2 -:4",
        "9:2 8:2 7:6 -:4",
        "11:4 9:6 11:4",
        "13:4 /14:6 13:4",
        "13:4 11:2 9:2 8:2 7:4",
        "8:8 -:6"
      ),
      tap: [0, 3, 5, _, 4, 1, 3],
      weave: [5, _, 6, 3, _],
    },
  ],
};

/** Seven, at a run: a reel with the last step missing. Home, down a step, home; and a cloud over it, once. */
const RIGHT: Zone = {
  bpm: 148,
  groups: [4, 4, 6],
  foot: 4,
  riff: [4, 5, 7, 4, 4, 5, 9, 7],
  climb: CLEAR,
  lead: "pipes",
  form: [
    {
      bars: bars(
        A,
        [0, mixolydian],
        [6, mixolydian],
        [3, mixolydian],
        [0, mixolydian],
        [0, mixolydian],
        [6, mixolydian],
        [3, mixolydianFlat6],
        [4, mixolydian, "hung"]
      ),
      tune: tune(
        "4:2 5:2 ~7:4 4:2 5:2 4:2",
        "4:2 5:2 ^9:4 8:2 7:2 5:2",
        "7:2 9:2 10:2 ^11:4 8:4",
        "9:2 7:2 5:2 ~4:8",
        "4:2 5:2 ~7:4 4:2 5:2 4:2",
        "6:2 8:2 ^10:4 9:2 8:2 6:2",
        "/10:4 9:2 8:2 10:2 7:4",
        "4:2 6:2 ^8:4 -:6"
      ),
      tap: [0, 1, 3, 1, 4, 3, 1],
      weave: [5, 4, _],
      kit: ["k.g.s.k.k.s.g.", "k.g.s.kgk.sg.o"],
      fill: ["k.s.hhmms.llss", "kgshgkshmmllss"],
    },
    {
      bars: bars(
        A,
        [3, mixolydian],
        [0, mixolydian],
        [6, mixolydian],
        [3, mixolydian],
        [3, mixolydian],
        [0, mixolydian],
        [1, mixolydian],
        [4, mixolydian]
      ),
      tune: tune(
        "10:4 9:2 10:2 ^11:4 14:2",
        "11:4 9:2 8:2 ~9:6",
        "13:4 12:2 10:2 ^8:6",
        "10:4 9:2 8:2 ~7:6",
        "10:4 9:2 10:2 ^11:4 14:2",
        "/16:6 14:4 ^11:4",
        "15:4 13:2 12:2 ^11:4 8:2",
        "8:4 6:4 -:6"
      ),
      tap: [0, 3, 1, 4, 3, _, 5],
      weave: [6, _, 4, 5, _],
      kit: ["k.s.k.s.kks.sg", "k.s.k.s.k.sgkg"],
      fill: ["k.s.k.shhmmlss", "s.gks.gkshmlss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(
      A,
      [3, mixolydian],
      [1, mixolydian],
      [6, mixolydian],
      [4, mixolydian],
      [3, mixolydian],
      [1, mixolydian],
      [3, mixolydianFlat6],
      [4, mixolydian, "hung"]
    ),
    tune: tune("/11:14", "10:8 8:6", "9:14", "8:8 -:6", "7:8 9:6", "/12:14", "14:8 10:6", "11:10 -:4"),
    tap: [0, 1, 3, 4, 5, 4, 3],
    walk: [0, _, _, 1, _, 2, _],
    kit: [],
  },
};

/**
 * Eleven: four, four and three. Two bare fifths, one on top of the other. Now and then there is a light on
 * in the third, and it is no happier.
 */
const THREE: Zone = {
  bpm: 154,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: [0, 4, 8, 7, 0, 4, 9, 8],
  climb: BARE,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(
        E,
        [0, aeolian],
        [5, aeolian],
        [3, aeolian],
        [0, mixolydianFlat6],
        [0, aeolian],
        [2, aeolian],
        [6, aeolian],
        [4, harmonicMinor]
      ),
      tune: tune(
        "0:6 4:2 8:6 7:2 4:6",
        "0:6 4:2 9:6 8:4 -:4",
        "10:6 9:2 8:4 7:6 -:4",
        "8:2 /11:14 -:6",
        "0:6 4:2 8:6 7:2 11:6",
        "11:6 9:2 8:4 9:6 -:4",
        "/13:6 11:2 10:6 8:2 7:6",
        "4:2 8:2 11:10 -:8"
      ),
      tap: [0, 1, 3, 4, _, 3, 1, 5, 4, 3, 1],
      weave: [5, _, 3, 6],
      kit: ["k..gs.kg.gk.s.g.k.gs.g", "k..gs..gk.k.s.gk..s.gg"],
      fill: ["k..gs.kghhgmmgllk.s.ss", "kgshgkmgshgkmglkgshmls"],
    },
    {
      bars: bars(E, [5, aeolian], [6, aeolian], [0, aeolian], [0, aeolian], [5, aeolian], [6, aeolian], [3, dorian], [4, harmonicMinor]),
      tune: tune(
        "7:4 9:2 11:6 9:6 -:4",
        "8:4 10:2 13:6 10:6 -:4",
        "/14:10 13:2 11:4 9:6",
        "8:4 7:2 8:2 4:8 -:6",
        "7:4 9:2 11:6 14:6 -:4",
        "13:6 10:6 8:6 -:4",
        "7:4 10:2 12:6 /14:10",
        "15:6 13:2 11:8 -:6"
      ),
      tap: [0, 3, 1, 4, 3, _, 5, 3, 1, _, 4],
      weave: [6, 4, _, 5, _, 3, _],
      kit: ["k.g.o.g.s.gkk.g.s.k.sg", "k.gks.g.k.g.s.gkk.s.og"],
      fill: ["k.g.s.g.hh.mm.ll.k.s.s", "s..s..k.s..s..k.shhmls"],
      ride: true,
    },
  ],
  /** One guitar in the cold, and a D sharp that shouldn't be there. */
  calm: {
    bars: bars(
      E,
      [0, aeolian],
      [0, aeolian],
      [5, harmonicMinor],
      [4, harmonicMinor],
      [3, aeolian],
      [0, aeolian],
      [5, harmonicMinor],
      [4, aeolian, "hung"]
    ),
    tune: tune(
      "0:4 4:4 8:6 7:8",
      "0:4 4:4 9:6 8:8",
      "7:4 9:4 20:10 -:4",
      "4:4 8:4 11:6 -:8",
      "3:4 7:4 9:6 10:8",
      "9:4 8:4 4:14",
      "9:4 7:4 20:14",
      "4:14 -:8"
    ),
    tap: [0, _, 1, _, 3, _, 5, _, _, 1, _],
    kit: [],
  },
};
/** The same shape, upside down: it starts at the top and lets go. */
const THREE_B: Zone = {
  ...THREE,
  riff: [9, 8, 4, 7, 9, 8, 4, 0],
  form: [
    {
      ...THREE.form[0],
      bars: bars(E, [5, aeolian], [2, aeolian], [0, aeolian], [3, dorian], [5, aeolian], [2, aeolian], [3, aeolian], [4, aeolian, "hung"]),
      tune: tune(
        "-:2 9:2 8:4 4:4 7:6 -:4",
        "-:2 9:2 8:4 4:4 0:10",
        "-:2 7:2 8:4 9:4 11:10",
        "/12:8 10:2 9:2 7:4 -:6",
        "-:2 14:2 13:4 9:4 11:6 -:4",
        "-:2 11:2 10:4 8:4 9:10",
        "-:2 10:2 9:4 7:4 8:4 9:2 8:4",
        "4:14 -:8"
      ),
      tap: [5, 4, 3, 1, _, 4, 3, 0, 1, 3, 4],
      weave: [3, 5, _, 6, _],
    },
    {
      ...THREE.form[1],
      bars: bars(E, [3, dorian], [0, dorian], [6, aeolian], [4, dorian], [5, aeolian], [2, aeolian], [3, aeolian], [4, harmonicMinor]),
      tune: tune(
        "3:4 7:4 10:4 12:10",
        "11:4 9:2 7:6 4:6 -:4",
        "6:4 8:4 10:4 13:10",
        "11:4 8:2 4:8 -:8",
        "7:4 9:4 11:4 14:10",
        "13:4 11:2 9:6 8:6 -:4",
        "7:2 8:2 9:4 /14:8 10:2 8:4",
        "11:4 8:4 4:6 -:8"
      ),
      tap: [4, 3, _, 1, 5, 3, 0, _, 4, 1, 3],
      weave: [6, _, 4],
    },
  ],
  calm: undefined,
};
/** The tune from the title, in the minor, as fast as he can stand. */
const THREE_C: Zone = {
  ...THREE_B,
  bpm: 164,
  riff: THEME,
  form: [
    {
      ...THREE.form[0],
      bars: bars(E, [0, dorian], [5, aeolian], [3, dorian], [4, harmonicMinor], [0, dorian], [2, aeolian], [6, aeolian], [5, aeolian]),
      tune: tune(
        "4:2 4:2 7:4 9:4 8:6 -:4",
        "4:2 4:2 7:4 11:4 9:6 -:4",
        "10:2 10:2 9:4 8:4 7:6 9:4",
        "8:4 10:4 4:8 -:6",
        "4:2 4:2 7:4 9:4 8:4 9:2 8:4",
        "4:2 4:2 7:4 11:4 /14:10",
        "13:2 13:2 11:4 10:4 8:6 10:4",
        "9:4 8:4 7:6 -:8"
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, 3, _],
      weave: [5, 3, _, 6, 4],
      kit: ["k.kgs.kg.gk.s.gkk.gs.g", "k.kgs.kgk.k.s.gkk.s.sg"],
    },
    {
      ...THREE.form[1],
      bars: bars(
        E,
        [3, aeolian],
        [0, aeolian],
        [6, aeolian],
        [2, aeolian],
        [5, aeolian],
        [3, aeolian],
        [4, harmonicMinor],
        [4, harmonicMinor, "hung"]
      ),
      tune: tune(
        "10:2 11:2 13:4 /14:10 -:4",
        "11:2 11:2 9:4 7:8 -:6",
        "8:2 10:2 13:4 15:10 -:4",
        "/16:6 14:2 11:8 -:6",
        "14:2 14:2 11:4 9:4 11:6 -:4",
        "11:2 11:2 10:4 7:4 10:10",
        "11:4 15:4 /18:6 15:8",
        "11:8 8:2 4:4 -:8"
      ),
      tap: [0, 3, 1, 5, 3, 4, 1, 3, _, 5, 4],
    },
  ],
};

/**
 * Eleven, and the bass goes down the stairs, one to a bar, until there is only the minor fourth left and then
 * the floor. It is the brightest place there is, and it is all falling.
 */
const DOWN: Zone = {
  bpm: 148,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: [11, 9, 8, 7, 9, 8, 7, 4],
  climb: CLEAR,
  lead: "whistle",
  form: [
    {
      bars: bars(E, [0, ionian], [5, ionian], [4, ionian], [3, ionian], [2, ionian], [1, ionian], [3, harmonicMajor], [4, ionian, "hung"]),
      tune: tune(
        "^11:6 9:2 8:4 ~7:6 -:4",
        "^9:6 8:2 7:4 ~4:10",
        "8:4 9:2 8:2 11:4 ^4:6 -:4",
        "/7:10 5:2 4:6 -:4",
        "^11:4 15:4 11:2 9:2 ~9:10",
        "^10:4 12:4 10:2 8:2 ~8:10",
        "9:4 10:4 /14:8 -:6",
        "11:6 10:2 ~8:8 -:6"
      ),
      tap: [5, 4, 3, 1, _, 5, 4, 3, _, 1, 0],
      weave: [6, 4, 3],
      kit: ["b..dd.b.b..dr.b.b.ddrd", "b..dd.b.k..dr.b.k.dr.d"],
      fill: ["b..dd.b.hh.mm.ll.k.s.s", "b.d.b.d.hhmmll.kgsgs.s"],
    },
    {
      bars: bars(E, [3, ionian], [0, ionian], [1, lydian], [4, ionian], [3, ionian], [2, ionian], [3, harmonicMajor], [4, ionian, "hung"]),
      tune: tune(
        "/14:8 12:2 11:6 ~9:6",
        "^11:8 8:4 9:2 7:4 -:4",
        "8:4 12:4 15:4 ~12:10",
        "/11:14 -:8",
        "/14:8 15:2 14:6 ^12:6",
        "11:4 14:4 /16:6 15:8",
        "14:6 12:2 10:4 ~9:6 -:4",
        "/8:14 -:8"
      ),
      tap: [0, 1, 3, 4, 5, _, 4, 3, 1, 3, _],
      weave: [5, _, 6, 4, _],
      kit: ["k..gs.g.k.k.s.g.k.gs.g", "k..gs.g.k.g.s.gkk.s.og"],
      fill: ["k..gs.g.hhhmm.mll.k.ss", "s.s.k.s.s.k.hhmmllk.ss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(E, [3, ionian], [2, ionian], [5, ionian], [3, harmonicMajor]),
    tune: tune("/9:22", "8:12 4:10", "7:22", "10:12 8:10"),
    tap: [6, 5, 4, 3, 1, 0, 1, 3, 4, 5, 4],
    walk: [0, _, _, 1, _, _, 2, _, _, 3, _],
    kit: [],
  },
};

/** Four. F, and nothing but F. */
const HOME: Zone = {
  ...TITLE,
  bpm: 100,
  riff: [4, 7, 9, 8, 4, 7, 11, 14],
  form: [{ bars: bars(F, [0, ionian], [5, ionian], [3, ionian], [0, ionian]), tap: [0, 1, 3, 4, 3, 1, 5, 4], kit: ["k.......s..g..g."] }],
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

/** The longest note in a bar, which is the one it was about. */
export const bone = (bar: readonly Note[]): Note | undefined =>
  bar.reduce<Note | undefined>((a, b) => (a && a.len >= b.len ? a : b), undefined);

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
/** The same with a fourth where the third was going to be. */
const HELD = [0, 4, 7, 8, 10, 11, 14] as const;

/** Note `i` of a bar's chord, its root within an octave of `anchor`. */
export function voice(b: Bar, anchor: number, i: number): number {
  const root = tone(b.mode, anchor, b.on);
  return tone(b.mode, anchor, b.on + (b.hung ? HELD : VOICE)[i]) - (root >= anchor + 12 ? 12 : 0);
}
