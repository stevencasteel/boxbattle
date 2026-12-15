/**
 * Pre-rendered radial glow sprites for additive ("lighter") bloom.
 *
 * Built lazily once per kind, then stamped with drawImage — far cheaper than shadowBlur and with zero
 * per-frame gradient allocation. Colour roles follow the chromatic grammar: red = boss, green = player,
 * cyan = minion logic, yellow = telegraph accent only, white = impact.
 */
export type GlowKind = "boss" | "bossCore" | "telegraph" | "player" | "minion" | "white" | "molten" | "shadow" | "vignette";

const SIZE = 128;
const cache = new Map<GlowKind, HTMLCanvasElement>();

const STOPS: Record<GlowKind, ReadonlyArray<[number, string]>> = {
  boss: [
    [0, "rgba(255, 70, 90, 0.55)"],
    [0.35, "rgba(235, 30, 60, 0.28)"],
    [0.7, "rgba(160, 10, 40, 0.08)"],
    [1, "rgba(120, 0, 30, 0)"],
  ],
  bossCore: [
    [0, "rgba(255, 255, 255, 1)"],
    [0.18, "rgba(255, 236, 220, 0.95)"],
    [0.4, "rgba(255, 110, 70, 0.6)"],
    [0.7, "rgba(230, 30, 60, 0.22)"],
    [1, "rgba(200, 0, 40, 0)"],
  ],
  telegraph: [
    [0, "rgba(255, 255, 235, 1)"],
    [0.25, "rgba(255, 228, 110, 0.75)"],
    [0.6, "rgba(255, 190, 40, 0.2)"],
    [1, "rgba(255, 170, 0, 0)"],
  ],
  player: [
    [0, "rgba(220, 255, 230, 0.85)"],
    [0.3, "rgba(90, 240, 140, 0.45)"],
    [0.7, "rgba(34, 197, 94, 0.12)"],
    [1, "rgba(34, 197, 94, 0)"],
  ],
  minion: [
    [0, "rgba(200, 250, 255, 0.7)"],
    [0.35, "rgba(60, 200, 235, 0.3)"],
    [1, "rgba(30, 150, 210, 0)"],
  ],
  white: [
    [0, "rgba(255, 255, 255, 1)"],
    [0.3, "rgba(255, 255, 255, 0.55)"],
    [1, "rgba(255, 255, 255, 0)"],
  ],
  /** Near-black backing halo (draw with source-over): carves a silhouette out of busy/red backgrounds. */
  shadow: [
    [0, "rgba(3, 1, 5, 0.9)"],
    [0.45, "rgba(4, 1, 6, 0.78)"],
    [0.75, "rgba(4, 1, 6, 0.32)"],
    [1, "rgba(4, 1, 6, 0)"],
  ],
  /**
   * Flat-topped dimmer (source-over): a plateau that darkens whatever is behind it by ~1/3, then a soft
   * shoulder over the outer ~40% of the radius. Pools the arena down around the boss's whole form.
   */
  vignette: [
    [0, "rgba(2, 1, 5, 0.42)"],
    [0.55, "rgba(2, 1, 5, 0.38)"],
    [0.78, "rgba(2, 1, 5, 0.18)"],
    [1, "rgba(2, 1, 5, 0)"],
  ],
  molten: [
    [0, "rgba(255, 245, 225, 1)"],
    [0.3, "rgba(255, 140, 70, 0.7)"],
    [0.7, "rgba(230, 40, 40, 0.2)"],
    [1, "rgba(200, 20, 30, 0)"],
  ],
};

export function getGlowSprite(kind: GlowKind): HTMLCanvasElement {
  let canvas = cache.get(kind);
  if (canvas) return canvas;
  canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
    for (const [stop, color] of STOPS[kind]) grad.addColorStop(stop, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, SIZE, SIZE);
  }
  cache.set(kind, canvas);
  return canvas;
}

/** Stamps a glow sprite centred on (x, y) with the given radius. Caller sets compositing/alpha. */
export function drawGlow(ctx: CanvasRenderingContext2D, kind: GlowKind, x: number, y: number, radius: number): void {
  if (radius <= 0.5) return;
  ctx.drawImage(getGlowSprite(kind), x - radius, y - radius, radius * 2, radius * 2);
}

/** Same as drawGlow but squashed vertically (ground glows, orbit planes). */
export function drawGlowEllipse(ctx: CanvasRenderingContext2D, kind: GlowKind, x: number, y: number, rx: number, ry: number): void {
  if (rx <= 0.5 || ry <= 0.5) return;
  ctx.drawImage(getGlowSprite(kind), x - rx, y - ry, rx * 2, ry * 2);
}

const KIND_INDEX: Record<GlowKind, number> = {
  boss: 1, bossCore: 2, telegraph: 3, player: 4, minion: 5, white: 6, molten: 7, shadow: 8, vignette: 9,
};
/** Glow sprites pre-scaled to a whole-pixel diameter (key = kind * 100000 + diameter). */
const sized = new Map<number, HTMLCanvasElement>();
const SIZED_MAX = 96;

/**
 * drawGlow for a FIXED radius under an upright, whole-pixel transform: the glow is pre-scaled once to
 * its diameter and stamped 1:1 on the nearest pixel (a straight copy instead of a filtered upscale per
 * frame). Use drawGlow for radii that animate every frame.
 */
export function drawGlowPx(ctx: CanvasRenderingContext2D, kind: GlowKind, x: number, y: number, radius: number): void {
  if (radius <= 0.5) return;
  const d = Math.max(1, Math.round(radius * 2));
  const key = KIND_INDEX[kind] * 100000 + d;
  let canvas = sized.get(key);
  if (!canvas) {
    if (sized.size >= SIZED_MAX) sized.clear();
    canvas = document.createElement("canvas");
    canvas.width = d;
    canvas.height = d;
    const g = canvas.getContext("2d");
    if (g) g.drawImage(getGlowSprite(kind), 0, 0, d, d);
    sized.set(key, canvas);
  }
  ctx.drawImage(canvas, Math.round(x - d / 2), Math.round(y - d / 2));
}
