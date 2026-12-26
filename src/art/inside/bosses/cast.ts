import type { Ctx } from "@/art/paper/pen";
import type { Boss, BossId } from "@/game/inside/bosses/boss";
import type { Figure } from "@/game/inside/bosses/poses";
import type { Theme } from "@/game/palette";
import { blot, blotOutline } from "./blot";
import { compass, compassOutline } from "./compass";
import { hand, handOutline } from "./hand";
import { punch, punchOutline } from "./punch";
import { shears, shearsOutline } from "./shears";
import { stamp, stampOutline } from "./stamp";

/** Who draws whom: on your side of the page, and on the other. Each only knows its own pose, and the boss is who knows which that is. */
interface Drawn {
  it: (ctx: Ctx, pose: never, time: number, th: Theme) => void;
  outline: (ctx: Ctx, pose: never, th: Theme) => void;
}

const CAST: Record<BossId, Drawn> = {
  punch: { it: punch, outline: punchOutline },
  shears: { it: shears, outline: shearsOutline },
  compass: { it: compass, outline: compassOutline },
  blot: { it: blot, outline: blotOutline },
  stamp: { it: stamp, outline: stampOutline },
  hand: { it: hand, outline: handOutline },
};

/** `x, y` is where they are between ticks. */
export function boss(ctx: Ctx, b: Boss, time: number, th: Theme, here: boolean, x: number, y: number): void {
  const pose = { ...(b.pose as Figure), x, y } as never;
  if (here) CAST[b.id].it(ctx, pose, time, th);
  else CAST[b.id].outline(ctx, pose, th);
}
