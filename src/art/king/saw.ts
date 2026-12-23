import { fillOf, nearer, recut, red, serrate, trace } from "./cutting";
import { bolt, torn } from "./fastenings";
import type { Figure } from "./figure";
import { HOLE, SMOKE, STEEL, lit, type Stuff } from "./materials";
import { LIGHT } from "@/art/paper/fold";
import { over, print } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, hex, mix } from "@/game/palette";

/** Once he stops being a joke: a saw, and then a saw with dark glass growing in over it. */

/** Round a saw's tooth. It leans the way he turns, and the side it leads with is the side that cuts. */
const tooth = (l: number, w: number): Pt[] => [
  [-16, -w * 0.6],
  [l * 0.42, -w * 0.2],
  [l, w * 0.3],
  [l * 0.34, w * 0.36],
  [l * 0.06, w * 0.46],
  [-16, w * 0.56],
];

export const bladeRim = (f: Figure, i: number): Path2D =>
  recut(`blade/${f.form.index}/${i}`, 0, (p) => trace(p, (f.form.material === "glass" ? flake : tooth)(long(f, i), wide(f, i))));

/** How long this one is, from where it is fixed. */
export const long = (f: Figure, i: number): number => (f.form.limbs[i].reach - f.form.limbs[i].root) * 100;

export const wide = (f: Figure, i: number): number => f.form.limbs[i].wide * 100;

/** A flake off something bigger: widest a third of the way up, and nothing about it straight. */
export const flake = (l: number, w: number): Pt[] => [
  [-4, -5],
  [l * 0.34, -w * 0.5],
  [l * 0.62, -w * 0.3],
  [l, 0],
  [l * 0.66, w * 0.27],
  [l * 0.4, w * 0.49],
  [-4, 6],
];

/** Round the middle of him, without any of them. */
export function hubRim(f: Figure): Pt[] {
  const glass = f.form.material === "glass";
  const r = f.form.inner * 100;
  return round(glass ? 26 : 44, (i) => (glass ? r * 1.56 + wander(i * 3.7) * 12 + (i % 2) * 7 : r), f.spin);
}

export const round = (n: number, d: (i: number) => number, a = 0): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [Math.cos((i / n) * TAU + a) * d(i), Math.sin((i / n) * TAU + a) * d(i)]);

/** Turned on a lathe: the shine stays where the light is, however fast he goes round. */
function ground(ctx: Ctx, f: Figure, r: number, s: Stuff): void {
  const n = 32;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = Math.cos(2 * (a - LIGHT)) * 0.5 + 0.5;
    const c = mix(mix(s.lo, s.base, 0.3), mix(s.base, s.hi, 0.95), k ** 3.2 * (Math.cos(a - LIGHT) > 0 ? 1 : 0.6));
    fillOf(
      ctx,
      [
        [0, 0],
        [Math.cos(a - 0.11) * r, Math.sin(a - 0.11) * r],
        [Math.cos(a + 0.11) * r, Math.sin(a + 0.11) * r],
      ],
      css(c)
    );
  }
  for (const [i, q] of [0.97, 0.9, 0.84, 0.77, 0.72, 0.66, 0.6].entries()) {
    ctx.beginPath();
    const a = f.spin + i * 2.1;
    ctx.arc(0, 0, r * q, a, a + 2.4 + wander(i * 4) * 1.6);
    ctx.strokeStyle = css(i % 2 ? s.hi : s.lo, 0.34);
    ctx.lineWidth = 1.3 + (i % 3) * 0.7;
    ctx.stroke();
  }
  disc(ctx, 0, 0, r);
  ctx.save();
  ctx.rotate(f.spin);
  over(ctx, "worn", 0.45);
  ctx.restore();
}

export function sawPlate(ctx: Ctx, f: Figure): void {
  const s = f.form.material === "creep" ? { ...STEEL, base: hex("#69718c"), hi: hex("#c9d0e2") } : STEEL;
  const r = f.form.inner * 100;
  ground(ctx, f, r, s);
  // A square out of it for every fight he has lost, and a strap over some of them.
  const gone = Math.min(5, f.gone);
  for (let j = 0; j < gone; j++) {
    const a = f.spin + 0.5 + (j / gone) * TAU + wander(j * 5) * 0.2;
    const [x, y] = [Math.cos(a) * r * 0.735, Math.sin(a) * r * 0.735];
    torn(ctx, x, y, 11.5, a, j + 2, s.hi);
    if (j % 3 === 1) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + 1.2);
    ctx.fillStyle = css(HOLE, 0.6);
    ctx.fillRect(-21, -2, 42, 9);
    ctx.fillStyle = css(lit(s, a + 1.2));
    ctx.fillRect(-21, -4.5, 42, 9);
    ctx.restore();
    for (const d of [-16, 16]) bolt(ctx, x + Math.cos(a + 1.2) * d, y + Math.sin(a + 1.2) * d, 2.6, s, a);
  }
  if (f.form.material === "creep") creeping(ctx, f, r);
  // What it is all bolted to.
  disc(ctx, 0, 0, 56);
  ctx.fillStyle = css(HOLE, 0.55);
  ctx.fill();
  disc(ctx, 0, 0, 53);
  ctx.fillStyle = css(mix(s.lo, s.base, 0.3));
  ctx.fill();
  ctx.strokeStyle = css(s.hi, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 52, LIGHT - 1, LIGHT + 1);
  ctx.stroke();
}

export function sawTooth(ctx: Ctx, f: Figure, i: number, lean: number): void {
  const [l, w] = [long(f, i), wide(f, i)];
  const creep = f.form.material === "creep";
  const path = bladeRim(f, i);
  ctx.fillStyle = css(lit(STEEL, lean - 0.9));
  ctx.fill(path);
  // Ground to an edge along the front of it.
  fillOf(
    ctx,
    [
      [-16, w * 0.02],
      [l * 0.36, w * 0.06],
      [l, w * 0.3],
      [l * 0.34, w * 0.36],
      [l * 0.06, w * 0.46],
      [-16, w * 0.56],
    ],
    css(lit(STEEL, lean + 1.3))
  );
  ctx.fillStyle = print(ctx, "worn");
  ctx.save();
  ctx.globalAlpha *= 0.26;
  ctx.fill(path);
  ctx.restore();
  if (creep) {
    // It started at the tips.
    const down = 0.18 + 0.3 * (0.5 + 0.5 * wander(i * 4.7));
    const ragged: Pt[] = [
      [l * (down + 0.05), w * 0.33],
      [l * (down + 0.18), w * 0.14],
      [l * (down - 0.06), 0],
      [l * (down + 0.12), -w * 0.12],
    ];
    fillOf(ctx, [[l * Math.max(0.46, down + 0.12), -w * 0.17], [l, w * 0.3], [l * 0.42, w * 0.35], ...ragged], css(lit(SMOKE, lean - 0.6)));
    fillOf(ctx, [ragged[1], [l, w * 0.3], [l * 0.42, w * 0.35], ragged[0]], css(lit(SMOKE, lean + 1.2)));
    ctx.strokeStyle = css(SMOKE.hi, 0.85);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const p of ragged) ctx.lineTo(...p);
    ctx.stroke();
  }
  const p = recut(`teeth/${f.form.index}/${i}`, 0, (e) => {
    // It bites with the front of it, and a little way over the top.
    const tip: Pt = [l, w * 0.3];
    const { sharp } = f.form;
    serrate(e, tip, nearer(tip, [l * 0.02, w * 0.48], sharp), { teeth: creep ? 4 : 3, deep: creep ? 7 : 6.5, rough: creep ? 0.35 : 0 }, i * 7, 6.5);
    serrate(e, nearer(tip, [l * 0.42, -w * 0.2], sharp), tip, { teeth: 2, deep: 5, rough: creep ? 0.35 : 0 }, i * 5, 3);
  });
  red(ctx, p, f.hot);
}

/** Dark glass, coming in over the steel from outside, like frost on a window. */
function creeping(ctx: Ctx, f: Figure, r: number): void {
  for (const [j, [a, half, deep]] of (
    [
      [0.7, 0.62, 0.5],
      [2.3, 0.42, 0.34],
      [3.9, 0.75, 0.56],
      [5.5, 0.4, 0.3],
    ] as const
  ).entries()) {
    const at = (t: number, d: number): Pt => [Math.cos(f.spin + a + t * half) * r * d, Math.sin(f.spin + a + t * half) * r * d];
    const inner = [1, 0.62, 0.36, 0.02, -0.3, -0.66, -1].map((t, i): Pt => at(t, 1 - deep * (1 - t * t) * (i % 2 ? 1.1 : 0.62) - 0.02));
    const pts = [...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => at(t, 1.005)), ...inner];
    fillOf(ctx, pts, css(lit(SMOKE, f.spin + a + 0.8)));
    // Two or three faces to it, and one of them has the light.
    fillOf(ctx, [at(-0.5, 1), inner[4], inner[3], at(0.1, 1)], css(lit(SMOKE, f.spin + a - 0.9)));
    fillOf(ctx, [at(0.3, 1), inner[2], inner[1]], css(lit(SMOKE, f.spin + a + 2.2)));
    ctx.strokeStyle = css(SMOKE.hi, 0.75);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const p of inner) ctx.lineTo(...p);
    ctx.stroke();
    if (j % 2 === 0) torn(ctx, ...at(0.1, 0.86), 7, f.spin + a, j + 9, SMOKE.hi);
  }
}

/** Steel takes a dent, and shows you where. */
export function dents(ctx: Ctx, f: Figure, hurt: number): void {
  const n = Math.ceil(hurt * 9);
  const r = f.form.inner * 100;
  for (let k = 0; k < n; k++) {
    const a = f.spin + k * 2.4 + 0.4;
    const d = r * (0.8 + wander(k * 3) * 0.1);
    const s = 8 + hurt * 8 + wander(k * 5) * 3;
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
    // The near side of it is in the dark, and the far side has the light.
    const at = (q: number, k2 = 1): Pt => [
      x + Math.cos(q) * s * k2 * (1 + wander(k * 7 + q * 2) * 0.35),
      y + Math.sin(q) * s * k2 * (1 + wander(k * 7 + q * 2) * 0.35),
    ];
    fillOf(
      ctx,
      [0, 1, 2, 3, 4, 5].map((q) => at(LIGHT + q * 1.047)),
      css(mix(STEEL.lo, HOLE, 0.45))
    );
    fillOf(ctx, [at(LIGHT + 2), at(LIGHT + 3.1), at(LIGHT + 4.2), at(LIGHT + 3.1, 0.25)], css(STEEL.hi));
    // And a scratch, from something that slid off.
    const way = a + 1.2 + wander(k * 9);
    for (const [o, c, w] of [
      [0, HOLE, 1.8],
      [1.6, STEEL.hi, 0.9],
    ] as const) {
      ctx.strokeStyle = css(c, 0.8);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(way) * s * 0.8 + o, y + Math.sin(way) * s * 0.8 + o);
      ctx.lineTo(x + Math.cos(way) * s * 2.6 + o, y + Math.sin(way) * s * 2.6 + o);
      ctx.stroke();
    }
  }
}
