/**
 * BLOT. Somebody dropped ink on a page and folded it, and this is what was there when it was opened. What you see is cut
 * out of that page: the ink, black and still wet, with a line where each tide of it stopped; as much of the paper as whoever
 * had the knife happened to leave; and red, which was dropped on last and has run out over the edge. Half of it is worked
 * out, and the other half is that half again.
 */

import { ROUND, outwards, running, type Print } from "./blotShapes";
import { CREAM } from "./materials";
import { NOWHERE, clockwise, rimOf, through, type Knot, type Rim } from "./outline";
import { card, loose, puppetOutline, stand, together, type Piece } from "./puppet";
import { stillPuppet } from "./still";
import { streak } from "./trim";
import { fillPoints, tracePoints } from "@/art/king/cutting";
import { tape } from "@/art/king/fastenings";
import { boil } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import { hash, wander } from "@/engine/noise";
import type { BlotPose, BlotsPose } from "@/game/inside/bosses/poses";
import { AMBER, BLOOD, BONE, RED, css, hex, mix, type RGB, type Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The ink where it is thin, and where it stood. */
const THIN = hex("#69749c");
const THICK = hex("#0c0d17");
/** And from behind, where it has only soaked through. */
const SOAKED = hex("#7d849d");
const DEEP = hex("#343a50");
/** How little of the paper was left round it, and how much; and how far apart the snips are. */
const BORDER = [3.5, 14] as const;
const SNIP = 4;
/** How far each half goes when they are pulled apart. */
const PULL = 74;
/** Where it tears across, when it is done for. */
const TEARS = [-400, -34, 32, 400];
/** A red point, where it stands. */
interface Stands {
  /** How far round the edge. */
  at: number;
  x: number;
  y: number;
  a: number;
  long: number;
  wide: number;
}
/** Everything about one half of it, at this moment. */
interface Half {
  q: Print;
  /** The edge of the ink. */
  pts: readonly Pt[];
  red: readonly Stands[];
  paper: readonly Pt[];
}

/** The ink itself, never quite still. */
function wet({ half }: Print, time: number, stirred: number): Pt[] {
  const seed = boil(time);
  return half.map(([x, y], i): Pt => {
    const end = Math.min(1, i / 6, (ROUND - 1 - i) / 6);
    const o = (wander(i * 0.42 + seed) * 1.2 + wander(i * 0.11 + time * 1.9) * 8 * stirred) * end;
    const [nx, ny] = outwards(half, i, 1);
    return [Math.max(0, x + nx * o), y + ny * o];
  });
}

/** Between two of them. */
function on(pts: readonly Pt[], at: number): Pt {
  const i = Math.min(ROUND - 2, Math.floor(at));
  const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]];
  return [lerp(ax, bx, at - i), lerp(ay, by, at - i)];
}

function inked(pts: readonly Pt[], x: number, y: number): boolean {
  if (x < 0) return true;
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [[ax, ay], [bx, by]] = [pts[i], pts[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

/** Straight out of the edge from wherever it is now, and no farther than there is room for. */
function standing(pts: readonly Pt[], { thorns }: Print): Stands[] {
  return thorns.flatMap(([at, lean, want, wide]): Stands[] => {
    if (want < 3) return [];
    const [x, y] = on(pts, at);
    // Between the ways that two places on the edge face, so that it turns and never jumps.
    const [p, q] = [outwards(pts, Math.floor(at), 6), outwards(pts, Math.floor(at) + 1, 6)];
    const a = Math.atan2(lerp(p[1], q[1], at % 1), lerp(p[0], q[0], at % 1)) + lean;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const all = want + 11 * Math.min(1, want / 14);
    let long = 5;
    while (long < all + 6 && !inked(pts, x + c * long, y + s * long)) long += 1.5;
    const room = Math.min(all, long - 6);
    return room > 4 ? [{ at, x, y, a, long: room, wide: wide * Math.min(1, 0.35 + (0.65 * room) / all) }] : [];
  });
}

/**
 * Snipped out a little way off, in short straight cuts: wide here, and there hardly anything. Where something red comes out
 * there is next to none, and it ends long before the point does.
 */
function snipped(pts: readonly Pt[], red: readonly Stands[], apart: number): Pt[] {
  const [top, foot] = [pts[0], pts[pts.length - 1]];
  const [thin, wide] = BORDER;
  const out: Pt[] = [[0, top[1] - thin - 4]];
  for (let i = SNIP; i < pts.length - 2; i += SNIP) {
    const [x, y] = pts[i];
    const clear = red.reduce((k, q) => Math.min(k, clamp((Math.hypot(x - q.x, y - q.y) - q.wide * 0.4) / 16)), 1);
    const o = lerp(1.5, lerp(thin, wide, 0.5 + 0.72 * wander(i * 0.19 + 3)), clear);
    const [nx, ny] = outwards(pts, i);
    const [u, v]: Pt = [Math.max(0, x + nx * o), y + ny * o];
    // Not into the ink on the far side of a gap: that is cut straight across.
    if (pts.some(([a, b]) => Math.hypot(a - u, b - v) < o * 0.72)) continue;
    out.push([u, v]);
  }
  out.push([0, foot[1] + thin + 4]);
  // Folded and not cut, the two halves are one.
  if (apart <= 0) out.push([-0.6, foot[1] + thin + 4], [-0.6, top[1] - thin - 4]);
  return clockwise(out);
}

const along = ({ x, y, a }: Stands, u: number, v: number): Pt => [
  x + Math.cos(a) * u - Math.sin(a) * v,
  y + Math.sin(a) * u + Math.cos(a) * v,
];
/** Out of the ink, narrower at once, and then a long way to a point. */
const thorn = (q: Stands): Pt[] => {
  const w = q.wide / 2;
  return clockwise([
    along(q, -5, -w * 0.7),
    along(q, 1, -w),
    along(q, q.long * 0.36, -w * 0.62),
    along(q, q.long, 0),
    along(q, q.long * 0.36, w * 0.62),
    along(q, 1, w),
    along(q, -5, w * 0.7),
  ]);
};

function halfOf(p: BlotPose, time: number): Half {
  const stirred = Math.sin(clamp(p.morph) * Math.PI) * (p.from === p.to ? 0 : 1) + p.hurt * 0.8;
  const q = running(p.from, p.to, clamp(p.morph));
  const pts = wet(q, time, stirred);
  const red = standing(pts, q);
  return { q, pts, red, paper: snipped(pts, red, p.apart) };
}

/** Only what is between two heights of it. */
function strip(pts: readonly Pt[], from: number, to: number): Pt[] {
  const keep = (q: readonly Pt[], line: number, way: number): Pt[] =>
    q.flatMap((p, i): Pt[] => {
      const n = q[(i + 1) % q.length];
      const [a, b] = [(p[1] - line) * way, (n[1] - line) * way];
      const across: Pt[] = a > 0 === b > 0 ? [] : [[p[0] + ((n[0] - p[0]) * a) / (a - b), line]];
      return a > 0 ? [p, ...across] : across;
    });
  return keep(keep(pts, from, 1), to, -1);
}

function pieces(p: BlotPose, time: number): Piece[] {
  const h = halfOf(p, time);
  const gap = p.apart * PULL;
  const out: Piece[] = [];
  const whole = p.gone <= 0;
  if (p.apart > 0.01 && whole) out.push(strings(h.pts, gap, p.apart));
  // Pressed, or torn across as well as down the fold.
  const cuts = whole ? [[-400, 400]] : [0, 1, 2].map((i) => [TEARS[i], TEARS[i + 1]]);
  cuts.forEach(([from, to], i) => {
    const here = (y: number) => y >= from && y < to;
    const part = { ...h, red: h.red.filter((q) => here(q.y)) };
    const paper = whole ? h.paper : strip(h.paper, from, to);
    const edge = rimOf(paper);
    const rim = rimOf(paper, ...part.red.map(thorn));
    for (const way of p.half ? [p.half] : [-1, 1]) {
      const at = new DOMMatrix([way, 0, 0, 1, way * gap, 0]);
      out.push({
        rim,
        at: whole ? at : loose(p, at, i + (way > 0 ? 1 : 3), way * (120 + i * 26), -170 + i * 70),
        paint: (ctx, light) => half(ctx, p, part, edge, light),
        red: (ctx) => part.red.forEach((q) => spill(ctx, q)),
      });
    }
  });
  return out;
}

/** One half of the page. */
function half(ctx: Ctx, p: BlotPose, h: Half, edge: Rim, light: Pt): void {
  const back = p.side === "back";
  const { pts, q } = h;
  const shape = new Path2D();
  tracePoints(shape, [...pts, [-2, pts[pts.length - 1][1]], [-2, pts[0][1]]]);
  card(ctx, edge, CREAM, light, {
    color: mix(CREAM.base, BONE, back ? 0.35 : 0.8),
    deep: 5,
    wear: back ? 0.4 : 0.16,
    bevel: 1.5,
    on: () => {
      if (!back) feathered(ctx, h);
      printed(ctx, shape, h, back);
      if (p.gone > 0) eye(ctx, p, q);
      // Where it was folded.
      ctx.fillStyle = css(back ? CREAM.lo : BONE, back ? 0.8 : 0.34);
      ctx.fillRect(0, -200, 1.1, 400);
      if (back) for (const y of [-46, 54]) tape(ctx, 0, y, 0.03, 62, 19, y);
    },
  });
}

/** It ran a little way into the paper wherever the paper would have it, in lines as thin as hairs. */
function feathered(ctx: Ctx, { pts }: Half): void {
  ctx.beginPath();
  for (let i = 5; i < ROUND - 5; i++) {
    // More of them in some places than in others.
    if (hash(i) < 0.62 - 0.3 * wander(i * 0.11)) continue;
    const [x, y] = pts[i];
    const [nx, ny] = outwards(pts, i, 2);
    const long = 2 + hash(i + 300) ** 2 * 10;
    const lean = (hash(i + 700) - 0.5) * 6;
    ctx.moveTo(x - ny * 1.2 - nx, y + nx * 1.2 - ny);
    ctx.lineTo(x + nx * long - ny * lean, y + ny * long + nx * lean);
    ctx.lineTo(x + ny * 1.2 - nx, y - nx * 1.2 - ny);
  }
  ctx.fillStyle = css(THICK);
  ctx.fill();
}

/** Black, and wet; and where each tide of it stopped, there is a line. */
function printed(ctx: Ctx, shape: Path2D, { q, pts }: Half, back: boolean): void {
  const { gaps, shine } = q;
  if (back) {
    soaked(ctx, shape);
    for (const [i, g] of gaps.entries()) if (i) gapIn(ctx, g, mix(CREAM.base, BONE, 0.35), i);
    return;
  }
  ctx.fillStyle = css(THICK);
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.lineJoin = "round";
  tide(ctx, pts, 20, 2.6, css(mix(THICK, THIN, 0.5)));
  tide(ctx, pts, 8, 1.4, css(THIN));
  inkOverAll(ctx, "bare", 0.1);
  ctx.restore();
  for (const [i, g] of gaps.entries()) if (i) gapIn(ctx, g, BONE, i);
  wetLight(ctx, pts, shine);
}
/** From behind it has come through, and gone on spreading: darkest where most of it stood, and paler by a step each time that it stopped. */
function soaked(ctx: Ctx, shape: Path2D): void {
  ctx.save();
  ctx.lineJoin = "round";
  const paper = mix(CREAM.base, BONE, 0.35);
  for (const [wide, k] of [
    [20, 0.34],
    [9, 0.72],
  ]) {
    ctx.strokeStyle = css(mix(paper, SOAKED, k));
    ctx.lineWidth = wide;
    ctx.stroke(shape);
  }
  ctx.fillStyle = css(DEEP);
  ctx.fill(shape);
  ctx.clip(shape);
  for (const [wide, k] of [
    [38, 0.36],
    [15, 0.8],
  ]) {
    ctx.strokeStyle = css(mix(DEEP, SOAKED, k));
    ctx.lineWidth = wide;
    ctx.stroke(shape);
  }
  inkOverAll(ctx, "bare", 0.2);
  ctx.restore();
}
/** A line as far in as this from the edge, wherever there is ink as deep as that. */
function tide(ctx: Ctx, pts: readonly Pt[], deep: number, wide: number, color: string): void {
  ctx.beginPath();
  let down = false;
  for (let i = 1; i < pts.length - 1; i += 2) {
    const [nx, ny] = outwards(pts, i, 3);
    const o = deep + wander(i * 0.17 + deep) * 1.6;
    const [x, y] = [pts[i][0] - nx * o, pts[i][1] - ny * o];
    const room = x > -0.5 && !pts.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < (o * 0.93) ** 2);
    if (room && down) ctx.lineTo(x, y);
    else if (room) ctx.moveTo(x, y);
    down = room;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = wide;
  ctx.stroke();
}
function inkOverAll(ctx: Ctx, kind: "bare" | "worn", alpha: number): void {
  ctx.beginPath();
  ctx.rect(0, -160, 170, 320);
  inkOver(ctx, kind, alpha);
}

/** One long hard light along the edge, where it is still standing up off the paper, and a short one after it. */
function wetLight(ctx: Ctx, pts: readonly Pt[], [from, to]: Print["shine"]): void {
  const n = 7;
  const inside = Array.from({ length: n + 1 }, (_, i): Pt => {
    const at = clamp(lerp(from, to, i / n), 0, ROUND - 1.01);
    const [x, y] = on(pts, at);
    const [nx, ny] = outwards(pts, at, 5);
    return [x - nx * 13, y - ny * 13];
  });
  streak(ctx, inside.slice(0, 6), 5.2, 0.92);
  streak(ctx, inside.slice(6), 5, 0.92);
}

/** Paper that it never reached. */
function gapPath(ctx: Ctx, [x, y, w, h, lean, square]: Print["gaps"][number], seed: number): void {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  ctx.beginPath();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    const [u, v] = [Math.cos(a), Math.sin(a)];
    const box = 1 / Math.max(Math.abs(u), Math.abs(v));
    const q = (1 + (box - 1) * square) * (1 + wander(seed * 5 + i * 0.7) * 0.09 * (1 - square * 0.6));
    ctx.lineTo(x + u * w * q * c - v * h * q * s, y + u * w * q * s + v * h * q * c);
  }
  ctx.closePath();
}

function gapIn(ctx: Ctx, g: Print["gaps"][number], color: RGB, seed: number): void {
  if (g[2] < 0.6 || g[3] < 0.6) return;
  gapPath(ctx, g, seed);
  ctx.fillStyle = css(color);
  ctx.fill();
}

/** Both of them do what the other does, so it looks inwards when it is looking at you. */
function eye(ctx: Ctx, p: BlotPose, { gaps: [g] }: Print): void {
  const [x, y, w, h, lean, square] = g;
  const open = p.hurt > 0.45 ? 0.1 : clamp(p.open, 0.08, 1.2);
  const lit = mix(BONE, AMBER, clamp(p.wind * 1.4 - 0.2) * 0.85);
  // The more it is you, the more it is only a mark; and those look about by moving.
  const [dx, dy] = [-Math.abs(p.lookX) * 6 * square, p.lookY * 7 * square];
  const white: Print["gaps"][number] = [x + dx, y + dy, w * (1.12 - 0.12 * open), h * open, lean, square];
  gapPath(ctx, white, 1);
  ctx.strokeStyle = css(THICK);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = css(lit);
  ctx.fill();
  const r = Math.min(w, h) * (0.55 - 0.12 * p.wind) * clamp(1 - square * 1.6);
  if (open < 0.25 || r < 0.5) return;
  ctx.save();
  ctx.clip();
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
  ctx.fillStyle = css(THICK, 0.3);
  ctx.fill();
  ctx.restore();
}

/** Red, that was dropped on last, and has run out over the ink and the paper and everything. */
function spill(ctx: Ctx, q: Stands): void {
  const w = q.wide / 2;
  fillPoints(ctx, thorn(q), css(RED));
  // Folded down the middle of it, and the under side in its own shade.
  const under: Pt[] = [along(q, -4, 0), along(q, q.long, 0), along(q, q.long * 0.36, w * 0.62), along(q, 1, w), along(q, -5, w * 0.7)];
  fillPoints(ctx, under, css(mix(RED, BLOOD, 0.5)));
}

/** Ink doesn't want to let go of itself. */
function strings(pts: readonly Pt[], gap: number, apart: number): Piece {
  const [top, foot] = [pts[0][1], pts[pts.length - 1][1]];
  const n = 4;
  const rings: Pt[][] = [];
  for (let i = 0; i < n; i++) {
    const y = top + (foot - top) * ((i + 0.6) / n);
    const thin = Math.max(0, (1.05 - apart * (0.8 + (i % 3) * 0.16)) * (6 + (i % 2) * 4));
    if (thin < 0.6) continue;
    const sag = 7 + apart * 10 + i * 2;
    const end = gap + 4;
    // Hanging, and thinnest in the middle.
    const side = (way: number): Pt[] =>
      Array.from({ length: 11 }, (_, j): Pt => {
        const u = (j / 10) * 2 - 1;
        return [u * end, y + sag * (1 - u * u) + way * thin * (0.45 + 1.05 * u * u)];
      });
    rings.push(clockwise([...side(-1), ...side(1).reverse()]));
  }
  const rim = rimOf(...rings);
  return {
    rim,
    at: new DOMMatrix(),
    paint: (ctx) => {
      ctx.strokeStyle = css(mix(CREAM.base, BONE, 0.5));
      ctx.lineWidth = 5;
      ctx.stroke(rim.path);
      ctx.fillStyle = css(THICK);
      ctx.fill(rim.path);
    },
  };
}

/** Where it has been, when it has its head down: a neck, and shoulders, and the rest of it still coming. Head first, and as it goes to the right. */
const BEHIND: readonly Knot[] = [
  [-10, -30],
  [-46, -50],
  [-86, -92],
  [-134, -112],
  [-186, -100],
  [-232, -72],
  [-300, -62],
  [-392, -66, 1],
  [-318, -46],
  [-286, -30],
  [-342, -20],
  [-478, -14, 1],
  [-350, -4],
  [-272, 6],
  [-262, 24],
  [-316, 36],
  [-404, 44, 1],
  [-310, 50],
  [-238, 48],
  [-222, 62],
  [-212, 80, 1],
  [-196, 60],
  [-150, 48],
  [-112, 60],
  [-84, 80, 1],
  [-74, 50],
  [-14, 34],
];
/** How far it has to have come for there to be all of that. */
const COMING = 330;

/** Which it is, or is on the way out of being. */
const shapeOf = (p: BlotPose): BlotPose["to"] => (p.morph >= 1 ? p.to : p.from);

/** None of it is what hurts, and there is never any of it before there has been time to leave it. */
function trailing(ctx: Ctx, p: BlotPose, time: number): void {
  if (shapeOf(p) !== "stag" || p.wind > 0 || p.gone > 0) return;
  const way = Math.sign(p.tilt);
  const much =
    clamp((Math.abs(p.tilt) - 1.1) / 0.3) * (p.morph < 1 ? clamp(1 - p.morph * 4) : 1) * clamp((way > 0 ? p.x - 110 : 890 - p.x) / COMING);
  if (much < 0.08) return;
  const back = p.side === "back";
  const ink = back ? DEEP : THICK;
  const pts = through(
    BEHIND.map(([x, y, hard], i): Knot => [x * much, y * (0.5 + 0.5 * much) + wander(i * 3.1 + time * 9) * 5 * clamp(-x / 200), hard]),
    1.6,
    boil(time)
  );
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(way, 1);
  ctx.lineJoin = "round";
  const all = new Path2D();
  tracePoints(all, pts);
  // And some of it that didn't keep up.
  for (const [x, y, r] of [
    [-424, -64, 5],
    [-432, 14, 9],
    [-368, 22, 5],
  ]) {
    all.moveTo(x * much + r, y);
    all.ellipse(x * much, y, r * 1.5, r * 0.8, 0, 0, TAU);
  }
  ctx.strokeStyle = css(mix(CREAM.base, BONE, back ? 0.35 : 0.8));
  ctx.lineWidth = 9;
  ctx.stroke(all);
  ctx.fillStyle = css(ink);
  ctx.fill(all);
  ctx.clip(all);
  // The tides of it, and the light along its back.
  for (const [dx, dy, k] of [
    [-10, 15, 0.9],
    [-24, 34, 0.5],
  ]) {
    ctx.strokeStyle = css(mix(ink, THIN, k));
    ctx.lineWidth = 2;
    ctx.translate(dx, dy);
    ctx.stroke(all);
    ctx.translate(-dx, -dy);
  }
  if (!back) {
    const top: Pt[] = [
      [-66, -58],
      [-94, -82],
      [-134, -96],
      [-176, -89],
      [-208, -72],
    ].map(([x, y]) => [x * much, y * (0.5 + 0.5 * much)]);
    streak(ctx, top, 5.2, 0.92);
  }
  ctx.restore();
}

export function blot(ctx: Ctx, p: BlotPose, time: number, th: Theme): void {
  trailing(ctx, p, time);
  // Whichever way it is going, it is the same both ways round.
  const still = { ...p, face: 1 };
  const eyes: Piece[] =
    p.gone > 0
      ? []
      : (p.half ? [p.half] : [-1, 1]).map((way) => ({
          rim: NOWHERE,
          at: new DOMMatrix([way, 0, 0, 1, way * p.apart * PULL, 0]),
          paint: (c: Ctx) => eye(c, p, running(p.from, p.to, clamp(p.morph))),
        }));
  const resting = p.morph <= 0 ? p.from : p.morph >= 1 ? p.to : `${p.from}/${p.to}/${p.morph}`;
  stillPuppet(ctx, still, th, {
    key: ["blot", resting, boil(time), p.side === "back", p.apart.toFixed(3), p.half ?? 0].join("/"),
    make: () => pieces(still, time),
    over: eyes,
  });
}

/** Both of them: the one in front, and the same thing behind, the other way about. */
export function blots(p: BlotsPose): BlotPose[] {
  const k = p.size ?? 1;
  return (p.pack ?? [{ x: p.x, y: p.y, half: undefined }]).flatMap((q): BlotPose[] => {
    const one = { ...p, x: q.x, y: q.y, half: q.half, sx: p.sx * k, sy: p.sy * k, side: "front" as const };
    return [one, { ...one, x: SIZE - q.x, half: q.half && (q.half > 0 ? -1 : 1), tilt: -p.tilt, side: "back" }];
  });
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function blotOutline(ctx: Ctx, p: BlotPose, th: Theme): void {
  const still = { ...p, face: 1 };
  const all = pieces(still, 0);
  ctx.save();
  // As the two of them pass one another at the fold, it is the one on your side that has to be seen.
  if (shapeOf(p) === "stag") ctx.globalAlpha *= 0.12 + 0.88 * clamp((Math.abs(p.x - SIZE / 2) - 40) / 150);
  // It is ink, so a little of it has come through; and it matters more than anything else where this one is.
  if (p.gone < 0.5) {
    ctx.save();
    stand(ctx, still);
    ctx.fillStyle = css(THICK, 0.3);
    ctx.fill(together(all));
    ctx.restore();
  }
  puppetOutline(ctx, still, th, all);
  ctx.restore();
}
