/**
 * Colour is grammar, and there are only four words in it:
 *   green  you
 *   red    hurts, and can be struck
 *   amber  is about to hurt
 *   bone   everything that is neither
 * The rest is the dark (or the light) it happens in.
 */
export type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const css = (c: RGB, a = 1): string =>
  a >= 1 ? `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})` : `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${a.toFixed(3)})`;

export const BONE = hex("#f4ead6");
export const INK = hex("#191a28");
export const GREEN = hex("#3fe086");
export const RED = hex("#f2433f");
export const BLOOD = hex("#a01d30");
export const AMBER = hex("#ffb52e");

export interface Theme {
  wall: RGB;
  field: RGB;
  /** Unlit organ pipes. */
  pipe: RGB;
  slab: RGB;
  /** The bright line you can stand on. */
  edge: RGB;
  spike: RGB;
  spikeTip: RGB;
  text: RGB;
  player: RGB;
  playerEdge: RGB;
  /** What a lit pipe is mixed towards. */
  lit: RGB;
}

const LIGHT: Theme = {
  wall: hex("#e9dfc9"),
  field: hex("#f6eedd"),
  pipe: hex("#efe5d0"),
  slab: hex("#cfc3aa"),
  edge: INK,
  spike: hex("#e9dfc9"),
  spikeTip: hex("#e9dfc9"),
  text: INK,
  player: hex("#1fae62"),
  playerEdge: hex("#0b5a35"),
  lit: hex("#1fae62"),
};

const dark = (wall: string, field: string, pipe: string, slab: string, spike: string): Theme => ({
  wall: hex(wall),
  field: hex(field),
  pipe: hex(pipe),
  slab: hex(slab),
  edge: BONE,
  spike: hex(spike),
  spikeTip: RED,
  text: BONE,
  player: GREEN,
  playerEdge: hex("#e4ffee"),
  lit: GREEN,
});

/** The fight goes from light into the dark, and comes back out. */
export const THEMES = {
  light: LIGHT,
  one: dark("#141626", "#20243c", "#272c47", "#3b4163", "#5b2136"),
  two: dark("#150f20", "#261b37", "#2f2243", "#493661", "#5f1d33"),
  three: dark("#0b080f", "#17111d", "#1f1727", "#3a2b43", "#7a1c2e"),
} as const;

/** Every colour part of the way from one theme to another. */
export function blend(a: Theme, b: Theme, t: number): Theme {
  if (t >= 1) return b;
  const out = {} as Record<keyof Theme, RGB>;
  for (const k of Object.keys(a) as (keyof Theme)[]) out[k] = mix(a[k], b[k], t);
  return out;
}

export const PHASE_THEMES: readonly Theme[] = [THEMES.one, THEMES.two, THEMES.three];
