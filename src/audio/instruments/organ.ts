/** The king's pipes. */
import type { Cue } from "./cue";
import { hz } from "../harmony";
import { envelope, wave, type Shape } from "./tones";

/** A breath of the organ, to be played into. It lets through everything below `bright` hertz, which goes from the one to the other `over` so long. */
export function organ(cue: Cue, { bright, over, ...shape }: Shape & { bright: [number, number]; over: number }): BiquadFilterNode {
  const pipe = cue.mixer.ctx.createBiquadFilter();
  pipe.type = "lowpass";
  pipe.frequency.setValueAtTime(bright[0], cue.now);
  pipe.frequency.exponentialRampToValueAtTime(bright[1], cue.now + over);
  pipe.connect(envelope(cue, shape));
  return pipe;
}

/** One soft note of it, for when he is singing and not shouting. */
export function pipe(cue: Cue, { midi, level, dur }: { midi: number; level: number; dur: number }): void {
  const out = organ(cue, { level, attack: 0.07, decay: dur, hall: true, bright: [1300, 520], over: dur });
  for (const off of [0.9975, 1.0025]) wave(cue, { wave: "sawtooth", freq: hz(midi) * off, dur: dur + 0.07, out });
}
