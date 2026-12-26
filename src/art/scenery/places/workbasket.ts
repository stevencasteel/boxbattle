/** The second face: a workbasket, from the bottom of it. The lid is off, and it is a long way up to the handle. */

import { blob, gouge } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { card } from "@/art/scenery/cutouts/card";
import { basket, bobbin, button, hank, needle, pinCushion, pocket } from "@/art/scenery/cutouts/sewing";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { hung } from "@/art/scenery/hanging/onStrings";
import { piece, type Body } from "@/art/scenery/hanging/shapes";
import { blank, type Place, type Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The middle of the open top, and how big it is. */
const [X, Y, W, H] = [520, 30, 440, 250];

/** One that has come off, still on its thread. */
const loose =
  (s: number, holes: number): Body =>
  (ctx, c) => {
    piece(ctx, c, () => blob(ctx, 0, s * 0.8, s, 0.6, s, 0.96), mix(c.body, c.lit, 0.55), 5);
    ctx.strokeStyle = css(mix(c.body, c.dim, 0.7));
    ctx.lineWidth = s * 0.1;
    ctx.beginPath();
    ctx.arc(0, s * 0.8, s * 0.74, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = css(c.dim);
    ctx.beginPath();
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * TAU + 0.78;
      ctx.moveTo(Math.cos(a) * s * 0.28 + s * 0.13, s * 0.8 + Math.sin(a) * s * 0.28);
      ctx.arc(Math.cos(a) * s * 0.28, s * 0.8 + Math.sin(a) * s * 0.28, s * 0.13, 0, TAU);
    }
    ctx.fill();
  };

/** Where the thread that one of them is on comes away from the rest. */
const LOOSE = [166, 300] as const;

/** What something hangs by, from there up to `top`, which is behind the next thing. */
function line(q: Ctx, c: Tones, x: number, y: number, top: number): void {
  q.strokeStyle = css(mix(c.body, c.lit, 0.5));
  q.lineWidth = 2.6;
  q.beginPath();
  q.moveTo(x, y + 6);
  q.lineTo(x, top);
  q.stroke();
}

export const workbasket: Place = {
  dial: null,
  facing: "cloth",
  wrap: "xy",
  ways: { mid: "y", near: "y", front: "y", close: null },
  light: {
    at: [300, -900],
    shafts: [
      [1.36, 0.055],
      [1.5, 0.035],
      [1.23, 0.03],
    ],
    strength: 1.3,
  },
  sky(q, c, r) {
    const { th } = c;
    const lit = mix(th.haze, BONE, 0.36);
    plain(q, th.field);
    const near = mix(th.field, th.haze, 0.42);
    pool(q, r, [X, Y], [W + 30, 150], 5, mix(th.haze, th.field, 0.2), lit, H / W);
    basket(q, r, { ...c, lit }, X, Y, W, H, near, mix(th.field, th.wall, 0.45));
    // The rim, bound round and round; and the handle.
    const wood = mix(th.field, th.haze, 0.62);
    card(
      q,
      () => {
        q.ellipse(X, Y, W + 14, H + 14, 0, 0, Math.PI);
        q.ellipse(X, Y, W - 14, H - 12, 0, Math.PI, 0, true);
        q.closePath();
      },
      wood,
      20
    );
    for (const [color, d] of [
      [mix(wood, th.wall, 0.6), 0],
      [mix(wood, lit, 0.6), 4],
    ] as const) {
      q.fillStyle = css(color, 0.8);
      q.beginPath();
      for (let i = 1; i < 60; i++) {
        const a = (i / 60) * Math.PI;
        gouge(q, X + Math.cos(a) * (W + 13) + d, Y + Math.sin(a) * (H + 13), a + Math.PI - 0.55, 32, 3);
      }
      q.fill();
    }
    card(
      q,
      () => {
        q.moveTo(X - W * 0.62, Y + H * 0.79);
        q.bezierCurveTo(X - W * 0.5, Y - 110, X + W * 0.3, Y - 60, X + W * 0.5, Y + H * 0.87);
        q.lineTo(X + W * 0.42, Y + H * 0.9);
        q.bezierCurveTo(X + W * 0.24, Y, X - W * 0.4, Y - 30, X - W * 0.53, Y + H * 0.84);
        q.closePath();
      },
      mix(th.field, th.haze, 0.3),
      24
    );
    printed(q, 0.3, 0.05);
  },
  deep: blank,
  far(q, c, r) {
    // Threads that go all the way up, and a button or two that never got sewn on.
    q.strokeStyle = css(mix(c.body, c.lit, 0.42));
    q.lineWidth = 2.4;
    q.beginPath();
    for (const x of [286, 716]) {
      q.moveTo(x, 0);
      q.lineTo(x, SIZE);
    }
    q.stroke();
    const pale = mix(c.body, c.lit, 0.24);
    button(q, r, c, 286, 610, 30, 0.2, 0.92, 4, pale);
    button(q, r, c, 716, 190, 24, -0.3, 0.92, 2, pale);
    button(q, r, c, 716, 800, 34, 0.5, 0.88, 4, pale);
  },
  mid(q, c, r) {
    const thread = mix(c.body, c.tint, 0.6);
    line(q, c, 96, 60, -100);
    hank(q, c, 96, 60, 110, 270, mix(c.body, c.lit, 0.55));
    bobbin(q, c, 84, 800, 184, 330, thread);
    pocket(q, r, c, 1, 690, 188, 220, mix(c.body, c.lit, 0.24));
    line(q, c, ...LOOSE, -164);
    // One thread: off the bobbin, across, and through the eye of the needle, which is where it belongs.
    line(q, c, 934, 640, -156);
    pinCushion(q, r, c, 934, 850, 160, mix(c.body, c.tint, 0.52));
    needle(q, { ...c, body: mix(c.body, c.th.haze, 0.55), lit: c.th.haze }, 742, 520, 190, 0.82);
    q.strokeStyle = css(mix(thread, c.lit, 0.55));
    q.lineWidth = 3.2;
    q.lineCap = "round";
    q.beginPath();
    q.moveTo(154, 560);
    q.bezierCurveTo(330, 900, 560, 760, 738, 540);
    q.bezierCurveTo(748, 524, 762, 520, 752, 538);
    q.bezierCurveTo(730, 580, 700, 600, 706, 660);
    q.stroke();
  },
  near(q, c, r) {
    line(q, c, 984, 60, -706);
    button(q, r, c, 984, 180, 128, 0.5, 0.92, 4, mix(c.body, c.lit, 0.3));
    line(q, c, 12, 330, -496);
    button(q, r, c, 12, 420, 92, -0.3, 0.9, 2, mix(c.body, c.lit, 0.22));
  },
  front(q, c) {
    // Selvedge down both sides, and stitches in it.
    for (const way of [1, -1]) {
      const x = way > 0 ? 0 : SIZE;
      card(
        q,
        () => {
          q.moveTo(x - way * 60, -1);
          for (let y = 0; y <= SIZE; y += 20) q.lineTo(x + way * (56 + Math.sin((y / SIZE) * TAU * 3 + way) * 9), y);
          q.lineTo(x - way * 60, SIZE + 1);
        },
        c.body,
        0
      );
      for (const [color, d] of [
        [c.dim, 2],
        [mix(c.body, c.lit, 3), 0],
      ] as const) {
        q.fillStyle = css(color, 0.8);
        q.beginPath();
        for (let y = 8; y < SIZE; y += 25)
          gouge(q, x + way * 46 + d + Math.sin((y / SIZE) * TAU * 3 + way) * 9 * way, y + d, Math.PI / 2, 15, 3.4);
        q.fill();
      }
    }
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 190, 200);
    darkCorner(q, c, 1000, 0, -160, 260);
  },
  hanging: () => [hung("mid", LOOSE[0], LOOSE[1], 80, loose(20, 4), 2.6)],
};
