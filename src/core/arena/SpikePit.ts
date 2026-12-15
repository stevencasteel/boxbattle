/**
 * The spike pit: lethal, and drawn exactly where it hurts.
 *
 * Collision contract: the hazard rect's top edge IS the line of spike tips, so the art never shows
 * safe-looking metal where damage happens (or vice versa). Spikes are faceted (lit/shadowed faces),
 * double-rowed for depth, with honed pale tips. The body is a DARK, low-saturation crimson: it reads
 * as lethal by shape (a row of teeth) and value (pale tips over a black pit) while leaving the
 * brightest, most saturated red on screen to the boss's projectiles.
 */
import { Rectangle } from "@/core/Interfaces";
import { glowSprite, verticalRamp } from "./ArenaSprites";

const MAX_DEPTH = 40;

const PIT_WALL = () => verticalRamp("hsl(350, 22%, 3%)", "hsl(352, 34%, 9%)");
const HAZE = () => verticalRamp("rgba(140,26,44,0)", "rgba(140,26,44,1)");

function spikeRow(ctx: CanvasRenderingContext2D, x: number, w: number, tip: number, base: number, count: number, offset: number, face: 0 | 1 | 2) {
  const sw = w / count;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const bx = x + i * sw + offset;
    const cx = bx + sw / 2;
    if (bx < x - 0.5 || bx + sw > x + w + 0.5) continue;
    if (face === 0) {
      ctx.moveTo(bx, base);
      ctx.lineTo(cx, tip);
      ctx.lineTo(cx, base);
    } else if (face === 1) {
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, tip);
      ctx.lineTo(bx + sw, base);
    } else {
      ctx.moveTo(bx, base);
      ctx.lineTo(cx, tip);
      ctx.lineTo(bx + sw, base);
    }
    ctx.closePath();
  }
}

/** Static pit art (baked into the map cache, or drawn directly while the arena morphs). */
export function drawSpikePit(ctx: CanvasRenderingContext2D, hazards: readonly Rectangle[]): void {
  for (const h of hazards) {
    if (h.width < 4 || h.height < 2) continue;
    const tip = h.y;
    const base = h.y + Math.min(h.height, MAX_DEPTH);
    const x = h.x;
    const w = h.width;
    const depth = base - tip;

    ctx.save();
    // Pit back wall glowing from below.
    ctx.drawImage(PIT_WALL(), x, tip, w, depth);

    // Back row: smaller, darker, offset half a spike.
    const backCount = Math.max(1, Math.round(w / 18));
    const backTip = tip + depth * 0.34;
    spikeRow(ctx, x, w, backTip, base, backCount, w / backCount / 2, 2);
    ctx.fillStyle = "hsl(350, 24%, 10%)";
    ctx.fill();

    // Front row: faceted blades.
    const count = Math.max(1, Math.round(w / 22));
    spikeRow(ctx, x, w, tip, base, count, 0, 0);
    ctx.fillStyle = "hsl(353, 50%, 27%)";
    ctx.fill();
    spikeRow(ctx, x, w, tip, base, count, 0, 1);
    ctx.fillStyle = "hsl(351, 46%, 13%)";
    ctx.fill();

    // Honed tips: clip to the front blades and band the top (pale steel over dark crimson).
    spikeRow(ctx, x, w, tip, base, count, 0, 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "hsl(353, 46%, 38%)";
    ctx.fillRect(x, tip, w, depth * 0.4);
    ctx.fillStyle = "hsl(352, 22%, 76%)";
    ctx.fillRect(x, tip, w, depth * 0.15);
    ctx.restore();
    // Blade edges.
    ctx.strokeStyle = "hsla(350, 30%, 66%, 0.42)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Charred base.
    ctx.fillStyle = "hsl(350, 26%, 5%)";
    ctx.fillRect(x, base - 3, w, 3);

    // A faint low-saturation haze over the teeth and dark crimson pit lips.
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.16;
    ctx.drawImage(HAZE(), x, tip - 30, w, 30);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "hsl(353, 48%, 30%)";
    ctx.fillRect(x - 1, tip, 2, depth);
    ctx.fillRect(x + w - 1, tip, 2, depth);
    ctx.restore();
  }
}

/** Per-frame shimmer: a faint breathing haze and a cold glint racing along the tips. Additive, cheap. */
export function drawSpikeHeat(ctx: CanvasRenderingContext2D, hazards: readonly Rectangle[], t: number): void {
  const glow = glowSprite(235, 205, 212);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < hazards.length; k++) {
    const h = hazards[k];
    if (h.width < 4 || h.height < 2) continue;
    const breathe = 0.07 + 0.05 * Math.sin(t * 3.1 + k);
    ctx.globalAlpha = breathe;
    ctx.drawImage(HAZE(), h.x, h.y - 22, h.width, 22);
    // Glint sweeping the tip line every ~2.4s.
    const period = h.width + 240;
    const gx = h.x - 120 + ((t * 260 + k * 97) % period);
    if (gx > h.x - 10 && gx < h.x + h.width + 10) {
      ctx.globalAlpha = 0.5;
      ctx.drawImage(glow, gx - 14, h.y - 10, 28, 20);
    }
  }
  ctx.restore();
}
