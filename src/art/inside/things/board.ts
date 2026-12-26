import { cut } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Arm } from "@/game/inside/things/arm";
import type { Ring } from "@/game/inside/things/ring";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";
import { sheetTone } from "../card";
import { cutline } from "../cutline";
import { draws } from "./draws";

/** What goes round on the board, and the line that it goes round on. */

/** White pencil, over it twice and not quite in the same place. */
function pencil(ctx: Ctx, th: Theme, alpha: number, wide: number, trace: () => void): void {
  ctx.lineCap = "round";
  for (const [d, a] of [
    [0, 1],
    [1.6, 0.45],
  ]) {
    ctx.save();
    ctx.translate(d, d * 0.7);
    ctx.beginPath();
    trace();
    ctx.strokeStyle = css(mix(th.text, BONE, 0.4), alpha * a);
    ctx.lineWidth = wide;
    ctx.stroke();
    ctx.restore();
  }
}

/** A circle, by hand, with a good pair of compasses. */
export function drawn(ctx: Ctx, th: Theme, x: number, y: number, r: number, alpha: number, wide = 2.4, a0 = 0, a1 = TAU): void {
  const n = Math.max(8, Math.round((Math.abs(a1 - a0) * r) / 16));
  pencil(ctx, th, alpha, wide, () => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const q = r + wander(x * 0.01 + Math.cos(a) * 3 + Math.sin(a) * 2) * 1.1;
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
  });
}

/** How wide a ruler is, and how far it goes on past the pin. */
const WIDE = 30;
const OVER = 24;
/** How far apart the holes in it are. */
const HOLES = 40;

const ruler = (from: number, to: number, w: number): Pt[] => [
  [from, -w / 2],
  [to, -w / 2],
  [to, w / 2],
  [from, w / 2],
];

/**
 * One arm, from the pin to whatever is on the end of it. It is a dark strip with holes punched all the way along, and it hasn't
 * got a pale edge anywhere: nobody should think that it would hold them.
 */
function arm(ctx: Ctx, th: Theme, body: RGB, from: number, to: number, w: number, seed: number): void {
  ctx.beginPath();
  cut(ctx, ruler(from, to, w), 1.4, seed, 34);
  const n = Math.floor((to - from - HOLES) / HOLES);
  for (let i = 0; i <= n; i++) {
    const x = from + HOLES * (i + 0.75) + wander(seed + i * 2.3) * 1.6;
    ctx.moveTo(x + w * 0.24, 0);
    ctx.arc(x, wander(seed * 3 + i) * 0.8, w * 0.24, 0, TAU, true);
  }
  ink(ctx, body, 0.5);
  // Every so often it has been marked off, down one side.
  ctx.fillStyle = css(mix(body, th.text, 0.5), 0.55);
  for (let i = 1; from + i * 10 < to - 4; i++) ctx.fillRect(from + i * 10, -w / 2 + 2, 1.6, i % 4 ? 3.4 : 6);
}

/** The head of the pin that it turns on. */
function pin(ctx: Ctx, th: Theme, r: number, body: RGB): void {
  disc(ctx, 3, 5, r + 2);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  disc(ctx, 0, 0, r);
  ink(ctx, mix(body, INK, 0.36), 0.4);
  disc(ctx, 0, 0, r * 0.62);
  ink(ctx, mix(th.text, body, 0.25), 0.3);
  disc(ctx, 0, 0, r * 0.2);
  ctx.fillStyle = css(INK, 0.7);
  ctx.fill();
}

/** Where all of it is going to go: the only strong white line there is, and it is struck across wherever something will stop. */
function path(ctx: Ctx, th: Theme, m: Arm, here: boolean): void {
  const { x, y, r, waits, from = 0, lap, on, round = waits ?? 0, steps } = m.plan;
  const [alpha, wide] = here ? [0.8, 3.6] : [0.42, 2.4];
  const tick = (p: { x: number; y: number }, a: number) =>
    pencil(ctx, th, alpha, wide, () => {
      ctx.moveTo(p.x - Math.cos(a) * 11, p.y - Math.sin(a) * 11);
      ctx.lineTo(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11);
    });
  ctx.save();
  if (!here) ctx.setLineDash([13, 12]);
  if (!on) {
    const a0 = from * TAU;
    drawn(ctx, th, x, y, r, alpha, wide, a0, a0 + (waits ? waits / lap : 1) * TAU);
  } else
    pencil(ctx, th, alpha, wide, () => {
      for (let i = 0; i <= 260; i++) {
        const p = m.tip((round * i) / 260);
        ctx.lineTo(p.x, p.y);
      }
    });
  ctx.restore();
  if (waits) for (const t of [0, waits]) tick(m.tip(t), on ? 0 : Math.atan2(m.tip(t).y - y, m.tip(t).x - x));
  else {
    const n = steps ?? 4;
    for (let i = 0; i < n; i++) {
      const a = (from + i / n) * TAU;
      tick({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }, a);
    }
  }
}

draws<Arm>("arm", (m, { ctx, th, here }) => {
  const { plan, cx, cy, ends } = m;
  path(ctx, th, m, here);
  const body = mix(sheetTone(th, m.side), th.wall, 0.54);
  const wheel = ends > 2;
  const w = wheel ? 22 : WIDE;
  const { r } = plan;
  const turned = (x: number, y: number, a: number, paint: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    paint();
    ctx.restore();
  };
  /** Each of its arms; with two they are one ruler, right across. */
  const each = (paint: (from: number, to: number, i: number) => void, dx = 0, dy = 0) => {
    if (ends === 2) turned(cx + dx, cy + dy, m.a, () => paint(-r - 10, r + 10, 0));
    else for (let i = 0; i < ends; i++) turned(cx + dx, cy + dy, m.a + (i / ends) * TAU, () => paint(ends > 1 ? 0 : -OVER, r + 10, i));
  };
  const carrier = plan.on && Math.atan2(cy - plan.y, cx - plan.x);
  if (!here) {
    if (carrier !== undefined)
      turned(plan.x, plan.y, carrier, () => cutline(ctx, () => ctx.rect(-OVER, -9, plan.on!.r + OVER * 2, 18), th));
    each((from, to) => cutline(ctx, () => ctx.rect(from, -w / 2, to - from, w), th));
    return;
  }
  if (carrier !== undefined && plan.on) {
    const long = plan.on.r;
    turned(plan.x, plan.y, carrier, () => arm(ctx, th, mix(body, th.wall, 0.3), -OVER, long + OVER, 26, 3));
    turned(plan.x, plan.y, 0, () => pin(ctx, th, 13, body));
  }
  ctx.fillStyle = "rgb(0 0 0 / 0.2)";
  each((from, to) => ctx.fillRect(from, -w / 2, to - from, w), 8, 13);
  if (wheel) hoop(ctx, th, m, body);
  each((from, to, i) => arm(ctx, th, body, from, to, w, 5 + i * 3));
  turned(cx, cy, m.a, () => pin(ctx, th, wheel ? 24 : 15, body));
});

/** Half of how wide the hoop of a wheel is. */
const HOOP = 12;

/** A hoop of card that holds the arms of a wheel together: three lengths of it, bent round and pinned, and it has been knocked about. */
function hoop(ctx: Ctx, th: Theme, m: Arm, body: RGB): void {
  const r = m.plan.r * 0.62;
  const lengths = 3;
  const each = TAU / lengths;
  const strip = (i: number) => {
    const [a0, a1] = [i * each - 0.05, (i + 1) * each + 0.05];
    const n = Math.round((each * r) / 24);
    const out = (q: number, k: number, seed: number) => {
      const a = a0 + ((a1 - a0) * k) / n;
      // Here and there a bite has gone out of it.
      const bit = Math.max(0, wander(k * 1.7 + seed + i * 11) - 0.74) * 26;
      const d = q + wander(k * 0.8 + seed + i * 7) * 1.5 - (q > 0 ? bit : -bit);
      ctx.lineTo(Math.cos(a) * (r + d), Math.sin(a) * (r + d));
    };
    ctx.beginPath();
    for (let k = 0; k <= n; k++) out(HOOP, k, 3);
    for (let k = n; k >= 0; k--) out(-HOOP, k, 60);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(m.cx + 8, m.cy + 13);
  ctx.rotate(m.a);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.lineWidth = HOOP * 2;
  ctx.strokeStyle = "rgb(0 0 0 / 0.18)";
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(m.cx, m.cy);
  ctx.rotate(m.a);
  for (let i = 0; i < lengths; i++) {
    strip(i);
    ink(ctx, mix(body, th.wall, 0.16 + i * 0.13), 0.5);
  }
  for (let i = 0; i < lengths; i++)
    for (const d of [-0.025, 0.03]) {
      const a = i * each + d * (200 / r + 0.5);
      disc(ctx, Math.cos(a) * r, Math.sin(a) * r, 3.4);
      ctx.fillStyle = css(mix(body, th.text, 0.45));
      ctx.fill();
    }
  ctx.restore();
}

/**
 * What there is to stand on, on a line of hers: a flap of the page that has been cut along it and folded up level. Under it is the
 * crease, and the hole that it came out of.
 */
function tab(ctx: Ctx, th: Theme, o: Ring, x: number, y: number, w: number, faint: number): void {
  const { x: cx, y: cy } = o.plan;
  const a = Math.atan2(y - cy, x - cx);
  const long = Math.min(0.5, 58 / o.r);
  // Along the line below it, on whichever side is down.
  const way = Math.cos(a) >= 0 ? 1 : -1;
  const line: Pt[] = [0, 0.33, 0.66, 1].map((k) => {
    const b = a + way * long * k;
    return [cx + Math.cos(b) * o.r, cy + Math.sin(b) * o.r];
  });
  const [, , , end] = line;
  ctx.save();
  ctx.globalAlpha = faint;
  ctx.beginPath();
  for (const p of line) ctx.lineTo(...p);
  ctx.lineTo(end[0] - way * 30, end[1] - 4);
  ctx.lineTo(x - way * 30, y + 8);
  ctx.closePath();
  ctx.fillStyle = css(mix(th.wall, INK, 0.5), 0.75);
  ctx.fill();
  // Two struts of it, folded down to the line.
  for (const d of [-1, 1]) {
    const foot = line[d === way ? 2 : 1];
    ctx.beginPath();
    cut(
      ctx,
      [
        [x + d * w * 0.4, y + 10],
        [x + d * w * 0.14, y + 10],
        [foot[0] - 3, foot[1]],
        [foot[0] + 3, foot[1]],
      ],
      0.8,
      Math.round(x + d),
      20
    );
    ink(ctx, mix(th.slab, th.wall, d > 0 ? 0.25 : 0.45), 0.4);
  }
  ctx.restore();
}

/** What she has drawn; and while she is still drawing it, the end of it that isn't dry. */
draws<Ring>("ring", (o, { ctx, th, here }) => {
  const { x, y, r0, r1, from } = o.plan;
  const [head, tail, r] = [o.head, o.tail, o.r];
  const faint = o.faint * (here ? 1 : 0.4);
  const band = r1 - r0 > 60;
  // Leant on, and then gone round again to be sure.
  for (const q of band ? [r0, r1] : [r]) drawn(ctx, th, x, y, q, 0.9 * faint, here ? 4.6 : 2.2, from, head);
  if (band && here)
    pencil(ctx, th, 0.4 * faint, 3, () => {
      const n = Math.floor(Math.abs(head - from) / 0.075);
      for (let i = 1; i < n; i++) {
        const a = from + Math.sign(head - from) * i * 0.075;
        const [q0, q1] = [r0 + 12 + wander(i * 3.1) * 16, r1 - 14 + wander(i * 2.3) * 18];
        ctx.moveTo(x + Math.cos(a - 0.04) * q0, y + Math.sin(a - 0.04) * q0);
        ctx.lineTo(x + Math.cos(a + 0.04) * q1, y + Math.sin(a + 0.04) * q1);
      }
    });
  if (here) for (const s of o.leaves) tab(ctx, th, o, s.x + s.w / 2, s.y + s.dip, s.w, faint);
  if (!o.hot || !o.drawn) return;
  const way = Math.sign(o.plan.turn);
  // It comes to a point behind her, and is cut into points all along the edge that comes first.
  const shape = () => {
    const n = 12;
    const out = (q: number, a: number) => ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    for (let i = 0; i <= n; i++) out(r + ((r1 - r0) / 2) * o.wide(i / n), tail + ((head - tail) * i) / n);
    const teeth = Math.max(2, Math.round((r1 - r0) / 22));
    for (let i = 0; i < teeth; i++) {
      const q = r1 - ((i + 0.5) / teeth) * (r1 - r0);
      out(q, head + (way * 19) / q);
      out(r1 - ((i + 1) / teeth) * (r1 - r0), head);
    }
    for (let i = n; i >= 0; i--) out(r - ((r1 - r0) / 2) * o.wide(i / n), tail + ((head - tail) * i) / n);
    ctx.closePath();
  };
  if (!here) {
    cutline(ctx, shape, th, RED, 0.7);
    return;
  }
  ctx.beginPath();
  shape();
  ink(ctx, RED, 0.4);
  // A fold down the length of it.
  ctx.beginPath();
  ctx.arc(x, y, r, tail, head, way < 0);
  ctx.strokeStyle = css(BLOOD, 0.8);
  ctx.lineWidth = 5;
  ctx.stroke();
});
