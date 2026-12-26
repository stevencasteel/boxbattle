/**
 * Whoever lives on each of the six faces: what is played while you fight them. See inside.ts for how it all hangs together.
 *
 * `press` says how far gone they have to be for a section to be played: 0 to begin with, 1 when the first part of
 * them has broken, 2 when they are nearly done. The first section that starts at a level is the one they break off into.
 */
import { aeolian, dorian, harmonicMinor, ionian } from "../modes";
import { bars, tune, type Zone } from "../notation";
import { crab, echoed, folded, over, page, place, under } from "./turning";

const [Db, Eb, Gb, Ab, Bb, B] = [1, 3, 6, 8, 10, 11];
const _ = null;

/** In the minor, with nothing in it that moves. */
const MINOR = [0, 1, 3, 4, 7, 8, 10, 11] as const;
const LOW_MINOR = [0, 1, 3, 4, 7, 8, 10, 14] as const;

/**
 * PUNCH. Long, short, short, long: he stamps his foot, and hops twice, and stamps the other. The theme with its mouth full, in
 * B flat, low down, on a guitar with a wooden bar under every note; and behind the page a fat reed that thinks it's the bass.
 * There is a gulp at the end of everything he says.
 */
export const PUNCH: Zone = place({
  bpm: 112,
  groups: [6, 4, 4, 6],
  foot: 4,
  riff: [4, 7, 9, 8, 7, 7, 6, 4],
  climb: MINOR,
  alone: 1,
  sides: {
    front: { lead: "guitar", second: "wood", tap: "mute", chords: "strum", time: "hat", bright: 7500 },
    back: { lead: "reed", second: "cello", tap: "wood", chords: "bows", time: "shaker", bright: 4600, loud: 0.86 },
  },
  form: [
    page(
      {
        press: [0, 2],
        bars: bars(
          Bb,
          [0, dorian],
          [0, dorian],
          [3, dorian],
          [0, dorian],
          [6, dorian],
          [3, dorian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune(
          "4:6 7:4 9:4 8:6",
          "7:6 -:4 7:2 6:2 4:6",
          "5:6 7:4 10:4 9:6",
          "7:6 4:4 4:2 -:8",
          "6:6 8:4 10:4 8:6",
          "10:6 9:4 7:4 5:6",
          "8:6 6:4 8:4 10:6",
          "8:4 4:4 -:12"
        ),
        second: under(
          tune(
            "4:6 7:4 9:4 8:6",
            "7:6 -:14",
            "7:6 7:4 10:4 9:6",
            "7:6 -:14",
            "8:6 8:4 10:4 8:6",
            "10:6 9:4 7:4 7:6",
            "8:6 8:4 8:4 10:6",
            "8:4 -:16"
          )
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
    ),
    // Whatever that is, he'll have it.
    page(
      {
        press: [0, 1],
        bars: bars(Bb, [5, aeolian], [6, aeolian], [0, aeolian], [0, aeolian], [5, aeolian], [6, aeolian], [3, dorian], [4, harmonicMinor]),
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
    ),
    // Something has come off. He stops and has a look at it.
    page(
      {
        press: [1, 1],
        bars: bars(Bb, [0, dorian], [0, dorian], [5, aeolian], [3, dorian], [0, dorian], [0, dorian], [5, aeolian], [4, harmonicMinor]),
        tune: tune(
          "-:6 7:4 -:4 7:6",
          "-:6 7:4 9:4 8:6",
          "-:6 9:4 -:4 9:6",
          "-:6 9:4 12:4 10:6",
          "-:6 11:4 -:4 11:6",
          "-:6 11:4 14:4 13:6",
          "12:6 11:4 9:4 12:6",
          "13:12 -:8"
        ),
        tap: [_, _, _, 3, _, _, _, 1, _, _],
        four: [0, 1, 0, 1],
        low: ["0.....-.......0.....", "0.....-.......0...>."],
        kit: ["k.............k.....", "k.............k...r.", "k.....r.......k.....", "k.....r...r...k.r.r."],
        fill: ["k.k.s.k.k.s.k.s.ssss"],
      },
      {
        tap: [_, _, _, 1, _, _, _, 3, _, _],
        kit: ["f.............f.....", "f.............f...q."],
        fill: ["f.f.p.f.f.p.f.p.pppp"],
      }
    ),
    page(
      {
        press: [1, 2],
        bars: bars(
          Bb,
          [0, aeolian],
          [6, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [0, aeolian],
          [6, aeolian],
          [3, dorian],
          [4, harmonicMinor]
        ),
        tune: tune(
          "14:6 11:4 9:4 11:6",
          "13:6 10:4 8:4 10:6",
          "12:6 9:4 7:4 9:6",
          "11:6 13:4 11:4 8:6",
          "14:6 11:4 9:4 /14:6",
          "15:6 13:4 10:4 13:6",
          "12:6 14:4 17:4 16:6",
          "15:6 13:4 11:4 -:6"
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
    ),
    // Bite, bite, swallow.
    page(
      {
        press: [2, 2],
        bars: bars(
          Bb,
          [0, dorian],
          [0, dorian],
          [5, aeolian],
          [5, aeolian],
          [3, dorian],
          [3, dorian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune(
          "7:4 8:2 9:4 7:4 9:2 11:4",
          "9:4 8:2 7:4 8:4 4:6",
          "9:4 11:2 12:4 9:4 12:2 14:4",
          "12:4 11:2 9:4 11:4 7:6",
          "10:4 12:2 14:4 10:4 14:2 17:4",
          "16:4 14:2 12:4 14:4 10:6",
          "13:4 11:2 8:4 13:4 11:2 15:4",
          "15:6 13:4 11:4 -:6"
        ),
        second: tune(
          "0:6 -:4 0:4 4:6",
          "0:6 -:4 0:4 4:6",
          "2:6 -:4 2:4 5:6",
          "2:6 -:4 2:4 5:6",
          "3:6 -:4 3:4 7:6",
          "3:6 -:4 3:4 7:6",
          "4:6 -:4 4:4 8:6",
          "4:6 -:4 4:4 -:6"
        ),
        tap: [0, 1, 3, 0, 4, 1, 3, 0, 5, 3],
        weave: [6, 5, _, 4, _],
        four: [0, 3, 1, 5],
        low: ["0.0.2.0.0.1.0.2.0.1.", "0.0.2.0.0.1.0.2.1.>."],
        kit: ["k.k.k.s.gkk.k.s.gks.", "k.k.k.s.gkk.k.s.s.ss"],
        fill: ["k.k.k.s.hhhmmmlllsss"],
      },
      {
        tap: [3, 0, 1, 4, 0, 3, 1, 5, 0, 3],
        kit: ["b.b.b.p.dbb.b.p.dbp.", "b.b.b.p.dbb.b.p.p.pp"],
        fill: ["b.b.b.p.bpp.bpp.pppp"],
      }
    ),
  ],
});

/** What one of the blades says and the other says back, for sixteen bars. */
const BLADES = tune(
  "11:4 14:2 16:4",
  "15:4 13:2 14:4",
  "12:4 14:2 17:4",
  "16:4 14:2 12:4",
  "13:4 15:2 17:4",
  "16:4 15:2 13:4",
  "13:4 16:2 18:4",
  "^16:10",
  "19:4 16:2 14:4",
  "16:4 14:2 12:4",
  "17:4 14:2 12:4",
  "14:4 12:2 10:4",
  "15:4 13:2 11:4",
  "13:4 15:2 18:4",
  "16:4 14:2 11:4",
  "15:8 -:2"
);
const BLADE_CHORDS = bars(
  Eb,
  [0, aeolian],
  [0, aeolian],
  [3, aeolian],
  [3, aeolian],
  [6, aeolian],
  [6, aeolian],
  [2, aeolian],
  [2, aeolian],
  [5, aeolian],
  [5, aeolian],
  [3, aeolian],
  [3, aeolian],
  [4, harmonicMinor],
  [4, harmonicMinor],
  [0, aeolian],
  [4, harmonicMinor, "hung"]
);
/** Which of them speaks: the first in the odd bars and the second in the even ones. */
const turnsOf = (who: 0 | 1) => BLADES.map((bar, n) => (n % 2 === who ? bar : []));
/** And what the first says when they are chasing each other. The other says it after, an octave down. */
const CHASE = tune(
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
  "13:2 15:2 18:2 15:2 13:2",
  "18:6 -:4"
);

/**
 * THE SHEARS. Two, one, two, and very quick. One of them says something, and bows, and the other says it back
 * with a turn in it. On the front they pluck and on the back they bow. When there is only one of them left it
 * plays both parts at once: the tune, and the tune seen from behind, going the other way.
 */
export const SHEARS: Zone = place({
  bpm: 138,
  groups: [4, 2, 4],
  foot: 4,
  riff: [4, 7, 9, 8, 6, 7, 5, 7],
  climb: [0, 1, 3, 4, 8, 10, 11, 14],
  alone: 4,
  sides: {
    front: { lead: "guitar", second: "harp", tap: "mute", chords: "roll", time: "hat", bright: 9500, loud: 0.88 },
    back: { lead: "fiddle", second: "reed", tap: "harp", chords: "bows", time: "shaker", bright: 6800 },
  },
  form: [
    page(
      {
        press: [0, 1],
        bars: BLADE_CHORDS,
        tune: turnsOf(0),
        second: turnsOf(1),
        tap: [0, _, 3, 1, _],
        four: [0, 3, 1, 4],
        low: ["0...2.1...", "0...1...>."],
        kit: ["k...s.k.g.", "k.g.s...gg"],
        fill: ["k.hhm.l.ss"],
      },
      { tap: [0, 3, _, 1, 4], kit: ["f...p.f.q.", "f.q.p...q."], fill: ["f.p.p.f.pp"] }
    ),
    // After you. No, after you.
    page(
      {
        press: [0, 1],
        bars: bars(
          Eb,
          [5, aeolian],
          [6, aeolian],
          [0, aeolian],
          [0, aeolian],
          [5, aeolian],
          [6, aeolian],
          [2, aeolian],
          [2, aeolian],
          [3, aeolian],
          [3, aeolian],
          [0, aeolian],
          [0, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor, "hung"]
        ),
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
          "13:4 15:2 18:4",
          "15:6 -:4"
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
          "11:10",
          "-:10"
        ),
        tap: [0, 1, 3, 1, 4],
        weave: [5, _, 4, _, _, 3, _],
        four: [0, 4, 3, 1],
        low: ["0...1.0.1.", "0...2.1.>."],
        kit: ["k.g.s.k.gk", "k.g.s.g.s."],
        fill: ["k.shhmmlss"],
      },
      { tap: [4, _, 3, 1, 3], kit: ["f.q.p.f.qf", "f.q.p.q.p."], fill: ["f.ppf.ppf."] }
    ),
    // One of them is down. The other walks round, slowly, and takes up both.
    page(
      {
        with: { front: { lead: "harp" } },
        press: [1, 1],
        bars: bars(
          Eb,
          [5, aeolian],
          [5, aeolian],
          [2, aeolian],
          [2, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune("16:10", "14:6 12:4", "13:10", "11:6 9:4", "12:10", "10:6 12:4", "11:10", "13:6 -:4"),
        second: tune("-:10", "-:4 16:2 19:4", "-:10", "-:4 13:2 16:4", "-:10", "-:4 14:2 17:4", "-:10", "-:4 15:2 18:4"),
        tap: [0, _, _, 1, _],
        low: ["0.........", "0.....1..."],
        kit: ["k.........", "k...r...r."],
        fill: ["k.s.s.ssss"],
      },
      { tap: [3, _, _, 1, _], kit: ["f.........", "f...q...q."], fill: ["f.p.p.pppp"] }
    ),
    page(
      {
        press: [1, 2],
        bars: bars(
          Eb,
          [0, aeolian],
          [0, aeolian],
          [6, aeolian],
          [6, aeolian],
          [5, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [0, aeolian],
          [0, aeolian],
          [6, aeolian],
          [6, aeolian],
          [5, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: CHASE,
        second: echoed(CHASE),
        tap: [0, 3, 1, 4, 3],
        weave: [5, _, 4, 6, _, 3, _],
        four: [0, 3, 1, 5],
        low: ["0.0.1.2.1.", "0.0.2.1.>."],
        kit: ["k.gks.k.gk", "k.gks.g.s."],
        fill: ["k.shhmmlss", "s.ks.ks.ss"],
      },
      { tap: [4, 1, 3, 0, 3], kit: ["b.dbp.b.db", "b.dbp.d.p."], fill: ["b.pbp.bppp"] }
    ),
    // Both at once.
    page(
      {
        press: [2, 2],
        bars: BLADE_CHORDS,
        tune: BLADES,
        second: over(BLADE_CHORDS, BLADES),
        tap: [0, 4, 3, 1, 5],
        weave: [6, _, 5, _, 4, _, 3],
        four: [0, 3, 1, 5],
        low: ["0.0.1.0.2.", "0.0.2.1.>."],
        kit: ["k.k.s.kkg.", "k.k.s.g.ss"],
        fill: ["k.shhmmlss", "s.ks.kssss"],
      },
      { second: BLADES, tap: [5, 1, 3, 4, 0], kit: ["b.b.p.bbd.", "b.b.p.d.pp"], fill: ["b.pbp.pppp"] }
    ),
  ],
});

/**
 * COMPASS. Three in a bar and one of them longer than the others is what a waltz is, and hers has no time for that: they are all
 * exactly as long as each other. It goes right round the circle, from home by fourths and back to home,
 * and off again without a breath. In the middle, where she thinks a great deal of herself, it is in the major.
 */
export const COMPASS: Zone = place({
  bpm: 184,
  groups: [4, 4, 4],
  foot: 4,
  riff: [4, 7, 9, 11, 9, 10, 7, 5],
  climb: [0, 1, 3, 4, 7, 8, 11, 14],
  alone: 2,
  sides: {
    front: { lead: "guitar", second: "harp", tap: "harp", chords: "strum", time: "hat", bright: 9000, loud: 0.88 },
    back: { lead: "fiddle", second: "cello", tap: "tine", chords: "bows", time: "brush", bright: 6500, loud: 0.84 },
  },
  form: [
    page(
      {
        press: [0, 2],
        bars: bars(
          Ab,
          [0, aeolian],
          [0, aeolian],
          [3, aeolian],
          [3, aeolian],
          [6, aeolian],
          [6, aeolian],
          [2, aeolian],
          [2, aeolian],
          [5, aeolian],
          [5, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [0, aeolian],
          [4, harmonicMinor]
        ),
        tune: tune(
          "4:4 7:4 9:4",
          "11:8 9:4",
          "10:4 7:4 10:4",
          "12:8 10:4",
          "8:4 10:4 13:4",
          "15:8 13:4",
          "13:4 11:4 9:4",
          "~11:12",
          "12:4 9:4 7:4",
          "9:8 7:4",
          "10:4 7:4 5:4",
          "7:8 5:4",
          "6:4 8:4 11:4",
          "^13:8 11:4",
          "14:8 11:4",
          "8:8 -:4"
        ),
        tap: [0, _, 3, 4, 3, 4],
        four: [0, 3, 1, 4],
        low: ["0...1...1...", "2...1...>..."],
        kit: ["k...g.s.g.s.", "k...g.s.g.gg"],
        fill: ["k..gs.s.hmls"],
      },
      { tap: [0, _, 4, 3, 4, 3], kit: ["f...w...w...", "f...w...w.q."], fill: ["f...w.w.p.pp"] }
    ),
    // Two against three: one leg, and then the other.
    page(
      {
        press: [0, 1],
        bars: bars(
          Ab,
          [0, aeolian],
          [0, aeolian],
          [3, aeolian],
          [3, aeolian],
          [6, aeolian],
          [6, aeolian],
          [2, aeolian],
          [2, aeolian],
          [5, aeolian],
          [5, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [0, aeolian],
          [4, harmonicMinor, "hung"]
        ),
        tune: tune(
          "14:6 11:6",
          "9:6 11:6",
          "12:6 10:6",
          "12:6 14:6",
          "13:6 10:6",
          "8:6 10:6",
          "11:6 9:6",
          "11:6 13:6",
          "16:6 14:6",
          "12:6 14:6",
          "14:6 12:6",
          "10:6 12:6",
          "11:6 13:6",
          "15:6 13:6",
          "~14:12",
          "11:8 -:4"
        ),
        tap: [0, 1, 3, 0, 4, 3],
        weave: [5, _, 4, _],
        four: [0, 4, 3, 1],
        low: ["0.....1.....", "2.....1...>."],
        kit: ["k.g.gks.g.g.", "k.g.gks.g.s."],
        fill: ["k.g.hhm.l.ss"],
      },
      { tap: [4, 3, 1, 4, 3, 1], kit: ["f.q.w.f.q.w.", "f.q.w.f.w.p."], fill: ["f.w.p.f.p.pp"] }
    ),
    // One leg planted. She is looking at you along the other.
    page(
      {
        press: [1, 1],
        bars: bars(
          Ab,
          [0, aeolian],
          [0, aeolian],
          [0, aeolian],
          [0, aeolian],
          [5, aeolian],
          [5, aeolian],
          [3, aeolian],
          [3, aeolian],
          [5, aeolian],
          [5, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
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
    ),
    // Oh, she is good.
    page(
      {
        press: [1, 2],
        bars: bars(
          Ab,
          [0, ionian],
          [0, ionian],
          [4, ionian],
          [4, ionian],
          [5, ionian],
          [5, ionian],
          [2, ionian],
          [2, ionian],
          [3, ionian],
          [3, ionian],
          [0, ionian],
          [0, ionian],
          [1, ionian],
          [1, ionian],
          [4, ionian],
          [4, ionian, "hung"]
        ),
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
    ),
    // Right round, and right round again.
    page(
      {
        press: [2, 2],
        bars: bars(
          Ab,
          [0, aeolian],
          [0, aeolian],
          [6, aeolian],
          [6, aeolian],
          [5, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [0, aeolian],
          [0, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor],
          [0, aeolian],
          [4, harmonicMinor]
        ),
        tune: tune(
          "14:2 16:2 14:2 11:2 9:2 11:2",
          "14:4 11:4 9:4",
          "13:2 15:2 13:2 10:2 8:2 10:2",
          "13:4 10:4 8:4",
          "12:2 14:2 12:2 9:2 7:2 9:2",
          "12:4 9:4 7:4",
          "11:2 13:2 11:2 8:2 6:2 8:2",
          "11:4 8:4 13:4",
          "14:2 11:2 14:2 16:2 14:2 16:2",
          "16:8 14:4",
          "14:2 12:2 14:2 17:2 14:2 17:2",
          "17:8 14:4",
          "15:2 13:2 11:2 13:2 15:2 13:2",
          "~15:8 13:4",
          "14:4 11:4 9:4",
          "8:8 -:4"
        ),
        second: tune(
          "4:12",
          "7:12",
          "3:12",
          "6:12",
          "5:12",
          "9:12",
          "4:12",
          "6:12",
          "4:12",
          "7:12",
          "5:12",
          "7:12",
          "4:12",
          "8:12",
          "4:12",
          "6:8 -:4"
        ),
        tap: [0, 3, 1, 4, 3, 5],
        weave: [6, _, 5, 4, _],
        four: [0, 3, 1, 5],
        low: ["0.0.1.0.2.1.", "0.0.2.1.0.>."],
        kit: ["k.g.s.k.s.gk", "k.g.s.k.s.gs"],
        fill: ["k.shhhmmmlss"],
      },
      { tap: [5, 1, 4, 3, 0, 3], kit: ["b.d.w.b.p.db", "b.d.w.b.p.dp"], fill: ["b.pbbpbbpppp"] }
    ),
  ],
});

/** A bar of BLOT, in sixteenths. */
const FOLD = 26;
const BLOT_HALF = tune(
  "11:4 14:6 11:6 9:6 7:4",
  "10:4 12:6 14:6 12:6 10:4",
  "12:4 14:6 12:6 9:6 7:4",
  "13:4 12:6 10:6 8:6 6:4",
  "8:4 10:6 12:6 10:4 8:2 6:4",
  "7:4 9:6 12:6 9:6 7:4",
  "7:4 5:6 3:6 5:6 7:4",
  "9:4 8:6 7:6 4:10"
);
/** Half of what goes under it; then the same back again. And two the same are one, twice as wide. */
const wings = (...half: Parameters<typeof bars>[1][]) => bars(Db, ...half, ...[...half].reverse());

/**
 * BLOT. Thirteen, with a fold down the middle of the bar and another down the middle of every eight. The second half is
 * the first half back to front, chords and all, so it always ends where it began, going the other way. When it is hard pressed it
 * plays its tune forwards and backwards at the same time.
 */
export const BLOT: Zone = place({
  bpm: 164,
  groups: [4, 6, 6, 6, 4],
  foot: 4,
  riff: [4, 7, 9, 8, 8, 9, 7, 4],
  climb: LOW_MINOR,
  alone: 2,
  sides: {
    front: { lead: "wood", second: "harp", tap: "harp", chords: "roll", time: "shaker", bright: 6500, loud: 0.9 },
    back: { lead: "cello", second: "tube", tap: "tine", chords: "choir", time: "brush", bright: 4800, loud: 0.88 },
  },
  form: [
    page(
      {
        press: [0, 2],
        bars: wings([0, aeolian], [5, aeolian], [3, aeolian], [6, harmonicMinor, "dim"]),
        tune: folded(tune("4:4 7:6 9:6 8:6 7:4", "9:4 7:6 5:6 7:6 9:4", "10:4 9:6 7:6 5:6 3:4", "6:4 8:6 10:6 12:6 10:4"), FOLD),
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
    ),
    page(
      {
        press: [0, 1],
        bars: wings([6, aeolian], [2, aeolian], [5, aeolian], [4, harmonicMinor]),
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
    ),
    // It opens, and shuts.
    page(
      {
        with: { front: { lead: "tine" }, back: { lead: "tube" } },
        press: [1, 1],
        bars: wings([0, dorian], [5, aeolian], [3, dorian], [6, harmonicMinor, "dim"]),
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
    ),
    // Wings, very fast.
    page(
      {
        press: [1, 2],
        bars: wings([0, aeolian], [6, aeolian], [5, aeolian], [4, harmonicMinor]),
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
    ),
    // Forwards and backwards at once.
    page(
      {
        press: [2, 2],
        bars: wings([0, aeolian], [3, aeolian], [5, aeolian], [6, harmonicMinor, "dim"]),
        tune: BLOT_HALF,
        second: crab(BLOT_HALF, FOLD),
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
    ),
  ],
});

/** Where in the bar he comes down, and nobody else may be: the third beat, of four. */
const HOLE = [8, 12] as const;
/** How a clerk plays a march: dots on everything. */
const DOTTED = tune(
  "4:3 4:1 7:4 -:8",
  "4:3 4:1 7:4 -:8",
  "5:3 5:1 9:4 -:8",
  "5:3 5:1 9:4 -:8",
  "5:3 5:1 7:4 -:8",
  "5:3 5:1 7:4 -:8",
  "6:3 6:1 8:4 -:8",
  "6:3 6:1 4:4 -:8"
);

/**
 * THE STAMP. Left, right, nothing, right. An official march, with a hole in the middle of every bar exactly as wide as he is. Nobody
 * plays in it: `band.untilGap` says when the next one is, and what falls in it is him.
 */
export const STAMP: Zone = place({
  bpm: 116,
  groups: [4, 8, 4],
  foot: 4,
  riff: [4, 4, 7, 9, 8, 8, 6, 4],
  climb: [0, 1, 3, 4, 7, 8, 11, 14],
  alone: 1,
  gap: HOLE,
  sides: {
    front: { lead: "guitar", second: "wood", tap: "mute", chords: "strum", time: "hat", bright: 8500 },
    back: { lead: "pipes", second: "cello", tap: "wood", chords: "bows", bright: 4800, loud: 1.15 },
  },
  form: [
    page(
      {
        press: [0, 2],
        bars: bars(
          Gb,
          [0, aeolian],
          [4, harmonicMinor],
          [0, aeolian],
          [4, harmonicMinor],
          [3, aeolian],
          [0, aeolian],
          [5, aeolian],
          [4, harmonicMinor]
        ),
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
    ),
    // Every march has a middle where the brass is told to be charming.
    page(
      {
        press: [0, 1],
        bars: bars(
          Gb,
          [2, aeolian],
          [6, aeolian],
          [5, aeolian],
          [2, aeolian],
          [3, aeolian],
          [0, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune(
          "13:6 11:2 -:4 9:4",
          "13:6 10:2 -:4 8:4",
          "12:6 9:2 -:4 7:4",
          "9:6 11:2 -:4 13:4",
          "14:6 12:2 -:4 10:4",
          "11:6 9:2 -:4 7:4",
          "8:6 11:2 -:4 13:4",
          "15:6 13:2 -:8"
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
    ),
    // Please wait.
    page(
      {
        press: [1, 1],
        bars: bars(
          Gb,
          [0, aeolian],
          [0, aeolian],
          [0, aeolian],
          [0, aeolian],
          [5, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune("7:4 -:8 7:4", "7:4 -:12", "9:4 -:8 9:4", "9:4 -:12", "12:4 -:8 12:4", "9:4 -:12", "13:4 -:8 13:4", "15:4 -:12"),
        tap: [_, _, 1, _, _, _, 1, _],
        low: ["0...-.......0...", "0...-..........."],
        kit: ["k...r.......r...", "k...r.......r.r."],
        fill: ["k...s.ss....ssss"],
      },
      { tap: [_, _, 3, _, _, _, 3, _], kit: ["f...q.......q...", "f...q.......q.q."], fill: ["f...p.pp....pppp"] }
    ),
    // In triplicate.
    page(
      {
        press: [1, 2],
        bars: bars(
          Gb,
          [0, aeolian],
          [6, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [0, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune(
          "14:2 14:2 11:2 9:2 -:4 11:4",
          "13:2 13:2 10:2 8:2 -:4 10:4",
          "12:2 12:2 9:2 7:2 -:4 9:4",
          "11:2 11:2 8:2 6:2 -:4 8:4",
          "14:2 14:2 16:2 14:2 -:4 11:4",
          "17:2 17:2 14:2 12:2 -:4 14:4",
          "15:2 15:2 13:2 11:2 -:4 13:4",
          "15:4 13:4 -:8"
        ),
        tap: [0, 3, 4, 3, _, _, 5, 4],
        low: ["0.0.1.0.-...2.1.", "0.0.1.0.-...1.>."],
        kit: ["k.kgs.kg....k.sg", "k.kgs.kg....s.ss"],
        fill: ["k.s.hhmm....llss"],
      },
      { tap: [3, 1, 0, 1, _, _, 4, 3], kit: ["b.bdp.bd....b.pd", "b.bdp.bd....p.pp"], fill: ["b.p.ppbb....pppp"] }
    ),
    // Over it goes a hymn.
    page(
      {
        press: [2, 2],
        bars: bars(
          Gb,
          [0, aeolian],
          [0, aeolian],
          [5, aeolian],
          [5, aeolian],
          [3, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
        tune: tune("7:12 4:4", "9:12 7:4", "9:12 12:4", "14:12 12:4", "14:12 12:4", "17:12 14:4", "15:12 13:4", "11:8 -:8"),
        second: DOTTED,
        tap: [0, 1, 0, 3, _, _, 4, 1],
        low: ["0.0.0.1.-...2.1.", "0.0.0.1.-...1.>."],
        kit: ["k.kks.kk....k.sk", "k.kks.kk....s.ss"],
        fill: ["k.kks.ss....ssss"],
      },
      { tap: [1, 0, 3, 0, _, _, 3, 4], kit: ["B.bbp.bb....b.pb", "B.bbp.bb....p.pp"], fill: ["B.bbp.pp....pppp"] }
    ),
  ],
});

/**
 * THE HAND. Five slow beats, one to a finger, and nobody in the band has to hurry any more, because this is who made them. It is
 * the theme with all the room there is round it. It gets no faster. There is more and more of it, and then, when it opens, there
 * is hardly any: the theme the right way up, in the major, and for the first time it is allowed to come home.
 */
export const HAND: Zone = place({
  bpm: 84,
  groups: [4, 4, 4, 4, 4],
  foot: 4,
  riff: [4, 7, 9, 9, 7, 10, 9, 7],
  climb: [0, 1, 3, 4, 7, 8, 10, 11],
  alone: 2,
  sides: {
    front: { lead: "harp", second: "guitar", tap: "harp", chords: "strum", time: "ride", bright: 7000, loud: 1.25 },
    back: { lead: "cello", second: "fiddle", tap: "tine", chords: "choir", bright: 5000, loud: 0.92 },
  },
  form: [
    page(
      {
        press: [0, 1],
        bars: bars(
          B,
          [0, aeolian],
          [5, aeolian],
          [3, aeolian],
          [4, harmonicMinor],
          [0, aeolian],
          [6, aeolian],
          [3, dorian],
          [4, harmonicMinor]
        ),
        tune: tune("4:8 7:4 9:8", "9:12 7:8", "10:8 9:4 7:8", "8:16 -:4", "4:8 7:4 11:8", "10:12 8:8", "12:8 10:4 7:8", "8:12 6:8"),
        tap: [0, _, 1, _, 3, _, 4, _, 3, 1],
        four: [0, 3, 1, 4],
        low: ["0...........1.......", "0...........1.....>."],
        kit: ["B.......d...b.....d.", "B.......d...b...d.d."],
        fill: ["B...h...m...l...m.l."],
      },
      { tap: [4, _, 3, _, 1, _, 3, _, 5, _], kit: ["B...........f.......", "B...........f...q.q."], fill: ["B.......f...f...f.f."] }
    ),
    // One finger after another.
    page(
      {
        with: { front: { lead: "guitar", second: "harp" } },
        press: [0, 1],
        bars: bars(
          B,
          [5, aeolian],
          [6, aeolian],
          [0, aeolian],
          [0, aeolian],
          [3, aeolian],
          [0, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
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
    ),
    // It smooths the page flat.
    page(
      {
        press: [1, 1],
        bars: bars(B, [0, aeolian], [5, aeolian], [3, aeolian], [4, harmonicMinor]),
        tune: tune("7:20", "9:20", "10:20", "8:12 11:8"),
        tap: [0, _, _, _, 1, _, _, _, 3, _],
        low: ["0...................", "0.................>."],
        kit: ["B...................", "B...............d.d."],
        fill: ["B...h...m...l...s.ss"],
      },
      { tap: [3, _, _, _, 4, _, _, _, 1, _], kit: ["B...................", "B...............q.q."], fill: ["B...f...f...f...p.pp"] }
    ),
    // Two of them.
    page(
      {
        press: [1, 2],
        bars: bars(
          B,
          [0, aeolian],
          [6, aeolian],
          [5, aeolian],
          [4, harmonicMinor],
          [0, aeolian],
          [3, aeolian],
          [5, aeolian],
          [4, harmonicMinor]
        ),
        tune: tune("14:12 11:8", "13:12 10:8", "12:12 9:8", "11:12 13:8", "14:8 11:4 9:8", "12:12 14:8", "14:12 12:8", "13:12 11:8"),
        second: tune(
          "7:4 8:4 9:4 8:4 7:4",
          "6:4 8:4 10:4 8:4 6:4",
          "5:4 7:4 9:4 7:4 5:4",
          "6:4 8:4 11:4 8:4 6:4",
          "7:4 8:4 9:4 11:4 9:4",
          "7:4 10:4 12:4 10:4 7:4",
          "9:4 7:4 5:4 7:4 9:4",
          "8:4 6:4 4:4 6:4 8:4"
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
    ),
    // Everything it has.
    page(
      {
        press: [2, 2],
        bars: bars(
          B,
          [5, aeolian],
          [6, aeolian],
          [0, aeolian],
          [2, aeolian],
          [5, aeolian],
          [6, aeolian],
          [4, harmonicMinor],
          [4, harmonicMinor]
        ),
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
    ),
    // And it opens. It is the two who were at the bottom of the box, when you first landed there.
    page(
      {
        press: [3, 3],
        with: { front: { lead: "tine", chords: "roll" }, back: { lead: "reed", tap: "harp", chords: "bows" } },
        bars: bars(B, [0, ionian], [5, ionian], [3, ionian], [4, ionian], [0, ionian], [3, ionian], [4, ionian, "hung"], [0, ionian]),
        tune: tune("4:8 7:4 9:8", "9:8 7:4 5:8", "10:8 9:4 7:8", "8:20", "4:8 7:4 11:8", "12:8 10:4 7:8", "8:8 9:4 8:8", "7:20"),
        tap: [0, _, 1, _, 3, _, 4, _, 3, _],
        low: ["0...................", "0.................>."],
        kit: [],
      },
      { tap: [4, _, 3, _, 1, _, 3, _, 1, _], kit: [] }
    ),
  ],
});
