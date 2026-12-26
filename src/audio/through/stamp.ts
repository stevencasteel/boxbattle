/**
 * THE STAMP. Left, right, nothing, right. An official march for a brass band, with dots on everything, and a hole in the middle of every
 * bar exactly as wide as he is. Nobody plays in it, and nobody is still holding anything when it comes: `band.untilGap` says when the next
 * one is, and what falls in it is him. Behind the page the clerks are doing it back at him, on combs and paper.
 *
 * It has what a march has: the tune, the part where the brass is told to be charming, the tune again with somebody showing off over
 * the top, and the small print.
 */
import { tune, type Zone } from "../notation";
import { ground } from "./ground";
import { again, page, place, under } from "./turning";

const Gb = 6;
const _ = null;
/** Where in the bar he comes down, and nobody else may be: the third beat, of four. */
const HOLE = [8, 12] as const;

const MARCH = page(
  {
    press: [0, 0],
    bars: ground(Gb, "0a 4h 0a 4h 3a 0a 5a 4h"),
    tune: tune(
      "4:3 4:1 7:4 -:4 9:4",
      "8:3 8:1 6:4 -:4 8:4",
      "7:3 8:1 9:4 -:4 11:4",
      "11:3 10:1 8:4 -:8",
      "12:3 12:1 10:4 -:4 7:4",
      "11:3 11:1 9:4 -:4 7:4",
      "9:3 8:1 7:4 -:4 5:4",
      "6:3 6:1 4:4 -:8"
    ),
    tap: [0, 1, 3, 1, _, _, 0, 3],
    low: ["0...1...-...1...", "0...1...-...>..."],
    kit: ["k..gs.gg....s.gg", "k..gs.gg....s.ss"],
    fill: ["k..gs.ss....sgss"],
  },
  { tap: [0, _, 1, _, _, _, 3, _], kit: ["f...p.......p.q.", "f...p.......p.pp"], fill: ["f..qp.pp....pqpp"] }
);

/** Every march has a middle where the brass is told to be charming. */
const CHARMING = page(
  {
    press: [0, 1],
    bars: ground(Gb, "2a 6a 5a 2a 3a 6a 2a 2a"),
    tune: tune(
      "13:6 11:2 -:4 9:4",
      "13:6 10:2 -:4 8:4",
      "12:6 9:2 -:4 7:4",
      "9:6 11:2 -:4 13:4",
      "14:6 12:2 -:4 10:4",
      "13:6 10:2 -:4 8:4",
      "9:6 11:2 -:4 13:4",
      "16:6 13:2 -:8"
    ),
    tap: [0, 3, 1, 3, _, _, 4, 3],
    low: ["0...1...-...2...", "0...1...-...>..."],
    kit: ["k..gg.s.....k.s.", "k..gg.s.....k.sg"],
    fill: ["k.k.s.ss....hmls"],
  },
  {
    tap: [4, 3, 1, 3, _, _, 1, 3],
    kit: ["f...q.p.....f.p.", "f...q.p.....f.pq"],
    fill: ["f.f.p.pp....ppfp"],
  }
);

/** The tune again, and a xylophone in the back row with ideas of its own. It gets in wherever the brass is taking a breath. */
const SHOWING_OFF = again(
  MARCH,
  {
    press: [0, 2],
    second: tune(
      "-:4 14:2 16:2 -:4 18:2 16:2",
      "-:4 13:2 15:2 -:4 18:2 15:2",
      "-:4 14:2 16:2 -:4 18:2 16:2",
      "-:4 15:2 13:2 -:4 11:2 13:2",
      "-:4 12:2 14:2 -:4 17:2 14:2",
      "-:4 14:2 16:2 -:4 14:2 16:2",
      "-:4 12:2 14:2 -:4 16:2 14:2",
      "-:4 13:2 15:2 -:4 13:4"
    ),
    low: ["0...1.0.-...1.0.", "0...1.0.-...1.>."],
    kit: ["k.kgs.gg....s.ks", "k.kgs.gg....s.ss"],
  },
  { kit: ["f.f.p.q.....p.fq", "f.f.p.q.....p.pp"] }
);

/** The small print. Very quick, and under his breath. */
const SMALL_PRINT = page(
  {
    press: [0, 0],
    with: { front: { lead: "wood" }, back: { lead: "reed" } },
    bars: ground(Gb, "5a 2a 6a 3a 5a 2a 1a 3a"),
    tune: tune(
      "9:2 8:2 7:2 5:2 -:4 7:2 9:2",
      "11:2 10:2 9:2 6:2 -:4 9:2 11:2",
      "10:2 9:2 8:2 6:2 -:4 8:2 10:2",
      "12:2 11:2 10:2 7:2 -:4 10:2 12:2",
      "14:2 13:2 12:2 9:2 -:4 12:2 14:2",
      "13:2 12:2 11:2 9:2 -:4 11:2 13:2",
      "12:2 11:2 10:2 8:2 -:4 10:2 12:2",
      "14:4 12:4 -:8"
    ),
    tap: [0, _, 1, _, _, _, 1, _],
    low: ["0...1...-...0..."],
    kit: ["r.g.r.gg....r.gg"],
    fill: ["k.g.s.gg....s.ss"],
  },
  { tap: [3, _, 1, _, _, _, 3, _], kit: ["q.q.p.qq....p.qq"], fill: ["f.q.p.qq....p.pp"] }
);

/** In triplicate. */
const TRIPLICATE = page(
  {
    press: [1, 2],
    bars: ground(Gb, "0a 6a 5a 4h 0a 3a 6a 5a"),
    tune: tune(
      "14:2 14:2 11:2 9:2 -:4 11:4",
      "13:2 13:2 10:2 8:2 -:4 10:4",
      "12:2 12:2 9:2 7:2 -:4 9:4",
      "11:2 11:2 8:2 6:2 -:4 8:4",
      "14:2 14:2 16:2 14:2 -:4 11:4",
      "17:2 17:2 14:2 12:2 -:4 14:4",
      "15:2 15:2 13:2 10:2 -:4 13:4",
      "14:4 12:4 -:8"
    ),
    second: tune("-:14 14:2", "-:14 13:2", "-:14 12:2", "-:14 11:2", "-:14 14:2", "-:14 17:2", "-:14 15:2", "-:12 9:2 12:2"),
    tap: [0, 3, 4, 3, _, _, 5, 4],
    low: ["0.0.1.0.-...2.1.", "0.0.1.0.-...1.>."],
    kit: ["k.kgs.kg....k.sg", "k.kgs.kg....s.ss"],
    fill: ["k.s.hhmm....llss"],
  },
  { tap: [3, 1, 0, 1, _, _, 4, 3], kit: ["b.bdp.bd....b.pd", "b.bdp.bd....p.pp"], fill: ["b.p.ppbb....pppp"] }
);

/** Please wait. */
const PLEASE_WAIT = page(
  {
    press: [1, 1],
    with: { front: { lead: "tine", chords: "roll" }, back: { lead: "pipes" } },
    bars: ground(Gb, "0a 0a 0a 0a 5a 5a 3a 3a"),
    tune: tune("7:4 -:8 7:4", "7:4 -:12", "9:4 -:8 9:4", "9:4 -:12", "12:4 -:8 12:4", "9:4 -:12", "10:4 -:8 10:4", "12:4 -:12"),
    tap: [_, _, 1, _, _, _, 1, _],
    low: ["0...-.......0...", "0...-..........."],
    kit: ["k...r.......r...", "k...r.......r.r."],
    fill: ["k...s.ss....ssss"],
  },
  { tap: [_, _, 3, _, _, _, 3, _], kit: ["f...q.......q...", "f...q.......q.q."], fill: ["f...p.pp....pppp"] }
);

/** How a clerk plays a march: dots on everything. */
const DOTTED = tune(
  "4:3 4:1 7:4 -:4 4:4",
  "4:3 4:1 7:4 -:4 4:4",
  "5:3 5:1 9:4 -:4 5:4",
  "5:3 5:1 9:4 -:4 5:4",
  "5:3 5:1 7:4 -:4 5:4",
  "5:3 5:1 7:4 -:4 5:4",
  "6:3 6:1 8:4 -:4 8:4",
  "6:3 6:1 4:4 -:8"
);
/** Over it goes a hymn. Every time he comes down it stops dead, and goes on from somewhere higher. */
const HYMN = page(
  {
    press: [2, 2],
    bars: ground(Gb, "0a 0a 5a 5a 3a 3a 4h 4h"),
    tune: tune(
      "7:8 -:4 8:4",
      "9:8 -:4 10:4",
      "12:8 -:4 14:4",
      "16:8 -:4 14:4",
      "17:8 -:4 16:4",
      "14:8 -:4 12:4",
      "11:8 -:4 13:4",
      "15:8 -:8"
    ),
    second: DOTTED,
    tap: [0, 1, 0, 3, _, _, 4, 1],
    low: ["0.0.0.1.-...2.1.", "0.0.0.1.-...1.>."],
    kit: ["k.kks.kk....k.sk", "k.kks.kk....s.ss"],
    fill: ["k.kks.ss....ssss"],
  },
  { tap: [1, 0, 3, 0, _, _, 3, 4], kit: ["B.bbp.bb....b.pb", "B.bbp.bb....p.pp"], fill: ["B.bbp.pp....pppp"] }
);

/** The hymn goes down to the men, and the brass has the dots, high up and in a hurry. */
const PROCESSION = again(
  HYMN,
  {
    bars: ground(Gb, "0a 0a 5a 5a 3a 3a 6a 6a"),
    with: { front: { second: "guitar" } },
    tune: tune(
      "11:3 11:1 14:4 -:4 11:4",
      "14:3 14:1 16:4 -:4 14:4",
      "12:3 12:1 16:4 -:4 12:4",
      "14:3 14:1 16:4 -:4 14:4",
      "12:3 12:1 14:4 -:4 12:4",
      "14:3 14:1 17:4 -:4 14:4",
      "13:3 13:1 15:4 -:4 13:4",
      "15:3 15:1 17:4 -:8"
    ),
    second: under(
      tune("7:8 -:4 8:4", "9:8 -:4 10:4", "12:8 -:4 9:4", "9:8 -:4 8:4", "10:8 -:4 10:4", "12:8 -:4 11:4", "10:8 -:4 10:4", "8:8 -:8")
    ),
    low: ["0.1.0.1.-...0.1.", "0.1.0.1.-...1.>."],
    kit: ["k.ggs.gg....kgsg", "k.ggs.gg....s.ss"],
  },
  { kit: ["B.ddp.dd....bdpd", "B.ddp.dd....p.pp"] }
);

export const STAMP: Zone = place({
  bpm: 116,
  groups: [4, 8, 4],
  foot: 4,
  riff: [4, 4, 7, 9, 8, 8, 6, 8],
  climb: [0, 1, 3, 4, 7, 8, 11, 14],
  alone: 1,
  gap: HOLE,
  sides: {
    front: { lead: "horn", second: "wood", tap: "mute", chords: "strum", time: "hat", bright: 8500 },
    back: { lead: "comb", second: "cello", tap: "harp", chords: "wheeze", bright: 4800, loud: 1.12 },
  },
  form: [MARCH, CHARMING, SHOWING_OFF, SMALL_PRINT, TRIPLICATE, PLEASE_WAIT, HYMN, PROCESSION],
});
