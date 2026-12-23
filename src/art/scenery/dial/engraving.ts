/**
 * The part of the dial that never changes, printed once for each place and kept with its sheets: the ring and its
 * graduations, your square, and what is left of the lines he set it out with.
 */

import { inkPattern } from "@/art/paper/ink";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import type { DialPlan } from "@/art/scenery/place";
import { isDay } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { SUN } from "@/game/tuning";
import { COMMA, RADIUS, RIM, YOURS, angleOf, at, heartOf, type Corners } from "./shape";

/** Half the width of the print. */
const HALF = RADIUS + 30;

/** What a line on it looks like: the middle of it, and the edge that the light catches or doesn't. */
export interface Line {
  color: RGB;
  edge: RGB;
  /** How plain it is, next to the others. */
  bold: number;
}
/** Dark on the sky, which is pale so near the sun; and on card, which is dark, scratched through to something paler. */
export const lineOf = (th: Theme, { on }: DialPlan): Line => {
  if (isDay(th)) return { color: mix(th.slab, INK, 0.36), edge: BONE, bold: 0.6 };
  const pale = mix(th.haze, BONE, 0.42);
  const deep = mix(th.field, th.wall, 0.55);
  return on === "sky" ? { color: deep, edge: pale, bold: 1.3 } : { color: pale, edge: deep, bold: 0.8 };
};

/** Cut in with a point: whatever is traced, and one side of the cut. */
export function scratch(q: Ctx, l: Line, wide: number, alpha: number, trace: () => void): void {
  for (const [color, a, d] of [
    [l.edge, alpha * 0.6, 1.1],
    [l.color, alpha, 0],
  ] as const) {
    q.save();
    q.translate(d, d);
    q.beginPath();
    trace();
    q.strokeStyle = css(color, a * l.bold);
    q.lineWidth = wide;
    q.stroke();
    q.restore();
  }
}

function printDial(th: Theme, plan: DialPlan, scale: number): HTMLCanvasElement {
  const n = plan.corners;
  const l = lineOf(th, plan);
  const [c, q] = newCanvas(HALF * 2 * scale, HALF * 2 * scale);
  q.scale(scale, scale);
  q.translate(HALF, HALF);
  q.lineCap = "round";
  q.lineJoin = "round";
  if (n !== YOURS) construction(q, l, n);
  ring(q, l, n, !!plan.broken);
  // Yours; but at home there is only the one, and it isn't here until it has been drawn.
  if (n !== YOURS)
    scratch(q, l, 1.7, 0.4, () => {
      for (let i = 0; i <= YOURS; i++) q.lineTo(...at(i / YOURS));
    });
  scratch(q, l, 0.9, 0.22, () => q.arc(0, 0, heartOf(n), 0, TAU));
  marks(q, l, n);
  // It didn't take everywhere, and it has been handled.
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = "destination-out";
  q.globalAlpha = 0.75;
  q.fillStyle = inkPattern(q, "worn");
  q.fillRect(0, 0, c.width, c.height);
  return c;
}

const printed = new Map<string, HTMLCanvasElement>();

/** The still part of it, round the sun. Kept, because the sky is painted again whenever the sun gets smaller. */
export function layDial(ctx: Ctx, th: Theme, plan: DialPlan, scale: number): void {
  const key = [th.field, th.haze, th.slab, plan.corners, plan.on, scale].join();
  let c = printed.get(key);
  if (!c) {
    if (printed.size > 3) printed.clear();
    printed.set(key, (c = printDial(th, plan, scale)));
  }
  ctx.drawImage(c, SUN.x - HALF, SUN.y - HALF, HALF * 2, HALF * 2);
}

/** How far one end of the ring is from the other, in the end. */
const MISSES = 22;

/** Two lines, and between them a graduation for every sixteenth of a bar: longer where he counts, and where you do. */
function ring(q: Ctx, l: Line, n: Corners, broken: boolean): void {
  // In the end it comes round and misses itself.
  const over = broken ? COMMA * TAU : 0;
  for (const [r, wide, a] of [
    [RADIUS, 2, 0.5],
    [RADIUS + RIM, 1.3, 0.4],
  ] as const)
    scratch(q, l, wide, a, () => {
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const out = r + (broken ? (t - 1) * MISSES : 0) + wander(i * 0.31 + r) * 0.5;
        const b = -Math.PI / 2 + t * (TAU + over);
        q.lineTo(Math.cos(b) * out, Math.sin(b) * out);
      }
    });
  const steps = n * YOURS;
  scratch(q, l, 1.2, 0.36, () => {
    for (let i = 0; i < steps; i++) {
      if (i % YOURS === 0 || i % n === 0) continue;
      const out = broken ? (i / steps - 1) * MISSES : 0;
      q.moveTo(...at(i / steps, RADIUS + out + 3));
      q.lineTo(...at(i / steps, RADIUS + out + RIM - 3));
    }
  });
}

/** His corners are points, and yours are square. */
function marks(q: Ctx, l: Line, n: Corners): void {
  for (let i = 0; i < n; i++) corner(q, l, i / n, false, 0.62);
  for (let i = 0; i < YOURS; i++) corner(q, l, i / YOURS, true, 0.62);
}

/** One of them, by whose it is and where in the cycle it comes. */
export function corner(q: Ctx, l: Line, cycle: number, yours: boolean, alpha: number): void {
  const [x, y] = at(cycle, yours ? RADIUS : RADIUS + RIM);
  q.save();
  q.translate(x, y);
  q.rotate(angleOf(cycle) + Math.PI / 2);
  q.beginPath();
  if (yours) q.rect(-3.6, -3.6, 7.2, 7.2);
  else {
    q.moveTo(-5, 1);
    q.lineTo(0, -12);
    q.lineTo(5, 1);
    q.closePath();
  }
  q.fillStyle = css(l.color, alpha * l.bold);
  q.fill();
  q.restore();
}

/** How he found where his corners go, with a straight edge and a pair of compasses. Only one of these is right. */
function construction(q: Ctx, l: Line, n: Corners): void {
  const faint = (trace: () => void) => scratch(q, l, 0.9, 0.24, trace);
  const top: Pt = [0, -RADIUS];
  // Two lines through the middle, square to each other.
  faint(() => {
    q.moveTo(-RADIUS - 4, 0);
    q.lineTo(RADIUS + 4, 0);
    q.moveTo(0, -RADIUS - 4);
    q.lineTo(0, RADIUS + 4);
  });
  if (n === 5) {
    // From half way along one of them, down through the top; and what that cuts off is the side of a five.
    const half = RADIUS / 2;
    const [d, a] = [Math.hypot(half, RADIUS), Math.atan2(-RADIUS, half)];
    faint(() => q.arc(-half, 0, d, a - 0.16, 0.12));
    const side = Math.hypot(d - half, RADIUS);
    const b = Math.atan2(RADIUS, d - half);
    faint(() => q.arc(...top, side, b - 0.2, Math.PI - b + 0.42));
    faint(() => {
      q.moveTo(...top);
      q.lineTo(d - half, 0);
    });
    for (const x of [-half, d - half]) prick(q, l, [x, 0]);
  } else {
    // There is no way of making these. Half the side of a triangle is very nearly a seventh of the way round, and nine
    // sixteenths of the way out very nearly an eleventh. He steps it off, and at the end there is a bit over.
    const side = RADIUS * (n === 7 ? Math.sqrt(3) / 2 : 9 / 16);
    const step = (2 * Math.asin(side / RADIUS / 2)) / TAU;
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i * step);
      const next = Math.atan2(at((i + 1) * step)[1] - y, at((i + 1) * step)[0] - x);
      faint(() => q.arc(x, y, side, next - (n === 7 ? 0.42 : 0.5), next + 0.16));
    }
    if (n === 7)
      faint(() => {
        const [[ax, ay], [bx, by]] = [at(1 / 3), at(2 / 3)];
        q.moveTo(ax, ay);
        q.lineTo(bx, by);
      });
    patch(q, l, n * step);
  }
  prick(q, l, [0, 0]);
}

/** Where the point of the compasses stood. */
function prick(q: Ctx, l: Line, [x, y]: Pt): void {
  q.beginPath();
  q.arc(x, y, 1.9, 0, TAU);
  q.fillStyle = css(l.edge, 0.7);
  q.fill();
  q.beginPath();
  q.arc(x + 0.8, y + 0.8, 1.6, 0, TAU);
  q.fillStyle = css(l.color, 0.5);
  q.fill();
}

/** A strip of tape over the place where it doesn't quite close. */
function patch(q: Ctx, l: Line, end: number): void {
  const [x, y] = at((end + 1) / 2, RADIUS + RIM / 2);
  q.save();
  q.translate(x, y);
  q.rotate(-0.22);
  q.fillStyle = css(l.edge, 0.3);
  q.beginPath();
  q.moveTo(-19, -7);
  q.lineTo(18, -8);
  q.lineTo(20, 6);
  q.lineTo(-17, 8);
  q.fill();
  q.strokeStyle = css(l.color, 0.4);
  q.lineWidth = 1;
  q.stroke();
  q.restore();
}
