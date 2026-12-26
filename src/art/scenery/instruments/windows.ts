/** Somebody has come home. */

import { cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { part, sinceStruck, type Kit, type Piece } from "./kit";
import { BONE, css, mix } from "@/game/palette";
import { L, R, SIZE } from "@/game/tuning";

export function windows(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  for (const p of ps) {
    const w = Math.min(122, ((R - L) / p.n) * 0.86);
    const y = p.y + p.jolt * 0.5 + (1 - p.t) * (SIZE - p.y + 160);
    const top = y - w * 0.62;
    const wall = mix(k.body, k.dim, 0.35);
    ctx.save();
    if (k.leans) {
      // About the window, which stays where it is; and not all of them have gone quite as far.
      ctx.translate(p.x, y);
      ctx.rotate(k.leans * (0.7 + ((p.i * 3) % 4) * 0.2));
      ctx.translate(-p.x, -y);
    }
    part(
      k,
      () =>
        cut(
          ctx,
          [
            [p.x - w / 2, top],
            [p.x, top - w * 0.72],
            [p.x + w / 2, top],
            [p.x + w / 2, SIZE + 90],
            [p.x - w / 2, SIZE + 90],
          ],
          2,
          p.i * 3 + 1
        ),
      wall
    );
    ctx.beginPath();
    ctx.rect(p.x, top, w / 2, SIZE);
    inkOver(ctx, "shade", 0.45 * k.hatch);
    // Tiles on the roof of it.
    ctx.beginPath();
    cut(
      ctx,
      [
        [p.x - w * 0.6, top + 4],
        [p.x, top - w * 0.8],
        [p.x + w * 0.6, top + 4],
      ],
      1.6,
      p.i + 20
    );
    ink(ctx, k.dim, 0.2);
    halo(ctx, p.x, y, w * 1.7, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow);
    const a = w * 0.21;
    const h = w * 0.36;
    const arch = (q: number) => {
      ctx.moveTo(p.x - a - q, y + h + q);
      ctx.lineTo(p.x - a - q, y - h * 0.3);
      ctx.quadraticCurveTo(p.x - a - q, y - h - q, p.x, y - h - q * 1.6);
      ctx.quadraticCurveTo(p.x + a + q, y - h - q, p.x + a + q, y - h * 0.3);
      ctx.lineTo(p.x + a + q, y + h + q);
      ctx.closePath();
    };
    ctx.beginPath();
    arch(7);
    ink(ctx, mix(k.lit, k.hue, p.on * 0.3), 0.3);
    ctx.beginPath();
    arch(0);
    ink(ctx, mix(mix(k.dim, k.hue, p.on * 0.86), BONE, p.hit * 0.6 + p.on * 0.16), 0.3);
    if (p.on > 0.02) {
      // Whoever it is comes to look, and jumps when you ring.
      const s = a * (0.62 + (p.i % 3) * 0.16);
      const t = sinceStruck(p);
      const hop = t < 1.6 ? Math.abs(Math.sin(t * 5.9)) * Math.exp(-t * 1.5) * h * 0.7 : 0;
      const x = p.x + Math.sin(k.time * 0.6 + p.i * 2.3) * a * 0.62;
      ctx.save();
      ctx.beginPath();
      arch(0);
      ctx.clip();
      ctx.translate(x, y + h - s / 2 - hop + (1 - p.on) * h);
      ctx.rotate(Math.sin(k.time * 1.2 + p.i * 2.3) * 0.05);
      ctx.fillStyle = css(k.dim, 0.7);
      ctx.fillRect(-s / 2, -s / 2, s, s * 1.2);
      ctx.restore();
    }
    ctx.fillStyle = css(k.dim, 0.85);
    ctx.fillRect(p.x - 2, y - h, 4, h * 2);
    ctx.fillRect(p.x - a, y - 4, a * 2, 4);
    ctx.restore();
  }
}
