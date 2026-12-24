import { ink, inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BLOOD, BONE, INK, mix, type RGB, type Theme } from "@/game/palette";
import { L, SIZE } from "@/game/tuning";
import { THORN } from "@/game/world/thorns";
import { seen, type View } from "./view";

/** Thorns, wherever they grow. */

/** One row of thorns, from (0, 0) along x, pointing up. No two are the same length. */
export function row(ctx: Ctx, th: Theme, len: number, tall: number, from = 0, edged = th.text === BONE): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  const top = (i: number): [number, number] => [(i + 0.5) * w + (hash(i + from) - 0.5) * 6, -tall * (0.9 + hash(i * 3 + from + 1) * 0.16)];
  const fill = (color: RGB, half: 0 | 1, k: number) => {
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
    ink(ctx, color, 0);
  };
  const k = Math.min(0.66, 21 / tall);
  // Light comes from the top left, whichever way these have been turned.
  const m = ctx.getTransform();
  const [ax, ay] = [Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)];
  const far = [(m.a + m.b) / ax, (m.c + m.d) / ay];
  const lit = (far[0] > 0 ? 1 : 0) as 0 | 1;
  // Red on the dark is hard to find, and for some eyes nearly gone. So each is cut out by itself: a dark edge
  // on the side away from the light, never the same width twice, and the side towards it printed brighter.
  if (edged) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y] = top(i);
      const [l, r] = [(i - 0.08) * w, (i + 1.08) * w];
      const by = (j: number) => 1.1 + hash(i * 7 + j + from) * 1.9;
      const at = (px: number, py: number, j: number) => ctx.lineTo(px + far[0] * by(j), py + far[1] * by(j));
      ctx.moveTo(l + far[0], 1 + far[1]);
      at(lerp(l, x, 0.55), y * 0.55, 1);
      at(x, y, 2);
      at(lerp(x, r, 0.4), y * 0.6, 3);
      at(r, 1, 4);
      ctx.closePath();
    }
    ink(ctx, INK, 0);
  }
  const shade = mix(th.spikeTip, BLOOD, 0.5);
  const light = edged ? mix(th.spikeTip, BONE, 0.3) : th.spikeTip;
  const flip = edged && lit === 0;
  fill(th.spike, 0, 1);
  fill(mix(th.spike, [0, 0, 0], 0.3), 1, 1);
  fill(flip ? shade : light, 0, k);
  if (edged && !flip) inkOver(ctx, "bare", 0.45);
  fill(flip ? light : shade, 1, k);
  if (flip) inkOver(ctx, "bare", 0.45);
  if (edged) inkOver(ctx, "worn", 0.35);
}

/** The thorns along the bottom of everything. */
export function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.bounds.rise < 0.01) return;
  const { theme: th } = g.backdrop;
  // Going down there is nowhere for them to lie: the floor drops away from under you, out of sight, and they with it.
  const gone = 1 - g.bounds.rise;
  const y = g.bounds.thorny + (g.road?.side === 2 ? gone * gone * 1400 : gone * 90);
  if (y - 20 > v.y1) return;
  const first = Math.floor((v.x0 + L) / 23);
  // Another row behind, out of the light.
  ctx.save();
  ctx.translate(first * 23 - 11, y + 34);
  ctx.globalAlpha = 0.9;
  row(ctx, { ...th, spike: mix(th.spike, th.wall, 0.55), spikeTip: mix(th.spikeTip, th.wall, 0.62) }, 23 * 44, 56, first + 40, false);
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
  row(ctx, th, 23 * 43, 51, first, false);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

/** The ones on the faces of things. */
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
    row(ctx, g.backdrop.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4, t.w + t.h);
    ctx.restore();
  }
}
