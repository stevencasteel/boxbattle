/**
 * Deterministic QA bridge (Gauntlet capture harness).
 *
 * Enabled in dev builds or with `?qa=1` in production. Exposes `window.__QA__` so a headless browser
 * can freeze the real-time loop, step the fixed 60Hz simulation deterministically, jump to scripted
 * gameplay scenarios and read back honest telemetry. Nothing here runs in normal play.
 */
import type { Engine } from "@/core/Engine";
import type { Action } from "@/core/InputProvider";
import { inputProvider } from "@/core/InputProvider";
import { TrigLUT } from "@/core/TrigLUT";
import { UNITS } from "@/core/Units";
import { useSessionStore, useGameplayStore } from "@/store/useGameStore";
import { saveManager } from "@/core/SaveManager";
import { getContext as getToneContext } from "tone";
import type { Boss } from "@/entities/Boss";
import type { Player } from "@/entities/Player";
import type { BaseMinion } from "@/entities/BaseMinion";
import type { BaseEntity } from "@/entities/BaseEntity";

const hasQueryFlag = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("qa");
export const QA_ENABLED = typeof window !== "undefined" && (import.meta.env.DEV || hasQueryFlag);

const DEFAULT_SEED = 1337;
const TICK = 1 / 60;
/** Floor top is y=920 and the player is 40px tall: a grounded player is centred at y=900. */
const PLAYER_FLOOR_Y = 900;

interface ErrorLog {
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
}

const errorLog: ErrorLog = { consoleErrors: [], consoleWarnings: [], pageErrors: [] };

function formatArgs(args: unknown[]): string {
  return args
    .map((a) => {
      if (a instanceof Error) return `${a.name}: ${a.message}`;
      if (typeof a === "string") return a;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    })
    .join(" ")
    .slice(0, 400);
}

/** Records console errors/warnings and uncaught page errors. Only active with `?qa=1`. */
export function installQAErrorCapture(): void {
  if (!hasQueryFlag) return;
  const origError = console.error.bind(console);
  const origWarn = console.warn.bind(console);
  console.error = (...args: unknown[]) => {
    errorLog.consoleErrors.push(formatArgs(args));
    origError(...args);
  };
  console.warn = (...args: unknown[]) => {
    errorLog.consoleWarnings.push(formatArgs(args));
    origWarn(...args);
  };
  window.addEventListener("error", (e) => errorLog.pageErrors.push(e.message || String(e.error)));
  window.addEventListener("unhandledrejection", (e) => errorLog.pageErrors.push(`unhandledrejection: ${String(e.reason)}`));
}

const round1 = (n: number) => Math.round(n * 10) / 10;

class QABridgeImpl {
  private engine: Engine | null = null;
  private frozen = false;
  private simTime = 0;
  private ticks = 0;
  private held = new Set<Action>();
  private frameTimes: number[] = [];
  private lastFrame = 0;

  public attach(engine: Engine): void {
    this.engine = engine;
    if (typeof window !== "undefined" && !(window as unknown as { __QA__?: unknown }).__QA__) {
      (window as unknown as { __QA__: unknown }).__QA__ = this.api();
      this.sampleFrames();
    }
  }

  public detach(engine: Engine): void {
    if (this.engine === engine) this.engine = null;
  }

  private sampleFrames() {
    const tick = (t: number) => {
      if (this.lastFrame > 0) {
        this.frameTimes.push(t - this.lastFrame);
        if (this.frameTimes.length > 240) this.frameTimes.shift();
      }
      this.lastFrame = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private requireEngine(): Engine {
    if (!this.engine) throw new Error("QA: engine not attached");
    return this.engine;
  }

  private get boss(): Boss {
    return this.requireEngine().qaState().boss;
  }

  private get player(): Player {
    return this.requireEngine().qaState().player;
  }

  // ---------------------------------------------------------------------------
  // Core controls
  // ---------------------------------------------------------------------------

  public freeze(): void {
    this.frozen = true;
    this.requireEngine().qaSetFrozen(true);
  }

  public unfreeze(): void {
    this.frozen = false;
    this.requireEngine().qaSetFrozen(false);
  }

  /** Advance the fixed-step simulation by `seconds` (rounded to whole 60Hz ticks) and render once. */
  public stepSim(seconds: number): void {
    const engine = this.requireEngine();
    const n = Math.max(1, Math.round(seconds / TICK));
    engine.qaStep(n);
    this.ticks += n;
    this.simTime += n * TICK;
  }

  /** Enter gameplay instantly (no CRT transition), seeded and frozen. */
  public enterGame(seed = DEFAULT_SEED): void {
    // Mirror the real flow (title -> save select -> slot 1) so win/loss records land in a slot.
    saveManager.selectSlot(0);
    useGameplayStore.getState().resetGameSession();
    useSessionStore.setState({ currentScreen: "PLAYING", transitionActive: "NONE", gameResult: "PLAYING", menuIndex: 0 });
    this.freeze();
    this.restoreState(seed);
  }

  /** Clean deterministic reset of the arena, entities, timers and RNG. */
  public restoreState(seed = DEFAULT_SEED): void {
    const engine = this.requireEngine();
    this.releaseAll();
    TrigLUT.seedRandom(seed);
    useGameplayStore.getState().resetGameSession();
    useSessionStore.setState({ gameResult: "PLAYING" });
    engine.loadStage(useSessionStore.getState().currentStageIndex, true);
    engine.isPaused = false;
    this.simTime = 0;
    this.ticks = 0;
    engine.qaRender();
  }

  public hold(action: Action): void {
    this.held.add(action);
    inputProvider.triggerTouchStart(action);
  }

  public release(action: Action): void {
    this.held.delete(action);
    inputProvider.triggerTouchEnd(action);
  }

  public releaseAll(): void {
    for (const a of this.held) inputProvider.triggerTouchEnd(a);
    this.held.clear();
  }

  /** Tap an action for one tick, then keep simulating `afterSeconds`. */
  public tap(action: Action, afterSeconds = 0): void {
    this.hold(action);
    this.stepSim(TICK);
    this.release(action);
    if (afterSeconds > 0) this.stepSim(afterSeconds);
  }

  public placeEntity(entity: BaseEntity, x: number, y: number): void {
    entity.position.x = x;
    entity.position.y = y;
    entity.previousPosition.x = x;
    entity.previousPosition.y = y;
    entity.velocity.x = 0;
    entity.velocity.y = 0;
  }

  public placePlayer(x: number, y: number, facing: 1 | -1 = 1): void {
    const p = this.player;
    this.placeEntity(p, x, y);
    (p as unknown as { facingDirection?: number }).facingDirection = facing;
  }

  public placeBoss(x: number, y: number): void {
    this.placeEntity(this.boss, x, y);
  }

  /** Set boss HP directly (no i-frame interference); phase logic reacts on the next tick. */
  public setBossHP(hp: number): void {
    const h = this.boss.health;
    h.currentHealth = Math.max(1, Math.min(h.maxHealth, Math.round(hp)));
  }

  /** Deal a real hit through the damage pipeline (fires BOSS_HURT, phase shifts, death). */
  public hitBoss(amount = 1): boolean {
    const h = this.boss.health;
    (h as unknown as { invincibilityTimer: number }).invincibilityTimer = 0;
    const b = this.boss;
    return h.takeDamage(amount, b.position.x - 40, b.position.y, 1);
  }

  /** Force the boss straight into a wind-up of a specific attack pattern. */
  public forceBossAttack(patternId: string): void {
    const b = this.boss;
    b.qaForcedAttackId = patternId;
    b.stateMachine.changeState(b.attackState);
  }

  /** Step until `predicate` holds or `maxSeconds` elapse; returns seconds stepped. */
  public stepUntil(predicate: () => boolean, maxSeconds = 5): number {
    let t = 0;
    while (t < maxSeconds) {
      if (predicate()) return t;
      this.stepSim(TICK);
      t += TICK;
    }
    return t;
  }

  // ---------------------------------------------------------------------------
  // Scripted scenarios (each one is deterministic from restoreState)
  // ---------------------------------------------------------------------------

  public scenario(name: string): Record<string, unknown> {
    const s = this.scenarios[name];
    if (!s) throw new Error(`QA: unknown scenario "${name}". Known: ${Object.keys(this.scenarios).join(", ")}`);
    s();
    return this.telemetry();
  }

  private scenarios: Record<string, () => void> = {
    /** Arena opening: spawn cages revealing the first wave. */
    opening: () => {
      this.restoreState();
      this.stepSim(1.55);
    },

    /** Minion wave with the player mid-slash against the closest minion. */
    combat: () => {
      this.restoreState();
      this.stepSim(4.0);
      const minions = this.requireEngine().qaState().minions;
      const target = minions.find((m) => !m.isDead) as BaseEntity | undefined;
      if (target) {
        const side = target.position.x > 500 ? -1 : 1;
        this.placePlayer(target.position.x + side * 52, target.position.y, side === 1 ? -1 : 1);
        this.hold(side === 1 ? "MOVE_LEFT" : "MOVE_RIGHT");
        this.stepSim(TICK);
        this.release(side === 1 ? "MOVE_LEFT" : "MOVE_RIGHT");
      }
      this.tap("ATTACK", TICK * 4);
    },

    /** Player slash connecting with the boss: hit flash, hit-stop and impact at the contact point. */
    bossHit: () => {
      this.restoreState();
      this.stepSim(3.0);
      const b = this.boss;
      b.stateMachine.changeState(b.cooldownState);
      // Right floor slab (x 680-960): both fighters on solid ground, well clear of the spike pit (x 320-680).
      this.placeBoss(800, 876);
      this.stepSim(0.1);
      this.placePlayer(Math.max(706, this.boss.position.x - 78), PLAYER_FLOOR_Y, 1);
      this.hold("MOVE_RIGHT");
      this.stepSim(TICK);
      this.release("MOVE_RIGHT");
      this.tap("ATTACK");
      this.stepUntil(() => this.boss.health.isFlashing(), 0.4);
      this.stepSim(TICK * 2);
    },

    /** Boss wind-up: telegraph geometry fully visible, attack not yet committed. */
    telegraph: () => {
      this.restoreState();
      this.stepSim(2.2);
      this.placePlayer(200, PLAYER_FLOOR_Y, 1);
      this.placeBoss(640, 880);
      this.forceBossAttack("APHELION_RING");
      this.stepSim(0.32);
    },

    /** Attack committed: projectiles mid-flight while the player dashes through. */
    attackPeak: () => {
      this.restoreState();
      this.stepSim(2.2);
      // Player holds the centre bridge (top y=640) ~260px from the ring's hover anchor.
      this.placePlayer(430, 620, 1);
      this.placeBoss(640, 880);
      this.forceBossAttack("APHELION_RING");
      this.stepUntil(() => !this.isBossWindingUp(), 2);
      // Dash the instant the ring closes in.
      this.stepUntil(() => this.nearestBossShotDistance() < 150, 1.5);
      this.hold("MOVE_RIGHT");
      this.tap("DASH", TICK * 5);
      this.release("MOVE_RIGHT");
    },

    /** Phase 1 -> 2 break: shockwave, projectile wipe and the arena mid-morph. */
    phaseBreak: () => {
      this.restoreState();
      this.stepSim(2.0);
      // Break mid-combat: a committed ring is in flight so the projectile wipe has something to wipe.
      this.placePlayer(200, PLAYER_FLOOR_Y, 1);
      this.forceBossAttack("APHELION_RING");
      this.stepUntil(() => !this.isBossWindingUp(), 2);
      this.stepSim(0.15);
      this.setBossHP(Math.floor(UNITS.BOSS_MAX_HP * UNITS.BOSS_PHASE_2_HP_PCT) + 1);
      this.hitBoss(1);
      this.stepSim(0.35);
    },

    /** Phase 3 climax: final arena, densest bullet pattern at peak. */
    climax: () => {
      this.reachPhase3();
      // Player on the left ledge (P3 solid x 190-310, top y=640), ~280px from the phase-3 hover anchor.
      this.placePlayer(250, 620, 1);
      this.forceBossAttack("GAP_RING");
      this.stepUntil(() => !this.isBossWindingUp(), 2);
      // The moment of truth: the gap ring arrives and the player hops in the gap.
      this.stepUntil(() => this.nearestBossShotDistance() < 150, 2.5);
      this.tap("JUMP", TICK * 4);
    },

    /** Phase 2 in actual play: the redoubt layout, phase-2 roster and a column attack falling around the player. */
    phase2Combat: () => {
      this.restoreState();
      this.stepSim(1.5);
      this.setBossHP(Math.floor(UNITS.BOSS_MAX_HP * UNITS.BOSS_PHASE_2_HP_PCT) + 1);
      this.hitBoss(1);
      this.stepSim(3.2);
      // P2 bastion (solid x 300-450, top y=690).
      this.placePlayer(375, 670, 1);
      this.forceBossAttack("GATE_DROP");
      this.stepUntil(() => !this.isBossWindingUp(), 2);
      // The column is marked on the player: dash right out of it, then capture as the bar slams down.
      this.stepSim(0.15);
      this.hold("MOVE_RIGHT");
      this.tap("DASH");
      this.stepUntil(() => this.bossShotCount() > 0, 1.5);
      this.stepSim(TICK * 4);
      this.release("MOVE_RIGHT");
    },

    /** Prelude for the finale shots: a genuine phase 1 -> 2 -> 3 progression in the final arena. */
    reachPhase3: () => {
      this.reachPhase3();
    },

    /** Killing blow from the current state: boss death cinematic at its explosive peak. */
    killBoss: () => {
      // The killing blow is a real slash: boss grounded at the right floor's edge (P3 floor x 740-960),
      // player on solid floor beside it facing left.
      const b = this.boss;
      b.stateMachine.changeState(b.cooldownState);
      this.placeBoss(800, 876);
      this.stepSim(TICK * 3);
      this.placePlayer(this.boss.position.x + 78, PLAYER_FLOOR_Y, -1);
      this.hold("MOVE_LEFT");
      this.stepSim(TICK);
      this.release("MOVE_LEFT");
      this.setBossHP(1);
      this.tap("ATTACK");
      // Fall back to a scripted hit only if the slash somehow missed.
      if (!this.boss.isDead && this.boss.health.currentHealth > 0) this.hitBoss(1);
      // The killing blow opens with hit-stop; wait for the cinematic clock to actually run.
      this.stepUntil(() => this.requireEngine().qaState().deathTimer >= 0.3, 4);
    },

    /** Let the death cinematic resolve into the VICTORY result (kills the boss first if needed). */
    victory: () => {
      if (!this.boss.isDead) {
        this.setBossHP(1);
        this.hitBoss(1);
      }
      this.stepUntil(() => useSessionStore.getState().gameResult === "VICTORY", 12);
      this.stepSim(0.2);
    },
  };

  private reachPhase3(): void {
    this.restoreState();
    this.stepSim(1.5);
    this.setBossHP(Math.floor(UNITS.BOSS_MAX_HP * UNITS.BOSS_PHASE_2_HP_PCT) + 1);
    this.hitBoss(1);
    this.stepSim(2.4);
    this.setBossHP(Math.floor(UNITS.BOSS_MAX_HP * UNITS.BOSS_PHASE_3_HP_PCT) + 1);
    this.hitBoss(1);
    this.stepSim(2.6);
  }

  private bossShotCount(): number {
    let n = 0;
    for (const proj of this.requireEngine().qaState().world.getProjectiles()) {
      if (proj.isActive && proj.ownerId === "boss") n++;
    }
    return n;
  }

  private nearestBossShotDistance(): number {
    const p = this.player;
    let best = Infinity;
    for (const proj of this.requireEngine().qaState().world.getProjectiles()) {
      if (!proj.isActive || proj.ownerId !== "boss") continue;
      const d = Math.hypot(proj.position.x - p.position.x, proj.position.y - p.position.y);
      if (d < best) best = d;
    }
    return best;
  }

  private isBossWindingUp(): boolean {
    const b = this.boss;
    return b.activeStateName === "ATTACK" && b.attackState.isWindingUp;
  }

  // ---------------------------------------------------------------------------
  // Telemetry
  // ---------------------------------------------------------------------------

  public telemetry(): Record<string, unknown> {
    const session = useSessionStore.getState();
    const gameplay = useGameplayStore.getState();
    const base = {
      screen: session.currentScreen,
      gameResult: session.gameResult,
      overlay: session.gameResult === "PLAYING" ? null : "RESULTS_CARD",
      // Behind the results card the engine deliberately holds the finished death cinematic as a frozen backdrop.
      engineMode: session.gameResult !== "PLAYING" ? "RESULTS_HOLD" : null,
      frozen: this.frozen,
      simTimeSec: round1(this.simTime),
      ticks: this.ticks,
      consoleErrors: errorLog.consoleErrors.length,
      consoleWarnings: errorLog.consoleWarnings.length,
      pageErrors: errorLog.pageErrors.length,
      errorSamples: [...errorLog.pageErrors, ...errorLog.consoleErrors].slice(0, 8),
      warningSamples: Array.from(new Set(errorLog.consoleWarnings)).slice(0, 5),
      frameTimeMs: this.frameStats(),
      audio: this.audioState(),
      hud: {
        playerHP: gameplay.playerHP,
        bossHP: gameplay.bossHP,
        healingCharges: gameplay.healingCharges,
        determination: gameplay.determination,
        combo: gameplay.comboCounter,
      },
    };
    if (!this.engine) return { ...base, engine: null };

    const st = this.engine.qaState();
    const p = st.player;
    const b = st.boss;
    const minionCounts: Record<string, number> = {};
    for (const m of st.minions) {
      const type = (m as BaseMinion).minionType ?? "UNKNOWN";
      minionCounts[type] = (minionCounts[type] ?? 0) + 1;
    }
    return {
      ...base,
      arena: {
        stage: st.stageTitle,
        arenaPhase: st.arenaPhase,
        morphActive: st.morphActive,
        cinematicActive: st.cinematicActive,
        deathCinematicTimer: round1(st.deathTimer),
        solids: st.solidCount,
        telegraphsActive: st.telegraphs,
        scheduledPatternLayers: st.scheduledActions,
        particles: st.particles,
        projectiles: st.projectiles,
      },
      player: {
        x: round1(p.position.x),
        y: round1(p.position.y),
        hp: p.health.currentHealth,
        maxHp: p.health.maxHealth,
        grounded: p.physics.isGrounded,
        dashing: p.isDashing,
        attacking: p.attackActive,
        attackDirection: p.attackDirection,
        healingCharges: p.healingCharges,
        isDead: p.isDead,
      },
      boss: {
        x: round1(b.position.x),
        y: round1(b.position.y),
        hp: b.health.currentHealth,
        maxHp: b.health.maxHealth,
        phase: b.currentPhase,
        state: b.activeStateName,
        attack: b.activeStateName === "ATTACK" ? b.attackState.attackType : null,
        windingUp: b.activeStateName === "ATTACK" ? b.attackState.isWindingUp : false,
        isDead: b.isDead,
      },
      minions: { total: st.minions.length, byType: minionCounts },
    };
  }

  private audioState() {
    const ctx = getToneContext();
    const raw = ctx.rawContext as unknown as { constructor: { name: string }; length?: number };
    return { state: ctx.state, offlineBootstrap: typeof raw.length === "number" };
  }

  private frameStats() {
    if (this.frameTimes.length === 0) return null;
    const sorted = [...this.frameTimes].sort((a, b) => a - b);
    const avg = sorted.reduce((s, v) => s + v, 0) / sorted.length;
    const pct = (q: number) => round1(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]);
    return { avg: round1(avg), p95: pct(0.95), p99: pct(0.99), max: round1(sorted[sorted.length - 1]), samples: sorted.length };
  }

  public resetFrameStats(): void {
    this.frameTimes.length = 0;
    this.lastFrame = 0;
  }

  public errors(): ErrorLog {
    return { ...errorLog };
  }

  private api() {
    return {
      version: 1,
      isReady: () => this.engine !== null,
      enterGame: (seed?: number) => this.enterGame(seed),
      restoreState: (seed?: number) => this.restoreState(seed),
      freeze: () => this.freeze(),
      unfreeze: () => this.unfreeze(),
      stepSim: (seconds: number) => this.stepSim(seconds),
      hold: (a: Action) => this.hold(a),
      release: (a: Action) => this.release(a),
      tap: (a: Action, after?: number) => this.tap(a, after),
      placePlayer: (x: number, y: number, facing?: 1 | -1) => this.placePlayer(x, y, facing),
      placeBoss: (x: number, y: number) => this.placeBoss(x, y),
      setBossHP: (hp: number) => this.setBossHP(hp),
      hitBoss: (amount?: number) => this.hitBoss(amount),
      forceBossAttack: (id: string) => this.forceBossAttack(id),
      scenario: (name: string) => this.scenario(name),
      scenarios: () => Object.keys(this.scenarios),
      telemetry: () => this.telemetry(),
      errors: () => this.errors(),
      resetFrameStats: () => this.resetFrameStats(),
    };
  }
}

export const qaBridge = new QABridgeImpl();
