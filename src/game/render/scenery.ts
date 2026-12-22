import { BONE, INK, THEMES, css, mix, type RGB, type Theme } from "../palette";
import { FAR, SIZE, SUN } from "../tuning";
import { blob, box, cut, gouge, halo, ink, over, rng, sheet, wander } from "./ink";
import { TAU, type Ctx } from "./pen";

/**
 * Every place is five sheets of card, one behind another: a sky with the sun in it, something far off,
 * something nearer, something nearer still, and then the edges of whatever you are looking through. Each
 * is printed once and kept. They go by at different speeds, so the world has a depth to it even though the
 * window never moves in or out.
 *
 * On a road the sheets repeat every thousand units, and a side of the world is four thousand, so whatever
 * speed they go at they are back where they began when you arrive.
 *
 * The pale things are far away and the dark things are close. What you play on is brighter than any of it.
 */
type Rand = () => number;

/** How fast each sheet goes by. */
const SPEED = { far: FAR, mid: 0.5, near: 0.75, front: 1.25 } as const;
type Depth = keyof typeof SPEED;
/** And how much each of them stirs in the draught. */
const DRIFT = { far: 2, mid: 4, near: 7, front: 13 } as const;
/** Printed a little below the bottom of the window, for when it shakes. */
const BLEED = 30;

interface Tones {
  th: Theme;
  day: boolean;
  /** What this sheet is cut from, what catches the light on it, and what doesn't. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  /** The second ink. */
  tint: RGB;
}
type Paint = (q: Ctx, c: Tones, r: Rand) => void;
interface Place {
  /** Which way it goes by. */
  wrap: "x" | "y" | null;
  far: Paint;
  mid: Paint;
  near: Paint;
  front: Paint;
}

// --- cutting things out ------------------------------------------------------------------------------------------

let scale = 1;
type Pt = [number, number];

/** A piece of card, laid on whatever is already there: its shadow, its colour, and how it printed. */
function card(q: Ctx, trace: () => void, color: RGB, lift = 14, wear = 0.34): void {
  q.save();
  if (lift) {
    q.shadowColor = `rgb(0 0 0 / ${Math.min(0.5, 0.22 + lift * 0.012)})`;
    q.shadowBlur = lift * scale;
    q.shadowOffsetX = lift * 0.45 * scale;
    q.shadowOffsetY = lift * 0.7 * scale;
  }
  q.beginPath();
  trace();
  q.fillStyle = css(color);
  q.fill("evenodd");
  q.restore();
  q.beginPath();
  trace();
  q.save();
  q.clip("evenodd");
  q.globalAlpha *= wear;
  q.fillStyle = "#000";
  over(q, "worn", 1);
  over(q, "bare", 0.3);
  q.restore();
}

/** Work only inside this. */
function inside(q: Ctx, trace: () => void, work: () => void): void {
  q.save();
  q.beginPath();
  trace();
  q.clip("evenodd");
  work();
  q.restore();
}

/** Gouge marks scattered over an area, all going the way they are told. */
function marks(q: Ctx, r: Rand, [x, y, w, h]: readonly [number, number, number, number], n: number, color: RGB, alpha: number, way: (x: number, y: number) => number, len = 34, wide = 2.4): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [gx, gy] = [x + r() * w, y + r() * h];
    gouge(q, gx, gy, way(gx, gy) + (r() - 0.5) * 0.12, len * (0.5 + r() * 0.9), wide * (0.5 + r() * 0.8), (r() - 0.5) * 5);
  }
  q.fill();
}

const LEVEL = () => 0;
const DROP = () => Math.PI / 2;

/** A shape with one side to the light: gouged away on the left, hatched on the right. */
function round(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  marks(q, r, [x, y, w * 0.32, h], Math.max(3, (w * h) / 1500), c.lit, 0.5, DROP, 46, 2.2);
  marks(q, r, [x + w * 0.62, y, w * 0.4, h], Math.max(3, (w * h) / 1100), c.dim, 0.5, DROP, 54, 3);
}

function column(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, broken = false): void {
  const top: Pt[] = broken ? [[x, y + 26], [x + w * 0.3, y - 6], [x + w * 0.55, y + 22], [x + w * 0.8, y + 4], [x + w, y + 34]] : [[x, y], [x + w, y]];
  const shaft = () => cut(q, [...top, [x + w, y + h], [x, y + h]], 2.4, x + 3);
  card(q, shaft, c.body, 16);
  inside(q, shaft, () => {
    round(q, r, c, x, y, w, h);
    const flutes = Math.max(2, Math.round(w / 18));
    q.fillStyle = css(c.dim, 0.42);
    q.beginPath();
    for (let i = 1; i < flutes; i++) for (let t = 0; t < h; t += 90) gouge(q, x + (i * w) / flutes, y + t + r() * 14, Math.PI / 2, 78, 2.2, 1);
    q.fill();
  });
  if (broken) return;
  for (const [cy, k] of [[y - 4, 1.35], [y + 16, 1.18]] as const) card(q, () => cut(q, box(x - (w * (k - 1)) / 2, cy, w * k, 20), 1.6, cy + x), mix(c.body, c.lit, 0.24), 8);
}

/** A pointed window or doorway, as a hole. */
function lancet(q: Ctx, x: number, y: number, w: number, h: number): void {
  const m = x + w / 2;
  q.moveTo(x, y + h);
  q.lineTo(x, y + w * 0.75);
  q.quadraticCurveTo(x + w * 0.04, y + w * 0.24, m, y);
  q.quadraticCurveTo(x + w * 0.96, y + w * 0.24, x + w, y + w * 0.75);
  q.lineTo(x + w, y + h);
  q.closePath();
}

/** Clouds are scallops of card, one row on another, each with its own curls cut in. */
function cloud(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  const n = Math.max(3, Math.round(w / 74));
  const puffs = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const s = Math.sin(u * Math.PI) ** 0.6;
    return [x + u * w, y - h * 0.3 * s * (0.6 + r() * 0.7), Math.max(16, (w / n) * (0.62 + r() * 0.36) * (0.6 + s * 0.5))] as const;
  });
  const trace = () => {
    puffs.forEach(([px, py, pr], i) => blob(q, px, py, pr, 3, i * 7 + x));
    cut(q, box(x + w * 0.05, y - h * 0.1, w * 0.9, h * 0.42), 5, x + y, 30);
  };
  // All one piece, so the puffs are joined and not cut out of one another.
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.34)";
  q.shadowBlur = 20 * scale;
  q.shadowOffsetX = 6 * scale;
  q.shadowOffsetY = 12 * scale;
  q.beginPath();
  trace();
  q.fillStyle = css(c.body);
  q.fill("nonzero");
  q.restore();
  q.save();
  q.beginPath();
  trace();
  q.clip("nonzero");
  q.beginPath();
  q.rect(x - 60, y - h * 2, w + 120, h * 4);
  over(q, "worn", 0.34);
  // Curls: a few arcs inside each puff, brighter to the left.
  for (const [px, py, pr] of puffs) {
    for (let k = 0; k < 3; k++) {
      q.strokeStyle = css(k ? c.lit : mix(c.lit, c.th.haze, 0.4), 0.55 - k * 0.14);
      q.lineWidth = 3.4 - k * 0.8;
      q.beginPath();
      const s = pr * (0.86 - k * 0.22);
      for (let t = 0; t <= 12; t++) {
        const a = Math.PI * (1.02 + (t / 12) * (0.82 - k * 0.16));
        const rr = s + wander(px + t * 0.6 + k * 9) * 2.4;
        q.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      q.stroke();
    }
  }
  marks(q, r, [x, y + h * 0.02, w, h * 0.34], w / 9, c.dim, 0.5, LEVEL, 44, 3);
  q.restore();
}

/** The line of the land. Joins up with itself at the edges. */
function ridge(q: Ctx, r: Rand, c: Tones, y: number, amp: number, seed: number, lift = 18, strokes = 1): (x: number) => number {
  const f = (x: number) => {
    const a = (x / SIZE) * TAU;
    return y + Math.sin(a + seed) * amp * 0.55 + Math.sin(a * 2 + seed * 2.3) * amp * 0.32 + Math.sin(a * 5 + seed * 4.1) * amp * 0.1;
  };
  const trace = () => {
    q.moveTo(-60, SIZE + 80);
    for (let x = -60; x <= SIZE + 60; x += 14) q.lineTo(x, f(x) + wander(((x + SIZE) % SIZE) / 22 + seed * 11) * 2.6);
    q.lineTo(SIZE + 60, SIZE + 80);
    q.closePath();
  };
  card(q, trace, c.body, lift);
  inside(q, trace, () => {
    // Ploughed: furrows that follow the hill down.
    for (let k = 0; k < 9 * strokes; k++) {
      const down = 10 + k * (13 + k * 2.2);
      q.fillStyle = css(k % 3 ? c.dim : c.lit, 0.44 - k * 0.022);
      q.beginPath();
      for (let x = -40 + r() * 60; x < SIZE + 40; x += 40 + r() * 70) gouge(q, x, f(x) + down, Math.atan2(f(x + 30) - f(x), 30), 30 + r() * 54, 2.6 + r() * 1.6, 2);
      q.fill();
    }
  });
  return f;
}

/** A thorny arm, curling in on itself. Never red, so never dangerous. */
function briar(q: Ctx, r: Rand, c: Tones, x: number, y: number, a: number, len: number, wide: number, curl: number): void {
  const pts: Pt[] = [];
  let [px, py, pa] = [x, y, a];
  const n = 46;
  for (let i = 0; i <= n; i++) {
    pts.push([px, py]);
    pa += (curl * (0.3 + (i / n) * 1.9)) / n;
    px += (Math.cos(pa) * len) / n;
    py += (Math.sin(pa) * len) / n;
  }
  const w = (i: number) => wide * (1 - i / n) ** 0.7 * 0.5 + 1.2;
  const side = (i: number): Pt => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    return [-(by - ay) / d, (bx - ax) / d];
  };
  const trace = () => {
    for (let i = 0; i <= n; i++) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] + nx * (w(i) + thorn), pts[i][1] + ny * (w(i) + thorn));
    }
    for (let i = n; i >= 0; i--) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 0 && i > 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] - nx * (w(i) + thorn), pts[i][1] - ny * (w(i) + thorn));
    }
    q.closePath();
  };
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.4)";
  q.shadowBlur = 14 * scale;
  q.shadowOffsetX = 6 * scale;
  q.shadowOffsetY = 10 * scale;
  q.beginPath();
  trace();
  q.fillStyle = css(c.body);
  q.fill();
  q.restore();
  q.beginPath();
  trace();
  over(q, "worn", 0.3);
  // A lit edge down one side of it.
  q.fillStyle = css(c.lit, 0.6);
  q.beginPath();
  for (let i = 1; i < n - 3; i += 3) {
    const [nx, ny] = side(i);
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 2];
    const up = ny * -0.7 + nx * -0.7 > 0 ? 1 : -1;
    gouge(q, ax + nx * w(i) * 0.5 * up, ay + ny * w(i) * 0.5 * up, Math.atan2(by - ay, bx - ax), (len / n) * 2.6 * (0.8 + r() * 0.4), 1.8, 0);
  }
  q.fill();
}

/** A bell, the size of a room. */
function greatBell(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const trace = () => {
    q.moveTo(-s * 0.16, 0);
    q.quadraticCurveTo(-s * 0.46, s * 0.06, -s * 0.48, s * 0.5);
    q.quadraticCurveTo(-s * 0.5, s * 0.86, -s * 0.72, s * 1.02);
    q.lineTo(s * 0.72, s * 1.02);
    q.quadraticCurveTo(s * 0.5, s * 0.86, s * 0.48, s * 0.5);
    q.quadraticCurveTo(s * 0.46, s * 0.06, s * 0.16, 0);
    q.closePath();
  };
  q.strokeStyle = css(c.body);
  q.lineWidth = 7;
  q.beginPath();
  q.moveTo(0, 6);
  q.lineTo(-tilt * 60, -900);
  q.stroke();
  card(q, () => blob(q, 0, s * 1.06, s * 0.15, 1.5, x), c.dim, 6);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    round(q, r, c, -s * 0.6, 0, s * 1.2, s);
    for (const [t, w] of [[0.2, 3], [0.74, 6], [0.8, 3], [0.92, 4]] as const) {
      q.fillStyle = css(c.lit, 0.45);
      q.fillRect(-s, s * t, s * 2, w);
    }
  });
  q.restore();
}

function tree(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number): void {
  card(q, () => cut(q, [[x - s * 0.05, y], [x - s * 0.03, y - s], [x + s * 0.03, y - s], [x + s * 0.06, y]], 1.5, x), c.dim, 4);
  const crown = () => blob(q, x, y - s * 1.05, s * 0.44, s * 0.05, x * 0.3, 1.12);
  card(q, crown, c.body, 10);
  inside(q, crown, () => {
    marks(q, r, [x - s * 0.5, y - s * 1.6, s * 0.55, s], s / 3, c.lit, 0.6, () => -0.9, s * 0.16, 2.4);
    marks(q, r, [x, y - s * 1.4, s * 0.5, s], s / 3, c.dim, 0.5, () => -0.9, s * 0.18, 2.6);
  });
}

/** Four sides and a roof. */
function house(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, lamp: number): void {
  const wall = () => cut(q, box(x, y - s, s, s + 30), 1.4, x);
  card(q, wall, c.body, 8);
  inside(q, wall, () => round(q, r, c, x, y - s, s, s + 20));
  card(q, () => cut(q, [[x - s * 0.14, y - s], [x + s * 0.5, y - s * 1.62], [x + s * 1.14, y - s]], 1.5, x + 9), c.dim, 7);
  q.fillStyle = css(mix(c.tint, c.th.haze, 0.35), lamp);
  for (const i of [0, 1]) q.fillRect(x + s * (0.2 + i * 0.36), y - s * 0.7, s * 0.22, s * 0.26);
}

/** An empty frame, leaning. Somebody else's corners. */
function frame(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const w = s * 0.17;
  const trace = () => {
    cut(q, box(-s / 2, -s / 2, s, s), 2.6, x + s);
    cut(q, box(-s / 2 + w, -s / 2 + w, s - w * 2, s - w * 2), 2, x + s + 5);
  };
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    marks(q, r, [-s / 2, -s / 2, s, w], s / 12, c.lit, 0.55, LEVEL, 30, 2.2);
    marks(q, r, [-s / 2, -s / 2, w, s], s / 12, c.lit, 0.45, DROP, 30, 2.2);
    marks(q, r, [-s / 2, s / 2 - w, s, w], s / 8, c.dim, 0.6, LEVEL, 34, 2.8);
    marks(q, r, [s / 2 - w, -s / 2, w, s], s / 8, c.dim, 0.6, DROP, 34, 2.8);
  });
  q.restore();
}

function beam(q: Ctx, r: Rand, c: Tones, x0: number, y0: number, x1: number, y1: number, w: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(a);
  const trace = () => cut(q, box(0, -w / 2, len, w), 2.4, x0 + y1);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    const up = Math.cos(a) >= 0 ? -1 : 1;
    marks(q, r, [0, up < 0 ? -w / 2 : w * 0.2, len, w * 0.3], len / 16, c.lit, 0.5, LEVEL, 60, 2);
    marks(q, r, [0, up < 0 ? w * 0.1 : -w / 2, len, w * 0.4], len / 9, c.dim, 0.55, LEVEL, 70, 3);
    // Knots.
    for (let i = 0; i < len / 260; i++) {
      const kx = 60 + r() * (len - 120);
      q.strokeStyle = css(c.dim, 0.6);
      q.lineWidth = 2;
      for (const k of [5, 9]) {
        q.beginPath();
        q.ellipse(kx, 0, k * 1.8, k * 0.8, 0, 0, TAU);
        q.stroke();
      }
    }
  });
  q.restore();
}

/** Cloth, hanging, in folds. */
function drape(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, way: number): void {
  const trace = () => {
    q.moveTo(x, y);
    q.lineTo(x + w * way, y);
    for (let t = 0; t <= 16; t++) {
      const u = t / 16;
      q.lineTo(x + way * w * (1 - 0.42 * Math.sin(u * 2.5) + 0.06 * Math.sin(u * 19)), y + u * h);
    }
    q.lineTo(x, y + h);
    q.closePath();
  };
  card(q, trace, c.body, 22);
  inside(q, trace, () => {
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.4) / 9;
      q.fillStyle = css(i % 2 ? c.lit : c.dim, i % 2 ? 0.3 : 0.6);
      q.beginPath();
      for (let k = 0; k < 4; k++) gouge(q, x + way * w * u * (1 - 0.34 * Math.sin((k / 4) * 2.5)), y + (k * h) / 4 - 10, Math.PI / 2 + way * 0.05 * (k - 1.5), h / 3.4, 3 + r() * 5, 6 * way);
      q.fill();
    }
  });
}

/** Leaves on a hanging stem. */
function vine(q: Ctx, r: Rand, c: Tones, x: number, y: number, len: number, s: number): void {
  const at = (t: number): Pt => [x + Math.sin(t * 3 + x) * 16 * t, y + t * len];
  q.strokeStyle = css(c.body);
  q.lineWidth = 4;
  q.beginPath();
  for (let i = 0; i <= 12; i++) q.lineTo(...at(i / 12));
  q.stroke();
  const n = Math.round(len / 24);
  for (let i = 1; i <= n; i++) {
    const [lx, ly] = at(i / n);
    const a = (i % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.5;
    q.fillStyle = css(i % 3 ? c.body : mix(c.body, c.lit, 0.35));
    q.beginPath();
    gouge(q, lx, ly, a, s * (0.8 + r() * 0.5), s * 0.42, 3);
    q.fill();
  }
}

/** Grass, close to, along the bottom. */
function reeds(q: Ctx, r: Rand, c: Tones, x0: number, x1: number, y: number, tall: number): void {
  for (let x = x0; x < x1; x += 7 + r() * 9) {
    q.fillStyle = css(mix(c.body, r() < 0.3 ? c.lit : c.dim, r() * 0.5));
    q.beginPath();
    gouge(q, x, y + 10, -Math.PI / 2 + (r() - 0.5) * 0.6, tall * (0.45 + r() * 0.75), 3 + r() * 3, (r() - 0.5) * 34);
    q.fill();
  }
}

function brokenPipe(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () => cut(q, [[-w / 2, -h / 2 + 20], [0, -h / 2 - 8], [w / 2, -h / 2 + 12], [w / 2, h / 2], [-w / 2, h / 2]], 2, x + y);
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    round(q, r, c, -w / 2, -h / 2, w, h);
    q.fillStyle = css(c.dim, 0.8);
    q.beginPath();
    q.moveTo(-w * 0.24, h * 0.24);
    q.lineTo(w * 0.24, h * 0.24);
    q.lineTo(w * 0.14, h * 0.1);
    q.lineTo(-w * 0.14, h * 0.1);
    q.fill();
  });
  q.restore();
}

function shard(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  card(q, () => cut(q, [[-s, s * 0.2], [s * 0.2, -s * 0.5], [s, s * 0.1], [s * 0.1, s * 0.46]], 1.6, x), c.body, 10);
  q.fillStyle = css(c.lit, 0.5);
  q.beginPath();
  q.moveTo(-s, s * 0.2);
  q.lineTo(s * 0.2, -s * 0.5);
  q.lineTo(s * 0.1, -s * 0.06);
  q.fill();
  q.restore();
}

// --- the places --------------------------------------------------------------------------------------------------

const nothing: Paint = () => {};

/** Where it starts and where it ends. Hills, and houses with four sides. */
const meadow: Place = {
  wrap: "x",
  far(q, c, r) {
    const f = ridge(q, r, c, 640, 60, 1.4, 10);
    for (const [x, s] of [[610, 40], [668, 52], [742, 36], [120, 34]] as const) house(q, r, c, x, f(x) + 6, s, 0.5);
    for (const x of [560, 806, 850, 180, 216]) tree(q, r, c, x, f(x) + 6, 52 + r() * 26);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 735, 46, 4.2, 14);
    for (const x of [60, 118, 330, 900, 948]) tree(q, r, c, x, f(x) + 8, 88 + r() * 46);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 838, 26, 2.2, 16);
    for (let i = 0; i < 26; i++) {
      const x = r() * SIZE;
      reeds(q, r, c, x, x + 26, f(x) + 8, 30);
    }
  },
  front(q, c, r) {
    for (let i = 0; i < 5; i++) vine(q, r, c, 700 + i * 66 + r() * 20, 20, 60 + r() * 90, 30);
    vine(q, r, c, 80, 20, 90, 28);
    vine(q, r, c, 140, 20, 56, 26);
  },
};

/** The first corner: a hall, with the light coming in at the round window. */
const hall: Place = {
  wrap: null,
  far(q, c, r) {
    const wall = () => {
      cut(q, box(-40, -40, 1080, 1120), 0, 1);
      blob(q, SUN.x, SUN.y, 196, 3, 5);
      for (let i = 0; i < 4; i++) lancet(q, 488 + i * 122, 150 + (i % 2) * 34, 74, 470);
    };
    card(q, wall, c.body, 26);
    inside(q, wall, () => {
      // Courses of stone.
      for (let y = 20; y < 1020; y += 44) {
        q.fillStyle = css(c.dim, 0.5);
        q.beginPath();
        for (let x = -r() * 60; x < SIZE; x += 70 + r() * 60) {
          gouge(q, x, y, 0, 64 + r() * 40, 2.2, 1.5);
          gouge(q, x, y, Math.PI / 2, 40, 2, 1);
        }
        q.fill();
      }
      marks(q, r, [0, 0, 1000, 1000], 260, c.lit, 0.24, (x, y) => Math.atan2(y - SUN.y, x - SUN.x) + Math.PI / 2, 30, 2);
    });
    // The bars of the round window.
    q.strokeStyle = css(c.body);
    q.lineWidth = 12;
    q.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      q.moveTo(SUN.x + Math.cos(a) * 200, SUN.y + Math.sin(a) * 200);
      q.lineTo(SUN.x - Math.cos(a) * 200, SUN.y - Math.sin(a) * 200);
    }
    q.stroke();
    q.lineWidth = 16;
    q.beginPath();
    q.arc(SUN.x, SUN.y, 204, 0, TAU);
    q.stroke();
    q.strokeStyle = css(c.lit, 0.55);
    q.lineWidth = 3;
    q.beginPath();
    q.arc(SUN.x, SUN.y, 214, 2.4, 5.2);
    q.stroke();
    for (let i = 0; i < 4; i++) {
      q.lineWidth = 9;
      q.strokeStyle = css(c.body);
      q.beginPath();
      q.moveTo(525 + i * 122, 150);
      q.lineTo(525 + i * 122, 640);
      q.stroke();
    }
  },
  mid(q, c, r) {
    for (const [x, w] of [[34, 62], [412, 44], [900, 62]] as const) column(q, r, c, x, 110, w, 900);
    // A gallery, and its rail.
    const rail = () => cut(q, box(-30, 748, 1060, 26), 2.4, 3);
    for (let x = 6; x < 1000; x += 44) {
      const post = () => {
        q.moveTo(x, 770);
        q.quadraticCurveTo(x + 22, 812, x + 6, 858);
        q.lineTo(x + 24, 858);
        q.quadraticCurveTo(x + 8, 812, x + 30, 770);
        q.closePath();
      };
      card(q, post, c.body, 8);
    }
    card(q, rail, c.body, 12);
    inside(q, rail, () => marks(q, r, [0, 748, 1000, 8], 70, c.lit, 0.6, LEVEL, 50, 2));
    const base = () => cut(q, box(-30, 852, 1060, 240), 3, 8);
    card(q, base, c.body, 14);
    inside(q, base, () => marks(q, r, [0, 856, 1000, 160], 120, c.dim, 0.5, LEVEL, 60, 3));
  },
  near(q, c, r) {
    drape(q, r, c, 0, 0, 128, 1040, 1);
    drape(q, r, c, 1000, 0, 128, 1040, -1);
  },
  front(q, c, r) {
    // A scalloped edge across the top, and what is left of the curtains.
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 120;
      const scallop = () => {
        q.moveTo(x, -20);
        q.lineTo(x + 122, -20);
        q.lineTo(x + 122, 52);
        q.quadraticCurveTo(x + 61, 98, x, 52);
        q.closePath();
      };
      card(q, scallop, c.body, 16);
      inside(q, scallop, () => marks(q, r, [x, 0, 120, 80], 14, i % 2 ? c.lit : c.dim, 0.5, DROP, 50, 4));
    }
    drape(q, r, c, 0, 40, 74, 520, 1);
    drape(q, r, c, 1000, 40, 74, 520, -1);
  },
};

/** The first road: towers with nothing under them, and weather. */
const climb: Place = {
  wrap: "y",
  far(q, c, r) {
    for (const [x, w, k] of [[118, 96, 0], [560, 74, 1], [800, 118, 2]] as const) {
      const trace = () => cut(q, box(x, -30, w, 1060), 2.4, x);
      card(q, trace, c.body, 16);
      inside(q, trace, () => {
        round(q, r, c, x, 0, w, SIZE);
        for (let y = 40 + k * 30; y < 1000; y += 200) {
          q.fillStyle = css(c.dim, 0.7);
          q.fillRect(x, y, w, 7);
          q.fillStyle = css(c.lit, 0.6);
          q.fillRect(x, y - 4, w, 4);
          q.beginPath();
          lancet(q, x + w / 2 - 10, y + 56, 20, 52);
          q.fillStyle = css(mix(c.tint, c.th.haze, 0.3), 0.5);
          q.fill();
        }
      });
      // Balconies.
      for (const y of [240 + k * 90, 720 + k * 60]) card(q, () => cut(q, [[x - 18, y], [x + w + 18, y], [x + w + 4, y + 26], [x - 4, y + 26]], 1.6, y), mix(c.body, c.lit, 0.25), 10);
    }
    // One bridge between them, and one that didn't make it.
    const bridge = () => {
      q.moveTo(210, 420);
      q.lineTo(564, 420);
      q.lineTo(564, 446);
      q.quadraticCurveTo(388, 446, 214, 520);
      q.closePath();
    };
    card(q, bridge, c.body, 14);
    card(q, () => cut(q, [[632, 890], [752, 890], [730, 912], [700, 906], [634, 930]], 2, 4), c.body, 12);
  },
  mid(q, c, r) {
    for (const [x, y, w, h] of [[-90, 180, 420, 130], [640, 90, 460, 140], [330, 430, 330, 96], [700, 560, 420, 130], [-120, 700, 460, 140], [420, 870, 300, 90]] as const) cloud(q, r, c, x, y, w, h);
  },
  near(q, c, r) {
    for (const [x, y, w, h] of [[-190, 330, 340, 150], [850, 250, 340, 150], [-210, 860, 380, 160], [830, 780, 380, 170]] as const) cloud(q, r, c, x, y, w, h);
  },
  front(q, c, r) {
    for (const [x, y, w, h] of [[-130, 420, 200, 110], [930, 860, 210, 120], [940, 330, 170, 90]] as const) cloud(q, r, c, x, y, w, h);
  },
};

/** The second corner: up among the bells. */
const loft: Place = {
  wrap: null,
  far(q, c, r) {
    // Boards, with the light coming between them.
    for (let i = 0; i < 15; i++) {
      const x = -10 + i * 70;
      const gap = 7 + (i % 3) * 3;
      const board = () => cut(q, box(x, -30, 70 - gap, 1090), 1.8, i * 7);
      card(q, board, mix(c.body, c.dim, (i % 4) * 0.12), 8);
      inside(q, board, () => {
        marks(q, r, [x, 0, 66, 1000], 30, c.dim, 0.5, DROP, 90, 2.6);
        marks(q, r, [x, 0, 14, 1000], 14, c.lit, 0.45, DROP, 80, 2);
      });
    }
    greatBell(q, r, { ...c, body: mix(c.body, c.dim, 0.5) }, 760, 250, 190, 0.05);
  },
  mid(q, c, r) {
    beam(q, r, c, -40, 330, 620, -60, 46);
    beam(q, r, c, 1040, 420, 420, -60, 46);
    beam(q, r, c, -40, 690, 1040, 690, 40);
    beam(q, r, c, 180, 690, -40, 1000, 34);
    beam(q, r, c, 820, 690, 1040, 1000, 34);
    greatBell(q, r, c, 330, 160, 118, -0.06);
    for (const x of [470, 640, 900]) {
      q.strokeStyle = css(c.body);
      q.lineWidth = 7;
      q.beginPath();
      for (let i = 0; i <= 10; i++) q.lineTo(x + Math.sin(i * 0.8 + x) * 5, i * 62);
      q.stroke();
      card(q, () => blob(q, x + Math.sin(8 + x) * 5, 632, 12, 1, x), c.body, 6);
    }
  },
  near(q, c, r) {
    beam(q, r, c, 34, -40, 34, 1050, 84);
    beam(q, r, c, 966, -40, 966, 1050, 84);
    beam(q, r, c, -40, 60, 1040, 60, 58);
    beam(q, r, c, 60, 300, 230, 60, 32);
    beam(q, r, c, 940, 300, 770, 60, 32);
  },
  front(q, c, r) {
    beam(q, r, c, -30, 210, 190, -20, 40);
    beam(q, r, c, 1030, 210, 810, -20, 40);
  },
};

/** The same corner with the room tipped over: out on the roofs. */
const roofs: Place = {
  wrap: null,
  far(q, c, r) {
    for (const [x, y, w] of [[-20, 560, 130], [96, 480, 104], [330, 590, 120], [470, 500, 96], [580, 430, 110], [712, 520, 120], [850, 380, 170]] as const) {
      const tower = () => cut(q, [[x, y], [x + w / 2, y - w * 0.7], [x + w, y], [x + w, 1060], [x, 1060]], 2, x);
      card(q, tower, c.body, 12);
      inside(q, tower, () => {
        round(q, r, c, x, y - w, w, 700);
        for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) if (r() < 0.5) {
          q.fillStyle = css(mix(c.tint, c.th.haze, 0.3), 0.18 + r() * 0.3);
          q.fillRect(x + w * (0.16 + i * 0.27), y + 26 + j * 48, w * 0.14, 20);
        }
      });
    }
  },
  mid(q, c, r) {
    const roof = (pts: Pt[], seed: number) => {
      const trace = () => cut(q, pts, 3, seed);
      card(q, trace, c.body, 20);
      inside(q, trace, () => {
        // Tiles.
        for (let y = 380; y < 1040; y += 30) {
          q.strokeStyle = css(y % 90 ? c.dim : c.lit, 0.42);
          q.lineWidth = 3;
          q.beginPath();
          for (let x = ((y / 30) % 2) * 20 - 40; x < 1040; x += 40) {
            q.moveTo(x, y);
            q.quadraticCurveTo(x + 20, y + 17 + r() * 3, x + 40, y);
          }
          q.stroke();
        }
      });
    };
    roof([[-60, 760], [250, 660], [470, 1060], [-60, 1060]], 3);
    roof([[380, 1060], [660, 700], [1060, 560], [1060, 1060]], 9);
    for (const [x, y, w, h] of [[150, 560, 46, 140], [800, 520, 56, 150]] as const) {
      const stack = () => cut(q, box(x, y, w, h), 2, x);
      card(q, stack, c.body, 14);
      inside(q, stack, () => round(q, r, c, x, y, w, h));
      card(q, () => cut(q, box(x - 8, y - 10, w + 16, 20), 1.6, x + 3), mix(c.body, c.lit, 0.3), 8);
      // Smoke, which goes where it likes.
      cloud(q, r, { ...c, body: mix(c.body, c.lit, 0.25) }, x - 10, y - 60, 90, 40);
      cloud(q, r, { ...c, body: mix(c.body, c.lit, 0.32) }, x + 40, y - 130, 130, 50);
    }
  },
  near(q, c, r) {
    const eave = (x: number, way: number) => {
      const trace = () => cut(q, [[x, 560], [x + way * 170, 1060], [x, 1060]], 3, x + 2);
      card(q, trace, c.body, 20);
      inside(q, trace, () => marks(q, r, [way > 0 ? x : x - 200, 560, 200, 500], 70, c.lit, 0.35, () => (way > 0 ? 1.2 : 1.94), 50, 3));
    };
    eave(-10, 1);
    eave(1010, -1);
  },
  front(q, c, r) {
    // Wires, and whoever sits on wires.
    q.strokeStyle = css(c.body);
    q.lineWidth = 4;
    for (const [y, sag] of [[70, 46], [96, 58]] as const) {
      q.beginPath();
      q.moveTo(-20, y);
      q.quadraticCurveTo(500, y + sag * 2, 1020, y - 26);
      q.stroke();
    }
    for (const [x, y] of [[150, 100], [196, 106], [742, 92], [880, 76], [912, 72]] as const) {
      q.fillStyle = css(c.body);
      q.beginPath();
      q.ellipse(x, y - 13, 9, 14, 0.24, 0, TAU);
      q.ellipse(x - 5, y - 27, 7, 7, 0, 0, TAU);
      q.moveTo(x - 10, y - 28);
      q.lineTo(x - 21, y - 24);
      q.lineTo(x - 10, y - 23);
      q.moveTo(x + 5, y - 6);
      q.lineTo(x + 16, y + 12);
      q.lineTo(x + 1, y);
      q.fill();
    }
    void r;
  },
};

/** The second road: a long way across, past what other people left standing. */
const ruins: Place = {
  wrap: "x",
  far(q, c, r) {
    ridge(q, r, { ...c, body: mix(c.body, c.th.haze, 0.2) }, 600, 46, 0.6, 8);
    const arches = () => {
      cut(q, box(-60, 430, 1120, 640), 0, 2);
      for (let i = -1; i < 9; i++) lancet(q, i * 125 + 22, 486, 82, 600);
      for (let i = -1; i < 17; i++) lancet(q, i * 62.5 + 16, 446, 30, 26);
    };
    card(q, arches, c.body, 14);
    inside(q, arches, () => {
      marks(q, r, [0, 430, 1000, 14], 60, c.lit, 0.6, LEVEL, 46, 2.4);
      marks(q, r, [0, 470, 1000, 500], 170, c.dim, 0.5, DROP, 60, 2.6);
    });
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 770, 40, 3.1, 14);
    frame(q, r, c, 170, f(170) - 60, 190, 0.16);
    frame(q, r, c, 640, f(640) - 116, 280, -0.1);
    column(q, r, c, 372, 520, 54, 420, true);
    column(q, r, c, 452, 610, 48, 300, true);
    column(q, r, c, 880, 440, 60, 460, true);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 872, 24, 5.1, 18);
    column(q, r, c, 80, 660, 70, 320, true);
    brokenPipe(q, r, c, 560, f(560) - 16, 58, 260, 1.36);
    for (let i = 0; i < 9; i++) {
      const x = r() * SIZE;
      shard(q, c, x, f(x) - 4, 22 + r() * 20, r() * 3);
    }
  },
  front(q, c, r) {
    for (const [x, l] of [[60, 80], [110, 130], [150, 60], [420, 70], [470, 110], [780, 60], [830, 120], [872, 74]] as const) vine(q, r, c, x, 24, l, 26);
  },
};

/** The third corner, where the light doesn't come. */
const thicket: Place = {
  wrap: null,
  far(q, c, r) {
    for (let i = 0; i < 4; i++) ridge(q, r, { ...c, body: mix(mix(c.body, c.th.haze, 0.2), c.body, i / 3) }, 520 + i * 96, 34, i * 1.9, 12);
    // Trees that gave up.
    for (const [x, s] of [[120, 1], [300, 0.7], [690, 0.8], [900, 1.1]] as const) {
      for (let i = 0; i < 6; i++) briar(q, r, c, x + (i - 3) * 6, 820, -Math.PI / 2 + (i - 2.5) * 0.24, 470 * s * (0.7 + r() * 0.4), 18 * s, (r() - 0.5) * 1.6);
    }
  },
  mid(q, c, r) {
    briar(q, r, c, -30, 1000, -1.1, 1150, 46, 3.6);
    briar(q, r, c, 1030, 1010, -2.1, 1250, 50, -3.4);
    briar(q, r, c, 480, 1040, -1.4, 640, 30, -4.2);
    briar(q, r, c, 620, 1040, -1.7, 560, 26, 4.6);
    briar(q, r, c, -30, 300, 0.5, 520, 26, -3.6);
    briar(q, r, c, 1030, 210, 2.7, 520, 26, 3.8);
  },
  near(q, c, r) {
    briar(q, r, c, -40, 900, -1.35, 560, 54, 3.4);
    briar(q, r, c, 1040, 930, -1.8, 590, 56, -3.3);
    briar(q, r, c, 60, 1060, -1.1, 330, 36, 3.8);
    briar(q, r, c, 940, 1060, -2.05, 330, 36, -3.8);
  },
  front(q, c, r) {
    briar(q, r, c, -30, 330, -0.85, 420, 46, 2.8);
    briar(q, r, c, 1030, 330, -2.3, 420, 46, -2.8);
  },
};

/** The same corner, pulled apart. */
const gorge: Place = {
  wrap: null,
  far: (q, c, r) => cliffs(q, c, r, [[430, 1.6], [360, 1]], 0.22),
  mid(q, c, r) {
    cliffs(q, c, r, [[250, 1.2]], 0);
    for (const [x, l] of [[330, 330], [420, 210], [612, 400], [700, 250]] as const) {
      q.strokeStyle = css(c.body);
      q.lineWidth = 6;
      for (let y = 10; y < l; y += 30) {
        q.beginPath();
        q.ellipse(x + Math.sin(y / 90) * 3, y, (y / 30) % 2 < 1 ? 9 : 4, 18, 0, 0, TAU);
        q.stroke();
      }
    }
  },
  near: (q, c, r) => cliffs(q, c, r, [[120, 0.8]], 0),
  front(q, c, r) {
    cliffs(q, c, r, [[34, 0.5]], 0);
  },
};

/** Two sides of a drop, each layer farther in than the one in front of it. */
function cliffs(q: Ctx, c: Tones, r: Rand, reaches: readonly (readonly [number, number])[], pale: number): void {
  reaches.forEach(([reach, rough], k) => {
    const tone = { ...c, body: mix(c.body, c.th.haze, pale * (1 - k / reaches.length)) };
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const pts: Pt[] = [[at(-60), -40]];
      const n = 13;
      for (let i = 0; i <= n; i++) pts.push([at(Math.max(30, reach + wander(i * 0.9 + reach + way * 3) * 74 * rough + (i % 2 ? 14 : -12))), -40 + (i / n) * 1120]);
      pts.push([at(-60), 1080]);
      const trace = () => cut(q, pts, 4, reach + way);
      card(q, trace, tone.body, 24);
      inside(q, trace, () => {
        // Strata.
        for (let y = 0; y < 1040; y += 34) {
          q.fillStyle = css((y / 34) % 3 < 1 ? tone.lit : tone.dim, 0.42);
          q.beginPath();
          for (let i = 0; i < 6; i++) gouge(q, at(r() * reach), y + r() * 20, way * 0.12, way * (50 + r() * 70), 3, 4);
          q.fill();
        }
      });
    }
  });
}

/** And the same again with nothing left in it. */
const nowhere: Place = {
  wrap: null,
  far(q, c, r) {
    // What he looks like from a long way off.
    q.save();
    q.translate(500, 440);
    const star = (R: number, k: number) => {
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU - Math.PI / 2;
        const s = i % 2 ? R * k : R;
        if (i) q.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        else q.moveTo(Math.cos(a) * s, Math.sin(a) * s);
      }
      q.closePath();
    };
    card(q, () => {
      star(470, 0.74);
      star(438, 0.74);
    }, c.body, 10);
    card(q, () => {
      star(300, 0.7);
      star(284, 0.7);
    }, c.body, 8);
    q.restore();
    marks(q, r, [0, 0, 1000, 1000], 240, c.lit, 0.4, (x, y) => Math.atan2(y - 440, x - 500), 26, 2);
  },
  mid(q, c, r) {
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU;
      const d = 330 + r() * 330;
      shard(q, c, 500 + Math.cos(a) * d, 470 + Math.sin(a) * d, 12 + r() * 34, r() * 6);
    }
  },
  near(q, c, r) {
    for (const [x, y, s] of [[40, 700, 90], [70, 260, 60], [950, 560, 100], [930, 190, 56], [120, 940, 70], [880, 930, 84]] as const) shard(q, c, x, y, s, r() * 6);
  },
  front(q, c) {
    shard(q, c, 20, 480, 80, 1.1);
    shard(q, c, 985, 760, 90, 2.1);
    shard(q, c, 960, 60, 80, 0.4);
  },
};

/** The third road: everything that was up there, on its way down with you. */
const tumbling: Place = {
  wrap: "y",
  far(q, c, r) {
    for (const [x, y, w, h] of [[-60, 150, 520, 120], [520, 330, 560, 130], [40, 560, 480, 110], [560, 790, 520, 130], [-120, 930, 460, 110]] as const) cloud(q, r, c, x, y, w, h);
  },
  mid(q, c, r) {
    brokenPipe(q, r, c, 200, 240, 62, 300, 0.5);
    brokenPipe(q, r, c, 820, 620, 56, 260, -0.7);
    frame(q, r, c, 700, 180, 170, 0.5);
    frame(q, r, c, 300, 760, 210, -0.34);
    greatBell(q, r, c, 520, 440, 96, 0.8);
    for (let i = 0; i < 12; i++) shard(q, c, r() * SIZE, r() * SIZE, 14 + r() * 22, r() * 6);
  },
  near(q, c, r) {
    for (const [x, y, w, h] of [[-190, 280, 330, 140], [860, 520, 330, 150], [-170, 830, 300, 130], [880, 60, 300, 120]] as const) cloud(q, r, c, x, y, w, h);
  },
  front(q, c, r) {
    for (const [x, y, w, h] of [[-130, 640, 190, 100], [940, 280, 190, 100]] as const) cloud(q, r, c, x, y, w, h);
  },
};

const PLACES = new Map<Theme, Place>([
  [THEMES.light, meadow],
  [THEMES.one, hall],
  [THEMES.up, climb],
  [THEMES.upB, climb],
  [THEMES.upC, climb],
  [THEMES.two, loft],
  [THEMES.twoB, roofs],
  [THEMES.right, ruins],
  [THEMES.rightB, ruins],
  [THEMES.three, thicket],
  [THEMES.threeB, gorge],
  [THEMES.threeC, nowhere],
  [THEMES.down, tumbling],
  [THEMES.downB, tumbling],
  [THEMES.morning, tumbling],
]);

// --- printing ----------------------------------------------------------------------------------------------------

export const isDay = (th: Theme) => th.field[1] > 170;
const BLACK: RGB = [0, 0, 0];

function tones(th: Theme, depth: Depth): Tones {
  const day = isDay(th);
  const k = { far: 0, mid: 1, near: 2, front: 3 }[depth];
  const body = day ? mix(mix(th.field, th.slab, [0.24, 0.42, 0.62, 0.95][k]), th.tint, [0.24, 0.1, 0, 0][k]) : [mix(mix(th.field, th.haze, 0.08), th.tint, 0.17), mix(th.field, th.wall, 0.42), mix(th.wall, th.field, 0.12), mix(th.wall, BLACK, 0.42)][k];
  return {
    th,
    day,
    body,
    lit: day ? mix(body, th.haze, 0.55) : mix(body, mix(th.haze, th.tint, 0.3), [0.42, 0.34, 0.26, 0.2][k]),
    dim: day ? mix(body, mix(th.slab, INK, 0.3), 0.26) : mix(body, BLACK, 0.4),
    tint: th.tint,
  };
}

/** Rings of card round the sun, each a little darker than the last, and worked over with a gouge. */
function sky(th: Theme): HTMLCanvasElement {
  const [c, q] = sheet(SIZE * scale, SIZE * scale);
  q.scale(scale, scale);
  const r = rng(41);
  const day = isDay(th);
  const deep = day ? mix(th.field, th.tint, 0.3) : mix(th.field, th.wall, 0.2);
  q.fillStyle = css(deep);
  q.fillRect(0, 0, SIZE, SIZE);
  const rings = 8;
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    const R = 1120 * (1 - u) ** 1.25 + 214;
    const tone = mix(deep, day ? th.haze : mix(th.field, th.haze, 0.9), u ** 1.3);
    q.save();
    q.shadowColor = `rgb(0 0 0 / ${day ? 0.1 : 0.24})`;
    q.shadowBlur = 22 * scale;
    q.beginPath();
    blob(q, SUN.x, SUN.y, R, 13, i * 3 + 1);
    q.fillStyle = css(tone);
    q.fill();
    q.restore();
    // Strokes that go round with it.
    for (const [color, n, a] of [[mix(tone, day ? th.tint : BLACK, 0.3), R / 7, 0.4], [mix(tone, day ? BONE : th.haze, 0.5), R / 12, 0.42]] as const) {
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
  q.beginPath();
  q.rect(0, 0, SIZE, SIZE);
  over(q, "worn", day ? 0.1 : 0.32);
  over(q, "bare", day ? 0.4 : 0.05);
  return c;
}

/** One sheet, with everything on it that sticks out over an edge coming back in at the other. */
function press(th: Theme, place: Place, depth: Depth): HTMLCanvasElement {
  const paint = place[depth];
  const tall = place.wrap === "y" ? SIZE : SIZE + BLEED;
  const [c, q] = sheet(SIZE * scale, tall * scale);
  if (paint === nothing) return c;
  q.scale(scale, scale);
  for (const o of place.wrap ? [-SIZE, 0, SIZE] : [0]) {
    q.save();
    q.translate(place.wrap === "x" ? o : 0, place.wrap === "y" ? o : 0);
    paint(q, tones(th, depth), rng(depth.length * 31 + 7));
    q.restore();
  }
  return c;
}

type Key = "sky" | Depth;
const ORDER: readonly Key[] = ["sky", "far", "mid", "near", "front"];

/** One sheet, and the pieces of it that have anything on them, in its own pixels. */
interface Print {
  img: HTMLCanvasElement;
  parts: [number, number, number, number][];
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
    for (let y = Math.max(0, y0 - 2); y < Math.min(c.height, y0 + cell + 2); y++) for (let x = Math.max(0, x0 - 2); x < Math.min(c.width, x0 + cell + 2); x++) if (data[(y * c.width + x) * 4 + 3]) return true;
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

function make([th, key]: Job): Print {
  if (key !== "sky") {
    const img = press(th, PLACES.get(th)!, key);
    return { img, parts: pieces(img) };
  }
  const img = sky(th);
  return { img, parts: [[0, 0, img.width, img.height]] };
}

/**
 * Sheets are printed at exactly the size they will be seen, up to a point: that is sharpest, and laying
 * one down is then a copy and not a sum. While the window is being dragged about they are only stretched.
 */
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
  stale = Object.keys(prints.get(here) ?? {}).map((k): Job => [here, k as Key]);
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
  queue = themes.flatMap((th) => ORDER.filter((k) => !prints.get(th)?.[k]).map((k): Job => [th, k]));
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

/** Whole pixels only. */
export const snap = (v: number) => Math.round(v * wanted) / wanted;

function stamp(ctx: Ctx, { img, parts }: Print, x: number, y: number): void {
  const k = SIZE / img.width;
  if (Math.abs(img.width - SIZE * wanted) > 0.5) {
    // Stretched, joins would show.
    if (x < SIZE && y < SIZE + BLEED) ctx.drawImage(img, x, y, SIZE, img.height * k);
    return;
  }
  for (const [px, py, w, h] of parts) {
    const [dx, dy] = [x + px * k, y + py * k];
    if (dx < SIZE + BLEED && dx + w * k > -BLEED && dy < SIZE + BLEED && dy + h * k > -BLEED) ctx.drawImage(img, px, py, w, h, dx, dy, w * k, h * k);
  }
}

/** Lay one down, `cx, cy` along. */
function lay(ctx: Ctx, th: Theme, depth: Depth, cx: number, cy: number, time: number): void {
  const print = get(th, depth);
  const { wrap } = PLACES.get(th)!;
  const p = SPEED[depth];
  const sway = wrap === "x" ? 0 : snap(Math.sin(time * 0.37 + p * 9) * DRIFT[depth]);
  const o = snap((((wrap === "x" ? cx : cy) * p) % SIZE) + SIZE) % SIZE;
  if (wrap === "x") {
    stamp(ctx, print, -o, 0);
    stamp(ctx, print, SIZE - o, 0);
  } else if (wrap === "y") {
    stamp(ctx, print, sway, -o);
    stamp(ctx, print, sway, SIZE - o);
  } else stamp(ctx, print, sway, 0);
}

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
export function drawSheet(ctx: Ctx, th: Theme, depth: Depth, v: Look): void {
  const still = 1 - Math.min(1, SPEED[depth]);
  ctx.save();
  ctx.translate(snap(-v.sx * still), snap(-v.sy * still));
  lay(ctx, th, depth, v.cx + v.ox, v.cy + v.oy, v.time);
  ctx.restore();
}
