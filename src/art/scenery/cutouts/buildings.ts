/** What people put up: houses, towers, columns, beams, and what they hang in them. */

import { blob, box, cut, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, ALONG, card, inside, gougeMarks, shadedRound } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** A pointed window or doorway, as a hole. */
export function lancet(q: Ctx, x: number, y: number, w: number, h: number): void {
  const m = x + w / 2;
  q.moveTo(x, y + h);
  q.lineTo(x, y + w * 0.75);
  q.quadraticCurveTo(x + w * 0.04, y + w * 0.24, m, y);
  q.quadraticCurveTo(x + w * 0.96, y + w * 0.24, x + w, y + w * 0.75);
  q.lineTo(x + w, y + h);
  q.closePath();
}

/** A fluted column; or what is left of one. */
export function column(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, broken = false): void {
  const top: Pt[] = broken
    ? [
        [x, y + 26],
        [x + w * 0.3, y - 6],
        [x + w * 0.55, y + 22],
        [x + w * 0.8, y + 4],
        [x + w, y + 34],
      ]
    : [
        [x, y],
        [x + w, y],
      ];
  const shaft = () => cut(q, [...top, [x + w, y + h], [x, y + h]], 2.4, x + 3);
  card(q, shaft, c.body, 16);
  inside(q, shaft, () => {
    shadedRound(q, r, c, x, y, w, h);
    const flutes = Math.max(2, Math.round(w / 18));
    q.fillStyle = css(c.dim, 0.42);
    q.beginPath();
    for (let i = 1; i < flutes; i++)
      for (let t = 0; t < h; t += 90) gouge(q, x + (i * w) / flutes, y + t + r() * 14, Math.PI / 2, 78, 2.2, 1);
    q.fill();
  });
  if (broken) return;
  for (const [cy, k] of [
    [y - 4, 1.35],
    [y + 16, 1.18],
  ] as const)
    card(q, () => cut(q, box(x - (w * (k - 1)) / 2, cy, w * k, 20), 1.6, cy + x), mix(c.body, c.lit, 0.24), 8);
}

/** Four sides and a roof. */
export function house(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, lamp: number): void {
  const wall = () => cut(q, box(x, y - s, s, s + 30), 1.4, x);
  card(q, wall, c.body, 8);
  inside(q, wall, () => shadedRound(q, r, c, x, y - s, s, s + 20));
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - s * 0.14, y - s],
          [x + s * 0.5, y - s * 1.62],
          [x + s * 1.14, y - s],
        ],
        1.5,
        x + 9
      ),
    c.dim,
    7
  );
  // Lit, or, a good way from home, not.
  q.fillStyle = css(lamp ? mix(c.tint, c.th.haze, 0.35) : c.dim, lamp || 0.8);
  for (const i of [0, 1]) q.fillRect(x + s * (0.2 + i * 0.36), y - s * 0.7, s * 0.22, s * 0.26);
}

/** A tower with nobody's feet on the ground. */
export function tower(q: Ctx, c: Tones, r: Rand, x: number, w: number, k: number, square: boolean): void {
  const trace = () => cut(q, box(x, -30, w, 1060), 2.4, x);
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    shadedRound(q, r, c, x, 0, w, SIZE);
    for (let y = 40 + k * 30; y < 1000; y += 200) {
      q.fillStyle = css(c.dim, 0.7);
      q.fillRect(x, y, w, 7);
      q.fillStyle = css(c.lit, 0.6);
      q.fillRect(x, y - 4, w, 4);
      const home = r() < 0.6;
      q.fillStyle = css(home ? c.glow : c.dim, home ? 0.72 : 0.5);
      q.beginPath();
      if (square) q.rect(x + w / 2 - 11, y + 60, 22, 26);
      else lancet(q, x + w / 2 - 10, y + 56, 20, 52);
      q.fill();
    }
  });
}

/** A ledge with a rail, across the front of something. */
export const balcony = (q: Ctx, c: Tones, x: number, w: number, y: number): void =>
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - 18, y],
          [x + w + 18, y],
          [x + w + 4, y + 26],
          [x - 4, y + 26],
        ],
        1.6,
        y
      ),
    mix(c.body, c.lit, 0.4),
    10
  );

/** A timber from one place to another. */
export function beam(q: Ctx, r: Rand, c: Tones, x0: number, y0: number, x1: number, y1: number, w: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(a);
  const trace = () => cut(q, box(0, -w / 2, len, w), 2.4, x0 + y1);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    const up = Math.cos(a) >= 0 ? -1 : 1;
    gougeMarks(q, r, [0, up < 0 ? -w / 2 : w * 0.2, len, w * 0.3], len / 16, c.lit, 0.5, ALONG, 60, 2);
    gougeMarks(q, r, [0, up < 0 ? w * 0.1 : -w / 2, len, w * 0.4], len / 9, c.dim, 0.55, ALONG, 70, 3);
    // Knots.
    for (let i = 0; i < len / 260; i++) {
      const kx = 60 + r() * (len - 120);
      q.strokeStyle = css(c.dim, 0.6);
      q.lineWidth = 2;
      for (const k of [5, 9]) {
        q.beginPath();
        q.ellipse(kx, 0, k * 1.8, k * 0.8, 0, 0, TAU);
        q.stroke();
      }
    }
  });
  q.restore();
}

/** Cloth, hanging, in folds. */
export function drape(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, way: number): void {
  const trace = () => {
    q.moveTo(x, y);
    q.lineTo(x + w * way, y);
    for (let t = 0; t <= 16; t++) {
      const u = t / 16;
      q.lineTo(x + way * w * (1 - 0.42 * Math.sin(u * 2.5) + 0.06 * Math.sin(u * 19)), y + u * h);
    }
    q.lineTo(x, y + h);
    q.closePath();
  };
  card(q, trace, c.body, 22);
  inside(q, trace, () => {
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.4) / 9;
      q.fillStyle = css(i % 2 ? c.lit : c.dim, i % 2 ? 0.3 : 0.6);
      q.beginPath();
      for (let k = 0; k < 4; k++)
        gouge(
          q,
          x + way * w * u * (1 - 0.34 * Math.sin((k / 4) * 2.5)),
          y + (k * h) / 4 - 10,
          Math.PI / 2 + way * 0.05 * (k - 1.5),
          h / 3.4,
          3 + r() * 5,
          6 * way
        );
      q.fill();
    }
  });
}

/** An empty frame, leaning. Somebody else's corners. */
export function frame(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const w = s * 0.17;
  const trace = () => {
    cut(q, box(-s / 2, -s / 2, s, s), 2.6, x + s);
    cut(q, box(-s / 2 + w, -s / 2 + w, s - w * 2, s - w * 2), 2, x + s + 5);
  };
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    gougeMarks(q, r, [-s / 2, -s / 2, s, w], s / 12, c.lit, 0.55, ALONG, 30, 2.2);
    gougeMarks(q, r, [-s / 2, -s / 2, w, s], s / 12, c.lit, 0.45, DOWN, 30, 2.2);
    gougeMarks(q, r, [-s / 2, s / 2 - w, s, w], s / 8, c.dim, 0.6, ALONG, 34, 2.8);
    gougeMarks(q, r, [s / 2 - w, -s / 2, w, s], s / 8, c.dim, 0.6, DOWN, 34, 2.8);
  });
  q.restore();
}

/** A bell, the size of a room. */
export function greatBell(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const trace = () => {
    q.moveTo(-s * 0.16, 0);
    q.quadraticCurveTo(-s * 0.46, s * 0.06, -s * 0.48, s * 0.5);
    q.quadraticCurveTo(-s * 0.5, s * 0.86, -s * 0.72, s * 1.02);
    q.lineTo(s * 0.72, s * 1.02);
    q.quadraticCurveTo(s * 0.5, s * 0.86, s * 0.48, s * 0.5);
    q.quadraticCurveTo(s * 0.46, s * 0.06, s * 0.16, 0);
    q.closePath();
  };
  q.strokeStyle = css(c.body);
  q.lineWidth = 7;
  q.beginPath();
  q.moveTo(0, 6);
  q.lineTo(-tilt * 60, -900);
  q.stroke();
  card(q, () => blob(q, 0, s * 1.06, s * 0.15, 1.5, x), c.dim, 6);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    shadedRound(q, r, c, -s * 0.6, 0, s * 1.2, s);
    for (const [t, w] of [
      [0.2, 3],
      [0.74, 6],
      [0.8, 3],
      [0.92, 4],
    ] as const) {
      q.fillStyle = css(c.lit, 0.45);
      q.fillRect(-s, s * t, s * 2, w);
    }
  });
  q.restore();
}

/** An organ pipe that has come down. */
export function brokenPipe(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () =>
    cut(
      q,
      [
        [-w / 2, -h / 2 + 20],
        [0, -h / 2 - 8],
        [w / 2, -h / 2 + 12],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      2,
      x + y
    );
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    shadedRound(q, r, c, -w / 2, -h / 2, w, h);
    q.fillStyle = css(c.dim, 0.8);
    q.beginPath();
    q.moveTo(-w * 0.24, h * 0.24);
    q.lineTo(w * 0.24, h * 0.24);
    q.lineTo(w * 0.14, h * 0.1);
    q.lineTo(-w * 0.14, h * 0.1);
    q.fill();
  });
  q.restore();
}

/** A long splinter of something. */
export function shard(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  card(
    q,
    () =>
      cut(
        q,
        [
          [-s, s * 0.2],
          [s * 0.2, -s * 0.5],
          [s, s * 0.1],
          [s * 0.1, s * 0.46],
        ],
        1.6,
        x
      ),
    c.body,
    10
  );
  q.fillStyle = css(c.lit, 0.5);
  q.beginPath();
  q.moveTo(-s, s * 0.2);
  q.lineTo(s * 0.2, -s * 0.5);
  q.lineTo(s * 0.1, -s * 0.06);
  q.fill();
  q.restore();
}
