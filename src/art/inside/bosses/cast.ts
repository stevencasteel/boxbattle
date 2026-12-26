import type { Ctx } from "@/art/paper/pen";
import type { Boss, BossId } from "@/game/inside/bosses/boss";
import type { Figure } from "@/game/inside/bosses/poses";
import { on, type Side } from "@/game/inside/side";
import type { Theme } from "@/game/palette";
import { blot, blotOutline, blots } from "./blot";
import { compass, compassOutline } from "./compass";
import { glove, gloveOutline, gloves } from "./hands";
import { punch, punchOutline } from "./punch";
import { couple, shears, shearsOutline } from "./shears";
import { stamp, stampOutline } from "./stamp";

/** Who draws whom: on your side of the page, and on the other. Each only knows its own pose, and the boss is who knows which that is. */
interface Drawn {
  it: (ctx: Ctx, pose: never, time: number, th: Theme) => void;
  outline: (ctx: Ctx, pose: never, th: Theme) => void;
  /** There is more than one of them, and each is on a side of its own: which there are to draw. */
  each?: (pose: never) => readonly Figure[];
}

const CAST: Record<BossId, Drawn> = {
  punch: { it: punch, outline: punchOutline },
  shears: { it: shears, outline: shearsOutline, each: couple },
  compass: { it: compass, outline: compassOutline },
  blot: { it: blot, outline: blotOutline, each: blots },
  stamp: { it: stamp, outline: stampOutline },
  hand: { it: glove, outline: gloveOutline, each: gloves },
};

/** `x, y` is where they are between ticks. */
export function boss(ctx: Ctx, b: Boss, time: number, th: Theme, side: Side, x: number, y: number): void {
  const { it, outline, each } = CAST[b.id];
  const pose = { ...(b.pose as Figure), x, y };
  for (const p of each?.(pose as never) ?? [pose])
    if (on(p.side, side)) it(ctx, p as never, time, th);
    else outline(ctx, p as never, th);
}
