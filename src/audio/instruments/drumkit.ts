/** The drum kit. Each piece of it is worked out once and kept; the band is the only one who plays it. */
import type { Mixer } from "../mixer";
import { signIn, type Cue } from "./cue";

const { sin, exp, PI } = Math;
const wave = (f: number, t: number) => sin(2 * PI * f * t);
// How far round it has got, of a note that starts `by` higher and settles at `k`.
const falling = (f: number, by: number, k: number, t: number) => sin(2 * PI * f * (t + (by * (1 - exp(-k * t))) / k));
const metal = [205.3, 304.4, 369.6, 522.7, 540, 800];
const clang = (t: number, by: number) => metal.reduce((a, f) => a + ((f * by * t) % 1 < 0.5 ? 1 : -1), 0) / 6;

/**
 * How each piece sounds: for how long, how much of the bottom is taken out of its noise (or, over 0.8, out of
 * the whole of a cymbal), and what it is doing `t` seconds in, given some noise `n`.
 */
const KIT = {
  kick: [0.36, 0, (t, n) => Math.tanh(1.7 * falling(53, 2.8, 36, t) * exp(-13 * t)) + n * 0.5 * exp(-200 * t)],
  snare: [
    0.34,
    0.55,
    (t, n) =>
      0.75 * falling(192, 0.5, 60, t) * exp(-24 * t) + 0.3 * wave(331, t) * exp(-34 * t) + n * (0.75 * exp(-19 * t) + 0.5 * exp(-90 * t)),
  ],
  ghost: [0.12, 0.5, (t, n) => 0.5 * wave(205, t) * exp(-50 * t) + n * 0.8 * exp(-46 * t)],
  hat: [0.09, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-62 * t)],
  rim: [0.09, 0.3, (t, n) => wave(1720, t) * exp(-95 * t) + 0.8 * wave(520, t) * exp(-70 * t) + n * 0.3 * exp(-300 * t)],
  open: [0.42, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-9 * t)],
  tom: [0.42, 0, (t, n) => falling(108, 0.6, 26, t) * exp(-9.5 * t) + 0.22 * wave(181, t) * exp(-20 * t) + n * 0.25 * exp(-150 * t)],
  ride: [0.7, 0.9, (t, n) => (clang(t, 9) * 0.5 + n * 0.45) * exp(-6 * t) + n * exp(-120 * t) + 0.09 * wave(3110, t) * exp(-7 * t)],
  crash: [1.2, 0.82, (t, n) => (clang(t, 7.3) * 0.35 + n) * (0.7 * exp(-4 * t) + 0.5 * exp(-16 * t))],
  // No snare on it, no click to it, and a hand moving about behind.
  skin: [0.5, 0, (t, n) => falling(74, 0.5, 18, t) * exp(-9 * t) + 0.35 * wave(139, t) * exp(-16 * t) + n * 0.16 * exp(-70 * t)],
  // Inside the box, on the back of the page. A felt beater; a flat hand on thick card; a brush; dry rice in a paper bag.
  felt: [0.4, 0, (t, n) => falling(47, 1.4, 24, t) * exp(-10 * t) + n * 0.2 * exp(-60 * t)],
  slap: [0.16, 0.35, (t, n) => 0.7 * falling(236, 0.35, 70, t) * exp(-34 * t) + 0.3 * wave(410, t) * exp(-60 * t) + n * 0.7 * exp(-48 * t)],
  brush: [0.2, 0.62, (t, n) => n * Math.min(1, t * 60) * exp(-17 * t)],
  shaker: [0.09, 0.8, (t, n) => n * Math.min(1, t * 110) * exp(-52 * t)],
  // And the thing that comes down on you, a long way off.
  boom: [0.9, 0, (t, n) => Math.tanh(1.5 * falling(36, 1.9, 13, t) * exp(-4.6 * t)) + n * 0.35 * exp(-34 * t)],
} as const satisfies Record<string, readonly [secs: number, thin: number, f: (t: number, n: number) => number]>;
export type Drum = keyof typeof KIT;
export const DRUMS = Object.keys(KIT) as Drum[];

/** Every piece that has been worked out so far. */
const pieces = new Map<Drum, AudioBuffer>();

/** One piece of the kit, worked out the first time anybody wants it. */
export function drumOf({ ctx }: Mixer, name: Drum): AudioBuffer {
  let buffer = pieces.get(name);
  if (!buffer) pieces.set(name, (buffer = makeDrum(ctx, name)));
  return buffer;
}

function makeDrum(ctx: AudioContext, name: Drum): AudioBuffer {
  const rate = ctx.sampleRate;
  const [secs, thin, f] = KIT[name];
  const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
  const out = buffer.getChannelData(0);
  let low = 0;
  let peak = 0;
  const all = thin > 0.8;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const n = Math.random() * 2 - 1;
    const x = all ? f(t, n) : n;
    low += (x - low) * (all ? thin : 0.4);
    const v = all ? x - low : f(t, thin ? n - low * thin : low);
    out[i] = v * Math.min(1, (out.length - i) / 400);
    peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak;
  return buffer;
}

interface Hit {
  drum: Drum;
  level: number;
  /** How fast it is played back. */
  rate?: number;
  /** Where in the kit it stands. */
  side?: -1 | 0 | 1;
  /** And which kit, from left to right, if it isn't the usual one. */
  sides?: readonly AudioNode[];
}

export function hit(cue: Cue, { drum, level, rate = 1, side = 0, sides = cue.mixer.kitSides }: Hit): void {
  const { mixer, now } = cue;
  const s = mixer.ctx.createBufferSource();
  s.buffer = drumOf(mixer, drum);
  // Nobody hits a thing the same way twice.
  s.playbackRate.value = rate * (0.985 + Math.random() * 0.03);
  s.connect(mixer.fader(level * (0.88 + Math.random() * 0.24), sides[side + 1]));
  s.start(now);
  signIn(mixer, now, now + s.buffer.duration / rate);
}
