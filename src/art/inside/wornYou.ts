import type { Bend } from "@/art/characters/player";
import { fillPoints } from "@/art/king/cutting";
import { inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import type { FaceId } from "@/game/inside/faces";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import { BRASS, GLOVE, WOOD } from "./bosses/materials";
import { mark } from "./mark";

/**
 * What you have on, as a piece of whoever it was, put on to a square of card by somebody who was in a hurry. All of it is drawn
 * on a square forty across, and kept clear of your eyes in the middle and your four edges round the outside.
 */
interface Look {
  /** The colour of you, on this side, and of whatever is behind you. */
  you: RGB;
  behind: RGB;
  /** How much of what it does it is doing. */
  lift: number;
  /** How much of the last mouthful is still in it. */
  full?: number;
}

const HERE: Readonly<Record<FaceId, (ctx: Ctx, look: Look) => void>> = {
  /** Two holes, right through you. */
  corrugate: (ctx, { you, behind, full = 0 }) => {
    for (const x of [-9.6, 9.6]) {
      disc(ctx, x, 10.4, 4.7);
      ctx.fillStyle = css(mix(you, INK, 0.62));
      ctx.fill();
      disc(ctx, x + 0.7, 11, 3.9);
      ctx.fillStyle = css(behind);
      ctx.fill();
      if (!full) continue;
      disc(ctx, x + 0.7, 11, 3.9 * Math.min(1, full * 1.5));
      ctx.fillStyle = css(mix(you, INK, 0.34));
      ctx.fill();
    }
  },
  /** Sewn, down one side, and the end of the thread left hanging. */
  workbasket: (ctx, { you }) => {
    const x = -13.4;
    const cross = () => {
      ctx.beginPath();
      for (const y of [-9.6, -0.8, 8]) {
        ctx.moveTo(x - 3.4, y - 3);
        ctx.lineTo(x + 3.2, y + 3.4);
        ctx.moveTo(x + 3.4, y - 3.2);
        ctx.lineTo(x - 3.2, y + 3);
      }
      ctx.moveTo(x + 3, 11);
      ctx.quadraticCurveTo(x + 9, 11.5, x + 7, 17);
      ctx.quadraticCurveTo(x + 6, 21, x + 11, 23);
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.save();
    ctx.translate(0.9, 1.3);
    ctx.strokeStyle = css(mix(you, INK, 0.6), 0.8);
    ctx.lineWidth = 2;
    cross();
    ctx.restore();
    ctx.strokeStyle = css(BONE);
    cross();
  },
  /** A brad, and what has been drawn round it. */
  board: (ctx, { you }) => {
    ctx.strokeStyle = css(BONE, 0.92);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 10.6, 11.6, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    disc(ctx, 0.7, 11.6, 3.7);
    ctx.fillStyle = css(mix(you, INK, 0.65));
    ctx.fill();
    disc(ctx, 0, 10.6, 3.6);
    ctx.fillStyle = css(BRASS.hi);
    ctx.fill();
    ctx.strokeStyle = css(BRASS.lo);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2, 11.4);
    ctx.lineTo(2, 9.8);
    ctx.stroke();
  },
  /** Dipped in it, and it has run. */
  spill: (ctx, { you }) => {
    ctx.beginPath();
    ctx.moveTo(-15.4, 15.4);
    ctx.lineTo(-15.4, 8.5);
    ctx.quadraticCurveTo(-10, 4.6, -5.5, 8.4);
    ctx.quadraticCurveTo(-1, 12, 3, 8);
    ctx.bezierCurveTo(6, 4.4, 8.6, 8.4, 11.2, 4);
    ctx.quadraticCurveTo(13, -3, 15.4, -5);
    ctx.lineTo(15.4, 15.4);
    ctx.closePath();
    ctx.fillStyle = css(mix(you, INK, 0.84));
    ctx.fill();
    disc(ctx, 13, -10, 1.9);
    ctx.fill();
    disc(ctx, -12.4, 2.4, 1.3);
    ctx.fill();
  },
  /** A block of wood along the bottom of you. */
  post: (ctx) => {
    ctx.fillStyle = css(INK, 0.35);
    ctx.fillRect(-19, 8.4, 40, 14);
    fillPoints(
      ctx,
      [
        [-20.5, 8],
        [20.2, 7.4],
        [20.8, 20.6],
        [-20, 21],
      ],
      css(WOOD.base)
    );
    inkOver(ctx, "drag", 0.4);
    ctx.fillStyle = css(WOOD.hi, 0.85);
    ctx.fillRect(-20.2, 7.8, 40.4, 2);
    ctx.fillStyle = css(WOOD.lo);
    ctx.fillRect(-20, 17.2, 40.6, 3.6);
  },
  /** Fingers of a soft white glove at both your top corners. Coming down on them, they are up. */
  lid: (ctx, { lift }) => {
    for (const way of [-1, 1]) {
      for (const [i, a] of [0.05, 0.42, 0.8].entries()) {
        ctx.save();
        ctx.translate(way * (18.4 - i * 3.1), -16.6 - i * 0.8);
        ctx.rotate(way * (1.75 - a - lift * (1.5 - a * 0.7)));
        ctx.beginPath();
        ctx.roundRect(-2.7, -13 + i * 1.2 - lift * 3, 5.4, 15 + lift * 3, 2.7);
        ctx.fillStyle = css(mix(GLOVE.base, GLOVE.hi, 0.6 - i * 0.2));
        ctx.fill();
        ctx.strokeStyle = css(GLOVE.lo, 0.8);
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }
  },
};

/** On a square this size, about (0, 0). */
export function wornYou(ctx: Ctx, face: FaceId, size: number, look: Look, bend?: Bend, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.scale(size / 40, size / 40);
  if (bend) ctx.translate(-bend.curlX * 0.3, -bend.curlY * 0.3);
  HERE[face](ctx, look);
  ctx.restore();
}

/** What is on the other side of you: one corner turned up, so that you can see whose it is. */
export function cornerOf(ctx: Ctx, face: FaceId, size: number, you: RGB, behind: RGB): void {
  const h = size / 2;
  const e = size * 0.46;
  ctx.fillStyle = css(behind);
  ctx.beginPath();
  ctx.moveTo(h + 2, h - e);
  ctx.lineTo(h + 2, h + 2);
  ctx.lineTo(h - e, h + 2);
  ctx.closePath();
  ctx.fill();
  fillPoints(
    ctx,
    [
      [h, h - e],
      [h - e, h],
      [h - e * 0.94, h - e * 0.98],
    ],
    css(mix(you, INK, 0.36))
  );
  inkOver(ctx, "shade", 0.3);
  ctx.save();
  ctx.translate(h - e * 0.68, h - e * 0.68);
  ctx.rotate(wander(size) * 0.1);
  mark(ctx, face, 0, 0, size * 0.105, BONE, 0.95);
  ctx.restore();
}
