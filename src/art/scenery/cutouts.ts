import { TAU } from "@/engine/math";
import { outline } from "@/game/king/forms";
import { SIZE } from "@/game/tuning";
import { css, mix, type RGB, type Theme } from "@/game/palette";
import { wander } from "@/engine/noise";
import { blob, box, cut, gouge, over } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";

/** Things cut out of card, for the scenery to be made of. */
export type Rand = () => number;

export interface Tones {
  th: Theme;
  day: boolean;
  /** What this sheet is cut from, what catches the light on it, and what doesn't. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  /** The second ink. */
  tint: RGB;
  /** A window with somebody in. */
  glow: RGB;
}
export type Paint = (q: Ctx, c: Tones, r: Rand) => void;

/** How finely this sheet is being printed. Shadows don't scale by themselves. */
let scale = 1;
export const pressAt = (k: number): void => void (scale = k);
export type Pt = [number, number];

/** A piece of card, laid on whatever is already there: its shadow, its colour, and how it printed. */
export function card(q: Ctx, trace: () => void, color: RGB, lift = 14, wear = 0.34): void {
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
export function inside(q: Ctx, trace: () => void, work: () => void): void {
  q.save();
  q.beginPath();
  trace();
  q.clip("evenodd");
  work();
  q.restore();
}

/** Gouge marks scattered over an area, all going the way they are told. */
export function marks(
  q: Ctx,
  r: Rand,
  [x, y, w, h]: readonly [number, number, number, number],
  n: number,
  color: RGB,
  alpha: number,
  way: (x: number, y: number) => number,
  len = 34,
  wide = 2.4
): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [gx, gy] = [x + r() * w, y + r() * h];
    gouge(q, gx, gy, way(gx, gy) + (r() - 0.5) * 0.12, len * (0.5 + r() * 0.9), wide * (0.5 + r() * 0.8), (r() - 0.5) * 5);
  }
  q.fill();
}

export const LEVEL = () => 0;
export const DROP = () => Math.PI / 2;

/** A shape with one side to the light: gouged away on the left, hatched on the right. */
export function round(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  marks(q, r, [x, y, w * 0.32, h], Math.max(3, (w * h) / 1500), c.lit, 0.5, DROP, 46, 2.2);
  marks(q, r, [x + w * 0.62, y, w * 0.4, h], Math.max(3, (w * h) / 1100), c.dim, 0.5, DROP, 54, 3);
}

export function column(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, broken = false): void {
  const top: Pt[] = broken
    ? [
        [x, y + 26],
        [x + w * 0.3, y - 6],
        [x + w * 0.55, y + 22],
        [x + w * 0.8, y + 4],
        [x + w, y + 34],
      ]
    : [
        [x, y],
        [x + w, y],
      ];
  const shaft = () => cut(q, [...top, [x + w, y + h], [x, y + h]], 2.4, x + 3);
  card(q, shaft, c.body, 16);
  inside(q, shaft, () => {
    round(q, r, c, x, y, w, h);
    const flutes = Math.max(2, Math.round(w / 18));
    q.fillStyle = css(c.dim, 0.42);
    q.beginPath();
    for (let i = 1; i < flutes; i++)
      for (let t = 0; t < h; t += 90) gouge(q, x + (i * w) / flutes, y + t + r() * 14, Math.PI / 2, 78, 2.2, 1);
    q.fill();
  });
  if (broken) return;
  for (const [cy, k] of [
    [y - 4, 1.35],
    [y + 16, 1.18],
  ] as const)
    card(q, () => cut(q, box(x - (w * (k - 1)) / 2, cy, w * k, 20), 1.6, cy + x), mix(c.body, c.lit, 0.24), 8);
}

/** A pointed window or doorway, as a hole. */
export function lancet(q: Ctx, x: number, y: number, w: number, h: number): void {
  const m = x + w / 2;
  q.moveTo(x, y + h);
  q.lineTo(x, y + w * 0.75);
  q.quadraticCurveTo(x + w * 0.04, y + w * 0.24, m, y);
  q.quadraticCurveTo(x + w * 0.96, y + w * 0.24, x + w, y + w * 0.75);
  q.lineTo(x + w, y + h);
  q.closePath();
}

/** Clouds are scallops of card, one row on another, each with its own curls cut in. */
export function cloud(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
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
  q.shadowColor = "rgb(0 0 0 / 0.26)";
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
      q.strokeStyle = css(c.lit, 0.55 - k * 0.14);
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
export function ridge(q: Ctx, r: Rand, c: Tones, y: number, amp: number, seed: number, lift = 18, strokes = 1): (x: number) => number {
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
      for (let x = -40 + r() * 60; x < SIZE + 40; x += 40 + r() * 70)
        gouge(q, x, f(x) + down, Math.atan2(f(x + 30) - f(x), 30), 30 + r() * 54, 2.6 + r() * 1.6, 2);
      q.fill();
    }
  });
  return f;
}

/** A thorny arm, curling in on itself. Never red, so never dangerous. */
export function briar(q: Ctx, r: Rand, c: Tones, x: number, y: number, a: number, len: number, wide: number, curl: number): void {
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
    gouge(
      q,
      ax + nx * w(i) * 0.5 * up,
      ay + ny * w(i) * 0.5 * up,
      Math.atan2(by - ay, bx - ax),
      (len / n) * 2.6 * (0.8 + r() * 0.4),
      1.8,
      0
    );
  }
  q.fill();
}

/** A bell, the size of a room. */
export function greatBell(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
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
    for (const [t, w] of [
      [0.2, 3],
      [0.74, 6],
      [0.8, 3],
      [0.92, 4],
    ] as const) {
      q.fillStyle = css(c.lit, 0.45);
      q.fillRect(-s, s * t, s * 2, w);
    }
  });
  q.restore();
}

/** Clipped into a box, as trees are where he comes from. */
export function tree(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number): void {
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - s * 0.05, y],
          [x - s * 0.03, y - s],
          [x + s * 0.03, y - s],
          [x + s * 0.06, y],
        ],
        1.5,
        x
      ),
    c.dim,
    4
  );
  const crown = () => cut(q, box(x - s * 0.33, y - s * 1.4, s * 0.66, s * 0.74), s * 0.014, x * 0.3, 14);
  card(q, crown, c.body, 10);
  inside(q, crown, () => {
    marks(q, r, [x - s * 0.5, y - s * 1.6, s * 0.55, s], s / 3, c.lit, 0.6, () => -0.9, s * 0.16, 2.4);
    marks(q, r, [x, y - s * 1.4, s * 0.5, s], s / 3, c.dim, 0.5, () => -0.9, s * 0.18, 2.6);
  });
}

/** Four sides and a roof. */
export function house(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, lamp: number): void {
  const wall = () => cut(q, box(x, y - s, s, s + 30), 1.4, x);
  card(q, wall, c.body, 8);
  inside(q, wall, () => round(q, r, c, x, y - s, s, s + 20));
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - s * 0.14, y - s],
          [x + s * 0.5, y - s * 1.62],
          [x + s * 1.14, y - s],
        ],
        1.5,
        x + 9
      ),
    c.dim,
    7
  );
  // Lit, or, a good way from home, not.
  q.fillStyle = css(lamp ? mix(c.tint, c.th.haze, 0.35) : c.dim, lamp || 0.8);
  for (const i of [0, 1]) q.fillRect(x + s * (0.2 + i * 0.36), y - s * 0.7, s * 0.22, s * 0.26);
}

/** An empty frame, leaning. Somebody else's corners. */
export function frame(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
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

export function beam(q: Ctx, r: Rand, c: Tones, x0: number, y0: number, x1: number, y1: number, w: number): void {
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
export function drape(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, way: number): void {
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
      for (let k = 0; k < 4; k++)
        gouge(
          q,
          x + way * w * u * (1 - 0.34 * Math.sin((k / 4) * 2.5)),
          y + (k * h) / 4 - 10,
          Math.PI / 2 + way * 0.05 * (k - 1.5),
          h / 3.4,
          3 + r() * 5,
          6 * way
        );
      q.fill();
    }
  });
}

/** Leaves on a hanging stem. */
export function vine(q: Ctx, r: Rand, c: Tones, x: number, y: number, len: number, s: number): void {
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
export function reeds(q: Ctx, r: Rand, c: Tones, x0: number, x1: number, y: number, tall: number): void {
  for (let x = x0; x < x1; x += 7 + r() * 9) {
    q.fillStyle = css(mix(c.body, r() < 0.3 ? c.lit : c.dim, r() * 0.5));
    q.beginPath();
    gouge(q, x, y + 10, -Math.PI / 2 + (r() - 0.5) * 0.6, tall * (0.45 + r() * 0.75), 3 + r() * 3, (r() - 0.5) * 34);
    q.fill();
  }
}

export function brokenPipe(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () =>
    cut(
      q,
      [
        [-w / 2, -h / 2 + 20],
        [0, -h / 2 - 8],
        [w / 2, -h / 2 + 12],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      2,
      x + y
    );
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

export function shard(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  card(
    q,
    () =>
      cut(
        q,
        [
          [-s, s * 0.2],
          [s * 0.2, -s * 0.5],
          [s, s * 0.1],
          [s * 0.1, s * 0.46],
        ],
        1.6,
        x
      ),
    c.body,
    10
  );
  q.fillStyle = css(c.lit, 0.5);
  q.beginPath();
  q.moveTo(-s, s * 0.2);
  q.lineTo(s * 0.2, -s * 0.5);
  q.lineTo(s * 0.1, -s * 0.06);
  q.fill();
  q.restore();
}

// --- signs of him ------------------------------------------------------------------------------------------------

/** So many points, from `n` upwards; and at four, no points at all. */
export function points(q: Ctx, x: number, y: number, R: number, n: number, a = -Math.PI / 2): void {
  const deep = n === 4 ? 0 : 0.56 + Math.min(0.24, n * 0.014);
  for (let i = 0; i < (deep ? n * 2 : n); i++) {
    const t = a + (n === 4 ? Math.PI / 4 : 0) + (i / (deep ? n * 2 : n)) * TAU;
    const s = deep && i % 2 ? R * deep : R;
    if (i) q.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
    else q.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
  }
  q.closePath();
}

/**
 * Him, as he was in one of the fights; `R` from the middle to the farthest of his points. `block` is what he is
 * being carved out of, and between which two angles that is still all there is.
 */
export function him(q: Ctx, x: number, y: number, R: number, fight: number, a = 0, block?: readonly [number, number]): void {
  const most = Math.max(...outline(fight).map(([u, v]) => Math.hypot(u, v)));
  const pts = outline(fight).map(([u, v], i): readonly [number, number] => {
    const d = Math.hypot(u, v);
    const at = Math.atan2(v, u);
    const rough = block && at > block[0] && at < block[1] ? (most * (0.92 + wander(i * 0.7) * 0.05)) / d : 1;
    return [u * rough, v * rough];
  });
  const k = R / most;
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  pts.forEach(([u, v], i) => {
    if (i) q.lineTo(x + u * c - v * s, y + u * s + v * c);
    else q.moveTo(x + u * c - v * s, y + u * s + v * c);
  });
  q.closePath();
}

/** One of the things he sticks on himself, before he has. */
export function spare(q: Ctx, x: number, y: number, R: number, a: number): void {
  for (let i = 0; i < 3; i++) {
    const t = a + (i / 3) * TAU;
    const s = i ? R * 0.8 : R * 1.2;
    if (i) q.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
    else q.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
  }
  q.closePath();
}

/** Somebody has been counting: in fives, and he has never needed more than eleven. */
export function tally(q: Ctx, c: Tones, x: number, y: number, n: number, h = 30): void {
  q.fillStyle = css(mix(c.lit, c.glow, 0.4), 0.9);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [g, k] = [Math.floor(i / 5), i % 5];
    const gx = x + g * h * 1.6;
    if (k < 4) gouge(q, gx + k * h * 0.26, y + wander(i * 3 + x) * 3, Math.PI / 2 + wander(i + x) * 0.1, h, 4.4, 1);
    else gouge(q, gx - h * 0.2, y + h * 0.76, -0.5, h * 1.36, 4.4, 1);
  }
  q.fill();
}

/** Up the side of a door, the way you would measure a child. */
export function growth(q: Ctx, c: Tones, x: number, y: number, step: number, to: number, w: number): void {
  q.strokeStyle = q.fillStyle = css(c.lit, 0.95);
  q.lineWidth = 2.4;
  for (let n = 4; n <= to; n++) {
    const at = y - (n - 4) * step;
    q.beginPath();
    q.moveTo(x, at);
    q.lineTo(x + w, at + wander(n * 7) * 2);
    q.stroke();
    q.beginPath();
    points(q, x + w * 0.62, at - 13, 9, n);
    q.fill();
  }
}

/** Round the outside of six squares, all joined: as wide as three and as long as four. */
export const NET = [
  [-0.5, 0],
  [0.5, 0],
  [0.5, 2],
  [1.5, 2],
  [1.5, 3],
  [0.5, 3],
  [0.5, 4],
  [-0.5, 4],
  [-0.5, 2],
  [-1.5, 2],
  [-1.5, 1],
  [-0.5, 1],
] as const;

/** Six squares, all joined. Nobody has said what it is for. */
export function net(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () =>
    cut(
      q,
      NET.map(([u, v]) => [u * s, (v - 2) * s] as const),
      1,
      x,
      18
    );
  card(q, trace, mix(c.body, c.lit, 0.4), 8);
  q.strokeStyle = css(c.dim, 0.8);
  q.lineWidth = 1.6;
  q.setLineDash([4, 4]);
  q.strokeRect(-s / 2, -s, s, s);
  q.beginPath();
  q.moveTo(-s / 2, s);
  q.lineTo(s / 2, s);
  q.stroke();
  q.setLineDash([]);
  q.restore();
}

/** Folded flat and leaned against something. */
export function flats(q: Ctx, c: Tones, x: number, y: number, s: number, n: number, way = 1): void {
  for (let i = 0; i < n; i++) {
    const [dx, lean] = [x + way * i * s * 0.2, way * (0.24 + i * 0.06) * s];
    card(
      q,
      () =>
        cut(
          q,
          [
            [dx + lean, y - s],
            [dx + lean + way * s * 0.09, y - s],
            [dx + way * s * 0.09, y],
            [dx, y],
          ],
          1,
          i + x
        ),
      i % 2 ? c.body : mix(c.body, c.lit, 0.35),
      5
    );
  }
}

/** A hole with corners, where somebody was. */
export function taken(q: Ctx, x: number, y: number, s: number, a = 0): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  cut(q, box(-s / 2, -s / 2, s, s), 1.2, x, 9);
  q.restore();
}

export function shears(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  for (const way of [1, -1]) {
    card(
      q,
      () =>
        cut(
          q,
          [
            [way * -s * 0.1, 0],
            [way * s * 0.13, -s],
            [way * s * 0.05, 0],
          ],
          0.8,
          x
        ),
      mix(c.body, c.lit, 0.6),
      4
    );
    q.strokeStyle = css(c.body);
    q.lineWidth = s * 0.09;
    q.beginPath();
    q.ellipse(way * s * 0.17, s * 0.32, s * 0.12, s * 0.2, way * -0.4, 0, TAU);
    q.stroke();
  }
  q.restore();
}

/** Teeth all round, and a hole through the middle. */
export function crown(q: Ctx, x: number, y: number, w: number, n: number): void {
  const h = w * 0.62;
  q.moveTo(x - w / 2, y);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    q.lineTo(x - w * 0.58 + u * w * 1.16, y - h * (0.8 + 0.2 * Math.sin(u * Math.PI)));
    if (i < n - 1) q.lineTo(x - w * 0.5 + (u + 0.5 / (n - 1)) * w, y - h * 0.4);
  }
  q.lineTo(x + w / 2, y);
  q.closePath();
}
