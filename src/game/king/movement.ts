import { audio } from "@/audio/audio";
import { FIGHTS } from "@/game/world/fights";
import type { At } from "@/game/world/wards";
import { IDLE } from "./body";
import type { King } from "./king";

/**
 * How the king gets about when no attack is moving him: the places he keeps to, how he drifts between them, and how
 * he gets away from anybody who keeps hitting him. An attack takes over by setting `king.drifting` to false.
 */
export class Movement {
  /** Hits in a row, and seconds left of getting away from them. */
  private pestered = 0;
  private dartFor = 0;

  constructor(private readonly k: King) {}

  /** Where he may go. Behind a shield he keeps out of the way of the bells. Without one he has to come down. */
  get spots(): readonly At[] {
    const { g, fight } = this.k;
    const { spots, aloof } = FIGHTS[fight];
    const { lesson, exposed } = g.shield;
    const { post } = g.duel;
    if (lesson) return [exposed ? [post[0], spots[1][1]] : post];
    return exposed ? spots : aloof;
  }

  get darting(): boolean {
    return this.dartFor > 0;
  }

  /**
   * Hit again. He won't stand there and be played like a drum: a few in a row and he is off across the room, and
   * whatever comes between here and there is the middle of the tune.
   */
  pester(): void {
    const { k } = this;
    if (k.face.dizzy > 0) return;
    if (++this.pestered < k.manner.patience || !k.drifting || k.pipes.length) return;
    this.pestered = 0;
    k.g.speech.mutter("drummed", 6);
    this.dartFor = 0.9;
    const { x } = k.g.player;
    [k.toX, k.toY] = [...this.spots].sort((a, b) => Math.abs(b[0] - x) - Math.abs(a[0] - x))[0];
    k.vx = (k.toX - k.x) * 4.5;
    k.vy = -260;
    k.body.spinSpeed = 9 * Math.sign(k.vx || 1);
    audio.king.rush();
  }

  /** Left alone for a moment. */
  forget(): void {
    this.pestered = 0;
  }

  /** Stop getting away. */
  stop(): void {
    this.dartFor = 0;
  }

  update(dt: number): void {
    const { drifting, warning, body } = this.k;
    // Whatever he starts next, he means it.
    this.dartFor = drifting && !warning ? Math.max(0, this.dartFor - dt) : 0;
    if (this.dartFor > 0) body.spinSpeed += (IDLE * Math.sign(body.spinSpeed) - body.spinSpeed) * 4 * dt;
    if (drifting) this.drift(dt);
  }

  /** Towards wherever he is going, bobbing, as if on a long spring. */
  private drift(dt: number): void {
    const { k } = this;
    const bob = Math.sin(k.g.time * 1.9) * 12;
    k.vx += ((k.toX - k.x) * 9 - k.vx * 5) * dt;
    k.vy += ((Math.max(this.belowWords, k.toY) + bob - k.y) * 9 - k.vy * 5) * dt;
  }

  /** He keeps out from behind his own words: as high as he may go just here. */
  private get belowWords(): number {
    const { x, r, g } = this.k;
    const { word: w } = g.speech;
    const under = w && !w.title && g.scene === "fight" && w.y < 200 && Math.abs(x - w.x) < w.hw + r * 1.6;
    return under ? w.y + w.hh + r * 1.9 : -Infinity;
  }
}
