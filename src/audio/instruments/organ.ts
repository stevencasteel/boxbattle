/** The king's pipes. */
import type { Cue } from "./cue";
import { envelope, type Shape } from "./tones";

/** A breath of the organ, to be played into. It lets through everything below `bright` hertz, which goes from the one to the other `over` so long. */
export function organ(cue: Cue, { bright, over, ...shape }: Shape & { bright: [number, number]; over: number }): BiquadFilterNode {
  const pipe = cue.mixer.ctx.createBiquadFilter();
  pipe.type = "lowpass";
  pipe.frequency.setValueAtTime(bright[0], cue.now);
  pipe.frequency.exponentialRampToValueAtTime(bright[1], cue.now + over);
  pipe.connect(envelope(cue, shape));
  return pipe;
}
