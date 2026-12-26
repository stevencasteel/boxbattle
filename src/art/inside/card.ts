import { ink, inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { PLACES } from "@/art/scenery/places";
import { isDay } from "@/art/scenery/tones";
import { front } from "@/art/world/facing";
import { seen, type View } from "@/art/world/view";
import { wander } from "@/engine/noise";
import type { Leaf } from "@/game/inside/room";
import type { Side } from "@/game/inside/side";
import { on } from "@/game/inside/side";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { cutline } from "./cutline";

/** What a room is made of: card, cut right through, or only out of one side of the page. */

/** What is only on one side is printed a little towards one of the two inks, so that you know which without counting. */
export const sheetTone = (th: Theme, side: Leaf["side"]): RGB =>
  side === "both" ? th.slab : side === "front" ? mix(th.slab, BONE, 0.24) : mix(th.slab, th.tint, 0.42);

/** Round it with a rule and a knife. */
function ruled(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const e = (k: number) => wander(x * 0.013 + y * 0.017 + k * 9.1) * 1.6;
  ctx.moveTo(x + e(1), y + e(2));
  ctx.lineTo(x + w + e(3), y + e(4));
  ctx.lineTo(x + w + e(5), y + h + e(6));
  ctx.lineTo(x + e(7), y + h + e(8));
  ctx.closePath();
}

/** Along the edge with a knife. It wavers with the place and not with the piece. */
function edged(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, amp: number): void {
  const s = 26;
  const e = (q: number, k: number) => wander(q / s + k * 0.37) * amp;
  ctx.moveTo(x0, y0);
  for (let q = Math.ceil(x0 / s) * s; q < x1; q += s) ctx.lineTo(q, y0 + e(q, y0) * 0.35);
  ctx.lineTo(x1, y0);
  for (let q = Math.ceil(y0 / s) * s; q < y1; q += s) ctx.lineTo(x1 + e(q, x1), q);
  ctx.lineTo(x1, y1);
  for (let q = Math.floor(x1 / s) * s; q > x0; q -= s) ctx.lineTo(q, y1 + e(q, y1));
  ctx.lineTo(x0, y1);
  for (let q = Math.floor(y1 / s) * s; q > y0; q -= s) ctx.lineTo(x0 + e(q, x0), q);
  ctx.closePath();
}

/** The bright line that means you can stand on it. */
function lip(ctx: Ctx, color: RGB, x: number, y: number, w: number): void {
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  const n = Math.max(2, Math.round(w / 34));
  for (let i = n; i >= 0; i--) ctx.lineTo(x + (i * w) / n, y + 4.6 + wander(x * 0.031 + i * 1.7) * 1.5);
  ctx.closePath();
  ctx.fill();
}

/** And what is left of it under ink, where nobody could. */
const sunk = (th: Theme): RGB => mix(th.slab, th.edge, 0.1);

/** Is there card of the same kind over this stretch of its top? Then it isn't an edge. */
function openTops(s: Leaf, all: readonly Leaf[]): [number, number][] {
  let runs: [number, number][] = [[s.x, s.x + s.w]];
  for (const o of all) {
    if (o === s || !o.solid || o.y >= s.y || o.y + o.h < s.y - 1) continue;
    runs = runs.flatMap(([a, b]): [number, number][] => {
      if (o.x >= b || o.x + o.w <= a) return [[a, b]];
      return (
        [
          [a, o.x],
          [o.x + o.w, b],
        ] as [number, number][]
      ).filter(([p, q]) => q - p > 2);
    });
  }
  return runs;
}

/** Everything on this side of the page, as card; and everything on the other, as the line where it would be cut. */
export function card(ctx: Ctx, th: Theme, all: readonly Leaf[], side: Side, v: View, wet: (x: number) => number = () => Infinity): void {
  const { facing } = PLACES.get(th)!;
  const leaves = all.filter((s) => !s.bare);
  const here = leaves.filter((s) => on(s.side, side));
  const near = (s: Leaf) => seen(v, s.x - 20, s.y - 20, s.w + 40, s.h + 60);
  for (const s of leaves) {
    if (on(s.side, side) || !near(s)) continue;
    const tone = sheetTone(th, s.side);
    ctx.fillStyle = css(tone, 0.13);
    ctx.fillRect(s.x, s.y, s.w, s.h);
    cutline(ctx, () => ruled(ctx, s.x + 1.5, s.y + 1.5, s.w - 3, s.h - 3), th, mix(tone, th.text, 0.55), 0.62);
  }
  const shown = here.filter(near);
  // All of the shadows, and then all of the card: it is one sheet.
  ctx.fillStyle = `rgb(0 0 0 / ${isDay(th) ? 0.14 : 0.34})`;
  for (const s of shown) ctx.fillRect(s.x + 9, s.y + s.dip + 14, s.w, s.h);
  for (const s of shown) {
    const y = s.y + s.dip;
    const [x0, x1] = [Math.max(s.x, v.x0 - 60), Math.min(s.x + s.w, v.x1 + 60)];
    const [y0, y1] = [Math.max(y, v.y0 - 60), Math.min(y + s.h, v.y1 + 60)];
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.beginPath();
    edged(ctx, x0, y0, x1, y1, s.solid ? 1.6 : 1);
    ink(ctx, sheetTone(th, s.side), isDay(th) ? 0.26 : 0.46);
    if (!s.solid) {
      ctx.beginPath();
      ctx.rect(s.x, y + s.h * 0.62, s.w, s.h * 0.4);
      inkOver(ctx, "shade", 0.7);
    }
  }
  for (const s of shown) {
    const y = s.y + s.dip;
    if (!s.solid) {
      lip(ctx, wet(s.x + s.w / 2) < y - 6 ? sunk(th) : th.edge, s.x, y, s.w);
      continue;
    }
    if (facing && facing !== "tin") front(ctx, th, facing, s, y);
    // What is only on one side has its cut edge showing all the way down.
    if (s.side !== "both") {
      ctx.fillStyle = css(mix(sheetTone(th, s.side), BONE, 0.5), 0.8);
      ctx.fillRect(s.x, y, 3, s.h);
      ctx.fillRect(s.x + s.w - 3, y, 3, s.h);
    }
    for (const [a, b] of openTops(s, here)) {
      ctx.fillStyle = css(mix(sheetTone(th, s.side), INK, 0.4), 0.35);
      ctx.fillRect(a, y + 5, b - a, 5);
      lip(ctx, wet((a + b) / 2) < y - 6 ? sunk(th) : th.edge, a, y, b - a);
    }
  }
}
