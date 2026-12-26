/** What every part of THE HAND is folded from: paper in three dimensions, and how a face of it takes the light. */

import { minus, seen, unit, type V3 } from "./handBones";
import type { Stuff } from "./materials";
import type { Ctx, Pt } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import type { HandPose } from "@/game/inside/bosses/poses";
import { INK, css, mix, type RGB } from "@/game/palette";

/** The light, in three dimensions: up, to the left, and on your side of the page. */
const SUN: V3 = unit([-0.62, -0.62, 0.48]);

/** How unevenly the white went on. */
export const WORN = 0.2;

/** Paper, and which way the light is from it. */
export interface Paper extends Stuff {
  sun: V3;
}
/** Hung up by the wrist, it is still lit from above. */
export function paperOf(s: Stuff, p: HandPose): Paper {
  const [c, k] = [Math.cos(p.tilt), Math.sin(p.tilt)];
  return { ...s, sun: [SUN[0] * c + SUN[1] * k, SUN[1] * c - SUN[0] * k, SUN[2]] };
}

export const flatten = ([x, y]: V3): Pt => [x, y];
/** A place on the hand, on the page. */
export const spotOn = (p: HandPose, x: number, y: number, z: number): Pt => flatten(seen(p, [x, y, z]));
/** The same for a direction. */
export const turned = (p: HandPose, d: V3): V3 => unit(minus(seen(p, d), seen(p, [0, 0, 0])));

/** How a face of paper takes it, whichever way that is turned. */
export function takes(s: Paper, n: V3): RGB {
  const k = n[0] * s.sun[0] + n[1] * s.sun[1] + n[2] * s.sun[2];
  return k > 0.35 ? mix(s.base, s.hi, Math.min(1, (k - 0.35) * 1.75)) : mix(s.base, s.lo, Math.min(0.95, (0.35 - k) * 1.05));
}

/** Small stitches in thread. */
export function stitched(ctx: Ctx, pts: readonly Pt[], s: Stuff): void {
  sewn(
    ctx,
    pts.slice(1).map((q, i) => [pts[i], q]),
    s
  );
}

/** The same along a great many short pieces, some of which may not be there. */
export function sewn(ctx: Ctx, all: readonly (readonly [Pt, Pt])[], s: Stuff): void {
  ctx.beginPath();
  let last: Pt | null = null;
  for (const [a, b] of all) {
    if (!last || Math.hypot(a[0] - last[0], a[1] - last[1]) > 0.5) ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    last = b;
  }
  ctx.setLineDash([5.5, 4.5]);
  ctx.lineCap = "butt";
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = css(mix(s.lo, INK, 0.35), 0.85);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** From here to there with a saw: `n` teeth, each leaning the way it goes, standing off to the left of it. */
export function sawn([ax, ay]: Pt, [bx, by]: Pt, n: number, deep: number, seed: number): Pt[] {
  const [dx, dy] = [bx - ax, by - ay];
  const d = Math.hypot(dx, dy) || 1;
  const at = (u: number, o: number): Pt => [ax + dx * u + (dy / d) * o, ay + dy * u - (dx / d) * o];
  return Array.from({ length: n }, (_, i): Pt[] => {
    const w = wander(seed + i * 2.3);
    return [at((i + 0.06) / n, 0), at((i + 0.62 + w * 0.1) / n, deep * (1 + w * 0.3))];
  }).flat();
}
