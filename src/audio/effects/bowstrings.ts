/** The bowstrings you can stand on. */
import { CHORDS, chordPitch } from "../harmony";
import { drum, edge } from "../instruments/percussion";
import { pluck } from "../instruments/strings";
import { hiss, shiver, tone } from "../instruments/tones";
import { effect } from "./sound";

/** When one was last heard being drawn. */
let lastDraw = -1;

export const bowstrings = {
  /** A bowstring being pulled down by someone standing on it: `pull` goes from 0 to 1. Called every few ticks. */
  draw: effect((s, pull: number, x: number) => {
    // The tighter it is, the quicker it ticks.
    if (s.now - lastDraw < 0.11 - 0.06 * pull) return;
    lastDraw = s.now;
    s.from(x);
    hiss(s, { freq: (700 + 1100 * pull) * (0.94 + Math.random() * 0.12), q: 5, level: 1.6 + 3 * pull, attack: 0.004, decay: 0.035 });
    tone(s, {
      wave: "triangle",
      freq: 150 + 110 * pull,
      to: 164 + 126 * pull,
      dur: 0.06,
      level: 0.12 + 0.16 * pull,
      attack: 0.006,
      decay: 0.05,
    });
  }),

  /** And let go of. The thump of it, the string shivering, and the air you have just been thrown through. */
  release: effect((s, power: number, x: number) => {
    s.from(x);
    const p = 0.55 + 0.45 * Math.min(1, power);
    edge(s, { level: 0.4 * p });
    drum(s, { freq: s.chord(CHORDS), level: 0.7 * p, decay: 0.2 });
    for (const [k, vel] of [
      [0, 0.52],
      [1, 0.3],
    ]) {
      const string = pluck(s, { midi: chordPitch(s.bar, CHORDS, k), level: vel * p, ring: 0.5 + 0.35 * p, send: 0.25 });
      // It goes sharp as it is let go, and shakes itself still.
      shiver(s, string.detune, { rate: [27, 15], depth: [95 * p, 1], over: 0.6, dur: 0.7 });
      string.playbackRate.setValueAtTime(1.12, s.now);
      string.playbackRate.exponentialRampToValueAtTime(1, s.now + 0.07);
    }
    hiss(s, { freq: 620, to: 3600, q: 0.9, level: 1.5 * p, at: 0.012, attack: 0.03, decay: 0.3 });
    hiss(s, { filter: "highpass", freq: 5200, q: 0.6, level: 0.3 * p, at: 0.05, attack: 0.08, decay: 0.3 });
  }),
};
