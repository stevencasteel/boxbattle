/** The bottom of the box and its six faces: what is played there while you climb. See inside.ts for how it all hangs together. */
import { ionian, lydian, mixolydian, mixolydianFlat6 } from "../modes";
import { bars, tune, type Zone } from "../notation";
import { mirrored, page, place } from "./turning";

const [C, Db, Eb, Gb, Ab, Bb, B] = [0, 1, 3, 6, 8, 10, 11];
const _ = null;

/** Bright, and with a third in it that doesn't move. */
const BRIGHT = [0, 2, 4, 7, 8, 9, 11, 14] as const;

/**
 * The bottom of the box. C, which nobody has been at home in before. The theme as it always was, the right way up, on the
 * tines of a thumb piano; and behind the page a wooden pipe, playing the other side of it. The friend who lives here still counts in fours.
 */
export const BOTTOM: Zone = place({
  bpm: 88,
  groups: [6, 4, 6],
  foot: 4,
  riff: [4, 7, 9, 8, 4, 7, 11, 9],
  climb: BRIGHT,
  alone: 4,
  sides: {
    front: { lead: "tine", second: "harp", tap: "harp", chords: "roll", time: "brush", bright: 7000, loud: 0.78 },
    back: { lead: "reed", second: "cello", tap: "harp", chords: "bows", bright: 4200, loud: 0.82 },
  },
  form: [
    page(
      {
        bars: bars(
          C,
          [0, ionian],
          [2, ionian],
          [3, ionian],
          [1, lydian],
          [0, ionian],
          [5, ionian],
          [3, mixolydianFlat6],
          [4, ionian, "hung"]
        ),
        tune: tune("4:4 7:6 9:6", "8:6 6:10", "5:4 7:6 9:6", "8:10 5:6", "4:4 7:6 11:6", "9:6 7:10", "5:4 7:4 10:8", "8:12 -:4"),
        tap: [0, _, 1, 3, _, 4, 1, _],
        low: ["0.....1...2.....", "0.........1...>."],
        kit: ["b.....d...b.....", "b.....d...b..d.."],
        fill: ["b..d..d...b.d.d."],
      },
      { tap: [0, 1, _, 4, 3, _, 1, _], kit: ["f.........w.....", "f.........w..q.."], fill: ["f.....w...f.w..."] }
    ),
    page(
      {
        bars: bars(C, [5, ionian], [3, ionian], [0, ionian], [4, ionian], [5, ionian], [1, lydian], [6, mixolydian], [4, ionian, "hung"]),
        tune: tune(
          "9:6 11:4 12:6",
          "/14:10 12:6",
          "11:6 9:4 7:6",
          "8:12 6:4",
          "9:6 11:4 12:6",
          "/15:6 12:4 10:6",
          "13:6 10:4 8:6",
          "11:10 8:6"
        ),
        tap: [0, _, 3, 1, _, 4, 3, _],
        weave: [5, _, _, 6, _],
        low: ["0.....1...0.....", "0.....2...1...>."],
        kit: ["b.....d.r.b...d.", "b.....d.r.b..d.."],
        fill: ["b..d..d...h.m.l."],
      },
      { tap: [0, 3, _, 1, 4, _, 3, _], kit: ["f.....w...f.w...", "f.....w...f..q.."], fill: ["f.....w...f.w.p."] }
    ),
    page(
      {
        bars: bars(C, [3, ionian], [4, ionian], [3, ionian], [4, ionian, "hung"]),
        tune: tune("9:16", "8:16", "7:10 9:6", "8:10 4:6"),
        tap: [0, _, 1, _, 3, _, 5, 4],
        low: ["0...............", "0.............>."],
        kit: [],
      },
      { tap: [5, _, 4, _, 3, _, 1, _], kit: [] }
    ),
  ],
});

/**
 * Corrugate. Kraft card and the caves in it. A quick nine with a step through the middle of it, two and two and one and two and two,
 * and one guitar running up and down like a thumbnail along the flutes. Behind it somebody is blowing across the end of
 * a cardboard tube, and somebody else is knocking on the walls to find out where they are thin.
 */
export const CORRUGATE: Zone = place({
  bpm: 150,
  groups: [4, 4, 2, 4, 4],
  foot: 4,
  riff: [4, 7, 9, 8, 7, 9, 11, 8],
  climb: BRIGHT,
  alone: 2,
  sides: {
    front: { lead: "guitar", second: "harp", tap: "guitar", chords: "strum", time: "hat", bright: 9000, loud: 0.95 },
    back: { lead: "tube", second: "reed", tap: "wood", chords: "choir", time: "shaker", bright: 5200, loud: 0.84 },
  },
  form: [
    page(
      {
        bars: bars(
          Bb,
          [0, mixolydian],
          [0, mixolydian],
          [6, mixolydian],
          [3, ionian],
          [0, mixolydian],
          [0, mixolydian],
          [5, ionian],
          [4, ionian, "hung"]
        ),
        tune: tune(
          "4:4 7:4 9:2 8:4 9:4",
          "7:4 4:4 5:2 4:8",
          "6:4 8:4 10:2 9:4 8:4",
          "7:4 5:4 3:2 5:8",
          "4:4 7:4 9:2 8:4 11:4",
          "9:4 11:4 ^14:2 11:8",
          "12:4 11:4 9:2 7:4 9:4",
          "8:14 -:4"
        ),
        tap: [0, 1, 3, 4, 5, 4, 3, 1, _],
        four: [0, 3, 1, 4],
        low: ["0...1...2.1...0...", "0...1...2.1...>..."],
        kit: ["k...s.g.k.s..gk.g.", "k...s.g.k.s.g.k..s"],
        fill: ["k.g.s.g.h.hm.ml.ss"],
      },
      { tap: [0, _, 3, 1, _, 1, 3, _, 0], kit: ["b...d.d.b.p..db.d.", "b...d.d.b.p.d.b..d"], fill: ["b.d.d.b.b.d.d.bpbp"] }
    ),
    page(
      {
        bars: bars(
          Bb,
          [3, ionian],
          [6, mixolydian],
          [0, ionian],
          [5, ionian],
          [3, ionian],
          [6, mixolydian],
          [1, ionian],
          [4, ionian, "hung"]
        ),
        tune: tune(
          "10:4 12:4 14:2 12:8",
          "13:4 12:4 10:2 8:8",
          "9:4 11:4 14:2 11:4 9:4",
          "7:4 9:4 8:2 7:8",
          "10:4 12:4 14:2 /16:8",
          "15:4 13:4 12:2 10:8",
          "8:4 10:4 12:2 10:4 8:4",
          "11:6 8:4 4:4 -:4"
        ),
        tap: [0, 3, 1, 4, _, 4, 1, 3, 0],
        weave: [5, _, 4, 3, _],
        four: [0, 4, 3, 1],
        low: ["0.0.1...2.1...0.1.", "0.0.1...2.1...0.>."],
        kit: ["k.g.s.gkk.s.g.k.sg", "k.g.s.gkk.s.g.ks.o"],
        fill: ["k.gsg.hhk.mm.ll.ss"],
      },
      {
        tap: [5, _, 4, 3, _, 3, 4, _, 5],
        kit: ["b.d.p.d.b.p.d.b.d.", "b.d.p.d.b.p.d.bp.d"],
        fill: ["b.dp.db.b.p.dbp.pp"],
      }
    ),
    // Farther in, where it is hollow.
    page(
      {
        with: { front: { lead: "tine" } },
        bars: bars(Bb, [5, ionian], [1, ionian], [3, ionian], [0, ionian], [5, ionian], [1, ionian], [6, mixolydian], [4, ionian, "hung"]),
        tune: tune("9:18", "10:10 8:8", "12:18", "11:10 9:8", "9:10 11:8", "10:18", "8:10 10:8", "8:18"),
        tap: [0, _, 3, _, 5, _, 4, _, 1],
        low: ["0.........2.......", "0.........1.....>."],
        kit: [],
      },
      { tap: [5, _, 1, _, 3, _, 1, _, 4], kit: [] }
    ),
  ],
});

/**
 * The workbasket. A treadle going round, twelve to the bar and never in a hurry, and a tune for sewing to: harps for the
 * thread, and on the wrong side of the cloth, where all the knots are, a fiddle.
 */
export const WORKBASKET: Zone = place({
  bpm: 156,
  groups: [6, 6, 6, 6],
  foot: 6,
  riff: [4, 7, 9, 8, 7, 9, 11, 9],
  climb: BRIGHT,
  alone: 2,
  sides: {
    front: { lead: "harp", second: "tine", tap: "mute", chords: "roll", time: "shaker", bright: 7500 },
    back: { lead: "fiddle", second: "cello", tap: "harp", chords: "bows", time: "brush", bright: 5600 },
  },
  form: [
    page(
      {
        bars: bars(Eb, [0, ionian], [5, ionian], [3, ionian], [4, ionian], [0, ionian], [2, ionian], [3, ionian], [4, ionian, "hung"]),
        tune: tune(
          "11:6 14:6 16:4 15:2 14:6",
          "12:4 14:2 16:6 14:4 12:2 11:6",
          "10:6 12:4 14:2 ^12:12",
          "11:4 10:2 8:6 11:12",
          "11:6 14:6 18:4 16:2 15:6",
          "16:6 13:4 11:2 ^13:12",
          "12:4 14:2 17:6 16:4 14:2 12:6",
          "15:18 -:6"
        ),
        tap: [0, 1, 3, 4, 3, 1],
        four: [0, 3, 1, 4],
        low: ["0.....1.....2.....1...0.", "0.....1.....2.....1...>."],
        kit: ["b.....d.d...b.....d.d.d.", "b.....d.d...b...d.d.d..."],
        fill: ["b.....d.d.d.b.d.d.b.b.d."],
      },
      { tap: [0, _, 3, 1, _, 4], kit: ["f.....w.....f.....w...q.", "f.....w.....f...q.w....."], fill: ["f.....w...w.f...w.w.p.p."] }
    ),
    page(
      {
        bars: bars(Eb, [5, ionian], [2, ionian], [3, ionian], [0, ionian], [5, ionian], [1, ionian], [6, mixolydian], [4, ionian, "hung"]),
        tune: tune(
          "16:4 15:2 14:6 12:4 14:2 16:6",
          "18:4 16:2 13:6 ^16:12",
          "17:4 16:2 14:6 12:4 14:2 17:6",
          "16:4 14:2 11:6 ^14:12",
          "16:4 15:2 14:6 16:4 18:2 19:6",
          "19:4 17:2 15:6 ^17:12",
          "17:4 15:2 13:6 15:4 17:2 20:6",
          "18:12 15:6 -:6"
        ),
        tap: [0, 3, 4, 5, 4, 3],
        weave: [5, _, 4, _],
        four: [0, 4, 3, 1],
        low: ["0...0.1.....2...1.0...1.", "0...0.1.....2...1.0...>."],
        kit: ["b...d.r.d...b...d.r.d.d.", "b...d.r.d...b.d.d.r...d."],
        fill: ["b.d.d.b.d.d.h.h.m.m.l.l."],
      },
      {
        tap: [0, 1, 3, 4, 3, 1],
        kit: ["f...q.w...q.f...q.w...q.", "f...q.w...q.f.q.q.w...p."],
        fill: ["f...q.w...q.f.p.q.p.p.p."],
      }
    ),
    // The wheel stops, and there is only the needle.
    page(
      {
        with: { front: { lead: "tine", tap: "harp" }, back: { tap: "fiddle" } },
        bars: bars(Eb, [3, ionian], [0, ionian], [3, ionian], [0, ionian], [1, ionian], [5, ionian], [1, ionian], [4, ionian, "hung"]),
        tune: tune("12:12 14:12", "11:18 9:6", "12:12 17:12", "16:18 14:6", "15:12 17:12", "14:18 12:6", "12:12 10:12", "11:18 -:6"),
        tap: [0, _, 1, 3, _, 4],
        low: ["0...........1...........", "0...........2.........>."],
        kit: [],
      },
      { tap: [5, 4, _, 3, 1, _], kit: [] }
    ),
  ],
});

/**
 * The board. Blueprint, and white pencil. Seven slow steps to the bar, the same from either end, and over them two wheels of
 * different sizes turning in the guitars, that only come round together now and then. Behind it a reed, and clockwork.
 */
export const BOARD: Zone = place({
  bpm: 132,
  groups: [6, 6, 4, 6, 6],
  foot: 4,
  riff: [4, 7, 9, 8, 10, 12, 10, 8],
  climb: [0, 1, 2, 4, 7, 8, 9, 11],
  alone: 2,
  sides: {
    front: { lead: "guitar", second: "tine", tap: "harp", chords: "strum", time: "hat", bright: 8000, loud: 1.2 },
    back: { lead: "reed", second: "harp", tap: "tine", chords: "bows", time: "shaker", bright: 5600, loud: 0.82 },
  },
  form: [
    page(
      {
        bars: bars(Ab, [0, lydian], [1, lydian], [0, lydian], [1, lydian], [5, ionian], [3, ionian], [0, ionian], [4, ionian, "hung"]),
        tune: tune(
          "4:6 7:6 9:4 8:12",
          "8:6 10:6 12:4 10:12",
          "11:6 9:6 7:4 8:6 9:6",
          "8:6 5:6 8:4 10:12",
          "9:6 12:6 14:4 12:12",
          "14:6 12:6 10:4 7:12",
          "9:6 8:6 7:4 4:12",
          "8:16 -:12"
        ),
        tap: [0, 1, 3, 4, 5],
        weave: [4, _, 3, _, 5, _, 3],
        four: [0, 3, 1, 4],
        low: ["0.....1.....2...1.....0.....", "0.....1.....2...1.....0...>."],
        kit: ["k.....s..g..k...s..g..k..g..", "k.....s..g..k...s..g..k.k.s."],
        fill: ["k.....s..g..k.g.s.hhm.l.l.s."],
      },
      {
        tap: [5, 4, 3, 1, 0],
        weave: [3, _, 4, _, 3, _, 1],
        kit: ["f.....q..q..f...p.....f..q..", "f.....q..q..f...p.....f.q.p."],
        fill: ["f.....q..q..f.q.p.p.f.p.p.p."],
      }
    ),
    page(
      {
        bars: bars(Ab, [2, ionian], [3, ionian], [0, ionian], [4, ionian], [2, ionian], [3, ionian], [1, lydian], [4, ionian, "hung"]),
        tune: tune(
          "11:10 9:6 13:12",
          "12:10 10:6 14:12",
          "14:6 11:6 9:4 11:12",
          "13:10 11:6 8:12",
          "11:10 13:6 16:12",
          "/17:10 14:6 12:12",
          "15:6 12:6 10:4 12:12",
          "11:16 -:12"
        ),
        tap: [0, 3, 1, 4, 3, 5, 4],
        weave: [5, _, 6, 4, _],
        four: [0, 4, 3, 1],
        low: ["0...0.1.....2...1.....0...1.", "0...0.1.....2...1.....0...>."],
        kit: ["k..gk.s..g.kk..gs..g..k..gs.", "k..gk.s..g.kk..gs..g..k.s.o."],
        fill: ["k..gs.k.hh.mm.ll.k.s.k.s.sss"],
      },
      {
        tap: [4, 3, 5, 1, 4, 3, 0],
        kit: ["f...q.p...q.f...p...q.f...p.", "f...q.p...q.f...p...q.f.p.p."],
        fill: ["f...q.p...q.f.p.q.p.f.p.p.p."],
      }
    ),
    // Only the wheels.
    page(
      {
        bars: bars(Ab, [0, lydian], [0, lydian], [5, ionian], [5, ionian], [3, ionian], [3, ionian], [1, lydian], [4, ionian, "hung"]),
        tune: tune("-:16 11:12", "-:16 8:12", "-:16 12:12", "-:16 9:12", "-:16 14:12", "-:16 10:12", "-:16 12:12", "8:16 -:12"),
        tap: [0, 1, 3, 4, 5, 4, 3, 1, 0],
        weave: [6, _, 4, _, 5],
        low: ["0.........................-.", "0.........................>."],
        kit: [],
      },
      { tap: [5, 4, 3, 1, 0, 1, 3, 4, 5], weave: [3, _, 5, _, 4], kit: [] }
    ),
  ],
});

/** A bar of the spill, in sixteenths. */
const TIDE = 12;
/**
 * The spill. Ink in water, six to the bar, as in a boat. Every second bar is the one before it, seen in the water. On the
 * back there are people singing a long way down.
 */
export const SPILL: Zone = place({
  bpm: 96,
  groups: [6, 6],
  foot: 6,
  riff: [4, 7, 9, 9, 7, 4, 8, 11],
  climb: [0, 1, 2, 4, 7, 8, 9, 11],
  alone: 4,
  sides: {
    front: { lead: "harp", second: "tine", tap: "harp", chords: "roll", time: "brush", bright: 5200 },
    back: { lead: "choir", second: "cello", tap: "tine", chords: "bows", bright: 3600 },
  },
  form: [
    page(
      {
        bars: bars(Db, [0, ionian], [0, ionian], [5, ionian], [5, ionian], [3, ionian], [3, ionian], [4, ionian], [4, ionian, "hung"]),
        tune: mirrored(tune("4:4 7:2 9:6", "5:4 7:2 9:4 11:2", "3:4 5:2 10:6", "4:4 8:2 11:6"), TIDE),
        tap: [0, 1, 3, 4, 3, 1],
        low: ["0.....1.....", "2.....1...>."],
        kit: ["b.....d.....", "b.....d.d..."],
        fill: ["b.d...d.b.d."],
      },
      { tap: [4, _, 3, 1, _, 3], kit: ["f...........", "f.......w..."], fill: ["f.....w...w."] }
    ),
    page(
      {
        bars: bars(Db, [2, ionian], [2, ionian], [3, ionian], [3, ionian], [1, ionian], [1, ionian], [4, ionian], [4, ionian, "hung"]),
        tune: mirrored(tune("9:6 6:4 4:2", "10:6 7:4 5:2", "8:6 10:4 12:2", "11:6 8:4 11:2"), TIDE),
        tap: [0, 3, 4, 5, 4, 3],
        weave: [5, _, _, 4],
        low: ["0.....2.....", "1.....0...>."],
        kit: ["b...d.d...d.", "b...d.d.d..."],
        fill: ["b.d.d.h.m.l."],
      },
      { tap: [5, 4, _, 3, 1, _], kit: ["f.....w.....", "f...q.w..q.."], fill: ["f.....w.p.w."] }
    ),
    page(
      {
        bars: bars(
          Db,
          [3, ionian],
          [3, ionian],
          [3, mixolydianFlat6],
          [3, mixolydianFlat6],
          [0, ionian],
          [0, ionian],
          [6, mixolydian],
          [4, ionian, "hung"]
        ),
        tune: tune("7:12", "9:6 7:6", "5:12", "7:6 5:6", "4:12", "7:6 9:6", "10:12", "8:12"),
        tap: [0, _, 4, _, 3, _],
        low: ["0...........", "0.........>."],
        kit: [],
      },
      { tap: [5, _, 3, _, 4, _], kit: [] }
    ),
  ],
});

/**
 * The post room. By day everything goes along in fours, on belts, with muted strings for the machinery and somebody whistling to himself
 * on a marimba, always a moment late. Behind the pigeonholes it is the night shift, on a wheezy little organ with reeds in it.
 */
export const POST: Zone = place({
  bpm: 120,
  groups: [4, 4, 4, 4],
  foot: 4,
  riff: [4, 7, 9, 8, 7, 10, 9, 7],
  climb: BRIGHT,
  alone: 2,
  sides: {
    front: { lead: "wood", second: "harp", tap: "mute", chords: "strum", time: "hat", bright: 8500 },
    back: { lead: "pipes", second: "reed", tap: "harp", chords: "bows", time: "shaker", bright: 4600, loud: 1.18 },
  },
  form: [
    page(
      {
        bars: bars(Gb, [0, ionian], [0, ionian], [3, ionian], [0, ionian], [5, ionian], [1, ionian], [4, ionian], [4, ionian, "hung"]),
        tune: tune(
          "4:2 7:4 9:2 8:4 7:4",
          "-:2 7:4 9:2 8:4 4:4",
          "-:2 10:4 9:2 7:4 5:4",
          "7:6 4:2 4:4 -:4",
          "-:2 9:4 12:2 11:4 9:4",
          "-:2 8:4 10:2 12:4 10:4",
          "11:6 13:2 11:4 8:4",
          "8:12 -:4"
        ),
        tap: [0, 0, 1, 0, 0, 3, 0, 1],
        four: [0, 3, 1, 4],
        low: ["0...0.1.0...1...", "0...0.1.0...1.>."],
        kit: ["k..gs..gk.k.s..g", "k..gs..gk.k.s.g."],
        fill: ["k..gs.k.h.hmm.ls"],
      },
      { tap: [0, _, 3, 1, _, 4, 3, _], kit: ["f...p..qf.f.p...", "f...p..qf.f.p.q."], fill: ["f...p.f.p.p.ppp."] }
    ),
    page(
      {
        bars: bars(Gb, [3, ionian], [4, ionian], [2, ionian], [5, ionian], [3, ionian], [1, ionian], [6, mixolydian], [4, ionian, "hung"]),
        tune: tune(
          "12:4 14:4 12:2 10:2 7:4",
          "13:4 15:4 13:2 11:2 8:4",
          "13:4 11:4 9:8",
          "14:4 12:4 9:8",
          "12:4 14:4 17:4 16:4",
          "15:4 12:4 10:8",
          "15:4 13:4 10:4 8:4",
          "11:10 -:6"
        ),
        tap: [0, 1, 3, 1, 4, 1, 3, 1],
        weave: [5, _, 4, _, _],
        four: [0, 4, 3, 1],
        low: ["0.0.1.0.2.1.0.1.", "0.0.1.0.2.1.0.>."],
        kit: ["k.g.s.gkk.k.s.g.", "k.g.s.gkk.k.s.o."],
        fill: ["k.g.s.hhhmmm.lss"],
      },
      { tap: [4, 3, _, 1, 3, _, 1, 0], kit: ["f.q.p.q.f.f.p.q.", "f.q.p.q.f.f.p.pq"], fill: ["f.q.p.f.p.ppf.pp"] }
    ),
    page(
      {
        bars: bars(Gb, [5, ionian], [3, ionian], [0, ionian], [4, ionian], [5, ionian], [3, ionian], [1, ionian], [4, ionian, "hung"]),
        tune: tune("12:16", "10:8 12:8", "11:16", "8:8 11:8", "14:16", "12:8 10:8", "8:16", "11:10 -:6"),
        tap: [0, 0, 1, 0, 3, 0, 1, 0],
        low: ["0...............", "0.............>."],
        kit: [],
      },
      { tap: [0, _, 3, _, 4, _, 3, _], kit: [] }
    ),
  ],
});

/**
 * The lid. Light coming in round the edges, six steps to the bar for six sides, and everybody there is: the guitars going up on
 * the front, the fiddle and the people singing coming down to meet them on the back.
 */
export const LID: Zone = place({
  bpm: 140,
  groups: [6, 4, 4, 4, 6],
  foot: 4,
  riff: [4, 7, 9, 8, 7, 9, 11, 14],
  climb: BRIGHT,
  alone: 2,
  sides: {
    front: { lead: "guitar", second: "harp", tap: "guitar", chords: "strum", time: "hat", bright: 9500, loud: 1.1 },
    back: { lead: "fiddle", second: "reed", tap: "tine", chords: "choir", time: "shaker", bright: 7500 },
  },
  form: [
    page(
      {
        bars: bars(B, [0, lydian], [4, ionian], [5, ionian], [3, ionian], [0, ionian], [2, ionian], [1, lydian], [4, ionian, "hung"]),
        tune: tune(
          "4:6 7:4 9:4 8:4 7:6",
          "8:6 6:4 4:4 8:10",
          "9:6 7:4 9:4 12:4 11:6",
          "10:6 9:4 7:4 5:10",
          "4:6 7:4 9:4 11:4 /14:6",
          "13:6 11:4 9:4 11:10",
          "12:6 10:4 8:4 10:10",
          "11:14 8:10"
        ),
        tap: [0, 1, 3, 4, 5, 4, 3, 5, 4, 3, 1, _],
        four: [0, 3, 1, 4],
        low: ["0.....1...2...1...0.....", "0.....1...2...1...0...>."],
        kit: ["k..g..s..gk.k.s..gk..gs.", "k..g..s..gk.k.s..gk.g.ss"],
        fill: ["k..g..s..gk.hh.mm.ll.sss"],
      },
      {
        tap: [5, _, 4, 3, _, 4, 1, _, 3, 4, _, 3],
        kit: ["b.....p..db.b.p..db...p.", "b.....p..db.b.p..db.d.p."],
        fill: ["b.....p..db.b.p.pbb.ppp."],
      }
    ),
    page(
      {
        bars: bars(B, [3, ionian], [4, ionian], [5, ionian], [5, ionian], [3, ionian], [4, ionian], [6, mixolydian], [4, ionian, "hung"]),
        tune: tune(
          "10:6 12:4 14:4 12:4 10:6",
          "11:6 13:4 15:4 13:4 11:6",
          "12:6 14:4 12:4 9:10",
          "-:6 9:4 11:4 12:10",
          "14:6 12:4 10:4 12:4 14:6",
          "/15:6 13:4 11:4 13:4 15:6",
          "13:6 10:4 8:4 10:4 13:6",
          "11:18 -:6"
        ),
        tap: [0, 3, 1, 4, 3, 5, 0, 3, 1, 4, 3, 5],
        weave: [6, _, 5, _, 4, _, 5],
        four: [0, 4, 3, 5],
        low: ["0...0.1.0.2.0.1...0...1.", "0...0.1.0.2.0.1...0...>."],
        kit: ["k.g.k.s.g.k.k.s.g.k.k.s.", "k.g.k.s.g.k.k.s.g.k.s.o."],
        fill: ["k.g.k.s.hhhmmmlllk.s.sss"],
      },
      {
        tap: [4, 5, 3, 4, 1, 3, 4, 5, 3, 4, 1, 3],
        kit: ["b.d.b.p.d.b.b.p.d.b.b.p.", "b.d.b.p.d.b.b.p.d.b.p.p."],
        fill: ["b.d.b.p.d.b.b.p.dbb.pppp"],
      }
    ),
    // Quiet, and early in the morning.
    page(
      {
        with: { front: { lead: "tine", tap: "harp" }, back: { lead: "choir" } },
        bars: bars(B, [3, ionian], [0, ionian], [5, ionian], [4, ionian], [3, ionian], [0, ionian], [1, lydian], [4, ionian, "hung"]),
        tune: tune("7:14 5:10", "4:24", "7:14 9:10", "8:24", "10:14 9:10", "7:14 9:10", "8:14 10:10", "11:24"),
        tap: [0, _, 1, _, 3, _, 5, _, 4, _, 3, _],
        low: ["0.............1.........", "0.............2.......>."],
        kit: [],
      },
      { tap: [5, _, 4, _, 3, _, 1, _, 3, _, 4, _], kit: [] }
    ),
  ],
});
