import { halo } from "@/art/paper/halo";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, css, mix } from "@/game/palette";

/** What flies about when something is hit: rings, shards, streaks, and the notes on their way to where they go. */

export function streaks(ctx: Ctx, g: Game): void {
  for (const s of g.fx.streaks) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < 4) continue;
    ctx.save();
    ctx.translate(s.x1, s.y1);
    ctx.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0));
    const h = 28 * s.life;
    ctx.fillStyle = css(s.color, 0.45 * s.life);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(-len * (0.4 + 0.6 * s.life), 0);
    ctx.lineTo(0, h / 2);
    ctx.fill();
    ctx.restore();
  }
}

export function effects(ctx: Ctx, g: Game): void {
  const { fx } = g;
  for (const r of fx.rings) {
    const t = r.life / r.max;
    ctx.strokeStyle = css(r.color, Math.min(1, t * 1.6));
    ctx.lineWidth = Math.max(0.5, r.width * t);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  for (const s of fx.shards) {
    const t = Math.min(1, (s.life / s.max) * 1.8);
    const c = Math.cos(s.a);
    const n = Math.sin(s.a);
    const l = (s.len / 2) * t;
    const w = (s.wide / 2) * t;
    ctx.fillStyle = css(s.color);
    ctx.beginPath();
    ctx.moveTo(s.x + c * l, s.y + n * l);
    ctx.lineTo(s.x - c * l - n * w, s.y - n * l + c * w);
    ctx.lineTo(s.x - c * l + n * w, s.y - n * l - c * w);
    ctx.fill();
  }
}

export function flyers(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  for (const f of g.fx.flyers) {
    if (f.delay > 0) continue;
    if (f.hits) {
      // Hard and straight, with a tail on it.
      ctx.strokeStyle = css(mix(g.ward.hue, BONE, 0.5), 0.8);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lerp(f.sx, f.x, 0.45) - g.cam.x, lerp(f.sy, f.y, 0.45) - g.cam.y);
      ctx.lineTo(f.x - g.cam.x, f.y - g.cam.y);
      ctx.stroke();
      halo(ctx, f.x - g.cam.x, f.y - g.cam.y, 80, g.ward.hue, 0.7);
      ctx.fillStyle = css(BONE);
      disc(ctx, f.x - g.cam.x, f.y - g.cam.y, 11);
      ctx.fill();
      continue;
    }
    const c = f.lane === null ? mix(g.ward.hue, BONE, 0.5) : mix(g.ward.hue, th.lit, 0.25);
    halo(ctx, f.x, f.y, 44, c, 0.5);
    ctx.fillStyle = css(c);
    disc(ctx, f.x, f.y, f.lane === null ? 10 - f.t * 3 : 7);
    ctx.fill();
  }
}
