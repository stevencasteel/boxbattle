import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { easeOut } from "@/engine/math";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import type { Hat } from "@/game/world/bells/hat";
import { dull, type Dressing } from "./look";

/** The hat some bells wear: down over the crown, or off it and away up its own thread. */
export const hat: Dressing = {
  front(ctx, g, b, { hue, y, idle }) {
    if (!b.hat?.on) return;
    ctx.save();
    ctx.translate(0, -17 - (1 - easeOut(b.hat.down)) * (y - b.hook));
    paperHat(ctx, b.hat, dyed(hue, g.backdrop.theme, idle));
    ctx.restore();
  },
  beside(ctx, g, b, { hue, idle }) {
    if (!b.hat || b.hat.on) return;
    const { theme: th } = g.backdrop;
    ctx.save();
    ctx.strokeStyle = css(th.text, 0.4);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(b.x, b.hook - 10);
    ctx.lineTo(b.hat.x, b.hat.y - 36);
    ctx.stroke();
    ctx.translate(b.hat.x, b.hat.y);
    paperHat(ctx, b.hat, dyed(hue, th, idle));
    ctx.restore();
  },
};

const dyed = (hue: RGB, th: Theme, idle: boolean): RGB => (idle ? mix(dull(th), th.field, 0.4) : mix(hue, th.slab, 0.42));

/** A hat, folded out of a sheet of paper the way everybody knows how. It sits at (0, 0). */
function paperHat(ctx: Ctx, h: Hat, hue: RGB): void {
  const cone = (side: number) => {
    ctx.beginPath();
    ctx.moveTo(side * 2, -43);
    ctx.lineTo(side * 29, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-side * 2, -43);
    ctx.closePath();
  };
  const brim = () => {
    ctx.beginPath();
    ctx.moveTo(-41, -1);
    ctx.lineTo(-30, -14);
    ctx.lineTo(0, -7);
    ctx.lineTo(30, -14);
    ctx.lineTo(41, -1);
    ctx.lineTo(0, 11);
    ctx.closePath();
  };
  ctx.save();
  ctx.rotate(h.a);
  ctx.scale(1 + h.sq * 0.8, 1 - h.sq);
  ctx.save();
  ctx.translate(6, 9);
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  brim();
  ctx.fill();
  cone(-1);
  ctx.fill();
  cone(1);
  ctx.fill();
  ctx.restore();
  cone(-1);
  ink(ctx, mix(hue, BONE, 0.18), 0.3);
  cone(1);
  ink(ctx, mix(hue, INK, 0.42), 0.4);
  brim();
  ink(ctx, mix(hue, BONE, 0.42), 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.lineTo(41, -1);
  ctx.lineTo(0, 11);
  ctx.closePath();
  ctx.fillStyle = css(INK, 0.2);
  ctx.fill();
  ctx.strokeStyle = css(INK, 0.4);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
}
