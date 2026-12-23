import { emblem } from "@/art/paper/emblem";
import { inkPattern } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { ringing } from "@/engine/chladni";
import { TAU, lerp } from "@/engine/math";
import { rng } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import type { Ward } from "@/game/world/wards";

/**
 * One plate of his shield: a curved bar of coloured metal, like one off a glockenspiel, with the sand still on it
 * from the note that made it. Painted once for each plate and kept. Used by shield.ts.
 */

/** How far a plate goes in and out from the ring it stands on. */
const DEEP = 15;
/** Dots to a unit, and room round the edge for the shadow. */
const FINE = 2;
const ROOM = 34;
const UP = -Math.PI / 2;

export interface PlateShape {
  ward: Ward;
  /** Which plate it is, and so which note. */
  i: number;
  /** How far out it stands, half the angle it covers, and the size of the shape in the middle of it. */
  far: number;
  half: number;
  size: number;
  /** What shows round the edge of it. */
  dark: RGB;
}

const kept = new Map<string, HTMLCanvasElement>();

/** `pale` is the same plate struck white. */
function painted(q: PlateShape, pale: boolean): HTMLCanvasElement {
  const key = [q.ward.shape, q.ward.hue, q.i, q.far | 0, q.half.toFixed(2), q.size | 0, q.dark, pale].join();
  let c = kept.get(key);
  if (!c) {
    if (kept.size > 90) kept.clear();
    kept.set(key, (c = paint(q, pale)));
  }
  return c;
}

const widthOf = ({ far, half }: PlateShape) => 2 * (far + DEEP) * Math.sin(Math.min(half, Math.PI / 2)) + ROOM * 2;
const depthOf = ({ far, half }: PlateShape) => far + DEEP - (far - DEEP) * Math.cos(half) + ROOM * 2;

function paint(q: PlateShape, pale: boolean): HTMLCanvasElement {
  const { ward: w, far, half, size, dark } = q;
  const [c, ctx] = newCanvas(widthOf(q) * FINE, depthOf(q) * FINE);
  ctx.scale(FINE, FINE);
  // From here on (0, 0) is his middle.
  ctx.translate(widthOf(q) / 2, far + DEEP + ROOM);
  const hue = pale ? mix(w.hue, BONE, 0.85) : w.hue;
  /** The bar, `by` smaller all round. Its ends are cut in towards the middle, where the next one will meet it. */
  const bar = (by: number) => {
    const [r0, r1] = [far - DEEP + by, far + DEEP - by];
    const t = (r: number) => half - by / r;
    const waist = half - (by + 5) / far;
    ctx.beginPath();
    ctx.arc(0, 0, r1, UP - t(r1), UP + t(r1));
    ctx.quadraticCurveTo(Math.cos(UP + waist) * far, Math.sin(UP + waist) * far, Math.cos(UP + t(r0)) * r0, Math.sin(UP + t(r0)) * r0);
    ctx.arc(0, 0, r0, UP + t(r0), UP - t(r0), true);
    ctx.quadraticCurveTo(Math.cos(UP - waist) * far, Math.sin(UP - waist) * far, Math.cos(UP - t(r1)) * r1, Math.sin(UP - t(r1)) * r1);
    ctx.closePath();
  };
  const metal = (from: number, to: number) => {
    const g = ctx.createRadialGradient(0, 0, far - DEEP, 0, 0, far + DEEP);
    g.addColorStop(0, css(mix(hue, INK, from)));
    g.addColorStop(0.55, css(mix(hue, INK, (from + to) / 2)));
    g.addColorStop(1, css(mix(hue, BONE, Math.max(0, -to))));
    return g;
  };
  // The shadow of it, and a dark edge, as everything here has.
  bar(-4.5);
  ctx.save();
  ctx.shadowColor = css(INK, 0.55);
  ctx.shadowBlur = 9 * FINE;
  ctx.shadowOffsetY = 6 * FINE;
  ctx.fillStyle = css(dark);
  ctx.fill();
  ctx.restore();
  // The rim, bright on the outside where it was filed; and the bed, sunk into it.
  bar(0);
  ctx.fillStyle = metal(0.42, -0.35);
  ctx.fill();
  texture(ctx, "gleam", 0.5);
  bar(4.2);
  ctx.fillStyle = css(mix(hue, INK, pale ? 0.2 : 0.7));
  ctx.fill();
  texture(ctx, "drag", 0.5);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = css(INK, 0.5);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, far + DEEP - 4, UP - half, UP + half);
  ctx.stroke();
  sand(ctx, q, hue);
  ctx.restore();
  // One hard line of light along the top, and one of shade underneath.
  line(ctx, far + DEEP - 1.2, half - 0.02, css(BONE, 0.85), 1.5);
  line(ctx, far - DEEP + 4.6, half - 0.05, css(mix(hue, BONE, 0.4), 0.55), 1);
  for (const side of [-1, 1]) rivet(ctx, far, UP + side * (half - 9.5 / far), hue, dark);
  boss(ctx, w, far, size, hue, dark);
  return c;
}

function texture(ctx: Ctx, kind: "gleam" | "drag" | "worn", alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = inkPattern(ctx, kind);
  ctx.fill();
  ctx.restore();
}

function line(ctx: Ctx, r: number, half: number, color: string, wide: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.arc(0, 0, r, UP - half, UP + half);
  ctx.stroke();
}

/** Every grain rolls about until it finds somewhere that keeps still. */
function sand(ctx: Ctx, { i, far, half }: PlateShape, hue: RGB): void {
  const r = rng(i * 17 + 5);
  const lean = 0.35 + ((i * 0.618) % 1) * 0.9;
  const [r0, r1] = [far - DEEP + 5, far + DEEP - 5];
  const n = Math.round(half * far * 34);
  for (let k = 0; k < n; k++) {
    const [u, v] = [r(), r()];
    const still = Math.exp(-((ringing(i, lean, u, v) / 0.13) ** 2));
    const speck = r();
    if (speck > still + 0.012) continue;
    const a = UP + (u - 0.5) * 2 * half;
    const R = lerp(r0, r1, v);
    ctx.fillStyle = css(mix(hue, BONE, 0.35 + r() * 0.65), 0.7 + r() * 0.3);
    const s = 0.7 + r() * 0.75;
    ctx.fillRect(Math.cos(a) * R, Math.sin(a) * R, s, s);
  }
}

function rivet(ctx: Ctx, far: number, a: number, hue: RGB, dark: RGB): void {
  const [x, y] = [Math.cos(a) * far, Math.sin(a) * far];
  const dot = (r: number, color: string, dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  };
  dot(4.6, css(dark));
  dot(3.4, css(mix(hue, INK, 0.25)));
  dot(1.7, css(BONE, 0.85), -0.8, -1);
}

/** The shape in the middle: cast, bevelled, and standing off the plate. */
function boss(ctx: Ctx, w: Ward, far: number, size: number, hue: RGB, dark: RGB): void {
  ctx.save();
  ctx.translate(0, -far);
  emblem(ctx, w.shape, size + 10);
  ctx.shadowColor = css(INK, 0.6);
  ctx.shadowBlur = 6 * FINE;
  ctx.shadowOffsetY = 4 * FINE;
  ctx.fillStyle = css(dark);
  ctx.fill();
  ctx.shadowColor = "transparent";
  const g = ctx.createLinearGradient(-size * 0.4, -size * 0.6, size * 0.4, size * 0.6);
  g.addColorStop(0, css(mix(hue, BONE, 0.75)));
  g.addColorStop(0.45, css(hue));
  g.addColorStop(1, css(mix(hue, INK, 0.45)));
  emblem(ctx, w.shape, size + 1);
  ctx.fillStyle = g;
  ctx.fill();
  const h = ctx.createLinearGradient(-size * 0.4, -size * 0.6, size * 0.4, size * 0.6);
  h.addColorStop(0, css(mix(hue, INK, 0.3)));
  h.addColorStop(1, css(mix(hue, BONE, 0.45)));
  emblem(ctx, w.shape, size * 0.72);
  ctx.fillStyle = h;
  ctx.fill();
  texture(ctx, "worn", 0.5);
  ctx.restore();
}

/** Drawn with the middle of it at (0, 0) and its outside upwards. `pale` is how white it has gone, 0 to 1. */
export function plate(ctx: Ctx, q: PlateShape, pale: number): void {
  const [w, h] = [widthOf(q), depthOf(q)];
  ctx.drawImage(painted(q, false), -w / 2, -DEEP - ROOM, w, h);
  if (pale < 0.02) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * pale;
  ctx.drawImage(painted(q, true), -w / 2, -DEEP - ROOM, w, h);
  ctx.globalAlpha = a;
}
