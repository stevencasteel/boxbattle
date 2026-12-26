/**
 * Ink in wet paper. It goes in black, spreads, and leaves a darker line wherever it stopped for a while. All of it has been folded down the middle while it was wet.
 */

import type { Ctx, Pt } from "@/art/paper/pen";
import type { Rand } from "@/art/scenery/place";
import { inkOver } from "@/art/paper/ink";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix, type RGB } from "@/game/palette";

/** From -1 to 1, once round, with `n` hills and hollows in it, and back to where it began. */
function round(u: number, n: number, seed: number): number {
  const i = Math.floor(u * n);
  const f = u * n - i;
  const [a, b] = [i, i + 1].map((k) => wander(seed * 31 + n * 7 + (k % n)));
  return a + (b - a) * f * f * (3 - 2 * f);
}

/**
 * Its edge, which is all soft lobes with a crease between them, like a cauliflower: nothing about it is sharp, because
 * sharp means something else. `lobes` is how far they stand out.
 */
export function blot(q: Ctx, x: number, y: number, rx: number, ry: number, seed: number, lobes = 1): void {
  const n = Math.max(160, Math.round(Math.max(rx, ry) * 2.2));
  // The same size all the way round, however long and low it is.
  const small = Math.min(rx, ry) * lobes;
  for (let i = 0; i <= n; i++) {
    const u = (i % n) / n;
    const k = 0.74 + round(u, 5, seed) * 0.13;
    const out =
      small * (Math.abs(round(u, 11, seed + 1)) * 0.3 + Math.abs(round(u, 31, seed + 2)) * 0.12 + Math.abs(round(u, 83, seed + 3)) * 0.04);
    const [px, py] = [x + Math.cos(u * TAU) * (rx * k + out), y + Math.sin(u * TAU) * (ry * k + out)];
    if (i) q.lineTo(px, py);
    else q.moveTo(px, py);
  }
  q.closePath();
}

/** One drop of it, spread: from a stain you can hardly see to black, with a line round each. */
export function bloom(q: Ctx, x: number, y: number, rx: number, ry: number, seed: number, paper: RGB, ink: RGB, steps = 4): void {
  for (let i = 0; i < steps; i++) {
    const u = i / Math.max(1, steps - 1);
    const k = 1 - u * 0.56;
    // The wetter it was the farther it ran.
    q.beginPath();
    blot(q, x, y, rx * k, ry * k, seed + (i >> 1), 1 - u * 0.25);
    q.fillStyle = css(mix(paper, ink, 0.16 + 0.84 * u ** 1.1));
    q.fill();
    q.strokeStyle = css(mix(paper, ink, Math.min(1, 0.4 + u)), 0.75);
    q.lineWidth = 2.6 - u;
    q.lineJoin = "round";
    q.stroke();
    inkOver(q, "worn", 0.2);
  }
}

/** Black, and all one pool, however many shapes it is made of. */
export function pour(q: Ctx, color: RGB, ...shapes: readonly (() => void)[]): void {
  q.fillStyle = css(color);
  for (const shape of shapes) {
    q.beginPath();
    shape();
    q.fill();
  }
}

/** Whatever is on one side of the fold, and then the same on the other, which didn't take quite as well. */
export function folded(q: Ctx, x: number, work: () => void, faint = 0.9): void {
  q.save();
  work();
  q.restore();
  q.save();
  q.translate(x * 2, 0);
  q.scale(-1, 1);
  q.globalAlpha = faint;
  work();
  q.restore();
}

/** A long pool of it from `x0` to `x1`, lying along `y`: thick in some places and thin in others. Both ends are as thick as each other. */
export function crease(q: Ctx, x0: number, x1: number, y: number, thick: number): void {
  const edge = (u: number, seed: number) => thick * (0.55 + Math.abs(round(u, 7, seed)) * 0.55 + Math.abs(round(u, 23, seed + 1)) * 0.2);
  const n = Math.round((x1 - x0) / 4);
  q.moveTo(x0, y);
  for (let i = 0; i <= n; i++) q.lineTo(x0 + (i / n) * (x1 - x0), y - edge((i % n) / n, 21));
  for (let i = n; i >= 0; i--) q.lineTo(x0 + (i / n) * (x1 - x0), y + edge((i % n) / n, 34));
  q.closePath();
}

/** Running down from (x, y), or up if `long` is less than nothing: wide where it began, with a bead on the end. */
export function run(q: Ctx, x: number, y: number, wide: number, long: number): void {
  const way = Math.sign(long);
  const bead = wide * 0.3;
  q.moveTo(x - wide * 1.2, y);
  q.bezierCurveTo(x - wide * 0.6, y + long * 0.06, x - wide * 0.3, y + long * 0.2, x - wide * 0.16, y + long * 0.7);
  q.quadraticCurveTo(x - bead, y + long - way * bead, x - bead, y + long);
  q.bezierCurveTo(x - bead, y + long + way * bead * 1.3, x + bead, y + long + way * bead * 1.3, x + bead, y + long);
  q.quadraticCurveTo(x + bead, y + long - way * bead, x + wide * 0.16, y + long * 0.7);
  q.bezierCurveTo(x + wide * 0.3, y + long * 0.2, x + wide * 0.6, y + long * 0.06, x + wide * 1.2, y);
  q.closePath();
}

/** Flicked off a brush: small round ones, and one or two that were still moving. */
export function spatter(q: Ctx, r: Rand, [x, y]: Pt, far: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const [a, d] = [r() * TAU, far * (0.3 + r() * 0.7)];
    const s = 1.6 + r() ** 3 * 11;
    const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    q.moveTo(px + s, py);
    q.ellipse(px, py, s * (1 + r() * 0.5), s, a, 0, TAU);
  }
}
