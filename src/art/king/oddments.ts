/** The things he tries on in his workshops, and the pale colours and lines anything there is drawn with. */

import { cut } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import type { Oddment } from "@/game/king/workshop";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";

/** What the light leaves of a colour, back there. */
export interface Wood {
  body: RGB;
  dark: RGB;
  lit: RGB;
  gap: RGB;
}

/** What a workshop is made of, in a given place. */
export const woodOf = (th: Theme): Wood => ({
  body: mix(mix(th.slab, th.haze, 0.4), [170, 126, 98], 0.3),
  dark: mix(th.slab, th.field, 0.72),
  lit: mix(th.haze, BONE, 0.42),
  gap: mix(th.field, th.wall, 0.6),
});

/** Tape, from this far away. */
export const PALE_TAPE: RGB = [226, 208, 168];

/** Hot enough to see by. */
export const HOT: RGB = [255, 233, 196];

/** A piece of card with nothing behind it but a thin line of the air colour. */
export function card(ctx: Ctx, trace: () => void, color: RGB, gap: RGB, wear = 0.4): void {
  ctx.save();
  ctx.translate(5, 8);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / 0.24)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ctx.strokeStyle = css(gap);
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();
  ink(ctx, color, wear);
}

/** Some lines, all of a colour and a width. */
export function lines(ctx: Ctx, color: RGB, w: number, ...paths: (readonly Pt[])[]): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const pts of paths) pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

const PAINT: Record<Oddment, RGB> = {
  picket: [120, 150, 158],
  pennant: [139, 88, 118],
  slate: [112, 118, 142],
  cone: [206, 196, 172],
  vane: [150, 128, 92],
};

/** One of them, lying along x from where it is held to its tip. */
export function oddment(ctx: Ctx, what: Oddment, gap: RGB, fade: RGB, k = 0): void {
  const c = mix(PAINT[what], fade, k);
  const dark = mix(c, INK, 0.4);
  const pale = mix(c, BONE, 0.45);
  const pts: Record<Oddment, readonly Pt[]> = {
    picket: [
      [-14, -15],
      [34, -14],
      [58, 1],
      [33, 15],
      [-13, 14],
    ],
    pennant: [
      [-6, -23],
      [60, -3],
      [-4, 22],
      [3, 1],
    ],
    slate: [
      [-8, -20],
      [22, -23],
      [50, 6],
      [18, 20],
      [-4, 16],
    ],
    cone: [
      [-6, -25],
      [56, 3],
      [-8, 24],
      [-1, 0],
    ],
    vane: [
      [-16, -4],
      [18, -5],
      [14, -20],
      [56, 0],
      [15, 19],
      [18, 5],
      [-15, 5],
      [-25, 14],
      [-20, 0],
      [-26, -13],
    ],
  };
  const trace = () => cut(ctx, pts[what], 1.3, what.length * 3, 14);
  card(ctx, trace, c, gap);
  ctx.save();
  ctx.beginPath();
  trace();
  ctx.clip();
  if (what === "picket")
    lines(
      ctx,
      dark,
      1.6,
      [
        [-12, -5],
        [44, -4],
      ],
      [
        [-10, 6],
        [40, 7],
      ]
    );
  if (what === "pennant")
    lines(
      ctx,
      pale,
      7,
      [
        [8, -26],
        [6, 26],
      ],
      [
        [30, -20],
        [28, 22],
      ]
    );
  if (what === "cone")
    lines(
      ctx,
      dark,
      1.3,
      ...[-14, -7, 0, 7, 14].map((y): Pt[] => [
        [-4, y],
        [30, y * 0.55],
      ])
    );
  if (what === "slate")
    lines(
      ctx,
      pale,
      1.4,
      [
        [2, -18],
        [12, 4],
        [6, 16],
      ],
      [
        [12, 4],
        [34, 2],
      ]
    );
  if (what === "vane")
    lines(ctx, pale, 2, [
      [-20, -1],
      [48, -1],
    ]);
  ctx.restore();
  if (what === "picket" || what === "slate") {
    disc(ctx, 2, 1, 2.6);
    ctx.fillStyle = css(dark);
    ctx.fill();
  }
}
