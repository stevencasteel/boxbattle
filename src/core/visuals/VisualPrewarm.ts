import { getGlowSprite, type GlowKind } from "./GlowSprites";
import { Software3DRenderer as R3 } from "./Software3DRenderer";
import { DamageNumbers } from "./DamageNumbers";
import { prewarmBossBackplates } from "./BossBackplate";

const GLOW_KINDS: ReadonlyArray<GlowKind> = ["boss", "bossCore", "telegraph", "player", "minion", "white", "molten", "shadow", "vignette"];

let warmed = false;

/**
 * Bakes every lazily-built entity visual cache up front (called once while the title screen is up):
 * the additive glow sprites, all three boss form geometries (the phase-3 split crown is the expensive
 * one) and the damage-number glyphs. Without this the first boss hit, the first
 * dash and the first phase-3 frame each paid for a bake mid-combat.
 */
export function prewarmVisualCaches(): void {
  if (warmed || typeof document === "undefined") return;
  warmed = true;
  for (const kind of GLOW_KINDS) getGlowSprite(kind);
  for (let phase = 1; phase <= 3; phase++) R3.getTransformedBossGeometry(phase, 0);
  prewarmBossBackplates(88);
  DamageNumbers.prewarm();
}
