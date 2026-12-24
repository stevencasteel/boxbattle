import { clamp } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { audio } from "@/audio/audio";
import type { Shot } from "@/game/court/shots";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { hold, throwLimb, throwPath, towardPlayer, warn, untilGone } from "./common";

/** One at a time, each at you, on the beat. Anyone who can count can send them all back. */
function* volley(k: King, count: number): Script {
  const { g, body } = k;
  const mine: Shot[] = [];
  for (let n = 0; n < count; n++) {
    let a = 0;
    let far = 0;
    yield* warn(
      k,
      n ? 0.7 : 0.9,
      () => {
        a = towardPlayer(k);
        // Just past you, wherever you are.
        far = clamp(Math.hypot(g.player.y - k.y, g.player.x - k.x) + 60, 330, 720);
        return [throwPath(k, a, far)];
      },
      (_, locked, pose) => {
        if (locked) hold(k);
        body.stretchAxis = a;
        body.stretchTo = -0.2 * pose;
        // The one that is going, out in front; the rest of him tucked in behind.
        body.limbsTo = 1 - 0.25 * pose;
        body.cock(new Set([body.limbToward(a)]), 0.75 * pose);
      },
      0.55
    );
    const i = body.limbToward(a);
    k.drifting = true;
    body.cock();
    body.limbsTo = 1;
    if (i < 0) break;
    mine.push(throwLimb(k, i, a, (far - k.r * 0.8) * 3.05, "out"));
    body.stretchTo = null;
    body.stretch = 0.26;
    body.sizeV += 3;
    k.vx -= Math.cos(a) * 220;
    k.vy -= Math.sin(a) * 220;
    audio.king.throwPoint();
    yield* wait(0.1 / k.tempo);
  }
  yield* untilGone(mine, 1.6);
}

/** His points at you, one at a time. */
export const VOLLEY = [{ name: "volley", run: (k) => volley(k, 3) }] as const satisfies readonly Attack[];
