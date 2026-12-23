import type { Script } from "@/engine/script";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { wait } from "@/engine/script";
import { lunge } from "./lunge";
import { skip } from "./skip";

/** A bounce, to get above you, and before you have had time to be pleased about that, straight at you. */
function* feint(k: King): Script {
  const { body } = k;
  // He looks where he isn't going. The amber doesn't lie; it is the first time that he has.
  k.face.look = { lid: 0.3, pupil: 0.9, at: [Math.sign(k.x - k.g.player.x) || 1, -0.3] };
  yield* skip(k, 1, false);
  k.face.look = null;
  k.face.pupil = 0.5;
  body.spinSpeed = 1;
  yield* wait(0.08 / k.tempo);
  yield* lunge(k, 1);
}

/** One thing, and then another. */
export const FEINT = [{ name: "feint", charges: true, run: feint }] as const satisfies readonly Attack[];
