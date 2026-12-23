import type { Script } from "@/engine/script";
import type { Game } from "@/game/game";
import type { King } from "@/game/king/king";

/**
 * One thing the king can do to you. To add one: write a file here that exports it, and put it in list.ts. Then name it
 * in a fight's `moves`, or in its `fury` if he should only do it once he has lost a bar (see world/fights.ts).
 */
export interface Attack {
  readonly name: string;
  /** He comes at you himself, and so can miss you. */
  readonly charges?: boolean;
  /** He must do it next, whatever the fight says. Leave it out for anything he picks for himself. */
  readonly due?: (g: Game) => boolean;
  /** What he does, a tick at a time. Whatever it leaves hold of is let go of for it: see `King.settle`. */
  readonly run: (k: King) => Script;
}
