/**
 * A brad: a split pin with a round head, the kind that hold a paper puppet together. It holds nothing here but you. Bone, so
 * it is safe, and as round as anything in the box ever is.
 */

import { cutline } from "./cutline";
import { STEEL } from "./bosses/materials";
import { fillPoints } from "@/art/king/cutting";
import { LIGHT } from "@/art/paper/fold";
import { blob } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";

/** From the middle of the head to the rim of it. */
export const BRAD = 17;
const FACETS = 8;

export interface BradLook {
  x: number;
  y: number;
  /** How far round it has been knocked, in radians. */
  spin: number;
  /** Just struck: 1, and then less. */
  struck: number;
  /** Struck, and not ready to be again: 1, and back to 0 as it comes round. */
  spent: number;
  /** Seen from behind: the two legs of it, bent flat. */
  back?: boolean;
}

export function brad(ctx: Ctx, b: BradLook, th: Theme): void {
  const spent = clamp(b.spent);
  const pale = th.edge === INK;
  // Knocked in, and then out again.
  const r = BRAD * (1 + b.struck * 0.16 - spent * 0.2);
  const lift = lerp(1, 0.35, spent);
  ctx.save();
  ctx.translate(b.x, b.y);
  disc(ctx, 6 * lift, 9 * lift, r + 1);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  // Kept clear of whatever is behind it.
  disc(ctx, 0, 0, r + 4.5);
  ctx.fillStyle = css(mix(th.field, pale ? INK : th.wall, pale ? 0.3 : 0.6), 0.85);
  ctx.fill();
  legs(ctx, b.spin, r, b.back ? 1 : 0.62, spent, th);
  const paper = mix(BONE, mix(th.slab, th.field, 0.3), spent * 0.62);
  if (b.back) plug(ctx, r, paper);
  else head(ctx, b.spin, r, paper, 1 - spent);
  if (b.struck > 0.02) {
    disc(ctx, 0, 0, r);
    ctx.fillStyle = css(BONE, b.struck * 0.8);
    ctx.fill();
  }
  ctx.restore();
}

/** Stamped out of one piece: a rim, eight faces, and a flat on top. They go round, and the light stays where it is. */
function head(ctx: Ctx, spin: number, r: number, paper: ReturnType<typeof mix>, fresh: number): void {
  ctx.beginPath();
  blob(ctx, 0, 0, r, 0.5, 3);
  ink(ctx, mix(paper, INK, 0.42), 0.2);
  const at = (i: number, q: number): Pt => {
    const a = spin + (i / FACETS) * TAU;
    return [Math.cos(a) * r * q, Math.sin(a) * r * q];
  };
  for (let i = 0; i < FACETS; i++) {
    const k = Math.cos(spin + ((i + 0.5) / FACETS) * TAU - LIGHT);
    fillPoints(ctx, [at(i, 0.94), at(i + 1, 0.94), at(i + 1, 0.55), at(i, 0.55)], css(mix(paper, INK, 0.24 - 0.24 * k)));
  }
  ctx.beginPath();
  for (let i = 0; i < FACETS; i++) ctx.lineTo(...at2(at(i, 0.57)));
  ctx.closePath();
  ink(ctx, mix(paper, BONE, 0.35 * fresh), 0.34);
  // One nick in it, so that you can see it turn.
  fillPoints(ctx, [at(0.25, 0.5), at(0.75, 0.5), at(0.5, 0.12)], css(INK, 0.32 + 0.2 * fresh));
}
const at2 = ([x, y]: Pt): [number, number] => [x, y];

/** The other side of it. */
function plug(ctx: Ctx, r: number, paper: ReturnType<typeof mix>): void {
  ctx.beginPath();
  blob(ctx, 0, 0, r * 0.62, 0.5, 6);
  ink(ctx, mix(paper, INK, 0.12), 0.4);
  ctx.strokeStyle = css(INK, 0.5);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = css(INK, 0.55);
  ctx.fillRect(-r * 0.4, -1.2, r * 0.8, 2.4);
}

/** Two legs, pushed through and spread. */
function legs(ctx: Ctx, spin: number, r: number, far: number, spent: number, th: Theme): void {
  for (const way of [0.35, Math.PI - 0.2]) {
    const a = spin * 0.35 + way;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (u: number, v: number): Pt => [c * u - s * v, s * u + c * v];
    const long = r * (1 + 0.85 * far);
    const leg = [at(0, -4.4), at(long - 4, -3.6), at(long, 0), at(long - 4, 3.6), at(0, 4.4)];
    const metal = mix(mix(STEEL.base, BONE, 0.45), th.slab, spent * 0.5);
    ctx.save();
    ctx.translate(1.5, 2.5);
    fillPoints(ctx, leg, css(INK, 0.55));
    ctx.restore();
    fillPoints(ctx, leg, css(metal));
    fillPoints(ctx, [at(0, 0), at(long, 0), at(long - 4, 3.6), at(0, 4.4)], css(mix(metal, INK, 0.35)));
  }
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function bradOutline(ctx: Ctx, x: number, y: number, th: Theme): void {
  cutline(ctx, (c) => blob(c, x, y, BRAD, 0.7, 3), th);
}
