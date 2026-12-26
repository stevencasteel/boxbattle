/**
 * BLOT. Somebody dropped ink on a page and folded it, and this is what was there when it was opened. What you see is cut
 * out of that page: the ink, darkest where it dried last, and a border of the paper all round it. Half of it is worked out,
 * and the other half is that half again.
 */

import { ROUND, running, type Print, type Spine } from "./blotShapes";
import { CREAM } from "./materials";
import { clockwise } from "./outline";
import { card, loose, puppet, puppetOutline, type Piece } from "./puppet";
import { tracePoints } from "@/art/king/cutting";
import { tape } from "@/art/king/fastenings";
import { boil } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { BlotPose } from "@/game/inside/bosses/poses";
import { AMBER, BLOOD, BONE, INK, RED, css, hex, mix, type RGB, type Theme } from "@/game/palette";

/** The ink where it is thin, and where it stood. */
const THIN = hex("#4d5676");
const THICK = hex("#0d0e18");
/** How much paper was left round it, and how far apart the snips are. */
const BORDER = 10;
const SNIP = 4;
/** How far each half goes when they are pulled apart. */
const PULL = 74;
/** Where it tears across, when it is done for. */
const TEARS = [-400, -34, 32, 400];

/** The ink itself, never quite still. */
function wet({ half }: Print, time: number, stirred: number): Pt[] {
  const seed = boil(time);
  return half.map(([x, y], i): Pt => {
    const end = Math.min(1, i / 6, (ROUND - 1 - i) / 6);
    const o = (wander(i * 0.42 + seed) * 1.1 + wander(i * 0.11 + time * 1.9) * (1.2 + 7 * stirred)) * end;
    const [p, q] = [half[Math.max(0, i - 1)], half[Math.min(ROUND - 1, i + 1)]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [Math.max(0, x + ((q[1] - p[1]) / d) * o), y - ((q[0] - p[0]) / d) * o];
  });
}

/** Snipped out a little way off, in short straight cuts, and out round each of its points. */
function snipped(pts: readonly Pt[], spines: Print["spines"], apart: number): Path2D {
  const [top, foot] = [pts[0], pts[pts.length - 1]];
  const points = spines.map((q) => ({ q, at: standsAt(pts, q) }));
  const out: Pt[] = [[0, top[1] - BORDER]];
  for (let i = 1; i < pts.length - 1; i++) {
    const here = points.find(({ at }) => at === i);
    if (here) {
      const [x, y, a, long, wide] = here.q;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const w = wide / 2;
      for (const [u, v] of [
        [2, -w - 7],
        [long * 0.55, -w * 0.45 - 6],
        [long + 10, 0],
        [long * 0.55, w * 0.45 + 6],
        [2, w + 7],
      ])
        out.push([Math.max(0, x + c * u - s * v), y + s * u + c * v]);
      continue;
    }
    if (i % SNIP || points.some(({ q, at }) => at > 0 && Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1]) < q[4] / 2 + 7)) continue;
    const [p, q] = [pts[Math.max(0, i - SNIP)], pts[Math.min(pts.length - 1, i + SNIP)]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const o = BORDER + wander(i * 1.7) * 1.8;
    out.push([Math.max(0, pts[i][0] + ((q[1] - p[1]) / d) * o), pts[i][1] - ((q[0] - p[0]) / d) * o]);
  }
  out.push([0, foot[1] + BORDER]);
  // Folded and not cut, the two halves are one.
  if (apart <= 0) out.push([-0.6, foot[1] + BORDER], [-0.6, top[1] - BORDER]);
  const path = new Path2D();
  tracePoints(path, clockwise(out));
  return path;
}

/** Which point of the outline one of its red ones stands on; or none, if there is ink on the other side of it as well. */
function standsAt(pts: readonly Pt[], [x, y, a, long]: Spine): number {
  if (long < 5) return -1;
  const [tx, ty] = [x + Math.cos(a) * long, y + Math.sin(a) * long];
  let best = 0;
  let near = Infinity;
  let tip = Infinity;
  pts.forEach(([u, v], i) => {
    const d = Math.hypot(u - x, v - y);
    if (d < near) [near, best] = [d, i];
    tip = Math.min(tip, Math.hypot(u - tx, v - ty));
  });
  return tip < long * 0.75 ? -1 : best;
}

/** On the outline, as near as it can be to where it was. */
function onEdge(pts: readonly Pt[], [x, y, a, long, wide]: Spine): Spine {
  const far = ([u, v]: Pt) => Math.hypot(u - x, v - y);
  const [u, v] = pts.reduce((best, q) => (far(q) < far(best) ? q : best));
  return [u, v, a, long, wide];
}

/** Only what is between two heights of it. */
function strip(pts: readonly Pt[], from: number, to: number): Path2D {
  const path = new Path2D();
  const keep = (q: readonly Pt[], line: number, way: number): Pt[] =>
    q.flatMap((p, i): Pt[] => {
      const n = q[(i + 1) % q.length];
      const [a, b] = [(p[1] - line) * way, (n[1] - line) * way];
      const across: Pt[] = a > 0 === b > 0 ? [] : [[p[0] + ((n[0] - p[0]) * a) / (a - b), line]];
      return a > 0 ? [p, ...across] : across;
    });
  tracePoints(path, clockwise(keep(keep(pts, from, 1), to, -1)));
  return path;
}

function pieces(p: BlotPose, time: number): Piece[] {
  const stirred = Math.sin(clamp(p.morph) * Math.PI) * (p.from === p.to ? 0 : 1) + p.hurt * 0.8;
  const q = running(p.from, p.to, clamp(p.morph));
  const pts = wet(q, time, stirred);
  // While it runs, its points go where the ink goes.
  const spines = p.morph > 0 && p.morph < 1 ? q.spines.map((s) => onEdge(pts, s)) : q.spines;
  const paper = snipped(pts, spines, p.apart);
  const gap = p.apart * PULL;
  const out: Piece[] = [];
  if (p.apart > 0.01 && p.gone <= 0) out.push(strings(pts, gap, p.apart));
  for (const way of [-1, 1]) {
    const at = new DOMMatrix([way, 0, 0, 1, way * gap, 0]);
    if (p.gone <= 0) {
      out.push({ rim: paper, at, paint: (ctx, light) => half(ctx, p, { ...q, spines }, pts, paper, way, light) });
      continue;
    }
    for (let i = 0; i < 3; i++) {
      const rim = strip(outlined(pts), TEARS[i], TEARS[i + 1]);
      out.push({
        rim,
        at: loose(p, at, i + (way > 0 ? 1 : 3), way * (120 + i * 26), -170 + i * 70),
        paint: (ctx, light) => half(ctx, p, { ...q, spines }, pts, rim, way, light),
      });
    }
  }
  return out;
}

/** The ink and its border, roughly: for when it is in pieces. */
const outlined = (pts: readonly Pt[]): Pt[] =>
  pts.map(([x, y], i): Pt => {
    const [a, b] = [pts[Math.max(0, i - 3)], pts[Math.min(pts.length - 1, i + 3)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [Math.max(0, x + ((b[1] - a[1]) / d) * 8), y - ((b[0] - a[0]) / d) * 8];
  });

/** One half of the page. */
function half(ctx: Ctx, p: BlotPose, q: Print, pts: readonly Pt[], rim: Path2D, way: number, light: Pt): void {
  const back = p.side === "back";
  const shape = new Path2D();
  tracePoints(shape, [...pts, [-2, pts[pts.length - 1][1]], [-2, pts[0][1]]]);
  card(ctx, rim, CREAM, light, {
    color: mix(CREAM.base, BONE, 0.75),
    deep: 5,
    wear: 0.22,
    bevel: 1.6,
    on: () => {
      // It soaked into the paper a little farther than it looks.
      ctx.strokeStyle = css(THIN, 0.32);
      ctx.lineWidth = 7;
      ctx.lineJoin = "round";
      ctx.stroke(shape);
      printed(ctx, shape, q, back);
      for (const [x, y, a, long, wide] of q.spines) if (long > 5) spine(ctx, x, y, a, long, wide);
      eye(ctx, p, q);
      // One half of the page is turned a little from the light.
      if (way > 0) {
        ctx.beginPath();
        ctx.rect(-10, -300, 400, 600);
        ctx.fillStyle = css(INK, 0.12);
        ctx.fill();
      }
      ctx.fillStyle = css(way > 0 ? INK : BONE, way > 0 ? 0.5 : 0.35);
      ctx.fillRect(0, -200, 1.5, 400);
      if (back) for (const y of [-52, 58]) tape(ctx, 0, y, 0.04, 56, 18, y);
    },
  });
}

/** Ink dries from the middle, and what was in it is left at the edge. */
function printed(ctx: Ctx, shape: Path2D, { gaps }: Print, back: boolean): void {
  ctx.save();
  ctx.clip(shape);
  ctx.beginPath();
  ctx.rect(-300, -300, 600, 600);
  ink(ctx, back ? mix(THIN, BONE, 0.16) : THIN, 0);
  inkOver(ctx, "worn", 0.5);
  // Where it pooled: the same few places on both sides, because it is one print.
  for (const [i, [x, y, w, h]] of gaps.entries()) {
    ctx.beginPath();
    pool(ctx, x * 0.7 + 14 + i * 6, y * 0.72 - 12 + i * 9, 24 + w + i * 5, 17 + h, i);
    // And a line where each of them stopped.
    ctx.fillStyle = i % 2 ? css(BONE, 0.11) : css(THICK, 0.4);
    ctx.fill();
    ctx.strokeStyle = css(THICK, 0.4);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.lineJoin = "round";
  for (const [w, a] of [
    [30, 0.5],
    [12, 0.6],
    [4.5, 1],
  ]) {
    ctx.strokeStyle = css(THICK, back ? a * 0.6 : a);
    ctx.lineWidth = w;
    ctx.stroke(shape);
  }
  ctx.beginPath();
  ctx.rect(-300, -300, 600, 600);
  inkOver(ctx, "bare", 0.16);
  // Down the fold, where most of it was.
  ctx.fillStyle = css(THICK, 0.5);
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) ctx.lineTo(7 + wander(i * 0.8) * 5, -200 + i * 20);
  ctx.lineTo(-4, 200);
  ctx.lineTo(-4, -200);
  ctx.fill();
  ctx.restore();
  for (const [i, g] of gaps.entries()) if (i) gapIn(ctx, g, BONE, i);
}

function pool(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * TAU;
    const q = 1 + wander(seed * 7 + Math.cos(a) * 2 + 20) * 0.34 + wander(seed * 3 + Math.sin(a) * 2 + 50) * 0.3;
    ctx.lineTo(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q);
  }
  ctx.closePath();
}

/** Paper that it never reached. */
function gapPath(ctx: Ctx, [x, y, w, h, lean, square]: Print["gaps"][number], seed: number): void {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  ctx.beginPath();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    const [u, v] = [Math.cos(a), Math.sin(a)];
    const box = 1 / Math.max(Math.abs(u), Math.abs(v));
    const q = (1 + (box - 1) * square) * (1 + wander(seed * 5 + i * 0.7) * 0.09);
    ctx.lineTo(x + u * w * q * c - v * h * q * s, y + u * w * q * s + v * h * q * c);
  }
  ctx.closePath();
}

function gapIn(ctx: Ctx, g: Print["gaps"][number], color: RGB, seed: number): void {
  if (g[2] < 0.6 || g[3] < 0.6) return;
  gapPath(ctx, g, seed);
  ctx.strokeStyle = css(THICK, 0.85);
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.fillStyle = css(color);
  ctx.fill();
}

/** Both of them do what the other does, so it looks inwards when it is looking at you. */
function eye(ctx: Ctx, p: BlotPose, { gaps: [g] }: Print): void {
  const [x, y, w, h, lean, square] = g;
  const open = p.hurt > 0.45 ? 0.1 : clamp(p.open, 0.08, 1.2);
  const white: Print["gaps"][number] = [x, y, w * (1.12 - 0.12 * open), h * open, lean, square];
  gapIn(ctx, white, mix(BONE, AMBER, clamp(p.wind * 1.4 - 0.2) * 0.85), 1);
  if (open < 0.25) return;
  ctx.save();
  gapPath(ctx, white, 1);
  ctx.clip();
  const r = Math.min(w, h) * (0.52 - 0.12 * p.wind);
  const [u, v] = [x - (0.12 + 0.34 * Math.abs(p.lookX)) * (w - r * 0.6), y + p.lookY * (h * open - r * 0.7) * 0.8];
  disc(ctx, u, v, r);
  ctx.fillStyle = css(THICK);
  ctx.fill();
  disc(ctx, u - r * 0.3, v - r * 0.36, r * 0.24);
  ctx.fillStyle = css(BONE);
  ctx.fill();
  // Heavy over the top, as if the ink were still coming down.
  ctx.beginPath();
  ctx.rect(x - w * 2, y - h * 3, w * 4, h * (3 - 0.62 * open));
  ctx.fillStyle = css(THICK, 0.25);
  ctx.fill();
  ctx.restore();
}

/** Red ink, that was dropped on the same page. */
function spine(ctx: Ctx, x: number, y: number, a: number, long: number, wide: number): void {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (u: number, v: number): [number, number] => [x + c * u - s * v, y + s * u + c * v];
  const w = wide / 2;
  for (const way of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(...at(-7, 0));
    ctx.quadraticCurveTo(...at(-7, way * w), ...at(0, way * w));
    ctx.quadraticCurveTo(...at(long * 0.4, way * w * 0.62), ...at(long + 4, 0));
    ctx.closePath();
    ctx.fillStyle = css(way > 0 ? mix(RED, BLOOD, 0.4) : RED);
    ctx.fill();
  }
}

/** Ink doesn't want to let go of itself. */
function strings(pts: readonly Pt[], gap: number, apart: number): Piece {
  const [top, foot] = [pts[0][1], pts[pts.length - 1][1]];
  const rim = new Path2D();
  const n = 4;
  for (let i = 0; i < n; i++) {
    const y = top + (foot - top) * ((i + 0.6) / n);
    const thin = Math.max(0, (1.05 - apart * (0.8 + (i % 3) * 0.16)) * (6 + (i % 2) * 4));
    if (thin < 0.6) continue;
    const sag = 14 + apart * 20 + i * 4;
    const end = gap + 4;
    rim.moveTo(-end, y - thin * 1.5);
    rim.quadraticCurveTo(0, y + sag - thin * 0.1, end, y - thin * 1.5);
    rim.lineTo(end, y + thin * 1.5);
    rim.quadraticCurveTo(0, y + sag + thin * 0.9, -end, y + thin * 1.5);
    rim.closePath();
  }
  return {
    rim,
    at: new DOMMatrix(),
    paint: (ctx) => {
      ctx.strokeStyle = css(mix(CREAM.base, BONE, 0.5));
      ctx.lineWidth = 6;
      ctx.stroke(rim);
      ctx.fillStyle = css(mix(THICK, THIN, 0.3));
      ctx.fill(rim);
    },
  };
}

export function blot(ctx: Ctx, p: BlotPose, time: number, th: Theme): void {
  // Whichever way it is going, it is the same both ways round.
  const still = { ...p, face: 1 };
  const eyes: Piece[] =
    p.hurt > 0.02 && p.gone <= 0
      ? [-1, 1].map((way) => ({
          rim: new Path2D(),
          at: new DOMMatrix([way, 0, 0, 1, way * p.apart * PULL, 0]),
          paint: (c: Ctx) => eye(c, p, running(p.from, p.to, clamp(p.morph))),
        }))
      : [];
  puppet(ctx, still, th, pieces(still, time), eyes);
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function blotOutline(ctx: Ctx, p: BlotPose, th: Theme): void {
  const still = { ...p, face: 1 };
  puppetOutline(ctx, still, th, pieces(still, 0), 260 + 500 * p.gone);
}
