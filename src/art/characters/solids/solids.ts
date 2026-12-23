import type { Ctx } from "@/art/paper/pen";
import { lane } from "@/art/world/warnings";
import { clamp, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { dot, fold, middle, sub, turned, unit, type V3 } from "@/game/court/solids/nets";
import { middleOf } from "@/game/court/solids/roller";
import { LOCK, type Mode, type Solid } from "@/game/court/solids/solid";
import { SOLIDS } from "@/game/court/solids/solids";
import type { Game } from "@/game/game";
import { BLOOD, BONE, INK, RED, css, mix } from "@/game/palette";
import { INTO, grain, lining, paint, project, shadow, sides, stuff, trace, type Face, type P2 } from "./facets";
import { LOOKS } from "./looks";
import { nextOne } from "./nextOne";

/** What he folds when he has done with animals: true flat patterns, turned about their own creases. */

/** In the air, one way or the other, and not resting on anything. */
const FLYING: ReadonlySet<Mode> = new Set<Mode>(["flicked", "undone", "leaving"]);

/** How the whole of it is lying, once every crease is where it is: standing on what it stands on, and leaning. */
function pose(s: Solid, alpha: number): V3[][] {
  const { net } = SOLIDS[s.kind];
  const bend = s.bends.reduce((a, b) => a + b, 0) / s.bends.length;
  const shut = clamp(1 - Math.abs(bend - net.shut) / Math.min(net.shut, Math.PI - net.shut));
  const flying = FLYING.has(s.mode);
  const core = net.core.map((v) => v * shut) as unknown as V3;
  const roll = lerp(s.pRoll, s.roll, alpha);
  const over: V3 = [-Math.sin(s.heading), 0, Math.cos(s.heading)];
  const all = fold(net, s.bends).map((face) =>
    face.map((p) => {
      let q = sub(p, core);
      if (s.spin) q = turned(q, [0, 1, 0], s.spin);
      if (s.tip) q = turned(q, [1, 0, 0], s.tip);
      return roll ? turned(q, over, roll) : q;
    })
  );
  if (flying) return all;
  // Whatever is lowest is what it is resting on.
  const low = Math.max(...all.flat().map((p) => p[1]));
  const on = roll ? middleOf(net, { roll, heading: s.heading }) : { x: 0, z: 0 };
  const away = on.z + lerp(s.pz, s.z, alpha);
  return all.map((face) => face.map(([x, y, z]): V3 => [x * (1 + s.sq * 0.4) + on.x, (y - low) * (1 - s.sq * 0.7), z + away]));
}

const between = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/** Saw teeth from a to b, standing out this way from it. */
function teeth(ctx: Ctx, a: V3, b: V3, out: V3, size: number, seed: number): void {
  const [p, q] = [project(a), project(b)];
  if (size < 0.6 || Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return;
  const n = Math.max(1, Math.round(Math.hypot(...sub(a, b)) / 10.5));
  const on = (u: number, h = 0): P2 => project(sub(between(a, b, u), [-out[0] * h, -out[1] * h, -out[2] * h]));
  ctx.moveTo(...p);
  for (let i = 0; i < n; i++) {
    // Leaning the way a saw's do, and none of them quite the same.
    ctx.lineTo(...on((i + 0.72) / n, size * (0.85 + 0.3 * wander(seed * 3.7 + i * 1.9))));
    ctx.lineTo(...on((i + 1) / n));
  }
}

export function solids(ctx: Ctx, g: Game, alpha: number): void {
  for (const s of g.solids.all) thread(ctx, g, s);
  const { looking } = g.solids.hypercube;
  if (looking !== null) bareThread(ctx, g, looking);
  for (const s of g.solids.all) nextOne(ctx, g, s);
  for (const s of g.solids.all) solid(ctx, g, s, alpha);
}

/** Where any of them is about to go. Under everybody. */
export function solidLanes(ctx: Ctx, g: Game): void {
  for (const s of g.solids.all) {
    if (s.mode !== "telling") continue;
    const { up, wide } = LOOKS[s.kind].lane;
    lane(ctx, g, { pts: s.path.map(([x, y]): P2 => [x, y - up]), w: wide }, s.tell, s.tell >= LOCK);
  }
}

/** There being no floor, he has put up a thread for them. It gives where they are. */
function thread(ctx: Ctx, g: Game, s: Solid): void {
  if (FLYING.has(s.mode) || s.mode === "open" || s.mode === "falling open") return;
  const { web } = LOOKS[s.kind];
  const [x0, x1] = web ? [s.x - web, s.x + web] : [g.solids.track.x0 - 26, g.solids.track.x1 + 26];
  const { y } = g.solids.track;
  // It twangs when something leaves it.
  const dip = s.y < y - 8 ? Math.sin(s.t * 60) * 5 * Math.exp(-s.t * 5) : Math.max(3, s.y - y + 3);
  const come = s.mode === "flat" ? clamp(s.t / 0.2) : 1;
  string(ctx, g, [x0, s.x, x1], dip, come);
}

/** One with nothing on it. */
function bareThread(ctx: Ctx, g: Game, t: number): void {
  const { x0, x1 } = g.solids.track;
  string(ctx, g, [x0 - 26, (x0 + x1) / 2, x1 + 26], Math.sin(t * 40) * 18 * Math.exp(-t * 2.2), clamp(t / 0.2));
}

/** From one end to the other, `dip` lower at `x`, and this much of it out so far. */
function string(ctx: Ctx, g: Game, [x0, x, x1]: readonly [number, number, number], dip: number, come: number): void {
  const { y } = g.solids.track;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(lerp(x, x0, come), y + 1);
  ctx.quadraticCurveTo(lerp(x, x0, 0.35 * come), y + dip, x, y + dip);
  ctx.quadraticCurveTo(lerp(x, x1, 0.35 * come), y + dip, lerp(x, x1, come), y + 1);
  ctx.strokeStyle = css(INK, 0.5);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = css(g.backdrop.theme.text, 0.5);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = css(g.backdrop.theme.text, 0.7);
  ctx.beginPath();
  for (const end of [x0, x1]) if (come >= 1) ctx.rect(end - 3.5, y - 3, 7, 8);
  ctx.fill();
}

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
  const cut = g.fight < 5 ? TIPS : WHOLE;
  edges(ctx, s, faces, cut, false);
  const amber = warmth(g, s);
  for (const f of faces) paint(ctx, stock, f, s.flash > 0, amber);
  edges(ctx, s, faces, cut, true);
  grain(ctx, all);
  if (s.calm > 0.5) marks(ctx, g, s, faces, all);
  ctx.restore();
}

/** Which parts of an edge are red: only by the corners, as it is with him, until his last fight. */
type Cut = readonly (readonly [from: number, to: number])[];
const TIPS: Cut = [
  [0, 0.3],
  [0.7, 1],
];
const WHOLE: Cut = [[0, 1]];

/** The red, on the far side of it or on the near one. It comes out as the thing shuts, and goes in again as soon as that is over. */
function edges(ctx: Ctx, s: Solid, faces: readonly Face[], cut: Cut, near: boolean): void {
  const { net } = SOLIDS[s.kind];
  const { bite, leading } = LOOKS[s.kind];
  const out = FLYING.has(s.mode) ? 0 : clamp((Math.min(...s.bends) / net.shut - 0.55) / 0.45) * (1 - s.calm);
  if (out <= 0) return;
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
      let much = bite(mid, net.tall, Math.abs(a[1] - b[1]) / net.side);
      if (leading && way[0] * s.way < 0) much *= 0.6;
      const size = clamp(net.side * 0.24, cut === TIPS ? 11 : 9, 12) * out * much * (1 + 0.25 * s.tell);
      if (much > 0)
        for (const [from, to] of cut)
          teeth(ctx, between(a, b, from), between(a, b, to), unit(way), size, Math.round(mid[0] + mid[2]) * 0.1);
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
  const done = clamp(s.bends.reduce((a, b) => a + b, 0) / s.bends.length / SOLIDS[s.kind].net.shut);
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
    .flatMap((f) => {
      const [, , away] = middle(f.at);
      return f.at.map((a, i) => ({ a, b: f.at[(i + 1) % f.at.length], away }));
    })
    // Facing us, more or less.
    .filter(({ a, b, away }) => Math.abs(a[2] - b[2]) < Math.abs(a[0] - b[0]) && (a[2] + b[2]) / 2 < away);
  ctx.beginPath();
  for (const { a, b } of near) {
    // Only an edge with nothing of it in front.
    const [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
    if (near.some(({ a: c, b: d }) => (c[2] + d[2]) / 2 < z - 1 && Math.min(c[0], d[0]) < x && Math.max(c[0], d[0]) > x)) continue;
    ctx.moveTo(...project(a));
    ctx.lineTo(...project(b));
  }
  ctx.strokeStyle = css(g.backdrop.theme.edge);
  ctx.lineWidth = 3.4;
  ctx.stroke();
}
