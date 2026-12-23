/** The board with a hole in it that everything is seen through, and the shutters that come down over it. */

import { newCanvas, type Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { clamp, easeOut } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Game } from "@/game/game";
import { css, mix } from "@/game/palette";
import { L, LANES, LANE_W, R, SIZE, T, laneX } from "@/game/tuning";

/** How far the board goes on past the window, for when it shakes. */
const SPARE = 60;
/** How far in from the edges of the window there is any board, or shadow of it. */
const DEEP = 150;

/** All of the board, and then the hole. */
const BOARD = new Path2D();
{
  const e = (q: number, k: number) => wander(q / 27 + k * 31) * 2.3;
  BOARD.rect(-SPARE, -SPARE, SIZE + SPARE * 2, SIZE + SPARE * 2);
  BOARD.moveTo(L + e(1100, 0), SIZE + SPARE);
  for (let y = SIZE + 40; y > T; y -= 24) BOARD.lineTo(L + e(y, 0), y);
  for (let x = L; x < R; x += 24) BOARD.lineTo(x, T + e(x, 1));
  for (let y = T; y < SIZE + SPARE; y += 24) BOARD.lineTo(R + e(y, 2), y);
  BOARD.lineTo(R, SIZE + SPARE);
  BOARD.closePath();
}

/** The shadow it throws on whatever is behind it, thickest under the edges the light comes over. */
function shadowOf(scale: number): HTMLCanvasElement {
  const [c, q] = newCanvas(SIZE * scale, SIZE * scale);
  q.scale(scale, scale);
  for (const [blur, dx, dy, a] of [
    [26, 10, 16, 0.7],
    [90, 0, 0, 0.5],
  ] as const) {
    q.save();
    q.clip(BOARD, "nonzero");
    q.shadowColor = `rgb(0 0 0 / ${a})`;
    q.shadowBlur = blur * scale;
    // Drawn from off to one side, so that only the shadow of it lands here.
    q.shadowOffsetX = (3000 + dx) * scale;
    q.shadowOffsetY = dy * scale;
    q.translate(-3000, 0);
    q.fill(BOARD, "evenodd");
    q.restore();
  }
  q.globalCompositeOperation = "destination-out";
  q.fill(BOARD, "evenodd");
  return c;
}

let shadow: HTMLCanvasElement | null = null;
/** The board and its shadow, as last painted, and what they were painted like. */
let framed: { c: HTMLCanvasElement; q: Ctx; like: string } | null = null;

/** Painted again only when the colour of the wall changes, or the size of the window. */
export function windowFrame(ctx: Ctx, g: Game, scale: number): void {
  const px = Math.round(SIZE * scale);
  const spare = Math.round(SPARE * scale);
  if (shadow?.width !== px) {
    shadow = shadowOf(scale);
    const [c, q] = newCanvas(px + spare * 2, px + spare * 2);
    framed = { c, q, like: "" };
  }
  const { c, q } = framed!;
  const wall = css(g.backdrop.wall);
  const edge = css(mix(g.backdrop.wall, g.backdrop.theme.text, 0.2), 0.8);
  const dark = isDay(g.backdrop.theme) ? 0.3 : 0.8;
  const like = wall + edge + dark;
  if (framed!.like !== like) {
    framed!.like = like;
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.clearRect(0, 0, c.width, c.height);
    q.globalAlpha = dark;
    q.drawImage(shadow, spare, spare);
    q.globalAlpha = 1;
    q.setTransform(scale, 0, 0, scale, spare, spare);
    q.fillStyle = wall;
    q.fill(BOARD, "evenodd");
    q.strokeStyle = edge;
    q.lineWidth = 2;
    q.stroke(BOARD);
  }
  // There is none of it in the middle.
  const [side, all] = [Math.round(DEEP * scale) + spare, c.width];
  for (const [x, y, w, h] of [
    [0, 0, side, all],
    [all - side, 0, side, all],
    [side, 0, all - side * 2, side],
  ])
    ctx.drawImage(c, x, y, w, h, (x - spare) / scale, (y - spare) / scale, w / scale, h / scale);
}

/** Down over everything, a lane at a time, between one place and the next. */
export function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.backdrop.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.falls.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T - 8, LANE_W + 2, (h + 8) * easeOut(t));
  }
}
