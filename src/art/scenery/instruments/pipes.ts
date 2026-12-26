/** Organ pipes, as tall as they sound. */

import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { paint, part, ring, shine, sinceStruck, type Kit, type Piece } from "./kit";
import { isDay, sunOf } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import { FLOOR, L, R, SIZE } from "@/game/tuning";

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

/** No two were cut from the same sheet: by day some are from the blue one, and by night some stand a little farther back. */
const cutFrom = (k: Kit, i: number): RGB => {
  const back = (i * 3) % 4;
  return isDay(k.th) ? mix(k.body, back === 1 ? k.th.tint : k.th.slab, back === 1 ? 0.52 : back * 0.16) : mix(k.body, k.dim, back * 0.13);
};

export function pipes(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  const sun = sunOf(k.th);
  for (const p of ps) {
    const w = Math.min(118, (R - L) / p.n - 12);
    const x = p.x - w / 2;
    const top = p.y - ring(p, 19, 4.5) * 40 + p.jolt + (1 - p.t) * (SIZE - p.y + 60);
    puffs(k, p, top);
    const c = paint({ ...k, body: cutFrom(k, p.i) }, p);
    part(k, () => cut(ctx, box(x, top, w, SIZE - top + 40), 2, p.i * 5 + 3), c);
    // Round, as far as card can be: folded twice, so that one side has the light and the other hasn't.
    ctx.fillStyle = css(mix(c, isDay(k.th) ? sun : k.lit, 0.42 + p.hit * 0.2), 0.75);
    ctx.fillRect(x + 1, top + 10, w * 0.15, SIZE);
    ctx.fillStyle = css(mix(c, INK, isDay(k.th) ? 0.24 : 0.42), 0.8);
    ctx.fillRect(x + w * 0.7, top + 10, w * 0.3 - 1, SIZE);
    ctx.beginPath();
    ctx.rect(x + w * 0.52, top, w * 0.48, SIZE);
    inkOver(ctx, "shade", 0.5 * k.hatch);
    shine(ctx, x + w * 0.24, top + 22, SIZE - top, w * 0.045, mix(c, sun, 0.5), p.i);
    // Two bands round it, and the open end, which you can see a little way into.
    for (const y of [top + 46, top + 60]) {
      ctx.fillStyle = css(mix(c, sun, 0.42), 0.7);
      ctx.fillRect(x + 1, y, w - 2, 4);
      ctx.fillStyle = css(mix(c, INK, 0.5), 0.5);
      ctx.fillRect(x + 1, y + 4, w - 2, 3);
    }
    ctx.beginPath();
    cut(ctx, box(x - 6, top - 5, w + 12, 19), 1.4, p.i + 9);
    ink(ctx, mix(mix(mix(c, sun, 0.4), k.hue, p.on * 0.7), BONE, p.hit * 0.6), 0.25);
    ctx.fillStyle = css(mix(c, INK, 0.55), 0.8);
    ctx.fillRect(x, top + 14, w, 4);
    // The mouth it speaks out of, and the light on the lip of it.
    const mouth = (dy: number) => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, 812 + dy);
      ctx.quadraticCurveTo(p.x, 824 + dy, x + w * 0.76, 812 + dy);
      ctx.lineTo(x + w * 0.64, 766 + dy);
      ctx.quadraticCurveTo(p.x, 752 + dy, x + w * 0.36, 766 + dy);
      ctx.fill();
    };
    ctx.fillStyle = css(mix(c, sun, 0.5), 0.8);
    mouth(4);
    ctx.fillStyle = css(mix(mix(c, INK, isDay(k.th) ? 0.5 : 0.72), k.hue, p.on * 0.24 + p.hit * 0.4));
    mouth(0);
    halo(ctx, p.x, top + 10, 130 + p.hit * 60, k.hue, (p.on * 0.32 + p.hit * 0.4) * k.glow);
  }
  if (!isDay(k.th)) mist(k, Math.min(...ps.map((p) => p.t)));
}

/** The air at the foot of them, so that whoever is on the floor has something pale to stand in front of. */
function mist({ ctx, th }: Kit, t: number): void {
  const color = mix(th.haze, sunOf(th), 0.25);
  const g = ctx.createLinearGradient(0, 480, 0, FLOOR);
  g.addColorStop(0, css(color, 0));
  g.addColorStop(1, css(color, 0.5 * Math.min(1, Math.max(0, t))));
  ctx.fillStyle = g;
  ctx.fillRect(L, 480, R - L, FLOOR - 480);
}
