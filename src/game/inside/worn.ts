import type { Game } from "@/game/game";
import type { FaceId } from "./faces";
import { progress } from "./progress";
import type { Side } from "./side";

/**
 * What the faces you have won are for. You wear two of them, one on each side of you, and each of them is something you can do
 * for as long as that side of you is showing: so going through is changing hands as well. They hang on the wall at the bottom of
 * the box, and you strike one to put it on.
 *
 *   corrugate   PUNCH's     a dash that sets off from here bites whatever it goes past
 *   workbasket  the SHEARS' a longer blade
 *   board       COMPASS's   the blade goes all the way round you
 *   spill       BLOT's      what you strike here you strike on the other side as well
 *   post        the STAMP's down is heavier: it hurts more, and you come off it higher
 *   lid         the HAND's  hold the jump, and you come down as slowly as paper does
 */
export const wearing = (g: Game): FaceId | null => (g.inside.on ? progress.worn[g.inside.page.side] : null);

/** Put it on, on this side. If it was on the other, they change places. */
export function wear(face: FaceId, side: Side): void {
  const { worn } = progress;
  const from = side === "front" ? "back" : "front";
  if (worn[from] === face) worn[from] = worn[side];
  worn[side] = face;
  progress.write();
}

/** How much longer the blade is, and how it is with the rest of them. */
export const WORN = {
  long: 1.38,
  /** Half of how far it reaches when it goes all the way round. */
  round: 104,
  /** What a blow from above does, and how much higher it sends you. */
  heavy: 3,
  spring: 1.1,
  /** What a bite does. */
  bite: 2,
  /** Units a second, coming down. */
  drift: 190,
} as const;
