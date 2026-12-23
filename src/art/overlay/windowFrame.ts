import { sheet, type Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { clamp, easeOut } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Game } from "@/game/game";
import { css, mix } from "@/game/palette";
import { L, LANES, LANE_W, R, SIZE, T, laneX } from "@/game/tuning";

/** The board with a hole in it that everything is seen through, and the shutters that come down over it. */

/** The window: a hole cut in a thick board, so everything in it is inside something. */
let depth: HTMLCanvasElement | null = null;

let hole: Path2D | null = null;

export function windowFrame(ctx: Ctx, g: Game, scale: number): void {
  if (!hole || depth?.width !== Math.round(SIZE * scale)) {
    hole = new Path2D();
    hole.rect(-60, -60, SIZE + 120, SIZE + 120);
    const e = (q: number, k: number) => wander(q / 27 + k * 31) * 2.3;
    hole.moveTo(L + e(1100, 0), SIZE + 60);
    for (let y = SIZE + 40; y > T; y -= 24) hole.lineTo(L + e(y, 0), y);
    for (let x = L; x < R; x += 24) hole.lineTo(x, T + e(x, 1));
    for (let y = T; y < SIZE + 60; y += 24) hole.lineTo(R + e(y, 2), y);
    hole.lineTo(R, SIZE + 60);
    hole.closePath();
    const [c, q] = sheet(SIZE * scale, SIZE * scale);
    q.scale(scale, scale);
    // Its shadow, thickest under the edges the light comes over.
    for (const [blur, dx, dy, a] of [
      [26, 10, 16, 0.7],
      [90, 0, 0, 0.5],
    ] as const) {
      q.save();
      q.clip(hole, "nonzero");
      q.shadowColor = `rgb(0 0 0 / ${a})`;
      q.shadowBlur = blur * scale;
      // Drawn from off to one side, so that only the shadow of it lands here.
      q.shadowOffsetX = (3000 + dx) * scale;
      q.shadowOffsetY = dy * scale;
      q.translate(-3000, 0);
      q.fill(hole, "evenodd");
      q.restore();
    }
    q.globalCompositeOperation = "destination-out";
    q.fill(hole, "evenodd");
    depth = c;
  }
  ctx.globalAlpha = isDay(g.theme) ? 0.3 : 0.8;
  // There is none of it in the middle.
  const [e, k] = [Math.round(150 * scale), 1 / scale];
  const [w, h] = [depth.width, depth.height];
  for (const [x, y, dw, dh] of [
    [0, 0, e, h],
    [w - e, 0, e, h],
    [e, 0, w - e * 2, e],
  ])
    ctx.drawImage(depth, x, y, dw, dh, x * k, y * k, dw * k, dh * k);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fill(hole, "evenodd");
  ctx.strokeStyle = css(mix(g.wall, g.theme.text, 0.2), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke(hole);
}

export function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T - 8, LANE_W + 2, (h + 8) * easeOut(t));
  }
}
