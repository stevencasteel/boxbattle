/** Whoever blows: the whistle and the pipes, which have the tune on the roads, and four that are only heard inside the box. */
import { LEAD, hz, pitch, type Mode } from "../harmony";
import type { Note } from "../notation";
import { hold, signIn, type Cue } from "./cue";
import { hiss } from "./tones";

/**
 * Hardly anything but the note itself, for the whistle. The pipes are all reed. How loud each harmonic is. A reed in a wooden
 * pipe has every other one missing, and somebody blowing across the end of a cardboard tube has next to none. A horn has all of them, but
 * only lets them out as it is blown harder. Paper on a comb is a buzz with hardly any note at the bottom of it.
 */
const REEDS = {
  whistle: [1, 0.3, 0.14, 0.04, 0.02],
  pipes: [0.7, 0.6, 0.55, 0.32, 0.26, 0.14, 0.1, 0.05],
  reed: [1, 0.05, 0.42, 0.04, 0.2, 0.03, 0.09, 0.02, 0.03],
  tube: [1, 0.1, 0.09, 0.015],
  horn: [0.8, 0.9, 0.75, 0.55, 0.4, 0.28, 0.18, 0.12, 0.08, 0.05],
  comb: [0.42, 0.62, 0.7, 0.5, 0.56, 0.3, 0.22, 0.2, 0.1, 0.08, 0.05],
};
/** How far each of them wavers on a long note, how much breath can be heard in it, and how soon it speaks. */
const BLOWN = {
  whistle: { waver: 13, air: 0.3, speaks: 0.009 },
  pipes: { waver: 5, air: 0, speaks: 0.009 },
  reed: { waver: 6, air: 0.06, speaks: 0.017 },
  tube: { waver: 11, air: 0.62, speaks: 0.015 },
  horn: { waver: 7, air: 0, speaks: 0.013 },
  comb: { waver: 9, air: 0.1, speaks: 0.008 },
};
/** How many times its own note a mouth lets through: to begin with, at its brightest, and once it has settled. The others are wide open. */
const MOUTHS: Partial<Record<Wind, readonly [number, number, number]>> = { horn: [1.2, 5.5, 2.6], comb: [3, 5, 4] };
export type Wind = keyof typeof REEDS;

const reeds: Partial<Record<Wind, PeriodicWave>> = {};
const reedOf = (ctx: AudioContext, who: Wind): PeriodicWave =>
  (reeds[who] ??= ctx.createPeriodicWave(new Float32Array(REEDS[who].length + 1), new Float32Array([0, ...REEDS[who]])));

interface Blown {
  who: Wind;
  mode: Mode;
  note: Note;
  dur: number;
  level: number;
  /** The lowest home note it goes by, if it isn't the usual one for a tune. */
  low?: number;
}

/**
 * The breath arrives before the note does, a long one starts to waver, and the ornaments aren't notes, only
 * fingers: a flick up on the way in, that and one down in the middle, or a slide.
 */
export function blow(cue: Cue, { who, mode, note, dur, level, low = LEAD }: Blown): void {
  const { mixer, now: t } = cue;
  const { ctx } = mixer;
  const { step, turn } = note;
  const { waver: wide, air, speaks } = BLOWN[who];
  const [below, f, above] = [-1, 0, 1].map((d) => hz(pitch(mode, low, step + d)));
  const o = ctx.createOscillator();
  o.setPeriodicWave(reedOf(ctx, who));
  const go = (to: number, after: number) => o.frequency.setTargetAtTime(to, t + after, 0.004);
  o.frequency.setValueAtTime(turn === "/" ? f * 0.9 : turn ? above : f, t);
  if (turn === "/") o.frequency.exponentialRampToValueAtTime(f, t + 0.11);
  if (turn === "^" || turn === "~") go(f, 0.035);
  if (turn === "~") {
    go(above, dur * 0.34);
    go(f, dur * 0.4);
    go(below, dur * 0.66);
    go(f, dur * 0.71);
  }
  const waver = ctx.createGain();
  waver.gain.setValueAtTime(0, t + Math.min(0.2, dur * 0.4));
  waver.gain.linearRampToValueAtTime(wide, t + dur);
  mixer.breath.connect(waver);
  waver.connect(o.detune);
  // The breath never stops, so it has to be told to let go of this one.
  o.onended = () => mixer.breath.disconnect(waver);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.setTargetAtTime(level, t, speaks);
  g.gain.setTargetAtTime(level * 0.8, t + 0.06, 0.3);
  g.gain.setTargetAtTime(0, t + dur, 0.025);
  hold(mixer, g.gain, t + dur);
  const mouth = MOUTHS[who];
  if (mouth) {
    const lips = mixer.filter("lowpass", f * mouth[0], g);
    lips.Q.value = 0.6;
    lips.frequency.setTargetAtTime(f * mouth[1], t, 0.022);
    lips.frequency.setTargetAtTime(f * mouth[2], t + 0.09, 0.16);
    o.connect(lips);
  } else o.connect(g);
  g.connect(cue.out);
  o.start(t);
  o.stop(t + dur + 0.16);
  signIn(mixer, t, t + dur + 0.16);
  if (air) hiss(cue, { freq: f * 2, q: 1.4, level: level * air, attack: 0.018, decay: Math.min(0.4, dur) });
}
