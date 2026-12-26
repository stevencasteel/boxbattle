import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import { clock } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import type { Spot } from "../room";
import { progress } from "../progress";
import type { Side } from "../side";
import type { Met, Thing } from "./thing";

/** Seconds the top one stands up for, once it has been knocked; and how soon after that it can be knocked again. */
const STANDS = 3.5;
const SOON = 0.3;

/**
 * Six cards in a pile on the floor, once you have all of them. Strike it, and the top one stands up to see who that was. Strike it
 * again, and they are dealt. Nobody has ever done that by accident.
 */
export class Pile implements Thing {
  readonly kind = "pile";
  readonly side = "both" as const;
  readonly x: number;
  readonly y: number;
  /** Knocked, and settling again. */
  a = 0;
  av = 0;
  /** What he has written on the wall over it: the quickest, and the quickest on one edge; and the last one, crossed out. */
  readonly times: { text: string; out: boolean }[];
  private dealt = false;
  /** Seconds left of standing up, and how far up it is. */
  private stands = 0;
  up = 0;

  constructor(
    private readonly g: Game,
    at: Spot
  ) {
    [this.x, this.y] = [at.x, at.y];
    const { stack, bare } = progress.now;
    const { news } = g.inside.stack;
    const line = (t: number | null, mine: boolean) => [
      ...(t === null ? [] : [{ text: clock(t), out: false }]),
      ...(mine && news?.best && news.was !== null ? [{ text: clock(news.was), out: true }] : []),
    ];
    this.times = [...line(stack, !news?.bare), ...line(bare, !!news?.bare)];
  }

  /** They are the other way up, for somebody who has come with nothing on. */
  get bare(): boolean {
    return this.g.inside.stack.daring;
  }

  update(dt: number): void {
    this.av += (-120 * this.a - 7 * this.av) * dt;
    this.a += this.av * dt;
    this.stands = Math.max(0, this.stands - dt);
    this.up += ((this.stands ? 1 : 0) - this.up) * (1 - Math.exp(-(this.stands ? 14 : 7) * dt));
  }

  inReach(b: Box): boolean {
    return !this.dealt && inBox(this.x, this.y - 24, 34, b);
  }

  strike(b: Box, dir: Dir, _: Side): Met | null {
    if (!this.inReach(b)) return null;
    const { g } = this;
    this.av += (g.player.face || 1) * (dir === "side" ? 8 : 4);
    const met: Met = { x: this.x, y: this.y - 24, give: 1, sound: "mote" };
    if (!this.stands) {
      this.stands = STANDS;
      audio.paper.unfold(2, this.x);
      return met;
    }
    if (this.stands > STANDS - SOON) return met;
    this.dealt = true;
    for (let i = 0; i < 6; i++) g.fx.scrap(this.x, this.y - 30, -Math.PI / 2 + (Math.random() - 0.5) * 1.8, 700, 30, g.backdrop.theme.text);
    audio.paper.turnPage(this.x - g.cam.x);
    g.inside.stack.begin();
    return met;
  }

  bounds(): Box {
    return { x0: this.x - 60, x1: this.x + 60, y0: this.y - 90, y1: this.y + 20 };
  }
}
