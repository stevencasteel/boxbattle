import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BLOOD, BONE, INK, RED, css, mix } from "@/game/palette";
import { PAGE, type Page } from "@/game/world/hazards/page";
import { row } from "../thorns";

/** A page in rings on the wall: card on one side of it and thorns on the other. */
export function page(ctx: Ctx, g: Game, p: Page): void {
  const { theme: th } = g.backdrop;
  const { x0, x1, y0 } = p.span;
  const [w, y] = [x1 - x0, y0 + PAGE.thorns + PAGE.h / 2];
  // It hangs from whichever wall is nearer.
  const left = x0 < 500;
  const u = clamp(p.t / PAGE.turn);
  // Half way over you see the whole of it. It goes a bit too far, and comes back.
  const a = Math.PI * (u < 1 ? u * u * (3 - 2 * u) : 1);
  const wag = p.t < PAGE.turn ? 0 : Math.exp(-6 * (p.t - PAGE.turn)) * Math.sin((p.t - PAGE.turn) * 24) * 0.05;
  const up = p.thorny ? -Math.cos(a) : Math.cos(a);
  const h = PAGE.h + Math.sin(a) * 52;
  ctx.save();
  ctx.translate(left ? x0 : x1, y + p.dip);
  ctx.rotate((left ? 1 : -1) * (wag + p.dip * 0.0016));
  const from = left ? 0 : -w;
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fillRect(from + 8, -h / 2 + 13, w, h);
  // `up` is 1 with the thorns on top, -1 with them underneath.
  ctx.save();
  ctx.translate(left ? from : 0, 0);
  if (up < 0) ctx.rotate(Math.PI);
  else ctx.translate(left ? 0 : -w, 0);
  ctx.translate(left && up < 0 ? -w : 0, -h / 2 + 2);
  row(ctx, th, w, Math.max(5, Math.abs(up) * (PAGE.thorns + 4)), w + p.span.y0);
  ctx.restore();
  ctx.beginPath();
  cut(ctx, box(from, -h / 2, w, h), 1.4, x0 * 0.01 + 3);
  ink(ctx, mix(th.slab, th.haze, 0.2 + 0.25 * Math.sin(a)), 0.4);
  if (h > PAGE.h + 4) {
    // The side the thorns grow out of goes by.
    ctx.beginPath();
    ctx.rect(from + 14, -h / 2 + 8, w - 28, h - 16);
    ctx.fillStyle = css(mix(RED, BLOOD, 0.5), 0.6 * Math.sin(a));
    ctx.fill();
    inkOver(ctx, "shade", 0.4);
  }
  // The card side has the bright line on it that means you can stand there; the other is red to the root.
  const lip = (up < 0 ? -1 : 1) * (h / 2 - 2);
  ctx.fillStyle = css(mix(th.slab, th.edge, clamp(0.55 - up)));
  ctx.fillRect(from - 1, lip - 2.2, w + 2, 4.6);
  ctx.fillStyle = css(th.spike);
  ctx.fillRect(from + 4, -lip - 2, w - 8, 4);
  ctx.restore();
  // The rod it turns on, and the rings.
  const edge = left ? x0 : x1;
  const inward = left ? 1 : -1;
  for (const d of [22, 46]) {
    ctx.beginPath();
    ctx.ellipse(edge + inward * d, y + p.dip * 0.4, 6, 17 + Math.sin(a) * 18, 0, 0, TAU);
    ctx.lineWidth = 7;
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = css(mix(th.haze, BONE, 0.45));
    ctx.stroke();
  }
}
