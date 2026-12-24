/** His workshops along the road, and him in one of them, trying something on. What stands in them is in `furniture`. */

import { furnish } from "./furniture";
import { king } from "./king";
import { HOT, PALE_TAPE, oddment, woodOf, type Wood } from "./oddments";
import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { type Ctx, type Pt } from "@/art/paper/pen";
import { seen, type View } from "@/art/world/view";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { LODGED, type Oddment } from "@/game/king/benches";
import { css, mix, type RGB } from "@/game/palette";

/** A strip of tape: what he picks things up with, having nothing else. */
function reach(ctx: Ctx, from: Pt, to: Pt, gap: RGB): void {
  const [mx, my] = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 14];
  for (const [c, w] of [
    [gap, 12],
    [PALE_TAPE, 8],
  ] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.quadraticCurveTo(mx, my, to[0], to[1]);
    ctx.stroke();
  }
}

/** The thing he is trying on, wherever he has got it. */
function trying(ctx: Ctx, g: Game, w: Wood): void {
  const { workshop: s, king: k } = g;
  const { held: h, way } = s;
  if (!h) return;
  const [x, y] = [k.x + way * h.x, k.y + h.y];
  if (!h.on) reach(ctx, [k.x + way * k.r * (h.hidden ? -0.3 : 0.5), k.y + 8], [x, y], w.gap);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(way > 0 ? h.a : Math.PI - h.a);
  oddment(ctx, h.what, w.gap, w.body, 0);
  if (h.on) {
    ctx.beginPath();
    cut(ctx, box(-4, -22, 11, 44), 1, 5, 8);
    ink(ctx, PALE_TAPE, 0.3);
  }
  ctx.restore();
}

function loose(ctx: Ctx, g: Game, w: Wood, v: View): void {
  const put = (what: Oddment, x: number, y: number, a: number, fade: number) => {
    if (!seen(v, x - 60, y - 60, 120, 120)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(0.8, 0.8);
    oddment(ctx, what, w.gap, w.body, fade);
    ctx.restore();
  };
  if (g.road?.side === 0) for (const q of LODGED) put(q.what, q.x, q.y, q.a, 0.45);
  for (const q of g.workshop.rejects) put(q.what, q.x, q.y, q.a, 0.25);
}

function sparks(ctx: Ctx, g: Game): void {
  const { sparks: all } = g.workshop;
  if (!all.length) return;
  ctx.lineCap = "round";
  // In three lots, by how much there is left of them.
  for (const [i, [from, w, a]] of (
    [
      [0.45, 3, 1],
      [0.2, 2.2, 0.85],
      [0, 1.4, 0.5],
    ] as const
  ).entries()) {
    const to = [9, 0.45, 0.2][i];
    ctx.strokeStyle = css(mix([222, 128, 104], HOT, a), a);
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const s of all) {
      if (s.life <= from || s.life > to) continue;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
    }
    ctx.stroke();
  }
}

/** Every cradle in the window, and him, at whatever he is at. */
export function workshop(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { workshop: s } = g;
  const w = woodOf(g.backdrop.theme);
  loose(ctx, g, w, v);
  s.benches.forEach((b, i) => {
    if (!seen(v, b.x - 260, b.y - 1000, 520, 1500)) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    furnish(ctx, g, b, i, w);
    ctx.restore();
  });
  if (s.held?.hidden) trying(ctx, g, w);
  king(ctx, g, alpha);
  if (!s.held?.hidden) trying(ctx, g, w);
  sparks(ctx, g);
}

/** Light off the stone: on what is behind it, on what is in front of it, and on the side of you that is nearest. */
export function sparklight(ctx: Ctx, g: Game): void {
  const { workshop: s, player: p } = g;
  const { bench: b } = s;
  if (!b || s.heat < 0.03) return;
  const { x, y } = s.contact(b);
  const flicker = s.heat * (0.8 + 0.2 * Math.sin(g.time * 61));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  halo(ctx, x, y, 560, HOT, 0.2 * flicker);
  halo(ctx, x, y, 130, HOT, 0.6 * flicker);
  ctx.restore();
  const d = Math.hypot(x - p.x, y - p.y);
  const k = clamp(1.25 - d / 760) * flicker;
  if (p.dead || k < 0.03) return;
  const side = Math.sign(x - p.x) || 1;
  ctx.fillStyle = css(HOT, 0.85 * k);
  ctx.fillRect(p.x + side * 20 - (side > 0 ? 5 : 0), p.y - 20, 5, 40);
  ctx.fillRect(p.x - 20, p.y - 20, 40, 4);
}
