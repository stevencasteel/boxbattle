import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";

/** How the world's clock keeps with the band. Everything that turns, swings or bites goes by Arena's `t`, and that goes by this. */

/** The most it will hurry or hang back. Nobody can see so little. */
const LEAN = 0.03;

/**
 * How fast time should go for all of them, `t` seconds in: a shade quicker if the band is ahead by part of a beat, and a
 * shade slower if it is behind, so that they come to turn on the beat and stay there. With nobody to hear it, just as it comes.
 */
export function pace(t: number): number {
  const { cycle, corners, beatLength } = audio.band;
  return cycle === null ? 1 : 1 + LEAN * Math.sin(TAU * (cycle * corners - t / beatLength));
}
