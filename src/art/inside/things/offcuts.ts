import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { carton } from "@/art/characters/carton";
import { clamp, easeOut, lerp } from "@/engine/math";
import type { Net } from "@/game/inside/things/net";
import type { Offcut } from "@/game/inside/things/offcut";
import { BONE, INK, css, mix } from "@/game/palette";
import { cutline } from "../cutline";
import { draws } from "./draws";

/** Half of a square, corner to corner: `h` is half of how wide the square was. */
function half(ctx: Ctx, h: number, second = false): void {
  const s = second ? -1 : 1;
  ctx.moveTo(-h * s, -h * s);
  ctx.lineTo(h * s, h * s);
  ctx.lineTo(-h * s, h * s);
  ctx.closePath();
}

draws<Offcut>("offcut", (o, { ctx, th, alpha }) => {
  ctx.save();
  if (o.had) {
    ctx.translate(o.from.x, o.from.y);
    cutline(ctx, () => half(ctx, 15), th);
    ctx.restore();
    return;
  }
  const u = clamp(o.kept / 0.45);
  if (u < 1) {
    ctx.translate(lerp(o.px, o.x, alpha), lerp(o.py, o.y, alpha) - u * 34);
    ctx.rotate(o.a + u * 5);
    const k = 1 - easeOut(u);
    ctx.scale(k, k);
    ctx.save();
    ctx.translate(5, 7);
    ctx.beginPath();
    half(ctx, 17);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    half(ctx, 17);
    ink(ctx, BONE, 0.24);
    // The fold down the middle of it.
    ctx.beginPath();
    ctx.moveTo(-17, 17);
    ctx.lineTo(0, 0);
    ctx.lineTo(17, 17);
    ctx.closePath();
    ctx.fillStyle = css(INK, 0.16);
    ctx.fill();
  }
  ctx.restore();
});

/** Where each side goes, in the cross, and how large they are on the wall. */
const CROSS = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [0, -2],
] as const;
const CELL = 46;

draws<Net>("net", (n, { ctx, th }) => {
  const { x, y } = n.at;
  if (n.made) {
    carton(ctx, n.g, n.box, y);
    return;
  }
  ctx.save();
  ctx.translate(x, y - 116);
  for (const [i, [cx, cy]] of CROSS.entries()) {
    ctx.save();
    ctx.translate(cx * CELL, cy * CELL);
    ctx.rotate(Math.sin(i * 2.1) * 0.025);
    // Drawn on the wall, with whatever he had.
    ctx.strokeStyle = css(th.text, 0.24);
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-CELL / 2, -CELL / 2, CELL, CELL);
    for (const k of [0, 1]) {
      if (i * 2 + k >= n.n) continue;
      ctx.beginPath();
      half(ctx, CELL / 2 - 1.5, k === 1);
      ink(ctx, mix(BONE, th.slab, k ? 0.26 : 0.12), 0.34);
    }
    ctx.restore();
  }
  ctx.restore();
});
