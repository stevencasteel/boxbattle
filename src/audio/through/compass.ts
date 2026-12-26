/**
 * COMPASS. Three in a bar, and very sure of herself. One foot is always in the same place: her tune keeps coming back to the note
 * it is standing on, and what swings round it goes farther every time. Then she holds a pose, so that you can look at it.
 *
 * Her chords go round the circle by fourths and don't stop when they get home. They go past, so that every part of her music starts one
 * chord farther round than the one before it did. When she is hard pressed she pulls her arms in, as a skater does: the same
 * circle in half as many bars. In the middle, where she thinks a great deal of herself, it is in the major.
 */
import { tune, type Note, type Zone } from "../notation";
import type { Bar } from "../harmony";
import { ground } from "./ground";
import { again, page, place } from "./turning";

const Ab = 8;
const _ = null;

/** The foot on the root, and the other leg out to the fifth, the third, and the fifth again. For going under something. */
const planted = (chords: readonly Bar[]): Note[][] =>
  chords.map(({ on }) => [0, 4, 0, 2, 0, 4].map((d, i) => ({ at: i * 2, len: 2, step: on + d, turn: "" })));

const PIVOT = page(
  {
    press: [0, 0],
    bars: ground(Ab, "0a 0a 3a 3a 6a 6a 2a 2a 5a 5a 1a 1a 4h 4h 0a 0a"),
    tune: tune(
      "7:4 11:2 7:2 9:2 7:2",
      "14:6 13:2 11:4",
      "7:4 12:2 7:2 10:2 7:2",
      "14:6 13:2 12:4",
      "8:4 13:2 8:2 10:2 8:2",
      "15:6 14:2 13:4",
      "9:4 13:2 9:2 11:2 9:2",
      "~16:12",
      "9:4 14:2 9:2 12:2 9:2",
      "16:6 15:2 14:4",
      "8:4 12:2 8:2 10:2 8:2",
      "15:6 14:2 12:4",
      "8:4 13:2 8:2 11:2 8:2",
      "^15:6 14:2 13:4",
      "14:4 11:4 9:4",
      "9:8 -:4"
    ),
    tap: [0, _, 3, 4, 3, 4],
    four: [0, 3, 1, 4],
    low: ["0...1...1...", "2...1...>..."],
    kit: ["k...g.s.g.s.", "k...g.s.g.gg"],
    fill: ["k..gs.s.hmls"],
  },
  { tap: [0, _, 4, 3, 4, 3], kit: ["f...w...w...", "f...w...w.q."], fill: ["f...w.w.p.pp"] }
);

/** Two against three: one leg, and then the other. */
const STRIDE = page(
  {
    press: [0, 1],
    bars: ground(Ab, "3a 3a 6a 6a 2a 2a 5a 5a 1a 1a 4h 4h 0a 0a 3a 3a"),
    tune: tune(
      "12:6 10:6",
      "10:6 14:6",
      "13:6 10:6",
      "8:6 13:6",
      "11:6 9:6",
      "11:6 13:6",
      "16:6 14:6",
      "12:6 14:6",
      "15:6 12:6",
      "10:6 12:6",
      "11:6 13:6",
      "15:6 13:6",
      "~14:12",
      "11:6 9:6",
      "10:12",
      "12:8 -:4"
    ),
    tap: [0, 1, 3, 0, 4, 3],
    weave: [5, _, 4, _],
    four: [0, 4, 3, 1],
    low: ["0.....1.....", "2.....1...>."],
    kit: ["k.g.gks.g.g.", "k.g.gks.g.s."],
    fill: ["k.g.hhm.l.ss"],
  },
  { tap: [4, 3, 1, 4, 3, 1], kit: ["f.q.w.f.q.w.", "f.q.w.f.w.p."], fill: ["f.w.p.f.p.pp"] }
);

/** Oh, she is good. */
const GLORY = page(
  {
    press: [0, 2],
    bars: ground(Ab, "0i 0i 4i 4i 5i 5i 2i 2i 3i 3i 0i 0i 1i 1i 4i 4i-"),
    tune: tune(
      "7:4 9:4 11:4",
      "14:12",
      "15:4 13:4 11:4",
      "~13:12",
      "12:4 14:4 16:4",
      "14:12",
      "13:4 11:4 9:4",
      "~11:12",
      "10:4 12:4 14:4",
      "/17:12",
      "16:4 14:4 11:4",
      "~14:12",
      "15:4 12:4 10:4",
      "12:12",
      "11:4 13:4 15:4",
      "15:8 -:4"
    ),
    second: tune(
      "-:12",
      "-:4 9:4 11:4",
      "8:12",
      "-:4 8:4 11:4",
      "9:12",
      "-:4 9:4 12:4",
      "6:12",
      "-:4 6:4 9:4",
      "7:12",
      "-:4 12:4 14:4",
      "9:12",
      "-:4 11:4 9:4",
      "8:12",
      "-:4 10:4 8:4",
      "8:12",
      "-:12"
    ),
    tap: [0, 3, 4, 5, 4, 3],
    four: [0, 3, 1, 5],
    low: ["0...1...2...", "1...2...>..."],
    kit: ["k...s.g.s.g.", "k...s.g.s.gg"],
    fill: ["k.g.s.hhmmls"],
  },
  { tap: [5, 4, 3, 1, 3, 4], kit: ["b...w.d.w.d.", "b...w.d.w.dd"], fill: ["b.d.w.p.p.pp"] }
);

const DISTANT = ground(Ab, "6a 6a 2a 2a 5a 5a 1a 1a 4h 4h 0a 0a 3a 3a 6a 6a");
/** The turning goes underneath, and over it there is one long line, drawn without lifting the pencil. */
const LONG_LINE = page(
  {
    press: [0, 0],
    with: { front: { lead: "harp", second: "guitar" }, back: { second: "tine" } },
    bars: DISTANT,
    tune: tune(
      "13:12",
      "10:8 8:4",
      "9:12",
      "13:8 11:4",
      "12:12",
      "16:8 14:4",
      "15:12",
      "12:8 10:4",
      "11:12",
      "15:8 13:4",
      "14:12",
      "16:8 14:4",
      "17:12",
      "14:8 12:4",
      "13:8 10:4",
      "13:8 -:4"
    ),
    second: planted(DISTANT),
    tap: [_, 3, _, 1, _, 4],
    low: ["0...........", "0.........>."],
    kit: ["k...r...r...", "k...r...r.g."],
    fill: ["k.k.s.s.s.ss"],
  },
  { tap: [_, 1, _, 4, _, 3], kit: ["f...q...q...", "f...q...q.q."], fill: ["f.f.p.p.p.pp"] }
);

/** One leg planted. She is looking at you along the other. */
const POISE = page(
  {
    press: [1, 1],
    bars: ground(Ab, "0a 0a 0a 0a 5a 5a 3a 3a 5a 5a 3a 3a 4h 4h 4h 4h"),
    tune: tune(
      "-:4 4:4 4:4",
      "9:12",
      "-:4 4:4 4:4",
      "11:12",
      "-:4 7:4 7:4",
      "12:12",
      "-:4 7:4 7:4",
      "14:12",
      "-:4 9:4 9:4",
      "14:12",
      "-:4 10:4 10:4",
      "14:12",
      "-:4 11:4 11:4",
      "15:12",
      "13:12",
      "15:8 -:4"
    ),
    tap: [_, _, 1, _, 1, _],
    low: ["0...-.......", "0...-.......", "0...-.......", "0...-...0.0."],
    kit: ["k...........", "k.......r.r."],
    fill: ["k.s.s.s.ssss"],
  },
  { tap: [_, _, 3, _, 3, _], kit: ["f...........", "f.......q.q."], fill: ["f.p.p.p.pppp"] }
);

/** Arms in. Twice round, a bar to a chord. */
const SPIN = page(
  {
    press: [1, 2],
    bars: ground(Ab, "0a 3a 6a 2a 5a 1a 4h 0a 3a 6a 2a 5a 1a 4h 0a 3a"),
    tune: tune(
      "14:2 16:2 14:2 11:2 9:2 11:2",
      "12:2 14:2 12:2 10:2 7:2 10:2",
      "13:2 15:2 13:2 10:2 8:2 10:2",
      "11:2 13:2 11:2 9:2 6:2 9:2",
      "12:2 14:2 12:2 9:2 7:2 9:2",
      "10:2 12:2 10:2 8:2 5:2 8:2",
      "11:2 13:2 11:2 8:2 6:2 8:2",
      "9:4 11:4 14:4",
      "17:2 14:2 17:2 14:2 12:2 14:2",
      "15:2 17:2 15:2 13:2 10:2 13:2",
      "16:2 13:2 16:2 13:2 11:2 13:2",
      "14:2 16:2 14:2 12:2 9:2 12:2",
      "15:2 12:2 15:2 12:2 10:2 12:2",
      "13:2 15:2 13:2 11:2 8:2 11:2",
      "14:4 11:4 9:4",
      "10:8 -:4"
    ),
    tap: [0, 3, 1, 4, 3, 5],
    weave: [6, _, 5, 4, _],
    four: [0, 3, 1, 5],
    low: ["0...1.0.1.>."],
    kit: ["k.g.s.k.s.gk", "k.g.s.k.s.gs"],
    fill: ["k.shhhmmmlss"],
  },
  { tap: [5, 1, 4, 3, 0, 3], kit: ["b.d.w.b.p.db", "b.d.w.b.p.dp"], fill: ["b.pbbpbbpppp"] }
);

/** The foot, and the leg out as far as it goes; and then four wide turns become eight tight ones. */
const WHIRL = page(
  {
    press: [2, 2],
    bars: ground(Ab, "0a 0a 3a 3a 6a 6a 2a 2a 5a 1a 4h 0a 3a 6a 1a 4h"),
    tune: tune(
      "7:2 11:2 7:2 14:2 7:2 11:2",
      "16:8 14:4",
      "7:2 12:2 7:2 14:2 7:2 12:2",
      "17:8 14:4",
      "8:2 13:2 8:2 15:2 8:2 13:2",
      "17:8 15:4",
      "9:2 13:2 9:2 16:2 9:2 13:2",
      "18:8 16:4",
      "16:4 14:4 12:4",
      "15:4 12:4 10:4",
      "13:4 11:4 8:4",
      "14:4 11:4 9:4",
      "12:4 14:4 17:4",
      "13:4 15:4 17:4",
      "15:6 12:2 10:4",
      "^13:8 -:4"
    ),
    second: tune(
      "4:12",
      "7:12",
      "3:12",
      "7:12",
      "3:12",
      "8:12",
      "4:12",
      "6:12",
      "5:12",
      "3:12",
      "4:12",
      "2:12",
      "3:12",
      "6:12",
      "5:12",
      "4:8 -:4"
    ),
    tap: [0, 3, 1, 4, 3, 5],
    weave: [6, _, 5, 4, _],
    four: [0, 3, 1, 5],
    low: ["0.0.1.0.2.1.", "0.0.2.1.0.>."],
    kit: ["k.g.s.k.s.gk", "k.g.s.k.s.gs"],
    fill: ["k.shhhmmmlss"],
  },
  { tap: [5, 1, 4, 3, 0, 3], kit: ["b.d.w.b.p.db", "b.d.w.b.p.dp"], fill: ["b.pbbpbbpppp"] }
);

/** How she came in, with nothing held back and somebody turning under it the whole way. */
const ENCORE = again(
  PIVOT,
  {
    press: [2, 2],
    second: planted(PIVOT.bars),
    tap: [0, 4, 3, 5, 3, 4],
    weave: [5, _, 6, _, 4],
    low: ["0...1.0.2...", "0...1.0.>..."],
    kit: ["k.k.s.g.s.gg", "k.k.s.g.s.ks"],
    fill: ["k.shhhmmmlss"],
  },
  { kit: ["b.b.w.d.p.d.", "b.b.w.d.p.dp"], fill: ["b.pbbpbbpppp"] }
);

export const COMPASS: Zone = place({
  bpm: 184,
  groups: [4, 4, 4],
  foot: 4,
  riff: [7, 11, 7, 9, 7, 14, 13, 11],
  climb: [0, 1, 3, 4, 7, 8, 11, 14],
  alone: 2,
  sides: {
    front: { lead: "guitar", second: "harp", tap: "harp", chords: "strum", time: "hat", bright: 9000, loud: 0.88 },
    back: { lead: "saw", second: "cello", tap: "tine", chords: "bows", time: "brush", bright: 6500, loud: 0.69 },
  },
  form: [PIVOT, STRIDE, GLORY, LONG_LINE, POISE, SPIN, WHIRL, ENCORE],
});
