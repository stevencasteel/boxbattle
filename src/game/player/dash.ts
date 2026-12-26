import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { PLAYER as P } from "@/game/tuning";
import type { Player } from "./player";

/** The player's dash: straight, in any of eight directions, once until something gives it back. Nothing can hurt you in it. */
export class Dash {
  /** You have one to spend. */
  ready = true;
  /** Seconds left of this one. */
  left = 0;
  /** Seconds before there can be another. */
  private cooldown = 0;
  /** Which way it is going. */
  private dx = 1;
  private dy = 0;

  constructor(
    private readonly g: Game,
    private readonly p: Player
  ) {}

  get on(): boolean {
    return this.left > 0;
  }

  /** One would start if you asked now. */
  get can(): boolean {
    return this.ready && this.cooldown <= 0;
  }

  /** Going up; or down. */
  get rising(): boolean {
    return this.on && this.dy < 0;
  }

  get falling(): boolean {
    return this.on && this.dy > 0;
  }

  reset(): void {
    this.left = this.cooldown = 0;
  }

  stop(): void {
    this.left = 0;
  }

  cool(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
  }

  /** Off, if you can: the way the buttons say, or the way you are facing. */
  start(ax: number): boolean {
    if (!this.can) return false;
    const { p } = this;
    const { input, fx, wind, clock, backdrop } = this.g;
    const down = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
    const along = ax === 0 && down === 0 ? p.face : ax;
    const len = Math.hypot(along, down);
    const [dx, dy] = [along / len, down / len];
    [this.dx, this.dy] = [dx, dy];
    this.ready = false;
    this.left = P.dashTime;
    this.cooldown = P.dashCooldown + P.dashTime;
    p.vx = dx * P.dashSpeed;
    p.vy = dy * P.dashSpeed;
    if (Math.abs(dx) > Math.abs(dy)) p.pose.squash(1.4, 0.68);
    else p.pose.squash(0.7, 1.36);
    p.pose.roll = 0;
    fx.streaks.push({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, life: 1, color: backdrop.theme.player });
    clock.freeze(0.035);
    wind.push(p.x - dx * 40, p.y - dy * 40, dx * 900, dy * 900, 200);
    // Inside the box it is the page that makes the noise.
    if (!this.g.inside.on) audio.player.dash();
    return true;
  }

  /** One tick of it. As it ends it leaves you some of its speed. */
  update(dt: number): void {
    const { p } = this;
    this.left -= dt;
    if (this.left < 0.08 && this.left + dt >= 0.08) this.g.wind.push(p.x, p.y, p.vx * 0.7, p.vy * 0.7, 170);
    if (this.left > 0) return;
    p.vx = this.dx * P.speed * 1.15;
    p.vy = this.dy * (this.dy < 0 ? 470 : 600);
  }
}
