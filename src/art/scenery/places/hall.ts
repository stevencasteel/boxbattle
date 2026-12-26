/** The first corner: the hall he built, with home still to be seen out of the windows. */

import { blob, box, cut, gouge } from "@/art/paper/edges";
import { column, drape, house, lancet } from "@/art/scenery/cutouts/buildings";
import { DOWN, ALONG, card, inside, gougeMarks } from "@/art/scenery/cutouts/card";
import { ridge, tree } from "@/art/scenery/cutouts/land";
import { squareHole, tally } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { hung, nailed } from "@/art/scenery/hanging/onStrings";
import { framed, tassel } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { css, mix } from "@/game/palette";
import { FLOOR, SIZE, SUN } from "@/game/tuning";

export const hall: Place = {
  dial: { corners: 5, on: "sky" },
  facing: "stone",
  air: 0.9,
  wrap: null,
  deep(q, c, r) {
    const f = ridge(q, r, c, 470, 40, 1.2, 8);
    for (const [x, s] of [
      [520, 30],
      [640, 38],
      [866, 34],
    ] as const)
      house(q, r, c, x, f(x) + 5, s, 0.9);
    for (const x of [560, 690, 770, 906]) tree(q, r, c, x, f(x) + 5, 44 + r() * 18);
  },
  far(q, c, r) {
    const wall = () => {
      cut(q, box(-40, -40, 1080, 1120), 0, 1);
      blob(q, SUN.x, SUN.y, 196, 3, 5);
      for (let i = 0; i < 4; i++) lancet(q, 488 + i * 122, 130 + (i % 2) * 34, 74, 390 - (i % 2) * 34);
      squareHole(q, 892, 640, 44, 0.05);
    };
    card(q, wall, c.body, 26);
    inside(q, wall, () => {
      // Courses of stone.
      for (let y = 20; y < 1020; y += 44) {
        q.fillStyle = css(c.dim, 0.42);
        q.beginPath();
        for (let x = -r() * 60; x < SIZE; x += 70 + r() * 60) {
          gouge(q, x, y, 0, 64 + r() * 40, 2.2, 1.5);
          gouge(q, x, y, Math.PI / 2, 40, 2, 1);
        }
        q.fill();
      }
      gougeMarks(q, r, [0, 0, 1000, 1000], 200, c.lit, 0.2, (x, y) => Math.atan2(y - SUN.y, x - SUN.x) + Math.PI / 2, 30, 2);
    });
    tally(q, c, 268, 600, 5, 34);
    // The bars of the round window.
    q.strokeStyle = css(c.body);
    q.lineWidth = 9;
    q.beginPath();
    for (let i = 0; i < 2; i++) {
      const a = (i / 2) * Math.PI;
      q.moveTo(SUN.x + Math.cos(a) * 200, SUN.y + Math.sin(a) * 200);
      q.lineTo(SUN.x - Math.cos(a) * 200, SUN.y - Math.sin(a) * 200);
    }
    q.stroke();
    q.lineWidth = 16;
    q.beginPath();
    q.arc(SUN.x, SUN.y, 204, 0, TAU);
    q.stroke();
    for (let i = 0; i < 4; i++) {
      q.lineWidth = 8;
      q.beginPath();
      q.moveTo(525 + i * 122, 130);
      q.lineTo(525 + i * 122, 540);
      q.moveTo(484 + i * 122, 300);
      q.lineTo(566 + i * 122, 300);
      q.stroke();
    }
  },
  mid(q, c, r) {
    for (const [x, w] of [
      [26, 74],
      [900, 74],
    ] as const)
      column(q, r, c, x, 110, w, 900);
    // A gallery, for looking down on people from.
    const base = () => {
      cut(q, box(-30, 806, 1060, 240), 2.4, 8);
      for (let x = 116; x < 890; x += 97) lancet(q, x, 836, 58, 60);
    };
    // Somebody has left the lamps on in there.
    q.fillStyle = css(mix(c.body, c.sun, 0.34));
    q.fillRect(110, 830, 790, 72);
    card(q, base, c.body, 16);
    inside(q, base, () => gougeMarks(q, r, [0, 808, 1000, 10], 60, c.lit, 0.6, ALONG, 50, 2));
  },
  near(q, c, r) {
    // The air at the foot of it all, so that whoever is on the floor has something pale to stand in front of.
    const air = mix(c.th.haze, c.sun, 0.25);
    const mist = q.createLinearGradient(0, 480, 0, FLOOR);
    mist.addColorStop(0, css(air, 0));
    mist.addColorStop(1, css(air, 0.5));
    q.fillStyle = mist;
    q.fillRect(-40, 480, 1080, FLOOR - 480 + 30);
    drape(q, r, c, 0, 0, 128, 1040, 1);
    drape(q, r, c, 1000, 0, 128, 1040, -1);
  },
  front(q, c, r) {
    // A scalloped edge across the top, and what is left of the curtains.
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 120;
      const scallop = () => {
        q.moveTo(x, -20);
        q.lineTo(x + 122, -20);
        q.lineTo(x + 122, 48);
        q.quadraticCurveTo(x + 61, 92, x, 48);
        q.closePath();
      };
      card(q, scallop, c.body, 16);
      inside(q, scallop, () => gougeMarks(q, r, [x, 0, 120, 80], 14, i % 2 ? c.lit : c.dim, 0.5, DOWN, 50, 4));
    }
    drape(q, r, c, 0, 40, 74, 520, 1);
    drape(q, r, c, 1000, 40, 74, 520, -1);
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 280);
    darkCorner(q, c, 1000, 0, -170, 280);
  },
  hanging: () => [
    nailed("far", 372, 560, framed(92, "turned"), 0.05),
    nailed("far", 650, 556, framed(104, 0), -0.07),
    hung("near", 128, 40, 400, tassel(34), 5),
    hung("near", 872, 40, 330, tassel(34), 5),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => hung("front", 41 + i * 120, 66, 30, tassel(15), 3)),
  ],
};
