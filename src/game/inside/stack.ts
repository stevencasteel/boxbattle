import { wait, type Script } from "@/engine/script";
import type { Game } from "@/game/game";
import { FACES } from "./faces";
import { progress } from "./progress";
import { Table } from "./table";

/** How it went, for whoever is waiting to hear. */
export interface News {
  /** How many of them went down, and whether that was all of them. */
  got: number;
  all: boolean;
  /** In how long, and whether nobody has been quicker. */
  time: number;
  best: boolean;
  /** And what it was until then. */
  was: number | null;
  /** On one edge, with nothing on. */
  bare: boolean;
}

/**
 * The stack: everybody in the box, one after another, on one set of edges. Whatever is broken when one of them goes down is
 * still broken when the next comes in. It begins and ends at the bottom of the box, and he tells you how long it took.
 *
 * Between one and the next the room is folded up as a card, and put with the ones you have beaten; see table.ts. And if there was
 * nothing on either side of you when it was dealt, it is dealt the other side up: one edge, and none of them mended.
 */
export class Stack {
  on = false;
  bare = false;
  /** Who it has got to. */
  at = 0;
  time = 0;
  news: News | null = null;
  /** The cards are out. Nothing else goes on until they aren't. */
  table: Table | null = null;
  private edges: boolean[] = [];

  /** Whatever it is, a little quicker than usual; and a good deal quicker, for somebody who is holding something down. */
  *hurried(s: Script, rate: number): Script {
    for (let owed = 0; ; yield)
      for (owed += this.eager ? rate * 2.2 : rate; owed >= 1; owed--) if (s.next().done) return;
  }

  /** They would like to get on. */
  get eager(): boolean {
    const { held } = this.g.input;
    return held.jump || held.slash || held.dash;
  }

  constructor(private readonly g: Game) {}

  clear(): void {
    this.on = this.bare = false;
    this.at = this.time = 0;
    this.table = null;
  }

  /** Is there somebody here with nothing on, who has done it once already? */
  get daring(): boolean {
    const { now, worn } = progress;
    return now.stack !== null && !worn.front && !worn.back;
  }

  begin(): void {
    const { daring } = this;
    this.clear();
    this.on = true;
    this.bare = daring;
    this.news = null;
    // What Unbreakable saves you from now on is counted against the time.
    this.g.run.spared = false;
    this.edges = [true, !daring, !daring, !daring];
    this.deal();
  }

  /** In the room, with what you have left. */
  carryIn(): void {
    this.g.player.edges.forEach((_, i, all) => (all[i] = this.edges[i]));
  }

  /** The next card. It is the room when it has been turned over, and has opened out. After the last there is something else to do with them. */
  private deal(): void {
    const { g } = this;
    this.table = new Table(g, this.at, this.edges, this.bare, this.time, () =>
      this.at < FACES.length ? g.inside.arrive(FACES[this.at].den.id) : g.play("turn", this.home(0))
    );
    // Nobody is doing anything until then.
    g.play("turn", wait(0));
  }

  /** One down. */
  next(): void {
    const { g } = this;
    this.edges = [...g.player.edges];
    this.at++;
    this.deal();
    if (this.at < FACES.length) return;
    const { now } = progress;
    const which = this.bare ? "bare" : "stack";
    const was = now[which];
    const best = !g.run.spared && (was === null || this.time < was);
    if (best) now[which] = this.time;
    this.news = { got: this.at, all: true, time: this.time, best, was, bare: this.bare };
    progress.write();
  }

  /** That was the last edge. Back to where you began. */
  *over(): Script {
    this.news = { got: this.at, all: false, time: this.time, best: false, was: null, bare: this.bare };
    yield* this.home(0.7);
  }

  private *home(s: number): Script {
    yield* wait(s);
    // There is a table to be put away as well, or there may be.
    if (this.table) yield* this.g.falls.shut(true, 0.3);
    this.clear();
    this.g.inside.leave("bottom", "again");
  }
}
