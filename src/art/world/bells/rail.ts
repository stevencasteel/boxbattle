import { disc, type Ctx } from "@/art/paper/pen";
import type { Game } from "@/game/game";
import { css, mix } from "@/game/palette";
import type { Bell } from "@/game/world/bells/bell";
import { seen } from "../view";
import type { Dressing } from "./look";

/** The rail a bell runs along when it is struck, and its stops. */
export const rail: Dressing = {
  under(ctx, g, b, v) {
    const { rail: stops, born } = b;
    if (!stops || born <= 0) return;
    const [x, y] = [Math.min(...stops.map((p) => p[0])), Math.min(...stops.map((p) => p[1]))];
    if (seen(v, x - 20, y - 20, 2000, 2000)) track(ctx, g, b, stops);
  },
};

/** Somewhere it goes next, and after that. */
function track(ctx: Ctx, g: Game, b: Bell, stops: readonly [number, number][]): void {
  const { theme: th } = g.backdrop;
  const { hue } = g.melody.ward;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, color, a] of [
    [9, th.wall, 0.45],
    [2.5, hue, 0.5],
  ] as const) {
    ctx.strokeStyle = css(color, a * b.born);
    ctx.lineWidth = w;
    ctx.beginPath();
    stops.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  }
  stops.forEach(([x, y], i) => {
    if (i <= b.stop) return;
    disc(ctx, x, y, i === b.stop + 1 ? 15 + Math.sin(g.time * 6) * 1.5 : 11);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.85);
    ctx.fill();
    ctx.strokeStyle = css(hue, i === b.stop + 1 ? 1 : 0.55);
    ctx.lineWidth = i === b.stop + 1 ? 3.5 : 2.5;
    ctx.stroke();
  });
}
