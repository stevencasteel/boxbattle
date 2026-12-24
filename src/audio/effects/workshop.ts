/** The king at his bench, building himself up: tape and tin, then glass. And coming apart again. */
import { card, crackle, drum, edge, wood } from "../instruments/percussion";
import { hiss, tone } from "../instruments/tones";
import { effect } from "./sound";

export const workshop = {
  /** A length of tape coming off the roll, and bitten through. */
  tape: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 1500, to: 3400, q: 1.6, level: 1.3, attack: 0.03, decay: 0.2 });
    for (let i = 0; i < 6; i++) hiss(s, { freq: 2100 + i * 260, q: 3, level: 1.1, at: 0.02 + i * 0.03, attack: 0.001, decay: 0.02 });
    edge(s, { at: 0.24, level: 0.7 });
  }),

  /** Something slapped on, with the flat of the hand. */
  slap: effect((s, x: number, vel: number) => {
    s.from(x);
    card(s, { level: 0.7 * vel, freq: 260 });
    hiss(s, { freq: 1200, to: 700, q: 0.8, level: 1.9 * vel, attack: 0.001, decay: 0.05 });
  }),

  /** A staple, driven. */
  staple: effect((s, x: number) => {
    s.from(x);
    card(s, { level: 0.7, freq: 240 });
    edge(s, { level: 1.1 });
    hiss(s, { freq: 2600, q: 2, level: 1.1, at: 0.008, attack: 0.001, decay: 0.03 });
  }),

  /** A point held to the stone for a beat: the stone hums under it, and the sparks crackle. `fine` is how smooth it has got. */
  sharpen: effect((s, x: number, fine: number) => {
    s.from(x);
    const f = 92 + 46 * fine;
    tone(s, { wave: "sawtooth", freq: f, to: f * 0.94, dur: 0.3, level: 0.05, attack: 0.04, decay: 0.3 });
    hiss(s, { freq: 2300 + 2600 * fine, to: 1900 + 2400 * fine, q: 5, level: 0.5, attack: 0.03, decay: 0.3 });
    crackle(s, { at: 0.02, dur: 0.3, grains: 5, freq: 5200, level: 0.5 });
  }),

  /** Tin, prised off and dropped. */
  dropTin: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 1900, to: 3100, q: 5, level: 0.8, attack: 0.06, decay: 0.12 });
    [0.42, 0.55, 0.63].forEach((d, i) => {
      card(s, { at: d, level: 0.18 - i * 0.04, freq: 380 + i * 30 });
      hiss(s, { freq: 1500 + i * 200, q: 1.5, level: 0.4 - i * 0.1, at: d, attack: 0.001, decay: 0.06 });
    });
  }),

  /** A clean cut, all the way through something, and the two halves of it going their own ways. */
  cut: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 3200, to: 7000, q: 1.4, level: 1.6, attack: 0.02, decay: 0.12 });
    card(s, { at: 0.5, level: 0.7, freq: 220 });
    card(s, { at: 0.66, level: 0.5, freq: 280 });
  }),

  /** The `i`th leaf of him falling open: a barn door, and a note. */
  openFlap: effect((s, i: number) => {
    drum(s, { freq: 78 - i * 5, level: 0.8, decay: 0.3 });
    card(s, { level: 1, freq: 190 });
    hiss(s, { filter: "lowpass", freq: 700, to: 160, q: 0.7, level: 0.7, attack: 0.001, decay: 0.18 });
    wood(s, { freq: s.degree([0, 2, 4, 7][i] ?? 7, 0), at: 0.01, level: 0.55, decay: 0.5 });
  }),

  /** The fifth of them, which doesn't belong: nearly the note above, and it sags. */
  wrongNote: effect((s) => {
    const f = s.degree(4, 0) * 1.045;
    tone(s, { wave: "triangle", freq: f, to: f * 0.9, glide: 0.7, dur: 0.8, level: 0.2, attack: 0.004, decay: 0.75, hall: true });
    tone(s, { wave: "sawtooth", freq: f * 1.012, to: f * 0.88, glide: 0.5, dur: 0.5, level: 0.05, attack: 0.004, decay: 0.45 });
  }),

  /** Dark glass growing: small cracks, going up. `k` from 0 to 1. */
  growGlass: effect((s, k: number) => {
    crackle(s, { dur: 0.1, grains: 3, freq: 3600 + 2600 * k, level: 0.8 });
  }),

  /** One black plate shutting against the next. */
  shutPlate: effect((s, k: number) => {
    drum(s, { freq: 62 - k * 14, level: 0.6, decay: 0.35 });
    edge(s, { level: 0.8 });
  }),

  /** A blade of it coming away from him and going off, end over end. */
  loseGlass: effect((s, i: number) => {
    edge(s, { level: 0.7 });
    [0, 0.05, 0.12, 0.23].forEach((d, k) => {
      const f = 2600 + ((i * 3 + k * 5) % 7) * 310;
      tone(s, { freq: f, at: d, dur: 0.4, level: 0.09 - k * 0.018, attack: 0.001, decay: 0.36 - k * 0.06 });
      tone(s, { freq: f * 2.32, at: d, dur: 0.12, level: 0.03, attack: 0.001, decay: 0.1 });
    });
  }),
};
