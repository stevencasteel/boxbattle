/** The colours each sheet of scenery is printed in: worked out from the theme, and how far away the sheet is. */

import type { Depth } from "./depths";
import type { Tones } from "./place";
import { PLACES } from "./places";
import { BONE, INK, mix, type RGB, type Theme } from "@/game/palette";

/** Printed dark on light, as it is at home. */
export const isDay = (th: Theme): boolean => th.field[1] > 170;
export const BLACK: RGB = [0, 0, 0];
/** How much light there still is in the air of a place. */
export const airOf = (th: Theme): number => PLACES.get(th)?.air ?? 1;
/** What colour the light is. It is never the colour of the shadows, and that is most of what makes a place look deep. */
export const sunOf = (th: Theme): RGB => th.sun ?? mix(th.haze, BONE, isDay(th) ? 0 : 0.3);

/** How far each sheet has gone from one colour towards another. */
type Share = Record<Depth, number>;
/** By day: from the sky towards the ground, and then the second ink over that. */
const EARTH: Share = { deep: 0.12, far: 0.3, mid: 0.72, near: 0.86, front: 1, close: 1 };
const HAZE: Share = { deep: 0.56, far: 0.46, mid: 0.14, near: 0, front: 0, close: 0 };
/** By night: the farther away, the less there is to choose between its light side and its dark. */
const LIT: Share = { deep: 0.2, far: 0.3, mid: 0.3, near: 0.2, front: 0.1, close: 0 };
const DIM: Share = { deep: 0.1, far: 0.22, mid: 0.36, near: 0.4, front: 0.4, close: 0 };

function night(th: Theme, depth: Depth): RGB {
  const air = airOf(th);
  switch (depth) {
    case "deep":
      return mix(mix(th.field, th.haze, 0.5 * air), th.tint, 0.1);
    case "far":
      return mix(mix(th.field, th.haze, 0.22 * air), th.tint, 0.09);
    case "mid":
      return mix(th.field, th.wall, 0.4);
    case "near":
      return mix(th.wall, th.field, 0.14);
    case "front":
      return mix(th.wall, BLACK, 0.36);
    case "close":
      return mix(th.wall, BLACK, 0.66);
  }
}

const known = new Map<Theme, Partial<Record<Depth, Tones>>>();
/** What to print a sheet in, and anything that hangs from it. */
export function tones(th: Theme, depth: Depth): Tones {
  let set = known.get(th);
  if (!set) known.set(th, (set = {}));
  return (set[depth] ??= work(th, depth));
}

function work(th: Theme, depth: Depth): Tones {
  const { tint } = th;
  const sun = sunOf(th);
  if (isDay(th)) {
    const body = mix(mix(th.field, th.slab, EARTH[depth]), tint, HAZE[depth]);
    return { th, day: true, body, lit: mix(body, th.haze, 0.55), dim: mix(body, mix(th.slab, INK, 0.42), 0.42), glow: th.haze, tint, sun };
  }
  const body = night(th, depth);
  const lit = mix(body, mix(th.haze, tint, 0.3), LIT[depth]);
  return { th, day: false, body, lit, dim: mix(body, BLACK, DIM[depth]), glow: mix(th.haze, sun, 0.8), tint, sun };
}
