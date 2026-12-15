import { BaseEntity } from "./BaseEntity";
import { PhysicsComponent } from "@/entities/components/PhysicsComponent";
import { HealthComponent, DamagePayload } from "@/entities/components/HealthComponent";
import { InputReceiverComponent } from "@/entities/components/InputReceiverComponent";
import { DashComponent } from "@/entities/components/DashComponent";
import { MeleeComponent } from "@/entities/components/MeleeComponent";
import { FireballComponent } from "@/entities/components/FireballComponent";
import { HealComponent } from "@/entities/components/HealComponent";
import { IWorld } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { setVec, zeroVec } from "@/core/VecUtils";
import { TrigLUT } from "@/core/TrigLUT";
import { PlayerInputHandler } from "@/entities/handlers/PlayerInputHandler";
import { PlayerCombatHandler } from "@/entities/handlers/PlayerCombatHandler";
import { PlayerVisuals } from "@/entities/handlers/PlayerVisuals";

export class Player extends BaseEntity {
  public health!: HealthComponent;
  declare public physics: PhysicsComponent;
  public inputReceiver!: InputReceiverComponent;
  public dashComponent!: DashComponent;
  public meleeComponent!: MeleeComponent;
  public fireballComponent!: FireballComponent;
  public healComponent!: HealComponent;

  public readonly moveSpeed: number = UNITS.PLAYER_MOVE_SPEED;
  public readonly jumpForce: number = UNITS.PLAYER_JUMP_FORCE;
  public readonly wallSlideSpeed: number = UNITS.PLAYER_WALL_SLIDE_SPEED;

  public coyoteTimer: number = 0;
  public jumpBufferTimer: number = 0;
  public hasDoubleJump: boolean = true;

  public wallCoyoteTimer: number = 0;
  public lastWallNormal: number = 0;
  public airtimeDuration: number = 0;

  public determinationCounter: number = 0;
  public healingCharges: number = 0;
  public readonly maxHealingCharges: number = 3;

  public hurtTimer: number = 0;
  public recoilTimer: number = 0;
  public maxFallSpeed: number = 0;
  public wasOnWall: boolean = false;

  public doubleJumpDiskTimer: number = 0;
  public doubleJumpDiskPos: { x: number; y: number } = { x: 0, y: 0 };

  // --- Slash presentation (sim-time so the QA stepper captures it deterministically) ---
  /** Seconds since the last melee swing started (large when idle). Outlives the 0.09s hitbox so the arc reads. */
  public slashFxAge: number = 99;
  public slashFxDirection: "side" | "up" | "down" = "side";
  public slashFxFacing: number = 1;
  /** Alternates swing direction (down-cut / up-cut) on consecutive side slashes. */
  public slashFxCount: number = 0;
  /** True once the current swing connected (brighter impact flare). */
  public slashFxHit: boolean = false;
  /** The swing started on the ground: the side crescent is tilted so it never cuts into the floor. */
  public slashFxGrounded: boolean = false;

  // --- Hit recoil (Hollow Knight style: the blade connecting shoves the square back off the target) ---
  /**
   * Render-only kick (px, world x) applied the instant a melee hit lands. Hit-stop freezes the sim (and
   * with it the physical recoil) for a few frames; this offset makes the separation visible on those
   * frozen frames, then eases out as the physical recoil velocity carries the body back.
   */
  public hitRecoilX: number = 0;
  /** Melee hit registered this tick (0 none, 1 minion, 2 boss); resolved after the component update. */
  private pendingRecoil: 0 | 1 | 2 = 0;

  public inputHandler: PlayerInputHandler;
  public combatHandler: PlayerCombatHandler;
  public visuals: PlayerVisuals;

  private unsubHurt!: () => void;
  private unsubChargeMaxed!: () => void;
  private unsubPogo!: () => void;
  private unsubHealComplete!: () => void;
  private unsubHealCancel!: () => void;
  private unsubChargeCancel!: () => void;
  private unsubDamageDealt!: () => void;
  private unsubProjectileFired!: () => void;
  private unsubAttacked!: () => void;
  private unsubBossHurt!: () => void;
  private unsubMinionHurt!: () => void;

  constructor(id: string, world: IWorld) {
    super(id, world);
    this.size = { width: 40, height: 40 };
    this.squashPivot = "center";

    zeroVec(this.position);
    zeroVec(this.previousPosition);

    this.physics = this.addComponent(PhysicsComponent, new PhysicsComponent());
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: UNITS.PLAYER_MAX_HP,
      invincibilityDuration: 1.5,
      onDamaged: ({ amount, currentHealth, maxHealth }: DamagePayload) => {
        this.world.events.publish("PLAYER_HURT", { amount, currentHealth, maxHealth });
      },
    });

    this.inputReceiver = this.addComponent(InputReceiverComponent, new InputReceiverComponent());
    this.dashComponent = this.addComponent(DashComponent, new DashComponent());
    this.meleeComponent = this.addComponent(MeleeComponent, new MeleeComponent());
    this.fireballComponent = this.addComponent(FireballComponent, new FireballComponent());
    this.healComponent = this.addComponent(HealComponent, new HealComponent());

    this.inputHandler = new PlayerInputHandler(this);
    this.combatHandler = new PlayerCombatHandler(this);
    this.visuals = new PlayerVisuals(this);

    this.setupSubscribers();
  }

  public get isDashing(): boolean {
    return this.dashComponent.isDashing;
  }
  public get canDash(): boolean {
    return this.dashComponent.canDash;
  }
  public get isHealing(): boolean {
    return this.healComponent.isHealing;
  }
  public get isCharging(): boolean {
    return this.fireballComponent.isCharging;
  }
  public get chargeTimer(): number {
    return this.fireballComponent.chargeTimer;
  }
  public get attackActive(): boolean {
    return this.meleeComponent.attackActive;
  }
  public get attackDirection(): "side" | "up" | "down" | null {
    return this.meleeComponent.attackDirection;
  }

  private setupSubscribers() {
    this.unsubAttacked = this.world.events.subscribe("PLAYER_ATTACKED", ({ direction }) => {
      // A fresh swing (not part of a combo) always opens with the down-cut; combos then alternate.
      if (this.slashFxAge > 0.6) this.slashFxCount = 0;
      this.slashFxAge = 0;
      this.slashFxDirection = direction;
      this.slashFxFacing = this.facingDirection >= 0 ? 1 : -1;
      this.slashFxHit = false;
      // Standing, or skimming the arena floor / spike pit: the side cut must stay above the floor line.
      this.slashFxGrounded = this.physics.isGrounded || this.position.y + this.size.height / 2 > 870;
      this.slashFxCount++;
    });

    // A melee blow reports the player's own position as its source; anything else (fireballs, QA) is not ours.
    this.unsubBossHurt = this.world.events.subscribe("BOSS_HURT", ({ sourceX, sourceY }) => {
      if (this.isOwnMeleeHit(sourceX, sourceY)) this.pendingRecoil = 2;
    });
    this.unsubMinionHurt = this.world.events.subscribe("MINION_HURT", ({ sourceX, sourceY }) => {
      if (this.isOwnMeleeHit(sourceX, sourceY) && this.pendingRecoil === 0) this.pendingRecoil = 1;
    });

    this.unsubHurt = this.world.events.subscribe("PLAYER_HURT", () => {
      this.hurtTimer = 0.15;
      if (this.healComponent.isHealing) {
        this.healComponent.cancelHealing();
      }
      if (this.fireballComponent.isCharging) {
        this.fireballComponent.cancelCharging();
      }
    });

    this.unsubPogo = this.world.events.subscribe("PLAYER_POGOED", () => {
      this.hasDoubleJump = true;
      this.dashComponent.resetDashCharge();
    });

    this.unsubHealCancel = this.world.events.subscribe("HEAL_CANCEL", () => {
      this.world.events.publishSpark(this.position.x, this.position.y, 0, "hsl(280, 80%, 65%)", true, 18);
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 4, duration: 0.15 });
    });

    this.unsubChargeCancel = this.world.events.subscribe("CHARGE_CANCEL", () => {
      this.world.events.publishSpark(this.position.x, this.position.y - 12, 0, "hsl(142, 71%, 58%)", true, 14);
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 2, duration: 0.1 });
    });

    this.unsubHealComplete = this.world.events.subscribe("HEAL_COMPLETE", () => {
      this.healingCharges = Math.max(0, this.healingCharges - 1);
      this.world.events.publish("HEALING_CHARGES_CHANGED", { charges: this.healingCharges });

      const health = this.getComponent(HealthComponent);
      if (health) {
        health.currentHealth = Math.min(health.maxHealth, health.currentHealth + 1);
        this.world.events.publish("PLAYER_HEALED", {
          amount: 1,
          currentHealth: health.currentHealth,
          maxHealth: health.maxHealth,
        });
      }

      this.world.events.publishBlast(this.position.x, this.position.y, "hsl(280, 100%, 75%)");

      this.world.events.publishBlast(this.position.x, this.position.y, "hsl(142, 71%, 58%)");

      this.world.events.publishSpark(this.position.x, this.position.y, 0, "hsl(285, 100%, 80%)", true, 32, "line", 30);

      this.world.events.publishSpark(this.position.x, this.position.y, 0, "hsl(142, 100%, 80%)", true, 20, "spark");

      setVec(this.visualScale, 0.90, 1.10);
      setVec(this.scaleVelocity, 6.0, -12.0);
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 10, duration: 0.35 });
    });

    this.unsubChargeMaxed = this.world.events.subscribe("CHARGE_MAXED", () => {
      setVec(this.visualScale, 1.10, 0.90);
      setVec(this.scaleVelocity, -10.0, 10.0);
      this.world.events.publish("CAMERA_SHAKE", { amplitude: 4, duration: 0.12 });
    });

    this.unsubDamageDealt = this.world.events.subscribe("DETERMINATION_CHANGED", () => {
      if (this.healingCharges >= this.maxHealingCharges) return;

      this.determinationCounter++;
      if (this.determinationCounter >= 5) {
        this.determinationCounter = 0;
        this.healingCharges = Math.min(this.maxHealingCharges, this.healingCharges + 1);
        this.world.events.publish("HEALING_CHARGES_CHANGED", { charges: this.healingCharges });
      }
    });

    this.unsubProjectileFired = this.world.events.subscribe("PLAYER_PROJECTILE_FIRED", ({ level, dirX, dirY }) => {
      const isLvl2 = level === 2;
      const recoilForce = isLvl2 ? 320 : 130;
      const baseLift = isLvl2 ? 150 : 70;
      const tiltForce = isLvl2 ? 14.0 : 6.0;

      this.physics.isGrounded = false;
      this.recoilTimer = isLvl2 ? 0.35 : 0.22;

      this.velocity.x -= dirX * recoilForce;
      this.velocity.y -= (baseLift + dirY * recoilForce);

      this.applyAngularImpulse(-dirX * tiltForce);

      const sqX = isLvl2 ? 0.90 : 0.96;
      const sqY = isLvl2 ? 1.10 : 1.04;
      setVec(this.visualScale, sqX, sqY);
      setVec(this.scaleVelocity, (isLvl2 ? 16 : 8), (isLvl2 ? -16 : -8));

      const muzzleX = this.position.x + dirX * 30;
      const muzzleY = this.position.y + dirY * 30;

      this.world.events.publishBlast(muzzleX, muzzleY, isLvl2 ? "hsl(140, 100%, 84%)" : "hsl(142, 71%, 58%)");

      this.world.events.publishSpark(muzzleX, muzzleY, TrigLUT.atan2(dirY, dirX), isLvl2 ? "hsl(140, 100%, 84%)" : "hsl(142, 71%, 58%)", false, isLvl2 ? 16 : 8, "line");
    });
  }

  private isOwnMeleeHit(sourceX: number, sourceY: number): boolean {
    return (
      this.meleeComponent.attackActive &&
      this.meleeComponent.attackDirection === "side" &&
      Math.abs(sourceX - this.position.x) < 0.5 &&
      Math.abs(sourceY - this.position.y) < 0.5
    );
  }

  /**
   * Resolve a melee hit registered during this tick's component update: a firm shove away from the
   * target (heavier off the boss), a horizontal squash, and the render-only kick that shows the
   * separation on the hit-stop frames. Runs after MeleeComponent so its lighter recoil is superseded.
   */
  private applyMeleeRecoil() {
    const kind = this.pendingRecoil;
    if (kind === 0) return;
    this.pendingRecoil = 0;
    const away = -this.slashFxFacing;
    const boss = kind === 2;
    this.velocity.x = away * (boss ? 260 : 200);
    this.recoilTimer = Math.max(this.recoilTimer, boss ? 0.14 : 0.12);
    this.hitRecoilX = away * (boss ? 14 : 9);
    setVec(this.visualScale, 0.9, 1.08);
    setVec(this.scaleVelocity, 3, -4);
    this.applyAngularImpulse(away * 2.5);
  }

  public update(dt: number) {
    this.slashFxAge += dt;
    if (this.slashFxAge < 0.25 && this.meleeComponent.hasHitEnemyThisSwing) this.slashFxHit = true;
    // Ease the visual kick out once the sim runs again (it holds through hit-stop: update is skipped).
    if (this.hitRecoilX !== 0) {
      this.hitRecoilX *= Math.exp(-dt * 14);
      if (Math.abs(this.hitRecoilX) < 0.25) this.hitRecoilX = 0;
    }

    if (this.isDead) {
      super.update(dt);
      return;
    }

    const moveAxis = this.inputReceiver.getAxis("MOVE_LEFT", "MOVE_RIGHT");
    const currentOnWall = this.physics.isOnWallLeft || this.physics.isOnWallRight;
    const isPressedAgainstWall = currentOnWall && moveAxis !== 0 && Math.sign(moveAxis) === -this.lastWallNormal;
    const isSliding =
      !this.physics.isGrounded && this.velocity.y > 0 && this.wallCoyoteTimer > 0 && isPressedAgainstWall;

    // Rotation/neutral pose first, then wall deformation on top (previously the reset ran last and erased it).
    if (!this.isCharging) {
      this.visuals.updateRotation();
      this.inputHandler.updateWallVisuals(isPressedAgainstWall, isSliding);
    }
    this.inputHandler.updateAirTime(dt);
    this.combatHandler.updateGravity(isSliding);
    this.combatHandler.handleHurtTimer(dt);

    if (this.recoilTimer > 0) {
      this.recoilTimer -= dt;
    }

    if (this.doubleJumpDiskTimer > 0) {
      this.doubleJumpDiskTimer -= dt;
    }

    if (this.hurtTimer > 0) {
      super.update(dt);
      this.applyMeleeRecoil();
      return;
    }

    super.update(dt);
    this.applyMeleeRecoil();

    this.inputHandler.handleWallCling(currentOnWall);
    this.wasOnWall = currentOnWall;

    if (this.healComponent.isHealing) {
      if (!this.inputReceiver.isPressed("MOVE_DOWN") || !this.inputReceiver.isPressed("JUMP")) {
        this.healComponent.cancelHealing();
      }
      return;
    }

    if (this.dashComponent.isDashing) {
      return;
    }

    this.inputHandler.updateCoyoteAndWallTimers(dt);
    this.inputHandler.updateMovement(moveAxis, dt);
    this.inputHandler.handleDash();

    // Physics for this tick already integrated above; a dash that just started takes effect next tick.
    if (this.dashComponent.isDashing) {
      return;
    }

    this.inputHandler.handleJump(dt);
    this.inputHandler.handleJumpRelease();
    this.combatHandler.handleAttack();
    this.combatHandler.checkHazardContact();
  }

  public draw(ctx: CanvasRenderingContext2D, alpha?: number) {
    this.visuals.draw(ctx, alpha);
  }

  public teardown() {
    this.unsubHurt();
    this.unsubPogo();
    this.unsubHealComplete();
    this.unsubHealCancel();
    this.unsubChargeMaxed();
    this.unsubChargeCancel();
    this.unsubDamageDealt();
    if (this.unsubProjectileFired) {
      this.unsubProjectileFired();
    }
    if (this.unsubAttacked) {
      this.unsubAttacked();
    }
    this.unsubBossHurt?.();
    this.unsubMinionHurt?.();
    super.teardown();
  }
}
