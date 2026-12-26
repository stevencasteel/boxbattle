import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, newCanvas, type Ctx } from "@/art/paper/pen";
import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import type { Pipe, Way } from "@/game/king/king";
import { AMBER, BLOOD, BONE, INK, RED, css, mix } from "@/game/palette";
import { LANE_W, SIZE, SPIKE_Y, T, laneX } from "@/game/tuning";
import { wander } from "@/engine/noise";

/** What is about to happen. */

/** The light off his chords: as big as the window, and there are three of them at once. So they are put together very small, and laid on it once. */
const SMALL = 104;
let glow: { c: HTMLCanvasElement; q: Ctx; like: number } | null = null;

function glare(ctx: Ctx, pipes: readonly Pipe[]): void {
  let like = 0;
  for (const p of pipes) if (p.t >= p.warn) like = like * 9 + p.lane + 1 + fading(p);
  if (!like) return;
  if (!glow) {
    const [c, q] = newCanvas(SMALL, SMALL);
    q.scale(SMALL / SIZE, SMALL / SIZE);
    glow = { c, q, like: 0 };
  }
  const { c, q } = glow;
  if (glow.like !== like) {
    glow.like = like;
    q.clearRect(0, 0, SIZE, SIZE);
    for (const p of pipes) if (p.t >= p.warn) halo(q, laneX(p.lane) + LANE_W / 2, SIZE / 2, SIZE * 0.62, RED, 0.3 * fading(p));
  }
  ctx.drawImage(c, 0, 0, SIZE, SIZE);
}

/** How far through going off one is, and how much there is left of it. */
const through = (p: Pipe): number => (p.t - p.warn) / (p.fire + 0.16);
function fading(p: Pipe): number {
  const t = through(p);
  return t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38;
}

/** The two inks of a chord, each with how unevenly it went on already in it, because each covers a whole lane. */
let inks: { red: CanvasPattern; blood: CanvasPattern } | null = null;
function inked(ctx: Ctx): NonNullable<typeof inks> {
  const make = (work: (q: Ctx) => void) => {
    // As big as the larger of the textures, so that it goes on meeting itself.
    const [c, q] = newCanvas(512, 512);
    q.rect(0, 0, 512, 512);
    work(q);
    return ctx.createPattern(c, "repeat")!;
  };
  return (inks ??= {
    red: make((q) => {
      ink(q, RED, 0.4);
      inkOver(q, "shine", 0.1);
    }),
    blood: make((q) => ink(q, BLOOD, 0.3, "bare")),
  });
}

/** His chords: a lane fills with amber from the floor, and when it is full it speaks. */
export function pipesOfWar(ctx: Ctx, g: Game): void {
  const { pipes } = g.king;
  if (!pipes.length) return;
  glare(ctx, pipes);
  for (const p of pipes) {
    const x = laneX(p.lane) + 5;
    const w = LANE_W - 10;
    if (p.t < p.warn) {
      const t = p.t / p.warn;
      const h = (SIZE - T) * easeOut(t);
      ctx.fillStyle = css(AMBER, t > 0.86 ? 0.5 : 0.13);
      ctx.fillRect(x, SIZE - h, w, h);
      ctx.fillStyle = css(AMBER);
      ctx.fillRect(x, T, 3, SIZE);
      ctx.fillRect(x + w - 3, T, 3, SIZE);
      ctx.fillRect(x, SIZE - h, w, 8);
    } else {
      const t = through(p);
      const k = fading(p);
      const ww = w * k;
      // Laid on so hard and fast that it has barely stayed inside the lines. Red all the way across, because all
      // of it hurts, and torn into points, so that it says so without the red.
      const bar = (wide: number, tooth: number, rough: number, k0: number) => {
        const m = x + w / 2;
        const s = Math.floor(p.t * 24) * 3.7 + p.lane * 11 + k0;
        const edge = (i: number, side: number) => wide / 2 - (i % 2) * tooth + wander((i * 30) / 34 + s + side) * rough;
        const n = Math.ceil((SIZE - T + 20) / 30);
        ctx.beginPath();
        for (let i = 0; i <= n; i++) ctx.lineTo(m - edge(i, 0), T - 10 + i * 30);
        for (let i = n; i >= 0; i--) ctx.lineTo(m + edge(i + 1, 50), T - 10 + i * 30);
        ctx.closePath();
      };
      bar(ww, 11 * k, 3 * k, 0);
      ctx.strokeStyle = css(INK);
      ctx.lineWidth = 9 * k;
      ctx.stroke();
      const { red, blood } = inked(ctx);
      ctx.fillStyle = red;
      ctx.fill();
      // The force of it, down the middle: deeper, never paler.
      bar(ww * 0.24 * (1 - t * 0.6), ww * 0.1, 5 * k, 7);
      ctx.fillStyle = blood;
      ctx.fill();
    }
  }
}

/** What he is swinging on. It is only thread, and he is not light. */
export function thread(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  if (!k.thread) return;
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  const give = clamp(Math.abs(k.vx) / 900) * 26 * -Math.sign(k.vx);
  for (const [w, c, a] of [
    [8, INK, 0.3],
    [3.5, g.backdrop.theme.text, 0.85],
  ] as const) {
    ctx.strokeStyle = css(c, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(k.thread.x, k.thread.y);
    ctx.quadraticCurveTo((k.thread.x + x) / 2 + give, (k.thread.y + y) / 2, x, y);
    ctx.stroke();
  }
  ctx.fillStyle = css(g.backdrop.theme.text);
  disc(ctx, k.thread.x, k.thread.y + 5, 9);
  ctx.fill();
}

/** What there is of it that has gone round him. */
export function wound(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  if (k.tangle < 0.04) return;
  ctx.save();
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha));
  ctx.lineCap = "round";
  const turns = Math.ceil(k.tangle * 5);
  for (const [w, c, a] of [
    [7, INK, 0.3],
    [3, g.backdrop.theme.text, 0.9],
  ] as const) {
    ctx.strokeStyle = css(c, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < turns; i++) {
      // Across the front of him from edge to edge, no two the same way.
      const b = k.body.spin + i * 1.27;
      const o = wander(i * 5.3) * 0.5;
      const [x0, y0] = [Math.cos(b) * k.r * 1.02, Math.sin(b) * k.r * 1.02];
      const [x1, y1] = [Math.cos(b + 2.7 + o) * k.r * 1.02, Math.sin(b + 2.7 + o) * k.r * 1.02];
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(-y0 * 0.45 * (i % 2 ? 1 : -1), x0 * 0.45 * (i % 2 ? 1 : -1), x1, y1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Too fast to count his teeth: only where they have been. */
export function whirl(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  const fast = clamp((Math.abs(k.body.spinSpeed) - 13) / 14);
  if (fast <= 0) return;
  ctx.save();
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha));
  ctx.rotate(k.body.spin);
  ctx.lineCap = "butt";
  for (let i = 0; i < 9; i++) {
    const from = (i / 9) * TAU;
    ctx.strokeStyle = css(i % 3 ? RED : BONE, (i % 3 ? 0.6 : 0.4) * fast);
    ctx.lineWidth = 2 + (i % 4) * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, k.r * (0.86 + ((i * 5) % 9) * 0.036), from, from + (0.35 + (i % 3) * 0.2) * (0.5 + fast));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Where he is about to go: all of it, as wide as he is. It fills from his end, with arrows running along the
 * part that is full. When it clicks it has stopped moving, and when it is full he goes.
 */
export function warnings(ctx: Ctx, g: Game): void {
  const w = g.king.warning;
  if (w) for (const way of w.ways) lane(ctx, g, way, w.t, w.locked);
  for (const s of g.shots) {
    if (s.mode !== "hang") continue;
    const t = clamp(s.age / s.wait);
    lane(
      ctx,
      g,
      {
        pts: [
          [s.x, T],
          [s.x, g.arena.groundAt(s.x) ?? SPIKE_Y],
        ],
        w: 58,
      },
      t,
      t > 0.7
    );
  }
}

export function lane(ctx: Ctx, g: Game, { pts, w }: Way, t: number, locked: boolean): void {
  const n = pts.length;
  const at: number[] = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = at[n - 1];
  if (long < 2) return;
  const loop = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 2;
  /** So far along it, and which way it is going there. */
  const point = (d: number): [number, number, number] => {
    let i = 1;
    while (i < n - 1 && at[i] < d) i++;
    const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  const trace = (to: number) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => at[i] <= to && ctx.lineTo(x, y));
    const [x, y] = point(to);
    ctx.lineTo(x, y);
  };
  const kick = locked ? Math.exp(-Math.max(0, t - 0.62) * 9) : 0;
  const flash = t > 0.88 ? 0.5 + 0.5 * Math.sin(g.time * 70) : 0;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = loop ? "butt" : "round";
  trace(long);
  ctx.strokeStyle = css(AMBER, locked ? 0.2 : 0.11);
  ctx.lineWidth = w;
  ctx.stroke();
  trace(long * easeOut(clamp(t / 0.94)));
  ctx.strokeStyle = css(mix(AMBER, BONE, flash * 0.7), (locked ? 0.34 : 0.2) + flash * 0.25);
  ctx.lineWidth = w - 8;
  ctx.stroke();
  // Both sides of it, drawn by hand.
  ctx.strokeStyle = css(mix(AMBER, BONE, kick * 0.6));
  ctx.lineWidth = (locked ? 6 : 3) + kick * 7;
  ctx.lineCap = "round";
  const steps = Math.max(2, Math.ceil(long / 26));
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const [x, y, a] = point((i / steps) * long);
      const o = side * (w / 2 + wander(i * 1.7 + side) * 1.6 + kick * 9);
      ctx.lineTo(x - Math.sin(a) * o, y + Math.cos(a) * o);
    }
    ctx.stroke();
  }
  if (!loop) {
    // This is where he stops.
    const [x, y, a] = point(long);
    ctx.beginPath();
    ctx.arc(x, y, w / 2 + kick * 9, a - Math.PI / 2, a + Math.PI / 2);
    ctx.stroke();
  }
  // Arrows, hurrying.
  const size = Math.min(17, w * 0.24);
  ctx.lineWidth = Math.max(4, size * 0.42);
  ctx.lineJoin = "miter";
  const gap = Math.max(58, size * 5);
  for (let d = (g.time * (locked ? 420 : 150)) % gap; d < long * easeOut(clamp(t / 0.94)) - size; d += gap) {
    const [x, y, a] = point(d);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    ctx.strokeStyle = css(mix(AMBER, BONE, 0.35), locked ? 0.95 : 0.7);
    ctx.beginPath();
    ctx.moveTo(x - c * size - q * size, y - q * size + c * size);
    ctx.lineTo(x + c * size * 0.4, y + q * size * 0.4);
    ctx.lineTo(x - c * size + q * size, y - q * size - c * size);
    ctx.stroke();
  }
  ctx.restore();
}
