/** Paper, on strings. */

import { blob, box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { paint, part, ring, type Kit, type Piece } from "./kit";
import { css, mix } from "@/game/palette";
import { T } from "@/game/tuning";

export function lanterns(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  for (const p of ps) {
    const s = Math.min(1, 6.4 / p.n);
    const len = p.y - T;
    const a = Math.sin(k.time * 0.9 + p.i * 1.7) * 0.025 + p.jolt * 0.006 + ring(p, 5.4, 1.1) * 0.24 * (p.i % 2 ? 1 : -1);
    ctx.save();
    ctx.translate(p.x, T - (1 - p.t) * (len + 120));
    ctx.rotate(a);
    ctx.strokeStyle = css(k.dim, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, len - 40 * s);
    ctx.stroke();
    ctx.translate(0, len);
    ctx.scale(s * (1 + p.hit * 0.1), s * (1 - p.hit * 0.06));
    halo(ctx, 0, 0, 170, k.hue, (p.on * 0.44 + p.hit * 0.36) * k.glow);
    if (p.on > 0.02) {
      // What it throws on whatever is behind it, which swings when it does.
      ctx.fillStyle = css(k.hue, p.on * (0.09 + 0.02 * Math.sin(k.time * 7 + p.i * 3)) * k.glow);
      for (const w of [150, 105]) {
        ctx.beginPath();
        ctx.moveTo(-18, 40);
        ctx.lineTo(-w, 330);
        ctx.quadraticCurveTo(0, 370, w, 330);
        ctx.lineTo(18, 40);
        ctx.fill();
      }
    }
    const c = paint(k, p);
    part(k, () => blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92), c, 0.36);
    ctx.save();
    ctx.beginPath();
    blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(8, -60, 60, 120);
    inkOver(ctx, "shade", 0.4 * k.hatch);
    ctx.strokeStyle = css(mix(c, k.dim, 0.6), 0.7);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let r = -3; r <= 3; r++)
      ctx.ellipse(0, 0, Math.abs(r) * 16 + 1, 47, 0, r < 0 ? Math.PI / 2 : -Math.PI / 2, r < 0 ? Math.PI * 1.5 : Math.PI / 2);
    ctx.stroke();
    ctx.restore();
    for (const y of [-50, 42]) {
      ctx.beginPath();
      cut(ctx, box(-20, y, 40, 9), 1, y + p.i);
      ink(ctx, k.dim, 0.2);
    }
    ctx.fillStyle = css(k.dim);
    ctx.fillRect(-1.5, 50, 3, 26);
    ctx.restore();
  }
}
