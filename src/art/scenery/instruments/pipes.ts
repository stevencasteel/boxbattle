/** Organ pipes, as tall as they sound. */

import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { paint, part, ring, shine, sinceStruck, type Kit, type Piece } from "./kit";
import { isDay, sunOf } from "@/art/scenery/tones";
import { TAU, clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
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

/** Which stand farther back, 0 to 3. */
const back = (i: number): number => (i * 3) % 4;
/** How far up one its mouth is. */
const mouthOf = (i: number): number => 812 - ((i * 5) % 4) * 21;

/**
 * No two were cut from the same sheet. By night the ones farther back are darker. By day they are paler, and blue; and the
 * nearer the sun, the more of it there is on them.
 */
function cutFrom({ th, body, dim }: Kit, p: Piece): RGB {
  const b = back(p.i);
  if (!isDay(th)) return mix(body, dim, b * 0.13);
  const card = b % 2 ? mix(th.field, th.tint, b === 1 ? 0.78 : 0.5) : mix(body, b ? th.field : th.slab, b ? 0.5 : 0.24);
  return mix(card, b % 2 ? th.tint : th.slab, 0.3 * clamp(p.x / 1000 - 0.1));
}

/** Lit by day it is only a wash of your colour, because whoever is in front of it is wearing that. */
const washed = (k: Kit, p: Piece, c: RGB): RGB => mix(mix(c, mix(k.hue, k.th.haze, 0.5), p.on * 0.5), BONE, p.hit * 0.34);

export function pipes(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  const sun = sunOf(k.th);
  for (const p of ps) {
    const day = isDay(k.th);
    const w = Math.min(118, (R - L) / p.n - 12) * (1 - back(p.i) * (day ? 0.05 : 0.02));
    const x = p.x - w / 2;
    const top = p.y - ring(p, 19, 4.5) * 40 + p.jolt + (1 - p.t) * (SIZE - p.y + 60);
    puffs(k, p, top);
    const body = cutFrom(k, p);
    const c = day ? washed(k, p, body) : paint({ ...k, body }, p);
    part(k, () => cut(ctx, box(x, top, w, SIZE - top + 40), 2, p.i * 5 + 3), c);
    // Round, as far as card can be: folded twice, so that one side has the light and the other hasn't.
    ctx.fillStyle = css(mix(c, day ? sun : k.lit, 0.42 + p.hit * 0.2), 0.75);
    ctx.fillRect(x + 1, top + 10, w * 0.15, SIZE);
    ctx.fillStyle = css(mix(c, day ? mix(k.th.tint, INK, 0.4) : INK, day ? 0.3 : 0.42), 0.8);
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
    const lip = mouthOf(p.i);
    const mouth = (dy: number) => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, lip + dy);
      ctx.quadraticCurveTo(p.x, lip + 12 + dy, x + w * 0.76, lip + dy);
      ctx.lineTo(x + w * 0.64, lip - 46 + dy);
      ctx.quadraticCurveTo(p.x, lip - 60 + dy, x + w * 0.36, lip - 46 + dy);
      ctx.fill();
    };
    ctx.fillStyle = css(mix(c, sun, 0.5), 0.8);
    mouth(4);
    ctx.fillStyle = css(mix(mix(c, INK, day ? 0.34 : 0.72), k.hue, p.on * 0.24 + p.hit * 0.4));
    mouth(0);
    halo(ctx, p.x, top + 10, 130 + p.hit * 60, k.hue, (p.on * 0.32 + p.hit * 0.4) * k.glow);
  }
}
