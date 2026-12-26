/** You, from behind. You had been one side of a thing all along, and here is the other: plainer, and mended with tape. */

import { TAPE } from "./bosses/materials";
import { square, type Bend } from "@/art/characters/player";
import { fillPoints } from "@/art/king/cutting";
import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";

/** How much duller the back of you is. Still green: it is still you. */
const PLAIN = 0.2;
/** How wide the tape is, as a share of a side. */
const WIDE = 0.27;

/** The same as `square`, with everything it needs to be drawn. */
export function mendedYou(
  ctx: Ctx,
  edges: readonly boolean[],
  mend: readonly number[],
  fill: RGB,
  line: RGB,
  size: number,
  bend?: Bend
): void {
  square(ctx, edges, mend, mix(fill, INK, PLAIN), line, size, bend);
  const h = size / 2;
  const { curlX, curlY } = bend ?? { curlX: 0, curlY: 0 };
  /** The tape lies on you, so it bends when you do. */
  const at = (u: number, v: number): Pt => [u * h + curlX * (v * v - 0.35), v * h + curlY * (u * u - 0.35)];
  // Inside the edges: they are how you are doing, and nothing goes over those.
  const far = 0.74;
  const w = WIDE * 0.72;
  const n = 6;
  const side = (way: number, k = 1): Pt[] =>
    Array.from({ length: n + 1 }, (_, i): Pt => {
      const u = (i / n) * 2 * far - far;
      return at(u - way * w * k, -u - way * w * k);
    });
  const strip = (from: number, to: number, a: number, b: number): Pt[] => {
    const one = side(1).map((p, i): Pt => [p[0] + (side(-1)[i][0] - p[0]) * a, p[1] + (side(-1)[i][1] - p[1]) * a]);
    const two = side(1).map((p, i): Pt => [p[0] + (side(-1)[i][0] - p[0]) * b, p[1] + (side(-1)[i][1] - p[1]) * b]);
    return [...one.slice(from, to), ...two.slice(from, to).reverse()];
  };
  // Torn off at both ends.
  const torn = (corner: number): Pt[] =>
    Array.from({ length: 4 }, (_, i): Pt => {
      const k = (i + 0.5) / 4;
      const out = far + (i % 2 ? 0.09 : -0.02) + wander(i * 2.3 + corner) * 0.03;
      const across = (1 - 2 * k) * w * corner;
      return at(corner * out - across, -corner * out - across);
    });
  const rim = [...side(1), ...torn(1), ...side(-1).reverse(), ...torn(-1)];
  fillPoints(
    ctx,
    rim.map(([x, y]): Pt => [x + size * 0.03, y + size * 0.05]),
    css(INK, 0.32)
  );
  fillPoints(ctx, rim, css(mix(TAPE, BONE, 0.25), 0.95));
  inkOver(ctx, "drag", 0.14);
  fillPoints(ctx, strip(0, n + 1, 0.1, 0.28), css(BONE, 0.75));
  fillPoints(ctx, strip(0, n + 1, 0.8, 1), css(mix(TAPE, INK, 0.35), 0.45));
}
