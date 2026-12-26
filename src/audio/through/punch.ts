/**
 * PUNCH. Long, short, short, long: he stamps his foot, and hops twice, and stamps the other. In B flat, low down, on the biggest bars of a
 * marimba; and behind the page a fat reed that thinks it's the bass.
 *
 * His tune is the first two notes of the theme with bites taken out of it: the low one twice, because it was good, and
 * a gap while he chews. He never gets to the end of the bar without a gulp. Each part of him that comes off, there is more missing:
 * bars where there is nobody but his stomach. And he doesn't come home the polite way. He falls on it from just above.
 */
import { tune, type Zone } from "../notation";
import { ground } from "./ground";
import { again, page, place, under } from "./turning";

const Bb = 10;
const _ = null;

const HUNGRY = ground(Bb, "0d 0d 3d 0d 0a 5a 1p 1p");
/** Two bites, a gap, a jump. And then he knocks, and waits to see if there is any more. */
const BITES = page(
  {
    press: [0, 0],
    bars: HUNGRY,
    bare: [7],
    tune: tune(
      "4:2 4:2 -:2 7:4 9:2 -:2 8:6",
      "7:2 7:2 -:2 4:4 6:2 -:2 4:4 -:2",
      "5:2 5:2 -:2 7:4 10:2 -:2 9:6",
      "9:4 7:2 4:4 2:2 -:2 0:4 -:2",
      "4:2 4:2 -:2 7:4 9:2 -:2 11:6",
      "12:2 12:2 -:2 9:4 11:2 -:2 9:6",
      "8:2 8:2 -:2 10:4 12:2 -:2 10:6",
      "8:2 -:4 8:2 -:2 8:2 -:8"
    ),
    tap: [0, _, 0, 1, 0, 3, 1, 0, _, 1],
    four: [0, 1, 0, 3],
    low: ["0.....0.1.2...0...1.", "0.....0.1.2...0.-.>."],
    kit: ["k.....s.g.k...s.g.gg", "k.....s.g.k.k.s...g."],
    fill: ["k.....s.g.k...h.m.ls", "k.....s.k.s...hhmmls"],
  },
  {
    tap: [0, 3, _, 0, 1, _, 0, 3, _, 1],
    kit: ["f.....p...f...p...q.", "f.....p...f.f.p...q."],
    fill: ["f.....p.q.f...p.p.pp"],
  }
);

/** Whatever that is, he'll have it. */
const GREEDY = page(
  {
    press: [0, 1],
    bars: ground(Bb, "5a 6a 0a 0a 5a 6a 3d 4h"),
    tune: tune(
      "9:2 9:2 7:2 9:4 11:4 9:6",
      "10:2 10:2 8:2 10:4 12:4 10:6",
      "11:6 9:4 7:4 4:6",
      "7:2 7:2 -:2 7:4 8:4 9:6",
      "9:2 9:2 7:2 9:4 12:4 11:6",
      "10:2 10:2 8:2 10:4 13:4 12:6",
      "/14:6 12:4 10:4 9:6",
      "8:6 8:4 6:4 -:6"
    ),
    tap: [0, 1, 0, 3, 1, 0, 4, 1, 3, _],
    weave: [5, _, 4],
    four: [0, 3, 1, 4],
    low: ["0.0.0.1...2...1.0.1.", "0.0.0.1...2...1.0.>."],
    kit: ["k.k.k.s..gk..gs..gk.", "k.k.k.s..gk..gs.s.g."],
    fill: ["k.k.k.s.hhm.mml.l.ss"],
  },
  {
    tap: [3, 1, 0, _, 1, 3, _, 0, 1, _],
    kit: ["f.f.f.p..qf..qp..qf.", "f.f.f.p..qf..qp.p.q."],
    fill: ["f.f.f.p.p.f.p.p.f.pp"],
  }
);

/** The bites again, on the other guitar, and what he leaves on his plate somebody lower down finishes. */
const LEFTOVERS = again(
  BITES,
  {
    bare: undefined,
    with: { front: { lead: "guitar", second: "wood", deep: false }, back: { lead: "cello", second: "reed", deep: false } },
    second: tune(
      "-:4 0:2 -:6 0:2 4:6",
      "-:4 2:2 -:6 2:2 -:4 0:2",
      "-:4 0:2 -:6 3:2 5:6",
      "-:12 0:2 -:4 0:2",
      "-:4 0:2 -:6 2:2 4:6",
      "-:4 2:2 -:6 5:2 2:6",
      "-:4 1:2 -:6 3:2 5:6",
      "5:2 -:4 3:2 -:2 1:2 -:2 5:2 3:2 1:2"
    ),
    low: ["0.....1.0.2...1...0.", "0...0.1.0.2...1...>."],
    kit: ["k..g..s.g.k.g.s.g.gg", "k..g..s.g.k.k.s.g.s."],
  },
  { tap: [1, _, 0, 3, _, 1, 0, _, 3, 1] }
);

/** Creeping up on something. It hasn't seen him. */
const TIPTOE = page(
  {
    press: [0, 0],
    bars: ground(Bb, "0p 1p 0p 1p 6a 5a 1p 1p"),
    bare: [7],
    tune: tune(
      "-:6 4:2 -:2 4:2 -:2 7:2 -:4",
      "-:6 5:2 -:2 5:2 -:2 8:2 -:4",
      "-:6 4:2 -:2 7:2 -:2 9:2 -:4",
      "-:6 5:2 -:2 8:2 -:2 10:2 -:4",
      "6:2 -:4 8:2 -:2 10:2 -:2 13:6",
      "12:6 9:4 7:4 5:6",
      "8:2 8:2 -:2 10:4 12:4 15:6",
      "15:2 -:18"
    ),
    second: tune("0:2 -:18", "1:2 -:18", "2:2 -:18", "3:2 -:18", "3:2 -:12 6:6", "5:6 2:4 0:4 -:6", "1:2 1:2 -:2 3:4 5:4 8:6", "8:2 -:18"),
    tap: [_, _, _, 1, _, _, _, 3, _, _],
    low: ["0.-...........0.-...", "0.-...........0.-.>."],
    kit: ["k.....r...r...k...r.", "k.....r...r...k.r.r."],
  },
  {
    tap: [_, _, _, 3, _, _, _, 1, _, _],
    kit: ["f.....q...q...f...q.", "f.....q...q...f.q.q."],
  }
);

/** Something has come off. Bite, and then nothing to bite: only what his stomach says about it. */
const HOLES = page(
  {
    press: [1, 1],
    bars: ground(Bb, "0d 0d 5a 5a 3d 3d 1p 1p"),
    bare: [1, 3, 5],
    tune: tune(
      "4:2 4:2 -:2 7:4 9:2 -:2 8:6",
      "-:20",
      "5:2 5:2 -:2 9:4 12:2 -:2 11:6",
      "-:20",
      "7:2 7:2 -:2 10:4 14:2 -:2 12:6",
      "-:20",
      "8:2 8:2 -:2 12:4 15:2 -:2 12:6",
      "15:4 -:2 12:4 10:4 8:6"
    ),
    second: tune(
      "-:20",
      "-:6 2:2 0:2 -:2 2:2 0:6",
      "-:20",
      "-:6 4:2 2:2 -:2 4:2 2:6",
      "-:20",
      "-:6 5:2 3:2 -:2 0:2 3:6",
      "1:6 -:4 1:4 5:6",
      "3:4 -:2 1:4 5:4 1:6"
    ),
    tap: [0, 1, _, 3, 0, _, 1, 0, 3, 1],
    four: [0, 1, 0, 3],
    low: ["0.0...0.1.2...0...>."],
    kit: ["k.k...s.gkk...s.gks."],
    fill: ["k.k.s.k.k.s.k.s.ssss"],
  },
  {
    tap: [3, _, 0, 1, _, 3, 0, _, 1, _],
    kit: ["f.f...p.qff...p.qfp."],
    fill: ["f.f.p.f.f.p.f.p.pppp"],
  }
);

/** Down the stairs with his mouth open. */
const GALLOP = page(
  {
    press: [1, 2],
    with: { front: { lead: "guitar", deep: false } },
    bars: ground(Bb, "0a 6a 5a 4h 0a 6a 5a 1p"),
    tune: tune(
      "14:6 11:4 9:4 11:6",
      "13:6 10:4 8:4 10:6",
      "12:6 9:4 7:4 9:6",
      "11:6 13:4 11:4 8:6",
      "14:6 11:4 9:4 /14:6",
      "15:6 13:4 10:4 13:6",
      "12:6 14:4 17:4 16:6",
      "15:6 12:4 10:4 -:6"
    ),
    tap: [0, 3, 4, 1, 3, 4, 0, 3, 4, 3],
    weave: [6, _, 5, 4, _, 3, _],
    four: [0, 3, 1, 5],
    low: ["0.0.1.0...2...1.0.1.", "0.0.1.0...2...1.0.>."],
    kit: ["k.g.k.s.g.k.g.s.gkk.", "k.g.k.s.g.k.k.s.g.s."],
    fill: ["k.gsk.hhs.mms.llk.ss"],
  },
  {
    tap: [4, 1, 0, 3, 1, 4, 3, 1, 0, 1],
    kit: ["b.d.b.p.d.b.d.p.dbb.", "b.d.b.p.d.b.b.p.d.p."],
    fill: ["b.d.b.pdb.p.b.p.bppp"],
  }
);

/** Bite, bite, swallow. */
const FEAST = page(
  {
    press: [2, 2],
    with: { front: { lead: "guitar", second: "wood", deep: false }, back: { deep: false } },
    bars: ground(Bb, "0d 0d 5a 5a 3d 3d 1p 1p"),
    tune: tune(
      "7:2 7:2 8:2 9:4 7:4 9:2 11:4",
      "9:2 9:2 8:2 7:4 8:4 4:6",
      "9:2 9:2 11:2 12:4 9:4 12:2 14:4",
      "12:2 12:2 11:2 9:4 11:4 7:6",
      "10:2 10:2 12:2 14:4 10:4 14:2 17:4",
      "16:2 16:2 14:2 12:4 14:4 10:6",
      "15:2 15:2 12:2 10:4 8:4 10:2 12:4",
      "15:2 15:2 -:2 15:2 15:2 -:2 15:2 -:6"
    ),
    second: tune(
      "0:6 -:4 0:4 4:6",
      "0:6 -:4 0:4 4:6",
      "2:6 -:4 2:4 5:6",
      "2:6 -:4 2:4 5:6",
      "3:6 -:4 3:4 7:6",
      "3:6 -:4 3:4 7:6",
      "1:6 -:4 1:4 5:6",
      "1:2 1:2 -:2 1:2 1:2 -:2 1:2 -:6"
    ),
    tap: [0, 1, 3, 0, 4, 1, 3, 0, 5, 3],
    weave: [6, 5, _, 4, _],
    four: [0, 3, 1, 5],
    low: ["0.0.2.0.0.1.0.2.0.1.", "0.0.2.0.0.1.0.2.1.>."],
    kit: ["k.k.k.s.gkk.k.s.gks.", "k.k.k.s.gkk.k.s.s.ss"],
    fill: ["k.k...k.k...k.hhmlss"],
  },
  {
    tap: [3, 0, 1, 4, 0, 3, 1, 5, 0, 3],
    kit: ["b.b.b.p.dbb.b.p.dbp.", "b.b.b.p.dbb.b.p.p.pp"],
    fill: ["b.b...b.b...b.b.pppp"],
  }
);

/** The bites once more, going like a train, with the big bars an octave under them saying the same. */
const SECONDS = again(BITES, {
  press: [2, 2],
  bare: undefined,
  with: { front: { lead: "guitar", second: "wood", deep: false }, back: { lead: "reed", deep: false } },
  second: under(BITES.tune!),
  tap: [0, 1, 0, 3, 0, 1, 4, 0, 3, 1],
  weave: [5, _, 6, _, 4],
  low: ["0.0.0.0.1.2.0.0.1.0.", "0.0.0.0.1.2.0.0.1.>."],
  kit: ["k.k.g.s.gkk.g.s.gkgg", "k.k.g.s.gkk.k.s.s.gg"],
});

export const PUNCH: Zone = place({
  bpm: 112,
  groups: [6, 4, 4, 6],
  foot: 4,
  riff: [4, 4, 7, 9, 8, 4, 7, 11],
  climb: [0, 2, 3, 4, 7, 9, 10, 11],
  alone: 1,
  sides: {
    front: { lead: "wood", second: "guitar", tap: "mute", chords: "strum", time: "hat", bright: 7500, deep: true, loud: 0.88 },
    back: { lead: "reed", second: "cello", tap: "harp", chords: "wheeze", time: "shaker", bright: 4600, deep: true },
  },
  form: [BITES, GREEDY, LEFTOVERS, TIPTOE, HOLES, GALLOP, FEAST, SECONDS],
});
