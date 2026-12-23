import { TAU } from "@/engine/math";

/**
 * Flat patterns, and what they fold into. A pattern is true polygons, each joined to another along one of its own
 * edges; folding it is turning each about that edge, and nothing else. All of it lies on the ground, y = 0, with
 * the first face in the middle, and folds upwards, which is minus. The third number goes away from you.
 */
export type V3 = readonly [number, number, number];

interface Leaf {
  pts: readonly V3[];
  /** What it is joined to, and how far either side of it the crease reaches. The first is joined to nothing. */
  on: number;
  a: V3;
  /** Along the crease, one long. */
  along: V3;
}

export interface Net {
  leaves: readonly Leaf[];
  /** How far every crease has turned when it is shut, in radians. */
  shut: number;
  /** The middle of it then. */
  core: V3;
  /** Which way is up in it, if it is going to stand on a point: the axis to turn it about, and how far. */
  stand: { axis: V3; turn: number };
  /** The length of an edge, and how tall it stands. */
  side: number;
  tall: number;
}

export const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const times = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];
export const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
export const unit = (p: V3): V3 => times(p, 1 / (Math.hypot(...p) || 1));
export const middle = (pts: readonly V3[]): V3 => times(pts.reduce(add), 1 / pts.length);

/** Turned about a line through the origin. */
export function turned(p: V3, axis: V3, a: number): V3 {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const x = cross(axis, p);
  const k = dot(axis, p) * (1 - c);
  return [p[0] * c + x[0] * s + axis[0] * k, p[1] * c + x[1] * s + axis[1] * k, p[2] * c + x[2] * s + axis[2] * k];
}

/** The same shape again on the other side of one of its edges. Edge 0 of the new one is the crease. */
function beside(pts: readonly V3[], edge: number): Leaf {
  const n = pts.length;
  const [a, b] = [pts[edge], pts[(edge + 1) % n]];
  const along = unit(sub(a, b));
  const across = (p: V3): V3 => {
    const d = sub(p, a);
    return add(a, sub(times(along, 2 * dot(d, along)), d));
  };
  return { pts: Array.from({ length: n }, (_, i) => across(pts[(edge + 1 - i + n) % n])), on: 0, a, along };
}

const regular = (n: number, side: number): V3[] =>
  Array.from({ length: n }, (_, i): V3 => {
    const a = ((i + 0.5) / n) * TAU + Math.PI / 2;
    const r = side / 2 / Math.sin(Math.PI / n);
    return [Math.cos(a) * r, 0, Math.sin(a) * r];
  });

/** A flat pattern, written down. */
interface Pattern {
  /** How many corners each face has. They are all the same. */
  corners: number;
  /** The length of an edge. */
  side: number;
  /** How far every crease has turned when it is shut, in radians. */
  shut: number;
  /** What each face after the first is joined to, and along which of its edges. */
  joins: readonly (readonly [face: number, edge: number])[];
  /** Whether it stands on a point, and not on its first face. */
  onPoint?: boolean;
}

/** The faces laid out from that, and everything about the shape they shut into. */
export function netOf({ corners, side, shut, joins, onPoint }: Pattern): Net {
  const leaves: Leaf[] = [{ pts: regular(corners, side), on: -1, a: [0, 0, 0], along: [1, 0, 0] }];
  for (const [on, edge] of joins) leaves.push({ ...beside(leaves[on].pts, edge), on });
  const flat = { leaves, shut, side, core: [0, 0, 0] as V3, stand: { axis: [1, 0, 0] as V3, turn: 0 }, tall: 0 };
  const faces = fold(
    flat,
    joins.map(() => shut)
  );
  const all = faces.flat();
  const core = middle(all);
  if (!onPoint) return { ...flat, core, tall: Math.max(...all.map((p) => -p[1])) };
  const up = unit(sub(faces[0][0], core));
  return {
    ...flat,
    core,
    tall: 2 * Math.hypot(...sub(faces[0][0], core)),
    stand: { axis: unit(cross(up, [0, 1, 0])), turn: Math.acos(up[1]) },
  };
}

/** Every face, with each crease turned this far. */
export function fold({ leaves }: Pick<Net, "leaves">, bends: readonly number[]): V3[][] {
  return leaves.map((leaf, i) =>
    leaf.pts.map((p) => {
      for (let j = i; j > 0; j = leaves[j].on) p = add(leaves[j].a, turned(sub(p, leaves[j].a), leaves[j].along, bends[j - 1]));
      return p;
    })
  );
}
