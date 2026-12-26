import { blob, boil } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { hash, wander } from "@/engine/noise";
import { DROP_R, type Drip, type Drop } from "@/game/inside/things/drip";
import type { Ink } from "@/game/inside/things/ink";
import { other, type Side } from "@/game/inside/side";
import { BONE, INK, css, hex, mix, type RGB, type Theme } from "@/game/palette";
import { cutline } from "../cutline";
import { draws } from "./draws";

/** Ink that is still wet: standing in a hollow, on its way down, and drying on whatever it came to. */

/** The same ink that BLOT is: where it is thick, where a tide of it stopped, and from behind, where it has only come through. */
const THICK = hex("#0c0d17");
const THIN = hex("#69749c");
/** The light on it: a colder blue than any of the card. */
const WET = hex("#4a63a8");
const pen = (side: Side): RGB => (side === "back" ? mix(THICK, THIN, 0.2) : THICK);

/** How far apart the places are that its skin is worked out at. */
const STEP = 13;

/** The skin of it: hardly moving, except round where somebody has come down on it. */
function skin(t: Ink, side: Side, time: number, y: number): Pt[] {
  const { x, w } = t.hollow;
  const n = Math.round(w / STEP);
  const { stir } = t;
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const q = x + (i / n) * w;
    const far = Math.abs(q - stir.x);
    // One ring, going outwards.
    const ring = stir.hard * 13 * Math.exp(-3.4 * stir.t) * Math.cos(far * 0.045 - stir.t * 15) * Math.exp(-far / 170);
    return [q, y + wander(q * 0.019 + time * 0.9 + (side === "back" ? 40 : 0)) * 2.2 + ring];
  });
}

function under(ctx: Ctx, top: readonly Pt[], floor: number): void {
  ctx.beginPath();
  const [first, last] = [top[0], top[top.length - 1]];
  ctx.moveTo(first[0] - 2, floor + 2);
  ctx.lineTo(first[0] - 2, first[1]);
  for (const [x, y] of top) ctx.lineTo(x, y);
  ctx.lineTo(last[0] + 2, last[1]);
  ctx.lineTo(last[0] + 2, floor + 2);
  ctx.closePath();
}

/** The line that means you can stand on it, going wherever the skin goes. */
function lip(ctx: Ctx, th: Theme, top: readonly Pt[]): void {
  ctx.beginPath();
  for (const [x, y] of top) ctx.lineTo(x, y - 0.5);
  for (const [x, y] of [...top].reverse()) ctx.lineTo(x, y + 4.4 + wander(x * 0.05) * 1.6);
  ctx.closePath();
  ctx.fillStyle = css(th.edge);
  ctx.fill();
}

/** One long wet light, cut out with two strokes of a knife. */
function shine(ctx: Ctx, x: number, y: number, w: number, thick: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.5, y - thick * 0.7, x + w, y + thick * 0.2);
  ctx.quadraticCurveTo(x + w * 0.45, y + thick * 1.1, x, y);
  ctx.closePath();
  ctx.fill();
}

draws<Ink>("ink", (t, { ctx, th, time, side }) => {
  const { x, w, floor } = t.hollow;
  const leaf = t.leaves[side === "front" ? 0 : 1];
  const y = leaf.y + leaf.dip;
  const away = t.level(other(side));
  // How far up it was, not long ago.
  const wet = t.wet[side];
  if (wet < y - 3) {
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, wet);
    const n = Math.round(w / 22);
    for (let i = 0; i <= n; i++) {
      // It lets go of the paper unevenly, and in runs.
      const at = x + (i / n) * w;
      ctx.lineTo(at, wet + hash(i * 3 + x) * Math.min(26, (y - wet) * 0.6));
    }
    ctx.lineTo(x + w, y + 6);
    ctx.closePath();
    ctx.fillStyle = css(THICK, 0.26);
    ctx.fill();
  }
  const top = skin(t, side, time, y);
  under(ctx, top, floor);
  const color = pen(side);
  ink(ctx, color, 0);
  inkOver(ctx, "bare", side === "back" ? 0.16 : 0.1);
  ctx.save();
  ctx.clip();
  ctx.lineJoin = "round";
  // Wet all the way along, just under the skin, and it is the only thing here that is: card is dry.
  ctx.beginPath();
  for (const [u, v] of top) ctx.lineTo(u, v + 11);
  ctx.strokeStyle = css(mix(color, WET, side === "back" ? 0.55 : 0.75), 0.85);
  ctx.lineWidth = 12;
  ctx.stroke();
  // Where a tide of it stopped, and another.
  for (const [deep, wide, a] of [
    [30, 3, 0.62],
    [58, 2, 0.36],
    [104, 1.6, 0.22],
  ] as const) {
    ctx.beginPath();
    for (const [u, v] of top) ctx.lineTo(u, v + deep + wander(u * 0.013 + deep) * 5);
    ctx.strokeStyle = css(mix(color, THIN, 0.75), a);
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = css(BONE, side === "back" ? 0.4 : 0.8);
  // Long, and here and there along it, going slowly by.
  const [long, room] = [Math.min(170, w * 0.34), w - 32];
  for (let i = 0; i < Math.max(1, Math.round(w / 330)); i++) {
    const at = x + 16 + (i * 330 + 40 * Math.sin(time * 0.35 + i * 2)) * (room > 330 ? 1 : 0);
    const thin = Math.min(long, x + w - 16 - at);
    if (thin < 30) continue;
    shine(ctx, at, y + 12, thin, 5.4);
    if (at + thin + 40 < x + w - 12) shine(ctx, at + thin + 12, y + 13, 24, 4.4);
  }
  lip(ctx, th, top);
  // And on the other side, only how high it stands.
  if (Math.abs(away - y) < 8) return;
  if (away < y) {
    ctx.fillStyle = css(THICK, 0.12);
    ctx.fillRect(x, away, w, y - away);
  }
  cutline(ctx, () => (ctx.moveTo(x + 3, away), ctx.lineTo(x + w - 3, away)), th, undefined, away < y ? 0.72 : 0.4);
});

// --- drops -----------------------------------------------------------------------------------------------------------

/** Round, and fat, and a little longer the way it is going. */
function bead(ctx: Ctx, x: number, y: number, r: number, way: number, time: number, tail: number): void {
  const seed = boil(time);
  ctx.beginPath();
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    // Behind it, it comes to a point.
    const behind = Math.max(0, -s) ** 3 * tail;
    const q = r * (1 + wander(seed + i * 0.6) * 0.03);
    ctx.lineTo(x + c * q * (1 - behind * 0.5), y + way * s * q * (1 + behind * 0.9));
  }
  ctx.closePath();
}

function drop(ctx: Ctx, d: Drop, t: Drip, th: Theme, time: number, here: boolean): void {
  const { x } = t.plan;
  const hanging = d.grown < 1;
  const r = DROP_R * (hanging ? 0.35 + 0.65 * d.grown : 1);
  const y = d.y + t.way * (hanging ? (d.grown - 1) * DROP_R : 0);
  if (!here) {
    if (d.grown > 0.5) cutline(ctx, () => bead(ctx, x, y, r, t.way, 0, 0.6), th, undefined, 0.6);
    return;
  }
  // The gap round it, so that it is never lost in what is behind.
  bead(ctx, x, y, r + 4, t.way, time, 0.6);
  ctx.fillStyle = css(mix(BONE, th.haze, 0.25));
  ctx.fill();
  bead(ctx, x, y, r, t.way, time, 0.6);
  ink(ctx, pen(t.side === "back" ? "back" : "front"), 0);
  inkOver(ctx, "bare", 0.1);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, Math.PI * 1.02, Math.PI * 1.42);
  ctx.strokeStyle = css(BONE, 0.9);
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.stroke();
}

/** Where it lands, whether or not it has: they have been doing this for years, and it has left a mark. */
function stain(ctx: Ctx, t: Drip, th: Theme, here: boolean): void {
  const { x, to, w = 0 } = t.plan;
  if (!w) return;
  if (!here) {
    cutline(ctx, () => ctx.rect(x - w / 2, to, w, 13), th, undefined, 0.42);
    return;
  }
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const u = (i / 20) * 2 - 1;
    ctx.lineTo(x + (u * w) / 2, to + 1 + wander(i * 0.7 + x) * 1.5);
  }
  for (let i = 20; i >= 0; i--) {
    const u = (i / 20) * 2 - 1;
    ctx.lineTo(x + (u * w) / 2, to + 8 + (1 - u * u) * 9 + wander(i * 0.9 + x) * 4);
  }
  ctx.closePath();
  ctx.fillStyle = css(mix(th.field, INK, 0.45), 0.42);
  ctx.fill();
  ctx.strokeStyle = css(mix(th.field, INK, 0.7), 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
}

function puddle(ctx: Ctx, t: Drip, th: Theme, time: number): void {
  const [leaf] = t.leaves;
  if (leaf.w < 8) return;
  const { x, w } = leaf;
  const y = leaf.y + leaf.dip;
  const { w: full = 1 } = t.plan;
  const n = Math.max(3, Math.round(w / 9));
  const top = Array.from({ length: n + 1 }, (_, i): Pt => [x + (i / n) * w, y + wander(i * 0.8 + time * 1.3) * 1.2]);
  ctx.beginPath();
  for (const [u, v] of top) ctx.lineTo(u, v);
  for (let i = n; i >= 0; i--) {
    const u = (i / n) * 2 - 1;
    // Hanging under it, and about to let go.
    const run = Math.max(0, wander(i * 1.3 + t.plan.x) - 0.1) * 22;
    ctx.lineTo(x + (i / n) * w, y + 8 + ((1 - u * u) * 9 + run * (1 - Math.abs(u))) * (0.4 + (0.6 * w) / full));
  }
  ctx.closePath();
  ink(ctx, pen(t.side === "back" ? "back" : "front"), 0);
  inkOver(ctx, "bare", 0.1);
  lip(ctx, th, top);
}

draws<Drip>("drip", (t, { ctx, th, time, here }) => {
  const { x, y } = t.plan;
  stain(ctx, t, th, here);
  if (here) {
    // Where it is coming through.
    ctx.fillStyle = css(THICK);
    ctx.beginPath();
    blob(ctx, x, y - t.way * 4, 21, 3, x, 0.42);
    ctx.fill();
    ctx.beginPath();
    blob(ctx, x, y + t.way * 3, 9, 1.4, x + 3, 0.9);
    ctx.fill();
  }
  for (const d of t.drops) if (d.down < 0) drop(ctx, d, t, th, time, here);
  if (here) puddle(ctx, t, th, time);
  else if (t.leaves[0].w > 20) {
    const [s] = t.leaves;
    ctx.fillStyle = css(THICK, 0.16);
    ctx.fillRect(s.x, s.y, s.w, 13);
  }
});
