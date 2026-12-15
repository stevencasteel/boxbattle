import { BaseEntity } from "./BaseEntity";
import { PhysicsComponent } from "@/entities/components/PhysicsComponent";
import { HealthComponent } from "@/entities/components/HealthComponent";
import { IWorld, EntityStatus } from "@/core/Interfaces";
import { StateMachine } from "@/core/StateMachine";
import { IState } from "@/core/StateMachine";
import { HazardSystem } from "@/core/systems/HazardSystem";
import { setVec, zeroVec } from "@/core/VecUtils";
import { TrigLUT } from "@/core/TrigLUT";
import { VisualProfile } from "@/core/visuals/ShapeRenderer";
import type { Boss } from "./Boss";

/** Scratch keep-out disc (no allocation per tick). */
const keepOut = { x: 0, y: 0, r: 0, vx: 0, vy: 0 };
/** Soft band outside the keep-out disc where inward motion is progressively cancelled (px). */
const KEEP_OUT_SOFT = 36;
/**
 * Minion discipline: while the boss is winding up, any boss telegraph is live, or hostile shots are
 * within this radius of the player, minions hold their aimed wind-ups (the boss's safe answer — a ring
 * gap, a lane — stays free of minion warnings).
 */
const PRESSURE_RADIUS = 250;

export type MinionType =
  | "TURRET"
  | "LANCER"
  | "FLYER"
  | "SHIELDER"
  | "PIT_LANCER"
  | "COMPASS_WASP"
  | "CLAMPJAW"
  | "HYMN_NAIL"
  | "BLISTER_OX"
  | "BELL_HAMMER"
  | "SHARD_CHOIR";

export abstract class BaseMinion extends BaseEntity {
  private unsubHurt!: () => void;
  private cachedType: MinionType | null = null;
  public get minionType(): MinionType {
    if (this.cachedType === null) this.cachedType = this.id.split("-")[1] as MinionType;
    return this.cachedType;
  }
  public getExtendedHitbox?(): {x: number, y: number, width: number, height: number} | null;

  public get status(): EntityStatus {
    if (this.isDead) return EntityStatus.DEAD;
    if (this.isDying) return EntityStatus.DYING;
    if (this.isSpawning) return EntityStatus.SPAWNING;
    return EntityStatus.ACTIVE;
  }

  public health!: HealthComponent;
  declare public physics: PhysicsComponent;
  public stateMachine: StateMachine;

  public patrolSpeed: number = 100;
  public stateTimer: number = 0;
  public recoilTimer: number = 0;

  public pointA: { x: number; y: number } = { x: 0, y: 0 };
  public pointB: { x: number; y: number } = { x: 0, y: 0 };
  public flyerTarget: "A" | "B" = "B";

  public shootTimer: number = 0;
  public attackState: "PATROL" | "TELEGRAPH" | "ATTACK" | "COOLDOWN" = "PATROL";
  public volleyCount: number = 0;
  public volleyTimer: number = 0;

  public isSpawning: boolean = true;
  public spawnTimer: number = 1.2;
  public isDying: boolean = false;
  public dissolveTimer: number = 0.5;
  protected exhaustTimer: number = 0;

  protected bodyColorValue: string = "hsl(204, 58%, 44%)";
  /** Minion-logic cyan (never player green, never telegraph yellow). */
  protected cageColorValue: string = "hsla(188,100%,66%,";
  protected dissolveColorValue: string = "hsl(188, 90%, 62%)";
  /** Rounds fired by this minion: bright minion-logic cyan unless a type overrides it. */
  protected get projectileColor(): string { return "hsl(190, 100%, 62%)"; }
  protected canFallIntoHazards: boolean = true;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, world);
    this.position = { ...startPos };
    this.previousPosition = { ...startPos };

    setVec(this.visualScale, 0.1, 0.1);
    setVec(this.targetVisualScale, 1.0, 1.0);
    setVec(this.scaleVelocity, 15.0, 15.0);

    this.physics = this.addComponent(PhysicsComponent, new PhysicsComponent());
    this.stateMachine = new StateMachine();

    this.world.events.publish("MINION_SPAWNING", undefined);

    this.unsubHurt = this.world.events.subscribe("MINION_HURT", ({ id, sourceX, sourceY, intensity }) => {
      if (id === this.id) {
        this.handleHurtReaction(sourceX, sourceY, intensity);
      }
    });
  }

  protected initState(state: IState) {
    this.stateMachine.changeState(state);
  }

  public abstract get minionColor(): string;
  public abstract getVisualProfile(): VisualProfile;

  public startDeathSequence() {
    this.world.events.publish("MINION_DISSOLVING", undefined);
    this.isDying = true;
    this.dissolveTimer = 0.5;
    zeroVec(this.velocity);

    this.world.events.publishSpark(this.position.x, this.position.y, 0, this.dissolveColorValue, true, 24);
    this.world.events.publishBlast(this.position.x, this.position.y, this.dissolveColorValue);
  }

  public update(dt: number) {
    if (this.isDead) return;

    if (this.isSpawning) {
      this.spawnTimer -= dt;
      zeroVec(this.velocity);

      // Minion-logic energy streaks converging into the cage (sparse: the cage itself carries the read).
      if (TrigLUT.random() < 0.3) {
        const angle = TrigLUT.random() * Math.PI * 2;
        const dist = 44 + TrigLUT.random() * 30;
        this.world.events.publishSpark(
          this.position.x + TrigLUT.cos(angle) * dist,
          this.position.y + TrigLUT.sin(angle) * dist,
          angle + Math.PI,
          this.dissolveColorValue,
          false,
          1,
          "line"
        );
      }

      if (this.spawnTimer <= 0) {
        this.isSpawning = false;
      }
      super.update(dt);
      return;
    }

    if (this.isDying) {
      this.dissolveTimer -= dt;
      zeroVec(this.velocity);

      if (TrigLUT.random() < 0.6) {
        this.world.events.publishSpark(
          this.position.x + (TrigLUT.random() * this.size.width - this.size.width / 2),
          this.position.y + (TrigLUT.random() * this.size.height - this.size.height / 2),
          -Math.PI / 2 + (TrigLUT.random() * 0.4 - 0.2),
          this.dissolveColorValue
        );
      }

      if (this.dissolveTimer <= 0) {
        this.isDead = true;
      }
      super.update(dt);
      return;
    }

    this.stateTimer -= dt;
    this.shootTimer -= dt;

    if (this.recoilTimer > 0) {
      this.recoilTimer -= dt;
      const friction = 2.5;
      this.velocity.x += (0 - this.velocity.x) * friction * dt;
    } else {
      this.stateMachine.update(dt);
    }

    if (this.attackState === "TELEGRAPH" && !this.isDying) {
      this.targetRotation = 0;
      this.rotation = TrigLUT.sin(performance.now() * 0.055) * 0.25;
      this.rotationVelocity = 0;
    } else {
      this.updateNonTelegraphRotation();
    }

    this.applyBossExclusion();

    this.exhaustTimer -= dt;
    if (this.exhaustTimer <= 0) {
      this.updateExhaust();
    }

    this.checkHazardContact();

    super.update(dt);
  }

  /**
   * Hard keep-out around the boss's drawn form (form radius + ~120px): minions never pile onto the boss,
   * its halo or its bullet origins. Flyers lose any inward motion as they near the disc (they slide
   * around it, keeping their tangential drift) and are pushed out if inside; walkers turn and walk away.
   * Runs after the AI has chosen its velocity and before physics integrates it.
   */
  protected applyBossExclusion(): boolean {
    if (!this.getBossKeepOut(keepOut)) return false;
    const dx = this.position.x - keepOut.x;
    const dy = this.position.y - keepOut.y;
    const r = keepOut.r + Math.max(this.size.width, this.size.height) * 0.5;
    const outer = r + KEEP_OUT_SOFT;
    const d2 = dx * dx + dy * dy;
    if (d2 >= outer * outer) return false;
    const d = Math.sqrt(d2);
    let nx = d > 0.5 ? dx / d : this.position.x <= keepOut.x ? -1 : 1;
    const ny = d > 0.5 ? dy / d : 0;

    if (this.physics.gravity === 0) {
      const vn = this.velocity.x * nx + this.velocity.y * ny;
      if (d >= r) {
        // Soft band: cancel inward motion progressively (fully at the disc's edge).
        if (vn < 0) {
          const k = 1 - (d - r) / KEEP_OUT_SOFT;
          this.velocity.x -= vn * k * nx;
          this.velocity.y -= vn * k * ny;
        }
        return true;
      }
      // Inside: shove out, harder the deeper it is (tangential drift kept so it orbits away). A boss
      // charging at the minion sweeps it aside at the boss's own approach speed.
      const push = 110 + 420 * (1 - d / r) + Math.min(1400, Math.max(0, keepOut.vx * nx + keepOut.vy * ny));
      if (vn < push) {
        this.velocity.x += (push - vn) * nx;
        this.velocity.y += (push - vn) * ny;
      }
      return true;
    }

    // Walkers: only a disc that actually overlaps their footing level matters.
    if (d >= r) return false;
    if (Math.abs(nx) < 0.2) nx = this.facingDirection >= 0 ? -1 : 1;
    const away = nx >= 0 ? 1 : -1;
    this.facingDirection = away;
    const speed = Math.max(this.patrolSpeed, 90 + 260 * (1 - d / r), Math.min(900, keepOut.vx * away));
    if (this.velocity.x * away < speed) this.velocity.x = away * speed;
    return true;
  }

  /**
   * True while the boss owns the moment around the player: a boss wind-up is charging, a boss telegraph
   * is on screen, or a hostile shot is within PRESSURE_RADIUS of the player. Aimed minion wind-ups wait
   * (or abort) until it clears, so their yellow never lands inside the boss's safe gap.
   */
  public isBossPressureOnPlayer(): boolean {
    const world = this.world;
    const boss = world.boss as unknown as Boss | null;
    if (boss && !boss.isDead && boss.isWindingUpVisual) return true;
    const warnings = world.telegraphs ? world.telegraphs.getActive() : null;
    if (warnings) {
      for (let i = 0; i < warnings.length; i++) if (warnings[i].shape) return true;
    }
    const player = world.player;
    if (!player || player.isDead) return false;
    const px = player.position.x;
    const py = player.position.y;
    const r2 = PRESSURE_RADIUS * PRESSURE_RADIUS;
    const shots = world.getProjectiles();
    for (let i = 0; i < shots.length; i++) {
      const p = shots[i];
      if (!p.isActive || p.ownerId !== "boss") continue;
      const dx = p.position.x - px;
      const dy = p.position.y - py;
      if (dx * dx + dy * dy < r2) return true;
    }
    return false;
  }

  /** The boss's keep-out disc and the boss's velocity (false when there is no live boss). */
  protected getBossKeepOut(out: { x: number; y: number; r: number; vx: number; vy: number }): boolean {
    const boss = this.world.boss as unknown as Boss | null;
    if (!boss || boss.isDead || typeof boss.getMinionExclusion !== "function") return false;
    boss.getMinionExclusion(out);
    out.vx = boss.velocity.x;
    out.vy = boss.velocity.y;
    return true;
  }

  /** True when (x, y) lies inside the boss keep-out disc grown by `margin` px. */
  protected isInBossKeepOut(x: number, y: number, margin = 0): boolean {
    if (!this.getBossKeepOut(keepOut)) return false;
    const dx = x - keepOut.x;
    const dy = y - keepOut.y;
    const r = keepOut.r + margin;
    return dx * dx + dy * dy < r * r;
  }

  /** Pushes a point (e.g. a patrol anchor) out of the keep-out disc grown by `margin` px. */
  protected projectOutOfBossKeepOut(p: { x: number; y: number }, margin = 0): void {
    if (!this.getBossKeepOut(keepOut)) return;
    const dx = p.x - keepOut.x;
    const dy = p.y - keepOut.y;
    const r = keepOut.r + margin;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return;
    const d = Math.sqrt(d2);
    // Straight above/below the centre: slide out sideways toward the arena's middle.
    const nx = d > 0.5 ? dx / d : keepOut.x > 500 ? -1 : 1;
    const ny = d > 0.5 ? dy / d : 0;
    p.x = keepOut.x + nx * r;
    p.y = keepOut.y + ny * r;
  }

  protected updateNonTelegraphRotation(): void {
    this.targetRotation = Math.sign(this.velocity.x) * 0.12;
    if (this.attackState === "PATROL" && !this.isDying && !this.isSpawning) {
      this.targetRotation += TrigLUT.sin(performance.now() * 0.008 + this.position.x) * 0.04;
    }
  }

  protected abstract updateExhaust(): void;

  protected emitExhaustSpark(angle: number, color: string, count: number = 1) {
    this.exhaustTimer = 0.08;
    this.world.events.publishSpark(
      this.position.x,
      this.position.y + this.size.height / 2,
      angle,
      color,
      false,
      count
    );
  }

  public fireSingleShotAtPlayer(player: { position: { x: number; y: number } }) {
    const dx = player.position.x - this.position.x;
    const dy = player.position.y - this.position.y;
    const mag = TrigLUT.fastSqrt(dx * dx + dy * dy);
    if (mag === 0) return;

    const dirX = dx / mag;
    const dirY = dy / mag;

    this.world.spawnProjectile(
      this.position.x + dirX * 30,
      this.position.y + dirY * 30,
      dirX,
      dirY,
      "boss",
      1,
      400,
      5.0,
      this.projectileColor
    );
  }

  private checkHazardContact() {
    if (this.health.isInvincible() || this.isDead || this.isSpawning || this.isDying) return;

    const hit = HazardSystem.checkContact(this, this.world.physicsWorld);
    if (hit && !this.isDead) {
      if (this.canFallIntoHazards && !this.isDying) {
        this.physics.isGrounded = false;
      }
    }
  }

  public handleHurtReaction(sourceX: number, sourceY: number, intensity: number) {
    if (this.isDead || this.isDying || this.isSpawning) return;

    const dx = this.position.x - sourceX;
    const dy = this.position.y - sourceY;
    const dist = TrigLUT.fastSqrt(dx * dx + dy * dy);
    const dirX = dx !== 0 ? dx / dist : -this.facingDirection;

    this.velocity.x = dirX * 320 * intensity;
    this.velocity.y = Math.min(this.velocity.y, -340 * intensity);
    this.physics.isGrounded = false;

    setVec(this.visualScale, 1.0 - 0.2 * intensity, 1.0 + 0.4 * intensity);
    setVec(this.scaleVelocity, 10.0 * intensity, -20.0 * intensity);

    const rotImpulse = -Math.sign(dirX) * 18.0 * intensity;
    this.applyAngularImpulse(rotImpulse);

    this.recoilTimer = 0.35 * intensity;
  }

  public teardown() {
    if (this.unsubHurt) {
      this.unsubHurt();
    }
    super.teardown();
  }
}
