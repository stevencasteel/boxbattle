/**
 * How the pieces of him are cut out: paths kept between frames, red serrated edges, and textures painted once. Everything here
 * is measured in hundredths of his radius.
 */

import { boil } from "@/art/paper/edges";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import { BONE, RED, css, mix } from "@/game/palette";

/** These points, joined up, added to the path. */
export function tracePoints(ctx: Ctx | Path2D, pts: readonly Pt[]): void {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** The same, filled. */
export function fillPoints(ctx: Ctx, pts: readonly Pt[], color: string): void {
  ctx.beginPath();
  tracePoints(ctx, pts);
  ctx.fillStyle = color;
  ctx.fill();
}

const made = new Map<string, Path2D>();

/** Cut out four times over, a little differently, and shown one after another; so nothing is worked out twice. */
export function keptPath(key: string, time: number, build: (p: Path2D, seed: number) => void): Path2D {
  const seed = boil(time);
  const k = `${key}/${seed}`;
  let p = made.get(k);
  if (!p) {
    build((p = new Path2D()), seed);
    made.set(k, p);
  }
  return p;
}

/** How somebody cut it: how many bites, how far out they stand, and how little he cared whether they matched. */
export interface Edge {
  teeth: number;
  deep: number;
  rough: number;
}

/**
 * The red along an edge that hurts. From `a` to `b`, with the teeth standing off to the left of it as you go.
 * Safety scissors at first; a file, later; and in the end it is as fine as glass.
 */
export function serrate(p: Ctx | Path2D, [ax, ay]: Pt, [bx, by]: Pt, { teeth, deep, rough }: Edge, seed: number, back = 3): void {
  const [dx, dy] = [bx - ax, by - ay];
  const d = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [dy / d, -dx / d];
  const at = (u: number, o: number): Pt => [ax + dx * u + nx * o, ay + dy * u + ny * o];
  p.moveTo(...at(0, -back * 0.4));
  for (let i = 0; i < teeth; i++) {
    const w = (k: number) => wander(seed + i * 2.3 + k) * rough;
    p.lineTo(...at((i + 0.08 + w(0) * 0.25) / teeth, deep * w(5) * 0.3));
    p.lineTo(...at((i + 0.72 + w(9) * 0.3) / teeth, deep * (1 + w(14) * 0.8)));
  }
  p.lineTo(...at(1, 0));
  p.lineTo(...at(0.97, -back * 0.5));
  p.lineTo(...at(0.5, -back * (1 + wander(seed + 40) * rough)));
  p.closePath();
}

/** Only the last of an edge, from `u` of the way along it to the end. */
export const nearer = ([ax, ay]: Pt, [bx, by]: Pt, u: number): Pt => [ax + (bx - ax) * u, ay + (by - ay) * u];

/** Filled in the red that hurts. */
export function fillRed(ctx: Ctx, p: Path2D, hot: boolean, pale = 0): void {
  ctx.fillStyle = css(hot ? BONE : mix(RED, BONE, pale));
  ctx.fill(p);
}

/** How far a baked piece goes from its middle, and how many dots there are to a hundredth of him. */
const HALF = 150;

const FINE = 2;

const baked = new Map<string, CanvasPattern>();

/** Something with a great deal on it, painted once, to fill a shape with. It turns with him, and slides with nothing. */
export function keptPattern(ctx: Ctx, key: string, spin: number, paint: (q: Ctx) => void): CanvasPattern {
  let p = baked.get(key);
  if (!p) {
    const [c, q] = newCanvas(HALF * 2 * FINE, HALF * 2 * FINE);
    q.scale(FINE, FINE);
    q.translate(HALF, HALF);
    paint(q);
    baked.set(key, (p = ctx.createPattern(c, "no-repeat")!));
  }
  p.setTransform(
    new DOMMatrix()
      .rotateSelf((spin * 180) / Math.PI)
      .scaleSelf(1 / FINE)
      .translateSelf(-HALF * FINE, -HALF * FINE)
  );
  return p;
}
