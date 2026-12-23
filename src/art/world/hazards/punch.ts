import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { AMBER, BLOOD, BONE, RED, css, mix } from "@/game/palette";
import { PUNCH_HALF, type Punch } from "@/game/world/hazards/punch";
import { PUNCH_TIME } from "@/game/world/timing";
import { BRIGHT, fitting } from "./card";

/** An office punch, the rail it runs along, and the round of paper it cuts out. */
export function punch(ctx: Ctx, g: Game, p: Punch): void {
  const { theme: th } = g.backdrop;
  const { x, y } = p;
  const paper = p.span.y1;
  const half = PUNCH_HALF;
  // The rail.
  ctx.beginPath();
  ctx.rect(p.span.x0 + 10, y + 16, p.span.x1 - p.span.x0 - 20, 12);
  fitting(ctx, th, 0.5);
  const foot = y + 98 + (paper - y - 98) * p.drop;
  if (p.mode === "warn" || (p.mode === "look" && p.t > 0.05)) {
    const sure = p.mode === "warn";
    const k = sure ? 0.5 + 0.5 * clamp(p.t / PUNCH_TIME.warn) : 0.35 * clamp(p.t * 2);
    if (sure) {
      ctx.fillStyle = css(AMBER, 0.1 + 0.14 * k);
      ctx.fillRect(x - half, foot, half * 2, paper - foot);
    }
    // The ring it will cut, closing in as it makes up its mind.
    const wide = sure ? 1 + 0.5 * (1 - clamp(p.t / 0.18)) : 1;
    ctx.strokeStyle = css(AMBER, sure ? 1 : k);
    ctx.lineWidth = sure ? 5 : 3;
    if (!sure) ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.ellipse(x, paper + 2, half * wide, 15 * wide, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const lean = Math.max(-0.12, Math.min(0.12, -p.vx * 0.0004)) + (p.mode === "warn" ? Math.sin(g.time * 80) * 0.008 : 0);
  ctx.save();
  ctx.translate(x, y + 20);
  ctx.rotate(lean);
  ctx.translate(-x, -y - 20);
  // The die: red, round, and sharp all along the bottom.
  const die = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x - half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, foot - 13 + dy);
    const n = 8;
    for (let i = n; i > 0; i--) {
      const at = x - half + (i * half * 2) / n + dx;
      ctx.lineTo(at - half / n, foot + 2 + dy);
      ctx.lineTo(at - (half * 2) / n, foot - 13 + dy);
    }
    ctx.closePath();
  };
  die(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fill();
  die(0, 0);
  ink(ctx, mix(RED, AMBER, p.mode === "warn" ? 0.3 * clamp(p.t / PUNCH_TIME.warn) : 0), 0.42);
  // Round, so it is dark down one side and bright down the other.
  const tall = foot - 14 - (y + 70);
  ctx.fillStyle = css(BLOOD, 0.75);
  ctx.fillRect(x + half * 0.42, y + 70, half * 0.58, tall);
  ctx.fillStyle = css(BRIGHT, 0.7);
  ctx.fillRect(x - half * 0.8, y + 70, half * 0.2, tall);
  ctx.fillStyle = css(BLOOD);
  ctx.fillRect(x - half, foot - 22, half * 2, 7);
  // The cupboard it comes out of, with a lever that goes down as it does.
  ctx.beginPath();
  cut(ctx, box(x - 80, y, 160, 84), 1.6, 5);
  ctx.save();
  ctx.translate(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .25)";
  ctx.fill();
  ctx.restore();
  fitting(ctx, th);
  ctx.beginPath();
  cut(ctx, box(x - 66, y + 13, 132, 58), 1.4, 9);
  ctx.fillStyle = css(mix(th.slab, th.wall, 0.4));
  ctx.fill();
  inkOver(ctx, "shade", 0.4);
  for (const [dx, dy] of [
    [-73, 7],
    [73, 7],
    [-73, 77],
    [73, 77],
  ]) {
    disc(ctx, x + dx, y + dy, 3.6);
    ctx.fillStyle = css(mix(th.haze, BONE, 0.4));
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x - 52, y + 42);
  ctx.rotate(-0.5 + p.drop * 0.75 + (p.mode === "warn" ? -0.16 * clamp(p.t / PUNCH_TIME.warn) : 0));
  ctx.beginPath();
  cut(ctx, box(0, -7, 112, 14), 1.2, 2);
  fitting(ctx, th);
  disc(ctx, 112, 0, 13);
  fitting(ctx, th, 0.2);
  disc(ctx, 0, 0, 9);
  ink(ctx, mix(th.haze, BONE, 0.4), 0.2);
  ctx.restore();
  ctx.restore();
  const { chad } = p;
  if (!chad) return;
  // What it cut out, falling flat, and then not so flat.
  ctx.save();
  ctx.translate(chad.x + Math.sin(chad.a) * 14, chad.y);
  ctx.rotate(Math.sin(chad.a * 1.3) * 0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, half - 3, 12 + Math.abs(Math.sin(chad.a)) * 36, 0, 0, TAU);
  ink(ctx, mix(BONE, th.slab, 0.2), 0.3);
  ctx.restore();
}
