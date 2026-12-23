import type { Depth, Tones } from "./place";
import { PLACES } from "./places";
import { BONE, INK, mix, type RGB, type Theme } from "@/game/palette";

/** TEMP */

export const isDay = (th: Theme) => th.field[1] > 170;

export const BLACK: RGB = [0, 0, 0];

export const airOf = (th: Theme) => PLACES.get(th)?.air ?? 1;

export function tones(th: Theme, depth: Depth): Tones {
  const day = isDay(th);
  const air = airOf(th);
  const body = day
    ? mix(
        mix(th.field, th.slab, { deep: 0.12, far: 0.24, mid: 0.42, near: 0.62, front: 0.95, close: 1 }[depth]),
        th.tint,
        { deep: 0.34, far: 0.24, mid: 0.1, near: 0, front: 0, close: 0 }[depth]
      )
    : {
        deep: mix(mix(th.field, th.haze, 0.5 * air), th.tint, 0.1),
        far: mix(mix(th.field, th.haze, 0.22 * air), th.tint, 0.09),
        mid: mix(th.field, th.wall, 0.4),
        near: mix(th.wall, th.field, 0.14),
        front: mix(th.wall, BLACK, 0.36),
        close: mix(th.wall, BLACK, 0.66),
      }[depth];
  // The farther away, the less there is to choose between its light side and its dark.
  return {
    th,
    day,
    body,
    lit: day
      ? mix(body, th.haze, 0.55)
      : mix(body, mix(th.haze, th.tint, 0.3), { deep: 0.2, far: 0.3, mid: 0.3, near: 0.2, front: 0.1, close: 0 }[depth]),
    dim: day
      ? mix(body, mix(th.slab, INK, 0.3), 0.26)
      : mix(body, BLACK, { deep: 0.1, far: 0.22, mid: 0.36, near: 0.4, front: 0.4, close: 0 }[depth]),
    glow: day ? th.haze : mix(th.haze, BONE, 0.3),
    tint: th.tint,
  };
}
