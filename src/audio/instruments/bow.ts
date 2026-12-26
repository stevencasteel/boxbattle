/** What is bowed: a fiddle; a cello, which is the same one an octave down and slower to speak; and a carpenter's saw, which is hardly anything but the note. Only inside the box. */
import { hz } from "../harmony";
import { damper, hold, signIn, type Cue } from "./cue";
import { hiss } from "./tones";

/** How loud each harmonic is. The bow gives them all, and the box they come out of likes some more than others. */
const BODY = {
  fiddle: [0.8, 0.62, 0.5, 0.2, 0.26, 0.2, 0.08, 0.1, 0.05, 0.03],
  cello: [0.85, 0.7, 0.36, 0.34, 0.16, 0.17, 0.1, 0.06, 0.07, 0.04, 0.02],
  saw: [1, 0.1, 0.05, 0.012],
};
/** How long the bow takes to catch, and how far a finger rocks on a long note, in hundredths of a semitone. */
const HAND = { fiddle: { catches: 0.022, rocks: 15 }, cello: { catches: 0.036, rocks: 11 }, saw: { catches: 0.04, rocks: 24 } };
export type Bowed = keyof typeof BODY;

const bodies: Partial<Record<Bowed, PeriodicWave>> = {};
const bodyOf = (ctx: AudioContext, who: Bowed): PeriodicWave =>
  (bodies[who] ??= ctx.createPeriodicWave(new Float32Array(BODY[who].length + 1), new Float32Array([0, ...BODY[who]])));

interface Stroke {
  who: Bowed;
  midi: number;
  level: number;
  dur: number;
  at?: number;
  /** Where the finger slides up from, in semitones. */
  slide?: number;
  /** An accompaniment: no scrape to it, slow to come, and the first to be let go of. */
  soft?: boolean;
  out?: AudioNode;
}

/** One stroke of the bow. It scrapes a little, swells, and only then does the finger start to rock. */
export function bow(cue: Cue, { who, midi, level, dur, at = 0, slide = 0, soft = false, out = cue.out }: Stroke): void {
  const { mixer } = cue;
  const { ctx } = mixer;
  const t = cue.now + at;
  const { catches, rocks } = HAND[who];
  const f = hz(midi);
  const o = ctx.createOscillator();
  o.setPeriodicWave(bodyOf(ctx, who));
  o.frequency.setValueAtTime(slide ? hz(midi - slide) : f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
  const rocking = ctx.createGain();
  rocking.gain.setValueAtTime(0, t + Math.min(0.16, dur * 0.4));
  rocking.gain.linearRampToValueAtTime(rocks, t + Math.max(0.3, dur * 0.7));
  mixer.breath.connect(rocking);
  rocking.connect(o.detune);
  o.onended = () => mixer.breath.disconnect(rocking);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.setTargetAtTime(level * (soft ? 1 : 0.8), t, soft ? Math.min(0.4, dur * 0.25) : catches);
  // A long one grows under the bow.
  if (!soft && dur > 0.4) g.gain.setTargetAtTime(level, t + 0.14, dur * 0.3);
  g.gain.setTargetAtTime(0, t + dur, soft ? 0.12 : 0.045);
  hold(mixer, g.gain, t + dur);
  o.connect(g);
  g.connect(out);
  const tail = soft ? 0.5 : 0.2;
  o.start(t);
  o.stop(t + dur + tail);
  signIn(mixer, t, t + dur + tail, level * (soft ? 0.4 : 1), soft ? damper(g.gain, o) : undefined);
  if (!soft) hiss(cue, { freq: 1900 + f, q: 0.9, level: level * 0.26, at, attack: 0.006, decay: 0.05, out });
}
