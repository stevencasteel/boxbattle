import type { Game } from "../game";
import type { Ctx } from "./pen";
import { scraps } from "./scraps";

/** The six. Drawn just behind you. */
export function faces(ctx: Ctx, g: Game, _alpha: number): void {
  scraps(ctx, g);
}
