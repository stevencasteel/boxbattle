/** Him between two forms: the lights going down, and the skin of the last one coming off in strips. */

import { cut } from "@/art/paper/edges";
import { LIGHT, cast, face } from "@/art/paper/fold";
import { ink } from "@/art/paper/ink";
import { stretch, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU, clamp, easeOut, lerp, overshoot } from "@/engine/math";
import { LAYER, LAYERS, SHED, type Peel, type Skin, type Strip } from "@/game/king/transformation";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { wander } from "@/engine/noise";
import { hush } from "@/art/characters/torn";
import { rays } from "@/art/world/rays";
import { spot } from "./spot";

/** The lights, lowered. Behind everybody. */
export function dimmed(ctx: Ctx, g: Game): void {
  spot(ctx, g);
  rays(ctx, g);
  hush(ctx, g);
  const { dim } = g.transformation;
  if (dim < 0.01) return;
  ctx.fillStyle = `rgb(3 3 9 / ${dim.toFixed(3)})`;
  ctx.fillRect(-20, -20, SIZE + 40, SIZE + 40);
}

/** Over the top of him, or before there is any of him to see. */
export function changes(ctx: Ctx, g: Game, alpha: number): void {
  const { strip, skin, peels } = g.transformation;
  if (strip) leaves(ctx, strip);
  const { king: k } = g;
  if (!k.here || (!skin && !peels.length)) return;
  ctx.save();
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha));
  stretch(ctx, k.body.stretchAxis, k.body.stretch);
  ctx.scale(k.body.size, k.body.size);
  for (const p of peels) under(ctx, k.r, k.body.spin + p.a, p);
  if (skin) {
    ctx.globalAlpha = 1 - skin.fade;
    ctx.rotate(k.body.spin);
    SKINS[skin.kind](ctx, k.r, skin);
  }
  ctx.restore();
}

// --- a strip of card, opening ------------------------------------------------------------------------------------

/** Four leaves to him, one behind another until they fall open. The one that is falling comes towards you. */
function leaves(ctx: Ctx, s: Strip): void {
  const w = s.side / 4;
  const [x0, y0] = [s.x - s.side / 2, s.y - s.side / 2];
  const leaf = (i: number, u: number) => {
    // Hinged along its left edge, and flat over the one before until it is let go.
    const c = -Math.cos(u * Math.PI);
    const lift = Math.sin(u * Math.PI) * 0.16 * s.side;
    const x = x0 + i * w;
    const pts: Pt[] = [
      [x, y0],
      [x + w * c, y0 - lift],
      [x + w * c, y0 + s.side + lift * 0.5],
      [x, y0 + s.side],
    ];
    const trace = () => {
      ctx.beginPath();
      cut(ctx, pts, u % 1 ? 0.4 : 1.4, i + 3, 24);
    };
    cast(ctx, trace, 0, 0, 7, 11);
    trace();
    ink(ctx, c < 0 ? mix(LAYER.card, BONE, 0.42) : face(LAYER.card, LIGHT + (i % 2 ? 1.9 : 0.6)), 0.5);
    ctx.strokeStyle = css(mix(LAYER.card, INK, 0.5), 0.7);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };
  const done = Math.floor(s.open);
  for (let i = 0; i <= Math.min(3, done); i++) leaf(i, 1);
  // Still folded: there is a thickness to it.
  if (done < 3) {
    ctx.fillStyle = css(mix(LAYER.card, INK, 0.4));
    ctx.fillRect(x0 + (done + 1) * w - 1, y0 + 2, 3 + (3 - done) * 2, s.side - 4);
  }
  if (s.open > done) leaf(done + 1, s.open - done);
}

// --- what closes over him -----------------------------------------------------------------------------------------

/** Two legs and a back, driven in anyhow. */
function staples(ctx: Ctx, r: number, { t }: Skin): void {
  const n = 9;
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  for (let i = 0; i < n * t; i++) {
    const a = i * 2.4 + 0.6;
    const d = r * (0.62 + (i % 3) * 0.17);
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
    ctx.rotate(a + wander(i * 3.1) * 1.2);
    const w = 13;
    for (const [c, wide, o] of [
      [INK, 7, 1.5],
      [mix(LAYER.steel, BONE, 0.5), 3.6, 0],
    ] as const) {
      ctx.strokeStyle = css(c, o ? 0.5 : 1);
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(-w + o, 7 + o);
      ctx.lineTo(-w + o, o);
      ctx.lineTo(w + o, o);
      ctx.lineTo(w + o, 7 + o);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function pane(ctx: Ctx, pts: readonly Pt[], c: RGB, hi: RGB): void {
  ctx.beginPath();
  for (const p of pts) ctx.lineTo(...p);
  ctx.closePath();
  ink(ctx, c, 0.3);
  ctx.strokeStyle = css(hi, 0.8);
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "miter";
  ctx.stroke();
}
/** Glass has no warmth to it: black one way, and a cold light the other. */
const facet = (c: RGB, a: number): RGB => {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(c, COLD, k * 0.2) : mix(c, [4, 4, 9], -k * 0.6);
};
const COLD: RGB = [201, 212, 245];
const at = (a: number, d: number): Pt => [Math.cos(a) * d, Math.sin(a) * d];

/** In from the rim, the way frost does it: long fingers first, and then what is between them. */
function creeping(ctx: Ctx, r: number, { t }: Skin): void {
  const n = 13;
  const R = r * 1.02;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + wander(i * 2.3) * 0.2;
    const quick = 0.62 + 0.38 * Math.abs(wander(i * 5.7));
    const u = clamp(t / quick);
    if (u <= 0) continue;
    const deep = R * (1 - 0.68 * easeOut(u));
    const wide = (TAU / n) * lerp(0.4, 0.86, u);
    const c = facet(LAYER.glass, a + (i % 2) * 1.8);
    pane(
      ctx,
      [
        at(a - wide, R),
        at(a, R * 1.04),
        at(a + wide, R),
        at(a + wide * 0.42, lerp(R, deep, 0.55)),
        at(a + 0.06, deep),
        at(a - wide * 0.6, lerp(R, deep, 0.42)),
      ],
      mix(c, INK, 0.25),
      mix(LAYER.glass, COLD, 0.7)
    );
  }
}

/** Black plates, one at a time, each hard up against the last. What is left at the end is an eye. */
function closing(ctx: Ctx, r: number, { t }: Skin): void {
  const n = 8;
  const R = r * 1.16;
  for (let i = 0; i < n; i++) {
    const u = clamp(t * n - i);
    if (u <= 0) continue;
    // All the way round by threes, so you never know which is next.
    const a = (((i * 3) % n) / n) * TAU;
    const half = Math.PI / n + 0.02;
    const out = (1 - u * u) * R * 1.5;
    const [ox, oy] = at(a, out);
    ctx.save();
    ctx.translate(ox, oy);
    pane(
      ctx,
      [at(a - half, R * 0.98), at(a - half * 0.2, R * 1.07), at(a + half, R * 0.96), at(a + half, r * 0.34), at(a - half, r * 0.34)],
      facet(LAYER.obsidian, a),
      mix(LAYER.obsidian, COLD, 0.62)
    );
    ctx.restore();
  }
}

const SKINS = { staples, glass: creeping, obsidian: closing } as const;

// --- and what was under it ------------------------------------------------------------------------------------------

/** Seconds that each of the older ones shows for. */
const FLASH = 0.13;

/** Where one came off. For a moment you can see all the way down, through every one of the others, to the card. */
function under(ctx: Ctx, r: number, a: number, { i, t }: Peel): void {
  const from = LAYERS.indexOf(SHED[i]) + 1;
  const going = from + Math.floor(t / FLASH);
  // And it heals over again, from the outside.
  const shut = clamp((t - (LAYERS.length - from) * FLASH - 0.1) / 0.16);
  if (shut === 1) return;
  ctx.save();
  ctx.rotate(a);
  ctx.translate(r * 0.62, 0);
  for (let q = from; q <= Math.min(going, LAYERS.length - 1); q++) {
    const size = r * (0.46 - (q - from) * 0.07) * (q === going ? overshoot(clamp(((t / FLASH) % 1) + 0.25)) : 1) * (1 - shut);
    const c = LAYER[LAYERS[q]];
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const b = (k / 9) * TAU;
      const d = size * (1 + wander(i * 11 + q * 5 + k * 1.7) * 0.32);
      ctx.lineTo(Math.cos(b) * d, Math.sin(b) * d);
    }
    ctx.closePath();
    ink(ctx, c, 0.45);
    ctx.strokeStyle = css(q === going ? BONE : mix(c, BONE, 0.45), 0.9);
    ctx.lineWidth = q === going ? 2.6 : 1.4;
    ctx.stroke();
  }
  ctx.restore();
}
