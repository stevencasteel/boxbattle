/** Things that aren't tied to anything: birds, bits of paper, smoke. */

import { blob } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import type { Hanging, Layer, Tones } from "@/art/scenery/place";
import { TAU, clamp } from "@/engine/math";
import { rng, wander } from "@/engine/noise";
import { DT } from "@/engine/time";
import { css, mix } from "@/game/palette";

/** Folded out of one sheet each. They sit where they like until something lands too hard. */
export function birds(depth: Layer, perches: readonly (() => readonly [number, number])[], s: number): Hanging {
  const all = perches.map((at, i) => ({ at, x: 0, y: 0, vx: 0, vy: 0, away: 0, face: i % 2 ? 1 : -1, bob: i * 1.7 }));
  let time = 0;
  return {
    depth,
    at: perches[0](),
    step(w) {
      ({ time } = w);
      for (const [i, b] of all.entries()) {
        const [px, py] = b.at();
        if (b.away <= 0) {
          [b.x, b.y] = [px, py];
          const [ax, ay] = w.at(px, py);
          if (Math.hypot(ax, ay) < 420) continue;
          b.away = 7 + i * 0.8;
          b.vx = (Math.sign(ax) || b.face) * (90 + i * 26);
          b.vy = -330 - i * 40;
          b.face = Math.sign(b.vx);
          continue;
        }
        b.away -= DT;
        // Back in, once it has been quiet for a bit, in a long glide.
        const home = clamp((3.2 - b.away) / 3.2);
        if (home === 0) {
          b.vy += (-150 - b.vy) * DT;
          b.vx += b.face * 60 * DT;
          b.x += b.vx * DT;
          b.y += b.vy * DT;
        } else {
          const u = home * home * (3 - 2 * home);
          b.x = px - b.face * (1 - u) * 520;
          b.y = py - Math.sin((1 - u) * 1.5) * 380;
          if (b.away <= 0) b.face *= -1;
        }
      }
    },
    draw(ctx, c) {
      for (const b of all) {
        const gliding = b.away < 1.6;
        const beat = Math.sin(time * (gliding ? 5 : 21) + b.bob) * (gliding ? 0.2 : 1);
        if (b.away > 0) bird(ctx, c, b.x, b.y, b.face, s, gliding ? 0.24 : -0.3, beat);
        else bird(ctx, c, b.x, b.y, b.face, s, Math.max(0, Math.sin(time * 0.9 + b.bob * 3) - 0.86) * 3, null);
      }
    },
  };
}

/** Folded, and with its wings folded too, or beating. */
function bird(ctx: Ctx, c: Tones, x: number, y: number, face: number, s: number, tilt: number, beat: number | null): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * s, s);
  ctx.rotate(tilt);
  ctx.fillStyle = css(mix(c.body, c.lit, 0.55));
  ctx.beginPath();
  // Tail, body, neck, beak.
  for (const [px, py] of [
    [-1.3, -0.9],
    [-0.4, -0.1],
    [0.4, -0.16],
    [0.86, -1.1],
    [1.26, -0.96],
    [0.98, -0.86],
    [0.6, 0],
    [0, 0.2],
  ])
    ctx.lineTo(px, py - 0.2);
  ctx.fill();
  ctx.fillStyle = css(mix(c.body, c.lit, 0.95));
  ctx.beginPath();
  ctx.moveTo(-0.44, -0.3);
  ctx.lineTo(0.42, -0.34);
  if (beat === null) ctx.lineTo(-0.96, -0.62);
  else ctx.lineTo(-0.3, -1.7 * beat - 0.3);
  ctx.fill();
  ctx.restore();
}

export const sit = (x: number, y: number) => () => [x, y] as const;

/** Some that were never going to stop here. */
export function flock(depth: Layer, n: number, s: number): Hanging {
  let t = 4;
  return {
    depth,
    at: [0, 0],
    loose: true,
    step: () => (t += DT),
    draw(ctx, c) {
      for (let i = 0; i < n; i++) {
        const u = ((t - i * 0.34) % 15) / 9;
        const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
        bird(
          ctx,
          c,
          -80 + u * 1200 - Math.abs(side) * 34,
          620 - u * 420 + side * 34 + Math.sin(t * 1.4 + i) * 12,
          1,
          s,
          -0.2,
          Math.sin(t * 15 + i * 1.9)
        );
      }
    },
  };
}

/** Bits of paper, all over the window, taking their time. `up` if they are going slower than you are. */
export function falling(depth: Layer, n: number, size: number, sides: readonly number[], speed: number, seed: number): Hanging {
  const r = rng(seed);
  const all = Array.from({ length: n }, (_, i) => ({
    x: r() * 1100 - 50,
    y: r() * 1100 - 50,
    vx: 0,
    a: r() * TAU,
    w: (r() - 0.5) * 2,
    s: size * (0.6 + r() * 0.8),
    n: sides[i % sides.length],
    ph: r() * 9,
  }));
  const wrap = (v: number) => ((((v + 50) % 1100) + 1100) % 1100) - 50;
  let time = 0;
  return {
    depth,
    at: [0, 0],
    loose: true,
    step(w) {
      ({ time } = w);
      for (const b of all) {
        const [ax, ay] = w.at(b.x, b.y);
        b.vx += (ax * 1.4 - b.vx * 1.6) * DT;
        b.x = wrap(b.x + (b.vx + Math.sin(time * 1.3 + b.ph) * 34) * DT - w.dx);
        b.y = wrap(b.y + (speed * (0.7 + b.s / size / 3) + ay * 0.3) * DT - w.dy);
        b.a += (b.w + b.vx * 0.02) * DT;
      }
    },
    draw(ctx, c) {
      for (const [shade, k] of [
        [mix(c.body, c.lit, 0.7), 0],
        [mix(c.body, c.lit, 1.2), 1],
      ] as const) {
        ctx.fillStyle = css(shade);
        ctx.beginPath();
        for (const [i, b] of all.entries()) {
          if (i % 2 !== k) continue;
          // Turning over as they come.
          const flat = Math.cos(time * 1.7 + b.ph);
          const [co, si] = [Math.cos(b.a), Math.sin(b.a)];
          for (let j = 0; j < b.n; j++) {
            const t = (j / b.n) * TAU + Math.PI / 4;
            const [px, py] = [Math.cos(t) * b.s, Math.sin(t) * b.s * flat];
            const [qx, qy] = [b.x + px * co - py * si, b.y + px * si + py * co];
            if (j) ctx.lineTo(qx, qy);
            else ctx.moveTo(qx, qy);
          }
          ctx.closePath();
        }
        ctx.fill();
      }
    },
  };
}

/** It goes where it likes, and gets bigger the less of it there is. */
export function smoke(depth: Layer, x: number, y: number, s: number): Hanging {
  const all = Array.from({ length: 5 }, (_, i) => ({ t: i / 5, x: 0, i }));
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax] = w.at(x, y - 70);
      for (const b of all) {
        b.x += (14 + ax * 0.16) * b.t * DT;
        b.t += DT / 6;
        if (b.t > 1) [b.t, b.x] = [0, 0];
      }
    },
    draw(ctx, c) {
      for (const b of all) {
        ctx.fillStyle = css(mix(c.body, c.lit, 0.55), (1 - b.t) * clamp(b.t * 8) * 0.75);
        ctx.beginPath();
        blob(ctx, x + b.x + wander(b.t * 3 + b.i * 9) * 12, y - b.t * s * 9, s * (0.35 + b.t * 0.9), s * 0.12, b.i * 3);
        ctx.fill();
      }
    },
  };
}
