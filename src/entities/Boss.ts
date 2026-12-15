import { BaseEntity } from "./BaseEntity";
import { PhysicsComponent } from "@/entities/components/PhysicsComponent";
import { HealthComponent, DamagePayload } from "@/entities/components/HealthComponent";
import { IWorld } from "@/core/Interfaces";
import { StateMachine } from "@/core/StateMachine";
import { UNITS } from "@/core/Units";
import { setVec, zeroVec } from "@/core/VecUtils";
import { GAUNTLET_STAGES } from "@/core/design/GauntletStages";
import { useSessionStore } from "@/store/useGameStore";
import {
  BossCooldownState,
  BossPatrolState,
  BossMeleeState,
  BossAttackState,
  BossTelegraphState,
  BossLungeState,
  BossDeadState,
} from "./BossStates";

/** One floating damage number (sim-time; pooled on the boss, drawn by DamageNumbers). */
export interface DamagePop {
  active: boolean;
  amount: number;
  /** Contact point (world px) the number pops from. */
  x: number;
  y: number;
  age: number;
  /** -1 / 1: drifts toward the side the blow came from. */
  side: number;
}

const MAX_DAMAGE_POPS = 6;
/** A ring is "in flight" while at least this many hostile shots are within RING_DIM_RADIUS of the boss. */
const RING_DIM_SHOTS = 8;
const RING_DIM_RADIUS = 520;
export const DAMAGE_POP_LIFE = 0.9;

export class Boss extends BaseEntity {
  private unsubHurt!: () => void;
  public health!: HealthComponent;
  declare public physics: PhysicsComponent;
  public stateMachine: StateMachine;
  public cooldownState!: BossCooldownState;
  public patrolState!: BossPatrolState;
  public meleeState!: BossMeleeState;
  public attackState!: BossAttackState;
  public telegraphState!: BossTelegraphState;
  public lungeState!: BossLungeState;
  public deadState!: BossDeadState;

  public patrolSpeed: number = UNITS.BOSS_PATROL_SPEED_BASE;
  public lungeSpeed: number = UNITS.BOSS_LUNGE_SPEED_BASE;

  public facingDirection: number = -1;
  public currentPhase: number = 1;
  /** Set by the ?qa=1 harness to force the next attack pattern; consumed on attack entry. */
  public qaForcedAttackId: string | null = null;

  public recentAttackIds: string[] = [];
  public attackTurn: number = 0;
  public lastUsedTurn: Record<string, number> = {};

  private slamArmed = false;
  private slamAirTime = 0;
  private slamWarned = false;

  /** Collision body (px). Ornaments (halo, orbiting blade shards) extend the silhouette to ~150px but never collide. */
  public static readonly BODY_SIZE = 88;
  /**
   * Radius (px) of the drawn form per phase around its visual centre: body + crown + halo, and from
   * phase 2 the orbital blade ring (BossVisuals scales the forms up 1.16x / 1.2x / 1.42x). The dark
   * backplate aura behind the form is scenery, not form: minions may cross it.
   */
  public static readonly FORM_RADIUS: ReadonlyArray<number> = [0, 90, 132, 152];
  /** Clear air every minion keeps beyond the boss's drawn form (minions never pile onto it). */
  public static readonly MINION_CLEARANCE = 120;
  /** Visual centre of the form above the collision centre per phase (the crown towers over the box). */
  private static readonly FORM_CENTRE_RISE: ReadonlyArray<number> = [0, 10, 30, 42];

  // --- Presentation clocks (sim-time, deterministic under the QA stepper; read by BossVisuals) ---
  /** Seconds of simulation since spawn; drives orbit/halo animation. */
  public visualTime = 0;
  /** Seconds the current wind-up (telegraph / attack wind-up / melee wind-up) has been charging; 0 when not winding up. */
  public windupTime = 0;
  /** True while any wind-up is charging this tick. */
  public isWindingUpVisual = false;
  /** Seconds since the last phase change (large when settled); drives shard detachment and the halo reforming. */
  public phaseAge = 99;
  /** Phase the visuals are blending from during a phase change. */
  public previousPhase = 1;
  /** Seconds since the last hit (large when idle); drives the crisp hit flash ring. */
  public hitAge = 99;
  /** Integrated orbit angle of the blade shards (rad). Speed rises with phase and while charging. */
  public orbitAngle = 0;
  /** Integrated halo rotation (rad). */
  public haloAngle = 0;
  /**
   * 0..1, eased: a bullet ring (or any dense volley) is in flight around the boss. BossVisuals dims the
   * orbiting blades / plates and the halo under it, so the form sits BEHIND its own bullets instead of
   * merging with them into one red mass.
   */
  public ringDim = 0;
  /** Unit direction of the last hit's knockback nudge (away from the blade); BossVisuals eases it out. */
  public hitKickX = 0;
  public hitKickY = 0;
  /** Fixed pool of floating damage numbers (no allocation per hit; owned by the boss, so no leaks). */
  public readonly damagePops: DamagePop[] = Array.from({ length: MAX_DAMAGE_POPS }, () => ({
    active: false, amount: 0, x: 0, y: 0, age: 0, side: 1,
  }));
  private nextDamagePop = 0;

  constructor(id: string, world: IWorld) {
    super(id, world);
    this.size = { width: Boss.BODY_SIZE, height: Boss.BODY_SIZE };
    this.squashPivot = "feet";

    zeroVec(this.position);
    zeroVec(this.previousPosition);

    const stageIdx = useSessionStore.getState().currentStageIndex;
    const stage = GAUNTLET_STAGES[stageIdx] || GAUNTLET_STAGES[0];
    const maxHp = stage.midBossMaxHp;

    this.physics = this.addComponent(PhysicsComponent, new PhysicsComponent());
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: maxHp,
      invincibilityDuration: 0.25,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("BOSS_HURT", { amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });

    this.cooldownState = new BossCooldownState(this);
    this.patrolState = new BossPatrolState(this);
    this.meleeState = new BossMeleeState(this);
    this.attackState = new BossAttackState(this);
    this.telegraphState = new BossTelegraphState(this);
    this.lungeState = new BossLungeState(this);
    this.deadState = new BossDeadState(this);

    this.stateMachine = new StateMachine();
    this.stateMachine.changeState(this.cooldownState);

    this.unsubHurt = this.world.events.subscribe("BOSS_HURT", ({ amount, sourceX, sourceY, intensity }) => {
      this.hitAge = 0;
      this.spawnDamagePop(amount, sourceX, sourceY);
      this.handleHurtReaction(sourceX, sourceY, intensity);
    });
  }

  public update(dt: number) {
    this.updatePresentationClocks(dt);
    if (this.isDead) {
      if (!(this.stateMachine.getCurrentState() instanceof BossDeadState)) {
        this.stateMachine.changeState(this.deadState);
      }
      super.update(dt);
      return;
    }

    this.evaluatePhaseShifts();
    this.trackPlayer();

    if (this.physics.isGrounded) {
      this.targetRotation = Math.sign(this.velocity.x) * 0.1;
    } else {
      this.targetRotation = Math.sign(this.velocity.x) * Math.min(0.08, (Math.abs(this.velocity.x) / 1000) * 0.08);
    }

    this.stateMachine.update(dt);
    this.updateWeightTransferSlam(dt);

    this.checkPlayerContact();
    this.checkHazardContact();
    this.slideOffPitLedge(dt);

    super.update(dt);
  }

  /** Damage number at the contact point: the face of the body the blow came from. */
  private spawnDamagePop(amount: number, sourceX: number, sourceY: number) {
    if (amount <= 0) return;
    const pop = this.damagePops[this.nextDamagePop];
    this.nextDamagePop = (this.nextDamagePop + 1) % MAX_DAMAGE_POPS;
    const halfW = this.size.width / 2;
    const halfH = this.size.height / 2;
    const known = sourceX !== 0 || sourceY !== 0;
    const side = known ? (sourceX >= this.position.x ? 1 : -1) : -this.facingDirection || 1;
    pop.active = true;
    pop.amount = amount;
    // Knocked off the boss AWAY from the blow: the number never sits on the slash or its contact point.
    pop.side = -side;
    pop.age = 0;
    // Successive pops fan out slightly so a combo never stacks into one unreadable glyph.
    const fan = (this.nextDamagePop % 3) - 1;
    // Pops above the crown on the far side from the attacker, clear of the blade arc and impact flash.
    pop.x = this.position.x - side * halfW * 0.45 + fan * 12;
    // The later forms are taller (BossVisuals scales them up): clear their crowns too.
    const crown = this.currentPhase >= 3 ? 3.2 : this.currentPhase === 2 ? 2.6 : 2.3;
    pop.y = this.position.y - halfH * crown + fan * 6;
  }

  private updatePresentationClocks(dt: number) {
    this.visualTime += dt;
    this.phaseAge += dt;
    this.hitAge += dt;
    for (const pop of this.damagePops) {
      if (!pop.active) continue;
      pop.age += dt;
      if (pop.age >= DAMAGE_POP_LIFE) pop.active = false;
    }
    const state = this.stateMachine?.getCurrentState()?.stateName;
    const winding =
      !this.isDead &&
      (state === "TELEGRAPH" ||
        (state === "ATTACK" && this.attackState.isWindingUp) ||
        (state === "MELEE" && this.meleeState.isWindingUp));
    this.windupTime = winding ? this.windupTime + dt : 0;
    this.isWindingUpVisual = winding;

    const charge = winding ? Math.min(1, this.windupTime / 0.5) : 0;
    const phase = this.currentPhase;
    const orbitSpeed = (phase >= 3 ? 2.6 : phase === 2 ? 1.25 : 0.6) + charge * 2.6;
    const haloSpeed = (phase >= 3 ? 1.5 : phase === 2 ? 0.55 : 0.22) + charge * 1.4;
    this.orbitAngle = (this.orbitAngle + orbitSpeed * dt) % (Math.PI * 2);
    this.haloAngle = (this.haloAngle + haloSpeed * dt) % (Math.PI * 2);

    const ringTarget = !this.isDead && this.countShotsAround(RING_DIM_RADIUS) >= RING_DIM_SHOTS ? 1 : 0;
    this.ringDim += (ringTarget - this.ringDim) * Math.min(1, dt * (ringTarget > this.ringDim ? 14 : 5));
  }

  /** Hostile shots in flight within `radius` px of the boss (stops counting at RING_DIM_SHOTS). */
  private countShotsAround(radius: number): number {
    const shots = this.world.getProjectiles();
    const r2 = radius * radius;
    let n = 0;
    for (let i = 0; i < shots.length; i++) {
      const p = shots[i];
      if (!p.isActive || p.ownerId !== "boss") continue;
      const dx = p.position.x - this.position.x;
      const dy = p.position.y - this.position.y;
      if (dx * dx + dy * dy < r2 && ++n >= RING_DIM_SHOTS) break;
    }
    return n;
  }

  /**
   * Minion keep-out disc: the centre of the boss's DRAWN form and its radius plus clearance. Minion AI
   * steers around this and never parks inside it.
   */
  public getMinionExclusion(out: { x: number; y: number; r: number }): { x: number; y: number; r: number } {
    const p = this.currentPhase >= 3 ? 3 : this.currentPhase === 2 ? 2 : 1;
    out.x = this.position.x;
    out.y = this.position.y - Boss.FORM_CENTRE_RISE[p];
    out.r = Boss.FORM_RADIUS[p] + Boss.MINION_CLEARANCE;
    return out;
  }

  public get activeStateName(): string {
    return this.stateMachine.getCurrentState()?.stateName ?? "UNKNOWN";
  }

  public fireSingleShotAtPlayer() {
    const player = this.world.player;
    if (!player || player.isDead) return;

    const dx = player.position.x - this.position.x;
    const dy = player.position.y - this.position.y;
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (mag === 0) return;

    const dirX = dx / mag;
    const dirY = dy / mag;

    const muzzle = this.size.width / 2 + 10;
    this.world.spawnProjectile(
      this.position.x + dirX * muzzle,
      this.position.y + dirY * muzzle,
      dirX,
      dirY,
      "boss",
      1,
      250,
      10.0
    );
  }

  /** Called by WEIGHT_TRANSFER: the slam fires on the tick the boss touches down. */
  public armWeightTransferSlam() {
    this.slamArmed = true;
    this.slamAirTime = 0;
  }

  public resetCombatMemory() {
    this.recentAttackIds.length = 0;
    this.attackTurn = 0;
    this.lastUsedTurn = {};
    this.disarmSlam();
  }

  /** Cancel a pending WEIGHT_TRANSFER slam (phase breaks, retries) so it can never land unwarned. */
  public disarmSlam() {
    this.slamArmed = false;
    this.slamAirTime = 0;
    this.slamWarned = false;
  }

  private updateWeightTransferSlam(dt: number) {
    if (!this.slamArmed) return;
    if (!this.physics.isGrounded) {
      this.slamAirTime += dt;
      // Show where the slam will land while airborne and falling.
      if (this.velocity.y > 0 && this.slamAirTime > 0.2 && !this.slamWarned) {
        this.slamWarned = true;
        this.world.telegraphs.warn(
          { kind: "floor", x: this.position.x, y: 920, halfWidth: 260 },
          0.35
        );
      }
      if (this.slamAirTime > 3) this.slamArmed = false;
      return;
    }
    if (this.slamAirTime < 0.12) return;

    this.slamArmed = false;
    this.slamWarned = false;
    const footY = this.position.y + this.size.height / 2;
    this.world.events.publish("CAMERA_SHAKE", { amplitude: 20, duration: 0.4 });
    this.world.events.publishSpark(this.position.x, footY, 0, "hsl(15, 82%, 48%)", true, 20, "line");
    this.world.events.publishBlast(this.position.x, footY, "hsl(15, 82%, 48%)");
    this.world.events.publishDust(this.position.x, footY);
    this.world.audio.playBossLunge();

    const player = this.world.player;
    if (player) {
      const playerPhys = player.getComponent(PhysicsComponent);
      if (playerPhys) {
        playerPhys.disablePlatformCollisionTimer = 1.5;
      }
    }

    if (this.currentPhase >= 2) {
      for (const dir of [-1, 1]) {
        this.world.spawnProjectile(this.position.x + dir * (this.size.width / 2 + 6), footY - 14, dir, 0, "boss", 1, 340, 2.2, "hsl(15, 82%, 48%)", "swirl");
      }
    }
  }

  private evaluatePhaseShifts() {
    const hpRatio = this.health.currentHealth / this.health.maxHealth;

    if (hpRatio <= UNITS.BOSS_PHASE_3_HP_PCT && this.currentPhase < 3) {
      this.previousPhase = this.currentPhase;
      this.phaseAge = 0;
      this.currentPhase = 3;
      this.patrolSpeed = UNITS.BOSS_PATROL_SPEED_BASE * 1.75;
      this.lungeSpeed = UNITS.BOSS_LUNGE_SPEED_BASE * 1.15;
    } else if (hpRatio <= UNITS.BOSS_PHASE_2_HP_PCT && this.currentPhase < 2) {
      this.previousPhase = this.currentPhase;
      this.phaseAge = 0;
      this.currentPhase = 2;
      this.patrolSpeed = UNITS.BOSS_PATROL_SPEED_BASE * 1.3;
    }
  }

  private trackPlayer() {
    const player = this.world.player;
    const activeState = this.activeStateName;
    if (player && activeState !== "LUNGE") {
      const dirToPlayer = Math.sign(player.position.x - this.position.x);
      if (dirToPlayer !== 0) {
        this.facingDirection = dirToPlayer;
      }
    }
  }

  private checkPlayerContact() {
    const player = this.world.player;
    const activeState = this.activeStateName;
    if (!player || player.isDead) return;

    const playerHalfW = player.size.width / 2;
    const playerHalfH = player.size.height / 2;
    const bossHalfW = this.size.width / 2;
    const bossHalfH = this.size.height / 2;

    const isColliding =
      this.position.x + bossHalfW > player.position.x - playerHalfW &&
      this.position.x - bossHalfW < player.position.x + playerHalfW &&
      this.position.y + bossHalfH > player.position.y - playerHalfH &&
      this.position.y - bossHalfH < player.position.y + playerHalfH;

    if (isColliding) {
      const playerHealth = player.getComponent(HealthComponent);
      if (playerHealth) {
        const damageAmount = activeState === "LUNGE" || activeState === "MELEE" ? UNITS.BOSS_LUNGE_DAMAGE : UNITS.ENEMY_CONTACT_DAMAGE;
        const damaged = playerHealth.takeDamage(damageAmount);

        if (damaged) {
          const knockbackDir = Math.sign(player.position.x - this.position.x);
          player.velocity.x = (knockbackDir !== 0 ? knockbackDir : 1) * 500;
          player.velocity.y = -400;
        }
      }
    }
  }

  /**
   * Prime Aphelion is never wounded by its own crucible: the spikes reject it instead. It is flung back
   * out of the pit toward the nearer rim (no damage, no hit flash, so it never reads as hurt while it
   * is winding up an attack over the pit).
   */
  private checkHazardContact() {
    if (this.isDead || this.velocity.y < 0) return;
    const halfW = this.size.width / 2;
    const halfH = this.size.height / 2;
    for (const hazard of this.world.physicsWorld.hazards) {
      const touching =
        this.position.x + halfW > hazard.x &&
        this.position.x - halfW < hazard.x + hazard.width &&
        this.position.y + halfH > hazard.y &&
        this.position.y - halfH < hazard.y + hazard.height;
      if (!touching) continue;
      const toLeftRim = this.position.x - hazard.x;
      const toRightRim = hazard.x + hazard.width - this.position.x;
      this.velocity.y = -620;
      this.velocity.x = (toLeftRim < toRightRim ? -1 : 1) * 240;
      this.physics.isGrounded = false;
      setVec(this.visualScale, 0.86, 1.16);
      this.world.events.publishSpark(this.position.x, this.position.y + halfH, -Math.PI / 2, "hsl(350, 90%, 62%)", true, 10, "line");
      return;
    }
  }

  /**
   * A ledge the boss overhangs by more than half its body is not footing: it shuffles back onto the
   * floor so it never appears to stand on the spike tips.
   */
  private slideOffPitLedge(dt: number) {
    if (!this.physics.isGrounded || this.isDead || this.activeStateName === "LUNGE") return;
    const feetY = this.position.y + this.size.height / 2;
    for (const hazard of this.world.physicsWorld.hazards) {
      if (this.position.x <= hazard.x || this.position.x >= hazard.x + hazard.width) continue;
      if (Math.abs(feetY - hazard.y) > 6) continue;
      const toLeftRim = this.position.x - hazard.x;
      const toRightRim = hazard.x + hazard.width - this.position.x;
      this.position.x += (toLeftRim < toRightRim ? -1 : 1) * Math.min(220 * dt, Math.min(toLeftRim, toRightRim) + 1);
      return;
    }
  }

  /**
   * Hit reaction: a short knockback NUDGE away from the blade (not a hop), a squash on impact and a
   * recoil tilt. The visual kick (hitKickX/Y) shows the shove even while hit-stop freezes the sim.
   */
  public handleHurtReaction(sourceX: number, sourceY: number, intensity: number) {
    if (this.isDead) return;

    const known = sourceX !== 0 || sourceY !== 0;
    const dx = known ? this.position.x - sourceX : -this.facingDirection;
    const dy = known ? this.position.y - sourceY : 0;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const dirX = dist > 0 && dx !== 0 ? dx / dist : -this.facingDirection;
    const dirY = dist > 0 ? dy / dist : 0;

    this.hitKickX = dirX !== 0 ? Math.sign(dirX) : 1;
    this.hitKickY = Math.max(-0.6, Math.min(0.6, dirY));

    this.velocity.x = this.hitKickX * 150 * intensity;
    if (this.physics.isGrounded) {
      // A little lift so floor friction does not eat the nudge on the first tick.
      this.velocity.y = Math.min(this.velocity.y, -90 * intensity);
      this.physics.isGrounded = false;
    }

    // Compressed by the blow (narrower, taller): the struck flank pulls AWAY from the blade instead of
    // bulging toward the player standing next to it.
    setVec(this.visualScale, 1.0 - 0.08 * intensity, 1.0 + 0.08 * intensity);
    setVec(this.scaleVelocity, 6.0 * intensity, -8.0 * intensity);

    const rotImpulse = -this.hitKickX * 9.0 * intensity;
    this.applyAngularImpulse(rotImpulse);
  }

  public teardown() {
    if (this.unsubHurt) {
      this.unsubHurt();
    }
    super.teardown();
  }
}
