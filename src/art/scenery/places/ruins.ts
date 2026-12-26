/** The second road: a long way across, past what was put up in his honour. */

import { silhouette } from "@/art/king/silhouette";
import { blob, box, cut, gouge } from "@/art/paper/edges";
import { beam, brokenPipe, column, lancet, shard } from "@/art/scenery/cutouts/buildings";
import { ALONG, card, inside, gougeMarks, shadedRound } from "@/art/scenery/cutouts/card";
import { ridge, vine } from "@/art/scenery/cutouts/land";
import { squareHole, tally } from "@/art/scenery/cutouts/signs";
import { clouds } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { creeper } from "@/art/scenery/hanging/onStrings";
import { AHEAD, type Place, type Paint } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/**
 * An aqueduct, going on a good deal longer than it needed to. One arch of it was for him to go through, and the piece after that
 * has come down: you can see right to the ground, and where the light is.
 */
const arches: Paint = (q, c, r) => {
  const stone = { ...c, body: mix(c.body, c.th.wall, 0.42) };
  const low = () => {
    // What is left of the rest of it, a long way behind.
    cut(q, box(740, 560, 420, 520), 2, 2);
    for (let i = 0; i < 4; i++) lancet(q, 768 + i * 98, 610, 62, 500);
  };
  const tone = mix(c.body, c.th.haze, 0.34);
  card(q, low, tone, 8);
  inside(q, low, () => gougeMarks(q, r, [740, 560, 420, 12], 26, c.sun, 0.4, ALONG, 40, 2.4));
  const trace = () => {
    cut(
      q,
      [
        [30, 1080],
        [30, 236],
        [14, 236],
        [14, 196],
        [92, 196],
        [92, 158],
        [150, 158],
        [150, 196],
        [236, 196],
        [236, 158],
        [294, 158],
        [294, 196],
        [380, 196],
        [380, 158],
        [438, 158],
        [438, 196],
        [506, 196],
        [530, 238],
        [566, 226],
        [578, 300],
        // Where the next one sprang from.
        [646, 330],
        [668, 372],
        [626, 380],
        [600, 440],
        [604, 610],
        [622, 700],
        [606, 1080],
      ],
      3,
      6,
      30
    );
    lancet(q, 120, 286, 344, 900);
    for (const x of [46, 516]) squareHole(q, x + 26, 470, 34, wander(x) * 0.1);
  };
  card(q, trace, stone.body, 20);
  inside(q, trace, () => {
    // Courses of stone, and the ring of the arch.
    for (let y = 250; y < 1010; y += 46) {
      q.fillStyle = css(stone.dim, 0.5);
      q.beginPath();
      for (let x = 20 + r() * 40; x < 660; x += 56 + r() * 40) gouge(q, x, y, 0, 40 + r() * 26, 2.2, 1);
      q.fill();
    }
    q.strokeStyle = css(stone.dim, 0.6);
    q.lineWidth = 5;
    q.beginPath();
    lancet(q, 90, 244, 404, 940);
    q.stroke();
    gougeMarks(q, r, [14, 196, 560, 10], 40, stone.lit, 0.7, ALONG, 46, 2.4);
    // The light comes from the far side of it, and gets round the edge of each pier.
    q.fillStyle = css(c.sun, 0.6);
    q.beginPath();
    for (const [x, y, h] of [
      [118, 420, 620],
      [602, 440, 560],
    ] as const)
      for (let t = 0; t < h; t += 70) gouge(q, x - 5 + r() * 2, y + t, Math.PI / 2, 60 + r() * 22, 5, 0);
    q.fill();
  });
};

/** The foot of the statue. The ground is in front of that. */
const PLINTH = 360;

export const ruins: Place = {
  dial: { corners: 7, on: "sky" },
  air: 0.9,
  wrap: "x",
  brighter: "ahead",
  // Up out of it, and down along the ground towards you.
  light: {
    at: [AHEAD.x, AHEAD.y],
    shafts: [
      [2.66, 0.05],
      [2.93, 0.03],
      [3.32, 0.06],
      [3.74, 0.04],
      [4.3, 0.05],
    ],
    strength: 3,
  },
  mist: { far: 0.2 },
  drift: { deep: 4 },
  // What the light is coming up from behind.
  deep: clouds([40, 330, 330, 80], [560, 760, 420, 90], [330, 200, 300, 66]),
  far: arches,
  mid(q, c, r) {
    const f = ridge(q, r, c, 812, 30, 3.1, 14);
    column(q, r, c, 196, 716, 46, 200, true);
    shard(q, c, 850, f(850) - 6, 40, 0.3);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 884, 20, 5.1, 18);
    brokenPipe(q, r, c, 500, f(500) - 10, 50, 220, 1.4);
    for (let i = 0; i < 7; i++) {
      const x = r() * SIZE;
      shard(q, c, x, f(x) - 4, 18 + r() * 18, r() * 3);
    }
  },
  front(q, c, r) {
    for (const [x, l] of [
      [60, 60],
      [110, 100],
      [780, 50],
      [830, 90],
    ] as const)
      vine(q, r, c, x, 24, l, 26);
  },
  close(q, c, r) {
    for (const [x, l] of [
      [240, 90],
      [310, 130],
      [380, 80],
    ] as const)
      vine(q, r, { ...c, lit: c.body }, x, 0, l, 60);
  },
  marks: [
    {
      // They had got as far as the ninth point.
      depth: "mid",
      at: 0.17,
      x: 380,
      y: 400,
      w: 420,
      h: 520,
      paint(q, c, r) {
        const [x, y, R] = [200, 170, 112];
        const body = () => silhouette(q, x, y, R, 3, 0, [1.7, 3.1]);
        card(
          q,
          () =>
            cut(
              q,
              [
                [x - 26, y + 80],
                [x + 26, y + 80],
                [x + 36, PLINTH],
                [x - 36, PLINTH],
              ],
              2,
              3
            ),
          c.body,
          8
        );
        card(q, body, c.body, 14);
        inside(q, body, () => shadedRound(q, r, c, x - R, y - R, R * 2, R * 2));
        q.fillStyle = css(c.dim);
        q.beginPath();
        blob(q, x, y, 30, 1, 5);
        q.fill();
        const base = () => cut(q, box(x - 90, 330, 180, 240), 2, 6);
        card(q, base, c.body, 12);
        tally(q, c, x - 62, 356, 9, 28);
        // And the poles for the ones who were doing it.
        for (const px of [44, 330]) beam(q, r, c, px, 30, px, 540, 10);
        for (const py of [92, 226]) beam(q, r, c, 20, py, 356, py, 9);
        beam(q, r, c, 44, 330, 330, 226, 7);
      },
    },
    {
      // Notices. He has improved since the last one. The best of them has gone by when he gets to the last of his stones.
      depth: "mid",
      at: 0.86,
      x: -14,
      y: 330,
      w: 760,
      h: 600,
      paint(q, c, r) {
        // It goes on down behind the ground.
        const dark = mix(c.body, c.th.wall, 0.72);
        const wall = () =>
          cut(
            q,
            [
              [24, 640],
              [34, 196],
              [70, 168],
              [82, 108],
              [170, 96],
              [236, 122],
              [262, 72],
              [430, 58],
              [470, 24],
              [640, 18],
              [716, 40],
              [706, 210],
              [732, 262],
              [724, 640],
            ],
            4,
            7
          );
        card(q, wall, dark, 18);
        inside(q, wall, () => gougeMarks(q, r, [0, 0, 760, 600], 130, c.dim, 0.6, ALONG, 60, 3.4));
        // Each a bit bigger than the one before it, and so is the paper.
        const paper = mix(c.th.haze, c.sun, 0.62);
        for (const [i, x, y, w, h, form] of [
          [0, 128, 268, 118, 162, 0],
          [1, 302, 246, 158, 216, 2],
          [2, 548, 226, 252, 338, 5],
        ] as const) {
          const sheet = () =>
            cut(
              q,
              [
                [x - w / 2, y - h / 2 + i * 3],
                [x + w / 2, y - h / 2 - 5],
                [x + w / 2 - 4, y + h / 2 - 20 + i * 14],
                [x + w / 2 - 34, y + h / 2],
                [x - w / 2 + 5, y + h / 2 - i * 4],
              ],
              1.8,
              i * 3 + 1
            );
          q.save();
          q.translate(x, y);
          q.rotate([-0.05, 0.035, -0.02][i]);
          q.translate(-x, -y);
          card(q, sheet, mix(c.body, paper, [0.5, 0.68, 0.9][i]), 9, 0.4);
          q.fillStyle = css(dark);
          q.beginPath();
          silhouette(q, x, y - h * 0.04, w * 0.4, form, i ? 0.1 : 0);
          q.fill();
          q.fillStyle = css(mix(c.body, paper, [0.5, 0.68, 0.9][i]));
          q.beginPath();
          blob(q, x, y - h * 0.04, w * 0.1, 1, i);
          q.fill();
          q.fillStyle = css(dark);
          q.fillRect(x - w * 0.03, y - h * 0.04 - w * 0.03, w * 0.06, w * 0.06);
          // What it says doesn't matter.
          q.fillRect(x - w * 0.3, y + h * 0.36, w * 0.6, h * 0.04);
          q.restore();
        }
      },
    },
  ],
  hanging: () => [
    birds("far", [sit(172, 156), sit(190, 156), sit(404, 156)], 11),
    ...[
      [420, 80],
      [474, 120],
      [872, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
