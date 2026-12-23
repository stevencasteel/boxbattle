import { LAYER, LAYERS, SHED, type Layer, type Peel, type Skin, type Strip } from "../changes";
import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { SIZE } from "../tuning";
import { LIGHT, cast, face } from "./fold";
import { box, cut, ink, wander } from "./ink";
import { TAU, clamp, easeOut, lerp, overshoot, stretch, type Ctx } from "./pen";

/** Him, on the way from being one thing to being another. */

type Pt = readonly [number, number];

/** The lights, lowered. Behind everybody. */
export function dimmed(ctx: Ctx, g: Game): void {
  const { dim } = g.changes;
  if (dim < 0.01) return;
  ctx.fillStyle = `rgb(3 3 9 / ${dim.toFixed(3)})`;
  ctx.fillRect(-20, -20, SIZE + 40, SIZE + 40);
}

/** Over the top of him, or before there is any of him to see. */
export function changes(ctx: Ctx, g: Game, alpha: number): void {
  const { strip, skin, peels } = g.changes;
  if (strip) leaves(ctx, strip);
  const { king: k } = g;
  if (!k.here || (!skin && !peels.length)) return;
  ctx.save();
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha));
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  for (const p of peels) under(ctx, k.r, k.spin + p.a, p);
  if (skin) {
    ctx.globalAlpha = 1 - skin.fade;
    ctx.rotate(k.spin);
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
    const pts: Pt[] = [[x, y0], [x + w * c, y0 - lift], [x + w * c, y0 + s.side + lift * 0.5], [x, y0 + s.side]];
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
    for (const [c, wide, o] of [[INK, 7, 1.5], [mix(LAYER.steel, BONE, 0.5), 3.6, 0]] as const) {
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
    pane(ctx, [at(a - wide, R), at(a, R * 1.04), at(a + wide, R), at(a + wide * 0.42, lerp(R, deep, 0.55)), at(a + 0.06, deep), at(a - wide * 0.6, lerp(R, deep, 0.42))], mix(c, INK, 0.25), mix(LAYER.glass, COLD, 0.7));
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
    pane(ctx, [at(a - half, R * 0.98), at(a - half * 0.2, R * 1.07), at(a + half, R * 0.96), at(a + half, r * 0.34), at(a - half, r * 0.34)], facet(LAYER.obsidian, a), mix(LAYER.obsidian, COLD, 0.62));
    ctx.restore();
  }
}

const SKINS = { staples, glass: creeping, obsidian: closing } as const;

// --- and what was under it ------------------------------------------------------------------------------------------

/** Seconds that each of the older ones shows for. */
const FLASH = 0.13;

/** Where one came off. For a moment you can see all the way down, and then it stays as far down as he has got. */
function under(ctx: Ctx, r: number, a: number, { i, t }: Peel): void {
  const deepest = LAYERS.length - 1;
  const rest = Math.max(1, LAYERS.indexOf(SHED[i]) + (i % 2));
  const going = 1 + Math.floor(t / FLASH);
  // Down through all of them; a moment of card; and back to the one that is really there now.
  const top = going <= deepest ? going : Math.min(rest, deepest);
  ctx.save();
  ctx.rotate(a);
  ctx.translate(r * 0.6, 0);
  for (let q = 1; q <= top; q++) {
    const fresh = q === going ? overshoot(clamp((t / FLASH) % 1 + 0.25)) : 1;
    const size = r * (0.44 - q * 0.055) * fresh;
    const c = LAYER[LAYERS[q]];
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const b = (k / 9) * TAU;
      const d = size * (1 + wander(i * 11 + q * 5 + k * 1.7) * 0.32);
      ctx.lineTo(Math.cos(b) * d, Math.sin(b) * d);
    }
    ctx.closePath();
    ink(ctx, q === 1 ? mix(c, INK, 0.2) : c, 0.45);
    ctx.strokeStyle = css(q === going ? BONE : mix(c, BONE, 0.45), 0.9);
    ctx.lineWidth = q === going ? 2.6 : 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

/** One of them, on its own, along x with its tip at `r`: the edge that hurts is always the red one. */
export function blade(ctx: Ctx, r: number, layer: Layer, gap: RGB, seed: number, turn: number): void {
  const w = r * (layer === "card" ? 0.62 : 0.5);
  const pts: Pt[] = layer === "card" || layer === "tin"
    ? [[-r * 0.72, -w * 0.9], [r, w * 0.12], [-r * 0.66, w]]
    : [[-r * 0.8, -w * 0.3], [-r * 0.16, -w], [r * 0.4, -w * 0.55], [r, 0], [r * 0.32, w * 0.6], [-r * 0.24, w * 0.86], [-r * 0.7, w * 0.4]];
  const trace = () => {
    ctx.beginPath();
    cut(ctx, pts, layer === "card" ? 1.8 : 0.7, seed, 12);
  };
  trace();
  ctx.lineJoin = "round";
  ctx.strokeStyle = css(gap);
  ctx.lineWidth = 9;
  ctx.stroke();
  const cold = layer === "obsidian" || layer === "glass";
  ink(ctx, (cold ? facet : face)(LAYER[layer], turn), 0.4);
  // The side of it away from the light.
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  ctx.lineTo(r, 0);
  ctx.lineTo(...pts[pts.length - 1]);
  ctx.closePath();
  ctx.fillStyle = css(mix(LAYER[layer], cold ? COLD : INK, 0.26), 0.8);
  ctx.fill();
  if (layer === "card") {
    // The same tape.
    ctx.save();
    ctx.translate(-r * 0.4, 0);
    ctx.rotate(0.2);
    ctx.beginPath();
    cut(ctx, box(-5, -w * 1.1, 11, w * 2.2), 1, 4, 10);
    ink(ctx, mix(BONE, LAYER.card, 0.14), 0.3);
    ctx.restore();
  }
  // Teeth, all the way up one side and over.
  const [from, to] = [pts[pts.length - 1], [r, 0] as Pt];
  const n = layer === "card" ? 4 : 7;
  const deep = layer === "card" ? 7 : 5.5;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len];
  ctx.beginPath();
  ctx.moveTo(from[0] - nx * 3, from[1] - ny * 3);
  for (let i = 0; i < n; i++) {
    const q = (i + 0.7) / n;
    const d = deep * (1 + wander(seed + i * 2.7) * (layer === "card" ? 0.5 : 0.15));
    ctx.lineTo(from[0] + dx * q + nx * d, from[1] + dy * q + ny * d);
    ctx.lineTo(from[0] + (dx * (i + 1)) / n, from[1] + (dy * (i + 1)) / n);
  }
  ctx.lineTo(to[0] - nx * 3, to[1] - ny * 3);
  ctx.closePath();
  ink(ctx, RED, 0.25);
  ctx.strokeStyle = css(BLOOD, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
}
