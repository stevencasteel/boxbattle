import { TAU, clamp } from "@/engine/math";
import { BONE, css, hex, mix } from "@/game/palette";
import { LIGHT } from "@/art/paper/fold";
import { wander } from "@/engine/noise";
import { over, print } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import type { Figure } from "./figure";
import { HOLE, OBSIDIAN, SMOKE, STEEL, bolt, fillOf, lit, recut, red, serrate, torn, trace, type Pt, type Stuff } from "./materials";

/** Once he stops being a joke: a saw, then a saw with something growing on it, and then only that. */

const round = (n: number, d: (i: number) => number, a = 0): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [Math.cos((i / n) * TAU + a) * d(i), Math.sin((i / n) * TAU + a) * d(i)]);

/** How long this one is, from where it is fixed. */
const long = (f: Figure, i: number): number => (f.form.limbs[i].reach - f.form.limbs[i].root) * 100;
const wide = (f: Figure, i: number): number => f.form.limbs[i].wide * 100;

// --- the outsides ------------------------------------------------------------------------------------------------

/** Round a saw's tooth. It leans the way he turns, and the side it leads with is the side that cuts. */
const tooth = (l: number, w: number): Pt[] => [
  [-16, -w * 0.6],
  [l * 0.42, -w * 0.2],
  [l, w * 0.3],
  [l * 0.34, w * 0.36],
  [l * 0.06, w * 0.46],
  [-16, w * 0.56],
];

/** A flake off something bigger: widest a third of the way up, and nothing about it straight. */
const flake = (l: number, w: number): Pt[] => [
  [-4, -5],
  [l * 0.34, -w * 0.5],
  [l * 0.62, -w * 0.3],
  [l, 0],
  [l * 0.66, w * 0.27],
  [l * 0.4, w * 0.49],
  [-4, 6],
];

export const bladeRim = (f: Figure, i: number): Path2D =>
  recut(`blade/${f.form.index}/${i}`, 0, (p) => trace(p, (f.form.material === "glass" ? flake : tooth)(long(f, i), wide(f, i))));

/** Round the middle of him, without any of them. */
export function hubRim(f: Figure): Pt[] {
  const glass = f.form.material === "glass";
  const r = f.form.inner * 100;
  return round(glass ? 26 : 44, (i) => (glass ? r * 1.56 + wander(i * 3.7) * 12 + (i % 2) * 7 : r), f.spin);
}

// --- steel -------------------------------------------------------------------------------------------------------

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
    serrate(e, [l, w * 0.3], [l * 0.02, w * 0.48], { teeth: creep ? 7 : 6, deep: creep ? 7 : 6.5, rough: creep ? 0.35 : 0 }, i * 7, 6.5);
    serrate(e, [l * 0.42, -w * 0.2], [l, w * 0.3], { teeth: 4, deep: 5, rough: creep ? 0.35 : 0 }, i * 5, 3);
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

// --- glass -------------------------------------------------------------------------------------------------------

/** What there is behind the blades: hardly anything. */
export function hollow(ctx: Ctx, f: Figure): void {
  const out = hubRim(f);
  fillOf(ctx, out, css(HOLE));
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
export function heart(ctx: Ctx, f: Figure): void {
  const n = 9;
  const pts = round(n, (i) => 50 + wander(i * 5.3) * 5, f.spin * 0.5 + 0.3);
  fillOf(
    ctx,
    pts.map(([x, y]): Pt => [x * 1.07 + 1, y * 1.07 + 2]),
    css(HOLE)
  );
  pts.forEach((p, i) =>
    fillOf(ctx, [[0, 0], p, pts[(i + 1) % n]], css(glint(f, ((i + 0.5) / n) * TAU + f.spin * 0.5 + 0.3, i * 0.7, 0.55)))
  );
  ctx.strokeStyle = css(OBSIDIAN.hi, 0.35);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  trace(ctx, pts);
  ctx.stroke();
}

/** Black, until it isn't. The light goes round him slowly by itself, or he would only ever have the one shine. */
const glint = (f: Figure, a: number, off: number, most = 1): ReturnType<typeof lit> =>
  mix(OBSIDIAN.base, lit(OBSIDIAN, a + Math.sin(f.time * 0.8 + off) * 0.45), most);

export function shardOf(ctx: Ctx, f: Figure, i: number, lean: number): void {
  const [l, w] = [long(f, i), wide(f, i)];
  const path = bladeRim(f, i);
  const [root, a, b, tip, c, d, heel] = flake(l, w);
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
  fillOf(ctx, [root, a, r1, r0], g(-1.9, 0));
  fillOf(ctx, [a, b, r2, r1], g(-1.1, 1));
  fillOf(ctx, [b, tip, r2], g(-0.6, 2));
  fillOf(ctx, [heel, d, r1, r0], g(1.9, 0));
  fillOf(ctx, [d, c, r2, r1], g(1.2, 1));
  fillOf(ctx, [c, tip, r2], g(0.7, 2));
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
  const p = recut(`fine/${i}`, 0, (e) => {
    const fine = (teeth: number) => ({ teeth, deep: 4.6, rough: 0.12 });
    serrate(e, a, b, fine(4), i, 2.6);
    serrate(e, b, tip, fine(7), i + 3, 2.6);
    serrate(e, tip, c, fine(7), i + 5, 2.6);
    serrate(e, c, d, fine(4), i + 8, 2.6);
  });
  red(ctx, p, f.hot);
}

// --- hurt --------------------------------------------------------------------------------------------------------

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

/** Glass doesn't dent. It loses a scallop off the edge, and there is a crack from there to the other side. */
export function chips(ctx: Ctx, f: Figure, i: number, hurt: number): void {
  const n = f.limbs.length;
  if (((i * 5) % n) / n >= hurt) return;
  const [l, w] = [long(f, i), wide(f, i)];
  const side = i % 2 ? 1 : -1;
  const x = l * (0.44 + wander(i * 9) * 0.1);
  const y = side * w * 0.42;
  const s = w * (0.2 + hurt * 0.14);
  fillOf(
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
