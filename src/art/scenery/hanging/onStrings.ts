/** Things tied up by one end, or by both. */

import type { Ctx } from "@/art/paper/pen";
import { hangingNet, lamp, piece, token, type Body } from "./shapes";
import type { Hanging, Layer } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { Rope } from "@/engine/rope";
import { DT } from "@/engine/time";
import { css, mix, type RGB } from "@/game/palette";

function line(ctx: Ctx, s: Rope, color: RGB, w: number): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.beginPath();
  s.trace(ctx);
  ctx.stroke();
}

const last = (s: Rope): readonly [number, number] => [s.x[s.x.length - 1], s.y[s.y.length - 1]];

/** Something on the end of a string. */
export function hung(depth: Layer, x: number, y: number, len: number, body: Body | null, wide = 2.4, gravity = 1100): Hanging {
  const n = Math.max(4, Math.round(len / 34));
  const s = new Rope(x, y, n, len / (n - 1), 0.985);
  return {
    depth,
    at: [x, y],
    step: (w) => s.step(x, y, DT, w, gravity),
    draw(ctx, c) {
      line(ctx, s, mix(c.body, c.lit, 0.4), wide);
      if (!body) return;
      ctx.save();
      ctx.translate(...last(s));
      ctx.rotate(s.lean - Math.PI / 2);
      body(ctx, c);
      ctx.restore();
    },
  };
}

/** Something that swings from one nail, and never quite straight. */
export function nailed(depth: Layer, x: number, y: number, body: Body, crooked = 0): Hanging {
  let [a, v] = [crooked, 0];
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax, ay] = w.at(x, y + 50);
      v += (-70 * (a - crooked) - 1.7 * v - (ax + ay * 0.3) * 0.011) * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      body(ctx, c);
      ctx.restore();
    },
  };
}

export type Wash = "flag" | "square" | "shirt" | "net" | "lamp" | "gap";

/** Somebody's washing, or what is left of a party. */
export function strung(
  depth: Layer,
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  slack: number,
  wash: readonly Wash[],
  size: number
): Hanging & { s: Rope } {
  const n = wash.length + 2;
  const s = new Rope(x0, y0, n, (Math.hypot(x1 - x0, y1 - y0) * slack) / (n - 1), 0.94);
  for (let i = 0; i < n; i++) {
    s.x[i] = x0 + ((x1 - x0) * i) / (n - 1);
    s.y[i] = y0 + ((y1 - y0) * i) / (n - 1);
  }
  const a = wash.map(() => 0);
  const v = wash.map(() => 0);
  return {
    depth,
    at: [(x0 + x1) / 2, (y0 + y1) / 2],
    s,
    step(w) {
      s.step(x0, y0, DT, w, 900, [x1, y1]);
      for (let i = 0; i < wash.length; i++) {
        const [ax, ay] = w.at(s.x[i + 1], s.y[i + 1] + size);
        v[i] += (-60 * a[i] - 3 * v[i] - ax * 0.034 - ay * 0.01) * DT;
        a[i] = Math.max(-1.6, Math.min(1.6, a[i] + v[i] * DT));
      }
    },
    draw(ctx, c) {
      line(ctx, s, mix(c.body, c.lit, 0.3), 2);
      for (const [i, w] of wash.entries()) {
        if (w === "gap") continue;
        ctx.save();
        ctx.translate(s.x[i + 1], s.y[i + 1]);
        ctx.rotate(a[i]);
        const color = mix(c.body, c.lit, 0.3 + (i % 3) * 0.16);
        const z = size;
        if (w === "lamp") lamp(z * 0.5)(ctx, c);
        else if (w === "net") hangingNet(z * 0.42)(ctx, c);
        else
          piece(
            ctx,
            c,
            () => {
              // Cloth trails behind itself.
              const t = v[i] * -z * 0.06;
              if (w === "flag") {
                ctx.moveTo(-z / 2, 0);
                ctx.lineTo(z / 2, 0);
                ctx.lineTo(t, z * 1.2);
              } else {
                const k = w === "shirt" ? 0.36 : 0.5;
                ctx.moveTo(-z * k, 0);
                if (w === "shirt")
                  for (const [px, py] of [
                    [-0.8, 0.3],
                    [-0.66, 0.6],
                    [-0.36, 0.42],
                  ])
                    ctx.lineTo(px * z, py * z);
                ctx.quadraticCurveTo(-z * k, z * 0.7, -z * k + t, z * 1.1);
                ctx.lineTo(z * k + t, z * 1.1);
                ctx.quadraticCurveTo(z * k, z * 0.7, z * k, z * 0.42);
                if (w === "shirt")
                  for (const [px, py] of [
                    [0.66, 0.6],
                    [0.8, 0.3],
                  ])
                    ctx.lineTo(px * z, py * z);
                ctx.lineTo(z * k, 0);
              }
              ctx.closePath();
            },
            color,
            5
          );
        ctx.restore();
      }
    },
  };
}

/** Three shapes on two sticks, forever turning. */
export function mobile(depth: Layer, x: number, y: number, len: number, s: number, sides: readonly (number | null)[]): Hanging {
  const top = new Rope(x, y, 4, len / 3, 0.985);
  let [turn, v] = [0, 0.3];
  return {
    depth,
    at: [x, y],
    step(w) {
      top.step(x, y, DT, w);
      const [ax] = w.at(...last(top));
      v += (ax * 0.004 + (0.35 - v) * 0.5) * DT;
      turn += v * DT;
    },
    draw(ctx, c) {
      const [hx, hy] = last(top);
      const color = mix(c.body, c.lit, 0.5);
      line(ctx, top, color, 2);
      const tilt = (top.lean - Math.PI / 2) * 1.4 + Math.sin(turn * 1.7) * 0.06;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(tilt);
      ctx.strokeStyle = css(color);
      ctx.lineWidth = 3.4;
      const at = sides.map((_, i) => Math.cos(turn + (i * TAU) / sides.length) * s * 2.2);
      ctx.beginPath();
      ctx.moveTo(Math.min(...at), 0);
      ctx.lineTo(Math.max(...at), 0);
      ctx.stroke();
      sides.forEach((n, i) => {
        ctx.save();
        ctx.translate(at[i], 0);
        ctx.rotate(-tilt * 1.6);
        const drop = s * (0.9 + i * 0.7);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, drop);
        ctx.stroke();
        ctx.translate(0, drop);
        ctx.scale(Math.cos(turn * 1.6 + i * 2) * 0.9 + 0.1, 1);
        token(n, s * 0.62)(ctx, c);
        ctx.restore();
      });
      ctx.restore();
    },
  };
}

/** Links, or planks: something heavy, in pieces, that used to reach the other side. */
export function chain(depth: Layer, x: number, y: number, n: number, s: number, kind: "link" | "plank"): Hanging {
  const gap = kind === "link" ? s * 1.5 : s;
  const t = new Rope(x, y, n, gap, 0.99);
  return {
    depth,
    at: [x, y],
    step: (w) => t.step(x, y, DT, w, 1500),
    draw(ctx, c) {
      const color = mix(c.body, c.lit, 0.3);
      if (kind === "plank") line(ctx, t, color, 2.4);
      ctx.strokeStyle = css(color);
      ctx.lineWidth = s * 0.3;
      for (let i = 1; i < n; i++) {
        ctx.save();
        ctx.translate((t.x[i] + t.x[i - 1]) / 2, (t.y[i] + t.y[i - 1]) / 2);
        ctx.rotate(Math.atan2(t.y[i] - t.y[i - 1], t.x[i] - t.x[i - 1]));
        if (kind === "link") {
          ctx.beginPath();
          ctx.ellipse(0, 0, s, i % 2 ? s * 0.5 : s * 0.12, 0, 0, TAU);
          ctx.stroke();
        } else if (i % 4 !== 3) {
          ctx.rotate(wander(i * 5 + x) * 0.3);
          piece(ctx, c, () => ctx.rect(-s * 0.2, -s * 0.9, s * 0.42, s * 1.8), color, 4);
        }
        ctx.restore();
      }
    },
  };
}

/** Leaves on a stem that is really moving. */
export function creeper(depth: Layer, x: number, y: number, len: number, s: number): Hanging {
  const n = Math.max(4, Math.round(len / 22));
  const t = new Rope(x, y, n, len / (n - 1), 0.97);
  return {
    depth,
    at: [x, y],
    step: (w) => t.step(x, y, DT, w, 700),
    draw(ctx, c) {
      line(ctx, t, c.body, 3.4);
      ctx.fillStyle = css(c.day ? mix(c.body, c.lit, 0.2) : c.body);
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        const a = Math.atan2(t.y[i] - t.y[i - 1], t.x[i] - t.x[i - 1]) + (i % 2 ? 1 : -1) * 0.95;
        const [ex, ey] = [t.x[i] + Math.cos(a) * s, t.y[i] + Math.sin(a) * s];
        const [nx, ny] = [-Math.sin(a) * s * 0.4, Math.cos(a) * s * 0.4];
        ctx.moveTo(t.x[i], t.y[i]);
        ctx.quadraticCurveTo((t.x[i] + ex) / 2 + nx, (t.y[i] + ey) / 2 + ny, ex, ey);
        ctx.quadraticCurveTo((t.x[i] + ex) / 2 - nx, (t.y[i] + ey) / 2 - ny, t.x[i], t.y[i]);
      }
      ctx.fill();
    },
  };
}
