/**
 * THE HAND: a white paper glove as large as the room. Folded and not drawn round: every finger is three tubes with a flat
 * front and two sides, and each side takes the light for itself. There is nobody in it, and through the slit in the middle
 * something looks out all the same.
 */

import { gaze } from "./gaze";
import { bones, minus, seen, turned, unit, type Finger, type Joint, type V3 } from "./handBones";
import { BOARD, GLOVE, HOLE, type Stuff } from "./materials";
import { clockwise, through, type Knot } from "./outline";
import { crease, lookFrom, loose, puppet, puppetOutline, type Piece } from "./puppet";
import { rivet, splayed } from "./trim";
import { fillPoints, tracePoints } from "@/art/king/cutting";
import { tape } from "@/art/king/fastenings";
import { boil } from "@/art/paper/edges";
import { ink, inkOver, inkPattern } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { HandPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";

/** The light, in three dimensions: up, to the left, and on your side of the page. */
const SUN: V3 = unit([-0.62, -0.62, 0.48]);
/** How thick the palm of it is, from the middle. */
const DEEP = 24;
/** How far the red stands out from the end of a finger. */
const PINKED = 17;

/** The back of it, from the wrist round by the thumb. */
const PALM: Knot[] = [
  [-62, 146, 1],
  [-80, 84],
  [-108, 44],
  [-112, 0],
  [-106, -54],
  [-109, -98],
  [-82, -128],
  [-52, -122],
  [-25, -142],
  [4, -127],
  [32, -132],
  [58, -110],
  [84, -104],
  [109, -80],
  [112, -20],
  [98, 50],
  [66, 146, 1],
];
/** Where the slit is that it looks out of. Low, so that a fist doesn't cover it. */
const SLIT: Pt = [0, 56];

/** How a face of paper takes it, whichever way that is turned. */
function takes(s: Stuff, n: V3): RGB {
  const k = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
  return k > 0.35 ? mix(s.base, s.hi, Math.min(1, (k - 0.35) * 1.75)) : mix(s.base, s.lo, Math.min(0.95, (0.35 - k) * 1.05));
}

/** Along the outside of something that goes from one joint to the next. */
interface Tube {
  a: Joint;
  b: Joint;
  /** Which way it goes, seen flat; and then square to that. */
  d: Pt;
  n: Pt;
  long: number;
  way: V3;
}
function tubeOf(a: Joint, b: Joint): Tube {
  const [x, y] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
  const long = Math.hypot(x, y);
  const d: Pt = long > 0.5 ? [x / long, y / long] : [0, -1];
  return { a, b, d, n: [-d[1], d[0]], long, way: unit(minus(b.at, a.at)) };
}

/** Its outside: two sides, and round both of the ends. With `teeth`, the far end is pinked. */
function sleeve({ a, b, d, n, long }: Tube, seed: number, teeth = 0): Pt[] {
  const at = (o: Joint, k: number, r: number): Pt => {
    const [c, s] = [Math.cos(k) * r, Math.sin(k) * r];
    return [o.at[0] + d[0] * c + n[0] * s, o.at[1] + d[1] * c + n[1] * s];
  };
  const out: Pt[] = [];
  // Drawn wider at the joint than in between, as folded paper is.
  for (const u of [0.25, 0.5, 0.75]) {
    const r = lerp(a.r, b.r, u) - Math.sin(u * Math.PI) * 1.8 + wander(seed + u * 9) * 1.1;
    out.push([a.at[0] + d[0] * long * u - n[0] * r, a.at[1] + d[1] * long * u - n[1] * r]);
  }
  const ends = teeth ? 12 : 8;
  for (let i = 0; i <= ends; i++) {
    const k = -Math.PI / 2 + (i / ends) * Math.PI;
    // A little squarer than round.
    const box = 1 + 0.07 * Math.sin(k * 2) ** 2;
    out.push(at(b, k, b.r * box + (teeth && i % 2 ? teeth * (i > 1 && i < ends - 1 ? 1 : 0.55) : 0)));
  }
  for (const u of [0.75, 0.5, 0.25]) {
    const r = lerp(a.r, b.r, u) - Math.sin(u * Math.PI) * 1.8 + wander(seed + 30 + u * 9) * 1.1;
    out.push([a.at[0] + d[0] * long * u + n[0] * r, a.at[1] + d[1] * long * u + n[1] * r]);
  }
  for (let i = 0; i <= 8; i++) out.push(at(a, Math.PI / 2 + (i / 8) * Math.PI, a.r));
  return clockwise(out);
}

const pathOf = (pts: readonly Pt[]): Path2D => {
  const p = new Path2D();
  tracePoints(p, pts);
  return p;
};

/** One bone of one finger. `bent` is how far it is folded against the one before. */
function bone(ctx: Ctx, t: Tube, s: Stuff, o: { seed: number; tip: boolean; bent: number; back: boolean }): void {
  const { a, b, d, n, long, way } = t;
  const edge = mix(s.lo, INK, 0.55);
  const skin = pathOf(sleeve(t, o.seed));
  if (o.tip) redEnd(ctx, t, o.seed, skin);
  // Only where it is folded does it throw a line on the one it comes out of.
  ctx.save();
  ctx.strokeStyle = css(edge);
  ctx.lineWidth = 4;
  if (o.bent < 0.35) {
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(a.at[0] + n[0] * a.r * side, a.at[1] + n[1] * a.r * side);
      ctx.lineTo(b.at[0] + n[0] * b.r * side, b.at[1] + n[1] * b.r * side);
    }
    ctx.stroke();
    if (o.tip) {
      ctx.beginPath();
      ctx.arc(b.at[0], b.at[1], b.r, Math.atan2(d[1], d[0]) - 1.5, Math.atan2(d[1], d[0]) + 1.5);
      ctx.stroke();
    }
  } else ctx.stroke(skin);
  ctx.clip(skin);
  // The side nearest to you, and one on either side of that.
  const front = unit([-way[0] * way[2], -way[1] * way[2], 1 - way[2] * way[2]]);
  const strip = (from: number, to: number, normal: V3) => {
    const at = (j: Joint, k: number, on: number): Pt => [j.at[0] + n[0] * j.r * k + d[0] * on, j.at[1] + n[1] * j.r * k + d[1] * on];
    ctx.beginPath();
    for (const [x, y] of [at(a, from, -a.r - 4), at(b, from * 0.9, b.r + 4), at(b, to * 0.9, b.r + 4), at(a, to, -a.r - 4)])
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = css(takes(s, normal));
    ctx.fill();
  };
  const lean = (k: number): V3 => unit([front[0] * 0.55 + n[0] * k, front[1] * 0.55 + n[1] * k, front[2] * 0.55]);
  strip(-1.3, -0.3, lean(-1));
  strip(0.42, 1.3, lean(1));
  if (n[0] + n[1] > 0) inkOver(ctx, "shade", 0.22);
  strip(-0.32, 0.44, front);
  worn(ctx, skin);
  // And the end of it, cut to come to a blunt point.
  if (o.tip && long > 8) {
    const q = (k: number, on: number): Pt => [b.at[0] + n[0] * b.r * k + d[0] * on, b.at[1] + n[1] * b.r * k + d[1] * on];
    fillPoints(
      ctx,
      [q(-0.3, -2), q(0.42, -2), q(1, b.r * 1.2), q(-1, b.r * 1.2)],
      css(takes(s, unit([front[0] + d[0] * 0.9, front[1] + d[1] * 0.9, front[2]])))
    );
    crease(ctx, [q(-1, 5), q(-0.3, -2), q(0.42, -2), q(1, 5)], [0, 0], 0.16, 1.3);
  }
  // Shaded where it goes in under.
  if (o.bent >= 0.35) {
    fillPoints(
      ctx,
      [
        [a.at[0] + n[0] * 60, a.at[1] + n[1] * 60],
        [a.at[0] - n[0] * 60, a.at[1] - n[1] * 60],
        [a.at[0] - n[0] * 60 - d[0] * 60, a.at[1] - n[1] * 60 - d[1] * 60],
        [a.at[0] + n[0] * 60 - d[0] * 60, a.at[1] + n[1] * 60 - d[1] * 60],
      ],
      css(INK, 0.1)
    );
  }
  // The seam goes up one side of it.
  if (long > 16 && !o.back)
    stitched(
      ctx,
      [
        [a.at[0] + n[0] * a.r * 0.76, a.at[1] + n[1] * a.r * 0.76],
        [b.at[0] + n[0] * b.r * 0.74, b.at[1] + n[1] * b.r * 0.74],
      ],
      s
    );
  ctx.restore();
}

/** Round the very end of it, the seam is left on the outside, and cut into points. */
function redEnd(ctx: Ctx, t: Tube, seed: number, skin: Path2D): void {
  const { b, d, n } = t;
  ctx.save();
  // From the last joint on.
  const at = (u: number, v: number): Pt => [b.at[0] + d[0] * u + n[0] * v, b.at[1] + d[1] * u + n[1] * v];
  ctx.clip(pathOf([at(-3, -70), at(70, -70), at(70, 70), at(-3, 70)]));
  const teeth = pathOf(sleeve(t, seed, pinked(t)));
  ctx.fillStyle = css(RED);
  ctx.fill(teeth);
  ctx.clip(teeth);
  ctx.strokeStyle = css(mix(RED, BLOOD, 0.8));
  ctx.lineWidth = 7;
  ctx.stroke(skin);
  ctx.restore();
}

/** How far out the red stands on this one: less, when it is pointing at you. */
const pinked = (t: Tube): number => PINKED * (0.45 + 0.55 * Math.hypot(t.way[0], t.way[1]));

/** How unevenly the white went on: once over the whole of a piece, because there are a great many faces to it. */
function worn(ctx: Ctx, path: Path2D): void {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.2;
  ctx.fillStyle = inkPattern(ctx, "worn");
  ctx.fill(path);
  ctx.globalAlpha = a;
}

/** Small stitches in thread, with the light on the paper between them. */
function stitched(ctx: Ctx, pts: readonly Pt[], s: Stuff): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.setLineDash([5.5, 4.5]);
  ctx.lineCap = "butt";
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = css(mix(s.lo, INK, 0.35), 0.85);
  ctx.stroke();
  ctx.setLineDash([]);
}

function pieces(p: HandPose, time: number): { all: Piece[]; eye: Piece } {
  const s = p.side === "back" ? BOARD : GLOVE;
  const back = p.side === "back";
  const seed = boil(time) * 0.01;
  const fingers = bones(p);
  const parts: { z: number; q: Piece }[] = [];
  const still = new DOMMatrix();

  fingers.forEach((f, i) => {
    const flown = loose(p, still, i + 1, (i ? (i - 2.4) * 90 : -190) * (p.palm > 0.5 ? -1 : 1) * p.which, -170 + Math.abs(i - 2) * 30);
    let before: V3 | null = null;
    for (let j = 0; j < 3; j++) {
      const t = tubeOf(f[j], f[j + 1]);
      const tip = j === 2;
      const bent = before ? Math.acos(clamp(before[0] * t.way[0] + before[1] * t.way[1] + before[2] * t.way[2], -1, 1)) : 0;
      before = t.way;
      const n = i * 7 + j * 3 + seed;
      parts.push({
        z: (f[j].at[2] + f[j + 1].at[2]) / 2 + j * 0.5,
        q: { rim: pathOf(sleeve(t, n, tip ? pinked(t) : 0)), at: flown, paint: (ctx) => bone(ctx, t, s, { seed: n, tip, bent, back }) },
      });
    }
  });
  const palmAt = loose(p, still, 0, 0, 30);
  parts.push({ z: 0, q: palmPiece(p, s, palmAt, fingers) });
  // Whatever goes into it goes in behind the front of it.
  parts.push({ z: 900, q: cuffPiece(p, s, seed, loose(p, still, 7, 30, 160)) });
  parts.sort((a, b) => a.z - b.z);
  return { all: parts.map(({ q }) => q), eye: { rim: new Path2D(), at: palmAt, paint: (ctx) => slit(ctx, p, s, back) } };
}

/** Everything flat about it: the back or the palm, whichever is towards you, and how thick it is. */
function palmPiece(p: HandPose, s: Stuff, at: DOMMatrix, fingers: readonly Finger[]): Piece {
  const showing = Math.cos(clamp(p.palm) * Math.PI);
  const near = showing >= 0 ? DEEP : -DEEP;
  const flat = through(PALM, 1, 3, 12);
  const face = clockwise(flat.map(([x, y]) => flatten(seen(p, [x, y, near]))));
  const far = clockwise(flat.map(([x, y]) => flatten(seen(p, [x * 0.94, y * 0.97, -near]))));
  const rim = new Path2D();
  // Turned edge on, it is still as thick as it is.
  const walls: Pt[][] = [];
  const n = flat.length;
  for (let i = 0; i < n; i += 3) {
    const [q, r] = [flat[i], flat[(i + 3) % n]];
    walls.push(
      clockwise([
        flatten(seen(p, [q[0], q[1], near])),
        flatten(seen(p, [r[0], r[1], near])),
        flatten(seen(p, [r[0] * 0.94, r[1] * 0.97, -near])),
        flatten(seen(p, [q[0] * 0.94, q[1] * 0.97, -near])),
      ])
    );
  }
  tracePoints(rim, face);
  tracePoints(rim, far);
  for (const w of walls) tracePoints(rim, w);
  return {
    rim,
    at,
    paint: (ctx) => {
      ctx.fillStyle = css(mix(s.lo, s.base, 0.12));
      ctx.fill(rim);
      ctx.save();
      const path = pathOf(face);
      ctx.strokeStyle = css(mix(s.lo, INK, 0.5));
      ctx.lineWidth = 3;
      ctx.stroke(path);
      ctx.clip(path);
      if (Math.abs(showing) > 0.06) (showing > 0 ? knuckleSide : palmSide)(ctx, p, s, near);
      worn(ctx, path);
      ctx.restore();
      if (p.side === "back" && Math.abs(showing) > 0.3)
        for (const f of fingers.slice(1)) splayed(ctx, f[0].at[0], f[0].at[1] + 14, 10, [-0.7, -0.7], f[0].at[0] * 0.02);
    },
  };
}

const flatten = ([x, y]: V3): Pt => [x, y];

/** A face of it, given by its corners on the flat hand, and by which way it leans there. */
function plane(ctx: Ctx, p: HandPose, s: Stuff, z: number, pts: readonly Pt[], lean: V3, hatched = 0): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(...flat2(seen(p, [x, y, z])));
  ctx.closePath();
  const out = z > 0 ? 1 : -1;
  ctx.fillStyle = css(takes(s, turned(p, [lean[0], lean[1], lean[2] * out])));
  ctx.fill();
  if (hatched) inkOver(ctx, "shade", hatched);
}
const flat2 = ([x, y]: V3): [number, number] => [x, y];

const lineOn = (p: HandPose, z: number, pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => flatten(seen(p, [x, y, z])));

/** The gaps between the knuckles, and where the three seams on the back of a glove run to. */
const DARTS: readonly [Pt, Pt][] = [
  [
    [-52, -118],
    [-26, 14],
  ],
  [
    [4, -124],
    [2, 6],
  ],
  [
    [59, -108],
    [30, 16],
  ],
];

function knuckleSide(ctx: Ctx, p: HandPose, s: Stuff, z: number): void {
  // Four long planes, like the ribs of a fan, one to each finger.
  const top: Pt[] = [[-140, -140], DARTS[0][0], DARTS[1][0], DARTS[2][0], [140, -110]];
  const foot: Pt[] = [[-70, 140], DARTS[0][1], DARTS[1][1], DARTS[2][1], [80, 140]];
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-160, -200],
      [160, -200],
      [160, 160],
      [-160, 160],
    ],
    [0, 0.25, 1]
  );
  for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [top[i], top[i + 1], foot[i + 1], foot[i]];
    const m: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60];
    const low: Pt = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    plane(ctx, p, s, z, [[a[0], a[1] - 60], m, low, d], [-0.62, -0.15, 1]);
    plane(ctx, p, s, z, [m, [b[0], b[1] - 60], c, low], [0.55, 0, 1], i > 1 ? 0.2 : 0);
  }
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-120, 40],
      [-26, 14],
      [2, 6],
      [30, 16],
      [130, 30],
      [90, 140],
      [-90, 140],
    ],
    [0, 0.45, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [2, 6],
      [30, 16],
      [130, 30],
      [90, 140],
      [20, 140],
    ],
    [0.5, 0.4, 1],
    0.22
  );
  for (const [a, b] of DARTS) {
    const line = lineOn(p, z, [a, b]);
    crease(ctx, line, [-0.7, -0.7], 0.5, 3.4);
    stitched(
      ctx,
      lineOn(p, z, [
        [a[0] + 7, a[1]],
        [b[0] + 5, b[1] - 6],
      ]),
      s
    );
  }
  if (p.side === "back") {
    strapped(ctx, p, z);
    return;
  }
  // A fold over each knuckle, and in a fist they come up to a point.
  [
    [-80, -100],
    [-25, -113],
    [32, -103],
    [83, -78],
  ].forEach(([x, y], i) => knuckle(ctx, p, s, z, x, y, clamp(p.fingers[i + 1])));
}

function knuckle(ctx: Ctx, p: HandPose, s: Stuff, z: number, x: number, y: number, c: number): void {
  const [w, h] = [21, 17 + 9 * c];
  const top: V3 = [x, y - 2, z + 6 + 26 * c];
  const rim: Pt[] = [
    [x - w, y],
    [x, y - h],
    [x + w, y],
    [x, y + h],
  ];
  const hot = clamp((c - 0.55) / 0.35);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % 4];
    const lean: V3 = [
      [-1, -1, 0.8],
      [1, -1, 0.8],
      [1, 1, 0.8],
      [-1, 1, 0.8],
    ][i] as unknown as V3;
    ctx.beginPath();
    ctx.lineTo(...flat2(seen(p, [a[0], a[1], z])));
    ctx.lineTo(...flat2(seen(p, [b[0], b[1], z])));
    ctx.lineTo(...flat2(seen(p, top)));
    ctx.closePath();
    const paper = takes(s, turned(p, lean));
    ink(ctx, mix(paper, mix(RED, BLOOD, [0, 0.25, 0.75, 0.45][i]), hot), 0.2);
  });
}

function palmSide(ctx: Ctx, p: HandPose, s: Stuff, z: number): void {
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-160, -200],
      [160, -200],
      [160, 160],
      [-160, 160],
    ],
    [0, 0, 1]
  );
  // The pads under the fingers, the ball of the thumb, and the heel.
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-140, -200],
      [140, -200],
      [130, -40],
      [40, -62],
      [-40, -74],
      [-130, -56],
    ],
    [0, 0.55, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [20, -66],
      [60, -200],
      [150, -200],
      [130, -40],
      [40, -62],
    ],
    [0.55, 0.3, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-130, -56],
      [-58, -40],
      [-26, 20],
      [-20, 130],
      [-130, 130],
    ],
    [-0.65, -0.25, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-90, 20],
      [-26, 20],
      [-20, 130],
      [-90, 130],
    ],
    [0.1, 0.4, 1],
    0.16
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [130, -40],
      [40, -30],
      [26, 40],
      [30, 130],
      [130, 130],
    ],
    [0.55, 0.15, 1],
    0.2
  );
  for (const line of [
    [
      [-112, -50],
      [-62, -44],
      [-34, -4],
      [-24, 60],
      [-30, 104],
    ],
    [
      [-100, -58],
      [-40, -46],
      [20, -26],
      [66, 10],
    ],
    [
      [-34, -92],
      [0, -76],
      [50, -64],
      [108, -52],
    ],
  ] as Pt[][])
    crease(ctx, lineOn(p, z, line), [-0.7, -0.7], 0.42, 3);
  if (p.side === "back") {
    strapped(ctx, p, z);
    return;
  }
  // It is sewn up all round the edge.
  stitched(
    ctx,
    lineOn(
      p,
      z,
      through(PALM, 0, 0, 14).map(([x, y]): Pt => [x * 0.9, y * 0.92 - 2])
    ),
    s
  );
}

/** From behind: what it was stuck together with. */
function strapped(ctx: Ctx, p: HandPose, z: number): void {
  const [x, y] = seen(p, [0, -30, z]);
  const wide = Math.abs(Math.cos(p.palm * Math.PI));
  if (wide < 0.4) return;
  tape(ctx, x, y, -0.5, 190 * wide, 24, 3);
  tape(ctx, x, y - 8, 0.62, 180 * wide, 24, 8);
}

/** Turned back on itself, wide, and open at the bottom, with nothing coming out of it. */
function cuffPiece(p: HandPose, s: Stuff, seed: number, at: DOMMatrix): Piece {
  const [top, foot, w1, w2] = [96, 196, 92, 104];
  const wave = (i: number) => wander(i * 1.9 + seed + 4) * 2;
  const rows = 9;
  const outer: Pt[] = [];
  for (let i = 0; i <= rows; i++) {
    const u = (i / rows) * 2 - 1;
    outer.push([u * w1, top + 22 + (1 - u * u) * 14 + wave(i)]);
  }
  for (let i = rows; i >= 0; i--) {
    const u = (i / rows) * 2 - 1;
    outer.push([u * w2, foot + (1 - u * u) * 20 + wave(i + 20)]);
  }
  const mouth = Array.from(
    { length: 24 },
    (_, i): Pt => [Math.cos((i / 24) * Math.PI * 2) * w2 * 0.97, foot + 1 + Math.sin((i / 24) * Math.PI * 2) * 18]
  );
  const rim = new Path2D();
  tracePoints(rim, clockwise([...outer]));
  tracePoints(rim, clockwise(mouth));
  return {
    rim,
    at,
    paint: (ctx) => {
      ctx.fillStyle = css(mix(s.lo, INK, 0.45));
      ctx.save();
      ctx.translate(3, 5);
      ctx.fill(rim);
      ctx.restore();
      const front = pathOf(clockwise([...outer]));
      ctx.save();
      ctx.clip(front);
      // Round it: pleated, so that each face takes the light a little less than the one before.
      const n = 8;
      for (let i = 0; i < n; i++) {
        const [u, v] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
        const a = ((u + v) / 2) * 1.35 + (i % 2 ? 0.3 : -0.3);
        ctx.beginPath();
        for (const [x, y] of [
          [u * w1, top],
          [v * w1, top],
          [v * w2, foot + 30],
          [u * w2, foot + 30],
        ] as Pt[])
          ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fillStyle = css(takes(s, unit([Math.sin(a), -0.1, Math.cos(a)])));
        ctx.fill();
        if (i > 5) inkOver(ctx, "shade", 0.25);
      }
      worn(ctx, front);
      // The fold along the top of it, and its hem.
      ctx.lineJoin = "round";
      ctx.strokeStyle = css(BONE, 0.9);
      ctx.lineWidth = 7;
      ctx.beginPath();
      outer.slice(0, rows + 1).forEach(([x, y]) => ctx.lineTo(x, y + 2));
      ctx.stroke();
      stitched(
        ctx,
        outer.slice(rows + 1).map(([x, y]): Pt => [x, y - 11]),
        s
      );
      ctx.restore();
      ctx.strokeStyle = css(mix(s.lo, INK, 0.5));
      ctx.lineWidth = 2.6;
      ctx.stroke(front);
      if (p.side === "back") {
        tape(ctx, 0, 172, 0.03, 120, 22, 5);
        return;
      }
      // One button. It has never been undone.
      rivet(ctx, 62, 170, 11, GLOVE, [-0.7, -0.7]);
      ctx.fillStyle = css(INK, 0.7);
      for (const [x, y] of [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ])
        ctx.fillRect(61 + x, 169 + y, 2.2, 2.2);
    },
  };
}

/** Cut in the paper, back and front, and held a little open. */
function slit(ctx: Ctx, p: HandPose, s: Stuff, back: boolean): void {
  const showing = Math.cos(clamp(p.palm) * Math.PI);
  const wide = Math.abs(showing);
  if (wide < 0.22) return;
  const [x, y] = seen(p, [SLIT[0], SLIT[1], showing > 0 ? DEEP : -DEEP]);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(wide, 1);
  const open = p.hurt < 0.45 ? clamp(p.open, 0, 1.2) : 0;
  const [w, h] = [50, 4 + 24 * open];
  const almond = (k: number, dy = 0): Pt[] =>
    through(
      [
        [-w * k, 2 + dy, 1],
        [-w * 0.45 * k, -h * 0.86 * k + dy],
        [w * 0.3 * k, -h * k + dy],
        [w * k, -3 + dy, 1],
        [w * 0.4 * k, h * 0.82 * k + dy],
        [-w * 0.4 * k, h * 0.9 * k + dy],
      ],
      0.5,
      2,
      6
    );
  // The paper round it is lifted, above and below.
  fillPoints(ctx, almond(1.34), css(mix(s.lo, s.base, 0.35)));
  fillPoints(ctx, almond(1.28, -3), css(mix(s.hi, BONE, 0.3)));
  fillPoints(ctx, almond(1), css(HOLE));
  if (open > 0.08) {
    ctx.save();
    ctx.clip(pathOf(almond(0.97)));
    const [lx, ly] = lookFrom(p);
    const r = 25;
    gaze(ctx, { ...p, open: 1.1 }, lx * 11, ly * 3 + 1, r, [lx, ly], {
      skin: { ...s, lo: HOLE, base: HOLE },
      lid: 0,
      slant: 0,
      pupil: back ? 0.42 : 0.5,
    });
    ctx.restore();
  }
  crease(ctx, almond(1), [-0.6, -0.6], 0.5, 2);
  ctx.restore();
}

export function hand(ctx: Ctx, p: HandPose, time: number, th: Theme): void {
  // Which hand it is says which way round it goes.
  const one = { ...p, face: 1 };
  const { all, eye } = pieces(one, time);
  puppet(ctx, one, th, all, [eye]);
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function handOutline(ctx: Ctx, p: HandPose, th: Theme): void {
  const one = { ...p, face: 1 };
  puppetOutline(ctx, one, th, pieces(one, 0).all, 420 + 500 * p.gone);
}
