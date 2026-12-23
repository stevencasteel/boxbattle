/**
 * Where in his cycle the music has got to, for whatever is drawn in time with it. It follows the band when there is
 * one to be heard, and otherwise keeps the same time by itself, so that it all looks the same with the sound off.
 */

import { audio } from "@/audio/audio";
import { SCORE, type Mood } from "@/audio/score";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { FIGHTS } from "@/game/world/fights";
import type { Corners } from "./shape";

/** What the band can say about it. Neither is there while there is no band. */
interface Counting {
  /** How far through his cycle the music is, 0 to 1. */
  cycle?: number | null;
  /** And how many he is counting to. */
  corners?: number;
}

/** What is being played here, or would be. */
const moodOf = (g: Game): Mood =>
  g.road ? g.road.plan.mood : g.scene === "fight" || g.scene === "turn" ? FIGHTS[g.fight].mood : g.scene === "home" ? "home" : "title";

let cycle = 0;
let last = 0;
/** How far through the cycle it is, 0 to 1. Called as often as you like in a frame. `n` is how many he counts to here. */
export function cycleNow(g: Game, n: Corners): number {
  const dt = clamp(g.time - last, 0, 0.1);
  last = g.time;
  if (!dt) return cycle;
  // The score is timed in beats of four sixteenths. His are as long as its `foot`.
  const { bpm, foot } = SCORE[moodOf(g)];
  cycle += (dt * bpm * 4) / foot / 60 / n;
  const band = audio.band as unknown as Counting;
  if (typeof band.cycle === "number" && band.corners === n) {
    // Not a jump: it leans towards the band, the short way round.
    const off = band.cycle - cycle;
    cycle += (off - Math.round(off)) * (1 - Math.exp(-3 * dt));
  }
  return (cycle -= Math.floor(cycle));
}
