import { inkPattern } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { eyes } from "@/art/characters/player";
import { clamp } from "@/engine/math";
import { stepAt, type Sheet, type V3 } from "@/game/court/minions/sheet";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";

/** One square of paper, folded into an animal or on its way back to being flat. The minions are made of these. */

/** How long each step of undoing it takes, out of 1. */
const LASTS = 0.2;

/** All of it, `u` of the way undone, starting from however it was holding itself. */
function undone(s: Sheet, pose: readonly V3[], u: number): V3[] {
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
    return {
      p,
      q: way > 0 ? q : r,
      r: way > 0 ? r : q,
      z: p[2] + q[2] + r[2],
      c: k > 0 ? mix(c0, BONE, k * 0.62) : mix(c0, dark, Math.min(0.85, -k * 0.95)),
    };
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
  ctx.fillStyle = inkPattern(ctx, "worn");
  ctx.fill(all);
  ctx.globalAlpha = a;
  if (clean < 0.3) return;
  ctx.strokeStyle = css(RED, 0.4 * clean);
  ctx.lineWidth = 1;
  ctx.stroke(all);
}

interface Opening {
  u: number;
  size: number;
  spin: number;
  gap: RGB;
  scared: boolean;
  look: [number, number];
}

/** Part of the way between a square and whatever he made of it. The same picture for doing and undoing. */
export function unfolding(ctx: Ctx, s: Sheet, from: V3[], x: number, y: number, o: Opening): void {
  // Turned before it is lit, so that the light goes round it.
  const [c, q] = [Math.cos(o.spin), Math.sin(o.spin)];
  const at = undone(s, from, o.u).map(([px, py, pz]): V3 => [px * c - py * q, px * q + py * c, pz]);
  const clean = clamp((o.u - 0.25) / 0.65);
  ctx.save();
  ctx.translate(x, y);
  paper(ctx, s, at, o.size, RED, o.gap, clean);
  if (o.u > 0.8) {
    const wake = clamp((o.u - 0.8) / 0.2);
    ctx.rotate(o.spin);
    eyes(ctx, 0, 0, o.size / 20, o.look[0], o.look[1], wake * (o.scared ? 1.35 : 1), INK);
  }
  ctx.restore();
}
