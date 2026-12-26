import { square } from "@/art/king/core";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, lerp } from "@/engine/math";
import type { Spot } from "@/game/inside/room";
import type { Friend, Piece } from "@/game/inside/things/friend";
import type { Gate } from "@/game/inside/things/gate";
import type { Pile } from "@/game/inside/things/pile";
import type { Pinned } from "@/game/inside/things/pinned";
import type { Prize } from "@/game/inside/things/prize";
import type { Wheel } from "@/game/inside/things/wheel";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";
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

draws<Friend>("friend", (f, { ctx, th, alpha }) => {
  const { piece, tally } = f;
  // Whoever is only sitting on something hasn't got a wall.
  for (let i = 0; i < (tally ?? 0); i++) stroke(ctx, th, f.mark(i), i, Math.min(1, tally - i));
  if (!f.in) square(ctx, { ...f, x: f.x, y: f.y, size: 40, calm: 0 }, th.field, alpha);
  else {
    // As much of him as is still here, and only the line of the rest.
    const edge = f.wall.x;
    ctx.save();
    ctx.beginPath();
    ctx.rect(edge - 90, f.y - 60, 90, 120);
    ctx.clip();
    square(ctx, { ...f, x: f.x + f.in, px: f.x + f.in, y: f.y, size: 40, calm: 0 }, th.field, alpha);
    ctx.restore();
    cutline(ctx, () => ctx.rect(edge, f.y - 20, f.in + 1, 40), th, RED, 0.9);
  }
  if (piece) offcutPiece(ctx, piece);
});

/** One more, in chalk. The fifth goes across the other four, as they do, and the sixth begins again. */
function stroke(ctx: Ctx, th: Theme, at: Spot, i: number, u: number): void {
  const across = i === 4;
  const [x0, y0] = across ? [at.x - 78, at.y + 3] : [at.x, at.y - 14 + ((i * 7) % 5)];
  const [x1, y1] = across ? [at.x - 6, at.y + 22] : [x0 + ((i * 5) % 7) - 3, y0 + 38];
  ctx.lineCap = "round";
  for (const [d, wide, a] of [
    [0, 4.4, 0.62],
    [1.8, 2.2, 0.4],
  ]) {
    ctx.strokeStyle = css(mix(th.text, BONE, 0.5), a);
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(x0 + d, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + 2 + d, (y0 + y1) / 2, lerp(x0, x1, u) + d, lerp(y0, y1, u));
    ctx.stroke();
  }
}

/** One of what somebody once cut off something, over his head. */
function offcutPiece(ctx: Ctx, { x, y, a, size }: Piece): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(-size, -size);
  ctx.lineTo(size, size);
  ctx.lineTo(-size, size);
  ctx.closePath();
  ink(ctx, BONE, 0.24);
  ctx.restore();
}

/** A pile of cards on a floor, from a little above: the edge of each, and a little of the top of it. */
export function cardsPile(ctx: Ctx, th: Theme, n: number, color: RGB, a = 0): void {
  ctx.fillStyle = "rgb(0 0 0 / 0.26)";
  ctx.fillRect(-34, -12, 84, 14);
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(Math.sin(i * 2.4) * 5 + a * i * 16, -7 - i * 8.4);
    ctx.rotate(Math.sin(i * 1.7) * 0.03 + a * 0.12 * i);
    ctx.beginPath();
    ctx.moveTo(-33, 4);
    ctx.lineTo(33, 4);
    ctx.lineTo(33, -2);
    ctx.lineTo(23, -9);
    ctx.lineTo(-24, -9);
    ctx.lineTo(-33, -2);
    ctx.closePath();
    ink(ctx, i === n - 1 ? color : mix(color, th.slab, 0.16), 0.3);
    ctx.fillStyle = css(mix(color, th.slab, 0.5));
    ctx.fillRect(-33, -2, 66, 6);
    ctx.restore();
  }
}

/** Something written on the wall in pencil, by somebody small; and crossed out again, if he has thought better of it. */
export function pencilled(ctx: Ctx, th: Theme, text: string, x: number, y: number, out = false, u = 1, plain = false): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  ctx.font = '500 21px "Jost Variable", Futura, sans-serif';
  ctx.textAlign = "center";
  ctx.fillStyle = css(plain ? mix(th.text, BONE, 0.7) : th.text, out ? 0.34 : plain ? 0.92 : 0.62);
  let at = -ctx.measureText(text).width / 2;
  ctx.textAlign = "left";
  for (const [i, c] of [...text.slice(0, Math.ceil(text.length * u))].entries()) {
    ctx.fillText(c, at, Math.sin(i * 2.3 + x) * 1.6);
    at += ctx.measureText(c).width;
  }
  if (out) {
    ctx.fillRect(-at - 5, -8, at * 2 + 10, 2);
  }
  ctx.restore();
}

/** On its way from whoever had it to you. Then it is part of you, and is drawn with the rest. */
draws<Prize>("prize", (p, { ctx, th, alpha }) => {
  if (p.on) return;
  const h = 34;
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  ctx.rotate(p.a);
  const k = Math.cos(p.turn);
  ctx.scale(Math.max(0.05, Math.abs(k)), 1);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fillRect(-h + 7, -h + 10, h * 2, h * 2);
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ink(ctx, mix(BONE, th.slab, k < 0 ? 0.4 : 0.08), 0.34);
  if (k > 0) mark(ctx, p.face, 0, 0, 19, INK, 0.9);
  ctx.restore();
});

/** Up on the wall by a pin, or only the place where it goes, if you have it on. */
draws<Pinned>("pinned", (p, { ctx, th }) => {
  ctx.save();
  if (p.back < 1) {
    // Off you, over and over, and up to where it goes.
    const { x, y } = p.g.player;
    const k = p.back * p.back * (3 - 2 * p.back);
    ctx.translate(lerp(x, p.x, k), lerp(y, p.y, k) - Math.sin(k * Math.PI) * 90 - 30);
    ctx.scale(Math.max(0.08, Math.abs(Math.cos(k * TAU))), 1);
  } else ctx.translate(p.x, p.y - 30);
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

/** Six of them, not quite square to one another. Knocked, the top one stands on its edge. And over them, what he has written up. */
draws<Pile>("pile", (p, { ctx, th }) => {
  const color = p.bare ? mix(th.wall, INK, 0.25) : mix(BONE, th.slab, 0.06);
  ctx.save();
  ctx.translate(p.x, p.y);
  cardsPile(ctx, th, 5, color, p.a);
  // The sixth.
  ctx.translate(Math.sin(12) * 5 + p.a * 80, -49);
  ctx.rotate(p.a * 0.6);
  const high = 7 + 62 * p.up;
  ctx.beginPath();
  ctx.moveTo(-33, 4);
  ctx.lineTo(33, 4);
  ctx.lineTo(33 - 9 * (1 - p.up), 4 - high);
  ctx.lineTo(-33 + 9 * (1 - p.up), 4 - high);
  ctx.closePath();
  ink(ctx, color, 0.3);
  ctx.fillStyle = css(mix(color, th.slab, 0.5));
  ctx.fillRect(-33, 2, 66, 4);
  if (p.up > 0.3) {
    ctx.scale(1, p.up);
    ctx.translate(0, -29);
    // Whoever is first.
    mark(ctx, "corrugate", 0, 0, 17, p.bare ? BONE : mix(th.wall, INK, 0.2), 0.9);
  }
  ctx.restore();
  for (const t of p.times) {
    const { x, y } = p.line(t);
    const u = t === p.owed ? p.wrote : 1;
    // Which way up the cards were, that time.
    ctx.save();
    ctx.translate(x - 42, y - 8);
    ctx.rotate(t.bare ? 0.07 : -0.05);
    ctx.globalAlpha = Math.min(1, u * 4);
    ctx.beginPath();
    ctx.rect(-11, -13, 22, 26);
    ink(ctx, t.bare ? mix(th.wall, INK, 0.45) : mix(BONE, th.slab, 0.08), 0.3);
    ctx.strokeStyle = css(t.bare ? th.text : mix(th.wall, INK, 0.3), 0.75);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    if (t.was) pencilled(ctx, th, t.was, x + 74, y, true, 1);
    if (u) pencilled(ctx, th, t.text, x + 6, y, false, u, true);
  }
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
