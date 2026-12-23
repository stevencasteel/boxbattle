/** What he is held together with: tape, thread, staples, pins and bolts. And the holes torn out of him. */

import { fillPoints } from "./cutting";
import { HOLE, TAPE, type Stuff } from "./materials";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, hex, mix, type RGB } from "@/game/palette";

/** Pale, a bit see-through, torn off with his teeth at both ends. */
export function tape(ctx: Ctx, x: number, y: number, a: number, len: number, wide = 11, seed = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const [l, w] = [len / 2, wide / 2];
  const end = (s: number) =>
    [-1, -0.4, 0.1, 0.6, 1].map((v, i): Pt => [s * (l + wander(seed + i * 1.7 + s) * 2.6 - (i % 2 ? 2.4 : 0)), v * w * s]);
  const pts = [...end(1), ...end(-1)];
  ctx.translate(1.4, 2.4);
  fillPoints(ctx, pts, "rgb(0 0 0 / 0.24)");
  ctx.translate(-1.4, -2.4);
  fillPoints(ctx, pts, css(TAPE, 0.9));
  // Where it has gone on over an edge, and a long shine down it.
  ctx.fillStyle = css(mix(TAPE, INK, 0.3), 0.3);
  ctx.fillRect(-l * 0.96, w * 0.35, l * 1.9, w * 0.42);
  ctx.fillStyle = css(BONE, 0.65);
  ctx.fillRect(-l * 0.9, -w * 0.62, l * 1.7, w * 0.24);
  ctx.fillStyle = css(mix(TAPE, INK, 0.4), 0.35);
  ctx.fillRect(wander(seed + 3) * l * 0.5, -w, 1.2, w * 2);
  ctx.restore();
}

/** Big stitches, all the way along something. */
export function stitches(ctx: Ctx, [ax, ay]: Pt, [bx, by]: Pt, gap: number, half: number, seed: number): void {
  const d = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  for (let t = gap * 0.6; t < d; t += gap) {
    const o = wander(seed + t * 0.31) * 2;
    const s = wander(seed + t * 0.17 + 9) * 2.6;
    const [x, y] = [ax + ux * (t + o), ay + uy * (t + o)];
    ctx.moveTo(x - uy * half + ux * s, y + ux * half + uy * s);
    ctx.lineTo(x + uy * half - ux * s, y - ux * half - uy * s);
  }
}

/** One staple, as wide as `len`. */
export function staple(ctx: Ctx, x: number, y: number, a: number, len = 11): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = css(INK, 0.55);
  ctx.fillRect(-len / 2 + 0.6, 0, len, 3.2);
  ctx.fillStyle = css(hex("#f3f4f6"));
  ctx.fillRect(-len / 2, -1.5, len, 2.6);
  ctx.fillStyle = css(HOLE, 0.8);
  ctx.fillRect(-len / 2 - 1.2, -1.2, 1.8, 2.4);
  ctx.fillRect(len / 2 - 0.6, -1.2, 1.8, 2.4);
  ctx.restore();
}

/** A pin with a round head, and the length of it lying along the paper. */
export function pin(ctx: Ctx, x: number, y: number, a: number, head: RGB): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = css(INK, 0.4);
  ctx.fillRect(2, 2, 19, 1.8);
  ctx.fillStyle = css(hex("#dfe2ea"));
  ctx.fillRect(0, -0.8, 7, 1.7);
  ctx.fillRect(13, -0.8, 9, 1.7);
  disc(ctx, 0, 0, 4.4);
  ctx.fillStyle = css(head);
  ctx.fill();
  ctx.restore();
  disc(ctx, x - 1.4, y - 1.5, 1.3);
  ctx.fillStyle = css(BONE, 0.95);
  ctx.fill();
}

/** A bolt with a slot across its head. */
export function bolt(ctx: Ctx, x: number, y: number, r: number, s: Stuff, slot: number): void {
  disc(ctx, x + 0.8, y + 1.4, r + 1.2);
  ctx.fillStyle = css(HOLE, 0.65);
  ctx.fill();
  disc(ctx, x, y, r);
  ctx.fillStyle = css(mix(s.base, s.hi, 0.35));
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(slot);
  ctx.fillStyle = css(s.lo);
  ctx.fillRect(-r * 0.75, -r * 0.16, r * 1.5, r * 0.32);
  ctx.restore();
}

/** Where a square was. Torn, not cut; and nothing behind it. */
export function torn(ctx: Ctx, x: number, y: number, h: number, a: number, seed: number, lip: RGB): void {
  const pts = Array.from({ length: 16 }, (_, q): Pt => {
    const b = (q / 16) * TAU;
    const o =
      (h / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)))) * (0.96 + wander(seed * 7 + q * 1.9) * 0.24) * (q % 4 === 2 ? 0.92 : 1);
    return [x + Math.cos(b + a) * o, y + Math.sin(b + a) * o];
  });
  // The thickness of what it was torn out of, on the side you can see down.
  fillPoints(ctx, pts, css(lip));
  fillPoints(
    ctx,
    pts.map(([u, v]): Pt => [x + (u - x) * 0.9 + h * 0.07, y + (v - y) * 0.9 + h * 0.1]),
    css(HOLE)
  );
}
