import { audio } from "@/audio/audio";
import { FIGHTS } from "@/game/world/fights";
import type { King } from "./king";

/** Seconds it hangs before he notices. */
const HANGS = 0.6;

/**
 * The first point he ever taped on, which starts to go when there is one bar left in the last fight. He shoves it back
 * in the middle of whatever he is doing. It never happens while he is showing you something: that has to be about you.
 */
export class CrookedPoint {
  /** Seconds until it slips; or, below nothing, how long it has been hanging. */
  private grip = 3;

  constructor(private readonly k: King) {}

  /** Stuck back on, for now. */
  clear(): void {
    this.grip = 1;
  }

  update(dt: number): void {
    const { k } = this;
    const l = k.body.limbs[k.body.limbs.length - 1];
    if (k.fight < FIGHTS.length - 1 || !k.live || k.g.duel.hp > FIGHTS[k.fight].hp || l.away) return;
    if (this.grip > 0 && k.untilWarning < HANGS + 0.1) return;
    this.grip -= dt;
    if (this.grip > 0) return;
    l.slack = Math.min(1, -this.grip / 0.35);
    if (this.grip > -HANGS && !k.warning) return;
    l.slack = 0;
    l.v = 13;
    k.body.sizeV -= 1.2;
    this.grip = 1 + Math.random() * 1.5;
    audio.bells.clonk(k.x);
  }
}
