/** The king's shield: its plates going, the last of them, and it closing again. */
import { band } from "../band";
import { LEAD, hz, pitch } from "../harmony";
import { makeRoom } from "../instruments/cue";
import { mallet } from "../instruments/percussion";
import { pluck } from "../instruments/strings";
import { hiss, tone } from "../instruments/tones";
import { effect } from "./sound";

export const shield = {
  /** A plate coming off his shield. Thin glass. */
  losePlate: effect((s) => {
    hiss(s, { filter: "highpass", freq: 5200, q: 0.7, level: 0.2, attack: 0.001, decay: 0.09 });
    [0, 0.034, 0.081].forEach((d, i) => hiss(s, { freq: 3600 + i * 900, q: 7, level: 0.34 - i * 0.07, at: d, attack: 0.001, decay: 0.09 }));
  }),

  /**
   * The plate that is tuned to bell `k` of `n`, answering it, from `x`: the same note a long way up, so soft that you
   * notice it when it stops. It comes up after the bell and trembles, because it is about to go.
   */
  answer: effect((s, k: number, n: number, x: number) => {
    const step = band.climb(k, n);
    const freq = hz(pitch(s.mode, LEAD, step)) * (step < 7 ? 4 : 2);
    s.from(x);
    for (const [off, level] of [
      [0.997, 0.016],
      [1.003, 0.016],
      [2.004, 0.006],
    ])
      tone(s, { freq: freq * off, at: 0.05, dur: 0.6, level, attack: 0.14, decay: 0.42 });
  }),

  /** The last of them. It all goes at once, and the whole band comes in through the gap. */
  shatter: effect(
    (s) => {
      const m = s.mode;
      makeRoom(s.mixer, 18);
      [0, 4, 7, 11, 16].forEach((d, i) => pluck(s, { midi: pitch(m, 40, d), at: i * 0.012, level: 0.36, ring: 1.5, send: 0.5 }));
      // Glass, falling: a handful of bright pieces, none of them on the beat.
      for (let i = 0; i < 5; i++)
        mallet(s, {
          freq: s.degree(18 - i + (i % 3) * 2, 2),
          at: 0.07 + i * 0.06 + Math.random() * 0.02,
          level: 0.07,
          decay: 0.4,
          send: 0.6,
        });
      tone(s, { freq: 140, to: 38, dur: 0.5, level: 0.6, attack: 0.002, decay: 0.42 });
      hiss(s, { filter: "highpass", freq: 3600, to: 7800, q: 0.6, level: 0.3, attack: 0.001, decay: 0.5 });
    },
    () => {
      band.hush(0.1, 0.42);
      band.breathe();
    }
  ),

  /**
   * It closes round him again: down, and shut. If it cost him something (`spent`) the band breaks off too, and
   * comes back somewhere else; and once he is down to his `last` it doesn't hold anything back.
   */
  close: effect<[n: number, spent: boolean, last: boolean]>(
    (s, n) => {
      hiss(s, { freq: 420, to: 3200, q: 1.4, level: 0.3, attack: 0.26, decay: 0.08 });
      for (let i = 0; i < Math.min(n, 11); i++)
        mallet(s, { freq: s.degree(Math.min(n, 11) - i + 3, 1), at: i * 0.028, level: 0.06, decay: 0.2, send: 0.3 });
      const at = 0.32;
      for (const m of [1, 1.5, 2.76])
        tone(s, { wave: "triangle", freq: 196 * m, at, dur: 0.5, level: 0.15 / m, attack: 0.001, decay: 0.42 });
      tone(s, { freq: 120, to: 48, at, dur: 0.3, level: 0.4, attack: 0.002, decay: 0.26 });
    },
    (_n, spent, last) => band.regroup(spent, last)
  ),
};
