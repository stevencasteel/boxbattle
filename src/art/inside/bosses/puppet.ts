/**
 * How everybody in the box is put together: pieces of card, one on top of another, each where its joint has put it. This
 * does what they all have in common: the shadow, the gap all round, the amber, being struck, and coming to pieces.
 */

import { cutlineRound } from "../cutline";
import { BOARD, type Stuff } from "./materials";
import type { Rim } from "./outline";
import { tape } from "@/art/king/fastenings";
import { LIGHT } from "@/art/paper/fold";
import { ink, inkOver, inkPattern } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { Figure } from "@/game/inside/bosses/poses";
import { AMBER, BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";

export interface Piece {
  /** Its outside, about its own (0, 0). */
  rim: Rim;
  /** Where that is on him. */
  at: DOMMatrix;
  /** How much of it goes white when he is struck, if there is any red on it that has to be drawn before the rest. */
  pale?: Rim;
  /** Never any of the outside of him: there is always something else round it. */
  inside?: true;
  /** How unevenly the ink went on, if that is all there is to say about the face of it. */
  worn?: number;
  /** Too small to be worth cutting round, when there is only the line of him to see. */
  small?: true;
  /** `light` is towards the light from there, one unit of the game long. */
  paint(ctx: Ctx, light: Pt): void;
  /** The red on it. It is drawn over the flash as well: that somebody has been struck doesn't mean that he can't hurt. */
  red?(ctx: Ctx, light: Pt): void;
}

/** How far a shadow falls. */
const SHADOW: Pt = [9, 14];
const RAD = 180 / Math.PI;

/** Go there, turn, and grow. */
export const place = (x: number, y: number, a = 0, sx = 1, sy = sx): DOMMatrix =>
  new DOMMatrix()
    .translateSelf(x, y)
    .rotateSelf(a * RAD)
    .scaleSelf(sx, sy);

/** Where a point of one frame is in the one it is in. */
export const spot = (m: DOMMatrix, x: number, y: number): Pt => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

/** Where he is looking, as it is to something on him that has been turned by `a`. */
export function lookFrom(p: Figure, a = 0): Pt {
  const t = -p.tilt;
  const [x, y] = [p.lookX * Math.cos(t) - p.lookY * Math.sin(t), p.lookX * Math.sin(t) + p.lookY * Math.cos(t)];
  const u = x * (p.face < 0 ? -1 : 1);
  return [u * Math.cos(-a) - y * Math.sin(-a), u * Math.sin(-a) + y * Math.cos(-a)];
}

/** How far something that isn't fixed on very well is knocked round, at the worst of it. */
const KNOCK = 0.16;

/**
 * Coming away from the rest, towards (dx, dy), and then down. `i` is only so that no two go alike. Struck, it is knocked about
 * its own joint, and `give` is how much: 0 for what he stands on, and 1 for a hat.
 */
export function loose(p: Figure, joint: DOMMatrix, i: number, dx: number, dy: number, give = 0): DOMMatrix {
  const m = p.hurt > 0 && give ? joint.rotate((i % 2 ? 1 : -1) * give * KNOCK * RAD * p.hurt ** 1.5) : joint;
  if (p.gone <= 0) return m;
  // Each lets go a little after the one before.
  const u = clamp((p.gone - (i % 5) * 0.05) / 0.8);
  const way = p.face < 0 ? -1 : 1;
  const [x, y] = [dx * u * way, dy * u * (1.4 - u) + 330 * u * u];
  const [c, s] = [Math.cos(-p.tilt), Math.sin(-p.tilt)];
  const spin = (i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.5) * u * u;
  const [mx, my] = [m.e, m.f];
  return new DOMMatrix()
    .translateSelf((x * c - y * s) * way + mx, x * s + y * c + my)
    .rotateSelf(spin * RAD)
    .translateSelf(-mx, -my)
    .multiplySelf(m);
}

/** All of them as one shape. */
export function together(pieces: readonly Piece[]): Path2D {
  const all = new Path2D();
  for (const q of pieces) if (!q.inside) all.addPath(q.rim.path, q.at);
  return all;
}

/** How white he goes: nearly all the way, for as long as you can see that it happened, and then hardly at all. */
export const flash = (hurt: number): number => 0.52 * clamp((hurt - 0.8) / 0.12) + 0.26 * hurt * hurt;

/** To where he is standing. Struck, he can't be quite still. */
export function stand(ctx: Ctx, p: Figure, dx = 0, dy = 0): void {
  const jolt = p.hurt * p.hurt;
  ctx.translate(p.x + dx + Math.sin(p.hurt * 41) * 9 * jolt, p.y + dy - Math.cos(p.hurt * 33) * 4 * jolt);
  ctx.rotate(p.tilt + Math.sin(p.hurt * 29) * 0.05 * jolt);
  ctx.scale(p.sx * (p.face < 0 ? -1 : 1), p.sy);
}

/** Which way the light is from there, however much it has been turned about. */
function lightAt({ a, b, c, d }: DOMMatrix, size: number): Pt {
  const det = (a * d - b * c) / size;
  if (Math.abs(det) < 0.02 * size) return [0, -1];
  const [x, y] = [Math.cos(LIGHT), Math.sin(LIGHT)];
  return [clamp((d * x - c * y) / det, -3, 3), clamp((a * y - b * x) / det, -3, 3)];
}

/**
 * What is under him: his shadow, the gap that is kept clear all round, and the amber. It leaves the pen where he is standing.
 * With nobody (`p` is null) it is only the gap, where the pen is.
 */
export function beneath(ctx: Ctx, p: Figure | null, th: Theme, all: Path2D, clear: boolean): void {
  if (p) {
    ctx.save();
    stand(ctx, p, ...SHADOW);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill(all);
    ctx.restore();
    stand(ctx, p);
  }
  ctx.lineJoin = "round";
  if (clear) {
    // So that he is never lost in what is behind him.
    ctx.strokeStyle = css(mix(mix(th.field, th.wall, 0.6), INK, clamp(p?.hurt ?? 0)), 0.9);
    ctx.lineWidth = 7;
    ctx.stroke(all);
  }
  if (p && p.wind > 0) {
    ctx.lineJoin = "miter";
    ctx.miterLimit = 3;
    ctx.strokeStyle = css(AMBER, clamp(p.wind * 3));
    ctx.lineWidth = 3 + 9 * p.wind;
    ctx.stroke(all);
  }
}

/** One piece of him, where it goes. `real` is how he stands in the room, wherever it is that he is being drawn. */
export function lay(ctx: Ctx, real: DOMMatrix, p: Figure, q: Piece, size: number): void {
  ctx.save();
  const { a, b, c, d, e, f } = q.at;
  ctx.transform(a, b, c, d, e, f);
  const light = lightAt(real.multiply(q.at), size);
  q.paint(ctx, light);
  if (q.worn) {
    const was = ctx.globalAlpha;
    ctx.globalAlpha = was * q.worn;
    ctx.fillStyle = inkPattern(ctx, "worn");
    ctx.fill((q.pale ?? q.rim).path);
    ctx.globalAlpha = was;
  }
  if (p.hurt > 0.02) {
    // Each piece for itself, so that you can still see what he is made of, and with a line round it for a pale place.
    const { path } = q.pale ?? q.rim;
    ctx.fillStyle = css(BONE, flash(p.hurt));
    ctx.fill(path);
    ctx.strokeStyle = css(INK, 0.6 * p.hurt);
    ctx.lineWidth = 2;
    ctx.stroke(path);
  }
  q.red?.(ctx, light);
  ctx.restore();
}

/** All of him. `over` is whatever stays on top when he is struck: his eye. */
export function puppet(ctx: Ctx, p: Figure, th: Theme, pieces: readonly Piece[], over: readonly Piece[] = []): void {
  const left = 1 - clamp((p.gone - 0.55) / 0.4);
  if (left <= 0) return;
  const m = ctx.getTransform();
  const size = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  ctx.save();
  ctx.globalAlpha *= left;
  beneath(ctx, p, th, together(pieces), true);
  const real = ctx.getTransform();
  for (const q of [...pieces, ...over]) lay(ctx, real, p, q, size);
  ctx.restore();
}

/** Only where he would be cut out. */
export function puppetOutline(ctx: Ctx, p: Figure, th: Theme, pieces: readonly Piece[]): void {
  if (p.gone >= 0.95) return;
  ctx.save();
  stand(ctx, p);
  cutlineRound(
    ctx,
    pieces.filter((q) => !q.small && !q.inside).map(({ rim, at }) => ({ rings: rim.rings, at })),
    th,
    clamp(p.wind * 3)
  );
  ctx.restore();
}

/** A colour of it, for a face that leans towards `a`. */
export function leaning(s: Stuff, a: number, light: Pt): RGB {
  const k = (Math.cos(a) * light[0] + Math.sin(a) * light[1]) / (Math.hypot(...light) || 1);
  return k > 0 ? mix(s.base, s.hi, k ** s.snap * 0.8) : mix(s.base, s.lo, Math.min(1, -k * 0.9));
}

const WHOLE = 4000;
/** Everywhere that isn't in it, once it has been moved a little. */
function beyond({ path }: Rim, dx: number, dy: number): Path2D {
  const q = new Path2D();
  q.rect(-WHOLE, -WHOLE, WHOLE * 2, WHOLE * 2);
  q.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  return q;
}

export interface Card {
  color?: RGB;
  /** How thick it is. */
  deep?: number;
  /** How badly the ink took. */
  wear?: number;
  /** How bright the edge towards the light is, and how wide. */
  glint?: number;
  bevel?: number;
  /** If its outside is made of several that overlap, each of them. */
  parts?: readonly Rim[];
  /** Anything drawn on it, which stops where it stops. */
  on?(): void;
}

/** One piece of card: how thick it is, its face, whatever is on that, and the light along one edge of it. */
export function card(ctx: Ctx, rim: Rim, s: Stuff, light: Pt, o: Card = {}): void {
  const { color = s.base, deep = 5, wear = 0.34, glint = 0.75, bevel = 2, parts = [rim], on } = o;
  const [lx, ly] = light;
  if (deep) {
    ctx.fillStyle = css(mix(s.lo, INK, 0.35));
    for (let k = deep; k > 0.5; k -= 2) {
      ctx.save();
      ctx.translate(-lx * k, -ly * k);
      ctx.fill(rim.path);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.clip(rim.path);
  ctx.beginPath();
  ctx.rect(-WHOLE, -WHOLE, WHOLE * 2, WHOLE * 2);
  ink(ctx, color, wear);
  on?.();
  // Along one edge of it only: everywhere that isn't in the same thing moved over a little.
  const along = (k: number, color: string) => {
    ctx.save();
    ctx.fillStyle = color;
    parts.forEach((q, i) => {
      const out = beyond(q, lx * k, ly * k);
      if (i < parts.length - 1) ctx.clip(out, "evenodd");
      else ctx.fill(out, "evenodd");
    });
    ctx.restore();
  };
  along(bevel * 1.2, css(mix(s.lo, INK, 0.3), 0.5));
  along(-bevel, css(mix(s.hi, BONE, 0.5), glint));
  ctx.restore();
}

/** One face of it, folded to lean towards `a`. */
export function facet(ctx: Ctx, pts: readonly Pt[], s: Stuff, a: number, light: Pt, alpha = 1, hatched = 0): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = css(leaning(s, a, light), alpha);
  ctx.fill();
  if (hatched) inkOver(ctx, "shade", hatched);
}

/** A line scored in it with the back of the knife: dark, with the light on the far lip of it. */
export function crease(ctx: Ctx, pts: readonly Pt[], light: Pt, alpha = 0.5, wide = 1.6): void {
  const along = (dx: number, dy: number) => {
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineWidth = wide;
  ctx.strokeStyle = css(BONE, alpha * 0.8);
  along(-light[0] * wide * 0.8, -light[1] * wide * 0.8);
  ctx.strokeStyle = css(INK, alpha);
  along(0, 0);
}

/** From behind there is nothing to him but board, and what he was stuck together with. */
export function plainBack(
  ctx: Ctx,
  rim: Rim,
  light: Pt,
  tapes: readonly (readonly [number, number, number, number])[],
  deep = 5,
  parts?: readonly Rim[]
): void {
  card(ctx, rim, BOARD, light, {
    deep,
    wear: 0.5,
    parts,
    on: () => {
      ctx.beginPath();
      ctx.rect(-WHOLE, -WHOLE, WHOLE * 2, WHOLE * 2);
      inkOver(ctx, "drag", 0.16);
      tapes.forEach(([x, y, a, len], i) => tape(ctx, x, y, a, len, 17, i * 3.7 + 2));
    },
  });
}
