import { inkPattern } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { NETS, cross, dot, fold, middle, sub, turned, unit, type SolidKind, type V3 } from "@/game/court/nets";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";
import { along, type Solid } from "@/game/court/solids";
import { wander } from "@/engine/noise";
import { lane } from "@/art/world/warnings";

/** What he folds when he has done with animals: true flat patterns, turned about their own creases, and looked at from a little above and to the right. */

type P2 = [number, number];
/** How far to one side and up the page a thing goes for being farther away, and how quickly it gets smaller. */
const ACROSS = 0.3;
const UP = 0.4;
const FAR = 900;
/** Straight into the page, by that reckoning. */
const INTO = unit([-ACROSS, UP, 1]);
/** Up, to the left, and on our side of things. */
const LIGHT = unit([-0.5, -0.82, -0.2]);

export const project = ([x, y, z]: V3): P2 => {
  const k = FAR / (FAR + z);
  return [(x + z * ACROSS) * k, (y - z * UP) * k];
};

/** What each fight makes them of: ground steel, then dark glass, then something blacker than that. Lit, shaded, and the edge of it. */
export interface Stuff {
  lit: RGB;
  body: RGB;
  dark: RGB;
  rim: RGB;
}
const STEEL: Stuff = { lit: [146, 152, 172], body: [66, 69, 90], dark: [28, 27, 42], rim: [190, 195, 212] };
const GLASS: Stuff = { lit: [112, 130, 164], body: [46, 54, 80], dark: [18, 19, 34], rim: [160, 182, 214] };
const OBSIDIAN: Stuff = { lit: [112, 112, 142], body: [38, 36, 54], dark: [10, 9, 16], rim: [186, 182, 208] };
export const stuff = (g: Game): Stuff => (g.fight < 4 ? STEEL : g.fight < 5 ? GLASS : OBSIDIAN);

export function facet({ lit, body, dark }: Stuff, out: V3): RGB {
  const k = dot(out, LIGHT);
  return k > 0 ? mix(body, lit, k ** 1.3) : mix(body, dark, Math.min(1, -k * 1.5));
}

/** How the whole of it is lying, once every crease is where it is: standing on what it stands on, and leaning. */
function pose(s: Solid, alpha: number): V3[][] {
  const net = NETS[s.kind];
  const bend = s.bends.reduce((a, b) => a + b, 0) / s.bends.length;
  const shut = clamp(1 - Math.abs(bend - net.shut) / Math.min(net.shut, Math.PI - net.shut));
  const flying = s.mode === "flicked" || s.mode === "undone" || s.mode === "leaving";
  const upright = net.stand.turn * shut * shut * (3 - 2 * shut);
  const core = net.core.map((v) => v * shut) as unknown as V3;
  const roll = lerp(s.pRoll, s.roll, alpha);
  // A top is never quite upright, and goes round about that as well.
  const nod = s.kind === "gem" && !flying ? shut * (0.1 + 0.05 * Math.sin(s.t * 2)) : 0;
  const nodding: V3 = [Math.cos(s.spin * 0.23), 0, Math.sin(s.spin * 0.23)];
  const all = fold(net, s.bends).map((face) =>
    face.map((p) => {
      let q = sub(p, core);
      if (upright) q = turned(q, net.stand.axis, upright);
      if (s.spin) q = turned(q, [0, 1, 0], s.spin);
      if (nod) q = turned(q, nodding, nod);
      if (s.tip) q = turned(q, [1, 0, 0], s.tip);
      return roll ? turned(q, [0, 0, 1], roll) : q;
    })
  );
  if (flying) return all;
  // Whatever is lowest is what it is resting on.
  const low = Math.max(...all.flat().map((p) => p[1]));
  const shift = s.kind === "cube" ? along(roll, net.side / 2) : 0;
  return all.map((face) => face.map(([x, y, z]): V3 => [x * (1 + s.sq * 0.4) + shift, (y - low) * (1 - s.sq * 0.7), z]));
}

/** Where the red is, on something shut and standing: the edges that come at you, and never the ones you might land on. */
const BITES: Record<SolidKind, (mid: V3, tall: number, slope: number) => number> = {
  // Nothing along the top of it, whichever side the top is by now.
  cube: ([, y], tall) => clamp((y + tall * 0.86) / (tall * 0.3)),
  // Up the three edges to the point.
  pyramid: (_, __, slope) => clamp((slope - 0.35) * 6),
  // Round its waist.
  gem: ([, y], tall, slope) => (Math.abs(y + tall / 2) < tall * 0.17 && slope < 0.4 ? 1 : 0),
};

/** Saw teeth from a to b, standing out this way from it. */
export function teeth(ctx: Ctx, a: V3, b: V3, out: V3, size: number, seed: number): void {
  const [p, q] = [project(a), project(b)];
  if (size < 0.6 || Math.hypot(p[0] - q[0], p[1] - q[1]) < 6) return;
  const n = Math.max(2, Math.round(Math.hypot(...sub(a, b)) / 10.5));
  const on = (u: number, h = 0): P2 => project([0, 1, 2].map((i) => lerp(a[i], b[i], u) + out[i] * h) as unknown as V3);
  ctx.moveTo(...p);
  for (let i = 0; i < n; i++) {
    // Leaning the way a saw's do, and none of them quite the same.
    ctx.lineTo(...on((i + 0.72) / n, size * (0.85 + 0.3 * wander(seed * 3.7 + i * 1.9))));
    ctx.lineTo(...on((i + 1) / n));
  }
}

export const trace = (ctx: Ctx | Path2D, pts: readonly P2[]): void => {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

export function solids(ctx: Ctx, g: Game, alpha: number): void {
  for (const s of g.solids.all) thread(ctx, g, s);
  for (const s of g.solids.all) solid(ctx, g, s, alpha);
}

/** Where any of them is about to go. Under everybody. */
export function soon(ctx: Ctx, g: Game): void {
  for (const s of g.solids.all) {
    if (s.mode !== "telling") continue;
    const { side, tall } = NETS[s.kind];
    const up = s.kind === "pyramid" ? 0 : s.kind === "cube" ? side / 2 : tall / 2;
    lane(ctx, g, { pts: s.path.map(([x, y]): P2 => [x, y - up]), w: s.kind === "cube" ? side + 8 : 74 }, s.tell, s.tell >= 0.62);
  }
}

/** There being no floor, he has put up a thread for them. It gives where they are. */
function thread(ctx: Ctx, g: Game, s: Solid): void {
  if (s.mode === "flicked" || s.mode === "undone" || s.mode === "leaving" || s.mode === "open" || s.mode === "falling open") return;
  const [x0, x1] = s.kind === "pyramid" ? [s.x - 96, s.x + 96] : [g.solids.track.x0 - 26, g.solids.track.x1 + 26];
  const { y } = g.solids.track;
  const on = s.kind === "pyramid" && s.y < y - 8 ? Math.sin(s.t * 60) * 5 * Math.exp(-s.t * 5) : Math.max(3, s.y - y + 3);
  const come = s.mode === "flat" ? clamp(s.t / 0.2) : 1;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(lerp(s.x, x0, come), y + 1);
  ctx.quadraticCurveTo(lerp(s.x, x0, 0.35 * come), y + on, s.x, y + on);
  ctx.quadraticCurveTo(lerp(s.x, x1, 0.35 * come), y + on, lerp(s.x, x1, come), y + 1);
  ctx.strokeStyle = css(INK, 0.5);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = css(g.backdrop.theme.text, 0.5);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = css(g.backdrop.theme.text, 0.7);
  ctx.beginPath();
  for (const x of [x0, x1]) if (come >= 1) ctx.rect(x - 3.5, y - 3, 7, 8);
  ctx.fill();
}

export interface Face {
  at: V3[];
  on: P2[];
  /** Are we looking at the outside of it? */
  outer: boolean;
  color: RGB;
  depth: number;
}

/** Every side of something, the farthest first, and what colour each is in this light: `stock` outside, `inside` in. */
export function sides(all: readonly V3[][], stock: Stuff, inside: RGB): Face[] {
  return all
    .map((at): Face => {
      const n = unit(cross(sub(at[1], at[0]), sub(at[2], at[0])));
      const outer = dot(n, INTO) > 0;
      // Whichever side of it is towards us.
      const out: V3 = outer ? [-n[0], -n[1], -n[2]] : n;
      const k = dot(out, LIGHT);
      const color = outer ? facet(stock, out) : k > 0 ? mix(inside, BONE, k * 0.16) : mix(inside, INK, Math.min(0.6, -k));
      return { at, on: at.map(project), outer, color, depth: dot(middle(at), INTO) };
    })
    .sort((a, b) => b.depth - a.depth);
}

/** Paler on the inside, and paler still once it has nothing more to do with him. */
export const lining = (g: Game, stock: Stuff, calm: number): RGB =>
  mix(mix(stock.body, g.backdrop.theme.slab, 0.45), mix(g.backdrop.theme.slab, BONE, 0.12), calm);

function solid(ctx: Ctx, g: Game, s: Solid, alpha: number): void {
  const { theme: th } = g.backdrop;
  const stock = stuff(g);
  const faces = sides(pose(s, alpha), stock, lining(g, stock, s.calm));
  if (s.flash > 0) for (const f of faces) f.color = BONE;
  const all = new Path2D();
  for (const f of faces) trace(all, f.on);

  ctx.save();
  ctx.translate(lerp(s.px, s.x, alpha), lerp(s.py, s.y, alpha));
  if (s.tell > 0.3) ctx.translate(Math.sin(g.time * 90) * s.tell * 1.4, 0);
  ctx.lineJoin = "round";
  shadow(ctx, all);
  ctx.strokeStyle = css(mix(th.field, th.wall, 0.6));
  ctx.lineWidth = 7;
  ctx.stroke(all);
  edges(ctx, s, faces, false);
  const amber = warmth(g, s);
  for (const f of faces) paint(ctx, stock, f, s.flash > 0, amber);
  edges(ctx, s, faces, true);
  grain(ctx, all);
  if (s.calm > 0.5) marks(ctx, g, s, faces, all);
  ctx.restore();
}

/** How unevenly the ink took, all over it at once. */
export function grain(ctx: Ctx, all: Path2D): void {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.4;
  ctx.fillStyle = inkPattern(ctx, "worn");
  ctx.fill(all);
  ctx.globalAlpha = a;
}

export function shadow(ctx: Ctx, all: Path2D): void {
  ctx.translate(9, 14);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill(all);
  ctx.translate(-9, -14);
}

/** One side of it. The outside has been polished, and there is a window in it somewhere that isn't in the room. */
export function paint(ctx: Ctx, stock: Stuff, { on, outer, color }: Pick<Face, "on" | "outer" | "color">, hot = false, amber = 0): void {
  ctx.beginPath();
  trace(ctx, on);
  ctx.fillStyle = css(color);
  ctx.fill();
  if (outer && !hot) {
    const at = (a: number, b: number, u: number): P2 => [lerp(on[a][0], on[b][0], u), lerp(on[a][1], on[b][1], u)];
    const last = on.length - 1;
    ctx.beginPath();
    trace(ctx, [
      at(0, 1, 0.52),
      at(0, 1, 0.74),
      at(last, last - 1, on.length > 3 ? 0.4 : 0.2),
      at(last, last - 1, on.length > 3 ? 0.18 : 0.04),
    ]);
    ctx.fillStyle = css(stock.rim, 0.13);
    ctx.fill();
  }
  ctx.beginPath();
  trace(ctx, on);
  ctx.strokeStyle = css(outer ? mix(color, stock.rim, 0.62) : mix(color, BONE, 0.3));
  ctx.lineWidth = outer ? 1.7 : 1.3;
  ctx.stroke();
  if (amber <= 0) return;
  ctx.strokeStyle = css(AMBER, amber);
  ctx.lineWidth = 3.4;
  ctx.stroke();
}

/** The red, on the far side of it or on the near one. It comes out as the thing shuts, and goes in again as soon as that is over. */
function edges(ctx: Ctx, s: Solid, faces: readonly Face[], near: boolean): void {
  const net = NETS[s.kind];
  const away = s.mode === "leaving" || s.mode === "flicked" || s.mode === "undone";
  const out = away ? 0 : clamp((Math.min(...s.bends) / net.shut - 0.55) / 0.45) * (1 - s.calm);
  if (out <= 0) return;
  const tall = net.tall || net.side;
  const core = middle(faces.flatMap((f) => f.at));
  ctx.beginPath();
  for (const f of faces)
    f.at.forEach((a, i) => {
      const b = f.at[(i + 1) % f.at.length];
      const mid = middle([a, b]);
      // Every edge belongs to two faces, one each way round. Once is enough.
      if (a[0] + a[1] * 0.01 + a[2] * 0.1 > b[0] + b[1] * 0.01 + b[2] * 0.1) return;
      const way = sub(mid, core);
      if (dot(way, INTO) < 0 !== near) return;
      let much = BITES[s.kind](mid, tall, Math.abs(a[1] - b[1]) / net.side);
      if (s.kind === "cube" && way[0] * s.way < 0) much *= 0.6;
      if (much > 0) teeth(ctx, a, b, unit(way), 12 * out * much * (1 + 0.25 * s.tell), Math.round(mid[0] + mid[2]) * 0.1);
    });
  ctx.fillStyle = css(s.flash > 0 ? BONE : RED);
  ctx.fill();
  ctx.strokeStyle = css(BLOOD);
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Amber down every line it is about to be folded along, and all round it, for as long as there is any of that to do. */
function warmth(g: Game, s: Solid): number {
  if (s.mode !== "flat" && s.mode !== "folding") return 0;
  const done = clamp(s.bends.reduce((a, b) => a + b, 0) / s.bends.length / NETS[s.kind].shut);
  return (1 - done) * (0.75 + 0.25 * Math.sin(g.time * 22));
}

/** All he left in it: where the creases were. And the bright line of anything you can stand on, along the near side. */
function marks(ctx: Ctx, g: Game, s: Solid, faces: readonly Face[], all: Path2D): void {
  ctx.strokeStyle = css(INK, 0.35 * s.calm);
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.6;
  ctx.stroke(all);
  ctx.setLineDash([]);
  if (s.mode !== "open") return;
  const near = faces
    .flatMap((f) => f.at.map((a, i) => [a, f.at[(i + 1) % f.at.length]] as const))
    .filter(([a, b]) => Math.abs(a[2] - b[2]) < 1);
  ctx.beginPath();
  for (const [a, b] of near) {
    // Only an edge with nothing of it in front.
    const [x, z] = [(a[0] + b[0]) / 2, a[2]];
    if (near.some(([c, d]) => c[2] < z - 1 && Math.min(c[0], d[0]) < x && Math.max(c[0], d[0]) > x)) continue;
    ctx.moveTo(...project(a));
    ctx.lineTo(...project(b));
  }
  ctx.strokeStyle = css(g.backdrop.theme.edge);
  ctx.lineWidth = 3.4;
  ctx.stroke();
}
