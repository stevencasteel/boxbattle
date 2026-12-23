/**
 * What stands in his workshops: a plank on ropes, a pot, a ladder, a grindstone, a portrait. All of it is a good way back:
 * paler than anything you can stand on, no bright line along the top of any of it, and behind everything that matters.
 */

import { drawForm } from "./figure";
import { HOT, PALE_TAPE, card, lines, oddment, type Wood } from "./oddments";
import { blob, box, cut } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { easeOut, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Game } from "@/game/game";
import { picture, type Bench, type Oddment } from "@/game/king/workshop";
import { css, mix } from "@/game/palette";

/** How far the plank he stands on is below the middle of him. */
export const DECK = 70;

/** A plank on two ropes, that come together on a hook. It hangs from something a long way up. */
function cradle(ctx: Ctx, w: Wood, b: Bench, time: number): void {
  const [x0, x1] = b.way > 0 ? [-92, 160] : [-160, 92];
  const mid = (x0 + x1) / 2;
  const sway = Math.sin(time * 0.7 + b.x) * 2;
  lines(
    ctx,
    w.dark,
    3,
    [
      [x0 + 8, DECK],
      [mid + sway, -190],
      [x1 - 8, DECK],
    ],
    [
      [mid + sway, -190],
      [mid + sway, -1000],
    ]
  );
  card(ctx, () => blob(ctx, mid + sway, -190, 9, 1, 3), w.body, w.gap);
  card(ctx, () => cut(ctx, box(x0, DECK, x1 - x0, 15), 1.8, b.x), w.body, w.gap);
  lines(ctx, w.lit, 1.6, [
    [x0 + 3, DECK + 2.5],
    [x1 - 4, DECK + 2],
  ]);
}

function pot(ctx: Ctx, w: Wood, x: number): void {
  lines(ctx, w.body, 4, [
    [x + 3, DECK - 22],
    [x + 13, DECK - 50],
  ]);
  card(
    ctx,
    () =>
      cut(
        ctx,
        [
          [x - 14, DECK - 26],
          [x + 14, DECK - 27],
          [x + 11, DECK],
          [x - 12, DECK],
        ],
        1.2,
        5,
        12
      ),
    w.body,
    w.gap
  );
  // It has been used a good deal.
  ctx.beginPath();
  cut(
    ctx,
    [
      [x - 15, DECK - 29],
      [x + 15, DECK - 30],
      [x + 15, DECK - 23],
      [x + 9, DECK - 11],
      [x + 6, DECK - 23],
      [x - 3, DECK - 17],
      [x - 15, DECK - 22],
    ],
    1,
    8,
    10
  );
  ink(ctx, mix(w.lit, PALE_TAPE, 0.6), 0.2);
}

/** What he hasn't tried yet. */
function pile(ctx: Ctx, w: Wood, x: number, way: number, left: readonly Oddment[]): void {
  left.forEach((what, i) => {
    ctx.save();
    ctx.translate(x + (i - 1) * 13 * way, DECK - 8 - (i % 2) * 6);
    ctx.rotate(-Math.PI / 2 + (i - 1) * 0.62);
    ctx.scale(0.72, 0.72);
    oddment(ctx, what, w.gap, w.body, 0.35);
    ctx.restore();
  });
}

const RUNGS: readonly Oddment[] = ["cone", "vane", "slate", "pennant", "picket"];

/** The ones he didn't like, and couldn't quite throw away. */
function ladder(ctx: Ctx, w: Wood, x: number, n: number): void {
  const [top, lean] = [-128, 16];
  const at = (t: number) => x + lean * (t - 0.5);
  for (const d of [-19, 19])
    card(
      ctx,
      () =>
        cut(
          ctx,
          [
            [at(0) + d - 3, top],
            [at(0) + d + 3, top],
            [at(1) + d + 4, DECK],
            [at(1) + d - 4, DECK],
          ],
          1,
          d,
          30
        ),
      w.body,
      w.gap
    );
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    lines(ctx, w.body, 5, [
      [at(t) - 20, lerp(top, DECK, t)],
      [at(t) + 20, lerp(top, DECK, t) + 1],
    ]);
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / 6;
    ctx.save();
    ctx.translate(at(t) + wander(i * 5) * 8, lerp(top, DECK, t) + 3);
    ctx.rotate(Math.PI / 2 + wander(i * 3.3 + 2) * 0.7);
    ctx.scale(0.62, 0.62);
    oddment(ctx, RUNGS[i % RUNGS.length], w.gap, w.body, 0.4);
    ctx.restore();
  }
}

const STONE = 40;

/** Where the middle of the stone is from the middle of him. */
const hub = (b: Bench): Pt => [b.way * 116, 20];

/** A round stone on a frame, and a board to work with your foot. */
function treadle(ctx: Ctx, w: Wood, b: Bench, turn: number, hot: number): void {
  const [x, y] = hub(b);
  const kick = Math.sin(turn);
  lines(ctx, w.dark, 4, [
    [x + Math.cos(turn) * 12, y + Math.sin(turn) * 12],
    [x - b.way * 34, DECK - 7 + kick * 5],
  ]);
  lines(ctx, w.body, 6, [
    [x - b.way * 62, DECK - 9 + kick * 8],
    [x - b.way * 8, DECK - 5],
  ]);
  for (const s of [-1, 1])
    card(
      ctx,
      () =>
        cut(
          ctx,
          [
            [x - 5, y],
            [x + 5, y],
            [x + s * 30 + 6, DECK],
            [x + s * 30 - 6, DECK],
          ],
          1,
          s + 4,
          24
        ),
      w.body,
      w.gap
    );
  card(ctx, () => blob(ctx, x, y, STONE, 1.6, 6), mix(w.body, w.lit, 0.35), w.gap, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  // Worn in rings, with a chip out of it so that you can see it go.
  for (const r of [STONE - 5, STONE - 13]) {
    disc(ctx, 0, 0, r);
    ctx.strokeStyle = css(w.dark, 0.55);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  lines(
    ctx,
    w.dark,
    2.4,
    [
      [STONE - 9, -3],
      [STONE - 1, 0],
      [STONE - 10, 4],
    ],
    [
      [-14, 0],
      [14, 0],
    ],
    [
      [0, -14],
      [0, 14],
    ]
  );
  disc(ctx, 0, 0, 6);
  ctx.fillStyle = css(w.dark);
  ctx.fill();
  ctx.restore();
  if (hot > 0.02) {
    disc(ctx, x, y, STONE - 1);
    ctx.strokeStyle = css(HOT, 0.75 * hot);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/** For the filings, and for whatever used to be on him. */
function bucket(ctx: Ctx, w: Wood, x: number, tin: number): void {
  for (let i = 0; i < tin; i++) {
    ctx.save();
    ctx.translate(x - 9 + i * 8, DECK - 30);
    ctx.rotate(wander(i * 3.7) * 0.9 - 1.5);
    card(
      ctx,
      () =>
        cut(
          ctx,
          [
            [0, -5],
            [30, -7],
            [34, 2],
            [2, 5],
          ],
          1.4,
          i,
          10
        ),
      [150, 156, 172],
      w.gap
    );
    ctx.restore();
  }
  lines(ctx, w.dark, 2.4, [
    [x - 17, DECK - 33],
    [x - 9, DECK - 50],
    [x + 9, DECK - 50],
    [x + 17, DECK - 33],
  ]);
  card(
    ctx,
    () =>
      cut(
        ctx,
        [
          [x - 19, DECK - 35],
          [x + 19, DECK - 34],
          [x + 13, DECK],
          [x - 14, DECK],
        ],
        1.2,
        7,
        14
      ),
    w.body,
    w.gap
  );
  lines(ctx, w.lit, 1.6, [
    [x - 18, DECK - 33],
    [x + 18, DECK - 32],
  ]);
}

/** Himself, at five, in a frame. In one piece, or in two. */
function portrait(ctx: Ctx, g: Game, w: Wood, b: Bench, parted: number): void {
  const p = picture(b);
  const [x, y] = [p.x - b.x, p.y - b.y];
  const [hw, hh] = [40, 52];
  // The cut goes across it, and up towards him.
  const slope = 26 * b.way;
  const half = (upper: boolean | null) => {
    const e = easeOut(parted);
    ctx.save();
    if (parted) {
      const d = upper ? parted * parted : 0;
      ctx.translate(x + (upper ? b.way * (20 * e + 46 * d) : 0), y + (upper ? 10 * e + 620 * d : 0));
      ctx.rotate(upper ? b.way * (0.12 * e + 1.7 * d) : 0);
    } else ctx.translate(x, y);
    const frame = (g: number): Pt[] =>
      upper === null
        ? box(-hw - g, -hh - g, (hw + g) * 2, (hh + g) * 2)
        : upper
          ? [
              [-hw - g, -hh - g],
              [hw + g, -hh - g],
              [hw + g, -slope * ((hw + g) / hw) - 1],
              [-hw - g, slope * ((hw + g) / hw) - 1],
            ]
          : [
              [-hw - g, slope * ((hw + g) / hw)],
              [hw + g, -slope * ((hw + g) / hw)],
              [hw + g, hh + g],
              [-hw - g, hh + g],
            ];
    card(ctx, () => cut(ctx, frame(7), 1, 3, 20), w.body, w.gap);
    ctx.beginPath();
    cut(ctx, frame(0), 0.8, 4, 20);
    ink(ctx, mix(w.lit, PALE_TAPE, 0.4), 0.3);
    ctx.clip();
    drawForm(ctx, 0, { x: 0, y: 8, r: 25, time: g.time, gone: 0, clear: w.lit });
    ctx.restore();
  };
  lines(ctx, w.body, 5, [
    [x - 30, DECK],
    [x, y - 40],
    [x + 30, DECK],
  ]);
  if (!parted) half(null);
  else {
    half(false);
    half(true);
  }
}

/** Down which whatever comes off the last of the stones is sent. */
function chute(ctx: Ctx, w: Wood): void {
  card(
    ctx,
    () =>
      cut(
        ctx,
        [
          [-128, 60],
          [-104, 60],
          [-128, 366],
          [-152, 404],
          [-172, 396],
          [-150, 356],
        ],
        2,
        3,
        40
      ),
    w.body,
    w.gap
  );
  lines(ctx, w.dark, 4, [
    [-122, 74],
    [-143, 362],
    [-160, 394],
  ]);
}

/** Everything in the `i`th of them, from the back. */
export function furnish(ctx: Ctx, g: Game, b: Bench, i: number, w: Wood): void {
  const { workshop: s } = g;
  const here = i === s.at;
  if (b.job === "fling") chute(ctx, w);
  cradle(ctx, w, b, g.time);
  if (b.job === "try" || b.job === "keep") {
    if (b.ladder) ladder(ctx, w, -b.way * 70, b.ladder);
    pile(ctx, w, b.way * 106, b.way, RUNGS.slice(i % 3, (i % 3) + (i >= s.at ? 3 : 2)));
    pot(ctx, w, b.way * 66);
  } else if (b.job === "test") portrait(ctx, g, w, b, s.far > i ? 1 : s.parted);
  else {
    treadle(ctx, w, b, here ? s.turn : i, here ? s.heat : 0);
    bucket(ctx, w, -b.way * 68, i < 2 ? i + 1 : 3);
  }
}
