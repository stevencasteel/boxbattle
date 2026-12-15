import { BaseEntity } from "./BaseEntity";
import { IPoolable } from "@/core/ObjectPool";
import { HealthComponent } from "@/entities/components/HealthComponent";
import { IWorld, Rectangle } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { setVec, zeroVec } from "@/core/VecUtils";
import {
  IProjectileStrategy,
  ProjectileView,
  playerProjectileStrategy,
  bossProjectileStrategy,
  flushHostileProjectiles,
  prewarmProjectileSprites,
} from "./ProjectileStrategy";

// Arena interior bounds: a solid lying entirely inside them is interior cover, which ring blades
// pass through (walls, ceiling, floors and the pit floor all reach these bounds or beyond).
const ARENA_SHELL_L = 40;
const ARENA_SHELL_R = 960;
const ARENA_SHELL_T = 40;
const ARENA_SHELL_B = 960;

export class Projectile extends BaseEntity implements IPoolable, ProjectileView {
  public isActive = false;
  public ownerId: "player" | "boss" = "player";
  public damage = 1;
  public customColor: string | null = null;
  public pierce = 0;
  public kind = "default";
  /** Spawn point (bounds the drawn motion trail). */
  public originX = 0;
  public originY = 0;
  /** Ring blades only (see IProjectile.arcSpan); 0 otherwise. */
  public arcSpan = 0;
  public arcR0 = 0;
  /** See IProjectile.trailCredit. */
  public trailCredit = 0;

  private strategy!: IProjectileStrategy;
  private lifespan = 0;

  private overlapScratch: Rectangle[] = [];
  private hitTargetIds = new Set<string>();

  constructor() {
    super("projectile", null as unknown as IWorld);
    this.size = { width: 12, height: 12 };
    // Build every hostile body sprite and trail once, up front, so the first volley never hitches.
    prewarmProjectileSprites();
  }

  public activate(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    ownerId: "player" | "boss",
    damage: number,
    speed: number,
    lifespan: number,
    world: IWorld,
    customColor?: string,
    kind?: string
  ) {
    setVec(this.position, x, y);
    setVec(this.previousPosition, x, y);
    setVec(this.velocity, dirX * speed, dirY * speed);
    this.originX = x;
    this.originY = y;
    this.arcSpan = 0;
    this.arcR0 = 0;
    this.trailCredit = 0;

    this.ownerId = ownerId;
    this.damage = damage;
    this.lifespan = lifespan;
    this.world = world;
    // Pooled projectiles keep whatever size the previous user assigned; reset it.
    if (this.size.width !== 12 || this.size.height !== 12) this.size = { width: 12, height: 12 };
    this.customColor = customColor || null;
    this.pierce = ownerId === "player" && damage >= 3 ? 1 : 0;
    this.kind = kind || "default";

    this.strategy = ownerId === "player" ? playerProjectileStrategy : bossProjectileStrategy;

    this.isActive = true;
    this.isDead = false;
    this.hitTargetIds.clear();
  }

  public deactivate() {
    this.isActive = false;
    this.isDead = true;
    zeroVec(this.velocity);
    this.hitTargetIds.clear();
  }

  public update(dt: number): boolean {
    // A projectile deactivated by something else (e.g. a clash) must still be handed back to the pool.
    if (!this.isActive) return true;

    this.lifespan -= dt;
    if (this.lifespan <= 0) {
      this.releaseEffects();
      this.isActive = false;
      this.isDead = true;
      return true;
    }

    if (this.kind === "homing" && this.world.player && !this.world.player.isDead) {
      const player = this.world.player;
      const dx = player.position.x - this.position.x;
      const dy = player.position.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 0) {
        const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y);
        const desiredVx = (dx / dist) * speed;
        const desiredVy = (dy / dist) * speed;

        const steerStrength = 3.2 * dt;
        this.velocity.x += (desiredVx - this.velocity.x) * steerStrength;
        this.velocity.y += (desiredVy - this.velocity.y) * steerStrength;

        const newSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y);
        if (newSpeed > 0) {
          this.velocity.x = (this.velocity.x / newSpeed) * speed;
          this.velocity.y = (this.velocity.y / newSpeed) * speed;
        }
      }
    }

    this.strategy.updateSparks(this.world.events, this.position.x, this.position.y, this.velocity.x, this.velocity.y, this.damage);

    const dx = this.velocity.x * dt;
    const dy = this.velocity.y * dt;
    const maxStepSize = UNITS.CCD_STEP_LIMIT_PROJECTILE;
    const steps = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / maxStepSize));
    const substepX = dx / steps;
    const substepY = dy / steps;

    for (let i = 0; i < steps; i++) {
      this.position.x += substepX;
      this.position.y += substepY;

      // Ring blades are wave fronts: interior cover does not cut them, only the arena shell (walls,
      // ceiling, floor, pit floor) does, so a ring stays one whole designed shape (its wind-up lanes
      // run to the arena edge to match).
      const blocked = this.kind === "arc" ? this.checkSolidCollisions(true) : this.checkSolidCollisions(false) || this.checkOnewayCollisions();
      if (blocked) {
        this.releaseEffects(true);
        this.isActive = false;
        this.isDead = true;
        return true;
      }

      if (this.checkProjectileClashes()) {
        this.releaseEffects();
        this.isActive = false;
        this.isDead = true;
        return true;
      }

      if (this.checkEntityCollisions()) {
        return true;
      }
    }

    return false;
  }

  /** `shellOnly`: ignore interior cover (solids that do not touch the arena's outer shell). */
  private checkSolidCollisions(shellOnly: boolean): boolean {
    const halfW = this.size.width / 2;
    const halfH = this.size.height / 2;
    const physicsWorld = this.world.physicsWorld;

    const solidCandidates = physicsWorld.getOverlapCandidates(
      this.position.x,
      this.position.y,
      this.size.width + UNITS.BROAD_PHASE_PADDING_STANDARD,
      this.size.height + UNITS.BROAD_PHASE_PADDING_STANDARD,
      "solid",
      this.overlapScratch
    );

    for (const solid of solidCandidates) {
      if (
        shellOnly &&
        solid.x > ARENA_SHELL_L - 1 &&
        solid.x + solid.width < ARENA_SHELL_R + 1 &&
        solid.y > ARENA_SHELL_T - 1 &&
        solid.y + solid.height < ARENA_SHELL_B
      ) {
        continue;
      }
      const isHit =
        this.position.x + halfW > solid.x &&
        this.position.x - halfW < solid.x + solid.width &&
        this.position.y + halfH > solid.y &&
        this.position.y - halfH < solid.y + solid.height;

      if (isHit) {
        return true;
      }
    }
    return false;
  }

  private checkOnewayCollisions(): boolean {
    if (this.velocity.y < 0) return false;

    const halfW = this.size.width / 2;
    const halfH = this.size.height / 2;
    const prevY = this.position.y - this.velocity.y * UNITS.CANONICAL_DELTA_TIME;
    const physicsWorld = this.world.physicsWorld;

    const platformCandidates = physicsWorld.getOverlapCandidates(
      this.position.x,
      this.position.y,
      this.size.width + UNITS.BROAD_PHASE_PADDING_STANDARD,
      this.size.height + UNITS.BROAD_PHASE_PADDING_STANDARD,
      "platform",
      this.overlapScratch
    );

    for (const platform of platformCandidates) {
      const isHit =
        this.position.x + halfW > platform.x &&
        this.position.x - halfW < platform.x + platform.width &&
        this.position.y + halfH > platform.y &&
        this.position.y - halfH < platform.y + platform.height;

      if (isHit) {
        if (prevY + halfH - 4 <= platform.y) {
          return true;
        }
      }
    }
    return false;
  }

  private checkProjectileClashes(): boolean {
    if (!this.strategy.shouldCheckClashes()) return false;

    const pW = this.size.width / 2;
    const pH = this.size.height / 2;

    const activeProjectiles = this.world.getProjectiles();
    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
      const other = activeProjectiles[i];
      if (other && other.isActive && other.ownerId === "boss") {
        const oW = other.size.width / 2;
        const oH = other.size.height / 2;

        const isColliding =
          this.position.x + pW > other.position.x - oW &&
          this.position.x - pW < other.position.x + oW &&
          this.position.y + pH > other.position.y - oH &&
          this.position.y - pH < other.position.y + oH;

        if (isColliding) {
          const incomingDamage = other.damage || 1;
          const otherProj = other as Projectile;
          otherProj.releaseEffects();
          otherProj.deactivate();
          this.damage -= incomingDamage;
          if (this.damage <= 0) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private checkEntityCollisions(): boolean {
    const targets = this.strategy.getTargets(this.world);

    const pW = this.size.width / 2;
    const pH = this.size.height / 2;

    for (const target of targets) {
      if (this.hitTargetIds.has(target.id)) continue;

      const tW = target.size.width / 2;
      const tH = target.size.height / 2;

      const isColliding =
        this.position.x + pW > target.position.x - tW &&
        this.position.x - pW < target.position.x + tW &&
        this.position.y + pH > target.position.y - tH &&
        this.position.y - pH < target.position.y + tH;

      if (isColliding) {
        const targetHealth = target.getComponent(HealthComponent);
        if (targetHealth) {
          const projIntensity = this.strategy.getProjIntensity(this.damage);
          const landed = targetHealth.takeDamage(this.damage, this.position.x, this.position.y, projIntensity);
          this.hitTargetIds.add(target.id);
          if (landed) {
            // Contact starburst: green for the player's shots, red when the player is struck.
            const heading = Math.atan2(this.velocity.y, this.velocity.x);
            const isPlayerShot = this.ownerId === "player";
            this.world.events.publishFx(
              "impact",
              this.position.x,
              this.position.y,
              heading,
              isPlayerShot ? "hsl(142, 100%, 66%)" : "hsl(352, 95%, 60%)",
              isPlayerShot ? (this.damage >= 3 ? 1.3 : 0.9) : 1.1
            );
          }

          if (this.pierce > 0) {
            this.pierce--;
            this.damage = Math.max(1, this.damage - 1);
            this.world.events.publishSpark(this.position.x, this.position.y, 0, "hsl(142, 100%, 70%)", true, 8);
          } else {
            this.releaseEffects();
            this.isActive = false;
            this.isDead = true;
            return true;
          }
        }
      }
    }
    return false;
  }

  /** `wallHit`: the shot died on cover (spark burst off the wall) rather than timing out / clashing. */
  public releaseEffects(wallHit = false) {
    const blastColor = this.strategy.getBlastColor(this.damage, this.customColor);
    const angle = Math.atan2(this.velocity.y, this.velocity.x) + Math.PI;

    if (this.ownerId === "boss") {
      // Dozens of ring shards die on the walls in a climax: each gets a small white -> red spark burst
      // thrown back off the wall (no big white ring, which read as a new entity and buried the arena
      // in circles). Shots that simply expire in the air fizzle out quietly.
      this.world.events.publishFx(wallHit ? "wallhit" : "fizzle", this.position.x, this.position.y, angle, blastColor, this.kind === "arc" ? 0.8 : 1);
      return;
    }

    this.world.events.publishBlast(this.position.x, this.position.y, blastColor);

    const sparkCount = this.strategy.getSparkCount(this.damage);
    const turbulence = this.strategy.getSparkTurbulence(this.damage);
    this.world.events.publishSpark(this.position.x, this.position.y, angle, blastColor, false, sparkCount, "line", turbulence);
  }

  public draw(ctx: CanvasRenderingContext2D, alpha?: number) {
    if (this.isActive) {
      const a = alpha !== undefined ? alpha : 1.0;
      const drawX = this.previousPosition.x + (this.position.x - this.previousPosition.x) * a;
      const drawY = this.previousPosition.y + (this.position.y - this.previousPosition.y) * a;
      this.strategy.draw(ctx, this, drawX, drawY);
    }
    // Hostile shots are recorded and drawn as one batch once the last active projectile has been
    // visited (the renderer iterates the pool's active list in order).
    const list = this.world ? this.world.getProjectiles() : null;
    if (list && list[list.length - 1] === this) flushHostileProjectiles();
  }
}
