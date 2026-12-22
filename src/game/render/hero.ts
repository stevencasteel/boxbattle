import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB } from "../palette";
import { halo, ink, over } from "./ink";
import { clamp, easeOut, lerp, type Ctx } from "./pen";

/** You. */

/** Two upright marks. You have them, and so did he. */
export function eyes(ctx: Ctx, x: number, y: number, s: number, lookX: number, lookY: number, open: number, color: RGB): void {
  const h = Math.max(2.6, 12 * open) * s;
  const w = (open < 0.3 ? 7.5 : 5.2) * s;
  ctx.fillStyle = css(color);
  for (const d of [-1, 1]) {
    // The far eye tucks in as the head turns.
    const ex = x + (d * (6.6 - Math.abs(lookX) * 0.9) + lookX * 6) * s;
    ctx.fillRect(ex - w / 2, y + (lookY * 5.5 - 1.5) * s - h / 2, w, h);
  }
}

/**
 * One square, four edges. An edge that has been lost is a side that has been bitten.
 * This is the health bar.
 */
export function square(ctx: Ctx, edges: readonly boolean[], mend: readonly number[], fill: RGB, line: RGB, size: number): void {
  const h = size / 2;
  const bite = size * 0.13;
  ctx.beginPath();
  ctx.moveTo(-h, -h);
  for (let e = 0; e < 4; e++) {
    // Walk the outline clockwise from the top left.
    const a = (e * Math.PI) / 2;
    const cos = Math.round(Math.cos(a));
    const sin = Math.round(Math.sin(a));
    const at = (u: number, v: number) => ctx.lineTo(cos * u - sin * v, sin * u + cos * v);
    if (!edges[e]) {
      at(-h * 0.62, -h + bite * 0.9);
      at(-h * 0.3, -h + bite * 0.25);
      at(h * 0.02, -h + bite * 1.35);
      at(h * 0.38, -h + bite * 0.35);
      at(h * 0.66, -h + bite);
    }
    at(h, -h);
  }
  ctx.closePath();
  ink(ctx, fill, 0.3);
  // Folded once, corner to corner.
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(h, -h);
  ctx.lineTo(h, h);
  ctx.lineTo(-h, h);
  ctx.closePath();
  ctx.fillStyle = css(line === BONE ? INK : mix(fill, INK, 0.6), 0.2);
  ctx.fill();
  over(ctx, "shade", 0.3);
  ctx.restore();
  const w = size * 0.115;
  for (let e = 0; e < 4; e++) {
    if (!edges[e]) continue;
    const fresh = clamp(1 - mend[e] / 0.5);
    ctx.save();
    ctx.rotate((e * Math.PI) / 2);
    ctx.fillStyle = css(mix(line, BONE, fresh));
    const out = fresh * size * 0.15;
    ctx.fillRect(-h - out, -h - out, size + out * 2, w + out);
    ctx.restore();
  }
}

export function player(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p, theme: th } = g;
  for (const s of g.fx.ghosts) {
    const w = 40 * s.sx * (0.5 + 0.5 * s.life);
    const h = 40 * s.sy * (0.5 + 0.5 * s.life);
    ctx.fillStyle = css(th.player, 0.34 * s.life);
    ctx.fillRect(s.x - w / 2, s.y - h / 2, w, h);
  }
  if (p.dead) return;
  // Hurt: blink, but never vanish.
  const biting = g.scene === "fight" || g.scene === "path";
  const dim = p.invuln > 0 && p.invuln < 90 && biting && Math.floor(p.invuln * 14) % 2 === 0;
  const feet = p.ground ? 20 : 0;
  // Down to the last edge, it cannot quite keep still.
  const shiver = p.edgeCount === 1 && biting ? Math.sin(g.time * 70) * 0.9 : 0;
  halo(ctx, p.x, p.y, 96, th.player, 0.2);
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha) + 6, lerp(p.py, p.y, alpha) + feet - p.bob + 9);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.rotate(p.roll);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fillRect(-20, -20, 40, 40);
  ctx.restore();
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha) + shiver, lerp(p.py, p.y, alpha) + feet - p.bob);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.rotate(p.roll);
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.9);
  ctx.fillRect(-24, -24, 48, 48);
  square(ctx, p.edges, p.mend, p.dashing ? mix(th.player, BONE, 0.45) : th.player, th.playerEdge, 40);
  eyes(ctx, 0, 0, 1, p.lookX, p.lookY, p.open, INK);
  ctx.restore();
}

/** One bone crescent, sweeping. Alternate swings alternate direction, and it grows with the melody. */
export function slash(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p } = g;
  const s = p.swing;
  if (!s) return;
  const t = clamp((s.t + alpha / 60) / 0.17);
  if (t >= 1) return;
  const base = s.dir === "up" ? -Math.PI / 2 : s.dir === "down" ? Math.PI / 2 : s.face > 0 ? 0 : Math.PI;
  const way = s.flip ? 1 : -1;
  const from = -1.35;
  const to = 1.25;
  const head = base + way * lerp(from, to, easeOut(t));
  const tail = base + way * lerp(from, to, clamp(t * 1.5 - 0.5) ** 1.5);
  const power = g.shown / g.ward.n;
  const r = 98 + power * 14;
  const blade = (color: RGB, thick: number, reach: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = lerp(tail, head, i / steps);
      ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    }
    // Thin at the tail, full at the head.
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const a = lerp(tail, head, u);
      const w = thick * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.62) * (1 - t * 0.55) * u;
      ctx.lineTo(Math.cos(a) * (reach - w), Math.sin(a) * (reach - w));
    }
    ctx.closePath();
    ctx.fill();
    // Dry at the edges, the way a brush is when it moves that fast.
    over(ctx, "drag", 0.4);
  };
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  if (power > 0) blade(mix(g.theme.lit, g.ward.hue, power), 44 + power * 16, r + 5);
  blade(g.theme.text, 34 + power * 8, r);
  ctx.restore();
}
