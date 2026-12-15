import type { TelegraphSystem } from "./TelegraphSystem";
import { IEntityComponent } from "@/entities/EntityComponent";

export type GameEventMap = {
  LOAD_STAGE: { stageIndex: number };
  PLAYER_HURT: { amount: number; currentHealth: number; maxHealth: number };
  BOSS_HURT: { amount: number; currentHealth: number; maxHealth: number; sourceX: number; sourceY: number; intensity: number };
  MINION_HURT: { id: string; amount: number; currentHealth: number; maxHealth: number; sourceX: number; sourceY: number; intensity: number };
  PLAYER_HEALED: { amount: number; currentHealth: number; maxHealth: number };
  PLAYER_JUMPED: void;
  PLAYER_DASHED: { direction: number };
  PLAYER_POGOED: void;
  PLAYER_ATTACKED: { direction: "side" | "up" | "down" };
  PLAYER_PROJECTILE_FIRED: { level: 1 | 2; dirX: number; dirY: number };
  HEALING_CHARGES_CHANGED: { charges: number };
  DETERMINATION_CHANGED: { determination: number };
  DIALOGUE_TRIGGERED: { speaker: "player" | "boss"; text: string };
  /** Optional (dirX, dirY): a directional kick along that vector instead of an omni-directional shake. */
  CAMERA_SHAKE: { amplitude: number; duration: number; dirX?: number; dirY?: number };
  HIT_STOP: { duration: number };
  BOSS_DEFEATED: { x: number; y: number };
  GAME_OVER: void;
  VICTORY: void;
  CLEAR_DIALOGUES: void;
  SPAWN_SPARKS: { x: number; y: number; angle: number; color?: string; radial?: boolean; count?: number; turbulence?: number; shape?: "spark" | "line" };
  SPAWN_DUST: { x: number; y: number; direction?: "horizontal" | "vertical" };
  SPAWN_BLAST: { x: number; y: number; color: string };
  /** Composite one-shot effects (impact starbursts, explosion bursts, debris) built by the ParticleSystem. */
  SPAWN_FX: { kind: FxKind; x: number; y: number; angle: number; color: string; scale: number };
  PLAYER_DROPPED: void;
  PLAYER_LANDED: void;
  HEAL_START: void;
  HEAL_CANCEL: void;
  HEAL_UPDATE: { timer: number };
  HEAL_COMPLETE: void;
  PLAYER_SPIKED: { x: number };
  BOSS_PHASE_SHIFT: void;
  MINION_SPAWNING: void;
  MINION_DISSOLVING: void;
  PLAYER_DASH_RECHARGED: void;
  BOSS_SWIPED: void;
  BOSS_TELEGRAPH: void;
  BOSS_LUNGED: void;
  CHARGE_START: void;
  CHARGE_UPDATE: { timer: number };
  CHARGE_STOP: void;
  CHARGE_MAXED: void;
  CHARGE_CANCEL: void;
  REQUEST_RETRY: void;
  REQUEST_MENU: void;
  PLATFORM_IMPACT: { platform: Rectangle; velocityY: number; massMultiplier: number };
  STATE_PROJECTED: { playerHP: number; bossHP: number; healingCharges: number; determination: number };
  RECORD_LOSS: void;
  RECORD_WIN: void;
  SESSION_RESET: void;
  /** Force-pause (window blur / host iframe pause). Unlike the P key this never toggles. */
  PAUSE_REQUEST: void;
};

export type EventCallback<T> = (payload: T) => void;

export enum EntityStatus {
  SPAWNING = "SPAWNING",
  ACTIVE = "ACTIVE",
  DYING = "DYING",
  DEAD = "DEAD",
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Composite effect presets:
 * - impact: melee/contact hit at the contact point (small white flash <= 1.2x the player for <= 3 frames,
 *   streaks radiating along `angle`, i.e. away from the attacker, chips in `color`)
 * - burst: explosion (flash, double ring, streaks, embers)
 * - pop: minion chain-pop on boss death (burst in `color` plus white-hot shell)
 * - embers: slow rising/falling hot embers
 * - debris: spinning shards with gravity
 * - shockwave: launch ring for radial boss patterns (flash, expanding ring, radial streaks)
 * - fizzle: a hostile shot dying on a wall / timing out (tiny flash and three short streaks)
 */
/**
 * `commit`: an attack's commit punch at the boss core (1-2 frame white flash, red-hot afterglow,
 * white -> red ring burst). `wallhit`: a hostile shot dying on cover (spark burst off the wall).
 */
export type FxKind = "impact" | "burst" | "pop" | "embers" | "debris" | "shockwave" | "fizzle" | "commit" | "wallhit";

/** `star`: a crisp four-point contact glint (rotation = tilt, radius = arm length). */
export type ParticleShape = "spark" | "dust" | "ring" | "line" | "streak" | "flash" | "ember" | "shard" | "star";

/** Pooled render particle. All fields are always populated by the ParticleSystem. */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  shape: ParticleShape;
  drag: number;
  startColor: string;
  endColor: string;
  /** Interned ColorBank ids for start/end colours (avoids string work while rendering). */
  startColorId: number;
  endColorId: number;
  /** Downward acceleration in px/s^2. */
  gravity: number;
  rotation: number;
  spin: number;
  /** Ring/flash: final radius. Streak: length scale. */
  radius: number;
  /** Additive ("lighter") compositing. */
  additive: boolean;
}

export interface ITransform {
  position: Vector2D;
  previousPosition: Vector2D;
  velocity: Vector2D;
  size: { width: number; height: number };
}

export interface ISpringVisuals {
  visualScale: Vector2D;
  targetVisualScale: Vector2D;
  scaleVelocity: Vector2D;
  rotation: number;
  targetRotation: number;
  rotationVelocity: number;
  previousRotation: number;
  squashPivot: "center" | "feet";
}

export interface IRenderable {
  draw(ctx: CanvasRenderingContext2D, alpha?: number): void;
}

export interface IEntity extends ITransform {
  id: string;
  isDead: boolean;
  status: EntityStatus;
  world: IWorld;
  update(dt: number): void;
  teardown(): void;
  addComponent<T extends IEntityComponent>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    componentClass: new (...args: any[]) => T,
    component: T,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dependencies?: Record<string, any>
  ): T;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getComponent<T extends IEntityComponent>(componentClass: new (...args: any[]) => T): T | null;
  startDeathSequence?(): void;
  registerDamageDealt?(): void;
}

export interface IProjectile extends IEntity {
  isActive: boolean;
  ownerId: "player" | "boss";
  damage: number;
  /**
   * Ring blades ("arc" kind): the angular share of the ring this shot covers (radians) and the launch
   * radius it left from, so the renderer can size the tangential blade to the ring's current radius.
   * 0 for every other shot (reset on activation).
   */
  arcSpan: number;
  arcR0: number;
  /**
   * Distance (px) credited to the motion trail as if already flown: shots that spawn in open air
   * (column bars slamming down) streak from their first frame. 0 = trail bounded by the real flight.
   */
  trailCredit: number;
}

export interface IDamageable {
  takeDamage(amount: number): boolean;
  isInvincible(): boolean;
  isFlashing(): boolean;
  currentHealth: number;
  maxHealth: number;
}

export interface IPhysicsBody {
  isGrounded: boolean;
  isOnWallLeft: boolean;
  isOnWallRight: boolean;
  gravity: number;
}

export interface IPhysicsWorld {
  solids: Rectangle[];
  hazards: Rectangle[];
  onewayPlatforms: Rectangle[];
  isOverlapping(x: number, y: number, width: number, height: number, rects: Rectangle[]): boolean;
  getOverlapCandidates(
    x: number,
    y: number,
    width: number,
    height: number,
    type: "solid" | "platform" | "hazard",
    outResult?: Rectangle[]
  ): Rectangle[];
  rebuild(solids: Rectangle[], hazards: Rectangle[], onewayPlatforms: Rectangle[]): void;
}

export interface IEventPublisher {
  publish(event: string, payload: unknown): void;
  publishSpark(
    x: number,
    y: number,
    angle: number,
    color?: string,
    radial?: boolean,
    count?: number,
    shape?: "spark" | "line",
    turbulence?: number
  ): void;
  publishDust(x: number, y: number, direction?: "horizontal" | "vertical"): void;
  publishBlast(x: number, y: number, color: string): void;
}

export interface IEntityFactory {
  getProjectiles(): readonly IProjectile[];
  releaseProjectile(proj: IProjectile): void;
  spawnProjectile(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    ownerId: "player" | "boss",
    damage: number,
    speed: number,
    lifespan: number,
    customColor?: string,
    kind?: string
  ): IProjectile;
}

export interface IWorld extends IEntityFactory {
  telegraphs: TelegraphSystem;
  /** Rects of the pogo posts in the current arena layout. */
  pogoPostRects: Rectangle[];
  player: IEntity | null;
  boss: IEntity | null;
  minions: IEntity[];
  physicsWorld: IPhysicsWorld;
  events: IEventBus;
  audio: IAudioManager;
  input: IInputProvider;
}

export interface IEventBus {
  subscribe<K extends string>(event: K, callback: (payload: K extends keyof GameEventMap ? GameEventMap[K] : unknown) => void): () => void;
  publish<K extends string>(event: K, payload: K extends keyof GameEventMap ? GameEventMap[K] : unknown): void;
  publishSpark(x: number, y: number, angle: number, color?: string, radial?: boolean, count?: number, shape?: "spark" | "line", turbulence?: number): void;
  publishDust(x: number, y: number, direction?: "horizontal" | "vertical"): void;
  publishBlast(x: number, y: number, color: string): void;
  /** Zero-allocation SPAWN_FX helper. */
  publishFx(kind: FxKind, x: number, y: number, angle: number, color: string, scale?: number): void;
}

export interface IAudioManager {
  registerCoordinateProviders(getPlayerX: () => number, getBossX: () => number, getMinionX: (id: string) => number): void;
  stopHealDrone(): void;
  stopChargeDrone(): void;
  playHitConfirm(): void;
  playErrorTick(): void;
  playPlayerExplosion(): void;
  playBossExplosion(): void;
  playDashRecharge(): void;
  playBossTelegraph(): void;
  playBossLunge(): void;
  playBossSwipe(): void;
  playBossPhaseShift(x?: number): void;
  playMenuConfirm(): void;
  playMenuBack(): void;
  playSelectTick(): void;
  stopCrowdSounds?(): void;
  playCrowdVictory?(): void;
  playCrowdDefeat?(): void;
}

export type Action = "MOVE_LEFT" | "MOVE_RIGHT" | "MOVE_UP" | "MOVE_DOWN" | "JUMP" | "ATTACK" | "DASH";

export interface IInputProvider {
  update(): void;
  postUpdate(): void;
  isPauseJustPressed(): boolean;
  triggerHapticFeedback(strength: "light" | "medium" | "heavy"): void;
  isPressed(action: Action): boolean;
  isJustPressed(action: Action): boolean;
  cleanup(): void;
}
