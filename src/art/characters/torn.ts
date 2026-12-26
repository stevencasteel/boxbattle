/**
 * You, when the last edge has gone: torn down the middle. There is a hole in the picture where you were, with the white of the
 * paper showing round it, and the two halves of you go off either side of it with an eye each.
 */

import { cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import { lampOn } from "@/art/king/spot";
import { watch } from "@/art/moment";
import { isDay } from "@/art/scenery/tones";
import { TAU, clamp, easeOut, overshoot } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** From the middle of a print to its edge, how far across the hole is, and how much bigger than you the halves of you are. */
const HALF = 64;
const HOLE = 40;
const NEARER = 2;
/** Printed at twice the size, because the window may be large. */
const FINE = 2;
/** How they go: across, up, and down again. */
const THROWN = { x: 190, y: 330, g: 1150, spin: 3.4 } as const;

const since = watch();
/** Seconds since you came apart, or null if you haven't. */
const apart = (g: Game): number | null => since(g.player.dead, g.time);

let printed: { th: Theme; hole: HTMLCanvasElement; halves: HTMLCanvasElement[]; edge: HTMLCanvasElement } | null = null;

const canvas = (): [HTMLCanvasElement, Ctx] => {
  const [c, q] = newCanvas(HALF * 2 * FINE, HALF * 2 * FINE);
  q.scale(FINE, FINE);
  q.translate(HALF, HALF);
  return [c, q];
};

/** Down the middle of you, the way paper tears: never straight and never sharp. */
const TEAR: readonly Pt[] = Array.from({ length: 9 }, (_, i): Pt => [(hash(i * 3 + 2) - 0.5) * 11 + (i % 2 ? 2.5 : -2.5), -20 + i * 5]);

function print(th: Theme): NonNullable<typeof printed> {
  const white = mix(BONE, [255, 255, 255], 0.5);
  const [hole, h] = canvas();
  // Torn towards you all round: a wide ragged lip, and then the dark behind the page.
  const rim = (r: number, rough: number, seed: number): Pt[] =>
    Array.from({ length: 22 }, (_, i): Pt => {
      const a = (i / 22) * TAU;
      const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const d = r * square ** 0.6 * (1 + (hash(i * 5 + seed) - 0.5) * rough);
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
  h.shadowColor = "rgb(0 0 0 / 0.45)";
  h.shadowBlur = 8;
  h.shadowOffsetY = 5;
  h.beginPath();
  cut(h, rim(HOLE, 0.26, 3), 1.6, 4, 7);
  h.fillStyle = css(white);
  h.fill();
  h.shadowColor = "transparent";
  inkOver(h, "worn", 0.4);
  h.beginPath();
  cut(h, rim(HOLE * 0.74, 0.3, 8), 1.4, 9, 7);
  ink(h, mix(th.wall, INK, 0.75), 0.4);

  const halves = [-1, 1].map((way) => {
    const [c, q] = canvas();
    const side = (tear: number): Pt[] => [
      ...TEAR.map(([x, y]): Pt => [x + tear, y]),
      [way * 20, 20],
      // Bitten where the edges were.
      [way * 17, 12],
      [way * 20, 5],
      [way * 16.5, -4],
      [way * 20, -12],
      [way * 20, -20],
    ];
    q.shadowColor = "rgb(0 0 0 / 0.45)";
    q.shadowBlur = 7;
    q.shadowOffsetY = 5;
    q.beginPath();
    // The left one took more of the back of the sheet with it, so the white shows on that.
    cut(q, side(way < 0 ? 5.5 : -2), 0.8, 3, 6);
    q.fillStyle = css(white);
    q.fill();
    q.shadowColor = "transparent";
    q.beginPath();
    cut(q, side(way < 0 ? 0 : 1.5), 0.8, 5, 6);
    ink(q, th.player, 0.4);
    q.save();
    q.clip();
    q.fillStyle = css(way < 0 ? th.playerEdge : INK, way < 0 ? 0.22 : 0.2);
    q.beginPath();
    q.moveTo(-20, -20);
    q.lineTo(20, -20);
    q.lineTo(-20, 20);
    q.fill();
    q.restore();
    // As wide as it goes.
    q.fillStyle = css(INK);
    q.fillRect(way * 10 - 3.6, -8, 7.2, 15);
    return c;
  });

  const [edge, e] = canvas();
  e.shadowColor = "rgb(0 0 0 / 0.4)";
  e.shadowBlur = 5;
  e.shadowOffsetY = 4;
  e.beginPath();
  cut(
    e,
    [
      [-21, -3.6],
      [6, -3],
      [21, -4],
      [19, 3.4],
      [-4, 3],
      [-20, 4],
    ],
    0.6,
    6,
    9
  );
  e.fillStyle = css(th.playerEdge);
  e.fill();
  e.shadowColor = "transparent";
  inkOver(e, "worn", 0.4);
  return { th, hole, halves, edge };
}

/** Print you in pieces before you are. False if you have been. */
export function tornAhead(th: Theme): boolean {
  if (printed?.th === th) return false;
  printed = print(th);
  return true;
}

/** The room goes darker, and in a fight the lamp that finds him when he is open has found where you were. Behind everybody. */
export function hush(ctx: Ctx, g: Game): void {
  const t = apart(g);
  if (t === null || t > 60) return;
  ctx.fillStyle = css(mix(g.backdrop.theme.wall, INK, 0.4), 0.5 * clamp(t * 14 + 0.3));
  ctx.fillRect(-30, -30, SIZE + 60, SIZE + 60);
  if (!g.road && !g.inside.on && !isDay(g.backdrop.theme))
    lampOn(ctx, g.backdrop.theme, g.player.x - g.cam.x, g.player.y - g.cam.y, 0.72 * overshoot(clamp(t * 5)), clamp(t * 6));
}

export function torn(ctx: Ctx, g: Game): void {
  const { player: p, backdrop } = g;
  const t = apart(g);
  if (t === null || t > 2) return;
  const { theme: th } = backdrop;
  if (printed?.th !== th) printed = print(th);
  const { hole, halves, edge } = printed;
  const lay = (img: HTMLCanvasElement, x: number, y: number, a: number, s: number, flat = 1) => {
    ctx.save();
    ctx.translate(p.x + x, p.y + y);
    ctx.rotate(a);
    ctx.scale(s * flat, s);
    ctx.drawImage(img, -HALF, -HALF, HALF * 2, HALF * 2);
    ctx.restore();
  };
  // It opens at once, and doesn't close: the shutters are on their way.
  lay(hole, 0, 0, 0.12, overshoot(clamp(0.6 + t * 6)));
  const up = (v: number) => -v * t + (THROWN.g * t * t) / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU - 0.5;
    const d = 74 + easeOut(clamp(t * 1.6)) * (150 + hash(i) * 60);
    lay(edge, Math.cos(a) * d, Math.sin(a) * d + 420 * t * t, a + Math.PI / 2 + (hash(i + 4) - 0.5) * 14 * t, 1.6);
  }
  // Held apart for as long as the blow holds the world.
  const size = NEARER * (0.8 + 0.2 * clamp(t * 6));
  halves.forEach((img, i) => {
    const way = i ? 1 : -1;
    lay(
      img,
      way * (32 + THROWN.x * t),
      (i ? 6 : -8) + up(THROWN.y + i * 70),
      way * (0.16 + THROWN.spin * t),
      size,
      0.82 + 0.18 * Math.cos(t * 7)
    );
  });
}
