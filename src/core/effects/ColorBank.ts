/**
 * Interned colour table for hot render paths.
 *
 * Effects refer to colours by small integer ids. Parsing, lerping and CSS string building happen once
 * per distinct colour (or per quantised lerp step) and are cached forever, so the per-frame render
 * loops never build strings or allocate.
 */

interface ColorEntry {
  r: number;
  g: number;
  b: number;
  css: string;
}

const entries: ColorEntry[] = [];
const idByString = new Map<string, number>();
const lerpIds = new Map<number, number>();

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = Math.max(0, Math.min(1, s / 100));
  const ll = Math.max(0, Math.min(1, l / 100));
  if (ss === 0) {
    const v = Math.round(ll * 255);
    return [v, v, v];
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const hue = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [Math.round(hue(hh + 1 / 3) * 255), Math.round(hue(hh) * 255), Math.round(hue(hh - 1 / 3) * 255)];
}

function parse(str: string): [number, number, number] {
  const s = str.trim();
  const hsl = /^hsla?\(\s*(-?[\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/.exec(s);
  if (hsl) return hslToRgb(parseFloat(hsl[1]), parseFloat(hsl[2]), parseFloat(hsl[3]));
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s);
  if (rgb) return [parseFloat(rgb[1]), parseFloat(rgb[2]), parseFloat(rgb[3])];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  return [255, 255, 255];
}

function addEntry(r: number, g: number, b: number): number {
  const rr = Math.round(r);
  const gg = Math.round(g);
  const bb = Math.round(b);
  entries.push({ r: rr, g: gg, b: bb, css: `rgb(${rr}, ${gg}, ${bb})` });
  return entries.length - 1;
}

export const ColorBank = {
  /** Interns a CSS colour (hsl/hsla/rgb/rgba/#hex; alpha is ignored) and returns its id. */
  id(str: string): number {
    const hit = idByString.get(str);
    if (hit !== undefined) return hit;
    const [r, g, b] = parse(str);
    const id = addEntry(r, g, b);
    idByString.set(str, id);
    return id;
  },

  /** Opaque CSS string for an id (use globalAlpha for transparency). */
  css(id: number): string {
    return entries[id]?.css ?? "rgb(255, 255, 255)";
  },

  rgb(id: number): ColorEntry {
    return entries[id] ?? entries[ColorBank.id("#ffffff")];
  },

  /** Colour between `a` and `b` quantised to `steps` levels; `t` in [0,1] (0 = a, 1 = b). */
  lerp(a: number, b: number, t: number, steps = 8): number {
    if (a === b) return a;
    const step = Math.max(0, Math.min(steps, Math.round(t * steps)));
    if (step === 0) return a;
    if (step === steps) return b;
    const key = (a * 4096 + b) * 64 + step;
    const hit = lerpIds.get(key);
    if (hit !== undefined) return hit;
    const ca = entries[a];
    const cb = entries[b];
    const f = step / steps;
    const id = addEntry(ca.r + (cb.r - ca.r) * f, ca.g + (cb.g - ca.g) * f, ca.b + (cb.b - ca.b) * f);
    lerpIds.set(key, id);
    return id;
  },

  /** Hue in degrees of a CSS colour string (-1 when it has no hue information). */
  hueOf(str: string): number {
    const m = /^hsla?\(\s*(-?[\d.]+)/.exec(str.trim());
    if (m) return ((parseFloat(m[1]) % 360) + 360) % 360;
    const id = ColorBank.id(str);
    const { r, g, b } = entries[id];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return -1;
    const d = max - min;
    let h: number;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return ((h * 60) % 360 + 360) % 360;
  },
};
