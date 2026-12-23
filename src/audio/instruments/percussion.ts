/** Small things that are struck, scratched or folded: glass, wood, skin, card and paper. The effects are mostly made of these. */
import { signIn, type Cue } from "./cue";
import { envelope, hiss, tone, type Shape } from "./tones";

/** Something struck that has a note in it. */
export interface Struck {
  freq: number;
  level: number;
  decay: number;
  at?: number;
  out?: AudioNode;
}

/** Struck glass: a sine with a quick inharmonic bite and a soft octave above it. `send` is how much of it the hall gets. */
export function mallet(cue: Cue, { freq, level, decay, send, at = 0, out }: Struck & { send: number }): void {
  const { mixer } = cue;
  const { ctx } = mixer;
  const t = cue.now + at;
  const ringing = envelope(cue, { level, attack: 0.002, decay, at, out });
  if (send > 0) ringing.connect(mixer.fader(send, mixer.hall));
  const bite = ctx.createOscillator();
  const depth = ctx.createGain();
  bite.frequency.value = freq * 3.01;
  depth.gain.setValueAtTime(freq * 1.6, t);
  depth.gain.exponentialRampToValueAtTime(1, t + 0.09);
  const glass = ctx.createOscillator();
  glass.frequency.value = freq;
  bite.connect(depth);
  depth.connect(glass.frequency);
  glass.connect(ringing);
  // The strike is all over in a tenth of a second. What did the striking needn't stay for the rest.
  for (const [o, until] of [
    [bite, Math.min(0.1, decay)],
    [glass, decay + 0.05],
  ] as const) {
    o.start(t);
    o.stop(t + until);
    signIn(mixer, t, t + until);
  }
  if (decay > 0.5) tone(cue, { freq: freq * 2, at, dur: decay * 0.5, level: level * 0.22, attack: 0.002, decay: decay * 0.45, out });
}

/** A drum with a pitch: it starts sharp, as skins do, and settles on the note. */
export function drum(cue: Cue, { freq, level, decay, at, out }: Struck): void {
  tone(cue, { freq: freq * 2.1, to: freq, glide: 0.045, at, dur: decay, level, attack: 0.001, decay, out });
  tone(cue, {
    freq: freq * 3.2,
    to: freq * 1.5,
    glide: 0.04,
    at,
    dur: decay * 0.4,
    level: level * 0.3,
    attack: 0.001,
    decay: decay * 0.35,
    out,
  });
}

/** A wooden bar. The second of its notes is two octaves up, and gone almost at once. */
export function wood(cue: Cue, { freq, level, decay, at, out }: Struck): void {
  tone(cue, { freq, at, dur: decay, level, attack: 0.001, decay, out });
  tone(cue, { freq: freq * 4, at, dur: decay * 0.3, level: level * 0.42, attack: 0.001, decay: decay * 0.28, out });
  tone(cue, { freq: freq * 9.8, at, dur: 0.03, level: level * 0.14, attack: 0.001, decay: 0.024, out });
}

type Tap = Pick<Shape, "level" | "at" | "out">;

/** The edge of a stroke. */
export function edge(cue: Cue, { level, at, out }: Tap): void {
  hiss(cue, { freq: 3100, q: 0.8, level, at, attack: 0.001, decay: 0.022, out });
  hiss(cue, { freq: 1500, q: 1.2, level: level * 0.7, at, attack: 0.001, decay: 0.04, out });
}

/** The flat of a fist on a wooden box: warm, square, and no note to speak of. */
export function box(cue: Cue, { level, at }: Tap): void {
  tone(cue, { freq: 236, to: 176, glide: 0.03, at, dur: 0.13, level, attack: 0.002, decay: 0.12 });
  tone(cue, { wave: "triangle", freq: 590, to: 470, glide: 0.02, at, dur: 0.05, level: level * 0.6, attack: 0.001, decay: 0.045 });
  hiss(cue, { freq: 1150, q: 1.1, level: level * 0.8, at, attack: 0.001, decay: 0.028 });
}

/** A knuckle on card. */
export function card(cue: Cue, { level, at, out, freq = 300 }: Tap & { freq?: number }): void {
  tone(cue, { freq: freq * 1.5, to: freq, glide: 0.03, at, dur: 0.07, level, attack: 0.001, decay: 0.06, out });
  hiss(cue, { freq: 1900, q: 0.8, level: level * 2.2, at, attack: 0.001, decay: 0.034, out });
}

/** Paper: a few small dry noises where one long one would sound like the sea. */
export function crackle(
  cue: Cue,
  { freq, level, at = 0, dur, grains }: { freq: number; level: number; at?: number; dur: number; grains: number }
): void {
  for (let i = 0; i < grains; i++)
    hiss(cue, {
      freq: freq * (0.7 + Math.random() * 0.9),
      q: 1.3,
      level: level * (0.6 + Math.random() * 0.4),
      at: at + (dur * (i + Math.random() * 0.8)) / grains,
      attack: 0.002,
      decay: 0.018 + Math.random() * 0.022,
    });
}
