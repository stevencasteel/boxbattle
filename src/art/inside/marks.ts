import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import { MARKED, type Mark } from "@/game/inside/page";
import { BONE, INK, css, type Theme } from "@/game/palette";
import { cutline } from "./cutline";

/** What you leave behind you on the page, for a moment: see `Mark`. */

const DRAWS: Readonly<Record<Mark["kind"], (ctx: Ctx, th: Theme, t: number) => void>> = {
  /** Where you would have been cut out, if you had still been there. */
  you: (ctx, th, t) => {
    const h = 21 + t * 5;
    ctx.fillStyle = css(th.wall, 0.5);
    ctx.fillRect(-h, -h, h * 2, h * 2);
    cutline(ctx, () => ctx.rect(-h, -h, h * 2, h * 2), th, th.player, 1);
  },
  /** And with a blow through the middle of it, along the way that it is lying. */
  halves: (ctx, th, t) => {
    const open = 5 + 34 * (1 - (1 - t) ** 3);
    for (const d of [-1, 1]) {
      ctx.save();
      ctx.translate(t * 10, d * open);
      ctx.rotate(d * t * 0.5);
      const half = () => {
        ctx.moveTo(-23, 0);
        for (const [i, x] of [-12, 0, 12, 23].entries()) ctx.lineTo(x, d * (i % 2 ? -3 : 4));
        ctx.lineTo(23, d * 23);
        ctx.lineTo(-23, d * 23);
        ctx.closePath();
      };
      ctx.beginPath();
      half();
      ctx.fillStyle = css(th.wall, 0.6);
      ctx.fill();
      cutline(ctx, half, th, th.player, 1);
      ctx.restore();
    }
  },
  /** Something came at you from over there, and went off again. */
  aside: (ctx, th, t) => {
    ctx.strokeStyle = css(th.player);
    ctx.lineCap = "butt";
    for (const [r, wide, a] of [
      [92, 15, 0.95],
      [118, 6, 0.6],
    ]) {
      ctx.lineWidth = wide * (1 - t * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, r + t * 46, -a, a);
      ctx.stroke();
    }
  },
  /** The round piece that has come out of them. */
  bite: (ctx, th, t) => {
    ctx.translate(40 + 130 * (1 - (1 - t) ** 2), 0);
    disc(ctx, 0, 0, 20);
    ctx.fillStyle = css(INK, 0.75);
    ctx.fill();
    disc(ctx, 0, 0, 17);
    ink(ctx, th.player, 0.4);
    disc(ctx, -3, -4, 9);
    ctx.fillStyle = css(BONE, 0.2);
    ctx.fill();
  },
  /** Printed, square, and hard enough to go through. */
  stamp: (ctx, th, t) => {
    const h = 34 + t * 7;
    ctx.rotate(-0.08);
    ctx.strokeStyle = css(th.player);
    ctx.lineWidth = 9;
    ctx.strokeRect(-h, -h, h * 2, h * 2);
    ctx.fillStyle = css(th.player);
    ctx.fillRect(-11, -11, 22, 22);
  },
  /** Two cuts, and they cross. */
  snip: (ctx, th, t) => {
    const h = 30 + t * 10;
    ctx.strokeStyle = css(th.player);
    ctx.lineWidth = 7 * (1 - t * 0.6);
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(-h * 0.62, -h);
    ctx.lineTo(h * 0.62, h);
    ctx.moveTo(h * 0.62, -h);
    ctx.lineTo(-h * 0.62, h);
    ctx.stroke();
  },
};

export function marks(ctx: Ctx, th: Theme, all: readonly Mark[]): void {
  for (const { kind, x, y, a, t } of all) {
    const u = t / MARKED;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.globalAlpha = clamp((1 - u) * 2.2);
    DRAWS[kind](ctx, th, u);
    ctx.restore();
  }
}
