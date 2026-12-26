import { STEEL } from "@/art/inside/bosses/materials";
import { blob, box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU, clamp, lerp } from "@/engine/math";
import { hash, wander } from "@/engine/noise";
import type { Spot } from "@/game/inside/room";
import { SHUTS, type Slit } from "@/game/inside/bosses/shears/slit";
import { on } from "@/game/inside/side";
import type { Button } from "@/game/inside/things/button";
import { PIN, SLING, type Hung } from "@/game/inside/things/hung";
import type { Lift } from "@/game/inside/things/lift";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";
import { cutline } from "../cutline";
import { draws } from "./draws";

/**
 * What hangs in the workbasket. There are two things to hang by. Thread is bone, round, and twisted, and a blade goes through it.
 * Tape is flat and dark and woven, and doesn't. Nothing else in here is as pale as thread is.
 */

/** Seconds that a cut thread goes on falling away for. */
const SLACK = 0.7;

function along(ctx: Ctx, pts: readonly Spot[]): void {
  ctx.beginPath();
  for (const { x, y } of pts) ctx.lineTo(x, y);
}

/** Pulled tight. `ready` is how nearly it is there again, while what it holds is being wound up. */
function thread(ctx: Ctx, th: Theme, pts: readonly Spot[], here: boolean, time: number): void {
  if (!here) {
    ctx.save();
    ctx.strokeStyle = css(BONE, 0.6);
    ctx.lineWidth = 2.6;
    ctx.setLineDash([9, 8]);
    along(ctx, pts);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.translate(5, 8);
  along(ctx, pts);
  ctx.strokeStyle = "rgb(0 0 0 / 0.28)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.translate(-5, -8);
  along(ctx, pts);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.5));
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = css(BONE);
  ctx.lineWidth = 5;
  ctx.stroke();
  // The twist in it, which creeps, because it is holding something up.
  ctx.strokeStyle = css(mix(BONE, th.wall, 0.6));
  ctx.lineWidth = 5;
  ctx.setLineDash([2.4, 8.6]);
  ctx.lineDashOffset = -time * 5;
  ctx.stroke();
  ctx.restore();
}

/** Where along a thread the cut was, and what is left either side of it: from what it held, and from where it is tied. */
function halves(pts: readonly Spot[], x: number, y: number): [Spot[], Spot[]] {
  let best = 1e9;
  let at = 1;
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const u = clamp(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1));
    const d = Math.hypot(p.x + dx * u - x, p.y + dy * u - y);
    if (d < best) [best, at] = [d, i];
  }
  const cutAt = { x, y };
  return [[...pts.slice(0, at), cutAt], [...pts.slice(at), cutAt].reverse()];
}

/** The end of it that was tied to something, dropping in a heap; and the other, whipping back over the pulley. */
function slack(ctx: Ctx, pts: readonly Spot[], x: number, y: number, since: number, here: boolean): void {
  const u = clamp(since / SLACK);
  if (u >= 1) return;
  const [held, tied] = halves(pts, x, y);
  const pull = (run: Spot[], k: number): Pt[] => {
    // From its fixed end as far as is left of it, with the slack going along it in waves.
    const long = run.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - run[i].x, p.y - run[i].y), 0);
    const out: Pt[] = [];
    let gone = 0;
    for (let i = 1; i < run.length; i++) {
      const [p, q] = [run[i - 1], run[i]];
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      for (let s = 0; s < d; s += 16) {
        if (gone + s > long * k) return out;
        const w = Math.sin((gone + s) / 34 + since * 26) * 15 * Math.sin(u * Math.PI);
        out.push([p.x + ((q.x - p.x) * s) / d - ((q.y - p.y) / d) * w, p.y + ((q.y - p.y) * s) / d + ((q.x - p.x) / d) * w + 90 * u * u]);
      }
      gone += d;
    }
    return out;
  };
  ctx.save();
  ctx.lineWidth = here ? 5 : 2.6;
  ctx.lineJoin = "round";
  ctx.strokeStyle = css(BONE, (here ? 1 : 0.5) * (1 - u * u));
  for (const run of [pull(held.slice(1), 1 - u), pull([...tied].reverse(), 1 - u * u)]) {
    if (run.length < 2) continue;
    ctx.beginPath();
    for (const [a, b] of run) ctx.lineTo(a, b);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where it is tied: a peg, with a few turns round it. */
function tied(ctx: Ctx, th: Theme, p: Spot, here: boolean): void {
  if (!here) return;
  ctx.beginPath();
  cut(ctx, box(p.x - 6, p.y - 12, 12, 16), 0.8, 3);
  ink(ctx, mix(th.slab, BONE, 0.5), 0.4);
  ctx.fillStyle = css(BONE);
  for (let i = 0; i < 3; i++) ctx.fillRect(p.x - 9 + (i % 2), p.y - 11 + i * 4.4, 18, 3);
}

/** A small wooden wheel on a pin. */
function pulley(ctx: Ctx, th: Theme, { x, y }: Spot, turn: number): void {
  const wood = mix(th.tint, th.wall, 0.34);
  disc(ctx, x + 4, y + 8, 18);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, y, 17, 0.8, 4);
  ink(ctx, wood, 0.5);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.5));
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = turn + (i / 3) * TAU;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
  }
  ctx.stroke();
  disc(ctx, x, y, 4.5);
  ctx.fillStyle = css(mix(th.wall, INK, 0.3));
  ctx.fill();
}

/** Flat, woven, and marked off in inches down both edges of it. */
function tape(ctx: Ctx, th: Theme, pts: readonly Spot[], shift: number, here = true): void {
  ctx.save();
  ctx.lineJoin = "round";
  along(ctx, pts);
  if (!here) {
    ctx.strokeStyle = css(mix(th.slab, th.text, 0.5), 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 8]);
    ctx.stroke();
    ctx.restore();
    return;
  }
  for (const [c, w] of [
    [mix(th.wall, INK, 0.45), 15],
    [mix(th.pipe, th.slab, 0.55), 11],
  ] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.strokeStyle = css(mix(th.wall, INK, 0.25), 0.8);
  ctx.setLineDash([2, 12]);
  ctx.lineDashOffset = -shift;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = css(mix(th.pipe, th.slab, 0.55));
  ctx.setLineDash([]);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/** The edge you can stand on. */
function lip(ctx: Ctx, th: Theme, x: number, y: number, w: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  for (let i = 5; i >= 0; i--) ctx.lineTo(x + (i * w) / 5, y + 4.6 + wander(x * 0.03 + i * 1.7) * 1.4);
  ctx.closePath();
  ctx.fillStyle = css(th.edge);
  ctx.fill();
}

/** A reel, on its end: a wooden cheek above and below, and as much thread as it will take. */
function reel(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, wound: RGB, seed: number): void {
  const cheek = Math.min(26, h * 0.24);
  const wood = mix(th.tint, th.wall, 0.2);
  const [y0, y1] = [y + cheek, y + h - cheek];
  // Wound on by hand, so it bulges.
  const swell = (u: number) => 9 - Math.sin(u * Math.PI) * 6 + wander(seed + u * 5) * 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(x + swell(i / 8), lerp(y0 - 2, y1 + 2, i / 8));
  for (let i = 8; i >= 0; i--) ctx.lineTo(x + w - swell(i / 8), lerp(y0 - 2, y1 + 2, i / 8));
  ctx.closePath();
  ink(ctx, wound, 0.4, "drag");
  ctx.save();
  ctx.clip();
  for (const [c, d, wide] of [
    [mix(wound, INK, 0.5), 0, 2.6],
    [mix(wound, BONE, 0.34), 3, 1.7],
  ] as const) {
    ctx.strokeStyle = css(c, 0.75);
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (let q = y0 - 14, i = 0; q < y1 + 14; q += 9, i++) {
      const lean = (hash(seed + i) - 0.3) * 13;
      ctx.moveTo(x, q + d + lean);
      ctx.quadraticCurveTo(x + w / 2, q + d + 7, x + w, q + d - lean);
    }
    ctx.stroke();
  }
  // Round, and the light is on the left of it.
  ctx.fillStyle = css(BONE, 0.13);
  ctx.fillRect(x + w * 0.16, y, w * 0.16, h);
  ctx.fillStyle = css(INK, 0.24);
  ctx.fillRect(x + w * 0.72, y, w * 0.3, h);
  ctx.restore();
  for (const q of [y, y1]) {
    ctx.beginPath();
    cut(ctx, box(x, q, w, cheek), 1.2, seed + q * 0.01, 30);
    ink(ctx, wood, 0.55, "drag");
    ctx.fillStyle = css(INK, 0.3);
    ctx.fillRect(x + 2, q + cheek - 6, w - 4, 5);
  }
  // The paper label on it.
  ctx.beginPath();
  cut(ctx, box(x + w / 2 - 19, (y0 + y1) / 2 - 12, 38, 24), 1, seed);
  ink(ctx, mix(BONE, th.slab, 0.3), 0.5);
  lip(ctx, th, x, y, w);
}

/** Stuffed with sawdust and sewn into quarters, and every pin in it pushed right through. */
function cushion(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, pins: number, warn: number): void {
  if (pins > 0) {
    const n = Math.max(3, Math.round(w / 21));
    for (const [c, d] of [
      [BLOOD, 3],
      [RED, 0],
    ] as const) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const q = x + ((i + 0.5) * w) / n + d;
        ctx.moveTo(q - 6, y + h - 8);
        ctx.lineTo(q + (hash(i + w) - 0.5) * 4, y + h + PIN * pins);
        ctx.lineTo(q + 6, y + h - 8);
      }
      ctx.fillStyle = css(c);
      ctx.fill();
    }
  }
  // Two halves of an old shirt, turn about, sewn up in segments; and it has been sat on, so it hangs over to one side.
  const cloth = mix(mix(th.tint, th.wall, 0.22), BONE, 0.08 * warn);
  const [mid, sag] = [x + w * 0.5, w * 0.05];
  const [bulge, foot] = [9, y + h];
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + w - 4, y);
  ctx.bezierCurveTo(x + w + bulge, y + h * 0.2, x + w + bulge + 3, y + h * 0.86, x + w - 20, foot + 3);
  ctx.quadraticCurveTo(mid + sag, foot + 9, x + 22, foot - 1);
  ctx.bezierCurveTo(x - bulge + 2, y + h * 0.9, x - bulge, y + h * 0.22, x + 4, y);
  ctx.closePath();
  ink(ctx, cloth, 0.5);
  ctx.save();
  ctx.clip();
  const n = Math.max(4, Math.round(w / 32));
  const [cx, cy] = [mid + sag * 0.6, y + Math.min(26, h * 0.2)];
  /** Down a seam from the button in the middle of the top, `u` of the way across. */
  const seam = (u: number): [Pt, Pt, Pt] => {
    const out = x - 14 + (w + 28) * u;
    return [
      [cx, cy],
      [cx + (out - cx) * 1.16, y + h * 0.2],
      [out + sag * 2 * u, foot + 12],
    ];
  };
  const curve = ([, q, r]: [Pt, Pt, Pt]) => ctx.quadraticCurveTo(q[0], q[1], r[0], r[1]);
  for (let i = 0; i < n; i++) {
    const [l, r] = [seam(i / n), seam((i + 1) / n)];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    curve(l);
    ctx.lineTo(r[2][0], r[2][1]);
    ctx.quadraticCurveTo(r[1][0], r[1][1], cx, cy);
    ctx.fillStyle = css(i % 2 ? mix(cloth, th.wall, 0.34) : mix(cloth, BONE, 0.08), 0.75);
    ctx.fill();
  }
  // It is round, and the light is over on the left of it.
  ctx.fillStyle = css(INK, 0.2);
  ctx.beginPath();
  ctx.ellipse(x + w * 0.32, y + h * 0.18, w * 0.86, h * 0.72, 0.1, 0, TAU);
  ctx.rect(x + w + 40, y - 20, -w - 80, h + 60);
  ctx.fill("evenodd");
  for (let i = 0; i <= n; i++) {
    const it = seam(i / n);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    curve(it);
    ctx.strokeStyle = css(mix(cloth, INK, 0.6), 0.9);
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = css(mix(cloth, BONE, 0.5), 0.8);
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  // The button that holds the top of it in.
  ctx.beginPath();
  blob(ctx, cx, cy, 11, 0.7, 4);
  ink(ctx, mix(th.slab, th.wall, 0.4), 0.4);
  ctx.fillStyle = css(mix(cloth, BONE, 0.5));
  for (const d of [-3.4, 3.4]) ctx.fillRect(cx + d - 1.4, cy - 1.4, 2.8, 2.8);
  // The heads of the pins, along the top edge: only the heads.
  lip(ctx, th, x + 4, y, w - 8);
}

/** A length of tape measure, folded under and stitched, and the end of it hanging down. */
function strip(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number): void {
  const cloth = mix(BONE, th.slab, 0.42);
  // The fold, underneath, and what is left over.
  ctx.beginPath();
  cut(ctx, box(x + 7, y + h - 4, w - 12, 9), 0.8, 5, 30);
  ink(ctx, mix(cloth, th.wall, 0.62), 0.5);
  ctx.beginPath();
  cut(ctx, box(x + w - 30, y + h - 2, 15, 24), 0.8, 8);
  ink(ctx, mix(cloth, th.wall, 0.4), 0.5);
  ctx.beginPath();
  cut(ctx, box(x, y, w, h + 3), 0.8, 3, 30);
  ink(ctx, cloth, 0.4);
  ctx.fillStyle = css(mix(th.wall, INK, 0.3), 0.85);
  for (let i = 1; i * 12.5 < w; i++) ctx.fillRect(x + i * 12.5, y + 5, 2, i % 4 ? 5 : 11);
  // A tin end on it.
  ctx.beginPath();
  cut(ctx, box(x - 3, y - 1, 11, h + 5), 0.6, 2);
  ink(ctx, mix(STEEL.base, STEEL.lo, 0.4), 0.4);
  lip(ctx, th, x, y, w);
}

/** What will catch it, not caught yet: hanging in a loop, and less of a loop the farther it falls. */
function loose(ctx: Ctx, h: Hung, y: number, near: boolean): void {
  const { then } = h.plan;
  if (!then || h.caught || h.stage === 2 || (h.stage === 1 && h.cutFrom === then)) return;
  const [peg] = then.by;
  const spare = Math.max(0, then.y - y);
  ctx.save();
  ctx.strokeStyle = css(BONE, near ? 0.85 : 0.5);
  ctx.lineWidth = near ? 4.4 : 2.6;
  if (!near) ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(h.x, y);
  ctx.bezierCurveTo(h.x + spare * 0.12, y - spare * 0.05, peg.x + 6, y - 20, peg.x, peg.y);
  ctx.stroke();
  ctx.restore();
}

draws<Hung>("hung", (h, { ctx, th, time, alpha, side }) => {
  const { plan } = h;
  const y = lerp(h.py, h.y, alpha);
  const warm = Math.max(h.stage === 3 ? 1 : 0, h.left === null ? 0 : clamp(1 - h.left));
  const shiver = h.stage === 2 && warm > 0 ? Math.sin(time * 60) * 2.4 * warm : Math.sin(time * 70) * 2.6 * h.dread(h.clock);
  const line = h.line;
  line[0].y = y;
  line[0].x += shiver * 0.5;
  const near = on(h.threadSide, side);
  const pulleys = h.hold.by.slice(0, -1);
  loose(ctx, h, y, on(plan.then?.thread ?? "both", side));
  if (h.whole) thread(ctx, th, line, near, time);
  else slack(ctx, [{ x: h.x, y: h.cutFrom.y }, ...h.cutFrom.by], h.cutX, h.cutY, h.since, near);
  pulleys.forEach((p, i) => pulley(ctx, th, p, (i % 2 ? 1 : -1) * (h.y - plan.y) * 0.05));
  tied(ctx, th, h.hold.by[h.hold.by.length - 1], near);
  if (plan.then && !h.caught) tied(ctx, th, plan.then.by[0], on(plan.then.thread ?? "both", side));
  if (plan.as === "strip") {
    // What it is slung from.
    const [mid, top] = [h.x, y - SLING];
    for (const x of [plan.x + 5, plan.x + plan.w - 5]) {
      const end = { x, y: y + 4 };
      thread(ctx, th, h.stage === 1 || h.stage === 2 ? [end, { x: (x + mid) / 2, y: y + 1 }] : [end, { x: mid, y: top }], near, time);
    }
    strip(ctx, th, plan.x, y + h.leaf.dip, plan.w, h.h);
    return;
  }
  if (!on(h.side, side)) {
    if (plan.as === "cushion" && h.stage !== 2) {
      const n = Math.round(plan.w / 21);
      cutline(
        ctx,
        () => {
          for (let i = 0; i < n; i++) {
            ctx.moveTo(plan.x + (i * plan.w) / n, y + h.h);
            ctx.lineTo(plan.x + ((i + 0.5) * plan.w) / n, y + h.h + PIN);
            ctx.lineTo(plan.x + ((i + 1) * plan.w) / n, y + h.h);
          }
        },
        th,
        RED,
        0.6
      );
    }
    return;
  }
  const x = plan.x + shiver;
  const seed = (plan.x * 0.013 + plan.w) % 17;
  if (plan.as === "reel") {
    const wound = [mix(th.tint, BONE, 0.3), mix(th.slab, th.text, 0.6), mix(th.tint, th.wall, 0.45)][Math.floor(seed) % 3];
    reel(ctx, th, x, y, plan.w, h.h, wound, seed);
  } else cushion(ctx, th, x, y, plan.w, h.h, h.stage === 2 ? 0 : 1, h.dread(h.clock));
});

/** A lead weight in the shape of a thimble, dimples and all. It ought to be able to lift you. */
function thimble(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const metal = mix(STEEL.base, STEEL.lo, 0.5);
  ctx.beginPath();
  cut(
    ctx,
    [
      [x + 6, y],
      [x + w - 6, y],
      [x + w, y + h],
      [x, y + h],
    ],
    1.2,
    7,
    30
  );
  ink(ctx, metal, 0.5);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = css(STEEL.hi, 0.35);
  ctx.fillRect(x + w * 0.16, y, w * 0.13, h);
  ctx.fillStyle = css(INK, 0.3);
  ctx.fillRect(x + w * 0.74, y, w, h);
  for (let q = y + 20, j = 0; q < y + h - 32; q += 17, j++)
    for (let i = 0; i < w / 18; i++) {
      const at = x + 12 + i * 18 + (j % 2) * 9;
      disc(ctx, at, q, 4.4);
      ctx.fillStyle = css(mix(metal, INK, 0.45));
      ctx.fill();
      disc(ctx, at + 1.4, q + 1.8, 2.6);
      ctx.fillStyle = css(mix(metal, BONE, 0.4));
      ctx.fill();
    }
  ctx.restore();
  ctx.beginPath();
  cut(ctx, box(x - 2, y + h - 22, w + 4, 22), 1, 4, 30);
  ink(ctx, mix(metal, BONE, 0.14), 0.5, "drag");
}

draws<Lift>("lift", (l, { ctx, th, time, alpha, side }) => {
  const { pan, weight: w, over, held } = l.plan;
  const s = lerp(l.ps, l.s, alpha);
  const [mid, load] = [pan.x + pan.w / 2, w.x + w.w / 2];
  const shiver = Math.sin(time * 60) * 2 * (l.left === null ? 0 : clamp(1 - l.left));
  const top = pan.y - s;
  const ring = top - Math.min(76, pan.w * 0.5);
  const near = on(l.threadSide, side);
  tape(ctx, th, [{ x: mid, y: ring }, over[0], over[1], { x: load, y: w.y + s }], s);
  over.forEach((p, i) => pulley(ctx, th, p, (i ? 1 : -1) * s * 0.055));
  const pans = on(pan.side ?? "both", side);
  // The sling it hangs in.
  for (const x of [pan.x + 5, pan.x + pan.w - 5])
    tape(
      ctx,
      th,
      [
        { x: mid, y: ring },
        { x, y: top + 5 },
      ],
      0,
      pans
    );
  disc(ctx, mid, ring, 9);
  ink(ctx, mix(th.tint, th.wall, 0.2), 0.4);
  if (on(w.side ?? "both", side)) thimble(ctx, w.x + shiver, w.y + s, w.w, w.h);
  if (l.whole) thread(ctx, th, held, near, time);
  else slack(ctx, held, l.cutX, l.cutY, l.since, near);
  // Whatever it goes round on the way.
  held.slice(1, -1).forEach((p) => {
    disc(ctx, p.x, p.y, 7);
    ink(ctx, mix(th.tint, th.wall, 0.3), 0.4);
  });
  tied(ctx, th, held[held.length - 1], near);
});

draws<Button>("button", (b, { ctx, th, alpha, here }) => {
  const { plan, r } = b;
  const [x, y] = [lerp(b.px, b.x, alpha), lerp(b.py, b.y, alpha)];
  tape(
    ctx,
    th,
    [
      { x: plan.x, y: plan.y },
      { x, y },
    ],
    0,
    here
  );
  pulley(ctx, th, plan, -b.a * 2);
  if (!here) {
    cutline(ctx, (c) => blob(c, x, y, r, 0.8, 3), th);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  disc(ctx, 6, 10, r + 1);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  disc(ctx, 0, 0, r + 4);
  ctx.fillStyle = css(mix(th.field, th.wall, 0.6), 0.9);
  ctx.fill();
  ctx.rotate(-b.a + b.spin);
  const bone = mix(BONE, th.tint, 0.12);
  ctx.beginPath();
  blob(ctx, 0, 0, r * (1 + b.kick * 0.12), 0.8, 5);
  ink(ctx, bone, 0.3);
  ctx.strokeStyle = css(mix(bone, INK, 0.4));
  ctx.lineWidth = 3;
  disc(ctx, 0, 0, r * 0.72);
  ctx.stroke();
  disc(ctx, 0, 0, r * 0.68);
  inkOver(ctx, "shade", 0.16);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.78;
    disc(ctx, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.13);
    ctx.fillStyle = css(mix(th.wall, INK, 0.3));
    ctx.fill();
  }
  // Sewn on with a cross.
  ctx.strokeStyle = css(mix(th.slab, th.wall, 0.3));
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const a of [0.78, 2.35]) {
    ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
    ctx.lineTo(-Math.cos(a) * r * 0.3, -Math.sin(a) * r * 0.3);
  }
  ctx.stroke();
  ctx.restore();
});

/** Where the page has been cut along, with the edges of it standing up a little; and then they lie down again. */
draws<Slit>("slit", (s, { ctx, th }) => {
  const u = 1 - clamp(s.since / SHUTS);
  const [a, b] = [Math.min(s.x0, s.x1), Math.max(s.x0, s.x1)];
  if (b - a < 20 || u <= 0) return;
  const n = Math.max(3, Math.round((b - a) / 30));
  const open = (i: number) => (4 + 7 * hash(i + 3)) * u * Math.min(1, i / 2, (n - i) / 2);
  const edge = (way: number, k: number) => {
    for (let i = 0; i <= n; i++) {
      const j = way > 0 ? i : n - i;
      ctx.lineTo(a + ((b - a) * j) / n, s.y + way * open(j) * k + wander(j * 1.7) * 2);
    }
  };
  ctx.beginPath();
  edge(1, 1.7);
  edge(-1, 1.7);
  ctx.closePath();
  ctx.fillStyle = css(mix(th.field, BONE, 0.42), Math.min(1, u * 2));
  ctx.fill();
  ctx.beginPath();
  edge(1, 0.9);
  edge(-1, 0.9);
  ctx.closePath();
  ctx.fillStyle = css(mix(th.wall, INK, 0.7), Math.min(1, u * 2));
  ctx.fill();
});
