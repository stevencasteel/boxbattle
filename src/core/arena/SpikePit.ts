/**
 * The spike pit: lethal, and drawn exactly where it hurts.
 *
 * Collision contract: the hazard rect's top edge IS the line of spike tips, so the art never shows
 * safe-looking metal where damage happens (or vice versa). Spikes are faceted (lit/shadowed faces),
 * double-rowed for depth, with white-hot tips, a blood-red heat haze above them and hot pit lips.
 */
import { Rectangle } from "@/core/Interfaces";
import { glowSprite, verticalRamp } from "./ArenaSprites";

const MAX_DEPTH = 40;

const PIT_WALL = () => verticalRamp("hsl(350, 40%, 4%)", "hsl(356, 72%, 15%)");
const HAZE = () => verticalRamp("rgba(255,36,40,0)", "rgba(255,36,40,1)");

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
    ctx.fillStyle = "hsl(352, 52%, 14%)";
    ctx.fill();

    // Front row: faceted blades.
    const count = Math.max(1, Math.round(w / 22));
    spikeRow(ctx, x, w, tip, base, count, 0, 0);
    ctx.fillStyle = "hsl(354, 80%, 46%)";
    ctx.fill();
    spikeRow(ctx, x, w, tip, base, count, 0, 1);
    ctx.fillStyle = "hsl(350, 80%, 25%)";
    ctx.fill();

    // White-hot tips: clip to the front blades and band the top.
    spikeRow(ctx, x, w, tip, base, count, 0, 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "hsl(10, 100%, 62%)";
    ctx.fillRect(x, tip, w, depth * 0.42);
    ctx.fillStyle = "hsl(34, 100%, 90%)";
    ctx.fillRect(x, tip, w, depth * 0.2);
    ctx.restore();
    // Blade edges.
    ctx.strokeStyle = "hsla(0, 100%, 72%, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Charred base.
    ctx.fillStyle = "hsl(350, 60%, 8%)";
    ctx.fillRect(x, base - 3, w, 3);

    // Heat haze rising off the tips and hot pit lips (red = lethal).
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.32;
    ctx.drawImage(HAZE(), x, tip - 38, w, 38);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "hsl(355, 95%, 52%)";
    ctx.fillRect(x - 1, tip, 2, depth);
    ctx.fillRect(x + w - 1, tip, 2, depth);
    ctx.restore();
  }
}

/** Per-frame shimmer: breathing haze and a glint racing along the tips. Additive, cheap. */
export function drawSpikeHeat(ctx: CanvasRenderingContext2D, hazards: readonly Rectangle[], t: number): void {
  const glow = glowSprite(255, 120, 90);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < hazards.length; k++) {
    const h = hazards[k];
    if (h.width < 4 || h.height < 2) continue;
    const breathe = 0.16 + 0.1 * Math.sin(t * 3.1 + k);
    ctx.globalAlpha = breathe;
    ctx.drawImage(HAZE(), h.x, h.y - 26, h.width, 26);
    // Glint sweeping the tip line every ~2.4s.
    const period = h.width + 240;
    const gx = h.x - 120 + ((t * 260 + k * 97) % period);
    if (gx > h.x - 10 && gx < h.x + h.width + 10) {
      ctx.globalAlpha = 0.75;
      ctx.drawImage(glow, gx - 18, h.y - 14, 36, 28);
    }
  }
  ctx.restore();
}
