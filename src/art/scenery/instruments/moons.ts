/** They wax. */

import { blob } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { disc } from "@/art/paper/pen";
import { part, ring, sinceStruck, type Kit, type Piece } from "./kit";
import { TAU, clamp } from "@/engine/math";
import { BONE, css, mix } from "@/game/palette";

export function moons(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  for (const p of ps) {
    const r = Math.min(62, 340 / p.n) * (0.4 + 0.6 * p.t) * (1 + p.hit * 0.12);
    const y = p.y + p.jolt * 0.6 + Math.sin(k.time * 0.7 + p.i * 1.3) * 4 + ring(p, 14, 3.4) * 16;
    // Struck, it goes round twice on its thread, and slows.
    const spin = Math.cos((1 - Math.exp(-sinceStruck(p) * 2.6)) * TAU * 2) * 0.98 + 0.02;
    ctx.globalAlpha = clamp(p.t * 1.4);
    halo(ctx, p.x, y, r * 3.1, k.hue, (p.on * 0.42 + p.hit * 0.35) * k.glow);
    ctx.strokeStyle = css(k.lit, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, y - r);
    ctx.lineTo(p.x, y - r - 700);
    ctx.stroke();
    ctx.save();
    ctx.translate(p.x, 0);
    ctx.scale(spin, 1);
    ctx.translate(-p.x, 0);
    // Until it is rung it is hardly there: thin card, with the sky showing through it, and a line round the outside.
    ctx.globalAlpha *= 0.42 + 0.58 * p.on;
    part(k, () => blob(ctx, p.x, y, r, 2, p.i + 4), k.body);
    ctx.globalAlpha = clamp(p.t * 1.4);
    if (p.on < 1) {
      ctx.strokeStyle = css(k.lit, 0.8 * (1 - p.on));
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      blob(ctx, p.x, y, r, 2, p.i + 4);
      ctx.stroke();
    }
    ctx.beginPath();
    blob(ctx, p.x, y, r, 2, p.i + 4);
    ctx.clip();
    // The bright side, coming round.
    const bright = mix(mix(k.lit, k.hue, 0.2 + p.on * 0.5), BONE, p.on * 0.22 + p.hit * 0.4);
    const phase = 0.2 + 0.8 * p.on;
    ctx.beginPath();
    ctx.arc(p.x, y, r + 3, Math.PI / 2, -Math.PI / 2);
    ctx.ellipse(p.x, y, Math.abs(1 - phase * 2) * (r + 3), r + 3, 0, -Math.PI / 2, Math.PI / 2, phase < 0.5);
    ink(ctx, bright, 0.5);
    ctx.fillStyle = css(k.dim, 0.24);
    for (const [a, d, s] of [
      [2.6, 0.5, 0.2],
      [3.7, 0.36, 0.13],
      [0.6, 0.44, 0.24],
      [5.2, 0.62, 0.12],
    ] as const) {
      disc(ctx, p.x + Math.cos(a + p.i) * r * d, y + Math.sin(a + p.i) * r * d, r * s);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
