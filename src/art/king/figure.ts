/**
 * Him, put together: any of his six forms, holding himself any way. `king` draws the one in the fight with it, and `drawForm`
 * is for everywhere else he is seen.
 */

import { bladeRim, hubRim } from "./blades";
import { tracePoints } from "./cutting";
import { drawEye, type EyeLook } from "./eye";
import { chips, glassMiddle, glassBack, glassBladeFaces } from "./glass";
import { BRICK, CARD, HOLE, PLUM } from "./materials";
import { dents, sawPlate, sawTooth } from "./saw";
import { quilt, redCorners, sheetRim, tears, tinSheet } from "./squares";
import { stuckPointFastening, stuckPoint, stuckRim, type StuckPoint } from "./stuckPoints";
import { boil } from "@/art/paper/edges";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import { FORMS, type Form } from "@/game/king/forms";
import { BLOOD, BONE, INK, RED, css, hex, mix, type RGB } from "@/game/palette";

/** Everything there is to know about him to draw him. */
export interface Figure {
  form: Form;
  /** How big he is: the radius everything about him is measured in. */
  r: number;
  time: number;
  spin: number;
  /** Which way each of his points points, how much of it there is, and how far it is trailing. */
  limbs: readonly { a: number; len: number; bend: number }[];
  look: EyeLook;
  /** How many squares have been torn out of him. */
  gone: number;
  /** How badly beaten, 0 to 1. */
  hurt: number;
  /** How far he has come apart in the middle. */
  gape: number;
  /** Just struck: everything light is dark and everything dark is light. */
  hot: boolean;
  /** About to do something. */
  warn?: RGB;
  /** Kept clear all round him, in this. */
  clear?: RGB;
  /** Nothing but the shape of him. */
  flat?: RGB;
  /** What he is still changing out of, and whether each of his points has. */
  was?: { form: Form; changed: (i: number) => boolean };
  /** Which of the four cuttings-out is showing. */
  seed: number;
}

const LID: Record<Form["material"], RGB> = {
  card: hex("#7c3226"),
  paint: hex("#74293f"),
  tin: hex("#54506a"),
  steel: hex("#3a4056"),
  creep: hex("#20233c"),
  glass: hex("#07060c"),
};

const EYE = 38;

/** Him, as far as this one of his points is concerned: still the last form, if it hasn't changed yet. */
const asLimbIsNow = (f: Figure, i: number): Figure =>
  f.was && !f.form.sheets.length && !f.was.changed(i) ? { ...f, form: f.was.form } : f;

/** One of the points he has stuck on himself, if that is the kind this is. */
function stuckPointOf(f: Figure, i: number): StuckPoint | null {
  const l = f.form.limbs[i];
  const crooked = i === f.form.limbs.length - 1;
  if (!crooked && (l.sheet !== undefined || !f.form.sheets.length)) return null;
  return { i, crooked, long: (l.reach - l.root) * 100, wide: l.wide * 100, stuff: crooked ? CARD : i === 4 ? PLUM : BRICK };
}

/** Go to where a limb is fixed on, so that `x` is outwards along it. */
function atLimb(ctx: Ctx, f: Figure, i: number, work: (lean: number) => void): void {
  const { a, len, bend } = f.limbs[i];
  const { root, lean } = asLimbIsNow(f, i).form.limbs[i];
  if (len < 0.02) return;
  ctx.save();
  ctx.rotate(a);
  ctx.translate(root * 100, 0);
  ctx.rotate(lean + bend);
  ctx.scale(len, 0.55 + 0.45 * Math.min(1, len));
  work(a + lean + bend);
  ctx.restore();
}

/** All of him as one shape, for `shadow` and for `figure`. */
export function shape(f: Figure): Path2D {
  const all = new Path2D();
  const { form } = f;
  form.sheets.forEach((_, i) => tracePoints(all, sheetRim(f, i)));
  if (!form.sheets.length) tracePoints(all, hubRim(f));
  form.limbs.forEach((_, i) => {
    const { a, len, bend } = f.limbs[i];
    const q = asLimbIsNow(f, i);
    const l = q.form.limbs[i];
    if (l.sheet !== undefined || len < 0.02) return;
    const m = new DOMMatrix();
    m.rotateSelf((a * 360) / TAU)
      .translateSelf(l.root * 100, 0)
      .rotateSelf(((l.lean + bend) * 360) / TAU)
      .scaleSelf(len, 0.55 + 0.45 * Math.min(1, len));
    const s = stuckPointOf(q, i);
    all.addPath(s ? stuckRim(q, s) : bladeRim(q, i), m);
  });
  return all;
}

/** `all` is his `shape`. */
export function shadow(ctx: Ctx, f: Figure, all: Path2D, color: string): void {
  ctx.save();
  ctx.scale(f.r / 100, f.r / 100);
  ctx.fillStyle = color;
  ctx.fill(all);
  ctx.restore();
}

/** Him, about (0, 0). `all` is his `shape`, if you have it already. */
export function figure(ctx: Ctx, f: Figure, all = shape(f)): void {
  ctx.save();
  ctx.scale(f.r / 100, f.r / 100);
  ctx.lineJoin = "round";
  if (f.clear) {
    ctx.strokeStyle = css(f.clear);
    ctx.lineWidth = 16;
    ctx.stroke(all);
  }
  if (f.warn) {
    ctx.strokeStyle = css(f.warn);
    ctx.lineWidth = 10;
    ctx.lineJoin = "miter";
    ctx.stroke(all);
  }
  if (f.hot && !f.flat) {
    ctx.strokeStyle = css(RED);
    ctx.lineWidth = 7;
    ctx.stroke(all);
  }
  if (f.flat || f.hot) {
    ctx.fillStyle = css(f.flat ?? BONE);
    ctx.fill(all);
  }
  if (!f.flat) {
    if (!f.hot) bodyAndPoints(ctx, f);
    socket(ctx, f);
  }
  ctx.restore();
}

/** Everything he is made of, from the back. */
function bodyAndPoints(ctx: Ctx, f: Figure): void {
  const { material } = f.form;
  const last = f.form.limbs.length - 1;
  const on = stuckPointOf(f, last)!;
  if (material === "card" || material === "paint" || material === "tin") {
    f.form.limbs.forEach((_, i) => {
      const s = stuckPointOf(f, i);
      if (s && i !== last) atLimb(ctx, f, i, (lean) => stuckPoint(ctx, f, s, lean));
    });
    if (material === "tin") {
      redCorners(ctx, f, 0, [0, 2]);
      quilt(ctx, f, 0, 0);
      redCorners(ctx, f, 1, [1, 2]);
      tinSheet(ctx, f, 1, f.gone);
    } else quilt(ctx, f, 0, f.gone);
    if (f.hurt > 0.04) tears(ctx, f, f.hurt);
    f.form.limbs.forEach((_, i) => {
      const s = stuckPointOf(f, i);
      if (s && i !== last) atLimb(ctx, f, i, () => stuckPointFastening(ctx, s));
    });
  } else {
    if (material === "glass") glassBack(ctx, f);
    for (let i = 0; i < last; i++) atLimb(ctx, f, i, (lean) => blade(ctx, f, i, lean));
    if (material === "glass") glassMiddle(ctx, f);
    else sawPlate(ctx, f);
    if (f.hurt > 0.04 && material !== "glass") dents(ctx, f, f.hurt);
  }
  atLimb(ctx, f, last, (lean) => {
    stuckPoint(ctx, f, on, lean);
    stuckPointFastening(ctx, on);
  });
}

/** One that isn't his first. */
function blade(ctx: Ctx, f: Figure, i: number, lean: number): void {
  const q = asLimbIsNow(f, i);
  if (q.form.material === "glass") {
    glassBladeFaces(ctx, q, i, lean);
    if (f.hurt > 0.04) chips(ctx, q, i, f.hurt);
  } else sawTooth(ctx, q, i, lean);
}

/** The one thing about him that never changes. It is painted on, and when he comes apart it slips. */
function socket(ctx: Ctx, f: Figure): void {
  const skin = LID[f.form.material];
  ctx.save();
  if (f.gape > 0.04) {
    disc(ctx, 0, 0, EYE * (1.1 + 0.5 * f.gape));
    ctx.fillStyle = css(HOLE);
    ctx.fill();
    ctx.translate(-f.gape * 14, -f.gape * 24);
    ctx.rotate(-f.gape * 0.5);
  }
  disc(ctx, 0, 0, EYE * 1.17);
  ctx.fillStyle = css(f.hot ? RED : mix(skin, INK, 0.45));
  ctx.fill();
  drawEye(ctx, f.look, EYE, skin, f.hot);
  if (f.form.material === "glass" && !f.hot) {
    ctx.strokeStyle = css(mix(RED, BLOOD, 0.35));
    ctx.lineWidth = 1.8;
    disc(ctx, 0, 0, EYE * 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

interface Showing {
  x: number;
  y: number;
  /** His radius. */
  r: number;
  time: number;
  spin?: number;
  /** How far each of his points has come out, 0 to 1. All the way, unless you say. */
  len?: (i: number) => number;
  look?: Partial<EyeLook>;
  gone?: number;
  hurt?: number;
  clear?: RGB;
  flat?: RGB;
}

/** Him as he is in a given fight, with no fight going on. */
export function drawForm(ctx: Ctx, index: number, o: Showing): void {
  const form = FORMS[index];
  const spin = o.spin ?? 0;
  ctx.save();
  ctx.translate(o.x, o.y);
  figure(ctx, {
    form,
    r: o.r,
    time: o.time,
    spin,
    limbs: form.limbs.map((l, i) => ({ a: l.a + spin, len: clamp(o.len?.(i) ?? 1), bend: 0 })),
    look: { lid: 0.14, tilt: 0, pupil: 1, lookX: 0, lookY: 0.4, ...o.look },
    gone: o.gone ?? index,
    hurt: o.hurt ?? 0,
    gape: 0,
    hot: false,
    clear: o.clear,
    flat: o.flat,
    seed: boil(o.time),
  });
  ctx.restore();
}
