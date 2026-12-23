/** The whistle and the pipes, which have the tune on the roads. */
import { LEAD, hz, pitch, type Mode } from "../harmony";
import type { Note } from "../notation";
import { hold, signIn, type Cue } from "./cue";
import { hiss } from "./tones";

/** Hardly anything but the note itself, for the whistle. The pipes are all reed. How loud each harmonic is. */
const REEDS = { whistle: [1, 0.3, 0.14, 0.04, 0.02], pipes: [0.7, 0.6, 0.55, 0.32, 0.26, 0.14, 0.1, 0.05] };
export type Wind = keyof typeof REEDS;

const reeds: Partial<Record<Wind, PeriodicWave>> = {};
const reedOf = (ctx: AudioContext, who: Wind): PeriodicWave =>
  (reeds[who] ??= ctx.createPeriodicWave(new Float32Array(REEDS[who].length + 1), new Float32Array([0, ...REEDS[who]])));

/**
 * The breath arrives before the note does, a long one starts to waver, and the ornaments aren't notes, only
 * fingers: a flick up on the way in, that and one down in the middle, or a slide.
 */
export function blow(cue: Cue, { who, mode, note, dur, level }: { who: Wind; mode: Mode; note: Note; dur: number; level: number }): void {
  const { mixer, now: t } = cue;
  const { ctx } = mixer;
  const { step, turn } = note;
  const [below, f, above] = [-1, 0, 1].map((d) => hz(pitch(mode, LEAD, step + d)));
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
  waver.gain.linearRampToValueAtTime(who === "whistle" ? 13 : 5, t + dur);
  mixer.breath.connect(waver);
  waver.connect(o.detune);
  // The breath never stops, so it has to be told to let go of this one.
  o.onended = () => mixer.breath.disconnect(waver);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.setTargetAtTime(level, t, 0.009);
  g.gain.setTargetAtTime(level * 0.8, t + 0.06, 0.3);
  g.gain.setTargetAtTime(0, t + dur, 0.025);
  hold(mixer, g.gain, t + dur);
  o.connect(g);
  g.connect(cue.out);
  o.start(t);
  o.stop(t + dur + 0.16);
  signIn(mixer, t, t + dur + 0.16);
  if (who === "whistle") hiss(cue, { freq: f * 2, q: 1.4, level: level * 0.3, attack: 0.018, decay: Math.min(0.4, dur) });
}
