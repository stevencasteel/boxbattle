/** His last form: black glass blades with red edges, and nothing much behind them. */

import { bladeRim, glassBlade, hubRim, bladeLength, pointsAround, bladeWidth } from "./blades";
import { fillPoints, keptPath, fillRed, serrate, tracePoints } from "./cutting";
import type { Figure } from "./figure";
import { HOLE, OBSIDIAN, STEEL, lit } from "./materials";
import { LIGHT } from "@/art/paper/fold";
import type { Ctx, Pt } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";

/** What there is behind the blades: hardly anything. */
export function glassBack(ctx: Ctx, f: Figure): void {
  const out = hubRim(f);
  fillPoints(ctx, out, css(HOLE));
  // The last few threads of steel, holding it to itself.
  ctx.strokeStyle = css(mix(STEEL.lo, HOLE, 0.35));
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 11; i++) {
    const { a, len } = f.limbs[i];
    if (len < 0.1) continue;
    ctx.moveTo(Math.cos(a + 0.2) * 38, Math.sin(a + 0.2) * 38);
    ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
  }
  ctx.stroke();
}

/** All of what is left in there, and it is looking at you. */
export function glassMiddle(ctx: Ctx, f: Figure): void {
  const n = 9;
  const pts = pointsAround(n, (i) => 50 + wander(i * 5.3) * 5, f.spin * 0.5 + 0.3);
  fillPoints(
    ctx,
    pts.map(([x, y]): Pt => [x * 1.07 + 1, y * 1.07 + 2]),
    css(HOLE)
  );
  pts.forEach((p, i) =>
    fillPoints(ctx, [[0, 0], p, pts[(i + 1) % n]], css(glint(f, ((i + 0.5) / n) * TAU + f.spin * 0.5 + 0.3, i * 0.7, 0.55)))
  );
  ctx.strokeStyle = css(OBSIDIAN.hi, 0.35);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  tracePoints(ctx, pts);
  ctx.stroke();
}

/** Black, until it isn't. The light goes round him slowly by itself, or he would only ever have the one shine. */
const glint = (f: Figure, a: number, off: number, most = 1): ReturnType<typeof lit> =>
  mix(OBSIDIAN.base, lit(OBSIDIAN, a + Math.sin(f.time * 0.8 + off) * 0.45), most);

/** One of his blades: dark, with the light in one face of it and red down one edge. */
export function glassBladeFaces(ctx: Ctx, f: Figure, i: number, lean: number): void {
  const [l, w] = [bladeLength(f, i), bladeWidth(f, i)];
  const path = bladeRim(f, i);
  const [root, a, b, tip, c, d, heel] = glassBlade(l, w);
  // The ridge it was struck along.
  const o = wander(i * 6.1) * w * 0.1;
  const [r0, r1, r2]: Pt[] = [
    [l * 0.12, o * 0.4],
    [l * 0.4, o],
    [l * 0.7, o * 0.5],
  ];
  ctx.fillStyle = css(OBSIDIAN.base);
  ctx.fill(path);
  const g = (at: number, off: number) => css(glint(f, lean + at, i * 1.3 + off));
  fillPoints(ctx, [root, a, r1, r0], g(-1.9, 0));
  fillPoints(ctx, [a, b, r2, r1], g(-1.1, 1));
  fillPoints(ctx, [b, tip, r2], g(-0.6, 2));
  fillPoints(ctx, [heel, d, r1, r0], g(1.9, 0));
  fillPoints(ctx, [d, c, r2, r1], g(1.2, 1));
  fillPoints(ctx, [c, tip, r2], g(0.7, 2));
  // Where it was struck, and the ripples going out from there.
  const [x, y, way] = i % 2 ? [l * 0.36, -w * 0.52, 1] : [l * 0.42, w * 0.5, -1];
  if (i % 3 !== 1) {
    ctx.beginPath();
    ctx.arc(x, y, w * 0.34, way > 0 ? 0.35 : -2.8, way > 0 ? 2.8 : -0.35);
    ctx.fillStyle = css(glint(f, lean + way * 0.5, i));
    ctx.fill();
  }
  ctx.lineWidth = 1.3;
  for (const [k, q] of [0.22, 0.34, 0.44].entries()) {
    if (i % 3 === 1) break;
    ctx.beginPath();
    ctx.arc(x, y, w * q, (way > 0 ? 0.5 : -2.6) + k * 0.2, (way > 0 ? 2.3 : -0.8) + k * 0.2);
    ctx.strokeStyle = css(OBSIDIAN.hi, [0.16, 0.6, 0.14][k]);
    ctx.stroke();
  }
  // The ridge itself is the hardest line on him.
  const k = clamp(0.35 + 0.65 * Math.cos(lean - LIGHT + Math.sin(f.time * 0.8 + i * 1.3) * 0.45));
  ctx.strokeStyle = css(mix(OBSIDIAN.hi, BONE, k), 0.3 + 0.7 * k);
  ctx.lineWidth = 1.2 + 1.3 * k;
  ctx.beginPath();
  ctx.moveTo(...r0);
  ctx.lineTo(...r1);
  ctx.lineTo(...r2);
  ctx.lineTo(...tip);
  ctx.stroke();
  const p = keptPath(`fine/${i}`, 0, (e) => {
    const fine = (teeth: number) => ({ teeth, deep: 4.6, rough: 0.12 });
    serrate(e, a, b, fine(4), i, 2.6);
    serrate(e, b, tip, fine(7), i + 3, 2.6);
    serrate(e, tip, c, fine(7), i + 5, 2.6);
    serrate(e, c, d, fine(4), i + 8, 2.6);
  });
  fillRed(ctx, p, f.hot);
}

/** Glass doesn't dent. It loses a scallop off the edge, and there is a crack from there to the other side. */
export function chips(ctx: Ctx, f: Figure, i: number, hurt: number): void {
  const n = f.limbs.length;
  if (((i * 5) % n) / n >= hurt) return;
  const [l, w] = [bladeLength(f, i), bladeWidth(f, i)];
  const side = i % 2 ? 1 : -1;
  const x = l * (0.44 + wander(i * 9) * 0.1);
  const y = side * w * 0.42;
  const s = w * (0.2 + hurt * 0.14);
  fillPoints(
    ctx,
    [0, 1, 2, 3, 4, 5, 6].map(
      (q): Pt => [x + Math.cos(q * 0.9) * s * (1 + wander(i * 5 + q) * 0.25), y + Math.sin(q * 0.9) * s * (1 + wander(i * 5 + q) * 0.25)]
    ),
    css(HOLE)
  );
  for (const [q, a] of [
    [1.08, 0.95],
    [1.4, 0.4],
  ] as const) {
    ctx.strokeStyle = css(OBSIDIAN.hi, a);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, s * q, side > 0 ? Math.PI + 0.3 : 0.3, side > 0 ? TAU - 0.3 : Math.PI - 0.3);
    ctx.stroke();
  }
  ctx.strokeStyle = css(mix(OBSIDIAN.hi, BONE, 0.5), 0.9);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const way of [0.5, -0.9]) {
    ctx.moveTo(x, y - side * s);
    ctx.lineTo(x + l * 0.1 * way, y - side * w * 0.42);
    ctx.lineTo(x + l * 0.24 * way, y - side * w * 0.5);
    ctx.lineTo(x + l * 0.3 * way, y - side * w * 0.68);
  }
  ctx.stroke();
}
