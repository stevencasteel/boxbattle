import { eventBroker } from "@/core/eventBroker";
import { saveManager } from "@/core/SaveManager";
import { useGameplayStore } from "@/store/useGameStore";
import { UNITS } from "@/core/Units";
import { BOSS_NAME, bossPercent, phaseForBossHP, type BossPhase } from "@/hooks/useBattleStatus";

/** The engine integrates at a fixed 60Hz; every counted tick is exactly this much simulation time. */
const TICK_SECONDS = 1 / 60;
/** A clean, aggressive clear of the full 80 HP fight lands around here. */
const PAR_SECONDS = 150;

export type RunGrade = "S" | "A" | "B" | "C";

/** One boss phase of the run, measured on the simulation clock between observed form breaks. */
export interface PhaseSplit {
  phase: BossPhase;
  /** Simulation seconds spent in this phase (0 when it was never reached). */
  seconds: number;
  reached: boolean;
  /** The phase the run ended in (the killing blow, or where the player fell). */
  final: boolean;
}

export interface RunSnapshot {
  /** Simulation seconds from arena reset to the killing blow (or the player's death). */
  clearSeconds: number;
  hitsTaken: number;
  maxCombo: number;
  bossHits: number;
  heals: number;
  playerHP: number;
  bossHP: number;
  bossPct: number;
  phaseReached: BossPhase;
  /** Per-phase splits (I, II, III) from the run clock, cut at each BOSS_PHASE_SHIFT. */
  splits: PhaseSplit[];
  grade: RunGrade;
}

export interface RunRecord {
  label: string;
  wins: number;
  losses: number;
}

/**
 * Tracks one run of the fight for the results card. Simulation time is counted from engine ticks
 * (fed by GameArena's input adapter), so it is frame-rate independent and honest under hit-stop,
 * slow-mo, pause and the deterministic QA stepper alike.
 */
class RunStatsTracker {
  private ticks = 0;
  private running = false;
  private hitsTaken = 0;
  private maxCombo = 0;
  private bossHits = 0;
  private heals = 0;
  private lowestBossHP: number = UNITS.BOSS_MAX_HP;
  private playerHP: number = UNITS.PLAYER_MAX_HP;
  private bossHP: number = UNITS.BOSS_MAX_HP;
  /** Tick at which each phase began (index 0 = phase I, always 0); -1 until that phase is observed. */
  private phaseStart: [number, number, number] = [0, -1, -1];
  private phaseShifts = 0;
  /** Frozen on the decisive blow so later store resets (retry, menu) can never rewrite a finished run. */
  private final: RunSnapshot | null = null;
  private sessionWins = 0;
  private sessionLosses = 0;

  public attach(): () => void {
    const unsubs = [
      eventBroker.subscribe("SESSION_RESET", () => this.reset()),
      eventBroker.subscribe("PLAYER_HURT", () => {
        if (this.running) this.hitsTaken++;
      }),
      eventBroker.subscribe("BOSS_HURT", ({ currentHealth }) => {
        if (!this.running) return;
        this.bossHits++;
        this.lowestBossHP = Math.min(this.lowestBossHP, currentHealth);
        if (currentHealth > 0) this.markPhase(phaseForBossHP(this.lowestBossHP));
      }),
      // The director's form break is the authoritative phase cut; the HP thresholds above are only a fallback.
      eventBroker.subscribe("BOSS_PHASE_SHIFT", () => {
        if (!this.running) return;
        this.phaseShifts++;
        this.markPhase(Math.min(3, 1 + this.phaseShifts) as BossPhase);
      }),
      eventBroker.subscribe("PLAYER_HEALED", () => {
        if (this.running) this.heals++;
      }),
      eventBroker.subscribe("STATE_PROJECTED", ({ playerHP, bossHP }) => {
        if (!this.running) return;
        this.playerHP = playerHP;
        this.bossHP = bossHP;
        this.lowestBossHP = Math.min(this.lowestBossHP, bossHP);
        if (bossHP > 0) this.markPhase(phaseForBossHP(this.lowestBossHP));
        // The clock stops on the decisive blow; the cinematic that follows is not part of the run.
        if (playerHP <= 0 || bossHP <= 0) {
          this.final = this.compute();
          this.running = false;
        }
      }),
      eventBroker.subscribe("RECORD_WIN", () => {
        this.sessionWins++;
      }),
      eventBroker.subscribe("RECORD_LOSS", () => {
        this.sessionLosses++;
      }),
      useGameplayStore.subscribe((s) => {
        if (this.running && s.comboCounter > this.maxCombo) this.maxCombo = s.comboCounter;
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }

  /** Called once per fixed simulation step while the engine is not paused. */
  public tick(): void {
    if (this.running) this.ticks++;
  }

  public reset(): void {
    this.ticks = 0;
    this.running = true;
    this.hitsTaken = 0;
    this.maxCombo = 0;
    this.bossHits = 0;
    this.heals = 0;
    this.lowestBossHP = UNITS.BOSS_MAX_HP;
    this.playerHP = UNITS.PLAYER_MAX_HP;
    this.bossHP = UNITS.BOSS_MAX_HP;
    this.phaseStart = [0, -1, -1];
    this.phaseShifts = 0;
    this.final = null;
  }

  /** Records the tick a phase began (first observation wins; a skipped phase starts, and ends, on the same tick). */
  private markPhase(phase: BossPhase): void {
    for (let p = 2; p <= phase; p++) {
      if (this.phaseStart[p - 1] < 0) this.phaseStart[p - 1] = this.ticks;
    }
  }

  private computeSplits(): PhaseSplit[] {
    const starts = this.phaseStart;
    let last = 0;
    for (let i = 0; i < 3; i++) if (starts[i] >= 0) last = i;
    return ([1, 2, 3] as const).map((phase, i) => {
      const reached = starts[i] >= 0;
      const end = i < 2 && starts[i + 1] >= 0 ? starts[i + 1] : this.ticks;
      return {
        phase,
        reached,
        final: i === last,
        seconds: reached ? Math.max(0, end - starts[i]) * TICK_SECONDS : 0,
      };
    });
  }

  /** Simulation seconds since the arena reset (frozen on the decisive blow). Cheap: safe to poll from the HUD. */
  public elapsedSeconds(): number {
    return this.ticks * TICK_SECONDS;
  }

  /** The finished run once decided, otherwise the run so far. */
  public snapshot(): RunSnapshot {
    return this.final ?? this.compute();
  }

  private compute(): RunSnapshot {
    const bossHP = Math.max(0, this.bossHP);
    const snap: Omit<RunSnapshot, "grade"> = {
      clearSeconds: this.ticks * TICK_SECONDS,
      hitsTaken: this.hitsTaken,
      maxCombo: this.maxCombo,
      bossHits: this.bossHits,
      heals: this.heals,
      playerHP: Math.max(0, this.playerHP),
      bossHP,
      bossPct: bossPercent(bossHP),
      phaseReached: phaseForBossHP(Math.min(this.lowestBossHP, bossHP)),
      splits: this.computeSplits(),
    };
    return { ...snap, grade: gradeRun(snap) };
  }

  /** Save-slot record when a slot is active (the win/loss is written 2s into the cinematic, before any result renders). */
  public record(): RunRecord {
    const idx = saveManager.getCurrentSlotIndex();
    const slot = idx !== -1 ? saveManager.getSlot(idx) : null;
    if (slot) return { label: `SLOT ${idx + 1}`, wins: slot.wins, losses: slot.losses };
    return { label: "SESSION", wins: this.sessionWins, losses: this.sessionLosses };
  }
}

function gradeRun(s: Omit<RunSnapshot, "grade">): RunGrade {
  let score = 100;
  score -= s.hitsTaken * 10;
  score -= s.heals * 3;
  score -= Math.max(0, s.clearSeconds - PAR_SECONDS) / 4;
  score += Math.min(s.maxCombo, 20) * 0.5;
  if (score >= 90) return "S";
  if (score >= 72) return "A";
  if (score >= 50) return "B";
  return "C";
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

const BOSS_TITLE = `${BOSS_NAME}, SOVEREIGN OF THE CRUCIBLE`;

/** One closing line for the boss, chosen by how the run went. */
export function epitaphFor(victory: boolean, s: RunSnapshot): string {
  if (!victory) {
    if (s.phaseReached === 1) return `${BOSS_TITLE} — untouched in form. The Crucible remains sovereign.`;
    return `${BOSS_TITLE} — endures at ${s.bossPct}%, its fracture still glowing. Return and finish the equation.`;
  }
  if (s.hitsTaken === 0) return `${BOSS_TITLE} — unmade by a square that never bent.`;
  switch (s.grade) {
    case "S":
    case "A":
      return `${BOSS_TITLE} — its geometry broke before your edges did.`;
    case "B":
      return `${BOSS_TITLE} — fractured, though it drew blood first.`;
    default:
      return `${BOSS_TITLE} — outlasted, barely, by a battered square.`;
  }
}

export const runStats = new RunStatsTracker();
