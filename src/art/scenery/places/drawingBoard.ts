/** The third face: the drawing board. Somebody has been working out how to make a box, very exactly, and very big. */

import { box, cut, gouge } from "@/art/paper/edges";
import type { Pt } from "@/art/paper/pen";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { boxNet } from "@/art/scenery/cutouts/signs";
import { dimension, pencil, pencilStick, protractor, ruled, setSquare } from "@/art/scenery/cutouts/drafting";
import { card, inside } from "@/art/scenery/cutouts/card";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { blank, type Place } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The middle of what is being drawn, and how big the circle round it is. */
const [X, Y, R] = [560, 430, 300];
/** The squares of the paper. */
const SQUARE = 25;

/** Where the lamp is, and how far over it leans. */
const LAMP: Pt = [170, 116];
const TILT = -0.66;

/** A corner of the box, seen from above one corner: six of them round a circle, and one in the middle. */
const corner = (i: number, k = 1) =>
  [X + Math.cos((i / 6) * TAU + Math.PI / 6) * R * k, Y + Math.sin((i / 6) * TAU + Math.PI / 6) * R * k] as const;

export const drawingBoard: Place = {
  dial: null,
  facing: "graph",
  wrap: "xy",
  ways: { mid: "y", near: "y", front: null, close: null },
  light: {
    at: LAMP,
    shafts: [[0.91, 0.34]],
    strength: 0.5,
  },
  sky(q, c, r) {
    const { th } = c;
    // The board is nearly in the dark, and there is one lamp on it.
    plain(q, mix(th.field, th.wall, 0.72));
    const hot = mix(th.haze, BONE, 0.8);
    pool(q, r, [500, 420], [500, 250], 4, mix(th.field, th.wall, 0.36), mix(th.field, hot, 0.46), 0.9);
    q.save();
    q.translate(...LAMP);
    q.rotate(TILT);
    const g = q.createLinearGradient(0, 40, 0, 620);
    g.addColorStop(0, css(hot, 0.34));
    g.addColorStop(1, css(hot, 0));
    q.fillStyle = g;
    q.beginPath();
    for (const [x, y] of [
      [-92, 30],
      [92, 30],
      [330, 640],
      [-330, 640],
    ] as const)
      q.lineTo(x, y);
    q.fill();
    q.restore();
    printed(q, 0.26, 0.07);
  },
  deep: blank,
  far(q, c, r) {
    const pale = mix(c.lit, c.tint, 0.6);
    for (const [gap, a, w] of [
      [SQUARE, 0.12, 1],
      [SQUARE * 5, 0.26, 1.7],
    ] as const) {
      q.fillStyle = css(pale, a);
      for (let i = 0; i < SIZE; i += gap) {
        q.fillRect(i, 0, w, SIZE);
        q.fillRect(0, i, SIZE, w);
      }
    }
    // What it was set out with, and then the thing itself. All of it was rubbed out, and can only just be seen: a line that is
    // bright in here is where something is going to go.
    pencil(q, c, 0.12, 1.5, () => {
      ruled(q, [X - R * 1.3, Y], [X + R * 1.3, Y], 0);
      ruled(q, [X, Y - R * 1.3], [X, Y + R * 1.25], 0);
      for (const i of [0, 1, 2]) ruled(q, corner(i, 1.22), corner(i + 3, 1.22), 0);
      q.moveTo(X + R * 0.866, Y);
      q.arc(X, Y, R * 0.866, 0, TAU);
    });
    // He got this far round.
    pencil(q, c, 0.14, 2.4, () => q.arc(X, Y, R, -0.35, TAU - 1.35));
    pencil(q, c, 0.2, 3.4, () => {
      for (let i = 0; i < 5; i++) ruled(q, corner(i), corner(i + 1), 26);
      for (const i of [1, 3]) ruled(q, corner(i), [X, Y] as const, 20);
    });
    // The far corners of it, which you wouldn't see, and what is still to do.
    q.setLineDash([9, 8]);
    pencil(q, c, 0.14, 1.6, () => {
      for (const i of [0, 2, 4]) ruled(q, corner(i), [X, Y] as const, 0);
      ruled(q, corner(5), [X, Y] as const, 0);
      ruled(q, corner(5), corner(6), 0);
    });
    q.setLineDash([]);
    q.save();
    q.globalAlpha = 0.4;
    dimension(q, c, [X - R * 0.866, Y + R * 1.24], [X, Y + R * 1.24], 3);
    dimension(q, c, [X, Y + R * 1.24], [X + R * 0.866, Y + R * 1.24], 8);
    q.restore();
    // How it opens out.
    q.save();
    q.globalAlpha = 0.45;
    boxNet(q, { ...c, body: mix(c.body, c.th.haze, 0.1), lit: c.th.haze, dim: c.tint }, 176, 900, 33, 0);
    q.restore();
    // The biggest set square there is. You can see what has been drawn through it.
    q.save();
    q.globalAlpha = 0.13;
    setSquare(q, r, { ...c, body: mix(c.body, c.lit, 0.35), lit: c.th.haze }, 962, 912, -520, -800, 0.07, 10);
    q.restore();
  },
  mid(q, c, r) {
    // Half of it is off the edge of the board.
    protractor(q, r, { ...c, body: mix(c.body, c.lit, 0.12) }, 4, 690, 182, TAU / 4);
    pencilStick(q, r, c, 912, 700, 54, 560, 0.09, mix(c.th.haze, BONE, 0.3));
  },
  near(q, c) {
    // The edge of the board, with a rule let into it.
    for (const way of [1, -1]) {
      const x = way > 0 ? -1 : SIZE + 1;
      const strip = () => q.rect(Math.min(x, x + way * 60), -1, 60, SIZE + 2);
      card(q, strip, c.body, 0);
      inside(q, strip, () => {
        q.fillStyle = css(mix(c.body, c.lit, 1.6), 0.9);
        q.fillRect(x + way * 58 - 1.5, 0, 3, SIZE);
        for (let i = 0; i < 100; i++) {
          const t = i % 10 ? (i % 5 ? 7 : 12) : 20;
          q.fillRect(way > 0 ? x + 58 - t : x - 58, i * 10, t, 1.6);
        }
      });
    }
  },
  front(q, c) {
    // The lamp, leaning in over your shoulder.
    const hot = mix(c.th.haze, BONE, 0.85);
    q.save();
    q.translate(...LAMP);
    q.rotate(TILT);
    const metal = mix(c.body, c.th.haze, 0.1);
    const own = { ...c, body: metal, lit: mix(metal, c.th.haze, 0.6), dim: c.body };
    // The arm, in two pieces, with a spring beside it.
    card(q, () => cut(q, box(-420, -104, 400, 20), 1, 4), metal, 8);
    card(q, () => cut(q, box(-420, -72, 400, 9), 1, 9), mix(metal, c.body, 0.5), 5);
    // What is hot in it, and the shade over that.
    card(q, () => q.ellipse(0, 28, 96, 17, 0, 0, TAU), hot, 0, 0.1);
    const shade = () => {
      q.moveTo(-30, -124);
      q.lineTo(30, -124);
      q.quadraticCurveTo(42, -44, 106, 30);
      q.quadraticCurveTo(0, 8, -106, 30);
      q.quadraticCurveTo(-42, -44, -30, -124);
    };
    card(q, shade, metal, 14);
    inside(q, shade, () => {
      q.fillStyle = css(own.lit, 0.5);
      q.beginPath();
      gouge(q, 26, -118, 1.12, 160, 7, -16);
      q.fill();
      q.fillStyle = css(hot, 0.5);
      q.beginPath();
      gouge(q, -104, 26, -0.1, 208, 3, -6);
      q.fill();
    });
    card(q, () => q.arc(0, -124, 21, 0, TAU), mix(metal, c.th.haze, 0.2), 6);
    q.restore();
  },
  close(q, c) {
    darkCorner(q, c, 1000, 0, -210, 240);
  },
};
