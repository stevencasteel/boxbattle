import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { HandPose, HandsPose } from "@/game/inside/bosses/poses";
import type { Theme } from "@/game/palette";
import { hand, handOutline } from "./hand";

/** THE HAND, and the other one. How large each is seen says how far up off the page it is, and so does how far off its shadow has got. */

/** How much larger one is for being all the way up. */
const NEARER = 0.2;

function up(ctx: Ctx, h: HandPose, draw: () => void): void {
  const k = 1 + NEARER * h.lift;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(k, k);
  ctx.translate(-h.x, -h.y);
  draw();
  ctx.restore();
}

/** On the page, a long way under it. */
function shadow(ctx: Ctx, h: HandPose): void {
  if (h.lift < 0.05 || h.gone) return;
  const [u, v] = [Math.sin(h.tilt), -Math.cos(h.tilt)];
  const shut = h.fingers[2];
  ctx.save();
  ctx.translate(h.x + 34 * h.lift, h.y + 62 * h.lift);
  ctx.strokeStyle = `rgb(0 0 0 / ${0.3 - 0.1 * h.lift})`;
  ctx.lineCap = "round";
  ctx.lineWidth = 206;
  ctx.beginPath();
  ctx.moveTo(-u * 30, -v * 30);
  ctx.lineTo(u * (170 - 110 * shut), v * (170 - 110 * shut));
  ctx.stroke();
  ctx.restore();
}

/** From the middle of the palm to the end of the longest of the red, straight; how much shorter that is with the fingers half in; and how far in that is. */
const [LONG, SHORTER, DRAWN] = [368, 95, 0.3];
const RAISED = 40;
/** Where the ground is, near enough. */
const GROUND = 872;
/** Over the ground, waiting, it draws its fingers in as far as it has to. They only go out flat when it comes down. */
function drawnIn(h: HandPose): HandPose {
  const k = 1 + NEARER * h.lift;
  const want = clamp((h.y + LONG * k - GROUND) / (SHORTER * k)) * clamp(h.lift / 0.4) * clamp((-Math.cos(h.tilt) - 0.85) / 0.1);
  if (want <= 0) return h;
  // And whatever is still in the way of the ground, it holds itself up out of.
  const [thumb, ...four] = h.fingers;
  return {
    ...h,
    y: h.y - RAISED * want,
    fingers: [thumb, ...four.map((c) => Math.max(c, DRAWN * want))] as unknown as HandPose["fingers"],
  };
}

/** The one that is in front is drawn last. */
export const gloves = (p: HandsPose): HandPose[] => (p.two ? [p.two, p] : [p]).map(drawnIn);

export function glove(ctx: Ctx, h: HandPose, time: number, th: Theme): void {
  shadow(ctx, h);
  up(ctx, h, () => hand(ctx, h, time, th));
}

export function gloveOutline(ctx: Ctx, h: HandPose, th: Theme): void {
  up(ctx, h, () => handOutline(ctx, h, th));
}
