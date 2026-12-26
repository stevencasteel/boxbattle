/**
 * Bars that are struck and have a tune in them: the steel tines of a thumb piano, a marimba with a cardboard box under it, and
 * a steel one with felt on the hammer, which nobody in the band has: it is what brads are on the back of the page. Only inside the box.
 */
import { hz } from "../harmony";
import type { Mixer } from "../mixer";
import { damper, signIn, type Cue } from "./cue";

const { sin, exp, PI, min } = Math;
const wave = (f: number, t: number) => sin(2 * PI * f * t);
/** The note each was worked out on: the C above middle C, and middle C. The rest are the same bar, longer or shorter. */
const STRUCK = { tine: 72, wood: 60, felt: 72 } as const;
export type Bars = keyof typeof STRUCK;

/**
 * What each is doing `t` seconds in, at `f` hertz, given some noise. A tine is nearly all one note, with the thumb leaving it;
 * what is over it isn't in tune with it and doesn't last. A wooden bar is cut so that its second note is two octaves up.
 */
const SOUNDS: Record<Bars, { secs: number; at: (t: number, f: number, n: number) => number }> = {
  tine: {
    secs: 1.6,
    at: (t, f, n) =>
      min(1, t / 0.003) *
      (wave(f, t) * exp(-3.4 * t) +
        0.16 * wave(f * 2.004, t) * exp(-6 * t) +
        0.09 * wave(f * 5.41, t) * exp(-26 * t) +
        n * 0.12 * exp(-90 * t)),
  },
  wood: {
    secs: 0.9,
    at: (t, f, n) =>
      min(1, t / 0.0025) *
      (wave(f, t) * exp(-7.5 * t) +
        0.3 * wave(f * 4, t) * exp(-19 * t) +
        0.05 * wave(f * 9.9, t) * exp(-60 * t) +
        n * 0.16 * exp(-120 * t)),
  },
  felt: {
    secs: 1.3,
    at: (t, f, n) =>
      min(1, t / 0.005) *
      (wave(f, t) * exp(-2.6 * t) + 0.34 * wave(f * 2, t) * exp(-6 * t) + 0.16 * wave(f * 3, t) * exp(-13 * t) + n * 0.14 * exp(-60 * t)),
  },
};

const made = new Map<Bars, AudioBuffer>();

/** Worked out the first time anybody wants it, and kept. */
export function barOf({ ctx }: Mixer, who: Bars): AudioBuffer {
  let buffer = made.get(who);
  if (buffer) return buffer;
  const { secs, at } = SOUNDS[who];
  const rate = ctx.sampleRate;
  buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
  const out = buffer.getChannelData(0);
  const f = hz(STRUCK[who]);
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    low += (Math.random() * 2 - 1 - low) * 0.3;
    out[i] = at(i / rate, f, low) * min(1, (out.length - i) / 600);
  }
  made.set(who, buffer);
  return buffer;
}

/** One of them, struck. `ring` is how long before a finger is laid on it. */
export function strikeBar(cue: Cue, { who, midi, level, ring, at = 0, send = 0, out = cue.out }: Struck): void {
  const { mixer } = cue;
  const t = cue.now + at;
  const s = mixer.ctx.createBufferSource();
  s.buffer = barOf(mixer, who);
  const rate = 2 ** ((midi - STRUCK[who]) / 12);
  s.playbackRate.value = rate;
  const g = mixer.ctx.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.setTargetAtTime(0, t + ring, 0.05);
  s.connect(g);
  g.connect(out);
  if (send > 0) g.connect(mixer.fader(send, cue.hall));
  s.start(t);
  s.stop(t + ring + 0.25);
  signIn(mixer, t, t + min(ring + 0.25, s.buffer.duration / rate), level, damper(g.gain, s));
}

interface Struck {
  who: Bars;
  midi: number;
  level: number;
  ring: number;
  at?: number;
  /** How much of it the hall gets. */
  send?: number;
  out?: AudioNode;
}
