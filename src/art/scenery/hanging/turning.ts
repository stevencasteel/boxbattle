import { crown } from "@/art/scenery/cutouts/signs";
import { piece } from "./shapes";
import type { Hanging, Layer } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { DT } from "@/engine/time";
import { css, mix } from "@/game/palette";

/** Things on a pin: wheels, sails, weather vanes. */

/** Round and round: a gear, or the sails of a mill. */
export function wheel(depth: Layer, x: number, y: number, r: number, speed: number, kind: "gear" | "mill", n = 9): Hanging {
  let [a, v] = [0, speed];
  return {
    depth,
    at: [x, y],
    step(w) {
      const push = kind === "mill" ? w.at(x, y)[0] * 0.002 : 0;
      v += (speed + push - v) * 1.5 * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      const color = mix(c.body, c.lit, 0.3);
      if (kind === "gear") {
        piece(
          ctx,
          c,
          () => {
            for (let i = 0; i < n * 4; i++) {
              const t = ((i + 0.5) / (n * 4)) * TAU;
              const q = i % 4 < 2 ? r : r * 0.82;
              ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q);
            }
            ctx.closePath();
            ctx.arc(0, 0, r * 0.52, 0, TAU, true);
          },
          color,
          4
        );
        ctx.strokeStyle = css(color);
        ctx.lineWidth = r * 0.12;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const t = (i / 3) * Math.PI;
          ctx.moveTo(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6);
          ctx.lineTo(-Math.cos(t) * r * 0.6, -Math.sin(t) * r * 0.6);
        }
        ctx.stroke();
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          piece(
            ctx,
            c,
            () => {
              ctx.rect(-r * 0.03, 0, r * 0.06, r);
              ctx.rect(r * 0.03, r * 0.42, r * 0.44, r * 0.52);
            },
            color,
            3
          );
        }
      }
      ctx.restore();
    },
  };
}

/** It points whichever way the wind last blew. */
export function vane(depth: Layer, x: number, y: number, s: number): Hanging {
  let [a, v] = [0.4, 0];
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax] = w.at(x, y);
      v += (ax * 0.03 - Math.sin(a) * 1.4 - v * 0.9) * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      const color = mix(c.body, c.lit, 0.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = css(color);
      ctx.fillRect(-2, -s, 4, s);
      ctx.translate(0, -s);
      ctx.scale(Math.cos(a), 1);
      piece(
        ctx,
        c,
        () => {
          for (const [px, py] of [
            [1, 0],
            [0.6, -0.24],
            [0.6, -0.07],
            [-0.6, -0.07],
            [-0.9, -0.3],
            [-0.9, 0.3],
            [-0.6, 0.07],
            [0.6, 0.07],
            [0.6, 0.24],
          ])
            ctx.lineTo(px * s, py * s);
          ctx.closePath();
        },
        color,
        3
      );
      ctx.fillStyle = css(color);
      ctx.beginPath();
      crown(ctx, 0, -s * 0.1, s * 0.5, 5);
      ctx.fill();
      ctx.restore();
    },
  };
}
