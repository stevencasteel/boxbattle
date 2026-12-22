import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import { THORN } from "../path";
import { L, SIZE } from "../tuning";
import { ink } from "./ink";
import { TAU, clamp, disc, lerp, type Ctx } from "./pen";
import { hash, seen, type View } from "./plate";

/** Everything red that was here before you were. */

/** One row of thorns, from (0, 0) along x, pointing up. No two are the same length. */
function row(ctx: Ctx, th: Theme, len: number, tall: number, from = 0): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  const top = (i: number): [number, number] => [(i + 0.5) * w + (hash(i + from) - 0.5) * 6, -tall * (0.9 + hash(i * 3 + from + 1) * 0.16)];
  const fill = (color: RGB, half: 0 | 1, k: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y] = top(i);
      const [l, r] = [(i - 0.08) * w, (i + 1.08) * w];
      ctx.moveTo(x, y);
      // Bent a little, like something that grew.
      if (half) ctx.lineTo(lerp(x, (l + r) / 2 + 2, k), y * (1 - k) + 1);
      else ctx.quadraticCurveTo(lerp(x, l, k * 0.6) + 2, y * (1 - k * 0.55), lerp(x, l, k), y * (1 - k) + 1);
      ctx.lineTo(lerp(x, r, k), y * (1 - k) + 1);
      ctx.closePath();
    }
    ctx.fill();
  };
  const k = Math.min(0.66, 21 / tall);
  fill(th.spike, 0, 1);
  fill(mix(th.spike, [0, 0, 0], 0.3), 1, 1);
  fill(th.spikeTip, 0, k);
  fill(mix(th.spikeTip, BLOOD, 0.5), 1, k);
}

/** The thorns along the bottom of everything. */
export function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.rise < 0.01) return;
  const { theme: th } = g;
  const y = g.thorny + (1 - g.rise) * 90;
  if (y - 20 > v.y1) return;
  const first = Math.floor((v.x0 + L) / 23);
  // Another row behind, out of the light.
  ctx.save();
  ctx.translate(first * 23 - 11, y + 34);
  ctx.globalAlpha = 0.9;
  row(ctx, { ...th, spike: mix(th.spike, th.wall, 0.55), spikeTip: mix(th.spikeTip, th.wall, 0.62) }, 23 * 44, 56, first + 40);
  ctx.restore();
  // Thorns grow on something. Red all the way down would be a wall of danger where there is only a roof.
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, SIZE + 260);
  ink(ctx, th.slab, 0.4);
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, 62);
  ink(ctx, th.spike, 0.5);
  ctx.save();
  ctx.translate(first * 23, y + 41);
  row(ctx, th, 23 * 43, 51, first);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

export function thorns(ctx: Ctx, g: Game, v: View): void {
  for (const t of g.arena.thorns) {
    if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) continue;
    ctx.save();
    // Rooted in the face behind them.
    if (t.way === "u") ctx.translate(t.x, t.y + t.h);
    else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
    else if (t.way === "r") ctx.translate(t.x, t.y);
    else ctx.translate(t.x + t.w, t.y + t.h);
    ctx.rotate(TURN[t.way]);
    row(ctx, g.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4, t.w + t.h);
    ctx.restore();
  }
}

// --- saws --------------------------------------------------------------------------------------------------------

/** Round, because they turn; toothed, because they bite. */
export function wheels(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme: th } = g;
  for (const w of g.arena.wheels) {
    const x = lerp(w.px, w.x, alpha);
    const y = lerp(w.py, w.y, alpha);
    const { ax = 0, ay = 0, orbit = 0 } = w.def;
    const span = Math.max(ax, ay, orbit * 2) + w.r + 20;
    const hx = w.def.x + w.ox;
    const hy = w.def.y + w.oy;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    // The slot it runs in.
    const track = () => {
      ctx.beginPath();
      if (orbit) ctx.arc(hx, hy, orbit, 0, TAU);
      else {
        ctx.moveTo(hx - ax, hy - ay);
        ctx.lineTo(hx + ax, hy + ay);
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.5);
    ctx.lineWidth = 9;
    track();
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    track();
    const teeth = 11;
    const saw = (r: number, deep: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.quadraticCurveTo(Math.cos(a + 0.1) * (r - deep), Math.sin(a + 0.1) * (r - deep), Math.cos(a + 0.2) * (r - deep), Math.sin(a + 0.2) * (r - deep));
      }
      ctx.closePath();
    };
    const r = w.r * (1.18 + w.kick * 0.12);
    ctx.save();
    ctx.translate(x + 7, y + 11);
    ctx.rotate(w.a);
    saw(r, 10);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(w.a);
    saw(r + 6, 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
    ctx.fill();
    saw(r, 11);
    ink(ctx, mix(RED, BONE, clamp(w.kick * 3 - 2.2)), 0.42);
    ctx.restore();
    // The light stays where it is while it turns.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, TAU);
    ctx.clip();
    ctx.fillStyle = css(mix(RED, BONE, 0.4), 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, r, -2.9, -1.7);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.fillStyle = css(BLOOD, 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.1, 1.5);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    disc(ctx, 0, 0, w.r * 0.54);
    ink(ctx, BLOOD, 0.4);
    ctx.rotate(w.a);
    ctx.fillStyle = css(mix(BLOOD, INK, 0.45));
    for (let i = 0; i < 4; i++) {
      disc(ctx, Math.cos((i * TAU) / 4) * w.r * 0.36, Math.sin((i * TAU) / 4) * w.r * 0.36, w.r * 0.075);
      ctx.fill();
    }
    disc(ctx, 0, 0, w.r * 0.17);
    ink(ctx, BONE, 0.2);
    ctx.restore();
  }
}

// --- things that move ----------------------------------------------------------------------------------------------

/** Blades, presses, needles, strings: whatever g.hazards has. Drawn between the ledges and the bells. */
export function hazards(_ctx: Ctx, _g: Game, _v: View, _alpha: number): void {}
