/**
 * Lazily pre-rendered glow sprites (radial blooms, comet tails).
 *
 * Gradients are built once per colour into small offscreen canvases and then stamped with
 * drawImage (usually under "lighter" compositing). This replaces per-frame createRadialGradient /
 * shadowBlur calls in the hot render paths.
 */
import { ColorBank } from "./ColorBank";

export const GLOW_SIZE = 64;
export const TAIL_W = 128;
export const TAIL_H = 32;

const glowCache = new Map<number, HTMLCanvasElement>();
const tailCache = new Map<number, HTMLCanvasElement>();
const haloCache = new Map<number, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

function rgba(id: number, a: number): string {
  const c = ColorBank.rgb(id);
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
}

/**
 * Radial bloom. `hot` puts a white-hot centre inside the colour.
 * Drawn centred: drawImage(sprite, x - r, y - r, 2r, 2r).
 */
export function glowSprite(colorId: number, hot: boolean): HTMLCanvasElement | null {
  const key = colorId * 2 + (hot ? 1 : 0);
  const hit = glowCache.get(key);
  if (hit) return hit;
  const made = makeCanvas(GLOW_SIZE, GLOW_SIZE);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = GLOW_SIZE / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  if (hot) {
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.18, "rgba(255, 245, 248, 0.95)");
    g.addColorStop(0.36, rgba(colorId, 0.7));
    g.addColorStop(0.7, rgba(colorId, 0.18));
    g.addColorStop(1, rgba(colorId, 0));
  } else {
    g.addColorStop(0, rgba(colorId, 0.85));
    g.addColorStop(0.4, rgba(colorId, 0.35));
    g.addColorStop(1, rgba(colorId, 0));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  glowCache.set(key, canvas);
  return canvas;
}

/**
 * Tapered comet tail pointing along +x with its head at the right edge (x = TAIL_W).
 * Draw with the head at the projectile: drawImage(sprite, -len, -w/2, len, w) in a rotated frame.
 */
export function tailSprite(colorId: number): HTMLCanvasElement | null {
  const hit = tailCache.get(colorId);
  if (hit) return hit;
  const made = makeCanvas(TAIL_W, TAIL_H);
  if (!made) return null;
  const { canvas, ctx } = made;
  const g = ctx.createLinearGradient(0, 0, TAIL_W, 0);
  g.addColorStop(0, rgba(colorId, 0));
  g.addColorStop(0.55, rgba(colorId, 0.45));
  g.addColorStop(0.9, rgba(colorId, 0.9));
  g.addColorStop(1, "rgba(255, 255, 255, 1)");
  ctx.fillStyle = g;
  const mid = TAIL_H / 2;
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.quadraticCurveTo(TAIL_W * 0.7, mid - TAIL_H * 0.42, TAIL_W, mid - TAIL_H * 0.32);
  ctx.lineTo(TAIL_W, mid + TAIL_H * 0.32);
  ctx.quadraticCurveTo(TAIL_W * 0.7, mid + TAIL_H * 0.42, 0, mid);
  ctx.closePath();
  ctx.fill();
  // White-hot spine.
  const s = ctx.createLinearGradient(0, 0, TAIL_W, 0);
  s.addColorStop(0, "rgba(255, 255, 255, 0)");
  s.addColorStop(0.7, "rgba(255, 255, 255, 0.35)");
  s.addColorStop(1, "rgba(255, 255, 255, 0.95)");
  ctx.fillStyle = s;
  ctx.beginPath();
  ctx.moveTo(TAIL_W * 0.25, mid);
  ctx.lineTo(TAIL_W, mid - TAIL_H * 0.1);
  ctx.lineTo(TAIL_W, mid + TAIL_H * 0.1);
  ctx.closePath();
  ctx.fill();
  tailCache.set(colorId, canvas);
  return canvas;
}

/**
 * Pre-sized additive halo: a soft radial bloom built at its exact on-screen diameter, so it is stamped
 * 1:1 at integer coordinates (drawImage(sprite, round(x - d/2), round(y - d/2))). An unscaled,
 * unrotated blit is the cheapest image draw a software canvas has; dozens per frame stay cheap.
 * The centre carries a faint white-hot tint so stacked halos read as heat, not as flat colour.
 */
export function haloSprite(colorId: number, diameter: number): HTMLCanvasElement | null {
  const d = Math.max(4, Math.round(diameter));
  const key = colorId * 512 + Math.min(511, d);
  const hit = haloCache.get(key);
  if (hit) return hit;
  const made = makeCanvas(d, d);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = d / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  const col = ColorBank.rgb(colorId);
  const mix = (w: number, a: number) =>
    `rgba(${Math.round(col.r + (255 - col.r) * w)}, ${Math.round(col.g + (255 - col.g) * w)}, ${Math.round(col.b + (255 - col.b) * w)}, ${a})`;
  // White-hot centre, then a broad, slowly falling shoulder: the bloom reads well past the body.
  g.addColorStop(0, mix(0.7, 1));
  g.addColorStop(0.14, mix(0.35, 1));
  g.addColorStop(0.3, rgba(colorId, 0.82));
  g.addColorStop(0.5, rgba(colorId, 0.48));
  g.addColorStop(0.72, rgba(colorId, 0.2));
  g.addColorStop(0.88, rgba(colorId, 0.06));
  g.addColorStop(1, rgba(colorId, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, d, d);
  haloCache.set(key, canvas);
  return canvas;
}
