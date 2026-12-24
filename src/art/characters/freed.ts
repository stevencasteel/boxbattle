import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { OPENING } from "@/game/story/freed/freed";
import { HALF, type Little } from "@/game/story/freed/little";
import { BONE, INK, RED, css, mix, type RGB } from "@/game/palette";
import { MINIONS } from "@/game/court/minions/minions";
import { unfolding } from "./minions/foldedSquare";
import { LOOKS } from "./minions/minions";
import { eyes } from "./player";

/** Little squares, just let out of whatever they had been folded into. Drawn in front of the king. */
export function freed(ctx: Ctx, g: Game, alpha: number): void {
  const gap = mix(g.backdrop.theme.field, g.backdrop.theme.wall, 0.6);
  // The late one is the last to be drawn, and the first of them is in front.
  for (let i = g.freed.all.length; i--; ) {
    const k = g.freed.all[i];
    if (k.doing === "opening") opening(ctx, k, alpha, gap);
    else square(ctx, g, k, alpha, gap);
  }
}

/** Undoing itself, and with every fold it is a little freer. */
function opening(ctx: Ctx, k: Little, alpha: number, gap: RGB): void {
  const u = clamp(k.t / OPENING);
  const { sheet } = MINIONS[k.kind];
  const { size: was, pose } = LOOKS[k.kind];
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  // As big as it was, until the last of it is flat; then it lets its breath out.
  const size = lerp(was * (1 - 0.3 * easeOut(clamp(u / 0.6))), HALF, easeOut(clamp((u - 0.78) / 0.22)));
  halo(ctx, x, y, 60, mix(RED, BONE, u), 0.24 * (1 - u * 0.5));
  const spin = (1 - easeOut(clamp(u / 0.85))) * TAU * (k.was!.way || 1);
  unfolding(ctx, sheet, pose(k.was!, 1, 0), x, y, { u, size, spin, gap, scared: false, look: [0, 0] });
}

/** One of them, and the creases it will always have. */
function square(ctx: Ctx, g: Game, k: Little, alpha: number, gap: RGB): void {
  const day = isDay(g.backdrop.theme);
  const back = k.doing === "walking" && k.place % 2 === 1;
  const h = HALF * (back ? 0.88 : 1);
  ctx.save();
  // It stands on its lower edge, whatever else it is doing.
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha) + HALF - (back ? 3 : 0));
  if (k.doing === "sitting" && k.seat?.slab) feet(ctx, k, gap);
  ctx.scale(1 + k.sq * 0.7, 1 - k.sq);
  ctx.translate(0, -h);
  ctx.rotate(k.a + k.turn);
  ctx.fillStyle = "rgb(0 0 0 / 0.25)";
  ctx.fillRect(-h + 3, -h + 4, h * 2, h * 2);
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(day ? mix(BONE, INK, 0.62) : gap);
  ctx.lineWidth = day ? 2.6 : 4;
  ctx.stroke();
  ink(ctx, day ? mix(BONE, [255, 255, 255], 0.5) : BONE, 0.2);
  const s = MINIONS[k.kind].sheet;
  ctx.strokeStyle = css(RED, 0.27);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const f of s.faces) {
    f.forEach((i, j) => (j ? ctx.lineTo(s.flat[i][0] * h, s.flat[i][1] * h) : ctx.moveTo(s.flat[i][0] * h, s.flat[i][1] * h)));
    ctx.closePath();
  }
  ctx.stroke();
  eyes(ctx, 0, 0, h / 19, k.lookX, k.lookY, k.open, INK);
  ctx.restore();
}

/** Two bits of paper over the edge, swinging. */
function feet(ctx: Ctx, k: Little, gap: RGB): void {
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.translate(d * 5, -1);
    ctx.rotate(Math.sin(k.t * 4.4 + d) * 0.5);
    ctx.fillStyle = css(gap);
    ctx.fillRect(-3.4, 0, 6.8, 11.5);
    ctx.fillStyle = css(mix(BONE, INK, 0.14));
    ctx.fillRect(-2.2, 0, 4.4, 10);
    ctx.restore();
  }
}
