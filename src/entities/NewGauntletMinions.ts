import { BaseMinion } from "./BaseMinion";
import { HealthComponent, DamagePayload } from "@/entities/components/HealthComponent";
import { IWorld } from "@/core/Interfaces";
import { IState } from "@/core/StateMachine";
import { UNITS } from "@/core/Units";
import { TrigLUT } from "@/core/TrigLUT";
import { VisualProfile } from "@/core/visuals/ShapeRenderer";
import { zeroVec } from "@/core/VecUtils";
import { Player } from "@/entities/Player";

export class SimplePatrolState implements IState {
  private owner: BaseMinion;
  constructor(owner: BaseMinion) { this.owner = owner; }
  public enter(): void { this.owner.attackState = "PATROL"; }
  public update(dt: number): void {
    const targetSpeed = this.owner.facingDirection * this.owner.patrolSpeed;
    this.owner.velocity.x += (targetSpeed - this.owner.velocity.x) * UNITS.MINION_ACCEL * dt;

    const physics = this.owner.physics;
    if (physics) {
      if (physics.isOnWallLeft) this.owner.facingDirection = 1;
      else if (physics.isOnWallRight) this.owner.facingDirection = -1;
    }

    if (physics && physics.isGrounded) {
      const checkDist = 20;
      const forwardX = this.owner.position.x + this.owner.facingDirection * checkDist;
      const belowY = this.owner.position.y + this.owner.size.height / 2 + 10;
      
      const solids = this.owner.world.physicsWorld.getOverlapCandidates(forwardX, belowY, 8, 8, "solid");
      const platforms = this.owner.world.physicsWorld.getOverlapCandidates(forwardX, belowY, 8, 8, "platform");

      let hasGroundAhead = false;
      for (const solid of solids) {
        if (forwardX > solid.x && forwardX < solid.x + solid.width && belowY > solid.y && belowY < solid.y + solid.height) {
          hasGroundAhead = true;
          break;
        }
      }
      if (!hasGroundAhead) {
        for (const plat of platforms) {
          if (forwardX > plat.x && forwardX < plat.x + plat.width && belowY > plat.y && belowY < plat.y + plat.height) {
            hasGroundAhead = true;
            break;
          }
        }
      }

      if (!hasGroundAhead) {
        this.owner.facingDirection *= -1;
        this.owner.velocity.x = 0;
      }
    }
  }
  public exit(): void {}
}

// Static per-type profiles: no allocation per frame, and the renderer caches geometry per profile.
const profile = (p: Partial<VisualProfile> & Pick<VisualProfile, "shapeFamily" | "hueRole">): VisualProfile => ({
  danger: 0.5, weight: 0.5, corruption: 0.2, strokePx: 2, spinRate: 0, wobbleAmp: 0, cornerRadius: 0, phaseOffset: 0, ...p,
});
const PIT_LANCER_PROFILE = profile({ shapeFamily: "spiked-kite", hueRole: "boss-lethal", danger: 0.8, weight: 0.5, corruption: 0.3, strokePx: 2.5 });
const WASP_PROFILE = profile({ shapeFamily: "wasp", hueRole: "minion-logic", danger: 0.9, weight: 0.15, corruption: 0.2 });
const CLAMPJAW_PROFILE = profile({ shapeFamily: "corrupted-box", hueRole: "minion-organic", danger: 0.3, weight: 0.9, corruption: 0.45, strokePx: 3 });
const HYMN_CALM_PROFILE = profile({ shapeFamily: "needle", hueRole: "determination", danger: 0.1, weight: 0.3, corruption: 0.1, spinRate: 0 });
const HYMN_ENRAGED_PROFILE = profile({ shapeFamily: "needle", hueRole: "boss-lethal", danger: 0.9, weight: 0.3, corruption: 0.6, spinRate: 2.5 });
const BLISTER_PROFILE = profile({ shapeFamily: "blister", hueRole: "minion-organic", danger: 0.1, weight: 1, corruption: 0.5, strokePx: 3.5 });
const BELL_HAMMER_PROFILE = profile({ shapeFamily: "hex", hueRole: "hazard", danger: 0.8, weight: 0.9, corruption: 0.3, strokePx: 3, spinRate: 0.5, phaseOffset: 0.5 });
const SHARD_CHOIR_PROFILE = profile({ shapeFamily: "tri-star", hueRole: "minion-logic", danger: 0.7, weight: 0.2, corruption: 0.1, spinRate: 1.8 });

/** Slate-indigo "organic" minion body (blue family, low saturation: never olive/green). */
const ORGANIC_BODY = "hsl(230, 40%, 46%)";

export class PitLancerMinion extends BaseMinion {
  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 32, height: 44 };
    this.patrolSpeed = 120;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 6,
      invincibilityDuration: 0.15,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "feet";
    this.bodyColorValue = "hsl(226, 55%, 34%)";
    this.dissolveColorValue = "hsl(356, 90%, 62%)";
    this.initState(new SimplePatrolState(this));
  }

  /** Dark navy barbed kite with a bright red trim (high contact danger). */
  get minionColor(): string { return "hsl(226, 55%, 34%)"; }

  public getVisualProfile(): VisualProfile {
    return PIT_LANCER_PROFILE;
  }

  protected updateExhaust(): void {
    if (Math.abs(this.velocity.x) > 0 && this.physics.isGrounded) {
      this.exhaustTimer = 0.12;
      this.world.events.publishSpark(
        this.position.x - this.facingDirection * (this.size.width / 2),
        this.position.y + this.size.height / 2,
        TrigLUT.atan2(0.5, -this.facingDirection) + (TrigLUT.random() * 0.3 - 0.15),
        "rgba(255, 255, 255, 0.25)",
        false,
        1
      );
    }
  }
}

/** Open mid-air the Compass Wasp patrols (world px): never the corners, never the floor. */
const WASP_BOUNDS = { minX: 190, maxX: 810, minY: 210, maxY: 600 };

/** Pre-dive wind-up (s): the wasp checks, pulls back and paints a yellow line at its locked target. */
const WASP_AIM_TIME = 0.42;
/** The aim tracks the player for this fraction of the wind-up, then locks (the dive is dodgeable). */
const WASP_AIM_TRACK = 0.55;
const WASP_DIVE_SPEED = 580;
/** After the boss's pressure cancels a wind-up, the wasp keeps orbiting at least this long (s). */
const WASP_HOLD_TIME = 0.6;

export class CompassWaspMinion extends BaseMinion {
  private angle = 0;
  private orbitRadius = 84;
  private diveTimer = 0;
  private state: "orbit" | "aiming" | "diving" = "orbit";
  private aimTimer = 0;
  /** Held off by the boss's pressure (s): no new wind-up until it runs out. */
  private holdTimer = 0;
  /** Locked dive target (world px); read by MinionVisuals for the yellow pre-dive line. */
  public readonly aimTarget = { x: 0, y: 0 };
  /** Patrol clock: the orbit anchor sweeps a slow figure-eight across the arena (the "compass"). */
  private patrolTime = 0;
  private readonly homeX: number;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 34, height: 34 };
    this.physics.gravity = 0;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 3,
      invincibilityDuration: 0.12,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "center";
    this.bodyColorValue = "hsl(192, 70%, 36%)";
    this.dissolveColorValue = "hsl(188, 92%, 70%)";
    this.angle = TrigLUT.random() * Math.PI * 2;
    this.patrolTime = TrigLUT.random() * Math.PI * 2;
    // The orbit anchor starts where the wasp spawned (it used to default to the world origin, which
    // parked every wasp in the top-left corner).
    this.homeX = startPos.x;
    this.pointA = { x: startPos.x, y: startPos.y };
  }

  /**
   * Dark teal hornet with a bright cyan rim in EVERY state (minion logic is cyan; red would read as a
   * boss bullet). The dive only brightens the teal; the yellow aim line is its one warning colour.
   */
  get minionColor(): string { return this.state === "diving" ? "hsl(188, 78%, 46%)" : "hsl(192, 70%, 36%)"; }

  /** 0..1 through the pre-dive wind-up while aiming; -1 otherwise. */
  get aimProgress(): number { return this.state === "aiming" ? 1 - this.aimTimer / WASP_AIM_TIME : -1; }
  get isDiving(): boolean { return this.state === "diving"; }

  /** The anchor glides along the patrol figure-eight (and drifts back onto it after a dive). */
  private updatePatrolAnchor(dt: number) {
    this.patrolTime += dt;
    const b = WASP_BOUNDS;
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    const targetX = midX + (this.homeX - midX) * 0.25 + Math.sin(this.patrolTime * 0.5) * (b.maxX - b.minX) * 0.42;
    const targetY = midY + Math.sin(this.patrolTime * 1.0) * (b.maxY - b.minY) * 0.36;
    const k = Math.min(1, dt * 1.6);
    this.pointA.x += (targetX - this.pointA.x) * k;
    this.pointA.y += (targetY - this.pointA.y) * k;
    // The patrol never loops through the boss: the whole orbit stays outside its keep-out disc.
    this.projectOutOfBossKeepOut(this.pointA, this.orbitRadius + 10);
    this.pointA.x = Math.max(b.minX - 120, Math.min(b.maxX + 120, this.pointA.x));
    this.pointA.y = Math.max(b.minY - 120, Math.min(b.maxY + 120, this.pointA.y));
  }

  public getVisualProfile(): VisualProfile {
    return WASP_PROFILE;
  }

  public update(dt: number) {
    if (this.isSpawning || this.isDying || this.isDead) {
      super.update(dt);
      return;
    }

    if (this.state === "orbit") {
      this.updatePatrolAnchor(dt);
      this.angle += 1.8 * dt;
      const targetX = this.pointA.x + Math.cos(this.angle) * this.orbitRadius;
      const targetY = this.pointA.y + Math.sin(this.angle) * this.orbitRadius * 0.6;
      this.velocity.x = (targetX - this.position.x) * 4.0;
      this.velocity.y = (targetY - this.position.y) * 4.0;

      if (this.holdTimer > 0) this.holdTimer -= dt;
      const player = this.world.player;
      if (player && !player.isDead && this.holdTimer <= 0) {
        const dx = player.position.x - this.position.x;
        const dy = player.position.y - this.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Discipline: never paint the aim line while the boss owns the moment (its ring / gap / lanes).
        if (dist < 260 && !this.isInBossKeepOut(this.position.x, this.position.y, 20) && !this.isBossPressureOnPlayer()) {
          // Wind-up instead of an instant lunge: hover, pull back, paint the line, then commit.
          this.state = "aiming";
          this.aimTimer = WASP_AIM_TIME;
          this.aimTarget.x = player.position.x;
          this.aimTarget.y = player.position.y;
          this.facingDirection = dx >= 0 ? 1 : -1;
        }
      }
    } else if (this.state === "aiming" && this.isBossPressureOnPlayer()) {
      // The boss committed something around the player mid-wind-up: stand down (the line vanishes) and
      // resume the patrol; the wasp re-aims once the boss's attack has passed.
      this.state = "orbit";
      this.holdTimer = WASP_HOLD_TIME;
      this.pointA.x = Math.max(WASP_BOUNDS.minX, Math.min(WASP_BOUNDS.maxX, this.position.x));
      this.pointA.y = Math.max(WASP_BOUNDS.minY, Math.min(WASP_BOUNDS.maxY, this.position.y));
    } else if (this.state === "aiming") {
      this.aimTimer -= dt;
      const player = this.world.player;
      if (player && !player.isDead && this.aimTimer > WASP_AIM_TIME * (1 - WASP_AIM_TRACK)) {
        this.aimTarget.x = player.position.x;
        this.aimTarget.y = player.position.y;
      }
      const dx = this.aimTarget.x - this.position.x;
      const dy = this.aimTarget.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      // Anticipation: drift back off the line of attack while the wind-up charges.
      this.velocity.x = -(dx / dist) * 70;
      this.velocity.y = -(dy / dist) * 70;
      this.facingDirection = dx >= 0 ? 1 : -1;
      if (this.aimTimer <= 0) {
        this.state = "diving";
        this.diveTimer = 1.5;
        this.velocity.x = (dx / dist) * WASP_DIVE_SPEED;
        this.velocity.y = (dy / dist) * WASP_DIVE_SPEED;
        this.world.events.publish("CAMERA_SHAKE", { amplitude: 3, duration: 0.12 });
      }
    } else {
      this.diveTimer -= dt;
      const physics = this.physics;
      const hitWall = physics ? physics.isOnWallLeft || physics.isOnWallRight || physics.isGrounded : false;
      
      // A dive that would carry it into its master breaks off (it never parks on the boss).
      const intoBoss = this.isInBossKeepOut(this.position.x, this.position.y, 8);
      if (this.diveTimer <= 0 || hitWall || intoBoss) {
        this.state = "orbit";
        // Resume from where the dive ended; the anchor then glides back onto the patrol path.
        this.pointA.x = Math.max(WASP_BOUNDS.minX, Math.min(WASP_BOUNDS.maxX, this.position.x));
        this.pointA.y = Math.max(WASP_BOUNDS.minY, Math.min(WASP_BOUNDS.maxY, this.position.y));
        zeroVec(this.velocity);
      }
    }

    super.update(dt);

    this.position.x = Math.max(40 + this.size.width/2, Math.min(UNITS.WORLD_SIZE - 40 - this.size.width/2, this.position.x));
    this.position.y = Math.max(40 + this.size.height/2, Math.min(UNITS.WORLD_SIZE - 80 - this.size.height/2, this.position.y));
  }

  protected updateExhaust(): void {
    this.exhaustTimer = 0.06;
    this.world.events.publishSpark(
      this.position.x,
      this.position.y,
      Math.PI,
      this.state === "diving" ? "hsl(186, 100%, 84%)" : "hsl(188, 100%, 72%)",
      false,
      1
    );
  }
}

export class ClampjawMinion extends BaseMinion {
  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 48, height: 36 };
    this.patrolSpeed = 70;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 10,
      invincibilityDuration: 0.2,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "feet";
    this.bodyColorValue = ORGANIC_BODY;
    this.dissolveColorValue = "hsl(228, 70%, 72%)";
    this.initState(new SimplePatrolState(this));
  }

  get minionColor(): string { return ORGANIC_BODY; }

  public getVisualProfile(): VisualProfile {
    return CLAMPJAW_PROFILE;
  }

  protected updateExhaust(): void {
    if (Math.abs(this.velocity.x) > 0 && this.physics.isGrounded) {
      this.exhaustTimer = 0.18;
      this.world.events.publishSpark(
        this.position.x - this.facingDirection * (this.size.width / 2),
        this.position.y + this.size.height / 2,
        Math.PI,
        "rgba(255, 255, 255, 0.15)",
        false,
        1
      );
    }
  }
}

export class HymnNailMinion extends BaseMinion {
  private pogoCount = 0;
  private wasRebounding = false;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 32, height: 64 };
    this.physics.gravity = 0;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 4,
      invincibilityDuration: 0.15,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "center";
    this.bodyColorValue = "hsl(286, 85%, 62%)";
    this.dissolveColorValue = "hsl(286, 80%, 40%)";
  }

  /** Violet = pogo-safe resolve target; turns boss-red once enraged. */
  get minionColor(): string { return this.pogoCount >= 3 ? "hsl(354, 88%, 58%)" : "hsl(286, 85%, 62%)"; }

  public getVisualProfile(): VisualProfile {
    return this.pogoCount >= 3 ? HYMN_ENRAGED_PROFILE : HYMN_CALM_PROFILE;
  }

  public update(dt: number) {
    if (this.isSpawning || this.isDying || this.isDead) {
      super.update(dt);
      return;
    }

    const player = this.world.player;
    if (player && !player.isDead) {
      const isRebounding =
        player.velocity.y < 0 &&
        (player as Player).meleeComponent.hasHitEnemyThisSwing &&
        Math.abs(player.position.x - this.position.x) < 40 &&
        player.position.y < this.position.y;
      // Count the rising edge only: one bounce = one pogo, not one per frame of the swing.
      const newBounce = isRebounding && !this.wasRebounding;
      this.wasRebounding = isRebounding;
      if (newBounce) {
        this.pogoCount++;
        if (this.pogoCount >= 3) {
          this.world.events.publish("CAMERA_SHAKE", { amplitude: 6, duration: 0.2 });
          this.world.events.publishSpark(this.position.x, this.position.y, 0, "hsl(350, 82%, 58%)", true, 8);
        }
      }
    }

    if (this.pogoCount >= 3) {
      if (player && !player.isDead) {
        const dx = player.position.x - this.position.x;
        const dy = player.position.y - this.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          this.velocity.x = (dx / dist) * 180;
          this.velocity.y = (dy / dist) * 180;
        }
      }
    } else {
      // Calm nails hang still: any shove (hits, the boss keep-out) bleeds off instead of drifting forever.
      const damp = Math.exp(-5 * dt);
      this.velocity.x *= damp;
      this.velocity.y *= damp;
    }

    // PhysicsComponent (via super.update) integrates velocity with collision; integrating here too doubled speed and tunnelled walls.
    super.update(dt);
  }

  protected updateExhaust(): void {
    this.exhaustTimer = 0.1;
    this.world.events.publishSpark(
      this.position.x,
      this.position.y,
      Math.PI / 2,
      "hsl(286, 85%, 62%)",
      false,
      1
    );
  }
}

export class BlisterOxMinion extends BaseMinion {
  private jumpCooldown = 2.0;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 64, height: 48 };
    this.patrolSpeed = 40;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 12,
      invincibilityDuration: 0.2,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "feet";
    this.bodyColorValue = "hsl(226, 42%, 48%)";
    this.dissolveColorValue = "hsl(226, 70%, 74%)";
  }

  get minionColor(): string { return "hsl(226, 42%, 48%)"; }

  /** Landing shockwave rounds read as lethal (red-orange), not as the body colour. */
  protected get projectileColor(): string { return "hsl(8, 92%, 58%)"; }

  public getVisualProfile(): VisualProfile {
    return BLISTER_PROFILE;
  }

  public update(dt: number) {
    if (this.isSpawning || this.isDying || this.isDead) {
      super.update(dt);
      return;
    }

    this.jumpCooldown -= dt;

    if (this.physics.isGrounded) {
      const speed = this.facingDirection * this.patrolSpeed;
      this.velocity.x += (speed - this.velocity.x) * 3.0 * dt;

      if (this.jumpCooldown <= 0) {
        this.jumpCooldown = 2.5 + TrigLUT.random() * 1.5;
        this.velocity.y = -480;
        this.velocity.x = this.facingDirection * 150;
        this.physics.isGrounded = false;
        this.applyScaleImpulse(0.3, -0.3);
      }
    }

    const wasAirborne = !this.physics.isGrounded;
    super.update(dt);

    if (wasAirborne && this.physics.isGrounded) {
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 6, duration: 0.2 });
      this.applyScaleImpulse(-0.4, 0.4);

      this.world.spawnProjectile(
        this.position.x - 20,
        this.position.y + 12,
        -1,
        0,
        "boss",
        1,
        250,
        1.5,
        this.projectileColor
      );
      this.world.spawnProjectile(
        this.position.x + 20,
        this.position.y + 12,
        1,
        0,
        "boss",
        1,
        250,
        1.5,
        this.projectileColor
      );
    }
  }

  protected updateExhaust(): void {
    if (!this.physics.isGrounded) {
      this.exhaustTimer = 0.08;
      this.world.events.publishSpark(
        this.position.x,
        this.position.y + 12,
        Math.PI / 2,
        "rgba(255,255,255,0.25)",
        false,
        2
      );
    }
  }
}

export class BellHammerMinion extends BaseMinion {
  private slamTimer = 1.5;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 48, height: 48 };
    this.patrolSpeed = 60;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 8,
      invincibilityDuration: 0.15,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "feet";
    this.bodyColorValue = "hsl(358, 92%, 52%)";
    this.dissolveColorValue = "hsl(358, 80%, 30%)";
  }

  get minionColor(): string { return "hsl(358, 92%, 52%)"; }

  public getVisualProfile(): VisualProfile {
    return BELL_HAMMER_PROFILE;
  }

  public update(dt: number) {
    if (this.isSpawning || this.isDying || this.isDead) {
      super.update(dt);
      return;
    }

    this.slamTimer -= dt;

    if (this.physics.isGrounded) {
      const speed = this.facingDirection * this.patrolSpeed;
      this.velocity.x += (speed - this.velocity.x) * 4.0 * dt;

      if (this.slamTimer <= 0) {
        this.slamTimer = 2.0;
        this.velocity.y = -550;
        this.velocity.x = this.facingDirection * 180;
        this.physics.isGrounded = false;
        this.applyScaleImpulse(0.2, -0.2);
      }
    }

    const wasAirborne = !this.physics.isGrounded;
    super.update(dt);

    if (wasAirborne && this.physics.isGrounded) {
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 8, duration: 0.25 });
      this.applyScaleImpulse(-0.5, 0.5);

      this.world.events.publishSpark(
        this.position.x,
        this.position.y + 12,
        0,
        "hsl(358, 92%, 52%)",
        true,
        18,
        "line"
      );
    }
  }

  protected updateExhaust(): void {
    if (!this.physics.isGrounded) {
      this.exhaustTimer = 0.08;
      this.world.events.publishSpark(
        this.position.x,
        this.position.y + 12,
        Math.PI / 2,
        "hsl(358, 92%, 52%)",
        false,
        2
      );
    }
  }
}


export class ShardChoirMinion extends BaseMinion {
  private hoverTimer = 0;

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 30, height: 30 };
    this.physics.gravity = 0;
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 2,
      invincibilityDuration: 0.1,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "center";
    this.bodyColorValue = "hsl(186, 80%, 74%)";
    this.dissolveColorValue = "hsl(190, 95%, 72%)";
    this.hoverTimer = TrigLUT.random() * Math.PI * 2;
  }

  /** Pale ice-cyan caltrops turning in unison (shared profile = shared rotation); lighter than the wasp. */
  get minionColor(): string { return "hsl(186, 80%, 74%)"; }

  public getVisualProfile(): VisualProfile {
    return SHARD_CHOIR_PROFILE;
  }

  public update(dt: number) {
    if (this.isSpawning || this.isDying || this.isDead) {
      super.update(dt);
      return;
    }

    this.hoverTimer += dt * 3.5;
    
    const player = this.world.player;
    if (player && !player.isDead) {
      const dx = player.position.x - this.position.x;
      const dy = player.position.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 0) {
        const driftSpeed = 90;
        const targetVelX = (dx / dist) * driftSpeed;
        const targetVelY = (dy / dist) * driftSpeed + Math.sin(this.hoverTimer) * 35;
        this.velocity.x += (targetVelX - this.velocity.x) * 3.0 * dt;
        this.velocity.y += (targetVelY - this.velocity.y) * 3.0 * dt;
      }
    }

    super.update(dt);
    
    this.position.x = Math.max(40 + this.size.width/2, Math.min(UNITS.WORLD_SIZE - 40 - this.size.width/2, this.position.x));
    this.position.y = Math.max(40 + this.size.height/2, Math.min(UNITS.WORLD_SIZE - 80 - this.size.height/2, this.position.y));
  }

  protected updateExhaust(): void {
    this.exhaustTimer = 0.14;
    this.world.events.publishSpark(
      this.position.x,
      this.position.y,
      Math.PI / 2,
      "hsl(190, 95%, 70%)",
      false,
      1
    );
  }
}
