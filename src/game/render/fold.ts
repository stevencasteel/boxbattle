import { BLOOD, BONE, INK, RED, mix, css, type RGB } from "../palette";
import { over, print } from "./ink";
import { TAU, clamp, polygon, type Ctx } from "./pen";

/** Folded paper: how anything made of it catches the light. */

/** The light is up and to the left, wherever the sun has got to. */
export const LIGHT = -2.36;
/** A face of folded paper: brighter towards the light, darker away from it. */
export const face = (color: RGB, a: number): RGB => {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(color, BONE, k * 0.24) : mix(color, BLOOD, -k * 0.62);
};
/** Its shadow on the scene behind. */
export function cast(ctx: Ctx, trace: () => void, x: number, y: number, dx = 9, dy = 14): void {
  ctx.save();
  ctx.translate(x + dx, y + dy);
  trace();
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
}
/** A shape with `n` sides, creased from the middle to each corner. `turn` is how it is lying. */
export function folded(ctx: Ctx, r: number, n: number, color: RGB, turn: number, a = 0): void {
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + (i / n) * TAU, a + ((i + 1) / n) * TAU];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(p) * r, Math.sin(p) * r);
    ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    ctx.closePath();
    const c = face(color, (p + q) / 2 + turn);
    ctx.fillStyle = css(c);
    ctx.fill();
    // Closes the hairline between two faces.
    ctx.strokeStyle = css(c);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  polygon(ctx, r, n, a);
  over(ctx, "worn", 0.36);
}

// --- one square, folded into something -------------------------------------------------------------------------

/** Across, down, and towards you. */
export type V3 = [number, number, number];

/**
 * A square of paper and what it has been made into. Every corner of every crease is somewhere on the square, -1
 * to 1, and somewhere else on the thing; and it gets from one to the other at one of a few steps, the way you
 * would do it with your hands. So folding it up, undoing it, and the creases it keeps are all this one list.
 */
export interface Sheet {
  flat: V3[];
  bent: V3[];
  step: number[];
  steps: number;
  faces: [number, number, number][];
}

/** `corners` are x and y on the square, then x, y and z on the thing, then which step takes it from one to the other. */
export const sheetOf = (corners: readonly (readonly [number, number, number, number, number, number])[], faces: [number, number, number][]): Sheet => ({
  flat: corners.map(([x, y]) => [x, y, 0]),
  bent: corners.map(([, , x, y, z]) => [x, y, z]),
  step: corners.map((c) => c[5]),
  steps: Math.max(...corners.map((c) => c[5])) + 1,
  // All of them the same way up while it is flat.
  faces: faces.map(([a, b, c]) => ((corners[b][0] - corners[a][0]) * (corners[c][1] - corners[a][1]) > (corners[b][1] - corners[a][1]) * (corners[c][0] - corners[a][0]) ? [a, b, c] : [a, c, b])),
});

/** Where each step of it begins, 0 to 1, and how long each takes: the next has begun before the last is done. */
export const stepAt = (s: Sheet, k: number): number => 0.14 + (k / s.steps) * 0.7;
const LASTS = 0.2;

/** All of it, `u` of the way undone, starting from however it was holding itself. */
export function undone(s: Sheet, pose: readonly V3[], u: number): V3[] {
  const slack = clamp(u / 0.2);
  return pose.map((p, i) => {
    const [b, f] = [s.bent[i], s.flat[i]];
    const q = [p[0] + (b[0] - p[0]) * slack, p[1] + (b[1] - p[1]) * slack, p[2] + (b[2] - p[2]) * slack];
    // Turning over about a crease, seen from straight above, is this. It comes up towards you half way.
    const t = clamp((u - stepAt(s, s.step[i])) / LASTS);
    const k = (1 - Math.cos(t * Math.PI)) / 2;
    const up = Math.sin(t * Math.PI) * 0.5 * Math.hypot(f[0] - q[0], f[1] - q[1]) * (b[2] < 0 ? -1 : 1);
    return [q[0] + (f[0] - q[0]) * k, q[1] + (f[1] - q[1]) * k, q[2] * (1 - k) + up];
  });
}

/** The light again, now that things have a front to them. */
const SUN: V3 = [-0.52, -0.68, 0.52];

/**
 * Paper, a face at a time, the farthest first. It is `color` on the outside and paler inside. `clean` is how much
 * of his red has gone out of it, and then what shows is where it used to be folded.
 */
export function paper(ctx: Ctx, s: Sheet, at: readonly V3[], size: number, color: RGB, gap: RGB, clean = 0): void {
  const front = mix(color, BONE, clean);
  const back = mix(mix(color, BONE, 0.55), BONE, clean);
  const dark = mix(BLOOD, mix(BONE, INK, 0.4), clean);
  const faces = s.faces.map(([a, b, c]) => {
    const [p, q, r] = [at[a], at[b], at[c]];
    const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const way = nz < 0 ? -1 : 1;
    const k = ((nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * way) / (Math.hypot(nx, ny, nz) || 1) - SUN[2];
    const c0 = way > 0 ? front : back;
    return { p, q: way > 0 ? q : r, r: way > 0 ? r : q, z: p[2] + q[2] + r[2], c: k > 0 ? mix(c0, BONE, k * 0.62) : mix(c0, dark, Math.min(0.85, -k * 0.95)) };
  });
  faces.sort((a, b) => a.z - b.z);
  const all = new Path2D();
  for (const { p, q, r } of faces) {
    all.moveTo(p[0] * size, p[1] * size);
    all.lineTo(q[0] * size, q[1] * size);
    all.lineTo(r[0] * size, r[1] * size);
    all.closePath();
  }
  const under = (dx: number, dy: number, fill: string) => {
    ctx.translate(dx, dy);
    ctx.fillStyle = fill;
    ctx.fill(all);
    ctx.translate(-dx, -dy);
  };
  ctx.lineJoin = "round";
  under(5, 9, "rgb(0 0 0 / 0.26)");
  // Clear of whatever is behind it, and with a cut edge: it is thin, but it is not nothing.
  ctx.strokeStyle = css(gap);
  ctx.lineWidth = 6;
  ctx.stroke(all);
  under(0.8, 1.8, css(mix(dark, INK, 0.35)));
  ctx.lineWidth = 0.8;
  for (const { p, q, r, c } of faces) {
    ctx.beginPath();
    ctx.moveTo(p[0] * size, p[1] * size);
    ctx.lineTo(q[0] * size, q[1] * size);
    ctx.lineTo(r[0] * size, r[1] * size);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = css(c);
    ctx.fill();
    ctx.stroke();
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.3;
  ctx.fillStyle = print(ctx, "worn");
  ctx.fill(all);
  ctx.globalAlpha = a;
  if (clean < 0.3) return;
  ctx.strokeStyle = css(RED, 0.4 * clean);
  ctx.lineWidth = 1;
  ctx.stroke(all);
}
