/**
 * What the ground of a place is made of, and how each of them takes the light: stone is dull and chipped, timber has
 * a sheen along its grain, tiles each catch it on the top edge, and tin throws it back at you in one place, which
 * moves when you do. What there is inside the box is in faced.ts.
 */

import { gouge } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import type { Facing } from "@/art/scenery/place";
import { faced, type Faced } from "./faced";
import { hash } from "@/engine/noise";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";
import type { Slab } from "@/game/world/ground";

/** How much of the front of solid ground is ever in the window. */
const DEEP = 150;

/** The marks of it: what is dark, what catches the light, and the odd piece that isn't the same as the rest. */
interface Marks {
  dark: Path2D;
  light: Path2D;
  odd: Path2D;
  /** And the odd one that is paler. */
  pale: Path2D;
}

/** Laid in courses, with the corners knocked off. */
function stone({ dark, light, odd, pale }: Marks, w: number): void {
  let y = 6;
  for (let j = 0; y < DEEP; j++) {
    const h = 40 + j * 7;
    for (let x = -hash(j * 5.1) * 90, i = 0; x < w; i++) {
      const long = 84 + hash(i * 3.7 + j * 11) * 92;
      const [x0, x1] = [Math.max(0, x), Math.min(w, x + long)];
      if (x1 - x0 > 16) {
        // The joint, under it and down its right side; and its top left, which is what faces the light.
        gouge(dark, x0 + 3, y + h, 0, x1 - x0 - 5, 3.4, 1.4);
        if (x1 < w) gouge(dark, x1, y + 3, Math.PI / 2, h - 2, 3.2, 1.2);
        gouge(light, x0 + 6, y + 3.5, 0, (x1 - x0) * (0.4 + 0.4 * hash(i + j * 7)), 1.8, -1);
        gouge(light, x0 + 3.5, y + 5, Math.PI / 2, h - 12, 1.8, 0.6);
        const which = hash(i * 9.1 + j * 2.3);
        if (which > 0.62) odd.rect(x0 + 3, y + 2, x1 - x0 - 5, h - 3);
        else if (which < 0.3) pale.rect(x0 + 3, y + 2, x1 - x0 - 5, h - 3);
      }
      x += long;
    }
    y += h;
  }
}

/** Boards on edge, one over another: long grain, and a nail at each end. */
function timber({ dark, light, odd }: Marks, w: number): void {
  for (let j = 0, y = 6; y < DEEP; j++, y += 34) {
    gouge(dark, 0, y + 33, 0, w, 4, 1);
    if (j % 2) odd.rect(0, y, w, 33);
    for (let i = 0; i < w / 46; i++) {
      const [a, b] = [hash(i * 3.3 + j * 17), hash(i * 7.9 + j * 5)];
      const long = Math.min(w * 0.5, 50 + b * 110);
      gouge(i % 3 ? dark : light, a * (w - long), y + 5 + b * 22, 0, long, 1.7, (a - 0.5) * 5);
    }
    // A sheen the length of it, where it is roundest.
    gouge(light, w * 0.03, y + 5, 0, w * 0.94, 1.6, 0.6);
    for (const x of [9, w - 9]) {
      dark.moveTo(x + 2.6, y + 16);
      dark.arc(x, y + 16, 2.6, 0, Math.PI * 2);
    }
  }
}

/** Rows of them, each lying over the one below. */
function tiles({ dark, light, odd }: Marks, w: number): void {
  const n = Math.max(1, Math.round(w / 34));
  const wide = w / n;
  for (let j = 0, y = 6; y < DEEP; j++, y += 26) {
    for (let i = j % 2 ? -0.5 : 0; i < n; i++) {
      const [x0, x1] = [Math.max(0, i * wide), Math.min(w, (i + 1) * wide)];
      const slip = hash(i * 5 + j * 13) > 0.86 ? 4 : 0;
      gouge(dark, x0 + 1, y + 25 + slip, 0, x1 - x0 - 2, 5, 1.5);
      if (x1 < w) gouge(dark, x1, y + 2, Math.PI / 2, 23, 2, 0);
      gouge(light, x0 + 4, y + 3.5, 0, (x1 - x0) * 0.6, 2, 0);
      if (hash(i * 2.7 + j * 8.3) > 0.7) odd.rect(x0 + 1, y + 2, x1 - x0 - 2, 23);
    }
  }
}

const LAID = { stone, timber, tiles };
/** Worked out once for each piece of ground, and again only if it is no longer as wide as it was. */
const known = new Map<string, Marks>();
function marksOf(kind: keyof typeof LAID, w: number): Marks {
  const key = `${kind}${Math.round(w)}`;
  let m = known.get(key);
  if (!m) {
    if (known.size > 12) known.clear();
    known.set(key, (m = { dark: new Path2D(), light: new Path2D(), odd: new Path2D(), pale: new Path2D() }));
    LAID[kind](m, w);
  }
  return m;
}

const isLaid = (kind: Facing): kind is keyof typeof LAID => kind in LAID;

/** The front of solid ground whose top is at `y`. */
export function front(ctx: Ctx, th: Theme, kind: keyof typeof LAID | Faced, s: Slab, y: number): void {
  if (!isLaid(kind)) return faced(ctx, th, kind, s.x, y, s.w, s.h);
  const { dark, light, odd, pale } = marksOf(kind, s.w);
  ctx.save();
  ctx.translate(s.x, y);
  ctx.fillStyle = css(INK, 0.2);
  ctx.fill(odd);
  ctx.fillStyle = css(th.haze, 0.3);
  ctx.fill(pale);
  // The light is above it, and gives out on the way down.
  const deep = ctx.createLinearGradient(0, 0, 0, DEEP);
  deep.addColorStop(0, css(th.wall, 0));
  deep.addColorStop(1, css(th.wall, 0.75));
  ctx.fillStyle = deep;
  ctx.fillRect(2, 6, s.w - 4, Math.min(s.h, DEEP) - 6);
  ctx.fillStyle = css(mix(th.slab, INK, 0.62), 0.75);
  ctx.fill(dark);
  ctx.fillStyle = css(mix(th.slab, BONE, 0.42), kind === "stone" ? 0.4 : 0.55);
  ctx.fill(light);
  ctx.restore();
}

/** The edge of something thin. `from` is where it is looked at from: tin shines somewhere else when that moves. */
export function edge(ctx: Ctx, th: Theme, facing: Facing, s: Slab, y: number, from: number): void {
  const [x, h] = [s.x, s.h];
  if (facing !== "tin" && !isLaid(facing)) return faced(ctx, th, facing, x, y, s.w, h, true);
  if (facing !== "tin") {
    ctx.fillStyle = css(mix(th.slab, BONE, 0.4), 0.6);
    ctx.beginPath();
    gouge(ctx, x + 4, y + h * 0.56, 0, s.w * 0.7, 1.6, 0.8);
    ctx.fill();
    return;
  }
  // Rolled: dark underneath, and one hard light along it.
  ctx.fillStyle = css(mix(th.slab, INK, 0.7), 0.7);
  ctx.fillRect(x + 1, y + h - 4, s.w - 2, 4);
  const at = x + s.w * (0.5 - 0.36 * Math.max(-1, Math.min(1, (from - x - s.w / 2) / 420)));
  const half = Math.min(34, s.w * 0.2);
  ctx.beginPath();
  for (const [dx, long] of [
    [0, half],
    [half * 1.25, half * 0.3],
  ] as const) {
    const [a, b] = [Math.max(x + 3, at + dx - long), Math.min(x + s.w - 3, at + dx + long)];
    if (b - a < 3) continue;
    ctx.moveTo(a + 4, y + 5.5);
    ctx.lineTo(b, y + 5.5);
    ctx.lineTo(b - 4, y + h - 3.5);
    ctx.lineTo(a, y + h - 3.5);
  }
  ctx.fillStyle = css(mix(th.haze, BONE, 0.6), 0.75);
  ctx.fill();
}
