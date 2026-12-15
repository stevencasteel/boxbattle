import { TrigLUT } from "@/core/TrigLUT";
import { IState } from "@/core/StateMachine";
import { UNITS } from "@/core/Units";
import type { IProjectile } from "@/core/Interfaces";
import type { TelegraphShape } from "@/core/TelegraphSystem";
import { Boss } from "./Boss";
import { Player } from "./Player";
import { PhysicsComponent } from "@/entities/components/PhysicsComponent";
import { HealthComponent } from "@/entities/components/HealthComponent";
import { setVec } from "@/core/VecUtils";
import { selectBestAttack, BossAttackContext, IBossAttackState, ALL_PATTERNS } from "./BossAttackPatterns";
import { useGameplayStore } from "@/store/useGameStore";
import { MinionFactory } from "./MinionFactory";

const TAU = Math.PI * 2;
/** Lethal projectile colours: always the red family (white-hot cores are added by the renderer). */
const BOSS_SHARD = "hsl(352, 92%, 58%)";
const BOSS_CRIMSON = "hsl(346, 88%, 52%)";
/** Ring attacks launch (and telegraph) just outside the boss body and its blade ornaments. */
const RING_LAUNCH = 96;
/** Phase 3 crown is larger, so its rings start a little further out. */
const RING_LAUNCH_P3 = 104;
/** Phase 3 GAP_RING corridor half-width (rad): a WIDE ~50deg wedge, the one obvious way through. */
const GAP_P3 = 0.44;
/** Telegraph lane width = the visual width of a ring needle (see ProjectileStrategy needle scale). */
const RING_LANE_WIDTH = 17;

/**
 * Ring attacks no longer fire from the floor next to a wall (half the ring was eaten by the floor and
 * the gap was invisible). The boss rises to a hover anchor in open air, holds there for the commit,
 * then glides back to the ground. Anchors per phase layout (see GauntletStages) sit in open air with
 * the launch radius clearing the nearest platforms, so the ring is only ever cut by real cover:
 *   P1 y = 390: just above the dissolving step (top 440); the bridge (640) shadows a narrow cone below.
 *   P2 y = 380: just above the dissolving step (top 430), left of the high right catwalk (x >= 740).
 *   P3 y = 490: arena centre, below the dissolving steps (bottom 346), above the centre pogo anchor (560).
 */
const HOVER_ATTACKS: ReadonlySet<string> = new Set(["OMNI_BURST", "APHELION_RING", "GAP_RING"]);
/**
 * Phase 3 presides near dead centre (below the dissolving steps, bottom 346; the body clears the
 * centre pogo anchor at 560): the climax ring has room to travel ~420px in every direction, so it is
 * still a whole ring (only the corridor missing) when it closes on the player.
 */
const P3_HOVER_Y = 490;
const HOVER_RISE = 0.3;
const HOVER_RETURN = 0.42;
const HOVER_X_MIN = 320;
const HOVER_X_MAX = 680;

/**
 * Phase 3 GAP_RING, the climax set piece. Every layer respects the ONE corridor aimed at the player
 * (filtered when the layer is scheduled, never at render time):
 *   wind-up  the lead ring's lanes with the corridor cut out (bright bracket caps on its edges, a
 *            closing countdown arc) and one sweep arc per spiral arm;
 *   t = 0    SPIRAL (the commit): a four-arm pinwheel of orbs streaming from the hover anchor, the
 *            arms 90deg apart and turning together (~100deg of twist), so each arm is a clearly curved
 *            stream reaching the walls. Any arm shot that would launch within P3_SPIRAL_CLEAR of the
 *            corridor axis is dropped, so the corridor is one clean empty wedge from boss to wall.
 *   t = P3_RING_DELAY  LEAD RING: 36 tangential blades with the corridor cut out, launched inside the
 *            spiral band and chasing it to the walls; bright yellow caps ride its gap edges.
 */
const P3_RING_COUNT = 36;
const P3_RING_SPEED = 360;
/** Tangential share of each lead-ring blade (the rest is the visible seam between blades). */
const P3_RING_ARC = 0.84;
/** The lead ring launches this long after the commit (its telegraph runs until then). */
const P3_RING_DELAY = 0.6;
const P3_SPIRAL_ARMS = 4;
const P3_SPIRAL_INTERVAL = 0.045;
const P3_SPIRAL_VOLLEYS = 13;
const P3_SPIRAL_SPEED = 440;
/** Arm turn rate (rad/s): ~100deg of twist over the stream, a clearly curved pinwheel. */
const P3_SPIRAL_SPIN = 3.2;
/** Spiral shots keep at least this far (rad) from the corridor axis: wider than the ring's gap. */
const P3_SPIRAL_CLEAR = GAP_P3 + 0.24;
/** Arm start angles relative to the corridor axis (just outside its clear wedge) and spin direction. */
const P3_ARM_START: ReadonlyArray<number> = [0.72, 0.72 + Math.PI / 2, 0.72 + Math.PI, 0.72 + (3 * Math.PI) / 2];
const P3_ARM_DIR: ReadonlyArray<number> = [1, 1, 1, 1];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v: number) => clamp(v, 0, 1);

type HoverStage = "none" | "rise" | "hold" | "return";

export abstract class BossState implements IState {
  protected owner: Boss;
  /** Stable, minification-safe state identifier (class names are mangled in production builds). */
  public abstract readonly stateName: string;

  constructor(owner: Boss) {
    this.owner = owner;
  }

  public abstract enter(): void;
  public abstract update(dt: number): void;
  public abstract exit(): void;
}

export class BossCooldownState extends BossState {
  public readonly stateName = "COOLDOWN";
  private duration: number = 2.0;
  private overrideDuration: number = -1;
  /** Set when a ring-attack hover is interrupted mid-air: steer the fall onto this floor x. */
  private landingX: number | null = null;

  constructor(owner: Boss) {
    super(owner);
  }

  public setDuration(customDuration: number) {
    this.overrideDuration = customDuration;
  }

  public setLandingTarget(x: number | null) {
    this.landingX = x;
  }

  public enter(): void {
    if (this.landingX === null) this.owner.velocity.x = 0;
    if (this.overrideDuration > 0) {
      this.duration = this.overrideDuration;
      this.overrideDuration = -1;
    } else {
      this.duration = this.owner.currentPhase === 3 ? 1.0 : 1.8;
    }
    setVec(this.owner.targetVisualScale, 1.0, 1.0);
  }

  public update(dt: number): void {
    this.duration -= dt;
    if (this.landingX !== null) {
      if (this.owner.physics.isGrounded) {
        this.landingX = null;
      } else {
        this.owner.velocity.x = clamp((this.landingX - this.owner.position.x) * 2.6, -460, 460);
      }
    } else {
      this.owner.velocity.x += (0 - this.owner.velocity.x) * UNITS.BOSS_DECEL * dt;
    }
    if (this.duration <= 0) {
      this.owner.stateMachine.changeState(this.owner.patrolState);
    }
  }

  public exit(): void {
    this.landingX = null;
  }
}

export class BossPatrolState extends BossState {
  public readonly stateName = "PATROL";
  private duration: number = 2.0;

  public enter(): void {
    setVec(this.owner.targetVisualScale, 1.0, 1.0);
    const phase = this.owner.currentPhase;
    this.duration = phase === 3 ? 0.7 : phase === 2 ? 1.1 : 1.4;
  }

  public update(dt: number): void {
    this.duration -= dt;
    const physics = this.owner.getComponent(PhysicsComponent);

    const targetSpeed = this.owner.facingDirection * this.owner.patrolSpeed;
    this.owner.velocity.x += (targetSpeed - this.owner.velocity.x) * UNITS.BOSS_ACCEL * dt;

    if (physics) {
      if (physics.isOnWallLeft) {
        this.owner.facingDirection = 1;
      } else if (physics.isOnWallRight) {
        this.owner.facingDirection = -1;
      }
    }

    const player = this.owner.world.player;
    if (player && !player.isDead) {
      const distance = Math.abs(player.position.x - this.owner.position.x);
      const dy = player.position.y - this.owner.position.y;

      // Player loitering on or just above the crown: answer with the close-range cleave.
      if (distance < 110 && dy < -20 && dy > -220) {
        this.owner.stateMachine.changeState(this.owner.meleeState);
        return;
      }

      if (distance < 130 && Math.abs(dy) < 60) {
        this.owner.stateMachine.changeState(this.owner.telegraphState);
        return;
      }
    }

    if (this.duration <= 0) {
      this.owner.stateMachine.changeState(this.owner.attackState);
    }
  }

  public exit(): void {
    this.owner.velocity.x = 0;
  }
}

/**
 * Sovereign Cleave: a telegraphed close-range shockwave that punishes camping
 * on top of the boss. Previously this state existed but was never entered.
 */
export class BossMeleeState extends BossState {
  public readonly stateName = "MELEE";
  private static readonly RADIUS = 130;
  private windup: number = 0.45;
  private recovery: number = 0.35;
  private committed = false;

  public get isWindingUp(): boolean {
    return !this.committed;
  }

  public enter(): void {
    this.owner.velocity.x = 0;
    this.committed = false;
    this.windup = this.owner.currentPhase === 3 ? 0.38 : 0.45;
    this.recovery = 0.35;
    setVec(this.owner.visualScale, 1.2, 0.8);
    setVec(this.owner.targetVisualScale, 1.25, 0.72);
    this.owner.world.telegraphs.warn(
      { kind: "zone", x: this.owner.position.x, y: this.owner.position.y, radius: BossMeleeState.RADIUS },
      this.windup
    );
    this.owner.world.audio.playBossTelegraph();
  }

  public update(dt: number): void {
    if (!this.committed) {
      this.windup -= dt;
      if (this.windup <= 0) this.commit();
      return;
    }

    this.recovery -= dt;
    if (this.recovery <= 0) {
      this.owner.cooldownState.setDuration(1.0);
      this.owner.stateMachine.changeState(this.owner.cooldownState);
    }
  }

  private commit() {
    this.committed = true;
    const boss = this.owner;
    setVec(boss.visualScale, 0.7, 1.35);
    setVec(boss.targetVisualScale, 1.0, 1.0);
    boss.world.events.publish("BOSS_SWIPED", undefined);
    boss.world.events.publish("CAMERA_SHAKE", { amplitude: 14, duration: 0.25 });
    boss.world.events.publishFx("commit", boss.position.x, boss.position.y, 0, BOSS_SHARD, 0.9);
    boss.world.events.publishBlast(boss.position.x, boss.position.y, "hsl(350, 82%, 58%)");
    boss.world.events.publishSpark(boss.position.x, boss.position.y, 0, "hsl(350, 82%, 58%)", true, 24, "line");

    const player = boss.world.player;
    if (player && !player.isDead) {
      const dx = player.position.x - boss.position.x;
      const dy = player.position.y - boss.position.y;
      if (dx * dx + dy * dy < BossMeleeState.RADIUS * BossMeleeState.RADIUS) {
        const playerHealth = player.getComponent(HealthComponent);
        if (playerHealth && playerHealth.takeDamage(UNITS.BOSS_LUNGE_DAMAGE, boss.position.x, boss.position.y)) {
          const dir = Math.sign(dx) || 1;
          player.velocity.x = dir * 560;
          player.velocity.y = -480;
        }
      }
    }

    if (boss.currentPhase === 3) {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
        boss.world.spawnProjectile(
          boss.position.x, boss.position.y,
          TrigLUT.cos(angle), TrigLUT.sin(angle),
          "boss", 1, 240, 2.0, "hsl(350, 82%, 58%)", "needle"
        );
      }
    }
  }

  public exit(): void {}
}

export class BossAttackState extends BossState implements IBossAttackState {
  public readonly stateName = "ATTACK";
  public attackType: string = "SINGLE_SHOT";
  public durationTimer: number = 0;
  public volleyCount: number = 0;
  public volleyTimer: number = 0;

  private windupTimer: number = 0;
  private committed: boolean = false;
  /** Aim captured at wind-up so the commit matches exactly what the telegraph showed. */
  private lockedAngle: number = 0;
  private lockedX: number = 0;
  private lockedY: number = 0;
  /** Radial patterns lock their rotation at wind-up so the telegraph lanes are exact. */
  private lockedRotation: number = 0;
  /** Where radial patterns launch from (the hover anchor for ring attacks, else the boss). */
  private originX: number = 0;
  private originY: number = 0;

  // Hover flight for ring attacks (see HOVER_ATTACKS).
  private hoverStage: HoverStage = "none";
  private hoverT = 0;
  private hoverFromX = 0;
  private hoverFromY = 0;
  private hoverHomeX = 0;
  private hoverHomeY = 0;
  /** Last position the hover steered to (detects teleports such as a stage reset). */
  private hoverLastX = 0;
  private hoverLastY = 0;

  constructor(owner: Boss) {
    super(owner);
  }

  public get isWindingUp(): boolean {
    return !this.committed;
  }

  /** True while the boss is airborne on a scripted ring-attack hover (rise, hold or return). */
  public get isHovering(): boolean {
    return this.hoverStage !== "none";
  }

  /** The hover anchor the boss is flying to / presiding at (valid while isHovering). */
  public get hoverAnchorX(): number {
    return this.originX;
  }

  public get hoverAnchorY(): number {
    return this.originY;
  }

  public getBoss(): Boss {
    return this.owner;
  }

  private get telegraphTime(): number {
    const phase = this.owner.currentPhase;
    // Ring attacks include the rise to the hover anchor, so they get a longer (still fair) wind-up.
    if (HOVER_ATTACKS.has(this.attackType)) return phase === 3 ? 0.66 : phase === 2 ? 0.7 : 0.75;
    return phase === 3 ? 0.4 : phase === 2 ? 0.47 : 0.55;
  }

  private ringLaunch(): number {
    return this.owner.currentPhase >= 3 ? RING_LAUNCH_P3 : RING_LAUNCH;
  }

  /**
   * How far each ring lane really reaches: marched against the same solids (and, going down, the
   * one-way platforms) that will stop the shard, so the telegraph never paints lethal lanes through
   * cover. A lane whose shard would be skipped at launch (see spawnRadial) reaches 0.
   */
  private laneReach(ox: number, oy: number, spokes: number, offset: number): Float32Array {
    const angles = new Float32Array(spokes);
    const step = TAU / spokes;
    for (let i = 0; i < spokes; i++) angles[i] = offset + i * step;
    return this.laneReachAt(ox, oy, angles);
  }

  /** laneReach for an explicit list of lane angles. */
  private laneReachAt(ox: number, oy: number, angles: Float32Array): Float32Array {
    const n = angles.length;
    const out = new Float32Array(n);
    const pw = this.owner.world.physicsWorld;
    const launch = this.ringLaunch();
    for (let i = 0; i < n; i++) {
      const a = angles[i];
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const lx = ox + dx * launch;
      const ly = oy + dy * launch;
      if (pw.isOverlapping(lx + dx * 10, ly + dy * 10, 10, 10, pw.solids) || pw.isOverlapping(lx + dx * 34, ly + dy * 34, 10, 10, pw.solids)) {
        out[i] = 0;
        continue;
      }
      let r = launch;
      while (r < 1400) {
        const x = ox + dx * r;
        const y = oy + dy * r;
        if (x < 40 || x > 960 || y < 40 || y > 920) break;
        if (pw.isOverlapping(x, y, 10, 10, pw.solids)) break;
        if (dy > 0.05 && pw.isOverlapping(x, y, 10, 4, pw.onewayPlatforms)) break;
        r += 8;
      }
      out[i] = r;
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Hover anchor: rise -> hold (commit) -> glide home.
  // ---------------------------------------------------------------------------
  private beginHover() {
    const boss = this.owner;
    const phase = boss.currentPhase;
    const bx = boss.position.x;
    const by = boss.position.y;
    // Drift toward the arena centre (phase 3, the climax, presides dead centre: its lead ring then
    // has the same room in every direction and is still whole when it closes on the player).
    const pull = phase >= 3 ? 0 : 0.5;
    let ax = clamp(500 + (bx - 500) * pull, HOVER_X_MIN, HOVER_X_MAX);
    const ay = phase >= 3 ? P3_HOVER_Y : phase === 2 ? 380 : 390;
    // Never arrive on top of the player.
    const player = boss.world.player;
    if (player && !player.isDead) {
      const dx = player.position.x - ax;
      if (Math.abs(dx) < 120 && Math.abs(player.position.y - ay) < 110) {
        ax = clamp(ax - (dx >= 0 ? 1 : -1) * 170, HOVER_X_MIN, HOVER_X_MAX);
      }
    }

    this.originX = ax;
    this.originY = ay;
    this.hoverLastX = bx;
    this.hoverLastY = by;
    this.hoverFromX = bx;
    this.hoverFromY = by;
    this.hoverT = 0;
    this.hoverStage = "rise";
    this.hoverHomeX = this.safeLandingX(bx);
    this.hoverHomeY = by;
    boss.physics.kinematic = true;
    boss.physics.isGrounded = false;

    const feetY = by + boss.size.height / 2;
    boss.world.events.publishDust(bx, feetY);
    boss.world.events.publishSpark(bx, feetY, -Math.PI / 2, BOSS_SHARD, false, 10, "line");
    setVec(boss.visualScale, 0.8, 1.25);
  }

  /** Landing x that is on solid floor (never over the spike pit) and inside the walls. */
  private safeLandingX(x: number): number {
    const boss = this.owner;
    const halfW = boss.size.width / 2;
    let out = clamp(x, 40 + halfW + 2, 960 - halfW - 2);
    for (const h of boss.world.physicsWorld.hazards) {
      if (out + halfW <= h.x || out - halfW >= h.x + h.width) continue;
      const toLeft = out - h.x;
      const toRight = h.x + h.width - out;
      out = toLeft < toRight ? h.x - halfW - 6 : h.x + h.width + halfW + 6;
    }
    return clamp(out, 40 + halfW + 2, 960 - halfW - 2);
  }

  private updateHover(dt: number) {
    if (this.hoverStage === "none") return;
    const boss = this.owner;
    this.hoverT += dt;
    let tx: number;
    let ty: number;
    if (this.hoverStage === "rise") {
      const k = clamp01(this.hoverT / HOVER_RISE);
      // easeOutBack: a decisive launch that settles onto the anchor (~10px overshoot).
      const c = 0.5;
      const e = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
      tx = this.hoverFromX + (this.originX - this.hoverFromX) * e;
      ty = this.hoverFromY + (this.originY - this.hoverFromY) * e;
      if (k >= 1) {
        this.hoverStage = "hold";
        this.hoverT = 0;
      }
    } else if (this.hoverStage === "hold") {
      tx = this.originX;
      ty = this.originY + Math.sin(this.hoverT * 5.5) * 3;
    } else {
      const k = clamp01(this.hoverT / HOVER_RETURN);
      const e = k * k * (3 - 2 * k);
      tx = this.originX + (this.hoverHomeX - this.originX) * e;
      ty = this.originY + (this.hoverHomeY - 2 - this.originY) * e;
      if (k >= 1) {
        boss.position.x = tx;
        boss.position.y = ty;
        this.endHover(true);
        return;
      }
    }
    boss.velocity.x = (tx - boss.position.x) / dt;
    boss.velocity.y = (ty - boss.position.y) / dt;
    this.hoverLastX = tx;
    this.hoverLastY = ty;
  }

  private startHoverReturn() {
    if (this.hoverStage !== "hold" && this.hoverStage !== "rise") return;
    // Return from wherever the boss is (a rise can be cut short by a very short pattern).
    this.originX = this.owner.position.x;
    this.originY = this.owner.position.y;
    this.hoverStage = "return";
    this.hoverT = 0;
  }

  private endHover(landed: boolean) {
    if (this.hoverStage === "none") return;
    this.hoverStage = "none";
    const boss = this.owner;
    boss.physics.kinematic = false;
    // Interrupted in the air (phase break): fall back toward solid floor, never into the pit. Skipped
    // when the body was teleported meanwhile (stage reset), which must stay deterministic.
    if (!landed) {
      const dx = boss.position.x - this.hoverLastX;
      const dy = boss.position.y - this.hoverLastY;
      const inFlight = dx * dx + dy * dy < 40 * 40;
      boss.cooldownState.setLandingTarget(inFlight ? this.hoverHomeX : null);
      // Drop through one-way catwalks on the way down: the ground is where it fights.
      if (inFlight) boss.physics.disablePlatformCollisionTimer = 1.0;
    }
    if (landed) {
      boss.velocity.x = 0;
      boss.velocity.y = 240;
      setVec(boss.visualScale, 1.22, 0.8);
      setVec(boss.targetVisualScale, 1.0, 1.0);
      const feetY = boss.position.y + boss.size.height / 2;
      boss.world.events.publishDust(boss.position.x, feetY + 2);
      boss.world.events.publish("CAMERA_SHAKE", { amplitude: 5, duration: 0.14 });
    }
  }

  public enter(): void {
    this.owner.velocity.x = 0;
    const player = this.owner.world.player as Player;
    if (!player || player.isDead) {
      this.owner.stateMachine.changeState(this.owner.cooldownState);
      return;
    }

    const playerHealth = player.getComponent(HealthComponent);
    const playerHp = playerHealth ? playerHealth.currentHealth : 5;

    const ctx: BossAttackContext = {
      phase: this.owner.currentPhase,
      distanceToPlayer: Math.abs(player.position.x - this.owner.position.x),
      playerIsAirborne: !player.physics.isGrounded,
      playerHP: playerHp,
      activeMinionsCount: this.owner.world.minions.length,
      recentAttackIds: this.owner.recentAttackIds,
      turn: this.owner.attackTurn,
      lastUsedTurn: this.owner.lastUsedTurn,
    };

    // QA harness can pin the next pattern for deterministic captures (null in normal play).
    const forcedId = this.owner.qaForcedAttackId;
    this.owner.qaForcedAttackId = null;
    const pattern = (forcedId && ALL_PATTERNS.find((p) => p.id === forcedId)) || selectBestAttack(ctx);

    this.owner.lastUsedTurn[pattern.id] = this.owner.attackTurn;
    this.owner.attackTurn++;
    this.owner.recentAttackIds.push(pattern.id);
    if (this.owner.recentAttackIds.length > 3) {
      this.owner.recentAttackIds.shift();
    }

    this.attackType = pattern.id;
    pattern.configure(this);
    if (pattern.id === "GAP_RING" && this.owner.currentPhase >= 3) {
      // The phase 3 climax holds the anchor until the lead ring has launched and cleared the crown.
      this.durationTimer = Math.max(this.durationTimer, P3_RING_DELAY + 0.35 + HOVER_RETURN);
    }

    this.committed = false;
    this.windupTimer = this.telegraphTime;
    this.originX = this.owner.position.x;
    this.originY = this.owner.position.y;
    this.endHover(false);
    this.owner.cooldownState.setLandingTarget(null);
    if (HOVER_ATTACKS.has(pattern.id)) this.beginHover();
    this.beginWindup();
  }

  // ---------------------------------------------------------------------------
  // Wind-up: lock aim, show the yellow telegraph, crouch the silhouette.
  // ---------------------------------------------------------------------------
  private beginWindup() {
    const boss = this.owner;
    const player = boss.world.player;
    if (!player) return;
    const t = this.windupTimer;
    // Radial patterns telegraph (and later launch) from the hover anchor, not where the boss stands now.
    const bx = this.originX;
    const by = this.originY;
    const tg = boss.world.telegraphs;
    const launch = this.ringLaunch();

    this.lockedX = player.position.x;
    this.lockedY = player.position.y;
    // Exact atan2 (TrigLUT.atan2 is off by up to ~20deg): a telegraphed gap must point at the player.
    this.lockedAngle = Math.atan2(player.position.y - by, player.position.x - bx);

    if (!this.isHovering) setVec(boss.targetVisualScale, 1.18, 0.82);
    boss.world.events.publish("BOSS_TELEGRAPH", undefined);

    const sightline = (len: number, width: number) =>
      tg.warn(
        {
          kind: "line",
          x1: bx,
          y1: by,
          x2: bx + Math.cos(this.lockedAngle) * len,
          y2: by + Math.sin(this.lockedAngle) * len,
          width,
        },
        t
      );

    switch (this.attackType) {
      case "OMNI_BURST": {
        const count = this.omniCount();
        this.lockedRotation = TrigLUT.randomGameplay() * (TAU / count);
        tg.warn(
          {
            kind: "ring",
            x: bx,
            y: by,
            radius: launch,
            spokes: count,
            spokeOffset: this.lockedRotation,
            laneWidth: RING_LANE_WIDTH,
            laneReach: this.laneReach(bx, by, count, this.lockedRotation),
          },
          t
        );
        break;
      }
      case "SATELLITE_TAX":
        tg.warn({ kind: "ring", x: bx, y: by, radius: RING_LAUNCH, spokes: 6, spokeOffset: 0, laneWidth: 20 }, t);
        break;
      case "GAP_RING": {
        // Aim the gap where the player will be when the lead ring arrives, not where it stands now.
        const leadTime = 0.3;
        const predX = player.position.x + player.velocity.x * leadTime;
        const predY = player.position.y + player.velocity.y * leadTime;
        this.lockedAngle = Math.atan2(predY - by, predX - bx);
        // Lanes match the lead ring exactly (phase 3 blades are offset half a step; see fireLeadRing).
        // Ring blades are wave fronts that pass through interior cover, so every lane runs to the
        // arena edge (no laneReach).
        const count = this.gapRingCount();
        const p3 = boss.currentPhase >= 3;
        const offset = p3 ? Math.PI / count : 0;
        const gapA = this.lockedAngle;
        const ringShape: TelegraphShape = {
          kind: "ring",
          x: bx,
          y: by,
          radius: launch,
          gapAngle: gapA,
          gapWidth: this.gapRingGap(),
          spokes: count,
          spokeOffset: offset,
          laneWidth: RING_LANE_WIDTH,
        };
        if (!p3) {
          tg.warn(ringShape, t);
          break;
        }
        // The climax: the ring's own warning runs on past the commit (the spiral opens the set piece)
        // and launches the lead ring the tick it expires.
        tg.warn(ringShape, t + P3_RING_DELAY, () => {
          if (boss.isDead) return;
          this.fireLeadRing(bx, by, gapA);
        });
        // One sweep arc per run of shots each spiral arm will actually fire: an arm's sweep is split
        // where it would cross the corridor, so no yellow ever lies inside it.
        for (let arm = 0; arm < P3_SPIRAL_ARMS; arm++) {
          let runFrom = 0;
          let runTo = 0;
          let inRun = false;
          for (let v = 0; v <= P3_SPIRAL_VOLLEYS; v++) {
            const rel = v < P3_SPIRAL_VOLLEYS ? this.spiralArmAngle(arm, v) : 0;
            const ok = v < P3_SPIRAL_VOLLEYS && this.spiralClear(rel);
            if (ok) {
              if (!inRun) runFrom = rel;
              runTo = rel;
              inRun = true;
            } else if (inRun) {
              inRun = false;
              if (Math.abs(runTo - runFrom) > 0.05) tg.warn({ kind: "sweep", x: bx, y: by, radius: launch, from: gapA + runFrom, to: gapA + runTo }, t);
            }
          }
        }
        break;
      }
      case "APHELION_RING":
        tg.warn(
          {
            kind: "ring",
            x: bx,
            y: by,
            radius: launch,
            gapAngle: this.lockedAngle,
            gapWidth: 0.45,
            spokes: 20,
            spokeOffset: 0,
            laneWidth: RING_LANE_WIDTH,
            laneReach: this.laneReach(bx, by, 20, 0),
          },
          t
        );
        break;
      case "FAN_BURST": {
        const fan = this.fanSpec();
        tg.warn({ kind: "fan", x: bx, y: by, angle: this.lockedAngle, spread: fan.spread, count: fan.count, laneWidth: RING_LANE_WIDTH }, t);
        break;
      }
      case "VOLLEY":
      case "PREDICTIVE_SHOT":
        sightline(Math.hypot(this.lockedX - bx, this.lockedY - by), 14);
        break;
      case "PERIHELION_DIVE":
      case "DASH_THREAD":
        sightline(Math.min(520, Math.hypot(this.lockedX - bx, this.lockedY - by) + 60), 34);
        break;
      case "BELLY_TIDE":
        tg.warn({ kind: "floor", x: bx, y: by + boss.size.height / 2, halfWidth: 340 }, t);
        break;
      case "BLISTER_SPAWN":
        this.lockedX = bx + (player.position.x > bx ? -120 : 120);
        tg.warn({ kind: "zone", x: this.lockedX, y: by, radius: 34 }, t);
        break;
      case "CATHEDRAL_TOLL":
        tg.warn({ kind: "zone", x: bx, y: by, radius: 90 }, t);
        sightline(Math.hypot(this.lockedX - bx, this.lockedY - by), 14);
        break;
      case "SICKNESS_LEAN":
        tg.warn({ kind: "ring", x: bx, y: by, radius: RING_LAUNCH, spokes: 8, spokeOffset: 0 }, t);
        break;
      case "COMPRESSION_MARCH":
        for (let y = 300; y <= 800; y += 150) {
          tg.warn({ kind: "row", y, height: 22 }, t);
        }
        break;
      case "POGO_TAX":
        tg.warn({ kind: "column", x: this.getPogoTaxX(), width: 160 }, t);
        break;
      case "WEIGHT_TRANSFER":
        tg.warn({ kind: "zone", x: bx, y: by, radius: 56 }, t);
        break;
      default:
        // Column volleys (GATE_DROP, LOCKSTEP_VOLLEY, NEEDLE_RAIN, FALLING_NAVE) telegraph per step.
        break;
    }
  }

  private executeImmediateFire() {
    switch (this.attackType) {
      case "OMNI_BURST":
        this.fireOmniBurst();
        break;
      case "FAN_BURST":
        this.fireFanBurst();
        break;
      case "PREDICTIVE_SHOT":
        this.firePredictiveShot();
        break;
      case "GAP_RING":
        this.fireGapRing();
        break;
      case "APHELION_RING":
        this.fireRingWithGap(20, 0.45, 240, 5.0, BOSS_CRIMSON, 0);
        this.launchShockwave(1.0);
        this.owner.world.audio.playBossTelegraph();
        break;
      case "PERIHELION_DIVE":
        this.firePerihelionDive();
        break;
      case "DASH_THREAD":
        this.fireDashThread();
        break;
      case "BELLY_TIDE":
        this.fireBellyTide();
        break;
      case "BLISTER_SPAWN":
        this.fireBlisterSpawn();
        break;
      case "CATHEDRAL_TOLL":
        this.fireCathedralToll();
        break;
      case "COMPRESSION_MARCH":
        this.fireCompressionMarch();
        break;
      case "SATELLITE_TAX":
        this.fireSatelliteTax();
        break;
      case "POGO_TAX":
        this.firePogoTax();
        break;
      case "SICKNESS_LEAN":
        this.fireSicknessLean();
        break;
      case "WEIGHT_TRANSFER":
        this.fireWeightTransfer();
        break;
    }
  }

  public update(dt: number): void {
    const player = this.owner.world.player;

    if (!this.committed) {
      this.windupTimer -= dt;
      if (this.isHovering) {
        this.updateHover(dt);
      } else {
        // Slow forward creep during the wind-up keeps the boss feeling alive without moving the threat.
        this.owner.velocity.x *= 0.85;
      }
      if (this.windupTimer <= 0) {
        this.committed = true;
        setVec(this.owner.visualScale, 0.86, 1.16);
        setVec(this.owner.targetVisualScale, 1.0, 1.0);
        // Commit punch: the core flashes white for two frames and a white -> red ring bursts out (radial
        // launches carry the same punch in their launch shockwave, so they do not stack a second ring).
        if (!this.commitHasLaunchRing()) {
          this.owner.world.events.publishFx("commit", this.owner.position.x, this.owner.position.y, 0, BOSS_SHARD, 1);
        }
        if (player && !player.isDead) this.executeImmediateFire();
      }
      return;
    }

    this.durationTimer -= dt;
    if (this.isHovering) {
      if (this.hoverStage !== "return" && this.durationTimer <= HOVER_RETURN) this.startHoverReturn();
      this.updateHover(dt);
      // Stay in the attack until the boss is back on its feet.
      if (this.durationTimer <= 0 && this.isHovering) return;
    }
    if (!player || player.isDead) return;

    if (this.volleyCount > 0) {
      this.volleyTimer -= dt;
      if (this.volleyTimer <= 0) {
        this.executeVolleyStep();
        this.volleyCount--;
        this.volleyTimer = this.getVolleyInterval();
      }
    }

    if (this.durationTimer <= 0) {
      let cooldown = 0.9;
      if (this.attackType === "VOLLEY" || this.attackType === "LOCKSTEP_VOLLEY") cooldown = 1.3;
      else if (["OMNI_BURST", "APHELION_RING", "GAP_RING", "CATHEDRAL_TOLL"].includes(this.attackType)) cooldown = 1.8;

      this.owner.cooldownState.setDuration(cooldown);
      this.owner.stateMachine.changeState(this.owner.cooldownState);
    }
  }

  /** Radial patterns whose launch shockwave (fired on the commit tick) is already the commit punch. */
  private commitHasLaunchRing(): boolean {
    const t = this.attackType;
    return t === "OMNI_BURST" || t === "APHELION_RING" || (t === "GAP_RING" && this.owner.currentPhase < 3);
  }

  private getVolleyInterval(): number {
    const phase = this.owner.currentPhase;
    switch (this.attackType) {
      case "VOLLEY":
        return phase === 3 ? 0.08 : 0.12;
      case "LOCKSTEP_VOLLEY":
        return 0.25;
      case "GATE_DROP":
        return 0.3;
      case "NEEDLE_RAIN":
        return 0.14;
      case "FALLING_NAVE":
        return 0.35;
      default:
        return 0.15;
    }
  }

  /** Warn a column, then run `spawn` when the warning commits. */
  private columnStrike(x: number, width: number, spawn: () => void) {
    const boss = this.owner;
    boss.world.telegraphs.warn({ kind: "column", x, width }, 0.42, () => {
      if (boss.isDead) return;
      // Every strike is a commit: the core punches, and the column's emitter at the ceiling bursts.
      boss.world.events.publishFx("commit", boss.position.x, boss.position.y, 0, BOSS_SHARD, 0.75);
      boss.world.events.publishFx("commit", x, 62, Math.PI / 2, BOSS_SHARD, 0.55);
      spawn();
    });
  }

  private executeVolleyStep() {
    const player = this.owner.world.player;
    if (!player || player.isDead) return;

    const phase = this.owner.currentPhase;
    const world = this.owner.world;

    if (this.attackType === "VOLLEY") {
      this.owner.fireSingleShotAtPlayer();
    } else if (this.attackType === "LOCKSTEP_VOLLEY") {
      const laneCount = 5;
      const stepWidth = 140;
      const originX = 220;
      const activeLane = (this.volleyCount + phase) % laneCount;
      const targetX = originX + activeLane * stepWidth;

      this.columnStrike(targetX, 44, () => {
        world.spawnProjectile(targetX, 80, 0, 1, "boss", 1, 520, 3.0, "hsl(4, 88%, 54%)", "segmented-spine");
        world.audio.playSelectTick();
      });
    } else if (this.attackType === "GATE_DROP") {
      const targetX = Math.max(80, Math.min(920, player.position.x + (TrigLUT.randomGameplay() * 120 - 60)));
      this.columnStrike(targetX, 52, () => {
        world.events.publishSpark(targetX, 60, Math.PI / 2, "hsl(4, 100%, 72%)", false, 8, "line");
        // Prison bars slam down the full column at once — only after the warning has been shown.
        for (let yOffset = 80; yOffset < 900; yOffset += 96) {
          const bar = world.spawnProjectile(targetX, yOffset, 0, 1, "boss", 1, 500, 1.6, "hsl(4, 88%, 54%)", "needle");
          // Born in open air mid-column: streak from the first frame (the bar is already falling).
          bar.trailCredit = 84;
        }
        world.audio.playErrorTick();
      });
    } else if (this.attackType === "NEEDLE_RAIN") {
      const offset = (this.volleyCount * 140) % 600;
      const targetX = 200 + offset;
      this.columnStrike(targetX, 30, () => {
        world.spawnProjectile(targetX, 80, 0, 1, "boss", 1, 640, 2.5, "hsl(356, 94%, 62%)", "needle");
      });
    } else if (this.attackType === "FALLING_NAVE") {
      const targetX = Math.max(80, Math.min(920, player.position.x));
      this.columnStrike(targetX, 56, () => {
        world.events.publishSpark(targetX, 40, Math.PI / 2, "hsl(15, 82%, 48%)", true, 16);
        const proj = world.spawnProjectile(targetX, 40, 0, 1, "boss", 2, 380, 3.0, "hsl(15, 82%, 48%)", "heavy-block");
        proj.size = { width: 40, height: 40 };
      });
    }
  }

  private omniCount(): number {
    const phase = this.owner.currentPhase;
    return phase === 1 ? 12 : phase === 2 ? 18 : 24;
  }

  /** Phase 3 GAP_RING's wind-up lanes are exactly the lead ring's blades. */
  private gapRingCount(): number {
    return this.owner.currentPhase === 3 ? P3_RING_COUNT : 18;
  }

  private gapRingGap(): number {
    return this.owner.currentPhase === 3 ? GAP_P3 : 0.22;
  }

  private fanSpec(): { count: number; spread: number } {
    const phase = this.owner.currentPhase;
    return { count: phase === 2 ? 7 : 12, spread: (phase === 2 ? 55 : 80) * (Math.PI / 180) };
  }

  private fireOmniBurst() {
    const projectileCount = this.omniCount();
    const angleStep = (Math.PI * 2) / projectileCount;
    // Rotation was randomised at wind-up (so safe lanes differ every time) and the telegraph showed it.
    const rotation = this.lockedRotation;

    for (let i = 0; i < projectileCount; i++) {
      const angle = i * angleStep + rotation;
      const dirX = TrigLUT.cos(angle);
      const dirY = TrigLUT.sin(angle);

      this.spawnRadial(dirX, dirY, 280, 4.0, BOSS_SHARD);
    }
    this.launchShockwave(1.0);
  }

  /** Launch punch for radial patterns: a white-hot flash and a ring that rides out with the shards. */
  private launchShockwave(scale: number) {
    const boss = this.owner;
    boss.world.events.publishFx("shockwave", this.originX, this.originY, 0, BOSS_SHARD, scale);
  }

  /**
   * Spawn one shard of a radial pattern at the launch radius around the launch origin. Shards that
   * would hit the floor or a wall within a couple of frames are skipped: they could never threaten
   * anyone and only burst into noise at the boss's feet.
   */
  private spawnRadial(
    dirX: number,
    dirY: number,
    speed: number,
    life: number,
    color: string,
    kind = "needle",
    ox = this.originX,
    oy = this.originY
  ): IProjectile | null {
    const boss = this.owner;
    const launch = this.ringLaunch();
    const x = ox + dirX * launch;
    const y = oy + dirY * launch;
    const solids = boss.world.physicsWorld.solids;
    const pw = boss.world.physicsWorld;
    if (pw.isOverlapping(x + dirX * 10, y + dirY * 10, 10, 10, solids)) return null;
    if (pw.isOverlapping(x + dirX * 34, y + dirY * 34, 10, 10, solids)) return null;
    return boss.world.spawnProjectile(x, y, dirX, dirY, "boss", 1, speed, life, color, kind);
  }

  private fireFanBurst() {
    const centerAngle = this.lockedAngle;
    const { count, spread: totalSpread } = this.fanSpec();
    const startAngle = centerAngle - totalSpread / 2;
    const step = totalSpread / (count - 1);

    for (let i = 0; i < count; i++) {
      const angle = startAngle + i * step;
      const dirX = TrigLUT.cos(angle);
      const dirY = TrigLUT.sin(angle);

      this.owner.world.spawnProjectile(
        this.owner.position.x + dirX * 40,
        this.owner.position.y + dirY * 40,
        dirX, dirY, "boss", 1, 300, 5.0, BOSS_SHARD, "needle"
      );
    }
  }

  private firePredictiveShot() {
    const player = this.owner.world.player;
    if (!player) return;

    const leadTime = 0.35;
    const predX = player.position.x + player.velocity.x * leadTime;
    const predY = player.position.y + player.velocity.y * leadTime;

    const dx = predX - this.owner.position.x;
    const dy = predY - this.owner.position.y;
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (mag === 0) return;

    const dirX = dx / mag;
    const dirY = dy / mag;

    const proj = this.owner.world.spawnProjectile(
      this.owner.position.x + dirX * 45,
      this.owner.position.y + dirY * 45,
      dirX, dirY, "boss", 2, 450, 6.0, undefined, "needle"
    );
    proj.size = { width: 16, height: 16 };
  }

  /**
   * A ring with the locked gap cut out. `arc` > 0 launches tangential blades instead of needles: each
   * covers that share of its slot, so neighbours join into one continuous ring (seams included) that
   * reads as a wave front closing in rather than a starburst of radial spokes.
   */
  private fireRingWithGap(
    projCount: number,
    gapWidth: number,
    speed: number,
    life: number,
    color: string,
    offset: number,
    ox = this.originX,
    oy = this.originY,
    arc = 0,
    gapA = this.lockedAngle
  ) {
    const angleStep = (Math.PI * 2) / projCount;
    const launch = this.ringLaunch();
    for (let i = 0; i < projCount; i++) {
      const angle = offset + i * angleStep;
      let diff = Math.abs(angle - gapA) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < gapWidth) continue;
      const proj = this.spawnRadial(Math.cos(angle), Math.sin(angle), speed, life, color, arc > 0 ? "arc" : "needle", ox, oy);
      if (proj && arc > 0) {
        proj.arcSpan = angleStep * arc;
        proj.arcR0 = launch;
      }
    }
  }

  /**
   * GAP_RING escalates with the phase. Phases 1-2: one 18-blade ring. Phase 3 (the climax) is a
   * sequenced set piece launched from the hover anchor (see the P3_* constants): the commit opens the
   * counter-rotating spiral; the lead ring follows from its own telegraph (beginWindup).
   */
  private fireGapRing() {
    const boss = this.owner;
    if (boss.currentPhase < 3) {
      this.fireRingWithGap(18, 0.22, 280, 4.0, BOSS_SHARD, 0, this.originX, this.originY, 0.7);
      this.bracketRingGap(18, 0.22, 280, 0, 0.7, this.originX, this.originY, this.lockedAngle);
      this.launchShockwave(1.1);
      return;
    }
    const ox = this.originX;
    const oy = this.originY;
    const gapA = this.lockedAngle;
    const tg = boss.world.telegraphs;
    boss.world.events.publish("CAMERA_SHAKE", { amplitude: 7, duration: 0.18 });

    // Every volley's angles are fixed (and filtered against the corridor) right here, at scheduling
    // time: nothing that could enter the corridor is ever queued.
    for (let v = 0; v < P3_SPIRAL_VOLLEYS; v++) {
      const t = v * P3_SPIRAL_INTERVAL;
      const angles = new Float32Array(P3_SPIRAL_ARMS);
      let count = 0;
      for (let arm = 0; arm < P3_SPIRAL_ARMS; arm++) {
        const rel = this.spiralArmAngle(arm, v);
        if (!this.spiralClear(rel)) continue;
        angles[count++] = gapA + rel;
      }
      if (count === 0) continue;
      const fire = () => {
        if (boss.isDead) return;
        for (let k = 0; k < count; k++) {
          const a = angles[k];
          this.spawnRadial(Math.cos(a), Math.sin(a), P3_SPIRAL_SPEED, 3.0, BOSS_SHARD, "orb", ox, oy);
        }
      };
      if (v === 0) fire();
      else tg.schedule(t, fire);
    }
  }

  /** Angle (relative to the corridor axis) of spiral arm `arm` on volley `v`. */
  private spiralArmAngle(arm: number, v: number): number {
    return P3_ARM_START[arm] + P3_ARM_DIR[arm] * P3_SPIRAL_SPIN * v * P3_SPIRAL_INTERVAL;
  }

  /** True when a spiral shot at `rel` (relative to the corridor axis) stays clear of the corridor. */
  private spiralClear(rel: number): boolean {
    let d = Math.abs(rel) % TAU;
    if (d > Math.PI) d = TAU - d;
    return d >= P3_SPIRAL_CLEAR;
  }

  /** The climax's lead ring (fired by its telegraph, P3_RING_DELAY after the commit). */
  private fireLeadRing(ox: number, oy: number, gapA: number) {
    const boss = this.owner;
    const n = P3_RING_COUNT;
    const step = TAU / n;
    // Half-step offset: no blade sits dead on the vertical.
    this.fireRingWithGap(n, GAP_P3, P3_RING_SPEED, 4.0, BOSS_SHARD, step / 2, ox, oy, P3_RING_ARC, gapA);
    this.bracketRingGap(n, GAP_P3, P3_RING_SPEED, step / 2, P3_RING_ARC, ox, oy, gapA);
    boss.world.events.publishFx("shockwave", ox, oy, 0, BOSS_SHARD, 1.0);
    boss.world.events.publish("CAMERA_SHAKE", { amplitude: 9, duration: 0.2 });
    boss.world.audio.playBossTelegraph();
  }

  /**
   * Bright yellow bracket caps on the blade ends flanking a fired ring's gap, riding the wave front until
   * it reaches the player (the ring's moment of truth), then gone. The caps hug the actual inner ends
   * of the first blades either side of the corridor (blade centres are quantised to the ring step).
   */
  private bracketRingGap(count: number, gapWidth: number, speed: number, offset: number, arc: number, ox: number, oy: number, gapA: number) {
    const boss = this.owner;
    const step = TAU / count;
    const halfSpan = (step * arc) / 2;
    let lo = Math.PI;
    let hi = Math.PI;
    for (let i = 0; i < count; i++) {
      let d = (offset + i * step - gapA) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      if (Math.abs(d) < gapWidth) continue;
      if (d > 0) hi = Math.min(hi, d - halfSpan);
      else lo = Math.min(lo, -d - halfSpan);
    }
    const launch = this.ringLaunch();
    const player = boss.world.player;
    let duration = 0.6;
    if (player) {
      const dist = Math.hypot(player.position.x - ox, player.position.y - oy);
      duration = clamp((dist - launch) / speed + 0.08, 0.35, 1.4);
    }
    boss.world.telegraphs.warn(
      { kind: "gapBracket", x: ox, y: oy, r0: launch, speed, from: gapA - lo + 0.02, to: gapA + hi - 0.02 },
      duration
    );
  }

  private lungeAlongLockedAim(speedScale: number, verticalScale: number) {
    const dx = this.lockedX - this.owner.position.x;
    const dy = this.lockedY - this.owner.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= 0) return null;
    const dirX = dx / dist;
    const dirY = dy / dist;
    this.owner.velocity.x = dirX * this.owner.lungeSpeed * speedScale;
    this.owner.velocity.y = dirY * this.owner.lungeSpeed * verticalScale;
    this.owner.physics.isGrounded = false;
    return { dirX, dirY };
  }

  private firePerihelionDive() {
    if (this.lungeAlongLockedAim(0.95, 0.5)) {
      this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 10, duration: 0.2 });
      this.owner.world.audio.playBossLunge();
    }
  }

  private fireDashThread() {
    const dir = this.lungeAlongLockedAim(1.1, 0.45);
    if (dir) {
      this.owner.world.events.publishSpark(
        this.owner.position.x, this.owner.position.y,
        Math.atan2(dir.dirY, dir.dirX), "hsl(356, 94%, 62%)", false, 20, "line"
      );
      this.owner.world.audio.playBossLunge();
    }
  }

  private fireBellyTide() {
    this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 12, duration: 0.3 });
    this.owner.applyScaleImpulse(-0.3, 0.3);

    for (const dir of [-1, 1]) {
      this.owner.world.spawnProjectile(
        this.owner.position.x + dir * 40,
        this.owner.position.y + 12,
        dir, 0, "boss", 1, 300, 3.0, BOSS_CRIMSON, "swirl"
      );
    }
    this.owner.world.audio.playBossSwipe();
  }

  private fireBlisterSpawn() {
    const spawnX = this.lockedX;
    const mId = `cyst-spawn-${this.owner.attackTurn}-${Math.floor(TrigLUT.randomGameplay() * 1e6)}`;

    const type = TrigLUT.randomGameplay() < 0.5 ? "CLAMPJAW" : "PIT_LANCER";
    const cyst = MinionFactory.createMinion(type, mId, { x: spawnX, y: this.owner.position.y }, this.owner.world);
    this.owner.world.minions.push(cyst);

    this.owner.world.events.publishBlast(spawnX, this.owner.position.y, BOSS_CRIMSON);
  }

  private fireCompressionMarch() {
    this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 6, duration: 0.3 });
    this.owner.velocity.x = this.owner.facingDirection * 150;
    for (let y = 300; y <= 800; y += 150) {
      this.owner.world.spawnProjectile(40, y, 1, 0, "boss", 1, 350, 2.5, "hsl(4, 88%, 54%)", "needle");
      this.owner.world.spawnProjectile(960, y, -1, 0, "boss", 1, 350, 2.5, "hsl(4, 88%, 54%)", "needle");
    }
    this.owner.world.audio.playBossSwipe();
  }

  private fireSatelliteTax() {
    this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 4, duration: 0.2 });
    const projectileCount = 6;
    const angleStep = (Math.PI * 2) / projectileCount;
    for (let i = 0; i < projectileCount; i++) {
      const angle = i * angleStep;
      const dirX = TrigLUT.cos(angle);
      const dirY = TrigLUT.sin(angle);
      this.owner.world.spawnProjectile(
        this.owner.position.x + dirX * 50,
        this.owner.position.y + dirY * 50,
        dirX, dirY, "boss", 1, 320, 4.0, "hsl(338, 76%, 55%)", "homing"
      );
    }
    this.owner.world.audio.playBossTelegraph();
  }

  /** Targets the active stage's pogo post (previously read a non-existent stage index and would crash). */
  private getPogoTaxX(): number {
    const posts = this.owner.world.pogoPostRects;
    if (posts.length === 0) return UNITS.WORLD_HALF_SIZE;
    const player = this.owner.world.player;
    // Tax the post nearest the player.
    let best = posts[0];
    if (player) {
      let bestDist = Infinity;
      for (const p of posts) {
        const d = Math.abs(p.x + p.width / 2 - player.position.x);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
    }
    return best.x + best.width / 2;
  }

  private firePogoTax() {
    const pogoX = this.getPogoTaxX();
    this.owner.world.events.publishSpark(pogoX, 80, Math.PI / 2, "hsl(356, 94%, 62%)", true, 12);
    for (let i = -2; i <= 2; i++) {
      this.owner.world.spawnProjectile(pogoX + i * 30, 80, 0, 1, "boss", 1, 600, 2.5, "hsl(356, 94%, 62%)", "needle");
    }
    this.owner.world.audio.playErrorTick();
  }

  private fireSicknessLean() {
    this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 10, duration: 0.45 });
    useGameplayStore.getState().triggerGlitch(250);
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      this.owner.world.spawnProjectile(
        this.owner.position.x, this.owner.position.y,
        TrigLUT.cos(angle), TrigLUT.sin(angle),
        "boss", 1, 260, 3.0, BOSS_CRIMSON, "swirl"
      );
    }
    this.owner.world.audio.playBossPhaseShift();
  }

  private fireWeightTransfer() {
    this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 12, duration: 0.4 });
    this.owner.velocity.y = -650;
    this.owner.physics.isGrounded = false;
    // The slam resolves on the tick the boss actually lands (see Boss.update), not on a wall-clock timer.
    this.owner.armWeightTransferSlam();
    this.owner.world.audio.playBossSwipe();
  }

  private fireCathedralToll() {
    const boss = this.owner;
    boss.world.events.publish("CAMERA_SHAKE", { amplitude: 15, duration: 0.4 });
    const tolls = boss.currentPhase === 3 ? 3 : 2;
    for (let i = 0; i < tolls; i++) {
      boss.world.telegraphs.schedule(i * 0.25, () => {
        if (boss.isDead) return;
        boss.world.events.publishBlast(boss.position.x, boss.position.y, "hsl(15, 82%, 48%)");
        boss.fireSingleShotAtPlayer();
      });
    }
  }

  public exit(): void {
    this.committed = true;
    // Interrupted mid-air (phase break, death, retry): hand the body back to normal physics.
    this.endHover(false);
  }
}

export class BossTelegraphState extends BossState {
  public readonly stateName = "TELEGRAPH";
  private duration: number = 0.8;
  private lockedDir: number = 1;

  public enter(): void {
    this.owner.velocity.x = 0;
    this.duration = this.owner.currentPhase === 3 ? 0.38 : 0.55;
    setVec(this.owner.visualScale, 1.25, 0.75);
    setVec(this.owner.targetVisualScale, 1.15, 0.85);
    this.owner.world.events.publish("BOSS_TELEGRAPH", undefined);

    const player = this.owner.world.player;
    const dir = player ? Math.sign(player.position.x - this.owner.position.x) || this.owner.facingDirection : this.owner.facingDirection;
    this.lockedDir = dir;
    const y = this.owner.position.y;
    this.owner.world.telegraphs.warn(
      { kind: "line", x1: this.owner.position.x, y1: y, x2: this.owner.position.x + dir * 380, y2: y, width: 40 },
      this.duration
    );
  }

  public update(dt: number): void {
    this.duration -= dt;
    if (this.duration <= 0) {
      this.owner.stateMachine.changeState(this.owner.lungeState);
    }
  }

  public exit(): void {
    // Lunge exactly where the telegraph pointed; re-aiming at exit made the warning lie.
    this.owner.facingDirection = this.lockedDir;
  }
}


export class BossLungeState extends BossState {
  public readonly stateName = "LUNGE";
  private duration: number = 0.5;

  public enter(): void {
    this.duration = 0.5;
    setVec(this.owner.visualScale, 1.35, 0.65);
    setVec(this.owner.targetVisualScale, 1.2, 0.8);
    this.owner.world.events.publish("BOSS_LUNGED", undefined);
    this.owner.world.events.publishFx("commit", this.owner.position.x, this.owner.position.y, 0, BOSS_SHARD, 0.8);
  }

  public update(dt: number): void {
    this.duration -= dt;
    const targetSpeed = this.owner.facingDirection * this.owner.lungeSpeed;
    this.owner.velocity.x += (targetSpeed - this.owner.velocity.x) * UNITS.BOSS_ACCEL * dt;

    const physics = this.owner.getComponent(PhysicsComponent);
    const hitWall = physics ? physics.isOnWallLeft || physics.isOnWallRight : false;

    if (this.duration <= 0 || hitWall) {
      this.owner.stateMachine.changeState(this.owner.cooldownState);
    }
  }

  public exit(): void {
    const physics = this.owner.getComponent(PhysicsComponent);
    const hitWall = physics ? physics.isOnWallLeft || physics.isOnWallRight : false;

    if (hitWall && physics) {
      this.owner.velocity.x = -this.owner.facingDirection * UNITS.BOSS_WALL_REBOUND_VELOCITY;
      setVec(this.owner.visualScale, 0.7, 1.3);
      setVec(this.owner.targetVisualScale, 1.0, 1.0);
      this.owner.rotationVelocity = -this.owner.facingDirection * 28;

      const impactSide = physics.isOnWallLeft ? -1 : 1;
      const wallX = this.owner.position.x + impactSide * (this.owner.size.width / 2);
      this.owner.world.events.publishSpark(wallX, this.owner.position.y, impactSide > 0 ? Math.PI : 0, "hsl(350, 80%, 60%)", true, 15);
      this.owner.world.events.publish("CAMERA_SHAKE", { amplitude: 16, duration: 0.3 });
    } else {
      this.owner.velocity.x = 0;
      setVec(this.owner.visualScale, 0.8, 1.2);
      setVec(this.owner.targetVisualScale, 1.0, 1.0);
      this.owner.rotationVelocity = -this.owner.facingDirection * 15;
    }
  }
}

export class BossDeadState extends BossState {
  public readonly stateName = "DEAD";
  public enter(): void {
    this.owner.cooldownState.setLandingTarget(null);
    this.owner.velocity.x = 0;
    this.owner.velocity.y = 0;
  }

  public update(_dt: number): void {}
  public exit(): void {}
}
