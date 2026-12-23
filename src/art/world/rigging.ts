import { TAU } from "@/engine/math";
import type { Slab } from "@/game/world/arena";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { cast } from "@/art/paper/fold";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { seen, type View } from "@/art/paper/emblems";

/** What the ledges hang from: rope, and the wheels it goes over. The ledges themselves are in stage.ts. */

/** How far below the top of the window the wheels are. */
const LOFT = 34;
const WHEEL = 15;

const hemp = (th: Theme): RGB => mix(th.slab, th.text, 0.42);

/** Rope is a dark line with a paler one twisted round it. */
function rope(ctx: Ctx, th: Theme, pts: readonly (readonly [number, number])[]): void {
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.85);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = css(hemp(th));
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 3.5]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function knot(ctx: Ctx, th: Theme, x: number, y: number): void {
  disc(ctx, x, y, 6.5);
  ink(ctx, hemp(th), 0.4);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function wheel(ctx: Ctx, th: Theme, x: number, y: number, turn: number): void {
  const color = mix(th.slab, BONE, 0.24);
  cast(ctx, () => disc(ctx, 0, 0, WHEEL + 3), x, y, 5, 8);
  // The strap that holds it up.
  ctx.fillStyle = css(mix(th.slab, INK, 0.3));
  ctx.fillRect(x - 4, y - LOFT - 8, 8, LOFT + 8);
  disc(ctx, x, y, WHEEL + 3);
  ink(ctx, color, 0.4);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = css(mix(color, INK, 0.5));
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = turn + (i / 4) * TAU;
    ctx.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
    ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
  }
  ctx.stroke();
}

/** What goes up when you go down. */
function weight(ctx: Ctx, th: Theme, x: number, y: number): void {
  const half = (side: number) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * 11, 0);
    ctx.lineTo(side * 21, 44);
    ctx.lineTo(0, 44);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = css(hemp(th));
  ctx.lineWidth = 4;
  disc(ctx, 0, -5, 6);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(6, 10);
    half(side);
    ctx.fillStyle = "rgb(0 0 0 / .28)";
    ctx.fill();
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    half(side);
    ink(ctx, side < 0 ? mix(th.slab, BONE, 0.3) : mix(th.slab, INK, 0.35), 0.45);
  }
  ctx.restore();
}

/** Up from both ends of a ledge to one place over the middle of it. */
function sling(ctx: Ctx, th: Theme, s: Slab, y: number): [number, number] {
  const x = s.x + s.w / 2;
  const half = s.w / 2 - 9;
  rope(ctx, th, [
    [x - half, y + 4],
    [x, y - 66],
    [x + half, y + 4],
  ]);
  for (const d of [-1, 1]) knot(ctx, th, x + half * d, y + 7);
  return [x, y - 66];
}

export function rigs(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g.backdrop;
  let first: Slab | null = null;
  let last: Slab | null = null;
  let mate: Slab | null = null;
  for (const s of g.arena.slabs) {
    if (!s.rig || s.leaving || s.w < 24 || !seen(v, s.x - 300, s.y - 1000, s.w + 600, 1400)) continue;
    const y = s.y + s.dip;
    if (s.rig === "swing") {
      const out = s.w / 2 - 14;
      const home = s.tx + s.tw / 2;
      for (const d of [-1, 1]) {
        rope(ctx, th, [
          [home + d * out, s.loft - 10],
          [s.x + s.w / 2 + d * out, y + s.h + 5],
        ]);
        knot(ctx, th, s.x + s.w / 2 + d * out, y + s.h + 6);
      }
    } else if (s.rig === "slat") {
      first ??= s;
      last = s;
    } else {
      const [x, up] = sling(ctx, th, s, y);
      const side = x < 500 ? 1 : -1;
      const loft = s.loft + LOFT;
      if (s.rig === "pulley") {
        const [far, low] = [x + side * WHEEL * 2, loft + 260 - s.sunk];
        rope(ctx, th, [
          [x, up],
          [x, loft],
        ]);
        rope(ctx, th, [
          [far, loft],
          [far, low - 8],
        ]);
        weight(ctx, th, far, low);
        wheel(ctx, th, x + side * WHEEL, loft, (side * -s.sunk) / WHEEL);
      } else {
        // One rope, from this ledge to that one, over the top.
        rope(ctx, th, [
          [x, up],
          [x, loft],
        ]);
        if (mate) {
          rope(ctx, th, [
            [mate.x + mate.w / 2 + WHEEL, loft - WHEEL],
            [x - WHEEL, loft - WHEEL],
          ]);
          wheel(ctx, th, mate.x + mate.w / 2 + WHEEL, loft, -mate.sunk / WHEEL);
          wheel(ctx, th, x - WHEEL, loft, -mate.sunk / WHEEL);
        }
        mate = s;
      }
    }
  }
  if (first && last && first !== last) {
    const [a, b] = [first.y + first.dip + 7, last.y + last.dip + 7];
    rope(ctx, th, [
      [first.x + 5, first.loft - 10],
      [first.x + 5, a],
    ]);
    rope(ctx, th, [
      [last.x + last.w - 5, last.loft - 10],
      [last.x + last.w - 5, b],
    ]);
    // Laced through every one of them.
    ctx.strokeStyle = css(hemp(th));
    ctx.lineWidth = 3;
    ctx.beginPath();
    let was: Slab | null = null;
    for (const s of g.arena.slabs) {
      if (s.rig !== "slat" || s.leaving) continue;
      if (was) {
        ctx.moveTo(was.x + was.w - 7, was.y + was.dip + 8);
        ctx.quadraticCurveTo((was.x + was.w + s.x) / 2, Math.max(was.y + was.dip, s.y + s.dip) + 15, s.x + 7, s.y + s.dip + 8);
      }
      was = s;
    }
    ctx.stroke();
    knot(ctx, th, first.x + 5, a);
    knot(ctx, th, last.x + last.w - 5, b);
  }
}
