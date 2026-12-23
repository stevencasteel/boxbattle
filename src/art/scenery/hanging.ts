import { TAU, clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { THEMES, css, mix, type RGB, type Theme } from "@/game/palette";
import { Rope, type Breeze } from "@/engine/rope";
import { DT } from "@/engine/time";
import { SIZE } from "@/game/tuning";
import { NET, crown, him, points, type Tones } from "./cutouts";
import { rng, wander } from "@/engine/noise";
import { blob } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";
import { PLACES } from "./places";
import { SPEED, along, onto, tones, type Look } from "./scenery";

/**
 * Whatever hangs in the scenery and moves by itself. It is tied to the sheet it belongs to, so it goes by with
 * it and stands up with it, and it leans in the same draught as everything else: less, and later, the farther
 * away it is. A handful to a place, each with a reason to be there, and none of it where a bell hangs.
 */
type Layer = "far" | "mid" | "near" | "front";

/** The wind where a thing is, and what moves it. */
interface Wind extends Breeze {
  time: number;
  /** How far the window has moved since the last tick. */
  dx: number;
  dy: number;
}
interface Thing {
  depth: Layer;
  /** Where it is tied. Nothing reaches more than half a window from there. */
  at: readonly [number, number];
  step(w: Wind): void;
  draw(ctx: Ctx, c: Tones): void;
  /** In the window, and not on the sheet. */
  loose?: boolean;
}

// --- paper -------------------------------------------------------------------------------------------------------

/** A piece of card: its shadow, the edge of it the light catches, and it. */
function piece(ctx: Ctx, c: Tones, trace: () => void, color: RGB, drop = 6): void {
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
function line(ctx: Ctx, s: Rope, color: RGB, w: number): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.beginPath();
  s.trace(ctx);
  ctx.stroke();
}
const last = (s: Rope): readonly [number, number] => [s.x[s.x.length - 1], s.y[s.y.length - 1]];

/** What may be on the end of a string. Drawn hanging from (0, 0). */
type Body = (ctx: Ctx, c: Tones) => void;

const tassel =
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
const token =
  (n: number | null, s: number): Body =>
  (ctx, c) =>
    piece(ctx, c, () => (n === null ? points(ctx, 0, s, s, 4) : him(ctx, 0, s, s * 1.15, n)), mix(c.body, c.lit, 0.5), 5);
/** Out. */
const lamp =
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
const sandbag =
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
const shears =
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
const net =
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
const portrait =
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
    him(ctx, 0, y + h * 0.53, w * 0.36, n);
    ctx.fill();
    ctx.fillStyle = css(c.dim);
    ctx.beginPath();
    ctx.arc(0, y + h * 0.53, w * 0.085, 0, TAU);
    ctx.fill();
  };
const scrap =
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

// --- things ------------------------------------------------------------------------------------------------------

/** Something on the end of a string. */
function hung(depth: Layer, x: number, y: number, len: number, body: Body | null, wide = 2.4, gravity = 1100): Thing {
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
function nailed(depth: Layer, x: number, y: number, body: Body, crooked = 0): Thing {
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

type Wash = "flag" | "square" | "shirt" | "net" | "lamp" | "gap";
/** Somebody's washing, or what is left of a party. */
function strung(
  depth: Layer,
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  slack: number,
  wash: readonly Wash[],
  size: number
): Thing & { s: Rope } {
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
        else if (w === "net") net(z * 0.42)(ctx, c);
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
function mobile(depth: Layer, x: number, y: number, len: number, s: number, sides: readonly (number | null)[]): Thing {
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

/** Round and round: a gear, or the sails of a mill. */
function wheel(depth: Layer, x: number, y: number, r: number, speed: number, kind: "gear" | "mill", n = 9): Thing {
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
function vane(depth: Layer, x: number, y: number, s: number): Thing {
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

/** Folded out of one sheet each. They sit where they like until something lands too hard. */
function birds(depth: Layer, perches: readonly (() => readonly [number, number])[], s: number): Thing {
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

/** Some that were never going to stop here. */
function flock(depth: Layer, n: number, s: number): Thing {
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
function falling(depth: Layer, n: number, size: number, sides: readonly number[], speed: number, seed: number): Thing {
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
function smoke(depth: Layer, x: number, y: number, s: number): Thing {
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

/** Links, or planks: something heavy, in pieces, that used to reach the other side. */
function chain(depth: Layer, x: number, y: number, n: number, s: number, kind: "link" | "plank"): Thing {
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
function creeper(depth: Layer, x: number, y: number, len: number, s: number): Thing {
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

// --- where it all goes ---------------------------------------------------------------------------------------------

const sit = (x: number, y: number) => () => [x, y] as const;
const DOWNPOUR = (): Thing[] => [falling("far", 9, 9, [4, 3], 26, 5), falling("near", 6, 14, [4, 3, 5], 60, 8), flock("far", 5, 15)];

const RIGS = new Map<Theme, () => Thing[]>([
  [
    THEMES.light,
    () => [
      wheel("far", 420, 585, 58, 0.22, "mill"),
      ...[
        [80, 90],
        [140, 56],
        [704, 84],
        [776, 130],
        [838, 74],
        [908, 116],
        [962, 90],
      ].map(([x, l]) => creeper("front", x, 24, l, 24)),
    ],
  ],
  [
    THEMES.one,
    () => [
      nailed("far", 372, 560, portrait(92, "turned"), 0.05),
      nailed("far", 650, 556, portrait(104, 0), -0.07),
      hung("near", 128, 40, 400, tassel(34), 5),
      hung("near", 872, 40, 330, tassel(34), 5),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => hung("front", 41 + i * 120, 66, 30, tassel(15), 3)),
    ],
  ],
  [
    THEMES.up,
    () => [
      strung("far", [212, 640], [558, 610], 1.03, ["shirt", "square", "square", "shirt"], 38),
      strung("far", [636, 212], [788, 236], 1.05, ["square", "shirt"], 34),
      birds("near", [sit(104, 158), sit(900, 438), sit(890, 438)], 12),
      hung("near", 110, 534, 44, lamp(16)),
      hung("near", 890, 794, 60, lamp(16)),
    ],
  ],
  [
    THEMES.upB,
    () => [
      vane("far", 171, 140, 44),
      vane("far", 775, 548, 50),
      hung("far", 171, 500, 210, tassel(18), 3),
      hung("far", 775, 950, 190, tassel(18), 3),
      birds("near", [sit(98, 629), sit(84, 629), sit(898, 129)], 12),
      hung("near", 104, 148, 90, null, 5, 500),
    ],
  ],
  [
    THEMES.upC,
    () => [
      hung("mid", 160, 188, 150, sandbag(30), 3),
      hung("mid", 846, 688, 120, sandbag(30), 3),
      hung("near", 84, 380, 130, null, 5),
      hung("near", 916, 130, 170, null, 5),
    ],
  ],
  [
    THEMES.two,
    () => [
      nailed("far", 884, 560, portrait(96, 1), 0.06),
      nailed("far", 136, 566, portrait(82, "turned"), -0.08),
      wheel("mid", 786, 780, 60, 0.35, "gear", 9),
      mobile("mid", 176, 70, 70, 34, [null, 0, 1]),
      hung("near", 872, 78, 120, shears(38)),
    ],
  ],
  [
    THEMES.twoB,
    () => {
      const wire = strung("front", [-30, 74], [1030, 52], 1.003, Array<Wash>(9).fill("gap"), 10);
      return [
        smoke("mid", 93, 622, 16),
        smoke("mid", 901, 542, 18),
        vane("mid", 700, 790, 40),
        strung("near", [20, 236], [360, 60], 1.03, ["square", "shirt", "net", "square"], 40),
        wire,
        strung("front", [-30, 96], [1030, 88], 1.006, Array<Wash>(9).fill("gap"), 10),
        birds(
          "front",
          [4, 6, 7, 9].map((i) => () => [wire.s.x[i], wire.s.y[i] - 2] as const),
          14
        ),
      ];
    },
  ],
  [
    THEMES.right,
    () => [
      strung("mid", [788, 596], [1146, 646], 1.06, ["flag", "flag", "gap", "flag", "flag", "flag", "gap", "flag"], 24),
      birds("mid", [sit(136, 640), sit(152, 640), sit(780, 588)], 12),
      ...[
        [420, 80],
        [474, 120],
        [872, 90],
      ].map(([x, l]) => creeper("front", x, 24, l, 24)),
    ],
  ],
  [
    THEMES.rightB,
    () => [
      strung("mid", [240, 690], [566, 670], 1.04, ["lamp", "lamp", "gap", "lamp"], 34),
      ...[
        [420, 80],
        [474, 120],
        [872, 90],
      ].map(([x, l]) => creeper("front", x, 24, l, 24)),
    ],
  ],
  [
    THEMES.three,
    () => [
      nailed("far", 236, 420, portrait(92, 3), 0.2),
      hung("mid", 196, 262, 60, scrap(26, 3), 2, 500),
      hung("mid", 806, 236, 56, net(19), 2, 600),
      hung("front", 88, 300, 50, scrap(20, 9), 2, 500),
      falling("mid", 8, 7, [3], 36, 4),
    ],
  ],
  [
    THEMES.threeB,
    () => [
      chain("mid", 218, 472, 9, 32, "plank"),
      chain("mid", 782, 472, 5, 32, "plank"),
      chain("near", 116, 0, 15, 15, "link"),
      chain("near", 880, 0, 10, 15, "link"),
      falling("far", 16, 5, [4], 40, 7),
      falling("near", 7, 7, [4], 76, 9),
    ],
  ],
  [
    THEMES.threeC,
    () => [
      hung("mid", 170, 0, 170, portrait(96, "empty"), 2),
      hung("mid", 846, 0, 230, portrait(80, "empty"), 2),
      hung("near", 92, 0, 420, null, 2, 500),
      hung("near", 912, 0, 340, null, 2, 500),
      falling("far", 8, 4, [4], 16, 3),
    ],
  ],
  [THEMES.down, DOWNPOUR],
  [THEMES.downB, DOWNPOUR],
  [THEMES.morning, DOWNPOUR],
]);

/** The places that are up, and what is hanging in each. */
const rigs = new Map<Theme, { things: Thing[]; time: number; cx: number; cy: number }>();

/** How much of the draught gets as far as each sheet. */
const FEELS: Record<Layer, number> = { far: 0.45, mid: 0.7, near: 1, front: 1.1 };

function step(g: Game, th: Theme, v: Look): Thing[] {
  let rig = rigs.get(th);
  if (!rig) {
    // As if it had been hanging there for a while.
    for (const old of rigs.keys()) if (old !== g.backdrop.theme && old !== g.backdrop.wipe?.from) rigs.delete(old);
    rig = { things: RIGS.get(th)!(), time: g.time - 3, cx: v.cx, cy: v.cy };
    rigs.set(th, rig);
  }
  const ticks = Math.min(180, Math.round((g.time - rig.time) / DT));
  if (ticks <= 0) return rig.things;
  const [dx, dy] = [(v.cx - rig.cx) / ticks, (v.cy - rig.cy) / ticks];
  [rig.time, rig.cx, rig.cy] = [g.time, v.cx, v.cy];
  // Not when the whole road has just been folded away.
  const jump = Math.hypot(dx, dy) > 200 ? 0 : 1;
  for (const t of rig.things) {
    const k = FEELS[t.depth];
    const [ox, oy] = t.loose ? [0, 0] : along(th, t.depth, v);
    const wind: Wind = {
      time: g.time,
      dx: dx * SPEED[t.depth] * jump,
      dy: dy * SPEED[t.depth] * jump,
      at(x, y) {
        // Whichever of them is in the window.
        const wx = x + ox + (x + ox < 0 && ox ? SIZE : 0);
        const wy = y + oy + (y + oy < 0 && oy ? SIZE : 0);
        const [ax, ay] = g.wind.at(wx + v.cx, wy + v.cy);
        return [ax * k, ay * k];
      },
    };
    for (let i = 0; i < ticks; i++) t.step(wind);
  }
  return rig.things;
}

/** Called straight after each sheet is laid. */
export function hanging(ctx: Ctx, g: Game, th: Theme, depth: Layer, v: Look): void {
  const things = step(g, th, v);
  if (!things.some((t) => t.depth === depth)) return;
  const c = tones(th, depth);
  const { wrap } = PLACES.get(th)!;
  const [x, y] = along(th, depth, v);
  ctx.save();
  ctx.lineCap = "round";
  if (onto(ctx, th, depth, v)) {
    for (const t of things) {
      if (t.depth !== depth) continue;
      if (t.loose || !wrap) {
        t.draw(ctx, c);
        continue;
      }
      for (const o of [-SIZE, 0, SIZE]) {
        const [dx, dy] = wrap === "x" ? [x + o, 0] : [0, y + o];
        const from = wrap === "x" ? t.at[0] + dx : t.at[1] + dy;
        if (from < -450 || from > SIZE + 450) continue;
        ctx.save();
        ctx.translate(dx, dy);
        t.draw(ctx, c);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
