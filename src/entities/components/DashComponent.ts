import { IEntityComponent } from "@/entities/EntityComponent";
import { BaseEntity } from "@/entities/BaseEntity";
import { TrigLUT } from "@/core/TrigLUT";
import { UNITS } from "@/core/Units";

export interface GhostFrame {
  x: number;
  y: number;
  opacity: number;
  /** Visual squash/stretch captured at spawn so each afterimage keeps the dash pose. */
  scaleX: number;
  scaleY: number;
}

/**
 * Afterimages kept on screen at once (newest last). One every 3 ticks ≈ 56px apart at dash speed, so
 * each one is a DISCRETE square with clear air between it and the next (never a smear), 3–4 per dash.
 */
const MAX_GHOSTS = 4;
const GHOST_INTERVAL = 3 / 60;
const GHOST_START_OPACITY = 0.9;
const GHOST_FADE_PER_SEC = 2.1;
/** Afterimages are the player's pure square (slightly smaller), not the stretched dash pose. */
const GHOST_SCALE = 0.9;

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

  private ghostPool: GhostFrame[] = [];
  private readonly dashSpeed: number = UNITS.PLAYER_DASH_SPEED;

  public setup(owner: BaseEntity): void {
    this.owner = owner;
  }

  private recycleGhost(index: number) {
    const g = this.ghosts[index];
    // Preserve age order (newest last): shift down instead of swap-remove.
    for (let i = index; i < this.ghosts.length - 1; i++) this.ghosts[i] = this.ghosts[i + 1];
    this.ghosts.pop();
    if (this.ghostPool.length < MAX_GHOSTS * 2) this.ghostPool.push(g);
  }

  private spawnGhost(x: number = this.owner.position.x, y: number = this.owner.position.y, opacity = GHOST_START_OPACITY, scaleX = GHOST_SCALE, scaleY = GHOST_SCALE) {
    if (this.ghosts.length >= MAX_GHOSTS) this.recycleGhost(0);
    const g = this.ghostPool.pop() ?? { x: 0, y: 0, opacity: 0, scaleX: 1, scaleY: 1 };
    g.x = x;
    g.y = y;
    g.opacity = opacity;
    g.scaleX = scaleX;
    g.scaleY = scaleY;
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
        this.spawnGhost();
        this.ghostSpawnTimer += GHOST_INTERVAL;
        if (this.ghostSpawnTimer < 0) this.ghostSpawnTimer = GHOST_INTERVAL;

        // Green exhaust streaks peeling off the trailing edge.
        this.owner.world.events.publishSpark(
          this.owner.position.x - this.dashDirectionX * (this.owner.size.width / 2 + 24),
          this.owner.position.y - this.dashDirectionY * (this.owner.size.height / 2 + 24) + (TrigLUT.random() * 16 - 8),
          TrigLUT.atan2(this.dashDirectionY, this.dashDirectionX) + Math.PI + (TrigLUT.random() * 0.3 - 0.15),
          "hsl(142, 100%, 74%)",
          false,
          1,
          "line"
        );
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
    this.ghostSpawnTimer = 0;

    // Dash-start burst: a green shock ring + a cone of streaks kicked out behind the player.
    const ox = this.owner.position.x;
    const oy = this.owner.position.y;
    this.burstAge = 0;
    this.burstX = ox;
    this.burstY = oy;
    this.burstDirX = directionX;
    this.burstDirY = directionY;

    // Seed two afterimages behind the launch point at afterimage spacing, so the dash reads as a burst
    // of speed from its very first (freeze-)frame; real afterimages replace these oldest-first.
    const spacing = this.dashSpeed * GHOST_INTERVAL;
    for (let k = 2; k >= 1; k--) {
      this.spawnGhost(ox - directionX * spacing * k, oy - directionY * spacing * k, 0.94 - k * 0.16);
    }
    // Launch kick: streaks thrown out BEHIND the launch point only (nothing ever drawn over the body;
    // no white ring — the crescent burst itself is drawn by PlayerFxRenderer behind the player).
    const back = TrigLUT.atan2(-directionY, -directionX);
    this.owner.world.events.publishSpark(ox - directionX * 44, oy - directionY * 44, back, "hsl(142, 100%, 72%)", false, 8, "line");
    this.owner.world.events.publishSpark(ox - directionX * 48, oy - directionY * 48, back, "hsl(140, 100%, 86%)", false, 5, "spark");

    this.owner.world.events.publish("PLAYER_DASHED", { direction: directionX });
  }

  public resetDashCharge(): void {
    if (!this.canDash) {
      this.canDash = true;
      this.owner.world.events.publish("PLAYER_DASH_RECHARGED", undefined);
    }
  }
}
