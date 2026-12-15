/**
 * Pre-rendered sprites shared by the arena renderers.
 *
 * Everything that would otherwise need a per-frame gradient or shadowBlur is baked once into a small
 * offscreen canvas and then stretched with drawImage (optionally with "lighter" compositing for glow).
 * All sprites are created lazily on first use and live for the page lifetime.
 */
import { ArenaMood, ArenaPhase } from "./ArenaMood";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

// Numeric / nested-map keys: cache hits allocate nothing (these are called every frame).
const glowCache = new Map<number, HTMLCanvasElement>();
const rgbKey = (r: number, g: number, b: number) => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);

/** Soft radial glow of the given rgb, alpha 1 at centre falling to 0 at the rim (128x128). */
export function glowSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const key = rgbKey(r, g, b);
  let c = glowCache.get(key);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.25, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.6, `rgba(${r},${g},${b},0.16)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  c = canvas;
  glowCache.set(key, c);
  return c;
}

const sizedGlowCache = new Map<number, HTMLCanvasElement>();

/**
 * Exact-size radial glow (size x size). Upscaling a small sprite to hundreds of pixels is the most
 * expensive canvas op in software rendering, so large glows are baked at their final size and
 * blitted 1:1 (only alpha varies per frame).
 */
export function glowSpriteSized(r: number, g: number, b: number, size: number): HTMLCanvasElement {
  const key = rgbKey(r, g, b) * 4096 + (size & 4095);
  let c = sizedGlowCache.get(key);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(size, size);
  const h = size / 2;
  const grad = ctx.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.25, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.6, `rgba(${r},${g},${b},0.16)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  c = canvas;
  sizedGlowCache.set(key, c);
  return c;
}

const layerCache = new Map<string, HTMLCanvasElement>();

/** Full-canvas (1000x1000) overlay baked once by `paint`, keyed by `key`; blit it 1:1 with alpha. */
export function bakedLayer(key: string, paint: (ctx: CanvasRenderingContext2D, size: number) => void): HTMLCanvasElement {
  let c = layerCache.get(key);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(1000, 1000);
  paint(ctx, 1000);
  c = canvas;
  layerCache.set(key, c);
  return c;
}

const vCache = new Map<string, Map<string, Map<string, HTMLCanvasElement>>>();

/**
 * 1x64 vertical ramp from `top` to `bottom` rgba strings. Stretch it over any rect for a cheap
 * linear gradient without allocating a CanvasGradient per frame.
 */
export function verticalRamp(top: string, bottom: string, mid?: string): HTMLCanvasElement {
  const midKey = mid ?? "";
  let byBottom = vCache.get(top);
  if (!byBottom) {
    byBottom = new Map();
    vCache.set(top, byBottom);
  }
  let byMid = byBottom.get(bottom);
  if (!byMid) {
    byMid = new Map();
    byBottom.set(bottom, byMid);
  }
  let c = byMid.get(midKey);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(1, 64);
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, top);
  if (mid) grad.addColorStop(0.5, mid);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1, 64);
  c = canvas;
  byMid.set(midKey, c);
  return c;
}

const vignetteCache = new Map<string, HTMLCanvasElement>();

/** Radial vignette: transparent centre, `edge` colour in the corners (256x256, stretch to fit). */
export function vignetteSprite(edge: string, inner = 0.42): HTMLCanvasElement {
  const key = edge + "|" + inner;
  let c = vignetteCache.get(key);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 118, 256 * inner * 0.5, 128, 128, 182);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, edge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  c = canvas;
  vignetteCache.set(key, c);
  return c;
}

// ---------------------------------------------------------------------------
// Masonry texture
// ---------------------------------------------------------------------------

const TILE = 160;
const patternCanvas: Partial<Record<ArenaPhase, HTMLCanvasElement>> = {};
const patternCache: Partial<Record<ArenaPhase, CanvasPattern>> = {};

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Seamless 160x160 ashlar texture: staggered blocks, tonal variation, grain and engraved joints. */
function buildMasonry(mood: ArenaMood): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  const [h, s, l] = mood.stoneBase;
  ctx.fillStyle = `hsl(${h}, ${s}%, ${l}%)`;
  ctx.fillRect(0, 0, TILE, TILE);

  const rand = lcg(7331 + mood.phase * 101);
  const courseH = 40;
  const blockW = 80;
  for (let row = 0; row < TILE / courseH; row++) {
    const offset = row % 2 === 0 ? 0 : blockW / 2;
    for (let col = -1; col < TILE / blockW + 1; col++) {
      const x = col * blockW + offset;
      const y = row * courseH;
      const tone = (rand() - 0.5) * 5;
      ctx.fillStyle = `hsl(${h}, ${s}%, ${l + tone}%)`;
      ctx.fillRect(x + 1, y + 1, blockW - 2, courseH - 2);
      // Weathering: darker lower lip of each block, lighter upper lip.
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fillRect(x + 1, y + 1, blockW - 2, 3);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(x + 1, y + courseH - 5, blockW - 2, 4);
    }
  }

  // Grain speckles (wrap-safe because they never straddle the tile edge).
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(rand() * (TILE - 2));
    const y = Math.floor(rand() * (TILE - 2));
    const light = rand() > 0.5;
    ctx.fillStyle = light ? `rgba(255,255,255,${0.02 + rand() * 0.04})` : `rgba(0,0,0,${0.06 + rand() * 0.12})`;
    ctx.fillRect(x, y, rand() > 0.85 ? 2 : 1, 1);
  }

  // Hairline fractures.
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    let x = 8 + rand() * (TILE - 16);
    let y = 8 + rand() * (TILE - 16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      x += (rand() - 0.5) * 18;
      y += 3 + rand() * 7;
      ctx.lineTo(Math.max(1, Math.min(TILE - 1, x)), Math.max(1, Math.min(TILE - 1, y)));
    }
    ctx.stroke();
  }

  // Engraved mortar joints: dark line with a 1px light catch below.
  for (let row = 0; row <= TILE / courseH; row++) {
    const y = row * courseH;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, y - 1, TILE, 2);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, y + 1, TILE, 1);
    if (row === TILE / courseH) break;
    const offset = row % 2 === 0 ? 0 : blockW / 2;
    for (let x = offset; x <= TILE; x += blockW) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(x - 1, y, 2, courseH);
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(x + 1, y, 1, courseH);
    }
  }
  return canvas;
}

/** Repeating masonry pattern for the given phase mood (world-space aligned). */
export function stonePattern(ctx: CanvasRenderingContext2D, mood: ArenaMood): CanvasPattern {
  const cached = patternCache[mood.phase];
  if (cached) return cached;
  let tile = patternCanvas[mood.phase];
  if (!tile) {
    tile = buildMasonry(mood);
    patternCanvas[mood.phase] = tile;
  }
  const pattern = ctx.createPattern(tile, "repeat")!;
  patternCache[mood.phase] = pattern;
  return pattern;
}
