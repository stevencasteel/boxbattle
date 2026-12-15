/**
 * Solid stone masses: outer frame (walls, ceiling, floor) and interior platforms.
 *
 * Stone is textured ashlar with top-down lighting: lit walkable rims, shadowed undersides, an
 * engraved groove inside the frame and ambient-occlusion pools beneath floating platforms.
 * Only edges that actually face open air receive bevel/rim treatment (computed analytically),
 * so adjoining blocks read as one mass. Molten seams appear from phase 2; while the arena morphs,
 * moving masses glow white/red-hot along their outlines.
 *
 * Nothing here allocates per call beyond path building: gradients are pre-baked sprites.
 */
import { Rectangle } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { ArenaMood, hash01, isFrameSolid } from "./ArenaMood";
import { stonePattern, verticalRamp } from "./ArenaSprites";

const S = UNITS.WORLD_SIZE;
const CHAMFER = 6;

// Scratch storage for exposed-edge interval maths (no per-frame allocation).
const coverStart = new Float64Array(32);
const coverEnd = new Float64Array(32);
const exposed = new Float64Array(64);

type Edge = 0 | 1 | 2 | 3; // top, bottom, left, right

/**
 * Writes the sub-intervals of `rect`'s `edge` that are not covered by any other rect into `exposed`.
 * Returns the number of [start, end] pairs.
 */
function exposedIntervals(rect: Rectangle, edge: Edge, all: readonly Rectangle[]): number {
  const horizontal = edge <= 1;
  const a0 = horizontal ? rect.x : rect.y;
  const a1 = horizontal ? rect.x + rect.width : rect.y + rect.height;
  const line = edge === 0 ? rect.y : edge === 1 ? rect.y + rect.height : edge === 2 ? rect.x : rect.x + rect.width;
  // Edges lying on the canvas border face nothing visible.
  if (line <= 0.5 || line >= S - 0.5) return 0;

  let n = 0;
  for (const b of all) {
    if (b === rect || b.width < 1 || b.height < 1 || n >= 32) continue;
    let covers: boolean;
    if (edge === 0) covers = b.y < line && b.y + b.height >= line;
    else if (edge === 1) covers = b.y <= line && b.y + b.height > line;
    else if (edge === 2) covers = b.x < line && b.x + b.width >= line;
    else covers = b.x <= line && b.x + b.width > line;
    if (!covers) continue;
    const s = horizontal ? b.x : b.y;
    const e = horizontal ? b.x + b.width : b.y + b.height;
    if (e <= a0 || s >= a1) continue;
    // insertion sort by start
    let k = n++;
    while (k > 0 && coverStart[k - 1] > s) {
      coverStart[k] = coverStart[k - 1];
      coverEnd[k] = coverEnd[k - 1];
      k--;
    }
    coverStart[k] = s;
    coverEnd[k] = e;
  }

  let count = 0;
  let cursor = a0;
  for (let i = 0; i < n; i++) {
    if (coverStart[i] > cursor && count < 32) {
      exposed[count * 2] = cursor;
      exposed[count * 2 + 1] = Math.min(coverStart[i], a1);
      count++;
    }
    cursor = Math.max(cursor, coverEnd[i]);
    if (cursor >= a1) break;
  }
  if (cursor < a1 && count < 32) {
    exposed[count * 2] = cursor;
    exposed[count * 2 + 1] = a1;
    count++;
  }
  return count;
}

const FACE_SHADE = () => verticalRamp("rgba(255,255,255,0.10)", "rgba(0,0,0,0.46)", "rgba(0,0,0,0.06)");
const AO = () => verticalRamp("rgba(0,0,0,0.55)", "rgba(0,0,0,0)");
const TOP_SPILL = () => verticalRamp("rgba(0,0,0,0)", "rgba(255,255,255,1)");

/** Draws every exposed edge of the frame masses with bevels, rims and an engraved inner groove. */
function drawFrameEdges(ctx: CanvasRenderingContext2D, frame: readonly Rectangle[], mood: ArenaMood) {
  for (const r of frame) {
    for (let edge = 0 as Edge; edge < 4; edge = (edge + 1) as Edge) {
      const n = exposedIntervals(r, edge, frame);
      for (let i = 0; i < n; i++) {
        const s = exposed[i * 2];
        const e = exposed[i * 2 + 1];
        const len = e - s;
        if (len < 1) continue;
        if (edge === 0) {
          // Walkable floor surface: bright rim, lit lip, soft light spill into the air above.
          const y = r.y;
          ctx.fillStyle = "rgba(255,255,255,0.09)";
          ctx.fillRect(s, y, len, 6);
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = mood.rimLight;
          ctx.fillRect(s, y, len, 2);
          ctx.globalAlpha = 0.16;
          ctx.globalCompositeOperation = "lighter";
          ctx.drawImage(TOP_SPILL(), s, y - 10, len, 10);
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = 1;
          // engraved groove
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(s + 4, y + 14, Math.max(0, len - 8), 2);
          ctx.fillStyle = "rgba(255,255,255,0.05)";
          ctx.fillRect(s + 4, y + 16, Math.max(0, len - 8), 1);
        } else if (edge === 1) {
          // Ceiling underside: deep shadow lip with faint bounce light.
          const y = r.y + r.height;
          ctx.fillStyle = "rgba(0,0,0,0.55)";
          ctx.fillRect(s, y - 8, len, 8);
          ctx.fillStyle = mood.undersideLight;
          ctx.fillRect(s, y - 1, len, 1);
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.fillRect(s + 4, y - 16, Math.max(0, len - 8), 2);
        } else if (edge === 2) {
          // Face looking left (right wall's inner face, pit's right side): catches light.
          const x = r.x;
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          ctx.fillRect(x, s, 5, len);
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = mood.rimLight;
          ctx.fillRect(x, s, 1.5, len);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.fillRect(x + 14, s + 4, 2, Math.max(0, len - 8));
        } else {
          // Face looking right (left wall's inner face): slightly darker side.
          const x = r.x + r.width;
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.fillRect(x - 6, s, 6, len);
          ctx.globalAlpha = 0.4;
          ctx.fillStyle = mood.rimLight;
          ctx.fillRect(x - 1.5, s, 1.5, len);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.fillRect(x - 16, s + 4, 2, Math.max(0, len - 8));
        }
      }
    }
  }
}

/** Fills and bevels the outer frame (every solid that touches the arena boundary). */
export function drawFrameStone(ctx: CanvasRenderingContext2D, solids: readonly Rectangle[], mood: ArenaMood, frameScratch: Rectangle[]): void {
  frameScratch.length = 0;
  for (const r of solids) {
    if (r.width >= 1 && r.height >= 1 && isFrameSolid(r.x, r.y, r.width, r.height)) frameScratch.push(r);
  }
  ctx.save();
  ctx.fillStyle = stonePattern(ctx, mood);
  ctx.beginPath();
  for (const r of frameScratch) ctx.rect(r.x, r.y, r.width, r.height);
  ctx.fill();
  if (mood.seamGlow) {
    ctx.save();
    ctx.clip();
    drawFrameSeams(ctx, frameScratch, mood);
    ctx.restore();
  }
  drawFrameEdges(ctx, frameScratch, mood);
  ctx.restore();
}

/** Ambient-occlusion pool cast on the backdrop beneath a floating platform. */
export function drawPlatformShadow(ctx: CanvasRenderingContext2D, r: Rectangle): void {
  if (r.width < 1 || r.height < 1) return;
  ctx.drawImage(AO(), r.x - 4, r.y + r.height - 2, r.width + 8, 54);
}

function chamferPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: number) {
  const k = Math.min(c, w / 3, h / 3);
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.lineTo(x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.lineTo(x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.lineTo(x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.closePath();
}

/** Interior platform: chamfered ashlar slab with lit rim, shaded face and (phase 2+) molten seams. */
export function drawPlatformStone(ctx: CanvasRenderingContext2D, r: Rectangle, mood: ArenaMood, seed: number, heat: number): void {
  if (r.width < 2 || r.height < 2) return;
  const { x, y, width: w, height: h } = r;
  ctx.save();
  ctx.beginPath();
  chamferPath(ctx, x, y, w, h, CHAMFER);
  ctx.fillStyle = stonePattern(ctx, mood);
  ctx.fill();
  ctx.clip();
  ctx.drawImage(FACE_SHADE(), x, y, w, h);
  // lit top lip and dark underside
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x, y + h - 4, w, 4);
  ctx.fillStyle = mood.undersideLight;
  ctx.fillRect(x + CHAMFER, y + h - 1, w - CHAMFER * 2, 1);
  // side faces
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(x, y, 3, h);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x + w - 4, y, 4, h);
  // block joints along the slab
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  const blocks = Math.max(1, Math.round(w / 64));
  for (let i = 1; i < blocks; i++) {
    const jx = x + (w * i) / blocks + (hash01(seed, i) - 0.5) * 10;
    ctx.fillRect(jx, y + 3, 2, h - 6);
  }
  if (mood.seamGlow && mood.seamCore) drawSeams(ctx, x, y, w, h, seed, mood, heat);
  ctx.restore();

  // Walkable rim: crisp, slightly overhanging the chamfers.
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = mood.rimLight;
  ctx.fillRect(x + CHAMFER - 1, y, w - CHAMFER * 2 + 2, 2);
  ctx.globalAlpha = 0.18;
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(TOP_SPILL(), x + CHAMFER, y - 9, w - CHAMFER * 2, 9);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  if (heat > 0.01) drawHotOutline(ctx, x, y, w, h, heat);
}

/** Glowing molten fissures cutting through a slab (phase 2 ember, phase 3 blood-red). */
function drawSeams(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, mood: ArenaMood, heat: number) {
  const count = Math.max(1, Math.round(w / 90));
  ctx.beginPath();
  for (let c = 0; c < count; c++) {
    let px = x + w * ((c + 0.25 + hash01(seed, c * 7) * 0.5) / count);
    let py = y;
    ctx.moveTo(px, py);
    const steps = 3;
    for (let s = 1; s <= steps; s++) {
      px += (hash01(seed + c, s) - 0.5) * 22;
      py = y + (h * s) / steps;
      ctx.lineTo(px, py);
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, 0.75 + heat * 0.5);
  ctx.strokeStyle = mood.seamGlow!;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = mood.seamCore!;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/**
 * Hot glow along only the air-facing edges of a moving frame mass (e.g. floor slabs retreating to
 * widen the pit), so the canvas border and buried faces never light up.
 */
export function drawHotFrameEdges(ctx: CanvasRenderingContext2D, rect: Rectangle, all: readonly Rectangle[], heat: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    for (let edge = 0 as Edge; edge < 4; edge = (edge + 1) as Edge) {
      const n = exposedIntervals(rect, edge, all);
      for (let i = 0; i < n; i++) {
        const s = exposed[i * 2];
        const e = exposed[i * 2 + 1];
        if (edge <= 1) {
          const y = edge === 0 ? rect.y : rect.y + rect.height;
          ctx.moveTo(s, y);
          ctx.lineTo(e, y);
        } else {
          const x = edge === 2 ? rect.x : rect.x + rect.width;
          ctx.moveTo(x, s);
          ctx.lineTo(x, e);
        }
      }
    }
    const h = Math.min(1, heat);
    ctx.globalAlpha = pass === 0 ? h * 0.3 : pass === 1 ? h * 0.85 : h;
    ctx.strokeStyle = pass === 0 ? "hsl(8, 100%, 48%)" : pass === 1 ? "hsl(16, 100%, 56%)" : "hsl(42, 100%, 92%)";
    ctx.lineWidth = pass === 0 ? 12 : pass === 1 ? 4 : 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Additive white-hot / red-hot outline for masses grinding into a new layout. */
export function drawHotOutline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, heat: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.globalAlpha = Math.min(1, heat) * 0.3;
  ctx.strokeStyle = "hsl(8, 100%, 48%)";
  ctx.lineWidth = 12;
  ctx.strokeRect(x, y, w, h);
  ctx.globalAlpha = Math.min(1, heat) * 0.85;
  ctx.strokeStyle = "hsl(16, 100%, 56%)";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.globalAlpha = Math.min(1, heat);
  ctx.strokeStyle = "hsl(42, 100%, 92%)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

/** Frame-wide molten fissures (walls and floor slabs) for phases 2-3. Caller clips to the frame. */
function drawFrameSeams(ctx: CanvasRenderingContext2D, frame: readonly Rectangle[], mood: ArenaMood): void {
  if (!mood.seamGlow || !mood.seamCore) return;
  ctx.beginPath();
  // Vertical fissures down both walls.
  for (let i = 0; i < 5; i++) {
    for (let side = 0; side < 2; side++) {
      let px = side === 0 ? 10 + hash01(i, 3) * 20 : 970 + hash01(i, 5) * 20;
      let py = 90 + i * 170 + hash01(i, side) * 60;
      ctx.moveTo(px, py);
      for (let s = 0; s < 4; s++) {
        px += (hash01(i * 13 + s, side) - 0.5) * 14;
        py += 16 + hash01(s, i + side * 9) * 18;
        ctx.lineTo(px, py);
      }
    }
  }
  // Fissures across each floor slab.
  for (let k = 0; k < frame.length; k++) {
    const r = frame[k];
    if (r.y < 900 || r.width < 80) continue;
    const count = Math.max(1, Math.round(r.width / 140));
    for (let c = 0; c < count; c++) {
      let px = r.x + r.width * ((c + 0.3 + hash01(k, c) * 0.4) / count);
      let py = r.y + 4;
      ctx.moveTo(px, py);
      for (let s = 0; s < 3; s++) {
        px += (hash01(k * 5 + c, 40 + s) - 0.5) * 30;
        py += 10 + hash01(s, k + c) * 10;
        ctx.lineTo(px, py);
      }
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = mood.seamGlow;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = mood.seamCore;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}
