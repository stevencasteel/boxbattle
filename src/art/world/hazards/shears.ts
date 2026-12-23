import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import type { Shears } from "@/game/world/hazards/shears";
import { BRIGHT, fitting } from "./card";

/** A big pair of scissors: the two blades, their handles and, if they point along, the post that holds them up. */

/** One blade of the two, from the rivet along x, with its edge towards +y. */
function blade(ctx: Ctx, len: number, color: RGB, edge: RGB): void {
  ctx.beginPath();
  ctx.moveTo(-14, -15);
  ctx.quadraticCurveTo(len * 0.5, -21, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 14, -14, 17);
  ctx.closePath();
  ink(ctx, color, 0.42);
  ctx.beginPath();
  ctx.moveTo(18, 13);
  ctx.quadraticCurveTo(len * 0.5, 14, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 3, 18, 6);
  ctx.closePath();
  ctx.fillStyle = css(edge);
  ctx.fill();
}

export function shears(ctx: Ctx, g: Game, s: Shears): void {
  const { theme: th } = g.backdrop;
  const { len, a } = s.def;
  const { x, y } = s.at;
  const flat = Math.abs(Math.cos(a)) > 0.5;
  if (flat) {
    // A post to hold it up.
    ctx.beginPath();
    ctx.rect(x - 13, y, 26, SIZE);
    fitting(ctx, th, 0.35);
    inkOver(ctx, "shade", 0.4);
  }
  if (s.warn) {
    // All of where they are about to be.
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len + 4, a - s.wide - 0.05, a + s.wide + 0.05);
    ctx.closePath();
    ctx.fillStyle = css(AMBER, 0.12 + 0.16 * s.warn);
    ctx.fill();
    ctx.strokeStyle = css(AMBER, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(x, y, len + 4, a - s.wide, a + s.wide);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const shake = s.warn ? Math.sin(g.time * 90) * 0.012 * (0.4 + s.warn) : 0;
  const tone = (c: RGB) => mix(mix(c, AMBER, s.warn * 0.4), BONE, clamp(s.kick * 2 - 1.2));
  // Whichever is on top, or to the left, has the light on it.
  const lower = Math.cos(a) - Math.sin(a) > 0 ? 1 : -1;
  for (const shadow of [true, false]) {
    for (const k of [lower, -lower]) {
      ctx.save();
      ctx.translate(x + (shadow ? 9 : 0), y + (shadow ? 14 : 0));
      ctx.rotate(a + k * (s.gape * s.wide + 0.035) + shake * k + s.kick * 0.05 * Math.sin(s.kick * 20));
      ctx.scale(1, -k);
      // The handle goes the other way, on the other side.
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.quadraticCurveTo(-40, 18, -58, 6);
      ctx.ellipse(-92, 26, 44, 30, 0.35, -0.6, TAU - 0.6);
      ctx.ellipse(-92, 26, 27, 16, 0.35, 0, TAU, true);
      if (shadow) {
        ctx.fillStyle = "rgb(0 0 0 / .28)";
        ctx.fill("evenodd");
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(len * 0.5, -20, len + 5, 1);
        ctx.quadraticCurveTo(len * 0.5, 14, 0, 16);
        ctx.fill();
      } else {
        ctx.fillStyle = css(mix(mix(th.slab, th.haze, 0.25), th.wall, k === lower ? 0.3 : 0));
        ctx.fill("evenodd");
        // The lower one is in its own shade.
        blade(ctx, len, tone(k === lower ? mix(RED, BLOOD, 0.72) : RED), tone(k === lower ? mix(RED, BLOOD, 0.2) : BRIGHT));
      }
      ctx.restore();
    }
  }
  disc(ctx, x, y, 11);
  fitting(ctx, th);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.4));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 4);
  ctx.lineTo(x + 6, y + 4);
  ctx.stroke();
}
