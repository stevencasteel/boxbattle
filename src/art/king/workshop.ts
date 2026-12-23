import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { LODGED, TRY, picture, type Bench, type Oddment } from "@/game/king/workshop";
import { drawForm } from "./figure";
import { wander } from "@/engine/noise";
import { box, blob, cut, halo, ink } from "@/art/paper/ink";
import { king } from "./king";
import { disc, type Ctx } from "@/art/paper/pen";
import { seen, type View } from "@/art/paper/emblems";

/**
 * His cradles along the road, and him in one of them. All of it is a good way back: paler than anything you can
 * stand on, no bright line along the top of any of it, and behind everything that matters.
 */

type Pt = readonly [number, number];

/** What the light leaves of a colour, back there. */
interface Wood {
  body: RGB;
  dark: RGB;
  lit: RGB;
  gap: RGB;
}
const wood = (th: Theme): Wood => ({
  body: mix(mix(th.slab, th.haze, 0.4), [170, 126, 98], 0.3),
  dark: mix(th.slab, th.field, 0.72),
  lit: mix(th.haze, BONE, 0.42),
  gap: mix(th.field, th.wall, 0.6),
});
const TAPE: RGB = [226, 208, 168];
/** Hot enough to see by. */
const HOT: RGB = [255, 233, 196];

function card(ctx: Ctx, trace: () => void, color: RGB, gap: RGB, wear = 0.4): void {
  ctx.save();
  ctx.translate(5, 8);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / 0.24)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ctx.strokeStyle = css(gap);
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();
  ink(ctx, color, wear);
}

function lines(ctx: Ctx, color: RGB, w: number, ...paths: (readonly Pt[])[]): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const pts of paths) pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// --- the things he tries on --------------------------------------------------------------------------------------

const PAINT: Record<Oddment, RGB> = {
  picket: [120, 150, 158],
  pennant: [139, 88, 118],
  slate: [112, 118, 142],
  cone: [206, 196, 172],
  vane: [150, 128, 92],
};

/** One of them, lying along x from where it is held to its tip. */
export function oddment(ctx: Ctx, what: Oddment, gap: RGB, fade: RGB, k = 0): void {
  const c = mix(PAINT[what], fade, k);
  const dark = mix(c, INK, 0.4);
  const pale = mix(c, BONE, 0.45);
  const pts: Record<Oddment, readonly Pt[]> = {
    picket: [
      [-14, -15],
      [34, -14],
      [58, 1],
      [33, 15],
      [-13, 14],
    ],
    pennant: [
      [-6, -23],
      [60, -3],
      [-4, 22],
      [3, 1],
    ],
    slate: [
      [-8, -20],
      [22, -23],
      [50, 6],
      [18, 20],
      [-4, 16],
    ],
    cone: [
      [-6, -25],
      [56, 3],
      [-8, 24],
      [-1, 0],
    ],
    vane: [
      [-16, -4],
      [18, -5],
      [14, -20],
      [56, 0],
      [15, 19],
      [18, 5],
      [-15, 5],
      [-25, 14],
      [-20, 0],
      [-26, -13],
    ],
  };
  const trace = () => cut(ctx, pts[what], 1.3, what.length * 3, 14);
  card(ctx, trace, c, gap);
  ctx.save();
  ctx.beginPath();
  trace();
  ctx.clip();
  if (what === "picket")
    lines(
      ctx,
      dark,
      1.6,
      [
        [-12, -5],
        [44, -4],
      ],
      [
        [-10, 6],
        [40, 7],
      ]
    );
  if (what === "pennant")
    lines(
      ctx,
      pale,
      7,
      [
        [8, -26],
        [6, 26],
      ],
      [
        [30, -20],
        [28, 22],
      ]
    );
  if (what === "cone")
    lines(
      ctx,
      dark,
      1.3,
      ...[-14, -7, 0, 7, 14].map((y): Pt[] => [
        [-4, y],
        [30, y * 0.55],
      ])
    );
  if (what === "slate")
    lines(
      ctx,
      pale,
      1.4,
      [
        [2, -18],
        [12, 4],
        [6, 16],
      ],
      [
        [12, 4],
        [34, 2],
      ]
    );
  if (what === "vane")
    lines(ctx, pale, 2, [
      [-20, -1],
      [48, -1],
    ]);
  ctx.restore();
  if (what === "picket" || what === "slate") {
    disc(ctx, 2, 1, 2.6);
    ctx.fillStyle = css(dark);
    ctx.fill();
  }
}

// --- what there is at a bench -------------------------------------------------------------------------------------

const DECK = 70;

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
  ink(ctx, mix(w.lit, TAPE, 0.6), 0.2);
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
    ink(ctx, mix(w.lit, TAPE, 0.4), 0.3);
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

// --- him ----------------------------------------------------------------------------------------------------------

/** A strip of tape: what he picks things up with, having nothing else. */
function reach(ctx: Ctx, from: Pt, to: Pt, gap: RGB): void {
  const [mx, my] = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 14];
  for (const [c, w] of [
    [gap, 12],
    [TAPE, 8],
  ] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.quadraticCurveTo(mx, my, to[0], to[1]);
    ctx.stroke();
  }
}

/** The thing he is trying on: up off the plank, a look at it, and on. */
function trying(ctx: Ctx, g: Game, b: Bench, w: Wood): void {
  const { workshop: s, king: k } = g;
  const t = s.go;
  if (s.t < 0.05 || t > TRY.rip || (b.job === "keep" && t >= TRY.slap)) return;
  const pile: Pt = [b.x + b.way * 104, b.y + DECK - 16];
  const eye: Pt = [k.x + b.way * 112, k.y - 34];
  const on = s.fitted(b);
  const up = easeOut(clamp((t - 0.12) / (TRY.lift - 0.12)));
  const put = clamp((t - TRY.look) / (TRY.slap - TRY.look)) ** 2;
  const turning = Math.sin(clamp((t - TRY.lift) / 0.7) * TAU) * 0.5;
  const doubt = clamp((t - TRY.doubt) / (TRY.rip - TRY.doubt));
  const x = lerp(lerp(pile[0], eye[0], up), on.x, put);
  const y = lerp(lerp(pile[1], eye[1], up), on.y, put) + doubt * 5;
  const out = b.way > 0 ? -0.5 : Math.PI + 0.5;
  const a = lerp(-Math.PI / 2 + turning, out, put) + doubt * 0.7 * b.way;
  if (put < 1) reach(ctx, [k.x + b.way * k.r * 0.5, k.y + 8], [x, y], w.gap);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  oddment(ctx, s.holding, w.gap, w.body, 0);
  if (put === 1) {
    ctx.beginPath();
    cut(ctx, box(-4, -22, 11, 44), 1, 5, 8);
    ink(ctx, TAPE, 0.3);
  }
  ctx.restore();
}

function loose(ctx: Ctx, g: Game, w: Wood, v: View): void {
  const put = (what: Oddment, x: number, y: number, a: number, fade: number) => {
    if (!seen(v, x - 60, y - 60, 120, 120)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(0.8, 0.8);
    oddment(ctx, what, w.gap, w.body, fade);
    ctx.restore();
  };
  if (g.road?.side === 0) for (const q of LODGED) put(q.what, q.x, q.y, q.a, 0.45);
  for (const q of g.workshop.rejects) put(q.what, q.x, q.y, q.a, 0.25);
}

function sparks(ctx: Ctx, g: Game): void {
  const { sparks: all } = g.workshop;
  if (!all.length) return;
  ctx.lineCap = "round";
  // In three lots, by how much there is left of them.
  for (const [i, [from, w, a]] of (
    [
      [0.45, 3, 1],
      [0.2, 2.2, 0.85],
      [0, 1.4, 0.5],
    ] as const
  ).entries()) {
    const to = [9, 0.45, 0.2][i];
    ctx.strokeStyle = css(mix([222, 128, 104], HOT, a), a);
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const s of all) {
      if (s.life <= from || s.life > to) continue;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
    }
    ctx.stroke();
  }
}

/** Every cradle in the window, and him, at whatever he is at. */
export function workshop(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { workshop: s } = g;
  const w = wood(g.backdrop.theme);
  loose(ctx, g, w, v);
  s.benches.forEach((b, i) => {
    if (!seen(v, b.x - 260, b.y - 1000, 520, 1500)) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    furnish(ctx, g, b, i, w);
    ctx.restore();
  });
  king(ctx, g, alpha);
  const { bench } = s;
  if (bench && (bench.job === "try" || bench.job === "keep") && s.t > 0) trying(ctx, g, bench, w);
  sparks(ctx, g);
}

function furnish(ctx: Ctx, g: Game, b: Bench, i: number, w: Wood): void {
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

/** Light off the stone: on what is behind it, on what is in front of it, and on the side of you that is nearest. */
export function sparklight(ctx: Ctx, g: Game): void {
  const { workshop: s, player: p } = g;
  const { bench: b } = s;
  if (!b || s.heat < 0.03) return;
  const { x, y } = s.contact(b);
  const flicker = s.heat * (0.8 + 0.2 * Math.sin(g.time * 61));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  halo(ctx, x, y, 560, HOT, 0.2 * flicker);
  halo(ctx, x, y, 130, HOT, 0.6 * flicker);
  ctx.restore();
  const d = Math.hypot(x - p.x, y - p.y);
  const k = clamp(1.25 - d / 760) * flicker;
  if (p.dead || k < 0.03) return;
  const side = Math.sign(x - p.x) || 1;
  ctx.fillStyle = css(HOT, 0.85 * k);
  ctx.fillRect(p.x + side * 20 - (side > 0 ? 5 : 0), p.y - 20, 5, 40);
  ctx.fillRect(p.x - 20, p.y - 20, 40, 4);
}
