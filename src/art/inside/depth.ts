import type { Ctx } from "@/art/paper/pen";
import { ink } from "@/art/paper/ink";
import { PLACES } from "@/art/scenery/places";
import { isDay } from "@/art/scenery/tones";
import { seen, type View } from "@/art/world/view";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Room } from "@/game/inside/room";
import { BONE, css, mix, type Theme } from "@/game/palette";
import { CELL } from "@/game/tuning";
import type { Faced } from "@/art/world/faced";

/**
 * Card gets darker the farther in it goes, so that what you see first is the shape of the open air. It goes in steps, because
 * it is in layers: the top one stops a little way in, and there is another under it. Anything narrow is only the top one.
 */

/** How many bodies in from the open each layer begins. */
const LAYERS = [4, 6, 9] as const;
/** How much darker each is than the one over it. Never as far as black: that belongs to the edges of the window. */
const STEPS = [0.27, 0.24, 0.16] as const;

/** The same, for the ground under everything. */
const UNDER = [0.42, 0.36, 0] as const;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A length of an edge, and what is marked along it, a little farther in. */
interface Run extends Box {
  line: Path2D;
  marks: Path2D;
}
/** One edge, all the way round, with the box that it is in; and the same in lengths, because it can be as tall as the room. */
interface Edge extends Box {
  line: Path2D;
  runs: Run[];
}
/** How many bodies there are to a length. */
const RUN = 8;
/** One layer: all of it, for filling in, and every edge that it has. */
interface Layer {
  all: Path2D;
  /** And what of that is the ground under everything, which gets darker sooner. */
  low: Path2D;
  edges: Edge[];
}
/** Everything there is to darken in a room. */
interface Depths {
  layers: Layer[];
  /** Corrugated card only shows its waves where it was cut. All the rest of it, from this far in, is the flat of a sheet. */
  flat: Path2D | null;
}
/** Worked out once for each room. */
const made = new WeakMap<Room, Depths>();
/** Any less of one than this, in bodies, and it would only look like a door. */
const LEAST = 5;

/** How far each body's width of card is from the open air, in the picture of the room. Of a folded one, only what is there on both sides. */
function depths(map: readonly string[], folded = false): number[][] {
  const deepest: number = LAYERS[LAYERS.length - 1];
  const far = map.map((row) => [...row].map((c, i) => (c === "#" && (!folded || row[row.length - 1 - i] === "#") ? deepest : 0)));
  for (let pass = 1; pass < deepest; pass++)
    for (const [j, row] of far.entries())
      for (const [i, d] of row.entries()) {
        if (d <= pass) continue;
        const near = [-1, 0, 1].some((dj) => [-1, 0, 1].some((di) => far[j + dj]?.[i + di] === pass - 1));
        if (near) row[i] = pass;
      }
  return far;
}

/**
 * And whatever runs out of the bottom of the picture is deep, however little of it there is to see: how far down from the open each
 * body of it is, for as long as it is too thin for any of the layers.
 */
function floors(map: readonly string[]): number[][] {
  const high = map.length;
  const out = map.map((row) => [...row].map(() => 0));
  for (let i = 0; i < map[0].length; i++) {
    let top = high;
    while (top > 0 && map[top - 1][i] === "#") top--;
    if (high - top > LAYERS[0]) continue;
    for (let j = top; j < high; j++) out[j][i] = j - top;
  }
  return out;
}

/** How the edge of a layer has come away, for each thing it can be: how far out from where it would be, this far along the room. */
const TORN: Record<Faced, (q: number) => number> = {
  card: (q) => wander(q / 34) * 5 + wander(q / 9) * 2,
  flutes: (q) => wander(q / 60) * 7 + wander(q / 17) * 2,
  cloth: (q) => wander(q / 90) * 6,
  graph: (q) => wander(q / 200) * 1.6,
  wet: (q) => Math.sin((q / 240) * TAU) * 7 + wander(q / 26) * 6,
  manila: (q) => wander(q / 120) * 3,
};

/** Round and round the bodies that are at least this far in, always with the dark on the right hand. */
function edges(far: readonly number[][], from: number, kind: Faced): Edge[] {
  const [high, wide] = [far.length, far[0].length];
  // Off the edge of the picture there is only more of the same.
  const dark = (i: number, j: number) => far[Math.max(0, Math.min(high - 1, j))][Math.max(0, Math.min(wide - 1, i))] >= from;
  const next = new Map<string, [number, number, number, number][]>();
  const add = (i0: number, j0: number, i1: number, j1: number) => {
    const k = `${i0},${j0}`;
    next.set(k, [...(next.get(k) ?? []), [i0, j0, i1, j1]]);
  };
  for (let j = -2; j < high + 2; j++)
    for (let i = -2; i < wide + 2; i++) {
      if (!dark(i, j)) continue;
      const last = { u: j === -2, d: j === high + 1, l: i === -2, r: i === wide + 1 };
      if (last.u || !dark(i, j - 1)) add(i, j, i + 1, j);
      if (last.r || !dark(i + 1, j)) add(i + 1, j, i + 1, j + 1);
      if (last.d || !dark(i, j + 1)) add(i + 1, j + 1, i, j + 1);
      if (last.l || !dark(i - 1, j)) add(i, j + 1, i, j);
    }
  const all: Edge[] = [];
  for (const first of next.values())
    while (first.length) {
      const round = [first.pop()!];
      for (;;) {
        const [i0, j0, i1, j1] = round[round.length - 1];
        const ways = next.get(`${i1},${j1}`);
        if (!ways?.length) break;
        // Where two corners touch, keep to the one you are on.
        const turn = ways.findIndex(([, , a, b]) => (i1 - i0) * (b - j1) - (j1 - j0) * (a - i1) > 0);
        round.push(...ways.splice(Math.max(0, turn), 1));
      }
      all.push(edge(round, kind));
    }
  return all;
}

function layer(far: readonly number[][], from: number, kind: Faced, low: readonly number[][] | null): Layer {
  const kept = edges(far, from, kind).filter((e) => Math.min(e.w, e.h) >= LEAST * CELL);
  const under = low ? edges(low, LAYERS.indexOf(from as (typeof LAYERS)[number]) + 1, kind).filter((e) => e.w >= LEAST * CELL) : [];
  const [all, ground] = [new Path2D(), new Path2D()];
  for (const e of kept) all.addPath(e.line);
  for (const e of under) ground.addPath(e.line);
  return { all, low: ground, edges: [...kept, ...under] };
}

function edge(round: readonly (readonly [number, number, number, number])[], kind: Faced): Edge {
  const line = new Path2D();
  const runs: Run[] = [];
  const torn = TORN[kind];
  const fine = 4;
  for (const [n, [i0, j0, i1, j1]] of round.entries()) {
    if (n % RUN === 0) runs.push({ ...boxOf(round.slice(n, n + RUN)), line: new Path2D(), marks: new Path2D() });
    const { line: length, marks } = runs[runs.length - 1];
    const [dx, dy] = [i1 - i0, j1 - j0];
    /** Along it, and in from it. Which is the same for both of the pieces that meet at a corner. */
    const at = (u: number, inward: number): [number, number] => {
      const [x, y] = [(i0 + dx * u) * CELL, (j0 + dy * u) * CELL];
      const [ex, ey] = [torn(y + 900), torn(x + 300)];
      return [x + ex - dy * inward, y + ey + dx * inward];
    };
    for (let k = 0; k < fine; k++) line.lineTo(...at(k / fine, 0));
    for (let k = n % RUN ? 1 : 0; k <= fine; k++) length.lineTo(...at(k / fine, 0));
    const run = (u0: number, u1: number, inward: number) => {
      marks.moveTo(...at(u0, inward));
      marks.lineTo(...at(u1, inward));
    };
    if (kind === "cloth") for (const u of [0.05, 0.55]) run(u, u + 0.3, 10);
    else if (kind === "graph") for (let k = 0; k < 5; k++) line2(marks, at(k / 5, 0), at(k / 5, k ? 6 : 12));
    else if (kind === "wet") for (let k = 0; k < fine; k++) run(k / fine, (k + 1) / fine, 9);
    else if (kind === "manila") for (const inward of [6, 12]) run(0, 1, inward);
  }
  line.closePath();
  return { ...boxOf(round), line, runs };
}

function boxOf(round: readonly (readonly [number, number, number, number])[]): Box {
  const [xs, ys] = [round.flatMap((s) => [s[0] * CELL, s[2] * CELL]), round.flatMap((s) => [s[1] * CELL, s[3] * CELL])];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

function line2(p: Path2D, a: readonly [number, number], b: readonly [number, number]): void {
  p.moveTo(...a);
  p.lineTo(...b);
}

/** The flat of a sheet of it, printed once and then used all over: it is most of the window, and that is a lot to print twice. */
const sheets = new WeakMap<Theme, CanvasPattern>();
function sheet(ctx: Ctx, th: Theme): CanvasPattern {
  let it = sheets.get(th);
  if (!it) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const q = c.getContext("2d")!;
    q.rect(0, 0, 512, 512);
    ink(q, mix(th.slab, th.wall, 0.5), 0.4);
    sheets.set(th, (it = ctx.createPattern(c, "repeat")!));
  }
  return it;
}

export function deepen(ctx: Ctx, th: Theme, room: Room, v: View): void {
  const { facing } = PLACES.get(th)!;
  let it = made.get(room);
  if (!it) {
    const far = depths(room.plan.map, room.plan.folded);
    const low = floors(room.plan.map);
    const kind = (facing as Faced | undefined) ?? "card";
    let flat: Path2D | null = null;
    if (kind === "flutes") for (const e of edges(far, 2, kind)) (flat ??= new Path2D()).addPath(e.line);
    made.set(room, (it = { layers: LAYERS.map((from, i) => layer(far, from, kind, i < 2 ? low : null)), flat }));
  }
  const day = isDay(th);
  const pale = mix(th.slab, day ? BONE : th.haze, 0.42);
  ctx.save();
  ctx.lineJoin = "round";
  if (it.flat) {
    ctx.fillStyle = sheet(ctx, th);
    ctx.fill(it.flat, "evenodd");
  }
  for (const [i, { all, low, edges }] of it.layers.entries()) {
    const near = (e: Box) => seen(v, e.x - 20, e.y - 20, e.w + 40, e.h + 40);
    const shown = edges.filter(near).flatMap((e) => e.runs.filter(near));
    ctx.fillStyle = `rgb(0 0 0 / ${STEPS[i] * (day ? 0.5 : 1)})`;
    ctx.fill(all, "evenodd");
    ctx.fillStyle = `rgb(0 0 0 / ${UNDER[i] * (day ? 0.5 : 1)})`;
    ctx.fill(low, "evenodd");
    for (const e of shown) {
      // The one over it is as thick as this.
      ctx.strokeStyle = `rgb(0 0 0 / ${day ? 0.12 : 0.3})`;
      ctx.lineWidth = 9;
      ctx.translate(3, 5);
      ctx.stroke(e.line);
      ctx.translate(-3, -5);
      ctx.strokeStyle = css(pale, 0.62 - i * 0.17);
      ctx.lineWidth = 2.6;
      ctx.stroke(e.line);
      ctx.strokeStyle = css(pale, 0.42 - i * 0.12);
      ctx.lineWidth = 2;
      ctx.stroke(e.marks);
    }
  }
  ctx.restore();
}
