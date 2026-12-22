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

/**
 * It goes from light into the dark, side by side, and comes back out in one long fall. None of the
 * places is ever red, green or amber: those words are taken.
 */
export const THEMES = {
  light: LIGHT,
  one: dark("#141626", "#20243c", "#272c47", "#3b4163", "#5b2136"),
  up: dark("#12203a", "#1b3355", "#213c62", "#3a5c88", "#5b2136"),
  upB: dark("#101c3e", "#1a2c60", "#20346d", "#3b5299", "#5b2140"),
  upC: dark("#16173f", "#24265f", "#2b2d6c", "#484b9b", "#5b2143"),
  two: dark("#150f20", "#261b37", "#2f2243", "#493661", "#5f1d33"),
  twoB: dark("#1d0f22", "#351b3d", "#40224a", "#613a6d", "#66203b"),
  right: dark("#1c1a22", "#332f3d", "#3c3747", "#5d566c", "#642638"),
  rightB: dark("#191722", "#2c293f", "#35314b", "#545073", "#642638"),
  three: dark("#0b080f", "#17111d", "#1f1727", "#3a2b43", "#7a1c2e"),
  threeB: dark("#070a12", "#0e1422", "#151c2d", "#2c3850", "#7a1c2e"),
  threeC: dark("#050406", "#0b090d", "#121015", "#2a2630", "#7a1c2e"),
  down: dark("#1a1626", "#2d2740", "#36304b", "#57507a", "#7a1c2e"),
  downB: dark("#3a3350", "#574d74", "#625880", "#8a80ab", "#7a1c34"),
  /** The first light, with thorns still in it. */
  morning: { ...LIGHT, wall: hex("#d3cad3"), field: hex("#e6dee0"), pipe: hex("#dcd3d8"), slab: hex("#aa9fb2"), spike: hex("#a01d30"), spikeTip: RED },
} as const;
