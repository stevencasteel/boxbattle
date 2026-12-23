import { TAU } from "@/engine/math";
import { BONE, INK, RED, css, hex, mix, type RGB } from "@/game/palette";
import { LIGHT } from "@/art/paper/fold";
import { wander } from "@/engine/noise";
import { boil, sheet } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";

/** What he is held together with, and how each kind of thing he is made of takes the light. Measured in hundredths of his radius. */

export type Pt = readonly [number, number];

export interface Stuff {
  readonly base: RGB;
  /** Facing the light, and facing away from it. */
  readonly hi: RGB;
  readonly lo: RGB;
  /** How suddenly it catches: 1 is matt, and glass is all or nothing. */
  readonly snap: number;
}

export const CARD: Stuff = { base: hex("#b0533a"), hi: hex("#d78e66"), lo: hex("#6f2b28"), snap: 1 };
export const KRAFT: Stuff = { base: hex("#c07a52"), hi: hex("#e3ab7c"), lo: hex("#7d4233"), snap: 1 };
export const PLUM: Stuff = { base: hex("#8b4263"), hi: hex("#bd7f92"), lo: hex("#4c2140"), snap: 1 };
export const ROSE: Stuff = { base: hex("#cf8f93"), hi: hex("#eccabd"), lo: hex("#8a4c5e"), snap: 1 };
export const BRICK: Stuff = { base: hex("#bf4530"), hi: hex("#e0825e"), lo: hex("#712231"), snap: 1 };
export const TIN: Stuff = { base: hex("#8d90a1"), hi: hex("#e4e6ea"), lo: hex("#4b4a62"), snap: 1.5 };
export const STEEL: Stuff = { base: hex("#8b93a9"), hi: hex("#f1f4fa"), lo: hex("#3f465e"), snap: 2.2 };
export const SMOKE: Stuff = { base: hex("#30355a"), hi: hex("#aebbe6"), lo: hex("#12132a"), snap: 3 };
export const OBSIDIAN: Stuff = { base: hex("#1b1b2c"), hi: hex("#c8d5fa"), lo: hex("#08070e"), snap: 4 };

export const TAPE = hex("#eadbb4");
export const HOLE = hex("#0a0810");

/** A face of it, leaning towards `a`. */
export function lit(s: Stuff, a: number): RGB {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(s.base, s.hi, k ** s.snap * 0.8) : mix(s.base, s.lo, Math.min(1, -k * 0.9));
}

export function trace(ctx: Ctx | Path2D, pts: readonly Pt[]): void {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

export function fillOf(ctx: Ctx, pts: readonly Pt[], color: string): void {
  ctx.beginPath();
  trace(ctx, pts);
  ctx.fillStyle = color;
  ctx.fill();
}

const made = new Map<string, Path2D>();
/** Cut out four times over, a little differently, and shown one after another; so nothing is worked out twice. */
export function recut(key: string, time: number, build: (p: Path2D, seed: number) => void): Path2D {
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

export function red(ctx: Ctx, p: Path2D, hot: boolean, pale = 0): void {
  ctx.fillStyle = css(hot ? BONE : mix(RED, BONE, pale));
  ctx.fill(p);
}

/** Pale, a bit see-through, torn off with his teeth at both ends. */
export function tape(ctx: Ctx, x: number, y: number, a: number, len: number, wide = 11, seed = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const [l, w] = [len / 2, wide / 2];
  const end = (s: number) =>
    [-1, -0.4, 0.1, 0.6, 1].map((v, i): Pt => [s * (l + wander(seed + i * 1.7 + s) * 2.6 - (i % 2 ? 2.4 : 0)), v * w * s]);
  const pts = [...end(1), ...end(-1)];
  ctx.translate(1.4, 2.4);
  fillOf(ctx, pts, "rgb(0 0 0 / 0.24)");
  ctx.translate(-1.4, -2.4);
  fillOf(ctx, pts, css(TAPE, 0.9));
  // Where it has gone on over an edge, and a long shine down it.
  ctx.fillStyle = css(mix(TAPE, INK, 0.3), 0.3);
  ctx.fillRect(-l * 0.96, w * 0.35, l * 1.9, w * 0.42);
  ctx.fillStyle = css(BONE, 0.65);
  ctx.fillRect(-l * 0.9, -w * 0.62, l * 1.7, w * 0.24);
  ctx.fillStyle = css(mix(TAPE, INK, 0.4), 0.35);
  ctx.fillRect(wander(seed + 3) * l * 0.5, -w, 1.2, w * 2);
  ctx.restore();
}

/** Big stitches, all the way along something. */
export function stitches(ctx: Ctx, [ax, ay]: Pt, [bx, by]: Pt, gap: number, half: number, seed: number): void {
  const d = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  for (let t = gap * 0.6; t < d; t += gap) {
    const o = wander(seed + t * 0.31) * 2;
    const s = wander(seed + t * 0.17 + 9) * 2.6;
    const [x, y] = [ax + ux * (t + o), ay + uy * (t + o)];
    ctx.moveTo(x - uy * half + ux * s, y + ux * half + uy * s);
    ctx.lineTo(x + uy * half - ux * s, y - ux * half - uy * s);
  }
}

export function staple(ctx: Ctx, x: number, y: number, a: number, len = 11): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = css(INK, 0.55);
  ctx.fillRect(-len / 2 + 0.6, 0, len, 3.2);
  ctx.fillStyle = css(hex("#f3f4f6"));
  ctx.fillRect(-len / 2, -1.5, len, 2.6);
  ctx.fillStyle = css(HOLE, 0.8);
  ctx.fillRect(-len / 2 - 1.2, -1.2, 1.8, 2.4);
  ctx.fillRect(len / 2 - 0.6, -1.2, 1.8, 2.4);
  ctx.restore();
}

/** A pin with a round head, and the length of it lying along the paper. */
export function pin(ctx: Ctx, x: number, y: number, a: number, head: RGB): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = css(INK, 0.4);
  ctx.fillRect(2, 2, 19, 1.8);
  ctx.fillStyle = css(hex("#dfe2ea"));
  ctx.fillRect(0, -0.8, 7, 1.7);
  ctx.fillRect(13, -0.8, 9, 1.7);
  disc(ctx, 0, 0, 4.4);
  ctx.fillStyle = css(head);
  ctx.fill();
  ctx.restore();
  disc(ctx, x - 1.4, y - 1.5, 1.3);
  ctx.fillStyle = css(BONE, 0.95);
  ctx.fill();
}

export function bolt(ctx: Ctx, x: number, y: number, r: number, s: Stuff, slot: number): void {
  disc(ctx, x + 0.8, y + 1.4, r + 1.2);
  ctx.fillStyle = css(HOLE, 0.65);
  ctx.fill();
  disc(ctx, x, y, r);
  ctx.fillStyle = css(mix(s.base, s.hi, 0.35));
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(slot);
  ctx.fillStyle = css(s.lo);
  ctx.fillRect(-r * 0.75, -r * 0.16, r * 1.5, r * 0.32);
  ctx.restore();
}

/** Where a square was. Torn, not cut; and nothing behind it. */
export function torn(ctx: Ctx, x: number, y: number, h: number, a: number, seed: number, lip: RGB): void {
  const pts = Array.from({ length: 16 }, (_, q): Pt => {
    const b = (q / 16) * TAU;
    const o =
      (h / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)))) * (0.96 + wander(seed * 7 + q * 1.9) * 0.24) * (q % 4 === 2 ? 0.92 : 1);
    return [x + Math.cos(b + a) * o, y + Math.sin(b + a) * o];
  });
  // The thickness of what it was torn out of, on the side you can see down.
  fillOf(ctx, pts, css(lip));
  fillOf(
    ctx,
    pts.map(([u, v]): Pt => [x + (u - x) * 0.9 + h * 0.07, y + (v - y) * 0.9 + h * 0.1]),
    css(HOLE)
  );
}

/** How far a baked piece goes from its middle, and how many dots there are to a hundredth of him. */
const HALF = 150;
const FINE = 2;
const baked = new Map<string, CanvasPattern>();
/** Something with a great deal on it, painted once, to fill a shape with. It turns with him, and slides with nothing. */
export function bake(ctx: Ctx, key: string, spin: number, paint: (q: Ctx) => void): CanvasPattern {
  let p = baked.get(key);
  if (!p) {
    const [c, q] = sheet(HALF * 2 * FINE, HALF * 2 * FINE);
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
