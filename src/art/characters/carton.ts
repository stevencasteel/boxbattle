import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { clamp, easeOut, lerp } from "@/engine/math";
import { FLIGHT, OPENING, type Carton, type Guest } from "@/game/story/carton";
import type { Game } from "@/game/game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";
import { FLOOR } from "@/game/tuning";
import { eyes, square } from "./player";
import { wander } from "@/engine/noise";

/** The only thing here with an inside. Seen from a little above and a little to one side. */
type V3 = readonly [number, number, number];
const [YAW, PITCH] = [0.36, 0.42];
const [CY, SY, CP, SP] = [Math.cos(YAW), Math.sin(YAW), Math.cos(PITCH), Math.sin(PITCH)];

/** One side: a corner, the way along, the way across, and which way is in. */
interface Side {
  o: V3;
  u: V3;
  v: V3;
  n: V3;
}
const on = ({ o, u, v, n }: Side, a: number, b: number, h = 0): V3 =>
  [0, 1, 2].map((i) => o[i] + u[i] * a + v[i] * b + n[i] * h) as unknown as V3;

/** Where each of the six is, for how far up they all are. The bottom is a unit square; the lid hangs off the back. */
function sides(up: readonly number[]): Side[] {
  const at = (i: number): [number, number] => [Math.cos((up[i] * Math.PI) / 2), Math.sin((up[i] * Math.PI) / 2)];
  const [[lc, ls], [rc, rs], [bc, bs], [fc, fs]] = [at(1), at(2), at(3), at(4)];
  const t = ((up[3] + up[5]) * Math.PI) / 2;
  const back: Side = { o: [0, 0, 1], u: [0, bs, bc], v: [1, 0, 0], n: [0, bc, -bs] };
  return [
    { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], n: [0, 1, 0] },
    { o: [0, 0, 0], u: [-lc, ls, 0], v: [0, 0, 1], n: [ls, lc, 0] },
    { o: [1, 0, 0], u: [rc, rs, 0], v: [0, 0, 1], n: [-rs, rc, 0] },
    back,
    { o: [0, 0, 0], u: [0, fs, -fc], v: [1, 0, 0], n: [0, fc, fs] },
    { o: on(back, 1, 0), u: [0, Math.sin(t), Math.cos(t)], v: [1, 0, 0], n: [0, Math.cos(t), -Math.sin(t)] },
  ];
}

export function carton(ctx: Ctx, g: Game, c: Carton, floor: number = FLOOR): void {
  if (!c.here) return;
  const S = c.size;
  // Flat out it has to lie a little farther back, to be on the floor at all.
  const back = 1 - clamp(c.up[4]);
  const to = ([x, y, z]: V3): [number, number] => {
    const [a, b] = [(x - 0.5) * CY + (z - 0.5) * SY, -(x - 0.5) * SY + z * CY];
    return [a * S, -(y * CP + (b + SY * 0.5 + back * 1.05) * SP) * S];
  };
  /** Is the inside of it turned towards us? */
  const inside = ({ n }: Side) => n[1] * SP - (n[2] * CY - n[0] * SY) * CP > 0;
  const all = sides(c.up);

  ctx.save();
  ctx.translate(c.x, floor);
  const quad = (pts: readonly V3[]) => {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...to(p));
    ctx.closePath();
  };
  if (!c.sheets.length || c.laid) {
    ctx.fillStyle = css(INK, 0.2);
    quad([
      [-0.05, 0, -0.1],
      [1.25, 0, -0.1],
      [1.5, 0, 0.9],
      [0.2, 0, 1],
    ]);
    if (back < 0.5) ctx.fill();
  }
  ctx.scale(1 + c.sq * 0.6, 1 - c.sq);

  const panel = (i: number) => {
    const s = c.sheets[i];
    const side = all[i];
    const t = s ? s.t - FLIGHT : OPENING;
    if (t < 0) return;
    const lit = shade(side, inside(side), c.yours ? g.backdrop.theme.player : (c.card ?? undefined));
    // With no bottom to it there is only the dark, and what light there is on the lid.
    const color = inside(side) && i !== 5 ? mix(lit, i ? [44, 34, 40] : [20, 15, 20], c.deep) : lit;
    opening(ctx, (a, b, h) => to(on(side, a, b, h)), clamp(t / OPENING), color, i, c.yours || c.card ? INK : RED);
  };
  const order = [0, 3, 1, 2, 4, 5];
  for (const i of order) if (inside(all[i])) panel(i);
  for (const [q, mine] of [
    [c.him, false],
    [c.you, true],
  ] as const)
    if (q.in) head(ctx, g, c, q, mine);
  for (const i of order) if (!inside(all[i])) panel(i);
  if (c.awake) {
    // It has a front, and that is where you are looking out of it.
    const [x, y] = to(on(all[4], 0.54, 0.5));
    eyes(ctx, x, y, S / 46, c.you.lookX, 0, c.you.blink < 0 ? 0.1 : c.awake, INK);
  }
  ctx.restore();

  for (const [i, s] of c.sheets.entries()) {
    if (s.t >= FLIGHT) continue;
    const u = Math.max(0, s.t) / FLIGHT;
    const [x, y] = to(on(all[i], 0.06, 0.06));
    const k = u * u * (3 - 2 * u);
    leaf(
      ctx,
      lerp(s.from[0], c.x + x, k),
      lerp(s.from[1], floor + y, k) - Math.sin(u * Math.PI) * 150,
      12,
      wander(i * 3 + g.time * 2) * 1.2 * (1 - u),
      u * 9 + i,
      0
    );
  }
}

/** Paper, in this light: paler on top, darker down the side, and darker again indoors. */
function shade({ n }: Side, inner: boolean, of?: RGB): RGB {
  const out: V3 = inner ? n : [-n[0], -n[1], -n[2]];
  const lit = out[1] * 0.75 - out[0] * 0.5 - out[2] * 0.25;
  if (of) return mix(mix(of, BONE, clamp(lit) * 0.34), INK, clamp(0.3 - lit * 0.42) + (inner ? 0.34 : 0));
  return mix(mix(BONE, [255, 252, 244], clamp(lit) * 0.6), [150, 128, 118], clamp(0.32 - lit * 0.42) + (inner ? 0.1 * (1 - n[1]) : 0));
}

/**
 * It was folded small, three times each way. It comes undone a fold at a time, and every fold leaves a line. `t`
 * is how far along that is.
 */
function opening(
  ctx: Ctx,
  at: (a: number, b: number, h: number) => [number, number],
  t: number,
  color: RGB,
  seed: number,
  crease: RGB
): void {
  const step = t * 6;
  const done = Math.min(6, Math.floor(step));
  const long = 0.125 * 2 ** Math.ceil(done / 2);
  const wide = 0.125 * 2 ** Math.floor(done / 2);
  const face = (pts: [number, number][], c: RGB) => {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...p);
    ctx.closePath();
    ink(ctx, c, 0.16);
    ctx.strokeStyle = css(INK, 0.78);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  face([at(0, 0, 0), at(long, 0, 0), at(long, wide, 0), at(0, wide, 0)], color);
  // The lines it was folded along, still a little red from where it has been.
  ctx.beginPath();
  for (const q of [0.25, 0.5, 0.75]) {
    if (q < long) {
      ctx.moveTo(...at(q, 0, 0));
      ctx.lineTo(...at(q + wander(seed + q * 9) * 0.01, wide, 0));
    }
    if (q < wide) {
      ctx.moveTo(...at(0, q, 0));
      ctx.lineTo(...at(long, q + wander(seed * 3 + q * 9) * 0.01, 0));
    }
  }
  ctx.strokeStyle = css(crease, 0.26);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  if (done === 6) return;
  // The bit that is on its way over.
  const a = (step - done) * Math.PI;
  const [c, s] = [-Math.cos(a), Math.sin(a)];
  const pale = mix(color, BLOOD, 0.12 * s);
  if (done % 2) face([at(0, wide, 0), at(long, wide, 0), at(long, wide + wide * c, wide * s), at(0, wide + wide * c, wide * s)], pale);
  else face([at(long, 0, 0), at(long, wide, 0), at(long + long * c, wide, long * s), at(long + long * c, 0, long * s)], pale);
}

/** Whoever is in there, as far down as the front of it lets you see. */
function head(ctx: Ctx, g: Game, c: Carton, q: Guest, mine: boolean): void {
  // Farther down than there is any box to see it in front of.
  if (q.up < -0.8) return;
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  ctx.save();
  const k = c.size / 94;
  ctx.translate((q.x - 2) * k, -c.size * 0.9 - (easeOut(clamp(q.up)) * 43 + (q.up - clamp(q.up)) * 60 - 24) * k);
  ctx.scale(k, k);
  if (mine) square(ctx, p.edges, p.mend, th.player, th.playerEdge, 40);
  else {
    ctx.beginPath();
    ctx.rect(-20, -20, 40, 40);
    ink(ctx, mix(RED, INK, 0.12), 0.34);
  }
  eyes(ctx, 0, 0, 1, q.lookX, q.lookY, q.blink < 0 ? 0.1 : 1, mine ? INK : th.field);
  ctx.restore();
}

/** One of them while it is still small: bone, with a crease in it that is not quite the same colour. */
export function leaf(ctx: Ctx, x: number, y: number, size: number, a: number, turn: number, red: number): void {
  const flat = Math.cos(turn);
  const h = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(1, 0.25 + 0.75 * Math.abs(flat));
  ctx.beginPath();
  ctx.rect(-h, -h, size, size);
  ink(ctx, mix(mix(BONE, INK, flat < 0 ? 0.14 : 0), RED, red * (flat < 0 ? 0.75 : 1)), size > 20 ? 0.35 : 0);
  ctx.strokeStyle = css(INK, 0.6);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-h, h);
  ctx.lineTo(h, -h);
  ctx.strokeStyle = css(mix(RED, BLOOD, red), 0.55);
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.stroke();
  ctx.restore();
}
