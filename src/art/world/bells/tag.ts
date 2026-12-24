import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import type { Bell } from "@/game/world/bells/bell";
import { dull, type Dressing } from "./look";

/** The tag on a bell that has a place in the tune. */
export const tag: Dressing = {
  front(ctx, g, b, { hue, rung, idle }) {
    const plain = dull(g.backdrop.theme);
    if (b.nth) card(ctx, b, idle ? plain : hue, idle ? plain : rung ? hue : BONE, b.clap * 0.8);
  },
};

/** Tied on underneath: blank, until it turns over to say which of them this is, in `face`. */
function card(ctx: Ctx, b: Bell, back: RGB, face: RGB, sway: number): void {
  ctx.save();
  ctx.translate(0, 18);
  ctx.rotate(sway);
  ctx.strokeStyle = css(BONE, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.stroke();
  const turned = Math.cos(b.tag * Math.PI);
  ctx.translate(0, 22);
  ctx.scale(Math.max(0.08, Math.abs(turned)) * (1 + 0.24 * b.tag), 1 + 0.24 * b.tag);
  const wide = 38;
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(5, -4);
    ctx.lineTo(wide / 2, 5);
    ctx.lineTo(wide / 2, 27);
    ctx.lineTo(-wide / 2, 27);
    ctx.lineTo(-wide / 2, 5);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 6);
  outline();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  const front = turned < 0;
  outline();
  ink(ctx, front ? face : mix(back, INK, 0.4), 0.24);
  ctx.fillStyle = css(front ? INK : BONE, front ? 1 : 0.35);
  if (front)
    for (let i = 0; i < b.nth; i++) {
      disc(ctx, (i - (b.nth - 1) / 2) * 11, 15.5, 4.6);
      ctx.fill();
    }
  else ctx.fillRect(-9, 13, 18, 2.4);
  ctx.restore();
}
