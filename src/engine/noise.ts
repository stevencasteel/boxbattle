/** Dice that always fall the same way, for the same seed. */
export function rng(seed: number): () => number {
  let s = (seed * 2654435761) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
