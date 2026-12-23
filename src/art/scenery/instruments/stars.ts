/** You join them up. It turns out to be him. */

import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { sinceStruck, type Kit, type Piece } from "./kit";
import { TAU, clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";

export function stars(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  const { n } = ps[0];
  ctx.lineCap = "round";
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % n];
    ctx.globalAlpha = clamp(p.t * 1.3);
    // Where the line is going to be, in dashes, and then the line.
    ctx.strokeStyle = css(k.lit, 0.32);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 13]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const u = Math.min(p.on, q.on);
    if (u < 0.02) return;
    for (const [w, a] of [
      [12, 0.14],
      [3.5, 0.8],
    ] as const) {
      ctx.strokeStyle = css(mix(k.hue, BONE, p.hit * 0.5), a * u);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      const reach = i === n - 1 ? 1 : u;
      const [mx, my] = [(p.x + q.x) / 2 + wander(i * 3) * 9, (p.y + q.y) / 2 + wander(i * 5 + 2) * 9];
      ctx.quadraticCurveTo(mx, my, p.x + (q.x - p.x) * reach, p.y + (q.y - p.y) * reach);
      ctx.stroke();
    }
  });
  for (const p of ps) {
    const s = (13 + p.on * 15 + p.hit * 14) * (0.3 + 0.7 * p.t) * (1 + Math.sin(k.time * 3 + p.i * 2) * 0.07);
    const y = p.y + p.jolt * 0.5;
    const turn = (1 - Math.exp(-sinceStruck(p) * 3)) * Math.PI;
    ctx.globalAlpha = clamp(p.t * 1.3);
    halo(ctx, p.x, y, s * 5, k.hue, (0.1 + p.on * 0.5 + p.hit * 0.3) * k.glow);
    ctx.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU + 0.2 * p.i + turn;
      const d = j % 2 ? s * 0.34 : s * (j % 4 ? 0.8 : 1.15);
      ctx.lineTo(p.x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.2);
  }
  ctx.globalAlpha = 1;
}
