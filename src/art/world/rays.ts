/**
 * His shield going, as it would be on a poster: strips of card, torn off all at once, flying out from behind him. Each is cut
 * and printed once in the colour of the shield it was, and then only turned and copied.
 */

import { cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import { watch } from "@/art/moment";
import { sunOf } from "@/art/scenery/tones";
import { TAU, clamp, easeOut, overshoot } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";

/** How long a strip is printed, how much room there is across it, and how many different ones there are. */
const [LONG, ROOM] = [560, 150];
const CUTS = 6;
/** How many of them go, and seconds until the last is out of the window. */
const STRIPS = 13;
const GONE = 0.85;
/** Nothing comes past you: this much either side of the way to where you are is left alone. */
const CLEAR = 0.3;

const since = watch();
/** For the shield he has, and the one that has just gone. */
const printed: { hue: RGB; th: Theme; strips: HTMLCanvasElement[] }[] = [];

/** One strip, from the end that was nearest him. Even ones are torn off at the far end, and odd ones folded over. */
function print(i: number, color: RGB, under: RGB): HTMLCanvasElement {
  const [c, q] = newCanvas(LONG + 40, ROOM);
  q.translate(12, ROOM / 2);
  const [near, far] = [9 + hash(i) * 12, 26 + hash(i * 3 + 1) * 34];
  const end: Pt[] = i % 2 ? foldedEnd(far) : tornEnd(i, far);
  const trace = () => cut(q, [[0, -near], ...end, [0, near]], 1.8, i * 5 + 2, 34);
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.5)";
  q.shadowBlur = 12;
  q.shadowOffsetY = 7;
  q.beginPath();
  trace();
  q.fillStyle = css(mix(color, BONE, 0.72));
  q.fill();
  q.restore();
  // What shows round the torn end is the inside of the card. The colour is only on the face of it.
  q.beginPath();
  trace();
  q.save();
  q.clip();
  q.beginPath();
  cut(
    q,
    [
      [-20, -near + 3],
      [end[0][0] - 13, end[0][1] + 3],
      ...end.slice(1, -1).map(([x, y]): Pt => [x - 14, y * 0.94]),
      [end[end.length - 1][0] - 13, 90],
      [-20, 90],
    ],
    2,
    i + 40,
    20
  );
  q.fillStyle = css(color);
  q.fill();
  inkOver(q, "worn", 0.5);
  inkOver(q, "bare", 0.22);
  // Bent along the middle: the lower half of it is turned from the light.
  q.beginPath();
  cut(
    q,
    [
      [-20, near * 0.1],
      [LONG + 40, far * 0.24],
      [LONG + 40, 90],
      [-20, 90],
    ],
    1.4,
    i + 9,
    60
  );
  q.fillStyle = css(mix(color, INK, 0.6), 0.42);
  q.fill();
  inkOver(q, "shade", 0.4);
  q.restore();
  if (i % 2) {
    const flap: Pt[] = [
      [LONG - far * 1.5, -far * 0.98],
      [LONG, far * 0.5],
      [LONG - far * 1.9, far * 0.42],
    ];
    q.save();
    q.shadowColor = "rgb(0 0 0 / 0.45)";
    q.shadowBlur = 9;
    q.shadowOffsetY = 5;
    q.beginPath();
    cut(q, flap, 1.2, i, 24);
    q.fillStyle = css(under);
    q.fill();
    q.restore();
    q.beginPath();
    cut(q, flap, 1.2, i, 24);
    inkOver(q, "worn", 0.4);
  }
  return c;
}
/** Across it anyhow, and blunt: it is card, and not glass. */
const tornEnd = (i: number, far: number): Pt[] =>
  Array.from({ length: 8 }, (_, k): Pt => [LONG - 10 - hash(i * 9 + k) * 46 - k * 4 * (hash(i) - 0.5), far * ((k / 7) * 2 - 1)]);
/** One corner of it is turned down. */
const foldedEnd = (far: number): Pt[] => [
  [LONG - far * 1.5, -far * 0.98],
  [LONG, far * 0.5],
  [LONG - 6, far],
];

/** The strips of one shield, as many of them as have been printed. */
function stripsOf(hue: RGB, th: Theme): HTMLCanvasElement[] {
  let p = printed.find((q) => q.hue === hue && q.th === th);
  if (!p) {
    printed.push((p = { hue, th, strips: [] }));
    if (printed.length > 2) printed.shift();
  }
  return p.strips;
}

function strip(hue: RGB, th: Theme, i: number): HTMLCanvasElement {
  const color = i % 3 === 1 ? mix(hue, BONE, 0.62) : mix(hue, INK, i % 3 ? 0.5 : 0.12);
  return (stripsOf(hue, th)[i] ??= print(i, color, mix(sunOf(th), BONE, 0.3)));
}

/** Print one that will be wanted when the shield of this colour goes. False if they all have been. */
export function stripAhead(hue: RGB, th: Theme): boolean {
  const strips = stripsOf(hue, th);
  for (let i = 0; i < CUTS; i++)
    if (!strips[i]) {
      strip(hue, th, i);
      return true;
    }
  return false;
}

/** Behind everybody. */
export function rays(ctx: Ctx, g: Game): void {
  const { king: k, player: p, cam } = g;
  const t = since(g.scene === "fight" && g.shield.exposed, g.time);
  if (t === null || t > GONE) return;
  const { hue } = g.melody.ward;
  // Never the same twice in one fight.
  const seed = g.fight * 17 + g.shield.nth * 5;
  const you = Math.atan2(p.y - k.y, p.x - k.x);
  ctx.save();
  ctx.translate(k.x - cam.x, k.y - cam.y);
  for (let i = 0; i < STRIPS; i++) {
    const h = hash(seed + i * 7);
    const a = ((i + h * 0.8) / STRIPS) * TAU + seed;
    if (Math.abs(Math.atan2(Math.sin(a - you), Math.cos(a - you))) < CLEAR) continue;
    // They are all let go within a moment of one another; stand there, long enough to be seen; and are off.
    const u = clamp((t - h * 0.05) / (GONE - 0.05));
    if (u <= 0) continue;
    const size = (0.62 + hash(seed + i * 3) * 0.95) * easeOut(Math.min(1, u * 5));
    const out = k.r * (0.7 + h * 0.5) + 60 * easeOut(Math.min(1, u * 3)) + 1250 * clamp((u - 0.26) / 0.74) ** 1.8;
    // Turning over as it goes.
    const turn = u < 0.3 ? 1 : Math.cos((u - 0.3) * (3 + h * 5));
    ctx.save();
    ctx.rotate(a + (h - 0.5) * u * 0.7);
    ctx.scale(size, (0.8 + hash(seed + i * 11) * 0.9) * overshoot(Math.min(1, u * 6)) * turn);
    ctx.drawImage(strip(hue, g.backdrop.theme, (i + seed) % CUTS), out / Math.max(0.3, size), -ROOM / 2);
    ctx.restore();
  }
  ctx.restore();
}
