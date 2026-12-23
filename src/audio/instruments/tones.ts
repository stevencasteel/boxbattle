/** The plainest sounds there are, a wave and a hiss, each with a beginning and an end. Most other instruments are made of these. */
import { signIn, type Cue } from "./cue";

/** How loud a sound gets, and how long it takes to get there and to go again, in seconds. */
export interface Shape {
  level: number;
  attack: number;
  decay: number;
  at?: number;
  out?: AudioNode;
  /** The stone hall hears all of it as well. */
  hall?: boolean;
}

/** A wave, straight out: no beginning or end to it but its own. */
interface Wave {
  /** A sine unless it says otherwise. */
  wave?: OscillatorType;
  freq: number;
  /** Where the pitch slides to, and how long that takes: as long as the note, unless it says otherwise. */
  to?: number;
  glide?: number;
  at?: number;
  dur: number;
  out?: AudioNode;
}

/** Noise with everything taken out of it except what is round `freq`. The higher `q`, the less is left. */
interface Hiss extends Shape {
  /** A bandpass unless it says otherwise. */
  filter?: BiquadFilterType;
  freq: number;
  to?: number;
  q: number;
}

/** Up, and then down to nothing. What goes in comes out shaped like that. */
export function envelope(cue: Cue, { level, attack, decay, at = 0, out = cue.out, hall }: Shape): GainNode {
  const t = cue.now + at;
  const g = cue.mixer.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out);
  if (hall) g.connect(cue.mixer.hall);
  return g;
}

export function wave(cue: Cue, { wave: type = "sine", freq, to, at = 0, dur, glide = dur, out = cue.out }: Wave): OscillatorNode {
  const t = cue.now + at;
  const o = cue.mixer.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
  o.connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
  signIn(cue.mixer, t, t + dur + 0.05);
  return o;
}

/** A wave with a shape to it. */
export function tone(cue: Cue, note: Wave & Shape): OscillatorNode {
  return wave(cue, { ...note, out: envelope(cue, note) });
}

export function hiss(cue: Cue, sound: Hiss): void {
  const { filter = "bandpass", freq, to, q, attack, decay, at = 0 } = sound;
  const { mixer } = cue;
  const t = cue.now + at;
  const end = t + attack + decay;
  const s = mixer.ctx.createBufferSource();
  s.buffer = mixer.noise;
  const b = mixer.ctx.createBiquadFilter();
  b.type = filter;
  b.Q.value = q;
  b.frequency.setValueAtTime(freq, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, end);
  s.connect(b);
  b.connect(envelope(cue, sound));
  s.start(t, Math.random());
  s.stop(end + 0.05);
  signIn(mixer, t, end + 0.05);
}

/** Shakes the pitch of something: `rate` times a second and `depth` hundredths of a semitone, each from and to, `over` so long. */
export function shiver(
  cue: Cue,
  pitch: AudioParam,
  { rate, depth, over, dur }: { rate: [number, number]; depth: [number, number]; over: number; dur: number }
): void {
  const { ctx } = cue.mixer;
  const t = cue.now;
  const shake = ctx.createOscillator();
  shake.frequency.setValueAtTime(rate[0], t);
  shake.frequency.linearRampToValueAtTime(rate[1], t + over);
  const wide = ctx.createGain();
  wide.gain.setValueAtTime(depth[0], t);
  wide.gain.exponentialRampToValueAtTime(depth[1], t + over);
  shake.connect(wide);
  wide.connect(pitch);
  shake.start(t);
  shake.stop(t + dur);
}
