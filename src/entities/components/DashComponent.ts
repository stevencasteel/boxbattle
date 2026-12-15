import { IEntityComponent } from "@/entities/EntityComponent";
import { BaseEntity } from "@/entities/BaseEntity";
import { TrigLUT } from "@/core/TrigLUT";
import { UNITS } from "@/core/Units";

export interface GhostFrame {
  /** Body centre at spawn (world px). */
  x: number;
  y: number;
  opacity: number;
  /** Relative size of the afterimage square (1 = the 40px body). */
  scale: number;
  /** Grounded afterimages sit on the floor line (bottom-anchored); airborne ones are centred. */
  feet: boolean;
}

/**
 * Afterimages kept on screen at once (newest last). One every 3 ticks ≈ 56px apart at dash speed, so
 * each one is a DISCRETE square with ~20px of clear air to the next (never a smear).
 */
const MAX_GHOSTS = 5;
const GHOST_INTERVAL = 3 / 60;
const GHOST_START_OPACITY = 0.9;
const GHOST_FADE_PER_SEC = 2.1;
/** Afterimages are the player's pure square (slightly smaller), not the stretched dash pose. */
const GHOST_SCALE = 0.86;
/**
 * Launch afterimages seeded behind the launch point (centre spacing, px): the dash reads as a burst of
 * speed from its first (freeze-)frame. Each is smaller and fainter than the one ahead of it.
 */
const SEED_OFFSETS: ReadonlyArray<number> = [56, 104, 148];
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
    for (let i = 0; i < MAX_GHOSTS * 2; i++) this.ghostPool.push({ x: 0, y: 0, opacity: 0, scale: 1, feet: false });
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

  private spawnGhost(x: number, y: number, opacity: number, scale: number, feet: boolean) {
    if (this.ghosts.length >= MAX_GHOSTS) this.recycleGhost(0);
    const g = this.ghostPool.pop() ?? { x: 0, y: 0, opacity: 0, scale: 1, feet: false };
    g.x = x;
    g.y = y;
    g.opacity = opacity;
    g.scale = scale;
    g.feet = feet;
    this.ghosts.push(g);
  }

  public update(dt: number): void {
    if (this.dashCooldown > 0) {
      this.dashCooldown -= dt;
    }
    this.burstAge += dt;

    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.opacity -= dt * GHOST_FADE_PER_SEC;
      if (g.opacity <= 0) this.recycleGhost(i);
    }

    if (this.isDashing) {
      this.dashTimer -= dt;
      this.owner.velocity.x = this.dashDirectionX * this.dashSpeed;
      this.owner.velocity.y = this.dashDirectionY * this.dashSpeed;

      this.ghostSpawnTimer -= dt;
      if (this.ghostSpawnTimer <= 1e-6) {
        this.spawnGhost(this.owner.position.x, this.owner.position.y, GHOST_START_OPACITY, GHOST_SCALE, this.isGrounded());
        this.ghostSpawnTimer += GHOST_INTERVAL;
        if (this.ghostSpawnTimer < 0) this.ghostSpawnTimer = GHOST_INTERVAL;
      }

      if (this.dashTimer <= 0) {
        this.isDashing = false;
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
    for (let k = SEED_OFFSETS.length; k >= 1; k--) {
      const gx = ox - directionX * SEED_OFFSETS[k - 1];
      const gy = oy - directionY * SEED_OFFSETS[k - 1];
      const scale = GHOST_SCALE - 0.09 * k;
      const r = halfW * scale;
      if (gx - r < INNER_MIN || gx + r > INNER_MAX || gy - halfH < INNER_MIN || gy + halfH * (grounded ? 1 : scale) > INNER_FLOOR + 1) continue;
      this.spawnGhost(gx, gy, GHOST_START_OPACITY + 0.02 - 0.14 * k, scale, grounded);
    }
    // The first real afterimage marks the launch point itself (hidden behind the body until it moves
    // off); the next one waits for the first dash tick (which still integrates the pre-dash velocity)
    // plus the usual interval, so the whole trail keeps one even spacing.
    this.spawnGhost(ox, oy, GHOST_START_OPACITY, GHOST_SCALE, grounded);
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
