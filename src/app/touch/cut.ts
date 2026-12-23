import { TAU } from "@/engine/math";
import { hash, wander } from "@/engine/noise";

/**
 * What lies under your thumbs, cut out of card with a pair of scissors. Everything is worked out once, about a middle
 * at 0, 0, and given back as the `d` of an SVG path.
 */

type Pt = readonly [x: number, y: number];

const path = (pts: readonly Pt[]): string => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

/** Round, the way scissors do it: a lot of short straight cuts, no two as long as each other. */
export function round(r: number, seed: number, cuts = 17): string {
  return path(
    Array.from({ length: cuts }, (_, i): Pt => {
      const a = ((i + (hash(seed + i) - 0.5) * 0.5) / cuts) * TAU;
      const q = r * (1 - hash(seed * 3 + i * 7) * 0.055);
      return [Math.cos(a) * q, Math.sin(a) * q];
    })
  );
}

/** From corner to corner, not quite straight. */
export function shape(corners: readonly Pt[], seed: number, amp = 0.9): string {
  return path(
    corners.flatMap(([x, y], i): Pt[] => {
      const [u, v] = corners[(i + 1) % corners.length];
      const len = Math.hypot(u - x, v - y) || 1;
      const n = Math.max(1, Math.round(len / 9));
      return Array.from({ length: n }, (_, j) => {
        const o = j ? wander(seed * 13.7 + i * 5.3 + j) * amp : 0;
        return [x + ((u - x) * j) / n - ((v - y) / len) * o, y + ((v - y) * j) / n + ((u - x) / len) * o];
      });
    })
  );
}

/** Your blade when you swing it: thin where it has been and full where it is going. See `slash` in art/characters/player.ts. */
export function crescent(x: number, y: number, r: number, thick: number, tail: number, head: number): string {
  const N = 14;
  const at = (i: number, q: number): Pt => {
    const a = tail + ((head - tail) * i) / N;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  };
  const width = (u: number) => thick * Math.sin(u ** 1.25 * 0.95 * Math.PI);
  const steps = Array.from({ length: N + 1 }, (_, i) => i);
  return path([
    ...steps.map((i) => at(i, r + wander(i * 0.8 + 5) * 0.4)),
    ...steps.reverse().map((i) => at(i, r - width(i / N) + wander(i * 0.9 + 31) * 0.5)),
  ]);
}

/** Scratches that fly out all round the edge, for when it is pushed into the page. */
export function scratches(r: number, long: number, seed: number, n = 12): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + hash(seed + i) * 0.5) / n) * TAU;
    const wide = 3.4 + hash(seed + i * 5) * 2;
    const far = r + long * (0.45 + hash(seed + i * 3) * 0.55);
    const p = (q: number, w: number): Pt => [Math.cos(a) * q - Math.sin(a) * w, Math.sin(a) * q + Math.cos(a) * w];
    return path([p(r, -wide / 2), p(far, -wide * 0.35), p(far - 1, wide * 0.3), p(r + 1, wide / 2)]);
  }).join("");
}
