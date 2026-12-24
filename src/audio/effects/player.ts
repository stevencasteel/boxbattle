/** The player: what they do with their feet, what they strike, and what happens to them. */
import { band } from "../band";
import { CHORDS, RHYTHM, chordPitch, hz } from "../harmony";
import { drum, edge, mallet, wood } from "../instruments/percussion";
import { chug, pluck } from "../instruments/strings";
import { hiss, tone } from "../instruments/tones";
import { effect } from "./sound";

export const player = {
  /** Breath, and a finger drawn up a string: home to the fifth, or from there to the octave. */
  jump: effect((s, double: boolean) => {
    const [from, to] = double ? [s.degree(4, 1), s.degree(7, 1)] : [s.degree(0, 1), s.degree(4, 1)];
    // The same two notes every time. It is the hand, and the breath, that differ.
    tone(s, { freq: from, to, glide: s.about(0.07, 0.2), dur: 0.13, level: s.about(0.23, 0.1), attack: 0.006, decay: s.about(0.115, 0.1) });
    const breath = s.about(1, 0.22);
    hiss(s, { freq: 900 * breath, to: 2200 * breath, q: 0.8, level: s.about(0.13, 0.25), attack: 0.008, decay: s.about(0.08, 0.2) });
  }),

  /**
   * Feet, on something. `hard` from 0 to 1, and it is 1 for anything more than a hop; so how `far` it has come, 0 to 1
   * as well, is what the weight goes by. A jump sounds as if it weighed nothing much. From the top of the room there is a floor
   * under it, and a little of the floor comes up.
   */
  land: effect<[hard: number, far?: number]>((s, hard, far = 0.4) => {
    drum(s, { freq: s.chord(CHORDS), level: s.about(0.16 + hard * (0.12 + 0.2 * far), 0.07), decay: 0.09 + 0.09 * far });
    const sole = s.about(1, 0.18) * (1.1 - 0.3 * far);
    hiss(s, {
      freq: 700 * sole,
      to: 420 * sole,
      q: 0.8,
      level: s.about(0.12 + hard * 0.12, 0.2),
      attack: 0.001,
      decay: 0.045 + 0.03 * far,
    });
    const heavy = (far - 0.5) * 2;
    if (heavy <= 0) return;
    drum(s, { freq: s.chord(CHORDS) / 2, level: 0.26 * heavy, decay: 0.12 + 0.14 * heavy });
    hiss(s, { freq: 1500, to: 600, q: 0.7, level: 0.2 * heavy, at: 0.04, attack: 0.02, decay: 0.05 + 0.12 * heavy });
  }),

  /** Gone, and the air closing up behind. */
  dash: effect((s) => {
    const air = s.about(1, 0.14);
    hiss(s, { freq: 600 * air, to: 2800 * air, q: 0.9, level: s.about(0.6, 0.1), attack: 0.012, decay: s.about(0.17, 0.12) });
    tone(s, { freq: s.degree(7, 1), to: s.degree(0, 1), dur: 0.16, level: 0.12, attack: 0.01, decay: 0.14 });
  }),

  /** Air. If it lands there will be something to hear, so this is only as loud as a miss. Every other one comes `back` the other way. */
  swing: effect((s, back: boolean) => {
    const air = s.about(back ? 0.82 : 1.08, 0.09);
    hiss(s, {
      freq: 2600 * air,
      to: 900 * air,
      q: 1,
      level: s.about(0.34, 0.12),
      attack: back ? 0.018 : 0.011,
      decay: s.about(0.085, 0.15),
    });
  }),

  /** Anything else you strike: in tune with the band, and always the same, so it never sounds like getting anywhere. */
  strike: effect((s, on: "king" | "shield" | "mote" | "shot" | "steel", x: number) => {
    s.from(x);
    edge(s, { level: 0.5 });
    if (on === "king") {
      chug(s, { low: CHORDS, notes: [0, 1, 2], level: 0.37, ring: 0.13 });
      drum(s, { freq: s.chord(CHORDS), level: 0.42, decay: 0.18 });
    } else if (on === "shield") {
      // Glass in the way: shorter, and with a chink to it.
      chug(s, { low: CHORDS, notes: [0, 2], level: 0.44, ring: 0.06 });
      mallet(s, { freq: s.chord(CHORDS + 36, 1), level: 0.1, decay: 0.2, send: 0.3 });
      drum(s, { freq: s.chord(CHORDS), level: 0.3, decay: 0.1 });
    } else if (on === "steel") {
      chug(s, { low: RHYTHM, notes: [0, 2], level: 0.43, ring: 0.09 });
      const f = s.chord(RHYTHM + 12);
      for (const p of [1, 2.76, 5.4]) tone(s, { wave: "triangle", freq: f * p, dur: 0.26, level: 0.17 / p, attack: 0.001, decay: 0.24 });
    } else {
      const big = on === "mote";
      chug(s, { low: RHYTHM, notes: [0, 2], level: big ? 0.42 : 0.37, ring: 0.08 });
      wood(s, { freq: s.chord(RHYTHM + (big ? 0 : 12), big ? 0 : 1), level: big ? 0.42 : 0.3, decay: 0.2 });
    }
  }),

  /** Two strings that don't agree, and the wind knocked out of you. */
  hurt: effect(
    (s) => {
      const root = chordPitch(s.bar, RHYTHM, 0);
      // Not the one note that is being kept back, all the same.
      const third = s.mode.root + 4;
      [0, 1, 6].forEach((d, i) =>
        pluck(s, { midi: root - 12 + d + +((root + d - third) % 12 === 0), at: i * 0.012, level: 0.24, ring: 0.2, send: 0.3, bend: 0.985 })
      );
      drum(s, { freq: hz(root - 13), level: 0.6, decay: 0.3 });
      hiss(s, { filter: "lowpass", freq: 1500, to: 220, q: 0.7, level: 0.5, attack: 0.001, decay: 0.16 });
    },
    () => band.hush(0.15, 0.9)
  ),

  /** The last of the edges, and you with them. */
  shatter: effect((s) => {
    [7, 5, 2, 0].forEach((d, i) => mallet(s, { freq: s.degree(d, 2), at: i * 0.1, level: 0.2, decay: 0.7, send: 0.4 }));
    hiss(s, { filter: "highpass", freq: 3000, q: 0.7, level: 0.2, attack: 0.001, decay: 0.35 });
  }),

  /** An edge back. */
  heal: effect((s) => {
    mallet(s, { freq: s.degree(4, 3), at: 0.32, level: 0.12, decay: 0.6, send: 0.4 });
    mallet(s, { freq: s.degree(7, 3), at: 0.4, level: 0.14, decay: 0.9, send: 0.4 });
  }),
};
