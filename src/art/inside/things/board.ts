import { cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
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
const WIDE = 34;
const OVER = 24;

const ruler = (from: number, to: number, w: number): Pt[] => [
  [from, -w / 2],
  [to, -w / 2],
  [to, w / 2],
  [from, w / 2],
];

/** Its marks, the way they are on a real one: every so often a longer one. */
function marks(ctx: Ctx, from: number, to: number, w: number, color: RGB): void {
  ctx.fillStyle = css(color, 0.8);
  for (let i = 1; from + i * 10 < to; i++) {
    const tall = i % 10 ? (i % 5 ? 6 : 9) : 14;
    ctx.fillRect(from + i * 10, -w / 2 + 2, 1.8, tall);
  }
}

/** One arm of card from the pin to whatever is on the end of it. */
function arm(ctx: Ctx, th: Theme, body: RGB, from: number, to: number, w: number, seed: number): void {
  ctx.beginPath();
  cut(ctx, ruler(from, to, w), 1.1, seed, 40);
  ink(ctx, body, 0.4);
  // Bevelled, down the edge that is measured with.
  ctx.fillStyle = css(mix(body, BONE, 0.32), 0.8);
  ctx.fillRect(from + 2, -w / 2 + 1, to - from - 4, w * 0.2);
  ctx.beginPath();
  ctx.rect(from, w * 0.24, to - from, w * 0.26);
  inkOver(ctx, "shade", 0.5);
  marks(ctx, from, to, w, mix(th.wall, INK, 0.25));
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

/** Where all of it is going to go. */
function path(ctx: Ctx, th: Theme, m: Arm, alpha: number): void {
  const { x, y, r, waits, from = 0, lap, on, round = waits ?? 0 } = m.plan;
  if (!on) {
    const a0 = from * TAU;
    drawn(ctx, th, x, y, r, alpha, 2.2, a0, a0 + (waits ? waits / lap : 1) * TAU);
    return;
  }
  pencil(ctx, th, alpha, 2.2, () => {
    const n = 260;
    for (let i = 0; i <= n; i++) {
      const p = m.tip((round * i) / n);
      ctx.lineTo(p.x, p.y);
    }
  });
}

draws<Arm>("arm", (m, { ctx, th, here }) => {
  const { plan, cx, cy, ends } = m;
  path(ctx, th, m, here ? 0.5 : 0.16);
  const body = mix(sheetTone(th, m.side), th.text, 0.16);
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
    turned(plan.x, plan.y, carrier, () => arm(ctx, th, mix(body, th.wall, 0.35), -OVER, long + OVER, 26, 3));
    turned(plan.x, plan.y, 0, () => pin(ctx, th, 13, body));
  }
  ctx.fillStyle = "rgb(0 0 0 / 0.26)";
  each((from, to) => ctx.fillRect(from, -w / 2, to - from, w), 8, 13);
  if (wheel) rim(ctx, th, m, body);
  each((from, to, i) => arm(ctx, th, body, from, to, w, 5 + i * 3));
  turned(cx, cy, m.a, () => pin(ctx, th, wheel ? 24 : 15, body));
});

/** A hoop of card that holds the arms of a wheel together, marked off all the way round. */
function rim(ctx: Ctx, th: Theme, m: Arm, body: RGB): void {
  const r = m.plan.r * 0.62;
  const hoop = () => {
    ctx.beginPath();
    for (const [q, back] of [
      [r + 13, false],
      [r - 13, true],
    ] as const)
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU * (back ? -1 : 1);
        const k = q + wander(i * 0.9 + q) * 0.9;
        if (i) ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
        else ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k);
      }
  };
  ctx.save();
  ctx.translate(m.cx + 8, m.cy + 13);
  hoop();
  ctx.fillStyle = "rgb(0 0 0 / 0.22)";
  ctx.fill("evenodd");
  ctx.translate(-8, -13);
  ctx.rotate(m.a);
  hoop();
  ctx.fillStyle = css(mix(body, th.wall, 0.22));
  ctx.fill("evenodd");
  ctx.fillStyle = css(mix(th.wall, INK, 0.25), 0.8);
  const n = Math.round(r / 3);
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.rotate((i / n) * TAU);
    ctx.fillRect(r + 11 - (i % 5 ? 6 : 12), -0.9, i % 5 ? 6 : 12, 1.8);
    ctx.restore();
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
