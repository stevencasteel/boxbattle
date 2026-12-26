import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Game } from "@/game/game";
import { FACES } from "./faces";
import { progress } from "./progress";

/**
 * The stack: everybody in the box, one after another, on one set of edges. Whatever is broken when one of them goes down is
 * still broken when the next comes in. It begins and ends at the bottom of the box, and he tells you how long it took.
 */
export class Stack {
  on = false;
  /** Who it has got to. */
  at = 0;
  time = 0;
  /** It has just been done, in this long, and that was the best yet. For whoever is waiting to hear. */
  news: { time: number; best: boolean } | null = null;
  private edges: boolean[] = [];

  constructor(private readonly g: Game) {}

  clear(): void {
    this.on = false;
    this.at = this.time = 0;
  }

  begin(): void {
    this.clear();
    this.on = true;
    this.news = null;
    this.edges = [true, true, true, true];
    this.g.inside.leave(FACES[0].den.id);
  }

  /** In the room, with what you have left. */
  carryIn(): void {
    this.g.player.edges.forEach((_, i, all) => (all[i] = this.edges[i]));
  }

  /** One down. */
  next(): void {
    const { g } = this;
    this.edges = [...g.player.edges];
    this.at++;
    if (this.at < FACES.length) {
      g.inside.leave(FACES[this.at].den.id);
      return;
    }
    const { now } = progress;
    const best = now.stack === null || this.time < now.stack;
    if (best) now.stack = this.time;
    this.news = { time: this.time, best };
    progress.write();
    audio.inside.face(6);
    this.clear();
    g.play("turn", this.home(1.4));
  }

  /** That was the last edge. All the way back down. */
  *over(): Script {
    this.clear();
    yield* this.home(0.7);
  }

  private *home(s: number): Script {
    yield* wait(s);
    this.g.inside.leave("bottom");
  }
}
