import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import type { At, Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import type { Game } from "@/game/game";
import { AMBER, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";

/** How one kind of minion looks, and the eyes and tails that several of them share. The list of them is minions.ts. */
export interface Look {
  /** Half a side of the square it was. */
  size: number;
  /** How it holds itself, this instant: every corner of its sheet. `i` is which, if there are several of it. */
  pose(f: Minion, alpha: number, i: number): V3[];
  /** Its face, on that. `look` is the way to you. */
  face(ctx: Ctx, f: Minion, at: V3[], look: [number, number], i: number): void;
  /** How far over the whole of it is. */
  lean?(f: Minion, i: number): number;
  /** Whatever else there is of it, on either side of the paper. */
  behind?(ctx: Ctx, g: Game, f: Minion, color: RGB, x: number, y: number): void;
  inFront?(ctx: Ctx, f: Minion, x: number, y: number): void;
  /** As much of where it is about to go as wants drawing, if that isn't all of it. */
  lane?(f: Minion): At[];
}

/** A round white with a dot that follows you. Closed, it is a line. `tilt` is how its brow leans, if it has one. */
export function bead(ctx: Ctx, x: number, y: number, r: number, look: readonly [number, number], open: number, white: RGB, tilt = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = css(INK, 0.55);
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 1.6, Math.max(1.6, r * Math.min(1, open)) + 1.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, r, Math.max(1.5, r * Math.min(1, open)), 0, 0, TAU);
  ctx.fillStyle = css(white);
  ctx.fill();
  if (open > 0.35) {
    ctx.fillStyle = css(INK);
    disc(ctx, look[0] * r * 0.42, look[1] * r * 0.42 * Math.min(1, open), r * (open > 1 ? 0.36 : 0.5));
    ctx.fill();
  }
  if (tilt) {
    // A brow, and what it thinks of you.
    ctx.rotate(tilt);
    ctx.fillStyle = css(mix(RED, INK, 0.45));
    ctx.fillRect(-r * 1.25, -r * 1.35, r * 2.5, r * 0.75);
  }
  ctx.restore();
}

/** Everybody blinks, and never two together. */
export const blinks = (f: Minion, i = 0): number => ((f.age + i * 0.9 + f.homeX * 0.013) % 2.7 < 0.1 ? 0.1 : 1);
/** Screwed up with laughing, wide with worry, or blinking the way it always does. */
export const feels = (f: Minion, i = 0): number => (f.glee > 0 ? 0.45 : f.worry > 0 ? 1.25 : blinks(f, i));
/** Shaking with it, from side to side: 1 to -1, and nothing when it isn't laughing. */
export const giggle = (f: Minion): number => Math.sin(f.age * 26) * clamp(f.glee * 4);
/** The whites of their eyes, which go amber when they are about to do something. */
export const mood = (f: Minion): RGB => (f.tell > 0 ? mix(BONE, AMBER, clamp(f.tell * 3)) : BONE);

/** A strip of the same paper, tied on, and always a little behind. */
export function streamer(ctx: Ctx, f: Minion, color: RGB): void {
  ctx.lineCap = "round";
  for (const [w, c] of [
    [3.4, mix(color, INK, 0.35)],
    [2, mix(color, BONE, 0.3)],
  ] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.beginPath();
    f.tail!.trace(ctx);
    ctx.stroke();
  }
}
