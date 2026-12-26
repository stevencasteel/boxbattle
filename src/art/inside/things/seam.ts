import { sheetTone } from "@/art/inside/card";
import { ink } from "@/art/paper/ink";
import { fillPoints } from "@/art/king/cutting";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import type { Crease } from "@/game/inside/things/crease";
import type { Turncoat } from "@/game/inside/things/turncoat";
import { other, type Side } from "@/game/inside/side";
import type { Leaf } from "@/game/inside/room";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { draws } from "./draws";

/** What there is on the way up the seam, and nowhere else. */

/** On its way over: held by one edge, and coming down flat, with the light behind it. When it has, it is card like any other. */
draws<Turncoat>("turncoat", (it, { ctx, th, side, time }) => {
  const [s] = it.leaves;
  const u = it.over;
  if (s.side === side) loose(ctx, th, s, time, u);
  if (!u) return;
  const to = other(s.side as Side);
  // On the side that it is coming to it opens, and on the one that it is leaving it shuts.
  const k = to === side ? u * u : 1 - u;
  if (to !== side) return;
  const h = s.h * Math.max(0.06, k);
  const shiver = Math.sin(u * 40) * 2 * (1 - u);
  ctx.save();
  ctx.translate(0, s.y + (s.h - h) / 2 + shiver);
  ctx.globalAlpha = 0.35 + 0.65 * u;
  ctx.fillStyle = css(INK, 0.35);
  ctx.fillRect(s.x + 8, 12, s.w, h);
  ctx.beginPath();
  const n = Math.max(2, Math.round(s.w / 60));
  for (let i = 0; i <= n; i++) ctx.lineTo(s.x + (s.w * i) / n, wander(i * 1.3 + s.x) * 3 * (1 - u));
  for (let i = n; i >= 0; i--) ctx.lineTo(s.x + (s.w * i) / n, h + wander(i * 1.7 + s.y) * 3 * (1 - u));
  ctx.closePath();
  ink(ctx, mix(sheetTone(th, to), BONE, 0.16), 0.4);
  ctx.restore();
});

/** Nobody has stuck it down: both ends of it have come up, and there is a draught. */
function loose(ctx: Ctx, th: Theme, s: Leaf, time: number, u: number): void {
  const back = mix(sheetTone(th, s.side), BONE, 0.42);
  for (const way of [-1, 1] as const) {
    const lift = 1 + 0.16 * Math.sin(time * 2.1 + s.x * 0.01 + s.y + way) + u * 0.7;
    const [w, h] = [26 * lift, 23 * lift];
    ctx.save();
    ctx.translate(way < 0 ? s.x : s.x + s.w, s.y + s.dip + s.h);
    ctx.scale(-way, 1);
    // What was under the corner, and then the corner, over on to the front.
    fillPoints(
      ctx,
      [
        [-3, 3],
        [w, 2],
        [-2, -h],
      ],
      css(th.field)
    );
    fillPoints(
      ctx,
      [
        [w + 5, 4],
        [w * 0.93, -h * 0.72],
        [-1, -h - 4],
      ],
      css(INK, 0.4)
    );
    ctx.beginPath();
    ctx.moveTo(w, 1);
    ctx.quadraticCurveTo(w * 0.98, -h * 0.5, w * 0.84, -h * 0.86);
    ctx.quadraticCurveTo(w * 0.4, -h * 0.98, -1, -h);
    ctx.closePath();
    ink(ctx, back, 0.35);
    ctx.restore();
  }
}

/** A fold on its way up the page: the light catches the top of it, and it is dark underneath. Painted once, for each size of window. */
let fold: { scale: number; pic: HTMLCanvasElement } | null = null;
const [ACROSS, OVER, UNDER] = [1040, 60, 84];

function folded(scale: number): HTMLCanvasElement {
  if (fold?.scale === scale) return fold.pic;
  const [pic, q] = newCanvas(ACROSS * scale, (OVER + UNDER) * scale);
  q.scale(scale, scale);
  q.translate(20, OVER);
  for (const [d, wide, c, a] of [
    [34, 66, INK, 0.13],
    [18, 34, INK, 0.2],
    [-22, 40, BONE, 0.07],
    [-9, 16, BONE, 0.14],
    [2, 7, INK, 0.5],
    [-2, 3, BONE, 0.7],
  ] as const) {
    q.beginPath();
    for (let x = -60; x <= 1060; x += 40) q.lineTo(x, d + wander(x * 0.011 + 4) * 7);
    q.strokeStyle = css(c, a);
    q.lineWidth = wide;
    q.stroke();
  }
  fold = { scale, pic };
  return pic;
}

draws<Crease>("crease", (it, { ctx }) => {
  const { cam } = it.g;
  const pic = folded(Math.min(1.5, Math.max(0.4, ctx.getTransform().a)));
  for (const y of it.ys) if (y > cam.y - UNDER && y < cam.y + SIZE + OVER) ctx.drawImage(pic, -20, y - OVER, ACROSS, OVER + UNDER);
});
