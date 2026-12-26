import { inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { FaceId } from "@/game/inside/faces";
import { STUFF } from "@/game/inside/worn";
import { BONE, INK, css, mix } from "@/game/palette";

/**
 * Your blade, when what you had on has come through the page with you: held out in front, and made of that. One stroke and it is
 * off again, and if you are too long about it it only comes loose. `left` is how many seconds that is.
 */
export function heldBlade(ctx: Ctx, face: FaceId, x: number, y: number, way: number, left: number): void {
  const gone = 1 - clamp(left / 0.3);
  ctx.save();
  ctx.translate(x + way * 13, y - 4 + gone * 26);
  ctx.scale(way, 1);
  ctx.rotate(-0.3 + gone * 1.1);
  ctx.globalAlpha *= 1 - gone;
  const blade = (by: number) => {
    ctx.beginPath();
    ctx.moveTo(15 - by * 0.4, -31 - by);
    ctx.quadraticCurveTo(41 + by, 0, 13 - by * 0.4, 32 + by);
    ctx.quadraticCurveTo(22 - by, 1, 15 - by * 0.4, -31 - by);
    ctx.closePath();
  };
  const { [face]: stuff } = STUFF;
  blade(2.6);
  ctx.fillStyle = css(INK, 0.8);
  ctx.fill();
  blade(1);
  ctx.fillStyle = css(BONE);
  ctx.fill();
  ctx.save();
  ctx.translate(-2.4, 0);
  blade(-0.8);
  ctx.fillStyle = css(stuff);
  ctx.fill();
  inkOver(ctx, "drag", 0.34);
  ctx.clip();
  WORK[face]?.(ctx);
  ctx.restore();
  ctx.restore();
}

/** What there is on it besides the colour, if anything of that would show on something so small. */
const WORK: Partial<Record<FaceId, (ctx: Ctx) => void>> = {
  corrugate: (ctx) => {
    ctx.fillStyle = css(INK, 0.85);
    for (const [px, py] of [
      [22.5, -10],
      [24, 9],
    ]) {
      disc(ctx, px, py, 3.4);
      ctx.fill();
    }
  },
  workbasket: (ctx) => {
    ctx.strokeStyle = css(BONE);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let py = -22; py < 26; py += 8) {
      ctx.moveTo(17, py + 2.5);
      ctx.lineTo(29, py - 2.5);
    }
    ctx.stroke();
  },
  board: (ctx) => {
    ctx.strokeStyle = css(BONE, 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let py = -24; py < 26; py += 5) {
      ctx.moveTo(18, py);
      ctx.lineTo(25, py);
    }
    ctx.stroke();
  },
  post: (ctx) => {
    ctx.strokeStyle = css(mix(STUFF.post, INK, 0.5), 0.8);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const px of [21, 25]) {
      ctx.moveTo(px - 3, -28);
      ctx.quadraticCurveTo(px + 5, 0, px - 3, 28);
    }
    ctx.stroke();
  },
};
