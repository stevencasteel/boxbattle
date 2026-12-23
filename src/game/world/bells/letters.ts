import type { Place } from "../ground";
import { makeBell, type Bell } from "./bell";

/** The letters of the title. They ring like bells, but they stand on the ground instead of hanging, and fall down at the end. */

export type Letters = readonly { c: string; x: number; y: number; s: number }[];

/** Eight pipes, and eight letters if you don't count the one he is asleep in. */
const pipes = (letters: Letters): number[][] => {
  const order = letters.filter((l) => l.c !== "O").sort((a, b) => a.x + a.s / 2 - (b.x + b.s / 2) || a.y - b.y);
  return letters.map((l) => (l.c === "O" ? [] : [order.indexOf(l)]));
};

/** All of them, standing where they belong, or that far to one side of it. */
export function standLetters(letters: Letters, of: Place, ox = 0): Bell[] {
  const marks = pipes(letters);
  return letters.map((l, i) => ({ ...makeBell(l.x + l.s / 2 + ox, l.y + l.s / 2, l.s, of, 1), letter: l.c, marks: marks[i] }));
}

/** All of them, about to drop in one at a time. */
export const dropLetters = (letters: Letters): Bell[] => standLetters(letters, "here").map((b, i) => ({ ...b, lift: 620 + i * 95 }));

/** One tick of dropping in, or of falling down. Did it hit home? */
export function moveLetter(b: Bell, dt: number): boolean {
  let landed = false;
  if (b.lift > 0) {
    b.liftV -= 5200 * dt;
    b.lift += b.liftV * dt;
    if (b.lift <= 0) {
      b.lift = 0;
      b.sqV = Math.min(5, -b.liftV / 420);
      b.liftV = 0;
      landed = true;
    }
  }
  if (b.falling) {
    b.falling.vy += 1700 * dt;
    b.x += b.falling.vx * dt;
    b.y += b.falling.vy * dt;
    b.a += b.falling.va * dt;
    b.av = 0;
  }
  return landed;
}
