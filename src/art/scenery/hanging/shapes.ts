import { silhouette } from "@/art/king/silhouette";
import { blob } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { NET, points } from "@/art/scenery/cutouts/signs";
import type { Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix, type RGB } from "@/game/palette";

/** What may be on the end of a string. */

/** A piece of card: its shadow, the edge of it the light catches, and it. */
export function piece(ctx: Ctx, c: Tones, trace: () => void, color: RGB, drop = 6): void {
  for (const [d, fill] of [
    [drop, `rgb(0 0 0 / ${c.day ? 0.08 : 0.2})`],
    [-1.4, css(mix(color, c.glow, 0.4))],
    [0, css(color)],
  ] as const) {
    ctx.save();
    ctx.translate(d * 0.7, d);
    ctx.beginPath();
    trace();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
}

/** What may be on the end of a string. Drawn hanging from (0, 0). */
export type Body = (ctx: Ctx, c: Tones) => void;

export const tassel =
  (s: number): Body =>
  (ctx, c) => {
    piece(
      ctx,
      c,
      () => {
        ctx.arc(0, s * 0.3, s * 0.3, 0, TAU);
        ctx.moveTo(-s * 0.2, s * 0.5);
        for (let i = 0; i <= 5; i++) ctx.lineTo(-s * 0.42 + (i / 5) * s * 0.84, s * (i % 2 ? 1.36 : 1.5));
        ctx.lineTo(s * 0.2, s * 0.5);
      },
      mix(c.body, c.lit, 0.4),
      4
    );
  };

/** A square; or him, as he was in one of the fights. */
export const token =
  (n: number | null, s: number): Body =>
  (ctx, c) =>
    piece(ctx, c, () => (n === null ? points(ctx, 0, s, s, 4) : silhouette(ctx, 0, s, s * 1.15, n)), mix(c.body, c.lit, 0.5), 5);

/** Out. */
export const lamp =
  (s: number): Body =>
  (ctx, c) => {
    piece(ctx, c, () => blob(ctx, 0, s, s * 0.8, 1, s, 1.1), mix(c.body, c.lit, 0.3));
    ctx.strokeStyle = css(c.dim, 0.8);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const k of [0.25, 0.62]) ctx.ellipse(0, s, s * 0.8 * k, s * 0.86, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = css(c.dim);
    ctx.fillRect(-s * 0.3, s * 0.06, s * 0.6, s * 0.14);
    ctx.fillRect(-s * 0.3, s * 1.8, s * 0.6, s * 0.14);
  };

export const sandbag =
  (s: number): Body =>
  (ctx, c) => {
    piece(
      ctx,
      c,
      () => {
        ctx.moveTo(-s * 0.16, 0);
        ctx.quadraticCurveTo(-s * 0.7, s * 1.1, -s * 0.5, s * 1.7);
        ctx.quadraticCurveTo(0, s * 1.94, s * 0.5, s * 1.7);
        ctx.quadraticCurveTo(s * 0.7, s * 1.1, s * 0.16, 0);
      },
      mix(c.body, c.lit, 0.24)
    );
  };

export const hangingShears =
  (s: number): Body =>
  (ctx, c) => {
    ctx.lineWidth = s * 0.1;
    for (const way of [1, -1]) {
      piece(
        ctx,
        c,
        () => {
          ctx.moveTo(way * -s * 0.06, s * 0.6);
          ctx.lineTo(way * s * 0.2, s * 2);
          ctx.lineTo(way * s * 0.1, s * 0.6);
        },
        mix(c.body, c.lit, 0.6),
        4
      );
      ctx.strokeStyle = css(c.body);
      ctx.beginPath();
      ctx.ellipse(way * s * 0.18, s * 0.28, s * 0.14, s * 0.26, way * 0.4, 0, TAU);
      ctx.stroke();
    }
  };

export const hangingNet =
  (s: number): Body =>
  (ctx, c) => {
    piece(
      ctx,
      c,
      () => {
        for (const [i, [x, y]] of NET.entries()) {
          if (i) ctx.lineTo(x * s, y * s);
          else ctx.moveTo(x * s, y * s);
        }
        ctx.closePath();
      },
      mix(c.body, c.lit, 0.45),
      5
    );
    ctx.strokeStyle = css(c.dim, 0.8);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.rect(-s / 2, s, s, s);
    ctx.moveTo(-s / 2, s * 3);
    ctx.lineTo(s / 2, s * 3);
    ctx.stroke();
    ctx.setLineDash([]);
  };

/** A frame, and him in it. Or not him any more, or only the back of it. */
export const framed =
  (s: number, n: number | "turned" | "empty"): Body =>
  (ctx, c) => {
    const [w, h] = [s * 0.86, s];
    ctx.strokeStyle = css(c.dim, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, s * 0.24);
    ctx.lineTo(0, 0);
    ctx.lineTo(w * 0.3, s * 0.24);
    ctx.stroke();
    const [x, y] = [-w / 2, s * 0.24];
    const wood = mix(c.body, c.lit, 0.55);
    piece(
      ctx,
      c,
      () => {
        ctx.rect(x, y, w, h);
        if (n === "empty")
          for (const [px, py] of [
            [0, 0],
            [0, 1],
            [1, 1],
            [1, 0],
            [0, 0],
          ])
            ctx.lineTo(x + w * (0.14 + 0.72 * px), y + h * (0.12 + 0.76 * py));
      },
      wood,
      7
    );
    if (n === "empty") return;
    ctx.fillStyle = css(n === "turned" ? mix(c.body, c.lit, 0.25) : c.dim);
    ctx.fillRect(x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.8);
    ctx.fillStyle = css(wood);
    if (n === "turned") {
      // Stretchers, and the wedges in the corners.
      ctx.fillRect(x, y + h * 0.46, w, h * 0.08);
      ctx.fillRect(x + w * 0.46, y, w * 0.08, h);
      return;
    }
    ctx.beginPath();
    silhouette(ctx, 0, y + h * 0.53, w * 0.36, n);
    ctx.fill();
    ctx.fillStyle = css(c.dim);
    ctx.beginPath();
    ctx.arc(0, y + h * 0.53, w * 0.085, 0, TAU);
    ctx.fill();
  };

export const scrap =
  (s: number, seed: number): Body =>
  (ctx, c) =>
    piece(
      ctx,
      c,
      () => {
        for (let i = 0; i < 5; i++) ctx.lineTo(wander(seed + i * 3) * s * 0.3 + (i < 2 ? -1 : 1) * s * 0.4, [0, 1.3, 1, 1.5, 0.1][i] * s);
        ctx.closePath();
      },
      mix(c.body, c.lit, 0.3),
      4
    );
