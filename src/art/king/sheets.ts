import { clamp } from "@/engine/math";
import type { SheetShape } from "@/game/king/forms";
import { cornerAt } from "@/game/king/forms";
import { BONE, INK, css, hex, mix } from "@/game/palette";
import { LIGHT } from "@/art/paper/fold";
import { wander } from "@/engine/noise";
import { cut, over, print } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";
import type { Figure } from "./figure";
import {
  BRICK,
  CARD,
  HOLE,
  KRAFT,
  PLUM,
  ROSE,
  TAPE,
  TIN,
  bake,
  bolt,
  fillOf,
  lit,
  pin,
  recut,
  red,
  serrate,
  staple,
  stitches,
  tape,
  torn,
  trace,
  type Pt,
  type Stuff,
} from "./materials";

/** While he is still a square, or two of them: cardboard, then whatever paint he could find, then tin. */

/** Where a sheet's corners have got to. They are limbs, so each of them is on its own springs. */
function cornersOf(f: Figure, s: SheetShape): { at: Pt; gone: number }[] {
  return s.corners.map((l, j) => {
    const a = l === null ? cornerAt(s, j) + f.spin : f.limbs[l].a + Math.max(-0.3, Math.min(0.3, f.limbs[l].bend * 0.6));
    const len = l === null ? 0 : f.limbs[l].len;
    const d = (l === null ? 1.22 : f.form.limbs[l].reach) * 100 * (len > 1 ? 0.45 + len * 0.55 : 1);
    return { at: [Math.cos(a) * d, Math.sin(a) * d], gone: clamp(1 - len) };
  });
}

/** Round the outside of it. A corner that isn't there is a ragged place where it was. */
const rim = (cs: ReturnType<typeof cornersOf>, seed: number): Pt[] => ends(cs, seed).flat();
function ends(cs: ReturnType<typeof cornersOf>, seed: number): Pt[][] {
  return cs.map(({ at: [x, y], gone }, j): Pt[] => {
    if (gone < 0.02) return [[x, y]];
    const [p, n] = [cs[(j + 3) % 4].at, cs[(j + 1) % 4].at];
    const k = gone * 0.33;
    const [a, b]: Pt[] = [
      [x + (p[0] - x) * k, y + (p[1] - y) * k],
      [x + (n[0] - x) * k, y + (n[1] - y) * k],
    ];
    const rough = (u: number, i: number): Pt => [
      a[0] + (b[0] - a[0]) * u + wander(seed + j * 5 + i * 2.7) * 9 * gone,
      a[1] + (b[1] - a[1]) * u + wander(seed + j * 7 + i * 3.1) * 9 * gone,
    ];
    return [a, rough(0.25, 1), rough(0.45, 2), rough(0.72, 3), b];
  });
}

export function sheetRim(f: Figure, i: number): Pt[] {
  return rim(cornersOf(f, f.form.sheets[i]), i * 11);
}

/** Which of the eight squares round his eye have been torn out, in the order they went. */
const TORN = [6, 1, 8, 3];

/** What each of them is cut from. No two next to each other came off the same box. */
const QUILT: Record<"card" | "paint" | "tin", readonly Stuff[]> = {
  card: [CARD, KRAFT, CARD, KRAFT, CARD, CARD, CARD, CARD, KRAFT],
  paint: [CARD, PLUM, KRAFT, BRICK, CARD, ROSE, CARD, KRAFT, PLUM],
  tin: [BRICK, CARD, PLUM, CARD, CARD, KRAFT, KRAFT, PLUM, CARD],
};

type Boxes = "card" | "paint" | "tin";

/** Nine squares of box, sewn together, some of them torn out again. Lying straight, and going on past the edges. */
function patchwork(q: Ctx, make: Boxes, gone: number): void {
  const h = 86;
  const at = (u: number, v: number): Pt => [u * h, v * h];
  const out = (c: number) => (c ? 0.3 : 0);
  for (let n = 0; n < 9; n++) {
    const [cx, cy] = [n % 3, Math.floor(n / 3)];
    const e = (k: number) => wander(n * 7.1 + k * 3.3) * 0.055;
    const [u0, v0] = [(cx * 2) / 3 - 1, (cy * 2) / 3 - 1];
    const [l, t, r, b] = [
      u0 - 0.02 - out(+(cx === 0)),
      v0 - 0.02 - out(+(cy === 0)),
      u0 + 0.69 + out(+(cx === 2)),
      v0 + 0.69 + out(+(cy === 2)),
    ];
    const cell = [at(l + e(1), t + e(2)), at(r + e(3), t + e(4)), at(r + e(5), b + e(6)), at(l + e(7), b + e(8))];
    const s = QUILT[make][n];
    q.save();
    q.translate(1.5, 3);
    fillOf(q, cell, "rgb(0 0 0 / 0.26)");
    q.restore();
    fillOf(q, cell, css(mix(s.base, n % 2 ? s.hi : s.lo, 0.16 + 0.3 * Math.abs(wander(n * 5.3)))));
    q.save();
    q.clip();
    printed(q, make, n, at, s, u0, v0);
    q.restore();
    // The grain of each runs its own way.
    q.save();
    q.beginPath();
    trace(q, cell);
    q.rotate(n % 2 ? Math.PI / 2 : 0);
    over(q, "drag", 0.4);
    over(q, "worn", 0.5);
    q.restore();
    q.strokeStyle = css(mix(s.hi, BONE, 0.2), 0.5);
    q.lineWidth = 1.1;
    q.stroke();
  }
  q.beginPath();
  for (const t of [-1 / 3, 1 / 3]) {
    stitches(q, at(t, -1.1), at(t, 1.1), 13, 5.6, t * 9);
    stitches(q, at(-1.1, t), at(1.1, t), 13, 5.6, t * 9 + 40);
  }
  q.lineCap = "round";
  q.save();
  q.translate(0.8, 1.6);
  q.strokeStyle = css(INK, 0.4);
  q.lineWidth = 2.2;
  q.stroke();
  q.restore();
  q.strokeStyle = css(TAPE, 0.95);
  q.stroke();
  for (let j = 0; j < gone; j++) {
    const n = TORN[j];
    const [x, y] = at(((n % 3) - 1) * 0.66, (Math.floor(n / 3) - 1) * 0.66);
    torn(q, x, y, 21, 0.1, n, KRAFT.hi);
    mending(q, x, y, 0, j);
  }
}

export function quilt(ctx: Ctx, f: Figure, i: number, torn: number): void {
  const cs = cornersOf(f, f.form.sheets[i]);
  const out = rim(cs, i * 11);
  const make = f.form.material as Boxes;
  const gone = Math.min(torn, TORN.length);
  const path = new Path2D();
  cut(path as unknown as Ctx, out, 1.7, f.seed + i, 22);

  // It has a thickness, and you can see what is in it.
  ctx.save();
  ctx.translate(3.4, 6.4);
  ctx.fillStyle = css(mix(KRAFT.hi, KRAFT.base, 0.4));
  ctx.fill(path);
  ctx.lineWidth = 5;
  ctx.setLineDash([2.2, 3.4]);
  ctx.strokeStyle = css(KRAFT.lo, 0.85);
  ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = bake(ctx, `quilt/${make}/${gone}`, f.spin, (q) => patchwork(q, make, gone));
  ctx.fill(path);
  sunned(ctx, path);
  ctx.strokeStyle = css(CARD.lo, 0.9);
  ctx.lineWidth = 1.6;
  ctx.stroke(path);
  // Bent, and bent back. The corners of a box always go first.
  ctx.strokeStyle = css(KRAFT.hi, 0.8);
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const {
    at: [x, y],
    gone: k,
  } of cs)
    if (k < 0.4)
      for (const d of [0.86, 0.79]) {
        ctx.moveTo(x * d - y * 0.09 * (1.9 - d), y * d + x * 0.09 * (1.9 - d));
        ctx.lineTo(x * d + y * 0.07, y * d - x * 0.07);
      }
  ctx.stroke();
  if (make === "card" && cs[3].gone < 0.3) {
    const [[a, b], [c, d]] = [cs[3].at, cs[0].at];
    tape(ctx, a + (c - a) * 0.12 + 5, b + (d - b) * 0.12, f.spin + 0.5, 40, 12, 5);
  }
}

/** The light stays where it is while he goes round: warm across the top of him, and dark along the bottom. */
function sunned(ctx: Ctx, path: Path2D): void {
  const [x, y] = [Math.cos(LIGHT) * 100, Math.sin(LIGHT) * 100];
  const g = ctx.createLinearGradient(x, y, -x, -y);
  g.addColorStop(0, css(TAPE, 0.26));
  g.addColorStop(0.45, css(TAPE, 0.001));
  g.addColorStop(0.5, css(CARD.lo, 0.001));
  g.addColorStop(1, css(CARD.lo, 0.6));
  ctx.fillStyle = g;
  ctx.fill(path);
}

/** What was on the box, or what he has put on it since. */
function printed(ctx: Ctx, make: string, n: number, at: (u: number, v: number) => Pt, s: Stuff, u0: number, v0: number): void {
  const ink = css(mix(s.lo, INK, 0.2), 0.5);
  if (make === "card") {
    if (n !== 2 && n !== 3) return;
    // Half of a line that went all the way round something else.
    ctx.strokeStyle = ink;
    ctx.lineWidth = n === 2 ? 5 : 3;
    ctx.beginPath();
    for (const o of n === 2 ? [0.2, 0.34] : [0.42]) {
      ctx.moveTo(...at(u0 + (n === 2 ? 0 : o), v0 + (n === 2 ? o : 0)));
      ctx.lineTo(...at(u0 + (n === 2 ? 0.7 : o + 0.05), v0 + (n === 2 ? o + 0.05 : 0.7)));
    }
    ctx.stroke();
    return;
  }
  if (n === 3 || n === 8) {
    ctx.strokeStyle = css(TAPE, 0.72);
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    for (let q = -3; q < 5; q++) {
      ctx.moveTo(...at(u0 + q * 0.19, v0));
      ctx.lineTo(...at(u0 + q * 0.19 + 0.42, v0 + 0.7));
    }
    ctx.stroke();
  } else if (n === 1 || n === 5) {
    ctx.fillStyle = css(n === 1 ? ROSE.hi : PLUM.base, 0.85);
    ctx.beginPath();
    for (let q = 0; q < 9; q++) {
      const [x, y] = at(u0 + 0.1 + (q % 3) * 0.24 + wander(q + n) * 0.03, v0 + 0.1 + Math.floor(q / 3) * 0.24 + wander(q * 2 + n) * 0.03);
      ctx.moveTo(x + 4.6, y);
      ctx.arc(x, y, 4.6, 0, 7);
    }
    ctx.fill();
  }
}

/** Over the place where one was. The first is nearly neat. */
function mending(ctx: Ctx, x: number, y: number, a: number, j: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + j * 0.4);
  ctx.beginPath();
  for (let i = 0; i < 4 - (j % 2); i++) {
    const o = -17 + i * 11.5;
    ctx.moveTo(o + wander(j * 9 + i) * 4, -22);
    ctx.lineTo(o + 5 + wander(j * 5 + i) * 4, 22);
  }
  ctx.strokeStyle = css(TAPE, 0.92);
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.restore();
  tape(ctx, x, y + (j % 2 ? 13 : -11), a + 0.16 - j * 0.5, 54, 11, j);
}

/** Everything on the tin that isn't its shape: how it was rolled, and rusted, and what has been driven through it. */
function battered(q: Ctx, gone: number): void {
  const on = (j: number, t: number, d: number): Pt => {
    const [a, b] = [j, j + 1].map((v) => -Math.PI * 0.75 + v * (Math.PI / 2) + 0.8);
    return [(Math.cos(a) + (Math.cos(b) - Math.cos(a)) * t) * 122 * d, (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * t) * 122 * d];
  };
  q.save();
  q.beginPath();
  q.rect(-150, -150, 300, 300);
  q.rotate(0.8);
  over(q, "gleam", 0.45);
  over(q, "worn", 0.55);
  q.restore();
  for (let j = 0; j < 4; j++) {
    // Rust, where it was cut.
    q.strokeStyle = css(hex("#7c3a2c"), 0.5);
    q.lineWidth = 12;
    q.setLineDash([31, 17, 12, 40]);
    q.beginPath();
    q.moveTo(...on(j, 0, 1.02));
    q.lineTo(...on(j, 1, 1.02));
    q.stroke();
    q.setLineDash([]);
    // The edge of it, turned over.
    for (const [d, c, w] of [
      [0.95, css(TIN.lo, 0.8), 2.4],
      [0.915, css(TIN.hi, 0.75), 1.8],
    ] as const) {
      q.strokeStyle = c;
      q.lineWidth = w;
      q.beginPath();
      q.moveTo(...on(j, 0.06, d));
      q.lineTo(...on(j, 0.94, d));
      q.stroke();
    }
    for (let t = 0.24; t < 0.84; t += 0.17)
      staple(
        q,
        ...on(j, t + wander(j * 9 + t * 20) * 0.03, 0.85),
        0.8 - Math.PI / 2 + j * (Math.PI / 2) + Math.PI / 2 + wander(j * 4 + t * 30) * 0.5,
        13
      );
  }
  const holes: readonly Pt[] = [
    [-46, 30],
    [48, 34],
    [44, -40],
    [-52, -18],
  ];
  for (let j = 0; j < gone; j++) {
    const [x, y] = holes[j];
    torn(q, x, y, 17, 0.3 + j, j + 3, TIN.hi);
    for (const k of [-1, 0, 1]) staple(q, x + Math.cos(j) * k * 11, y + Math.sin(j) * k * 11, j + Math.PI / 2 + k * 0.2, 36);
  }
  bolt(q, 4, -58, 5, TIN, 0);
  bolt(q, -14, 60, 5, TIN, 1);
}

/** The second square: off a roof, or a biscuit tin. Bent in where the light finds it, and stapled to the first. */
export function tinSheet(ctx: Ctx, f: Figure, i: number, torn: number): void {
  const corners = ends(cornersOf(f, f.form.sheets[i]), i * 11);
  const path = new Path2D();
  trace(path, corners.flat());
  ctx.save();
  ctx.translate(4, 7);
  ctx.fillStyle = "rgb(0 0 0 / 0.4)";
  ctx.fill(path);
  ctx.restore();
  // A face to every edge, and each of them dented again.
  const mid: Pt = [Math.cos(f.spin + 1) * 9, Math.sin(f.spin + 1) * 9];
  corners.forEach((c, j) => {
    const [p, q] = [c[c.length - 1], corners[(j + 1) % 4][0]];
    if (c.length > 1) fillOf(ctx, [mid, ...c], css(lit(TIN, Math.atan2(c[2][1], c[2][0]))));
    const m: Pt = [(p[0] + q[0]) * 0.36 + wander(j * 3) * 8, (p[1] + q[1]) * 0.36 + wander(j * 5) * 8];
    const lean = Math.atan2(p[1] + q[1], p[0] + q[0]);
    fillOf(ctx, [mid, p, m], css(lit(TIN, lean - 0.75)));
    fillOf(ctx, [mid, m, q], css(lit(TIN, lean + 0.8)));
    fillOf(ctx, [p, q, m], css(lit(TIN, lean + Math.PI)));
  });
  const gone = Math.min(torn, 4);
  ctx.fillStyle = bake(ctx, `tin/${gone}`, f.spin, (q) => battered(q, gone));
  ctx.fill(path);
}

/** The torn red edges of whichever of a sheet's corners have been made to hurt. */
export function reddened(ctx: Ctx, f: Figure, i: number, which: readonly number[]): void {
  const cs = cornersOf(f, f.form.sheets[i]);
  const p = new Path2D();
  for (const j of which) {
    const { at: c, gone } = cs[j];
    if (gone > 0.7) continue;
    const [b, n] = [cs[(j + 3) % 4].at, cs[(j + 1) % 4].at];
    const from = (q: Pt, k: number): Pt => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k];
    serrate(p, from(b, 0.34), c, { teeth: 5, deep: 8, rough: 0.8 }, f.seed + j * 3, 5);
    serrate(p, c, from(n, 0.27), { teeth: 4, deep: 8, rough: 0.8 }, f.seed + j * 5, 5);
  }
  red(ctx, p, f.hot);
}

/** One of the points he has stuck on, in its own space: `x` is outwards, from where it is fixed. */
export interface Stuck {
  i: number;
  long: number;
  wide: number;
  stuff: Stuff;
  crooked: boolean;
}

export const stuckRim = (f: Figure, q: Stuck): Path2D =>
  recut(`stuck/${f.form.index}/${q.i}`, f.time, (p, seed) =>
    cut(
      p as unknown as Ctx,
      [
        [-12, -q.wide / 2],
        [q.long, q.wide * 0.04],
        [-12, q.wide / 2],
      ],
      1.5,
      seed + q.i,
      15
    )
  );

/** Cut out with safety scissors, and one side of it painted. */
export function stuck(ctx: Ctx, f: Figure, q: Stuck, lean: number): void {
  const { long, wide, stuff } = q;
  const path = stuckRim(f, q);
  ctx.save();
  ctx.translate(2, 4);
  ctx.fillStyle = css(mix(stuff.hi, KRAFT.base, 0.5));
  ctx.fill(path);
  ctx.restore();
  ctx.fillStyle = css(lit(stuff, lean - 1));
  ctx.fill(path);
  // Folded down the middle once, to make it stand up.
  fillOf(
    ctx,
    [
      [-12, 0],
      [long, wide * 0.04],
      [-12, wide / 2],
    ],
    css(lit(stuff, lean + 1.1), 0.85)
  );
  ctx.save();
  if (stuff === PLUM) {
    ctx.strokeStyle = css(TAPE, 0.7);
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let x = 4; x < long - 8; x += 17) {
      const half = (w: number) => (wide / 2) * (1 - (x + w + 12) / (long + 12));
      ctx.moveTo(x - 5, -half(-5));
      ctx.lineTo(x + 5, half(5));
    }
    ctx.stroke();
  }
  ctx.fillStyle = print(ctx, "drag");
  ctx.globalAlpha *= 0.42;
  ctx.fill(path);
  ctx.fillStyle = print(ctx, "worn");
  ctx.fill(path);
  ctx.restore();
  // The first one he painted properly. He has been in more of a hurry since.
  const edge = q.crooked ? { teeth: 5, deep: 8.5, rough: 0.45 } : { teeth: 7, deep: 9, rough: 0.95 };
  const p = recut(`edge/${f.form.index}/${q.i}`, f.time, (e, seed) =>
    serrate(e, [-4, -wide * 0.46], [long, wide * 0.04], edge, q.i * 9 + seed * 0.01, 7)
  );
  red(ctx, p, f.hot);
  if (!q.crooked) serrateOther(ctx, f, q);
}

function serrateOther(ctx: Ctx, f: Figure, { i, long, wide }: Stuck): void {
  const p = recut(`edge2/${f.form.index}/${i}`, f.time, (e, seed) =>
    serrate(e, [long, wide * 0.04], [long * 0.45, wide * 0.27], { teeth: 4, deep: 6.5, rough: 1 }, i * 5 + seed * 0.01, 5)
  );
  red(ctx, p, f.hot);
}

/** What holds one on. It goes over both, so it is drawn when they have been. */
export function fastened(ctx: Ctx, q: Stuck): void {
  if (q.crooked) {
    // The same two bits of tape, all the way through.
    tape(ctx, -5, 1, Math.PI / 2 + 0.2, q.wide * 1.24, 11, 2);
    tape(ctx, -8, q.wide * 0.3, 0.62, 32, 10, 7);
    return;
  }
  if (q.wide > 80) tape(ctx, 10, q.wide * 0.02, Math.PI / 2 - 0.16, q.wide * 0.78, 12, q.i);
  else pin(ctx, 6, -q.wide * 0.2, 2.8, hex("#e9c9b0"));
  pin(ctx, 6, q.wide * 0.3, 3.5, hex("#e7b9bf"));
}

/** Coming apart: slits, with pale lips to them, from the edge in. */
export function tears(ctx: Ctx, f: Figure, hurt: number): void {
  const pts = sheetRim(f, f.form.sheets.length - 1);
  const n = Math.ceil(hurt * 9);
  const metal = f.form.material === "tin";
  for (let k = 0; k < n; k++) {
    const j = (k * 3) % pts.length;
    const [a, b] = [pts[j], pts[(j + 1) % pts.length]];
    const u = 0.3 + 0.4 * (0.5 + 0.5 * wander(k * 7.7));
    const [x, y] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const long = 0.26 + hurt * 0.2 + wander(k * 3) * 0.06;
    const side = 2 + hurt * 4;
    const d = Math.hypot(x, y);
    const at = (t: number, o: number): Pt => [
      x * (1.03 - t * long) - (y / d) * (o + wander(k * 5 + t * 9) * 7 * t),
      y * (1.03 - t * long) + (x / d) * (o + wander(k * 5 + t * 9) * 7 * t),
    ];
    const slit = (w: number) => [at(0, -w), at(0.4, -w * 0.7), at(0.7, -w * 0.4), at(1, 0), at(0.7, w * 0.4), at(0.4, w * 0.7), at(0, w)];
    fillOf(ctx, slit(side + 2.6), css(metal ? TIN.hi : KRAFT.hi));
    fillOf(ctx, slit(side), css(HOLE));
  }
}
