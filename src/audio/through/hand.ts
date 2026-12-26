/**
 * THE HAND. Five slow beats, one to a finger, and nobody in the band has to hurry any more, because this is who made them.
 *
 * It begins with two notes, the first two there ever were, and a great deal of room. Each time it speaks it has found another finger. The
 * chords go up by thirds, so that there is always something under your feet from the one before, and it is nearly a minute before
 * anything has been heard twice. It gets no faster. There is more and more of it, and then, when it opens, there is hardly
 * any: the theme the right way up, in the major, and it is allowed to come home. For once both sides of the page say the same thing.
 */
import { tune, type Zone } from "../notation";
import { ground } from "./ground";
import { again, page, place, under } from "./turning";

const B = 11;
const _ = null;

const FINDING = page(
  {
    press: [0, 0],
    bars: ground(B, "0a 2a 4a 6a 1a 3a 5a 0a 0a 2a 4a 6a 1a 3a 5a 6a"),
    tune: tune(
      "4:4 7:16",
      "-:20",
      "4:4 8:4 11:12",
      "10:12 -:8",
      "5:4 8:4 10:4 12:8",
      "14:12 12:8",
      "7:4 9:4 12:4 11:4 9:4",
      "9:16 -:4",
      "4:4 7:4 9:4 8:4 7:4",
      "11:12 9:8",
      "8:4 11:4 13:4 11:4 8:4",
      "13:12 10:8",
      "12:4 10:4 8:4 10:4 12:4",
      "14:8 12:4 10:8",
      "9:4 12:4 14:4 12:4 14:4",
      "15:12 13:8"
    ),
    // Somebody a long way under it, who has only got one finger and is in no hurry about it.
    second: tune(
      "-:20",
      "-:20",
      "-:20",
      "-:20",
      "-:20",
      "-:20",
      "-:20",
      "2:20",
      "4:20",
      "6:20",
      "4:12 6:8",
      "6:20",
      "5:12 3:8",
      "7:20",
      "7:12 5:8",
      "8:20"
    ),
    tap: [0, _, 1, _, 3, _, 4, _, 3, 1],
    four: [0, 3, 1, 4],
    low: ["0...................", "0.................>."],
    kit: [
      "B...................",
      "B...............d...",
      "B...........b.......",
      "B...........b...d.d.",
      "B.......d...b.......",
      "B.......d...b.....d.",
      "B.......d...b.....d.",
      "B.......d...b...d.d.",
      "B...d...b...d...b...",
      "B...d...b...d...b.d.",
      "B...d...b...d...b...",
      "B...d...b...d...b.d.",
      "B...s...b...s...b...",
      "B...s...b...s...b.g.",
      "B...s...b.g.s...b.g.",
      "B...s...b.g.s...b.gg",
    ],
    fill: ["B...h.h.m...m.l.l.ss"],
  },
  { tap: [4, _, 3, _, 1, _, 3, _, 5, _], kit: ["B...........f.......", "B...........f...q.q."], fill: ["B.......f...f...f.f."] }
);

/** One finger after another. */
const COUNTING = page(
  {
    with: { front: { lead: "guitar", second: "harp" } },
    press: [0, 1],
    bars: ground(B, "5a 6a 0a 0a 3a 0a 4h 4h"),
    tune: tune(
      "12:4 11:4 9:4 8:4 7:4",
      "13:4 11:4 10:4 8:4 6:4",
      "11:4 9:4 8:4 7:4 4:4",
      "7:12 -:8",
      "10:4 12:4 14:4 12:4 10:4",
      "9:4 11:4 14:4 11:4 9:4",
      "8:4 11:4 13:4 11:4 8:4",
      "6:12 -:8"
    ),
    tap: [0, 3, _, 4, _, 3, _, 1, _, 3],
    low: ["0.......1...2.......", "0.......1...2.....>."],
    kit: ["B...d...b...d...b...", "B...d...b...d...b.d."],
    fill: ["B...h.h.m...m.l.l.l."],
  },
  { tap: [5, _, 4, _, 3, _, 1, _, 0, _], kit: ["B...f...f...f...f...", "B...f...f...f...f.q."], fill: ["B...f...f.f.f.f.ffff"] }
);

/** Two of them. */
const BOTH = page(
  {
    press: [1, 2],
    with: { front: { lead: "guitar", second: "harp" }, back: { lead: "horn", second: "cello" } },
    bars: ground(B, "0a 6a 5a 4h 0a 3a 5a 6a"),
    tune: tune("14:12 11:8", "13:12 10:8", "12:12 9:8", "11:12 13:8", "14:8 11:4 9:8", "12:12 14:8", "14:12 12:8", "13:12 10:8"),
    second: tune(
      "7:4 8:4 9:4 8:4 7:4",
      "6:4 8:4 10:4 8:4 6:4",
      "5:4 7:4 9:4 7:4 5:4",
      "6:4 8:4 11:4 8:4 6:4",
      "7:4 8:4 9:4 11:4 9:4",
      "7:4 10:4 12:4 10:4 7:4",
      "9:4 7:4 5:4 7:4 9:4",
      "8:4 6:4 3:4 6:4 8:4"
    ),
    tap: [0, 1, 3, 4, 5, 4, 3, 1, 4, 3],
    four: [0, 3, 1, 4],
    low: ["0...0...1...2...1...", "0...0...1...2...>..."],
    kit: ["B...s..gb.g.s...b.g.", "B...s..gb.g.s..gb.s."],
    fill: ["B...hhh.mmm.lll.s.ss"],
  },
  {
    tap: [5, 4, 3, 1, 0, 1, 3, 4, 1, 3],
    kit: ["B...p...f.q.p...f.q.", "B...p...f.q.p..qf.p."],
    fill: ["B...ppp.fff.ppp.p.pp"],
  }
);

/** It smooths the page flat, from the bottom edge to the top. */
const SMOOTHING = page(
  {
    press: [1, 1],
    bars: ground(B, "0a 5a 3a 1a 2a 4a 6a 3a"),
    tune: tune("7:20", "9:20", "10:20", "8:20", "9:20", "11:20", "13:20", "14:12 12:8"),
    second: tune("-:20", "-:12 5:8", "-:20", "-:12 5:8", "-:20", "-:12 8:8", "-:20", "10:20"),
    tap: [0, _, _, _, 1, _, _, _, 3, _],
    low: ["0...................", "0.................>."],
    kit: ["B...................", "B...............d.d."],
    fill: ["B...h...m...l...s.ss"],
  },
  { tap: [3, _, _, _, 4, _, _, _, 1, _], kit: ["B...................", "B...............q.q."], fill: ["B...f...f...f...p.pp"] }
);

/** Everything it has. */
const ALL_OF_IT = page(
  {
    press: [2, 2],
    with: { front: { lead: "guitar", second: "harp" }, back: { lead: "horn", second: "cello" } },
    bars: ground(B, "5a 6a 0a 2a 5a 6a 4h 4h"),
    tune: tune(
      "9:4 12:4 14:12",
      "10:4 13:4 15:12",
      "14:4 11:4 9:4 11:8",
      "13:12 11:8",
      "12:4 14:4 12:4 9:4 7:4",
      "13:4 15:4 13:4 10:4 8:4",
      "11:4 13:4 15:12",
      "13:12 -:8"
    ),
    second: tune(
      "5:12 7:8",
      "6:12 8:8",
      "7:4 9:4 11:4 9:8",
      "9:4 6:4 4:4 6:4 9:4",
      "5:12 9:8",
      "6:12 10:8",
      "8:12 6:8",
      "6:4 8:4 11:4 -:8"
    ),
    tap: [0, 3, 1, 4, 3, 5, 4, 3, 1, 3],
    weave: [6, _, 5, _, 4, _, _],
    four: [0, 3, 1, 5],
    low: ["0.0.0...1...2.1.0.1.", "0.0.0...1...2.1.0.>."],
    kit: ["B.k.s..gk.k.s.g.k.s.", "B.k.s..gk.k.s.g.s.ss"],
    fill: ["B.k.hhh.mmm.lll.ssss"],
  },
  {
    tap: [5, 3, 4, 1, 3, 0, 1, 3, 4, 3],
    kit: ["B.f.p..qf.f.p.q.f.p.", "B.f.p..qf.f.p.q.p.pp"],
    fill: ["B.f.ppp.fff.ppp.pppp"],
  }
);

/** What it was looking for at the beginning, with every finger on it, and the ground going up the same stairs. */
const FOUND = again(ALL_OF_IT, {
  bars: ground(B, "0a 2a 4a 6a 1a 3a 5a 6a"),
  tune: tune(
    "4:8 7:4 9:8",
    "11:12 9:8",
    "11:4 13:4 15:12",
    "13:4 15:4 13:12",
    "12:4 10:4 8:4 10:4 12:4",
    "14:12 12:8",
    "16:8 14:4 12:8",
    "15:12 13:8"
  ),
  second: tune("0:12 2:8", "2:12 4:8", "4:12 6:8", "6:12 8:8", "5:12 3:8", "7:12 5:8", "9:12 7:8", "8:12 6:8"),
  tap: [0, 1, 3, 4, 3, 1, 3, 4, 5, 4],
  weave: [5, _, _, 6, _, _],
});

const THEME = tune("4:8 7:4 9:8", "9:8 7:4 5:8", "10:8 9:4 7:8", "8:20", "4:8 7:4 11:8", "12:8 10:4 7:8", "8:8 9:4 8:8", "7:20");
/**
 * And it opens. It is the two who were at the bottom of the box, when you first landed there. The back isn't the front turned
 * over any more: it is the same tune, an octave down, and wherever you are when it gets home, so are you.
 */
const OPEN = page(
  {
    press: [3, 3],
    with: { front: { lead: "tine", chords: "roll" }, back: { lead: "cello", tap: "harp", chords: "bows" } },
    bars: ground(B, "0i 5i 3i 4i 0i 3i 4i- 0i"),
    tune: THEME,
    tap: [0, _, 1, _, 3, _, 4, _, 3, _],
    low: ["0...................", "0.................>."],
    kit: [],
  },
  // The cello is an octave down as it is.
  { tune: THEME, tap: [4, _, 3, _, 1, _, 3, _, 1, _], kit: [] }
);
/** And if you go on standing there, a third voice, going up as the tune comes down. */
const STILL_OPEN = again(
  OPEN,
  {
    with: { front: { lead: "harp", second: "tine", chords: "roll" }, back: { lead: "reed", second: "cello", tap: "harp", chords: "bows" } },
    second: tune("9:20", "12:20", "12:12 10:8", "11:20", "9:12 7:8", "7:12 10:8", "11:12 10:8", "9:20"),
  },
  { tune: under(THEME), second: tune("2:20", "5:20", "5:12 3:8", "6:20", "2:20", "5:20", "4:20", "2:20") }
);

export const HAND: Zone = place({
  bpm: 84,
  groups: [4, 4, 4, 4, 4],
  foot: 4,
  riff: [4, 7, 4, 8, 11, 10, 12, 14],
  climb: [0, 1, 3, 4, 7, 8, 10, 11],
  alone: 2,
  sides: {
    front: { lead: "harp", second: "guitar", tap: "harp", chords: "strum", time: "ride", bright: 7000, loud: 1.25 },
    back: { lead: "cello", second: "horn", tap: "tine", chords: "choir", bright: 5000, loud: 0.92 },
  },
  form: [FINDING, COUNTING, BOTH, SMOOTHING, ALL_OF_IT, FOUND, OPEN, STILL_OPEN],
});
