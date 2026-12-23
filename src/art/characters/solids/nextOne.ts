import type { Ctx } from "@/art/paper/pen";
import { cross, dot, fold, middle, sub, turned, unit, type V3 } from "@/game/court/solids/nets";
import type { Solid } from "@/game/court/solids/solid";
import { SOLIDS, type SolidKind } from "@/game/court/solids/solids";
import type { Game } from "@/game/game";
import { css } from "@/game/palette";
import { INTO, project } from "./facets";

/**
 * When one of them is spent there is the outline of the next, for a moment, round where it was. Each fits inside the one
 * after it exactly. There isn't one round the last.
 */

/** Seconds it is there. */
const STAYS = 1.1;
const GOLDEN = (1 + Math.sqrt(5)) / 2;

type Line = readonly [V3, V3];
const times = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];
const far = (p: V3, q: V3): number => Math.hypot(...sub(p, q));

/** Given the corners of one and the middles of its faces, both from its own middle: the corners of the next. */
const AROUND: Partial<Record<SolidKind, (corners: readonly V3[], faces: readonly V3[]) => V3[]>> = {
  /** Its four corners are every other corner of a cube. */
  tetrahedron: (corners) => corners.flatMap((p) => [p, times(p, -1)]),
  /** Its eight are the middles of the eight sides. */
  cube: (_, faces) => faces.map((p) => times(p, 3)),
  /** Its six are the middles of six of the thirty edges. */
  octahedron(corners) {
    const a = corners[0];
    const b = corners.find((p) => Math.abs(dot(unit(p), unit(a))) < 0.1)!;
    const c = times(unit(cross(a, b)), Math.hypot(...a));
    const at = (x: number, y: number, z: number): V3 => [0, 1, 2].map((i) => (a[i] * x + b[i] * y + c[i] * z) / GOLDEN) as unknown as V3;
    const signs = [-1, 1];
    return signs.flatMap((x) =>
      signs.flatMap((y) => [
        ...signs.map((z) => at(x, y, z)),
        at(0, x / GOLDEN, y * GOLDEN),
        at(x / GOLDEN, y * GOLDEN, 0),
        at(x * GOLDEN, 0, y / GOLDEN),
      ])
    );
  },
  /** Its twenty are the middles of the twenty sides. */
  dodecahedron(corners, faces) {
    const out = faces.map(unit);
    const near = Math.min(...out.slice(1).map((p) => far(p, out[0])));
    const [b, c] = out.filter((p) => Math.abs(far(p, out[0]) - near) < 0.01);
    const side = middle([out[0], b, out.find((p) => p !== out[0] && [out[0], b].every((q) => Math.abs(far(p, q) - near) < 0.01)) ?? c]);
    return out.map((p) => times(p, Math.hypot(...corners[0]) / Math.hypot(...side)));
  },
};

/** Every edge of the one round each of them: whichever corners are nearest to each other. */
const LINES = new Map<SolidKind, Line[]>();
for (const kind of Object.keys(AROUND) as SolidKind[]) {
  const { net } = SOLIDS[kind];
  const all = fold(
    net,
    net.leaves.slice(1).map(() => net.shut)
  ).map((f) => f.map((p) => sub(p, net.core)));
  const corners = all.flat().filter((p, i, every) => every.findIndex((q) => far(p, q) < 0.1) === i);
  const at = AROUND[kind]!(corners, all.map(middle));
  const side = Math.min(...at.slice(1).map((p) => far(p, at[0])));
  LINES.set(
    kind,
    at.flatMap((p, i) =>
      at
        .slice(i + 1)
        .filter((q) => far(p, q) < side * 1.01)
        .map((q): Line => [p, q])
    )
  );
}

export function nextOne(ctx: Ctx, g: Game, s: Solid): void {
  const lines = LINES.get(s.kind);
  if (!lines || !s.spent || s.spent > STAYS) return;
  const u = s.spent / STAYS;
  const seen = Math.min(1, u * 9) * (1 - u) ** 0.8;
  ctx.save();
  ctx.translate(s.fromX, s.fromY);
  ctx.lineCap = "round";
  ctx.setLineDash([5, 6]);
  for (const front of [false, true]) {
    ctx.beginPath();
    for (const line of lines) {
      const [a, b] = line.map((p) => turned(p, [0, 1, 0], s.spin));
      if (dot(a, INTO) + dot(b, INTO) < 0 !== front) continue;
      ctx.moveTo(...project(a));
      ctx.lineTo(...project(b));
    }
    ctx.strokeStyle = css(g.backdrop.theme.text, seen * (front ? 0.8 : 0.3));
    ctx.lineWidth = front ? 2 : 1.4;
    ctx.stroke();
  }
  ctx.restore();
}
