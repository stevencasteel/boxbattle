/** What is on more than one of them: chips, rivets, a streak of light, a red edge, a hole to look through. */

import { HOLE, STEEL, type Stuff } from "./materials";
import { leaning } from "./puppet";
import { fillPoints, serrate, type Edge } from "@/art/king/cutting";
import { cut } from "@/art/paper/edges";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { hash } from "@/engine/noise";
import { BLOOD, BONE, INK, RED, css, mix } from "@/game/palette";

/** Where it has been knocked, and what it is made of shows. Each is a place and a size. */
export function chipped(ctx: Ctx, under: Stuff, light: Pt, at: readonly (readonly [number, number, number])[]): void {
  at.forEach(([x, y, r], i) => {
    const pts = Array.from({ length: 6 }, (_, k): Pt => {
      const a = (k / 6) * TAU + hash(i * 9) * 3;
      const q = r * (0.55 + hash(i * 13 + k) * 0.75);
      return [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.8];
    });
    fillPoints(
      ctx,
      pts.map(([u, v]): Pt => [u - light[0] * 1.3, v - light[1] * 1.3]),
      css(BONE, 0.75)
    );
    fillPoints(ctx, pts, css(mix(under.base, under.lo, 0.35)));
  });
}

/** A round head, hammered flat. */
export function rivet(ctx: Ctx, x: number, y: number, r: number, s: Stuff, light: Pt): void {
  disc(ctx, x - light[0] * 1.6, y - light[1] * 1.6, r + 1);
  ctx.fillStyle = css(INK, 0.6);
  ctx.fill();
  disc(ctx, x, y, r);
  ctx.fillStyle = css(leaning(s, Math.atan2(-light[1], -light[0]) + 1, light));
  ctx.fill();
  disc(ctx, x + light[0] * r * 0.22, y + light[1] * r * 0.22, r * 0.72);
  ctx.fillStyle = css(s.base);
  ctx.fill();
  disc(ctx, x + light[0] * r * 0.4, y + light[1] * r * 0.4, r * 0.26);
  ctx.fillStyle = css(mix(s.hi, BONE, 0.5));
  ctx.fill();
}

/** The same thing from behind: two legs of it, bent flat. */
export function splayed(ctx: Ctx, x: number, y: number, r: number, light: Pt, a = 0.5): void {
  for (const way of [0, Math.PI]) {
    const q = a + way + (way ? 0.35 : 0);
    const [c, s] = [Math.cos(q), Math.sin(q)];
    const leg = (o: number): Pt[] => [
      [x - s * r * 0.36, y + c * r * 0.36],
      [x + c * r * 1.9 - s * r * 0.3, y + s * r * 1.9 + c * r * 0.3],
      [x + c * r * 2.3 + o, y + s * r * 2.3 + o],
      [x + c * r * 1.9 + s * r * 0.3, y + s * r * 1.9 - c * r * 0.3],
      [x + s * r * 0.36, y - c * r * 0.36],
    ];
    fillPoints(
      ctx,
      leg(0).map(([u, v]): Pt => [u - light[0] * 2, v - light[1] * 2.4]),
      css(INK, 0.5)
    );
    fillPoints(ctx, leg(0), css(leaning(STEEL, q - Math.PI / 2, light)));
  }
  disc(ctx, x, y, r * 0.5);
  ctx.fillStyle = css(mix(STEEL.base, STEEL.lo, 0.5));
  ctx.fill();
}

/** One hard streak of light on something that shines, with the end of it broken off. */
export function streak(ctx: Ctx, pts: readonly Pt[], wide: number, alpha: number): void {
  const n = pts.length - 1;
  const side = (s: number, i: number): Pt => {
    const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = (wide / 2) * Math.sin(Math.PI * (0.12 + (0.76 * i) / n)) * s;
    return [pts[i][0] - ((q[1] - p[1]) / d) * w, pts[i][1] + ((q[0] - p[0]) / d) * w];
  };
  fillPoints(ctx, [...pts.map((_, i) => side(1, i)), ...pts.map((_, i) => side(-1, n - i))], css(BONE, alpha));
}

/** Along an edge that hurts, from `a` to `b`, with its teeth to the left as you go; and the shade of itself behind it. */
export function redEdge(ctx: Ctx, a: Pt, b: Pt, e: Edge, seed: number, back = 5): void {
  const p = new Path2D();
  serrate(p, a, b, e, seed, back);
  ctx.fillStyle = css(RED);
  ctx.fill(p);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [((b[1] - a[1]) / d) * back * 0.55, (-(b[0] - a[0]) / d) * back * 0.55];
  ctx.strokeStyle = css(mix(RED, BLOOD, 0.75));
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(a[0] - nx, a[1] - ny);
  ctx.lineTo(b[0] - nx, b[1] - ny);
  ctx.stroke();
}

/** Cut right through the board, for an eye that is on the other side of it. */
export function peephole(ctx: Ctx, x: number, y: number, r: number, light: Pt, seed: number): void {
  const hole = (dx: number, dy: number, k: number): void => {
    ctx.beginPath();
    cut(
      ctx,
      Array.from({ length: 8 }, (_, i): Pt => {
        const a = (i / 8) * TAU + 0.2;
        return [x + dx + Math.cos(a) * r * k, y + dy + Math.sin(a) * r * k];
      }),
      1.6,
      seed,
      12
    );
  };
  hole(0, 0, 1);
  ctx.fillStyle = css(BONE, 0.9);
  ctx.fill();
  hole(-light[0] * 2.4, -light[1] * 2.4, 0.95);
  ctx.fillStyle = css(HOLE);
  ctx.fill();
}
