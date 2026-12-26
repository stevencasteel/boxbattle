import { inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { easeOut } from "@/engine/math";
import type { Omen } from "@/game/inside/bosses/omen";
import type { Side } from "@/game/inside/side";
import { on } from "@/game/inside/side";
import { AMBER, css, type Theme } from "@/game/palette";
import { cutline } from "./cutline";

/** What is about to hurt: amber, exactly as large as it will be, filling up. On the other side of the page it is only the line round it. */
export function omens(ctx: Ctx, th: Theme, all: readonly Omen[], side: Side, over = false): void {
  for (const o of all) {
    if (!!o.over !== over) continue;
    if (!on(o.side, side)) {
      cutline(ctx, () => trace(ctx, o.shape, 1), th, AMBER, 0.55);
      continue;
    }
    if (o.shape.kind === "way" && o.shape.trail) {
      trail(ctx, o.shape, o.t);
      continue;
    }
    ctx.beginPath();
    trace(ctx, o.shape, 1);
    ctx.fillStyle = css(AMBER, 0.16);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(AMBER, 0.9);
    ctx.stroke();
    ctx.beginPath();
    trace(ctx, o.shape, easeOut(Math.min(1, o.t)));
    ctx.fillStyle = css(AMBER, 0.34);
    ctx.fill();
    inkOver(ctx, "shade", 0.25);
  }
}

/** Only the edge of them, over whoever is waiting to do it: they may be as large as that themselves, and both sides of it have to be seen. */
export function omenEdges(ctx: Ctx, all: readonly Omen[], side: Side): void {
  ctx.save();
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = css(AMBER, 0.95);
  for (const o of all) {
    if (o.over || !on(o.side, side) || (o.shape.kind === "way" && o.shape.trail)) continue;
    ctx.beginPath();
    trace(ctx, o.shape, 1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where somebody is going to go who is on the way already: all one piece, however it doubles back, and plainest where they are. */
function trail(ctx: Ctx, { pts, w, through }: Extract<Omen["shape"], { kind: "way" }>, t: number): void {
  const [[x, y]] = pts;
  const far = pts.reduce((d, [u, v]) => Math.max(d, Math.hypot(u - x, v - y)), w);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (const [u, v] of pts) ctx.lineTo(u, v);
  if (pts.length < 2) ctx.lineTo(x + 0.1, y);
  for (const [wide, a] of [
    [w, 0.3],
    [w - 9, 0.34],
  ]) {
    const g = ctx.createRadialGradient(x, y, w * 0.3, x, y, far + 1);
    g.addColorStop(0, css(AMBER, a * t));
    g.addColorStop(1, css(AMBER, a * 0.36 * t));
    ctx.strokeStyle = g;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  ctx.restore();
  if (!through) return;
  // It hasn't got here yet, and this is where it will come out.
  disc(ctx, x, y, 21);
  ctx.lineWidth = 6;
  ctx.strokeStyle = css(AMBER, 0.95 * t);
  ctx.stroke();
}

/** The outline of one, this much of the way full. */
function trace(ctx: Ctx, s: Omen["shape"], u: number): void {
  if (s.kind === "disc") disc(ctx, s.x, s.y, s.r * u);
  else if (s.kind === "box") ctx.rect(s.x, s.y, s.w, s.h * u);
  else if (s.kind === "arc") {
    const to = s.a0 + (s.a1 - s.a0) * u;
    const back = s.a1 < s.a0;
    ctx.arc(s.x, s.y, s.r1, s.a0, to, back);
    ctx.arc(s.x, s.y, s.r0, to, s.a0, !back);
    ctx.closePath();
  } else if (s.kind === "cut") {
    const n = s.pts.length;
    const [mx, my] = [s.pts.reduce((a, q) => a + q[0], 0) / n, s.pts.reduce((a, q) => a + q[1], 0) / n];
    for (const [i, [x, y]] of s.pts.entries()) {
      const at = [mx + (x - mx) * u, my + (y - my) * u] as const;
      if (i) ctx.lineTo(...at);
      else ctx.moveTo(...at);
    }
    ctx.closePath();
  } else {
    // Down one side of it, and back up the other.
    const { pts, w } = s;
    const long = pts.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - pts[i][0], y - pts[i][1]), 0) * u;
    const [left, right]: [number, number][][] = [[], []];
    let gone = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]];
      const d = Math.hypot(bx - ax, by - ay) || 1;
      if (gone >= long && i) break;
      const k = Math.min(1, (long - gone) / d);
      const [nx, ny] = [((ay - by) / d) * (w / 2), ((bx - ax) / d) * (w / 2)];
      for (const t of [0, k]) {
        left.push([ax + (bx - ax) * t + nx, ay + (by - ay) * t + ny]);
        right.unshift([ax + (bx - ax) * t - nx, ay + (by - ay) * t - ny]);
      }
      gone += d;
    }
    for (const [i, [x, y]] of [...left, ...right].entries())
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    ctx.closePath();
  }
}
