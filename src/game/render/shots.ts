import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { SHED } from "../changes";
import { STUCK } from "../shots";
import { FLOOR } from "../tuning";
import { blade } from "./changes";
import { folded } from "./fold";
import { halo, ink } from "./ink";
import { TAU, clamp, lerp, overshoot, polygon, type Ctx } from "./pen";

/** What he throws. */

export function shots(ctx: Ctx, g: Game, alpha: number): void {
  if (!g.shots.length) return;
  const { theme: th } = g;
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
    const [bx, by] = [Math.sign(s.vx), Math.sign(s.vy)];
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
      ctx.fillStyle = css(yours ? g.theme.player : RED, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -s.r * 0.7);
      ctx.lineTo(-Math.min(120, v * 0.1), 0);
      ctx.lineTo(0, s.r * 0.7);
      ctx.fill();
      ctx.restore();
    }
    const size = (s.mode === "stuck" ? 1.22 : overshoot(clamp(s.age / 0.16))) * s.r;
    halo(ctx, 0, 0, size * 3, yours ? g.theme.player : mix(RED, BONE, spent), 0.3);
    ctx.rotate(s.a);
    if (s.mode === "loose") {
      blade(ctx, size * 1.62, SHED[s.index + 1], mix(g.theme.field, g.theme.wall, 0.5), s.index, s.a);
      ctx.restore();
      continue;
    }
    polygon(ctx, size * 1.42 + 5, 3);
    ctx.fillStyle = css(mix(g.theme.field, g.theme.wall, 0.5));
    ctx.fill();
    if (yours) {
      polygon(ctx, size * 1.42, 3);
      ink(ctx, g.theme.player, 0.3);
    } else folded(ctx, size * 1.42, 3, mix(RED, BONE, spent * 0.92), s.a);
    polygon(ctx, size * 0.72, 3, Math.PI);
    ink(ctx, yours ? BONE : mix(BLOOD, mix(BONE, INK, 0.45), spent), 0.3);
    ctx.restore();
  }
}
