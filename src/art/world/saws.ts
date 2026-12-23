import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BLOOD, BONE, INK, RED, css, mix, type Theme } from "@/game/palette";
import type { Saw } from "@/game/world/saws";
import { seen, type View } from "./view";

/** Saws, and the slots they run in. Round, because they turn; toothed, because they bite. */

const TEETH = 11;

export function saws(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme } = g.backdrop;
  for (const w of g.arena.saws) {
    const { def, ox, oy } = w;
    const [hx, hy] = [def.x + ox, def.y + oy];
    const span = Math.max(def.ax ?? 0, def.ay ?? 0) + w.r + 20;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    slot(ctx, theme, w, hx, hy);
    saw(ctx, theme, w, lerp(w.px, w.x, alpha), lerp(w.py, w.y, alpha));
  }
}

function slot(ctx: Ctx, th: Theme, w: Saw, x: number, y: number): void {
  const { ax = 0, ay = 0 } = w.def;
  const track = () => {
    ctx.beginPath();
    ctx.moveTo(x - ax, y - ay);
    ctx.lineTo(x + ax, y + ay);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.5);
  ctx.lineWidth = 9;
  track();
  ctx.strokeStyle = css(th.text, 0.2);
  ctx.lineWidth = 2;
  track();
}

/** Adds the outline of one to the path. */
function toothed(ctx: Ctx, r: number, deep: number): void {
  ctx.beginPath();
  for (let i = 0; i < TEETH; i++) {
    const a = (i / TEETH) * TAU;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.1) * (r - deep),
      Math.sin(a + 0.1) * (r - deep),
      Math.cos(a + 0.2) * (r - deep),
      Math.sin(a + 0.2) * (r - deep)
    );
  }
  ctx.closePath();
}

function saw(ctx: Ctx, th: Theme, w: Saw, x: number, y: number): void {
  const r = w.r * (1.18 + w.kick * 0.12);
  ctx.save();
  ctx.translate(x + 7, y + 11);
  ctx.rotate(w.a);
  toothed(ctx, r, 10);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(w.a);
  toothed(ctx, r + 6, 9);
  ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
  ctx.fill();
  toothed(ctx, r, 11);
  ink(ctx, mix(RED, BONE, clamp(w.kick * 3 - 2.2)), 0.42);
  ctx.restore();
  // The light stays where it is while it turns.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 11, 0, TAU);
  ctx.clip();
  ctx.fillStyle = css(mix(RED, BONE, 0.4), 0.42);
  ctx.beginPath();
  ctx.arc(0, 0, r, -2.9, -1.7);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.fillStyle = css(BLOOD, 0.45);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.1, 1.5);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.restore();
  disc(ctx, 0, 0, w.r * 0.54);
  ink(ctx, BLOOD, 0.4);
  ctx.rotate(w.a);
  ctx.fillStyle = css(mix(BLOOD, INK, 0.45));
  for (let i = 0; i < 4; i++) {
    disc(ctx, Math.cos((i * TAU) / 4) * w.r * 0.36, Math.sin((i * TAU) / 4) * w.r * 0.36, w.r * 0.075);
    ctx.fill();
  }
  disc(ctx, 0, 0, w.r * 0.17);
  ink(ctx, BONE, 0.2);
  ctx.restore();
}
