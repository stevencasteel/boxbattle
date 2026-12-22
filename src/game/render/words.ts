import type { Game } from "../game";
import { css } from "../palette";
import { print } from "./ink";
import { clamp, easeOut, lerp, type Ctx } from "./pen";
import { isDay } from "./scenery";

/** What he says, and his name. */

const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';

export function word(ctx: Ctx, g: Game): void {
  const w = g.word!;
  const a = Math.min(1, w.t / 0.18) * Math.min(1, (w.life - w.t) / 0.35);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = css(g.theme.text, a);
  ctx.font = `${w.title ? 600 : 400} ${w.size}px ${FONT}`;
  // Capitals set wide for a name; plain sentence case for speech.
  if ("letterSpacing" in ctx) ctx.letterSpacing = w.title ? `${lerp(26, 14, easeOut(clamp(w.t / 0.6)))}px` : "0px";
  const x = 500 + (w.title ? 7 : 0);
  if (g.road) {
    // Out here things go by behind the words, some of them the same colour.
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = css(g.theme.field, a);
    ctx.strokeText(w.text, x, w.y);
  }
  ctx.fillText(w.text, x, w.y);
  // Set in wood, inked once too few times.
  ctx.globalAlpha = a * 0.34;
  ctx.fillStyle = print(ctx, isDay(g.theme) ? "bare" : "worn");
  ctx.fillText(w.text, x, w.y);
  ctx.globalAlpha = 1;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}
