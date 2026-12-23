import { TAU, clamp, overshoot } from "@/engine/math";
import { BONE, INK, THEMES, css, mix, type RGB, type Theme } from "@/game/palette";
import { FAR, SIZE, SUN } from "@/game/tuning";
import { pressAt, type Tones } from "./cutouts";
import { rng } from "@/engine/noise";
import { blob, gouge, halo, ink, over, sheet } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";
import { PLACES, nothing, type Mark, type Place } from "./places";

/**
 * Every place is a pop-up book: a sky with the sun in it, and then sheets of card standing one behind another,
 * from something a very long way off to the edges of whatever you are looking through. Each is printed once
 * and kept. They go by at different speeds, so the world has a depth to it even though the window never moves
 * in or out. What is on each of them is in places.ts.
 *
 * Pale things are far away and dark things are close, by a good step from each sheet to the next, because the
 * air between them is what you are really looking at. What you play on is brighter than any of it.
 */

/** How fast each sheet goes by. */
export const SPEED = { deep: 0.12, far: FAR, mid: 0.5, near: 0.75, front: 1.25, close: 1.6 } as const;
export type Depth = keyof typeof SPEED;
/** How much each of them stirs in the draught. */
const DRIFT: Record<Depth, number> = { deep: 0, far: 2, mid: 4, near: 6, front: 11, close: 14 };
/** And how far it slides as you cross the room, when the window can't. */
const LEAN: Record<Depth, number> = { deep: 1, far: 3, mid: 6, near: 10, front: 15, close: 21 };
/** Seconds after the page is turned that each begins to stand up, and how long it takes. */
const RISE: Record<Depth, number> = { deep: 0.06, far: 0.13, mid: 0.23, near: 0.33, front: 0.4, close: 0.42 };
const UNFOLD = 0.6;
/** The farthest and the closest are out of focus, and so don't need printing very finely. */
const GRAIN: Record<Depth, number> = { deep: 0.6, far: 1, mid: 1, near: 1, front: 1, close: 0.17 };
/** Printed a little below the bottom of the window, for when it shakes. */
const BLEED = 30;

export const isDay = (th: Theme) => th.field[1] > 170;
const BLACK: RGB = [0, 0, 0];

/** How much light there still is in the air. Less at every corner, and it comes back on the way down. */
const AIR = new Map<Theme, number>([
  [THEMES.one, 0.9],
  [THEMES.up, 0.74],
  [THEMES.upB, 0.66],
  [THEMES.upC, 0.58],
  [THEMES.two, 0.7],
  [THEMES.twoB, 0.7],
  [THEMES.right, 0.62],
  [THEMES.rightB, 0.6],
  [THEMES.three, 0.7],
  [THEMES.threeB, 0.7],
  [THEMES.threeC, 1.6],
  [THEMES.down, 0.46],
  [THEMES.downB, 0.4],
]);
const airOf = (th: Theme) => AIR.get(th) ?? 1;

// --- printing ----------------------------------------------------------------------------------------------------

export function tones(th: Theme, depth: Depth): Tones {
  const day = isDay(th);
  const air = airOf(th);
  const body = day
    ? mix(
        mix(th.field, th.slab, { deep: 0.12, far: 0.24, mid: 0.42, near: 0.62, front: 0.95, close: 1 }[depth]),
        th.tint,
        { deep: 0.34, far: 0.24, mid: 0.1, near: 0, front: 0, close: 0 }[depth]
      )
    : {
        deep: mix(mix(th.field, th.haze, 0.5 * air), th.tint, 0.1),
        far: mix(mix(th.field, th.haze, 0.22 * air), th.tint, 0.09),
        mid: mix(th.field, th.wall, 0.4),
        near: mix(th.wall, th.field, 0.14),
        front: mix(th.wall, BLACK, 0.36),
        close: mix(th.wall, BLACK, 0.66),
      }[depth];
  // The farther away, the less there is to choose between its light side and its dark.
  return {
    th,
    day,
    body,
    lit: day
      ? mix(body, th.haze, 0.55)
      : mix(body, mix(th.haze, th.tint, 0.3), { deep: 0.2, far: 0.3, mid: 0.3, near: 0.2, front: 0.1, close: 0 }[depth]),
    dim: day
      ? mix(body, mix(th.slab, INK, 0.3), 0.26)
      : mix(body, BLACK, { deep: 0.1, far: 0.22, mid: 0.36, near: 0.4, front: 0.4, close: 0 }[depth]),
    glow: day ? th.haze : mix(th.haze, BONE, 0.3),
    tint: th.tint,
  };
}

/** Rings of card round the sun, each a little darker than the last, and worked over with a gouge. */
function sky(th: Theme): HTMLCanvasElement {
  const [c, q] = sheet(SIZE * scale, SIZE * scale);
  q.scale(scale, scale);
  const r = rng(41);
  const day = isDay(th);
  const deep = day ? mix(th.field, th.tint, 0.3) : mix(th.field, th.haze, 0.62 * airOf(th));
  q.fillStyle = css(deep);
  q.fillRect(0, 0, SIZE, SIZE);
  const rings = 8;
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    const R = 1120 * (1 - u) ** 1.25 + 214;
    const tone = mix(deep, day ? th.haze : mix(th.haze, BONE, 0.24 * airOf(th)), u ** 1.3);
    q.save();
    q.shadowColor = `rgb(0 0 0 / ${day ? 0.1 : 0.24})`;
    q.shadowBlur = 22 * scale;
    q.beginPath();
    blob(q, SUN.x, SUN.y, R, 13, i * 3 + 1);
    q.fillStyle = css(tone);
    q.fill();
    q.restore();
    // Strokes that go round with it.
    for (const [color, n, a] of [
      [mix(tone, day ? th.tint : BLACK, 0.3), R / 7, 0.4],
      [mix(tone, day ? BONE : th.haze, 0.5), R / 12, 0.42],
    ] as const) {
      q.fillStyle = css(color, a);
      q.beginPath();
      for (let k = 0; k < n; k++) {
        const t = r() * TAU;
        const d = R - 12 - r() ** 1.6 * 110;
        gouge(q, SUN.x + Math.cos(t) * d, SUN.y + Math.sin(t) * d, t + Math.PI / 2, 26 + r() * 56, 1.6 + r() * 2, d * 0.02);
      }
      q.fill();
    }
  }
  // Down the middle, where the two pages meet.
  for (const [x, w, color] of [
    [486, 14, BLACK],
    [500, 5, day ? BONE : th.haze],
  ] as const) {
    const g = q.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, css(color, 0));
    g.addColorStop(1, css(color, day ? 0.05 : 0.22));
    q.fillStyle = g;
    q.fillRect(x, 0, w, SIZE);
  }
  q.beginPath();
  q.rect(0, 0, SIZE, SIZE);
  over(q, "worn", day ? 0.1 : 0.32);
  over(q, "bare", day ? 0.4 : 0.05);
  return c;
}

/** Mist: every sheet is paler towards its foot, so that the one in front of it always has something to stand against. */
const MIST: Record<Depth, number> = { deep: 0.55, far: 0.5, mid: 0.34, near: 0, front: 0, close: 0 };
/** How strongly the edges that face the sun catch it. */
const RIM: Record<Depth, number> = { deep: 0.22, far: 0.4, mid: 0.6, near: 0.55, front: 0.4, close: 0 };

/** A thin line of light along every edge on the side the sun is. Worked out at half the size: it is soft anyway. */
function rim(c: HTMLCanvasElement, q: Ctx, th: Theme, depth: Depth, k: number, tiles: readonly (readonly [number, number])[]): void {
  const [w, h] = [Math.round(c.width / 2), Math.round(c.height / 2)];
  const [solid, s] = sheet(w, h);
  s.drawImage(c, 0, 0, w, h);
  // Only what is card, and not the shadows it throws: anything half there is soon gone if you multiply it by itself.
  s.globalCompositeOperation = "destination-in";
  for (let i = 0; i < 3; i++) s.drawImage(solid, 0, 0);
  const [edge, e] = sheet(w, h);
  e.drawImage(solid, 0, 0);
  e.globalCompositeOperation = "destination-out";
  for (const [x, y] of tiles) e.drawImage(solid, 1.2 * k + x * w, 1.5 * k + y * h);
  e.globalCompositeOperation = "source-in";
  const [sx, sy] = [(SUN.x * k) / 2, (SUN.y * k) / 2];
  const g = e.createRadialGradient(sx, sy, 0, sx, sy, 550 * k);
  const color = isDay(th) ? BONE : mix(th.haze, BONE, 0.45);
  g.addColorStop(0, css(color));
  g.addColorStop(1, css(color, PLACES.get(th)!.wrap ? 0.7 : 0.25));
  e.fillStyle = g;
  e.fillRect(0, 0, w, h);
  q.globalAlpha = RIM[depth] * (isDay(th) ? 1 : 0.4 + Math.min(1, airOf(th)) * 0.6);
  q.drawImage(edge, 0, 0, c.width, c.height);
  q.globalAlpha = 1;
}

/** Does it come round again, and which way? */
const joins = (place: Place, depth: Depth): [boolean, boolean] => [place.wrap === "x" || !!place.drift?.[depth], place.wrap === "y"];

/** One sheet, with everything on it that sticks out over an edge coming back in at the other. */
function press(th: Theme, place: Place, depth: Depth): HTMLCanvasElement {
  const paint = place[depth];
  const [across, down] = joins(place, depth);
  const k = scale * GRAIN[depth];
  const tall = down ? SIZE : SIZE + BLEED;
  const [c, q] = sheet(SIZE * k, tall * k);
  if (paint === nothing) return c;
  pressAt(k);
  q.scale(k, k);
  for (const ox of across ? [-SIZE, 0, SIZE] : [0]) {
    for (const oy of down ? [-SIZE, 0, SIZE] : [0]) {
      q.save();
      q.translate(ox, oy);
      paint(q, tones(th, depth), rng(depth.length * 31 + 7));
      q.restore();
    }
  }
  q.setTransform(1, 0, 0, 1, 0, 0);
  const tiles = [0, -1].flatMap((x) => [0, -1].map((y) => [x, y] as const)).filter(([x, y]) => (across || !x) && (down || !y));
  finish(c, q, th, depth, k, down ? 0 : MIST[depth], tiles);
  return c;
}

/** The light on it, and the air in front of it. */
function finish(
  c: HTMLCanvasElement,
  q: Ctx,
  th: Theme,
  depth: Depth,
  k: number,
  mist: number,
  tiles: readonly (readonly [number, number])[] = [[0, 0]]
): void {
  if (RIM[depth]) rim(c, q, th, depth, k, tiles);
  if (!mist) return;
  const g = q.createLinearGradient(0, 380 * k, 0, 960 * k);
  const color = isDay(th) ? th.haze : mix(th.field, th.haze, 0.62 * airOf(th));
  g.addColorStop(0, css(color, 0));
  g.addColorStop(1, css(color, isDay(th) ? mist * 0.4 : mist));
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = g;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "source-over";
}

/** Something there is only one of, on a sheet of its own. */
function mint(th: Theme, m: Mark): HTMLCanvasElement {
  const [c, q] = sheet(m.w * scale, m.h * scale);
  pressAt(scale);
  q.scale(scale, scale);
  m.paint(q, tones(th, m.depth), rng(m.w));
  q.setTransform(1, 0, 0, 1, 0, 0);
  finish(c, q, th, m.depth, scale, 0);
  return c;
}

type Key = "sky" | Depth | number;
const SHEETS: readonly Key[] = ["sky", "deep", "far", "mid", "near", "front", "close"];
const keysOf = (th: Theme): Key[] => [...SHEETS, ...(PLACES.get(th)!.marks ?? []).map((_, i) => i)];

/** One sheet, and the pieces of it that have anything on them, in its own pixels. */
interface Print {
  img: HTMLCanvasElement;
  parts: [number, number, number, number][];
  /** The same, cut only where there is nothing, for when it is stretched or leaning and a join would show. */
  isles: [number, number, number, number][];
}
const prints = new Map<Theme, Partial<Record<Key, Print>>>();
type Job = [Theme, Key];
let queue: Job[] = [];
/** The wrong size, now, and to be done again. */
let stale: Job[] = [];

/** Most of a sheet is holes. Laying down only the rest of it is a good deal less work. */
function pieces(img: HTMLCanvasElement): Print["parts"] {
  const step = 8;
  const cell = 8;
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  const inked = (x0: number, y0: number) => {
    // Looks a little past its own edges, in case something fell between the samples.
    for (let y = Math.max(0, y0 - 2); y < Math.min(c.height, y0 + cell + 2); y++)
      for (let x = Math.max(0, x0 - 2); x < Math.min(c.width, x0 + cell + 2); x++) if (data[(y * c.width + x) * 4 + 3]) return true;
    return false;
  };
  const size = step * cell;
  const parts: Print["parts"] = [];
  for (let y = 0; y < c.height; y += cell) {
    for (let x = 0; x < c.width; x += cell) {
      if (!inked(x, y)) continue;
      const from = x;
      while (x + cell < c.width && inked(x + cell, y)) x += cell;
      const [px, w] = [from * step, Math.min(img.width, (x + cell) * step) - from * step];
      const h = Math.min(size, img.height - y * step);
      // The same run as the row above is one taller piece.
      const above = parts.find((p) => p[0] === px && p[2] === w && p[1] + p[3] === y * step);
      if (above) above[3] += h;
      else parts.push([px, y * step, w, h]);
    }
  }
  return parts;
}

function isles(img: HTMLCanvasElement): Print["isles"] {
  const step = Math.max(1, Math.round(img.width / 110));
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  let boxes: Print["isles"] = [];
  // Every run in every row, with some room round it; and then any that touch are one.
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!data[(y * c.width + x) * 4 + 3]) continue;
      const from = x;
      while (x + 1 < c.width && data[(y * c.width + x + 1) * 4 + 3]) x++;
      let run: [number, number, number, number] = [from - 2, y - 2, x + 3, y + 3];
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b[0] > run[2] || b[2] < run[0] || b[1] > run[3] || b[3] < run[1]) continue;
        run = [Math.min(b[0], run[0]), Math.min(b[1], run[1]), Math.max(b[2], run[2]), Math.max(b[3], run[3])];
        boxes.splice(i, 1);
        i = -1;
      }
      boxes.push(run);
    }
  }
  // A great many little ones is no better than all of it.
  if (boxes.length > 12) boxes = [[0, 0, c.width, c.height]];
  return boxes.map(([x0, y0, x1, y1]) => {
    const [x, y] = [Math.max(0, x0 * step), Math.max(0, y0 * step)];
    return [x, y, Math.min(img.width, x1 * step) - x, Math.min(img.height, y1 * step) - y];
  });
}

const whole = (img: HTMLCanvasElement): Print => ({ img, parts: [[0, 0, img.width, img.height]], isles: [[0, 0, img.width, img.height]] });

function make([th, key]: Job): Print {
  if (key === "sky") return whole(sky(th));
  const place = PLACES.get(th)!;
  if (typeof key === "number") return whole(mint(th, place.marks![key]));
  if (place[key] === nothing) return { img: sheet(1, 1)[0], parts: [], isles: [] };
  const img = press(th, place, key);
  // A coarse one is laid all in one go: it is stretched, and joins in it would show.
  const apart = isles(img);
  return { img, parts: GRAIN[key] < 1 ? apart : pieces(img), isles: apart };
}

/**
 * Sheets are printed at exactly the size they will be seen, up to a point: that is sharpest, and laying
 * one down is then a copy and not a sum. While the window is being dragged about they are only stretched.
 */
let scale = 1;
let wanted = 0;
let settled = 0;
export function fit(to: number, here: Theme): void {
  if (to !== wanted) {
    wanted = to;
    settled = prints.size ? 0 : 99;
  }
  const next = Math.min(1.5, Math.max(0.4, to));
  if (next === scale || ++settled < 20) return;
  scale = next;
  for (const th of prints.keys()) if (th !== here) prints.delete(th);
  const had = prints.get(here) ?? {};
  stale = keysOf(here)
    .filter((k) => had[k])
    .map((k): Job => [here, k]);
}

function get(th: Theme, key: Key): Print {
  let set = prints.get(th);
  if (!set) {
    set = {};
    prints.set(th, set);
    // Two places at a time is as many as you can see, and there are one or two to come.
    for (const old of prints.keys()) {
      if (prints.size <= (scale > 1.25 ? 3 : 4)) break;
      prints.delete(old);
    }
  }
  return (set[key] ??= make([th, key]));
}

/** Somewhere we are about to be. Printed a sheet at a time, while nobody is looking. */
export function prepare(...themes: readonly Theme[]): void {
  queue = themes.flatMap((th) =>
    keysOf(th)
      .filter((k) => !prints.get(th)?.[k])
      .map((k): Job => [th, k])
  );
}
export function printNext(): void {
  const job = queue.shift();
  if (job) get(...job);
}
/** Anything on the wall that is the wrong size. */
export function reprint(): boolean {
  const job = stale.shift();
  const set = job && prints.get(job[0]);
  if (set) set[job[1]] = make(job);
  return !!job;
}

// --- laying them down --------------------------------------------------------------------------------------------

/** Whole pixels only. */
export const snap = (v: number) => Math.round(v * wanted) / wanted;

export interface Look {
  cx: number;
  cy: number;
  /** And how far we had come before that. */
  ox: number;
  oy: number;
  time: number;
  /** The frame is being shaken: what is far away hardly notices. */
  sx: number;
  sy: number;
  /** Which side of the room you are on, from -1 to 1 each way. */
  nx: number;
  ny: number;
  /** Seconds since the page was turned to this place, or, if it is the one being left, away from it. */
  up: number;
  leaving: boolean;
  /** How long the road is, if this is one: less than nothing, if it goes up or back. */
  long: number;
}

/** How far a sheet has got with standing up: 0 flat on the page, 1 upright, and a little over on the way. */
function upright(th: Theme, depth: Depth, v: Look): number {
  // At home there is nothing left to show anybody.
  if (isDay(th) && !v.leaving && PLACES.get(th)!.wrap === "x") return 1;
  if (v.leaving) return 1 - clamp((v.up - 0.1 + RISE[depth] * 0.5) / 0.9) ** 2;
  const t = (v.up - RISE[depth]) / UNFOLD;
  // Slow to leave the page, and then all at once.
  return t >= 1 ? 1 : t <= 0 ? 0 : overshoot(t ** 1.7);
}

/** Go to where this sheet is: whatever belongs to it is drawn in its own place on it. False while it is still flat. */
export function onto(ctx: Ctx, th: Theme, depth: Depth, v: Look): boolean {
  const still = 1 - Math.min(1, SPEED[depth]);
  const [across] = joins(PLACES.get(th)!, depth);
  const sway = across ? 0 : Math.sin(v.time * 0.37 + SPEED[depth] * 9) * DRIFT[depth];
  const s = upright(th, depth, v);
  if (s <= 0.01) return false;
  if (s !== 1) {
    // Hinged along the bottom of the page, or the top if it is what you are looking through; and nearer to you
    // the flatter it lies.
    const hinge = SPEED[depth] > 1 ? 0 : SIZE;
    ctx.translate(500, hinge);
    ctx.scale(1 + (1 - s) * 0.22, s);
    ctx.translate(-500, -hinge);
  }
  const rock = PLACES.get(th)!.rock?.[depth];
  if (rock) {
    ctx.translate(500, 440);
    ctx.rotate(Math.sin(v.time * 0.31 + SPEED[depth] * 4) * rock);
    ctx.translate(-500, -440);
  }
  ctx.translate(snap(sway - v.sx * still - v.nx * LEAN[depth]), snap(-v.sy * still - v.ny * LEAN[depth] * 0.4));
  return true;
}

function stamp(ctx: Ctx, { img, parts, isles }: Print, x: number, y: number, bent: boolean): void {
  const k = SIZE / img.width;
  for (const [px, py, w, h] of bent || Math.abs(img.width - SIZE * wanted) > 0.5 ? isles : parts) {
    const [dx, dy] = [x + px * k, y + py * k];
    if (dx < SIZE + BLEED && dx + w * k > -BLEED && dy < SIZE + BLEED && dy + h * k > -BLEED)
      ctx.drawImage(img, px, py, w, h, dx, dy, w * k, h * k);
  }
}

/** Where in its thousand units a sheet has got to, as a place at or just before the edge of the window. */
const round = (o: number) => -(snap(((-o % SIZE) + SIZE) % SIZE) % SIZE);
/** How far it has gone by. */
export function along(th: Theme, depth: Depth, v: Look): [number, number] {
  const { wrap } = PLACES.get(th)!;
  return [wrap === "x" ? round(-(v.cx + v.ox) * SPEED[depth]) : 0, wrap === "y" ? round(-(v.cy + v.oy) * SPEED[depth]) : 0];
}

export function drawSheet(ctx: Ctx, th: Theme, depth: Depth, v: Look): void {
  const place = PLACES.get(th)!;
  if (place[depth] === nothing && !place.marks) return;
  ctx.save();
  if (onto(ctx, th, depth, v)) {
    const s = upright(th, depth, v);
    const bent = !!place.rock || s !== 1;
    if (s < 1 && SPEED[depth] < 1) {
      // Its shadow, on whatever is already standing behind it.
      const g = ctx.createLinearGradient(0, SIZE, 0, -200);
      g.addColorStop(0, `rgb(0 0 0 / ${(1 - s) * (isDay(th) ? 0.24 : 0.6)})`);
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-100, -200, SIZE + 200, SIZE + 240);
    }
    const print = get(th, depth);
    const [across, down] = joins(place, depth);
    const [gx, gy] = along(th, depth, v);
    const x = across ? round(gx - (place.drift?.[depth] ?? 0) * v.time) : 0;
    const y = down ? round(gy) : 0;
    for (const dx of across ? [x, x + SIZE] : [x]) for (const dy of down ? [y, y + SIZE] : [y]) stamp(ctx, print, dx, dy, bent);
    if (v.long) landmarks(ctx, th, place, depth, v);
  }
  ctx.restore();
}

/** What there is only one of, all the way along. */
function landmarks(ctx: Ctx, th: Theme, place: Place, depth: Depth, v: Look): void {
  place.marks?.forEach((m, i) => {
    if (m.depth !== depth) return;
    const gone = snap((m.at * v.long - (place.wrap === "x" ? v.cx : v.cy)) * SPEED[depth]);
    const [x, y] = place.wrap === "x" ? [m.x + gone, m.y] : [m.x, m.y + gone];
    if (x > SIZE || y > SIZE || x + m.w < 0 || y + m.h < 0) return;
    ctx.drawImage(get(th, i).img, x, y, m.w, m.h);
  });
}

/** What he has been getting farther away from. */
function sun(ctx: Ctx, th: Theme, r: number): void {
  // By day it is paper; by night it is only a paler piece of the dark.
  const day = isDay(th);
  const glow: RGB = day ? [255, 251, 242] : mix(mix(th.slab, th.haze, 0.5), BONE, 0.2);
  halo(ctx, SUN.x, SUN.y, r * 2.4 + 120, glow, day ? 0.8 : 0.5);
  ctx.beginPath();
  blob(ctx, SUN.x, SUN.y, r, 2.4, 2);
  ink(ctx, glow, day ? 0.1 : 0.34);
  if (day) return;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, r - 2, -0.5, 1.9);
  ctx.quadraticCurveTo(SUN.x + r * 0.4, SUN.y + r * 0.4, SUN.x + Math.cos(-0.5) * r, SUN.y + Math.sin(-0.5) * r);
  over(ctx, "shade", 0.26);
}

/** The last couple of skies with the sun in them. It hardly ever moves. */
const skies: { of: HTMLCanvasElement; r: number; img: HTMLCanvasElement; q: Ctx }[] = [];
export function drawSky(ctx: Ctx, th: Theme, r: number): void {
  const of = get(th, "sky").img;
  let s = skies.find((k) => k.of === of);
  if (!s) {
    const [img, q] = sheet(of.width, of.height);
    s = { of, r: -1, img, q };
    if (skies.push(s) > 2) skies.shift();
  }
  if (Math.abs(s.r - r) > 0.7) {
    s.r = r;
    s.q.setTransform(1, 0, 0, 1, 0, 0);
    s.q.drawImage(of, 0, 0);
    s.q.scale(of.width / SIZE, of.width / SIZE);
    sun(s.q, th, r);
  }
  ctx.drawImage(s.img, 0, 0, SIZE, SIZE);
}
