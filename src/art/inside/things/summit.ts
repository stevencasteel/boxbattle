import { blob, box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import { fillPoints } from "@/art/king/cutting";
import { PLACES } from "@/art/scenery/places";
import { printSheet, printSky } from "@/art/scenery/printing";
import { lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Leaf } from "@/game/inside/room";
import type { Side } from "@/game/inside/side";
import type { Summit } from "@/game/inside/things/summit";
import { BONE, INK, INSIDE, THEMES, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { draws } from "./draws";

/**
 * What there is to see from the top of the seam. In front, everything that is outside of the box, a long way down and very small:
 * it is where you began, that first evening. And behind you all of the inside of it, and the gap that you have just come up.
 */

/** Both of them are painted once, for each size of window. */
let kept: { scale: number; pics: Record<Side, HTMLCanvasElement> } | null = null;

draws<Summit>("summit", (it, { ctx, side }) => {
  const scale = Math.min(1.5, Math.max(0.4, ctx.getTransform().a));
  if (!kept || Math.abs(kept.scale - scale) > 0.02) {
    const paint = (how: (q: Ctx, scale: number) => void) => {
      const [pic, q] = newCanvas((SIZE + 80) * scale, (SIZE + 80) * scale);
      q.scale(scale, scale);
      q.translate(40, 40);
      how(q, scale);
      return pic;
    };
    kept = { scale, pics: { front: paint(outside), back: paint(within) } };
  }
  ctx.drawImage(kept.pics[side], -40, -40, SIZE + 80, SIZE + 80);
  rim(ctx, it.leaves[0], side);
});

/** How small it is from up here. */
const SMALL = 0.36;

function outside(q: Ctx, scale: number): void {
  const th = THEMES.light;
  q.drawImage(printSky(th, scale), -40, -40, SIZE + 80, SIZE + 80);
  // It is all there, and there is a great deal more of it than you could see from in front of it.
  const place = PLACES.get(th)!;
  const w = SIZE * SMALL;
  for (const [key, y, k] of [
    ["far", 655, 0.8],
    ["mid", 660, 1],
  ] as const) {
    const sheet = printSheet(th, place, key, scale * SMALL * 1.4);
    const [wide, tall] = [w * k, (w * k * sheet.height) / sheet.width];
    for (let i = -1; i < SIZE / wide + 1; i++) q.drawImage(sheet, i * wide - (key === "far" ? 90 : 210), y, wide + 0.5, tall);
  }
  // And the fields that it is all standing in, going on down until they are under you.
  const land = mix(th.slab, th.wall, 0.35);
  for (const [i, [y, u]] of (
    [
      [972, 0],
      [996, 0.24],
    ] as const
  ).entries()) {
    q.beginPath();
    q.moveTo(-60, SIZE + 60);
    for (let x = -60; x <= SIZE + 60; x += 30) q.lineTo(x, y + wander(x * 0.006 + i * 9) * 12);
    q.lineTo(SIZE + 60, SIZE + 60);
    q.closePath();
    ink(q, mix(land, INK, u), 0.4);
  }
  // Air, and the more of it the farther down you look.
  for (const [y, a] of [
    [600, 0.1],
    [690, 0.1],
    [790, 0.08],
  ]) {
    q.fillStyle = css(th.haze, a);
    q.fillRect(-40, y, SIZE + 80, SIZE);
  }
}

/** The gap: where the middle of it is, and how wide, going down. */
const gap = (u: number): [number, number] => [430 + wander(u * 3 + 2) * 34 * u, lerp(74, 7, Math.sqrt(u))];

function within(q: Ctx): void {
  const th = INSIDE.bottom;
  const dark = mix(th.field, INK, 0.25);
  q.fillStyle = css(dark);
  q.fillRect(-40, -40, SIZE + 80, SIZE + 80);
  // The far side of the box, going away from you; and the two at the ends of it.
  const far: Pt[] = [
    [170, 210],
    [830, 196],
    [700, 890],
    [306, 896],
  ];
  const wall = (pts: Pt[], c: RGB, seed: number) => {
    q.beginPath();
    cut(q, pts, 2, seed);
    ink(q, c, 0.5);
  };
  wall([[-60, 60], far[0], far[3], [-60, 1100]], mix(th.wall, INK, 0.34), 3);
  wall([[1060, 40], far[1], far[2], [1060, 1100]], mix(th.wall, INK, 0.2), 5);
  wall(far, mix(th.wall, th.slab, 0.4), 7);
  wall([far[3], far[2], [1060, 1100], [-60, 1100]], mix(th.slab, th.wall, 0.45), 9);
  // Corrugated, all the way down.
  q.lineCap = "round";
  for (let i = 1; i < 26; i++) {
    const u = i / 26;
    q.strokeStyle = css(i % 2 ? INK : th.text, i % 2 ? 0.22 : 0.07);
    q.lineWidth = 2;
    q.beginPath();
    q.moveTo(lerp(far[0][0], far[1][0], u), lerp(far[0][1], far[1][1], u) + 4);
    q.lineTo(lerp(far[3][0], far[2][0], u), lerp(far[3][1], far[2][1], u) - 4);
    q.stroke();
  }
  // It is open at the top, and there is all that sky.
  const sky = THEMES.light;
  wall([[-60, -60], [1060, -60], [1060, 40], far[1], far[0], [-60, 60]], mix(sky.field, sky.tint, 0.35), 11);
  for (const [r, a] of [
    [230, 0.2],
    [150, 0.35],
  ]) {
    q.save();
    q.beginPath();
    cut(q, [[-60, -60], [1060, -60], [1060, 40], far[1], far[0], [-60, 60]], 2, 11);
    q.clip();
    q.beginPath();
    blob(q, 320, 30, r, 5, r);
    q.fillStyle = css(BONE, a);
    q.fill();
    q.restore();
  }
  // Two of the flaps, standing up.
  wall(
    [
      [-60, 66],
      [168, 212],
      [250, 40],
      [70, -70],
      [-60, -70],
    ],
    mix(th.slab, BONE, 0.1),
    13
  );
  wall(
    [
      [1060, 46],
      [832, 198],
      [770, 60],
      [930, -70],
      [1060, -70],
    ],
    mix(th.slab, INK, 0.1),
    15
  );
  // What light comes in goes down the far side, and only so far.
  fillPoints(
    q,
    [
      [340, 210],
      [800, 200],
      [672, 700],
      [470, 890],
      [396, 890],
    ],
    css(sky.haze, 0.09)
  );
  seam(q, th.slab);
  // The six of them, on the wall down there: that is where you were.
  for (const [i, j] of [
    [0, -1],
    [-1, 0],
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ]) {
    q.beginPath();
    q.rect(566 + i * 21, 800 + j * 21, 15, 15);
    ink(q, mix(BONE, th.wall, 0.12), 0.3);
  }
  inkOver(q, "drag", 0.08);
}

/** All the way down the near side of it, with the daylight in it. The plies stand off either side, each darker than the last. */
function seam(q: Ctx, body: RGB): void {
  const light = mix(INSIDE.seam.haze, BONE, 0.6);
  for (const [i, [out, c]] of (
    [
      [3.1, mix(INSIDE.seam.field, INK, 0.3)],
      [2.2, mix(INSIDE.seam.wall, body, 0.3)],
      [1.55, mix(INSIDE.seam.haze, body, 0.4)],
      [1, light],
    ] as const
  ).entries()) {
    const edge = (way: number): Pt[] =>
      Array.from({ length: 27 }, (_, k): Pt => {
        const u = k / 26;
        const [x, w] = gap(u);
        return [x + way * (w * out + wander(k * 0.9 + i * 7 + way) * (3 + w * 0.22)), 622 + u * 400];
      });
    fillPoints(q, [...edge(-1), ...edge(1).reverse()], css(c));
  }
  // Old glue, across from one side to the other.
  for (const [u, way] of [
    [0.12, 1],
    [0.27, -1],
    [0.45, 1],
    [0.66, -1],
  ]) {
    const [x, w] = gap(u);
    const y = 622 + u * 400;
    q.strokeStyle = css(mix(body, INK, 0.2), 0.85);
    q.lineWidth = lerp(5, 2, u);
    q.beginPath();
    q.moveTo(x - w * 1.5, y - way * 16);
    q.quadraticCurveTo(x, y + 14, x + w * 1.5, y + way * 16);
    q.stroke();
  }
}

/** The top edge of the box, where the lid has been torn off it: two sheets, and what is folded up between them. */
function rim(ctx: Ctx, s: Leaf, side: Side): void {
  const th = side === "front" ? INSIDE.out : INSIDE.bottom;
  const card = side === "front" ? th.slab : mix(th.slab, BONE, 0.1);
  const [x0, x1, y] = [s.x, s.x + s.w, s.y + s.dip];
  const n = 30;
  const at = (i: number) => lerp(x0, x1, i / n);
  /** It has torn a good way farther down in some places than it has in others. */
  const torn = (i: number) => 34 + Math.abs(wander(i * 0.61 + 3)) * 62 * Math.sin((i / n) * Math.PI) ** 0.5 + (i % 2) * 7;
  const under: Pt[] = [];
  for (let i = n; i >= 0; i--) under.push([at(i), y + torn(i)]);
  const all: Pt[] = [[x0, y], [x1, y], ...under];
  fillPoints(
    ctx,
    all.map(([px, py]): Pt => [px + 9, py + 14]),
    css(INK, 0.22)
  );
  // The white of the tear, and then the face of it.
  fillPoints(ctx, all, css(mix(card, BONE, 0.62)));
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  under.forEach(([px, py], i) => ctx.lineTo(px, py - 8 - Math.abs(wander(i * 1.3)) * 7));
  ctx.closePath();
  ink(ctx, card, 0.42);
  // Seen from a little above: the flutes between the two of them.
  ctx.beginPath();
  cut(ctx, box(x0, y, x1 - x0, 17), 1.4, 6);
  ctx.fillStyle = css(mix(card, INK, 0.5));
  ctx.fill();
  ctx.strokeStyle = css(mix(card, BONE, 0.4));
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = x0 + 4; x < x1; x += 8) ctx.lineTo(x, y + 5 + (Math.round((x - x0) / 8) % 2) * 9);
  ctx.stroke();
  ctx.fillStyle = css(mix(card, BONE, 0.3));
  ctx.fillRect(x0, y + 15, x1 - x0, 3);
  ctx.fillStyle = css(th.edge);
  ctx.beginPath();
  cut(ctx, box(x0 - 1, y, x1 - x0 + 2, 5), 0.8, 2);
  ctx.fill();
}
