/**
 * The sixth face: the lid, from straight underneath. It is shut, and so far up that it is hardly bigger than you are,
 * and there is a light on outside. Something from everywhere you have been hangs from it: the smaller, the higher.
 */

import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import type { Ctx, Pt } from "@/art/paper/pen";
import { plain, printed } from "@/art/scenery/cutouts/backing";
import { card } from "@/art/scenery/cutouts/card";
import { panel, seam } from "@/art/scenery/cutouts/carton";
import { setSquare } from "@/art/scenery/cutouts/drafting";
import { label, parcel } from "@/art/scenery/cutouts/post";
import { bobbin, button, hank } from "@/art/scenery/cutouts/sewing";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { hung } from "@/art/scenery/hanging/onStrings";
import type { Body } from "@/art/scenery/hanging/shapes";
import { blank, type Place, type Rand, type Tones } from "@/art/scenery/place";
import { TAU, lerp } from "@/engine/math";
import { BONE, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The middle of it, and how far it is turned: nothing up there lies level, or somebody would try to stand on it. */
const TOP: Pt = [510, 232];
const TURN = -0.27;
/** Half as wide and half as tall as it looks from here; and the same of the box round you, which is out of the picture. */
const FAR: Pt = [108, 78];
const NEAR: Pt = [900, 900];
const FOOT: Pt = [500, 600];

const corner = ([x, y]: Pt, [w, h]: Pt, i: number): Pt => {
  const [dx, dy] = [w * (i === 0 || i === 3 ? -1 : 1), h * (i < 2 ? -1 : 1)];
  return [x + dx * Math.cos(TURN) - dy * Math.sin(TURN), y + dx * Math.sin(TURN) + dy * Math.cos(TURN)];
};
const between = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** On wall `i`, so far across it, and so far down it from the lid. */
const onWall = (i: number, across: number, far: number): Pt =>
  between(
    between(corner(TOP, FAR, i), corner(TOP, FAR, (i + 1) % 4), across),
    between(corner(FOOT, NEAR, i), corner(FOOT, NEAR, (i + 1) % 4), across),
    far
  );

/** The light that gets in under one edge of it, from here to there along it, fanning out down the wall. */
const FANS: readonly (readonly [wall: number, from: number, to: number])[] = [
  [0, 0.2, 0.7],
  [1, 0.12, 0.3],
  [1, 0.52, 0.84],
  [2, 0.1, 0.24],
  [2, 0.4, 0.62],
  [2, 0.8, 0.9],
  [3, 0.2, 0.52],
  [3, 0.7, 0.86],
];

/** What hangs from it: which way out from the middle that is from here, how far, and what. */
const KEPT: readonly (readonly [angle: number, far: number, what: (q: Ctx, r: Rand, c: Tones) => void])[] = [
  [2.72, 178, (q, r, c) => button(q, r, c, 0, 60, 62, 0.3, 0.9)],
  [0.62, 205, (q, _, c) => label(q, c, 92, mix(c.body, c.lit, 0.3))],
  [2.42, 306, (q, r, c) => setSquare(q, r, c, -50, 20, 150, 210, 0.1)],
  [-0.12, 268, (q, r, c) => button(q, r, c, 0, 66, 70, -0.4, 0.84, 2)],
  [0.98, 318, (q, _, c) => bobbin(q, c, 0, 170, 110, 170, mix(c.body, c.tint, 0.4))],
  [2.98, 352, (q, _, c) => hank(q, c, 0, 0, 80, 210, mix(c.body, c.tint, 0.3))],
];

/** What something hangs by, from there up to `top`, which is behind the next thing. */
function string(q: Ctx, c: Tones, x: number, y: number, top: number): void {
  q.strokeStyle = css(mix(c.body, c.lit, 0.7));
  q.lineWidth = 2.6;
  q.beginPath();
  q.moveTo(x, y + 6);
  q.lineTo(x, top);
  q.stroke();
}

const tag =
  (s: number): Body =>
  (ctx, c) =>
    label(ctx, c, s, mix(c.body, c.lit, 0.35));

export const lid: Place = {
  dial: null,
  facing: "card",
  wrap: "xy",
  ways: { mid: "y", near: "y", front: "y", close: null },
  light: {
    at: [TOP[0], TOP[1]],
    shafts: [
      [1.5, 0.07],
      [1.98, 0.05],
      [1.06, 0.06],
      [2.5, 0.04],
      [0.5, 0.035],
    ],
    strength: 1,
  },
  sky(q, c, r) {
    const { th } = c;
    // It is warm out there.
    const light = mix(mix(th.haze, th.tint, 0.75), BONE, 0.35);
    const lit = mix(th.haze, th.field, 0.3);
    plain(q, th.field);
    const out = (x: number, y: number) => Math.atan2(y - TOP[1], x - TOP[0]);
    const tones: readonly RGB[] = [
      mix(th.field, th.haze, 0.1),
      mix(th.field, th.wall, 0.42),
      mix(th.field, th.haze, 0.05),
      mix(th.field, th.wall, 0.22),
    ];
    // Four walls going away up to it, and what gets in down each of them.
    for (const [i, tone] of tones.entries())
      panel(q, r, [onWall(i, 0, 0), onWall(i, 1, 0), onWall(i, 1, 1), onWall(i, 0, 1)], tone, lit, 0, out);
    const g = q.createRadialGradient(...TOP, 60, ...TOP, 760);
    g.addColorStop(0, css(light, 0.42));
    g.addColorStop(0.35, css(light, 0.17));
    g.addColorStop(1, css(light, 0));
    q.fillStyle = g;
    for (const [i, from, to] of FANS) {
      q.beginPath();
      for (const p of [onWall(i, from, 0), onWall(i, to, 0), onWall(i, to, 1), onWall(i, from, 1)]) q.lineTo(...p);
      q.fill();
    }
    // The corners of the box.
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 7; k++)
        seam(q, onWall(i, 0, k * 0.07), onWall(i, 0, k * 0.07 + 0.071), 2.6 - k * 0.2, mix(light, th.field, 0.3 + k * 0.1));
    halo(q, ...TOP, 260, light, 0.34);
    // Four flaps: two over the other two, and light wherever they don't meet.
    const flap = (a: number, b: number, tone: number) => {
      const [p, s] = [between(corner(TOP, FAR, 0), corner(TOP, FAR, 1), a), between(corner(TOP, FAR, 0), corner(TOP, FAR, 1), b)];
      const [t, u] = [between(corner(TOP, FAR, 3), corner(TOP, FAR, 2), b), between(corner(TOP, FAR, 3), corner(TOP, FAR, 2), a)];
      panel(q, r, [p, s, t, u], mix(th.field, th.haze, tone), lit, 4);
    };
    flap(0, 0.5, 0.44);
    flap(0.5, 1, 0.3);
    const hot = mix(light, BONE, 0.4);
    for (let i = 0; i < 4; i++) seam(q, corner(TOP, FAR, i), corner(TOP, FAR, (i + 1) % 4), i === 2 ? 7 : 5, hot);
    const mid = (i: number) => between(corner(TOP, FAR, i), corner(TOP, FAR, (i + 1) % 4), 0.5);
    seam(q, mid(0), mid(2), 9, hot);
    seam(q, mid(3), mid(1), 5, light);
    // All of it hangs by a thread, and the lower it is the bigger and the darker.
    for (const [a, far, what] of KEPT) {
      const k = far / 420;
      const body = mix(mix(th.field, th.haze, 0.3), th.wall, k * 0.75);
      const own = { ...c, body, lit: mix(body, light, 0.5 - k * 0.2), dim: mix(body, th.wall, 0.6) };
      q.save();
      q.translate(...TOP);
      q.rotate(a - TAU / 4);
      q.strokeStyle = css(mix(body, light, 0.5));
      q.lineWidth = 1 + k * 1.6;
      q.beginPath();
      q.moveTo(0, 62);
      q.lineTo(0, far + 4);
      q.stroke();
      q.translate(0, far);
      q.scale(k * 0.9, k * 0.9);
      what(q, r, own);
      q.restore();
    }
    printed(q, 0.26, 0.06);
  },
  deep: blank,
  far(q, c, r) {
    // Bits of paper, on their way down, a long way over the other side.
    for (let i = 0; i < 10; i++) {
      const [x, y, s, a] = [r() * SIZE, r() * SIZE, 7 + r() * 12, 0.4 + r() * 0.8];
      q.save();
      q.translate(x, y);
      q.rotate(a);
      card(q, () => cut(q, box(-s, -s * 0.6, s * 2, s * 1.2), 1.2, i), mix(c.body, c.lit, 0.2 + r() * 0.4), 6, 0.2);
      q.restore();
    }
  },
  mid(q, c, r) {
    // And the last of it is right beside you.
    string(q, c, 60, 420, -250);
    bobbin(q, c, 60, 760, 210, 350, mix(c.body, c.tint, 0.2));
    string(q, c, 150, 40, -820);
    string(q, c, 930, 180, -606);
    button(q, r, c, 930, 290, 112, 0.4, 0.84);
  },
  near(q, c, r) {
    string(q, c, 20, 60, -644);
    hank(q, c, 20, 60, 130, 300, mix(c.body, c.lit, 0.3));
    string(q, c, 970, 640, -176);
    parcel(q, r, c, 850, 830, 250, 190, c.body, 0.05);
  },
  front(q, c) {
    // The corner of the box on either side, and a line of light all the way down it.
    const glow = mix(c.th.haze, BONE, 0.2);
    for (const way of [1, -1]) {
      const x = way > 0 ? 0 : SIZE;
      q.fillStyle = css(c.body);
      q.fillRect(way > 0 ? -60 : x - 56, -1, 116, SIZE + 2);
      q.fillStyle = css(glow, 0.5);
      q.fillRect(x + way * 50 - 1, 0, 2, SIZE);
    }
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 120, 200);
    darkCorner(q, c, 1000, 0, -120, 200);
  },
  hanging: () => [hung("mid", 150, 46, 60, tag(44), 2.6, 900)],
};
