/**
 * The thing in the scene that fills up as you play. Ten of them, each with its own way of arriving, of waiting, and of
 * being lit. They hang between the scenery and the fight, and never get in front of it.
 */

import type { Ctx } from "@/art/paper/pen";
import { blooms } from "./blooms";
import { chimes } from "./chimes";
import { harp } from "./harp";
import type { Kit, Piece } from "./kit";
import { lanterns } from "./lanterns";
import { moons } from "./moons";
import { pipes } from "./pipes";
import { rose } from "./rose";
import { square } from "./square";
import { stars } from "./stars";
import { windows } from "./windows";
import { PLACES } from "@/art/scenery/places";
import { isDay, sunOf } from "@/art/scenery/tones";
import { clamp, overshoot } from "@/engine/math";
import type { Instrument } from "@/game/bells/instruments";
import { BONE, INK, mix, type Theme } from "@/game/palette";
import { FLOOR, SIZE } from "@/game/tuning";

/** Which of them goes with which shape. */
const DRAW: Record<Instrument["ward"]["shape"], (k: Kit, pieces: readonly Piece[]) => void> = {
  pipes,
  moons,
  lanterns,
  windows,
  harp,
  blooms,
  rose,
  chimes,
  stars,
  square,
};

/**
 * `pulse` and `jolt` are how recently each piece was struck, and how hard it is being shaken. `x` and `y` are how far
 * the pen has been moved to get here, so that nothing is drawn below the floor.
 */
export function drawInstrument(
  ctx: Ctx,
  o: Instrument,
  th: Theme,
  time: number,
  pulse: readonly number[],
  jolt: readonly number[],
  x: number,
  y: number
): void {
  const { ward: w } = o;
  if (o.in <= 0.01) return;
  const day = isDay(th);
  const kit: Kit = {
    ctx,
    th,
    hue: day ? mix(w.hue, th.lit, w.shape === "pipes" ? 0.55 : 0.16) : w.hue,
    time,
    body: day ? mix(th.pipe, th.slab, 0.26) : th.pipe,
    lit: day ? mix(th.slab, BONE, 0.3) : mix(th.pipe, mix(th.haze, sunOf(th), 0.45), 0.5),
    dim: day ? mix(th.slab, INK, 0.4) : mix(th.pipe, th.wall, 0.72),
    glow: day ? 0.5 : 1,
    leans: PLACES.get(th)?.leans ?? 0,
    hatch: day ? 0.24 : 0.7,
  };
  const pieces = o.spots.map(([x, y], i): Piece => {
    const t = clamp(o.in * 1.75 - (i / w.n) * 0.7);
    return { i, n: w.n, x, y, on: o.glow[i], hit: pulse[i], jolt: jolt[i], t: o.in > 0.985 ? 1 : overshoot(t) };
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(-x, -y, SIZE, FLOOR + 140);
  ctx.clip();
  DRAW[w.shape](kit, pieces);
  ctx.restore();
}
