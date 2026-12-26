/** What is kept in a workbasket, very big: bobbins, buttons, a pin cushion, hanks of thread, needles, and the basket. */

import { blob, box, cut, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { BLACK } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Standing on (x, y), `w` across its ends and `h` tall, with `thread` round it. */
export function bobbin(q: Ctx, c: Tones, x: number, y: number, w: number, h: number, thread: RGB): void {
  const end = h * 0.13;
  const [top, foot] = [y - h + end, y - end];
  const wound = () => {
    q.moveTo(x - w * 0.34, top);
    q.quadraticCurveTo(x - w * 0.46, (top + foot) / 2, x - w * 0.34, foot);
    q.lineTo(x + w * 0.34, foot);
    q.quadraticCurveTo(x + w * 0.46, (top + foot) / 2, x + w * 0.34, top);
    q.closePath();
  };
  const [pale, dark] = [mix(thread, c.lit, 0.5), mix(thread, BLACK, 0.4)];
  card(q, wound, thread, 16, 0.2);
  inside(q, wound, () => {
    // Round and round, a little uphill, and now and then one that has crossed over the rest.
    const gap = Math.max(5, h / 34);
    for (let t = top - w * 0.1, i = 0; t < foot + 10; t += gap, i++) {
      for (const [d, color, wide] of [
        [0, dark, gap * 0.34],
        [gap * 0.4, pale, gap * 0.22],
      ] as const) {
        q.strokeStyle = css(color, 0.75);
        q.lineWidth = wide;
        q.beginPath();
        q.moveTo(x - w * 0.5, t + d + w * 0.08);
        q.quadraticCurveTo(x, t + d + w * 0.13 + wander(i * 3 + x) * 2, x + w * 0.5, t + d);
        q.stroke();
      }
    }
    // Rounded: the light down one side, and the dark down the other.
    q.fillStyle = css(dark, 0.55);
    q.fillRect(x + w * 0.16, top, w * 0.4, foot - top);
    q.fillRect(x + w * 0.27, top, w * 0.3, foot - top);
    q.fillStyle = css(pale, 0.3);
    q.fillRect(x - w * 0.27, top, w * 0.14, foot - top);
  });
  for (const [ey, way] of [
    [foot, 1],
    [top, -1],
  ] as const) {
    const disc = () =>
      cut(
        q,
        [
          [x - w * 0.36, ey],
          [x + w * 0.36, ey],
          [x + w / 2, ey + way * end * 0.45],
          [x + w / 2, ey + way * end],
          [x - w / 2, ey + way * end],
          [x - w / 2, ey + way * end * 0.45],
        ],
        1.6,
        x + ey
      );
    const wood = mix(c.body, c.lit, 0.5);
    card(q, disc, wood, 10);
    inside(q, disc, () => {
      q.fillStyle = css(mix(wood, c.lit, 0.7));
      q.fillRect(x - w / 2, way > 0 ? ey + end * 0.45 : ey - end, w, end * 0.14);
      q.fillStyle = css(mix(c.dim, BLACK, 0.2), 0.6);
      q.fillRect(x + w * 0.14, ey - end * 1.2, w * 0.5, end * 2.4);
    });
  }
}

/** Four holes, or two, and a rim. It is turned a little away from you: `squash` is how much. */
export function button(
  q: Ctx,
  r: Rand,
  c: Tones,
  x: number,
  y: number,
  R: number,
  a: number,
  squash = 0.86,
  holes = 4,
  color = mix(c.body, c.lit, 0.3)
): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  q.scale(1, squash);
  const holed = () => {
    blob(q, 0, 0, R, R * 0.012, R + x);
    for (let i = 0; i < holes; i++) {
      const t = (i / holes) * TAU + 0.78;
      q.moveTo(Math.cos(t) * R * 0.27 + R * 0.12, Math.sin(t) * R * 0.27);
      q.arc(Math.cos(t) * R * 0.27, Math.sin(t) * R * 0.27, R * 0.12, 0, TAU);
    }
  };
  // How thick it is.
  q.save();
  q.translate(R * 0.045, R * 0.075);
  card(q, holed, mix(c.dim, BLACK, 0.35), 16);
  q.restore();
  card(q, holed, color, 0);
  inside(q, holed, () => {
    // A rim, and the dish inside it: each is lit on the side the other isn't.
    for (const [k, wide, light, dark] of [
      [0.9, 0.05, -2.36, 0.78],
      [0.7, 0.045, 0.78, -2.36],
    ] as const) {
      q.lineWidth = R * wide;
      for (const [mid, tone] of [
        [light, mix(color, c.lit, 0.75)],
        [dark, mix(color, BLACK, 0.38)],
      ] as const) {
        q.strokeStyle = css(tone);
        q.beginPath();
        q.arc(0, 0, R * k, mid - 1.25, mid + 1.25);
        q.stroke();
      }
    }
    gougeMarks(
      q,
      r,
      [-R, -R, R * 2, R * 2],
      R / 3,
      mix(color, c.lit, 0.6),
      0.35,
      (px, py) => Math.atan2(py, px) + Math.PI / 2,
      R * 0.24,
      2
    );
  });
  q.restore();
}

/**
 * Fat and round, and pulled in by its thread to a button on the top, with leaves cut out of felt round that. `y` is the
 * foot of it. It is made of `cloth`.
 */
export function pinCushion(q: Ctx, r: Rand, c: Tones, x: number, y: number, R: number, cloth: RGB): void {
  const [cy, ry] = [y - R * 0.78, R * 0.78];
  const top: Pt = [x, cy - ry * 0.62];
  // Pins go in behind the button, and lean every way.
  for (const [i, a] of [-0.62, -0.3, 0.16, 0.5].entries()) {
    const long = R * (0.72 + r() * 0.3);
    const [px, py] = [top[0] + Math.sin(a) * long * 1.2, top[1] - Math.cos(a) * long];
    q.strokeStyle = css(mix(c.lit, c.glow, 0.2));
    q.lineWidth = Math.max(2.4, R * 0.02);
    q.beginPath();
    q.moveTo(top[0] + Math.sin(a) * R * 0.5, top[1] + R * 0.02);
    q.lineTo(px, py);
    q.stroke();
    card(q, () => blob(q, px, py, R * 0.07, 0.6, i), mix(i % 2 ? c.tint : c.lit, c.body, 0.2), 5);
  }
  // Every seam pulls it in a little where it goes over the edge.
  const round = () => {
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU;
      const k = 0.955 + Math.abs(Math.sin(a * 4 + 0.5)) * 0.05;
      q.lineTo(x + Math.cos(a) * R * k, cy + Math.sin(a) * ry * k);
    }
    q.closePath();
  };
  const [pale, dark] = [mix(cloth, c.lit, 0.55), mix(cloth, BLACK, 0.45)];
  card(q, round, cloth, 18, 0.36);
  inside(q, round, () => {
    // Round, so one side of it is in the dark.
    for (const [dx, tone, alpha] of [
      [0.24, dark, 0.4],
      [0.5, dark, 0.4],
    ] as const) {
      q.fillStyle = css(tone, alpha);
      q.beginPath();
      q.rect(x - R * 2, cy - R * 2, R * 4, R * 4);
      q.ellipse(x - R * dx, cy - ry * dx * 0.8, R * 1.04, ry * 1.12, 0, 0, TAU);
      q.fill("evenodd");
    }
    q.lineCap = "round";
    for (const k of [-1.15, -0.72, -0.24, 0.24, 0.72, 1.15]) {
      for (const [d, tone, wide, dash] of [
        [0, dark, R * 0.06, []],
        [R * 0.045, pale, R * 0.026, []],
        [-R * 0.06, pale, R * 0.018, [R * 0.05, R * 0.06]],
      ] as const) {
        q.strokeStyle = css(tone, 0.8);
        q.lineWidth = wide;
        q.setLineDash([...dash]);
        q.beginPath();
        q.moveTo(...top);
        q.bezierCurveTo(x + k * R * 0.9 + d, cy - ry * 0.9, x + k * R * 1.12 + d, cy + ry * 0.2, x + k * R * 0.55 + d, cy + ry * 1.04);
        q.stroke();
      }
    }
    q.setLineDash([]);
    gougeMarks(q, r, [x - R * 0.85, cy - ry * 0.7, R * 0.9, ry], R / 7, pale, 0.4, DOWN, R * 0.2, 2.2);
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.5;
    q.save();
    q.translate(...top);
    q.scale(1, 0.62);
    q.rotate(a);
    card(
      q,
      () => {
        q.moveTo(0, -R * 0.05);
        q.quadraticCurveTo(R * 0.28, -R * 0.2, R * 0.46, 0);
        q.quadraticCurveTo(R * 0.28, R * 0.2, 0, R * 0.05);
        q.closePath();
      },
      mix(c.body, c.lit, a > 2 && a < 5 ? 0.75 : 0.35),
      5
    );
    q.restore();
  }
  button(q, r, c, top[0], top[1], R * 0.17, 0, 0.62, 2, mix(c.body, c.lit, 0.9));
}

/** A pocket sewn on to the lining, against the side of the window: whatever is in it is drawn first. Its mouth sags. */
export function pocket(q: Ctx, r: Rand, c: Tones, way: 1 | -1, y: number, w: number, h: number, color: RGB): void {
  const x = way > 0 ? 0 : SIZE;
  const mouth = (d: number, over: number) => {
    q.moveTo(x - way * 40, y + d);
    q.quadraticCurveTo(x + way * w * 0.5, y + h * 0.2 + d, x + way * (w - over), y - h * 0.12 + d);
  };
  const shape = () => {
    mouth(0, 0);
    q.quadraticCurveTo(x + way * (w + 10), y + h * 0.7, x + way * w * 0.62, y + h * 0.94);
    q.quadraticCurveTo(x + way * w * 0.3, y + h * 1.04, x - way * 40, y + h);
    q.closePath();
  };
  card(q, shape, color, 18, 0.34);
  inside(q, shape, () => {
    gougeMarks(q, r, [Math.min(x, x + way * w), y, w, h], h / 7, c.dim, 0.5, () => -0.8, 40, 2.4);
    q.lineCap = "round";
    for (const [d, tone, wide, dash] of [
      [5, mix(color, c.lit, 0.8), 5, []],
      [17, c.dim, 3.6, [11, 8]],
      [15.6, mix(color, c.lit, 1.2), 2.8, [11, 8]],
    ] as const) {
      q.strokeStyle = css(tone, 0.9);
      q.lineWidth = wide;
      q.setLineDash([...dash]);
      q.beginPath();
      mouth(d, 0);
      q.stroke();
    }
    q.setLineDash([]);
  });
}

/** A hank of thread, twisted once and hung up by one end. */
export function hank(q: Ctx, c: Tones, x: number, y: number, w: number, h: number, thread: RGB): void {
  const strand = (k: number) => {
    // `k` is which strand, from -1 to 1. They cross over a third of the way down.
    q.moveTo(x + k * w * 0.1, y);
    q.bezierCurveTo(x - w * 0.7 + k * w * 0.2, y + h * 0.2, x + w * 0.5 + k * w * 0.2, y + h * 0.24, x + k * w * 0.16, y + h * 0.36);
    q.bezierCurveTo(x - w * 0.7 - k * w * 0.26, y + h * 0.6, x - w * 0.4 + k * w * 0.3, y + h, x + k * w * 0.2, y + h);
    q.bezierCurveTo(x + w * 0.4 + k * w * 0.3, y + h, x + w * 0.7 - k * w * 0.26, y + h * 0.6, x - k * w * 0.16, y + h * 0.36);
    q.bezierCurveTo(x - w * 0.5 + k * w * 0.2, y + h * 0.24, x + w * 0.7 + k * w * 0.2, y + h * 0.2, x + k * w * 0.1, y);
  };
  q.lineCap = "round";
  for (const [d, color] of [
    [7, "rgb(0 0 0 / 0.3)"],
    [0, css(mix(thread, BLACK, 0.42))],
  ] as const) {
    q.save();
    q.translate(d, d * 1.4);
    q.strokeStyle = color;
    q.lineWidth = w * 0.24;
    q.beginPath();
    strand(0);
    q.stroke();
    q.restore();
  }
  for (let i = 0; i < 9; i++) {
    const k = i / 4 - 1;
    q.strokeStyle = css(mix(thread, i % 3 ? c.lit : BLACK, i % 3 ? 0.18 + (1 - i / 9) * 0.45 : 0.25));
    q.lineWidth = w * 0.028;
    q.beginPath();
    strand(k * 0.5);
    q.stroke();
  }
  const band = () => cut(q, box(x - w * 0.24, y + h * 0.31, w * 0.48, h * 0.1), 1.4, x);
  card(q, band, mix(c.body, c.lit, 0.75), 6);
}

/** A needle from its eye at (x, y), pointing along `a`. */
export function needle(q: Ctx, c: Tones, x: number, y: number, long: number, a: number): void {
  const w = long * 0.02;
  q.save();
  q.translate(x, y);
  q.rotate(a);
  card(
    q,
    () => {
      q.moveTo(0, -w * 0.5);
      q.quadraticCurveTo(-w * 1.6, 0, 0, w * 0.5);
      q.lineTo(long * 0.2, w);
      q.quadraticCurveTo(long * 0.7, w * 0.8, long, 0);
      q.quadraticCurveTo(long * 0.7, -w * 0.8, long * 0.2, -w);
      q.closePath();
      q.moveTo(w * 1.4, 0);
      q.ellipse(w * 4, 0, w * 3, w * 0.42, 0, 0, TAU);
    },
    mix(c.body, c.lit, 0.7),
    8
  );
  q.fillStyle = css(c.lit, 0.9);
  q.beginPath();
  gouge(q, long * 0.2, -w * 0.45, 0, long * 0.66, w * 0.3);
  q.fill();
  q.restore();
}

/** From one row of the weave to the next, next to the size of the top. */
const STEP = 0.077;

/** The inside of a basket, from the bottom of it: the light where it is open, and the weave coming down all round. */
export function basket(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, near: RGB, dark: RGB): void {
  const rows = 44;
  const across = 34;
  const at = (a: number, k: number) => [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k] as const;
  for (let j = rows; j >= 0; j--) {
    const [k0, k1] = [1 + j * STEP, 1 + (j + 1) * STEP];
    const air = Math.max(0, 1 - j / 26);
    for (let i = -1; i <= across; i++) {
      // Over one and under the next, and the other way about in the row below.
      const over = (i + j) % 2 === 0;
      const [a0, a1] = [((i - 0.06) / across) * Math.PI, ((i + 1.06) / across) * Math.PI];
      const m = (a0 + a1) / 2;
      const body = mix(dark, near, 0.2 + air * 0.8);
      const tone = over ? mix(body, near, 0.32) : mix(body, dark, 0.5);
      const bulge = over ? 0.012 : -0.004;
      q.beginPath();
      q.moveTo(...at(a0, k0 + 0.012));
      q.quadraticCurveTo(...at(m, k0 - bulge), ...at(a1, k0 + 0.012));
      q.lineTo(...at(a1, k1 - 0.01));
      q.quadraticCurveTo(...at(m, k1 + bulge), ...at(a0, k1 - 0.01));
      q.closePath();
      q.fillStyle = css(tone);
      q.fill();
      if (!over || r() < 0.25) continue;
      const [gx, gy] = at(a0 + (a1 - a0) * 0.2, k0 + (k1 - k0) * 0.3);
      const [ex, ey] = at(a1, k0 + (k1 - k0) * 0.3);
      q.beginPath();
      gouge(q, gx, gy, Math.atan2(ey - gy, ex - gx), Math.hypot(ex - gx, ey - gy) * 0.8, 2.2);
      q.fillStyle = css(mix(tone, c.lit, 0.4 * air + 0.1), 0.8);
      q.fill();
    }
  }
}
