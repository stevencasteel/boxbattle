/**
 * BLOT. Twenty-six, with a fold down the middle of the bar and another down the middle of every eight. Each bar of the tune
 * opens like a moth: out to the tips of the wings, in to the body, and out again, and it is the same from either end.
 *
 * So is all of it. The first half of what it plays is the second half in a mirror: the last part first, and what was behind the page in
 * front. When it is hard pressed it plays its tune forwards and backwards at the same time.
 */
import { tune, type Zone } from "../notation";
import type { Bar } from "../harmony";
import { ground } from "./ground";
import { crab, folded, page, place, swapped } from "./turning";

const Db = 1;
const _ = null;
/** A bar of it, in sixteenths. */
const FOLD = 26;
/** Half of what goes under it; then the same back again. And two the same are one, twice as wide. */
const wings = (half: string): Bar[] => {
  const one = ground(Db, half);
  return [...one, ...[...one].reverse()];
};

const MOTH = page(
  {
    press: [0, 0],
    bars: wings("0a 5a 3a 6ho"),
    tune: folded(tune("9:4 11:6 4:6 11:6 9:4", "9:4 12:6 5:6 12:6 9:4", "10:4 12:6 3:6 12:6 10:4", "8:4 12:6 6:6 12:6 8:4"), FOLD),
    tap: [0, _, 1, 3, _, 4, 5, 4, _, 3, 1, _, 0],
    four: [0, 1, 1, 0],
    low: ["0...1.....2.....1.....0...", "0...1.....2.....1.....0.>."],
    kit: ["k...s..g..k..g..s.....k...", "k...s..g..k..g..s.....k.g."],
    fill: ["k...s..g..k..g..s.s.s.ssss"],
  },
  {
    tap: [5, _, 4, 3, _, 1, 0, 1, _, 3, 4, _, 5],
    kit: ["f...w.....f.....w.....f...", "f...w.....f..q..w.....f.q."],
    fill: ["f...w.....f.....w.w.w.p.p."],
  }
);

/** Two dogs, nose to nose. */
const DOGS = page(
  {
    press: [0, 1],
    bars: wings("6a 2a 5a 4h"),
    tune: folded(tune("10:4 8:6 10:6 13:6 10:4", "11:4 9:6 6:6 9:6 11:4", "12:4 9:6 7:6 9:4 7:2 5:4", "8:4 11:6 13:6 11:6 8:4"), FOLD),
    tap: [0, 1, 3, 4, 3, 1, 0, 1, 3, 4, 3, 1, 0],
    weave: [5, _, 4, _, 5],
    four: [0, 3, 3, 0],
    low: ["0...0.1...0.2.0.1.0...0...", "0...0.1...0.2.0.1.0...0.>."],
    kit: ["k..gs.g..gk.g.k.g..gs.g.k.", "k..gs.g..gk.g.k.g..gs.g.kg"],
    fill: ["k.hhh.mmm.lll.mmm.hhh.ssss"],
  },
  {
    tap: [4, 3, 1, 0, 1, 3, 4, 3, 1, 0, 1, 3, 4],
    kit: ["f..qw.q...f...f...q.w.q.f.", "f..qw.q...f...f...q.w.q.fq"],
    fill: ["f.p.p.w...f...w...p.p.pppp"],
  }
);

/** A stag. The antlers go up in the middle, and a step higher with every bar until the fold. */
const STAG = page(
  {
    press: [0, 2],
    with: { front: { lead: "guitar", second: "wood" }, back: { lead: "tube" } },
    bars: wings("5a 2a 3a 4h"),
    tune: folded(
      tune(
        "5:4 7:2 9:4 12:6 9:4 7:2 5:4",
        "6:4 9:2 11:4 13:6 11:4 9:2 6:4",
        "7:4 10:2 12:4 14:6 12:4 10:2 7:4",
        "8:4 11:2 13:4 15:6 13:4 11:2 8:4"
      ),
      FOLD
    ),
    tap: [0, 0, 1, 1, 3, 3, 4, 3, 3, 1, 1, 0, 0],
    four: [0, 4, 4, 0],
    low: ["0.....0.1...2...1.0.....0.", "0.....0.1...2...1.0.....>."],
    kit: ["k..g..s...k.g.k...s..g..k.", "k..g..s...k.g.k...s..g..kg"],
    fill: ["k.k.s.h.hhm.mmm.lll.s.ssss"],
  },
  {
    tap: [5, 5, 4, 4, 3, 3, 1, 3, 3, 4, 4, 5, 5],
    kit: ["f..q..p...f.q.f...p..q..f.", "f..q..p...f.q.f...p..q..fq"],
    fill: ["f.f.p.p.ppf.fff.ppp.p.pppp"],
  }
);

/** It opens, and shuts. */
const BREATH = page(
  {
    with: { front: { lead: "tine" }, back: { lead: "tube" } },
    press: [1, 1],
    bars: wings("0d 5a 3d 6ho"),
    tune: folded(tune("9:10 8:6 9:10", "9:10 7:6 9:10", "5:10 7:6 5:10", "6:10 8:6 6:10"), FOLD),
    tap: [0, _, _, 1, _, _, 3, _, _, 1, _, _, 0],
    low: ["0.........................", "0.......................>."],
    kit: ["k.........d.d.d.........k.", "b.........d.d.d.........b."],
    fill: ["b..d.b..d.b.b.b.d..b.d..ss"],
  },
  {
    tap: [5, _, _, 4, _, _, 3, _, _, 4, _, _, 5],
    kit: ["f.........................", "f.........q...q.........f."],
    fill: ["f.........p.p.p.....p.p.pp"],
  }
);

/** Wings, very fast. */
const FLUTTER = page(
  {
    press: [1, 2],
    bars: wings("0a 6a 5a 4h"),
    tune: folded(
      tune(
        "7:2 9:2 11:6 9:2 7:2 9:2 11:6 9:2 7:2",
        "6:2 8:2 10:6 8:2 6:2 8:2 10:6 8:2 6:2",
        "5:2 7:2 9:6 7:2 5:2 7:2 9:6 7:2 5:2",
        "11:2 8:2 6:6 8:2 11:2 8:2 6:6 8:2 11:2"
      ),
      FOLD
    ),
    tap: [0, 3, 1, 4, 3, 5, 6, 5, 3, 4, 1, 3, 0],
    weave: [5, _, _, 4],
    four: [0, 4, 4, 0],
    low: ["0.0.1.0.0.1.2.1.0.0.1.0.0.", "0.0.1.0.0.1.2.1.0.0.1.0.>."],
    kit: ["k.g.s.g.k.g.k.g.k.g.s.g.k.", "k.g.s.g.k.gkk.g.k.g.s.gsk."],
    fill: ["k.hhh.mmm.lll.mmm.hhh.ssss"],
  },
  {
    tap: [6, 5, 3, 4, 1, 3, 0, 3, 1, 4, 3, 5, 6],
    kit: ["b.d.p.d.b.d.b.d.b.d.p.d.b.", "b.d.p.d.b.dbb.d.b.d.p.dpb."],
    fill: ["b.p.p.b.p.p.b.p.p.b.p.pppp"],
  }
);

const HALF = tune(
  "11:4 14:6 11:6 9:6 7:4",
  "10:4 12:6 14:6 12:6 10:4",
  "12:4 14:6 12:6 9:6 7:4",
  "13:4 12:6 10:6 8:6 6:4",
  "8:4 10:6 12:6 10:4 8:2 6:4",
  "7:4 9:6 12:6 9:6 7:4",
  "7:4 5:6 3:6 5:6 7:4",
  "4:4 7:6 8:6 9:10"
);
/** Forwards and backwards at once. */
const SKULL = page(
  {
    press: [2, 2],
    bars: wings("0a 3a 5a 6ho"),
    tune: HALF,
    second: crab(HALF, FOLD),
    tap: [0, 1, 3, 4, 5, 4, 6, 4, 5, 4, 3, 1, 0],
    weave: [5, _, 6, _, 5, _, _],
    four: [0, 3, 3, 0],
    low: ["0.0.2.0.0.1.0.1.0.0.2.0.0.", "0.0.2.0.0.1.0.1.0.0.2.0.>."],
    kit: ["k.k.s.g.k.k.s.k.k.g.s.k.k.", "k.k.s.g.k.k.s.k.k.g.s.kss."],
    fill: ["k.hhh.mmm.lllsmmm.hhh.ssss"],
  },
  {
    tap: [6, 4, 5, 3, 1, 3, 0, 3, 1, 3, 5, 4, 6],
    kit: ["b.b.p.d.b.b.p.b.b.d.p.b.b.", "b.b.p.d.b.b.p.b.b.d.p.bpp."],
    fill: ["b.ppb.ppb.ppb.ppb.ppb.pppp"],
  }
);

export const BLOT: Zone = place({
  bpm: 164,
  groups: [4, 6, 6, 6, 4],
  foot: 4,
  riff: [9, 11, 4, 11, 9, 12, 5, 12],
  climb: [0, 1, 3, 4, 7, 8, 10, 14],
  alone: 2,
  sides: {
    front: { lead: "wood", second: "harp", tap: "harp", chords: "roll", time: "shaker", bright: 6500, loud: 0.9 },
    back: { lead: "cello", second: "tube", tap: "tine", chords: "choir", time: "brush", bright: 4800, loud: 0.8 },
  },
  form: [
    MOTH,
    DOGS,
    STAG,
    swapped(DOGS, { press: [0, 0], with: { front: { lead: "guitar" }, back: { lead: "reed" } } }),
    swapped(MOTH),
    FLUTTER,
    BREATH,
    SKULL,
    swapped(SKULL, { with: { front: { lead: "guitar", second: "wood" }, back: { lead: "tube", second: "cello" } } }),
  ],
});
