/** The solids he folds out of flat card, late on, and the one that won't go. */
import { BASS } from "../harmony";
import { card, drum, edge, wood } from "../instruments/percussion";
import { hiss, tone } from "../instruments/tones";
import { effect, single } from "./sound";

export const solids = {
  /**
   * A thumbnail down a crease, and the card clicking over: the `k`th of `n`, and each is a step higher. Where there are a lot
   * of them it is one long run up from low down, and none of it is loud.
   */
  crease: single((s, k: number, x: number, n: number) => {
    s.small();
    s.from(x);
    const few = Math.min(1, 7 / n);
    const up = (k * 5) / Math.max(5, n);
    hiss(s, { freq: 2300 + 260 * up, to: 3600 + 320 * up, q: 2.6, level: 0.9 * few, attack: 0.012, decay: 0.045 });
    wood(s, { freq: s.degree(k, n > 8 ? 0 : 1), at: 0.02, level: 0.24 + 0.18 * few, decay: 0.09 });
    edge(s, { at: 0.02, level: 0.3 * few });
  }, 0.07),

  /** An empty box going over on to its next side. The more sides it has the less there is in each: `heft` is 1 for a cube. */
  tumble: single((s, x: number, heft: number) => {
    s.small();
    s.from(x);
    drum(s, { freq: s.chord(BASS + 12), level: 0.55 * heft, decay: 0.05 + 0.08 * heft });
    card(s, { level: 0.2 + 0.3 * heft, freq: 330 - 120 * heft });
    hiss(s, { filter: "lowpass", freq: 420, q: 0.7, level: 0.4 * heft, attack: 0.002, decay: 0.07 });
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
