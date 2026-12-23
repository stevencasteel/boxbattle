import { TAU } from "@/engine/math";
import { THEMES, css, mix, type Theme } from "@/game/palette";
import { SIZE, SUN } from "@/game/tuning";
import {
  beam,
  briar,
  brokenPipe,
  card,
  cloud,
  column,
  crown,
  drape,
  flats,
  frame,
  greatBell,
  growth,
  him,
  house,
  inside,
  lancet,
  marks,
  net,
  points,
  reeds,
  ridge,
  round,
  shard,
  shears,
  spare,
  taken,
  tally,
  tree,
  vine,
  type Paint,
  type Pt,
  type Rand,
  type Tones,
} from "./cutouts";
import { wander } from "@/engine/noise";
import { blob, box, cut, gouge } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";
import type { Depth } from "./scenery";

/** Something there is only one of, somewhere along a road. */
export interface Mark {
  depth: "far" | "mid";
  /** How far along, from 0 to 1, you have come when it is where it says it is. */
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
  paint: Paint;
}
/**
 * What is on each sheet. The middle of the window belongs to the bells, so from the middle distance forward
 * things keep to the edges and the foot of it, and in the far distance they keep quiet.
 */
export interface Place extends Record<Depth, Paint> {
  /** Which way it goes by. */
  wrap: "x" | "y" | null;
  /** Anything the wind is taking along by itself, in units a second. */
  drift?: Partial<Record<Depth, number>>;
  /** Turned to and fro about the middle, by this much. */
  rock?: Partial<Record<Depth, number>>;
  marks?: readonly Mark[];
}

export const nothing: Paint = () => {};
const LEVEL = () => 0;
const DROP = () => Math.PI / 2;

/** The same card, with more air in front of it. */
const paler = (c: Tones, t: number): Tones => ({
  ...c,
  body: mix(c.body, c.th.haze, t),
  lit: mix(c.lit, c.th.haze, t * 0.6),
  dim: mix(c.dim, c.th.haze, t),
});

const clouds =
  (...at: readonly (readonly [number, number, number, number])[]): Paint =>
  (q, c, r) => {
    for (const [x, y, w, h] of at) cloud(q, r, c, x, y, w, h);
  };
/** Weather a very long way off, going by on its own. */
const HIGH = clouds([-60, 210, 420, 90], [470, 120, 380, 80], [300, 470, 460, 90], [-40, 700, 360, 80], [560, 800, 420, 90]);

/** Out of focus, in the corners, and nothing but dark. */
const corner = (q: Ctx, c: Tones, x: number, y: number, w: number, h: number): void => {
  q.fillStyle = css(c.body);
  q.beginPath();
  q.moveTo(x, y);
  q.lineTo(x + w, y);
  q.quadraticCurveTo(x + w * 0.3, y + h * 0.24, x, y + h);
  q.fill();
};

/** Where it starts and where it ends. Hills, and houses with four sides, and trees that match. */
const meadow: Place = {
  wrap: "x",
  deep(q, c, r) {
    ridge(q, r, c, 560, 44, 3.3, 8);
  },
  far(q, c, r) {
    const f = ridge(q, r, c, 640, 60, 1.4, 10);
    for (const [x, s] of [
      [610, 40],
      [668, 52],
      [742, 36],
      [120, 34],
    ] as const)
      house(q, r, c, x, f(x) + 6, s, 0.5);
    for (const x of [560, 806, 850, 180, 216]) tree(q, r, c, x, f(x) + 6, 52 + r() * 26);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 735, 46, 4.2, 14);
    for (const x of [60, 118, 330, 900, 948]) tree(q, r, c, x, f(x) + 8, 88 + r() * 46);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 838, 26, 2.2, 16);
    for (let i = 0; i < 26; i++) {
      const x = r() * SIZE;
      reeds(q, r, c, x, x + 26, f(x) + 8, 30);
    }
  },
  front: nothing,
  close: nothing,
  marks: [
    {
      // The door he left by, and how many sides he had when he did.
      depth: "mid",
      at: 0.5,
      x: 330,
      y: 480,
      w: 330,
      h: 330,
      paint(q, c, r) {
        house(q, r, c, 80, 300, 160, 0.5);
        const door = () => cut(q, box(124, 214, 62, 96), 1.2, 4);
        card(q, door, c.dim, 4);
        card(
          q,
          () =>
            cut(
              q,
              [
                [124, 214],
                [96, 222],
                [96, 318],
                [124, 310],
              ],
              1,
              5
            ),
          mix(c.body, c.lit, 0.5),
          5
        );
        growth(q, { ...c, lit: mix(c.dim, c.th.edge, 0.4) }, 188, 262, 20, 4, 18);
      },
    },
  ],
};

/** The first corner: the hall he built, with home still to be seen out of the windows. */
const hall: Place = {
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
      taken(q, 892, 640, 44, 0.05);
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
      marks(q, r, [0, 0, 1000, 1000], 200, c.lit, 0.2, (x, y) => Math.atan2(y - SUN.y, x - SUN.x) + Math.PI / 2, 30, 2);
    });
    tally(q, c, 268, 600, 5, 34);
    // The bars of the round window.
    q.strokeStyle = css(c.body);
    q.lineWidth = 12;
    q.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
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
    card(q, base, c.body, 16);
    inside(q, base, () => marks(q, r, [0, 808, 1000, 10], 60, c.lit, 0.6, LEVEL, 50, 2));
  },
  near(q, c, r) {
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
      inside(q, scallop, () => marks(q, r, [x, 0, 120, 80], 14, i % 2 ? c.lit : c.dim, 0.5, DROP, 50, 4));
    }
    drape(q, r, c, 0, 40, 74, 520, 1);
    drape(q, r, c, 1000, 40, 74, 520, -1);
  },
  close(q, c) {
    corner(q, c, 0, 0, 170, 280);
    corner(q, c, 1000, 0, -170, 280);
  },
};

/** A tower with nobody's feet on the ground. */
function tower(q: Ctx, c: Tones, r: Rand, x: number, w: number, k: number, square: boolean): void {
  const trace = () => cut(q, box(x, -30, w, 1060), 2.4, x);
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    round(q, r, c, x, 0, w, SIZE);
    for (let y = 40 + k * 30; y < 1000; y += 200) {
      q.fillStyle = css(c.dim, 0.7);
      q.fillRect(x, y, w, 7);
      q.fillStyle = css(c.lit, 0.6);
      q.fillRect(x, y - 4, w, 4);
      q.fillStyle = css(r() < 0.6 ? c.glow : c.dim, 0.5);
      q.beginPath();
      if (square) q.rect(x + w / 2 - 11, y + 60, 22, 26);
      else lancet(q, x + w / 2 - 10, y + 56, 20, 52);
      q.fill();
    }
  });
}
const balcony = (q: Ctx, c: Tones, x: number, w: number, y: number): void =>
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - 18, y],
          [x + w + 18, y],
          [x + w + 4, y + 26],
          [x - 4, y + 26],
        ],
        1.6,
        y
      ),
    mix(c.body, c.lit, 0.4),
    10
  );

/** Bits of weather in the corners, near enough to touch. */
const WISPS = clouds([-150, 420, 210, 90], [946, 900, 210, 100]);
const PUFFS: Paint = (q, c) => {
  q.fillStyle = css(c.body);
  for (const [x, y, s] of [
    [-40, 300, 110],
    [1040, 760, 120],
  ] as const) {
    q.beginPath();
    blob(q, x, y, s, 8, x);
    blob(q, x, y + s * 0.8, s * 0.7, 6, y);
    q.fill();
  }
};
/** All the weather that hangs in the way. It is pale, because you have to see through it. */
const banks =
  (...at: readonly (readonly [number, number, number, number])[]): Paint =>
  (q, c, r) => {
    const pale = paler(c, 0.34);
    for (const [x, y, w, h] of at) {
      q.strokeStyle = css(pale.lit, 0.5);
      q.lineWidth = 1.6;
      q.beginPath();
      // It is held up like everything else.
      for (const u of [0.3, 0.7]) {
        q.moveTo(x + w * u, y - h * 0.2);
        q.lineTo(x + w * u, y - 340);
      }
      q.stroke();
      cloud(q, r, pale, x, y, w, h);
    }
  };

/** The first road: a town built on top of itself, with weather in it. */
const climb: Place = {
  wrap: "y",
  drift: { deep: 5, mid: -7 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, w, k] of [
      [110, 100, 0],
      [560, 74, 1],
      [790, 120, 2],
    ] as const) {
      tower(q, c, r, x, w, k, true);
      for (const y of [240 + k * 90, 720 + k * 60]) balcony(q, c, x, w, y);
    }
    // One bridge between them, and one that didn't make it.
    const bridge = () => {
      q.moveTo(210, 420);
      q.lineTo(564, 420);
      q.lineTo(564, 446);
      q.quadraticCurveTo(388, 446, 214, 520);
      q.closePath();
    };
    card(q, bridge, c.body, 14);
    card(
      q,
      () =>
        cut(
          q,
          [
            [632, 890],
            [752, 890],
            [730, 912],
            [700, 906],
            [634, 930],
          ],
          2,
          4
        ),
      c.body,
      12
    );
  },
  mid: banks([80, 260, 260, 80], [610, 640, 300, 90]),
  near(q, c, r) {
    // The backs of two houses, close enough to climb.
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const wall = () => {
        cut(
          q,
          [
            [at(-40), -30],
            [at(92), -30],
            [at(92), 1030],
            [at(-40), 1030],
          ],
          3,
          way + 4,
          40
        );
        for (const y of [220, 610]) taken(q, at(62), y + way * 60, 26);
      };
      card(q, wall, c.body, 20);
      for (const y of [120, 480, 820])
        card(
          q,
          () =>
            cut(
              q,
              [
                [at(80), y + way * 40],
                [at(116), y + way * 40],
                [at(110), y + way * 40 + 16],
                [at(80), y + way * 40 + 16],
              ],
              1.4,
              y
            ),
          c.body,
          8
        );
    }
    void r;
  },
  front: WISPS,
  close: PUFFS,
  marks: [
    {
      // Somebody up here sells crowns. They come with as many points as you like.
      depth: "far",
      at: 0.24,
      x: 250,
      y: 330,
      w: 300,
      h: 300,
      paint(q, c, r) {
        const shop = () => cut(q, box(46, 80, 208, 190), 2, 3);
        card(q, shop, mix(c.body, c.dim, 0.35), 14);
        inside(q, shop, () => round(q, r, c, 46, 80, 208, 190));
        card(
          q,
          () =>
            cut(
              q,
              [
                [30, 84],
                [60, 30],
                [240, 30],
                [270, 84],
              ],
              2,
              6
            ),
          c.dim,
          8
        );
        q.fillStyle = css(c.glow, 0.34);
        q.fillRect(66, 132, 116, 78);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [3, 5, 7].entries()) {
          q.beginPath();
          crown(q, 88 + i * 36, 208, 26, n);
          q.fill();
        }
        q.fillRect(200, 142, 36, 128);
        for (let i = 0; i < 7; i++)
          card(
            q,
            () =>
              cut(
                q,
                [
                  [56 + i * 27, 100],
                  [83 + i * 27, 100],
                  [83 + i * 27, 122],
                  [69 + i * 27, 130],
                  [56 + i * 27, 122],
                ],
                0.8,
                i
              ),
            i % 2 ? c.lit : c.body,
            4
          );
      },
    },
  ],
};

/** Higher: bell towers, and the poles they were put up with. */
const steeples: Place = {
  wrap: "y",
  drift: { deep: 6, mid: 8 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, w, y] of [
      [96, 150, 330],
      [690, 170, 760],
    ] as const) {
      // A belfry, open on both sides, on a stalk.
      tower(q, c, r, x + w * 0.2, w * 0.6, x % 3, false);
      const room = () => {
        cut(
          q,
          [
            [x, y],
            [x + w / 2, y - w * 1.3],
            [x + w, y],
            [x + w, y + w * 1.1],
            [x, y + w * 1.1],
          ],
          2,
          x
        );
        lancet(q, x + w * 0.18, y + w * 0.12, w * 0.64, w * 0.82);
      };
      card(q, room, mix(c.body, c.lit, 0.16), 14);
      inside(q, room, () => round(q, r, c, x, y - w, w, w * 2.2));
      greatBell(q, r, paler(c, 0.12), x + w / 2, y + w * 0.26, w * 0.4, 0);
      balcony(q, c, x, w, y + w * 1.08);
    }
    tower(q, paler(c, 0.12), r, 470, 56, 1, false);
  },
  mid: banks([560, 260, 280, 80], [120, 700, 260, 80]),
  near(q, c, r) {
    for (const x of [44, 956]) {
      beam(q, r, c, x, -40, x, 1040, 26);
      const way = x < 500 ? 1 : -1;
      for (const y of [140, 640]) {
        beam(q, r, c, x - way * 60, y, x + way * 62, y, 18);
        beam(q, r, c, x - way * 50, y + 330, x + way * 40, y + 20, 14);
      }
    }
  },
  front: WISPS,
  close: PUFFS,
};

/** And at the top there is no more sky, only what the sky was hanging from. */
const flies: Place = {
  wrap: "y",
  deep: HIGH,
  drift: { deep: 4 },
  far(q, c, r) {
    // Pieces of weather, let down on ropes.
    for (const [x, y, w, h] of [
      [90, 330, 300, 90],
      [600, 820, 320, 90],
    ] as const) {
      q.strokeStyle = css(c.lit, 0.6);
      q.lineWidth = 3;
      q.beginPath();
      for (const u of [0.24, 0.76]) {
        q.moveTo(x + w * u, y);
        q.lineTo(x + w * u, y - 1000);
      }
      q.stroke();
      cloud(q, r, c, x, y, w, h);
    }
    // The back of a flat: a square, with a brace across it.
    frame(q, r, c, 730, 330, 250, 0);
    beam(q, r, c, 640, 420, 820, 240, 16);
  },
  mid(q, c, r) {
    const pale = paler(c, 0.12);
    for (const y of [180, 680]) {
      beam(q, r, pale, -40, y, 1040, y, 18);
      for (const x of [240, 760]) {
        q.fillStyle = css(pale.body);
        q.fillRect(x - 2, y - 520, 4, 520);
      }
    }
  },
  near(q, c, r) {
    for (const x of [40, 960]) {
      beam(q, r, c, x, -40, x, 1040, 60);
      const way = x < 500 ? 1 : -1;
      for (const y of [90, 340, 590, 840]) {
        // Cleats, with the ropes made fast.
        card(q, () => cut(q, box(x + way * 26 - (way < 0 ? 34 : 0), y, 34, 12), 1.2, y), mix(c.body, c.lit, 0.3), 6);
        card(q, () => blob(q, x + way * 44, y + 28, 17, 2, y, 1.5), c.body, 5);
      }
    }
  },
  front: WISPS,
  close: PUFFS,
};

/** The second corner: the workshop. This is where points are made. */
const loft: Place = {
  wrap: null,
  drift: { deep: 3 },
  deep: HIGH,
  far(q, c, r) {
    // Boards, with the light coming between them.
    for (let i = 0; i < 15; i++) {
      const x = -10 + i * 70;
      const gap = 6 + (i % 3) * 3;
      const board = () => cut(q, box(x, -30, 70 - gap, 1090), 1.8, i * 7);
      card(q, board, mix(c.body, c.dim, (i % 4) * 0.1), 8);
      inside(q, board, () => {
        marks(q, r, [x, 0, 66, 1000], 26, c.dim, 0.4, DROP, 90, 2.4);
        marks(q, r, [x, 0, 14, 1000], 12, c.lit, 0.4, DROP, 80, 2);
      });
    }
    // What he has in mind, pinned up in order.
    for (const i of [0, 1, 2, 3]) {
      const [x, y] = [206 + i * 196, 440 + wander(i * 4) * 16];
      const paper = () =>
        cut(
          q,
          [
            [x - 46, y - 52],
            [x + 46, y - 54 + i],
            [x + 44, y + 54],
            [x - 47, y + 50],
          ],
          1.4,
          i
        );
      card(q, paper, mix(c.body, c.lit, 0.55), 6, 0.2);
      q.strokeStyle = css(c.dim, 0.75);
      q.lineWidth = 2.4;
      q.beginPath();
      if (i) him(q, x, y, 38, i - 1);
      else points(q, x, y, 32, 4);
      q.stroke();
      q.lineWidth = 1;
      q.beginPath();
      q.arc(x, y, 32, 0, TAU);
      q.moveTo(x - 40, y);
      q.lineTo(x + 40, y);
      q.stroke();
    }
  },
  mid(q, c, r) {
    beam(q, r, c, -40, 330, 420, -60, 40);
    beam(q, r, c, 1040, 330, 580, -60, 40);
    // The bench, and what he left on it.
    const bench = () => cut(q, box(-30, 812, 1060, 40), 2.4, 4);
    for (const x of [300, 470, 660]) beam(q, r, c, x, 830, x, 1040, 34);
    card(q, bench, c.body, 14);
    inside(q, bench, () => marks(q, r, [0, 812, 1000, 9], 60, c.lit, 0.7, LEVEL, 50, 2));
    shears(q, c, 352, 806, 62, 1.35);
    for (const [x, s, a] of [
      [612, 24, 0.5],
      [652, 17, 2.7],
      [700, 28, 1.7],
    ] as const)
      card(q, () => spare(q, x, 812 - s * 0.7, s, a), mix(c.body, c.lit, 0.3), 5);
    // A square sheet, with one of those cut out of it.
    card(
      q,
      () => {
        cut(
          q,
          [
            [428, 812],
            [436, 738],
            [512, 744],
            [506, 812],
          ],
          1.4,
          9
        );
        spare(q, 471, 780, 24, -1.4);
      },
      mix(c.body, c.lit, 0.4),
      7
    );
  },
  near(q, c, r) {
    beam(q, r, c, 34, -40, 34, 1050, 96);
    beam(q, r, c, 966, -40, 966, 1050, 96);
    beam(q, r, c, -40, 58, 1040, 58, 46);
    growth(q, { ...c, lit: mix(c.lit, c.th.haze, 0.5) }, 50, 760, 74, 7, 34);
  },
  front(q, c, r) {
    beam(q, r, c, -30, 210, 190, -20, 40);
    beam(q, r, c, 1030, 210, 810, -20, 40);
  },
  close(q, c) {
    corner(q, c, 0, 0, 200, 260);
    corner(q, c, 1000, 0, -200, 260);
  },
};

/** The same corner with the room tipped over: out on the roofs, and everybody at home. */
const roofs: Place = {
  wrap: null,
  drift: { deep: 4 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, y, w] of [
      [-20, 600, 130],
      [96, 520, 104],
      [330, 610, 120],
      [470, 540, 96],
      [580, 480, 110],
      [712, 560, 120],
      [850, 420, 170],
    ] as const) {
      const block = () =>
        cut(
          q,
          [
            [x, y],
            [x + w / 2, y - w * 0.7],
            [x + w, y],
            [x + w, 1060],
            [x, 1060],
          ],
          2,
          x
        );
      card(q, block, c.body, 12);
      inside(q, block, () => {
        round(q, r, c, x, y - w, w, 700);
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 3; i++)
            if (r() < 0.5) {
              q.fillStyle = css(r() < 0.6 ? c.glow : c.dim, 0.25 + r() * 0.3);
              q.fillRect(x + w * (0.16 + i * 0.27), y + 26 + j * 48, w * 0.14, 18);
            }
      });
    }
  },
  mid(q, c, r) {
    const roof = (pts: Pt[], seed: number) => {
      const trace = () => cut(q, pts, 3, seed);
      card(q, trace, c.body, 20);
      inside(q, trace, () => {
        // Tiles.
        for (let y = 560; y < 1040; y += 30) {
          q.strokeStyle = css(y % 90 ? c.dim : c.lit, 0.3);
          q.lineWidth = 2.6;
          q.beginPath();
          for (let x = ((y / 30) % 2) * 20 - 40; x < 1040; x += 40) {
            q.moveTo(x, y);
            q.quadraticCurveTo(x + 20, y + 17 + r() * 3, x + 40, y);
          }
          q.stroke();
        }
      });
    };
    for (const [x, y, w, h] of [
      [66, 640, 54, 180],
      [872, 560, 58, 160],
    ] as const) {
      const stack = () => cut(q, box(x, y, w, h), 2, x);
      card(q, stack, c.body, 14);
      inside(q, stack, () => round(q, r, c, x, y, w, h));
      card(q, () => cut(q, box(x - 8, y - 10, w + 16, 18), 1.6, x + 3), mix(c.body, c.lit, 0.3), 8);
    }
    roof(
      [
        [-60, 800],
        [220, 720],
        [520, 1060],
        [-60, 1060],
      ],
      3
    );
    roof(
      [
        [360, 1060],
        [680, 800],
        [1060, 660],
        [1060, 1060],
      ],
      9
    );
    // Put out by the chimney, as you would.
    flats(q, c, 128, 752, 74, 3, 1);
  },
  near(q, c, r) {
    const eave = (x: number, way: number) => {
      const trace = () =>
        cut(
          q,
          [
            [x, 560],
            [x + way * 150, 1060],
            [x, 1060],
          ],
          3,
          x + 2
        );
      card(q, trace, c.body, 20);
      inside(q, trace, () => marks(q, r, [way > 0 ? x : x - 200, 560, 200, 500], 70, c.lit, 0.35, () => (way > 0 ? 1.2 : 1.94), 50, 3));
    };
    eave(-10, 1);
    eave(1010, -1);
  },
  front: nothing,
  close(q, c) {
    corner(q, c, 1000, 0, -120, 120);
    corner(q, c, 0, 0, 160, 150);
  },
};

/** Arches, going on a good deal longer than they need to. */
const arches: Paint = (q, c, r) => {
  const trace = () => {
    cut(q, box(-60, 470, 1120, 600), 0, 2);
    for (let i = -1; i < 9; i++) lancet(q, i * 125 + 22, 530, 82, 600);
    // Somebody has been taking the squares out of it.
    for (let i = -1; i < 17; i++) if ((i + 34) % 8 < 5) taken(q, i * 62.5 + 31, 500, 20, wander(((i + 16) % 16) * 5) * 0.1);
  };
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    marks(q, r, [0, 470, 1000, 14], 60, c.lit, 0.6, LEVEL, 46, 2.4);
    marks(q, r, [0, 510, 1000, 500], 130, c.dim, 0.45, DROP, 60, 2.6);
  });
};
const PLINTH = 360;

/** The second road: a long way across, past what was put up in his honour. */
const ruins: Place = {
  wrap: "x",
  drift: { deep: 4 },
  deep: HIGH,
  far: arches,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 30, 3.1, 14);
    column(q, r, c, 120, 640, 50, 300, true);
    column(q, r, c, 196, 716, 46, 200, true);
    column(q, r, c, 760, 590, 56, 360, true);
    shard(q, c, 850, f(850) - 6, 40, 0.3);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 884, 20, 5.1, 18);
    brokenPipe(q, r, c, 560, f(560) - 10, 50, 220, 1.4);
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
      h: 440,
      paint(q, c, r) {
        const [x, y, R] = [200, 170, 112];
        const body = () => him(q, x, y, R, 3, 0, [1.7, 3.1]);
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
        inside(q, body, () => round(q, r, c, x - R, y - R, R * 2, R * 2));
        q.fillStyle = css(c.dim);
        q.beginPath();
        blob(q, x, y, 30, 1, 5);
        q.fill();
        const base = () => cut(q, box(x - 90, 330, 180, 120), 2, 6);
        card(q, base, c.body, 12);
        tally(q, c, x - 62, 356, 9, 28);
        // And the poles for the ones who were doing it.
        for (const px of [44, 330]) beam(q, r, c, px, 30, px, 440, 10);
        for (const py of [92, 226]) beam(q, r, c, 20, py, 356, py, 9);
        beam(q, r, c, 44, 330, 330, 226, 7);
      },
    },
    {
      // Notices. He has improved since the last one.
      depth: "mid",
      at: 0.84,
      x: 420,
      y: 520,
      w: 380,
      h: 300,
      paint(q, c, r) {
        const wall = () =>
          cut(
            q,
            [
              [10, 300],
              [16, 70],
              [90, 52],
              [150, 84],
              [260, 40],
              [362, 66],
              [370, 300],
            ],
            3,
            7
          );
        card(q, wall, c.body, 14);
        inside(q, wall, () => marks(q, r, [0, 40, 380, 260], 60, c.dim, 0.5, LEVEL, 40, 3));
        for (const i of [0, 1, 2]) {
          const x = 84 + i * 104;
          card(
            q,
            () =>
              cut(
                q,
                [
                  [x - 36, 118],
                  [x + 36, 116 + i * 2],
                  [x + 35, 204],
                  [x - 34 + i * 8, 208],
                ],
                1.2,
                i
              ),
            mix(c.body, c.lit, 0.24 + i * 0.16),
            5
          );
          q.fillStyle = css(c.dim, 0.7);
          q.beginPath();
          him(q, x, 162, 31, i);
          q.fill();
          q.fillStyle = css(c.lit);
          q.beginPath();
          q.arc(x, 162, 6, 0, TAU);
          q.fill();
        }
        flats(q, c, 330, 292, 70, 3, 1);
      },
    },
  ],
};

/** Farther along the same road: a street with the lights off. */
const street: Place = {
  ...ruins,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 24, 1.1, 14);
    // They were all home once.
    for (const [x, s] of [
      [60, 84],
      [176, 70],
      [560, 92],
      [690, 74],
      [800, 84],
    ] as const)
      house(q, r, c, x, f(x) + 8, s, 0);
    for (const x of [320, 480]) tree(q, r, c, x, f(x) + 8, 84);
  },
  marks: [
    {
      // The only one with anything in the window.
      depth: "mid",
      at: 0.52,
      x: 300,
      y: 470,
      w: 360,
      h: 360,
      paint(q, c, r) {
        const shop = () => cut(q, box(50, 110, 250, 240), 2, 3);
        card(q, shop, c.body, 14);
        inside(q, shop, () => round(q, r, c, 50, 110, 250, 240));
        card(
          q,
          () =>
            cut(
              q,
              [
                [26, 114],
                [66, 50],
                [284, 50],
                [324, 114],
              ],
              2,
              6
            ),
          c.dim,
          8
        );
        q.fillStyle = css(c.glow, 0.24);
        q.fillRect(74, 170, 136, 92);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [4, 7, 11].entries()) {
          q.beginPath();
          crown(q, 98 + i * 44, 260, 32, n);
          q.fill();
        }
        q.fillRect(236, 186, 44, 164);
        for (let i = 0; i < 9; i++)
          card(
            q,
            () =>
              cut(
                q,
                [
                  [60 + i * 26, 130],
                  [86 + i * 26, 130],
                  [86 + i * 26, 154],
                  [73 + i * 26, 164],
                  [60 + i * 26, 154],
                ],
                0.8,
                i
              ),
            mix(c.body, c.lit, i % 2 ? 0.7 : 0.1),
            4
          );
      },
    },
  ],
};

/** The third corner: a hedge nobody has been able to get the better of. */
const thicket: Place = {
  wrap: null,
  drift: { deep: 3 },
  deep(q, c, r) {
    ridge(q, r, c, 560, 30, 0.7, 10);
  },
  far(q, c, r) {
    // Trees that gave up.
    for (const [x, s] of [
      [70, 1.1],
      [250, 0.7],
      [770, 0.8],
      [940, 1.15],
    ] as const) {
      for (let i = 0; i < 6; i++)
        briar(q, r, c, x + (i - 3) * 6, 860, -Math.PI / 2 + (i - 2.5) * 0.22, 520 * s * (0.7 + r() * 0.4), 18 * s, (r() - 0.5) * 1.6);
    }
    ridge(q, r, c, 760, 26, 2.6, 12);
    house(q, r, c, 470, 756, 56, 0);
  },
  mid(q, c, r) {
    // A way in, and no way through.
    briar(q, r, c, -20, 1010, -1.35, 1500, 54, 2.5);
    briar(q, r, c, 1020, 1010, -1.8, 1500, 54, -2.5);
    briar(q, r, c, 40, 1040, -1.1, 420, 30, 3.4);
    briar(q, r, c, 960, 1040, -2.05, 420, 30, -3.4);
    ridge(q, r, c, 900, 16, 4.4, 10);
  },
  near(q, c, r) {
    briar(q, r, c, -26, 1010, -1.72, 760, 62, 1.3);
    briar(q, r, c, 1026, 1010, -1.42, 760, 62, -1.3);
    briar(q, r, c, -30, 120, 0.2, 420, 40, -3.2);
    briar(q, r, c, 1030, 90, 2.9, 420, 40, 3.4);
  },
  front(q, c, r) {
    // No farther in than where nobody has any business: these are in front of his warnings.
    briar(q, r, c, -34, 300, -1.02, 270, 40, 3);
    briar(q, r, c, 1034, 300, -2.12, 270, 40, -3);
  },
  close(q, c) {
    corner(q, c, 0, 0, 200, 220);
    corner(q, c, 1000, 0, -200, 220);
  },
};

/** The same corner, pulled apart. There was a bridge. */
const gorge: Place = {
  wrap: null,
  deep(q, c, r) {
    cliffs(q, c, r, [[400, 1.3]], 0);
  },
  far(q, c, r) {
    cliffs(q, c, r, [[300, 1.4]], 0);
    house(q, r, c, 214, 470, 50, 0);
  },
  mid(q, c, r) {
    cliffs(q, c, r, [[176, 1]], 0);
    for (const x of [196, 804]) {
      beam(q, r, c, x, 380, x, 480, 16);
      beam(q, r, c, x + (x < 500 ? -120 : 120), 470, x + (x < 500 ? 24 : -24), 470, 14);
    }
    flats(q, c, 836, 464, 50, 3, 1);
  },
  near: (q, c, r) => cliffs(q, c, r, [[92, 0.6]], 0),
  front: (q, c, r) => cliffs(q, c, r, [[36, 0.4]], 0),
  close(q, c) {
    corner(q, c, 0, 0, 170, 300);
    corner(q, c, 1000, 0, -170, 300);
  },
};

/** Two sides of a drop, each layer farther in than the one in front of it. */
function cliffs(q: Ctx, c: Tones, r: Rand, reaches: readonly (readonly [number, number])[], pale: number): void {
  reaches.forEach(([reach, rough], k) => {
    const tone = paler(c, pale * (1 - k / reaches.length));
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const pts: Pt[] = [[at(-60), -40]];
      const n = 13;
      for (let i = 0; i <= n; i++)
        pts.push([at(Math.max(30, reach + wander(i * 0.9 + reach + way * 3) * 74 * rough + (i % 2 ? 14 : -12))), -40 + (i / n) * 1120]);
      pts.push([at(-60), 1080]);
      const trace = () => cut(q, pts, 4, reach + way);
      card(q, trace, tone.body, 24);
      inside(q, trace, () => {
        // Strata.
        for (let y = 0; y < 1040; y += 34) {
          q.fillStyle = css((y / 34) % 3 < 1 ? tone.lit : tone.dim, 0.42);
          q.beginPath();
          for (let i = 0; i < 6; i++) gouge(q, at(r() * reach), y + r() * 20, way * 0.12, way * (50 + r() * 70), 3, 4);
          q.fill();
        }
      });
    }
  });
}

/** A sheet with a hole in it the shape of him. */
const holed =
  (fight: number, R: number, a: number, worn = 90): Paint =>
  (q, c, r) => {
    const [x, y] = [500, 440];
    const trace = () => {
      cut(q, box(-60, -60, 1120, 1160), 0, 1);
      him(q, x, y, R, fight, a);
    };
    card(q, trace, c.body, 26);
    inside(q, trace, () => marks(q, r, [0, 0, 1000, 1030], worn, c.lit, 0.3, (px, py) => Math.atan2(py - y, px - x), 40, 2));
    // The knife went over twice.
    q.strokeStyle = css(c.lit, 0.5);
    q.lineWidth = 2;
    q.beginPath();
    him(q, x, y, R + 13, fight, a);
    q.stroke();
  };

/** And the same again with nothing left in it: only him, and him, and him, all the way in. */
const nowhere: Place = {
  wrap: null,
  rock: { deep: 0.03, far: -0.026, mid: 0.018 },
  deep: holed(5, 236, 0.1),
  far(q, c, r) {
    holed(3, 380, 0)(q, c, r);
    net(q, { ...c, lit: c.body }, 216, 806, 40, 0.24);
  },
  mid: holed(2, 580, 0.12, 60),
  near: holed(0, 860, -0.05, 40),
  front: nothing,
  close(q, c) {
    corner(q, c, 0, 0, 170, 190);
    corner(q, c, 1000, 0, -170, 190);
  },
};

/** The third road: everything that was up there, on its way down with you. */
const tumbling: Place = {
  wrap: "y",
  drift: { deep: 6 },
  deep: HIGH,
  far(q, c, r) {
    const pale = paler(c, c.day ? 0 : 0.1);
    brokenPipe(q, r, pale, 170, 200, 70, 330, 0.5);
    frame(q, r, pale, 720, 170, 190, 0.5);
    greatBell(q, r, pale, 860, 460, 110, 0.7);
    frame(q, r, pale, 270, 640, 150, -0.34);
    brokenPipe(q, r, pale, 640, 720, 60, 290, -0.7);
    net(q, pale, 420, 420, 44, 0.6);
    for (let i = 0; i < 9; i++) shard(q, pale, r() * SIZE, r() * SIZE, 12 + r() * 16, r() * 6);
  },
  mid: clouds([-170, 300, 330, 110], [860, 640, 330, 120]),
  near: clouds([-230, 780, 310, 120], [930, 160, 300, 110]),
  front: WISPS,
  close: PUFFS,
};

export const PLACES = new Map<Theme, Place>([
  [THEMES.light, meadow],
  [THEMES.one, hall],
  [THEMES.up, climb],
  [THEMES.upB, steeples],
  [THEMES.upC, flies],
  [THEMES.two, loft],
  [THEMES.twoB, roofs],
  [THEMES.right, ruins],
  [THEMES.rightB, street],
  [THEMES.three, thicket],
  [THEMES.threeB, gorge],
  [THEMES.threeC, nowhere],
  [THEMES.down, tumbling],
  [THEMES.downB, tumbling],
  [THEMES.morning, tumbling],
]);
