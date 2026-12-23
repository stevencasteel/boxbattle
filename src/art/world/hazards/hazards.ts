import type { Ctx } from "@/art/paper/pen";
import type { Game } from "@/game/game";
import type { HazardKind, HazardOf } from "@/game/world/hazards/hazards";
import { seen, type View } from "../view";
import { bowstring } from "./bowstring";
import { page } from "./page";
import { punch } from "./punch";
import { shears } from "./shears";

/** What each kind of hazard looks like, in the order they go on. How they behave is in game/world/hazards/. */
const LOOKS: { [K in HazardKind]: (ctx: Ctx, g: Game, h: HazardOf<K>) => void } = { page, shears, punch, string: bowstring };

export function hazards(ctx: Ctx, g: Game, v: View): void {
  for (const kind of Object.keys(LOOKS) as HazardKind[]) allOf(ctx, g, v, kind);
}

function allOf<K extends HazardKind>(ctx: Ctx, g: Game, v: View, kind: K): void {
  for (const h of g.hazards.ofKind(kind)) {
    const { x0, y0, x1, y1 } = h.span;
    if (seen(v, x0 - 60, y0 - 60, x1 - x0 + 120, y1 - y0 + 200)) LOOKS[kind](ctx, g, h);
  }
}
