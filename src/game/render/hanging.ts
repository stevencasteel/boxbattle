import type { Game } from "../game";
import type { Theme } from "../palette";
import type { Ctx } from "./pen";
import type { Look } from "./scenery";

/** Whatever hangs in the scenery and moves by itself, over the sheet it belongs to. Called straight after each is laid. */
export function hanging(_ctx: Ctx, _g: Game, _th: Theme, _depth: "far" | "mid" | "near" | "front", _look: Look): void {}
