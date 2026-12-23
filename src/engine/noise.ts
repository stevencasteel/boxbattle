import { Dice } from "./dice";

/** Throws of a pair of dice that belong to this seed and nobody else. */
export function rng(seed: number): () => number {
  const dice = new Dice((seed * 2654435761) | 0);
  return () => dice.roll();
}

/** Smooth wandering between -1 and 1, the same every time for the same place. */
const TABLE = (() => {
  const r = rng(77);
  return Float32Array.from({ length: 1024 }, () => r() * 2 - 1);
})();
export function wander(t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return TABLE[i & 1023] * (1 - u) + TABLE[(i + 1) & 1023] * u;
}
