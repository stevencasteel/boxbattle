/**
 * THE SHEARS. Two, one, two, and very quick. Two voices with very good manners: one of them bows, all dots and a flourish, and
 * the other bows back. On the front they are a harpsichord and a harp, and behind the page a tube and a reed.
 *
 * When one of them has gone the other says its half and leaves the bar for the answer, and there isn't one; and after a
 * while it does the answers itself, lower down. When there is only one blade left to do everything it plays the tune and the back of
 * the tune at once.
 */
import { tune, type Zone } from "../notation";
import { ground } from "./ground";
import { again, echoed, over, page, place, turnsOf, under } from "./turning";

const Eb = 3;
const _ = null;

/** What one of the blades says and the other says back, for sixteen bars. */
const BLADES = tune(
  "11:3 12:1 14:2 ^16:4",
  "15:3 14:1 13:2 14:4",
  "12:3 13:1 14:2 ^17:4",
  "16:3 15:1 14:2 12:4",
  "13:3 14:1 15:2 ^17:4",
  "16:3 15:1 13:2 15:4",
  "13:3 14:1 16:2 ^18:4",
  "17:3 16:1 15:2 16:4",
  "19:3 18:1 16:2 14:4",
  "16:3 15:1 14:2 12:4",
  "17:3 16:1 14:2 12:4",
  "14:3 13:1 12:2 10:4",
  "15:3 14:1 13:2 11:4",
  "13:3 14:1 15:2 ^18:4",
  "16:3 15:1 14:2 11:4",
  "15:8 -:2"
);
const BLADE_CHORDS = ground(Eb, "0a 0a 3a 3a 6a 6a 2a 2a 5a 5a 3a 3a 4h 4h 0a 4h-");
/** The same from behind, which is what the other one of them sees. */
const BEHIND = over(BLADE_CHORDS, BLADES);
/** When they are fighting they don't stop on the doorstep. */
const PRESSING = ground(Eb, "0a 0a 3a 3a 6a 6a 2a 2a 5a 5a 3a 3a 4h 4h 5a 6a");
const PRESSED = [...BLADES.slice(0, 14), ...tune("16:3 15:1 14:2 12:4", "15:8 -:2")];

const BOW = page(
  {
    press: [0, 0],
    bars: BLADE_CHORDS,
    tune: turnsOf(BLADES, false),
    second: turnsOf(BLADES, true),
    tap: [0, _, 3, 1, _],
    four: [0, 3, 1, 4],
    low: ["0...2.1...", "0...1...>."],
    kit: ["k...s.k.g.", "k.g.s...gg"],
    fill: ["k.hhm.l.ss"],
  },
  { tap: [0, 3, _, 1, 4], kit: ["f...p.f.q.", "f.q.p...q."], fill: ["f.p.p.f.pp"] }
);

/** After you. No, after you. */
const AFTER_YOU = page(
  {
    press: [0, 2],
    bars: ground(Eb, "5a 6a 0a 0a 5a 6a 2a 2a 3a 3a 0a 0a 3a 3a 6a 2a"),
    tune: tune(
      "16:6 14:4",
      "17:6 15:4",
      "18:4 16:2 14:4",
      "-:10",
      "16:6 19:4",
      "17:6 20:4",
      "^18:10",
      "-:10",
      "17:4 14:2 17:4",
      "19:10",
      "18:4 14:2 18:4",
      "16:10",
      "17:4 16:2 14:4",
      "12:10",
      "13:4 15:2 17:4",
      "16:6 -:4"
    ),
    second: tune(
      "12:10",
      "13:10",
      "11:10",
      "14:4 11:2 9:4",
      "12:10",
      "13:10",
      "13:10",
      "16:4 13:2 11:4",
      "10:10",
      "12:4 10:2 12:4",
      "9:10",
      "11:4 9:2 11:4",
      "10:10",
      "10:4 12:2 14:4",
      "10:10",
      "-:4 11:2 13:4"
    ),
    tap: [0, 1, 3, 1, 4],
    weave: [5, _, 4, _, _, 3, _],
    four: [0, 4, 3, 1],
    low: ["0...1.0.1.", "0...2.1.>."],
    kit: ["k.g.s.k.gk", "k.g.s.g.s."],
    fill: ["k.shhmmlss"],
  },
  { tap: [4, _, 3, 1, 3], kit: ["f.q.p.f.qf", "f.q.p.q.p."], fill: ["f.ppf.ppf."] }
);

/** They change places. The one who answered goes first, and what it says is what you had been hearing through the page. */
const BOWED_TO = again(BOW, {
  tune: turnsOf(BEHIND, true),
  second: turnsOf(BEHIND, false),
  tap: [0, 3, 1, 4, 1],
  low: ["0.1.2.1.0.", "0.1.2...>."],
  kit: ["k..gs.k.gg", "k.g.s.kgs."],
});

const HAND_IN_HAND = tune(
  "16:4 15:2 16:4",
  "18:6 16:4",
  "19:4 18:2 16:4",
  "18:10",
  "16:4 15:2 16:4",
  "17:6 15:4",
  "16:4 14:2 12:4",
  "13:10",
  "14:4 15:2 17:4",
  "^17:6 15:4",
  "16:4 18:2 16:4",
  "16:10",
  "17:4 16:2 14:4",
  "16:4 14:2 12:4",
  "13:4 15:2 17:4",
  "15:6 -:4"
);
/** A turn round the room together, in the major, over one held note. They aren't looking at you at all. */
const MUSETTE = page(
  {
    press: [0, 1],
    with: { front: { chords: "roll", time: undefined } },
    bars: ground(Eb, "2a 2a 5a 2a 2a 6a 5a 2a 3a 6a 2a 0a 3a 5a 6a 6a"),
    tune: HAND_IN_HAND,
    second: under(HAND_IN_HAND, 2),
    tap: [0, _, 1, _, 1],
    low: ["0.........", "0...1....."],
    kit: ["k...d.d...", "k...d...d."],
    fill: ["k...s.hmls"],
  },
  { tap: [3, _, 1, _, 1], kit: ["f...q.q...", "f...q...q."], fill: ["f...p.p.pp"] }
);

/** One of them, and the bar where the other one was. */
const ALONE = page(
  {
    press: [1, 1],
    bars: ground(Eb, "0a 0a 3a 3a 6a 6a 2a 2a 5a 5a 3a 3a 1a 1a 6a 6a"),
    bare: [1, 3, 5, 7, 15],
    tune: tune(
      "11:3 12:1 14:2 ^16:4",
      "-:10",
      "12:3 13:1 14:2 ^17:4",
      "-:10",
      "13:3 14:1 15:2 ^17:4",
      "-:10",
      "13:3 14:1 16:2 ^18:4",
      "-:10",
      "19:3 18:1 16:2 14:4",
      "9:3 8:1 7:2 5:4",
      "17:3 16:1 14:2 12:4",
      "7:3 6:1 5:2 3:4",
      "15:3 14:1 12:2 10:4",
      "8:3 7:1 5:2 3:4",
      "13:3 14:1 15:2 ^17:4",
      "-:10"
    ),
    tap: [0, _, 3, _, 1],
    four: [0, 3, 1, 4],
    low: ["0...1....."],
    kit: ["k...s...g."],
    fill: ["k...s...g."],
  },
  { tap: [3, _, 1, _, 0], kit: ["f...p...q."], fill: ["f...p...q."] }
);

const RUNNING = tune(
  "14:2 16:2 18:2 16:2 14:2",
  "18:4 16:2 14:4",
  "13:2 15:2 17:2 15:2 13:2",
  "17:4 15:2 13:4",
  "12:2 14:2 16:2 14:2 12:2",
  "16:4 14:2 12:4",
  "11:2 13:2 15:2 13:2 11:2",
  "15:4 13:2 11:4",
  "16:2 18:2 16:2 14:2 11:2",
  "14:6 16:4",
  "15:2 17:2 15:2 13:2 10:2",
  "13:6 15:4",
  "14:2 16:2 14:2 12:2 9:2",
  "12:6 14:4",
  "13:2 15:2 17:2 15:2 13:2",
  "17:6 -:4"
);
/** Chasing. The other says it after, an octave down, and is always one bar behind. */
const CHASE = page(
  {
    press: [1, 2],
    bars: ground(Eb, "0a 0a 6a 6a 5a 5a 4h 4h 0a 0a 6a 6a 5a 5a 6a 6a"),
    tune: RUNNING,
    second: echoed(RUNNING),
    tap: [0, 3, 1, 4, 3],
    weave: [5, _, 4, 6, _, 3, _],
    four: [0, 3, 1, 5],
    low: ["0.0.1.2.1.", "0.0.2.1.>."],
    kit: ["k.gks.k.gk", "k.gks.g.s."],
    fill: ["k.shhmmlss", "s.ks.ks.ss"],
  },
  { tap: [4, 1, 3, 0, 3], kit: ["b.dbp.b.db", "b.dbp.d.p."], fill: ["b.pbp.bppp"] }
);

/** Both at once. */
const CROSSED = page(
  {
    press: [2, 2],
    bars: PRESSING,
    tune: PRESSED,
    second: over(PRESSING, PRESSED),
    tap: [0, 4, 3, 1, 5],
    weave: [6, _, 5, _, 4, _, 3],
    four: [0, 3, 1, 5],
    low: ["0.0.1.0.2.", "0.0.2.1.>."],
    kit: ["k.k.s.kkg.", "k.k.s.g.ss"],
    fill: ["k.shhmmlss", "s.ks.kssss"],
  },
  { second: PRESSED, tap: [5, 1, 3, 4, 0], kit: ["b.b.p.bbd.", "b.b.p.d.pp"], fill: ["b.pbp.pppp"] }
);

/** And uncrossed: the back of it leads, and the front comes after, underneath, over half as many drums. */
const UNCROSSED = again(
  CROSSED,
  {
    tune: over(PRESSING, PRESSED),
    second: echoed(PRESSED),
    tap: [0, 1, 3, 4, 3],
    low: ["0...0.0.1.", "0...0.2.>."],
    kit: ["k.....k.g.", "s...g.k.gg"],
  },
  { kit: ["b.....b.d.", "p...d.b.dd"] }
);

export const SHEARS: Zone = place({
  bpm: 138,
  groups: [4, 2, 4],
  foot: 4,
  riff: [11, 12, 14, 16, 15, 14, 13, 14],
  climb: [0, 1, 3, 4, 8, 10, 11, 14],
  alone: 4,
  sides: {
    front: { lead: "quill", second: "harp", tap: "mute", chords: "roll", time: "hat", bright: 8000, loud: 0.98 },
    back: { lead: "tube", second: "reed", tap: "harp", chords: "pizz", time: "shaker", bright: 6800, loud: 0.76 },
  },
  form: [BOW, AFTER_YOU, BOWED_TO, MUSETTE, ALONE, CHASE, CROSSED, UNCROSSED],
});
