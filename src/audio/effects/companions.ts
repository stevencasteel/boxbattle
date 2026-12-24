/** The small ones who come along with you. */
import { hiss, tone } from "../instruments/tones";
import { single } from "./sound";

export const companions = {
  /** Very small, and pleased to see you. */
  hello: single((s, x: number) => {
    s.small();
    s.from(x);
    tone(s, { freq: 520, to: 790, dur: 0.07, level: 0.17, attack: 0.006, decay: 0.055 });
    tone(s, { freq: 640, to: 1050, at: 0.1, dur: 0.1, level: 0.2, attack: 0.006, decay: 0.08 });
  }),

  /** Well done. */
  cheer: single((s, x: number) => {
    s.small();
    s.from(x);
    tone(s, { freq: 560, to: 1120, glide: 0.09, dur: 0.13, level: 0.12, attack: 0.01, decay: 0.11 });
    hiss(s, { freq: 2400, q: 1.4, level: 0.4, attack: 0.004, decay: 0.04 });
  }),

  /** That looked sore. */
  wince: single((s, x: number) => {
    s.small();
    s.from(x);
    tone(s, { freq: 760, to: 430, dur: 0.13, level: 0.12, attack: 0.008, decay: 0.11 });
  }),
};
