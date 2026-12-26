import { square } from "@/art/king/core";
import { ink } from "@/art/paper/ink";
import { disc } from "@/art/paper/pen";
import { TAU, lerp } from "@/engine/math";
import type { Friend } from "@/game/inside/things/friend";
import type { Gate } from "@/game/inside/things/gate";
import type { Pile } from "@/game/inside/things/pile";
import type { Pinned } from "@/game/inside/things/pinned";
import type { Wheel } from "@/game/inside/things/wheel";
import { BLOOD, BONE, RED, css, mix } from "@/game/palette";
import { cutline } from "../cutline";
import { mark } from "../mark";
import { draws } from "./draws";

/** What there may be in any of the rooms. */

const TEETH = 13;

draws<Wheel>("wheel", (w, { ctx, th, alpha, here }) => {
  const { plan } = w;
  const slot = () => {
    if (plan.round) ctx.arc(plan.x, plan.y, plan.round, 0, TAU);
    else {
      ctx.moveTo(plan.x - (plan.ax ?? 0), plan.y - (plan.ay ?? 0));
      ctx.lineTo(plan.x + (plan.ax ?? 0), plan.y + (plan.ay ?? 0));
    }
  };
  ctx.lineCap = "round";
  const lines = [
    [css(mix(th.wall, [0, 0, 0], 0.3), here ? 0.5 : 0.2), 9],
    [css(th.text, here ? 0.2 : 0.1), 2],
  ] as const;
  for (const [c, wide] of plan.drawn ? [[css(mix(th.text, BONE, 0.4), here ? 0.62 : 0.2), 2.6] as const] : lines) {
    ctx.beginPath();
    slot();
    ctx.strokeStyle = c;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(lerp(w.px, w.x, alpha), lerp(w.py, w.y, alpha));
  ctx.rotate(w.a);
  const r = w.r * (1.16 + w.kick * 0.12);
  const teeth = () => {
    for (let i = 0; i < TEETH; i++) {
      const a = (i / TEETH) * TAU;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.2) * (r - 9), Math.sin(a + 0.2) * (r - 9));
    }
    ctx.closePath();
  };
  if (!here) cutline(ctx, teeth, th, RED, 0.7);
  else {
    ctx.beginPath();
    teeth();
    ink(ctx, mix(RED, BONE, Math.max(0, w.kick * 3 - 2.2)), 0.4);
    disc(ctx, 0, 0, w.r * 0.56);
    ink(ctx, BLOOD, 0.4);
    disc(ctx, 0, 0, w.r * 0.2);
    ink(ctx, BONE, 0.2);
  }
  ctx.restore();
});

draws<Friend>("friend", (f, { ctx, th, alpha }) => square(ctx, { ...f, x: f.x, y: f.y, size: 40, calm: 0 }, th.field, alpha));

/** Up on the wall by a pin, or only the place where it goes, if you have it on. */
draws<Pinned>("pinned", (p, { ctx, th }) => {
  ctx.save();
  ctx.translate(p.x, p.y - 30);
  ctx.rotate(p.a);
  const h = 32;
  if (p.on) {
    cutline(ctx, () => ctx.rect(-h, 30 - h, h * 2, h * 2), th);
    mark(ctx, p.face, 0, 30, 16, th.text, 0.22);
  } else {
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fillRect(-h + 6, 39 - h, h * 2, h * 2);
    ctx.beginPath();
    ctx.rect(-h, 30 - h, h * 2, h * 2);
    ink(ctx, mix(BONE, th.slab, 0.12), 0.34);
    mark(ctx, p.face, 0, 32, 17, mix(th.wall, [0, 0, 0], 0.2), 0.9);
    disc(ctx, 0, 6, 4);
    ctx.fillStyle = css(mix(th.wall, [0, 0, 0], 0.4));
    ctx.fill();
  }
  ctx.restore();
});

/** Six of them, not quite square to one another. */
draws<Pile>("pile", (p, { ctx, th }) => {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgb(0 0 0 / 0.26)";
  ctx.fillRect(-34, -12, 84, 14);
  for (let i = 0; i < 6; i++) {
    const [x, y] = [Math.sin(i * 2.4) * 5 + p.a * i * 16, -7 - i * 8.4];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(i * 1.7) * 0.03 + p.a * 0.12 * i);
    // The edge of each, and a little of the top of it.
    ctx.beginPath();
    ctx.moveTo(-33, 4);
    ctx.lineTo(33, 4);
    ctx.lineTo(33, -2);
    ctx.lineTo(23, -9);
    ctx.lineTo(-24, -9);
    ctx.lineTo(-33, -2);
    ctx.closePath();
    ink(ctx, mix(BONE, th.slab, i === 5 ? 0.06 : 0.2), 0.3);
    ctx.fillStyle = css(mix(BONE, th.slab, 0.55));
    ctx.fillRect(-33, -2, 66, 6);
    ctx.restore();
  }
  ctx.restore();
});

/** A flap, hinged along whichever edge of it is farthest from you. */
draws<Gate>("gate", (gate, { ctx, th }) => {
  const { x0, y0, x1, y1 } = gate.exit;
  const [w, h] = [x1 - x0, y1 - y0];
  const flat = w > h;
  const u = 1 - gate.open;
  ctx.save();
  ctx.translate((x0 + x1) / 2, (y0 + y1) / 2);
  if (gate.open > 0) {
    // Folded back against the wall, it is only its own edge.
    ctx.translate(flat ? 0 : (x0 < 500 ? 1 : -1) * (w / 2) * gate.open, flat ? (h / 2) * gate.open : 0);
    ctx.scale(flat ? 1 : Math.max(0.12, u), flat ? Math.max(0.12, u) : 1);
  }
  if (u > 0) {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ink(ctx, mix(th.slab, BONE, 0.14), 0.4);
    ctx.strokeStyle = css(mix(th.slab, [0, 0, 0], 0.5), 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    mark(ctx, gate.face, 0, 0, Math.min(17, Math.min(w, h) * 0.36), mix(th.slab, [0, 0, 0], 0.6), 0.75);
  }
  ctx.restore();
});
