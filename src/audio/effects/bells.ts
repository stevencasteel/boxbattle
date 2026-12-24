/** The bells, which are the player's tune, and whatever is shut until they have all been rung. */
import { band } from "../band";
import { CHORDS, LEAD, RHYTHM, hz, pitch } from "../harmony";
import { drum, edge, mallet, wood } from "../instruments/percussion";
import { chug, pluck } from "../instruments/strings";
import { hiss, tone } from "../instruments/tones";
import { effect, type Sound } from "./sound";

/** One layer off something that takes a few strikes. A shell, cracking. */
const crackShell = effect((s, x: number) => {
  s.from(x);
  [0, 0.022, 0.051, 0.094].forEach((d, i) =>
    hiss(s, { freq: 1400 + ((i * 37) % 5) * 420, q: 2.4, level: 1.1 - i * 0.2, at: d, attack: 0.001, decay: 0.035 })
  );
  wood(s, { freq: s.chord(RHYTHM, 1), level: 0.5, decay: 0.14 });
});

/** The bell that is still sounding. It lets go when the next is struck, or the two of them are neighbouring notes at once. */
let ringing: GainNode[] = [];

/** A way in of its own for one bell, to `to`, so that all of it can be let go of together. */
function own(s: Sound, to: AudioNode, send: number): GainNode {
  const g = s.mixer.fader(1, to);
  if (send > 0) g.connect(s.mixer.fader(send, s.hall));
  ringing.push(g);
  return g;
}

/** The body of a bell: a round note with a little of the octave over it, and nothing glassy. */
function toll(s: Sound, freq: number, level: number, decay: number, out: AudioNode, at = 0): void {
  tone(s, { freq, at, dur: decay, level, attack: 0.004, decay, out });
  tone(s, { freq: freq * 2, at, dur: decay * 0.4, level: level * 0.14, attack: 0.003, decay: decay * 0.35, out });
}

export const bells = {
  /**
   * The `k`th bell of `n`. Only bells have notes in them, and every one is higher than the one before, and it is
   * one short note, so that what you hear is your tune. Only the last of them has something run up off the top of
   * it. One that has been rung already says its own again, small and dry, and a little more of it if there was a
   * good bounce in it (`give`); one that hasn't had its rest is a hand laid on a ringing bell.
   */
  ring: effect(
    (s, k: number, n: number, x: number, fresh: boolean, give: number) => {
      const m = s.mode;
      const step = band.bell(k, n);
      const midi = pitch(m, LEAD, step);
      const f = hz(midi);
      s.from(x);
      for (const g of ringing) g.gain.setTargetAtTime(0, s.now, 0.06);
      ringing = [];
      edge(s, { level: 0.07 });
      if (!fresh) {
        const open = Math.max(0, give * 1.8 - 0.8);
        pluck(s, { midi, level: 0.13 + 0.08 * open, ring: 0.08 + 0.2 * open, touch: "harp", out: own(s, s.strings, 0) });
        toll(s, f, 0.04 + 0.04 * open, 0.12 + 0.12 * open, own(s, s.out, 0));
        return;
      }
      const last = k === n - 1;
      const string = own(s, s.strings, last ? 0.3 : 0.15);
      const body = own(s, s.out, last ? 0.5 : 0.2);
      pluck(s, { midi, level: 0.34, ring: last ? 1.5 : 0.65, touch: "harp", keep: true, out: string });
      toll(s, f, 0.12, last ? 1.4 : 0.55, body);
      if (!last) return;
      // It has its octave under it, and the theme beginning again off the top.
      pluck(s, { midi: pitch(m, LEAD, step - 7), level: 0.27, ring: 1.6, touch: "harp", keep: true, out: string });
      [0, 1].forEach((d, i) => toll(s, hz(pitch(m, LEAD, band.theme(d) + 7)), 0.045 - i * 0.012, 0.5, body, 0.07 + i * 0.075));
    },
    () => band.leanBack()
  ),

  /** The same on the walk home, and after it. There is nobody to talk over there, so it rings out, with a jingle running up off it. */
  ringHome: effect(
    (s, k: number, n: number, x: number, fresh: boolean, give: number) => {
      const m = s.mode;
      const step = band.climb(k, n);
      const f = pitch(m, LEAD, step);
      s.from(x);
      const jingle = (d: number, i: number, vel: number) =>
        mallet(s, { freq: hz(pitch(m, LEAD, step + d)), at: 0.055 + i * 0.062, level: vel, decay: 0.5, send: 0.5 });
      edge(s, { level: 0.12 });
      if (!fresh) {
        const open = Math.max(0, give * 1.8 - 0.8);
        pluck(s, { midi: f, level: 0.24 + 0.16 * open, ring: 0.1 + 0.9 * open, send: 0.25 * open });
        mallet(s, { freq: hz(f), level: 0.08 + 0.1 * open, decay: 0.2 + open, send: 0.4 * open });
        if (open > 0.5) [4, 7].forEach((d, i) => jingle(d, i, 0.09 * open));
        return;
      }
      // Two strings, a hair apart, for the shimmer, and the bell itself on top.
      pluck(s, { midi: f, level: 0.56, ring: 1.5, send: 0.3, keep: true });
      pluck(s, { midi: f, at: 0.011, level: 0.2, ring: 1.2, send: 0.2, bend: 1.0035, keep: true });
      mallet(s, { freq: hz(f), level: 0.2, decay: 1.6, send: 0.5 });
      [4, 7, 9, 11].slice(0, 2 + Math.round((2 * k) / Math.max(1, n - 1))).forEach((d, i) => jingle(d, i, 0.12 - i * 0.012));
      // Home again. It has its octave under it.
      if (k === n - 1) pluck(s, { midi: pitch(m, LEAD, step - 7), level: 0.36, ring: 1.6, send: 0.3, keep: true });
    },
    () => band.leanBack()
  ),

  /** The scene showing you which order: bell `k` of `n`, played softly by itself. */
  preview: effect((s, k: number, n: number, x: number) => {
    const f = pitch(s.mode, LEAD, band.bell(k, n));
    pluck(s, { midi: f, level: 0.2, ring: 0.9, send: 0.4, touch: "harp" });
    const out = s.at(x);
    out.connect(s.mixer.fader(0.5, s.hall));
    toll(s, hz(f), 0.06, 0.7, out);
  }),

  /** A bell that can't be rung yet, or not from there, or not before the others. Not a punishment. */
  refuse: effect((s, x: number) => {
    s.from(x);
    // A thumb in the bell's mouth: "nuh-uh".
    const f = s.chord(RHYTHM + 12);
    [0, 0.12].forEach((d, i) => {
      tone(s, {
        freq: f * (i ? 0.92 : 1.1),
        to: f * (i ? 0.72 : 0.98),
        at: d,
        dur: 0.1,
        level: 0.6 - i * 0.08,
        attack: 0.008,
        decay: 0.08,
      });
      tone(s, {
        wave: "triangle",
        freq: f * (i ? 1.84 : 2.2),
        to: f * (i ? 1.44 : 1.96),
        at: d,
        dur: 0.06,
        level: 0.36,
        attack: 0.006,
        decay: 0.05,
      });
    });
  }),

  /** A bell that nobody touched, catching the light: one pinprick, up there. */
  glint: effect((s, x: number) => {
    s.from(x);
    tone(s, { freq: s.degree(18, 1), at: 0.09, dur: 0.22, level: 0.03, attack: 0.004, decay: 0.2 });
  }),

  /** The `k`th bell of `n`, falling quiet; or a piece of the clock going out: the tune, taken back a note at a time. */
  fallSilent: effect((s, k: number, n: number) => {
    tone(s, { freq: hz(pitch(s.mode, LEAD, band.bell(k, n))), dur: 0.14, level: 0.085, attack: 0.003, decay: 0.13 });
    hiss(s, { freq: 1500, q: 2, level: 0.08, attack: 0.001, decay: 0.03 });
  }),

  /** `k` bells, and you came down, and they have all to be rung again: two damped notes, back the way it came. */
  allLost: effect((s, k: number, n: number) => {
    if (k < 2) return;
    const from = band.bell(k - 1, n);
    const back = band.homeward ? [from - 2, from - 4] : [band.bell(k - 2, n), band.bell(Math.max(0, k - 3), n)];
    back.forEach((d, i) => pluck(s, { midi: pitch(s.mode, LEAD, d), at: i * 0.09, level: 0.24, ring: 0.05 }));
  }),

  /** What was shut is open: the theme begins, in passing. */
  open: effect((s) => {
    const m = s.mode;
    const run = band.homeward ? [4, 8, 9, 13, 15] : [0, 1, 2, 3].map((k) => band.theme(k));
    run.forEach((d, i) =>
      pluck(s, { midi: pitch(m, band.homeward ? 52 : LEAD, d), at: i * (band.homeward ? 0.02 : 0.045), level: 0.3, ring: 1.2, send: 0.5 })
    );
    hiss(s, { filter: "highpass", freq: 6000, q: 0.5, level: 0.06, attack: 0.004, decay: 0.4 });
  }),

  /** Something heavy, moving out of the way. */
  moveAside: effect((s) => {
    hiss(s, { filter: "lowpass", freq: 340, to: 170, q: 1.2, level: 0.5, at: 0.05, attack: 0.05, decay: 0.42 });
    tone(s, { freq: 74, to: 40, at: 0.42, dur: 0.3, level: 0.5, attack: 0.002, decay: 0.26 });
  }),

  /** The hard top of a bell, knocked off. */
  clonk: effect((s, x: number) => {
    s.from(x);
    edge(s, { level: 0.8 });
    wood(s, { freq: s.chord(RHYTHM + 12, 1), level: 0.85, decay: 0.12 });
    // And away across the floor.
    [0.1, 0.17, 0.215, 0.245].forEach((d, i) => wood(s, { freq: 860 + i * 60, at: d, level: 0.32 - i * 0.06, decay: 0.035 }));
  }),

  crackShell,

  /** A floor with a hole under it: a big drum, and it is tighter the less of it there is left. */
  crackFloor: effect((s, left: number, x: number) => {
    edge(s, { level: 0.4, out: s.at(x) });
    chug(s, { low: CHORDS, notes: [0, 1], level: 0.4, ring: 0.12 });
    drum(s, { freq: s.chord(CHORDS, Math.max(0, 2 - left)), level: 0.6, decay: 0.34 });
    crackShell(x);
  }),

  /** Away along its rail. */
  runAway: effect((s, x: number) => {
    s.from(x);
    hiss(s, { freq: 1300, to: 3600, q: 3, level: 0.8, at: 0.03, attack: 0.03, decay: 0.2 });
    for (let i = 0; i < 5; i++) wood(s, { freq: s.chord(RHYTHM + 24), at: 0.05 + i * 0.034, level: 0.24, decay: 0.04 });
  }),
};
