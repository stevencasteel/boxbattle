import type { Bell, Slab } from "../arena";
import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import { THORN, way } from "../path";
import { save } from "../save";
import { L, SIZE, T } from "../tuning";
import { LEFT, PETALS, type Shape, type Ward } from "../ward";
import { sleeper } from "./actors";
import { blob, box, cut, gouge, halo, ink, over, wander } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import { isDay } from "./scenery";
import { traceLetter } from "./wordmark";

/** Everything you stand on, bounce off, open or bleed on. */

export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export const seen = (v: View, x: number, y: number, w: number, h: number): boolean => x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0;
const hash = (i: number): number => Math.abs(Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1;

// --- plates ----------------------------------------------------------------------------------------------------

/** One plate, in the shape of whatever is being filled up behind it. Its outside is towards -y. */
export function plate(ctx: Ctx, shape: Shape, s: number): void {
  ctx.beginPath();
  if (shape === "moons") {
    ctx.arc(0, 0, s * 0.5, 0.1, Math.PI - 0.1, true);
    ctx.quadraticCurveTo(0, -s * 0.36, s * 0.5, s * 0.05);
  } else if (shape === "lanterns") ctx.ellipse(0, 0, s * 0.4, s * 0.5, 0, 0, TAU);
  else if (shape === "windows") {
    ctx.moveTo(-s * 0.34, s * 0.46);
    ctx.lineTo(-s * 0.34, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.44, 0, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.44, s * 0.34, -s * 0.1);
    ctx.lineTo(s * 0.34, s * 0.46);
  } else if (shape === "harp") gouge(ctx, 0, s * 0.62, -Math.PI / 2, s * 1.24, s * 0.26);
  else if (shape === "blooms" || shape === "rose") {
    ctx.moveTo(0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.05, -s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(0, -s * 0.3, s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.05, 0, s * 0.5);
  } else if (shape === "stars") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      const d = i % 2 ? s * 0.2 : s * 0.62;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
  } else if (shape === "square") {
    ctx.moveTo(-s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.4, s * 0.2);
    ctx.lineTo(-s * 0.4, s * 0.2);
  } else {
    const w = shape === "pipes" ? 0.24 : 0.17;
    ctx.moveTo(-s * w, s * 0.5);
    ctx.lineTo(-s * w, -s * 0.44);
    ctx.lineTo(0, -s * 0.58);
    ctx.lineTo(s * w, -s * 0.44);
    ctx.lineTo(s * w, s * 0.5);
  }
  ctx.closePath();
}

/** What is left to do, hung on the thing it will open. They go out as the scene fills up. */
function ring(ctx: Ctx, g: Game, x: number, y: number, w: Ward, r: number): void {
  const { theme: th } = g;
  halo(ctx, x, y, r * 2.6, w.hue, 0.26 + 0.05 * Math.sin(g.time * 2.4));
  const size = Math.min(26, (r * 5.4) / w.n);
  for (let i = 0; i < w.n; i++) {
    const a = ((i + 0.5) / w.n) * TAU;
    ctx.save();
    ctx.translate(x + Math.sin(a) * r, y - Math.cos(a) * r);
    ctx.rotate(a);
    const on = !g.alight(i);
    plate(ctx, w.shape, size * (on ? 1 : 0.8));
    if (on) ink(ctx, w.hue, 0.3);
    else {
      ctx.strokeStyle = css(mix(th.slab, w.hue, 0.5), 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// --- thorns ------------------------------------------------------------------------------------------------------

/** One row of thorns, from (0, 0) along x, pointing up. No two are the same length. */
function row(ctx: Ctx, th: Theme, len: number, tall: number, from = 0): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  const top = (i: number): [number, number] => [(i + 0.5) * w + (hash(i + from) - 0.5) * 6, -tall * (0.9 + hash(i * 3 + from + 1) * 0.16)];
  const fill = (color: RGB, half: 0 | 1, k: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y] = top(i);
      const [l, r] = [(i - 0.08) * w, (i + 1.08) * w];
      ctx.moveTo(x, y);
      // Bent a little, like something that grew.
      if (half) ctx.lineTo(lerp(x, (l + r) / 2 + 2, k), y * (1 - k) + 1);
      else ctx.quadraticCurveTo(lerp(x, l, k * 0.6) + 2, y * (1 - k * 0.55), lerp(x, l, k), y * (1 - k) + 1);
      ctx.lineTo(lerp(x, r, k), y * (1 - k) + 1);
      ctx.closePath();
    }
    ctx.fill();
  };
  const k = Math.min(0.66, 21 / tall);
  fill(th.spike, 0, 1);
  fill(mix(th.spike, [0, 0, 0], 0.3), 1, 1);
  fill(th.spikeTip, 0, k);
  fill(mix(th.spikeTip, BLOOD, 0.5), 1, k);
}

/** The thorns along the bottom of everything. */
export function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.rise < 0.01) return;
  const { theme: th } = g;
  const y = g.thorny + (1 - g.rise) * 90;
  if (y - 20 > v.y1) return;
  const first = Math.floor((v.x0 + L) / 23);
  // Another row behind, out of the light.
  ctx.save();
  ctx.translate(first * 23 - 11, y + 34);
  ctx.globalAlpha = 0.9;
  row(ctx, { ...th, spike: mix(th.spike, th.wall, 0.55), spikeTip: mix(th.spikeTip, th.wall, 0.62) }, 23 * 44, 56, first + 40);
  ctx.restore();
  // Thorns grow on something. Red all the way down would be a wall of danger where there is only a roof.
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, SIZE + 260);
  ink(ctx, th.slab, 0.4);
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, 62);
  ink(ctx, th.spike, 0.5);
  ctx.save();
  ctx.translate(first * 23, y + 41);
  row(ctx, th, 23 * 43, 51, first);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

export function thorns(ctx: Ctx, g: Game, v: View): void {
  for (const t of g.arena.thorns) {
    if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) continue;
    ctx.save();
    // Rooted in the face behind them.
    if (t.way === "u") ctx.translate(t.x, t.y + t.h);
    else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
    else if (t.way === "r") ctx.translate(t.x, t.y);
    else ctx.translate(t.x + t.w, t.y + t.h);
    ctx.rotate(TURN[t.way]);
    row(ctx, g.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4, t.w + t.h);
    ctx.restore();
  }
}

// --- saws --------------------------------------------------------------------------------------------------------

/** Round, because they turn; toothed, because they bite. */
export function wheels(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme: th } = g;
  for (const w of g.arena.wheels) {
    const x = lerp(w.px, w.x, alpha);
    const y = lerp(w.py, w.y, alpha);
    const { ax = 0, ay = 0, orbit = 0 } = w.def;
    const span = Math.max(ax, ay, orbit * 2) + w.r + 20;
    const hx = w.def.x + w.ox;
    const hy = w.def.y + w.oy;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    // The slot it runs in.
    const track = () => {
      ctx.beginPath();
      if (orbit) ctx.arc(hx, hy, orbit, 0, TAU);
      else {
        ctx.moveTo(hx - ax, hy - ay);
        ctx.lineTo(hx + ax, hy + ay);
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.5);
    ctx.lineWidth = 9;
    track();
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    track();
    const teeth = 11;
    const saw = (r: number, deep: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.quadraticCurveTo(Math.cos(a + 0.1) * (r - deep), Math.sin(a + 0.1) * (r - deep), Math.cos(a + 0.2) * (r - deep), Math.sin(a + 0.2) * (r - deep));
      }
      ctx.closePath();
    };
    const r = w.r * (1.18 + w.kick * 0.12);
    ctx.save();
    ctx.translate(x + 7, y + 11);
    ctx.rotate(w.a);
    saw(r, 10);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(w.a);
    saw(r + 6, 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
    ctx.fill();
    saw(r, 11);
    ink(ctx, mix(RED, BONE, clamp(w.kick * 3 - 2.2)), 0.42);
    ctx.restore();
    // The light stays where it is while it turns.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, TAU);
    ctx.clip();
    ctx.fillStyle = css(mix(RED, BONE, 0.4), 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, r, -2.9, -1.7);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.fillStyle = css(BLOOD, 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.1, 1.5);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    disc(ctx, 0, 0, w.r * 0.54);
    ink(ctx, BLOOD, 0.4);
    ctx.rotate(w.a);
    ctx.fillStyle = css(mix(BLOOD, INK, 0.45));
    for (let i = 0; i < 4; i++) {
      disc(ctx, Math.cos((i * TAU) / 4) * w.r * 0.36, Math.sin((i * TAU) / 4) * w.r * 0.36, w.r * 0.075);
      ctx.fill();
    }
    disc(ctx, 0, 0, w.r * 0.17);
    ink(ctx, BONE, 0.2);
    ctx.restore();
  }
}

// --- somewhere to stand -------------------------------------------------------------------------------------------

/** Card, thick enough to stand on, with its shadow on whatever is behind it. */
function board(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, tone: RGB, seed: number, v: View): void {
  if (w < 2) return;
  // Only the part in the window: some of these are very big.
  const x0 = Math.max(x, v.x0 - 60);
  const x1 = Math.min(x + w, v.x1 + 60);
  const y0 = Math.max(y, v.y0 - 60);
  const y1 = Math.min(y + h, v.y1 + 90);
  ctx.fillStyle = `rgb(0 0 0 / ${isDay(th) ? 0.12 : 0.3})`;
  ctx.fillRect(x0 + 8, y0 + 13, x1 - x0, y1 - y0);
  const amp = h < 40 ? 1.1 : 2;
  const path = () => {
    // The wobble belongs to the place and not to the piece that happens to be showing.
    const s = 24;
    const e = (q: number, k: number) => wander(q / s + seed + k * 17) * amp;
    for (let q = x0; q < x1; q += s) ctx.lineTo(q, y0 + (y0 === y ? 0 : e(q, 0)));
    ctx.lineTo(x1, y0);
    for (let q = y0; q < y1; q += s) ctx.lineTo(x1 + (q > y0 ? e(q, 1) : 0), q);
    for (let q = x1; q > x0; q -= s) ctx.lineTo(q, y1 + e(q, 2));
    for (let q = y1; q > y0; q -= s) ctx.lineTo(x0 + e(q, 3), q);
    ctx.closePath();
  };
  ctx.beginPath();
  path();
  ink(ctx, tone, isDay(th) ? 0.26 : 0.5);
}

/** The bright line that means you can stand on it, laid on by hand. */
function lip(ctx: Ctx, color: RGB, x: number, y: number, w: number): void {
  if (w < 4) return;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  const n = Math.max(2, Math.round(w / 34));
  for (let i = n; i >= 0; i--) ctx.lineTo(x + (i * w) / n, y + 4.6 + wander(x * 0.031 + i * 1.7) * 1.5);
  ctx.closePath();
  ctx.fill();
}

function block(ctx: Ctx, th: Theme, s: Slab, y: number, v: View): void {
  board(ctx, th, s.x, y, s.w, s.h, th.slab, s.w * 0.013 + s.h, v);
  if (s.w < 60 || s.h < 60) return;
  // The case of the organ: panels, so you can see how fast it goes by.
  const n = Math.max(1, Math.round(s.w / 92));
  const m = Math.max(1, Math.round(s.h / 170));
  const [pw, ph] = [s.w / n, s.h / m];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const x = s.x + i * pw + 12;
      const t = y + j * ph + 14;
      const [w, h] = [pw - 24, ph - 28];
      if (!seen(v, x, t, w, h)) continue;
      ctx.beginPath();
      cut(ctx, box(x, t, w, h), 1.2, i * 7 + j * 3);
      ctx.fillStyle = css(mix(th.slab, th.wall, 0.34));
      ctx.fill();
      over(ctx, "shade", 0.34);
      // Lit on the two edges that face the sun, and a slot down the middle.
      ctx.fillStyle = css(mix(th.slab, th.haze, 0.55), 0.7);
      ctx.fillRect(x, t + h - 2, w, 3);
      ctx.fillRect(x + w - 2, t, 3, h);
      ctx.fillStyle = css(mix(th.slab, INK, 0.62), 0.8);
      ctx.beginPath();
      gouge(ctx, x + w / 2, t + h * 0.16, Math.PI / 2, h * 0.68, 5.5);
      ctx.fill();
    }
  }
}

/** Where something is going to be. */
function promise(ctx: Ctx, th: Theme, hue: RGB, x: number, y: number, w: number, h: number, time: number): void {
  ctx.strokeStyle = css(mix(hue, th.text, 0.2), 0.62);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([9, 9]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = css(hue, 0.07);
  ctx.fillRect(x, y, w, h);
}

/** A skin stretched over a hole, and how much more of this it will take. */
function drum(ctx: Ctx, g: Game, s: Slab, y: number, v: View): void {
  const { theme: th } = g;
  const hue = LEFT[s.hits - 1];
  // One more layer hanging under it for each strike after the next, with a scalloped edge.
  for (let i = s.hits - 1; i > 0; i--) {
    const drop = s.h + i * 13;
    const w = 38;
    const edge = (dy: number) => {
      ctx.beginPath();
      ctx.moveTo(s.x + 3, y + 8);
      const n = Math.round((s.w - 6) / w);
      const each = (s.w - 6) / n;
      ctx.lineTo(s.x + 3, y + drop - 7 + dy);
      for (let k = 0; k < n; k++) ctx.quadraticCurveTo(s.x + 3 + (k + 0.5) * each, y + drop + 9 + dy, s.x + 3 + (k + 1) * each, y + drop - 7 + dy);
      ctx.lineTo(s.x + s.w - 3, y + 8);
      ctx.closePath();
    };
    edge(6);
    ctx.fillStyle = "rgb(0 0 0 / .26)";
    ctx.fill();
    edge(0);
    ink(ctx, mix(LEFT[i], th.slab, 0.12), 0.34);
  }
  halo(ctx, s.x + s.w / 2, y + s.h, s.w * 0.42, hue, 0.2 + 0.06 * Math.sin(g.time * 3.4));
  board(ctx, th, s.x, y, s.w, s.h, mix(th.slab, hue, 0.42), 5, v);
  ctx.beginPath();
  ctx.rect(s.x, y + 5, s.w, s.h - 5);
  over(ctx, "shine", 0.24);
  const hurt = 1 - s.hits / s.whole;
  // Cracks, from the middle out, more of them each time.
  ctx.strokeStyle = css(mix(th.slab, INK, 0.75));
  ctx.lineCap = "round";
  const n = 2 + Math.round(hurt * 9);
  for (let i = 0; i < n; i++) {
    const at = s.x + s.w * (0.16 + 0.68 * hash(i * 1.7 + s.x));
    let [x, q] = [at, y + (i % 2 ? 2 : s.h)];
    ctx.lineWidth = 2 + hurt * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, q);
    for (let k = 0; k < 4; k++) {
      x += (hash(i * 5 + k) - 0.5) * 34;
      q += ((i % 2 ? 1 : -1) * (s.h * (0.5 + hurt * 0.5))) / 4;
      ctx.lineTo(x, q);
    }
    ctx.stroke();
  }
  lip(ctx, th.edge, s.x, y, s.w);
  for (let i = 0; i < s.whole; i++) {
    const x = s.x + s.w / 2 + (i - (s.whole - 1) / 2) * 30;
    ctx.save();
    ctx.translate(x, y + s.h / 2 + 3);
    plate(ctx, g.ward.shape, 24);
    if (i < s.hits) ink(ctx, LEFT[i], 0.25);
    else {
      ctx.strokeStyle = css(INK, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function slabs(ctx: Ctx, g: Game, v: View): void {
  const { theme: th, lock } = g;
  for (const s of g.arena.slabs) {
    const y = s.y + s.dip;
    if (s.needs && s.span && !g.arena.opened.has(s.needs)) {
      const x = s.x - s.span / 2;
      if (seen(v, x, y, s.span, s.h)) promise(ctx, th, g.ward.hue, x, y, s.span, s.h, g.time);
      continue;
    }
    if (!seen(v, s.x - 80, y - 10, s.w + 160, s.h + (s.sinks ? SIZE : 20))) continue;
    if (s.glide && !s.leaving) {
      // The rail it runs on.
      const home = s.tx + s.tw / 2;
      const reach = Math.abs(s.glide) + s.tw / 2;
      ctx.fillStyle = css(th.wall, 0.5);
      ctx.fillRect(home - reach, y + 3, reach * 2, 8);
      ctx.fillStyle = css(th.text, 0.2);
      ctx.fillRect(home - reach, y + 6, reach * 2, 2);
      for (const d of [-1, 1]) {
        disc(ctx, home + d * reach, y + 7, 6);
        ctx.fill();
      }
    }
    if (s.sinks && !s.leaving) {
      // A piston: anything on a post like this is going down.
      board(ctx, th, s.x + s.w / 2 - 8, y + s.h, 16, SIZE, mix(th.slab, th.wall, 0.45), 3, v);
      ctx.fillStyle = css(th.edge, 0.4 + 0.5 * clamp(s.sunk / 60));
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2 - 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2 + 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2, y + s.h + 19);
      ctx.fill();
    }
    if (s.id === "drum") {
      drum(ctx, g, s, y, v);
      continue;
    }
    if (s.id === "block" || s.id === "door") {
      block(ctx, th, s, y, v);
      if (s.id === "door") {
        const shut = !g.arena.opened.has(s.needs!);
        ctx.beginPath();
        ctx.rect(s.x, y, s.w, s.h);
        ctx.strokeStyle = css(mix(th.slab, g.ward.hue, shut ? 0.62 : 0.3));
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      if (s.bare) continue;
    } else {
      board(ctx, th, s.x, y, s.w, s.h, th.slab, s.id.charCodeAt(0), v);
      if (s.solid && s.w > 60) {
        // Ground: something under it.
        ctx.beginPath();
        ctx.rect(s.x, y + 26, s.w, s.h - 26);
        over(ctx, "shade", isDay(th) ? 0.07 : 0.32);
        ctx.fillStyle = css(mix(th.slab, INK, 0.5), isDay(th) ? 0.2 : 0.5);
        ctx.beginPath();
        for (let i = 0; i < s.w / 30; i++) gouge(ctx, s.x + 8 + hash(i + s.id.charCodeAt(0)) * (s.w - 60), y + 14 + hash(i * 2.3) * 30, 0, 26 + hash(i * 3.1) * 34, 2.2, 2);
        ctx.fill();
      } else if (s.w > 30) {
        ctx.beginPath();
        ctx.rect(s.x, y + s.h * 0.62, s.w, s.h * 0.4);
        over(ctx, "shade", 0.7);
      }
    }
    lip(ctx, th.edge, s.x, y, s.w);
  }
  if (lock?.opens && lock.at && !g.arena.opened.has(lock.opens) && seen(v, lock.at.x - 90, lock.at.y - 90, 180, 180)) ring(ctx, g, lock.at.x, lock.at.y, lock.ward, 42);
}

// --- bells --------------------------------------------------------------------------------------------------------

function letter(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  ctx.save();
  ctx.translate(b.x, b.y - b.lift + b.h / 2);
  ctx.rotate(b.a);
  // Falling letters stretch; landed ones squash from the foot up.
  const fall = b.lift > 0 ? Math.min(0.22, -b.liftV / 9000) : 0;
  ctx.scale(1 + b.sq * 0.8 - fall * 0.6, 1 - b.sq + fall);
  ctx.translate(0, -b.h / 2);
  const shape = (dx: number, dy: number) => {
    ctx.beginPath();
    traceLetter(ctx, b.letter!, -b.w / 2 + dx, -b.h / 2 + dy, b.w);
  };
  shape(b.w * 0.045, b.w * 0.07);
  ctx.fillStyle = css(mix(th.slab, INK, 0.2), 0.36);
  ctx.fill("evenodd");
  shape(0, 0);
  // Yours for as long as its pipe is.
  const mine = b.marks.length ? g.organ.glow[b.marks[0]] : 0;
  ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : Math.max(b.ring, mine)));
  ctx.fill("evenodd");
  // Pulled off a wooden block that has seen a lot of use.
  ctx.save();
  ctx.clip("evenodd");
  ctx.beginPath();
  ctx.rect(-b.w, -b.h, b.w * 2, b.h * 2);
  over(ctx, "bare", 0.3);
  over(ctx, "gleam", 0.12);
  ctx.restore();
  if (b.letter === "O" && b.w > 100 && !b.falling) {
    const c = b.w * 0.34;
    ctx.beginPath();
    ctx.rect(-c / 2, -c / 2, c, c);
    ink(ctx, mix(th.field, th.slab, 0.14), 0.12);
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(-c / 2, -c / 2, c, c * 0.09);
    ctx.fillRect(-c / 2, -c / 2, c * 0.07, c);
    sleeper(ctx, c, g.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1), g.player.x - b.x, g.player.y - b.y, save.wins > 0);
  }
  ctx.restore();
}

/** Somewhere it goes next, and after that. */
function rail(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  const { hue } = g.ward;
  const stops = b.rail!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, color, a] of [[9, th.wall, 0.45], [2.5, hue, 0.5]] as const) {
    ctx.strokeStyle = css(color, a * b.born);
    ctx.lineWidth = w;
    ctx.beginPath();
    stops.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  }
  stops.forEach(([x, y], i) => {
    if (i <= b.at) return;
    disc(ctx, x, y, i === b.at + 1 ? 15 + Math.sin(g.time * 6) * 1.5 : 11);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.85);
    ctx.fill();
    ctx.strokeStyle = css(hue, i === b.at + 1 ? 1 : 0.55);
    ctx.lineWidth = i === b.at + 1 ? 3.5 : 2.5;
    ctx.stroke();
  });
}

/** How far out layer `i` of a bell comes. The one in the middle is the bell. */
const REACH = [21, 31, 41] as const;

/**
 * One layer of paper petals, folded shut round what is inside. There is one for each strike it will take
 * after the next, each its own colour and size; they go round slowly, each the other way from the last.
 */
function petals(ctx: Ctx, i: number, turn: number, flash: number, dull: number, th: Theme): void {
  const n = PETALS[i];
  const [r, color] = [REACH[i], mix(mix(LEFT[i], th.field, dull * 0.45), BONE, flash * 0.6)];
  const half = Math.PI / n;
  const trace = () => {
    for (let k = 0; k < n; k++) {
      const a = turn + k * half * 2;
      if (!k) ctx.moveTo(Math.cos(a - half) * r * 0.8, Math.sin(a - half) * r * 0.8);
      ctx.bezierCurveTo(Math.cos(a - half * 0.8) * r * 1.16, Math.sin(a - half * 0.8) * r * 1.16, Math.cos(a + half * 0.8) * r * 1.16, Math.sin(a + half * 0.8) * r * 1.16, Math.cos(a + half) * r * 0.8, Math.sin(a + half) * r * 0.8);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 7);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ink(ctx, color, 0.3);
  // Folds, and the dark it is folded round.
  ctx.strokeStyle = css(mix(color, INK, 0.5), 0.75);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = turn + (k * 2 + 1) * half;
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
  }
  ctx.stroke();
  disc(ctx, 0, 0, REACH[i - 1] + 2.5);
  ctx.fillStyle = css(mix(color, INK, 0.72));
  ctx.fill();
}

export function bells(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g;
  const { hue } = g.ward;
  for (const b of g.arena.bells) if (b.rail && b.born > 0 && seen(v, Math.min(...b.rail.map((p) => p[0])) - 20, Math.min(...b.rail.map((p) => p[1])) - 20, 2000, 2000)) rail(ctx, g, b);
  // Once it is open, or he is, a bell is only something to bounce on.
  const counted = g.exposed || (!!g.lock?.opens && g.arena.opened.has(g.lock.opens));
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
    if (b.letter) {
      letter(ctx, g, b);
      continue;
    }
    // Hung on a thread from the ceiling; a circle, because circles are safe.
    const y = lerp(b.hook, b.y, easeOut(b.born));
    // How many layers there are round it, and how much of its spring it has got back.
    const layers = b.beads > 1 ? b.beads - 1 : 0;
    const full = b.rest > 0 ? 1 - b.rest / b.spent : 1;
    const r = (layers ? 15 : b.beads ? 23 : 20) + b.ring * 5;
    // One with a piece of its own wears the mark of it, and is the brightest thing about until it has been rung.
    const counts = !counted && b.marks.length > 0;
    const rung = counts && b.marks.every((i) => g.alight(i));
    const due = counts && !rung;
    const flicker = rung && b.marks.includes(g.waning) ? 0.5 + 0.5 * Math.sin(g.time * 26) : 0;
    const beat = due ? 0.5 + 0.5 * Math.sin(g.time * 3.4 - b.x * 0.01) : 0;
    if (b.beads) halo(ctx, b.x, y, 84 + layers * 26 + b.ring * 60 + beat * 14, LEFT[layers], 0.5 + beat * 0.16);
    else halo(ctx, b.x, y, 74 + b.ring * 70 + beat * 16, rung || due ? hue : b.rest > 0 ? th.haze : mix(th.text, hue, 0.12), (due ? 0.34 + beat * 0.14 : rung ? 0.12 : b.rest > 0 ? 0.1 : 0.2) + b.ring * 0.4);
    ctx.save();
    ctx.translate(b.x, b.hook);
    ctx.rotate(b.a);
    ctx.strokeStyle = css(th.text, 0.26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!b.rail) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-b.av * 3, (y - b.hook) / 2, 0, y - b.hook - 20);
    }
    if (b.hook !== T && !b.rail) {
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
    }
    ctx.stroke();
    ctx.translate(0, y - b.hook);
    ctx.scale(1 + b.sq, 1 - b.sq);
    for (let i = layers; i > 0; i--) {
      // Those that are left jump when one goes.
      const pop = 1 + b.ring * 0.16 + beat * 0.03;
      ctx.save();
      ctx.scale(pop, pop);
      petals(ctx, i, g.time * (i % 2 ? 0.5 : -0.36) + i, b.ring, 1 - full, th);
      ctx.restore();
    }
    disc(ctx, 6, 9, r);
    ctx.fillStyle = `rgb(0 0 0 / ${isDay(th) ? 0.14 : 0.3})`;
    ctx.fill();
    if (b.rest > 0) {
      // Spent. It fills again from the bottom.
      disc(ctx, 0, 0, r);
      ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(rung ? hue : th.text, 0.45);
      ctx.fillRect(-30, r - full * r * 2, 60, 80);
      ctx.restore();
      ctx.strokeStyle = css(rung ? hue : th.text, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.beginPath();
      blob(ctx, 0, 0, r, 0.7, b.y * 0.01);
      ink(ctx, rung ? mix(mix(th.field, hue, 0.5), BONE, flicker * 0.7) : th.text, 0.24, isDay(th) ? "bare" : "worn");
      // A round thing, lit from the left; then the slot and the hole that make it a bell.
      const low = isDay(th) ? BONE : INK;
      ctx.fillStyle = css(low, 0.17);
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.9, 2.3);
      ctx.quadraticCurveTo(r * 0.36, r * 0.36, Math.cos(-0.9) * r, Math.sin(-0.9) * r);
      ctx.fill();
      if (counts && !b.beads && !b.rail) {
        // Its mark: cut into it, and full of light once it has been rung.
        ctx.beginPath();
        plate(ctx, g.ward.shape, r * 1.15);
        if (rung) ink(ctx, mix(hue, BONE, 0.35 + b.ring * 0.4), 0.1);
        else {
          ctx.fillStyle = css(mix(th.field, hue, 0.3));
          ctx.fill();
        }
        ctx.strokeStyle = css(rung ? hue : mix(th.wall, hue, 0.4), rung ? 1 : 0.9);
        ctx.lineWidth = 3;
        disc(ctx, 0, 0, r + 1);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = css(low, 0.34);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, r * 0.1);
      ctx.quadraticCurveTo(0, r * 0.36, r * 0.92, r * 0.1);
      ctx.stroke();
      ctx.fillStyle = css(low, 0.72);
      disc(ctx, 0, r * 0.34, r * 0.15);
      ctx.fill();
      ctx.fillRect(-1.4, r * 0.36, 2.8, r * 0.5);
    }
    ctx.restore();
    if (b.count) {
      // Beads: this many more.
      for (let i = 0; i < b.count; i++) {
        const a = Math.PI / 2 - (i - (b.count - 1) / 2) * 0.4;
        const [px, py] = [b.x + Math.cos(a) * 56, y + Math.sin(a) * 56];
        disc(ctx, px, py, 7.5);
        ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
        ctx.fill();
        if (i < b.beads) {
          disc(ctx, px, py, 6.5);
          ink(ctx, LEFT[i], 0.2);
        } else {
          ctx.strokeStyle = css(LEFT[i], 0.4);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }
}

/** Stuck? This is the way: your own arc from one thing to the next, in your colour. */
export function trail(ctx: Ctx, g: Game, v: View): void {
  const { path, leg } = g.road!;
  if (path.dy > 0) return;
  const stops = way(path, leg);
  ctx.fillStyle = css(g.theme.lit, 0.5);
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 330 || !seen(v, Math.min(a.x, b.x), b.y - 200, Math.abs(b.x - a.x), 400)) continue;
    const rise = Math.max(40, 120 - Math.max(0, a.y - b.y) / 2);
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      // They run along it, so you can see which way.
      const near = 1 - Math.abs((((g.time * 1.1 - i - t) % 3) + 3) % 3 - 0.5);
      disc(ctx, lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 58 - 4 * rise * t * (1 - t), 3 + 2.5 * Math.max(0, near));
      ctx.fill();
    }
  }
}
