/** The sky of a place, with the sun in it, and the dial round the sun if that is where it is. */

import { blob } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { layDial } from "./dial/engraving";
import { PLACES } from "./places";
import { printOf } from "./prints";
import { airOf, isDay, sunOf } from "./tones";
import { mix, type RGB, type Theme } from "@/game/palette";
import { SIZE, SUN } from "@/game/tuning";

/** What he has been getting farther away from. */
function sun(ctx: Ctx, th: Theme, r: number): void {
  // By day it is paper; by night it is only a paler piece of the dark.
  const day = isDay(th);
  // Where the light is in front of you, it is only a disc in the sky.
  const behind = PLACES.get(th)!.brighter === "ahead";
  const glow: RGB = day ? [255, 251, 242] : mix(th.haze, sunOf(th), behind ? 0.2 : 0.5 + 0.3 * Math.min(1, airOf(th)));
  if (!behind) halo(ctx, SUN.x, SUN.y, r * 2.4 + 120, glow, day ? 0.8 : 0.5);
  ctx.beginPath();
  blob(ctx, SUN.x, SUN.y, r, 2.4, 2);
  ink(ctx, glow, day ? 0.1 : 0.34);
  if (day) return;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, r - 2, -0.5, 1.9);
  ctx.quadraticCurveTo(SUN.x + r * 0.4, SUN.y + r * 0.4, SUN.x + Math.cos(-0.5) * r, SUN.y + Math.sin(-0.5) * r);
  inkOver(ctx, "shade", 0.26);
}

/** The last couple of skies with the sun in them. It hardly ever moves. */
const skies: { of: HTMLCanvasElement; r: number; img: HTMLCanvasElement; q: Ctx }[] = [];

/** All of it, edge to edge: there is nothing to paint behind this. `r` is how big the sun still is. */
export function drawSky(ctx: Ctx, th: Theme, r: number): void {
  const of = printOf(th, "sky").img;
  const { dial, sky } = PLACES.get(th)!;
  if (sky) {
    ctx.drawImage(of, 0, 0, SIZE, SIZE);
    return;
  }
  let s = skies.find((k) => k.of === of);
  if (!s) {
    const [img, q] = newCanvas(of.width, of.height);
    s = { of, r: -1, img, q };
    if (skies.push(s) > 2) skies.shift();
  }
  if (Math.abs(s.r - r) > 0.7) {
    s.r = r;
    s.q.setTransform(1, 0, 0, 1, 0, 0);
    s.q.drawImage(of, 0, 0);
    s.q.scale(of.width / SIZE, of.width / SIZE);
    sun(s.q, th, r);
    // The sun gets smaller, and what is drawn round it doesn't.
    if (dial?.on === "sky") layDial(s.q, th, dial, of.width / SIZE);
  }
  ctx.drawImage(s.img, 0, 0, SIZE, SIZE);
}
