/** What goes through a post room: pigeonholes, letters, parcels, labels, and a great deal of string. Nothing on any of it can be read. */

import { box, cut, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Somebody's address, from a long way off. */
function scribble(q: Ctx, color: RGB, alpha: number, x: number, y: number, w: number, rows: number, gap: number): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < rows; i++)
    gouge(q, x + (i === rows - 1 ? w * 0.2 : 0), y + i * gap, 0, w * (0.94 - (i % 2) * 0.24), 2, wander(i + x) * 3);
  q.fill();
}

/** Tied both ways, with a bow. Its foot is at `y`. */
export function parcel(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, color: RGB, tilt = 0): void {
  q.save();
  q.translate(x + w / 2, y);
  q.rotate(tilt);
  const front = () => cut(q, box(-w / 2, -h, w, h), 1.6, x + h);
  card(q, front, color, 12);
  inside(q, front, () => {
    // The flap at the end of it, folded in, and the side away from the light.
    q.fillStyle = css(mix(color, c.dim, 0.5), 0.5);
    q.beginPath();
    q.moveTo(w / 2, -h);
    q.lineTo(w * 0.26, -h * 0.5);
    q.lineTo(w / 2, 0);
    q.fill();
    q.fillStyle = css(mix(color, c.lit, 0.8), 0.8);
    q.fillRect(-w / 2, -h, w, Math.max(2, h * 0.03));
    gougeMarks(q, r, [-w / 2, -h, w * 0.9, h], (w * h) / 2600, c.dim, 0.2, DOWN, 34, 2);
    const label = () => cut(q, box(-w * 0.36, -h * 0.4, w * 0.36, h * 0.26), 0.8, x);
    card(q, label, mix(color, BONE, c.day ? 0.6 : 0.2), 3);
    scribble(q, c.dim, 0.7, -w * 0.32, -h * 0.33, w * 0.26, 3, h * 0.06);
  });
  const string = css(mix(c.dim, INK, 0.3));
  q.strokeStyle = string;
  q.lineWidth = Math.max(1.8, w * 0.016);
  q.beginPath();
  const [kx, ky] = [w * 0.09, -h * 0.55];
  q.moveTo(kx, -h - 1);
  q.lineTo(kx + 2, 0);
  q.moveTo(-w / 2 - 1, ky);
  q.lineTo(w / 2 + 1, ky + 2);
  for (const d of [-1, 1]) {
    q.moveTo(kx, ky);
    q.bezierCurveTo(kx + d * w * 0.05, ky - w * 0.14, kx + d * w * 0.2, ky - w * 0.08, kx, ky);
    q.quadraticCurveTo(kx + d * w * 0.04, ky + w * 0.06, kx + d * w * 0.09, ky + w * 0.12);
  }
  q.stroke();
  q.restore();
}

/** How far away a wall of pigeonholes begins, how far off it stops, and how many holes there are between. */
const [HERE, THERE, COLUMNS] = [1.08, 2.8, 7] as const;
/** From one shelf to the next, on the nearest of them. */
const SHELF = 158;

/** An aisle with a wall of pigeonholes on either side of it, going away to `eye`. `wide` is half of how wide it is where you are. */
export interface Aisle {
  eye: Pt;
  wide: number;
  /** Is the sun on this one? */
  sunny: (way: number, column: number, row: number) => boolean;
  /** What the air does to things a long way down it. */
  air: RGB;
}

/** Half as wide as the far end of it looks. */
export const farEnd = ({ wide }: Aisle): number => wide / THERE;

/** The two walls of it. They go on for ever up and down, and there are a great many letters in them. */
export function aisle(q: Ctx, r: Rand, c: Tones, a: Aisle): void {
  for (const way of [-1, 1]) {
    // A place on the wall: so many columns along, and so many shelves down.
    const at = (col: number, row: number): Pt => {
      const z = HERE + ((THERE - HERE) * col) / COLUMNS;
      return [a.eye[0] + (way * a.wide) / z, a.eye[1] + (row * SHELF) / z];
    };
    const quad = (c0: number, c1: number, r0: number, r1: number) => {
      for (const p of [at(c0, r0), at(c1, r0), at(c1, r1), at(c0, r1)]) q.lineTo(...p);
      q.closePath();
    };
    const fill = (tone: RGB, alpha: number, trace: () => void) => {
      q.fillStyle = css(tone, alpha);
      q.beginPath();
      trace();
      q.fill();
    };
    const rows = Math.ceil((SIZE * THERE) / SHELF);
    // The wood of it, a strip for every column, and paler all the way down.
    for (let i = 0; i < COLUMNS; i++)
      fill(mix(mix(c.body, c.dim, 0.35), a.air, (i / COLUMNS) * 0.62), 1, () => quad(i - 0.01, i + 1.01, -rows, rows));
    for (let j = -rows; j < rows; j++)
      for (let i = 0; i < COLUMNS; i++) {
        const [y0, y1] = [at(i, j)[1], at(i, j + 1)[1]];
        const [kind, tall, lean] = [r(), 0.42 + r() * 0.3, r() * 0.12];
        if (y1 < -90 || y0 > SIZE + 90) continue;
        const air = (i / COLUMNS) * 0.62;
        const sun = a.sunny(way, i, j);
        const tone = (color: RGB) => mix(color, a.air, air);
        const wood = mix(c.body, c.dim, sun ? 0 : 0.55);
        if (sun) fill(tone(mix(c.body, c.th.haze, 0.72)), 1, () => quad(i, i + 1, j, j + 1));
        // In the dark; and the board at the far side of it, which is turned to you.
        fill(tone(mix(c.dim, INK, sun ? 0.18 : 0.34)), 1, () => quad(i + 0.08, i + 0.94, j + 0.08, j + 0.88));
        fill(tone(mix(wood, c.dim, 0.3)), 1, () => quad(i + 0.74, i + 0.94, j + 0.14, j + 0.88));
        // One in six is empty, and now and then two of them are one.
        const paper = tone(mix(c.body, c.lit, sun ? 1.5 : 0.45));
        if (kind < 0.55) {
          const n = 2 + Math.floor(r() * 4);
          for (let k = 0; k < n; k++)
            fill(k % 2 ? paper : mix(paper, c.dim, 0.14), 1, () => {
              const x = i + 0.14 + k * 0.12;
              for (const p of [at(x + lean, j + 0.88 - tall), at(x + lean + 0.1, j + 0.88 - tall), at(x + 0.1, j + 0.88), at(x, j + 0.88)])
                q.lineTo(...p);
            });
        } else if (kind < 0.83) {
          fill(mix(paper, wood, 0.4), 1, () => quad(i + 0.16, i + 0.7, j + 0.88 - tall, j + 0.88));
          fill(tone(mix(c.dim, INK, 0.3)), 0.7, () => {
            quad(i + 0.4, i + 0.43, j + 0.88 - tall, j + 0.88);
            quad(i + 0.16, i + 0.7, j + 0.9 - tall * 0.6, j + 0.92 - tall * 0.6);
          });
        }
        // The edge of the shelf, and whose it is.
        fill(tone(mix(wood, c.lit, sun ? 1 : 0.45)), 1, () => quad(i + 0.04, i + 0.96, j + 0.88, j + 0.91));
        fill(tone(mix(wood, c.lit, 0.9)), 1, () => quad(i + 0.34, i + 0.62, j + 0.93, j + 1.03));
      }
  }
}

/** A window as tall as the room, round at the top, with its foot at `y1`: nothing to be seen out of it but the day. */
export function tallWindow(q: Ctx, r: Rand, x: number, half: number, y0: number, y1: number, day: RGB, bar: RGB): void {
  const arch = (d: number) => {
    q.moveTo(x - half + d, y1);
    q.lineTo(x - half + d, y0 + half);
    q.arc(x, y0 + half, half - d, Math.PI, TAU);
    q.lineTo(x + half - d, y1);
    q.closePath();
  };
  card(q, () => arch(-16), bar, 0, 0.3);
  q.fillStyle = css(day);
  q.beginPath();
  arch(0);
  q.fill();
  inside(
    q,
    () => arch(0),
    () => {
      gougeMarks(q, r, [x - half, y0, half * 2, y1 - y0], 60, bar, 0.12, DOWN, 90, 3);
      // Lead, or string: there are no straight ones going across, because they would look like shelves.
      q.strokeStyle = css(bar, 0.7);
      q.lineWidth = 6;
      q.beginPath();
      for (const u of [-0.34, 0.34]) {
        q.moveTo(x + u * half, y0 - 10);
        q.lineTo(x + u * half + wander(u * 9) * 2, y1);
      }
      for (let k = 1; k < 6; k++) {
        const y = y0 + half * 1.1 + k * half * 1.05;
        q.moveTo(x - half, y);
        q.quadraticCurveTo(x, y - half * 0.62, x + half, y);
      }
      q.stroke();
    }
  );
}

/** A mail sack, full, hanging by its neck from (x, y). */
export function sack(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, color: RGB): void {
  const shape = () => {
    q.moveTo(x - w * 0.13, y);
    q.bezierCurveTo(x - w * 0.16, y + h * 0.16, x - w * 0.62, y + h * 0.3, x - w * 0.5, y + h * 0.78);
    q.bezierCurveTo(x - w * 0.44, y + h * 1.03, x + w * 0.42, y + h * 1.05, x + w * 0.5, y + h * 0.8);
    q.bezierCurveTo(x + w * 0.6, y + h * 0.34, x + w * 0.15, y + h * 0.18, x + w * 0.13, y);
    q.closePath();
  };
  // What sticks up out of the neck of it.
  card(q, () => cut(q, [[x - w * 0.12, y + 6], [x - w * 0.24, y - h * 0.1], [x - w * 0.04, y - h * 0.06], [x + w * 0.1, y - h * 0.12], [x + w * 0.23, y - h * 0.08], [x + w * 0.12, y + 6]], 1.4, x), mix(color, c.lit, 0.2), 6); // prettier-ignore
  card(q, shape, color, 18, 0.4);
  inside(q, shape, () => {
    // It bulges, and is pulled into creases at the top.
    q.fillStyle = css(mix(color, INK, 0.4), 0.4);
    q.beginPath();
    q.ellipse(x + w * 0.5, y + h * 0.7, w * 0.42, h * 0.6, 0.2, 0, TAU);
    q.fill();
    q.fillStyle = css(mix(color, INK, 0.45), 0.7);
    q.beginPath();
    for (const [u, a] of [
      [-0.09, 2.05],
      [-0.03, 1.72],
      [0.03, 1.44],
      [0.09, 1.1],
    ] as const)
      gouge(q, x + w * u, y + h * 0.02, a, h * 0.42, 6, u * 60);
    q.fill();
    gougeMarks(q, r, [x - w * 0.5, y + h * 0.3, w * 0.4, h * 0.6], 16, c.lit, 0.4, DOWN, 60, 3);
    const patch = () => cut(q, box(x - w * 0.24, y + h * 0.52, w * 0.36, h * 0.2), 1.2, y);
    card(q, patch, mix(color, BONE, 0.42), 3);
    scribble(q, mix(color, INK, 0.5), 0.8, x - w * 0.2, y + h * 0.58, w * 0.28, 3, h * 0.045);
  });
  q.strokeStyle = css(mix(color, INK, 0.45));
  q.lineWidth = Math.max(3, w * 0.035);
  q.beginPath();
  q.ellipse(x, y + 3, w * 0.135, h * 0.018, 0, 0, TAU);
  q.stroke();
}

/** A letter, turning over as it comes down. (x, y) is the middle of it. */
export function letter(q: Ctx, c: Tones, x: number, y: number, w: number, a: number, color: RGB): void {
  const h = w * 0.62;
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const sheet = () => cut(q, box(-w / 2, -h / 2, w, h), 1, x);
  card(q, sheet, color, 9, 0.24);
  q.strokeStyle = css(mix(color, c.dim, 0.7), 0.8);
  q.lineWidth = 1.8;
  q.beginPath();
  q.moveTo(-w / 2, -h / 2);
  q.lineTo(0, h * 0.12);
  q.lineTo(w / 2, -h / 2);
  q.stroke();
  q.restore();
}

/** A luggage label, hanging by its string from (0, 0). */
export function label(q: Ctx, c: Tones, s: number, color: RGB): void {
  const trace = () => {
    cut(
      q,
      [
        [-s * 0.18, s * 0.3],
        [s * 0.18, s * 0.3],
        [s * 0.4, s * 0.56],
        [s * 0.4, s * 1.7],
        [-s * 0.4, s * 1.7],
        [-s * 0.4, s * 0.56],
      ],
      0.8,
      s,
      18
    );
    q.moveTo(s * 0.09, s * 0.52);
    q.arc(0, s * 0.52, s * 0.09, 0, TAU);
  };
  card(q, trace, color, 8, 0.24);
  q.strokeStyle = css(mix(c.dim, INK, 0.3));
  q.lineWidth = Math.max(1.6, s * 0.03);
  q.beginPath();
  q.moveTo(0, 0);
  q.quadraticCurveTo(-s * 0.12, s * 0.3, 0, s * 0.5);
  q.quadraticCurveTo(s * 0.12, s * 0.3, 0, 0);
  q.stroke();
  scribble(q, c.dim, 0.75, -s * 0.28, s * 0.94, s * 0.54, 4, s * 0.17);
}
