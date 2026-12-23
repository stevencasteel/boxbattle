/** Some people a long way off, singing one note. Under the band, and wherever something is over. */
import { hz } from "../harmony";
import type { Mixer } from "../mixer";
import { damper, hold, signIn, type Cue } from "./cue";

/** The note the choir was recorded on, so to speak. Close to middle C, and a whole number of waves long. */
const SUNG = 262;

let choir: AudioBuffer | null = null;

/** All of them on one note and none of them quite. One second, that joins up, worked out once. */
export const choirOf = ({ ctx }: Mixer): AudioBuffer => (choir ??= makeChoir(ctx));

function makeChoir(ctx: AudioContext): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, rate, rate);
  const loud = [1, 0.42, 0.3, 0.12, 0.05, 0.03];
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    loud.forEach((vel, h) => {
      for (const off of [-1, 0, 1]) {
        // A whole hertz at a time, or the ends won't meet.
        const w = (2 * Math.PI * (SUNG * (h + 1) + off * (1 + (h >> 1)))) / rate;
        const k = 2 * Math.cos(w);
        const start = (ch * 2.1 + h * 1.7 + off * 2.6) % 6.283;
        let [a, b] = [Math.sin(start - w), Math.sin(start - 2 * w)];
        for (let i = 0; i < out.length; i++) {
          const v = k * a - b;
          b = a;
          a = v;
          out[i] += v * vel * 0.24;
        }
      }
    });
  }
  return buffer;
}

interface Sung {
  midi: number;
  at?: number;
  level: number;
  dur: number;
  /** How long it takes to come up. */
  swell?: number;
  /** Part of the band, which may be told to stop for breath. */
  held?: boolean;
  out?: AudioNode;
}

/** Slow to come and slow to go. */
export function sing(cue: Cue, { midi, at = 0, level, dur, swell = dur * 0.3, held = false, out = cue.out }: Sung): void {
  const { mixer } = cue;
  const t = cue.now + at;
  const s = mixer.ctx.createBufferSource();
  s.buffer = choirOf(mixer);
  s.loop = true;
  s.playbackRate.value = hz(midi) / SUNG;
  const g = mixer.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.setTargetAtTime(level, t, swell / 2.5);
  g.gain.setTargetAtTime(0, t + dur, 0.12);
  if (held) hold(mixer, g.gain, t + dur + 0.5);
  s.connect(g);
  g.connect(out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.55);
  // First to go: nobody is looking at them.
  signIn(mixer, t, t + dur + 0.55, level * 0.4, damper(g.gain, s));
}
