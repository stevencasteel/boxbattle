import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { Carton } from "@/game/story/carton";
import { BONE, INK, INSIDE, mix } from "@/game/palette";
import { FACES } from "./faces";

/** Seconds that each part of a deal ends at. */
export const DEAL = {
  /** The room you were in is folded up, twice, and is a card. */
  folded: 0.6,
  /** It is put with the ones you have done. */
  put: 0.95,
  /** The next is off the top and over here, */
  drawn: 1.35,
  /** and has been turned over, for you to see who it is. */
  shown: 1.65,
  held: 2.15,
  /** And it is opened out, all round you. */
  open: 2.65,
} as const;
/** And of what there is instead, when there aren't any more of them: they are all dealt out flat, folded up round you, and it is stamped. */
export const MADE = {
  /** The first of them sets off, */
  laid: 1.1,
  /** the sides go up, */
  up: 2.15,
  /** the lid comes over, */
  shut: 2.95,
  /** and that is how long it took. */
  stamped: 3.4,
  done: 4.9,
} as const;
/** Where it is made, and how large. */
export const BOX = { x: 500, floor: 640, size: 210 } as const;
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
  /** There is a room coming out of it, and things have begun to happen in that. */
  opening = false;
  /** There are no more of them. */
  readonly last: boolean;
  /** What they are made into. */
  readonly box: Carton;

  constructor(
    private readonly g: Game,
    /** Which of them is next. */
    readonly at: number,
    readonly edges: readonly boolean[],
    readonly bare: boolean,
    /** How long it has been so far. */
    readonly time: number,
    /** Be in the next room; or back at the bottom, if there isn't one. */
    private readonly arrive: () => void
  ) {
    this.first = at === 0;
    this.last = at >= FACES.length;
    this.box = new Carton(g);
    this.box.card = bare ? mix(INSIDE.bottom.wall, INK, 0.1) : mix(BONE, [255, 252, 244], 0.6);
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
    const was = this.t;
    const by = DT * (this.t > DEAL.folded && g.inside.stack.eager ? HURRY : 1);
    this.t += by;
    const now = (s: number) => was < s && this.t >= s;
    if (now(0.02)) audio.paper.fold(500);
    if (now(0.3)) audio.paper.fold(500);
    if (now(DEAL.put)) audio.inside.land(this.first ? 500 : 240, 0.35);
    if (this.last) {
      this.make(now, by);
      return;
    }
    if (now(DEAL.put + 0.08)) audio.paper.turnPage(700);
    if (now(DEAL.shown)) {
      audio.inside.land(500, 0.9);
      g.fx.shake(6, 0, 1);
    }
    if (now(DEAL.held)) {
      audio.paper.unfold(this.at, 500);
      this.opening = true;
      this.arrive();
      // You are out here until it is flat.
      g.player.away = true;
    }
    if (!this.opening || this.t < DEAL.open) return;
    g.player.away = false;
    g.inside.stack.table = null;
  }

  /** All of them, out flat in a cross, and up round you. */
  private make(now: (s: number) => boolean, by: number): void {
    const { g, box } = this;
    // It has a good way to go in a short time.
    box.update(by * 2);
    if (now(MADE.laid)) {
      box.lay(Array.from({ length: 6 }, (_, i) => [218 + Math.sin(i * 2) * 8, 730 - i * 14]));
      Object.assign(box, { x: BOX.x, size: BOX.size });
      for (const [i, s] of box.sheets.entries()) s.t = -i * 0.1;
      audio.paper.turnPage(240);
    }
    // Once the front of it is up, you are one of the things that are in it.
    if (now(MADE.up + 0.39)) Object.assign(box.you, { in: true, x: 0, to: 0, up: 0.2, want: 0.2, lookY: -0.6 });
    if (now(MADE.up + 0.5)) box.you.want = 0.55;
    if (now(MADE.shut)) box.you.want = -0.6;
    for (const [k, i] of [1, 2, 3, 4].entries())
      if (now(MADE.up + k * 0.13)) {
        box.to[i] = 1;
        audio.story.raiseSide(k + 1);
        g.fx.shake(2, 0, 1);
      }
    if (now(MADE.shut)) {
      box.cover = 1;
      audio.story.raiseSide(5);
      box.jog(4);
    }
    if (now(MADE.stamped)) {
      box.you.in = false;
      box.jog(8);
      g.fx.shake(12, 0, 1);
      audio.inside.land(500, 1);
      audio.inside.face(6);
    }
    if (now(MADE.done)) this.arrive();
  }
}
