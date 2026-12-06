import { IWorld, IEntity, IPhysicsWorld, IProjectile, Rectangle, IEventBus, IAudioManager, IInputProvider } from "./Interfaces";
import { PhysicsWorld } from "./PhysicsWorld";
import { ObjectPool } from "./ObjectPool";
import { Projectile } from "@/entities/Projectile";
import { TelegraphSystem } from "./TelegraphSystem";

export class World implements IWorld {
  public telegraphs: TelegraphSystem = new TelegraphSystem();
  public pogoPostRects: Rectangle[] = [];
  public player: IEntity | null = null;
  public boss: IEntity | null = null;
  public minions: IEntity[] = [];
  public physicsWorld: IPhysicsWorld;
  public projectilePool: ObjectPool<Projectile> | null = null;
  public events: IEventBus;
  public audio: IAudioManager;
  public input: IInputProvider;

  constructor(solids: Rectangle[], hazards: Rectangle[], onewayPlatforms: Rectangle[], events: IEventBus, audio: IAudioManager, input: IInputProvider) {
    this.physicsWorld = new PhysicsWorld(solids, hazards, onewayPlatforms);
    this.events = events;
    this.audio = audio;
    this.input = input;
  }

  public getProjectiles(): readonly IProjectile[] {
    if (!this.projectilePool) return [];
    return this.projectilePool.getActive();
  }

  public releaseProjectile(proj: IProjectile): void {
    if (this.projectilePool) {
      this.projectilePool.release(proj as Projectile);
    }
  }

  public spawnProjectile(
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
  ): IProjectile {
    if (!this.projectilePool) {
      throw new Error("Projectile pool not initialized on World.");
    }
    return this.projectilePool.get(
      x,
      y,
      dirX,
      dirY,
      ownerId,
      damage,
      speed,
      lifespan,
      this,
      customColor,
      kind
    );
  }
}
