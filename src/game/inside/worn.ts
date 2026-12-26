import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { FaceId } from "./faces";
import { progress } from "./progress";
import type { Side } from "./side";

/**
 * What the faces you have won are for. You wear two of them, one on each side of you, and each of them is something you can do
 * for as long as that side of you is showing: so going through is changing hands as well. They hang on the wall at the bottom of
 * the box, and you strike one to put it on, and again to put it back.
 *
 *   corrugate   PUNCH's     a dash that sets off from here bites whatever it goes past on this side
 *   workbasket  the SHEARS' a longer blade, and the very tip of it cuts twice
 *   board       COMPASS's   the blade goes all the way round you, and not so far in front
 *   spill       BLOT's      what you strike here you strike on the other side as well
 *   post        the STAMP's down from high up is heavier: it hurts more, and you come off it higher
 *   lid         the HAND's  hold the jump, and you come down as slowly as paper does
 *
 * And there is one rule for what they do together: going through, you carry what you had on over to the other side, for one
 * stroke. Whatever is on you there, that stroke has both of them in it.
 */
export const wearing = (g: Game): FaceId | null => (g.inside.on ? progress.worn[g.inside.page.side] : null);

/** Is this one of what you can do at the moment, because you have it on, or because you have just brought it through with you? */
export const has = (g: Game, face: FaceId): boolean => wearing(g) === face || g.inside.carried.face === face;

/** What you have brought through with you, until you strike something with it, or it is too long ago. */
export class Carried {
  face: FaceId | null = null;
  /** Seconds left of it. */
  left = 0;
  /** Seconds before PUNCH's can bite anybody again. */
  chew = 0;

  take(face: FaceId | null): void {
    this.face = face;
    this.left = face ? WORN.carry : 0;
  }

  update(): void {
    this.chew = Math.max(0, this.chew - DT);
    if (this.face && (this.left -= DT) <= 0) this.face = null;
  }
}

/** Put it on, on this side. If it was on the other, they change places; and if it is on this one already, it goes back on the wall. */
export function wear(face: FaceId, side: Side): void {
  const { worn } = progress;
  const from = side === "front" ? "back" : "front";
  if (worn[side] === face) worn[side] = null;
  else {
    if (worn[from] === face) worn[from] = worn[side];
    worn[side] = face;
  }
  progress.write();
}

/** How much longer the blade is, and how it is with the rest of them. */
export const WORN = {
  /** Seconds that what you had on comes with you. */
  carry: 1.2,
  long: 1.38,
  /** As far as this it is only a long blade. Past it is the tip. */
  tip: 1.16,
  /** Half of how far it reaches when it goes all the way round. */
  round: 90,
  /** What a blow from above does, how much higher it sends you, and how far you have to have come down for it. */
  heavy: 3,
  spring: 1.1,
  drop: 190,
  /** What a bite does, and what there is of it in the next stroke. */
  bite: 2,
  nibble: 1,
  /** Seconds it takes to get through one before there can be another. A brad is no mouthful. */
  chew: 3,
  /** Units a second, coming down. */
  drift: 190,
} as const;
