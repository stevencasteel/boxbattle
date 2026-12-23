import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import { FLOOR, L, R } from "@/game/tuning";

/** The middle of one, lying flat. */
const LAID = FLOOR - 9;
/** Seconds one rings with the note of its bell before it goes. */
const SHIVER = 0.11;

/** One plate of the king's shield, and where it has got to. Plate `i` goes with note `i` of the melody: see shield.ts. */
export class Plate {
  /** Where it lies when it isn't on him, and which way up. */
  x = 0;
  y = 0;
  a = 0;
  private vx = 0;
  private vy = 0;
  private va = 0;
  /** It came off where you could see it, and is lying there still. */
  lies = false;
  /** How much of the way home it has come, 0 to 1. */
  creep = 0;
  /** Shivering, because it is about to go. */
  rattle = 0;
  /** How hard it is ringing with the note of its own bell, 0 to 1: up until it goes, and then dying away. */
  ringing = 0;
  /** Is it on its way to going? */
  private answering = false;
  /** How much it stirs because you are beside the bell that would have it off, 0 to 1. */
  stir = 0;
  /** Seconds since it last got home. */
  since = 9;

  /** `on`: round him, where it belongs. */
  constructor(public on: boolean) {}

  /** Its own note, from across the room. */
  answer(): void {
    this.answering = this.on;
  }

  /** It never came to anything. */
  calm(): void {
    this.answering = false;
  }

  /** `near` is how near you are to its bell. Whether it has rung itself to pieces. */
  tremble(near: number): boolean {
    this.stir += (near - this.stir) * (1 - Math.exp(-10 * DT));
    this.ringing = this.answering ? Math.min(1, this.ringing + DT / SHIVER) : Math.max(0, this.ringing - DT * 3);
    return this.answering && this.ringing >= 1;
  }

  /** Off, from here, this way and this fast. `lies` is whether you can see where it goes. */
  knockOff([x, y]: readonly [number, number], a: number, out: number, speed: number, lies: boolean): void {
    this.on = this.answering = false;
    this.x = x;
    this.y = y;
    this.a = a;
    this.vx = Math.cos(out) * speed;
    this.vy = Math.sin(out) * speed * 0.6 - 260;
    this.va = (Math.cos(out) < 0 ? -1 : 1) * 7;
    this.lies = lies;
    this.creep = 0;
  }

  /** Click. */
  putBack(): void {
    this.on = true;
    this.lies = false;
    this.creep = this.rattle = this.since = 0;
    audio.player.land(0.8);
  }

  /** Down it goes; it lands, skips once or twice, and ends up flat. */
  tumble(): void {
    if (!this.lies) return;
    this.vy += 1900 * DT;
    this.x += this.vx * DT;
    if (this.x < L + 44 || this.x > R - 44) this.vx = (this.x < 500 ? 1 : -1) * Math.abs(this.vx) * 0.5;
    this.y += this.vy * DT;
    this.a += this.va * DT;
    if (this.y < LAID) return;
    this.y = LAID;
    if (this.vy > 200) audio.player.land(0.25);
    this.vy = this.vy > 200 ? this.vy * -0.34 : 0;
    this.vx *= this.vy ? 0.6 : Math.exp(-7 * DT);
    this.va *= 0.5;
    if (!this.vy) this.a += (Math.round(this.a / Math.PI) * Math.PI - this.a) * (1 - Math.exp(-16 * DT));
  }
}
