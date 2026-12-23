import { inkPattern } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import { cross, dot, middle, sub, unit, type V3 } from "@/game/court/solids/nets";
import type { Game } from "@/game/game";
import { AMBER, BONE, INK, css, mix, type RGB } from "@/game/palette";

/**
 * Flat sides in space, looked at from a little above and to the right: where each lands on the page, what it is made of,
 * and how the light falls on it. The solids are drawn with this, and the hypercube.
 */

export type P2 = [number, number];
/** How far to one side and up the page a thing goes for being farther away, and how quickly it gets smaller. */
const ACROSS = 0.3;
const UP = 0.4;
const FAR = 900;
/** Straight into the page, by that reckoning. */
export const INTO = unit([-ACROSS, UP, 1]);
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

function facet({ lit, body, dark }: Stuff, out: V3): RGB {
  const k = dot(out, LIGHT);
  return k > 0 ? mix(body, lit, k ** 1.3) : mix(body, dark, Math.min(1, -k * 1.5));
}

export const trace = (ctx: Ctx | Path2D, pts: readonly P2[]): void => {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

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
