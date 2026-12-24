import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { King } from "@/game/king/king";
import { recover } from "@/game/king/recover";
import type { Attack } from "./attack";
import { bodyPath, land, launch, overPlayer, restingHeight, sendWaves, warn } from "./common";

/**
 * Rise, hang over the player, fall. He sticks where he lands, which is an invitation. The ground runs away
 * from him on both sides.
 */
function* slam(k: King): Script {
  const { g, body } = k;
  k.drifting = true;
  body.stretchTo = null;
  k.toY = 210;
  k.setOff();
  for (let t = 0; t < 0.55 / k.tempo; t += DT) {
    k.toX = overPlayer(k);
    yield;
  }
  k.arrive();
  k.drifting = false;
  const x = overPlayer(k);
  const end = restingHeight(k, x);
  yield* warn(
    k,
    0.62,
    () => [
      bodyPath(k, [
        [x, 180],
        [x, end],
      ]),
    ],
    (t, _, pose) => {
      k.vx = (x - k.x) * 14;
      // He draws himself up and gathers before he lets go.
      k.vy = (180 - 34 * t - k.y) * 10;
      body.stretchAxis = Math.PI / 2;
      body.stretchTo = -0.24 * pose;
      body.limbsTo = 1 - 0.3 * pose;
    },
    0.7
  );
  launch(k, Math.PI / 2);
  k.vx = 0;
  k.vy = 700;
  body.stretchTo = 0.42;
  body.limbsTo = 1.1;
  audio.king.rush();
  // To begin with he doesn't know which way up he will be. That crooked point does.
  const nose = k.manner.noseFirst ? Math.PI / 2 - body.limbAngle(body.limbs.length - 1) : 0;
  const side = body.flatAngle(body.spin + Math.atan2(Math.sin(nose), Math.cos(nose)));
  while (k.y + k.vy * DT < end) {
    body.turnTo(side, (end - k.y) / k.vy);
    k.vy = Math.min(2100, k.vy + 9000 * DT);
    yield;
  }
  k.y = end;
  k.vy = 0;
  body.stretchTo = 0;
  body.limbsTo = 1;
  land(k, 1);
  g.clock.freeze(0.06);
  sendWaves(k);
  body.steer = 0;
  yield* recover(k, "fell");
}

/** Straight down. */
export const SLAM = [{ name: "slam", charges: true, run: slam }] as const satisfies readonly Attack[];
