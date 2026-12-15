import { IEntityComponent } from "@/entities/EntityComponent";
import { BaseEntity } from "@/entities/BaseEntity";
import { TrigLUT } from "@/core/TrigLUT";
import { UNITS } from "@/core/Units";

export interface GhostFrame {
  /** Body centre at spawn (world px). */
  x: number;
  y: number;
  /** Seconds since spawn (sim time). Launch seeds start pre-aged. */
  age: number;
  /** Grounded afterimages sit on the floor line (bottom-anchored); airborne ones are centred. */
  feet: boolean;
}

/**
 * Dash afterimages are hollow mint echoes, never solid squares (the player is the only perfect square):
 * each shrinks 100% -> 60% and fades 0.5 -> 0 over GHOST_LIFE, and the whole trail is killed on the
 * tick the dash ends (nothing lingers once `isDashing` is false).
 */
export const GHOST_LIFE = 0.12;
export const GHOST_ALPHA0 = 0.5;
export const GHOST_SCALE_END = 0.6;
/** One echo every 2 ticks (~37px apart at dash speed): 3-4 tapering outlines on screen mid-dash. */
const GHOST_INTERVAL = 2 / 60;
const MAX_GHOSTS = 8;
/**
 * Launch echoes seeded behind the launch point (centre spacing px, pre-age s): the dash reads as a burst
 * of speed from its first (freeze-)frame. Pre-aged, so each is already smaller and fainter.
 */
const SEED_OFFSETS: ReadonlyArray<number> = [38, 76, 112];
const SEED_AGES: ReadonlyArray<number> = [0.0, 0.02, 0.04];
/** Arena interior (world px): seeds never land inside the walls, floor or ceiling. */
const INNER_MIN = 40;
const INNER_MAX = 960;
const INNER_FLOOR = 920;

export class DashComponent implements IEntityComponent {
  public owner!: BaseEntity;

  public isDashing: boolean = false;
  public dashTimer: number = 0;
  public dashCooldown: number = 0;
  public canDash: boolean = true;
  public dashDirectionX: number = 1;
  public dashDirectionY: number = 0;
  public ghosts: GhostFrame[] = [];
  public ghostSpawnTimer: number = 0;

  // --- Dash-start burst presentation (sim-time; read by PlayerFxRenderer) ---
  public burstAge: number = 99;
  public burstX: number = 0;
  public burstY: number = 0;
  public burstDirX: number = 1;
  public burstDirY: number = 0;
  /** Launched from the ground: the burst also kicks a skid of floor sparks. */
  public burstGrounded: boolean = false;

  private ghostPool: GhostFrame[] = [];
  private readonly dashSpeed: number = UNITS.PLAYER_DASH_SPEED;

  public setup(owner: BaseEntity): void {
    this.owner = owner;
    // Pool pre-filled at construction: the first dash allocates nothing.
    for (let i = 0; i < MAX_GHOSTS * 2; i++) this.ghostPool.push({ x: 0, y: 0, age: 0, feet: false });
  }

  private recycleGhost(index: number) {
    const g = this.ghosts[index];
    // Preserve age order (newest last): shift down instead of swap-remove.
    for (let i = index; i < this.ghosts.length - 1; i++) this.ghosts[i] = this.ghosts[i + 1];
    this.ghosts.pop();
    if (this.ghostPool.length < MAX_GHOSTS * 2) this.ghostPool.push(g);
  }

  private isGrounded(): boolean {
    return !!this.owner.physics?.isGrounded;
  }

  private spawnGhost(x: number, y: number, age: number, feet: boolean) {
    if (this.ghosts.length >= MAX_GHOSTS) this.recycleGhost(0);
    const g = this.ghostPool.pop() ?? { x: 0, y: 0, age: 0, feet: false };
    g.x = x;
    g.y = y;
    g.age = age;
    g.feet = feet;
    this.ghosts.push(g);
  }

  /** Kills the whole trail at once (dash ended or was interrupted). */
  private clearGhosts() {
    for (let i = this.ghosts.length - 1; i >= 0; i--) this.recycleGhost(i);
  }

  public update(dt: number): void {
    if (this.dashCooldown > 0) {
      this.dashCooldown -= dt;
    }
    this.burstAge += dt;

    // The trail only exists while dashing: an interrupted dash (hit, wall, cancel) takes it with it.
    if (!this.isDashing && this.ghosts.length > 0) this.clearGhosts();
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.age += dt;
      if (g.age >= GHOST_LIFE) this.recycleGhost(i);
    }

    if (this.isDashing) {
      this.dashTimer -= dt;
      this.owner.velocity.x = this.dashDirectionX * this.dashSpeed;
      this.owner.velocity.y = this.dashDirectionY * this.dashSpeed;

      this.ghostSpawnTimer -= dt;
      if (this.ghostSpawnTimer <= 1e-6) {
        this.spawnGhost(this.owner.position.x, this.owner.position.y, 0, this.isGrounded());
        this.ghostSpawnTimer += GHOST_INTERVAL;
        if (this.ghostSpawnTimer < 0) this.ghostSpawnTimer = GHOST_INTERVAL;
      }

      if (this.dashTimer <= 0) {
        this.isDashing = false;
        // Kill the trail the moment the dash ends.
        this.clearGhosts();
        if (this.dashDirectionX !== 0) {
          this.owner.velocity.x = this.dashDirectionX * this.dashSpeed * 0.65;
          if (this.owner.recoilTimer !== undefined) {
            this.owner.recoilTimer = 0.18;
          }
        }
        if (this.dashDirectionY !== 0) {
          this.owner.velocity.y = this.dashDirectionY * this.dashSpeed * 0.40;
        }
      }
    }
  }

  public triggerDash(directionX: number, directionY: number): void {
    this.isDashing = true;
    this.dashTimer = UNITS.DASH_DURATION;
    this.dashCooldown = UNITS.DASH_COOLDOWN;
    this.canDash = false;
    this.dashDirectionX = directionX;
    this.dashDirectionY = directionY;

    const ox = this.owner.position.x;
    const oy = this.owner.position.y;
    const grounded = this.isGrounded() && directionY >= 0;
    this.burstAge = 0;
    this.burstX = ox;
    this.burstY = oy;
    this.burstDirX = directionX;
    this.burstDirY = directionY;
    this.burstGrounded = grounded;

    // Seed afterimages behind the launch point (furthest first, so age order stays newest-last): the
    // dash reads as a burst of speed from its very first freeze-frame; real afterimages along the path
    // replace these oldest-first.
    const halfW = this.owner.size.width / 2;
    const halfH = this.owner.size.height / 2;
    this.clearGhosts();
    for (let k = SEED_OFFSETS.length; k >= 1; k--) {
      const gx = ox - directionX * SEED_OFFSETS[k - 1];
      const gy = oy - directionY * SEED_OFFSETS[k - 1];
      const r = halfW;
      if (gx - r < INNER_MIN || gx + r > INNER_MAX || gy - halfH < INNER_MIN || gy + halfH > INNER_FLOOR + 1) continue;
      this.spawnGhost(gx, gy, SEED_AGES[k - 1], grounded);
    }
    // The first real afterimage marks the launch point itself (hidden behind the body until it moves
    // off); the next one waits for the first dash tick (which still integrates the pre-dash velocity)
    // plus the usual interval, so the whole trail keeps one even spacing.
    this.spawnGhost(ox, oy, 0, grounded);
    this.ghostSpawnTimer = GHOST_INTERVAL + 1 / 60;

    // Launch kick: streaks thrown out BEHIND the launch point only (nothing is ever drawn over the body).
    const back = TrigLUT.atan2(-directionY, -directionX);
    const events = this.owner.world.events;
    events.publishSpark(ox - directionX * 30, oy - directionY * 30, back, "hsl(142, 100%, 70%)", false, 6, "line");
    if (grounded) {
      // Floor skid: a puff of dust where the square pushed off.
      events.publishDust(ox - directionX * 12, oy + halfH);
    }

    events.publish("PLAYER_DASHED", { direction: directionX });
  }

  public resetDashCharge(): void {
    if (!this.canDash) {
      this.canDash = true;
      this.owner.world.events.publish("PLAYER_DASH_RECHARGED", undefined);
    }
  }
}
