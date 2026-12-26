/**
 * Printing the scenery. Everything that is behind the fight is cut out of card and inked here, once, onto sheets that
 * are then only copied. What is on each of them is in places/; prints.ts decides when, and keeps them.
 *
 * Pale things are far away and dark things are close, by a good step from each sheet to the next, because the air
 * between them is what you are really looking at. What you play on is brighter than any of it.
 */

import { blob, gouge } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { setPrintScale } from "@/art/scenery/cutouts/card";
import { DEPTHS, type Depth } from "./depths";
import { layDial } from "./dial/engraving";
import { AHEAD, MIDDLE, wayOf, type Mark, type Place } from "./place";
import { PLACES } from "./places";
import { BLACK, airOf, isDay, sunOf, tones } from "./tones";
import { TAU } from "@/engine/math";
import { rng, wander } from "@/engine/noise";
import { BONE, css, mix, type Theme } from "@/game/palette";
import { SIZE, SUN } from "@/game/tuning";

/** Printed a little below the bottom of the window, for when it shakes. */
export const BLEED = 30;

/** Rings of card round the sun, each a little darker than the last, and worked over with a gouge. */
export function printSky(th: Theme, scale: number): HTMLCanvasElement {
  const [c, q] = newCanvas(SIZE * scale, SIZE * scale);
  q.scale(scale, scale);
  const r = rng(41);
  const { sky } = PLACES.get(th)!;
  if (sky) {
    setPrintScale(scale);
    sky(q, tones(th, "deep"), r);
    return c;
  }
  const day = isDay(th);
  const { brighter } = PLACES.get(th)!;
  // On the way across the sun is behind you, and what there is to go towards is brighter than it is.
  const ahead = brighter === "ahead";
  const heart = ahead ? AHEAD : SUN;
  const deep = day ? mix(th.field, th.tint, 0.72) : mix(th.field, th.haze, (ahead ? 0.36 : 0.62) * airOf(th));
  const light = ahead ? mix(sunOf(th), BONE, 0.3) : mix(th.haze, sunOf(th), 0.62 * Math.min(1, airOf(th)));
  q.fillStyle = css(deep);
  q.fillRect(0, 0, SIZE, SIZE);
  const rings = 8;
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    const R = ahead ? 980 * (1 - u) ** 1.15 + 120 : 1120 * (1 - u) ** 1.25 + 214;
    const tone = mix(deep, day ? th.haze : light, u ** (ahead ? 1.1 : 1.5));
    q.save();
    q.shadowColor = `rgb(0 0 0 / ${day ? 0.13 : 0.26})`;
    q.shadowBlur = 22 * scale;
    q.beginPath();
    blob(q, heart.x, heart.y, R, 13, i * 3 + 1);
    q.fillStyle = css(tone);
    q.fill();
    q.restore();
    // Strokes that go round with it.
    for (const [color, n, a] of [
      [mix(tone, day ? th.tint : BLACK, 0.3), R / 7, 0.4],
      [mix(tone, day ? BONE : th.haze, 0.5), R / 12, 0.42],
    ] as const) {
      q.fillStyle = css(color, a);
      q.beginPath();
      for (let k = 0; k < n; k++) {
        const t = r() * TAU;
        const d = R - 12 - r() ** 1.6 * 110;
        gouge(q, heart.x + Math.cos(t) * d, heart.y + Math.sin(t) * d, t + Math.PI / 2, 26 + r() * 56, 1.6 + r() * 2, d * 0.02);
      }
      q.fill();
    }
  }
  if (brighter && !ahead) lightFrom(q, th, brighter === "above" ? 1 : -1, scale);
  // Down the middle, where the two pages meet.
  for (const [x, w, color] of [
    [486, 14, BLACK],
    [500, 5, day ? BONE : th.haze],
  ] as const) {
    const g = q.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, css(color, 0));
    g.addColorStop(1, css(color, day ? 0.05 : 0.22));
    q.fillStyle = g;
    q.fillRect(x, 0, w, SIZE);
  }
  q.beginPath();
  q.rect(0, 0, SIZE, SIZE);
  inkOver(q, "worn", day ? 0.08 : 0.26);
  inkOver(q, "bare", day ? 0.4 : 0.05);
  return c;
}

/** How many sheets of tissue there are between you and wherever the light is, and how far the last of them reaches. */
const TISSUE = 5;
const REACHES = 560;
/** Torn tissue, one sheet over another, getting lighter towards the top of the window or the foot of it. */
function lightFrom(q: Ctx, th: Theme, way: 1 | -1, scale: number): void {
  const pale = mix(sunOf(th), BONE, 0.25);
  for (let i = 0; i < TISSUE; i++) {
    const far = REACHES * (1 - i / TISSUE) ** 1.2;
    const y = (x: number) => (way > 0 ? 0 : SIZE) + way * (far + wander(x / 170 + i * 9) * 30 + wander(x / 31 + i * 5) * 5);
    q.save();
    q.shadowColor = `rgb(0 0 0 / ${isDay(th) ? 0.1 : 0.2})`;
    q.shadowBlur = 16 * scale;
    q.beginPath();
    q.moveTo(-40, way > 0 ? -60 : SIZE + 60);
    for (let x = -40; x <= SIZE + 40; x += 16) q.lineTo(x, y(x));
    q.lineTo(SIZE + 40, way > 0 ? -60 : SIZE + 60);
    q.closePath();
    q.fillStyle = css(pale, 0.13 + i * 0.045);
    q.fill();
    q.restore();
  }
}

/** A thin line of light along every edge on the side the sun is. Worked out at half the size: it is soft anyway. */
function catchLight(c: HTMLCanvasElement, q: Ctx, th: Theme, depth: Depth, k: number, tiles: readonly (readonly [number, number])[]): void {
  const [w, h] = [Math.round(c.width / 2), Math.round(c.height / 2)];
  const [solid, s] = newCanvas(w, h);
  s.drawImage(c, 0, 0, w, h);
  // Only what is card, and not the shadows it throws: anything half there is soon gone if you multiply it by itself.
  s.globalCompositeOperation = "destination-in";
  for (let i = 0; i < 3; i++) s.drawImage(solid, 0, 0);
  const [edge, e] = newCanvas(w, h);
  e.drawImage(solid, 0, 0);
  e.globalCompositeOperation = "destination-out";
  const place = PLACES.get(th)!;
  // The other side of everything, where the light is in front of you.
  const across = place.brighter === "ahead" ? -1.8 : 1.2;
  for (const [x, y] of tiles) e.drawImage(solid, across * k + x * Math.sign(across) * w, 1.5 * k + y * h);
  e.globalCompositeOperation = "source-in";
  const [sx, sy] = (place.light?.at ?? [SUN.x, SUN.y]).map((v) => (v * k) / 2);
  const g = e.createRadialGradient(sx, sy, 0, sx, sy, 550 * k);
  const color = isDay(th) ? BONE : mix(th.haze, sunOf(th), 0.75);
  g.addColorStop(0, css(color));
  g.addColorStop(1, css(color, place.wrap ? 0.7 : 0.25));
  e.fillStyle = g;
  e.fillRect(0, 0, w, h);
  q.globalAlpha = DEPTHS[depth].rim * (isDay(th) ? 1 : 0.4 + Math.min(1, airOf(th)) * 0.6);
  q.drawImage(edge, 0, 0, c.width, c.height);
  q.globalAlpha = 1;
}

/** What is near the sun is in its light. Not on a road, where a sheet goes by and the sun doesn't. */
function bathe(c: HTMLCanvasElement, q: Ctx, th: Theme, depth: Depth, k: number): void {
  const much = DEPTHS[depth].bathed * Math.min(1, airOf(th));
  if (!much) return;
  // Or whatever there is in the window instead of it.
  const at = PLACES.get(th)!.light?.at;
  const [x, y] = at && at[1] > 0 && at[1] < SIZE ? at : [SUN.x, SUN.y];
  const g = q.createRadialGradient(x * k, y * k, 120 * k, x * k, y * k, 760 * k);
  g.addColorStop(0, css(sunOf(th), much));
  g.addColorStop(0.45, css(sunOf(th), much * 0.42));
  g.addColorStop(1, css(sunOf(th), 0));
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = g;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "source-over";
}

/** Does it come round again, and which way? */
export const wraps = (place: Place, depth: Depth): [boolean, boolean] => {
  const way = wayOf(place, depth);
  return [!!way?.includes("x") || !!place.drift?.[depth], !!way?.includes("y")];
};

/** One sheet, with everything on it that sticks out over an edge coming back in at the other. */
export function printSheet(th: Theme, place: Place, depth: Depth, scale: number): HTMLCanvasElement {
  const paint = place[depth];
  const [across, down] = wraps(place, depth);
  const k = scale * DEPTHS[depth].grain;
  const tall = down ? SIZE : SIZE + BLEED;
  const [c, q] = newCanvas(SIZE * k, tall * k);
  // The weather isn't, nor what you are looking through.
  const leaning = depth === "far" || depth === "mid" ? place.leans : 0;
  setPrintScale(k);
  q.scale(k, k);
  for (const ox of across ? [-SIZE, 0, SIZE] : [0]) {
    for (const oy of down ? [-SIZE, 0, SIZE] : [0]) {
      q.save();
      q.translate(ox, oy);
      if (leaning) {
        q.translate(MIDDLE.x, MIDDLE.y);
        q.rotate(leaning);
        q.translate(-MIDDLE.x, -MIDDLE.y);
      }
      paint(q, tones(th, depth), rng(depth.length * 31 + 7));
      q.restore();
    }
  }
  q.setTransform(1, 0, 0, 1, 0, 0);
  const tiles = [0, -1].flatMap((x) => [0, -1].map((y) => [x, y] as const)).filter(([x, y]) => (across || !x) && (down || !y));
  finish(c, q, th, depth, k, down ? 0 : (place.mist?.[depth] ?? DEPTHS[depth].mist), tiles);
  if (place.dial?.on === depth) {
    q.scale(k, k);
    layDial(q, th, place.dial, k);
  }
  return c;
}

/** The light on it, and the air in front of it. */
function finish(
  c: HTMLCanvasElement,
  q: Ctx,
  th: Theme,
  depth: Depth,
  k: number,
  mist: number,
  tiles: readonly (readonly [number, number])[] = [[0, 0]]
): void {
  if (!PLACES.get(th)!.wrap) bathe(c, q, th, depth, k);
  if (DEPTHS[depth].rim) catchLight(c, q, th, depth, k, tiles);
  if (!mist) return;
  const g = q.createLinearGradient(0, 380 * k, 0, 960 * k);
  const color = isDay(th) ? th.haze : mix(th.field, th.haze, 0.62 * airOf(th));
  g.addColorStop(0, css(color, 0));
  g.addColorStop(1, css(color, isDay(th) ? mist * 0.4 : mist));
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = g;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "source-over";
}

/** Something there is only one of, on a sheet of its own. */
export function printMark(th: Theme, m: Mark, scale: number): HTMLCanvasElement {
  const [c, q] = newCanvas(m.w * scale, m.h * scale);
  setPrintScale(scale);
  q.scale(scale, scale);
  m.paint(q, tones(th, m.depth), rng(m.w));
  q.setTransform(1, 0, 0, 1, 0, 0);
  finish(c, q, th, m.depth, scale, 0);
  return c;
}
