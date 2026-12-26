import { emblem } from "@/art/paper/emblem";
import { ink } from "@/art/paper/ink";
import { disc, newCanvas, type Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import type { Game } from "@/game/game";
import { asNumber, pixelsToAUnit } from "@/art/world/still";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import type { Shape } from "@/game/world/wards";
import type { Bell } from "@/game/world/bells/bell";

/** The bell itself: card, clapper, lip and crown. */

/** A bell, `k` times its size, hung by its crown from (0, -26). Round enough to be safe, and then a lip. */
export function dome(ctx: Ctx, k: number): void {
  ctx.beginPath();
  ctx.moveTo(-23 * k, 15 * k);
  ctx.quadraticCurveTo(-16 * k, 9 * k, -16.5 * k, -4 * k);
  ctx.bezierCurveTo(-16.5 * k, -17 * k, -9 * k, -25 * k, 0, -25 * k);
  ctx.bezierCurveTo(9 * k, -25 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
  ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
  ctx.quadraticCurveTo(0, 23 * k, -23 * k, 15 * k);
  ctx.closePath();
}

/** What the card is, what is cut into it, and how much of its spring it has got back. */
export interface Coat {
  color: RGB;
  mark: RGB | null;
  rim: RGB | null;
  full: number;
  /** And how much of its light has gone. */
  ebb: number;
}

/** A bell that is only hanging there, printed: all of it but its shadow and its clapper. */
interface Print {
  th: Theme;
  shape: Shape;
  scale: number;
  k: number;
  color: number;
  mark: number;
  rim: number;
  img: HTMLCanvasElement;
}
/** One for each way a bell can be waiting. The one that was made first goes when there are too many. */
const prints: Print[] = [];
const MANY = 14;
/** How far it goes from its middle each way, and how many times finer than it is seen, because it is never hanging quite straight. */
const [ACROSS, UP, DOWN] = [28, 36, 26];
const FINER = 2;

/** The same as last time, unless something is happening to it. */
function printed(g: Game, k: number, coat: Coat, scale: number): HTMLCanvasElement {
  const { theme: th } = g.backdrop;
  const { shape } = g.melody.ward;
  const [color, mark, rim] = [asNumber(coat.color), coat.mark ? asNumber(coat.mark) : -1, coat.rim ? asNumber(coat.rim) : -1];
  for (const p of prints)
    if (p.color === color && p.mark === mark && p.rim === rim && p.k === k && p.shape === shape && p.th === th && p.scale === scale)
      return p.img;
  const fine = scale * FINER;
  const [img, q] = newCanvas(ACROSS * 2 * k * fine, (UP + DOWN) * k * fine);
  q.scale(fine, fine);
  q.translate(ACROSS * k, UP * k);
  front(q, g, k, coat);
  prints.push({ th, shape, scale, k, color, mark, rim, img });
  if (prints.length > MANY) prints.shift();
  return img;
}

export function body(ctx: Ctx, g: Game, b: Bell, k: number, coat: Coat): void {
  const { color, full, ebb } = coat;
  const { theme: th } = g.backdrop;
  const day = isDay(th);
  const low = day ? BONE : INK;
  ctx.save();
  ctx.translate(6, 9);
  dome(ctx, k);
  ctx.fillStyle = `rgb(0 0 0 / ${day ? 0.14 : 0.3})`;
  ctx.fill();
  ctx.restore();
  // The clapper: behind the lip, and always a little late.
  ctx.save();
  ctx.translate(0, -12 * k);
  ctx.rotate(b.clap - b.tip);
  ctx.strokeStyle = css(mix(color, low, 0.55));
  ctx.lineWidth = 2.6 * k;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 34 * k);
  ctx.stroke();
  disc(ctx, 0, 37 * k, 6.4 * k);
  ink(ctx, mix(color, low, 0.24), 0.3);
  ctx.restore();
  // While it is ringing or filling it is different every frame.
  if (full < 1 || ebb > 0 || b.ring > 0) front(ctx, g, k, coat);
  else ctx.drawImage(printed(g, k, coat, pixelsToAUnit()), -ACROSS * k, -UP * k, ACROSS * 2 * k, (UP + DOWN) * k);
}

/** The card of it, whatever is cut into that, and what it hangs by. */
function front(ctx: Ctx, g: Game, k: number, { color, mark, rim, full, ebb }: Coat): void {
  const { theme: th } = g.backdrop;
  const day = isDay(th);
  const low = day ? BONE : INK;
  dome(ctx, k);
  if (full < 1) {
    // Spent. It fills again from the bottom.
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = css(rim ?? th.text, 0.45);
    ctx.fillRect(-30 * k, (20 - 46 * full) * k, 60 * k, 60 * k);
    ctx.restore();
    ctx.strokeStyle = css(rim ?? th.text, 0.7);
    ctx.lineWidth = 2.6;
    dome(ctx, k);
    ctx.stroke();
  } else {
    ink(ctx, color, 0.24, day ? "bare" : "worn");
    // Lit from the left, and folded once down the side that isn't.
    ctx.beginPath();
    ctx.moveTo(3 * k, -25 * k);
    ctx.bezierCurveTo(12 * k, -24 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
    ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
    ctx.quadraticCurveTo(16 * k, 18.5 * k, 9 * k, 19 * k);
    ctx.quadraticCurveTo(11 * k, -14 * k, 3 * k, -25 * k);
    ctx.fillStyle = css(low, 0.17);
    ctx.fill();
  }
  if (ebb > 0) {
    ctx.save();
    dome(ctx, k);
    ctx.clip();
    ctx.fillStyle = css(mix(th.field, th.text, 0.12));
    ctx.fillRect(-30 * k, -26 * k, 60 * k, 47 * k * ebb);
    ctx.fillStyle = css(BONE, 0.85);
    ctx.fillRect(-30 * k, (-27 + 47 * ebb) * k, 60 * k, 2.4 * k);
    ctx.restore();
  }
  ctx.strokeStyle = css(low, full < 1 ? 0.2 : 0.3);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17.5 * k, 9 * k);
  ctx.quadraticCurveTo(0, 16 * k, 17.5 * k, 9 * k);
  ctx.stroke();
  // Its mark: cut into it, and full of light once it has been rung.
  if (mark && full >= 1) {
    ctx.save();
    ctx.translate(0, -5 * k);
    emblem(ctx, g.melody.ward.shape, 23 * k);
    ink(ctx, mark, 0.1);
    ctx.restore();
  }
  if (rim && full >= 1) {
    ctx.strokeStyle = css(rim);
    ctx.lineWidth = 3;
    dome(ctx, k);
    ctx.stroke();
  }
  // What it hangs by.
  ctx.strokeStyle = css(full < 1 ? (rim ?? th.text) : mix(color, low, 0.3), full < 1 ? 0.7 : 1);
  ctx.lineWidth = 3;
  disc(ctx, 0, -27.5 * k, 4 * k);
  ctx.stroke();
}
