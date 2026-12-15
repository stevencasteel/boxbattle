import { UNITS } from "@/core/Units";
import { GAUNTLET_STAGES } from "@/core/design/GauntletStages";
import { useGameplayStore, useSessionStore } from "@/store/useGameStore";

export type BossPhase = 1 | 2 | 3;

export const ROMAN: Record<BossPhase, string> = { 1: "I", 2: "II", 3: "III" };

/** Same thresholds the boss and the BattleDirector use, so HUD phase and telemetry phase never disagree. */
export function phaseForBossHP(hp: number): BossPhase {
  const ratio = hp / UNITS.BOSS_MAX_HP;
  if (ratio <= UNITS.BOSS_PHASE_3_HP_PCT) return 3;
  if (ratio <= UNITS.BOSS_PHASE_2_HP_PCT) return 2;
  return 1;
}

export function bossPercent(hp: number): number {
  return Math.max(0, Math.min(100, Math.round((hp / UNITS.BOSS_MAX_HP) * 100)));
}

/** Arena name for a boss phase: phase I is the stage itself, II/III are the morph layouts. */
export function phaseArenaName(stageIndex: number, phase: BossPhase): string {
  const stage = GAUNTLET_STAGES[stageIndex] ?? GAUNTLET_STAGES[0];
  if (phase === 1) return stage.title;
  return stage.phaseLayouts?.[phase]?.name ?? stage.title;
}

export const BOSS_NAME = (GAUNTLET_STAGES[0]?.midBossDisplayName ?? "PRIME APHELION").toUpperCase();

/**
 * attract    — menus: no fight is running, the cabinet idles.
 * live       — fight in progress.
 * bossDown   — boss HP hit 0, death cinematic running.
 * playerDown — player HP hit 0, defeat cinematic running.
 * victory / defeat — result overlay is up.
 */
export type BattleState = "attract" | "live" | "bossDown" | "playerDown" | "victory" | "defeat";

export function useBattleState(): BattleState {
  const currentScreen = useSessionStore((s) => s.currentScreen);
  const gameResult = useSessionStore((s) => s.gameResult);
  const playerHP = useGameplayStore((s) => s.playerHP);
  const bossHP = useGameplayStore((s) => s.bossHP);
  if (currentScreen !== "PLAYING") return "attract";
  if (gameResult === "VICTORY") return "victory";
  if (gameResult === "GAMEOVER") return "defeat";
  if (playerHP <= 0) return "playerDown";
  if (bossHP <= 0) return "bossDown";
  return "live";
}
