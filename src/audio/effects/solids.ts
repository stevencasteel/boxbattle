/** The solids he folds out of flat card, late on, and the one that won't go. */
import { BASS } from "../harmony";
import { card, drum, edge, wood } from "../instruments/percussion";
import { hiss, tone } from "../instruments/tones";
import { effect, single } from "./sound";

export const solids = {
  /** A thumbnail down a crease, and the card clicking over: the `k`th of them, and each is higher. */
  crease: effect((s, k: number, x: number) => {
    s.from(x);
    hiss(s, { freq: 2300 + 260 * k, to: 3600 + 320 * k, q: 2.6, level: 0.9, attack: 0.012, decay: 0.045 });
    wood(s, { freq: s.degree(k, 1), at: 0.02, level: 0.42, decay: 0.09 });
    edge(s, { at: 0.02, level: 0.3 });
  }),

  /** An empty box going over on to its next side. */
  tumble: single((s, x: number) => {
    s.from(x);
    drum(s, { freq: s.chord(BASS + 12), level: 0.55, decay: 0.13 });
    card(s, { level: 0.5, freq: 210 });
    hiss(s, { filter: "lowpass", freq: 420, q: 0.7, level: 0.4, attack: 0.002, decay: 0.07 });
  }),

  /** All the air in it, let out; and the sides of it coming down flat. */
  deflate: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 1900, to: 380, q: 0.8, level: 1.1, attack: 0.03, decay: 0.42 });
    tone(s, { freq: s.degree(4, 1), to: s.degree(0, 1), glide: 0.3, dur: 0.34, level: 0.16, attack: 0.04, decay: 0.28 });
    [0.13, 0.19, 0.24].forEach((d, i) => card(s, { at: d, level: 0.5 - i * 0.1, freq: 260 - i * 30 }));
  }),

  /** Something that won't go. Every note of the chord and the one next door to it, cut up small; `u` is how badly. */
  glitch: single((s, u: number, x: number) => {
    s.from(x);
    [0, 2, 4, 7].forEach((d, i) => {
      const f = s.degree(d, 1);
      const at = i * 0.021;
      tone(s, {
        wave: "square",
        freq: f,
        to: f * (1 + (i % 2 ? 0.06 : -0.05) * (1 + u)),
        glide: 0.05,
        at,
        dur: 0.07,
        level: 0.07 + 0.05 * u,
        attack: 0.001,
        decay: 0.06,
      });
    });
    hiss(s, { freq: 5200, to: 1700, q: 5, level: 0.5 * u, at: 0.03, attack: 0.001, decay: 0.03 });
  }),

  /** And it doesn't. All of it, down a flight of stairs. */
  collapse: effect((s, x: number) => {
    s.from(x);
    for (let i = 0; i < 8; i++) {
      const at = 0.055 * i + 0.012 * i * i;
      wood(s, { freq: s.degree(9 - i, 0), at, level: 0.5 - i * 0.035, decay: 0.11 });
      card(s, { at, level: 0.55, freq: 320 - i * 22 });
    }
    hiss(s, { freq: 1500, to: 260, q: 0.7, level: 1.2, at: 0.1, attack: 0.05, decay: 0.7 });
  }),
};
