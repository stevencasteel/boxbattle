/** The third face: the drawing board. Somebody has been working out how to make a box, very exactly, and very big. */

import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { boxNet } from "@/art/scenery/cutouts/signs";
import { dimension, parallelRule, pencil, protractor, ruled, setSquare } from "@/art/scenery/cutouts/drafting";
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

/** A corner of the box, seen from above one corner: six of them round a circle, and one in the middle. */
const corner = (i: number, k = 1) =>
  [X + Math.cos((i / 6) * TAU + Math.PI / 6) * R * k, Y + Math.sin((i / 6) * TAU + Math.PI / 6) * R * k] as const;

export const drawingBoard: Place = {
  dial: null,
  facing: "graph",
  wrap: "xy",
  ways: { front: "y", close: null },
  light: {
    at: [140, 76],
    shafts: [
      [0.93, 0.44],
      [0.95, 0.3],
    ],
    strength: 1.1,
  },
  sky(q, c, r) {
    const { th } = c;
    plain(q, mix(th.field, th.wall, 0.1));
    // A lamp, on an arm, just out of the picture.
    pool(q, r, [470, 400], [560, 330], 3, mix(th.field, th.haze, 0.06), mix(th.field, mix(th.haze, BONE, 0.1), 0.5), 0.86);
    printed(q, 0.26, 0.07);
  },
  deep: blank,
  far(q, c) {
    const pale = mix(c.lit, c.tint, 0.5);
    for (const [gap, a, w] of [
      [SQUARE, 0.11, 1],
      [SQUARE * 5, 0.24, 1.7],
    ] as const) {
      q.fillStyle = css(pale, a);
      for (let i = 0; i < SIZE; i += gap) {
        q.fillRect(i, 0, w, SIZE);
        q.fillRect(0, i, SIZE, w);
      }
    }
    // What it was set out with, and then the thing itself.
    pencil(q, c, 0.3, 1.4, () => {
      ruled(q, [X - R * 1.25, Y], [X + R * 1.25, Y], 0);
      ruled(q, [X, Y - R * 1.2], [X, Y + R * 1.25], 0);
      for (const i of [0, 1, 2]) ruled(q, corner(i, 1.16), corner(i + 3, 1.16), 0);
      q.moveTo(X + R * 0.866, Y);
      q.arc(X, Y, R * 0.866, 0, TAU);
    });
    pencil(q, c, 0.5, 2.2, () => {
      q.moveTo(X + R, Y);
      q.arc(X, Y, R, 0, TAU);
    });
    pencil(q, c, 0.62, 3, () => {
      for (let i = 0; i < 6; i++) ruled(q, corner(i), corner(i + 1), 11);
      for (const i of [1, 3, 5]) ruled(q, corner(i), [X, Y] as const, 8);
    });
    // The far corners of it, which you wouldn't see.
    q.setLineDash([9, 8]);
    pencil(q, c, 0.4, 1.8, () => {
      for (const i of [0, 2, 4]) ruled(q, corner(i), [X, Y] as const, 0);
    });
    q.setLineDash([]);
    dimension(q, c, [X - R * 0.866, Y + R * 1.24], [X, Y + R * 1.24], 3);
    dimension(q, c, [X, Y + R * 1.24], [X + R * 0.866, Y + R * 1.24], 8);
    dimension(q, c, [X + R * 1.16, Y - R * 0.5], [X + R * 1.16, Y + R * 0.5], 5);
    // How it opens out.
    q.save();
    q.globalAlpha = 0.6;
    boxNet(q, { ...c, body: mix(c.body, c.th.haze, 0.1), lit: c.th.haze, dim: c.tint }, 250, 906, 33, 0);
    q.restore();
  },
  mid(q, c, r) {
    parallelRule(q, r, c, 800, 62, SIZE);
    setSquare(q, r, c, 36, 796, 250, -430, 0);
    protractor(q, r, c, 800, 230, 170, 0.5);
  },
  near(q, c, r) {
    setSquare(q, r, c, 1010, 160, -270, 470, 0.12, 22);
  },
  front(q, c) {
    // The edge of the board, with a rule let into it.
    for (const way of [1, -1]) {
      const x = way > 0 ? -1 : SIZE + 1;
      const strip = () => q.rect(Math.min(x, x + way * 60), -1, 60, SIZE + 2);
      card(q, strip, c.body, 0);
      inside(q, strip, () => {
        q.fillStyle = css(mix(c.body, c.lit, 2.4), 0.9);
        q.fillRect(x + way * 58 - 1.5, 0, 3, SIZE);
        for (let i = 0; i < 100; i++) {
          const t = i % 10 ? (i % 5 ? 7 : 12) : 20;
          q.fillRect(way > 0 ? x + 58 - t : x - 58, i * 10, t, 1.6);
        }
      });
    }
  },
  close(q, c) {
    darkCorner(q, c, 1000, 0, -210, 240);
    // The lamp, leaning in over your shoulder.
    q.save();
    q.translate(168, 112);
    q.rotate(-0.62);
    q.scale(0.8, 0.8);
    q.fillRect(-230, -96, 220, 26);
    q.beginPath();
    q.moveTo(-34, -112);
    q.lineTo(34, -112);
    q.quadraticCurveTo(48, -40, 112, 22);
    q.lineTo(-112, 22);
    q.quadraticCurveTo(-48, -40, -34, -112);
    q.fill();
    // What you can see of the light in it.
    q.fillStyle = css(mix(c.th.haze, BONE, 0.3));
    q.fillRect(-96, 12, 192, 12);
    q.restore();
  },
};
