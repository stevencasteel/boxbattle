/** Clouds, and the pale banks and dark wisps of them that hang in the way on the roads. */

import { blob, box, cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { ALONG, gougeMarks, scale } from "./card";
import type { Paint, Rand, Tones } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";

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
  inkOver(q, "worn", 0.34);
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
  gougeMarks(q, r, [x, y + h * 0.02, w, h * 0.34], w / 9, c.dim, 0.5, ALONG, 44, 3);
  q.restore();
}

/** The same card, with more air in front of it. */
export const paler = (c: Tones, t: number): Tones => ({
  ...c,
  body: mix(c.body, c.th.haze, t),
  lit: mix(c.lit, c.th.haze, t * 0.6),
  dim: mix(c.dim, c.th.haze, t),
});

export const clouds =
  (...at: readonly (readonly [number, number, number, number])[]): Paint =>
  (q, c, r) => {
    for (const [x, y, w, h] of at) cloud(q, r, c, x, y, w, h);
  };

/** Weather a very long way off, going by on its own. */
export const HIGH_CLOUDS = clouds([-60, 210, 420, 90], [470, 120, 380, 80], [300, 470, 460, 90], [-40, 700, 360, 80], [560, 800, 420, 90]);

/** Bits of weather in the corners, near enough to touch. */
export const CORNER_WISPS = clouds([-150, 420, 210, 90], [946, 900, 210, 100]);

export const CLOSE_PUFFS: Paint = (q, c) => {
  q.fillStyle = css(c.body);
  for (const [x, y, s] of [
    [-40, 300, 110],
    [1040, 760, 120],
  ] as const) {
    q.beginPath();
    blob(q, x, y, s, 8, x);
    blob(q, x, y + s * 0.8, s * 0.7, 6, y);
    q.fill();
  }
};

/** All the weather that hangs in the way. It is pale, because you have to see through it. */
export const cloudBanks =
  (...at: readonly (readonly [number, number, number, number])[]): Paint =>
  (q, c, r) => {
    const pale = paler(c, 0.34);
    for (const [x, y, w, h] of at) {
      q.strokeStyle = css(pale.lit, 0.5);
      q.lineWidth = 1.6;
      q.beginPath();
      // It is held up like everything else.
      for (const u of [0.3, 0.7]) {
        q.moveTo(x + w * u, y - h * 0.2);
        q.lineTo(x + w * u, y - 340);
      }
      q.stroke();
      cloud(q, r, pale, x, y, w, h);
    }
  };

/** Out of focus, in the corners, and nothing but dark. */
export const darkCorner = (q: Ctx, c: Tones, x: number, y: number, w: number, h: number): void => {
  q.fillStyle = css(c.body);
  q.beginPath();
  q.moveTo(x, y);
  q.lineTo(x + w, y);
  q.quadraticCurveTo(x + w * 0.3, y + h * 0.24, x, y + h);
  q.fill();
};
