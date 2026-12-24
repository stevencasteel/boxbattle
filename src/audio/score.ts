/**
 * The score.
 *
 * He counts in his points: five of them is 5/4, seven is 7/8, eleven is 11/8. When he is a square again
 * the music is in four, in one plain key, for the first and only time.
 *
 * You have the bells. Whichever order you ring them in, they say the theme, the way that place has it, and a bell
 * keeps the note it was given. Whatever else you do is a piece of the same thing: being hurt is the beginning of it
 * falling over, being mended is its first two notes, and every blow that tells is the next one. It never comes to
 * rest. On the walk home the bells only climb, and then it is finished.
 *
 * The band has the tune: eight notes, four and then nearly the same four again. It has to wait for you to
 * let it in, which is when his shield is down. Until then you get the bones of it: the one note each bar
 * leans on, sung a long way off. So the first time it comes in you know it already.
 *
 * Those eight notes are a seed, and every place grows its own tune out of them: eight bars, a question and an
 * answer, with a top to it and somewhere to breathe; then eight more that go somewhere else. The first fight
 * has it in five, the last has it back to front and upside down, and at the end it is let come home. On the roads somebody
 * else is playing it: a whistle on the way up and the way down, pipes on the way across.
 *
 * So that it stays a tune, a place has one home note and never leaves it. What moves is the chord and the
 * mode underneath: major to minor and back, over the same home, so the same notes keep being looked at in
 * another light. The only degrees that move are ones no bell is hung on, so no bell is ever made a liar of.
 * And under every odd bar there is an even beat that doesn't stop.
 *
 * It is geometry as well. He counts one steady beat for each of his corners and you count four, over the same
 * stretch of time, so five is five against four, and seven, and eleven, and the two of you meet once each time round,
 * on the first. At home you meet on every one. And the tune is turned over in the middle fights, turned round in the
 * next two and both in the last, and the right way up at either end, like a square of card.
 *
 * Whatever is lighting up behind you, its pieces stand as high as the notes of the tune.
 * Where the ideas came from is in docs/MUSIC.md.
 */
import { bars, tune, type Zone } from "./notation";

const [D, E, F, G, A] = [2, 4, 5, 7, 9];

// Each of these is the one before it with one note let down, and that is always the next one round the circle of fifths.
const lydian = [0, 2, 4, 6, 7, 9, 11];
const ionian = [0, 2, 4, 5, 7, 9, 11];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const aeolian = [0, 2, 3, 5, 7, 8, 10];
const phrygian = [0, 1, 3, 5, 7, 8, 10];
// Those with something borrowed.
const mixolydianFlat6 = [0, 2, 4, 5, 7, 8, 10];
const harmonicMinor = [0, 2, 3, 5, 7, 8, 11];
// And those with a hole in them, where the note that says "home, and happy" would be. Whoever reaches for it gets its neighbour.
const hollow = [0, 2, 5, 5, 7, 9, 11];
const hollowLydian = [0, 2, 2, 6, 7, 9, 11];

const _ = null;
/** Eight notes. The rest are the same eight, turned over, turned round, and both, as you would turn a square of card. */
const THEME = [4, 7, 9, 8, 4, 7, 11, 9] as const;
const OVER = [11, 8, 6, 7, 11, 8, 4, 6] as const;
const ROUND = [9, 11, 7, 4, 8, 9, 7, 4] as const;
const BOTH = [9, 7, 11, 14, 10, 9, 11, 14] as const;
/** Root, third, fifth, and round again with a ninth in it. */
const PLAIN = [0, 2, 4, 7, 8, 9, 11, 14] as const;
// The rest have no two bells next door to each other, nor next door to what the tune in that place is fond of.
/** Bright: one, two, three, five. */
const CLEAR = [0, 1, 2, 4, 7, 8, 11, 14] as const;
/** For where the third can't make up its mind. There isn't one, only a fourth, and only low down. */
const OPEN = [0, 1, 3, 4, 7, 8, 11, 14] as const;
/** For where the third and the sixth are on the move: one, two, four, five. */
const BARE = [0, 1, 3, 4, 7, 10, 11, 14] as const;
/** For where the second goes as well. The third has stopped moving by then, so there is one of those, low down. */
const DARK = [0, 2, 3, 4, 7, 10, 11, 14] as const;
/** One, two, five and six: bright, and with a hole where the third would be. */
const HOLED = [0, 1, 4, 5, 7, 8, 11, 14] as const;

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
  empty: true,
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
        "8:10 ^7:2 5:4 4:4",
        "5:12 -:4 4:2 5:2",
        "4:6 7:6 9:4 8:4",
        "4:6 8:6 11:4 12:4",
        "/14:10 12:6 11:4",
        "11:6 8:10 -:4"
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, _],
      weave: [5, 3, _, 6, 4, _, 3],
      four: [0, 3, 1, 4],
      kit: ["k..g.k.gs.kg..gksg.g", "k.g..k..sgk..s.k.gsg"],
      fill: ["k..gs.kghhgmmgllk.ss", "kgshgkmgshgkmglks.s."],
    },
    {
      bars: bars(F, [1, lydian], [5, lydian], [6, mixolydian], [3, ionian], [1, lydian], [4, mixolydian], [3, ionian], [4, ionian, "hung"]),
      tune: tune(
        "8:2 9:2 /12:6 9:2 8:4 -:4",
        "9:2 8:2 7:6 5:2 4:4 -:4",
        "5:2 7:2 8:6 9:2 11:4 -:4",
        "/12:8 9:4 7:4 -:4",
        "8:2 9:2 /12:6 11:2 12:4 -:4",
        "12:6 11:6 8:4 -:4",
        "12:4 11:4 9:4 7:4 8:4",
        "8:12 -:8"
      ),
      tap: [0, 3, 1, _, 4, 3, 5, 1, _, 3],
      weave: [6, _, 4],
      four: [0, 4, 3, 5],
      kit: ["k.g.sk..g.k.s.gk.g.s", "k.g..k.sg.k..s.kg.os"],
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
      four: [0, 4, 3, 5],
      kit: ["b.d.ddb.d.r.b.d.ddb.d.r.b.d.dd", "b.d.ddb.r.d.b.db.d.ddb.r.d.b.d"],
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
      four: [0, 3, 1, 4],
      kit: ["k.g.ggs.g.k.k.gk.g.ggs.g.k.s.g", "k.g.ggs.g.k.b.d.ddk.s.g.k.s.go"],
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

/** What the drums do with seven: two bars of it, and your four fall half way along each. */
const SEVENS = {
  first: { kit: ["k..gs..k.gs.gg", "k.g..gsk.gs.g."], fill: ["k.hhs.mmk.llss", "kgshgkmglkgs.s"] },
  second: { kit: ["k.g.o.sk.g.sg.", "k..sg..k.sg.o."], fill: ["k.g.s.hhmmllss", "s.kgs.kgs.hmls"], ride: true },
  third: { kit: ["k.kgs.gk.gs.kg", "kg.sg.gkg.s.gs"], fill: ["k.gsk.hhk.mmls", "s.gs.gkhhmmlls"], ride: true },
};

/**
 * Seven: four and a bit less than four. The tune is upside down, falling a fourth where it used to climb one. There
 * are three sections, and each is the same shape as the one before with one more note let down.
 */
const TWO: Zone = {
  bpm: 152,
  groups: [4, 6, 4],
  foot: 4,
  alone: 2,
  riff: OVER,
  climb: BARE,
  lead: "guitar",
  waits: true,
  form: [
    {
      ...SEVENS.first,
      bars: bars(
        D,
        [0, mixolydian],
        [6, mixolydian],
        [3, mixolydian],
        [0, mixolydian],
        [0, mixolydian],
        [6, mixolydian],
        [4, mixolydian],
        [4, mixolydian, "hung"]
      ),
      tune: tune(
        "11:4 8:6 6:4",
        "7:8 4:2 6:4",
        "11:4 8:6 4:4",
        "6:4 7:6 -:4",
        "11:4 8:6 6:4",
        "7:4 8:2 10:4 8:4",
        "/11:6 12:4 11:4",
        "8:8 -:6"
      ),
      overheard: [2, 3, 6, 7],
      // Two bars of it: the second starts out the same and then goes over the top.
      tap: [0, 3, 1, 4, _, 3, 5, 0, 3, 6, 5, _, 4, 3],
      four: [0, 3, 0, 4],
      weave: [5, 3, _, 6],
    },
    {
      ...SEVENS.second,
      bars: bars(D, [2, dorian], [3, dorian], [0, dorian], [0, dorian], [2, dorian], [6, dorian], [1, dorian], [4, dorian, "hung"]),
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
      four: [0, 4, 1, 3],
      weave: [6, _, 5, 4, _],
    },
    {
      ...SEVENS.third,
      bars: bars(D, [5, aeolian], [6, aeolian], [0, aeolian], [2, aeolian], [5, aeolian], [3, aeolian], [6, aeolian], [4, aeolian]),
      tune: tune(
        "14:6 11:4 9:4",
        "10:6 8:4 -:4",
        "14:6 11:4 9:4",
        "/11:10 -:4",
        "14:4 15:2 16:4 14:4",
        "10:4 11:2 13:4 11:4",
        "10:4 9:2 8:4 6:4",
        "8:10 -:4"
      ),
      tap: [0, 3, 4, 1, 5, _, 3],
      four: [0, 3, 1, 5],
      weave: [5, 4, _, 6, _],
    },
  ],
};

/** The same room at night, the same tune with more room in it, and a harp. It starts where the other one had got to, and goes on down. */
const TWO_B: Zone = {
  ...TWO,
  climb: DARK,
  lead: "harp",
  form: [
    {
      ...TWO.form[0],
      bars: bars(D, [0, dorian], [3, dorian], [0, dorian], [6, dorian], [0, dorian], [3, dorian], [2, dorian], [4, dorian, "hung"]),
      tune: tune(
        "11:6 8:4 6:4",
        "7:10 -:4",
        "11:6 8:4 4:4",
        "6:6 8:4 -:4",
        "11:6 8:4 6:4",
        "7:4 9:2 10:4 12:4",
        "/14:6 11:4 9:4",
        "8:8 -:6"
      ),
      tap: [5, 3, 4, 1, _, 3, 0],
      weave: [6, 4, _],
    },
    {
      ...TWO.form[1],
      bars: bars(D, [5, aeolian], [2, aeolian], [6, aeolian], [0, aeolian], [5, aeolian], [3, aeolian], [6, aeolian], [4, aeolian]),
      tune: tune(
        "14:4 13:2 11:4 9:4",
        "11:6 9:4 -:4",
        "13:4 11:2 10:4 8:4",
        "9:6 7:4 -:4",
        "14:4 13:2 11:4 16:4",
        "15:4 14:2 11:4 10:4",
        "13:4 11:2 8:4 10:4",
        "9:4 8:6 -:4"
      ),
      tap: [0, 3, 5, _, 4, 1, 3],
      weave: [5, _, 6, 3, _],
    },
    {
      ...TWO.form[2],
      bars: bars(D, [1, phrygian], [0, phrygian], [6, phrygian], [0, phrygian], [1, phrygian], [2, phrygian], [6, phrygian], [0, phrygian]),
      tune: tune(
        "10:6 9:4 7:4",
        "11:10 -:4",
        "10:6 8:2 6:6",
        "7:8 4:2 -:4",
        "14:6 13:4 10:4",
        "11:4 13:2 14:4 16:4",
        "/17:6 16:4 13:4",
        "11:8 -:6"
      ),
      tap: [5, 4, 3, _, 1, 3, 0],
      weave: [6, _, 3, _],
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
      four: [0, 3, 1, 4],
      kit: ["k.g.s.gk.g.s.g", "k.g.s.gk.gs.go"],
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
      four: [0, 4, 3, 1],
      kit: ["k.s.k.sk.ks.sg", "k.s.g.sk.s.g.s"],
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

/** What the drums do with eleven: two bars of it, and yours are the halves of each, so that they say the same thing twice. */
const ELEVENS = {
  first: {
    kit: ["k..gs.g..g.k..gs.gk.g.", "k..gs.g.kg.k.sg.g.ks.g"],
    fill: ["k..gs.kghhgmmgllk.s.ss", "kgshgkmgshgkmglkgshmls"],
  },
  second: {
    kit: ["k.g.o.gs.g.k.g.o.gs.g.", "k..sg.k.sg.k..sg.k.sgg"],
    fill: ["k.g.s.g.hh.mm.ll.k.s.s", "s..s..k.s..s..k.shhmls"],
    ride: true,
  },
  last: {
    kit: ["k.kgs.kg.g.k.kgs.kgsg.", "k..gs.kgk.gk.sg.kgs.sg"],
    fill: ["k..gs.kghhgmmgllk.s.ss", "kgshgkmgshgkmglkgshmls"],
  },
};

/**
 * Eleven: four, four and three. He uses everything he can get hold of now, eleven notes of the twelve, and the one
 * that he hasn't got is the major third, here and in the next two. The tune is back to front. There is one chord
 * with no home in it, the square one, and it falls out into a plain bright chord that nobody was expecting.
 */
const THREE: Zone = {
  bpm: 154,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: ROUND,
  climb: DARK,
  lead: "guitar",
  waits: true,
  form: [
    {
      ...ELEVENS.first,
      bars: bars(
        E,
        [0, aeolian],
        [5, aeolian],
        [6, aeolian],
        [2, aeolian],
        [0, aeolian],
        [3, dorian],
        [5, aeolian],
        [4, harmonicMinor, "hung"]
      ),
      tune: tune(
        "9:6 11:4 7:4 4:8",
        "8:6 9:4 7:4 4:8",
        "8:4 10:6 8:4 6:4 -:4",
        "/11:12 9:4 -:6",
        "9:6 11:4 14:4 11:8",
        "12:6 11:4 10:4 7:8",
        "9:4 8:4 7:4 4:6 -:4",
        "8:14 -:8"
      ),
      tap: [0, 1, 3, 4, _, 3, 1, 5, 4, 3, 1],
      four: [0, 3, 0, 4],
      weave: [5, _, 3, 6],
    },
    {
      ...ELEVENS.second,
      bars: bars(
        E,
        [5, aeolian],
        [6, aeolian],
        [2, aeolian],
        [0, dorian, "dim"],
        [1, phrygian],
        [3, aeolian],
        [4, harmonicMinor],
        [0, aeolian]
      ),
      tune: tune(
        "7:4 9:2 11:6 9:6 -:4",
        "8:4 10:2 13:6 10:6 -:4",
        "/14:10 13:2 11:4 9:6",
        "9:4 12:4 14:10 -:4",
        "15:2 14:6 10:10 -:4",
        "10:4 9:4 7:4 10:6 -:4",
        "11:8 13:2 15:8 -:4",
        "/14:14 -:8"
      ),
      tap: [0, 3, 1, 4, 3, _, 5, 3, 1, _, 4],
      four: [0, 4, 1, 3],
      weave: [6, 4, _, 5, _, 3, _],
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

/** Back to front again, off the beat, and falling right to the floor. The square chord and then the three-cornered one. */
const THREE_B: Zone = {
  ...THREE,
  riff: [9, 11, 7, 4, 8, 9, 7, 0],
  form: [
    {
      ...ELEVENS.first,
      bars: bars(
        E,
        [5, aeolian],
        [2, aeolian],
        [3, aeolian],
        [6, harmonicMinor, "dim"],
        [2, aeolian],
        [6, aeolian],
        [3, dorian],
        [4, aeolian, "hung"]
      ),
      tune: tune(
        "-:2 9:2 11:4 7:4 4:6 -:4",
        "-:2 8:2 9:4 7:4 4:10",
        "-:2 9:2 11:4 14:4 13:10",
        "10:8 8:2 10:2 15:4 -:6",
        "-:2 11:2 9:4 11:4 14:6 -:4",
        "-:2 13:2 11:4 10:4 8:10",
        "-:2 9:2 8:4 7:4 4:4 7:2 4:4",
        "0:14 -:8"
      ),
      tap: [5, 4, 3, 1, _, 4, 3, 0, 1, 3, 4],
      four: [0, 4, 0, 3],
      weave: [3, 5, _, 6, _],
    },
    {
      ...ELEVENS.second,
      bars: bars(
        E,
        [3, dorian],
        [0, dorian],
        [0, dorian, "dim"],
        [1, phrygian],
        [2, harmonicMinor, "aug"],
        [5, aeolian],
        [3, aeolian],
        [4, harmonicMinor]
      ),
      tune: tune(
        "3:4 7:4 10:4 12:10",
        "11:4 9:2 7:6 4:6 -:4",
        "9:4 12:4 14:8 -:6",
        "10:4 7:4 10:8 -:6",
        "9:4 11:6 13:2 11:6 -:4",
        "/14:10 11:4 9:4 -:4",
        "7:2 8:2 9:4 /14:8 10:2 8:4",
        "11:4 8:4 4:6 -:8"
      ),
      tap: [4, 3, _, 1, 5, 3, 0, _, 4, 1, 3],
      four: [0, 3, 1, 5],
      weave: [6, _, 4],
    },
  ],
  calm: undefined,
};

/** Upside down and back to front, as fast as he can stand. He is as near to round as he will get, and nothing he plays has a home in it for long. */
const THREE_C: Zone = {
  ...THREE_B,
  bpm: 164,
  riff: BOTH,
  form: [
    {
      ...ELEVENS.last,
      bars: bars(
        E,
        [5, aeolian],
        [0, aeolian],
        [1, phrygian],
        [6, harmonicMinor, "dim"],
        [2, aeolian],
        [6, aeolian],
        [2, harmonicMinor, "aug"],
        [5, aeolian]
      ),
      tune: tune(
        "9:4 7:4 11:6 14:8",
        "10:4 9:4 11:6 9:4 -:4",
        "10:4 7:4 10:6 14:8",
        "10:4 8:4 10:6 15:4 -:4",
        "/14:6 11:4 9:4 11:8",
        "8:4 10:4 13:6 15:8",
        "11:4 9:4 11:8 13:2 -:4",
        "/14:8 11:4 9:6 -:4"
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, 3, _],
      four: [0, 4, 0, 5],
      weave: [5, 3, _, 6, 4],
    },
    {
      ...ELEVENS.second,
      bars: bars(
        E,
        [3, aeolian],
        [0, aeolian],
        [6, aeolian],
        [2, aeolian],
        [0, dorian, "dim"],
        [1, phrygian],
        [6, harmonicMinor, "dim"],
        [4, harmonicMinor, "hung"]
      ),
      tune: tune(
        "10:2 11:2 13:4 /14:10 -:4",
        "11:2 11:2 9:4 7:8 -:6",
        "8:2 10:2 13:4 15:10 -:4",
        "/16:6 14:2 11:8 -:6",
        "16:4 14:4 12:4 9:6 -:4",
        "10:4 7:4 10:4 /14:6 -:4",
        "15:4 17:4 15:10 -:4",
        "11:8 8:2 4:4 -:8"
      ),
      tap: [0, 3, 1, 5, 3, 4, 1, 3, _, 5, 4],
      four: [0, 3, 1, 4],
      weave: [6, _, 4],
    },
  ],
};

/**
 * Eleven, and the bass goes down the stairs, one to a bar, and there is a step missing. It is the brightest place there
 * is, all major and nothing to be afraid of, and the note that would say so isn't in it. The whistle touches it, once,
 * at the very top of the second half, on the way past.
 */
const DOWN: Zone = {
  bpm: 148,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: [11, 10, 8, 7, 11, 8, 7, 4],
  climb: HOLED,
  lead: "whistle",
  form: [
    {
      bars: bars(E, [0, hollow], [5, hollow], [4, hollow], [3, hollow], [0, hollow], [1, hollow], [3, hollow], [4, hollow, "hung"]),
      tune: tune(
        "^11:6 10:2 8:4 ~7:6 -:4",
        "^8:6 7:2 5:4 ~4:10",
        "8:4 10:2 8:2 11:4 ^4:6 -:4",
        "/7:10 5:2 4:6 -:4",
        "^11:4 15:4 11:2 10:2 ~8:10",
        "^10:4 12:4 10:2 8:2 ~8:10",
        "10:4 12:4 /14:8 -:6",
        "11:6 10:2 ~8:8 -:6"
      ),
      tap: [5, 4, 3, 1, _, 5, 4, 3, _, 1, 0],
      four: [0, 3, 1, 4],
      weave: [6, 4, 3],
      kit: ["b..dd.b.d.rb..dd.b.d.d", "b..dd.b.k..dr.b.k.dr.d"],
      fill: ["b..dd.b.hh.mm.ll.k.s.s", "b.d.b.d.hhmmll.kgsgs.s"],
    },
    {
      bars: bars(E, [3, hollow], [0, hollow], [1, hollowLydian], [4, hollow], [3, hollow], [4, ionian], [3, hollow], [4, hollow, "hung"]),
      tune: tune(
        "/14:8 12:2 11:6 ~10:6",
        "^11:8 8:4 7:2 4:4 -:4",
        "8:4 12:4 15:4 ~12:10",
        "/11:14 -:8",
        "/14:8 15:2 14:6 ^12:6",
        "11:4 14:4 /16:6 15:8",
        "14:6 12:2 10:4 ~8:6 -:4",
        "/8:14 -:8"
      ),
      tap: [0, 1, 3, 4, 5, _, 4, 3, 1, 3, _],
      four: [0, 4, 3, 5],
      weave: [5, _, 6, 4, _],
      kit: ["k..gs.g.g.sk..gs.g.s.g", "k..gs.g.k.g.s.gkk.s.og"],
      fill: ["k..gs.g.hhhmm.mll.k.ss", "s.s.k.s.s.k.hhmmllk.ss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(E, [3, hollow], [1, hollow], [5, hollow], [3, hollow]),
    tune: tune("/10:22", "8:12 4:10", "7:22", "10:12 8:10"),
    tap: [6, 5, 4, 3, 1, 0, 1, 3, 4, 5, 4],
    walk: [0, _, _, 1, _, _, 2, _, _, 3, _],
    kit: [],
  },
};

/** One guitar with the root and the fifth, and never the third, because that is somebody else's. */
const SQUARE = { tap: [0, 1, 2, 1, 0, 1, 2, 1], kit: ["k...k...k...k.g.", "k...k.g.k...k..g"] };

/**
 * Four. F, and nothing but F. Your four and his four are the same four, for the first time. Once round there is nothing
 * in it to say what sort of a place this is; and then he comes in with that, over yours, and it takes both of you.
 */
const HOME: Zone = {
  bpm: 100,
  groups: [4, 4, 4, 4],
  foot: 4,
  riff: [4, 7, 9, 8, 4, 7, 11, 14],
  climb: HOLED,
  lead: "organ",
  form: [
    { ...SQUARE, bars: bars(F, [0, hollow], [3, hollow], [4, hollow], [0, hollow]) },
    {
      ...SQUARE,
      bars: bars(F, [0, ionian], [5, ionian], [3, ionian], [0, ionian]),
      tune: tune("-:4 9:12", "-:4 7:8 8:4", "-:4 5:8 7:4", "-:4 9:12"),
    },
  ],
};

/** Everything that is played, by the place it is played in. */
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

/** A place, by its music. */
export type Mood = keyof typeof SCORE;

/**
 * What you say in each place, with bells and with everything else you do: its own turn of the theme, by hand, out of
 * notes that nothing there contradicts. Four that ask, and four that ask again. Wherever it is cut short it stops
 * somewhere other than home, because that is kept for the walk home.
 */
const SAID = {
  title: THEME,
  one: THEME,
  up: [4, 7, 11, 8, 4, 7, 11, 4],
  two: [11, 7, 3, 4, 11, 7, 1, 4],
  twoB: [11, 7, 3, 4, 11, 7, 2, 3],
  right: [4, 7, 8, 4, 2, 7, 11, 8],
  three: [10, 11, 7, 4, 7, 10, 3, 4],
  threeB: [10, 11, 7, 4, 7, 10, 2, 3],
  threeC: [10, 7, 14, 11, 7, 4, 10, 11],
  down: [14, 11, 8, 5, 11, 8, 4, 5],
  home: THEME,
} as const satisfies Record<Mood, readonly number[]>;

/** Note `k` of that, cut to `n`: how it begins, and how it ends. With more than eight, the end of the first half leads in. */
export function phrase(m: Mood, k: number, n: number): number {
  const said = SAID[m];
  if (n === 5) return said[k < 4 ? k : 6];
  if (n > 8) return said[k < n - 8 ? k + 12 - n : k + 8 - n];
  return said[k < 4 ? k : Math.max(4, k + 8 - n)];
}

/** The step of the mode that the `k`th bell of `n` rings on the walk home, where they only go up: from home to home. */
export const climb = (m: Mood, k: number, n: number): number => SCORE[m].climb[n < 2 ? 7 : Math.round((7 * Math.min(k, n - 1)) / (n - 1))];
