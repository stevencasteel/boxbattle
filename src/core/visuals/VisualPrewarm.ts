import { getGlowSprite, type GlowKind } from "./GlowSprites";
import { Software3DRenderer as R3 } from "./Software3DRenderer";
import { DamageNumbers } from "./DamageNumbers";
import { prewarmBossBackplates } from "./BossBackplate";
import { BossVisuals } from "./BossVisuals";

const GLOW_KINDS: ReadonlyArray<GlowKind> = ["boss", "bossCore", "telegraph", "player", "minion", "white", "molten", "shadow", "vignette"];

let warmed = false;

/**
 * Bakes every lazily-built entity visual cache up front (called once while the title screen is up):
 * the additive glow sprites, all three boss form geometries (the phase-3 split crown is the expensive
 * one), the damage-number glyphs and (in idle time) the settled boss forms' baked sprites. Without
 * this the first boss hit, the first dash and the first phase-3 frame each paid for a bake mid-combat.
 */
export function prewarmVisualCaches(): void {
  if (warmed || typeof document === "undefined") return;
  warmed = true;
  for (const kind of GLOW_KINDS) getGlowSprite(kind);
  for (let phase = 1; phase <= 3; phase++) R3.getTransformedBossGeometry(phase, 0);
  prewarmBossBackplates(88);
  DamageNumbers.prewarm();
  // The settled boss forms' baked layers (backdrops, P1 ring, 30 P3 halo angles: ~15ms in all) are
  // built in idle slices while the title screen is up.
  idleSteps(() => BossVisuals.prewarmStep(88));
}

/** Runs `step` in browser idle time until it returns false (at least one step per forced callback). */
function idleSteps(step: () => boolean): void {
  if (typeof window === "undefined" || typeof window.requestIdleCallback !== "function") return;
  const tick = (deadline: IdleDeadline) => {
    do {
      if (!step()) return;
    } while (deadline.timeRemaining() > 4);
    window.requestIdleCallback(tick, { timeout: 2000 });
  };
  window.requestIdleCallback(tick, { timeout: 2000 });
}
