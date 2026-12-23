/** One of his points once it is off him: thrown, or lying about. */

import { fillPoints, keptPath, fillRed, serrate, type Edge } from "./cutting";
import { pin, staple, tape } from "./fastenings";
import { BRICK, CARD, HOLE, OBSIDIAN, PLUM, ROSE, SMOKE, STEEL, TIN, lit, type Stuff } from "./materials";
import { inkOver } from "@/art/paper/ink";
import { polygon, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import type { Form } from "@/game/king/forms";
import { BONE, INK, css, hex, mix, type RGB } from "@/game/palette";
import { wander } from "@/engine/noise";

/** Its corners, forty from the middle. */
const TIPS: readonly Pt[] = [0, 1, 2].map((i): Pt => [Math.cos((i / 3) * TAU) * 40, Math.sin((i / 3) * TAU) * 40]);

const stuffOf = (f: Form, i: number): Stuff => {
  if (i === f.limbs.length - 1) return CARD;
  if (f.material === "paint") return [CARD, ROSE, CARD, BRICK, PLUM, BRICK][i];
  if (f.material === "tin") return i < 4 ? BRICK : TIN;
  return { card: CARD, steel: STEEL, creep: i % 2 ? STEEL : SMOKE, glass: OBSIDIAN }[f.material];
};
const EDGE: Record<Form["material"], Edge> = {
  card: { teeth: 5, deep: 9, rough: 0.45 },
  paint: { teeth: 6, deep: 10, rough: 0.95 },
  tin: { teeth: 7, deep: 10, rough: 0.8 },
  steel: { teeth: 6, deep: 8, rough: 0 },
  creep: { teeth: 7, deep: 8.5, rough: 0.35 },
  glass: { teeth: 9, deep: 6.5, rough: 0.12 },
};

/**
 * Drawn round the middle of it, `size` from there to each corner. `lean` is how it is lying, for the light. `spent`,
 * it has gone the colour of everything else that is safe, and there is nothing sharp left on it.
 */
export function loosePoint(ctx: Ctx, f: Form, limb: number, size: number, lean: number, spent = 0): void {
  const crooked = limb === f.limbs.length - 1;
  const s = stuffOf(f, limb);
  const hard = !crooked && f.index > 2;
  const c = (v: RGB) => css(mix(v, BONE, spent * 0.85));
  ctx.save();
  ctx.scale(size / 40, size / 40);
  // The peak of it, a little off the middle. Card has a crease, and glass has a face for every blow.
  const mid: Pt = [wander(limb * 3) * 7, wander(limb * 5) * 7];
  TIPS.forEach((p, i) => {
    const q = TIPS[(i + 1) % 3];
    const a = lean + ((i + 0.5) / 3) * TAU;
    fillPoints(ctx, [mid, p, q], c(lit(s, a)));
    if (!hard) return;
    const e = (t: number, o: number): Pt => [(p[0] + (q[0] - p[0]) * t) * o, (p[1] + (q[1] - p[1]) * t) * o];
    fillPoints(ctx, [e(0.1, 0.74), p, q, e(0.9, 0.74)], c(lit(s, a + 0.7)));
  });
  polygon(ctx, 40, 3);
  inkOver(ctx, hard ? "worn" : "drag", hard ? 0.25 : 0.4);
  if (!hard) inkOver(ctx, "worn", 0.4);
  if (s === OBSIDIAN) {
    ctx.strokeStyle = c(OBSIDIAN.hi);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const p of TIPS) {
      ctx.moveTo(...mid);
      ctx.lineTo(...p);
    }
    ctx.stroke();
  } else if (s === PLUM || s === ROSE) {
    ctx.fillStyle = css(s === ROSE ? PLUM.base : hex("#eadbb4"), 0.8);
    ctx.beginPath();
    for (const [x, y] of [
      [-10, -12],
      [4, 2],
      [-12, 8],
      [18, -2],
    ]) {
      ctx.moveTo(x + 4, y);
      ctx.arc(x, y, 4, 0, 7);
    }
    ctx.fill();
  }
  const edge = EDGE[crooked ? "card" : f.material];
  const sides = crooked ? 1 : [1, 2, 2, 3, 3, 3][f.index];
  if (spent < 0.9) {
    const p = keptPath(`loose/${f.index}/${limb}`, 0, (e) => {
      for (let i = 0; i < sides; i++) serrate(e, TIPS[i], TIPS[(i + 1) % 3], edge, limb * 3 + i * 7, 5);
    });
    ctx.save();
    ctx.globalAlpha *= 1 - spent;
    fillRed(ctx, p, false);
    ctx.restore();
  }
  // Still with a bit of whatever it was held on by.
  if (crooked) tape(ctx, -14, 2, Math.PI / 2 + 0.2, 52, 11, 2);
  else if (f.material === "paint") pin(ctx, -9, 8, 2.6, hex("#e7b9bf"));
  else if (f.material === "tin") for (const y of [-14, 10]) staple(ctx, -12, y, 0.3 + y * 0.03, 13);
  else if (hard && f.material !== "glass") {
    ctx.fillStyle = css(mix(HOLE, INK, spent));
    ctx.beginPath();
    ctx.arc(-6, 0, 4.4, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
