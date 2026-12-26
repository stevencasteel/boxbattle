/** The outside of him in each of the six fights, for signs, tokens and holes cut in card. */

import type { Ctx, Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { FORMS, cornerAt } from "@/game/king/forms";

interface Outline {
  /** All the way round, from the left. */
  pts: readonly Pt[];
  /** From the middle to the farthest of them. */
  most: number;
}
const outlines = new Map<number, Outline>();
/** Worked out the first time anybody asks. */
function outlineOf(fight: number): Outline {
  let o = outlines.get(fight);
  if (!o) {
    const pts = trace(fight);
    outlines.set(fight, (o = { pts, most: Math.max(...pts.map(([x, y]) => Math.hypot(x, y))) }));
  }
  return o;
}

const at = (a: number, d: number): Pt => [Math.cos(a) * d, Math.sin(a) * d];

/** How far out he goes, every way round. */
function trace(fight: number): Pt[] {
  const f = FORMS[fight];
  const edges: [number, number, number, number][] = [];
  const add = (pts: readonly Pt[]) =>
    pts.forEach(([x, y], i) => {
      const [u, v] = pts[(i + 1) % pts.length];
      edges.push([x, y, u, v]);
    });
  for (const s of f.sheets)
    add(
      s.corners.flatMap((l, j): Pt[] =>
        l === null ? [-0.3, 0.3].map((o) => at(cornerAt(s, j) + o, 0.94)) : [at(f.limbs[l].a, f.limbs[l].reach)]
      )
    );
  if (!f.sheets.length) add(Array.from({ length: 44 }, (_, i) => at((i / 44) * TAU, Math.max(0.7, f.inner))));
  for (const l of f.limbs) {
    if (l.sheet !== undefined) continue;
    const [x, y] = at(l.a, l.root);
    const [c, s] = at(l.a + l.lean, 1);
    const w = l.wide / 2;
    const waist = f.material === "glass" && l.root < 0.5 ? 0.42 : 0;
    add([
      [x + s * w + c * waist, y - c * w + s * waist],
      [x + c * (l.reach - l.root), y + s * (l.reach - l.root)],
      [x - s * w + c * waist, y + c * w + s * waist],
      [x * 0.4, y * 0.4],
    ]);
  }
  /** As far as you can go that way before you are off him. */
  const far = (a: number): number => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let best = 0;
    for (const [x, y, u, v] of edges) {
      const [dx, dy] = [u - x, v - y];
      const d = c * dy - s * dx;
      if (Math.abs(d) < 1e-6) continue;
      const k = (x * dy - y * dx) / d;
      const t = (x * s - y * c) / d;
      if (k > best && t >= -1e-6 && t <= 1 + 1e-6) best = k;
    }
    return best;
  };
  // Every tip exactly, and the rest evenly.
  const ways = [
    ...Array.from({ length: 132 }, (_, i) => (i / 132) * TAU - Math.PI),
    ...edges.flatMap(([x, y]) => [Math.atan2(y, x) - 1e-4, Math.atan2(y, x), Math.atan2(y, x) + 1e-4]),
  ].sort((a, b) => a - b);
  return ways.map((a) => at(a, far(a)));
}

/**
 * Him, as he was in one of the fights, added to the path; `R` from the middle to the farthest of his points. `block` is
 * what he is being carved out of, and between which two angles that is still all there is. `amp` is how unsteady the knife was.
 */
export function silhouette(
  q: Ctx,
  x: number,
  y: number,
  R: number,
  fight: number,
  a = 0,
  block?: readonly [number, number],
  amp = 0
): void {
  const { pts, most } = outlineOf(fight);
  const k = R / most;
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  pts.forEach(([u, v], i) => {
    const way = block ? Math.atan2(v, u) : 0;
    const rough = block && way > block[0] && way < block[1] ? (most * (0.92 + wander(i * 0.7) * 0.05)) / Math.hypot(u, v) : 1;
    const [px, py] = [
      x + (u * c - v * s) * rough + wander(i * 0.61 + R) * amp,
      y + (u * s + v * c) * rough + wander(i * 0.53 + R + 40) * amp,
    ];
    if (i) q.lineTo(px, py);
    else q.moveTo(px, py);
  });
  q.closePath();
}
