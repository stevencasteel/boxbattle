/** Shut until they are sung to. */

import { gouge } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { disc } from "@/art/paper/pen";
import { paint, ring, sinceStruck, type Kit, type Piece } from "./kit";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

export function blooms(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  for (const p of ps) {
    const s = Math.min(1.15, 7 / p.n);
    const y = p.y + (1 - p.t) * (SIZE - p.y + 120);
    const lean = Math.sin(k.time * 0.8 + p.i * 2.1) * 9 + p.jolt * 0.7;
    const x = p.x + lean;
    const root = p.x + wander(p.i * 3.3) * 40;
    const stem = mix(k.body, k.dim, 0.3);
    ctx.strokeStyle = css(stem);
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(root, SIZE + 20);
    ctx.quadraticCurveTo(root + (root - p.x), (SIZE + y) / 2 + 60, x, y);
    ctx.stroke();
    ctx.fillStyle = css(mix(k.body, k.lit, 0.3));
    for (const [f, d] of [
      [0.35, 1],
      [0.6, -1],
    ] as const) {
      ctx.beginPath();
      gouge(ctx, p.x + (root - p.x) * f, y + (SIZE - y) * f, -Math.PI / 2 + d * 0.9, 96 * s, 17 * s, d * 12);
      ctx.fill();
    }
    halo(ctx, x, y, 170 * s, k.hue, (p.on * 0.42 + p.hit * 0.4) * k.glow);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean * 0.008);
    ctx.scale(s, s);
    // All at once, and then a little too far.
    const open = Math.max(0.1, 0.16 + 0.84 * p.on + ring(p, 13, 3) * 0.42);
    const c = paint(k, p);
    for (const [n, len, wide, tone] of [
      [7, 74, 25, mix(c, k.dim, 0.22)],
      [6, 52, 21, c],
      [5, 32, 15, mix(c, BONE, 0.16 + p.on * 0.2)],
    ] as const) {
      for (let q = 0; q < n; q++) {
        // Folded up to a bud, or all the way out.
        const u = (q / (n - 1) - 0.5) * 2;
        const a =
          -Math.PI / 2 + Math.sin(k.time * 1.6 + q * 1.3 + p.i) * 0.03 + u * (0.34 + open * (n === 7 ? 2.5 : n === 6 ? 2.25 : 1.9)) * 0.98;
        ctx.beginPath();
        gouge(ctx, 0, 0, a, len * (0.86 + open * 0.24), wide * (0.7 + open * 0.3), 0);
        ink(ctx, tone, 0.4);
        ctx.strokeStyle = css(k.dim, 0.35);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    disc(ctx, 0, 0, 9 + p.on * 5);
    ctx.fillStyle = css(mix(k.dim, BONE, p.on * 0.7));
    ctx.fill();
    const t = sinceStruck(p);
    if (t < 1.5) {
      ctx.fillStyle = css(mix(k.hue, BONE, 0.5), 1 - t / 1.5);
      for (let q = 0; q < 7; q++) {
        const [a, far] = [-Math.PI / 2 + (q - 3) * 0.36, (1 - Math.exp(-t * 3)) * (90 + wander(q * 3 + p.i) * 40)];
        disc(ctx, Math.cos(a) * far, Math.sin(a) * far + t * t * 26, 3.6 - t * 1.6);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
