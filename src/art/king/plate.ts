import { emblem } from "@/art/paper/emblem";
import { inkPattern } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { layGrains, tossGrains, type Bed } from "./sand";
import { TAU } from "@/engine/math";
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

/** As it always is; struck white; or swept clean, for when the sand is in the air. */
const LOOKS = ["sanded", "pale", "clean"] as const;
type Look = (typeof LOOKS)[number];

/** All the plates of one shield, each as it looks each way. */
type Ring = Pick<PlateShape, "ward" | "far" | "half" | "size" | "dark"> & Record<Look, HTMLCanvasElement[]>;
/** The one he has, the one he will put up after it, and the one that has just gone; the last to be asked for at the end. */
const rings: Ring[] = [];
const RINGS = 3;

const same = (r: Ring, { ward, far, half, size, dark }: PlateShape): boolean =>
  r.ward === ward && r.far === far && r.half === half && r.size === size && r.dark.every((v, i) => v === dark[i]);

function ringOf(q: PlateShape): Ring {
  const last = rings[rings.length - 1];
  if (last && same(last, q)) return last;
  const at = rings.findIndex((r) => same(r, q));
  const { ward, far, half, size, dark } = q;
  const ring = at < 0 ? { ward, far, half, size, dark, sanded: [], pale: [], clean: [] } : rings.splice(at, 1)[0];
  rings.push(ring);
  if (rings.length > RINGS) rings.shift();
  return ring;
}

const painted = (q: PlateShape, look: Look): HTMLCanvasElement => (ringOf(q)[look][q.i] ??= paint(q, look));

/** Paint one that hasn't been yet, out of a whole shield, before he puts it up. False if there are none left to do. */
export function plateAhead(q: Omit<PlateShape, "i">): boolean {
  for (const look of LOOKS)
    for (let i = 0; i < q.ward.n; i++) {
      const one = { ...q, i };
      if (ringOf(one)[look][i]) continue;
      painted(one, look);
      return true;
    }
  return false;
}

const bedOf = ({ i, far, half }: PlateShape): Bed => ({ i, half: half - 9 / far, inner: far - DEEP + 5, outer: far + DEEP - 5 });

const widthOf = ({ far, half }: PlateShape) => 2 * (far + DEEP) * Math.sin(Math.min(half, Math.PI / 2)) + ROOM * 2;
const depthOf = ({ far, half }: PlateShape) => far + DEEP - (far - DEEP) * Math.cos(half) + ROOM * 2;

function paint(q: PlateShape, look: Look): HTMLCanvasElement {
  const pale = look === "pale";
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
  if (look !== "clean") layGrains(ctx, bedOf(q), hue);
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

/** One of them being drawn. */
export interface PlateState {
  /** How white it has gone, 0 to 1. */
  pale: number;
  /** How far its sand is leaping. */
  leap: number;
  /** How far it has come to pieces, 0 to 1. */
  broken: number;
  time: number;
}

/** Drawn with the middle of it at (0, 0) and its outside upwards. */
export function plate(ctx: Ctx, q: PlateShape, { pale, leap, broken, time }: PlateState): void {
  if (broken > 0) {
    shatter(ctx, q, broken);
    return;
  }
  const lay = (look: Look) => ctx.drawImage(painted(q, look), -widthOf(q) / 2, -DEEP - ROOM, widthOf(q), depthOf(q));
  lay(leap > 0.05 ? "clean" : "sanded");
  if (pale >= 0.02) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * pale;
    lay("pale");
    ctx.globalAlpha = a;
  }
  if (leap <= 0.05) return;
  ctx.save();
  ctx.translate(0, q.far);
  tossGrains(ctx, bedOf(q), q.ward.hue, leap, q.size * 0.55, time);
  ctx.restore();
}

/** Where it cracks, as shares of its width at the outside and the inside of it. */
const CRACKS = [
  [0, 0],
  [0.24, 0.31],
  [0.45, 0.38],
  [0.62, 0.69],
  [0.83, 0.75],
  [1, 1],
] as const;

/** All at once, like a glass that somebody has found the note of. */
function shatter(ctx: Ctx, q: PlateShape, broken: number): void {
  const [w, h] = [widthOf(q), depthOf(q)];
  const img = painted(q, "sanded");
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * (1 - broken) ** 0.9;
  for (let i = 1; i < CRACKS.length; i++) {
    const [[a0, b0], [a1, b1]] = [CRACKS[i - 1], CRACKS[i]];
    const side = (i - 3) / 2;
    ctx.save();
    ctx.translate(side * 60 * broken, (-46 + Math.abs(side) * 14) * broken + 50 * broken * broken);
    ctx.rotate(side * 0.6 * broken + (i % 2 ? 0.3 : -0.35) * broken);
    ctx.translate(-w / 2, -DEEP - ROOM);
    ctx.beginPath();
    ctx.moveTo(a0 * w, 0);
    ctx.lineTo(a1 * w, 0);
    ctx.lineTo(b1 * w, h);
    ctx.lineTo(b0 * w, h);
    ctx.clip();
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }
  ctx.globalAlpha = a;
}
