/**
 * With his shield off he is what there is to look at. Somebody up in the flies has found him with a lamp: two rounds of pale
 * paper, one on the other, that go wherever he does, and the beam they are at the end of.
 */

import { blob, cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { isDay, sunOf } from "@/art/scenery/tones";
import { overshoot } from "@/engine/math";
import type { Game } from "@/game/game";
import { css, mix, type Theme } from "@/game/palette";

/** How far across it is printed, and how many of him wide it is. */
const ROUND = 440;
const WIDE = 5.2;
/** The beam: how long it is printed, and how wide at the end where he is. */
const [FALL, FOOT] = [600, 400];
/** Where the lamp is, in the window. */
const LAMP = { x: 236, y: -260 } as const;

let printed: { th: Theme; round: HTMLCanvasElement; beam: HTMLCanvasElement } | null = null;

function print(th: Theme): NonNullable<typeof printed> {
  const sun = sunOf(th);
  const [round, q] = newCanvas(ROUND, ROUND);
  q.translate(ROUND / 2, ROUND / 2);
  for (const [r, color, seed] of [
    [198, mix(th.field, sun, 0.4), 3],
    [158, mix(th.field, sun, 0.66), 8],
  ] as const) {
    q.save();
    q.shadowColor = "rgb(0 0 0 / 0.4)";
    q.shadowBlur = 14;
    q.beginPath();
    blob(q, 0, 0, r, 3.4, seed);
    q.fillStyle = css(color);
    q.fill();
    q.restore();
    q.beginPath();
    blob(q, 0, 0, r, 3.4, seed);
    inkOver(q, "worn", 0.34);
    inkOver(q, "bare", 0.12);
  }
  const [beam, b] = newCanvas(FALL, FOOT);
  b.beginPath();
  cut(
    b,
    [
      [0, FOOT * 0.44],
      [FALL, 6],
      [FALL, FOOT - 6],
      [0, FOOT * 0.56],
    ],
    2,
    5,
    50
  );
  b.fillStyle = css(sun);
  b.fill();
  b.globalCompositeOperation = "destination-out";
  inkOver(b, "worn", 0.6);
  return { th, round, beam };
}

/** Print it before it is wanted. False if it has been. */
export function lampAhead(th: Theme): boolean {
  if (printed?.th === th || isDay(th)) return false;
  printed = print(th);
  return true;
}

/** The lamp, found on (x, y) in the window: the beam it is at the end of, and the two rounds of it. */
export function lampOn(ctx: Ctx, th: Theme, x: number, y: number, size: number, alpha: number): void {
  if (printed?.th !== th) printed = print(th);
  const far = Math.hypot(x - LAMP.x, y - LAMP.y);
  ctx.save();
  ctx.globalAlpha = 0.13 * alpha;
  ctx.translate(LAMP.x, LAMP.y);
  ctx.rotate(Math.atan2(y - LAMP.y, x - LAMP.x));
  ctx.drawImage(printed.beam, 0, (-ROUND * size * 0.92) / 2, far, ROUND * size * 0.92);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha * 1.6);
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.drawImage(printed.round, -ROUND / 2, -ROUND / 2);
  ctx.restore();
}

/** Behind him, and in front of the room. */
export function spot(ctx: Ctx, g: Game): void {
  const { king: k, cam, backdrop } = g;
  const { theme: th, dusk } = backdrop;
  if (dusk < 0.02 || !k.here || g.road || isDay(th)) return;
  lampOn(ctx, th, k.x - cam.x, k.y - cam.y, ((k.r * WIDE) / ROUND) * overshoot(dusk), dusk);
}
