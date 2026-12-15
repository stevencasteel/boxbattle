import GameLoop from "@/core/GameLoop";
import { Player } from "@/entities/Player";
import { Boss } from "@/entities/Boss";
import { ObjectPool } from "@/core/ObjectPool";
import { Projectile } from "@/entities/Projectile";
import { Camera } from "@/core/Camera";
import { EncounterDirector } from "@/core/EncounterDirector";
import { World } from "@/core/World";
import { SimulationSystems } from "@/core/SimulationSystems";
import { Rectangle } from "@/core/Interfaces";
import { BaseEntity } from "@/entities/BaseEntity";
import { WorldRenderer } from "@/core/WorldRenderer";
import { ParticleSystem } from "@/core/ParticleSystem";
import { BattleDirector } from "@/core/BattleDirector";
import { StateProjectionSystem } from "@/core/StateProjectionSystem";
import { MinionCollisionSystem } from "@/core/systems/MinionCollisionSystem";
import { EntityResetService } from "@/core/systems/EntityResetService";
import { setVec, copyVec, zeroVec } from "@/core/VecUtils";
import { GAUNTLET_STAGES, StageConfig, PhaseLayout } from "./design/GauntletStages";
import { UNITS } from "@/core/Units";
import { useSessionStore } from "@/store/useGameStore";
import { DissolvePlatform, PogoPost, DashResetGate } from "./systems/TraversalHazards";
import { QA_ENABLED, qaBridge } from "./qa/QABridge";
import type { ArenaFX } from "./arena/ArenaFX";

export class Engine {
  private renderer: WorldRenderer;

  private loop!: GameLoop;
  private systems!: SimulationSystems;
  private world: World;
  private battleDirector!: BattleDirector;
  private particleSystem!: ParticleSystem;
  private stateProjection: StateProjectionSystem;
  private minionCollisionSystem: MinionCollisionSystem;
  private entityResetService: EntityResetService;

  private pool!: ObjectPool<Projectile>;
  private player!: Player;
  private boss!: Boss;
  private encounterDirector!: EncounterDirector;
  private springPlatforms: { rect: Rectangle; offsetY: number; velocityY: number }[] = [];
  private unsubPlatformImpact!: () => void;
  private unsubLoadStage!: () => void;
  private unsubPhaseShift!: () => void;
  private unsubPauseRequest!: () => void;
  private unsubBossHurt!: () => void;
  private unsubBossSwiped!: () => void;
  private unsubBossLunged!: () => void;
  private unsubCameraShake!: () => void;
  /** Boss was winding up a ranged attack last tick (its commit is the tick this turns false). */
  private bossWasWindingUp = false;
  /** Simulation-clocked arena spectacle (owned by the renderer, ticked here). */
  private fx: ArenaFX;
  /** Reused scratch list for physics rebuilds (no per-tick allocation while the arena morphs). */
  private physicsSolidsScratch: Rectangle[] = [];

  public activeDissolvePlatforms: DissolvePlatform[] = [];
  public activePogoPosts: PogoPost[] = [];
  public activeDashResetGates: DashResetGate[] = [];

  public isPaused: boolean = false;
  private accumulator: number = 0;
  private currentScale: number = 1.0;
  private readonly fixedTimeStep: number = 1 / 60;

  private levelConfig: StageConfig;
  private solids: Rectangle[] = [];
  private onewayPlatforms: Rectangle[] = [];
  private hazards: Rectangle[] = [];

  // Morph and transition states
  private sourceSolids: Rectangle[] = [];
  private targetSolids: Rectangle[] = [];
  private sourceOneways: Rectangle[] = [];
  private targetOneways: Rectangle[] = [];
  private sourceHazards: Rectangle[] = [];
  private targetHazards: Rectangle[] = [];
  private morphTimer: number = 0;
  private morphDuration: number = 0;
  private arenaPhase = 1;
  private pendingStageFanfare: StageConfig | null = null;
  private stageFanfareDelay: number = 0;

  constructor(world: World, renderer: WorldRenderer) {
    this.world = world;
    this.renderer = renderer;
    this.fx = renderer.fx;
    this.stateProjection = new StateProjectionSystem(this.world.events);
    this.minionCollisionSystem = new MinionCollisionSystem();
    this.entityResetService = new EntityResetService();

    const activeStageIdx = useSessionStore.getState().currentStageIndex;
    this.levelConfig = GAUNTLET_STAGES[activeStageIdx] || GAUNTLET_STAGES[0];

    // Create deep copies to avoid reference mutations
    this.solids = this.levelConfig.solids.map(r => ({ ...r }));
    this.onewayPlatforms = this.levelConfig.onewayPlatforms.map(r => ({ ...r }));
    this.hazards = this.levelConfig.hazards.map(r => ({ ...r }));

    this.init();
  }

  private init() {
    this.systems = new SimulationSystems(this.world.events, this.world.audio, this.world.input);
    this.systems.setup(
      () => this.player.position.x,
      () => this.boss.position.x,
      (id) => this.world.minions.find((m) => m.id === id)?.position.x ?? 500
    );

    this.pool = new ObjectPool(() => new Projectile(), 500);
    this.world.projectilePool = this.pool;

    this.player = new Player("player-01", this.world);
    setVec(this.player.position, this.levelConfig.playerStart.x, this.levelConfig.playerStart.y);
    setVec(this.player.previousPosition, this.levelConfig.playerStart.x, this.levelConfig.playerStart.y);

    this.boss = new Boss("boss-01", this.world);
    setVec(this.boss.position, this.levelConfig.bossStart.x, this.levelConfig.bossStart.y);
    setVec(this.boss.previousPosition, this.levelConfig.bossStart.x, this.levelConfig.bossStart.y);

    this.world.player = this.player;
    this.world.boss = this.boss;

    this.encounterDirector = new EncounterDirector(this.world);
    this.encounterDirector.loadStage(this.levelConfig);

    Camera.reset();

    this.stateProjection.project(this.player, this.boss);

    this.particleSystem = new ParticleSystem(this.world.events);
    this.battleDirector = new BattleDirector(this.world.events, this.world.audio, () => {});

    this.activeDissolvePlatforms = (this.levelConfig.dissolvePlatforms || []).map((r) => new DissolvePlatform(r));
    this.activePogoPosts = (this.levelConfig.pogoPosts || []).map((r) => new PogoPost(r));
    this.world.pogoPostRects = this.activePogoPosts.map((p) => p.rect);
    this.activeDashResetGates = (this.levelConfig.dashResetGates || []).map((r) => new DashResetGate(r));

    this.springPlatforms = this.onewayPlatforms.map((rect) => ({
      rect,
      offsetY: 0,
      velocityY: 0,
    }));

    this.unsubPlatformImpact = this.world.events.subscribe("PLATFORM_IMPACT", ({ platform, velocityY, massMultiplier }) => {
      const sp = this.springPlatforms.find((s) => s.rect === platform);
      if (sp) {
        sp.velocityY += velocityY * massMultiplier * 0.25;
      }
    });

    this.unsubLoadStage = this.world.events.subscribe("LOAD_STAGE", ({ stageIndex }) => {
      this.loadStage(stageIndex);
    });

    this.unsubPhaseShift = this.world.events.subscribe("BOSS_PHASE_SHIFT", () => {
      this.triggerPhaseBreak();
    });

    this.unsubPauseRequest = this.world.events.subscribe("PAUSE_REQUEST", () => {
      this.isPaused = true;
    });

    // The arena reacts to combat: the orrery line art flares on every boss hit and every attack
    // commit (ranged commits are detected in fixedUpdate; melee swipes and lunges have events),
    // and heavy impacts make the floor light stutter.
    this.unsubBossHurt = this.world.events.subscribe("BOSS_HURT", ({ intensity }) => {
      this.fx.bossHit(intensity);
    });
    this.unsubBossSwiped = this.world.events.subscribe("BOSS_SWIPED", () => {
      this.fx.arenaReact(0.9);
    });
    this.unsubBossLunged = this.world.events.subscribe("BOSS_LUNGED", () => {
      this.fx.arenaReact(0.9);
    });
    this.unsubCameraShake = this.world.events.subscribe("CAMERA_SHAKE", ({ amplitude }) => {
      this.fx.impact(amplitude);
    });

    this.rebuildPhysics();
    this.startBossEntrance(this.levelConfig);

    // Dev-only console handle for tuning (e.g. __boxbattle.boss.health.currentHealth = 20). Stripped from production builds.
    if (import.meta.env.DEV && typeof window !== "undefined") {
      (window as unknown as { __boxbattle?: unknown }).__boxbattle = { engine: this, world: this.world, player: this.player, boss: this.boss };
    }

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );

    if (QA_ENABLED) qaBridge.attach(this);
  }

  // ---------------------------------------------------------------------------
  // QA harness hooks (driven only by src/core/qa/QABridge.ts under ?qa=1 / dev)
  // ---------------------------------------------------------------------------

  /** Stop/resume the real-time rAF loop so the simulation only advances via qaStep. */
  public qaSetFrozen(frozen: boolean) {
    if (frozen) this.loop.stop();
    else this.loop.start();
  }

  /** Run `ticks` fixed 60Hz simulation steps, then render one frame at alpha 0. */
  public qaStep(ticks: number) {
    this.isPaused = false;
    for (let i = 0; i < ticks; i++) this.fixedUpdate(this.fixedTimeStep);
    this.accumulator = 0;
    this.render();
  }

  public qaRender() {
    this.render();
  }

  public qaState() {
    let bossProjectiles = 0;
    let playerProjectiles = 0;
    for (const p of this.pool.getActive()) {
      if (p.ownerId === "boss") bossProjectiles++;
      else playerProjectiles++;
    }
    return {
      world: this.world,
      player: this.player,
      boss: this.boss,
      minions: this.world.minions,
      stageTitle: this.levelConfig.title,
      arenaPhase: this.arenaPhase,
      morphActive: this.morphTimer > 0,
      cinematicActive: this.battleDirector.isCinematicActive(),
      deathTimer: this.battleDirector.getDeathVisuals().timer,
      solidCount: this.solids.length,
      // Visible warnings only; delayed pattern layers (schedule()) carry no shape and are reported apart.
      telegraphs: this.world.telegraphs.getActive().filter((t) => t.shape !== null).length,
      scheduledActions: this.world.telegraphs.getActive().filter((t) => t.shape === null).length,
      particles: this.particleSystem.getParticles().length,
      projectiles: { boss: bossProjectiles, player: playerProjectiles },
    };
  }

  private rebuildPhysics() {
    const activeSolids = this.physicsSolidsScratch;
    activeSolids.length = 0;
    for (const r of this.solids) activeSolids.push(r);
    for (const dp of this.activeDissolvePlatforms) {
      if (dp.state === "idle" || dp.state === "cracking") activeSolids.push(dp.rect);
    }
    this.world.physicsWorld.rebuild(activeSolids, this.hazards, this.onewayPlatforms);
  }

  private interpolateRects(src: Rectangle[], dest: Rectangle[], output: Rectangle[], t: number) {
    const maxLen = Math.max(src.length, dest.length);
    output.length = maxLen;
    for (let i = 0; i < maxLen; i++) {
      const s = src[i] || { x: dest[i]?.x ?? 0, y: dest[i]?.y ?? 0, width: 0, height: 0 };
      const d = dest[i] || { x: src[i]?.x ?? 0, y: src[i]?.y ?? 0, width: 0, height: 0 };

      if (!output[i]) {
        output[i] = { x: 0, y: 0, width: 0, height: 0 };
      }
      output[i].x = s.x + (d.x - s.x) * t;
      output[i].y = s.y + (d.y - s.y) * t;
      output[i].width = s.width + (d.width - s.width) * t;
      output[i].height = s.height + (d.height - s.height) * t;
    }
  }

  /**
   * Pads two rect lists to equal length so they can be interpolated index-by-index.
   * Extra targets grow out of the nearest source rect (a split); extra sources shrink
   * to their own centre (a merge). Returns fresh copies.
   */
  private alignForMorph(src: Rectangle[], dst: Rectangle[]): { from: Rectangle[]; to: Rectangle[] } {
    const from = src.map((r) => ({ ...r }));
    const to = dst.map((r) => ({ ...r }));
    for (let j = from.length; j < to.length; j++) {
      const t = to[j];
      let best = from[0] ?? { x: t.x + t.width / 2, y: t.y + t.height / 2, width: 0, height: 0 };
      let bestD = Infinity;
      for (const r of src) {
        const d = Math.hypot(r.x + r.width / 2 - (t.x + t.width / 2), r.y + r.height / 2 - (t.y + t.height / 2));
        if (d < bestD) {
          bestD = d;
          best = r;
        }
      }
      from.push({ ...best });
    }
    for (let j = to.length; j < from.length; j++) {
      const r = from[j];
      to.push({ x: r.x + r.width / 2, y: r.y + r.height / 2, width: 0, height: 0 });
    }
    return { from, to };
  }

  /** Morph the crucible into the layout for the boss's new phase. */
  private morphToPhaseLayout(layout: PhaseLayout, duration: number) {
    const solids = this.alignForMorph(this.solids, layout.solids);
    const oneways = this.alignForMorph(this.onewayPlatforms, layout.onewayPlatforms);
    const hazards = this.alignForMorph(this.hazards, layout.hazards);

    this.sourceSolids = solids.from;
    this.targetSolids = solids.to;
    this.sourceOneways = oneways.from;
    this.targetOneways = oneways.to;
    this.sourceHazards = hazards.from;
    this.targetHazards = hazards.to;

    // Output arrays get their final length now so spring platforms can bind to stable objects.
    this.solids = solids.from.map((r) => ({ ...r }));
    this.onewayPlatforms = oneways.from.map((r) => ({ ...r }));
    this.hazards = hazards.from.map((r) => ({ ...r }));
    this.springPlatforms = this.onewayPlatforms.map((rect) => ({ rect, offsetY: 0, velocityY: 0 }));

    this.morphTimer = duration;
    this.morphDuration = duration;
    const hazardsChanged = !this.sameRects(hazards.from, hazards.to);
    this.fx.beginMorph(this.sourceSolids, this.targetSolids, hazardsChanged);

    this.activeDissolvePlatforms = (layout.dissolvePlatforms || []).map((r) => new DissolvePlatform(r));
    this.activePogoPosts = (layout.pogoPosts || []).map((r) => new PogoPost(r));
    this.world.pogoPostRects = this.activePogoPosts.map((p) => p.rect);
    this.activeDashResetGates = (layout.dashResetGates || []).map((r) => new DashResetGate(r));
    this.encounterDirector.setSpawnAnchors(layout.spawnAnchors ?? null);

    // Ghost footholds show where the new stone will stand while it is still moving. They are drawn
    // by the arena renderer in neutral light: yellow is reserved for attack/hazard telegraphs.
    const footholds: Rectangle[] = [];
    for (const r of layout.solids) {
      const isBoundary = r.x <= 40 || r.x + r.width >= 960 || r.y <= 40 || r.y + r.height >= 920;
      if (!isBoundary) footholds.push(r);
    }
    for (const r of layout.onewayPlatforms) footholds.push(r);
    this.fx.setMorphPreview(footholds);
    for (const r of [...(layout.dissolvePlatforms || []), ...(layout.pogoPosts || []), ...(layout.dashResetGates || [])]) {
      // Neutral materialisation: a puff of stone dust (no ring or spark star: either reads as a
      // lock-on reticle around the prop, and yellow is reserved for attack telegraphs).
      this.world.events.publishDust(r.x + r.width / 2, r.y + r.height);
    }

    // Only a hazard that actually grows or moves is a new threat worth a (yellow) warning.
    if (hazardsChanged) {
      const tg = this.world.telegraphs;
      for (const h of layout.hazards) {
        tg.warn({ kind: "rect", x: h.x, y: h.y - 14, width: h.width, height: 14 }, duration);
      }
    }

    // The cached map is rebuilt once the stone settles (finishMorph), never per morph tick.
    this.rebuildPhysics();
  }

  private sameRects(a: readonly Rectangle[], b: readonly Rectangle[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      const q = b[i];
      if (Math.abs(p.x - q.x) > 0.5 || Math.abs(p.y - q.y) > 0.5 || Math.abs(p.width - q.width) > 0.5 || Math.abs(p.height - q.height) > 0.5) return false;
    }
    return true;
  }

  /** Push an entity out of any solid it ended up inside while the arena was moving. */
  private ejectFromSolids(entity: BaseEntity) {
    const hw = entity.size.width / 2;
    const hh = entity.size.height / 2;
    for (const s of this.solids) {
      if (s.width < 1 || s.height < 1) continue;
      const overlaps =
        entity.position.x + hw > s.x &&
        entity.position.x - hw < s.x + s.width &&
        entity.position.y + hh > s.y &&
        entity.position.y - hh < s.y + s.height;
      if (!overlaps) continue;
      const upShift = entity.position.y + hh - s.y;
      const downShift = s.y + s.height - (entity.position.y - hh);
      if (upShift <= downShift) {
        entity.position.y = s.y - hh;
        if (entity.velocity.y > 0) entity.velocity.y = 0;
      } else {
        entity.position.y = s.y + s.height + hh;
        if (entity.velocity.y < 0) entity.velocity.y = 0;
      }
      entity.previousPosition.y = entity.position.y;
    }
  }

  private finishMorph() {
    // Drop rects that collapsed to nothing during a merge.
    const keep = (r: Rectangle) => r.width >= 1 && r.height >= 1;
    this.solids = this.solids.filter(keep);
    this.hazards = this.hazards.filter(keep);
    const oneways = this.onewayPlatforms.filter(keep);
    if (oneways.length !== this.onewayPlatforms.length) {
      this.onewayPlatforms = oneways;
      this.springPlatforms = this.springPlatforms.filter((sp) => keep(sp.rect));
    }
    this.rebuildPhysics();
    this.fx.endMorph();
    this.renderer.resetCache();
  }

  public loadStage(stageIndex: number, forceInstant = false) {
    const stage = GAUNTLET_STAGES[stageIndex];
    if (!stage) return;
    this.arenaPhase = 1;
    this.bossWasWindingUp = false;
    this.fx.reset();
    this.startBossEntrance(stage);

    // Differentiate retries (same stage) from screen transitions/progressions
    const isProgression = !forceInstant && this.levelConfig && this.levelConfig.id !== stage.id;

    if (isProgression) {
      // Begin physical morph sequence
      this.sourceSolids = this.solids.map(r => ({ ...r }));
      this.targetSolids = stage.solids.map(r => ({ ...r }));
      this.sourceOneways = this.onewayPlatforms.map(r => ({ ...r }));
      this.targetOneways = stage.onewayPlatforms.map(r => ({ ...r }));
      this.sourceHazards = this.hazards.map(r => ({ ...r }));
      this.targetHazards = stage.hazards.map(r => ({ ...r }));

      this.morphTimer = 1.8;
      this.morphDuration = 1.8;
      this.levelConfig = stage;
      this.fx.beginMorph(this.sourceSolids, this.targetSolids);

      // Progression fanfare fires on the simulation clock (respects pause / hit-stop)
      this.pendingStageFanfare = stage;
      this.stageFanfareDelay = 0.05;
    } else {
      // Instant reload layout
      this.levelConfig = stage;
      this.solids = stage.solids.map(r => ({ ...r }));
      this.onewayPlatforms = stage.onewayPlatforms.map(r => ({ ...r }));
      this.hazards = stage.hazards.map(r => ({ ...r }));
      this.morphTimer = 0;
    }

    this.activeDissolvePlatforms = (stage.dissolvePlatforms || []).map((r) => new DissolvePlatform(r));
    this.activePogoPosts = (stage.pogoPosts || []).map((r) => new PogoPost(r));
    this.world.pogoPostRects = this.activePogoPosts.map((p) => p.rect);
    this.activeDashResetGates = (stage.dashResetGates || []).map((r) => new DashResetGate(r));

    this.rebuildPhysics();
    this.renderer.resetCache();

    this.isPaused = false;
    this.accumulator = 0;
    Camera.reset();
    this.pool.clear();
    this.world.telegraphs.clear();

    this.springPlatforms = this.onewayPlatforms.map((rect) => ({
      rect,
      offsetY: 0,
      velocityY: 0,
    }));

    this.entityResetService.resetPlayer(this.player, stage.playerStart, 1);
    this.entityResetService.resetBoss(this.boss, stage.bossStart, -1);

    this.boss.currentPhase = 1;
    this.boss.patrolSpeed = UNITS.BOSS_PATROL_SPEED_BASE;
    this.boss.lungeSpeed = UNITS.BOSS_LUNGE_SPEED_BASE;
    this.boss.stateMachine.changeState(this.boss.cooldownState);

    this.encounterDirector.loadStage(stage);

    this.particleSystem.clear();
    this.battleDirector.cleanup();
    this.battleDirector = new BattleDirector(this.world.events, this.world.audio, () => {});
    this.stateProjection.reset();

    this.stateProjection.project(this.player, this.boss);
    this.world.events.publish("CLEAR_DIALOGUES", undefined);
    this.world.events.publish("SESSION_RESET", undefined);
  }

  /** Stage start: the boss's title card and light pillar play on the simulation clock. */
  private startBossEntrance(stage: StageConfig) {
    this.fx.startEntrance(stage.midBossDisplayName, stage.midBossEpithet ?? stage.subtitle);
  }

  public start() {
    this.loop.start();
  }

  public stop() {
    this.loop.stop();
  }

  public reset() {
    const activeStageIdx = useSessionStore.getState().currentStageIndex;
    this.loadStage(activeStageIdx);
  }

  private update(dt: number) {
    if (this.isPaused) {
      this.world.input.update();
      if (this.world.input.isPauseJustPressed()) {
        this.isPaused = false;
        this.world.audio.playHitConfirm();
      }
      this.world.input.postUpdate();
      return;
    }

    this.stateProjection.tickCrisisTimer(dt);

    const targetScale = this.stateProjection.getCrisisTimer() > 0 ? 0.45 : 1.0;
    this.currentScale += (targetScale - this.currentScale) * 6.0 * dt;

    this.accumulator += dt * this.currentScale;
    if (this.accumulator > 0.25) {
      this.accumulator = 0.25;
    }

    while (this.accumulator >= this.fixedTimeStep) {
      this.fixedUpdate(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }
  }

  private cachePreIntegrationPositions() {
    this.player.previousRotation = this.player.rotation;
    copyVec(this.player.previousPosition, this.player.position);
    this.boss.previousRotation = this.boss.rotation;
    copyVec(this.boss.previousPosition, this.boss.position);
    for (const minion of this.world.minions) {
      (minion as BaseEntity).previousRotation = (minion as BaseEntity).rotation;
      copyVec((minion as BaseEntity).previousPosition, minion.position);
    }
    for (const proj of this.pool.getActive()) {
      copyVec(proj.previousPosition, proj.position);
    }
  }

  private handleCinematicUpdate(dt: number) {
    zeroVec(this.player.velocity);
    zeroVec(this.boss.velocity);

    const activeProjectiles = this.pool.getActive();
    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
      if (activeProjectiles[i].update(dt)) {
        this.pool.releaseAt(i);
      }
    }
    this.world.input.postUpdate();
    this.stateProjection.project(this.player, this.boss);
  }

  /**
   * Phase break: the boss's new form announces itself and wipes the board. Every boss projectile
   * shatters, pending warnings are cancelled and the boss is interrupted into a short recovery,
   * so a phase transition is a breath for the player instead of a pile-up.
   */
  private triggerPhaseBreak() {
    if (this.boss.isDead) return;
    const bx = this.boss.position.x;
    const by = this.boss.position.y;

    // Phase is derived from HP here because the boss updates its own phase later this tick.
    const hpRatio = this.boss.health.currentHealth / this.boss.health.maxHealth;
    const targetPhase = hpRatio <= UNITS.BOSS_PHASE_3_HP_PCT ? 3 : 2;
    const layout = this.levelConfig.phaseLayouts?.[targetPhase as 2 | 3];

    // Spectacle: white flash, wipe shockwave from the boss, chromatic pulse, title card, mood shift.
    this.fx.triggerPhaseBreak(targetPhase, layout?.name ?? null, bx, by);

    // Visible projectile wipe: every boss bullet freezes as an ember and pops as the ring passes.
    for (const proj of this.pool.getActive()) {
      if (proj.isActive && proj.ownerId === "boss") {
        // (the shatter itself is drawn by the arena FX as the ring reaches the bullet)
        this.fx.addWipePop(proj.position.x, proj.position.y);
        proj.deactivate();
      }
    }
    this.world.telegraphs.clear();

    // No ring blasts on the boss: its new form must read through the break (the corona behind it
    // and the wipe ring carry the impact). Boss-red shards still burst off its body.
    this.world.events.publishSpark(bx, by, 0, "hsl(350, 82%, 58%)", true, 36, "line");
    // Screen shake only (no zoom/pan) plus a short freeze-frame on the impact. Kept within the
    // 14px framing budget so the stone frame never reveals the canvas edge.
    this.world.events.publish("CAMERA_SHAKE", { amplitude: 14, duration: 0.7 });
    Camera.triggerHitStop(0.1);

    if (targetPhase > this.arenaPhase && layout) {
      this.arenaPhase = targetPhase;
      this.morphToPhaseLayout(layout, 1.6);
    } else {
      // No new layout: the mood still escalates, so the cached map must be rebuilt.
      this.renderer.resetCache();
    }

    this.boss.disarmSlam();
    this.boss.cooldownState.setDuration(2.0);
    this.boss.stateMachine.changeState(this.boss.cooldownState);
    setVec(this.boss.visualScale, 0.6, 1.45);
  }

  private tickStageFanfare(dt: number) {
    if (!this.pendingStageFanfare) return;
    this.stageFanfareDelay -= dt;
    if (this.stageFanfareDelay > 0) return;
    const stage = this.pendingStageFanfare;
    this.pendingStageFanfare = null;
    this.world.events.publishSpark(stage.playerStart.x, stage.playerStart.y, 0, "hsl(142, 71%, 58%)", true, 35);
    this.world.events.publishBlast(stage.playerStart.x, stage.playerStart.y, "hsl(142, 100%, 80%)");
    this.world.events.publishSpark(stage.bossStart.x, stage.bossStart.y, 0, "hsl(350, 82%, 58%)", true, 35);
    this.world.events.publishBlast(stage.bossStart.x, stage.bossStart.y, "hsl(350, 100%, 80%)");
    this.world.events.publish("CAMERA_SHAKE", { amplitude: 12, duration: 0.8 });
    this.world.audio.playDashRecharge();
  }

  private fixedUpdate(dt: number) {
    this.world.input.update();
    if (this.world.input.isPauseJustPressed()) {
      this.isPaused = true;
      this.world.audio.playErrorTick();
      this.world.input.postUpdate();
      return;
    }
    // Arena spectacle runs on the sim clock, and keeps animating through hit-stop freeze-frames.
    this.fx.update(dt);
    // Phase-3 collapse: the first breach tears open with a short, low quake (cosmetic only: the
    // collision geometry never changes, and it stays under the floor-flicker threshold).
    if (this.fx.consumeCollapseQuake()) this.world.events.publish("CAMERA_SHAKE", { amplitude: 7, duration: 0.5 });
    if (Camera.hitStopTimer > 0) {
      Camera.update(dt);
      return;
    }

    Camera.update(dt);

    // Apply morph interpolation during transitions
    if (this.morphTimer > 0) {
      this.morphTimer -= dt;
      const linear = 1.0 - Math.max(0, this.morphTimer / this.morphDuration);
      // easeInOutCubic: stone grinds into motion, then settles.
      const progress = linear < 0.5 ? 4 * linear * linear * linear : 1 - Math.pow(-2 * linear + 2, 3) / 2;

      this.interpolateRects(this.sourceSolids, this.targetSolids, this.solids, progress);
      this.interpolateRects(this.sourceOneways, this.targetOneways, this.onewayPlatforms, progress);
      this.interpolateRects(this.sourceHazards, this.targetHazards, this.hazards, progress);

      // Physics follows the stone every tick; the renderer draws moving masses live (no cache rebuild).
      this.rebuildPhysics();
      this.fx.updateMorph(linear, this.solids);

      this.ejectFromSolids(this.player);
      this.ejectFromSolids(this.boss);
      for (const m of this.world.minions) this.ejectFromSolids(m as BaseEntity);

      if (this.morphTimer <= 0) this.finishMorph();
    }

    const K = 320;
    const D = 14;
    for (const sp of this.springPlatforms) {
      const force = -K * sp.offsetY - D * sp.velocityY;
      sp.velocityY += force * dt;
      sp.offsetY += sp.velocityY * dt;
    }

    this.battleDirector.update(dt, this.player, this.boss);

    this.cachePreIntegrationPositions();

    this.tickStageFanfare(dt);

    if (this.battleDirector.isCinematicActive()) {
      this.world.telegraphs.clear();
      this.particleSystem.update(dt);
      this.handleCinematicUpdate(dt);
      return;
    }

    let rebuildNeeded = false;
    for (const dp of this.activeDissolvePlatforms) {
      const oldState = dp.state;
      dp.update(dt, this.player);
      if (dp.state !== oldState) {
        rebuildNeeded = true;
      }
    }
    if (rebuildNeeded) {
      this.rebuildPhysics();
    }

    for (const post of this.activePogoPosts) {
      post.update(dt, this.player);
    }

    for (const gate of this.activeDashResetGates) {
      gate.update(dt, this.player);
    }

    this.player.update(dt);
    this.boss.update(dt);
    // A ranged attack commits the tick its wind-up ends: the arena answers with a full pulse.
    const windingUp = this.boss.activeStateName === "ATTACK" && this.boss.attackState.isWindingUp;
    if (this.bossWasWindingUp && !windingUp && this.boss.activeStateName === "ATTACK" && !this.boss.isDead) {
      this.fx.arenaReact(1);
    }
    this.bossWasWindingUp = windingUp;
    // The entrance card yields the moment the boss commits to its first attack.
    if (this.fx.entranceRunning) {
      const st = this.boss.activeStateName;
      if (st === "ATTACK" || st === "MELEE" || st === "TELEGRAPH" || st === "LUNGE" || this.boss.isDead) this.fx.dismissEntrance();
    }

    if (this.boss.isDead) {
      this.world.telegraphs.clear();
    } else {
      this.world.telegraphs.update(dt);
    }

    this.encounterDirector.update(dt);

    this.minionCollisionSystem.update(this.world.minions, this.player, dt);

    const activeProjectiles = this.pool.getActive();
    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
      if (activeProjectiles[i].update(dt)) {
        this.pool.releaseAt(i);
      }
    }

    // Integrate particles after every system has had a chance to spawn this tick.
    this.particleSystem.update(dt);

    this.world.input.postUpdate();
    this.stateProjection.project(this.player, this.boss);
  }

  private render() {
    // The arena is hidden behind opaque menus on every other screen, and behind the results card
    // (which bakes the last painted frame) once the run is decided: don't paint it.
    const session = useSessionStore.getState();
    if (session.currentScreen !== "PLAYING" || session.gameResult !== "PLAYING") return;
    const alpha = this.accumulator / this.fixedTimeStep;
    this.renderer.render(
      this.world,
      this.particleSystem.getParticles(),
      this.solids,
      this.onewayPlatforms,
      this.hazards,
      this.pool,
      this.isPaused,
      this.battleDirector.getDeathVisuals().timer,
      this.battleDirector.getDeathVisuals().pos,
      this.springPlatforms,
      alpha,
      this.activeDissolvePlatforms,
      this.activePogoPosts,
      this.activeDashResetGates
    );
  }

  public cleanup() {
    if (QA_ENABLED) qaBridge.detach(this);
    this.battleDirector.cleanup();
    this.stateProjection.reset();
    this.loop.cleanup();
    this.player.teardown();
    this.boss.teardown();
    this.pool.clear();
    Camera.reset();
    this.systems.teardown();
    this.particleSystem.cleanup();

    if (this.unsubPlatformImpact) {
      this.unsubPlatformImpact();
    }
    if (this.unsubLoadStage) {
      this.unsubLoadStage();
    }
    if (this.unsubPhaseShift) {
      this.unsubPhaseShift();
    }
    if (this.unsubPauseRequest) {
      this.unsubPauseRequest();
    }
    if (this.unsubBossHurt) {
      this.unsubBossHurt();
    }
    if (this.unsubBossSwiped) this.unsubBossSwiped();
    if (this.unsubBossLunged) this.unsubBossLunged();
    if (this.unsubCameraShake) this.unsubCameraShake();

    this.encounterDirector.teardown();
  }
}
