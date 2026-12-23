import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";

/**
 * The thing in the O, on the title. Every letter struck wakes it a little more, and once it is awake it looks at
 * you, and strains, and shakes the O it is in. Leave it alone long enough and it stirs by itself.
 */
export class Sleeper {
  /** 0 closed, 1 open. */
  eye = 0;
  /** How badly it wants out of there, 0 to 1. */
  stir = 0;
  /** How far through a heartbeat it is, and when the last one was. */
  private beat = 0;
  throbbed = -9;
  /** Seconds it has been left alone. */
  private idle = 0;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.eye = this.stir = this.idle = this.beat = 0;
  }

  /** A letter has been struck. */
  nudge(): void {
    this.stir = Math.min(1, this.stir + 0.34);
  }

  update(): void {
    const { arena, player, fx, time } = this.g;
    this.idle += DT;
    if (this.idle > 9 && this.stir < 0.5) this.stir += DT * 0.4;
    const { stir } = this;
    this.eye += ((stir ? 0.4 + 0.6 * stir : 0) - this.eye) * Math.min(1, 8 * DT);
    const o = arena.bells.find((b) => b.letter === "O");
    if (!o || stir < 0.3) return;
    if (stir >= 1) o.av += (Math.random() - 0.5) * 1.1;
    const was = this.beat;
    this.beat = (was + DT * (0.35 + 0.75 * stir)) % 1;
    if (this.beat >= was) return;
    this.throbbed = time;
    o.sqV -= 2 + 2.6 * stir;
    o.av += (o.x > player.x ? -1 : 1) * 1.5 * stir;
    // The ones next to it feel that.
    for (const b of arena.bells) if (b !== o && Math.hypot(b.x - o.x, b.y - o.y) < 200) b.av += Math.sign(b.x - o.x) * 0.7 * stir;
    fx.shake(2.4 * stir);
    audio.player.land(0.4 + 0.6 * stir);
  }
}
