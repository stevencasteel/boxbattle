/** The cuff of THE HAND: a tube of pleated paper that the hand comes up out of, and it goes round when the hand does. */

import { unit } from "./handBones";
import { spotOn, stitched, takes, turned, WORN, type Paper } from "./handParts";
import { clockwise, rimOf } from "./outline";
import type { Piece } from "./puppet";
import { rivet } from "./trim";
import { fillPoints } from "@/art/king/cutting";
import { tape } from "@/art/king/fastenings";
import type { Ctx, Pt } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { HandPose } from "@/game/inside/bosses/poses";
import { BONE, INK, css, mix } from "@/game/palette";

/** Where it begins and ends; how wide it is there; and how deep it is for how wide. */
const [TOP, FOOT] = [98, 188];
const [NARROW, WIDE] = [96, 107];
const OVAL = 0.66;
const PLEATS = 18;
/** How far round the button is: on the back of the hand, on the side of the little finger. */
const BUTTON = 0.85;

/** Round it, at that height. */
const round = (p: HandPose, a: number, y: number, k = 1): Pt => {
  const w = lerp(NARROW, WIDE, (y - TOP) / (FOOT - TOP)) * k;
  return spotOn(p, Math.cos(a) * w, y, Math.sin(a) * w * OVAL);
};
/** Where the half of it that you can see begins. */
function edge(p: HandPose): number {
  const turn = clamp(p.palm) * Math.PI;
  return Math.atan2(OVAL * Math.sin(turn), Math.cos(turn));
}
const arc = (p: HandPose, from: number, to: number, y: number, k = 1, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => round(p, lerp(from, to, i / n), y + wander(i * 1.7 + y) * 1.4, k));

/** The far side of the inside of it. */
export function cuffBehind(p: HandPose, s: Paper, at: DOMMatrix): Piece {
  const a = edge(p);
  const rim = rimOf(clockwise([...arc(p, a, a + TAU, TOP, 1.03, 24).slice(1)]));
  return {
    rim,
    at,
    inside: true,
    paint: (ctx) => {
      ctx.fillStyle = css(mix(s.lo, INK, 0.55));
      ctx.fill(rim.path);
      ctx.strokeStyle = css(mix(s.base, s.lo, 0.4));
      ctx.lineWidth = 4;
      ctx.stroke(rim.path);
    },
  };
}

export function cuffInFront(p: HandPose, s: Paper, at: DOMMatrix): Piece {
  const from = edge(p);
  const to = from + Math.PI;
  const [top, foot] = [arc(p, from, to, TOP, 1.03), arc(p, from, to, FOOT)];
  const rim = rimOf(clockwise([...top, ...[...foot].reverse()]));
  return {
    rim,
    at,
    worn: WORN,
    paint: (ctx) => {
      ctx.save();
      ctx.translate(3, 5);
      ctx.fillStyle = css(mix(s.lo, INK, 0.45));
      ctx.fill(rim.path);
      ctx.restore();
      ctx.fillStyle = css(s.base);
      ctx.fill(rim.path);
      pleated(ctx, p, s, from, to);
      // Folded down on itself along the top, and hemmed.
      const lip = arc(p, from, to, TOP + 15, 1.03);
      fillPoints(ctx, [...arc(p, from, to, TOP + 19, 1.03), ...[...lip].reverse()], css(INK, 0.3));
      fillPoints(ctx, [...top, ...[...lip].reverse()], css(mix(s.hi, BONE, 0.4)));
      stitched(ctx, arc(p, from, to, FOOT - 11), s);
      ctx.strokeStyle = css(mix(s.lo, INK, 0.5));
      ctx.lineWidth = 2.6;
      ctx.stroke(rim.path);
      if (p.side === "back") {
        const [x, y] = round(p, from + Math.PI / 2, 158);
        tape(ctx, x, y, 0.03, 118, 22, 5);
      } else button(ctx, p, s);
    },
  };
}

/** Each face of it takes the light for itself, and they go by as it turns. */
function pleated(ctx: Ctx, p: HandPose, s: Paper, from: number, to: number): void {
  const step = TAU / PLEATS;
  for (let i = Math.floor(from / step); i * step < to; i++) {
    const [a, b] = [Math.max(from, i * step), Math.min(to, (i + 1) * step)];
    if (b - a < 0.01) continue;
    const mid = (i + 0.5) * step + ((((i % 2) + 2) % 2) * 2 - 1) * 0.36;
    const lit = turned(p, unit([Math.cos(mid) * OVAL, -0.1, Math.sin(mid)]));
    fillPoints(ctx, [round(p, a, TOP), round(p, b, TOP), round(p, b, FOOT), round(p, a, FOOT)], css(takes(s, lit)));
  }
}

/** One button. It has never been undone. */
function button(ctx: Ctx, p: HandPose, s: Paper): void {
  const facing = turned(p, unit([Math.cos(BUTTON) * OVAL, 0, Math.sin(BUTTON)]))[2];
  if (facing < 0.05) return;
  const [x, y] = round(p, BUTTON, 153);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  rivet(ctx, 0, 0, 12, s, [-0.7, -0.7]);
  ctx.fillStyle = css(INK, 0.7);
  for (const [u, v] of [
    [-4, -4],
    [2, -4],
    [-4, 2],
    [2, 2],
  ])
    ctx.fillRect(u, v, 2.4, 2.4);
  ctx.restore();
}
