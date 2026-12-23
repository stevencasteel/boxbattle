import { audio } from "@/audio/audio";
import { lerp } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import type { At } from "@/game/world/wards";
import { IDLE } from "./body";
import type { King } from "./king";
import { Orbit } from "./orbit";

/**
 * How the king gets about when no attack is moving him: the places he keeps to, how he drifts between them, and how
 * he gets away from anybody who keeps hitting him. In the last fight he goes round an orbit instead. An attack takes
 * over by setting `king.drifting` to false.
 */
export class Movement {
  /** Hits in a row, and seconds left of getting away from them. */
  private pestered = 0;
  private dartFor = 0;

  /** Round the sun, if that is how he goes about in this fight, and whether he is on it. */
  private orbit: Orbit | null = null;
  private circling = false;
  /** How firmly that has hold of him: gently, to begin with, wherever he comes to it from. In a second. */
  private grip = 0;
  /** And which way it had him going, a tick ago. */
  private pull: At = [0, 0];

  constructor(private readonly k: King) {}

  /** For a new fight. */
  clear(): void {
    const { orbit } = FIGHTS[this.k.fight];
    this.orbit = orbit ? new Orbit(orbit) : null;
    this.circling = false;
  }

  /** Back on his orbit, if he has one: at the nearest place, or falling to the `far` end of it. Whether he has. */
  circle(far = false): boolean {
    const { orbit } = this;
    if (!orbit || (this.circling && !far)) return !!orbit;
    this.join(orbit, far);
    this.circling = true;
    return true;
  }

  private join(orbit: Orbit, far = false): void {
    const { x, y, g } = this.k;
    if (far) orbit.startFar();
    else orbit.join(x, y, g.shield.exposed);
    this.grip = 0;
  }

  /** Off it, and stay about here until told otherwise. */
  leave(): void {
    this.circling = false;
  }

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
    const { darting } = this;
    this.dartFor = drifting && !warning ? Math.max(0, this.dartFor - dt) : 0;
    if (this.dartFor > 0) body.spinSpeed += (IDLE * Math.sign(body.spinSpeed) - body.spinSpeed) * 4 * dt;
    if (!drifting) return;
    if (!this.orbit || !this.circling || this.darting) this.drift(dt);
    else {
      if (darting) this.join(this.orbit);
      this.goRound(this.orbit, dt);
    }
  }

  /** Kept to his orbit by a spring that knows where it is about to be, so that he is really on it, and not cutting the corners. */
  private goRound(orbit: Orbit, dt: number): void {
    const { k, pull } = this;
    const [x, y] = orbit.at;
    orbit.update(k.g.shield.exposed, dt);
    [k.toX, k.toY] = orbit.at;
    const go: At = [(k.toX - x) / dt, (k.toY - y) / dt];
    const settled = this.grip > 0;
    const w = lerp(2.6, 7, this.grip);
    this.grip = Math.min(1, this.grip + dt);
    k.vx += ((x - k.x) * w * w + (go[0] - k.vx) * 2 * w) * dt + (settled ? go[0] - pull[0] : 0);
    k.vy += ((Math.max(this.belowWords, y) - k.y) * w * w + (go[1] - k.vy) * 2 * w) * dt + (settled ? go[1] - pull[1] : 0);
    this.pull = go;
    audio.king.orbit(orbit.speed, k.x);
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
