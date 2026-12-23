/** The bowstrings you can stand on. */
import { CHORDS, chordPitch, type Bar } from "../harmony";
import { drum, edge } from "../instruments/percussion";
import { pluck } from "../instruments/strings";
import { hiss, shiver, tone } from "../instruments/tones";
import { effect } from "./sound";

/** How long one is that sounds the bottom of the chord. Strung tight it has to be longer. */
const PLAIN = { slack: 200, tight: 384 } as const;

/** As any string does: half as long, an octave higher. A MIDI number, and not a whole one. */
const lengthPitch = (bar: Bar, long: number, tight: boolean): number =>
  chordPitch(bar, CHORDS, 0) + 12 * Math.log2(PLAIN[tight ? "tight" : "slack"] / long);

/** So that no string is ever out of tune with the band: the note of the chord it is closest to. */
function nearestInChord(bar: Bar, want: number): number {
  let best = Infinity;
  for (let k = 0; k < 7; k++)
    for (const down of [0, 12]) {
      const note = chordPitch(bar, CHORDS, k) - down;
      if (Math.abs(note - want) < Math.abs(best - want)) best = note;
    }
  return best;
}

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
  release: effect((s, power: number, x: number, long: number, tight: boolean) => {
    s.from(x);
    const p = 0.55 + 0.45 * Math.min(1, power);
    edge(s, { level: 0.4 * p });
    drum(s, { freq: s.chord(CHORDS), level: 0.7 * p, decay: 0.2 });
    const want = lengthPitch(s.bar, long, tight);
    // Itself, and the fifth in it.
    for (const [above, vel] of [
      [0, 0.52],
      [7, 0.3],
    ]) {
      const string = pluck(s, { midi: nearestInChord(s.bar, want + above), level: vel * p, ring: 0.5 + 0.35 * p, send: 0.25 });
      // It goes sharp as it is let go, and shakes itself still.
      shiver(s, string.detune, { rate: [27, 15], depth: [95 * p, 1], over: 0.6, dur: 0.7 });
      string.playbackRate.setValueAtTime(1.12, s.now);
      string.playbackRate.exponentialRampToValueAtTime(1, s.now + 0.07);
    }
    hiss(s, { freq: 620, to: 3600, q: 0.9, level: 1.5 * p, at: 0.012, attack: 0.03, decay: 0.3 });
    hiss(s, { filter: "highpass", freq: 5200, q: 0.6, level: 0.3 * p, at: 0.05, attack: 0.08, decay: 0.3 });
  }),
};
