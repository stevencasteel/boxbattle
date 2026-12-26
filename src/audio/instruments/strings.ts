/** Plucked strings, by Karplus and Strong: the player's guitar and all the ones in the band. */
import { chordPitch, hz, type Bar } from "../harmony";
import type { Mixer } from "../mixer";
import { damper, signIn, type Cue } from "./cue";

/** Plucked with a pick, with the side of the hand on it, with the soft of a finger half way along; or, only inside the box, by a harpsichord. */
export type Touch = "pick" | "mute" | "harp" | "quill";
/** How soft the pick is, how far along (one part in so many), how long it rings beside the others, and the longest that is ever kept. */
const TOUCH: Record<Touch, { soft: number; along: number; ring: number; longest: number }> = {
  pick: { soft: 0.62, along: 6, ring: 1, longest: 1.7 },
  mute: { soft: 0.4, along: 5, ring: 0.16, longest: 0.42 },
  harp: { soft: 0.26, along: 2.3, ring: 1.15, longest: 1.8 },
  quill: { soft: 0.78, along: 9, ring: 0.62, longest: 1.1 },
};

/** Every string that has been worked out so far. */
const strings = new Map<string, AudioBuffer>();

interface Pluck {
  midi: number;
  at?: number;
  level: number;
  /** How long before a finger comes down on it. */
  ring: number;
  /** The tune you are playing: never stopped to make room for anything else. */
  keep?: boolean;
  /** How much of it the hall gets. */
  send?: number;
  /** How far out of tune: 1 is not at all. */
  bend?: number;
  touch?: Touch;
  out?: AudioNode;
}

/** One string, worked out the first time anybody wants it and kept. */
export function stringOf({ ctx }: Mixer, midi: number, touch: Touch): AudioBuffer {
  let buffer = strings.get(touch + midi);
  if (!buffer) strings.set(touch + midi, (buffer = makeString(ctx, midi, TOUCH[touch])));
  return buffer;
}

/**
 * A burst of noise going round and round a delay line as long as the note is low, losing a little of its
 * edge each time.
 */
function makeString(ctx: AudioContext, midi: number, { soft: edge, along, ring, longest }: (typeof TOUCH)[Touch]): AudioBuffer {
  const rate = ctx.sampleRate;
  const period = rate / hz(midi);
  const n = Math.floor(period - 0.51);
  const frac = period - 0.5 - n;
  const all = (1 - frac) / (1 + frac);
  const secs = Math.min(longest, midi < 50 ? 1.3 : longest);
  const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
  const out = buffer.getChannelData(0);
  // Plucked a sixth of the way along, which takes out every sixth harmonic; or half way, and it is a harp.
  const line = new Float32Array(n);
  const pluck = Math.max(1, Math.round(n / along));
  let soft = 0;
  // The same noise every time, so a note is the same note tomorrow.
  let seed = midi * 7919 + 17;
  const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const burst = Array.from({ length: n }, () => (soft += (dice() - soft) * edge));
  for (let i = 0; i < n; i++) line[i] = burst[i] - burst[(i + n - pluck) % n];
  const mean = line.reduce((a, b) => a + b, 0) / n;
  const keep = 0.001 ** (period / rate / ((midi < 50 ? 1.6 : 2.4 - (midi - 50) * 0.028) * ring));
  let i = 0;
  let last = 0;
  let ax = 0;
  let ay = 0;
  let peak = 0;
  for (let t = 0; t < out.length; t++) {
    const v = line[i] - (t < n ? mean : 0);
    out[t] = v;
    peak = Math.max(peak, Math.abs(v));
    const damped = (v + last) * 0.5 * keep;
    last = v;
    ay = all * damped + ax - all * ay;
    ax = damped;
    line[i] = ay;
    i = (i + 1) % n;
  }
  const tail = Math.floor(rate * 0.08);
  // As loud as its neighbours, going by the first fifth of a second and not by its one highest point.
  let power = 0;
  const early = Math.floor(rate * 0.2);
  for (let t = 0; t < early; t++) power += out[t] ** 2;
  const level = Math.min(1.25 / peak, 0.2 / Math.sqrt(power / early));
  for (let t = 0; t < out.length; t++) out[t] *= level * Math.min(1, (out.length - t) / tail);
  return buffer;
}

export function pluck(
  cue: Cue,
  { midi, at = 0, level, ring, send = 0, bend = 1, touch = "pick", out = cue.strings, keep }: Pluck
): AudioBufferSourceNode {
  const { mixer } = cue;
  const t = cue.now + at;
  const s = mixer.ctx.createBufferSource();
  s.buffer = stringOf(mixer, midi, touch);
  s.playbackRate.value = bend;
  const g = mixer.ctx.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.setTargetAtTime(0, t + ring, 0.04);
  s.connect(g);
  g.connect(out);
  if (send > 0) g.connect(mixer.fader(send, cue.hall));
  s.start(t);
  s.stop(t + ring + 0.2);
  signIn(mixer, t, t + Math.min(ring + 0.2, s.buffer.duration), level, keep ? undefined : damper(g.gain, s));
  return s;
}

/** Strings stopped with the side of the hand: these notes of the bar's chord, from `low` up. */
export function chug(
  cue: Cue & { bar: Bar },
  {
    low,
    notes,
    level,
    ring,
    send = 0.12,
    touch,
  }: { low: number; notes: readonly number[]; level: number; ring: number; send?: number; touch?: Touch }
): void {
  // No two strokes are quite the same.
  const lean = level * (0.94 + Math.random() * 0.12);
  notes.forEach((k, i) =>
    pluck(cue, {
      midi: chordPitch(cue.bar, low, k),
      at: i * 0.006,
      level: lean * (1 - i * 0.16),
      ring,
      send,
      touch,
      bend: 1 + (Math.random() - 0.5) * 0.004,
    })
  );
}
