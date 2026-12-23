import { newCanvas, type Ctx } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { CUBE } from "@/game/court/solids/cube";
import { CELLS, EDGE, type Hypercube } from "@/game/court/solids/hypercube";
import { fold, turned, type V3 } from "@/game/court/solids/nets";
import { BONE, INK, RED, css, mix } from "@/game/palette";
import { wander } from "@/engine/noise";
import { grain, lining, paint, project, shadow, sides, stuff, trace } from "./facets";

/** What comes after a cube: the flat pattern of it, which is eight of them, and as much of the rest as can be seen from here. */

/** Across, down, away, and the other way. */
type V4 = [number, number, number, number];
const HALF = EDGE / 2;
/** How far off we are from it, that way. */
const OFF = EDGE * 2.3;

/** Where the middle of each cube is, with nothing folded. */
const PLACES: V4[] = [];
for (const { on, axis, way } of CELLS) {
  const p: V4 = on < 0 ? [0, 0, 0, 0] : [...PLACES[on]];
  if (on >= 0) p[axis] += way * EDGE;
  PLACES.push(p);
}

/** The six sides of a cube, each the right way round from outside. */
const SIDES: readonly V3[][] = [0, 1, 2].flatMap((axis) =>
  [-1, 1].map((way) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]): V3 => {
      const p = [0, 0, 0];
      [p[axis], p[(axis + 1) % 3], p[(axis + 2) % 3]] = [way, a * -way, b];
      return p as unknown as V3;
    })
  )
);

/** Turned about the side it shares with the one it is joined to, as an edge does about a corner; and so is that one, and so on. */
function turnedIn(p: V4, i: number, bend: (i: number) => number): V4 {
  const q: V4 = [...p];
  for (let j = i; j > 0; j = CELLS[j].on) {
    const { on, axis, way } = CELLS[j];
    const wall = PLACES[on][axis] + way * HALF;
    const [d, w] = [(q[axis] - wall) * way, q[3]];
    const [c, s] = [Math.cos(bend(j)), Math.sin(bend(j))];
    q[axis] = wall + way * (d * c - w * s);
    q[3] = d * s + w * c;
  }
  return q;
}

/** Things that are farther off the other way look smaller too. */
const flatten = ([x, y, z, w]: V4): V3 => {
  const k = OFF / (OFF + w);
  return [x * k, y * k, z * k];
};

export function hypercube(ctx: Ctx, g: Game, alpha: number): void {
  const { hypercube: h } = g.solids;
  if (!h.on) return;
  if (h.down) heap(ctx, g, h, alpha);
  // It isn't, and it is, and it isn't.
  else if (h.there && Math.floor(g.time * 13) % 5 < 3) tesseract(ctx, g, h);
  else cross(ctx, g, h);
}

/** Eight cubes. Each slides out of the last like a drawer; and then he starts to fold them up. */
function cross(ctx: Ctx, g: Game, h: Hypercube): void {
  const { folded, wrong, t } = h;
  const bad = wrong ** 1.4;
  const shiver = (i: number, k: number) => wander(t! * (9 + 16 * wrong) + i * 7.3 + k * 31) * bad;
  const bend = (i: number) => (folded * Math.PI) / 2 + shiver(i, 0) * 0.95;
  const yaw = 0.18 + Math.sin(t! * 0.8) * 0.22 + folded * 0.5;
  const faces: V3[][] = [];
  CELLS.forEach(({ axis, way }, i) => {
    const out = i ? h.out(i) : 1;
    if (out <= 0.01) return;
    for (const side of SIDES)
      faces.push(
        side.map((c) => {
          const p = PLACES[i].map((v, k) => (k < 3 ? v + c[k] * HALF : 0)) as V4;
          // Not all the way out yet.
          if (i) p[axis] -= way * (c[axis] * way + 1) * HALF * (1 - out);
          const [x, y, z] = flatten(turnedIn(p, i, bend));
          return turned([x + shiver(i, 1) * 16, y + shiver(i, 2) * 16, z], [0, 1, 0], yaw);
        })
      );
  });
  ctx.save();
  // He brings it up out of himself, and holds it over his head.
  const up = clamp(t! / 0.3);
  ctx.translate(lerp(g.king.x, h.at.x, up), lerp(g.king.y, h.at.y, up));
  // There is less and less of it to see, the more of it is somewhere else. He leans in.
  const near = up * (1 + 0.4 * folded);
  ctx.scale(near, near);
  // There is no seeing into any of them until it starts to go wrong.
  put(ctx, g, faces, 0.2, wrong < 0.3);
  ctx.restore();
}

/** All of these, where we are now. */
function put(ctx: Ctx, g: Game, all: readonly V3[][], calm: number, sealed = false): void {
  const stock = stuff(g);
  const faces = sides(all, stock, lining(g, stock, calm)).filter((f) => f.outer || !sealed);
  const whole = new Path2D();
  for (const f of faces) trace(whole, f.on);
  shadow(ctx, whole);
  ctx.lineJoin = "round";
  ctx.strokeStyle = css(mix(g.backdrop.theme.field, g.backdrop.theme.wall, 0.6));
  ctx.lineWidth = 7;
  ctx.stroke(whole);
  for (const f of faces) paint(ctx, stock, f);
  grain(ctx, whole);
}

const CORNERS: readonly V4[] = Array.from({ length: 16 }, (_, i): V4 => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
const EDGES: readonly [number, number][] = CORNERS.flatMap((_, i) =>
  [1, 2, 4, 8].filter((b) => !(i & b)).map((b): [number, number] => [i, i | b])
);

/** The thing itself: sixteen corners and thirty-two edges, all the same length, turning two ways at once. */
function tesseract(ctx: Ctx, g: Game, h: Hypercube): void {
  const a = g.time * 2.6;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [c2, s2] = [Math.cos(a * 0.6), Math.sin(a * 0.6)];
  const size = HALF * (1.5 + 0.25 * h.wrong);
  const at = CORNERS.map(([x, y, z, w]) => {
    const [x1, w1] = [x * c - w * s, x * s + w * c];
    const [y1, w2] = [y * c2 - w1 * s2, y * s2 + w1 * c2];
    const k = 3.1 / (3.1 + w2);
    return { on: project([x1 * k * size, y1 * k * size, z * k * size]), k };
  });
  const jog = () => (Math.random() - 0.5) * 9 * h.wrong;
  const wires = (color: string, wide: number) => {
    ctx.strokeStyle = color;
    for (const [i, j] of EDGES) {
      ctx.lineWidth = wide * ((at[i].k + at[j].k) / 2) ** 2;
      ctx.beginPath();
      ctx.moveTo(...at[i].on);
      ctx.lineTo(...at[j].on);
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.translate(h.at.x, h.at.y);
  wires(css(INK, 0.75), 9);
  // Printed twice, and not in the same place.
  ctx.translate(jog() - 4, jog());
  wires(css(RED, 0.8), 2.6);
  ctx.translate(jog() + 8, jog());
  wires(css(BONE, 0.95), 2.4);
  ctx.restore();
}

/** Where they end up: across, up, over on its side, and how far its lid has come undone. */
const PILE: readonly (readonly [number, number, number, number])[] = [
  [-62, -22, -0.5, 0.9],
  [58, -30, 0.42, 0.5],
  [-24, -58, 0.12, 0.2],
  [26, -66, -0.22, 1],
  [-78, -58, -0.9, 0.15],
  [82, -64, 0.95, 0.8],
  [2, -104, 0.5, 0.35],
  [-40, -96, -0.35, 0.7],
];

/** All of them where they have come to rest, drawn once. */
const REST = { w: 340, h: 260, down: 200 } as const;
let rest: { on: HTMLCanvasElement; scale: number; act: number } | null = null;
function atRest(g: Game, h: Hypercube, scale: number): HTMLCanvasElement {
  if (rest?.scale === scale && rest.act === g.fight) return rest.on;
  const [on, q] = newCanvas(REST.w * scale, REST.h * scale);
  q.scale(scale, scale);
  q.translate(REST.w / 2, REST.down);
  boxes(q, g, h, 0, 0);
  rest = { on, scale, act: g.fight };
  return on;
}

/** Eight empty boxes, on top of him or on the way there. */
function heap(ctx: Ctx, g: Game, h: Hypercube, alpha: number): void {
  const { king: k } = g;
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  if (h.fallen < 1 || h.off > 0) {
    boxes(ctx, g, h, x, y);
    return;
  }
  const { a, b } = ctx.getTransform();
  const boxed = atRest(g, h, Math.hypot(a, b));
  // He is trying to get up.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(g.time * 9) * 0.018);
  ctx.drawImage(boxed, -REST.w / 2, -REST.down, REST.w, REST.h);
  ctx.restore();
}

function boxes(ctx: Ctx, g: Game, h: Hypercube, kx: number, ky: number): void {
  const u = h.fallen;
  const off = h.off * h.off;
  PILE.forEach(([px, py, lean, slack], i) => {
    const [cx, cy] = [h.at.x + PLACES[i][0] + PLACES[i][2] * 0.4, h.at.y + PLACES[i][1]];
    const spin = lean + (1 - u) * (i % 2 ? 3 : -3) + off * Math.sign(px) * 2;
    // Every one of them comes a little open when it lands.
    const lid = 1 - slack * u;
    const bends = [1.57 - 0.3 * slack * u, 1.57, 1.57 - 0.5 * slack * u, 1.57, 1.57 * lid];
    const faces = fold(CUBE.net, bends).map((f) =>
      f.map(([x, y, z]): V3 => turned([(x * EDGE) / 64, ((y + 32) * EDGE) / 64, (z * EDGE) / 64], [0, 0, 1], spin))
    );
    ctx.save();
    ctx.translate(
      lerp(cx, kx + px, u) + off * Math.sign(px) * 150,
      lerp(cy, ky + py - 8, u * u) - Math.sin(off * Math.PI) * 30 + off * 330
    );
    ctx.globalAlpha = 1 - clamp(h.off * 1.3 - 0.3);
    put(ctx, g, faces, 0.55 * u);
    ctx.restore();
  });
}
