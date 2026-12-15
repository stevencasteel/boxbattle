import { distance } from "@/core/VecUtils";
import { IWorld } from "./Interfaces";
import { SpawnAnchor, MinionType, EncounterWave } from "./levelData";
import { BaseMinion } from "@/entities/BaseMinion";
import { MinionFactory } from "@/entities/MinionFactory";
import { TrigLUT } from "./TrigLUT";
import { GAUNTLET_STAGES, StageConfig } from "./design/GauntletStages";

/**
 * Minions never spawn on top of the boss: no anchor closer than the boss's visual radius (the body
 * plus its crown / orbiting blades, which grow with the phase) + this clearance, measured from the
 * boss AND from the hover anchor it is flying to or presiding at (where its rings launch).
 */
const BOSS_CLEARANCE = 120;
/** Visual radius of the boss form per phase, in units of the collision half-size. */
const BOSS_VISUAL_RADIUS: ReadonlyArray<number> = [1.6, 1.6, 1.75, 1.9];
/** Phase 1 threat budget while the boss is up: room for 3-4 light minions (turret/lancer/flyer = 2). */
const PHASE1_THREAT_BUDGET = 9;
/** A spawn anchor with a living minion closer than this (px) is taken. */
const ANCHOR_CROWD = 90;
/** Threat the old roster may carry into a new phase (the rest dissolves in the phase break). */
const PHASE_CARRYOVER_THREAT = 5;

/** What the director reads from the boss without importing it (structural, no runtime coupling). */
interface BossSpawnView {
  currentPhase?: number;
  attackState?: { isHovering: boolean; hoverAnchorX: number; hoverAnchorY: number };
}

export class EncounterDirector {
  private world: IWorld;
  private currentPhase = 1;
  private elapsed = 0;
  private waveClearTimer = 1.2;
  private isBetweenWaves = true;
  private activeStageConfig: StageConfig = GAUNTLET_STAGES[0];
  /** Spawn anchors for the current arena layout (set when the arena morphs between phases). */
  private anchorOverride: SpawnAnchor[] | null = null;

  private spawnsLeftInWave = 0;
  private spawnCooldownTimer = 0;
  private readonly trickleCooldown = 0.8;

  private unsubs: (() => void)[] = [];

  constructor(world: IWorld) {
    this.world = world;
    this.setupSubscriptions();
    this.reset();
  }

  private setupSubscriptions() {
    this.unsubs.push(
      this.world.events.subscribe("BOSS_PHASE_SHIFT", () => {
        this.currentPhase = Math.min(3, this.currentPhase + 1);
        this.cullCarryover();
        // A phase break shortens the lull so the new roster arrives with the boss's new form.
        if (this.isBetweenWaves) this.waveClearTimer = Math.min(this.waveClearTimer, 1.5);
      })
    );

    this.unsubs.push(
      this.world.events.subscribe("MINION_DESPAWN_ALL", () => {
        this.despawnAllMinions();
      })
    );
  }

  /**
   * The phase break dissolves the newest surplus minions of the old roster (phase 1 fields 3-4 light
   * ones), so the carry-over fits the tighter later-phase budget with room for the new roster.
   */
  private cullCarryover() {
    let threat = 0;
    for (const m of this.world.minions) {
      const bm = m as BaseMinion;
      if (!bm.isDead && !bm.isDying) threat += this.getMinionThreatValue(bm.minionType);
    }
    for (let i = this.world.minions.length - 1; i >= 0 && threat > PHASE_CARRYOVER_THREAT; i--) {
      const bm = this.world.minions[i] as BaseMinion;
      if (bm.isDead || bm.isDying) continue;
      threat -= this.getMinionThreatValue(bm.minionType);
      bm.startDeathSequence();
    }
  }

  public setSpawnAnchors(anchors: SpawnAnchor[] | null) {
    this.anchorOverride = anchors;
  }

  public loadStage(stage: StageConfig) {
    this.activeStageConfig = stage;
    this.anchorOverride = null;
    this.reset();
  }

  public update(dt: number) {
    if (this.world.boss && this.world.boss.isDead) {
      return;
    }

    for (let i = this.world.minions.length - 1; i >= 0; i--) {
      const m = this.world.minions[i];
      if (m.isDead) {
        m.teardown();
        this.world.minions.splice(i, 1);
      }
    }

    this.elapsed += dt;

    const activeWave = this.getWaveForPhase();
    if (!activeWave) return;
    const activeCount = this.world.minions.length;

    const scaledMaxActive = Math.ceil(activeWave.maxActiveMinions * 1.5);

    if (this.isBetweenWaves) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0 && this.elapsed >= (activeWave.earliestTime ?? 0)) {
        this.isBetweenWaves = false;
        this.startNewWave(activeWave, scaledMaxActive);
      }
    } else {
      if (this.spawnsLeftInWave > 0 && activeCount < scaledMaxActive) {
        this.spawnCooldownTimer -= dt;
        if (this.spawnCooldownTimer <= 0) {
          this.spawnCooldownTimer = this.trickleCooldown;
          const spawnCountToTrigger = Math.min(2, scaledMaxActive - activeCount);
          for (let k = 0; k < spawnCountToTrigger; k++) {
            this.spawnNextMinion(activeWave);
          }
        }
      }

      if (this.spawnsLeftInWave <= 0 && activeCount === 0) {
        this.isBetweenWaves = true;
        const [minCd, maxCd] = activeWave.cooldownRange;
        this.waveClearTimer = TrigLUT.randomRangeGameplay(minCd, maxCd);
      }
    }
  }

  /** The roster for the boss's current phase (the latest wave whose phase has been reached). */
  private getWaveForPhase(): EncounterWave | null {
    let best: EncounterWave | null = null;
    for (const wave of this.activeStageConfig.encounterWaves) {
      if (wave.phase <= this.currentPhase && (!best || wave.phase >= best.phase)) best = wave;
    }
    return best;
  }

  private startNewWave(wave: EncounterWave, scaledMaxActive: number) {
    const quotaMultiplier = 2.0;
    this.spawnsLeftInWave = Math.max(scaledMaxActive, Math.floor(scaledMaxActive * quotaMultiplier));
    this.spawnCooldownTimer = 0.5;

    const initialSpawns = Math.min(this.spawnsLeftInWave, scaledMaxActive);
    for (let i = 0; i < initialSpawns; i++) {
      this.spawnNextMinion(wave);
    }
  }

  private getMinionThreatValue(type: MinionType): number {
    switch (type) {
      case "TURRET": return 2;
      case "LANCER": return 2;
      case "PIT_LANCER": return 3;
      case "FLYER": return 2;
      case "COMPASS_WASP": return 3;
      case "CLAMPJAW": return 4;
      case "SHIELDER": return 3;
      case "HYMN_NAIL": return 2;
      case "BLISTER_OX": return 5;
      case "BELL_HAMMER": return 4;
      case "SHARD_CHOIR": return 1;
      default: return 2;
    }
  }

  private spawnNextMinion(wave: EncounterWave) {
    if (this.spawnsLeftInWave <= 0) return;

    const bossActive = this.world.boss && !this.world.boss.isDead;
    // Phase 1 opens with a fuller roster of LIGHT minions (3-4 on screen: the boss's own phase-1
    // patterns are sparse); later phases keep the tighter budget because the boss's patterns are denser.
    const maxThreatBudget = bossActive ? (this.currentPhase === 1 ? PHASE1_THREAT_BUDGET : 6) : 12;

    let activeThreat = 0;
    for (const m of this.world.minions) {
      activeThreat += this.getMinionThreatValue((m as BaseMinion).minionType);
    }

    let totalWeight = 0;
    for (const entry of wave.entries) totalWeight += entry.weight;
    const entryRand = TrigLUT.randomGameplay() * totalWeight;
    let accumulatedWeight = 0;
    let selectedEntry = wave.entries[0];

    for (const entry of wave.entries) {
      accumulatedWeight += entry.weight;
      if (entryRand <= accumulatedWeight) {
        selectedEntry = entry;
        break;
      }
    }

    const candidateThreat = this.getMinionThreatValue(selectedEntry.type);
    if (activeThreat + candidateThreat > maxThreatBudget) {
      // Over budget: fall back to the lightest roster entry that still fits rather than waste the slot.
      let fallback: (typeof wave.entries)[number] | null = null;
      let fallbackThreat = Infinity;
      for (const entry of wave.entries) {
        const v = this.getMinionThreatValue(entry.type);
        if (activeThreat + v <= maxThreatBudget && v < fallbackThreat) {
          fallback = entry;
          fallbackThreat = v;
        }
      }
      if (!fallback) return;
      selectedEntry = fallback;
    }

    const anchor = this.findSafeAnchor(selectedEntry.anchorIds, selectedEntry.anchorTags);
    if (anchor) {
      this.spawnMinion(selectedEntry.type, anchor);
      this.spawnsLeftInWave--;
      this.world.audio.playDashRecharge();
    }
  }

  private findSafeAnchor(ids?: string[], tags?: string[]): SpawnAnchor | null {
    let candidates = this.anchorOverride ?? this.activeStageConfig.spawnAnchors;

    if (ids && ids.length > 0) {
      candidates = candidates.filter((a) => ids.includes(a.id));
    } else if (tags && tags.length > 0) {
      candidates = candidates.filter((a) => a.tags.some((t) => tags.includes(t)));
    }

    if (candidates.length === 0) {
      return null;
    }

    const player = this.world.player;
    const boss = this.world.boss && !this.world.boss.isDead ? this.world.boss : null;

    // Boss exclusion zone: its body and (during a ring attack) its hover anchor.
    let exclusion = 0;
    let hover = false;
    let hx = 0;
    let hy = 0;
    if (boss) {
      const view = boss as unknown as BossSpawnView;
      const phase = Math.max(1, Math.min(3, view.currentPhase ?? 1));
      exclusion = (Math.max(boss.size.width, boss.size.height) / 2) * BOSS_VISUAL_RADIUS[phase] + BOSS_CLEARANCE;
      const atk = view.attackState;
      if (atk && atk.isHovering) {
        hover = true;
        hx = atk.hoverAnchorX;
        hy = atk.hoverAnchorY;
      }
    }

    let bestAnchor: SpawnAnchor | null = null;
    let highestSafetyScore = -Infinity;

    for (const anchor of candidates) {
      const dp = player ? distance(player.position, anchor) : 500;
      let db = boss ? distance(boss.position, anchor) : 500;
      if (hover) db = Math.min(db, Math.hypot(anchor.x - hx, anchor.y - hy));
      // Never inside the boss's space: a minion spawned there piles onto the boss's silhouette and
      // its patterns (wasp on the shoulder, choir inside the spiral, turret on the ring).
      if (boss && db < exclusion) continue;
      // Never on top of another minion: a fuller wave spreads across the free anchors (stacked spawn
      // cages read as one enemy).
      if (this.anchorCrowded(anchor)) continue;

      // Prefer anchors far from the boss as strongly as far from the player.
      let safetyScore = dp * 1.0 + db * 0.9;
      if (dp < 160) safetyScore -= 300;

      if (safetyScore > highestSafetyScore) {
        highestSafetyScore = safetyScore;
        bestAnchor = anchor;
      }
    }

    // No clear anchor this time: hold the spawn (the trickle retries shortly) rather than crowd the boss.
    return bestAnchor;
  }

  private anchorCrowded(anchor: SpawnAnchor): boolean {
    for (const m of this.world.minions) {
      if (m.isDead) continue;
      const dx = m.position.x - anchor.x;
      const dy = m.position.y - anchor.y;
      if (dx * dx + dy * dy < ANCHOR_CROWD * ANCHOR_CROWD) return true;
    }
    return false;
  }

  private spawnMinion(type: MinionType, anchor: SpawnAnchor) {
    if (type === "SHARD_CHOIR") {
      const offsets = [
        { dx: 0, dy: -30 },
        { dx: -35, dy: 15 },
        { dx: 35, dy: 15 }
      ];
      offsets.forEach((offset, idx) => {
        const minionId = `minion-SHARD_CHOIR-${Date.now()}-${idx}-${Math.floor(TrigLUT.randomGameplay() * 1000000)}`;
        const minion = MinionFactory.createMinion("SHARD_CHOIR", minionId, { x: anchor.x + offset.dx, y: anchor.y + offset.dy }, this.world);
        this.world.minions.push(minion);
      });
    } else {
      const minionId = `minion-${type}-${Date.now()}-${Math.floor(TrigLUT.randomGameplay() * 1000000)}`;
      const minion = MinionFactory.createMinion(type, minionId, { x: anchor.x, y: anchor.y }, this.world);
      this.world.minions.push(minion);
    }
  }

  private despawnAllMinions() {
    for (const m of this.world.minions) {
      m.teardown();
    }
    this.world.minions = [];
  }

  public reset() {
    this.despawnAllMinions();
    this.currentPhase = 1;
    this.elapsed = 0;
    this.waveClearTimer = 1.2;
    this.isBetweenWaves = true;
    this.spawnsLeftInWave = 0;
    this.spawnCooldownTimer = 0;
  }

  public teardown() {
    this.unsubs.forEach((unsub) => unsub());
    this.unsubs = [];
    this.despawnAllMinions();
  }
}
