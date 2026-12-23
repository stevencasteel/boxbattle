import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Bell } from "@/game/world/bells/bell";

/** When the first note of it is played to you, and how long between one and the next. */
const START = 0.8;
const BEAT = 0.52;

/**
 * Some of his bells only go in order. The thing behind you plays it through first, each piece and the bell that
 * is its own. After that it is up to you; and if you hesitate, the next one puts its hand up.
 */
export class Tune {
  /** Seconds since this shield came up; and since the last of the tune was played, or rung. */
  private heard = 0;
  private lost = 0;
  private was: Bell | undefined;

  constructor(private readonly g: Game) {}

  begin(): void {
    this.heard = 0;
  }

  /** The bells it is played on, first to last. */
  private get bells(): Bell[] {
    return this.g.arena.bells.filter((b) => b.nth && !b.going).sort((a, b) => a.nth - b.nth);
  }

  /** The next of them, if there are any left to play. */
  get due(): Bell | undefined {
    return this.bells.find((b) => !this.g.melody.lit.includes(b.marks[0]));
  }

  update(): void {
    const { bells, due } = this;
    if (!bells.length) return;
    const { melody, instruments } = this.g;
    const was = this.heard;
    this.heard += DT;
    const fresh = due === bells[0];
    bells.forEach((b, k) => {
      const at = START + k * BEAT;
      const [i] = b.marks;
      if (fresh && was < at && this.heard >= at) {
        audio.bells.preview(k, melody.ward.n, b.x);
        instruments.play(i, 190);
        b.ring = 0.8;
        b.sqV = 3;
      }
      if (fresh && this.heard > at && this.heard < at + 0.42) instruments.now.glow[i] = 1;
      const told = melody.lit.includes(i) || (b === due && this.lost > 0.9);
      b.tag += ((told ? 1 : 0) - b.tag) * (1 - Math.exp(-11 * DT));
    });
    if (due !== this.was || this.heard < START + bells.length * BEAT) this.lost = 0;
    this.was = due;
    this.lost += DT;
  }
}
