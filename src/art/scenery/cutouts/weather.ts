/** Clouds, and the pale banks and dark wisps of them that hang in the way on the roads. */

import { blob, box, cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { ALONG, gougeMarks, scale } from "./card";
import type { Paint, Rand, Tones } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { INK, css, mix, type RGB } from "@/game/palette";

/** One row of puffs, joined along the bottom and flat underneath, as if stood on a shelf. */
function scallops(q: Ctx, puffs: readonly Puff[], x: number, y: number, w: number, h: number): void {
  puffs.forEach(([px, py, pr], i) => blob(q, px, py, pr, 2.6, i * 7 + x));
  cut(q, box(x + w * 0.05, y - h * 0.12, w * 0.9, h * 0.36), 4, x + y, 30);
  // And a second shelf under that, not as long.
  cut(q, box(x + w * 0.2, y + h * 0.1, w * 0.52, h * 0.3), 3, x + y + 4, 30);
}
type Puff = readonly [x: number, y: number, r: number];

/** Clouds are two rows of scallops: one with the light on it, and one standing in front of that with the light behind it. */
export function cloud(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  const n = Math.max(3, Math.round(w / 74));
  const row = (tall: number, wide: number, n: number): Puff[] =>
    Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n;
      const s = Math.sin(u * Math.PI) ** 0.6;
      const from = x + (w * (1 - wide)) / 2;
      return [
        from + u * w * wide,
        y - h * tall * s * (0.6 + r() * 0.7),
        Math.max(16, ((w * wide) / n) * (0.62 + r() * 0.36) * (0.6 + s * 0.5)),
      ];
    });
  const piece = (puffs: readonly Puff[], body: RGB, foot: number, curls: number) => {
    const trace = () => scallops(q, puffs, x, y + foot, w, h);
    // All one piece, so the puffs are joined and not cut out of one another.
    q.save();
    q.shadowColor = `rgb(0 0 0 / ${c.day ? 0.14 : 0.3})`;
    q.shadowBlur = 16 * scale;
    q.shadowOffsetX = 5 * scale;
    q.shadowOffsetY = 9 * scale;
    q.beginPath();
    trace();
    // Seen from where the light isn't; then the face of it, a little nearer the sun, so that the edge of the card shows all the way round.
    q.fillStyle = css(mix(body, c.day ? mix(c.tint, INK, 0.2) : c.dim, c.day ? 0.7 : 0.4));
    q.fill("nonzero");
    q.restore();
    q.save();
    q.beginPath();
    trace();
    q.clip("nonzero");
    q.fillStyle = css(mix(body, c.sun, c.day ? 1 : 0.62));
    q.beginPath();
    q.save();
    q.translate(-h * 0.05, -h * 0.09);
    trace();
    q.fill("nonzero");
    q.restore();
    q.fillStyle = css(body);
    q.beginPath();
    q.save();
    q.translate(-h * 0.012, -h * 0.045);
    trace();
    q.clip("nonzero");
    q.translate(h * 0.045, h * 0.075);
    q.beginPath();
    trace();
    q.fill("nonzero");
    q.restore();
    q.beginPath();
    q.rect(x - 60, y - h * 2, w + 120, h * 4);
    inkOver(q, "worn", c.day ? 0.12 : 0.2);
    // A few curls inside each puff, on the side the light is.
    for (const [px, py, pr] of puffs) {
      for (let k = 0; k < curls; k++) {
        q.strokeStyle = css(c.day ? mix(c.tint, INK, 0.14) : mix(body, c.sun, 0.5), 0.3 - k * 0.1);
        q.lineWidth = 3 - k * 0.7;
        q.beginPath();
        const s = pr * (0.84 - k * 0.24);
        for (let t = 0; t <= 12; t++) {
          const a = Math.PI * (1.02 + (t / 12) * (0.7 - k * 0.16));
          const rr = s + wander(px + t * 0.6 + k * 9) * 2.4;
          q.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
        }
        q.stroke();
      }
    }
    gougeMarks(q, r, [x, y + h * 0.04, w, h * 0.3], w / 12, c.dim, c.day ? 0.12 : 0.34, ALONG, 44, 3);
    q.restore();
  };
  piece(row(0.62, 0.72, Math.max(2, n - 1)), mix(c.body, c.sun, c.day ? 0.5 : 0.24), -h * 0.08, 1);
  piece(row(0.2, 1, n), c.body, h * 0.06, 2);
}

/** The same card, with more air in front of it. */
export const paler = (c: Tones, t: number): Tones => ({
  ...c,
  body: mix(c.body, mix(c.th.haze, c.sun, 0.3), t),
  lit: mix(c.lit, c.sun, t * 0.6),
  dim: mix(c.dim, c.th.haze, t),
});

export const clouds =
  (...at: readonly (readonly [number, number, number, number])[]): Paint =>
  (q, c, r) => {
    for (const [x, y, w, h] of at) cloud(q, r, c, x, y, w, h);
  };

/** Weather a very long way off, going by on its own. */
export const HIGH_CLOUDS: Paint = (q, c, r) => {
  // So far away that it is nearly the colour of the light.
  const far = { ...c, body: mix(c.body, mix(c.th.haze, c.sun, 0.45), c.day ? 0.4 : 0.36) };
  HIGH(q, far, r);
};
const HIGH = clouds([-60, 210, 420, 90], [470, 120, 380, 80], [300, 470, 460, 90], [-40, 700, 360, 80], [560, 800, 420, 90]);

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
    const pale = paler(c, 0.52);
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
