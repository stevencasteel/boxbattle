/** A finger of THE HAND: three tubes of paper, each with a flat front and two sides, and one red point on the end like a cut nail. */

import { unit, minus, type Finger, type Joint, type V3 } from "./handBones";
import { sawn, stitched, takes, WORN, type Paper } from "./handParts";
import { clockwise, rimOf } from "./outline";
import type { Piece } from "./puppet";
import { fillPoints } from "@/art/king/cutting";
import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import { BLOOD, INK, RED, css, mix } from "@/game/palette";

/** Something that goes from one joint to the next. */
interface Tube {
  a: Joint;
  b: Joint;
  /** Which way it goes, seen flat; and then square to that. */
  d: Pt;
  n: Pt;
  long: number;
  way: V3;
}
function tubeOf(a: Joint, b: Joint): Tube {
  const [x, y] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
  const long = Math.hypot(x, y);
  const d: Pt = long > 0.5 ? [x / long, y / long] : [0, -1];
  return { a, b, d, n: [-d[1], d[0]], long, way: unit(minus(b.at, a.at)) };
}

/** On the round end of it, at `a` (way -1) or at `b` (way 1), `u` of the way across. */
function onCap({ a, b, d, n }: Tube, way: 1 | -1, u: number): Pt {
  const o = way > 0 ? b : a;
  // A little squarer than round.
  const q = o.r * way * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.5));
  return [o.at[0] + d[0] * q + n[0] * u * o.r, o.at[1] + d[1] * q + n[1] * u * o.r];
}
const CAP = 5;
/** Everything between two lines that go along it, from `u` to `v` of the way across. */
function lengthwise(t: Tube, u: number, v: number, more = 0): Pt[] {
  const { a, b, n } = t;
  // Folded paper is wider at the joint than it is in between.
  const waist = (k: number): Pt => {
    const r = ((a.r + b.r) / 2 - 1.8) * k;
    return [(a.at[0] + b.at[0]) / 2 + n[0] * r, (a.at[1] + b.at[1]) / 2 + n[1] * r];
  };
  // Closer together towards the edges, where it goes round.
  const ks = Array.from({ length: CAP + more + 1 }, (_, i) => Math.sin((lerp(u, v, i / (CAP + more)) * Math.PI) / 2));
  ks[0] = u;
  ks[ks.length - 1] = v;
  return [waist(u), ...ks.map((k) => onCap(t, 1, k)), waist(v), ...ks.reverse().map((k) => onCap(t, -1, k))];
}

/** The red on the end of it: one wedge, folded down the middle, and sawn along both sides as fine as a file. */
function nail(t: Tube, tip: Joint, seed: number): { all: Pt[]; under: Pt[] } | null {
  const { b } = t;
  const [x, y] = [tip.at[0] - b.at[0], tip.at[1] - b.at[1]];
  const far = Math.hypot(x, y);
  // Pointing at you, it is all behind the end of the finger.
  if (tip.r || far < b.r + 3) return null;
  const [c, k] = [x / far, y / far];
  const at = (u: number, v: number): Pt => [b.at[0] + c * u - k * v, b.at[1] + k * u + c * v];
  const [w, foot, end] = [b.r * 0.98, b.r * 0.3, at(far, 0)];
  const deep = 2.8 * Math.min(1, (far - b.r) / 14);
  const [left, right] = [sawn(at(foot, -w), end, 5, deep, seed), sawn(end, at(foot, w), 5, deep, seed + 5)];
  return { all: [at(0, -w), ...left, end, ...right, at(foot, w), at(0, w)], under: [at(0, 0), end, ...right, at(foot, w), at(0, w)] };
}

function bone(ctx: Ctx, t: Tube, s: Paper, o: { tip: boolean; bent: number; back: boolean }): void {
  const { a, b, d, n, long, way } = t;
  ctx.strokeStyle = css(mix(s.lo, INK, 0.55));
  ctx.lineWidth = 4;
  ctx.beginPath();
  // Only where it is folded does it throw a line on the one it comes out of.
  if (o.bent < 0.35) {
    for (const side of [-1, 1]) {
      ctx.moveTo(a.at[0] + n[0] * a.r * side, a.at[1] + n[1] * a.r * side);
      ctx.lineTo(b.at[0] + n[0] * b.r * side, b.at[1] + n[1] * b.r * side);
    }
    if (o.tip) {
      const k = Math.atan2(d[1], d[0]);
      ctx.moveTo(b.at[0] + n[0] * -b.r, b.at[1] + n[1] * -b.r);
      ctx.arc(b.at[0], b.at[1], b.r, k - Math.PI / 2, k + Math.PI / 2);
    }
  } else for (const [x, y] of lengthwise(t, -1, 1, 2)) ctx.lineTo(x, y);
  ctx.stroke();
  // The side nearest to you, and one on either side of that. The one away from the light is the whole of it, with the others laid over.
  const front = unit([-way[0] * way[2], -way[1] * way[2], 1 - way[2] * way[2]]);
  const lean = (k: number): V3 => unit([front[0] * 0.55 + n[0] * k, front[1] * 0.55 + n[1] * k, front[2] * 0.55]);
  fillPoints(ctx, lengthwise(t, -1, 1, 2), css(takes(s, lean(1))));
  fillPoints(ctx, lengthwise(t, -1, -0.3), css(takes(s, lean(-1))));
  fillPoints(ctx, lengthwise(t, -0.32, 0.44), css(takes(s, front)));
  // Worn only along the middle, where it is handled. The grain of it costs more to draw than all of the paper does.
  inkOver(ctx, "worn", WORN * 1.4);
  if (o.tip && long > 8) {
    // The end of it, cut to come to a blunt point.
    const at = (k: number, on: number): Pt => [b.at[0] + n[0] * b.r * k + d[0] * on, b.at[1] + n[1] * b.r * k + d[1] * on];
    const end = [-0.94, -0.6, -0.2, 0.2, 0.6, 0.94].map((u) => onCap(t, 1, u));
    fillPoints(ctx, [at(-0.3, -3), ...end, at(0.42, -3)], css(takes(s, unit([front[0] + d[0] * 0.9, front[1] + d[1] * 0.9, front[2]]))));
  }
  // The seam goes up one side of it.
  if (long > 16 && !o.back && !o.tip)
    stitched(
      ctx,
      [
        [a.at[0] + n[0] * a.r * 0.76, a.at[1] + n[1] * a.r * 0.76],
        [b.at[0] + n[0] * b.r * 0.74, b.at[1] + n[1] * b.r * 0.74],
      ],
      s
    );
}

/** All three, from the knuckle out. */
export function fingerPieces(f: Finger, i: number, s: Paper, back: boolean, at: DOMMatrix): Piece[] {
  let before: V3 | null = null;
  return [0, 1, 2].map((j): Piece => {
    const t = tubeOf(f[j], f[j + 1]);
    const tip = j === 2;
    const bent = before ? Math.acos(clamp(before[0] * t.way[0] + before[1] * t.way[1] + before[2] * t.way[2], -1, 1)) : 0;
    before = t.way;
    const red = tip ? nail(t, f[4], i * 7) : null;
    const skin = clockwise(lengthwise(t, -1, 1, 2));
    return {
      rim: red ? rimOf(skin, clockwise(red.all)) : rimOf(skin),
      pale: rimOf(skin),
      at,
      paint: (ctx) => {
        // It comes out from under the end of the finger.
        if (red) bite(ctx, red);
        bone(ctx, t, s, { tip, bent, back });
      },
    };
  });
}

function bite(ctx: Ctx, { all, under }: { all: Pt[]; under: Pt[] }): void {
  fillPoints(ctx, all, css(RED));
  fillPoints(ctx, under, css(mix(RED, BLOOD, 0.5)));
}
