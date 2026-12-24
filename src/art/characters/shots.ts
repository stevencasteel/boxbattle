import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { polygon, type Ctx } from "@/art/paper/pen";
import { TAU, clamp, lerp, overshoot } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, RED, css, mix, type RGB } from "@/game/palette";
import { wornAt } from "@/game/king/transformation";
import { STUCK, limbOf } from "@/game/court/shots";
import { FLOOR } from "@/game/tuning";
import { loosePoint } from "@/art/king/loosePoint";

/** What he throws. */

export function shots(ctx: Ctx, g: Game, alpha: number): void {
  if (!g.shots.length) return;
  const { theme: th } = g.backdrop;
  const pass = (grow: number, color: RGB, waves: boolean) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (const s of g.shots) {
      if (s.kind === "point") continue;
      const x = lerp(s.px, s.x, alpha);
      const y = lerp(s.py, s.y, alpha);
      if (s.kind === "wave") {
        if (!waves) continue;
        // Three crests, the first the tallest, the others hurrying after it.
        const d = Math.sign(s.vx);
        for (let i = 0; i < 3; i++) {
          const born = clamp(s.age / 0.1 - i * 0.7);
          const h = (50 - i * 15 + Math.sin(s.age * 30 + i * 2) * 5) * born;
          const cx = x - d * i * 23;
          if (h <= 0 || g.arena.groundAt(cx) === null) continue;
          ctx.moveTo(cx + d * 17, FLOOR);
          ctx.lineTo(cx + d * 9, FLOOR - h);
          ctx.lineTo(cx - d * 21, FLOOR);
          ctx.closePath();
        }
      } else {
        const born = Math.min(1, s.age / 0.08 + 0.3);
        const r = Math.max(0, s.r * born + grow);
        const a = Math.atan2(s.vy, s.vx);
        const k = 1.06 + Math.min(0.2, Math.hypot(s.vx, s.vy) / 2600) + (1 - born) * 0.5;
        ctx.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
        ctx.ellipse(x, y, r * k, r / k, a, 0, TAU);
      }
    }
    ctx.fill();
  };
  if (g.road) filings(ctx, g, alpha);
  pass(4, th.field, false);
  pass(0, RED, true);
  pass(-5.5, BONE, false);
}

/** On the road they come hot off a grindstone, and leave a little of it behind them. */
function filings(ctx: Ctx, g: Game, alpha: number): void {
  ctx.strokeStyle = css(mix(RED, BONE, 0.45), 0.75);
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const s of g.shots) {
    if (s.kind !== "orb") continue;
    const [x, y] = [lerp(s.px, s.x, alpha), lerp(s.py, s.y, alpha)];
    const v = Math.hypot(s.vx, s.vy) || 1;
    const [bx, by] = [s.vx / v, s.vy / v];
    for (let i = 0; i < 3; i++) {
      const t = (s.age * 2.6 + i / 3) % 1;
      const d = s.r + 4 + t * 34;
      const off = (i - 1) * 6 + Math.sin(s.age * 9 + i * 2) * 3;
      ctx.moveTo(x - bx * d + by * off, y - by * d + bx * off);
      ctx.lineTo(x - bx * (d + 8 * (1 - t)) + by * off, y - by * (d + 8 * (1 - t)) + bx * off);
    }
  }
  ctx.stroke();
}

export function points(ctx: Ctx, g: Game, alpha: number): void {
  for (const s of g.shots) {
    if (s.kind !== "point") continue;
    const x = lerp(s.px, s.x, alpha);
    const y = lerp(s.py, s.y, alpha);
    const yours = s.mode === "struck";
    // Stuck in the floor it has gone the colour of everything else that is safe; and it comes back to him red.
    const spent = s.mode === "stuck" ? clamp(s.age / 0.25) * (1 - clamp((s.age - STUCK + 0.6) / 0.5)) : 0;
    const v = Math.hypot(s.vx, s.vy);
    ctx.save();
    ctx.translate(x, y);
    if (s.mode !== "orbit" && v > 200) {
      ctx.save();
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = css(yours ? g.backdrop.theme.player : RED, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -s.r * 0.7);
      ctx.lineTo(-Math.min(120, v * 0.1), 0);
      ctx.lineTo(0, s.r * 0.7);
      ctx.fill();
      ctx.restore();
    }
    // One that has just been struck is at its biggest there and then: it was there a moment ago, and it is what you hit.
    const born = clamp(s.age / 0.16);
    const size = (s.mode === "stuck" ? 1.22 : yours ? 1.45 - 0.45 * born : overshoot(born)) * s.r;
    halo(ctx, 0, 0, size * 3, yours ? g.backdrop.theme.player : mix(RED, BONE, spent), 0.3);
    ctx.rotate(s.a);
    polygon(ctx, size * 1.42 + 5, 3);
    ctx.fillStyle = css(mix(g.backdrop.theme.field, g.backdrop.theme.wall, 0.5));
    ctx.fill();
    if (yours) {
      polygon(ctx, size * 1.42, 3);
      ink(ctx, g.backdrop.theme.player, 0.3);
      polygon(ctx, size * 0.72, 3, Math.PI);
      ink(ctx, BONE, 0.3);
    } else loosePoint(ctx, s.mode === "loose" ? wornAt(limbOf(s)) : g.king.body.form, limbOf(s), size * 1.42, s.a, spent);
    ctx.restore();
  }
}
