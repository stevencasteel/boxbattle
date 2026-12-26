/** Where something would be cut out, if it were on this side of the page: a dashed knife line, and nothing in it. */

import type { Ctx, Pt } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import { AMBER, BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";

/** Along the line, and then not; no two the same, because they were done by hand. */
const DASHES = [11, 6, 8, 7, 13, 6, 7, 8];
const WIDE = 2.4;
const FAINT = 0.5;

/** Either a path, or something that draws one. */
export type Trace = Path2D | ((ctx: Ctx) => void);

/** What it is ruled in: bone, or ink where the page is pale. */
const ruled = (th: Theme): RGB => (th.edge === INK ? mix(INK, th.slab, 0.25) : BONE);

export function cutline(ctx: Ctx, trace: Trace, th: Theme, color: RGB = ruled(th), alpha = FAINT): void {
  ctx.save();
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = WIDE;
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  ctx.setLineDash(DASHES);
  if (trace instanceof Path2D) ctx.stroke(trace);
  else {
    ctx.beginPath();
    trace(ctx);
    ctx.stroke();
  }
  ctx.restore();
}

/** How close together two pieces have to be before nobody would cut between them, and the shortest cut worth making. */
const NARROW = 5;
const SHORT = 10;
/** How far apart the places are that it is looked at. */
const STEP = 4;

/** One piece of something: where it has been put, and its outsides, each about its own (0, 0). */
export interface Outside {
  rings: readonly (readonly Pt[])[];
  at: DOMMatrix;
}

/** Everything there is to know about one ring: its corners where they are, and the box that it is in. */
interface Loop {
  pts: Pt[];
  hole: boolean;
  piece: number;
  box: [number, number, number, number];
}

/**
 * The same, for something made of several pieces that overlap: only the outside of all of them together. It is walked round
 * and nothing is rubbed out. Every dash belongs to a place on its own piece, so that they go where the piece goes, and don't
 * creep along it. The nearer it is to hurting (`wind`), the more it is amber, and the harder it was drawn.
 */
export function cutlineRound(ctx: Ctx, pieces: readonly Outside[], th: Theme, wind = 0): void {
  const loops = pieces.flatMap(({ rings, at: m }, piece) => {
    const flipped = m.a * m.d - m.b * m.c < 0;
    return rings.map((ring): Loop => {
      const pts = ring.map(([x, y]): Pt => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      if (flipped) pts.reverse();
      const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
      return { pts, piece, hole: turns(pts) < 0, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    });
  });
  ctx.save();
  ctx.beginPath();
  for (const l of loops) walk(ctx, l, loops);
  ctx.strokeStyle = css(mix(ruled(th), AMBER, 0.8 * wind), lerp(FAINT, 0.95, wind));
  ctx.lineWidth = WIDE * (1 + wind * 0.8);
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

/** More than nothing if it goes round clockwise. */
function turns(pts: readonly Pt[]): number {
  let area = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return area;
}

function within({ pts, box: [x0, y0, x1, y1] }: Loop, x: number, y: number): boolean {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [[ax, ay], [bx, by]] = [pts[i], pts[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

/** How far apart two edges can be and still be the same one. */
const SAME = 1.5;
/**
 * Is there anything of the others here? A hole is only a hole in its own piece. Where two of them have the same edge, it is
 * the first of them that is cut: `nx, ny` is straight out of this one.
 */
function covered(loops: readonly Loop[], me: Loop, x: number, y: number, nx: number, ny: number): boolean {
  let way = -SAME;
  for (const l of loops) {
    if (l === me) {
      way = SAME;
      continue;
    }
    if (l.hole || (me.hole && l.piece === me.piece)) continue;
    const [u, v] = [x + nx * way, y + ny * way];
    if (within(l, u, v) && !holed(loops, l, u, v)) return true;
  }
  return false;
}
const holed = (loops: readonly Loop[], { piece }: Loop, x: number, y: number): boolean =>
  loops.some((l) => l.hole && l.piece === piece && within(l, x, y));

/** Once round one of them, with a dash wherever one is due and nothing is in the way. */
function walk(ctx: Ctx, me: Loop, loops: readonly Loop[]): void {
  const { pts } = me;
  const n = pts.length;
  // Every place on it that could be cut, and how far round that is.
  const free: { x: number; y: number; far: number }[][] = [];
  let run: { x: number; y: number; far: number }[] = [];
  let far = 0;
  const look = (x: number, y: number, nx: number, ny: number) => {
    if (covered(loops, me, x, y, nx, ny) || covered(loops, me, x + nx * NARROW, y + ny * NARROW, 0, 0)) {
      if (run.length) free.push(run);
      run = [];
    } else run.push({ x, y, far });
  };
  for (let i = 0; i < n; i++) {
    const [[ax, ay], [bx, by]] = [pts[i], pts[(i + 1) % n]];
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 0.01) continue;
    const k = Math.max(1, Math.round(d / STEP));
    for (let j = 0; j < k; j++) {
      look(ax + ((bx - ax) * j) / k, ay + ((by - ay) * j) / k, (by - ay) / d, (ax - bx) / d);
      far += d / k;
    }
  }
  if (run.length) free.push(run);
  for (const f of free) if (f[f.length - 1].far - f[0].far >= SHORT || free.length === 1) dashes(ctx, f);
}

const ROUND = DASHES.reduce((a, b) => a + b, 0);
/** Which dash that is, and whether it is one or the space after it. */
function due(far: number): boolean {
  let u = far % ROUND;
  let i = 0;
  while (u >= DASHES[i]) u -= DASHES[i++];
  return i % 2 === 0;
}

function dashes(ctx: Ctx, run: readonly { x: number; y: number; far: number }[]): void {
  let down = false;
  run.forEach(({ x, y, far }, i) => {
    const next = run[i + 1];
    // Dashes begin and end between the places looked at.
    const parts = next ? 3 : 1;
    for (let j = 0; j < parts; j++) {
      const u = j / parts;
      const [px, py] = next ? [x + (next.x - x) * u, y + (next.y - y) * u] : [x, y];
      const on = due(far + (next ? (next.far - far) * u : 0));
      if (on && down) ctx.lineTo(px, py);
      else if (on) ctx.moveTo(px, py);
      down = on;
    }
  });
}
