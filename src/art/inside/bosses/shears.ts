/** THE SHEARS: each of the two on its own, or the pair of them riveted together again. */

import { blade, bladeOutline, bladePieces, pointed } from "./blade";
import { puppet, puppetOutline } from "./puppet";
import type { Ctx } from "@/art/paper/pen";
import type { BladePose, Figure, ShearsPose } from "@/game/inside/bosses/poses";
import type { Theme } from "@/game/palette";

/**
 * Together, the first of `blades` says where the rivet is and which way they point, and `joined` how far they are open about
 * that. Each still has an eye of its own.
 */
function pair({ blades, joined }: ShearsPose, time: number) {
  const [first] = blades;
  // If there is only one left, he has the other one's half as well.
  const second: BladePose = blades[1] ?? { ...first, which: first.which ? 0 : 1 };
  const a = pointed(first);
  const half = joined! / 2;
  const under = bladePieces(
    { ...second, face: first.face, tilt: first.tilt, gone: first.gone, hurt: first.hurt, side: first.side },
    a + half,
    time,
    { flip: true },
    3
  );
  const over = bladePieces(first, a - half, time, { flip: false });
  return { first, all: [...under.all, ...over.all], eyes: [under.eye, over.eye] };
}

/** Apart, each is on a side of his own. Together they are one. */
export const couple = ({ blades, joined }: ShearsPose): (Figure & ShearsPose)[] =>
  joined === null ? blades.map((b) => ({ ...b, blades: [b], joined })) : [{ ...blades[0], blades, joined }];

export function shears(ctx: Ctx, s: ShearsPose, time: number, th: Theme): void {
  if (s.joined === null) {
    for (const p of s.blades) blade(ctx, p, time, th);
    return;
  }
  const { first, all, eyes } = pair(s, time);
  puppet(ctx, first, th, all, eyes);
}

/** Only where they would be cut out. */
export function shearsOutline(ctx: Ctx, s: ShearsPose, th: Theme): void {
  if (s.joined === null) {
    for (const p of s.blades) bladeOutline(ctx, p, th);
    return;
  }
  const { first, all } = pair(s, 0);
  puppetOutline(ctx, first, th, all);
}
