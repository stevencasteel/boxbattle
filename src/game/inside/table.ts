import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { FACES } from "./faces";

/** Seconds that each part of a deal ends at. */
export const DEAL = {
  /** The room you were in is folded up, twice, and is a card. */
  folded: 0.6,
  /** It is put with the ones you have done. */
  put: 1,
  /** The next is off the top and over here, */
  drawn: 1.45,
  /** and has been turned over, for you to see who it is. */
  shown: 1.7,
  held: 2.4,
  /** And it is opened out, all round you. */
  open: 3,
} as const;
/** How much quicker it goes, for somebody who would like to get on. */
const HURRY = 2.6;

/**
 * Between one of them and the next. Everything is folded away but you: the ones you have beaten on one side, the ones there still
 * are on the other, and what you have left, as large as it goes. art/inside/table.ts draws it.
 */
export class Table {
  t = 0;
  /** Whether what is folded up first is one of them, or only the bottom of the box. */
  readonly first: boolean;
  private made = false;

  constructor(
    private readonly g: Game,
    /** Which of them is next. */
    readonly at: number,
    readonly edges: readonly boolean[],
    readonly bare: boolean,
    /** Be in the next room. */
    private readonly arrive: () => void
  ) {
    this.first = at === 0;
    audio.band.still();
  }

  /** How many there are of them. */
  readonly all = FACES.length;

  /** How far through one part of it: 0 before, and 1 after. */
  part(from: number, to: number): number {
    return clamp((this.t - from) / (to - from));
  }

  update(): void {
    const { g } = this;
    const { held } = g.input;
    const was = this.t;
    this.t += DT * (this.t > DEAL.folded && (held.jump || held.slash || held.dash) ? HURRY : 1);
    const now = (s: number) => was < s && this.t >= s;
    if (now(0.02)) audio.paper.fold(500);
    if (now(0.3)) audio.paper.fold(500);
    if (now(DEAL.put)) audio.inside.land(this.first ? 500 : 240, 0.35);
    if (now(DEAL.put + 0.08)) audio.paper.turnPage(700);
    if (now(DEAL.shown)) {
      audio.inside.land(500, 0.9);
      g.fx.shake(6, 0, 1);
    }
    if (now(DEAL.held)) {
      audio.paper.unfold(this.at, 500);
      this.made = true;
      this.arrive();
      // You are out here until it is flat.
      g.player.away = true;
    }
    if (!this.made || this.t < DEAL.open) return;
    g.player.away = false;
    g.inside.stack.table = null;
  }
}
