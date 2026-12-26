import { punch, punchOutline } from "@/art/inside/bosses/punch";
import { blob, box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { PunchPose } from "@/game/inside/bosses/poses";
import type { Leaf } from "@/game/inside/room";
import { on, other } from "@/game/inside/side";
import type { Bitten } from "@/game/inside/things/bitten";
import type { Chase } from "@/game/inside/things/chase";
import { STEP, type Faraway } from "@/game/inside/things/faraway";
import type { Daylight } from "@/game/inside/things/daylight";
import { OVER, type Flap } from "@/game/inside/things/flap";
import type { Parade } from "@/game/inside/things/parade";
import type { Ripsaw } from "@/game/inside/things/ripsaw";
import type { Torn } from "@/game/inside/things/torn";
import { BLOOD, BONE, INK, RED, css, mix, type Theme } from "@/game/palette";
import { card } from "../card";
import { cutline } from "../cutline";
import { draws, type Look } from "./draws";

/** What moves in the caves: card, a saw, and somebody eating both. */

/** The same as the rest of the card in the room, wherever it is just now, and behind all of that. */
function sheets(ctx: Ctx, th: Theme, leaves: readonly Leaf[], side: Look["side"]): void {
  const [xs, x1, ys, y1] = [
    Math.min(...leaves.map((s) => s.x)),
    Math.max(...leaves.map((s) => s.x + s.w)),
    Math.min(...leaves.map((s) => s.y)),
    Math.max(...leaves.map((s) => s.y + s.h)),
  ];
  const v = { x0: xs - 50, y0: ys - 50, x1: x1 + 50, y1: y1 + 50 };
  card(
    ctx,
    th,
    leaves.map((s) => ({ ...s, bare: undefined })),
    side,
    v
  );
}

draws<Parade>("parade", (p, { ctx, th, side }) => sheets(ctx, th, p.leaves, side));

/** On a pin through the middle of it. As it goes over it is only its own edge, and for a moment before that it can't keep still. */
draws<Flap>("flap", (f, { ctx, th, time, side }) => {
  const [leaf] = f.leaves;
  const { wall, near } = f;
  const u = Math.min(1, f.since / OVER);
  const turn = Math.abs(Math.cos(u * Math.PI));
  const from = u < 0.5 ? other(f.to) : f.to;
  const [cx, cy] = [leaf.x + leaf.w / 2, leaf.y + leaf.h / 2];
  ctx.save();
  // The pin it turns on, right through the page.
  const pins = wall
    ? ([
        [cx, leaf.y + 9],
        [cx, leaf.y + leaf.h - 9],
      ] as const)
    : ([
        [leaf.x - 7, cy],
        [leaf.x + leaf.w + 7, cy],
      ] as const);
  ctx.translate(cx, cy);
  if (near > 0) ctx.rotate(Math.sin(time * 46) * (wall ? 0.012 : 0.022) * near);
  ctx.scale(wall ? Math.max(0.16, turn) : 1, wall ? 1 : 0.35 + 0.65 * turn);
  ctx.translate(-cx, -cy - (wall ? 0 : (1 - turn) * 6));
  sheets(ctx, th, [{ ...leaf, side: from }], side);
  ctx.restore();
  for (const [x, y] of pins) {
    disc(ctx, x + 2, y + 4, 6);
    ctx.fillStyle = "rgb(0 0 0 / 0.35)";
    ctx.fill();
    disc(ctx, x, y, 6);
    ink(ctx, mix(BONE, th.wall, 0.25), 0.3);
    disc(ctx, x - 1.5, y - 1.5, 2);
    ctx.fillStyle = css(BONE);
    ctx.fill();
  }
});

/** Him, that much smaller, about where he has his feet. */
function small(ctx: Ctx, him: PunchPose, size: number, time: number, th: Theme): void {
  ctx.save();
  ctx.translate(him.x, him.y);
  ctx.scale(size, size);
  punch(ctx, { ...him, x: 0, y: 0 }, time, th);
  ctx.restore();
}

/** A long way in, so there is a good deal of dust between you. */
draws<Faraway>("faraway", (f, { ctx, th, time }) => {
  const { size, hops } = f.plan;
  const wide = STEP * size;
  ctx.save();
  ctx.globalAlpha = 0.74;
  const body = mix(th.slab, th.haze, 0.45);
  for (let i = -1; i < hops + 2; i++) {
    const { x, y } = f.at(i);
    const gone = i >= 0 && i < f.had;
    const strip = () => cut(ctx, box(x - wide / 2, y, wide + 1, 46 * size + 18), 1.2, i + 9);
    ctx.save();
    ctx.beginPath();
    strip();
    ctx.clip();
    ctx.beginPath();
    strip();
    if (gone) blob(ctx, x, y + 4, wide * 0.36, 1.5, i + 3);
    ctx.fillStyle = css(body);
    ctx.fill("evenodd");
    ctx.restore();
    ctx.fillStyle = css(mix(th.edge, th.haze, 0.35));
    const half = wide * 0.36;
    if (gone) {
      ctx.fillRect(x - wide / 2, y, wide / 2 - half, 4);
      ctx.fillRect(x + half, y, wide / 2 - half, 4);
    } else ctx.fillRect(x - wide / 2, y, wide, 4);
  }
  small(ctx, f.him, size, time, th);
  ctx.restore();
});

draws<Bitten>("bitten", (b, { ctx, th, time, side }) => {
  const { walls, w, y, holes, high } = b.plan;
  walls.forEach((x, i) => {
    if (!b.open(i, side)) return;
    // Bitten and not cut: round at the corners, and pale where the inside of the card shows.
    const [a, c] = [y + holes[i], y + holes[i] + high];
    ctx.fillStyle = css(mix(th.slab, BONE, 0.7));
    ctx.beginPath();
    for (const [top, way] of [
      [a, 1],
      [c, -1],
    ] as const) {
      const n = 4;
      ctx.moveTo(x, top - way);
      for (let k = 0; k <= n; k++) {
        ctx.lineTo(x + (k * w) / n, top + way * 3);
        if (k < n) ctx.lineTo(x + ((k + 0.5) * w) / n, top + way * 11);
      }
      ctx.lineTo(x + w, top - way);
      ctx.closePath();
    }
    ctx.fill();
  });
  if (b.him.gone >= 1) return;
  if (on(b.him.side, side)) punch(ctx, b.him, time, th);
  else punchOutline(ctx, b.him, th);
});

draws<Chase>("chase", (c, { ctx, th, time, side }) => {
  if (c.him.gone >= 1) return;
  if (on(c.him.side, side)) punch(ctx, c.him, time, th);
  else punchOutline(ctx, c.him, th);
});

const POINTS = 22;

draws<Ripsaw>("ripsaw", (r, { ctx, th, alpha, here, side }) => {
  const { x0, x1, y, w, hung, stays } = r.plan;
  // The strings, and then whatever is on them.
  r.leaves.forEach((s, i) => {
    if (r.cut[i] < stays + 0.6) return;
    ctx.strokeStyle = css(mix(BONE, th.wall, 0.3), 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const x of [s.x + 12, s.x + w - 12]) {
      ctx.moveTo(x, hung - 90);
      ctx.lineTo(x, r.at[i] + 2);
    }
    ctx.stroke();
  });
  sheets(
    ctx,
    th,
    r.leaves.map((s, i) => ({ ...s, y: r.at[i] })),
    side
  );
  // The slot that it runs in.
  ctx.strokeStyle = css(mix(th.wall, [0, 0, 0], 0.35), 0.42);
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  const size = r.r * (1 + r.kick * 0.05);
  const teeth = () => {
    for (let i = 0; i < POINTS; i++) {
      // They all lean the way that it is going round.
      const a = (i / POINTS) * TAU;
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.lineTo(Math.cos(a - r.way * 0.16) * (size - 17), Math.sin(a - r.way * 0.16) * (size - 17));
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(lerp(r.px, r.x, alpha), lerp(r.py, r.y, alpha));
  if (here) {
    ctx.save();
    ctx.translate(9, 14);
    ctx.rotate(r.a);
    ctx.beginPath();
    teeth();
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
  }
  ctx.rotate(r.a);
  if (!here) {
    cutline(ctx, teeth, th, RED, 0.75);
    cutline(ctx, (c) => disc(c, 0, 0, size * 0.34), th, RED, 0.4);
  } else {
    ctx.beginPath();
    teeth();
    ink(ctx, mix(RED, BONE, Math.max(0, r.kick * 2 - 1.4)), 0.4);
    disc(ctx, 0, 0, size - 26);
    ink(ctx, mix(BLOOD, INK, 0.12), 0.4);
    // Holes in it, so that you can see how quickly it goes.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      disc(ctx, Math.cos(a) * size * 0.45, Math.sin(a) * size * 0.45, size * 0.11);
      ctx.fillStyle = css(mix(BLOOD, INK, 0.75));
      ctx.fill();
    }
    disc(ctx, 0, 0, size * 0.17);
    ink(ctx, BONE, 0.2);
  }
  ctx.restore();
});

/** Through a doorway, and along the floor from it, wider as it comes. */
draws<Daylight>("daylight", ({ x, y, way, high }, { ctx, th, side }) => {
  const dim = side === "back" ? 0.6 : 1;
  const [a, b] = [y - high / 2, y + high / 2];
  const g = ctx.createLinearGradient(x, 0, x + way * 380, 0);
  const lit = mix(th.haze, BONE, 0.5);
  g.addColorStop(0, css(lit, 0.62 * dim));
  g.addColorStop(0.35, css(lit, 0.24 * dim));
  g.addColorStop(1, css(lit, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, a);
  ctx.lineTo(x + way * 380, a + high * 0.42);
  ctx.lineTo(x + way * 380, b + 30);
  ctx.lineTo(x, b);
  ctx.fill();
  halo(ctx, x, y, high * 0.9 + 60, mix(th.haze, BONE, 0.7), 0.7 * dim);
});

/** Nobody could get through it. But there is something to get through to. */
draws<Torn>("torn", ({ at: { x, y, w } }, { ctx, th, here }) => {
  if (!here) return;
  const rag = (out: number) => {
    ctx.beginPath();
    ctx.moveTo(x + w + 1, y - 1);
    ctx.lineTo(x + 24 - out, y - 1);
    const n = 13;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      // Card tears in steps: down a rib, and across to the next.
      const step = (Math.floor(u * 4) + clamp((u * 4) % 1, 0.55, 1)) / 4;
      const bite = (wander(i * 1.9 + 4) + (i % 2 ? 0.4 : -0.4)) * 9;
      ctx.lineTo(x + 24 - out + u * (w - 24 + out) + bite * 0.5, y + 14 + step * 150 + bite + out * (0.8 + wander(i * 0.9) * 0.6));
    }
    ctx.closePath();
  };
  // The top sheet of it came away farther than the rest did.
  rag(20);
  ctx.fillStyle = css(mix(th.slab, BONE, 0.3));
  ctx.fill();
  rag(0);
  ctx.fillStyle = css(mix(th.haze, BONE, 0.62));
  ctx.fill();
  ctx.save();
  ctx.clip();
  halo(ctx, x + w, y + 40, 130, BONE, 0.9);
  cutline(ctx, (c) => c.rect(x + 3, y - 9, w - 6, 400), th, mix(th.slab, [0, 0, 0], 0.4), 0.7);
  ctx.restore();
  // What it is lit by, on the far side, down as far as the floor.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + w, y, 400, 300);
  ctx.clip();
  for (const down of [30, 150, 270]) halo(ctx, x + w + 50, y + down, 210, mix(th.haze, BONE, 0.75), 0.62);
  ctx.restore();
  halo(ctx, x + w * 0.6, y + 50, 150, mix(th.haze, BONE, 0.7), 0.4);
});
