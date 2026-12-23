/** Organ pipes, as tall as they sound. */

import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { paint, part, ring, shine, sinceStruck, type Kit, type Piece } from "./kit";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";
import { L, R, SIZE } from "@/game/tuning";

/** What a pipe has to say for itself: three rings of paper steam, one after another. */
function puffs(k: Kit, p: Piece, top: number): void {
  const { ctx } = k;
  const t = sinceStruck(p);
  if (t > 1.7) return;
  for (let i = 0; i < 3; i++) {
    const u = (t - i * 0.13) / 1.2;
    if (u <= 0 || u >= 1) continue;
    const y = top - 14 - (1 - (1 - u) ** 2) * (150 - i * 30);
    const r = 20 + u * 38 - i * 3;
    ctx.beginPath();
    ctx.ellipse(p.x + wander(i * 5 + u * 2 + p.i) * 16, y, r, r * 0.42, wander(p.i + i * 3 + u) * 0.3, 0, TAU);
    ctx.strokeStyle = css(mix(k.hue, BONE, 0.3), (1 - u) * 0.75);
    ctx.lineWidth = 11 * (1 - u) + 2;
    ctx.stroke();
  }
}

export function pipes(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  for (const p of ps) {
    const w = Math.min(118, (R - L) / p.n - 12);
    const x = p.x - w / 2;
    const top = p.y - ring(p, 19, 4.5) * 40 + p.jolt + (1 - p.t) * (SIZE - p.y + 60);
    puffs(k, p, top);
    const c = paint(k, p);
    part(k, () => cut(ctx, box(x, top, w, SIZE - top + 40), 2, p.i * 5 + 3), c);
    // Round: light down one side, and shade down the other.
    shine(ctx, x + w * 0.15, top + 22, SIZE - top, w * 0.055, mix(c, BONE, 0.34), p.i);
    ctx.beginPath();
    ctx.rect(x + w * 0.58, top, w * 0.42, SIZE);
    inkOver(ctx, "shade", 0.5 * k.hatch);
    // The lip, and the mouth it speaks out of.
    ctx.beginPath();
    cut(ctx, box(x - 5, top - 4, w + 10, 15), 1.4, p.i + 9);
    ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.25);
    ctx.fillStyle = css(mix(k.dim, k.hue, p.on * 0.24 + p.hit * 0.4));
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, 812);
    ctx.quadraticCurveTo(p.x, 824, x + w * 0.76, 812);
    ctx.lineTo(x + w * 0.64, 770);
    ctx.quadraticCurveTo(p.x, 758, x + w * 0.36, 770);
    ctx.fill();
    halo(ctx, p.x, top + 10, 130 + p.hit * 60, k.hue, (p.on * 0.32 + p.hit * 0.4) * k.glow);
  }
}
