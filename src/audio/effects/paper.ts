/** Paper and thread, whoever's it is. */
import { RHYTHM } from "../harmony";
import { card, crackle, drum, edge, wood } from "../instruments/percussion";
import { hiss, tone } from "../instruments/tones";
import { effect, single } from "./sound";

export const paper = {
  /** Something being folded up. */
  fold: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 2600, to: 1500, q: 1.1, level: 1.3, attack: 0.03, decay: 0.06 });
    card(s, { at: 0.085, level: 0.55 });
    // The nail run along the crease.
    hiss(s, { freq: 3300, to: 4300, q: 2.4, level: 1, at: 0.13, attack: 0.03, decay: 0.05 });
  }),

  /** Something folded coming undone, gladly. The `k`th of a few. */
  unfold: effect((s, k: number, x: number) => {
    s.from(x);
    crackle(s, { dur: 0.13, grains: 4, freq: 2500 + 220 * k, level: 2 });
    wood(s, { freq: s.chord(RHYTHM + 12), level: 0.55, decay: 0.12 });
    wood(s, { freq: s.chord(RHYTHM + 12, 1), at: 0.07, level: 0.55, decay: 0.14 });
    tone(s, { freq: 420, to: 880, glide: 0.12, at: 0.02, dur: 0.14, level: 0.26, attack: 0.02, decay: 0.1 });
  }),

  /** A needle going through, and pulling its thread after it. */
  stitch: effect((s, x: number) => {
    s.from(x);
    tone(s, { freq: 940, to: 300, glide: 0.03, dur: 0.05, level: 0.5, attack: 0.001, decay: 0.04 });
    hiss(s, { freq: 3000, q: 1.1, level: 2, attack: 0.001, decay: 0.018 });
    hiss(s, { freq: 900, to: 2900, q: 4, level: 2.4, at: 0.025, attack: 0.05, decay: 0.09 });
  }),

  /** Shears coming together. */
  snip: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 2600, to: 5600, q: 2, level: 1.5, attack: 0.05, decay: 0.02 });
    const at = 0.062;
    for (const m of [1, 1.51, 2.3])
      tone(s, { wave: "triangle", freq: 1870 * m, at, dur: 0.09, level: 0.24 / m, attack: 0.001, decay: 0.08 });
    edge(s, { at, level: 1.1 });
    card(s, { at, level: 0.4, freq: 420 });
  }),

  /** A press coming down through paper. */
  punch: effect((s, x: number) => {
    s.from(x);
    drum(s, { freq: 96, level: 0.5, decay: 0.2 });
    card(s, { level: 0.8, freq: 340 });
    hiss(s, { freq: 2300, to: 900, q: 0.7, level: 3, at: 0.006, attack: 0.001, decay: 0.05 });
    // What it cut out, dropping.
    card(s, { at: 0.15, level: 0.18, freq: 520 });
    card(s, { at: 0.2, level: 0.1, freq: 600 });
  }),

  /** A big page turning over. */
  turnPage: single((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 420, to: 1500, q: 0.7, level: 1.5, attack: 0.12, decay: 0.2 });
    crackle(s, { at: 0.05, dur: 0.2, grains: 5, freq: 2300, level: 1 });
    drum(s, { freq: 84, at: 0.27, level: 0.4, decay: 0.14 });
    hiss(s, { freq: 1100, to: 500, q: 0.8, level: 1.5, at: 0.27, attack: 0.001, decay: 0.07 });
  }),

  /** A place standing itself up out of the page. */
  popUp: effect((s) => {
    hiss(s, { freq: 380, to: 1700, q: 0.7, level: 1.3, attack: 0.16, decay: 0.2 });
    [0.06, 0.13, 0.19, 0.24, 0.28].forEach((d, i) => {
      card(s, { at: d, level: 0.36 + i * 0.05, freq: 240 + i * 46, out: s.at(260 + ((i * 370) % 520)) });
      hiss(s, { freq: 1700 + i * 260, q: 1.3, level: 0.9, at: d, attack: 0.002, decay: 0.03 });
    });
    drum(s, { freq: 98, at: 0.34, level: 0.32, decay: 0.2 });
  }),
};
