import { DAMAGE_POP_LIFE } from "@/entities/Boss";
import type { DamagePop } from "@/entities/Boss";
import { drawGlow } from "./GlowSprites";

/**
 * Floating damage numbers for boss hits.
 *
 * Stateless renderer over the boss's own fixed pool (Boss.damagePops, filled from its BOSS_HURT
 * subscription which the boss tears down with itself), so there is nothing here to subscribe, leak
 * or reset between runs. Sim-time ages: the number is at full size on the very first (hit-stop)
 * frame, pops 1.45x -> 1x, rises and drifts toward the attacker, then fades.
 *
 * Bold white numerals with a thick near-black outline (legible on any background); heavy hits
 * (the 5-damage close-range slash) are much bigger and carry a hot red under-glow + "!" accent.
 */

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONT_SMALL = "900 30px " + SANS;
const FONT_BIG = "900 50px " + SANS;
const OUTLINE = "rgba(6, 2, 8, 0.95)";
const HEAVY_EDGE = "hsl(354, 100%, 62%)";
const LABELS: string[] = Array.from({ length: 21 }, (_, i) => String(i));
const HEAVY_LABELS: string[] = Array.from({ length: 21 }, (_, i) => `${i}!`);
/** Damage at or above this reads as a heavy hit. */
const HEAVY = 3;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class DamageNumbers {
  /** Rasterise every numeral glyph in both weights once (off-screen), so the first hit never stalls on text. */
  static prewarm(): void {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    for (const font of [FONT_SMALL, FONT_BIG]) {
      g.font = font;
      g.lineWidth = 8;
      g.strokeStyle = OUTLINE;
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 10; i++) {
        g.strokeText(HEAVY_LABELS[i], 32, 32);
        g.fillText(HEAVY_LABELS[i], 32, 32);
      }
    }
    drawGlow(g, "bossCore", 32, 32, 30);
  }

  static draw(ctx: CanvasRenderingContext2D, pops: ReadonlyArray<DamagePop>, alpha: number): void {
    let any = false;
    for (let i = 0; i < pops.length; i++) {
      if (pops[i].active) {
        any = true;
        break;
      }
    }
    if (!any) return;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (let i = 0; i < pops.length; i++) {
      const p = pops[i];
      if (!p.active) continue;
      const age = p.age + alpha / 60;
      if (age >= DAMAGE_POP_LIFE) continue;
      const heavy = p.amount >= HEAVY;

      const rise = 1 - Math.pow(1 - clamp01(age / DAMAGE_POP_LIFE), 3);
      const x = p.x + p.side * 16 * rise;
      const y = p.y - 50 * rise;
      const popK = clamp01(age / 0.1);
      const scale = 1 + 0.45 * (1 - popK) * (1 - popK);
      const fade = age < 0.6 ? 1 : 1 - (age - 0.6) / (DAMAGE_POP_LIFE - 0.6);

      const label = p.amount >= 0 && p.amount < LABELS.length
        ? (heavy ? HEAVY_LABELS[p.amount] : LABELS[p.amount])
        : String(p.amount);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.rotate(p.side * -0.06);
      ctx.globalAlpha = fade;

      if (heavy) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = fade * (0.55 + 0.45 * (1 - popK));
        drawGlow(ctx, "bossCore", 0, 0, 46);
        ctx.restore();
      }

      ctx.font = heavy ? FONT_BIG : FONT_SMALL;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = heavy ? 10 : 7;
      ctx.strokeText(label, 0, 0);
      if (heavy) {
        ctx.strokeStyle = HEAVY_EDGE;
        ctx.lineWidth = 3;
        ctx.strokeText(label, 0, 0);
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }
}
